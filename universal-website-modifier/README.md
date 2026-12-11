# 🛠️ UNIVERSAL WEBSITE MODIFIER

A visual website **modification** configurator. It connects to a GitHub
repository, lets you configure structural and visual modifications through
simple forms and visual controls, previews the proposed layout, and
generates a professional, **project-specific** prompt ready to run in an
AI coding agent.

> **This is NOT a website builder.** It does not generate a new website from
> scratch. It produces a precise modification prompt for an **existing**
> project. The tool is **read-only**: selecting a project or generating a
> prompt never modifies, commits, or deploys anything.

## Features

- **GitHub project selection** — connect to any `owner/repo` via the GitHub
  API, dynamically discover folders and files, auto-detect website projects,
  browse nested directories, select a project/subdirectory, and multi-select
  scopes. Folders are discovered at runtime — nothing is hardcoded. Detected
  projects can be sorted A–Z or by the newest/oldest commit affecting each
  folder; date sorting fetches one read-only GitHub API result per detected site.
- **Visual configurator** — main layout, backgrounds, menus, sidebars, footer,
  header, design presets, additional modifications and custom instructions.
- **8 layout variants + 8 color themes** with full override controls.
- **Live preview** — a schematic layout that updates instantly on every
  change, with desktop / tablet / mobile switching.
- **Prompt generator** — produces a complete, mode-aware, project-specific
  prompt (structure / visual / full) that instructs the agent to inspect the
  project, preserve existing content, reuse assets, and test the result.
  Disabled options are omitted from the prompt.
- **Prompt output** — generate, preview, edit, copy to clipboard, download as
  `.TXT` or `.MD`, plus save / load / reset configuration (localStorage).
- **Project safety** — no writes, no commits, no deployments, no token in
  source code.

## Layout

```
Left panel    → GitHub repo + project browser + config category nav
Center panel  → configuration controls (collapsible sections)
Right panel   → live preview + device switching
Bottom panel  → generated prompt (generate / copy / download / save / load / reset)
```

## Running locally

It is a static app — no build step, no dependencies:

```bash
cd universal-website-modifier
python3 -m http.server 5300
# open http://localhost:5300/
```

Any static file server works. It is also published on GitHub Pages.

## GitHub authentication (optional)

The app calls the GitHub API directly from the browser.

- **Without a token** — works for public repos at the unauthenticated rate
  limit (60 requests/hour).
- **With a token** — click **“GitHub token (optional)”** in the left panel,
  paste a personal access token (fine-grained, `repo` read access), and click
  **Save token**. The token is stored **only in your browser** (localStorage)
  and is **never** written into the source code. This raises the limit to
  5000/hour and allows private repos.

## About the default repository

The configurator defaults to the repository specified in the brief:
`adrianmikigo-cloud/adrianmikigo-cloud.github.io`. If that repository does not
exist yet (or is private and no token is supplied), the connect step reports
**“Repository not found (404)”** — that is correct, read-only behaviour.
Point the repository field at any existing `owner/repo` (for example one of
your numbered portfolio repos) and the folder browser will populate
dynamically.

## Testing

The tests use jsdom (test tooling is local and never committed):

```bash
npm install jsdom
node tests/uwm_test.mjs     # 49 checks: rendering, controls, all presets, prompt, modes, save/load
node tests/gh_test.mjs      # live GitHub API integration against a real repo
```

The jsdom test suite verifies all form controls, both preset sets, dynamic
prompt generation, mode gating, disabled-option omission, copy/download
hooks, configuration save/load/reset, and the GitHub tree/project-detection
logic.

## Files

```
universal-website-modifier/
├── index.html              # app shell (3-panel dashboard + prompt panel)
├── css/styles.css          # full styling
├── js/
│   ├── config.js           # configuration schema, presets, localStorage
│   ├── github.js           # read-only GitHub API client + tree/project detection
│   ├── controls.js         # collapsible configuration forms + binding
│   ├── preview.js          # live schematic preview + device switching
│   ├── prompt.js           # project-specific prompt generator
│   └── app.js              # orchestration + UI wiring
├── thumbnail.png           # portfolio thumbnail
└── README.md
```

## Safety guarantees

- Selecting a folder never modifies files.
- Generating a prompt never modifies files.
- No automatic commits, pushes, or deployments.
- Never overwrites unrelated projects.
- Never deletes files without explicit authorization.
- GitHub tokens stay in the browser; never in source code.
