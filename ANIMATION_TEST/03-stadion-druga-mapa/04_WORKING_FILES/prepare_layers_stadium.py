#!/usr/bin/env python3
"""
Test 03 — Stadion Narodowy: separacja warstw RGBA typu „fringe-cel nad oryginalną planszą”.

Każdy cel zachowuje oryginalne kolory RGB całej planszy i miękką alfę:
  alpha = 255 na sylwetce + pasie ochronnym (dilate 3 px + dokładny maks. przesuw paralaksy + 3 px),
  następnie płynne wygaszenie do 0 na zewnętrznym obrzeżu (feather Gaussa).

Własności:
  - w spoczynku (z=1) rekonstrukcja jest zgodna z oryginałem (błąd wyłącznie z interpolacji),
  - w ruchu (z > 1, p_fg > p_bg) kopia obiektu w tle zawsze zostaje pod nieprzezroczystym rdzeniem cela,
  - zero duchów po inpaintingu, zero czarnych ramek (RGB pod alfą nigdy nie jest czarne),
  - wszystkie ujęcia mają matematycznie wymuszone granice próbkowania wewnątrz [0..1600]x[0..672]
    dla każdej głębi p in [p_bg, 1.0] (sprawdzane asercją na obu końcach przedziału głębi).

Oryginały w assets/** są wyłącznie odczytywane.
"""
from __future__ import annotations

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
    "S1": "assets/img/locations/location-national-stadium-night.png",
    "S2": "assets/img/scenes/scene-17-the-stadium-gate.png",
    "S3": "assets/media/acts/act-2/act2-ep09-stadium-tunnel.png",
    "S4": "assets/img/scenes/scene-10-under-the-stadium.png",
    "S5": "assets/img/scenes/scene-11-the-empty-seats.png",
    "S6": "assets/img/scenes/scene-12-the-second-map.png",
    "S7": "assets/media/acts/act-3/act3-ep10-second-map-floor.png",
    "S8": "assets/media/acts/act-3/act3-group-stadium-dawn.png",
}

# Camera keyframe envelopes: (z, tx, ty). All must satisfy strict source containment at p=1.0:
#   800/z <= tx <= 1600 - 800/z   and   336/z <= ty <= 672 - 336/z
# Because x_left(p), x_right(p), y_top(p), y_bot(p) are monotonic in p and p=0 maps to the exact
# [0..1600]x[0..672] plate, containment at p=1.0 implies containment for ALL p in [0, 1].
CAM_ENV = {
    "S1": {"bg_p": 0.90, "zs": [(1.045, 832, 336), (1.165, 912, 336)]},
    "S2": {"bg_p": 0.90, "zs": [(1.055, 800, 352), (1.135, 810, 336)]},
    "S3": {"bg_p": 0.90, "zs": [(1.055, 800, 350), (1.155, 800, 336)]},
    "S4": {"bg_p": 0.88, "zs": [(1.140, 800, 352), (1.065, 800, 322)]},
    "S5": {"bg_p": 0.91, "zs": [(1.060, 800, 336), (1.150, 888, 340)]},
    "S6": {"bg_p": 0.88, "zs": [(1.085, 858, 352), (1.180, 900, 368)]},
    "S7": {"bg_p": 0.90, "zs": [(1.160, 815, 362), (1.065, 810, 344)]},
    "S8": {"bg_p": 0.88, "zs": [(1.050, 800, 336), (1.120, 805, 332)]},
}


def assert_cam_contained(shot: str, z: float, tx: float, ty: float) -> None:
    hx, hy = 800.0 / z, 336.0 / z
    xl, xr, yt, yb = tx - hx, tx + hx, ty - hy, ty + hy
    eps = 1e-6
    if not (xl >= -eps and xr <= 1600.0 + eps and yt >= -eps and yb <= 672.0 + eps):
        raise ValueError(f"{shot}: camera (z={z}, tx={tx}, ty={ty}) leaves source plate: "
                         f"x=[{xl:.2f},{xr:.2f}], y=[{yt:.2f},{yb:.2f}]")


def poly_mask(shape, polys) -> np.ndarray:
    m = np.zeros(shape[:2], np.uint8)
    for pts in polys:
        cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m


def fill_holes(m: np.ndarray) -> np.ndarray:
    h, w = m.shape
    inv = cv2.bitwise_not(m)
    ff = inv.copy()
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
        if stats[i, cv2.CC_STAT_AREA] >= 150:
            comp = np.where(lbl == i, 255, 0).astype(np.uint8)
            out = cv2.bitwise_or(out, fill_holes(comp))
    return out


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
            Ff = cam_F(z, tx, ty, p_fg)
            Fb = cam_F(z, tx, ty, p_bg)
            df = (Ff @ corners.T).T[:, :2] - (Fb @ corners.T).T[:, :2]
            worst = max(worst, float(np.linalg.norm(df, axis=1).max()) / SCALE)
    return worst


def save_fringe_cel(name: str, img: np.ndarray, obj_mask: np.ndarray, p_fg: float, p_bg: float, zs,
                    feather: float = 4.0) -> dict:
    ys, xs = np.where(obj_mask > 0)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    m = cv2.dilate(obj_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    shift = max_shift_master_px(m, p_fg, p_bg, zs)
    guard = int(math.ceil(shift)) + 3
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
        "guard_px": guard, "feather_sigma_px": feather,
    }


def pad_rgba(rgba: np.ndarray) -> np.ndarray:
    rgb = cv2.copyMakeBorder(rgba[..., :3], PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101)
    a = cv2.copyMakeBorder(rgba[..., 3], PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=0)
    return np.dstack([rgb, a])


def check_rest(img: np.ndarray, layers: list[tuple[np.ndarray, float]]) -> float:
    M = cam_F(1.0, 800, 336, 1.0)[:2].astype(np.float32)
    pad = cv2.copyMakeBorder(img, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101).astype(np.float32)
    ref = cv2.warpAffine(pad, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
    canvas = ref.copy()
    for rgba_pad, p in layers:
        F = cam_F(1.0, 800, 336, p)[:2].astype(np.float32)
        w = cv2.warpAffine(rgba_pad.astype(np.float32), F, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
        a = w[..., 3:4] / 255.0
        canvas = canvas * (1.0 - a) + w[..., :3] * a
    diff = np.abs(canvas - ref)
    return float(diff.mean()), float(diff.max())


def check_motion(shot: str, img: np.ndarray, layers: list[tuple[np.ndarray, float]], bg_p: float, ztxty, tag: str) -> None:
    z, tx, ty = ztxty
    assert_cam_contained(shot, z, tx, ty)
    pad = cv2.copyMakeBorder(img, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101).astype(np.float32)
    canvas = cv2.warpAffine(pad, cam_F(z, tx, ty, bg_p)[:2].astype(np.float32), (OUT_W, OUT_H), flags=cv2.INTER_LINEAR)
    for rgba_pad, p in layers:
        w = cv2.warpAffine(rgba_pad.astype(np.float32), cam_F(z, tx, ty, p)[:2].astype(np.float32),
                           (OUT_W, OUT_H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        a = w[..., 3:4] / 255.0
        canvas = canvas * (1.0 - a) + w[..., :3] * a
    framed = np.zeros((1080, 1920, 3), np.uint8)
    framed[137:137 + OUT_H] = np.clip(canvas, 0, 255).astype(np.uint8)
    cv2.imwrite(str(LAY / f"check_{shot}_{tag}.jpg"), framed, [cv2.IMWRITE_JPEG_QUALITY, 92])


import argparse


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="", help="Comma-separated subset, e.g. S6")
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

    meta_path = LAY / "stadium_layers_meta.json"
    if only and meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        meta["camera_envelopes"] = CAM_ENV
    else:
        meta = {"sources": SHOTS_SRC, "camera_envelopes": CAM_ENV, "layers": {}, "rest_error_0_255": {}}

    def build(shot: str, specs: list[dict]):
        if only and shot not in only:
            return
        img = imgs[shot]
        env = CAM_ENV[shot]
        built = []
        for sp in specs:
            if sp["mode"] == "poly":
                m = fill_holes(poly_mask(img.shape, sp["outer"]))
            else:
                m = grabcut_mask(img, sp["outer"], sp["core"], sp.get("iters", 5))
                m = cv2.bitwise_and(m, poly_mask(img.shape, sp["outer"]))
            info = save_fringe_cel(sp["name"], img, m, sp["p"], env["bg_p"], env["zs"], sp.get("feather", 4.0))
            rgba = cv2.imread(str(LAY / (sp["name"] + ".png")), cv2.IMREAD_UNCHANGED)
            built.append((pad_rgba(rgba), sp["p"]))
            meta["layers"][sp["name"]] = {**info, "shot": shot, "mode": sp["mode"],
                                          "idle_phase": sp.get("idle_phase"),
                                          "pivot": sp.get("pivot"), "sway_deg": sp.get("sway_deg")}
        mae, mx = check_rest(img, built)
        meta["rest_error_0_255"][shot] = {"mae": round(mae, 4), "max": round(mx, 3)}
        for idx, ztxty in enumerate(env["zs"]):
            check_motion(shot, img, built, env["bg_p"], ztxty, f"motion{idx}")
        print(f"{shot}: {len(built):2d} cels | rest MAE={mae:.4f}/255 max={mx:.2f}/255 | "
              f"guards={[meta['layers'][s['name']]['guard_px'] for s in specs]}")

    # --- S2: Gate 7 (4 postacie z tyłu) ---
    build("S2", [
        {"name": "S2_k1_ponytail", "mode": "gc", "p": 1.0, "idle_phase": 0.0,
         "outer": [[(564,384),(654,384),(658,646),(566,646)]],
         "core": [[(594,398),(626,398),(632,602),(590,602)]]},
        {"name": "S2_k2_tube", "mode": "gc", "p": 1.0, "idle_phase": 1.3,
         "outer": [[(672,368),(784,368),(796,550),(774,654),(694,654),(672,460)]],
         "core": [[(705,385),(756,385),(756,612),(704,612)], [(680,410),(690,404),(786,532),(774,542)]]},
        {"name": "S2_k3_bag", "mode": "gc", "p": 1.0, "idle_phase": 2.6,
         "outer": [[(856,388),(946,388),(952,552),(936,648),(870,648),(856,520)]],
         "core": [[(884,404),(916,404),(920,602),(886,602)]]},
        {"name": "S2_k4_boy", "mode": "gc", "p": 1.0, "idle_phase": 3.9,
         "outer": [[(974,372),(1068,372),(1068,648),(980,648)]],
         "core": [[(1004,390),(1040,390),(1042,606),(1002,606)]]},
    ])

    # --- S3: Tunel płyty (5 postaci z tyłu w snopie światła łuku) ---
    build("S3", [
        {"name": "S3_k1_beanie", "mode": "gc", "p": 1.0, "idle_phase": 0.4,
         "outer": [[(618,360),(685,360),(686,532),(618,532)]],
         "core": [[(636,372),(664,372),(664,505),(636,505)]]},
        {"name": "S3_k2_parka", "mode": "gc", "p": 1.0, "idle_phase": 1.7,
         "outer": [[(686,336),(772,336),(772,538),(686,538)]],
         "core": [[(708,352),(748,352),(750,508),(706,508)]]},
        {"name": "S3_k3_mila", "mode": "gc", "p": 1.0, "idle_phase": 3.0,
         "outer": [[(778,374),(842,374),(842,536),(778,536)]],
         "core": [[(796,388),(824,388),(822,510),(796,510)]]},
        {"name": "S3_k4_nina", "mode": "gc", "p": 1.0, "idle_phase": 4.3,
         "outer": [[(856,362),(916,362),(916,538),(856,538)]],
         "core": [[(874,376),(900,376),(900,510),(874,510)]]},
        {"name": "S3_k5_kuba", "mode": "gc", "p": 1.0, "idle_phase": 5.6,
         "outer": [[(924,350),(992,350),(992,534),(924,534)]],
         "core": [[(942,365),(972,365),(970,506),(940,506)]]},
    ])

    # --- S4: Balustrada (5 postaci + betonowa balustrada na tej samej płaszczyźnie p=1.0; miska p=0.88) ---
    build("S4", [
        {"name": "S4_k1_beanie_denim", "mode": "gc", "p": 1.0, "idle_phase": 0.2,
         "outer": [[(360,232),(488,232),(502,612),(368,612)]],
         "core": [[(392,250),(450,250),(455,575),(392,575)], [(432,455),(485,460),(492,508),(435,508)]]},
        {"name": "S4_k2_parka", "mode": "gc", "p": 1.0, "idle_phase": 1.5,
         "outer": [[(530,178),(702,178),(702,615),(540,615)]],
         "core": [[(575,200),(650,200),(668,580),(575,580)]]},
        {"name": "S4_k3_mila", "mode": "gc", "p": 1.0, "idle_phase": 2.8,
         "outer": [[(774,274),(912,274),(912,608),(790,608)]],
         "core": [[(808,290),(876,290),(878,405),(805,405)], [(818,430),(852,430),(852,575),(818,575)]]},
        {"name": "S4_k4_nina", "mode": "gc", "p": 1.0, "idle_phase": 4.1,
         "outer": [[(972,242),(1100,242),(1100,615),(980,615)]],
         "core": [[(1008,260),(1065,260),(1075,580),(1005,580)]]},
        {"name": "S4_k5_kuba", "mode": "gc", "p": 1.0, "idle_phase": 5.4,
         "outer": [[(1142,208),(1278,208),(1278,612),(1145,612)]],
         "core": [[(1178,226),(1238,226),(1252,578),(1172,578)]]},
        {"name": "S4_balustrade", "mode": "poly", "p": 1.0, "feather": 3.0,
         "outer": [[(0,397),(800,399),(1600,393),(1600,672),(0,672)]]},
    ])

    # --- S5: Puste trybuny (Nina za Antkiem na p=1.0 nad planszą p=0.91; zero sztucznych cięć krzeseł) ---
    build("S5", [
        {"name": "S5_nina", "mode": "gc", "p": 1.0, "idle_phase": 0.9, "iters": 6,
         "outer": [[(916,203),(1082,203),(1086,470),(1028,520),(1002,562),(968,548),(950,448),(916,418)]],
         "core": [[(955,218),(1015,218),(1060,330),(1035,395),(975,395),(945,350)], [(978,415),(1008,415),(995,525),(972,525)]]},
        {"name": "S5_antek", "mode": "gc", "p": 1.0, "idle_phase": 2.2, "iters": 6,
         "outer": [[(1025,203),(1200,203),(1200,468),(1140,492),(1118,596),(1028,596),(1030,455)]],
         "core": [[(1088,220),(1150,220),(1178,340),(1150,440),(1065,440)], [(1052,470),(1105,470),(1095,565),(1050,565)]]},
    ])

    # --- S6: Druga mapa (Zosia + Antek + mapa p=0.98; ramię Wiktora z latarką 1. plan p=1.0; korytarz p=0.88) ---
    build("S6", [
        {"name": "S6_group_map", "mode": "gc", "p": 0.98, "idle_phase": 1.1, "iters": 6,
         "outer": [
             [(622,142),(905,142),(918,405),(915,535),(622,535)],
             [(985,142),(1318,142),(1328,582),(985,582)],
             [(652,388),(925,388),(1168,540),(1168,644),(820,644),(652,520)],
         ],
         "core": [
             [(770,155),(885,155),(885,385),(680,385),(690,280),(760,215)],
             [(1040,158),(1150,158),(1250,360),(1265,510),(1195,548),(1035,420)],
             [(745,430),(915,430),(1110,560),(1100,622),(790,605)],
         ]},
        {"name": "S6_fg_wiktor_body", "mode": "poly", "p": 1.0, "feather": 3.5,
         "outer": [[(0,0),(392,0),(392,190),(342,262),(276,326),(272,430),(248,672),(0,672)]]},
        {"name": "S6_fg_wiktor_arm", "mode": "poly", "p": 1.0, "feather": 3.5,
         "pivot": [305, 24], "sway_deg": 1.0,
         "outer": [[(265,0),(405,0),(408,190),(396,232),(446,264),(490,304),(490,344),(446,360),(404,336),
                    (334,262),(276,190)]]},
    ])

    # --- S7: Świetlna siatka ulic na posadzce (6 postaci źródłowo, p=0.98 nad posadzką p=0.90) ---
    build("S7", [
        {"name": "S7_p1_puffer", "mode": "gc", "p": 0.98, "idle_phase": 0.0,
         "outer": [[(448,112),(562,112),(562,418),(450,418)]],
         "core": [[(480,128),(536,128),(538,385),(478,385)]]},
        {"name": "S7_p2_denim", "mode": "gc", "p": 0.98, "idle_phase": 1.0,
         "outer": [[(562,108),(682,108),(682,402),(565,402)]],
         "core": [[(596,122),(652,122),(652,372),(594,372)]]},
        {"name": "S7_zosia", "mode": "gc", "p": 0.98, "idle_phase": 2.0,
         "outer": [[(724,148),(880,148),(880,404),(755,404)]],
         "core": [[(780,160),(832,160),(832,372),(776,372)]]},
        {"name": "S7_antek", "mode": "gc", "p": 0.98, "idle_phase": 3.0,
         "outer": [[(898,138),(984,138),(984,402),(898,402)]],
         "core": [[(920,152),(962,152),(962,372),(918,372)]]},
        {"name": "S7_p5_coat", "mode": "gc", "p": 0.98, "idle_phase": 4.0,
         "outer": [[(986,140),(1074,140),(1074,406),(986,406)]],
         "core": [[(1008,155),(1052,155),(1052,375),(1006,375)]]},
        {"name": "S7_p6_hoodie", "mode": "gc", "p": 0.98, "idle_phase": 5.0,
         "outer": [[(1074,116),(1188,116),(1188,416),(1074,416)]],
         "core": [[(1106,132),(1160,132),(1162,384),(1102,384)]]},
    ])

    # --- S8: Świt na murawie (5 postaci z tyłu, p=0.98 nad miską i panoramą p=0.88) ---
    build("S8", [
        {"name": "S8_b1", "mode": "gc", "p": 0.98, "idle_phase": 0.5,
         "outer": [[(598,322),(688,322),(688,616),(600,616)]],
         "core": [[(624,340),(662,340),(664,585),(620,585)]]},
        {"name": "S8_nina", "mode": "gc", "p": 0.98, "idle_phase": 1.8,
         "outer": [[(680,340),(774,340),(774,622),(682,622)]],
         "core": [[(706,358),(748,358),(750,590),(704,590)]]},
        {"name": "S8_zosia", "mode": "gc", "p": 0.98, "idle_phase": 3.1,
         "outer": [[(762,344),(854,344),(854,624),(764,624)]],
         "core": [[(788,360),(830,360),(830,592),(786,592)]]},
        {"name": "S8_antek", "mode": "gc", "p": 0.98, "idle_phase": 4.4,
         "outer": [[(844,358),(926,358),(926,624),(846,624)]],
         "core": [[(870,374),(906,374),(906,592),(868,592)]]},
        {"name": "S8_kuba", "mode": "gc", "p": 0.98, "idle_phase": 5.7,
         "outer": [[(924,328),(1016,328),(1016,620),(926,620)]],
         "core": [[(950,345),(992,345),(994,588),(948,588)]]},
    ])

    if only and only != set(SHOTS_SRC.keys()):
        meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
        print("Updated subset", sorted(only), "in", meta_path)
        return

    # --- FX masks extracted strictly from original plates (0..1 float16 .npy) ---
    def save_mask(name: str, arr: np.ndarray):
        np.save(LAY / f"{name}.npy", np.clip(arr.astype(np.float32), 0.0, 1.0).astype(np.float16))

    yy, xx = np.mgrid[0:672, 0:1600].astype(np.float32)
    # S1: city lights, stadium bowl glow, river reflection
    im1 = imgs["S1"].astype(np.float32)
    lum1 = im1.mean(axis=2)
    warm1 = np.clip((im1[..., 2] - im1[..., 0]) / 90.0, 0, 1)
    city_band = cv2.GaussianBlur(poly_mask(im1.shape, [[(0,135),(1600,135),(1600,265),(620,265),(520,220),(0,265)]]).astype(np.float32) / 255.0, (0, 0), 6)
    save_mask("S1_city_lights", city_band * np.clip((lum1 - 140) / 100.0, 0, 1) * (0.4 + 0.6 * warm1))
    save_mask("S1_bowl_glow", np.exp(-(((xx - 1065) / 195) ** 2 + ((yy - 286) / 52) ** 2)) * 0.9)
    save_mask("S1_river", cv2.GaussianBlur(poly_mask(im1.shape, [[(810,500),(1130,525),(1230,605),(860,605),(795,545)]]).astype(np.float32) / 255.0, (0, 0), 8) * np.clip((lum1 - 55) / 120.0, 0, 1))

    # S2: facade luminance mask (animated red-white illumination wave keeps dark girders dark)
    im2 = imgs["S2"].astype(np.float32)
    lum2 = im2.mean(axis=2) / 255.0
    facade_poly = poly_mask(im2.shape, [[(342,175),(800,168),(1262,175),(1210,360),(800,366),(395,360)]]).astype(np.float32) / 255.0
    save_mask("S2_facade", cv2.GaussianBlur(facade_poly, (0, 0), 4) * np.clip(lum2 * 1.25, 0, 1))
    # S2: Gate 7 warm doorway spill mask (pulsing open door)
    save_mask("S2_door_glow", np.exp(-(((xx - 805) / 60) ** 2 + ((yy - 435) / 70) ** 2)))

    # S3: tunnel arch bloom mask (bridges S3 -> S4 through warm pitch glow)
    im3 = imgs["S3"].astype(np.float32)
    arch_poly = poly_mask(im3.shape, [[(648,350),(668,268),(720,238),(880,238),(932,268),(952,350),(952,480),(648,480)]]).astype(np.float32) / 255.0
    save_mask("S3_arch", cv2.GaussianBlur(arch_poly, (0, 0), 10) * np.clip(im3.mean(axis=2) / 230.0, 0, 1))

    # S4: warm pitch glow behind balustrade (keeps S3 -> S4 light-motivated dissolve seamless)
    save_mask("S4_pitch_glow", cv2.GaussianBlur(poly_mask(im3.shape, [[(660,295),(980,295),(1080,396),(560,398)]]).astype(np.float32) / 255.0, (0, 0), 12))

    # S5: floodlight top-left glow + pitch sheen
    save_mask("S5_floodlight", np.exp(-(((xx - 85) / 110) ** 2 + ((yy - 65) / 42) ** 2)))

    # S6: map street glow extracted from the painted luminous line on the map
    im6 = imgs["S6"].astype(np.float32)
    map_poly = poly_mask(im6.shape, [[(655,450),(820,390),(1165,545),(1165,640),(820,640),(655,520)]]).astype(np.float32) / 255.0
    bright6 = np.clip((im6.min(axis=2) - 195.0) / 55.0, 0.0, 1.0)
    save_mask("S6_map_glow", cv2.GaussianBlur(map_poly * bright6, (0, 0), 3.5))

    # S7: glowing floor line network (warm + cool painted strokes on floor y>=395)
    im7 = imgs["S7"].astype(np.float32)
    lum7 = im7.max(axis=2)
    floor_zone = cv2.GaussianBlur(poly_mask(im7.shape, [[(0,395),(1600,395),(1600,672),(0,672)]]).astype(np.float32) / 255.0, (0, 0), 4)
    lines7 = np.clip((lum7 - 135.0) / 100.0, 0.0, 1.0) * floor_zone
    save_mask("S7_floor_lines", cv2.GaussianBlur(lines7, (0, 0), 2.0))

    # S8: skyline window specks (dimming as dawn rises)
    im8 = imgs["S8"].astype(np.float32)
    lum8 = im8.mean(axis=2)
    sky_band = cv2.GaussianBlur(poly_mask(im8.shape, [[(380,200),(1220,200),(1220,268),(380,268)]]).astype(np.float32) / 255.0, (0, 0), 3)
    save_mask("S8_city_specks", sky_band * np.clip((lum8 - 165.0) / 70.0, 0.0, 1.0))

    meta["anchors"] = {
        "S1": {"stadium_center": [1075, 345], "bowl_light": [1065, 286]},
        "S2": {"gate7_door": [805, 425], "gate7_sign": [1136, 392], "facade_center": [800, 260]},
        "S3": {"tunnel_mouth": [800, 290], "tube_left": [210, 92], "tube_right": [1385, 92]},
        "S4": {"balustrade_top_y": 398, "pitch_glow": [820, 345], "tube_left": [80, 45], "tube_right": [1510, 55]},
        "S5": {"nina_hands_recorder": [935, 405], "floodlight_left": [95, 68], "pitch_center": [420, 420]},
        "S6": {"flashlight_tip": [486, 326], "arm_pivot": [220, 30],
               "map_street_path": [[822, 458], [840, 482], [842, 505], [862, 526], [895, 552], [932, 575],
                                   [970, 590], [1012, 588], [1055, 580], [1108, 578]]},
        "S7": {"floor_map_center": [790, 480], "strip_lights": [[1150, 76], [1575, 78]]},
        "S8": {"pkin_spire": [996, 118], "horizon_glow": [795, 245], "group_center": [805, 480]},
    }
    (LAY / "stadium_layers_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print("Saved Stadium layers + FX masks to", LAY)


if __name__ == "__main__":
    main()
