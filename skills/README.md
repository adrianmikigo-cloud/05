# Skill registry — repo 05

Repo `05` contains the non-multimedia subset of the skills originally listed from [`adrianmikigo-cloud/04`](https://github.com/adrianmikigo-cloud/04). Multimedia skills remain in `04` and are intentionally not duplicated here. New skills created from now on should be saved in `05M`.

| ID | Skill | Executable | Card |
|---|---|---|---|
| S-02 | Kontrola integralności | `python3 tools/check_site.py` | [S-02](S-02-check-site/SKILL.md) |
| S-08 | Scenariusz | `python3 tools/build_scenario.py` | [S-08](S-08-build-scenario/SKILL.md) |
| S-24 | Pomiar requestów | `node tools/measure_pages_requests.mjs [baseUrl]` | [S-24](S-24-measure-pages-requests/SKILL.md) |
| S-27 | Kontrola aplikacji WARSAW MAP | `python3 tools/check_warsaw_map.py` | [S-27](S-27-check-warsaw-map/SKILL.md) |

The scripts were copied from `04` at their original paths. The site tree, project assets, media, and dependencies were not copied; some scripts require those inputs.
