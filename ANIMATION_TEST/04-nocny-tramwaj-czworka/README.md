# WARSAW FIVE — Test animacji 04: „Nocny tramwaj „Czwórka”” (odc. 1, sc. 01)

28-sekundowy test animacji 2D/2.5D wykonany **wyłącznie z 8 istniejących masterów `1600×672`** klastra `LOC-04` — bez nowych ilustracji AI, bez AI I2V i bez modyfikacji oryginałów w `assets/**`.

> Wykonany wg playbooka: [`../../ANIMATION_WORKFLOW.md`](../../ANIMATION_WORKFLOW.md) oraz reguł publikacji wideo [`../../WORKFLOW.md`](../../WORKFLOW.md#8a-nowe-multimedia-wideo-mp4--identyczny-%C5%82a%C5%84cuch-publikacji-pages--portfolio--katalog) (§8a).  
> Hub wszystkich testów: [`../`](../index.html). Pull request: [#26](https://github.com/adrianmikigo-cloud/04/pull/26).

## ★ Gotowy, zweryfikowany film

- **Odtwarzacz online (GitHub Pages, PL/EN, rozdziały):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/
- **Bezpośredni MP4 (z muzyką i foley):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4
- **Karta FILM w katalogu:** https://adrianmikigo-cloud.github.io/04/catalog.html (`assets/media/acts/act-1/a01-e01-s01-90-nocny-tramwaj-czworka.mp4`)
- **Wersja niema:** [`05_RENDER/warsaw_five_nocny_tramwaj_1080p24_silent.mp4`](05_RENDER/warsaw_five_nocny_tramwaj_1080p24_silent.mp4)
- **Raport końcowy (8 punktów, PL):** [`06_REPORT/RAPORT_KONCOWY.md`](06_REPORT/RAPORT_KONCOWY.md)
- **Uzasadnienie wyboru plansz i ujawnienia continuity:** [`01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md`](01_SOURCE_SELECTION/UZASADNIENIE_WYBORU.md)
- **Storyboard z renderu:** [`03_STORYBOARD/storyboard_sheet.jpg`](03_STORYBOARD/storyboard_sheet.jpg) · [plan montażu](03_STORYBOARD/STORYBOARD_I_PLAN_MONTAZU.md)
- **Weryfikacja i provenance:** [`05_RENDER/verification.json`](05_RENDER/verification.json) · [`05_RENDER/PROVENANCE.md`](05_RENDER/PROVENANCE.md)

**Parametry:** 28,000 s (672 kl.), 1920×1080 @ 24 fps (aktywne 1920×806 + letterbox 137 px), H.264 High@L4.1 CRF 17 `yuv420p` pełny BT.709 (**SPS VUI `1/1/1` odczytane `trace_headers`** + kontener) + AAC-LC 48 kHz stereo 256 kb/s. Głośność finalnego AAC **−15,0 LUFS**, True Peak **−1,9 dBTP**, LRA **6,5 LU**. Pełne dekodowanie FFmpeg `exit 0`, OpenCV `672/672`, MAE koloru vs 8 bezstratnych PNG **`1,685–1,973/255`**, zewnętrzne pasy letterboxa `max = 0`.  
**SHA-256 MP4:** `91b04cfb67d760000a8d8bcbe919196b4f729401a41e63369e3d6da05766ac8d` (24 187 850 B; kopia w `assets/media/acts/act-1/` identyczna bajtowo).

**Łuk sekwencji:** deszczowa Miodowa, wagon 678 i wiata z rozkładem *(establishing z odc. 4, sc. 16 — ujawnione)* → wsiadanie piątki → stolik ze świecącą mapą i magnetofonem Niny → dwa szarpnięcia „dekoracyjną” linką Kuby (10,15 s i 10,95 s) → trzy identyczne zakręty ze stoperem Mili i łukami mapy Antka (13,15 / 14,20 / 15,25 s) → kabina motorniczej Wandy → stalowa kładka nad Wisłą z piątką w oknach *(wariant żółto-czerwonej burty — ujawniony)* → minięcie przystanku-widma na Woli bez hamowania (rozbłysk 24,60 s) → karta końcowa `ODC. 1 · NOCNY TRAMWAJ`.

## Odtworzenie produkcji od zera (lokalnie, bez kont i API)

Wymaga Pythona 3.11 i dostępu do PyPI (pakiety: `imageio-ffmpeg`, `pillow`, `numpy`, `opencv-python-headless`, `scipy`). Bufory `layers/`, `previews/`, `audio/*.wav` są regenerowane deterministycznie i wykluczone z Git przez `04_WORKING_FILES/.gitignore`.

```bash
python3 -m venv .venv
.venv/bin/pip install imageio-ffmpeg pillow numpy opencv-python-headless scipy
T=ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES

# 1. Audyt repo, duplikaty dHash/SHA-256, kontrola shared-plate SIFT i 2 contact sheets
.venv/bin/python "$T/build_tram_audit.py"

# 2. Separacja 27 celów fringe-RGBA + 26 masek FX + klatki kontrolne skrajnego ruchu (MAE spoczynku = 0/255)
.venv/bin/python "$T/prepare_layers_tram.py"

# 3. Autorska muzyka + foley (28,000 s, 48 kHz / 24-bit, auto-kalibracja do ~-15,3 LUFS, TP <= -1,9 dBTP)
.venv/bin/python "$T/build_soundtrack.py"

# 4. Klatki QA przed renderem (16 szt. + qa_contact_grid.jpg), potem pełny render 672 klatek + VUI BT.709 + mux AAC
.venv/bin/python "$T/render_animation.py" --previews
.venv/bin/python "$T/render_animation.py" --render

# 5. Publikacja do katalogu wg WORKFLOW.md §8a (kopia MP4 + identyczny stem postera + captions.json)
R=ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER
S=assets/media/acts/act-1/a01-e01-s01-90-nocny-tramwaj-czworka
cp "$R/warsaw_five_nocny_tramwaj_1080p24.mp4" "$S.mp4"
cp "$R/poster_nocny_tramwaj.jpg" "$S.jpg"
python3 tools/build_media.py

# 6. Weryfikacja wykonawcza: null-decode, OpenCV 672 kl., SPS VUI trace_headers, letterbox, MAE 8 PNG, ebur128 AAC,
#    SHA-256 masterów i kopii katalogowej, strażnik read-only assets/, PROVENANCE i storyboard_sheet.jpg
.venv/bin/python "$T/package_deliverables.py"
```
