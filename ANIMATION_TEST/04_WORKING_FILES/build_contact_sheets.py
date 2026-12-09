#!/usr/bin/env python3
"""Inventory all project graphics, detect duplicates/derivatives, group by location,
and generate labelled contact sheets of the master (original) artwork only."""
from __future__ import annotations

import csv
import hashlib
import json
import pathlib
from collections import Counter, defaultdict

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "ANIMATION_TEST"
SHEETS = OUT / "02_CONTACT_SHEETS"
SELECTION = OUT / "01_SOURCE_SELECTION"

DATA = json.loads((ROOT / "assets/data/project.json").read_text(encoding="utf-8"))

IMG_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".tif", ".tiff", ".bmp", ".psd"}
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".m4v", ".ogv"}
AUDIO_EXTS = {".wav", ".mp3", ".ogg", ".flac", ".aac", ".m4a"}


def font(size: int) -> ImageFont.FreeTypeFont:
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ):
        if pathlib.Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def dhash(im: Image.Image, size: int = 16) -> int:
    g = np.asarray(im.convert("L").resize((size + 1, size), Image.Resampling.LANCZOS), dtype=np.int16)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    v = 0
    for b in bits:
        v = (v << 1) | int(b)
    return v


def main() -> None:
    SHEETS.mkdir(parents=True, exist_ok=True)
    SELECTION.mkdir(parents=True, exist_ok=True)

    # 1. Full media census across the entire repository (excluding .git, .venv, ANIMATION_TEST)
    all_files = []
    for p in ROOT.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if rel.parts[0] in {".git", ".venv", "ANIMATION_TEST", "node_modules"}:
            continue
        ext = p.suffix.lower()
        if ext in IMG_EXTS or ext in VIDEO_EXTS or ext in AUDIO_EXTS:
            kind = "image" if ext in IMG_EXTS else ("video" if ext in VIDEO_EXTS else "audio")
            all_files.append((rel.as_posix(), kind, p.stat().st_size))

    # 2. Masters = assets/img/** + assets/media/acts/**
    scene_loc = {}
    for s in DATA.get("scenes", []):
        scene_loc[s["file"]] = s.get("location", "")

    masters = []
    for rel_str, kind, size_b in all_files:
        if not (rel_str.startswith("assets/img/") or rel_str.startswith("assets/media/acts/")):
            continue
        if kind != "image":
            continue
        p = ROOT / rel_str
        with Image.open(p) as im:
            w, h = im.size
            mode = im.mode
            dh = dhash(im)
        rel_inside = rel_str[len("assets/img/"):] if rel_str.startswith("assets/img/") else rel_str
        masters.append(
            {
                "path": rel_str,
                "w": w,
                "h": h,
                "aspect": round(w / h, 3),
                "mode": mode,
                "bytes": size_b,
                "mb": round(size_b / 1024 / 1024, 2),
                "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
                "dhash": f"{dh:064x}",
                "location_meta": scene_loc.get(rel_inside, ""),
            }
        )

    # 3. Duplicate / derivative audit
    exact_groups = defaultdict(list)
    for m in masters:
        exact_groups[m["sha256"]].append(m["path"])
    exact_dups = [v for v in exact_groups.values() if len(v) > 1]

    near_pairs = []
    for i in range(len(masters)):
        hi = int(masters[i]["dhash"], 16)
        for j in range(i + 1, len(masters)):
            hj = int(masters[j]["dhash"], 16)
            dist = (hi ^ hj).bit_count()
            if dist <= 24:
                near_pairs.append(
                    {"dhash_distance_256": dist, "a": masters[i]["path"], "b": masters[j]["path"]}
                )
    near_pairs.sort(key=lambda x: x["dhash_distance_256"])

    # Check whether act frames match any scene visually (dHash <= 35)
    act_matches = []
    scenes = [m for m in masters if m["path"].startswith("assets/img/scenes/")]
    for m in masters:
        if not m["path"].startswith("assets/media/acts/"):
            continue
        hi = int(m["dhash"], 16)
        best = min(scenes, key=lambda s: (hi ^ int(s["dhash"], 16)).bit_count())
        dist = (hi ^ int(best["dhash"], 16)).bit_count()
        act_matches.append({"act_file": m["path"], "closest_scene": best["path"], "dhash_distance": dist})

    audit = {
        "total_media_files_in_repo": len(all_files),
        "breakdown_by_top_folder": dict(Counter(p.split("/")[1] for p, _, _ in all_files)),
        "breakdown_by_kind": dict(Counter(k for _, k, _ in all_files)),
        "master_images_count": len(masters),
        "resolutions": {f"{w}x{h}": c for (w, h), c in Counter((m["w"], m["h"]) for m in masters).most_common()},
        "exact_duplicate_groups": exact_dups,
        "near_duplicate_pairs_dhash_le_24": near_pairs,
        "act_frames_vs_scenes": act_matches,
        "derivatives_note": (
            "assets/img-webp/** (161 files) and assets/thumbs/** (322 files: 720px + @2x 1400px) "
            "are generated WebP derivatives of assets/img/** created by tools/build_assets.py "
            "(portraits/full-body centre-cropped to 4:5). Only assets/img/** and assets/media/acts/** are masters."
        ),
    }
    (SELECTION / "full_inventory_audit.json").write_text(
        json.dumps({"audit": audit, "masters": masters}, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    with (SELECTION / "full_inventory.csv").open("w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=["path", "w", "h", "aspect", "mode", "mb", "location_meta", "sha256", "dhash"])
        wr.writeheader()
        for m in masters:
            wr.writerow({k: m[k] for k in wr.fieldnames})

    # 4. Contact sheets
    def rel_img(m):
        return m["path"][len("assets/img/"):] if m["path"].startswith("assets/img/") else m["path"]

    groups = [
        ("01_locations_backgrounds", lambda r: r.startswith("locations/") or r.startswith("backgrounds/")),
        ("02_keyframes_cover_concept_props_vehicles_ref", lambda r: r.startswith(("keyframes/", "cover/", "poster/", "concept-art/", "props/", "vehicles/", "reference/"))),
        ("03_scenes_01_to_19", lambda r: r.startswith("scenes/") and int(r.split("-")[1]) <= 19),
        ("04_scenes_20_to_37", lambda r: r.startswith("scenes/") and int(r.split("-")[1]) >= 20),
        ("05_act_frames_media", lambda r: r.startswith("assets/media/acts/")),
        ("06_characters_portraits_fullbody_expressions", lambda r: r.startswith(("characters/portraits/", "characters/full-body/", "characters/expressions/"))),
        ("07_characters_turnarounds_poses_exprsheets", lambda r: r.startswith(("characters/turnarounds/", "characters/poses/", "characters/expressions-sheets/"))),
        ("08_characters_extras", lambda r: r.startswith("characters/extras/")),
        ("09_styles_and_bts", lambda r: r.startswith(("styles/", "behind-the-scenes/"))),
    ]

    F_TITLE = font(26)
    F_LABEL = font(14)
    F_SMALL = font(12)
    COLS = 4
    TW, TH = 480, 300
    LABEL_H = 58
    PAD = 12

    index_lines = ["# Contact Sheets — WARSAW FIVE (master artwork)", ""]
    for name, pred in groups:
        subset = [m for m in masters if pred(rel_img(m))]
        if not subset:
            continue
        rows_n = (len(subset) + COLS - 1) // COLS
        W = PAD + COLS * (TW + PAD)
        H = 64 + rows_n * (TH + LABEL_H + PAD)
        sheet = Image.new("RGB", (W, H), (18, 20, 26))
        dr = ImageDraw.Draw(sheet)
        dr.text((PAD + 4, 16), f"{name}  —  {len(subset)} master images", fill=(240, 240, 245), font=F_TITLE)
        for idx, m in enumerate(subset):
            r, c = divmod(idx, COLS)
            x = PAD + c * (TW + PAD)
            y = 64 + r * (TH + LABEL_H + PAD)
            with Image.open(ROOT / m["path"]) as im:
                im = im.convert("RGB")
                im.thumbnail((TW, TH), Image.Resampling.LANCZOS)
                ox = x + (TW - im.width) // 2
                oy = y + (TH - im.height) // 2
                dr.rectangle([x, y, x + TW, y + TH], fill=(10, 11, 14))
                sheet.paste(im, (ox, oy))
            short = pathlib.Path(m["path"]).stem
            if len(short) > 52:
                short = short[:49] + "..."
            dr.text((x + 2, y + TH + 4), f"{idx+1:02d}. {short}", fill=(230, 230, 235), font=F_LABEL)
            loc = m["location_meta"]
            info = f"{m['w']}x{m['h']} ({m['aspect']:.2f}:1) · {m['mb']} MB"
            if loc:
                info += f" · {loc[:28]}"
            dr.text((x + 2, y + TH + 24), info[:66], fill=(150, 170, 190), font=F_SMALL)
        out_p = SHEETS / f"contact_sheet_{name}.jpg"
        sheet.save(out_p, quality=90)
        index_lines.append(f"- `{out_p.relative_to(OUT)}` — {len(subset)} obrazów")
        print("Wrote", out_p.relative_to(ROOT), len(subset))

    (SHEETS / "README.md").write_text("\n".join(index_lines) + "\n", encoding="utf-8")
    print("Total media files:", len(all_files), "| Masters:", len(masters))
    print("Act-frame nearest scene matches:")
    for am in act_matches:
        print(f"  d={am['dhash_distance']:3d} {pathlib.Path(am['act_file']).name} -> {pathlib.Path(am['closest_scene']).name}")


if __name__ == "__main__":
    main()
