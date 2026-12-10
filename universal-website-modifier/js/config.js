/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — configuration backbone
 * UWM.config holds the live configuration object.
 * UWM.defaultConfig() returns a fresh, deep-cloned default.
 * UWM.saveConfig()/loadConfig()/resetConfig() persist to localStorage.
 * Everything here is plain data + helpers — no DOM, no side effects
 * beyond localStorage. Selecting a project NEVER mutates a repo.
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});
  const STORAGE_KEY = 'uwm.config.v1';
  const TOKEN_KEY = 'uwm.ghtoken.v1';
  const REPO_KEY = 'uwm.repo.v1';

  /* ---- 8 layout variants (advanced responsive menu system) ------------ */
  const LAYOUT_VARIANTS = [
    { id: 'classic',      name: 'Classic',          columns: 12, structure: 'classic' },
    { id: 'leftSidebar',  name: 'Left Sidebar',     columns: 12, structure: 'leftSidebar' },
    { id: 'rightSidebar', name: 'Right Sidebar',    columns: 12, structure: 'rightSidebar' },
    { id: 'dualSidebar',  name: 'Dual Sidebar',     columns: 12, structure: 'dualSidebar' },
    { id: 'wideContent',  name: 'Wide Content',     columns: 12, structure: 'wideContent' },
    { id: 'dashboard',    name: 'Dashboard',        columns: 12, structure: 'dashboard' },
    { id: 'magazine',     name: 'Magazine',         columns: 12, structure: 'magazine' },
    { id: 'minimal',      name: 'Minimal',          columns: 1,  structure: 'minimal' },
  ];

  /* ---- allowed column-count options ------------------------------------- */
  const COLUMN_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 12];

  /* ---- column ratio presets --------------------------------------------- */
  const COLUMN_RATIOS = ['equal','2-1','1-2','3-1','1-3','1-4','4-1','sidebar'];

  /* ---- menu display modes ---------------------------------------------- */
  const DISPLAY_MODES = ['full','icons','icons-labels'];

  /* ---- 8 color themes (palettes drive the live preview) ------------------ */
  const COLOR_THEMES = [
    { id: 'dark',         name: 'Dark',         bg:'#0f1115', surface:'#171a21', surface2:'#1f2430', text:'#e7ebf3', muted:'#9aa3b2', accent:'#5b8cff', border:'#2a3040' },
    { id: 'light',        name: 'Light',        bg:'#f6f7f9', surface:'#ffffff', surface2:'#eef0f4', text:'#1a1d24', muted:'#5b6470', accent:'#2f6fed', border:'#d8dce4' },
    { id: 'graphite',     name: 'Graphite',     bg:'#1c1d20', surface:'#26282c', surface2:'#303338', text:'#e8e8ea', muted:'#9a9ca3', accent:'#8a8f99', border:'#3a3d42' },
    { id: 'neon',         name: 'Neon',         bg:'#0a0a12', surface:'#12121f', surface2:'#1a1a2b', text:'#f0f0ff', muted:'#8a8aa8', accent:'#ff2d95', border:'#2a2a40' },
    { id: 'bluetech',     name: 'Blue technology', bg:'#06121f', surface:'#0c1c2e', surface2:'#112739', text:'#e6f0ff', muted:'#7fa8c8', accent:'#22d3ee', border:'#153248' },
    { id: 'warm',         name: 'Warm neutral', bg:'#f4efe7', surface:'#fbf7f0', surface2:'#ece2d3', text:'#2b2520', muted:'#7a6f62', accent:'#c0653a', border:'#d8ccbb' },
    { id: 'monochrome',   name: 'Minimal monochrome', bg:'#fafafa', surface:'#ffffff', surface2:'#f0f0f0', text:'#111111', muted:'#6b6b6b', accent:'#111111', border:'#e0e0e0' },
    { id: 'custom',       name: 'Custom colors', bg:'#101418', surface:'#1a1f25', surface2:'#232a31', text:'#e9eef4', muted:'#8b94a3', accent:'#3b82f6', border:'#2c3440' },
  ];

  /* ---- helpers ------------------------------------------------------------ */
  function range(min, max, step, val) { return { type:'range', min, max, step, value: val }; }
  function num(val) { return { type:'number', value: val }; }
  function txt(val) { return { type:'text', value: val }; }
  function sel(opts, val) { return { type:'select', options: opts, value: val }; }
  function chk(val) { return { type:'checkbox', value: !!val }; }

  /* a single background control block */
  function bg(color) {
    return {
      color: color || '#1f2430',
      gradient: false,
      gradientType: 'linear',   // linear | radial
      gradientStops: ['#1f2430', '#0f1115'],
      transparent: false,
      preset: 'custom',         // light | dark | custom
    };
  }

  /* a single menu control block */
  function menu(over) {
    const m = {
      enabled: true,
      position: 'top',
      items: 5,
      width: 'auto',
      height: 56,
      bgColor: '#171a21',
      textColor: '#e7ebf3',
      fontSize: 14,
      activeColor: '#5b8cff',
      hover: true,
      borders: true,
      radius: 8,
      positioning: 'static',   // static | sticky | fixed
      // advanced responsive menu behaviors
      collapsible: true,       // rozwijalne / zwijane
      display: 'full',         // full | icons | icons-labels
      autoHide: false,         // automatyczne ukrywanie
      slideOut: false,         // wysuwanie po kliknięciu
    };
    return Object.assign(m, over || {});
  }

  function defaultConfig() {
    return {
      meta: {
        appName: 'UNIVERSAL WEBSITE MODIFIER',
        generatedAt: '',
      },
      /* ---- GitHub / project selection (read-only discovery) ---- */
      project: {
        repo: 'adrianmikigo-cloud/adrianmikigo-cloud.github.io',
        branch: '',            // filled after repo load
        defaultBranch: '',
        projectDirectory: '',  // selected root project folder
        subdirectory: '',      // selected nested folder
        selectedPaths: [],     // multi-select of subdirectories
        structure: [],         // discovered tree (array of {path,type,name})
        fileCount: 0,
        projectName: '',
      },
      /* ---- 1. main layout ---- */
      mainLayout: {
        columns: 12,                  // desktop column count (kept for backward compat)
        columnsTablet: 6,             // tablet column count
        columnsMobile: 1,             // mobile column count
        columnGap: 24,                // spacing between columns
        columnRatio: 'equal',         // equal | 2-1 | 1-2 | 3-1 | 1-3 | 1-4 | 4-1 | sidebar
        mainContentWidth: 'container',   // container | wide | full
        maxContentWidth: 1200,
        sidebarPosition: 'right',        // left | right | both | none
        sidebarWidth: 300,
        mainContentAlignment: 'start',   // start | center | end | stretch
        gridLayout: 'flex',              // flex | grid | block
        responsiveLayout: true,
        containerSpacing: 24,
        internalSpacing: 20,
        externalSpacing: 40,
      },
      /* ---- 2. backgrounds ---- */
      backgrounds: {
        main:        bg('#0f1115'),
        header:      bg('#171a21'),
        nav:         bg('#171a21'),
        content:     bg('#0f1115'),
        leftSidebar: bg('#171a21'),
        rightSidebar:bg('#171a21'),
        footer:      bg('#111418'),
        card:        bg('#1f2430'),
        section:     bg('#14171c'),
      },
      /* ---- 3. menus ---- */
      menus: {
        topHorizontal: menu({ position:'top' }),
        leftVertical:   menu({ position:'left', width:240, height:0, fontSize:14 }),
        rightVertical:  menu({ position:'right', width:220, height:0, fontSize:14 }),
        bottomFixed:    menu({ position:'bottom', height:48 }),
        secondary:      menu({ position:'secondary', height:40, enabled:false }),
        mobile:         menu({ position:'mobile', height:52, enabled:true }),
      },
      /* ---- 4. sidebars ---- */
      sidebars: {
        left:  { enabled:true,  width:280, sections:4, background:bg('#171a21'), position:'left',  sticky:true,
                collapsible:true, display:'full', autoHide:false, slideOut:false },
        right: { enabled:true,  width:300, sections:3, background:bg('#171a21'), position:'right', sticky:false,
                collapsible:true, display:'icons-labels', autoHide:false, slideOut:false },
      },
      /* ---- 5. footer ---- */
      footer: {
        enabled: true,
        columns: 4,
        height: 220,
        background: bg('#111418'),
        textColor: '#9aa3b2',
        sections: 4,
        socialLinks: true,
        copyright: true,
        additionalNav: true,
        sticky: false,
      },
      /* ---- 6. header ---- */
      header: {
        height: 72,
        logoPosition: 'left',     // left | center | right
        logoSize: 36,
        sections: 3,
        searchBar: true,
        userMenu: true,
        mainNav: true,
        background: bg('#171a21'),
        sticky: true,
        transparent: false,
      },
      /* ---- 7. design presets ---- */
      design: {
        layoutVariant: 'classic',
        colorTheme: 'dark',
      },
      /* ---- 8. additional modifications ---- */
      additional: {
        typography: {
          fontFamily: 'Inter, system-ui, sans-serif',
          baseSize: 16,
          headings: 'bold',          // bold | semibold | normal
          lineHeight: 1.6,
        },
        fontSizes: { body:16, small:13, large:20, heading:32, hero:56 },
        buttons:   { radius:8,  padding:'10px 18px', variant:'filled' },
        cards:     { radius:12, padding:20, shadow:true, border:true },
        borders:   { width:1, style:'solid', color:'#2a3040' },
        shadows:   { enabled:true, intensity:'medium' },
        borderRadius:{ small:6, medium:10, large:16, pill:999 },
        images:     { proportions:'16:9', galleryLayout:'grid', contentSpacing:24 },
        animations: { enabled:true, hover:true, transitions:true },
        responsive: { breakpoints:'standard', mobileNav:true, desktopNav:true },
        customInstructions: '',
      },
      /* ---- 9. modification mode (multi-select) ---- */
      mode: {
        structureOnly: false,
        visualOnly: false,
        fullModification: true,
      },
    };
  }

  /* resolve a background config to a CSS value */
  function resolveBackground(b) {
    if (!b) return 'transparent';
    if (b.transparent) return 'transparent';
    if (b.gradient) {
      const s = b.gradientStops && b.gradientStops.length >= 2
        ? b.gradientStops
        : [b.color || '#1f2430', '#0f1115'];
      const angle = b.gradientType === 'radial'
        ? 'radial-gradient(circle at center, '
        : 'linear-gradient(135deg, ';
      return angle + s.join(', ') + ')';
    }
    return b.color || '#1f2430';
  }

  function getTheme(id) {
    return COLOR_THEMES.find(t => t.id === id) || COLOR_THEMES[0];
  }
  function getLayout(id) {
    return LAYOUT_VARIANTS.find(l => l.id === id) || LAYOUT_VARIANTS[0];
  }

  /* deep clone (config is plain JSON-serializable data) */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function saveConfig() {
    try {
      UWM.config.meta.generatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(UWM.config));
      return true;
    } catch (e) { return false; }
  }
  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      // merge over defaults so new fields always exist
      UWM.config = deepMerge(defaultConfig(), parsed);
      return true;
    } catch (e) { return false; }
  }
  function resetConfig() {
    // reset the working config to defaults. The saved snapshot in localStorage
    // is intentionally kept so the user can still click "Load config" to
    // restore the previously saved configuration.
    UWM.config = defaultConfig();
  }
  function deepMerge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over.slice() : base.slice();
    if (base && typeof base === 'object') {
      const out = {};
      Object.keys(base).forEach(k => { out[k] = base[k]; });
      if (over && typeof over === 'object') {
        Object.keys(over).forEach(k => {
          if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
            out[k] = deepMerge(base[k], over[k]);
          } else {
            out[k] = over[k];
          }
        });
      }
      return out;
    }
    return over === undefined ? base : over;
  }

  /* token / repo persistence (token never lives in source code) */
  function setToken(t) { try { localStorage.setItem(TOKEN_KEY, t || ''); } catch (e) {} }
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setRepo(r) { try { localStorage.setItem(REPO_KEY, r || ''); } catch (e) {} }
  function getRepo() { try { return localStorage.getItem(REPO_KEY) || ''; } catch (e) { return ''; } }

  UWM.LAYOUT_VARIANTS = LAYOUT_VARIANTS;
  UWM.COLOR_THEMES = COLOR_THEMES;
  UWM.COLUMN_OPTIONS = COLUMN_OPTIONS;
  UWM.COLUMN_RATIOS = COLUMN_RATIOS;
  UWM.DISPLAY_MODES = DISPLAY_MODES;
  UWM.defaultConfig = defaultConfig;
  UWM.clone = clone;
  UWM.resolveBackground = resolveBackground;
  UWM.getTheme = getTheme;
  UWM.getLayout = getLayout;
  UWM.saveConfig = saveConfig;
  UWM.loadConfig = loadConfig;
  UWM.resetConfig = resetConfig;
  UWM.setToken = setToken;
  UWM.getToken = getToken;
  UWM.setRepo = setRepo;
  UWM.getRepo = getRepo;
})(window);
