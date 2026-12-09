# Test 06 — Keyframe Cinema (zoom, przejścia boczne i tekst pisany)

Autonomiczny test animacji wykonany **wyłącznie z istniejących keyframe'ów projektu** — bez generowania nowych ilustracji, postaci ani tł przez AI i bez modyfikowania oryginałów w `assets/**`.

## Szczegóły

- **Typ:** efekt filmowy (cinematic) z istniejących keyframe'ów postaci Arcane/Fortiche.
- **Źródła:** 10 keyframe'ów `keyframe-46..55` (1600×672, Arcane/Fortiche oil-painted).
- **Czas:** 47,5 s · 10 kadrów × 4,75 s · 24 fps · kinematyczne **1280×540** (2.37:1).
- **Ruch kamery:** 4 typy ruchu per kadr — `zoom-in`, `zoom-out`, `pan prawy`, `pan lewy`
  (zoompan, zróżnicowany zoom 1.0–1.14, przesunięcia boczne wzdłuż kadru).
- **Tekst pisany:** tytuł każdego kadru wchodzi czcionką **Kalam** (pisma, pełne polskie pokrycie):
  fade-in 0,7 s + slide-up 18 px, utalentowany 0,5 s przed końcem ujęcia.
- **Składanie:** segmenty klatkami twardymi (concat demuxer, `-c copy`) — ruch kamery nośnik efektu.
- **Kodnik:** H.264 High CRF 18 (yuv420p, BT.709) + AAC-LC 48 kHz stereo (bezgłośny), `+faststart`.
- **Bez znaku wodnego.**

## Katalog

| Katalog | Zawartość |
|---|---|
| [`01_SOURCE_SELECTION/`](01_SOURCE_SELECTION/) | Wybór 10 keyframe'ów postaci (keyframe-46..55) pod efekt filmowy |
| [`04_WORKING_FILES/`](04_WORKING_FILES/) | `render_animation.py` (ffmpeg renderer) + czcionka Kalam + segmenty `seg1..10.mp4` |
| [`05_RENDER/`](05_RENDER/) | Finalny MP4, poster JPG, `verification.json` |
| [`index.html`](index.html) | Odtwarzacz online (PL/EN) z sekcją kadrów i ruchu kamery |

## Odtworzenie

```bash
python3 ANIMATION_TEST/06-keyframe-zoom-transitions/04_WORKING_FILES/render_animation.py --render
```

## Uwaga techniczna

`xfade` (płynne przejścia) jest na 2 coreach sandboxa niewykonalny (28+ min encode), więc
tekst jest wbudowywany do każdego segmentu, a finał składany jest klatkami twardymi przez
concat demuxer z `-c copy`. Ruch kamery (zoom + pany boczne) w każdym kadrze zapewnia efekt
filmowy.
