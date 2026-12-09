# WARSAW FIVE — Test animacji 2D/2.5D: „The Unmapped Bridge” (6,0 s)

Kadr **`a01-e01-s01-05-the-unmapped-bridge`** (noc, zabytkowy tramwaj na moście do Widma-Mostu,
warszawska panorama z Pałacem Kultury) — animowany wyłącznie z **jednego oryginalnego kadru**
dostarczonego przez autora projektu (załącznik w czacie 2026-12-06). Zero nowych ilustracji AI.

> **Uwaga zakresu:** to **pojedyncze ujęcie 6,0 s** (podejścia tramwaju ku kamerze), nie sekwencja
> 20–30 s wg standardu ANIMATION_WORKFLOW.md. Materiał źródłowy to jedna spłaszczona plansza —
> pełny montaż 25–30 s (shot 05 → e01 scene 01, z dźwiękiem) pozostaje do wykonania jako Test 03.

## ★ Gotowy film (zweryfikowany)

- **Online (GitHub Pages, odtwarzacz PL/EN):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/02-unmapped-bridge/
- **Bezpośredni link do MP4 (1920×1080, letterbox 2,381:1):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/02-unmapped-bridge/05_RENDER/the-unmapped-bridge_1080p24.mp4
- **Natywne 1600×672 (oryginalny aspekt, bez pasów):** [`05_RENDER/the-unmapped-bridge_1600x672.mp4`](05_RENDER/the-unmapped-bridge_1600x672.mp4)
- **Niema kopia 1920×1080:** [`05_RENDER/the-unmapped-bridge_1080p24_silent.mp4`](05_RENDER/the-unmapped-bridge_1080p24_silent.mp4)
- **Raport końcowy (PL):** [`06_REPORT/RAPORT_KONCOWY.md`](06_REPORT/RAPORT_KONCOWY.md) · porównanie QC: [`06_REPORT/qc-original-vs-video.jpg`](06_REPORT/qc-original-vs-video.jpg)
- **Zestawienie QC (oryginał / t=3 s / t=6 s):** patrz wyżej.

## Metoda (100% deterministyczna, zero I2V)

Segmentacja tramwaju (maska ręczna + korekty zębatej poświaty reflektora i zgrzewu pantografu z iskrą) →
płyta tła w strefie za tramwajem **zrekonstruowana** (lustro/lerp/gradient + ziarno filmowe) →
sprite = oryginalne piksele pudła, Pantograf + iskra + poświata reflektora podążają razem z tramwajem →
rzeczywisty łuk iskry jako warstwa screen-blend (przesuwana tym samym transformatem) ·
ruch wyłącznie po osi toru (nos ku widzowi: −118 px X, +30 px Y, skala ×1,075, easing smootherstep) ·
kamera zamrożona · 6,00 s @ 24 fps (144 kl.) · H.264 High yuv420p BT.709 + AAC 48 kHz stereo (cisza).

**Ograniczenia szczere:** strefa zasłonięta przez tramwaj została zrekonstruowana syntetycznie
(mgła/bark dalszego brzegu) — nie da się jej zweryfikować, bo była zasłonięta. Koła nie obracają się
(sztywny sprite). Nie ma generatywnego image-to-video — żaden model I2V nie był dostępny w środowisku.

## Weryfikacja

- `ffmpeg -f null -` — pełne dekodowanie, exit 0 · OpenCV: 144/144 klatek, MAE kolejnych klatek min 0,0065 / mediana 0,45 / max 1,33, zero klatek prawie-czarnych · ebur128: −70,0 LUFS (strumień AAC to cisza) · kadr 0 złożony z pikseli mastera (po H.264: śr. błąd 3,89 / max 57).
- `verification.json` · `PROVENANCE.md` / `PROVENANCE.json` · `used_masters/` (SHA-256 źródła).

## Regeneracja (lokalnie)

Pipeline narzędziowy (segmentacja → płyta → klatki → encode) jest w katalogu roboczym sesji;
deterministyczne kroki: maska ręczna (OpenCV polygon + morphology) → rekonstrukcja płyty
(mirror+lerp+vertical mix) → skalowanie/przesunięcie sprite'a wokół pivotu (700,335) →
encode `imageio-ffmpeg` (GPL FFmpeg 9.0.2, użycie wewnętrzne). Brak kont, API, kredytów.
Master użyty: `used_masters/the-unmapped-bridge.png` (bezstratny PNG; SHA-256 w PROVENANCE).
Rewizja **v2** re-renderowana wprost z bezstratnego PNG (`6746d1af…` — patrz PROVENANCE); v1 była renderowana z pochodnej JPEG i została zastąpiona.
