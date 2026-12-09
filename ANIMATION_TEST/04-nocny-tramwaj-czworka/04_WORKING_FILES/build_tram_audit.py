#!/usr/bin/env python3
"""
Test 04 — Nocny tramwaj „Czwórka” (odc. 1): audyt klastra LOC-04 + delta inwentarza repo,
duplikaty SHA-256 / dHash-256 oraz pełny skan par SIFT+RANSAC z kontrolą anizotropii.
Read-only na wszystkich istniejących plikach assets/**.
"""
from __future__ import annotations

import hashlib
import itertools
import json
import pathlib

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT_TEST = ROOT / "ANIMATION_TEST/04-nocny-tramwaj-czworka"
SEL = OUT_TEST / "01_SOURCE_SELECTION"
CS = OUT_TEST / "02_CONTACT_SHEETS"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

TRAM_INTERIORS = [
    "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png",
    "assets/media/acts/act-1/act1-ep01-tram-interior.png",
    "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png",
    "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png",
    "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png",
    "assets/img/scenes/scene-33-the-tape-and-the-driver.png",
]
TRAM_EXTERIORS = [
    "assets/img/scenes/scene-16-the-rainy-crossing.png",
    "assets/img/scenes/scene-01-the-night-tram.png",
    "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-05-the-unmapped-bridge.png",
    "assets/media/acts/act-1/act1-e01-s01-05-the-unmapped-bridge.png",
    "assets/img/keyframes/keyframe-14-the-ghost-stop.png",
    "assets/img/locations/location-tram-depot-night.png",
    "assets/img/keyframes/keyframe-01-the-depot-at-dawn.png",
    "assets/img/scenes/scene-27-the-last-tram.png",
    "assets/img/vehicles/vehicle-warsaw-tram-1948.png",
]
ALL_TRAM = TRAM_INTERIORS + TRAM_EXTERIORS


def sha256(p: pathlib.Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def dhash256(bgr: np.ndarray) -> str:
    g = cv2.resize(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), (17, 16), interpolation=cv2.INTER_AREA)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    return "".join(f"{int(''.join('1' if b else '0' for b in bits[i:i+4]), 2):x}" for i in range(0, 256, 4))


def repo_media_files() -> list[pathlib.Path]:
    exts = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".avif", ".mp4", ".webm", ".mov"}
    return sorted(p for p in (ROOT / "assets").rglob("*") if p.is_file() and p.suffix.lower() in exts)


def main() -> None:
    SEL.mkdir(parents=True, exist_ok=True)
    CS.mkdir(parents=True, exist_ok=True)
    prev_audit = json.loads((ROOT / "ANIMATION_TEST/01_SOURCE_SELECTION/full_inventory_audit.json").read_text())
    prev_masters = {m["path"] for m in prev_audit["masters"]}
    current_masters = sorted(
        p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/img").rglob("*.png")
    ) + sorted(
        p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/media").rglob("*.png")
    )
    all_media = repo_media_files()
    masters_with_jpg = sorted(set(current_masters) | {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/img/reference").glob("*.jpg")})
    webp_count = sum(1 for p in all_media if p.suffix.lower() == ".webp")

    records = []
    sift = cv2.SIFT_create(nfeatures=4000, contrastThreshold=0.02)
    feats = {}
    for rel in ALL_TRAM:
        p = ROOT / rel
        im = cv2.imread(str(p), cv2.IMREAD_COLOR)
        h, w = im.shape[:2]
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        mean_bgr = im.mean(axis=(0, 1))
        small = cv2.resize(im, (800, int(round(800 * h / w))), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        kp, des = sift.detectAndCompute(gray, None)
        feats[rel] = (kp, des)
        records.append({
            "path": rel,
            "group": "interior" if rel in TRAM_INTERIORS else ("design_sheet" if "vehicles/" in rel else "exterior"),
            "width": w, "height": h, "bytes": p.stat().st_size,
            "sha256": sha256(p), "dhash256": dhash256(im),
            "mean_rgb": [round(float(mean_bgr[2]), 1), round(float(mean_bgr[1]), 1), round(float(mean_bgr[0]), 1)],
            "mean_value_0_255": round(float(hsv[..., 2].mean()), 1),
            "warm_amber_ratio": round(float(((hsv[..., 1] > 80) & (hsv[..., 0] >= 8) & (hsv[..., 0] <= 30) & (hsv[..., 2] > 90)).mean()), 3),
            "sift_keypoints": len(kp),
        })

    bf = cv2.BFMatcher(cv2.NORM_L2)
    sift_candidates = []
    shared_pairs = []
    near_dups = []
    master_recs = [r for r in records if r["width"] == 1600 and r["height"] == 672]
    for a, b in itertools.combinations(master_recs, 2):
        ha, hb = int(a["dhash256"], 16), int(b["dhash256"], 16)
        dd = (ha ^ hb).bit_count()
        if dd <= 32:
            near_dups.append({"a": a["path"], "b": b["path"], "dhash_distance": dd})
        kpa, desa = feats[a["path"]]
        kpb, desb = feats[b["path"]]
        if desa is None or desb is None:
            continue
        matches = bf.knnMatch(desa, desb, k=2)
        good = [m for m, n in matches if m.distance < 0.72 * n.distance]
        if len(good) < 20:
            continue
        src = np.float32([kpa[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
        dst = np.float32([kpb[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
        H, mask = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
        inliers = int(mask.sum()) if mask is not None else 0
        if H is None or inliers < 20:
            continue
        sx = float(np.hypot(H[0, 0], H[1, 0]))
        sy = float(np.hypot(H[0, 1], H[1, 1]))
        aniso = abs(sx - sy) / max(sx, sy, 1e-6)
        tx, ty = float(H[0, 2]), float(H[1, 2])
        entry = {
            "a": a["path"], "b": b["path"],
            "good_matches": len(good), "inliers": inliers,
            "inlier_ratio": round(inliers / len(good), 3),
            "scale_x_800px": round(sx, 4), "scale_y_800px": round(sy, 4),
            "anisotropy": round(aniso, 4),
            "tx_800px": round(tx, 2), "ty_800px": round(ty, 2),
            "accepted_shared_plate": bool(
                inliers >= 35 and aniso <= 0.08 and 0.85 <= sx <= 1.18 and 0.85 <= sy <= 1.18
            ),
            "H_800px": H.tolist(),
        }
        sift_candidates.append(entry)
        if entry["accepted_shared_plate"]:
            shared_pairs.append(entry)
    sift_candidates.sort(key=lambda x: -x["inliers"])
    shared_pairs.sort(key=lambda x: -x["inliers"])

    seen = {}
    for r in records:
        seen.setdefault(r["sha256"], []).append(r["path"])
    exact_dups = [v for v in seen.values() if len(v) > 1]

    audit = {
        "test": "04-nocny-tramwaj-czworka",
        "date_utc": "2026-12-06",
        "cluster": "LOC-04 Nocny tramwaj „4” / Zajezdnia / Przystanek (odc. 1, 4, 11)",
        "repo_media_files_total": len(all_media),
        "repo_graphic_files_total": sum(1 for p in all_media if p.suffix.lower() not in {".mp4", ".webm", ".mov"}),
        "repo_video_files_total": sum(1 for p in all_media if p.suffix.lower() in {".mp4", ".webm", ".mov"}),
        "repo_webp_derivatives_total": webp_count,
        "repo_masters_total_png_and_ref_jpg": len(masters_with_jpg),
        "test01_masters_total": len(prev_masters),
        "new_masters_since_test01_count": len(set(masters_with_jpg) - prev_masters),
        "new_masters_since_test01": sorted(set(masters_with_jpg) - prev_masters),
        "tram_cluster_files_audited": len(records),
        "tram_plates_1600x672_count": sum(1 for r in records if (r["width"], r["height"]) == (1600, 672)),
        "exact_duplicate_groups_tram": exact_dups,
        "near_duplicate_pairs_dhash_le_32": near_dups,
        "shared_plate_pairs_sift": shared_pairs,
        "sift_candidates_top": sift_candidates[:12],
        "files": records,
    }
    (SEL / "tram_cluster_audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    groups = [
        ("contact_sheet_01_tram_wnetrza_odc01.jpg", TRAM_INTERIORS, "NOCNY TRAMWAJ „CZWÓRKA” · WNĘTRZA WAGONU I KABINY (odc. 1 + sc. 33)"),
        ("contact_sheet_02_tram_zewnetrza_zajezdnia.jpg", TRAM_EXTERIORS, "NOCNY TRAMWAJ „CZWÓRKA” · ZEWNĘTRZE / MOST / PRZYSTANEK / ZAJEZDNIA / POJAZD"),
    ]
    f_title = ImageFont.truetype(FONT_B, 25)
    f_lbl = ImageFont.truetype(FONT_B, 15)
    f_sub = ImageFont.truetype(FONT, 13)
    cols = 2
    tw, th = 860, 362
    pad, cap_h, head_h = 20, 54, 76
    for fname, paths, title in groups:
        rows = (len(paths) + cols - 1) // cols
        W = cols * (tw + pad) + pad
        H = head_h + rows * (th + cap_h + pad) + pad
        sheet = Image.new("RGB", (W, H), (13, 15, 19))
        dr = ImageDraw.Draw(sheet)
        dr.text((pad, 16), title, fill=(238, 222, 196), font=f_title)
        dr.text((pad, 48), "WARSAW FIVE · Test 04 · wymiary w pikselach pod miniaturą · źródła read-only", fill=(150, 158, 168), font=f_sub)
        for i, rel in enumerate(paths):
            r, c = divmod(i, cols)
            x = pad + c * (tw + pad)
            y = head_h + r * (th + cap_h + pad)
            im = Image.open(ROOT / rel).convert("RGB")
            ow, oh = im.size
            im.thumbnail((tw, th), Image.Resampling.LANCZOS)
            ox = x + (tw - im.width) // 2
            oy = y + (th - im.height) // 2
            dr.rectangle([x, y, x + tw, y + th], fill=(8, 9, 12), outline=(38, 42, 48))
            sheet.paste(im, (ox, oy))
            dr.text((x + 4, y + th + 6), f"{i+1:02d} · {pathlib.Path(rel).name}", fill=(229, 163, 64), font=f_lbl)
            dr.text((x + 4, y + th + 28), f"{ow}×{oh} · {'/'.join(rel.split('/')[2:-1])}", fill=(180, 185, 190), font=f_sub)
        sheet.save(CS / fname, quality=90, subsampling=0)

    print(f"Repo media: {len(all_media)} ({webp_count} WebP) | Masters: {len(masters_with_jpg)} (Test 01: {len(prev_masters)})")
    print("Exact dups:", exact_dups)
    print("Near dups (<=32):", near_dups)
    print("Accepted shared-plate pairs:", len(shared_pairs))
    for e in sift_candidates[:8]:
        print(f"  {pathlib.Path(e['a']).name} <-> {pathlib.Path(e['b']).name}: inliers={e['inliers']}/{e['good_matches']} "
              f"sx={e['scale_x_800px']} sy={e['scale_y_800px']} aniso={e['anisotropy']} tx={e['tx_800px']} ty={e['ty_800px']} accepted={e['accepted_shared_plate']}")


if __name__ == "__main__":
    main()
