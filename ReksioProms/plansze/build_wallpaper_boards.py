#!/usr/bin/env python3
"""TEAM REKSIO — tapety 4K w formie plansz: wiele kadrów, czerń + czerwone akcenty."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops

from build_wallpapers import (W, H, INK, RED, CREAM, LIGHT, FOTO, HERE, F_ANT, F_BANG, font,
                              cover, grade, grain, glow, put_logo, spaced_text, fit_font,
                              smoke_layer, dust)

P = lambda n: Image.open(os.path.join(FOTO, "p%02d.jpg" % n)).convert("RGB")

MUT = (150, 142, 128)
FRAME = (86, 78, 70)


# ─────────── obróbki ───────────

def bw(im, contrast=1.22):
    g = ImageOps.grayscale(im)
    g = ImageOps.autocontrast(g, cutoff=1)
    a = np.asarray(g, dtype=np.float32) / 255.0
    a = np.clip((a - 0.5) * contrast + 0.5, 0, 1)
    return Image.fromarray((a * 255).astype("uint8")).convert("RGB")


def red_accent(im, col=(214, 28, 28)):
    """czarno-białe zdjęcie, ale mocno czerwone elementy (owijacze) zostają czerwone"""
    hsv = np.asarray(im.convert("HSV"), dtype=np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    is_red = (((h < 13) | (h > 245)) & (s > 168) & (v > 50)).astype(np.float32)
    m0 = Image.fromarray((is_red * 255).astype("uint8"))
    m0 = m0.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3))
    m = (np.asarray(m0, dtype=np.float32) / 255.0)[..., None]
    gimg = np.asarray(bw(im), dtype=np.float32)
    mixed = gimg * (1 - m) + np.array(col, dtype=np.float32) * m
    return Image.fromarray(np.clip(mixed, 0, 255).astype("uint8"))


def duo_red(im):
    g = np.asarray(ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1), dtype=np.float32) / 255.0
    dark = np.array((10, 8, 8), dtype=np.float32)
    light = np.array((214, 96, 74), dtype=np.float32)
    gi = g[..., None]
    return Image.fromarray(np.clip(dark + (light - dark) * (gi ** 0.95), 0, 255).astype("uint8"))


MODES = {"color": lambda im: grade(im, 1.16, 2),
         "bw": bw,
         "red": red_accent,
         "duo": duo_red}


def crop_of(im, w, h, focus="face"):
    """kadr z jednego zdjęcia — różne wycinki dają różne 'ujęcia'"""
    ratio = w / h
    iw, ih = im.size
    if focus == "face":
        cw = int(ih * 0.46 * ratio) if ratio < 1 else int(iw * 0.72)
        cw = min(cw, iw)
        ch = int(cw / ratio)
        x = (iw - cw) // 2
        y = int(ih * 0.10)
    elif focus == "torso":
        cw = min(iw, int(ih * 0.62 * ratio)) if ratio < 1 else iw
        ch = int(cw / ratio)
        x = (iw - cw) // 2
        y = int(ih * 0.28)
    elif focus == "detail":
        cw = int(min(iw, ih) * 0.55)
        ch = int(cw / ratio)
        x = int(iw * 0.30)
        y = int(ih * 0.22)
    elif focus == "wide":
        cw = iw
        ch = int(cw / ratio)
        x = 0
        y = int(ih * 0.18)
    else:  # all
        cw, ch = iw, ih
        x, y = 0, 0
    ch = min(ch, ih)
    cw = int(ch * ratio)
    cw = min(cw, iw)
    x = max(0, min(x, iw - cw))
    y = max(0, min(y, ih - ch))
    crop = im.crop((x, y, x + cw, y + ch))
    return crop.resize((w, h), Image.LANCZOS)


# ─────────── plansza ───────────

def panel(base, rect, photo, focus, mode, caption="", label=""):
    x, y, w, h = rect
    im = MODES[mode](crop_of(photo, w, h, focus))
    im = glow(im, 40, 0.12)
    base.paste(im, (x, y))
    d = ImageDraw.Draw(base)
    d.rectangle([x, y, x + w, y + h], outline=FRAME, width=3)
    d.rectangle([x, y, x + 54, y + 6], fill=RED)
    d.rectangle([x, y, x + 6, y + 54], fill=RED)
    if (x // 100 + y // 100) % 2 == 0:
        d.rectangle([x + w - 6, y, x + w, y + h], fill=RED)
    # pasek podpisów wewnątrz kadru
    strip = 44
    sh = Image.new("RGB", (w, strip), (8, 7, 7))
    base.paste(Image.blend(sh, base.crop((x, y + h - strip, x + w, y + h)), 0.28), (x, y + h - strip))
    d = ImageDraw.Draw(base)
    if caption:
        d.text((x + 14, y + h - strip + 11), caption, font=font(F_ANT, 22), fill=(228, 220, 206))
    if label:
        f2 = font(F_BANG, 30)
        tw = d.textlength(label, font=f2)
        d.text((x + w - tw - 12, y + h - strip + 6), label, font=f2, fill=RED)
    return base


LAYOUTS = {
    # hero + kolumna po prawej
    "hero": [("hero", 150, 250, 2280, 1600), ("s", 2454, 250, 1236, 512),
             ("s", 2454, 792, 1236, 512), ("s", 2454, 1334, 1236, 516)],
    # mozaika 2 + 1 + 2
    "mosaic": [("m", 150, 250, 1140, 790), ("m", 1314, 250, 1140, 790), ("m", 2478, 250, 1212, 790),
               ("m", 150, 1074, 1730, 776), ("m", 1904, 1074, 1786, 776)],
    # 3 pasy poziome
    "rows": [("w", 150, 250, 3540, 592), ("w", 150, 874, 3540, 520), ("w", 150, 1426, 3540, 424)],
    # 4 kolumny
    "cols": [("c", 150, 250, 840, 1600), ("c", 1020, 250, 840, 1600),
             ("c", 1890, 250, 840, 1600), ("c", 2760, 250, 930, 1600)],
    # duży kwadrat + pasek
    "square": [("m", 150, 250, 1560, 1090), ("m", 1734, 250, 1090, 528), ("m", 2848, 250, 842, 528),
               ("m", 1734, 802, 990, 538), ("m", 2748, 802, 942, 538),
               ("w", 150, 1374, 3540, 476)],
}

FOCI = ["face", "torso", "detail", "face", "torso", "face"]


def board(idx, title, tag, photos, lay, seed, modes=None):
    base = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(base)
    for x in range(0, W, 48):
        d.line([(x, 0), (x, H)], fill=(22, 19, 18))
    for y in range(0, H, 48):
        d.line([(0, y), (W, y)], fill=(22, 19, 18))

    base = base.convert("RGBA")
    base.alpha_composite(smoke_layer((W, H), seed, (150, 156, 168), 70))
    base.alpha_composite(dust((W, H), seed + 3, 300))
    base = base.convert("RGB")

    # nagłówek
    put_logo(base, 150, (150, 60))
    d = ImageDraw.Draw(base)
    d.text((330, 62), title, font=font(F_BANG, 84), fill=CREAM)
    d.text((334, 156), tag.upper(), font=font(F_ANT, 24), fill=RED)
    d.line([(150, 226), (W - 150, 226)], fill=RED, width=5)
    lab = "PLANSZA %02d / 10" % idx
    d.text((W - 150 - d.textlength(lab, font=font(F_ANT, 26)), 78), lab, font=font(F_ANT, 26), fill=CREAM)
    d.text((W - 150 - d.textlength("TAPETA 4K · 3840 × 2160", font=font(F_ANT, 22)), 116),
           "TAPETA 4K · 3840 × 2160", font=font(F_ANT, 22), fill=MUT)

    spec = LAYOUTS[lay]
    n = len(spec)
    used_modes = modes or (["red", "bw", "color", "red", "duo", "bw"][:n])
    for i, (kind, x, y, w, h) in enumerate(spec):
        ph = photos[i % len(photos)]
        focus = FOCI[(i + idx) % len(FOCI)] if kind != "w" else "wide"
        mode = used_modes[i % len(used_modes)]
        cap = ["KADR 01 · TWARZ", "KADR 02 · TORS", "KADR 03 · DETAL", "KADR 04 · PROFIL",
               "KADR 05 · CAŁOŚĆ", "KADR 06 · RING"][i]
        panel(base, (x, y, w, h), ph, focus, mode, cap, "%02d" % (i + 1))

    # stopka
    d = ImageDraw.Draw(base)
    d.line([(150, H - 92), (W - 150, H - 92)], fill=FRAME, width=2)
    d.text((150, H - 70), "REKSIO FIGHT TEAM · 2026 · CZERŃ + CZERWONY AKCENT · ZDJĘCIA Z SESJI",
           font=font(F_ANT, 24), fill=MUT)
    d.text((W - 150 - d.textlength("FS-2026 / %02d" % idx, font=font(F_ANT, 24)), H - 70),
           "FS-2026 / %02d" % idx, font=font(F_ANT, 24), fill=RED)
    return grain(base, 5, seed)


BOARDS = [
    dict(t="SIŁA", tag="siła · moc · charakter", lay="hero", ph=[2, 5, 3, 1], modes=["color", "red", "bw", "red"]),
    dict(t="WALKA", tag="walka · runda · dystans", lay="mosaic", ph=[5, 2, 1, 3, 4], modes=["red", "bw", "color", "red", "duo"]),
    dict(t="CHARAKTER", tag="twarz · prawda · bez retuszu", lay="rows", ph=[3, 4, 1], modes=["red", "bw", "color"]),
    dict(t="KADRY", tag="cztery ujęcia · jeden człowiek", lay="cols", ph=[1, 2, 5, 3], modes=["bw", "red", "color", "red"]),
    dict(t="FOKUS", tag="oddech · cisza · cel", lay="square", ph=[4, 3, 1, 2, 5, 5], modes=["bw", "color", "red", "bw", "duo", "red"]),
    dict(t="RING", tag="światło · publiczność · pot", lay="hero", ph=[2, 1, 4, 5], modes=["red", "bw", "red", "color"]),
    dict(t="MOC", tag="masa · spokój · forma", lay="mosaic", ph=[5, 4, 2, 1, 3], modes=["bw", "red", "color", "red", "bw"]),
    dict(t="TEAM", tag="jeden skład · jedna marka", lay="cols", ph=[2, 3, 4, 1], modes=["color", "red", "bw", "red"]),
    dict(t="SPORT WALKI", tag="praca · owijacze · tatuaż", lay="square", ph=[1, 2, 5, 3, 4, 2], modes=["red", "bw", "color", "red", "bw", "duo"]),
    dict(t="REKSIO 2026", tag="kolekcja · marka · logo", lay="rows", ph=[2, 5, 3], modes=["color", "red", "bw"]),
]


if __name__ == "__main__":
    names = ["sila", "walka", "charakter", "kadry", "fokus", "ring", "moc", "team", "sport_walki", "reksio2026"]
    for i, b in enumerate(BOARDS):
        im = board(i + 1, b["t"], b["tag"], [P(n) for n in b["ph"]], b["lay"], 400 + i * 7, b["modes"])
        out = os.path.join(HERE, "REKSIO_tapeta_plansza_%02d_%s_4K.jpg" % (i + 1, names[i]))
        im.save(out, quality=93, subsampling=0)
        print(i + 1, out)
