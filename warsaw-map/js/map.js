/* ============================================================================
   WARSAW MAP — warstwa mapy
   Leaflet 1.9.4 (lokalnie w assets/vendor/leaflet). Podkład: zdjęcia lotnicze
   Esri World Imagery (bez klucza API), z automatycznym fallbackiem na CARTO,
   OSM i wektor. Własne markery, klastrowanie w JS, trasy.
   Ujawnia window.WM.MapView.
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const L = window.L;

  /* Podkłady mapy — wszystkie bez klucza API.
     „satellite” to zdjęcia lotnicze Esri World Imagery (Maxar / Earthstar);
     to legalne, publiczne źródło kafelków z wymaganą atrybucją.
     „vector” nie potrzebuje sieci — rysuje granice dzielnic z repo. */
  const BASES = [
    {
      id: "satellite",
      name: "Satelita",
      note: "Podkład: zdjęcia lotnicze Esri · Maxar — bez klucza API",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      opts: {
        maxZoom: 19,
        maxNativeZoom: 19,
        attribution: 'Zdjęcia lotnicze: <a href="https://www.esri.com/">Esri</a>, Maxar, ' +
          'Earthstar Geographics, GIS User Community',
      },
    },
    {
      id: "vector",
      name: "Wektor",
      note: "Podkład wektorowy — granice dzielnic z repo, bez sieci i bez klucza",
      url: null,
    },
    {
      id: "night",
      name: "Noc",
      note: "Noc: ciemna mapa CARTO w stylizacji Arcane — widok 2D, bez klucza API",
      url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{y}{r}.png",
      opts: { maxZoom: 19, subdomains: "abcd", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
    },
    {
      id: "relief",
      name: "Relief",
      note: "Relief: cieniowana mapa topograficzna Esri — płaski podkład, nie model 3D",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      opts: { maxZoom: 19, maxNativeZoom: 19, attribution: 'Mapa topograficzna: <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, USGS, OpenStreetMap contributors, GIS User Community' },
    },
    {
      id: "arcane",
      name: "Arcane",
      note: "Arcane: artystyczny filtr kolorów na ciemnej mapie CARTO — widok 2D",
      url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      opts: { maxZoom: 19, subdomains: "abcd", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
    },
    {
      id: "oil",
      name: "Oil",
      note: "Oil: malarska stylizacja zdjęć Esri — filtr 2D, nie obraz olejny ani model 3D",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      opts: { maxZoom: 19, maxNativeZoom: 19, attribution: 'Zdjęcia lotnicze: <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics, GIS User Community' },
    },
    {
      id: "retro",
      name: "Retro",
      note: "Retro: współczesna mapa CARTO w stylu starego papieru — nie mapa historyczna",
      url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      opts: { maxZoom: 19, subdomains: "abcd", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
    },
    {
      id: "osm",
      name: "OSM",
      note: "Podkład: OpenStreetMap — bez klucza API",
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      opts: { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
    },
  ];
  // Kreskówkowa kolorystyka zdjęć Oil bez zastępowania oryginalnego widoku.
  const oilBase = BASES.find((b) => b.id === "oil");
  BASES.push({
    id: "oil-cartoon", name: "Oil Kreskówka", url: oilBase.url,
    opts: Object.assign({}, oilBase.opts),
    note: "Oil Kreskówka: kolorowy filtr na zdjęciach Esri, nie osobno rysowana mapa",
  });
  // Nowe warianty nie zastępują wcześniejszych podkładów. Każdy korzysta
  // z tego samego cieniowanego podkładu i atrybucji co Relief.
  const reliefBase = BASES.find((b) => b.id === "relief");
  [
    ["relief-arcane", "Relief Arcane"],
    ["relief-oil", "Relief Oil"],
    ["relief-noir", "Relief Noir"],
    ["relief-copper", "Relief Miedź"],
    ["relief-ocean", "Relief Ocean"],
    ["relief-pastel", "Relief Pastel"],
  ].forEach(([id, name]) => BASES.push({
    id, name, url: reliefBase.url, opts: Object.assign({}, reliefBase.opts),
    note: name + ": filtr na cieniowanej mapie Esri — widok 2D, nie model 3D",
  }));
  // kolejność awaryjnego przełączania, gdy kafelki danego podkładu nie odpowiadają
  const FALLBACK = ["satellite", "night", "osm", "vector"];

  function pinIcon(cat, opts) {
    const o = opts || {};
    const cls = "wm-marker" + (o.fiction ? " is-fiction" : "") + (o.active ? " is-active" : "");
    const glyph = (cat && cat.glyph) || "•";
    return L.divIcon({
      className: cls,
      html: '<div class="wm-pin"><span>' + glyph + "</span></div>",
      iconSize: [28, 28],
      iconAnchor: [14, 26],
      popupAnchor: [0, -24],
    });
  }

  class MapView {
    constructor(el, opts) {
      this.el = el;
      this.opts = opts || {};
      this.markers = new Map();
      this.layer = L.layerGroup();
      this.routeLayer = L.layerGroup();
      this.tileErrors = 0;
      this.tilesOk = false;
      this.active = null;
      this.districtLayer = null;
      this.districtHalo = null;
      // podkład zapamiętany z poprzedniej wizyty; domyślnie zdjęcia lotnicze
      this.base = "satellite";
      try {
        const saved = localStorage.getItem("wm.base");
        if (BASES.some((b) => b.id === saved)) this.base = saved;
      } catch (e) { /* localStorage bywa zablokowany — zostaje podkład domyślny */ }

      const center = (WM.store.db && WM.store.db.city.center) || [52.2297, 21.0122];
      this.map = L.map(el, {
        center,
        zoom: 12,
        zoomControl: false,
        attributionControl: true,
        preferCanvas: false,
        scrollWheelZoom: true,
      });
      this.vector = L.layerGroup().addTo(this.map);
      this.labels = L.layerGroup().addTo(this.map);
      this.layer.addTo(this.map);
      this.routeLayer.addTo(this.map);
      this.overlaysVisible = true;
      this._initGrade();
      L.control.scale({ imperial: false, position: "bottomright" }).addTo(this.map);

      this.map.on("moveend zoomend", () => this._debouncedRender());
      this._cancelDescentInput = () => this.stopDescent();
      this.el.addEventListener("pointerdown", this._cancelDescentInput);
      this.el.addEventListener("wheel", this._cancelDescentInput, { passive: true });
      this.map.on("dragstart", this._cancelDescentInput);
      this.map.on("popupopen", (e) => {
        const btn = e.popup.getElement().querySelector("[data-open]");
        if (btn) btn.addEventListener("click", () => WM.ui && WM.ui.openLocation(btn.getAttribute("data-open")));
      });

      this.setBase(this.base, true);
      this._loadDistricts();
      this._applyTheme((document.documentElement.dataset.theme) || "midnight");
      const startCfg = BASES.find((b) => b.id === this.base) || BASES[0];
      this._note(startCfg.note, 4200);
    }

    // Ukrywamy wyłącznie warstwy atlasu; kafelki i ich atrybucja pozostają.
    setOverlaysVisible(visible) {
      this.overlaysVisible = !!visible;
      [this.vector, this.labels, this.layer, this.routeLayer].forEach((layer) => {
        if (this.overlaysVisible) layer.addTo(this.map);
        else this.map.removeLayer(layer);
      });
      if (!this.overlaysVisible) this.map.closePopup();
    }

    /* ── winieta / kolor kinowy podkładu ─────────────────────────────── */
    _initGrade() {
      // osobny pane między kafelkami (200) a wektorami (400) — winieta nie
      // przygasza znaczników ani konturów dzielnic
      const pane = this.map.createPane("wm-grade");
      pane.style.zIndex = 350;
      pane.style.pointerEvents = "none";
      const g = document.createElement("div");
      g.className = "wm-grade";
      pane.appendChild(g);
    }

    /* ── granice dzielnic (działają bez sieci i bez klucza) ────────── */
    _colors() {
      const cs = getComputedStyle(document.documentElement);
      const v = (n, fb) => (cs.getPropertyValue(n) || "").trim() || fb;
      return { accent: v("--accent", "#d4a44c"), ink: v("--ink-3", "#8b867c"),
               panel: v("--panel", "#11141a") };
    }

    _styleVector(feature) {
      const c = this._colors();
      const vector = this.base === "vector";
      const n = feature && feature.__wmIndex != null ? feature.__wmIndex : 0;
      return {
        color: c.accent,
        weight: vector ? 1.2 : 1.3,
        opacity: vector ? 0.9 : 0.85,
        fillColor: c.accent,
        // naprzemienne wypełnienie — dzielnice czytelnie się rozdzielają
        fillOpacity: vector ? (n % 2 ? 0.1 : 0.05) : 0.0,
        fillRule: "evenodd",
      };
    }

    /** Ciemna obwódka pod złotą linią — kontury dzielnic czytelne na zdjęciach. */
    _styleHalo() {
      const on = this.base !== "vector";
      return { color: "#06080c", weight: on ? 4.5 : 0, opacity: on ? 0.5 : 0, fill: false };
    }

    /** Rzeka tylko na podkładzie wektorowym — na zdjęciach widać prawdziwą Wisłę. */
    _styleRiver() {
      const on = this.base === "vector";
      return { color: "#3f7fa6", weight: on ? 7 : 0, opacity: on ? 0.5 : 0, lineCap: "round", lineJoin: "round" };
    }

    _syncVectorStyles() {
      if (this.districtLayer) this.districtLayer.setStyle((f) => this._styleVector(f));
      if (this.districtHalo) this.districtHalo.setStyle(() => this._styleHalo());
      if (this.riverLayer) this.riverLayer.setStyle(() => this._styleRiver());
    }

    async _loadDistricts() {
      try {
        const [resDistricts, resRiver] = await Promise.all([
          fetch("data/warszawa-dzielnice.geojson", { cache: "force-cache" }),
          fetch("data/wisla.geojson", { cache: "force-cache" }),
        ]);
        if (!resDistricts.ok) throw new Error("dzielnice: HTTP " + resDistricts.status);
        const gj = await resDistricts.json();
        this.districtsGeo = gj;

        // rzeka pod dzielnicami — czytelny punkt orientacyjny bez kafelków
        if (resRiver.ok) {
          const river = await resRiver.json();
          this.riverLayer = L.geoJSON(river, {
            style: () => this._styleRiver(),
            interactive: false,
            pane: "overlayPane",
          }).addTo(this.vector);
        }

        gj.features.forEach((f, i) => { f.__wmIndex = i; });
        // najpierw ciemna obwódka, potem złota linia — czytelność na zdjęciach
        this.districtHalo = L.geoJSON(gj, {
          style: () => this._styleHalo(),
          interactive: false,
          pane: "overlayPane",
        }).addTo(this.vector);
        this.districtLayer = L.geoJSON(gj, {
          style: (f) => this._styleVector(f),
          pane: "overlayPane",
          onEachFeature: (f, layer) => {
            const name = f.properties && f.properties.name;
            if (!name || name === "Warszawa") return;
            layer.bindTooltip(name, { sticky: true, className: "wm-district-tip" });
            layer.on("click", () => {
              const b = layer.getBounds();
              if (b && b.isValid()) this.map.fitBounds(b, { padding: [24, 24], maxZoom: 13 });
            });
          },
        }).addTo(this.vector);
        this._drawLabels();
        this._syncVectorStyles();
      } catch (err) {
        console.warn("[WARSAW MAP] granice dzielnic niedostępne:", err.message);
      }
    }

    _drawLabels() {
      const c = this._colors();
      const feats = (this.districtsGeo && this.districtsGeo.features) || [];
      this.labels.clearLayers();
      feats.forEach((f) => {
        const name = f.properties && f.properties.name;
        if (!name || name === "Warszawa") return;
        const geom = f.geometry;
        if (!geom || !geom.coordinates) return;
        // środek największego pierścienia — wystarczy do etykiety
        let best = null, bestLen = 0;
        const rings = (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates).flat();
        rings.forEach((ring) => {
          if (ring.length > bestLen) { best = ring; bestLen = ring.length; }
        });
        if (!best) return;
        let lat = 0, lng = 0;
        best.forEach((pt) => { lat += pt[1]; lng += pt[0]; });
        lat /= best.length; lng /= best.length;
        const icon = L.divIcon({
          className: "wm-district-label",
          html: "<span>" + name + "</span>",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        L.marker([lat, lng], { icon, interactive: false, keyboard: false }).addTo(this.labels);
      });
    }

    /** Ustawia podkład mapy: "satellite" | "vector" | "night" | "osm".
        `persist=false` przy przełączeniu awaryjnym — nie zapisujemy go na stałe. */
    setBase(id, silent, persist) {
      const cfg = BASES.find((b) => b.id === id) || BASES[0];
      const changed = cfg.id !== this.base;
      this.base = cfg.id;
      this.tileErrors = 0;
      this.tilesOk = false;
      this.el.classList.remove(...BASES.map((b) => "base-" + b.id));
      this.el.classList.add("base-" + cfg.id);
      this.el.classList.toggle("is-offline", cfg.id === "vector");
      this._mountTiles();
      this._syncVectorStyles();
      if (persist !== false) {
        try { localStorage.setItem("wm.base", cfg.id); } catch (e) { /* ignore */ }
      }
      if (this.onBaseChange) this.onBaseChange(cfg.id);
      if (!silent && changed) this._note(cfg.note, 3000);
      return cfg.id;
    }

    /** Wsteczna zgodność: offline = podkład wektorowy, online = satelita. */
    setOffline(on, silent) {
      return this.setBase(on ? "vector" : "satellite", silent);
    }

    /* ── kafelki + fallback ─────────────────────────────────────────── */
    _applyTheme() {
      // motyw zmienia tylko kolory wektorów; podkład wybiera użytkownik
      this.tileErrors = 0;
      this._syncVectorStyles();
    }

    _mountTiles() {
      if (this.tiles) { this.map.removeLayer(this.tiles); this.tiles = null; }
      const cfg = BASES.find((b) => b.id === this.base) || BASES[0];
      if (!cfg.url) return;                     // wektor — bez kafelków
      // crossOrigin: bez tego canvas staje się "tainted" i eksport mapy
      // (js/map-export.js) nie może odczytać pikseli (SecurityError).
      this.tiles = L.tileLayer(cfg.url, Object.assign(
        { detectRetina: false, crossOrigin: "anonymous" }, cfg.opts));
      this.tiles.on("tileerror", () => this._onTileError());
      this.tiles.on("tileload", () => this._onTileLoad());
      this.tiles.addTo(this.map);
    }

    _onTileLoad() {
      if (this.tilesOk) return;
      this.tilesOk = true;
      const box = this.el.parentElement;
      if (box) box.classList.remove("tiles-failed");
      this.el.classList.remove("leaflet-tiles-failed");
    }

    _onTileError() {
      if (this.base === "vector") return;      // stare żądania po przełączeniu ignorujemy
      this.tileErrors++;
      if (this.tileErrors < 6) return;
      // padnięty podkład → następny z listy awaryjnej; ostatni to wektor z repo
      const i = FALLBACK.indexOf(this.base);
      if (i < 0) {
        this.setBase("night", true, false);
        this._note("Podkład artystyczny niedostępny — przełączono na mapę nocną", 3600);
        return;
      }
      if (i >= 0 && i < FALLBACK.length - 1) {
        const next = FALLBACK[i + 1];
        this.setBase(next, true, false);
        this._note("Podkład „" + (BASES.find((b) => b.id === next) || {}).name +
          "” — zdjęcia niedostępne", 3600);
      } else {
        this._fail();
      }
    }

    _fail() {
      const box = this.el.parentElement;
      if (box) box.classList.add("tiles-failed");
      this.el.classList.add("leaflet-tiles-failed");
      if (this.base !== "vector") this.setBase("vector", true, false);
      this._note("Podkład niedostępny — pracuję na granicach dzielnic z repo (bez klucza API)", 9000);
    }

    _note(text, ms) {
      const box = this.el.parentElement && this.el.parentElement.querySelector(".map-note");
      if (!box) return;
      box.innerHTML = "<b>MAPA</b> " + text;
      box.classList.add("show");
      clearTimeout(this._noteT);
      this._noteT = setTimeout(() => box.classList.remove("show"), ms || 3000);
    }

    /* ── markery ────────────────────────────────────────────────────── */
    setData(list) {
      this.data = list;
      this.render();
    }

    _debouncedRender() {
      clearTimeout(this._rt);
      this._rt = setTimeout(() => this.render(), 90);
    }

    render() {
      const list = (this.data || []).filter((l) => !this.opts.filter || this.opts.filter(l));
      this.layer.clearLayers();
      this.markers.clear();
      const z = this.map.getZoom();
      const cluster = z < 15;

      if (cluster) {
        const cells = new Map();
        list.forEach((l) => {
          const p = this.map.latLngToContainerPoint([l.lat, l.lng]);
          const key = Math.round(p.x / 54) + "|" + Math.round(p.y / 54);
          if (!cells.has(key)) cells.set(key, { items: [], lat: 0, lng: 0 });
          const c = cells.get(key);
          c.items.push(l); c.lat += l.lat; c.lng += l.lng;
        });
        cells.forEach((c) => {
          const lat = c.lat / c.items.length, lng = c.lng / c.items.length;
          if (c.items.length === 1) { this._add(c.items[0]); return; }
          const icon = L.divIcon({ className: "wm-cluster", html: "<div>" + c.items.length + "</div>", iconSize: [34, 34], iconAnchor: [17, 17] });
          const m = L.marker([lat, lng], { icon });
          m.on("click", () => this.map.setView([lat, lng], Math.min(z + 2, 16), { animate: true }));
          m.addTo(this.layer);
        });
      } else {
        list.forEach((l) => this._add(l));
      }
      this._syncActive();
    }

    _add(l) {
      const cat = l._cat || {};
      const m = L.marker([l.lat, l.lng], {
        icon: pinIcon(cat, { fiction: l.precision === "fiction" }),
        title: l.name_pl,
        riseOnHover: true,
      });
      m.on("click", () => {
        WM.ui && WM.ui.openLocation(l.id, { fromMap: true });
        this.setActive(l.id);
      });
      m.bindPopup(this._popup(l), { closeButton: true, minWidth: 220, maxWidth: 240 });
      m.addTo(this.layer);
      this.markers.set(l.id, m);
    }

    _popup(l) {
      const cat = l._cat || {};
      const img = l.image ? '<img src="' + l.image + '" alt="" style="width:100%;height:92px;object-fit:cover">' : "";
      return '<div class="pp">' + img +
        '<span class="cat">' + (cat.glyph || "") + " " + (cat.name_pl || "") + (l.precision === "fiction" ? " · fikcja" : "") + "</span>" +
        "<h4>" + l.name_pl + "</h4>" +
        "<p>" + (l.address_pl || "") + " · " + (l.district || "") + "</p>" +
        '<button type="button" data-open="' + l.id + '">Otwórz kartę miejsca</button>' +
        "</div>";
    }

    setActive(id) {
      this.active = id;
      this.markers.forEach((m, mid) => {
        const el = m.getElement();
        if (el) el.classList.toggle("is-active", mid === id);
      });
    }

    _syncActive() {
      if (!this.active) return;
      this.setActive(this.active);
    }

    /* ── trasy ──────────────────────────────────────────────────────── */
    showRoute(route) {
      this.routeLayer.clearLayers();
      if (!route) return;
      const pts = route.stops.map((s) => {
        const l = WM.store.byId(s.locationId);
        return l ? [l.lat, l.lng] : null;
      }).filter(Boolean);
      if (pts.length > 1) {
        L.polyline(pts, {
          color: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#d4a44c",
          weight: 2.5, opacity: .85, dashArray: "6 8", lineCap: "round",
        }).addTo(this.routeLayer);
      }
      route.stops.forEach((s, i) => {
        const l = WM.store.byId(s.locationId);
        if (!l) return;
        const icon = L.divIcon({
          className: "wm-cluster",
          html: "<div>" + (i + 1) + "</div>",
          iconSize: [26, 26], iconAnchor: [13, 13],
        });
        L.marker([l.lat, l.lng], { icon }).addTo(this.routeLayer)
          .bindPopup('<div class="pp"><span class="cat">Przystanek ' + (i + 1) + " · " + route.name_pl + "</span><h4>" + l.name_pl + "</h4><p>" + (s.note_pl || "") + "</p></div>");
      });
      const bounds = L.latLngBounds(pts);
      this.map.fitBounds(bounds, { padding: [56, 56], maxZoom: 13 });
    }

    clearRoute() { this.routeLayer.clearLayers(); }

    flyTo(l, zoom) {
      this.stopDescent();
      this.map.flyTo([l.lat, l.lng], zoom || 15, { duration: 1.1 });
    }

    // Pozorna wysokość to wyłącznie zoom płaskiej mapy Leaflet, nie kamera 3D.
    descendTo(l, onEnd) {
      this.stopDescent();
      this.map.stop();
      const target = [l.lat, l.lng];
      const max = Math.min(19, this.map.getMaxZoom());
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        this.map.setView(target, max, { animate: false });
        if (onEnd) onEnd();
        return false;
      }
      this.map.setView(target, Math.min(9, max), { animate: false });
      this._descentEnd = () => {
        this._descentEnd = null;
        if (onEnd) onEnd();
      };
      this.map.once("moveend", this._descentEnd);
      this.map.flyTo(target, max, { duration: 16, easeLinearity: 0.25 });
      return true;
    }

    stopDescent() {
      if (!this._descentEnd || !this.map) return;
      const done = this._descentEnd;
      this.map.off("moveend", done);
      this._descentEnd = null;
      this.map.stop();
      done();
    }

    fitAll() {
      this.stopDescent();
      const list = (this.data || []).filter((l) => !this.opts.filter || this.opts.filter(l));
      if (!list.length) return;
      this.map.fitBounds(L.latLngBounds(list.map((l) => [l.lat, l.lng])), { padding: [48, 48], maxZoom: 13 });
    }

    setTheme(theme) {
      this._applyTheme(theme);
      if (this.districtLayer) this.districtLayer.setStyle((f) => this._styleVector(f));
      if (this.riverLayer) this.riverLayer.setStyle(this._styleRiver());
      if (this.labels) this.labels.eachLayer((l) => { const el = l.getElement && l.getElement(); if (el) el.style.color = ""; });
    }

    destroy() {
      this.stopDescent();
      this.el.removeEventListener("pointerdown", this._cancelDescentInput);
      this.el.removeEventListener("wheel", this._cancelDescentInput);
      if (this.map) { this.map.remove(); this.map = null; }
    }
  }

  WM.MapView = MapView;
  WM.BASES = BASES;
})();
