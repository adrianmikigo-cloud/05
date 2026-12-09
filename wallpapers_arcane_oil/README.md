# Cinematic Character Wallpapers — Arcane / Fortiche Oil Painted

Trzy wallpapery panoramiczne 16:9 z całą piątką bohaterów WARSAW MAP, w spójnym
stylu malarskim Arcane / Fortiche. Pliki master PNG 3840×2160 (bez kompresji stratnej).

## Zawartość

| Plik | Kompozycja |
|---|---|
| `01_HEROES_UNITED.png` | Zosia na pierwszym planie, drużyna w głębi, panorama o zmierzchu, iglica PKiN |
| `02_CINEMATIC_DARKNESS.png` | Mroczna nocna ulica, postacie w różnych planach, czerwone/pomarańczowe + chłodne niebieskie refleksy, dym, tramwaj |
| `03_EPIC_LEGEND.png` | Cała grupa pod silne światło z tyłu, most nad Wisłą i panorama o złotym świcie — charakter plakatu |
| `04_WINTER_ROOFTOP.png` | Zasnieżony dach nocą, ciepłe światło okien i zimny błękit księżyca, śnieg i para oddechu |
| `05_NEON_UNDERPASS.png` | Miejskie przejście podziemne, abstrakcyjny neon magenta/cyjan, mokra podłoga, para |
| `06_STORMFRONT.png` | Front burzowy nad Wisłą, piorun, wiatr, iglica PKiN na tle elektrycznego nieba |
| `07_MORNING_MARKET.png` | Stary Rynek o świcie, stragany z płóciennymi zadaszeniami, bruk i długie cienie |
| `08_NIGHT_STATION.png` | Nocny peron z parowozem, żeliwne kolumny, szklany dach, bursztynowe lampy |
| `09_AUTUMN_PARK.png` | Jesienny park z kolumnadą i jeziorem, złote liście, niskie popołudniowe słońce |
| `10_TRAM_INTERIOR.png` | Wnętrze zabytkowego tramwaju nocą, mosiężne poręcze, skraplające się szyby, światła miasta |
| `11_GREENHOUSE.png` | Wiktoriańska szklarnia, smugi słońca przez szyby, paprocie i wilgotne liście |
| `12_FAIRGROUND.png` | Kiermasz o zmierzchu, diabelski młyn, karuzela, łańcuchy świateł i konfetti |
| `LOGO_TRANSPARENT.png` | Oryginalne logo na prawdziwie przezroczystym tle (RGBA) |
| `index.html` | Galeria podglądu wszystkich trzech wallpaperów + logo |

## Źródła (najnowsze zatwierdzone wersje)

- Postacie: `assets/media/characters/char-0N-*-v03-arcane-painted.png` — Style C
  Arcane / Fortiche Oil Painted, **QC PASS 5/5** (Zosia, Kuba, Mila, Antek, Nina).
  Tożsamość każdej postaci zachowana 1:1 (twarze, fryzury, ubiory, rekwizyty).
- Logo: `assets/media/logos/logo-en-02c-spire-transparent.png` — kanoniczne
  przezroczyste logo projektu (1376×768, 32-bit RGBA). `LOGO_TRANSPARENT.png`
  jest jego bajtową kopią — bez przeprojektowania, bez zmiany proporcji i typografii.
  To samo logo nałożono na każdy wallpaper (26% szerokości, prawy dolny róg, miękki cień).

## Post-processing

Generacja 1376×768 → upscale Lanczos do 3840×2160 + delikatne wyostrzenie
(UnsharpMask) → kompozycja oryginalnego logo (PIL, kanał alfa) → zapis PNG lossless.
Wersje web 1920×1080 JPEG q88: `assets/media/wallpapers/WALLPAPER_TEAM_*.jpg`
(+ warianty `_LOGO`), widoczne w galerii `wallpaper.html` (wpisy „Zespół”).

## QC

- [x] Wykorzystano najnowsze zatwierdzone postacie (v03 Arcane, QC PASS)
- [x] Każda postać zachowała tożsamość; brak mieszania atrybutów między postaciami
- [x] Kompozycje wyraźnie różne (drużyna / mrok / legenda / zima / neon / burza / targ / stacja / park / tramwaj / szklarnia / kiermasz)
- [x] Logo oryginalne, nie przeprojektowane; PNG ma prawdziwą przezroczystość
      (alfa 0–255, rogi alfa=0, bez białego/czarnego prostokąta i szachownicy w pliku)
- [x] Spójny styl Arcane / Fortiche Oil Painted we wszystkich trzech grafikach
- [x] 16:9, 3840×2160, PNG bez kompresji stratnej, brak dodatkowych napisów
