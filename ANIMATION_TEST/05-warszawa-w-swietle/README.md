# WARSAW FIVE — Test animacji 05: „Warszawa w świetle” (pokaz zoomów i przejść)

28-sekundowy pokaz wizualny **bez fabuły**: wyłącznie płynne ruchy kamery (`smootherstep` push-in / pull-out / drift) i **9 zaprojektowanych przejść** między **10 planszami `1600×672`**, z których **żadna nie wystąpiła w Testach 01–04**. Zero nowych ilustracji AI, zero puppetów, zero modyfikacji oryginałów w `assets/**`.

> Playbook: [`../../ANIMATION_WORKFLOW.md`](../../ANIMATION_WORKFLOW.md) · publikacja wideo: [`../../WORKFLOW.md`](../../WORKFLOW.md) (§8a).  
> Hub wszystkich testów: [`../`](../index.html). Pull request: [#32](https://github.com/adrianmikigo-cloud/04/pull/32).

## ★ Gotowy, zweryfikowany film

- **Odtwarzacz online (GitHub Pages, PL/EN, 19 rozdziałów):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/
- **Bezpośredni MP4 (z muzyką 90 BPM i foley przejść):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER/warsaw_five_warszawa_w_swietle_1080p24.mp4
- **Karta FILM w katalogu:** https://adrianmikigo-cloud.github.io/04/catalog.html (`assets/media/acts/act-1/act1-anim05-warszawa-w-swietle.mp4`)
- **Wersja niema:** [`05_RENDER/warsaw_five_warszawa_w_swietle_1080p24_silent.mp4`](05_RENDER/warsaw_five_warszawa_w_swietle_1080p24_silent.mp4)
- **Raport końcowy (8 punktów, PL):** [`06_REPORT/RAPORT_KONCOWY.md`](06_REPORT/RAPORT_KONCOWY.md)
- **Uzasadnienie wyboru 10 plansz:** [`01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md`](01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md)
- **Storyboard z renderu (19 klatek):** [`03_STORYBOARD/storyboard_sheet.jpg`](03_STORYBOARD/storyboard_sheet.jpg) · [plan zoomów i przejść](03_STORYBOARD/STORYBOARD_I_PLAN_MONTAZU.md)
- **Weryfikacja i provenance:** [`05_RENDER/verification.json`](05_RENDER/verification.json) · [`05_RENDER/PROVENANCE.md`](05_RENDER/PROVENANCE.md)

**Parametry:** 28,000 s (672 kl.), 1920×1080 @ 24 fps (aktywne 1920×806 + letterbox 137 px), H.264 High@L4.1 **CRF 18** `yuv420p` pełny BT.709 (**SPS VUI `1/1/1`** + kontener) + AAC-LC 48 kHz stereo 256 kb/s. Głośność finalnego AAC **−15,2 LUFS**, True Peak **−1,9 dBTP**, LRA **5,0 LU**. FFmpeg `exit 0`, OpenCV `672/672`, MAE koloru vs 10 bezstratnych PNG **`1,753–2,289/255`**, kontrola brzegów przejść **153/153 PASS**, letterbox zewnętrzny `max = 0`.  
**SHA-256 MP4:** `87a9420ab157a9d9a8fc72c375501db10a2a3144b33c19e21e2e7f16e2a48b84` (22 890 833 B; kopia w `assets/media/acts/act-1/` identyczna bajtowo).

**Przebieg plastyczny:** metro Centrum 00:47 → ruchome schody *(zoom-through)* → schody „Patelni” *(luma-wipe)* → tarcza zegara PKiN *(match-zoom)* → neonowe podwórko Pragi *(whip-pan L→R)* → okno piekarni *(counter-zoom)* → pierwszy śnieg na dachach *(zasłona mgły)* → mgła nad Wisłą *(mapa → ulice pod wodą)* → las anten o zachodzie *(match horyzontu)* → dach o świcie *(zachód → wschód słońca)* → karta `WARSZAWA W ŚWIETLE`.

## Odtworzenie produkcji od zera (lokalnie, bez kont i API)

```bash
python3 -m venv .venv
.venv/bin/pip install imageio-ffmpeg pillow numpy opencv-python-headless scipy
T=ANIMATION_TEST/05-warszawa-w-swietle/04_WORKING_FILES

# 1. Audyt 843 plików, kontrola kolizji z Testami 01–04 i 2 plansze kontaktowe (40 kandydatów)
.venv/bin/python "$T/build_showcase_audit.py"

# 2. Muzyka 90 BPM + foley 9 przejść (28,000 s, 48 kHz / 24-bit, auto-kalibracja ~-15,2 LUFS, TP <= -1,9 dBTP)
.venv/bin/python "$T/build_soundtrack.py"

# 3. 19 klatek QA przed renderem, potem pełny render 672 kl. CRF 18 + VUI BT.709 + mux AAC
.venv/bin/python "$T/render_animation.py" --previews
.venv/bin/python "$T/render_animation.py" --render --crf 18

# 4. Publikacja do katalogu wg WORKFLOW.md §8a (kopia MP4 + identyczny stem postera + klucz w captions.json)
R=ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER
S=assets/media/acts/act-1/act1-anim05-warszawa-w-swietle
cp "$R/warsaw_five_warszawa_w_swietle_1080p24.mp4" "$S.mp4"
cp "$R/poster_warszawa_w_swietle.jpg" "$S.jpg"
python3 tools/build_media.py

# 5. Weryfikacja wykonawcza: null-decode, OpenCV 672 kl., SPS VUI, letterbox, brzegi 153 kl. przejść,
#    MAE 10 PNG, ebur128 AAC, SHA-256 masterów i kopii katalogowej, read-only assets/, PROVENANCE, storyboard
.venv/bin/python "$T/package_deliverables.py"
```
