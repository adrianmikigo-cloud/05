# TRS Berlin — transport & logistyka

Niezależny, statyczny projekt Astro dla marki TRS Berlin. Strona powstała na bazie publicznej strony usługowej i oficjalnych materiałów TRS; projekt i media są zachowane w tym katalogu. Wykorzystuje Astro — <https://github.com/withastro/astro>.

## Uruchomienie

```bash
npm ci
npm run dev
```

Build lokalny: `npm run build`. Podgląd produkcyjny: `npm run preview`.

## Źródła i fakty

- Ekstrakt treści: `content/source-extract.json`.
- Notatki źródłowe i uwagi o twierdzeniach: `content/NOTATKI-ZE-ZRODLA.md`.
- Pochodzenie i wymiary grafik: `content/media-manifest.json`.
- Główna treść: `src/data/content.ts`.

Źródło: <https://trs-berlin.pl/transport-logistyka/>. Przycisk kontaktowy prowadzi do oficjalnego formularza <https://trs-berlin.pl/kontakt/>; nie wymyślamy nieodczytanych danych kontaktowych. Starsze twierdzenie źródła „ponad 12 lat doświadczenia” zostało zachowane w ekstrakcie, ale nie jest wyświetlane jako aktualna liczba.

## Media

W `public/images/` są trzy lokalne pliki pobrane z oficjalnych stron TRS Berlin. Zdjęcia zachowano bez zmian. Prawa do materiałów pozostają przy ich właścicielach; przed szerszym użyciem komercyjnym należy potwierdzić zgodę.

## Publikacja

Build GitHub Pages używa `BASE=/05/TRS-BERLIN/` i publikuje wynik z `dist/` do osobnego katalogu `TRS-BERLIN/` w artefakcie Pages.
