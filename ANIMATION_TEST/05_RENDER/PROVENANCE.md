# Pochodzenie materiału (Provenance) i integralność plików

**Test:** *WARSAW FIVE — Pokój map (Animation Test 01)*  
**Data:** 2026-12-06 (UTC)  
**Pełne dane maszynowe:** `PROVENANCE.json` oraz `verification.json`

---

## 1. Zasada „read-only” dla oryginałów

Oryginalne pliki w `assets/img/**` oraz `assets/media/**` były wyłącznie odczytywane. `git diff -- assets/` jest pusty — żaden oryginalny zasób projektu nie został nadpisany, przesunięty ani przerysowany.

W katalogu `used_masters/` zapisano **dokładne kopie** 6 masterów użytych w filmie. Dla każdej kopii ponownie policzono SHA-256 i porównano z oryginałem oraz z inwentarzem `01_SOURCE_SELECTION/full_inventory_audit.json` — **6/6 kopii jest bitowo identycznych z oryginałami**.

## 2. Wykaz użytych masterów

| Ujęcie | Oryginał (read-only) | Kopia w `05_RENDER/used_masters/` | Rozdzielczość |
|---|---|---|---|
| S1 | `assets/img/locations/location-srodmiescie-courtyard-rain.png` | `used_masters/location-srodmiescie-courtyard-rain.png` | 1600×672 |
| S2 | `assets/img/scenes/scene-04-under-the-courtyard.png` | `used_masters/scene-04-under-the-courtyard.png` | 1600×672 |
| S3 | `assets/media/acts/act-2/act2-ep06-courtyard-stairs.png` | `used_masters/act2-ep06-courtyard-stairs.png` | 1600×672 |
| S4 | `assets/media/acts/act-2/act2-ep07-map-room-wide.png` | `used_masters/act2-ep07-map-room-wide.png` | 1600×672 |
| S5 | `assets/img/scenes/scene-06-the-map-room.png` | `used_masters/scene-06-the-map-room.png` | 1600×672 |
| S6 | `assets/media/acts/act-2/act2-group-map-room.png` | `used_masters/act2-group-map-room.png` | 1600×672 |

Sumy SHA-256 wszystkich powyższych plików oraz skryptów roboczych znajdują się w `PROVENANCE.json`.

## 3. Co jest pochodne, a co nowe (i jak powstało)

- **Nowe ilustracje / postacie / tła generowane przez AI:** **BRAK (0)**. Nie użyto Image-to-Video ani generatora obrazów.
- **Separacja warstw i czyszczenie tła** (`04_WORKING_FILES/layers/`): wyprowadzone wyłącznie z pikseli powyższych masterów — wyrównanie homografią SIFT+RANSAC, maski wielokątne + GrabCut, dopasowanie koloru sąsiednich pikseli, pożyczanie tekstury z bliźniaczej planszy Pokoju map (poza maskami obu wersji postaci), inpainting OpenCV Telea i ziarno z czystego paska oryginalnej planszy. To warstwy robocze pod paralaksę, niewidoczne tam, gdzie stoją postacie — nie nowe tła artystyczne.
- **Efekty 2D proceduralne** (deszcz, fale na kałużach, drobiny pyłu, słup pary z szumu wartościowego, stożki świateł, błysk na mapie, winieta, dithering/ziarno): generowane matematycznie w `render_animation.py` i nakładane w trybie screen / alpha w kolorystyce plansz.
- **Karta końcowa:** jedyny nowy element graficzny to tekst `WARSAW FIVE` / `ODCINEK 6–7 · POKÓJ MAP` na czarnym tle po wyjściu obrazu (font systemowy DejaVu Sans, licencja Bitstream Vera / DejaVu).
- **Dźwięk** (`04_WORKING_FILES/audio/warsaw_five_maproom_score_and_foley_48k24.wav`):
  - muzyka (pianino filcowane + pad Dm(add9) → Gm/D → Bbmaj7) i foley (deszcz, grzmoty, pukanie 3–2–4, dudnienie włazu, whoosh, krople, klik PLAY/STOP i szum kasety) zostały **zsyntezowane proceduralnie w NumPy/SciPy** przez `build_soundtrack.py` (deterministyczny seed `1948`);
  - **zero zewnętrznych sampli**, zero materiału pobranego z sieci, zero TTS / lektora;
  - miks master: 48 kHz / 24-bit stereo, **−15,3 LUFS**, true peak **−1,5 dBFS**, LRA **6,2 LU** (po enkodowaniu AAC).

## 4. Pliki wynikowe i ich sumy kontrolne

| Plik | Rozmiar | SHA-256 |
|---|---:|---|
| `warsaw_five_pokoj_map_1080p24.mp4` (obraz + dźwięk) | 34 949 842 B (33,33 MiB) | `5b69a29f2abda3f0c55c3f87b5281d6d87a298d3d6339dc7e47c8f5061699278` |
| `warsaw_five_pokoj_map_1080p24_silent.mp4` (sam obraz, `-c:v copy -an`) | 34 046 675 B (32,47 MiB) | `bfc397af91ea306271384402f4acc7350dc68de8bc736ff854a03adb1ff680f3` |

Oba pliki mają kontener MP4 z `+faststart`, bez znaków wodnych. Pełny raport dekodowania i pomiarów: `verification.json`.
