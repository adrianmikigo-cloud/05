import sys, numpy as np
from PIL import Image, ImageFilter, ImageChops

def grade(src, dst, bloom=0.35, grain=5, vignette=0.42, q=92, sharpen=1.2, sat=1.0, contrast=1.0, shadow_tint=False, comment=None):
    im = Image.open(src).convert('RGB')
    W, H = im.size
    # bloom: downsample-blur-upsample screen
    if bloom > 0:
        small = im.resize((max(1, W // 8), max(1, H // 8)), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2.2))
        bl = small.resize((W, H), Image.BILINEAR)
        if shadow_tint:
            bl = Image.blend(bl, Image.new('RGB', (W, H), (255, 90, 40)), 0.12)
        im = ImageChops.screen(im, Image.eval(bl, lambda v: int(v * bloom)))
    if sharpen:
        # gentle unsharp only on midtones (jpeg-safe)
        im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=int(sharpen * 45), threshold=4))
    a = np.asarray(im).astype(np.float32)
    # keep documentary colors faithful: palette/typography sheets opt out (sat>=1.5 sentinel)
    if sat >= 1.5:
        sat = 1.0
    if sat != 1.0:
        g = a.mean(axis=2, keepdims=True)
        a = g + (a - g) * sat
    a = np.clip(a, 0, 255)
    if contrast != 1.0:
        a = (a - 128) * contrast + 128
    # vignette
    if vignette > 0:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        nx = (x / W - 0.5) * 2; ny = (y / H - 0.5) * 2
        r = np.sqrt(nx * nx + ny * ny) / 1.4142
        mask = np.clip(1.0 - vignette * np.clip(r * 1.28 - 0.18, 0, 1) ** 1.55, 0.0, 1.0)
        a *= mask[..., None]
    # grain
    if grain > 0:
        # continuous additive grain: amplitude falls off in highlights.
        # (A lum<0.5 branch here used to print a visible contour line on bright gradients.)
        rng = np.random.default_rng(7)
        n = rng.normal(0, 255 * grain / 100 * 0.42, (H, W, 1)).astype(np.float32)
        lum = a.mean(axis=2, keepdims=True) / 255.0
        a = a + n * (0.45 + 0.55 * (1.0 - lum))
    a = np.clip(a, 0, 255).astype(np.uint8)
    out = Image.fromarray(a, 'RGB')
    out.save(dst, 'JPEG', quality=int(q), progressive=True, subsampling=1, optimize=True)
    if comment:
        inject_comment(dst, comment)
    return (W, H)

def inject_comment(path, text):
    """Insert a JPEG COM segment right after SOI — no re-encoding."""
    data = text.encode('utf-8')[:60000]
    seg = b'\xff\xfe' + (len(data) + 2).to_bytes(2, 'big') + data
    with open(path, 'rb') as f:
        raw = f.read()
    assert raw[:2] == b'\xff\xd8'
    with open(path, 'wb') as f:
        f.write(raw[:2] + seg + raw[2:])


if __name__ == '__main__':
    a = sys.argv
    kw = {}
    if len(a) > 2:
        kw['bloom'] = float(a[3]) if len(a) > 3 else None
    if len(a) > 3: kw['bloom'] = float(a[3])
    if len(a) > 4: kw['grain'] = float(a[4])
    if len(a) > 5: kw['vignette'] = float(a[5])
    if len(a) > 6: kw['q'] = int(a[6])
    if len(a) > 7: kw['sharpen'] = float(a[7])
    if len(a) > 8: kw['sat'] = float(a[8])
    if len(a) > 9: kw['contrast'] = float(a[9])
    if len(a) > 10: kw['comment'] = a[10]
    print(grade(a[1], a[2], **kw))
