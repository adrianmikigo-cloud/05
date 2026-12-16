// Test integralności AUDI ATLAS (bez zależności zewnętrznych); uruchom: `node tests/atlas.mjs`.
// Sprawdza:
//  - obecność modelu, dekodera Draco i manifestu w ATLAS/public,
//  - manifest: 94 części, 152 700 trójkątów, 14 materiałów, unikalne nazwy węzłów,
//  - tabelę 94 nazw PL/EN (src/data/names.ts) — pełne pokrycie i brak pustych opisów,
//  - źródła efektów: scena, glow, App, i18n,
//  - skrypty package.json i wpisy w pipeline (pages.yml, patch-root-index.py, build-page-list.mjs, PROJECTS.md).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");
const atlas = path.join(repo, "ATLAS");
const read = (p) => fs.readFileSync(path.join(atlas, p), "utf8");
const exists = (p) => fs.existsSync(path.join(atlas, p));

// —— 1. Pliki modelu ——
for (const f of [
  "public/models/audi-r8.glb",
  "public/data/manifest.json",
  "public/draco/draco_decoder.wasm",
  "public/draco/draco_wasm_wrapper.js",
  "public/draco/draco_decoder.js",
  "public/draco/LICENSE-three.txt",
]) {
  assert.ok(exists(f), `ATLAS: brak pliku ${f}`);
  assert.ok(fs.statSync(path.join(atlas, f)).size > 500, `ATLAS: plik ${f} jest pusty`);
}

// —— 2. Manifest ——
const manifest = JSON.parse(read("public/data/manifest.json"));
assert.equal(manifest.file, "audi-r8.glb");
assert.equal(manifest.stats.parts, 94, "manifest: 94 części");
assert.equal(manifest.stats.tris, 152_700, "manifest: 152 700 trójkątów");
assert.equal(manifest.stats.materials, 14, "manifest: 14 materiałów");
assert.equal(manifest.parts.length, 94);
assert.equal(new Set(manifest.parts.map((p) => p.node)).size, 94, "manifest: unikalne nazwy węzłów");
assert.ok(manifest.copyright && /wallon/.test(manifest.copyright), "manifest: atrybucja wallon");
assert.ok(manifest.copyright.includes("CC Attribution"), "manifest: licencja CC BY");
for (const p of manifest.parts) {
  assert.ok(p.group && p.material, `manifest: ${p.node} ma grupę i materiał`);
  assert.ok(p.tris > 0 && p.min.length === 3 && p.max.length === 3, `manifest: ${p.node} poprawne dane`);
}
assert.equal(manifest.parts.reduce((s, p) => s + p.tris, 0), 152_700, "manifest: suma trójkątów");

// —— 3. Tabela nazw (names.ts) ——
const names = read("src/data/names.ts");
const section = names.slice(names.indexOf("export const NODES"), names.indexOf("export const MATERIALS"));
const entries = [...section.matchAll(/^\s*"([A-Za-z0-9 ._]+)":\s*\{\s*pl:\s*"([^"]+)",\s*en:\s*"([^"]+)",\s*cat:\s*"([a-z]+)"\s*\},?$/gm)];
assert.equal(entries.length, 94, "names.ts: 94 wpisy w NODES");
const byKey = new Map(entries.map((m) => [m[1], m]));
for (const p of manifest.parts) {
  const e = byKey.get(p.node);
  assert.ok(e, `names.ts: brak wpisu dla ${p.node}`);
  assert.ok(e[2].length > 2 && e[3].length > 2, `names.ts: pusty opis dla ${p.node}`);
  assert.ok(!/^(Cube|HoneyComb|Plane|Circle|Doors|Hood)/.test(e[2]), `names.ts: surowa nazwa w pl dla ${p.node}`);
}
assert.ok(/export const CATEGORIES/.test(names), "names.ts: CATEGORIES");
assert.ok(/export const MATERIALS/.test(names), "names.ts: MATERIALS");
assert.ok(/export const LABEL_PICKS/.test(names), "names.ts: LABEL_PICKS");
for (const mat of manifest.materials) {
  assert.ok(names.includes(`"${mat}": { pl:`), `names.ts: brak materiału ${mat}`);
}
const labelPicks = [...names.slice(names.indexOf("LABEL_PICKS")).matchAll(/"([A-Za-z0-9 ._]+)"/g)].map((m) => m[1]);
assert.ok(labelPicks.length >= 20, "names.ts: co najmniej 20 etykiet");
for (const id of labelPicks) assert.ok(byKey.has(id), `names.ts: etykieta ${id} nie jest węzłem modelu`);

// —— 4. Źródła efektów ——
const scene = read("src/three/scene.ts");
for (const needle of [
  "DRACOLoader",
  "OrbitControls",
  "ACESFilmicToneMapping",
  "RoomEnvironment",
  "OutlinePass",
  "OutputPass",
  'from "./glow"',
  "setPaint",
  "setXray",
  "setWireframe",
  "setExplode",
  "setLabels",
  "setShowcase",
  "setMatcap",
  "setStudio",
  "fitView",
  "getView",
  "setView",
  "setEnvIntensity",
  "setTurntable",
  "setAutoRotate",
  "setGhostOpacity",
]) {
  assert.ok(scene.includes(needle), `scene.ts: brak "${needle}"`);
}
const glow = read("src/three/glow.ts");
for (const needle of ["EffectComposer", "UnrealBloomPass", "OutlinePass", "OutputPass", "RenderPass"]) {
  assert.ok(glow.includes(needle), `glow.ts: brak "${needle}"`);
}
const app = read("src/App.tsx");
for (const needle of ["explode", "paint", "xray", "wireframe", "showcase", "labels", "isolate", "matcap", "autoRotate"]) {
  assert.ok(app.includes(needle), `App.tsx: brak "${needle}"`);
}
const i18n = read("src/i18n.tsx");
for (const key of ["explode", "paint", "xray", "wireframe", "showcase", "labels"]) {
  assert.ok(i18n.includes(`${key}:`), `i18n.tsx: brak klucza ${key}`);
}
// zakaz importu z CDN — dekoder Draco i model muszą być lokalne
for (const f of ["src/three/scene.ts", "src/three/glow.ts", "src/App.tsx", "index.html"]) {
  const src = read(f);
  assert.ok(!/https?:\/\/(cdn|unpkg|jsdelivr|threejs\.org)/.test(src), `${f}: zewnętrzne CDN`)
}

// —— 5. Build i pipeline ——
const pkg = JSON.parse(read("package.json"));
assert.equal(pkg.name, "audi-atlas");
assert.ok(pkg.scripts.build && pkg.scripts.verify && pkg.scripts.typecheck, "package.json: skrypty build/verify/typecheck");
assert.ok(pkg.scripts.prebuild && pkg.scripts.prebuild.includes("extract-manifest"), "package.json: prebuild odświeża manifest");
assert.ok(pkg.dependencies.react && pkg.dependencies.three, "package.json: react + three");
assert.ok(fs.existsSync(path.join(atlas, "package-lock.json")), "ATLAS: package-lock.json (npm ci w CI)");

const workflow = fs.readFileSync(path.join(repo, ".github/workflows/pages.yml"), "utf8");
for (const needle of [
  "working-directory: ATLAS",
  "npm run verify",
  'BASE: /05/ATLAS/',
  'cp -R ATLAS/dist/. "$PAGES_ARTIFACT/ATLAS/"',
  'ATLAS/models/audi-r8.glb',
  'ATLAS/draco/draco_decoder.wasm',
  'href="ATLAS/"',
  "'ATLAS/'",
]) {
  assert.ok(workflow.includes(needle), `pages.yml: brak "${needle}"`);
}
const card = fs.readFileSync(path.join(repo, "scripts/patch-root-index.py"), "utf8");
assert.ok(card.includes("'ATLAS'"), "patch-root-index.py: kafelek ATLAS");
const list = fs.readFileSync(path.join(repo, "scripts/build-page-list.mjs"), "utf8");
assert.ok(/ATLAS:\s*\{/.test(list) && list.includes("'ATLAS',"), "build-page-list.mjs: grupa ATLAS w GROUPS i ORDER");
const projects = fs.readFileSync(path.join(repo, "PROJECTS.md"), "utf8");
assert.ok(projects.includes("`ATLAS/`"), "PROJECTS.md: wiersz ATLAS");

console.log(
  `atlas: OK — ${manifest.stats.parts} części, ${manifest.stats.tris.toLocaleString("pl-PL")} trójkątów, ` +
    `${entries.length} nazw PL/EN, ${labelPicks.length} etykiet, pipeline ATLAS w pages.yml`,
);
