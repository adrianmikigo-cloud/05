#!/usr/bin/env python3
"""Build the PWA icon set for FIVE VOICES from the committed source artwork.

Source: cinematic/icons/source-1024.png — jednorazowa grafika (AI), trzymamy
w repo, żeby zestaw dało się odtworzyć bez ponownego generowania.

Outputs (cinematic/icons/):
  icon-192.png            — manifest, 192x192
  icon-512.png            — manifest, 512x512
  icon-maskable-512.png   — Android adaptive, pełne tło, V w strefie bezpiecznej
  apple-touch-icon.png    — iOS, 180x180, bez kanału alfa

Regenerate with:  python3 cinematic/tools/build-icons.py
"""
from __future__ import annotations

import pathlib

from PIL import Image

ICONS = pathlib.Path(__file__).resolve().parents[1] / "icons"
SOURCE = ICONS / "source-1024.png"


def cover(src: Image.Image, size: int) -> Image.Image:
    return src.resize((size, size), Image.LANCZOS)


def main() -> None:
    src = Image.open(SOURCE).convert("RGB")  # RGB = opaque, czego chce iOS
    outputs = {
        "icon-192.png": cover(src, 192),
        "icon-512.png": cover(src, 512),
        "icon-maskable-512.png": cover(src, 512),
        "apple-touch-icon.png": cover(src, 180),
    }
    for name, image in outputs.items():
        dest = ICONS / name
        image.save(dest, optimize=True)
        print(f"{name}: {image.size[0]}x{image.size[1]} {dest.stat().st_size / 1024:.0f} KiB")


if __name__ == "__main__":
    main()
