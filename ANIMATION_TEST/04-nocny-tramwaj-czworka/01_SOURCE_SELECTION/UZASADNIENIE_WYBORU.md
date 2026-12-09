# Uzasadnienie wyboru plansz źródłowych — Test 04: „Nocny tramwaj „Czwórka”” (odc. 1, sc. 01)

**Klaster:** `LOC-04` — Nocny tramwaj „4” / Miodowa / wnętrze wagonu / kabina Wandy / stalowa kładka nad Wisłą / przystanek widmo na Woli.  
**Zakres czasowy:** 28,000 s (672 klatki @ 24 fps), 8 ujęć z 8 różnych masterów `1600×672`.  
**Polityka:** autonomiczny wybór ujęć; **0 nowych ilustracji AI**, **0 modyfikacji oryginałów** w `assets/**`; wszystkie kopie w `05_RENDER/used_masters/` mają sumy SHA-256 identyczne ze źródłami (`selected_shots.json`).

---

## 1. Dlaczego ten klaster i ten łuk fabularny

Użytkownik wskazał **materiał z pierwszych scen (odc. 1)** jako obszar o największym pokryciu graficznym. Po scaleniu paczek Aktu I (#5–#7) scena `ep01-sc01-tram-chase` ma **5 dedykowanych plansz `a01-e01-s01-01..05`** plus planszę `act1-ep01-tram-interior.png`. Wraz z klatkami kluczowymi i scenami galerii daje to kompletny ciąg przyczynowo-skutkowy zgodny z `SCENARIUSZ.md` (odc. 1, sc. 01):

> **deszczowy przystanek na Miodowej → wsiadanie piątki → świecąca mapa przy stoliku → dwa szarpnięcia „dekoracyjną” linką → trzy identyczne zakręty mierzone stoperem → kabina motorniczej Wandy → przejazd stalową kładką nad Wisłą → minięcie przystanku-widma bez hamowania.**

Taki dobór spełnia jednocześnie trzy cele testu:
1. **Wieloperspektywiczność jednej lokacji:** zewnętrze (Miodowa, drzwi wagonu, most, Wola) i wnętrze (stolik z mapą, przestrzeń przy drążkach z dwóch kątów, kabina motorniczej) tworzą jeden spójny świat pokazany z 8 kątów, zamiast zestawu przypadkowych ilustracji.
2. **Czytelne punkty synchronizacji obraz–dźwięk–ruch:** dzwonek odjazdu (cięcie f86), syk drzwi, klik magnetofonu Niny, dwa szarpnięcia linką Kuby, trzy identyczne zakręty Mili i Antka, ząbek nastawnika Wandy, rezonans mostu oraz rozbłysk wiaty-widma przy minięciu.
3. **Bezpieczeństwo deformacji:** wszystkie plansze mają dokładnie `1600×672` i jeden styl malowania; ruch postaci ograniczono do paralaksy celów i jednego sztywnego puppetu ramienia wokół anatomicznego pivota barku.

## 2. Audyt 15 plików klastra i wykluczenia

Skrypt `04_WORKING_FILES/build_tram_audit.py` przebadał **751 plików mediów** w repozytorium (**221 masterów** PNG/JPG referencyjnych, w tym **+43** względem Testu 01) oraz wszystkie **15 plików** klastra tramwajowego (14 plansz `1600×672` + 1 planszę pojazdu `1408×768`). Wyniki w [`tram_cluster_audit.json`](tram_cluster_audit.json) i na planszach kontaktowych `02_CONTACT_SHEETS/`:

- **Dokładny duplikat SHA-256:** `assets/media/acts/act-1/act1-e01-s01-05-the-unmapped-bridge.png` jest bajtowo identyczny z `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png` (dHash = 0, SIFT 1352/1352 inlierów, macierz jednostkowa).
- **Świadome wykluczenie Mostu bez mapy (`s01-05`, oba pliki):** ta plansza została już w całości wykorzystana w **Teście 02 — The Unmapped Bridge** (#11/#16, 6,0 s, zamrożona kamera). W Teście 04 nie powielamy jej, a przejazd nad Wisłą budujemy na `scene-01-the-night-tram.png` (S7), który pokazuje cały bok wagonu z piątką w oknach i kratownicę mostu z boku.
- **Brak wspólnej płaszczyzny między kątami wnętrza:** para `a01-e01-s01-02-pulling-the-cord` ↔ `a01-e01-s01-03-counting-the-turns` ma tylko 28 dobrych dopasowań SIFT (82 inliery RANSAC, przesunięcie `tx=-65,65`, `ty=-13,89`) — to dwa różne kąty patrzenia wzdłuż wagonu, nie przesunięcie jednej planszy. Zamiast fałszywego morfingu homograficznego zastosowano **wycieracze światłem latarni** na wspólnej geometrii szyb.
- **Pozostałe wykluczenia:** `scene-33-the-tape-and-the-driver` (odc. 11 — inny moment fabuły; kabinę Wandy w odc. 1 daje `s01-04`), `location-wola-tram-depot-night` i `scene-28-the-inspection-in-the-depot` (zajezdnia bez jadącej „czwórki”, wątek inspekcji z późniejszych odcinków), `vehicle-tram-4-vintage.png` (katalogowe `1408×768`) oraz `reference-tram-1948-livery.png` (referencja malowania, nie kadr filmowy).

## 3. Wybrane 8 plansz — rola i powód wyboru

| Ujęcie | Plansza źródłowa | Rola w 28-sekundowym łuku | Dlaczego właśnie ona |
|---|---|---|---|
| **S1** (0,00–3,58 s) | `assets/img/scenes/scene-16-the-rainy-crossing.png` | Establishing Miodowej: wagon **678** z tablicą **„4”**, wiata z napisem „TRASA ZMIENIONA”, mapa i klucz na bruku | Jedyna plansza otwierająca, która w jednym kadrze zestawia numer wagonu, linię 4, rozkład i rekwizyty zagadki. Trzy płaszczyzny (tram, wiata, klucz/mapa) dają czysty najazd 2.5D. |
| **S2** (3,58–6,75 s) | `.../ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png` | Zosia na stopniu otwartych drzwi, za nią Kuba, Mila, Antek i Nina | Dokładnie realizuje pierwszy beat scenariusza („Zosia wskakuje pierwsza”). Ciepło drzwi motywuje rozpuszczenie do wnętrza S3. |
| **S3** (6,08–9,88 s) | `assets/media/acts/act-1/act1-ep01-tram-interior.png` | Cała piątka wokół świecącej mapy na stoliku; PKiN za szybą i na szkicu Zosi | Najbogatszy plan wnętrza: wszystkie 5 twarzy w pełnym kostiumie, magnetofon Niny, ołówek Zosi i kotwica miejska (PKiN). |
| **S4** (9,25–13,04 s) | `.../ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png` | Zosia wskazuje przez okno, Kuba dwukrotnie szarpie linką — tramwaj nie hamuje | Jedyny kadr z dłonią Kuby na uchwycie linki; pozwala na anatomiczny puppet ramienia wokół barku bez ruszania twarzy. |
| **S5** (12,42–16,29 s) | `.../ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png` | Mila ze stoperem przy drążku i Antek z trzema złotymi łukami na mapie | Wizualny dowód powtarzalności trasy: trzy łuki na mapie odpowiadają trzem powtórzeniom ruchu i muzyki. |
| **S6** (15,67–19,46 s) | `.../ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png` | Wanda przy mosiężnym nastawniku, wycieraczka i złote szyny we mgle | Wprowadza dorosłego kierowcę i mechanikę jazdy; złote szyny przejmują motyw łuków z mapy Antka w T56. |
| **S7** (18,83–22,71 s) | `assets/img/scenes/scene-01-the-night-tram.png` | Przejazd po stalowej kładce nad Wisłą — piątka w oświetlonych oknach, PKiN w tle | Jedyny zewnętrzny plan boczny wagonu w ruchu z wszystkimi pięcioma postaciami w oknach i czytelną skalą mostu oraz rzeki. |
| **S8** (22,08–28,00 s) | `assets/img/keyframes/keyframe-14-the-ghost-stop.png` | Przystanek-widmo ze świetlnych linii, nadjeżdżająca „czwórka” z Wandą w szybie i rozjazd szyn | Domyka zagadkę odc. 1: wagon mija namalowaną w źródle wiatę-widmo bez zatrzymania; latarnia na 1. planie daje mocną paralaksę przy cofnięciu. |

## 4. Jawne ujawnienia ciągłości źródłowej (bez retuszu oryginałów)

Zgodnie z zasadą *„ujawniaj rozbieżności plansz źródłowych zamiast edytować oryginały”*:

1. **S1 — kanoniczne pochodzenie z odc. 4, sc. 16:** `scene-16-the-rainy-crossing.png` jest w `project.json` przypisana do **odc. 4, sceny 16** (`rainy-crossing`). W Teście 04 pełni funkcję **nocnego ujęcia otwierającego Miodowej** przed wejściem do „czwórki” z odc. 1 — ten sam wagon 678, tablica „4”, deszcz i godzina nocna. Nie zmieniano metadanych `project.json` ani samej planszy.
2. **S7 — wariant malowania wagonu (żółto-czerwony vs kremowo-czerwony):** na `scene-01-the-night-tram.png` burta wagonu ma źródłowy wariant **żółto-czerwony** (kremowa góra, szeroki żółty pas burty, czerwony dół), podczas gdy S1, S2, wnętrza S3–S6 i S8 pokazują **kremowo-czerwony** wagon w malowaniu z 1948 r. (zgodnym z `reference-tram-1948-livery.png`). Oryginalnej burty **nie przemalowywano**; różnica jest ujawniona w raporcie, `PROVENANCE.md` i na stronie odtwarzacza.
3. **Obecność postaci w kątach wnętrza:** S3 pokazuje pełną piątkę; S4 kadruje Zosię i Kubę; S5 — Milę i Antka; S6 — samą Wandę. Pozostali bohaterowie są w tych kątach poza kadrem (nie doklejano i nie usuwano żadnych osób).
4. **S8 — wiata-widmo:** świetlny szkic wiaty po lewej stronie kadru jest elementem oryginalnego keyframe’a `14` (nie proceduralną nakładką). W animacji sterujemy wyłącznie jasnością jego istniejących linii w momencie mijania przez tramwaj.
