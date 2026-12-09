# Storyboard i plan zoomów / przejść — Test 05: „Warszawa w świetle”

**Czas:** 28,000 s · **672 klatki @ 24 fps** · **1920×1080** (aktywne `1920×806` + letterbox 137 px).  
**Materiał:** 10 pełnych plansz `1600×672` (0 wyciętych celów, 0 puppetów, 0 nakładek cząsteczkowych).  
**Plansza z faktycznego renderu:** [`storyboard_sheet.jpg`](storyboard_sheet.jpg) — **19 klatek** (10 środków ujęć solo + 9 środków przejść) w [`frames/`](frames/).

---

## 1. Rytm i krzywa kamery

- **Tempo 90 BPM:** `1 beat = 16 klatek (0,6667 s)`, `1 takt 4/4 = 64 klatki (2,6667 s)`.
- Każde przejście ma **16 klatek** i zaczyna się dokładnie na `f = 64·k` (`k = 1..9`), a jego środek wizualny przypada na `f = 64·k + 8` (ósemka po pierwszej nucie taktu).
- W ujęciach solo kamera interpoluje `(z, tx, ty)` funkcją **`smootherstep` `6t⁵−15t⁴+10t³`** po całym przedziale `span` — zerowe przyspieszenie i szarpnięcie (jerk) na początku i końcu ruchu.
- Macierz kamery (`cv2.INTER_CUBIC`): `a = 1,2·z`, `u = a·(x − tx) + 960`, `v = a·(y − ty) + 403`.
- **Strażnik źródła:** `tx ± 800/z ⊆ [0,1600]` oraz `ty ± 336/z ⊆ [0,672]` sprawdzane dla **20/20 kluczy przy imporcie** i dla **każdej z 672 klatek** w trakcie renderu. Strażnik wyłapał przed renderem dwa klucze (S3 start `ty 355→350`, S7 start `ty 372→370`).

## 2. Tabela ujęć i przejść co do klatki

| Krok | Klatki | Czas [s] | Kamera `(z, tx, ty)` / typ przejścia | Kotwica w masterze `(x, y)` |
|---|---|---|---|---|
| **S1 solo** | 0–63 | 0,00–2,67 | `(1,045; 825; 345)` → najazd w tunel metra | tunel `(832, 290)` |
| **T12** | 64–80 | 2,67–3,38 | **Zoom-through:** `anchor_glide` + radial blur 5 próbek + ciepły bloom | S1 `(832,290)` ↔ S2 `(800,360)` |
| **S2 solo** | 81–127 | 3,38–5,29 | `(1,085; 800; 355)` → `(1,185; 800; 368)` wzdłuż osi schodów | oś sufitu `(800, 360)` |
| **T23** | 128–144 | 5,33–6,04 | **Luma-wipe:** jasne piksele S3 wchodzą najpierw; sweep od góry-środka w prawy dół | taśma światła → smuga |
| **S3 solo** | 145–191 | 6,04–7,96 | `(1,050; 825; 350)` → `(1,150; 898; 322)` po schodach ku PKiN | zegar PKiN `(1002, 140)` |
| **T34** | 192–208 | 8,00–8,71 | **Match-zoom PKiN:** `anchor_glide` + radial blur 3 próbki + złoty bloom | S3 `(1002,140)` ↔ S4 `(900,385)` |
| **S4 solo** | 209–255 | 8,71–10,63 | Cofnięcie `(1,170; 898; 368)` → `(1,075; 850; 350)` nad morzem świateł | tarcza `(900, 385)` |
| **T45** | 256–272 | 10,67–11,38 | **Whip-pan L→R:** `±300 px`, rozmycie poziome do 47 px, overscan z wzoru | bursztyn → magenta |
| **S5 solo** | 273–319 | 11,38–13,29 | Najazd w neon `(1,055; 790; 350)` → `(1,170; 705; 332)` | neon `(615, 315)` |
| **T56** | 320–336 | 13,33–14,04 | **Counter-zoom:** najazd w neon ↔ cofnięcie od okna, `anchor_glide` | S5 `(615,315)` ↔ S6 `(605,335)` |
| **S6 solo** | 337–383 | 14,04–15,96 | Cofnięcie `(1,155; 705; 345)` → `(1,050; 795; 342)` w ulicę | okno `(605, 335)` |
| **T67** | 384–400 | 16,00–16,71 | **Zasłona mgły:** przestrzenny front od dołu kadru + chłodny screen bloom | dół → niebo ze śniegiem |
| **S7 solo** | 401–447 | 16,71–18,63 | Cofnięcie `(1,125; 885; 370)` → `(1,045; 805; 340)` nad dachy | mapa na stole `(1155, 535)` |
| **T78** | 448–464 | 18,67–19,38 | **Match mapa→woda:** `anchor_glide` + luma bloom w prawym dolnym rogu | S7 `(1155,535)` ↔ S8 `(1180,525)` |
| **S8 solo** | 465–511 | 19,38–21,29 | Najazd nad wodę `(1,045; 825; 345)` → `(1,130; 888; 362)` | ulice pod wodą `(1180, 525)` |
| **T89** | 512–528 | 21,33–22,04 | **Match horyzontu:** gaussowski pas poświaty na `y=0,43·H` + luma dissolve | linia horyzontu |
| **S9 solo** | 529–575 | 22,04–23,96 | Najazd w zachód `(1,045; 812; 345)` → `(1,140; 896; 322)` | poświata/ptaki `(1080, 300)` |
| **T910** | 576–592 | 24,00–24,71 | **Zachód → świt:** `anchor_glide` na słońcu + brzoskwiniowy bloom `0,30` | S9 `(1080,300)` ↔ S10 `(960,280)` |
| **S10 solo** | 593–633 | 24,71–26,38 | Cofnięcie `(1,135; 892; 340)` → `(1,045; 805; 336)` do pełnej panoramy | wschodzące słońce `(960, 280)` |
| **Outro** | 634–671 | 26,38–28,00 | Wygaszenie obrazu f634–652; karta `WARSAW FIVE / WARSZAWA W ŚWIETLE` f644–671 | czysta czerń + typografia |

## 3. Gwarancja braku czarnych brzegów w ruchomych przejściach

W przejściach `anchor_glide` (T12, T34, T56, T78, T910) i `whip_pan` (T45) obraz jest dodatkowo przesuwany już **w przestrzeni ekranu `1920×806`**. Aby przesunięcie nigdy nie odsłoniło tła:

1. **`anchor_glide(img, pt, target, bump)`:** po skali `s` wokół `pt` i przesunięciu `(dx, dy)` lewy/górny brzeg wynosi `pt·(1−s) + d ≤ 0`, a prawy/dolny `pt + (dim−pt)·s + d ≥ dim`. Skrypt wylicza minimalne `need_x = max(dx/pt_x, −dx/(W−pt_x))`, analogicznie `need_y`, i przyjmuje `s = 1 + max(min_zoom·bump, need_x, need_y)·1,03`.
2. **`shift_with_overscan(img, dx, dy)`:** przyjmuje `s = max(W/(W−2|dx|), H/(H−2|dy|))·1,02` wokół środka kadru przed przesunięciem.
3. **Weryfikacja wykonawcza po dekodowaniu H.264:** `package_deliverables.py` sprawdza średnią jasność skrajnych **2 kolumn i 2 wierszy** aktywnego obrazu we wszystkich **153 klatkach przejść** — każda klatka przeszła warunek `średnia > 3/255` (**PASS 153/153**).

## 4. Klatki QA przed pełnym renderem

Przed renderem 672 klatek wygenerowano i obejrzano **19 klatek QA** (`04_WORKING_FILES/previews/qa_contact_grid.jpg`): wszystkie 10 ujęć w połowie ruchu solo oraz wszystkie 9 przejść dokładnie w szczycie (`w = 0,5`). Pełną rozdzielczość sprawdzono dodatkowo dla `f072` (zoom-through), `f200` (match-zoom PKiN) i `f264` (whip-pan).
