/**
 * Świat gry i księga (warsaw-map/world.html) w jsdom.
 *
 * Sprawdza: 5 misji, 6 miejsc powiązanych z atlasem, 6 postaci
 * (zatwierdzone portrety), 42 rozkładówki z book/js/chapters.js i linki
 * do atlasu / gry / książki.
 *
 *     node tests/warsaw-map-world.mjs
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

const dom = new JSDOM(read("world.html"), {
  runScripts: "outside-only",
  url: "http://localhost/warsaw-map/world.html",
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

// rozkładówki księgi są globalne (book/js/chapters.js ustawia window.BOOK_SPREADS)
w.eval(fs.readFileSync(path.join(ROOT, "book/js/chapters.js"), "utf8"));
w.eval(read("js/store.js"));
w.eval(read("js/world.js"));
await new Promise((r) => setTimeout(r, 1100));

const d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => [...d.querySelectorAll(s)];

console.log("\nWARSAW MAP — świat gry i księga");

ok(qa("#missionList .mission").length === 5, "5 misji gry", qa("#missionList .mission").length);
ok(q("#missionList .mission h3").textContent.length > 3, "tytuły misji", q("#missionList .mission h3").textContent);
ok(qa("#placeList .place").length === 6, "6 miejsc w atlasie", qa("#placeList .place").length);
ok(qa('#placeList a[href^="index.html?place="]').length === 6,
  "każde miejsce linkuje do atlasu", qa('#placeList a[href^="index.html?place="]').length);
ok(qa("#placeList .badge").length >= 6, "miejsca mają oznaczenie precyzji", qa("#placeList .badge").length);
ok(qa("#castList .cast").length === 6, "6 postaci", qa("#castList .cast").length);
ok(qa('#castList img[src*="v03-arcane-painted"]').length === 5,
  "5 głównych postaci ma zatwierdzone portrety v03", qa('#castList img[src*="v03-arcane-painted"]').length);
ok(qa("#bookStrip .book-card").length === 42, "42 rozkładówki księgi", qa("#bookStrip .book-card").length);
ok(qa('#bookStrip a[href*="../book/index.html#s="]').length === 42,
  "każda rozkładówka linkuje do książki", qa('#bookStrip a[href*="../book/index.html#s="]').length);
ok(q("#worldKpi").textContent.includes("42"), "KPI: rozkładówki", q("#worldKpi").textContent);
ok(!!q('a[href="../cinematic/"]') && !!q('a[href="../book/"]'), "linki do gry i książki");
ok(w.WM.world.data && w.WM.world.data.places.every((p) => w.WM.store.byId(p.map.id)),
  "wszystkie miejsca gry istnieją w atlasie", w.WM.world.data.places.map((p) => p.map.id).join(", "));
ok(errors.length === 0, "brak błędów konsoli", errors.slice(0, 2).join(" | "));

console.log(failed ? `\n✗ ${failed} asercji nie przeszło` : "\n✓ wszystkie asercje przeszły");
process.exit(failed ? 1 : 0);
