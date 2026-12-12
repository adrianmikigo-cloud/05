#!/usr/bin/env python3
"""TEAM REKSIO — 10 plansz reklamowych w 10 stylach animacji, zawsze z logo (4K)."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src_ads2")
LOGO = os.path.join(HERE, "_src_logo", "logo_rgba.png")
FDIR = os.path.join(HERE, "_src_fonts")
F_BANG = os.path.join(FDIR, "Bangers-Regular.ttf")
F_ANT = os.path.join(FDIR, "Anton-Regular.ttf")
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

W, H = 3840, 2160
CREAM = (242, 234, 217)
INK = (17, 15, 14)
RED = (198, 24, 27)

# bg, ink, accent, muted
PAL = {
    "cream":  ((242, 234, 217), INK, RED, (140, 126, 106)),
    "teal":   ((16, 34, 38), (238, 236, 228), (214, 154, 66), (128, 156, 156)),
    "yellow": ((250, 226, 122), INK, RED, (120, 96, 30)),
    "beige":  ((226, 218, 205), (38, 34, 30), (176, 62, 44), (126, 118, 106)),
    "grey":   ((222, 214, 206), (30, 26, 24), RED, (120, 112, 104)),
    "white":  ((248, 246, 242), INK, RED, (130, 126, 120)),
    "parch":  ((240, 230, 208), (34, 28, 22), (160, 42, 36), (146, 128, 104)),
    "clay":   ((56, 40, 30), (244, 232, 214), (206, 96, 52), (176, 150, 126)),
    "char":   ((22, 20, 22), (240, 236, 230), RED, (150, 142, 136)),
}

ADS = [
    dict(sp=('240 G', '4 KOLORY', 'UNISEX'), f="st01_flat2d",    st="2D FLAT",     pl="RASHGUARD",            cat="SPORTOWO",
         copy="CIENKI, SPRĘŻYSTY, ZROBIONY DO POTU.", note="kompresja, panele RED LINE", v="cream", lay="R"),
    dict(sp=('400 G', '2 KOLORY', 'UNISEX'), f="st02_arcane",    st="2D ARCANE",   pl="HOODIE",               cat="NA CODZIEŃ",
         copy="CIĘŻKA BAWEŁNA NA CIĘŻKIE DNI.", note="kaptur dwuwarstwowy, 400 g/m²", v="teal", lay="L"),
    dict(sp=('240 G', 'OVERSIZE', '5 KOLORÓW'), f="st03_sitcom",    st="2D SITCOM",   pl="T-SHIRT",              cat="NA CODZIEŃ",
         copy="CODZIENNY UNIFORM. BEZ WYMÓWEK.", note="oversize, 240 g/m²", v="yellow", lay="R"),
    dict(sp=('4 KIESZENIE', '2 KOLORY', 'S–XXL'), f="st04_25d",       st="2.5D CUT-OUT", pl="CARGO JOGGERS",       cat="NA CODZIEŃ",
         copy="KIESZENIE NA WSZYSTKO POZA WYMÓWKAMI.", note="cztery kieszenie, ściągacz", v="beige", lay="L"),
    dict(sp=('WEŁNA + SKÓRA', '3 KOLORY', 'S–XXL'), f="st05_3d",        st="3D ANIMACJA", pl="KURTKA VARSITY",       cat="NA CODZIEŃ",
         copy="Z WYSTĄPIENIEM NA RINGU.", note="wełna + skórzane rękawy", v="grey", lay="R"),
    dict(sp=('LEKKIE', '2 KOLORY', 'S–XXL'), f="st06_anime",     st="ANIME",       pl="SPODNIE DO WALKI",     cat="SPORTOWO",
         copy="SZYTE NA DYSTANS, NIE NA POZĘ.", note="lekki poliester, rozcięcia", v="white", lay="L"),
    dict(sp=('DRAPANA', '3 KOLORY', 'UNISEX'), f="st07_comic",     st="KOMIKS INK",  pl="BLUZA TRENINGOWA",     cat="SPORTOWO",
         copy="ROZGRZEWKA, KTÓRA ZOSTAJE NA SOBIE.", note="rozpinana, drapana bawełna", v="cream", lay="R"),
    dict(sp=('AKRYL', 'ONE SIZE', '3 KOLORY'), f="st08_classic2d", st="2D KLASYKA",  pl="T-SHIRT + CZAPKA",     cat="NA CODZIEŃ",
         copy="ZIMA NIE PYTA O FORMĘ.", note="podwójny splot, mankiet", v="parch", lay="L"),
    dict(sp=('BEZ RĘKAWÓW', '2 KOLORY', 'S–XXL'), f="st09_clay",      st="CLAYMATION",  pl="TOP TRENINGOWY",       cat="SPORTOWO",
         copy="TWÓJ PIERWSZY I OSTATNI DOTYK RĘKAWICY.", note="sleeveless, tarcza na piersi", v="clay", lay="R"),
    dict(sp=('KOMPLET', '3 ELEMENTY', 'S–XXL'), f="st10_game",      st="GRA 3D",      pl="PEŁNY STRÓJ",          cat="SPORTOWO",
         copy="DZIESIĘĆ UJĘĆ. JEDEN SKŁAD.", note="top + spodenie + owijacze", v="char", lay="L"),
]


def spaced(d, xy, text, f, fill, tracking=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking
    return x


def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def autocrop_top(im, maxfrac=0.2):
    ga = np.asarray(im.convert("L"), dtype=float)
    h, w = ga.shape
    rm = ga.mean(axis=1)
    rs = ga.std(axis=1)
    # jasny jednolity pas u góry (miejsce na typografię z generacji)
    t = 0
    while t < h * maxfrac and rm[t] > 225 and rs[t] < 40:
        t += 1
    while t < h * 0.5 and rm[t] > 243 and rs[t] < 10:
        t += 1
    if t < 26:
        t = 0
    return im.crop((0, t, w, h))


def logo_plate(width):
    """kremowa tabliczka z logo"""
    logo = Image.open(LOGO).convert("RGBA")
    pad = int(width * 0.09)
    inner = width - 2 * pad
    r = inner / logo.width
    lg = logo.resize((inner, int(logo.height * r)), Image.LANCZOS)
    hgt = lg.height + 2 * pad
    plate = Image.new("RGBA", (width, hgt), CREAM + (255,))
    plate.paste(lg, (pad, pad), lg)
    d = ImageDraw.Draw(plate)
    d.rectangle([0, 0, width - 1, hgt - 1], outline=(30, 27, 24, 255), width=3)
    return plate


def build(i, a):
    src = os.path.join(SRC, a["f"] + ".png")
    if not os.path.exists(src):
        return None
    bgc, ink, acc, mut = PAL[a["v"]]
    hero = autocrop_top(Image.open(src).convert("RGB"))

    sheet = Image.new("RGB", (W, H), bgc)
    d = ImageDraw.Draw(sheet)

    # subtelna tekstura rastrowa
    tex = Image.new("L", (W, H), 0)
    td = ImageDraw.Draw(tex)
    for y in range(0, H, 30):
        off = 15 if (y // 30) % 2 else 0
        for x in range(0, W, 30):
            td.ellipse([x + off - 4, y - 4, x + off + 4, y + 4], fill=26)
    shade = Image.new("RGB", (W, H), tuple(max(0, c - 16) for c in bgc) if sum(bgc) > 400 else tuple(min(255, c + 18) for c in bgc))
    sheet = Image.composite(shade, sheet, tex)
    d = ImageDraw.Draw(sheet)

    left = a["lay"] == "L"
    MARGIN = 150
    ph = 1880
    max_w = 1340
    r = min(ph / hero.height, max_w / hero.width)
    hn = hero.resize((max(1, round(hero.width * r)), max(1, round(hero.height * r))), Image.LANCZOS)
    hx = MARGIN if left else W - MARGIN - hn.width
    hy = (H - hn.height) // 2
    tx = float(MARGIN + hn.width + 120) if left else float(MARGIN)
    text_w = (W - MARGIN) - tx if left else hx - 130 - tx

    # cień + ramka obrazu
    d.rectangle([hx + 36, hy + 36, hx + hn.width + 36, hy + hn.height + 36], fill=acc)
    sheet.paste(hn, (hx, hy))
    d.rectangle([hx - 9, hy - 9, hx + hn.width + 8, hy + hn.height + 8], outline=ink, width=9)

    # ── logo
    LW = 620
    plate = logo_plate(LW)
    pgx = int(tx)
    pgy = 210
    if a["lay"] == "L":
        pgx = W - MARGIN - LW
    shadow = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    sheet.paste(Image.new("RGB", plate.size, (0, 0, 0)), (pgx + 10, pgy + 10)) if False else None
    d.rectangle([pgx + 10, pgy + 10, pgx + LW + 10, pgy + plate.height + 10], fill=tuple(max(0, c - 40) for c in bgc))
    sheet.paste(plate, (pgx, pgy), plate)
    d = ImageDraw.Draw(sheet)

    ty = float(330 + plate.height + 40)

    # nazwa stylu
    d.text((tx, ty), "STYL %02d" % (i + 1), font=font(F_ANT, 34), fill=acc)
    d.text((tx + 150, ty), a["st"], font=font(F_ANT, 34), fill=ink)
    d.line([(tx, ty + 58), (tx + 300, ty + 58)], fill=acc, width=6)

    # kategoria
    f_cat = font(F_ANT, 38)
    cwid = d.textlength(a["cat"], font=f_cat)
    d.rectangle([tx, ty + 96, tx + cwid + 40, ty + 96 + 64], fill=acc)
    d.text((tx + 20, ty + 102), a["cat"], font=f_cat, fill=CREAM if sum(acc) < 420 else INK)

    # produkt
    yy = ty + 208
    fs = 210
    line = a["pl"]
    while d.textlength(line, font=font(F_BANG, fs)) > text_w - 40 and fs > 80:
        fs -= 6
    d.text((tx, yy), line, font=font(F_BANG, fs), fill=ink)
    yy += fs * 0.92 + 20
    d.line([(tx, yy), (tx + text_w - 90, yy)], fill=acc, width=7)
    yy += 58

    f_cp = font(F_ANT, 54)
    for ln in wrap(d, a["copy"], f_cp, text_w - 40)[:3]:
        d.text((tx, yy), ln, font=f_cp, fill=ink)
        yy += 66
    yy += 12
    d.text((tx, yy), a["note"], font=font(F_REG, 28), fill=mut)
    yy += 92

    # specyfikacja
    bw = (text_w - 48) / 3
    for k, sp in enumerate(a["sp"]):
        bx = tx + k * (bw + 24)
        d.rectangle([bx, yy, bx + bw, yy + 118], outline=ink, width=4)
        d.text((bx + 20, yy + 20), sp, font=font(F_ANT, 40), fill=ink)
        d.text((bx + 20, yy + 76), "SPEC", font=font(F_REG, 18), fill=mut)
    yy += 164

    # CTA
    cta = "ZAMÓW ONLINE"
    f_cta = font(F_ANT, 42)
    cwd = d.textlength(cta, font=f_cta) + 80
    d.rectangle([tx, yy, tx + cwd, yy + 92], fill=ink)
    d.text((tx + 40, yy + 22), cta, font=f_cta, fill=bgc)
    d.text((tx + cwd + 34, yy + 26), "reksio · kolekcja 2026", font=font(F_ANT, 34), fill=mut)

    # stopka
    d.line([(MARGIN, H - 118), (W - MARGIN, H - 118)], fill=mut, width=3)
    d.text((MARGIN, H - 92), "TEAM REKSIO  ·  REKLAMA ODZIEŻY  ·  PROPOZYCJA STYLU %02d/10" % (i + 1),
           font=font(F_ANT, 28), fill=ink)
    tail = "4K UHD  ·  3840 × 2160"
    d.text((W - MARGIN - d.textlength(tail, font=font(F_ANT, 28)), H - 92), tail, font=font(F_ANT, 28), fill=acc)

    out = os.path.join(HERE, "REKSIO_style_ad_%02d_%s_4K.jpg" % (i + 1, a["f"].split("_", 1)[1]))
    sheet.save(out, quality=94, subsampling=0)
    return out


if __name__ == "__main__":
    made = []
    for i, a in enumerate(ADS):
        r = build(i, a)
        print(i + 1, r or "BRAK ŹRÓDŁA")
        if r:
            made.append(r)
    print("gotowe:", len(made))
