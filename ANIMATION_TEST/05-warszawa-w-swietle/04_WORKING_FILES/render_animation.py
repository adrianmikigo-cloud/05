#!/usr/bin/env python3
"""WARSAW FIVE — „Warszawa w świetle” (Test 05: czysty pokaz zoomów i przejść, 28,000 s / 672 kl.).

Bez fabuły, bez puppetów i bez nakładek cząsteczkowych: wyłącznie pełnoklatkowe ruchy kamery
(smootherstep push-in / pull-out / drift) oraz 9 zaprojektowanych przejść geometryczno-świetlnych
pomiędzy 10 planszami 1600×672, które nie wystąpiły w Testach 01–04. Zero modyfikacji oryginałów.

Rytm: 90 BPM = 16 klatek / beat. Początek każdego z 9 rozpuszczeń (16 kl.) co 64 klatki (1 takt 4/4):
  T12  f064–080  Zoom-through tunnelem (metro → ruchome schody) + radial blur + ciepły rozbłysk
  T23  f128–144  Luma-wipe światłem (taśma sufitowa → niebo i smuga „Patelni”)
  T34  f192–208  Match-zoom na PKiN (schody „Patelni” ↔ tarcza zegara z lotu ptaka, anchor_glide)
  T45  f256–272  Whip-pan L→R z overscanem i rozmyciem kierunkowym (bursztyn PKiN → magenta Pragi)
  T56  f320–336  Counter-zoom neon ↔ okno piekarni (anchor_glide + luma bloom magenta→bursztyn)
  T67  f384–400  Zasłona chłodnej mgły od dołu kadru (ulica → zasypane dachy Starego Miasta)
  T78  f448–464  Match-dissolve złotej mapy (stół na tarasie ↔ plan ulic pod wodą Wisły)
  T89  f512–528  Match na horyzoncie + pas zachodu (pastelowa mgła → ognisty zachód nad dachami)
  T910 f576–592  Zachód → świt: zoom handoff na słońcu (las anten ↔ czwórka na murku)

Użycie:
  .venv/bin/python render_animation.py --previews   # 19 klatek QA (10 solo + 9 środków przejść) + siatka
  .venv/bin/python render_animation.py --render     # 672 kl. + VUI BT.709 + AAC + 10 ref PNG (po 1/ujęcie)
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
TEST_DIR = ROOT / "ANIMATION_TEST/05-warszawa-w-swietle"
WORK = TEST_DIR / "04_WORKING_FILES"
RENDER_DIR = TEST_DIR / "05_RENDER"
PREVIEW_DIR = WORK / "previews"
REF_PNG_DIR = PREVIEW_DIR / "ref_png"
STORY_FRAMES_DIR = TEST_DIR / "03_STORYBOARD/frames"
SEL_DIR = TEST_DIR / "01_SOURCE_SELECTION"

OUT_W, OUT_H = 1920, 806
FULL_W, FULL_H = 1920, 1080
BAR_TOP = (FULL_H - OUT_H) // 2  # 137
SRC_W, SRC_H = 1600, 672
SCALE = OUT_W / SRC_W  # 1.2
FPS = 24
TOTAL_FRAMES = 672

WARM_BGR = np.array([0.30, 0.66, 1.00], np.float32)
GOLD_BGR = np.array([0.24, 0.76, 1.00], np.float32)
PEACH_BGR = np.array([0.56, 0.78, 1.00], np.float32)
COOL_BGR = np.array([0.96, 0.90, 0.80], np.float32)
NEON_BGR = np.array([0.92, 0.42, 0.96], np.float32)
WHITE_WARM_BGR = np.array([0.84, 0.93, 1.00], np.float32)

# (z0, tx0, ty0) -> (z1, tx1, ty1) over full span [f0, f1]
SHOTS = {
    "S1": {"src": "assets/img/keyframes/keyframe-21-metro-last-train-gone.png", "span": (0, 80),
           "cam": ((1.045, 825.0, 345.0), (1.155, 832.0, 325.0)), "anchor": (832.0, 290.0)},
    "S2": {"src": "assets/img/keyframes/keyframe-06-the-escalator.png", "span": (64, 144),
           "cam": ((1.085, 800.0, 355.0), (1.185, 800.0, 368.0)), "anchor": (800.0, 360.0)},
    "S3": {"src": "assets/img/keyframes/keyframe-24-steps-into-the-patelnia.png", "span": (128, 208),
           "cam": ((1.050, 825.0, 350.0), (1.150, 898.0, 322.0)), "anchor": (1002.0, 140.0)},
    "S4": {"src": "assets/img/keyframes/keyframe-04-the-clock-face.png", "span": (192, 272),
           "cam": ((1.170, 898.0, 368.0), (1.075, 850.0, 350.0)), "anchor": (900.0, 385.0)},
    "S5": {"src": "assets/img/locations/location-neon-courtyard-praga.png", "span": (256, 336),
           "cam": ((1.055, 790.0, 350.0), (1.170, 705.0, 332.0)), "anchor": (615.0, 315.0)},
    "S6": {"src": "assets/img/keyframes/keyframe-12-the-midnight-bakery.png", "span": (320, 400),
           "cam": ((1.155, 705.0, 345.0), (1.050, 795.0, 342.0)), "anchor": (605.0, 335.0)},
    "S7": {"src": "assets/img/keyframes/keyframe-07-the-first-snow.png", "span": (384, 464),
           "cam": ((1.125, 885.0, 370.0), (1.045, 805.0, 340.0)), "anchor": (1155.0, 535.0)},
    "S8": {"src": "assets/img/keyframes/keyframe-11-the-fog-on-the-vistula.png", "span": (448, 528),
           "cam": ((1.045, 825.0, 345.0), (1.130, 888.0, 362.0)), "anchor": (1180.0, 525.0)},
    "S9": {"src": "assets/img/keyframes/keyframe-09-the-antenna-forest.png", "span": (512, 592),
           "cam": ((1.045, 812.0, 345.0), (1.140, 896.0, 322.0)), "anchor": (1080.0, 300.0)},
    "S10": {"src": "assets/media/acts/act-3/act3-ep12-rooftop-dawn.png", "span": (576, 671),
            "cam": ((1.135, 892.0, 340.0), (1.045, 805.0, 336.0)), "anchor": (960.0, 280.0)},
}

TRANSITIONS = [
    ("T12", "S1", "S2", 64, 80, "zoom_through"),
    ("T23", "S2", "S3", 128, 144, "luma_wipe"),
    ("T34", "S3", "S4", 192, 208, "match_zoom"),
    ("T45", "S4", "S5", 256, 272, "whip_pan"),
    ("T56", "S5", "S6", 320, 336, "counter_zoom"),
    ("T67", "S6", "S7", 384, 400, "mist_veil"),
    ("T78", "S7", "S8", 448, 464, "map_match"),
    ("T89", "S8", "S9", 512, 528, "horizon_match"),
    ("T910", "S9", "S10", 576, 592, "sun_handoff"),
]

SOLO_CHECK = {"S1": 32, "S2": 104, "S3": 168, "S4": 232, "S5": 296, "S6": 360, "S7": 424, "S8": 488, "S9": 552, "S10": 614}
POSTER_FRAME = 584  # środek przejścia zachód->świt? nie: pełny, czysty kadr S10 na poster katalogu -> 614
POSTER_FRAME = 614


def smoothstep(e0: float, e1: float, x: float) -> float:
    if e1 == e0:
        return 1.0 if x >= e1 else 0.0
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def smoothstep_np(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def smootherstep(t: float) -> float:
    t = min(1.0, max(0.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def assert_cam_contained(shot: str, z: float, tx: float, ty: float) -> None:
    hx, hy = 800.0 / z, 336.0 / z
    if not (tx - hx >= -1e-6 and tx + hx <= 1600.0 + 1e-6 and ty - hy >= -1e-6 and ty + hy <= 672.0 + 1e-6):
        raise ValueError(f"{shot} camera leaves source: z={z:.4f} tx={tx:.2f} ty={ty:.2f}")


for _s, _d in SHOTS.items():
    for _k in _d["cam"]:
        assert_cam_contained(_s, *_k)


def cam_F(z: float, tx: float, ty: float) -> np.ndarray:
    """FORWARD affine 1600x672 -> 1920x806 (bez PAD, bo brak celów)."""
    a = SCALE * z
    ox = OUT_W / 2.0 - a * tx
    oy = OUT_H / 2.0 - a * ty
    return np.array([[a, 0.0, ox], [0.0, a, oy]], dtype=np.float32)


def project(F: np.ndarray, x: float, y: float) -> tuple[float, float]:
    return float(F[0, 0] * x + F[0, 2]), float(F[1, 1] * y + F[1, 2])


def screen_light(canvas: np.ndarray, mask: np.ndarray, color: np.ndarray, strength: float) -> None:
    if strength <= 0.0005:
        return
    eff = np.clip(mask * strength, 0.0, 0.88)[..., None] * color[None, None, :]
    canvas[:] = 255.0 - (255.0 - canvas) * (1.0 - eff)


def luma01(img: np.ndarray) -> np.ndarray:
    return (0.114 * img[..., 0] + 0.587 * img[..., 1] + 0.299 * img[..., 2]) / 255.0


def warp_screen(img: np.ndarray, M: np.ndarray) -> np.ndarray:
    return cv2.warpAffine(img, M.astype(np.float32), (OUT_W, OUT_H), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_REPLICATE)


def anchor_glide(img: np.ndarray, pt: tuple[float, float], target: tuple[float, float], bump: float,
                 min_zoom: float = 0.10) -> np.ndarray:
    """Przesuwa pt -> lerp(pt, target, bump) z dokładnie wyliczonym overscanem (zero czarnych brzegów)."""
    if bump <= 1e-5:
        return img
    dx = (target[0] - pt[0]) * bump
    dy = (target[1] - pt[1]) * bump
    # Po skali s wokół pt i przesunięciu (dx,dy) brzegi obrazu [0,W]x[0,H] muszą nadal pokrywać ekran:
    # pt_x*s + dx >= 0  =>  dx >= -pt_x*s (przesunięcie w prawo odsłania lewą krawędź o dx)
    # pt_x*(1-s) + dx <= 0 dla lewej krawędzi? Dokładniej: obraz po skali wokół pt ma lewy brzeg L = pt_x*(1-s)+dx,
    # prawy R = pt_x + (W-pt_x)*s + dx. Wymagamy L <= 0 i R >= W.
    need_x = max(dx / max(1.0, pt[0]), -dx / max(1.0, OUT_W - pt[0]))
    need_y = max(dy / max(1.0, pt[1]), -dy / max(1.0, OUT_H - pt[1]))
    s = 1.0 + max(min_zoom * bump, need_x, need_y) * 1.03
    M = np.array([
        [s, 0.0, pt[0] * (1.0 - s) + dx],
        [0.0, s, pt[1] * (1.0 - s) + dy],
    ], dtype=np.float32)
    return warp_screen(img, M)


def shift_with_overscan(img: np.ndarray, dx: float, dy: float) -> np.ndarray:
    if abs(dx) < 0.01 and abs(dy) < 0.01:
        return img
    sx = OUT_W / max(1.0, OUT_W - 2.0 * abs(dx))
    sy = OUT_H / max(1.0, OUT_H - 2.0 * abs(dy))
    s = max(1.0, sx, sy) * 1.02
    cx, cy = OUT_W / 2.0, OUT_H / 2.0
    M = np.array([
        [s, 0.0, cx * (1.0 - s) + dx],
        [0.0, s, cy * (1.0 - s) + dy],
    ], dtype=np.float32)
    return warp_screen(img, M)


def radial_zoom_blur(img: np.ndarray, vp: tuple[float, float], strength: float, taps: int = 5) -> np.ndarray:
    if strength <= 0.002:
        return img
    acc = np.zeros_like(img)
    weights = [0.34, 0.22, 0.18, 0.14, 0.12][:taps]
    for i, wgt in enumerate(weights):
        # skala > 1 oddala piksele od vp (przyspieszenie najazdu w głąb)
        s = 1.0 + strength * (i / max(1, taps - 1)) * 0.045
        M = np.array([[s, 0.0, vp[0] * (1.0 - s)], [0.0, s, vp[1] * (1.0 - s)]], dtype=np.float32)
        acc += warp_screen(img, M) * wgt
    return acc


def motion_blur_h(img: np.ndarray, k: int) -> np.ndarray:
    if k < 3:
        return img
    if k % 2 == 0:
        k += 1
    # separowalny filtr poziomy (szybki)
    return cv2.blur(img, (k, 1), borderType=cv2.BORDER_REPLICATE)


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

    draw_tracked("WARSAW FIVE", f_title, 464, 14.0, (238, 228, 210, 255))
    dr.line([(FULL_W / 2 - 110, 564), (FULL_W / 2 + 110, 564)], fill=(224, 160, 82, 220), width=2)
    draw_tracked("WARSZAWA W ŚWIETLE", f_sub, 586, 5.2, (192, 188, 184, 255))
    arr = np.asarray(im, dtype=np.float32)
    return arr[..., [2, 1, 0]] * (arr[..., 3:4] / 255.0)


class Showcase:
    def __init__(self):
        t0 = time.time()
        self.plates = {}
        for s, d in SHOTS.items():
            im = cv2.imread(str(ROOT / d["src"]), cv2.IMREAD_COLOR)
            assert im is not None and im.shape[:2] == (SRC_H, SRC_W), d["src"]
            self.plates[s] = im.astype(np.float32)

        yy, xx = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
        self.scr_x = xx / OUT_W
        self.scr_y = yy / OUT_H
        vd = np.sqrt(((xx - OUT_W * 0.5) / (OUT_W * 0.72)) ** 2 + ((yy - OUT_H * 0.5) / (OUT_H * 0.85)) ** 2)
        self.vignette = (1.0 - 0.09 * np.clip(vd, 0.0, 1.2) ** 1.7)[..., None].astype(np.float32)
        self.center_mask = (np.clip(1.0 - vd, 0.0, 1.0) ** 1.25).astype(np.float32)
        self.horizon_band = np.exp(-0.5 * ((self.scr_y - 0.43) / 0.13) ** 2).astype(np.float32)
        self.lower_right = (np.clip((self.scr_x - 0.35) / 0.65, 0, 1) * np.clip((self.scr_y - 0.35) / 0.65, 0, 1)).astype(np.float32)
        rng = np.random.default_rng(505)
        self.grain_tiles = [rng.standard_normal((FULL_H // 2, FULL_W // 2)).astype(np.float32) for _ in range(8)]
        self.end_card = make_end_card()
        print(f"Showcase ready in {time.time() - t0:.2f}s | 10 plates | 20/20 camera keys contained")

    def cam(self, shot: str, f: int):
        f0, f1 = SHOTS[shot]["span"]
        u = (f - f0) / max(1, (f1 - f0))
        e = smootherstep(u)
        (z0, tx0, ty0), (z1, tx1, ty1) = SHOTS[shot]["cam"]
        z, tx, ty = lerp(z0, z1, e), lerp(tx0, tx1, e), lerp(ty0, ty1, e)
        assert_cam_contained(shot, z, tx, ty)
        return z, tx, ty

    def render_shot(self, shot: str, f: int) -> tuple[np.ndarray, np.ndarray]:
        z, tx, ty = self.cam(shot, f)
        F = cam_F(z, tx, ty)
        img = cv2.warpAffine(self.plates[shot], F, (OUT_W, OUT_H), flags=cv2.INTER_CUBIC,
                             borderMode=cv2.BORDER_REPLICATE)
        return np.clip(img, 0.0, 255.0), F

    def blend_transition(self, kind: str, a: str, b: str, f: int, d0: int, d1: int) -> np.ndarray:
        f_mid = (d0 + d1) // 2
        u = (f - d0) / float(d1 - d0)
        w = smoothstep(0.0, 1.0, u)
        bump = math.sin(math.pi * min(1.0, max(0.0, u)))
        ia, Fa = self.render_shot(a, f)
        ib, Fb = self.render_shot(b, f)

        if kind == "zoom_through":
            _, Fa_m = self.render_shot(a, f_mid)
            _, Fb_m = self.render_shot(b, f_mid)
            pa = project(Fa_m, *SHOTS[a]["anchor"])
            pb = project(Fb_m, *SHOTS[b]["anchor"])
            C = ((pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5)
            ia = anchor_glide(ia, pa, C, bump, min_zoom=0.14)
            ib = anchor_glide(ib, pb, C, bump, min_zoom=0.14)
            wb = smoothstep(0.12, 0.92, u)
            out = ia * (1.0 - wb) + ib * wb
            out = radial_zoom_blur(out, C, strength=0.85 * (bump ** 1.4), taps=5)
            screen_light(out, self.center_mask, WARM_BGR, 0.20 * (bump ** 1.5))
            return out

        if kind in ("match_zoom", "counter_zoom", "map_match", "sun_handoff"):
            _, Fa_m = self.render_shot(a, f_mid)
            _, Fb_m = self.render_shot(b, f_mid)
            pa = project(Fa_m, *SHOTS[a]["anchor"])
            pb = project(Fb_m, *SHOTS[b]["anchor"])
            C = ((pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5)
            mz = 0.12 if kind in ("match_zoom", "sun_handoff") else 0.09
            ia = anchor_glide(ia, pa, C, bump, min_zoom=mz)
            ib = anchor_glide(ib, pb, C, bump, min_zoom=mz)
            if kind == "map_match":
                la, lb = luma01(ia), luma01(ib)
                wb = smoothstep_np(-0.2, 1.2, w + 0.45 * (lb - la))[..., None]
                out = ia * (1.0 - wb) + ib * wb
                screen_light(out, self.lower_right * 0.8 + self.center_mask * 0.2, GOLD_BGR, 0.22 * bump)
            else:
                out = ia * (1.0 - w) + ib * w
                col = GOLD_BGR if kind == "match_zoom" else (WARM_BGR if kind == "counter_zoom" else PEACH_BGR)
                amt = 0.22 if kind != "sun_handoff" else 0.30
                screen_light(out, self.center_mask, col, amt * (bump ** 1.3))
                if kind == "match_zoom":
                    out = radial_zoom_blur(out, C, strength=0.35 * bump, taps=3)
            return out

        if kind == "luma_wipe":
            la, lb = luma01(ia), luma01(ib)
            sweep = 1.0 - (0.55 * self.scr_x + 0.45 * self.scr_y)  # z góry-środka w prawy dół
            field = w * 1.35 - 0.175 + 0.50 * (lb - la) + 0.22 * (sweep - 0.5)
            wb = smoothstep_np(-0.18, 0.18, field)[..., None]
            out = ia * (1.0 - wb) + ib * wb
            hi = np.maximum(la, lb) ** 2.2
            screen_light(out, hi * 0.7 + self.center_mask * 0.3, GOLD_BGR, 0.24 * bump)
            return out

        if kind == "whip_pan":
            dx_a = -300.0 * smoothstep(0.0, 0.62, u)
            dx_b = 300.0 * (1.0 - smoothstep(0.38, 1.0, u))
            ia_s = shift_with_overscan(ia, dx_a, 0.0)
            ib_s = shift_with_overscan(ib, dx_b, 0.0)
            k = int(3 + 44 * (bump ** 0.9))
            ia_s = motion_blur_h(ia_s, k)
            ib_s = motion_blur_h(ib_s, k)
            # udział B rośnie, gdy B wjeżdża z prawej: ważone przestrzennie + czasowo
            spatial = np.clip(self.scr_x + (u - 0.5) * 1.6, 0.0, 1.0)
            wb_sp = smoothstep_np(0.15, 0.85, spatial)
            mix_t = smoothstep(0.25, 0.75, u)
            wb = np.clip((0.45 * w + 0.55 * wb_sp) * mix_t + w * (1.0 - mix_t), 0.0, 1.0)
            wb = wb[..., None]
            # dodatkowy wspólny overscan, by oba przesunięte obrazy zawsze pokrywały sumę wagową
            out = ia_s * (1.0 - wb) + ib_s * wb
            cover = 1.0 + 0.06 * bump
            M = np.array([[cover, 0.0, (OUT_W / 2) * (1 - cover)], [0.0, cover, (OUT_H / 2) * (1 - cover)]], np.float32)
            out = warp_screen(out, M)
            screen_light(out, self.scr_x, NEON_BGR, 0.12 * bump)
            screen_light(out, 1.0 - self.scr_x, GOLD_BGR, 0.12 * bump)
            return out

        if kind == "mist_veil":
            veil = smoothstep_np(0.0, 1.0, (self.scr_y - (1.25 - 1.55 * u)) * 2.0)
            wb = np.clip(0.35 * w + 0.65 * veil * smoothstep(0.0, 0.85, u), 0.0, 1.0)[..., None]
            out = ia * (1.0 - wb) + ib * wb
            screen_light(out, (1.0 - 0.35 * self.scr_y) * 0.6 + self.center_mask * 0.4, COOL_BGR, 0.20 * bump)
            return out

        if kind == "horizon_match":
            la, lb = luma01(ia), luma01(ib)
            field = w + 0.25 * (self.horizon_band - 0.4) + 0.25 * (lb - la)
            wb = smoothstep_np(0.05, 0.95, field)[..., None]
            out = ia * (1.0 - wb) + ib * wb
            screen_light(out, self.horizon_band * 0.8 + self.center_mask * 0.2, PEACH_BGR, 0.26 * bump)
            return out

        return ia * (1.0 - w) + ib * w

    def frame(self, f: int) -> np.ndarray:
        active = [s for s, d in SHOTS.items() if d["span"][0] <= f <= d["span"][1]]
        assert len(active) in (1, 2), (f, active)
        if len(active) == 1:
            img, _ = self.render_shot(active[0], f)
        else:
            a, b = active[0], active[1]
            tr = next(t for t in TRANSITIONS if t[1] == a and t[2] == b)
            img = self.blend_transition(tr[5], a, b, f, tr[3], tr[4])

        img *= self.vignette
        if f >= 1:
            g = cv2.resize(self.grain_tiles[f % len(self.grain_tiles)], (OUT_W, OUT_H),
                           interpolation=cv2.INTER_NEAREST)[..., None]
            img += g * 0.95

        if f < 10:
            img *= smoothstep(0, 10, f)
        if f >= 634:
            img *= 1.0 - smoothstep(634, 652, f)

        full = np.zeros((FULL_H, FULL_W, 3), np.float32)
        full[BAR_TOP:BAR_TOP + OUT_H] = np.clip(img, 0.0, 255.0)
        if f >= 644:
            card_a = smoothstep(644, 658, f) * (1.0 - smoothstep(667, 671, f))
            full += self.end_card * card_a
        out = np.clip(full, 0.0, 255.0).astype(np.uint8)
        out[:BAR_TOP] = 0
        out[BAR_TOP + OUT_H:] = 0
        return out


def qa_frames() -> list[tuple[int, str]]:
    items = []
    for s, f in SOLO_CHECK.items():
        items.append((f, f"{s}_solo"))
    for code, a, b, d0, d1, kind in TRANSITIONS:
        items.append(((d0 + d1) // 2, f"{code}_{kind}"))
    items.sort()
    return items


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--previews", action="store_true")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--crf", type=int, default=17)
    args = ap.parse_args()

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    STORY_FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    prod = Showcase()
    qas = qa_frames()

    if args.previews or not args.render:
        for old in PREVIEW_DIR.glob("f*.jpg"):
            old.unlink()
        thumbs = []
        for f, label in qas:
            fr = prod.frame(f)
            cv2.imwrite(str(PREVIEW_DIR / f"f{f:04d}_{label}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 95])
            th = cv2.resize(fr, (640, 360), interpolation=cv2.INTER_AREA)
            cv2.putText(th, f"f{f:03d} {label}", (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 235, 255), 1, cv2.LINE_AA)
            thumbs.append(th)
        while len(thumbs) % 4:
            thumbs.append(np.zeros_like(thumbs[0]))
        grid = np.vstack([np.hstack(thumbs[i:i + 4]) for i in range(0, len(thumbs), 4)])
        cv2.imwrite(str(PREVIEW_DIR / "qa_contact_grid.jpg"), grid, [cv2.IMWRITE_JPEG_QUALITY, 92])
        print(f"Wrote {len(qas)} QA frames + qa_contact_grid.jpg")

    if args.render:
        REF_PNG_DIR.mkdir(parents=True, exist_ok=True)
        for old in REF_PNG_DIR.glob("*.png"):
            old.unlink()
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        silent_mp4 = RENDER_DIR / "warsaw_five_warszawa_w_swietle_1080p24_silent.mp4"
        final_mp4 = RENDER_DIR / "warsaw_five_warszawa_w_swietle_1080p24.mp4"
        wav = WORK / "audio/warsaw_five_showcase_score_90bpm_48k24.wav"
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
        qa_set = dict(qas)
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(TOTAL_FRAMES):
            fr = prod.frame(f)
            proc.stdin.write(fr.tobytes())
            if f in qa_set:
                cv2.imwrite(str(STORY_FRAMES_DIR / f"f{f:04d}_{qa_set[f]}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 93])
            if f in SOLO_CHECK.values():
                cv2.imwrite(str(REF_PNG_DIR / f"f{f:04d}.png"), fr, [cv2.IMWRITE_PNG_COMPRESSION, 3])
            if f == POSTER_FRAME:
                cv2.imwrite(str(RENDER_DIR / "poster_warszawa_w_swietle.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 92])
            if (f + 1) % 96 == 0 or f == TOTAL_FRAMES - 1:
                print(f"  rendered {f+1}/{TOTAL_FRAMES} frames | elapsed {time.time() - t0:.1f}s", flush=True)
        proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"ffmpeg exited with {rc}")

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
            "-metadata", "title=WARSAW FIVE — Warszawa w świetle (Animation Test 05: Zoom & Transitions)",
            str(final_mp4),
        ], check=True)
        print(f"DONE in {time.time() - t0:.1f}s -> {final_mp4}")


if __name__ == "__main__":
    main()
