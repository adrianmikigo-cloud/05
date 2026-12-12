#!/usr/bin/env python3
"""TEAM REKSIO — 10 panoramicznych plansz 4K z prawdziwych zdjęć + efekty graficzne."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
FOTO = os.path.join(HERE, "_src_foto")
LDIR = os.path.join(HERE, "_src_logo")
FDIR = os.path.join(HERE, "_src_fonts")
F_BANG = os.path.join(FDIR, "Bangers-Regular.ttf")
F_ANT = os.path.join(FDIR, "Anton-Regular.ttf")
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

W, H = 3840, 1080
CREAM = (240, 232, 214)
INK = (14, 12, 12)
RED = (198, 24, 27)
RED_D = (120, 12, 16)

LIGHT = os.path.join(LDIR, "logo_light.png")     # kremowa tarcza + czerwony napis (ciemne tło)
DARK = os.path.join(LDIR, "logo_rgba.png")       # czarna tarcza + czerwony napis (jasne tło)
CTEXT = os.path.join(LDIR, "logo_cream_text.png")  # czarna tarcza + kremowy napis (czerwone tło)

# ───────────────────────── efekty ─────────────────────────

def cover(im, w, h, anchor=0.5):
    r = max(w / im.width, h / im.height)
    n = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.LANCZOS)
    x = (n.width - w) // 2
    y = int((n.height - h) * anchor)
    return n.crop((x, y, x + w, y + h))


def duotone(im, dark=(10, 9, 9), light=(240, 232, 214)):
    g = ImageOps.grayscale(im)
    g = ImageOps.autocontrast(g, cutoff=1)
    a = np.asarray(g, dtype=np.float32)[..., None] / 255.0
    d = np.array(dark, dtype=np.float32)
    l = np.array(light, dtype=np.float32)
    out = d + (l - d) * (a ** 0.92)
    return Image.fromarray(np.clip(out, 0, 255).astype("uint8"))


def grain(im, amount=14, seed=3):
    rnd = np.random.default_rng(seed)
    a = np.asarray(im, dtype=np.float32)
    n = rnd.normal(0, amount, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype("uint8"))


def vignette(im, strength=0.85, feather=1.6):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy = w / 2, h / 2
    d = np.sqrt(((xx - cx) / (w * 0.62)) ** 2 + ((yy - cy) / (h * 0.62)) ** 2)
    v = np.clip(1 - strength * np.clip((d ** feather), 0, 1), 0, 1)[..., None]
    a = np.asarray(im, dtype=np.float32) * v
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


def halftone(im, cell=14, angle=22, strength=0.55):
    """nakłada rastry na obraz"""
    w, h = im.size
    g = ImageOps.grayscale(im).resize((w // 2, h // 2), Image.BILINEAR)
    dots = Image.new("L", (w // 2, h // 2), 0)
    d = ImageDraw.Draw(dots)
    ga = np.asarray(g, dtype=np.float32) / 255.0
    for y in range(0, h // 2, cell):
        for x in range(0, w // 2, cell):
            v = 1.0 - ga[min(y, ga.shape[0] - 1), min(x, ga.shape[1] - 1)]
            r = (cell * 0.62) * v
            if r > 0.6:
                d.ellipse([x - r + cell / 2, y - r + cell / 2, x + r + cell / 2, y + r + cell / 2], fill=255)
    dots = dots.resize((w, h), Image.LANCZOS).rotate(angle, resample=Image.BICUBIC, center=(w / 2, h / 2))
    ink = Image.new("RGB", (w, h), (18, 15, 14))
    return Image.composite(ink, im, dots.point(lambda v: int(v * strength)))


def splatter(size, seed=7, n=110, colour=(198, 24, 27), spread=1.0):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x = rnd.choice([rnd.uniform(0, w * .16 * spread), rnd.uniform(w * (1 - .16 * spread), w)])
        y = rnd.uniform(0, h)
        r = rnd.uniform(1, 9) * (1.5 if rnd.random() < .10 else 1)
        a = int(rnd.uniform(30, 120))
        d.ellipse([x - r, y - r, x + r, y + r], fill=colour + (a,))
    for _ in range(14):  # smugi
        x = rnd.uniform(0, w); y = rnd.uniform(0, h)
        ln = rnd.uniform(30, 220); ang = rnd.uniform(-0.5, 0.5)
        d.line([x, y, x + ln * math.cos(ang), y + ln * math.sin(ang)], fill=colour + (rnd.randint(25, 90),), width=rnd.randint(1, 3))
    return lay.filter(ImageFilter.GaussianBlur(0.6))


def streaks(size, colour=(198, 24, 27), n=7, seed=5):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x = rnd.uniform(-w * .1, w * 1.1)
        wd = rnd.uniform(2, 9)
        d.line([(x, -50), (x - h * 0.28, h + 50)], fill=colour + (rnd.randint(30, 110),), width=int(wd))
    return lay.filter(ImageFilter.GaussianBlur(2.2))


def light_pool(size, centre, radius, colour=(255, 210, 170), alpha=95):
    w, h = size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(radius, 0, -max(2, radius // 60)):
        a = int(alpha * (1 - i / radius) ** 2)
        d.ellipse([centre[0] - i, centre[1] - i * .75, centre[0] + i, centre[1] + i * .75], fill=colour + (a,))
    return lay.filter(ImageFilter.GaussianBlur(radius / 12))


def diagonal_mask(size, points):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(points, fill=255)
    return m


def put_logo(base, path, size, xy):
    lg = Image.open(path).convert("RGBA")
    lg = lg.resize((size, size), Image.LANCZOS)
    base.paste(lg, (int(xy[0]), int(xy[1])), lg)
    return base


def spaced(d, xy, text, f, fill, tr=0):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tr
    return x


def wrap(d, text, f, maxw):
    out, cur = [], ""
    for word in text.split():
        t = (cur + " " + word).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            out.append(cur); cur = word
    if cur:
        out.append(cur)
    return out


def big_word(d, xy, word, size, fill, maxw=None, tracking=0):
    f = font(F_BANG, size)
    if maxw:
        while d.textlength(word, font=f) + tracking * (len(word) - 1) > maxw and size > 40:
            size -= 6
            f = font(F_BANG, size)
    x, y = xy
    if tracking:
        spaced(d, (x, y), word, f, fill, tracking)
    else:
        d.text((x, y), word, font=f, fill=fill)
    return f


# ───────────────────────── layouts ─────────────────────────

def layout_fullbleed(photo, word, sub, tag, num, note, logo=LIGHT, tone=(14, 12, 12), accent=RED, hero=0.42):
    base = cover(photo, W, H, anchor=0.42)
    base = duotone(base, tone, (232, 224, 208))
    base = Image.blend(base, Image.new("RGB", (W, H), tone), 0.18)
    base = base.convert("RGBA")
    base.alpha_composite(light_pool((W, H), (int(W * 0.72), int(H * 0.42)), int(H * 0.9), (255, 200, 160), 80))
    base.alpha_composite(streaks((W, H), accent, 8, seed=11))
    base = base.convert("RGB")
    base = halftone(base, cell=16, angle=24, strength=0.42)
    base = vignette(base, 0.9)
    base = base.convert("RGBA")
    # pas red na dole + grad
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(340):
        a = int(215 * (i / 340) ** 1.4)
        gd.rectangle([0, H - 340 + i, W, H - 340 + i + 1], fill=tone + (a,))
    base.alpha_composite(grad)
    base.alpha_composite(splatter((W, H), 21, 300, accent, 0.8))
    d = ImageDraw.Draw(base)
    m = 150
    put_logo(base, logo, 210, (m, 90))
    d = ImageDraw.Draw(base)
    d.text((m + 250, 118), "TEAM REKSIO", font=font(F_ANT, 46), fill=CREAM)
    d.text((m + 252, 178), tag.upper(), font=font(F_ANT, 24), fill=accent)
    # słowo
    by = H - 430
    big_word(d, (m - 6, by), word, 300, CREAM, maxw=W * 0.72, tracking=6)
    d.rectangle([m, H - 118, m + 900, H - 112], fill=accent)
    d.text((m, H - 100), sub, font=font(F_ANT, 40), fill=CREAM)
    d.text((m, H - 46), note, font=font(F_REG, 24), fill=(178, 168, 152))
    d.text((W - m - 90, H - 96), "%02d" % num, font=font(F_BANG, 90), fill=accent)
    d.text((W - m - 300, H - 40), "4K PANORAMA · 3840 × 1080", font=font(F_ANT, 22), fill=(170, 160, 146))
    return base.convert("RGB")


def layout_poster(photo, word, sub, tag, num, note, anchor=0.22, width=0.58,
                  tone=INK, accent=RED, logo=LIGHT):
    base = Image.new("RGB", (W, H), tone)
    pw = int(W * width)
    ph = H
    panel = cover(photo, pw, ph, anchor=anchor)
    panel = duotone(panel, tone, (238, 230, 214))
    panel = halftone(panel, 18, 20, 0.26)
    panel = panel.convert("RGBA")
    panel.alpha_composite(light_pool((pw, ph), (int(pw * 0.45), int(ph * 0.30)), int(ph * 0.95), (255, 198, 150), 70))
    panel.alpha_composite(streaks((pw, ph), accent, 5, seed=num))
    panel = panel.convert("RGB")
    # maska: miękko wtapia lewą krawędź w tło
    fade = Image.new("L", (pw, ph), 255)
    fd = ImageDraw.Draw(fade)
    for x in range(int(pw * 0.34)):
        a = int(255 * (x / (pw * 0.34)) ** 1.15)
        fd.rectangle([x, 0, x + 1, ph], fill=a)
    base.paste(panel, (W - pw, 0), fade)
    d = ImageDraw.Draw(base)
    base = base.convert("RGBA")
    base.alpha_composite(splatter((W, H), num * 5, 90, accent, 1.0))
    base = base.convert("RGB")
    d = ImageDraw.Draw(base)
    m = 140
    # pionowa kreska akcentu przy zdjęciu
    d.line([(W - pw + 120, 0), (W - pw + 60, H)], fill=accent, width=10)

    put_logo(base, logo, 200, (m, 78))
    d = ImageDraw.Draw(base)
    d.text((m + 232, 100), "TEAM REKSIO", font=font(F_ANT, 44), fill=CREAM)
    d.text((m + 234, 158), tag.upper(), font=font(F_ANT, 22), fill=accent)

    f = big_word(d, (m - 6, 300), word, 260, CREAM, maxw=W * 0.44, tracking=4)
    y = 300 + f.size * 0.98
    d.rectangle([m, y, m + 260, y + 12], fill=accent)
    y += 56
    for ln in wrap(d, sub, font(F_ANT, 40), W * 0.40)[:3]:
        d.text((m, y), ln, font=font(F_ANT, 40), fill=CREAM)
        y += 54
    d.text((m, y + 22), note, font=font(F_REG, 23), fill=(176, 166, 150))

    d.text((m, H - 108), "%02d / 10" % num, font=font(F_ANT, 34), fill=accent)
    d.text((W - m - 96, H - 104), "%02d" % num, font=font(F_BANG, 96), fill=accent)
    d.text((W - m - 380, H - 52), "PANORAMA 4K · 3840 × 1080", font=font(F_ANT, 21), fill=(168, 158, 144))
    return base


def layout_split(photo, word, sub, tag, num, note, logo=DARK, bg=CREAM, fg=INK, edge=RED, flip=False):
    base = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(base)
    # delikatna tekstura
    rnd = np.random.default_rng(num)
    tex = (rnd.normal(0, 4, (H, W, 1))).repeat(3, axis=2)
    base = Image.fromarray(np.clip(np.asarray(base, dtype=np.float32) + tex, 0, 255).astype("uint8"))
    d = ImageDraw.Draw(base)

    pw = int(W * 0.52)
    ph_ = H
    panel = duotone(cover(photo, pw, ph_, 0.36), (16, 13, 13), (238, 230, 214))
    panel = halftone(panel, 18, 20, 0.30)
    panel = panel.convert("RGBA")
    panel.alpha_composite(splatter((pw, ph_), num * 3 + 1, 120, edge, 0.6))
    panel = panel.convert("RGB")

    x0 = W - pw if not flip else 0
    # skośna krawędź
    slant = 150
    if not flip:
        pts = [(x0 + slant, 0), (W, 0), (W, H), (x0, H)]
    else:
        pts = [(0, 0), (pw - slant, 0), (pw, H), (0, H)]
    mask = diagonal_mask((W, H), pts)
    base.paste(panel, (x0, 0), mask.crop((x0, 0, x0 + pw, H)))
    d = ImageDraw.Draw(base)
    # akcent wzdłuż skosu
    if not flip:
        d.line([(x0 + slant, 0), (x0, H)], fill=edge, width=14)
        d.line([(x0 + slant + 34, 0), (x0 + 34, H)], fill=edge, width=5)
    else:
        d.line([(pw - slant, 0), (pw, H)], fill=edge, width=14)
        d.line([(pw - slant - 34, 0), (pw - 34, H)], fill=edge, width=5)

    tx = 150 if not flip else pw + 130
    tw_ = (x0 - 240) if not flip else (W - tx - 150)
    put_logo(base, logo, 200, (tx, 96))
    d = ImageDraw.Draw(base)
    d.text((tx + 240, 118), "REKSIO", font=font(F_BANG, 62), fill=fg)
    d.text((tx + 244, 190), tag.upper(), font=font(F_ANT, 22), fill=edge)

    by = 330
    f = big_word(d, (tx - 4, by), word, 300, fg, maxw=tw_)
    y = by + f.size * 0.98
    d.rectangle([tx, y, tx + 220, y + 12], fill=edge)
    y += 52
    for ln in wrap(d, sub, font(F_ANT, 40), tw_)[:3]:
        d.text((tx, y), ln, font=font(F_ANT, 40), fill=fg)
        y += 52
    d.text((tx, y + 26), note, font=font(F_REG, 24), fill=(120, 112, 100) if bg == CREAM else (170, 160, 146))

    d.text((tx, H - 108), "%02d / 10" % num, font=font(F_ANT, 34), fill=edge)
    d.text((W - 150 - d.textlength("REKSIO FIGHT CLUB · 2026", font=font(F_ANT, 24)), H - 100),
           "REKSIO FIGHT CLUB · 2026", font=font(F_ANT, 24), fill=(120, 112, 100) if bg == CREAM else (170, 160, 146))
    d.rectangle([0, H - 14, W, H], fill=edge)
    return base


def layout_triptych(photos, word, sub, tag, num, note, tone=(12, 10, 10), accent=RED):
    base = Image.new("RGB", (W, H), tone)
    d = ImageDraw.Draw(base)
    n = len(photos)
    band = 300
    ph_ = H - band
    pw = W // n
    for i, p in enumerate(photos):
        pan = duotone(cover(p, pw, ph_, 0.30), tone, (236, 228, 212))
        pan = halftone(pan, 16, 18, 0.26)
        pan = Image.blend(pan, Image.new("RGB", (pw, ph_), tone), 0.06 + i * 0.05)
        base.paste(pan, (i * pw, 0))
        d.line([(i * pw, 0), (i * pw, ph_)], fill=accent, width=6)
    d.line([(0, ph_), (W, ph_)], fill=accent, width=8)
    base = base.convert("RGBA")
    base.alpha_composite(splatter((W, ph_), num, 70, accent, 1.0))
    base = base.convert("RGB")
    d = ImageDraw.Draw(base)
    m = 140
    big_word(d, (m - 6, ph_ + 24), word, 190, CREAM, maxw=int(W * 0.44))
    d.rectangle([m, ph_ + 232, m + 300, ph_ + 240], fill=accent)
    d.text((W - m - 900, ph_ + 46), sub, font=font(F_ANT, 34), fill=CREAM)
    d.text((W - m - 900, ph_ + 92), tag.upper(), font=font(F_ANT, 22), fill=accent)
    d.text((W - m - 900, ph_ + 128), note, font=font(F_REG, 20), fill=(178, 168, 152))
    put_logo(base, LIGHT, 130, (W - m - 130, ph_ + 34))
    d = ImageDraw.Draw(base)
    d.text((W - m - 130, ph_ + 176), "%02d/10" % num, font=font(F_BANG, 44), fill=accent)
    return base


def layout_filmstrip(photos, word, sub, tag, num, note, tone=(12, 10, 10), accent=RED):
    base = Image.new("RGB", (W, H), tone)
    d = ImageDraw.Draw(base)
    m = 90
    gap = 26
    sw = (int(W - 2 * m - 3 * gap) // 4)
    sh = int(H * 0.62)
    y0 = 70
    for i, p in enumerate(photos):
        pan = duotone(cover(p, sw, sh, 0.32), (18, 15, 14), (238, 230, 214))
        pan = halftone(pan, 15, 18, 0.24)
        pan = vignette(pan, 0.45)
        x = m + i * (sw + gap)
        base.paste(pan, (x, y0))
        d.rectangle([x, y0, x + sw, y0 + sh], outline=(92, 82, 72), width=3)
        d.text((x + 14, y0 + sh - 30), "KADR 0%d" % (i + 1), font=font(F_REG, 16), fill=accent)
    base = base.convert("RGBA")
    base.alpha_composite(splatter((W, H), num, 90, accent, 1.0))
    base = base.convert("RGB")
    d = ImageDraw.Draw(base)
    band_y = y0 + sh + 26
    d.line([(m, band_y), (W - m, band_y)], fill=accent, width=6)
    put_logo(base, LIGHT, 150, (m, band_y + 26))
    d = ImageDraw.Draw(base)
    big_word(d, (m + 190, band_y + 10), word, 200, CREAM, maxw=int(W * 0.36))
    d.text((W - m - 1180, band_y + 34), sub, font=font(F_ANT, 40), fill=CREAM)
    d.text((W - m - 1180, band_y + 92), tag.upper(), font=font(F_ANT, 24), fill=accent)
    d.text((W - m - 1180, band_y + 132), note, font=font(F_REG, 21), fill=(178, 168, 152))
    d.text((W - m - 90, band_y + 30), "%02d" % num, font=font(F_BANG, 90), fill=accent)
    return base


def layout_brand(photos, word, sub, tag, num, note, tone=(12, 10, 10), accent=RED):
    base = Image.new("RGB", (W, H), tone)
    pw = int(W * 0.50)
    panel = duotone(cover(photos[1], pw, H, 0.18), tone, (240, 232, 216))
    panel = halftone(panel, 18, 20, 0.24)
    panel = panel.convert("RGBA")
    panel.alpha_composite(light_pool((pw, H), (int(pw * .5), int(H * .28)), int(H), (255, 200, 160), 65))
    panel = panel.convert("RGB")
    fade = Image.new("L", (pw, H), 255)
    fd = ImageDraw.Draw(fade)
    for x in range(int(pw * 0.30)):
        fd.rectangle([x, 0, x + 1, H], fill=int(255 * (x / (pw * 0.30)) ** 1.1))
    base.paste(panel, (W - pw, 0), fade)
    d = ImageDraw.Draw(base)
    base = base.convert("RGBA"); base.alpha_composite(splatter((W, H), num, 90, accent, 1.0)); base = base.convert("RGB")
    d = ImageDraw.Draw(base)
    m = 140
    put_logo(base, LIGHT, 300, (m, 70))
    d = ImageDraw.Draw(base)
    big_word(d, (m - 6, 400), word, 210, CREAM, maxw=int(W * 0.40), tracking=3)
    d.rectangle([m, 660, m + 320, 668], fill=accent)
    d.text((m, 690), sub, font=font(F_ANT, 40), fill=CREAM)
    d.text((m, 748), tag.upper(), font=font(F_ANT, 24), fill=accent)
    # pasek miniatur
    tw_, th_ = 200, 122
    for i, p in enumerate(photos):
        t = duotone(cover(p, tw_, th_, 0.3), tone, (236, 228, 212))
        t = Image.blend(t, Image.new("RGB", (tw_, th_), tone), 0.05 * i)
        x = m + i * (tw_ + 18)
        base.paste(t, (x, H - 210))
        d.rectangle([x, H - 210, x + tw_, H - 210 + th_], outline=(96, 86, 74), width=2)
        d.text((x + 6, H - 78), "0%d" % (i + 1), font=font(F_ANT, 20), fill=accent)
    d.text((m, H - 44), note, font=font(F_REG, 21), fill=(178, 168, 152))
    d.text((W - m - 90, H - 84), "%02d" % num, font=font(F_BANG, 80), fill=accent)
    return base


# ───────────────────────── plansze ─────────────────────────

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")

BOARDS = [
    dict(lay="poster", ph=2, anchor=0.10, wid=0.60, word="SIŁA", tag="siła · moc · charakter",
         sub="SIŁA NIE KRZYCZY. PO PROSTU JEST.", note="REKSIO FIGHT TEAM — kampania wizerunkowa 2026"),
    dict(lay="split", ph=5, word="WALKA", tag="walka · runda · dystans", bg=CREAM, fg=INK, logo=DARK,
         sub="KAŻDA RUNDA JEST LEKCJĄ.", note="rękawice owinięte. głowa chłodna."),
    dict(lay="poster", ph=3, anchor=0.16, wid=0.62, word="CHARAKTER", tag="charakter · twarz · prawda",
         sub="NIE WYGLĄD. CHARAKTER.", note="bez retuszu. bez uśmiechu na pokaz.", hero=0.3),
    dict(lay="split", ph=4, word="FOKUS", tag="fokus · oddech · cisza", bg=INK, fg=CREAM, logo=LIGHT,
         sub="OCZY ZAMKNIĘTE. CEL JASNY.", note="trzy oddechy przed wyjściem.", flip=True),
    dict(lay="triptych", ph=[1, 2, 5], word="DYSCYPLINA", tag="dyscyplina · seria · powtórzenia",
         sub="NIE MA SKRÓTÓW. JEST SERIA.", note="01 / siła · 02 / walka · 03 / charakter"),
    dict(lay="poster", ph=2, anchor=0.30, wid=0.56, word="RING", tag="ring · światło · publiczność",
         sub="W RINGU NIE MA DRUGIEGO PLANU.", note="światło punktowe, cała reszta w mroku."),
    dict(lay="split", ph=1, word="MOC", tag="moc · masa · spokój", bg=CREAM, fg=INK, logo=DARK,
         sub="SPOKÓJ JEST FORMĄ SIŁY.", note="napięcie w barku, spokój w oku."),
    dict(lay="filmstrip", ph=[1, 3, 4, 5], word="TEAM", tag="team reksio · 4 kadry · jedna historia",
         sub="CZTERY KADRY. JEDNA HISTORIA.", note="materiał z sesji — bez pozowania."),
    dict(lay="poster", ph=1, anchor=0.12, wid=0.60, word="SPORT WALKI", tag="sporty walki · tattoo · pot",
         sub="SPORT WALKI TO NIE POZA. TO PRACA.", note="tatuaże, pot, owijacze — oryginał."),
    dict(lay="brand", ph=[1, 2, 3, 4, 5], word="REKSIO 2026", tag="kolekcja · marka · logo",
         sub="DZIESIĘĆ PANORAM. JEDNA MARKA.", note="10 plansz 4K · 3840 × 1080 · JPG"),
]


def build(i, b):
    n = i + 1
    if b["lay"] == "poster":
        return layout_poster(P(b["ph"]), b["word"], b["sub"], b["tag"], n, b["note"],
                             anchor=b.get("anchor", .22), width=b.get("wid", .58))
    if b["lay"] == "split":
        return layout_split(P(b["ph"]), b["word"], b["sub"], b["tag"], n, b["note"],
                            logo=b.get("logo", DARK), bg=b.get("bg", CREAM), fg=b.get("fg", INK),
                            flip=b.get("flip", False))
    if b["lay"] == "triptych":
        return layout_triptych([P(x) for x in b["ph"]], b["word"], b["sub"], b["tag"], n, b["note"])
    if b["lay"] == "filmstrip":
        return layout_filmstrip([P(x) for x in b["ph"]], b["word"], b["sub"], b["tag"], n, b["note"])
    if b["lay"] == "brand":
        return layout_brand([P(x) for x in b["ph"]], b["word"], b["sub"], b["tag"], n, b["note"])


if __name__ == "__main__":
    names = ["sila", "walka", "charakter", "fokus", "dyscyplina", "ring", "moc", "team", "sportwalki", "reksio2026"]
    for i, b in enumerate(BOARDS):
        im = build(i, b)
        im = grain(im, 6, seed=i)
        out = os.path.join(HERE, "REKSIO_panorama_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
