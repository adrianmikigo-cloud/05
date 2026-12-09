# RAPORT KOŃCOWY — Test 05 animacji 2D „WARSAW FIVE”

**Tytuł pokazu:** *Warszawa w świetle* — **czysty pokaz zoomów i przejść (bez fabuły)**  
**Data (UTC):** 2026-12-06  
**Pull request:** [#32](https://github.com/adrianmikigo-cloud/04/pull/32)  
**Czas trwania:** **28,000 s** (672 klatki @ 24 fps) · **10 plansz `1600×672`** · **9 przejść** · **90 BPM**  
**Odtwarzacz PL/EN:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/  
**Bezpośredni MP4:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER/warsaw_five_warszawa_w_swietle_1080p24.mp4  
**Karta FILM w katalogu:** https://adrianmikigo-cloud.github.io/04/catalog.html (`act1-anim05-warszawa-w-swietle.mp4`)  
**SHA-256 finalnego MP4 (i identycznej kopii w katalogu):** `87a9420ab157a9d9a8fc72c375501db10a2a3144b33c19e21e2e7f16e2a48b84`

---

## 1. Skills / narzędzia faktycznie użyte i przetestowane (gotowe vs. blokady)

### A. Narzędzia GOTOWE — użyte w produkcji

| Narzędzie | Rola w Teście 05 | Status |
|---|---|---|
| **Python 3.11 + NumPy** (`.venv`) | Krzywe `smootherstep`, pola wagowe `H×W` (luma-wipe, mist veil, horizon band), synteza muzyki 90 BPM i foley | ✅ działa |
| **OpenCV 5.1.0 (headless)** | `warpAffine` `INTER_CUBIC` kamery i `INTER_LINEAR` ekranu, separowalny motion blur (`cv2.blur`), pełne `VideoCapture` 672 kl. | ✅ działa |
| **SciPy (`signal`)** | Filtry Butterworth SOS, własny pogłos konwolucyjny FFT (`rt60 = 2,5 s`), 4× `resample_poly` do True Peak | ✅ działa |
| **Pillow** | 2 plansze kontaktowe kandydatów (40 plansz), karta końcowa z trackingiem, 19-klatkowy arkusz storyboardu | ✅ działa |
| **FFmpeg 9.0.2 (`imageio-ffmpeg`)** | `libx264` High@L4.1 CRF 18 `slow`, `h264_metadata` VUI, `trace_headers` SPS, AAC 256k, `-f null -`, `ebur128=peak=true` | ✅ działa |
| **`tools/build_media.py` + `catalog.js`** | Publikacja kopii MP4 + postera JPG (`act1-anim05-warszawa-w-swietle`) jako karta **FILM** w katalogu | ✅ działa |
| **`check_assets.mjs`, jsdom E2E, `git`/`gh`** | Walidacja galerii, testy UI PL/EN, PR → merge → GitHub Pages | ✅ działa |

### B. Narzędzia NIEDOSTĘPNE — przyczyna i konsekwencja

| Narzędzie | Przyczyna blokady | Konsekwencja |
|---|---|---|
| **AI Image-to-Video / generatory klatek AI** | Brak API w sandboxie + wymóg zachowania oryginalnego malowania bez deformacji | Nieużywane; 100% pikseli z 10 masterów repo |
| **GPU / CUDA / Blender / After Effects** | 2 vCPU, ~3,9 GB RAM, brak GPU i aplikacji DCC w obrazie systemu | Cały pokaz (672 kl. 1080p + x264 `slow`) wyrenderowany na CPU w **99,0 s** |
| **Systemowy `ffmpeg` / systemowy `pip`** | Brak w PATH; PEP 668 | `.venv` + FFmpeg z `imageio_ffmpeg` |
| **TTS / sample zewnętrzne** | Brak silnika TTS i biblioteki sampli; dźwięk ma podkreślać rytm i światło, nie dialog | Autorska synteza NumPy/SciPy (seed `905`) |

## 2. Dostępne możliwości animacyjne przetestowane w tym trybie

Test 05 pokazuje, że **bez wycinania warstw i bez AI** można uzyskać mocny efekt motion-designu wyłącznie z gotowych ilustracji:

1. **Kamera `smootherstep` (`6t⁵−15t⁴+10t³`):** aksamitny start i hamowanie najazdów/cofnięć (brak szarpnięcia prędkości na końcach ruchu, które daje zwykły lerp, i gładsze niż `smoothstep` drugiej pochodnej).
2. **`anchor_glide` — match-zoom na wspólnym elemencie:** automatyczne wyrównanie w przestrzeni ekranu dwóch punktów kotwiczących z obu plansz w środku przejścia (`w = 0,5`) z dokładnie wyliczonym overscanem. Dzięki temu **iglica PKiN ze schodów „Patelni” przechodzi w tarczę zegara z lotu ptaka**, **neon przechodzi w okno piekarni**, a **mapa na stole przechodzi w ulice pod wodą Wisły** bez efektu „pływania” dwóch obrazów.
3. **Zoom-through z rozmyciem radialnym:** 5-próbkowy blur wzdłuż promieni od punktu zbiegu daje wrażenie przelotu kamerą z tunelu metra w oś ruchomych schodów.
4. **Whip-pan z gwarancją pokrycia kadru:** poziome przesunięcie `±300 px` + separowalny motion blur do `47 px` + automatyczny overscan `s = W/(W − 2|dx|)·1,02` — dynamiczne przejście bez czarnych pasków na krawędziach.
5. **Rozpuszczenia sterowane luminancją i przestrzenią:** luma-wipe (jasne partie nowej planszy wchodzą najpierw), zasłona mgły od dołu kadru, gaussowski pas poświaty na horyzoncie oraz bloom w trybie `screen` tylko w 16-klatkowym oknie przejścia.
6. **Ścisłe sprzężenie z muzyką 90 BPM:** `16 klatek = 1 beat` przekłada strukturę taktu 4/4 bezpośrednio na montaż — każde przejście trwa dokładnie jedną ćwierćnutę i ma szczyt na ósemce.

## 3. Ile grafik przeanalizowano i co wykryto

- **Repo w chwili audytu:** **843 pliki mediów** w `assets/**`, w tym **292 mastery** PNG/JPG (bez pochodnych WebP).
- **Przejrzane na planszach kontaktowych:** **40 kandydatów** (`contact_sheet_01` — 10 wybranych; `contact_sheet_02` — 30 pozostałych).
- **Kolizje z wcześniejszymi testami:** zaindeksowano **23 plansze** użyte w Testach 01–04; **nakładanie = 0/10** (każda plansza Testu 05 jest nowa w animacji).
- **Uwagi źródłowe:** ponieważ fabuła była celowo pominięta, plansze różnią się porą dnia, pogodą i obecnością/strojami postaci (zimowe kurtki i dorosły przy stole w S7, czwórka z tyłu w S10). Różnice zachowano bez retuszu i opisano w uzasadnieniu wyboru.

## 4. Które grafiki wybrano i dlaczego

Pełne uzasadnienie: [`01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md`](../01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md) · dane i SHA-256: [`selected_shots.json`](../01_SOURCE_SELECTION/selected_shots.json).

| Ujęcie | Plansza źródłowa | Rola plastyczna |
|---|---|---|
| **S1** | `assets/img/keyframes/keyframe-21-metro-last-train-gone.png` | Turkusowe podziemie, czerwone światła i mocny zbieg perspektywy |
| **S2** | `assets/img/keyframes/keyframe-06-the-escalator.png` | Symetria jednopunktowa + złota taśma sufitu (kontynuacja przelotu) |
| **S3** | `assets/img/keyframes/keyframe-24-steps-into-the-patelnia.png` | Wyjście na powietrze: schody, czerwone „M”, PKiN, smuga światła |
| **S4** | `assets/img/keyframes/keyframe-04-the-clock-face.png` | Powietrzny detal tarczy PKiN nad morzem świateł; zmiana skali |
| **S5** | `assets/img/locations/location-neon-courtyard-praga.png` | Szczyt kontrastu barwnego: magenta/cyjan po bursztynie |
| **S6** | `assets/img/keyframes/keyframe-12-the-midnight-bakery.png` | Intymne ciepłe okno w chłodnej ulicy; wyciszenie po neenie |
| **S7** | `assets/img/keyframes/keyframe-07-the-first-snow.png` | Zimowy błękit dachów + złota mapa w prawym dolnym rogu |
| **S8** | `assets/img/keyframes/keyframe-11-the-fog-on-the-vistula.png` | Pastelowa mgła i złote ulice pod wodą (lustro kompozycji S7) |
| **S9** | `assets/img/keyframes/keyframe-09-the-antenna-forest.png` | Czarne sylwetki anten i ptaki na ognistym zachodzie |
| **S10** | `assets/media/acts/act-3/act3-ep12-rooftop-dawn.png` | Kulminacja światłem: brzoskwiniowo-złoty świt nad panoramą z PKiN |

## 5. Zastosowane techniki obrazu, montażu i dźwięku

### Obraz i montaż (9 przejść × 16 klatek)
1. **T12 (f64–80, 3,00 s):** zoom-through metro → ruchome schody (`anchor_glide`, radial blur 5 próbek, warm bloom).
2. **T23 (f128–144, 5,67 s):** luma-wipe z taśmy sufitu w niebo i smugę „Patelni” (`wb = smoothstep_np` na polu `w + 0,50·(lum_b − lum_a) + sweep`).
3. **T34 (f192–208, 8,33 s):** match-zoom PKiN (`anchor_glide` na zegarach + radial blur 3 próbki + gold bloom).
4. **T45 (f256–272, 11,00 s):** whip-pan L→R (`±300 px`, motion blur `3→47→3 px`, automatyczny overscan + flash bursztyn/magenta).
5. **T56 (f320–336, 13,67 s):** counter-zoom neon ↔ okno piekarni (`anchor_glide`, ciepły bloom).
6. **T67 (f384–400, 16,33 s):** zasłona chłodnej mgły od dołu kadru (przestrzenny front `scr_y` + cool screen light).
7. **T78 (f448–464, 19,00 s):** match-dissolve mapa na stole ↔ ulice pod wodą (`anchor_glide` + luma-weighted blend + złoty bloom w prawym dolnym rogu).
8. **T89 (f512–528, 21,67 s):** match na horyzoncie (gaussowski pas na `y=0,43·H` + brzoskwiniowa poświata).
9. **T910 (f576–592, 24,33 s):** zachód → świt (`anchor_glide` na słońcu, bloom `0,30`, przejście z najazdu w cofnięcie).

Finiszer: delikatna winieta (`≤ 9 %` w narożach), subtelne ziarno `0,95/255`, letterbox `137 px` (`0/255`), karta końcowa `WARSAW FIVE / WARSZAWA W ŚWIETLE` (`f644–671`). **Zero napisów na ilustracjach i zero znaku wodnego.**

### Dźwięk (proceduralny, 90 BPM, seed `905`)
- **Harmonia:** `Dm(add9)` (metro/schody) → `Bbmaj9` („Patelnia”/zegar) → `Gm9` (neon) → `Bbmaj9` (piekarnia/śnieg) → `Fmaj9` (Wisła/zachód) → rozwiązanie **`D-dur(add9)`** na świt (`F#3` od taktu 10).
- **Rytm:** miękki puls sub na 1. i 3. nucie taktu (co 64 i 192 kl.), arpeggia ćwierćnutowe fortepianu z filcem (motyw 5 nut przekształcany do D-dur).
- **Foley przejść (szczyt na `f = 64k + 8`):** niski powiew tunelu (T12), szklane dzwonki luma-wipe (T23), **zegarowy dzwon PKiN** (T34), panoramiczny whip powietrza R→L (T45), wygaszany brzęk neenu w ciepły ton (T56), wysoki chłodny szum śniegu (T67), kropla + szklane arpeggio wody (T78), ciepły oddech horyzontu (T89), narastający rozbłysk świtu i dzwon D-dur (T910).
- **Mastering:** iteracyjna kalibracja z miękkim kolanem limitera dotykającym wyłącznie górnych ~1,2 dB szczytów — zachowuje LRA `5,0 LU` przy trafieniu w −15,2 LUFS i TP ≤ −1,9 dBTP.

## 6. Co faktycznie wyrenderowano i jak zweryfikowano

### Parametry pliku

| Parametr | Wartość |
|---|---|
| Finalny MP4 | `05_RENDER/warsaw_five_warszawa_w_swietle_1080p24.mp4` — **22 890 833 B** (21,83 MiB) |
| SHA-256 MP4 | `87a9420ab157a9d9a8fc72c375501db10a2a3144b33c19e21e2e7f16e2a48b84` |
| Wersja niema | `05_RENDER/warsaw_five_warszawa_w_swietle_1080p24_silent.mp4` — **21 983 401 B**, SHA-256 `3c3108be5bbb44b169bb3a52a9c3dad14159a1710a618b6aa1585c23a28dd06c` |
| Kopia katalogowa (`WORKFLOW.md` §8a) | `assets/media/acts/act-1/act1-anim05-warszawa-w-swietle.mp4` + `.jpg` — **SHA-256 identyczny z masterem** |
| Rozdzielczość / FPS | **1920×1080 @ 24,000 fps** (aktywne `1920×806` + letterbox `137 px`) |
| Wideo | **H.264 High@L4.1**, `yuv420p` (`tv, bt709`), CRF **18**, preset `slow`, GOP 48, `6278 kb/s` |
| Audio | **AAC-LC 48 kHz stereo 256 kb/s** |
| Czas renderu (672 kl. + x264 + VUI + mux) | **99,0 s** na 2 vCPU |

### Weryfikacja wykonawcza ([`verification.json`](../05_RENDER/verification.json))

1. **FFmpeg null-decode:** `exit 0`, pusty `stderr`; **OpenCV:** `672/672` klatek `1920×1080 @ 24,000 fps`.
2. **SPS VUI z bitstreamu (`trace_headers`):** `profile_idc=100`, `level_idc=41`, `video_signal_type=1`, `colour_description=1`, `colour_primaries=1`, `transfer_characteristics=1`, `matrix_coefficients=1` (**BT.709**).
3. **Letterbox:** zewnętrzne pasy (`16:120`, `960:1064`) **`max = 0/255`**; brzeg makrobloku 16×16 przy wierszu 136/943 `max = 71/255`.
4. **Brak czarnych brzegów w ruchomych przejściach:** **153/153 klatek** okien przejść ma średnią jasność skrajnych 2 px aktywnego obrazu `> 3/255` (whip-pan i anchor_glide nigdy nie odsłaniają krawędzi).
5. **MAE koloru vs 10 bezstratnych PNG (po 1 z każdego ujęcia):**

   | Klatka | f32 (S1) | f104 (S2) | f168 (S3) | f232 (S4) | f296 (S5) | f360 (S6) | f424 (S7) | f488 (S8) | f552 (S9) | f614 (S10) | **MAX** |
   |---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
   | MAE `/255` | 1,760 | 1,808 | 1,872 | 1,941 | 1,764 | 1,900 | 2,289 | 1,838 | 1,876 | 1,753 | **2,289 < 3,000** |

6. **Ruch:** mediana różnicy międzyklatkowej `4,9175/255` (max `28,3701` w whip-panie T45). Zamrożenia wyłącznie `f658–667` (statyczna karta końcowa na czerni).
7. **Głośność finalnego AAC (`ebur128=peak=true`):** **I = −15,2 LUFS**, **True Peak = −1,9 dBTP**, **LRA = 5,0 LU**.
8. **Read-only `assets/`:** 0 zmodyfikowanych/usuniętych obrazów lub filmów; 10/10 kopii w `used_masters/` ma SHA-256 zgodne z oryginałami; w `act-1/captions.json` zweryfikowano programowo, że **żaden wcześniejszy wpis nie uległ zmianie** (dodano tylko klucz `act1-anim05-warszawa-w-swietle`).

## 7. Gdzie zapisano pliki

- **Online:** [odtwarzacz PL/EN](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER/warsaw_five_warszawa_w_swietle_1080p24.mp4) · [wersja niema](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER/warsaw_five_warszawa_w_swietle_1080p24_silent.mp4) · [katalog](https://adrianmikigo-cloud.github.io/04/catalog.html) · [ten raport](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/06_REPORT/RAPORT_KONCOWY.md)
- **W repo (`ANIMATION_TEST/05-warszawa-w-swietle/`):**
  - `index.html` — dwujęzyczny odtwarzacz z **19 rozdziałami** (10 ujęć + 9 przejść),
  - `01_SOURCE_SELECTION/` — `showcase_audit.json`, `selected_shots.json`, `UZASADNIENIE_WYBORU.md`,
  - `02_CONTACT_SHEETS/` — 2 plansze kontaktowe (10 wybranych + 30 kandydatów),
  - `03_STORYBOARD/` — `STORYBOARD_I_PLAN_MONTAZU.md`, `storyboard_sheet.jpg`, `frames/` (19 klatek 1920×1080),
  - `04_WORKING_FILES/` — 4 skrypty produkcyjne + `.gitignore` (`previews/`, `audio/*.wav`),
  - `05_RENDER/` — MP4 + niemy MP4 + poster + `used_masters/` (10 szt.) + `verification.json` + `PROVENANCE.{json,md}`,
  - `06_REPORT/RAPORT_KONCOWY.md` — niniejszy raport.
- **Katalog:** `assets/media/acts/act-1/act1-anim05-warszawa-w-swietle.{mp4,jpg}`, dopisany klucz w `act-1/captions.json`, zregenerowany `assets/data/media-manifest.json`.

**Budżet paczki Git:** pierwszy render w CRF 17 dawał `119,05 MB` (> 115 MB dziesiętnie z powodu trzech kopii strumienia wideo i 10 masterów), dlatego wideo przeliczono do **CRF 18**. Finalna paczka wynosi dokładnie **106 871 181 B (106,87 MB / 101,92 MiB)** (poniżej progu **115 MB**).

## 8. Ograniczenia i co ulepszyć w kolejnym teście

### Ograniczenia obecnego pokazu (uczciwie)
1. **Brak paralaksy wewnątrz plansz:** to świadoma konsekwencja briefu (*„same efekty zoom i przejścia”*) — kamera porusza całą płaszczyzną obrazu naraz, więc przy dużych najazdach (`z ≈ 1,17`) brakuje względnego przesunięcia 1. planu względem tła znanego z Testów 03–04. Zaletą jest zerowe ryzyko szwów i pełna czystość malowania.
2. **Interpolacja upsamplingu `1,2× · z`:** przy najmocniejszych najazdach (`1,2 × 1,185 ≈ 1,42×` z `1600×672`) obraz jest interpolowany bicubic — nie powstają nowe detale, a ziarno `0,95` i ruch maskują miękkość.
3. **Rozmycia tylko w oknach przejść:** radial blur i motion blur są proceduralnym przybliżeniem 2D (5 próbek / separowalny box blur), nie symulacją optyczną 3D; w połowie whip-panu obraz jest celowo mocno rozmyty.
4. **Skokowy kontekst postaci:** kolejne plany nie zachowują ciągłości garderoby ani liczby osób — zgodnie z założeniem *„fabuła nieważna”*, ale przy oglądaniu pod kątem narracji jest to widoczne (np. S7 → S8 → S9 → S10).

### Propozycje na kolejny krok (Test 06)
1. **Wariant „2.5D zoom” na 5–6 najlepszych planszach:** połączyć przejścia z Testu 05 z delikatną 2–3-planową separacją głębi (jak w Teście 03/04) — match-zoom na PKiN lub mapie zyska wtedy także paralaksę wnętrza kadru.
2. **SIFT-assisted auto-anchor:** zamiast ręcznie wpisywanych punktów kotwiczących `(x, y)` dobierać kotwice przejść automatycznie z lokalnych dopasowań SIFT (np. iglica PKiN S3↔S4, okna, latarnie) z fallbackiem do ręcznej kotwicy, gdy `inliers < 25`.
3. **Optical-flow smearing w whip-panie:** zamiast liniowego box blura użyć akumulacji 7 podprzesunięć z wagami gaussowskimi — gładsze smugi światła w połowie szczytu bez twardszych pasm boxa.
4. **Nowe 7 wnętrz „czwórki” z PR #24:** są idealne na czysty, spójny wizualnie pokaz zoomów po drewnianym wagonie (symetrie ławek, odbicia w szybach, latarnie) z przejściami `anchor_glide`.
