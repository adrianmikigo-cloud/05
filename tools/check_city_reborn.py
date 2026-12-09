#!/usr/bin/env python3
"""CITY REBORN — integrity gate for the archive (stdlib only).

`tools/check_site.py` guards the whole site; this one guards the *evidence* in
CITY REBORN. It exists because a reconstruction without a source is a picture
with a story attached, and the project's whole claim is that every plate can be
traced back.

    python3 tools/check_city_reborn.py            # full report (warnings allowed)
    python3 tools/check_city_reborn.py --strict   # a warning is a failure
    python3 tools/check_city_reborn.py --json     # machine-readable

Checks
  1. data      — plates.json parses, ids are unique and slugs, every city and
                 district is declared, every plate has a title in PL and EN
  2. files     — every source PNG and every ready variant exists; the recorded
                 sha256 matches the file on disk (a swapped file is caught)
  3. thumbs    — every thumb recorded in catalog.json exists and is smaller
                 than its PNG
  4. provenance— every plate has a dossier; the dossier's source hash matches
                 plates.json; every ready variant carries a frozen prompt file
  5. history   — every archived generation still exists; archived files keep a
                 distinct hash from the live one (we never archive a copy of self)
  6. source    — `sourceUrl` must be http(s) and on a known archive domain, and
                 `sourceLicense` must be filled when a URL is present
  7. catalog   — catalog.json is current with plates.json (rebuilt by publish)
  8. links     — local href/src in city pages resolve

Exit code 0 = no errors (warnings do not block unless --strict).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import pathlib
import re
import sys
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "city-reborn"
PLATES = APP / "data" / "plates.json"
CATALOG = APP / "data" / "catalog.json"
PROVENANCE = APP / "data" / "provenance"
PROMPTS = APP / "data" / "prompts"
CITY_PAGES = APP / "miasto"

# Domains whose record pages we are willing to point at. Anything else is a
# warning, not an error: a new archive is added here in the same commit that
# introduces its first plate, so the list stays reviewable.
ARCHIVE_HOSTS = {
    "nac.gov.pl", "www.nac.gov.pl",
    "szukajwarchiwach.gov.pl", "www.szukajwarchiwach.gov.pl",
    "polona.pl", "www.polona.pl",
    "commons.wikimedia.org", "upload.wikimedia.org", "pl.wikipedia.org",
    "fotopolska.eu", "www.fotopolska.eu",
    "mapa.um.warszawa.pl", "gettyimages.com",
}
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
REF_RE = re.compile(r"""(?:href|src)=["']([^"'?#]+)""")


class Report:
    def __init__(self) -> None:
        self.sections: list[tuple[str, list[str], list[str]]] = []

    def add(self, name: str, errors: list[str], warnings: list[str] | None = None) -> None:
        self.sections.append((name, errors, warnings or []))

    @property
    def errors(self) -> int:
        return sum(len(e) for _, e, _ in self.sections)

    @property
    def warnings(self) -> int:
        return sum(len(w) for _, _, w in self.sections)

    def as_dict(self) -> dict:
        return {
            "ok": self.errors == 0,
            "errors": self.errors,
            "warnings": self.warnings,
            "sections": [
                {"name": name, "errors": errors, "warnings": warnings}
                for name, errors, warnings in self.sections
            ],
        }

    def print(self, strict: bool) -> None:
        print("CITY REBORN — kontrola archiwum")
        print()
        for name, errors, warnings in self.sections:
            if not errors and not warnings:
                print(f"  ✓ {name}")
                continue
            status = "✗" if errors or (strict and warnings) else "!"
            print(f"  {status} {name}")
            for line in errors:
                print(f"      błąd: {line}")
            for line in warnings:
                print(f"      ostrz.: {line}")
        print()
        print(f"sekcje: {len(self.sections)}   błędy: {self.errors}   ostrzeżenia: {self.warnings}")


def sha256(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_json(path: pathlib.Path):
    return json.loads(path.read_text(encoding="utf-8"))


def check_data(db: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    cities = db.get("cities") or {}
    districts = db.get("districts") or {}
    seen = set()
    for plate in db.get("plates", []):
        pid = plate.get("id", "")
        if pid in seen:
            errors.append(f"{pid}: id użyte więcej niż raz")
        seen.add(pid)
        if not SLUG_RE.match(pid or ""):
            errors.append(f"{pid!r}: id musi być slugiem (a-z, 0-9, myślnik)")
        if plate.get("city") not in cities:
            errors.append(f"{pid}: miasto {plate.get('city')!r} nie jest zadeklarowane w cities")
        if plate.get("district") not in districts:
            errors.append(f"{pid}: dzielnica {plate.get('district')!r} nie jest zadeklarowana w districts")
        title = plate.get("title") or {}
        if isinstance(title, dict):
            for lang in ("pl", "en"):
                if not (title.get(lang) or "").strip():
                    warnings.append(f"{pid}: brak tytułu {lang.upper()}")
        if not plate.get("date"):
            warnings.append(f"{pid}: brak roku")
        if plate.get("district") == "inne" and not plate.get("districtNote"):
            warnings.append(f"{pid}: dzielnica 'inne' bez notki o niepewności")
    return errors, warnings


def check_files(db: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    for plate in db.get("plates", []):
        pid = plate["id"]
        source = ROOT / plate.get("source", "")
        if not source.is_file():
            errors.append(f"{pid}: brak pliku źródłowego {plate.get('source')}")
        elif plate.get("sourceHash") and sha256(source) != plate["sourceHash"]:
            errors.append(f"{pid}: sha256 źródła nie zgadza się z plates.json (plik podmieniony?)")
        for key, record in (plate.get("variants") or {}).items():
            if record.get("status") != "ready":
                continue
            target = ROOT / record.get("file", "")
            if not target.is_file():
                errors.append(f"{pid}/{key}: brak pliku wariantu {record.get('file')}")
                continue
            recorded = record.get("outputSha256")
            if recorded and sha256(target) != recorded:
                errors.append(f"{pid}/{key}: sha256 wyniku nie zgadza się z zapisem")
            if not record.get("promptFile"):
                warnings.append(f"{pid}/{key}: brak zamrożonego promptu")
            elif not (ROOT / record["promptFile"]).is_file():
                errors.append(f"{pid}/{key}: plik promptu znika: {record['promptFile']}")
    return errors, warnings


def check_thumbs(catalog: dict | None) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    if not catalog:
        return ["catalog.json nie istnieje — uruchom tools/city_reborn.py publish"], []
    for plate in catalog.get("plates", []):
        pairs = []
        if plate.get("sourceThumb"):
            pairs.append((plate["sourceThumb"], plate["source"]))
        for variant in plate.get("variants", []):
            if variant.get("thumb") and variant.get("file"):
                pairs.append((variant["thumb"], variant["file"]))
        for thumb, master in pairs:
            thumb_path, master_path = ROOT / thumb, ROOT / master
            if not thumb_path.is_file():
                errors.append(f"{thumb}: podgląd nie istnieje")
            elif master_path.is_file() and thumb_path.stat().st_size >= master_path.stat().st_size:
                warnings.append(f"{thumb}: podgląd nie mniejszy od PNG")
    return errors, warnings


def dossier_signature_ok(path: pathlib.Path) -> bool:
    """Recompute the dossier signature exactly as tools/city_reborn.py writes it."""
    try:
        dossier = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False
    recorded = (dossier.get("signature") or {}).get("sha256")
    if not recorded:
        return False
    body = json.dumps({k: v for k, v in dossier.items() if k != "signature"},
                      ensure_ascii=False, indent=2) + "\n"
    return hashlib.sha256(body.encode("utf-8")).hexdigest() == recorded


def check_provenance(db: dict, catalog: dict | None = None) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    for plate in db.get("plates", []):
        pid = plate["id"]
        dossier_path = PROVENANCE / f"{pid}.json"
        if not dossier_path.is_file():
            errors.append(f"{pid}: brak dossier {dossier_path.relative_to(ROOT)}")
            continue
        dossier = read_json(dossier_path)
        recorded = (dossier.get("plate", {}).get("source") or {}).get("hash")
        if recorded != plate.get("sourceHash"):
            errors.append(f"{pid}: dossier ma inny hash źródła niż plates.json")
        if dossier.get("schema") != "city-reborn/dossier@1":
            warnings.append(f"{pid}: nieznany schemat dossier {dossier.get('schema')!r}")
        if not (dossier.get("signature") or {}).get("sha256"):
            errors.append(f"{pid}: dossier bez podpisu (uruchom publish)")
        elif not dossier_signature_ok(dossier_path):
            errors.append(f"{pid}: sygnatura dossier nie zgadza się — plik edytowany po publikacji")
        published = next((p.get("dossierSha256") for p in (catalog or {}).get("plates", [])
                          if p.get("id") == pid), None)
        if published and sha256(dossier_path) != published:
            errors.append(f"{pid}: dossier ma inny hash niż opublikowany w katalogu")
        prepared = {v.get("key") for v in dossier.get("variants", [])}
        for key, record in (plate.get("variants") or {}).items():
            if record.get("status") == "ready" and key not in prepared:
                errors.append(f"{pid}/{key}: gotowy wariant nie ma wpisu w dossier")
        for key, record in (plate.get("variants") or {}).items():
            if record.get("promptFile") and not (PROMPTS / pid / f"{key}.json").is_file():
                errors.append(f"{pid}/{key}: brak zamrożonego promptu w data/prompts")
    return errors, warnings


def check_history(db: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    for plate in db.get("plates", []):
        pid = plate["id"]
        live = {key: (record.get("outputSha256") or "")
                for key, record in (plate.get("variants") or {}).items()}
        for key, items in (plate.get("history") or {}).items():
            seen_hashes = set()
            for item in items:
                archived = item.get("archived")
                if archived:
                    path = ROOT / archived
                    if not path.is_file():
                        errors.append(f"{pid}/{key}: zarchiwizowany plik zniknął: {archived}")
                    else:
                        digest = sha256(path)
                        if digest == live.get(key):
                            warnings.append(f"{pid}/{key}: archiwum ma ten sam hash co wersja bieżąca")
                        if digest in seen_hashes:
                            warnings.append(f"{pid}/{key}: duplikat w historii ({archived})")
                        seen_hashes.add(digest)
                elif item.get("file"):
                    warnings.append(f"{pid}/{key}: wpis historii bez pliku archiwalnego")
                if not item.get("reason"):
                    warnings.append(f"{pid}/{key}: wpis historii bez powodu")
                if not item.get("supersededAt"):
                    warnings.append(f"{pid}/{key}: wpis historii bez daty")
    return errors, warnings


def known_atlas_places() -> set[str]:
    """Atlas place ids from FIVE VOICES — the only valid `storyPlace` targets."""
    app = ROOT / "cinematic" / "js" / "data.js"
    try:
        text = app.read_text(encoding="utf-8")
    except OSError:
        return set()
    return set(re.findall(r"\{ id: '([a-z0-9-]+)', name: '[^']*', sub:", text))


def check_story_links(db: dict) -> tuple[list[str], list[str]]:
    """`storyPlace` must name a real atlas place, and only if it is recorded.

    The link is opt-in: a plate without it is honest, a plate pointing at a
    place that does not exist is a broken promise.
    """
    errors, warnings = [], []
    places = known_atlas_places()
    for plate in db.get("plates", []):
        value = plate.get("storyPlace") or ""
        if not value:
            continue
        if not places:
            warnings.append(f"{plate['id']}: nie można sprawdzić storyPlace (brak cinematic/js/data.js)")
        elif value not in places:
            errors.append(f"{plate['id']}: storyPlace '{value}' nie istnieje w atlasie FIVE VOICES")
    return errors, warnings


def known_map_locations() -> dict[str, str]:
    """WARSAW MAP location id → its district label (from locations.json)."""
    path = ROOT / "warsaw-map" / "data" / "locations.json"
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    return {loc["id"]: loc.get("district", "") for loc in raw.get("locations", []) if loc.get("id")}


def known_map_districts() -> set[str]:
    path = ROOT / "warsaw-map" / "data" / "districts.json"
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return set()
    return {d["id"] for d in raw.get("districts", []) if d.get("id")}


def check_map_links(db: dict) -> tuple[list[str], list[str]]:
    """`mapPlace` must be a real WARSAW MAP location; `districtKeys` must translate.

    Two honest rules:
      * an anchor we cannot check against the city database is a warning (the
        data may not be cloned next to us), but an anchor that does not exist
        there is an error;
      * `districtKeys` may map several keys onto one district (Stare Miasto is
        Śródmieście administratively), but every target must be a real id.
    """
    errors, warnings = [], []
    locations = known_map_locations()
    for plate in db.get("plates", []):
        value = plate.get("mapPlace") or ""
        if not value:
            continue
        if not locations:
            warnings.append(f"{plate['id']}: nie można sprawdzić mapPlace (brak warsaw-map/data/locations.json)")
        elif value not in locations:
            errors.append(f"{plate['id']}: mapPlace '{value}' nie istnieje w WARSAW MAP")

    table = db.get("districtKeys") or {}
    districts = known_map_districts()
    if table:
        if not districts:
            warnings.append("nie można sprawdzić districtKeys (brak warsaw-map/data/districts.json)")
        else:
            for key in (db.get("districts") or {}):
                if key not in table:
                    errors.append(f"districtKeys: brak wpisu dla dzielnicy '{key}' (użyj '' gdy nie mapujemy)")
            for key, target in table.items():
                if target and districts and target not in districts:
                    errors.append(f"districtKeys: '{key}' → '{target}' nie istnieje w WARSAW MAP")
                if target and key not in (db.get("districts") or {}):
                    warnings.append(f"districtKeys: wpis '{key}' nie odpowiada żadnej dzielnicy w plates.json")
    return errors, warnings


def check_index(db: dict, catalog: dict | None) -> tuple[list[str], list[str]]:
    """The public contract must agree with the catalogue, entry by entry."""
    path = ROOT / "city-reborn" / "data" / "index.json"
    if not path.is_file():
        return ["brak city-reborn/data/index.json — uruchom publish"], []
    try:
        index = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"index.json nie parsuje się: {exc}"], []
    errors = []
    if index.get("schema") != "city-reborn/index@1":
        errors.append(f"index.json ma obcy schemat {index.get('schema')!r}")
    if not catalog:
        return errors, ["nie można porównać index.json z katalogiem (brak catalog.json)"]
    cat_ids = {p["id"] for p in catalog.get("plates", [])}
    idx_ids = {p["id"] for p in index.get("plates", [])}
    if cat_ids != idx_ids:
        errors.append(f"index.json nie odpowiada katalogowi (tylko w katalogu: {sorted(cat_ids - idx_ids)}, "
                      f"tylko w indeksie: {sorted(idx_ids - cat_ids)})")
    by_cat = {p["id"]: p for p in catalog.get("plates", [])}
    for entry in index.get("plates", []):
        source = by_cat.get(entry["id"])
        if not source:
            continue
        ready = [v["key"] for v in source.get("variants", []) if v.get("status") == "ready"]
        if entry.get("ready") != len(ready) or sorted(entry.get("variants", [])) != sorted(ready):
            errors.append(f"{entry['id']}: indeks mówi {entry.get('ready')} wariantów, katalog {len(ready)}")
        for field in ("districtKey", "storyPlace", "mapPlace", "sourceUrl"):
            if (entry.get(field) or "") != (source.get(field) or ""):
                errors.append(f"{entry['id']}: pole {field} w indeksie nie zgadza się z katalogiem")
    stats = index.get("stats") or {}
    if stats.get("plates") != len(index.get("plates", [])):
        errors.append("index.json: stats.plates nie zgadza się z listą płyt")
    return errors, []


def check_external_links(db: dict, timeout: int = 8) -> tuple[list[str], list[str]]:
    """Opt-in: is the archival record still answering? (--online)

    Off by default: CI runs without reliable network, and a museum's server
    being down must not fail our deploy. When it is on, a 404 is an error
    (the record is gone) and any other network problem is a warning (we could
    not tell).
    """
    import urllib.error
    import urllib.request
    errors, warnings = [], []
    for plate in db.get("plates", []):
        url = (plate.get("sourceUrl") or "").strip()
        if not url.startswith(("http://", "https://")):
            continue
        request = urllib.request.Request(url, method="HEAD",
                                         headers={"User-Agent": "city-reborn-verify/1.0"})
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                if response.status >= 400:
                    errors.append(f"{plate['id']}: rekord archiwalny odpowiada {response.status}: {url}")
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 410):
                errors.append(f"{plate['id']}: rekord archiwalny zniknął ({exc.code}): {url}")
            else:
                warnings.append(f"{plate['id']}: nie można potwierdzić rekordu ({exc.code}): {url}")
        except Exception as exc:  # noqa: BLE001 — network shape is not ours to predict
            warnings.append(f"{plate['id']}: sieć nie odpowiedziała ({type(exc).__name__}): {url}")
    return errors, warnings


def check_sources(db: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    for plate in db.get("plates", []):
        pid = plate["id"]
        url = (plate.get("sourceUrl") or "").strip()
        if not url:
            warnings.append(f"{pid}: brak sourceUrl — płyta czeka na rekord archiwalny")
            continue
        parts = urlsplit(url)
        if parts.scheme not in ("http", "https"):
            errors.append(f"{pid}: sourceUrl nie jest adresem http(s): {url}")
            continue
        if parts.netloc not in ARCHIVE_HOSTS:
            warnings.append(f"{pid}: nieznana domena archiwum {parts.netloc!r} "
                            f"(dodaj ją do ARCHIVE_HOSTS po sprawdzeniu licencji)")
        if not (plate.get("sourceLicense") or "").strip():
            errors.append(f"{pid}: jest link do archiwum, brak licencji zdjęcia")
        if not (plate.get("sourceArchive") or "").strip():
            warnings.append(f"{pid}: jest link, brak nazwy archiwum (sourceArchive)")
    return errors, warnings


def check_catalog_current(db: dict, catalog: dict | None) -> tuple[list[str], list[str]]:
    if not catalog:
        return ["brak catalog.json"], []
    errors = []
    ids_db = {p["id"] for p in db.get("plates", [])}
    ids_cat = {p["id"] for p in catalog.get("plates", [])}
    if ids_db != ids_cat:
        errors.append(f"katalog nie odpowiada plates.json (tylko w db: {sorted(ids_db - ids_cat)}, "
                      f"tylko w katalogu: {sorted(ids_cat - ids_db)})")
    for plate in catalog.get("plates", []):
        ready = sum(1 for v in plate.get("variants", []) if v.get("status") == "ready")
        if plate.get("ready") != ready:
            errors.append(f"{plate['id']}: licznik ready={plate.get('ready')} ≠ {ready}")
    return errors, []


def check_city_pages(catalog: dict | None) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    if not CITY_PAGES.is_dir():
        return [], ["brak wygenerowanych stron miast (tools/build_city_pages.py)"]
    cities = sorted({p.get("city") for p in (catalog or {}).get("plates", []) if p.get("city")})
    for city in cities:
        page = CITY_PAGES / city / "index.html"
        if not page.is_file():
            errors.append(f"brak strony miasta: {page.relative_to(ROOT)}")
            continue
        text = page.read_text(encoding="utf-8")
        for ref in REF_RE.findall(text):
            if ref.startswith(("http:", "https:", "mailto:", "tel:", "data:")):
                continue
            target = (page.parent / ref).resolve()
            if not target.exists():
                errors.append(f"{page.relative_to(ROOT)}: martwy link {ref}")
        for plate in (catalog or {}).get("plates", []):
            if plate.get("city") == city and plate["id"] not in text:
                warnings.append(f"{page.relative_to(ROOT)}: brak płyty {plate['id']}")
    known = {p.name for p in CITY_PAGES.iterdir() if p.is_dir()}
    for extra in sorted(known - set(cities)):
        warnings.append(f"{CITY_PAGES.name}/{extra}: strona bez płyt w katalogu (osierocona)")
    return errors, warnings


def run(strict: bool = False, online: bool = False) -> Report:
    report = Report()
    db: dict = {}
    try:
        db = read_json(PLATES)
    except FileNotFoundError:
        report.add("dane", ["brak city-reborn/data/plates.json"], [])
        return report
    except json.JSONDecodeError as exc:
        report.add("dane", [f"plates.json nie parsuje się: {exc}"], [])
        return report

    catalog = None
    if CATALOG.is_file():
        try:
            catalog = read_json(CATALOG)
        except json.JSONDecodeError as exc:
            report.add("katalog", [f"catalog.json nie parsuje się: {exc}"], [])

    report.add("dane", *check_data(db))
    report.add("pliki", *check_files(db))
    report.add("podglądy", *check_thumbs(catalog))
    report.add("proweniencja", *check_provenance(db, catalog))
    report.add("historia", *check_history(db))
    report.add("źródła", *check_sources(db))
    report.add("powiązania z grą", *check_story_links(db))
    map_errors, map_warnings = check_map_links(db)
    report.add("powiązania z mapą", map_errors, map_warnings)
    report.add("indeks publiczny", *check_index(db, catalog))
    if online:
        report.add("linki archiwów", *check_external_links(db))
    report.add("katalog", *check_catalog_current(db, catalog))
    report.add("strony miast", *check_city_pages(catalog))
    return report


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="check_city_reborn",
                                     description="CITY REBORN — integrity gate for the archive")
    parser.add_argument("--strict", action="store_true", help="warnings also fail the check")
    parser.add_argument("--json", action="store_true", help="machine-readable report")
    parser.add_argument("--online", action="store_true",
                        help="also check that every sourceUrl still answers (needs network)")
    args = parser.parse_args(argv)
    report = run(strict=args.strict, online=args.online)
    if args.json:
        print(json.dumps(report.as_dict(), ensure_ascii=False, indent=1))
    else:
        report.print(args.strict)
        if args.strict and report.warnings:
            print("\n--strict: ostrzeżenia traktowane jak błędy")
    failed = report.errors > 0 or (args.strict and report.warnings > 0)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
