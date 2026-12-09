# RAPORT KOŃCOWY — Test 04 animacji 2D/2.5D „WARSAW FIVE”

**Tytuł sekwencji:** *Nocny tramwaj „Czwórka”* — **odc. 1, sc. 01** (klaster `LOC-04`, z jawnie ujawnionym establishingiem z odc. 4, sc. 16)  
**Data (UTC):** 2026-12-06  
**Pull request:** [#26](https://github.com/adrianmikigo-cloud/04/pull/26)  
**Czas trwania:** **28,000 s** (672 klatki @ 24 fps)  
**Odtwarzacz PL/EN:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/  
**Bezpośredni MP4:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4  
**Karta FILM w katalogu:** https://adrianmikigo-cloud.github.io/04/catalog.html (`a01-e01-s01-90-nocny-tramwaj-czworka.mp4`)  
**SHA-256 finalnego MP4 (i identycznej kopii w katalogu):** `91b04cfb67d760000a8d8bcbe919196b4f729401a41e63369e3d6da05766ac8d`

---

## 1. Skills / narzędzia faktycznie użyte i przetestowane (gotowe vs. blokady)

### A. Narzędzia GOTOWE — przetestowane i użyte w produkcji

| Narzędzie / biblioteka | Zastosowanie w Teście 04 | Status |
|---|---|---|
| **Python 3.11 + NumPy** (`.venv`, poza Git) | Macierze kamery multiplane, kompozycja klatek `float32`, bufory masek `float16`, cała synteza muzyki i foley | ✅ działa |
| **OpenCV 5.1.0 (`opencv-python-headless`)** | `grabCut` (maski celów), `SIFT` + `findHomography` (audyt wspólnych plansz), `warpAffine` FORWARD w ROI, `VideoCapture` pełnego MP4 (672 kl.) | ✅ działa |
| **SciPy (`signal`)** | Filtry Butterworth SOS (LP/HP/BP), splot FFT własnych odpowiedzi impulsowych pogłosu (ulica / wagon / most), `resample_poly` 4× do pomiaru True Peak | ✅ działa |
| **Pillow** | Plansze kontaktowe, karta końcowa (DejaVu Sans, tracking), 16-klatkowy arkusz storyboardu z faktycznego renderu | ✅ działa |
| **FFmpeg 9.0.2 (`imageio-ffmpeg`)** | Enkoder `libx264` (High@L4.1, CRF 17, preset `slow`), `h264_metadata` bsf (VUI BT.709), `trace_headers` bsf (odczyt SPS z bitstreamu), AAC 256k, `-f null -`, `ebur128=peak=true` | ✅ działa |
| **`tools/build_media.py` + `catalog.js`** | Publikacja kopii MP4 + postera JPG o identycznym stemie w `assets/media/acts/act-1/` jako karta **FILM** w katalogu (wg `WORKFLOW.md` §8a) | ✅ działa |
| **`node tools/check_assets.mjs`, jsdom E2E, `git`/`gh`** | Walidacja kompletności galerii, testy strony i odtwarzacza PL/EN, PR → merge → GitHub Pages | ✅ działa |

### B. Narzędzia NIEDOSTĘPNE — z dokładną przyczyną i rodzajem blokady

| Narzędzie / możliwość | Przyczyna blokady w tym środowisku | Konsekwencja dla testu |
|---|---|---|
| **AI Image-to-Video (Runway / Kling / Luma / Veo / API wideo)** | Brak kluczy API i zewnętrznych usług generatywnych w sandboxie; dodatkowo wymóg zerowej deformacji twarzy i strojów | Świadomie **nieużyte** — ruch realizowany deterministycznie w 2.5D |
| **Generatory nowych ilustracji AI** | Zakaz w briefie i playbooku (0 nowych plansz, read-only `assets/**`) | Nie wywoływano; użyto wyłącznie 8 istniejących masterów |
| **GPU / CUDA / Blender 3D / silniki neuronowe na GPU** | Sandbox ma 2 vCPU, ~3,9 GB RAM, 0 swap, brak GPU i brak pakietu `blender` w systemie | Pełny render 672 klatek 1080p + x264 `slow` wykonany na CPU w **249,3 s** |
| **Systemowy `ffmpeg` / `ffprobe` i systemowy `pip`** | Brak binariów w PATH oraz PEP 668 (externally-managed environment) | Użyto `.venv` oraz FFmpeg 9.0.2 z `imageio_ffmpeg.get_ffmpeg_exe()` |
| **TTS / lektor / zewnętrzne sample audio** | Brak silnika TTS i sampli w sandboxie; wymóg autorskiego dźwięku bez mowy | 100% proceduralna muzyka i foley w NumPy/SciPy (seed `678`) |

## 2. Dostępne możliwości animacyjne w tym środowisku (co realnie działa)

1. **Kamera multiplane 2.5D z twardym strażnikiem kadru:** płynne najazdy, dolly i cofnięcia z głębiami `p ∈ [0,86; 1,00]`, skalowaniem `z_eff = 1 + (z−1)·p` i interpolacją `smoothstep` na całym przedziale widoczności ujęcia (bez szarpnięć prędkości w środku rozpuszczenia). Każda klatka przechodzi asercję zawierania kadru w `1600×672`.
2. **Separacja *fringe-cel nad oryginalną planszą*:** postacie i rekwizyty są wycinane z miękkim buforem krawędzi (`guard`) i nakładane z powrotem na niezmieniony oryginał. W spoczynku rekonstrukcja jest bitowo zgodna z masterem (**MAE = 0,0000/255** w S1–S8), a w ruchu nie trzeba inpaintować dużych obszarów tła ani odbudowywać malowania.
3. **Sztywny puppet anatomiczny (2D skeletal rigid transform):** obrót prawego ramienia Kuby wokół barku `[1108, 262]` o `−3,2°` z dodatkowym buforem maski `24 px`, dzięki czemu pięść schodzi po sznurku uchwytu bez powstawania drugiego rękawa i bez rozszczepienia barku.
4. **Ruch cykliczny i zdarzeniowy bez deformacji sylwetek:** wspólne kołysanie wagonu na złączach szyn (S3–S6) i trzykrotnie identyczny profil przechyłu na zakrętach (S5). Ponieważ przesunięcie jest wspólne dla wszystkich warstw, punkty kontaktu dłoni z książką, drążkiem i nastawnikiem mają **zerowy poślizg względny**.
5. **Proceduralne FX 2D projektowane macierzą obiektu lub maską materiału:** deszcz w przestrzeni głębi, kręgi na bruku, mgła w snopie reflektora, odbicia na Wiśle i mokrym bruku, smugi latarni R→L ograniczone do turkusowego szkła szyb (maska `B > R + 8` wewnątrz wielokątów okien), rozbłyski istniejących złotych linii mapy i wiaty-widma.
6. **Montaż motywowany światłem i dźwiękiem:** 1 twarde cięcie na dzwonku odjazdu oraz 6 rozpuszczeń `smoothstep` z wycieraczami latarni / rozbłyskami drzwi, mapy, szyn i mgły.
7. **Autorska ścieżka audio z własnym pogłosem konwolucyjnym:** synteza fortepianu z filcem, dzwonków szklanych i mosiężnych, silnika trakcyjnego o rosnącej częstotliwości, dwuosiowego stukotu wózków („ta-kak”), pneumatyki drzwi, deszczu, wycieraczki i iskier pantografu; trzy osobne IR pogłosu (ulica 1,1 s / wagon 0,45 s / most 2,4 s).
8. **Pełna automatyzacja QC:** skrypt `package_deliverables.py` wykonuje dekodowanie, pomiar SPS VUI, MAE koloru, letterbox, zamrożenia, `ebur128` i kontrolę read-only `assets/` — raport nie opiera się na deklaracjach.

## 3. Ile grafik przeanalizowano i co wykryto

- **Aktualizacja repo w trakcie produkcji:** podczas renderu i pakietowania do `main` wszedł równoległy **PR #24** z **7 nowymi kadrami wnętrza „czwórki” z 1948 r.** (`a01-e01-s01-06`, `-08`, `-09`, `-11`, `-13`, `-14`, `-15`) oraz **PR #25** (casting postaci). Ponieważ PR #24 zajął numer `s01-06`, kopia filmu w katalogu otrzymała dedykowany, bezkolizyjny slot **`a01-e01-s01-90-nocny-tramwaj-czworka`** (poza sekwencyjną numeracją grafik `01..15`). Nowe 7 plansz powstało już po zakończeniu separacji warstw Testu 04 i stanowi materiał na kolejny wariant wnętrza (§8).
- **Całe repozytorium (migawka audytu na starcie testu):** **751 plików mediów** w momencie audytu (`750` graficznych + `1` wideo z Testu 02), w tym **221 masterów** (PNG + referencyjne JPG; **+43** względem Testu 01) i **528** pochodnych WebP.
- **Klaster tramwajowy `LOC-04`:** **15 plików** (14 plansz `1600×672` + 1 plansza pojazdu `1408×768`) opisanych na **2 planszach kontaktowych** (`02_CONTACT_SHEETS/`).
- **Wykryte duplikaty i relacje:**
  - **1 dokładny duplikat bajtowy:** `act1-e01-s01-05-the-unmapped-bridge.png` == `ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png` (SHA-256 identyczny, dHash = 0, SIFT 1352/1352).
  - **Wykluczenie Testu 02:** oba pliki `the-unmapped-bridge` wyłączono, bo zostały już zanimowane w Teście 02 (#11/#16).
  - **Brak pary shared-plate między kątami wnętrza:** `pulling-the-cord` ↔ `counting-the-turns` dał zaledwie 28 dobrych par SIFT (82 inliery, `tx = −65,65`, `ty = −13,89`) — to osobne kąty perspektywy, więc odrzucono morfing homograficzny na rzecz wycieraczy światłem latarni.
- **Wykryte rozbieżności źródłowe (ujawnione, niepoprawiane w oryginałach):**
  1. `scene-16-the-rainy-crossing.png` (S1) należy kanonicznie do **odc. 4, sc. 16**; wykorzystano ją jako nocny establishing Miodowej z wagonem 678 i szyldem „4”.
  2. `scene-01-the-night-tram.png` (S7) ma źródłowy wariant **żółto-czerwonej burty** wagonu, odmienny od kremowo-czerwonego malowania z 1948 r. w S1/S2/S8.

## 4. Które grafiki wybrano i dlaczego

Pełne uzasadnienie i tabela wykluczonych plików: [`01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md`](../01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md) oraz [`selected_shots.json`](../01_SOURCE_SELECTION/selected_shots.json).

| Ujęcie | Master źródłowy (wszystkie `1600×672`, SHA-256 zweryfikowane) | Rola w łuku odc. 1 |
|---|---|---|
| **S1** | `assets/img/scenes/scene-16-the-rainy-crossing.png` | Deszczowa Miodowa, wagon 678 linii „4”, wiata z rozkładem, klucz i mapa *(establishing; kanonicznie odc. 4, sc. 16)* |
| **S2** | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png` | Wsiadanie piątki przez otwarte drzwi — Zosia pierwsza |
| **S3** | `assets/media/acts/act-1/act1-ep01-tram-interior.png` | Piątka wokół świecącej mapy; PKiN za szybą i na szkicu; magnetofon Niny |
| **S4** | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png` | Zosia wskazuje za okno; Kuba dwukrotnie szarpie „dekoracyjną” linką |
| **S5** | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png` | Mila ze stoperem i Antek z trzema złotymi łukami na mapie — 3 identyczne zakręty |
| **S6** | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png` | Kabina Wandy: mosiężny nastawnik, wycieraczka i złote szyny we mgle |
| **S7** | `assets/img/scenes/scene-01-the-night-tram.png` | Stalowa kładka nad Wisłą, piątka w oknach, PKiN *(wariant żółto-czerwonej burty)* |
| **S8** | `assets/img/keyframes/keyframe-14-the-ghost-stop.png` | Przystanek-widmo na Woli mijany bez hamowania, rozjazd szyn i karta końcowa |

## 5. Zastosowane techniki animacji, montażu i dźwięku

### Obraz i warstwy
- **27 celów RGBA** (`prepare_layers_tram.py`, GrabCut + wielokąty + wypełnianie dziur masek) w **26 grupach głębi** (`p` od `0,86` do `1,00`). Bufory krawędzi wyliczono z maksymalnego względnego przesunięcia warstwy w skali mastera (`guard = ceil(max_shift) + 3`; dla ramienia Kuby `+15 px` na rotację).
- **26 masek FX `float16`** generowanych automatycznie z koloru i luminancji wewnątrz wielokątów (szyby, rozkład, książka, łuki mapy, stoper, szyny, rzeka, światła miasta, wiata-widmo, reflektory, pantograf, mokry bruk).
- **Puppet Kuby (S4):** dwa szarpnięcia o **10,15 s** i **10,95 s** (`rot = −3,2°` wokół barku `[1108,262]`, mikro-reakcja tułowia `0,85 px`), zsynchronizowane z lekkim przygaszeniem lamp sufitowych i martwym dzwonkiem.
- **Trzy zakręty (S5):** identyczna funkcja `turn_env(t)` w **13,15 / 14,20 / 15,25 s** steruje wspólnym przechyłem kadru (`+6,5 px` w masterze), rozbłyskiem łuków mapy Antka (`+0,22` screen) i błyskiem stopera Mili (`+0,30`).
- **Deszcz i woda:** `RainSystem` projektuje smugi w głębi `p∈[0,90;1,00]` przez `cam_forward` (S1: 95, S2: 80, S8: 70 smug); `RippleSystem` rysuje eliptyczne kręgi w perspektywie bruku; w S7 muszla odbić na Wiśle reaguje na pionową fazę fal.
- **Zespolenie snopów z pojazdem:** w S2 i S8 stożek reflektora oraz iskry pantografu są projektowane macierzą `F_tram`, więc nie „pływają” względem wagonu.

### Montaż (8 ujęć + 1 twarde cięcie + 6 rozpuszczeń świetlnych)
- **CUT S1→S2:** `f86 = 3,583 s` — dokładnie na drugim uderzeniu dzwonka odjazdu.
- **T2→3 (f146–161):** ciepło otwartych drzwi wypełnia kadr przed odsłonięciem stolika z mapą.
- **T3→4 (f222–237) i T4→5 (f298–313):** ukośny wycieracz ciepłej latarni przemykający z prawej do lewej wzdłuż osi okien — motywuje zmianę kąta wewnątrz jadącego wagonu bez fałszywego morfingu perspektywy.
- **T5→6 (f376–391):** złote łuki na mapie Antka przechodzą w złoty łuk szyn przed kabiną Wandy.
- **T6→7 (f452–467):** pionowa fala złota przenosi blask szyn na odbicie w Wiśle pod stalową kładką.
- **T7→8 (f530–545):** chłodna mgła znad rzeki gęstnieje w ciepły snop reflektora „czwórki” na Woli.
- **Finał:** rozbłysk wiaty-widma w **24,60 s** przy minięciu (bez zahamowania), wygaszenie obrazu f612–632 i karta `WARSAW FIVE / ODC. 1 · NOCNY TRAMWAJ` (f624–671).

### Dźwięk (proceduralny, zero sampli i zero TTS)
- **Seed `678`** (numer wagonu z S1); zapis **48 kHz / 24-bit stereo WAV**, długość dokładnie **28,000 s**.
- **Szyki:** (1) deszcz zewnętrzny + tłumiony na dachu wagonu z płynną zmianą w drzwiach; (2) silnik trakcyjny (`52 → 78 → 92 Hz` + dyskretny gwizd przekładni), dzwonki odjazdu, mokre kroki na stopniu, pneumatyka drzwi, dwuosiowy stukot złączy szyn przyspieszający z `0,86 s` do `0,68 s` (na moście niższy i wydrążony), wycieraczka, iskry; (3) przejazdy latarni R→L z panoramą i Dopplerem, PLAY magnetofonu, ołówek, skrzyp linki i martwe dzwonki, pisk obręczy na łuku, klik stopera, ząbek nastawnika; (4) autorska partytura: fortepian z filcem (motyw 5 nut piątki), pady akordowe (`Dm → Dm(add9) → Gm6/D → Bbmaj9/D → Asus2(add4)` bez rozwiązania na wiacie-widmie), **trzykrotnie identyczna komórka D5–C5–A4** na trzech zakrętach, dzwonki szklane mostu i odwrócony ton wiaty-widma.
- **Ducking i łuk dynamiki:** muzyka delikatnie schodzi pod dzwonki odjazdu, szarpnięcia linką i kliknięcia stopera; miękki limiter szczytów i automatyczna kalibracja LUFS przez pomiar FFmpeg przed muxem.

## 6. Co faktycznie wyrenderowano i jak zweryfikowano plik wynikowy

### Parametry renderu

| Parametr | Wartość zmierzona |
|---|---|
| Plik finalny | `05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4` |
| Rozmiar | **24 187 850 B** (23,07 MiB) |
| SHA-256 | `91b04cfb67d760000a8d8bcbe919196b4f729401a41e63369e3d6da05766ac8d` |
| Wersja niema | `05_RENDER/warsaw_five_nocny_tramwaj_1080p24_silent.mp4` — **23 278 293 B**, SHA-256 `4c53904e3e2db24623db118d1c863630bea084b0b0e15f68c3a396c6485de920` |
| Kopia katalogowa (`WORKFLOW.md` §8a) | `assets/media/acts/act-1/a01-e01-s01-90-nocny-tramwaj-czworka.mp4` + `.jpg` — **SHA-256 identyczny z masterem testu** |
| Rozdzielczość / klatkaż | **1920×1080 @ 24,000 fps**, aktywny obraz `1920×806` + letterbox `137 px` góra/dół |
| Kodek wideo | H.264 / AVC **High@L4.1**, `yuv420p` (limited range), `libx264` CRF **17**, preset `slow`, GOP 48, `6648 kb/s` |
| Kolor | **BT.709 zapisany w SPS VUI bitstreamu (`1/1/1`) oraz w kontenerze MP4 (`tv, bt709`)** |
| Kodek audio | **AAC-LC, 48 000 Hz, stereo, 256 kb/s** |
| Znak wodny / napisy na ilustracjach | **BRAK** (typografia wyłącznie na czarnej karcie końcowej) |
| Czas pełnego renderu + mux | **249,3 s** na 2 vCPU |

### Weryfikacja wykonawcza (nie tylko „plik istnieje”)

Wszystkie poniższe asercje wykonuje `04_WORKING_FILES/package_deliverables.py` (pełny zapis w [`05_RENDER/verification.json`](../05_RENDER/verification.json)):

1. **Pełny null-decode FFmpeg** (`ffmpeg -v error -i final.mp4 -f null -`): **exit code 0**, pusty `stderr`.
2. **Dekodowanie OpenCV:** **672 / 672 klatek**, rozmiar `1920×1080`, `fps = 24,000`.
3. **Odczyt SPS VUI z bitstreamu (`-bsf:v trace_headers`):** `profile_idc = 100` (High), `level_idc = 41`, `video_signal_type_present_flag = 1`, `colour_description_present_flag = 1`, `colour_primaries = 1`, `transfer_characteristics = 1`, `matrix_coefficients = 1`.
4. **Czystość pasów letterboxa:** zewnętrzne pasy (`16:120` i `960:1064`) mają **`max = 0/255`** we wszystkich 672 klatkach. Brzegowe wiersze `136/943` współdzielą makroblok 16×16 z obrazem (`edge max = 51` z deblockingu H.264 — zjawisko opisane także w Teście 03).
5. **MAE koloru zdekodowanego H.264 względem 8 bezstratnych PNG sprzed enkodowania** (po jednej klatce z każdego ujęcia S1–S8):

   | Klatka | f20 (S1) | f96 (S2) | f196 (S3) | f245 (S4) | f341 (S5) | f428 (S6) | f496 (S7) | f590 (S8) | **MAX** |
   |---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
   | MAE `/255` | 1,973 | 1,833 | 1,788 | 1,931 | 1,896 | 1,704 | 1,685 | 1,748 | **1,973 < 3,000** |

6. **Ruch w każdej klatce akcji:** mediana różnicy sąsiednich klatek `2,1899/255` (max `34,8373` na twardym cięciu f86). Identyczne sąsiednie klatki występują **wyłącznie** na zamierzonym holdzie statycznej karty końcowej `f642–666` (obraz S8 wygasza do f632). Klatek o średniej jasności `< 8/255` jest `50` (fade-in z czerni, przejście do karty i hold karty na czerni).
7. **Głośność zmierzona `ebur128=peak=true` na finalnym strumieniu AAC** (po enkodowaniu AAC, nie na WAV): **I = −15,0 LUFS**, **True Peak = −1,9 dBTP** (próg `≤ −1,5 dBTP`), **LRA = 6,5 LU**.
8. **Integralność źródeł:** 8/8 kopii w `05_RENDER/used_masters/` ma SHA-256 zgodne z audytem; `git diff --diff-filter=MD HEAD -- assets/` jest **pusty** (żaden istniejący plik `assets/` nie został zmodyfikowany ani usunięty; dozwolone wyłącznie nowe pliki drop-zone katalogu i regenerowany `media-manifest.json`); spoczynek wszystkich warstw `MAE = 0,0000/255`; zgodność warpów ROI vs pełny kadr `0,00000/255`.

## 7. Gdzie zapisano pliki

### Linki publiczne (GitHub Pages)
- **Odtwarzacz PL/EN (rozdziały + storyboard + dokumentacja):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/
- **Finalny MP4 (z muzyką i foley):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4
- **Wersja niema MP4:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24_silent.mp4
- **Katalog (karta FILM + poster, inline playback):** https://adrianmikigo-cloud.github.io/04/catalog.html
- **Ten raport online:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/06_REPORT/RAPORT_KONCOWY.md

### Pliki w repozytorium

| Ścieżka (`ANIMATION_TEST/04-nocny-tramwaj-czworka/` lub repo) | Zawartość |
|---|---|
| `index.html` | Dwujęzyczny (PL/EN) odtwarzacz z klikalnymi rozdziałami, podświetleniem aktywnego ujęcia, pełnym ekranem i pobieraniem |
| `01_SOURCE_SELECTION/` | `tram_cluster_audit.json`, `selected_shots.json`, `UZASADNIENIE_WYBORU.md` |
| `02_CONTACT_SHEETS/` | `contact_sheet_01_tram_wnetrza_odc01.jpg`, `contact_sheet_02_tram_zewnetrza_zajezdnia.jpg` |
| `03_STORYBOARD/` | `STORYBOARD_I_PLAN_MONTAZU.md`, `storyboard_sheet.jpg`, `frames/` (16 klatek 1920×1080 z renderu) |
| `04_WORKING_FILES/` | `build_tram_audit.py`, `prepare_layers_tram.py`, `build_soundtrack.py`, `render_animation.py`, `package_deliverables.py`, `.gitignore` (wyklucza `layers/`, `previews/`, `audio/*.wav`) |
| `05_RENDER/` | Finalny MP4 + niemy MP4 + poster JPG + `used_masters/` (8 kopii SHA-256) + `verification.json` + `PROVENANCE.json` + `PROVENANCE.md` |
| `06_REPORT/RAPORT_KONCOWY.md` | Niniejszy raport końcowy |
| `assets/media/acts/act-1/a01-e01-s01-90-nocny-tramwaj-czworka.{mp4,jpg}` + `captions.json` + `assets/data/media-manifest.json` | Publikacja filmu i postera w katalogu `catalog.html` wg `WORKFLOW.md` §8a |

**Budżet paczki Git:** suma wszystkich nowych i zmienionych plików w PR Testu 04 (łącznie z obiema kopiami MP4: test i katalog, wersją niemą oraz 8 kopiami masterów) wynosi dokładnie **103 098 649 B (103,10 MB / 98,32 MiB)** — poniżej progu **115 MB** z playbooka.

## 8. Ograniczenia i co ulepszyć w kolejnym teście

### Ograniczenia obecnego testu (uczciwie)
1. **Rozbieżność malowania wagonu w S7 (źródłowa):** żółto-czerwona burta na `scene-01` kontrastuje z kremowo-czerwoną „czwórką” w S2 i S8. Zgodnie z polityką read-only nie przemalowywano oryginału; w przyszłej paczce grafik warto dodać nowy master `scene-01` w spójnym malowaniu 1948 r. i podmienić źródło S7 przy ponownym renderze.
2. **Establishing z innego odcinka (S1):** brak osobnej planszy samej Miodowej z odc. 1 wymusił użycie `scene-16` z odc. 4; dwie małe postacie pod wiatą w tle pochodzą z tamtej sceny (w skali kadru są nieczytelne i nie kolidują z wsiadaniem w S2).
3. **Sztywna animacja postaci:** poza ramieniem Kuby (2 szarpnięcia) postacie nie mają animacji klatkowej rąk/mimiki — poruszają się jako warstwy celów z paralaksą i wspólnym kołysaniem wagonu. Chroni to twarze i kostiumy przed deformacją, ale ogranicza aktorstwo.
4. **Statyczna geometria szyb w S3–S5:** tło za oknami jest namalowane na planszy; ruch miasta czytają proceduralne smugi i wycieracze latarni w masce szkła, a nie pełne przewijanie panoramy miasta za szybą (co wymagałoby odbudowy zasłoniętego tła).
5. **Letterbox 137 px nie jest wielokrotnością 16:** wiersz 136 i 943 dzielą makroblok H.264 z aktywnym obrazem (`edge max = 51/255` przy czarnym pasie), podczas gdy zewnętrzne wiersze pasów pozostają idealnie czarne (`0/255`).

### Propozycje na kolejny test / ulepszenia (priorytety)
1. **Test 05 — `LOC-03` Dachy Pragi i panorama Warszawy (zmierzch → noc → świt, odc. 4 / 12)** albo **`LOC-05` Warsztat Kuby i kuchnia na Pradze (odc. 1–2)**: oba klastry mają duże pokrycie nowymi planszami Aktu I i naturalny łuk świetlny (wygaszanie okien miasta w `act2-ep04-street-goes-dark` → panorama → świt nad PKiN w `act3-ep12-rooftop-dawn`).
2. **Zwiększenie liczby sztywnych puppetów wielostawowych** tam, gdzie źródło ma wyraźnie odseparowane kończyny (np. gest wskazywania na antenie na dachu, podnoszenie latarki) — z tym samym buforem `extra_guard` i automatycznym testem maksymalnego kąta w 100% skali.
3. **Dwuwarstwowe odbicia w szybach:** osobna warstwa jasnych odbić latarni przesuwana szybciej niż ciemne masy budynków w masce szkła — większa iluzja prędkości bez inpaintingu tła za oknem.
4. **Wariant wnętrza z nowych 7 plansz PR #24:** `a01-e01-s01-06-the-five-aboard`, `-08-night-window-passing`, `-09-five-reflections`, `-11-river-below`, `-13-empty-car`, `-14-zosia-draws`, `-15-all-quiet` pozwalają zbudować dłuższy ciąg wnętrza „czwórki” z 1948 r. (odbicia w szybach, rzeka pod wagonem, pusty wagon); po ewentualnym dodaniu spójnego kolorystycznie mastera mostu ponowne uruchomienie `--render` + `package_deliverables.py` + `build_media.py` zajmie < 5 minut.
