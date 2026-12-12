#!/usr/bin/env python3
"""REKSIO — 4K FACE reference sheet (3840x2160, 30 ujęć twarzy)."""
from PIL import Image, ImageDraw, ImageFont
import os, random

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src2")
OUT = HERE

W, H = 3840, 2160

PAPER   = (238, 232, 221)
PAPER_D = (228, 221, 208)
INK     = (23, 22, 24)
MUTED   = (108, 101, 92)
RED     = (192, 20, 24)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG  = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

# ---------------------------------------------------------------- tile boxes
# panel rectangles cut out of the AI sheets (x0, y0, x1, y1)
BOX = {
    "face1_angles_v2.png": [(3, 3, 295, 437), (301, 3, 593, 437), (601, 3, 893, 437),
                            (3, 447, 443, 797), (453, 447, 893, 797), (453, 807, 893, 1192)],
    "face2_expr_v2.png":   [(3, 3, 414, 418), (424, 3, 839, 418), (849, 3, 1261, 418),
                            (3, 429, 414, 845), (424, 429, 839, 845), (849, 429, 1261, 845)],
    "face3_emot_v3.png":   [(3, 3, 414, 418), (424, 3, 839, 418), (849, 3, 1261, 418),
                            (3, 429, 414, 845), (424, 429, 839, 845), (849, 429, 1261, 845)],
    "face4_light_v2.png":  [(3, 3, 414, 418), (424, 3, 839, 418), (849, 3, 1261, 418),
                            (3, 429, 414, 845), (424, 429, 839, 845), (849, 429, 1261, 845)],
    "face5_detail_v2.png": [(3, 3, 574, 397), (581, 3, 893, 397), (3, 411, 435, 754),
                            (442, 411, 893, 754), (3, 763, 433, 1192), (440, 763, 893, 1192)],
}

BLOCKS = [
    dict(file="face1_angles_v2.png", tag="A", first=1, cap="KĄTY / ANGLES"),
    dict(file="face2_expr_v2.png",   tag="B", first=7, cap="MIMIKA / EXPRESSIONS"),
    dict(file="face3_emot_v3.png",   tag="C", first=13, cap="EMOCJE / EMOTIONS"),
    dict(file="face4_light_v2.png",  tag="D", first=19, cap="ŚWIATŁO / LIGHTING"),
    dict(file="face5_detail_v2.png", tag="E", first=25, cap="DETALE / DETAILS"),
]

TW, TH = 458, 384          # tile size inside rebuilt block
BW, BH = TW * 3, TH * 2    # 1374 x 768


def cover(im, w, h, top_bias=0.22):
    r = max(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    x = (n.width - w) // 2
    y = int((n.height - h) * top_bias)
    return n.crop((x, y, x + w, y + h))


def rebuild(fn):
    im = Image.open(os.path.join(SRC, fn)).convert("RGB")
    out = Image.new("RGB", (BW, BH), PAPER)
    for i, b in enumerate(BOX[fn]):
        # inset to drop the AI sheet's own divider lines
        ins = 18 if fn.startswith("face5") else 5
        b = (b[0] + ins, b[1] + ins, b[2] - ins, b[3] - ins)
        t = cover(im.crop(b), TW, TH)
        out.paste(t, ((i % 3) * TW, (i // 3) * TH))
    od = ImageDraw.Draw(out)
    for c in (1, 2):
        od.line([(c * TW, 0), (c * TW, BH)], fill=(92, 86, 78), width=2)
    od.line([(0, TH), (BW, TH)], fill=(92, 86, 78), width=2)
    return out


# ---------------------------------------------------------------- canvas
sheet = Image.new("RGB", (W, H), PAPER)
# paper grain
grain = Image.new("L", (W // 4, H // 4))
random.seed(7)
grain.putdata([random.randint(0, 26) for _ in range(grain.width * grain.height)])
grain = grain.resize((W, H))
sheet = Image.composite(Image.new("RGB", (W, H), PAPER_D), sheet, grain.point(lambda v: int(v * 1.6)))
d = ImageDraw.Draw(sheet)


def spaced(xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking
    return x - xy[0]


# ---------------------------------------------------------------- header
d.rectangle([70, 46, 86, 158], fill=RED)
spaced((110, 38), "REKSIO", font(F_BOLD, 98), INK, tracking=14)
spaced((118, 152), "FACE SHEET  ·  PLANSZA TWARZY", font(F_BOLD, 26), RED, tracking=7)

meta = "30 UJĘĆ TWARZY  ·  4K UHD  ·  STYL ANIMOWANY  ·  LIKENESS 1:1"
f_meta = font(F_REG, 24)
d.text(((W - d.textlength(meta, font=f_meta)) / 2, 82), meta, font=f_meta, fill=MUTED)

# reference thumbnails (right)
refs = ["928941313_28975361012160032_7732550903480405365_n.jpg",
        "841736072_18021405572930929_7956680507152642004_n.jpg",
        "Bez nazwy.jpg"]
tx = W - 70
th_w, th_h = 152, 112
d.text((tx - 3 * (th_w + 12) + 8, 34), "REFERENCJA / REFERENCE", font=font(F_BOLD, 15), fill=MUTED)
for i, r in enumerate(reversed(refs)):
    img = Image.open(os.path.join("/tmp/arena-coding-uploads", r)).convert("RGB")
    t = cover(img, th_w, th_h, top_bias=0.15)
    x = tx - (i + 1) * (th_w + 12) + 12
    sheet.paste(t, (x, 60))
    d.rectangle([x - 1, 59, x + th_w, 60 + th_h], outline=(120, 112, 100), width=1)

d.line([(70, 198), (W - 70, 198)], fill=(60, 56, 50), width=2)
d.line([(70, 198), (300, 198)], fill=RED, width=5)

# ---------------------------------------------------------------- layout
M = 72
GAP = 24
row1 = dict(y=272, h=1000, w=(W - 2 * M - GAP) // 2)
row2 = dict(y=272 + 1000 + 60, h=650, w=(W - 2 * M - 2 * GAP) // 3)

cells = []
for i, b in enumerate(BLOCKS[:2]):
    cells.append((M + i * (row1["w"] + GAP), row1["y"], row1["w"], row1["h"], b))
for i, b in enumerate(BLOCKS[2:]):
    cells.append((M + i * (row2["w"] + GAP), row2["y"], row2["w"], row2["h"], b))

f_tag = font(F_BOLD, 26)
f_cap = font(F_BOLD, 25)
f_rng = font(F_BOLD, 20)
f_num = font(F_BOLD, 22)

shot = 0
for (x, y, cw, ch, b) in cells:
    block = rebuild(b["file"])
    tile = block.resize((cw, ch), Image.LANCZOS)
    sheet.paste(tile, (x, y))

    d = ImageDraw.Draw(sheet)
    d.rectangle([x - 2, y - 2, x + cw + 1, y + ch + 1], outline=(58, 54, 48), width=2)

    # caption strip above the block (on paper)
    d.rectangle([x, y - 44, x, y - 44])  # noop keep ref
    d.text((x, y - 50), b["tag"], font=f_tag, fill=RED)
    tagw = d.textlength(b["tag"], font=f_tag)
    d.text((x + tagw + 14, y - 49), b["cap"], font=f_cap, fill=INK)
    rng = f"{b['first']:02d}–{b['first'] + 5:02d}"
    d.text((x + cw - d.textlength(rng, font=f_rng), y - 46), rng, font=f_rng, fill=MUTED)

    # number badges
    for r in range(2):
        for c in range(3):
            shot += 1
            bx = x + c * (cw / 3) + 12
            by = y + r * (ch / 2) + 12
            lab = f"{shot:02d}"
            tw_ = d.textlength(lab, font=f_num)
            d.rectangle([bx, by, bx + tw_ + 18, by + 32], fill=(20, 19, 21))
            d.text((bx + 9, by + 5), lab, font=f_num, fill=PAPER)

# ---------------------------------------------------------------- footer
FY = row2["y"] + row2["h"] + 34
d.line([(M, FY - 12), (W - M, FY - 12)], fill=(60, 56, 50), width=2)

pal = [("SKÓRA", "#C49479"), ("CIEŃ", "#8F6450"), ("BRODA", "#3F3229"),
       ("SIWIZNA", "#9A9288"), ("AKCENT", "#C01418"), ("PAPIER", "#EEE8DD")]
f_p = font(F_BOLD, 15)
f_p2 = font(F_REG, 14)
px = M
for name, hexv in pal:
    d.rectangle([px, FY, px + 40, FY + 40], fill=hexv, outline=(120, 112, 100), width=1)
    d.text((px, FY + 46), name, font=f_p, fill=INK)
    d.text((px, FY + 64), hexv, font=f_p2, fill=MUTED)
    px += 112

sx = M + 112 * len(pal) + 26
specs = [
    ("TWARZ / FACE", "czoło szerokie, 4 głębokie zmarszczki · ciężki, wystający wał brwiowy"),
    ("", "oczy małe, głęboko osadzone, szare · nos duży, mięsisty, czerwony czubek"),
    ("", "policzki pełne, worki pod oczami, odstające uszy, skóra z przebarwieniami"),
    ("BRODA / BEARD", "gęsta, ciemny brąz z siwizną, gęsty wąs, naturalna linia"),
]
yy = FY + 2
for k, v in specs:
    if k:
        d.text((sx, yy), k, font=font(F_BOLD, 14), fill=RED)
    d.text((sx + 176, yy), v, font=font(F_REG, 18), fill=INK)
    yy += 30

rx = W - M
f_i1 = font(F_BOLD, 15)
f_i2 = font(F_REG, 18)
d.text((rx - d.textlength("UJĘCIA / SHOTS", font=f_i1), FY + 2), "UJĘCIA / SHOTS", font=f_i1, fill=RED)
for i, ln in enumerate(["01–06 kąty  ·  07–12 mimika  ·  13–18 emocje",
                        "19–24 światło  ·  25–30 detale"]):
    d.text((rx - d.textlength(ln, font=f_i2), FY + 26 + i * 26), ln, font=f_i2, fill=INK)

sheet.save(os.path.join(OUT, "REKSIO_plansza_twarzy_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_plansza_twarzy_4K.jpg"), quality=94, subsampling=0)
print("ok", sheet.size)
