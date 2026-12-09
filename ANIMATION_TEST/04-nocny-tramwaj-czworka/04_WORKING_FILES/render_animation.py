#!/usr/bin/env python3
"""WARSAW FIVE — „Nocny tramwaj” / „Czwórka” (odc. 1, sc. 01) — renderer testu animacji 04.

Renderuje ciągłe 28,000 s (672 klatki @ 24 fps) wyłącznie z 8 istniejących masterów 1600×672.
Bez generowania obrazu/wideo AI i bez modyfikacji oryginałów:
  - kamera multiplane 2.5D (najazd na wiatę Miodowej, dolly do drzwi „czwórki”, najazdy wewnątrz wagonu,
    najazd nad ramię Wandy ku złotym szynom, cofnięcie nad Wisłą i odsłonięcie przystanku-widma),
  - 27 celów „fringe-cel nad oryginalną planszą” (spoczynek MAE = 0/255; kontakty dłoni zablokowane),
  - puppet prawego ramienia Kuby (2 szarpnięcia linką o -3,2° wokół barku 10,15 s i 10,95 s),
  - smugi latarni R->L w szybach (maska turkusowego szkła bez drewnianych śródszybi) + wycieracze świetlne,
  - trzy identyczne zakręty (ten sam profil przechyłu + 3 pulsacje złotych łuków mapy Antka + stoper Mili),
  - deszcz projektowany w głębi, kręgi na bruku, odbicia w Wiśle, złote szyny we mgle,
  - snop reflektora zespolony z wagonem, rozbłysk wiaty-widma przy minięciu bez hamowania, iskry pantografu,
  - 1 twarde cięcie na dzwonku odjazdu (f86 = 3,583 s) + 6 rozpuszczeń motywowanych światłem (16 kl.),
  - 1920×806 w 1920×1080 (letterbox 137 px), H.264 High yuv420p BT.709 (VUI + colr) CRF 17 + AAC 256k.

Użycie:
  .venv/bin/python render_animation.py --previews   # 16 klatek QA + siatka kontaktowa przed pełnym renderem
  .venv/bin/python render_animation.py --render     # pełny render 672 klatek + VUI BT.709 + mux AAC + ref PNG
"""
from __future__ import annotations

import argparse
import json
import math
import pathlib
import subprocess
import time

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[3]
TEST_DIR = ROOT / "ANIMATION_TEST/04-nocny-tramwaj-czworka"
WORK = TEST_DIR / "04_WORKING_FILES"
LAY = WORK / "layers"
RENDER_DIR = TEST_DIR / "05_RENDER"
PREVIEW_DIR = WORK / "previews"
REF_PNG_DIR = PREVIEW_DIR / "ref_png"
STORY_FRAMES_DIR = TEST_DIR / "03_STORYBOARD/frames"

OUT_W, OUT_H = 1920, 806
FULL_W, FULL_H = 1920, 1080
BAR_TOP = (FULL_H - OUT_H) // 2  # 137
SRC_W, SRC_H = 1600, 672
PAD = 72
PX, PY = 800 + PAD, 336 + PAD
SCALE = OUT_W / SRC_W  # 1.2
FPS = 24
TOTAL_FRAMES = 672

WARM_BGR = np.array([0.28, 0.64, 1.00], np.float32)
GOLD_BGR = np.array([0.22, 0.74, 1.00], np.float32)
COOL_BGR = np.array([0.94, 0.88, 0.74], np.float32)
TEAL_BGR = np.array([0.85, 0.72, 0.35], np.float32)
WHITE_WARM_BGR = np.array([0.82, 0.92, 1.00], np.float32)
RED_GLOW_BGR = np.array([0.25, 0.32, 1.00], np.float32)
SPARK_BGR = np.array([1.00, 0.92, 0.82], np.float32)


def smoothstep(e0: float, e1: float, x: float) -> float:
    if e1 == e0:
        return 1.0 if x >= e1 else 0.0
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


# ---------------------------------------------------------------------------
# Cropped uint8 Cel + multiplane camera (forward src -> dst convention)
# ---------------------------------------------------------------------------
class Cel:
    """Tight-cropped uint8 layer with origin stored in PADDED master coordinates."""

    def __init__(self, arr: np.ndarray, name: str = "", kind: str = "rgba",
                 pivot: tuple[float, float] | None = None):
        self.name = name
        self.kind = kind
        self.pivot = pivot
        if kind == "mask":
            a = arr.astype(np.float32)
            if a.max() > 1.5:
                a = a / 255.0
            self.data = np.clip(a, 0.0, 1.0)
            self.ox, self.oy = PAD, PAD
            self.has_alpha = False
        elif kind == "bgr":
            self.data = arr.astype(np.uint8)
            self.ox, self.oy = PAD, PAD
            self.has_alpha = False
        else:
            assert arr.ndim == 3 and arr.shape[2] == 4
            alpha = arr[..., 3]
            ys, xs = np.where(alpha > 0)
            x0 = max(0, int(xs.min()) - 2)
            y0 = max(0, int(ys.min()) - 2)
            x1 = min(arr.shape[1], int(xs.max()) + 3)
            y1 = min(arr.shape[0], int(ys.max()) + 3)
            self.data = arr[y0:y1, x0:x1].astype(np.uint8)
            self.ox, self.oy = x0 + PAD, y0 + PAD
            self.has_alpha = True
        self.h, self.w = self.data.shape[:2]


def load_bgr(rel_path: str, name: str) -> Cel:
    im = cv2.imread(str(ROOT / rel_path), cv2.IMREAD_COLOR)
    if im is None:
        raise FileNotFoundError(rel_path)
    assert im.shape[:2] == (SRC_H, SRC_W), f"{rel_path}: {im.shape}"
    return Cel(im, name, kind="bgr")


def load_rgba(file_name: str, info: dict) -> Cel:
    im = cv2.imread(str(LAY / file_name), cv2.IMREAD_UNCHANGED)
    if im is None:
        raise FileNotFoundError(file_name)
    piv = tuple(info["pivot"]) if info.get("pivot") else None
    return Cel(im, file_name, kind="rgba", pivot=piv)


def load_mask(file_name: str) -> Cel:
    p = LAY / file_name
    if p.suffix == ".npy":
        return Cel(np.load(str(p)), file_name, kind="mask")
    return Cel(cv2.imread(str(p), cv2.IMREAD_GRAYSCALE), file_name, kind="mask")


def cam_forward(z: float, tx: float, ty: float, p: float = 1.0,
                extra_dx: float = 0.0, extra_dy: float = 0.0,
                rot: tuple[float, float, float] | None = None) -> np.ndarray:
    """3x3 FORWARD affine (padded source px -> 1920x806 screen px) for depth plane p."""
    z_eff = 1.0 + (z - 1.0) * p
    a = SCALE * z_eff
    ox = OUT_W / 2.0 - a * PX - SCALE * ((tx + PAD) - PX) * z * p + SCALE * extra_dx
    oy = OUT_H / 2.0 - a * PY - SCALE * ((ty + PAD) - PY) * z * p + SCALE * extra_dy
    F = np.array([[a, 0.0, ox], [0.0, a, oy], [0.0, 0.0, 1.0]], dtype=np.float64)
    if rot is not None:
        rx, ry, ang = rot
        R = np.eye(3, dtype=np.float64)
        R[:2, :] = cv2.getRotationMatrix2D((rx + PAD, ry + PAD), ang, 1.0)
        F = F @ R
    return F


def local_F(cel: Cel, F: np.ndarray) -> np.ndarray:
    Fc = F[:2].astype(np.float32).copy()
    Fc[0, 2] = F[0, 0] * cel.ox + F[0, 1] * cel.oy + F[0, 2]
    Fc[1, 2] = F[1, 0] * cel.ox + F[1, 1] * cel.oy + F[1, 2]
    return Fc


def project(F: np.ndarray, x: float, y: float) -> tuple[float, float]:
    u = F[0, 0] * (x + PAD) + F[0, 1] * (y + PAD) + F[0, 2]
    v = F[1, 0] * (x + PAD) + F[1, 1] * (y + PAD) + F[1, 2]
    return float(u), float(v)


def roi_box(cel: Cel, Fc: np.ndarray, margin: int = 2) -> tuple[int, int, int, int] | None:
    corners = np.array([[0, 0, 1], [cel.w, 0, 1], [0, cel.h, 1], [cel.w, cel.h, 1]], np.float64)
    pts = (Fc @ corners.T).T[:, :2]
    dx0 = max(0, int(math.floor(pts[:, 0].min())) - margin)
    dy0 = max(0, int(math.floor(pts[:, 1].min())) - margin)
    dx1 = min(OUT_W, int(math.ceil(pts[:, 0].max())) + margin)
    dy1 = min(OUT_H, int(math.ceil(pts[:, 1].max())) + margin)
    if dx1 <= dx0 or dy1 <= dy0:
        return None
    return dx0, dy0, dx1, dy1


def warp_mask(cel: Cel, F: np.ndarray) -> np.ndarray:
    Fc = local_F(cel, F)
    box = roi_box(cel, Fc, margin=1)
    if box is None:
        return np.zeros((OUT_H, OUT_W), np.float32)
    dx0, dy0, dx1, dy1 = box
    M = Fc.copy()
    M[0, 2] -= dx0
    M[1, 2] -= dy1 * 0 + dy0
    sub = cv2.warpAffine(cel.data, M, (dx1 - dx0, dy1 - dy0), flags=cv2.INTER_LINEAR,
                         borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    out = np.zeros((OUT_H, OUT_W), np.float32)
    out[dy0:dy1, dx0:dx1] = sub
    return out


def put_plate(canvas: np.ndarray, cel: Cel, F: np.ndarray) -> None:
    M = local_F(cel, F)
    w = cv2.warpAffine(cel.data, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    canvas[:] = w.astype(np.float32)


def over_cel(canvas: np.ndarray, cel: Cel, F: np.ndarray, opacity: float = 1.0) -> None:
    if opacity <= 0.0005:
        return
    Fc = local_F(cel, F)
    box = roi_box(cel, Fc, margin=2)
    if box is None:
        return
    dx0, dy0, dx1, dy1 = box
    M = Fc.copy()
    M[0, 2] -= dx0
    M[1, 2] -= dy0
    w = cv2.warpAffine(cel.data, M, (dx1 - dx0, dy1 - dy0), flags=cv2.INTER_LINEAR,
                       borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    a = (w[..., 3:4].astype(np.float32) / 255.0) * opacity
    roi = canvas[dy0:dy1, dx0:dx1]
    roi[:] = roi * (1.0 - a) + w[..., :3].astype(np.float32) * a


def screen_light(canvas: np.ndarray, mask: np.ndarray, color: np.ndarray, strength: float) -> None:
    if strength <= 0.0005:
        return
    eff = np.clip(mask * strength, 0.0, 0.92)[..., None] * color[None, None, :]
    canvas[:] = 255.0 - (255.0 - canvas) * (1.0 - eff)


def assert_cam_contained(shot: str, z: float, tx: float, ty: float) -> None:
    hx, hy = 800.0 / z, 336.0 / z
    if not (tx - hx >= -1e-6 and tx + hx <= 1600.0 + 1e-6 and ty - hy >= -1e-6 and ty + hy <= 672.0 + 1e-6):
        raise ValueError(f"{shot} camera leaves source: z={z:.4f} tx={tx:.2f} ty={ty:.2f}")


# ---------------------------------------------------------------------------
# Deterministic 2D FX systems
# ---------------------------------------------------------------------------
class RainSystem:
    """Ukośne smugi deszczu w przestrzeni mastera z głębią p in [0.90, 1.00]."""

    def __init__(self, count: int, seed: int, box=(0.0, -40.0, 1600.0, 720.0), speed=(620.0, 980.0)):
        rng = np.random.default_rng(seed)
        self.box = box
        self.n = count
        self.x = rng.uniform(box[0], box[2], count)
        self.y = rng.uniform(box[1], box[3], count)
        self.v = rng.uniform(speed[0], speed[1], count)
        self.p = rng.uniform(0.90, 1.00, count)
        self.a = rng.uniform(0.05, 0.15, count)
        self.slant = rng.uniform(0.18, 0.30, count)
        self.length = rng.uniform(10.0, 20.0, count)

    def render_into(self, buf: np.ndarray, t: float, z: float, tx: float, ty: float,
                    sway_dx: float, sway_dy: float, gain: float = 1.0) -> None:
        x0, y0, x1, y1 = self.box
        H = y1 - y0
        for i in range(self.n):
            p = float(self.p[i])
            yy = y0 + ((self.y[i] - y0 + self.v[i] * p * t) % H)
            xx = x0 + ((self.x[i] - x0 - self.v[i] * float(self.slant[i]) * p * t) % (x1 - x0))
            F = cam_forward(z, tx, ty, p, extra_dx=sway_dx, extra_dy=sway_dy)
            lx = float(self.length[i])
            u0, v0 = project(F, xx, yy)
            u1, v1 = project(F, xx - lx * float(self.slant[i]), yy + lx)
            iu0, iv0, iu1, iv1 = int(round(u0)), int(round(v0)), int(round(u1)), int(round(v1))
            if max(iu0, iu1) < 0 or min(iu0, iu1) >= OUT_W or max(iv0, iv1) < 0 or min(iv0, iv1) >= OUT_H:
                continue
            cv2.line(buf, (iu0, iv0), (iu1, iv1), float(self.a[i]) * gain, 1, cv2.LINE_AA)


class RippleSystem:
    def __init__(self, sites: list[tuple[float, float]], seed: int = 5):
        rng = np.random.default_rng(seed)
        self.items = [(float(x), float(y), float(rng.uniform(0.7, 1.3)), float(rng.uniform(0, 1.0)), float(rng.uniform(7, 15)))
                      for (x, y) in sites]

    def apply(self, canvas: np.ndarray, t: float, F: np.ndarray, gain: float = 1.0) -> None:
        if gain <= 0.001:
            return
        buf = np.zeros((OUT_H, OUT_W), np.float32)
        sc = math.sqrt(abs(F[0, 0] * F[1, 1]))
        for (x, y, period, ph, rmax) in self.items:
            u = (t / period + ph) % 1.0
            px, py = project(F, x, y)
            r = (2.0 + u * rmax) * sc
            if px < -40 or px > OUT_W + 40 or py < 0 or py > OUT_H:
                continue
            alpha = (1.0 - u) ** 1.8 * 0.13 * gain
            cv2.ellipse(buf, (int(px), int(py)), (max(1, int(r)), max(1, int(r * 0.26))),
                        0, 0, 360, float(alpha), 1, cv2.LINE_AA)
        screen_light(canvas, buf, COOL_BGR, 1.0)


class MoteSystem:
    """Powolne drobiny mgły / pary (Wisła i wokół latarni)."""

    def __init__(self, count: int, box: tuple[float, float, float, float], seed: int,
                 drift: float = 12.0, size_range=(2.0, 5.0), base_alpha=(0.02, 0.08)):
        rng = np.random.default_rng(seed)
        self.box = box
        self.n = count
        self.x = rng.uniform(box[0], box[2], count)
        self.y = rng.uniform(box[1], box[3], count)
        self.p = rng.uniform(0.88, 1.0, count)
        self.size = rng.uniform(size_range[0], size_range[1], count)
        self.alpha = rng.uniform(base_alpha[0], base_alpha[1], count)
        self.phase = rng.uniform(0, 2 * np.pi, count)
        self.drift = drift
        self.sprites = {}
        for r in (2.0, 3.5, 5.0):
            R = int(math.ceil(r * 3))
            yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
            self.sprites[r] = np.exp(-(xx * xx + yy * yy) / (2.0 * (r * 0.85) ** 2)).astype(np.float32)

    def render_into(self, buf: np.ndarray, t: float, F_bg: np.ndarray, gain: float = 1.0) -> None:
        x0, y0, x1, y1 = self.box
        W = x1 - x0
        for i in range(self.n):
            xx = x0 + ((self.x[i] - x0 + self.drift * t + 8.0 * math.sin(0.4 * t + float(self.phase[i]))) % W)
            yy = self.y[i] + 4.0 * math.sin(0.3 * t + float(self.phase[i]))
            u, v = project(F_bg, xx, yy)
            key = min(self.sprites.keys(), key=lambda k: abs(k - float(self.size[i])))
            spr = self.sprites[key]
            R = spr.shape[0] // 2
            iu, iv = int(round(u)), int(round(v))
            if iu < R or iu >= OUT_W - R or iv < R or iv >= OUT_H:
                continue
            tw = 0.6 + 0.4 * math.sin(0.9 * t + float(self.phase[i]))
            sub = buf[iv - R:iv + R + 1, iu - R:iu + R + 1]
            np.maximum(sub, spr * (float(self.alpha[i]) * tw * gain), out=sub)


def radial_mask_cel(cx: float, cy: float, rx: float, ry: float, power: float = 1.6) -> Cel:
    yy, xx = np.mgrid[0:SRC_H, 0:SRC_W].astype(np.float32)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    return Cel(np.clip(1.0 - d, 0.0, 1.0) ** power, f"rad_{cx}_{cy}", kind="mask")


def cone_mask_cel(tip: tuple[float, float], target: tuple[float, float], spread: float, length: float) -> Cel:
    yy, xx = np.mgrid[0:SRC_H, 0:SRC_W].astype(np.float32)
    vx, vy = target[0] - tip[0], target[1] - tip[1]
    vn = math.hypot(vx, vy) + 1e-6
    vx, vy = vx / vn, vy / vn
    dx, dy = xx - tip[0], yy - tip[1]
    along = dx * vx + dy * vy
    perp = np.abs(-dx * vy + dy * vx)
    width = 3.0 + np.maximum(along, 0.0) * spread
    lateral = np.clip(1.0 - perp / width, 0.0, 1.0) ** 1.5
    axial = np.clip(along / 5.0, 0.0, 1.0) * np.clip(1.0 - along / length, 0.0, 1.0) ** 1.25
    return Cel(cv2.GaussianBlur(lateral * axial, (0, 0), 3.0), "headlight_cone", kind="mask")


def make_end_card() -> np.ndarray:
    im = Image.new("RGBA", (FULL_W, FULL_H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 64)
    f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)

    def draw_tracked(text, font, y, tracking, fill):
        widths = [dr.textlength(ch, font=font) for ch in text]
        total = sum(widths) + tracking * (len(text) - 1)
        x = (FULL_W - total) / 2.0
        for ch, w in zip(text, widths):
            dr.text((x, y), ch, font=font, fill=fill)
            x += w + tracking

    draw_tracked("WARSAW FIVE", f_title, 464, 14.0, (236, 226, 208, 255))
    dr.line([(FULL_W / 2 - 96, 564), (FULL_W / 2 + 96, 564)], fill=(214, 156, 78, 220), width=2)
    draw_tracked("ODC. 1 · NOCNY TRAMWAJ", f_sub, 586, 4.6, (184, 186, 192, 255))
    arr = np.asarray(im, dtype=np.float32)
    return arr[..., [2, 1, 0]] * (arr[..., 3:4] / 255.0)


# ---------------------------------------------------------------------------
# Shot schedule: 1 hard cut on departure bell (f86) + 6 light-motivated 16f dissolves
# ---------------------------------------------------------------------------
SCHEDULE = {
    "S1": {"span": (0, 85), "din": None, "dout": None},
    "S2": {"span": (86, 161), "din": None, "dout": (146, 161)},
    "S3": {"span": (146, 237), "din": (146, 161), "dout": (222, 237)},
    "S4": {"span": (222, 313), "din": (222, 237), "dout": (298, 313)},
    "S5": {"span": (298, 391), "din": (298, 313), "dout": (376, 391)},
    "S6": {"span": (376, 467), "din": (376, 391), "dout": (452, 467)},
    "S7": {"span": (452, 545), "din": (452, 467), "dout": (530, 545)},
    "S8": {"span": (530, 671), "din": (530, 545), "dout": None},
}

KEY_FRAMES = {
    20: "S1_miodowa_timetable_rain_0.83s",
    76: "S1_wet_map_key_tram678_3.17s",
    96: "S2_boarding_zosia_door_4.00s",
    140: "S2_five_boarding_headlight_fog_5.83s",
    154: "T23_door_glow_to_interior_6.42s",
    196: "S3_five_around_glowing_map_pkin_8.17s",
    229: "T34_streetlamp_window_wipe_9.54s",
    245: "S4_kuba_cord_tug_1_10.21s",
    264: "S4_kuba_cord_tug_2_11.00s",
    341: "S5_turn_2_map_arcs_stopwatch_14.21s",
    384: "T56_map_glow_to_wanda_cab_16.00s",
    428: "S6_wanda_brass_controller_golden_rails_17.83s",
    496: "S7_vistula_bridge_pkin_five_windows_20.67s",
    590: "S8_ghost_stop_flare_passing_tram_24.58s",
    616: "S8_pullback_ghost_shelter_fog_rails_25.67s",
    662: "OUTRO_title_card_ep01_27.58s",
}

COLOR_CHECK_FRAMES = [20, 96, 196, 245, 341, 428, 496, 590]  # one lossless PNG check per shot S1..S8
POSTER_FRAME = 196

TURN_TIMES = (13.15, 14.20, 15.25)
TUG_TIMES = (10.15, 10.95)


def pull_env(dt: float) -> float:
    if dt < -0.06 or dt > 0.44:
        return 0.0
    return smoothstep(-0.06, 0.08, dt) * (1.0 - smoothstep(0.10, 0.44, dt))


def turn_env(t_abs: float, ts: float) -> float:
    dt = t_abs - (ts + 0.10)
    if abs(dt) > 0.48:
        return 0.0
    return math.cos(0.5 * math.pi * dt / 0.48) ** 2


class Production:
    def __init__(self):
        t0 = time.time()
        self.meta = json.loads((LAY / "tram_layers_meta.json").read_text(encoding="utf-8"))
        self.env = self.meta["camera_envelopes"]
        self.plates = {s: load_bgr(rel, f"{s}_plate") for s, rel in self.meta["sources"].items()}
        self.cels: dict[str, list[tuple[Cel, float]]] = {s: [] for s in SCHEDULE}
        for name in self.meta["order"]:
            info = self.meta["layers"][name]
            self.cels[info["shot"]].append((load_rgba(info["file"], info), float(info["p"])))

        self.m = {
            "S1_timetable": load_mask("S1_timetable.npy"),
            "S1_tram_win": load_mask("S1_tram_win.npy"),
            "S1_headlights": load_mask("S1_headlights.npy"),
            "S1_wet": load_mask("S1_wet.npy"),
            "S2_doors": load_mask("S2_doors.npy"),
            "S2_tram_win": load_mask("S2_tram_win.npy"),
            "S2_headlight": load_mask("S2_headlight.npy"),
            "S2_cone": cone_mask_cel((450, 400), (120, 455), spread=0.22, length=340),
            "S2_wet": load_mask("S2_wet.npy"),
            "S3_glass": load_mask("S3_glass.npy"),
            "S3_book": load_mask("S3_book.npy"),
            "S3_pencil": radial_mask_cel(603, 515, 18, 18, 1.3),
            "S3_rec": radial_mask_cel(1080, 330, 12, 12, 1.2),
            "S4_glass": load_mask("S4_glass.npy"),
            "S4_lamps": load_mask("S4_lamps.npy"),
            "S5_glass": load_mask("S5_glass.npy"),
            "S5_arcs": load_mask("S5_arcs.npy"),
            "S5_watch": load_mask("S5_stopwatch.npy"),
            "S6_glass": load_mask("S6_glass.npy"),
            "S6_rails": load_mask("S6_rails.npy"),
            "S6_lamp": load_mask("S6_lamp.npy"),
            "S7_tram_win": load_mask("S7_tram_win.npy"),
            "S7_river": load_mask("S7_river.npy"),
            "S7_city": load_mask("S7_city.npy"),
            "S8_ghost": load_mask("S8_ghost.npy"),
            "S8_headlight": load_mask("S8_headlight.npy"),
            "S8_cone": cone_mask_cel((1062, 398), (1460, 438), spread=0.26, length=400),
            "S8_tram_win": load_mask("S8_tram_win.npy"),
            "S8_spark": load_mask("S8_spark.npy"),
            "S8_wet": load_mask("S8_wet.npy"),
        }

        rng = np.random.default_rng(4)
        self.rain = {
            "S1": RainSystem(95, seed=401),
            "S2": RainSystem(80, seed=402),
            "S8": RainSystem(70, seed=408),
        }
        self.ripples = {
            "S1": RippleSystem(list(zip(rng.uniform(60, 1540, 16), rng.uniform(455, 660, 16))), seed=21),
            "S2": RippleSystem(list(zip(rng.uniform(80, 1560, 12), rng.uniform(560, 665, 12))), seed=22),
            "S8": RippleSystem(list(zip(rng.uniform(200, 1500, 10), rng.uniform(520, 660, 10))), seed=28),
        }
        self.mist = {
            "S2": MoteSystem(22, (40, 250, 760, 540), seed=31, drift=9.0, size_range=(3.0, 5.0), base_alpha=(0.02, 0.07)),
            "S7": MoteSystem(28, (0, 260, 760, 620), seed=32, drift=14.0, size_range=(3.0, 5.0), base_alpha=(0.02, 0.07)),
            "S8": MoteSystem(30, (400, 280, 1560, 540), seed=33, drift=11.0, size_range=(3.0, 5.0), base_alpha=(0.02, 0.08)),
        }

        yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
        self.scr_x = xx / OUT_W
        self.scr_y = yy / OUT_H
        vd = np.sqrt(((xx - OUT_W * 0.5) / (OUT_W * 0.70)) ** 2 + ((yy - OUT_H * 0.5) / (OUT_H * 0.82)) ** 2)
        self.vignette = (1.0 - 0.12 * np.clip(vd, 0.0, 1.2) ** 1.6)[..., None].astype(np.float32)
        self.bloom_center = (np.clip(1.0 - vd, 0.0, 1.0) ** 1.2).astype(np.float32)
        self.twinkle_phase = cv2.resize(rng.uniform(0, 2 * np.pi, (28, 64)).astype(np.float32),
                                        (OUT_W, OUT_H), interpolation=cv2.INTER_CUBIC)
        self.grain_tiles = [rng.standard_normal((FULL_H // 2, FULL_W // 2)).astype(np.float32) for _ in range(8)]
        self.end_card = make_end_card()

        self.regression_ok = self._self_test()
        print(f"Production ready in {time.time() - t0:.2f}s | ROI-vs-full warp max diff = {self.regression_ok:.5f}/255")

    def _self_test(self) -> float:
        arm = next(c for c, _ in self.cels["S4"] if c.name == "S4_kuba_arm.png")
        F = cam_forward(1.12, 850.0, 352.0, 1.0, rot=(1108.0, 262.0, -3.2))
        bg = np.full((OUT_H, OUT_W, 3), 120.0, np.float32)
        c_roi = bg.copy()
        over_cel(c_roi, arm, F)
        w = cv2.warpAffine(arm.data, local_F(arm, F), (OUT_W, OUT_H), flags=cv2.INTER_LINEAR,
                           borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        a = w[..., 3:4].astype(np.float32) / 255.0
        c_full = bg * (1.0 - a) + w[..., :3].astype(np.float32) * a
        err = float(np.abs(c_roi - c_full).max())
        assert err < 0.05, f"ROI warp mismatch: {err}"
        return err

    def cam(self, shot: str, f: int) -> tuple[float, float, float, float, float, float]:
        f0, f1 = SCHEDULE[shot]["span"]
        u = (f - f0) / max(1, (f1 - f0))
        e = u * u * (3.0 - 2.0 * u)
        (z0, tx0, ty0), (z1, tx1, ty1) = self.env[shot]["zs"]
        z, tx, ty = lerp(z0, z1, e), lerp(tx0, tx1, e), lerp(ty0, ty1, e)
        assert_cam_contained(shot, z, tx, ty)
        t_abs = f / FPS
        sway_dx = 0.0
        sway_dy = 0.0
        if shot in ("S3", "S4", "S5", "S6"):
            # Wspólne kołysanie wagonu na złączach szyn (identyczne dla wszystkich płaszczyzn -> zero rozsuwania warstw)
            joint = max(0.0, math.sin(2.0 * math.pi * 1.32 * t_abs)) ** 6
            sway_dy = -0.55 * joint
            sway_dx = 1.1 * math.sin(2.0 * math.pi * 0.42 * t_abs)
            if shot == "S5":
                sway_dx += 6.5 * sum(turn_env(t_abs, ts) for ts in TURN_TIMES)
        return z, tx, ty, float(self.env[shot]["bg_p"]), sway_dx, sway_dy

    def window_fx(self, canvas: np.ndarray, glass_cel: Cel, F_bg: np.ndarray, t_abs: float,
                  sweeps: tuple[float, ...], base_gain: float = 1.0) -> None:
        glass = warp_mask(glass_cel, F_bg)
        # Stały poślizg odbić miasta R->L na szybach
        bands = np.maximum(0.0, np.sin(self.scr_x * 19.0 + t_abs * 8.5)) ** 6
        screen_light(canvas, glass * bands, TEAL_BGR, 0.09 * base_gain)
        warm_dash = np.maximum(0.0, np.sin(self.scr_x * 31.0 + t_abs * 11.0 + 1.1)) ** 14
        screen_light(canvas, glass * warm_dash, GOLD_BGR, 0.08 * base_gain)
        # Dyskretne przejazdy latarni: jasny pas na szybach + delikatny ciepły odbiór we wnętrzu
        for ts in sweeps:
            u = (t_abs - (ts - 0.31)) / 0.62
            if 0.0 <= u <= 1.0:
                xc = 1.15 - 1.30 * u
                env = math.sin(math.pi * u) ** 1.4
                bar = np.exp(-0.5 * ((self.scr_x - xc) / 0.11) ** 2)
                screen_light(canvas, glass * bar, GOLD_BGR, 0.34 * env)
                screen_light(canvas, bar * self.bloom_center, WARM_BGR, 0.055 * env)

    def _composite_base(self, shot: str, f: int):
        z, tx, ty, bg_p, sdx, sdy = self.cam(shot, f)
        t_abs = f / FPS
        canvas = np.empty((OUT_H, OUT_W, 3), np.float32)
        F_bg = cam_forward(z, tx, ty, bg_p, extra_dx=sdx, extra_dy=sdy)
        put_plate(canvas, self.plates[shot], F_bg)
        Fs = {}
        tug = sum(pull_env(t_abs - ts) for ts in TUG_TIMES) if shot == "S4" else 0.0
        for cel, p in self.cels[shot]:
            rot = None
            edy = 0.0
            if shot == "S4":
                if cel.name == "S4_kuba_arm.png":
                    rot = (1108.0, 262.0, -3.2 * tug)
                elif cel.name == "S4_kuba_body.png":
                    edy = 0.85 * tug
            F = cam_forward(z, tx, ty, p, extra_dx=sdx, extra_dy=sdy + edy, rot=rot)
            over_cel(canvas, cel, F)
            Fs[cel.name] = F
        return canvas, z, tx, ty, sdx, sdy, F_bg, Fs

    def render_shot(self, shot: str, f: int) -> np.ndarray:
        t_abs = f / FPS
        canvas, z, tx, ty, sdx, sdy, F_bg, Fs = self._composite_base(shot, f)
        t_local = (f - SCHEDULE[shot]["span"][0]) / FPS

        if shot == "S1":
            fl = 0.90 + 0.10 * math.sin(2.0 * math.pi * 1.7 * t_local)
            screen_light(canvas, warp_mask(self.m["S1_timetable"], F_bg), GOLD_BGR, 0.08 * fl)
            screen_light(canvas, warp_mask(self.m["S1_tram_win"], F_bg), WARM_BGR, 0.06 + 0.02 * math.sin(5.0 * t_local))
            # Puls silnika przed odjazdem (3,35–3,58 s)
            depart = math.exp(-0.5 * ((t_abs - 3.50) / 0.16) ** 2)
            screen_light(canvas, warp_mask(self.m["S1_headlights"], F_bg), GOLD_BGR, 0.18 + 0.18 * depart)
            shimmer = 0.6 + 0.4 * np.sin(2.0 * np.pi * 1.1 * t_local + self.scr_y * 24.0)
            screen_light(canvas, warp_mask(self.m["S1_wet"], F_bg) * shimmer, WARM_BGR, 0.06)
            self.ripples["S1"].apply(canvas, t_local, F_bg, gain=0.9)
            rbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.rain["S1"].render_into(rbuf, t_local + 2.0, z, tx, ty, sdx, sdy, gain=1.0)
            screen_light(canvas, rbuf, COOL_BGR, 1.0)

        elif shot == "S2":
            F_tram = Fs["S2_tram.png"]
            door_swell = smoothstep(5.65, 6.40, t_abs)
            screen_light(canvas, warp_mask(self.m["S2_doors"], F_tram), WARM_BGR,
                         0.07 + 0.025 * math.sin(4.5 * t_local) + 0.26 * door_swell)
            screen_light(canvas, warp_mask(self.m["S2_tram_win"], F_tram), WARM_BGR, 0.05 + 0.015 * math.sin(6.0 * t_local))
            screen_light(canvas, warp_mask(self.m["S2_cone"], F_tram), GOLD_BGR, 0.11)
            screen_light(canvas, warp_mask(self.m["S2_headlight"], F_tram), WHITE_WARM_BGR, 0.24)
            screen_light(canvas, warp_mask(self.m["S2_wet"], F_bg), WARM_BGR, 0.05 * (0.7 + 0.3 * math.sin(3.0 * t_local)))
            self.ripples["S2"].apply(canvas, t_local, F_bg, gain=0.75)
            mbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.mist["S2"].render_into(mbuf, t_local, F_bg, gain=0.8)
            screen_light(canvas, mbuf, GOLD_BGR, 0.8)
            rbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.rain["S2"].render_into(rbuf, t_abs, z, tx, ty, sdx, sdy, gain=0.85)
            screen_light(canvas, rbuf, COOL_BGR, 1.0)

        elif shot == "S3":
            F_book = Fs["S3_table_book.png"]
            self.window_fx(canvas, self.m["S3_glass"], F_bg, t_abs, sweeps=(7.35, 8.55, 9.50))
            book_pulse = 0.07 + 0.035 * math.sin(2.0 * math.pi * 0.55 * t_local)
            screen_light(canvas, warp_mask(self.m["S3_book"], F_book), WHITE_WARM_BGR, book_pulse)
            # Błysk grafitu ołówka Zosi podczas szkicowania (7,35..8,85 s)
            if 7.35 <= t_abs <= 8.85:
                g = max(0.0, math.sin(2.0 * math.pi * 5.5 * (t_abs - 7.35))) ** 4
                screen_light(canvas, warp_mask(self.m["S3_pencil"], Fs["S3_zosia.png"]), WHITE_WARM_BGR, 0.20 * g)
            # Kontrolka REC magnetofonu Niny po kliknięciu PLAY o 7,00 s
            if t_abs >= 7.00:
                rec = 0.14 + 0.10 * (0.5 + 0.5 * math.sin(2.0 * math.pi * 1.1 * t_abs))
                screen_light(canvas, warp_mask(self.m["S3_rec"], Fs["S3_nina.png"]), RED_GLOW_BGR, rec)

        elif shot == "S4":
            self.window_fx(canvas, self.m["S4_glass"], F_bg, t_abs, sweeps=(9.50, 11.20, 12.68))
            tug = sum(pull_env(t_abs - ts) for ts in TUG_TIMES)
            # „Dekoracyjna” linka: lekkie przygaszenie lamp przy szarpnięciu, bez zahamowania tramwaju
            lamp_lvl = 0.06 * (1.0 - 0.55 * min(1.0, tug)) + 0.015 * math.sin(9.0 * t_local)
            screen_light(canvas, warp_mask(self.m["S4_lamps"], F_bg), WARM_BGR, lamp_lvl)

        elif shot == "S5":
            F_antek = Fs["S5_antek_map.png"]
            self.window_fx(canvas, self.m["S5_glass"], F_bg, t_abs, sweeps=(12.68, 13.15, 14.20, 15.25), base_gain=0.85)
            # Trzy identyczne zakręty: ta sama funkcja rozbłysku łuków mapy i stopera Mili
            arc_lvl = 0.06
            watch_lvl = 0.0
            for ts in TURN_TIMES:
                arc_lvl += 0.22 * math.exp(-0.5 * ((t_abs - (ts + 0.12)) / 0.22) ** 2)
                watch_lvl += 0.30 * math.exp(-0.5 * ((t_abs - (ts - 0.04)) / 0.06) ** 2)
            screen_light(canvas, warp_mask(self.m["S5_arcs"], F_antek), GOLD_BGR, arc_lvl)
            screen_light(canvas, warp_mask(self.m["S5_watch"], Fs["S5_mila.png"]), WHITE_WARM_BGR, watch_lvl)

        elif shot == "S6":
            climb = smoothstep(16.25, 18.60, t_abs)
            fog_drift = 0.72 + 0.28 * np.sin(self.scr_x * 5.5 - t_local * 1.6 + self.scr_y * 2.0)
            screen_light(canvas, warp_mask(self.m["S6_glass"], F_bg) * fog_drift, TEAL_BGR, 0.045)
            rail_pulse = 0.06 + 0.12 * climb + 0.025 * math.sin(2.0 * np.pi * 0.8 * t_local)
            screen_light(canvas, warp_mask(self.m["S6_rails"], F_bg), GOLD_BGR, rail_pulse)
            screen_light(canvas, warp_mask(self.m["S6_lamp"], F_bg), WARM_BGR, 0.07)

        elif shot == "S7":
            F_tram = Fs["S7_tram.png"]
            shimmer = 0.55 + 0.45 * np.sin(2.0 * np.pi * 0.95 * t_local + self.scr_y * 30.0 + self.scr_x * 5.0)
            screen_light(canvas, warp_mask(self.m["S7_river"], F_bg) * shimmer, GOLD_BGR, 0.13)
            tw = 0.82 + 0.18 * np.sin(2.0 * np.pi * 0.7 * t_local + self.twinkle_phase)
            screen_light(canvas, warp_mask(self.m["S7_city"], F_bg) * tw, GOLD_BGR, 0.16)
            screen_light(canvas, warp_mask(self.m["S7_tram_win"], F_tram), WARM_BGR,
                         0.06 + 0.02 * math.sin(2.0 * math.pi * 1.32 * t_local))
            mbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.mist["S7"].render_into(mbuf, t_local, F_bg, gain=0.9)
            screen_light(canvas, mbuf, COOL_BGR, 0.8)

        elif shot == "S8":
            F_tram = Fs["S8_tram.png"]
            # Wiata-widmo rozjaśnia się, gdy wagon jest obok niej (24,60 s), po czym gaśnie — tramwaj nie hamuje
            ghost_swell = math.exp(-0.5 * ((t_abs - 24.60) / 0.70) ** 2)
            ghost_base = 0.045 + 0.02 * math.sin(2.0 * math.pi * 0.9 * t_local)
            screen_light(canvas, warp_mask(self.m["S8_ghost"], F_bg), WHITE_WARM_BGR, ghost_base + 0.30 * ghost_swell)
            screen_light(canvas, warp_mask(self.m["S8_cone"], F_tram), GOLD_BGR, 0.12)
            screen_light(canvas, warp_mask(self.m["S8_headlight"], F_tram), WHITE_WARM_BGR, 0.26)
            screen_light(canvas, warp_mask(self.m["S8_tram_win"], F_tram), WARM_BGR, 0.05 + 0.015 * math.sin(5.0 * t_local))
            for ts in (23.40, 25.10):
                sp = math.exp(-0.5 * ((t_abs - ts) / 0.035) ** 2) + 0.6 * math.exp(-0.5 * ((t_abs - ts - 0.05) / 0.025) ** 2)
                if sp > 0.01:
                    screen_light(canvas, warp_mask(self.m["S8_spark"], F_tram), SPARK_BGR, min(0.75, 0.65 * sp))
            shimmer = 0.6 + 0.4 * np.sin(2.0 * np.pi * 0.9 * t_local + self.scr_y * 22.0)
            screen_light(canvas, warp_mask(self.m["S8_wet"], F_bg) * shimmer, WARM_BGR, 0.05)
            self.ripples["S8"].apply(canvas, t_local, F_bg, gain=0.65)
            mbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.mist["S8"].render_into(mbuf, t_local, F_bg, gain=0.85)
            screen_light(canvas, mbuf, GOLD_BGR, 0.8)
            rbuf = np.zeros((OUT_H, OUT_W), np.float32)
            self.rain["S8"].render_into(rbuf, t_abs, z, tx, ty, sdx, sdy, gain=0.70)
            screen_light(canvas, rbuf, COOL_BGR, 1.0)

        return canvas

    def frame(self, f: int) -> np.ndarray:
        active = [s for s, sc in SCHEDULE.items() if sc["span"][0] <= f <= sc["span"][1]]
        assert len(active) in (1, 2), f"Frame {f}: active={active}"
        if len(active) == 1:
            img = self.render_shot(active[0], f)
        else:
            a, b = active[0], active[1]
            d0, d1 = SCHEDULE[b]["din"]
            w = smoothstep(d0, d1, f)
            ia = self.render_shot(a, f)
            ib = self.render_shot(b, f)
            img = ia * (1.0 - w) + ib * w
            bloom = math.sin(w * math.pi) ** 1.5
            if (a, b) == ("S2", "S3"):
                # Ciepło otwartych drzwi wypełnia kadr przed odsłonięciem stolika z mapą
                screen_light(img, self.bloom_center, WARM_BGR, 0.22 * bloom)
            elif (a, b) in (("S3", "S4"), ("S4", "S5")):
                # Ukośny wycieracz latarni przemierzający szyby z prawej do lewej w środku rozpuszczenia
                xc = 1.20 - 1.40 * w
                band = np.exp(-0.5 * ((self.scr_x - 0.14 * (self.scr_y - 0.5) - xc) / 0.20) ** 2)
                screen_light(img, band.astype(np.float32), GOLD_BGR, 0.28 * bloom)
                screen_light(img, self.bloom_center, WARM_BGR, 0.08 * bloom)
            elif (a, b) == ("S5", "S6"):
                # Złote łuki mapy Antka rozmywają się w złote szyny za przednią szybą Wandy
                screen_light(img, self.bloom_center, GOLD_BGR, 0.22 * bloom)
            elif (a, b) == ("S6", "S7"):
                # Złoty blask szyn przechodzi w złote odbicie na Wiśle pod mostem
                vert = np.clip(1.0 - np.abs(self.scr_y - (0.55 + 0.30 * w)) * 1.5, 0.0, 1.0) ** 1.4
                screen_light(img, vert.astype(np.float32), GOLD_BGR, 0.20 * bloom)
            elif (a, b) == ("S7", "S8"):
                # Mgła znad rzeki gęstnieje w snop reflektora „czwórki” na Woli
                screen_light(img, self.bloom_center, WHITE_WARM_BGR, 0.18 * bloom)

        img *= self.vignette
        if f >= 1:
            g = cv2.resize(self.grain_tiles[f % len(self.grain_tiles)], (OUT_W, OUT_H),
                           interpolation=cv2.INTER_NEAREST)[..., None]
            img += g * 1.10

        if f < 10:
            img *= smoothstep(0, 10, f)
        if f >= 612:
            img *= 1.0 - smoothstep(612, 632, f)

        full = np.zeros((FULL_H, FULL_W, 3), np.float32)
        full[BAR_TOP:BAR_TOP + OUT_H] = np.clip(img, 0.0, 255.0)
        if f >= 624:
            card_a = smoothstep(624, 642, f) * (1.0 - smoothstep(666, 671, f))
            full += self.end_card * card_a
        out = np.clip(full, 0.0, 255.0).astype(np.uint8)
        out[:BAR_TOP] = 0
        out[BAR_TOP + OUT_H:] = 0
        return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--previews", action="store_true")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--crf", type=int, default=17)
    args = ap.parse_args()

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    STORY_FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    prod = Production()

    if args.previews or not args.render:
        for old in PREVIEW_DIR.glob("f*.jpg"):
            old.unlink()
        for f, label in KEY_FRAMES.items():
            fr = prod.frame(f)
            cv2.imwrite(str(PREVIEW_DIR / f"f{f:04d}_{label}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 95])
        thumbs = []
        for f, label in KEY_FRAMES.items():
            im = cv2.resize(prod.frame(f), (640, 360), interpolation=cv2.INTER_AREA)
            cv2.putText(im, f"f{f:03d} {label[:28]}", (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (0, 230, 255), 1, cv2.LINE_AA)
            thumbs.append(im)
        grid = np.vstack([np.hstack(thumbs[i:i + 4]) for i in range(0, len(thumbs), 4)])
        cv2.imwrite(str(PREVIEW_DIR / "qa_contact_grid.jpg"), grid, [cv2.IMWRITE_JPEG_QUALITY, 92])
        print(f"Wrote {len(KEY_FRAMES)} QA preview frames + qa_contact_grid.jpg to {PREVIEW_DIR}")

    if args.render:
        REF_PNG_DIR.mkdir(parents=True, exist_ok=True)
        for old in REF_PNG_DIR.glob("*.png"):
            old.unlink()
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        silent_mp4 = RENDER_DIR / "warsaw_five_nocny_tramwaj_1080p24_silent.mp4"
        final_mp4 = RENDER_DIR / "warsaw_five_nocny_tramwaj_1080p24.mp4"
        wav = WORK / "audio/warsaw_five_tram_score_and_foley_48k24.wav"
        assert wav.exists(), f"Missing soundtrack WAV: {wav}"

        cmd = [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{FULL_W}x{FULL_H}", "-r", str(FPS), "-i", "-",
            "-c:v", "libx264", "-preset", "slow", "-crf", str(args.crf),
            "-profile:v", "high", "-level:v", "4.1", "-pix_fmt", "yuv420p",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-g", "48", "-keyint_min", "24", "-movflags", "+faststart",
            str(silent_mp4),
        ]
        t0 = time.time()
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(TOTAL_FRAMES):
            fr = prod.frame(f)
            proc.stdin.write(fr.tobytes())
            if f in KEY_FRAMES:
                cv2.imwrite(str(STORY_FRAMES_DIR / f"f{f:04d}_{KEY_FRAMES[f]}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 92])
            if f in COLOR_CHECK_FRAMES:
                cv2.imwrite(str(REF_PNG_DIR / f"f{f:04d}.png"), fr, [cv2.IMWRITE_PNG_COMPRESSION, 3])
            if f == POSTER_FRAME:
                cv2.imwrite(str(RENDER_DIR / "poster_nocny_tramwaj.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 90])
            if (f + 1) % 48 == 0 or f == TOTAL_FRAMES - 1:
                el = time.time() - t0
                print(f"  rendered {f+1}/{TOTAL_FRAMES} frames ({(f+1)/FPS:.2f}s) | elapsed {el:.1f}s", flush=True)
        proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"ffmpeg exited with {rc}")

        # Bezstratny zapis pełnej trójki BT.709 do SPS VUI H.264 (oprócz atomu colr kontenera MP4)
        vui_tmp = silent_mp4.with_name(silent_mp4.stem + "_vui.mp4")
        subprocess.run([
            ff, "-hide_banner", "-loglevel", "error", "-y", "-i", str(silent_mp4),
            "-map", "0:v:0", "-c:v", "copy",
            "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-movflags", "+faststart", str(vui_tmp),
        ], check=True)
        vui_tmp.replace(silent_mp4)

        subprocess.run([
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(silent_mp4), "-i", str(wav),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-shortest", "-movflags", "+faststart",
            "-metadata", "title=WARSAW FIVE — Nocny tramwaj / Czwórka (Animation Test 04)",
            str(final_mp4),
        ], check=True)
        print(f"DONE in {time.time() - t0:.1f}s -> {final_mp4}")


if __name__ == "__main__":
    main()
