import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Sidebar, { type EffectState, type PaintState, type SidebarTab } from "./components/Sidebar";
import { MATERIALS, NODES, CATEGORIES } from "./data/names";
import { tr, useI18n } from "./i18n";
import {
  EVT_SHOWCASE_END,
  EVT_SHOWCASE_STATE,
  EVT_TOGGLE_PART,
  GlbCarScene,
  ORIGINAL_PAINT,
  type PartInfo,
  type Studio,
  type ViewName,
  type ViewState,
} from "./three/scene";

type Theme = "light" | "dark";
type ViewMode = ViewName | null;

const THEME_KEY = "audi-atlas-theme";
const MODEL_URL = "models/audi-r8.glb";

function detectTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // brak localStorage
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const FX_DEFAULTS: EffectState = {
  explode: 0,
  xray: false,
  wireframe: false,
  labels: false,
  autoRotate: false,
  turntable: false,
  showcase: false,
  bloomHint: true,
  matcap: false,
  matcapKind: "clay",
  studio: "day",
  envIntensity: 1,
  ghostOpacity: 0.35,
};

const PAINT_DEFAULTS: PaintState = {
  paint: ORIGINAL_PAINT,
  paintFinish: "gloss",
  caliper: null,
};

const VIEW_BUTTONS: { id: ViewName; key: "view34" | "viewSide" | "viewRear" | "viewTop" | "viewFront" | "viewBack" | "viewLow" | "viewCabin" }[] = [
  { id: "34f", key: "view34" },
  { id: "side", key: "viewSide" },
  { id: "34r", key: "viewRear" },
  { id: "top", key: "viewTop" },
  { id: "front", key: "viewFront" },
  { id: "back", key: "viewBack" },
  { id: "low", key: "viewLow" },
  { id: "cabin", key: "viewCabin" },
];

export default function App() {
  const { t, lang, toggleLang } = useI18n();
  const [theme, setTheme] = useState<Theme>(detectTheme);
  const [collapsed, setCollapsed] = useState(() => typeof window !== "undefined" && window.innerWidth < 860);
  const [tab, setTab] = useState<SidebarTab>("parts");

  const [fx, setFx] = useState<EffectState>(FX_DEFAULTS);
  const [paint, setPaint] = useState<PaintState>(PAINT_DEFAULTS);
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [isolate, setIsolate] = useState(false);

  const [parts, setParts] = useState<PartInfo[]>([]);
  const [stats, setStats] = useState<{ parts: number; tris: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errMsg, setErrMsg] = useState("");
  const [activeView, setActiveView] = useState<ViewMode>("34f");
  const [webglOk, setWebglOk] = useState(true);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GlbCarScene | null>(null);

  // —————————————————————————————— motyw strony
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignorujemy
    }
  }, [theme]);

  // —————————————————————————————— inicjalizacja sceny 3D (raz)
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    // Szybki test WebGL 2 — bez niego Three.js rzuciłby wyjątek zamiast ładnego komunikatu.
    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2");
      if (!gl) {
        setWebglOk(false);
        setPhase("error");
        setErrMsg("WebGL 2");
        return;
      }
    } catch {
      setWebglOk(false);
      setPhase("error");
      setErrMsg("WebGL 2");
      return;
    }

    const initial: ViewState = {
      selected: null,
      hidden: new Set(),
      isolate: false,
      explode: 0,
      xray: false,
      wireframe: false,
      labels: false,
      showcase: false,
      matcap: false,
      matcapKind: "clay",
      studio: "day",
      envIntensity: 1,
      autoRotate: false,
      turntable: false,
      paint: ORIGINAL_PAINT,
      paintFinish: "gloss",
      caliper: null,
      ghostOpacity: 0.35,
    };

    let scene: GlbCarScene | null = null;
    try {
      scene = new GlbCarScene(wrap, initial, {
        onLoaded(_parts, st) {
          setParts(_parts);
          setStats({ parts: st.parts, tris: st.tris });
          setProgress(1);
          setPhase("ready");
        },
        onProgress(r) {
          setProgress((prev) => Math.max(prev, Math.min(0.99, r)));
        },
        onError(err) {
          setPhase("error");
          setErrMsg(err instanceof Error ? err.message : String(err));
        },
        onSelect(id) {
          setSelected(id);
        },
        onLabelClick(id) {
          setSelected(id);
        },
      });
    } catch (err) {
      setWebglOk(false);
      setPhase("error");
      setErrMsg(err instanceof Error ? err.message : String(err));
      return;
    }
    sceneRef.current = scene;
    scene.loadModel(`${import.meta.env.BASE_URL}${MODEL_URL}`);

    const onShowcaseEnd = () => {
      setFx((f) => ({ ...f, showcase: false, xray: false, wireframe: false, matcap: false, explode: 0 }));
    };
    const onShowcaseState = (ev: Event) => {
      const d = (ev as CustomEvent<{ explode: number; xray: boolean; wireframe: boolean; matcap: boolean }>).detail;
      setFx((f) => ({ ...f, explode: d.explode, xray: d.xray, wireframe: d.wireframe, matcap: d.matcap }));
    };
    const onTogglePart = (ev: Event) => {
      const id = (ev as CustomEvent<string>).detail;
      if (!id) return;
      setHidden((h) => {
        const n = new Set(h);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      });
    };
    window.addEventListener(EVT_SHOWCASE_END, onShowcaseEnd);
    window.addEventListener(EVT_SHOWCASE_STATE, onShowcaseState);
    window.addEventListener(EVT_TOGGLE_PART, onTogglePart);

    return () => {
      window.removeEventListener(EVT_SHOWCASE_END, onShowcaseEnd);
      window.removeEventListener(EVT_SHOWCASE_STATE, onShowcaseState);
      window.removeEventListener(EVT_TOGGLE_PART, onTogglePart);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // —————————————————————————————— stan → scena (jedno miejsce synchronizacji)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const state: ViewState = {
      selected,
      hidden,
      isolate,
      explode: fx.explode,
      xray: fx.xray,
      wireframe: fx.wireframe,
      labels: fx.labels,
      showcase: fx.showcase,
      matcap: fx.matcap,
      matcapKind: fx.matcapKind,
      studio: fx.studio,
      envIntensity: fx.envIntensity,
      autoRotate: fx.autoRotate,
      turntable: fx.turntable,
      paint: paint.paint,
      paintFinish: paint.paintFinish,
      caliper: paint.caliper,
      ghostOpacity: fx.ghostOpacity,
    };
    scene.update(state);
  }, [selected, hidden, isolate, fx, paint]);

  // język etykiet w scenie
  useEffect(() => {
    sceneRef.current?.refreshLabelTexts(lang);
  }, [lang]);

  // —————————————————————————————— akcje
  const onFx = useCallback(<K extends keyof EffectState>(k: K, v: EffectState[K]) => {
    setFx((f) => {
      const next = { ...f, [k]: v };
      // włączanie trybów wyklucza się nawzajem tam, gdzie ma to sens
      if (k === "xray" && v === true) {
        next.matcap = false;
      }
      if (k === "matcap" && v === true) {
        next.xray = false;
      }
      if (k === "wireframe" && v === true) {
        next.matcap = false;
      }
      if (f.showcase && (k === "xray" || k === "wireframe" || k === "matcap" || k === "explode")) {
        // ręczna zmiana efektu przerywa pokaz — scena dostaje showcase:false w update()
        next.showcase = false;
      }
      if (k === "showcase" && v === false) {
        // wyłączenie pokazu przyciskiem przywraca spokojny widok
        next.xray = false;
        next.wireframe = false;
        next.matcap = false;
        next.explode = 0;
      }
      return next;
    });
  }, []);

  const onPaint = useCallback(<K extends keyof PaintState>(k: K, v: PaintState[K]) => {
    setPaint((p0) => ({ ...p0, [k]: v }));
  }, []);

  const onSelect = useCallback((id: string | null) => {
    setSelected(id);
    if (!id) setIsolate(false);
  }, []);

  const onToggleHidden = useCallback((id: string) => {
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const onHideGroup = useCallback((ids: string[], hide: boolean) => {
    setHidden((h) => {
      const n = new Set(h);
      for (const id of ids) {
        if (hide) n.add(id);
        else n.delete(id);
      }
      return n;
    });
  }, []);

  const onShowAll = useCallback(() => setHidden(new Set()), []);

  const goto = useCallback((v: ViewName) => {
    sceneRef.current?.gotoView(v);
    setActiveView(v);
  }, []);

  // skróty klawiszowe
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        setSelected(null);
        setIsolate(false);
        return;
      }
      if (k === "e") {
        e.preventDefault();
        onFx("explode", fx.explode > 0.5 ? 0 : 1);
      } else if (k === "x") {
        e.preventDefault();
        onFx("xray", !fx.xray);
      } else if (k === "w") {
        e.preventDefault();
        onFx("wireframe", !fx.wireframe);
      } else if (k === "l") {
        e.preventDefault();
        onFx("labels", !fx.labels);
      } else if (k === "m") {
        e.preventDefault();
        onFx("matcap", !fx.matcap);
      } else if (k === "p") {
        e.preventDefault();
        setTab("paint");
      } else if (k === " ") {
        e.preventDefault();
        onFx("showcase", !fx.showcase);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fx, onFx]);

  const selInfo = selected ? NODES[selected] : null;
  const selPart = useMemo(() => parts.find((x) => x.id === selected) ?? null, [parts, selected]);

  const exportPng = useCallback(() => {
    const url = sceneRef.current?.snapshot();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `audi-atlas-${Date.now()}.png`;
    a.click();
  }, []);

  const resetAll = useCallback(() => {
    setFx(FX_DEFAULTS);
    setPaint(PAINT_DEFAULTS);
    setSelected(null);
    setHidden(new Set());
    setIsolate(false);
    sceneRef.current?.gotoView("34f");
    setActiveView("34f");
  }, []);

  const hud: string[] = [];
  if (fx.explode > 0) hud.push(t("hudExplode", { pct: Math.round(fx.explode * 100) }));
  if (fx.xray) hud.push(t("hudXray"));
  if (fx.wireframe) hud.push(t("hudWire"));
  if (fx.matcap) hud.push(t("hudMatcap"));
  if (fx.studio !== "day") hud.push(fx.studio.toUpperCase());
  if (fx.showcase) hud.push(t("hudShowcase"));

  const catName = (id: string) => {
    const c = CATEGORIES.find((x) => x.id === id);
    return c ? tr(c, lang) : id;
  };

  return (
    <div className={`atlas-app${collapsed ? " is-collapsed" : ""}`}>
      <aside className="atlas-sidebar" aria-label={t("tabParts")}>
        <Sidebar
          tab={tab}
          onTab={setTab}
          parts={parts}
          stats={stats}
          selected={selected}
          hidden={hidden}
          onSelect={onSelect}
          onToggleHidden={onToggleHidden}
          onShowAll={onShowAll}
          onHideGroup={onHideGroup}
          fx={fx}
          onFx={onFx}
          paint={paint}
          onPaint={onPaint}
        />
        <div className="atlas-sidefoot">
          <a href="https://sketchfab.com/3d-models/audi-r8-e17e438f076f4427a58d93aa779edaed" target="_blank" rel="noreferrer noopener">
            {t("attribution")}
          </a>
          <div className="keys">{t("keysHint")}</div>
          <div>
            {t("builtAt", { time: __BUILD_TIME__.slice(0, 16).replace("T", " "), sha: __BUILD_SHA__ })}
          </div>
        </div>
      </aside>

      <main className="atlas-stage">
        <div className="atlas-canvas-wrap" ref={wrapRef} />

        {/* pasek górny */}
        <div className="atlas-topbar">
          <button type="button" className="atlas-pill" onClick={() => setCollapsed((c) => !c)} aria-label={t("partsButton")}>
            {t("partsButton")}
          </button>
          <button type="button" className="atlas-pill" onClick={() => rotateStudio()} aria-label={t("studio")} title={t("studioHint")}>
            {fx.studio === "day" ? "☀️" : fx.studio === "night" ? "🌙" : fx.studio === "neon" ? "✦" : "◐"} {fx.studio.toUpperCase()}
          </button>
          <div className="spacer" />
          <button
            type="button"
            className="atlas-pill"
            aria-pressed={fx.labels}
            onClick={() => onFx("labels", !fx.labels)}
            title={t("labelsHint")}
          >
            {t("labels")}
          </button>
          <button type="button" className="atlas-pill" onClick={toggleLang} aria-label={lang === "pl" ? t("toEn") : t("toPl")}>
            {lang === "pl" ? "EN" : "PL"}
          </button>
          <button
            type="button"
            className="atlas-pill"
            onClick={() => setTheme((th) => (th === "light" ? "dark" : "light"))}
            aria-label={theme === "light" ? t("toDark") : t("toLight")}
            title={theme === "light" ? t("toDark") : t("toLight")}
          >
            {theme === "light" ? t("themeDark") : t("themeLight")}
          </button>
        </div>

        {/* panel zaznaczonej części */}
        {selInfo && selPart && (
          <div className="atlas-detail" role="dialog" aria-label={tr(selInfo, lang)}>
            <button type="button" className="close" onClick={() => onSelect(null)} aria-label={t("closeDetail")}>
              ✕
            </button>
            <h3>{tr(selInfo, lang)}</h3>
            <dl className="atlas-detail-grid">
              <dt>{t("category")}</dt>
              <dd>{catName(selInfo.cat)}</dd>
              <dt>{t("material")}</dt>
              <dd>{MATERIALS[selPart.material] ? tr(MATERIALS[selPart.material], lang) : selPart.material}</dd>
              <dt>{t("tris")}</dt>
              <dd>{selPart.tris.toLocaleString(lang === "pl" ? "pl-PL" : "en-US")}</dd>
              <dt>{t("verts")}</dt>
              <dd>{selPart.verts.toLocaleString(lang === "pl" ? "pl-PL" : "en-US")}</dd>
              <dt>{t("nodeName")}</dt>
              <dd>
                <code>{selPart.id}</code>
              </dd>
            </dl>
            <div className="atlas-detail-actions">
              <button type="button" className="atlas-btn is-primary" onClick={() => setIsolate((v) => !v)}>
                {isolate ? t("isolateOn") : t("isolateOff")}
              </button>
              <button type="button" className="atlas-btn" onClick={() => onToggleHidden(selPart.id)}>
                {hidden.has(selPart.id) ? t("showPart") : t("hidePart")}
              </button>
              <button type="button" className="atlas-btn" onClick={() => sceneRef.current?.focusPart(selPart.id)}>
                {t("focusPart")}
              </button>
            </div>
          </div>
        )}

        {/* widoki kamer */}
        <div className="atlas-views" aria-label={t("views")}>
          <div className="atlas-views-grid">
            {VIEW_BUTTONS.map((v) => (
              <button
                key={v.id}
                type="button"
                className="atlas-view-btn"
                aria-pressed={activeView === v.id}
                onClick={() => goto(v.id)}
              >
                {t(v.key)}
              </button>
            ))}
          </div>
          <div className="atlas-views-grid">
            <button type="button" className="atlas-view-btn" onClick={() => sceneRef.current?.fitView()}>
              {t("fitView")}
            </button>
            <button type="button" className="atlas-view-btn" onClick={exportPng}>
              {t("exportPng")}
            </button>
          </div>
        </div>

        {/* HUD efektów */}
        {hud.length > 0 && (
          <div className="atlas-hud">
            {hud.map((h) => (
              <span key={h} className={h.startsWith(t("hudExplode").split(" ")[0]) || h === t("hudShowcase") ? "is-accent" : ""}>
                {h}
              </span>
            ))}
          </div>
        )}

        {/* suwak rozkładanki */}
        <div className="atlas-bottombar">
          <label htmlFor="explode">{t("explode")}</label>
          <input
            id="explode"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={fx.explode}
            aria-label={t("explodeAria")}
            onChange={(e) => onFx("explode", Number(e.target.value))}
            onDoubleClick={() => onFx("explode", 0)}
          />
          <span className="pct">{Math.round(fx.explode * 100)}%</span>
          <button type="button" className="atlas-btn" onClick={resetAll} title={t("resetAll")}>
            {t("resetAll")}
          </button>
        </div>

        <a
          className="atlas-credit"
          href="https://sketchfab.com/3d-models/audi-r8-e17e438f076f4427a58d93aa779edaed"
          target="_blank"
          rel="noreferrer noopener"
        >
          “Audi R8” by wallon · CC BY 4.0
        </a>

        {/* ładowanie / błąd */}
        {phase !== "ready" && (
          <div className="atlas-overlay" role="status" aria-live="polite">
            <div className="atlas-overlay-card">
              {phase === "loading" && (
                <>
                  <h2>{t("loadingModel")}</h2>
                  <div className="atlas-progress">
                    <i style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                  <p>{t("loadingPct", { pct: Math.round(progress * 100) })}</p>
                  <p>{t("loadingHint")}</p>
                </>
              )}
              {phase === "error" && (
                <>
                  <h2>{t("loadFailed")}</h2>
                  {webglOk ? (
                    <div className="atlas-error">{errMsg || t("loadFailed")}</div>
                  ) : (
                    <div className="atlas-error">{t("webglMissing")}</div>
                  )}
                  {webglOk && (
                    <button
                      type="button"
                      className="atlas-btn is-primary"
                      onClick={() => {
                        setPhase("loading");
                        setErrMsg("");
                        setProgress(0);
                        sceneRef.current?.reload();
                      }}
                    >
                      {t("loadRetry")}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );

  function rotateStudio() {
    const order: Studio[] = ["day", "night", "neon", "mono"];
    const i = order.indexOf(fx.studio);
    const next = order[(i + 1) % order.length];
    onFx("studio", next);
    onFx("bloomHint", next !== "day");
    // przy zmianie studia dopasuj motyw UI (jasny dla „day”, ciemny dla reszty)
    setTheme(next === "day" ? "light" : "dark");
  }
}
