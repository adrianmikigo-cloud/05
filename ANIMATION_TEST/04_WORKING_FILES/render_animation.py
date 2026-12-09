#!/usr/bin/env python3
"""WARSAW FIVE — 'Pokój map' (Odc. 6–7) 2D / 2.5D animation renderer.

Renders a continuous 28.0 s (672 frame @ 24 fps) scene exclusively from 6 existing
master illustrations in the repository. No AI image/video generation is used:
  - multiplane 2.5D camera (push-in, pull-back + crane down, lateral dolly)
  - twin-plate character layer separation + clean background reconstruction
  - rigid 2D puppet animation (Kuba's hanging lantern on a pendulum pivot)
  - subtle character idle motion (breathing), locked-plate magical pose transition
  - 2D environment FX: two-depth rain, puddle ripples, volumetric flashlight cones,
    rising hatch dust/steam, god-ray shimmer, floating dust motes, map glint
  - 1920x806 (2.38:1 native show ratio) active picture letterboxed in 1920x1080 (16:9),
    encoded H.264 High / yuv420p / CRF 16 / 24 fps, no watermark.

Usage:
  python render_animation.py --previews          # render QA stills of key frames
  python render_animation.py --render            # render full 672-frame video + mux audio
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

ROOT = pathlib.Path(__file__).resolve().parents[2]
WORK = ROOT / "ANIMATION_TEST/04_WORKING_FILES"
LAY_MR = WORK / "layers/maproom"
LAY_S14 = WORK / "layers/shots1to4"
RENDER_DIR = ROOT / "ANIMATION_TEST/05_RENDER"
PREVIEW_DIR = WORK / "previews"
STORY_FRAMES_DIR = ROOT / "ANIMATION_TEST/03_STORYBOARD/frames"

OUT_W, OUT_H = 1920, 806          # active 2.381:1 picture (1600x672 * 1.2)
FULL_W, FULL_H = 1920, 1080       # 16:9 delivery container
BAR_TOP = (FULL_H - OUT_H) // 2   # 137 px
SRC_W, SRC_H = 1600, 672
PAD = 72
PX, PY = 800 + PAD, 336 + PAD
SCALE = OUT_W / SRC_W             # 1.2
FPS = 24
TOTAL_FRAMES = 672                # 28.0 s

WARM_BGR = np.array([0.28, 0.64, 1.00], np.float32)   # amber light in unit BGR
COOL_BGR = np.array([0.85, 0.95, 1.00], np.float32)   # flashlight / rain glint


def clamp01(x):
    return np.clip(x, 0.0, 1.0)


def smoothstep(e0: float, e1: float, x: float) -> float:
    if e1 == e0:
        return 1.0 if x >= e1 else 0.0
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def ease_io(t: float) -> float:
    t = min(1.0, max(0.0, t))
    return t * t * (3.0 - 2.0 * t)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


# ---------------------------------------------------------------------------
# Layer & camera primitives
# ---------------------------------------------------------------------------
class Cel:
    """Padded 2D layer (BGR or BGRA float32) with optional tight alpha ROI for fast compositing."""

    def __init__(self, arr: np.ndarray, name: str = ""):
        self.name = name
        if arr.ndim == 2:
            arr = cv2.copyMakeBorder(arr, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=0)
        elif arr.shape[2] == 3:
            arr = cv2.copyMakeBorder(arr, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101)
        elif arr.shape[2] == 4:
            rgb = cv2.copyMakeBorder(arr[..., :3], PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT_101)
            a = cv2.copyMakeBorder(arr[..., 3], PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=0)
            arr = np.dstack([rgb, a])
        self.data = arr.astype(np.float32)
        self.has_alpha = self.data.ndim == 3 and self.data.shape[2] == 4
        self.roi = None
        if self.has_alpha:
            alpha = self.data[..., 3]
            # Tight source bbox of non-zero alpha (with small margin)
            ys, xs = np.where(alpha > 1.0)
            if len(xs) == 0:
                self.roi = (0, 0, 1, 1)
            else:
                x0 = max(0, int(xs.min()) - 3)
                y0 = max(0, int(ys.min()) - 3)
                x1 = min(alpha.shape[1], int(xs.max()) + 4)
                y1 = min(alpha.shape[0], int(ys.max()) + 4)
                self.roi = (x0, y0, x1, y1)


def load_bgr(path: pathlib.Path, name: str = "") -> Cel:
    im = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if im is None:
        raise FileNotFoundError(path)
    return Cel(im, name or path.stem)


def load_rgba(path: pathlib.Path, name: str = "") -> Cel:
    im = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if im is None:
        raise FileNotFoundError(path)
    return Cel(im, name or path.stem)


def load_mask_npy(path: pathlib.Path) -> Cel:
    a = np.load(str(path)).astype(np.float32)
    if a.max() > 1.5:
        a = a / 255.0
    return Cel(a, path.stem)


def cam_forward(z: float, tx: float, ty: float, p: float = 1.0,
                extra_dx: float = 0.0, extra_dy: float = 0.0,
                rot: tuple[float, float, float] | None = None) -> np.ndarray:
    """3x3 forward affine (padded source px -> 1920x806 screen px) for multiplane depth p.

    At z=1 and (tx,ty)=(800,336), all depths map identically (perfect cel registration).
    As camera zooms toward target (tx,ty), nearer planes (higher p) scale & travel more.
    """
    z_eff = 1.0 + (z - 1.0) * p
    a = SCALE * z_eff
    ox = OUT_W / 2.0 - a * PX - SCALE * ((tx + PAD) - PX) * z * p + SCALE * extra_dx
    oy = OUT_H / 2.0 - a * PY - SCALE * ((ty + PAD) - PY) * z * p + SCALE * extra_dy
    F = np.array([[a, 0.0, ox], [0.0, a, oy], [0.0, 0.0, 1.0]], dtype=np.float64)
    if rot is not None:
        rx, ry, ang = rot
        R2 = cv2.getRotationMatrix2D((rx + PAD, ry + PAD), ang, 1.0)
        R = np.eye(3, dtype=np.float64)
        R[:2, :] = R2
        F = F @ R
    return F


def project(F: np.ndarray, x: float, y: float) -> tuple[float, float]:
    u = F[0, 0] * (x + PAD) + F[0, 1] * (y + PAD) + F[0, 2]
    v = F[1, 0] * (x + PAD) + F[1, 1] * (y + PAD) + F[1, 2]
    return float(u), float(v)


def warp_full(cel: Cel, F: np.ndarray, channels: int) -> np.ndarray:
    # OpenCV warpAffine expects FORWARD (src -> dst) matrix unless WARP_INVERSE_MAP is set.
    M = F[:2].astype(np.float32)
    bv = (0, 0, 0, 0) if channels == 4 else ((0, 0, 0) if channels == 3 else 0)
    return cv2.warpAffine(cel.data, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=bv)


def over_cel(canvas: np.ndarray, cel: Cel, F: np.ndarray, opacity: float = 1.0) -> None:
    """Alpha-composite cel onto canvas (float32 BGR 1920x806), using tight dst ROI when possible."""
    if opacity <= 0.0005:
        return
    if not cel.has_alpha:
        canvas[:] = warp_full(cel, F, 3)
        if opacity < 1.0:
            canvas[:] *= opacity
        return

    x0, y0, x1, y1 = cel.roi
    # Project source bbox corners to dst to limit warp & blend to visible ROI
    corners = np.array([[x0, y0, 1], [x1, y0, 1], [x0, y1, 1], [x1, y1, 1]], dtype=np.float64)
    dst_pts = (F @ corners.T).T[:, :2]
    dx0 = max(0, int(math.floor(dst_pts[:, 0].min())) - 2)
    dy0 = max(0, int(math.floor(dst_pts[:, 1].min())) - 2)
    dx1 = min(OUT_W, int(math.ceil(dst_pts[:, 0].max())) + 2)
    dy1 = min(OUT_H, int(math.ceil(dst_pts[:, 1].max())) + 2)
    if dx1 <= dx0 or dy1 <= dy0:
        return
    # Forward map cropped-src -> dst-ROI: u_roi = F @ (X_crop + (x0,y0)) - (dx0,dy0)
    Fc = F[:2].astype(np.float32).copy()
    Fc[0, 2] = F[0, 0] * x0 + F[0, 1] * y0 + F[0, 2] - dx0
    Fc[1, 2] = F[1, 0] * x0 + F[1, 1] * y0 + F[1, 2] - dy0
    sub = cel.data[y0:y1, x0:x1]
    w = cv2.warpAffine(sub, Fc, (dx1 - dx0, dy1 - dy0), flags=cv2.INTER_LINEAR,
                       borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    a = w[..., 3:4] * (opacity / 255.0)
    roi = canvas[dy0:dy1, dx0:dx1]
    roi[:] = roi * (1.0 - a) + w[..., :3] * a


def screen_light(canvas: np.ndarray, mask: np.ndarray, color: np.ndarray, strength: float) -> None:
    """Screen-blend coloured light using scalar mask (H,W in 0..1)."""
    if strength <= 0.0005:
        return
    eff = np.clip(mask * strength, 0.0, 0.95)[..., None] * color[None, None, :]
    canvas[:] = 255.0 - (255.0 - canvas) * (1.0 - eff)


# ---------------------------------------------------------------------------
# 2D Environment FX systems (deterministic)
# ---------------------------------------------------------------------------
class RainSystem:
    def __init__(self, seed: int = 42):
        rng = np.random.default_rng(seed)
        self.tile_h = 2048
        self.layers = []
        # (count, len_range, width, alpha_range, speed_px_s, angle_dx)
        specs = [
            (620, (16, 34), 1, (14, 34), 980.0, 0.16),   # far drizzle
            (240, (40, 82), 1, (26, 58), 1560.0, 0.19),  # near streaks
        ]
        for count, (l0, l1), width, (a0, a1), speed, slope in specs:
            tile = np.zeros((self.tile_h, OUT_W), np.float32)
            for _ in range(count):
                x = rng.uniform(-120, OUT_W + 120)
                y = rng.uniform(0, self.tile_h)
                ln = rng.uniform(l0, l1)
                al = rng.uniform(a0, a1) / 255.0
                x2 = x - ln * slope
                y2 = y + ln
                # Draw wrapped vertically for seamless tiling
                pts = [(int(round(x)), int(round(y))), (int(round(x2)), int(round(y2)))]
                for dy_wrap in (-self.tile_h, 0, self.tile_h):
                    p0 = (pts[0][0], pts[0][1] + dy_wrap)
                    p1 = (pts[1][0], pts[1][1] + dy_wrap)
                    cv2.line(tile, p0, p1, float(al), width, cv2.LINE_AA)
            if speed > 1200:
                tile = cv2.GaussianBlur(tile, (3, 3), 0.7)
            self.layers.append((tile, speed, slope))

    def sample(self, t: float, intensity: float = 1.0) -> np.ndarray:
        acc = None
        for tile, speed, slope in self.layers:
            dy = (t * speed) % self.tile_h
            dx = (-t * speed * slope * 0.35) % OUT_W
            i0 = int(dy)
            frac = dy - i0
            ix = int(dx)
            r0 = np.roll(tile[i0:i0 + OUT_H] if i0 + OUT_H <= self.tile_h
                         else np.vstack([tile[i0:], tile[:(i0 + OUT_H) % self.tile_h]]), ix, axis=1)
            i1 = (i0 + 1) % self.tile_h
            r1 = np.roll(tile[i1:i1 + OUT_H] if i1 + OUT_H <= self.tile_h
                         else np.vstack([tile[i1:], tile[:(i1 + OUT_H) % self.tile_h]]), ix, axis=1)
            frame = r0 * (1.0 - frac) + r1 * frac
            acc = frame if acc is None else np.maximum(acc, frame * 0.9)
        return acc * intensity

    def apply(self, canvas: np.ndarray, t: float, intensity: float) -> None:
        if intensity <= 0.001:
            return
        m = self.sample(t, intensity)
        lum = canvas.mean(axis=2) / 255.0
        m = m * (0.45 + 0.75 * lum)
        screen_light(canvas, m, COOL_BGR, 1.0)


class MoteSystem:
    """Warm floating dust / spore particles stamped with precomputed Gaussian sprites."""

    def __init__(self, count: int, box: tuple[float, float, float, float], seed: int,
                 rise: float = -9.0, size_range=(1.2, 3.2), base_alpha=(0.08, 0.32)):
        rng = np.random.default_rng(seed)
        x0, y0, x1, y1 = box
        self.n = count
        self.box = box
        self.x = rng.uniform(x0, x1, count)
        self.y = rng.uniform(y0, y1, count)
        self.depth = rng.uniform(0.55, 1.1, count)
        self.size = rng.uniform(size_range[0], size_range[1], count)
        self.alpha = rng.uniform(base_alpha[0], base_alpha[1], count)
        self.phase = rng.uniform(0, 2 * np.pi, count)
        self.vx = rng.uniform(-4.0, 4.0, count)
        self.rise = rng.uniform(min(rise * 0.5, rise * 1.5), max(rise * 0.5, rise * 1.5), count)
        self.tw = rng.uniform(0.7, 2.1, count)
        # Precompute Gaussian sprite bank (radii 1..4 source px)
        self.sprites = {}
        for r in (1.0, 1.6, 2.2, 3.0, 4.0):
            R = int(math.ceil(r * 3))
            yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
            g = np.exp(-(xx * xx + yy * yy) / (2.0 * (r * 0.75) ** 2)).astype(np.float32)
            self.sprites[r] = g

    def render_into(self, buf: np.ndarray, t: float, z: float, tx: float, ty: float, gain: float = 1.0) -> None:
        x0, y0, x1, y1 = self.box
        H = y1 - y0
        for i in range(self.n):
            p = float(self.depth[i])
            yy = y0 + ((self.y[i] - y0 + self.rise[i] * t) % H)
            xx = self.x[i] + self.vx[i] * t + 6.0 * math.sin(0.5 * t + self.phase[i])
            F = cam_forward(z, tx, ty, p)
            u, v = project(F, xx, yy)
            r_src = float(self.size[i])
            key = min(self.sprites.keys(), key=lambda k: abs(k - r_src))
            spr = self.sprites[key]
            R = spr.shape[0] // 2
            iu, iv = int(round(u)), int(round(v))
            if iu < -R or iu >= OUT_W + R or iv < -R or iv >= OUT_H + R:
                continue
            twinkle = 0.55 + 0.45 * math.sin(t * self.tw[i] + self.phase[i])
            a = float(self.alpha[i]) * twinkle * gain
            sx0, sy0 = max(0, iu - R), max(0, iv - R)
            sx1, sy1 = min(OUT_W, iu + R + 1), min(OUT_H, iv + R + 1)
            gx0, gy0 = sx0 - (iu - R), sy0 - (iv - R)
            sub = buf[sy0:sy1, sx0:sx1]
            np.maximum(sub, spr[gy0:gy0 + (sy1 - sy0), gx0:gx0 + (sx1 - sx0)] * a, out=sub)


class SteamPlume:
    """Soft amber dust/steam billowing up from the opened hatch (Shot 3)."""

    def __init__(self, seed: int = 99):
        rng = np.random.default_rng(seed)
        # Build 4 soft cloud sprites (192x192)
        self.clouds = []
        S = 192
        for _ in range(4):
            noise = np.zeros((S, S), np.float32)
            for oct_s, amp in ((8, 0.5), (16, 0.3), (32, 0.2)):
                small = rng.random((oct_s, oct_s)).astype(np.float32)
                up = cv2.resize(small, (S, S), interpolation=cv2.INTER_CUBIC)
                noise += up * amp
            noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6)
            yy, xx = np.mgrid[0:S, 0:S]
            rad = np.sqrt(((xx - S / 2) / (S * 0.46)) ** 2 + ((yy - S / 2) / (S * 0.46)) ** 2)
            falloff = np.clip(1.0 - rad, 0.0, 1.0) ** 1.6
            self.clouds.append((noise * falloff).astype(np.float32))
        self.parts = []
        for i in range(16):
            self.parts.append({
                "phase": i / 16.0,
                "x0": rng.uniform(540, 760),
                "y0": rng.uniform(585, 625),
                "sway": rng.uniform(18, 42),
                "scale": rng.uniform(0.65, 1.15),
                "ci": i % 4,
                "seed": rng.uniform(0, 6.28),
            })

    def apply(self, canvas: np.ndarray, t_local: float, z: float, tx: float, ty: float, gain: float = 1.0) -> None:
        acc = np.zeros((OUT_H, OUT_W), np.float32)
        for pt in self.parts:
            life = (t_local * 0.28 + pt["phase"]) % 1.0   # ~3.57 s rise cycle
            xs = pt["x0"] + math.sin(life * 3.0 + pt["seed"]) * pt["sway"] - 30.0 * life
            ys = pt["y0"] - life * 330.0
            F = cam_forward(z, tx, ty, 0.72)
            u, v = project(F, xs, ys)
            sc = SCALE * z * (0.55 + 1.25 * life) * pt["scale"]
            S = 192
            # Limit to a local dst window for speed; forward sprite->dstROI map
            half = int(S * sc * 0.55) + 4
            x0, x1 = max(0, int(u) - half), min(OUT_W, int(u) + half)
            y0, y1 = max(0, int(v) - half), min(OUT_H, int(v) + half)
            if x1 <= x0 or y1 <= y0:
                continue
            Fc = np.array([[sc, 0, u - sc * (S / 2) - x0], [0, sc, v - sc * (S / 2) - y0]], np.float32)
            w = cv2.warpAffine(self.clouds[pt["ci"]], Fc, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
            alpha = math.sin(life * math.pi) ** 1.3 * 0.16 * gain
            acc[y0:y1, x0:x1] += w * alpha
        np.clip(acc, 0.0, 0.55, out=acc)
        screen_light(canvas, acc, np.array([0.36, 0.66, 1.0], np.float32), 1.0)


# ---------------------------------------------------------------------------
# Geometry helpers for glows / cones / ripples
# ---------------------------------------------------------------------------
def radial_mask(cx: float, cy: float, rx: float, ry: float, power: float = 1.6) -> Cel:
    yy, xx = np.mgrid[0:SRC_H, 0:SRC_W].astype(np.float32)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    m = np.clip(1.0 - d, 0.0, 1.0) ** power
    return Cel(m)


def cone_mask(tip: tuple[float, float], target: tuple[float, float], spread: float, length: float) -> Cel:
    yy, xx = np.mgrid[0:SRC_H, 0:SRC_W].astype(np.float32)
    vx, vy = target[0] - tip[0], target[1] - tip[1]
    vn = math.hypot(vx, vy) + 1e-6
    vx, vy = vx / vn, vy / vn
    dx, dy = xx - tip[0], yy - tip[1]
    along = dx * vx + dy * vy
    perp = np.abs(-dx * vy + dy * vx)
    width = 4.0 + np.maximum(along, 0.0) * spread
    lateral = np.clip(1.0 - perp / width, 0.0, 1.0) ** 1.4
    axial = np.clip(along / 6.0, 0.0, 1.0) * np.clip(1.0 - along / length, 0.0, 1.0) ** 1.2
    m = cv2.GaussianBlur(lateral * axial, (0, 0), 3.0)
    return Cel(m)


class RippleSystem:
    def __init__(self, sites: list[tuple[float, float]], seed: int = 5):
        rng = np.random.default_rng(seed)
        self.items = []
        for (x, y) in sites:
            self.items.append((x, y, rng.uniform(0.65, 1.25), rng.uniform(0, 1.0), rng.uniform(10, 22)))

    def apply(self, canvas: np.ndarray, t: float, F: np.ndarray, gain: float = 1.0) -> None:
        buf = np.zeros((OUT_H, OUT_W), np.float32)
        sc = math.sqrt(abs(F[0, 0] * F[1, 1]))
        for (x, y, period, ph, rmax) in self.items:
            u = (t / period + ph) % 1.0
            px, py = project(F, x, y)
            r = (2.0 + u * rmax) * sc
            if r < 2.0 or px < -40 or px > OUT_W + 40 or py < 0 or py > OUT_H:
                continue
            alpha = (1.0 - u) ** 1.8 * 0.16 * gain
            cv2.ellipse(buf, (int(px), int(py)), (max(1, int(r)), max(1, int(r * 0.30))),
                        0, 0, 360, float(alpha), 1, cv2.LINE_AA)
        screen_light(canvas, buf, COOL_BGR, 1.0)


# ---------------------------------------------------------------------------
# End card (series outro beat)
# ---------------------------------------------------------------------------
def make_end_card() -> np.ndarray:
    im = Image.new("RGBA", (FULL_W, FULL_H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 64)
    f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 21)

    def draw_tracked(text, font, y, tracking, fill):
        widths = [dr.textlength(ch, font=font) for ch in text]
        total = sum(widths) + tracking * (len(text) - 1)
        x = (FULL_W - total) / 2.0
        for ch, w in zip(text, widths):
            dr.text((x, y), ch, font=font, fill=fill)
            x += w + tracking

    draw_tracked("WARSAW FIVE", f_title, 468, 14.0, (236, 226, 208, 255))
    dr.line([(FULL_W / 2 - 90, 566), (FULL_W / 2 + 90, 566)], fill=(214, 156, 78, 220), width=2)
    draw_tracked("ODCINEK 6–7 · POKÓJ MAP", f_sub, 588, 5.0, (176, 178, 184, 255))
    arr = np.asarray(im, dtype=np.float32)
    bgr = arr[..., [2, 1, 0]]
    a = arr[..., 3:4] / 255.0
    return bgr * a  # premultiplied over black


# ---------------------------------------------------------------------------
# Scene setup & shot renderers
# ---------------------------------------------------------------------------
class Production:
    def __init__(self):
        t0 = time.time()
        # Shot 1
        self.s1_plate = load_bgr(LAY_S14 / "S1_plate.png")
        self.s1_win = load_mask_npy(LAY_S14 / "S1_window_mask.npy")
        rng = np.random.default_rng(12)
        self.s1_ripple_sites = [(float(x), float(y)) for x, y in
                                zip(rng.uniform(250, 1400, 42), rng.uniform(548, 668, 42))]
        self.ripples1 = RippleSystem(self.s1_ripple_sites, seed=8)

        # Shot 2 (original plate under expanding foreground ground/pit slab: no exposed inpaint)
        self.s2_bg = load_bgr(ROOT / "assets/img/scenes/scene-04-under-the-courtyard.png")
        self.s2_fg = load_rgba(LAY_S14 / "S2_fg_pit_ground.png")
        self.s2_cone = cone_mask((588, 395), (705, 425), spread=0.20, length=190)
        self.s2_tip_glow = radial_mask(588, 395, 22, 22, 1.2)
        self.s2_pit_glow = radial_mask(790, 625, 260, 130, 1.4)
        self.s2_ripple_sites = [(float(x), float(y)) for x, y in
                                zip(rng.uniform(120, 1480, 26), rng.uniform(560, 668, 26))]
        self.ripples2 = RippleSystem(self.s2_ripple_sites, seed=18)
        self.motes2 = MoteSystem(38, (560, 300, 1020, 650), seed=21, rise=-16.0,
                                 size_range=(1.0, 2.4), base_alpha=(0.08, 0.28))

        # Shot 3
        self.s3_bg = load_bgr(LAY_S14 / "S3_bg.jpg")
        self.s3_lid = load_rgba(LAY_S14 / "S3_fg_lid.png")
        self.s3_mila = load_rgba(LAY_S14 / "S3_fg_mila.png")
        self.s3_cone = cone_mask((940, 416), (760, 455), spread=0.16, length=240)
        self.s3_tip_glow = radial_mask(940, 416, 20, 20, 1.2)
        self.s3_hatch_glow = radial_mask(620, 575, 250, 150, 1.3)
        self.steam3 = SteamPlume()
        self.motes3 = MoteSystem(44, (480, 240, 940, 630), seed=31, rise=-24.0,
                                 size_range=(1.0, 2.8), base_alpha=(0.10, 0.34))

        # Shot 4 (original plate under near side walls: overlapping papers hide micro-parallax cleanly)
        self.s4_bg = load_bgr(ROOT / "assets/media/acts/act-2/act2-ep07-map-room-wide.png")
        self.s4_lw = load_rgba(LAY_S14 / "S4_fg_left_wall.png")
        self.s4_rw = load_rgba(LAY_S14 / "S4_fg_right_wall.png")
        self.s4_rays = load_mask_npy(LAY_S14 / "S4_ray_weights.npy")
        self.s4_fm = load_mask_npy(LAY_S14 / "S4_floormap_mask.npy")
        self.s4_teal = radial_mask(795, 410, 70, 85, 1.5)
        self.motes4 = MoteSystem(110, (520, 40, 1080, 540), seed=41, rise=-7.0,
                                 size_range=(1.0, 2.8), base_alpha=(0.10, 0.42))

        # Shots 5 & 6 (twin-plate Map Room)
        self.mr_bgA = load_bgr(LAY_MR / "bg_A_clean.jpg")
        self.mr_bgB = load_bgr(LAY_MR / "bg_B_clean.jpg")
        self.A = {k: load_rgba(LAY_MR / f"A_{k}.png") for k in ("mila", "nina", "zosia", "antek")}
        self.A["kuba"] = load_rgba(LAY_MR / "A_kuba_no_lantern.png")
        self.A_lantern = load_rgba(LAY_MR / "A_lantern_puppet.png")
        self.B = {k: load_rgba(LAY_MR / f"B_{k}.png") for k in ("mila", "nina", "kuba", "zosia", "map", "antek")}

        # Practical light masks in Map Room B-frame coords
        self.mr_lantern_glow = radial_mask(508, 268, 210, 195, 1.7)
        self.mr_nina_lantern_glow = radial_mask(1122, 245, 135, 135, 1.7)
        self.mr_antek_spot = radial_mask(1308, 462, 68, 68, 1.3)
        self.mr_grate_glow = radial_mask(795, 60, 260, 170, 1.3)
        # Extract god-rays from B plate for shimmer
        B_img = cv2.imread(str(ROOT / "assets/media/acts/act-2/act2-group-map-room.png")).astype(np.float32)
        ray_poly = np.zeros((SRC_H, SRC_W), np.float32)
        cv2.fillPoly(ray_poly, [np.array([(655, 30), (935, 30), (1015, 405), (580, 405)], np.int32)], 1.0)
        ray_poly = cv2.GaussianBlur(ray_poly, (0, 0), 14.0)
        warmth = np.clip((B_img[..., 2] - B_img[..., 0]) / 130.0, 0, 1)
        lum = B_img.mean(axis=2) / 255.0
        self.mr_rays = Cel(ray_poly * (0.3 + 0.7 * warmth) * lum)
        # Unrolled map warm under-glow mask
        map_poly = np.zeros((SRC_H, SRC_W), np.float32)
        cv2.fillPoly(map_poly, [np.array([(490, 405), (1115, 418), (1095, 585), (800, 642), (540, 590)], np.int32)], 1.0)
        self.mr_map_glow = Cel(cv2.GaussianBlur(map_poly, (0, 0), 12.0))

        self.motes5 = MoteSystem(70, (350, 90, 1250, 640), seed=51, rise=-6.0,
                                 size_range=(1.0, 2.4), base_alpha=(0.07, 0.26))
        self.motes6 = MoteSystem(95, (560, 40, 1080, 630), seed=61, rise=-10.0,
                                 size_range=(1.0, 2.8), base_alpha=(0.10, 0.38))

        # Global FX
        self.rain = RainSystem()
        yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
        r2 = ((xx - OUT_W / 2) / (OUT_W * 0.62)) ** 2 + ((yy - OUT_H / 2) / (OUT_H * 0.72)) ** 2
        self.vignette = (1.0 - 0.14 * np.clip(r2, 0.0, 1.4))[..., None].astype(np.float32)
        # Screen-space bloom radial for light transitions
        self.bloom_center = radial_screen_mask()
        grng = np.random.default_rng(777)
        self.grain_tiles = [grng.standard_normal((OUT_H // 2, OUT_W // 2)).astype(np.float32) for _ in range(6)]
        self.end_card = make_end_card()
        print(f"Production assets loaded in {time.time() - t0:.2f}s")

    # --- Camera paths -----------------------------------------------------
    @staticmethod
    def cam_s1(u: float):
        e = ease_io(u)
        return lerp(1.048, 1.110, e), lerp(800, 812, e), lerp(336, 366, e)

    @staticmethod
    def cam_s2(u: float):
        e = ease_io(u)
        return lerp(1.048, 1.098, e), lerp(786, 814, e), lerp(336, 350, e)

    @staticmethod
    def cam_s3(u: float):
        e = u * u * (2.0 - u)  # gentle acceleration into the hatch (kept inside source bounds)
        return lerp(1.050, 1.210, e), lerp(800, 706, e), lerp(338, 382, e)

    @staticmethod
    def cam_s4(u: float):
        e = 1.0 - (1.0 - u) ** 2.2  # ease-out crane/pull-back reveal from grate to full chamber
        return lerp(1.215, 1.046, e), 800.0, lerp(282, 336, e)

    @staticmethod
    def cam_s56(f: int):
        """Continuous camera across Shot 5 -> transition (522..539) -> Shot 6 hold (frame 636)."""
        u = min(1.0, max(0.0, (f - 432) / (636 - 432)))
        e = ease_io(u)
        # Slight drift toward Zosia first, then recentre on the unrolled map & faces
        if f <= 522:
            k = ease_io((f - 432) / 90.0)
            tx = lerp(800, 762, k)
            ty = lerp(336, 350, k)
        else:
            k = ease_io((f - 522) / (636 - 522))
            tx = lerp(762, 794, k)
            ty = lerp(350, 370, k)
        z = lerp(1.048, 1.124, e)
        return z, tx, ty

    # --- Shots ------------------------------------------------------------
    def shot1(self, f: int) -> np.ndarray:
        u = f / 107.0
        t = f / FPS
        z, tx, ty = self.cam_s1(u)
        F = cam_forward(z, tx, ty, 1.0)
        img = warp_full(self.s1_plate, F, 3)
        # Subtle practical window flicker
        wm = warp_full(self.s1_win, F, 1)
        flick = 0.025 * (0.6 * math.sin(t * 5.1) + 0.4 * math.sin(t * 11.3 + 1.2))
        screen_light(img, wm, WARM_BGR, flick)
        self.ripples1.apply(img, t, F, gain=1.0)
        self.rain.apply(img, t, intensity=0.95)
        # Fade from black over first 0.75 s
        img *= smoothstep(0.0, 0.75, t)
        return img

    @staticmethod
    def knock_pulse(t: float) -> float:
        knock_times = [4.50, 5.00, 5.50, 6.50, 7.00, 7.75, 8.00, 8.25, 8.50]
        v = 0.0
        for kt in knock_times:
            if t >= kt:
                v += math.exp(-(t - kt) / 0.32)
        return min(1.0, v)

    def shot2(self, f: int) -> np.ndarray:
        u = (f - 108) / 107.0
        t = f / FPS
        z, tx, ty = self.cam_s2(u)
        # Multiplane: courtyard walls + kids = 0.82, foreground pit/ground slab = 1.0
        F_bg = cam_forward(z, tx, ty, 0.82)
        F_fg = cam_forward(z, tx, ty, 1.0)
        img = warp_full(self.s2_bg, F_bg, 3)
        over_cel(img, self.s2_fg, F_fg)

        kp = self.knock_pulse(t)
        # Pit warm glow breathes + flashes softly with each underground knock
        pg = warp_full(self.s2_pit_glow, F_fg, 1)
        screen_light(img, pg, WARM_BGR, 0.04 + 0.15 * kp)
        # Kuba's flashlight cone + tip glint
        fl = 0.92 + 0.05 * math.sin(t * 13.0) + 0.03 * math.sin(t * 29.0)
        cone = warp_full(self.s2_cone, F_bg, 1)
        screen_light(img, cone, COOL_BGR, 0.12 * fl)
        tip = warp_full(self.s2_tip_glow, F_bg, 1)
        screen_light(img, tip, COOL_BGR, 0.22 * fl)

        mbuf = np.zeros((OUT_H, OUT_W), np.float32)
        self.motes2.render_into(mbuf, t - 4.5, z, tx, ty, gain=0.7 + 0.8 * kp)
        screen_light(img, mbuf, WARM_BGR, 1.0)

        self.ripples2.apply(img, t, F_fg, gain=0.85)
        self.rain.apply(img, t, intensity=0.95)
        return img

    def shot3(self, f: int) -> np.ndarray:
        u = min(1.0, max(0.0, (f - 216) / (317 - 216)))
        t = f / FPS
        tl = t - 9.0
        z, tx, ty = self.cam_s3(u)
        F_bg = cam_forward(z, tx, ty, 0.72)
        F_lid = cam_forward(z, tx, ty, 1.0)
        F_mila = cam_forward(z, tx, ty, 1.0, extra_dy=0.8 * math.sin(tl * 1.8))
        img = warp_full(self.s3_bg, F_bg, 3)

        # Hatch glow intensifies toward the descent transition
        trans = smoothstep(12.45, 13.05, t)
        hg = warp_full(self.s3_hatch_glow, F_bg, 1)
        screen_light(img, hg, WARM_BGR, 0.06 + 0.28 * trans)
        # Steam / dust plume (behind near lid & Mila, in front of mid kids)
        self.steam3.apply(img, tl, z, tx, ty, gain=0.65)
        # Flashlight beam into hatch
        fl = 0.9 + 0.07 * math.sin(t * 15.0) + 0.03 * math.sin(t * 31.0)
        screen_light(img, warp_full(self.s3_cone, F_bg, 1), COOL_BGR, 0.14 * fl)
        screen_light(img, warp_full(self.s3_tip_glow, F_bg, 1), COOL_BGR, 0.22 * fl)

        over_cel(img, self.s3_lid, F_lid)
        over_cel(img, self.s3_mila, F_mila)

        mbuf = np.zeros((OUT_H, OUT_W), np.float32)
        self.motes3.render_into(mbuf, tl, z, tx, ty, gain=1.0 + 0.6 * trans)
        screen_light(img, mbuf, WARM_BGR, 1.0)
        self.rain.apply(img, t, intensity=0.9 * (1.0 - 0.55 * trans))
        return img

    def shot4(self, f: int) -> np.ndarray:
        u = min(1.0, max(0.0, (f - 300) / (431 - 300)))
        t = f / FPS
        tl = t - 12.5
        z, tx, ty = self.cam_s4(u)
        F_mid = cam_forward(z, tx, ty, 0.92)
        F_fg = cam_forward(z, tx, ty, 1.0)
        img = warp_full(self.s4_bg, F_mid, 3)

        # Teal back doorway gentle breath
        screen_light(img, warp_full(self.s4_teal, F_mid, 1),
                     np.array([0.95, 0.72, 0.30], np.float32), 0.04 + 0.02 * math.sin(t * 1.7))
        # Iridescent floor map pulse (very subtle sheen so original paint stays intact)
        fm = warp_full(self.s4_fm, F_mid, 1)
        sheen = 0.05 + 0.03 * math.sin(t * 2.1)
        screen_light(img, fm, np.array([0.65, 0.85, 1.0], np.float32), sheen)

        over_cel(img, self.s4_lw, F_fg)
        over_cel(img, self.s4_rw, F_fg)

        # God-ray shimmer (subtle breathing of existing shafts, not fog)
        shimmer = 0.08 + 0.035 * math.sin(tl * 1.6) + 0.018 * math.sin(tl * 3.7)
        F_ray = cam_forward(z, tx + 2.0 * math.sin(tl * 0.55), ty, 0.92)
        screen_light(img, warp_full(self.s4_rays, F_ray, 1), WARM_BGR, shimmer)

        mbuf = np.zeros((OUT_H, OUT_W), np.float32)
        self.motes4.render_into(mbuf, tl, z, tx, ty, gain=1.0)
        screen_light(img, mbuf, WARM_BGR, 1.0)
        return img

    def maproom_A(self, f: int, opacity: float = 1.0) -> np.ndarray:
        t = f / FPS
        z, tx, ty = self.cam_s56(f)
        img = warp_full(self.mr_bgA, cam_forward(z, tx, ty, 0.72), 3)

        tl = t - 18.0
        # Lantern pendulum (rigid 2D puppet around Kuba's grip)
        ang = 2.0 * math.sin(2.0 * math.pi * tl / 2.6) * math.exp(-0.12 * max(0.0, tl))
        F_kuba = cam_forward(z, tx, ty, 0.88, extra_dy=0.9 * math.sin(tl * 1.7))
        F_lan = cam_forward(z, tx, ty, 0.88, extra_dy=0.9 * math.sin(tl * 1.7), rot=(508, 190, ang))

        # Back plane characters first
        over_cel(img, self.A["mila"], cam_forward(z, tx, ty, 0.78, extra_dy=0.5 * math.sin(tl * 1.5 + 1.0)), opacity)
        over_cel(img, self.A["nina"], cam_forward(z, tx, ty, 0.82, extra_dy=0.8 * math.sin(tl * 1.6 + 2.2)), opacity)
        # Zosia touches wall map: minimal x slide, tiny breathing bob
        over_cel(img, self.A["zosia"], cam_forward(z, tx, ty, 0.80, extra_dy=0.5 * math.sin(tl * 1.8 + 0.4)), opacity)
        over_cel(img, self.A["kuba"], F_kuba, opacity)
        over_cel(img, self.A_lantern, F_lan, opacity)
        over_cel(img, self.A["antek"], cam_forward(z, tx, ty, 1.0, extra_dy=1.0 * math.sin(tl * 1.9 + 3.1)), opacity)

        # Practical lantern & flashlight light modulation
        fl = 0.92 + 0.08 * math.sin(t * 9.0) + 0.04 * math.sin(t * 21.0)
        screen_light(img, warp_full(self.mr_lantern_glow, F_lan, 1), WARM_BGR, 0.05 * fl * opacity)
        screen_light(img, warp_full(self.mr_nina_lantern_glow, cam_forward(z, tx, ty, 0.82), 1),
                     WARM_BGR, 0.035 * (0.9 + 0.1 * math.sin(t * 11.0 + 2.0)) * opacity)
        screen_light(img, warp_full(self.mr_antek_spot, cam_forward(z, tx, ty, 0.78), 1),
                     COOL_BGR, (0.07 + 0.02 * math.sin(t * 14.0)) * opacity)

        mbuf = np.zeros((OUT_H, OUT_W), np.float32)
        self.motes5.render_into(mbuf, tl, z, tx, ty, gain=opacity)
        screen_light(img, mbuf, WARM_BGR, 1.0)
        return img

    def maproom_B(self, f: int, opacity: float = 1.0) -> np.ndarray:
        t = f / FPS
        z, tx, ty = self.cam_s56(f)
        img = warp_full(self.mr_bgB, cam_forward(z, tx, ty, 0.72), 3)
        tl = t - 21.75

        # Ceiling grate god-rays shimmer (behind kids)
        F_ray = cam_forward(z, tx + 2.0 * math.sin(t * 0.5), ty, 0.74)
        screen_light(img, warp_full(self.mr_rays, F_ray, 1), WARM_BGR,
                     (0.045 + 0.018 * math.sin(t * 1.5)) * opacity)

        over_cel(img, self.B["mila"], cam_forward(z, tx, ty, 0.78, extra_dy=0.6 * math.sin(t * 1.5 + 1.0)), opacity)
        over_cel(img, self.B["nina"], cam_forward(z, tx, ty, 0.80, extra_dy=0.7 * math.sin(t * 1.6 + 2.1)), opacity)
        over_cel(img, self.B["kuba"], cam_forward(z, tx, ty, 0.86, extra_dy=0.8 * math.sin(t * 1.7 + 0.3)), opacity)
        over_cel(img, self.B["zosia"], cam_forward(z, tx, ty, 0.92, extra_dy=0.7 * math.sin(t * 1.8 + 0.9)), opacity)
        over_cel(img, self.B["map"], cam_forward(z, tx, ty, 0.96, extra_dy=0.4 * math.sin(t * 1.8 + 0.9)), opacity)
        over_cel(img, self.B["antek"], cam_forward(z, tx, ty, 1.0, extra_dy=0.9 * math.sin(t * 1.9 + 3.0)), opacity)

        # Warm under-glow rising from the map onto faces/hands
        screen_light(img, warp_full(self.mr_map_glow, cam_forward(z, tx, ty, 0.94), 1),
                     WARM_BGR, (0.035 + 0.015 * math.sin(t * 2.2)) * opacity)

        # Travelling luminous trace along the Vistula / main artery line on the unrolled map
        if 23.3 <= t <= 26.3:
            gu = (t - 23.3) / 3.0
            path = [(548, 468), (640, 492), (735, 512), (825, 522), (915, 505), (1010, 480), (1072, 462)]
            glint_buf = np.zeros((OUT_H, OUT_W), np.float32)
            F_map = cam_forward(z, tx, ty, 0.96)
            head = min(len(path) - 1.001, gu * 1.35 * (len(path) - 1))
            for s in range(28):
                pos = head - s * 0.055
                if pos < 0:
                    break
                i0 = min(len(path) - 2, int(pos))
                fr = pos - i0
                xs = lerp(path[i0][0], path[i0 + 1][0], fr)
                ys = lerp(path[i0][1], path[i0 + 1][1], fr) - 4.0 * math.sin(fr * math.pi)
                u, v = project(F_map, xs, ys)
                fade_tail = (1.0 - s / 28.0) ** 1.6 * smoothstep(0.0, 0.25, gu) * smoothstep(1.0, 0.82, gu)
                r = int(7 * SCALE * z)
                x0, x1 = max(0, int(u) - r), min(OUT_W, int(u) + r + 1)
                y0, y1 = max(0, int(v) - r), min(OUT_H, int(v) + r + 1)
                if x1 > x0 and y1 > y0:
                    yy, xx = np.mgrid[y0:y1, x0:x1]
                    g = np.exp(-((xx - u) ** 2 + (yy - v) ** 2) / (2.0 * (r * 0.45) ** 2)) * (0.16 * fade_tail)
                    glint_buf[y0:y1, x0:x1] = np.maximum(glint_buf[y0:y1, x0:x1], g.astype(np.float32))
            screen_light(img, glint_buf, np.array([0.35, 0.85, 1.0], np.float32), opacity)

        mbuf = np.zeros((OUT_H, OUT_W), np.float32)
        self.motes6.render_into(mbuf, tl, z, tx, ty, gain=opacity)
        screen_light(img, mbuf, WARM_BGR, 1.0)
        return img

    # --- Master frame compositor -----------------------------------------
    def frame(self, f: int) -> np.ndarray:
        t = f / FPS
        if f < 108:
            img = self.shot1(f)
        elif f < 216:
            img = self.shot2(f)
        elif f < 300:
            img = self.shot3(f)
        elif f < 318:
            # TRANSITION 3->4: golden-light match dissolve (hatch glow -> ceiling grate rays)
            w = smoothstep(300, 317, f)
            a = self.shot3(f)
            b = self.shot4(f)
            img = a * (1.0 - w) + b * w
            bloom = math.sin(w * math.pi) ** 1.3
            screen_light(img, self.bloom_center, WARM_BGR, 0.30 * bloom)
        elif f < 432:
            img = self.shot4(f)
        elif f < 522:
            img = self.maproom_A(f)
        elif f < 540:
            # TRANSITION 5->6: locked-plate magical pose change as ceiling grate light floods in
            w = smoothstep(522, 539, f)
            a = self.maproom_A(f, opacity=1.0 - w)
            b = self.maproom_B(f, opacity=w)
            # BG cross-blend already differs (beams -> grate); blend full frames at matched camera
            img = a * (1.0 - w) + b * w
            bloom = math.sin(w * math.pi) ** 1.5
            F_mid = cam_forward(*self.cam_s56(f), 0.78)
            gg = warp_full(self.mr_grate_glow, F_mid, 1)
            screen_light(img, gg, WARM_BGR, 0.28 * bloom)
            screen_light(img, self.bloom_center, WARM_BGR, 0.10 * bloom)
        else:
            img = self.maproom_B(f)

        # Lens vignette + fine dither grain (prevents 8-bit dark-gradient banding)
        img *= self.vignette
        if f >= 1:
            gtile = self.grain_tiles[f % len(self.grain_tiles)]
            g = cv2.resize(gtile, (OUT_W, OUT_H), interpolation=cv2.INTER_NEAREST)[..., None]
            img += g * 1.15

        # Series outro: fade picture to black (26.50..27.15s) + minimal WARSAW FIVE end card
        if f >= 636:
            pic_fade = 1.0 - smoothstep(636, 658, f)
            img *= pic_fade

        full = np.zeros((FULL_H, FULL_W, 3), np.float32)
        full[BAR_TOP:BAR_TOP + OUT_H] = np.clip(img, 0.0, 255.0)
        if f >= 644:
            card_a = smoothstep(644, 660, f) * (1.0 - smoothstep(666, 671, f))
            full += self.end_card * card_a
        return np.clip(full, 0.0, 255.0).astype(np.uint8)


def radial_screen_mask() -> np.ndarray:
    yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
    d = np.sqrt(((xx - OUT_W * 0.45) / (OUT_W * 0.72)) ** 2 + ((yy - OUT_H * 0.5) / (OUT_H * 0.85)) ** 2)
    return (np.clip(1.0 - d, 0.0, 1.0) ** 1.2).astype(np.float32)


# Key frames for storyboard & QA (frame index -> label)
KEY_FRAMES = {
    24: "S1_open_establishing_1.00s",
    96: "S1_push_toward_tree_4.00s",
    132: "S2_matchcut_discovery_5.50s",
    200: "S2_knocks_parallax_8.33s",
    250: "S3_hatch_low_angle_10.42s",
    308: "T34_light_dissolve_mid_12.83s",
    330: "S4_crane_reveal_rays_13.75s",
    420: "S4_wide_maproom_full_17.50s",
    480: "S5_lantern_puppet_zosia_20.00s",
    531: "T56_magic_pose_mid_22.13s",
    585: "S6_map_glint_push_24.38s",
    632: "S6_final_hold_26.33s",
    663: "OUTRO_title_card_27.63s",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--previews", action="store_true")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--crf", type=int, default=16)
    args = ap.parse_args()

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    STORY_FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    prod = Production()

    if args.previews or not args.render:
        for f, label in KEY_FRAMES.items():
            fr = prod.frame(f)
            cv2.imwrite(str(PREVIEW_DIR / f"f{f:04d}_{label}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 94])
        print(f"Wrote {len(KEY_FRAMES)} QA preview frames to {PREVIEW_DIR}")

    if args.render:
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        silent_mp4 = RENDER_DIR / "warsaw_five_pokoj_map_1080p24_silent.mp4"
        final_mp4 = RENDER_DIR / "warsaw_five_pokoj_map_1080p24.mp4"
        wav = WORK / "audio/warsaw_five_maproom_score_and_foley_48k24.wav"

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
                cv2.imwrite(str(STORY_FRAMES_DIR / f"f{f:04d}_{KEY_FRAMES[f]}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 94])
            if (f + 1) % 48 == 0 or f == TOTAL_FRAMES - 1:
                el = time.time() - t0
                print(f"  rendered {f+1}/{TOTAL_FRAMES} frames ({(f+1)/FPS:.1f}s) | elapsed {el:.1f}s", flush=True)
        proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"ffmpeg exited with {rc}")

        # Mux original stereo score & foley (AAC 256k) — video stream copied losslessly
        mux_cmd = [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(silent_mp4), "-i", str(wav),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
            "-shortest", "-movflags", "+faststart",
            "-metadata", "title=WARSAW FIVE — Pokój map (Animation Test 01)",
            str(final_mp4),
        ]
        subprocess.run(mux_cmd, check=True)
        print(f"DONE in {time.time() - t0:.1f}s -> {final_mp4}")


if __name__ == "__main__":
    main()
