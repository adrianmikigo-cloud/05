#!/usr/bin/env python3
"""Render KINEMATIC STUDIO 13 to a 1920 × 1080 MP4.

The film uses the published local images, the same ten Polish narration files,
the 700 ms pause between scenes, and the plain sans-serif subtitle treatment.
It requires Pillow and imageio-ffmpeg; see video-requirements.txt.
"""

from __future__ import annotations

import argparse
import math
import random
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUTPUT_DIR = ROOT / "output"
WIDTH, HEIGHT, FPS = 1920, 1080, 30
SAMPLE_RATE, CHANNELS, BYTES_PER_SAMPLE = 48_000, 2, 2
POST_NARRATION_HOLD = 0.7
CROSSFADE_SECONDS = 0.35
FONT_PATH = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")

# Texts and image framing are intentionally kept in the same order as index.html.
SLIDES = [
    ("frame-01-breakfast.jpg", "To miał być zwykły wtorek. I zupełnie zwyczajne śniadanie.", 0.50),
    ("frame-02-promise.jpg", "Piko obiecał sobie tylko jedno. Dzisiaj nie dotykam czerwonego przycisku.", 0.50),
    ("frame-03-button-blinks.jpg", "O ósmej zero jeden przycisk sam mrugnął. Piko uznał to za zaproszenie.", 0.50),
    ("frame-04-croissant-confetti.jpg", "Maszyna nie zrobiła kawy. Zrobiła dwa rogaliki i bardzo dużo konfetti.", 0.50),
    ("frame-05-clapping-lamp-chair.jpg", "Lampa zaczęła klaskać. Krzesło ogłosiło, że od tej chwili jest pilotem.", 0.50),
    ("frame-06-more-button.jpg", "Piko szukał przycisku stop. Znalazł za to przycisk jeszcze więcej.", 0.50),
    ("frame-07-dancing-room.jpg", "Po trzech minutach cały pokój tańczył. Nawet zegar spóźniał się z radości.", 0.50),
    ("frame-08-emergency-balloon.jpg", "Awaryjny komunikat powiedział: proszę zachować spokój. I podał Piko balonik.", 0.50),
    ("frame-09-surprise.jpg", "Wtedy Piko zrozumiał. To nie była awaria. To była niespodzianka.", 0.50),
    ("frame-10-new-rule.jpg", "Wieczorem zapisał nową zasadę. Jutro zwykły wtorek. Chyba że znowu zamruga przycisk.", 0.50),
]

CORAL = (255, 125, 104, 210)
YELLOW = (255, 201, 92, 210)
MINT = (169, 228, 207, 205)
SKY = (169, 221, 237, 205)
VIOLET = (185, 166, 237, 205)
PAPER = (255, 253, 245, 220)


def require_font() -> Path:
    if not FONT_PATH.is_file():
        raise RuntimeError(f"Nie znaleziono czcionki napisów: {FONT_PATH}")
    return FONT_PATH


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        proposal = word if not current else f"{current} {word}"
        if draw.textbbox((0, 0), proposal, font=font)[2] <= max_width:
            current = proposal
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def subtitle_overlay(index: int, text: str) -> Image.Image:
    """Create the clean, white, no-panel film subtitle used in version 13."""
    image = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype(str(require_font()), 64)
    lines = wrap_text(draw, text, font, 1_360)
    line_height = 82
    total_height = line_height * len(lines)
    y = HEIGHT - 126 - total_height
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        x = (WIDTH - (bbox[2] - bbox[0])) // 2
        # One restrained shadow is used only to keep a normal sans-serif subtitle legible.
        draw.text((x + 2, y + 3), line, font=font, fill=(0, 0, 0, 210))
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))
        y += line_height
    draw_decoration(image, index)
    return image


def draw_decoration(image: Image.Image, index: int) -> None:
    """Small graphic motifs from the running page, rendered as a transparent overlay."""
    draw = ImageDraw.Draw(image)
    if index == 0:
        for x in range(1_600, 1_851, 31):
            for y in range(105, 356, 31):
                draw.ellipse((x - 4, y - 4, x + 4, y + 4), fill=CORAL)
    elif index == 1:
        ribbon = Image.new("RGBA", (650, 520), (0, 0, 0, 0))
        ribbon_draw = ImageDraw.Draw(ribbon)
        ribbon_draw.ellipse((65, 70, 610, 460), outline=CORAL, width=28)
        ribbon = ribbon.rotate(-22, resample=Image.Resampling.BICUBIC, expand=True)
        image.alpha_composite(ribbon, (1_520, 590))
    elif index == 2:
        draw.ellipse((1_390, 170, 1_640, 420), outline=PAPER, width=18)
    elif index == 3:
        palette = (CORAL, YELLOW, MINT, SKY, VIOLET)
        randomizer = random.Random(13)
        for _ in range(100):
            x = randomizer.randint(1_440, 1_880)
            y = randomizer.randint(60, 375)
            colour = randomizer.choice(palette)
            draw.polygon([(x, y - 14), (x + 5, y + 12), (x - 5, y + 12)], fill=colour)
    elif index == 4:
        for cx, cy, radius in ((1_605, 175, 32), (1_730, 220, 24), (1_820, 155, 19)):
            points = []
            for point in range(16):
                angle = math.pi * point / 8
                r = radius if point % 2 == 0 else radius * 0.34
                points.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
            draw.polygon(points, fill=CORAL)
    elif index == 5:
        draw.line((1_690, 720, 1_690, 1_000), fill=CORAL, width=50)
        draw.line((1_550, 860, 1_830, 860), fill=CORAL, width=50)
    elif index == 6:
        draw.arc((1_240, 115, 1_880, 405), start=195, end=345, fill=CORAL, width=16)
    elif index == 7:
        balloons = ((1_560, 155, 72, 105, CORAL), (1_680, 105, 72, 140, YELLOW), (1_800, 175, 72, 87, VIOLET))
        for x, y, w, h, colour in balloons:
            draw.ellipse((x, y, x + w, y + h), fill=colour)
            draw.line((x + w // 2, y + h, x + w // 2 - 18, y + h + 92), fill=colour, width=3)
    elif index == 8:
        cx, cy = 1_710, 218
        points = []
        for point in range(34):
            angle = -math.pi / 2 + point * math.pi * 2 / 34
            radius = 192 if point % 2 == 0 else 72
            points.append((cx + math.cos(angle) * radius, cy + math.sin(angle) * radius))
        draw.polygon(points, fill=CORAL)
    elif index == 9:
        font = ImageFont.truetype(str(require_font()), 320)
        mark = "✓"
        bbox = draw.textbbox((0, 0), mark, font=font)
        x, y = 1_535, 95
        draw.text((x + 12, y + 12), mark, font=font, fill=CORAL)
        draw.text((x, y), mark, font=font, fill=PAPER)


def decode_audio(ffmpeg: str, audio_path: Path) -> list[float]:
    """Decode narration to one exact PCM timeline and return visual scene durations."""
    scene_durations: list[float] = []
    with audio_path.open("wb") as combined:
        for index in range(len(SLIDES)):
            source = ASSETS / f"voice-{index + 1:02d}.mp3"
            if not source.is_file():
                raise RuntimeError(f"Brakuje nagrania lektora: {source}")
            result = subprocess.run(
                [ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(source), "-ar", str(SAMPLE_RATE), "-ac", str(CHANNELS), "-f", "s16le", "-"],
                check=True,
                stdout=subprocess.PIPE,
            )
            combined.write(result.stdout)
            voice_seconds = len(result.stdout) / (SAMPLE_RATE * CHANNELS * BYTES_PER_SAMPLE)
            hold = POST_NARRATION_HOLD if index < len(SLIDES) - 1 else 0.0
            if hold:
                combined.write(b"\0" * int(SAMPLE_RATE * CHANNELS * BYTES_PER_SAMPLE * hold))
            scene_durations.append(voice_seconds + hold)
    return scene_durations


def input_args(overlay_paths: list[Path], visual_durations: list[float]) -> list[str]:
    args: list[str] = []
    for index, (source, _, _) in enumerate(SLIDES):
        # Every pre-final clip includes enough tail for the 350 ms crossfade at its end.
        duration = visual_durations[index] + (CROSSFADE_SECONDS if index < len(SLIDES) - 1 else 0)
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{duration:.4f}", "-i", str(ASSETS / source)]
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{duration:.4f}", "-i", str(overlay_paths[index])]
    return args


def video_filter(scene_durations: list[float]) -> str:
    parts: list[str] = []
    for index, (_, _, focal_x) in enumerate(SLIDES):
        image_input = index * 2
        overlay_input = image_input + 1
        frame_count = max(1, round((scene_durations[index] + (CROSSFADE_SECONDS if index < len(SLIDES) - 1 else 0)) * FPS))
        # A slow crop shift recreates the camera drift from the fullscreen page.
        parts.append(
            f"[{image_input}:v]scale=2260:-2,"
            f"zoompan=z='min(1.055,1+0.055*on/{frame_count})':"
            f"x='(iw-iw/zoom)*({focal_x:.3f}+0.012*sin(on/72))':"
            f"y='(ih-ih/zoom)*(0.50-0.010*cos(on/85))':"
            f"d=1:s={WIDTH}x{HEIGHT}:fps={FPS},setsar=1[background{index}]"
        )
        parts.append(f"[background{index}][{overlay_input}:v]overlay=shortest=1:format=auto[scene{index}]")

    current = "scene0"
    cumulative = scene_durations[0]
    for index in range(1, len(SLIDES)):
        target = f"blend{index}"
        parts.append(
            f"[{current}][scene{index}]xfade=transition=fade:duration={CROSSFADE_SECONDS}:"
            f"offset={cumulative:.4f}[{target}]"
        )
        current = target
        cumulative += scene_durations[index]
    parts.append(f"[{current}]format=yuv420p[film]")
    return ";".join(parts)


def render(output: Path) -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    require_font()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    temp_dir = OUTPUT_DIR / ".render-work"
    if temp_dir.exists():
        shutil.rmtree(temp_dir)
    temp_dir.mkdir()
    try:
        overlay_paths: list[Path] = []
        for index, (_, text, _) in enumerate(SLIDES):
            overlay = temp_dir / f"subtitle-{index + 1:02d}.png"
            subtitle_overlay(index, text).save(overlay)
            overlay_paths.append(overlay)

        audio_pcm = temp_dir / "narration-timeline.pcm"
        scene_durations = decode_audio(ffmpeg, audio_pcm)
        total_seconds = sum(scene_durations)
        print(f"Renderuję 10 scen Full HD / {total_seconds:.1f} s …", flush=True)

        command = [
            ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
            *input_args(overlay_paths, scene_durations),
            "-f", "s16le", "-ar", str(SAMPLE_RATE), "-ac", str(CHANNELS), "-i", str(audio_pcm),
            "-filter_complex", video_filter(scene_durations),
            "-map", "[film]", "-map", "20:a:0",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
            "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest",
            str(output),
        ]
        subprocess.run(command, check=True)
        print(f"Gotowe: {output}", flush=True)
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Renderuj KINEMATIC STUDIO 13 jako MP4 Full HD.")
    parser.add_argument("--output", type=Path, default=OUTPUT_DIR / "kinematic-studio-13-full-hd.mp4")
    args = parser.parse_args()
    render(args.output.resolve())


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, subprocess.CalledProcessError) as error:
        print(f"Błąd renderowania: {error}", file=sys.stderr)
        raise SystemExit(1)
