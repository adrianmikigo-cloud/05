# Storyboard i plan montażu — Test 04: Nocny tramwaj „Czwórka” (odc. 1, sc. 01)

**Czas:** 28,000 s · **672 klatki @ 24 fps** · aktywny obraz **1920×806** (`2,381:1`) w kadrze **1920×1080** (letterbox 137 px góra/dół).  
**Montaż:** **1 twarde cięcie** (S1→S2 na dzwonku odjazdu, `f86 = 3,583 s`) + **6 rozpuszczeń motywowanych światłem** po **16 klatek** (`smoothstep`).  
Plansza z faktycznego renderu: [`storyboard_sheet.jpg`](storyboard_sheet.jpg) (16 klatek 1920×1080 w [`frames/`](frames/)).  
Siatka kontrolna skrajnych położeń kamery: `04_WORKING_FILES/layers/check_S{1..8}_motion{0,1}.jpg` (regenerowana przez `prepare_layers_tram.py`; spoczynek **MAE = 0,0000/255** we wszystkich 8 ujęciach).

---

## 1. Konwencja kamery multiplane i granice źródła

Dla głębi `p ∈ [0, 1]` macierz FORWARD (`cv2.warpAffine`, bez `WARP_INVERSE_MAP`) wynosi:

```text
z_eff = 1 + (z − 1)·p
a     = 1,2 · z_eff
u     = a·(x + 72) + 960 − a·872 − 1,2·(tx − 800)·z·p + 1,2·sway_dx
v     = a·(y + 72) + 403 − a·408 − 1,2·(ty − 336)·z·p + 1,2·sway_dy
```

- Przy `z = 1`, `(tx, ty) = (800, 336)` i `sway = 0` wszystkie głębie pokrywają się idealnie (rejestracja fringe-celów).
- `(z, tx, ty)` interpolowane są funkcją `smoothstep` po całym przedziale `span = [f0, f1]`, łącznie z klatkami dissolve — prędkość kamery jest ciągła na łączeniach.
- **Strażnik źródła:** w każdej klatce sprawdzana jest asercja `tx ± 800/z ⊆ [0, 1600]` oraz `ty ± 336/z ⊆ [0, 672]` dla `p = 1,0` (wszystkie **16/16 kluczy** dodatkowo w `prepare_layers_tram.py`). Podczas budowy warstw strażnik wyłapał i skorygował 3 klucze (S1 start `tx 840→828`, S3 start `ty 358→352`, S7 koniec `tx 835→832`).
- **Kołysanie wagonu (`sway_dx`, `sway_dy`):** we wnętrzach S3–S6 jest **wspólne dla wszystkich płaszczyzn**, więc dłonie nie odrywają się od książki, drążka ani nastawnika. W S5 dochodzi wspólny przechył na łuku o tej samej krzywej dla wszystkich trzech zakrętów.

## 2. Oś montażowa co do klatki

| Ujęcie | Klatki (`span`) | Sekundy | Wejście / wyjście | Kamera start → koniec `(z, tx, ty)` | Głębie `p` | Cue obraz / audio |
|---|---|---|---|---|---|---|
| **S1** | 0–85 | 0,00–3,58 | Fade-in f0–9; **CUT f86** | `(1,045; 828; 350)` → `(1,120; 880; 362)` | tło `0,86`, tram `0,94`, wiata `0,98`, klucz/mapa `1,00` | Deszcz 2.5D + kręgi na bruku; puls reflektorów 3,50 s; **dwugłos dzwonka 3,45 / 3,583 s** |
| **S2** | 86–161 | 3,58–6,71 | CUT; wyjście **T23** f146–161 | `(1,050; 825; 350)` → `(1,130; 860; 348)` | tło `0,88`, tram `0,95`, 5 postaci `1,00` | 6 mokrych kroków 3,95–5,50 s; snop reflektora + mgła; **syk i stuk drzwi 5,85–6,21 s** |
| **T23** | 146–161 | 6,08–6,71 | Dissolve 16 kl. | — | — | Ciepło otwartych drzwi wypełnia kadr (screen `≤0,22`) → wnętrze przy mapie |
| **S3** | 146–237 | 6,08–9,88 | Wejście T23; wyjście **T34** f222–237 | `(1,055; 800; 352)` → `(1,140; 805; 368)` | kabina `0,90`, Kuba/Mila `0,98`, książka `0,99`, Zosia/Antek/Nina `1,00` | **PLAY kasety Niny 7,00 s** + kontrolka REC; ołówek Zosi 7,35–8,85 s; latarnie R→L 7,35 / 8,55 / 9,50 s |
| **T34** | 222–237 | 9,25–9,88 | Dissolve 16 kl. | — | — | **Ukośny wycieracz latarni R→L** (przejście między kątami wnętrza) + whoosh latarni 9,50 s |
| **S4** | 222–313 | 9,25–13,04 | Wejście T34; wyjście **T45** f298–313 | `(1,055; 815; 352)` → `(1,135; 858; 352)` | kabina `0,90`, Zosia + tułów Kuby + ramię `1,00` | **Szarpnięcia 10,15 s i 10,95 s**: ramię `-3,2°` wokół `[1108,262]`, tułów `+0,85 px`; martwy dzwonek, tempo szyn bez zmian |
| **T45** | 298–313 | 12,42–13,04 | Dissolve 16 kl. | — | — | Drugi ukośny wycieracz latarni R→L + whoosh 12,68 s |
| **S5** | 298–391 | 12,42–16,29 | Wejście T45; wyjście **T56** f376–391 | `(1,055; 800; 352)` → `(1,130; 812; 356)` | kabina `0,90`, Mila + Antek/mapa + drążek `1,00` | **3× zakręt 13,15 / 14,20 / 15,25 s**: ta sama krzywa przechyłu, stoper, rozbłysk łuków mapy i 3× komórka D5–C5–A4 |
| **T56** | 376–391 | 15,67–16,29 | Dissolve 16 kl. | — | — | Złote łuki mapy Antka przechodzą w złote szyny przed szybą Wandy (screen `≤0,22`) |
| **S6** | 376–467 | 15,67–19,46 | Wejście T56; wyjście **T67** f452–467 | `(1,055; 830; 350)` → `(1,140; 888; 350)` | kabina `0,90`, Wanda + pulpit `1,00` | Wycieraczka 16,05 / 17,65 / 19,10 s; **ząbek nastawnika 16,30 s**; narastanie złotych szyn i tonu silnika |
| **T67** | 452–467 | 18,83–19,46 | Dissolve 16 kl. | — | — | Pionowa fala złota przechodzi z szyn w odbicie na Wiśle pod mostem |
| **S7** | 452–545 | 18,83–22,71 | Wejście T67; wyjście **T78** f530–545 | `(1,112; 878; 345)` → `(1,045; 832; 342)` | kratownica/miasto `0,86`, pokład mostu `0,93`, tram `1,00` | **Wydrążony pogłos stalowego mostu 18,9–22,1 s**; szklane arpeggio 18,95–21,50 s; migotanie miasta i muszla na Wiśle |
| **T78** | 530–545 | 22,08–22,71 | Dissolve 16 kl. | — | — | Chłodno-ciepła mgła znad rzeki gęstnieje w snop reflektora „czwórki” na Woli |
| **S8** | 530–671 | 22,08–28,00 | Wejście T78; fade obrazu f612–632 | `(1,125; 868; 358)` → `(1,045; 810; 350)` | ulica `0,88`, tram + snop `0,97`, latarnia `1,00` | **Iskry pantografu 23,40 / 25,10 s**; **rozbłysk wiaty-widma 24,60 s** (bez hamowania); odległy dzwonek we mgle 26,15 s |
| **Outro** | 624–671 | 26,00–28,00 | Karta na czerni | — | — | `WARSAW FIVE` / `ODC. 1 · NOCNY TRAMWAJ`: najazd alfa f624–642, hold f642–666, wygaszenie f667–671; audio fade-out ostatnie 1,30 s |

## 3. Separacja warstw (27 celów fringe-RGBA + 26 masek FX float16)

Każdy cel jest wycinany z oryginału przez GrabCut / wielokąt z miękką krawędzią (guard o szerokości `max_shift_master_px + 3`, a dla ramienia Kuby dodatkowo `+15 px` na obrót) i nakładany z powrotem **na niezmienioną planszę źródłową** (metoda *fringe-cel nad oryginałem* — bez inpaintingu dużych dziur i bez utraty malowania tła).

- **S1 (3 cele):** `tram` (`0,94`), `shelter` (`0,98`), `fg_map_key` (`1,00`). FX: puls szyldu rozkładu, szyby wagonu, reflektory, poślizg odbić na mokrym bruku, 95 smug deszczu w głębi `p∈[0,90;1,00]`, 16 eliptycznych kręgów na bruku.
- **S2 (6 celów):** `tram` (`0,95`), `zosia`, `kuba`, `mila`, `antek`, `nina` (`1,00`). Snop reflektora i oświetlenie drzwi projektowane macierzą `F_tram` (przylegają do wagonu); 80 smug deszczu + 22 drobiny mgły w snopie.
- **S3 (6 celów):** `kuba`, `mila` (`0,98`), `table_book` (`0,99`), `antek`, `zosia`, `nina` (`1,00`). Palce Antka leżą na książce bez szwu (sprawdzone w zbliżeniu 1:1). Maska szyb = wielokąty okien ∩ (`B > R + 8` turkus szkła LUB jasne latarnie) — smugi nigdy nie wchodzą na drewniane śródszybie.
- **S4 (3 cele):** `zosia` (`1,00`), `kuba_body` (`1,00`), `kuba_arm` (`1,00`, pivot `[1108,262]`, maks. obrót `−3,2°`, testowany w `check_S4_max_tug.jpg` do `−3,4°`). Pięść schodzi w dół po sznurku uchwytu bez odrywania się od niego.
- **S5 (3 cele):** `mila`, `antek_map`, `pole_fg` (wszystkie `1,00`). `pole_fg` (mosiężny drążek) leży przed dłonią Mili na tej samej głębi — zero poślizgu chwytu przy przechyle wagonu.
- **S6 (2 cele):** `console` (`1,00`), `wanda` (`1,00`). Dłoń Wandy i korbka nastawnika mają identyczne `p` — zero względnego ruchu ręka–rekwizyt (sprawdzone w zbliżeniu 1:1).
- **S7 (2 cele):** `deck` (`0,93`), `tram` (`1,00`) nad kratownicą/miastem (`0,86`). Odbicia w Wiśle modulowane pionową muszlą; okna wagonu delikatnie reagują na stukot wózków.
- **S8 (2 cele):** `tram` (`0,97`), `lamp_post` (`1,00`) nad ulicą (`0,88`). Snop reflektora i iskry pantografu używają `F_tram`, więc są sztywno zespolone z wagonem podczas cofania kamery.

## 4. Klatki QA przed pełnym renderem

Przed uruchomieniem 672-klatkowego renderu wygenerowano i obejrzano:
1. Siatkę `layers_motion_grid.jpg` (16 skrajnych klatek paralaksy S1–S8) i zbliżenia 1:1 styków warstw w S3/S6.
2. Pełnoklatkowy test maksymalnego szarpnięcia `check_S4_max_tug.jpg`.
3. **16 klatek QA** z pełnym FX i finiszerem (`04_WORKING_FILES/previews/qa_contact_grid.jpg` — klatki `20, 76, 96, 140, 154, 196, 229, 245, 264, 341, 384, 428, 496, 590, 616, 662`), zatwierdzone przed renderem (`--previews`).
