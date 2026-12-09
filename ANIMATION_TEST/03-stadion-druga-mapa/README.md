# WARSAW FIVE — Test animacji 03: „Stadion Narodowy / Druga mapa” (odc. 5, 8–10)

28-sekundowy test animacji 2D/2.5D wykonany **wyłącznie z 8 istniejących masterów `1600×672`** klastra `LOC-02` — bez nowych ilustracji AI, bez AI I2V i bez modyfikacji oryginałów w `assets/**`.

> Wykonany wg playbooka: [`../../ANIMATION_WORKFLOW.md`](../../ANIMATION_WORKFLOW.md).  
> Poprzedni test: [Test 01 — Pokój map](../README.md).

## ★ Gotowy, zweryfikowany film

- **Odtwarzacz online (GitHub Pages, PL/EN):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/
- **Bezpośredni MP4 (z muzyką i foley):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/05_RENDER/warsaw_five_stadion_druga_mapa_1080p24.mp4
- **Wersja niema:** [`05_RENDER/warsaw_five_stadion_druga_mapa_1080p24_silent.mp4`](05_RENDER/warsaw_five_stadion_druga_mapa_1080p24_silent.mp4)
- **Raport końcowy (8 punktów, PL):** [`06_REPORT/RAPORT_KONCOWY.md`](06_REPORT/RAPORT_KONCOWY.md)
- **Storyboard z renderu:** [`03_STORYBOARD/storyboard_sheet.jpg`](03_STORYBOARD/storyboard_sheet.jpg)
- **Weryfikacja i provenance:** [`05_RENDER/verification.json`](05_RENDER/verification.json) · [`05_RENDER/PROVENANCE.md`](05_RENDER/PROVENANCE.md)

**Parametry:** 28,000 s (672 kl.), 1920×1080 @ 24 fps (aktywne 1920×806 + letterbox 137 px), H.264 High CRF 16 yuv420p pełny BT.709 (SPS VUI + kontener) + AAC-LC 48 kHz 256 kb/s. Głośność **−15,3 LUFS**, True Peak **−1,8 dBTP**, LRA **7,4 LU**. Pełne dekodowanie FFmpeg `exit 0`, OpenCV `672/672`, MAE koloru vs bezstratne PNG **`1,66–1,92/255`**.

**Łuk sekwencji:** lot nocą nad Wisłą → Brama 7 (odc. 5) → tunel płyty (odc. 9) → balustrada i miska (odc. 9) → Nina i Antek na pustych trybunach / ślad 41 (odc. 8) → druga mapa i latarka Wiktora (odc. 10) → świetlna siatka ulic na posadzce (odc. 10) → świt na murawie z panoramą PKiN → karta końcowa.

## Odtworzenie produkcji od zera (lokalnie, bez kont i API)

```bash
python3 -m venv .venv
.venv/bin/pip install imageio-ffmpeg pillow numpy opencv-python-headless scipy
T=ANIMATION_TEST/03-stadion-druga-mapa/04_WORKING_FILES

# 1. Audyt repo, duplikaty dHash, kontrola shared-plate SIFT i contact sheets
.venv/bin/python "$T/build_stadium_audit.py"

# 2. Separacja warstw „fringe-cel” + maski FX (read-only na assets/**)
.venv/bin/python "$T/prepare_layers_stadium.py"

# 3. Proceduralna muzyka + foley 48 kHz / 24-bit (28,000 s)
.venv/bin/python "$T/build_soundtrack.py"

# 4. Klatki QA (obejrzyj previews/qa_contact_grid.jpg!) i pełny render 672 klatek + VUI BT.709 + mux AAC
.venv/bin/python "$T/render_animation.py" --previews
.venv/bin/python "$T/render_animation.py" --render

# 5. Kopie masterów (SHA-256), pełne dekodowanie, MAE koloru, ebur128, provenance i storyboard
.venv/bin/python "$T/package_deliverables.py"
```

Bufory `layers/`, `previews/` i `audio/*.wav` są regenerowane przez powyższe skrypty i wykluczone z Git przez `04_WORKING_FILES/.gitignore` (limit paczki `< 115 MB`).
