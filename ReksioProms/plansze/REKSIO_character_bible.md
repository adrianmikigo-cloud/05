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

## 1a. FACE LOCK (plansza twarzy — `REKSIO_plansza_twarzy_4K.png`)

> **Identical man, do NOT beautify.** Bald shaved scalp with sheen, broad domed forehead with
> four deep horizontal wrinkles, very heavy protruding brow ridge with a permanent frown crease,
> small deep-set pale grey-blue eyes with hooded lids, heavy under-eye bags, crow's feet,
> large fleshy broad nose with a rounded reddish bulbous tip, wide flared nostrils and a slight
> bend to his left, thick fleshy cheeks and heavy jowls, deep nasolabial folds, wide mouth with
> thin lips, big protruding ears, sun-damaged freckled skin with visible pores and age spots,
> very dense full dark-brown beard streaked with grey + thick moustache, natural uneven line.

**Wersje planszy twarzy**
- `REKSIO_plansza_twarzy_dark_4K.png` — edycja ciemna (rekomendowana, zgodna z zatwierdzonym kierunkiem;
  referencje: `_approved/image-1.png`, `_approved/image-2.png`), skrypt `build_face_sheet_dark.py`
- `REKSIO_plansza_twarzy_mlodsza_4K.png` — wersja młodsza / szczuplejsza (~38 lat),
  skrypt `build_face_sheet_young.py`, źródła `_src4/`
- `REKSIO_plansza_twarzy_v3_4K.png` — wersja v3: ~36 lat, wyraźnie szczuplejsza twarz,
  bliżej oryginału, skrypt `build_face_sheet_v3.py`, źródła `_src5/`
- `REKSIO_plansza_twarzy_4K.png` — edycja jasna (papierowa), skrypt `build_face_sheet.py`

- `REKSIO_plansza_twarzy_v6_4K.png` — wersja v6 (aktualna): jak v5 (najbliżej oryginału, minimalne
  cienie pod oczami) + **nos trochę mniejszy i w naturalnym kolorze skóry** (bez czerwieni i różowego
  czubka, równy rumieniec na całej twarzy); skrypt `build_face_sheet_v6.py`, źródła `_src10/`
- `REKSIO_plansza_twarzy_v5_4K.png` — wersja v5 (najnowsza, **najbliżej oryginału**): ~33 lata,
  wąska twarz, ostra żuchwa, smukłe policzki, **minimalne cienie pod oczami** (gładka dolna powieka,
  bez worków), zachowany duży mięsisty nos, ciężki wał brwiowy, odstające uszy; generowana na bazie
  oryginalnych zdjęć (`928941313_...jpg`, `841544844_...jpg`), skrypt `build_face_sheet_v5.py`,
  źródła `_src9/`
- `REKSIO_plansza_twarzy_v4_4K.png` — wersja v4 (najnowsza twarz): ~33 lata, wąska twarz,
  ostra żuchwa, smukłe policzki, policzki bez worków pod oczami, **gruba szyja, mocne kaptury,
  szerokie barki** (szczuplejsza, ale umięśniona), skrypt `build_face_sheet_v4.py`, źródła `_src7/`
- `REKSIO_plansza_sylwetki_4K.png` — **plansza sylwetki** (30 ujęć: obrót, tułów, muskulatura,
  trening, stroje) w wersji lean & muscular (~183 cm, ~82 kg, niski tłuszcz, V-taper),
  skrypt `build_body_sheet.py`, źródła `_src8/`
- `REKSIO_2D_animation_sheet_4K.png` — model sheet **2D / pozytywna postać** (30 kadrów:
  obrót, mimika, pozy, style 2D, sceny), skrypt `build_2d_sheet.py`, źródła `_src2d/`

**Seria stylistyczna — 10 wersji animowanych** (`build_style_sheets.py`, źródła `_src_style/`)
- 01 `2D FLAT` · 02 `2D ARCANE` · 03 `2D SITCOM` (żółta skóra, wielkie oczy) · 04 `2.5D CUT-OUT`
- 05 `3D ANIMACJA` · 06 `ANIME` · 07 `KOMIKS` · 08 `2D KLASYKA` · 09 `CLAYMATION` · 10 `GRA 3D`
- każda plansza 4K = 6 ujęć (przód, 3/4, profil, ryk, uśmiech, półpostać) + paleta i nota stylu
- przegląd: `REKSIO_style_board_4K.png/.jpg` (`build_style_overview.py`), galeria `ReksioProms/style.html`

**Kampania odzieżowa — TEAM REKSIO (styl 07, komiks)** (`build_ad_boards.py`, źródła `_src_ad/`)
- 10 plansz reklamowych 3840×2160: 01 rashguard, 02 spodenie do walki, 03 owijacze, 04 bluza treningowa,
  05 t-shirt, 06 hoodie, 07 kurtka varsity, 08 czapka, 09 cargo joggers, 10 lookbook
- layout: nagłówek (TEAM REKSIO), kategoria (SPORTOWO / NA CODZIEŃ), nazwa produktu, hasło, 3 cechy, CTA, stopka
- logo: tarcza — czarna, czerwony obrys, monogram `TR`; wariant „official apparel" w pasku podpisu artworku
- typografia: Bangers (nagłówki) + Anton (reszta), SIL OFL 1.1, pliki `_src_fonts/`
- przegląd: `REKSIO_ad_campaign_board_4K.jpg`, galeria `ReksioProms/kolekcja.html`

**Propozycje reklamy — 10 stylów (zawsze z logo)** (`build_style_ads.py`, źródła `_src_ads2/`)
- 01 2D FLAT (rashguard) · 02 2D ARCANE (hoodie) · 03 2D SITCOM (t-shirt) · 04 2.5D CUT-OUT (cargo)
- 05 3D ANIMACJA (varsity) · 06 ANIME (spodenie do walki) · 07 KOMIKS INK (bluza) · 08 2D KLASYKA (t-shirt + czapka)
- 09 CLAYMATION (top treningowy) · 10 GRA 3D (pełny strój)
- **logo** — oryginalny plik `logo/RTLogo.jpg`, przetworzony na `_src_logo/logo_rgba.png` (alfa z bieli),
  zawsze na kremowej tabliczce 620 px w tym samym miejscu planszy
- przegląd: `REKSIO_style_ads_board_4K.jpg`, galeria `ReksioProms/propozycje.html`

**Kolekcja bluz 2026 — logo na odzieży** (`build_hoodie_boards.py`, źródła `_src_bluzy/`)
- 10 bluz: hoodie classic, zip hoodie, crewneck, oversize, heavyweight, sleeveless, hood up,
  two-tone, field/olive, acid wash — postać w CAŁEJ sylwetce, styl ręcznej animacji 2D (baza `s8_disney`)
- nadruk: realne logo z `plansze/_src_logo/` wklejane na piersi po wyliczeniu pozycji (`chest_box`)
  warianty: `logo_rgba.png` (czarna tarcza, jasna bluza) · `logo_light.png` (kremowa tarcza, ciemna bluza)
  · `logo_cream_text.png` (czarna tarcza + kremowy napis, bluza czerwona)
- blend nadruku: alpha 0.93 × (0.72 + 0.38 × luminancja tkaniny) — nadruk łapie cienie materiału
- przegląd: `REKSIO_bluzy_board_4K.jpg`, galeria `ReksioProms/bluzy.html`

Galeria online: `ReksioProms/plansze.html` → https://adrianmikigo-cloud.github.io/05/ReksioProms/plansze.html

Kolejność pracy przy twarzy: najpierw generuj **jeden arkusz bazowy** (6 ujęć, 3 × 2), a potem
podawaj go jako **pierwszy obraz referencyjny** do kolejnych arkuszy — to trzyma tożsamość.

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

## 2a. Plansza twarzy — 30 ujęć (light sheet)

| # | Ujęcie | Blok |
|---|--------|------|
| 01 | przód | A — kąty |
| 02 | 3/4 w lewo | A |
| 03 | 3/4 w prawo | A |
| 04 | profil lewy | A |
| 05 | profil prawy | A |
| 06 | z dołu (hero) | A |
| 07–12 | neutral / złość / ryk / półuśmiech / zmęczenie / gryzak | B — mimika |
| 13–18 | determinacja / ból / oczy zamknięte / śmiech / ostre spojrzenie / zaskoczenie | C — emocje |
| 19–24 | hard key / low-key / soft front / ciepły spot / rim / światło księżyca | D — światło |
| 25–30 | oczy / nos+usta / ucho+skroń / policzek / broda / 3/4 z potem | E — detale |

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
