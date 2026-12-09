/* ============================================================================
   WARSAW MAP — store danych
   Wczytuje data/*.json, waliduje kontrakt (schema.json) i buduje indeks wyszukiwania.
   Bez zależności. Ujawnia window.WM.store.
   ========================================================================== */
(function () {
  "use strict";

  const WM = (window.WM = window.WM || {});
  const DATA = "data/";

  /** Normalizuje tekst do wyszukiwania (bez diakrytyków, małe litery). */
  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[ąćęłńóśźż]/g, (c) => ({ "ą": "a", "ć": "c", "ę": "e", "ł": "l", "ń": "n", "ó": "o", "ś": "s", "ź": "z", "ż": "z" }[c] || c))
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  async function getJSON(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(path + " → HTTP " + res.status);
    return res.json();
  }

  /** Pola, które wolno nadpisać nakładką edycji (panel administracyjny). */
  const EDITABLE = ["name_pl", "name", "category", "address_pl", "district", "lat", "lng",
    "precision", "image", "summary_pl", "history_pl", "architecture_pl", "related"];

  /**
   * Walidacja jednego miejsca — ten sam kontrakt dla atlasu i panelu admina.
   * `ids` (opcjonalny) włącza sprawdzanie referencji `related`.
   */
  function validateLocation(l, catIds, ids) {
    const errs = [];
    const where = "locations[" + (l.id || "?") + "]";
    ["id", "name_pl", "name", "category", "address_pl", "district", "lat", "lng",
     "precision", "summary_pl", "history_pl", "architecture_pl"].forEach((k) => {
      if (l[k] === undefined || l[k] === null || l[k] === "") errs.push(where + ": brak " + k);
    });
    if (!catIds.has(l.category)) errs.push(where + ": nieznana kategoria " + l.category);
    if (!(l.lat > 52 && l.lat < 52.5 && l.lng > 20.5 && l.lng < 21.5)) errs.push(where + ": współrzędne poza Warszawą");
    if (!Array.isArray(l.history_pl) || !l.history_pl.length) errs.push(where + ": history_pl musi być niepustą tablicą");
    if (!["exact", "approx", "fiction"].includes(l.precision)) errs.push(where + ": precision poza enum");
    if (ids) (l.related || []).forEach((r) => { if (!ids.has(r)) errs.push(where + ".related → brak " + r); });
    return errs;
  }

  /**
   * Minimalna walidacja kontraktu — sprawdza pola wymagane przez schema.json
   * oraz spójność referencji (related, locationId w trasach).
   */
  function validate(db) {
    const errs = [];
    const ids = new Set();
    const catIds = new Set((db.categories || []).map((c) => c.id));

    (db.locations || []).forEach((l) => {
      const where = "locations[" + (l.id || "?") + "]";
      if (ids.has(l.id)) errs.push(where + ": powtórzony id");
      ids.add(l.id);
      errs.push.apply(errs, validateLocation(l, catIds, null));
    });

    (db.locations || []).forEach((l) => (l.related || []).forEach((r) => {
      if (!ids.has(r)) errs.push("locations[" + l.id + "].related → brak " + r);
    }));

    (db.routes || []).forEach((r) => {
      (r.stops || []).forEach((s) => {
        if (!ids.has(s.locationId)) errs.push("routes[" + r.id + "] → brak miejsca " + s.locationId);
      });
    });

    return errs;
  }

  /* ── nakładka edycji (panel administracyjny, bez backendu) ──────────────
     Zmiany zapisują się w localStorage i działają na GitHub Pages; repozest
     pozostaje źródłem prawdy, a eksport JSON trafia z powrotem do data/. */
  const EDITS_KEY = "warsaw-map.edits.v1";

  function readEdits() {
    try {
      const raw = localStorage.getItem(EDITS_KEY);
      const o = raw ? JSON.parse(raw) : null;
      return o && typeof o === "object" ? o : {};
    } catch (e) { return {}; }
  }

  function writeEdits(edits) {
    try { localStorage.setItem(EDITS_KEY, JSON.stringify(edits || {})); } catch (e) { /* prywatny tryb */ }
  }

  /** Nakłada zmiany z localStorage na wczytaną bazę (na miejscu, przed indeksami). */
  function applyEdits(db) {
    const edits = readEdits();
    const patches = edits.locations && typeof edits.locations === "object" ? edits.locations : {};
    Object.keys(patches).forEach((id) => {
      const l = (db.locations || []).find((x) => x.id === id);
      const patch = patches[id];
      if (!l || !patch || typeof patch !== "object") return;
      EDITABLE.forEach((k) => { if (patch[k] !== undefined) l[k] = patch[k]; });
    });
    if (Array.isArray(edits.order) && edits.order.length) {
      const rank = new Map(edits.order.map((id, i) => [id, i]));
      db.locations.sort((a, b) =>
        (rank.has(a.id) ? rank.get(a.id) : 1e9) - (rank.has(b.id) ? rank.get(b.id) : 1e9));
    }
    return db;
  }

  const store = {
    db: null,
    errors: [],
    ready: null,

    async init() {
      const [locations, districts, routes] = await Promise.all([
        getJSON(DATA + "locations.json"),
        getJSON(DATA + "districts.json"),
        getJSON(DATA + "routes.json"),
      ]);
      const db = {
        city: locations.city,
        schemaVersion: locations.schemaVersion,
        categories: locations.categories,
        locations: locations.locations,
        districts: districts.districts,
        routes: routes.routes,
        note_pl: locations.note_pl,
      };

      applyEdits(db);   // nakładka z panelu administracyjnego (jeśli jest)

      // liczba miejsc w dzielnicy — liczona, nie wpisana na sztywno
      db.districts.forEach((d) => {
        d.count = db.locations.filter((l) => l.district === d.name_pl).length;
      });
      db.categoryCount = {};
      db.categories.forEach((c) => {
        db.categoryCount[c.id] = db.locations.filter((l) => l.category === c.id).length;
      });

      store.errors = validate(db);
      if (store.errors.length) {
        console.error("[WARSAW MAP] błędy danych:", store.errors);
      }

      db.locations.forEach((l) => {
        const cat = db.categories.find((c) => c.id === l.category) || {};
        l._cat = cat;
        l._search = norm([l.name_pl, l.name, l.address_pl, l.district, cat.name_pl, l.summary_pl].join(" "));
        l._idx = db.locations.indexOf(l);
      });
      db.districts.forEach((d) => { d._search = norm(d.name_pl + " " + d.name); });

      store.db = db;
      store.ready = Promise.resolve(db);
      return db;
    },

    byId(id) { return (store.db && store.db.locations.find((l) => l.id === id)) || null; },
    norm, validateLocation, applyEdits, readEdits, writeEdits, EDITABLE, EDITS_KEY,
    category(id) { return (store.db && store.db.categories.find((c) => c.id === id)) || null; },

    /** Wyszukiwanie: miejsca, dzielnice i kategorie. Zwraca posortowane trafienia. */
    search(q) {
      if (!store.db) return { locations: [], districts: [] };
      const nq = norm(q);
      if (!nq) return { locations: [], districts: [] };
      const locations = store.db.locations
        .filter((l) => nq.split(" ").every((t) => l._search.includes(t)))
        .sort((a, b) => a._search.indexOf(nq) - b._search.indexOf(nq))
        .slice(0, 8);
      const districts = store.db.districts.filter((d) => d._search.includes(nq)).slice(0, 3);
      return { locations, districts };
    },

    /** Preferencje użytkownika: układ, motyw, kategoria. */
    prefs: {
      KEY: "warsaw-map.prefs.v1",
      read() {
        try { return JSON.parse(localStorage.getItem(this.KEY) || "{}"); } catch (e) { return {}; }
      },
      write(p) {
        try { localStorage.setItem(this.KEY, JSON.stringify(p)); } catch (e) { /* prywatny tryb — ignorujemy */ }
      },
    },
  };

  WM.store = store;
})();
