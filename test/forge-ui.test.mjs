import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MODULE_ID, PACK_ID } from "../scripts/constants.mjs";
import { EXTERNAL_BADGE_COLOR, EXTERNAL_CATEGORY, SHORTCUTS_CATEGORY, TIER_COLORS } from "../scripts/forge-model.mjs";

const savedGlobals = {};
const GLOBAL_KEYS = ["foundry", "game", "canvas", "ui", "Hooks", "Actor", "PIXI", "TextEditor", "fromUuid", "fromUuidSync", "document", "window", "CSS", "HTMLElement", "CONST"];

/** Minimalny element DOM wystarczający do testowania HTML zwracanego przez TemplateForge i badge.mjs. */
class MockElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.className = "";
    this.innerHTML = "";
    this.children = [];
    this.listeners = new Map();
    this.dataset = {};
    this.style = {};
    this.attributes = new Map();
    this.removed = false;
    this.rect = { left: 0, top: 0, width: 200, height: 120 };
  }

  get classList() {
    const classes = new Set(this.className.split(/\s+/).filter(Boolean));
    return {
      contains: (c) => classes.has(c),
      add: (c) => {
        classes.add(c);
        this.className = [...classes].join(" ");
      },
      remove: (c) => {
        classes.delete(c);
        this.className = [...classes].join(" ");
      }
    };
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  replaceChildren(...nodes) {
    this.children = [...nodes];
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }

  querySelector(selector) {
    if (selector === ".forge-list" && this.innerHTML.includes("forge-list")) return new MockElement("ol");
    if (selector === ".forge-preview-scroll" && this.innerHTML.includes("forge-preview-scroll")) return new MockElement("div");
    if (selector === ".forge-mini" && this.className.includes("forge-mini")) return this;
    if (selector === "input[name=forge-search]") return new MockElement("input");
    if (selector === "select[name=forge-focus]") return null;
    if (selector === "details.forge-details") return null;
    return null;
  }

  querySelectorAll() {
    return [];
  }

  contains() {
    return false;
  }

  getBoundingClientRect() {
    return this.rect;
  }

  remove() {
    this.removed = true;
  }
}

class MockContainer {
  constructor() {
    this.children = [];
    this.destroyed = false;
    this.eventMode = "auto";
    this.zIndex = 0;
    this.key = null;
    this.position = {
      x: 0,
      y: 0,
      set: (x, y) => {
        this.position.x = x;
        this.position.y = y;
      }
    };
  }

  get width() {
    return this.children.reduce((max, child) => Math.max(max, child.width ?? 0), 0);
  }

  get height() {
    return this.children.reduce((max, child) => Math.max(max, child.height ?? 0), 0);
  }

  addChild(...items) {
    this.children.push(...items);
  }

  removeChildren() {
    const old = this.children;
    this.children = [];
    return old;
  }

  destroy() {
    this.destroyed = true;
    this.children = [];
  }
}

class MockText {
  constructor(text, style = {}) {
    this.text = text;
    this.style = style;
    this.resolution = 1;
    this.width = String(text).length * 8 + 4;
    this.height = 16;
    this.position = {
      x: 0,
      y: 0,
      set: (x, y) => {
        this.position.x = x;
        this.position.y = y;
      }
    };
  }

  destroy() {}
}

class MockGraphics {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.fills = [];
    this.strokes = [];
    this.rects = [];
  }

  beginFill(color, alpha) {
    this.fills.push({ color, alpha });
    return this;
  }

  lineStyle(width, color, alpha) {
    this.strokes.push({ width, color, alpha });
    return this;
  }

  drawRoundedRect(x, y, w, h, r) {
    this.rects.push({ x, y, w, h, r });
    this.width = Math.max(this.width, w);
    this.height = Math.max(this.height, h);
    return this;
  }

  endFill() {
    return this;
  }

  destroy() {}
}

function makeTemplateDoc({
  uuid,
  name,
  tier = 0,
  category = "",
  layer = "",
  core = false,
  quick = 0,
  requires = null,
  external = false,
  characteristics = {},
  skills = [],
  talents = [],
  traits = [],
  woundsMax = null,
  description = "<p>Opis szablonu</p>",
  gmdescription = "<p>Wskazówka MG</p>"
}) {
  const flags = external ? {} : {
    [MODULE_ID]: {
      managed: true,
      tier,
      category,
      layer: layer || category,
      ...(core ? { core: true } : {}),
      ...(quick ? { quick } : {}),
      ...(requires ? { requires } : {}),
      ...(woundsMax ? { woundsMax } : {})
    }
  };
  const doc = {
    _id: uuid.split(".").at(-1),
    id: uuid.split(".").at(-1),
    uuid,
    name,
    type: "template",
    img: "icons/svg/sword.svg",
    flags,
    effects: [],
    system: {
      description: { value: description },
      gmdescription: { value: gmdescription },
      alterName: { pre: "", post: "" },
      characteristics: { ws: 0, bs: 0, s: 0, t: 0, i: 0, ag: 0, dex: 0, int: 0, wp: 0, fel: 0, ...characteristics },
      skills: { list: skills },
      talents: { list: talents },
      lores: { list: [] },
      traits: { list: traits },
      trappings: { structure: { type: "and", options: [] }, options: [] }
    },
    _stats: { compendiumSource: uuid },
    toObject() {
      return structuredClone({
        name: this.name,
        type: this.type,
        img: this.img,
        flags: this.flags,
        effects: this.effects,
        system: this.system,
        _stats: this._stats
      });
    }
  };
  return doc;
}

function makeActor({
  id = "actor1",
  name = "Orc",
  type = "npc",
  templates = [],
  skills = [],
  talents = [],
  traits = [],
  stats = { ws: 35, bs: 25, s: 35, t: 45, i: 25, ag: 25, dex: 25, int: 25, wp: 30, fel: 20 },
  wounds = { value: 15, max: 15 },
  size = "avg"
} = {}) {
  let nextItemId = 1;
  const items = new Map();
  const actor = {
    id,
    uuid: `Actor.${id}`,
    name,
    type,
    system: {
      characteristics: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, { value: v, initial: v, advances: 0 }])),
      status: { wounds: { ...wounds } },
      details: { size: { value: size } }
    },
    items,
    get itemTypes() {
      const grouped = { template: [], skill: [], talent: [], trait: [], spell: [], prayer: [] };
      for (const item of items.values()) {
        if (grouped[item.type]) grouped[item.type].push(item);
      }
      return grouped;
    },
    getActiveTokens: () => [],
    async createEmbeddedDocuments(docType, dataList) {
      if (docType !== "Item") return [];
      const created = [];
      for (const raw of dataList) {
        const itemId = `item_${nextItemId++}`;
        const item = {
          ...structuredClone(raw),
          id: itemId,
          parent: actor,
          getFlag: (ns, key) => raw.flags?.[ns]?.[key]
        };
        items.set(itemId, item);
        created.push(item);
      }
      return created;
    },
    async deleteEmbeddedDocuments(docType, ids) {
      if (docType !== "Item") return [];
      const deleted = [];
      for (const itemId of ids) {
        if (items.has(itemId)) {
          deleted.push(items.get(itemId));
          items.delete(itemId);
        }
      }
      return deleted;
    },
    async getTokenDocument(overrides = {}) {
      const data = { name: actor.name, actorId: actor.id, actorLink: false, x: 0, y: 0, ...overrides };
      return { toObject: () => structuredClone(data) };
    },
    sheet: {
      renderCalls: 0,
      render() {
        this.renderCalls++;
      }
    }
  };
  for (const tpl of templates) {
    const itemId = tpl.id ?? `item_${nextItemId++}`;
    items.set(itemId, { ...tpl, id: itemId, parent: actor, type: "template" });
  }
  for (const sk of skills) {
    const itemId = `item_${nextItemId++}`;
    items.set(itemId, { id: itemId, type: "skill", name: sk.name, system: { advances: { value: sk.advances ?? 0 } }, flags: sk.flags ?? {} });
  }
  for (const tl of talents) {
    const itemId = `item_${nextItemId++}`;
    items.set(itemId, { id: itemId, type: "talent", name: tl.name, flags: tl.flags ?? {} });
  }
  for (const tr of traits) {
    const itemId = `item_${nextItemId++}`;
    items.set(itemId, {
      id: itemId,
      type: "trait",
      name: tr.name,
      disabled: tr.disabled === true,
      included: tr.included !== false,
      system: { disabled: tr.systemDisabled === true, specification: { value: tr.value ?? "" } },
      flags: tr.flags ?? {}
    });
  }
  globalThis.game?.actors?.set(id, actor);
  return actor;
}

function makeToken({ id = "tok1", name = "Orc", actor = null, actorLink = false, x = 100, y = 100, w = 100, h = 100, scene = globalThis.canvas?.scene } = {}) {
  const token = {
    id,
    name,
    actor,
    scene,
    x,
    y,
    w,
    h,
    destroyed: false,
    children: [],
    controlCalls: [],
    document: { id, actorLink },
    addChild(child) {
      this.children.push(child);
    },
    control(opts) {
      this.controlCalls.push(opts);
    }
  };
  if (actor) {
    const prevGet = actor.getActiveTokens;
    actor.getActiveTokens = () => [...prevGet(), token];
  }
  return token;
}

let forgeMod;
let badgeMod;
let mainMod;
let translations;
let clientSettings;
let uuidRegistry;
let hooksMap;
let hookOnceMap;
let createdTokensOnScene;
let createdActors;
let nextPromptResult;
let promptCalls;
let notifications;
let releaseAllCount;
let bodyChildren;

function resetWorld({ docs = [], externalPacks = [] } = {}) {
  clientSettings = new Map([
    ["forgeView", "core"],
    ["favorites", []],
    ["recent", []],
    ["stacking", "layers"],
    ["nameAffixes", "titles"],
    ["showExternal", true],
    ["localizeExternal", true]
  ]);
  uuidRegistry = new Map();
  createdTokensOnScene = [];
  createdActors = [];
  promptCalls = [];
  nextPromptResult = null;
  notifications = { info: [], warn: [] };
  releaseAllCount = 0;
  bodyChildren = [];

  for (const doc of docs) uuidRegistry.set(doc.uuid, doc);

  const folders = new Map([
    ["f_tiers", { name: "Poziom zagrożenia", sort: 2000 }],
    ["f_magic", { name: "Moc magiczna", sort: 2500 }],
    ["f_faith", { name: "Moc wiary", sort: 2600 }],
    ["f_roles", { name: "Role", sort: 1000 }]
  ]);

  const managedPack = {
    collection: PACK_ID,
    documentName: "Item",
    folders,
    async getIndex() {
      return docs.map((d) => ({
        _id: d.id,
        name: d.name,
        img: d.img,
        type: d.type,
        folder: d.folder ?? "f_tiers",
        flags: d.flags
      }));
    }
  };

  const actorsStore = new Map();
  globalThis.game = {
    user: { id: "gm1", isGM: true },
    system: { id: "wfrp4e" },
    settings: {
      register: () => {},
      get: (_ns, key) => clientSettings.get(key),
      set: async (_ns, key, val) => {
        clientSettings.set(key, val);
      }
    },
    packs: Object.assign([managedPack, ...externalPacks], {
      get: (col) => [managedPack, ...externalPacks].find((p) => p.collection === col)
    }),
    items: Object.assign([], { filter: (fn) => [].filter(fn) }),
    actors: actorsStore,
    modules: {
      get: (id) => (id === MODULE_ID ? { api: {} } : (id === "wfrp4e-core" ? { active: true } : { title: `WFRP4e - ${id}` }))
    },
    wfrp4e: {
      config: {
        characteristicsAbbrev: { ws: "WW", bs: "US", s: "S", t: "Wt", i: "I", ag: "Zw", dex: "Zr", int: "Int", wp: "SW", fel: "Ogd" },
        actorSizes: { avg: "Przeciętny", lrg: "Duży" },
        magicLores: {}
      },
      tags: { getPacksWithTag: () => [] }
    },
    i18n: {
      translations: { WFRP4E_TEMPLATES: translations.WFRP4E_TEMPLATES },
      has: (key) => resolveI18n(key) !== null,
      localize: (key) => resolveI18n(key) ?? key,
      format: (key, data = {}) => {
        let text = resolveI18n(key) ?? key;
        for (const [k, v] of Object.entries(data)) text = text.replaceAll(`{${k}}`, String(v));
        return text;
      }
    }
  };

  globalThis.CONST = { GRID_SNAPPING_MODES: { TOP_LEFT_VERTEX: 4 } };
  globalThis.canvas = {
    ready: true,
    dimensions: { size: 100, width: 2000, height: 2000 },
    stage: { pivot: { x: 500, y: 500 } },
    grid: { getSnappedPoint: (pt, { mode }) => ({ x: pt.x + (mode ? 0 : 0), y: pt.y }) },
    tokens: {
      controlled: [],
      placeables: [],
      releaseAll: () => {
        releaseAllCount++;
        globalThis.canvas.tokens.controlled = [];
      }
    },
    scene: {
      id: "scene1",
      async createEmbeddedDocuments(type, tokenDocs) {
        if (type !== "Token") return [];
        const out = tokenDocs.map((td, idx) => {
          const actor = actorsStore.get(td.actorId) ?? createdActors.at(-1);
          const tok = makeToken({ id: `placed_${idx + 1}`, name: td.name, actor, x: td.x, y: td.y });
          return {
            id: tok.id,
            object: tok,
            toObject: () => td
          };
        });
        createdTokensOnScene.push(...out);
        return out;
      }
    },
    clientCoordinatesFromCanvas: ({ x, y }) => ({ x, y })
  };

  globalThis.Actor = {
    async create(data) {
      const actor = makeActor({ id: `npc_${createdActors.length + 1}`, name: data.name, type: data.type ?? "npc" });
      actorsStore.set(actor.id, actor);
      createdActors.push(actor);
      return actor;
    }
  };

  globalThis.foundry.applications.instances.clear();
}

function resolveI18n(path) {
  const parts = String(path).split(".");
  let node = translations;
  for (const part of parts) {
    if (!node || typeof node !== "object" || !(part in node)) return null;
    node = node[part];
  }
  return typeof node === "string" ? node : null;
}

function createSampleCatalog() {
  return [
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.minion`, name: "Minion (Tier I)", tier: 1, category: "tiers", layer: "tiers", core: true, quick: 1, woundsMax: 1 }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.seasoned`, name: "Zaprawiony (Tier II)", tier: 2, category: "tiers", layer: "tiers", core: true, quick: 2, characteristics: { ws: 10, bs: 10 } }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.elite`, name: "Elitarny (Tier III)", tier: 3, category: "tiers", layer: "tiers", core: true, quick: 3, characteristics: { ws: 15 } }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.boss`, name: "Boss (Tier IV)", tier: 4, category: "tiers", layer: "tiers", core: true, quick: 4, characteristics: { ws: 20, t: 10 } }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.legend`, name: "Legenda (Tier V)", tier: 5, category: "tiers", layer: "tiers", core: true, quick: 5, characteristics: { ws: 25, t: 15 } }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.adept`, name: "Wprawny mag (Tier II)", tier: 2, category: "tiers", layer: "magic", core: true, quick: 6, requires: "magic" }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.mighty`, name: "Potężny mag (Tier III)", tier: 3, category: "tiers", layer: "magic", core: true, quick: 7, requires: "magic" }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.archmage`, name: "Arcymag (Tier IV)", tier: 4, category: "tiers", layer: "magic", core: true, quick: 8, requires: "magic" }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.devout`, name: "Gorliwy (Tier II)", tier: 2, category: "tiers", layer: "faith", core: true, quick: 9, requires: "faith" }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.zealous`, name: "Żarliwy (Tier III)", tier: 3, category: "tiers", layer: "faith", core: true, quick: 10, requires: "faith" }),
    makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.chosen`, name: "Wybraniec bogów (Tier IV)", tier: 4, category: "tiers", layer: "faith", core: true, quick: 11, requires: "faith" }),
    makeTemplateDoc({
      uuid: `Compendium.${PACK_ID}.Item.warlord`,
      name: "Wódz wojenny (Tier IV)",
      tier: 4,
      category: "roles",
      layer: "roles",
      core: true,
      characteristics: { ws: 10, s: 5, t: 5, wp: 20 },
      traits: [{ name: "Size", diff: { system: { specification: { value: "lrg" } } } }],
      description: "<p>Dowódca hordy @UUID[Actor.1]</p>",
      gmdescription: "<p>Łącz z @Condition[Fear]</p>"
    })
  ];
}

describe("Kuźnia przeciwnika – testy UI, odznaki, hooków i WCAG", () => {
  beforeAll(async () => {
    for (const key of GLOBAL_KEYS) savedGlobals[key] = globalThis[key];
    translations = JSON.parse(readFileSync(new URL("../lang/pl.json", import.meta.url), "utf8"));
    hooksMap = new Map();
    hookOnceMap = new Map();

    class MockApplicationV2 {
      constructor() {
        this.rendered = false;
        this.minimized = false;
        this.element = new MockElement("section");
        this.position = { ...this.constructor.DEFAULT_OPTIONS.position };
        this.maximizeCalls = 0;
        this.bringToFrontCalls = 0;
        this.closeCalls = 0;
        globalThis.foundry.applications.instances.set(this.constructor.DEFAULT_OPTIONS.id, this);
      }

      async render(opts = {}) {
        if (opts.position) Object.assign(this.position, opts.position);
        await this._prepareContext();
        const el = await this._renderHTML();
        this._replaceHTML(el, this.element);
        this.rendered = true;
        return this;
      }

      setPosition(pos) {
        Object.assign(this.position, pos);
      }

      maximize() {
        this.minimized = false;
        this.maximizeCalls++;
      }

      bringToFront() {
        this.bringToFrontCalls++;
      }

      close() {
        this.rendered = false;
        this.closeCalls++;
      }
    }

    globalThis.HTMLElement = MockElement;
    globalThis.CSS = { escape: (s) => String(s) };
    globalThis.window = { devicePixelRatio: 2, innerWidth: 1280, innerHeight: 800 };
    globalThis.document = {
      activeElement: null,
      createElement: (tag) => new MockElement(tag),
      body: {
        appendChild: (node) => {
          bodyChildren.push(node);
          return node;
        }
      }
    };
    globalThis.PIXI = { Container: MockContainer, Text: MockText, Graphics: MockGraphics };
    globalThis.TextEditor = {
      enrichHTML: async (html) => String(html).replace(/@UUID\[([^\]]+)\]/g, "<a class=\"content-link\">$1</a>")
    };
    globalThis.Hooks = {
      on(name, fn) {
        if (!hooksMap.has(name)) hooksMap.set(name, []);
        hooksMap.get(name).push(fn);
      },
      once(name, fn) {
        if (!hookOnceMap.has(name)) hookOnceMap.set(name, []);
        hookOnceMap.get(name).push(fn);
      }
    };
    globalThis.ui = {
      notifications: {
        info: (msg) => notifications.info.push(msg),
        warn: (msg) => notifications.warn.push(msg)
      }
    };
    globalThis.foundry = {
      applications: {
        instances: new Map(),
        api: {
          ApplicationV2: MockApplicationV2,
          DialogV2: {
            prompt: async (cfg) => {
              promptCalls.push(cfg);
              return nextPromptResult;
            }
          }
        }
      },
      utils: {
        debounce: (fn) => fn,
        escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      }
    };
    globalThis.fromUuid = async (uuid) => uuidRegistry.get(uuid)
      ?? [...globalThis.game.actors.values()].find((actor) => actor.uuid === uuid)
      ?? null;
    globalThis.fromUuidSync = (uuid) => uuidRegistry.get(uuid)
      ?? [...globalThis.game.actors.values()].find((actor) => actor.uuid === uuid)
      ?? null;

    resetWorld({ docs: createSampleCatalog() });
    forgeMod = await import("../scripts/forge.mjs");
    badgeMod = await import("../scripts/badge.mjs");
    mainMod = await import("../scripts/main.mjs");
  });

  afterAll(() => {
    for (const key of GLOBAL_KEYS) {
      if (savedGlobals[key] === undefined) delete globalThis[key];
      else globalThis[key] = savedGlobals[key];
    }
  });

  beforeEach(() => {
    resetWorld({ docs: createSampleCatalog() });
  });

  it("1. Tryb Dual-Mode A + C: otwarcie z tokena vs katalogu, przełączanie trybu i struktura HTML", async () => {
    const orc = makeActor({ id: "orc1", name: "Ork" });
    const token = makeToken({ id: "t1", name: "Ork", actor: orc });

    const mini = forgeMod.TemplateForge.open(token);
    await mini._prepareContext();
    const miniEl = await mini._renderHTML();
    mini.rendered = true;
    mini.minimized = true;

    expect(mini.mode).toBe("mini");
    expect(mini.position).toMatchObject({ width: 400, height: 480 });
    expect(miniEl.className).toContain("forge-mini");
    expect(miniEl.innerHTML).toContain("forge-impact");
    expect(miniEl.innerHTML).toContain("forge-quickbar");
    expect(miniEl.innerHTML).toContain('name="forge-search"');
    expect(miniEl.innerHTML).toContain("Pełny katalog (12)");

    // Ponowne otwarcie zminimalizowanego okna przywraca i podbija okno, zachowując wybrany tryb
    forgeMod.TemplateForge.DEFAULT_OPTIONS.actions.toggleMode.call(mini);
    expect(mini.mode).toBe("full");
    expect(mini.position).toMatchObject({ width: 840, height: 660 });
    forgeMod.TemplateForge.open(token);
    expect(mini.maximizeCalls).toBe(1);
    expect(mini.bringToFrontCalls).toBe(2);
    expect(mini.mode).toBe("full");

    // Otwarcie bez tokena startuje w pełnym trybie
    globalThis.foundry.applications.instances.clear();
    const full = forgeMod.TemplateForge.open();
    await full._prepareContext();
    const fullEl = await full._renderHTML();
    expect(full.mode).toBe("full");
    expect(fullEl.className).toContain("forge-full");
    expect(fullEl.innerHTML).toContain("forge-topbar");
    expect(fullEl.innerHTML).toContain("forge-columns");
    expect(fullEl.innerHTML).toContain(`data-category="${SHORTCUTS_CATEGORY}"`);
    expect(fullEl.innerHTML).toContain("forge-row tier-4");

    // Ukrywanie tierów I–V w zakładce Skróty oraz Oficjalne (gdy istnieją oficjalne/zewnętrzne szablony)
    full.category = SHORTCUTS_CATEGORY;
    const shortEl = await full._renderHTML();
    expect(shortEl.innerHTML).not.toContain('class="forge-tiers"');

    const worldExt = makeTemplateDoc({ uuid: "Item.worldExt1", name: "Szablon Świata", external: true });
    globalThis.game.items = Object.assign([worldExt], { filter: (fn) => [worldExt].filter(fn) });
    full.clearEntries();
    await full._prepareContext();
    full.category = EXTERNAL_CATEGORY;
    const extEl = await full._renderHTML();
    expect(extEl.innerHTML).not.toContain('class="forge-tiers"');
    expect(extEl.innerHTML).toContain("Szablon Świata");
  });

  it("2. Kontekstowy pasek Wzmocnij, toggle, smart swap, Cofnij, Wyczyść, Nałóż i zamknij oraz lock #busy", async () => {
    const orc = makeActor({
      id: "orc1",
      name: "Ork",
      traits: [{ name: "Spellcaster (Lore)", systemDisabled: true }, { name: "Night Vision" }]
    });
    const mage = makeActor({ id: "mage1", name: "Szaman", skills: [{ name: "Channelling (Aqshy)", advances: 20 }] });
    const priest = makeActor({ id: "priest1", name: "Kapłan", skills: [{ name: "Pray", advances: 10 }] });

    const tokOrc = makeToken({ id: "t1", name: "Ork", actor: orc });
    globalThis.canvas.tokens.controlled = [tokOrc];
    const forge = forgeMod.TemplateForge.open(tokOrc);
    await forge._prepareContext();

    const orcHtml = (await forge._renderHTML()).innerHTML;
    expect(orcHtml).toContain("Minion");
    expect(orcHtml).toContain("Boss");
    expect(orcHtml).not.toContain("Arcymag");
    expect(orcHtml).not.toContain("Gorliwy");

    // Nieaktywna cecha Spellcaster (Lore) nie pokazuje się też w szczegółach karty w trybie pełnym
    forge.mode = "full";
    const fullOrcHtml = (await forge._renderHTML()).innerHTML;
    expect(fullOrcHtml).toContain("Night Vision");
    expect(fullOrcHtml).not.toContain("Spellcaster (Lore)");
    forge.mode = "mini";

    // Mag odblokowuje pasek magii
    globalThis.canvas.tokens.controlled = [makeToken({ id: "t2", name: "Szaman", actor: mage })];
    forge.anchor = null;
    const mageHtml = (await forge._renderHTML()).innerHTML;
    expect(mageHtml).toContain("Arcymag");
    expect(mageHtml).not.toContain("Wybraniec bogów");

    // Kapłan odblokowuje pasek wiary
    globalThis.canvas.tokens.controlled = [makeToken({ id: "t3", name: "Kapłan", actor: priest })];
    const priestHtml = (await forge._renderHTML()).innerHTML;
    expect(priestHtml).toContain("Wybraniec bogów");
    expect(priestHtml).not.toContain("Arcymag");

    // Testowanie nakładania, toggle i smart swap na Orku
    globalThis.canvas.tokens.controlled = [tokOrc];
    const bossUuid = `Compendium.${PACK_ID}.Item.boss`;
    const legendUuid = `Compendium.${PACK_ID}.Item.legend`;
    const warlordUuid = `Compendium.${PACK_ID}.Item.warlord`;
    const actions = forgeMod.TemplateForge.DEFAULT_OPTIONS.actions;

    const boostBtn = (uuid) => ({ dataset: { entryId: uuid }, classList: { contains: (c) => c === "forge-boost" } });

    await actions.apply.call(forge, {}, boostBtn(bossUuid));
    expect(forgeMod.allTemplates(orc)).toHaveLength(1);
    expect(clientSettings.get("recent")).toContain(bossUuid);

    // Ponowne kliknięcie aktywnego Boost zdejmuje szablon (toggle off)
    await actions.apply.call(forge, {}, boostBtn(bossUuid));
    expect(forgeMod.allTemplates(orc)).toHaveLength(0);

    // Ponowne nałożenie Boss + kliknięcie Legenda (ta sama warstwa tiers) zamienia je
    await actions.apply.call(forge, {}, boostBtn(bossUuid));
    await actions.apply.call(forge, {}, boostBtn(legendUuid));
    expect(forgeMod.allTemplates(orc).map((t) => t.name)).toEqual(["Legenda (Tier V)"]);

    // Cofnij usuwa nowo nałożoną Legendę
    await actions.undo.call(forge);
    expect(forgeMod.allTemplates(orc)).toHaveLength(0);
    expect(notifications.info.at(-1)).toContain("Cofnięto: Legenda");

    // Nałóż i zamknij
    await actions.applyClose.call(forge, {}, { dataset: { entryId: warlordUuid }, classList: { contains: () => false } });
    expect(forgeMod.allTemplates(orc).map((t) => t.name)).toEqual(["Wódz wojenny (Tier IV)"]);
    expect(forge.closeCalls).toBe(1);

    // Wyczyść wszystkie
    await actions.clearStack.call(forge);
    expect(forgeMod.allTemplates(orc)).toHaveLength(0);

    // Lock reentrancy #busy blokuje równoległe podwójne nałożenie
    const origCreate = orc.createEmbeddedDocuments.bind(orc);
    let releaseFirst;
    const blocker = new Promise((res) => { releaseFirst = res; });
    orc.createEmbeddedDocuments = async (docType, list) => {
      await blocker;
      return origCreate(docType, list);
    };
    const firstCall = actions.apply.call(forge, {}, boostBtn(bossUuid));
    const secondCall = actions.apply.call(forge, {}, boostBtn(bossUuid));
    releaseFirst();
    await Promise.all([firstCall, secondCall]);
    expect(forgeMod.allTemplates(orc)).toHaveLength(1);
  });

  it("3. Stos multi-target, ostrzeżenia linked/BG, konflikty warstw, enrichHTML oraz odporność na błędy pakietów", async () => {
    const bossDoc = uuidRegistry.get(`Compendium.${PACK_ID}.Item.boss`);
    const warlordUuid = `Compendium.${PACK_ID}.Item.warlord`;
    const orc1 = makeActor({ id: "a1", name: "Goblin", skills: [{ name: "Melee (Basic)", advances: 10 }], talents: [{ name: "Frenzy" }] });
    const orc2 = makeActor({ id: "a2", name: "Goblin", templates: [{ ...bossDoc.toObject(), id: "boss_on_2" }] });
    const pc = makeActor({ id: "pc1", name: "Aldred", type: "character" });

    const t1 = makeToken({ id: "t1", name: "Goblin", actor: orc1 });
    const t2 = makeToken({ id: "t2", name: "Goblin", actor: orc2 });
    globalThis.canvas.tokens.controlled = [t1, t2];

    const forge = forgeMod.TemplateForge.open(t1, { mode: "full" });
    forge.selected = warlordUuid;
    await forge._prepareContext();
    const html = (await forge._renderHTML()).innerHTML;

    // Regresja: mimo że actors[0] nie ma szablonów, unia pokazuje Boss (1/2) z actors[1]
    expect(html).toContain("Boss");
    expect(html).toContain("1/2");
    expect(html).toContain("Goblin #1");
    expect(html).toContain("Goblin #2");
    expect(html).toContain('class="forge-details"');
    expect(html).toContain('<a class="content-link">Actor.1</a>');

    // Usunięcie zdejmuje szablon także z aktora #2
    await forgeMod.TemplateForge.DEFAULT_OPTIONS.actions.remove.call(forge, {}, {
      dataset: { sourceKey: bossDoc.uuid, external: "0", name: "Boss" }
    });
    expect(forgeMod.allTemplates(orc2)).toHaveLength(0);

    // Ostrzeżenie dla pojedynczego połączonego tokena oraz postaci gracza
    const linkedToken = makeToken({ id: "tl", name: "Kapitan", actor: pc, actorLink: true });
    globalThis.canvas.tokens.controlled = [linkedToken];
    forge.anchor = null;
    const warnHtml = (await forge._renderHTML()).innerHTML;
    expect(warnHtml).toContain(translations.WFRP4E_TEMPLATES.Forge.LinkedWarning);
    expect(warnHtml).toContain("Aldred");

    // Konflikt warstw w podglądzie + przycisk Zamień
    const bossTok = makeToken({ id: "tb", name: "Ork", actor: orc2 });
    await orc2.createEmbeddedDocuments("Item", [bossDoc.toObject()]);
    globalThis.canvas.tokens.controlled = [bossTok];
    forge.selected = `Compendium.${PACK_ID}.Item.legend`;
    await forge._prepareContext();
    const conflictHtml = (await forge._renderHTML()).innerHTML;
    expect(conflictHtml).toContain("forge-conflict");
    expect(conflictHtml).toContain('data-action="swap"');
    await forgeMod.TemplateForge.DEFAULT_OPTIONS.actions.swap.call(forge, {}, { dataset: { entryId: forge.selected } });
    expect(forgeMod.allTemplates(orc2).map((t) => t.name)).toEqual(["Legenda (Tier V)"]);

    // Przy braku celów stopka oferuje Utwórz NPC z wybranego szablonu
    globalThis.canvas.tokens.controlled = [];
    const emptyTargetHtml = (await forge._renderHTML()).innerHTML;
    expect(emptyTargetHtml).toContain("Utwórz NPC: Legenda");

    // Uszkodzony UUID w podglądzie nie rzuca wyjątku i pokazuje LoadError
    forge.selected = `Compendium.${PACK_ID}.Item.nonexistent`;
    await forge._prepareContext();
    expect((await forge._renderHTML()).innerHTML).toContain(translations.WFRP4E_TEMPLATES.Forge.Preview.LoadError);

    // Uszkodzony pakiet zewnętrzny w loadEntries nie blokuje reszty
    const brokenPack = {
      collection: "broken.pack",
      documentName: "Item",
      async getIndex() { throw new Error("Corrupt LevelDB"); }
    };
    const healthyExtPack = {
      collection: "wfrp4e-ext.items",
      documentName: "Item",
      metadata: { packageName: "wfrp4e-ext", label: "Addon" },
      folders: new Map(),
      async getIndex() {
        return [{ _id: "e1", name: "Oficjalny Weteran", type: "template", img: "icons/svg/shield.svg", folder: null }];
      }
    };
    resetWorld({ docs: createSampleCatalog(), externalPacks: [brokenPack, healthyExtPack] });
    globalThis.foundry.applications.instances.clear();
    const resilientForge = forgeMod.TemplateForge.open();
    await resilientForge._prepareContext();
    resilientForge.category = EXTERNAL_CATEGORY;
    const resHtml = (await resilientForge._renderHTML()).innerHTML;
    expect(resHtml).toContain("Oficjalny Weteran");
  });

  it("4. Nowy NPC: tryb aktora (releaseAll + brak otwarcia karty) oraz tryb stawiania tokenów na scenie", async () => {
    const oldOrc = makeActor({ id: "old", name: "Stary Ork" });
    const oldTok = makeToken({ id: "told", name: "Stary Ork", actor: oldOrc });
    globalThis.canvas.tokens.controlled = [oldTok];

    const forge = forgeMod.TemplateForge.open(oldTok, { mode: "full" });
    await forge._prepareContext();
    const actions = forgeMod.TemplateForge.DEFAULT_OPTIONS.actions;

    // A) Utwórz aktora bez stawiania tokena i bez otwierania karty
    nextPromptResult = { species: "Dwarf", name: "Borri", applySelected: false, placeToken: false, tokenCount: 1, openSheet: false };
    await actions.createNpc.call(forge);
    expect(releaseAllCount).toBe(1);
    expect(forge.actor?.name).toBe("Borri");
    expect(forge.anchor).toBeNull();
    expect(forge.actor.sheet.renderCalls).toBe(0);

    // B) Utwórz i postaw 2 tokeny na aktywnej scenie z od razu nałożonym szablonem
    forge.selected = `Compendium.${PACK_ID}.Item.boss`;
    await forge._prepareContext();
    nextPromptResult = { species: "Human", name: "Herszt", applySelected: true, placeToken: true, tokenCount: 2, openSheet: false };
    await actions.createNpc.call(forge);
    expect(createdTokensOnScene).toHaveLength(2);
    expect(createdTokensOnScene[0].object.controlCalls).toEqual([{ releaseOthers: true }]);
    expect(createdTokensOnScene[1].object.controlCalls).toEqual([{ releaseOthers: false }]);
    expect(forgeMod.allTemplates(createdActors.at(-1)).map((t) => t.name)).toContain("Boss (Tier IV)");
  });

  it("5. Cykl życia i filtrowane hooki (brak duplikatów i hook stormu)", async () => {
    const tracked = makeActor({ id: "t1", name: "Śledzony" });
    const other = makeActor({ id: "o1", name: "Obcy" });
    const tok = makeToken({ id: "tok1", name: "Śledzony", actor: tracked });

    const forge = forgeMod.TemplateForge.open(tok);
    await forge.render();
    let renders = 0;
    forge.render = () => {
      renders++;
      return forge;
    };

    expect(forge.isTrackingActor(tracked)).toBe(true);
    expect(forge.isTrackingActor(other)).toBe(false);

    forgeMod.refreshForgeForActor(other);
    expect(renders).toBe(0);
    forgeMod.refreshForgeForActor(tracked);
    expect(renders).toBe(1);

    // Rejestracja hooków w main.mjs bez duplikatów i z positionBadge na refreshToken
    expect(hooksMap.get("refreshToken")).toContain(badgeMod.positionBadge);
    expect(hooksMap.get("refreshToken")).not.toContain(badgeMod.updateBadge);
    expect(hooksMap.get("createItem")).toHaveLength(1);
    expect(hooksMap.get("deleteItem")).toHaveLength(1);
    expect(hooksMap.get("updateActor")).toHaveLength(1);

    // Wywołanie hooka updateActor na obcym aktorze nie odświeża Kuźni
    renders = 0;
    for (const fn of hooksMap.get("updateActor")) fn(other);
    expect(renders).toBe(0);
    for (const fn of hooksMap.get("updateActor")) fn(tracked);
    expect(renders).toBe(1);

    // Sprzątanie usuniętego tokena / aktora / sceny
    forgeMod.handleDeletedToken(tok.document);
    expect(forge.anchor).toBeNull();
    forge.actor = tracked;
    forgeMod.handleDeletedActor(tracked);
    expect(forge.actor).toBeNull();
    forge.anchor = tok;
    forgeMod.handleCanvasTearDown();
    expect(forge.anchor).toBeNull();
    expect(typeof mainMod).toBe("object");
  });

  it("6. Odznaka tokena (HiDPI, pozycjonowanie w środku rogu, format IV ×2) oraz clamping dymka", () => {
    const boss = makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.boss`, name: "Boss (Tier IV)", tier: 4 });
    const sham = makeTemplateDoc({ uuid: `Compendium.${PACK_ID}.Item.warlord`, name: "Wódz (Tier IV)", tier: 4 });
    const actor = makeActor({ id: "a1", name: "Ork", templates: [boss.toObject(), sham.toObject()] });
    const token = makeToken({ id: "t1", name: "Ork", actor, x: 1180, y: 760, w: 100, h: 100 });

    badgeMod.updateBadge(token);
    expect(token.children).toHaveLength(1);
    const badge = token.children[0];
    const textObj = badge.children.find((c) => c instanceof MockText);
    expect(textObj.text).toBe("IV ×2");
    expect(textObj.resolution).toBeGreaterThanOrEqual(2);
    // Odznaka mieści się wewnątrz prawego górnego rogu (nie wystaje poza ramkę zaznaczenia)
    expect(badge.position.x).toBeLessThanOrEqual(token.w - badge.width);
    expect(badge.position.y).toBeGreaterThan(0);

    // positionBadge przestawia odznakę bez przebudowy dzieci
    const oldChildren = [...badge.children];
    token.w = 200;
    badgeMod.positionBadge(token);
    expect(badge.children).toEqual(oldChildren);
    expect(badge.position.x).toBeGreaterThan(100);

    // Dymek przy prawej/dolnej krawędzi odbija w lewo i przycina `top`
    badgeMod.onHoverToken(token, true);
    const tip = bodyChildren.at(-1);
    expect(tip.className).toBe("wfrp4e-npc-templates-tooltip");
    expect(parseInt(tip.style.left)).toBeLessThan(token.x);
    expect(parseInt(tip.style.top)).toBeLessThanOrEqual(globalThis.window.innerHeight - tip.rect.height - 8);

    badgeMod.hideTooltip();
    expect(tip.removed).toBe(true);
  });

  it("7. CSS i WCAG AA: kontrast kolorów tierów, przyrostów w obu motywach, brak --color-cool-5 i visibility:hidden", () => {
    const css = readFileSync(new URL("../styles/wfrp4e-npc-templates.css", import.meta.url), "utf8");
    expect(css).not.toContain("--color-cool-5");
    expect(css).not.toContain("visibility: hidden");
    expect(css).toContain(".theme-light");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@container");

    const hexToRgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    const parseHex = (str) => Number.parseInt(str.replace("#", ""), 16);
    const luminance = ([r, g, b]) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrast = (c1, c2) => {
      const [l1, l2] = [luminance(hexToRgb(c1)), luminance(hexToRgb(c2))];
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    // Wszystkie pigułki tierów i oficjalnych >= 4.5:1 na białym tekście oraz zsynchronizowane z CSS
    TIER_COLORS.forEach((hex, idx) => {
      expect(contrast(hex, 0xffffff), `Tier ${idx + 1}`).toBeGreaterThanOrEqual(4.5);
      const cssMatch = css.match(new RegExp(`--npct-tier-${idx + 1}:\\s*(#[0-9a-fA-F]{6})`));
      expect(parseHex(cssMatch[1])).toBe(hex);
    });
    expect(contrast(EXTERNAL_BADGE_COLOR, 0xffffff)).toBeGreaterThanOrEqual(4.5);
    expect(parseHex(css.match(/--npct-tier-ext:\s*(#[0-9a-fA-F]{6})/)[1])).toBe(EXTERNAL_BADGE_COLOR);

    // Kontrast przyrostów up/down w Dark i Light Mode >= 4.5:1
    expect(contrast(0x66d17e, 0x231f1c)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(0xf06e63, 0x231f1c)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(0x1f6b30, 0xece5d5)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(0xa6261b, 0xece5d5)).toBeGreaterThanOrEqual(4.5);
  });
});
