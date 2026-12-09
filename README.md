# 05 — Site and application skills

This repository keeps the non-multimedia skills migrated from [`adrianmikigo-cloud/04`](https://github.com/adrianmikigo-cloud/04). Multimedia skills remain in `04`; this repository does not duplicate them. New skills created going forward should be recorded in the separate [`05M`](https://github.com/adrianmikigo-cloud/05M) repository.

## Layout

- `skills/S-xx-*/SKILL.md` — descriptions of the four non-multimedia skills retained here.
- `skills/README.md` — current scope and source mapping.
- `tools/` — their executable scripts, kept at compatible paths.

The project assets, data, and dependencies are not included, so the migrated scripts may need those inputs before they can run.

## WARSAW MAP

The `warsaw-map/` directory contains the WARSAW MAP app source: pages, styles, scripts, and structured app data. The related `city-reborn/` project is also included, along with its non-media project data and the supporting scripts/tests for map place pages, the Warsaw media index, and City Reborn checks. Image, audio, and video files stay in `04`; this copy points to the original media hosted there.

GitHub Pages is configured by `.github/workflows/pages.yml`. It publishes WARSAW MAP at `/warsaw-map/` and CITY REBORN at `/city-reborn/`; the site root redirects to the map. The workflow deploys these code-only projects without copying multimedia assets.
