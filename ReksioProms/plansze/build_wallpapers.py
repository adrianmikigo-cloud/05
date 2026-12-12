#!/usr/bin/env python3
"""TEAM REKSIO — tapety 4K (3840×2160): dym, światło, przenikanie, logo."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
FOTO = os.path.join(HERE, "_src_foto")
LDIR = os.path.join(HERE, "_src_logo")
FDIR = os.path.join(HERE, "_src_fonts")
F_BANG = os.path.join(FDIR, "Bangers-Regular.ttf")
F_ANT = os.path.join(FDIR, "Anton-Regular.ttf")
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

W, H = 3840, 2160
CREAM = (240, 232, 214)
INK = (10, 9, 9)
RED = (198, 24, 27)
LIGHT = os.path.join(LDIR, "logo_light.png")
DARKL = os.path.join(LDIR, "logo_rgba.png")

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")


# ───────────── szum / dym ─────────────

def fbm(w, h, seed=0, octaves=5, base=6):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    total = 0.0
    for o in range(octaves):
        gw = max(2, base * 2 ** o)
        gh = max(2, int(gw * h / w))
        g = rng.random((gh, gw)).astype(np.float32)
        gi = Image.fromarray((g * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
        out += amp * (np.asarray(gi, dtype=np.float32) / 255.0)
        total += amp
        amp *= 0.55
    return out / total


def smoke(w, h, seed=1, density=0.55, softness=26):
    n = fbm(w, h, seed, 5, 5)
    n = fbm(w, h, seed + 99, 4, 3) * 0.5 + n * 0.5
    n = np.clip((n - 0.42) * 2.4, 0, 1) ** 1.5
    lay = Image.fromarray((n * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(softness))
    return lay


def smoke_layer(size, seed, colour=(150, 158, 170), dense=120, edges=True):
    w, h = size
    m = smoke(w, h, seed)
    a = np.asarray(m, dtype=np.float32) / 255.0
    if edges:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = np.sqrt(((xx - w / 2) / (w * .55)) ** 2 + ((yy - h / 2) / (h * .62)) ** 2)
        a = a * np.clip(d ** 1.1, 0.25, 1.6)
    a = np.clip(a * dense, 0, 255)
    rgb = np.zeros((h, w, 3), dtype=np.float32)
    for i, c in enumerate(colour):
        rgb[..., i] = c
    rgba = np.dstack([rgb, a]).astype("uint8")
    return Image.fromarray(rgba, "RGBA")


def beams(size, seed=4, colour=(255, 214, 170), n=5, alpha=70):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(n):
        x = rnd.uniform(0, w)
        wd = rnd.uniform(60, 190)
        skew = rnd.uniform(-0.35, 0.35)
        d.polygon([(x, -80), (x + wd, -80), (x + wd + skew * h, h + 80), (x + skew * h, h + 80)],
                  fill=colour + (rnd.randint(int(alpha * .4), alpha),))
    return lay.filter(ImageFilter.GaussianBlur(40))


def dust(size, seed=2, n=380, colour=(255, 240, 220)):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        r = rnd.uniform(0.8, 3.6)
        d.ellipse([x - r, y - r, x + r, y + r], fill=colour + (rnd.randint(30, 190),))
    return lay.filter(ImageFilter.GaussianBlur(0.8))


def ellipse_mask(size, centre, radii, feather=0.55):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = (xx - centre[0]) / radii[0]
    dy = (yy - centre[1]) / radii[1]
    d = np.sqrt(dx * dx + dy * dy)
    m = np.clip((1.0 - d) / feather, 0, 1)
    m = m ** 1.25
    return Image.fromarray((m * 255).astype("uint8"))


def bottom_mask(size, frac=0.55):
    w, h = size
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    for i in range(int(h * frac)):
        v = int(255 * (i / (h * frac)) ** 1.6)
        d.rectangle([0, h - int(h * frac) + i, w, h - int(h * frac) + i + 1], fill=v)
    return m


def cover(im, w, h, anchor=0.5):
    r = max(w / im.width, h / im.height)
    n = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.LANCZOS)
    x = (n.width - w) // 2
    y = int((n.height - h) * anchor)
    return n.crop((x, y, x + w, y + h))


def grade(im, contrast=1.16, lift=4, tint=(1.0, 0.97, 0.95)):
    a = np.asarray(im, dtype=np.float32) / 255.0
    a = (a - 0.5) * contrast + 0.5 + lift / 255.0
    for i, t in enumerate(tint):
        a[..., i] *= t
    return Image.fromarray(np.clip(a * 255, 0, 255).astype("uint8"))


def grain(im, amount=7, seed=0):
    rng = np.random.default_rng(seed)
    a = np.asarray(im, dtype=np.float32)
    n = rng.normal(0, amount, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype("uint8"))


def glow(im, radius=90, strength=0.35):
    b = im.filter(ImageFilter.GaussianBlur(radius))
    return Image.blend(im, ImageChops.screen(im, b), strength)


def put_logo(base, size, xy, path=LIGHT):
    lg = Image.open(path).convert("RGBA").resize((size, size), Image.LANCZOS)
    base.paste(lg, (int(xy[0]), int(xy[1])), lg)


def spaced_text(d, xy, text, f, fill, tracking=0, shadow=None):
    x, y = xy
    if shadow:
        for c in text:
            d.text((x + shadow[0], y + shadow[1]), c, font=f, fill=shadow[2])
            x += d.textlength(c, font=f) + tracking
        x = xy[0]
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + tracking
    return x


def fit_font(d, text, path, size, tracking, maxw):
    while size > 24:
        f = font(path, size)
        wdt = sum(d.textlength(c, font=f) for c in text) + tracking * (len(text) - 1)
        if wdt <= maxw:
            return f
        size -= 4
    return font(path, 24)


# ───────────── plansza ─────────────

def wallpaper(photo, title, tag, sub, seed, layout="center", anchor=0.30, second=None,
              title_size=250, logo_size=None):
    base = Image.new("RGB", (W, H), INK)

    # tło: rozmyte, przyciemnione zdjęcie → klimat hali
    bg = cover(photo, W, H, anchor)
    bg = bg.filter(ImageFilter.GaussianBlur(46))
    bg = ImageOps.autocontrast(bg, cutoff=1)
    arr = np.asarray(bg, dtype=np.float32) * 0.46
    arr[..., 0] *= 1.10
    bg = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))
    base.paste(bg, (0, 0))

    # dym + światło
    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed, (176, 182, 194), 105))
    base.alpha_composite(beams((W, H), seed + 3, (255, 208, 160), 4, 58))
    base = base.convert("RGB")

    # zdjęcie ostre, wtopione maską (przenikanie)
    if layout == "center":
        pw, ph = int(W * 0.52), int(H * 0.94)
        pim = cover(photo, pw, ph, anchor)
        pim = grade(pim, 1.20, 2)
        m = ellipse_mask((pw, ph), (pw * 0.5, ph * 0.45), (pw * 0.52, ph * 0.56), 0.62)
        pos = ((W - pw) // 2, int(H * 0.05))
    elif layout == "left":
        pw, ph = int(W * 0.55), H
        pim = cover(photo, pw, ph, anchor)
        pim = grade(pim, 1.18, 2)
        m = ellipse_mask((pw, ph), (pw * 0.42, ph * 0.46), (pw * 0.60, ph * 0.62), 0.7)
        pim = pim.crop((0, 0, pw, ph))
        m = m
        pos = (0, 0)
    else:  # right
        pw, ph = int(W * 0.55), H
        pim = cover(photo, pw, ph, anchor)
        pim = grade(pim, 1.18, 2)
        m = ellipse_mask((pw, ph), (pw * 0.58, ph * 0.46), (pw * 0.60, ph * 0.62), 0.7)
        pos = (W - pw, 0)

    base.paste(pim, pos, m)

    # drugie zdjęcie — delikatne przenikanie po przeciwnej stronie
    if second is not None:
        sw_, sh_ = int(W * 0.28), int(H * 0.72)
        s2 = cover(second, sw_, sh_, 0.32)
        s2 = grade(s2, 1.1, 0).convert("RGBA")
        m2 = ellipse_mask((sw_, sh_), (sw_ * .5, sh_ * .5), (sw_ * .48, sh_ * .52), 0.9)
        if layout == "left":
            px = int(W * 0.62)
        elif layout == "right":
            px = int(W * 0.04)
        else:
            px = int(W * 0.70)
        a2 = np.asarray(s2).astype(np.float32)
        a2[..., 3] = np.asarray(m2, dtype=np.float32) * 0.22
        s2 = Image.fromarray(a2.astype("uint8"), "RGBA")
        base = base.convert("RGBA")
        base.alpha_composite(s2, (px, int(H * 0.10)))
        base = base.convert("RGB")

    # mgła na dole + kurz + poświata
    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed + 17, (188, 192, 202), 85))
    base.alpha_composite(dust((W, H), seed + 5, 420))
    base = base.convert("RGB")
    base = glow(base, 110, 0.30)

    # korekcja i winieta
    a = np.asarray(base, dtype=np.float32) / 255.0
    a = (a - 0.5) * 1.10 + 0.5
    a[..., 0] *= 1.03
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
    vig = np.clip(1 - 0.78 * np.clip(d ** 1.5, 0, 1), 0, 1)[..., None]
    a = a * vig
    base = Image.fromarray(np.clip(a * 255, 0, 255).astype("uint8"))

    # ciemna wstęga pod typografię
    band = bottom_mask((W, H), 0.34)
    base.paste(Image.new("RGB", (W, H), (8, 7, 7)), (0, 0), band)

    d = ImageDraw.Draw(base)

    # przyciemnienie pod logo (czytelność)
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    scd = ImageDraw.Draw(scrim)
    for r in range(560, 0, -8):
        a = int(105 * (1 - r / 560) ** 1.6)
        scd.ellipse([W // 2 - r, 260 - r * 0.75, W // 2 + r, 260 + r * 0.75], fill=(6, 6, 7, a))
    base.paste(Image.new("RGB", (W, H), (6, 6, 7)), (0, 0), scrim.split()[3])

    # logo + FIGHT TEAM (góra)
    logo_size = logo_size or 460
    lx = (W - logo_size) // 2
    put_logo(base, logo_size, (lx, 70))
    d = ImageDraw.Draw(base)
    f_sub = font(F_ANT, 44)
    tw = sum(d.textlength(c, font=f_sub) for c in "FIGHT TEAM") + 16 * 8
    spaced_text(d, ((W - tw) // 2, 70 + logo_size + 46), "FIGHT TEAM", f_sub, CREAM, 16)

    # tytuł
    f_t = fit_font(d, title, F_ANT, title_size, 12, W - 420)
    tw = sum(d.textlength(c, font=f_t) for c in title) + 12 * (len(title) - 1)
    ty = H - 386
    spaced_text(d, ((W - tw) // 2, ty), title, f_t, CREAM, 12, shadow=(7, 7, (0, 0, 0)))
    d.rectangle([(W - 150) // 2, ty - 34, (W + 150) // 2, ty - 26], fill=RED)
    f_s2 = font(F_ANT, 34)
    tw2 = sum(d.textlength(c, font=f_s2) for c in tag) + 10 * (len(tag) - 1)
    spaced_text(d, ((W - tw2) // 2, H - 60), tag, f_s2, (214, 206, 192), 10)

    base = grain(base, 5, seed)
    return base


BOARDS = [
    dict(ph=2, second=5, title="WALCZYMY DO KOŃCA", tag="REKSIO FIGHT TEAM · 2026",
         layout="center", anchor=0.26, seed=11),
    dict(ph=5, title="SIŁA", tag="SIŁA · MOC · CHARAKTER", layout="right", anchor=0.22, seed=22),
    dict(ph=3, title="CHARAKTER", tag="BEZ RETUSZU · BEZ POZOWANIA", layout="left", anchor=0.24, seed=33),
    dict(ph=4, title="FOKUS", tag="ODDECH · CEL · SPOKÓJ", layout="center", anchor=0.30, seed=44),
    dict(ph=1, second=3, title="DYSCYPLINA", tag="SERIA · POWTÓRZENIA · EFEKT", layout="left", anchor=0.20, seed=55),
    dict(ph=2, title="RING", tag="ŚWIATŁO · PUBLICZNOŚĆ · RUNDA", layout="center", anchor=0.34, seed=66),
    dict(ph=5, second=4, title="MOC", tag="SPOKÓJ JEST FORMĄ SIŁY", layout="right", anchor=0.30, seed=77),
    dict(ph=1, title="TEAM REKSIO", tag="JEDNA MARKA · JEDEN SKŁAD", layout="center", anchor=0.16, seed=88),
    dict(ph=4, second=1, title="SPORT WALKI", tag="PRACA · POT · OWINIACZE", layout="left", anchor=0.26, seed=99),
    dict(ph=3, title="DO KOŃCA", tag="REKSIO · KOLEKCJA 2026", layout="center", anchor=0.20, seed=111),
]


if __name__ == "__main__":
    names = ["walczymy_do_konca", "sila", "charakter", "fokus", "dyscyplina",
             "ring", "moc", "team", "sport_walki", "do_konca"]
    for i, b in enumerate(BOARDS):
        im = wallpaper(P(b["ph"]), b["title"], b["tag"], "", b["seed"],
                       layout=b["layout"], anchor=b["anchor"],
                       second=P(b["second"]) if b.get("second") else None)
        out = os.path.join(HERE, "REKSIO_tapeta_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
