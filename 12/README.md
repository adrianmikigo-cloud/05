# KINEMATIC STUDIO 12 — fullscreen z napisami filmowymi

`12/` jest wersją pełnoekranowego pokazu z katalogu `11/`: wykorzystuje tę samą dziesięciokadrową komedię, te same obrazy i te same dziesięć kwestii lektora. Różnica dotyczy sposobu wyświetlania tekstu.

## Napisy filmowe

Po wyborze profilu ruchu i kliknięciu startu strona przechodzi w pełny ekran. W trakcie pokazu widoczne są wyłącznie:

- pełnoekranowa animacja;
- aktualna kwestia lektora jako **biały napis filmowy bez tła**.

Tekst jest wyświetlany bez białego pola, ramki czy panelu. Używa prostego, uniwersalnego kroju `Arial Narrow` / `Helvetica Neue` / Arial, większej wysokości wiersza oraz wyłącznie lekkiego pojedynczego cienia dla czytelności. Nie ma obrysu ani ozdobnych efektów, nie przyciemnia zdjęcia i nie zakrywa animacji.

Każdy kolejny kadr czeka na zakończenie całej kwestii lektora i krótką pauzę na puentę.

## Start

1. Wybierz profil **Prosta**, **Średnia** albo **Wydajna** w panelu testu urządzenia.
2. Kliknij **START KOMEDII / PEŁNY EKRAN + LEKTOR**.
3. Po starcie znikają wszystkie elementy interfejsu — brak tytułów, menu, nagłówków, liczników i przycisków.

## Technologia

Czyste HTML, CSS i JavaScript. Dziesięć plików lektora i wszystkie grafiki są lokalne w `12/assets/`; bez backendu, CDN, kluczy API i usług zewnętrznych podczas odtwarzania.

## Publikacja

```text
https://adrianmikigo-cloud.github.io/05/12/
```
