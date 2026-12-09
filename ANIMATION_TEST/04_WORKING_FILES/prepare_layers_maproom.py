#!/usr/bin/env python3
"""Twin-plate 2D layer separation for the Map Room shots (scene-06 + act2-group-map-room).

Both masters share the exact same background geometry (74/74 SIFT inliers).
We align scene-06 into act2-group-map-room's frame, build clean background plates
for both lighting states by borrowing non-occluded pixels from the twin frame
(with local colour matching) + Telea inpainting only where both frames are occluded,
and extract refined RGBA character cutouts + Kuba's lantern as an independent puppet layer.
"""
from __future__ import annotations

import json
import pathlib

import cv2
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "ANIMATION_TEST/04_WORKING_FILES/layers/maproom"
OUT.mkdir(parents=True, exist_ok=True)


def poly_mask(shape, pts_list):
    m = np.zeros(shape[:2], np.uint8)
    polys = []
    for item in pts_list:
        if isinstance(item[0][0], (int, float)):
            polys.append(item)
        else:
            polys.extend(item)
    for pts in polys:
        cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def grabcut_refine(img, rough_mask, iters=5):
    """Refine a rough foreground polygon with GrabCut (sure BG outside, sure FG in eroded core)."""
    dil = cv2.dilate(rough_mask, np.ones((15, 15), np.uint8))
    ero = cv2.erode(rough_mask, np.ones((9, 9), np.uint8))
    gc = np.full(rough_mask.shape, cv2.GC_BGD, np.uint8)
    gc[dil > 0] = cv2.GC_PR_BGD
    gc[rough_mask > 0] = cv2.GC_PR_FGD
    gc[ero > 0] = cv2.GC_FGD
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, gc, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    fg = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # Keep only connected components attached to the rough core
    n, labels, stats, _ = cv2.connectedComponentsWithStats(fg)
    keep = np.zeros_like(fg)
    core_labels = set(np.unique(labels[ero > 0])) - {0}
    for lbl in core_labels:
        if stats[lbl, cv2.CC_STAT_AREA] > 80:
            keep[labels == lbl] = 255
    from scipy.ndimage import binary_fill_holes, binary_closing
    keep = (binary_fill_holes(binary_closing(keep > 0, iterations=2))).astype(np.uint8) * 255
    return keep


def local_colour_match(src, ref, valid, sigma=35.0):
    """Spatially varying per-channel affine match computed by normalised convolution on valid pixels."""
    w = (valid > 0).astype(np.float32)
    w_blur = cv2.GaussianBlur(w, (0, 0), sigma) + 1e-4
    src_f = src.astype(np.float32)
    ref_f = ref.astype(np.float32)
    out = src_f.copy()
    for c in range(3):
        s = src_f[..., c]
        r = ref_f[..., c]
        s_mean = cv2.GaussianBlur(s * w, (0, 0), sigma) / w_blur
        r_mean = cv2.GaussianBlur(r * w, (0, 0), sigma) / w_blur
        s_var = cv2.GaussianBlur(s * s * w, (0, 0), sigma) / w_blur - s_mean * s_mean
        r_var = cv2.GaussianBlur(r * r * w, (0, 0), sigma) / w_blur - r_mean * r_mean
        gain = np.clip(np.sqrt(np.maximum(r_var, 16.0) / np.maximum(s_var, 16.0)), 0.6, 1.7)
        out[..., c] = (s - s_mean) * gain + r_mean
    return np.clip(out, 0, 255)


def build_clean_plate(base, twin, own_fg, twin_fg):
    """Fill own_fg using twin where twin is clean; inpaint intersection + anti-halo rim."""
    only_own = (own_fg > 0) & (twin_fg == 0)
    both = (own_fg > 0) & (twin_fg > 0)

    ring = (cv2.dilate((only_own | both).astype(np.uint8) * 255, np.ones((81, 81), np.uint8)) > 0)
    ring &= (own_fg == 0) & (twin_fg == 0)
    matched = local_colour_match(twin, base, ring.astype(np.uint8) * 255)

    plate = base.astype(np.float32).copy()
    # Soft blend at boundary, 100% replacement in interior of borrowed region
    inner = cv2.erode(only_own.astype(np.uint8) * 255, np.ones((5, 5), np.uint8)) > 0
    borrow_alpha = cv2.GaussianBlur(only_own.astype(np.float32), (0, 0), 2.5)[..., None]
    borrow_alpha[inner] = 1.0
    plate = plate * (1 - borrow_alpha) + matched * borrow_alpha

    # Intersection hole + thin rim around own silhouette to remove residual edge halos
    rim = (cv2.dilate(own_fg, np.ones((9, 9), np.uint8)) > 0) & (cv2.erode(own_fg, np.ones((5, 5), np.uint8)) == 0)
    hole = cv2.dilate(both.astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    hole[rim] = 255
    plate_u8 = np.clip(plate, 0, 255).astype(np.uint8)
    plate_inp = cv2.inpaint(plate_u8, hole, 7, cv2.INPAINT_TELEA)

    # Restore painterly texture inside the large central inpainted region using high-frequency
    # detail borrowed from nearby clean wall/stone strips (avoids plastic Telea blur if exposed).
    both_core = cv2.erode(both.astype(np.uint8) * 255, np.ones((15, 15), np.uint8)) > 0
    if both_core.any():
        # Sample high-frequency grain ONLY from guaranteed clean outer-wall strips (no characters)
        clean_strip = plate_u8[80:640, 20:180].astype(np.float32)
        hf = clean_strip - cv2.GaussianBlur(clean_strip, (0, 0), 3.0)
        hf_tiled = np.tile(hf, (2, 11, 1))[: plate_inp.shape[0], : plate_inp.shape[1], :]
        w_core = cv2.GaussianBlur(both_core.astype(np.float32), (0, 0), 8.0)[..., None]
        out_f = plate_inp.astype(np.float32) + hf_tiled * 0.6 * w_core
        plate_inp = np.clip(out_f, 0, 255).astype(np.uint8)
    return plate_inp, hole


def feather_alpha(m, k=3, sigma=0.8):
    er = cv2.erode(m, np.ones((k, k), np.uint8))
    return cv2.GaussianBlur(er.astype(np.float32) / 255.0, (0, 0), sigma)


def save_rgba(name, img_bgr, alpha):
    rgba = np.dstack([img_bgr, np.clip(alpha * 255, 0, 255).astype(np.uint8)])
    cv2.imwrite(str(OUT / f"{name}.png"), rgba)


def main():
    A = cv2.imread(str(ROOT / "assets/img/scenes/scene-06-the-map-room.png"))
    B = cv2.imread(str(ROOT / "assets/media/acts/act-2/act2-group-map-room.png"))
    H = np.array([
        [9.92762264e-01, -1.48646808e-03, 3.61480997e00],
        [1.43584723e-04, 9.94119347e-01, 1.65841490e00],
        [-2.50510805e-08, -6.06580702e-07, 1.00000000e00],
    ])
    Aw = cv2.warpPerspective(A, H, (1600, 672), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT_101)
    cv2.imwrite(str(OUT / "A_aligned.jpg"), Aw, [cv2.IMWRITE_JPEG_QUALITY, 95])

    # Rough polygons in B frame (Aw = A shifted ~ +4x, +2y)
    A_polys = {
        "zosia": [[(222, 340), (292, 360), (322, 370), (320, 255), (358, 220), (448, 218), (504, 258),
                   (512, 345), (536, 415), (550, 500), (550, 672), (375, 672), (370, 540), (360, 462),
                   (296, 438), (222, 412)]],
        "kuba": [[(482, 150), (538, 150), (588, 222), (598, 212), (598, 168), (646, 152), (704, 168),
                  (712, 238), (736, 260), (758, 360), (756, 486), (730, 520), (730, 672), (576, 672),
                  (576, 520), (552, 470), (552, 315), (530, 285), (486, 240)]],
        "lantern": [[(478, 192), (540, 192), (542, 322), (478, 322)]],
        "mila": [[(830, 230), (908, 232), (936, 285), (966, 312), (956, 425), (986, 560), (970, 645),
                  (898, 645), (892, 565), (872, 525), (868, 645), (824, 645), (830, 512), (818, 468),
                  (796, 452), (824, 392), (806, 340), (800, 280), (812, 245)]],
        "nina": [[(990, 202), (1064, 200), (1094, 255), (1100, 265), (1152, 256), (1156, 310),
                  (1108, 326), (1124, 398), (1110, 520), (1090, 672), (954, 672), (954, 500),
                  (964, 380), (984, 295)], [(1094, 194), (1150, 194), (1150, 288), (1094, 288)]],
        "antek": [[(1126, 294), (1224, 296), (1266, 350), (1260, 418), (1286, 440), (1330, 448),
                   (1330, 498), (1266, 518), (1264, 600), (1254, 672), (990, 672), (986, 540),
                   (1012, 426), (1090, 358), (1122, 344)]],
    }
    B_polys = {
        "zosia": [[(426, 218), (538, 216), (586, 260), (586, 345), (564, 382), (574, 452),
                   (558, 560), (558, 672), (394, 672), (396, 480), (394, 380), (392, 295)]],
        "kuba": [[(602, 164), (688, 162), (720, 210), (714, 275), (744, 298), (756, 395),
                  (748, 448), (744, 672), (566, 672), (556, 430), (548, 348), (572, 288), (596, 268)]],
        "mila": [[(782, 232), (874, 232), (894, 288), (918, 395), (918, 672), (756, 672),
                  (750, 395), (772, 295)]],
        "nina": [[(952, 208), (1044, 208), (1078, 278), (1104, 405), (1098, 672), (926, 672),
                  (920, 415), (936, 285)]],
        "antek": [[(1106, 272), (1214, 272), (1244, 336), (1238, 370), (1274, 392), (1284, 470),
                   (1278, 672), (1052, 672), (1056, 540), (1076, 448), (1086, 355)]],
        "map": [[(486, 392), (700, 420), (800, 428), (940, 412), (1122, 410), (1134, 502),
                 (1104, 584), (1002, 634), (800, 646), (596, 628), (522, 586)]],
    }

    rough_A = poly_mask(Aw.shape, list(A_polys.values()))
    rough_B = poly_mask(B.shape, list(B_polys.values()))

    # GrabCut per character (better edges than one giant blob)
    fgA_parts = {}
    for k in ("zosia", "kuba", "mila", "nina", "antek"):
        rm = poly_mask(Aw.shape, [A_polys[k]])
        if k == "kuba":
            rm = cv2.bitwise_or(rm, poly_mask(Aw.shape, A_polys["lantern"]))
        fgA_parts[k] = grabcut_refine(Aw, rm, iters=5)
    fgA = np.zeros_like(rough_A)
    for m in fgA_parts.values():
        fgA = cv2.bitwise_or(fgA, m)

    fgB_parts = {}
    for k in ("zosia", "kuba", "mila", "nina", "antek", "map"):
        rm = poly_mask(B.shape, [B_polys[k]])
        fgB_parts[k] = grabcut_refine(B, rm, iters=5)
    fgB = np.zeros_like(rough_B)
    for m in fgB_parts.values():
        fgB = cv2.bitwise_or(fgB, m)

    # Ensure masks do not spill into guaranteed-shared outer walls
    wall_guard = np.zeros_like(fgA)
    wall_guard[70:660, 0:220] = 255
    wall_guard[60:660, 1340:1600] = 255
    fgA[wall_guard > 0] = 0
    fgB[wall_guard > 0] = 0
    for k in fgA_parts: fgA_parts[k][wall_guard > 0] = 0
    for k in fgB_parts: fgB_parts[k][wall_guard > 0] = 0

    # Dilate slightly for background reconstruction so edge halos are removed from BG
    fgA_dil = cv2.dilate(fgA, np.ones((7, 7), np.uint8))
    fgB_dil = cv2.dilate(fgB, np.ones((7, 7), np.uint8))

    bgA, holeA = build_clean_plate(Aw, B, fgA_dil, fgB_dil)
    bgB, holeB = build_clean_plate(B, Aw, fgB_dil, fgA_dil)
    cv2.imwrite(str(OUT / "bg_A_clean.jpg"), bgA, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(str(OUT / "bg_B_clean.jpg"), bgB, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(str(OUT / "holeA.png"), holeA)
    cv2.imwrite(str(OUT / "holeB.png"), holeB)

    # Save character layers A (depth: mila/nina back, zosia/kuba mid, antek front)
    for k, m in fgA_parts.items():
        save_rgba(f"A_{k}", Aw, feather_alpha(m))
    # Save character layers B
    for k, m in fgB_parts.items():
        save_rgba(f"B_{k}", B, feather_alpha(m))

    # Kuba's lantern puppet layer (in Aw frame): body of lantern below handle pivot
    lantern_mask = poly_mask(Aw.shape, [[(486, 214), (532, 214), (534, 314), (484, 314)]])
    lantern_mask = cv2.bitwise_and(lantern_mask, fgA_parts["kuba"])
    save_rgba("A_lantern_puppet", Aw, feather_alpha(lantern_mask, k=3, sigma=0.6))
    # Kuba body WITHOUT lantern (hole patched from B, colour-matched)
    kuba_no_lantern = fgA_parts["kuba"].copy()
    lan_dil = cv2.dilate(lantern_mask, np.ones((5, 5), np.uint8))
    kuba_no_lantern[lan_dil > 0] = 0
    # Patch lantern area inside kuba layer from clean bgA so nothing is transparent behind rotating lantern
    kuba_rgb = Aw.copy()
    kuba_rgb[lan_dil > 0] = bgA[lan_dil > 0]
    save_rgba("A_kuba_no_lantern", kuba_rgb, feather_alpha(kuba_no_lantern))

    # Reconstruction sanity checks (must match originals almost exactly)
    recA = bgA.astype(np.float32)
    a = feather_alpha(fgA)[..., None]
    recA = recA * (1 - a) + Aw.astype(np.float32) * a
    cv2.imwrite(str(OUT / "check_reconstruct_A.jpg"), recA.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    recB = bgB.astype(np.float32)
    b = feather_alpha(fgB)[..., None]
    recB = recB * (1 - b) + B.astype(np.float32) * b
    cv2.imwrite(str(OUT / "check_reconstruct_B.jpg"), recB.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])

    # Parallax stress-test: shift BG -7px, Antek +9px, Zosia +4px (production amplitudes)
    def shift(im, dx, dy):
        M = np.float32([[1, 0, dx], [0, 1, dy]])
        return cv2.warpAffine(im, M, (1600, 672), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)

    def over(bg, rgba):
        alpha = rgba[..., 3:4].astype(np.float32) / 255.0
        return bg * (1 - alpha) + rgba[..., :3].astype(np.float32) * alpha

    comp = shift(bgA, -7, 0).astype(np.float32)
    for k, dx in (("mila", -2), ("nina", -1), ("zosia", 4), ("kuba", 2)):
        rgba = cv2.imread(str(OUT / f"A_{k}.png"), cv2.IMREAD_UNCHANGED)
        comp = over(comp, shift(rgba, dx, 0))
    rgba_ant = cv2.imread(str(OUT / "A_antek.png"), cv2.IMREAD_UNCHANGED)
    comp = over(comp, shift(rgba_ant, 9, 0))
    cv2.imwrite(str(OUT / "check_parallax_A.jpg"), np.clip(comp, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])

    meta = {
        "homography_A_to_B": H.tolist(),
        "lantern_pivot_B_frame": [510, 205],
        "kuba_lantern_light_B_frame": [508, 268],
        "nina_lantern_light_B_frame": [1122, 245],
        "antek_flashlight_hit_B_frame": [1312, 462],
        "ceiling_grate_center_B_frame": [795, 48],
    }
    (OUT / "maproom_meta.json").write_text(json.dumps(meta, indent=2))
    print("Saved maproom layers to", OUT)


if __name__ == "__main__":
    main()
