#!/usr/bin/env python3
"""TEAM REKSIO — tapety 4K: druga seria efektów — światło i dym (god rays, reflektory, flare)."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops, ImageEnhance

from build_wallpapers import (W, H, INK, RED, CREAM, LIGHT, FOTO, HERE, F_ANT, F_BANG, font,
                              cover, grade, grain, put_logo, spaced_text, fit_font,
                              smoke_layer, dust, ellipse_mask, bottom_mask)
from build_energy_wallpapers import rim_light, bloom, radial, screen_rgba, embers

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")
MUT = (170, 164, 152)


# ─────────── światło ───────────

def god_rays(size, origin, colour=(255, 226, 186), n=16, alpha=34, spread=1.15, length=1.35):
    """snopy światła z punktu (np. lampa nad ringiem)"""
    w, h = size
    rnd = random.Random(11)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    base_ang = -math.pi / 2
    for i in range(n):
        ang = base_ang + (i / max(1, n - 1) - 0.5) * spread * math.pi
        ln = min(w, h) * length * rnd.uniform(0.9, 1.5)
        wd = rnd.uniform(0.012, 0.05)
        x0, y0 = origin
        x1, y1 = x0 + math.cos(ang) * ln, y0 + math.sin(ang) * ln
        nx, ny = -math.sin(ang), math.cos(ang)
        p1 = (x1 + nx * ln * wd, y1 + ny * ln * wd)
        p2 = (x1 - nx * ln * wd, y1 - ny * ln * wd)
        d.polygon([(x0, y0), p1, p2], fill=colour + (rnd.randint(int(alpha * .4), alpha),))
    return lay.filter(ImageFilter.GaussianBlur(46))


def spotlight(size, centre, radii, angle=(0, 0), colour=(255, 232, 198), alpha=150):
    """stożek reflektora — jasne jądro + rozmyta aureola"""
    w, h = size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx, cy = centre
    rx, ry = radii
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=colour + (alpha,))
    lay = lay.filter(ImageFilter.GaussianBlur(rx * 0.45))
    return lay


def light_streaks(size, colour=(255, 214, 170), n=3, seed=4, alpha=120):
    """poziome smugi światła (lens streak)"""
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        y = rnd.uniform(h * 0.2, h * 0.8)
        th = rnd.uniform(6, 26)
        d.rectangle([0, y - th / 2, w, y + th / 2], fill=colour + (rnd.randint(int(alpha * .4), alpha),))
    return lay.filter(ImageFilter.GaussianBlur(18))


def flare(size, origin, colour=(255, 236, 210), n=6, seed=3, alpha=120):
    """artefakty obiektywu wzdłuż osi światła"""
    w, h = size
    rnd = random.Random(seed)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx, cy = w / 2, h / 2
    for i in range(n):
        t = rnd.uniform(-0.6, 1.1)
        x = origin[0] + (cx - origin[0]) * 2 * t
        y = origin[1] + (cy - origin[1]) * 2 * t
        r = min(w, h) * rnd.uniform(0.01, 0.075)
        a = int(alpha * rnd.uniform(0.35, 1.0))
        col = colour if rnd.random() < 0.6 else (170, 205, 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))
    return lay.filter(ImageFilter.GaussianBlur(12))


def light_leak(size, side="right", colour=(255, 132, 60), alpha=150):
    w, h = size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    span = int(w * 0.26)
    for i in range(span):
        t = i / span
        a = int(alpha * (t ** 1.7))
        if side == "right":
            d.rectangle([w - span + i, 0, w - span + i + 1, h], fill=colour + (a,))
        else:
            d.rectangle([span - i, 0, span - i + 1, h], fill=colour + (a,))
    return lay.filter(ImageFilter.GaussianBlur(26))


def haze_gradient(size, colour=(140, 155, 175), alpha=90):
    """mgła: gradient od dołu + rozmyty szum"""
    w, h = size
    n = smoke_layer((w, h), 7, colour, alpha)
    return n


# ─────────── plansza ───────────

def light_wall(title, tag, photo, second=None, seed=1, anchor=0.28, layout="center",
               lights="top", palette="cool", title_size=250):
    base = Image.new("RGB", (W, H), INK)

    bg = cover(photo, W, H, anchor).filter(ImageFilter.GaussianBlur(58))
    arr = np.asarray(bg, dtype=np.float32) * 0.42
    if palette == "cool":
        arr[..., 2] *= 1.22
        arr[..., 0] *= 0.95
    base.paste(Image.fromarray(np.clip(arr, 0, 255).astype("uint8")), (0, 0))

    base = base.convert("RGBA")
    base.alpha_composite(haze_gradient((W, H), (150, 165, 185), 120))
    base.alpha_composite(haze_gradient((W, H), (120, 130, 150), 90))
    base = base.convert("RGB")

    # źródła światła
    origins = {
        "top": (W * 0.5, -H * 0.15),
        "top-left": (W * 0.10, -H * 0.10),
        "top-right": (W * 0.90, -H * 0.10),
        "side": (W * 0.94, H * 0.35),
        "side-l": (W * 0.06, H * 0.32),
        "back": (W * 0.5, H * 0.22),
    }
    org = origins.get(lights, origins["top"])
    base = screen_rgba(base, radial(W, H, org, (W * 0.42, H * 0.44), (255, 232, 198), 120), 0.9)
    base = screen_rgba(base, god_rays((W, H), org, (255, 228, 190), 20, 78, 1.25, 1.7), 1.0)
    base = screen_rgba(base, god_rays((W, H), org, (255, 246, 226), 7, 95, 0.55, 1.9), 0.9)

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

    pim = grade(pim, 1.26, 0)
    if palette == "cool":
        a = np.asarray(pim, dtype=np.float32)
        a[..., 2] *= 1.06
        a[..., 0] *= 0.98
        pim = Image.fromarray(np.clip(a, 0, 255).astype("uint8"))
    pim = rim_light(pim, m, (255, 238, 214), 14, 1.0)
    base.paste(pim, pos, m)

    if second is not None:
        sw_, sh_ = int(W * 0.28), int(H * 0.70)
        s2 = grade(cover(second, sw_, sh_, 0.30), 1.08, 0)
        m2 = ellipse_mask((sw_, sh_), (sw_ * .5, sh_ * .5), (sw_ * .46, ph * .48), 0.95)
        tmp = Image.new("RGBA", (sw_, sh_)); tmp.paste(s2, (0, 0))
        tmp.putalpha(Image.fromarray((np.asarray(m2, dtype=np.float32) * 0.20).astype("uint8")))
        base = base.convert("RGBA")
        base.alpha_composite(tmp, (int(W * 0.68) if layout != "right" else int(W * 0.04), int(H * 0.14)))
        base = base.convert("RGB")

    # światło po bohaterze
    base = screen_rgba(base, god_rays((W, H), org, (255, 232, 200), 16, 46, 1.25, 1.7), 0.55)
    base = screen_rgba(base, spotlight((W, H), (W * .5, H * .22), (W * .34, H * .34), colour=(255, 242, 218), alpha=150), 1.0)
    base = screen_rgba(base, light_streaks((W, H), (255, 220, 178), 3, seed + 5, 130), 0.75)
    base = screen_rgba(base, flare((W, H), org, (255, 240, 214), 7, seed + 9, 110), 0.8)
    base = screen_rgba(base, light_leak((W, H), "right" if layout != "right" else "left", (255, 146, 74), 130), 0.8)
    base = screen_rgba(base, haze_gradient((W, H), (210, 220, 235), 70), 0.7)
    base = screen_rgba(base, dust((W, H), seed + 5, 420, (255, 244, 226)), 0.9)

    base = bloom(base, 170, 0.55, 165)
    base = bloom(base, 46, 0.3, 130)

    a = np.asarray(base, dtype=np.float32) / 255.0 * 1.22
    a = np.clip((a - 0.035) / 0.965, 0, 1) ** 1.03
    a = (a - 0.5) * 1.10 + 0.5
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
    vig = np.clip(1 - 0.64 * np.clip(d ** 1.6, 0, 1), 0, 1)[..., None]
    base = Image.fromarray(np.clip(a * vig * 255, 0, 255).astype("uint8"))

    band = bottom_mask((W, H), 0.34)
    base.paste(Image.new("RGB", (W, H), (8, 8, 9)), (0, 0), band)

    d = ImageDraw.Draw(base)
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    scd = ImageDraw.Draw(scrim)
    for r in range(620, 0, -8):
        al = int(140 * max(0.0, 1 - r / 620) ** 1.5)
        scd.ellipse([W // 2 - r, 250 - r * 0.72, W // 2 + r, 250 + r * 0.72], fill=(6, 7, 8, al))
    base.paste(Image.new("RGB", (W, H), (6, 7, 8)), (0, 0), scrim.split()[3])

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

    base = ImageEnhance.Color(base).enhance(1.08)
    return grain(base, 6, seed)


BOARDS = [
    dict(t="ŚWIATŁO", tag="światło · dym · ring", ph=2, lay="center", lights="top", pal="cool", seed=701),
    dict(t="REFLEKTOR", tag="reflektor · kurz · cisza", ph=5, lay="right", lights="top-right", pal="warm", seed=712),
    dict(t="PROFIL", tag="boczne światło · cień", ph=3, lay="left", lights="side-l", pal="cool", seed=723),
    dict(t="ZADYMA", tag="mgła · światło wsteczne", ph=1, second=4, lay="center", lights="back", pal="cool", seed=734),
    dict(t="NOC", tag="chłodne światło · ostra krawędź", ph=4, lay="left", lights="top-left", pal="cool", seed=745),
    dict(t="RING", tag="lampy · dym · publiczność", ph=2, second=5, lay="center", lights="top", pal="warm", seed=756),
    dict(t="CICHO", tag="delikatne światło · oddech", ph=4, lay="right", lights="side", pal="cool", seed=767),
    dict(t="STAL", tag="stalowe światło · pot", ph=1, lay="center", lights="top-left", pal="cool", seed=778),
    dict(t="ZMIERZCH", tag="ciepłe światło · dym", ph=5, second=3, lay="left", lights="side", pal="warm", seed=789),
    dict(t="REKSIO", tag="światło · dym · 2026", ph=3, lay="center", lights="back", pal="warm", seed=800),
]


if __name__ == "__main__":
    import sys
    only = int(sys.argv[sys.argv.index("--only") + 1]) if "--only" in sys.argv else None
    names = ["swiatlo", "reflektor", "profil", "zadyma", "noc", "ring", "cicho", "stal", "zmierzch", "reksio"]
    for i, b in enumerate(BOARDS):
        if only and i + 1 != only:
            continue
        im = light_wall(b["t"], b["tag"], P(b["ph"]),
                        P(b["second"]) if b.get("second") else None,
                        seed=b["seed"], anchor=b.get("anchor", 0.28), layout=b["lay"],
                        lights=b["lights"], palette=b["pal"])
        out = os.path.join(HERE, "REKSIO_tapeta_light_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
