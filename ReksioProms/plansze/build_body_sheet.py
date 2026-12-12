#!/usr/bin/env python3
"""REKSIO — 4K BUILD sheet (3840x2160, 30 ujęć sylwetki: szczupły i umięśniony)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src8")
OUT = HERE
W, H = 3840, 2160

BG    = (13, 13, 15)
INK   = (240, 238, 233)
MUTED = (152, 149, 143)
RED   = (214, 26, 28)
LINE  = (58, 58, 64)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG  = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)


def grid_boxes(w, h, cols, rows, inset=5):
    cw, ch = w / cols, h / rows
    return [(round(c * cw) + inset, round(r * ch) + inset,
             round((c + 1) * cw) - inset, round((r + 1) * ch) - inset)
            for r in range(rows) for c in range(cols)]


SEL = {
    "p2b_body.png":    dict(boxes=grid_boxes(1264, 848, 3, 2), mode="center", k=0.42),
    "p1b_torso.png":   dict(boxes=grid_boxes(1264, 848, 3, 2), mode="center", k=0.42),
    "p3_muscle.png":   dict(boxes=grid_boxes(1376, 768, 3, 2), mode="center", k=0.42),
    "p4_training.png": dict(boxes=[(2, 2, 486, 381), (490, 2, 964, 381), (968, 2, 1406, 381),
                                   (2, 385, 486, 766), (490, 385, 964, 766), (968, 385, 1406, 766)],
                           mode="center", k=0.42),
    "p5_gear.png":     dict(boxes=[(2, 2, 350, 381), (354, 2, 700, 381),
                                   (2, 385, 388, 766), (392, 385, 778, 766),
                                   (782, 385, 1052, 766), (1056, 2, 1406, 766)],
                           mode="center", k=0.42),
}

BLOCKS = [
    dict(file="p2b_body.png",    tag="A", first=1,  cap="SYLWETKA / TURNAROUND"),
    dict(file="p1b_torso.png",   tag="B", first=7,  cap="TUŁÓW / TORSO"),
    dict(file="p3_muscle.png",   tag="C", first=13, cap="MUSKULATURA / DETAILS"),
    dict(file="p4_training.png", tag="D", first=19, cap="TRENING / TRAINING"),
    dict(file="p5_gear.png",     tag="E", first=25, cap="STRÓJ / GEAR"),
]

TW, TH = 405, 405
BW, BH = TW * 3, TH * 2


def cover(im, w, h, k=0.42, mode="center"):
    r = max(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    if mode == "center" or n.width == w:
        cx, cy = n.width / 2, n.height / 2
    else:
        g = n.convert("L").resize((max(1, n.width // 4), max(1, n.height // 4)))
        px = g.load()
        xs, ys, tot = [], [], 0
        for yy in range(g.height):
            for xx in range(g.width):
                if px[xx, yy] > 58:
                    xs.append(xx); ys.append(yy); tot += 1
        if tot > 50:
            x0, x1 = min(xs) * 4, max(xs) * 4
            y0 = min(ys) * 4
            cx = (x0 + x1) / 2
            cy = y0 + k * (x1 - x0)
        else:
            cx, cy = n.width / 2, n.height / 2
    x = min(max(0, int(cx - w / 2)), n.width - w)
    y = min(max(0, int(cy - h / 2)), n.height - h)
    return n.crop((x, y, x + w, y + h))


def contain(im, w, h):
    r = min(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    bg = cover(im, w, h, mode="center").filter(ImageFilter.GaussianBlur(22))
    bg = Image.blend(bg, Image.new("RGB", (w, h), BG), 0.62)
    bg.paste(n, ((w - n.width) // 2, (h - n.height) // 2))
    return bg


def rebuild(fn):
    im = Image.open(os.path.join(SRC, fn)).convert("RGB")
    cfg = SEL[fn]
    boxes = cfg["boxes"]
    out = Image.new("RGB", (BW, BH), BG)
    for i, b in enumerate(boxes[:6]):
        t = contain(im.crop(b), TW, TH)
        out.paste(t, ((i % 3) * TW, (i // 3) * TH))
    d = ImageDraw.Draw(out)
    for c in (1, 2):
        d.line([(c * TW, 0), (c * TW, BH)], fill=LINE, width=3)
    d.line([(0, TH), (BW, TH)], fill=LINE, width=3)
    return out


# ---------------------------------------------------------------- canvas
sheet = Image.new("RGB", (W, H), BG)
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
spaced((118, 152), "BUILD SHEET  ·  PLANSZA SYLWETKI  ·  WERSJA v1", font(F_BOLD, 26), RED, tracking=7)

meta = "30 UJĘĆ SYLWETKI  ·  4K UHD  ·  ~33 LATA  ·  SZCZUPŁY I UMIĘŚNIONY  ·  LEAN & MUSCULAR"
f_meta = font(F_REG, 24)
d.text(((W - d.textlength(meta, font=f_meta)) / 2, 82), meta, font=f_meta, fill=MUTED)

refs = ["image-1.png", "image-2.png"]
th_w, th_h = 150, 112
tx = W - 72
d.text((tx - 2 * (th_w + 12) + 12, 32), "ZATWIERDZONE / APPROVED", font=font(F_BOLD, 15), fill=MUTED)
for i, r in enumerate(reversed(refs)):
    p = os.path.join("/tmp/arena-coding-uploads", r)
    if not os.path.exists(p):
        continue
    rimg = Image.open(p).convert("RGB")
    t = cover(rimg, th_w, th_h, mode="center")
    x = tx - (i + 1) * (th_w + 12) + 12
    sheet.paste(t, (x, 58))
    d.rectangle([x - 1, 57, x + th_w, 58 + th_h], outline=(90, 90, 98), width=1)

d.line([(70, 198), (W - 70, 198)], fill=LINE, width=2)
d.line([(70, 198), (300, 198)], fill=RED, width=5)

# ---------------------------------------------------------------- layout 3x2 bloków
M, GAP = 72, 24
cw = (W - 2 * M - 2 * GAP) // 3
ch = cw * BH // BW
y1 = 250
y2 = y1 + ch + 46

cells = []
for i in range(3):
    cells.append((M + i * (cw + GAP), y1, cw, ch, BLOCKS[i]))
for i in range(3, 5):
    cells.append((M + (i - 3) * (cw + GAP), y2, cw, ch, BLOCKS[i]))
spec_cell = (M + 2 * (cw + GAP), y2, cw, ch, None)

f_tag, f_cap = font(F_BOLD, 26), font(F_BOLD, 24)
f_rng, f_num = font(F_BOLD, 20), font(F_BOLD, 21)

shot = 0
for (x, y, w_, h_, b) in cells:
    sheet.paste(rebuild(b["file"]).resize((w_, h_), Image.LANCZOS), (x, y))
    d = ImageDraw.Draw(sheet)
    d.rectangle([x - 2, y - 2, x + w_ + 1, y + h_ + 1], outline=(74, 74, 82), width=2)
    d.text((x, y - 46), b["tag"], font=f_tag, fill=RED)
    tagw = d.textlength(b["tag"], font=f_tag)
    d.text((x + tagw + 14, y - 45), b["cap"], font=f_cap, fill=INK)
    rng = f"{b['first']:02d}–{b['first'] + 5:02d}"
    d.text((x + w_ - d.textlength(rng, font=f_rng), y - 42), rng, font=f_rng, fill=MUTED)
    for r in range(2):
        for c in range(3):
            shot += 1
            bx, by = x + c * (w_ / 3) + 10, y + r * (h_ / 2) + 10
            lab = f"{shot:02d}"
            tw_ = d.textlength(lab, font=f_num)
            d.rectangle([bx, by, bx + tw_ + 16, by + 30], fill=(232, 230, 225))
            d.text((bx + 8, by + 5), lab, font=f_num, fill=(18, 18, 20))

# ---------------------------------------------------------------- karta spec
x, y, w_, h_, _b = spec_cell
d.rectangle([x - 2, y - 2, x + w_ + 1, y + h_ + 1], outline=(74, 74, 82), width=2)
d.text((x, y - 46), "F", font=f_tag, fill=RED)
d.text((x + 14 + d.textlength("F", font=f_tag), y - 45), "SPECYFIKACJA / BUILD SPEC", font=f_cap, fill=INK)

lines = [
    ("WZROST / WAGA", "183 cm  ·  ok. 82 kg  ·  niski poziom tłuszczu"),
    ("BARKI / TALIA", "barki szerokie, talia wąska — wyraźny V-taper"),
    ("SZYJA / KAPTURY", "gruba szyja, mocne kaptury, krępy kark"),
    ("KLATKA / BRZUCH", "klatka rzeźbiona, brzuch płaski, widoczne mięśnie"),
    ("RAMIONA", "bicepsy, tricepsy i przedramiona mocno zarysowane"),
    ("NOGI", "uda i łydki mocne, suche, bez zbędnego tłuszczu"),
    ("CHARAKTER", "ten sam mężczyzna — tylko szczuplejszy i bardziej umięśniony"),
    ("SKÓRA", "porowata, piegi, blizny treningowe, zero beautifying"),
]
yy = y + 22
for k, v in lines:
    d.text((x + 24, yy), k, font=font(F_BOLD, 16), fill=RED)
    d.text((x + 24, yy + 22), v, font=font(F_REG, 19), fill=INK)
    yy += 62
d.line([(x + 24, yy + 2), (x + w_ - 24, yy + 2)], fill=LINE, width=2)

# ---------------------------------------------------------------- footer
FY = y2 + ch + 30
d.line([(M, FY - 12), (W - M, FY - 12)], fill=LINE, width=2)

pal = [("SKÓRA", "#C08D6D"), ("CIEŃ", "#6E5546"), ("BRODA", "#3B3028"),
       ("AKCENT", "#D61A1C"), ("TAŚMY", "#B32024"), ("TŁO", "#0D0D0F")]
px = M
for name, hexv in pal:
    d.rectangle([px, FY, px + 40, FY + 40], fill=hexv, outline=(90, 90, 98), width=1)
    d.text((px, FY + 46), name, font=font(F_BOLD, 15), fill=INK)
    d.text((px, FY + 64), hexv, font=font(F_REG, 14), fill=MUTED)
    px += 112

sx = M + 112 * len(pal) + 26
specs = [
    ("SYLWETKA / BUILD", "szczupła, żylasta, mocno umięśniona — bokser, nie kulturysta"),
    ("PROPORCJE", "szerokie barki, gruba szyja, wąska talia, długie kończyny"),
    ("TATUAŻE / TATTOOS", "tarcza REKSIO FIGHT TEAM, portret w ramce, panel, TRUGOT, D-CARS 4x4"),
]
yy = FY + 2
for k, v in specs:
    if k:
        d.text((sx, yy), k, font=font(F_BOLD, 14), fill=RED)
    d.text((sx + 226, yy), v, font=font(F_REG, 18), fill=INK)
    yy += 30

rx = W - M
d.text((rx - d.textlength("UJĘCIA / SHOTS", font=font(F_BOLD, 15)), FY + 2),
       "UJĘCIA / SHOTS", font=font(F_BOLD, 15), fill=RED)
for i, ln in enumerate(["01–06 sylwetka  ·  07–12 tułów  ·  13–18 muskulatura",
                        "19–24 trening  ·  25–30 strój"]):
    d.text((rx - d.textlength(ln, font=font(F_REG, 18)), FY + 26 + i * 26), ln,
           font=font(F_REG, 18), fill=INK)

sheet.save(os.path.join(OUT, "REKSIO_plansza_sylwetki_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_plansza_sylwetki_4K.jpg"), quality=94, subsampling=0)
print("ok", sheet.size)
