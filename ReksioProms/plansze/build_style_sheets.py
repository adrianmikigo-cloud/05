#!/usr/bin/env python3
"""REKSIO — 4K "style test" sheets: 10 wersji animowanych (3840x2160 każda)."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src_style")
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

STYLES = [
    dict(f="s1_flat2d.png",  no="01", pl="2D FLAT",            en="FLAT CEL · SERIAL TV",
         note1="gruby czysty kontur, dwa tony cieniowania, płaskie plamy koloru",
         note2="nowoczesny serial animowany — czytelny w każdym kadrze"),
    dict(f="s2_arcane.png",  no="02", pl="2D ARCANE",          en="PAINTERLY 2D",
         note1="malarski pędzel, kanciaste graficzne cienie, mocny rim light",
         note2="paleta teal–amber, kinowa kompozycja jak w serialu premium"),
    dict(f="s3_sitcom.png",  no="03", pl="2D SITCOM",          en="PRIME-TIME CARTOON",
         note1="żółta skóra, wielkie białe oczy, nadzgryz, grube obrysy",
         note2="klasyk amerykańskiego serialu animowanego"),
    dict(f="s4_25d.png",     no="04", pl="2.5D CUT-OUT",       en="LAYERED DEPTH",
         note1="warstwy wycinane, miękkie cienie między planami, płaska głębia",
         note2="stonowana paleta, dokumentalno-reklamowy charakter"),
    dict(f="s5_3danim.png",  no="05", pl="3D ANIMACJA",        en="FEATURE FILM 3D",
         note1="gładka stylizowana skóra, miękkie światło, apelujące proporcje",
         note2="look dużego studyjnego filmu animowanego 3D"),
    dict(f="s6_anime.png",   no="06", pl="ANIME",              en="SHONEN CEL",
         note1="cel shading, ostra linia, aury i iskry w kadrze akcji",
         note2="japoński serial akcji, wysoka saturacja"),
    dict(f="s7_comic.png",   no="07", pl="KOMIKS",             en="INK &amp; HALFTONE",
         note1="tusz, crosshatching, rastry, twarde graficzne cienie",
         note2="amerykański komiks — dynamika i mocny kontrast"),
    dict(f="s8_disney.png",  no="08", pl="2D KLASYKA",         en="HAND-DRAWN FEATURE",
         note1="miękki ołówek, akwarelowe cienie, ciepłe światło",
         note2="złota era animacji rysowanej, bajkowa apelacja"),
    dict(f="s9_clay.png",    no="09", pl="CLAYMATION",         en="STOP-MOTION",
         note1="plastelina z odciskami palców, materiały, miniaturki dekoracji",
         note2="brytyjskie stop-motion, ciepłe praktyczne światło"),
    dict(f="s10_game.png",   no="10", pl="GRA 3D",             en="STYLIZED GAME HERO",
         note1="uproszczone chunky kształty, płaskie cieniowanie, mocny rim light",
         note2="render bohatera nowoczesnej gry — czytelny sylwetkowo"),
]


def palette(im, n=5):
    small = im.convert("RGB").resize((160, 160))
    q = small.quantize(colors=n, method=Image.MEDIANCUT)
    cols = q.convert("RGB").getcolors(160 * 160) or []
    cols.sort(reverse=True)
    return ["#%02X%02X%02X" % c[1] for c in cols[:n]]


def fit_panel(im, w, h):
    """panel wpasowany w całości, tło z własnego koloru obrazu (bez przycinania)"""
    r = min(w / im.width, h / im.height)
    n = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    bgc = palette(im, 6)[-1]
    base = tuple(int(bgc[i:i+2], 16) for i in (1, 3, 5))
    base = tuple(round(0.35 * c + 0.65 * b) for c, b in zip(base, BG))
    bg = Image.new("RGB", (w, h), base)
    bg.paste(n, ((w - n.width) // 2, (h - n.height) // 2))
    return bg


def spaced(d, xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking


def build(st, total=10):
    src = os.path.join(SRC, st["f"])
    if not os.path.exists(src):
        return None
    im = Image.open(src).convert("RGB")

    sheet = Image.new("RGB", (W, H), BG)
    grad = Image.new("L", (1, H))
    for y in range(H):
        grad.putpixel((0, y), int(6 + 26 * (1 - abs(y / H - 0.45) * 2) ** 2))
    sheet.paste(Image.new("RGB", (W, H), (24, 24, 28)), (0, 0), grad.resize((W, H)))
    d = ImageDraw.Draw(sheet)

    # header
    d.rectangle([70, 46, 86, 150], fill=RED)
    spaced(d, (110, 38), "REKSIO", font(F_BOLD, 92), INK, tracking=13)
    spaced(d, (118, 144), f"STYLE TEST  ·  WERSJA {st['no']}/{total:02d}  ·  {st['pl']}", font(F_BOLD, 26), RED, tracking=7)

    meta = f"{st['en'].replace('&amp;', '&')}  ·  4K UHD  ·  BAZA: TWARZ v6 (30 UJĘĆ)  ·  ANIMOWANA POSTAĆ"
    f_meta = font(F_REG, 24)
    d.text(((W - d.textlength(meta, font=f_meta)) / 2, 82), meta, font=f_meta, fill=MUTED)

    d.line([(70, 190), (W - 70, 190)], fill=LINE, width=2)
    d.line([(70, 190), (300, 190)], fill=RED, width=5)

    # panel — obraz w całości, ciasna ramka, wyśrodkowany w polu treści
    ax, ay, aw, ah = 120, 236, W - 240, H - 236 - 250
    r = min(aw / im.width, ah / im.height)
    n = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    px, py = ax + (aw - n.width) // 2, ay + (ah - n.height) // 2
    pw, ph = n.width, n.height
    sheet.paste(n, (px, py))
    d.rectangle([px - 3, py - 3, px + pw + 2, py + ph + 2], outline=(74, 74, 82), width=3)

    # footer
    FY = py + ph + 34
    d.line([(120, FY - 14), (W - 120, FY - 14)], fill=LINE, width=2)
    pal = palette(im, 5)
    x = 120
    for hexv in pal:
        d.rectangle([x, FY, x + 52, FY + 52], fill=hexv, outline=(90, 90, 98), width=1)
        d.text((x, FY + 58), hexv, font=font(F_REG, 14), fill=MUTED)
        x += 118

    tx = 120 + 5 * 118 + 30
    d.text((tx, FY + 2), "STYL / STYLE", font=font(F_BOLD, 15), fill=RED)
    d.text((tx, FY + 26), st["note1"], font=font(F_REG, 21), fill=INK)
    d.text((tx, FY + 56), st["note2"], font=font(F_REG, 21), fill=MUTED)

    d.text((W - 120 - d.textlength("SERIA 10 WERSJI", font=font(F_BOLD, 15)), FY - 2),
           "SERIA 10 WERSJI", font=font(F_BOLD, 15), fill=RED)
    ln = "01 flat · 02 arcane · 03 sitcom · 04 2.5D · 05 3D"
    ln2 = "06 anime · 07 komiks · 08 klasyka 2D · 09 claymation · 10 gra 3D"
    d.text((W - 120 - d.textlength(ln, font=font(F_REG, 18)), FY + 28), ln, font=font(F_REG, 18), fill=INK)
    d.text((W - 120 - d.textlength(ln2, font=font(F_REG, 18)), FY + 54), ln2, font=font(F_REG, 18), fill=MUTED)

    slug = st["f"].rsplit(".", 1)[0]
    jpg = os.path.join(OUT, f"REKSIO_style_{st['no']}_{slug}_4K.jpg")
    png = os.path.join(OUT, f"REKSIO_style_{st['no']}_{slug}_4K.png")
    sheet.save(jpg, quality=95, subsampling=0)
    return jpg


if __name__ == "__main__":
    made = []
    for st in STYLES:
        r = build(st)
        print(st["no"], r or "BRAK ŹRÓDŁA")
        if r:
            made.append(r)
    print("gotowe:", len(made))
