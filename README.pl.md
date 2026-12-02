# WFRP4e – Enemy Forge / Kuźnia przeciwnika (`wfrp4e-npc-templates`)

[English](README.md) | **Polski**

**Jednym kliknięciem robisz mocniejszego przeciwnika albo dajesz NPC fach.** Zaznaczasz goblina, klikasz Bossa i masz tego, który tu rządzi. Zaznaczasz bezimiennego strażnika, klikasz Strażnika i ma umiejętności, talenty i wyposażenie z tego fachu. 179 szablonów łączy się na dowolnym aktorze, a Kuźnia przeciwnika pokazuje, co każdy daje, zanim go nałożysz.

![Kuźnia przeciwnika z podglądem szablonu](docs/screenshots/forge-preview.png)

> [!IMPORTANT]
> **Wymaga modułu WFRP4e Core Rulebook (`wfrp4e-core`)**, oficjalnej płatnej zawartości od Cubicle 7, zainstalowanego i włączonego w świecie. Szablony biorą talenty, umiejętności i wyposażenie z jego kompendium. **Bez niego szablony zmieniają tylko cechy: talenty, umiejętności i wyposażenie się nie dodają.** Moduł ostrzega MG, gdy go brakuje.
>
> Potrzebne są też **Foundry VTT v14** i system **WFRP4e** w wersji **10.0+**. Polskie nazwy wymagają modułu **Babele** i polskiego tłumaczenia systemu.

| | |
|---|---|
| ![Pasek Wzmocnij, ulubione i widok Podstawowe](docs/screenshots/forge-boost.png) | ![Nowy NPC z Katalogu aktorów](docs/screenshots/new-npc.png) |
| ![Nałożone szablony na karcie aktora](docs/screenshots/sheet-templates.png) | ![Odznaka tokena widoczna tylko dla MG](docs/screenshots/token-badge.png) |

## Co jest w środku

Kompendium **Kuźnia przeciwnika: szablony** służy do szybkiego robienia przeciwników. Przeciągasz szablony na dowolnego aktora i łączysz je: Goblin + Szaman plemienny to szaman goblinów, a Goblin + Wódz wojenny + Elitarny to ten, który tu rządzi.

| Folder | Pytanie | Ile nakładać |
|---|---|---|
| **Role** (30) | Kim jest w grupie? | jedną |
| **Poziom zagrożenia** (19) | Jak jest groźny? | jeden, plus Zguba bohaterów, Moc magiczna albo Moc wiary |
| **Cechy** (64) | Co ma w sobie szczególnego? | dowolnie |
| **Ludzie** (66) | Potrzebujesz gotowego człowieka od zera? | jeden stopień i dowolne tło |

**Role** działają na każdej rasie i dopisują się do imienia, np. „Goblin (Szaman plemienny)”.

- **Dowódcy:** Herszt, Wódz wojenny, Chorąży, Dobosz, Podżegacz, Taktyk
- **Magia i wiara:** Szaman plemienny, Czarownik, Akolita, Nekromanta, Mroczny kapłan, Prorok
- **Pierwsza linia:** Osiłek, Tarczownik, Berserker, Czempion, Ochroniarz, Mistrz fechtunku, Zabijaka
- **Dystans i zasadzka:** Strzelec, Zagończyk, Zabójca, Wywiadowca, Tropiciel
- **Wsparcie:** Znachor, Truciciel, Sabotażysta, Poganiacz, Jeździec, Oprawca

Rzucający czary dostają stały zestaw zapamiętanych zaklęć, bez okien wyboru. Czarownik pyta o tradycję.

**Poziom zagrożenia:** Minion, Mięso armatnie, Stary wyga, Zaprawiony, Elitarny, Boss, Legenda, sześć bardzo mocnych szablonów Zguby bohaterów, trzy szablony Mocy magicznej oraz trzy szablony Mocy wiary.

**Tiery siły:** każda nazwa szablonu kończy się tierem od **Tier I** (kosmetyka lub słabość) do **Tier V** (finał kampanii), np. „Boss (Tier IV)”. Tier mówi, o ile groźniejszy w walce staje się aktor po nałożeniu szablonu.

**Cechy:** Ciało, Natura, Moce, Skażenie, Nieumarłość i Słabości.

**Ludzie:** 12 archetypów po 4 stopnie oraz Fach (z podstawowym ekwipunkiem) i Pozycja jako tło.

Pozycje, których nie ma w aktywnych kompendiach, są pomijane, a komunikat podaje, czego zabrakło. Talenty z dodatków są opcjonalne, więc pomijają się bez komunikatu.

Każdy stopień zawiera już niższe w swojej ścieżce, więc nakładaj na aktora jeden stopień.

## Jak używać

**Kuźnia przeciwnika (MG).** Zaznacz jeden albo kilka tokenów i kliknij młotek w HUD-zie tokena, albo otwórz Kuźnię z nagłówka **Katalogu Aktorów** i użyj przycisku **Nowy NPC**, żeby stworzyć bazową postać wybranej rasy od zera (z opcją natychmiastowego nałożenia wybranego szablonu). Panel pokazuje wszystkie szablony z wyszukiwarką, kategoriami i filtrem tierów. Kliknięcie szablonu pokazuje podgląd tego, co daje: cechy, umiejętności, talenty, cechy stworzeń, magię, wyposażenie i wybory. Przycisk pod podglądem albo + przy wierszu nakłada go na wszystkie cele, a × przy nałożonym zdejmuje go ze wszystkich. Tokeny połączone z tym samym aktorem zmieniają się razem i panel o tym ostrzega.

**Odznaka widoczna tylko dla MG.** Token z szablonami ma małą odznakę z najwyższym tierem, np. „IV ·2” dla dwóch szablonów. Po najechaniu na token widać ich listę. Rysuje ją tylko ekran MG, więc gracze jej nie widzą. Domyślnie do imienia trafiają tylko tytuły, np. „Sierżant”, a nie role w nawiasie; zmienia to ustawienie **Dopiski w imieniu aktora**.

**Obecne wartości.** Prawa strona Kuźni pokazuje cechy wybranego celu (z częścią pochodzącą z szablonów), Żywotność, rozwinięcia umiejętności, talenty i cechy stworzeń. Przy kilku celach wybierasz, który pokazać. Przy podglądzie szablonu cechy (wraz z premiami z cech stworzeń, takich jak Elita czy Tough) i umiejętności pokazują też wartość po jego nałożeniu.

**Łączenie szablonów.** Ustawienie **Łączenie szablonów** decyduje, jak łączy się kilka szablonów na jednym aktorze. **Warstwy** (domyślnie): rola, poziom zagrożenia, stopień, każda grupa cech i każde tło się sumują, ale dwa szablony z tej samej warstwy biorą najwyższą wartość. Wódz wojenny z WW +10 i Boss z WW +20 dają WW +30, a Boss z WW +20 i Legenda z WW +20 dają WW +20. Kary zawsze się sumują. **Sumowanie**: wszystko się dodaje. **Najwyższa wartość**: liczy się tylko najsilniejsza premia i najsilniejsza kara. Tak samo działają rozwinięcia umiejętności, wykupienia talentów i cechy stworzeń. Umiejętność albo cecha stworzenia, której potrzebują dwa szablony, zostaje do zdjęcia ostatniego z nich.

**Pasek „Wzmocnij”, ulubione i widok podstawowy.** Na górze Kuźni jest pasek **Wzmocnij**: Zaprawiony, Elitarny, Boss i Legenda oraz trzy szablony Mocy magicznej, nakładane jednym kliknięciem na wszystkie cele. Gwiazdka przy szablonie dodaje go do **Ulubionych**, a sześć ostatnio nałożonych widać w **Ostatnio użytych**. Lista otwiera się w widoku **Podstawowe**: około 60 najczęściej potrzebnych szablonów (poziomy zagrożenia, role potworów, kilka cech, dwa pierwsze stopnie każdego archetypu oraz główne fachy miejskie). **Wszystkie** pokazuje resztę, a wyszukiwanie zawsze przeszukuje wszystkie.

**Szablony z oficjalnych modułów i ze świata.** Jeśli masz aktywne oficjalne dodatki lub własne szablony `template` w świecie, Kuźnia automatycznie wyświetla je w osobnej zakładce **Oficjalne** z wyraźnym wskazaniem podręcznika źródłowego — moduł nie zawiera ani nie kopiuje żadnych treści z płatnych podręczników. Dla nieprzetłumaczonych dodatków moduł potrafi przy nakładaniu mapować angielskie nazwy umiejętności, talentów i tradycji na język Twoich kompendiów (np. po polsku). Obie funkcje można przełączyć w ustawieniach modułu.

**Moc magiczna i Moc wiary.** Wprawny mag, Potężny mag i Arcymag wzmacniają magię, którą postać już ma: każde posiadane Splatanie (dowolny wiatr, Dhar, Waaagh!) i Język (Magiczny) dostają rozwinięcia, do tego SW, Int, Zmysł Magii, Precyzyjne Inkantowanie, a Arcymag także Maga Bitewnego i cechę Magiczny. Nie dodają nowego wiatru, tradycji ani czarów i nie nakładają się na aktora bez magii. Analogicznie Gorliwy kapłan, Żarliwy kapłan i Wybraniec bogów podnoszą posiadaną Modlitwę, SW i Ogd dla aktorów z wiarą (Modlitwa, modlitwy lub Błogosławieństwo/Inwokacja) bez narzucania nowego bóstwa. Obie grupy mają własne warstwy, więc łączą się z Bossem albo Legendą.

**Podpowiedzi dla MG.** Każdy szablon ma krótką notkę dla MG: do czego służy i z czym go łączyć. Widać ją w podglądzie Kuźni i w opisie MG szablonu.

Przeciągnij szablon na postać, NPC albo stwora. Szablon zmienia cechy oraz dodaje umiejętności, talenty i wyposażenie. Niektóre stopnie proszą o wybór talentu lub broni, czarodzieje wybierają czary, a część stopni dopisuje do imienia tytuł, np. „Sierżant”.

Szablony korzystają z systemowego typu Template, więc widać je w sekcji **Applied Templates** na zakładce notatek. Usunięcie szablonu cofa jego działanie. Umiejętność, którą aktor już ma, dostaje dodatkowe rozwinięcia zamiast pojawić się drugi raz. Cecha, którą aktor już ma, rośnie do wyższej wartości, a Pancerz się sumuje. Po usunięciu szablonu wszystko wraca do stanu poprzedniego.

Pozycje, których nie ma w aktywnych kompendiach, są pomijane, a komunikat podaje, czego zabrakło. Talenty z dodatków są opcjonalne, więc pomijają się bez komunikatu.

Każdy stopień zawiera już niższe, więc nakładaj na aktora jeden stopień i dowolne nakładki.

Interfejs działa w języku Foundry: **angielski** i **polski** są wbudowane, a kolejne języki można dodać (zobacz *Języki*); to, czego nie przetłumaczono, pokazuje się po angielsku.

## 📥 Instalacja

Wklej w *Manifest URL* w **Add-on Modules → Install Module**:

```
https://github.com/TomWa-Foundry-VTT-Workshop/wfrp4e-npc-templates/releases/latest/download/module.json
```

## 🌐 Języki

Angielski i polski są wbudowane. Aby dodać kolejny język:

```bash
npm run lang:add -- de "Deutsch"
```

Polecenie tworzy `lang/de.json` (kopię tekstów angielskich) i dopisuje go do `module.json`. Przetłumacz teksty; każdy pominięty klucz pokaże się po angielsku, a `npm run check` wypisze nieprzetłumaczone klucze. Tłumaczenia mile widziane jako pull requesty.

Osobny moduł tłumaczenia może też dodać język bez zmian w tym module: deklaruje wpis `languages` z `"lang": "de"`, wskazujący na własny plik z tymi samymi kluczami.

Nazwy i opisy szablonów tłumaczy [Babele](https://foundryvtt.com/packages/babele). Skopiuj `compendium/pl` do `compendium/<kod>`, przetłumacz i dopisz kod do `COMPENDIUM_LANGUAGES` w `scripts/main.mjs`. Nazwy talentów i umiejętności dopasowują się do przetłumaczonego kompendium same. Specjalizacje, np. „Żołnierze”, pochodzą z sekcji `Specialisations` pliku językowego.

## 🛠️ Rozwój

```bash
npm install
npm run check   # manifest + tłumaczenia, lint, testy
npm run packs   # buduje kompendium i polskie tłumaczenie z content/templates.mjs
npm run link    # podłącza ten katalog do lokalnego Foundry (Data/modules)
```

## 📄 Licencja

MIT – zobacz [LICENSE](LICENSE).

Nieoficjalna twórczość fanowska, niezwiązana z Games Workshop ani Cubicle 7 i przez nie niepopierana. Warhammer i powiązane nazwy są znakami towarowymi Games Workshop Limited. Moduł nie zawiera tekstów ani grafik z podręczników – działa z treściami, które już posiadasz.
