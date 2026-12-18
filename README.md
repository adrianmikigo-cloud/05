# MY AI UNIVERSE — AI Character & Cinematic Creation Studio

**ONE CHARACTER — MULTIPLE WORLDS — UNLIMITED STORIES**

A modular web platform for creating AI characters with consistent visual identity,
building worlds, generating cinematic frames, writing stories, and preparing
prompts for external generators (Google Flow, Dreamina, Kling, Runway, FLUX,
Imagen, ComfyUI).

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
```

Register an account (demo mode stores data in your browser, fully isolated per
user) and start creating.

## Modules

| Module | What it does |
|---|---|
| **Dashboard** | Stats, quick start, recent activity |
| **Character Studio** | Create/duplicate/edit characters, Character DNA (face, hair, eyes, body, tattoos, palette…), reference images, versions, approve/lock/archive, reference-sheet prompt |
| **World Studio** | Locations & worlds (9 categories), key elements to preserve, photos, favorites |
| **Style Lab** | 8 built-in styles (Photorealistic, Cinematic Hollywood, Arcane, 3D, Anime, Oil, Graphic Novel, Dark Fantasy) + custom presets |
| **Frame Studio** | Character + location + camera/lighting/weather/style → 1/4/8/16 frame prompts with preview |
| **Scene Builder** | Visual scene composer from libraries, save reusable presets |
| **Story Studio** | Stories → episodes → scenes + dialogue, storyboard export |
| **AI Hub** | Per-generator adapters (Google Flow, Dreamina, Kling, Runway, FLUX, Imagen, ComfyUI): copy, export .txt, export prompt package, open generator, history |
| **My Universe (Gallery)** | Unified library: search, filter, sort, tags, favorites, archive |
| **Projects** | Group characters, worlds and stories into productions |
| **Settings** | Profile, password, 8 themes × 8 layouts, data export/import |

## Appearance: 8 themes × 8 layouts

Switch anytime from the top bar or Settings — data is never lost.

- **Themes:** Midnight Black, Graphite, Dark Purple, Cyber Neon, Deep Blue,
  Warm Cinematic, Light Minimal, Arctic Silver
- **Layouts:** Minimal Studio, Cinematic Dashboard, Creative Workspace,
  Professional SaaS, Masonry Gallery, Split Screen Studio, Command Center,
  Immersive Fullscreen

## Architecture

```
src/
  types.ts              domain types (User, Character, World, Story…)
  data/libraries.ts     styles, cameras, themes, layouts, providers
  services/store.ts     UserDataManager + DataAdapter (Local demo / Supabase prod)
  services/prompt.ts    PromptEngine + external generator adapters
  components/ui.tsx     shared UI (modal, inputs, upload, toast…)
  i18n.tsx              English, Polish and German UI translations
  pages/studios.tsx     Character / World / Style studios
  pages/create.tsx      Frame / Scene / Story / Projects
  pages/hub.tsx         Dashboard / AI Hub / Gallery / Settings / Auth
  App.tsx               shell, navigation, theme & layout switching
backend/supabase/       production schema (Postgres + RLS) + README
data/schemas/           JSON schemas for all entities
data/demo/              demo seed data (separate from production)
config/                 app + AI provider configuration
```

### Data & user isolation

- **Demo mode (default):** browser localStorage, namespaced per user UUID
  (`mau_data_v1_<uuid>`). Accounts are fully isolated; passwords are hashed
  locally. This is a working demo, not production auth.
- **Production:** Supabase Auth + Postgres + private Storage. Every table has
  `owner_id` and Row Level Security (`auth.uid() = owner_id`), so users can
  only ever see their own data. Run `backend/supabase/schema.sql`, create a
  private `user-media` bucket, add `VITE_SUPABASE_URL` /
  `VITE_SUPABASE_ANON_KEY` as repo secrets, and implement `SupabaseAdapter`
  in `src/services/store.ts` (it auto-activates when the env vars exist —
  no page code changes needed).

Real user data never enters this public repository. Export/import per user is
available in Settings.

## Languages

The interface is available in English, Polish and German. Use the language
selector to switch; the language URLs are `/my-ai-universe/en/`,
`/my-ai-universe/pl/` and `/my-ai-universe/de/`. The build emits static entry
pages for those routes because GitHub Pages does not provide SPA route rewrites.
Generator prompts stay in English by design; localized option labels keep their
canonical values so prompt output is stable across locales.

## GitHub Pages deployment

The repo ships with `.github/workflows/pages.yml` (build + deploy on push to
`main`). Merge this branch to `main` to publish. The workflow preserves the
existing WARSAW MAP site at the Pages root and publishes MY AI UNIVERSE separately at
`https://adrianmikigo-cloud.github.io/05/my-ai-universe/`. Vite uses relative
asset paths (`base: './'`), so the app works under that repository sub-path.
No API keys or secrets are committed.

### REKSIO PROMS

The independent promotional graphics gallery is published at
`https://adrianmikigo-cloud.github.io/05/ReksioProms/`. Its static pages and
images live in `ReksioProms/`; the Pages workflow copies the whole directory into
the existing site without changing its root. The three team pages are:

- `https://adrianmikigo-cloud.github.io/05/ReksioProms/klub.html` — about the team
- `https://adrianmikigo-cloud.github.io/05/ReksioProms/trening.html` — training approach
- `https://adrianmikigo-cloud.github.io/05/ReksioProms/wspolpraca.html` — partnerships

To add a gallery graphic, place it in `ReksioProms/grafiki/` and add a card to
`ReksioProms/index.html`. The ten Full HD images were upscaled from AI-generated
images; generated details can differ from the original photographs.

### LISTA STRON (indeks wszystkich stron)

Every page published under `/05/` is indexed at
`https://adrianmikigo-cloud.github.io/05/lista-stron/` (with `manifest.json`).
The page is generated in CI from the finished Pages artifact by
`node scripts/build-page-list.mjs .pages-out`, so it always matches what is
actually deployed: each HTML page is listed with its `<title>`, description and
relative link, grouped by project, with search and a project filter. The script
has no dependencies; run `node tests/lista-stron.mjs` to test it.

### SMAX — instrukcja Ford Galaxy / S-MAX

`SMAX/` is a static page built from the owner's manual PDF
(`SMAX/PLPOL_CG3533_GLX_og_200908.pdf`, 304 pages): full-text search over the
whole manual, a "describe the problem" box that analyses symptoms against the
manual (display messages, chapter, steps, warnings), the table of contents and
the 60-row message table. The extracted data (`SMAX/data/guide.js`) is generated
by `python3 scripts/build-smax-data.py` and committed, so the page needs no
server or Python at runtime. Integrity test: `node tests/smax.mjs`.

### AUTO — awarie samochodowe i jak działa samochód

`AUTO/` is a static page with open car-diagnosis knowledge bases: 9,533 generic
OBD-II codes (OBDex, CC0 data) searchable by code, Polish word or symptom, a
16,465-symptom index (symptom → codes, 126 most common with Polish names), 99
"symptom → diagnostic steps" cases (Automotive Faults Dataset, Zenodo 15626055,
CC BY 4.0) translated to Polish, 4 Zenodo flowcharts as PNG plus Polish text
decision trees, Polish names and urgency for 298 common codes (AI ELM, CC BY 4.0),
a short "how a car works / what usually fails" section, and a catalog of 20
open projects. Data is generated by
`node scripts/build-auto-data.mjs --obdex <OBDex checkout>` and committed
(`AUTO/data/`). Integrity test: `node tests/auto.mjs`.

### AUDI ATLAS — atlas 3D Audi R8

`ATLAS/` is an interactive 3D atlas of the **Audi R8** (React 19 + Three.js 0.159 + Vite 8 +
Tailwind 4): 94 individual parts (152,700 triangles, 14 materials, Draco-compressed with the
decoder shipped locally in `ATLAS/public/draco/`), each with a Polish and English name
(`ATLAS/src/data/names.ts`). Effects: exploded view slider, body paint (12 presets + custom
colour + gloss/matte, caliper colour), X-ray with adjustable transparency, wireframe, matcap
clay/graphite/ice, 24 projected 3D part labels, selection outline (`OutlinePass`), bloom
(`UnrealBloomPass`), four studio lighting presets (Day/Night/Neon/Mono with a floor
reflection), automatic 10-shot showcase, eight camera views with smooth fly-to, part search
and filters, hide/isolate, PNG export, PL/EN and light/dark themes. Build:
`cd ATLAS && npm ci && BASE=/05/ATLAS/ npm run build`; integrity test: `node tests/atlas.mjs`.
3D model: “Audi R8” by wallon, CC BY 4.0 (see `ATLAS/README.md`).

## Status / roadmap

- ✅ Auth (register/login/logout), per-user isolated data, export/import
- ✅ Character/World/Style studios, Frame Studio, Scene Builder, Story Studio
- ✅ AI Hub adapters (prompt export packages — manual use in external tools;
  no bypassing of other platforms' limits or credits)
- ✅ Gallery, Projects, 8 themes × 8 layouts, responsive mobile-first UI
- 🔜 Supabase production adapter (schema ready), direct generator APIs where
  officially available, Wardrobe/Emotion/Pose/Lighting/Camera studios,
  Multi-Character scenes, Consistency Checker, Poster/Comic/Game/Audio/Video
  studios (architecture in `src/pages/` is ready for them)
