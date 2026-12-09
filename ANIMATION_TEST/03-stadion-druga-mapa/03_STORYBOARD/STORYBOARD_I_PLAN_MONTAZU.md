# Storyboard i plan montażu — Test 03: Stadion Narodowy / Druga mapa

**Czas:** 28,000 s · **672 klatki @ 24 fps** · aktywny obraz **1920×806** (`2,381:1`) w kadrze **1920×1080** (letterbox 137 px).  
Plansza z faktycznego renderu: [`storyboard_sheet.jpg`](storyboard_sheet.jpg) (16 klatek w `frames/`).

## Konwencja kamery multiplane i granice źródła

Dla głębi `p` macierz FORWARD (`cv2.warpAffine` bez `WARP_INVERSE_MAP`) wynosi:

```text
z_eff = 1 + (z − 1)·p
a     = 1,2 · z_eff
u     = a·(x + 72) + 960 − a·872 − 1,2·(tx − 800)·z·p + 1,2·extra_dx
v     = a·(y + 72) + 403 − a·408 − 1,2·(ty − 336)·z·p + 1,2·extra_dy
```

- Przy `z = 1` i `(tx, ty) = (800, 336)` wszystkie głębie pokrywają się idealnie (rejestracja celów).
- Każde ujęcie interpoluje `(z, tx, ty)` funkcją `smoothstep` po całym przedziale widoczności `span = [f0, f1]` (łącznie z klatkami rozpuszczeń), więc **prędkość kamery nie skacze w środku dissolve’u**.
- W każdej klatce sprawdzana jest asercja `tx ± 800/z ⊆ [0,1600]` i `ty ± 336/z ⊆ [0,672]`. Ponieważ granice kadru są monotoniczne w `p` i dla `p=0` pokrywają całą planszę, warunek dla `p=1,0` dowodzi braku wyjścia poza źródło **dla wszystkich głębi `p∈[0,1]`**.

## Oś montażowa (co do klatki)

| Ujęcie | Klatki (`span`) | Sekundy | Typ cięcia / przejścia | Kamera start → koniec `(z, tx, ty)` | Głębie `p` | Cue audio / sync |
|---|---|---|---|---|---|---|
| **S1** | 0–85 | 0,00–3,58 | Fade-in f0–12; **cut** f86 | `(1,045; 832; 336)` → `(1,165; 912; 336)` | plansza `0,90` | Wiatr znad Wisły, szum miasta, D4 (0,70 s), F4 (2,55 s) |
| **S2** | 86–169 | 3,58–7,04 | Wjście cut; wyjście **T23** f154–169 | `(1,055; 800; 352)` → `(1,135; 810; 336)` | tło `0,90`, 4 postacie `1,00` | **Zamek bariery f86 (3,583 s)**, kroki na mokrym betonie co 0,48 s, A4 (4,85 s) |
| **S3** | 154–256 | 6,42–10,67 | Wejście T23; wyjście **T34** f239–256 | `(1,055; 800; 350)` → `(1,155; 800; 336)` | tło `0,90`, 5 postaci `1,00` | Kroki w pogłosie tunelu 2,2 s, C5 (7,10 s), powiew łuku (szczyt f248) |
| **S4** | 239–330 | 9,96–13,75 | Wejście T34; **cut** f331 | `(1,140; 800; 352)` → `(1,065; 800; 322)` | miska `0,88`; postacie + balustrada `1,00` | E5 (10,35 s), A4 (12,40 s), otwarty pogłos miski 3,6 s |
| **S5** | 331–427 | 13,79–17,79 | Wejście cut na PLAY; wyjście **T56** f412–427 | `(1,060; 800; 336)` → `(1,150; 888; 340)` | trybuny `0,91`, Nina + Antek `1,00` | **PLAY f331 (13,792 s)**, wskaźnik REC/PLAY 13,85–17,25 s, wow/flutter, przewijanie 16,95 s, STOP 17,25 s |
| **S6** | 412–511 | 17,17–21,29 | Wejście T56; wyjście **T67** f494–511 | `(1,085; 858; 352)` → `(1,180; 900; 368)` | korytarz `0,88`; grupa+mapa `0,98`; tułów i ramię Wiktora `1,00` | Klik latarki f409 (17,042 s), F4 (17,60 s), błysk pióra 18,25–20,40 s (5 dzwonków) |
| **S7** | 494–589 | 20,58–24,54 | Wejście T67; wyjście **T78** f576–589 | `(1,160; 815; 362)` → `(1,065; 810; 344)` | posadzka `0,90`, 6 postaci `0,98` | Rozbłysk siatki f502 (20,92 s), D5 (21,10 s), arpeggio dzwonków 21,05–22,65 s |
| **S8** | 576–671 | 24,00–28,00 | Wejście T78; fade obrazu f634–652 | `(1,050; 800; 336)` → `(1,120; 805; 332)` | miska i panorama `0,88`, piątka `0,98` | Poranny wiatr, F#4 (24,35 s), D5 (25,55 s), D4 (26,45 s), globalny fade-out ostatnich 1,20 s |
| **Outro** | 644–671 | 26,83–28,00 | Karta na czerni | — | — | Hold napisu f660–666, wygaszenie napisu f666–671 |

## FX i ruch warstw w poszczególnych ujęciach

- **S1:** niezależne fazy migotania okien miasta (`S1_city_lights` × pole fazowe bicubic), powolny puls czerwieni miski (`0,05–0,085`), pozioma muszla odbić na Wiśle (`0,11` w szczycie), 24 drobiny w oddaleniu.
- **S2:** fala biało-czerwonego oświetlenia przechodząca po splocie fasady (maska zawiera luminancję oryginału → maszty i spawy pozostają ciemne, siła `≤0,11`), narastająca poświata Bramy 7 (`0,08 → 0,34` przed T23), 10 bardzo subtelnych kręgów na mokrych plamach (gain `0,35`), mikro-oddechy `0,50 px`.
- **S3:** rozświetlenie łuku (`0,06 → 0,40` w wejściu do T34) i miękkie drżenie snopów (`0,045`), 44 drobiny kurzu w świetle, odbicia w kałużach, mikro-oddechy `0,50 px`.
- **S4:** wygaszanie rozbłysku przejścia T34 w poświacie boiska, pojedyncze delikatne mrugnięcie świetlówek w rogach (`≤0,055`), **brak mikro-oddechów** (dłonie Mili oparte o betonową balustradę). Balustrada i postacie mają to samo `p=1,00`, więc nie rozjeżdżają się względem siebie.
- **S5:** chłodny błysk reflektora w lewym górnym rogu (`0,07–0,09`), mały czerwony punkt wskaźnika przy dłoniach Niny tylko między PLAY a STOP (`13,85 ≤ t < 17,25 s`), mikro-oddechy `0,35 px` w przeciwfazie Niny i Antka.
- **S6:** sztywny puppet ramienia Wiktora `ang = 1,0°·sin(2π·0,22·t + 0,4)` wokół barku `(305,24)`; stożek latarki i flare soczewki warpowane **tą samą macierzą `F_arm`**; błysk pióra biegnący wzdłuż splajnu Catmull-Rom przez 10 punktów namalowanej linii ulicy (`t_local = 1,0–3,8 s`, ogon 0,22 długości ścieżki, siła `≤0,34`), narastający blask mapy przed T67. Grupa i mapa bez mikro-oddechu (dłonie na papierze i posadzce).
- **S7:** fala fazowa `cos(6π·d)` przesuwana w czasie przez LUT 256-punktową na złoto-błękitnych liniach posadzki (`0,16` + błysk wejścia `≤0,28` w T67), dwa miękkie pierścienie perspektywiczne na mokrym betonie (`t_local = 0,45 s` i `1,95 s`), 44 unoszące się iskry, mikro-oddechy `0,50 px`.
- **S8:** narastający bursztynowy blask horyzontu (`0,05 → 0,16`), wygaszanie ostatnich świateł okien panoramy (`0,16 → 0`), leniwie dryfujące drobiny porannej mgły, mikro-oddechy `0,50 px`.
