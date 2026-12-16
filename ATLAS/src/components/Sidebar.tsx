import { useMemo, useState } from "react";
import { CATEGORIES, MATERIALS, NODES, type CatId } from "../data/names";
import { tr, useI18n } from "../i18n";
import type { MatcapKind, PartInfo, Studio } from "../three/scene";

export type SidebarTab = "parts" | "effects" | "paint";

export interface EffectState {
  explode: number;
  xray: boolean;
  wireframe: boolean;
  labels: boolean;
  autoRotate: boolean;
  turntable: boolean;
  showcase: boolean;
  bloomHint: boolean;
  matcap: boolean;
  matcapKind: MatcapKind;
  studio: Studio;
  envIntensity: number;
  ghostOpacity: number;
}

export interface PaintState {
  paint: string;
  paintFinish: "gloss" | "matte";
  caliper: string | null;
}

interface Props {
  tab: SidebarTab;
  onTab: (t: SidebarTab) => void;
  parts: PartInfo[];
  stats: { parts: number; tris: number } | null;
  selected: string | null;
  hidden: Set<string>;
  onSelect: (id: string | null) => void;
  onToggleHidden: (id: string) => void;
  onShowAll: () => void;
  onHideGroup: (ids: string[], hide: boolean) => void;
  fx: EffectState;
  onFx: <K extends keyof EffectState>(k: K, v: EffectState[K]) => void;
  paint: PaintState;
  onPaint: <K extends keyof PaintState>(k: K, v: PaintState[K]) => void;
}

const PRESETS: { pl: string; en: string; hex: string }[] = [
  { pl: "Ibis biały", en: "Ibis white", hex: "#eef0f2" },
  { pl: "Daytona szary", en: "Daytona grey", hex: "#7b818a" },
  { pl: "Syberia czarny", en: "Mythos black", hex: "#101216" },
  { pl: "Ascari niebieski", en: "Ascari blue", hex: "#1f55c9" },
  { pl: "Tango czerwony", en: "Tango red", hex: "#a5121f" },
  { pl: "Misano czerwony", en: "Misano red", hex: "#e2232e" },
  { pl: "Sonoma zielony", en: "Sonoma green", hex: "#1d4d3a" },
  { pl: "Vegas żółty", en: "Vegas yellow", hex: "#f2c21c" },
  { pl: "Solar pomarańcz", en: "Solar orange", hex: "#ff5a12" },
  { pl: "Ara lazurowy", en: "Ara blue", hex: "#17a4d8" },
  { pl: "Suzuka szary", en: "Suzuka grey", hex: "#b8bdc4" },
  { pl: "Oryginał (miedź)", en: "Original (copper)", hex: "#9c612b" },
];

const CALIPERS: { pl: string; en: string; hex: string }[] = [
  { pl: "Czerwone", en: "Red", hex: "#c81e1e" },
  { pl: "Żółte", en: "Yellow", hex: "#f2c21c" },
  { pl: "Czarne", en: "Black", hex: "#14161a" },
  { pl: "Srebrne", en: "Silver", hex: "#c3cad3" },
  { pl: "Niebieskie", en: "Blue", hex: "#1f55c9" },
];

const STUDIOS: { id: Studio; pl: string; en: string }[] = [
  { id: "day", pl: "Dzień", en: "Day" },
  { id: "night", pl: "Noc", en: "Night" },
  { id: "neon", pl: "Neon", en: "Neon" },
  { id: "mono", pl: "Mono", en: "Mono" },
];

const MATCAPS: { id: MatcapKind; pl: string; en: string }[] = [
  { id: "clay", pl: "Glina", en: "Clay" },
  { id: "graphite", pl: "Grafit", en: "Graphite" },
  { id: "ice", pl: "Lód", en: "Ice" },
];

export default function Sidebar(p: Props) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CatId | "all">("all");
  const [sort, setSort] = useState<"cat" | "size" | "name">("cat");
  const [folded, setFolded] = useState<Set<string>>(new Set());

  const catCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const part of p.parts) m.set(part.category, (m.get(part.category) ?? 0) + 1);
    return m;
  }, [p.parts]);

  const query = q.trim().toLowerCase();
  const filtered = useMemo(() => {
    const list = p.parts.filter((part) => {
      if (cat !== "all" && part.category !== cat) return false;
      if (!query) return true;
      const info = NODES[part.id];
      const pl = info?.pl.toLowerCase() ?? "";
      const en = info?.en.toLowerCase() ?? "";
      return pl.includes(query) || en.includes(query) || part.id.toLowerCase().includes(query) || part.material.includes(query);
    });
    if (sort === "size") return [...list].sort((a, b) => b.tris - a.tris);
    if (sort === "name") {
      return [...list].sort((a, b) => tr(NODES[a.id] ?? { pl: a.id, en: a.id }, lang).localeCompare(tr(NODES[b.id] ?? { pl: b.id, en: b.id }, lang), lang));
    }
    return list;
  }, [p.parts, cat, query, sort, lang]);

  const groups = useMemo(() => {
    if (sort !== "cat") return [{ id: "all", pl: "", en: "", items: filtered }];
    const out: { id: string; pl: string; en: string; items: PartInfo[] }[] = [];
    for (const c of CATEGORIES) {
      const items = filtered.filter((x) => x.category === c.id);
      if (items.length) out.push({ id: c.id, pl: c.pl, en: c.en, items });
    }
    const unknown = filtered.filter((x) => !CATEGORIES.some((c) => c.id === x.category));
    if (unknown.length) out.push({ id: "trim", pl: t("allCategories"), en: t("allCategories"), items: unknown });
    return out;
  }, [filtered, sort, t]);

  const hiddenCount = p.hidden.size;
  const fold = (id: string) => {
    setFolded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const swatchOf = (mat: string) => MATERIALS[mat]?.css ?? "#888";

  return (
    <>
      <div className="atlas-brand">
        <div className="atlas-logo" aria-hidden="true">
          A
        </div>
        <div>
          <h1>{t("brand")}</h1>
          <p>{t("appSubtitle")}</p>
        </div>
      </div>

      <div className="atlas-tabs" role="tablist" aria-label={t("tabs")}>
        {(["parts", "effects", "paint"] as SidebarTab[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="atlas-tab"
            aria-selected={p.tab === id}
            onClick={() => p.onTab(id)}
          >
            {id === "parts" ? t("tabParts") : id === "effects" ? t("tabEffects") : t("tabPaint")}
          </button>
        ))}
      </div>

      <div className="atlas-panel" role="tabpanel">
        {p.tab === "parts" && (
          <>
            <input
              className="atlas-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
            />
            <div className="atlas-chips">
              <button type="button" className="atlas-chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>
                {t("allCategories")} · {p.parts.length}
              </button>
              {CATEGORIES.filter((c) => catCount.get(c.id)).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="atlas-chip"
                  aria-pressed={cat === c.id}
                  onClick={() => setCat(cat === c.id ? "all" : c.id)}
                >
                  {tr(c, lang)} · {catCount.get(c.id)}
                </button>
              ))}
            </div>
            <div className="atlas-sortbar">
              <span>
                {query ? t("searchResults", { n: filtered.length }) : t("partsCount", { n: p.parts.length, tris: (p.stats?.tris ?? 0).toLocaleString(lang === "pl" ? "pl-PL" : "en-US") })}
              </span>
              <div className="atlas-seg" role="group" aria-label="sort">
                <button type="button" aria-pressed={sort === "cat"} onClick={() => setSort("cat")}>
                  {t("sortCategory")}
                </button>
                <button type="button" aria-pressed={sort === "size"} onClick={() => setSort("size")}>
                  {t("sortSize")}
                </button>
                <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>
                  {t("sortName")}
                </button>
              </div>
            </div>
            {hiddenCount > 0 && (
              <button type="button" className="atlas-btn is-wide" style={{ marginBottom: 8 }} onClick={p.onShowAll}>
                {t("showAll")} ({hiddenCount})
              </button>
            )}
            {filtered.length === 0 && <div className="atlas-empty">{t("noMatch")}</div>}
            {groups.map((g) => {
              const isFolded = folded.has(g.id);
              const ids = g.items.map((x) => x.id);
              const allHidden = ids.every((id) => p.hidden.has(id));
              return (
                <div className="atlas-group" key={g.id}>
                  {g.id !== "all" && (
                    <div
                      className="atlas-group-head"
                      role="button"
                      tabIndex={0}
                      onClick={() => fold(g.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") fold(g.id);
                      }}
                    >
                      <span>
                        {isFolded ? "▸" : "▾"} {lang === "pl" ? g.pl : g.en}
                      </span>
                      <span className="atlas-group-actions">
                        <button
                          type="button"
                          className="atlas-icon-btn"
                          title={allHidden ? t("showGroup") : t("hideGroup")}
                          aria-label={allHidden ? t("showGroup") : t("hideGroup")}
                          onClick={(e) => {
                            e.stopPropagation();
                            p.onHideGroup(ids, !allHidden);
                          }}
                        >
                          {allHidden ? "◌" : "◉"}
                        </button>
                      </span>
                    </div>
                  )}
                  {!isFolded && (
                    <ul className="atlas-list">
                      {g.items.map((part) => {
                        const info = NODES[part.id];
                        const name = info ? tr(info, lang) : part.id;
                        const isSel = p.selected === part.id;
                        const isHid = p.hidden.has(part.id);
                        return (
                          <li key={part.id}>
                            <button
                              type="button"
                              className={`atlas-item${isHid ? " is-hidden" : ""}`}
                              aria-current={isSel}
                              onClick={() => p.onSelect(isSel ? null : part.id)}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                p.onToggleHidden(part.id);
                              }}
                              title={`${name} — ${part.id}`}
                            >
                              <span className="atlas-swatch" style={{ background: swatchOf(part.material) }} />
                              <span className="atlas-item-name">{name}</span>
                              <span className="atlas-item-tris">{part.tris.toLocaleString("pl-PL")}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </>
        )}

        {p.tab === "effects" && (
          <>
            <div className="atlas-section-title">{t("tabEffects")}</div>
            <Toggle
              label={t("xray")}
              hint={t("xrayHint")}
              on={p.fx.xray}
              onClick={() => p.onFx("xray", !p.fx.xray)}
            />
            <label className="atlas-slider-row" htmlFor="ghost">
              <span>{t("ghostOpacity")}</span>
              <b>{Math.round(p.fx.ghostOpacity * 100)}%</b>
            </label>
            <input
              id="ghost"
              className="atlas-slider"
              type="range"
              min={0.05}
              max={0.95}
              step={0.01}
              value={p.fx.ghostOpacity}
              aria-label={t("ghostAria")}
              disabled={!p.fx.xray}
              onChange={(e) => p.onFx("ghostOpacity", Number(e.target.value))}
            />
            <Toggle label={t("wireframe")} hint={t("wireframeHint")} on={p.fx.wireframe} onClick={() => p.onFx("wireframe", !p.fx.wireframe)} />
            <Toggle label={t("labels")} hint={t("labelsHint")} on={p.fx.labels} onClick={() => p.onFx("labels", !p.fx.labels)} />
            <Toggle label={t("matcap")} hint={t("matcapHint")} on={p.fx.matcap} onClick={() => p.onFx("matcap", !p.fx.matcap)} />
            {p.fx.matcap && (
              <div className="atlas-seg-wide" role="group" aria-label="matcap">
                {MATCAPS.map((m) => (
                  <button key={m.id} type="button" aria-pressed={p.fx.matcapKind === m.id} onClick={() => p.onFx("matcapKind", m.id)}>
                    {lang === "pl" ? m.pl : m.en}
                  </button>
                ))}
              </div>
            )}

            <div className="atlas-section-title">{t("studio")}</div>
            <div className="atlas-seg-wide" role="group" aria-label={t("studio")}>
              {STUDIOS.map((s) => (
                <button key={s.id} type="button" aria-pressed={p.fx.studio === s.id} onClick={() => p.onFx("studio", s.id)}>
                  {lang === "pl" ? s.pl : s.en}
                </button>
              ))}
            </div>
            <label className="atlas-slider-row" htmlFor="env">
              <span>{t("envIntensity")}</span>
              <b>{Math.round(p.fx.envIntensity * 100)}%</b>
            </label>
            <input
              id="env"
              className="atlas-slider"
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={p.fx.envIntensity}
              onChange={(e) => p.onFx("envIntensity", Number(e.target.value))}
            />

            <div className="atlas-section-title">{t("views")}</div>
            <Toggle label={t("autoRotate")} hint={t("autoRotateHint")} on={p.fx.autoRotate} onClick={() => p.onFx("autoRotate", !p.fx.autoRotate)} />
            <Toggle label={t("turntable")} hint={t("turntableHint")} on={p.fx.turntable} onClick={() => p.onFx("turntable", !p.fx.turntable)} />
            <Toggle label={t("showcase")} hint={t("showcaseHint")} on={p.fx.showcase} onClick={() => p.onFx("showcase", !p.fx.showcase)} />
          </>
        )}

        {p.tab === "paint" && (
          <>
            <div className="atlas-section-title">{t("paintTitle")}</div>
            <div className="atlas-paint-row">
              <input
                type="color"
                className="atlas-color"
                aria-label={t("paintCustom")}
                value={p.paint.paint}
                onChange={(e) => p.onPaint("paint", e.target.value)}
              />
              <button type="button" className="atlas-btn" onClick={() => p.onPaint("paint", "#9c612b")}>
                {t("paintOriginal")}
              </button>
              <div className="atlas-seg" role="group" aria-label={t("paintFinish")}>
                <button type="button" aria-pressed={p.paint.paintFinish === "gloss"} onClick={() => p.onPaint("paintFinish", "gloss")}>
                  {t("paintGloss")}
                </button>
                <button type="button" aria-pressed={p.paint.paintFinish === "matte"} onClick={() => p.onPaint("paintFinish", "matte")}>
                  {t("paintMatte")}
                </button>
              </div>
            </div>
            <div className="atlas-section-title">{t("paintPresets")}</div>
            <div className="atlas-presets">
              {PRESETS.map((pr) => (
                <button
                  key={pr.hex}
                  type="button"
                  className="atlas-preset"
                  style={{ background: pr.hex }}
                  title={lang === "pl" ? pr.pl : pr.en}
                  aria-label={lang === "pl" ? pr.pl : pr.en}
                  aria-pressed={p.paint.paint.toLowerCase() === pr.hex.toLowerCase()}
                  onClick={() => p.onPaint("paint", pr.hex)}
                />
              ))}
            </div>
            <div className="atlas-section-title">{t("paintCaliper")}</div>
            <div className="atlas-chips">
              {CALIPERS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  className="atlas-chip"
                  aria-pressed={p.paint.caliper === c.hex}
                  onClick={() => p.onPaint("caliper", p.paint.caliper === c.hex ? null : c.hex)}
                >
                  <span className="atlas-swatch" style={{ background: c.hex }} />
                  {lang === "pl" ? c.pl : c.en}
                </button>
              ))}
            </div>
            <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "8px 4px 0", lineHeight: 1.45 }}>{t("paintHint")}</p>
          </>
        )}
      </div>
    </>
  );
}

function Toggle({ label, hint, on, onClick }: { label: string; hint: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="atlas-toggle" aria-pressed={on} onClick={onClick}>
      <span className="tt">
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <span className="atlas-switch" aria-hidden="true" />
    </button>
  );
}
