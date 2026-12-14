#!/usr/bin/env python3
"""Build five additional PARTNERZY poster variants with distinct FX treatments.

All five use the saved real Reksio cutout and the three transparent company
logos. Each effect is a separate RGBA layer; no wording such as PROMO / 01 is
rendered into the posters.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
sys.path.insert(0, str(ROOT / "05-WORKFLOWS"))
import build_test_poster as base  # shared, reviewed cutout/logo/type workflow

W, H = base.W, base.H
POSTERS = ROOT / "01-FINAL-POSTERS"
CUTOUTS = ROOT / "02-ATHLETE-CUTOUTS"
LOGOS = ROOT / "03-SPONSOR-LOGOS"
EFFECTS = ROOT / "04-TRANSPARENT-EFFECTS"
VARIANT_LAYERS = EFFECTS / "VARIANTS"
PREVIEWS = ROOT / "06-PREVIEWS"

VARIANTS = [
    {
        "id": "02", "slug": "ELECTRIC-LIGHTNING", "name": "Elektryczne łuki",
        "description": "Rozgałęzione czerwono-białe błyskawice spinające trzy znaki.",
        "top": (6, 8, 16), "bottom": (22, 5, 12), "glow": (87, 10, 29),
        "accent": (244, 50, 45), "rim": (255, 61, 45), "seed": 2202,
    },
    {
        "id": "03", "slug": "SMOKE-RIBBON", "name": "Wstęgi dymu",
        "description": "Miękkie, wirujące pasma mgły łączą logotypy bez ostrych błysków.",
        "top": (7, 9, 16), "bottom": (14, 12, 23), "glow": (47, 48, 70),
        "accent": (164, 174, 198), "rim": (166, 180, 207), "seed": 3303,
    },
    {
        "id": "04", "slug": "EMBER-FIRE", "name": "Żar i iskry",
        "description": "Gorące smugi płomieni i unoszący się żar prowadzą wzrok między znakami.",
        "top": (7, 7, 11), "bottom": (26, 9, 4), "glow": (94, 26, 4),
        "accent": (255, 112, 35), "rim": (255, 91, 28), "seed": 4404,
    },
    {
        "id": "05", "slug": "ICE-ARC", "name": "Lodowy łuk",
        "description": "Chłodne, krystaliczne linie i szronowy blask łączą trzy logotypy.",
        "top": (5, 10, 19), "bottom": (5, 17, 27), "glow": (9, 71, 100),
        "accent": (76, 211, 239), "rim": (93, 220, 245), "seed": 5505,
    },
    {
        "id": "06", "slug": "GOLD-SPOTLIGHT", "name": "Złote reflektory",
        "description": "Wolumetryczne snopy światła, pył i subtelne złote flary tworzą kinowy układ.",
        "top": (7, 8, 12), "bottom": (18, 13, 7), "glow": (93, 61, 16),
        "accent": (239, 190, 96), "rim": (247, 207, 121), "seed": 6606,
    },
]

# Shared background-logo centers, matching LOGO-TRIAD-TEST-01.png.
NODES = [(172, 497), (908, 497), (540, 1618)]
LINKS = [
    base.bezier_curve(NODES[0], (280, 314), (800, 314), NODES[1], 180),
    base.bezier_curve(NODES[0], (28, 755), (170, 1290), NODES[2], 180),
    base.bezier_curve(NODES[1], (1052, 755), (910, 1290), NODES[2], 180),
]


def rgba_canvas() -> Image.Image:
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def curve_glow(paths, color: tuple[int, int, int], width: int = 6,
               glow_alpha: int = 105, blur: float = 14.0,
               core_color: tuple[int, int, int] | None = None) -> Image.Image:
    glow, core = rgba_canvas(), rgba_canvas()
    gd, cd = ImageDraw.Draw(glow, "RGBA"), ImageDraw.Draw(core, "RGBA")
    for pts in paths:
        gd.line(pts, fill=(*color, glow_alpha), width=width * 5, joint="curve")
        gd.line(pts, fill=(*color, min(205, glow_alpha + 20)), width=width * 2, joint="curve")
        cd.line(pts, fill=(*(core_color or (255, 242, 223)), 225), width=max(2, width // 2), joint="curve")
    glow = glow.filter(ImageFilter.GaussianBlur(blur))
    glow.alpha_composite(core)
    return glow


def make_background(cfg: dict) -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = yy / (H - 1)
    top = np.asarray(cfg["top"], dtype=np.float32)
    bottom = np.asarray(cfg["bottom"], dtype=np.float32)
    glow = np.asarray(cfg["glow"], dtype=np.float32)
    arr = top[None, None, :] * (1.0 - t[:, :, None]) + bottom[None, None, :] * t[:, :, None]
    radial = np.exp(-(((xx - 540) / 420) ** 2 + ((yy - 930) / 720) ** 2) * 1.55)
    arr += radial[:, :, None] * glow[None, None, :]
    # A low floor bounce anchors the portrait and the bottom BACA mark.
    floor = np.exp(-(((xx - 540) / 510) ** 2 + ((yy - 1590) / 290) ** 2) * 2.1)
    arr += floor[:, :, None] * (glow[None, None, :] * 0.22)
    rng = np.random.default_rng(cfg["seed"])
    arr += rng.normal(0, 2.1, (H, W, 1)).astype(np.float32)
    vignette = np.clip(1 - 0.39 * (((xx - W/2)/(W*0.73))**2 + ((yy-H/2)/(H*0.68))**2), 0.48, 1)
    arr *= vignette[:, :, None]
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 255)), "RGB").convert("RGBA")
    d = ImageDraw.Draw(im, "RGBA")
    accent = cfg["accent"]
    # Shared quiet cage silhouette; each edition gets its own signature geometry.
    frame_alpha = 30 if cfg["id"] in ("03", "05") else 48
    d.rounded_rectangle((48, 340, 1032, 1590), radius=230,
                        outline=(*accent, frame_alpha), width=2)
    d.line((72, 360, 72, 1550), fill=(*accent, frame_alpha + 14), width=2)
    d.line((1008, 360, 1008, 1550), fill=(*accent, frame_alpha + 14), width=2)
    if cfg["id"] == "02":
        for y in range(500, 1530, 130):
            d.line((73, y, 111, y), fill=(255, 97, 82, 48), width=2)
            d.line((969, y, 1007, y), fill=(255, 97, 82, 48), width=2)
        for k in range(8):
            x = 125 + 118 * k
            d.line((x, 460, x + 125, 1500), fill=(255, 255, 255, 5), width=1)
    elif cfg["id"] == "03":
        # Soft, blurred arena bars rather than a hard cage grid.
        haze = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        hd = ImageDraw.Draw(haze, "RGBA")
        for x in (155, 310, 540, 770, 925):
            hd.line((x, 360, x, 1510), fill=(179, 188, 208, 10), width=9)
        im.alpha_composite(haze.filter(ImageFilter.GaussianBlur(18)))
    elif cfg["id"] == "04":
        for y, a in ((1100, 16), (1250, 21), (1460, 29), (1680, 18)):
            d.line((88, y, 992, y), fill=(255, 123, 42, a), width=2)
    elif cfg["id"] == "05":
        # Sparse frost facets around the side rails.
        for cx, cy, r in ((75, 575, 45), (1006, 690, 52), (66, 1230, 38), (1012, 1300, 44)):
            pts = [(int(cx + r*math.cos(k*math.pi/3)), int(cy + r*math.sin(k*math.pi/3))) for k in range(6)]
            d.polygon(pts, outline=(105, 223, 249, 38))
            for k in range(3):
                d.line((cx, cy, pts[k][0], pts[k][1]), fill=(105, 223, 249, 24), width=1)
    elif cfg["id"] == "06":
        for y, a in ((475, 18), (620, 12), (1360, 15), (1510, 21)):
            d.line((115, y, 965, y), fill=(238, 197, 118, a), width=1)
    im.putalpha(Image.new("L", (W, H), 255))
    return im


def jagged_path(pts: list[tuple[int, int]], rng: np.random.Generator,
                skip: int = 7, jitter: int = 18) -> list[tuple[int, int]]:
    result = [pts[0]]
    for i in range(skip, len(pts)-1, skip):
        x, y = pts[i]
        result.append((int(x + rng.integers(-jitter, jitter+1)),
                       int(y + rng.integers(-jitter, jitter+1))))
    result.append(pts[-1])
    return result


def lightning_effect(cfg: dict) -> Image.Image:
    rng = np.random.default_rng(cfg["seed"])
    jagged = [jagged_path(p, rng, skip=7, jitter=20) for p in LINKS]
    fx = curve_glow(jagged, cfg["accent"], width=5, glow_alpha=135, blur=13, core_color=(255, 226, 220))
    glow = rgba_canvas()
    gd = ImageDraw.Draw(glow, "RGBA")
    crisp = ImageDraw.Draw(fx, "RGBA")
    # Lightning forks branch toward the empty margins; the athlete masks the paths
    # behind his body, leaving the face and sponsor marks unobstructed.
    for pts in jagged:
        for idx in range(3, len(pts)-3, max(5, len(pts)//8)):
            x, y = pts[idx]
            dx = int(rng.choice([-1, 1]) * rng.integers(24, 65))
            dy = int(rng.choice([-1, 1]) * rng.integers(22, 70))
            fork = [(x, y), (x + dx//2, y + dy//2), (x + dx, y + dy)]
            gd.line(fork, fill=(*cfg["accent"], 140), width=14, joint="curve")
            crisp.line(fork, fill=(255, 222, 209, 210), width=2, joint="curve")
    fx.alpha_composite(glow.filter(ImageFilter.GaussianBlur(8)))
    return fx


def smoke_effect(cfg: dict) -> Image.Image:
    rng = np.random.default_rng(cfg["seed"])
    n1 = base.fractal_noise(W, H, cfg["seed"], octaves=5)
    n2 = base.fractal_noise(W, H, cfg["seed"] + 17, octaves=4)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    yn = yy / (H - 1)
    bottom = base.smoothstep(0.28, 0.98, yn)
    edges = np.clip(np.abs(xx / (W-1) - 0.5) * 2, 0, 1)
    clouds = base.smoothstep(0.39, 0.87, n1 * 0.72 + n2 * 0.28)
    alpha = clouds * (0.18 + 0.75*bottom) * (0.23 + 0.77*edges) * 168
    # keep open space around the eyes and face; layer is still placed behind Reksio
    face_quiet = np.exp(-(((xx-540)/220)**2 + ((yy-580)/240)**2)*1.5)
    alpha *= (1 - 0.55*face_quiet)
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 10)
    colors = np.zeros((H, W, 4), dtype=np.float32)
    value = np.clip(0.35 + 0.52*n2, 0, 1)
    colors[:, :, 0] = 70 + 92*value
    colors[:, :, 1] = 68 + 89*value
    colors[:, :, 2] = 95 + 90*value
    colors[:, :, 3] = alpha
    fog = Image.fromarray(np.uint8(np.clip(colors, 0, 255)), "RGBA")
    # Broad curling mist ribbons visually travel from mark to mark.
    swirls = rgba_canvas()
    sd = ImageDraw.Draw(swirls, "RGBA")
    for pts in LINKS:
        sd.line(pts, fill=(169, 183, 209, 52), width=58, joint="curve")
        sd.line(pts, fill=(203, 210, 223, 32), width=22, joint="curve")
    swirls = swirls.filter(ImageFilter.GaussianBlur(28))
    fog.alpha_composite(swirls)
    # Fine low-contrast drifting particulate in the smoky air.
    dots = ImageDraw.Draw(fog, "RGBA")
    for _ in range(250):
        x = int(rng.integers(35, W-35)); y = int(rng.integers(340, 1700))
        if rng.random() < 0.68 and 330 < x < 750 and 400 < y < 1450:
            continue
        r = int(rng.integers(1, 3))
        dots.ellipse((x-r, y-r, x+r, y+r), fill=(192, 198, 218, int(rng.integers(20, 70))))
    return fog


def fire_effect(cfg: dict) -> Image.Image:
    rng = np.random.default_rng(cfg["seed"])
    glow, flame, particles = rgba_canvas(), rgba_canvas(), rgba_canvas()
    gd, fd, pd = ImageDraw.Draw(glow, "RGBA"), ImageDraw.Draw(flame, "RGBA"), ImageDraw.Draw(particles, "RGBA")
    for pts in LINKS:
        gd.line(pts, fill=(255, 58, 12, 135), width=64, joint="curve")
        gd.line(pts, fill=(255, 121, 23, 135), width=32, joint="curve")
        fd.line(pts, fill=(255, 106, 28, 190), width=12, joint="curve")
        fd.line(pts, fill=(255, 224, 157, 210), width=3, joint="curve")
    # Flame tongues live at the outer margins and lower frame, never over the face.
    for side in (0, 1):
        sx = 72 if side == 0 else 1008
        for j in range(8):
            y = int(590 + j*128 + rng.integers(-20, 21))
            h = int(rng.integers(65, 155)); w = int(rng.integers(24, 60))
            sign = 1 if side == 0 else -1
            x = sx + sign*int(rng.integers(0, 18))
            pts = [(x-w//2, y+h), (x-sign*w//3, y+h//2), (x+sign*int(rng.integers(0, w//3+1)), y),
                   (x+sign*w//4, y+h//2), (x+w//2, y+h)]
            fd.polygon(pts, fill=(255, int(rng.integers(60, 133)), 21, int(rng.integers(28, 78))))
    for _ in range(510):
        y = int(rng.integers(330, 1740))
        if rng.random() < 0.74:
            x = int(rng.choice([rng.integers(18, 265), rng.integers(815, 1062)]))
        else:
            x = int(rng.integers(115, 965))
        length = int(rng.integers(4, 28)); dx = int(rng.integers(-6, 9))
        a = int(rng.integers(75, 220))
        color = (255, int(rng.integers(74, 178)), int(rng.integers(18, 62)), a)
        pd.line((x, y, x+dx, y-length), fill=color, width=int(rng.integers(1, 3)))
        if rng.random() < 0.25:
            pd.ellipse((x-1, y-1, x+2, y+2), fill=(255, 235, 180, min(240, a+20)))
    glow = glow.filter(ImageFilter.GaussianBlur(22))
    result = rgba_canvas()
    result.alpha_composite(glow)
    result.alpha_composite(flame.filter(ImageFilter.GaussianBlur(6)))
    result.alpha_composite(flame)
    result.alpha_composite(particles.filter(ImageFilter.GaussianBlur(5)))
    result.alpha_composite(particles)
    return result


def ice_effect(cfg: dict) -> Image.Image:
    rng = np.random.default_rng(cfg["seed"])
    glow, facets, core = rgba_canvas(), rgba_canvas(), rgba_canvas()
    gd, fd, cd = ImageDraw.Draw(glow, "RGBA"), ImageDraw.Draw(facets, "RGBA"), ImageDraw.Draw(core, "RGBA")
    # Angular, branching ice paths replace the rounded light ring.
    for path in LINKS:
        sampled = path[::10]
        zig = []
        for i, (x, y) in enumerate(sampled):
            if i not in (0, len(sampled)-1):
                x += int(rng.integers(-15, 16)); y += int(rng.integers(-19, 20))
            zig.append((x, y))
        gd.line(zig, fill=(34, 186, 235, 105), width=28, joint="curve")
        fd.line(zig, fill=(65, 210, 249, 170), width=7, joint="curve")
        cd.line(zig, fill=(217, 251, 255, 230), width=2, joint="curve")
    # Ice crystals / star facets orbit the sponsor nodes and outer margins.
    points = [(172, 650), (908, 650), (82, 920), (998, 1000), (142, 1370), (938, 1360), (540, 1490)]
    for cx, cy in points:
        r = int(rng.integers(18, 42))
        angle = float(rng.random()) * math.pi
        vertices=[]
        for k in range(6):
            a=angle+k*math.pi/3
            vertices.append((int(cx+r*math.cos(a)), int(cy+r*math.sin(a))))
        fd.polygon(vertices, outline=(146, 240, 255, 170))
        for k in (0,2,4):
            fd.line((cx,cy,vertices[k][0],vertices[k][1]), fill=(198, 248, 255, 130), width=1)
        fd.line((cx-r//2,cy,cx+r//2,cy), fill=(227, 253, 255, 170), width=1)
        fd.line((cx,cy-r//2,cx,cy+r//2), fill=(227, 253, 255, 170), width=1)
    glow = glow.filter(ImageFilter.GaussianBlur(16))
    facets = facets.filter(ImageFilter.GaussianBlur(0.45))
    result = rgba_canvas(); result.alpha_composite(glow); result.alpha_composite(facets); result.alpha_composite(core)
    return result


def spotlight_effect(cfg: dict) -> Image.Image:
    rng = np.random.default_rng(cfg["seed"])
    beams = rgba_canvas()
    bd = ImageDraw.Draw(beams, "RGBA")
    # Broad volumetric cones fan from the top edges toward the three partner marks.
    cones = [
        ([(25, 0), (218, 0), (330, 555), (105, 520)], (246, 195, 102, 31)),
        ([(834, 0), (1048, 0), (972, 520), (755, 555)], (255, 224, 160, 34)),
        ([(414, 0), (632, 0), (705, 1545), (384, 1545)], (221, 177, 92, 18)),
    ]
    for pts, col in cones: bd.polygon(pts, fill=col)
    beams = beams.filter(ImageFilter.GaussianBlur(44))
    ribbons = rgba_canvas(); rd=ImageDraw.Draw(ribbons,"RGBA")
    for pts in LINKS:
        rd.line(pts, fill=(226, 175, 89, 82), width=25, joint="curve")
        rd.line(pts, fill=(255, 221, 153, 155), width=5, joint="curve")
        rd.line(pts, fill=(255, 248, 222, 188), width=2, joint="curve")
    ribbons = ribbons.filter(ImageFilter.GaussianBlur(7))
    detail=rgba_canvas(); dd=ImageDraw.Draw(detail,"RGBA")
    # Controlled cinematic dust and lens glints.
    for _ in range(360):
        x=int(rng.integers(20,W-20)); y=int(rng.integers(320,1740))
        if 330 < x < 750 and 400 < y < 1450 and rng.random() < 0.78: continue
        r=int(rng.choice([1,1,2,2,3]))
        a=int(rng.integers(22,110))
        dd.ellipse((x-r,y-r,x+r,y+r), fill=(255,220,151,a))
    for cx,cy,r in [(172,497,70),(908,497,70),(540,1618,84),(540,880,285)]:
        dd.ellipse((cx-r,cy-r,cx+r,cy+r), outline=(255,207,117,31), width=2)
    for cx,cy in [(172,497),(908,497),(540,1618)]:
        dd.line((cx-30,cy,cx+30,cy), fill=(255,246,213,140), width=2)
        dd.line((cx,cy-30,cx,cy+30), fill=(255,246,213,140), width=2)
    result=rgba_canvas(); result.alpha_composite(beams); result.alpha_composite(ribbons); result.alpha_composite(detail.filter(ImageFilter.GaussianBlur(4))); result.alpha_composite(detail)
    return result


EFFECT_BUILDERS = {
    "02": lightning_effect,
    "03": smoke_effect,
    "04": fire_effect,
    "05": ice_effect,
    "06": spotlight_effect,
}


def build_one(cfg: dict, athlete: Image.Image, logos_layer: Image.Image, type_layer: Image.Image) -> None:
    bg = make_background(cfg)
    fx = EFFECT_BUILDERS[cfg["id"]](cfg)
    effect_path = VARIANT_LAYERS / f"FX-V{cfg['id']}-{cfg['slug']}.png"
    fx.save(effect_path, optimize=True)
    base_path = VARIANT_LAYERS / f"BASE-V{cfg['id']}-{cfg['slug']}.png"
    bg.save(base_path, optimize=True)

    transparent = rgba_canvas()
    transparent.alpha_composite(fx)
    transparent.alpha_composite(logos_layer)
    base.place_athlete(transparent, athlete, rim_color=cfg["rim"])
    transparent.alpha_composite(type_layer)
    overlay_path = VARIANT_LAYERS / f"OVERLAY-V{cfg['id']}-{cfg['slug']}.png"
    transparent.save(overlay_path, optimize=True)
    final = bg.copy()
    final.alpha_composite(transparent)
    final = final.convert("RGB")
    poster_path = POSTERS / f"MMA-POSTER-{cfg['id']}.png"
    final.save(poster_path, optimize=True)
    final.resize((405, 720), Image.Resampling.LANCZOS).save(PREVIEWS / f"PREVIEW-{cfg['id']}.png", optimize=True)


def build() -> None:
    for d in (POSTERS, CUTOUTS, LOGOS, EFFECTS, VARIANT_LAYERS, PREVIEWS): d.mkdir(parents=True, exist_ok=True)
    needed = [CUTOUTS / "ATHLETE-01-CUTOUT.png", LOGOS / "SAR-POL.png", LOGOS / "IQ-RECYCLING.png", LOGOS / "BACA.png",
              EFFECTS / "LOGO-TRIAD-TEST-01.png", EFFECTS / "TYPE-PARTNERZY-TEST-01.png"]
    if any(not p.exists() for p in needed):
        base.build()
    athlete = Image.open(needed[0]).convert("RGBA")
    logos_layer = Image.open(needed[4]).convert("RGBA")
    type_layer = Image.open(needed[5]).convert("RGBA")
    manifest = []
    for cfg in VARIANTS:
        build_one(cfg, athlete, logos_layer, type_layer)
        manifest.append({
            "id": cfg["id"],
            "poster": f"01-FINAL-POSTERS/MMA-POSTER-{cfg['id']}.png",
            "preview": f"06-PREVIEWS/PREVIEW-{cfg['id']}.png",
            "effect": cfg["name"],
            "effect_file": f"04-TRANSPARENT-EFFECTS/VARIANTS/FX-V{cfg['id']}-{cfg['slug']}.png",
            "effect_description": cfg["description"],
        })
    (VARIANT_LAYERS / "variants.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for cfg in VARIANTS:
        with Image.open(POSTERS / f"MMA-POSTER-{cfg['id']}.png") as im:
            assert im.size == (1080, 1920) and im.mode == "RGB"
        with Image.open(VARIANT_LAYERS / f"FX-V{cfg['id']}-{cfg['slug']}.png") as im:
            assert im.size == (1080, 1920) and im.mode == "RGBA"
    assert len(list(POSTERS.glob("MMA-POSTER-*.png"))) == 6
    print("Built five new 1080x1920 partner posters: MMA-POSTER-02.png through MMA-POSTER-06.png.")
    print("Each uses a distinct FX layer and contains no printed PROMO/01 label.")


if __name__ == "__main__":
    build()
