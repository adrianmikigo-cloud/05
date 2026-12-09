# RAPORT KOŃCOWY — Test 03 animacji 2D/2.5D „WARSAW FIVE”

**Tytuł roboczy:** Stadion Narodowy / Druga mapa (odc. 5, 8–10 · Akt 3 „Druga mapa”)  
**Klaster:** `LOC-02` — Stadion Narodowy nocą → świt  
**Data wykonania i weryfikacji:** 2026-12-06 (UTC)  
**Playbook:** [`../../../ANIMATION_WORKFLOW.md`](../../../ANIMATION_WORKFLOW.md)  
**Poprzedni test:** [Test 01 — Pokój map](../../06_REPORT/RAPORT_KONCOWY.md) (PR #13) · Playbook zapisany w PR #15  
**Status:** **WYRENDEROWANO, ZWERYFIKOWANO WYKONAWCZO I OPUBLIKOWANO NA GITHUB PAGES**

---

## 1. Skills / narzędzia faktycznie użyte i przetestowane (gotowe vs. blokady)

### A. Narzędzia GOTOWE — przetestowane i użyte w produkcji

| Narzędzie | Wersja / środowisko | Rola w Teście 03 |
|---|---|---|
| Python + izolowane `.venv/` | Python 3.11, `.venv/` w `.git/info/exclude` | Cały pipeline produkcyjny (systemowy `pip` zablokowany przez PEP 668 — obejście z Testu 01) |
| `opencv-python-headless` | 5.1.0 (z modułem SIFT) | SIFT+RANSAC kontroli shared-plate, GrabCut masek sylwetek, morfologia/floodFill, `warpAffine`, pełne dekodowanie OpenCV |
| `numpy` / `scipy` | NumPy + `scipy.signal` (w `.venv`) | Macierze kamery multiplane, splajny Catmull-Rom błysku mapy, synteza muzyki/foley, filtry Butterwortha, FFT reverb, resampling 4× do pomiaru True Peak |
| `imageio-ffmpeg` (FFmpeg) | FFmpeg 9.0.2 (`libx264`, `aac`, `h264_metadata`, `ebur128`) | Smoke test na starcie, enkodowanie H.264 High CRF 16, wpisanie pełnego VUI BT.709, mux AAC 256k, pełny null-decode i pomiar `ebur128=peak=true` |
| `Pillow` + DejaVu Sans | `/usr/share/fonts/truetype/dejavu/DejaVuSans{,-Bold}.ttf` | Karta końcowa, opisy contact sheets i plansza storyboardu (poprawne polskie znaki) |
| `git` / `gh` / Node.js | Git + GitHub CLI, Node (`tools/check_assets.mjs`, E2E jsdom) | Kontrola read-only `assets/**`, walidacja repo, PR → merge → GitHub Pages |

### B. Narzędzia NIEDOSTĘPNE — z dokładną przyczyną i rodzajem blokady

| Narzędzie / funkcja | Rodzaj blokady | Konsekwencja i decyzja |
|---|---|---|
| Generatywne AI Image-to-Video (Runway / Kling / Luma / Veo / lokalne modele DiT) | **Konto/usługa + sprzęt:** brak kluczy API i zewnętrznych usług I2V w sandboxie; brak GPU (2 rdzenie CPU, 3,9 GB RAM) | Nie użyto I2V. Zgodnie z guardrailami playbooka całość złożono deterministycznie z istniejących plansz bez deformacji twarzy, dłoni i kostiumów |
| Lokalny `generate_image` do nowych plansz | **Zakaz użytkownika i playbooka (§1.2)** | Zero nowych ilustracji — nawet gdy dostępne narzędzie generuje obrazy, nie wolno go używać do plansz testu |
| Systemowy `pip install` | **Uprawnienia/środowisko:** PEP 668 (externally-managed-environment) | Użyto lokalnego `.venv/` (wykluczonego z Git) |
| Systemowe `ffmpeg` / `blender` / `gimp` / `sox` | **Instalacja/pakiety:** brak binariów w obrazie sandboxa | Zastąpione `imageio_ffmpeg`, OpenCV/Pillow oraz syntezą SciPy |
| Synteza mowy TTS (dialogi: „Odtwórz jeszcze raz…”, „Ja nie trzymam pióra”) | **Usługa/brak modelu TTS** w sandboxie + zakaz napisów na planszach (§6 playbooka) | Bez sztucznego głosu: wątek śladu 41 i pióra poprowadzono obrazem, montażem i foley (kaseta PLAY/STOP, wow/flutter i przewijanie taśmy, błysk pióra, uniesione dłonie Zosi w S7) |
| `tests/e2e.mjs` — twarda ścieżka `jsdom` z `/home/user/01/...` | **Środowisko:** ścieżka po innym workspace | Obejście z Testu 01: tymczasowy `npm install --prefix /tmp/e2e_node jsdom` i uruchomienie kopii testu z poprawionym importem (usuwanej po teście) |

---

## 2. Dostępne możliwości animacyjne w tym środowisku (co realnie działa)

1. **Kamera multiplane 2.5D na pojedynczych i wielowarstwowych planszach:** płynne push-in, pull-back, crane i boczny dolly z niezależnymi płaszczyznami głębi `p ∈ [0,88; 1,00]`.
2. **Separacja „fringe-cel nad oryginalną planszą” (nowa, szybsza metoda w Teście 03):** zamiast inpaintowania dużych obszarów pod postaciami każdy cel zachowuje oryginalne RGB całej planszy i nieprzezroczysty pas ochronny wyliczony z **dokładnego maksymalnego przesuwu różnicowego** między `p_fg` a `p_bg`. Daje to **bitową zgodność w spoczynku (`MAE = 0,0000/255`, `max = 0,00/255` na wszystkich 7 ujęciach warstwowych)** i brak duchów w skrajnej paralaksie.
3. **Sztywny 2D puppet na odseparowanym fragmencie:** ramię Wiktora z latarką w S6 obraca się o `±1,0°` wokół barku `(305, 24)`; snop światła i poświata soczewki są warpowane **tą samą macierzą z rotacją**, więc wiązka nie odrywa się od latarki, a statyczny tułów/nogi nie odchodzą od krawędzi kadru.
4. **Mikro-oddechy postaci `≤ 0,50 px`** w skali mastera (S2, S3, S5: `0,35 px`; S7, S8: `0,50 px`), z różnymi fazami; w S4 i S6 celowo `0 px`, aby dłonie oparte o balustradę i mapę nie ślizgały się po podporze.
5. **Proceduralne FX 2D osadzone w malowaniu:** fala świetlna biało-czerwonej fasady (modulowana luminancją oryginału — ciemne maszty nie jaśnieją), migotanie okien miasta z polem fazowym, muszla odbić na Wiśle, fale na mokrym betonie, drobiny kurzu/iskier z głębią, rozbłyski łuku i miski, błysk pióra biegnący po splajnie Catmull-Rom wzdłuż namalowanej linii mapy, fala energii wzdłuż złoto-błękitnych ulic na posadzce (LUT fazowa), wskaźnik PLAY przy dłoniach Niny, jaśniejący horyzont świtu i wygaszanie świateł okien.
6. **Dowód geometryczny granic kadru:** funkcja prawego brzegu kadru `x_right(p) = 800 + [z·p·(tx−800) + 800] / [1 + (z−1)·p]` jest monotoniczna względem `p` i dla `p=0` równa dokładnie `1600`. Warunek `tx ± 800/z ⊆ [0,1600]` oraz `ty ± 336/z ⊆ [0,672]` dla `p=1,0` gwarantuje więc zawieranie **dla każdej głębi `p ∈ [0,1]`**, a wypukłość `800/z` gwarantuje zawieranie także dla każdej interpolowanej klatki pośredniej. Sprawdzane asercją w każdej z 672 klatek.
7. **Synteza oryginalnej ścieżki audio i rendering w akceptowalnym czasie CPU:** pełne 672 klatki 1080p (z enkodowaniem `libx264 -preset slow -crf 16`) wyrenderowało się w **181 s** na 2 rdzeniach dzięki przyciętym celom `uint8` i warpowaniu wyłącznie w aktywnym ROI.

---

## 3. Ile grafik przeanalizowano i co wykryto

Audyt wykonano ponownie od zera skryptem `build_stadium_audit.py` na **całym katalogu `assets/`** (stan repo na dzień 2026-12-06):

- **751 plików mediów** w `assets/` — **750 grafik** (Test 01 analizował 662) + **1 MP4** z równoległego Testu 02:
  - **220 PNG** (w tym kopia `act1-e01-s01-05-the-unmapped-bridge.png` dodana w `assets/media/` przez PR #16),
  - **1 JPG referencyjny** (`assets/img/reference/reference-national-stadium-aerial.jpg`, 1920×803),
  - **528 pochodnych WebP**,
  - **1 SVG** (`assets/favicon.svg`),
  - **1 MP4** (`assets/media/acts/act-1/act1-e01-s01-05-the-unmapped-bridge.mp4`).
- **221 masterów (PNG + JPG referencyjny)** wobec **178 w Teście 01** → przybyło **+43 nowe mastery** (`keyframe-11..25` oraz nowe kadry odc. 1–3: `a01-e01-s01`, `act1-e01-s01-05`, `a01-e01-s13`, `a01-e02-s02`, `a01-e02-s14`, `a01-e03-s08`, `a01-e03-s15` itd. — pełna lista w `stadium_cluster_audit.json` → `new_masters_since_test01`).
- **Klaster Stadionu Narodowego (`LOC-02`):** **19 plików** szczegółowo zinwentaryzowanych (SHA-256, dHash 256-bit, wymiary, średni RGB, udział czerwieni fasady, liczba punktów SIFT):
  - 14 plansz ilustracyjnych `1600×672` (lokacje, sceny, kadry aktów 2–3, keyframe 20, concept-art panoramy),
  - 2 plansze rekwizytów/konstrukcji `1408×768` (bilet z 1998 r., masyw reflektorów),
  - 1 studium referencyjne splotu fasady `1408×768` i 1 fotografia referencyjna z lotu ptaka `1920×803`.
- **Duplikaty:** **0** grup dokładnych duplikatów SHA-256 i **0** par near-duplicate (`dHash256 ≤ 32`).
- **Wspólne plansze (shared plate):** **0 par**. Prefiltr HSV + SIFT oraz **kontrolny pełny skan SIFT+RANSAC bez prefiltra** na 9 głównych kandydatach nie potwierdził żadnej pary o wspólnym tle. Najwyższy wynik (`scene-10` ↔ `act3-ep10-second-map-floor`: 51/107 inlierów) odrzucono, bo dopasowanie na powtarzalnych filarach miało anizotropową skalę `1,134 × 1,295` — czyli fałszywą homografię na powtarzalnej architekturze.
- **Decyzja montażowa wynikająca z audytu:** w przeciwieństwie do Testu 01 (gdzie para `scene-06` ↔ `act2-group-map-room` miała 74/74 inliery) w Teście 03 **nie wolno było robić morfingu/dissolve’u SIFT między planszami**. Zastąpiono go 5 rozpuszczeniami motywowanymi światłem na wspólnej osi kompozycyjnej.
- Wygenerowano i obejrzono wizualnie **2 opisane contact sheets** klastra (`02_CONTACT_SHEETS/contact_sheet_01_stadion_plansze_glowne.jpg` — 10 plansz głównych; `contact_sheet_02_stadion_dach_koncept_rekwizyty_ref.jpg` — 9 plansz dachu, konceptu, rekwizytów i referencji).

---

## 4. Które grafiki wybrano i dlaczego

Wybrano autonomicznie **8 masterów `1600×672`** tworzących jeden ciąg przyczynowo-skutkowy w obrębie Stadionu Narodowego (odc. 5 → 8/9 → 10):

| Ujęcie | Plik źródłowy (`assets/…`) | Odc. | Funkcja w łuku 28 s |
|---|---|---:|---|
| **S1** | `img/locations/location-national-stadium-night.png` | 5/9 | **Establishing:** nocny lot nad Wisłą i mostem ku rozświetlonej misce stadionu |
| **S2** | `img/scenes/scene-17-the-stadium-gate.png` | 5 | **Wejście:** podejście pod biało-czerwoną fasadę do otwartej Bramy 7 (z taśmy Niny) |
| **S3** | `media/acts/act-2/act2-ep09-stadium-tunnel.png` | 9 | **Przejście:** piątka z tyłu w tunelu płyty, wjazd w oślepiający łuk wyjścia |
| **S4** | `img/scenes/scene-10-under-the-stadium.png` | 9 | **Zmiana perspektywy / skala:** odsłonięcie miski znad betonowej balustrady (crane/pull-back) |
| **S5** | `img/scenes/scene-11-the-empty-seats.png` | 8 | **Plan aktorski z twarzami:** Nina i Antek odsłuchują ślad 41 na pustych trybunach |
| **S6** | `img/scenes/scene-12-the-second-map.png` | 10 | **Rekwizyt kluczowy:** Zosia i Antek nad drugą mapą w świetle latarki Wiktora; błysk pióra |
| **S7** | `media/acts/act-3/act3-ep10-second-map-floor.png` | 10 | **Kulminacja:** Zosia z uniesionymi dłońmi nad świetlną siatką ulic na mokrym betonie |
| **S8** | `media/acts/act-3/act3-group-stadium-dawn.png` | 10/12 | **Finał:** piątka na murawie o świcie wobec panoramy z PKiN → karta końcowa |

Pełne uzasadnienie, uwagi continuity i lista 11 rozważanych, ale nieużytych plików: [`../01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md`](../01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md) oraz [`../01_SOURCE_SELECTION/selected_shots.json`](../01_SOURCE_SELECTION/selected_shots.json).

---

## 5. Zastosowane techniki animacji, montażu i dźwięku

### Obraz i warstwy
- **34 odseparowane cele RGBA** w ujęciach S2–S8 (S2: 4 postacie; S3: 5; S4: 5 postaci + balustrada; S5: Nina i Antek; S6: Zosia+Antek+mapa, tułów Wiktora, ramię z latarką; S7: 6 postaci; S8: 5 postaci) + **S1** jako plansza lotnicza z FX świetlnymi.
- **Maski:** rozszerzone poligony okluzji + głębokie rdzenie `GrabCut` (5–6 iteracji), domknięcie morfologiczne 5×5, usunięcie drobnych komponentów `<150 px`, wypełnienie dziur `floodFill`. W przypadkach o twardym konturze (betonowa balustrada w S4, ramię/tułów Wiktora w S6) użyto dokładnych poligonów z featherem 3–3,5 px, żeby nie utracić rozświetlonej soczewki latarki.
- **Pasmo ochronne zamiast inpaintu:** dla każdego cela policzono w 9 próbkach krzywej kamery maksymalny przesuw różnicowy `‖F_fg(X) − F_bg(X)‖ / 1,2` (od 7 do 37 px mastera) i dodano dilatację `ceil(shift) + 3 px`. Kopia obiektu na oryginalnej planszy pod spodem zawsze zostaje ukryta pod nieprzezroczystym rdzeniem cela — stąd brak duchów i brak rozmazanego inpaintu.
- **Optymalizacja `Cel`:** cele są przycinane na dysku/ładowaniu do ramki alfa i trzymane jako `uint8`; `over_cel` warpuje tylko docelowe ROI. Test regresji #1 z playbooka: **ROI vs pełnoklatkowy warp = `0,00000/255`** (bitowa zgodność, także z rotacją puppetu).
- **Przycięcie obrazu:** aktywne `1920×806` (dokładnie `1,2×` z `1600×672`, proporcja `2,381:1`), bez kadrowania boków przy `z=1` i bez rozciągania; letterbox `137 px` góra/dół w `1920×1080`.

### Montaż (8 ujęć + 5 przejść świetlnych + 2 cięcia na foley)
1. `S1 → S2` (f86, 3,583 s): **twarde cięcie** z lotu na poziom oczu, zsynchronizowane z trzaśnięciem zamka bariery Bramy 7.
2. `T23 S2 → S3` (f154–169, 16 kl., środek 6,75 s): **rozpuszczenie na wspólnej osi ciepłego portalu** — drzwi Bramy 7 `(805,425)` → łuk tunelu `(800,290)`; ciągła krzywa kamery w obu ujęciach.
3. `T34 S3 → S4` (f239–256, 18 kl., środek 10,33 s): **rozbłysk łuku tunelu → poświata boiska za balustradą**; identyczna kolejność 5 postaci od lewej utrzymuje kierunek ruchu.
4. `S4 → S5` (f331, 13,792 s): **twarde cięcie na klik PLAY magnetofonu** — Nina w panterce i pomarańczowych słuchawkach jako kotwica kostiumowa między ujęciami.
5. `T56 S5 → S6` (f412–427, 16 kl., środek 17,50 s): **przewinięcie taśmy („odtwórz jeszcze raz”) → ciepło latarki na drugiej mapie**.
6. `T67 S6 → S7` (f494–511, 18 kl., środek 20,92 s): **blask ulicy na mapie → świetlna siatka ulic na posadzce**; wspólna architektura filarów i czarnej balustrady po prawej.
7. `T78 S7 → S8` (f576–589, 14 kl., środek 24,25 s): **noc → świt**: ciepła fala przechodzi od posadzki ku horyzontowi nad murawą.
8. `Outro` (f634–671): wygaszenie obrazu (26,42–27,17 s), karta `WARSAW FIVE / ODC. 5, 8–10 · DRUGA MAPA` (fade-in f644–660, hold do f666, wygaszenie f666–671).

### Dźwięk (proceduralny, zero sampli i zero TTS)
- **Muzyka:** motyw 5 nut z Testu 01 (`D4–F4–A4–C5–E5`) na filcowym pianinie + ewoluujący pad (`Dm(add9)` nocą → otwarty akord łuku → zawieszone `Gm/D` pod śladem 41 → `Bbmaj7` pod drugą mapą → rozwiązanie **`D-dur` z `F#` o świcie**) + szklane dzwonki biegnące z błyskiem pióra i arpeggio siatki ulic.
- **Foley i przestrzeń (3 osobne pogłosy FIR: plac `0,9 s`, tunel `2,2 s`, miska `3,6 s`):** wiatr znad Wisły, przydźwięk 100/200 Hz fasady, zamek bariery (3,583 s), 13 mokrych kroków przechodzących z pogłosu placu w betonowy tunel, buczenie świetlówek, krople, powiewy rozbłysków (10,33 s i 20,92 s), klik PLAY (13,792 s) i STOP (17,25 s), szum taśmy, wow & flutter z „wymazywaniem” nagrania miejskiego (bez mowy), dwa odwrócone dźwięki na taśmie, przewijanie (16,95–17,35 s), klik latarki (17,042 s), szelest papieru (17,45 s i 19,10 s), poranny wiatr na murawie.
- **Miks:** delikatny ducking muzyki pod zamkiem, PLAY i rozbłyskami; łuk głośności wzrasta w drugiej połowie (okna 2 s RMS: od −23,2 dBFS w napięciu taśmy 14–16 s do −14,6…−15,8 dBFS w 20–28 s — brak „siadania” drugiej połowy); limiter miękki `tanh` + normalizacja do **−1,8 dBTP** (pomiar 4× oversampling przed AAC).

---

## 6. Co faktycznie wyrenderowano i jak zweryfikowano plik wynikowy

### Parametry renderu

| Parametr | Wartość |
|---|---|
| Plik finalny | `05_RENDER/warsaw_five_stadion_druga_mapa_1080p24.mp4` |
| Rozmiar | **30 698 940 B** (29,28 MiB) |
| Czas / klatki | **28,000 s · 672 klatki @ 24,000 fps** (stały klatkaż) |
| Obraz | `1920×1080` (aktywny obraz `1920×806` + letterbox `137 px` góra/dół) |
| Wideo | H.264 / AVC **High@L4.1**, `libx264 -preset slow -crf 16`, `yuv420p`, GOP 48, `+faststart`, ~8,51 Mb/s |
| Kolor | **Pełny BT.709** (`bt709/bt709/bt709`) zarówno w **SPS VUI H.264** (przez `h264_metadata`), jak i w kontenerze MP4 |
| Audio | **AAC-LC 48 000 Hz stereo, 256 kb/s** (zmierzone 257 kb/s) |
| Finishing | Winieta 12% + subtelny dither/ziarno `±1,10` przeciw bandingowi 8-bit 4:2:0 |
| Znak wodny / napisy na planszach | **Brak** — typografia wyłącznie na karcie końcowej |
| SHA-256 MP4 | `f1418458a58f815bddd503ba8f655a8736f59beba01323e1f1f375ec15c89a9f` |

### Weryfikacja wykonawcza (nie tylko „plik istnieje”)

Wszystkie testy wykonano na **finalnym MP4 po muxie AAC i po dopisaniu VUI** (`package_deliverables.py` → [`../05_RENDER/verification.json`](../05_RENDER/verification.json)):

- **Pełne dekodowanie FFmpeg:** `ffmpeg -v error -i final.mp4 -f null -` → **`exit 0`**, pusty `stderr` (zero uszkodzonych pakietów wideo i audio).
- **Pełne dekodowanie OpenCV klatka po klatce:** **`672 / 672` klatek**, `1920×1080`, **`24,000 fps`**.
- **Brak zamrożonych klatek w akcji:** mediana różnicy kolejnych klatek `1,7023/255`. Lista identycznych sąsiednich klatek zawiera **wyłącznie `660–666`** — zamierzony ~0,3 s hold karty końcowej po zakończeniu fade-in napisu. W S1–S8 przed fade-outem każda klatka się zmienia.
- **Wierność koloru (BT.709):** porównanie **7 zdekodowanych klatek** (`f18, 150, 296, 372, 466, 548, 624`) z **bezstratnymi PNG zapisanymi przed enkodowaniem** (nie z kompresowanymi JPEG): **MAE `1,659 – 1,915 / 255`**, maksimum **`1,915 < 3,0/255`** — brak przesunięcia macierzy BT.601/BT.709.
- **Letterbox:** przed enkodowaniem wszystkie `137 px` góra/dół = `0`. Po dekodowaniu H.264 pasy zewnętrzne (>16 px od obrazu) mają **`max = 0/255`**; jedynie pojedyncze wiersze graniczne `136` i `943` współdzielą makroblok 16×16 z aktywnym obrazem (bo 137 nie jest wielokrotnością 16), co daje lokalny deblocking `≤ 54` na samej krawędzi obrazu — opisane jawnie w `verification.json`.
- **Głośność na strumieniu AAC finalnego MP4 (`ebur128=peak=true`):**
  - Integrated loudness: **−15,3 LUFS** (cel: −16…−14 LUFS),
  - True Peak: **−1,8 dBTP** (limit: ≤ −1,5 dBTP),
  - Loudness Range: **7,4 LU** (cel: 5–8 LU).
- **Rekonstrukcja warstw w spoczynku:** `MAE = 0,0000/255`, `max = 0,00/255` dla każdego z ujęć S2–S8; test ROI vs pełny warp: `0,00000/255`.
- **Graniczne próbkowanie źródła:** 672/672 klatek przeszło asercję zawierania w `[0..1600]×[0..672]`.
- **Provenance i read-only:** **8 / 8** kopii w `05_RENDER/used_masters/` ma SHA-256 identyczne z oryginałami; `git diff --exit-code -- assets/` i `git status --porcelain -- assets/` są **puste**.
- **Kontrola wizualna przed pełnym renderem:** obejrzano 14 skrajnych klatek paralaksy (S2–S8 start/koniec), pełnowymiarowe kadry S5/S6 w 100% skali, **16 klatek QA** (w tym wszystkie środki przejść i kartę końcową) oraz złożoną planszę storyboardu z renderu (poprawne polskie znaki).

---

## 7. Gdzie zapisano pliki

Bazowy katalog testu: `ANIMATION_TEST/03-stadion-druga-mapa/`

### Linki publiczne (GitHub Pages)
- **Odtwarzacz PL/EN:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/
- **Bezpośredni MP4 (z dźwiękiem):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/05_RENDER/warsaw_five_stadion_druga_mapa_1080p24.mp4
- **Wersja niema MP4:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/05_RENDER/warsaw_five_stadion_druga_mapa_1080p24_silent.mp4
- **Hub testów (Testy 01–03):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/
- **Playbook:** https://adrianmikigo-cloud.github.io/04/ANIMATION_WORKFLOW.md

### Pliki w repozytorium
| Ścieżka | Zawartość |
|---|---|
| `index.html` | Dwujęzyczny odtwarzacz PL/EN: wideo, rozdziały z przewijaniem, pobieranie MP4/silent, fakty weryfikacji, linki do dokumentów i storyboard |
| `README.md` | Skrót Testu 03 + komendy odtworzenia od zera |
| `01_SOURCE_SELECTION/stadium_cluster_audit.json` | Pełny audyt repo (751 plików mediów, 221 masterów, +43 od Testu 01), 19 plików klastra, dHash/SIFT, nota o braku shared-plate |
| `01_SOURCE_SELECTION/selected_shots.json` | 8 wybranych ujęć z SHA-256, ramami czasowymi, uwagami continuity i 11 odrzuconymi kandydatami |
| `01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md` | Polskie uzasadnienie wyboru i spójności |
| `02_CONTACT_SHEETS/contact_sheet_01_stadion_plansze_glowne.jpg` | Contact sheet 10 głównych plansz Stadionu |
| `02_CONTACT_SHEETS/contact_sheet_02_stadion_dach_koncept_rekwizyty_ref.jpg` | Contact sheet 9 plansz dachu, konceptu, rekwizytów i referencji |
| `03_STORYBOARD/STORYBOARD_I_PLAN_MONTAZU.md` | Tabela montażu co do klatki, krzywe kamery, głębie, FX i cue audio |
| `03_STORYBOARD/storyboard_sheet.jpg` + `frames/` (16 JPG) | Storyboard złożony z faktycznych klatek renderu |
| `04_WORKING_FILES/*.py` + `.gitignore` | 5 skryptów produkcyjnych; `layers/`, `previews/`, `audio/*.wav` wykluczone z Git (regenerowalne deterministycznie) |
| `05_RENDER/warsaw_five_stadion_druga_mapa_1080p24.mp4` | Finalny film 1080p24 z muzyką i foley (30 698 940 B) |
| `05_RENDER/warsaw_five_stadion_druga_mapa_1080p24_silent.mp4` | Wersja niema — ten sam strumień wideo bez rekompresji (29 785 396 B, SHA-256 `7f794bc9…4c7339d2`) |
| `05_RENDER/used_masters/` (8 PNG) | Bitowe kopie użytych masterów (zweryfikowane SHA-256) |
| `05_RENDER/PROVENANCE.{json,md}` | Pochodzenie materiału, hashe masterów, skryptów, WAV i MP4 |
| `05_RENDER/verification.json` | Surowe wyniki wszystkich testów wykonawczych i podsumowanie `ebur128` |
| `05_RENDER/poster_stadion_druga_mapa.jpg` | Kadr z renderu (f466) użyty jako poster odtwarzacza |
| `06_REPORT/RAPORT_KONCOWY.md` | Niniejszy raport (8 punktów) |

**Budżet paczki Git:** suma nowych/zmienionych plików Testu 03 wynosi ok. **84 MB** (poniżej progu **115 MB** z playbooka).

---

## 8. Ograniczenia i co ulepszyć w kolejnym teście

### Ograniczenia obecnego testu (uczciwie)

1. **Rozbieżności źródłowe obsady i kostiumów (nieusuwalne bez generatywnej przeróbki):**
   - **S2 (`scene-17`)** pokazuje z tyłu **4 postacie** (grupa podzielona przy wejściu lub uproszczenie planszy sceny 17).
   - **S3 i S4** mają po lewej postać w musztardowej czapce i denimowej kurtce z krótkimi ciemnymi włosami zamiast rudych loków Zosi (wcześniejszy wariant z aktu 2 / sceny 10).
   - **S7 (`act3-ep10-second-map-floor`)** pokazuje **6 stojących postaci** w częściowo innych strojach (dwóch chłopców po lewej, Zosia z uniesionymi dłońmi, Antek w kapturze i okularach, dziewczyna w długim denimowym płaszczu, chłopiec w oliwkowo-piaskowej bluzie). Najpewniej uwzględnia Wiktora/inną konfigurację grupy z wersji roboczej aktu 3.
   - Zgodnie z §1.3 playbooka **nie „poprawiano” ubrań ani liczby osób AI** — przejścia T34 i T67 wykorzystują rozbłysk światła na osi centralnej, który łagodzi kontrast wersji roboczych, a pełny model Zosi (czapka + rude loki) wraca w S6 i S8.
2. **Brak par wspólnych plansz (0 par SIFT):** w przeciwieństwie do Testu 01 nie da się płynnie przenieść zmiany pozy postaci między ujęciami na zablokowanej osi; ruch postaci ogranicza się do paralaksy, mikro-oddechów `≤ 0,5 px` i jednego sztywnego puppetu ramienia (±1,0°).
3. **Brak generatywnego chodu i lip-syncu / TTS:** postacie idące w S2 i S3 pozostają w namalowanym kroku (ruch niesie kamera i paralaksa), a kwestie ze scenariusza są sugerowane foley i montażem, nie wymawianym dialogiem.
4. **Skala paralaksy jest celowo mikroskopijna (7–37 px mastera):** plansze są spłaszczone; większe rozwarstwienie wymagałoby pełnego malowania teł ukrytych za postaciami (również włosów Zosi i wzorów panterki Niny).
5. **Letterbox 137 px a makroblok H.264:** 137 nie jest wielokrotnością 16, więc pojedynczy wiersz brzegowy (136/943) podlega deblockingowi kodeka po enkodowaniu — wizualnie niedostrzegalne, ale mierzalne liczbowo.
6. **Test E2E repo wymaga obejścia ścieżki `jsdom`:** `tests/e2e.mjs` ma na sztywno wpisaną ścieżkę `/home/user/01/...`; uruchamiany przez tymczasową kopię w `/tmp/e2e_node`.

### Propozycje na kolejny test / ulepszenia (priorytety)

1. **Ujędrnienie assetów S7 pod kątem obsady (na poziomie grafik, `WORKFLOW.md`):** przygotowanie spójnej wersji `second-map-floor` z właściwą piątką + Wiktorem w osobnej warstwie pozwoliłoby zrobić w przyszłości twarde cięcie akcji S6 → S7 zamiast rozpuszczenia.
2. **Malowane tła-cleanplate dla 1–2 ujęć bohaterów:** ręcznie (nie AI) domalowane tło pod Niną i Antkiem w S5 umożliwiłoby wyraźniejszą paralaksę krzeseł i lekkie uniesienie głowy przy reakcji na taśmę.
3. **Test 03 — `LOC-04` Nocny tramwaj „4” (odc. 1, 4, 11):** nowe kadry `a01-e01-*` dodane od Testu 01 dają wiele kątów wnętrza tramwaju — idealne pole do paralaksy szyb, przesuwających się świateł ulic i wątku kasety Niny / motorniczy Wandy.
4. **Alternatywnie `LOC-03` Dachy Pragi — zmierzch → świt (odc. 4, 12):** wygaszanie dzielnicy w oknach (`act2-ep04-street-goes-dark`) i panorama z PKiN o świcie.
5. **Utrwalone usprawnienia pipeline’u z Testu 03 do playbooka:** przycięte cele `uint8` (4× mniej RAM i ~3 min pełnego renderu na CPU), dowód monotoniczności granic kadru dla `p ∈ [0,1]`, porównanie koloru z bezstratnymi PNG zamiast JPEG oraz krok `h264_metadata` dla pełnego VUI BT.709.
