#!/usr/bin/env python3
"""TEAM REKSIO — tapety 4K: dym, energia, iskry, łuki, poświata."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops

from build_wallpapers import (W, H, INK, RED, CREAM, LIGHT, FOTO, HERE, F_ANT, F_BANG, font,
                              cover, grade, grain, put_logo, spaced_text, fit_font,
                              smoke_layer, dust, ellipse_mask, bottom_mask)

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")
MUT = (168, 158, 142)


# ─────────── energia ───────────

def radial(w, h, centre, radii, colour=(240, 70, 30), intensity=190):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - centre[0]) / radii[0]) ** 2 + ((yy - centre[1]) / radii[1]) ** 2)
    a = np.clip(1 - d, 0, 1) ** 1.9 * intensity
    rgb = np.zeros((h, w, 3), dtype=np.float32)
    for i, c in enumerate(colour):
        rgb[..., i] = c
    return Image.fromarray(np.dstack([rgb, a]).astype("uint8"), "RGBA")


def arcs(size, seed=1, n=7, colour=(255, 142, 66), width=4, length=0.30):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(n):
        # start wokół bohatera
        ang = rnd.uniform(0, math.tau)
        r0 = min(w, h) * rnd.uniform(0.10, 0.26)
        x = w * 0.5 + math.cos(ang) * r0
        y = h * 0.46 + math.sin(ang) * r0 * 0.8
        pts = [(x, y)]
        steps = rnd.randint(7, 14)
        seg = min(w, h) * length / steps
        dirn = ang + rnd.uniform(-0.6, 0.6)
        for _ in range(steps):
            dirn += rnd.uniform(-0.7, 0.7)
            x += math.cos(dirn) * seg * rnd.uniform(0.4, 1.5)
            y += math.sin(dirn) * seg * rnd.uniform(0.4, 1.5)
            pts.append((x, y))
        for pw, al in ((width * 3, 46), (width, 150)):
            d.line(pts, fill=colour + (al,), width=int(pw), joint="curve")
    core = lay.filter(ImageFilter.GaussianBlur(width * 1.6))
    glow = lay.filter(ImageFilter.GaussianBlur(width * 7))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.alpha_composite(glow)
    out.alpha_composite(core)
    return out


def embers(size, seed=1, n=320, hot=(255, 210, 150), red=(226, 54, 26)):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x = rnd.uniform(0, w)
        y = rnd.uniform(h * 0.05, h)
        r = rnd.uniform(1.0, 5.2) * (2.0 if rnd.random() < 0.06 else 1.0)
        c = hot if rnd.random() < 0.55 else red
        a = rnd.randint(70, 235)
        d.ellipse([x - r, y - r, x + r, y + r], fill=c + (a,))
    core = lay.filter(ImageFilter.GaussianBlur(1.2))
    glow = lay.filter(ImageFilter.GaussianBlur(9))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.alpha_composite(glow)
    out.alpha_composite(core)
    return out


def rim_light(im, mask, colour=(255, 96, 40), spread=9, strength=0.85):
    """obwódka wokół sylwetki — energia na krawędzi"""
    inner = mask.filter(ImageFilter.MinFilter(spread * 2 + 1))
    edge = ImageChops.subtract(mask, inner).filter(ImageFilter.GaussianBlur(spread))
    a = np.asarray(edge, dtype=np.float32) / 255.0 * strength
    rgb = np.zeros_like(np.asarray(im, dtype=np.float32))
    for i, c in enumerate(colour):
        rgb[..., i] = c
    glow = Image.fromarray(np.clip(rgb * a[..., None], 0, 255).astype("uint8"))
    return ImageChops.screen(im, glow)


def starburst(size, seed=1, n=22, colour=(255, 96, 40), alpha=60, cx=0.5, cy=0.44):
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(n):
        ang = rnd.uniform(0, math.tau)
        ln = min(w, h) * rnd.uniform(0.28, 0.75)
        wid = rnd.uniform(6, 26)
        x0, y0 = w * cx, h * cy
        x1, y1 = x0 + math.cos(ang) * ln, y0 + math.sin(ang) * ln
        nx, ny = -math.sin(ang) * wid, math.cos(ang) * wid
        d.polygon([(x0, y0), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny)],
                  fill=colour + (rnd.randint(int(alpha * .3), alpha),))
    return lay.filter(ImageFilter.GaussianBlur(18))


def screen_rgba(base, lay, opacity=1.0):
    """warstwa emisyjna: ekran na bazie (świeci, nie przyciemnia)"""
    if opacity < 1.0:
        a = np.asarray(lay, dtype=np.float32)
        a[..., 3] *= opacity
        lay = Image.fromarray(a.astype("uint8"), "RGBA")
    black = Image.new("RGBA", base.size, (0, 0, 0, 255))
    flat = Image.alpha_composite(black, lay).convert("RGB")
    return ImageChops.screen(base, flat)


def long_arcs(size, seed=1, n=5, colour=(255, 186, 130), core=(255, 248, 232), width=5):
    """długie wyładowania przecinające kadr"""
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        side = rnd.choice(["l", "r", "t", "b"])
        if side == "l":
            x, y = -40, rnd.uniform(h * .1, h * .9); tx, ty = w * rnd.uniform(.55, 1.05), rnd.uniform(0, h)
        elif side == "r":
            x, y = w + 40, rnd.uniform(h * .1, h * .9); tx, ty = w * rnd.uniform(-.05, .45), rnd.uniform(0, h)
        elif side == "t":
            x, y = rnd.uniform(w * .1, w * .9), -40; tx, ty = rnd.uniform(0, w), h * rnd.uniform(.5, 1.05)
        else:
            x, y = rnd.uniform(w * .1, w * .9), h + 40; tx, ty = rnd.uniform(0, w), h * rnd.uniform(-.05, .5)
        steps = rnd.randint(9, 16)
        pts = [(x, y)]
        for i in range(1, steps + 1):
            t = i / steps
            jx = rnd.uniform(-38, 38) * (1 - abs(t - .5))
            jy = rnd.uniform(-38, 38) * (1 - abs(t - .5))
            pts.append((x + (tx - x) * t + jx, y + (ty - y) * t + jy))
        d.line(pts, fill=colour + (120,), width=width * 4, joint="curve")
        d.line(pts, fill=colour + (200,), width=width, joint="curve")
        d.line(pts, fill=core + (235,), width=max(1, width // 3), joint="curve")
    glow = lay.filter(ImageFilter.GaussianBlur(width * 6))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.alpha_composite(glow)
    out.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.4)))
    return out


def halo(size, centre, radii, colour=(255, 120, 60), width=26, alpha=120):
    w, h = size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([centre[0] - radii[0], centre[1] - radii[1], centre[0] + radii[0], centre[1] + radii[1]],
              outline=colour + (alpha,), width=width)
    return lay.filter(ImageFilter.GaussianBlur(width))


def bloom(im, radius=120, strength=0.45, thresh=178):
    a = np.asarray(im, dtype=np.float32)
    mask = np.clip((a.mean(axis=2) - thresh) / (255 - thresh), 0, 1)[..., None]
    hi = Image.fromarray((a * mask).astype("uint8")).filter(ImageFilter.GaussianBlur(radius))
    return Image.blend(im, ImageChops.screen(im, hi), strength)


# ─────────── plansza ───────────

def energy_wall(title, tag, photo, second=None, seed=1, anchor=0.28, layout="center",
                title_size=250, smoke_boost=1.0):
    base = Image.new("RGB", (W, H), INK)

    # tło: rozmyta hala + ciemność
    bg = cover(photo, W, H, anchor).filter(ImageFilter.GaussianBlur(54))
    arr = np.asarray(bg, dtype=np.float32) * 0.34
    arr[..., 0] *= 1.15
    base.paste(Image.fromarray(np.clip(arr, 0, 255).astype("uint8")), (0, 0))

    # dym — trzy warstwy
    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed, (168, 170, 180), int(120 * smoke_boost)))
    base.alpha_composite(smoke_layer((W, H), seed + 31, (150, 62, 48), int(95 * smoke_boost)))
    base.alpha_composite(smoke_layer((W, H), seed + 61, (86, 90, 104), int(105 * smoke_boost)))
    base = base.convert("RGB")

    # poświata energii za bohaterem
    base = base.convert("RGBA")
    base.alpha_composite(radial(W, H, (W * 0.5, H * 0.44), (W * 0.38, H * 0.62), (240, 66, 26), 225))
    base.alpha_composite(radial(W, H, (W * 0.5, H * 0.42), (W * 0.16, H * 0.30), (255, 178, 110), 205))
    base = screen_rgba(base.convert("RGB"), starburst((W, H), seed + 3, 30, (255, 96, 40), 120, 0.5, 0.44))
    base = base.convert("RGBA")

    # bohater
    if layout == "center":
        pw, ph = int(W * 0.50), int(H * 0.94)
        pim = cover(photo, pw, ph, anchor)
        m = ellipse_mask((pw, ph), (pw * .5, ph * .48), (pw * .50, ph * .46), 0.70)
        pos = ((W - pw) // 2, int(H * 0.04))
    elif layout == "left":
        pw, ph = int(W * 0.56), H
        pim = cover(photo, pw, ph, anchor)
        m = ellipse_mask((pw, ph), (pw * .44, ph * .48), (pw * .56, ph * .48), 0.74)
        pos = (0, 0)
    else:
        pw, ph = int(W * 0.56), H
        pim = cover(photo, pw, ph, anchor)
        m = ellipse_mask((pw, ph), (pw * .56, ph * .48), (pw * .56, ph * .48), 0.74)
        pos = (W - pw, 0)

    pim = grade(pim, 1.30, 0)
    pim = rim_light(pim, m, (255, 112, 48), 12, 1.0)
    pim = bloom(pim, 30, 0.22, 165)
    base.paste(pim, pos, m)

    # drugi kadr — duch w energii
    if second is not None:
        sw_, sh_ = int(W * 0.30), int(H * 0.74)
        s2 = grade(cover(second, sw_, sh_, 0.30), 1.1, 0)
        m2 = ellipse_mask((sw_, sh_), (sw_ * .5, sh_ * .5), (sw_ * .48, sh_ * .54), 0.95)
        a2 = np.asarray(s2, dtype=np.float32)
        al = np.asarray(m2, dtype=np.float32) * 0.22
        tmp = Image.new("RGBA", (sw_, sh_))
        tmp.paste(s2, (0, 0))
        tmp.putalpha(Image.fromarray(al.astype("uint8")))
        px = int(W * 0.66) if layout != "right" else int(W * 0.04)
        base = base.convert("RGBA")
        base.alpha_composite(tmp, (px, int(H * 0.12)))
        base = base.convert("RGB")

    # energia: rozbłysk, łuki, iskry, dym — wszystko ekranem
    base = base.convert("RGB")
    base = screen_rgba(base, starburst((W, H), seed + 3, 34, (255, 108, 48), 70, 0.5, 0.42), 0.55)
    base = screen_rgba(base, arcs((W, H), seed + 7, 10, (255, 148, 70), 7), 1.0)
    base = screen_rgba(base, arcs((W, H), seed + 23, 6, (255, 240, 214), 4), 1.0)
    base = screen_rgba(base, halo((W, H), (W * .5, H * .40), (W * .21, H * .35), (255, 110, 50), 34, 120), 0.85)
    base = screen_rgba(base, starburst((W, H), seed + 19, 40, (255, 84, 34), 62, 0.5, 0.40), 0.7)
    base = screen_rgba(base, embers((W, H), seed + 11, 760), 1.0)
    base = screen_rgba(base, dust((W, H), seed + 5, 520, (255, 236, 212)), 1.0)
    base = screen_rgba(base, smoke_layer((W, H), seed + 41, (255, 160, 120), 95), 0.5)
    base = screen_rgba(base, smoke_layer((W, H), seed + 53, (215, 225, 245), 80), 0.45)

    base = screen_rgba(base, radial(W, H, (W * 0.5, H * 1.02), (W * 0.55, H * 0.42), (226, 40, 22), 165), 0.9)
    base = bloom(base, 150, 0.62, 150)
    base = bloom(base, 46, 0.35, 120)

    a = np.asarray(base, dtype=np.float32) / 255.0
    a = np.clip((a - 0.055) / 0.945, 0, 1) ** 1.06
    a = (a - 0.5) * 1.12 + 0.5
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * .60)) ** 2 + ((yy - H / 2) / (H * .60)) ** 2)
    vig = np.clip(1 - 0.72 * np.clip(d ** 1.5, 0, 1), 0, 1)[..., None]
    base = Image.fromarray(np.clip(a * vig * 255, 0, 255).astype("uint8"))

    band = bottom_mask((W, H), 0.34)
    base.paste(Image.new("RGB", (W, H), (8, 7, 7)), (0, 0), band)

    d = ImageDraw.Draw(base)
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    scd = ImageDraw.Draw(scrim)
    for r in range(620, 0, -8):
        al = int(158 * max(0.0, 1 - r / 620) ** 1.5)
        scd.ellipse([W // 2 - r, 250 - r * 0.72, W // 2 + r, 250 + r * 0.72], fill=(6, 6, 7, al))
    base.paste(Image.new("RGB", (W, H), (6, 6, 7)), (0, 0), scrim.split()[3])

    logo_size = 460
    put_logo(base, logo_size, ((W - logo_size) // 2, 70))
    d = ImageDraw.Draw(base)
    f_sub = font(F_ANT, 44)
    tw = sum(d.textlength(c, font=f_sub) for c in "FIGHT TEAM") + 16 * 8
    spaced_text(d, ((W - tw) // 2, 70 + logo_size + 46), "FIGHT TEAM", f_sub, CREAM, 16)

    f_t = fit_font(d, title, F_ANT, title_size, 12, W - 420)
    tw = sum(d.textlength(c, font=f_t) for c in title) + 12 * (len(title) - 1)
    ty = H - 386
    d.rectangle([(W - 150) // 2, ty - 34, (W + 150) // 2, ty - 26], fill=RED)
    spaced_text(d, ((W - tw) // 2, ty), title, f_t, CREAM, 12, shadow=(7, 7, (0, 0, 0)))
    f_s2 = font(F_ANT, 34)
    tw2 = sum(d.textlength(c, font=f_s2) for c in tag) + 10 * (len(tag) - 1)
    spaced_text(d, ((W - tw2) // 2, H - 60), tag, f_s2, MUT, 10)

    from PIL import ImageEnhance
    base = ImageEnhance.Color(base).enhance(1.14)
    base = ImageEnhance.Contrast(base).enhance(1.05)
    return grain(base, 6, seed)


BOARDS = [
    dict(t="ENERGIA", tag="energia · dym · moc", ph=2, lay="center", anchor=0.26, seed=501, sb=1.2),
    dict(t="WALKA", tag="iskry · łuki · runda", ph=5, lay="right", anchor=0.20, seed=512),
    dict(t="CHARAKTER", tag="ogień w środku", ph=3, lay="center", anchor=0.22, seed=523, sb=1.35),
    dict(t="MOC", tag="ciśnienie · wybuch · spokój", ph=1, second=4, lay="left", anchor=0.18, seed=534),
    dict(t="RING", tag="światło · dym · publiczność", ph=2, second=1, lay="center", anchor=0.34, seed=545, sb=1.25),
    dict(t="FOKUS", tag="oddech · energia · cel", ph=4, lay="left", anchor=0.28, seed=556),
    dict(t="SIŁA", tag="ładunek · napięcie · ruch", ph=5, lay="center", anchor=0.30, seed=567, sb=1.3),
    dict(t="TEAM", tag="jeden skład · jedna energia", ph=2, second=3, lay="right", anchor=0.30, seed=578),
    dict(t="SPORT WALKI", tag="iskry · owijacze · pot", ph=1, lay="center", anchor=0.14, seed=589, sb=1.4),
    dict(t="REKSIO", tag="fight team · 2026", ph=3, second=2, lay="left", anchor=0.26, seed=600),
]


if __name__ == "__main__":
    import sys
    only = None
    if "--only" in sys.argv:
        only = int(sys.argv[sys.argv.index("--only") + 1])
    names = ["energia", "walka", "charakter", "moc", "ring", "fokus", "sila", "team", "sport_walki", "reksio"]
    for i, b in enumerate(BOARDS):
        if only and i + 1 != only:
            continue
        im = energy_wall(b["t"], b["tag"], P(b["ph"]),
                         P(b["second"]) if b.get("second") else None,
                         seed=b["seed"], anchor=b["anchor"], layout=b["lay"],
                         smoke_boost=b.get("sb", 1.0))
        out = os.path.join(HERE, "REKSIO_tapeta_energy_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
