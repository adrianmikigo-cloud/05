#!/usr/bin/env python3
"""REKSIO — 2D ANIMATION sheet, positive character (3840x2160, 30 panels)."""
from PIL import Image, ImageDraw, ImageFont
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src2d")
OUT = HERE
W, H = 3840, 2160

PAPER  = (246, 240, 228)
PAPER2 = (238, 231, 216)
INK    = (32, 28, 24)
MUTED  = (122, 110, 96)
RED    = (197, 31, 31)
LINE   = (58, 50, 42)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG  = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)


def detect_panels(path):
    """find panels separated by thin dark divider lines (column-major order)"""
    import numpy as np
    im = Image.open(path).convert("L")
    a = np.asarray(im).astype(float)
    h, w = a.shape
    dark = a < 150
    cd, rd = dark.mean(axis=0), dark.mean(axis=1)

    def groups(v, th=0.85):
        idx = [i for i in range(len(v)) if v[i] > th]
        out = []
        for i in idx:
            if out and i - out[-1][-1] <= 3:
                out[-1].append(i)
            else:
                out.append([i])
        return [(g[0] + g[-1]) // 2 for g in out]

    xs = [0] + groups(cd) + [w]
    ys = [0] + groups(rd) + [h]
    boxes = []
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            x0, x1 = xs[i] + 3, xs[i + 1] - 3
            y0, y1 = ys[j] + 3, ys[j + 1] - 3
            if x1 - x0 > 80 and y1 - y0 > 80:
                boxes.append((x0, y0, x1, y1))
    return boxes


# manual 4x2 grid for the pose sheet (it has small "Panel N" labels we crop away)
def pose_boxes():
    im = Image.open(os.path.join(SRC, "d3_poses.png"))
    w, h = im.size
    cw, ch = w / 4, h / 2
    top = [(round(c * cw) + 3, 40, round((c + 1) * cw) - 3, round(ch) - 3) for c in range(4)]
    bw = w / 3
    bot = [(round(c * bw) + 3, round(ch) + 30, round((c + 1) * bw) - 3, h - 3) for c in range(3)]
    return top + bot


CFG = {
    "d1_turnaround.png": dict(idx=[0, 2, 4, 1, 3, 5]),
    "d2_faces.png":      dict(idx=[0, 3, 6, 1, 4, 8]),
    "d3_poses.png":      dict(boxes=pose_boxes(), idx=[0, 1, 2, 4, 5, 6]),
    "d4_styles.png":     dict(idx=[0, 2, 4, 1, 3, 5]),
    "d5_scenes.png":     dict(idx=[0, 2, 4, 1, 3, 5]),
}

BLOCKS = [
    dict(file="d1_turnaround.png", tag="A", first=1,  cap="OBRÓT / TURNAROUND"),
    dict(file="d2_faces.png",      tag="B", first=7,  cap="MIMIKA / POSITIVE FACES"),
    dict(file="d3_poses.png",      tag="C", first=13, cap="POZY / POSES"),
    dict(file="d4_styles.png",     tag="D", first=19, cap="STYLE 2D / RENDER STYLES"),
    dict(file="d5_scenes.png",     tag="E", first=25, cap="SCENY / SCENES"),
]

TW, TH = 458, 384
BW, BH = TW * 3, TH * 2


def contain(im, w, h, bg=PAPER):
    r = min(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    c = Image.new("RGB", (w, h), bg)
    c.paste(n, ((w - n.width) // 2, (h - n.height) // 2))
    return c


def panel_bg(im):
    """median of the panel border → blends the letterbox into the artwork"""
    w, h = im.size
    px = []
    for x in range(0, w, 7):
        px.append(im.getpixel((x, 2))); px.append(im.getpixel((x, h - 3)))
    for y in range(0, h, 7):
        px.append(im.getpixel((2, y))); px.append(im.getpixel((w - 3, y)))
    px.sort(key=lambda c: c[0] + c[1] + c[2])
    return px[len(px) // 2]


def rebuild(fn):
    path = os.path.join(SRC, fn)
    im = Image.open(path).convert("RGB")
    cfg = CFG[fn]
    boxes = cfg.get("boxes") or detect_panels(path)
    out = Image.new("RGB", (BW, BH), PAPER)
    for i, gi in enumerate(cfg["idx"]):
        panel = im.crop(boxes[gi])
        t = contain(panel, TW - 10, TH - 10, bg=panel_bg(panel))
        out.paste(t, ((i % 3) * TW + 5, (i // 3) * TH + 5))
    d = ImageDraw.Draw(out)
    for c in (1, 2):
        d.line([(c * TW, 0), (c * TW, BH)], fill=LINE, width=3)
    d.line([(0, TH), (BW, TH)], fill=LINE, width=3)
    return out


# ---------------------------------------------------------------- canvas
sheet = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(sheet)
d.rectangle([0, 0, W, 14], fill=RED)
d.rectangle([0, H - 10, W, H], fill=RED)


def spaced(xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking


spaced((70, 40), "REKSIO", font(F_BOLD, 100), INK, tracking=14)
spaced((78, 156), "2D ANIMATION  ·  WERSJA POZYTYWNA", font(F_BOLD, 27), RED, tracking=7)

meta = "30 UJĘĆ  ·  4K UHD  ·  MODEL SHEET 2D  ·  POSTAĆ POZYTYWNA, PRZYJAZNA"
d.text(((W - d.textlength(meta, font=font(F_REG, 24))) / 2, 84), meta, font=font(F_REG, 24), fill=MUTED)

# right badge
bx = W - 70
d.text((bx - d.textlength("CHARACTER SHEET", font=font(F_BOLD, 16)), 52), "CHARACTER SHEET",
       font=font(F_BOLD, 16), fill=MUTED)
d.text((bx - d.textlength("SEASON 01 · v1.0", font=font(F_BOLD, 26)), 76), "SEASON 01 · v1.0",
       font=font(F_BOLD, 26), fill=INK)

d.line([(70, 200), (W - 70, 200)], fill=LINE, width=2)
d.line([(70, 200), (300, 200)], fill=RED, width=6)

M, GAP = 72, 24
row1 = dict(y=276, h=1000, w=(W - 2 * M - GAP) // 2)
row2 = dict(y=276 + 1000 + 60, h=650, w=(W - 2 * M - 2 * GAP) // 3)

cells = []
for i, b in enumerate(BLOCKS[:2]):
    cells.append((M + i * (row1["w"] + GAP), row1["y"], row1["w"], row1["h"], b))
for i, b in enumerate(BLOCKS[2:]):
    cells.append((M + i * (row2["w"] + GAP), row2["y"], row2["w"], row2["h"], b))

f_tag, f_cap = font(F_BOLD, 26), font(F_BOLD, 25)
f_rng, f_num = font(F_BOLD, 20), font(F_BOLD, 22)

shot = 0
for (x, y, cw, ch, b) in cells:
    sheet.paste(rebuild(b["file"]).resize((cw, ch), Image.LANCZOS), (x, y))
    d = ImageDraw.Draw(sheet)
    d.rectangle([x - 2, y - 2, x + cw + 1, y + ch + 1], outline=LINE, width=3)

    d.text((x, y - 52), b["tag"], font=f_tag, fill=RED)
    tagw = d.textlength(b["tag"], font=f_tag)
    d.text((x + tagw + 14, y - 51), b["cap"], font=f_cap, fill=INK)
    rng = f"{b['first']:02d}–{b['first'] + 5:02d}"
    d.text((x + cw - d.textlength(rng, font=f_rng), y - 48), rng, font=f_rng, fill=MUTED)

    for r in range(2):
        for c in range(3):
            shot += 1
            px, py = x + c * (cw / 3) + 12, y + r * (ch / 2) + 12
            lab = f"{shot:02d}"
            tw_ = d.textlength(lab, font=f_num)
            d.rectangle([px, py, px + tw_ + 18, py + 32], fill=INK)
            d.text((px + 9, py + 5), lab, font=f_num, fill=PAPER)

# ---------------------------------------------------------------- footer
FY = row2["y"] + row2["h"] + 34
d.line([(M, FY - 12), (W - M, FY - 12)], fill=LINE, width=2)

pal = [("SKÓRA", "#E8B48C"), ("SKÓRA 2", "#C98A5F"), ("BRODA", "#4A3527"),
       ("CZERŃ", "#1E1B19"), ("CZERWONY", "#C51F1F"), ("PAPIER", "#F6F0E4")]
px = M
for name, hexv in pal:
    d.rectangle([px, FY, px + 40, FY + 40], fill=hexv, outline=LINE, width=1)
    d.text((px, FY + 46), name, font=font(F_BOLD, 14), fill=INK)
    d.text((px, FY + 63), hexv, font=font(F_REG, 13), fill=MUTED)
    px += 116

sx = M + 116 * len(pal) + 26
specs = [
    ("POSTAĆ / CHARACTER", "łyse, krępy, dobroduszny trener · duży nos, gęsta broda, odstające uszy"),
    ("CHARAKTER / MOOD", "pozytywny, ciepły, wspierający · zawsze uśmiechnięty, gest thumbs-up"),
    ("STYL / STYLE", "2D cel shading, gruby kontur, ciepła paleta · proporcje cartoon"),
    ("STRÓJ / OUTFIT", "czarny t-shirt z czerwoną tarczą REKSIO FIGHT TEAM · czerwone bandaże"),
]
yy = FY + 2
for k, v in specs:
    d.text((sx, yy), k, font=font(F_BOLD, 13), fill=RED)
    d.text((sx + 210, yy), v, font=font(F_REG, 17), fill=INK)
    yy += 28

rx = W - M
d.text((rx - d.textlength("UJĘCIA / SHOTS", font=font(F_BOLD, 15)), FY + 2),
       "UJĘCIA / SHOTS", font=font(F_BOLD, 15), fill=RED)
for i, ln in enumerate(["01–06 obrót  ·  07–12 mimika  ·  13–18 pozy",
                        "19–24 style 2D  ·  25–30 sceny"]):
    d.text((rx - d.textlength(ln, font=font(F_REG, 18)), FY + 26 + i * 26), ln,
           font=font(F_REG, 18), fill=INK)

sheet.save(os.path.join(OUT, "REKSIO_2D_animation_sheet_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_2D_animation_sheet_4K.jpg"), quality=94, subsampling=0)
print("ok", sheet.size)
