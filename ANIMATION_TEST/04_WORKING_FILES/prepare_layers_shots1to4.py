#!/usr/bin/env python3
"""Prepare 2D / 2.5D layers for shots 1–4 (courtyard establishing, discovery, hatch, wide map room)."""
from __future__ import annotations

import json
import pathlib

import cv2
import numpy as np
from scipy.ndimage import binary_fill_holes

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "ANIMATION_TEST/04_WORKING_FILES/layers/shots1to4"
OUT.mkdir(parents=True, exist_ok=True)


def poly_mask(shape, pts):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def grabcut_refine(img, rough_mask, iters=5):
    dil = cv2.dilate(rough_mask, np.ones((17, 17), np.uint8))
    ero = cv2.erode(rough_mask, np.ones((11, 11), np.uint8))
    gc = np.full(rough_mask.shape, cv2.GC_BGD, np.uint8)
    gc[dil > 0] = cv2.GC_PR_BGD
    gc[rough_mask > 0] = cv2.GC_PR_FGD
    gc[ero > 0] = cv2.GC_FGD
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, gc, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    fg = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(fg)
    keep = np.zeros_like(fg)
    for lbl in set(np.unique(labels[ero > 0])) - {0}:
        if stats[lbl, cv2.CC_STAT_AREA] > 100:
            keep[labels == lbl] = 255
    keep = binary_fill_holes(keep > 0).astype(np.uint8) * 255
    return keep


def feather(m, erode_k=3, sigma=0.9):
    er = cv2.erode(m, np.ones((erode_k, erode_k), np.uint8)) if erode_k > 1 else m
    return cv2.GaussianBlur(er.astype(np.float32) / 255.0, (0, 0), sigma)


def save_rgba(name, bgr, alpha):
    cv2.imwrite(str(OUT / f"{name}.png"), np.dstack([bgr, np.clip(alpha * 255, 0, 255).astype(np.uint8)]))


def over(bg, rgba):
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    return bg * (1 - a) + rgba[..., :3].astype(np.float32) * a


def clean_bg(img, fg_union):
    dil = cv2.dilate(fg_union, np.ones((9, 9), np.uint8))
    rim = (cv2.dilate(fg_union, np.ones((11, 11), np.uint8)) > 0) & (cv2.erode(fg_union, np.ones((5, 5), np.uint8)) == 0)
    hole = dil.copy()
    hole[rim] = 255
    return cv2.inpaint(img, hole, 8, cv2.INPAINT_TELEA)


def main():
    meta = {}

    # --- SHOT 1: Empty courtyard establishing plate ---
    s1 = cv2.imread(str(ROOT / "assets/img/locations/location-srodmiescie-courtyard-rain.png"))
    cv2.imwrite(str(OUT / "S1_plate.png"), s1)
    # Warm lit window regions for very subtle practical-light flicker
    win_mask = np.zeros(s1.shape[:2], np.float32)
    for (x0, y0, x1, y1) in [(668, 408, 702, 460), (912, 405, 948, 460), (725, 228, 758, 278), (975, 230, 1002, 278), (405, 85, 432, 130)]:
        cv2.rectangle(win_mask, (x0, y0), (x1, y1), 1.0, -1)
    win_mask = cv2.GaussianBlur(win_mask, (0, 0), 6.0)
    np.save(OUT / "S1_window_mask.npy", win_mask.astype(np.float16))
    meta["S1"] = {"tree_base": [815, 515], "puddle_band_y": 545}

    # --- SHOT 2: Discovery around the uprooted tree ---
    s2 = cv2.imread(str(ROOT / "assets/img/scenes/scene-04-under-the-courtyard.png"))
    # Depth-graded foreground ground/pit slab: contour stays below shoes and feathers on wet stone
    fg_poly = [
        (0, 640), (160, 632), (280, 608), (410, 590), (495, 548), (560, 535), (650, 545),
        (700, 540), (920, 540), (965, 568), (1060, 582), (1150, 592), (1230, 610),
        (1340, 618), (1480, 622), (1600, 630), (1600, 672), (0, 672),
    ]
    # Also include the pit interior/stairs walls fully down to bottom
    pit_poly = [(495, 548), (560, 532), (650, 545), (720, 528), (920, 530), (990, 552), (1030, 672), (480, 672)]
    fg_hard = cv2.bitwise_or(poly_mask(s2.shape, fg_poly), poly_mask(s2.shape, pit_poly))
    # Exclude Zosia's crouching legs/boots (around x 1020..1145, y 490..572) from fg so she stays with MID
    zosia_guard = poly_mask(s2.shape, [(985, 345), (1105, 355), (1148, 470), (1148, 575), (1020, 575), (1000, 480)])
    # Refine Zosia separately so she can stay glued to MID while pit edge moves subtly
    zosia_m = grabcut_refine(s2, zosia_guard, iters=5)
    fg_hard[cv2.dilate(zosia_m, np.ones((5, 5), np.uint8)) > 0] = 0
    # Feather upper boundary of ground slab over ~14px on continuous wet cobblestone
    fg_alpha = cv2.GaussianBlur(fg_hard.astype(np.float32), (0, 0), 4.5)
    fg_alpha = np.clip((fg_alpha - 0.15) / 0.7, 0.0, 1.0)
    save_rgba("S2_fg_pit_ground", s2, fg_alpha)
    save_rgba("S2_zosia_idle", s2, feather(zosia_m))
    # Background plate with soft ground strip + Zosia removed (covered by MID/FG at rest)
    s2_bg = clean_bg(s2, (fg_alpha > 0.5).astype(np.uint8) * 255)
    cv2.imwrite(str(OUT / "S2_bg.jpg"), s2_bg, [cv2.IMWRITE_JPEG_QUALITY, 95])
    # Check rest pose reconstruction
    rec2 = over(s2_bg.astype(np.float32), cv2.imread(str(OUT / "S2_fg_pit_ground.png"), cv2.IMREAD_UNCHANGED))
    cv2.imwrite(str(OUT / "S2_check_rest.jpg"), rec2.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    meta["S2"] = {
        "flashlight_tip": [588, 395],
        "flashlight_target": [690, 420],
        "pit_glow_center": [790, 600],
        "recorder_led": [1212, 272],
    }

    # --- SHOT 3: Open hatch close low angle ---
    s3 = cv2.imread(str(ROOT / "assets/media/acts/act-2/act2-ep06-courtyard-stairs.png"))
    lid_poly = [(95, 45), (330, 112), (555, 515), (405, 618), (220, 565), (55, 240)]
    mila_poly = [(1140, 208), (1235, 208), (1285, 260), (1285, 330), (1385, 345), (1445, 420),
                 (1515, 545), (1525, 598), (1455, 608), (1395, 565), (1375, 612), (1205, 612),
                 (1120, 560), (1175, 465), (1145, 380), (1115, 300)]
    lid_m = grabcut_refine(s3, poly_mask(s3.shape, lid_poly), iters=6)
    mila_m = grabcut_refine(s3, poly_mask(s3.shape, mila_poly), iters=6)
    union3 = cv2.bitwise_or(lid_m, mila_m)
    s3_bg = clean_bg(s3, union3)
    cv2.imwrite(str(OUT / "S3_bg.jpg"), s3_bg, [cv2.IMWRITE_JPEG_QUALITY, 95])
    save_rgba("S3_fg_lid", s3, feather(lid_m))
    save_rgba("S3_fg_mila", s3, feather(mila_m))
    rec3 = s3_bg.astype(np.float32)
    rec3 = over(rec3, cv2.imread(str(OUT / "S3_fg_lid.png"), cv2.IMREAD_UNCHANGED))
    rec3 = over(rec3, cv2.imread(str(OUT / "S3_fg_mila.png"), cv2.IMREAD_UNCHANGED))
    cv2.imwrite(str(OUT / "S3_check_rest.jpg"), rec3.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    # Parallax test on S3
    def sh(im, dx, dy):
        return cv2.warpAffine(im, np.float32([[1, 0, dx], [0, 1, dy]]), (1600, 672), borderMode=cv2.BORDER_REFLECT_101)
    test3 = sh(s3_bg, 4, 2).astype(np.float32)
    test3 = over(test3, sh(cv2.imread(str(OUT / "S3_fg_lid.png"), cv2.IMREAD_UNCHANGED), -7, 3))
    test3 = over(test3, sh(cv2.imread(str(OUT / "S3_fg_mila.png"), cv2.IMREAD_UNCHANGED), 7, 4))
    cv2.imwrite(str(OUT / "S3_check_parallax.jpg"), np.clip(test3, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    meta["S3"] = {
        "flashlight_tip": [940, 416],
        "glow_center": [620, 565],
        "steam_source": [640, 540],
    }

    # --- SHOT 4: Wide Map Room reveal ---
    s4 = cv2.imread(str(ROOT / "assets/media/acts/act-2/act2-ep07-map-room-wide.png"))
    left_wall = poly_mask(s4.shape, [(0, 0), (210, 0), (295, 90), (310, 220), (305, 430), (360, 520), (480, 615), (540, 672), (0, 672)])
    right_wall = poly_mask(s4.shape, [(1600, 0), (1395, 0), (1305, 90), (1290, 220), (1295, 430), (1240, 520), (1120, 615), (1060, 672), (1600, 672)])
    # Smooth arch-contour feather so side walls act as nearer multiplane cels without hard seams
    lw_a = cv2.GaussianBlur(left_wall.astype(np.float32), (0, 0), 5.0)
    rw_a = cv2.GaussianBlur(right_wall.astype(np.float32), (0, 0), 5.0)
    lw_a = np.clip((lw_a - 0.1) / 0.8, 0, 1)
    rw_a = np.clip((rw_a - 0.1) / 0.8, 0, 1)
    save_rgba("S4_fg_left_wall", s4, lw_a)
    save_rgba("S4_fg_right_wall", s4, rw_a)
    union4 = ((lw_a + rw_a) > 0.5).astype(np.uint8) * 255
    s4_bg = clean_bg(s4, union4)
    cv2.imwrite(str(OUT / "S4_bg.jpg"), s4_bg, [cv2.IMWRITE_JPEG_QUALITY, 95])
    rec4 = over(over(s4_bg.astype(np.float32), cv2.imread(str(OUT / "S4_fg_left_wall.png"), cv2.IMREAD_UNCHANGED)),
                cv2.imread(str(OUT / "S4_fg_right_wall.png"), cv2.IMREAD_UNCHANGED))
    cv2.imwrite(str(OUT / "S4_check_rest.jpg"), rec4.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])

    # Extract volumetric god-ray mask (grate fan) for additive shimmer
    ray_poly = poly_mask(s4.shape, [(648, 0), (958, 0), (1105, 470), (500, 470)])
    ray_soft = cv2.GaussianBlur(ray_poly.astype(np.float32), (0, 0), 18.0)
    s4_f = s4.astype(np.float32)
    warmth = np.clip((s4_f[..., 2] - s4_f[..., 0]) / 120.0, 0, 1)  # R - B in BGR
    lum = cv2.cvtColor(s4, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    ray_weights = (ray_soft * (0.35 + 0.65 * warmth) * np.clip(lum * 1.4, 0, 1)).astype(np.float16)
    np.save(OUT / "S4_ray_weights.npy", ray_weights)
    # Floor map iridescent glow mask
    floormap_poly = poly_mask(s4.shape, [(575, 505), (690, 495), (965, 495), (1040, 555), (1020, 595), (800, 615), (565, 595)])
    fm_soft = cv2.GaussianBlur(floormap_poly.astype(np.float32), (0, 0), 10.0)
    np.save(OUT / "S4_floormap_mask.npy", fm_soft.astype(np.float16))
    meta["S4"] = {"grate_center": [800, 30], "silhouettes_center": [800, 515], "teal_door": [795, 410]}

    (OUT / "shots1to4_meta.json").write_text(json.dumps(meta, indent=2))
    print("Saved shots 1-4 layers to", OUT)


if __name__ == "__main__":
    main()
