/**
 * Tło ludzi: pochodzenie, fach, wiara i pozycja. Łączą się z dowolnym szablonem i nie zmieniają imienia.
 * Pola jak w content/templates.mjs: d (opis EN/PL), c (cechy), s (umiejętności), t (talenty).
 */
export const HUMAN_GROUPS = [
  {
    id: "trades", en: "Walks of Life", pl: "Fach", icon: "icons/svg/house.svg",
    items: [
      { id: "innkeeper", en: "Innkeeper", pl: "Karczmarz", d: ["Remembers every face, every tab and every fight that broke a chair.", "Pamięta każdą twarz, każdy dług i każdą bójkę, w której pękło krzesło."], c: { fel: 5 }, s: { Gossip: 15, Haggle: 10, "Consume Alcohol": 10 }, t: ["Gregarious"], gear: ["Baton", "Clothing"] },
      { id: "blacksmith", en: "Blacksmith", pl: "Kowal", d: ["Arms like tree roots and little patience for people who rush good work.", "Ramiona jak korzenie i mało cierpliwości do tych, co poganiają dobrą robotę."], c: { s: 10, t: 5 }, s: { "Trade (Smith)": 20, "Melee (Two-Handed)": 5, Endurance: 5 }, t: ["Strong Back", "Craftsman"], gear: ["Hand Weapon", "Trade Tools (Type)", "Leather Jerkin"] },
      { id: "farmer", en: "Farmer", pl: "Chłop", d: ["Up before dawn, knows the weather and has buried too many harvests.", "Wstaje przed świtem, zna się na pogodzie i pogrzebał już zbyt wiele plonów."], c: { s: 5, t: 5 }, s: { "Outdoor Survival": 10, Endurance: 10, "Animal Care": 10 }, t: ["Stone Soup"], gear: ["Quarterstaff", "Clothing", "Rope, 10 yards"] },
      { id: "scribe", en: "Scribe", pl: "Skryba", d: ["Ink-stained, short-sighted and in possession of everyone's paperwork.", "Upstrzony atramentem, krótkowzroczny i w posiadaniu wszystkich dokumentów."], c: { int: 10, s: -5 }, s: { Research: 15, "Lore (Law)": 5, "Language (Classical)": 10 }, t: ["Read/Write", "Bookish"], gear: ["Knife", "Writing Kit", "Clothing"] },
      { id: "miner", en: "Miner", pl: "Górnik", d: ["Knows what lives under the hill and why the third shaft was sealed.", "Wie, co żyje pod wzgórzem i czemu zasypano trzeci szyb."], c: { s: 5, t: 10 }, s: { Endurance: 15, Perception: 5, "Lore (Geology)": 10 }, t: ["Tunnel Rat", "Sturdy"], gear: ["Hand Weapon", "Storm Lantern", "Leather Jerkin", "Rope, 10 yards"] },
      { id: "coachman", en: "Coachman", pl: "Woźnica", d: ["Has driven through every bad road and keeps a pistol for the worst.", "Jeździł każdą złą drogą, a na najgorsze ma pod ręką pistolet."], c: { i: 5, wp: 5 }, s: { Drive: 20, "Animal Care": 10, "Ranged (Blackpowder)": 5 }, t: ["Seasoned Traveller"], gear: ["Hand Weapon", "Pistol", "Bullet and Powder*4", "Coat", "Leather Jack"] },
      { id: "servant", en: "Servant", pl: "Służący", d: ["Silent, invisible and aware of precisely who visited the master last night.", "Cichy, niewidzialny i świetnie wie, kto zeszłej nocy odwiedził pana domu."], c: { i: 5 }, s: { Perception: 10, Gossip: 10, "Stealth (Urban)": 5 }, t: ["Beneath Notice"], gear: ["Knife", "Clothing"] },
      { id: "beggar", en: "Beggar", pl: "Żebrak", d: ["Everyone looks away, which makes this the best seat on the street.", "Wszyscy odwracają wzrok, więc to najlepsze miejsce na całej ulicy."], c: { t: -5, fel: 5 }, s: { Charm: 15, Gossip: 10, "Stealth (Urban)": 5 }, t: ["Panhandle", "Beneath Notice"], gear: ["Quarterstaff", "Rags"] },
      { id: "entertainer", en: "Entertainer", pl: "Kuglarz", d: ["Juggles, sings and leaves town shortly before the bill arrives.", "Żongluje, śpiewa i wyjeżdża z miasta tuż przed nadejściem rachunku."], c: { ag: 5, fel: 10 }, s: { "Perform (Juggling)": 20, "Entertain (Singing)": 15, Charm: 5 }, t: ["Public Speaker"], gear: ["Dagger", "Clothing"] },
      { id: "butcher", en: "Butcher", pl: "Rzeźnik", d: ["Handy with a cleaver and unbothered by the sight of what is inside.", "Sprawnie włada tasakiem i nie rusza go widok tego, co w środku."], c: { s: 5, wp: 5 }, s: { "Melee (Basic)": 10, Cool: 10, Intimidate: 5 }, t: ["Strike to Injure"], gear: ["Hand Weapon", "Knife", "Leather Jerkin"] },
      { id: "fisher", en: "Fisher", pl: "Rybak", d: ["Patient, weather-beaten and willing to tell you about the one that got away.", "Cierpliwy, ogorzały i chętnie opowie o tej, która mu uciekła."], c: { dex: 5, t: 5 }, s: { Row: 15, Swim: 10, "Outdoor Survival": 5 }, t: ["Fisherman"], gear: ["Knife", "Rope, 10 yards", "Clothing"] },
      { id: "boatman", en: "Boatman", pl: "Flisak", d: ["Knows every shoal and every toll keeper, and which of them can be bribed.", "Zna każdą mieliznę i każdego poborcę myta, a także to, którego da się przekupić."], c: { s: 5, t: 5 }, s: { Row: 20, Swim: 10, "Consume Alcohol": 10, "Melee (Basic)": 5, Gossip: 5 }, t: ["Strong Swimmer", "Dirty Fighting"], gear: ["Boat Hook", "Clothing"] }
    ]
  },
  {
    id: "status", en: "Reputation", pl: "Pozycja", icon: "icons/svg/hanging-sign.svg",
    items: [
      { id: "wealthy-patron", en: "Wealthy Patron", pl: "Bogaty mecenas", d: ["Solves most problems with a purse and the rest with someone else's sword.", "Większość spraw załatwia sakiewką, a resztę cudzym mieczem."], c: { fel: 10, s: -5 }, s: { Bribery: 20, Charm: 10, Evaluate: 10 }, t: ["Wealthy", "Dealmaker"] },
      { id: "local-hero", en: "Local Hero", pl: "Lokalny bohater", d: ["Saved the village once, and has been drinking for free ever since.", "Raz uratował wieś i od tamtej pory pije za darmo."], c: { wp: 5, fel: 10 }, s: { Leadership: 10, "Consume Alcohol": 10, Charm: 10 }, t: ["Inspiring"] },
      { id: "spy", en: "Spy", pl: "Szpieg", d: ["Has three names, two employers and one way out of every room.", "Ma trzy nazwiska, dwóch pracodawców i jedną drogę ucieczki z każdego pokoju."], c: { i: 5, int: 5, fel: 5 }, s: { Gossip: 15, "Stealth (Urban)": 15, Intuition: 10 }, t: ["Secret Identity", "Master of Disguise", "Lip Reading"] },
      { id: "disgraced", en: "Disgraced", pl: "Zhańbiony", d: ["Once somebody of note. Now avoids the crests of certain families.", "Kiedyś ktoś znaczny. Dziś unika herbów pewnych rodów."], c: { wp: -5, fel: -10, ws: 5 }, s: { "Consume Alcohol": 15, Cool: 5 }, t: ["Etiquette (Nobles)"] },
      { id: "wanted", en: "Wanted", pl: "Poszukiwany", d: ["There is a drawing of this face on the gate. It is not flattering.", "Rysunek tej twarzy wisi na bramie. Nie jest pochlebny."], c: { i: 5, ag: 5, fel: -5 }, s: { "Stealth (Urban)": 15, Dodge: 5, Cool: 10 }, t: ["Flee!", "Criminal"] },
      { id: "corrupt-official", en: "Corrupt Official", pl: "Skorumpowany urzędnik", d: ["Every stamp has a price, and today's price has gone up.", "Każda pieczątka ma swoją cenę, a dziś cena wzrosła."], c: { int: 5, fel: 5 }, s: { Bribery: 20, "Lore (Law)": 15, Charm: 5 }, t: ["Read/Write", "Embezzle"] }
    ]
  }
];
