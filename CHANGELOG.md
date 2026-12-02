# Changelog

## 0.9.3
- **Mini-HUD.** The Enemy Forge has a compact mode for quick changes in combat: search and press Enter to apply. "Full catalog" switches back to the list with preview and filters.
- **Undo and Clear all.** Undo removes the template you just applied, and Clear all removes every template from the selected targets.
- **Swap within a layer.** When a template shares a layer with one already applied, the Forge says so and offers to swap them, for example Elite Foe → Boss.
- **Warnings** when a target is linked to its base actor or is a player character.
- **New NPC:** place one or more tokens on the active scene, roll a random name and open the sheet right after creating it.
- The Boost bar also has Minion and the three Divine Power templates.
- The preview sums up what changes (Wounds, melee, Armour, Fear, Terror, Size) and shows what already comes from applied templates.
- The "People" filter is now "Professions", there is a "Quick" tab with favourites and recent templates, and filters can be cleared with one click.
- The GM badge follows the token while it moves and scales with the grid size, and its tooltip hides when the view moves.
- The Forge refreshes only for the actor it shows, so large scenes stay responsive.

## 0.9.2
- **Official and world templates in the Enemy Forge.** Templates from active official or add-on modules and from the world's items appear in a new **Official** tab, with their source book. Nothing is copied into this module. They show in the token badge with a book icon. The **Show templates from other modules and world** setting turns this off.
- **Translated skills and talents on external templates.** In a translated world, such as Polish, English skill, talent and lore names on untranslated official templates are matched to your compendium language when applied. The **Translate skills and talents on external templates** setting turns this off.
- **Minion**, a new threat level: maximum Wounds 1, combat characteristics unchanged. For hordes and quick fights. Also in the Essentials view.
- Renamed templates: Warchief (was Warlord), Tribal Shaman, Harrier, Outrider, Beast Handler, Elite Foe, Veteran Soldier, Company Sergeant and Company Captain. Templates already on actors keep their old names.

## 0.9.1
- **New name: WFRP4e – Enemy Forge** (Polish: Kuźnia przeciwnika). The module id stays `wfrp4e-npc-templates`, so installs, settings and templates on actors keep working. The compendium is now "WFRP4e: Enemy Forge Templates".
- **WFRP4e Core Rulebook notice.** The GM gets a warning when the `wfrp4e-core` module is not active: without it, templates only change characteristics and add no talents, skills or gear. The README says the same up front.
- The repository moved to the TomWa Foundry VTT Workshop organisation on GitHub. Old links redirect, so updates keep working.
- New README with screenshots.
- Fixed a typo in the Polish description of Adept Mage.

## 0.9.0
- **Divine Power:** Devout Priest, Zealous Priest and Divine Champion strengthen the faith a priest already has (Pray, Willpower, Fellowship, Holy Visions, Impassioned Zeal; Iron Will, Pure Soul and Ward for the Divine Champion). No new god or miracles. Not applied to actors without faith (no Pray, prayers, Bless or Invoke). Own layer, so they stack with Boss and Legendary.
- **Seasoned**, a new threat level between Cannon Fodder and Elite, also on the Boost bar.
- **New NPC from the Enemy Forge.** Open the Forge from the Actors Directory header and create a base NPC of a chosen species, optionally with the selected template applied at once.
- The Forge preview counts characteristic bonuses from creature traits (Elite, Tough and others).
- Higher archetype ranks can branch from an earlier rank instead of the one before: Bandit Chief, Cult Leader, Ship's Captain, Noble Lord and High Priest build on the second rank.
- Rebalanced Boss, Legendary and Bane of Heroes; professions get their basic trappings.
- The Origins and Faith backgrounds are gone (18 templates). Actors that already have them keep them.
- The Essentials view has the common civilian professions and the merchant.

## 0.8.0
- **Boost bar in the Enemy Forge.** Elite, Boss and Legendary, and the three Magical Power templates, one click away on all selected tokens.
- **Favourites and Recently used.** Star the templates you reach for; the last six applied stay at the top of the Forge. Both are kept per GM.
- **Essentials view.** The Forge opens with the ~50 templates needed most often: threat levels, monster roles, a few traits and the first two ranks of every profession. "All" shows the rest, and searching always looks through all of them.
- **Magical Power:** Adept Mage, Mighty Mage and Archmage strengthen the magic a caster already has (every owned Channelling and Language (Magick), Willpower, Intelligence, Aethyric Attunement, Instinctive Diction; War Wizard and Magical for the Archmage). No new Wind, Lore or spells; not applied to actors without magic. Own layer, so they stack with Boss and Legendary.
- **Boatman / Flisak**, a new profession for river journeys and toll stations.

## 0.7.0
- **Layers, the new default way of stacking templates.** A role, a threat level, a rank, each group of traits and each background add up, but two templates from the same layer take the highest value. Warlord and Boss still make a stronger leader; Boss and Legendary no longer double up. Penalties always add up. "Add up" and "Highest value" stay as options. Actors with several templates from one layer get lower values after updating; choose "Add up" to keep the old numbers.
- **GM hints.** Every template has a short GM note, in English and Polish, on what it is for and what it pairs with. It shows in the Enemy Forge preview and in the template's GM description.
- Clearer names: "Cunning" is now "Slippery / Śliski" (it was easy to confuse with "Sly", which gives the Cunning trait). In Polish, "Grizzled" is "Stary wyga" and "Bandit Chief" is "Herszt bandy", so no two templates share a name.
- Dark Priest and Acolyte channel Dhar, which matches their daemonic and witchcraft spells. Plague-Ridden no longer gives Endurance.
- Reworded descriptions for Hedge Witch, Rider, Shield Bearer, Highwayman and Doom Incarnate, so they match what the template does and suit any race.

## 0.6.0
- **Stacking templates** setting. Templates can add up, as before, or take the highest value: characteristics, skill advances, talent ranks and creature traits. The strongest penalty from a weakness still applies. Characteristics follow the setting at once; skills and talents follow it when templates are added or removed. The default stays "Add up".
- **Current values in the Enemy Forge.** The right side shows the selected token's characteristics (and how much comes from templates), Wounds, skill advances, talents and creature traits. Previewing a template also shows characteristics and skills after applying it, in the chosen stacking mode.
- **Fix:** a skill or creature trait created by one template and also given by another was lost when the first template was removed. The module now keeps it until the last template that needs it is gone. Actors from 0.4 and 0.5 keep working.

## 0.5.0
- **Enemy Forge.** A hammer button on the token HUD (GM only) opens a panel with every template: search, categories and a tier filter. A click on a template shows a preview: description, characteristics, skills, talents, creature traits, magic, spells, trappings, choices and the title it adds. The preview's button, or + on a row, applies the template to all selected tokens, and × removes it from all of them. Clicking an applied template opens its preview too. The panel warns when tokens share one actor.
- **GM-only token badge.** Tokens with templates show their highest tier and the number of templates, and hovering lists them. Only the GM's screen draws it, so players never see it.
- **Titles in actor names** setting. By default templates now add only titles such as "Sergeant" to the name, not roles in brackets such as "(Shaman)", which told players who the enemy was. Choose "Titles and roles" to keep the old behaviour.
- Templates store their tier and category, which the panel and badge use.
- Removing a template no longer shows red "ActiveEffect … does not exist" errors on encumbered characters. The module now waits until the system has removed the template's items, then restores names, skills and creature traits in a single update, so the system's encumbrance checks no longer run several times at once.

## 0.4.3
- **No more "Advancement Cost" on player characters.** A template that raises a skill the character already has no longer asks for the experience cost. Removing it no longer asks either.
- **Full Wounds after a template.** After a template is applied, current Wounds are set to the new maximum. After one is removed, Wounds are kept within the new maximum.
- **The deity is asked once.** Warrior Priest and High Priest ask for one deity, which sets both Bless and Invoke. Only gods with an Invoke option are offered.
- On player characters, the Bless talent from a template no longer asks "Enter a Deity" and no longer adds the god to its name twice. The module adds that god's Blessings from your active compendiums and sets the character's deity, as the talent itself would.

## 0.4.2
- **The Sorcerer can use any Lore of Magic.** The list shows every Lore that has spells in your active compendiums, including those from add-ons: Necromancy, Daemonology, the Chaos gods, Hedgecraft, Witchcraft, the Great Maw, the Skaven Lores, Dark Magic, High Magic and the Waaagh. The choice sets the matching Channelling (a Wind, Dhar or the Lore's own) and talent (Arcane Magic, Chaos Magic or High Magic). Suffuse is added only for the eight Lores of the Colleges. This fixes 0.4.1, which limited the Sorcerer to those eight.
- Journeyman Wizard, Wizard and Master Wizard stay with the eight Lores of the Colleges of Magic.
- Lores that an add-on registers with an untranslated name, such as Dark Magic and the Great Maw, show a readable name in the choice.

## 0.4.1
- Wizard templates (Journeyman Wizard, Wizard, Master Wizard, Sorcerer) ask for the Lore of Magic once. That one choice sets Channelling, Arcane Magic, the Suffuse talent and the Lore of the spells. Before, each of the four was a separate question.
- Removing a template removes its title from the actor's name, wherever it is. Before, with several templates, only a title at the very start or end was removed, so "Goblin (Shield Bearer) (Drummer)" kept "(Shield Bearer)".

## 0.4.0
- **New layout for quick enemies.** Four folders: Roles, Threat Level, Traits and People. Any template works on any race: Goblin plus Shaman makes a goblin shaman.
- **30 roles**, such as Chieftain, Warlord, Standard Bearer, Shaman, Necromancer, Shield Bearer, Assassin, Healer and Beastmaster. A role adds itself to the name, for example "Goblin (Shaman)".
- **Threat Level**: Cannon Fodder, Grizzled, Elite, Boss and Legendary, plus the very strong Bane of Heroes templates.
- Traits now gather what was scattered: Body, Nature, Powers, Taint, Undeath and Weaknesses. Duplicates were merged into one version each.
- Casters such as the Shaman and Necromancer get a fixed set of memorised spells, with no selection windows. The Sorcerer still asks for a Lore.
- **Power tiers.** Every template name now ends with Tier I–V, for example "Boss (Tier IV)", in English and Polish. The tier rates how much more dangerous in combat the template makes an actor under WFRP4e rules. Criteria and a reason for each template are in `docs/power-tiers.md`.
- Templates already applied to actors keep their old names. Document ids are unchanged.

## 0.3.0
- Templates now use talents from add-on books where they fit. A group without the book simply does not get them, with no warning.

## 0.2.1
- A talent, skill, trait or piece of gear missing from your active compendiums is now skipped with a notice. Before, the system stopped and the rest of the template was not added.

## 0.2.0
- 113 new templates: 59 themed overlays for people and 54 upgrades for monsters, including very strong ones for demanding parties.
- Two top-level categories in the compendium: People and Monsters & Upgrades.
- Templates can add creature traits. A trait the actor already has is raised instead of duplicated, and removing the template restores it.

## 0.1.0
- First version: 48 ranks in 12 archetypes and 11 quirks, in English and Polish.
