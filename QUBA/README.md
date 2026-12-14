# QUBA — Premium Creative Portfolio (Astro)

A modern, bilingual (PL / EN) portfolio for an independent **Graphic Designer &
Web Designer / Creative Developer**, built with [Astro](https://github.com/withastro/astro).

It demonstrates a full creative-studio experience: huge typography, scroll &
reveal animations, a custom cursor, an interactive generative lab, and a
**Creative Settings** panel that lets visitors combine **8 layouts × 8 visual
styles × 8 color themes = 512 combinations** — applied instantly and saved in
the browser.

> This is a **showcase / demo** portfolio. Projects and testimonials are sample
> content. No fictional contact details are displayed: contact fields and social
> links are intentionally blank until you add verified information in
> `src/data/site.ts`. The contact form is front-end-only and clearly identifies
> itself as a demo; connect a form service or backend before accepting inquiries.

---

## ✨ Highlights

- **8 switchable layouts** — Editorial Grid, Cinematic Fullscreen, Minimal
  Luxury, Brutalist Creative, 3D Immersive, Masonry Portfolio, Dark
  Experimental, Modern Agency.
- **8 visual styles** — Swiss Modernism, Neo-Brutalism, Editorial Luxury, Cyber
  Digital, Futuristic Glass, Organic Creative, Experimental Typography,
  Cinematic Art Direction.
- **8 color themes** — Obsidian, Electric Blue, Acid Lime, Purple Haze, Warm
  Editorial, Cyber Neon, Pure Minimal, Sunset Gradient.
- **Creative Settings panel** — layout / style / theme / animation mode
  (standard · advanced · reduced) / custom cursor / intensity. Persisted in
  `localStorage`, applied with no page reload.
- **Bilingual PL / EN** with `/pl/` and `/en/` URLs and a language switch.
- **Sections** — Hero, About, Services (12), Portfolio (filterable, 10 projects
  + detail pages), Creative Process (7 steps), Skills & Tools, Experimental Lab
  (generative canvas), Testimonials, Contact (validated form), Footer.
- **Animations** — reveal on scroll, parallax, magnetic buttons, custom cursor,
  rotating hero words, animated skill bars, marquee, scroll progress,
  view-transitions between pages. Respects `prefers-reduced-motion`.
- **Performance & SEO** — static output, semantic HTML, lazy-loaded images,
  Open Graph, `robots.txt`, sitemap (`@astrojs/sitemap`), meta titles/descriptions.
- **Responsive** — mobile-first; heavy effects are simplified on small screens.

---

## 🚀 Local development

```bash
cd QUBA
npm install
npm run dev        # http://localhost:4321  (redirects to /pl/)
```

Build & preview the production output:

```bash
npm run build
npm run preview    # serves ./dist
```

---

## 🌐 Publishing on GitHub Pages

This repository already publishes several sites through the root workflow at
`../.github/workflows/pages.yml`. QUBA is integrated into that shared artifact
under `QUBA/`; a separate QUBA workflow would replace the other published sites
and is intentionally not used.

For this repository (`adrianmikigo-cloud/05`), the configured Pages URL is:

**https://adrianmikigo-cloud.github.io/05/QUBA/**

The shared workflow builds Astro with `BASE=/05/QUBA/` and
`SITE_URL=https://adrianmikigo-cloud.github.io`, then copies `QUBA/dist/` into
the shared Pages artifact. Internal links, image paths, sitemap, and robots.txt
respect that base path. For another repository, adjust these environment values
in the QUBA build step in the root workflow to match its Pages URL.

Local root-path preview:

```bash
npm run build
npm run preview
```

To verify a project subpath build locally:

```bash
BASE=/05/QUBA/ SITE_URL=https://adrianmikigo-cloud.github.io npm run build
```

---

## 🎛️ Customizing

| What | Where |
| ---- | ----- |
| Studio name, email, socials | `src/data/site.ts` |
| All UI text (PL/EN) | `src/i18n/ui.ts` |
| Projects (10) | `src/data/projects.ts` |
| Services (12) | `src/data/services.ts` |
| Process steps | `src/data/process.ts` |
| Skills & tools | `src/data/skills.ts` |
| Testimonials | `src/data/testimonials.ts` |
| Layout / style / theme options | `src/data/options.ts` |
| Color themes | `src/styles/themes.css` |
| Visual styles | `src/styles/visual-styles.css` |
| Layouts | `src/styles/layouts.css` |
| Design tokens | `src/styles/tokens.css` |
| Animations | `src/styles/animations.css` |
| Front-end behaviour | `src/scripts/main.ts` |

Images live in `public/img/` (copied from `QUBA/img/`). Replace them with your
own work — keep the filenames referenced in `src/data/site.ts` /
`src/data/projects.ts` in sync.

---

## 🧱 Tech

- **Astro 5** (Static Site Generation, View Transitions, Islands)
- Vanilla TypeScript for interactivity (no heavy runtime framework)
- CSS custom properties driving the 8×8×8 personalization system
- `@astrojs/sitemap` for SEO

---

© QUBA — demo creative portfolio. Built with Astro.
