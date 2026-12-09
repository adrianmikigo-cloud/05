#!/usr/bin/env python3
"""Audyt i plansze kontaktowe Testu 05 — „Warszawa w świetle” (pokaz zoomów i przejść, bez fabuły).

- Zlicza wszystkie pliki mediów i mastery w repo (read-only).
- Sprawdza, że 10 wybranych plansz ma format 1600×672 i NIE powtarza żadnej planszy z Testów 01–04.
- Zapisuje 01_SOURCE_SELECTION/showcase_audit.json oraz 2 opisane plansze kontaktowe w 02_CONTACT_SHEETS/.
"""
from __future__ import annotations

import hashlib
import json
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[3]
TEST_DIR = ROOT / "ANIMATION_TEST/05-warszawa-w-swietle"
SEL_DIR = TEST_DIR / "01_SOURCE_SELECTION"
CS_DIR = TEST_DIR / "02_CONTACT_SHEETS"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SELECTED = [
    ("S1", "assets/img/keyframes/keyframe-21-metro-last-train-gone.png", "Metro Centrum, 00:47 — turkusowy peron i czerwone światła w tunelu"),
    ("S2", "assets/img/keyframes/keyframe-06-the-escalator.png", "Ruchome schody — symetryczny tunel ze złotą taśmą światła i mapami"),
    ("S3", "assets/img/keyframes/keyframe-24-steps-into-the-patelnia.png", "Wyjście na „Patelnię” — schody, znak M, PKiN i smuga światła"),
    ("S4", "assets/img/keyframes/keyframe-04-the-clock-face.png", "Tarcza zegara — bursztynowa wieża PKiN nad morzem świateł"),
    ("S5", "assets/img/locations/location-neon-courtyard-praga.png", "Neonowe podwórko na Pradze — magenta i cyjan na mokrym bruku"),
    ("S6", "assets/img/keyframes/keyframe-12-the-midnight-bakery.png", "Piekarnia przed świtem — ciepłe okno w chłodnej turkusowej ulicy"),
    ("S7", "assets/img/keyframes/keyframe-07-the-first-snow.png", "Pierwszy śnieg — błękitne dachy i złota mapa na tarasowym stole"),
    ("S8", "assets/img/keyframes/keyframe-11-the-fog-on-the-vistula.png", "Mgła nad Wisłą — pastelowa poświata i plan ulic pod powierzchnią wody"),
    ("S9", "assets/img/keyframes/keyframe-09-the-antenna-forest.png", "Las anten — sylwetki dachów na tle ognistego zachodu i stado ptaków"),
    ("S10", "assets/media/acts/act-3/act3-ep12-rooftop-dawn.png", "Dach o świcie — brzoskwiniowo-złote słońce za czwórką na murku i PKiN"),
]

CANDIDATES_EXTRA = [
    "assets/img/keyframes/keyframe-01-the-depot-at-dawn.png",
    "assets/img/keyframes/keyframe-02-the-erased-street.png",
    "assets/img/keyframes/keyframe-03-bikes-on-the-bridge.png",
    "assets/img/keyframes/keyframe-05-the-courtyard-neon.png",
    "assets/img/keyframes/keyframe-08-the-kiosk-at-midnight.png",
    "assets/img/keyframes/keyframe-10-the-old-town-at-two.png",
    "assets/img/keyframes/keyframe-13-the-underpass-echo.png",
    "assets/img/keyframes/keyframe-14-the-ghost-stop.png",
    "assets/img/keyframes/keyframe-15-laps-before-six.png",
    "assets/img/keyframes/keyframe-16-the-archive-ladders.png",
    "assets/img/keyframes/keyframe-17-the-greenhouse-roof.png",
    "assets/img/keyframes/keyframe-18-the-bricked-archway.png",
    "assets/img/keyframes/keyframe-19-the-winter-peacock.png",
    "assets/img/keyframes/keyframe-20-the-catwalk-above-the-city.png",
    "assets/img/keyframes/keyframe-22-the-extra-station.png",
    "assets/img/keyframes/keyframe-23-gates-closing-at-centrum.png",
    "assets/img/keyframes/keyframe-25-the-pencil-moves-alone.png",
    "assets/img/locations/location-palace-of-culture-dusk.png",
    "assets/img/locations/location-praga-rooftops-night.png",
    "assets/img/locations/location-vistula-boulevards-golden-hour.png",
    "assets/img/locations/location-old-town-square-winter.png",
    "assets/img/locations/location-rooftop-observation-deck-night.png",
    "assets/img/locations/location-national-stadium-night.png",
    "assets/img/locations/location-vistula-beach-dusk.png",
    "assets/img/locations/location-bakery-interior-dawn.png",
    "assets/img/locations/location-ochota-athletics-track-dawn.png",
    "assets/media/acts/act-2/act2-ep04-street-goes-dark.png",
    "assets/img/scenes/scene-07-the-rooftop-goodbye.png",
    "assets/img/scenes/scene-22-the-bridge-at-dawn.png",
    "assets/img/scenes/scene-03-five-against-the-skyline.png",
]


def sha256_file(p: pathlib.Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def prior_test_masters() -> dict[str, str]:
    used = {}
    t01 = json.loads((ROOT / "ANIMATION_TEST/01_SOURCE_SELECTION/selected_shots.json").read_text(encoding="utf-8"))
    for s in t01.get("selected_shots", []):
        used[s["source"]] = "Test 01"
    for tname, label in [("03-stadion-druga-mapa", "Test 03"), ("04-nocny-tramwaj-czworka", "Test 04")]:
        tj = json.loads((ROOT / f"ANIMATION_TEST/{tname}/01_SOURCE_SELECTION/selected_shots.json").read_text(encoding="utf-8"))
        for s in tj.get("selected_shots", []):
            used[s["source"]] = label
    t02_dir = ROOT / "ANIMATION_TEST/02-unmapped-bridge/05_RENDER/used_masters"
    if t02_dir.exists():
        used["assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png"] = "Test 02"
    return used


def make_sheet(items: list[tuple[str, str]], title: str, subtitle: str, out: pathlib.Path,
               selected_set: set[str]) -> None:
    f_title = ImageFont.truetype(FONT, 26)
    f_sub = ImageFont.truetype(FONT, 15)
    f_lbl = ImageFont.truetype(FONT, 15)
    cols, tw, th, cap_h, hdr = 3, 620, 260, 48, 86
    rows = (len(items) + cols - 1) // cols
    W = cols * tw + (cols + 1) * 16
    H = hdr + rows * (th + cap_h + 16) + 16
    sheet = Image.new("RGB", (W, H), (12, 15, 19))
    dr = ImageDraw.Draw(sheet)
    dr.text((18, 14), title, fill=(242, 232, 210), font=f_title)
    dr.text((18, 50), subtitle, fill=(168, 178, 188), font=f_sub)
    code_by_path = {p: code for code, p, _ in SELECTED}
    for i, (rel, desc) in enumerate(items):
        r, c = divmod(i, cols)
        x = 16 + c * (tw + 16)
        y = hdr + r * (th + cap_h + 16)
        im = Image.open(ROOT / rel).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))
        chosen = rel in selected_set
        if chosen:
            dr.rectangle([x - 2, y - 2, x + tw + 1, y + th + 1], outline=(229, 163, 64), width=3)
        tag = f"[{code_by_path[rel]}] " if chosen else ""
        col = (238, 196, 118) if chosen else (170, 178, 186)
        dr.text((x + 2, y + th + 4), f"{i+1:02d}. {tag}{pathlib.Path(rel).stem}", fill=col, font=f_lbl)
        dr.text((x + 2, y + th + 24), desc[:88], fill=(200, 206, 212), font=f_sub)
    sheet.save(out, quality=90, subsampling=1)


def main() -> None:
    SEL_DIR.mkdir(parents=True, exist_ok=True)
    CS_DIR.mkdir(parents=True, exist_ok=True)
    all_files = sorted(p for p in (ROOT / "assets").rglob("*") if p.is_file() and not p.name.startswith("."))
    media_exts = {".png", ".jpg", ".jpeg", ".webp", ".mp4", ".webm", ".mov"}
    media_files = [p for p in all_files if p.suffix.lower() in media_exts]
    masters = [p for p in media_files if p.suffix.lower() in {".png", ".jpg", ".jpeg"}
               and "/thumbs/" not in str(p) and "/img-webp/" not in str(p)]
    prior = prior_test_masters()
    selected_paths = [p for _, p, _ in SELECTED]
    assert len(set(selected_paths)) == 10
    overlap = [p for p in selected_paths if p in prior]
    assert not overlap, f"Selected plates overlap earlier tests: {overlap}"

    records = []
    for code, rel, desc in SELECTED:
        p = ROOT / rel
        with Image.open(p) as im:
            w, h = im.size
        assert (w, h) == (1600, 672), (rel, w, h)
        records.append({
            "shot": code, "path": rel, "visual_role_pl": desc,
            "width": w, "height": h, "bytes": p.stat().st_size,
            "sha256": sha256_file(p), "used_in_tests_01_04": False,
        })

    audit = {
        "test": "05-warszawa-w-swietle",
        "date_utc": "2026-12-06",
        "mode": "Visual showcase — pure camera zoom/pan + 9 choreographed transitions; plot-independent",
        "repo_media_files_total": len(media_files),
        "repo_masters_total_png_jpg": len(masters),
        "candidates_reviewed_on_contact_sheets": len(SELECTED) + len(CANDIDATES_EXTRA),
        "prior_tests_plates_indexed": len(prior),
        "overlap_with_tests_01_04": overlap,
        "selected_count": len(records),
        "selected": records,
        "considered_not_selected": CANDIDATES_EXTRA,
    }
    (SEL_DIR / "showcase_audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    sel_set = set(selected_paths)
    make_sheet([(p, d) for _, p, d in SELECTED],
               "WARSAW FIVE — TEST 05 · 10 WYBRANYCH PLANSZ POKAZU (ZOOM + PRZEJŚCIA)",
               "Łuk czysto wizualny (bez fabuły): turkus podziemi → złote okna nocy → zimowy błękit → mgła Wisły → zachód → świt · 0 plansz z Testów 01–04",
               CS_DIR / "contact_sheet_01_wybrane_10_plansz.jpg", sel_set)
    make_sheet([(p, "") for p in CANDIDATES_EXTRA],
               "WARSAW FIVE — TEST 05 · POZOSTAŁE 30 ROZWAŻANYCH PLANSZ (PULA WYBORU)",
               "Kandydaci z keyframes / locations / scenes oceniani pod kątem kompozycji, światła i potencjału przejść — niewykorzystani w Teście 05",
               CS_DIR / "contact_sheet_02_pula_30_kandydatow.jpg", sel_set)

    print(f"Repo media files: {len(media_files)} | masters: {len(masters)} | prior-test plates indexed: {len(prior)}")
    print("Overlap with Tests 01–04:", overlap)
    print("Selected 10/10 verified 1600x672 + SHA-256; contact sheets written.")


if __name__ == "__main__":
    main()
