/**
 * Test dymu z PRAWDZIWYM Leafletem (nie zaślepką).
 *
 * Warsztat: 1.9.4 ładowany z warsaw-map/assets/vendor/leaflet/leaflet.js.
 * Ten test wychwytuje błędy, których zaślepka nie widzi — np. odwołanie do
 * warstwy przed utworzeniem mapy, przez co cała strona zostaje pusta.
 *
 * jsdom nie ma silnika layoutu, więc rozmiary elementów są zastane
 * (clientWidth/clientHeight = 1024×640) — bez tego Leaflet liczy NaN w skali.
 *
 *     node tests/warsaw-map-real.mjs
 *
 * Wyjście: 0 = OK, 1 = błąd asercji, 2 = brak jsdom.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(ROOT, "warsaw-map");

let JSDOM;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  console.error("✗ brak jsdom — zainstaluj: npm i jsdom");
  process.exit(2);
}

const read = (p) => fs.readFileSync(path.join(APP, p), "utf8");
let failed = 0;
const ok = (cond, label, extra) => {
  if (cond) console.log("  ✓ " + label + (extra ? " — " + extra : ""));
  else { console.log("  ✗ " + label + (extra ? " — " + extra : "")); failed++; }
};

const dom = new JSDOM(read("index.html"), {
  runScripts: "outside-only",
  url: "http://localhost/warsaw-map/index.html",
  pretendToBeVisual: true,
});
const w = dom.window;
w.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
w.cancelAnimationFrame = (id) => clearTimeout(id);
Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { configurable: true, get() { return 1024; } });
Object.defineProperty(w.HTMLElement.prototype, "clientHeight", { configurable: true, get() { return 640; } });
w.HTMLElement.prototype.getBoundingClientRect = function () {
  return { width: 1024, height: 640, top: 0, left: 0, right: 1024, bottom: 640, x: 0, y: 0 };
};
/* jsdom nie implementuje `createSVGRect`, więc Leaflet uznaje, że przeglądarka
   nie ma SVG (`L.Browser.svg === false`), schodzi na ścieżkę VML i wywala
   KAŻDĄ warstwę wektorową: "Cannot use 'in' operator ... in null".
   W prawdziwej przeglądarce `createSVGRect` istnieje, więc uzupełniamy tylko
   tę jedną brakującą funkcję — inaczej test oskarża mapę o błąd, którego nie ma. */
if (typeof w.SVGSVGElement.prototype.createSVGRect !== "function") {
  w.SVGSVGElement.prototype.createSVGRect = () => ({ x: 0, y: 0, width: 0, height: 0 });
}
w.fetch = (u) => {
  const raw = String(u);
  const up = raw.startsWith("../");
  const rel = raw.replace(/^\.\.\//, "").replace(/^\.\//, "");
  const p = up ? path.join(ROOT, rel) : path.join(APP, rel);
  if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) });
};

const errors = [];
w.addEventListener("error", (e) => errors.push("window.error: " + String(e.message).slice(0, 200)));
w.console.error = (...a) => errors.push(String(a.join(" ")).slice(0, 300));
w.console.warn = () => {};

console.log("\nWARSAW MAP — prawdziwy Leaflet");

w.eval(read("assets/vendor/leaflet/leaflet.js"));
ok(typeof w.L === "object" && typeof w.L.map === "function", "Leaflet 1.9.4 załadowany", w.L.version);
ok(w.L.Browser.svg === true, "Leaflet wykrywa SVG (jak w przeglądarce)", String(w.L.Browser.svg));

let thrown = null;
try {
  w.eval(read("js/store.js"));
  w.eval(read("js/map.js"));
  w.eval(read("js/app.js"));
} catch (e) {
  thrown = e;
}
ok(!thrown, "skrypty uruchamiają się bez wyjątku", thrown && thrown.message);

await new Promise((r) => setTimeout(r, 1600));

const d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => [...d.querySelectorAll(s)];

ok(qa("#map .leaflet-pane").length > 0, "mapa ma pane", qa("#map .leaflet-pane").length);
ok(!!q("#map .leaflet-tile-pane"), "tilePane istnieje");
ok(qa("#map svg path").length > 0, "granice dzielnic narysowane", qa("#map svg path").length + " ścieżek");
ok(qa("#map .wm-district-label").length === 18, "18 etykiet dzielnic", qa("#map .wm-district-label").length);
ok(qa("#map .wm-marker, #map .wm-cluster").length > 0, "markery lub klastry", qa("#map .wm-marker, #map .wm-cluster").length);

/* podkład: zdjęcia lotnicze + przełączanie bez przeładowania */
ok(!!q("#map .wm-grade"), "warstwa winiety (pane 350)");
ok(q("#map").classList.contains("base-satellite"), "podkład startowy: satelita");
ok(qa("#map .leaflet-tile").length > 0, "kafelki podkładu zamontowane", qa("#map .leaflet-tile").length + " kafelków");
q('#baseSwitch [data-base="vector"]').click();
await new Promise((r) => setTimeout(r, 120));
ok(q("#map").classList.contains("base-vector"), "przełączenie na podkład wektorowy");
ok(qa("#map .leaflet-tile").length === 0, "kafelki zdjęć zdjęte z mapy", qa("#map .leaflet-tile").length);
q('#baseSwitch [data-base="satellite"]').click();
await new Promise((r) => setTimeout(r, 120));
ok(qa("#map .leaflet-tile").length > 0, "powrót na satelitę przywraca kafelki", qa("#map .leaflet-tile").length);

ok(errors.length === 0, "brak błędów konsoli", errors.slice(0, 2).join(" | "));

console.log(failed ? `\n✗ ${failed} asercji nie przeszło` : "\n✓ wszystkie asercje przeszły");
process.exit(failed ? 1 : 0);
