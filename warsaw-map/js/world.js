/* ============================================================================
   WARSAW MAP — świat gry i księga (Faza 6)
   Łączy atlas z grą FIVE VOICES (cinematic/) i interaktywną księgą (book/).
   Dane gry: data/world.json (migawka z cinematic/js/data.js), rozkładówki:
   window.BOOK_SPREADS z book/js/chapters.js.
   Ujawnia window.WM.world (testy).
   ========================================================================== */
(function () {
  "use strict";
  const WM = (window.WM = window.WM || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const APPROVED = {
    zosia: "https://adrianmikigo-cloud.github.io/04/assets/media/characters/char-01-zosia-v03-arcane-painted.png",
    kuba: "https://adrianmikigo-cloud.github.io/04/assets/media/characters/char-02-kuba-v03-arcane-painted.png",
    mila: "https://adrianmikigo-cloud.github.io/04/assets/media/characters/char-03-mila-v03-arcane-painted.png",
    antek: "https://adrianmikigo-cloud.github.io/04/assets/media/characters/char-04-antek-v03-arcane-painted.png",
    nina: "https://adrianmikigo-cloud.github.io/04/assets/media/characters/char-05-nina-v03-arcane-painted.png",
  };

  const getJSON = (url) => fetch(url, { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(url + " → HTTP " + r.status);
    return r.json();
  });

  let data = null;
  let heroes = [];

  async function boot() {
    try {
      const [, world, heroData] = await Promise.all([
        WM.store.init(),
        getJSON("data/world.json"),
        getJSON("https://adrianmikigo-cloud.github.io/04/assets/data/heroes.json"),
      ]);
      data = world;
      heroes = (heroData && heroData.characters) || [];
      renderHero();
      renderMissions();
      renderPlaces();
      renderCast();
      renderBook();
    } catch (err) {
      console.error("[WARSAW MAP] świat gry:", err);
      const kpi = $("#worldKpi");
      if (kpi) kpi.innerHTML = '<div><b>!</b><span>błąd: ' + esc(err.message) + "</span></div>";
    }
  }

  function renderHero() {
    $("#worldTitle").textContent = data.title || "Ulica Pięciu Głosów";
    $("#worldLede").textContent = data.missions.length + " misji, " + data.places.length +
      " miejsc na mapie Warszawy i " + ((window.BOOK_SPREADS || []).length) +
      " rozkładówki. Gra filmowa i księga korzystają z tego samego atlasu co serial.";
    const spreads = (window.BOOK_SPREADS || []).length;
    $("#worldKpi").innerHTML = [
      [data.missions.length, "misje"],
      [data.places.length, "miejsca w atlasie"],
      [data.cast.length, "postacie"],
      [spreads, "rozkładówki"],
    ].map(([n, label]) => "<div><b>" + n + "</b><span>" + esc(label) + "</span></div>").join("");
  }

  function renderMissions() {
    const box = $("#missionList");
    if (!box) return;
    box.innerHTML = data.missions.map((m) => {
      const cast = (m.cast || []).map((c) => {
        const ch = data.cast.find((x) => x.id === c);
        return '<span class="chip">' + esc(ch ? ch.name : c) + "</span>";
      }).join("");
      return '<article class="mission">' +
        '<span class="mission-num">MISJA ' + esc(m.number) + " · " + esc(m.chapter) + "</span>" +
        "<h3>" + esc(m.title) + "</h3>" +
        '<span class="loc">' + esc(m.location) + "</span>" +
        "<p>" + esc(m.description) + "</p>" +
        '<div class="chips">' + cast + "</div>" +
      "</article>";
    }).join("");
  }

  function renderPlaces() {
    const box = $("#placeList");
    if (!box) return;
    box.innerHTML = data.places.map((p) => {
      const loc = p.map && p.map.id ? WM.store.byId(p.map.id) : null;
      const link = loc
        ? '<a href="index.html?place=' + encodeURIComponent(loc.id) + '">↗ ' + esc(loc.name_pl) + "</a>"
        : '<span class="badge badge-fiction">' + esc((p.map && p.map.label) || "fikcja") + "</span>";
      return '<article class="place">' +
        '<span class="sub">' + esc(p.sub) + "</span>" +
        "<h3>" + esc(p.name) + "</h3>" +
        "<p>" + esc(p.note) + "</p>" +
        '<div class="mapline">' + link +
          (loc ? '<span class="badge">' + esc(p.map.precision || "") + "</span>" : "") +
        "</div>" +
      "</article>";
    }).join("");
  }

  function renderCast() {
    const box = $("#castList");
    if (!box) return;
    box.innerHTML = data.cast.map((c) => {
      const hero = heroes.find((h) => h.id.endsWith("-" + c.id));
      const src = APPROVED[c.id] || (c.image ? "https://adrianmikigo-cloud.github.io/04/assets/img-webp/" + c.image : "");
      return '<article class="cast">' +
        (src ? '<img src="' + esc(src) + '" alt="' + esc(c.name) + '" loading="lazy">' : "") +
        "<b>" + esc(c.name) + "</b>" +
        "<span>" + esc((hero && hero.role) || "postać gry") + "</span>" +
      "</article>";
    }).join("");
  }

  function renderBook() {
    const box = $("#bookStrip");
    if (!box) return;
    const spreads = window.BOOK_SPREADS || [];
    if (!spreads.length) {
      box.innerHTML = '<p class="lede">Księga niedostępna — otwórz <a href="https://adrianmikigo-cloud.github.io/04/book/">book/</a>.</p>';
      return;
    }
    let lastGroup = null;
    box.innerHTML = spreads.map((s, i) => {
      const open = s.group !== lastGroup
        ? '<span class="book-group-label">' + esc(s.group) + "</span>"
        : "";
      lastGroup = s.group;
      return open +
        '<a class="book-card" href="https://adrianmikigo-cloud.github.io/04/book/index.html#s=' + i + '" title="' + esc(s.title) + '">' +
          '<img src="' + esc(s.thumb || "") + '" alt="" loading="lazy">' +
          "<b>" + esc(s.pages || "") + "</b>" +
          "<span>" + esc(s.short || s.title) + "</span>" +
        "</a>";
    }).join("");
  }

  WM.world = {
    boot,
    get data() { return data; },
    get spreads() { return window.BOOK_SPREADS || []; },
  };

  boot();
})();
