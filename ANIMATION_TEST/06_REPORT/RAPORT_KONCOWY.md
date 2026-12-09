# RAPORT KOŃCOWY — Test autonomicznej animacji 2D „WARSAW FIVE”

**Tytuł realizacji:** *WARSAW FIVE — Pokój map (Animation Test 01)*  
**Data wykonania:** 2026-12-06 (UTC)  
**Status:** **UKOŃCZONY I ZWERYFIKOWANY** — wyrenderowano 28,00 s filmu (672 klatki @ 24 fps, 1920×1080, H.264 + AAC) wyłącznie z 6 istniejących plansz projektu; plik końcowy został w całości zdekodowany i sprawdzony klatka po klatce.  
**Główny plik wynikowy:** `ANIMATION_TEST/05_RENDER/warsaw_five_pokoj_map_1080p24.mp4`  
**Publikacja online (GitHub Pages):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/ · bezpośredni MP4: https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05_RENDER/warsaw_five_pokoj_map_1080p24.mp4

---

## 1. Skills / narzędzia faktycznie użyte i przetestowane (gotowe vs. blokady)

Zamiast zakładać dostępność narzędzi, przeprowadziłem rzeczywisty audyt środowiska wraz z testami wykonawczymi (kodowanie próbne MP4, separacja maski, render 13 klatek QA, syntezę i pomiar EBU R128 audio, pełny render 672 klatek i dekodowanie).

### A. Narzędzia GOTOWE — przetestowane i użyte w produkcji

| Narzędzie / biblioteka | Wersja / źródło | Test wykonawczy | Rola w produkcji |
|---|---|---|---|
| **Python 3.11 + `.venv`** | systemowy Python 3.11, izolowane środowisko `.venv/` (wykluczone w `.git/info/exclude`) | systemowy `pip3 install --user` zablokowany przez PEP 668 (`externally-managed-environment`) → utworzono `.venv` i instalacja z `pypi.org` / `files.pythonhosted.org` zadziałała | Silnik całego pipeline’u: audyt, warstwy, audio, kompozycja klatek |
| **OpenCV (`opencv-python-headless`)** | z `.venv`, z modułami **SIFT**, RANSAC, GrabCut, `inpaint` (Telea), `warpAffine` | test SIFT na parze Pokoju map: 74/74 inliery; test próbnej separacji i rekonstrukcji tła | Wyrównanie bliźniaczych plansz S5/S6, maski postaci i ścian, czyszczenie tła pod paralaksę, afiniczne ruchy kamery i celsów, dekodowanie weryfikacyjne MP4 |
| **NumPy + SciPy** | z `.venv` | synteza 28 s audio w ~4,9 s + filtry/okna | Proceduralna synteza muzyki i foleyu (48 kHz / 24-bit), mapy radialne, szum pary, krzywe ruchu, ziarno |
| **Pillow (PIL)** | z `.venv` | 9 plansz kontaktowych + 13 klatek storyboardu + karta końcowa | Contact sheets, plansza storyboardu, typografia karty końcowej |
| **FFmpeg 9.0.2 (statyczny binarny z `imageio-ffmpeg`)** | `libx264`, `aac`, `pcm_s24le`, filtr `ebur128` | próbny plik `/tmp/anim_probe/probe.mp4` 1080p24 zdekodowany w OpenCV (24 kl.); docelowy film zdekodowany w całości bez błędów | Enkodowanie H.264 High CRF 16 yuv420p BT.709, mux WAV → AAC 256 kb/s, `+faststart`, pomiar głośności EBU R128, wariant `_silent.mp4` |
| **ImageMagick 6.9.11** | systemowy (`convert`/`identify`; delegaty png, jpeg, webp, tiff, heic, freetype) | sprawdzono delegaty | Narzędzie pomocnicze do inspekcji formatów (główna obróbka wykonana w OpenCV/Pillow dla pełnej powtarzalności w Pythonie) |
| **DejaVu Sans** (`/usr/share/fonts/truetype/dejavu/`) | systemowe TTF | render próbny napisu z polskimi znakami (`Ó`, `–`, `·`) | Wyłącznie karta końcowa i opisy plansz kontaktowych / storyboardu |
| **`git` / `gh`** | skonfigurowane w sandboxie | `git status`, `git diff -- assets/` (pusty diff — oryginały nienaruszone) | Kontrola integralności źródeł i śledzenia zmian |

### B. Narzędzia NIEDOSTĘPNE — z dokładną przyczyną i rodzajem blokady

| Potrzebna funkcja / narzędzie | Stan w tym środowisku | Rodzaj blokady | Wpływ i obejście |
|---|---|---|---|
| **AI Image-to-Video / generatory wideo (Runway, Kling, Veo, Luma, Pika itp.)** | **Brak jakiegokolwiek narzędzia I2V w dostępnym toolsecie agenta**; brak kluczy API i brak dostępu sieciowego do zewnętrznych usług AI (whitelist wychodzącego ruchu: tylko GitHub, npm, PyPI). Włączone konektory w tej sesji (`gmail`, `google_calendar`, `vercel`) nie oferują generowania obrazu ani wideo. | **Usługa / konto / API / sieć** (brak narzędzia i brak płatnego konta API) | AI I2V nie zostało użyte. Zgodnie z wytyczną „lepsza dobra kamera i montaż niż zniszczony rysunek” zastosowano deterministyczną animację 2D/2.5D z istniejących warstw — bez deformacji twarzy i strojów. |
| **Generatory obrazów / inpainting AI** | Brak narzędzia generatywnego w toolsecie; zlecenie dodatkowo zabrania tworzenia nowych ilustracji | **Zasada artystyczna zlecenia + brak API** | Separacja i czyszczenie tła wykonane klasycznie (GrabCut + pożyczanie tekstur z bliźniaczej planszy + OpenCV Telea). |
| **GPU / akceleracja CUDA** | Brak GPU; środowisko ma **2 vCPU i 3,8 GiB RAM** | **Sprzęt (hardware)** | Pełny render 672 klatek 1080p (z ciężkim H.264 `preset slow`) zajął **189,5 s** na CPU — w pełni wykonalny lokalnie. |
| **Systemowy `ffmpeg` / `ffprobe`** | Brak w `PATH` | **Instalacja systemowa** | Obejście bez `sudo`: statyczny FFmpeg z pakietu PyPI `imageio-ffmpeg`. |
| **Blender / After Effects / GIMP / Inkscape / Krita / Natron / SoX / vips / exiftool** | Brak binariów w systemie | **Instalacja systemowa / GUI** | Niepotrzebne: równoważne operacje 2D, maskowanie, kompozycję i miks wykonano w OpenCV/NumPy/SciPy/Pillow. |
| **TTS / lektor (`espeak`, `festival`, `flite`, ElevenLabs itp.)** | Brak lokalnych silników TTS i brak API głosowych | **Instalacja + brak usługi/konta** | Świadomie bez dialogów lektorskich — sekwencja zbudowana jak wycinek z muzyką i foleyem (bez sztucznego głosu). |
| **`fc-list` / fonty projektu** | Brak `fc-list`; w `/usr/share/fonts` jedyna rodzina to DejaVu | **Instalacja systemowa (pakiet fontconfig)** | Użyto bezpośrednich ścieżek `.ttf` DejaVu dla karty końcowej. |

**Wniosek z audytu narzędzi:** optymalny i jedyny w pełni wykonalny bez zewnętrznych kont pipeline to **lokalny, skryptowy compositor 2D/2.5D w Pythonie (OpenCV + NumPy + SciPy + Pillow) z enkodowaniem przez statyczny FFmpeg**. Jest w 100% powtarzalny, nie wymaga płatnych API i nie narusza oryginalnej kreski projektu.

---

## 2. Dostępne możliwości animacyjne w tym środowisku (co realnie działa)

1. **Wirtualna kamera 2D/multiplane z poprawną perspektywiczną paralaksą:**
   - push-in / pull-out (zoom z płynnym easingiem `easeInOut`, `easeOut`, przyspieszeniem `u²(2-u)`),
   - pan i tilt (`tx, ty`) sprzężone ze zoomem,
   - **crane / reveal** pionowy (S4: od kraty w suficie do pełnej szerokości komnaty),
   - niezależne głębie warstw `p` — każda warstwa rejestruje się w punkcie `(800,336)` przy `z=1`, a przy ruchu kamery przesuwa się proporcjonalnie do głębi.
2. **Separacja plansz na warstwy (cel/e) z kanałem alfa:**
   - ręcznie nakreślone poligony okluzji + głębokie rdzenie GrabCut, domykanie masek i wypełnianie dziur,
   - czyszczenie tła pod warstwami (dopasowanie lokalnego koloru, pożyczanie pikseli z wyrównanej bliźniaczej planszy, inpainting Telea, ziarno z czystego fragmentu planszy),
   - szybki compositing na ROI (tight alpha bbox + padding 72 px) z błędem względem pełnoklatkowego warp `0,004/255`.
3. **Subtelny ruch postaci bez zmiany rysunku („pose-safe”):**
   - sztywny **2D puppet** obracany wokół anatomicznego pivota (latarnia Kuby w uchwycie dłoni `(508,190)`: wahadło `±2°`, tłumione),
   - mikro-oddechy postaci (pionowe `0,5–1,0 px` w różnych fazach i częstotliwościach),
   - **zmiana sytuacji aktorskiej przez wyrównaną parę plansz** (S5 → S6) zamiast generatywnego wypaczania sylwetek.
4. **Animacja środowiska i światła praktycznego:**
   - dwuwarstwowy, kafelkowany deszcz z owijaniem w pionie (bez szwów pętli),
   - rozchodzące się fale na kałużach,
   - drobiny pyłu w snopach światła (z bankiem miękkich sprite’ów, paralaksą i pulsowaniem w rytm pukań),
   - słup pary/kurzu z proceduralnego szumu wielokrotnej skali,
   - stożki latarek, migotanie okien i latarni, oddech snopów z kraty, połysk iryzującej mapy na podłodze, wędrujący błysk wzdłuż Wisły na rozłożonej mapie.
5. **Montaż i przejścia wieloklatkowe:**
   - twarde cięcia (match cut po osi drzewa, cięcie kontrkątu na właz, cięcie 180° na front grupy),
   - **rozpuszczenie w złotym rozbłysku światła** (właz → krata sufitowa),
   - **light-flood dissolve na wspólnej planszy** (SIFT-locked S5 → S6) z ciągłą, nieskończenie gładką krzywą kamery przechodzącą przez przejście,
   - fade-in / fade-out i karta końcowa odcinka.
6. **Postprodukcja i finishing:** winieta 14%, subtelny dither/ziarno filmowe chroniące przed bandingiem gradientów w yuv420p, kodowanie H.264 High, miks i mastering audio do standardu streamingowego.
7. **Czego ten pipeline celowo NIE robi:** pełnej animacji lip-sync, przekładania kończyn w nowe pozy ani chodu cyklicznego z pojedynczej spłaszczonej ilustracji — wymagałoby to albo ręcznego rysowania nowych klatek, albo AI I2V (niedostępne i ryzykowne dla spójności postaci).

---

## 3. Ile grafik przeanalizowano i co wykryto

Przeanalizowano **wszystkie pliki graficzne w repozytorium: 662 pliki**:

| Kategoria | Liczba | Uwagi |
|---|---:|---|
| **Obrazy MASTER (unikalne ilustracje pełnej jakości)** | **178** | `assets/img/` = **161** PNG + `assets/media/acts/act-1..3/` = **17** PNG |
| Pochodne WebP (`img-webp` + `thumbs`) | **483** | Kompresowane wersje webowe tych samych plansz (161 + 322) |
| Wektor interfejsu | **1** | `favicon.svg` |
| Pliki wideo / audio w repo przed testem | **0** | Brak gotowych animacji i ścieżek dźwiękowych |

**Rozkład 178 masterów wg typu:**
- **37** kadrów scen (`assets/img/scenes/`),
- **20** plansz lokacji (`assets/img/locations/`),
- **17** kadrów aktów 1–3 (`assets/media/acts/`),
- **10** klatek kluczowych (`assets/img/keyframes/`),
- **3** tła, **9** plansz rekwizytów/pojazdów/okładki/plakatu/konceptów — łącznie **96 panoramicznych plansz 1600×672** pogrupowanych w **10 klastrów lokalizacyjnych** (`location_clusters.json`),
- **61** grafik postaci (portrety, turnaroundy, pozy, arkusze ekspresji, postaci drugoplanowe),
- **10** wariantów stylów (`styles/`, w tym fotorealistyczne/3D — wykluczone z użycia),
- **5** pozostałych (behind-the-scenes, referencje dronowe).

**Rozdzielczości masterów (żaden nie ma kanału alfa — wszystkie spłaszczone RGB):**
- `1600×672` (2,381:1): **96** plików — główny format produkcyjny wideo/kinowy projektu,
- `1408×768`: **28** · `1376×768`: **22** · `768×1376` (pionowe portrety/postacie): **20** · `1264×842`: **9** · `848×1264`: **1** · `1780×1186`: **1** · `1920×803`: **1**.

**Duplikaty i podobieństwa:**
- **Dokładne duplikaty (SHA-256): 0.**
- **Bliskie pary (256-bit dHash, dystans ≤ 24): 10 par** — 9 z nich to celowe warianty stylu tego samego kadru referencyjnego `drone-srodmiescie.png` (`style-03/06/07/10`), a 1 to fałszywy traf podobnego układu siatki na arkuszach turnaround (`antek` ↔ `nina`). **Klatki aktów nie są duplikatami scen** — to odrębne rendery / kąty (dHash do najbliższych scen zwykle ~100/256).
- **Wspólna plansza (shared plate):** wyczerpujący skan HSV + SIFT wszystkich 96 plansz 1600×672 wykazał **dokładnie 1 parę** o zgodnej geometrii tła: `scene-06-the-map-room.png` ↔ `act2-group-map-room.png` (74/74 inliery RANSAC).
- **Ocena jakości:** plansze `scenes/`, `locations/` i `acts/` mają wysoką jakość malarską, spójną stylistykę 2D feature-cartoon i wystarczającą ostrość do skali 1,2× (1600→1920 px). W klatkach `acts/act-2` występuje jednak dryf kostiumów względem `scenes/`.

Wszystkie 178 masterów zwizualizowano i obejrzano na **9 opisanych planszach kontaktowych** w `02_CONTACT_SHEETS/` (`01`–`09`, z podpisami ścieżek, rozdzielczości i identyfikatorów).

---

## 4. Które grafiki wybrano i dlaczego

Autonomicznie wybrano **6 masterów 1600×672** z klastra **LOC-01** (*podwórko na Śródmieściu → właz → podziemny Pokój map*, ciągłość odc. 6–7):

1. `assets/img/locations/location-srodmiescie-courtyard-rain.png` — **S1**: pusty establishing shot podwórka w deszczu; oś drzewa do match cutu.
2. `assets/img/scenes/scene-04-under-the-courtyard.png` — **S2**: cała piątka nad wyrwą pod drzewem w spójnych kostiumach; pukanie 3–2–4.
3. `assets/media/acts/act-2/act2-ep06-courtyard-stairs.png` — **S3**: niski kąt na otwarty właz z parą i ciepłym światłem — pomost zejścia pod ziemię (krótko, z przejściem świetlnym ze względu na źródłowy dryf kostiumów Mili/Antka).
4. `assets/media/acts/act-2/act2-ep07-map-room-wide.png` — **S4**: szeroki plan komnaty od wejścia z sylwetkami piątki na świetlnej mapie — odwrócenie perspektywy i pokazanie skali sklepienia.
5. `assets/img/scenes/scene-06-the-map-room.png` — **S5**: front grupy badającej mapy na ścianach; czytelne twarze, latarnia Kuby do ruchu puppet.
6. `assets/media/acts/act-2/act2-group-map-room.png` — **S6**: ci sami bohaterowie nad rozłożoną mapą w snopie światła — kulminacja i finał.

Pełne uzasadnienie, odrzucone alternatywy (`keyframe-06-the-escalator.png`, `scene-09-the-first-drawing.png`) oraz uwagi continuity: `01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md` i `01_SOURCE_SELECTION/selected_shots.json`.

---

## 5. Zastosowane techniki animacji, montażu i dźwięku

- **Przygotowanie warstw (2 skrypty, oba wykonane i zweryfikowane wizualnie na planszach kontrolnych):**
  - `prepare_layers_maproom.py`: homografia SIFT+RANSAC `scene-06` → `act2-group-map-room` (`H ≈ [[0.9928, -0.0015, 3.615], [0.0001, 0.9941, 1.658], [0,0,1]]`), rozdzielenie 5 postaci w A i 5 postaci + rozłożonej mapy w B, osobny cel latarni Kuby i Kuby bez latarni, rekonstrukcja tła A/B (dopasowanie koloru + pożyczanie spoza sumy masek obu wersji + Telea + czyste ziarno).
  - `prepare_layers_shots1to4.py`: maska okien w S1; odseparowanie płyty bruku/wyrwy w S2; pokrywy włazu i Mili w S3; bocznych ścian z mapami, wag snopów światła i maski mapy podłogowej w S4.
  - Odrzucono naiwne różnicowanie pikseli warpowanych plansz (dawało podwójne duchy; zgodność tylko 14,7%) na rzecz sumy rozszerzonych poligonów okluzji + GrabCut.
- **Kompozycja i animacja (`render_animation.py`):**
  - macierze `cam_forward(z, tx, ty, p, extra_dx, extra_dy, rot)` z rejestracją głębi przy `z=1` i kontrolą granic źródła (zero odsłoniętych krawędzi planszy),
  - paralaksa 2-planowa w S2, S3, S4 oraz **7-planowa w S5 i S6** (`p` od 0,72 do 1,0),
  - sztywny puppet latarni (`±2°`, pivot `(508,190)`), mikro-oddechy postaci,
  - systemy cząsteczkowe: deszcz (2 warstwy), fale na kałużach, 38–110 drobin pyłu na ujęcie, słup pary z szumu, stożki latarek, błysk na Wiśle,
  - 2 rozpuszczenia świetlne (f300–317 i f522–539), 3 twarde cięcia motywowane akcją/dźwiękiem,
  - winieta + dithering, fade-in 0,75 s, fade-out 26,5–27,42 s i karta końcowa.
- **Poprawki po inspekcji 13 klatek QA przed renderem finalnym:**
  - naprawiono konwencję macierzy `warpAffine` (OpenCV oczekuje mapowania **forward src→dst**, nie odwrotnego — przed poprawką warstwy paralaksy były przeskalowane odwrotnie i odsłaniały czarne pola; po poprawce zgodność ROI vs full-frame wynosi `0,004/255`),
  - naprawiono mapowanie w `SteamPlume` i skalę masek `.npy` (`0..255` → `0..1`, które wcześniej wypalały mapę podłogową w S4),
  - pod S2 i S4 użyto oryginalnych plansz pod przesuwającymi się warstwami pierwszego planu (zero widocznego inpaintingu),
  - obniżono siłę dodatkowych rozświetleń tak, by nie przysłaniały oryginalnego malowania światła.
- **Dźwięk (`build_soundtrack.py`):** proceduralna ścieżka 28,0 s (seed 1948): deszcz (0–15,4 s, tłumiony przy zejściu), 2 grzmoty (1,2 s / 4,35 s), **kod pukań 3–2–4** dokładnie na `4,50–8,50 s` z duckingiem muzyki 22%, dudnienie włazu i whoosh (9,0–13,6 s), ton komnaty i krople od 13 s, klik PLAY kasety (17,65 s), szum taśmy (17,72–26,40 s) i STOP (26,40 s), motyw pianina filcowanego i padu. Po pomiarze okien 2-sekundowych wyrównano dynamikę drugiej połowy (LRA z 9,4 LU do **6,2 LU**).

---

## 6. Co faktycznie wyrenderowano i jak zweryfikowano plik wynikowy

### Parametry renderu

| Parametr | Wartość zmierzona na gotowym pliku |
|---|---|
| Plik główny | `ANIMATION_TEST/05_RENDER/warsaw_five_pokoj_map_1080p24.mp4` |
| Rozmiar / SHA-256 | **34 949 842 B** (33,33 MiB) · `5b69a29f2abda3f0c55c3f87b5281d6d87a298d3d6339dc7e47c8f5061699278` |
| Czas trwania / klatki | **28,000 s** / **672 klatki** |
| Rozdzielczość / klatkaż | **1920×1080** (16:9) @ **24,000 fps**; aktywny obraz 1920×806 (2,381:1) + letterbox 137 px |
| Kodek wideo | **H.264 / AVC High@L4.1** (`libx264`, preset `slow`, CRF 16, GOP 48), `yuv420p`, BT.709, ~9,72 Mb/s wideo (~9,99 Mb/s całość) |
| Kodek audio | **AAC-LC**, **48 000 Hz**, **stereo**, **256 kb/s** (master źródłowy WAV PCM 48 kHz / 24-bit) |
| Głośność (EBU R128 na finalnym MP4) | Integrated **−15,3 LUFS**, True Peak **−1,5 dBFS**, LRA **6,2 LU** |
| Znak wodny / reklamy | **BRAK** |
| Wersja niema | `warsaw_five_pokoj_map_1080p24_silent.mp4` — 34 046 675 B, kopia strumienia wideo bez rekompresji (`-c:v copy -an`) |
| Czas renderu pełnego filmu na CPU | **189,5 s** (672 klatki + kodowanie H.264 + mux) |

### Weryfikacja wykonawcza (nie tylko „plik istnieje”)

1. **Pełne dekodowanie FFmpeg (`ffmpeg -v error -i ... -f null -`):** kod wyjścia **0**, zero błędów strumienia wideo i audio.
2. **Pełne dekodowanie OpenCV klatka po klatce:** przeczytano dokładnie **672/672 klatek**, każda `1920×1080`, `fps = 24.0000`.
3. **Kontrola „zamrożonych” klatek:** mediana różnicy między kolejnymi klatkami `MAE = 1,88/255`, maks. `38,25/255` (twarde cięcia). Jedynymi identycznymi kolejnymi klatkami są **f661–666** — zamierzony hold karty końcowej po zakończeniu jej fade-in (f660). W całym ciągu dramatycznym **S1–S6 (f1–651) każda klatka jest inna**.
4. **Kontrola klatek czarnych:** 26 klatek o średniej jasności < 8/255 to wyłącznie zamierzony początek fade-in (f0–5) oraz fade-out i czarne tło karty końcowej (f652–671).
5. **Kontrola koloru po enkodowaniu:** porównano 7 klatek zdekodowanych z MP4 z buforami sprzed kodowania — średni błąd `MAE = 1,71–1,96/255` (sam szum kwantyzacji H.264/JPEG), co potwierdza poprawne tagowanie i konwersję **BT.709** (brak wypłukania lub przesunięcia barw BT.601↔BT.709).
6. **Kontrola integralności źródeł:** `git diff -- assets/` jest pusty; 6/6 kopii w `used_masters/` ma identyczne SHA-256 z oryginałami.

---

## 7. Gdzie zapisano pliki

Wszystko znajduje się w katalogu **`ANIMATION_TEST/`** (oryginały projektu poza nim są nietknięte). Ciężkie, w pełni regenerowalne bufory pośrednie w `04_WORKING_FILES/` (`layers/` ~56 MB, `previews/` ~5,5 MB, `audio/*.wav` ~7,7 MB) są wykluczone z commitów Git przez `04_WORKING_FILES/.gitignore`, dzięki czemu śledzona paczka zmian ma ok. **100 MB** (poniżej limitu ~128 MB); w bieżącym workspace wszystkie te pliki robocze istnieją na dysku, a na świeżym klonie odtwarza się je jednym ciągiem komend z `ANIMATION_TEST/README.md`.

```text
ANIMATION_TEST/
├── index.html                                 # Strona GitHub Pages z odtwarzaczem PL/EN, rozdziałami i linkami
├── README.md                                  # Indeks całego testu + komendy odtworzenia
├── 01_SOURCE_SELECTION/
│   ├── full_inventory_audit.json / full_inventory.csv # Audyt wszystkich 178 masterów (SHA-256, dHash, wymiary, duplikaty)
│   ├── location_clusters.json                 # 10 klastrów lokalizacyjnych (96 plansz 1600×672)
│   ├── shared_plate_pairs.json                # Wynik skanu SIFT/HSV wspólnych plansz (para S5/S6)
│   ├── selected_shots.json                    # 6 wybranych masterów + uzasadnienie + alternatywy
│   └── UZASADNIENIE_WYBORU.md                 # Uzasadnienie wyboru po polsku
├── 02_CONTACT_SHEETS/
│   ├── README.md                              # Opis plansz kontaktowych
│   └── contact_sheet_01..09.jpg               # 9 opisanych plansz obejmujących wszystkie 178 masterów
├── 03_STORYBOARD/
│   ├── STORYBOARD_I_PLAN_MONTAZU.md           # Tabela ujęć: klatki, czasy, kamera, głębie, FX, sync audio
│   ├── storyboard_sheet.jpg                   # Plansza storyboardu z 13 klatek faktycznego renderu
│   └── frames/f0024_..f0663_.jpg              # 13 klatek pełnoekranowych 1920×1080 z renderu
├── 04_WORKING_FILES/
│   ├── build_contact_sheets.py                # Generator inwentarza i plansz kontaktowych
│   ├── prepare_layers_maproom.py              # Separacja warstw i czyszczenie tła S5/S6 (SIFT + GrabCut + inpaint)
│   ├── prepare_layers_shots1to4.py            # Separacja warstw S1–S4
│   ├── build_soundtrack.py                    # Synteza muzyki i foleyu 48 kHz / 24-bit
│   ├── render_animation.py                    # Compositor 672 klatek (--previews / --render)
│   ├── package_deliverables.py                # Kopie masterów, weryfikacja SHA-256/dekodowania, provenance, storyboard
│   ├── audio/warsaw_five_maproom_score_and_foley_48k24.wav
│   ├── layers/maproom/                        # Cele RGBA, czyste tła, metadane H i pivotów, plansze kontrolne
│   ├── layers/shots1to4/                      # Cele RGBA i maski S1–S4 + plansze kontrolne
│   └── previews/                              # 13 klatek QA
├── 05_RENDER/
│   ├── warsaw_five_pokoj_map_1080p24.mp4      # ★ FILM FINALNY (obraz + dźwięk, 28,00 s)
│   ├── warsaw_five_pokoj_map_1080p24_silent.mp4 # Wersja niema (bez rekompresji wideo)
│   ├── used_masters/                          # Kopie 6 użytych masterów (SHA-256 = oryginały)
│   ├── PROVENANCE.json / PROVENANCE.md        # Pochodzenie wszystkich pikseli, dźwięku i sumy kontrolne
│   └── verification.json                      # Pełne wyniki dekodowania, MAE, EBU R128, kontroli klatek
└── 06_REPORT/
    └── RAPORT_KONCOWY.md                      # Niniejszy raport (8 punktów)
```

---

## 8. Ograniczenia i co ulepszyć w kolejnym teście

### Ograniczenia obecnego testu (uczciwie)

1. **Brak AI Image-to-Video i TTS (blokada usługowa/kontowa + zasada ochrony rysunku):** nie wykonano generatywnego ruchu mimiki, lip-syncu ani dialogów. Postacie poruszają się subtelnie (paralaksa, oddech, sztywny puppet latarni, zmiana akcji na wyrównanej parze plansz) — twarze, fryzury, proporcje i ubrania pozostają w 100% zgodne z oryginałami.
2. **Dryf kostiumów w źródłowej klatce S3 (`act2-ep06-courtyard-stairs.png`):** Mila ma tam czerwony dres, Antek denimową kurtkę, a w tle stoi dodatkowy chłopiec. Ponieważ nie wolno było przerysowywać ilustracji, ujęcie skrócono i zamknięto złotym rozbłyskiem, ale dla wymagającego widza zmiana stroju między S2 a S3/S4 jest zauważalna.
3. **Miękkie poświaty w oczyszczonym tle Pokoju map (`bg_A/B_clean.jpg`):** w centralnym otworze po usunięciu postaci zostają delikatne ciepłe/chłodne poświaty od oryginalnego oświetlenia postaci. Są ukryte pod celami bohaterów i niewidoczne przy zastosowanej umiarkowanej paralaksie, ale przy agresywnym ruchu kamery wymagałyby ręcznego domalowania tła przez ilustratora.
4. **Letterbox 2,381:1 wewnątrz 16:9:** 96 najlepszych plansz w repo ma format 1600×672. Aby nie ucinać głów i map (co zrobiłby crop do 16:9), skalowano je proporcjonalnie do 1920×806 z pasami 137 px. To celowe rozwiązanie kinowe zgodne z materiałem źródłowym, nie błąd kodowania.
5. **Dźwięk w 100% proceduralny:** syntezowany foley (deszcz, krople, kaseta) i syntezowany fortepian/pad dają spójny, czysty podkład i precyzyjny sync do klatki, ale brzmią syntetyczniej niż nagrania studyjne i orkiestracja; brak warstwy dialogowej ogranicza aktorskość do obrazu i montażu.
6. **Skala 1,2× z 1600 px do 1920 px:** przy najgłębszym zbliżeniu kamery (`z≈1,21` w S3/S4, czyli efektywnie ~1,45× względem mastera) ostrość jest nieco miększa niż natywnego 1080p — jest to limit rozdzielczości źródeł w repo, nie kompresora.

### Propozycje na kolejny test (priorytety)

1. **Zbudować sekwencję w 100% spójną kostiumowo z samego klastra `scenes/` albo ręcznie ujednolicić garderobę w klatkach `acts/act-2`** (przez ilustratora na warstwach PSD/Krita, nie przez przypadkowe przepisanie AI) — wtedy S3 może trwać dłużej jako pełnoprawne ujęcie aktorskie.
2. **Ręczna separacja pełnych sylwetek (rig cut-out w stylu Spine / Moho / Blender Grease Pencil)** dla 1–2 bohaterów na bazie arkuszy `turnarounds/` i `poses/` — pozwoli dodać ruch dłoni Zosi przesuwającej palcem po mapie, skinięcie głową Kuby czy uniesienie magnetofonu przez Milę bez zmiany stylu malowania.
3. **Wykorzystać `keyframe-06-the-escalator.png` + `scene-09-the-first-drawing.png` w drugim, dłuższym teście (45–60 s)** jako prolog zejścia i cichy epilog po odkryciu mapy.
4. **Podłączyć zewnętrzne API I2V z kontrolą referencji postaci (character/reference lock + maski obszarów)** wyłącznie na krótkich ujęciach pośrednich i po udostępnieniu konta/API — zawsze z porównaniem klatka po klatce z turnaroundami i twardym odrzuceniem klatek z deformacją twarzy lub stroju.
5. **Nagrać lub licencjonować prawdziwy foley terenowy Warszawy** (deszcz na bruku, echo piwnicy, mechanizm walkmana) oraz partie dialogowe z oryginalnego `SCENARIUSZ.md`, miksując je z zachowaniem docelowego poziomu ok. −16…−14 LUFS i limiterem −1,5 dBTP.
6. **Dodać podgląd przebiegu fal i klatek kluczowych w formacie EDL/XML (np. FCPXML / OTIO)**, aby montażysta mógł otworzyć ten sam montaż w DaVinci Resolve / Premiere i podmieniać pojedyncze ujęcia bez przebudowy skryptu.
