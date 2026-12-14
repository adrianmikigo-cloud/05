# QUBA® / motion edition

An independent second Astro build for the QUBA creative portfolio. This edition
pushes the art direction toward a kinetic darkroom: neon-lime visual language,
large editorial type, generative particle field, orbiting 3D-like forms, kinetic
project cards, reveal choreography, custom cursor, animated service rows, and an
interactive canvas study.

The site is bilingual (`/pl/` and `/en/`), statically generated with Astro 7,
and uses the WebP media already provided in `QUBA/img/` (copied to
`public/img/`). No UI framework or animation library is required: motion is
implemented with CSS, Canvas 2D and small TypeScript modules.

## Local run

```sh
cd QUBA-2
npm ci
npm run dev
```

Build and inspect the static output:

```sh
BASE=/05/QUBA-2/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
npm run preview
```

## Publish

This repository assembles multiple sites into one GitHub Pages artifact via
`../.github/workflows/pages.yml`. QUBA motion edition is built with
`BASE=/05/QUBA-2/` and published under `/05/QUBA-2/`; it deliberately does not
create its own Pages deployment workflow so it won't overwrite the other sites.

Live URL: https://adrianmikigo-cloud.github.io/05/QUBA-2/

## Editing content

- PL/EN copy and project list: `src/data/content.ts`
- Main section composition: `src/components/Portfolio.astro`
- Motion logic (canvas, reveals, cursor, filters, tilt): `src/scripts/motion.ts`
- Visual design and responsive/reduced-motion rules: `src/styles/site.css`
- Replace project media in `public/img/`, then update `media[]` in the content file.

The project names and categories are concept directions for a portfolio demo.
No contact address is invented; add a verified contact method before using this
as a live business portfolio. `prefers-reduced-motion` is respected and disables
the particle field, most transitions, and the custom cursor.
