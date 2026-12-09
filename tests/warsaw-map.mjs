/**
 * Test aplikacji WARSAW MAP (warsaw-map/index.html) w jsdom.
 *
 * jsdom nie ma silnika layoutu, więc Leaflet jest zaślepiony — test sprawdza
 * dane, renderowanie paneli, filtry, wyszukiwarkę, przełączniki układów
 * i motywów, kartę miejsca oraz CINEMATIC TOUR. Renderowania kafelków mapy
 * nie sprawdza (to robi przeglądarka).
 *
 *     node tests/warsaw-map.mjs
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

/* ── zaślepka Leaflet ─────────────────────────────────────────────────── */
function group() {
  return {
    addTo(target) { if (target && target.layers) target.layers.add(this); return this; },
    clearLayers() { return this; },
    eachLayer() { return this; },
    setStyle() { return this; },
  };
}
function marker() {
  const m = { on() { return m; }, bindPopup() { return m; }, addTo() { return m; }, getElement() { return null; } };
  return m;
}
const fakeMaps = [];
function fakeMap() {
  const events = {};
  const map = {
    _zoom: 12,
    layers: new Set(),
    closePopup() { return map; },
    on() { return map; },
    getZoom() { return map._zoom; },
    setView(la, z) { map._zoom = z || map._zoom; return map; },
    flyTo(ll, z, opts) { map.lastFlight = { ll, z, opts }; return map; },
    stop() { map.stopped = (map.stopped || 0) + 1; return map; },
    getMaxZoom() { return 19; },
    once(name, fn) { events[name] = fn; return map; },
    off(name, fn) { if (events[name] === fn) delete events[name]; return map; },
    finish(name) { const fn = events[name]; delete events[name]; if (fn) fn(); },
    fitBounds() { return map; },
    invalidateSize() { return map; },
    latLngToContainerPoint(ll) { return { x: (ll[1] - 20.9) * 4000, y: (52.4 - ll[0]) * 4000 }; },
    removeLayer(layer) { map.layers.delete(layer); return map; },
    createPane() { return { style: {}, appendChild() {} }; },
    remove() {},
  };
  fakeMaps.push(map);
  return map;
}
let lastTiles;
const L = {
  map: fakeMap,
  layerGroup: group,
  tileLayer: (url, opts) => { lastTiles = { url, opts }; return { on() { return this; }, addTo() { return this; } }; },
  marker,
  divIcon: (o) => o,
  geoJSON: () => group(),
  polyline: group,
  latLngBounds: (a) => ({ a }),
  control: { zoom: () => ({ addTo() { return this; } }), scale: () => ({ addTo() { return this; } }) },
};

/* ── DOM + fetch z dysku ──────────────────────────────────────────────── */
const dom = new JSDOM(read("index.html"), {
  runScripts: "outside-only",
  url: "http://localhost/warsaw-map/index.html",
  pretendToBeVisual: true,
});
const w = dom.window;
w.L = L;
w.fetch = (u) => {
  const raw = String(u);
  const up = raw.startsWith("../");
  const rel = raw.replace(/^\.\.\//, "").replace(/^\.\//, "");
  const p = up ? path.join(ROOT, rel) : path.join(APP, rel);
  if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) });
};
const errors = [];
w.console.error = (...a) => errors.push(a.join(" "));
w.console.warn = () => {};

w.eval(read("js/store.js"));
w.eval(read("js/map.js"));
w.eval(read("js/map-export.js"));
w.eval(read("js/app.js"));
await new Promise((r) => setTimeout(r, 1100));

const d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => [...d.querySelectorAll(s)];

console.log("\nWARSAW MAP — app");
ok(qa("#resultsBody .result-row").length === w.WM.store.db.locations.length, "lista miejsc", qa("#resultsBody .result-row").length + " wierszy");
ok(qa("#legend li").length === 12, "legenda kategorii", qa("#legend li").length);
ok(qa("#stripTrack a").length > 0, "pasek kadrów", qa("#stripTrack a").length);
ok(qa(".route-card").length === w.WM.store.db.routes.length, "karty tras", qa(".route-card").length);
/* podkład mapy: satelita (bez klucza) / wektor / noc */
ok(qa("#baseSwitch [data-base]").length === 14, "przełącznik podkładu ma 14 trybów", qa("#baseSwitch [data-base]").length);
ok(q('#baseSwitch [data-base="satellite"]').getAttribute("aria-pressed") === "true", "domyślny podkład: satelita (bez klucza)");
ok(q("#map").classList.contains("base-satellite"), "mapa startuje z klasą base-satellite");
q('#baseSwitch [data-base="vector"]').click();
ok(q('#baseSwitch [data-base="vector"]').getAttribute("aria-pressed") === "true", "przełączanie na podkład wektorowy");
ok(q('#baseSwitch [data-base="satellite"]').getAttribute("aria-pressed") === "false", "poprzedni tryb jest wyłączony");
ok(q("#map").classList.contains("base-vector") && q("#map").classList.contains("is-offline"), "mapa w trybie wektorowym (offline)");
q('#baseSwitch [data-base="night"]').click();
ok(q("#map").classList.contains("base-night"), "przełączanie na podkład nocny");
const styles = read("css/app.css");
ok(styles.includes('#map.base-night .leaflet-tile-pane, html[data-grade="on"] #map.base-night .leaflet-tile-pane,\n#map.base-arcane .leaflet-tile-pane'), "noc i Arcane mają wspólny filtr kafelków również przy kolorze kinowym");
ok(styles.includes('#map.base-night .wm-grade, #map.base-arcane .wm-grade'), "noc i Arcane mają wspólną poświatę");
for (const id of ["relief", "arcane", "oil", "oil-cartoon", "retro", "relief-arcane", "relief-oil", "relief-noir", "relief-copper", "relief-ocean", "relief-pastel"]) {
  q(`#baseSwitch [data-base="${id}"]`).click();
  ok(q("#map").classList.contains(`base-${id}`), `wybór stylu ${id}`);
  ok(q(`#baseSwitch [data-base="${id}"]`).getAttribute("aria-pressed") === "true", `${id} jest aktywny`);
  ok(w.localStorage.getItem("wm.base") === id, `${id} zapisany w przeglądarce`);
  if (id === "oil-cartoon") {
    ok(lastTiles.url.includes("/World_Imagery/") && lastTiles.opts.attribution.includes("Esri"), "Oil Toon korzysta ze zdjęć Oil z atrybucją");
    ok(styles.includes('#map.base-oil-cartoon .leaflet-tile-pane'), "Oil Toon ma osobny filtr kafelków");
  }
  if (id.startsWith("relief-")) {
    ok(lastTiles.url.includes("/World_Topo_Map/") && lastTiles.opts.attribution.includes("Esri"), `${id} używa podkładu Relief i atrybucji Esri`);
    ok(styles.includes(`#map.base-${id} .leaflet-tile-pane`), `${id} ma własny filtr`);
  }
}
q('#baseSwitch [data-base="satellite"]').click();
ok(q("#map").classList.contains("base-satellite") && !q("#map").classList.contains("base-relief-pastel"), "powrót na satelitę usuwa poprzedni styl");

/* Nakładki można ukryć bez usuwania zawartości ani podkładu. */
const overlayCount = fakeMaps[0].layers.size;
const beforeBase = w.localStorage.getItem("wm.base");
q("#overlayToggle").click();
ok(q("#overlayToggle").getAttribute("aria-pressed") === "false", "wyłączanie oznaczeń");
ok(fakeMaps[0].layers.size === overlayCount - 4, "cztery grupy nakładek usunięte z mapy");
ok(w.localStorage.getItem("wm.overlays") === "off" && w.localStorage.getItem("wm.base") === beforeBase, "preferencja zapisana bez zmiany podkładu");
q('#baseSwitch [data-base="relief"]').click();
ok(fakeMaps[0].layers.size === overlayCount - 4, "zmiana podkładu nie przywraca oznaczeń");
q("#overlayToggle").click();
ok(q("#overlayToggle").getAttribute("aria-pressed") === "true" && fakeMaps[0].layers.size === overlayCount, "przywracanie nakładek");
ok(w.localStorage.getItem("wm.overlays") === "on", "przywrócenie zapamiętane");
q('#baseSwitch [data-base="satellite"]').click();

/* Powolny zjazd jest dostępny na żądanie i daje się przerwać. */
w.WM.ui.openLocation("pkin", { focus: false });
q('[data-act="descent"]').click();
ok(fakeMaps[0].lastFlight.z === 19 && fakeMaps[0].lastFlight.opts.duration === 16, "zjazd do miejsca trwa 16 sekund i osiąga dostępny zoom");
ok(!q("#descentStop").hidden, "przycisk zatrzymania widoczny w trakcie zjazdu");
q("#descentStop").click();
ok(q("#descentStop").hidden, "zatrzymanie ukrywa przycisk");
w.WM.ui.openLocation("pkin", { focus: false }); q('[data-act="descent"]').click();
fakeMaps[0].finish("moveend");
ok(q("#descentStop").hidden, "koniec zjazdu ukrywa przycisk");
w.matchMedia = () => ({ matches: true });
w.WM.ui.openLocation("pkin", { focus: false }); q('[data-act="descent"]').click();
ok(q("#descentStop").hidden && fakeMaps[0]._zoom === 19, "ograniczenie ruchu pomija animację");
delete w.matchMedia;

/* kolor kinowy podkładu */
ok(!!q("#shotBtn"), "przycisk zrzutu samej mapy istnieje");
ok(q("#shotBtn") && /map/i.test(q("#shotBtn").getAttribute("aria-label") || ""),
  "przycisk zrzutu mówi, co robi", q("#shotBtn") && q("#shotBtn").getAttribute("aria-label"));
ok(!!w.WM.MapExporter, "moduł eksportu mapy jest dostępny");
ok(!!(w.WM.MapExporter && w.WM.MapView), "eksport współpracuje z MapView");
ok(!!q(".map-tools #shotBtn"), "przycisk siedzi w narzędziach mapy, nie w menu");

// Eksport nie może wywieźć UI: render bierze tylko podkład, wektory i pinezki.
(() => {
  const proto = w.WM.MapExporter && w.WM.MapExporter.prototype;
  const src = proto && proto.render ? proto.render.toString() : "";
  ok(/tiles\(\)/.test(src), "render rysuje podkład z kafelków");
  ok(/districtLayer|_drawVector/.test(src), "render rysuje granice dzielnic");
  ok(/_drawPins/.test(src), "render rysuje pinezki miejsc");
  ok(!/topbar|rail|results|detail/.test(src), "render nie sięga po elementy UI");
})();

// W środowisku bez canvasu błąd musi być czytelny, nie TypeError.
(async () => {
  try {
    const exporter = new w.WM.MapExporter({ map: { getSize: () => ({ x: 400, y: 300 }), getZoom: () => 12, project: () => ({ subtract: () => ({ x: 0, y: 0 }) }), getCenter: () => ({ lat: 52.23, lng: 21.01 }) }, tiles: null });
    await exporter.render();
    ok(false, "render bez canvasu zgłasza błąd");
  } catch (err) {
    ok(/canvas/i.test(err.message), "render bez canvasu daje czytelny komunikat", err.message);
  }
})();

ok(!!q("#gradeBtn"), "przycisk koloru kinowego istnieje");
if (q("#gradeBtn")) {
  q("#gradeBtn").click();
  ok(q("html").dataset.grade === "off", "wyłączanie koloru kinowego");
  q("#gradeBtn").click();
  ok(q("html").dataset.grade === "on", "włączanie koloru kinowego");
}

/* Fikcja jest niezależnym filtrem listy i mapy. */
q("#fictionBtn").click();
ok(qa("#resultsBody .result-row").length === w.WM.store.db.locations.filter(l => l.precision !== "fiction").length, "ukrywanie fikcji");
ok(q("#fictionBtn").getAttribute("aria-pressed") === "false", "stan przycisku fikcji");
q("#fictionBtn").click();
ok(qa("#resultsBody .result-row").length === w.WM.store.db.locations.length, "przywracanie fikcji");

/* Filtry dokładności i obrazów są wspólne dla listy i mapy. */
const precision = q("#precisionSel"), image = q("#imageSel");
precision.value = "approx"; precision.dispatchEvent(new w.Event("change", { bubbles: true }));
let expected = w.WM.store.db.locations.filter(l => l.precision === "approx");
ok(qa("#resultsBody .result-row").length === expected.length, "filtr lokalizacji przybliżonych");
image.value = "without"; image.dispatchEvent(new w.Event("change", { bubbles: true }));
expected = expected.filter(l => !l.image);
ok(qa("#resultsBody .result-row").length === expected.length, "połączone filtry precyzji i braku obrazu");
q('#layoutSwitch [data-layout="portfolio"]').click();
ok(q("#precisionSel").value === "approx" && q("#imageSel").value === "without", "filtry zachowane po zmianie układu");
q('#layoutSwitch [data-layout="map-full"]').click();
q("#fictionBtn").click();
q("#precisionSel").value = "fiction"; q("#precisionSel").dispatchEvent(new w.Event("change", { bubbles: true }));
ok(qa("#resultsBody .result-row").length === 0, "niezgodne filtry dają pusty wynik");
q("#filtersReset").click();
ok(qa("#resultsBody .result-row").length === w.WM.store.db.locations.length && q("#fictionBtn").getAttribute("aria-pressed") === "true" && q("#precisionSel").value === "" && q("#imageSel").value === "", "reset przywraca wszystkie filtry");

/* wyszukiwarka */
const input = q("#q");
input.value = "zabkowska";
input.dispatchEvent(new w.Event("input", { bubbles: true }));
await new Promise((r) => setTimeout(r, 150));
ok(qa("#searchResults .sr-item").length >= 2, "wyszukiwarka", qa("#searchResults .sr-item").length + " trafień");
input.value = "";
input.dispatchEvent(new w.Event("input", { bubbles: true }));

/* zwijanie listy */
const toggle = q("#resultsToggle");
ok(!!toggle, "przycisk zwijania listy istnieje");
if (toggle) {
  toggle.click();
  ok(q("#results").classList.contains("is-collapsed"), "lista zwija się");
  ok(toggle.getAttribute("aria-expanded") === "false", "aria-expanded po zwinięciu");
  ok(!q("#resultsOpen").hidden, "przycisk ponownego otwarcia widoczny");
  q("#resultsOpen").click();
  ok(!q("#results").classList.contains("is-collapsed"), "lista rozwija się z powrotem");
}

/* selektor trasy */
const sel = q("#routeSel");
ok(!!sel && sel.options.length === w.WM.store.db.routes.length + 1, "selektor trasy", sel ? sel.options.length + " opcji" : "brak");
if (sel) {
  sel.value = "praga-i-wisla";
  sel.dispatchEvent(new w.Event("change", { bubbles: true }));
  ok(sel.value === "praga-i-wisla", "wybór trasy 2 działa");
  sel.value = "";
  sel.dispatchEvent(new w.Event("change", { bubbles: true }));
}

/* Eksport GPX opisuje punkty, a nie wyznaczoną drogę. */
const route = w.WM.store.db.routes.find(r => r.id === "sladami-mapy");
const gpx = w.WM.ui.routeGPX(route);
const xml = new w.DOMParser().parseFromString(gpx, "application/xml");
ok(!xml.querySelector("parsererror"), "poprawny XML GPX");
ok(xml.getElementsByTagName("rtept").length === route.stops.length, "GPX zawiera wszystkie punkty");
ok(gpx.includes("Fikcja") && gpx.includes("nie nawigacja"), "GPX oznacza fikcję i ograniczenia");
ok(q("#gpxBtn").disabled, "GPX nieaktywny bez wybranej trasy");
sel.value = route.id; sel.dispatchEvent(new w.Event("change", { bubbles: true }));
ok(!q("#gpxBtn").disabled, "GPX aktywny po wybraniu trasy");
sel.value = ""; sel.dispatchEvent(new w.Event("change", { bubbles: true }));

/* Trasy tematyczne i wprowadzenie do wybranej trasy. */
for (const id of ["nad-wisla", "praga-swiat-bohaterow"]) {
  const r = w.WM.store.db.routes.find(x => x.id === id);
  ok(!!r && r.stops.every(s => w.WM.store.byId(s.locationId)) && r.stops.every(s => s.camera && s.note_pl), "kompletna trasa: " + id);
}
sel.value = "praga-swiat-bohaterow"; sel.dispatchEvent(new w.Event("change", { bubbles: true }));
ok(!q("#routeInfo").hidden && q("#routeInfoTheme").textContent.includes("Fikcyjne"), "opis ostrzega o fikcyjnych przystankach");
const themed = w.WM.store.db.routes.find(r => r.id === "praga-swiat-bohaterow");
ok(qa("#routeInfoStops li").length === themed.stops.length && q("#routeInfoStops").textContent.includes("fikcja"), "uporządkowana lista przystanków i oznaczenie fikcji");
q('#routeInfoStops [data-route-location="koneser"]').click();
ok(q("#detail h2").textContent.includes("Koneser") && q(".place-route-nav").textContent.includes("2 / 5"), "karta wybranego przystanku i jego pozycja");
q('.place-route-nav [data-route-stop="warsztat-kuby"]').click();
ok(q("#detail h2").textContent.includes("Warsztat Kuby") && q(".place-route-nav").textContent.includes("3 / 5"), "przejście do następnego przystanku");
q('.place-route-nav [data-route-stop="koneser"]').click();
ok(q("#detail h2").textContent.includes("Koneser"), "przejście do poprzedniego przystanku");

q("#tourBtn").click();
ok(q("#tourRoute").textContent.includes("świat bohaterów"), "tour uruchamia wybraną nową trasę");
q("#tourClose").click(); q("#routeInfoClose").click();
ok(q("#routeInfo").hidden && sel.value === "praga-swiat-bohaterow", "ukrycie opisu nie usuwa wyboru");
ok(!q("#routeInfoOpen").hidden, "można ponownie otworzyć listę przystanków");
q("#routeInfoOpen").click();
ok(!q("#routeInfo").hidden && q("#routeInfoOpen").hidden, "ponowne otwarcie listy");
sel.value = ""; sel.dispatchEvent(new w.Event("change", { bubbles: true }));

/* karta miejsca + pasek multimediów */
const row = q("#resultsBody .result-row");
row.click();
await new Promise((r) => setTimeout(r, 250));
ok(q("#detail").classList.contains("is-open"), "karta miejsca otwarta");
ok(qa("#detail .facts div").length === 4, "fakty w karcie", qa("#detail .facts div").length);
ok(qa("#detail h3").length >= 4, "sekcje karty", qa("#detail h3").length);
ok(qa("#detail .card-strip-row a").length > 0, "pasek multimediów w karcie",
  qa("#detail .card-strip-row a").length + " miniature");


ok(q(".flow-prompt textarea").value.includes("Pałac Kultury"), "prompt Flow zawiera miejsce");
ok(q(".flow-prompt textarea").value.includes("Camera direction"), "prompt zawiera kierunek kamery");
q('[data-act="copy-prompt"]').click();
await new Promise((r) => setTimeout(r, 10));
ok(d.activeElement === q(".flow-prompt textarea"), "fallback ręcznego kopiowania");

q('[data-act="share"]').click();
await new Promise((r) => setTimeout(r, 10));
ok(q(".share-url") && q(".share-url").value.endsWith("?place=pkin"), "link do miejsca i ręczne kopiowanie");
ok(d.activeElement === q(".share-url"), "link zaznaczony po braku schowka");

/* Własna trasa — dodawanie, kolejność, usuwanie i zapis lokalny. */
q('[data-act="add-route"]').click();
q('[data-act="add-route"]').click();
ok(w.WM.ui.state.customRoute.length === 1, "bez powtórnych przystanków");
w.WM.ui.openLocation("zajezdnia", { focus: false });
q('[data-act="add-route"]').click();
q("#customRouteOpen").click();
ok(!q("#customRoute").hidden && qa("#customRouteStops li").length === 2, "konstruktor ma dwa przystanki");
ok(q("#customRouteStops").textContent.includes("fikcja"), "fikcja oznaczona w konstruktorze");
ok(!q("#customRouteGPX").disabled, "własną trasę można wyeksportować");
q('#customRouteStops [data-move="down"]').click();
ok(w.WM.ui.state.customRoute[0] === "zajezdnia", "zmiana kolejności");
ok(JSON.parse(w.localStorage.getItem("warsaw-map.custom-route.v1"))[0] === "zajezdnia", "trasa zapisana w przeglądarce");
q('#customRouteStops [data-move="remove"]').click();
ok(w.WM.ui.state.customRoute.length === 1 && q("#customRouteGPX").disabled, "usunięcie i blokada GPX dla jednego punktu");
q("#customRouteClear").click();
ok(w.WM.ui.state.customRoute.length === 0, "czyszczenie trasy");
w.WM.ui.openLocation("pkin", { focus: false }); q('[data-act="add-route"]').click();
w.WM.ui.openLocation("zajezdnia", { focus: false }); q('[data-act="add-route"]').click();
q("#customRouteShare").click();
await new Promise((r) => setTimeout(r, 10));
const sharedURL = q("#customRouteShareURL").value;
ok(new URL(sharedURL).searchParams.get("route") === "pkin,zajezdnia", "link zawiera kolejność punktów");
ok(!q("#customRouteShareBox").hidden && d.activeElement === q("#customRouteShareURL"), "ręczne kopiowanie linku trasy");
ok(!w.WM.ui.parseSharedRoute("pkin,nieznane") && !w.WM.ui.parseSharedRoute("pkin,pkin") && !w.WM.ui.parseSharedRoute("x".repeat(1801)), "niepoprawne linki są odrzucane");
w.history.replaceState({}, "", "?route=zajezdnia%2Cpkin");
w.WM.ui.previewSharedRoute();
ok(!q("#sharedRoutePreview").hidden && w.WM.ui.state.customRoute[0] === "pkin", "podgląd nie nadpisuje trasy");
q("#sharedRouteDismiss").click();
ok(w.WM.ui.state.customRoute[0] === "pkin" && !new URL(w.location.href).searchParams.has("route"), "odrzucenie nie zmienia trasy");
w.history.replaceState({}, "", "?route=zajezdnia%2Cpkin"); w.WM.ui.previewSharedRoute();
q("#sharedRouteAccept").click();
ok(w.WM.ui.state.customRoute.join(",") === "zajezdnia,pkin" && JSON.parse(w.localStorage.getItem("warsaw-map.custom-route.v1"))[0] === "zajezdnia", "import po potwierdzeniu zapisuje kolejność");
w.history.replaceState({}, "", "?route=pkin%2Cnieznane"); w.WM.ui.previewSharedRoute();
ok(q("#sharedRouteAccept").disabled && w.WM.ui.state.customRoute[0] === "zajezdnia", "błędny link nie nadpisuje trasy");
q("#sharedRouteDismiss").click();
/* Biblioteka przechowuje kopie bez nadpisywania szkicu bez potwierdzenia. */
const libraryName = q("#routeLibraryName"), libraryForm = q("#routeLibraryForm");
libraryName.value = "Spacer & <Wisła>";
libraryForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
let library = JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"));
ok(library.length === 1 && library[0].stops.join(",") === "zajezdnia,pkin", "zapisano kopię w bibliotece");
ok(!q("#routeLibraryList b wisla") && q("#routeLibraryList b").textContent === "Spacer & <Wisła>", "nazwa jest wyświetlana jako tekst");
libraryName.value = "spacer & <wisła>"; libraryForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1")).length === 1, "duplikat nazwy nie nadpisuje zapisu");
q("#customRouteClear").click();
w.confirm = () => false; q('[data-library-action="load"]').click();
ok(w.WM.ui.state.customRoute.length === 0, "anulowanie wczytania nie zmienia szkicu");
w.confirm = () => true; q('[data-library-action="load"]').click();
ok(w.WM.ui.state.customRoute.join(",") === "zajezdnia,pkin", "wczytanie przywraca kolejność");
q('#customRouteStops [data-move="remove"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].stops.length === 2, "edycja szkicu nie zmienia zapisanej kopii");
w.prompt = () => "Nowa nazwa"; q('[data-library-action="rename"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].name === "Nowa nazwa", "zmiana nazwy kopii");
w.prompt = () => "  "; q('[data-library-action="rename"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].name === "Nowa nazwa", "pusta nazwa odrzucona");
w.prompt = () => null; q('[data-library-action="rename"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].name === "Nowa nazwa", "anulowana zmiana nazwy");
w.confirm = () => false; q('[data-library-action="update"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].stops.length === 2, "anulowana aktualizacja zachowuje kopię");
w.confirm = () => true; q('[data-library-action="update"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1"))[0].stops.join(",") === w.WM.ui.state.customRoute.join(","), "aktualizacja zapisuje bieżącą kolejność");
w.confirm = () => false; q('[data-library-action="delete"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1")).length === 1, "anulowanie usunięcia zachowuje kopię");
w.confirm = () => true; q('[data-library-action="delete"]').click();
ok(JSON.parse(w.localStorage.getItem("warsaw-map.route-library.v1")).length === 0, "usunięcie wymaga potwierdzenia");
w.localStorage.setItem("warsaw-map.route-library.v1", JSON.stringify([{name:"Zaginione miejsce",stops:["brak"]}]));
libraryName.value = "Druga"; libraryForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
ok(q('[data-library-action="load"]').disabled, "brakujące miejsca blokują wczytanie");
w.localStorage.setItem("warsaw-map.route-library.v1", "{bad");
libraryName.value = "Trzecia"; libraryForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
ok(w.localStorage.getItem("warsaw-map.route-library.v1") === "{bad", "uszkodzona biblioteka nie jest nadpisywana");
w.localStorage.removeItem("warsaw-map.route-library.v1");
q("#customRouteClear").click();
q("#customRouteClose").click();
ok(q("#customRoute").hidden && d.activeElement === q("#customRouteOpen"), "zamknięcie przywraca fokus");

/* Cinematic Tour na kopii własnej trasy. */
q("#customRouteOpen").click();
ok(q("#customRouteTour").disabled, "tour własny wymaga dwóch miejsc");
w.WM.ui.openLocation("pkin", { focus: false }); q('[data-act="add-route"]').click();
ok(q("#customRouteTour").disabled, "tour niedostępny z jednym przystankiem");
w.WM.ui.openLocation("zajezdnia", { focus: false }); q('[data-act="add-route"]').click();
ok(!q("#customRouteTour").disabled, "tour dostępny od dwóch miejsc");
q("#customRouteTour").click();
ok(q("#tour").classList.contains("is-open") && q("#customRoute").hidden, "własny tour otwiera się z panelu");
ok(q("#tourRoute").textContent === "Moja trasa" && q("#tourTitle").textContent === "Pałac Kultury i Nauki", "tour zaczyna od pierwszego miejsca");
ok(q("#tourNote").textContent === w.WM.store.byId("pkin").summary_pl, "opis własnego przystanku");
q("#tourPlay").click();
ok(!w.WM.ui.state.tour.playing && q("#tourPlay").textContent === "Graj", "pauza prezentacji");
w.WM.ui.state.customRoute.reverse();
q("#tourNext").click();
ok(q("#tourTitle").textContent.includes("Zajezdnia") && q("#tourPrecision").textContent.includes("fikcyjne"), "kolejność prezentacji jest kopią i oznacza fikcję");
q("#tourPrev").click();
ok(q("#tourTitle").textContent === "Pałac Kultury i Nauki", "poprzedni przystanek");
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
ok(!q("#tour").classList.contains("is-open") && !q("#customRoute").hidden && d.activeElement === q("#customRouteTour"), "Escape zamyka tour i wraca do konstruktora");
ok(!w.WM.ui.state.tour.playing, "timer zatrzymany po zamknięciu");
q("#customRouteClear").click(); q("#customRouteClose").click();

/* Przystanki własnej trasy na mapie i w kartach. */
q("#customRouteOpen").click();
w.WM.ui.openLocation("pkin", { focus: false }); q('[data-act="add-route"]').click();
w.WM.ui.openLocation("zajezdnia", { focus: false }); q('[data-act="add-route"]').click();
q("#customRouteMap").click();
ok(!q("#routeInfo").hidden && q("#routeInfoTitle").textContent === "Moja trasa" && qa("#routeInfoStops li").length === 2, "własna trasa ma panel przystanków");
q('#routeInfoStops [data-route-location="pkin"]').click();
ok(q(".place-route-nav").textContent.includes("1 / 2"), "nawigacja na karcie dla własnej trasy");
q('.place-route-nav [data-route-stop="zajezdnia"]').click();
ok(q("#detail h2").textContent.includes("Zajezdnia") && q(".place-route-nav").textContent.includes("2 / 2"), "kolejny własny przystanek");
q("#routeInfoClose").click(); q("#routeInfoOpen").click();
ok(!q("#routeInfo").hidden, "ponowne otwarcie panelu własnej trasy");
q("#tourBtn").click();
ok(q("#tourRoute").textContent === "Moja trasa", "przycisk tour odtwarza wyświetlaną własną trasę"); q("#tourClose").click();
q("#customRouteOpen").click(); q('#customRouteStops [data-move="down"]').click();
ok(q("#routeInfoStops li:first-child").textContent.includes("Zajezdnia"), "lista przystanków aktualizuje kolejność");
q("#customRouteClear").click();
ok(q("#routeInfo").hidden && q("#routeInfoOpen").hidden && !w.WM.ui.state.customRouteShown, "wyczyszczenie własnej trasy usuwa jej panel");
q("#customRouteClose").click();

/* Gotowe trasy w karcie miejsca. */
w.WM.ui.openLocation("zabkowska", { focus: false });
const expectedRoutes = w.WM.store.db.routes.filter(r => r.stops.some(stop => stop.locationId === "zabkowska"));
ok(qa(".place-route").length === expectedRoutes.length && expectedRoutes.length >= 2, "lista tras zawierających miejsce");
ok(q(".place-routes").textContent.includes("zawiera fikcję"), "oznaczenie tras z fikcją");
q('[data-place-route-map="praga-swiat-bohaterow"]').click();
ok(q("#routeSel").value === "praga-swiat-bohaterow" && !q("#routeInfo").hidden && !q("#detail").classList.contains("is-open"), "wybór trasy z karty synchronizuje mapę i opis");
w.WM.ui.openLocation("zabkowska", { focus: false });
q('[data-place-route-tour="praga-swiat-bohaterow"]').click();
ok(q("#tour").classList.contains("is-open") && q("#tourRoute").textContent.includes("świat bohaterów"), "tour trasy z karty miejsca");
q("#tourClose").click();
w.WM.ui.openLocation("filtry-lindleya", { focus: false });
ok(q(".place-routes").textContent.includes("nie występuje w gotowych trasach"), "komunikat dla miejsca bez trasy");
q("#routeSel").value = ""; q("#routeSel").dispatchEvent(new w.Event("change", { bubbles: true }));

/* Audyt nowych miejsc: źródła i orientacyjna dokładność. */
const auditedIds = ["las-bielanski", "brodno-park", "akademia-sztuki-wojennej", "stacja-falenica", "park-czechowicki", "fort-bema", "most-sklodowskiej-curie", "filtry-lindleya", "wesola-stacja"];
ok(auditedIds.every(id => w.WM.store.byId(id).precision === "approx" && w.WM.store.byId(id).sources.every(s => s.startsWith("https://"))), "9 sprawdzonych miejsc ma linki i orientacyjną precyzję");
ok(Math.abs(w.WM.store.byId("stacja-falenica").lat - 52.1620569) < 0.000001, "współrzędne Falenicy według PKP PLK");
w.WM.ui.openLocation("stacja-falenica", { focus: false });
ok(qa("#detail a[target='_blank'][rel='noopener noreferrer']").length >= 2, "źródła miejsc jako bezpieczne linki");
const place = w.WM.store.byId("stacja-falenica"), oldSources = place.sources;
place.sources = ['javascript:alert(1)', '<script>bad</script>'];
w.WM.ui.openLocation("stacja-falenica", { focus: false });
ok(!q('#detail a[href^="javascript:"]') && !q('#detail script'), "niebezpieczne źródła nie są wykonywane");
place.sources = oldSources;

/* stała strona miejsca: link w karcie i "↗" w wierszu idą na ten sam adres */
/* otwórz to samo miejsce, które reprezentuje wiersz — karta mogła wcześniej
   przejść na inne miejsce (testy trasy, audytu i Flow otwierają własne) */
row.click();
await new Promise((r) => setTimeout(r, 200));
const pageHref = row.querySelector(".row-page")?.getAttribute("href") || "";
ok(/^miejsce\/[^/]+\/$/.test(pageHref), "wiersz wyników linkuje do strony miejsca", pageHref || "brak linku");
const cardPage = q('#detail .detail-actions a[href^="miejsce/"]');
ok(cardPage !== null, "karta miejsca ma przycisk \"Strona miejsca\"",
  cardPage ? cardPage.getAttribute("href") : "brak linku");
ok(pageHref === (cardPage && cardPage.getAttribute("href")),
  "karta i wiersz wskazują tę samą stronę", pageHref);
/* klik w "↗" nie może otworzyć karty (bąbelkowanie) — sprawdzamy po zamknięciu */
q("#detail .detail-close")?.click();
await new Promise((r) => setTimeout(r, 120));
const link = row.querySelector(".row-page");
let navigated = false;
row.addEventListener("click", (e) => { if (e.target.closest(".row-page")) navigated = true; }, { once: true });
/* jsdom nie umie nawigować — blokujemy domyślną akcję linku, samo zdarzenie zostaje */
link?.addEventListener("click", (e) => e.preventDefault(), { once: true });
link?.click();
await new Promise((r) => setTimeout(r, 120));
ok(navigated && !q("#detail").classList.contains("is-open"),
  "klik w \"↗\" nie otwiera karty (link idzie na stronę miejsca)");


/* 8 układów i 8 motywów */
let layoutsOk = true;
for (const id of ["atlas", "explorer", "dashboard", "magazine", "portfolio", "immersive", "control", "map-full"]) {
  q(`#layoutSwitch [data-layout="${id}"]`).click();
  await new Promise((r) => setTimeout(r, 50));
  if (d.documentElement.dataset.layout !== id) layoutsOk = false;
}
ok(layoutsOk, "8 układów przełącza się");
q('#themeSwitch [data-theme="neon"]').click();
ok(d.documentElement.dataset.theme === "neon", "motyw neon włączony");
ok(JSON.parse(w.localStorage.getItem("warsaw-map.prefs.v1") || "{}").theme === "neon", "motyw zapisany");

/* tour */
q('#layoutSwitch [data-layout="map-full"]').click();
await new Promise((r) => setTimeout(r, 80));
q("#tourBtn").click();
await new Promise((r) => setTimeout(r, 250));
ok(q("#tour").classList.contains("is-open"), "CINEMATIC TOUR otwarty", q("#tourTitle").textContent);
q("#tourNext").click();
await new Promise((r) => setTimeout(r, 120));
ok(/2 \//.test(q("#tourStep").textContent), "tour przechodzi do kroku 2", q("#tourStep").textContent);
q("#tourClose").click();

/* CITY REBORN: płyty zakotwiczone w miejscu (data/index.json → karta miejsca) */
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "city-reborn/data/index.json"), "utf8"));
const anchored = (index.plates || []).filter((p) => p.mapPlace);
if (anchored.length) {
  const target = anchored[0].mapPlace;
  w.WM.ui.openLocation(target);
  await new Promise((r) => setTimeout(r, 80));
  const box = q("#detail .detail-reborn");
  ok(Boolean(box), "karta miejsca pokazuje sekcję rekonstrukcji", target);
  ok(box && box.querySelectorAll(".reborn-plate").length === anchored.filter((p) => p.mapPlace === target).length,
     "każda zakotwiczona płyta ma własny wpis");
  ok(box && /hipoteza, nie dokumentacja/.test(box.textContent), "sekcja mówi, że to hipoteza");
  ok(box && box.querySelector('.reborn-link[href*="#/plate/"]') !== null, "wpis linkuje do dossier płyty");
} else {
  /* Brak zakotwiczonych płyt to poprawny stan, ale kod musi być gotowy:
     sprawdzamy stub wstrzyknięty do state i czysty stan bez płyt. */
  const fake = [{ id: "x", mapPlace: "pkin", date: "1945", title: { pl: "Test" }, sourceThumb: "x.webp",
                  variants: [{ key: "historical", status: "ready", file: "a.png", label: "A" }], sourceUrl: "" }];
  w.WM.ui.state.cityReborn = fake;
  w.WM.ui.openLocation("pkin");
  await new Promise((r) => setTimeout(r, 80));
  const box = q("#detail .detail-reborn");
  ok(Boolean(box), "sekcja rekonstrukcji gotowa (stub)");
  ok(box && /Tu było, tu jest rekonstrukcja/.test(box.textContent), "sekcja ma własny nagłówek");
  ok(box && /hipoteza, nie dokumentacja/.test(box.textContent), "sekcja mówi, że to hipoteza");
  ok(box && /Rekord archiwalny: brak potwierdzenia/.test(box.textContent), "brak linku nie jest zmyślany");
  w.WM.ui.state.cityReborn = [];
  w.WM.ui.openLocation("pkin");
  await new Promise((r) => setTimeout(r, 80));
  ok(!q("#detail .detail-reborn"), "bez płyt sekcja się nie pojawia");
}

ok(errors.length === 0, "brak błędów konsoli", errors.slice(0, 2).join(" | "));

console.log(failed ? `\n✗ ${failed} asercji nie przeszło` : "\n✓ wszystkie asercje przeszły");
process.exit(failed ? 1 : 0);
