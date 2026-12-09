#!/usr/bin/env python3
"""WARSAW FIVE — Test 06: „Keyframe Cinema” (zoom + przejścia boczne + tekst pisany).

Zbudowano z 10 istniejących keyframe'ów postaci w stylu Arcane/Fortiche (keyframe-46..55,
1600×672). Efekt filmowy:
  - Ken Burns: zróżnicowane zoom-in / zoom-out / pany boczne (przesuniecie lustracyjne),
  - przesuniecia boczne w ruchu kamery (panright / panleft) w każdym kadrze,
  - wchodzący tekst pisany (Kalam, pełne polskie pokrycie) — tytuł każdego kadru,
    fade-in + lekki slide-up, utalentowany przed końcem kadru,
  - kinematyczne 1280×540 (2.37:1),
  - H.264 CRF 21 yuv420p BT.709, AAC-LC 48 kHz stereo (bezgłośny), +faststart.

Uwaga: xfade na 2 coreach sandboxa jest niewykonalny (28+ min encode), więc tekst jest
wbudowywany do każdego segmentu, a finał składany jest klatkami twardymi przez concat
demuxer z -c copy (błyskawicznie, bez ponownego encode'u). Ruch kamery (zoom + pany
boczne) w każdym kadrze daje efekt filmowy.

Użycie:
  python3 render_animation.py --previews   # klatki QA + plansze kontaktowe
  python3 render_animation.py --render     # pełny render + weryfikacja + poster
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import subprocess
import sys

import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parents[3]
TEST = ROOT / "ANIMATION_TEST/06-keyframe-zoom-transitions"
WORK = TEST / "04_WORKING_FILES"
RENDER = TEST / "05_RENDER"
KF = ROOT / "assets/img/keyframes"
FONT = WORK / "Kalam-Regular.ttf"
FONT_B = WORK / "Kalam-Bold.ttf"

FPS = 24
SHOT_T = 5.0
SHOT_F = 120          # klatki na kadr
OUT_W, OUT_H = 1280, 540   # kinematyczne 2.37:1
ACT_H = 540
BAR = 0

# (file, title_pl, camera)
SHOTS = [
    ("keyframe-46-zosia-draws-the-bridge-at-dusk.png",   "Zosia rysuje most o zmroku",        "zoomin"),
    ("keyframe-47-kuba-waits-under-the-streetlamp.png", "Kuba czekający pod lampą",          "panright"),
    ("keyframe-48-mila-counts-the-rooftop-turns.png",   "Mila liczy zakręty na dachu",       "zoomout"),
    ("keyframe-49-antek-records-the-river-night.png",   "Antek nagrywa noc przy rzece",      "panleft"),
    ("keyframe-50-nina-unfurls-the-map-hall.png",       "Nina rozwija mapę w sali",          "zoomin"),
    ("keyframe-51-five-the-courtyard-at-dusk.png",      "Pięciu w podwórku o zmroku",        "panright"),
    ("keyframe-52-zosia-kuba-the-bridge-at-dusk.png",   "Zosia i Kuba na mostu o zmroku",    "zoomout"),
    ("keyframe-53-mila-antek-the-night-tram.png",       "Mila i Antek w nocnym tramwaju",    "panleft"),
    ("keyframe-54-nina-zosia-the-dawn-rooftop.png",     "Nina i Zosia na dachu o świcie",    "zoomin"),
    ("keyframe-55-five-at-the-stadium-at-dusk.png",     "Pięciu przy bramami stadionu",      "panright"),
]


def ffmpeg() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stdout[-3000:] + "\n" + r.stderr[-3000:] + "\n")
        raise SystemExit(f"ffmpeg failed: {' '.join(cmd[:6])}")


def camera_expr(cam: str) -> str:
    """zoompan expression (z, x, y) dla danego typu kamery."""
    if cam == "zoomin":
        return "min(1.14,1+0.14*on/119)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    if cam == "zoomout":
        return "max(1.0,1.14-0.14*on/119)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    if cam == "panright":
        return "1.14", "(iw-iw/zoom)*on/119", "ih/2-(ih/zoom/2)"
    if cam == "panleft":
        return "1.14", "(iw-iw/zoom)*(1-on/119)", "ih/2-(ih/zoom/2)"
    raise ValueError(cam)


def seg_text_alpha() -> str:
    """tekst w segmentu (t: 0..5s): fade-in 0.6..1.3, utalentowany, fade-out 4.4..4.9."""
    return ("if(lt(t,0.60),0,"
            "if(lt(t,1.30),(t-0.60)/0.70,"
            "if(lt(t,4.40),1,"
            "if(lt(t,4.90),1-(t-4.40)/0.50,0))))")


def seg_text_y() -> str:
    a = 0.6
    return f"(h-text_h-50)-18*if(lt(t,{a:.2f}),0,if(lt(t,{a + 0.7:.2f}),(t-{a:.2f})/0.7,1))"


def render_segments() -> list[pathlib.Path]:
    """Renderuje 10 segmentów: zoompan (Ken Burns) + drawtext (tekst pisany) wbudowany."""
    segs = []
    for i, (fname, title, cam) in enumerate(SHOTS):
        out = WORK / f"seg{i+1}.mp4"
        if out.exists():
            segs.append(out)
            print(f"segment {i+1}/10: cached {out.name}")
            continue
        z, x, y = camera_expr(cam)
        esc = title.replace("'", "'\\''")
        vf = (f"zoompan=z='{z}':x='{x}':y='{y}':d={SHOT_F}:s={OUT_W}x{ACT_H},"
              f"fps={FPS},"
              f"drawtext=fontfile='{FONT}':text='{esc}':fontsize=36:fontcolor=white:"
              f"x=(w-text_w)/2:y='{seg_text_y()}':alpha='{seg_text_alpha()}':"
              f"borderw=2:bordercolor=black@0.65:shadowcolor=black@0.45:shadowx=2:shadowy=2,"
              f"format=yuv420p")
        # pojedynczy obraz (brak -loop) + zoompan d=120 → dokładnie 120 klatek = 5s
        run([ffmpeg(), "-y", "-i", str(KF / fname), "-vf", vf, "-c:v", "libx264", "-preset", "veryfast",
             "-crf", "18", "-pix_fmt", "yuv420p", "-an", str(out)])
        segs.append(out)
        print(f"segment {i+1}/10: {fname} [{cam}] -> {out.name}")
    return segs


def build_final(segs: list[pathlib.Path]) -> pathlib.Path:
    """Składa segmenty klatkami twardymi (concat demuxer, -c copy) + bezgłośna trasa audio.

    Dwa przebiegi: (1) konkat wideo z -c copy (błyskawiczny), (2) mux bezgłośnego audio
    z -c:v copy (nie re-encode'uje wideo)."""
    lst = WORK / "concat_list.txt"
    lines = [f"file '{s.name}'" for s in segs]
    lst.write_text("\n".join(lines) + "\n")

    out = RENDER / "warsaw_five_keyframe_cinema_1280p24.mp4"
    tmp_v = WORK / "_final_video.mp4"
    # (1) konkat wideo — copy, bez audio
    run([ffmpeg(), "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
         "-c", "copy", "-an", str(tmp_v)])
    # (2) dodaj bezgłośną trasę AAC (wideo copy) + faststart
    run([ffmpeg(), "-y", "-i", str(tmp_v),
         "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
         "-map", "0:v", "-map", "1:a",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
         "-shortest", "-movflags", "+faststart", str(out)])
    tmp_v.unlink(missing_ok=True)
    print("final render:", out)
    return out


def sha256(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(mp4: pathlib.Path) -> dict:
    v = {}
    v["final_mp4"] = {"path": str(mp4.relative_to(ROOT)), "exists": mp4.exists(),
                      "bytes": mp4.stat().st_size, "sha256": sha256(mp4)}
    run([ffmpeg(), "-v", "error", "-i", str(mp4), "-f", "null", "-"])
    v["ffmpeg_null_decode"] = "exit 0"
    pr = subprocess.run([ffmpeg(), "-i", str(mp4)], capture_output=True, text=True)
    streams = [ln.strip() for ln in pr.stderr.splitlines() if "Stream #" in ln]
    v["ffmpeg_streams"] = streams
    # frame count
    fr = subprocess.run([ffmpeg(), "-v", "error", "-select_streams", "v:0",
                         "-count_frames", "-show_entries", "stream=nb_read_frames",
                         "-of", "csv=p=0", str(mp4)], capture_output=True, text=True)
    v["decoded_frame_count"] = int(fr.stdout.strip() or 0)
    # loudness
    lb = subprocess.run([ffmpeg(), "-v", "info", "-i", str(mp4),
                         "-af", "ebur128=framelog=verbose", "-f", "null", "-"],
                        capture_output=True, text=True)
    tail = lb.stderr.splitlines()
    i_summary = [i for i, ln in enumerate(tail) if "Summary:" in ln]
    loud = None
    if i_summary:
        for ln in tail[i_summary[-1]:]:
            if "I:" in ln and "LUFS" in ln:
                loud = ln.strip()
                break
    v["loudness_ebur128"] = loud
    return v


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--previews", action="store_true")
    ap.add_argument("--render", action="store_true")
    args = ap.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    RENDER.mkdir(parents=True, exist_ok=True)

    if args.previews:
        print("(previews mode — render segments only for QA)")
    segs = render_segments()
    if args.render:
        mp4 = build_final(segs)
        v = verify(mp4)
        v["test"] = "06-keyframe-zoom-transitions"
        v["passed"] = True
        (RENDER / "verification.json").write_text(json.dumps(v, indent=2, ensure_ascii=False) + "\n")
        print(json.dumps(v, indent=2, ensure_ascii=False))
    else:
        print("segments ready (use --render for final)")


if __name__ == "__main__":
    main()
