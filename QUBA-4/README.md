# QUBA / quiet gallery edition

Fourth independent Astro edition of the QUBA graphic-design portfolio. The
art direction is intentionally calm and gallery-first: warm paper, sage and
clay accents, an editorial serif, generous whitespace, and one consistent
asymmetric gallery for the work.

This is a bilingual static Astro 7 site (`/pl/`, `/en/`) using the supplied
WebP media from `QUBA/img/`. The gallery has 12 categorized demo directions,
filter controls, an accessible keyboard-operated lightbox, soft scroll
reveals, gentle image transitions and responsive navigation. Reduced-motion
preferences are respected. Contact fields are left blank rather than
inventing contact details.

## Local development

Requires Node.js 24 for the current Astro release.

```sh
cd QUBA-4
npm ci
npm run dev
```

Build for the shared Pages subpath:

```sh
BASE=/05/QUBA-4/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
npm run preview
```

## GitHub Pages

The root workflow `../.github/workflows/pages.yml` builds this site and includes
its output in the shared Pages artifact at `/05/QUBA-4/`; the edition does not
run a separate Pages deployment that could replace other projects.

Live URL: https://adrianmikigo-cloud.github.io/05/QUBA-4/

## Content and visual editing

- PL/EN text, projects, image references and gallery categories:
  `src/data/gallery.ts`
- Page composition and dialog markup: `src/components/QuietGallery.astro`
- Gallery filtering, lightbox, reveal and cursor behavior:
  `src/scripts/quiet-motion.ts`
- Colors, layout, motion and responsive design: `src/styles/quiet.css`
- Media files: `public/img/`

Project titles and captions are sample concepts; keep the demo labels or replace
them with actual work before using the site as a client portfolio.
