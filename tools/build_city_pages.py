#!/usr/bin/env python3
"""CITY REBORN — build one page per city from the published catalogue.

The archive on `city-reborn/index.html` is a filterable grid; a *city page* is
the same data read as a chapter: every plate of one city, its districts, the
archival sources and the three reconstruction variants, in a stable URL that
can be linked from the portfolio, the game or a paper.

    python3 tools/build_city_pages.py            # write city-reborn/miasto/<city>/index.html
    python3 tools/build_city_pages.py --check    # is every city page current?

Data flow (one source of truth, nothing invented):

    city-reborn/data/plates.json   →   catalog.json (tools/city_reborn.py publish)
                                   →   city-reborn/miasto/<city>/index.html (this tool)

A city with no plates gets no page: an empty page would claim an archive that
does not exist. The page lists only what the catalogue records; the archival
link is shown only when `sourceUrl` is present.
"""
from __future__ import annotations

import html
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "city-reborn"
CATALOG = APP / "data" / "catalog.json"
OUT = APP / "miasto"

VARIANT_ORDER = ("historical", "modern", "future")
VARIANT_LABEL = {
    "historical": ("Historyczna", "Historical"),
    "modern": ("Współczesna", "Modern"),
    "future": ("Przyszłość", "Future"),
}
VARIANT_LETTER = {"historical": "A", "modern": "B", "future": "C"}


def esc(value) -> str:
    return html.escape(str(value if value is not None else ""), quote=True)


def load_catalog() -> dict:
    if not CATALOG.is_file():
        raise SystemExit("ERROR: city-reborn/data/catalog.json missing — run: python3 tools/city_reborn.py publish")
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def city_plates(catalog: dict, city: str) -> list[dict]:
    return [p for p in catalog.get("plates", []) if p.get("city") == city]


def district_label(catalog: dict, key: str) -> str:
    return (catalog.get("districts", {}).get(key) or {}).get("pl") or key


def city_label(catalog: dict, key: str) -> str:
    return (catalog.get("cities", {}).get(key) or {}).get("pl") or key


def plate_card(catalog: dict, plate: dict) -> str:
    ready = [v for v in plate.get("variants", []) if v.get("status") == "ready"]
    variants = "".join(
        f'''<figure class="v">
          <img src="../../../{esc(v.get("thumb") or v.get("file"))}" alt="{esc(plate["title"].get("pl", plate["id"]))} — {esc(v.get("label", ""))}" loading="lazy" decoding="async">
          <figcaption><b>{VARIANT_LETTER.get(v["key"], "·")} · {esc(VARIANT_LABEL.get(v["key"], (v.get("label"), ""))[0])}</b>
            <small>{esc(v.get("model") or "")}</small></figcaption>
        </figure>'''
        for v in plate.get("variants", []) if v.get("status") == "ready"
    ) if ready else '<p class="novariant">Warianty jeszcze nie wygenerowane.</p>'
    source = (
        f'<a class="srclink" href="{esc(plate["sourceUrl"])}" target="_blank" rel="noopener">'
        f'{esc(plate.get("sourceArchive") or "archiwum")} ↗</a>'
        if plate.get("sourceUrl") else
        '<span class="srclink muted">źródło do potwierdzenia</span>'
    )
    district = district_label(catalog, plate.get("district", ""))
    return f'''
    <article class="plate" id="{esc(plate["id"])}">
      <header class="plate-head">
        <p class="mono">{esc(district)} · {esc(plate.get("date") or "—")}</p>
        <h2>{esc(plate["title"].get("pl") or plate["id"])}</h2>
        <p class="en">{esc(plate["title"].get("en") or "")}</p>
      </header>
      <div class="plate-body">
        <figure class="source">
          <img src="../../../{esc(plate.get("sourceThumb") or plate["source"])}" alt="Zdjęcie źródłowe — {esc(plate["title"].get("pl", plate["id"]))}" loading="lazy" decoding="async">
          <figcaption>zdjęcie źródłowe · {esc(plate.get("sourceMeta", {}).get("width", "—"))}×{esc(plate.get("sourceMeta", {}).get("height", "—"))} {source}</figcaption>
        </figure>
        <div class="variants">{variants}</div>
      </div>
      <p class="note">{esc((plate.get("note") or {}).get("pl") or "")}</p>
      <p class="plate-links">
        <a href="../../index.html#/plate/{esc(plate["id"])}">Otwórz w archiwum ↗</a>
        <a href="../../../city-reborn/data/provenance/{esc(plate["id"])}.json" download>Dossier (JSON)</a>
        <span class="mono">{esc(plate["id"])}</span>
      </p>
    </article>'''


def page(catalog: dict, city: str, plates: list[dict]) -> str:
    label = city_label(catalog, city)
    districts = sorted({district_label(catalog, p.get("district", "")) for p in plates})
    sourced = sum(1 for p in plates if p.get("sourceUrl"))
    ready = sum(p.get("ready", 0) for p in plates)
    cards = "".join(plate_card(catalog, p) for p in plates)
    others = "".join(
        f'<a href="../{esc(other)}/index.html">{esc(city_label(catalog, other))}</a>'
        for other in sorted({p.get("city") for p in catalog.get("plates", [])}) if other and other != city
    ) or '<span class="muted">—</span>'
    return f'''<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(label)} — CITY REBORN</title>
<meta name="description" content="CITY REBORN · {esc(label)}: {len(plates)} płyt archiwalnych i {ready} wariantów odbudowy. Zdjęcie jest referencją, nie tematem.">
<link rel="canonical" href="https://adrianmikigo-cloud.github.io/04/city-reborn/miasto/{esc(city)}/">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(label)} — CITY REBORN">
<meta property="og:description" content="Archiwalne zdjęcia {esc(label)} i hipotezy odbudowy: historyczna, współczesna, przyszłość.">
<link rel="icon" href="../../../assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../style.css">
<style>
  .city{{max-width:1180px; margin:0 auto; padding:clamp(24px,5vw,64px) clamp(16px,4vw,32px) 80px}}
  .city h1{{font-family:var(--font-display); font-size:clamp(40px,7vw,84px); font-weight:500; line-height:.96; margin:8px 0 14px}}
  .city .lead{{max-width:60ch}}
  .city-stats{{display:flex; flex-wrap:wrap; gap:10px; margin:22px 0 34px}}
  .plate{{border:1px solid var(--line); border-radius:var(--radius); padding:clamp(14px,2.4vw,24px); margin-bottom:26px; background:var(--panel)}}
  .plate-head h2{{font-family:var(--font-display); font-size:clamp(24px,3.4vw,36px); font-weight:600; margin:4px 0 2px}}
  .plate-head .en{{color:var(--muted); margin:0 0 16px; font-size:13px}}
  .plate-head .mono{{margin:0}}
  .plate-body{{display:grid; grid-template-columns:minmax(220px,.8fr) minmax(0,2fr); gap:14px; align-items:start}}
  .source img,.v img{{width:100%; border-radius:8px; border:1px solid var(--line); display:block}}
  figcaption{{font-family:var(--font-mono); font-size:8.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-top:6px; display:flex; gap:8px; flex-wrap:wrap}}
  .srclink{{color:var(--accent-2)}}
  .muted{{color:#8d8474}}
  .variants{{display:grid; grid-template-columns:repeat(3,1fr); gap:10px}}
  .v b{{font-family:var(--font-mono); font-size:9px; letter-spacing:.12em; color:var(--ink); text-transform:uppercase}}
  .v small{{font-size:8px; color:var(--muted); display:block}}
  .plate .note{{font-size:12px; color:#cfc6b4; margin:14px 0 0}}
  .plate-links{{display:flex; flex-wrap:wrap; gap:16px; align-items:center; margin:14px 0 0; font-family:var(--font-mono); font-size:9px; letter-spacing:.1em; text-transform:uppercase}}
  .plate-links a{{color:var(--accent-2)}}
  .plate-links .mono{{margin-left:auto; color:var(--muted)}}
  .novariant{{color:var(--muted); font-size:12px; grid-column:1/-1}}
  .city-nav{{display:flex; flex-wrap:wrap; gap:14px; margin-top:40px; font-family:var(--font-mono); font-size:9.5px; letter-spacing:.12em; text-transform:uppercase}}
  .city-nav a{{color:var(--accent-2)}}
  @media (max-width:820px){{ .plate-body{{grid-template-columns:1fr}} .variants{{grid-template-columns:1fr}} }}
</style>
</head>
<body data-theme="stone">
<header class="top">
  <a class="brand" href="../../index.html" aria-label="CITY REBORN — archiwum">
    <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14 46V26l10-7 10 7v20M34 46V32l8-5 8 5v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 46h40" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
    <span class="brand-text"><b>CITY REBORN</b><small>AI WAR DAMAGE RESTORATION</small></span>
  </a>
  <nav class="nav" aria-label="Nawigacja">
    <a href="../../index.html">Archiwum</a>
    <a href="../../../warsaw-map/">Atlas ↗</a>
    <a href="../../../index.html" class="dim">Portfolio ↗</a>
  </nav>
</header>
<main class="city">
  <p class="kicker">ARCHIWUM MIASTA · {esc(city.upper())}</p>
  <h1>{esc(label)}</h1>
  <p class="lead">Zdjęcie z ruin jest <strong>referencją, nie tematem</strong>. Poniżej wszystkie płyty tej
  kolekcji: oryginał, trzy hipotezy odbudowy i proweniencja każdej z nich.</p>
  <p class="city-stats">
    <span class="pill">{len(plates)} płyt</span>
    <span class="pill">{ready} wariantów</span>
    <span class="pill">{sourced} z {len(plates)} z potwierdzonym źródłem</span>
    <span class="pill">{esc(", ".join(districts)) if districts else "—"}</span>
  </p>
  {cards}
  <p class="disclaimer">Wizualizacje AI to hipotezy odbudowy, nie dokumentacja konserwatorska.
  Lokalizacja bez dokumentu pozostaje „do potwierdzenia”.</p>
  <nav class="city-nav" aria-label="Inne miasta">
    <span class="mono">Inne miasta:</span> {others}
    <a href="../../index.html">← wróć do archiwum</a>
  </nav>
</main>
</body>
</html>
'''


def build(check: bool = False) -> int:
    catalog = load_catalog()
    cities = sorted({p.get("city") for p in catalog.get("plates", []) if p.get("city")})
    written, stale = [], []
    for city in cities:
        plates = city_plates(catalog, city)
        if not plates:
            continue
        target = OUT / city / "index.html"
        content = page(catalog, city, plates)
        if check:
            current = target.read_text(encoding="utf-8") if target.is_file() else ""
            if current != content:
                stale.append(target.relative_to(ROOT).as_posix())
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        written.append(target.relative_to(ROOT).as_posix())
    if check:
        if stale:
            print("city pages out of date — run: python3 tools/build_city_pages.py")
            for path in stale:
                print(f"  ! {path}")
            return 1
        print(f"city pages current: {len(cities)}")
        return 0
    for path in written:
        print(f"city page: {path}")
    print(f"{len(written)} city page(s) from {len(catalog.get('plates', []))} plate(s)")
    return 0


def main(argv=None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    return build(check="--check" in argv)


if __name__ == "__main__":
    raise SystemExit(main())
