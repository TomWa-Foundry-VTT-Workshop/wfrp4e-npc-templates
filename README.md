# WFRP4e – Enemy Forge (`wfrp4e-npc-templates`)

**English** | [Polski](README.pl.md)

**Make any enemy tougher, or give an NPC a profession, in one click.** Select a goblin, click Boss, and it is the one in charge. Select a nameless guard, click Watchman, and it has the skills, talents and gear of the job. 179 templates stack on any actor, and the Enemy Forge shows what each one does before you apply it.

![The Enemy Forge with a template preview](docs/screenshots/forge-preview.png)

> [!IMPORTANT]
> **Requires the WFRP4e Core Rulebook module (`wfrp4e-core`)**, the official paid content from Cubicle 7, installed and active in the world. The templates take their talents, skills and gear from its compendium. **Without it, templates only change characteristics: no talents, skills or gear are added.** The module warns the GM when it is missing.
>
> Also needs **Foundry VTT v14** and the **WFRP4e** system **10.0+**.

| | |
|---|---|
| ![Boost bar, favourites and the Essentials view](docs/screenshots/forge-boost.png) | ![New NPC from the Actors Directory](docs/screenshots/new-npc.png) |
| ![Applied templates on the actor sheet](docs/screenshots/sheet-templates.png) | ![GM-only token badge](docs/screenshots/token-badge.png) |

## What's inside

The **WFRP4e: Enemy Forge Templates** compendium is built for making enemies quickly. Drop templates onto any actor and combine them: Goblin plus Tribal Shaman makes a goblin shaman, and Goblin plus Warchief plus Elite Foe makes the one in charge.

| Folder | The question it answers | How many to use |
|---|---|---|
| **Roles** (30) | Who is it in the group? | one |
| **Threat Level** (19) | How dangerous is it? | one, plus Bane of Heroes, Magical Power or Divine Power |
| **Traits** (64) | What is special about it? | any number |
| **People** (66) | Do you need a ready human from scratch? | one rank, plus any background |

**Roles** work on any race and add themselves to the name, for example "Goblin (Tribal Shaman)".

- **Command:** Chieftain, Warchief, Standard Bearer, Drummer, Agitator, Tactician
- **Magic and Faith:** Tribal Shaman, Sorcerer, Acolyte, Necromancer, Dark Priest, Prophet
- **Front Line:** Thug, Shield Bearer, Berserker, Champion, Bodyguard, Duelling Master, Brawler
- **Ranged and Ambush:** Sharpshooter, Harrier, Assassin, Outrider, Pathfinder
- **Support:** Healer, Poisoner, Saboteur, Beast Handler, Rider, Torturer

Casters get a fixed set of memorised spells with no selection windows. The Sorcerer asks you to pick a Lore.

**Threat Level:** Minion, Cannon Fodder, Grizzled, Seasoned, Elite Foe, Boss, Legendary, six very strong Bane of Heroes templates, three Magical Power templates and three Divine Power templates.

**Power tiers:** every template name ends with a tier from **Tier I** (cosmetic or a weakness) to **Tier V** (campaign finale), for example "Boss (Tier IV)". The tier says how much more dangerous in combat a template makes the actor.

**Traits:** Body, Nature, Powers, Taint, Undeath and Weaknesses.

**People:** 12 archetypes of 4 ranks each, with Walks of Life (with starter gear) and Reputation for background.

Items missing from your active compendiums are skipped, and a notice says what was left out. Talents from add-on books are optional and are skipped silently.

Each rank already includes the lower ones along its path, so give an actor one rank.

## How to use it

**Enemy Forge (GM).** Select one or more tokens and click the hammer on the token HUD, or open the Forge from the **Actor Directory** header and use **New NPC** to create a base species actor from scratch (with optional template applied immediately). The panel lists every template with search, categories and a tier filter. Click a template to preview what it gives: characteristics, skills, talents, creature traits, magic, trappings and choices. Apply it to all targets with the button under the preview or with + on the row, and click × on an applied one to remove it from all of them. Linked tokens that share an actor change together, and the panel warns about that.

**GM-only badge.** A token with templates shows a small badge with its highest tier, for example "IV ·2" for two templates. Hovering over the token lists them. Only the GM's screen draws this, so players never see it. By default the name gets only titles such as "Sergeant", not roles in brackets; the **Titles in actor names** setting changes that.

**Current values.** The right side of the Forge shows the selected target's characteristics (with the part that comes from templates), Wounds, skill advances, talents and creature traits. With several targets, pick which one to show. When you preview a template, characteristics (including bonuses from creature traits such as Elite or Tough) and skills also show the value after applying it.

**Stacking templates.** The **Stacking templates** setting decides how several templates on one actor combine. **Layers** (the default): a role, a threat level, a rank, each group of traits and each background add up, but two templates from the same layer take the highest value. Warchief WS +10 and Boss WS +20 give WS +30, while Boss WS +20 and Legendary WS +20 give WS +20. Penalties always add up. **Add up**: everything adds. **Highest value**: only the strongest bonus and the strongest penalty count. The same goes for skill advances, talent ranks and creature traits. A skill or creature trait that two templates need stays until the last of them is removed.

**Boost bar, favourites and Essentials.** The top of the Forge has a **Boost** bar: Seasoned, Elite Foe, Boss and Legendary, and the three Magical Power templates, applied to all targets with one click. Star a template to keep it under **Favourites**; the last six applied show under **Recently used**. The list opens in the **Essentials** view, the ~60 templates needed most often (threat levels, monster roles, a few traits, the first two ranks of every profession and key townsfolk trades); **All** shows the rest, and searching always looks through all of them.

**Official & world templates.** When any active official/add-on module or world folder contains WFRP4e `template` items, the Forge automatically lists them in a separate **Official** tab showing their source rulebook — nothing is bundled or copied into this module. In translated worlds (such as Polish), untranslated English skills, talents and lores on external templates are mapped on the fly to your active compendium language when applied. Both features can be toggled in module settings.

**Magical Power and Divine Power.** Adept Mage, Mighty Mage and Archmage make a caster better at the magic it already has: every Channelling it owns (any Wind, Dhar, Waaagh!) and Language (Magick) gain advances, plus Willpower, Intelligence, Aethyric Attunement, Instinctive Diction and, for the Archmage, War Wizard and Magical. They add no new Wind, Lore or spells, and they are not applied to an actor without magic. Devout Priest, Zealous Priest and Divine Champion strengthen Pray, Willpower and Fellowship in the same way for actors who already have Pray, prayers or Bless/Invoke. Both groups have their own layers, so they stack with Boss or Legendary.

**GM hints.** Every template has a short GM note on what it is for and what it pairs with. It shows in the Forge preview and in the template's GM description.

Drag a template onto a character, NPC or creature. It changes the characteristics and adds skills, talents and gear. Some ranks ask you to pick a talent or a weapon, wizards choose their spells, and a few ranks add a title such as "Sergeant" to the name.

Templates use the system's own Template item, so they appear under **Applied Templates** on the Notes tab. Deleting one there undoes it. A skill the actor already has gains the extra advances instead of being listed twice. A trait the actor already has is raised to the higher rating, and Armour adds up. All of this is removed with the template.

Anything missing from your active compendiums is skipped, and a notice lists what was left out. Talents from add-on books are optional extras, so they are skipped without a notice.

Each rank already includes the ranks below it, so apply only one rank per actor and add quirks on top.

The interface follows Foundry's language: **English** and **Polish** are built in, and more languages can be added (see *Languages*); anything untranslated falls back to English.

## 📥 Installation

Paste this into *Manifest URL* in **Add-on Modules → Install Module**:

```
https://github.com/TomWa-Foundry-VTT-Workshop/wfrp4e-npc-templates/releases/latest/download/module.json
```

## 🌐 Languages

English and Polish are built in. To add another language:

```bash
npm run lang:add -- de "Deutsch"
```

This creates `lang/de.json` (a copy of the English texts) and registers it in `module.json`. Translate the texts; any key you leave out falls back to English, and `npm run check` lists the untranslated keys. Translations are welcome as pull requests.

A separate translation module can also add a language without touching this one: it declares a `languages` entry with `"lang": "de"` that points to its own file with the same keys.

Template names and descriptions are translated through [Babele](https://foundryvtt.com/packages/babele). Copy `compendium/pl` to `compendium/<code>`, translate it and add the code to `COMPENDIUM_LANGUAGES` in `scripts/main.mjs`. Talent and skill names follow the translated compendium automatically. Specialisations such as "Soldiers" come from the `Specialisations` section of the language file.

## 🛠️ Development

```bash
npm install
npm run check   # manifest + translations, lint, tests
npm run packs   # build the compendium and the Polish translation from content/templates.mjs
npm run link    # link this folder into your local Foundry Data/modules
```

## 📄 License

MIT – see [LICENSE](LICENSE).

Unofficial fan content, not affiliated with or endorsed by Games Workshop or Cubicle 7. Warhammer and all related names are trademarks of Games Workshop Limited. The module ships no rulebook text or artwork; it works with the content you already own.
