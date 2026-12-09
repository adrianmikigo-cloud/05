#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Buduje indeks multimediów dla galerii WARSAW MAP (warsaw-map/data/media.json).

Galeria nie ma własnych plików graficznych — czyta to, co już istnieje w repo:
kadry, sceny, zdjęcia lokacji, portrety postaci, plakaty filmów, klipy Flow,
loga i rekonstrukcje CITY REBORN. Dzięki temu nie dublujemy zasobów i nie
ryzykujemy, że galeria pokaże coś, czego nie ma na stronie.

Dodatkowo generuje miniatury WebP dla źródeł PNG/JPG (postacie, loga,
rekonstrukcje) do warsaw-map/assets/thumbs/ — miniatury są małe, oryginały
zostają nietknięte.

    python3 tools/build_warsaw_media.py           # zbuduj media.json
    python3 tools/build_warsaw_media.py --check   # tylko sprawdź, czy aktualny
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "warsaw-map")
THUMBS = os.path.join(APP, "assets", "thumbs")
OUT = os.path.join(APP, "data", "media.json")

# produkcja (project.json) → miejsce w warsaw-map/data/locations.json
PROD_TO_PLACE = {
    "palace-of-culture": "pkin", "palace-foyer": "pkin",
    "praga-rooftops": "zabkowska", "kuba-workshop": "warsztat-kuby",
    "vistula-boulevards": "bulwary", "vistula-beach": "plaza-nad-wisla",
    "metro-station": "metro-centrum", "old-town": "rynek",
    "tram-depot": "zajezdnia", "library-garden": "biblioteka-uw",
    "neon-courtyard": "neonowe-podworze", "lazienki-park": "lazienki",
    "rooftop-observation-deck": "taras-widokowy", "bakery-dawn": "piekarnia",
    "national-stadium": "stadion", "stadium-concourse": "stadion",
    "stadium-roof-catwalk": "stadion", "map-room": "pokoj-map",
    "rakowiecka": "rakowiecka", "survey-archive": "archiwum-pomiarow",
    "construction-wall": "sciana-map", "courtyard": "plac-grzybowski",
    "ochota-track": None, "sklad-ze-slizgawka": None,
}

# Kadry nie mają w danych pola „scene”, więc miejsce wyprowadzamy z tytułu
# tylko wtedy, gdy słowo jest jednoznaczne. Takie dopasowanie jest oznaczane
# jako "title" i w galerii opisane jako „wg tytułu”, nie jako fakt.
KEYFRAME_PLACE = [
    ("depot", "zajezdnia"), ("stadium", "stadion"), ("bakery", "piekarnia"),
    ("bridge", "most-slasko-dabrowski"), ("river", "bulwary"), ("vistula", "bulwary"),
    ("old-town", "rynek"), ("metro", "metro-centrum"), ("centrum", "metro-centrum"),
    ("lazienki", "lazienki"), ("map-room", "pokoj-map"),
    ("rooftop", "taras-widokowy"), ("roofs", "taras-widokowy"),
    ("courtyard", "plac-grzybowski"),
    ("archive", "archiwum-pomiarow"), ("ledger", "archiwum-pomiarow"),
    ("drawer", "archiwum-pomiarow"), ("printing-house", "archiwum-pomiarow"),
    ("photocopied", "archiwum-pomiarow"),
    ("tram-stop", "plac-zbawiciela"), ("night-tram", "plac-zbawiciela"),
    ("tram-number", "plac-zbawiciela"), ("tram-ride", "plac-zbawiciela"),
    ("the-old-stand", "stadion"), ("empty-seats", "stadion"),
]


def keyframe_place(kf_id: str):
    for needle, place in KEYFRAME_PLACE:
        if needle in kf_id:
            return place
    return None


CATS = [
    ("photo", "Warsaw Photography", "Zdjęcia Warszawy"),
    ("keyframes", "Keyframes", "Kadry"),
    ("shots", "Cinematic Shots", "Ujęcia filmowe"),
    ("characters", "Characters", "Postacie"),
    ("video", "Videos", "Filmy"),
    ("trailer", "Trailers", "Zwiastuny"),
    ("reconstruction", "City Reborn", "Rekonstrukcje"),
    ("logos", "Logos", "Loga"),
]


def rel(path: str) -> str:
    """Ścieżka względna z warsaw-map/ do pliku w repo (zawsze przez ../assets/...)."""
    return os.path.relpath(path, APP).replace(os.sep, "/")


def load_json(path: str):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return json.load(fh)


def dimensions(path: str, fallback_json: str | None = None):
    """Pixel size, measured with Pillow or read from the catalogue's own record.

    The CI runner has no Pillow, and an item with `w: 0` renders without a
    height — so the CITY REBORN thumbnails fall back to the size `publish`
    already measured and recorded (`sourceMeta`/`meta`), never to a guess.
    """
    try:
        from PIL import Image  # opcjonalnie: bez Pillow pole w/h = 0
        with Image.open(path) as im:
            return im.size
    except Exception:
        if fallback_json:
            try:
                data = load_json(fallback_json)
                return int(data.get("width") or 0), int(data.get("height") or 0)
            except Exception:
                pass
        return (0, 0)


def thumb_for(path: str, width: int = 720) -> str | None:
    """Zwraca ścieżkę miniatury (webp) albo None, gdy się nie uda."""
    try:
        from PIL import Image
    except Exception:
        return None
    os.makedirs(THUMBS, exist_ok=True)
    name = os.path.splitext(os.path.basename(path))[0]
    out = os.path.join(THUMBS, name + ".webp")
    if not os.path.exists(out):
        try:
            with Image.open(path) as im:
                im = im.convert("RGB")
                if im.width > width:
                    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
                im.save(out, "WEBP", quality=80, method=4)
        except Exception as exc:  # noqa: BLE001
            print(f"  ! miniatura {name}: {exc}")
            return None
    return rel(out)


def build() -> dict:
    items: list[dict] = []

    # 1 ── zdjęcia miejsc (warsaw-map/data/locations.json)
    loc = load_json("warsaw-map/data/locations.json")
    for l in loc["locations"]:
        if not l.get("image"):
            continue
        src = os.path.normpath(os.path.join(APP, l["image"]))
        if not os.path.exists(src):
            continue
        w, h = dimensions(src)
        items.append({
            "id": "photo-" + l["id"], "type": "image", "cat": "photo",
            "title_pl": l["name_pl"], "title": l["name"],
            "src": l["image"], "thumb": l["image"], "w": w, "h": h,
            "locationId": l["id"], "locationMatch": "exact",
            "link": "index.html#loc=" + l["id"],
            "source": "locations.json",
            "note_pl": l.get("summary_pl", "")[:160],
        })

    # 2 ── kadry (assets/data/shots.json)
    shots = load_json("assets/data/shots.json")
    for s in shots.get("shots", []):
        if not s.get("webp"):
            continue
        src = os.path.join(ROOT, s["webp"])
        if not os.path.exists(src):
            continue
        w, h = dimensions(src)
        place = keyframe_place(s["id"])
        items.append({
            "id": "kf-" + s["id"], "type": "image", "cat": "keyframes",
            "title_pl": s.get("title_pl") or s["title"], "title": s["title"],
            "src": "../" + s["webp"], "thumb": "../" + s["webp"], "w": w, "h": h,
            "locationId": place,
            "locationMatch": "title" if place else None,
            "link": "index.html#loc=" + place if place else "../keyframes/index.html",
            "source": "shots.json", "note_pl": (s.get("note_pl") or "")[:160],
        })

    # 3 ── sceny (project.json) — z mapowaniem na miejsca produkcyjne
    proj = load_json("assets/data/project.json")
    for sc in proj.get("scenes", []):
        stem = os.path.splitext(os.path.basename(sc.get("file", "")))[0]
        webp = os.path.join(ROOT, "assets", "img-webp", "scenes", stem + ".webp")
        if not os.path.exists(webp):
            continue
        w, h = dimensions(webp)
        place = PROD_TO_PLACE.get(sc.get("location"))
        items.append({
            "id": "sc-" + sc["id"], "type": "image", "cat": "shots",
            "title_pl": sc.get("title_pl") or sc["title"], "title": sc["title"],
            "src": rel(webp), "thumb": rel(webp), "w": w, "h": h,
            "locationId": place, "locationMatch": "scene" if place else None,
            "link": "index.html#loc=" + place if place else "../index.html#scenes",
            "source": "project.json", "note_pl": (sc.get("caption_pl") or sc.get("caption") or "")[:160],
        })

    # 4 ── postacie (zatwierdzone portrety v03)
    for path in sorted(glob.glob(os.path.join(ROOT, "assets/media/characters/*-v03-arcane-painted.png"))):
        slug = os.path.basename(path).split("-v03")[0]
        hero = next((c for c in load_json("assets/data/heroes.json")["characters"]
                     if c["id"] == slug), None)
        thumb = thumb_for(path, 900)
        w, h = dimensions(path)
        items.append({
            "id": "char-" + slug, "type": "image", "cat": "characters",
            "title_pl": hero["name"] if hero else slug,
            "title": (hero or {}).get("name", slug),
            "src": rel(path), "thumb": thumb or rel(path), "w": w, "h": h,
            "locationId": None, "link": "../heroes/index.html",
            "source": "heroes.json",
            "note_pl": (hero or {}).get("role", ""),
        })

    # 5 ── filmy (video-manifest.json)
    vm = load_json("assets/data/video-manifest.json")
    for f in vm.get("films", []):
        src = os.path.join(ROOT, f["src"])
        poster = os.path.join(ROOT, f["poster"]) if f.get("poster") else None
        if not os.path.exists(src):
            continue
        items.append({
            "id": "vid-" + f["id"], "type": "video", "cat": "video",
            "title_pl": f.get("title_pl") or f.get("title", f["id"]),
            "title": f.get("title", f["id"]),
            "src": rel(src), "thumb": rel(poster) if poster and os.path.exists(poster) else "",
            "w": 0, "h": 0, "locationId": None,
            "link": "../video.html", "source": "video-manifest.json",
            "note_pl": f.get("category", ""),
        })

    # 6 ── klipy Flow (mp4 + plakat o tej samej nazwie)
    for mp4 in sorted(glob.glob(os.path.join(ROOT, "flow", "*.mp4"))):
        poster = os.path.splitext(mp4)[0] + ".jpg"
        items.append({
            "id": "flow-" + os.path.splitext(os.path.basename(mp4))[0],
            "type": "video", "cat": "trailer",
            "title_pl": os.path.splitext(os.path.basename(mp4))[0].replace("-", " "),
            "title": os.path.splitext(os.path.basename(mp4))[0].replace("-", " "),
            "src": rel(mp4), "thumb": rel(poster) if os.path.exists(poster) else "",
            "w": 0, "h": 0, "locationId": None,
            "link": "../flow/index.html", "source": "flow/",
            "note_pl": "Klip Google Flow",
        })

    # 7 ── loga
    logos = [
        ("logo-en-02c-spire-transparent", "WARSAW MAP — logo EN", "WARSAW MAP — EN logo"),
        ("board-06-round2-warsaw-map-en", "Tablica logo — wersja EN", "Logo board — EN"),
        ("board-07-round2-warszawa-mapa-pl", "Tablica logo — wersja PL", "Logo board — PL"),
    ]
    for stem, pl, en in logos:
        path = os.path.join(ROOT, "assets", "media", "logos", stem + ".png")
        if not os.path.exists(path):
            continue
        thumb = thumb_for(path, 900)
        w, h = dimensions(path)
        items.append({
            "id": "logo-" + stem, "type": "image", "cat": "logos",
            "title_pl": pl, "title": en, "src": rel(path), "thumb": thumb or rel(path),
            "w": w, "h": h, "locationId": None, "link": "../index.html",
            "source": "assets/media/logos", "note_pl": "Znaki serii",
        })

    # 8 ── CITY REBORN: rekonstrukcje (jawnie oznaczone jako AI)
    # The anchor comes from the public contract (data/index.json, written by
    # `city_reborn.py publish`): a plate with `mapPlace` attaches to that WARSAW
    # MAP location, a plate without it stays unanchored. Never inferred.
    try:
        cr_index = {p["id"]: p for p in load_json("city-reborn/data/index.json").get("plates", [])}
    except Exception:
        cr_index = {}
    for path in sorted(glob.glob(os.path.join(ROOT, "city-reborn", "restored", "*", "*.png"))):
        variant = os.path.splitext(os.path.basename(path))[0]
        plate = os.path.basename(os.path.dirname(path))
        thumb = thumb_for(path, 900)
        anchor = (cr_index.get(plate) or {}).get("mapPlace") or None
        meta_file = "city-reborn/data/provenance/" + plate + ".json"
        w, h = dimensions(path, None)
        if not w:
            try:
                dossier = load_json(meta_file)
                record = next((v for v in dossier.get("variants", [])
                               if v.get("key") == variant), {})
                meta = record.get("meta") or {}
                w, h = int(meta.get("width") or 0), int(meta.get("height") or 0)
            except Exception:
                w, h = 0, 0
        items.append({
            "id": "cr-" + plate + "-" + variant, "type": "image", "cat": "reconstruction",
            "title_pl": "CITY REBORN · " + variant,
            "title": "CITY REBORN · " + variant,
            "src": rel(path), "thumb": thumb or rel(path), "w": w, "h": h,
            "locationId": anchor,
            "plateId": plate,
            "link": "../city-reborn/#/plate/" + plate,
            "source": "city-reborn/restored",
            "note_pl": "Rekonstrukcja AI — hipoteza, nie dokumentacja",
        })

    counts = {c[0]: 0 for c in CATS}
    for it in items:
        counts[it["cat"]] = counts.get(it["cat"], 0) + 1

    return {
        "schemaVersion": 1,
        "generated": "tools/build_warsaw_media.py",
        "note_pl": "Indeks generowany z istniejących zasobów repo. Nie edytuj ręcznie — uruchom tools/build_warsaw_media.py.",
        "note": "Generated index of existing repository assets. Do not edit by hand.",
        "categories": [{"id": c, "name": n, "name_pl": p} for c, n, p in CATS if counts.get(c)],
        "counts": counts,
        "items": items,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="tylko sprawdź aktualność")
    args = ap.parse_args()

    data = build()
    if args.check:
        if not os.path.exists(OUT):
            print("media.json nie istnieje — uruchom bez --check")
            return 1
        with open(OUT, encoding="utf-8") as fh:
            current = json.load(fh)
        cur_anchor = [(i.get("id"), i.get("locationId"), i.get("link")) for i in current.get("items", [])]
        new_anchor = [(i.get("id"), i.get("locationId"), i.get("link")) for i in data["items"]]
        if (current.get("counts") != data["counts"] or len(current.get("items", [])) != len(data["items"])
                or cur_anchor != new_anchor):
            print("media.json nieaktualny — uruchom build_warsaw_media.py")
            return 1
        print(f"media.json aktualny: {len(data['items'])} elementów")
        return 0

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    total = len(data["items"])
    print(f"media.json: {total} elementów")
    for cid, label, _pl in CATS:
        n = data["counts"].get(cid, 0)
        if n:
            print(f"  {cid:<14} {n:>4}")
    missing = [i["id"] for i in data["items"] if i["type"] == "image" and not os.path.exists(os.path.join(APP, i["src"]))]
    if missing:
        print("UWAGA: brakujące pliki:", missing[:5])
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
