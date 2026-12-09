# PROVENANCE — Test 06: Keyframe Cinema (zoom, przejścia boczne i tekst pisany)

- **Data (UTC):** 2026-12-07
- **Polityka źródeł:** read-only `assets/**`; 10/10 kopii w `used_masters/` ma SHA-256 identyczne z oryginałami.
- **Generatywne AI:** NIE — zero nowych ilustracji, zero I2V, zero TTS.
- **Powtórzenia z Testów 01–05:** BRAK — użyto keyframe'ów postaci z batów W-01 (keyframe-46..55).
- **Finalny MP4:** `ANIMATION_TEST/06-keyframe-zoom-transitions/05_RENDER/warsaw_five_keyframe_cinema_1280p24.mp4` (7,678,032 B)
  - SHA-256: `861e7855443b2be6896c46f5c6f7587c841dc74c8193e7d428b3b7c3654dc516`
- **Kodowanie:** H.264 High CRF 18, yuv420p, BT.709, 1280×540 @ 24 fps + AAC-LC 48 kHz stereo (bezgłośny), `+faststart`.
- **Długość:** 47,5 s (10 kadrów × 4,75 s, klatkami twardymi).
- **Tekst:** czcionka Kalam-Regular.ttf (pisma, pełne polskie pokrycie), `drawtext` z fade-in/slide-up.
- **Kopia katalogowa (`WORKFLOW.md` §8a):** `assets/media/acts/act-1/act1-anim06-keyframe-cinema.mp4` — SHA-256 identyczny z masterem testu.

## Użyte mastery (10 / 10 zweryfikowane SHA-256)

| Kadr | Oryginał w repo | Kopia w `05_RENDER/used_masters/` | SHA-256 |
|---|---|---|---|
| K1 | `assets/img/keyframes/keyframe-46-zosia-draws-the-bridge-at-dusk.png` | `keyframe-46-zosia-draws-the-bridge-at-dusk.png` | `af2b17a499413c6696893d75f7c935414fd1a5dac824ed94df11671da1e0297a` |
| K2 | `assets/img/keyframes/keyframe-47-kuba-waits-under-the-streetlamp.png` | `keyframe-47-kuba-waits-under-the-streetlamp.png` | `25196b1b17828a88dc4e7e0f98e457634b17168a6d498e805812337713374315` |
| K3 | `assets/img/keyframes/keyframe-48-mila-counts-the-rooftop-turns.png` | `keyframe-48-mila-counts-the-rooftop-turns.png` | `6f2ad1d62194a3faac97a27852af711a07b11d8705f85e7bfb1d5a3bbc26e8c6` |
| K4 | `assets/img/keyframes/keyframe-49-antek-records-the-river-night.png` | `keyframe-49-antek-records-the-river-night.png` | `5acd72e83e3d96c6d5b22bc877f32809a85434780dafc58c98fb15b3033242c6` |
| K5 | `assets/img/keyframes/keyframe-50-nina-unfurls-the-map-hall.png` | `keyframe-50-nina-unfurls-the-map-hall.png` | `9503cae7356af47b720f15c23ddb63b5cc2c5d3b72c90f2c6bc106561b268919` |
| K6 | `assets/img/keyframes/keyframe-51-five-the-courtyard-at-dusk.png` | `keyframe-51-five-the-courtyard-at-dusk.png` | `8eb0db11122591c4bc380abd5bc25388fce2258e841589f674a8cebb7e53988b` |
| K7 | `assets/img/keyframes/keyframe-52-zosia-kuba-the-bridge-at-dusk.png` | `keyframe-52-zosia-kuba-the-bridge-at-dusk.png` | `23e29e0c73faa824c3ecdb895ad4da761140ea4f0bd3b9143cca70913b088176` |
| K8 | `assets/img/keyframes/keyframe-53-mila-antek-the-night-tram.png` | `keyframe-53-mila-antek-the-night-tram.png` | `9f8387c899621da30e08b0e06334f62d4d2c9d66a2c18ea18c5f47221e9ed8d2` |
| K9 | `assets/img/keyframes/keyframe-54-nina-zosia-the-dawn-rooftop.png` | `keyframe-54-nina-zosia-the-dawn-rooftop.png` | `5e66f028b2736d5f876ff574b01b84097b7c40ba33689efc02f727f654f87a46` |
| K10 | `assets/img/keyframes/keyframe-55-five-at-the-stadium-at-dusk.png` | `keyframe-55-five-at-the-stadium-at-dusk.png` | `cd66f1c4d8ff975b284e03d40af212214b8cd8d2cb9b9d117cc3fc53288a0837` |

## Skrypt roboczy

- `ANIMATION_TEST/06-keyframe-zoom-transitions/04_WORKING_FILES/render_animation.py` — `0bc7cf313484f12e7ea5d942e7c3657304006a0fec90ac5c21cb62188e9c9202`
- `ANIMATION_TEST/06-keyframe-zoom-transitions/04_WORKING_FILES/Kalam-Regular.ttf` — czcionka tekstu (Google Fonts, licencja OFL)

## Uwaga techniczna

`xfade` (płynne przejścia między kadrami) jest na 2 coreach sandboxa niewykonalny (28+ min encode),
więc tekst jest wbudowywany do każdego segmentu, a finał składany jest klatkami twardymi przez
concat demuxer z `-c copy`. Ruch kamery (Ken Burns zoom + pany boczne) w każdym kadrze nośnik efektu filmowego.
