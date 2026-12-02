/**
 * Przygotowuje szablony modułu w chwili dodania do aktora i scala umiejętności, które aktor już ma.
 */
import { MODULE_ID, I18N, log, t } from "./constants.mjs";
import { affixesFor } from "./forge-model.mjs";
import { addRating, combineCharacteristics, missingTalents, readStack, removeRating, stackedValue, talentRequirements, talentsToRestore } from "./stacking.mjs";
import { blessingsFor, deityInName, deityOptions, needsDeityChoice, withDeity, withoutBlessScript } from "./deity.mjs";
import { ARCANE_LORES, LORE_SPECIALISATIONS, arcaneOptions, loreOptions, loreProfile, loreSpecialisation, needsLoreChoice, withLore } from "./lore.mjs";
import { buildAvailability, buildNameMap, isAvailable, resolveName } from "./names.mjs";

const ITEM_TYPES = ["skill", "talent", "trait", "weapon", "armour", "trapping", "ammunition", "container"];

/** Cechy, których wartości się sumują; pozostałe przyjmują wyższą wartość. */
const ADDITIVE_TRAITS = ["Armour"];
const CORRUPTION_STRENGTH = { minor: "CORRUPTION.Minor", moderate: "CORRUPTION.Moderate", major: "CORRUPTION.Major" };
let nameMap = { names: new Map(), bases: new Map() };
let availability = {};

/**
 * Opcje aktualizacji z szablonu. Bez skipExperienceChecks system traktuje każde podniesienie rozwinięć
 * postaci gracza jak rozwój za PD i pyta o koszt („Advancement Cost”). Zawsze nowy obiekt, bo Foundry
 * dopisuje do opcji dane operacji, a te psułyby kolejną aktualizację.
 */
export function templateUpdate() {
  return { skipExperienceChecks: true };
}

const isManaged = (item) => item?.type === "template" && item.flags?.[MODULE_ID]?.managed === true;

/** Tryb łączenia szablonów z ustawienia: "layers", "sum" albo "max". Przed rejestracją ustawień – "layers". */
export function stackingMode() {
  try {
    const mode = game.settings.get(MODULE_ID, "stacking");
    return ["sum", "max"].includes(mode) ? mode : "layers";
  } catch {
    return "layers";
  }
}

/** Warstwa szablonu: z flagi; szablony z wersji przed 0.7 mają tylko kategorię, a bez niej są osobną warstwą. */
export function templateLayer(template) {
  const flags = template?.flags?.[MODULE_ID] ?? {};
  return flags.layer ?? flags.category ?? template?.id;
}

/** Warstwy szablonów modułu nałożonych na aktora: id szablonu → warstwa. */
export function templateLayers(actor) {
  return Object.fromEntries((actor?.itemTypes?.template ?? []).filter(isManaged).map((template) => [template.id, templateLayer(template)]));
}

function specialisation(text) {
  const key = `${I18N}.Specialisations.${text}`;
  return game.i18n.has(key) ? game.i18n.localize(key) : text;
}

const translate = (name) => resolveName(name, nameMap, specialisation);

/** Nazwa z danych szablonu (angielska) w aktywnym tłumaczeniu, do wyświetlania w Kuźni. */
export const displayName = (name) => translate(name);

/** Wartość cechy stworzenia do wyświetlania (liczba, siła Skażenia albo przetłumaczona specjalizacja). */
export const displaySpecification = (value) => specificationValue(value);

/** Wczytuje indeksy kompendiów. Hooki Foundry przed utworzeniem dokumentu są synchroniczne, więc mapa musi być gotowa. */
export async function loadNames() {
  const entries = [];
  for (const type of ITEM_TYPES) {
    for (const pack of game.wfrp4e.tags.getPacksWithTag(type)) {
      const index = await pack.getIndex({ fields: ["flags.babele.originalName"] });
      entries.push(...index.filter((entry) => entry.type === type));
    }
  }
  nameMap = buildNameMap(entries);
  availability = buildAvailability(entries);
  log.info(`nazwy gotowe: ${nameMap.names.size}`);
}

/** Dane szablonu z nazwami w aktywnym tłumaczeniu. */
export function localizedSystem(system, translateName, loreLabel, specification = (value) => value) {
  const named = (entry) => ({ ...entry, name: translateName(entry.name) });
  const trait = (entry) => {
    const value = entry.diff?.system?.specification?.value;
    if (value === undefined) return named(entry);
    return named({ ...entry, diff: foundry.utils.mergeObject(entry.diff, { system: { specification: { value: specification(value) } } }, { inplace: false }) });
  };
  return {
    "system.skills.list": system.skills.list.map(named),
    "system.talents.list": system.talents.list.map(named),
    "system.traits.list": (system.traits?.list ?? []).map(trait),
    "system.lores.list": system.lores.list.map((lore) => ({ ...lore, name: lore.name === "*" ? "*" : loreLabel(lore.name) })),
    "system.trappings.options": system.trappings.options.map(named)
  };
}

/**
 * Tłumaczy nazwy umiejętności, talentów i tradycji w zewnętrznym (nieprzetłumaczonym) szablonie.
 * Nie dotyka wyposażenia (trappings) ani efektów, bo system szuka ich po ID lub filtrach.
 */
export function localizeExternalSystem(system, translateName, loreLabel = (name) => name) {
  return {
    "system.skills.list": (system.skills?.list ?? []).map((entry) => ({ ...entry, name: translateName(entry.name) })),
    "system.talents.list": (system.talents?.list ?? []).map((entry) => ({ ...entry, name: translateName(entry.name) })),
    "system.lores.list": (system.lores?.list ?? []).map((lore) => ({ ...lore, name: lore.name === "*" ? "*" : loreLabel(lore.name) }))
  };
}

function externalLoreLabel(name) {
  const magicLores = game.wfrp4e?.config?.magicLores ?? {};
  const raw = String(name ?? "").trim();
  const lower = raw.toLowerCase();
  const exactKey = Object.keys(magicLores).find((key) => key.toLowerCase() === lower);
  if (exactKey) return magicLores[exactKey];
  if (lower === "petty" || lower === "petty magic") {
    const petty = game.i18n?.localize?.("WFRP4E.MagicLores.petty");
    return petty && petty !== "WFRP4E.MagicLores.petty" ? petty : (magicLores.petty ?? raw);
  }
  const trimmed = lower.replace(/\s+magic$/, "");
  const arcaneKey = Object.entries(ARCANE_LORES).find(([, info]) => info.talent.toLowerCase() === trimmed)?.[0];
  if (arcaneKey && magicLores[arcaneKey]) return magicLores[arcaneKey];
  const specKey = Object.entries(LORE_SPECIALISATIONS).find(([, spec]) => spec.toLowerCase() === trimmed)?.[0];
  if (specKey && magicLores[specKey]) return magicLores[specKey];
  return raw;
}

function localizeExternalEnabled() {
  try {
    return game.settings.get(MODULE_ID, "localizeExternal") !== false;
  } catch {
    return true;
  }
}

/** Czy nazwa umiejętności ma daną podstawę: dokładnie albo jako specjalizacja, np. "Channelling (Aqshy)". */
function hasBase(name, base) {
  return name === base || name.startsWith(`${base} (`);
}

/**
 * Rozwinięcia z pola `boost` dla umiejętności, które aktor już ma (wszystkie specjalizacje danej podstawy).
 * Nie dodaje nowych umiejętności. Nazwy podstaw sprawdzamy po angielsku i w aktywnym tłumaczeniu.
 * @param {Object<string, number>} boost – podstawa nazwy → rozwinięcia, np. { Channelling: 20 }
 * @param {string[]} ownedNames – nazwy umiejętności aktora
 * @param {(base: string) => string} localizeBase
 */
export function boostedSkills(boost = {}, ownedNames = [], localizeBase = (base) => base) {
  const result = [];
  for (const [base, advances] of Object.entries(boost)) {
    const bases = [...new Set([base, localizeBase(base)])];
    for (const name of ownedNames) {
      if (bases.some((candidate) => hasBase(name, candidate)) && !result.some((entry) => entry.name === name)) result.push({ name, advances });
    }
  }
  return result;
}

/** Podstawa nazwy w aktywnym tłumaczeniu ("Channelling" → "Splatanie Magii"). */
const localizeBase = (base) => nameMap.bases.get(base) ?? translate(base);

/** Posiadane umiejętności, które podniesie szablon z polem `boost` (do nakładania i projekcji w Kuźni). */
export function templateBoosts(template, actor) {
  const boost = template?.flags?.[MODULE_ID]?.boost;
  if (!boost || !actor) return [];
  return boostedSkills(boost, actor.itemTypes.skill.map((skill) => skill.name), localizeBase);
}

/** Czy cecha stworzenia jest aktywna (w WFRP4e opcjonalne cechy mają system.disabled albo są na liście excludedTraits). */
export function isActiveTrait(trait, actor = null) {
  if (!trait) return false;
  if (trait.system?.disabled === true || trait.disabled === true || trait.included === false) return false;
  if (actor?.system?.excludedTraits?.includes?.(trait.id)) return false;
  return true;
}

/** Czy aktor czaruje: ma Splatanie (dowolny wiatr), zaklęcia albo aktywną cechę Rzucanie Czarów. */
export function hasMagic(actor) {
  if (!actor) return false;
  if (boostedSkills({ Channelling: 1 }, actor.itemTypes.skill.map((skill) => skill.name), localizeBase).length) return true;
  if (actor.itemTypes.spell?.length) return true;
  const spellcaster = localizeBase("Spellcaster");
  return actor.itemTypes.trait.some((trait) => isActiveTrait(trait, actor) && (hasBase(trait.name, "Spellcaster") || hasBase(trait.name, spellcaster)));
}

/** Czy aktor ma wiarę: umiejętność Modlitwa, modlitwy lub talent Błogosławieństwo/Inwokacja. */
export function hasFaith(actor) {
  if (!actor) return false;
  if (boostedSkills({ Pray: 1 }, actor.itemTypes.skill.map((skill) => skill.name), localizeBase).length) return true;
  if (actor.itemTypes.prayer?.length) return true;
  const bases = ["Bless", "Invoke"].flatMap((base) => [base, localizeBase(base)]);
  return actor.itemTypes.talent.some((talent) => bases.some((base) => hasBase(talent.name, base)));
}

/** Dzieli listę na umiejętności do utworzenia i te, które aktor już ma. Pozycje z wyborem zostają dla okna systemu. */
export function splitOwnedSkills(list, ownedNames) {
  const keep = [];
  const merge = [];
  for (const skill of list) (!skill.group && ownedNames.has(skill.name) ? merge : keep).push(skill);
  return { keep, merge };
}

/** Usuwa niedostępne pozycje. Wybór, w którym została jedna opcja, staje się zwykłą pozycją, bo system pominąłby go bez pytania. */
export function keepAvailable(list, available) {
  const kept = list.filter(available);
  const skipped = list.filter((entry) => !available(entry)).map((entry) => entry.name);
  const groupSize = new Map();
  for (const { group } of kept) if (group) groupSize.set(group, (groupSize.get(group) ?? 0) + 1);
  return { kept: kept.map((entry) => (entry.group && groupSize.get(entry.group) === 1 ? { ...entry, group: null } : entry)), skipped };
}

/** Usuwa z drzewa wyboru wyposażenia gałęzie bez dostępnych opcji. */
export function pruneChoices(node, keepIds) {
  const options = [];
  for (const child of node.options ?? []) {
    if (child.type === "option") {
      if (keepIds.has(child.id)) options.push(child);
    } else {
      const pruned = pruneChoices(child, keepIds);
      if (pruned.options.length) options.push(pruned);
    }
  }
  return { ...node, options };
}

/** Wartość cechy wyliczona z wartości bazowej i ocen z nałożonych szablonów, dzięki czemu kolejność usuwania jest obojętna. */
export function traitValue(base, ratings, additive) {
  const active = ratings.filter((rating) => rating > 0);
  return String(additive ? active.reduce((sum, rating) => sum + rating, base) : Math.max(base, ...active));
}

/**
 * Dzieli cechy na nowe i te, które aktor już ma. Dla posiadanych zwraca ocenę z szablonu
 * (null, gdy cecha nie ma wartości liczbowej – wtedy liczy się tylko to, że szablon jej potrzebuje).
 */
export function splitOwnedTraits(list, owned) {
  const keep = [];
  const raise = [];
  for (const trait of list) {
    const current = owned.find((other) => other.name === trait.name);
    if (!current) {
      keep.push(trait);
      continue;
    }
    const rating = parseInt(trait.diff?.system?.specification?.value);
    const numeric = !Number.isNaN(rating) && !Number.isNaN(parseInt(current.value));
    raise.push({ name: trait.name, rating: numeric ? rating : null });
  }
  return { keep, raise };
}

function specificationValue(value) {
  if (!Number.isNaN(parseInt(value))) return value;
  if (CORRUPTION_STRENGTH[value]) return game.i18n.localize(CORRUPTION_STRENGTH[value]);
  return specialisation(value);
}

/** Czy pozycja o tej nazwie istnieje w świecie albo w aktywnym kompendium (tam szuka też system). */
function nameExists(type, name) {
  const base = name.split("(")[0].trim();
  return isAvailable(name, availability[type]) || game.items.some((item) => item.type === type && item.name.split("(")[0].trim() === base);
}

function uuidExists(uuid) {
  const [, packageName, packName, , id] = uuid.split(".");
  return !!game.packs.get(`${packageName}.${packName}`)?.index.has(id);
}

/** System przerywa cały szablon, gdy nie znajdzie talentu albo umiejętności, więc brakujące pozycje wypadają wcześniej. */
function removeUnavailable(update, source, name, optionalNames) {
  const skills = keepAvailable(update["system.skills.list"], ({ name: skill }) => nameExists("skill", skill));
  const talents = keepAvailable(update["system.talents.list"], ({ name: talent }) => nameExists("talent", talent));
  const traits = keepAvailable(update["system.traits.list"], ({ uuid }) => uuidExists(uuid));
  const gear = keepAvailable(update["system.trappings.options"], ({ documentId }) => uuidExists(documentId));
  update["system.skills.list"] = skills.kept;
  update["system.talents.list"] = talents.kept;
  update["system.traits.list"] = traits.kept;
  update["system.trappings.options"] = gear.kept;
  update["system.trappings.structure"] = pruneChoices(source.trappings.structure, new Set(gear.kept.map((option) => option.id)));
  const optional = new Set(optionalNames.map(translate));
  const skipped = [...skills.skipped, ...talents.skipped.filter((talent) => !optional.has(talent)), ...traits.skipped, ...gear.skipped];
  if (skipped.length) ui.notifications.warn(t("Notifications.Skipped", { template: name, items: skipped.join(", ") }));
}

/**
 * Etykieta tradycji do okna wyboru. Część dodatków rejestruje tradycję kluczem tłumaczenia,
 * którego nie ma w pliku językowym (np. "WFRP4E.MagicLores.dark"); wtedy bierzemy nazwę z naszego pliku.
 */
function loreLabel(key, label) {
  const localized = game.i18n.localize(label);
  if (!/^WFRP4E\.MagicLores\./.test(localized)) return localized;
  return specialisation(loreSpecialisation(key));
}

/** Liczba czarów każdej tradycji w aktywnych kompendiach i w świecie (tam szuka czarów system). */
async function spellLoreCounts() {
  const counts = new Map();
  const add = (value) => value && counts.set(value, (counts.get(value) ?? 0) + 1);
  for (const pack of game.packs) {
    if (pack.documentName !== "Item") continue;
    const index = await pack.getIndex({ fields: ["system.lore.value"] });
    for (const entry of index) if (entry.type === "spell") add(entry.system?.lore?.value);
  }
  for (const item of game.items) if (item.type === "spell") add(item.system.lore.value);
  return counts;
}

/** Okno z jednym wyborem z listy; zwraca wybraną pozycję albo null po zamknięciu. */
async function promptChoice(title, choices, texts) {
  const options = choices.map((choice, index) => `<option value="${index}">${foundry.utils.escapeHTML(choice.label)}</option>`).join("");
  const index = await foundry.applications.api.DialogV2.prompt({
    window: { title },
    content: `<p>${t(`${texts}.Hint`)}</p><div class="form-group"><label>${t(`${texts}.Label`)}</label><select name="choice">${options}</select></div>`,
    ok: { label: t(`${texts}.Confirm`), callback: (_event, button) => button.form.elements.choice.value },
    rejectClose: false
  });
  return choices[index] ?? null;
}

/** Jeden wybór tradycji; zwraca profil tradycji, null po zamknięciu okna albo false, gdy nie ma z czego wybierać. */
async function chooseLore(source) {
  const labels = Object.fromEntries(Object.entries(game.wfrp4e.config.magicLores).map(([key, label]) => [key, loreLabel(key, label)]));
  const mode = source.flags[MODULE_ID]?.loreChoice ?? "arcane";
  const choices = mode === "any" ? loreOptions(await spellLoreCounts(), labels) : arcaneOptions(labels);
  if (!choices.length) {
    ui.notifications.warn(t("LoreChoice.None", { template: source.name }));
    return false;
  }
  const choice = await promptChoice(source.name, choices, "LoreChoice");
  return choice && loreProfile(choice);
}

/** Jeden wybór bóstwa; zwraca angielską nazwę boga albo null po zamknięciu okna. */
async function chooseDeity(source) {
  const choices = deityOptions(source.system).map((god) => ({ god, label: specialisation(god) }));
  return (await promptChoice(source.name, choices, "DeityChoice"))?.god ?? null;
}

/** Pyta raz o tradycję i bóstwo, a potem tworzy szablon ponownie, już z ustalonymi wyborami. */
async function createWithChoices(parent, source, options) {
  const chosen = { done: true };
  if (needsLoreChoice(source.system)) {
    chosen.lore = await chooseLore(source);
    if (!chosen.lore) return;
  }
  if (needsDeityChoice(source.system)) {
    chosen.deity = await chooseDeity(source);
    if (!chosen.deity) return;
  }
  const { keepId, render, renderSheet } = options;
  await parent.createEmbeddedDocuments("Item", [source], { keepId, render, renderSheet, [MODULE_ID]: chosen });
}

function onPreCreateTemplate(item, _data, options) {
  if (item?.type !== "template" || !item.parent) return;
  if (!isManaged(item)) {
    if (!localizeExternalEnabled()) return;
    const source = item.toObject();
    const update = localizeExternalSystem(source.system, translate, externalLoreLabel);
    const skills = keepAvailable(update["system.skills.list"], ({ name: skill }) => nameExists("skill", skill));
    const talents = keepAvailable(update["system.talents.list"], ({ name: talent }) => nameExists("talent", talent));
    update["system.skills.list"] = skills.kept;
    update["system.talents.list"] = talents.kept;
    const skipped = [...skills.skipped, ...talents.skipped];
    if (skipped.length) ui.notifications.warn(t("Notifications.Skipped", { template: item.name, items: skipped.join(", ") }));
    item.updateSource(update);
    return;
  }
  // Moc magiczna i Moc wiary wzmacniają tylko to, co aktor już ma
  const requires = item.flags[MODULE_ID].requires;
  if (requires === "magic" && !hasMagic(item.parent)) {
    ui.notifications.warn(t("Notifications.NoMagic", { template: item.name, actor: item.parent.name }));
    return false;
  }
  if (requires === "faith" && !hasFaith(item.parent)) {
    ui.notifications.warn(t("Notifications.NoFaith", { template: item.name, actor: item.parent.name }));
    return false;
  }
  const source = item.toObject();
  const chosen = options[MODULE_ID];
  // Hook przed utworzeniem jest synchroniczny, więc okna otwierają się po wstrzymaniu tego tworzenia
  if (!chosen?.done && (needsLoreChoice(source.system) || needsDeityChoice(source.system))) {
    createWithChoices(item.parent, source, options).catch((error) => log.error(error));
    return false;
  }
  let system = source.system;
  if (chosen?.lore) system = withLore(system, chosen.lore);
  if (chosen?.deity) system = withDeity(system, chosen.deity);
  const update = localizedSystem(system, translate, (key) => game.wfrp4e.config.magicLores[key] ?? key, specificationValue);
  const affixes = affixesFor(game.settings.get(MODULE_ID, "nameAffixes"), system.alterName);
  update["system.alterName.pre"] = affixes.pre;
  update["system.alterName.post"] = affixes.post;
  const owned = new Set(item.parent.itemTypes.skill.map((skill) => skill.name));
  const { keep, merge } = splitOwnedSkills(update["system.skills.list"], owned);
  update["system.skills.list"] = keep;
  // Pole boost: rozwinięcia dla posiadanych umiejętności idą tą samą ścieżką łączenia co scalane umiejętności
  const boosted = templateBoosts(item, item.parent).filter((entry) => !merge.some((other) => other.name === entry.name));
  update[`flags.${MODULE_ID}.pendingSkills`] = [...merge, ...boosted].map(({ name, advances }) => ({ name, advances }));
  removeUnavailable(update, system, item.name, item.flags[MODULE_ID].optional ?? []);
  // Wymagania talentów zapamiętujemy zawsze: w trybie "max" po zdjęciu innego szablonu trzeba je odtworzyć
  const needs = {};
  for (const { name, advances, group } of update["system.talents.list"]) if (!group) needs[name] = Math.max(needs[name] ?? 0, advances);
  update[`flags.${MODULE_ID}.talentNeeds`] = needs;
  const mode = stackingMode();
  if (mode !== "sum") {
    const owned = new Map();
    for (const talent of item.parent.itemTypes.talent) owned.set(talent.name, (owned.get(talent.name) ?? 0) + 1);
    const templates = item.parent.itemTypes.template.filter(isManaged)
      .map((other) => ({ id: other.id, needs: other.getFlag(MODULE_ID, "talentNeeds"), layer: templateLayer(other) }));
    templates.push({ id: "__new", needs, layer: templateLayer(item) });
    update["system.talents.list"] = missingTalents(update["system.talents.list"], owned, talentRequirements(templates, mode));
  }
  const ownedTraits = item.parent.itemTypes.trait.map((trait) => ({ name: trait.name, value: trait.system.specification.value }));
  const { keep: newTraits, raise } = splitOwnedTraits(update["system.traits.list"], ownedTraits);
  update["system.traits.list"] = newTraits;
  update[`flags.${MODULE_ID}.pendingTraits`] = raise;
  if (item.flags[MODULE_ID].woundsMax && !item.parent.system?.autoCalc?.wounds) {
    update[`flags.${MODULE_ID}.prevWoundsMax`] = item.parent.system?.status?.wounds?.max ?? null;
  }
  item.updateSource(update);
}

/**
 * Dane stałych zaklęć i modlitw szablonu: zaklęcia od razu zapamiętane, oznaczone jak pozostałe
 * przedmioty z szablonu, więc system usunie je przy cofnięciu.
 */
export function grantedItemData(documents, templateId) {
  return documents.map((data) => {
    const rest = { ...data };
    delete rest._id;
    return foundry.utils.mergeObject(rest, {
      ...(rest.type === "spell" ? { "system.memorized.value": true } : {}),
      [`flags.${game.system.id}.fromTemplate`]: templateId
    }, { inplace: false });
  });
}

/** Lista wyposażenia systemu przerywa nakładanie przy zaklęciach, więc dodajemy je sami. */
async function grantSpells(item) {
  const uuids = item.getFlag(MODULE_ID, "spells") ?? [];
  if (!uuids.length) return;
  const documents = (await Promise.all(uuids.map((uuid) => fromUuid(uuid)))).filter(Boolean);
  await item.parent.createEmbeddedDocuments("Item", grantedItemData(documents.map((doc) => doc.toObject()), item.id), { fromTemplate: item.id, skipExperienceChecks: true });
}

/** Angielska nazwa specjalizacji z przetłumaczonej (odwrotność specialisation). */
function englishSpecialisation(text) {
  const table = game.i18n.translations?.[I18N]?.Specialisations ?? {};
  return Object.keys(table).find((key) => table[key] === text) ?? text;
}

/** Przed utworzeniem talentu z szablonu modułu usuwa skrypt Błogosławieństwa, który pytałby o bóstwo. */
function onPreCreateTemplateTalent(item, _data, options) {
  if (item.type !== "talent" || !item.parent || !options.fromTemplate) return;
  if (!isManaged(item.parent.items.get(options.fromTemplate))) return;
  const effects = item._source.effects ?? [];
  const kept = withoutBlessScript(effects);
  if (kept.length === effects.length) return;
  // "==" wymienia całą tablicę; zwykłe updateSource scaliłoby efekty i skrypt by został
  item.updateSource({ "==effects": kept, [`flags.${MODULE_ID}.blessFrom`]: options.fromTemplate });
}

/** To samo, co robi skrypt Błogosławieństwa, ale bez pytania: błogosławieństwa boga z nazwy talentu i bóstwo postaci. */
async function grantBlessings(talent) {
  const templateId = talent.getFlag(MODULE_ID, "blessFrom");
  const actor = talent.parent;
  // Skrypt systemu działa tylko na postaciach graczy
  if (!templateId || actor?.type !== "character") return;
  const spec = deityInName(talent.name);
  if (!spec) return;
  const god = englishSpecialisation(spec);
  const prayers = await warhammer.utility.findAllItems("prayer", "", true, ["system.type.value", "system.god.value"]);
  const uuids = new Set([
    ...blessingsFor(prayers, [spec, god, specialisation(god)]).map((prayer) => prayer.uuid),
    ...(game.wfrp4e.config.godBlessings?.[god.toLowerCase()] ?? [])
  ]);
  const owned = new Set(actor.itemTypes.prayer.map((prayer) => prayer.name));
  const documents = [];
  for (const document of await Promise.all([...uuids].map((uuid) => fromUuid(uuid)))) {
    if (!document || owned.has(document.name)) continue;
    owned.add(document.name);
    documents.push(document.toObject());
  }
  if (documents.length) await actor.createEmbeddedDocuments("Item", grantedItemData(documents, templateId), { fromTemplate: templateId, ...templateUpdate() });
  await actor.update({ "system.details.god.value": specialisation(god) }, templateUpdate());
}

function onCreateTemplateTalent(item, _options, userId) {
  if (item.type !== "talent" || userId !== game.user.id || !item.getFlag(MODULE_ID, "blessFrom")) return;
  grantBlessings(item).catch((error) => log.error(error));
}

/** Najniższy limit maksymalnej Żywotności z aktywnych szablonów modułu, albo null. */
export function maxWoundsCap(templates = []) {
  let cap = null;
  for (const template of templates) {
    if (!isManaged(template)) continue;
    const limit = Number(template.flags?.[MODULE_ID]?.woundsMax);
    if (Number.isFinite(limit) && limit > 0) cap = cap === null ? limit : Math.min(cap, limit);
  }
  return cap;
}

/**
 * Żywotność po zmianie szablonów: po nałożeniu pełna (nowe maksimum), po usunięciu nie wyższa niż maksimum.
 * @param {{value: number, max: number}} wounds
 * @param {boolean} fill
 */
export function woundsAfterTemplate({ value, max }, fill) {
  return fill ? max : Math.min(value, max);
}

const woundTimers = new Map();

/**
 * System dodaje przedmioty szablonu w kilku partiach (część po oknach wyboru), a maksimum Żywotności
 * liczy się od nowa po każdej. Dlatego Żywotność ustawiamy chwilę po ostatniej zmianie.
 */
function scheduleWounds(actor, fill) {
  if (!actor) return;
  const key = actor.uuid;
  const pending = woundTimers.get(key);
  clearTimeout(pending?.timer);
  const fillNow = fill || pending?.fill === true;
  const timer = setTimeout(() => {
    woundTimers.delete(key);
    const wounds = actor.system.status?.wounds;
    if (!wounds || !Number.isFinite(wounds.max)) return;
    const cap = maxWoundsCap(actor.itemTypes?.template ?? []);
    let targetMax = wounds.max;
    if (cap !== null) targetMax = cap;
    else if (actor.system?.autoCalc?.wounds && typeof actor.system.computeWounds === "function") targetMax = actor.system.computeWounds();
    const targetValue = woundsAfterTemplate({ value: wounds.value, max: targetMax }, fillNow);
    const patch = {};
    if (targetMax !== wounds.max) patch["system.status.wounds.max"] = targetMax;
    if (targetValue !== wounds.value) patch["system.status.wounds.value"] = targetValue;
    if (Object.keys(patch).length) actor.update(patch, templateUpdate()).catch((error) => log.error(error));
  }, 500);
  woundTimers.set(key, { timer, fill: fillNow });
}

/** Przedmiot dodany albo usunięty przez szablon odświeża Żywotność aktora. */
function onTemplateItem(item, options, userId, fill) {
  if (userId !== game.user.id || !item.parent) return;
  const templateId = options.fromTemplate ?? item.getFlag?.(game.system.id, "fromTemplate");
  if (!templateId) return;
  const template = item.parent.items.get(templateId);
  if (template || !fill) scheduleWounds(item.parent, fill);
}

/** Szablon modułu, który utworzył przedmiot (inny niż podany), albo null. */
function ownerTemplate(item, exceptId) {
  const owner = item.getFlag(game.system.id, "fromTemplate");
  return owner && owner !== exceptId && isManaged(item.parent?.items.get(owner)) ? owner : null;
}

/**
 * Zmiana przedmiotu po dodaniu wkładu szablonu: nowa wartość, zapis stanu łączenia,
 * a przy przejęciu – zdjęcie znacznika szablonu, który go utworzył (system usunąłby go razem z tamtym szablonem).
 */
export function stackUpdate(item, { kind, value, templateId, rating, owner, mode, additive = false, systemId = "wfrp4e", layers = {} }) {
  const flags = item.flags?.[MODULE_ID] ?? {};
  const current = readStack({ kind, value, flags });
  const stack = addRating(current, { templateId, rating: rating ?? 1, value, ownerTemplate: current ? null : owner });
  const update = { _id: item.id, flags: { [MODULE_ID]: { stack } } };
  if (current?.legacy) update.flags[MODULE_ID]["-=merged"] = null;
  if (!current && owner) update.flags[systemId] = { fromTemplate: null };
  if (kind === "skill") update.system = { advances: { value: stackedValue(stack.base, stack.ratings, { mode, kind, layers }) } };
  else if (rating !== null) update.system = { specification: { value: String(stackedValue(stack.base, stack.ratings, { mode, kind, additive, layers })) } };
  return update;
}

/** Podnosi umiejętności i cechy stworzeń, które aktor już ma, według trybu łączenia. */
function onCreateTemplate(item, _options, userId) {
  if (item.type !== "template" || !item.parent || userId !== game.user.id) return;
  scheduleWounds(item.parent, true);
  if (!isManaged(item)) return;
  grantSpells(item).catch((error) => log.error(error));
  const mode = stackingMode();
  const systemId = game.system.id;
  const layers = templateLayers(item.parent);
  const updates = [];
  for (const { name, advances } of item.getFlag(MODULE_ID, "pendingSkills") ?? []) {
    const skill = item.parent.itemTypes.skill.find((other) => other.name === name);
    if (!skill) continue;
    updates.push(stackUpdate(skill, { kind: "skill", value: skill.system.advances.value, templateId: item.id, rating: advances, owner: ownerTemplate(skill, item.id), mode, systemId, layers }));
  }
  const additive = new Set(ADDITIVE_TRAITS.map(translate));
  for (const { name, rating } of item.getFlag(MODULE_ID, "pendingTraits") ?? []) {
    const trait = item.parent.itemTypes.trait.find((other) => other.name === name);
    if (!trait) continue;
    const value = parseInt(trait.system.specification.value);
    updates.push(stackUpdate(trait, {
      kind: "trait", value: Number.isNaN(value) ? 1 : value, templateId: item.id, rating, owner: ownerTemplate(trait, item.id), mode, additive: additive.has(name), systemId, layers
    }));
  }
  if (updates.length) item.parent.updateEmbeddedDocuments("Item", updates, templateUpdate()).catch((error) => log.error(error));
}

/**
 * Imię bez dopisków szablonu. System zdejmuje je tylko z samego początku i końca imienia,
 * więc przy kilku szablonach dopisek ze środka zostawał. Tu znika ostatnie wystąpienie dopisku
 * i pierwsze wystąpienie przedrostka, gdziekolwiek stoją.
 */
export function stripAffixes(name, pre, post) {
  let result = ` ${name} `;
  if (post) {
    const at = result.lastIndexOf(` ${post} `);
    if (at >= 0) result = result.slice(0, at) + result.slice(at + post.length + 1);
  }
  if (pre) {
    const at = result.indexOf(` ${pre} `);
    if (at >= 0) result = result.slice(0, at) + result.slice(at + pre.length + 1);
  }
  return result.trim();
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Czeka, aż system usunie przedmioty dodane przez szablon (robi to sam, równolegle z naszym hookiem).
 * Każda zmiana aktora uruchamia w systemie niezależne sprawdzenie Przeciążenia; kilka naraz próbuje usunąć
 * ten sam efekt i kończy się błędem „ActiveEffect … does not exist”. Dlatego nasze zmiany idą dopiero po nim.
 */
async function templateItemsGone(actor, templateId, timeout = 5000) {
  const start = Date.now();
  const pending = () => actor.items.some((other) => other.getFlag(game.system.id, "fromTemplate") === templateId);
  while (pending() && Date.now() - start < timeout) await sleep(100);
  await sleep(300);
}

/**
 * Zmiany aktora cofające szablon: imię bez dopisków oraz wartości umiejętności i cech stworzeń przeliczone
 * bez wkładu tego szablonu. Zwraca też przejęte przedmioty, których nie potrzebuje już żaden szablon.
 */
export function revertUpdate(actor, template, { translateName = translate, mode = stackingMode(), layers = templateLayers(actor) } = {}) {
  const update = {};
  const { pre, post } = template.system.alterName;
  const name = stripAffixes(actor.name, pre, post);
  if (name !== actor.name) update.name = name;
  const items = [];
  const deletes = [];
  const additive = new Set(ADDITIVE_TRAITS.map(translateName));
  const revert = (item, kind, value, numeric) => {
    const stack = readStack({ kind, value, flags: item.flags?.[MODULE_ID] ?? {} });
    if (!stack?.ratings?.[template.id]) return;
    const { stack: next, remove } = removeRating(stack, template.id);
    if (remove) {
      deletes.push(item.id);
      return;
    }
    // Foundry scala obiekty przy aktualizacji, więc wkład zdjętego szablonu trzeba usunąć jawnie ("-=")
    const stored = item.flags?.[MODULE_ID]?.stack ? { ...next, ratings: { [`-=${template.id}`]: null } } : next;
    const entry = { _id: item.id, flags: { [MODULE_ID]: { stack: stored } } };
    if (stack.legacy) entry.flags[MODULE_ID]["-=merged"] = null;
    const result = stackedValue(next.base, next.ratings, { mode, kind, additive: additive.has(item.name), layers });
    if (kind === "skill") entry.system = { advances: { value: result } };
    else if (numeric) entry.system = { specification: { value: String(result) } };
    items.push(entry);
  };
  for (const skill of actor.itemTypes.skill) revert(skill, "skill", skill.system.advances.value, true);
  for (const trait of actor.itemTypes.trait) {
    const value = parseInt(trait.system.specification.value);
    revert(trait, "trait", Number.isNaN(value) ? 1 : value, !Number.isNaN(value));
  }
  if (items.length) update.items = items;
  return { update, deletes };
}

/** W trybach "max" i "layers" pozostałe szablony dostają z powrotem talenty, które zdjęty szablon dzielił z nimi. */
async function restoreTalents(actor, mode) {
  const owned = new Map();
  for (const talent of actor.itemTypes.talent) owned.set(talent.name, (owned.get(talent.name) ?? 0) + 1);
  const templates = actor.itemTypes.template.filter(isManaged)
    .map((template) => ({ id: template.id, needs: template.getFlag(MODULE_ID, "talentNeeds"), layer: templateLayer(template) }));
  for (const { templateId, name, count } of talentsToRestore(templates, owned, mode)) {
    let talent = null;
    try {
      talent = await game.wfrp4e.utility.findTalent(name);
    } catch {
      continue;
    }
    const data = Array.from({ length: count }, () => talent.toObject());
    await actor.createEmbeddedDocuments("Item", data, { fromTemplate: templateId, ...templateUpdate() });
  }
}

async function revertTemplate(template) {
  const actor = template.parent;
  await templateItemsGone(actor, template.id);
  const { update, deletes } = revertUpdate(actor, template);
  const hadWoundsCap = !!template.getFlag(MODULE_ID, "woundsMax") && maxWoundsCap(actor.itemTypes?.template ?? []) === null;
  if (hadWoundsCap && !actor.system?.autoCalc?.wounds) {
    const prev = Number(template.getFlag(MODULE_ID, "prevWoundsMax"));
    if (Number.isFinite(prev) && prev > 0) {
      update["system.status.wounds.max"] = prev;
      update["system.status.wounds.value"] = prev;
    }
  }
  // Jedna aktualizacja zamiast kilku: system przelicza aktora tylko raz
  if (Object.keys(update).length) await actor.update(update, templateUpdate());
  if (deletes.length) await actor.deleteEmbeddedDocuments("Item", deletes, templateUpdate());
  const mode = stackingMode();
  if (mode !== "sum") await restoreTalents(actor, mode);
  scheduleWounds(actor, hadWoundsCap);
}

/** Po usunięciu szablonu cofa dopiski w imieniu i rozwinięcia dodane do istniejących umiejętności. */
function onDeleteTemplate(item, _options, userId) {
  if (item.type !== "template" || !item.parent || userId !== game.user.id) return;
  if (!isManaged(item)) {
    scheduleWounds(item.parent, false);
    return;
  }
  revertTemplate(item).catch((error) => log.error(error));
}

/**
 * System dodaje modyfikatory cech wszystkich szablonów (computeTemplates). W trybach "layers" i "max" szablony
 * modułu liczą się jak w combineCharacteristics; pozostałe szablony dalej się sumują.
 */
export function installCharacteristicStacking() {
  let proto = null;
  for (const model of Object.values(CONFIG.Actor.dataModels ?? {})) {
    for (let current = model?.prototype; current && !proto; current = Object.getPrototypeOf(current)) {
      if (Object.hasOwn(current, "computeTemplates")) proto = current;
    }
    if (proto) break;
  }
  if (!proto) {
    log.warn("nie znaleziono computeTemplates – tryby warstw i najwyższej wartości nie obejmą cech");
    return;
  }
  const original = proto.computeTemplates;
  proto.computeTemplates = function computeTemplates(...args) {
    const mode = stackingMode();
    if (mode === "sum") return original.apply(this, args);
    const templates = this.parent.itemTypes.template;
    for (const template of templates.filter((other) => !isManaged(other))) {
      for (const key in this.characteristics) this.characteristics[key].modifier += template.system.characteristics[key] ?? 0;
    }
    const managed = templates.filter(isManaged);
    const combined = combineCharacteristics(managed.map((template) => template.system.characteristics), mode, managed.map(templateLayer));
    for (const key in this.characteristics) this.characteristics[key].modifier += combined[key] ?? 0;
  };
  if (Object.hasOwn(proto, "computeWounds")) {
    const originalWounds = proto.computeWounds;
    proto.computeWounds = function computeWounds(...args) {
      const cap = maxWoundsCap(this.parent?.itemTypes?.template ?? []);
      if (cap !== null) return cap;
      return originalWounds.apply(this, args);
    };
  }
}

export function installApplyHooks() {
  Hooks.on("preCreateItem", onPreCreateTemplate);
  Hooks.on("preCreateItem", onPreCreateTemplateTalent);
  Hooks.on("createItem", onCreateTemplateTalent);
  Hooks.on("createItem", onCreateTemplate);
  Hooks.on("deleteItem", onDeleteTemplate);
  Hooks.on("createItem", (item, options, userId) => onTemplateItem(item, options, userId, true));
}

/** Sprawdza, czy każda nazwa i każdy przedmiot z zestawu istnieją w tym świecie; zwraca listę braków. */
export async function checkTemplates(pack) {
  const missing = [];
  const find = async (lookup, template, name) => {
    try {
      await lookup(translate(name));
    } catch {
      if (!template.flags[MODULE_ID]?.optional?.includes(name)) missing.push(`${template.name}: ${name}`);
    }
  };
  for (const template of await pack.getDocuments()) {
    const { skills, talents, trappings, traits } = template.system;
    for (const skill of skills.list) await find(game.wfrp4e.utility.findSkill.bind(game.wfrp4e.utility), template, skill.name);
    for (const talent of talents.list) await find(game.wfrp4e.utility.findTalent.bind(game.wfrp4e.utility), template, talent.name);
    for (const trait of traits.list) {
      if (!await fromUuid(trait.uuid)) missing.push(`${template.name}: ${trait.name}`);
    }
    for (const option of trappings.options) {
      if (!await fromUuid(option.documentId)) missing.push(`${template.name}: ${option.name}`);
    }
  }
  return missing;
}
