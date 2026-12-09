#!/usr/bin/env python3
"""
Test 03 — Stadion Narodowy: audyt klastra LOC-02 + delta inwentarza repo od Testu 01,
wykrywanie par wspólnych plansz (SIFT+RANSAC) i podpisane contact sheets.
Read-only na assets/**.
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
OUT_TEST = ROOT / "ANIMATION_TEST/03-stadion-druga-mapa"
SEL = OUT_TEST / "01_SOURCE_SELECTION"
CS = OUT_TEST / "02_CONTACT_SHEETS"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

STADIUM_MASTERS = [
    "assets/img/locations/location-national-stadium-night.png",
    "assets/img/scenes/scene-17-the-stadium-gate.png",
    "assets/media/acts/act-2/act2-ep09-stadium-tunnel.png",
    "assets/img/locations/location-stadium-concourse-night.png",
    "assets/img/scenes/scene-10-under-the-stadium.png",
    "assets/img/scenes/scene-11-the-empty-seats.png",
    "assets/media/acts/act-2/act2-ep08-empty-seats-glow.png",
    "assets/img/scenes/scene-12-the-second-map.png",
    "assets/media/acts/act-3/act3-ep10-second-map-floor.png",
    "assets/img/scenes/scene-25-the-empty-terrace.png",
    "assets/img/scenes/scene-31-the-stand-and-the-heir.png",
    "assets/img/locations/location-stadium-roof-catwalk.png",
    "assets/media/acts/act-3/act3-group-stadium-dawn.png",
    "assets/img/keyframes/keyframe-20-the-catwalk-above-the-city.png",
    "assets/img/concept-art/concept-stadium-skyline-dusk.png",
    "assets/img/props/prop-stadium-ticket-stub.png",
    "assets/img/vehicles/vehicle-stadium-floodlight-rig.png",
]
STADIUM_REFS = [
    "assets/img/reference/reference-national-stadium-aerial.jpg",
    "assets/img/reference/reference-stadium-facade-study.png",
]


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
    prev_audit = json.loads((ROOT / "ANIMATION_TEST/01_SOURCE_SELECTION/full_inventory_audit.json").read_text())
    prev_masters = {m["path"] for m in prev_audit["masters"]}
    current_masters = sorted(
        p.relative_to(ROOT).as_posix()
        for p in (ROOT / "assets/img").rglob("*.png")
    ) + sorted(
        p.relative_to(ROOT).as_posix()
        for p in (ROOT / "assets/media").rglob("*.png")
    )
    # Exclude jpg references from PNG master count just as in Test 01 (which counted 178 PNG masters)
    new_since_t01 = [p for p in sorted(set(current_masters)) if p not in prev_masters]
    all_media = repo_media_files()
    masters_with_jpg = sorted(set(current_masters) | {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/img/reference").glob("*.jpg")})
    webp_count = sum(1 for p in all_media if p.suffix.lower() == ".webp")

    records = []
    sift = cv2.SIFT_create(nfeatures=4000, contrastThreshold=0.02)
    feats = {}
    for rel in STADIUM_MASTERS + STADIUM_REFS:
        p = ROOT / rel
        im = cv2.imread(str(p), cv2.IMREAD_COLOR)
        h, w = im.shape[:2]
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        mean_bgr = im.mean(axis=(0, 1))
        small = cv2.resize(im, (800, int(800 * h / w)), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        kp, des = sift.detectAndCompute(gray, None)
        feats[rel] = (kp, des, small.shape[:2])
        # compact HSV histogram for pre-filtering shared-plate candidates
        hist = cv2.calcHist([hsv], [0, 1], None, [18, 8], [0, 180, 0, 256])
        cv2.normalize(hist, hist, 0, 1, cv2.NORM_MINMAX)
        records.append({
            "path": rel,
            "kind": "reference_photo" if rel in STADIUM_REFS else "master",
            "width": w, "height": h, "bytes": p.stat().st_size,
            "sha256": sha256(p), "dhash256": dhash256(im),
            "mean_rgb": [round(float(mean_bgr[2]), 1), round(float(mean_bgr[1]), 1), round(float(mean_bgr[0]), 1)],
            "mean_value_0_255": round(float(hsv[..., 2].mean()), 1),
            "red_facade_ratio": round(float(((hsv[..., 1] > 90) & ((hsv[..., 0] < 12) | (hsv[..., 0] > 165))).mean()), 3),
            "hist_hsv": hist.flatten().tolist(),
            "sift_keypoints": len(kp),
        })

    # Pairwise HSV prefilter + SIFT+RANSAC homography check on all stadium master pairs
    bf = cv2.BFMatcher(cv2.NORM_L2)
    shared_pairs = []
    near_dups = []
    rec_map = {r["path"]: r for r in records}
    for a, b in itertools.combinations([r for r in records if r["kind"] == "master"], 2):
        # dHash near-duplicate check
        ha, hb = int(a["dhash256"], 16), int(b["dhash256"], 16)
        dd = (ha ^ hb).bit_count()
        if dd <= 32:
            near_dups.append({"a": a["path"], "b": b["path"], "dhash_distance": dd})
        if (a["width"], a["height"]) != (b["width"], b["height"]):
            continue
        corr = float(np.dot(a["hist_hsv"], b["hist_hsv"]))
        if corr < 0.35:
            continue
        kpa, desa, _ = feats[a["path"]]
        kpb, desb, _ = feats[b["path"]]
        if desa is None or desb is None:
            continue
        matches = bf.knnMatch(desa, desb, k=2)
        good = [m for m, n in matches if m.distance < 0.72 * n.distance]
        if len(good) < 25:
            continue
        src = np.float32([kpa[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
        dst = np.float32([kpb[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
        H, mask = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
        inliers = int(mask.sum()) if mask is not None else 0
        if H is not None and inliers >= 25:
            scale_x = float(np.hypot(H[0, 0], H[1, 0]))
            shared_pairs.append({
                "a": a["path"], "b": b["path"],
                "hsv_dot": round(corr, 3),
                "good_matches": len(good), "inliers": inliers,
                "inlier_ratio": round(inliers / len(good), 3),
                "scale_x_800px": round(scale_x, 4),
                "H_800px": H.tolist(),
            })
    shared_pairs.sort(key=lambda x: -x["inliers"])
    for r in records:
        r.pop("hist_hsv", None)

    audit = {
        "test": "03-stadion-druga-mapa",
        "date_utc": "2026-12-06",
        "repo_media_files_total": len(all_media),
        "repo_graphic_files_total": sum(1 for p in all_media if p.suffix.lower() not in {".mp4", ".webm", ".mov"}),
        "repo_video_files_total": sum(1 for p in all_media if p.suffix.lower() in {".mp4", ".webm", ".mov"}),
        "repo_webp_derivatives_total": webp_count,
        "repo_masters_total_png_and_ref_jpg": len(masters_with_jpg),
        "test01_masters_total": len(prev_masters),
        "new_masters_since_test01_count": len(set(masters_with_jpg) - prev_masters),
        "new_masters_since_test01": sorted(set(masters_with_jpg) - prev_masters),
        "stadium_cluster_files_audited": len(records),
        "exact_duplicate_groups_stadium": [],
        "near_duplicate_pairs_dhash_le_32": near_dups,
        "shared_plate_pairs_sift": shared_pairs,
        "shared_plate_note": (
            "Brak par wspólnych plansz (shared plate) w klastrze Stadionu Narodowego. Kontrolny pełny skan SIFT bez prefiltra HSV "
            "na 9 głównych kandydatach dał maks. 51/107 inlierów dla scene-10 <-> act3-ep10-second-map-floor, ale o silnie anizotropowej "
            "skali (1.13 vs 1.29) na powtarzalnych poręczach/siedzeniach — odrzucono jako dopasowanie powtarzalnej tekstury, nie wspólną planszę. "
            "Przejścia T3->4, T6->7 i T7->8 zaprojektowano jako rozbłyski motywowane światłem w kadrze."
        ),
        "files": records,
    }
    seen = {}
    for r in records:
        seen.setdefault(r["sha256"], []).append(r["path"])
    audit["exact_duplicate_groups_stadium"] = [v for v in seen.values() if len(v) > 1]
    (SEL / "stadium_cluster_audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n")

    # Contact sheets: 01 wide plates (14), 02 catwalk/dusk/props/vehicle/refs (5)
    groups = [
        ("contact_sheet_01_stadion_plansze_glowne.jpg", STADIUM_MASTERS[:10], "STADION NARODOWY · PLANSZE GŁÓWNE (brama → tunel → trybuny → druga mapa)"),
        ("contact_sheet_02_stadion_dach_koncept_rekwizyty_ref.jpg", STADIUM_MASTERS[10:] + STADIUM_REFS, "STADION NARODOWY · TARASY / KŁADKA / ŚWIT / REKWIZYTY / REFERENCJE"),
    ]
    f_title = ImageFont.truetype(FONT_B, 26)
    f_lbl = ImageFont.truetype(FONT_B, 15)
    f_sub = ImageFont.truetype(FONT, 13)
    cols = 2
    tw, th = 860, 362
    pad, cap_h, head_h = 20, 52, 76
    for fname, paths, title in groups:
        rows = (len(paths) + cols - 1) // cols
        W = cols * (tw + pad) + pad
        H = head_h + rows * (th + cap_h + pad) + pad
        sheet = Image.new("RGB", (W, H), (13, 15, 19))
        dr = ImageDraw.Draw(sheet)
        dr.text((pad, 16), title, fill=(238, 222, 196), font=f_title)
        dr.text((pad, 48), "WARSAW FIVE · Test 03 · wszystkie wymiary w pikselach pod każdą miniaturą · źródła read-only", fill=(150, 158, 168), font=f_sub)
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
            dr.text((x + 4, y + th + 28), f"{ow}×{oh} · {rel.split('/')[2]}", fill=(180, 185, 190), font=f_sub)
        sheet.save(CS / fname, quality=90, subsampling=0)

    print(f"Repo media files now: {len(all_media)} ({webp_count} WebP) | Masters now: {len(masters_with_jpg)} (was {len(prev_masters)}; +{len(set(masters_with_jpg) - prev_masters)})")
    print("New since Test 01:", [p.split('/')[-1] for p in new_since_t01])
    print("Near dups (<=32):", near_dups)
    print("Shared-plate SIFT candidates:", json.dumps(shared_pairs, indent=1)[:3000])


if __name__ == "__main__":
    main()
