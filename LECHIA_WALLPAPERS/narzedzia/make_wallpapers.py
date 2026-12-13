#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LECHIA GDAŃSK – ULTRAS EDITION · generator 10 tapet
Montaże z ORYGINALNYCH fotografii + efekty przejść (przenikanie, miękkie krawędzie,
ukośne splity), grading, dym/światła, typografia. Robocza rozdzielczość 4K →
eksport 4K + FHD. Uruchomienie: python3 narzedzia/make_wallpapers.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAT = os.path.join(ROOT, 'materialy')
TEX = os.path.join(ROOT, 'tex')
FNT = os.path.join(ROOT, 'narzedzia', 'fonty')

W, H = 3840, 2160
RNG = np.random.default_rng(1945)

# Zweryfikowana mapa plików → treść (plansza kontaktowa)
SRC = {
    'mural': '509413222_1131609288994112_5540462022120944469_n.jpg',          # mural Lechia znaczy Polska
    'fans_scoreboard': '538513279_1188714333283607_4000921480695277849_n.jpg',  # kibice, tablica 1:0
    'tifo_pigs_dark': '539621800_1188714196616954_1949541492469541242_n.jpg',   # tifo szkielet+świnie (ciemne)
    'green_flare_up': '539651272_1188717379949969_5583700713996023290_n.jpg',   # zielona raca w górze + tłum
    'fans_green': '539756038_1188729213282119_8657664150472342617_n.jpg',       # green animals + oklaski
    'lion_banner': '539781519_1188713526617021_3300014481185060039_n.jpg',      # lew z flagą BKS LECHIA
    'pig_policja': '539790674_1188714033283637_2388872890805196290_n.jpg',      # świnia POLICJA
    'tifo_wall': '540072076_1188727909948916_5486880333301946766_n.jpg',        # tifo+transparent+mozaika
    'scarf_red': '540363422_1188717153283325_1473130730405757801_n.jpg',        # szalik TRYBUNA ZIELONA
    'tifo_day': '540455086_1188724983282542_3110762760362263194_n.jpg',         # tifo+transparent (dzień)
    'lion80': '540479314_1188728826615491_6882901866330052995_n.jpg',           # lew 80 LAT + 1945-2025
    'flares_red': '540580144_1188717263283314_5846356230695226136_n.jpg',       # czerwone race przy ogrodzeniu
    'crowd_green': '540681423_1188729179948789_1168629621639699317_n.jpg',      # tłum, oklaski, zielony dym
    'lion80_wide': '540713067_1188717479949959_4345110865834168167_n.jpg',      # cały stadion + niebo + lew
    'skeleton': '540776598_1188713986616975_8659484304653698456_n.jpg',         # czaszka w kapturze (close)
    'masks_flex': '540894012_1188728166615557_6831080130468688378_n.jpg',       # zamaskowani kibice, pięści
    'pig_ball': '541535430_1188714103283630_6421886372498877252_n.jpg',         # świnia z piłką
    'flares_night': '541781524_1188727946615579_3993358112143302132_n.jpg',     # nocne zielone race
    'logo': 'hqdefault.jpg',
}

ANTON = os.path.join(FNT, 'Anton_400Regular.ttf')
BEBAS = os.path.join(FNT, 'BebasNeue_400Regular.ttf')
OSWALD_B = os.path.join(FNT, 'Oswald_700Bold.ttf')
OSWALD_R = os.path.join(FNT, 'Oswald_400Regular.ttf')
# v4 — nowe kroje (pełne TTF z @expo-google-fonts, polskie znaki zweryfikowane)
STAAT = os.path.join(FNT, 'Staatliches_400Regular.ttf')      # stadionowy, wersaliki
TEKO = os.path.join(FNT, 'Teko_700Bold.ttf')                 # sportowy, kondensowany
TEKO_M = os.path.join(FNT, 'Teko_500Medium.ttf')
BUNGEE = os.path.join(FNT, 'Bungee_400Regular.ttf')          # szyldowy, miejski
BLACKOPS = os.path.join(FNT, 'BlackOpsOne_400Regular.ttf')   # wojskowy stencil
METAL = os.path.join(FNT, 'MetalMania_400Regular.ttf')       # metalowy logotyp
CINZEL = os.path.join(FNT, 'Cinzel_700Bold.ttf')             # klasyczny, rytowniczy
CORM = os.path.join(FNT, 'CormorantGaramond_700Bold.ttf')    # elegancki szeryfowy
ALFA = os.path.join(FNT, 'AlfaSlabOne_400Regular.ttf')       # ciężki szeryfowy


# ---------- podstawy ----------
def imread(name):
    return Image.open(os.path.join(MAT, SRC.get(name, name))).convert('RGB')


def readtex(name):
    return Image.open(os.path.join(TEX, name)).convert('RGB')


def cover(pil, w, h, fx=0.5, fy=0.5, zoom=1.0):
    s = max(w / pil.width, h / pil.height) * zoom
    nw, nh = max(w, round(pil.width * s)), max(h, round(pil.height * s))
    im = pil.resize((nw, nh), Image.LANCZOS)
    x = min(max(0, round((nw - w) * fx)), nw - w)
    y = min(max(0, round((nh - h) * fy)), nh - h)
    return im.crop((x, y, x + w, y + h))


def cover_np(name, w, h, fx=0.5, fy=0.5, zoom=1.0):
    im = imread(name) if isinstance(name, str) else name
    return np.asarray(cover(im, w, h, fx, fy, zoom), dtype=np.float32) / 255.0


def luma(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def screen(a, b):
    return 1.0 - (1.0 - a) * (1.0 - b)


def over_blend(a, b, amount=0.5):
    o = np.where(a <= 0.5, 2 * a * b, 1 - 2 * (1 - a) * (1 - b))
    return a * (1 - amount) + o * amount


def xs(w=W, h=H):
    return np.linspace(0, 1, w, dtype=np.float32)[None, :].repeat(h, 0)


def ys(w=W, h=H):
    return np.linspace(0, 1, h, dtype=np.float32)[:, None].repeat(w, 1)


XS = xs()
YS = ys()


def ramp_x(x0, x1, invert=False):
    m = np.clip((XS - x0) / max(1e-6, (x1 - x0)), 0, 1)
    return 1 - m if invert else m


def ramp_y(y0, y1, invert=False):
    m = np.clip((YS - y0) / max(1e-6, (y1 - y0)), 0, 1)
    return 1 - m if invert else m


def diag_mask(x_top, x_bot, feather=0.1):
    x_line = x_top + (x_bot - x_top) * YS
    return np.clip((XS - x_line) / feather + 0.5, 0, 1)


def radial(cx, cy, rx, ry, power=2.0):
    d = np.sqrt(((XS - cx) / rx) ** 2 + ((YS - cy) / ry) ** 2)
    return np.clip(1.0 - d, 0, 1) ** power


def comp(base, over, alpha):
    return base * (1 - alpha[..., None]) + over * alpha[..., None]


# ---------- grading / efekty ----------
def grade(a, contrast=1.1, sat=1.05, gamma=1.0, gain=(1, 1, 1), lift=(0, 0, 0),
          shadow_tint=(0, 0, 0), shadow_amt=0.0, high_tint=(0, 0, 0), high_amt=0.0):
    a = np.clip((a - 0.5) * contrast + 0.5, 0, 1) ** gamma
    a = a * np.array(gain, np.float32) + np.array(lift, np.float32)
    l = luma(a)[..., None]
    a = l + (a - l) * sat
    if shadow_amt:
        w = (1 - np.clip(luma(a), 0, 1))[..., None] ** 2
        a = a + np.array(shadow_tint, np.float32) * w * shadow_amt
    if high_amt:
        w = np.clip(luma(a), 0, 1)[..., None] ** 2
        a = a + np.array(high_tint, np.float32) * w * high_amt
    return np.clip(a, 0, 1)


def vignette(a, strength=0.5):
    d = np.sqrt(((XS - 0.5) / 0.72) ** 2 + ((YS - 0.5) / 0.62) ** 2)
    v = 1.0 - strength * np.clip((d - 0.42) / 0.75, 0, 1) ** 1.6
    return a * v[..., None]


def grain(a, amount=0.02):
    n = RNG.normal(0, amount, (H, W, 1)).astype(np.float32)
    n = np.repeat(n, 3, axis=2) + RNG.normal(0, amount * 0.5, (H, W, 3)).astype(np.float32)
    return np.clip(a + n * (1.0 - 0.5 * luma(a))[..., None], 0, 1)


def glow(a, radius=40, strength=0.35, tint=(1, 1, 1)):
    pil = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    b = np.asarray(pil.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255.0
    bright = np.clip((luma(b) - 0.45) / 0.55, 0, 1)[..., None] * b
    return screen(a, bright * np.array(tint, np.float32) * strength)


def haze(a, color, amount, mask):
    return np.clip(a + np.array(color, np.float32) * (mask * amount)[..., None], 0, 1)


def add_smoke(a, texname, opacity, mask, tint=None, flip=False):
    t = readtex(texname)
    if flip:
        t = t.transpose(Image.FLIP_LEFT_RIGHT)
    t = cover(t, W, H)
    ta = np.asarray(t, np.float32) / 255.0
    dens = np.clip(luma(ta), 0, 1) ** 1.25
    if tint:
        layer = dens[..., None] * np.array(tint, np.float32)
    else:
        layer = ta * dens[..., None]
    return screen(a, layer * (opacity * np.clip(mask, 0, 1))[..., None])


def add_flare(a, cx, cy, size, opacity, tint=(1.0, 0.95, 0.8), rot=0):
    t = readtex('flare-burst.png')
    s = int(size)
    t = t.resize((s, int(s * t.height / t.width)), Image.LANCZOS)
    if rot:
        t = t.rotate(rot, expand=True, resample=Image.BICUBIC)
    ta = np.asarray(t, np.float32) / 255.0
    layer = np.zeros((H, W, 3), np.float32)
    x0, y0 = int(cx * W - t.width / 2), int(cy * H - t.height / 2)
    sx0, sy0 = max(0, x0), max(0, y0)
    sx1, sy1 = min(W, x0 + t.width), min(H, y0 + t.height)
    if sx1 <= sx0 or sy1 <= sy0:
        return a
    layer[sy0:sy1, sx0:sx1] = ta[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0]
    layer *= np.array(tint, np.float32)
    return screen(a, layer * opacity)


def unsharp(a, radius=2, pct=0.6):
    pil = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    b = np.asarray(pil.filter(ImageFilter.UnsharpMask(radius, int(pct * 255), 3)), np.float32) / 255.0
    return b


# ---------- efekty specjalne ----------
def halftone(canvas, scale=16, strength=0.14, mask=None):
    """Raster punktowy jak w druku plakatowym — jasne punkty siatki."""
    h, w = canvas.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dots = (np.sin(xx * (2 * np.pi / scale)) * np.sin(yy * (2 * np.pi / scale)) + 1) / 2
    m = (dots ** 2) if mask is None else (dots ** 2) * mask
    return np.clip(canvas + (m * strength)[..., None], 0, 1)


def riso_shift(canvas, px=7, amount=0.32):
    """Przesunięcie kanałów — podwójny obraz jak w druku risograficznym."""
    out = canvas.copy()
    out[..., 0] = np.clip(out[..., 0] + np.roll(canvas[..., 0], px, axis=1) * amount, 0, 1)
    out[..., 2] = np.clip(out[..., 2] + np.roll(canvas[..., 2], -px, axis=1) * amount * 0.7, 0, 1)
    return out


def light_leak(canvas, x=0.9, y=0.1, size=0.45, col=(1.0, 0.52, 0.22), strength=0.4):
    """Ciepły wyciek światła (light leak) z okolic (x, y) w ułamkach kadru."""
    h, w = canvas.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx / w - x) ** 2 + ((yy / h - y) * 0.6) ** 2)
    g = np.clip(1 - d / size, 0, 1) ** 2
    return screen(canvas, np.array(col, np.float32)[None, None, :] * (g * strength)[..., None])


def particles(canvas, n=150, seed=7, col=(0.55, 1.0, 0.7), rmin=2.0, rmax=10.0, strength=0.85):
    """Dryfujące iskry i drobiny światła."""
    rng = np.random.default_rng(seed)
    h, w = canvas.shape[:2]
    layer = np.zeros_like(canvas)
    for _ in range(n):
        x = int(rng.integers(0, w)); y = int(rng.integers(0, h))
        r = float(rng.uniform(rmin, rmax)); s = float(rng.uniform(0.35, 1.0))
        rad = int(r * 3)
        y0, y1 = max(0, y - rad), min(h, y + rad)
        x0, x1 = max(0, x - rad), min(w, x + rad)
        if y1 <= y0 or x1 <= x0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        g = np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / max(1.0, r * r)))
        patch = np.array(col, np.float32)[None, None, :] * (g * s * strength)[..., None]
        layer[y0:y1, x0:x1] = np.maximum(layer[y0:y1, x0:x1], patch)
    return screen(canvas, layer)


def scanlines(canvas, period=7, strength=0.12):
    """Ciemne linie skanujące (CRT)."""
    h = canvas.shape[0]
    m = (np.sin(np.arange(h, dtype=np.float32) * (2 * np.pi / period)) * 0.5 + 0.5) * strength
    return canvas * (1 - m[:, None, None])


def god_rays(canvas, x, y, n=56, col=(1.0, 0.88, 0.62), strength=0.16, r0=180, r1=1900, seed=3, blur=20):
    """Smugi światła rozchodzące się z punktu (x, y) w pikselach."""
    rng = np.random.default_rng(seed)
    h, w = canvas.shape[:2]
    im = Image.new('L', (w, h), 0)
    dr = ImageDraw.Draw(im)
    for _ in range(n):
        ang = float(rng.uniform(0, 2 * np.pi))
        ln = float(rng.uniform(0.5, 1.0))
        dr.line([(x + np.cos(ang) * r0, y + np.sin(ang) * r0),
                 (x + np.cos(ang) * r1 * ln, y + np.sin(ang) * r1 * ln)],
                fill=int(rng.uniform(70, 255)), width=int(rng.uniform(6, 30)))
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255.0
    return screen(canvas, np.array(col, np.float32)[None, None, :] * (m * strength)[..., None])


def pixel_comp(a, b, mask, cell=42):
    """Jak comp(), ale b wchodzi najpierw jako mozaika i wyostrza się z siłą maski."""
    h, w = a.shape[:2]
    small = np.asarray(Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8))
                       .resize((max(1, w // cell), max(1, h // cell)), Image.BILINEAR)
                       .resize((w, h), Image.NEAREST), np.float32) / 255.0
    mb = mask[..., None]
    sharp = small * (1 - mb) + b * mb
    return a * (1 - mb) + sharp * mb


def tape_strip(canvas, cx, cy, w=520, h=104, angle=-6, alpha=0.42):
    """Pasek taśmy klejącej — kolaż z przyklejonych zdjęć."""
    im = Image.new('RGBA', (w, h), (235, 226, 196, int(255 * alpha)))
    im = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    arr = np.asarray(im, np.float32) / 255.0
    layer = np.zeros((H, W, 4), np.float32)
    x0, y0 = int(cx - im.size[0] / 2), int(cy - im.size[1] / 2)
    xs, ys = max(0, x0), max(0, y0)
    xe, ye = min(W, x0 + im.size[0]), min(H, y0 + im.size[1])
    if xe <= xs or ye <= ys:
        return canvas
    layer[ys:ye, xs:xe] = arr[ys - y0:ye - y0, xs - x0:xe - x0]
    al = layer[..., 3:4]
    return canvas * (1 - al) + layer[..., :3] * al


def sticker_patch(canvas, cx, cy, w, h, bg=(0.03, 0.16, 0.07), border=(1, 1, 1), bw=12, rot=-2.5, radius=24):
    """Naklejka: zaokrąglona plakietka z obwódką, lekko przekrzywiona."""
    im = Image.new('RGBA', (w + bw * 2, h + bw * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([bw, bw, w + bw, h + bw], radius=radius,
                        fill=tuple(int(c * 255) for c in bg) + (232,),
                        outline=tuple(int(c * 255) for c in border) + (255,), width=bw)
    im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    arr = np.asarray(im, np.float32) / 255.0
    layer = np.zeros((H, W, 4), np.float32)
    x0, y0 = int(cx - im.size[0] / 2), int(cy - im.size[1] / 2)
    xs, ys = max(0, x0), max(0, y0)
    xe, ye = min(W, x0 + im.size[0]), min(H, y0 + im.size[1])
    if xe <= xs or ye <= ys:
        return canvas
    layer[ys:ye, xs:xe] = arr[ys - y0:ye - y0, xs - x0:xe - x0]
    al = layer[..., 3:4]
    return canvas * (1 - al) + layer[..., :3] * al


def hairline(canvas, x0, y0, x1, y1, col=(1.0, 0.84, 0.45), th=3):
    """Cienka ozdobna linia (np. złota)."""
    out = canvas.copy()
    out[int(y0):int(y0 + th), int(x0):int(x1)] = np.array(col, np.float32)
    return out


# ---------- typografia ----------
def _font(path, size):
    return ImageFont.truetype(path, size)


def text_w(text, fontpath, size, tracking=0):
    font = _font(fontpath, size)
    return sum(font.getlength(ch) for ch in text) + tracking * (len(text) - 1)


def _draw_tracked(draw, x, y, text, font, tracking, fill, anchor='mm', stroke=0, stroke_fill=None):
    if tracking == 0:
        draw.text((x, y), text, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)
        return
    widths = [font.getlength(ch) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    cx = x - total / 2 if anchor[0] == 'm' else x
    for ch, w in zip(text, widths):
        draw.text((cx, y), ch, font=font, fill=fill, anchor='l' + anchor[1],
                  stroke_width=stroke, stroke_fill=stroke_fill)
        cx += w + tracking


def text_layer(text, fontpath, size, cx, cy, grad_top=(1, 1, 1), grad_bot=(0.7, 0.9, 0.8),
               tracking=0, stroke=0, stroke_col=(0, 0, 0, 255), shadow=0, alpha=1.0,
               outline_only=False, glow_px=0, glow_col=(0.2, 1.0, 0.5), stops=None):
    """Canvas RGBA (float) z napisem: gradient, cień, obrys, poświata."""
    font = _font(fontpath, size)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    fill = (255, 255, 255, 0) if outline_only else (255, 255, 255, 255)
    sc = tuple(int(c * 255) for c in stroke_col[:3]) + (255,)
    _draw_tracked(draw, cx, cy, text, font, tracking, fill, anchor='mm',
                  stroke=stroke, stroke_fill=sc if stroke else None)
    arr = np.asarray(layer, np.float32) / 255.0
    mask = arr[..., 3:4]
    ys_idx = np.where(mask[:, :, 0] > 0.01)[0]
    y0, y1 = (ys_idx.min(), ys_idx.max() + 1) if len(ys_idx) else (0, 1)
    t = np.clip((np.arange(H, dtype=np.float32) - y0) / max(1, y1 - y0), 0, 1)[:, None, None]
    if stops:
        pos = np.array([s[0] for s in stops], np.float32)
        cols = np.array([s[1] for s in stops], np.float32)
        tt = t[:, 0, 0]
        grad = np.stack([np.interp(tt, pos, cols[:, i]) for i in range(3)], -1)[:, None, :]
    else:
        grad = np.array(grad_top, np.float32) * (1 - t) + np.array(grad_bot, np.float32) * t
    out = np.zeros((H, W, 4), np.float32)
    out[..., :3] = grad
    out[..., 3:4] = mask * alpha
    if glow_px:
        m = Image.fromarray((mask[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(glow_px))
        gm = (np.asarray(m, np.float32) / 255.0)[..., None] * alpha * 0.55
        out[..., :3] = screen(out[..., :3], np.array(glow_col, np.float32) * gm)
        out[..., 3:4] = np.clip(out[..., 3:4] + gm, 0, 1)
    if shadow:
        m = Image.fromarray((mask[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(shadow))
        sm = np.asarray(m, np.float32) / 255.0 * 0.6 * alpha
        sm = np.roll(sm, int(shadow * 0.35), axis=0)  # cień lekko w dół
        sh = np.zeros((H, W, 4), np.float32)
        sh[..., 3:4] = sm[..., None]
        below = out[..., 3:4] < 0.02
        out = np.where(below, sh, out)
    return out


def paste_rgba(canvas, rgba):
    a = rgba[..., 3:4]
    return canvas * (1 - a) + rgba[..., :3] * a


def paste_shadow(canvas, rgba, pos, offset=(16, 22), blur=26, strength=0.6):
    x, y = pos
    m_full = np.zeros((H, W), np.float32)
    xx, yy = max(0, x), max(0, y)
    w2 = min(rgba.shape[1], W - xx)
    h2 = min(rgba.shape[0], H - yy)
    m_full[yy:yy + h2, xx:xx + w2] = rgba[:h2, :w2, 3]
    m = Image.fromarray((m_full * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    sm = (np.asarray(m, np.float32) / 255.0) * strength
    sm = np.roll(np.roll(sm, offset[1], 0), offset[0], 1)[..., None]
    return canvas * (1 - sm)


def rot_panel(photo, w, h, angle, border=16, fx=0.5, fy=0.5, zoom=1.0, grade_kwargs=None):
    ph = cover(imread(photo), w - 2 * border, h - 2 * border, fx, fy, zoom)
    if grade_kwargs:
        arr = grade(np.asarray(ph, np.float32) / 255.0, **grade_kwargs)
        ph = Image.fromarray((arr * 255).astype(np.uint8))
    panel = Image.new('RGBA', (w, h), (255, 255, 255, 255))
    panel.paste(ph, (border, border))
    return panel.rotate(angle, expand=True, resample=Image.BICUBIC)


# ---------- zapis ----------
def save(canvas, slug, idx):
    img = Image.fromarray((np.clip(canvas, 0, 1) * 255).astype(np.uint8))
    fhd = img.resize((1920, 1080), Image.LANCZOS)
    fhd = fhd.filter(ImageFilter.UnsharpMask(2, 80, 3))
    fhd.save(os.path.join(ROOT, f'{idx:02d}-{slug}.jpg'), quality=95, subsampling=1)
    img.save(os.path.join(ROOT, '4K', f'{idx:02d}-{slug}.jpg'), quality=90, subsampling=1)
    print(f'  OK {idx:02d}-{slug}')


# ============================================================
#  10 KONCEPCJI
# ============================================================
def wp01():
    """ULTRAS LECHIA GDAŃSK — monumentalne tifo pod niebem, tytuł w przestrzeni nieba."""
    base = cover_np('lion80_wide', W, H, 0.5, 0.12, 1.0)     # niebo u góry, lew 80 LAT
    day = cover_np('tifo_day', W, H, 0.5, 0.62, 1.0)
    a = comp(base, day, ramp_y(0.72, 1.0) * 0.35)            # delikatne przenikanie dołu
    banner = cover_np('lion_banner', W, H, 0.5, 0.5, 1.15)   # lew z flagą BKS LECHIA
    a = comp(a, banner, radial(0.09, 0.78, 0.4, 0.42, 1.5) * 0.22)
    a = grade(a, contrast=1.13, sat=1.14, gain=(1.05, 1.0, 0.93),
              shadow_tint=(0.02, 0.12, 0.05), shadow_amt=0.3, high_tint=(1.0, 0.85, 0.5), high_amt=0.12)
    a = add_smoke(a, 'smoke-white.png', 0.18, ramp_y(0.62, 1.0, True) * 0.6)
    a = add_flare(a, 0.88, 0.14, 1500, 0.26, (1.0, 0.92, 0.7))
    a = vignette(a, 0.5)
    a = glow(a, 60, 0.2, (1.0, 0.95, 0.8))
    a = god_rays(a, int(W * 0.88), int(H * 0.14), strength=0.13, r0=220, r1=2000, seed=11)
    a = light_leak(a, 0.92, 0.08, 0.5, (1.0, 0.62, 0.3), 0.32)
    t1 = text_layer('ULTRAS LECHIA GDAŃSK', STAAT, 340, W // 2, 315, (1, 1, 1), (0.58, 0.90, 0.70),
                    tracking=16, stroke=14, stroke_col=(0.01, 0.10, 0.04), shadow=40, glow_px=10)
    a = paste_rgba(a, t1)
    t2 = text_layer('BKS · GDAŃSK · 1945–2025 · TRADYCJA I DUMA', TEKO_M, 108, W // 2, 2010,
                    (0.85, 1, 0.9), (1, 1, 1), tracking=30, shadow=16)
    a = paste_rgba(a, t2)
    a = grain(a, 0.016)
    return a


def wp02():
    """GREEN SMOKE — zielona raca w gęstym dymie, przenikanie dwóch kadrów."""
    base = cover_np('green_flare_up', W, H, 0.42, 0.45, 1.06)
    side = cover_np('fans_green', W, H, 0.55, 0.45, 1.1)
    a = comp(base, side, ramp_x(0.62, 1.0) * 0.5)            # miękkie przejście prawe
    a = grade(a, contrast=1.2, sat=1.16, gain=(0.94, 1.05, 0.97),
              shadow_tint=(0.0, 0.18, 0.07), shadow_amt=0.42)
    a = glow(a, 50, 0.3, (0.5, 1.0, 0.6))
    a = add_smoke(a, 'smoke-green.png', 0.34, radial(0.18, 0.5, 0.75, 0.9))
    a = add_smoke(a, 'smoke-green.png', 0.26, radial(0.85, 0.72, 0.6, 0.7), flip=True)
    a = add_smoke(a, 'smoke-white.png', 0.12, ramp_y(0.68, 1.0, True))
    a = add_flare(a, 0.3, 0.3, 1300, 0.38, (0.7, 1.0, 0.75))
    a = vignette(a, 0.55)
    a = particles(a, 150, seed=21, col=(0.55, 1.0, 0.7), strength=0.8)
    t1 = text_layer('GREEN SMOKE', TEKO, 380, 1240, 430, (1, 1, 1), (0.45, 1.0, 0.62),
                    tracking=26, stroke=8, stroke_col=(0.01, 0.12, 0.05), shadow=28, glow_px=30)
    a = paste_rgba(a, t1)
    a = sticker_patch(a, 1240, 662, 1420, 126, rot=-2)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK', TEKO_M, 92, 1240, 660, (0.8, 1, 0.85), (1, 1, 1),
                    tracking=22, shadow=14)
    a = paste_rgba(a, t2)
    a = grain(a, 0.022)
    return a


def wp03():
    """FLARES — czerwone race przy ogrodzeniu + szalik, ukośne przejście."""
    base = cover_np('flares_red', W, H, 0.45, 0.5, 1.05)
    scarf = cover_np('scarf_red', W, H, 0.55, 0.5, 1.15)
    a = comp(base, scarf, diag_mask(0.66, 0.54, 0.15) * 0.8)  # ukośny split
    a = grade(a, contrast=1.22, sat=1.22, gamma=1.05, gain=(1.08, 0.97, 0.9),
              shadow_tint=(0.12, 0.02, 0.0), shadow_amt=0.35, high_tint=(1.0, 0.6, 0.3), high_amt=0.15)
    a = glow(a, 55, 0.35, (1.0, 0.55, 0.3))
    a = add_smoke(a, 'smoke-red.png', 0.28, radial(0.55, 0.6, 0.85, 0.85))
    a = add_smoke(a, 'smoke-red.png', 0.2, radial(0.1, 0.82, 0.5, 0.5), flip=True)
    a = add_flare(a, 0.22, 0.42, 1400, 0.26, (1.0, 0.8, 0.5))
    a = add_flare(a, 0.8, 0.26, 1100, 0.2, (1.0, 0.7, 0.45))
    a = vignette(a, 0.55)
    t1 = text_layer('FLARES', BUNGEE, 380, 1150, 1720, (1, 1, 1), (1.0, 0.42, 0.25),
                    tracking=14, stroke=10, stroke_col=(0.18, 0.02, 0.0), shadow=30, glow_px=24)
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · TRYBUNA ZIELONA', TEKO_M, 92, 1220, 1965, (1, 0.9, 0.8), (1, 1, 1),
                    tracking=18, shadow=14)
    a = paste_rgba(a, t2)
    a = riso_shift(a, 7, 0.30)
    a = halftone(a, 14, 0.10)
    a = grain(a, 0.026)
    return a


def wp04():
    """GDAŃSK FOREVER — mural + nocne race, ukośne przenikanie, pasek tytułowy."""
    base = cover_np('mural', W, H, 0.45, 0.5, 1.02)
    night = cover_np('flares_night', W, H, 0.55, 0.5, 1.1)
    a = comp(base, night, diag_mask(0.8, 0.68, 0.14) * 0.7)
    crowd = cover_np('crowd_green', W, H, 0.5, 0.5, 1.15)
    a = comp(a, crowd, radial(0.07, 0.86, 0.38, 0.38, 1.5) * 0.35)   # narożnik L
    a = grade(a, contrast=1.12, sat=1.1, gain=(1.02, 1.0, 0.98),
              shadow_tint=(0.02, 0.08, 0.1), shadow_amt=0.3, high_tint=(1.0, 0.9, 0.7), high_amt=0.1)
    a = add_smoke(a, 'smoke-white.png', 0.18, radial(0.92, 0.18, 0.5, 0.5))
    a = add_flare(a, 0.74, 0.2, 1300, 0.26, (1.0, 0.9, 0.65))
    a = vignette(a, 0.48)
    band = ramp_y(0.74, 0.88) * 0.6
    a = a * (1 - band[..., None]) + a * 0.16 * band[..., None]
    t1 = text_layer('GDAŃSK FOREVER', BLACKOPS, 300, W // 2, 1770, (1, 1, 1), (0.75, 0.95, 0.85),
                    tracking=16, stroke=9, stroke_col=(0.03, 0.1, 0.06), shadow=26, glow_px=18)
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · LECHIA ZNACZY POLSKA', TEKO_M, 118, W // 2, 1985, (0.6, 1, 0.75), (1, 1, 1),
                    tracking=36, shadow=12)
    a = paste_rgba(a, t2)
    a = light_leak(a, 0.08, 0.12, 0.52, (1.0, 0.32, 0.3), 0.30)
    a = halftone(a, 16, 0.07)
    a = grain(a, 0.018)
    return a


def wp05():
    """WHITE & GREEN — minimalistyczny duotone w eleganckiej ramie."""
    ph = cover(imread('lion80'), W, H, 0.5, 0.42, 1.05)
    a = np.asarray(ph, np.float32) / 255.0
    l = luma(a)[..., None]
    dark = np.array([0.02, 0.13, 0.09], np.float32)
    mid = np.array([0.13, 0.48, 0.32], np.float32)
    light = np.array([0.95, 0.99, 0.96], np.float32)
    duo = np.where(l < 0.5, dark + (mid - dark) * (l / 0.5), mid + (light - mid) * ((l - 0.5) / 0.5))
    a = np.clip(duo, 0, 1)
    a = unsharp(a, 2, 0.5)
    a = vignette(a, 0.22)
    canvas = np.ones((H, W, 3), np.float32) * 0.985
    m = 110
    canvas[m:H - m, m:W - m] = a[m:H - m, m:W - m]
    key_col = np.array([0.12, 0.45, 0.3], np.float32)
    for x0, y0, x1, y1 in [(m - 26, m - 26, W - m + 26, m - 18), (m - 26, H - m + 18, W - m + 26, H - m + 26),
                           (m - 26, m - 26, m - 18, H - m + 26), (W - m + 18, m - 26, W - m + 26, H - m + 26)]:
        canvas[y0:y1, x0:x1] = key_col
    # tekst dosunięty do lewej krawędzi obrazu (z marginesem), nie ucięty
    w1 = text_w('WHITE & GREEN', CORM, 150, 46)
    t1 = text_layer('WHITE & GREEN', CORM, 150, int(280 + w1 / 2), 1720, (1, 1, 1), (0.82, 0.97, 0.88),
                    tracking=46, shadow=16, alpha=0.97)
    a2 = paste_rgba(canvas, t1)
    w2 = text_w('ULTRAS LECHIA GDAŃSK', CINZEL, 60, 30)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK', CINZEL, 60, int(280 + w2 / 2), 1880, (0.62, 0.9, 0.74), (0.8, 0.95, 0.85),
                    tracking=30, shadow=10)
    a2 = paste_rgba(a2, t2)
    a2 = hairline(a2, 280, 1618, 1720, 1618, (1.0, 0.84, 0.45), 3)
    a2 = hairline(a2, 280, 1962, 1720, 1962, (1.0, 0.84, 0.45), 3)
    a2 = grain(a2, 0.008)
    return a2


def wp06():
    """THE WALL — panorama mozaiki: przenikanie dwóch dni tego samego tifo."""
    left = cover_np('tifo_wall', W, H, 0.5, 0.52, 1.02)
    right = cover_np('tifo_day', W, H, 0.5, 0.52, 1.02)
    edge = np.clip(ramp_x(0.72, 1.0) + (1 - ramp_x(0.0, 0.30)), 0, 1)   # tylko krawędzie
    a = pixel_comp(left, right, edge * 0.7, cell=48)     # mozaikowe przenikanie krawędzi
    a = grade(a, contrast=1.15, sat=1.12, gain=(1.03, 1.01, 0.96),
              shadow_tint=(0.02, 0.1, 0.05), shadow_amt=0.32)
    band = ramp_y(0.0, 0.34, True) * 0.6
    a = a * (1 - band[..., None] * 0.8)
    a = add_smoke(a, 'smoke-white.png', 0.14, ramp_y(0.74, 1.0, True))
    a = add_smoke(a, 'smoke-green.png', 0.1, radial(0.5, 1.05, 0.9, 0.3))
    a = vignette(a, 0.42)
    a = glow(a, 50, 0.16, (0.8, 1.0, 0.85))
    t1 = text_layer('THE WALL', ALFA, 400, W // 2, 380, (1, 1, 1), (0.6, 0.95, 0.72),
                    tracking=90, stroke=10, stroke_col=(0.02, 0.12, 0.06), shadow=32, glow_px=22)
    a = paste_rgba(a, t1)
    yy = np.arange(H, dtype=np.float32) / H
    strip = np.clip((yy - 0.295) / 0.012, 0, 1) * np.clip((0.362 - yy) / 0.012, 0, 1)
    a = a * (1 - (strip * 0.55)[:, None, None])
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · BKS 1945', TEKO_M, 100, W // 2, 700, (0.85, 1, 0.9), (1, 1, 1),
                    tracking=40, stroke=6, stroke_col=(0.02, 0.1, 0.05), shadow=18)
    a = paste_rgba(a, t2)
    a = grain(a, 0.02)
    return a


def wp07():
    """DARK ULTRAS — mroczna czaszka, ziarno filmowe, dym w narożnikach."""
    base = cover_np('skeleton', W, H, 0.5, 0.42, 1.12)
    tifo = cover_np('tifo_pigs_dark', W, H, 0.5, 0.5, 1.1)
    a = comp(base, tifo, ramp_y(0.58, 1.0) * 0.45)
    pig = cover_np('pig_policja', W, H, 0.5, 0.5, 1.2)
    a = comp(a, pig, radial(0.92, 0.9, 0.36, 0.4, 1.5) * 0.4)
    ball = cover_np('pig_ball', W, H, 0.5, 0.5, 1.2)         # świnia z piłką
    a = comp(a, ball, radial(0.08, 0.12, 0.36, 0.4, 1.5) * 0.3)
    a = grade(a, contrast=1.28, sat=0.55, gamma=1.14, gain=(0.94, 1.02, 0.97),
              shadow_tint=(0.0, 0.1, 0.05), shadow_amt=0.5)
    a = add_smoke(a, 'smoke-white.png', 0.28, (1 - radial(0.5, 0.45, 0.55, 0.6)) * 0.9)
    a = add_smoke(a, 'smoke-green.png', 0.2, radial(0.5, 1.02, 1.0, 0.3))
    a = add_flare(a, 0.88, 0.85, 1200, 0.2, (1.0, 0.25, 0.15))
    a = vignette(a, 0.68)
    a = grain(a, 0.042)
    a = scanlines(a, 7, 0.10)
    t1 = text_layer('DARK ULTRAS', METAL, 330, W // 2, 1870, (1, 1, 1), (0.8, 1, 0.85),
                    tracking=52, stroke=7, stroke_col=(0.08, 0.1, 0.08), shadow=18, glow_px=12,
                    glow_col=(0.3, 1.0, 0.5),
                    stops=[(0.0, (0.93, 0.96, 0.93)), (0.35, (0.5, 0.58, 0.53)), (0.5, (1.0, 1.0, 1.0)),
                           (0.62, (0.32, 0.4, 0.35)), (1.0, (0.85, 0.92, 0.87))])
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK', CINZEL, 56, W // 2, 2030, (0.6, 0.65, 0.6), (0.8, 0.85, 0.8),
                    tracking=30, alpha=0.85)
    a = paste_rgba(a, t2)
    return a


def wp08():
    """MATCHDAY — dynamiczny kolaż paneli na teksturze grunge."""
    bg = np.zeros((H, W, 3), np.float32) + np.array([0.03, 0.05, 0.04], np.float32)
    g = np.asarray(cover(readtex('grunge.png'), W, H), np.float32) / 255.0
    bg = over_blend(bg, g * 0.5, 0.5)
    bg = haze(bg, (0.02, 0.1, 0.05), 0.5, radial(0.7, 0.3, 1.0, 1.0))
    bg = add_smoke(bg, 'smoke-green.png', 0.16, radial(0.85, 0.9, 0.7, 0.7))
    bg = add_smoke(bg, 'smoke-red.png', 0.1, radial(0.1, 0.15, 0.6, 0.6), flip=True)

    gk = dict(contrast=1.12, sat=1.12, gain=(1.05, 1.0, 0.95), shadow_amt=0.2,
              shadow_tint=(0.05, 0.1, 0.05))
    panels = [
        rot_panel('fans_scoreboard', 1720, 1080, -2.5, fx=0.55, fy=0.4, zoom=1.05, grade_kwargs=gk),
        rot_panel('fans_green', 1400, 900, 2.5, fx=0.5, fy=0.35, zoom=1.1, grade_kwargs=gk),
        rot_panel('green_flare_up', 1400, 880, -2.0, fx=0.5, fy=0.5, zoom=1.1, grade_kwargs=gk),
        rot_panel('flares_red', 1300, 840, 2.0, fx=0.55, fy=0.5, zoom=1.15, grade_kwargs=gk),
    ]
    spots = [(900, 280), (2320, 380), (1150, 1210), (2400, 1260)]
    for panel, (x, y) in zip(panels, spots):
        p = np.asarray(panel, np.float32) / 255.0
        bg = paste_shadow(bg, p, (x, y), offset=(20, 28), blur=30, strength=0.65)
        xx, yy = max(0, x), max(0, y)
        w2, h2 = min(p.shape[1], W - xx), min(p.shape[0], H - yy)
        bg[yy:yy + h2, xx:xx + w2] = bg[yy:yy + h2, xx:xx + w2] * (1 - p[:h2, :w2, 3:4]) + p[:h2, :w2, :3] * p[:h2, :w2, 3:4]
    a = vignette(bg, 0.5)
    for tx, ty, ta in [(910, 290, -8), (2600, 350, 7), (2330, 390, -6), (1160, 1220, 8)]:
        a = tape_strip(a, tx, ty, 420, 96, ta, 0.42)
    a = halftone(a, 18, 0.06)
    t1 = text_layer('MATCHDAY', TEKO, 340, 1180, 360, (1, 1, 1), (1.0, 0.82, 0.35),
                    tracking=12, stroke=10, stroke_col=(0.05, 0.05, 0.02), shadow=34, glow_px=16,
                    glow_col=(1.0, 0.85, 0.4))
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · 90 MINUT ŚPIEWU', BEBAS, 84, 1300, 580, (1, 0.95, 0.8), (1, 1, 1),
                    tracking=16, shadow=18)
    a = paste_rgba(a, t2)
    a = grain(a, 0.024)
    return a


def wp09():
    """PRIDE OF GDAŃSK — mural ze stadionem, ukośne przenikanie, złota typografia."""
    left = cover_np('mural', W, H, 0.35, 0.62, 1.12)
    right = cover_np('flares_night', W, H, 0.55, 0.45, 1.12)
    a = comp(left, right, diag_mask(0.58, 0.44, 0.13))
    lion = cover_np('lion80', W, H, 0.5, 0.45, 1.15)
    a = comp(a, lion, radial(0.5, 1.02, 0.6, 0.34, 1.6) * 0.32)    # dół: lew 80 lat
    a = grade(a, contrast=1.13, sat=1.12, gain=(1.04, 1.0, 0.95),
              shadow_tint=(0.02, 0.08, 0.09), shadow_amt=0.35, high_tint=(1.0, 0.85, 0.5), high_amt=0.12)
    a = add_smoke(a, 'smoke-white.png', 0.16, radial(0.85, 0.12, 0.55, 0.55))
    a = add_flare(a, 0.62, 0.16, 1500, 0.28, (1.0, 0.88, 0.55))
    a = vignette(a, 0.52)
    a = glow(a, 55, 0.2, (1.0, 0.9, 0.7))
    a = god_rays(a, int(W * 0.62), int(H * 0.16), strength=0.14, r0=200, r1=2100, seed=9)
    a = particles(a, 120, seed=5, col=(1.0, 0.85, 0.5), rmin=2, rmax=9, strength=0.7)
    t1 = text_layer('PRIDE OF GDAŃSK', CINZEL, 260, W // 2, 330, (1.0, 0.92, 0.6), (1.0, 0.78, 0.35),
                    tracking=24, stroke=9, stroke_col=(0.12, 0.08, 0.01), shadow=30, glow_px=22,
                    glow_col=(1.0, 0.85, 0.45))
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · 80 LAT · 1945–2025', STAAT, 110, W // 2, 555, (1, 1, 1), (1, 0.92, 0.7),
                    tracking=28, shadow=14)
    a = paste_rgba(a, t2)
    a = grain(a, 0.02)
    return a


def wp10():
    """LEGENDARY SUPPORTERS — epicki kadr kinowy z listwami i przenikaniem."""
    base = cover_np('masks_flex', W, H, 0.5, 0.42, 1.04)
    crowd = cover_np('crowd_green', W, H, 0.5, 0.5, 1.1)
    a = comp(base, crowd, ramp_y(0.62, 1.0) * 0.5)
    night = cover_np('flares_night', W, H, 0.5, 0.5, 1.15)
    a = comp(a, night, (1 - radial(0.5, 0.45, 0.72, 0.8)) * 0.3)   # ramka atmosfery
    a = grade(a, contrast=1.14, sat=1.08, gain=(1.03, 1.0, 0.96),
              shadow_tint=(0.02, 0.09, 0.07), shadow_amt=0.35, high_tint=(1.0, 0.9, 0.65), high_amt=0.1)
    a = add_smoke(a, 'smoke-white.png', 0.18, ramp_y(0.0, 0.28, True) + ramp_y(0.72, 1.0))
    a = add_flare(a, 0.85, 0.12, 1400, 0.28, (1.0, 0.9, 0.65))
    a = vignette(a, 0.5)
    bar = 300
    a[:bar] *= 0.06
    a[H - bar:] *= 0.06
    lg = np.asarray(imread('logo').resize((320, 240), Image.LANCZOS), np.float32) / 255.0  # sygnet ULG
    layer = np.zeros((H, W, 3), np.float32)
    layer[30:270, W - 380:W - 60] = lg
    a = screen(a, layer * 0.85)
    a = light_leak(a, 0.12, 0.22, 0.5, (1.0, 0.62, 0.3), 0.26)
    t3 = text_layer('ULTRAS LECHIA GDAŃSK', STAAT, 130, W // 2, 175, (0.85, 1, 0.9), (1, 1, 1),
                    tracking=40, alpha=0.95)
    a = paste_rgba(a, t3)
    for dx, dy, al in ((38, 24, 0.10), (76, 48, 0.06)):
        g = text_layer('LEGENDARY SUPPORTERS', ALFA, 150, W // 2 + dx, 1925 + dy, (1.0, 0.72, 0.35), (1.0, 0.5, 0.2),
                       tracking=42, alpha=al)
        a = paste_rgba(a, g)
    t1 = text_layer('LEGENDARY SUPPORTERS', ALFA, 150, W // 2, 1925, (1, 1, 1), (1, 0.9, 0.65),
                    tracking=42, shadow=12)
    a = paste_rgba(a, t1)
    t2 = text_layer('ULTRAS LECHIA GDAŃSK · BKS 1945', TEKO_M, 76, W // 2, 2070, (0.75, 0.85, 0.78), (1, 1, 1),
                    tracking=30, alpha=0.9)
    a = paste_rgba(a, t2)
    a = grain(a, 0.028)
    return a


def main():
    print('Generuję 10 tapet LECHIA GDAŃSK – ULTRAS EDITION (4K → FHD)…')
    jobs = [
        (wp01, 'ultras-lechia'),
        (wp02, 'green-smoke'),
        (wp03, 'flares'),
        (wp04, 'gdansk-forever'),
        (wp05, 'white-green'),
        (wp06, 'the-wall'),
        (wp07, 'dark-ultras'),
        (wp08, 'matchday'),
        (wp09, 'pride-of-gdansk'),
        (wp10, 'legendary-supporters'),
    ]
    for i, (fn, slug) in enumerate(jobs, 1):
        save(fn(), slug, i)
    print('Gotowe.')


if __name__ == '__main__':
    main()
