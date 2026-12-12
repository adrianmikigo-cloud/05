#!/usr/bin/env python3
"""TEAM REKSIO — kolekcja bluz: 10 plansz 4K, postać w całej sylwetce, logo na odzieży."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "_src_bluzy")
LDIR = os.path.join(HERE, "_src_logo")
FDIR = os.path.join(HERE, "_src_fonts")
F_BANG = os.path.join(FDIR, "Bangers-Regular.ttf")
F_ANT = os.path.join(FDIR, "Anton-Regular.ttf")
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = lambda p, s: ImageFont.truetype(p, s)

W, H = 3840, 2160
CREAM = (242, 234, 217)
INK = (17, 15, 14)
RED = (198, 24, 27)
MUT = (150, 138, 120)

# logo: kremowa tarcza+czerwony napis (ciemne tło), czarna tarcza+czerwony napis (jasne), czarna tarcza+kremowy napis (czerwone)
LIGHT = os.path.join(LDIR, "logo_light.png")
DARK = os.path.join(LDIR, "logo_rgba.png")
CTEXT = os.path.join(LDIR, "logo_cream_text.png")

# ręczne poprawki pozycji nadruku: (cx/w, cy/h, szerokość/h)
CH = {
    "f03_crewneck.png": (0.507, 0.348, 0.125),
    "f06_sleeveless_hoodie.png": (0.512, 0.282, 0.076),
    "f07_hood_up.png": (0.512, 0.345, 0.125),
}

BLUZY = [
    dict(cols=[('#17171A', 'CZARNY'), ('#5A5A5F', 'GRAFIT'), ('#B79E7C', 'PIASEK'), ('#7B1E1E', 'BORDO')], f="f01_classic_hoodie", name="HOODIE CLASSIC", sub="BLUZA Z KAPTUREM · CZARNA",
         copy="UNIFORM, KTÓRY NIE PYTA O PLAN.", sp=("400 G", "3 KOLORY", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 12 CM"),
    dict(cols=[('#2B2B30', 'GRAFIT'), ('#17171A', 'CZARNY'), ('#8C8C90', 'MELANZ'), ('#1F3A4D', 'GRANAT')], f="f02_zip_hoodie", name="ZIP HOODIE", sub="ROZPINANA · GRAFIT",
         copy="ROZPINASZ, GDY ROBOTA SIĘ SKOŃCZY.", sp=("380 G", "SUWAK YKK", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 11 CM"),
    dict(cols=[('#EFE5CF', 'OWSIANA'), ('#C9BFA8', 'SAND'), ('#3A3A3E', 'GRAFIT'), ('#8C1012', 'CZERWONY')], f="f03_crewneck", name="CREWNECK", sub="BLUZA OKRĄGŁA · OWSIANA",
         copy="MIĘKKA SPRAWA. DOSŁOWNIE.", sp=("420 G", "3 KOLORY", "S–XXL"), lg=DARK,
         det="PRINT NA PIERSI · 13 CM"),
    dict(cols=[('#17171A', 'CZARNY'), ('#3B3B40', 'GRAFIT'), ('#EFE5CF', 'KREM'), ('#8C1012', 'CZERWONY')], f="f04_oversize_hoodie", name="OVERSIZE HOODIE", sub="BLUZA BOXY · CZARNA",
         copy="PLACE NA BARKACH. ZERO WYMÓWEK.", sp=("450 G", "DROP SHOULDER", "M–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 13 CM"),
    dict(cols=[('#9A9A9E', 'MELANZ'), ('#4C4C50', 'GRAFIT'), ('#EFE5CF', 'KREM'), ('#17171A', 'CZARNY')], f="f05_heavy_hoodie", name="HEAVYWEIGHT", sub="BLUZA CIĘŻKA · MELANŻ",
         copy="CIĘŻAR, KTÓRY SIĘ NOSI LEKKO.", sp=("480 G", "2 KOLORY", "S–XXL"), lg=DARK,
         det="PRINT NA PIERSI · 12 CM"),
    dict(cols=[('#17171A', 'CZARNY'), ('#3B3B40', 'GRAFIT'), ('#8C1012', 'CZERWONY')], f="f06_sleeveless_hoodie", name="SLEEVELESS", sub="BLUZA BEZ RĘKAWÓW · CZARNA",
         copy="NA TRENING I NA MIASTO.", sp=("BEZ RĘKAWÓW", "2 KOLORY", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 10 CM"),
    dict(cols=[('#17171A', 'CZARNY'), ('#2E2E33', 'GRAFIT'), ('#8C1012', 'CZERWONY'), ('#EFE5CF', 'KREM')], f="f07_hood_up", name="HOOD UP", sub="KAPTUR NA GŁOWĘ · CZARNA",
         copy="KAPTUR W GÓRĘ. ŚWIAT NA ZEWNĄTRZ.", sp=("400 G", "3 KOLORY", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 12 CM"),
    dict(cols=[('#8C1012', 'CZERWONY'), ('#17171A', 'CZARNY'), ('#1F3A4D', 'GRANAT'), ('#5A5A5F', 'GRAFIT')], f="f08_two_tone", name="TWO-TONE", sub="DWUKOLOROWA · CZERWONY / CZARNY",
         copy="CZERWONY NIE PYTA O POZWOLENIE.", sp=("400 G", "2 WERSJE", "S–XXL"), lg=CTEXT,
         det="PRINT NA PIERSI · 12 CM"),
    dict(cols=[('#4F5636', 'OLIVE'), ('#17171A', 'CZARNY'), ('#8C8C90', 'MELANZ'), ('#8C1012', 'CZERWONY')], f="f09_olive_hoodie", name="FIELD HOODIE", sub="BLUZA Z KANGURKĄ · OLIVE",
         copy="KIESZEŃ NA WSZYSTKO POZA WYMÓWKAMI.", sp=("430 G", "KANGURKA", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 12 CM"),
    dict(cols=[('#2B2B30', 'WASHED'), ('#4A4A4F', 'SZARY'), ('#17171A', 'CZARNY'), ('#EFE5CF', 'KREM')], f="f10_wash_sweat", name="ACID WASH", sub="BLUZA PRANA · WASHED BLACK",
         copy="KAŻDA SZTUKA INNA. TAK JAK TY.", sp=("440 G", "ACID WASH", "S–XXL"), lg=LIGHT,
         det="PRINT NA PIERSI · 12 CM"),
]


def chest_box(f):
    im = Image.open(f).convert("RGB")
    a = np.asarray(im, dtype=float)
    h, w, _ = a.shape
    n = os.path.basename(f)
    if n in CH:
        cx, cy, lw = CH[n]
        return im, w * cx, h * cy, h * lw
    corners = np.concatenate([a[:20, :20].reshape(-1, 3), a[:20, -20:].reshape(-1, 3),
                              a[-20:, :20].reshape(-1, 3), a[-20:, -20:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    m = np.sqrt(((a - bg) ** 2).sum(2)) > 60
    xs, wid = [], []
    for y in range(int(.30 * h), int(.41 * h), 6):
        idx = np.where(m[y])[0]
        if len(idx) < 5:
            continue
        splits = np.split(idx, np.where(np.diff(idx) > 15)[0] + 1)
        best = max(splits, key=len)
        if len(best) > 40:
            xs.append(best.mean()); wid.append(len(best))
    cx = float(np.median(xs)) if xs else w / 2
    cw = float(np.median(wid)) if wid else w * 0.4
    return im, cx, .345 * h, .50 * (cw * 0.62)


def print_logo(art, cx, cy, lw, path, strength=0.93):
    """wkleja logo jak nadruk: lekko przyciemnione cieniem tkaniny"""
    logo = Image.open(path).convert("RGBA")
    size = int(lw)
    lg = logo.resize((size, size), Image.LANCZOS)
    a = np.asarray(lg).astype(float)
    al = (a[..., 3:4] / 255.0) * strength
    region = art.crop((int(cx - size / 2), int(cy - size / 2), int(cx + size / 2), int(cy + size / 2)))
    reg = np.asarray(region).astype(float)
    lum = (reg[..., :3].mean(axis=2, keepdims=True) / 255.0)
    shade = 0.72 + 0.38 * lum          # nadruk łapie cienie tkaniny
    out = reg * (1 - al) + (a[..., :3] * shade) * al
    out = np.clip(out, 0, 255)
    res = Image.fromarray(out.astype("uint8"))
    art.paste(res, (int(cx - size / 2), int(cy - size / 2)))
    return art


def logo_plate(width):
    logo = Image.open(DARK).convert("RGBA")
    pad = int(width * 0.075)
    inner = width - 2 * pad
    r = inner / logo.width
    lg = logo.resize((inner, int(logo.height * r)), Image.LANCZOS)
    plate = Image.new("RGBA", (width, lg.height + 2 * pad), CREAM + (255,))
    plate.paste(lg, (pad, pad), lg)
    d = ImageDraw.Draw(plate)
    d.rectangle([0, 0, width - 1, plate.height - 1], outline=(30, 27, 24, 255), width=3)
    return plate


def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for x in words:
        t = (cur + " " + x).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = x
    if cur:
        lines.append(cur)
    return lines


def build(i, b):
    src = os.path.join(SRC, b["f"] + ".png")
    if not os.path.exists(src):
        return None
    art, cx, cy, lw = chest_box(src)
    art = print_logo(art, cx, cy, lw, b["lg"])
    crop_y = int(max(0, cy - lw * 1.35))
    crop_x = int(max(0, cx - lw * 1.35))
    detail = art.crop((crop_x, crop_y, min(art.width, int(cx + lw * 1.35)), min(art.height, int(cy + lw * 1.35))))

    sheet = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(sheet)
    # delikatna siatka
    for x in range(0, W, 48):
        d.line([(x, 0), (x, H)], fill=(26, 23, 21), width=1)
    for y in range(0, H, 48):
        d.line([(0, y), (W, y)], fill=(26, 23, 21), width=1)

    M = 130
    ph = 1880
    r = ph / art.height
    hn = art.resize((int(art.width * r), ph), Image.LANCZOS)

    # kremowy arkusz z ilustracją
    sheet.paste(CREAM, (M, 130, M + hn.width + 76, 130 + ph + 76))
    sx, sy = M + 38, 168
    sheet.paste(hn, (sx, sy))
    d.rectangle([sx - 6, sy - 6, sx + hn.width + 5, sy + ph + 5], outline=(60, 52, 44), width=3)

    tx = sx + hn.width + 150
    tw_ = W - M - tx

    plate = logo_plate(600)
    sheet.paste(plate, (tx, 150), plate)
    d = ImageDraw.Draw(sheet)

    y = 150 + plate.height + 52
    d.text((tx, y), "KOLEKCJA BLUZ · %02d/10" % (i + 1), font=font(F_ANT, 34), fill=RED)
    y += 62
    d.text((tx, y), b["sub"], font=font(F_ANT, 26), fill=MUT)
    y += 78

    fs = 200
    while d.textlength(b["name"], font=font(F_BANG, fs)) > tw_ and fs > 70:
        fs -= 6
    d.text((tx, y), b["name"], font=font(F_BANG, fs), fill=CREAM)
    y += fs * 0.94
    d.line([(tx, y), (tx + tw_, y)], fill=RED, width=7)
    y += 56

    f_cp = font(F_ANT, 50)
    for ln in wrap(d, b["copy"], f_cp, tw_)[:2]:
        d.text((tx, y), ln, font=f_cp, fill=CREAM)
        y += 62
    y += 30

    bw = (tw_ - 40) / 3
    for k, s in enumerate(b["sp"]):
        bx = tx + k * (bw + 20)
        d.rectangle([bx, y, bx + bw, y + 104], outline=(90, 82, 72), width=3)
        d.text((bx + 18, y + 18), s, font=font(F_ANT, 34), fill=CREAM)
        d.text((bx + 18, y + 66), "SPEC", font=font(F_REG, 17), fill=MUT)
    y += 150

    cta = "ZAMÓW ONLINE"
    f_cta = font(F_ANT, 40)
    cwd = d.textlength(cta, font=f_cta) + 76
    d.rectangle([tx, y, tx + cwd, y + 88], fill=RED)
    d.text((tx + 38, y + 22), cta, font=f_cta, fill=CREAM)
    d.text((tx + cwd + 30, y + 26), "reksio · kolekcja 2026", font=font(F_ANT, 32), fill=MUT)
    y += 120

    # kolory
    d.text((tx, y), "KOLORY:", font=font(F_ANT, 24), fill=MUT)
    for k, (hexcol, lab) in enumerate(b["cols"]):
        bx = tx + 130 + k * 200
        d.rectangle([bx, y - 6, bx + 72, y + 66], fill=hexcol, outline=(90, 82, 72), width=2)
        d.text((bx + 86, y + 20), lab, font=font(F_ANT, 20), fill=CREAM)

    # detal nadruku
    dsize = 380
    dx, dy = tx + tw_ - dsize, H - 330 - dsize
    dd = detail.resize((dsize, dsize), Image.LANCZOS)
    mask = Image.new("L", (dsize * 4, dsize * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, dsize * 4 - 1, dsize * 4 - 1], fill=255)
    mask = mask.resize((dsize, dsize), Image.LANCZOS)
    sheet.paste(dd, (dx, dy), mask)
    d.ellipse([dx, dy, dx + dsize, dy + dsize], outline=RED, width=8)
    d.text((dx, dy + dsize + 16), "DETAL: " + b["det"], font=font(F_ANT, 26), fill=MUT)

    d.line([(M, H - 96), (W - M, H - 96)], fill=(70, 63, 55), width=2)
    d.text((M, H - 74), "TEAM REKSIO  ·  KOLEKCJA BLUZ 2026  ·  LOGO NA ODZIEŻY  ·  4K UHD",
           font=font(F_ANT, 26), fill=MUT)
    tail = "%02d / 10" % (i + 1)
    d.text((W - M - d.textlength(tail, font=font(F_ANT, 30)), H - 78), tail, font=font(F_ANT, 30), fill=RED)

    out = os.path.join(HERE, "REKSIO_bluza_%02d_%s_4K.jpg" % (i + 1, b["f"].split("_", 1)[1]))
    sheet.save(out, quality=94, subsampling=0)
    return out


if __name__ == "__main__":
    n = 0
    for i, b in enumerate(BLUZY):
        r = build(i, b)
        print(i + 1, r or "BRAK")
        n += bool(r)
    print("gotowe:", n)
