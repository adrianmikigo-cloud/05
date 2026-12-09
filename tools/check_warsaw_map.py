#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kontrola spójności aplikacji WARSAW MAP (warsaw-map/).

Sprawdza, czy dane, zasoby i arkusze stylów zgadzają się ze sobą — czyli czy
strona nie pęknie po publikacji:

1. JSON parsuje się i ma wymagane pola (kontrakt z warsaw-map/data/schema.json).
2. Współrzędne mieszczą się w obwiedni Warszawy.
3. Każde `image` istnieje na dysku (ścieżka względem warsaw-map/).
4. `related` i `locationId` w trasach wskazują na istniejące miejsca.
5. Każda dzielnica użyta w locations.json istnieje w districts.json.
6. Wszystkie 8 motywów (tokens.css) i 8 układów (app.css) jest zadeklarowane
   w JS — przełącznik nie może oferować układu, który nie ma stylów.

Użycie:
    python3 tools/check_warsaw_map.py            # raport tekstowy
    python3 tools/check_warsaw_map.py --json     # raport JSON

Exit 0 = OK, 1 = błędy.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "warsaw-map")
DATA = os.path.join(APP, "data")

REQUIRED_LOCATION = [
    "id", "name_pl", "name", "category", "address_pl", "district",
    "lat", "lng", "precision", "summary_pl", "history_pl", "architecture_pl",
]
PRECISION = {"exact", "approx", "fiction"}


def load(name: str):
    with open(os.path.join(DATA, name), encoding="utf-8") as fh:
        return json.load(fh)


def check_data(report) -> dict:
    db = load("locations.json")
    districts = load("districts.json")
    routes = load("routes.json")

    ids = [l["id"] for l in db["locations"]]
    cats = {c["id"] for c in db["categories"]}
    district_names = {d["name_pl"] for d in districts["districts"]}

    missing = [i for i in ids if ids.count(i) > 1]
    if missing:
        report.error(f"locations.json: powtórzone id: {sorted(set(missing))}")

    for loc in db["locations"]:
        where = f"locations[{loc.get('id', '?')}]"
        for key in REQUIRED_LOCATION:
            if not loc.get(key):
                report.error(f"{where}: brak pola {key}")
        if loc.get("precision") not in PRECISION:
            report.error(f"{where}: precision={loc.get('precision')!r} poza enum")
        if loc.get("category") not in cats:
            report.error(f"{where}: nieznana kategoria {loc.get('category')}")
        if loc.get("district") not in district_names:
            report.error(f"{where}: nieznana dzielnica {loc.get('district')!r}")
        if not (52.0 < float(loc.get("lat", 0)) < 52.5 and 20.5 < float(loc.get("lng", 0)) < 21.5):
            report.error(f"{where}: współrzędne poza Warszawą ({loc.get('lat')}, {loc.get('lng')})")
        for rel in loc.get("related", []):
            if rel not in ids:
                report.error(f"{where}.related → brak miejsca {rel}")
        img = loc.get("image")
        if img:
            if not os.path.exists(os.path.join(APP, img)):
                report.error(f"{where}.image → brak pliku {img}")

    for route in routes["routes"]:
        if len(route.get("stops", [])) < 2:
            report.error(f"routes[{route.get('id')}]: mniej niż 2 przystanki")
        for stop in route.get("stops", []):
            if stop.get("locationId") not in ids:
                report.error(f"routes[{route.get('id')}] → brak miejsca {stop.get('locationId')}")

    report.check("warsaw-map dane", len(db["locations"]), [],
                 "miejsca bez błędów kontraktu")
    return {"locations": len(db["locations"]), "districts": len(districts["districts"]),
            "routes": len(routes["routes"]), "categories": len(cats)}


def check_styles(report) -> None:
    tokens = open(os.path.join(APP, "css", "tokens.css"), encoding="utf-8").read()
    app_css = open(os.path.join(APP, "css", "app.css"), encoding="utf-8").read()
    app_js = open(os.path.join(APP, "js", "app.js"), encoding="utf-8").read()

    themes = set(re.findall(r'html\[data-theme="([a-z-]+)"\]', tokens))
    layouts = set(re.findall(r'\.app\[data-layout="([a-z-]+)"\]', app_css))
    js_themes = set(re.findall(r'\{ id: "([a-z-]+)", name_pl:', app_js))
    js_layouts = set(re.findall(r'\{ id: "([a-z-]+)", label:', app_js))

    report.check("motywy (tokens.css)", len(themes), sorted(themes - js_themes),
                 "motywy bez stylów")
    report.check("układy (app.css)", len(layouts), sorted(layouts - js_layouts),
                 "układy bez stylów")
    if len(themes) != 8 or len(layouts) != 8:
        report.error(f"oczekiwano 8 motywów i 8 układów, jest {len(themes)} i {len(layouts)}")
    if js_themes - themes:
        report.error(f"JS oferuje motywy bez CSS: {sorted(js_themes - themes)}")
    if js_layouts - layouts:
        report.error(f"JS oferuje układy bez CSS: {sorted(js_layouts - layouts)}")


def check_media(report) -> None:
    """Indeks multimediów generowany z repo — każdy plik musi istnieć."""
    path = os.path.join(DATA, "media.json")
    if not os.path.exists(path):
        report.error("data/media.json — brak; uruchom tools/build_warsaw_media.py")
        return
    with open(path, encoding="utf-8") as fh:
        media = json.load(fh)
    ids = {l["id"] for l in load("locations.json")["locations"]}
    items = media.get("items", [])
    bad_src = [i["id"] for i in items
               if i["type"] == "image" and not os.path.exists(os.path.join(APP, i["src"]))]
    bad_thumb = [i["id"] for i in items
                 if i.get("thumb") and not os.path.exists(os.path.join(APP, i["thumb"]))]
    bad_loc = [i["id"] for i in items if i.get("locationId") and i["locationId"] not in ids]
    bad_cat = [i["id"] for i in items if i["cat"] not in {c["id"] for c in media["categories"]}]
    bad_match = [i["id"] for i in items
                 if i.get("locationMatch") not in (None, "exact", "scene", "title")]
    report.check("media.json pliki", len(items), sorted(set(bad_src + bad_thumb))[:4],
                 "ścieżek bez pliku")
    report.check("media.json miejsca", len([i for i in items if i.get("locationId")]), bad_loc[:4],
                 "linków do nieistniejących miejsc")
    report.check("media.json kategorie", len(media["categories"]), bad_cat[:4],
                 "elementów poza kategoriami")
    report.check("media.json dopasowania", len([i for i in items if i.get("locationMatch")]),
                 bad_match[:4], "nieznanych typów dopasowania")
    for needle in ["css/tokens.css", "css/gallery.css", "js/store.js", "js/gallery.js"]:
        if not os.path.exists(os.path.join(APP, needle)):
            report.error(f"galeria: brak pliku {needle}")


def check_geojson(report) -> None:
    """Granice dzielnic — podkład mapy działający bez sieci i bez klucza API."""
    path = os.path.join(DATA, "warszawa-dzielnice.geojson")
    if not os.path.exists(path):
        report.error("data/warszawa-dzielnice.geojson — brak; mapa offline nie ma podkładu")
        return
    with open(path, encoding="utf-8") as fh:
        gj = json.load(fh)
    feats = gj.get("features", [])
    names = {f["properties"]["name"] for f in feats} - {"Warszawa"}
    ours = {d["name_pl"] for d in load("districts.json")["districts"]}
    report.check("granice dzielnic", len(feats), sorted(ours - names),
                 "dzielnic bez geometrii")
    bad = [f["properties"].get("name") for f in feats
           if f.get("geometry", {}).get("type") not in ("Polygon", "MultiPolygon")]
    if bad:
        report.error(f"granice: geometrie inne niż Polygon/MultiPolygon: {bad[:4]}")


def check_river(report) -> None:
    """Wisła — drugi element podkładu offline (Natural Earth, domena publiczna)."""
    path = os.path.join(DATA, "wisla.geojson")
    if not os.path.exists(path):
        report.error("data/wisla.geojson — brak; podkład offline bez rzeki")
        return
    with open(path, encoding="utf-8") as fh:
        gj = json.load(fh)
    feats = gj.get("features", [])
    bad = [f for f in feats if f.get("geometry", {}).get("type") not in ("LineString", "MultiLineString")]
    if bad:
        report.error(f"wisla: geometrie inne niż linie: {len(bad)}")
    pts = [p for f in feats for p in f["geometry"]["coordinates"]]
    if not pts:
        report.error("wisla: brak współrzędnych")
    else:
        lons = [p[0] for p in pts]
        lats = [p[1] for p in pts]
        if not (20.7 < min(lons) and max(lons) < 21.4 and 52.0 < min(lats) and max(lats) < 52.45):
            report.error("wisla: współrzędne poza obwiednią Warszawy")
    report.check("Wisła", len(feats), [], "segmentów rzeki")


def check_entry(report) -> None:
    index = os.path.join(APP, "index.html")
    if not os.path.exists(index):
        report.error("warsaw-map/index.html — brak pliku wejściowego")
        return
    html = open(index, encoding="utf-8").read()
    for needle in ["assets/vendor/leaflet/leaflet.js", "js/store.js", "js/map.js", "js/app.js"]:
        if needle not in html:
            report.error(f"index.html nie ładuje {needle}")
    for path in ["assets/vendor/leaflet/leaflet.css", "css/tokens.css", "css/app.css"]:
        if not os.path.exists(os.path.join(APP, path)):
            report.error(f"brak pliku {path}")
    report.check("warsaw-map wejście", 1, [], "index.html kompletny")


def check_admin(report) -> None:
    page = os.path.join(APP, "admin.html")
    if not os.path.exists(page):
        report.error("warsaw-map/admin.html — brak panelu administracyjnego")
        return
    html = open(page, encoding="utf-8").read()
    for needle in ["js/store.js", "js/admin.js", "css/tokens.css", "css/admin.css", 'id="adminForm"']:
        if needle not in html:
            report.error(f"admin.html nie zawiera {needle}")
    for path in ["js/admin.js", "css/admin.css"]:
        if not os.path.exists(os.path.join(APP, path)):
            report.error(f"brak pliku {path}")
    report.check("warsaw-map admin", 1, [], "panel administracyjny kompletny")


def check_production(report) -> None:
    page = os.path.join(APP, "production.html")
    if not os.path.exists(page):
        report.error("warsaw-map/production.html — brak panelu produkcji")
        return
    html = open(page, encoding="utf-8").read()
    for needle in ["js/store.js", "js/production.js", "css/tokens.css", "css/production.css"]:
        if needle not in html:
            report.error(f"production.html nie zawiera {needle}")
    for path in ["js/production.js", "css/production.css"]:
        if not os.path.exists(os.path.join(APP, path)):
            report.error(f"brak pliku {path}")
    shots = json.load(open(os.path.join(ROOT, "assets/data/shots.json"), encoding="utf-8")).get("shots", [])
    kf_ids = {i.get("id") for i in load("media.json").get("items", []) if i.get("cat") == "keyframes"}
    missing = [s.get("id") for s in shots if "kf-" + str(s.get("id")) not in kf_ids]
    report.check("warsaw-map produkcja", len(shots), missing, "kadrów bez wpisu w media.json")


def check_world(report) -> None:
    page = os.path.join(APP, "world.html")
    if not os.path.exists(page):
        report.error("warsaw-map/world.html — brak modułu świata gry i księgi")
        return
    html = open(page, encoding="utf-8").read()
    for needle in ["js/world.js", "css/tokens.css", "css/world.css", "../book/js/chapters.js"]:
        if needle not in html:
            report.error(f"world.html nie zawiera {needle}")
    for path in ["js/world.js", "css/world.css", "data/world.json"]:
        if not os.path.exists(os.path.join(APP, path)):
            report.error(f"brak pliku {path}")
            return
    world = load("world.json")
    ids = {l["id"] for l in load("locations.json")["locations"]}
    bad = [p.get("map", {}).get("id") for p in world.get("places", []) if p.get("map", {}).get("id") not in ids]
    report.check("warsaw-map świat", len(world.get("places", [])), bad, "miejsc gry bez atlasu")
    if len(world.get("missions", [])) != 5:
        report.error(f"world.json: oczekiwano 5 misji, jest {len(world.get('missions', []))}")


class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.checks: list[tuple[str, int, list[str]]] = []

    def error(self, msg: str) -> None:
        self.errors.append(msg)

    def check(self, name: str, total: int, bad: list[str], label: str) -> None:
        self.checks.append((name, total, bad, label))
        if bad:
            self.error(f"{name}: {len(bad)} {label}: {bad[:4]}")


def main() -> int:
    ap = argparse.ArgumentParser(description="Kontrola spójności warsaw-map/")
    ap.add_argument("--json", action="store_true", help="raport jako JSON")
    args = ap.parse_args()

    rep = Report()
    stats = check_data(rep)
    check_styles(rep)
    check_media(rep)
    check_geojson(rep)
    check_river(rep)
    check_entry(rep)
    check_admin(rep)
    check_production(rep)
    check_world(rep)

    if args.json:
        print(json.dumps({"ok": not rep.errors, "errors": rep.errors,
                          "stats": stats,
                          "checks": [{"name": n, "total": t, "bad": b}
                                     for n, t, b, _ in rep.checks]},
                         ensure_ascii=False, indent=2))
    else:
        print("─" * 62)
        for name, total, bad, label in rep.checks:
            mark = "✓" if not bad else "✗"
            print(f"  {mark} {name:<22} {total:>4}  {label}")
        print("─" * 62)
        if rep.errors:
            print(f"błędy: {len(rep.errors)}")
            for e in rep.errors[:12]:
                print("  •", e)
            return 1
        print("warsaw-map: OK — 0 błędów")
    return 0 if not rep.errors else 1


if __name__ == "__main__":
    sys.exit(main())
