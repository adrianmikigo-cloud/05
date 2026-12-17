# PIKO MOTION 06 — Stacja kadrów

Niezależna, statyczna demonstracja kierunku animacji komputerowej z autorskim bohaterem 3D Piko. Jest kolejnym projektem po `05-v5/`; nie zastępuje ani nie usuwa jego scen.

## Co zawiera

- pięć nowych, lokalnych ilustracji tego samego bohatera Piko (`assets/shot-01.jpg`–`shot-05.jpg`),
- pokaz slajdów uruchamiany automatycznie po wejściu na stronę, z pauzą, strzałkami, kropkami i obsługą klawiatury,
- rzeczywistą, przewijaną poziomo galerię z przyciskami i obsługą klawiszy,
- klasyczny atlas stałych kadrów z lightboxem,
- 12-sekundową pętlę montażową z pięcioma etapami oraz wyborem konkretnego etapu,
- lokalny przełącznik ruchu, odtwarzanie intro i szacunek dla `prefers-reduced-motion`,
- test możliwości przeglądarki z trzema ręcznie wybieranymi profilami efektów: **Prosta**, **Średnia** i **Wydajna**.

## Technologia

Projekt to czysty HTML, CSS i JavaScript. Nie wymaga backendu, kluczy API, CDN ani zewnętrznych bibliotek. Wszystkie grafiki i skrypty używane przez stronę są lokalne.

### Tryb ruchu

Przy pierwszym otwarciu krótki test proponuje budżet animacji na podstawie preferencji ograniczenia ruchu, oszczędzania danych, podstawowych informacji przeglądarki i próbki płynności klatek. Wynik nie ogranicza użytkownika: profil **Prosta**, **Średnia** albo **Wydajna** można wybrać ręcznie i zmienić później przyciskiem **TRYB RUCHU**. Ustawienie pozostaje w `localStorage` tylko dla PIKO 06.

## Uruchomienie

Otwórz `index.html` przez lokalny serwer statyczny albo odwiedź publikację GitHub Pages pod ścieżką `/05/06/` po wdrożeniu workflow.
