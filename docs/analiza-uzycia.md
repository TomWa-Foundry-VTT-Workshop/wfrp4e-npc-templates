# Analiza użycia szablonów

Stan na 2026-11-28, wersja 0.7.0.

**Do czego służą szablony:**
- wzmocnić przeciwnika, głównie potwora;
- szybko nadać NPC fach: strażnik, zbój, medyk, handlarz, flisak.

**Problem:** moduł ma 188 szablonów w 12 grupach. Na sesji MG używa 3–4, a resztę pomija.

## 1. Diagnoza

| Grupa | Liczba | Do potworów | Do fachu NPC | Uwagi |
|---|---|---|---|---|
| Poziom zagrożenia (Siła) | 5 | **tak** | rzadko | Rdzeń: Mięso armatnie → Legenda. To jest „o ile mocniej”. |
| Zguba bohaterów | 6 | tak, ale rzadko | nie | Wszystkie na IV–V. Na finał wystarcza jeden, więc 5 zwykle leży. |
| Role: dowódcy | 6 | Herszt, Wódz | tak | Chorąży, Dobosz, Podżegacz i Taktyk to role oddziału ludzi, nie potwora. |
| Role: magia i wiara | 6 | Szaman, Czarownik | tak | Każda **dodaje nowy wiatr albo czary** (zob. rozdz. 4). |
| Role: pierwsza linia | 7 | Czempion, Berserker, Osiłek | tak | Czempion pokrywa się z Elitą i Bossem. |
| Role: dystans i zasadzka | 5 | Strzelec | tak | |
| Role: wsparcie | 6 | Poganiacz bestii | tak | Truciciel i Sabotażysta to raczej fach. |
| Cechy: ciało | 13 | **tak** | nie | 6 z nich to opakowanie jednej cechy systemu (Olbrzymi = Big, Szybki = Fast, Brutalny = Brute…). Przeciągnięcie cechy z kompendium jest równie szybkie. |
| Cechy: natura | 8 | czasem | nie | Same cechy na I–II. |
| Cechy: moce | 7 | **tak** | nie | 4 zionięcia to jedna cecha Breath z innym żywiołem. |
| Cechy: skażenie | 17 | niszowo | niszowo | Największa grupa, a potrzebna tylko w kampanii chaosu. |
| Cechy: nieumarłość | 6 | niszowo | nie | |
| Cechy: słabości | 13 | osłabianie | czasem | Wszystkie na I. |
| Archetypy (fach) | 12 × 4 | rzadko | **tak** | Pokrywają strażnika, zbója, medyka i handlarza. **Flisaka brak wprost**: najbliżej jest Majtek z grupy „Rzeka i morze”. |
| Fach (nakładki) | 11 | nie | tak | Częściowo dublują archetypy (Kowal, Woźnica, Rybak). |
| Pochodzenie, wiara, pozycja | 24 | nie | dla smaku | Wszystkie na I. MG i tak mówi to słowami, więc zwykle są pomijane. |

**Wniosek: realnie potrzebnych szablonów jest około 35–45.**
- Na potwory: 5 poziomów zagrożenia, kilka cech ciała i mocy oraz 3–4 role (Herszt, Szaman, Czempion, Berserker).
- Na fach: 12 archetypów.

Reszta to dobry materiał, ale leży w tej samej liście co rdzeń i go zasłania. Kłopotem nie jest liczba szablonów, tylko to, że **wszystkie są tak samo widoczne**.

## 2. Warianty

| Wariant | Na czym polega | Plusy | Minusy |
|---|---|---|---|
| A. Przycięcie katalogu | Usunąć ~100 szablonów, które rzadko się przydają. | Najkrótsza lista. | Traci się treść. Trudno trafić, co komu się przyda. Nie da się cofnąć bez nowego wydania. |
| B. Widok „Podstawowe” | Flaga `core` na ~40 szablonach. Kuźnia domyślnie pokazuje tylko je, a przełącznik „Wszystkie” pokazuje resztę. | Tania zmiana, nic nie znika, lista zaczyna się od tego, co ważne. | Wybór ~40 to moje zgadywanie. |
| C. Ulubione i ostatnio użyte | Gwiazdka przy szablonie (ustawienie MG) i pasek „Ostatnio użyte” na górze Kuźni. | Sam dopasowuje się do 3–4 szablonów, których MG naprawdę używa. Zero zgadywania. | Na początku jest pusty i pomaga dopiero po kilku sesjach. |
| D. Gotowe zestawy | Jeden klik nakłada 2–3 szablony, np. „Herszt bandy + Boss” albo „Szaman + Elita”. | Najczęstsze połączenia w jednym ruchu. | Kolejna rzecz do utrzymania. Zestawów może być za dużo. |
| E. Pasek „Wzmocnij” | Na górze Kuźni rząd: Elita / Boss / Legenda / Moc magiczna (rozdz. 4). Klik nakłada odpowiedni szablon na zaznaczone żetony. | Główny przypadek (potwór mocniejszy o krok) bez szukania. | Działa tylko dla wzmocnień, nie dla fachu. |

**Rekomendacja: B + C + E, bez cięcia.**
- E obsługuje główny przypadek: potwór ma być mocniejszy.
- C uczy się 3–4 szablonów MG.
- B porządkuje resztę.

Szablonów nic nie usuwa, więc aktorzy z obecnymi szablonami się nie zmienią. Wariant D można dodać później, jeśli w „Ostatnio użytych” będą się powtarzać te same pary.

Drobne poprawki przy okazji:
- **Flisak:** dodać jako stopień w grupie „Rzeka i morze”, przed Majtkiem, albo jako fach. Dziś go brak, a był na liście potrzebnych fachów.
- **Opakowania jednej cechy** (Olbrzymi, Szybki, Brutalny, Gruboskóry, Jadowity, Rogaty, 4 zionięcia): zostają, ale poza widokiem „Podstawowe”. Mają sens tylko dlatego, że plakietka MG je pokazuje.

## 3. Proponowany widok „Podstawowe” (~40)

- **Poziom zagrożenia:** Mięso armatnie, Elita, Boss, Legenda, Nemezis.
- **Role do potworów:** Herszt, Wódz, Szaman, Czarownik, Czempion, Berserker, Osiłek, Strzelec, Poganiacz bestii.
- **Ciało i moce:** Silny, Zahartowany, Prastary, Żelaznoskóry, Skrzydlaty, Ziejący ogniem, Pożeracz czarów.
- **Słabości:** Ranny, Tchórz, Wygłodzony (osłabianie).
- **Fach:** pierwszy i drugi stopień każdego z 12 archetypów, np. Strażnik miejski, Bandyta, Cyrulik, Handlarz, Majtek/Flisak, Myśliwy.
- **Moc magiczna:** trzy nowe szablony z rozdziału 4.

Lista jest do poprawienia: najlepiej, żeby trafiły do niej te 3–4 szablony, których MG już używa.

## 4. Wzmocnienia magów bez nowych wiatrów

**Dziś** każda rola magiczna coś dokłada:
- Szaman: Splatanie (Ghur) i czary drobne;
- Czarownik: wybór tradycji i Magię Tajemną;
- Nekromanta: Shyish i czary;
- Mroczny kapłan i Akolita: Dhar.

Nałożone na goblińskiego szamana czy czarownika z Kolegium dają mu **drugi wiatr**, którego nie powinien mieć.

**Zasada nowej grupy „Moc magiczna”:** żadnego nowego Splatania, tradycji, Magii Tajemnej ani czarów. Wzmacnia się tylko to, co postać już ma.

| Szablon | Poziom | Cechy | Umiejętności (tylko posiadane) | Talenty i cechy stworzeń |
|---|---|---|---|---|
| Wprawny czarownik | II | Int +5, SW +10 | każde posiadane Splatanie +10, Język (Magiczny) +10 | Zmysł Magii 1 |
| Potężny czarownik | III | Int +10, SW +15 | Splatanie +20, Język (Magiczny) +20 | Zmysł Magii 2, Precyzyjne Inkantowanie |
| Arcymag | IV | Int +15, SW +25 | Splatanie +30, Język (Magiczny) +30 | Zmysł Magii 3, Precyzyjne Inkantowanie, Mag Bitewny, Magiczny |

- **Działa na każdym, kto czaruje.** Bohaterów i NPC rozpoznaje po posiadanej umiejętności Splatanie (dowolny wiatr, Dhar, Waaagh!). Potwory z bestiariusza mają cechę Rzucanie Czarów (Tradycja) oraz Splatanie i Język (Magiczny). Szablon podnosi te umiejętności, które aktor ma, a nowych nie dodaje.
- **Bez magii nic nie robi.** Gdy aktor nie ma Splatania, Kuźnia ostrzega, a szablon się nie nakłada (jak dziś przy braku tradycji).
- **Łączenie:** grupa ma własną warstwę, więc w trybie „Warstwy” sumuje się z Bossem czy Legendą. Dwa szablony Mocy magicznej biorą najwyższą wartość.
- **Zdejmowanie:** jak dziś. Rozwinięcia wracają do bazy aktora, a talenty, których potrzebuje inny szablon, zostają.

**Do decyzji:**
1. Czy Arcymag ma dodawać **czary z własnej tradycji** aktora (np. +2 losowe z tej samej tradycji z aktywnych kompendiów)? To nie jest nowy wiatr, ale zmienia repertuar.
2. Czy zrobić odpowiednik dla kapłanów („Moc wiary”): Modlitwa +10/+20/+30, SW i Ogd, talent Święte Wizje, bez nowego bóstwa?

**Technicznie:** nowe pole szablonu `boost`, np. `[{ skill: "Channelling", adv: 20 }, { skill: "Language (Magick)", adv: 20 }]`.
- Przy nakładaniu pole zamienia się na posiadane umiejętności aktora (wszystkie specjalizacje Splatania, nazwy EN i PL).
- Dalej idzie istniejącą ścieżką łączenia (`pendingSkills`, stan `stack`), więc warstwy, zdejmowanie i projekcja w Kuźni działają bez nowej logiki.

## 5. Wdrożenie (2026-11-28)

Zrobione według rekomendacji, sprawdzone testami jednostkowymi (77):
- **Pasek „Wzmocnij”:** Elita, Boss, Legenda, Wprawny mag, Potężny mag, Arcymag (`QUICK_TEMPLATES` w `content/core.mjs`).
- **Ulubione i ostatnio użyte:** ustawienia klienta `favorites` i `recent`, osobne dla każdego MG.
- **Widok „Podstawowe”:** 52 szablony (`CORE_TEMPLATES`); wyszukiwanie przeszukuje wszystkie. Literówka w kluczu przerywa budowanie paczki.
- **Moc magiczna:** grupa `magic-power` w warstwie `magic`. Pole `boost` zamienia się przy nakładaniu na posiadane umiejętności aktora (`boostedSkills` w `apply.mjs`), a `requires: "magic"` blokuje nałożenie na aktora bez magii.
- **Flisak:** nowy fach w grupie „Fach” (`trades/boatman`), a nie stopień w grupie „Rzeka i morze”, bo nowy pierwszy stopień zmieniłby wartości wszystkich wyższych.

Bez zmian: Arcymag nie dodaje czarów, a „Moc wiary” dla kapłanów nie powstała. Obie rzeczy czekają na decyzję.
