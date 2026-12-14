# REKSIO Fight Team — Immersive Edition

Niezależna, kinowa odsłona strony REKSIO Fight Team. Powstała w osobnym katalogu tego repozytorium, na podstawie treści i zdjęć z publicznej strony `01/www03`. Projekt wykorzystuje podejście Astro + React islands oraz inspirację warstwą scroll choreography z [astro-immersive-starter](https://github.com/ooeygg/astro-immersive-starter): GSAP/ScrollTrigger, Lenis, litery animowane sekwencyjnie i WebGL-owy ring z cząsteczkami.

## Uruchomienie

```bash
npm ci
npm run dev
```

Build produkcyjny:

```bash
BASE=/05/REKSIO-FIGHT-IMMERSIVE/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
npm run typecheck
```

## Zawartość

- kinowy hero z autentycznym zdjęciem z ringu, lekką sceną WebGL i nagłówkiem składanym znak po znaku;
- przejścia tekstu i zdjęć sterowane przewijaniem, sekcja scrub/pin, ticker oraz pasek postępu;
- sekcje klubu i trenerów, pięć programów treningowych, filtrowany grafik, wyniki, galeria z lightboxem, social i kontakt;
- klawiaturowa obsługa menu i galerii oraz `prefers-reduced-motion`;
- lokalne zdjęcia — strona nie hotlinkuje materiałów źródłowych.

## Źródła i zakres

Treść, grafik zajęć, dane kontaktowe i media są oparte na publicznym materiale REKSIO Fight Team:

- <https://adrianmikigo-cloud.github.io/01/www03/>
- <https://github.com/adrianmikigo-cloud/01/tree/main/www03>

Pochodzenie plików graficznych zapisano w `content/media-manifest.json`. Materiały należą do ich właścicieli; prawa do zdjęć i logo pozostają przy autorach / klubie.

Projekt jest publikowany z tego checkoutu (`adrianmikigo-cloud/05`) pod adresem <https://adrianmikigo-cloud.github.io/05/REKSIO-FIGHT-IMMERSIVE/>. To osobna odsłona — nie podmienia oryginalnego `/01/www03/` z repozytorium `01`.
