# ComfyUI — warstwy plakatów PARTNERZY

Wszystkie plakaty są w pionie 1080 × 1920. Każdy nowy wariant ma osobną bazę, transparentną warstwę efektu i gotową nakładkę. Warianty nie zawierają tekstu „PROMO / 01” ani numeru nadrukowanego w grafice.

## Szybkie złożenie jednego wariantu

1. Skopiuj PNG z folderów `02-ATHLETE-CUTOUTS/`, `03-SPONSOR-LOGOS/` oraz `04-TRANSPARENT-EFFECTS/` do `ComfyUI/input/`.
2. Dla wersji 02–06 wczytaj odpowiadający plik `BASE-V..png` jako tło i `OVERLAY-V..png` jako źródło.
3. Połącz je w `Image Composite Masked` przy `x=0`, `y=0`, `resize_source=false`, a następnie zapisz przez `Save Image`.
4. Jeśli dodajesz warstwy oddzielnie, kolejność jest następująca: baza → FX danego wariantu → `LOGO-TRIAD-TEST-01.png` → `ATHLETE-01-CUTOUT.png` → `TYPE-PARTNERZY-TEST-01.png`.
5. `Load Image` dla PNG RGBA udostępnia maskę odwrotną do kanału alfa; przepuść `MASK` przez `Invert Mask` przed wejściem `mask` w `Image Composite Masked`.

## Efekty wariantów

- `FX-V02-ELECTRIC-LIGHTNING.png` — błyskawice i rozgałęzienia.
- `FX-V03-SMOKE-RIBBON.png` — miękkie pasma dymu.
- `FX-V04-EMBER-FIRE.png` — ogniste smugi i iskry.
- `FX-V05-ICE-ARC.png` — chłodne łuki i kryształki.
- `FX-V06-GOLD-SPOTLIGHT.png` — złote snopy światła, pył i flary.

Każda przezroczysta warstwa FX łączy układ trzech oryginalnych logotypów. Wspólny wycięty Reksio, zestaw logo i typografia są osobnymi PNG, a gotowe nakładki dla poszczególnych wersji znajdują się w `04-TRANSPARENT-EFFECTS/VARIANTS/`.

Skrypty odtwarzające: `build_test_poster.py` (bazowy plakat) oraz `build_partner_variations.py` (pięć nowych wersji).
