#!/usr/bin/env python3
"""TEAM REKSIO — kampania odzieżowa w stylu komiksu (07), 10 plansz 4K.

Typography: Bangers + Anton (SIL OFL 1.1), pliki w `_src_fonts/`.
"""
import os, math, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src_ad")
FDIR = os.path.join(HERE, "_src_fonts")
W, H = 3840, 2160

F_BANG = os.path.join(FDIR, "Bangers-Regular.ttf")
F_ANT = os.path.join(FDIR, "Anton-Regular.ttf")
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

CREAM = (239, 228, 207)
CREAM_D = (206, 191, 165)
INK = (18, 16, 14)
RED = (198, 24, 27)
RED_D = (140, 16, 18)

BOARDS = [
    dict(sp=('240 G', '4 KOLORY', 'UNISEX'), f="ad01_rashguard", t=["RASHGUARD"], cat="SPORTOWO", copy="CIENKI, SPRĘŻYSTY, ZROBIONY DO POTU.",
         note="Kompresyjna koszulka z panelami RED LINE", v="red", lay="R"),
    dict(sp=('LEKKIE', '2 KOLORY', 'S–XXL'), f="ad02_shorts", t=["SPODNIE", "DO WALKI"], cat="SPORTOWO", copy="SZYTE NA DYSTANS, NIE NA POZĘ.",
         note="Lekki poliester, rozcięcia bocznego, szeroki pas", v="cream", lay="L"),
    dict(sp=('4,5 M', 'BAWEŁNA', '2 SZT.'), f="ad03_wraps", t=["OWIJACZE"], cat="SPORTOWO", copy="TWÓJ PIERWSZY I OSTATNI DOTYK RĘKAWICY.",
         note="4,5 m bawełny, rzep, para", v="dark", lay="R"),
    dict(sp=('DRAPANA', '3 KOLORY', 'UNISEX'), f="ad04_ziphoodie", t=["BLUZA", "TRENINGOWA"], cat="SPORTOWO", copy="ROZGRZEWKA, KTÓRA ZOSTAJE NA SOBIE.",
         note="Rozpinana, drapana bawełna, kaptur z podszewką", v="cream", lay="L"),
    dict(sp=('240 G', 'OVERSIZE', '4 KOLORY'), f="ad05_tee", t=["T-SHIRT"], cat="NA CODZIEŃ", copy="CODZIENNY UNIFORM. BEZ WYMÓWEK.",
         note="Oversize, 240 g/m², tarcza na piersi", v="cream", lay="R"),
    dict(sp=('400 G', '2 KOLORY', 'UNISEX'), f="ad06_hoodie", t=["HOODIE"], cat="NA CODZIEŃ", copy="CIĘŻKA BAWEŁNA NA CIĘŻKIE DNI.",
         note="Kaptur dwuwarstwowy, kangurza kieszeń", v="dark", lay="L"),
    dict(sp=('VARSITY', 'WEŁNA + SKÓRA', 'S–XXL'), f="ad07_jacket", t=["KURTKA", "VARSITY"], cat="NA CODZIEŃ", copy="Z WYSTĄPIENIEM NA RINGU.",
         note="Skórzane rękawy, wełniany korpus, patch", v="red", lay="R"),
    dict(sp=('AKRYL', '3 KOLORY', 'ONE SIZE'), f="ad08_beanie", t=["CZAPKA"], cat="NA CODZIEŃ", copy="ZIMA NIE PYTA O FORMĘ.",
         note="Podwójny splot, zawinięty mankiet", v="cream", lay="L"),
    dict(sp=('4 KIESZENIE', '2 KOLORY', 'S–XXL'), f="ad09_cargo", t=["CARGO", "JOGGERS"], cat="NA CODZIEŃ", copy="KIESZENIE NA WSZYSTKO POZA WYMÓWKAMI.",
         note="Cztery kieszenie, ściągacz w kostce", v="dark", lay="R"),
    dict(sp=('4 PRODUKTY', 'JEDEN SKŁAD', '2026'), f="ad10_lineup", t=["KOLEKCJA"], cat="NA CODZIEŃ + SPORTOWO", copy="DZIESIĘĆ UJĘĆ. JEDEN SKŁAD.",
         note="T-shirt · hoodie · varsity · czapka", v="cream", lay="F"),
]


def autocrop(im, tol=7, maxfrac=0.16):
    """utnij jednolite pasy (pusty margines z generacji)"""
    g = im.convert("L")
    w, h = g.size
    px = g.load()
    def row_flat(y):
        vals = [px[x, y] for x in range(18, w - 18, 7)]
        return max(vals) - min(vals) < tol
    def col_flat(x):
        vals = [px[x, y] for y in range(18, h - 18, 7)]
        return max(vals) - min(vals) < tol
    import numpy as np
    garr = np.asarray(g, dtype=float)
    rowmean = garr.mean(axis=1)
    rowstd = garr.std(axis=1)
    # znajdź jasny pas pod ramką i utnij go
    limit = int(h * 0.25)
    y0 = 0
    while y0 < limit and rowmean[y0] <= 185: y0 += 1
    t = y0
    while t < h * maxfrac and rowmean[t] > 185: t += 1
    if t - y0 < 40: t = 0
    b = h - 1
    while b > h * (1 - maxfrac) and row_flat(b): b -= 1
    l = 0
    while l < w * maxfrac and col_flat(l): l += 1
    r = w - 1
    while r > w * (1 - maxfrac) and col_flat(r): r -= 1
    return im.crop((l, t, r + 1, b + 1))


def halftone(w, h, col, alpha=26, step=26, r=5):
    t = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    for y in range(0, h + step, step):
        off = (step // 2) if (y // step) % 2 else 0
        for x in range(0, w + step, step):
            d.ellipse([x + off - r, y - r, x + off + r, y + r], fill=col + (alpha,))
    return t


def shield(size, ink=INK, edge=RED, glyph=RED, glyph_w=None):
    """tarcza TEAM REKSIO w 4x, zwraca RGBA"""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    m = S * 0.04
    w = S - 2 * m
    pts = [(m, m), (m + w, m), (m + w, m + 0.40 * w), (m + 0.95 * w, m + 0.57 * w),
           (m + 0.82 * w, m + 0.73 * w), (m + 0.66 * w, m + 0.87 * w), (m + 0.5 * w, m + w),
           (m + 0.34 * w, m + 0.87 * w), (m + 0.18 * w, m + 0.73 * w), (m + 0.05 * w, m + 0.57 * w),
           (m, m + 0.40 * w)]
    d.polygon(pts, fill=ink, outline=edge)
    d.line(pts + [pts[0]], fill=edge, width=int(S * 0.045), joint="curve")
    f = font(F_BANG, int(S * 0.40))
    tb = d.textbbox((0, 0), "TR", font=f)
    d.text(((S - (tb[2] - tb[0])) / 2 - tb[0], S * 0.17), "TR", font=f, fill=glyph)
    return im.resize((size, size), Image.LANCZOS)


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


def build(i, b):
    src = os.path.join(SRC, b["f"] + ".png")
    if not os.path.exists(src):
        return None
    hero = Image.open(src).convert("RGB")
    v = b["v"]

    if v == "cream":
        bgc, tcol, sc, acc = CREAM, INK, (86, 72, 54), RED
    elif v == "red":
        bgc, tcol, sc, acc = RED, CREAM, (255, 226, 196), INK
    else:
        bgc, tcol, sc, acc = (20, 18, 16), CREAM, (176, 166, 150), RED

    sheet = Image.new("RGB", (W, H), bgc)
    sheet.paste(halftone(W, H, acc, alpha=24 if v != "cream" else 30), (0, 0), halftone(W, H, acc, alpha=24 if v != "cream" else 30))
    d = ImageDraw.Draw(sheet)

    left = b["lay"] == "L"
    MARGIN = 150

    # ── obraz w całości (po autokadrowaniu pustych pasów)
    hero = autocrop(hero)
    if b["lay"] == "F":
        ph = 1480
        text_w = 1560
    else:
        ph = 1880
        text_w = 1560
    max_w = 1560 if b["lay"] == "F" else 1340
    r = min(ph / hero.height, max_w / hero.width)
    hn = hero.resize((max(1, round(hero.width * r)), max(1, round(hero.height * r))), Image.LANCZOS)
    if b["lay"] == "F":
        hx = W - MARGIN - hn.width
        tx = float(MARGIN)
    elif left:
        hx = MARGIN
        tx = float(MARGIN + hn.width + 120)
    else:
        hx = W - MARGIN - hn.width
        tx = float(MARGIN)
    text_w = min(text_w, (hx - 120) - tx if left else (W - MARGIN) - tx)
    if not left:
        text_w = hx - 130 - tx
    text_w = max(text_w, 700)
    # pasek podpisu w artworku (pusty prostokąt) -> lockup logo
    ga = __import__("numpy").asarray(hn.convert("L"), dtype=float)
    rm, rs = ga.mean(axis=1), ga.std(axis=1)
    lim = int(hn.height * 0.3)
    y0 = 0
    while y0 < lim and not (rm[y0] > 190 and 8 < rs[y0] < 34):
        y0 += 1
    hb = y0
    while hb < lim and rm[hb] > 190 and 8 <= rs[hb] < 34:
        hb += 1
    if hb - y0 > 55:
        band = hb - y0
        ls = int(min(104, band * 0.58))
        cy = y0 + (band - ls) // 2
        lg2 = shield(ls, ink=INK, edge=RED, glyph=RED)
        f_l = font(F_ANT, int(ls * 0.36))
        f_s = font(F_REG, int(ls * 0.15))
        t1, t2 = "TEAM REKSIO", "OFFICIAL APPAREL"
        tw1 = d.textlength(t1, font=f_l) if False else ImageDraw.Draw(hn).textlength(t1, font=f_l)
        total = ls + 24 + tw1
        x0 = int(hn.width / 2 - total / 2)
        hn.paste(lg2, (x0, cy), lg2)
        dh = ImageDraw.Draw(hn)
        dh.text((x0 + ls + 24, cy + ls * 0.10), t1, font=f_l, fill=INK)
        dh.text((x0 + ls + 26, cy + ls * 0.60), t2, font=f_s, fill=(96, 84, 66))

    hy = (H - hn.height) // 2

    d.rectangle([hx + 34, hy + 34, min(hx + hn.width + 34, W - 20), min(hy + hn.height + 34, H - 20)], fill=acc)
    sheet.paste(hn, (hx, hy))
    d.rectangle([hx - 9, hy - 9, hx + hn.width + 8, hy + hn.height + 8], outline=INK if v != "dark" else CREAM, width=9)

    # ── kolumna tekstowa
    tw_ = text_w
    ty = 300.0

    f_small = font(F_ANT, 34)
    d.text((tx, ty), "TEAM", font=f_small, fill=sc)
    spaced(d, (tx + 110, ty), "REKSIO", font(F_ANT, 34), sc, tracking=9)
    d.line([(tx, ty + 62), (tx + 300, ty + 62)], fill=acc, width=6)

    # kategoria
    f_cat = font(F_ANT, 40)
    cw = d.textlength(b["cat"], font=f_cat)
    d.rectangle([tx, ty + 100, tx + cw + 44, ty + 100 + 68], fill=acc)
    d.text((tx + 22, ty + 108), b["cat"], font=f_cat, fill=INK if sum(acc) > 420 else CREAM)

    # nagłówek
    yy = float(ty + 220)
    fs = 230 if b["lay"] != "F" else 200
    for line in b["t"]:
        while d.textlength(line, font=font(F_BANG, fs)) > tw_ - 40 and fs > 90:
            fs -= 6
        d.text((tx, yy), line, font=font(F_BANG, fs), fill=tcol)
        yy += fs * 0.92
    d.line([(tx, yy + 18), (tx + tw_ - 80, yy + 18)], fill=acc, width=8)
    yy += 70

    # copy
    f_cp = font(F_ANT, 62)
    for ln in wrap(d, b["copy"], f_cp, tw_ - 60)[:3]:
        d.text((tx, yy), ln, font=f_cp, fill=tcol)
        yy += 74
    yy += 16
    f_no = font(F_REG, 30)
    d.text((tx, yy), b["note"], font=f_no, fill=sc)
    yy += 92

    # specyfikacja
    bw = (tw_ - 40) / 3
    for k, sp in enumerate(b["sp"]):
        bx = tx + k * (bw + 20)
        d.rectangle([bx, yy, bx + bw, yy + 132], outline=acc, width=4)
        d.text((bx + 24, yy + 22), sp, font=font(F_ANT, 46), fill=tcol)
        d.text((bx + 24, yy + 86), "SPEC", font=font(F_REG, 20), fill=sc)
    yy += 176

    # CTA
    cta = "ZAMÓW ONLINE  ·  TEAM REKSIO"
    f_cta = font(F_ANT, 44)
    cwid = d.textlength(cta, font=f_cta) + 88
    d.rectangle([tx, yy, tx + cwid, yy + 96], fill=tcol)
    d.text((tx + 44, yy + 22), cta, font=f_cta, fill=bgc)
    yy += 140

    # logo + stopka
    sh = 150
    lg = shield(sh, ink=INK if v != "dark" else CREAM, edge=acc, glyph=acc)
    sheet.paste(lg, (int(tx), int(yy)), lg)
    d.text((tx + sh + 38, yy + 22), "TEAM REKSIO FIGHT TEAM", font=font(F_ANT, 40), fill=tcol)
    d.text((tx + sh + 38, yy + 80), "KOLEKCJA 2026  ·  PLANSZA %02d/10  ·  4K UHD" % (i + 1),
           font=font(F_REG, 27), fill=sc)

    # ghost wordmark (tło)
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    gf = font(F_BANG, 330)
    gtxt = "REKSIO"
    gw = gd.textlength(gtxt, font=gf)
    gx = tx + (text_w - gw) / 2
    gd.text((gx, H - 560), gtxt, font=gf, fill=(0, 0, 0, 0),
            stroke_width=5, stroke_fill=tcol + (52,) if isinstance(tcol, tuple) else tcol)
    sheet.paste(gl, (0, 0), gl)
    d = ImageDraw.Draw(sheet)

    # ── stopka paska
    fy = H - 110
    d.line([(230, fy - 34), (W - 230, fy - 34)], fill=sc, width=3)
    d.text((230, fy), "TEAM REKSIO FIGHT TEAM", font=font(F_ANT, 30), fill=tcol)
    tag = "REKLAMA ODZIEŻY  ·  STYL: KOMIKS INK  ·  07"
    d.text((W - 230 - d.textlength(tag, font=font(F_ANT, 30)), fy), tag, font=font(F_ANT, 30), fill=acc)

    out = os.path.join(HERE, "REKSIO_ad_%02d_%s_4K.jpg" % (i + 1, b["f"].split("_", 1)[1]))
    sheet.save(out, quality=94, subsampling=0)
    return out


def fix_tee():
    """ad05: emblemat -> tarcza TEAM REKSIO (miękka maska, kolor z koszulki)"""
    import numpy as np
    p = os.path.join(SRC, "ad05_tee.png")
    im = Image.open(p).convert("RGB")
    a = np.asarray(im.convert("RGB")).astype(int)
    sample = a[600:800, 600:700].reshape(-1, 3)
    base = tuple(int(v) for v in np.median(sample, axis=0))

    # miękkie przemalowanie starej łaty
    x0, y0, x1, y1 = 170, 490, 600, 870
    patch = Image.new("RGB", (x1 - x0, y1 - y0), base)
    mask = Image.new("L", patch.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, patch.size[0] - 1, patch.size[1] - 1], radius=90, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(38))
    im.paste(patch, (x0, y0), mask)

    sh = 300
    t = shield(sh, ink=base, edge=RED, glyph=RED)
    im.paste(t, (235, 552), t)
    im.save(p)
    return p


if __name__ == "__main__":
    if "--fix-tee" in sys.argv:
        print("tee:", fix_tee())
    made = []
    for i, b in enumerate(BOARDS):
        r = build(i, b)
        print(i + 1, r or "BRAK ŹRÓDŁA")
        if r:
            made.append(r)
    print("gotowe:", len(made))
