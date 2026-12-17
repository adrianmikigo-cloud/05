# PIKO 07 — Katalog ruchu

`07/` to kolejna, całkowicie niezależna odsłona demonstracyjnego świata Piko. Rozbudowuje ideę długiej strony o nowe sceny, sterowanie wyglądem oraz kolejne realne interakcje, nie zmieniając ani nie usuwając materiałów z `05-v5/` czy `06/`.

## Zawartość

- czternaście nowych, lokalnych ilustracji Piko (`assets/frame-01.jpg`–`frame-05.jpg` i `assets/plus-01.jpg`–`plus-09.jpg`),
- automatyczny hero deck z ręcznym wyborem pięciu ujęć,
- radar scen z wyraźnym przejściem obrazu i opisu,
- pozioma półka kadrów: touchpad/palec, pasek przewijania, przyciski i klawiatura,
- laboratorium ośmiu efektów: puls, orbita, migawka, wstęga, bloom, pryzmat, echo i flex oraz funkcja pełnej próby,
- klasyczny atlas obrazów z lightboxem i przełączanym układem,
- 12-sekundowy mikro-montaż z pięcioma stacjami i ręcznym wyborem etapu,
- boczny panel **STYLE**: szesnaście zapamiętywanych profili kolorystycznych oraz trzy przełączane układy strony,
- dziesięć autorskich, transparentnych logo SVG **Natan Studio** (wersje poziome, kwadratowe i wielowarstwowe), z wyborem aktywnego znaku i opcją wyświetlania go na kadrach, galeriach oraz aktywnych scenach,
- mikser CHROMA z czterema materiałami, suwakiem energii, akcentami kolorów i odtwarzaniem pełnego miksu,
- drugi automatyczny pokaz „Fala koloru” z pauzą, kropkami, strzałkami i klawiaturą,
- globalna kontrola pauzy i odtwarzania oraz ręcznie uruchamiany efekt `KEEP MOVING` w finale,
- pierwszy-visit test możliwości przeglądarki i trzy niezależnie zapamiętywane budżety animacji: **Prosta**, **Średnia** oraz **Wydajna**.

## Technologia

Projekt wykorzystuje wyłącznie lokalne pliki HTML, CSS, JavaScript i grafiki. Nie korzysta z backendu, CDN, zewnętrznych bibliotek ani kluczy API. Ustawienia panelu są zachowywane lokalnie w `localStorage`.

### Tryb ruchu

Pojawiający się przy pierwszej wizycie panel wykonuje krótki test klatek i łączy go z dostępnymi wskazówkami przeglądarki (`prefers-reduced-motion`, oszczędzanie danych, pamięć oraz liczba rdzeni). To świadoma sugestia, a nie automatyczna blokada efektów: można wybrać **Prosta**, **Średnia** albo **Wydajna**, a następnie wrócić do wyboru dolnym przyciskiem **TRYB RUCHU**. Trzy poziomy różnią się liczbą aktywnych dekoracji i tempem ruchu; wybrany profil zapisuje się lokalnie wyłącznie dla PIKO 07.

## Publikacja

Workflow GitHub Pages publikuje katalog jako `/05/07/`.
