# PROVENANCE — Test 02 / „The Unmapped Bridge” (a01-e01-s01-05)

## Źródło mastera (jedyne użycie pikseli spoza repo)

- **Plik:** załącznik autora w czacie 2026-12-06: `a01-e01-s01-05-the-unmapped-bridge.png` — noc, tramwaj na moście, panorama Warszawy (Pałac Kultury, Most-Widmo). Ten sam kadr istnieje w repo jako scena `assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png` (identyczny plik, SHA-256 `6746d1af…`).
- **Kopia mastera w repo:** `used_masters/the-unmapped-bridge.png` (bezstratny PNG 1600×672) — SHA-256: `6746d1af9bf7319452cb69e2394144795a2ff16774a50c46210278ffc507f1cc`
- Oryginały scen w `assets/**` pozostały **niezmienione**; nowe pliki dodano wyłącznie w `assets/media/acts/act-1/` (kopia mastera + MP4) oraz `ANIMATION_TEST/02-unmapped-bridge/`.

## Rewizja v2 (2026-12-06)

Pierwsza publikacja (v1) operowała na wersji JPEG mastera (załącznik oceniony wcześniej jako JPEG).
Po poprawce autora wszystkie dostarczale (MP4 FHD+AAC / silent / natywny, poster, QC) przebudowano
**z bezstratnego PNG** wprost z `assets/media/acts/act-1/ep01-sc01-tram-chase/`. Treść kadrów,
pipeline i parametry encode pozostały identyczne; zmieniła się wyłącznie podstawa bitowa mastera.

## Użycie mastera

- **Płyta tła + sprite tramwaju** — piksele 100% z mastera (brak re-generacji, brak AI img2img, brak nowej grafiki).
- Strefa zasłonięta przez tramwaj (mgła / dalszy brzeg / pokład) — **zrekonstruowana syntetycznie** (mirror/lerp/gradient + ziarno) wyłącznie na potrzeby animacji; nie jest to „oryginał” i nie tworzy nowej sceny.
- Kadr 0 filmu jest złożony z pikseli mastera; po H.264 (CRF 16) średni błąd 3,89 / max 57 (0–255), wyłącznie w jasnych punktach (iskra, okna).

## Narzędzia (bezpłatne, lokalne; zero usług zewnętrznych/API/kredytów)

- Python 3.11 + OpenCV (headless 4.12.0.88), NumPy, Pillow, imageio-ffmpeg 8.0.2 (bundled GPL FFmpeg 9.0.2 — użycie wewnętrzne, bez redystrybucji binariów).
- Encode H.264 High, yuv420p, BT.709, faststart; audio: cisza AAC-LC 48 kHz stereo 192 kb/s (film jest celowo niemy — brak ścieżki muzycznej/foley).
- Brak: GPU, modeli I2V, usług w chmurze, płatnych API.

## Pliki i SHA-256

| Plik | SHA-256 |
|---|---|
| `05_RENDER/the-unmapped-bridge_1080p24.mp4` | `7828a0f9ec2d9bf92edfcf74bdc5036b1f0a85feb70246c4fbc12069fbbc2b50` |
| `05_RENDER/the-unmapped-bridge_1080p24_silent.mp4` | `f95835dcc91df712ff825ef816ed87a58833b7d4743f9b25eb4bc63f309ee5ab` |
| `05_RENDER/the-unmapped-bridge_1600x672.mp4` | `23a6d45b9d03f03d8e19e15ed3d89b5167c57f547f19a669a55eeb003b78fd77` |
| `used_masters/the-unmapped-bridge.png` | `6746d1af9bf7319452cb69e2394144795a2ff16774a50c46210278ffc507f1cc` |
| `06_REPORT/qc-original-vs-video.jpg` | `dac73f10675a602b226a41192b2df814528b937384c7f8bd376900255028542f` |

Kamera: zamrożona. Ruch: wyłącznie tramwaj (transformacja sztywna, easing smootherstep). Tło poza strefą zrekonstruowaną: bitowo zgodne z masterem.
