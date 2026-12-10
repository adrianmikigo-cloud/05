# WEBSITE FACTORY

A modular, local-first website-building workbench. It replaces the previous app entry point while retaining the former MY AI UNIVERSE source modules under `src/pages/`, `src/services/`, and related directories for future reuse. No AI service or user data backend is configured in this build.

## Start and build

```bash
npm ci
npm run dev
npm run build
npm run preview
```

Vite builds with relative asset URLs (`base: './'`) to support GitHub Pages repository subpaths. The Pages workflow in `.github/workflows/pages.yml` assembles the existing sites from a separate source branch and deploys on pushes to `main` and this active implementation branch. The factory is published at https://adrianmikigo-cloud.github.io/05/my-ai-universe/ when the workflow completes successfully.

## Implemented now

- Local project creation, category selection, search, deletion, and autosave to browser `localStorage`.
- Material import by drag-and-drop, multiple file selection, and browser-supported folder selection. Images have previews; files can be searched, filtered, favorited, renamed, and removed. A conservative 3 MB media limit per project protects local browser storage. Data stays in that browser; clearing browser data deletes it. Local storage can still be unavailable/full, so export important work regularly.
- Honest content review: no company details, prices, contacts, or claims are invented. There is no connected AI. The editor's explicitly labelled local demo actions can add an FAQ or shorten copy.
- Exactly 8 distinct visual layout choices and 8 complete background/accent/text/surface color palettes (64 combinations), with immediate preview and random selection.
- Visual editor with editable headings/paragraphs, section visibility, add/remove/reorder controls, responsive viewport widths, and saved HTML snapshots.
- Project-data preflight checks, clearly distinguished from live browser, console, network, link, and performance testing that has not been performed.
- Standalone single-file responsive HTML export with inline styling and embedded image data. The app does not currently create ZIP files, connect to GitHub, configure domains, or publish automatically. A manual GitHub Pages guide is downloadable.

## Important limitations

This is an early local-first product foundation, not the full scope of the factory specification. PDF/DOCX/ZIP parsing, file upload progress, image optimization/cropping, AI provider/backend, undo/redo, drag-and-drop section reorder, translations, advanced SEO audit, ZIP export, GitHub OAuth/publication, client collaboration, and server-side storage are not implemented. These are not represented as working integrations. Browser localStorage has a small quota; the upload limit is intentionally low. Avoid uploading confidential files to shared devices.

## Structure

- `src/factory.tsx` — project workspace, local persistence, materials, design studio, editor, audit, and export workflows.
- `src/factory.css` — responsive product UI and website preview compositions.
- `src/App.tsx` — app entry point.
- `src/pages/`, `src/services/`, `src/data/` — retained previous project modules, not currently wired into the new main navigation.
- `vite.config.ts` — Vite / relative Pages build configuration.

No agent skills or repository-specific skill instruction files were present in the checkout or visible home directory during inspection. Existing installed React, TypeScript, and Vite dependencies were reused; no additional runtime library was needed.
