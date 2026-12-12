#!/usr/bin/env python3
"""REKSIO — 4K FACE sheet, DARK edition (3840x2160, 30 ujęć twarzy)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src10")
OUT = HERE
W, H = 3840, 2160

BG      = (13, 13, 15)
INK     = (240, 238, 233)
MUTED   = (152, 149, 143)
RED     = (214, 26, 28)
LINE    = (58, 58, 64)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG  = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)


def grid_boxes(w, h, cols, rows, inset=4):
    cw, ch = w / cols, h / rows
    return [(round(c * cw) + inset, round(r * ch) + inset,
             round((c + 1) * cw) - inset, round((r + 1) * ch) - inset)
            for r in range(rows) for c in range(cols)]


# which tiles (grid index) to use from each sheet, in drawing order
SEL = {
    "v6_1_angles.png":      dict(boxes=[(3, 3, 338, 337), (341, 3, 678, 337), (681, 3, 1021, 337),
                                        (3, 340, 505, 677), (508, 340, 1021, 677),
                                        (508, 680, 1021, 1021)], mode="center"),
    "v6_2_expressions.png": dict(cols=3, rows=3, idx=[0, 1, 2, 3, 4, 8]),
    "v6_3_emotions.png":    dict(cols=3, rows=2, idx=[0, 1, 2, 3, 4, 5]),
    "v6_4_light.png":       dict(cols=3, rows=3, idx=[0, 1, 2, 3, 4, 7]),
    "v6_5_details.png":     dict(cols=3, rows=2, idx=[0, 1, 2, 3, 4, 5]),
}

BLOCKS = [
    dict(file="v6_1_angles.png",      tag="A", first=1,  cap="KĄTY / ANGLES"),
    dict(file="v6_2_expressions.png", tag="B", first=7,  cap="MIMIKA / EXPRESSIONS"),
    dict(file="v6_3_emotions.png",    tag="C", first=13, cap="EMOCJE / EMOTIONS"),
    dict(file="v6_4_light.png",       tag="D", first=19, cap="ŚWIATŁO / LIGHTING"),
    dict(file="v6_5_details.png",     tag="E", first=25, cap="DETALE / DETAILS"),
]

TW, TH = 458, 384
BW, BH = TW * 3, TH * 2


def cover(im, w, h, k=0.58, mode="smart"):
    """scale to fill, then centre the crop on the bright head region"""
    from PIL import Image as _I
    r = max(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    g = n.convert("L").resize((n.width // 4, n.height // 4))
    px = g.load()
    xs, ys, tot = [], [], 0
    for yy in range(g.height):
        for xx in range(g.width):
            if px[xx, yy] > 58:
                xs.append(xx); ys.append(yy); tot += 1
    if mode == "center":
        cx, cy = n.width / 2, n.height / 2
    elif tot > 50:
        x0, x1 = min(xs) * 4, max(xs) * 4
        y0 = min(ys) * 4
        bw = x1 - x0
        cx = (x0 + x1) / 2
        cy = y0 + k * bw
    else:
        cx, cy = n.width / 2, n.height / 2
    x = min(max(0, int(cx - w / 2)), n.width - w)
    y = min(max(0, int(cy - h / 2)), n.height - h)
    return n.crop((x, y, x + w, y + h))


def contain(im, w, h):
    """fit the whole panel and pad it with the panel's own background colour"""
    r = min(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    ring = Image.new("RGB", (1, 1))
    px = im.load()
    bw, bh = 6, 6
    vals = []
    for x in range(0, im.width, max(1, im.width // 40)):
        vals.append(px[x, 0]); vals.append(px[x, im.height - 1])
    for y in range(0, im.height, max(1, im.height // 40)):
        vals.append(px[0, y]); vals.append(px[im.width - 1, y])
    vals.sort(key=lambda c: c[0] + c[1] + c[2])
    base = vals[len(vals) // 4]
    base = tuple(round(0.40 * c + 0.60 * bgc) for c, bgc in zip(base, BG))
    bg = Image.new("RGB", (w, h), base)
    bg.paste(n, ((w - n.width) // 2, (h - n.height) // 2))
    return bg


def rebuild(fn):
    im = Image.open(os.path.join(SRC, fn)).convert("RGB")
    cfg = SEL[fn]
    if "boxes" in cfg:
        boxes = cfg["boxes"]
        idx = list(range(len(boxes)))
    else:
        boxes = grid_boxes(im.width, im.height, cfg["cols"], cfg["rows"], inset=5)
        idx = cfg["idx"]
    out = Image.new("RGB", (BW, BH), BG)
    for i, gi in enumerate(idx):
        t = contain(im.crop(boxes[gi]), TW, TH)
        out.paste(t, ((i % 3) * TW, (i // 3) * TH))
    d = ImageDraw.Draw(out)
    for c in (1, 2):
        d.line([(c * TW, 0), (c * TW, BH)], fill=LINE, width=3)
    d.line([(0, TH), (BW, TH)], fill=LINE, width=3)
    return out


# ---------------------------------------------------------------- canvas
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)
# soft vertical gradient
grad = Image.new("L", (1, H))
for y in range(H):
    grad.putpixel((0, y), int(6 + 24 * (1 - abs(y / H - 0.42) * 2) ** 2))
sheet.paste(Image.new("RGB", (W, H), (24, 24, 28)), (0, 0), grad.resize((W, H)))
d = ImageDraw.Draw(sheet)


def spaced(xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking


# ---------------------------------------------------------------- header
d.rectangle([70, 46, 86, 158], fill=RED)
spaced((110, 38), "REKSIO", font(F_BOLD, 98), INK, tracking=14)
spaced((118, 152), "FACE SHEET  ·  PLANSZA TWARZY  ·  WERSJA v6", font(F_BOLD, 26), RED, tracking=7)

meta = "30 UJĘĆ TWARZY  ·  4K UHD  ·  WERSJA v6  ·  ~33 LATA  ·  NOS MNIEJSZY, NATURALNY KOLOR SKÓRY  ·  NAJBLIŻEJ ORYGINAŁU"
f_meta = font(F_REG, 24)
d.text(((W - d.textlength(meta, font=f_meta)) / 2, 82), meta, font=f_meta, fill=MUTED)

refs = ["928941313_28975361012160032_7732550903480405365_n.jpg", "841544844_18021405899930929_2548736157168895125_n.jpg"]
th_w, th_h = 150, 112
tx = W - 72
d.text((tx - 2 * (th_w + 12) + 12, 32), "ZATWIERDZONE / APPROVED", font=font(F_BOLD, 15), fill=MUTED)
for i, r in enumerate(reversed(refs)):
    rimg = Image.open(os.path.join("/tmp/arena-coding-uploads", r)).convert("RGB")
    t = cover(rimg, th_w, th_h, mode="center")
    x = tx - (i + 1) * (th_w + 12) + 12
    sheet.paste(t, (x, 58))
    d.rectangle([x - 1, 57, x + th_w, 58 + th_h], outline=(90, 90, 98), width=1)

d.line([(70, 198), (W - 70, 198)], fill=LINE, width=2)
d.line([(70, 198), (300, 198)], fill=RED, width=5)

# ---------------------------------------------------------------- layout
M, GAP = 72, 24
row1 = dict(y=272, h=1000, w=(W - 2 * M - GAP) // 2)
row2 = dict(y=272 + 1000 + 60, h=650, w=(W - 2 * M - 2 * GAP) // 3)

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
    d.rectangle([x - 2, y - 2, x + cw + 1, y + ch + 1], outline=(74, 74, 82), width=2)

    d.text((x, y - 50), b["tag"], font=f_tag, fill=RED)
    tagw = d.textlength(b["tag"], font=f_tag)
    d.text((x + tagw + 14, y - 49), b["cap"], font=f_cap, fill=INK)
    rng = f"{b['first']:02d}–{b['first'] + 5:02d}"
    d.text((x + cw - d.textlength(rng, font=f_rng), y - 46), rng, font=f_rng, fill=MUTED)

    for r in range(2):
        for c in range(3):
            shot += 1
            bx, by = x + c * (cw / 3) + 12, y + r * (ch / 2) + 12
            lab = f"{shot:02d}"
            tw_ = d.textlength(lab, font=f_num)
            d.rectangle([bx, by, bx + tw_ + 18, by + 32], fill=(232, 230, 225))
            d.text((bx + 9, by + 5), lab, font=f_num, fill=(18, 18, 20))

# ---------------------------------------------------------------- footer
FY = row2["y"] + row2["h"] + 34
d.line([(M, FY - 12), (W - M, FY - 12)], fill=LINE, width=2)

pal = [("SKÓRA", "#B98A6E"), ("CIEŃ", "#6E5546"), ("BRODA", "#3B3028"),
       ("SIWIZNA", "#958D84"), ("AKCENT", "#D61A1C"), ("TŁO", "#0D0D0F")]
px = M
for name, hexv in pal:
    d.rectangle([px, FY, px + 40, FY + 40], fill=hexv, outline=(90, 90, 98), width=1)
    d.text((px, FY + 46), name, font=font(F_BOLD, 15), fill=INK)
    d.text((px, FY + 64), hexv, font=font(F_REG, 14), fill=MUTED)
    px += 112

sx = M + 112 * len(pal) + 26
specs = [
    ("WIEK / AGE", "~33 lata · twarz wąska, ostra żuchwa, policzki smukłe, oczy bez cieni"),
    ("TWARZ / FACE", "nos duży, ale mniejszy niż w v5, naturalny kolor skóry bez czerwieni · wał brwiowy ciężki"),
    ("", "dolna powieka gładka, tylko nikły cień · skóra równa, bez rumieńca na nosie i policzkach"),
    ("BRODA / BEARD", "gęsta, ciemny brąz, bez siwizny, gęsty wąs, naturalna linia"),
]
yy = FY + 2
for k, v in specs:
    if k:
        d.text((sx, yy), k, font=font(F_BOLD, 14), fill=RED)
    d.text((sx + 176, yy), v, font=font(F_REG, 18), fill=INK)
    yy += 30

rx = W - M
d.text((rx - d.textlength("UJĘCIA / SHOTS", font=font(F_BOLD, 15)), FY + 2),
       "UJĘCIA / SHOTS", font=font(F_BOLD, 15), fill=RED)
for i, ln in enumerate(["01–06 kąty  ·  07–12 mimika  ·  13–18 emocje",
                        "19–24 światło  ·  25–30 detale"]):
    d.text((rx - d.textlength(ln, font=font(F_REG, 18)), FY + 26 + i * 26), ln,
           font=font(F_REG, 18), fill=INK)

sheet.save(os.path.join(OUT, "REKSIO_plansza_twarzy_v6_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_plansza_twarzy_v6_4K.jpg"), quality=94, subsampling=0)
print("ok", sheet.size)
