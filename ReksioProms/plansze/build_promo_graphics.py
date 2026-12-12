#!/usr/bin/env python3
"""TEAM REKSIO — grafiki promocyjne 4K: różne przejścia między zdjęciami."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops, ImageEnhance

from build_wallpapers import (W, H, INK, RED, CREAM, LIGHT, FOTO, HERE, F_ANT, F_BANG, font,
                              cover, grade, grain, put_logo, spaced_text, fit_font,
                              smoke_layer, dust, ellipse_mask, bottom_mask)
from build_energy_wallpapers import bloom, radial, screen_rgba

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")
MUT = (172, 164, 150)
CW, CH = W, H


# ─────────── przejścia ───────────

def _mask_poly(pts):
    m = Image.new("L", (CW, CH), 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


def trans_diagonal(a, b, x0=0.48, slant=0.32, feather=3):
    """skos: zdjęcie A po lewej, B po prawej"""
    imA, imB = a, b
    x = CW * x0
    s = CW * slant
    m = _mask_poly([(0, 0), (x, 0), (x - s, CH), (0, CH)]).filter(ImageFilter.GaussianBlur(feather))
    out = imB.copy()
    out.paste(imA, (0, 0), m)
    return out, [(x, 0), (x - s, CH)]


def trans_vertical(a, b, seam=0.52, feather=2):
    x = CW * seam
    m = Image.new("L", (CW, CH), 0)
    ImageDraw.Draw(m).rectangle([0, 0, x, CH], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(feather))
    out = b.copy()
    out.paste(a, (0, 0), m)
    return out, [(x, 0), (x, CH)]


def trans_gradient(a, b, start=0.30, end=0.78):
    g = Image.new("L", (CW, CH), 0)
    d = ImageDraw.Draw(g)
    span = CW * (end - start)
    x0 = CW * start
    for i in range(int(span)):
        d.line([(x0 + i, 0), (x0 + i, CH)], fill=int(255 * (1 - i / span)))
    out = b.copy()
    out.paste(a, (0, 0), g)
    return out, None


def trans_circle(bg, fg_photo, centre=(0.62, 0.46), r=0.34, feather=18, anchor=0.14):
    """okrągłe okno z osobnym kadrem (głowa + tors), nie powiększenie skóry"""
    cx, cy = CW * centre[0], CH * centre[1]
    rr = min(CW, CH) * r
    d2 = 2 * rr
    fg = grade(cover(fg_photo, d2, d2, anchor), 1.18, 2)
    m = Image.new("L", (CW, CH), 0)
    d = ImageDraw.Draw(m)
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(feather))
    out = bg.copy()
    out.paste(fg, (int(cx - rr), int(cy - rr)), m.crop((int(cx - rr), int(cy - rr), int(cx + rr), int(cy + rr))))
    return out, (cx, cy, rr)


def trans_torn(a, b, seed=3, x0=0.46, amp=0.09):
    rnd = random.Random(seed)
    x = CW * x0
    pts = [(0, 0)]
    y = 0
    while y < CH:
        y += rnd.randint(18, 55)
        pts.append((x + rnd.uniform(-1, 1) * CW * amp, min(y, CH)))
    pts += [(0, CH)]
    m = _mask_poly(pts).filter(ImageFilter.GaussianBlur(1.6))
    out = b.copy()
    out.paste(a, (0, 0), m)
    return out, pts


def trans_panels(photos, shifts=(0, 0.16, -0.12)):
    """3 pasy z przesunięciem — 'slide' między zdjęciami"""
    out = Image.new("RGB", (CW, CH), INK)
    n = len(photos)
    pw = CW // n
    for i, ph in enumerate(photos[:3]):
        im = ph
        dx = int(CW * shifts[i % len(shifts)])
        crop = cover(im, pw + abs(dx) + 40, CH, 0.32)
        out.paste(crop.crop((abs(dx) // 2, 0, abs(dx) // 2 + pw, CH)), (i * pw, 0))
    return out, None


def trans_double(a, b, mask_r=0.55):
    """druga ekspozycja przesunięta w bok — twarze się nie nakładają"""
    bb = b.resize((int(CW * 1.12), int(CH * 1.12)), Image.LANCZOS).crop(
        (int(CW * 0.10), int(CH * 0.05), int(CW * 0.10) + CW, int(CH * 0.05) + CH))
    m = ellipse_mask((CW, CH), (CW * 0.68, CH * 0.50), (CW * 0.34, CH * 0.50), 0.95)
    scr = ImageChops.screen(a, bb)
    out = a.copy()
    out.paste(scr, (0, 0), m.point(lambda v: int(v * 0.55)))
    return out, None


def trans_halftone(a, b, cell=18, start=0.34):
    """przejście rastrem: A rozpada się w kropki i przechodzi w B"""
    g = Image.new("L", (CW // 2, CH // 2), 0)
    d = ImageDraw.Draw(g)
    x0 = int(CW // 2 * start)
    for y in range(0, CH // 2, cell):
        for x in range(x0, CW // 2, cell):
            t = min(1.0, (x - x0) / (CW // 2 * 0.42))
            r = (cell * 0.7) * (1 - t)
            if r > 0.5:
                d.ellipse([x + (cell - r) / 2, y + (cell - r) / 2, x + (cell + r) / 2, y + (cell + r) / 2], fill=255)
    m = g.resize((CW, CH), Image.LANCZOS)
    grad = Image.new("L", (CW, CH), 255)
    gd = ImageDraw.Draw(grad)
    for x in range(int(CW * start), CW):
        t = min(1.0, (x - CW * start) / (CW * 0.42))
        gd.line([(x, 0), (x, CH)], fill=int(255 * (1 - t)))
    out = b.copy()
    out.paste(a, (0, 0), ImageChops.multiply(m, grad))
    return out, None


def trans_triangle(photos):
    out = photos[1].copy()
    m1 = _mask_poly([(0, 0), (CW, 0), (0, CH)])
    out.paste(photos[0], (0, 0), m1.filter(ImageFilter.GaussianBlur(2)))
    m2 = _mask_poly([(CW, 0), (CW, CH), (CW * 0.22, CH)])
    out.paste(photos[2], (0, 0), m2.filter(ImageFilter.GaussianBlur(2)))
    return out, None


def trans_wipe(a, b, start=0.34):
    """przesuwana wstęga z rozmyciem ruchu"""
    band = 260
    x = CW * start
    out = b.copy()
    m = Image.new("L", (CW, CH), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, 0, x, CH], fill=255)
    for i in range(band):
        v = int(255 * (1 - i / band) ** 1.6)
        d.rectangle([x + i, 0, x + i + 1, CH], fill=v)
    out.paste(a, (0, 0), m)
    # smugi ruchu w pasie
    streak = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(streak)
    for i in range(28):
        y = random.Random(i * 7).uniform(0, CH)
        sd.line([(x - 40, y), (x + band * 0.9, y + random.Random(i).uniform(-30, 30))],
                fill=(255, 255, 255, random.Random(i * 3).randint(12, 46)), width=random.Random(i * 5).randint(1, 4))
    streak = streak.filter(ImageFilter.GaussianBlur(6))
    out = Image.alpha_composite(out.convert("RGBA"), streak).convert("RGB")
    return out, x


# ─────────── grafika ───────────

def face_zoom(photo, zoom=1.45, cy=0.34):
    """zbliżenie na twarz pod okrąg"""
    w, h = photo.size
    cw = int(w / zoom)
    ch = int(h / zoom)
    x = (w - cw) // 2
    y = int(max(0, h * cy - ch * 0.45))
    return photo.crop((x, y, x + cw, y + ch))


def promo(photo_a, photo_b, kind, title, sub, cta, tag, seed=1, tone="dark",
          logo=LIGHT, extra=None):
    A = grade(cover(photo_a, CW, CH, 0.30), 1.16, 2)
    B = grade(cover(photo_b, CW, CH, 0.34), 1.16, 2)

    if kind == "diagonal":
        img, edge = trans_diagonal(A, B)
    elif kind == "vertical":
        img, edge = trans_vertical(A, B)
    elif kind == "gradient":
        img, edge = trans_gradient(A, B)
    elif kind == "circle":
        bg = grade(cover(photo_b, CW, CH, 0.36), 1.05, 0)
        bg = Image.blend(bg, Image.new("RGB", (CW, CH), INK), 0.42)
        img, edge = trans_circle(bg, photo_a, centre=(0.60, 0.42), r=0.30, anchor=0.10)
    elif kind == "torn":
        img, edge = trans_torn(A, B)
    elif kind == "panels":
        img, edge = trans_panels([A, B, grade(cover(extra, CW, CH, 0.30), 1.16, 2) if extra else A])
    elif kind == "double":
        img, edge = trans_double(A, B)
    elif kind == "halftone":
        img, edge = trans_halftone(A, B)
    elif kind == "triangle":
        img, edge = trans_triangle([A, B, grade(cover(extra or photo_a, CW, CH, 0.26), 1.18, 2)])
    else:  # wipe
        img, edge = trans_wipe(A, B)

    base = img.convert("RGBA")
    base.alpha_composite(smoke_layer((CW, CH), seed, (170, 176, 190), 80))
    base.alpha_composite(dust((CW, CH), seed + 4, 300, (255, 240, 220)))
    base = base.convert("RGB")

    # linia przejścia
    d = ImageDraw.Draw(base)
    if edge:
        if kind in ("diagonal",):
            d.line(edge, fill=RED, width=10)
        elif kind == "vertical":
            x = int(CW * 0.52)
            d.rectangle([x - 6, 0, x + 6, CH], fill=RED)
        elif kind == "circle":
            cx, cy, rr = edge
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=RED, width=9)
        elif kind == "torn" and isinstance(edge, list):
            d.line(edge, fill=RED, width=7)
        elif kind == "wipe":
            x = int(edge)
            d.rectangle([x - 5, 0, x + 5, CH], fill=RED)

    # przyciemnienie pod tekst (lewa strona)
    veil = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veil)
    for i in range(int(CW * 0.60)):
        al = int(205 * (1 - i / (CW * 0.60)) ** 1.5)
        vd.line([(i, 0), (i, CH)], fill=(7, 7, 8, al))
    base = Image.alpha_composite(base.convert("RGBA"), veil).convert("RGB")

    d = ImageDraw.Draw(base)
    m = 150
    put_logo(base, 190, (m, 90), logo)
    d = ImageDraw.Draw(base)
    d.text((m + 214, 108), "REKSIO", font=font(F_BANG, 58), fill=CREAM)
    d.text((m + 218, 176), tag.upper(), font=font(F_ANT, 22), fill=RED)

    # nagłówek
    y = 380
    for ln in title.split("\n"):
        f2 = fit_font(d, ln, F_BANG, 250, 4, int(CW * 0.52))
        d.text((m - 4, y), ln, font=f2, fill=CREAM)
        y += f2.size * 0.94
    d.rectangle([m, y + 14, m + 300, y + 24], fill=RED)
    y += 70
    for ln in sub.split("\n"):
        d.text((m, y), ln, font=font(F_ANT, 42), fill=CREAM)
        y += 54

    # CTA
    cta_y = CH - 190
    f_cta = font(F_ANT, 40)
    cwd = d.textlength(cta, font=f_cta) + 76
    d.rectangle([m, cta_y, m + cwd, cta_y + 88], fill=RED)
    d.text((m + 38, cta_y + 22), cta, font=f_cta, fill=CREAM)
    d.text((m + cwd + 30, cta_y + 28), "reksio-fightteam.pl", font=font(F_ANT, 30), fill=MUT)

    d.line([(m, CH - 60), (CW - m, CH - 60)], fill=(70, 64, 58), width=2)
    d.text((CW - m - d.textlength("GRAFIKA PROMOCYJNA · 4K · 3840 × 2160", font=font(F_ANT, 22)), CH - 46),
           "GRAFIKA PROMOCYJNA · 4K · 3840 × 2160", font=font(F_ANT, 22), fill=MUT)

    base = bloom(base, 120, 0.25, 190)
    base = ImageEnhance.Color(base).enhance(1.06)
    return grain(base, 5, seed)


BOARDS = [
    dict(k="diagonal", a=2, b=5, t="NOWA\nKOLEKCJA", s="BLUZY I STRÓJ NA RING\nSEZON 2026", cta="SKLEP ONLINE",
         tag="kolekcja 2026", seed=901),
    dict(k="vertical", a=3, b=1, t="WALCZ\nO SWOJE", s="TRENING · RING · ULICА".replace("А", "A"), cta="ZAMÓW TERAZ",
         tag="sport walki", seed=912),
    dict(k="gradient", a=5, b=4, t="SIŁA JEST\nW GŁOWIE", s="SPOKÓJ PRZED RUNDĄ", cta="POZNAJ KOLEKCJĘ",
         tag="charakter", seed=923),
    dict(k="circle", a=2, b=4, t="FOKUS", s="OCZY ZAMKNIĘTE\nCEL JASNY", cta="ZOBACZ WIĘCEJ",
         tag="fokus", seed=934),
    dict(k="torn", a=1, b=3, t="NIE MA\nWYMÓWEK", s="SERIA · POWTÓRZENIA · EFEKT", cta="DOŁĄCZ DO TEAMU",
         tag="dyscyplina", seed=945),
    dict(k="panels", a=1, b=2, extra=5, t="TRZY\nKADRY", s="JEDEN CZŁOWIEK\nJEDNA MARKA", cta="ZAMÓW",
         tag="team reksio", seed=956),
    dict(k="double", a=5, b=2, t="RING\nTYLKO TY", s="ŚWIATŁO · DYM · PUBLICZNOŚĆ", cta="ZOBACZ KOLEKCJĘ",
         tag="ring", seed=967),
    dict(k="halftone", a=2, b=1, t="SPORT\nWALKI", s="PRAWDZIWY POT\nPRAWDZIWE ZDJĘCIA", cta="SKLEP ONLINE",
         tag="bez retuszu", seed=978),
    dict(k="triangle", a=3, b=2, extra=4, t="OD PROJEKTU\nDO RINGU", s="TRZY UJĘCIA\nJEDNA HISTORIA", cta="POZNAJ MARKĘ",
         tag="marka", seed=989),
    dict(k="wipe", a=4, b=5, t="REKSIO\n2026", s="FIGHT TEAM · KOLEKCJA", cta="ZAMÓW TERAZ",
         tag="kampania", seed=999),
]


if __name__ == "__main__":
    import sys
    only = int(sys.argv[sys.argv.index("--only") + 1]) if "--only" in sys.argv else None
    names = ["nowa_kolekcja", "walcz_o_swoje", "sila_w_glowie", "fokus", "bez_wymowek",
             "trzy_kadry", "ring", "sport_walki", "od_projektu", "reksio2026"]
    for i, b in enumerate(BOARDS):
        if only and i + 1 != only:
            continue
        im = promo(P(b["a"]), P(b["b"]), b["k"], b["t"], b["s"], b["cta"], b["tag"],
                   seed=b["seed"], extra=P(b["extra"]) if b.get("extra") else None)
        out = os.path.join(HERE, "REKSIO_promo_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
