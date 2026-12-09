# PROVENANCE — Test 04: Nocny tramwaj „Czwórka” (odc. 1, sc. 01)

- **Data (UTC):** 2026-12-06
- **Polityka źródeł:** read-only `assets/**`; wszystkie 8 kopii w `used_masters/` ma SHA-256 identyczne z oryginałami.
- **Generatywne AI:** NIE — zero nowych ilustracji, zero I2V, zero TTS.
- **Finalny MP4:** `ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24.mp4` (24,187,850 B)
  - SHA-256: `91b04cfb67d760000a8d8bcbe919196b4f729401a41e63369e3d6da05766ac8d`
- **Wersja niema:** `ANIMATION_TEST/04-nocny-tramwaj-czworka/05_RENDER/warsaw_five_nocny_tramwaj_1080p24_silent.mp4` (23,278,293 B)
  - SHA-256: `4c53904e3e2db24623db118d1c863630bea084b0b0e15f68c3a396c6485de920`
- **SPS VUI (trace_headers):** `profile_idc=100`, `level_idc=41`, BT.709 `1/1/1`
- **Master audio:** `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/audio/warsaw_five_tram_score_and_foley_48k24.wav` — 48 kHz / 24-bit stereo, 28,000 s
  - SHA-256: `d21ddaf7bf4609d9550f331911455569bcd46221b21004cd74c02532505cf84d`
- **Głośność finalnego AAC:** -15.0 LUFS, True Peak -1.9 dBTP, LRA 6.5 LU

## Ujawnienia ciągłości źródłowej

- S1 (`scene-16-the-rainy-crossing`) jest kanonicznie planszą odc. 4, sc. 16 — użyta jako nocny establishing Miodowej z wagonem 678 i szyldem „4” przed wejściem do wnętrza odc. 1.
- S7 (`scene-01-the-night-tram`) ma źródłowy wariant malowania burty żółto-czerwony, odmienny od kremowo-czerwonego wagonu z 1948 r. w S1/S2/S8 — nie przemalowywano oryginału.
- S4 pokazuje Zosię i Kubę, S5 Milę i Antka, S6 wyłącznie Wandę — pozostali bohaterowie znajdują się poza kadrem tych kątów wagonu.
- S3 i S4/S5 to różne kąty tego samego wnętrza (audyt SIFT odrzucił wspólną płaszczyznę S4↔S5); zastosowano wycieracze światłem latarni zamiast fałszywego morfingu.

- **Kopia katalogowa (`WORKFLOW.md` §8a):** `assets/media/acts/act-1/a01-e01-s01-90-nocny-tramwaj-czworka.mp4` — SHA-256 identyczny z masterem testu.

## Użyte mastery (8 / 8 zweryfikowane SHA-256)

| Ujęcie | Oryginał w repo | Kopia w `05_RENDER/used_masters/` | SHA-256 |
|---|---|---|---|
| S1 | `assets/img/scenes/scene-16-the-rainy-crossing.png` | `scene-16-the-rainy-crossing.png` | `98863f8635d89c956d04ea0105533b7a872473a162cab9bf2c02201733cf14f5` |
| S2 | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png` | `a01-e01-s01-01-boarding-the-four.png` | `d14fcb2e436233e69914a9055fb4ac76142220e7a32a7bb3ea392f299b138591` |
| S3 | `assets/media/acts/act-1/act1-ep01-tram-interior.png` | `act1-ep01-tram-interior.png` | `67fcbf3635e3f4463304e4e15879971925497d319a47f23c1ee6fd78b9d9356b` |
| S4 | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png` | `a01-e01-s01-02-pulling-the-cord.png` | `c47e6e35041c2aaf9da179e6c8baa91e80f477ccce022287dc2a1121cd1721ed` |
| S5 | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png` | `a01-e01-s01-03-counting-the-turns.png` | `346cfb9610cd737a96ca0ef7d880b220f156a0b452ca11ec628c4836f1e5f586` |
| S6 | `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png` | `a01-e01-s01-04-cab-of-wanda.png` | `7541d25484dc4f71ad929209c6ed3bd7da6669556ecc938104c3a2d39aa960d4` |
| S7 | `assets/img/scenes/scene-01-the-night-tram.png` | `scene-01-the-night-tram.png` | `bdd4ff86f4f8822f1efa9c29a2ed22822739ab0970aa0a980bf1ac858ef9112e` |
| S8 | `assets/img/keyframes/keyframe-14-the-ghost-stop.png` | `keyframe-14-the-ghost-stop.png` | `98bd72b4f473146f1281c9fc0a2f3a634075a3cba56d83aee7fff4015cfc5299` |

## Skrypty robocze

- `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/build_tram_audit.py` — `c63e0351e4c8525c814efb69ddda70aee0fcf80593a386b696716a4fd07e4483`
- `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/prepare_layers_tram.py` — `8dcb057c6d15aedc0e5dc98e4468a53b86306d47fe14428e86697bc4a9d4b888`
- `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/build_soundtrack.py` — `7fb77f074e6b919a3e645e04a5646771530e76f054275c489fd795bb85be2407`
- `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/render_animation.py` — `bf3999234d70ff926ad1fa9f8be51243beabc2915ac2f9b847e9db7df2630d14`
- `ANIMATION_TEST/04-nocny-tramwaj-czworka/04_WORKING_FILES/package_deliverables.py` — `81c8e77d48e31dede69c467fee5e8a0634ebcfb8c04e1b647815dcd77dbf5073`
