/* ============================================================================
   WARSAW MAP — aplikacja
   Łączy dane, mapę i UI: szukanie, filtry, karty miejsc, prezentacja,
   CINEMATIC TOUR, 8 układów i 8 motywów. Bez frameworka, bez build stepu.
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  // Stare rekordy mają etykiety tekstowe; linkujemy tylko jawne adresy HTTPS.
  function sourceHTML(source) {
    const value = String(source || "");
    try {
      const url = new URL(value);
      if (url.protocol === "https:") return '<a href="' + esc(url.href) + '" target="_blank" rel="noopener noreferrer">' + esc(url.hostname) + ' ↗</a>';
    } catch (e) { /* etykieta źródła bez adresu */ }
    return esc(value);
  }

  const LAYOUTS = [
    { id: "map-full", label: "MAP", name: "Cinematic Fullscreen Map", name_pl: "Pełnoekranowa mapa" },
    { id: "atlas", label: "ATL", name: "Dark Editorial Atlas", name_pl: "Edytorialny atlas" },
    { id: "explorer", label: "EXP", name: "Interactive City Explorer", name_pl: "Eksplorator miasta" },
    { id: "dashboard", label: "PRD", name: "Film Production Dashboard", name_pl: "Panel produkcji" },
    { id: "magazine", label: "MGZ", name: "Modern Magazine", name_pl: "Magazyn" },
    { id: "portfolio", label: "MIN", name: "Minimal Architecture Portfolio", name_pl: "Portfolio" },
    { id: "immersive", label: "3D", name: "Immersive 3D-inspired", name_pl: "Immersive 3D" },
    { id: "control", label: "CTR", name: "Multimedia Control Center", name_pl: "Centrum sterowania" },
  ];

  const THEMES = [
    { id: "midnight", name_pl: "Midnight Black & Gold", color: "#d4a44c" },
    { id: "sunset", name_pl: "Warsaw Sunset", color: "#f08a5d" },
    { id: "cinema", name_pl: "Cinematic Dark", color: "#9fc7d8" },
    { id: "warm", name_pl: "Warm Architecture", color: "#b4552f" },
    { id: "steel", name_pl: "Steel Blue", color: "#7fb8d8" },
    { id: "burgundy", name_pl: "Burgundy & Copper", color: "#c47a4a" },
    { id: "ivory", name_pl: "Ivory & Charcoal", color: "#8a7a5c" },
    { id: "neon", name_pl: "Neon City", color: "#22d3ee" },
  ];

  const state = {
    layout: "map-full",
    theme: "midnight",
    categories: new Set(),      // pusty = wszystkie
    district: "",
    query: "",
    selected: null,
    showFiction: true,
    precisionFilter: "",
    imageFilter: "",
    customRoute: [],
    customRouteShown: false,
    tour: { routeId: null, route: null, fromCustom: false, returnFocus: null, idx: 0, timer: null, playing: true },
  };

  let map = null;
  let tourMap = null;
  let shots = null;

  /* ── narzędzia ─────────────────────────────────────────────────────── */
  function matches(l) {
    if (!state.showFiction && l.precision === "fiction") return false;
    if (state.precisionFilter && l.precision !== state.precisionFilter) return false;
    if (state.imageFilter === "with" && !l.image) return false;
    if (state.imageFilter === "without" && l.image) return false;
    if (state.categories.size && !state.categories.has(l.category)) return false;
    if (state.district && l.district !== state.district) return false;
    if (state.query) {
      const q = state.query.toLowerCase();
      if (!(l.name_pl + " " + l.name + " " + l.district + " " + l.address_pl).toLowerCase().includes(q)) return false;
    }
    return true;
  }

  function filtered() { return WM.store.db.locations.filter(matches); }

  /* ── render listy ──────────────────────────────────────────────────── */
  function renderResults() {
    const box = $("#resultsBody");
    if (!box) return;
    const list = filtered();
    $("#resultsCount").textContent = list.length + " / " + WM.store.db.locations.length;

    if (!list.length) {
      box.innerHTML = '<p class="empty">Brak miejsc dla tych filtrów.<br><button type="button" data-reset>Wyczyść filtry</button></p>';
      const b = box.querySelector("[data-reset]");
      if (b) b.addEventListener("click", resetFilters);
      return;
    }

    box.innerHTML = list.map((l) => {
      const cat = l._cat || {};
      const thumb = l.image
        ? '<img class="thumb" src="' + l.image + '" alt="" loading="lazy">'
        : '<span class="thumb-empty">' + (cat.glyph || "·") + "</span>";
      // the row opens the card; the "↗" inside it is the place's own, shareable page
      return '<article class="result-row" data-id="' + l.id + '" tabindex="0" role="button">' +
        thumb +
        '<div><h4>' + esc(l.name_pl) + "</h4>" +
        "<small>" + esc(cat.name_pl || "") + " · " + esc(l.district) + "</small></div>" +
        '<a class="row-page" href="miejsce/' + encodeURIComponent(l.id) + '/" title="Stała strona miejsca" aria-label="Stała strona: ' + esc(l.name_pl) + '">↗</a>' +
        "</article>";
    }).join("");

    box.querySelectorAll(".result-row").forEach((row) => {
      const open = () => openLocation(row.dataset.id, { focus: true });
      row.addEventListener("click", (e) => {
        // "↗" idzie na własną stronę miejsca — nie otwiera karty
        if (e.target.closest(".row-page")) return;
        open();
      });
      row.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  function setResultsCollapsed(on) {
    const box = $("#results");
    if (!box) return;
    box.classList.toggle("is-collapsed", !!on);
    const t = $("#resultsToggle");
    if (t) t.setAttribute("aria-expanded", String(!on));
    const o = $("#resultsOpen");
    if (o) o.hidden = !on;
  }

  function resetFilters() {
    state.categories.clear();
    state.showFiction = true;
    state.precisionFilter = "";
    state.imageFilter = "";
    const precisionSel = $("#precisionSel"), imageSel = $("#imageSel");
    if (precisionSel) precisionSel.value = "";
    if (imageSel) imageSel.value = "";
    $$(".rail button[data-district]").forEach((b) => b.setAttribute("aria-pressed", String(!b.dataset.district)));
    const fictionBtn = $("#fictionBtn");
    if (fictionBtn) fictionBtn.setAttribute("aria-pressed", "true");
    state.district = "";
    state.query = "";
    $("#q").value = "";
    $$(".rail button[data-cat]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    $$("#legend li[data-cat]").forEach((li) =>
      li.classList.toggle("is-off", state.categories.size > 0 && !state.categories.has(li.dataset.cat)));
    const sel = $("#districtSel");
    if (sel) sel.value = "";
    syncFilterUI();
    renderResults();
    map && map.render();
  }

  function syncFilterUI() {
    const railBtns = $$(".rail button[data-cat]");
    railBtns.forEach((b) => {
      const on = state.categories.has(b.dataset.cat) || state.categories.size === 0;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  /* GPX zawiera kolejność punktów, nie wyznaczoną drogę po ulicach. */
  function routeGPX(route) {
    const points = route.stops.map((stop) => ({ stop, place: WM.store.byId(stop.locationId) }));
    if (points.some((p) => !p.place)) throw new Error("Brak miejsca w trasie");
    const description = "Punkty trasy atlasu, nie nawigacja po drogach. Miejsca fikcyjne i przybliżone nie są dokładnymi celami podróży.";
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<gpx version="1.1" creator="WARSAW MAP" xmlns="http://www.topografix.com/GPX/1/1">\n' +
      '<metadata><name>' + esc(route.name_pl) + '</name><desc>' + esc(description) + '</desc></metadata>\n' +
      '<rte><name>' + esc(route.name_pl) + '</name><desc>' + esc(description) + '</desc>\n' +
      points.map(({ stop, place }) => {
        const label = place.precision === "fiction" ? "Fikcja" : place.precision === "approx" ? "Lokalizacja przybliżona" : "Lokalizacja dokładna";
        return '<rtept lat="' + place.lat + '" lon="' + place.lng + '"><name>' + esc(place.name_pl) +
          '</name><desc>' + esc(label + (stop.note_pl ? " — " + stop.note_pl : "")) + '</desc></rtept>';
      }).join("\n") + '\n</rte>\n</gpx>\n';
  }

  function downloadGPX(route, filename) {
    try {
      const blob = new Blob([routeGPX(route)], { type: "application/gpx+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = filename;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast("GPX: punkty trasy, nie nawigacja po drogach");
    } catch (e) { toast("Nie udało się przygotować pliku GPX"); }
  }

  const CUSTOM_ROUTE_KEY = "warsaw-map.custom-route.v1";
  function saveCustomRoute() {
    try { localStorage.setItem(CUSTOM_ROUTE_KEY, JSON.stringify(state.customRoute)); return true; }
    catch (e) { toast("Nie udało się zapisać trasy w tej przeglądarce"); return false; }
  }
  function customRouteData() {
    return { name_pl: "Moja trasa", id: "moja-trasa", stops: state.customRoute.map((id) => ({ locationId: id })) };
  }
  function renderCustomRoute() {
    const list = $("#customRouteStops");
    $("#customRouteCount").textContent = state.customRoute.length;
    list.innerHTML = state.customRoute.map((id, i) => {
      const l = WM.store.byId(id);
      const label = l.precision === "fiction" ? " · fikcja" : l.precision === "approx" ? " · rejon" : "";
      return '<li><span>' + esc(l.name_pl) + '<small>' + esc(l.district + label) + '</small></span>' +
        '<div><button type="button" data-move="up" data-index="' + i + '" aria-label="Przesuń w górę: ' + esc(l.name_pl) + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" data-move="down" data-index="' + i + '" aria-label="Przesuń w dół: ' + esc(l.name_pl) + '"' + (i === state.customRoute.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" data-move="remove" data-index="' + i + '" aria-label="Usuń: ' + esc(l.name_pl) + '">×</button></div></li>';
    }).join("");
    if (!state.customRoute.length) list.innerHTML = '<li class="custom-route-empty">Trasa jest pusta. Otwórz kartę miejsca i wybierz „Dodaj do mojej trasy”.</li>';
    $("#customRouteMap").disabled = state.customRoute.length < 2 || !map;
    $("#customRouteGPX").disabled = state.customRoute.length < 2;
    $("#customRouteTour").disabled = state.customRoute.length < 2;
    $("#customRouteShare").disabled = state.customRoute.length < 2;
    $("#customRouteShareBox").hidden = true;
    $("#customRouteClear").disabled = !state.customRoute.length;
  }
  function updateCustomRouteMap() {
    if (!map || !state.customRouteShown) return;
    if (state.customRoute.length >= 2) {
      map.showRoute(customRouteData());
      renderRouteInfo(customRouteData(), !$("#routeInfo").hidden);
    } else {
      map.clearRoute(); state.customRouteShown = false;
      renderRouteInfo(null, false);
    }
    if (state.selected && $("#detail").classList.contains("is-open")) openLocation(state.selected, { focus: false });
  }
  /* Biblioteka przechowuje kopie; bieżąca trasa nadal ma swój osobny klucz. */
  const ROUTE_LIBRARY_KEY = "warsaw-map.route-library.v1";
  function readRouteLibrary() {
    try {
      const raw = localStorage.getItem(ROUTE_LIBRARY_KEY);
      if (raw === null) return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data) || data.length > 30 || data.some((r) => !r || typeof r.name !== "string" || !r.name.trim() || r.name.length > 80 || !Array.isArray(r.stops) || !r.stops.length || r.stops.length > 100 || r.stops.some((id) => typeof id !== "string"))) return null;
      return data;
    } catch (e) { return null; }
  }
  function writeRouteLibrary(library) {
    try { localStorage.setItem(ROUTE_LIBRARY_KEY, JSON.stringify(library)); return true; }
    catch (e) { $("#routeLibraryStatus").textContent = "Nie udało się zapisać biblioteki w tej przeglądarce."; return false; }
  }
  function renderRouteLibrary() {
    const library = readRouteLibrary(), list = $("#routeLibraryList");
    if (!library) {
      list.innerHTML = "";
      $("#routeLibraryStatus").textContent = "Nie można odczytać biblioteki. Nie zmieniono zapisanych danych.";
      return;
    }
    list.innerHTML = library.length ? library.map((r, i) => {
      const valid = r.stops.every((id) => WM.store.byId(id)) && new Set(r.stops).size === r.stops.length;
      return '<li><span><b>' + esc(r.name) + '</b><small>' + r.stops.length + ' przystanków' + (valid ? '' : ' · zawiera nieznane lub powtórzone miejsca') + '</small></span>' +
        '<div><button type="button" data-library-action="load" data-index="' + i + '" aria-label="Wczytaj: ' + esc(r.name) + '"' + (valid ? '' : ' disabled') + '>Wczytaj</button> ' +
        '<button type="button" data-library-action="rename" data-index="' + i + '" aria-label="Zmień nazwę: ' + esc(r.name) + '">Zmień nazwę</button> ' +
        '<button type="button" data-library-action="update" data-index="' + i + '" aria-label="Zastąp zawartość bieżącą trasą: ' + esc(r.name) + '">Aktualizuj</button> ' +
        '<button type="button" data-library-action="delete" data-index="' + i + '" aria-label="Usuń: ' + esc(r.name) + '">Usuń</button></div></li>';
    }).join("") : '<li class="custom-route-empty">Brak zapisanych tras.</li>';
  }
  function initRouteLibrary() {
    renderRouteLibrary();
    $("#routeLibraryForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const status = $("#routeLibraryStatus"), name = $("#routeLibraryName").value.trim(), library = readRouteLibrary();
      if (!library) { status.textContent = "Nie można odczytać biblioteki; zapis został przerwany."; return; }
      if (!name || name.length > 80) { status.textContent = "Wpisz nazwę trasy (maksymalnie 80 znaków)."; return; }
      if (!state.customRoute.length) { status.textContent = "Dodaj przynajmniej jedno miejsce do bieżącej trasy."; return; }
      if (library.length >= 30) { status.textContent = "Limit biblioteki to 30 tras."; return; }
      if (library.some((r) => r.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) { status.textContent = "Taka nazwa już istnieje. Wybierz inną nazwę."; return; }
      if (writeRouteLibrary(library.concat([{ name, stops: state.customRoute.slice() }]))) {
        $("#routeLibraryName").value = ""; status.textContent = "Zapisano kopię: " + name; renderRouteLibrary();
      }
    });
    $("#routeLibraryList").addEventListener("click", (e) => {
      const button = e.target.closest("button[data-library-action]");
      if (!button) return;
      const library = readRouteLibrary();
      if (!library) { renderRouteLibrary(); return; }
      const i = Number(button.dataset.index), r = library[i];
      if (!r) return;
      if (button.dataset.libraryAction === "load") {
        if (!r.stops.every((id) => WM.store.byId(id)) || new Set(r.stops).size !== r.stops.length) { renderRouteLibrary(); return; }
        if (!window.confirm('Wczytać „' + r.name + '” i zastąpić bieżącą trasę?')) return;
        state.customRoute = r.stops.slice();
        const saved = saveCustomRoute(); renderCustomRoute(); updateCustomRouteMap();
        $("#routeLibraryStatus").textContent = saved ? "Wczytano: " + r.name : "Wczytano w tej sesji, ale nie udało się zapisać bieżącej trasy.";
      } else if (button.dataset.libraryAction === "rename") {
        const value = window.prompt("Nowa nazwa trasy (maksymalnie 80 znaków):", r.name);
        if (value === null) return;
        const name = value.trim();
        const status = $("#routeLibraryStatus");
        if (!name || name.length > 80) { status.textContent = "Wpisz nazwę trasy (maksymalnie 80 znaków)."; return; }
        if (library.some((other, index) => index !== i && other.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) {
          status.textContent = "Taka nazwa już istnieje. Wybierz inną nazwę."; return;
        }
        const oldName = r.name; r.name = name;
        if (writeRouteLibrary(library)) { status.textContent = "Zmieniono nazwę: " + oldName + " → " + name; renderRouteLibrary(); }
      } else if (button.dataset.libraryAction === "update") {
        const status = $("#routeLibraryStatus");
        if (!state.customRoute.length) { status.textContent = "Dodaj przynajmniej jedno miejsce do bieżącej trasy."; return; }
        if (!window.confirm('Zastąpić zapisane przystanki trasy „' + r.name + '” bieżącą trasą (' + state.customRoute.length + ' miejsc)?')) return;
        r.stops = state.customRoute.slice();
        if (writeRouteLibrary(library)) { status.textContent = "Zaktualizowano kopię: " + r.name; renderRouteLibrary(); }
      } else if (button.dataset.libraryAction === "delete") {
        if (!window.confirm('Usunąć z biblioteki trasę „' + r.name + '”?')) return;
        library.splice(i, 1);
        if (writeRouteLibrary(library)) { $("#routeLibraryStatus").textContent = "Usunięto: " + r.name; renderRouteLibrary(); }
      }
    });
  }

  function renderRouteInfo(route, open) {
    $("#routeInfo").hidden = !route || !open;
    $("#routeInfoOpen").hidden = !route || open;
    $("#routeInfoTitle").textContent = route ? route.name_pl : "";
    $("#routeInfoTheme").textContent = route ? (route.theme_pl || "Twoja trasa zapisana w tej przeglądarce.") : "";
    $("#routeInfoStops").innerHTML = route ? route.stops.map((stop) => {
      const place = WM.store.byId(stop.locationId);
      if (!place) return "";
      const precision = place.precision === "fiction" ? "fikcja" : place.precision === "approx" ? "rejon" : "";
      return '<li><button type="button" data-route-location="' + esc(place.id) + '">' + esc(place.name_pl) + '<small>' + esc(precision) + '</small></button></li>';
    }).join("") : "";
  }

  function routeShareURL() {
    const url = new URL(location.href);
    url.search = ""; url.hash = "";
    url.searchParams.set("route", state.customRoute.join(","));
    return url.href;
  }
  function parseSharedRoute(raw) {
    if (!raw || raw.length > 1800) return null;
    const ids = raw.split(",");
    if (ids.length < 2 || ids.length > 100 || new Set(ids).size !== ids.length || ids.some((id) => !WM.store.byId(id))) return null;
    return ids;
  }
  function clearSharedRouteURL() {
    const url = new URL(location.href);
    url.searchParams.delete("route");
    try { history.replaceState(history.state, "", url.href); } catch (e) { /* adres pozostaje bez zmian */ }
  }
  function previewSharedRoute() {
    const raw = new URLSearchParams(location.search).get("route");
    if (raw === null) return;
    const preview = $("#sharedRoutePreview");
    const ids = parseSharedRoute(raw);
    $("#customRoute").hidden = false;
    preview.hidden = false;
    $("#sharedRouteAccept").disabled = !ids;
    $("#sharedRouteMessage").textContent = ids
      ? "Podgląd " + ids.length + " przystanków. Import zastąpi trasę zapisaną w tej przeglądarce."
      : "Link jest nieprawidłowy lub zawiera nieznane miejsca. Nie można go zaimportować.";
    $("#sharedRouteStops").innerHTML = ids ? ids.map((id) => {
      const l = WM.store.byId(id);
      const label = l.precision === "fiction" ? " · fikcja" : l.precision === "approx" ? " · rejon" : "";
      return "<li>" + esc(l.name_pl + label) + "</li>";
    }).join("") : "";
    $("#sharedRouteAccept").onclick = () => {
      if (!ids) return;
      state.customRoute = ids.slice();
      const saved = saveCustomRoute(); renderCustomRoute(); updateCustomRouteMap();
      preview.hidden = true; clearSharedRouteURL();
      if (saved) toast("Zaimportowano trasę");
    };
    $("#sharedRouteDismiss").onclick = () => { preview.hidden = true; clearSharedRouteURL(); toast("Odrzucono trasę z linku"); };
  }
  function initCustomRoute() {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_ROUTE_KEY) || "[]");
      if (Array.isArray(saved)) state.customRoute = [...new Set(saved.filter((id) => typeof id === "string" && WM.store.byId(id)))];
    } catch (e) { state.customRoute = []; }
    renderCustomRoute();
    initRouteLibrary();
    $("#customRouteOpen").addEventListener("click", () => { $("#customRoute").hidden = false; $("#customRouteClose").focus(); });
    $("#customRouteClose").addEventListener("click", () => { $("#customRoute").hidden = true; $("#customRouteOpen").focus(); });
    $("#customRouteStops").addEventListener("click", (e) => {
      const button = e.target.closest("button[data-move]");
      if (!button) return;
      const i = Number(button.dataset.index), action = button.dataset.move;
      if (action === "remove") state.customRoute.splice(i, 1);
      else {
        const j = i + (action === "up" ? -1 : 1);
        if (j < 0 || j >= state.customRoute.length) return;
        [state.customRoute[i], state.customRoute[j]] = [state.customRoute[j], state.customRoute[i]];
      }
      saveCustomRoute(); renderCustomRoute(); updateCustomRouteMap();
    });
    $("#customRouteClear").addEventListener("click", () => { state.customRoute = []; saveCustomRoute(); renderCustomRoute(); updateCustomRouteMap(); });
    $("#customRouteMap").addEventListener("click", () => {
      if (!map || state.customRoute.length < 2) return;
      state.customRouteShown = true; map.showRoute(customRouteData());
      $("#routeSel").value = ""; $("#gpxBtn").disabled = true; $("#gpxNote").hidden = true;
      renderRouteInfo(customRouteData(), true);
      if (state.selected && $("#detail").classList.contains("is-open")) openLocation(state.selected, { focus: false });
      $("#customRoute").hidden = true;
      toast("Moja trasa: połączenia w linii prostej");
    });
    $("#customRouteTour").addEventListener("click", () => {
      if (state.customRoute.length < 2) return;
      startTour(customRouteData(), true);
    });
    $("#customRouteShare").addEventListener("click", async () => {
      if (state.customRoute.length < 2) return;
      const url = routeShareURL();
      const field = $("#customRouteShareURL");
      $("#customRouteShareBox").hidden = false; field.value = url;
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("clipboard unavailable");
        await navigator.clipboard.writeText(url); toast("Link do trasy skopiowany");
      } catch (e) { field.focus(); field.select(); toast("Skopiuj zaznaczony link ręcznie"); }
    });
    previewSharedRoute();
    $("#customRouteGPX").addEventListener("click", () => { if (state.customRoute.length >= 2) downloadGPX(customRouteData(), "warsaw-map-moja-trasa.gpx"); });
  }

  function placeURL(id) {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("place", id);
    return url.href;
  }

  /* ── karta miejsca ─────────────────────────────────────────────────── */
  function openLocation(id, opts) {
    const l = WM.store.byId(id);
    if (!l) return;
    if (map && state.selected !== id) map.stopDescent();
    state.selected = id;
    const detail = $("#detail");
    const cat = l._cat || {};

    const hero = l.image
      ? '<img src="' + l.image + '" alt="' + esc(l.name_pl) + '">'
      : '<div class="noimg">' + (cat.glyph || "◈") + "</div>";

    const production = l.production || {};
    const prodHTML =
      (production.scenes && production.scenes.length) ||
      (production.characters && production.characters.length) ||
      (production.shots && production.shots.length) ? (
        '<h3>Produkcja</h3><ul>' +
        (production.scenes || []).map((s) => "<li>Scena: <b>" + esc(s) + "</b></li>").join("") +
        (production.characters || []).map((c) => "<li>Postać: <b>" + esc(c) + "</b></li>").join("") +
        (production.shots || []).map((s) => "<li>Ujęcie: <b>" + esc(s) + "</b></li>").join("") +
        "</ul>"
      ) : '<h3>Produkcja</h3><p class="muted">Brak powiązanych ujęć w tym miejscu — dodasz je w panelu produkcji (Faza 3).</p>';

    const related = (l.related || []).map((rid) => {
      const r = WM.store.byId(rid);
      return r ? '<a href="#" data-related="' + r.id + '">' + esc(r.name_pl) + "</a>" : "";
    }).join("");

    const selectedRoute = state.customRouteShown ? customRouteData() : WM.store.db.routes.find((r) => r.id === ($("#routeSel") && $("#routeSel").value));
    const selectedIndex = selectedRoute ? selectedRoute.stops.findIndex((s) => s.locationId === l.id) : -1;
    const prevStop = selectedIndex > 0 ? WM.store.byId(selectedRoute.stops[selectedIndex - 1].locationId) : null;
    const nextStop = selectedIndex >= 0 && selectedIndex < selectedRoute.stops.length - 1 ? WM.store.byId(selectedRoute.stops[selectedIndex + 1].locationId) : null;
    const routeNav = selectedIndex < 0 ? "" : '<section class="place-route-nav" aria-label="Przystanki wybranej trasy"><h3>' + esc(selectedRoute.name_pl) + '</h3>' +
      '<p>Przystanek ' + (selectedIndex + 1) + ' / ' + selectedRoute.stops.length + '</p><div>' +
      (prevStop ? '<button class="btn" type="button" data-route-stop="' + esc(prevStop.id) + '">← ' + esc(prevStop.name_pl) + '</button>' : '') +
      (nextStop ? '<button class="btn" type="button" data-route-stop="' + esc(nextStop.id) + '">' + esc(nextStop.name_pl) + ' →</button>' : '') + '</div></section>';

    const placeRoutes = WM.store.db.routes.filter((r) => r.stops.some((s) => s.locationId === l.id));
    const routesHTML = placeRoutes.length ? placeRoutes.map((r) => {
      const stopIndex = r.stops.findIndex((s) => s.locationId === l.id);
      const hasFiction = r.stops.some((s) => { const place = WM.store.byId(s.locationId); return place && place.precision === "fiction"; });
      return '<li class="place-route"><div><b>' + esc(r.name_pl) + '</b><small>Przystanek ' + (stopIndex + 1) + ' / ' + r.stops.length +
        (hasFiction ? ' · zawiera fikcję' : '') + '</small></div><div class="place-route-actions">' +
        '<button class="btn" type="button" data-place-route-map="' + esc(r.id) + '">Pokaż trasę</button>' +
        '<button class="btn" type="button" data-place-route-tour="' + esc(r.id) + '">Cinematic Tour</button></div></li>';
    }).join("") : '';

    detail.innerHTML =
      '<div class="detail-hero">' + hero + '<div class="veil"></div>' +
        '<div class="badge"><span>' + esc(cat.name_pl || "") + "</span>" +
        (l.precision === "fiction" ? '<span class="fiction">fikcja</span>' : "") +
        (l.precision === "approx" ? "<span>rejon</span>" : "") +
        "</div>" +
        '<button class="detail-close" type="button" aria-label="Zamknij kartę">×</button>' +
      "</div>" +
      '<div class="detail-body">' +
        '<h2>' + esc(l.name_pl) + "</h2>" +
        '<p class="en">' + esc(l.name) + "</p>" +
        '<dl class="facts">' +
          "<div><dt>Adres</dt><dd>" + esc(l.address_pl) + "</dd></div>" +
          "<div><dt>Dzielnica</dt><dd>" + esc(l.district) +
            (l.neighborhood_pl ? " · " + esc(l.neighborhood_pl) : "") + "</dd></div>" +
          "<div><dt>Współrzędne</dt><dd>" + l.lat.toFixed(5) + ", " + l.lng.toFixed(5) + "</dd></div>" +
          "<div><dt>Kategoria</dt><dd>" + esc(cat.name_pl || "") + "</dd></div>" +
        "</dl>" +
        "<p>" + esc(l.summary_pl) + "</p>" +
        "<h3>Historia</h3><ul>" + (l.history_pl || []).map((h) => "<li>" + esc(h) + "</li>").join("") + "</ul>" +
        "<h3>Architektura</h3><p>" + esc(l.architecture_pl) + "</p>" +
        prodHTML +
        routeNav +
        '<section class="place-routes" aria-label="Trasy z tym miejscem"><h3>Trasy z tym miejscem</h3>' +
          (routesHTML ? '<p class="muted">Gotowe trasy atlasu. Linie na mapie nie wyznaczają drogi.</p><ul>' + routesHTML + '</ul>' : '<p class="muted">To miejsce nie występuje w gotowych trasach atlasu. Możesz dodać je do własnej trasy.</p>') +
        '</section>' +
        '<h3>Warszawa w czasie</h3><p class="muted">Historia powyżej opisuje to miejsce; obecny podkład nie jest mapą historyczną. Zobacz artystyczne rekonstrukcje w <a href="https://adrianmikigo-cloud.github.io/04/city-reborn/">CITY REBORN</a>.</p>' +
        '<section class="flow-prompt" aria-label="Prompt do Flow"><h3>Prompt do Flow / Veo</h3><p class="muted">Szkic do skopiowania — generowanie klipu odbywa się poza atlasem.</p><textarea aria-label="Prompt do Flow" rows="7" readonly></textarea><button class="btn" type="button" data-act="copy-prompt">Kopiuj prompt</button> <a href="https://adrianmikigo-cloud.github.io/04/flow/">Otwórz FLOW →</a></section>' +
        (related ? '<h3>Powiązane miejsca</h3><div class="chips">' + related + "</div>" : "") +
        '<h3>Źródła</h3><p class="muted">' + (l.sources || []).map(sourceHTML).join(" · ") + "</p>" +
      "</div>" +
      '<div class="detail-actions">' +
        '<button class="btn primary" type="button" data-act="present">Pełny ekran</button>' +
        '<button class="btn" type="button" data-act="fly">Pokaż na mapie</button>' +
        '<button class="btn" type="button" data-act="descent">Powolny zjazd ↓</button>' +
        '<button class="btn" type="button" data-act="share">Udostępnij</button>' +
        '<button class="btn" type="button" data-act="add-route">Dodaj do mojej trasy</button>' +
        '<a class="btn" href="gallery.html#loc=' + l.id + '">Galeria</a>' +
        '<a class="btn" href="miejsce/' + encodeURIComponent(l.id) + '/" title="Stały adres tego miejsca — do udostępniania">Strona miejsca</a>' +
      "</div>";

    // pasek multimediów powiązanych z miejscem (z data/media.json)
    if (state.media) {
      const media = state.media.filter((m) => m.locationId === l.id).slice(0, 8);
      if (media.length) {
        const h3 = detail.querySelector(".detail-body h3");
        const strip = document.createElement("div");
        strip.className = "card-strip";
        const isReborn = (m) => m.cat === "reconstruction";
        strip.innerHTML = "<h3>Galeria miejsca</h3><div class=\"card-strip-row\">" +
          media.map((m) => '<a href="' + esc(m.link || ("gallery.html#loc=" + l.id)) + '" title="' + esc(m.title_pl) +
            '"' + (isReborn(m) ? ' class="is-reborn"' : '') + '>' +
            '<img src="' + m.thumb + '" alt="' + esc(m.title_pl) + '" loading="lazy">' +
            (isReborn(m) ? '<span class="ai-tag">AI</span>' : '') + "</a>").join("") +
          "</div>" +
          '<a class="card-strip-more" href="gallery.html#loc=' + l.id + '">Zobacz w galerii →</a>';
        if (h3 && h3.parentNode) h3.parentNode.insertBefore(strip, h3);
      }

      // Every published CITY REBORN plate anchored at this place, as its own
      // labelled section: the archival source next to the reconstruction, with
      // the AI status stated, never blended into "the gallery".
      const plates = (state.cityReborn || []).filter((p) => p.mapPlace === l.id);
      if (plates.length) {
        const box = document.createElement("div");
        box.className = "detail-reborn";
        box.innerHTML = "<h3>Tu było, tu jest rekonstrukcja</h3>" +
          plates.map((p) => {
            const report = p.sourceThumb
              ? '<img src="../' + esc(p.sourceThumb) + '" alt="Zdjęcie źródłowe: ' + esc(p.title.pl) + '" loading="lazy">'
              : '<span class="noimg">◈</span>';
            const variants = (p.variants || []).filter((v) => v.status === "ready").slice(0, 3)
              .map((v) => '<img src="../' + esc(v.thumb || v.file) + '" alt="' + esc(p.title.pl) + ' — ' + esc(v.label) + '" loading="lazy">')
              .join("");
            return '<article class="reborn-plate">' +
              '<div class="reborn-head"><b>' + esc(p.title.pl) + '</b><span>' + esc(p.date || '') + '</span></div>' +
              '<div class="reborn-pair">' + report + '<div class="reborn-variants">' + variants + '</div></div>' +
              '<p class="reborn-note">Zdjęcie źródłowe po lewej, obok trzy warianty AI. Rekonstrukcja to hipoteza, nie dokumentacja.' +
              (p.sourceUrl ? ' <a href="' + esc(p.sourceUrl) + '" target="_blank" rel="noopener">Rekord archiwalny ↗</a>'
                           : ' <span class="muted">Rekord archiwalny: brak potwierdzenia.</span>') + '</p>' +
              '<a class="reborn-link" href="https://adrianmikigo-cloud.github.io/04/city-reborn/#/plate/' + esc(p.id) + '">Pełne dossier płyty →</a>' +
              '</article>';
          }).join("");
        const where = detail.querySelector(".detail-body h3");
        if (where && where.parentNode) where.parentNode.insertBefore(box, where);
      }
    }

    detail.classList.add("is-open");
    detail.querySelector(".detail-close").addEventListener("click", closeDetail);
    $$("[data-route-stop]", detail).forEach((button) => button.addEventListener("click", () => {
      openLocation(button.dataset.routeStop, { focus: true });
      const heading = $("#detail .detail-body h2");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    }));
    $$("[data-place-route-map]", detail).forEach((button) => button.addEventListener("click", () => {
      const select = $("#routeSel");
      if (!select || !WM.store.db.routes.some((r) => r.id === button.dataset.placeRouteMap)) return;
      select.value = button.dataset.placeRouteMap;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      closeDetail();
      if (select.focus) select.focus();
    }));
    $$("[data-place-route-tour]", detail).forEach((button) => button.addEventListener("click", () => startTour(button.dataset.placeRouteTour)));

    detail.querySelector('[data-act="add-route"]').addEventListener("click", () => {
      if (state.customRoute.includes(l.id)) { toast("To miejsce jest już na trasie"); return; }
      state.customRoute.push(l.id);
      const saved = saveCustomRoute(); renderCustomRoute(); updateCustomRouteMap();
      if (saved) toast("Dodano do mojej trasy");
    });
    detail.querySelector('[data-act="share"]').addEventListener("click", async () => {
      const url = placeURL(l.id);
      if (navigator.share) {
        try { await navigator.share({ title: l.name_pl, url }); return; }
        catch (e) { if (e.name === "AbortError") return; }
      }
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("clipboard unavailable");
        await navigator.clipboard.writeText(url);
        toast("Link do miejsca skopiowany");
      } catch (e) {
        let input = detail.querySelector(".share-url");
        if (!input) {
          input = document.createElement("input");
          input.className = "share-url";
          input.setAttribute("aria-label", "Link do miejsca — skopiuj ręcznie");
          input.readOnly = true;
          detail.querySelector(".detail-actions").appendChild(input);
        }
        input.value = url; input.focus(); input.select();
        toast("Skopiuj zaznaczony link ręcznie");
      }
    });
    const routeId = $("#routeSel") && $("#routeSel").value;
    const route = WM.store.db.routes.find((r) => r.id === routeId);
    const stop = route && route.stops.find((s) => s.locationId === l.id);
    const prompt = [
      "Cinematic video, Warsaw: " + l.name_pl + ", " + l.district + ".",
      l.summary_pl,
      l.precision === "fiction" ? "Fictional location in the WARSAW FIVE universe; not a documentary reconstruction." : "Respect the recognizable architecture and geography of the location.",
      stop && stop.camera ? "Camera direction: " + stop.camera : "Camera direction: slow cinematic movement, 35 mm lens.",
      "Atmosphere: cinematic natural light, detailed urban textures, coherent perspective.",
      l.image ? "Reference image available in the place card; attach it manually in Flow if desired." : "No reference image is available in the atlas."
    ].join("\n");
    const promptField = detail.querySelector(".flow-prompt textarea");
    promptField.value = prompt;
    detail.querySelector('[data-act="copy-prompt"]').addEventListener("click", async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("clipboard unavailable");
        await navigator.clipboard.writeText(prompt);
        toast("Prompt skopiowany");
      } catch (e) {
        promptField.focus(); promptField.select();
        toast("Zaznaczono prompt — skopiuj go ręcznie");
      }
    });
    detail.querySelector('[data-act="present"]').addEventListener("click", () => present(l));
    detail.querySelector('[data-act="descent"]').addEventListener("click", () => {
      if (!map) return;
      closeDetail();
      map.setActive(l.id);
      const stop = $("#descentStop");
      stop.hidden = false;
      const animated = map.descendTo(l, () => { stop.hidden = true; });
      toast(animated ? "Powolny zjazd: przeciągnij mapę lub naciśnij ■, aby zatrzymać" : "Ruch ograniczony: pokazano miejsce bez animacji");
    });
    detail.querySelector('[data-act="fly"]').addEventListener("click", () => {
      map && map.flyTo(l, 16);
      if (state.layout === "map-full" || state.layout === "immersive") closeDetail();
    });
    $$("[data-related]", detail).forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      openLocation(a.dataset.related, { focus: true });
    }));

    if (opts && opts.focus !== false) {
      map && map.setActive(id);
      map && map.flyTo(l, 15);
    }
    renderResults();
  }

  function closeDetail() {
    const d = $("#detail");
    d.classList.remove("is-open");
    if (state.layout !== "explorer") d.innerHTML = "";
  }

  /* ── prezentacja pełnoekranowa ─────────────────────────────────────── */
  function present(l) {
    const box = $("#present");
    const img = l.image || "";
    $(".bg", box).innerHTML = img ? '<img src="' + img + '" alt="">' : "";
    $(".inner", box).innerHTML =
      '<p class="kicker">' + esc((l._cat || {}).name_pl || "") + " · " + esc(l.district) + "</p>" +
      "<h2>" + esc(l.name_pl) + "</h2>" +
      "<p>" + esc(l.summary_pl) + "</p>" +
      '<p class="muted">' + esc(l.address_pl) + " · " + l.lat.toFixed(5) + ", " + l.lng.toFixed(5) + "</p>";
    box.classList.add("is-open");
    box.dataset.id = l.id;
  }

  function closePresent() { $("#present").classList.remove("is-open"); }

  /* ── CINEMATIC TOUR ────────────────────────────────────────────────── */
  function startTour(routeOrId, fromCustom) {
    if (map) map.stopDescent();
    const original = typeof routeOrId === "string" ? WM.store.db.routes.find((r) => r.id === routeOrId) : routeOrId;
    if (!original || !Array.isArray(original.stops) || original.stops.length < 2 || original.stops.some((s) => !WM.store.byId(s.locationId))) return false;
    // Kopia kolejności: późniejsza edycja szkicu nie zmienia trwającego przejazdu.
    const route = { id: original.id, name_pl: original.name_pl, stops: original.stops.map((s) => ({ ...s })) };
    clearTimeout(state.tour.timer);
    state.tour.routeId = route.id;
    state.tour.route = route;
    state.tour.fromCustom = !!fromCustom;
    state.tour.returnFocus = fromCustom ? $("#customRouteTour") : document.activeElement;
    state.tour.idx = 0;
    state.tour.playing = true;
    $("#tour").classList.add("is-open");
    $("#tourPlay").textContent = "Pauza";
    $("#tourRoute").textContent = route.name_pl;
    try {
      if (!tourMap) tourMap = new WM.MapView($("#tour-map"), {});
      tourMap.map.invalidateSize();
      tourMap.setData(route.stops.map((s) => WM.store.byId(s.locationId)));
      tourMap.showRoute(route);
      tourStep(0, true);
      if (fromCustom) $("#customRoute").hidden = true;
      $("#tourClose").focus();
      scheduleTour();
      return true;
    } catch (e) {
      $("#tour").classList.remove("is-open");
      state.tour.playing = false;
      toast("Nie udało się uruchomić prezentacji mapy");
      return false;
    }
  }

  function tourStep(i, instant) {
    const route = state.tour.route;
    if (!route) return;
    const n = route.stops.length;
    state.tour.idx = (i + n) % n;
    const s = route.stops[state.tour.idx];
    const l = WM.store.byId(s.locationId);
    if (!l) return;
    $("#tourStep").textContent = "Przystanek " + (state.tour.idx + 1) + " / " + n;
    $("#tourTitle").textContent = l.name_pl;
    $("#tourNote").textContent = s.note_pl || l.summary_pl || "";
    $("#tourPrecision").textContent = l.precision === "fiction" ? "Miejsce fikcyjne" : l.precision === "approx" ? "Lokalizacja orientacyjna" : "";
    $("#tourProgress").style.width = ((state.tour.idx + 1) / n * 100) + "%";
    if (tourMap) {
      if (instant) tourMap.map.setView([l.lat, l.lng], 15, { animate: false });
      else tourMap.flyTo(l, 15);
    }
  }

  function scheduleTour() {
    clearTimeout(state.tour.timer);
    if (!state.tour.playing) return;
    state.tour.timer = setTimeout(() => { tourStep(state.tour.idx + 1); scheduleTour(); }, 7000);
  }

  function stopTour() {
    clearTimeout(state.tour.timer);
    state.tour.playing = false;
    const wasOpen = $("#tour").classList.contains("is-open");
    $("#tour").classList.remove("is-open");
    if (wasOpen && state.tour.fromCustom) $("#customRoute").hidden = false;
    if (wasOpen && state.tour.returnFocus && state.tour.returnFocus.isConnected) state.tour.returnFocus.focus();
    state.tour.fromCustom = false;
    state.tour.returnFocus = null;
  }

  /* ── filtry / UI ───────────────────────────────────────────────────── */
  function buildRail() {
    const rail = $(".rail");
    const intro = state.layout === "atlas"
      ? '<div class="rail-intro">WARSAW<br><b>MAP</b></div>' +
        '<p class="rail-lede">Atlas miejsc, scen i tras. Wybierz kategorię, żeby zawęzić mapę — karta miejsca otwiera się obok.</p>'
      : "";
    const cats = WM.store.db.categories.map((c) => {
      const n = WM.store.db.categoryCount[c.id] || 0;
      return '<button type="button" data-cat="' + c.id + '" aria-pressed="true" title="' + esc(c.name_pl) + '">' +
        '<span class="g" style="color:' + c.color + '">' + c.glyph + "</span>" +
        '<span class="lbl">' + esc(c.name_pl) + "</span>" +
        '<span class="n">' + n + "</span></button>";
    }).join("");
    rail.innerHTML = intro + "<h5>Kategorie</h5>" + cats +
      '<h5 style="margin-top:.9rem">Dzielnice</h5>' +
      '<button type="button" data-district="" aria-pressed="' + String(!state.district) + '"><span class="g">◈</span><span class="lbl">Cała Warszawa</span></button>' +
      WM.store.db.districts.filter((d) => d.count).map((d) =>
        '<button type="button" data-district="' + esc(d.name_pl) + '" aria-pressed="' + String(state.district === d.name_pl) + '">' +
        '<span class="g" style="color:' + d.color + '">·</span><span class="lbl">' + esc(d.name_pl) + "</span>" +
        '<span class="n">' + d.count + "</span></button>").join("");

    $$("button[data-cat]", rail).forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.cat;
      if (state.categories.has(id)) state.categories.delete(id);
      else state.categories.add(id);
      syncFilterUI();
      renderResults();
      map && map.render();
    }));

    $$("button[data-district]", rail).forEach((b) => b.addEventListener("click", () => {
      state.district = b.dataset.district;
      if ($("#districtSel")) $("#districtSel").value = state.district;
      $$("button[data-district]", rail).forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      renderResults();
      map && map.render();
    }));
  }

  function buildResults() {
    const box = $("#results");
    if (!box) return;
    box.innerHTML =
      '<div class="results-head">' +
        '<div class="row"><h3>Miejsca</h3><span class="count" id="resultsCount">0</span>' +
          '<button class="results-toggle" id="resultsToggle" type="button" aria-expanded="true" ' +
          'aria-controls="resultsBody" aria-label="Zwiń listę miejsc">✕</button></div>' +
        '<p>Wybierz punkt na mapie albo z listy.</p>' +
        '<select id="districtSel" aria-label="Dzielnica" style="margin-top:.45rem;width:100%;height:30px;border-radius:7px;' +
          'border:1px solid var(--line-2);background:var(--panel-2);color:var(--ink-2);font-size:.7rem;padding:0 .4rem">' +
          '<option value="">Wszystkie dzielnice</option>' +
          WM.store.db.districts.filter((d) => d.count).map((d) =>
            '<option value="' + esc(d.name_pl) + '">' + esc(d.name_pl) + " (" + d.count + ")</option>").join("") +
        "</select>" +
        '<details class="quality-filters"><summary>Dokładność i zdjęcia</summary>' +
        '<label>Oznaczenie lokalizacji<select id="precisionSel"><option value="">Wszystkie</option><option value="exact">Punkt dokładny</option><option value="approx">Rejon przybliżony</option><option value="fiction">Fikcja</option></select></label>' +
        '<label>Obraz karty<select id="imageSel"><option value="">Wszystkie</option><option value="with">Z obrazem</option><option value="without">Bez obrazu</option></select></label>' +
        '<p>Oznaczenie dokładności pochodzi z bazy i nie potwierdza osobnej weryfikacji. Obraz może być ilustracją.</p></details>' +
      "</div>" +
      '<div class="results-body" id="resultsBody"></div>' +
      '<div class="results-foot"><span>Warstwa: kategorie + dzielnica</span>' +
      '<button type="button" id="filtersReset">Wyczyść filtry</button><button type="button" id="fitAll">Dopasuj mapę</button></div>';
    $("#resultsToggle").addEventListener("click", () => setResultsCollapsed(true));
    $("#resultsOpen").addEventListener("click", () => setResultsCollapsed(false));
    setResultsCollapsed(window.innerWidth < 860);
    $("#districtSel").addEventListener("change", (e) => {
      state.district = e.target.value;
      $$(".rail button[data-district]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.district === state.district)));
      renderResults();
      map && map.render();
    });
    $("#districtSel").value = state.district;
    $("#precisionSel").value = state.precisionFilter;
    $("#imageSel").value = state.imageFilter;
    $("#precisionSel").addEventListener("change", (e) => {
      state.precisionFilter = e.target.value;
      renderResults(); map && map.render();
    });
    $("#imageSel").addEventListener("change", (e) => {
      state.imageFilter = e.target.value;
      renderResults(); map && map.render();
    });
    $("#filtersReset").addEventListener("click", resetFilters);
    $("#fitAll").addEventListener("click", () => map && map.fitAll());
  }

  function buildLegend() {
    const box = $("#legend");
    if (!box) return;
    box.innerHTML = "<h5>Kategorie · kliknij, aby ukryć</h5><ul>" +
      WM.store.db.categories.map((c) =>
        '<li data-cat="' + c.id + '" title="' + esc(c.name_pl) + '">' +
        '<i style="background:' + c.color + '"></i>' + esc(c.name_pl) +
        "<span style=\"margin-left:auto;font-family:var(--font-mono);font-size:.58rem;opacity:.6\">" +
        (WM.store.db.categoryCount[c.id] || 0) + "</span></li>").join("") +
      "</ul>";
    $$("li[data-cat]", box).forEach((li) => li.addEventListener("click", () => {
      const id = li.dataset.cat;
      if (state.categories.has(id)) state.categories.delete(id); else state.categories.add(id);
      syncFilterUI(); renderResults(); map && map.render();
    }));
  }

  function buildGrid() {
    const box = $(".grid");
    if (!box) return;
    box.innerHTML = WM.store.db.locations.slice(0, 24).map((l) =>
      '<a href="#" data-id="' + l.id + '"><div class="g">' + (l._cat.glyph || "·") + " " + esc(l.district) + "</div>" +
      "<h4>" + esc(l.name_pl) + "</h4><small>" + esc(l._cat.name_pl) + "</small></a>").join("");
    $$("a[data-id]", box).forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      openLocation(a.dataset.id);
      $(".stage").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  function buildKPI() {
    const box = $(".kpi");
    if (!box) return;
    const db = WM.store.db;
    const withProd = db.locations.filter((l) => l.production && l.production.scenes && l.production.scenes.length).length;
    box.innerHTML =
      "<div><dt>Miejsca</dt><dd>" + db.locations.length + "</dd></div>" +
      "<div><dt>Kategorie</dt><dd>" + db.categories.length + "</dd></div>" +
      "<div><dt>Dzielnice</dt><dd>" + db.districts.filter((d) => d.count).length + "</dd></div>" +
      "<div><dt>Trasy</dt><dd>" + db.routes.length + "</dd></div>" +
      "<div><dt>Sceny</dt><dd>" + withProd + "</dd></div>" +
      (shots ? "<div><dt>Kadry</dt><dd>" + shots.length + "</dd></div>" : "");
  }

  function buildProduction() {
    const box = $(".production");
    if (!box) return;
    const items = WM.store.db.locations.filter((l) => l.production && (l.production.scenes.length || l.production.shots.length));
    box.innerHTML = '<div class="ph"><h3>Kolejka produkcji</h3><p>Miejsca z przypisanymi scenami i ujęciami.</p></div>' +
      '<div class="prod-list">' + (items.length ? items.map((l) =>
        '<div class="prod-item" data-id="' + l.id + '">' +
          '<span class="dot"></span><div><h4>' + esc(l.name_pl) + "</h4>" +
          "<small>" + (l.production.scenes.join(", ") || "bez scen") + "</small></div>" +
          '<span class="meta">' + (l.production.shots.length || 0) + " sh</span></div>").join("")
        : '<p style="padding:.8rem;font-size:.75rem;color:var(--ink-3)">Brak przypisanych scen.</p>') +
      "</div>";
    $$(".prod-item", box).forEach((el) => el.addEventListener("click", () => openLocation(el.dataset.id)));
  }

  function buildTimeline() {
    const box = $(".timeline");
    if (!box) return;
    const route = WM.store.db.routes[0];
    box.innerHTML = route.stops.map((s, i) => {
      const l = WM.store.byId(s.locationId);
      return '<span class="tl-stop"><b>' + (i + 1) + "</b>" + esc(l ? l.name_pl : "") + "</span>" +
        (i < route.stops.length - 1 ? '<span class="tl-line"></span>' : "");
    }).join("");
  }

  function buildTabs() {
    const box = $(".tabs");
    if (!box) return;
    const routes = WM.store.db.routes.map((r) =>
      '<div class="route-card"><button type="button" class="route-btn" data-route="' + r.id + '">' +
        "<b>" + esc(r.name_pl) + "</b><small>" + esc(r.tag_pl) + "</small><small>" + esc(r.theme_pl) + "</small>" +
        '<span class="go">Pokaż na mapie →</span></button>' +
        '<button type="button" class="btn" data-start-tour="' + r.id + '">▶ CINEMATIC TOUR</button></div>').join("");
    box.innerHTML =
      '<div class="tabs-bar" role="tablist">' +
        '<button role="tab" aria-selected="true" data-tab="places">Miejsca</button>' +
        '<button role="tab" aria-selected="false" data-tab="prod">Produkcja</button>' +
        '<button role="tab" aria-selected="false" data-tab="routes">Trasy</button>' +
      "</div>" +
      '<div class="tabs-panel is-on" data-panel="places"><div id="tabsList"></div></div>' +
      '<div class="tabs-panel" data-panel="prod"><div id="tabsProd"></div></div>' +
      '<div class="tabs-panel" data-panel="routes"><div class="route-list">' + routes + "</div></div>";

    const list = $("#tabsList");
    list.innerHTML = WM.store.db.locations.slice(0, 18).map((l) =>
      '<article class="result-row" data-id="' + l.id + '"><span class="g">' + (l._cat.glyph || "·") + "</span>" +
      "<div><h4>" + esc(l.name_pl) + "</h4><small>" + esc(l.district) + "</small></div></article>").join("");
    $$(".result-row", list).forEach((el) => el.addEventListener("click", () => openLocation(el.dataset.id)));

    $("#tabsProd").innerHTML = WM.store.db.locations.filter((l) => l.production.scenes.length).slice(0, 12).map((l) =>
      '<article class="result-row" data-id="' + l.id + '"><span class="g">◉</span><div><h4>' + esc(l.name_pl) + "</h4>" +
      "<small>" + esc(l.production.scenes.join(", ")) + "</small></div></article>").join("");
    $$(".result-row", $("#tabsProd")).forEach((el) => el.addEventListener("click", () => openLocation(el.dataset.id)));

    $$(".tabs-bar button", box).forEach((b) => b.addEventListener("click", () => {
      $$(".tabs-bar button", box).forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
      $$(".tabs-panel", box).forEach((p) => p.classList.toggle("is-on", p.dataset.panel === b.dataset.tab));
    }));
    $$("[data-start-tour]", box).forEach((b) => b.addEventListener("click", () => startTour(b.dataset.startTour)));
    $$("[data-route]", box).forEach((b) => b.addEventListener("click", () => {
      const r = WM.store.db.routes.find((x) => x.id === b.dataset.route);
      const select = $("#routeSel");
      if (r && select) { select.value = r.id; select.dispatchEvent(new Event("change", { bubbles: true })); }
    }));
  }

  async function buildStrip() {
    const track = $("#stripTrack");
    if (!track) return;
    try {
      const res = await fetch("https://adrianmikigo-cloud.github.io/04/assets/data/shots.json", { cache: "force-cache" });
      if (!res.ok) throw 0;
      const data = await res.json();
      shots = (data.shots || []).filter((s) => s.webp);
      track.innerHTML = shots.slice(0, 14).map((s) =>
        '<a href="https://adrianmikigo-cloud.github.io/04/keyframes/index.html" title="' + esc(s.title_pl || s.title) + '">' +
        '<img src="../' + s.webp + '" alt="' + esc(s.title_pl || s.title) + '" loading="lazy">' +
        "<span>" + esc((s.title_pl || s.title || "").slice(0, 34)) + "</span></a>").join("");
      buildKPI();
    } catch (e) {
      track.innerHTML = '<p style="padding:.8rem;font-size:.72rem;color:var(--ink-3)">Kadry niedostępne w tym katalogu.</p>';
    }
  }

  /* ── przełączniki układu i motywu ──────────────────────────────────── */
  function buildSwitchers() {
    const seg = $("#layoutSwitch");
    seg.innerHTML = LAYOUTS.map((l) =>
      '<button type="button" data-layout="' + l.id + '" aria-pressed="' + (l.id === state.layout) + '" ' +
      'title="' + esc(l.name_pl) + " — " + esc(l.name) + '">' + l.label + "</button>").join("");
    $$("button", seg).forEach((b) => b.addEventListener("click", () => setLayout(b.dataset.layout)));

    const sw = $("#themeSwitch");
    sw.innerHTML = THEMES.map((t) =>
      '<button type="button" data-theme="' + t.id + '" aria-pressed="' + (t.id === state.theme) + '" ' +
      'title="' + esc(t.name_pl) + '" style="background:' + t.color + '">' +
      "<span>" + esc(t.name_pl) + "</span></button>").join("");
    $$("button", sw).forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.theme)));

    $("#layoutName").textContent = LAYOUTS.find((l) => l.id === state.layout).name;
    $("#themeName").textContent = THEMES.find((t) => t.id === state.theme).name_pl;
  }

  function setLayout(id) {
    if (!LAYOUTS.some((l) => l.id === id)) return;
    state.layout = id;
    document.documentElement.dataset.layout = id;
    $("#app").dataset.layout = id;
    $$("#layoutSwitch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.layout === id)));
    $("#layoutName").textContent = LAYOUTS.find((l) => l.id === id).name;
    buildRail();
    buildResults();
    buildProduction();
    buildTimeline();
    buildTabs();
    syncFilterUI();
    renderResults();
    persist();
    setTimeout(() => { map && map.map.invalidateSize(); }, 60);
    if (state.selected) openLocation(state.selected, { focus: false });
  }

  function setTheme(id) {
    if (!THEMES.some((t) => t.id === id)) return;
    state.theme = id;
    document.documentElement.dataset.theme = id;
    $$("#themeSwitch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === id)));
    $("#themeName").textContent = THEMES.find((t) => t.id === id).name_pl;
    map && map.setTheme(id);
    tourMap && tourMap.setTheme(id);
    persist();
  }

  function persist() {
    WM.store.prefs.write({ layout: state.layout, theme: state.theme });
  }

  /* ── wyszukiwarka ──────────────────────────────────────────────────── */
  function buildSearch() {
    const input = $("#q");
    const box = $("#searchResults");
    let active = -1;

    function render(q) {
      const res = WM.store.search(q);
      if (!q.trim()) { box.innerHTML = ""; active = -1; return; }
      const items = [];
      res.locations.forEach((l) => items.push({ type: "loc", l }));
      res.districts.forEach((d) => items.push({ type: "dist", d }));
      box.innerHTML = items.map((it, i) => {
        if (it.type === "loc") {
          const l = it.l;
          return '<div class="sr-item" data-i="' + i + '" data-id="' + l.id + '" data-kind="loc">' +
            '<span class="g">' + (l._cat.glyph || "·") + "</span>" +
            "<span>" + esc(l.name_pl) + "</span><small>" + esc(l.district) + "</small></div>";
        }
        return '<div class="sr-item" data-i="' + i + '" data-kind="dist" data-name="' + esc(it.d.name_pl) + '">' +
          '<span class="g">◈</span><span>' + esc(it.d.name_pl) + "</span><small>dzielnica · " + it.d.count + "</small></div>";
      }).join("");
      active = -1;
      $$(".sr-item", box).forEach((el) => el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        if (el.dataset.kind === "loc") pickLocation(el.dataset.id);
        else pickDistrict(el.dataset.name);
      }));
    }

    function pickLocation(id) {
      box.innerHTML = ""; input.value = "";
      openLocation(id, { focus: true });
    }
    function pickDistrict(name) {
      box.innerHTML = ""; input.value = "";
      state.district = name;
      $$(".rail button[data-district]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.district === name)));
      $$("#legend li[data-cat]").forEach((li) =>
      li.classList.toggle("is-off", state.categories.size > 0 && !state.categories.has(li.dataset.cat)));
    const sel = $("#districtSel"); if (sel) sel.value = name;
      renderResults(); map && map.render(); map && map.fitAll();
      toast("Dzielnica: " + name);
    }

    input.addEventListener("input", () => render(input.value));
    input.addEventListener("keydown", (e) => {
      const rows = $$(".sr-item", box);
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(active + 1, rows.length - 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(active - 1, 0); }
      else if (e.key === "Enter") {
        e.preventDefault();
        if (rows[active]) rows[active].dispatchEvent(new MouseEvent("mousedown"));
        else if (WM.store.db) {
          const first = filtered()[0];
          if (first) pickLocation(first.id);
        }
        return;
      } else if (e.key === "Escape") { box.innerHTML = ""; input.value = ""; return; }
      rows.forEach((r, i) => r.classList.toggle("is-active", i === active));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search")) box.innerHTML = "";
    });
  }

  let toastT = null;
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2800);
  }

  /* ── start ─────────────────────────────────────────────────────────── */
  async function boot() {
    const prefs = WM.store.prefs.read();
    if (prefs.theme && THEMES.some((t) => t.id === prefs.theme)) state.theme = prefs.theme;
    if (prefs.layout && LAYOUTS.some((l) => l.id === prefs.layout)) state.layout = prefs.layout;

    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.layout = state.layout;
    $("#app").dataset.layout = state.layout;

    let db;
    try {
      db = await WM.store.init();
    } catch (err) {
      const box = $("#resultsBody") || $("#results");
      if (box) box.innerHTML = '<p class="empty" style="color:var(--bad)">Nie udało się wczytać danych: ' + esc(err.message) + "</p>";
      console.error(err);
      return;
    }

    buildSwitchers();
    buildSearch();
    buildRail();
    buildResults();
    buildProduction();
    buildTimeline();
    buildTabs();
    buildLegend();
    buildGrid();
    buildKPI();
    buildStrip();
    try {
      const res = await fetch("data/media.json", { cache: "force-cache" });
      if (res.ok) state.media = (await res.json()).items || [];
    } catch (e) { state.media = null; }
    // The published CITY REBORN catalogue: plates anchored at a place are shown
    // in that place's card. A failed fetch only means "no plates", never a crash.
    try {
      const res = await fetch("https://adrianmikigo-cloud.github.io/04/city-reborn/data/catalog.json", { cache: "no-cache" });
      if (res.ok) {
        const catalog = await res.json();
        state.cityReborn = (catalog.plates || []).filter((p) => p.mapPlace);
      }
    } catch (e) { state.cityReborn = []; }
    renderResults();

    try {
      map = new WM.MapView($("#map"), { filter: matches });
      map.setData(db.locations);
      map.map.fitBounds([
        [db.city.bounds.southWest[0], db.city.bounds.southWest[1]],
        [db.city.bounds.northEast[0], db.city.bounds.northEast[1]],
      ], { padding: [24, 24] });
    } catch (err) {
      // Awaria mapy nie może zostawić pustego ekranu — pokazujemy przyczynę.
      console.error("[WARSAW MAP] inicjalizacja mapy nie powiodła się:", err);
      const note = $("#mapNote");
      if (note) {
        note.innerHTML = "<b>BŁĄD MAPY</b> " + esc(err.message) +
          " — odśwież stronę (Ctrl+Shift+R). Lista miejsc poniżej nadal działa.";
        note.classList.add("show");
      }
      map = null;
    }

    initCustomRoute();
    if (map) $("#mapNote").innerHTML = "<b>MAPA</b> " + db.locations.length + " miejsc · " + db.routes.length + " trasy";

    // statystyki w stopce
    const foot = $(".foot");
    if (foot) {
      $(".foot-count", foot).textContent = db.locations.length + " miejsc";
    }

    // events globalne
    $("#descentStop").addEventListener("click", () => map && map.stopDescent());
    $("#zoomIn") && $("#zoomIn").addEventListener("click", () => { if (map) { map.stopDescent(); map.map.zoomIn(); } });
    $("#zoomOut") && $("#zoomOut").addEventListener("click", () => { if (map) { map.stopDescent(); map.map.zoomOut(); } });
    $("#fitBtn") && $("#fitBtn").addEventListener("click", () => map && map.fitAll());

    // Zrzut samej mapy. Renderuje podkład, granice, rzekę, pinezki i skalę na
    // canvasie (js/map-export.js) — bez topbaru, szyny, wyników i panelu miejsca.
    const shotBtn = $("#shotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", async () => {
        if (!map || !map.tiles) { toast("Mapa jeszcze się ładuje — spróbuj za chwilę"); return; }
        if (!WM.MapExporter) { toast("Brak modułu eksportu mapy"); return; }
        const label = shotBtn.textContent;
        shotBtn.disabled = true;
        shotBtn.textContent = "…";
        try {
          const out = await new WM.MapExporter(map).download();
          const mb = (out.bytes / 1048576).toFixed(2);
          toast(`Zapisano ${out.name} — ${mb} MB` + (out.failed ? ` (${out.failed} kafelków nie wgrano)` : ""));
        } catch (err) {
          console.error("[WARSAW MAP] eksport mapy:", err);
          toast("Nie udało się zapisać mapy: " + err.message);
        } finally {
          shotBtn.disabled = false;
          shotBtn.textContent = label;
        }
      });
    }
    $("#fictionBtn") && $("#fictionBtn").addEventListener("click", (e) => {
      const b = e.currentTarget;
      const on = b.getAttribute("aria-pressed") === "true";
      b.setAttribute("aria-pressed", String(!on));
      state.showFiction = !on;
      syncFilterUI(); renderResults(); map && map.render();
      toast(on ? "Ukryto miejsca fikcyjne" : "Pokazano miejsca fikcyjne");
    });
    $("#tourBtn") && $("#tourBtn").addEventListener("click", () => {
      const sel = $("#routeSel");
      if (state.customRouteShown && state.customRoute.length >= 2) { startTour(customRouteData()); return; }
      const picked = sel && sel.value ? WM.store.db.routes.find((r) => r.id === sel.value) : null;
      startTour((picked || WM.store.db.routes[0]).id);
    });

    // Preferencja dotyczy tylko głównej mapy, nie osobnego Cinematic Tour.
    const overlayToggle = $("#overlayToggle");
    if (overlayToggle && map) {
      let visible = true;
      try { visible = localStorage.getItem("wm.overlays") !== "off"; } catch (e) { /* domyślnie pokazuj */ }
      const syncOverlays = () => {
        map.setOverlaysVisible(visible);
        overlayToggle.setAttribute("aria-pressed", String(visible));
        overlayToggle.title = visible ? "Ukryj oznaczenia atlasu" : "Pokaż oznaczenia atlasu";
      };
      syncOverlays();
      overlayToggle.addEventListener("click", () => {
        visible = !visible;
        syncOverlays();
        try { localStorage.setItem("wm.overlays", visible ? "on" : "off"); } catch (e) { /* ignore */ }
        toast(visible ? "Oznaczenia atlasu widoczne" : "Oznaczenia atlasu ukryte; napisy podkładu pozostają");
      });
    }

    // podkład mapy: satelita (zdjęcia lotnicze, bez klucza) / wektor / noc
    const baseSwitch = $("#baseSwitch");
    const syncBase = (id) => {
      $$("#baseSwitch [data-base]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.base === id));
      });
    };
    if (baseSwitch && map) {
      map.onBaseChange = syncBase;
      syncBase(map.base);
      baseSwitch.addEventListener("click", (e) => {
        const b = e.target.closest("[data-base]");
        if (!b || !map) return;
        map.setBase(b.dataset.base);
      });
    }

    // kolor kinowy podkładu: winieta + redukcja nasycenia zdjęć
    const gradeBtn = $("#gradeBtn");
    if (gradeBtn) {
      const syncGrade = (on) => {
        gradeBtn.setAttribute("aria-pressed", String(on));
        document.documentElement.dataset.grade = on ? "on" : "off";
      };
      syncGrade(gradeBtn.getAttribute("aria-pressed") === "true");
      gradeBtn.addEventListener("click", () => {
        const on = gradeBtn.getAttribute("aria-pressed") !== "true";
        syncGrade(on);
        toast(on ? "Kolor kinowy podkładu: włączony" : "Kolor kinowy podkładu: wyłączony");
      });
    }
    $("#routeInfoClose").addEventListener("click", () => {
      $("#routeInfo").hidden = true; $("#routeInfoOpen").hidden = false; $("#routeInfoOpen").focus();
    });
    $("#routeInfoOpen").addEventListener("click", () => {
      if (!$("#routeSel").value && !state.customRouteShown) return;
      $("#routeInfo").hidden = false; $("#routeInfoOpen").hidden = true; $("#routeInfoClose").focus();
    });
    $("#routeInfoStops").addEventListener("click", (e) => {
      const button = e.target.closest("button[data-route-location]");
      if (!button || !WM.store.byId(button.dataset.routeLocation)) return;
      openLocation(button.dataset.routeLocation, { focus: true });
      const heading = $("#detail .detail-body h2");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
    const sel = $("#routeSel");
    if (sel) {
      sel.innerHTML = '<option value="">Trasa: brak</option>' +
        WM.store.db.routes.map((r) =>
          '<option value="' + r.id + '">' + esc(r.name_pl) + " (" + r.stops.length + ")</option>").join("");
      sel.addEventListener("change", () => {
        const r = WM.store.db.routes.find((x) => x.id === sel.value);
        state.customRouteShown = false;
        $("#gpxBtn").disabled = !r;
        $("#gpxNote").hidden = !r;
        renderRouteInfo(r, !!r);
        if (state.selected && $("#detail").classList.contains("is-open")) openLocation(state.selected, { focus: false });
        if (!r) { map && map.clearRoute(); return; }
        map && map.showRoute(r);
        toast("Trasa: " + r.name_pl);
      });
    }
    $("#gpxBtn").addEventListener("click", () => {
      const route = WM.store.db.routes.find((r) => r.id === sel.value);
      if (!route) return;
      downloadGPX(route, "warsaw-map-" + route.id + ".gpx");
    });
    $("#tourClose").addEventListener("click", stopTour);
    $("#tourPrev").addEventListener("click", () => { tourStep(state.tour.idx - 1); scheduleTour(); });
    $("#tourNext").addEventListener("click", () => { tourStep(state.tour.idx + 1); scheduleTour(); });
    $("#tourPlay").addEventListener("click", () => {
      state.tour.playing = !state.tour.playing;
      $("#tourPlay").textContent = state.tour.playing ? "Pauza" : "Graj";
      if (state.tour.playing) scheduleTour(); else clearTimeout(state.tour.timer);
    });
    $("#presentClose").addEventListener("click", closePresent);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { if (map) map.stopDescent(); if (!$("#customRoute").hidden) { $("#customRouteClose").click(); return; } closeDetail(); closePresent(); stopTour(); }
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault(); $("#q").focus();
      }
      if (e.key === "t" && !/input|textarea|select/i.test(document.activeElement.tagName) && WM.store.db.routes[0]) {
        startTour(WM.store.db.routes[0].id);
      }
    });

    /* Deep link z innych modułów (FIVE VOICES, CITY REBORN):
       warsaw-map/?place=<id> albo #<id> otwiera kartę miejsca od razu. */
    const deepLink = new URLSearchParams(location.search).get("place") || location.hash.replace(/^#/, "");
    if (deepLink && WM.store.byId(deepLink)) openLocation(deepLink);

    if (!state.selected) {
      const d = $("#detail");
      d.innerHTML = '<div class="detail-empty"><div><div class="g">◈</div>' +
        "Wybierz miejsce na mapie lub na liście,<br>albo wyszukaj ulicę powyżej.</div></div>";
    }

    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (hash.get("loc")) openLocation(hash.get("loc"), { focus: true });

    if (WM.store.errors.length) {
      toast("Ostrzeżenie danych: " + WM.store.errors.length + " — szczegóły w konsoli");
    }
  }

  WM.ui = {
    openLocation,
    closeDetail,
    present,
    startTour,
    stopTour,
    toast,
    state,
    routeGPX,
    placeURL,
    routeShareURL,
    parseSharedRoute,
    previewSharedRoute,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
