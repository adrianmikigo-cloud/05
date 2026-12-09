#!/usr/bin/env python3
"""WARSAW MAP — one static page per place (`warsaw-map/miejsce/<id>/index.html`).

The map's place card lives inside `index.html`: you can only reach it with
`?place=<id>`, and sharing the address scrolls a whole application onto the
screen. This tool writes a plain, permanent page for every place in
`warsaw-map/data/locations.json`, so a location can be cited, shared and
indexed — and, when a CITY REBORN plate is anchored there, the archival
photograph and the three reconstruction variants are on that page, labelled as
hypotheses.

    python3 tools/build_place_pages.py            # write the pages
    python3 tools/build_place_pages.py --check    # are they current?

Data flow (nothing invented):

    warsaw-map/data/locations.json      → place, address, district, sources
    warsaw-map/data/media.json          → photographs already published in the gallery
    city-reborn/data/catalog.json       → plates anchored at this place (mapPlace)

A place with no photograph gets a typographic page, never a borrowed image.
A plate whose `mapPlace` does not match a real id never appears anywhere.
Pages are pruned: removing a location removes its page on the next run.
"""
from __future__ import annotations

import html
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAP = ROOT / "warsaw-map"
LOCATIONS = MAP / "data" / "locations.json"
MEDIA = MAP / "data" / "media.json"
CATALOG = ROOT / "city-reborn" / "data" / "catalog.json"
OUT = MAP / "miejsce"

PRECISION = {
    "exact": ("dokładne", "exact"),
    "approx": ("rejon", "approximate area"),
    "fiction": ("fikcja", "fiction"),
}
VARIANT_LETTER = {"historical": "A", "modern": "B", "future": "C"}
VARIANT_LABEL = {"historical": "Historyczna", "modern": "Współczesna", "future": "Przyszłość"}


def esc(value) -> str:
    return html.escape(str(value if value is not None else ""), quote=True)


def load(path: pathlib.Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return default


def places() -> tuple[dict, list[dict]]:
    raw = load(LOCATIONS, {})
    return raw.get("city", {}), raw.get("locations", [])


def media_for(place_id: str) -> list[dict]:
    raw = load(MEDIA, {})
    items = [m for m in raw.get("items", []) if m.get("locationId") == place_id]
    # photographic record first, reconstructions are rendered separately
    return [m for m in items if m.get("cat") != "reconstruction" and m.get("src")]


def plates_for(place_id: str) -> list[dict]:
    catalog = load(CATALOG, {})
    out = []
    for plate in catalog.get("plates", []):
        if plate.get("mapPlace") != place_id:
            continue
        variants = [v for v in plate.get("variants", []) if v.get("status") == "ready"]
        out.append({**plate, "ready": len(variants)})
    return out


def categories() -> dict:
    raw = load(LOCATIONS, {})
    return {c["id"]: c for c in raw.get("categories", [])}


def from_map(path: str) -> str:
    """A path written in `warsaw-map/data/*.json` -> a URL from this page.

    Data files address assets relative to `warsaw-map/`: either `../assets/...`
    (repo root) or `assets/thumbs/...` (inside warsaw-map). The generated page
    lives at `warsaw-map/miejsce/<id>/`, three folders deeper.
    """
    if not path:
        return ""
    if path.startswith("../"):
        return "../../../" + path[3:]
    return "../../../warsaw-map/" + path.lstrip("./")


def asset(path: str) -> str:
    """Repo-relative path -> path from warsaw-map/miejsce/<id>/."""
    return "../../../" + path


def absolute_image(place: dict) -> str:
    """og:image must be a full URL; resolve the same path against the repo root."""
    image = place.get("image") or ""
    if not image:
        return ""
    repo_path = image[3:] if image.startswith("../") else "warsaw-map/" + image.lstrip("./")
    return "https://adrianmikigo-cloud.github.io/04/" + repo_path


def plate_block(plate: dict) -> str:
    variants = "".join(
        f'''<figure class="v">
            <img src="{esc(asset(v.get("thumb") or v.get("file") or ""))}" alt="{esc(plate["title"].get("pl"))} — {esc(v.get("label") or VARIANT_LABEL.get(v["key"], v["key"]))}" loading="lazy" decoding="async">
            <figcaption><b>{VARIANT_LETTER.get(v["key"], "·")} · {esc(VARIANT_LABEL.get(v["key"], v.get("label", "")))}</b>
              <small>{esc(v.get("model") or "")}</small></figcaption>
          </figure>'''
        for v in plate.get("variants", []) if v.get("status") == "ready"
    )
    source = (
        f'<a href="{esc(plate["sourceUrl"])}" target="_blank" rel="noopener">{esc(plate.get("sourceArchive") or "archiwum")} ↗</a>'
        if plate.get("sourceUrl") else '<span class="muted">źródło do potwierdzenia</span>'
    )
    return f'''
    <article class="plate" id="{esc(plate["id"])}">
      <header class="plate-head">
        <p class="mono">{esc(plate.get("date") or "—")} · {esc(plate["title"].get("pl") or plate["id"])}</p>
        <h2>{esc(plate["title"].get("pl") or plate["id"])}</h2>
        <p class="en">{esc(plate["title"].get("en") or "")}</p>
      </header>
      <div class="plate-body">
        <figure class="source">
          <img src="{esc(asset(plate.get("sourceThumb") or plate.get("source") or ""))}" alt="Zdjęcie źródłowe — {esc(plate["title"].get("pl"))}" loading="lazy" decoding="async">
          <figcaption>zdjęcie źródłowe · {esc((plate.get("sourceMeta") or {}).get("width", "—"))}×{esc((plate.get("sourceMeta") or {}).get("height", "—"))} {source}</figcaption>
        </figure>
        <div class="variants">{variants}</div>
      </div>
      <p class="note">{esc((plate.get("note") or {}).get("pl") or "")}</p>
      <p class="links">
        <a href="{esc(asset("city-reborn/#/plate/" + plate["id"]))}">Pełne dossier w archiwum ↗</a>
        <span class="mono">{esc(plate["id"])}</span>
      </p>
    </article>'''


SITE = "https://adrianmikigo-cloud.github.io/04"


def canonical(place_id: str) -> str:
    return f"{SITE}/warsaw-map/miejsce/{place_id}/"


def structured_data(city: dict, place: dict, cat: dict, photos: list[dict]) -> str:
    """schema.org Place — only fields the data actually holds.

    No `geo` when the location is fiction, no `image` when there is none:
    a search engine must not be told a made-up coordinate.
    """
    data: dict = {
        "@context": "https://schema.org",
        "@type": "Place",
        "name": place.get("name_pl") or place["id"],
        "url": canonical(place["id"]),
        "description": place.get("summary_pl") or "",
        "address": {
            "@type": "PostalAddress",
            "addressLocality": city.get("name_pl") or "Warszawa",
            "addressCountry": "PL",
        },
    }
    if place.get("name"):
        data["alternateName"] = place["name"]
    if place.get("address_pl"):
        data["address"]["streetAddress"] = place["address_pl"]
    if place.get("district"):
        data["containedInPlace"] = {"@type": "AdministrativeArea", "name": place["district"]}
    if place.get("lat") is not None and place.get("lng") is not None and place.get("precision") != "fiction":
        data["geo"] = {
            "@type": "GeoCoordinates",
            "latitude": round(float(place["lat"]), 6),
            "longitude": round(float(place["lng"]), 6),
        }
    image = absolute_image(place)
    if image:
        data["image"] = image
    if photos:
        data["subjectOf"] = {"@type": "ImageGallery", "name": "W galerii", "numberOfItems": len(photos)}
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    # "</" would close the <script> early; JSON allows the escaped solidus
    payload = payload.replace("</", "<\\/")
    return '<script type="application/ld+json">' + payload + "</script>"


def page(city: dict, place: dict, cat: dict, photos: list[dict], plates: list[dict],
         neighbours: list[dict]) -> str:
    label = place.get("name_pl") or place["id"]
    district = place.get("district") or ""
    precision_pl, _ = PRECISION.get(place.get("precision", ""), ("", ""))
    photo = from_map(place.get("image") or "")
    hero = (
        f'<img src="{esc(photo)}" alt="{esc(label)}" decoding="async">'
        if photo else f'<span class="glyph" aria-hidden="true">{esc(cat.get("glyph") or "◈")}</span>'
    )
    fields = "".join(
        f"<span class=\"pill\">{esc(text)}</span>"
        for text in (
            cat.get("name_pl") or "",
            district + (f" · {place.get('neighborhood_pl')}" if place.get("neighborhood_pl") else ""),
            f"{place.get('lat'):.5f}, {place.get('lng'):.5f}" if place.get("lat") is not None else "",
            f"precyzja: {precision_pl}" if precision_pl else "",
        ) if text
    )
    history = "".join(f"<li>{esc(item)}</li>" for item in place.get("history_pl") or [])
    sources = " · ".join(esc(s) for s in (place.get("sources") or [])) or "—"
    gallery = "".join(
        f'<a class="shot" href="{esc(m.get("link") or "#")}"><img src="{esc(from_map(m.get("thumb") or m.get("src") or ""))}" alt="{esc(m.get("title_pl") or "")}" loading="lazy"></a>'
        for m in photos[:8]
    )
    related = "".join(
        f'<a href="../{esc(n["id"])}/">{esc(n.get("name_pl") or n["id"])}</a>' for n in neighbours
    ) or '<span class="muted">—</span>'
    reborn = "".join(plate_block(p) for p in plates)
    reborn_section = (
        f'''  <section class="reborn" aria-labelledby="reborn-h">
    <h2 id="reborn-h">Tu było, tu jest rekonstrukcja</h2>
    <p class="lead">Zdjęcie z archiwum jest <strong>referencją, nie tematem</strong>. Warianty to hipotezy
    odbudowy wygenerowane na jego podstawie — nie dokumentacja konserwatorska.</p>
    {reborn}
  </section>'''
        if plates else
        '''  <p class="reborn-empty">Dla tego miejsca nie ma jeszcze zakotwiczonej płyty CITY REBORN.
    Zdjęcia archiwalne dodaje się w archiwum, a kotwicę (mapPlace) deklaruje się wprost —
    nigdy nie zgadujemy, które zdjęcie należy do którego adresu.</p>'''
    )
    return f'''<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(label)} — {esc(city.get("name_pl") or "Warszawa")} · WARSAW MAP</title>
<meta name="description" content="{esc(label)}, {esc(district)} — {esc((place.get("summary_pl") or "")[:150])}">
<link rel="canonical" href="{esc(canonical(place["id"]))}">
{structured_data(city, place, cat, photos)}
<meta property="og:type" content="article">
<meta property="og:title" content="{esc(label)} — WARSAW MAP">
<meta property="og:description" content="{esc((place.get("summary_pl") or "")[:180])}">
<meta property="og:image" content="{esc(absolute_image(place))}">
<link rel="icon" href="{esc(asset("assets/favicon.svg"))}" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{esc(asset("city-reborn/style.css"))}">
<style>
  .place{{max-width:1100px; margin:0 auto; padding:clamp(24px,5vw,64px) clamp(16px,4vw,32px) 80px}}
  .place h1{{font-family:var(--font-display); font-size:clamp(38px,7vw,76px); font-weight:500; line-height:.98; margin:10px 0 6px}}
  .place .enname{{color:var(--muted); margin:0 0 20px; font-size:14px}}
  .place .lead{{max-width:62ch}}
  .pillrow{{display:flex; flex-wrap:wrap; gap:8px; margin:20px 0 28px}}
  .hero{{position:relative; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden; margin:0 0 30px; background:var(--panel); min-height:220px; display:grid; place-items:center}}
  .hero img{{width:100%; max-height:62vh; object-fit:cover}}
  .hero .glyph{{font-size:64px; color:var(--accent); opacity:.5}}
  .facts{{display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:18px; margin:0 0 30px}}
  .facts h2, .place h2{{font-family:var(--font-display); font-size:clamp(22px,3vw,30px); font-weight:600; margin:0 0 8px}}
  .facts ul, .place ul{{margin:0; padding-left:18px; color:#cfc6b4; font-size:14px}}
  .place ul li{{margin:0 0 6px}}
  .shots{{display:flex; gap:10px; overflow-x:auto; margin:12px 0 30px; padding-bottom:4px}}
  .shot{{flex:0 0 160px; border:1px solid var(--line); border-radius:10px; overflow:hidden}}
  .shot img{{width:160px; height:100px; object-fit:cover; display:block}}
  .reborn{{margin:36px 0 10px; padding-top:26px; border-top:1px solid var(--line-strong)}}
  .reborn-empty{{margin:36px 0 10px; padding-top:22px; border-top:1px solid var(--line); color:var(--muted); font-size:13px; max-width:70ch}}
  .plate{{border:1px solid var(--line); border-radius:var(--radius); padding:clamp(14px,2.4vw,24px); margin:20px 0 26px; background:var(--panel)}}
  .plate-head h2{{margin:4px 0 2px}}
  .plate-head .en{{color:var(--muted); margin:0 0 14px; font-size:13px}}
  .plate-head .mono{{margin:0}}
  .plate-body{{display:grid; grid-template-columns:minmax(200px,.8fr) minmax(0,2fr); gap:14px; align-items:start}}
  .source img, .v img{{width:100%; border-radius:8px; border:1px solid var(--line); display:block}}
  figcaption{{font-family:var(--font-mono); font-size:8.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-top:6px; display:flex; gap:8px; flex-wrap:wrap}}
  .variants{{display:grid; grid-template-columns:repeat(3,1fr); gap:10px}}
  .v b{{font-family:var(--font-mono); font-size:9px; letter-spacing:.12em; text-transform:uppercase}}
  .v small{{font-size:8px; color:var(--muted); display:block}}
  .note{{font-size:12px; color:#cfc6b4; margin:14px 0 0}}
  .links{{display:flex; flex-wrap:wrap; gap:16px; align-items:center; margin:12px 0 0; font-family:var(--font-mono); font-size:9px; letter-spacing:.1em; text-transform:uppercase}}
  .links a{{color:var(--accent-2)}}
  .links .mono{{margin-left:auto; color:var(--muted)}}
  .related{{display:flex; flex-wrap:wrap; gap:14px; margin:26px 0 0; font-family:var(--font-mono); font-size:9.5px; letter-spacing:.12em; text-transform:uppercase}}
  .related a{{color:var(--accent-2)}}
  @media (max-width:760px){{ .plate-body{{grid-template-columns:1fr}} .variants{{grid-template-columns:1fr}} }}
</style>
</head>
<body data-theme="stone">
<header class="top">
  <a class="brand" href="../../../city-reborn/index.html" aria-label="CITY REBORN — archiwum">
    <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14 46V26l10-7 10 7v20M34 46V32l8-5 8 5v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 46h40" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
    <span class="brand-text"><b>WARSAW MAP</b><small>MIEJSCE · {esc(place["id"]).upper()}</small></span>
  </a>
  <nav class="nav" aria-label="Nawigacja">
    <a href="../../index.html?place={esc(place["id"])}">Karta na mapie ↗</a>
    <a href="../../gallery.html#loc={esc(place["id"])}">Galeria ↗</a>
    <a href="../../../city-reborn/index.html">Archiwum</a>
    <a href="../../../index.html" class="dim">Portfolio ↗</a>
  </nav>
</header>
<main class="place">
  <p class="kicker">{esc((cat.get("name_pl") or "MIEJSCE").upper())} · {esc(district.upper())}</p>
  <h1>{esc(label)}</h1>
  <p class="enname">{esc(place.get("name") or "")}</p>
  <p class="lead">{esc(place.get("summary_pl") or "")}</p>
  <p class="pillrow">{fields}</p>
  <figure class="hero">{hero}</figure>
  <div class="facts">
    <div>
      <h2>Historia</h2>
      <ul>{history or "<li>—</li>"}</ul>
    </div>
    <div>
      <h2>Architektura</h2>
      <p>{esc(place.get("architecture_pl") or "—")}</p>
      <p class="mono" style="font-family:var(--font-mono); font-size:9px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-top:14px">Adres: {esc(place.get("address_pl") or "—")}<br>Źródła: {sources}</p>
    </div>
  </div>
  {f'<h2>W galerii</h2><div class="shots">{gallery}</div>' if gallery else ""}
{reborn_section}
  <nav class="related" aria-label="Sąsiednie miejsca">
    <span class="mono">W pobliżu:</span> {related}
    <a href="../../index.html?place={esc(place["id"])}">← wróć na mapę</a>
  </nav>
  <p class="disclaimer">Rekonstrukcje AI to hipotezy odbudowy, nie dokumentacja konserwatorska.
  Precyzja lokalizacji: {esc(precision_pl or "—")}.</p>
</main>
</body>
</html>
'''


def index_page(city: dict, all_places: list[dict], cats: dict) -> str:
    """`/warsaw-map/miejsce/` — every place with a permanent address, in one list."""
    items = []
    for place in sorted(all_places, key=lambda p: (p.get("district", ""), p.get("name_pl", ""))):
        cat = cats.get(place.get("category"), {})
        items.append(
            f'      <li><a href="{esc(place["id"])}/">'
            f'<b>{esc(place.get("name_pl") or place["id"])}</b>'
            f'<small>{esc(cat.get("name_pl") or "")} · {esc(place.get("district") or "")}</small></a></li>')
    body = "\n".join(items)
    return f'''<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Miejsca — WARSAW MAP</title>
<meta name="description" content="Spis wszystkich {len(all_places)} miejsc WARSAW MAP — każdy z własnym, stałym adresem i archiwum zdjęć.">
<link rel="canonical" href="https://adrianmikigo-cloud.github.io/04/warsaw-map/miejsce/">
<link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../city-reborn/style.css">
<style>
  .index{{max-width:1060px; margin:0 auto; padding:clamp(24px,5vw,64px) clamp(16px,4vw,32px) 80px}}
  .index h1{{font-family:var(--font-display); font-size:clamp(38px,7vw,72px); font-weight:500; margin:8px 0 10px}}
  .index .lead{{max-width:60ch; color:var(--muted)}}
  .list{{list-style:none; margin:30px 0 0; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:10px}}
  .list a{{display:block; border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:var(--panel); transition:border-color .18s}}
  .list a:hover{{border-color:var(--line-strong)}}
  .list b{{display:block; font-size:14px; font-weight:500}}
  .list small{{display:block; margin-top:4px; font-family:var(--font-mono); font-size:8.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted)}}
</style>
</head>
<body data-theme="stone">
<main class="index">
  <p class="kicker">WARSAW MAP · INDEKS</p>
  <h1>Miejsca</h1>
  <p class="lead">Każde miejsce ma własny, stały adres: kartę, archiwum zdjęć i — jeśli istnieje —
  zdjęcie źródłowe obok hipotez odbudowy CITY REBORN. Wygenerowane z
  <code>warsaw-map/data/locations.json</code> przez <code>tools/build_place_pages.py</code>.</p>
  <ul class="list">
{body}
  </ul>
</main>
</body>
</html>
'''


def sitemap(all_places: list[dict]) -> str:
    """`sitemap.xml` for the 47 place pages plus the index.

    `lastmod` is deliberately absent: the generator has no truthful per-page
    modification date, and a fabricated one is worse than none.
    """
    urls = [f"{SITE}/warsaw-map/miejsce/"] + [
        canonical(p["id"]) for p in all_places if p.get("id")
    ]
    body = "".join(f"  <url><loc>{esc(u)}</loc></url>\n" for u in urls)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + body +
        "</urlset>\n"
    )


def build(check: bool = False) -> int:
    city, all_places = places()
    if not all_places:
        print("ERROR: warsaw-map/data/locations.json missing or empty", file=sys.stderr)
        return 1
    cats = categories()
    by_id = {p["id"]: p for p in all_places}
    written, stale = [], []
    expected = set()

    index_content = index_page(city, all_places, cats)
    index_target = OUT / "index.html"
    sitemap_content = sitemap(all_places)
    sitemap_target = OUT / "sitemap.xml"
    if check:
        current_map = sitemap_target.read_text(encoding="utf-8") if sitemap_target.is_file() else ""
        if current_map != sitemap_content:
            stale.append(sitemap_target.relative_to(ROOT).as_posix())
    else:
        sitemap_target.parent.mkdir(parents=True, exist_ok=True)
        sitemap_target.write_text(sitemap_content, encoding="utf-8")
    if check:
        current = index_target.read_text(encoding="utf-8") if index_target.is_file() else ""
        if current != index_content:
            stale.append(index_target.relative_to(ROOT).as_posix())
    else:
        index_target.parent.mkdir(parents=True, exist_ok=True)
        index_target.write_text(index_content, encoding="utf-8")

    for place in all_places:
        pid = place.get("id")
        if not pid:
            continue
        expected.add(pid)
        neighbours = [by_id[rid] for rid in (place.get("related") or []) if rid in by_id][:5]
        content = page(city, place, cats.get(place.get("category"), {}),
                       media_for(pid), plates_for(pid), neighbours)
        target = OUT / pid / "index.html"
        if check:
            current = target.read_text(encoding="utf-8") if target.is_file() else ""
            if current != content:
                stale.append(target.relative_to(ROOT).as_posix())
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        written.append(pid)

    orphans = []
    if OUT.is_dir():
        for child in sorted(OUT.iterdir()):
            if child.is_dir() and child.name not in expected:
                orphans.append(child.name)
                if not check:
                    shutil.rmtree(child)

    if check:
        if stale:
            print("place pages out of date — run: python3 tools/build_place_pages.py")
            for path in stale[:8]:
                print(f"  ! {path}")
            return 1
        print(f"place pages current: {len(expected)}")
        return 0

    for pid in written:
        print(f"place page: warsaw-map/miejsce/{pid}/index.html")
    for pid in orphans:
        print(f"removed stale page: warsaw-map/miejsce/{pid}/")
    print(f"{len(written)} place page(s) from {len(all_places)} location(s)")
    return 0


def main(argv=None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    return build(check="--check" in argv)


if __name__ == "__main__":
    raise SystemExit(main())
