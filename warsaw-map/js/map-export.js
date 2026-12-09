/* WARSAW MAP — eksport kadru mapy do PNG (bez UI).
 *
 * Przycisk w narzędziach mapy ma oddać *samą mapę*: podkład, granice dzielnic,
 * rzekę, pinezki miejsc i skalę. Bez topbaru, szyny kategorii, listy wyników,
 * panelu miejsca i bez własnych elementów sterujących Leafleta.
 *
 * Dlaczego własny render, a nie `html2canvas` ani sklejanie <img> z kafelków:
 *
 *   1. Pinezki to `L.divIcon` (DOM), a granice dzielnic rysuje SVG Leafleta.
 *      `toDataURL()` na kontenerze kafelków zwróciłby sam podkład — bez miejsc.
 *   2. Kafelki są z różnych domen, o ile nie mają `crossOrigin`. Bez tego
 *      canvas staje się „tainted" i `toDataURL()` rzuca SecurityError.
 *      Dlatego warstwa kafelków dostaje `crossOrigin: 'anonymous'` (i tak
 *      potrzebne jest CORS, gdyby ktoś chciał inne operacje na obrazie).
 *   3. Sklejanie kafelków <img> nie zna projekcji: przy `maxNativeZoom`
 *      Leaflet skaluje kafelki, więc trzeba by odtwarzać jego matematykę.
 *      `map.project()` daje dokładnie te same współrzędne, których używa Leaflet.
 *
 * Render jest dwuetapowy i asynchroniczny: rysowanie podkładu czeka na
 * zdekodowanie obrazów, a dopiero potem rysowane są wektory i pinezki, żeby
 * nigdy nie wylądowały pod kafelkami.
 */
(() => {
  const WM = (window.WM = window.WM || {});

  /** Rozmiar kadru: piksele CSS mapy × skalowanie (retina = czytelny tekst). */
  const SCALE = 2;
  const PIN_RADIUS = 13;

  function decode(img) {
    if (typeof img.decode === "function") return img.decode().catch(() => {});
    return Promise.resolve();
  }

  function loadImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  /** Kolor z motywu, z sensownym fallbackiem gdy zmienna nie jest ustawiona. */
  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, fb) => (cs.getPropertyValue(n) || "").trim() || fb;
    return {
      accent: v("--accent", "#d4a44c"),
      ink: v("--ink-2", "#e8e3d8"),
      panel: v("--panel", "#11141a"),
      mapBg: v("--map-bg", "#0b0e14"),
    };
  }

  class MapExporter {
    /**
     * @param {object} view instancja WM.MapView, która już ma dane i podkład
     */
    constructor(view) {
      this.view = view;
    }

    get map() {
      return this.view && this.view.map;
    }

    /** Czy podkład jest w ogóle wgrany — bez tego nie ma czego eksportować. */
    ready() {
      return Boolean(this.map && this.view.tiles);
    }

    /** Lista kafelków, które Leaflet trzyma dla bieżącego widoku. */
    tiles() {
      const layer = this.view.tiles;
      const map = this.map;
      if (!layer || !map) return [];
      const url = layer._url;
      if (!url) return [];
      const out = [];
      // Leaflet trzyma gotowe kafelki w `_tiles`; każdy wie, do której kratki
      // siatki należy (`coords`), a `el.currentSrc` jest już rozwiązany
      // (subdomeny {s}, retina {r}).
      const seen = new Set();
      Object.keys(layer._tiles || {}).forEach((key) => {
        const tile = layer._tiles[key];
        if (!tile || !tile.coords || tile.current) return;
        const el = tile.el;
        if (!el) return;
        const src = el.getAttribute("src") || el.src;
        if (!src || seen.has(src)) return;
        seen.add(src);
        out.push({ coords: tile.coords, src, el });
      });
      return out;
    }

    /**
     * Rysuje mapę do canvasu. Zwraca { canvas, tiles, failed }.
     * @param {{scale?: number, fill?: string}} opts
     */
    async render(opts) {
      const o = opts || {};
      const scale = o.scale || SCALE;
      const map = this.map;
      if (!map) throw new Error("Mapa nie jest gotowa");

      const size = map.getSize();
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(size.x * scale);
      canvas.height = Math.round(size.y * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        // jsdom i inne środowiska bez canvasa: czytelny błąd zamiast TypeError
        // w środku rysowania (testy sprawdzają właśnie ten komunikat).
        throw new Error("To środowisko nie ma canvasu 2D — eksport mapy wymaga przeglądarki");
      }
      ctx.scale(scale, scale);
      const colors = themeColors();

      // 1 ── tło (widoczne, zanim dojadą kafelki)
      ctx.fillStyle = o.fill || colors.mapBg;
      ctx.fillRect(0, 0, size.x, size.y);

      // 2 ── podkład
      const zoom = Math.round(map.getZoom());
      const origin = map.project(map.getCenter(), zoom).subtract(size.divideBy(2));
      const tileSize = this.view.tiles ? this.view.tiles.getTileSize().x : 256;
      const used = this.tiles();
      let failed = 0;

      await Promise.all(used.map(async (tile) => {
        const img = await loadImage(tile.src);
        if (!img) { failed++; return; }
        await decode(img);
        if (tile.coords.z !== zoom) {
          // Leaflet trzyma kafelki sąsiedniego poziomu tylko w trakcie animacji
          // zoomu — pomijamy je, żeby nie rozjechały kadru.
          return;
        }
        // Lewy-górny róg kafelka w pikselach widoku. `coords` to zwykły obiekt
        // {x, y, z}, nie L.Point — nie ma multiplyBy, liczymy ręcznie.
        const corner = L.point(tile.coords.x * tileSize, tile.coords.y * tileSize);
        const pos = map.project(corner, zoom).subtract(origin);
        ctx.drawImage(img, pos.x, pos.y, tileSize + 0.5, tileSize + 0.5);
      }));

      // 3 ── granice dzielnic i rzeka (SVG Leafleta → pathe w canvasie)
      this._drawVector(ctx, "districtHalo", { color: "#06080c", weight: 4.5, opacity: 0.5 }, zoom, origin);
      this._drawVector(ctx, "districtLayer", {
        color: colors.accent,
        weight: this.view.base === "vector" ? 1.2 : 1.3,
        opacity: this.view.base === "vector" ? 0.9 : 0.85,
      }, zoom, origin);
      this._drawVector(ctx, "riverLayer", {
        color: "#3f7fa6", weight: 7, opacity: 0.5,
      }, zoom, origin);

      // 4 ── pinezki miejsc
      this._drawPins(ctx, zoom, origin, colors);

      // 5 ── skala w lewym dolnym rogu (Leaflet pomija własne kontrolki)
      this._drawScale(ctx, size, colors);

      return { canvas, tiles: used.length, failed };
    }

    /** Geometria warstwy wektorowej w układzie ekranu. */
    _drawVector(ctx, key, style, zoom, origin) {
      const layer = this.view[key];
      if (!layer || !layer.eachLayer) return;
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      layer.eachLayer((shape) => {
        const geom = this._geometry(shape, zoom, origin);
        if (!geom) return;
        ctx.beginPath();
        ctx.strokeStyle = style.color;
        ctx.lineWidth = style.weight;
        ctx.globalAlpha = style.opacity;
        geom.forEach((ring) => {
          ring.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
          ctx.closePath();
        });
        ctx.stroke();
      });
      ctx.restore();
    }

    /**
     * Zamienia kształt Leafleta (polygon / polyline) na listę pierścieni
     * w pikselach widoku.
     */
    _geometry(shape, zoom, origin) {
      const map = this.map;
      const toPoints = (latlngs, depth) => {
        if (!latlngs) return null;
        // polyline: [[lat,lng], ...]; polygon: [[[lat,lng], ...], ...]
        if (typeof latlngs[0].lat !== "number" && typeof latlngs[0].lng !== "number") {
          return null;
        }
        if (Array.isArray(latlngs[0])) {
          const rings = [];
          latlngs.forEach((ring) => {
            const pts = ring
              .filter((ll) => ll && typeof ll.lat === "number")
              .map((ll) => map.project(ll, zoom).subtract(origin));
            if (pts.length > 1) rings.push(pts);
          });
          return rings.length ? rings : null;
        }
        const pts = latlngs
          .filter((ll) => ll && typeof ll.lat === "number")
          .map((ll) => map.project(ll, zoom).subtract(origin));
        return pts.length > 1 ? [pts] : null;
      };

      if (shape.getLatLngs) return toPoints(shape.getLatLngs(), 0);
      if (shape.getLatLng) {
        const ll = shape.getLatLng();
        return [[[this.map.project(ll, zoom).subtract(origin)]]];
      }
      return null;
    }

    /** Pinezki: ten sam glif i kolor, co w DOM, ale narysowane na canvasie. */
    _drawPins(ctx, zoom, origin, colors) {
      const view = this.view;
      const map = this.map;
      if (!view.markers) return;
      const locations = new Map();
      (WM.store && WM.store.db ? WM.store.db.locations : []).forEach((l) => {
        locations.set(l.id, l);
      });

      view.markers.forEach((marker, id) => {
        const el = marker.getElement && marker.getElement();
        if (el && el.classList.contains("leaflet-marker-hidden")) return;
        const ll = marker.getLatLng && marker.getLatLng();
        if (!ll) return;
        const loc = locations.get(id) || {};
        const cat = loc._cat || {};
        const pt = map.project(ll, zoom).subtract(origin);
        const isActive = view.active === id;
        const fiction = loc.precision === "fiction";
        this._pin(ctx, pt, {
          glyph: cat.glyph || "•",
          color: cat.color || colors.accent,
          active: isActive,
          fiction,
          panel: colors.panel,
        });
      });
    }

    _pin(ctx, pt, opt) {
      const r = opt.active ? PIN_RADIUS + 3 : PIN_RADIUS;
      ctx.save();

      // cień pod pinezką — bez niego ginie na jasnych zdjęciach lotniczych
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 2, r * 0.75, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fill();

      // korpus
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - r * 0.45, r, 0, Math.PI * 2);
      ctx.fillStyle = opt.fiction ? opt.panel : opt.color;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = opt.active ? "#ffffff" : "rgba(0,0,0,0.55)";
      ctx.stroke();

      // ogonek
      ctx.beginPath();
      ctx.moveTo(pt.x - r * 0.34, pt.y - r * 0.1);
      ctx.lineTo(pt.x, pt.y + r * 0.42);
      ctx.lineTo(pt.x + r * 0.34, pt.y - r * 0.1);
      ctx.closePath();
      ctx.fillStyle = opt.fiction ? opt.panel : opt.color;
      ctx.fill();

      // glif kategorii
      ctx.fillStyle = opt.fiction ? opt.color : "#0b0e14";
      ctx.font = `700 ${Math.round(r * 0.95)}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(opt.glyph, pt.x, pt.y - r * 0.45);
      ctx.restore();
    }

    /** Skala: 1 km (albo mniej przy dużym zoomie) jako pasek z etykietą. */
    _drawScale(ctx, size, colors) {
      const map = this.map;
      const y = map.getCenter();
      const metersPerPx = (40075016.686 * Math.cos((y.lat * Math.PI) / 180)) /
        Math.pow(2, Math.round(map.getZoom()) + 8);
      const target = 120;                       // docelowa długość paska w px
      const meters = metersPerPx * target;
      const nice = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000]
        .reduce((a, b) => (Math.abs(b - meters) < Math.abs(a - meters) ? b : a), 1000);
      const width = nice / metersPerPx;

      ctx.save();
      ctx.strokeStyle = colors.ink;
      ctx.fillStyle = colors.ink;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.9;
      const x0 = 16;
      const y0 = size.y - 20;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + width, y0);
      ctx.moveTo(x0, y0 - 4);
      ctx.lineTo(x0, y0 + 4);
      ctx.moveTo(x0 + width, y0 - 4);
      ctx.lineTo(x0 + width, y0 + 4);
      ctx.stroke();
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(nice >= 1000 ? `${nice / 1000} km` : `${nice} m`, x0, y0 - 6);
      ctx.restore();
    }

    /** Zapis PNG do pliku. Nazwa zawiera podkład i datę — kolejne kadry się nie nadpisują. */
    async download(filename) {
      const result = await this.render();
      const name = filename || this.suggestName();
      const blob = await new Promise((resolve) => result.canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Nie udało się zakodować PNG");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return { name, bytes: blob.size, tiles: result.tiles, failed: result.failed };
    }

    suggestName() {
      const base = (this.view && this.view.base) || "mapa";
      const stamp = new Date().toISOString().slice(0, 10);
      return `warszawa-mapa-${base}-${stamp}.png`;
    }
  }

  WM.MapExporter = MapExporter;
})();
