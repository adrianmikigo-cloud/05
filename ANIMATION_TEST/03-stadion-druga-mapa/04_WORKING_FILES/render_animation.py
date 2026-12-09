#!/usr/bin/env python3
"""WARSAW FIVE — „Druga mapa” / Stadion Narodowy (odc. 5, 8–10) — renderer testu animacji 03.

Renderuje ciągłe 28,000 s (672 klatek @ 24 fps) wyłącznie z 8 istniejących masterów projektu.
Bez generowania obrazu/wideo AI:
  - kamera multiplane 2.5D (push-in lotniczy, dolly do Bramy 7, wjazd w łuk tunelu, crane/pull-back
    nad balustradą, najazd boczny na Ninę i Antka, zbliżenie na mapę, odsłonięcie siatki ulic, świt),
  - separacja warstw „fringe-cel nad oryginalną planszą” (rekonstrukcja spoczynkowa MAE = 0/255),
  - sztywny puppet ramienia Wiktora z latarką (±1,0° wokół barku, snop zespolony z soczewką),
  - mikro-oddechy postaci ≤ 0,55 px w skali mastera (S4 i S6 zablokowane na podporze dłoni),
  - proceduralne FX 2D: fala świetlna biało-czerwonej fasady, migotanie świateł miasta, muszla Wisły,
    fale na mokrym betonie, drobiny kurzu w snopach, błysk pióra wzdłuż namalowanej ulicy na mapie,
    puls energii wzdłuż świetlnej siatki na posadzce, wskaźnik PLAY magnetofonu Niny, jaśniejący świt,
  - 5 rozpuszczeń motywowanych światłem na wspólnej osi + 2 twarde cięcia na zdarzeniach foley,
  - 1920×806 (2,381:1) w kontenerze 1920×1080 z letterboxem 137 px, H.264 High yuv420p BT.709 CRF 16,
    AAC-LC 48 kHz 256 kb/s, bez znaku wodnego (+ _silent.mp4).

Użycie:
  .venv/bin/python render_animation.py --previews   # klatki QA do obejrzenia przed pełnym renderem
  .venv/bin/python render_animation.py --render     # pełny render 672 klatek + mux audio + referencje PNG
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
TEST_DIR = ROOT / "ANIMATION_TEST/03-stadion-druga-mapa"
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
COOL_BGR = np.array([0.92, 0.86, 0.70], np.float32)
WHITE_WARM_BGR = np.array([0.80, 0.90, 1.00], np.float32)
DAWN_BGR = np.array([0.42, 0.70, 1.00], np.float32)
RED_GLOW_BGR = np.array([0.25, 0.32, 1.00], np.float32)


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
    """Tight-cropped uint8 layer with origin stored in PADDED master coordinates.

    Master BGR plate: unpadded (672,1600,3), ox=PAD, oy=PAD (cameras are proven to stay inside plate).
    RGBA fringe-cel:  cropped to alpha>0 bbox + 2px, ox=x0+PAD, oy=y0+PAD (zero alpha outside crop).
    Scalar mask:      float32 (672,1600) in 0..1, ox=PAD, oy=PAD.
    """

    def __init__(self, arr: np.ndarray, name: str = "", kind: str = "rgba", phase: float = 0.0,
                 breath_amp: float = 0.0, pivot: tuple[float, float] | None = None, sway_deg: float = 0.0):
        self.name = name
        self.kind = kind
        self.phase = phase
        self.breath_amp = breath_amp
        self.pivot = pivot
        self.sway_deg = sway_deg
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


def load_rgba(file_name: str, info: dict, breath_amp: float = 0.0) -> Cel:
    im = cv2.imread(str(LAY / file_name), cv2.IMREAD_UNCHANGED)
    if im is None:
        raise FileNotFoundError(file_name)
    piv = tuple(info["pivot"]) if info.get("pivot") else None
    return Cel(im, file_name, kind="rgba", phase=float(info.get("idle_phase") or 0.0),
               breath_amp=breath_amp, pivot=piv, sway_deg=float(info.get("sway_deg") or 0.0))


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
    """Warp scalar mask only over its screen bbox (rest is exact zero)."""
    Fc = local_F(cel, F)
    box = roi_box(cel, Fc, margin=1)
    if box is None:
        return np.zeros((OUT_H, OUT_W), np.float32)
    dx0, dy0, dx1, dy1 = box
    M = Fc.copy()
    M[0, 2] -= dx0
    M[1, 2] -= dy0
    sub = cv2.warpAffine(cel.data, M, (dx1 - dx0, dy1 - dy0), flags=cv2.INTER_LINEAR,
                         borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    out = np.zeros((OUT_H, OUT_W), np.float32)
    out[dy0:dy1, dx0:dx1] = sub
    return out


def put_plate(canvas: np.ndarray, cel: Cel, F: np.ndarray) -> None:
    M = local_F(cel, F)
    w = cv2.warpAffine(cel.data, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR,
                       borderMode=cv2.BORDER_REPLICATE)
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
class MoteSystem:
    def __init__(self, count: int, box: tuple[float, float, float, float], seed: int,
                 rise: float = -8.0, drift: float = 3.0, size_range=(1.0, 2.8), base_alpha=(0.06, 0.26)):
        rng = np.random.default_rng(seed)
        x0, y0, x1, y1 = box
        self.n = count
        self.box = box
        self.x = rng.uniform(x0, x1, count)
        self.y = rng.uniform(y0, y1, count)
        self.depth = rng.uniform(0.88, 1.0, count)
        self.size = rng.uniform(size_range[0], size_range[1], count)
        self.alpha = rng.uniform(base_alpha[0], base_alpha[1], count)
        self.phase = rng.uniform(0, 2 * np.pi, count)
        self.vx = rng.uniform(-drift, drift, count)
        self.rise = rng.uniform(min(rise * 0.5, rise * 1.5), max(rise * 0.5, rise * 1.5), count)
        self.tw = rng.uniform(0.6, 1.9, count)
        self.sprites = {}
        for r in (1.0, 1.6, 2.2, 3.0):
            R = int(math.ceil(r * 3))
            yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
            self.sprites[r] = np.exp(-(xx * xx + yy * yy) / (2.0 * (r * 0.78) ** 2)).astype(np.float32)

    def render_into(self, buf: np.ndarray, t: float, z: float, tx: float, ty: float, gain: float = 1.0) -> None:
        x0, y0, x1, y1 = self.box
        H = y1 - y0
        W = x1 - x0
        for i in range(self.n):
            p = float(self.depth[i])
            yy = y0 + ((self.y[i] - y0 + self.rise[i] * t) % H)
            xx = x0 + ((self.x[i] - x0 + self.vx[i] * t + 5.0 * math.sin(0.5 * t + self.phase[i])) % W)
            u, v = project(cam_forward(z, tx, ty, p), xx, yy)
            key = min(self.sprites.keys(), key=lambda k: abs(k - float(self.size[i])))
            spr = self.sprites[key]
            R = spr.shape[0] // 2
            iu, iv = int(round(u)), int(round(v))
            if iu < R or iu >= OUT_W - R or iv < R or iv >= OUT_H - R:
                continue
            tw = 0.55 + 0.45 * math.sin(t * float(self.tw[i]) + float(self.phase[i]))
            a = float(self.alpha[i]) * tw * gain
            sub = buf[iv - R:iv + R + 1, iu - R:iu + R + 1]
            np.maximum(sub, spr * a, out=sub)


class RippleSystem:
    def __init__(self, sites: list[tuple[float, float]], seed: int = 5):
        rng = np.random.default_rng(seed)
        self.items = [(x, y, rng.uniform(0.8, 1.4), rng.uniform(0, 1.0), rng.uniform(8, 18)) for (x, y) in sites]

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
            alpha = (1.0 - u) ** 1.8 * 0.14 * gain
            cv2.ellipse(buf, (int(px), int(py)), (max(1, int(r)), max(1, int(r * 0.28))),
                        0, 0, 360, float(alpha), 1, cv2.LINE_AA)
        screen_light(canvas, buf, COOL_BGR, 1.0)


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
    return Cel(cv2.GaussianBlur(lateral * axial, (0, 0), 3.0), "flash_cone", kind="mask")


def radial_screen_mask() -> np.ndarray:
    yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
    d = np.sqrt(((xx - OUT_W * 0.5) / (OUT_W * 0.70)) ** 2 + ((yy - OUT_H * 0.5) / (OUT_H * 0.82)) ** 2)
    return (np.clip(1.0 - d, 0.0, 1.0) ** 1.25).astype(np.float32)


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
    draw_tracked("ODC. 5, 8–10 · DRUGA MAPA", f_sub, 586, 4.6, (184, 186, 192, 255))
    arr = np.asarray(im, dtype=np.float32)
    return arr[..., [2, 1, 0]] * (arr[..., 3:4] / 255.0)


# ---------------------------------------------------------------------------
# Shot schedule (frame-accurate, continuous camera curves across dissolves)
# ---------------------------------------------------------------------------
# shot: (first contributing frame, last contributing frame, dissolve_in, dissolve_out)
SCHEDULE = {
    "S1": {"span": (0, 85), "din": None, "dout": None},
    "S2": {"span": (86, 169), "din": None, "dout": (154, 169)},
    "S3": {"span": (154, 256), "din": (154, 169), "dout": (239, 256)},
    "S4": {"span": (239, 330), "din": (239, 256), "dout": None},
    "S5": {"span": (331, 427), "din": None, "dout": (412, 427)},
    "S6": {"span": (412, 511), "din": (412, 427), "dout": (494, 511)},
    "S7": {"span": (494, 589), "din": (494, 511), "dout": (576, 589)},
    "S8": {"span": (576, 671), "din": (576, 589), "dout": None},
}

KEY_FRAMES = {
    18: "S1_aerial_vistula_night_0.75s",
    76: "S1_push_stadium_bowl_3.17s",
    96: "S2_gate7_facade_wave_4.00s",
    150: "S2_gate7_door_glow_6.25s",
    162: "T23_door_to_tunnel_dissolve_6.75s",
    214: "S3_tunnel_arch_push_8.92s",
    248: "T34_arch_to_bowl_bloom_10.33s",
    296: "S4_balustrade_crane_reveal_12.33s",
    372: "S5_nina_antek_track41_15.50s",
    420: "T56_rewind_to_map_17.50s",
    466: "S6_map_pen_glint_flashlight_19.42s",
    502: "T67_map_to_floor_grid_20.92s",
    548: "S7_floor_street_network_22.83s",
    582: "T78_night_to_dawn_24.25s",
    624: "S8_dawn_pitch_skyline_26.00s",
    662: "OUTRO_title_card_27.58s",
}

COLOR_CHECK_FRAMES = [18, 150, 296, 372, 466, 548, 624]


class Production:
    def __init__(self):
        t0 = time.time()
        self.meta = json.loads((LAY / "stadium_layers_meta.json").read_text(encoding="utf-8"))
        self.env = self.meta["camera_envelopes"]
        self.anchors = self.meta["anchors"]
        self.plates = {s: load_bgr(rel, f"{s}_plate") for s, rel in self.meta["sources"].items()}

        # Group cels by shot in exact back-to-front draw order (matches prepare_layers_stadium.py)
        order = [
            "S2_k1_ponytail", "S2_k2_tube", "S2_k3_bag", "S2_k4_boy",
            "S3_k1_beanie", "S3_k2_parka", "S3_k3_mila", "S3_k4_nina", "S3_k5_kuba",
            "S4_k1_beanie_denim", "S4_k2_parka", "S4_k3_mila", "S4_k4_nina", "S4_k5_kuba", "S4_balustrade",
            "S5_nina", "S5_antek",
            "S6_group_map", "S6_fg_wiktor_body", "S6_fg_wiktor_arm",
            "S7_p1_puffer", "S7_p2_denim", "S7_zosia", "S7_antek", "S7_p5_coat", "S7_p6_hoodie",
            "S8_b1", "S8_nina", "S8_zosia", "S8_antek", "S8_kuba",
        ]
        self.cels: dict[str, list[tuple[Cel, float]]] = {s: [] for s in SCHEDULE}
        for name in order:
            info = self.meta["layers"][name]
            shot = info["shot"]
            amp = 0.0
            if shot in ("S2", "S3", "S7", "S8"):
                amp = 0.50
            elif shot == "S5":
                amp = 0.35
            cel = load_rgba(info["file"], info, breath_amp=amp)
            self.cels[shot].append((cel, float(info["p"])))

        # FX masks
        self.m = {
            "S1_city": load_mask("S1_city_lights.npy"),
            "S1_bowl": load_mask("S1_bowl_glow.npy"),
            "S1_river": load_mask("S1_river.npy"),
            "S2_facade": load_mask("S2_facade.npy"),
            "S2_door": load_mask("S2_door_glow.npy"),
            "S3_arch": load_mask("S3_arch.npy"),
            "S3_rays": radial_mask_cel(800, 292, 520, 250, 1.5),
            "S4_pitch": load_mask("S4_pitch_glow.npy"),
            "S4_tubeL": radial_mask_cel(80, 45, 130, 45, 1.4),
            "S4_tubeR": radial_mask_cel(1510, 55, 130, 45, 1.4),
            "S5_flood": load_mask("S5_floodlight.npy"),
            "S6_map": load_mask("S6_map_glow.npy"),
            "S6_cone": cone_mask_cel((486, 326), (835, 505), spread=0.30, length=430),
            "S6_lens": radial_mask_cel(486, 326, 26, 26, 1.3),
            "S7_lines": load_mask("S7_floor_lines.npy"),
            "S8_specks": load_mask("S8_city_specks.npy"),
            "S8_dawn": radial_mask_cel(795, 245, 540, 175, 1.5),
        }

        # S7 spatial phase field for travelling energy wave along painted floor lines
        yy_s, xx_s = np.mgrid[0:SRC_H, 0:SRC_W].astype(np.float32)
        dist = np.sqrt(((xx_s - 790.0) / 480.0) ** 2 + ((yy_s - 480.0) / 210.0) ** 2)
        self.s7_dist_idx = np.clip((dist * 255.0), 0, 255).astype(np.uint8)
        self.s7_lut_t = np.linspace(0, 2 * np.pi, 256, endpoint=False, dtype=np.float32)

        # Densified map street path (Catmull-Rom through painted line anchors)
        pts = np.array(self.anchors["S6"]["map_street_path"], np.float64)
        dense = []
        ext = np.vstack([pts[0], pts, pts[-1]])
        for i in range(1, len(ext) - 2):
            p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
            for s in np.linspace(0, 1, 24, endpoint=False):
                q = 0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s
                           + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s)
                dense.append(q)
        dense.append(pts[-1])
        self.map_path = np.array(dense, np.float64)
        seg = np.linalg.norm(np.diff(self.map_path, axis=0), axis=1)
        self.map_s = np.concatenate([[0.0], np.cumsum(seg)])
        self.map_s /= self.map_s[-1]
        R = 9
        gy, gx = np.mgrid[-R:R + 1, -R:R + 1]
        self.glint_spr = np.exp(-(gx * gx + gy * gy) / (2.0 * 2.4 ** 2)).astype(np.float32)
        self.rec_spr = np.exp(-(gx * gx + gy * gy) / (2.0 * 1.7 ** 2)).astype(np.float32)

        # Particles & ripples per shot
        rng = np.random.default_rng(77)
        self.motes = {
            "S1": MoteSystem(24, (300, 140, 1500, 560), seed=101, rise=-2.0, drift=5.0, base_alpha=(0.03, 0.12)),
            "S2": MoteSystem(28, (250, 180, 1350, 580), seed=102, rise=-4.0, drift=4.0, base_alpha=(0.04, 0.18)),
            "S3": MoteSystem(44, (560, 220, 1040, 520), seed=103, rise=-7.0, drift=3.0, base_alpha=(0.06, 0.28)),
            "S4": MoteSystem(30, (300, 150, 1300, 395), seed=104, rise=-6.0, drift=3.0, base_alpha=(0.04, 0.18)),
            "S5": MoteSystem(24, (100, 120, 1300, 480), seed=105, rise=-4.0, drift=2.5, base_alpha=(0.03, 0.15)),
            "S6": MoteSystem(30, (480, 280, 1000, 560), seed=106, rise=-6.0, drift=2.5, base_alpha=(0.05, 0.22)),
            "S7": MoteSystem(44, (200, 360, 1400, 640), seed=107, rise=-20.0, drift=3.0, base_alpha=(0.06, 0.28)),
            "S8": MoteSystem(28, (100, 300, 1500, 620), seed=108, rise=-2.0, drift=7.0, base_alpha=(0.03, 0.14)),
        }
        self.ripples = {
            "S2": RippleSystem(list(zip(rng.uniform(350, 1250, 10), rng.uniform(545, 655, 10))), seed=12),
            "S3": RippleSystem(list(zip(rng.uniform(500, 1100, 10), rng.uniform(530, 650, 10))), seed=13),
        }

        # Screen-space helpers
        yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
        self.scr_x = xx / OUT_W
        self.scr_y = yy / OUT_H
        vd = np.sqrt(((xx - OUT_W * 0.5) / (OUT_W * 0.70)) ** 2 + ((yy - OUT_H * 0.5) / (OUT_H * 0.82)) ** 2)
        self.vignette = (1.0 - 0.12 * np.clip(vd, 0.0, 1.2) ** 1.6)[..., None].astype(np.float32)
        self.bloom_center = radial_screen_mask()
        phase_small = rng.uniform(0, 2 * np.pi, (28, 64)).astype(np.float32)
        self.twinkle_phase = cv2.resize(phase_small, (OUT_W, OUT_H), interpolation=cv2.INTER_CUBIC)
        self.grain_tiles = [(rng.standard_normal((FULL_H // 2, FULL_W // 2)).astype(np.float32)) for _ in range(8)]
        self.end_card = make_end_card()

        self.regression_ok = self._self_test()
        print(f"Production ready in {time.time() - t0:.2f}s | ROI-vs-full warp max diff = {self.regression_ok:.5f}/255")

    def _self_test(self) -> float:
        """Playbook regression #1: fast ROI over_cel must match full-frame warp+blend."""
        cel, p = self.cels["S6"][2]  # rotated flashlight arm cel
        z, tx, ty = 1.15, 890.0, 364.0
        F = cam_forward(z, tx, ty, p, rot=(305.0, 24.0, 0.8))
        bg = np.full((OUT_H, OUT_W, 3), 120.0, np.float32)
        c_roi = bg.copy()
        over_cel(c_roi, cel, F)
        M = local_F(cel, F)
        w = cv2.warpAffine(cel.data, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR,
                           borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        a = w[..., 3:4].astype(np.float32) / 255.0
        c_full = bg * (1.0 - a) + w[..., :3].astype(np.float32) * a
        err = float(np.abs(c_roi - c_full).max())
        assert err < 0.05, f"ROI warp mismatch: {err}"
        return err

    def cam(self, shot: str, f: int) -> tuple[float, float, float, float]:
        f0, f1 = SCHEDULE[shot]["span"]
        u = (f - f0) / max(1, (f1 - f0))
        e = u * u * (3.0 - 2.0 * u)
        (z0, tx0, ty0), (z1, tx1, ty1) = self.env[shot]["zs"]
        z, tx, ty = lerp(z0, z1, e), lerp(tx0, tx1, e), lerp(ty0, ty1, e)
        assert_cam_contained(shot, z, tx, ty)
        return z, tx, ty, float(self.env[shot]["bg_p"])

    def _composite_base(self, shot: str, f: int) -> tuple[np.ndarray, float, float, float, float, np.ndarray, dict[str, np.ndarray]]:
        z, tx, ty, bg_p = self.cam(shot, f)
        t_local = (f - SCHEDULE[shot]["span"][0]) / FPS
        canvas = np.empty((OUT_H, OUT_W, 3), np.float32)
        F_bg = cam_forward(z, tx, ty, bg_p)
        put_plate(canvas, self.plates[shot], F_bg)
        Fs = {}
        for cel, p in self.cels[shot]:
            edy = 0.0
            rot = None
            if cel.breath_amp > 0:
                edy = cel.breath_amp * math.sin(2.0 * math.pi * 0.28 * t_local + cel.phase)
            if cel.pivot is not None and cel.sway_deg > 0:
                ang = cel.sway_deg * math.sin(2.0 * math.pi * 0.22 * t_local + 0.4)
                rot = (cel.pivot[0], cel.pivot[1], ang)
            F = cam_forward(z, tx, ty, p, extra_dy=edy, rot=rot)
            over_cel(canvas, cel, F)
            Fs[cel.name] = F
        return canvas, z, tx, ty, bg_p, F_bg, Fs

    def render_shot(self, shot: str, f: int) -> np.ndarray:
        t_abs = f / FPS
        canvas, z, tx, ty, bg_p, F_bg, Fs = self._composite_base(shot, f)
        t_local = (f - SCHEDULE[shot]["span"][0]) / FPS

        if shot == "S1":
            tw = 0.82 + 0.18 * np.sin(2.0 * np.pi * 0.65 * t_local + self.twinkle_phase)
            screen_light(canvas, warp_mask(self.m["S1_city"], F_bg) * tw, GOLD_BGR, 0.16)
            bowl_p = 0.5 + 0.5 * math.sin(2.0 * math.pi * 0.30 * t_local)
            screen_light(canvas, warp_mask(self.m["S1_bowl"], F_bg), RED_GLOW_BGR, 0.05 + 0.035 * bowl_p)
            shimmer = 0.55 + 0.45 * np.sin(2.0 * np.pi * 0.85 * t_local + self.scr_y * 28.0 + self.scr_x * 6.0)
            screen_light(canvas, warp_mask(self.m["S1_river"], F_bg) * shimmer, GOLD_BGR, 0.11)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S1"].render_into(buf, t_local, z, tx, ty, gain=0.5)
            screen_light(canvas, buf, COOL_BGR, 0.8)

        elif shot == "S2":
            # Red-white facade illumination wave sweeping slowly across the weave
            wave = 0.5 + 0.5 * np.sin(self.scr_x * 9.0 - 2.0 * np.pi * 0.24 * t_local)
            fac = warp_mask(self.m["S2_facade"], F_bg)
            screen_light(canvas, fac * wave, WHITE_WARM_BGR, 0.11)
            door_swell = smoothstep(5.2, 6.8, t_abs)
            door = warp_mask(self.m["S2_door"], F_bg)
            screen_light(canvas, door, WARM_BGR, 0.08 + 0.04 * math.sin(2.0 * math.pi * 0.5 * t_local) + 0.26 * door_swell)
            self.ripples["S2"].apply(canvas, t_local, F_bg, gain=0.35)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S2"].render_into(buf, t_local, z, tx, ty, gain=0.55)
            screen_light(canvas, buf, GOLD_BGR, 0.9)

        elif shot == "S3":
            arch_ramp = smoothstep(8.6, 10.4, t_abs)
            arch = warp_mask(self.m["S3_arch"], F_bg)
            screen_light(canvas, arch, WARM_BGR, 0.06 + 0.03 * math.sin(2.0 * math.pi * 0.4 * t_local) + 0.34 * arch_ramp)
            rays = warp_mask(self.m["S3_rays"], F_bg)
            screen_light(canvas, rays, GOLD_BGR, 0.045 + 0.025 * math.sin(2.0 * math.pi * 0.55 * t_local + 1.0))
            self.ripples["S3"].apply(canvas, t_local, F_bg, gain=0.40)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S3"].render_into(buf, t_local, z, tx, ty, gain=0.75)
            screen_light(canvas, buf, GOLD_BGR, 1.0)

        elif shot == "S4":
            settle = math.exp(-0.5 * ((t_abs - 10.33) / 0.48) ** 2)
            screen_light(canvas, warp_mask(self.m["S4_pitch"], F_bg), GOLD_BGR,
                         0.045 + 0.02 * math.sin(2.0 * math.pi * 0.3 * t_local) + 0.24 * settle)
            fl = 0.03 + 0.025 * math.exp(-0.5 * ((t_local - 0.45) / 0.12) ** 2) * (0.5 + 0.5 * math.sin(95.0 * t_local))
            screen_light(canvas, warp_mask(self.m["S4_tubeL"], F_bg), COOL_BGR, fl)
            screen_light(canvas, warp_mask(self.m["S4_tubeR"], F_bg), COOL_BGR, fl * 0.9)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S4"].render_into(buf, t_local, z, tx, ty, gain=0.55)
            screen_light(canvas, buf, GOLD_BGR, 0.8)

        elif shot == "S5":
            screen_light(canvas, warp_mask(self.m["S5_flood"], F_bg), COOL_BGR,
                         0.07 + 0.02 * math.sin(2.0 * math.pi * 0.5 * t_local))
            # Tape REC/PLAY indicator at Nina's hands: ON 13.85..17.25s (STOP click at 17.25s)
            if 13.85 <= t_abs < 17.25:
                F_nina = Fs["S5_nina.png"]
                u, v = project(F_nina, 935.0, 405.0)
                iu, iv = int(round(u)), int(round(v))
                R = self.rec_spr.shape[0] // 2
                if R <= iu < OUT_W - R and R <= iv < OUT_H - R:
                    pulse = 0.18 + 0.10 * (0.5 + 0.5 * math.sin(2.0 * math.pi * 1.2 * t_local))
                    sub = np.zeros((OUT_H, OUT_W), np.float32)
                    sub[iv - R:iv + R + 1, iu - R:iu + R + 1] = self.rec_spr * pulse
                    screen_light(canvas, sub, RED_GLOW_BGR, 1.0)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S5"].render_into(buf, t_local, z, tx, ty, gain=0.45)
            screen_light(canvas, buf, COOL_BGR, 0.8)

        elif shot == "S6":
            F_arm = Fs["S6_fg_wiktor_arm.png"]
            F_grp = Fs["S6_group_map.png"]
            screen_light(canvas, warp_mask(self.m["S6_cone"], F_arm), WARM_BGR,
                         0.10 + 0.018 * math.sin(2.0 * math.pi * 0.9 * t_local))
            screen_light(canvas, warp_mask(self.m["S6_lens"], F_arm), GOLD_BGR, 0.22)
            # Pen-trace glint travelling along the painted street on the map (1.0..3.8s local)
            prog = smoothstep(1.0, 3.8, t_local)
            bloom67 = math.exp(-0.5 * ((t_abs - 20.92) / 0.45) ** 2)
            screen_light(canvas, warp_mask(self.m["S6_map"], F_grp), WHITE_WARM_BGR,
                         0.06 + 0.10 * prog + 0.24 * bloom67)
            if 0.9 <= t_local <= 4.2:
                buf = np.zeros((OUT_H, OUT_W), np.float32)
                R = self.glint_spr.shape[0] // 2
                for k in range(len(self.map_path)):
                    s = float(self.map_s[k])
                    lag = prog - s
                    if -0.02 <= lag <= 0.22:
                        inten = (1.0 - max(0.0, lag) / 0.22) ** 1.6
                        inten *= smoothstep(0.9, 1.15, t_local) * (1.0 - smoothstep(3.8, 4.2, t_local))
                        x, y = self.map_path[k]
                        u, v = project(F_grp, float(x), float(y))
                        iu, iv = int(round(u)), int(round(v))
                        if R <= iu < OUT_W - R and R <= iv < OUT_H - R:
                            sub = buf[iv - R:iv + R + 1, iu - R:iu + R + 1]
                            np.maximum(sub, self.glint_spr * (0.34 * inten), out=sub)
                screen_light(canvas, buf, WHITE_WARM_BGR, 1.0)
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S6"].render_into(buf, t_local, z, tx, ty, gain=0.65)
            screen_light(canvas, buf, GOLD_BGR, 0.9)

        elif shot == "S7":
            # Travelling radial energy wave through painted warm/cool street lines (LUT phase lookup)
            shift = int((t_local * 95.0) % 256)
            lut = np.roll(0.5 + 0.5 * np.cos(np.arange(256, dtype=np.float32) * (6.0 * np.pi / 256.0)), shift)
            pulse_src = lut[self.s7_dist_idx].astype(np.float32)
            lines = warp_mask(self.m["S7_lines"], F_bg)
            lines_pulse = warp_mask(Cel(self.m["S7_lines"].data * pulse_src, "tmp", kind="mask"), F_bg)
            flash_in = math.exp(-0.5 * ((t_abs - 20.92) / 0.42) ** 2)
            screen_light(canvas, lines, GOLD_BGR, 0.08 + 0.20 * flash_in)
            screen_light(canvas, lines_pulse, GOLD_BGR, 0.16)
            # Two soft perspective rings expanding across the wet floor
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            sc = SCALE * (1.0 + (z - 1.0) * bg_p)
            cx, cy = project(F_bg, 790.0, 480.0)
            for t0 in (0.45, 1.95):
                age = t_local - t0
                if 0.0 <= age <= 1.6:
                    r = (18.0 + age * 230.0) * sc
                    al = (1.0 - age / 1.6) ** 1.8 * 0.14
                    cv2.ellipse(buf, (int(cx), int(cy)), (max(1, int(r)), max(1, int(r * 0.34))),
                                0, 0, 360, float(al), 2, cv2.LINE_AA)
            self.motes["S7"].render_into(buf, t_local, z, tx, ty, gain=0.75)
            screen_light(canvas, buf, GOLD_BGR, 1.0)

        elif shot == "S8":
            dawn_rise = smoothstep(0.0, 3.0, t_local)
            screen_light(canvas, warp_mask(self.m["S8_dawn"], F_bg), DAWN_BGR, 0.05 + 0.11 * dawn_rise)
            tw = 0.80 + 0.20 * np.sin(2.0 * np.pi * 0.8 * t_local + self.twinkle_phase)
            screen_light(canvas, warp_mask(self.m["S8_specks"], F_bg) * tw, GOLD_BGR, 0.16 * (1.0 - dawn_rise))
            buf = np.zeros((OUT_H, OUT_W), np.float32)
            self.motes["S8"].render_into(buf, t_local, z, tx, ty, gain=0.45)
            screen_light(canvas, buf, DAWN_BGR, 0.8)

        return canvas

    def frame(self, f: int) -> np.ndarray:
        # Determine active shot(s); exactly one or two shots contribute at any frame
        active = []
        for s, sc in SCHEDULE.items():
            f0, f1 = sc["span"]
            if f0 <= f <= f1:
                active.append(s)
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
                screen_light(img, self.bloom_center, WARM_BGR, 0.20 * bloom)
            elif (a, b) == ("S3", "S4"):
                screen_light(img, self.bloom_center, GOLD_BGR, 0.26 * bloom)
            elif (a, b) == ("S5", "S6"):
                screen_light(img, self.bloom_center, WARM_BGR, 0.14 * bloom)
            elif (a, b) == ("S6", "S7"):
                screen_light(img, self.bloom_center, WHITE_WARM_BGR, 0.18 * bloom)
            elif (a, b) == ("S7", "S8"):
                # Night floor glow rises into the dawn sky
                vert = np.clip(1.0 - np.abs(self.scr_y - (0.85 - 0.55 * w)) * 1.6, 0.0, 1.0) ** 1.5
                screen_light(img, vert.astype(np.float32), DAWN_BGR, 0.16 * bloom)

        # Finishing: gentle vignette + fine dither grain against 8-bit gradient banding
        img *= self.vignette
        if f >= 1:
            g = cv2.resize(self.grain_tiles[f % len(self.grain_tiles)], (OUT_W, OUT_H),
                           interpolation=cv2.INTER_NEAREST)[..., None]
            img += g * 1.10

        # Opening fade-in (12 frames) & closing picture fade before end card
        if f < 12:
            img *= smoothstep(0, 12, f)
        if f >= 634:
            img *= 1.0 - smoothstep(634, 652, f)

        full = np.zeros((FULL_H, FULL_W, 3), np.float32)
        full[BAR_TOP:BAR_TOP + OUT_H] = np.clip(img, 0.0, 255.0)
        if f >= 644:
            card_a = smoothstep(644, 660, f) * (1.0 - smoothstep(666, 671, f))
            full += self.end_card * card_a
        out = np.clip(full, 0.0, 255.0).astype(np.uint8)
        out[:BAR_TOP] = 0
        out[BAR_TOP + OUT_H:] = 0
        return out


def main() -> None:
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
        for old in PREVIEW_DIR.glob("f*.jpg"):
            old.unlink()
        for f, label in KEY_FRAMES.items():
            fr = prod.frame(f)
            cv2.imwrite(str(PREVIEW_DIR / f"f{f:04d}_{label}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 95])
        # Contact grid of all 16 QA stills for fast visual review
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
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        silent_mp4 = RENDER_DIR / "warsaw_five_stadion_druga_mapa_1080p24_silent.mp4"
        final_mp4 = RENDER_DIR / "warsaw_five_stadion_druga_mapa_1080p24.mp4"
        wav = WORK / "audio/warsaw_five_stadion_score_and_foley_48k24.wav"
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
            if f == 466:
                cv2.imwrite(str(RENDER_DIR / "poster_stadion_druga_mapa.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 90])
            if (f + 1) % 48 == 0 or f == TOTAL_FRAMES - 1:
                el = time.time() - t0
                print(f"  rendered {f+1}/{TOTAL_FRAMES} frames ({(f+1)/FPS:.2f}s) | elapsed {el:.1f}s", flush=True)
        proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"ffmpeg exited with {rc}")

        # Embed full BT.709 triplet into H.264 SPS VUI as well as MP4 colr atom (lossless bitstream edit;
        # libx264 CLI container flags alone leave VUI transfer/matrix 'unknown' in some players).
        vui_tmp = silent_mp4.with_name(silent_mp4.stem + "_vui.mp4")
        subprocess.run([
            ff, "-hide_banner", "-loglevel", "error", "-y", "-i", str(silent_mp4),
            "-map", "0:v:0", "-c:v", "copy",
            "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-movflags", "+faststart", str(vui_tmp),
        ], check=True)
        vui_tmp.replace(silent_mp4)

        mux_cmd = [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(silent_mp4), "-i", str(wav),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-shortest", "-movflags", "+faststart",
            "-metadata", "title=WARSAW FIVE — Druga mapa / Stadion Narodowy (Animation Test 03)",
            str(final_mp4),
        ]
        subprocess.run(mux_cmd, check=True)
        print(f"DONE in {time.time() - t0:.1f}s -> {final_mp4}")


if __name__ == "__main__":
    main()
