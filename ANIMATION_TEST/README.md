# WARSAW FIVE — Test animacji 2D/2.5D: „Pokój map”

Autonomiczny test animacji wykonany **wyłącznie z istniejących ilustracji projektu** — bez generowania nowych plansz, postaci lub teł przez AI i bez modyfikowania oryginałów w `assets/**`.

> **Playbook kolejnych testów (gotowe komendy i pełny prompt startowy):** [`../ANIMATION_WORKFLOW.md`](../ANIMATION_WORKFLOW.md) — dokument bliźniaczy do `WORKFLOW.md` dla grafik.

## Indeks testów animacji

| Test | Lokacja / odcinki | Czas | Plansze | Odtwarzacz online | Repo |
|---|---|---|---:|---|---|
| **01 — Pokój map** (PR #13) | `LOC-01` Podwórko Śródmieście → Pokój map (odc. 6–7) | 28,00 s | 6 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05_RENDER/warsaw_five_pokoj_map_1080p24.mp4) | ten katalog |
| **02 — The Unmapped Bridge** (PR #11, #16) | Most bez mapy — nocny tramwaj ku widzowi (odc. 1, sc. 01.05) | 6,00 s | 1 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/02-unmapped-bridge/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/02-unmapped-bridge/05_RENDER/the-unmapped-bridge_1080p24.mp4) | [`02-unmapped-bridge/`](02-unmapped-bridge/README.md) |
| **03 — Stadion Narodowy / Druga mapa** (PR #17) | `LOC-02` Brama 7 → miska → druga mapa → świt (odc. 5, 8–10) | 28,00 s | 8 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/03-stadion-druga-mapa/05_RENDER/warsaw_five_stadion_druga_mapa_1080p24.mp4) | [`03-stadion-druga-mapa/`](03-stadion-druga-mapa/README.md) |
| **04 — Nocny tramwaj „Czwórka”** (PR #26) | `LOC-04` Miodowa → wsiadanie → mapa → linka → 3 zakręty → Wanda → most → wiata-widmo (odc. 1, sc. 01) | 28,00 s | 8 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4) · [Katalog](https://adrianmikigo-cloud.github.io/04/catalog.html) | [`04-nocny-tramwaj-czworka/`](04-nocny-tramwaj-czworka/README.md) |
| **05 — Warszawa w świetle** (PR #32) | Pokaz wizualny bez fabuły: same zoomy `smootherstep` + 9 przejść w 90 BPM (metro → PKiN → neon → piekarnia → śnieg → Wisła → zachód → świt) | 28,00 s | 10 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05-warszawa-w-swietle/05_RENDER/warsaw_five_warszawa_w_swietle_1080p24.mp4) · [Katalog](https://adrianmikigo-cloud.github.io/04/catalog.html) | [`05-warszawa-w-swietle/`](05-warszawa-w-swietle/README.md) |
| **06 — Keyframe Cinema** | Efekt filmowy z istniejących keyframe'ów postaci (Arcane/Fortiche): Ken Burns zoom-in/out + pany boczne + wchodzący tekst pisany (Kalam) | 47,50 s | 10 | [Odtwarzacz](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/06-keyframe-zoom-transitions/) · [MP4](https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/06-keyframe-zoom-transitions/05_RENDER/warsaw_five_keyframe_cinema_1280p24.mp4) · [Katalog](https://adrianmikigo-cloud.github.io/04/catalog.html) | [`06-keyframe-zoom-transitions/`](06-keyframe-zoom-transitions/README.md) |

---

## ★ Gotowy film (zweryfikowany)

- **Online (GitHub Pages, odtwarzacz PL/EN + storyboard + raport):** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/
- **Bezpośredni link do MP4 na Pages:** https://adrianmikigo-cloud.github.io/04/ANIMATION_TEST/05_RENDER/warsaw_five_pokoj_map_1080p24.mp4
- **W repo — z dźwiękiem:** [`05_RENDER/warsaw_five_pokoj_map_1080p24.mp4`](05_RENDER/warsaw_five_pokoj_map_1080p24.mp4) — **28,00 s**, 1920×1080 @ 24 fps, H.264 High CRF 16 (yuv420p, BT.709) + AAC 48 kHz stereo 256 kb/s, bez znaku wodnego.
- **Niemą kopię wideo:** [`05_RENDER/warsaw_five_pokoj_map_1080p24_silent.mp4`](05_RENDER/warsaw_five_pokoj_map_1080p24_silent.mp4)
- **Raport końcowy (8 punktów):** [`06_REPORT/RAPORT_KONCOWY.md`](06_REPORT/RAPORT_KONCOWY.md)
- **Plansza storyboardu z renderu:** [`03_STORYBOARD/storyboard_sheet.jpg`](03_STORYBOARD/storyboard_sheet.jpg)

**Sekwencja (LOC-01, odc. 6–7):**
1. **S1 (0–4,5 s):** deszczowe podwórko na Śródmieściu — powolny najazd na obumarłe drzewo.
2. **S2 (4,5–9,0 s):** match cut na piątkę nad wyrwą; światło w wyrwie pulsuje w kodzie pukań **3–2–4**.
3. **S3 (9,0–13,2 s):** niski kąt na otwarty właz, słup pary i złoty rozbłysk prowadzący pod ziemię.
4. **S4 (13,2–18,0 s):** crane / pull-back w sklepionej komnacie — piątka z tyłu na świetlnej mapie.
5. **S5 (18,0–22,5 s):** front grupy badającej mapy na ścianach; wahadło latarni Kuby (sztywny 2D puppet) i 7-planowa paralaksa.
6. **S6 (22,5–28,0 s):** rozpuszczenie na wspólnej planszy SIFT do piątki nad rozłożoną mapą, błysk wzdłuż Wisły, fade-out i karta końcowa odcinka.

## Struktura katalogów

| Katalog | Zawartość |
|---|---|
| [`01_SOURCE_SELECTION/`](01_SOURCE_SELECTION/) | Audyt 178 masterów (662 plików graficznych w repo), 10 klastrów lokacji, para shared-plate SIFT, wybór 6 masterów + polskie uzasadnienie |
| [`02_CONTACT_SHEETS/`](02_CONTACT_SHEETS/) | 9 opisanych plansz kontaktowych obejmujących wszystkie 178 masterów |
| [`03_STORYBOARD/`](03_STORYBOARD/) | Plan montażu / kamery / głębi / FX / sync audio, plansza storyboardu i 13 klatek z renderu |
| [`04_WORKING_FILES/`](04_WORKING_FILES/) | Wszystkie skrypty produkcyjne + lokalne bufory robocze: warstwy RGBA, maski, master audio WAV 48 kHz/24-bit, klatki QA (`layers/`, `previews/`, `audio/*.wav` są wykluczone z Git przez `.gitignore`, aby paczka repo zmieściła się pod limitem ~128 MB — odtwarzane deterministycznie komendami poniżej; obecne w bieżącym workspace) |
| [`05_RENDER/`](05_RENDER/) | Finalny MP4 + niemy MP4, kopie 6 użytych masterów (SHA-256 = oryginały), `PROVENANCE` i `verification.json` |
| [`06_REPORT/`](06_REPORT/) | Pełny raport końcowy po polsku (narzędzia i blokady, możliwości, statystyki, techniki, weryfikacja, ograniczenia) |

## Odtworzenie produkcji od zera (lokalnie, bez kont i API)

Wymaga Pythona 3.11 i dostępu do PyPI. Środowisko `.venv/` jest lokalne (wykluczone z Git przez `.git/info/exclude`).

```bash
python3 -m venv .venv
.venv/bin/pip install imageio-ffmpeg pillow numpy opencv-python-headless scipy

# 1. Inwentarz, duplikaty i plansze kontaktowe
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/build_contact_sheets.py

# 2. Separacja warstw i czyszczenie tła pod paralaksę (read-only na assets/**)
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/prepare_layers_maproom.py
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/prepare_layers_shots1to4.py

# 3. Proceduralna muzyka + foley (28 s, 48 kHz / 24-bit)
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/build_soundtrack.py

# 4. Klatki kontrolne QA (13 szt.) i pełny render 672 klatek + mux audio
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/render_animation.py --previews
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/render_animation.py --render

# 5. Weryfikacja dekodowania, kopie masterów, sumy SHA-256 i storyboard
.venv/bin/python ANIMATION_TEST/04_WORKING_FILES/package_deliverables.py
```
