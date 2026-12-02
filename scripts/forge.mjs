/**
 * Kuźnia przeciwnika: panel MG otwierany z HUD-a tokena lub katalogu Aktorów.
 * Obsługuje dwa tryby: kompaktowy Mini-HUD do walki oraz pełny katalog z podglądem.
 */
import { MODULE_ID, PACK_ID, t } from "./constants.mjs";
import { displayName, displaySpecification, hasFaith, hasMagic, isActiveTrait, maxWoundsCap, stackingMode, templateBoosts, templateLayer, templateLayers } from "./apply.mjs";
import { needsDeityChoice } from "./deity.mjs";
import { needsLoreChoice } from "./lore.mjs";
import { readStack } from "./stacking.mjs";
import {
  BASE_SPECIES,
  CATEGORIES,
  EXTERNAL_CATEGORY,
  SHORTCUTS_CATEGORY,
  SIZE_STEPS,
  aggregateStack,
  baseNpcData,
  cleanSourceTitle,
  describeTemplate,
  filterTemplates,
  findLayerConflict,
  normalizeCompendiumSource,
  normalizeEntryId,
  projectCharacteristics,
  projectCombatImpact,
  projectSkills,
  projectWounds,
  pushRecent,
  randomNpcName,
  romanTier,
  stripTier,
  toggleFavorite,
  traitCharacteristics,
  uniqueTargets
} from "./forge-model.mjs";

/** Ustawienia klienta MG: widok listy, ulubione i ostatnio użyte szablony (uuid dokumentów kompendium). */
const setting = (key, fallback) => {
  try { return game.settings.get(MODULE_ID, key) ?? fallback; } catch { return fallback; }
};

const { ApplicationV2 } = foundry.applications.api;
const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/** Czy szablon należy do naszego modułu. */
export function isManagedTemplate(item) {
  return item?.flags?.[MODULE_ID]?.managed === true;
}

/** Szablony modułu nałożone na aktora. */
export function managedTemplates(actor) {
  return (actor?.itemTypes?.template ?? []).filter(isManagedTemplate);
}

/** Wszystkie szablony nałożone na aktora (nasze i zewnętrzne). */
export function allTemplates(actor) {
  return actor?.itemTypes?.template ?? [];
}

/** Nazwa podręcznika źródłowego dla zewnętrznego szablonu. */
export function templateSource(item) {
  if (isManagedTemplate(item)) return "";
  const src = normalizeCompendiumSource(item?._stats?.compendiumSource ?? "");
  if (src.startsWith("Compendium.")) {
    const [, pkg, pack] = src.split(".");
    const packObj = game.packs.get(`${pkg}.${pack}`);
    return cleanSourceTitle(game.modules.get(pkg)?.title ?? packObj?.metadata?.label ?? pkg);
  }
  return t("Forge.WorldGroup");
}

/** Tier szablonu z flagi; starsze kopie bez flagi rozpoznajemy po dopisku w nazwie. */
export function templateTier(item) {
  if (!isManagedTemplate(item)) return 0;
  const tier = item.flags?.[MODULE_ID]?.tier;
  if (tier) return tier;
  const roman = item.name.match(/\(Tier ([IVX]+)\)$/)?.[1];
  return roman ? ["I", "II", "III", "IV", "V"].indexOf(roman) + 1 : 0;
}

function itemDescriptors(actor) {
  return allTemplates(actor).map((item) => {
    const managed = isManagedTemplate(item);
    return {
      name: item.name,
      tier: managed ? templateTier(item) : 0,
      external: !managed,
      source: managed ? "" : templateSource(item),
      sourceKey: normalizeCompendiumSource(item?._stats?.compendiumSource ?? ""),
      layer: managed ? templateLayer(item) : "",
      itemId: item.id
    };
  });
}

function isEntryApplied(actors, entry) {
  if (!actors.length) return false;
  const entryName = stripTier(entry.name);
  return actors.every((actor) => allTemplates(actor).some((item) => {
    const src = normalizeCompendiumSource(item?._stats?.compendiumSource ?? "");
    if (src && src === entry.uuid) return true;
    return isManagedTemplate(item) === !entry.external && stripTier(item.name) === entryName;
  }));
}

function findMatchingTemplates(actor, { sourceKey = "", external = false, name = "" }) {
  const normalized = normalizeCompendiumSource(sourceKey);
  const cleanName = stripTier(name);
  return allTemplates(actor).filter((item) => {
    if (normalized) {
      const itemSrc = normalizeCompendiumSource(item?._stats?.compendiumSource ?? "");
      if (itemSrc && itemSrc === normalized) return true;
    }
    return isManagedTemplate(item) === !external && stripTier(item.name) === cleanName;
  });
}

async function enrichHtml(html) {
  if (!html) return "";
  try {
    const enrich = foundry.applications?.ux?.TextEditor?.implementation?.enrichHTML ?? TextEditor?.enrichHTML;
    return enrich ? await enrich(html, { async: true, secrets: game.user.isGM }) : html;
  } catch {
    return html;
  }
}

/** Wpisy panelu z naszego kompendium oraz z aktywnych kompendiów oficjalnych i ze świata. */
async function loadEntries() {
  const entries = [];
  const pack = game.packs.get(PACK_ID);
  if (pack) {
    try {
      const index = await pack.getIndex({
        fields: [
          `flags.${MODULE_ID}.tier`,
          `flags.${MODULE_ID}.category`,
          `flags.${MODULE_ID}.core`,
          `flags.${MODULE_ID}.quick`,
          `flags.${MODULE_ID}.requires`,
          `flags.${MODULE_ID}.layer`,
          "folder",
          "img"
        ]
      });
      for (const entry of index) {
        const uuid = `Compendium.${PACK_ID}.Item.${entry._id}`;
        const flags = entry.flags?.[MODULE_ID] ?? {};
        entries.push({
          id: uuid,
          uuid,
          name: entry.name,
          img: entry.img,
          tier: flags.tier ?? 0,
          core: flags.core === true,
          quick: flags.quick ?? 0,
          requires: flags.requires ?? null,
          layer: flags.layer ?? flags.category ?? "",
          category: flags.category ?? "",
          group: pack.folders.get(entry.folder)?.name ?? "",
          source: "",
          subGroup: "",
          external: false,
          sort: pack.folders.get(entry.folder)?.sort ?? 0
        });
      }
    } catch {
      // Ignorujemy błąd indeksu własnego pakietu tylko jako zabezpieczenie awaryjne
    }
  }
  if (!setting("showExternal", true)) return entries;
  const externalPacks = [...game.packs].filter((other) => other.collection !== PACK_ID && other.documentName === "Item");
  const results = await Promise.allSettled(externalPacks.map(async (other) => {
    try {
      const index = await other.getIndex({ fields: ["folder", "img"] });
      const templates = index.filter((entry) => entry.type === "template");
      if (!templates.length) return [];
      const pkg = other.metadata?.packageName;
      const source = cleanSourceTitle(game.modules.get(pkg)?.title ?? other.metadata?.label ?? other.collection);
      return templates.map((entry) => {
        const uuid = `Compendium.${other.collection}.Item.${entry._id}`;
        return {
          id: uuid,
          uuid,
          name: entry.name,
          img: entry.img,
          tier: 0,
          core: false,
          quick: 0,
          requires: null,
          layer: "",
          category: EXTERNAL_CATEGORY,
          group: source,
          source,
          subGroup: other.folders?.get(entry.folder)?.name ?? "",
          external: true,
          sort: 0
        };
      });
    } catch {
      return [];
    }
  }));
  for (const result of results) {
    if (result.status === "fulfilled") entries.push(...result.value);
  }
  const worldLabel = t("Forge.WorldGroup");
  for (const item of game.items.filter((other) => other.type === "template")) {
    entries.push({
      id: item.uuid,
      uuid: item.uuid,
      name: item.name,
      img: item.img,
      tier: 0,
      core: false,
      quick: 0,
      requires: null,
      layer: "",
      category: EXTERNAL_CATEGORY,
      group: worldLabel,
      source: worldLabel,
      subGroup: item.folder?.name ?? "",
      external: true,
      sort: 0
    });
  }
  return entries;
}

export class TemplateForge extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "wfrp4e-npc-templates-forge",
    classes: ["wfrp4e-npc-templates-forge"],
    window: { title: "WFRP4E_TEMPLATES.Forge.Title", icon: "fa-solid fa-hammer", resizable: true },
    position: { width: 840, height: 660 },
    actions: {
      apply: TemplateForge.#onApply,
      applyClose: TemplateForge.#onApplyClose,
      swap: TemplateForge.#onSwap,
      select: TemplateForge.#onSelect,
      remove: TemplateForge.#onRemove,
      clearStack: TemplateForge.#onClearStack,
      undo: TemplateForge.#onUndo,
      category: TemplateForge.#onCategory,
      tier: TemplateForge.#onTier,
      favorite: TemplateForge.#onFavorite,
      view: TemplateForge.#onView,
      createNpc: TemplateForge.#onCreateNpc,
      toggleMode: TemplateForge.#onToggleMode,
      clearFilters: TemplateForge.#onClearFilters
    }
  };

  /** Jedno okno na klienta; otwarcie z HUD-a tokena startuje w Mini-HUD, a z katalogu w trybie pełnym. */
  static open(token = null, { mode = null } = {}) {
    const forge = foundry.applications.instances.get(this.DEFAULT_OPTIONS.id) ?? new this();
    if (!forge.rendered) {
      forge.mode = mode ?? (token ? "mini" : "full");
    } else if (mode) {
      forge.mode = mode;
    }
    if (token) {
      forge.anchor = token;
      forge.actor = null;
    } else {
      forge.anchor = null;
    }
    forge.render({ force: true, position: forge.#sizes[forge.mode] });
    if (forge.minimized) forge.maximize();
    forge.bringToFront();
    return forge;
  }

  mode = "full";
  anchor = null;
  actor = null;
  search = "";
  category = "all";
  tiers = new Set();
  selected = null;
  /** Aktor, którego wartości pokazuje panel (uuid); domyślnie pierwszy cel. */
  focus = null;
  detailsOpen = false;
  #sizes = { mini: { width: 400, height: 480 }, full: { width: 840, height: 660 } };
  #entries = null;
  #entriesPromise = null;
  #preview = null;
  #previewError = false;
  #previewRequestId = 0;
  #enrichedDesc = "";
  #enrichedHint = "";
  #busy = false;
  #lastAction = null;
  #resetPreviewScroll = false;
  #debouncedRender = foundry.utils.debounce(() => {
    if (this.rendered) this.render();
  }, 150);

  /** Zaznaczone tokeny; gdy token z HUD-a nie jest zaznaczony, celem jest tylko on. */
  get tokens() {
    if (this.anchor && (this.anchor.destroyed || this.anchor.scene !== canvas.scene)) this.anchor = null;
    const controlled = (canvas.tokens?.controlled ?? []).filter((token) => !token.destroyed);
    if (this.anchor && !controlled.includes(this.anchor)) return [this.anchor];
    return controlled.length ? controlled : (this.anchor ? [this.anchor] : []);
  }

  #resolveTargets() {
    const tokens = this.tokens.filter((token) => token.actor);
    if (tokens.length) {
      const { actors, shared } = uniqueTargets(tokens);
      const hasLinked = !shared && tokens.some((token) => token.document?.actorLink === true);
      const pcNames = actors.filter((actor) => actor.type === "character").map((actor) => actor.name);
      return { tokens, actors, shared, hasLinked, pcNames };
    }
    const standalone = this.actor?.id ? game.actors.get(this.actor.id) : null;
    if (standalone) {
      const pcNames = standalone.type === "character" ? [standalone.name] : [];
      return { tokens: [], actors: [standalone], shared: 0, hasLinked: false, pcNames };
    }
    return { tokens: [], actors: [], shared: 0, hasLinked: false, pcNames: [] };
  }

  isTrackingActor(actor) {
    if (!actor?.uuid) return false;
    return this.#resolveTargets().actors.some((target) => target.uuid === actor.uuid);
  }

  clearEntries() {
    this.#entries = null;
    this.#entriesPromise = null;
  }

  async _prepareContext() {
    if (!this.#entries) {
      this.#entriesPromise ??= loadEntries().finally(() => { this.#entriesPromise = null; });
      this.#entries = await this.#entriesPromise;
    }
    const selectedUuid = this.selected ? normalizeEntryId(this.selected, PACK_ID) : null;
    if (!selectedUuid) {
      this.#preview = null;
      this.#previewError = false;
      this.#enrichedDesc = "";
      this.#enrichedHint = "";
      return {};
    }
    if (this.#preview?.uuid !== selectedUuid) {
      const requestId = ++this.#previewRequestId;
      try {
        const doc = await fromUuid(selectedUuid);
        if (requestId !== this.#previewRequestId) return {};
        this.#preview = doc ?? null;
        this.#previewError = !doc;
        if (doc) {
          this.#enrichedDesc = await enrichHtml(doc.system.description?.value ?? "");
          this.#enrichedHint = await enrichHtml(doc.system.gmdescription?.value ?? "");
        } else {
          this.#enrichedDesc = "";
          this.#enrichedHint = "";
        }
      } catch {
        if (requestId !== this.#previewRequestId) return {};
        this.#preview = null;
        this.#previewError = true;
        this.#enrichedDesc = "";
        this.#enrichedHint = "";
      }
    }
    return {};
  }

  async _renderHTML() {
    const targets = this.#resolveTargets();
    const { tokens, actors } = targets;
    const focused = actors.find((actor) => actor.uuid === this.focus) ?? actors[0] ?? null;
    const root = document.createElement("div");
    if (this.mode === "mini") {
      root.className = "forge forge-mini";
      root.innerHTML = `${this.#miniTopbarHTML(targets, focused)}
        ${this.#miniCombatStripHTML(focused)}
        ${this.#stackHTML(actors)}
        ${this.#quickHTML(actors)}
        ${this.#miniSearchAndShortcutsHTML(actors)}
        ${this.#miniFooterHTML()}`;
      return root;
    }
    root.className = "forge forge-full";
    root.innerHTML = `${this.#fullTopbarHTML(targets, focused)}
      <div class="forge-columns">
        <div class="forge-browse">${this.#filtersHTML()}${this.#listHTML(actors)}</div>
        <div class="forge-side">${this.#currentHTML(focused, actors, tokens)}${this.#previewHTML(actors, focused)}</div>
      </div>`;
    return root;
  }

  _replaceHTML(result, content) {
    const listScroll = content.querySelector(".forge-list")?.scrollTop ?? 0;
    const previewScroll = content.querySelector(".forge-preview-scroll")?.scrollTop ?? 0;
    const miniScroll = content.querySelector(".forge-mini")?.scrollTop ?? 0;
    const focusState = captureFocus(content);

    content.replaceChildren(result);

    const listEl = content.querySelector(".forge-list");
    if (listEl) listEl.scrollTop = listScroll;
    const previewEl = content.querySelector(".forge-preview-scroll");
    if (previewEl) previewEl.scrollTop = this.#resetPreviewScroll ? 0 : previewScroll;
    this.#resetPreviewScroll = false;
    const miniEl = content.querySelector(".forge-mini");
    if (miniEl) miniEl.scrollTop = miniScroll;

    const input = content.querySelector("input[name=forge-search]");
    if (input) {
      input.addEventListener("input", () => {
        this.search = input.value;
        this.#debouncedRender();
      });
    }
    content.querySelector("select[name=forge-focus]")?.addEventListener("change", (event) => {
      this.focus = event.target.value;
      this.render();
    });
    const details = content.querySelector("details.forge-details");
    if (details) {
      details.addEventListener("toggle", () => {
        this.detailsOpen = details.open;
      });
    }
    result.addEventListener("keydown", (event) => this.#onKeyDown(event, result));
    restoreFocus(content, focusState);
  }

  #onKeyDown(event, root) {
    const active = document.activeElement;
    const inSearch = active?.name === "forge-search";
    const inRow = active?.classList?.contains("forge-row-select");
    if (event.key === "Escape" && this.search) {
      event.preventDefault();
      event.stopPropagation();
      this.search = "";
      this.render();
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && (inSearch || inRow)) {
      const buttons = [...root.querySelectorAll(".forge-row-select")];
      if (!buttons.length) return;
      event.preventDefault();
      const dir = event.key === "ArrowDown" ? 1 : -1;
      const currentIdx = buttons.findIndex((btn) => btn.dataset.entryId === this.selected || btn === active);
      const nextIdx = currentIdx < 0
        ? (dir > 0 ? 0 : buttons.length - 1)
        : Math.max(0, Math.min(buttons.length - 1, currentIdx + dir));
      const nextBtn = buttons[nextIdx];
      if (!nextBtn) return;
      this.selected = nextBtn.dataset.entryId;
      this.#resetPreviewScroll = true;
      if (this.mode === "mini") {
        nextBtn.focus({ preventScroll: true });
      } else {
        this.render();
      }
      return;
    }
    if (event.key === "Enter" && (inSearch || inRow)) {
      const buttons = [...root.querySelectorAll(".forge-row-select")];
      const entryId = (inRow ? active.dataset.entryId : null)
        ?? (this.selected && buttons.some((btn) => btn.dataset.entryId === this.selected) ? this.selected : null)
        ?? buttons[0]?.dataset.entryId;
      if (!entryId) return;
      event.preventDefault();
      const { actors } = this.#resolveTargets();
      if (actors.length) {
        const fakeBtn = { dataset: { entryId } };
        TemplateForge.#onApply.call(this, event, fakeBtn, { close: event.shiftKey });
      } else {
        this.selected = entryId;
        this._prepareContext().then(() => TemplateForge.#onCreateNpc.call(this));
      }
    }
  }

  /** Pasek celów, ostrzeżeń i przełącznika trybu w pełnym oknie (Kierunek A). */
  #fullTopbarHTML({ tokens, actors, shared, hasLinked, pcNames }, focused) {
    const modeBtn = `<button type="button" class="forge-mode-btn" data-action="toggleMode" data-tooltip="${t("Forge.Mode.ToMiniTooltip")}"><i class="fa-solid fa-compress" aria-hidden="true"></i> ${t("Forge.Mode.ToMini")}</button>`;
    const newButton = `<button type="button" class="forge-new-npc" data-action="createNpc" data-tooltip="${t("Forge.NewNpc.Title")}"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> ${t("Forge.NewNpc.Button")}</button>`;
    const focusSelect = this.#focusSelectHTML(actors, tokens, focused);
    const headerRow = `<div class="forge-targets-bar">${this.#targetSummaryHTML(tokens, actors)}<div class="forge-topbar-actions">${focusSelect}${newButton}${modeBtn}</div></div>`;
    const warnings = this.#warningsHTML({ shared, hasLinked, pcNames });
    const stackRow = actors.length ? this.#stackHTML(actors) : "";
    const quickRow = actors.length ? this.#quickHTML(actors) : "";
    return `<header class="forge-topbar">${headerRow}${warnings}${stackRow}${quickRow}</header>`;
  }

  /** Kompaktowy nagłówek Mini-HUD (Kierunek C). */
  #miniTopbarHTML({ tokens, actors, shared, hasLinked, pcNames }, focused) {
    const newButton = `<button type="button" class="forge-new-npc" data-action="createNpc" data-tooltip="${t("Forge.NewNpc.Title")}" aria-label="${t("Forge.NewNpc.Title")}"><i class="fa-solid fa-user-plus" aria-hidden="true"></i></button>`;
    const focusSelect = this.#focusSelectHTML(actors, tokens, focused);
    const headerRow = `<div class="forge-targets-bar">${this.#targetSummaryHTML(tokens, actors)}<div class="forge-topbar-actions">${focusSelect}${newButton}</div></div>`;
    const warnings = this.#warningsHTML({ shared, hasLinked, pcNames });
    return `<header class="forge-topbar">${headerRow}${warnings}</header>`;
  }

  #targetSummaryHTML(tokens, actors) {
    if (!actors.length) return `<p class="forge-targets forge-warning" role="status"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> ${t("Forge.NoTargets")}</p>`;
    if (!tokens.length) return `<p class="forge-targets"><i class="fa-solid fa-user" aria-hidden="true"></i> ${t("Forge.StandaloneTarget", { name: escape(actors[0].name) })}</p>`;
    const names = [...new Set(tokens.map((token) => token.name))].map(escape).join(", ");
    return `<p class="forge-targets"><i class="fa-solid fa-crosshairs" aria-hidden="true"></i> ${t("Forge.Targets", { count: actors.length, names })}</p>`;
  }

  #warningsHTML({ shared, hasLinked, pcNames }) {
    const items = [];
    if (shared) items.push(`<p class="forge-warning" role="status"><i class="fa-solid fa-link" aria-hidden="true"></i> ${t("Forge.Shared", { count: shared })}</p>`);
    else if (hasLinked) items.push(`<p class="forge-warning" role="status"><i class="fa-solid fa-link" aria-hidden="true"></i> ${t("Forge.LinkedWarning")}</p>`);
    if (pcNames?.length) items.push(`<p class="forge-warning" role="status"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ${t("Forge.CharacterWarning", { names: escape(pcNames.join(", ")) })}</p>`);
    return items.join("");
  }

  #focusSelectHTML(actors, tokens, focused) {
    if (actors.length <= 1) return "";
    const labelMap = new Map();
    const counts = new Map();
    for (const token of tokens) {
      const baseName = token.name || token.actor?.name || "";
      counts.set(baseName, (counts.get(baseName) ?? 0) + 1);
    }
    const seen = new Map();
    for (const actor of actors) {
      const token = tokens.find((tok) => tok.actor?.uuid === actor.uuid);
      const baseName = token?.name || actor.name;
      if ((counts.get(baseName) ?? 0) > 1) {
        const index = (seen.get(baseName) ?? 0) + 1;
        seen.set(baseName, index);
        labelMap.set(actor.uuid, `${baseName} #${index}`);
      } else {
        labelMap.set(actor.uuid, baseName);
      }
    }
    const options = actors.map((actor) => `<option value="${escape(actor.uuid)}" ${actor === focused ? "selected" : ""}>${escape(labelMap.get(actor.uuid) ?? actor.name)}</option>`).join("");
    return `<select name="forge-focus" aria-label="${t("Forge.Current.FocusLabel")}">${options}</select>`;
  }

  /** Unia nałożonych szablonów na wszystkich zaznaczonych celach + Wyczyść + Cofnij. */
  #stackHTML(actors) {
    if (!actors.length) return "";
    const aggregated = aggregateStack(actors.map(itemDescriptors));
    const undoBtn = this.#lastAction
      ? `<button type="button" class="forge-mini-action" data-action="undo" data-tooltip="${t("Forge.UndoTooltip", { template: escape(this.#lastAction.label) })}"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> ${t("Forge.Undo")}</button>`
      : "";
    const clearBtn = aggregated.length >= 2
      ? `<button type="button" class="forge-mini-action" data-action="clearStack" data-tooltip="${t("Forge.ClearStackTooltip")}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> ${t("Forge.ClearStack")}</button>`
      : "";
    const actionBar = undoBtn || clearBtn ? `<div class="forge-stack-actions">${undoBtn}${clearBtn}</div>` : "";
    if (!aggregated.length) {
      if (!undoBtn) return "";
      return `<section class="forge-stack"><div class="forge-stack-head"><span class="forge-empty-inline">${t("Forge.StackEmpty")}</span>${actionBar}</div></section>`;
    }
    const chips = aggregated.map((entry) => {
      const source = this.#entries?.find((candidate) => (entry.sourceKey && candidate.uuid === entry.sourceKey)
        || (candidate.external === entry.external && stripTier(candidate.name) === entry.name));
      const pill = entry.external ? extPill(entry.source) : tierPill(entry.tier);
      const countBadge = entry.totalActors > 1 && entry.actorCount < entry.totalActors ? `<small class="forge-partial">${entry.actorCount}/${entry.totalActors}</small>` : "";
      const nameBtn = source
        ? `<button type="button" class="forge-chip-select" data-action="select" data-entry-id="${escape(source.id)}" data-tooltip="${t("Forge.Preview.Show")}">${escape(entry.name)}</button>`
        : `<span class="forge-chip-label">${escape(entry.name)}</span>`;
      const removeBtn = `<button type="button" class="forge-chip-remove" data-action="remove" data-source-key="${escape(entry.sourceKey)}" data-external="${entry.external ? "1" : "0"}" data-name="${escape(entry.name)}" data-tooltip="${t("Forge.Remove")}" aria-label="${t("Forge.Remove")}: ${escape(entry.name)}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
      return `<span class="forge-chip ${entry.external ? "forge-chip-ext" : `tier-${entry.tier}`}">${pill}${nameBtn}${countBadge}${removeBtn}</span>`;
    }).join("");
    return `<section class="forge-stack"><div class="forge-chips">${chips}${actionBar}</div></section>`;
  }

  /** Kontekstowy pasek „Wzmocnij”: zawsze Threat (1 rząd), a Magia/Wiara tylko gdy cel ich używa. */
  #quickHTML(actors) {
    const quick = (this.#entries ?? []).filter((entry) => entry.quick).sort((a, b) => a.quick - b.quick);
    if (!quick.length) return "";
    const anyMagic = actors.some((actor) => hasMagic(actor));
    const anyFaith = actors.some((actor) => hasFaith(actor));
    const groups = [
      quick.filter((entry) => !entry.requires),
      ...(anyMagic ? [quick.filter((entry) => entry.requires === "magic")] : []),
      ...(anyFaith ? [quick.filter((entry) => entry.requires === "faith")] : [])
    ].filter((group) => group.length);

    const mode = stackingMode();
    const renderBtn = (entry) => {
      const name = stripTier(entry.name);
      const appliedAll = isEntryApplied(actors, entry);
      const conflicts = !appliedAll && mode === "layers"
        ? actors.flatMap((actor) => findLayerConflict(itemDescriptors(actor), entry, mode))
        : [];
      const conflictNames = [...new Set(conflicts.map((other) => stripTier(other.name)))];
      let tip = t("Forge.Quick.Tooltip", { template: escape(name) });
      if (appliedAll) tip = t("Forge.Quick.RemoveTooltip", { template: escape(name) });
      else if (conflictNames.length) tip = t("Forge.Quick.SwapTooltip", { old: escape(conflictNames[0]), template: escape(name) });
      const check = appliedAll ? `<i class="fa-solid fa-check forge-boost-check" aria-hidden="true"></i>` : "";
      return `<button type="button" class="forge-boost tier-${entry.tier} ${appliedAll ? "applied" : ""}" data-action="apply" data-entry-id="${escape(entry.id)}"
        data-tooltip="${tip}" aria-pressed="${appliedAll ? "true" : "false"}" ${actors.length ? "" : "disabled"}>${tierPill(entry.tier)}${escape(name)}${check}</button>`;
    };

    const rows = groups.map((group) => `<div class="forge-quick-buttons">${group.map(renderBtn).join("")}</div>`).join("");
    return `<section class="forge-quickbar"><h4><i class="fa-solid fa-angles-up" aria-hidden="true"></i> ${t("Forge.Quick.Title")}</h4>${rows}</section>`;
  }

  /** Wylicza obecne i prognozowane statystyki, rozmiar, rany i wpływ bojowy dla aktora i podglądu. */
  #computeCurrentData(actor, preview) {
    const mode = stackingMode();
    const abbrev = game.wfrp4e.config.characteristicsAbbrev ?? {};
    const values = Object.fromEntries(Object.entries(actor.system.characteristics ?? {}).map(([key, data]) => [key, data.value]));
    const templates = allTemplates(actor);
    const appliedManaged = templates.filter(isManagedTemplate);
    const appliedExternal = templates.filter((item) => !isManagedTemplate(item));
    const applied = appliedManaged.map((item) => item.system.characteristics);
    const externalApplied = appliedExternal.map((item) => item.system.characteristics);
    const previewExternal = !!(preview && !isManagedTemplate(preview));
    const previewLayer = preview && !previewExternal ? templateLayer(preview) : "preview";
    const activeTraits = actor.itemTypes.trait.filter((trait) => isActiveTrait(trait, actor));
    const ownedTraits = new Set(activeTraits.map((trait) => trait.name));
    const previewTraitsList = preview?.system?.traits?.list ?? [];
    const previewTraits = previewTraitsList.map((entry) => entry.name)
      .filter((name) => !ownedTraits.has(name) && !ownedTraits.has(displayName(name)));
    const traitDelta = preview ? traitCharacteristics(previewTraits) : null;

    const charRows = projectCharacteristics(values, applied, preview?.system?.characteristics ?? null, mode,
      { layers: appliedManaged.map(templateLayer), previewLayer, traitDelta, externalApplied, previewExternal });

    const charBefore = Object.fromEntries(charRows.map((c) => [c.key, c.value]));
    const charAfter = Object.fromEntries(charRows.map((c) => [c.key, c.projected ?? c.value]));

    // Rozmiar przed / po
    const sizeKeyBefore = String(actor.system?.details?.size?.value ?? "avg").toLowerCase();
    const sizeStepBefore = SIZE_STEPS[sizeKeyBefore] ?? 3;
    let sizeKeyAfter = sizeKeyBefore;
    let sizeStepAfter = sizeStepBefore;
    const sizeTrait = previewTraitsList.find((entry) => entry.name === "Size");
    if (sizeTrait) {
      const spec = String(sizeTrait.diff?.system?.specification?.value ?? "").toLowerCase();
      if (spec in SIZE_STEPS && SIZE_STEPS[spec] > sizeStepBefore) {
        sizeStepAfter = SIZE_STEPS[spec];
        sizeKeyAfter = spec;
      }
    }

    // Talent Twardziel (Hardy)
    const hardyNames = new Set(["Hardy", displayName("Hardy")]);
    const hardyBefore = actor.itemTypes.talent.filter((talent) => hardyNames.has(talent.name)).length;
    const previewHardy = (preview?.system?.talents?.list ?? [])
      .filter((entry) => !entry.group && hardyNames.has(entry.name))
      .reduce((sum, entry) => sum + (entry.advances ?? 1), 0);
    const hardyAfter = mode === "sum" ? hardyBefore + previewHardy : Math.max(hardyBefore, previewHardy);

    // Żywotność (prawdziwy wzór WFRP4e + limit woundsMax)
    const wounds = actor.system.status?.wounds;
    const existingCap = maxWoundsCap(templates);
    const previewCap = preview?.flags?.[MODULE_ID]?.woundsMax ?? null;
    const woundsProjected = wounds
      ? projectWounds({
        currentMax: wounds.max,
        statsBefore: charBefore,
        statsAfter: charAfter,
        sizeBefore: sizeStepBefore,
        sizeAfter: sizeStepAfter,
        hardyBefore,
        hardyAfter,
        existingCap,
        previewCap
      })
      : null;

    // Umiejętności przed / po
    const addedSkills = [
      ...(preview?.system?.skills?.list ?? []).filter((entry) => !entry.group).map(({ name, advances }) => ({ name: displayName(name), advances })),
      ...templateBoosts(preview, actor)
    ];
    const ownedSkills = actor.itemTypes.skill.map((skill) => ({
      name: skill.name,
      advances: skill.system.advances.value,
      stack: readStack({ kind: "skill", value: skill.system.advances.value, flags: skill.flags?.[MODULE_ID] ?? {} })
    }));
    const skillRows = projectSkills(ownedSkills, addedSkills, mode, { layers: templateLayers(actor), layer: previewLayer });

    // Najwyższa Walka (WW + najlepsza Broń Biała)
    const meleePrefix = displayName("Melee").split("(")[0].trim();
    const meleeRows = skillRows.filter((row) => row.name.startsWith("Melee") || row.name.startsWith(meleePrefix));
    const bestMeleeBefore = meleeRows.reduce((max, row) => Math.max(max, row.advances ?? 0), 0);
    const bestMeleeAfter = meleeRows.reduce((max, row) => Math.max(max, row.projected ?? row.advances ?? 0), 0);
    const meleeBefore = (charBefore.ws ?? 0) + bestMeleeBefore;
    const meleeAfter = (charAfter.ws ?? 0) + bestMeleeAfter;

    // Pancerz, Strach, Groza
    const traitRating = (englishName, additive = false) => {
      const loc = displayName(englishName);
      const owned = activeTraits.filter((tr) => tr.name === englishName || tr.name === loc);
      const base = owned.reduce((acc, tr) => {
        const val = parseInt(tr.system.specification?.value);
        return Number.isNaN(val) ? acc : (additive ? acc + val : Math.max(acc, val));
      }, 0);
      const fromPreview = previewTraitsList
        .filter((tr) => tr.name === englishName)
        .reduce((acc, tr) => {
          const val = parseInt(tr.diff?.system?.specification?.value);
          return Number.isNaN(val) ? acc : (additive ? acc + val : Math.max(acc, val));
        }, 0);
      const after = additive ? base + fromPreview : Math.max(base, fromPreview);
      return [base, after];
    };
    const [armourBefore, armourAfter] = traitRating("Armour", true);
    const [fearBefore, fearAfter] = traitRating("Fear", false);
    const [terrorBefore, terrorAfter] = traitRating("Terror", false);

    const sizeLabel = (key) => {
      const cfg = game.wfrp4e.config?.actorSizes?.[key];
      return cfg ? game.i18n.localize(cfg) : key;
    };

    const impact = projectCombatImpact({
      wounds: wounds ? { max: wounds.max, projected: woundsProjected } : null,
      meleeBefore,
      meleeAfter,
      armourBefore,
      armourAfter,
      fearBefore,
      fearAfter,
      terrorBefore,
      terrorAfter,
      sizeBefore: sizeLabel(sizeKeyBefore),
      sizeAfter: sizeLabel(sizeKeyAfter)
    });

    return { mode, abbrev, charRows, wounds, woundsProjected, skillRows, impact };
  }

  /** Zwięzły pasek wpływu bojowego w Mini-HUD. */
  #miniCombatStripHTML(actor) {
    if (!actor) return "";
    const { impact } = this.#computeCurrentData(actor, this.#preview);
    return this.#impactPillsHTML(impact);
  }

  #impactPillsHTML(impact) {
    if (!impact.length) return "";
    const icons = { wounds: "fa-heart", combat: "fa-swords", armour: "fa-shield-halved", fear: "fa-skull", terror: "fa-skull-crossbones", size: "fa-up-right-and-down-left-from-center" };
    const labels = {
      wounds: t("Forge.Impact.Wounds"),
      combat: t("Forge.Impact.Combat"),
      armour: t("Forge.Impact.Armour"),
      fear: t("Forge.Impact.Fear"),
      terror: t("Forge.Impact.Terror"),
      size: t("Forge.Impact.Size")
    };
    const pills = impact.map((item) => {
      const changed = item.projected !== null;
      const numeric = typeof item.current === "number" && typeof item.projected === "number";
      const cls = !changed ? "" : (numeric && item.projected < item.current ? "down" : "up");
      const delta = changed ? ` <em class="${cls}">→ ${escape(item.projected)}</em>` : "";
      const icon = icons[item.kind] ?? "fa-circle";
      return `<span class="forge-impact-pill ${changed ? "changed" : ""}"><i class="fa-solid ${icon}" aria-hidden="true"></i> ${labels[item.kind]} <b>${escape(item.current)}</b>${delta}</span>`;
    }).join("");
    return `<div class="forge-impact">${pills}</div>`;
  }

  /**
   * Kompaktowy inspektor celu w prawej kolumnie: pasek bojowy + siatka 2×5 cech + zwijane szczegóły karty.
   */
  #currentHTML(actor, actors, tokens) {
    if (!actor) return "";
    const preview = this.#preview;
    const { mode, abbrev, charRows, wounds, woundsProjected, skillRows, impact } = this.#computeCurrentData(actor, preview);
    const stats = charRows.map(({ key, value, fromTemplates, projected }) => {
      const tipAttr = fromTemplates ? ` data-tooltip="${t("Forge.Current.FromTemplates", { delta: `${fromTemplates > 0 ? "+" : ""}${fromTemplates}` })}"` : "";
      const mod = fromTemplates ? `<small>${fromTemplates > 0 ? "+" : ""}${fromTemplates}</small>` : "";
      const arrow = projected === null ? "" : ` <em class="${projected > value ? "up" : "down"}">→ ${projected}</em>`;
      const cls = projected === null ? "" : ` changed ${projected > value ? "up" : "down"}`;
      return `<span class="forge-stat${cls}"${tipAttr}><span class="forge-stat-head"><b>${escape(game.i18n.localize(abbrev[key] ?? key))}</b>${mod}</span><span class="forge-stat-val">${value}${arrow}</span></span>`;
    }).join("");

    const changedSkills = skillRows.filter((row) => row.projected !== null).length;
    const skillsHTML = skillRows.map(({ name, advances, projected }) => `<li class="${projected !== null ? "changed" : ""}">${escape(name)} <span>${advances ?? "–"}${projected === null ? "" : ` <em class="up">→ ${projected}</em>`}</span></li>`).join("");

    const counts = new Map();
    for (const talent of actor.itemTypes.talent) counts.set(talent.name, (counts.get(talent.name) ?? 0) + 1);
    const talents = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => escape(count > 1 ? `${name} ×${count}` : name)).join(", ");
    const activeTraits = actor.itemTypes.trait.filter((trait) => isActiveTrait(trait, actor));
    const traits = activeTraits.map((trait) => escape(trait.system.specification?.value ? `${trait.name} ${trait.system.specification.value}` : trait.name)).join(", ");
    const modeNote = t({ max: "Forge.Current.ModeMax", sum: "Forge.Current.ModeSum" }[mode] ?? "Forge.Current.ModeLayers");
    const actorTitle = tokens.length && actors.length === 1 ? escape(tokens[0].name) : escape(actor.name);
    const woundsPart = wounds
      ? `<b>${t("Forge.Current.Wounds")}</b> ${wounds.value}/${wounds.max}${woundsProjected !== null ? ` <em class="${woundsProjected > wounds.max ? "up" : "down"}">→ ${woundsProjected}/${woundsProjected}</em>` : ""} · `
      : "";
    const summaryParts = [
      `${t("Forge.Current.DetailsSummary")}`,
      skillRows.length ? `${t("Forge.Preview.Skills")} (${skillRows.length}${changedSkills ? `, ${t("Forge.Current.ChangedCount", { count: changedSkills })}` : ""})` : "",
      counts.size ? `${t("Forge.Preview.Talents")} (${counts.size})` : "",
      activeTraits.length ? `${t("Forge.Preview.Traits")} (${activeTraits.length})` : ""
    ].filter(Boolean).join(" · ");

    return `<section class="forge-current">
      <header><h4>${t("Forge.Current.Title")}</h4><span class="forge-current-actor">${actorTitle}</span></header>
      ${this.#impactPillsHTML(impact)}
      <div class="forge-stat-grid">${stats}</div>
      <p class="forge-current-line">${woundsPart}<small>${modeNote}</small></p>
      ${(skillsHTML || talents || traits) ? `<details class="forge-details" ${this.detailsOpen ? "open" : ""}>
        <summary>${summaryParts}</summary>
        <div class="forge-details-body">
          ${skillsHTML ? `<h5>${t("Forge.Current.Skills")}</h5><ul class="forge-skill-list">${skillsHTML}</ul>` : ""}
          ${talents ? `<h5>${t("Forge.Current.Talents")}</h5><p class="forge-current-line">${talents}</p>` : ""}
          ${traits ? `<h5>${t("Forge.Current.Traits")}</h5><p class="forge-current-line">${traits}</p>` : ""}
        </div>
      </details>` : ""}
    </section>`;
  }

  /** Szukaj + lista albo ulubione/ostatnie w Mini-HUD. */
  #miniSearchAndShortcutsHTML(actors) {
    const searchInput = `<div class="forge-search-row"><input type="search" name="forge-search" value="${escape(this.search)}" placeholder="${t("Forge.Mini.SearchPlaceholder")}" aria-label="${t("Forge.Search")}" autocomplete="off"></div>`;
    if (this.search.trim()) {
      const entries = filterTemplates(this.#entries ?? [], { search: this.search, category: "all", coreOnly: false });
      return `${searchInput}<ol class="forge-list forge-mini-list">${this.#renderEntryRows(entries.slice(0, 12), actors)}</ol>`;
    }
    const favorites = this.#shortcutChipsHTML(setting("favorites", []), actors);
    const recent = this.#shortcutChipsHTML(setting("recent", []), actors);
    if (!favorites && !recent) {
      return `${searchInput}<p class="forge-empty">${t("Forge.ShortcutsEmpty")}</p>`;
    }
    return `${searchInput}<section class="forge-shortcuts">
      ${favorites ? `<div><h5><i class="fa-solid fa-star" aria-hidden="true"></i> ${t("Forge.Favorites")}</h5><div class="forge-chips">${favorites}</div></div>` : ""}
      ${recent ? `<div><h5><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> ${t("Forge.Recent")}</h5><div class="forge-chips">${recent}</div></div>` : ""}
    </section>`;
  }

  #miniFooterHTML() {
    const total = (this.#entries ?? []).length;
    return `<footer class="forge-mini-footer">
      <button type="button" class="forge-cta-primary" data-action="toggleMode" data-tooltip="${t("Forge.Mode.ToFullTooltip")}">
        <i class="fa-solid fa-book-open" aria-hidden="true"></i> ${t("Forge.Mode.ToFull", { count: total })}
      </button>
    </footer>`;
  }

  #shortcutChipsHTML(rawIds, actors) {
    const byId = new Map((this.#entries ?? []).map((entry) => [entry.id, entry]));
    const entries = rawIds.map((id) => byId.get(normalizeEntryId(id, PACK_ID))).filter(Boolean);
    return entries.map((entry) => {
      const appliedAll = isEntryApplied(actors, entry);
      const pill = entry.external ? extPill(entry.source) : tierPill(entry.tier);
      const name = stripTier(entry.name);
      const actionTip = appliedAll ? t("Forge.AppliedToggleRemove", { template: escape(name) }) : t("Forge.ApplyQuick");
      return `<span class="forge-chip ${entry.external ? "forge-chip-ext" : `tier-${entry.tier}`} ${appliedAll ? "applied" : ""}">${pill}<button type="button" class="forge-chip-select" data-action="select" data-entry-id="${escape(entry.id)}" data-tooltip="${t("Forge.Preview.Show")}">${escape(name)}</button>
        <button type="button" class="forge-chip-apply" data-action="apply" data-entry-id="${escape(entry.id)}" data-tooltip="${actionTip}" aria-label="${actionTip}: ${escape(name)}" ${actors.length ? "" : "disabled"}><i class="fa-solid ${appliedAll ? "fa-check" : "fa-plus"}" aria-hidden="true"></i></button></span>`;
    }).join("");
  }

  #filtersHTML() {
    const hasExternal = (this.#entries ?? []).some((entry) => entry.external);
    if (this.category === EXTERNAL_CATEGORY && !hasExternal) this.category = "all";
    const coreOnly = setting("forgeView", "core") === "core";
    const searchRow = `<div class="forge-search-row">
      <input type="search" name="forge-search" value="${escape(this.search)}" placeholder="${t("Forge.Search")}" aria-label="${t("Forge.Search")}" autocomplete="off">
      <button type="button" class="forge-core-toggle ${coreOnly ? "active" : ""}" data-action="view" data-view="${coreOnly ? "all" : "core"}" aria-pressed="${coreOnly ? "true" : "false"}" data-tooltip="${t("Forge.View.Hint")}">
        <i class="fa-solid fa-filter" aria-hidden="true"></i> ${t("Forge.View.CoreOnly")}
      </button>
    </div>`;
    const categories = [SHORTCUTS_CATEGORY, "all", ...CATEGORIES, ...(hasExternal ? [EXTERNAL_CATEGORY] : [])];
    const tabs = categories.map((id) => {
      const label = id === SHORTCUTS_CATEGORY ? `<i class="fa-solid fa-star" aria-hidden="true"></i> ${t(`Forge.Category.${id}`)}` : t(`Forge.Category.${id}`);
      const active = this.category === id;
      return `<button type="button" data-action="category" data-category="${id}" class="${active ? "active" : ""}" aria-pressed="${active ? "true" : "false"}">${label}</button>`;
    }).join("");
    const hideTiers = this.category === EXTERNAL_CATEGORY || this.category === SHORTCUTS_CATEGORY;
    const tiers = hideTiers ? "" : `<div class="forge-tiers" role="group" aria-label="${t("Forge.Tier")}">${[1, 2, 3, 4, 5].map((tier) => {
      const active = this.tiers.has(tier);
      return `<button type="button" data-action="tier" data-tier="${tier}" class="tier-${tier} ${active ? "active" : ""}" aria-pressed="${active ? "true" : "false"}" aria-label="${t("Forge.Tier")} ${romanTier(tier)}">${romanTier(tier)}</button>`;
    }).join("")}</div>`;
    return `<div class="forge-filters">${searchRow}<div class="forge-filter-row"><nav class="forge-tabs">${tabs}</nav>${tiers}</div></div>`;
  }

  #listHTML(actors) {
    if (this.category === SHORTCUTS_CATEGORY && !this.search.trim()) {
      return `<ol class="forge-list">${this.#shortcutsListHTML(actors)}</ol>`;
    }
    const entries = filterTemplates(this.#entries ?? [], { search: this.search, category: this.category, tiers: this.tiers, coreOnly: setting("forgeView", "core") === "core" });
    if (!entries.length) {
      const hasFilters = Boolean(this.search.trim() || this.tiers.size);
      const resetBtn = hasFilters ? `<button type="button" class="forge-clear-filters" data-action="clearFilters">${t("Forge.ClearFilters")}</button>` : "";
      return `<ol class="forge-list"><li class="forge-empty" role="status">${t("Forge.NoResults")}${resetBtn}</li></ol>`;
    }
    return `<ol class="forge-list">${this.#renderEntryRows(entries, actors)}</ol>`;
  }

  #shortcutsListHTML(actors) {
    const byId = new Map((this.#entries ?? []).map((entry) => [entry.id, entry]));
    const favEntries = setting("favorites", []).map((id) => byId.get(normalizeEntryId(id, PACK_ID))).filter(Boolean);
    const recentEntries = setting("recent", []).map((id) => byId.get(normalizeEntryId(id, PACK_ID))).filter(Boolean);
    if (!favEntries.length && !recentEntries.length) {
      return `<li class="forge-empty" role="status">${t("Forge.ShortcutsEmpty")}</li>`;
    }
    const groups = [];
    if (favEntries.length) groups.push(`<li class="forge-group">${t("Forge.Favorites")}</li>${this.#renderRowsFlat(favEntries, actors)}`);
    if (recentEntries.length) groups.push(`<li class="forge-group">${t("Forge.Recent")}</li>${this.#renderRowsFlat(recentEntries, actors)}`);
    return groups.join("");
  }

  #renderEntryRows(entries, actors) {
    const categoryOrder = (category) => (category === EXTERNAL_CATEGORY ? CATEGORIES.length : CATEGORIES.indexOf(category));
    const sorted = [...entries].sort((a, b) => categoryOrder(a.category) - categoryOrder(b.category)
      || (a.external ? a.group.localeCompare(b.group) || a.name.localeCompare(b.name) : a.sort - b.sort));
    const groups = new Map();
    for (const entry of sorted) {
      if (!groups.has(entry.group)) groups.set(entry.group, []);
      groups.get(entry.group).push(entry);
    }
    return [...groups].map(([group, list]) => `<li class="forge-group">${escape(group)}</li>${this.#renderRowsFlat(list, actors)}`).join("");
  }

  #renderRowsFlat(entries, actors) {
    const favorites = new Set(setting("favorites", []).map((id) => normalizeEntryId(id, PACK_ID)));
    const selectedId = normalizeEntryId(this.selected, PACK_ID);
    const anyMagic = actors.some((actor) => hasMagic(actor));
    const anyFaith = actors.some((actor) => hasFaith(actor));
    return entries.map((entry) => {
      const badgeText = this.category === EXTERNAL_CATEGORY ? entry.subGroup : entry.source;
      const pill = entry.external
        ? (badgeText ? `<span class="forge-source" data-tooltip="${escape(entry.source)}"><i class="fa-solid fa-book" aria-hidden="true"></i> ${escape(badgeText)}</span>` : "")
        : tierPill(entry.tier);
      const isFav = favorites.has(entry.id);
      const isSelected = selectedId === entry.id;
      const appliedAll = isEntryApplied(actors, entry);
      const missingReq = actors.length > 0 && ((entry.requires === "magic" && !anyMagic) || (entry.requires === "faith" && !anyFaith));
      const cleanName = stripTier(entry.name);
      const tierCls = entry.external ? "forge-tier-ext" : `tier-${entry.tier}`;
      const quickTip = appliedAll ? t("Forge.AppliedToggleRemove", { template: escape(cleanName) }) : t("Forge.ApplyQuick");
      const lockIcon = missingReq ? `<i class="fa-solid fa-lock forge-req-lock" data-tooltip="${t("Forge.Quick.RequiresMissing")}" aria-hidden="true"></i>` : "";
      return `<li class="forge-row ${tierCls} ${isSelected ? "selected" : ""} ${appliedAll ? "applied" : ""} ${missingReq ? "unmet" : ""}">
        <button type="button" class="forge-row-select" data-action="select" data-entry-id="${escape(entry.id)}" aria-current="${isSelected ? "true" : "false"}">
          <img src="${escape(entry.img)}" alt=""><span class="forge-name">${escape(cleanName)}</span>${lockIcon}${pill}
        </button>
        <button type="button" class="forge-star ${isFav ? "active" : ""}" data-action="favorite" data-entry-id="${escape(entry.id)}"
          data-tooltip="${t(isFav ? "Forge.Unfavorite" : "Forge.Favorite")}" aria-label="${t(isFav ? "Forge.Unfavorite" : "Forge.Favorite")}: ${escape(cleanName)}" aria-pressed="${isFav ? "true" : "false"}"><i class="fa-${isFav ? "solid" : "regular"} fa-star" aria-hidden="true"></i></button>
        <button type="button" class="forge-quick ${appliedAll ? "applied" : ""}" data-action="apply" data-entry-id="${escape(entry.id)}"
          data-tooltip="${quickTip}" aria-label="${quickTip}: ${escape(cleanName)}" ${actors.length ? "" : "disabled"}><i class="fa-solid ${appliedAll ? "fa-check" : "fa-plus"}" aria-hidden="true"></i></button>
      </li>`;
    }).join("");
  }

  #previewHTML(actors, focused) {
    const template = this.#preview;
    if (!template) {
      const msg = this.#previewError ? t("Forge.Preview.LoadError") : t("Forge.Preview.Empty");
      return `<aside class="forge-preview forge-preview-empty"><p role="status">${msg}</p></aside>`;
    }
    const targetCount = actors.length;
    const isExternal = !isManagedTemplate(template);
    const entry = (this.#entries ?? []).find((candidate) => candidate.uuid === template.uuid);
    const sourceName = entry?.source || templateSource(template);
    const sourceText = [sourceName, entry?.subGroup].filter(Boolean).join(" · ");
    const translateFn = !isExternal || setting("localizeExternal", true) ? displayName : (name) => name;
    const data = describeTemplate(template.system, template.flags?.[MODULE_ID] ?? {}, {
      translate: translateFn,
      specification: displaySpecification,
      abbrev: Object.fromEntries(Object.entries(game.wfrp4e.config.characteristicsAbbrev ?? {}).map(([key, label]) => [key, game.i18n.localize(label)])),
      spellName: (uuid) => {
        const doc = fromUuidSync(uuid);
        return doc?.name ?? uuid.split(".").at(-1) ?? uuid;
      },
      affixMode: isExternal ? "all" : setting("nameAffixes", "titles"),
      deityLabel: t("Forge.Preview.ChosenDeity"),
      effects: (template.effects ?? []).map((effect) => effect.name).filter(Boolean)
    });
    const tier = templateTier(template);
    const list = (items) => items.map((item) => (typeof item === "string"
      ? `<li>${escape(item)}</li>`
      : `<li class="forge-choice">${t("Forge.Preview.OneOf", { options: item.oneOf.map(escape).join(" / ") })}</li>`)).join("");
    const section = (key, items) => (items.length ? `<section><h4>${t(`Forge.Preview.${key}`)}</h4><ul>${list(items)}</ul></section>` : "");
    const characteristics = data.characteristics.length
      ? `<section><h4>${t("Forge.Preview.Characteristics")}</h4><div class="forge-stats">${data.characteristics.map(({ label, value }) =>
        `<span class="${value.startsWith("-") ? "minus" : "plus"}"><b>${escape(label)}</b> ${value}</span>`).join("")}</div></section>` : "";
    const magic = [...(data.chooseLore ? [t("Forge.Preview.LoreNote")] : []), ...data.lores.map(({ lore, number }) => {
      if (lore === "petty") return t("Forge.Preview.Petty", { count: number });
      if (lore === "*") return t(data.loreChoice === "any" ? "Forge.Preview.AnyLore" : "Forge.Preview.CollegeLore", { count: number });
      return t("Forge.Preview.NamedLore", { count: number, lore });
    })];
    const title = [data.pre && t("Forge.Preview.Pre", { title: escape(data.pre) }), data.post && t("Forge.Preview.Post", { title: escape(data.post) })].filter(Boolean);

    // Wykrywanie kolizji warstwy na podglądanym aktorze
    const previewDesc = {
      name: template.name,
      external: isExternal,
      sourceKey: normalizeCompendiumSource(template.uuid),
      layer: isExternal ? "" : templateLayer(template)
    };
    const conflicts = focused ? findLayerConflict(itemDescriptors(focused), previewDesc, stackingMode()) : [];
    const conflictNames = [...new Set(conflicts.map((other) => stripTier(other.name)))];
    const cleanName = stripTier(template.name);
    const conflictBanner = conflictNames.length
      ? `<div class="forge-hint forge-conflict" role="status">
          <i class="fa-solid fa-layer-group" aria-hidden="true"></i>
          <span>${t("Forge.Preview.LayerConflict", { names: escape(conflictNames.join(", ")) })}</span>
          <button type="button" class="forge-swap-btn" data-action="swap" data-entry-id="${escape(template.uuid)}">${t("Forge.Preview.Swap", { old: escape(conflictNames[0]), template: escape(cleanName) })}</button>
        </div>`
      : "";

    const footerButtons = targetCount
      ? `<button type="button" class="forge-cta-primary" data-action="apply" data-entry-id="${escape(template.uuid)}"><i class="fa-solid fa-hammer" aria-hidden="true"></i> ${t("Forge.Preview.Apply", { count: targetCount })}</button>
         <button type="button" class="forge-cta-secondary" data-action="applyClose" data-entry-id="${escape(template.uuid)}" data-tooltip="${t("Forge.ApplyClose")}"><i class="fa-solid fa-check" aria-hidden="true"></i> ${t("Forge.ApplyClose")}</button>`
      : `<button type="button" class="forge-cta-primary" data-action="createNpc"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> ${t("Forge.Preview.CreateWith", { template: escape(cleanName) })}</button>`;

    const tierCls = isExternal ? "forge-tier-ext" : `tier-${tier}`;
    return `<aside class="forge-preview ${tierCls}">
      <header><img src="${escape(template.img)}" alt=""><h3>${escape(cleanName)}</h3>${isExternal ? extPill(sourceName) : tierPill(tier)}</header>
      ${isExternal ? `<div class="forge-source-banner"><i class="fa-solid fa-book" aria-hidden="true"></i> <span><b>${t("Forge.Preview.Source")}:</b> ${escape(sourceText)}</span></div>` : ""}
      ${conflictBanner}
      <div class="forge-preview-scroll">
        <div class="forge-preview-body">
          ${this.#enrichedDesc ? `<div class="forge-description">${this.#enrichedDesc}</div>` : ""}
          ${this.#enrichedHint ? `<div class="forge-hint"><i class="fa-solid fa-lightbulb" aria-hidden="true"></i> <div>${this.#enrichedHint}</div></div>` : ""}
          ${isExternal ? `<p class="forge-hint"><i class="fa-solid fa-book-open" aria-hidden="true"></i> <span>${t("Forge.Preview.ExternalNote")}</span></p>` : ""}
          ${data.requiresMagic ? `<p class="forge-hint"><i class="fa-solid fa-wand-sparkles" aria-hidden="true"></i> <span>${t("Forge.Preview.RequiresMagic")}</span></p>` : ""}
          ${data.requiresFaith ? `<p class="forge-hint"><i class="fa-solid fa-hands-praying" aria-hidden="true"></i> <span>${t("Forge.Preview.RequiresFaith")}</span></p>` : ""}
          ${data.woundsMax ? `<p class="forge-hint"><i class="fa-solid fa-heart-crack" aria-hidden="true"></i> <span>${t("Forge.Preview.WoundsMax", { count: data.woundsMax })}</span></p>` : ""}
          ${characteristics}${section("Skills", data.skills)}${section("Boost", data.boosts)}${section("Talents", data.talents)}${section("Traits", data.traits)}
          ${section("Magic", magic)}${section("Spells", data.spells)}${section("Trappings", data.trappings)}${section("Effects", data.effects)}${section("Name", title)}
        </div>
      </div>
      <footer class="forge-preview-footer">${footerButtons}</footer>
    </aside>`;
  }

  static #onToggleMode() {
    if (this.position?.width && this.position?.height) {
      this.#sizes[this.mode] = { width: this.position.width, height: this.position.height };
    }
    this.mode = this.mode === "mini" ? "full" : "mini";
    this.setPosition(this.#sizes[this.mode]);
    this.render();
  }

  static #onSelect(_event, target) {
    this.selected = target.dataset.entryId;
    this.#resetPreviewScroll = true;
    if (this.mode === "mini") {
      if (this.position?.width && this.position?.height) {
        this.#sizes[this.mode] = { width: this.position.width, height: this.position.height };
      }
      this.mode = "full";
      this.setPosition(this.#sizes.full);
    }
    this.render();
  }

  static #onClearFilters() {
    this.search = "";
    this.tiers.clear();
    this.render();
  }

  static async #onApplyClose(event, target) {
    return TemplateForge.#onApply.call(this, event, target, { close: true });
  }

  static async #onApply(event, target, { close = false } = {}) {
    if (this.#busy) return;
    const { actors } = this.#resolveTargets();
    if (!actors.length) return ui.notifications.warn(t("Forge.NoTargets"));
    const uuid = normalizeEntryId(target.dataset.entryId, PACK_ID);
    const template = await fromUuid(uuid);
    if (!template) {
      ui.notifications.warn(t("Forge.Preview.LoadError"));
      return;
    }
    const isBoost = target.classList?.contains("forge-boost");
    const isQuick = target.classList?.contains("forge-quick");
    const isChip = target.classList?.contains("forge-chip-apply");
    const entryMeta = (this.#entries ?? []).find((other) => other.id === uuid) ?? {
      uuid,
      name: template.name,
      external: !isManagedTemplate(template),
      layer: isManagedTemplate(template) ? templateLayer(template) : ""
    };

    // Toggle: kliknięcie aktywnego Boost / + / skrótu zdejmuje szablon ze wszystkich celów
    if ((isBoost || isQuick || isChip) && isEntryApplied(actors, entryMeta)) {
      await this.#removeDescriptor({
        sourceKey: uuid,
        external: entryMeta.external,
        name: entryMeta.name
      });
      return;
    }

    // Smart swap w pasku Wzmocnij przy kolizji warstw
    if (isBoost && !entryMeta.external && stackingMode() === "layers" && entryMeta.layer) {
      const conflicts = actors.flatMap((actor) => findLayerConflict(itemDescriptors(actor), entryMeta, "layers"));
      if (conflicts.length) {
        await this.#swapTemplate(template, entryMeta);
        return;
      }
    }

    await this.#applyTemplate(template, { close: close || Boolean(event?.shiftKey) });
  }

  static async #onSwap(_event, target) {
    if (this.#busy) return;
    const uuid = normalizeEntryId(target.dataset.entryId, PACK_ID);
    const template = await fromUuid(uuid);
    if (!template) return;
    const entryMeta = {
      uuid,
      name: template.name,
      external: !isManagedTemplate(template),
      layer: isManagedTemplate(template) ? templateLayer(template) : ""
    };
    await this.#swapTemplate(template, entryMeta);
  }

  async #swapTemplate(template, entryMeta) {
    if (this.#busy) return;
    const { actors } = this.#resolveTargets();
    if (!actors.length) return;
    this.#busy = true;
    try {
      for (const actor of actors) {
        const conflicts = findLayerConflict(itemDescriptors(actor), entryMeta, "layers");
        const ids = conflicts.map((conflict) => conflict.itemId).filter(Boolean);
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
      }
    } finally {
      this.#busy = false;
    }
    await this.#applyTemplate(template, { close: false });
  }

  async #applyTemplate(template, { close = false } = {}) {
    if (this.#busy) return;
    const { actors } = this.#resolveTargets();
    if (!actors.length) return;
    this.#busy = true;
    const createdRecords = [];
    let applied = 0;
    try {
      // Po kolei, żeby okna wyboru systemu (broń, talent) nie otwierały się wszystkie naraz
      for (const actor of actors) {
        const created = await actor.createEmbeddedDocuments("Item", [template.toObject()]);
        if (created?.length) {
          applied++;
          createdRecords.push({ actorUuid: actor.uuid, itemIds: created.map((doc) => doc.id) });
        }
      }
      const deferredChoice = needsLoreChoice(template.system) || needsDeityChoice(template.system);
      if (applied > 0 || deferredChoice) {
        const recent = setting("recent", []).map((id) => normalizeEntryId(id, PACK_ID));
        await game.settings.set(MODULE_ID, "recent", pushRecent(recent, template.uuid));
        if (createdRecords.length) {
          this.#lastAction = { label: stripTier(template.name), created: createdRecords };
        }
        ui.notifications.info(t("Forge.Applied", { template: stripTier(template.name), count: applied || actors.length }));
      }
    } finally {
      this.#busy = false;
    }
    if (close) {
      this.close();
      return;
    }
    this.render();
  }

  static async #onCreateNpc() {
    if (this.#busy) return;
    this.#busy = true;
    try {
      const speciesKeys = Object.keys(BASE_SPECIES);
      const options = speciesKeys.map((key) => `<option value="${escape(key)}">${escape(t(`Forge.NewNpc.SpeciesList.${key}`))}</option>`).join("");
      const preview = this.#preview;
      const defaultName = preview ? stripTier(preview.name) : "";
      const applyBox = preview
        ? `<div class="form-group"><label for="npct-apply">${t("Forge.NewNpc.ApplySelected", { template: escape(stripTier(preview.name)) })}</label><input id="npct-apply" type="checkbox" name="applySelected" checked></div>`
        : "";
      const tokenBox = canvas.ready && canvas.scene
        ? `<div class="form-group"><label for="npct-place">${t("Forge.NewNpc.PlaceToken")}</label><div class="form-fields"><input id="npct-place" type="checkbox" name="placeToken" checked><input id="npct-count" type="number" name="tokenCount" min="1" max="6" value="1" aria-label="${t("Forge.NewNpc.TokenCount")}" style="max-width:60px"></div></div>`
        : "";
      const sheetBox = `<div class="form-group"><label for="npct-sheet">${t("Forge.NewNpc.OpenSheet")}</label><input id="npct-sheet" type="checkbox" name="openSheet"></div>`;

      const result = await foundry.applications.api.DialogV2.prompt({
        window: { title: t("Forge.NewNpc.Title") },
        content: `<div class="form-group"><label for="npct-species">${t("Forge.NewNpc.Species")}</label><select id="npct-species" name="species">${options}</select></div>
          <div class="form-group"><label for="npct-name">${t("Forge.NewNpc.Name")}</label><div class="form-fields"><input id="npct-name" type="text" name="name" placeholder="${escape(defaultName || t("Forge.NewNpc.NamePlaceholder"))}"><button type="button" class="npct-roll-name" data-tooltip="${t("Forge.NewNpc.RandomName")}" aria-label="${t("Forge.NewNpc.RandomName")}" style="flex:0 0 auto;width:30px"><i class="fa-solid fa-dice" aria-hidden="true"></i></button></div></div>${applyBox}${tokenBox}${sheetBox}`,
        render: (_event, dialog) => {
          const el = dialog?.element;
          if (!el) return;
          const rollBtn = el.querySelector(".npct-roll-name");
          rollBtn?.addEventListener("click", () => {
            const species = el.querySelector("select[name=species]")?.value ?? "Human";
            const nameInput = el.querySelector("input[name=name]");
            if (nameInput) nameInput.value = randomNpcName(species);
          });
        },
        ok: {
          label: t("Forge.NewNpc.Create"),
          callback: (_event, button) => ({
            species: button.form.elements.species.value,
            name: button.form.elements.name.value,
            applySelected: !!button.form.elements.applySelected?.checked,
            placeToken: !!button.form.elements.placeToken?.checked,
            tokenCount: Math.max(1, Math.min(6, Number(button.form.elements.tokenCount?.value) || 1)),
            openSheet: !!button.form.elements.openSheet?.checked
          })
        },
        rejectClose: false
      });
      if (!result) return;
      const sourceData = await findBaseSpeciesActor(result.species);
      const fallbackName = result.applySelected && preview ? stripTier(preview.name) : t(`Forge.NewNpc.SpeciesList.${result.species}`);
      const created = await Actor.create(baseNpcData({ species: result.species, name: result.name || fallbackName, sourceData }));
      if (!created) return;
      if (result.applySelected && preview) {
        await created.createEmbeddedDocuments("Item", [preview.toObject()]);
        const recent = setting("recent", []).map((id) => normalizeEntryId(id, PACK_ID));
        await game.settings.set(MODULE_ID, "recent", pushRecent(recent, preview.uuid));
      }
      if (result.placeToken && canvas.ready && canvas.scene) {
        const grid = canvas.dimensions?.size ?? 100;
        const center = canvas.stage?.pivot ?? { x: (canvas.dimensions?.width ?? 1000) / 2, y: (canvas.dimensions?.height ?? 1000) / 2 };
        const snapMode = typeof CONST !== "undefined" ? CONST.GRID_SNAPPING_MODES?.TOP_LEFT_VERTEX : undefined;
        const rawPoint = { x: center.x - grid / 2, y: center.y - grid / 2 };
        const basePos = canvas.grid?.getSnappedPoint && snapMode !== undefined
          ? canvas.grid.getSnappedPoint(rawPoint, { mode: snapMode })
          : { x: Math.round(rawPoint.x / grid) * grid, y: Math.round(rawPoint.y / grid) * grid };
        const tokenDocs = [];
        for (let i = 0; i < result.tokenCount; i++) {
          const doc = await created.getTokenDocument({ x: basePos.x + i * grid, y: basePos.y });
          tokenDocs.push(doc.toObject());
        }
        const placed = await canvas.scene.createEmbeddedDocuments("Token", tokenDocs);
        this.anchor = null;
        this.actor = null;
        placed.forEach((doc, idx) => doc.object?.control({ releaseOthers: idx === 0 }));
      } else {
        canvas.tokens?.releaseAll();
        this.actor = created;
        this.anchor = null;
      }
      if (result.openSheet) created.sheet?.render(true);
      ui.notifications.info(t("Forge.NewNpc.Created", { name: created.name }));
      this.render();
    } finally {
      this.#busy = false;
    }
  }

  static async #onFavorite(event, target) {
    event.stopPropagation();
    const id = normalizeEntryId(target.dataset.entryId, PACK_ID);
    const current = setting("favorites", []).map((other) => normalizeEntryId(other, PACK_ID));
    await game.settings.set(MODULE_ID, "favorites", toggleFavorite(current, id));
    this.render();
  }

  static async #onView(_event, target) {
    await game.settings.set(MODULE_ID, "forgeView", target.dataset.view);
    this.render();
  }

  /** Zdejmuje wybrany szablon ze wszystkich zaznaczonych celów. */
  static async #onRemove(_event, target) {
    await this.#removeDescriptor({
      sourceKey: target.dataset.sourceKey ?? "",
      external: target.dataset.external === "1",
      name: target.dataset.name ?? ""
    });
  }

  async #removeDescriptor(descriptor) {
    if (this.#busy) return;
    const { actors } = this.#resolveTargets();
    if (!actors.length) return;
    this.#busy = true;
    try {
      for (const actor of actors) {
        const ids = findMatchingTemplates(actor, descriptor).map((item) => item.id);
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
      }
    } finally {
      this.#busy = false;
    }
    this.render();
  }

  static async #onClearStack() {
    if (this.#busy) return;
    const { actors } = this.#resolveTargets();
    if (!actors.length) return;
    this.#busy = true;
    try {
      for (const actor of actors) {
        const ids = allTemplates(actor).map((item) => item.id);
        if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
      }
      this.#lastAction = null;
    } finally {
      this.#busy = false;
    }
    this.render();
  }

  static async #onUndo() {
    if (this.#busy || !this.#lastAction) return;
    const action = this.#lastAction;
    this.#busy = true;
    try {
      for (const record of action.created) {
        const actor = await fromUuid(record.actorUuid);
        if (!actor) continue;
        const existingIds = record.itemIds.filter((id) => actor.items.has(id));
        if (existingIds.length) await actor.deleteEmbeddedDocuments("Item", existingIds);
      }
      this.#lastAction = null;
      ui.notifications.info(t("Forge.Undone", { template: action.label }));
    } finally {
      this.#busy = false;
    }
    this.render();
  }

  static #onCategory(_event, target) {
    this.category = target.dataset.category;
    this.render();
  }

  static #onTier(_event, target) {
    const tier = Number(target.dataset.tier);
    if (this.tiers.has(tier)) this.tiers.delete(tier);
    else this.tiers.add(tier);
    this.render();
  }
}

function captureFocus(content) {
  const active = document.activeElement;
  if (!active || !content.contains(active)) return null;
  if (active.name === "forge-search") {
    return { type: "search", start: active.selectionStart, end: active.selectionEnd, dir: active.selectionDirection };
  }
  return {
    type: "attr",
    name: active.getAttribute("name"),
    action: active.dataset.action,
    entryId: active.dataset.entryId,
    category: active.dataset.category,
    tier: active.dataset.tier,
    view: active.dataset.view,
    sourceKey: active.dataset.sourceKey
  };
}

function restoreFocus(content, state) {
  if (!state) return;
  if (state.type === "search") {
    const input = content.querySelector("input[name=forge-search]");
    if (!input) return;
    input.focus({ preventScroll: true });
    if (state.start !== null && state.end !== null) input.setSelectionRange(state.start, state.end, state.dir ?? "none");
    return;
  }
  let selector = "";
  if (state.name) selector = `[name="${CSS.escape(state.name)}"]`;
  else if (state.action) {
    selector = `[data-action="${CSS.escape(state.action)}"]`;
    if (state.entryId) selector += `[data-entry-id="${CSS.escape(state.entryId)}"]`;
    if (state.category) selector += `[data-category="${CSS.escape(state.category)}"]`;
    if (state.tier) selector += `[data-tier="${CSS.escape(state.tier)}"]`;
    if (state.view) selector += `[data-view="${CSS.escape(state.view)}"]`;
    if (state.sourceKey) selector += `[data-source-key="${CSS.escape(state.sourceKey)}"]`;
  }
  if (!selector) return;
  content.querySelector(selector)?.focus({ preventScroll: true });
}

function tierPill(tier) {
  return tier ? `<span class="forge-tier tier-${tier}">${romanTier(tier)}</span>` : "";
}

function extPill(source = "") {
  const tip = source ? ` data-tooltip="${escape(source)}"` : "";
  return `<span class="forge-tier forge-tier-ext"${tip}><i class="fa-solid fa-book" aria-hidden="true"></i></span>`;
}

/** Czyści cache szablonów w Kuźni (po zmianie ustawień albo szablonów w świecie). */
export function invalidateForgeEntries() {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (!forge) return;
  forge.clearEntries();
  if (forge.rendered) forge.render();
}

/** Odświeża otwarty panel, np. po zmianie zaznaczenia albo trybu łączenia. */
export const refreshForge = foundry.utils.debounce(() => {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (forge?.rendered) forge.render();
}, 100);

/** Odświeża Kuźnię tylko wtedy, gdy aktualnie śledzi zmienionego aktora. */
export function refreshForgeForActor(actor) {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (forge?.rendered && forge.isTrackingActor(actor)) refreshForge();
}

/** Odświeża Kuźnię, jeśli zmieniony token należy do aktualnych celów. */
export function refreshForgeForToken(tokenDoc) {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (!forge?.rendered) return;
  if (forge.tokens.some((token) => token.id === tokenDoc?.id || token.document === tokenDoc)) refreshForge();
}

/** Czyści martwe odniesienia po usunięciu tokena ze sceny. */
export function handleDeletedToken(tokenDoc) {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (!forge) return;
  if (forge.anchor && (forge.anchor.id === tokenDoc?.id || forge.anchor.document === tokenDoc)) {
    forge.anchor = null;
  }
  if (forge.rendered) refreshForge();
}

/** Czyści referencję do samodzielnie edytowanego aktora po jego usunięciu. */
export function handleDeletedActor(actor) {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (!forge) return;
  if (forge.actor?.id === actor?.id) forge.actor = null;
  if (forge.rendered) refreshForge();
}

/** Czyści anchor tokena przy zmianie lub zamknięciu sceny. */
export function handleCanvasTearDown() {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (!forge) return;
  forge.anchor = null;
  if (forge.rendered) refreshForge();
}

async function findBaseSpeciesActor(species) {
  const wanted = species.toLowerCase();
  const packs = [...game.packs].filter((pack) => pack.documentName === "Actor")
    .sort((a, b) => Number(b.metadata?.packageName === "wfrp4e-core") - Number(a.metadata?.packageName === "wfrp4e-core"));
  for (const pack of packs) {
    const index = await pack.getIndex({ fields: ["flags.babele.originalName"] });
    const match = index.find((entry) => (entry.flags?.babele?.originalName ?? entry.name ?? "").toLowerCase() === wanted);
    if (match) return (await pack.getDocument(match._id))?.toObject() ?? null;
  }
  return null;
}

/** Czyści samodzielnego aktora, gdy MG zaznaczy token na scenie. */
export function clearForgeActor() {
  const forge = foundry.applications.instances.get(TemplateForge.DEFAULT_OPTIONS.id);
  if (forge) forge.actor = null;
}

/** Przycisk Kuźni w nagłówku katalogu Aktorów (tylko MG). */
export function addDirectoryButton(app, html) {
  if (!game.user.isGM) return;
  const root = html instanceof HTMLElement ? html : (html?.[0] ?? app?.element);
  if (!(root instanceof HTMLElement) || root.querySelector(".wfrp4e-npc-templates-dir")) return;
  const header = root.querySelector(".header-actions") || root.querySelector(".directory-header");
  if (!header) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "wfrp4e-npc-templates-dir";
  button.dataset.tooltip = t("Forge.DirectoryTooltip");
  button.innerHTML = `<i class="fa-solid fa-hammer" aria-hidden="true"></i> ${t("Forge.DirectoryButton")}`;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    TemplateForge.open();
  });
  header.appendChild(button);
}

/** Przycisk Kuźni w prawej kolumnie HUD-a tokena (tylko MG). */
export function addHudButton(hud, html) {
  if (!game.user.isGM) return;
  const token = hud.object;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const column = root?.querySelector(".col.right");
  if (!token?.actor || !column || column.querySelector(".wfrp4e-npc-templates-hud")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon wfrp4e-npc-templates-hud";
  button.dataset.tooltip = t("Forge.HudButton");
  button.setAttribute("aria-label", t("Forge.HudButton"));
  button.innerHTML = `<i class="fa-solid fa-hammer" aria-hidden="true"></i>`;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    TemplateForge.open(token);
  });
  column.appendChild(button);
}
