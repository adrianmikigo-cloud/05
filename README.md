# 05 — Site and application skills

This repository keeps the non-multimedia skills migrated from [`adrianmikigo-cloud/04`](https://github.com/adrianmikigo-cloud/04). Multimedia skills remain in `04`; this repository does not duplicate them. New skills created going forward should be recorded in the separate [`05M`](https://github.com/adrianmikigo-cloud/05M) repository.

## Layout

- `skills/S-xx-*/SKILL.md` — descriptions of the four non-multimedia skills retained here.
- `skills/README.md` — current scope and source mapping.
- `tools/` — their executable scripts, kept at compatible paths.

The project assets, data, and dependencies are not included, so the migrated scripts may need those inputs before they can run.

## WARSAW MAP

This repo now contains the code and non-media data for the related static site projects: `warsaw-map/`, `city-reborn/`, `studio/`, `cinematic/` (game), `book/`, `book02/` (book/game), `library/`, `keyframes/`, and `flow/`. The root also publishes the Catalog, Video, Wallpapers, Plansze, Voice Lab, and branch-preview pages. Supporting tests are under `tests/`; Warsaw Map, City Reborn, and place-page maintenance scripts are under `tools/`.

Image, audio, video, and font assets stay in `04`. Where applicable, copied pages reference the original media hosted there; these copies intentionally do not duplicate binary media. The static studio index and Warsaw Map JSON data are included so the code pages can load their catalogues.

GitHub Pages is configured by `.github/workflows/pages.yml`. It publishes each project at its matching path under `/05/`; the site root is a directory of links to the published pages.
