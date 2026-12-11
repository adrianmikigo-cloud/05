# Grafiki promocyjne — One Love Orchestra

Zestaw ośmiu gotowych grafik do social mediów i strony. **Wszystkie bazują na
prawdziwych zdjęciach zespołu** z ich galerii (`public/media/`) plus logo,
typografia i kolory strony — nie ma tu obrazów generowanych przez AI.

## Pliki

| Plik | Format | Do czego |
| --- | --- | --- |
| `01-poster-feed.jpg` | 1080 × 1350 (4:5) | Post do feedu — ogłoszenie zespołu |
| `02-next-show.jpg` | 1080 × 1350 (4:5) | Najbliższy koncert — Rum & Reggae Fest 2027 |
| `03-hero-square.jpg` | 1080 × 1080 | Kwadrat na feed / profil — „faces, horns & gold light" |
| `04-banner-wide.jpg` | 1200 × 630 | Link preview / nagłówek strony (OG) |
| `05-story.jpg` | 1080 × 1920 (9:16) | Story / rolka |
| `06-gigs.jpg` | 1080 × 1350 (4:5) | Trasa — lista koncertów 2026/27 |
| `07-quote-square.jpg` | 1080 × 1080 | Cytat / opinia o zespole |
| `08-logo-lockup.png` | 1080 × 1080 | Czyste logo — awatar, druk, merch |

Każdy plik jest renderowany w **2×**, więc realna rozdzielczość to np.
2160 × 2700 px. `index.html` to podgląd całego zestawu w przeglądarce.

## Jak wygenerować ponownie

```bash
cd onelove-orchestra
npm run promos          # renderuje wszystkie 8 do promos/
npm run promos -- --serve   # + serwer podglądu na http://localhost:8099
```

Skrypt: `scripts/promos.mjs`. Każda grafika to szablon HTML/CSS w tym pliku —
żeby zmienić tekst, datę albo zdjęcie, edytuj odpowiednią funkcję
(`poster()`, `nextShow()`, `square()`, `banner()`, `story()`, `gigs()`,
`quote()`, `lockup()`) i uruchom `npm run promos`.

Zdjęcia są wczytywane z:

- `public/media/real/live-green-room.jpg` — poster, zielone światło
- `public/media/hero-real.jpg` — next show, cztery głosy
- `public/media/real/live-lineup.jpg` — kwadrat „faces, horns"
- `public/media/real/live-spotlight.jpg` — banner
- `public/media/real/live-crowd.jpg` — story
- `public/media/live-01.jpg` — lista koncertów
- `public/media/live-02.jpg` — cytat

Fonty (Anton, Archivo, Fraunces) są wbudowywane z `node_modules/@fontsource`,
więc render nie zależy od internetu. Logo to ten sam znak co w nagłówku strony:
okrąg z czterema rombami i krzyżem „one love".

## Uwaga o prawach

Zdjęcia pochodzą z oficjalnej strony zespołu (© All Rights Reserved). Ten
zestaw jest materiałem roboczym dla projektu — przed publikacją upewnij się,
że masz zgodę zespołu na użycie ich zdjęć w materiałach promocyjnych.
