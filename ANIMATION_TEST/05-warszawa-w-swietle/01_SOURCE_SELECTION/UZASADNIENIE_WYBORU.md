# Uzasadnienie wyboru plansz — Test 05: „Warszawa w świetle” (pokaz zoomów i przejść)

**Tryb pracy (na życzenie użytkownika):** *„podobny film, ale same efekty zoom i przejścia; wybierz ciekawe zdjęcia, żeby był dobry efekt wizualny — fabuła nieważna”*.  
**Zakres:** 28,000 s (672 klatki @ 24 fps), **10 plansz `1600×672`**, **9 przejść po 16 klatek** w tempie muzycznym **90 BPM**.  
**Technika:** wyłącznie pełnoklatkowe ruchy kamery (najazd / cofnięcie / dryf po krzywej `smootherstep`) oraz przejścia geometryczno-świetlne. Bez puppetów, bez wycinania postaci, bez cząsteczek i bez retuszu malowania.

---

## 1. Kryteria doboru czysto wizualnego

Skoro sekwencja nie musi opowiadać jednej sceny, każdą planszę oceniano pod kątem **czterech właściwości plastycznych**:

1. **Siła kompozycji i linii prowadzących wzrok:** wyraźny punkt zbiegu (metro, ruchome schody), diagonale schodów i poręczy („Patelnia”), centralny detal skali (tarcza zegara PKiN), świecące prostokąty (neon, okno piekarni) albo czytelna linia horyzontu (Wisła, dachy).
2. **Kontrast barwny i świetlny:** zestawienie chłodnych turkusów/błękitów z bursztynem, magenta↔cyjan neenu oraz przejście od nocy do złoto-brzoskwiniowego świtu.
3. **Różnorodność skali i przestrzeni:** podziemie → poziom ulicy → powietrzny detal wieży → kameralne podwórko → witryna → dachy nad miastem → szeroka rzeka → otwarte niebo zachodu i świtu.
4. **Świeżość materiału:** **żadna z 10 plansz nie była używana w Testach 01–04** (sprawdzone skryptem `build_showcase_audit.py` względem 23 zaindeksowanych masterów wcześniejszych testów; `overlap_with_tests_01_04 = []`).

## 2. Audyt puli

Na starcie Testu 05 w repozytorium było **843 pliki mediów** (`assets/**`), w tym **292 mastery** PNG/JPG (poza pochodnymi WebP w `thumbs/` i `img-webp/`). Na dwóch planszach kontaktowych (`02_CONTACT_SHEETS/`) oceniono **40 kandydatów** z `keyframes`, `locations`, `scenes` i auto-mediów aktów; wybrano **10** wszystkich w jednolitym formacie `1600×672` (aktywny obraz `1920×806` po skali `1,2×`).

## 3. Łuk wizualny 10 ujęć i dlaczego stoją w tej kolejności

| Ujęcie | Plansza | Właściwość wizualna | Ruch kamery i spójnik z sąsiadem |
|---|---|---|---|
| **S1** (0,00–3,38 s) | `keyframe-21-metro-last-train-gone.png` | Chłodny turkus kafli, czerwone światła w tunelu, neonowy zegar `00:47`, mocny zbieg perspektywy | Najazd `z=1,045→1,155` wzdłuż osi peronu → **T12 zoom-through** wpada w oś schodów S2 |
| **S2** (2,67–6,04 s) | `keyframe-06-the-escalator.png` | Podręcznikowa symetria jednopunktowa, złota taśma światła na `x=800`, świecące mapy w ramach | Kontynuacja najazdu `z=1,085→1,185` → **T23 luma-wipe** z jasnej taśmy sufitu w niebo S3 |
| **S3** (5,33–8,71 s) | `keyframe-24-steps-into-the-patelnia.png` | Wyjście z podziemia na powietrze: diagonale schodów, czerwone „M”, PKiN i złota smuga światła | Diagonalny najazd w prawo i w górę ku PKiN → **T34 match-zoom** na tarczę zegara S4 |
| **S4** (8,00–11,38 s) | `keyframe-04-the-clock-face.png` | Spektakularne zbliżenie bursztynowej wieży PKiN nad morzem świateł miasta | Zmiana kierunku: cofnięcie `z=1,170→1,075` odsłania panoramę → **T45 whip-pan L→R** |
| **S5** (10,67–14,04 s) | `location-neon-courtyard-praga.png` | Najmocniejszy zastrzyk koloru: magenta + cyjan neenu na mokrym bruku po bursztynie PKiN | Najazd w głąb alejki `z=1,055→1,170` → **T56 counter-zoom** wprost w okno piekarni S6 |
| **S6** (13,33–16,71 s) | `keyframe-12-the-midnight-bakery.png` | Ciepłe bursztynowe okno z dwiema postaciami w turkusowej ulicy; para i rząd latarni w głębi | Cofnięcie od okna `z=1,155→1,050` → **T67 zasłona chłodnej mgły** od dołu kadru |
| **S7** (16,00–19,38 s) | `keyframe-07-the-first-snow.png` | Zimowy błękit dachów i gwiaździste niebo kontra złota mapa na stole w prawym dolnym rogu | Cofnięcie `z=1,125→1,045` → **T78 match-dissolve** mapy na stole z planem ulic pod wodą S8 |
| **S8** (18,67–22,04 s) | `keyframe-11-the-fog-on-the-vistula.png` | Pastelowa mgła, sylwetka stadionu za rzeką i złote ulice pod wodą w tym samym rogu co mapa S7 | Powolny najazd nad wodę `z=1,045→1,130` → **T89 match na horyzoncie** do zachodu S9 |
| **S9** (21,33–24,71 s) | `keyframe-09-the-antenna-forest.png` | Graficzne czarne sylwetki anten i stado ptaków na ognistym pomarańczowo-turkusowym niebie | Najazd w zachodzące niebo `z=1,045→1,140` → **T910 zoom handoff** zachód→wschód |
| **S10** (24,00–28,00 s) | `act3-ep12-rooftop-dawn.png` | Najcieplejsza, najbardziej otwarta panoramka: brzoskwiniowo-złoty świt, PKiN i czwórka na murku | Majestatyczne cofnięcie `z=1,135→1,045` do pełnego kadru → wygaszenie i karta końcowa |

## 4. Dlaczego odrzucono pozostałych mocnych kandydatów

- **`keyframe-19-the-winter-peacock`** (Łazienki) — bardzo mocny obraz zimowy, ale S7 daje dodatkowo **parę geometryczno-tematyczną z S8** (świecąca mapa w prawym dolnym rogu → złote ulice pod wodą), co czyni przejście T78 dużo ciekawszym niż zwykłe rozpuszczenie.
- **`keyframe-08-the-kiosk-at-midnight`** — świetne ciepłe światło, lecz po oknie piekarni (S6) powtarzałby ten sam motyw witryny; piekarnia ma lepszą głębię ulicy dla cofnięcia.
- **`keyframe-02-the-erased-street`** — wypalona biel z prawej strony jest plastycznie ciekawa, ale łamie ciągłość ekspozycji w całym 28-sekundowym łuku; lepsza na osobny, krótki eksperyment „błysk/biel”.
- **`keyframe-20-the-catwalk-above-the-city`** — spektakularne reflektory, ale wprowadza trzeci kierunek światła w segmencie nieba; zestaw S8 → S9 → S10 ma czystszą progresję mgła → zachód → świt.
- **`location-national-stadium-night` / `scene-07` / `keyframe-14` / `scene-01`** — plansze już użyte w Testach 03–04; wykluczone dla pełnej świeżości pokazu.

## 5. Ujawnienia źródłowe (celowy brak ciągłości fabularnej i kostiumowej)

Ponieważ użytkownik wyraźnie postawił efekt wizualny ponad fabułę:
- plansze pochodzą z różnych odcinków, pór dnia i pogody (noc, przedświt, śnieg, mgła, zachód, świt);
- zestaw postaci i stroje różnią się między kadrami zgodnie z oryginałami (np. w S1 postacie w strojach miejskich; w S7 przy mapie siedzi także postać dorosła w zimowym okryciu, a dzieci mają kurtki i czapki; w S10 na murku siedzi czwórka widziana z tyłu);
- żadnych z tych różnic **nie maskowano i nie retuszowano** — rolą spójnika jest wyłącznie choreografia kamery, koloru i światła.
