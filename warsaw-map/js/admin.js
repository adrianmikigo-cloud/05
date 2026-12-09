/* ============================================================================
   WARSAW MAP — panel administracyjny (Faza 7)
   Edycja miejsc bez backendu: nakładka w localStorage (`warsaw-map.edits.v1`),
   walidacja tym samym kontraktem co atlas, eksport/import JSON.
   Ujawnia window.WM.admin (testy).
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const state = { currentId: null, filter: "all", q: "", original: new Map() };

  const edits = () => WM.store.readEdits();
  const patches = () => (edits().locations && typeof edits().locations === "object" ? edits().locations : {});

  /* ── start ────────────────────────────────────────────────────────────── */
  async function boot() {
    try {
      const [db, raw] = await Promise.all([
        WM.store.init(),
        fetch("data/locations.json", { cache: "no-cache" }).then((r) => {
          if (!r.ok) throw new Error("locations.json → HTTP " + r.status);
          return r.json();
        }),
      ]);
      (raw.locations || []).forEach((l) => state.original.set(l.id, l));
      buildOptions();
      renderStatus();
      renderList();
      const id = new URLSearchParams(location.search).get("place");
      if (id && WM.store.byId(id)) select(id);
    } catch (err) {
      console.error("[WARSAW MAP] panel administracyjny:", err);
      const box = $("#adminStatus");
      if (box) box.innerHTML = '<b>BŁĄD</b> <span class="bad">' + esc(err.message) + "</span> — odśwież stronę (Ctrl+Shift+R).";
    }
  }

  /* ── listy wyboru ─────────────────────────────────────────────────────── */
  function buildOptions() {
    const db = WM.store.db;
    $("#f-category").innerHTML = db.categories
      .map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name_pl) + "</option>").join("");
    $("#f-district").innerHTML = db.districts
      .map((d) => '<option value="' + esc(d.name_pl) + '">' + esc(d.name_pl) + "</option>").join("");
  }

  /* ── pasek stanu ──────────────────────────────────────────────────────── */
  function renderStatus() {
    const n = Object.keys(patches()).length;
    const box = $("#adminStatus");
    if (!box) return;
    box.innerHTML = "<b>NAKŁADKA</b> " + n + " zmienionych miejsc · " +
      (n ? '<span class="ok">atlas pokazuje zmiany od razu</span>' : "brak zmian w przeglądarce") +
      " · zapis lokalny, eksport do JSON przed commitem";
    const cEdited = $("#cEdited");
    if (cEdited) cEdited.textContent = String(n);
    const cAll = $("#cAll");
    if (cAll) cAll.textContent = String(WM.store.db.locations.length);
    const cFiction = $("#cFiction");
    if (cFiction) cFiction.textContent = String(WM.store.db.locations.filter((l) => l.precision === "fiction").length);
  }

  /* ── lista ────────────────────────────────────────────────────────────── */
  function renderList() {
    const db = WM.store.db;
    const box = $("#adminRows");
    if (!box) return;
    const p = patches();
    const q = WM.store.norm(state.q);
    const rows = db.locations.filter((l) => {
      if (state.filter === "edited" && !p[l.id]) return false;
      if (state.filter === "fiction" && l.precision !== "fiction") return false;
      if (!q) return true;
      return WM.store.norm([l.name_pl, l.name, l.district, l.address_pl].join(" ")).includes(q);
    });

    box.innerHTML = rows.map((l) => {
      const cat = l._cat || {};
      const active = l.id === state.currentId ? " is-active" : "";
      return '<div class="row' + active + '">' +
        '<button type="button" class="row-main" data-id="' + esc(l.id) + '">' +
          '<span class="row-glyph">' + esc(cat.glyph || "•") + "</span>" +
          '<span class="row-text"><b>' + esc(l.name_pl) + "</b><small>" +
            esc(l.district) + " · " + esc(cat.name_pl || l.category) + "</small></span>" +
          '<span class="row-flags">' +
            (p[l.id] ? '<i class="flag">zmiana</i>' : "") +
            (l.precision === "fiction" ? '<i class="flag flag-fiction">fikcja</i>' : "") +
          "</span>" +
        "</button>" +
        '<span class="row-move">' +
          '<button type="button" data-move="up" data-id="' + esc(l.id) + '" title="Przesuń wyżej" aria-label="Przesuń wyżej">▲</button>' +
          '<button type="button" data-move="down" data-id="' + esc(l.id) + '" title="Przesuń niżej" aria-label="Przesuń niżej">▼</button>' +
        "</span>" +
      "</div>";
    }).join("") || '<p class="admin-hint">Brak miejsc dla tego filtra.</p>';

    $$(".row-main", box).forEach((b) => b.addEventListener("click", () => select(b.dataset.id)));
    $$("[data-move]", box).forEach((b) => b.addEventListener("click", () => move(b.dataset.id, b.dataset.move)));
  }

  function move(id, dir) {
    const db = WM.store.db;
    const i = db.locations.findIndex((l) => l.id === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= db.locations.length) return;
    const tmp = db.locations[i];
    db.locations[i] = db.locations[j];
    db.locations[j] = tmp;
    db.locations.forEach((l, idx) => { l._idx = idx; });
    const e = edits();
    e.order = db.locations.map((l) => l.id);
    WM.store.writeEdits(e);
    renderStatus();
    renderList();
  }

  /* ── wybór i formularz ────────────────────────────────────────────────── */
  function select(id) {
    const l = WM.store.byId(id);
    if (!l) return;
    state.currentId = id;
    $("#adminEmpty").hidden = true;
    $("#adminForm").hidden = false;
    $("#edId").textContent = id;
    $("#edTitle").textContent = l.name_pl;
    $("#edSub").textContent = (l._cat && l._cat.name_pl ? l._cat.name_pl + " · " : "") + (l.district || "");
    const badge = $("#edState");
    const edited = !!patches()[id];
    badge.textContent = edited ? "zmienione" : "bez zmian";
    badge.classList.toggle("is-edited", edited);
    $("#previewLink").href = "index.html?place=" + encodeURIComponent(id);

    const val = (sel, v) => { $(sel).value = v == null ? "" : v; };
    val("#f-name_pl", l.name_pl);
    val("#f-name", l.name);
    val("#f-category", l.category);
    val("#f-district", l.district);
    val("#f-address_pl", l.address_pl);
    val("#f-lat", l.lat);
    val("#f-lng", l.lng);
    val("#f-precision", l.precision);
    val("#f-image", l.image);
    val("#f-summary_pl", l.summary_pl);
    val("#f-history_pl", (l.history_pl || []).join("\n"));
    val("#f-architecture_pl", l.architecture_pl);
    val("#f-related", (l.related || []).join(", "));

    const thumb = $("#edThumb");
    if (l.image) { thumb.src = l.image; thumb.hidden = false; }
    else { thumb.removeAttribute("src"); thumb.hidden = true; }

    const prod = l.production || {};
    const parts = []
      .concat((prod.scenes || []).map((s) => "scena: " + s))
      .concat((prod.shots || []).map((s) => "ujęcie: " + s))
      .concat((prod.characters || []).map((c) => "postać: " + c));
    $("#edProduction").innerHTML = "<b>Produkcja:</b> " + (parts.length ? esc(parts.join(" · ")) : "brak powiązanych scen") +
      ' — edycja w panelu produkcji (Faza 3).';
    renderErrors([]);
    renderList();
  }

  function collect() {
    const num = (sel) => { const v = $(sel).value.trim(); return v === "" ? NaN : Number(v); };
    return {
      name_pl: $("#f-name_pl").value.trim(),
      name: $("#f-name").value.trim(),
      category: $("#f-category").value,
      address_pl: $("#f-address_pl").value.trim(),
      district: $("#f-district").value,
      lat: num("#f-lat"),
      lng: num("#f-lng"),
      precision: $("#f-precision").value,
      image: $("#f-image").value.trim(),
      summary_pl: $("#f-summary_pl").value.trim(),
      history_pl: $("#f-history_pl").value.split("\n").map((s) => s.trim()).filter(Boolean),
      architecture_pl: $("#f-architecture_pl").value.trim(),
      related: $("#f-related").value.split(",").map((s) => s.trim()).filter(Boolean),
    };
  }

  function validate(patch) {
    const db = WM.store.db;
    const base = WM.store.byId(state.currentId) || {};
    const cand = Object.assign({}, base, patch);
    const cats = new Set(db.categories.map((c) => c.id));
    const ids = new Set(db.locations.map((l) => l.id));
    return WM.store.validateLocation(cand, cats, ids);
  }

  function renderErrors(errs) {
    const box = $("#edErrors");
    if (!box) return;
    if (!errs.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = "<p>Nie zapisano — popraw pola</p><ul>" +
      errs.map((e) => "<li>" + esc(e) + "</li>").join("") + "</ul>";
  }

  function refreshDerived(l) {
    const db = WM.store.db;
    const cat = db.categories.find((c) => c.id === l.category) || {};
    l._cat = cat;
    l._search = WM.store.norm([l.name_pl, l.name, l.address_pl, l.district, cat.name_pl, l.summary_pl].join(" "));
  }

  /* ── zapis / cofnięcie ────────────────────────────────────────────────── */
  function save(event) {
    if (event) event.preventDefault();
    if (!state.currentId) return false;
    const patch = collect();
    const errs = validate(patch);
    renderErrors(errs);
    if (errs.length) return false;

    const e = edits();
    e.locations = e.locations || {};
    e.locations[state.currentId] = patch;
    WM.store.writeEdits(e);

    const l = WM.store.byId(state.currentId);
    WM.store.EDITABLE.forEach((k) => { if (patch[k] !== undefined) l[k] = patch[k]; });
    refreshDerived(l);
    $("#edState").textContent = "zmienione";
    $("#edState").classList.add("is-edited");
    renderStatus();
    renderList();
    return true;
  }

  function revert(id) {
    const target = id || state.currentId;
    if (!target) return;
    const e = edits();
    if (e.locations) delete e.locations[target];
    WM.store.writeEdits(e);
    const orig = state.original.get(target);
    const l = WM.store.byId(target);
    if (orig && l) {
      Object.assign(l, JSON.parse(JSON.stringify(orig)));
      refreshDerived(l);
    }
    renderStatus();
    renderList();
    if (state.currentId === target) select(target);
  }

  /* ── eksport / import ─────────────────────────────────────────────────── */
  function exportData() {
    const e = edits();
    return {
      schemaVersion: 1,
      savedAt: new Date().toISOString(),
      note_pl: "Nakładka edycji WARSAW MAP — scal z warsaw-map/data/locations.json przed commitem.",
      locations: e.locations || {},
      order: e.order || [],
      shotLocations: e.shotLocations || {},
    };
  }

  function download() {
    const payload = exportData();
    const text = JSON.stringify(payload, null, 2);
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return text;
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "warsaw-map.edits.v1.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return text;
  }

  function importData(obj) {
    if (!obj || typeof obj !== "object" || !obj.locations || typeof obj.locations !== "object") {
      throw new Error("plik nie zawiera pola „locations”");
    }
    const db = WM.store.db;
    const cats = new Set(db.categories.map((c) => c.id));
    const ids = new Set(db.locations.map((l) => l.id));
    const bad = [];
    Object.keys(obj.locations).forEach((id) => {
      const l = WM.store.byId(id);
      if (!l) { bad.push(id + ": nieznane id"); return; }
      const cand = Object.assign({}, l, obj.locations[id]);
      const errs = WM.store.validateLocation(cand, cats, ids);
      if (errs.length) bad.push(errs[0]);
    });
    if (bad.length) throw new Error("import odrzucony: " + bad.slice(0, 3).join(" · "));

    const e = edits();
    e.locations = Object.assign({}, e.locations || {}, obj.locations);
    if (Array.isArray(obj.order)) e.order = obj.order;
    if (obj.shotLocations && typeof obj.shotLocations === "object") {
      Object.keys(obj.shotLocations).forEach((sid) => {
        const val = obj.shotLocations[sid];
        if (val !== null && !ids.has(val)) throw new Error("import odrzucony: shotLocations[" + sid + "] → brak miejsca " + val);
      });
      e.shotLocations = Object.assign({}, e.shotLocations || {}, obj.shotLocations);
    }
    WM.store.writeEdits(e);

    Object.keys(obj.locations).forEach((id) => {
      const l = WM.store.byId(id);
      if (!l) return;
      WM.store.EDITABLE.forEach((k) => { if (obj.locations[id][k] !== undefined) l[k] = obj.locations[id][k]; });
      refreshDerived(l);
    });
    if (Array.isArray(e.order) && e.order.length) WM.store.applyEdits(db);
    renderStatus();
    renderList();
    if (state.currentId) select(state.currentId);
    return Object.keys(obj.locations).length;
  }

  /* ── zdarzenia ────────────────────────────────────────────────────────── */
  function wire() {
    $("#adminQ").addEventListener("input", (e) => {
      state.q = e.target.value;
      renderList();
    });
    $("#adminFilters").addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (!b) return;
      state.filter = b.dataset.filter;
      $$("#adminFilters [data-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderList();
    });
    $("#adminForm").addEventListener("submit", save);
    $("#revertBtn").addEventListener("click", () => revert());
    $("#exportBtn").addEventListener("click", download);
    $("#importBtn").addEventListener("click", () => $("#importFile").click());
    $("#importFile").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const n = importData(JSON.parse(String(reader.result)));
          renderStatus();
          toast("Importowano zmiany dla " + n + " miejsc");
        } catch (err) {
          toast("Import: " + err.message, true);
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });
    $("#resetBtn").addEventListener("click", () => {
      if (!Object.keys(patches()).length) { toast("Nakładka jest już pusta"); return; }
      if (typeof window.confirm === "function" && !window.confirm("Usunąć wszystkie zmiany z tej przeglądarki?")) return;
      WM.store.writeEdits({});
      location.reload();
    });
  }

  function toast(msg, bad) {
    const box = $("#adminStatus");
    if (!box) return;
    box.innerHTML = '<b>' + (bad ? "BŁĄD" : "OK") + "</b> <span class=\"" + (bad ? "bad" : "ok") + "\">" +
      esc(msg) + "</span>";
  }

  WM.admin = { boot, select, save, revert, exportData, download, importData, state };
  wire();
  boot();
})();
