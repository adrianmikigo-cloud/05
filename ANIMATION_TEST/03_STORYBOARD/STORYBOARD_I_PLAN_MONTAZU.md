# Storyboard i plan montażu / kamery / FX / dźwięku

**Tytuł roboczy:** *WARSAW FIVE — Pokój map (Animation Test 01)*  
**Czas trwania:** **28,000 s** · **672 klatki** @ **24 fps**  
**Kadr wyjściowy:** **1920×1080** (16:9), aktywny obraz **1920×806** (2,381:1, skala 1,2× z masterów 1600×672) z letterboxem po **137 px** u góry i dołu — bez kadrowania i rozciągania ilustracji.  
**Plansza wizualna:** `storyboard_sheet.jpg` (13 klatek wyekstrahowanych bezpośrednio z renderu; pojedyncze pliki w `frames/`).

Wszystkie współrzędne `tx, ty` poniżej podano w układzie mastera **1600×672**. Funkcja kamery `cam_forward(z, tx, ty, p)` rejestruje wszystkie głębie na wspólnym punkcie `(800, 336)` przy `z = 1`: warstwa o głębi `p` skaluje się wokół punktu celowania współczynnikiem `z / p`, a przesuwa `z·(1 - p)/p` — co daje poprawną geometrycznie paralaksę multiplane (bliższe warstwy oddalają się szybciej od centrum). Przez cały czas próbkowanie źródła mieści się wewnątrz `[0..1600] × [0..672]` (sprawdzone programowo dla wszystkich 672 klatek i wszystkich głębi: `x ∈ [13,2; 1574,4]`, `y ∈ [7,2; 669,6]`).

---

## Oś czasu ujęć i przejść

| # | Klatki | Czas | Master źródłowy | Ruch kamery (master 1600×672) | Warstwy i głębia `p` | Animacja środowiska / postaci / światła | Punkt synchronizacji audio |
|---|---|---|---|---|---|---|---|
| **S1** | 0–107 | 0,00–4,50 s | `location-srodmiescie-courtyard-rain.png` | Powolny **push-in** do drzewa: `z 1,048 → 1,110`, `(tx,ty): (800,336) → (812,366)`, `easeInOut` | 1 plansza (`p=1,0`) + maska okien | Dwie warstwy deszczu (daleka mżawka 620 kropel / 980 px·s⁻¹, bliska 240 smug / 1560 px·s⁻¹), fale na kałużach, delikatny flakier ciepłych okien (±2,5%), **fade-in 0–0,75 s** | Szum deszczu od 0 s; niski grzmot **1,20 s** i **4,35 s**; pierwsze nuty pianina D4–F4–A4 i pad Dm(add9) |
| **T1→2** | cięcie na f108 | 4,50 s | S1 → S2 | **Match cut po osi drzewa** (z≈1,11 w S1 → z≈1,048 w S2, ten sam kierunek elewacji) | — | Z pustego podwórka do piątki zgromadzonej wokół wyrwy — cięcie akcji/czasu („ciąg dalszy”) | Pierwsze pukanie spod ziemi dokładnie na cięciu: **4,50 s** |
| **S2** | 108–215 | 4,50–9,00 s | `scene-04-under-the-courtyard.png` | **Push + lekki pan w prawo**: `z 1,048 → 1,098`, `(786,336) → (814,350)` | Tło z piątką `p=0,82`; odseparowana płyta bruku i wyrwy `p=1,0` | Paralaksa wyrwy wobec grupy; ciepły puls w wyrwie sterowany obwiednią pukań (`0,04 + 0,15·knock_pulse`); wiązka latarki Kuby `(588,395)→(705,425)` z mikro-migotaniem; 38 unoszących się drobin w wyrwie; deszcz i fale | Kod **3–2–4**: `4,50 / 5,00 / 5,50` · `6,50 / 7,00` · `7,75 / 8,00 / 8,25 / 8,50` s (sidechain duck muzyki 22%) |
| **T2→3** | cięcie na f216 | 9,00 s | S2 → S3 | Cięcie na **kontrkąt z dołu** na otwarty właz | — | Zmiana skali i kątu napędza zejście w dół | Początek dudnienia / zsuwania pokrywy włazu (**9,0–13,6 s**) |
| **S3** | 216–299 (rozpuszczenie do 317) | 9,00–13,21 s | `act2-ep06-courtyard-stairs.png` | Przyspieszający **push w otwór włazu**: `z 1,050 → 1,210`, `(800,338) → (706,382)`, krzywa `u²(2-u)` | Tło z dziećmi `p=0,72`; pokrywa włazu `p=1,0`; Mila na 1. planie `p=1,0` + oddech `±0,8 px` | Proceduralny słup pary/kurzu z otworu (sprite’y miękkiego szumu między tłem a pierwszym planem); wiązka latarki Antka `(940,416)`; narastający złoty żar w otworze od 12,45 s; 44 drobiny | Narastający **whoosh** zjazdu w dół, szczyt **12,90 s** |
| **T3→4** | 300–317 (18 kl.) | 12,50–13,21 s | S3 → S4 | **Golden-bloom light dissolve**: złoty rozbłysk w centrum (siła do 0,30) spina światło w włazie ze światłem kraty w suficie | oba ujęcia liczone równolegle | Rozpuszczenie w świetle ukrywa zmianę lokacji z deszczu na suchą komnatę | Szczyt whoosha **12,9 s** → wygaszenie deszczu do **15,4 s**, wejście tonu komnaty od **13,0 s** |
| **S4** | 318–431 (ujęcie z overlap od 300) | 13,25–18,00 s | `act2-ep07-map-room-wide.png` | **Crane / pull-back reveal**: od kraty w dół i na zewnątrz: `z 1,215 → 1,046`, `(800,282) → (800,336)`, `easeOut` `1-(1-u)^2,2` | Oryginalna plansza `p=0,92`; lewa i prawa ściana z mapami `p=1,0` | Paralaksa sklepienia i bocznych ścian obwieszonych mapami; oddech snopów światła z kraty (±2 px dryfu); tęczowy połysk wielkiej mapy na podłodze; turkusowe drzwi w głębi; 110 pyłków w snopie światła | Pojedyncze krople w komnacie od **13 s**; motyw pianina przechodzi przez Gm/D → Bbmaj7; narastanie muzyki po 12,5 s |
| **T4→5** | cięcie na f432 | 18,00 s | S4 → S5 | **Cięcie po osi 180°** na front piątki w tym samym pokoju | — | Z sylwetek z tyłu na twarze przy ścianach map | **Klik PLAY kasety 17,65 s** tuż przed cięciem; szum taśmy od **17,72 s** |
| **S5** | 432–521 (rozpuszczenie do 539) | 18,00–22,50 s | `scene-06-the-map-room.png` | Ciągła krzywa kamery S5→S6: `z 1,048 → ~1,075`, lekki dryf ku Zosi `(800,336) → (762,350)` | Tło A (wyrównane SIFT do B) `p=0,72`; Mila `0,78`; Zosia `0,80`; Nina `0,82`; Kuba `0,88` + latarnia `0,88` (obrót wokół uchwytu `(508,190)`); Antek `1,0` | **Sztywny 2D puppet latarni**: wahadło `±2,0°`, okres 2,6 s, wygaszanie `e^(-0,12t)`; mikro-oddechy wszystkich 5 postaci (`0,5–1,0 px`, różne fazy); światło latarni Kuby i Niny oraz punkt latarki Antka; 70 pyłków | Ciepłe światło praktyczne pulsuje subtelnie; szum kasety pod spodem |
| **T5→6** | 522–539 (18 kl.) | 21,75–22,50 s | S5 → S6 | **Locked-plate magical light-flood dissolve** na wspólnej planszy (SIFT, 74/74 inliery) — kamera płynnie kontynuuje ruch bez skoku | A i B na identycznej macierzy kamery | Snop z kraty + złote rozświetlenie centrum „przełączają” badanie ścian (A) w skupienie nad rozłożoną mapą (B); ściany pokryte mapami zostają na miejscu | Akord kulminacyjny i subtelny świetlisty shimmer na **21,75–22,50 s** |
| **S6** | 540–635 (z overlap od 522) | 22,50–26,50 s | `act2-group-map-room.png` | Kontynuacja **push-in** do twarzy i mapy: `z → 1,124`, `(tx,ty) → (794,370)` do f636 | Tło B `p=0,72`; Mila `0,78`; Nina `0,80`; Kuba `0,86`; Zosia `0,92`; rozłożona mapa `0,96`; Antek `1,0` | Snopy światła za postaciami; oddechy postaci; ciepły under-glow mapy na dłonie/twarze; **wędrujący błysk wzdłuż linii Wisły na mapie** (`23,30–26,30 s`, ślad 28 gaussowskich próbek); 95 pyłków | Finałowa fraza F#4/D4; **STOP kasety 26,40 s** i koniec szumu taśmy |
| **Outro** | 636–671 | 26,50–28,00 s | S6 → karta końcowa | Hold kamery od f636 | typografia DejaVu Sans | Fade-out obrazu f636–658 (26,50–27,42 s); karta **WARSAW FIVE / ODCINEK 6–7 · POKÓJ MAP** z rozstrzeloną typografią (fade f644–660, hold do końca) | Wybrzmienie ogona muzyki do **28,00 s** bez ucięcia |

---

## Wymagania zlecenia a zrealizowany montaż

- [x] **Ujęcie otwierające lokację (establishing shot):** S1 (0–4,5 s) — puste podwórko w deszczu.
- [x] **Przejście do kolejnego ujęcia:** T1→2 match cut po drzewie (4,5 s) + T2→3 kontrkąt włazu (9,0 s).
- [x] **Push-in / pan:** S1, S2, S3, S5→S6 (ciągła krzywa kamery przez rozpuszczenie).
- [x] **Inna perspektywa tej samej lokacji:** S3 (niski kąt na właz), S4 (Pokój map od strony komnaty, sylwetki z tyłu), S5/S6 (front piątki).
- [x] **Ujęcie z postaciami:** S2, S3, S4, S5, S6 — w tym pełne plany grupowe z zachowanymi pozami i twarzami.
- [x] **Co najmniej jedno ciekawe przejście montażowe:** T3→4 złoty rozbłysk światła (właz ↔ krata) oraz T5→6 rozpuszczenie na wspólnej, wyrównanej SIFT planszy z zablokowaną osią kamery.
- [x] **Finał jak wycinek serialu animowanego:** kulminacja na mapie Wisły, wyjście do czerni i karta tytułowa odcinka — ciągła sekwencja przyczynowo-skutkowa, nie pokaz slajdów.
