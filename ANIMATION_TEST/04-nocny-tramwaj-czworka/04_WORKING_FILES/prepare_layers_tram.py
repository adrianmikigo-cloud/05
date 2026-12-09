#!/usr/bin/env python3
"""
Test 04 — Nocny tramwaj „Czwórka” (odc. 1): separacja warstw RGBA „fringe-cel nad oryginalną planszą”
oraz maski FX szyb / szyn / mapy / wiaty-widma. Oryginały w assets/** są wyłącznie odczytywane.
"""
from __future__ import annotations

import argparse
import json
import math
import pathlib

import cv2
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[3]
WF = pathlib.Path(__file__).resolve().parent
LAY = WF / "layers"
OUT_W, OUT_H = 1920, 806
SCALE = 1.2
PAD = 72
PX, PY = 800 + PAD, 336 + PAD

SHOTS_SRC = {
    "S1": "assets/img/scenes/scene-16-the-rainy-crossing.png",
    "S2": "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-01-boarding-the-four.png",
    "S3": "assets/media/acts/act-1/act1-ep01-tram-interior.png",
    "S4": "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-02-pulling-the-cord.png",
    "S5": "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-03-counting-the-turns.png",
    "S6": "assets/media/acts/act-1/ep01-sc01-tram-chase/a01-e01-s01-04-cab-of-wanda.png",
    "S7": "assets/img/scenes/scene-01-the-night-tram.png",
    "S8": "assets/img/keyframes/keyframe-14-the-ghost-stop.png",
}

# Strict containment at p=1.0: 800/z <= tx <= 1600-800/z and 336/z <= ty <= 672-336/z.
# Monotonicity in p => containment for every depth p in [bg_p, 1.0] and every interpolated frame.
CAM_ENV = {
    "S1": {"bg_p": 0.86, "zs": [(1.045, 828, 350), (1.120, 880, 362)]},
    "S2": {"bg_p": 0.88, "zs": [(1.050, 825, 350), (1.130, 860, 348)]},
    "S3": {"bg_p": 0.90, "zs": [(1.055, 800, 352), (1.140, 805, 368)]},
    "S4": {"bg_p": 0.90, "zs": [(1.055, 815, 352), (1.135, 858, 352)]},
    "S5": {"bg_p": 0.90, "zs": [(1.055, 800, 352), (1.130, 812, 356)]},
    "S6": {"bg_p": 0.90, "zs": [(1.055, 830, 350), (1.140, 888, 350)]},
    "S7": {"bg_p": 0.86, "zs": [(1.112, 878, 345), (1.045, 832, 342)]},
    "S8": {"bg_p": 0.88, "zs": [(1.125, 868, 358), (1.045, 810, 350)]},
}


def assert_cam_contained(shot: str, z: float, tx: float, ty: float) -> None:
    hx, hy = 800.0 / z, 336.0 / z
    xl, xr, yt, yb = tx - hx, tx + hx, ty - hy, ty + hy
    if not (xl >= -1e-6 and xr <= 1600.0 + 1e-6 and yt >= -1e-6 and yb <= 672.0 + 1e-6):
        raise ValueError(f"{shot}: camera (z={z}, tx={tx}, ty={ty}) leaves plate: x=[{xl:.2f},{xr:.2f}], y=[{yt:.2f},{yb:.2f}]")


def poly_mask(shape, polys) -> np.ndarray:
    m = np.zeros(shape[:2], np.uint8)
    for pts in polys:
        cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def fill_holes(m: np.ndarray) -> np.ndarray:
    h, w = m.shape
    ff = cv2.bitwise_not(m)
    mask = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mask, (0, 0), 128)
    holes = (ff == 255).astype(np.uint8) * 255
    return cv2.bitwise_or(m, holes)


def grabcut_mask(img: np.ndarray, outer_polys, core_polys, iters: int = 5) -> np.ndarray:
    h, w = img.shape[:2]
    gc = np.full((h, w), cv2.GC_BGD, np.uint8)
    outer = poly_mask(img.shape, outer_polys) > 0
    core = poly_mask(img.shape, core_polys) > 0
    gc[outer] = cv2.GC_PR_FGD
    gc[core] = cv2.GC_FGD
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, gc, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    m = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    out = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= 120:
            comp = np.where(lbl == i, 255, 0).astype(np.uint8)
            out = cv2.bitwise_or(out, fill_holes(comp))
    return cv2.bitwise_and(out, outer.astype(np.uint8) * 255)


def cam_F(z: float, tx: float, ty: float, p: float) -> np.ndarray:
    z_eff = 1.0 + (z - 1.0) * p
    a = SCALE * z_eff
    ox = OUT_W / 2.0 - a * PX - SCALE * ((tx + PAD) - PX) * z * p
    oy = OUT_H / 2.0 - a * PY - SCALE * ((ty + PAD) - PY) * z * p
    return np.array([[a, 0.0, ox], [0.0, a, oy], [0.0, 0.0, 1.0]], np.float64)


def max_shift_master_px(mask: np.ndarray, p_fg: float, p_bg: float, zs) -> float:
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        return 0.0
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    corners = np.array([[x0 + PAD, y0 + PAD, 1], [x1 + PAD, y0 + PAD, 1],
                        [x0 + PAD, y1 + PAD, 1], [x1 + PAD, y1 + PAD, 1]], np.float64)
    worst = 0.0
    for i in range(len(zs) - 1):
        z0, tx0, ty0 = zs[i]
        z1, tx1, ty1 = zs[i + 1]
        for s in np.linspace(0.0, 1.0, 9):
            z, tx, ty = z0 + (z1 - z0) * s, tx0 + (tx1 - tx0) * s, ty0 + (ty1 - ty0) * s
            df = (cam_F(z, tx, ty, p_fg) @ corners.T).T[:, :2] - (cam_F(z, tx, ty, p_bg) @ corners.T).T[:, :2]
            worst = max(worst, float(np.linalg.norm(df, axis=1).max()) / SCALE)
    return worst


def save_fringe_cel(name: str, img: np.ndarray, obj_mask: np.ndarray, p_fg: float, p_bg: float, zs,
                    feather: float = 4.0, extra_guard: int = 0) -> dict:
    ys, xs = np.where(obj_mask > 0)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    m = cv2.dilate(obj_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    shift = max_shift_master_px(m, p_fg, p_bg, zs)
    guard = int(math.ceil(shift)) + 3 + int(extra_guard)
    k = 2 * guard + 1
    opaque = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    alpha = cv2.GaussianBlur(opaque.astype(np.float32) / 255.0, (0, 0), feather)
    alpha = np.clip(alpha * 1.08, 0.0, 1.0)
    alpha[opaque > 0] = 1.0
    rgba = np.dstack([img, np.round(alpha * 255.0).astype(np.uint8)])
    cv2.imwrite(str(LAY / f"{name}.png"), rgba, [cv2.IMWRITE_PNG_COMPRESSION, 6])
    return {
        "file": f"{name}.png", "p": p_fg, "bg_p": p_bg,
        "bbox_src": [x0, y0, x1, y1],
        "max_differential_shift_master_px": round(shift, 2),
        "guard_px": guard, "extra_guard_px": extra_guard, "feather_sigma_px": feather,
    }


def pad_rgba(rgba: np.ndarray) -> np.ndarray:
    rgb = cv2.copyMakeBorder(rgba[..., :3], PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101)
    a = cv2.copyMakeBorder(rgba[..., 3], PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=0)
    return np.dstack([rgb, a])


def check_rest(img: np.ndarray, layers: list[tuple[np.ndarray, float]]) -> tuple[float, float]:
    M = cam_F(1.0, 800, 336, 1.0)[:2].astype(np.float32)
    pad = cv2.copyMakeBorder(img, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101).astype(np.float32)
    ref = cv2.warpAffine(pad, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
    canvas = ref.copy()
    for rgba_pad, p in layers:
        w = cv2.warpAffine(rgba_pad.astype(np.float32), cam_F(1.0, 800, 336, p)[:2].astype(np.float32),
                           (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
        a = w[..., 3:4] / 255.0
        canvas = canvas * (1.0 - a) + w[..., :3] * a
    diff = np.abs(canvas - ref)
    return float(diff.mean()), float(diff.max())


def check_motion(shot: str, img: np.ndarray, layers: list[tuple[np.ndarray, float]], bg_p: float, ztxty, tag: str,
                 extra_rot: tuple[str, float] | None = None) -> None:
    z, tx, ty = ztxty
    assert_cam_contained(shot, z, tx, ty)
    pad = cv2.copyMakeBorder(img, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101).astype(np.float32)
    canvas = cv2.warpAffine(pad, cam_F(z, tx, ty, bg_p)[:2].astype(np.float32), (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
    for name, rgba_pad, p, piv in layers:
        F = cam_F(z, tx, ty, p)
        if extra_rot and extra_rot[0] == name and piv is not None:
            R = np.eye(3, dtype=np.float64)
            R[:2, :] = cv2.getRotationMatrix2D((piv[0] + PAD, piv[1] + PAD), extra_rot[1], 1.0)
            F = F @ R
        w = cv2.warpAffine(rgba_pad.astype(np.float32), F[:2].astype(np.float32),
                           (OUT_W, OUT_H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        a = w[..., 3:4] / 255.0
        canvas = canvas * (1.0 - a) + w[..., :3] * a
    framed = np.zeros((1080, 1920, 3), np.uint8)
    framed[137:137 + OUT_H] = np.clip(canvas, 0, 255).astype(np.uint8)
    cv2.imwrite(str(LAY / f"check_{shot}_{tag}.jpg"), framed, [cv2.IMWRITE_JPEG_QUALITY, 92])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="", help="Comma-separated subset, e.g. S4")
    args = ap.parse_args()
    only = {s.strip() for s in args.shots.split(",") if s.strip()}
    LAY.mkdir(parents=True, exist_ok=True)
    if not only:
        for old in LAY.glob("*.png"):
            old.unlink()
    imgs = {k: cv2.imread(str(ROOT / v), cv2.IMREAD_COLOR) for k, v in SHOTS_SRC.items()}
    for k, im in imgs.items():
        assert im is not None and im.shape[:2] == (672, 1600), f"Bad master {k}"
    for shot, env in CAM_ENV.items():
        for ztxty in env["zs"]:
            assert_cam_contained(shot, *ztxty)

    meta_path = LAY / "tram_layers_meta.json"
    if only and meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        meta["camera_envelopes"] = CAM_ENV
    else:
        meta = {"sources": SHOTS_SRC, "camera_envelopes": CAM_ENV, "layers": {}, "order": [], "rest_error_0_255": {}}

    def build(shot: str, specs: list[dict]):
        if only and shot not in only:
            return
        if not only:
            meta["order"] = [o for o in meta["order"] if meta["layers"].get(o, {}).get("shot") != shot]
        img = imgs[shot]
        env = CAM_ENV[shot]
        built = []
        for sp in specs:
            if sp["mode"] == "poly":
                m = fill_holes(poly_mask(img.shape, sp["outer"]))
            else:
                m = grabcut_mask(img, sp["outer"], sp["core"], sp.get("iters", 5))
            info = save_fringe_cel(sp["name"], img, m, sp["p"], env["bg_p"], env["zs"],
                                   sp.get("feather", 4.0), sp.get("extra_guard", 0))
            rgba = cv2.imread(str(LAY / (sp["name"] + ".png")), cv2.IMREAD_UNCHANGED)
            built.append((sp["name"], pad_rgba(rgba), sp["p"], sp.get("pivot")))
            meta["layers"][sp["name"]] = {**info, "shot": shot, "mode": sp["mode"],
                                          "pivot": sp.get("pivot"), "max_tug_deg": sp.get("max_tug_deg")}
            meta["order"].append(sp["name"])
        mae, mx = check_rest(img, [(b[1], b[2]) for b in built])
        meta["rest_error_0_255"][shot] = {"mae": round(mae, 4), "max": round(mx, 3)}
        for idx, ztxty in enumerate(env["zs"]):
            check_motion(shot, img, built, env["bg_p"], ztxty, f"motion{idx}")
        if shot == "S4":
            z, tx, ty = env["zs"][1]
            check_motion(shot, img, built, env["bg_p"], (z, tx, ty), "max_tug", extra_rot=("S4_kuba_arm", -3.4))
        print(f"{shot}: {len(built):2d} cels | rest MAE={mae:.4f}/255 max={mx:.2f}/255 | "
              f"guards={[meta['layers'][s['name']]['guard_px'] for s in specs]}", flush=True)

    # --- S1: Deszczowa Miodowa (tramwaj 678 p=0.94, wiata+tablica p=0.98, mapa+klucz na 1. planie p=1.0) ---
    build("S1", [
        {"name": "S1_tram", "mode": "poly", "p": 0.94, "feather": 4.0,
         "outer": [[(96,72),(255,80),(430,150),(712,245),(714,422),(560,440),(268,448),(96,430)]]},
        {"name": "S1_shelter", "mode": "poly", "p": 0.98, "feather": 4.0,
         "outer": [[(932,8),(1305,8),(1308,465),(1080,465),(1065,452),(930,448)]]},
        {"name": "S1_fg_map_key", "mode": "poly", "p": 1.0, "feather": 6.0,
         "outer": [[(560,505),(1600,502),(1600,672),(560,672)]]},
    ])

    # --- S2: Wejście do „czwórki” (wagon p=0.95 pod piątką p=1.0; tło i latarnie p=0.88) ---
    build("S2", [
        {"name": "S2_tram", "mode": "poly", "p": 0.95, "feather": 4.0,
         "outer": [[(374,8),(620,18),(865,42),(1065,108),(1178,188),(1178,455),(1040,510),(835,542),
                    (580,565),(374,528)]]},
        {"name": "S2_zosia", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(712,222),(902,222),(902,584),(712,584)]],
         "core": [[(785,240),(855,240),(872,330),(850,440),(835,440),(810,335),(790,330)],
                  [(778,380),(808,380),(850,540),(835,555)], [(722,308),(790,320),(788,336),(722,324)]]},
        {"name": "S2_kuba", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(895,212),(1042,212),(1042,612),(895,612)]],
         "core": [[(945,225),(1005,225),(1030,320),(1025,455),(955,455),(950,320)],
                  [(950,460),(1025,460),(1025,595),(950,595)], [(902,340),(950,345),(950,392),(902,388)]]},
        {"name": "S2_mila", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(1058,228),(1188,228),(1188,610),(1058,610)]],
         "core": [[(1085,240),(1135,240),(1158,330),(1155,430),(1085,430),(1085,330)],
                  [(1080,430),(1155,430),(1175,585),(1070,585)]]},
        {"name": "S2_antek", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(1128,292),(1328,292),(1328,624),(1128,624)]],
         "core": [[(1185,305),(1235,305),(1285,390),(1305,495),(1190,510),(1185,395)],
                  [(1195,510),(1275,510),(1290,605),(1185,605)], [(1135,392),(1200,392),(1200,452),(1135,452)]]},
        {"name": "S2_nina", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(1322,188),(1502,188),(1502,640),(1322,640)]],
         "core": [[(1360,205),(1445,205),(1465,300),(1455,490),(1360,490),(1360,300)],
                  [(1365,490),(1465,490),(1490,620),(1340,620)]]},
    ])

    # --- S3: Wnętrze przy stoliku (Kuba/Mila p=0.98, stolik+mapa p=0.99, Antek/Zosia/Nina p=1.0; szyby p=0.90) ---
    build("S3", [
        {"name": "S3_kuba", "mode": "gc", "p": 0.98,
         "outer": [[(558,158),(788,158),(788,506),(558,506)]],
         "core": [[(625,175),(740,175),(765,300),(765,495),(600,495),(600,300)]]},
        {"name": "S3_mila", "mode": "gc", "p": 0.98,
         "outer": [[(800,72),(1068,72),(1068,402),(800,402)]],
         "core": [[(870,90),(980,90),(1045,250),(1035,365),(825,375),(830,250)]]},
        {"name": "S3_table_book", "mode": "poly", "p": 0.99, "feather": 3.0,
         "outer": [[(480,494),(1128,494),(1128,662),(480,662)]]},
        {"name": "S3_antek", "mode": "gc", "p": 1.0,
         "outer": [[(745,338),(985,338),(985,518),(745,518)]],
         "core": [[(775,355),(920,355),(960,450),(955,510),(775,510),(765,450)]]},
        {"name": "S3_zosia", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(222,168),(622,168),(622,672),(222,672)]],
         "core": [[(390,185),(565,185),(580,360),(460,480),(310,480),(300,350)],
                  [(260,460),(480,460),(520,650),(250,650)], [(495,490),(580,495),(580,540),(495,540)]]},
        {"name": "S3_nina", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(1002,128),(1418,128),(1418,672),(1002,672)]],
         "core": [[(1075,150),(1295,150),(1310,340),(1355,520),(1340,660),(1080,660),(1060,420)],
                  [(1015,480),(1120,480),(1120,535),(1015,535)]]},
    ])

    # --- S4: Dekoracyjna linka (Zosia p=1.0; tułów Kuby p=1.0; prawe ramię Kuby puppet wokół barku, extra_guard=15) ---
    build("S4", [
        {"name": "S4_zosia", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(452,255),(795,255),(795,672),(452,672)]],
         "core": [[(640,270),(755,270),(775,370),(760,500),(680,560),(680,420)],
                  [(590,410),(760,410),(775,600),(740,665),(585,665),(585,580)],
                  [(462,380),(630,400),(630,435),(462,415)]]},
        {"name": "S4_kuba_body", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(905,145),(1122,145),(1128,672),(905,672)]],
         "core": [[(985,155),(1085,155),(1110,260),(1105,460),(930,460),(930,270)],
                  [(935,465),(1105,465),(1115,665),(940,665)]]},
        {"name": "S4_kuba_arm", "mode": "gc", "p": 1.0, "iters": 5, "extra_guard": 15,
         "pivot": [1108, 262], "max_tug_deg": 3.2,
         "outer": [[(1092,92),(1200,92),(1200,305),(1092,305)]],
         "core": [[(1135,100),(1185,100),(1190,170),(1170,230),(1120,275),(1105,255),(1145,200)]]},
    ])

    # --- S5: Trzy identyczne zakręty (Mila p=1.0 z dłonią na słupku; słupek p=1.0 nad dłonią; Antek+mapa p=1.0) ---
    build("S5", [
        {"name": "S5_mila", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(432,148),(832,148),(832,672),(432,672)]],
         "core": [[(640,165),(735,165),(725,300),(760,380),(730,470),(560,470),(560,300)],
                  [(530,470),(715,470),(720,665),(515,665)],
                  [(488,280),(575,310),(570,355),(488,320)], [(725,320),(818,300),(825,340),(745,395)]]},
        {"name": "S5_antek_map", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(808,232),(1162,232),(1162,672),(808,672)]],
         "core": [[(900,245),(1015,245),(1095,370),(1105,520),(1085,640),(875,640),(875,440)],
                  [(820,412),(1005,412),(1040,565),(855,555)], [(1085,315),(1145,315),(1155,520),(1090,520)]]},
        {"name": "S5_pole_fg", "mode": "poly", "p": 1.0, "feather": 2.0,
         "outer": [[(448,0),(480,0),(480,672),(448,672)]]},
    ])

    # --- S6: Kabina Wandy (pulpit p=1.0 + Wanda p=1.0 z dłonią na nastawniku; szyba i szyny p=0.90) ---
    build("S6", [
        {"name": "S6_console", "mode": "poly", "p": 1.0, "feather": 3.0,
         "outer": [[(555,528),(920,522),(1180,535),(1600,545),(1600,672),(555,672)]]},
        {"name": "S6_wanda", "mode": "gc", "p": 1.0, "iters": 6,
         "outer": [[(248,38),(882,38),(882,672),(248,672)]],
         "core": [[(280,60),(560,60),(595,180),(555,360),(420,410),(290,340)],
                  [(270,380),(480,380),(560,660),(260,660)],
                  [(470,450),(860,460),(870,520),(500,545)]]},
    ])

    # --- S7: Przejazd nad Wisłą (pomost mostu p=0.93, wagon z piątką p=1.0, panorama z PKiN i rzeka p=0.86) ---
    build("S7", [
        {"name": "S7_deck", "mode": "poly", "p": 0.93, "feather": 4.0,
         "outer": [[(0,352),(668,345),(690,672),(0,672)]]},
        {"name": "S7_tram", "mode": "poly", "p": 1.0, "feather": 4.0,
         "outer": [[(655,0),(1600,0),(1600,625),(980,565),(655,515),(645,290)]]},
    ])

    # --- S8: Przystanek widmo (wagon 1948 p=0.97; latarnia na 1. planie p=1.0; wiata-widmo i ulica p=0.88) ---
    build("S8", [
        {"name": "S8_tram", "mode": "gc", "p": 0.97, "iters": 5,
         "outer": [[(750,58),(975,58),(1045,138),(1168,145),(1168,505),(930,515),(750,472)]],
         "core": [[(770,175),(1125,165),(1145,320),(1140,480),(780,460),(770,320)],
                  [(860,80),(955,80),(990,160),(870,160)]]},
        {"name": "S8_lamp_post", "mode": "gc", "p": 1.0, "iters": 5,
         "outer": [[(428,0),(562,0),(562,92),(488,112),(488,534),(428,534)]],
         "core": [[(492,25),(548,25),(548,72),(472,90),(472,72)], [(442,90),(472,90),(472,522),(442,522)]]},
    ])

    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if only:
        print("Updated subset", sorted(only))
        return

    # --- FX masks (0..1 float16 .npy) ---
    def save_mask(name: str, arr: np.ndarray):
        np.save(LAY / f"{name}.npy", np.clip(arr.astype(np.float32), 0.0, 1.0).astype(np.float16))

    yy, xx = np.mgrid[0:672, 0:1600].astype(np.float32)

    def glass_mask(im: np.ndarray, rects, blur: float = 1.5) -> np.ndarray:
        f = im.astype(np.float32)
        teal = np.clip((f[..., 0] - f[..., 2] + 8.0) / 40.0, 0.0, 1.0)
        lum = f.mean(axis=2)
        bright = np.clip((lum - 160.0) / 70.0, 0.0, 1.0)
        zone = cv2.GaussianBlur(poly_mask(im.shape, rects).astype(np.float32) / 255.0, (0, 0), blur)
        return zone * np.maximum(teal, bright)

    def warm_bright(im: np.ndarray, rects, lo: float = 130.0, blur: float = 3.0) -> np.ndarray:
        f = im.astype(np.float32)
        warm = np.clip((f[..., 2] - f[..., 0]) / 70.0, 0.0, 1.0)
        lum = f.mean(axis=2)
        zone = cv2.GaussianBlur(poly_mask(im.shape, rects).astype(np.float32) / 255.0, (0, 0), blur)
        return zone * np.clip((lum - lo) / 95.0, 0.0, 1.0) * (0.25 + 0.75 * warm)

    im1 = imgs["S1"]
    save_mask("S1_timetable", warm_bright(im1, [[(1085,175),(1222,175),(1222,335),(1085,335)]], lo=95, blur=2.5))
    save_mask("S1_tram_win", warm_bright(im1, [[(100,140),(705,245),(705,330),(100,300)]], lo=110, blur=2.0))
    save_mask("S1_headlights", np.exp(-(((xx - 140) / 22) ** 2 + ((yy - 352) / 18) ** 2))
              + np.exp(-(((xx - 240) / 24) ** 2 + ((yy - 355) / 18) ** 2)))
    save_mask("S1_wet", warm_bright(im1, [[(0,430),(1600,430),(1600,672),(0,672)]], lo=85, blur=4.0))

    im2 = imgs["S2"]
    save_mask("S2_doors", warm_bright(im2, [[(700,135),(832,135),(832,528),(700,528)]], lo=100, blur=3.0))
    save_mask("S2_tram_win", warm_bright(im2, [[(395,150),(615,150),(615,300),(395,300)],
                                               [(855,150),(1140,175),(1140,335),(855,325)]], lo=110, blur=2.5))
    save_mask("S2_headlight", np.exp(-(((xx - 450) / 24) ** 2 + ((yy - 400) / 24) ** 2)))
    save_mask("S2_wet", warm_bright(im2, [[(0,540),(1600,540),(1600,672),(0,672)]], lo=65, blur=5.0))

    im3 = imgs["S3"]
    save_mask("S3_glass", glass_mask(im3, [
        [(0,0),(120,0),(120,480),(0,490)], [(130,0),(345,0),(345,425),(130,455)],
        [(385,20),(470,45),(470,365),(385,385)], [(762,215),(832,215),(832,348),(762,348)],
        [(1215,0),(1450,0),(1450,395),(1215,430)], [(1510,0),(1600,0),(1600,515),(1510,490)],
    ]))
    save_mask("S3_book", warm_bright(im3, [[(580,498),(1025,498),(1025,632),(580,632)]], lo=165, blur=2.5))

    im4 = imgs["S4"]
    save_mask("S4_glass", glass_mask(im4, [
        [(0,0),(340,0),(345,520),(0,540)], [(405,30),(605,45),(605,495),(405,515)],
        [(742,185),(815,195),(815,340),(742,340)], [(868,200),(968,200),(968,340),(868,340)],
        [(1200,75),(1435,80),(1435,465),(1200,450)], [(1460,65),(1600,65),(1600,545),(1460,525)],
    ]))
    save_mask("S4_lamps", np.exp(-(((xx - 985) / 55) ** 2 + ((yy - 55) / 28) ** 2))
              + 0.8 * np.exp(-(((xx - 1200) / 45) ** 2 + ((yy - 62) / 24) ** 2))
              + 0.7 * np.exp(-(((xx - 800) / 42) ** 2 + ((yy - 82) / 22) ** 2)))

    im5 = imgs["S5"]
    save_mask("S5_glass", glass_mask(im5, [
        [(0,0),(40,0),(40,480),(0,490)], [(105,0),(365,0),(365,465),(105,490)],
        [(520,195),(648,195),(648,330),(520,330)], [(745,210),(875,210),(875,330),(745,330)],
        [(1005,140),(1080,120),(1080,385),(1005,395)], [(1110,110),(1225,90),(1225,405),(1110,395)],
        [(1255,75),(1495,55),(1495,480),(1255,455)], [(1550,60),(1600,60),(1600,480),(1550,480)],
    ]))
    save_mask("S5_arcs", warm_bright(im5, [[(920,440),(995,440),(995,550),(920,550)]], lo=150, blur=2.0))
    save_mask("S5_stopwatch", np.exp(-(((xx - 808) / 16) ** 2 + ((yy - 314) / 16) ** 2)))

    im6 = imgs["S6"]
    save_mask("S6_glass", glass_mask(im6, [
        [(928,28),(1422,28),(1422,520),(928,520)], [(505,35),(900,35),(900,470),(505,470)],
    ], blur=2.5))
    save_mask("S6_rails", warm_bright(im6, [[(945,325),(1365,320),(1365,522),(945,522)]], lo=105, blur=4.0))
    save_mask("S6_lamp", np.exp(-(((xx - 818) / 95) ** 2 + ((yy - 22) / 30) ** 2)))

    im7 = imgs["S7"]
    save_mask("S7_tram_win", warm_bright(im7, [[(755,110),(1600,80),(1600,395),(755,395)]], lo=110, blur=3.0))
    save_mask("S7_river", warm_bright(im7, [[(0,470),(470,470),(470,672),(0,672)]], lo=45, blur=4.0))
    save_mask("S7_city", cv2.GaussianBlur(poly_mask(im7.shape, [[(280,285),(660,285),(660,378),(280,378)]]).astype(np.float32) / 255.0, (0, 0), 2.5)
              * np.clip((im7.astype(np.float32).mean(axis=2) - 120.0) / 100.0, 0.0, 1.0))

    im8 = imgs["S8"].astype(np.float32)
    shelter_zone = cv2.GaussianBlur(poly_mask(im8.shape, [[(242,226),(488,226),(488,502),(242,502)]]).astype(np.float32) / 255.0, (0, 0), 1.5)
    low_sat_white = np.clip((im8.min(axis=2) - 135.0) / 85.0, 0.0, 1.0)
    save_mask("S8_ghost", cv2.GaussianBlur(shelter_zone * low_sat_white, (0, 0), 1.6))
    save_mask("S8_headlight", np.exp(-(((xx - 1062) / 22) ** 2 + ((yy - 398) / 20) ** 2)))
    save_mask("S8_tram_win", warm_bright(imgs["S8"], [[(780,250),(1125,245),(1125,345),(780,345)]], lo=105, blur=2.5))
    save_mask("S8_spark", np.exp(-(((xx - 898) / 14) ** 2 + ((yy - 72) / 12) ** 2)))
    save_mask("S8_wet", warm_bright(imgs["S8"], [[(500,500),(1600,500),(1600,672),(500,672)]], lo=60, blur=5.0))

    meta["anchors"] = {
        "S1": {"timetable": [1154, 255], "key": [930, 588], "map_center": [1250, 585]},
        "S2": {"door_center": [766, 330], "headlight": [450, 400], "lamp_left": [255, 105], "lamp_right": [1410, 85]},
        "S3": {"book_center": [800, 565], "pkin_window": [1365, 220], "recorder": [1078, 368]},
        "S4": {"kuba_shoulder": [1108, 262], "kuba_fist": [1165, 115], "zosia_finger": [462, 385]},
        "S5": {"stopwatch": [808, 314], "map_arcs": [956, 495], "mila_hand_pole": [462, 280]},
        "S6": {"wanda_hand": [825, 488], "rails_vanish": [1180, 405], "windshield_center": [1175, 280]},
        "S7": {"pkin_spire": [538, 155], "tram_center": [1150, 320], "river_reflect": [230, 565]},
        "S8": {"ghost_center": [360, 365], "headlight": [1062, 398], "pantograph": [898, 72], "tram_front": [1040, 340]},
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Saved Tram layers + FX masks to", LAY)


if __name__ == "__main__":
    main()
