/**
 * Panel administracyjny WARSAW MAP (warsaw-map/admin.html) w jsdom.
 *
 * Sprawdza: listę miejsc, wyszukiwarkę i filtry, edycję pola, walidację
 * kontraktu (złe współrzędne blokują zapis), nakładkę w localStorage,
 * cofnięcie zmian, eksport i import JSON oraz to, że atlas faktycznie
 * czyta nakładkę przy starcie.
 *
 *     node tests/warsaw-map-admin.mjs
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

function makeDom(preset) {
  const dom = new JSDOM(read("admin.html"), {
    runScripts: "outside-only",
    url: "http://localhost/warsaw-map/admin.html",
    pretendToBeVisual: true,
  });
  const w = dom.window;
  if (preset) w.localStorage.setItem("warsaw-map.edits.v1", JSON.stringify(preset));
  w.fetch = (u) => {
    const raw = String(u);
    const p = raw.startsWith("../") ? path.join(ROOT, raw.replace(/^(\.\.\/|\.\/)/, "")) : path.join(APP, raw);
    if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) });
  };
  w.console.warn = () => {};
  const errors = [];
  w.console.error = (...a) => errors.push(a.join(" "));
  return { dom, w, errors };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const submit = (w, form) => form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));

console.log("\nWARSAW MAP — panel administracyjny");

/* ── 1. pusty magazyn ────────────────────────────────────────────────────── */
const { w, errors } = makeDom(null);
const d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => [...d.querySelectorAll(s)];

w.eval(read("js/store.js"));
w.eval(read("js/admin.js"));
await sleep(900);

ok(qa("#adminRows .row").length === w.WM.store.db.locations.length, "lista miejsc", qa("#adminRows .row").length + " wierszy");
ok(q("#cAll").textContent === String(w.WM.store.db.locations.length), "licznik: wszystkie", q("#cAll").textContent);
ok(q("#cFiction").textContent === "8", "licznik: fikcja", q("#cFiction").textContent);
ok(q("#cEdited").textContent === "0", "licznik: zmienione na starcie", q("#cEdited").textContent);
ok(q("#adminForm").hidden === true, "formularz ukryty przed wyborem miejsca");
ok(q("#adminStatus").textContent.includes("0 zmienionych"), "pasek stanu: brak nakładki");

/* ── 2. wyszukiwarka i filtr ─────────────────────────────────────────────── */
const input = q("#adminQ");
input.value = "zabkowska";
input.dispatchEvent(new w.Event("input", { bubbles: true }));
ok(qa("#adminRows .row").length >= 1 && qa("#adminRows .row").length < w.WM.store.db.locations.length,
  "wyszukiwarka zawęża listę", qa("#adminRows .row").length + " wierszy");
input.value = "";
input.dispatchEvent(new w.Event("input", { bubbles: true }));

q('#adminFilters [data-filter="fiction"]').click();
ok(qa("#adminRows .row").length === 8, "filtr: fikcja", qa("#adminRows .row").length + " wierszy");
q('#adminFilters [data-filter="all"]').click();

/* ── 3. edycja i zapis ───────────────────────────────────────────────────── */
q('#adminRows [data-id="pkin"]').click();
ok(q("#adminForm").hidden === false, "formularz widoczny po wyborze miejsca");
ok(q("#edTitle").textContent.includes("Pałac Kultury"), "tytuł edytora", q("#edTitle").textContent);
ok(q("#edState").textContent === "bez zmian", "stan: bez zmian", q("#edState").textContent);

q("#f-name_pl").value = "Pałac Kultury i Nauki (test)";
submit(w, q("#adminForm"));
ok(q("#edErrors").hidden === true, "poprawny formularz zapisuje się bez błędów");
const overlay = JSON.parse(w.localStorage.getItem("warsaw-map.edits.v1"));
ok(overlay.locations && overlay.locations.pkin && overlay.locations.pkin.name_pl === "Pałac Kultury i Nauki (test)",
  "nakładka zapisana w localStorage");
ok(w.WM.store.byId("pkin").name_pl === "Pałac Kultury i Nauki (test)", "store ma dane z nakładki");
ok(q("#cEdited").textContent === "1", "licznik: zmienione", q("#cEdited").textContent);
ok(q("#edState").textContent === "zmienione", "stan: zmienione", q("#edState").textContent);

/* ── 4. walidacja blokuje zapis ──────────────────────────────────────────── */
q("#f-lat").value = "10";
submit(w, q("#adminForm"));
ok(q("#edErrors").hidden === false, "błąd walidacji jest widoczny");
ok(q("#edErrors").textContent.includes("współrzędne"), "komunikat o współrzędnych", q("#edErrors").textContent.slice(0, 60));
ok(JSON.parse(w.localStorage.getItem("warsaw-map.edits.v1")).locations.pkin.lat !== 10, "złe współrzędne nie trafiły do nakładki");
q("#f-lat").value = "52.2319";

/* ── 5. cofnięcie ────────────────────────────────────────────────────────── */
w.WM.admin.revert("pkin");
ok(!JSON.parse(w.localStorage.getItem("warsaw-map.edits.v1")).locations.pkin, "cofnięcie usuwa wpis z nakładki");
ok(w.WM.store.byId("pkin").name_pl === "Pałac Kultury i Nauki", "cofnięcie przywraca oryginał", w.WM.store.byId("pkin").name_pl);

/* ── 6. eksport / import ─────────────────────────────────────────────────── */
const exported = w.WM.admin.exportData();
ok(exported.locations && typeof exported.locations === "object" && Array.isArray(exported.order), "eksport ma locations i order");
const n = w.WM.admin.importData({ locations: { pkin: { summary_pl: "Import z pliku JSON." } } });
ok(n === 1 && w.WM.store.byId("pkin").summary_pl === "Import z pliku JSON.", "import nakłada zmiany", w.WM.store.byId("pkin").summary_pl);
let rejected = null;
try { w.WM.admin.importData({ locations: { pkin: { lat: 0 } } }); } catch (e) { rejected = e.message; }
ok(rejected && rejected.includes("odrzucony"), "import odrzuca niepoprawne dane", rejected);

ok(errors.length === 0, "brak błędów konsoli", errors.slice(0, 2).join(" | "));

/* ── 7. atlas czyta nakładkę przy starcie ────────────────────────────────── */
const { w: w2 } = makeDom({
  locations: { pkin: { name_pl: "Nakładka testowa" } },
  order: ["pkin"],
});
w2.eval(read("js/store.js"));
const db2 = await w2.WM.store.init();
ok(db2.locations.find((l) => l.id === "pkin").name_pl === "Nakładka testowa", "init stosuje nakładkę z localStorage");
ok(db2.locations[0].id === "pkin", "init stosuje kolejność z nakładki", db2.locations[0].id);

console.log(failed ? `\n✗ ${failed} asercji nie przeszło` : "\n✓ wszystkie asercje przeszły");
process.exit(failed ? 1 : 0);
