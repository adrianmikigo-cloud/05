#!/usr/bin/env python3
"""WARSAW MAP — kontrola integralności site'u przed publikacją.

Jeden checker zamiast pięciu ręcznych sporów. Sprawdza rzeczy, które do tej
pory wykrywaliśmy dopiero po deployu (albo wcale):

  1. manifesty  — każdy `src`/`poster` z `media-manifest.json` istnieje na dysku
  2. podpisy    — wpisy w `captions.json` wskazują na istniejące pliki;
                  kadry sceny bez podpisu są zgłaszane jako ostrzeżenie
  3. allow-lista— każdy wpis `tools/pages-keep-png.txt` istnieje na dysku
  4. linki      — lokalne `href`/`src` w HTML prowadzą do istniejących plików
  5. budżet     — szacowany rozmiar artefaktu Pages (limit 1 GiB)
  6. sieroty    — opublikowane strony, do których nikt nie linkuje
  7. styl domu  — ARCANE OIL (W-06): wzorzec, wpis w `styles`, dokument
  8. kadry webp — każdy kadr z shots.json ma plik, który strona naprawdę ładuje
  9. galeria    — lista grafik w podglad-galezi.html == pliki na dysku
 10. voice lab  — glos.html wymienia każdy plik audio w repo i każdy preset
                  silnika (S-35/S-36)

    python3 tools/check_site.py            # pełny raport
    python3 tools/check_site.py --quiet    # tylko problemy
    python3 tools/check_site.py --json     # maszyna

Kod wyjścia 0 = bez błędów (ostrzeżenia nie blokują deployu). Nie-zero = błąd,
który trzeba naprawić przed publikacją.
"""
import argparse
import json
import os
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_LIMIT = 1024 * 1024 * 1024          # 1 GiB — budżet artefaktu GitHub Pages
BUDGET_WARN = 0.90                        # powyżej 90% ostrzegamy

SKIP_DIRS = {".git", ".pages-out", "node_modules", ".venv", "__pycache__"}
DROP_DIR_NAMES = {"used_masters"}          # jak w build_pages_artifact.py
ALLOW_LIST = os.path.join("tools", "pages-keep-png.txt")

REF_RE = re.compile(r"""(?:href|src|poster|data-src)=["']([^"']+)["']""", re.I)


def _p(rel):
    return os.path.join(ROOT, rel)


def _read_json(rel, default=None):
    try:
        with open(_p(rel), encoding="utf-8") as fh:
            return json.load(fh)
    except FileNotFoundError:
        return default


def check_shots_media(report):
    """Czy każdy kadr z shots.json ma plik webp, który strona faktycznie ładuje."""
    data = _read_json("assets/data/shots.json", {}) or {}
    broken = []
    for s in data.get("shots", []):
        webp = s.get("webp") or ""
        if not webp or not os.path.exists(_p(webp)):
            broken.append(f"kadr {s.get('n')} ({s.get('id')}): brak {webp or 'webp'}")
    report.check("kadry webp", len(data.get("shots", [])), broken,
                 "kadrów bez pliku webp — strona keyframes/ pokaże pustą klatkę")


def check_gallery(report):
    """Galeria w podglad-galezi.html musi odpowiadać temu, co leży na dysku."""
    html_path = _p("podglad-galezi.html")
    if not os.path.exists(html_path):
        report.check("galeria grafik", 0, ["brak podglad-galezi.html"], "strony nie ma w repo")
        return
    text = open(html_path, encoding="utf-8", errors="ignore").read()
    m = re.search(r"const GRAFIKI = (\[.*?\]);\n", text, re.S)
    if not m:
        report.check("galeria grafik", 0, ["brak bloku const GRAFIKI"], "galeria nie ma danych")
        return
    try:
        data = json.loads(m.group(1))
    except ValueError as exc:
        report.check("galeria grafik", 0, [f"GRAFIKI nie jest poprawnym JSON: {exc}"], "błąd danych galerii")
        return
    disk = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets" / "img").rglob("*")
            if p.suffix.lower() in (".png", ".jpg", ".jpeg")} if False else {
        os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/")
        for dp, _dn, fn in os.walk(_p("assets/img")) for f in fn
        if f.lower().endswith((".png", ".jpg", ".jpeg"))}
    listed = {r.get("f") for r in data}
    problems = []
    if len(disk) != len(listed):
        problems.append(f"na dysku {len(disk)} grafik, w galerii {len(listed)}")
    for f in sorted(disk - listed)[:8]:
        problems.append(f"brak w galerii: {f}")
    for f in sorted(listed - disk)[:8]:
        problems.append(f"wpis bez pliku: {f}")
    for r in data:
        for key in ("thumb", "webp"):
            if not os.path.exists(_p(r.get(key, ""))):
                problems.append(f"{r.get('rel')}: brak {key}")
                break
    report.check("galeria grafik", len(data), problems,
                 "grafik, których galeria nie widzi albo nie ma czym wyświetlić")


def check_voice_lab(report):
    """glos.html musi wymieniać każdy plik audio, który leży w repo (S-35)."""
    page = _p("glos.html")
    if not os.path.exists(page):
        report.check("voice lab", 0, ["brak glos.html"], "strony nie ma w repo")
        return
    text = open(page, encoding="utf-8", errors="ignore").read()
    m = re.search(r"const ITEMS = (\[.*?\]);\n", text, re.S)
    if not m:
        report.check("voice lab", 0, ["brak bloku const ITEMS"], "strona bez danych audio")
        return
    try:
        items = json.loads(m.group(1))
    except ValueError as exc:
        report.check("voice lab", 0, [f"ITEMS nie jest poprawnym JSON: {exc}"], "błąd danych")
        return
    exts = (".mp3", ".wav", ".ogg", ".opus", ".m4a", ".flac", ".aac")
    disk = set()
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames
                       if d not in SKIP_DIRS and not d.startswith(".")]
        for name in filenames:
            if name.lower().endswith(exts):
                disk.add(os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, "/"))
    listed = {i.get("rel") for i in items}
    problems = []
    if len(disk) != len(listed):
        problems.append(f"na dysku {len(disk)} plików audio, na stronie {len(listed)}")
    for f in sorted(disk - listed)[:8]:
        problems.append(f"brak na stronie: {f}")
    for f in sorted(listed - disk)[:8]:
        problems.append(f"wpis bez pliku: {f}")
    for i in items:
        if not i.get("seconds"):
            problems.append(f"{i.get('rel')}: nie udało się odczytać czasu trwania")
            break
    # presety silnika: strona musi je mieć, a każdy wariant — swój preset
    presets_block = re.search(r"const PRESETS = (\[.*?\]);\n", text, re.S)
    if not presets_block:
        problems.append("brak bloku const PRESETS (generator głosu)")
    else:
        try:
            presets = json.loads(presets_block.group(1))
        except ValueError:
            presets = []
            problems.append("const PRESETS nie jest poprawnym JSON")
        ids = {p.get("id") for p in presets}
        if not presets:
            problems.append("strona nie ma żadnego presetu głosu")
        for i in items:
            pid = i.get("preset")
            if pid and pid not in ids:
                problems.append(f"{i.get('rel')}: preset „{pid}” nie istnieje w silniku")
                break
    report.check("voice lab", len(items), problems,
                 "plików audio i presetów, których strona Voice Lab nie widzi")


def check_style_lock(report):
    """ARCANE OIL — czy lock stylu domu jest kompletny (STYLE_ARCANE_OIL.md, W-06)."""
    proj = _read_json("assets/data/project.json", {}) or {}
    lock = proj.get("styleLock") or {}
    problems = []
    if not lock:
        problems.append("brak `styleLock` w assets/data/project.json")
    else:
        sid = lock.get("id")
        styles = {s.get("id") for s in proj.get("styles", [])}
        if sid not in styles:
            problems.append(f"styl `{sid}` nie ma wpisu w project.json#styles")
        for rel in (f"assets/img/styles/{sid}.png", lock.get("doc") or ""):
            if rel and not os.path.exists(_p(rel)):
                problems.append(f"brak pliku {rel}")
    report.check("styl domu", len(lock), problems,
                 "ARCANE OIL (W-06) — wzorzec, wpis w styles i dokument muszą istnieć")


def _walk_html():
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if name.lower().endswith(".html"):
                yield os.path.join(root, name)


def _rel(path):
    return os.path.relpath(path, ROOT).replace(os.sep, "/")


# ── 1. manifesty ───────────────────────────────────────────────────────────
def check_manifests(report):
    data = _read_json("assets/data/media-manifest.json")
    if data is None:
        report.error("assets/data/media-manifest.json — brak pliku (uruchom tools/build_media.py)")
        return
    srcs = set()
    for act in (data.get("acts") or {}).values():
        for im in act.get("images") or []:
            if im.get("src"):
                srcs.add(im["src"])
        for vid in act.get("videos") or []:
            if vid.get("src"):
                srcs.add(vid["src"])
            if vid.get("poster"):
                srcs.add(vid["poster"])
    for im in data.get("latest") or []:
        if im.get("src"):
            srcs.add(im["src"])
    for sc in (data.get("scenes") or {}).values():
        for im in sc.get("images") or []:
            if im.get("src"):
                srcs.add(im["src"])

    missing = sorted(s for s in srcs if not os.path.isfile(_p(s)))
    report.check("manifesty", len(srcs), missing,
                 "ścieżek z manifestu nie istnieje na dysku")


# ── 2. podpisy ─────────────────────────────────────────────────────────────
def check_captions(report):
    total = 0
    missing_keys = []
    uncaptioned = []
    for root, dirs, files in os.walk(_p("assets/media/acts")):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        cap = os.path.join(root, "captions.json")
        if not os.path.isfile(cap):
            continue
        try:
            data = json.load(open(cap, encoding="utf-8"))
        except json.JSONDecodeError as exc:
            report.error(f"{_rel(cap)} — nieprawidłowy JSON ({exc})")
            continue
        total += len(data)
        for key, val in data.items():
            path = os.path.join(root, key)
            if not os.path.isfile(path):
                # klucz może być bez rozszerzenia (starsze wpisy) — dopuszczaj
                # dopasowanie po prefiksie, zgłoś dopiero gdy nie ma nic
                stem = os.path.splitext(key)[0]
                if not any(f.startswith(stem + ".") for f in files):
                    missing_keys.append(f"{_rel(cap)} → {key}")
            elif isinstance(val, dict):
                for field in ("title", "title_pl", "note", "note_pl"):
                    if not val.get(field):
                        report.warn(f"{_rel(cap)} → {key}: brak pola `{field}`")
        for name in files:
            if name.lower().endswith(".png") and name not in data:
                uncaptioned.append(f"{_rel(os.path.join(root, name))}")
    report.check("podpisy", total, missing_keys, "wpisów podpisów wskazuje na brakujący plik")
    for item in sorted(uncaptioned):
        report.warn(f"kadr bez podpisu: {item}")


# ── 3. allow-lista ─────────────────────────────────────────────────────────
def load_allow_list():
    keep = set()
    try:
        with open(_p(ALLOW_LIST), encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line and not line.startswith("#"):
                    keep.add(line)
    except FileNotFoundError:
        return None
    return keep


def check_allow_list(report):
    keep = load_allow_list()
    if keep is None:
        report.error(f"{ALLOW_LIST} — brak pliku; Pages opublikuje pusty zestaw PNG")
        return set()
    missing = sorted(k for k in keep if not os.path.isfile(_p(k)))
    report.check("allow-lista", len(keep), missing, "wpisów allow-listy nie istnieje na dysku")
    return keep


# ── 4. linki ───────────────────────────────────────────────────────────────
def check_links(report):
    pages = list(_walk_html())
    broken = []
    scanned = 0
    for page in pages:
        try:
            html = open(page, encoding="utf-8", errors="ignore").read()
        except OSError:
            continue
        base = os.path.dirname(page)
        for ref in REF_RE.findall(html):
            ref = ref.strip()
            if not ref or ref.startswith(("#", "data:", "javascript:", "mailto:", "tel:")):
                continue
            if "${" in ref or "{{" in ref:
                continue                      # szablon JS, nie literał
            parts = urlsplit(ref)
            if parts.scheme or parts.netloc:
                continue                      # zewnętrzny / bezwzględny URL
            path = unquote(parts.path)
            if not path:
                continue
            target = os.path.normpath(os.path.join(base, path))
            if path.endswith("/") and os.path.isdir(target):
                target = os.path.join(target, "index.html")
            scanned += 1
            if not os.path.exists(target):
                broken.append(f"{_rel(page)} → {ref}")
    report.check("linki", scanned, broken, "martwych lokalnych linków w HTML")


# ── 5. budżet ──────────────────────────────────────────────────────────────
def estimate_pages_bytes(keep):
    """Odtwarza reguły build_pages_artifact.py, bez budowania .pages-out."""
    total = 0
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and d not in DROP_DIR_NAMES]
        for name in files:
            rel = os.path.relpath(os.path.join(root, name), ROOT).replace(os.sep, "/")
            if name.lower().endswith(".png") and rel not in keep:
                continue
            if name.lower().endswith(".mp4") and "_silent" in rel:
                continue
            try:
                total += os.path.getsize(os.path.join(root, name))
            except OSError:
                pass
    return total


def check_budget(report, keep):
    size = estimate_pages_bytes(keep)
    pct = size / PAGES_LIMIT if PAGES_LIMIT else 0
    label = f"{size / 1048576:.0f} MB / 1 GiB ({pct:.0%})"
    if pct >= 1.0:
        report.error(f"budżet Pages przekroczony: {label} — deploy się nie uda")
    elif pct >= BUDGET_WARN:
        report.warn(f"budżet Pages blisko limitu: {label}")
    else:
        report.ok("budżet", label)
    return size


# ── 6. shots.json / heroes.json ────────────────────────────────────────────
def check_shots(report):
    """Strony keyframes/heroes ładują dane z JSON — muszą być aktualne i kompletne."""
    shots = _read_json("assets/data/shots.json")
    if shots is None:
        report.error("assets/data/shots.json — brak pliku (uruchom tools/build_shots.py)")
        return
    project = _read_json("assets/data/project.json", {})
    expected = len(project.get("keyframes") or [])
    if shots.get("count") != expected:
        report.error(f"shots.json nieaktualny: {shots.get('count')} kadrów, "
                     f"a project.json ma {expected} — uruchom tools/build_shots.py")
    missing = [s["webp"] for s in shots.get("shots", [])
               if s.get("webp") and not os.path.isfile(_p(s["webp"]))]
    report.check("shots.json", len(shots.get("shots", [])), missing,
                 "ścieżek WebP nie istnieje na dysku")

    heroes = _read_json("assets/data/heroes.json")
    if heroes is None:
        report.warn("assets/data/heroes.json — brak pliku; strona heroes/ nie ma danych")
        return
    broken = []
    for ch in heroes.get("characters", []):
        cid = ch.get("id", "")
        for style in ("v01-painterly-ink", "v03-arcane-painted"):
            rel = f"assets/media/characters/{cid}-{style}.png"
            if not os.path.isfile(_p(rel)):
                broken.append(rel)
    report.check("heroes.json", len(heroes.get("characters", [])), broken,
                 "portretów postaci nie istnieje na dysku")


# ── 7. sieroty ─────────────────────────────────────────────────────────────
def check_orphans(report):
    nav = _read_json("assets/data/nav.json", {"modules": []})
    linked = {m.get("href", "") for m in nav.get("modules", [])}
    for page in _walk_html():
        try:
            html = open(page, encoding="utf-8", errors="ignore").read()
        except OSError:
            continue
        base = os.path.dirname(page)
        for ref in REF_RE.findall(html):
            ref = ref.strip()
            if ref.startswith(("#", "data:", "javascript:", "mailto:", "tel:")):
                continue
            parts = urlsplit(ref)
            if parts.scheme or parts.netloc:
                continue
            target = os.path.normpath(os.path.join(base, unquote(parts.path)))
            if parts.path.endswith("/") and os.path.isdir(target):
                target = os.path.join(target, "index.html")
            linked.add(os.path.relpath(target, ROOT).replace(os.sep, "/"))

    orphans = []
    for page in _walk_html():
        rel = _rel(page)
        if rel not in linked:
            orphans.append(rel)
    report.check("sieroty", 0, sorted(orphans),
                 "opublikowanych stron bez żadnego linku prowadzącego do nich",
                 warn_only=True)


class Report:
    def __init__(self, quiet=False, as_json=False):
        self.quiet = quiet
        self.as_json = as_json
        self.errors, self.warnings, self.passed = [], [], 0

    def ok(self, name, detail=""):
        self.passed += 1
        if not self.quiet:
            print(f"  ✓ {name:<12} {detail}")

    def warn(self, msg):
        self.warnings.append(msg)
        if not self.quiet:
            print(f"  ! {msg}")

    def error(self, msg):
        self.errors.append(msg)
        print(f"  ✗ {msg}")

    def check(self, name, count, problems, what, warn_only=False):
        if not problems:
            self.ok(name, f"{count} OK")
            return
        msg = f"{len(problems)} {what}:"
        if warn_only:
            self.warnings.append(msg)
            for item in problems[:8]:
                self.warnings.append(f"    {item}")
            if not self.quiet:
                print(f"  ! {name:<12} {msg}")
                for item in problems[:8]:
                    print(f"      {item}")
                if len(problems) > 8:
                    print(f"      … i {len(problems) - 8} kolejnych")
        else:
            self.errors.append(msg)
            print(f"  ✗ {name:<12} {msg}")
            for item in problems[:8]:
                print(f"      {item}")
            if len(problems) > 8:
                print(f"      … i {len(problems) - 8} kolejnych")


def main():
    ap = argparse.ArgumentParser(prog="check_site",
                                 description="Kontrola integralności site'a WARSAW MAP.")
    ap.add_argument("--quiet", action="store_true", help="tylko problemy")
    ap.add_argument("--json", action="store_true", help="raport jako JSON")
    args = ap.parse_args()

    report = Report(quiet=args.quiet, as_json=args.json)
    if not args.quiet and not args.json:
        print("WARSAW MAP — kontrola integralności\n")

    keep = check_allow_list(report)
    check_manifests(report)
    check_captions(report)
    check_links(report)
    check_shots(report)
    if keep:
        check_budget(report, keep)
    check_orphans(report)
    check_style_lock(report)
    check_shots_media(report)
    check_gallery(report)
    check_voice_lab(report)

    if args.json:
        print(json.dumps({
            "errors": report.errors,
            "warnings": report.warnings,
            "checksPassed": report.passed,
        }, ensure_ascii=False, indent=2))
    elif not args.quiet:
        print("\n" + "─" * 62)
        print(f"sprawdzenia OK: {report.passed}   ostrzeżenia: {len(report.warnings)}   "
              f"błędy: {len(report.errors)}")
        if report.errors:
            print("Napraw błędy powyżej — one blokują publikację.")

    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
