# MMA Poster Project — pięć nowych wariantów

Przygotowałem **5 kolejnych, pionowych plakatów** z Reksiem i trzema oryginalnymi logotypami partnerów. Każdy ma inny efekt i format **1080 × 1920 px**. Na plakatach nie ma napisów „PROMO / 01” ani numeracji wersji. Wariant testowy pozostaje w pliku `MMA-POSTER-01.png`.

## Pięć nowych efektów

| Plik | Efekt | Opis |
|---|---|---|
| `MMA-POSTER-02.png` | Elektryczne łuki | Rozgałęzione czerwono-białe błyskawice łączą trzy znaki. |
| `MMA-POSTER-03.png` | Wstęgi dymu | Miękkie, wirujące pasma mgły prowadzą wzrok między logotypami. |
| `MMA-POSTER-04.png` | Żar i iskry | Gorące smugi płomieni oraz unoszący się żar. |
| `MMA-POSTER-05.png` | Lodowy łuk | Chłodne, krystaliczne linie, szron i cyjanowy blask. |
| `MMA-POSTER-06.png` | Złote reflektory | Kinowe snopy światła, pył i złote flary. |

## Pliki projektu

- **Plakaty końcowe:** `01-FINAL-POSTERS/MMA-POSTER-01.png` … `MMA-POSTER-06.png`.
- **Podglądy:** `06-PREVIEWS/PREVIEW-TEST-01.png` oraz `PREVIEW-02.png` … `PREVIEW-06.png`.
- **Przezroczyste wycięcie Reksia:** `02-ATHLETE-CUTOUTS/ATHLETE-01-CUTOUT.png`.
- **Trzy przezroczyste logotypy:** `03-SPONSOR-LOGOS/` — SAR-POL, IQ RECYCLING i BACA.
- **Warstwy wariantów:** `04-TRANSPARENT-EFFECTS/VARIANTS/` — osobne bazy, efekty, nakładki i manifest dla wersji 02–06.
- **Skrypty i instrukcje:** `05-WORKFLOWS/`.

## Materiały i zasady

- Reksio pochodzi z oryginalnego zdjęcia `ReksioProms/PODZIEKOWANIA001/YvAKrOFw.jpg`. Zachowano jego prawdziwą twarz, sylwetkę, strój i detale; nie generowano ani nie podmieniano twarzy.
- W każdym plakacie występują dokładnie trzy oryginalne logotypy: SAR-POL (`SBp_sDUx.jpg`), IQ RECYCLING (`cTJrEglZ.jpg`) oraz BACA (`s72QUmbS.jpg`). Zachowano ich kolory i proporcje.
- Dym, błyskawice, ogień, lód i światła są osobnymi warstwami RGBA; efekty nie zmieniają twarzy ani anatomii Reksia.
- Nie dodano daty ani miejsca wydarzenia. Oryginały źródłowe pozostały bez zmian.

## ComfyUI

Warstwy są przygotowane do importu do ComfyUI. W tym środowisku nie było skonfigurowanego runtime'u ComfyUI ani checkpointu generatywnego, dlatego plakaty złożono lokalnym skryptem z oryginalnego zdjęcia i przezroczystych warstw efektów — bez udawania, że uruchomiono model generatywny. Instrukcja i kolejność warstw: `05-WORKFLOWS/COMFYUI-LAYER-GUIDE.md`.
