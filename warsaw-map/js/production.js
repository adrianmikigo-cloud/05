/* ============================================================================
   WARSAW MAP — panel produkcji (Faza 3)
   KEYFRAME (112 kadrów) / SHOT (sceny) / ACTION (postacie) powiązane z miejscami.
   Przypisanie kadru do miejsca zapisuje się w nakładce localStorage
   (`warsaw-map.edits.v1.shotLocations`) — bez backendu, jak panel admina.
   Ujawnia window.WM.production (testy).
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const norm = (s) => WM.store.norm(s);

  const state = { tab: "frames", filter: "all", q: "", selected: null };
  let SHOTS = [];
  let SCENES = [];
  let CAST = [];
  let MEDIA = [];

  const getJSON = (url) => fetch(url, { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(url + " → HTTP " + r.status);
    return r.json();
  });

  /* ── start ────────────────────────────────────────────────────────────── */
  async function boot() {
    try {
      const [db, media, shotsJson, heroes] = await Promise.all([
        WM.store.init(),
        getJSON("data/media.json"),
        getJSON("https://adrianmikigo-cloud.github.io/04/assets/data/shots.json"),
        getJSON("https://adrianmikigo-cloud.github.io/04/assets/data/heroes.json"),
      ]);
      MEDIA = media.items || [];
      build(db, shotsJson.shots || [], heroes.characters || []);
      renderAll();
    } catch (err) {
      console.error("[WARSAW MAP] panel produkcji:", err);
      const box = $("#prodCount");
      if (box) box.textContent = "BŁĄD: " + err.message;
    }
  }

  function build(db, shots, heroes) {
    const kfByShot = new Map();
    MEDIA.filter((i) => i.cat === "keyframes").forEach((i) => kfByShot.set(i.id.replace(/^kf-/, ""), i));
    const overlay = WM.store.readEdits();
    const assigned = overlay.shotLocations && typeof overlay.shotLocations === "object" ? overlay.shotLocations : {};

    SHOTS = shots.map((s) => {
      const kf = kfByShot.get(s.id) || null;
      const hasOv = Object.prototype.hasOwnProperty.call(assigned, s.id);
      const placeId = hasOv ? (assigned[s.id] || null) : ((kf && kf.locationId) || null);
      return Object.assign({}, s, {
        kf,
        placeId,
        place: placeId ? db.locations.find((l) => l.id === placeId) || null : null,
        match: kf ? kf.locationMatch : null,
        assigned: hasOv,
      });
    });

    // sceny: z pól production.scenes w miejscach + obraz sc-* z media.json
    const sceneMap = new Map();
    db.locations.forEach((l) => (l.production && l.production.scenes || []).forEach((sid) => {
      if (!sceneMap.has(sid)) sceneMap.set(sid, { id: sid, places: [] });
      sceneMap.get(sid).places.push(l);
    }));
    const sceneImg = new Map();
    MEDIA.filter((i) => i.cat === "shots").forEach((i) => sceneImg.set(i.id.replace(/^sc-/, ""), i));
    SCENES = Array.from(sceneMap.values())
      .map((s) => Object.assign(s, { image: sceneImg.get(s.id) || null }))
      .sort((a, b) => a.id.localeCompare(b.id));

    CAST = heroes.map((c) => {
      const img = MEDIA.find((i) => i.cat === "characters" && i.id === "char-" + c.id);
      const places = db.locations.filter((l) => (l.production && l.production.characters || []).includes(c.id));
      return Object.assign({}, c, { img, places });
    });
  }

  /* ── KPI ──────────────────────────────────────────────────────────────── */
  function renderKpi() {
    const linked = SHOTS.filter((s) => s.place).length;
    const noMaster = SHOTS.filter((s) => !s.hasMaster).length;
    $("#prodKpi").innerHTML = [
      [SHOTS.length, "kadry KEYFRAME"],
      [linked, "z miejscem"],
      [noMaster, "bez mastera"],
      [SCENES.length, "sceny"],
      [CAST.length, "postacie ACTION"],
    ].map(([n, label]) => '<div class="kpi"><b>' + n + "</b><span>" + esc(label) + "</span></div>").join("");
    $("#kFrames").textContent = String(SHOTS.length);
    $("#kScenes").textContent = String(SCENES.length);
    $("#kCast").textContent = String(CAST.length);
  }

  /* ── kadry ────────────────────────────────────────────────────────────── */
  function visibleShots() {
    const q = norm(state.q);
    return SHOTS.filter((s) => {
      if (state.filter === "linked" && !s.place) return false;
      if (state.filter === "unlinked" && s.place) return false;
      if (state.filter === "nomaster" && s.hasMaster) return false;
      if (!q) return true;
      return norm([s.title_pl, s.title, s.id, s.place && s.place.name_pl, s.note_pl].join(" ")).includes(q);
    });
  }

  function renderFrames() {
    const box = $("#prodGrid");
    if (!box) return;
    const list = visibleShots();
    $("#prodCount").textContent = list.length + " / " + SHOTS.length + " kadrów";
    box.innerHTML = list.map((s) => {
      const place = s.place
        ? '<span class="badge badge-place">' + esc(s.place.name_pl) +
          (s.match === "title" ? " · wg tytułu" : "") + "</span>"
        : '<span class="badge badge-empty">bez miejsca</span>';
      return '<button type="button" class="shot" data-id="' + esc(s.id) + '">' +
        '<span class="shot-img"><img src="' + esc((s.kf && s.kf.src) || s.webp || "") +
          '" alt="' + esc(s.title_pl) + '" loading="lazy" decoding="async"></span>' +
        '<span class="shot-body"><span class="shot-num">KADR ' + String(s.n).padStart(3, "0") + "</span>" +
          "<b>" + esc(s.title_pl) + "</b>" +
          '<span class="shot-meta">' + esc(s.title) + "</span></span>" +
        '<span class="shot-badges">' + place +
          (s.hasMaster ? '<span class="badge badge-master">master</span>' : '<span class="badge badge-nomaster">bez mastera</span>') +
        "</span></button>";
    }).join("") || '<p class="chip-empty" style="padding:1rem">Brak kadrów dla tego filtra.</p>';

    $$(".shot", box).forEach((b) => b.addEventListener("click", () => openDrawer(b.dataset.id)));
  }

  /* ── sceny ────────────────────────────────────────────────────────────── */
  function renderScenes() {
    const box = $("#prodScenes");
    if (!box) return;
    box.innerHTML = SCENES.map((s) => {
      const chips = s.places.length
        ? s.places.map((p) => '<a class="chip" href="index.html?place=' + encodeURIComponent(p.id) + '">' + esc(p.name_pl) + "</a>").join("")
        : '<span class="chip chip-empty">brak przypisanego miejsca</span>';
      const img = s.image
        ? '<img src="' + esc(s.image.src) + '" alt="' + esc(s.image.title_pl || s.id) + '" loading="lazy">'
        : "";
      return '<article class="scene">' +
        '<div class="scene-img">' + img + "</div>" +
        '<div class="scene-body"><h3>' + esc(s.id.replace(/-/g, " ")) + "</h3>" +
        "<p>" + s.places.length + " " + (s.places.length === 1 ? "miejsce" : "miejsc") + "</p>" +
        '<div class="chips">' + chips + "</div></div></article>";
    }).join("");
  }

  /* ── postacie ─────────────────────────────────────────────────────────── */
  function renderCast() {
    const box = $("#prodCast");
    if (!box) return;
    box.innerHTML = CAST.map((c) => {
      const img = c.img
        ? '<img src="' + esc(c.img.src) + '" alt="' + esc(c.name) + '" loading="lazy">'
        : '<span class="chip-empty">brak portretu</span>';
      const chips = c.places.length
        ? c.places.map((p) => '<a class="chip" href="index.html?place=' + encodeURIComponent(p.id) + '">' + esc(p.name_pl) + "</a>").join("")
        : '<span class="chip chip-empty">brak występów</span>';
      return '<article class="cast">' + img +
        '<div class="cast-body"><h3>' + esc(c.name) + "</h3>" +
        '<p class="role">' + esc(c.role) + "</p>" +
        "<p>" + c.places.length + " " + (c.places.length === 1 ? "miejsce" : "miejsc") + " · " +
          esc((c.traits || [])[0] || "") + "</p>" +
        '<div class="chips">' + chips + "</div></div></article>";
    }).join("");
  }

  /* ── drawer ───────────────────────────────────────────────────────────── */
  function openDrawer(id) {
    const s = SHOTS.find((x) => x.id === id);
    if (!s) return;
    state.selected = id;
    const drawer = $("#prodDrawer");
    const body = $("#drawerBody");
    $("#drawerId").textContent = "KADR " + String(s.n).padStart(3, "0") + " · " + s.id;

    const placeOptions = ['<option value="">— bez miejsca —</option>']
      .concat(WM.store.db.locations
        .slice()
        .sort((a, b) => a.name_pl.localeCompare(b.name_pl))
        .map((l) => '<option value="' + esc(l.id) + '"' + (s.placeId === l.id ? " selected" : "") + ">" +
          esc(l.name_pl) + " · " + esc(l.district) + "</option>"))
      .join("");

    body.innerHTML =
      '<img src="' + esc((s.kf && s.kf.src) || s.webp || "") + '" alt="' + esc(s.title_pl) + '">' +
      "<h2>" + esc(s.title_pl) + "</h2>" +
      '<p class="drawer-note">' + esc(s.note_pl || "") + "</p>" +
      '<ul class="drawer-list">' +
        "<li><span>Tytuł EN</span><b>" + esc(s.title) + "</b></li>" +
        "<li><span>Master PNG</span><b>" + (s.hasMaster ? "tak" : "brak") + "</b></li>" +
        "<li><span>Dopasowanie</span><b>" + (s.place ? (s.match === "title" ? "wg tytułu" : s.assigned ? "ręczne" : "dokładne") : "—") + "</b></li>" +
        "<li><span>Plik</span><b>" + esc((s.kf && s.kf.src || s.webp || "").split("/").pop()) + "</b></li>" +
      "</ul>" +
      '<div class="assign"><label for="assignSel">Przypisz miejsce</label>' +
        '<select id="assignSel">' + placeOptions + "</select></div>" +
      '<div class="drawer-actions">' +
        (s.place ? '<a href="index.html?place=' + encodeURIComponent(s.place.id) + '">Otwórz miejsce w atlasie ↗</a>' : "") +
        '<a href="gallery.html#loc=' + encodeURIComponent(s.placeId || "") + '">Galeria ↗</a>' +
        '<a href="https://adrianmikigo-cloud.github.io/04/keyframes/index.html">Moduł kadrów ↗</a>' +
        '<button type="button" id="drawerAssignClear">Usuń przypisanie</button>' +
      "</div>";

    drawer.hidden = false;
    $("#assignSel").addEventListener("change", (e) => assign(s.id, e.target.value || null));
    $("#drawerAssignClear").addEventListener("click", () => { assign(s.id, null); openDrawer(s.id); });
  }

  function closeDrawer() {
    const d = $("#prodDrawer");
    if (d) d.hidden = true;
    state.selected = null;
  }

  /** Przypisuje kadr do miejsca (nakładka w localStorage). */
  function assign(shotId, placeId) {
    const s = SHOTS.find((x) => x.id === shotId);
    if (!s) return false;
    const edits = WM.store.readEdits();
    edits.shotLocations = edits.shotLocations || {};
    if (placeId) edits.shotLocations[shotId] = placeId;
    else edits.shotLocations[shotId] = null;
    WM.store.writeEdits(edits);

    s.placeId = placeId || null;
    s.place = placeId ? WM.store.byId(placeId) : null;
    s.assigned = true;
    renderKpi();
    renderFrames();
    if (state.selected === shotId) openDrawer(shotId);
    toast(placeId ? "Przypisano: " + (s.place ? s.place.name_pl : placeId) : "Usunięto przypisanie kadru");
    return true;
  }

  /* ── zakładki / filtry ────────────────────────────────────────────────── */
  function setTab(tab) {
    if (!["frames", "scenes", "cast"].includes(tab)) return;
    state.tab = tab;
    $$(".prod-tabs [data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    $("#prodGrid").hidden = tab !== "frames";
    $("#prodScenes").hidden = tab !== "scenes";
    $("#prodCast").hidden = tab !== "cast";
    $("#prodControls").hidden = tab !== "frames";
    if (tab === "scenes") renderScenes();
    if (tab === "cast") renderCast();
  }

  function setFilter(filter) {
    if (!["all", "linked", "unlinked", "nomaster"].includes(filter)) return;
    state.filter = filter;
    $$("#prodFilters [data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    renderFrames();
  }

  let toastT = null;
  function toast(msg) {
    const box = $("#prodToast");
    if (!box) return;
    box.innerHTML = "<b>PRODUKCJA</b> " + esc(msg);
    box.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => box.classList.remove("show"), 2600);
  }

  function renderAll() {
    renderKpi();
    renderFrames();
    renderScenes();
    renderCast();
  }

  /* ── zdarzenia ────────────────────────────────────────────────────────── */
  function wire() {
    $("#prodQ").addEventListener("input", (e) => { state.q = e.target.value; renderFrames(); });
    $("#prodFilters").addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (b) setFilter(b.dataset.filter);
    });
    $$(".prod-tabs [data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    $("#drawerClose").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
  }

  WM.production = {
    boot, assign, setTab, setFilter, openDrawer, closeDrawer, state,
    get shots() { return SHOTS; },
    get scenes() { return SCENES; },
    get cast() { return CAST; },
  };

  wire();
  boot();
})();
