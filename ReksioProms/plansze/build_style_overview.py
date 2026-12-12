#!/usr/bin/env python3
"""REKSIO — 4K przegląd serii stylisticznej (10 wersji animowanych)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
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

from build_style_sheets import STYLES

sheet = Image.new("RGB", (W, H), BG)
grad = Image.new("L", (1, H))
for y in range(H):
    grad.putpixel((0, y), int(6 + 26 * (1 - abs(y / H - 0.45) * 2) ** 2))
sheet.paste(Image.new("RGB", (W, H), (24, 24, 28)), (0, 0), grad.resize((W, H)))
d = ImageDraw.Draw(sheet)


def spaced(xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking


d.rectangle([70, 46, 86, 150], fill=RED)
spaced((110, 38), "REKSIO", font(F_BOLD, 92), INK, tracking=13)
spaced((118, 144), "STYLE SHEET  ·  10 WERSJI ANIMOWANYCH  ·  SERIA STYLISTYCZNA", font(F_BOLD, 26), RED, tracking=7)
meta = "10 STYLÓW  ·  PO 6 UJĘĆ  ·  4K UHD  ·  BAZA: TWARZ v6  ·  TA SAMA POSTAĆ, RÓŻNE TECHNIKI"
f_meta = font(F_REG, 24)
d.text(((W - d.textlength(meta, font=f_meta)) / 2, 84), meta, font=f_meta, fill=MUTED)
d.line([(70, 190), (W - 70, 190)], fill=LINE, width=2)
d.line([(70, 190), (330, 190)], fill=RED, width=5)

M, GAP = 72, 24
cols, rows = 5, 2
cw = (W - 2 * M - (cols - 1) * GAP) // cols
ch = 700
ty = 240
lab = 70

for i in range(10):
    st = STYLES[i]
    x = M + (i % cols) * (cw + GAP)
    y = ty + (i // cols) * (ch + lab + GAP)
    src = os.path.join(HERE, "_src_style", st["f"])
    if os.path.exists(src):
        im = Image.open(src).convert("RGB")
        r = min(cw / im.width, ch / im.height)
        n = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        bg = Image.new("RGB", (cw, ch), (18, 18, 20))
        bg.paste(n, ((cw - n.width) // 2, (ch - n.height) // 2))
        sheet.paste(bg, (x, y))
        d.rectangle([x - 2, y - 2, x + cw + 1, y + ch + 1], outline=(74, 74, 82), width=2)
        d.text((x, y + ch + 12), st["no"], font=font(F_BOLD, 26), fill=RED)
        d.text((x + 62, y + ch + 14), st["pl"], font=font(F_BOLD, 26), fill=INK)
        d.text((x + 62, y + ch + 48), st["en"].replace("&amp;", "&").lower(), font=font(F_REG, 18), fill=MUTED)
    else:
        d.rectangle([x, y, x + cw, y + ch], fill=(16, 16, 18), outline=(58, 58, 64), width=2)
        t = "W PRZYGOTOWANIU"
        d.text((x + (cw - d.textlength(t, font=font(F_BOLD, 24))) / 2, y + ch / 2 - 18),
               t, font=font(F_BOLD, 24), fill=MUTED)
        d.text((x, y + ch + 12), st["no"], font=font(F_BOLD, 26), fill=RED)
        d.text((x + 62, y + ch + 14), st["pl"], font=font(F_BOLD, 26), fill=INK)
        d.text((x + 62, y + ch + 48), "stylizowany bohater gry 3D", font=font(F_REG, 18), fill=MUTED)

FY = ty + 2 * (ch + lab + GAP) + 6
d.line([(M, FY), (W - M, FY)], fill=LINE, width=2)
lines = [
    ("SERIA / SERIES", "10 wersji animowanych tej samej postaci — od płaskiego 2D po render gry 3D"),
    ("ZASADA", "identyczna twarz, broda, uszy i proporcje — zmienia się tylko technika i paleta"),
    ("UŻYCIE", "wybór kierunku dla animacji, serialu, gry lub kampanii; każda plansza to gotowy style test"),
]
yy = FY + 22
for k, v in lines:
    d.text((M, yy), k, font=font(F_BOLD, 16), fill=RED)
    d.text((M + 240, yy), v, font=font(F_REG, 21), fill=INK)
    yy += 40

d.text((W - M - d.textlength("STYLE 01–10", font=font(F_BOLD, 16)), FY + 22),
       "STYLE 01–10", font=font(F_BOLD, 16), fill=RED)
for i, ln in enumerate(["01 flat · 02 arcane · 03 sitcom · 04 2.5D · 05 3D",
                        "06 anime · 07 komiks · 08 klasyka 2D · 09 claymation · 10 gra 3D"]):
    d.text((W - M - d.textlength(ln, font=font(F_REG, 19)), FY + 52 + i * 28),
           ln, font=font(F_REG, 19), fill=MUTED)

sheet.save(os.path.join(OUT, "REKSIO_style_board_4K.png"), optimize=True)
sheet.save(os.path.join(OUT, "REKSIO_style_board_4K.jpg"), quality=95, subsampling=0)
print("ok", sheet.size)
