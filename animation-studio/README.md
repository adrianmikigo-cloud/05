# Universal Animation Studio

An offline production studio for animated series. It runs entirely in your
browser: no account, no server, no API key, and no request leaves the page.
Everything you make is stored in IndexedDB on the machine you are using, and a
single JSON file can back all of it up.

**Live:** <https://adrianmikigo-cloud.github.io/05/animation-studio/>

---

## What it actually does

The studio is a file cabinet with a production pipeline bolted on. It holds your
series bible, your scenes, your shots, your prompts, your dialogue, your assets
and your publishing checklist in one place, and it keeps them consistent with
each other. It does not draw, render, narrate or upload anything.

On the prompt side that is a deliberate boundary. **The studio writes the
prompt; your image or video tool makes the picture.** Every prompt is composed
from data you already entered — the character's locked design, the location, the
camera angle, the project's art style — so two shots of the same character in
the same room produce prompts that agree with each other. Results come back in
through the Asset Library, and are tracked by asset id, so the pipeline knows
which frame is real.

The same rule holds everywhere:

| Thing | Who does it |
| --- | --- |
| Story beats, scene lists, shot lists | The studio fills templates with your names, props and locations, from a seed you can re-roll |
| Images, animation frames | Your image tool, using the prompts the studio composes |
| Voice, music, sound | Your recording or your TTS tool; the studio stores the file and its licence |
| Editing, export | Your NLE; the studio exports the cut order, SRT, dialogue sheet and an asset manifest |
| Upload to YouTube | You; the studio assembles the title, description, tags, chapters and checklist |

Nothing is labelled as AI-generated because nothing is generated. The Story
Generator is a deterministic template engine: the same seed always produces the
same beat sheet, which is what makes it useful for keeping an episode on model.

---

## The twenty-four modules

| Group | Modules |
| --- | --- |
| Production | Dashboard, Projects, Series & Seasons, Episodes, Scene Manager, Storyboard Studio, Script Editor, Story Generator |
| World | Character Studio, Universe Builder, Location Studio, Continuity Manager |
| Frames | Image Prompt Studio, Animation Studio, Thumbnail Studio |
| Sound & edit | Voice & Audio, Editing & Assembly, YouTube Publisher |
| Pipeline | Auto Episode wizard, Quality Control, Production Calendar |
| Library | Asset Library, Prompt Library, Settings |

A few of them are worth describing, because they are where the work lives:

- **Scene Manager** runs a thirteen-status pipeline (`idea` → `script` →
  `storyboard` → `image-required` → … → `completed`). Every other module reads
  and writes that one status, so the board is never a separate truth.
- **Character Studio** keeps a *consistency profile* per character — a paragraph
  built from the visual bible (head, eyes, nose, mouth, markings, wardrobe) plus
  a strictness level and a primary reference image. That paragraph is what gets
  pasted into image prompts, which is the whole trick behind a character looking
  the same in shot 3 and shot 40.
- **Auto Episode** is a nine-step resumable wizard (concept → story → characters
  → locations → scenes → storyboard → prompts → audio → review). Each step
  writes to the episode as you finish it, so you can close the tab mid-way and
  pick up where you stopped.
- **Quality Control** computes a readiness percentage from stored data only.
  There is no hand-typed number anywhere: if the ring says 85 %, that is because
  six scenes were checked against fourteen rules and that is what came out.
- **Editing & Assembly** exports six things: the cut order, a scene CSV, the
  dialogue sheet, an SRT, the asset manifest and a production report.

---

## Running it

The app is plain ES modules and one stylesheet. There is no build step.

```bash
# from the repository root
npx serve animation-studio
# or
python3 -m http.server 8000 --directory animation-studio
```

Then open `http://localhost:8000`. Serving over `file://` will not work, because
ES modules and IndexedDB both need a real origin.

On first run the app seeds a demo project — *Crazy Little World*, a comedy about
four animals running a pizzeria: one series, three seasons, thirty episodes, one
fully built episode (*The Perfect Pizza Heist*, six scenes, eighteen shots, every
prompt written), four characters, six locations, five world elements, two
stories, six prompts, eight tasks and twenty-eight assets. Delete it whenever
you like; deleting the last project re-seeds it rather than leaving you in an
empty studio.

### Where your data goes

| What | Where |
| --- | --- |
| Projects | IndexedDB `animation-studio`, one JSON document per project under `project:<id>` |
| Images, audio, video | IndexedDB `animation-studio`, object store `blobs`, keyed by asset id |
| Preferences (theme, last project) | `localStorage` |

Backups live in **Settings → Backup**. Export everything produces one file:

```json
{ "format": "universal-animation-studio", "version": 1, "projects": [ … ], "assets": { "asset-id": "data:image/png;base64,…" } }
```

Import reads that file back, restoring projects and binary assets together.
Because the format is tagged and versioned, an old backup stays readable.

---

## Layout

```
animation-studio/
  index.html              app shell: nav, crumbs, search, save state, page, modals, toasts
  styles/app.css          the whole stylesheet: tokens, shell, primitives, modules, responsive, print
  js/
    app.js                router, shell wiring, view registration, bootstrap
    state.js              the only mutation path, autosave, duplicate, delete, project switching
    model.js              factories, lookups, thirteen scene statuses, progress and statistics
    store.js              IndexedDB: projects, blobs, export/import, quota
    generators.js         story beats, image prompts, animation prompts, QC scoring
    seed.js               the demo project, including the SVG character and location art
    utils.js random.js icons.js ui.js
    views/                one file per module (24), plus _shared.js primitives
  tests/
    acceptance.mjs        twenty end-to-end checks in a real browser
```

Two conventions keep it honest:

1. **State changes go through `mutate()`.** It timestamps the project, schedules
   a debounced save, and repaints the current route. Views never write to
   `project()` directly; if they did, the save indicator would lie.
2. **Numbers are computed, never stored.** Readiness, progress, usage counts and
   appearance counts are all derived at render time from the scenes and shots
   that are actually there.

---

## Tests

Twenty acceptance tests drive the real app in a real browser — no mocks, no
fixtures injected into the page. Every object in them is created through the
same handler a click would reach.

```bash
cd animation-studio/tests
npm install
npm test
```

They cover: booting with a clean console, the seeded hierarchy, persistence
across a real reload, dashboard arithmetic, project create/duplicate/archive/
delete (including that a duplicate shares no ids with its source), the character
consistency profile, world and location links, deterministic story generation,
script blocks, all five storyboard layouts, the thirteen scene statuses, prompt
composition, animation prompt building, dialogue storage, the six export formats,
asset blobs round-tripping through IndexedDB, the Auto Episode wizard resuming on
a given step, QC scoring, settings persistence, the command palette, and a sweep
of the bundle for network calls, API keys and absolute paths.

The suite starts its own static server on port 8137 (override with `PORT`) and
needs Chromium; set `PUPPETEER_EXECUTABLE_PATH` if it cannot find one.

---

## Notes on the build

- Dark theme only, deliberately: this is a tool you sit in for hours, and a
  half-finished light theme is worse than none.
- Keyboard: <kbd>/</kbd> or <kbd>⌘K</kbd> opens the command palette, <kbd>Esc</kbd>
  closes it.
- The layout is responsive down to 620 px, where the sidebar becomes a drawer.
- Print styles are included, because a storyboard on paper is still useful on a
  shoot day.
