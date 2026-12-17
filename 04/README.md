# FRAME 04.5 — fotografia w ruchu

Strona demonstracyjna jest publikowana pod adresem:

```text
https://adrianmikigo-cloud.github.io/05/04/
```

## Cel

`04/` jest dłuższą stroną z lokalnymi zdjęciami i osiemnastoma efektami. Łącznie z katalogiem `03/` biblioteka zawiera teraz **28 demonstracyjnych efektów ruchu**.

Wszystkie fotografie są pokazane w jednym formacie **4:3** z użyciem `object-fit: cover`. Małe pliki są przechowywane lokalnie w `04/assets/`, dzięki czemu strona nie zależy od zewnętrznego hostingu obrazów.

## Pierwsze dziesięć efektów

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

## Wersja 0.5 — kolejne osiem efektów

11. świetlny skan przechodzący przez zdjęcie;
12. migawka z czterech otwierających się płaszczyzn;
13. pulsująca warstwa duotone;
14. obrócona karta z dwustronną etykietą;
15. pierścień fokusu;
16. rysowana rama wokół kadru;
17. błysk ekspozycji;
18. punkt na orbicie.

Dodatkowo strona ma lekkie wejścia elementów przy przewijaniu, mobilne menu i przycisk zatrzymywania ruchu. Wybór zatrzymania jest zapamiętywany lokalnie. Wszystkie animacje respektują `prefers-reduced-motion`.

Nawigacja pozostaje stale widoczna u góry, w kontrastowym kolorze względem tła. Została uproszczona do małego kwadratowego znaku **F** oraz trzech ikon: zmiany stylu, odtworzenia animacji i pauzy.

Każdy efekt ma własny przycisk **odtworzenia animacji**. Ikona **„Odtwórz wszystko”** uruchamia pełny zestaw demonstracji ponownie.

## Osiem profili układu i stylu

Wysuwane menu boczne umożliwia zmianę oraz lokalne zapamiętanie jednego z ośmiu profili: **Koral, Ocean, Limonka, Śliwka, Słońce, Atrament, Pryzmat** i **Mono**. Profile zmieniają nie tylko paletę, lecz także promienie zaokrągleń, rytm siatki i układ kart.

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
