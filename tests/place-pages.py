#!/usr/bin/env python3
"""Tests for `tools/build_place_pages.py` — the permanent place pages.

    python3 tests/place-pages.py

The place pages are generated from three sources (locations, media, catalogue),
so the test breaks each one in a throwaway copy and checks what the builder is
supposed to do:

  1. every location gets a page, the index lists them all;
  2. a page carries the place's facts, its neighbours and no borrowed photo;
     structured data (`schema.org Place`) states only what the data holds —
     a fictional place gets no coordinates, a photo-less place no image;
     `sitemap.xml` lists exactly the pages that exist;
  3. a plate anchored at a place (`mapPlace`) appears with its three variants;
  4. a plate without an anchor appears nowhere;
  5. pruning: a page for a location that no longer exists is removed;
  6. --check reports stale pages instead of writing.

Exit code 0 = every case behaved as specified.
"""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAILS: list[str] = []
PASSED = 0


def check(name: str, condition: bool, detail: str = "") -> None:
    global PASSED
    if condition:
        PASSED += 1
    else:
        FAILS.append(f"{name}{' — ' + detail if detail else ''}")


def make_copy() -> pathlib.Path:
    """Only what the builder reads and writes."""
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="place-pages-"))
    for rel in ("warsaw-map/data/locations.json", "warsaw-map/data/media.json",
                "city-reborn/data/catalog.json", "tools/build_place_pages.py"):
        src = ROOT / rel
        dst = tmp / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
    return tmp


def run_build(copy: pathlib.Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, str(copy / "tools" / "build_place_pages.py"), *args],
                          capture_output=True, text=True, cwd=copy)


def edit_json(path: pathlib.Path, mutate) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    mutate(data)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main() -> int:
    copy = make_copy()
    locations = copy / "warsaw-map" / "data" / "locations.json"
    catalog = copy / "city-reborn" / "data" / "catalog.json"
    out = copy / "warsaw-map" / "miejsce"

    # ── 1. every location gets a page and the index
    proc = run_build(copy)
    check("the first build succeeds", proc.returncode == 0, proc.stderr.strip()[:200])
    places = json.loads(locations.read_text(encoding="utf-8"))["locations"]
    check("a page exists for every location",
          all((out / p["id"] / "index.html").is_file() for p in places),
          f"{len(places)} lokalizacji")
    check("the index page exists", (out / "index.html").is_file())

    # ── 2. a page carries its own facts, never a borrowed hero
    sample = places[0]
    page = (out / sample["id"] / "index.html").read_text(encoding="utf-8")
    check("the page names the place", sample.get("name_pl", "") in page)
    check("the page states the district", (sample.get("district") or "") in page)
    check("the page states the precision", "precyzja:" in page)
    check("the page has a permanent canonical url", "canonical" in page and sample["id"] in page)
    if not sample.get("image"):
        check("a place without a photograph gets no borrowed image",
              '<figure class="hero"><span class="glyph"' in page, "hero img present")
    for neighbour in (sample.get("related") or [])[:1]:
        check("the page links a neighbouring place", f'href="../{neighbour}/"' in page)

    # ── 2b. structured data — only what the data holds
    import re
    match = re.search('<script type="application/ld\\+json">(.*?)</script>', page, re.S)
    check("the page carries schema.org Place data", match is not None)
    if match:
        data = json.loads(match.group(1))
        check("the structured data names the place", data.get("name") == sample.get("name_pl"))
        check("the structured data uses the canonical url",
              data.get("url", "").endswith(f"/warsaw-map/miejsce/{sample['id']}/"), data.get("url", ""))
        if sample.get("precision") == "fiction" or sample.get("lat") is None:
            check("a fictional place gets no invented coordinates", "geo" not in data)
        else:
            check("a real place states its coordinates",
                  data.get("geo", {}).get("latitude") == round(float(sample["lat"]), 6))
        if not sample.get("image"):
            check("a place without a photograph has no structured image", "image" not in data)

    # ── 2c. sitemap lists exactly the pages that exist
    import xml.etree.ElementTree as ET
    tree = ET.parse(out / "sitemap.xml")
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [e.text for e in tree.getroot().findall("s:url/s:loc", ns)]
    check("the sitemap lists every page plus the index", len(locs) == len(places) + 1, str(len(locs)))
    prefix = "https://adrianmikigo-cloud.github.io/04/warsaw-map/miejsce/"
    missing = [u for u in locs if not u.startswith(prefix)
               or not (out / u[len(prefix):].strip("/") / "index.html").is_file()]
    check("every sitemap url resolves to a generated page", not missing, ", ".join(missing[:2]))

    # ── 3. an anchored plate appears with all variants
    edit_json(catalog, lambda d: d["plates"][0].update({"mapPlace": sample["id"]}))
    run_build(copy)
    page = (out / sample["id"] / "index.html").read_text(encoding="utf-8")
    check("an anchored plate appears on the page", "Tu było, tu jest rekonstrukcja" in page)
    check("the plate shows its source photograph", "zdjęcie źródłowe" in page)
    check("the plate shows three variants", page.count('class="v"') == 3, str(page.count('class="v"')))
    check("the page labels the reconstructions as hypotheses",
          "hipotezy" in page and "nie dokumentacja" in page)
    check("the plate links back to the archive dossier",
          f'#/plate/{json.loads(catalog.read_text())["plates"][0]["id"]}' in page)

    # ── 4. a plate without a mapPlace appears on no page at all
    edit_json(catalog, lambda d: d["plates"][0].update({"mapPlace": ""}))
    run_build(copy)
    stray = [p for p in out.glob("*/index.html")
             if "Tu było, tu jest rekonstrukcja" in p.read_text(encoding="utf-8")]
    check("a plate without an anchor appears nowhere", not stray, ", ".join(p.parent.name for p in stray))

    # ── 5. pruning: a removed location loses its page
    victim = places[-1]["id"]
    edit_json(locations, lambda d: d.__setitem__("locations", [p for p in d["locations"] if p["id"] != victim]))
    run_build(copy)
    check("a page for a removed location is pruned", not (out / victim).exists())

    # ── 6. --check reports a stale page instead of writing it
    edit_json(locations, lambda d: d["locations"][0].update({"name_pl": "Nazwa zmieniona"}))
    proc = run_build(copy, "--check")
    check("--check fails on stale pages", proc.returncode == 1, proc.stdout.strip()[:120])
    check("--check names the stale page", "out of date" in proc.stdout, proc.stdout.strip()[:120])
    run_build(copy)
    proc = run_build(copy, "--check")
    check("--check passes after a rebuild", proc.returncode == 0 and "current" in proc.stdout,
          proc.stdout.strip()[:120])

    shutil.rmtree(copy, ignore_errors=True)

    if FAILS:
        print(f"\nplace pages: {PASSED} passed, {len(FAILS)} failed")
        for fail in FAILS:
            print(f"  - {fail}")
        return 1
    print(f"\nplace pages: {PASSED} passed, 0 failed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
