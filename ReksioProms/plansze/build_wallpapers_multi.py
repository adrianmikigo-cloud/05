#!/usr/bin/env python3
"""TEAM REKSIO — tapety 4K: przenikanie 2–3 zdjęć (double / triple exposure)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

from build_wallpapers import (W, H, INK, RED, CREAM, LIGHT, FOTO, HERE, F_ANT, F_BANG, font,
                              cover, grade, grain, glow, put_logo, spaced_text, fit_font,
                              smoke_layer, beams, dust, ellipse_mask, bottom_mask)

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")


def feathered(photo, w, h, anchor, centre, radii, feather=0.7, mirror=False):
    im = cover(photo, w, h, anchor)
    if mirror:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = grade(im, 1.16, 2)
    m = ellipse_mask((w, h), centre, radii, feather)
    return im, m


def screen_paste(base, im, mask, opacity=0.5):
    """wklejenie ekranem — świeci, nie zabija tła"""
    lay = im.convert("RGB")
    scr = ImageChops.screen(base, lay)
    m = mask.point(lambda v: int(v * opacity))
    base.paste(scr, (0, 0), m)
    return base


def blend_paste(base, im, mask, opacity=1.0, pos=(0, 0)):
    lay = im.convert("RGBA")
    a = np.asarray(lay, dtype=np.float32)
    a[..., 3] = np.asarray(mask, dtype=np.float32) * opacity
    base.alpha_composite(Image.fromarray(a.astype("uint8"), "RGBA"), pos)
    return base


def multi_wallpaper(photos, title, tag, seed, layout="stack", title_size=240, logo_size=460):
    """photos: lista 2–3 zdjęć"""
    base = Image.new("RGB", (W, H), INK)

    # tło hali: rozmyte pierwsze zdjęcie
    bg = cover(photos[0], W, H, 0.3).filter(ImageFilter.GaussianBlur(48))
    arr = np.asarray(bg, dtype=np.float32) * 0.42
    arr[..., 0] *= 1.10
    base.paste(Image.fromarray(np.clip(arr, 0, 255).astype("uint8")), (0, 0))

    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed, (176, 182, 194), 105))
    base.alpha_composite(beams((W, H), seed + 3, (255, 208, 160), 4, 58))
    base = base.convert("RGB")

    if layout == "stack":
        # 3 ekspozycje w jednym kadrze, przesunięte i rozjaśnione ekranem
        pw, ph = int(W * 0.50), int(H * 0.92)
        main, m1 = feathered(photos[0], pw, ph, 0.26, (pw * .50, ph * .46), (pw * .54, ph * .58), 0.66)
        base.paste(main, ((W - pw) // 2, int(H * 0.05)), m1)
        if len(photos) > 1:
            g2, m2 = feathered(photos[1], pw, ph, 0.34, (pw * .50, ph * .48), (pw * .52, ph * .56), 0.85, mirror=True)
            scr = ImageChops.screen(base, g2)
            base.paste(scr, (int(W * 0.10), int(H * 0.02)), m2.point(lambda v: int(v * 0.42)))
        if len(photos) > 2:
            g3, m3 = feathered(photos[2], pw, ph, 0.28, (pw * .50, ph * .50), (pw * .50, ph * .55), 0.9)
            scr = ImageChops.screen(base, g3)
            base.paste(scr, (int(W * 0.40), int(H * 0.06)), m3.point(lambda v: int(v * 0.30)))

    elif layout == "duo":
        # dwa zdjęcia, każde na swojej połowie, przenikanie w środku
        pw, ph = int(W * 0.62), H
        left, ml = feathered(photos[0], pw, ph, 0.26, (pw * .46, ph * .46), (pw * .58, ph * .62), 0.85)
        grad_l = Image.new("L", (pw, ph), 0)
        gd = ImageDraw.Draw(grad_l)
        for x in range(pw):
            gd.line([(x, 0), (x, ph)], fill=int(255 * max(0.0, min(1.0, (pw - x) / (pw * 0.42)))))
        base.paste(left, (0, 0), ImageChops.multiply(ml, grad_l))
        right, mr = feathered(photos[1], pw, ph, 0.30, (pw * .54, ph * .46), (pw * .58, ph * .62), 0.85, mirror=True)
        grad_r = Image.new("L", (pw, ph), 0)
        gr = ImageDraw.Draw(grad_r)
        for x in range(pw):
            gr.line([(x, 0), (x, ph)], fill=int(255 * max(0.0, min(1.0, x / (pw * 0.42)))))
        base.paste(right, (W - pw, 0), ImageChops.multiply(mr, grad_r))
        if len(photos) > 2:
            pw3, ph3 = int(W * 0.34), int(H * 0.72)
            g3, m3 = feathered(photos[2], pw3, ph3, 0.30, (pw3 * .5, ph3 * .5), (pw3 * .5, ph3 * .55), 0.95)
            scr = ImageChops.screen(base, g3)
            base.paste(scr, ((W - pw3) // 2, int(H * 0.10)), m3.point(lambda v: int(v * 0.34)))

    else:  # "wide" — szeroka kompozycja: 3 zdjęcia w pasach po skosie
        pw, ph = int(W * 0.44), int(H * 0.95)
        main, m1 = feathered(photos[0], pw, ph, 0.24, (pw * .5, ph * .45), (pw * .55, ph * .6), 0.7)
        base.paste(main, (int(W * 0.30), int(H * 0.03)), m1)
        if len(photos) > 1:
            g2, m2 = feathered(photos[1], pw, ph, 0.32, (pw * .5, ph * .5), (pw * .55, ph * .6), 0.9, mirror=True)
            scr = ImageChops.screen(base, g2)
            base.paste(scr, (int(W * 0.02), int(H * 0.05)), m2.point(lambda v: int(v * 0.38)))
        if len(photos) > 2:
            g3, m3 = feathered(photos[2], pw, ph, 0.26, (pw * .5, ph * .5), (pw * .55, ph * .6), 0.95)
            scr = ImageChops.screen(base, g3)
            base.paste(scr, (int(W * 0.56), int(H * 0.07)), m3.point(lambda v: int(v * 0.34)))

    # atmosfera
    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed + 17, (188, 192, 202), 85))
    base.alpha_composite(dust((W, H), seed + 5, 420))
    base = base.convert("RGB")
    base = glow(base, 110, 0.30)

    a = np.asarray(base, dtype=np.float32) / 255.0
    a = (a - 0.5) * 1.10 + 0.5
    a[..., 0] *= 1.03
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
    vig = np.clip(1 - 0.78 * np.clip(d ** 1.5, 0, 1), 0, 1)[..., None]
    base = Image.fromarray(np.clip(a * vig * 255, 0, 255).astype("uint8"))

    band = bottom_mask((W, H), 0.34)
    base.paste(Image.new("RGB", (W, H), (8, 7, 7)), (0, 0), band)

    d = ImageDraw.Draw(base)
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    scd = ImageDraw.Draw(scrim)
    for r in range(560, 0, -8):
        al = int(105 * (1 - r / 560) ** 1.6)
        scd.ellipse([W // 2 - r, 260 - r * 0.75, W // 2 + r, 260 + r * 0.75], fill=(6, 6, 7, al))
    base.paste(Image.new("RGB", (W, H), (6, 6, 7)), (0, 0), scrim.split()[3])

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
    spaced_text(d, ((W - tw2) // 2, H - 60), tag, f_s2, (214, 206, 192), 10)

    return grain(base, 5, seed)


BOARDS = [
    dict(f=[2, 5], lay="stack", title="DWIE WARSTWY", tag="PRZENIKANIE DWÓCH ZDJĘĆ", seed=201),
    dict(f=[5, 1], lay="stack", title="ECHO", tag="TEN SAM CZŁOWIEK · INNY KADR", seed=212),
    dict(f=[3, 4], lay="duo", title="PROFIL", tag="DWA UJĘCIA · JEDNA TWARZ", seed=223),
    dict(f=[1, 2, 5], lay="wide", title="TRZY KADRY", tag="POTRÓJNA EKSPOZYCJA", seed=234),
    dict(f=[4, 3], lay="duo", title="ODDECH", tag="CISZA PRZED RUNDĄ", seed=245),
    dict(f=[2, 1, 3], lay="stack", title="WARSTWY", tag="SIŁA · TATUAŻ · CHARAKTER", seed=256),
    dict(f=[5, 2], lay="duo", title="BLIZNA", tag="ŚLADY ZOSTAJĄ NA SKÓRZE", seed=267),
    dict(f=[1, 4, 5], lay="wide", title="JEDEN CZŁOWIEK", tag="TRZY ZDJĘCIA · JEDNA HISTORIA", seed=278),
    dict(f=[3, 1], lay="stack", title="POWTÓRZENIE", tag="SERIA · RUNDA · EFEKT", seed=289),
    dict(f=[2, 3, 4], lay="wide", title="REKSIO", tag="FIGHT TEAM · KOLEKCJA 2026", seed=300),
]


if __name__ == "__main__":
    names = ["dwie_warstwy", "echo", "profil", "trzy_kadry", "oddech",
             "warstwy", "blizna", "jeden_czlowiek", "powtorzenie", "reksio"]
    for i, b in enumerate(BOARDS):
        im = multi_wallpaper([P(n) for n in b["f"]], b["title"], b["tag"], b["seed"], layout=b["lay"])
        out = os.path.join(HERE, "REKSIO_tapeta_multi_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
