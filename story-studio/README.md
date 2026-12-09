# STORY STUDIO

A local-first production workspace for the *WARSAW MAP* series, shipped as a static
site (no build step, no server, no dependencies). Open `story-studio/` from the
repository root or visit the deployed copy at
`https://adrianmikigo-cloud.github.io/04/story-studio/`.

## Modules

| Route | Module |
| --- | --- |
| `#/dashboard` | projects, progress, missing-material overview |
| `#/script` | screenplay editor — block types, autosave, versions, DOCX/PDF export |
| `#/scenes` `#/scene/:id` | scene list and scene detail |
| `#/characters` | character bible, portraits, voice references |
| `#/storyboard` | shot board per scene |
| `#/media` | asset library (images, video, props, uploads) |
| `#/audio` | dialogues, voices, music, SFX and ambient + transport player |
| `#/timeline` | edit timeline, EDL/CMX/SRT export |
| `#/prompts` | prompt library with style presets |
| `#/notes` | production / director / continuity notes |
| `#/settings` | themes, layouts, language, storage, backups, exports |

## Architecture

```
index.html          shell + inline SVG icon sprite
fonts.css           @font-face (DejaVu family, embedded locally)
css/                 core · app · modules · layouts · workspaces · views · print
js/app.js           bootstrap: routing, project switching, subbar, hotkeys
js/core/            utils · store · ui · audio · nav
js/data/            assets manifest · seed projects
js/export/          docx · pdf · exporters (CSV/TXT/MD helpers)
js/views/           one module per screen
assets/             audio (10 generated MP3s), fonts, favicon
```

Everything persists to `localStorage` through `js/core/store.js`; the store also
normalises imported projects so seed data, older exports and files imported from
disk all resolve to the same field contract.

## Data

Two demo projects ship with the app — `WARSAW MAP — Sezon 01` (full production
sample) and a smaller documentary project. Use **Ustawienia → Projekt** to
duplicate, export as JSON or start an empty project. All demo records are marked
`demo: true` and can be purged from **Dane i pamięć**.

## Exports

PDF (embedded DejaVu fonts, no external service), DOCX (plain OOXML zip writer),
CSV with UTF-8 BOM, Markdown and TXT — all generated in the browser.

## Regenerating the audio

`tools/story-studio/make_audio.py` and `encode_audio.mjs` document how the bundled
MP3s were produced; the app itself only needs the files in `assets/audio/`.
