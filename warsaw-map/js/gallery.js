/* ============================================================================
   WARSAW MAP — centrum multimediów
   Czyta data/media.json (generowany z istniejących zasobów repo) i prezentuje
   go w ośmiu trybach. Lightbox obsługuje zdjęcia i wideo.
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const MODES = [
    { id: "masonry", label: "MASONRY", name_pl: "Masonry" },
    { id: "grid", label: "GRID", name_pl: "Siatka" },
    { id: "grid4", label: "4 KOL", name_pl: "4 kolumny" },
    { id: "grid5", label: "5 KOL", name_pl: "5 kolumn" },
    { id: "strip", label: "FILMSTRIP", name_pl: "Taśma filmowa" },
    { id: "slider", label: "SLIDER", name_pl: "Poziomy suwak" },
    { id: "editorial", label: "MAGAZYN", name_pl: "Magazyn edytorialny" },
    { id: "portfolio", label: "PORTFOLIO", name_pl: "Portfolio filmowe" },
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

  const state = { cat: "", mode: "masonry", loc: "", q: "", items: [], idx: -1, all: [] };

  /* ── hash ───────────────────────────────────────────────────────────── */
  function readHash() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    state.cat = h.get("cat") || "";
    state.mode = MODES.some((m) => m.id === h.get("mode")) ? h.get("mode") : "masonry";
    state.loc = h.get("loc") || "";
  }
  function writeHash() {
    const p = new URLSearchParams();
    if (state.cat) p.set("cat", state.cat);
    if (state.mode !== "masonry") p.set("mode", state.mode);
    if (state.loc) p.set("loc", state.loc);
    history.replaceState(null, "", p.toString() ? "#" + p.toString() : location.pathname);
  }

  /* ── dane ───────────────────────────────────────────────────────────── */
  async function boot() {
    readHash();
    applyTheme((WM.store && WM.store.prefs.read().theme) || "midnight");
    buildModes();
    buildThemes();
    bindSearch();

    try {
      const res = await fetch("data/media.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.all = data.items;
      buildChips(data.categories);
    } catch (err) {
      $(".g-main").innerHTML = '<p class="empty"><b>Nie udało się wczytać indeksu multimediów.</b><br>' +
        esc(err.message) + "<br>Uruchom <code>python3 tools/build_warsaw_media.py</code>.</p>";
      console.error(err);
      return;
    }
    render();
  }

  function filtered() {
    return state.all.filter((it) => {
      if (state.cat && it.cat !== state.cat) return false;
      if (state.loc && it.locationId !== state.loc) return false;
      if (state.q) {
        const q = state.q.toLowerCase();
        if (!(it.title_pl + " " + it.title + " " + (it.note_pl || "")).toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  /* ── filtry ─────────────────────────────────────────────────────────── */
  function buildChips(cats) {
    const box = $("#chips");
    const total = state.all.length;
    box.innerHTML =
      '<button class="chip" data-cat="" aria-pressed="' + !state.cat + '">Wszystkie <span class="n">' + total + "</span></button>" +
      cats.map((c) =>
        '<button class="chip" data-cat="' + c.id + '" aria-pressed="' + (state.cat === c.id) + '">' +
        esc(c.name_pl) + ' <span class="n">' + (state.all.filter((i) => i.cat === c.id).length) + "</span></button>").join("");
    $$(".chip", box).forEach((b) => b.addEventListener("click", () => {
      state.cat = b.dataset.cat;
      state.loc = "";
      $$(".chip", box).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      writeHash();
      render();
    }));
    $("#countAll").textContent = total + " plików";
  }

  function buildModes() {
    const box = $("#modes");
    box.innerHTML = MODES.map((m) =>
      '<button type="button" data-mode="' + m.id + '" aria-pressed="' + (m.id === state.mode) + '" ' +
      'title="' + esc(m.name_pl) + '">' + m.label + "</button>").join("");
    $$("button", box).forEach((b) => b.addEventListener("click", () => {
      state.mode = b.dataset.mode;
      $$("button", box).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      writeHash();
      render();
    }));
  }

  function buildThemes() {
    const box = $("#themes");
    box.innerHTML = THEMES.map((t) =>
      '<button type="button" data-theme="' + t.id + '" aria-pressed="false" title="' + esc(t.name_pl) + '" ' +
      'style="background:' + t.color + '"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">' +
      esc(t.name_pl) + "</span></button>").join("");
    $$("button", box).forEach((b) => b.addEventListener("click", () => {
      applyTheme(b.dataset.theme);
      if (WM.store) WM.store.prefs.write(Object.assign(WM.store.prefs.read(), { theme: b.dataset.theme }));
    }));
  }

  function applyTheme(id) {
    document.documentElement.dataset.theme = id;
    $$("#themes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === id)));
  }

  function bindSearch() {
    const input = $("#q");
    input.addEventListener("input", () => { state.q = input.value; render(); });
  }

  /* ── render ─────────────────────────────────────────────────────────── */
  function card(it, i, extraClass) {
    const isVideo = it.type === "video";
    const ph = it.thumb
      ? '<img src="' + it.thumb + '" alt="' + esc(it.title_pl) + '" loading="lazy">'
      : '<div style="aspect-ratio:16/9;display:grid;place-items:center;color:var(--ink-4);font-family:var(--font-display);font-size:1.4rem">◉</div>';
    const loc = it.locationId
      ? '<span class="loc">' + (it.locationMatch === "title" ? "≈ " : "") +
        esc(it.locationId.replace(/-/g, " ")) + "</span>" : "";
    return '<article class="card ' + (extraClass || "") + '" data-i="' + i + '" tabindex="0" role="button" ' +
      'aria-label="' + esc(it.title_pl) + '">' +
      '<div class="ph">' + ph + loc +
      (isVideo ? '<span class="play"><i>▶</i></span>' : "") +
      "</div>" +
      '<div class="meta"><p class="cat">' + catName(it.cat) + "</p>" +
      "<h4>" + esc(it.title_pl) + "</h4>" +
      (it.note_pl ? "<small>" + esc(it.note_pl.slice(0, 90)) + "</small>" : "") +
      "</div></article>";
  }

  function catName(id) {
    const map = { photo: "Zdjęcia", keyframes: "Kadry", shots: "Ujęcia", characters: "Postacie",
      video: "Filmy", trailer: "Zwiastuny", reconstruction: "Rekonstrukcje", logos: "Loga" };
    return map[id] || id;
  }

  function render() {
    const list = filtered();
    state.items = list;
    const main = $(".g-main");
    document.body.className = "mode-" + state.mode;
    $("#countNow").textContent = list.length;
    $("#locBadge").hidden = !state.loc;
    if (state.loc) $("#locBadge").textContent = "Miejsce: " + state.loc.replace(/-/g, " ");

    if (!list.length) {
      main.innerHTML = '<p class="empty"><b>Brak plików dla tych filtrów.</b><br>Zmień kategorię lub wyczyść wyszukiwanie.</p>';
      return;
    }

    if (state.mode === "slider") return renderSlider(list, main);
    if (state.mode === "editorial") return renderEditorial(list, main);

    main.innerHTML = '<div class="g-grid">' +
      list.map((it, i) => card(it, i)).join("") + "</div>";
    bindCards(main);
  }

  function renderSlider(list, main) {
    const i = Math.min(Math.max(state.idx, 0), list.length - 1);
    const it = list[i];
    main.innerHTML =
      '<div class="stage">' +
        '<img src="' + (it.src || it.thumb) + '" alt="' + esc(it.title_pl) + '">' +
        '<span class="badge">' + catName(it.cat) + (it.type === "video" ? " · wideo" : "") + "</span>" +
        '<div class="cap"><h3>' + esc(it.title_pl) + "</h3>" +
        (it.note_pl ? "<p>" + esc(it.note_pl) + "</p>" : "") + "</div>" +
      "</div>" +
      '<div class="nav">' +
        '<button type="button" id="sPrev" aria-label="Poprzedni">←</button>' +
        '<span class="pos">' + (i + 1) + " / " + list.length + "</span>" +
        '<button type="button" id="sNext" aria-label="Następny">→</button>' +
        '<span class="sp"></span><button type="button" id="sOpen" aria-label="Otwórz pełny ekran">⛶</button>' +
      "</div>" +
      '<div class="thumbs">' + list.slice(0, 40).map((x, n) =>
        '<button type="button" data-n="' + n + '" aria-pressed="' + (n === i) + '" aria-label="' + esc(x.title_pl) + '">' +
        '<img src="' + (x.thumb || x.src) + '" alt="" loading="lazy"></button>').join("") + "</div>";
    $("#sPrev").addEventListener("click", () => { state.idx = (i - 1 + list.length) % list.length; renderSlider(list, main); });
    $("#sNext").addEventListener("click", () => { state.idx = (i + 1) % list.length; renderSlider(list, main); });
    $("#sOpen").addEventListener("click", () => openLightbox(i));
    $$(".thumbs button", main).forEach((b) => b.addEventListener("click", () => {
      state.idx = Number(b.dataset.n); renderSlider(list, main);
    }));
    state.idx = i;
  }

  function renderEditorial(list, main) {
    const lead = list[0];
    main.innerHTML =
      '<div class="g-grid">' +
        '<article class="lead" data-i="0" tabindex="0" role="button">' +
          '<div class="ph"><img src="' + (lead.src || lead.thumb) + '" alt="' + esc(lead.title_pl) + '"></div>' +
          "<div><p class='cat' style='font-family:var(--font-mono);font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin:0 0 .4rem'>" +
            catName(lead.cat) + "</p><h3>" + esc(lead.title_pl) + "</h3>" +
            "<p>" + esc(lead.note_pl || "") + "</p></div>" +
        "</article>" +
        list.slice(1, 25).map((it, n) => card(it, n + 1)).join("") +
      "</div>";
    bindCards(main);
  }

  function bindCards(root) {
    $$(".card, .lead", root).forEach((el) => {
      const open = () => openLightbox(Number(el.dataset.i));
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  /* ── lightbox ───────────────────────────────────────────────────────── */
  function openLightbox(i) {
    const list = state.items;
    if (!list.length) return;
    state.idx = (i + list.length) % list.length;
    const it = list[state.idx];
    const box = $("#lb");

    const media = it.type === "video"
      ? '<video src="' + it.src + '" poster="' + (it.thumb || "") + '" controls autoplay playsinline></video>'
      : '<img src="' + it.src + '" alt="' + esc(it.title_pl) + '">';

    const locBtn = it.locationId
      ? '<a class="btn primary" href="index.html#loc=' + it.locationId + '">Otwórz miejsce na mapie' +
        (it.locationMatch === "title" ? " (wg tytułu)" : "") + "</a>" +
        (it.locationMatch === "title"
          ? '<p class="muted" style="font-size:.68rem">Miejsce wynika z tytułu kadru — do potwierdzenia w panelu produkcji.</p>'
          : "")
      : "";
    const link = it.link
      ? '<a class="btn" href="' + it.link + '">' +
        (it.plateId ? "Dossier płyty" : "Moduł źródłowy") + "</a>"
      : "";

    $(".stage", box).innerHTML = media +
      '<button class="close" type="button" aria-label="Zamknij">×</button>' +
      '<button class="arrow prev" type="button" aria-label="Poprzedni">←</button>' +
      '<button class="arrow next" type="button" aria-label="Następny">→</button>' +
      '<span class="pos">' + (state.idx + 1) + " / " + list.length + "</span>";
    $(".side", box).innerHTML =
      '<p class="cat">' + catName(it.cat) + " · " + (it.type === "video" ? "wideo" : "obraz") + "</p>" +
      "<h2>" + esc(it.title_pl) + "</h2>" +
      (it.title ? '<p class="muted" style="font-size:.72rem">' + esc(it.title) + "</p>" : "") +
      (it.note_pl ? "<p>" + esc(it.note_pl) + "</p>" : "") +
      "<dl>" +
        (it.w ? "<div><dt>Wymiar</dt><dd>" + it.w + " × " + it.h + " px</dd></div>" : "") +
        "<div><dt>Źródło</dt><dd>" + esc(it.source) + "</dd></div>" +
      "</dl>" +
      '<div class="acts">' + locBtn + link +
        (it.src ? '<a class="btn" href="' + it.src + '" download>Pobierz plik</a>' : "") +
      "</div>";

    box.classList.add("is-open");
    document.body.style.overflow = "hidden";
    $(".close", box).addEventListener("click", closeLightbox);
    $(".prev", box).addEventListener("click", () => openLightbox(state.idx - 1));
    $(".next", box).addEventListener("click", () => openLightbox(state.idx + 1));
    $(".close", box).focus();
  }

  function closeLightbox() {
    const box = $("#lb");
    box.classList.remove("is-open");
    document.body.style.overflow = "";
    const v = $("video", box);
    if (v) v.pause();
  }

  document.addEventListener("keydown", (e) => {
    const open = $("#lb").classList.contains("is-open");
    if (!open) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(state.idx - 1);
    if (e.key === "ArrowRight") openLightbox(state.idx + 1);
  });

  $("#lb").addEventListener("click", (e) => { if (e.target.id === "lb") closeLightbox(); });

  window.addEventListener("hashchange", () => { readHash(); render(); });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
