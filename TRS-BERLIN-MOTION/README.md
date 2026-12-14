# TRS Berlin — Motion Edition

Druga, niezależna odsłona strony transportowo-logistycznej TRS Berlin. Projekt znajduje się w osobnym katalogu i korzysta z Astro: <https://github.com/withastro/astro>. W porównaniu z bazową wersją ma bogatszą warstwę ruchu: animowaną trasę SVG, lekkie tło cząsteczkowe, liczniki, ruchomy ticker, sekcje reveal, interaktywne zakładki operacyjne, parallax i karty reagujące na kursor. Wszystkie animacje uwzględniają `prefers-reduced-motion`.

## Start

```bash
npm ci
npm run dev
```

Build: `npm run build`; preview: `npm run preview`.

## Zachowane źródła

Treść ze strony <https://trs-berlin.pl/transport-logistyka/> oraz notatki kontaktowe znajdują się w `content/`. Trzy lokalne grafiki źródłowe leżą w `public/images/`; ich pochodzenie opisuje `content/media-manifest.json`. Dane kontaktowe nie zostały dopowiedziane — CTA prowadzi do oficjalnego formularza.

Strona nie pokazuje niezweryfikowanego, potencjalnie przestarzałego hasła „ponad 12 lat”; używa daty rozpoczęcia działalności spedycyjnej w 2010 r.

## GitHub Pages

Projekt jest budowany w istniejącym workflow Pages do katalogu `/05/TRS-BERLIN-MOTION/` z `BASE=/05/TRS-BERLIN-MOTION/` i `SITE_URL=https://adrianmikigo-cloud.github.io`. Po wdrożeniu będzie dostępny pod `https://adrianmikigo-cloud.github.io/05/TRS-BERLIN-MOTION/`. Media pozostają lokalne i nie wymagają hotlinków do źródłowej witryny. Prawa do oryginalnych zdjęć pozostają przy ich właścicielach.
