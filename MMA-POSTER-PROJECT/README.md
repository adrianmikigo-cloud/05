# MMA Poster Project — test 01

Pierwszy plakat próbny przygotowany z materiałów `ReksioProms/PODZIEKOWANIA001/`. Po uwadze użytkownika kompozycja została zmieniona: **postać Reksio jest w centrum, trzy oryginalne logotypy firm znajdują się w tle i łączy je świetlny efekt; główny napis to „PARTNERZY”**. To nadal etap testowy: 1 plakat, nie komplet 10.

## Podgląd i pliki

- **Plakat końcowy:** `01-FINAL-POSTERS/MMA-POSTER-01.png` — 1080 × 1920 px, pionowy format telefonu.
- **Podgląd:** `06-PREVIEWS/PREVIEW-TEST-01.png` — 405 × 720 px.
- **Przezroczyste wycięcie Reksia:** `02-ATHLETE-CUTOUTS/ATHLETE-01-CUTOUT.png`.
- **Maska wycięcia:** `02-ATHLETE-CUTOUTS/ATHLETE-01-MASK.png`.
- **Logotypy na przezroczystym tle:** `03-SPONSOR-LOGOS/` — SAR-POL, IQ RECYCLING i BACA.
- **Oddzielne warstwy:** `04-TRANSPARENT-EFFECTS/` — dym, światła areny, iskry, połączenie logotypów, kompozycja trzech znaków, typografia „PARTNERZY”, kompletna przezroczysta nakładka oraz baza.

## Użyte materiały i zasady

- Postać Reksio pochodzi z oryginalnego zdjęcia `YvAKrOFw.jpg` z dostarczonego folderu. Zachowano jego prawdziwą twarz, sylwetkę, strój i detale; wykonano wycięcie tła oraz delikatną globalną korektę kontrastu i ostrości. Nie generowano ani nie podmieniano twarzy.
- W tle są wyłącznie trzy oryginalne logotypy z dostarczonych plików: `SBp_sDUx.jpg` (SAR-POL), `cTJrEglZ.jpg` (IQ RECYCLING), `s72QUmbS.jpg` (BACA). Każdy występuje raz. Zachowano ich kolory i proporcje; białe tło źródłowych JPG usunięto, a znaki umieszczono na jasnych tabliczkach dla czytelności.
- Logotypy ułożono wokół postaci, a osobna warstwa świetlnych smug łączy je w jeden układ partnerski.
- Nie dodano daty, miejsca wydarzenia ani innych niepotwierdzonych informacji.
- Oryginały źródłowe w `ReksioProms/PODZIEKOWANIA001/` nie zostały zmienione.

## ComfyUI i warstwy

Wskazane repozytorium ComfyUI: <https://github.com/comfy-org/ComfyUI>. Pliki w `04-TRANSPARENT-EFFECTS/` są przygotowane jako niezależne warstwy RGBA do dalszego montażu. W tym środowisku nie było skonfigurowanego checkpointu generatywnego ani runtime'u ComfyUI, dlatego test został złożony lokalnym skryptem z oryginalnego zdjęcia, zapisanej maski i proceduralnych warstw efektów — bez udawania, że działał tu model generatywny. To także chroni tożsamość Reksia.

Szczegółowa kolejność warstw i wskazówki importu są w `05-WORKFLOWS/COMFYUI-LAYER-GUIDE.md`. Skrypt odtwarzający plakat: `05-WORKFLOWS/build_test_poster.py`.

## Kontrola jakości

- Plakat ma dokładnie 1080 × 1920 px.
- Wycięcie, logotypy i warstwy efektów są zapisane jako RGBA PNG.
- Plakat zawiera trzy wymagane oryginalne logotypy, każdy raz, w tle połączonym świetlnymi smugami.
- Przed przygotowaniem kolejnych prac warto zatwierdzić układ i poziom efektów tego testu.
