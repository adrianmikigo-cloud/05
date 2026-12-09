#!/usr/bin/env python3
"""Tests for the CITY REBORN evidence gate (tools/check_city_reborn.py).

    python3 tests/city-reborn-check.py

The gate protects the archive from the mistakes that are easy to make and hard
to notice: a swapped file, a dossier that no longer matches, a plate with a
link but no licence, a city page built from older data. Each case here breaks
one thing in a temporary copy of the repository and expects the gate to say so.

Exit code 0 = every check behaved as specified.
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
    """A throwaway copy with only what the gate reads."""
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="city-reborn-check-"))
    for rel in ("city-reborn/data", "city-reborn/miasto", "city-reborn/restored",
                "city-reborn/source", "city-reborn/style.css", "city-reborn/index.html",
                "assets/favicon.svg", "index.html", "warsaw-map/index.html",
                "tools/check_city_reborn.py", "tools/city_reborn.py", "cinematic/js/data.js",
                "warsaw-map/data/locations.json", "warsaw-map/data/districts.json"):
        src = ROOT / rel
        if not src.exists():
            continue
        dst = tmp / rel
        if src.is_dir():
            shutil.copytree(src, dst)
        else:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    return tmp


def run_gate(copy: pathlib.Path, *args: str) -> tuple[int, dict]:
    proc = subprocess.run(
        [sys.executable, str(copy / "tools" / "check_city_reborn.py"), "--json", *args],
        capture_output=True, text=True, cwd=copy)
    try:
        report = json.loads(proc.stdout)
    except json.JSONDecodeError:
        report = {"sections": [], "raw": proc.stdout + proc.stderr}
    return proc.returncode, report


def section(report: dict, name: str) -> dict:
    return next((s for s in report.get("sections", []) if s["name"] == name),
                {"errors": [], "warnings": []})


def edit_json(path: pathlib.Path, mutate) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    mutate(data)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    copy = make_copy()
    plates = copy / "city-reborn" / "data" / "plates.json"
    catalog = copy / "city-reborn" / "data" / "catalog.json"

    # ── 1. a healthy archive passes
    code, report = run_gate(copy)
    check("a healthy archive passes", code == 0, json.dumps(report)[:300])
    check("the one unsourced plate is a warning, not an error",
          any("sourceUrl" in w for w in section(report, "źródła")["warnings"]))
    check("--strict turns that warning into a failure", run_gate(copy, "--strict")[0] == 1)

    # ── 2. a swapped source photograph is caught by its hash
    source = copy / "city-reborn" / "source" / "warsaw" / "inne" / "warsaw-1945-street-01.png"
    original = source.read_bytes()
    source.write_bytes(original[:-1] + bytes([original[-1] ^ 0xFF]))
    code, report = run_gate(copy)
    check("a swapped source file is an error",
          code == 1 and any("sha256" in e for e in section(report, "pliki")["errors"]),
          json.dumps(section(report, "pliki"))[:200])
    source.write_bytes(original)

    # ── 3. a link without a licence is refused
    def add_link(data):
        data["plates"][0]["sourceUrl"] = "https://www.szukajwarchiwach.gov.pl/x"
        data["plates"][0]["sourceArchive"] = "szukajwarchiwach"
        data["plates"][0]["sourceLicense"] = ""
    edit_json(plates, add_link)
    code, report = run_gate(copy)
    check("an archive link without a licence is an error",
          any("licencj" in e for e in section(report, "źródła")["errors"]),
          json.dumps(section(report, "źródła"))[:220])

    # ── 4. a complete source record is accepted (and still a known domain)
    def complete(data):
        data["plates"][0]["sourceLicense"] = "Public domain"
    edit_json(plates, complete)
    code, report = run_gate(copy)
    check("a complete source record clears the error",
          not any("licencj" in e for e in section(report, "źródła")["errors"]))

    # ── 5. an unknown archive domain is a warning, not a silent pass
    def unknown_host(data):
        data["plates"][0]["sourceUrl"] = "https://example.org/record/1"
    edit_json(plates, unknown_host)
    code, report = run_gate(copy)
    check("an unknown archive domain is flagged",
          any("example.org" in w for w in section(report, "źródła")["warnings"]))
    edit_json(plates, lambda d: (d["plates"][0].pop("sourceUrl"),
                                 d["plates"][0].pop("sourceArchive"),
                                 d["plates"][0].pop("sourceLicense")))

    # ── 6. a stale catalogue is caught
    def stale(data):
        data["stats"]["plates"] = 99
        data["plates"][0]["ready"] = 99
    edit_json(catalog, stale)
    code, report = run_gate(copy)
    check("a catalogue that disagrees with plates.json is an error",
          any("ready" in e for e in section(report, "katalog")["errors"]),
          json.dumps(section(report, "katalog"))[:200])

    # ── 7. history entries must point at files that exist
    def with_history(data):
        data["plates"][0].setdefault("history", {})["modern"] = [{
            "generated": "2026-01-01T00:00:00Z", "provider": "test", "model": "test",
            "promptVersion": 1, "sha256": "0" * 64,
            "file": "city-reborn/restored/warsaw-1945-street-01/modern.png",
            "archived": "city-reborn/restored/warsaw-1945-street-01/history/missing.png",
            "reason": "test", "supersededAt": "2026-01-02T00:00:00Z",
        }]
    edit_json(plates, with_history)
    code, report = run_gate(copy)
    check("a missing archived generation is an error",
          any("zniknął" in e for e in section(report, "historia")["errors"]),
          json.dumps(section(report, "historia"))[:220])

    # ── 8. editing the dossier after publish breaks its signature
    dossier_path = copy / "city-reborn" / "data" / "provenance" / "warsaw-1945-street-01.json"
    original_dossier = dossier_path.read_text(encoding="utf-8")
    tampered = json.loads(original_dossier)
    tampered["plate"]["note"]["pl"] = "notka podmieniona po publikacji"
    dossier_path.write_text(json.dumps(tampered, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    code, report = run_gate(copy)
    check("a dossier edited after publish fails its signature",
          any("sygnatura" in e for e in section(report, "proweniencja")["errors"]),
          json.dumps(section(report, "proweniencja"))[:220])
    dossier_path.write_text(original_dossier, encoding="utf-8")
    code, report = run_gate(copy)
    check("restoring the dossier clears the signature error",
          not any("sygnatura" in e for e in section(report, "proweniencja")["errors"]))

    # ── 9. an unexpected dossier schema is a warning
    dossier = copy / "city-reborn" / "data" / "provenance" / "warsaw-1945-street-01.json"
    dossier_data = json.loads(dossier.read_text(encoding="utf-8"))
    dossier_data["schema"] = "city-reborn/dossier@0"
    dossier.write_text(json.dumps(dossier_data, ensure_ascii=False), encoding="utf-8")
    code, report = run_gate(copy)
    check("an unexpected dossier schema is a warning",
          any("schemat" in w for w in section(report, "proweniencja")["warnings"]))

    # ── 10. a story link must point at a real atlas place
    edit_json(plates, lambda d: d["plates"][0].update({"storyPlace": "nie-ma-takiego-miejsca"}))
    code, report = run_gate(copy)
    check("a storyPlace the atlas does not know is an error",
          any("nie istnieje w atlasie" in e for e in section(report, "powiązania z grą")["errors"]),
          json.dumps(section(report, "powiązania z grą"))[:200])
    edit_json(plates, lambda d: d["plates"][0].update({"storyPlace": "most"}))
    code, report = run_gate(copy)
    check("a real atlas place is accepted as a story link",
          not any("most" in e for e in section(report, "powiązania z grą")["errors"]))
    edit_json(plates, lambda d: d["plates"][0].update({"storyPlace": ""}))
    code, report = run_gate(copy)
    check("a plate without a story link stays valid",
          section(report, "powiązania z grą")["errors"] == [])

    # ── 11. the map anchor must be a real WARSAW MAP location
    edit_json(plates, lambda d: d["plates"][0].update({"mapPlace": "nie-ma-takiego-miejsca"}))
    code, report = run_gate(copy)
    check("a mapPlace the city database does not know is an error",
          any("nie istnieje w WARSAW MAP" in e for e in section(report, "powiązania z mapą")["errors"]),
          json.dumps(section(report, "powiązania z mapą"))[:200])
    edit_json(plates, lambda d: d["plates"][0].update({"mapPlace": "pkin"}))
    code, report = run_gate(copy)
    check("a real WARSAW MAP location is accepted",
          not any("pkin" in e for e in section(report, "powiązania z mapą")["errors"]))
    edit_json(plates, lambda d: d["plates"][0].update({"mapPlace": ""}))

    # ── 12. the district dictionary must translate to real ids
    edit_json(plates, lambda d: d.setdefault("districtKeys", {}).update({"wola": "wola-fikcyjna"}))
    code, report = run_gate(copy)
    check("a district mapping to a non-existent district is an error",
          any("wola-fikcyjna" in e for e in section(report, "powiązania z mapą")["errors"]),
          json.dumps(section(report, "powiązania z mapą"))[:200])
    edit_json(plates, lambda d: d["districtKeys"].update({"wola": "wola"}))

    # ── 13. the public index must agree with the catalogue
    edit_json(catalog, lambda d: d["plates"][0].update({"districtKey": "praga-polnoc"}))
    code, report = run_gate(copy)
    check("an index field drifting from the catalogue is an error",
          any("districtKey" in e for e in section(report, "indeks publiczny")["errors"]),
          json.dumps(section(report, "indeks publiczny"))[:200])
    edit_json(catalog, lambda d: d["plates"][0].update({"districtKey": ""}))
    code, report = run_gate(copy)
    check("a matching index is accepted",
          section(report, "indeks publiczny")["errors"] == [])

    # ── 14. publish is idempotent: running it twice changes nothing
    # (the earlier cases rewrote the JSON with a different indent, so the first
    # run normalises the file — the second one is the contract we check)
    proc = subprocess.run([sys.executable, str(copy / "tools" / "city_reborn.py"), "publish"],
                          capture_output=True, text=True, cwd=copy)
    check("publish runs in the fixture copy", proc.returncode == 0, proc.stderr.strip()[:160])
    def payload(raw: bytes) -> str:
        """The catalogue without per-run build metrics (thumbs made/reused)."""
        data = json.loads(raw.decode("utf-8"))
        thumbs = data.get("thumbs") or {}
        for key in ("made", "reused"):
            thumbs.pop(key, None)
        return json.dumps(data, ensure_ascii=False, sort_keys=True)

    subprocess.run([sys.executable, str(copy / "tools" / "city_reborn.py"), "publish"],
                   capture_output=True, text=True, cwd=copy)
    first = payload(catalog.read_bytes())
    subprocess.run([sys.executable, str(copy / "tools" / "city_reborn.py"), "publish"],
                   capture_output=True, text=True, cwd=copy)
    second = payload(catalog.read_bytes())
    if first != second:
        import difflib
        delta = "\n".join(list(difflib.unified_diff(
            first.splitlines(), second.splitlines(), lineterm=""))[:10])
    else:
        delta = ""
    check("a second publish leaves the catalogue byte-for-byte identical", first == second, delta)

    # ── 15. --online adds its own section only when asked (offline-safe wiring)
    code, report = run_gate(copy)
    check("external links are not contacted by default",
          section(report, "linki archiwów")["errors"] == []
          and section(report, "linki archiwów")["warnings"] == [])
    proc = subprocess.run([sys.executable, str(copy / "tools" / "check_city_reborn.py"), "--online", "--json"],
                          capture_output=True, text=True, cwd=copy)
    online_report = json.loads(proc.stdout)
    check("--online reports a link section without breaking the run",
          any(s["name"] == "linki archiwów" for s in online_report["sections"]))

    shutil.rmtree(copy, ignore_errors=True)

    print(f"\ncity-reborn check: {PASSED} passed, {len(FAILS)} failed")
    if FAILS:
        print("FAILURES:\n - " + "\n - ".join(FAILS))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
