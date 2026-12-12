# ONE LOVE ORCHESTRA — concert site

A dynamic, single-page React site for **One Love Orchestra** — the London-based
Bob Marley & The Wailers tribute band and backing band for reggae artists.

This is a redesign concept of [oneloveorchestra.com](https://www.oneloveorchestra.com/),
built from everything the original site holds (home, about, gallery, videos,
contact) plus verified public listings (Bandsintown, Ticketmaster, See Tickets,
FixTheMusic) for shows and reviews. All band facts, names and links are real;
the visual direction (graffiti-bone type, reggae gold, stage lights) is new.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the production build
```

## What is on the page

| Section | What it does |
|---|---|
| **Hero** | Full-bleed **real photograph** of the band on stage, a live countdown to the next show and a playable **One Drop** groove (Web Audio, synthesised in the browser — no copyrighted audio). |
| **Shows** | Upcoming + 2026 played listings with expandable line-ups, ticket links and source credits; a next-show ticker; venue strip; verified customer quotes. |
| **Songs** | Searchable filter over 26+ Marley anthems with eras, each linking to a YouTube search. |
| **Vibe** | Parallax quote banner with band stats. |
| **Band** | Story, "shared stages with" legends, guest vocalists, timeline and the 12-piece line-up. |
| **Videos** | All 9 videos from the band's YouTube channel, with a custom player and sticky playlist. |
| **Gallery** | The 17 photographs published in the band's own [gallery](https://www.oneloveorchestra.com/gallery-videos), laid out as a masonry photo wall with a keyboard-navigable lightbox. |
| **Booking** | Line-up/set options, FAQ, and an enquiry builder that composes a mailto with your details (nothing is stored server-side). |
| **Footer** | Sitemap, contacts, socials, credits. |

## Design & tech

- **React 18 + TypeScript + Vite** — no UI framework, hand-written CSS.
- **Typography:** Anton (display), Archivo (UI), Fraunces italic (accents),
  all self-hosted via `@fontsource` (no external font CDN).
- **Motion:** scroll reveals via `IntersectionObserver`, a fine-pointer cursor,
  parallax hero/vibe, animated marquees — all disabled for
  `prefers-reduced-motion`.
- **Sound:** the hero groove and the video "sting" are generated with the Web
  Audio API (a one-drop at 76 BPM, one-shot chord sting). Nothing plays until
  the visitor asks for it.
- **No tracking, no cookies, no backend.** The booking form builds a `mailto:`.

## Deploy

Any static host works because `base` is relative.

- **Vercel:** import the repo, set **Root Directory** to `onelove-orchestra`,
  framework auto-detects Vite. `vercel.json` adds cache headers.
- **GitHub Pages:** the workflow `.github/workflows/onelove-orchestra-pages.yml`
  builds this folder and publishes it to
  `https://adrianmikigo-cloud.github.io/05/onelove-orchestra/` — it does not
  touch the other sites published from this repository.

## Content notes

- Show dates marked **Bandsintown / Ticketmaster / See Tickets** are external
  listings; confirm with the venue before travelling.
- Instagram and Facebook links in `src/components/Social.tsx` are placeholders
  until the band's profiles are confirmed — update the URLs there.
- All copy lives in `src/data.ts`. **Every photograph on the site is a real,
  unedited photo of One Love Orchestra** — no AI imagery is used.
- `scripts/fetch-gallery.mjs` downloads the gallery originals from the band's
  Wix bucket into `public/media/orig/` (run automatically by the Pages
  workflow; the folder is git-ignored). `src/gallery-photos.ts` then serves
  the local original, falls back to the band's CDN URL, and finally to the
  real photos bundled in `public/media/` and `public/media/real/` — so the
  photo wall shows genuine band photos even on networks that block the bucket.
- The hero background is `public/media/hero-real.jpg`, a 2400 × 1600 original
  downloaded from the band's own CDN.

Photography by the band / FixTheMusic, used for this concept. Screenshots of
the brand are illustrative.

## FLOW — galeria multimediów

Niezależna, statyczna galeria działa pod adresem
`/05/onelove-orchestra/flow/` na GitHub Pages. Pokazuje obsługiwane obrazy,
wideo i audio z katalogów `public/media/`, `promos/`, `flow/` oraz opcjonalnego
`public/flow/media/` (również w podkatalogach). Pliki z `flow/` są kopiowane
do wydzielonego katalogu `dist/flow/biblioteka/`, bez publikowania innych
typów plików z tego folderu. Po dodaniu plików trzeba
ponownie zbudować i opublikować stronę — `npm run build` automatycznie tworzy
`dist/flow/catalog.json`. W trybie developerskim domyślny katalog
`public/flow/catalog.json` można odświeżyć poleceniem
`node scripts/flow-catalog.mjs public`.

Przycisk **Otwórz folder**, wybór pojedynczych plików i przeciąganie folderów
pozwalają również przeglądać materiały bezpośrednio z urządzenia; pliki nie są
wysyłane na serwer i znikają z widoku po przeładowaniu strony. Dostępność
wyboru folderu oraz obsługa formatów/kodeków zależy od przeglądarki. Galeria nie
może przeglądać dysku bez wskazania plików przez użytkownika. Przy katalogu
strony trafiającym na GitHub Pages należy pamiętać, że opublikowane pliki są
publiczne i muszą być przeznaczone do udostępnienia.

Testy logiki i indeksowania: `npm run test:flow`.
