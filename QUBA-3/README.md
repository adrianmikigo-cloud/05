# QUBA / Graphic Portfolio

Third independent Astro edition of the QUBA portfolio, focused on computer
graphic design: visual identity, posters, editorial typography, campaign
systems, art direction and digital imagery. Its visual language is a print-led
editorial archive with cobalt blue, warm paper, signal red, halftone/noise,
poster-like compositions and kinetic typography.

The site is bilingual (`/pl/`, `/en/`), statically generated with Astro 7, and
uses the provided WebP artwork copied from `QUBA/img/` to `public/img/`.
Interactions include scroll reveals, staggered headline masks, animated
poster collage, hover tilt, category filtering, moving ink field, and a
pointer/touch drawing canvas. It respects `prefers-reduced-motion`.

## Run locally

Node.js 24 is required by the current Astro release.

```sh
cd QUBA-3
npm ci
npm run dev
```

Build for the published project subpath:

```sh
BASE=/05/QUBA-3/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
npm run preview
```

## GitHub Pages

The shared repository workflow at `../.github/workflows/pages.yml` builds this
site and copies it into the combined Pages artifact under `QUBA-3/`; this site
does not deploy independently, so it won't overwrite other projects.

Live URL: https://adrianmikigo-cloud.github.io/05/QUBA-3/

## Edit the portfolio

- Polish and English copy, category definitions and image assignments:
  `src/data/portfolio.ts`
- Page composition: `src/components/GraphicPortfolio.astro`
- Animations, canvas drawing and filters: `src/scripts/print-motion.ts`
- Visual system and responsive styles: `src/styles/print.css`
- Media: `public/img/`

Project names and categories are demonstrative concept directions, not claimed
client work. No contact details are invented: add a verified address before
using this as a live professional portfolio.
