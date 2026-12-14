# ComfyUI — warstwy plakatu testowego

Materiały są gotowe do importu jako pełnowymiarowe warstwy 1080 × 1920. Ten zestaw nie wymaga modelu generatywnego do ponownego złożenia plakatu.

## Szybki montaż w ComfyUI

1. Skopiuj pliki PNG z folderów `02-ATHLETE-CUTOUTS/` i `04-TRANSPARENT-EFFECTS/` do `ComfyUI/input/`.
2. Dodaj węzły `Load Image` dla `BASE-CANVAS-TEST-01.png` oraz `PROMO-OVERLAY-TEST-01.png`.
3. Połącz bazę do `destination`, nakładkę do `source` w `Image Composite Masked`; ustaw `x=0`, `y=0`, `resize_source=false`.
4. `Load Image` dla PNG RGBA udostępnia maskę odwrotną do kanału alfa. Jeśli komponujesz osobne przezroczyste pliki, przeprowadź wyjście `MASK` przez `Invert Mask` i podłącz do wejścia `mask` w `Image Composite Masked`.
5. Zapisz wynik przez `Save Image`.

## Kolejność osobnych warstw

Od tła do przodu:

1. `BASE-CANVAS-TEST-01.png` (nieprzezroczyste tło)
2. `FX-RED-SMOKE.png`
3. `FX-ARENA-RAYS.png`
4. `FX-LOGO-LINKS.png` (smugi łączące trzy znaki)
5. `FX-EMBER-SPARKS.png`
6. `LOGO-TRIAD-TEST-01.png` (trzy oryginalne logotypy w tle)
7. `ATHLETE-01-CUTOUT.png` (postać Reksio)
8. `TYPE-PARTNERZY-TEST-01.png` (nagłówek „PARTNERZY”)

`PROMO-OVERLAY-TEST-01.png` to gotowa, przezroczysta nakładka zawierająca warstwy 2–8; użyj jej zamiast dodawania ich osobno. `MMA-POSTER-01.png` jest spłaszczonym eksportem kontrolnym.

Efekty atmosferyczne i świetlne są osobnymi bitmapami RGBA, a nie promptem/modelowym przetworzeniem twarzy. Dalsze node'y ComfyUI można dołożyć w osobnym wariancie po zatwierdzeniu tego testu.
