# REKSIO — Character Bible / Karta postaci (v1.0)

Plansza referencyjna 4K: `REKSIO_plansza_referencyjna_4K.png` (3840 × 2160) + wersja `.jpg`.
Pojedyncze arkusze produkcyjne: `arkusze/01…05`.

---

## 1. CHARACTER LOCK (wklejaj do każdego promptu)

> **REKSIO** — stocky, bull-necked Eastern European MMA fighter, late 40s, weathered skin,
> thickset powerful build, broad shoulders, heavy arms. Shaved bald head with sheen,
> deep forehead wrinkles, heavy brow, deep-set pale grey eyes, broad flattened nose,
> thick grizzled dark-brown beard with grey streaks and heavy moustache.
> **Tattoos:** large red-and-black "REKSIO FIGHT TEAM" shield with a fighter silhouette on
> sternum and abdomen; small blue-green framed portrait tattoo on his right pec; colourful
> rectangular panel tattoo on his left pec; "TRUGOT" script on left shoulder;
> "D-CARS 4x4" car logo on left bicep.
> **Gear:** red boxing hand wraps, black and red PITBULL fight shorts with red "ZERO" and
> yellow "FORTUNA" stripes, red/black "FIGHT MODE" walkout jersey, black hooded robe.
> **Render:** photorealistic stylized 3D animated feature film character, cinematic studio
> lighting with rim light, gritty texture, faithful likeness, consistent proportions.

Zasada: **jedna twarz, jeden zestaw tatuaży, jeden strój bazowy**. Zmienia się tylko ujęcie,
mimika i rekwizyt — nigdy proporcje ani zarost.

---

## 2. Lista 30 ujęć

| # | Ujęcie | Blok |
|---|--------|------|
| 01 | A-pose, przód | A — obrót postaci |
| 02 | Trzy czwarte, przód | A |
| 03 | Profil (lewy) | A |
| 04 | Tył | A |
| 05 | Przód, ręce skrzyżowane | A |
| 06 | Trzy czwarte od tyłu | A |
| 07 | Neutralny, kontakt wzrokowy | B — mimika |
| 08 | Zimne, ostre spojrzenie | B |
| 09 | Ryk / okrzyk | B |
| 10 | Półuśmiech | B |
| 11 | Zmęczony uśmiech po walce, pot | B |
| 12 | Gryzak (mouthguard), pełna koncentracja | B |
| 13 | Jab (prosty lewy) | C — akcja |
| 14 | Prawy sierpowy / hak | C |
| 15 | Low kick | C |
| 16 | Klincz + kolano | C |
| 17 | Garda, oczy na przeciwniku | C |
| 18 | Zwycięstwo, ręce w górze | C |
| 19 | Jersey walkout FIGHT MODE | D — stylizacje |
| 20 | Spodenki, narożnik klatki | D |
| 21 | Szlafrok z kapturem | D |
| 22 | Z dwoma psami (pitbulle) | D |
| 23 | Stołek, ręcznik, woda | D |
| 24 | Bluza + siłownia | D |
| 25 | Detal: oczy i brew | E — detale |
| 26 | Detal: tatuaż REKSIO FIGHT TEAM | E |
| 27 | Detal: tatuaż D-CARS 4x4 | E |
| 28 | Detal: tatuaż TRUGOT | E |
| 29 | Detal: bandaż na pięści | E |
| 30 | Profil 3/4, rim light | E |

---

## 3. Paleta

| Rola | HEX |
|------|-----|
| Skóra | `#B98A6E` |
| Broda | `#4A3B30` |
| Siwizna | `#8C8377` |
| Bandaże | `#C0181B` |
| Spodenie | `#141414` |
| Akcent / brand | `#D61A1C` |
| Tło studia | `#141416` |

---

## 4. Produkcja

* Arkusze źródłowe (3 × 2 kadry, 1376 × 768) → `_src/`.
* Kompozycja planszy: `build_sheet.py` (Pillow). Zmiana kadrów = podmiana pliku w `_src/`
  i ponowne `python3 build_sheet.py`.
* Do animacji: trzymaj się bloku A jako proporcji wzorca, bloku B jako „mapy" mimiki
  (6 klatek bazowych) i bloku E jako referencji tatuaży przy każdym zbliżeniu.
