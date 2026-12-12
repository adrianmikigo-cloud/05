#!/usr/bin/env python3
"""REKSIO — 4K character reference sheet composer (3840x2160, 30 shotów)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_src")
OUT = os.path.dirname(os.path.abspath(__file__))

W, H = 3840, 2160

# ---------- palette ----------
BG        = (14, 14, 16)
PANEL_BG  = (20, 20, 23)
INK       = (240, 238, 234)
MUTED     = (150, 148, 145)
RED       = (214, 26, 28)
RED_DARK  = (120, 14, 16)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG  = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def spaced(draw, xy, text, f, fill, tracking=0, anchor_left=True):
    """draw text with manual letter spacing; returns width"""
    x, y = xy
    total = sum(draw.textlength(c, font=f) + tracking for c in text) - tracking
    if not anchor_left:
        x -= total
    for c in text:
        draw.text((x, y), c, font=f, fill=fill)
        x += draw.textlength(c, font=f) + tracking
    return total


def fit(im, box_w, box_h):
    """contain-fit onto PANEL_BG"""
    r = min(box_w / im.width, box_h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    canvas = Image.new("RGB", (box_w, box_h), PANEL_BG)
    canvas.paste(n, ((box_w - n.width) // 2, (box_h - n.height) // 2))
    return canvas, (box_w - n.width) // 2, (box_h - n.height) // 2, n.width, n.height


def cover(im, box_w, box_h):
    r = max(box_w / im.width, box_h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    x = (n.width - box_w) // 2
    y = (n.height - box_h) // 2
    return n.crop((x, y, x + box_w, y + box_h))


# (block D now arrives as a clean 3x2 grid; helper kept unused)
def rebuild_block4():
    im = Image.open(os.path.join(SRC, "block4_gear_v2.png")).convert("RGB")
    cw, ch = im.width // 4, im.height // 2   # 344 x 384
    top = [(0, 0), (1, 0), (2, 0)]
    bot = [(1, 1), (2, 1), (3, 1)]
    tiles = [im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)) for c, r in top + bot]
    gap = 6
    out = Image.new("RGB", (cw * 3 + gap * 2, ch * 2 + gap), (232, 230, 226))
    for i, t in enumerate(tiles[:3]):
        out.paste(t, (i * (cw + gap), 0))
    for i, t in enumerate(tiles[3:]):
        out.paste(t, (i * (cw + gap), ch + gap))
    return out


# ---------- blocks: file, columns, rows, caption ----------
BLOCKS = [
    dict(file="block1_turnaround_v3.png", cols=3, rows=2, tag="A", first=1,
         cap="OBRÓT POSTACI / TURNAROUND"),
    dict(file="block2_heads.png", cols=3, rows=2, tag="B", first=7,
         cap="GŁOWA I MIMIKA / EXPRESSIONS"),
    dict(file="block3_action.png", cols=3, rows=2, tag="C", first=13,
         cap="AKCJA / ACTION POSES"),
    dict(file="block4_gear_v3.png", cols=3, rows=2, tag="D", first=19,
         cap="STYLIZACJE / WARDROBE"),
    dict(file="block5_details.png", cols=3, rows=2, tag="E", first=25,
         cap="DETALE / DETAILS & TATTOOS"),
]

# ---------- load ----------
img_a = Image.open(os.path.join(SRC, "block1_turnaround_v3.png")).convert("RGB")
img_b = Image.open(os.path.join(SRC, "block2_heads.png")).convert("RGB")
img_c = Image.open(os.path.join(SRC, "block3_action.png")).convert("RGB")
img_d = Image.open(os.path.join(SRC, "block4_gear_v3.png")).convert("RGB")
img_e = Image.open(os.path.join(SRC, "block5_details.png")).convert("RGB")
images = {"block1_turnaround_v3.png": img_a, "block2_heads.png": img_b,
          "block3_action.png": img_c, "block4_gear_v3.png": img_d,
          "block5_details.png": img_e}

sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

# subtle vignette / gradient background
grad = Image.new("L", (1, H))
for y in range(H):
    grad.putpixel((0, y), int(10 + 26 * (1 - abs(y / H - 0.45) * 2) ** 2))
sheet.paste(Image.new("RGB", (W, H), (22, 22, 26)), (0, 0), grad.resize((W, H)))

# ---------- header ----------
HEAD_H = 196
d = ImageDraw.Draw(sheet)

# red accent block on the left of the title
d.rectangle([70, 52, 86, 150], fill=RED)

f_title = font(F_BOLD, 96)
w1 = spaced(d, (110, 44), "REKSIO", f_title, INK, tracking=14)
f_sub = font(F_BOLD, 27)
spaced(d, (118, 148), "FIGHT TEAM  ·  KARTA POSTACI", f_sub, RED, tracking=6)

# centre subtitle
f_meta = font(F_REG, 25)
meta = "PLANSZA REFERENCYJNA POSTACI  ·  CHARACTER REFERENCE SHEET  ·  30 UJĘĆ  ·  4K UHD"
mw = d.textlength(meta, font=f_meta)
# right block
f_r1 = font(F_BOLD, 24)
f_r2 = font(F_REG, 22)
rx = W - 70
t1 = "STYL ANIMOWANY 3D"
t2 = "LIKENESS ODWZOROWANY  ·  v1.0"
w_1 = d.textlength(t1, font=f_r1)
w_2 = d.textlength(t2, font=f_r2)
d.text((rx - w_1, 62), t1, font=f_r1, fill=RED)
d.text((rx - w_2, 96), t2, font=f_r2, fill=MUTED)
# meta line centred between
d.text(((W - mw) / 2, 74), meta, font=f_meta, fill=MUTED)

d.line([(70, 186), (W - 70, 186)], fill=(60, 60, 66), width=2)
d.line([(70, 186), (330, 186)], fill=RED, width=4)

# ---------- layout ----------
M = 70
GAPX, GAPY = 22, 24
TOP = 212
BOTTOM_LIMIT = 1952

row1_h = 1044
row2_h = 692
row1_y = TOP
row2_y = row1_y + row1_h + GAPY

row1_w = (W - 2 * M - GAPX) // 2          # 1869
row2_w = (W - 2 * M - 2 * GAPX) // 3      # 1239

cells = []
cells.append((M, row1_y, row1_w, row1_h, "block1_turnaround_v3.png"))
cells.append((M + row1_w + GAPX, row1_y, row1_w, row1_h, "block2_heads.png"))
for i, fn in enumerate(["block3_action.png", "block4_gear_v3.png", "block5_details.png"]):
    cells.append((M + i * (row2_w + GAPX), row2_y, row2_w, row2_h, fn))

badge_f = font(F_BOLD, 21)
cap_f = font(F_BOLD, 23)
cap_fs = font(F_REG, 19)

shot = 0
for (x, y, cw, ch, fn) in cells:
    meta_b = next(b for b in BLOCKS if b["file"] == fn)
    src = images[fn]
    tile, ox, oy, nw, nh = fit(src, cw, ch)
    sheet.paste(tile, (x, y))

    d = ImageDraw.Draw(sheet, "RGBA")
    # frame
    d.rectangle([x - 1, y - 1, x + cw, y + ch], outline=(52, 52, 58), width=1)

    # caption bar over the top of every panel cell
    bar_h = 40
    d.rectangle([x, y, x + cw, y + bar_h], fill=(10, 10, 12, 200))
    d.rectangle([x, y, x + 6, y + bar_h], fill=RED + (255,))
    d.text((x + 18, y + 9), meta_b["tag"], font=cap_f, fill=RED)
    tagw = d.textlength(meta_b["tag"], font=cap_f)
    d.text((x + 18 + tagw + 12, y + 9), f"{meta_b['cap']}", font=cap_f, fill=INK)
    num_range = f"{meta_b['first']:02d}–{meta_b['first'] + meta_b['cols'] * meta_b['rows'] - 1:02d}"
    rw = d.textlength(num_range, font=cap_fs)
    d.text((x + cw - 18 - rw, y + 11), num_range, font=cap_fs, fill=MUTED)

    # per-panel number badges on the grid
    gx0, gy0 = ox, oy + bar_h
    gw, gh = nw, nh - bar_h
    pcw, pch = gw / meta_b["cols"], gh / meta_b["rows"]
    for r in range(meta_b["rows"]):
        for c in range(meta_b["cols"]):
            shot += 1
            bx = x + gx0 + c * pcw + 10
            by = y + gy0 + r * pch + 10
            label = f"{shot:02d}"
            tw = d.textlength(label, font=badge_f)
            d.rounded_rectangle([bx, by, bx + tw + 20, by + 32], radius=5,
                                fill=(10, 10, 12, 190), outline=(255, 255, 255, 40))
            d.text((bx + 10, by + 6), label, font=badge_f, fill=(255, 255, 255, 235))

# ---------- footer ----------
FY = row2_y + row2_h + 34
d = ImageDraw.Draw(sheet, "RGBA")
d.line([(M, FY - 16), (W - M, FY - 16)], fill=(52, 52, 58), width=2)
d.line([(M, FY - 16), (M + 120, FY - 16)], fill=RED, width=4)

pal = [("SKÓRA", "#B98A6E"), ("BRODA", "#4A3B30"), ("SIWIZNA", "#8C8377"),
       ("BANDAŻE", "#C0181B"), ("SPODNIE", "#141414"), ("AKCENT", "#D61A1C"),
       ("TŁO", "#141416")]
f_pal = font(F_BOLD, 17)
f_pal2 = font(F_REG, 16)
px, py = M, FY + 2
for name, hexv in pal:
    d.rounded_rectangle([px, py, px + 48, py + 48], radius=4,
                        fill=hexv, outline=(255, 255, 255, 60), width=2)
    d.text((px, py + 56), name, font=f_pal, fill=INK)
    d.text((px, py + 76), hexv, font=f_pal2, fill=MUTED)
    px += 122

# spec column
sx = M + 122 * len(pal) + 26
f_key = font(F_BOLD, 16)
f_val = font(F_REG, 19)
specs = [
    ("BUDOWA / BUILD", "180 cm  ·  krępa, szerokie bary, gruby kark, ciężkie ręce"),
    ("TATUAŻE / TATTOOS", "REKSIO FIGHT TEAM (mostek) · portret (prawa pierś) · panel (lewa pierś)"),
    ("", "TRUGOT (lewy bark) · D-CARS 4x4 (lewy biceps)"),
    ("SPRZĘT / GEAR", "czerwone bandaże · spodenki PITBULL · jersey FIGHT MODE · szlafrok z kapturem"),
]
yy = FY + 2
for k, v in specs:
    if k:
        d.text((sx, yy), k, font=f_key, fill=RED)
        d.text((sx + 230, yy + 1), v, font=f_val, fill=INK)
    else:
        d.text((sx + 230, yy + 1), v, font=f_val, fill=INK)
    yy += 36

# shot index (right)
rx0 = W - M
f_ix1 = font(F_BOLD, 17)
f_ix2 = font(F_REG, 19)
d.text((rx0 - d.textlength("UJĘCIA / SHOTS", font=f_ix1), FY + 2),
       "UJĘCIA / SHOTS", font=f_ix1, fill=RED)
line2 = "01–06 obrót  ·  07–12 mimika  ·  13–18 akcja"
line3 = "19–24 stylizacje  ·  25–30 detale"
for i, ln in enumerate([line2, line3]):
    d.text((rx0 - d.textlength(ln, font=f_ix2), FY + 32 + i * 30), ln, font=f_ix2, fill=INK)

sheet.save(os.path.join(OUT, "REKSIO_plansza_referencyjna_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_plansza_referencyjna_4K.jpg"), quality=93, subsampling=0)
print("saved", sheet.size)
