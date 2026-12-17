# KINEMATIC STUDIO 11 — Wtorek z konfetti / fullscreen

`11/` używa tej samej jasnej, dziesięciokadrowej komedii i tych samych dziesięciu kwestii lektora co wersja 10, ale zmienia sposób oglądania: po wybraniu profilu wydajności i kliknięciu startu doświadczenie przechodzi do pełnego ekranu.

## Zasada interfejsu po starcie

Po uruchomieniu nie są widoczne żadne tytuły, menu, nagłówki, liczniki, przyciski ani panel sterowania. Zostają wyłącznie:

1. pełnoekranowa animacja obrazu;
2. aktualny tekst wypowiadany przez lektora, naniesiony na obraz na czytelnym jasnym polu.

Każdy z dziesięciu slajdów czeka na pełne zakończenie swojej kwestii lektora oraz krótką pauzę na puentę, zanim przejdzie do kolejnego. Jeżeli przeglądarka odrzuci żądanie pełnego ekranu, animacja nadal zajmuje cały widoczny obszar strony.

## Start

1. Wybierz w panelu testu urządzenia profil **Prosta**, **Średnia** albo **Wydajna**.
2. Kliknij **START KOMEDII / PEŁNY EKRAN + LEKTOR**.
3. Przeglądarka poprosi o pozwolenie na pełny ekran, jeśli wymaga tego urządzenie.

Do wyjścia z pełnego ekranu można użyć klawisza `Escape` (na urządzeniach, które go obsługują).

## Technologia

Czyste HTML, CSS i JavaScript. Obrazy i dziesięć segmentów MP3 znajdują się lokalnie w `11/assets/`. Bez backendu, CDN, kluczy API i zewnętrznych usług w czasie odtwarzania.

## Publikacja

```text
https://adrianmikigo-cloud.github.io/05/11/
```
