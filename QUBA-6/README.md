# QUBA-6 — Design Lab

A separate bilingual Astro portfolio edition with a live design configurator: eight gallery layouts, eight visual styles and eight colour palettes. Choices update the page immediately and persist in local storage. The portfolio also includes the horizontal gallery rail, project filters, keyboard-friendly lightbox and a manual four-slide experiment.

## Local development

Use Node.js 24 (Astro 7 requirement):

```sh
npm ci
npm run dev
```

Production build for GitHub Pages:

```sh
BASE=/05/QUBA-6/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
```

Routes: `/05/QUBA-6/pl/` and `/05/QUBA-6/en/`.
