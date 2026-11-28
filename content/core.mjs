/**
 * Widok „Podstawowe” w Kuźni: szablony pokazywane domyślnie (reszta pod przełącznikiem „Wszystkie”).
 * Wybór pod dwa główne zastosowania: wzmocnić potwora i szybko nadać NPC fach.
 * Klucze jak w power-tiers.mjs ("grupa/id"); literówka przerywa budowanie paczki.
 */
export const CORE_TEMPLATES = [
  // O ile mocniejszy
  "tier-strength/cannon-fodder", "tier-strength/elite", "tier-strength/boss", "tier-strength/legendary", "bane/nemesis",
  "magic-power/adept-mage", "magic-power/mighty-mage", "magic-power/archmage",
  // Role potworów i przywódców
  "role-command/chieftain", "role-command/warlord", "role-magic/shaman", "role-magic/sorcerer",
  "role-front/champion", "role-front/berserker", "role-front/thug", "role-ambush/sharpshooter", "role-support/beastmaster",
  // Ciało, moce i osłabienie
  "body/mighty", "body/hardened", "body/ancient", "body/iron-hided", "body/winged",
  "powers/fire-breather", "powers/spell-eater",
  "weakness/wounded", "weakness/coward", "weakness/starving",
  // Fach: dwa pierwsze stopnie każdego archetypu i flisak
  "soldier/recruit", "soldier/veteran", "watch/night-watchman", "watch/watchman",
  "outlaw/footpad", "outlaw/bandit", "cultist/cult-initiate", "cultist/cultist",
  "hunter/trapper", "hunter/hunter", "sailor/deckhand", "sailor/smuggler",
  "noble/scion", "noble/courtier", "merchant/peddler", "merchant/trader",
  "thief/urchin", "thief/pickpocket", "healer/herbalist", "healer/barber-surgeon",
  "wizard/apprentice", "wizard/journeyman", "priest/novice", "priest/priest",
  "trades/boatman"
];

/** Pasek „Wzmocnij” na górze Kuźni, w tej kolejności: o krok mocniej jednym kliknięciem. */
export const QUICK_TEMPLATES = [
  "tier-strength/elite", "tier-strength/boss", "tier-strength/legendary",
  "magic-power/adept-mage", "magic-power/mighty-mage", "magic-power/archmage"
];
