# 05 — Site and application skills

This repository keeps the non-multimedia skills migrated from [`adrianmikigo-cloud/04`](https://github.com/adrianmikigo-cloud/04). Multimedia skills remain in `04`; this repository does not duplicate them. New skills created going forward should be recorded in the separate [`05M`](https://github.com/adrianmikigo-cloud/05M) repository.

## Layout

- `skills/S-xx-*/SKILL.md` — descriptions of the four non-multimedia skills retained here.
- `skills/README.md` — current scope and source mapping.
- `tools/` — their executable scripts, kept at compatible paths.

The project assets, data, and dependencies are not included, so the migrated scripts may need those inputs before they can run.

## WARSAW MAP

The `warsaw-map/` directory contains the WARSAW MAP page/app source copied from `04`: HTML, CSS, JavaScript, structured app data, and Leaflet's JS/CSS. Media assets were not copied; pages that use them still reference the originals hosted by `04`. Six Warsaw Map test scripts are in `tests/`.

GitHub Pages is configured by `.github/workflows/pages.yml`. It publishes the map at `/warsaw-map/` and redirects the site root to it. A deployment requires the workflow to run after the branch is pushed. The initial Pages setup may require repository Actions/Pages permissions.
