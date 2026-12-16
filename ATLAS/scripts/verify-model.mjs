// Weryfikacja spójności modelu i manifestu — uruchamiana w CI (`npm run verify`)
// oraz lokalnie (`node scripts/verify-model.mjs`).
//
// Pilnuje, żeby artefakt Pages nie rozjechał się z kodem:
//   - GLB istnieje, ma oczekiwany rozmiar i SHA-256 (zgodny z public/data/manifest.json),
//   - manifest zgadza się z zawartością GLB (94 części, 152 700 trójkątów, 14 materiałów),
//   - każda część ma niepustą nazwę węzła, grupę i materiał,
//   - dekoder Draco jest w public/draco (JS + WASM + wrapper + licencja),
//   - w kodzie źródłowym są wszystkie efekty (rozkładanka, malowanie, X-ray, siatka, pokaz),
//   - w nazwach części (src/data/names.ts) nie ma nieprzetłumaczonych kluczy `Cube`/`HoneyComb`,
//     a wszystkie 94 węzły mają wpis w tabeli nazw albo fallback.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readGlbStats } from "./extract-manifest.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const rel = (p) => path.relative(root, p);

const glbPath = path.join(root, "public", "models", "audi-r8.glb");
assert.ok(fs.existsSync(glbPath), `brak modelu ${rel(glbPath)}`);
const manifestPath = path.join(root, "public", "data", "manifest.json");
assert.ok(fs.existsSync(manifestPath), `brak manifestu ${rel(manifestPath)}`);

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const live = readGlbStats(glbPath);

// —— 1. Plik modelu ——
assert.equal(manifest.file, "audi-r8.glb");
assert.equal(manifest.sha256, live.sha256, "SHA-256 modelu musi zgadzać się z manifestem");
assert.equal(manifest.bytes, live.bytes);
assert.ok(live.bytes > 800_000 && live.bytes < 1_500_000, `rozmiar GLB ${live.bytes} B w oczekiwanym zakresie`);
assert.equal(manifest.stats.parts, 94, "Audi R8 ma 94 osobne części (mesh nodes)");
assert.equal(manifest.stats.tris, 152_700, "łącznie 152 700 trójkątów");
assert.equal(manifest.stats.materials, 14, "14 materiałów");
assert.equal(manifest.stats.animations, 0);
assert.ok(live.extensionsUsed.includes("KHR_draco_mesh_compression"), "model jest skompresowany Draco");
assert.ok(live.extensionsUsed.includes("KHR_materials_clearcoat"), "model używa lakieru clearcoat");

// —— 2. Manifest vs GLB ——
assert.equal(manifest.parts.length, live.parts.length);
const byNode = new Map(live.parts.map((p) => [p.node, p]));
for (const p of manifest.parts) {
  const l = byNode.get(p.node);
  assert.ok(l, `część ${p.node} istnieje w GLB`);
  assert.equal(p.tris, l.tris, `trójkąty ${p.node}`);
  assert.equal(p.material, l.material, `materiał ${p.node}`);
  assert.ok(p.group && p.group.length > 0, `część ${p.node} ma grupę (rodzica w drzewie)`);
  assert.ok(p.materials.length === 1, `część ${p.node} ma dokładnie jeden materiał`);
  for (let d = 0; d < 3; d++) {
    assert.ok(Number.isFinite(p.min[d]) && Number.isFinite(p.max[d]), `AABB ${p.node}`);
    assert.ok(p.max[d] >= p.min[d], `AABB ${p.node} poprawny`);
  }
}
const uniqueNodes = new Set(manifest.parts.map((p) => p.node));
assert.equal(uniqueNodes.size, 94, "nazwy węzłów są unikalne (klucze części)");

// —— 3. Rozkład materiałów ——
const matCount = new Map();
for (const p of manifest.parts) matCount.set(p.material, (matCount.get(p.material) ?? 0) + 1);
const expectMats = {
  body: 15, black: 31, glass: 6, chrome: 7, white_lights: 6, red_lights: 1, carbon_fiber: 2,
  pure_black: 12, matte_black: 4, material: 2, tire: 4, calipers: 2, secondary: 1, license_plate: 1,
};
for (const [mat, n] of Object.entries(expectMats)) {
  assert.equal(matCount.get(mat) ?? 0, n, `materiał ${mat}: ${n} części`);
}
assert.equal([...matCount.values()].reduce((a, b) => a + b, 0), 94);

// —— 4. Dekoder Draco (lokalnie, bez CDN) ——
const dracoDir = path.join(root, "public", "draco");
for (const f of ["draco_decoder.wasm", "draco_wasm_wrapper.js", "draco_decoder.js"]) {
  const p = path.join(dracoDir, f);
  assert.ok(fs.existsSync(p), `brak dekodera ${rel(p)}`);
  assert.ok(fs.statSync(p).size > 1000, `dekoder ${f} nie jest pusty`);
}

const lic = path.join(dracoDir, "LICENSE-three.txt");
assert.ok(fs.existsSync(lic), `brak licencji dekodera ${rel(lic)}`);

// —— 5. Efekty obecne w źródłach ——
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const scene = read("src/three/scene.ts");
const app = read("src/App.tsx");
const glow = read("src/three/glow.ts");
for (const [file, src, needles] of [
  ["scene.ts", scene, [
    "DRACOLoader", "OrbitControls", "ACESFilmicToneMapping", "RoomEnvironment", "EffectComposer",
    "OutlinePass", "OutputPass", "setPaint", "setXray", "setWireframe", "setExplode", "setLabels",
    "setShowcase", "setMatcap", "setStudio", "fitView", "getView", "setView", "setEnvIntensity",
    "setTurntable", "setAutoRotate", "setGhostOpacity",
  ]],
  ["App.tsx", app, ["explode", "paint", "xray", "wireframe", "showcase", "labels", "isolate", "matcap", "autoRotate"]],
  ["glow.ts", glow, ["EffectComposer", "UnrealBloomPass"]],
]) {
  for (const n of needles) assert.ok(src.includes(n), `${file}: brak "${n}"`);
}
const i18n = read("src/i18n.tsx");
for (const k of ["explode", "paint", "xray", "wireframe", "showcase", "labels"]) {
  assert.ok(i18n.includes(`${k}:`), `i18n: brak klucza ${k}`);
}

// —— 6. Tabela nazw części ——
const names = read("src/data/names.ts");
const NODES = [...byNode.keys()];
// każdy węzeł z GLB musi być jawnie nazwany (klucz w NODE table) — inaczej UI pokaże „Cube.007”
for (const node of NODES) {
  const key = JSON.stringify(node);
  assert.ok(names.includes(key), `names.ts: brak wpisu dla węzła ${key}`);
}
const polys = [...names.matchAll(/^\s*"([A-Za-z0-9 ._]+)":\s*\{\s*pl:/gm)].map((m) => m[1]);
assert.equal(new Set(polys).size, polys.length, "names.ts: zduplikowane klucze");
for (const node of NODES) {
  assert.ok(polys.includes(node), `names.ts: wpis „${node}” w tabeli NODES`);
}
assert.ok(names.includes("export const MATERIALS"), "names.ts: tabela MATERIALS");
for (const mat of Object.keys(expectMats)) {
  assert.ok(names.includes(`"${mat}"`), `names.ts: nazwa materiału ${mat}`);
}
// zakaz surowych nazw w UI — polski i angielski opis nie mogą być puste
for (const m of names.matchAll(/pl:\s*"([^"]*)",\s*en:\s*"([^"]*)"/g)) {
  assert.ok(m[1].length > 0 && m[2].length > 0, "names.ts: pusty opis");
}
// liczba wpisów w NODES = 94
const nodeEntries = names.slice(names.indexOf("export const NODES"), names.indexOf("export const MATERIALS"));
assert.equal((nodeEntries.match(/^\s{2}"/gm) ?? []).length, 94, "names.ts: NODES ma 94 wpisy");

console.log(
  `verify-model: OK — ${live.file} ${(live.bytes / 1024).toFixed(0)} kB, ` +
    `${live.stats.parts} części, ${live.stats.tris.toLocaleString("pl-PL")} trójkątów, ` +
    `${live.stats.materials} materiałów, ${Object.keys(expectMats).length} nazw materiałów, 94 wpisy nazw`,
);
