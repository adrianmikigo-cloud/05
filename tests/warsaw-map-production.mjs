/**
 * Panel produkcji WARSAW MAP (warsaw-map/production.html) w jsdom.
 *
 * Sprawdza: 112 kadrów KEYFRAME, filtry (z miejscem / bez miejsca / bez
 * mastera), wyszukiwarkę, zakładki SCENY i POSTACIE, przypisanie kadru do
 * miejsca (nakładka w localStorage) i brak błędów konsoli.
 *
 *     node tests/warsaw-map-production.mjs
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

const dom = new JSDOM(read("production.html"), {
  runScripts: "outside-only",
  url: "http://localhost/warsaw-map/production.html",
  pretendToBeVisual: true,
});
const w = dom.window;
w.fetch = (u) => {
  const raw = String(u);
  const rel = raw.replace(/^(\.\.\/|\.\/)/, "");
  const p = raw.startsWith("../") ? path.join(ROOT, rel) : path.join(APP, rel);
  if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) });
};
w.console.warn = () => {};
const errors = [];
w.console.error = (...a) => errors.push(a.join(" "));

w.eval(read("js/store.js"));
w.eval(read("js/production.js"));
await new Promise((r) => setTimeout(r, 1200));

const d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => [...d.querySelectorAll(s)];

console.log("\nWARSAW MAP — panel produkcji");

ok(qa("#prodGrid .shot").length === 112, "112 kadrów KEYFRAME", qa("#prodGrid .shot").length);
ok(q("#kFrames").textContent === "112", "zakładka Kadry liczy 112", q("#kFrames").textContent);
ok(q("#prodKpi").textContent.includes("112"), "KPI: kadry", q("#prodKpi").textContent.slice(0, 40));
ok(q("#prodKpi").textContent.includes("58"), "KPI: kadry z miejscem", "58");

/* filtry */
q('#prodFilters [data-filter="linked"]').click();
ok(qa("#prodGrid .shot").length === 58, "filtr: z miejscem", qa("#prodGrid .shot").length);
q('#prodFilters [data-filter="unlinked"]').click();
ok(qa("#prodGrid .shot").length === 54, "filtr: bez miejsca", qa("#prodGrid .shot").length);
/* oczekiwana liczba "bez mastera" liczona z danych, nie z pamięci autora:
   każde uzupełnienie brakującego PNG ma prawo zmienić ten wynik bez psucia testu */
const shotsData = JSON.parse(
  fs.readFileSync(path.join(ROOT, "assets", "data", "shots.json"), "utf8"));
const noMaster = (shotsData.shots || shotsData).filter((s) => !s.hasMaster).length;
q('#prodFilters [data-filter="nomaster"]').click();
ok(qa("#prodGrid .shot").length === noMaster, "filtr: bez mastera", qa("#prodGrid .shot").length + " / dane: " + noMaster);
q('#prodFilters [data-filter="all"]').click();

/* wyszukiwarka */
const input = q("#prodQ");
input.value = "zajezdnia";
input.dispatchEvent(new w.Event("input", { bubbles: true }));
ok(qa("#prodGrid .shot").length >= 1 && qa("#prodGrid .shot").length < 112,
  "wyszukiwarka zawęża kadry", qa("#prodGrid .shot").length);
input.value = "";
input.dispatchEvent(new w.Event("input", { bubbles: true }));

/* zakładki */
q('.prod-tabs [data-tab="scenes"]').click();
ok(q("#prodScenes").hidden === false && qa("#prodScenes .scene").length === 29,
  "zakładka Sceny", qa("#prodScenes .scene").length + " scen");
ok(q("#prodControls").hidden === true, "filtry kadrów ukryte na scenach");
q('.prod-tabs [data-tab="cast"]').click();
ok(q("#prodCast").hidden === false && qa("#prodCast .cast").length === 5,
  "zakładka Postacie", qa("#prodCast .cast").length + " postaci");
ok(qa("#prodCast .chip").length >= 20, "postacie mają linki do miejsc", qa("#prodCast .chip").length + " chipów");
q('.prod-tabs [data-tab="frames"]').click();

/* drawer + przypisanie */
q('#prodGrid .shot[data-id="the-depot-at-dawn"]').click();
ok(q("#prodDrawer").hidden === false, "drawer kadru otwiera się");
ok(q("#drawerBody h2").textContent.includes("Świt na zajezdni"), "tytuł kadru w drawerze", q("#drawerBody h2").textContent);

const before = qa("#prodGrid .shot").length;
const free = w.WM.production.shots.find((x) => !x.place);
w.WM.production.assign(free.id, "pkin");
const overlay = JSON.parse(w.localStorage.getItem("warsaw-map.edits.v1"));
ok(overlay.shotLocations && overlay.shotLocations[free.id] === "pkin",
  "przypisanie zapisane w nakładce", free.id);
ok(w.WM.production.shots.find((x) => x.id === free.id).place.id === "pkin", "kadr ma miejsce w pamięci");
ok(q("#prodKpi").textContent.includes("59"), "KPI: z miejscem po przypisaniu", "59");
ok(qa("#prodGrid .shot").length === before, "przypisanie nie zmienia liczby kadrów", before);

w.WM.production.assign(free.id, null);
ok(JSON.parse(w.localStorage.getItem("warsaw-map.edits.v1")).shotLocations[free.id] === null,
  "usunięcie przypisania");

ok(errors.length === 0, "brak błędów konsoli", errors.slice(0, 2).join(" | "));

console.log(failed ? `\n✗ ${failed} asercji nie przeszło` : "\n✓ wszystkie asercje przeszły");
process.exit(failed ? 1 : 0);
