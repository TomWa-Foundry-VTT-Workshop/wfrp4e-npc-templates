/**
 * Logika Kuźni przeciwnika i odznaki MG (czyste funkcje, bez Foundry).
 */
import { needsDeityChoice, withDeity } from "./deity.mjs";
import { needsLoreChoice, withLore } from "./lore.mjs";
import { combineCharacteristics, projectSkill } from "./stacking.mjs";

export const ROMAN = ["I", "II", "III", "IV", "V"];

/** Kolejność kategorii w panelu (id z flagi szablonu). */
export const CATEGORIES = ["roles", "tiers", "traits", "people"];

/** Kategoria szablonów z oficjalnych modułów i ze świata. */
export const EXTERNAL_CATEGORY = "official";

/** Kolory tierów: od szarego (I) do czerwonego (V). */
export const TIER_COLORS = [0x8a8a8a, 0x3f8f4f, 0x2f6fb0, 0x7a3fb0, 0xb03a2e];

/** Neutralny kolor odznaki dla zewnętrznych szablonów bez własnego tieru. */
export const EXTERNAL_BADGE_COLOR = 0x8a6d3b;

/** Czyści prefiks nazwy modułu WFRP4e, np. "WFRP4e - Up in Arms" → "Up in Arms". */
export function cleanSourceTitle(title) {
  return String(title ?? "").replace(/^WFRP4e\s*[-–:]\s*/i, "").trim();
}

/** Zapewnia pełne UUID wpisu: stare 16-znakowe ID z wersji <=0.8 mapuje na nasze kompendium. */
export function normalizeEntryId(id, defaultPackId) {
  const value = String(id ?? "");
  return value.includes(".") ? value : `Compendium.${defaultPackId}.Item.${value}`;
}

/** Cyfra rzymska tieru albo pusty tekst dla nieznanego. */
export function romanTier(tier) {
  return ROMAN[tier - 1] ?? "";
}

/** Nazwa szablonu bez dopisku tieru, np. "Boss (Tier IV)" → "Boss". */
export function stripTier(name) {
  return String(name).replace(/\s*\(Tier [IVX]+\)$/, "");
}

/**
 * Lista ostatnio użytych: nowy na początku, bez powtórzeń, najwyżej `limit` pozycji.
 */
export function pushRecent(recent = [], id, limit = 6) {
  return [id, ...recent.filter((other) => other !== id)].slice(0, limit);
}

/** Przełącza ulubiony szablon (dodaje albo usuwa id). */
export function toggleFavorite(favorites = [], id) {
  return favorites.includes(id) ? favorites.filter((other) => other !== id) : [...favorites, id];
}

/** Usuwa polskie znaki i wielkość liter, żeby wyszukiwanie było odporne na pisownię. */
function fold(text) {
  return String(text).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
}

/**
 * Szablony widoczne w panelu.
 * @param {{name: string, tier: number, category: string, group: string}[]} entries
 * @param {{search?: string, category?: string, tiers?: Set<number>, coreOnly?: boolean}} filter – category "all" albo id kategorii; pusty zbiór tierów = wszystkie;
 *   coreOnly – tylko widok „Podstawowe” (wyszukiwanie zawsze przeszukuje wszystkie)
 */
export function filterTemplates(entries, { search = "", category = "all", tiers = new Set(), coreOnly = false } = {}) {
  const words = fold(search).split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (coreOnly && !words.length && category !== EXTERNAL_CATEGORY && !entry.core) return false;
    if (category !== "all" && entry.category !== category) return false;
    if (tiers.size && !tiers.has(entry.tier)) return false;
    const haystack = fold(`${stripTier(entry.name)} ${entry.group ?? ""} ${entry.source ?? ""} ${entry.subGroup ?? ""}`);
    return words.every((word) => haystack.includes(word));
  });
}

/**
 * Podsumowanie szablonów nałożonych na aktora: najwyższy tier, liczba i lista od najsilniejszego.
 * @param {{name: string, tier?: number, external?: boolean, source?: string}[]} templates
 */
export function summarizeStack(templates) {
  const list = templates
    .map((template) => ({ name: stripTier(template.name), tier: template.tier ?? 0, external: !!template.external, source: template.source ?? "" }))
    .sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name));
  const tier = list.reduce((max, entry) => Math.max(max, entry.tier), 0);
  return { tier, count: list.length, list, signature: list.map((entry) => `${entry.tier}:${entry.external ? "ext:" : ""}${entry.name}`).join("|") };
}

/**
 * Dopiski w imieniu według ustawienia: "all" – tytuł i rola, "titles" – tylko tytuł przed imieniem (np. „Sierżant”),
 * "none" – imię bez zmian. Rola w nawiasie zdradza graczom, kim jest przeciwnik, więc domyślnie znika.
 */
export function affixesFor(mode, { pre = "", post = "" } = {}) {
  if (mode === "all") return { pre, post };
  if (mode === "none") return { pre: "", post: "" };
  return { pre, post: "" };
}

/**
 * Cele z zaznaczonych tokenów: każdy aktor raz. Tokeny połączone z tym samym aktorem zmienią się wszystkie naraz,
 * więc zwracamy też, ile tokenów dzieli aktora z innym.
 * @param {{actor: {uuid: string}|null}[]} tokens
 */
export function uniqueTargets(tokens) {
  const actors = new Map();
  let shared = 0;
  for (const token of tokens) {
    if (!token.actor) continue;
    if (actors.has(token.actor.uuid)) shared += 1;
    else actors.set(token.actor.uuid, token.actor);
  }
  return { actors: [...actors.values()], shared };
}

const CHARACTERISTICS = ["ws", "bs", "s", "t", "i", "ag", "dex", "int", "wp", "fel"];

/** Modyfikatory cech z systemowych cech stworzeń (do podglądu w Kuźni). */
export const TRAIT_CHARACTERISTICS = {
  Big: { s: 10, t: 10, ag: -5 },
  Brute: { s: 10, t: 10, ag: -10 },
  Cunning: { i: 10, int: 10, fel: 10 },
  Elite: { ws: 20, bs: 20, wp: 20 },
  Fast: { ag: 10 },
  Leader: { wp: 10, fel: 10 },
  Tough: { t: 10, wp: 10 }
};

/**
 * Sumuje przyrosty cech z cech stworzeń szablonu, pomijając te, które aktor już ma.
 * @param {string[]} traitNames – angielskie nazwy cech z szablonu
 * @param {Set<string>} [ownedNames] – angielskie lub przetłumaczone nazwy już posiadanych cech
 */
export function traitCharacteristics(traitNames = [], ownedNames = new Set()) {
  const delta = {};
  for (const name of new Set(traitNames)) {
    if (ownedNames.has(name)) continue;
    for (const [key, value] of Object.entries(TRAIT_CHARACTERISTICS[name] ?? {})) {
      delta[key] = (delta[key] ?? 0) + value;
    }
  }
  return delta;
}

/** Bazowe cechy rasowe dla szybkiego tworzenia NPC (gdy brak aktora w kompendium). */
export const BASE_SPECIES = {
  Human: { ws: 30, bs: 30, s: 30, t: 30, i: 30, ag: 30, dex: 30, int: 30, wp: 30, fel: 30, move: 4 },
  Dwarf: { ws: 40, bs: 30, s: 30, t: 40, i: 30, ag: 20, dex: 40, int: 30, wp: 40, fel: 20, move: 3 },
  Halfling: { ws: 20, bs: 40, s: 20, t: 30, i: 30, ag: 30, dex: 40, int: 30, wp: 40, fel: 40, move: 3 },
  "High Elf": { ws: 40, bs: 40, s: 30, t: 30, i: 50, ag: 40, dex: 40, int: 40, wp: 40, fel: 30, move: 5 },
  "Wood Elf": { ws: 40, bs: 40, s: 30, t: 30, i: 50, ag: 40, dex: 40, int: 40, wp: 40, fel: 30, move: 5 }
};

/** Dane nowego aktora NPC: klon z kompendium albo domyślna baza rasowa. */
export function baseNpcData({ species = "Human", name = "", sourceData = null } = {}) {
  const finalName = String(name || "").trim() || species;
  if (sourceData) {
    const data = structuredClone(sourceData);
    delete data._id;
    delete data.folder;
    delete data.sort;
    data.name = finalName;
    return data;
  }
  const stats = BASE_SPECIES[species] ?? BASE_SPECIES.Human;
  const characteristics = Object.fromEntries(CHARACTERISTICS.map((key) => [key, { initial: stats[key], advances: 0 }]));
  return {
    name: finalName,
    type: "npc",
    system: {
      characteristics,
      details: { species: { value: species }, move: { value: stats.move } }
    }
  };
}

/** Lista z grupami wyboru: zwykłe pozycje jako tekst, grupa jako { oneOf: [...] } w miejscu pierwszej opcji. */
function withChoices(list, format) {
  const result = [];
  const groups = new Map();
  for (const entry of list) {
    if (!entry.group) {
      result.push(format(entry));
      continue;
    }
    if (!groups.has(entry.group)) {
      groups.set(entry.group, { oneOf: [] });
      result.push(groups.get(entry.group));
    }
    groups.get(entry.group).oneOf.push(format(entry));
  }
  return result;
}

function flattenTrappingText(node, gearName) {
  if (!node) return "";
  if (node.type === "option") return gearName(node.id) ?? "";
  const parts = (node.options ?? []).map((child) => flattenTrappingText(child, gearName)).filter(Boolean);
  return parts.join(node.type === "or" ? " / " : " + ");
}

function describeTrappingNode(node, gearName) {
  if (!node) return null;
  if (node.type === "option") return gearName(node.id);
  if (node.type === "or") {
    const oneOf = (node.options ?? []).map((child) => (child.type === "option" ? gearName(child.id) : flattenTrappingText(child, gearName))).filter(Boolean);
    return oneOf.length ? { oneOf } : null;
  }
  const text = flattenTrappingText(node, gearName);
  return text || null;
}

/**
 * Czytelny opis szablonu do podglądu w Kuźni.
 * @param {object} source – dane szablonu (system z dokumentu)
 * @param {object} [flags] – flagi modułu (spells, loreChoice)
 * @param {{translate?: (name: string) => string, abbrev?: Object<string,string>, spellName?: (uuid: string) => string,
 *   specification?: (value: string) => string, affixMode?: string, deityLabel?: string, effects?: string[]}} [options] – affixMode jak ustawienie dopisków w imieniu
 */
export function describeTemplate(source, flags = {}, { translate = (name) => name, abbrev = {}, spellName = (uuid) => uuid, specification = (value) => value, affixMode = "all", deityLabel = "?", effects = [] } = {}) {
  // Jak przy nakładaniu: jeden wybór tradycji zastępuje osobne wybory Splatania, talentu magii i Nasycenia,
  // a jeden wybór bóstwa – osobne Błogosławieństwo i Inwokację
  const chooseLore = needsLoreChoice(source);
  const chooseDeity = needsDeityChoice(source);
  let system = source;
  if (chooseLore) system = withLore(system, { lore: "*", channelling: null, talent: null, suffuse: null });
  if (chooseDeity) system = withDeity(system, deityLabel);
  const characteristics = CHARACTERISTICS
    .filter((key) => system.characteristics?.[key])
    .map((key) => {
      const value = system.characteristics[key];
      return { label: abbrev[key] ?? key.toUpperCase(), value: value > 0 ? `+${value}` : String(value) };
    });
  const skills = withChoices(system.skills?.list ?? [], ({ name, advances, specialisations }) => {
    const label = specialisations > 1 ? `${translate(name)} (×${specialisations})` : translate(name);
    return `${label} +${advances ?? 0}`;
  });
  const talents = withChoices(system.talents?.list ?? [], ({ name, advances }) => ((advances ?? 1) > 1 ? `${translate(name)} ×${advances}` : translate(name)));
  const traits = (system.traits?.list ?? []).map(({ name, diff }) => {
    const value = diff?.system?.specification?.value;
    return value ? `${translate(name)} ${specification(value)}` : translate(name);
  });
  const options = new Map((system.trappings?.options ?? []).map((option) => [option.id, option]));
  const gearName = (id) => {
    const option = options.get(id);
    if (!option) return null;
    const quantity = option.diff?.system?.quantity?.value;
    return quantity ? `${translate(option.name)} ×${quantity}` : translate(option.name);
  };
  const root = system.trappings?.structure;
  const trappings = root?.type === "or"
    ? [describeTrappingNode(root, gearName)].filter(Boolean)
    : (root?.options ?? []).map((node) => describeTrappingNode(node, gearName)).filter(Boolean);
  const lores = (system.lores?.list ?? []).map(({ name, number }) => ({ lore: String(name).toLowerCase() === "petty" ? "petty" : name, number }));
  const spells = (flags.spells ?? []).map(spellName);
  // Moc magiczna: rozwinięcia tylko dla umiejętności, które aktor już ma
  const boosts = Object.entries(flags.boost ?? {}).map(([name, advances]) => `${translate(name)} +${advances}`);
  const { pre, post } = affixesFor(affixMode, system.alterName ?? {});
  const effectList = effects.filter(Boolean);
  return { characteristics, skills, talents, traits, trappings, lores, spells, boosts, effects: effectList, pre, post, loreChoice: flags.loreChoice ?? null, chooseLore, chooseDeity, requiresMagic: flags.requires === "magic", requiresFaith: flags.requires === "faith", woundsMax: flags.woundsMax ?? null };
}

/**
 * Cechy aktora teraz i po nałożeniu podglądanego szablonu, według trybu łączenia.
 * Zewnętrzne (oficjalne) szablony zawsze sumują się z naszymi warstwami (zgodnie z apply.mjs).
 * @param {Object<string, number>} values – obecne wartości cech aktora (z modyfikatorami szablonów)
 * @param {Object<string, number>[]} applied – modyfikatory szablonów modułu nałożonych na aktora
 * @param {Object<string, number>|null} preview – modyfikatory podglądanego szablonu
 * @param {{layers?: string[], previewLayer?: string, traitDelta?: Object<string, number>|null, externalApplied?: Object<string, number>[], previewExternal?: boolean}} [options]
 * @returns {{key: string, value: number, fromTemplates: number, projected: number|null}[]}
 */
export function projectCharacteristics(values, applied, preview, mode = "layers", { layers = [], previewLayer = "preview", traitDelta = null, externalApplied = [], previewExternal = false } = {}) {
  const managedCurrent = combineCharacteristics(applied, mode, layers);
  const extCurrent = combineCharacteristics(externalApplied, "sum");
  const managedNext = preview && !previewExternal ? combineCharacteristics([...applied, preview], mode, [...layers, previewLayer]) : managedCurrent;
  const showPreview = !!(preview || traitDelta);
  return CHARACTERISTICS.map((key) => {
    const value = Number(values?.[key]) || 0;
    const fromTemplates = managedCurrent[key] + extCurrent[key];
    const extDelta = preview && previewExternal ? (Number(preview[key]) || 0) : 0;
    const nextTotal = managedNext[key] + extCurrent[key] + extDelta;
    const projected = showPreview ? value - fromTemplates + nextTotal + (Number(traitDelta?.[key]) || 0) : null;
    return { key, value, fromTemplates, projected: projected === value ? null : projected };
  });
}

/**
 * Umiejętności z rozwinięciami teraz i po nałożeniu podglądanego szablonu. Pokazuje rozwinięte umiejętności aktora
 * i wszystkie, które doda szablon (wybory „jedno z” pomija, bo zależą od decyzji przy nakładaniu).
 * @param {{name: string, advances: number, stack?: object|null}[]} owned – umiejętności aktora (nazwy w aktywnym tłumaczeniu) ze stanem łączenia
 * @param {{name: string, advances: number}[]} added – umiejętności szablonu bez grup wyboru (nazwy w aktywnym tłumaczeniu)
 * @param {{layers?: Object<string,string>, layer?: string}} [context] – warstwy nałożonych szablonów i warstwa podglądanego
 */
export function projectSkills(owned, added = [], mode = "layers", { layers = {}, layer = "preview" } = {}) {
  const rows = new Map();
  for (const { name, advances } of owned) if (advances > 0) rows.set(name, { name, advances, projected: null });
  for (const { name, advances } of added) {
    const current = owned.find((skill) => skill.name === name);
    const before = current ? current.advances : null;
    const projected = projectSkill(before, advances, mode, { stack: current?.stack ?? null, layers, layer });
    if (projected === before) continue;
    rows.set(name, { name, advances: before, projected });
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}
