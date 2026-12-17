# FRAME 04 — fotografia w ruchu

Strona demonstracyjna jest publikowana pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/04/
```

## Cel

`04/` jest dłuższą stroną z lokalnymi zdjęciami i dziesięcioma kolejnymi efektami. Łącznie z katalogiem `03/` biblioteka zawiera **20 demonstracyjnych efektów ruchu**.

Wszystkie fotografie są pokazane w jednym formacie **4:3** z użyciem `object-fit: cover`. Małe pliki są przechowywane lokalnie w `04/assets/`, dzięki czemu strona nie zależy od zewnętrznego hostingu obrazów.

## Dziesięć efektów

1. odsłonięcie zdjęcia kolorową zasłoną;
2. łagodne przesuwanie i powiększenie kadru;
3. halo reagujące na pozycję kursora;
4. unoszenie karty oraz przesunięcie wycinka zdjęcia;
5. kurtyna koloru przechodząca przez fotografię;
6. odsłonięcie kadru maską przy przewijaniu;
7. kaskadowe wejście zdjęcia do sekwencji;
8. poziomy ruch obrazu jako pas filmowy;
9. przenikanie dwóch zdjęć w jednej ramie;
10. pełnoekranowa rama z efektem głębi kursora oraz podglądem lightbox.

Dodatkowo strona ma lekkie wejścia elementów przy przewijaniu, mobilne menu i przycisk zatrzymywania ruchu. Wybór zatrzymania jest zapamiętywany lokalnie. Wszystkie animacje respektują `prefers-reduced-motion`.

Nawigacja pozostaje stale widoczna u góry strony, a każdy efekt ma własny przycisk **odtworzenia animacji**. Jest także kontrolka **„Odtwórz wszystko”** uruchamiająca pełny zestaw demonstracji ponownie.

## Zdjęcia

Cztery zdjęcia demonstracyjne przedstawiające kolorową, minimalistyczną architekturę pochodzą z wyników Pexels. Zostały zapisane lokalnie w obniżonej rozdzielczości i służą wyłącznie jako przykładowe kadry demonstracyjne.

- strona źródłowa wskazana przez wyszukiwanie: https://www.pexels.com/photo/colorful-abstract-buildings-19155147/
- pliki: `assets/frame-01.jpg` do `assets/frame-04.jpg`

Przed wykorzystaniem ich poza demonstracją należy ponownie sprawdzić aktualne warunki licencyjne i informacje autora na stronie źródłowej.

## Struktura

```text
04/
├── assets/
│   ├── frame-01.jpg
│   ├── frame-02.jpg
│   ├── frame-03.jpg
│   └── frame-04.jpg
├── index.html
├── styles.css
├── app.js
└── README.md
```
