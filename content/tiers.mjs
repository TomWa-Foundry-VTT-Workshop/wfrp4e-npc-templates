/**
 * Poziom zagrożenia: jak groźny jest przeciwnik, niezależnie od rasy i roli.
 * Pola: d (opis EN/PL), c (cechy), s (umiejętności), t (talenty), tr (cechy stworzeń: "Nazwa" albo ["Nazwa", wartość]),
 * sc i tc (wybór umiejętności i talentu), l (zaklęcia do wyboru), sp (stałe zaklęcia z podręcznika), gear (wyposażenie).
 */
export const TIER_GROUPS = [
  {
    id: "tier-strength", en: "Strength", pl: "Siła", icon: "icons/svg/up.svg",
    items: [
      { id: "minion", en: "Minion", pl: "Minion", d: ["Falls to a single solid blow, but still dangerous in numbers.", "Pada od jednego celnego ciosu, ale w grupie wciąż jest groźny."], c: {}, s: {}, t: [], tr: [], woundsMax: 1 },
      { id: "cannon-fodder", en: "Cannon Fodder", pl: "Mięso armatnie", d: ["There are more where this one came from, and nobody will count them.", "Jest ich więcej tam, skąd przyszedł, i nikt ich nie liczy."], c: { ws: -10, bs: -10, wp: -10 }, s: {}, t: [], tr: [] },
      { id: "grizzled", en: "Grizzled", pl: "Stary wyga", d: ["Slower than once, but impossible to surprise.", "Wolniejszy niż dawniej, ale nie sposób go zaskoczyć."], c: { ws: 5, ag: -5, wp: 10 }, s: { Cool: 10, Intuition: 10, Perception: 10 }, t: ["Coolheaded", "Nose for Trouble"] },
      { id: "seasoned", en: "Seasoned", pl: "Zaprawiony", d: ["Knows how to keep a guard up and when to strike back.", "Wie, jak trzymać gardę i kiedy odpowiedzieć ciosem."], c: { ws: 10, bs: 10, t: 5, wp: 5 }, s: { Dodge: 10, Cool: 10 }, t: ["Combat Reflexes"], tr: [] },
      { id: "elite", en: "Elite Foe", pl: "Elitarny", d: ["The best of the unit, and very aware of it.", "Najlepszy w oddziale i doskonale zdaje sobie z tego sprawę."], c: {}, s: { Dodge: 10, Cool: 10 }, t: ["Combat Reflexes", "Strike Mighty Blow"], tr: ["Elite"] },
      { id: "boss", en: "Boss", pl: "Boss", d: ["Everything else in the room was only in the way.", "Wszystko inne w tej komnacie tylko stało na drodze."], c: { ws: 20, bs: 10, wp: 10 }, s: { Cool: 20, Dodge: 15, Intimidate: 15 }, t: ["Combat Master", "Combat Reflexes", "Strike Mighty Blow", "Iron Will"], tr: ["Tough", "Die Hard", ["Fear", 1]] },
      { id: "legendary", en: "Legendary", pl: "Legenda", d: ["Bards disagree about the details. Survivors do not disagree about anything.", "Bardowie spierają się o szczegóły. Ocaleni nie spierają się o nic."], c: { ws: 20, bs: 15, s: 15, t: 20, i: 15, wp: 20 }, s: { Cool: 30, Dodge: 25, Perception: 20 }, t: ["Combat Master", "Combat Reflexes", "Strike Mighty Blow", "Strike Mighty Blow", "Strike to Injure", "Whirlwind of Death"], tr: ["Champion", "Hardy", "Die Hard", "Immunity to Psychology", ["Ward", 8], ["Terror", 2]] }
    ]
  },
  {
    id: "bane", en: "Bane of Heroes", pl: "Zguba bohaterów", icon: "icons/svg/terror.svg",
    items: [
      { id: "apex-predator", en: "Apex Predator", pl: "Szczytowy drapieżnik", d: ["Nothing in this region hunts it. Nothing that has lived.", "Nic w tej okolicy na niego nie poluje. Nic, co przeżyło."], c: { s: 10, i: 15 }, s: { Perception: 20, Track: 20, "Stealth (Rural)": 15 }, t: ["Strike Mighty Blow", "Strike to Injure", "Combat Reflexes"], tr: ["Elite", "Fast", "Tracker", ["Fear", 3]] },
      { id: "nemesis", en: "Nemesis", pl: "Nemezis", d: ["It remembers the party, and it has been preparing.", "Pamięta drużynę i przez cały ten czas się przygotowywał."], c: { ws: 5, i: 10 }, s: { Cool: 25, Dodge: 20, Intuition: 20 }, t: ["Combat Master", "Iron Will", "Reaction Strike"], tr: ["Champion", "Elite", "Tough", "Die Hard", ["Hatred", "Heroes"], ["Terror", 1]] },
      { id: "unkillable", en: "Unkillable", pl: "Nie do zabicia", d: ["They said it died at the bridge. They also said it died last week.", "Mówili, że zginął przy moście. Mówili też, że zginął w zeszłym tygodniu."], c: { t: 25, wp: 15 }, s: { Endurance: 30, Cool: 20 }, t: ["Implacable", "Very Resilient"], tr: ["Hardy", "Regenerate", "Die Hard", ["Ward", 7], ["Armour", 3]] },
      { id: "scourge", en: "Scourge of the Province", pl: "Plaga prowincji", d: ["Villages are abandoned at the rumour of it.", "Na samą plotkę o nim ludzie porzucają wsie."], c: { ws: 15, wp: 10 }, s: { Intimidate: 30 }, t: ["Strike Mighty Blow", "Menacing", "Strike Mighty Blow"], tr: ["Big", "Brute", "Belligerent", ["Terror", 3]] },
      { id: "spell-breaker", en: "Bane of Wizards", pl: "Zmora magów", d: ["Hunts those who smell of the Winds, and it can smell them now.", "Poluje na tych, od których czuć Wiatry, i właśnie ich zwietrzył."], c: { i: 15, wp: 25 }, s: { Perception: 20, Cool: 20 }, t: ["Magic Resistance", "Magic Resistance", "Iron Will", "Magic Defiance"], tr: ["Magic Resistance", "Immunity to Psychology", ["Ward", 8], ["Hatred", "Wizards"]] },
      { id: "doom-incarnate", en: "Doom Incarnate", pl: "Wcielona zagłada", d: ["Where it walks, the maps have to be redrawn.", "Tam, gdzie przejdzie, mapy trzeba rysować od nowa."], c: { ws: 10, s: 15, t: 15, i: 15, ag: 15, wp: 10 }, s: { Cool: 40, Dodge: 30, Perception: 30, Intimidate: 40 }, t: ["Combat Master", "Combat Reflexes", "Reaction Strike", "Strike Mighty Blow", "Strike Mighty Blow", "Strike Mighty Blow", "Strike to Injure", "Iron Will", "Whirlwind of Death", "Glorious Demise"], tr: ["Champion", "Elite", "Big", "Hardy", "Regenerate", "Die Hard", "Magical", "Immunity to Psychology", ["Ward", 7], ["Armour", 4], ["Terror", 3]] }
    ]
  },
  {
    // Wzmacnia tylko magię, którą aktor już ma: posiadane Splatanie (dowolny wiatr) i Język (Magiczny).
    // Nie dodaje wiatru, tradycji ani czarów. Własna warstwa: łączy się z Bossem czy Legendą.
    // boost – rozwinięcia dla posiadanych umiejętności o tej podstawie nazwy (wszystkie specjalizacje).
    id: "magic-power", en: "Magical Power", pl: "Moc magiczna", icon: "icons/svg/explosion.svg", layer: "magic", requires: "magic",
    items: [
      { id: "adept-mage", en: "Adept Mage", pl: "Wprawny mag", d: ["The spells come easier now, and so does the contempt.", "Czary przychodzą mu teraz łatwiej, a pogarda jeszcze łatwiej."], c: { int: 5, wp: 10 }, s: {}, boost: { Channelling: 10, "Language (Magick)": 10 }, t: ["Aethyric Attunement"], tr: [] },
      { id: "mighty-mage", en: "Mighty Mage", pl: "Potężny mag", d: ["The Winds bend towards it before it even asks.", "Wiatry naginają się ku niemu, zanim zdąży poprosić."], c: { int: 10, wp: 15 }, s: {}, boost: { Channelling: 20, "Language (Magick)": 20 }, t: ["Aethyric Attunement", "Aethyric Attunement", "Instinctive Diction"], tr: [] },
      { id: "archmage", en: "Archmage", pl: "Arcymag", d: ["Casts in the middle of a melee as calmly as at a lectern.", "Czaruje w środku walki tak spokojnie jak przy pulpicie."], c: { int: 15, wp: 25 }, s: {}, boost: { Channelling: 30, "Language (Magick)": 30 }, t: ["Aethyric Attunement", "Aethyric Attunement", "Aethyric Attunement", "Instinctive Diction", "War Wizard"], tr: ["Magical"] }
    ]
  },
  {
    // Wzmacnia modlitwę kapłana, którą aktor już ma, bez narzucania nowego bóstwa ani cudów.
    id: "faith-power", en: "Divine Power", pl: "Moc wiary", icon: "icons/svg/holy-shield.svg", layer: "faith", requires: "faith",
    items: [
      { id: "devout-priest", en: "Devout Priest", pl: "Gorliwy kapłan", d: ["Prays without hesitation, and something answers back.", "Modli się bez wahania, a coś odpowiada na wezwanie."], c: { wp: 10, fel: 5 }, s: {}, boost: { Pray: 10 }, t: ["Holy Visions"], tr: [] },
      { id: "zealous-priest", en: "Zealous Priest", pl: "Żarliwy kapłan", d: ["A sermon in the middle of a battle that turns fear into fury.", "Kazanie w środku bitwy, które zamienia strach w furię."], c: { wp: 15, fel: 10 }, s: {}, boost: { Pray: 20 }, t: ["Holy Visions", "Impassioned Zeal"], tr: [] },
      { id: "divine-champion", en: "Divine Champion", pl: "Wybraniec bogów", d: ["Walks unharmed through steel because the god is watching.", "Idzie przez stal bez szwanku, bo bóstwo patrzy."], c: { ws: 10, wp: 25, fel: 15 }, s: {}, boost: { Pray: 30 }, t: ["Holy Visions", "Impassioned Zeal", "Iron Will", "Pure Soul"], tr: [["Ward", 9]] }
    ]
  }
];
