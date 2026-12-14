#!/usr/bin/env python3
"""Build the first MMA poster test from the supplied athlete and sponsor assets.

The source portrait is kept intact; the subject alpha is derived from the saved
ISNet mask. Sponsor marks are extracted from the three supplied original logo
images. All atmosphere/sparks/light effects are generated as independent RGBA
layers so they can be re-used or loaded into ComfyUI.
"""
from __future__ import annotations

from pathlib import Path
import math
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
SOURCE = REPO / "ReksioProms" / "PODZIEKOWANIA001"
POSTERS = ROOT / "01-FINAL-POSTERS"
CUTOUTS = ROOT / "02-ATHLETE-CUTOUTS"
LOGOS = ROOT / "03-SPONSOR-LOGOS"
EFFECTS = ROOT / "04-TRANSPARENT-EFFECTS"
PREVIEWS = ROOT / "06-PREVIEWS"
W, H = 1080, 1920

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Palette is graphic-only. Sponsor logos retain their source colours.
INK = (7, 9, 13)
RED = (222, 35, 31)
HOT_RED = (255, 61, 38)
GOLD = (251, 177, 88)
PAPER = (245, 243, 237)
MUTED = (172, 170, 170)


def font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size=size)


def smoothstep(a: float, b: float, x: np.ndarray) -> np.ndarray:
    z = np.clip((x - a) / max(1e-6, b - a), 0.0, 1.0)
    return z * z * (3.0 - 2.0 * z)


def save_rgba(arr: np.ndarray, path: Path) -> Image.Image:
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 255)), "RGBA")
    im.save(path, optimize=True)
    return im


def text_spaced(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str,
                fnt: ImageFont.FreeTypeFont, fill, spacing: int = 2,
                anchor: str | None = None) -> None:
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=fnt, fill=fill, anchor=anchor)
        x += draw.textlength(char, font=fnt) + spacing


def fit_inside(im: Image.Image, max_w: int, max_h: int) -> Image.Image:
    im = im.convert("RGBA")
    scale = min(max_w / im.width, max_h / im.height)
    size = (max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale))))
    return im.resize(size, Image.Resampling.LANCZOS)


def extract_logo(src: Path, out: Path) -> Image.Image:
    """Remove the white paper around a supplied logo while preserving colour.

    The originals are white-backed JPGs. A whiteness key keeps coloured and
    black artwork opaque, feathers anti-aliased edges, and makes white negative
    space transparent. The marks are later placed on neutral white sponsor cards.
    """
    rgb = np.asarray(Image.open(src).convert("RGB"), dtype=np.uint8)
    # Distance from pure white: source logo strokes have large distance; JPEG
    # paper noise stays close to white. Keep the ramp narrow enough to retain
    # the fine BACA sword and IQ owl linework.
    distance = 255.0 - rgb.min(axis=2).astype(np.float32)
    alpha = np.clip((distance - 5.0) / 36.0, 0.0, 1.0) * 255.0
    # Suppress the low-level JPG noise field. This also prevents a pale fringe
    # from appearing around the cropped logo on darker surfaces.
    alpha[distance < 8.0] = 0.0
    # Only retain real, reasonably sized artwork islands (the source white field
    # can contain tiny JPG compression specks).
    core = (alpha > 110).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
    keep = np.zeros_like(core)
    for idx in range(1, n):
        if stats[idx, cv2.CC_STAT_AREA] >= 3:
            keep[labels == idx] = 1
    # Grow the core by a few pixels and preserve its feathered anti-alias edge.
    reach = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    alpha[~reach] = 0.0
    # Smooth one-pixel alpha stair-steps without washing out thin detail.
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.32)
    rgba = np.dstack([rgb, np.uint8(np.clip(alpha, 0, 255))])
    bbox = Image.fromarray(rgba, "RGBA").getchannel("A").point(lambda a: 255 if a > 10 else 0).getbbox()
    if bbox:
        pad = 5
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                min(rgb.shape[1], bbox[2] + pad), min(rgb.shape[0], bbox[3] + pad))
        rgba = rgba[bbox[1]:bbox[3], bbox[0]:bbox[2]]
    out.parent.mkdir(parents=True, exist_ok=True)
    result = Image.fromarray(rgba, "RGBA")
    result.save(out, optimize=True)
    return result


def make_cutout() -> Image.Image:
    src = SOURCE / "YvAKrOFw.jpg"
    mask_path = CUTOUTS / "ATHLETE-01-MASK.png"
    rgb = np.asarray(Image.open(src).convert("RGB"), dtype=np.uint8)
    raw = np.asarray(Image.open(mask_path).convert("L").resize((rgb.shape[1], rgb.shape[0]), Image.Resampling.BICUBIC), dtype=np.uint8)
    # Keep the dominant person only. The ISNet mask is already near-binary;
    # selecting its largest component removes any detached background pieces.
    binary = (raw >= 85).astype(np.uint8)
    binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE,
                              cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if n > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        dominant = labels == largest
    else:
        dominant = binary > 0
    # Soft alpha edge from the network mask, gated by its dominant silhouette.
    alpha = np.clip((raw.astype(np.float32) - 22.0) / (235.0 - 22.0), 0.0, 1.0)
    alpha[~dominant] = 0.0
    # The source has a vivid blue arena light behind the fighter's right hand.
    # ISNet includes part of that glow as foreground, so key only the clearly
    # blue-dominant pixels in this small lower-right hand zone; skin/red wrap
    # pixels remain untouched. This removes the coloured cutout fringe without
    # changing the hand shape.
    rr, gg, bb = rgb[:, :, 0].astype(np.int16), rgb[:, :, 1].astype(np.int16), rgb[:, :, 2].astype(np.int16)
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    blue_bg = ((xx > 940) & (yy > 1400) & (yy < 1580) &
               (bb > 95) & (bb > rr + 52) & (bb > gg + 34))
    blue_bg = cv2.dilate(blue_bg.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))) > 0
    alpha[blue_bg] = 0.0
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.45)
    alpha[raw < 16] = 0.0
    alpha[raw > 238] = 1.0
    alpha[blue_bg] = 0.0
    rgba = np.dstack([rgb, np.uint8(np.clip(alpha * 255.0, 0, 255))])
    result = Image.fromarray(rgba, "RGBA")
    # No facial/identity regeneration or reshaping: only mild global tonal lift
    # and edge sharpening are applied later during poster placement.
    path = CUTOUTS / "ATHLETE-01-CUTOUT.png"
    result.save(path, optimize=True)
    return result


def fractal_noise(width: int, height: int, seed: int, octaves: int = 5) -> np.ndarray:
    rng = np.random.default_rng(seed)
    out = np.zeros((height, width), dtype=np.float32)
    amp_sum = 0.0
    for i in range(octaves):
        cell = 10 * (2 ** i)
        gw = max(3, int(math.ceil(width / cell)))
        gh = max(3, int(math.ceil(height / cell)))
        coarse = rng.random((gh, gw), dtype=np.float32)
        layer = cv2.resize(coarse, (width, height), interpolation=cv2.INTER_CUBIC)
        amp = 0.58 ** i
        out += layer * amp
        amp_sum += amp
    out /= amp_sum
    lo, hi = np.percentile(out, [2, 98])
    return np.clip((out - lo) / max(1e-5, hi - lo), 0, 1)


def make_smoke() -> Image.Image:
    noise = fractal_noise(W, H, seed=7201, octaves=5)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    yn = yy / (H - 1)
    # Smoke gathers along the lower edge and both side lanes, leaving the face
    # area comparatively quiet. It sits behind the athlete in the final stack.
    bottom = smoothstep(0.47, 0.97, yn)
    sides = np.clip(np.abs(xx / (W - 1) - 0.5) * 2.0, 0, 1)
    field = smoothstep(0.48, 0.90, noise)
    alpha = field * (0.15 + 0.65 * bottom) * (0.22 + 0.78 * sides) * 138.0
    alpha *= np.clip((yn - 0.10) / 0.90, 0, 1)
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 8.0)
    warmth = np.clip(0.45 + 0.50 * noise, 0, 1)
    r = 75 + 105 * warmth
    g = 20 + 30 * warmth
    b = 24 + 32 * (1.0 - warmth)
    rgba = np.dstack([r, g, b, alpha])
    return save_rgba(rgba, EFFECTS / "FX-RED-SMOKE.png")


def make_rays() -> Image.Image:
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ray = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ray, "RGBA")
    cx, cy = 540, 850
    # Low-opacity arena beams fan out behind the portrait.
    polygons = [
        ([(cx - 20, cy), (190, 0), (270, 0), (cx + 45, cy)], (255, 66, 50, 22)),
        ([(cx + 15, cy), (820, 0), (875, 0), (cx + 85, cy)], (255, 177, 108, 17)),
        ([(cx - 40, cy + 60), (0, 390), (0, 465), (cx - 8, cy + 120)], (222, 35, 31, 18)),
        ([(cx + 35, cy + 80), (W, 360), (W, 430), (cx + 75, cy + 150)], (255, 56, 38, 17)),
        ([(cx - 2, cy - 15), (478, 0), (520, 0), (cx + 18, cy - 10)], (255, 244, 220, 18)),
    ]
    for pts, color in polygons:
        d.polygon(pts, fill=color)
    ray = ray.filter(ImageFilter.GaussianBlur(34))
    layer.alpha_composite(ray)
    # Red halo behind the subject silhouette, kept transparent for layer use.
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dist = np.sqrt(((xx - 540) / 450.0) ** 2 + ((yy - 960) / 650.0) ** 2)
    glow = np.exp(-(dist ** 2) * 2.3) * 45.0
    rgba = np.zeros((H, W, 4), dtype=np.float32)
    rgba[:, :, 0] = 255
    rgba[:, :, 1] = 34
    rgba[:, :, 2] = 25
    rgba[:, :, 3] = glow
    layer.alpha_composite(Image.fromarray(np.uint8(rgba.clip(0, 255)), "RGBA"))
    layer.save(EFFECTS / "FX-ARENA-RAYS.png", optimize=True)
    return layer


def make_embers() -> Image.Image:
    rng = np.random.default_rng(928)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    crisp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd, cd = ImageDraw.Draw(glow, "RGBA"), ImageDraw.Draw(crisp, "RGBA")
    for i in range(165):
        # Keep most sparks on the edges/lower half so the face stays clear.
        y = int(rng.integers(330, 1740))
        x = int(rng.choice([rng.integers(10, 255), rng.integers(825, 1070)]))
        if rng.random() < 0.27:
            x = int(rng.integers(120, 960))
        length = int(rng.integers(3, 21))
        dx = int(rng.integers(2, 10))
        dy = -length
        a = int(rng.integers(70, 205))
        col = (255, int(rng.integers(72, 190)), int(rng.integers(25, 75)), a)
        gd.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(255, 80, 35, min(90, a)))
        cd.line((x, y, x + dx, y + dy), fill=col, width=int(rng.integers(1, 3)))
        if rng.random() < 0.42:
            cd.ellipse((x - 1, y - 1, x + 2, y + 2), fill=(255, 222, 173, min(230, a + 20)))
    glow = glow.filter(ImageFilter.GaussianBlur(7))
    result = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    result.alpha_composite(glow)
    result.alpha_composite(crisp)
    result.save(EFFECTS / "FX-EMBER-SPARKS.png", optimize=True)
    return result


def make_background() -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = yy / (H - 1)
    top = np.array([6.0, 9.0, 14.0], dtype=np.float32)
    bottom = np.array([14.0, 7.0, 10.0], dtype=np.float32)
    arr = top[None, None, :] * (1 - t[:, :, None]) + bottom[None, None, :] * t[:, :, None]
    # Deep red fight-night glow in the background, not on top of the athlete.
    radial = np.exp(-(((xx - 545) / 390) ** 2 + ((yy - 900) / 650) ** 2) * 1.45)
    arr[:, :, 0] += 52 * radial
    arr[:, :, 1] += 4 * radial
    arr[:, :, 2] += 6 * radial
    floor_glow = np.exp(-(((xx - 540) / 550) ** 2 + ((yy - 1530) / 230) ** 2) * 2.0)
    arr[:, :, 0] += 19 * floor_glow
    arr[:, :, 1] += 8 * floor_glow
    arr[:, :, 2] += 5 * floor_glow
    rng = np.random.default_rng(41)
    noise = rng.normal(0, 2.2, (H, W, 1)).astype(np.float32)
    arr += noise
    # Strong but soft vignette gives the central portrait the brightest area.
    vign = np.clip(1.0 - 0.40 * (((xx - W / 2) / (W * 0.72)) ** 2 + ((yy - H / 2) / (H * 0.66)) ** 2), 0.48, 1.0)
    arr *= vign[:, :, None]
    bg = Image.fromarray(np.uint8(np.clip(arr, 0, 255)), "RGB").convert("RGBA")
    draw = ImageDraw.Draw(bg, "RGBA")
    # Octagonal arena/cage geometry as understated background structure.
    draw.rounded_rectangle((48, 340, 1032, 1590), radius=230, outline=(217, 46, 39, 31), width=2)
    draw.line((72, 360, 72, 1550), fill=(247, 54, 43, 65), width=2)
    draw.line((1008, 360, 1008, 1550), fill=(247, 54, 43, 65), width=2)
    for y in range(520, 1551, 115):
        draw.line((74, y, 112, y), fill=(255, 178, 130, 45), width=2)
        draw.line((968, y, 1006, y), fill=(255, 178, 130, 45), width=2)
    # Fine horizontal arena-light traces.
    for y, a in [(484, 20), (558, 13), (1390, 16), (1505, 23)]:
        draw.line((110, y, 970, y), fill=(228, 76, 61, a), width=1)
    # Sparse diagonals add motion without competing with the face or sponsor row.
    for i in range(9):
        x = 125 + i * 104
        draw.line((x, 455, x + 105, 1480), fill=(255, 255, 255, 5), width=1)
    # The base is intentionally fully opaque; graphic alpha belongs in the
    # separate FX layers above it.
    bg.putalpha(Image.new("L", (W, H), 255))
    bg.save(EFFECTS / "BASE-CANVAS-TEST-01.png", optimize=True)
    return bg


def place_athlete(layer: Image.Image, cutout: Image.Image) -> None:
    # Mild global contrast/saturation only. No local face/body retouching.
    person = ImageEnhance.Contrast(cutout).enhance(1.07)
    person = ImageEnhance.Color(person).enhance(1.04)
    person = person.filter(ImageFilter.UnsharpMask(radius=1.2, percent=105, threshold=4))
    target_h = 1300
    scale = target_h / person.height
    target_w = int(round(person.width * scale))
    person = person.resize((target_w, target_h), Image.Resampling.LANCZOS)
    x = (W - target_w) // 2
    y = 335
    alpha = np.asarray(person.getchannel("A"), dtype=np.uint8)
    # Subtle warm rim and shadow are derived from the real cutout alpha.
    dilated = cv2.dilate(alpha, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    rim = np.maximum(dilated.astype(np.int16) - alpha.astype(np.int16), 0).astype(np.uint8)
    rim = cv2.GaussianBlur(rim, (0, 0), 5.5)
    rim = np.uint8(np.clip(rim.astype(np.float32) * 0.48, 0, 95))
    rim_rgba = np.zeros((target_h, target_w, 4), dtype=np.uint8)
    rim_rgba[:, :, 0] = 255
    rim_rgba[:, :, 1] = 46
    rim_rgba[:, :, 2] = 27
    rim_rgba[:, :, 3] = rim
    layer.alpha_composite(Image.fromarray(rim_rgba, "RGBA"), (x, y + 2))
    # Shifted soft shadow behind the athlete.
    shadow_a = cv2.GaussianBlur(alpha, (0, 0), 18)
    shadow = np.zeros((target_h, target_w, 4), dtype=np.uint8)
    shadow[:, :, 3] = np.uint8(shadow_a * 0.56)
    layer.alpha_composite(Image.fromarray(shadow, "RGBA"), (x + 10, y + 14))
    layer.alpha_composite(person, (x, y))


def add_header(overlay: Image.Image) -> None:
    d = ImageDraw.Draw(overlay, "RGBA")
    # Header rules and campaign identifier.
    d.line((48, 42, 1032, 42), fill=(235, 45, 38, 220), width=3)
    text_spaced(d, (60, 62), "REKSIO FIGHT TEAM", font(23), PAPER, 2)
    d.text((1020, 65), "PROMO / 01", font=font(20), fill=(252, 103, 78), anchor="ra")
    # Main lockup with a slight offset shadow; all copy remains fully editable.
    title = "FIGHT NIGHT"
    title_font = font(111)
    bbox = d.textbbox((0, 0), title, font=title_font, stroke_width=0)
    tw = bbox[2] - bbox[0]
    tx = (W - tw) // 2
    d.text((tx + 4, 119 + 6), title, font=title_font, fill=(0, 0, 0, 155), stroke_width=1, stroke_fill=(0, 0, 0, 160))
    d.text((tx, 119), title, font=title_font, fill=PAPER, stroke_width=1, stroke_fill=(255, 255, 255, 50))
    # Compact accent bar and collaboration message.
    d.rounded_rectangle((365, 260, 715, 267), radius=3, fill=(232, 45, 38, 235))
    small = "KAMPANIA PARTNERSKA  •  WSPÓŁPRACA"
    d.text((W // 2, 282), small, font=font(21, False), fill=(225, 219, 211), anchor="ma")
    # Side labels / graphic markers.
    d.rounded_rectangle((47, 330, 74, 478), radius=8, fill=(218, 38, 34, 225))
    d.text((60, 345), "01", font=font(16), fill=PAPER, anchor="ma")
    d.line((60, 379, 60, 459), fill=(255, 215, 192, 175), width=1)
    text_spaced(d, (87, 328), "CHARAKTER  /  SIŁA  /  PASJA", font(15), (241, 226, 210, 215), 2)


def add_sponsors(overlay: Image.Image, logos: dict[str, Image.Image]) -> None:
    d = ImageDraw.Draw(overlay, "RGBA")
    # Opaque footer panel is a deliberate graphic element on the transparent overlay.
    d.rectangle((0, 1625, W, H), fill=(5, 7, 10, 242))
    d.line((0, 1625, W, 1625), fill=(230, 45, 37, 235), width=3)
    d.text((W // 2, 1645), "PARTNERZY WSPÓŁPRACY", font=font(23), fill=PAPER, anchor="ma")
    d.line((351, 1681, 729, 1681), fill=(255, 255, 255, 45), width=1)
    names = ["SAR-POL", "IQ RECYCLING", "BACA"]
    x_positions = [34, 382, 730]
    card_w, card_h, card_y = 316, 185, 1695
    for name, x in zip(names, x_positions):
        # Sponsor marks sit on clean white cards to retain original logo colours
        # and the fine details of the supplied JPG artwork.
        d.rounded_rectangle((x + 3, card_y + 5, x + card_w + 3, card_y + card_h + 5), radius=12, fill=(0, 0, 0, 125))
        d.rounded_rectangle((x, card_y, x + card_w, card_y + card_h), radius=12,
                            fill=(250, 250, 248, 255), outline=(205, 204, 202, 255), width=1)
        logo = fit_inside(logos[name], card_w - 24, card_h - 20)
        px = x + (card_w - logo.width) // 2
        py = card_y + (card_h - logo.height) // 2
        overlay.alpha_composite(logo, (px, py))
    d.text((W // 2, 1892), "PARTNERZY  •  SPORT  •  SPOŁECZNOŚĆ", font=font(13, False), fill=(163, 161, 160), anchor="ma")


def build() -> None:
    for directory in (POSTERS, CUTOUTS, LOGOS, EFFECTS, PREVIEWS):
        directory.mkdir(parents=True, exist_ok=True)

    # Generate transparent deliverables from the original supplied marks.
    logos = {
        "SAR-POL": extract_logo(SOURCE / "SBp_sDUx.jpg", LOGOS / "SAR-POL.png"),
        "IQ RECYCLING": extract_logo(SOURCE / "cTJrEglZ.jpg", LOGOS / "IQ-RECYCLING.png"),
        "BACA": extract_logo(SOURCE / "s72QUmbS.jpg", LOGOS / "BACA.png"),
    }
    cutout = make_cutout()
    background = make_background()
    smoke = make_smoke()
    rays = make_rays()
    embers = make_embers()

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # Smoke and arena rays behind the authentic athlete photograph.
    overlay.alpha_composite(smoke)
    overlay.alpha_composite(rays)
    # Ember layer is kept mostly at the outside edges; not drawn across the face.
    overlay.alpha_composite(embers)
    place_athlete(overlay, cutout)

    # Typography and the three sponsor cards are another independent layer.
    # This keeps the athlete and effects re-composable in a layer-based editor.
    design = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    add_header(design)
    add_sponsors(design, logos)
    design.save(EFFECTS / "TYPE-AND-SPONSORS-TEST-01.png", optimize=True)
    overlay.alpha_composite(design)

    # Transparent combined artwork is supplied for use as a layer over other
    # backgrounds. The final promo poster is the same layer stack over the dark
    # campaign canvas.
    overlay_path = EFFECTS / "PROMO-OVERLAY-TEST-01.png"
    overlay.save(overlay_path, optimize=True)
    final = background.copy()
    final.alpha_composite(overlay)
    final = final.convert("RGB")
    out = POSTERS / "MMA-POSTER-01.png"
    final.save(out, optimize=True)
    preview = final.resize((405, 720), Image.Resampling.LANCZOS)
    preview.save(PREVIEWS / "PREVIEW-TEST-01.png", optimize=True)

    # Automated export checks: exact canvas, alpha-bearing assets, and exactly
    # the three supplied sponsor companies on the footer.
    assert final.size == (W, H)
    assert len(list(POSTERS.glob("MMA-POSTER-*.png"))) == 1
    for p in [CUTOUTS / "ATHLETE-01-CUTOUT.png", *LOGOS.glob("*.png"),
              EFFECTS / "FX-RED-SMOKE.png", EFFECTS / "FX-ARENA-RAYS.png",
              EFFECTS / "FX-EMBER-SPARKS.png", EFFECTS / "TYPE-AND-SPONSORS-TEST-01.png", overlay_path]:
        with Image.open(p) as im:
            assert im.mode == "RGBA", f"Expected transparent PNG: {p}"
    with Image.open(out) as check:
        assert check.size == (1080, 1920) and check.mode == "RGB"
    print(f"Built {out} ({final.width}x{final.height})")
    print("Transparent cutout, 3 sponsor PNGs, and effect layers exported.")


if __name__ == "__main__":
    build()
