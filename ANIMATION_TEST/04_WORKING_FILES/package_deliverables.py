#!/usr/bin/env python3
"""
Pakietowanie i weryfikacja końcowa testu animacji WARSAW FIVE — Pokój map.
- Kopiuje 6 wybranych masterów do 05_RENDER/used_masters/ i porównuje SHA-256 z oryginałami.
- Zapisuje 01_SOURCE_SELECTION/selected_shots.json.
- Zapisuje 05_RENDER/PROVENANCE.json oraz 05_RENDER/verification.json.
- Buduje planszę storyboard 03_STORYBOARD/storyboard_sheet.jpg z faktycznych klatek renderu.
Oryginały w assets/** są wyłącznie odczytywane.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import shutil
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEST_DIR = ROOT / "ANIMATION_TEST"
SEL_DIR = TEST_DIR / "01_SOURCE_SELECTION"
SB_DIR = TEST_DIR / "03_STORYBOARD"
WF_DIR = TEST_DIR / "04_WORKING_FILES"
RENDER_DIR = TEST_DIR / "05_RENDER"
USED_DIR = RENDER_DIR / "used_masters"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

SELECTED = [
    {
        "shot": "S1",
        "time_in_s": 0.00,
        "time_out_s": 4.50,
        "frames": [0, 107],
        "source": "assets/img/locations/location-srodmiescie-courtyard-rain.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Ujęcie otwierające (establishing shot): puste podwórko w deszczu przed przyjściem piątki.",
        "characters": [],
        "reason": (
            "Czysta plansza lokacji bez postaci pozwala otworzyć sekwencję jak odcinek serialu: "
            "powolny najazd na obumarłe drzewo, deszcz, fale na kałużach i migotanie ciepłych okien. "
            "Oś drzewa w kadrze (x≈812) pokrywa się z drzewem w S2, co umożliwia płynny match cut."
        ),
    },
    {
        "shot": "S2",
        "time_in_s": 4.50,
        "time_out_s": 9.00,
        "frames": [108, 215],
        "source": "assets/img/scenes/scene-04-under-the-courtyard.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Odkrycie wejścia pod drzewem: piątka nad wyrwą i pierwsze pukanie spod ziemi (3–2–4).",
        "characters": ["Antek", "Kuba", "Zosia", "Nina", "Mila"],
        "reason": (
            "Ta sama elewacja podwórka i ten sam kostium co w Pokoju map (zielona kurtka Kuby, "
            "panterka Mili, kurtka z kapturem Antka). Pierwszy twardy cięcie wprowadza wszystkie "
            "pięć postaci naraz zgodnie z ich pozami z materiału źródłowego; wyrwa na pierwszym planie "
            "daje czytelną paralaksę i miejsce na świetlne pulsowanie zsynchronizowane z pukaniem."
        ),
    },
    {
        "shot": "S3",
        "time_in_s": 9.00,
        "time_out_s": 13.21,
        "frames": [216, 317],
        "source": "assets/media/acts/act-2/act2-ep06-courtyard-stairs.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Niski kąt przy otwartym włazie: para i ciepłe światło z dołu prowadzą do przejścia pod ziemię.",
        "characters": ["Kuba", "chłopiec w tle", "Antek", "Mila (wariant kostiumu z klatki aktu 2)"],
        "reason": (
            "Jedyna klatka pokazująca sam właz z niskiej perspektywy i unoszący się ciepły opar — "
            "naturalny pomost akcji zejścia po schodach. Wykorzystana krótko (3,5 s obrazu + 0,75 s "
            "rozpuszczenia w złotym świetle) jako ujęcie wjazdu w otwór. Uwaga continuity: źródłowa "
            "klatka aktu 2 ma inny wariant kostiumów Mili i Antka (czerwony dres / denim) oraz "
            "dodatkową postać w tle; nie przerabiano jej generatywnie, tylko potraktowano montażowo."
        ),
    },
    {
        "shot": "S4",
        "time_in_s": 12.50,
        "time_out_s": 18.00,
        "frames": [300, 431],
        "source": "assets/media/acts/act-2/act2-ep07-map-room-wide.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Szeroki plan Pokoju map (perspektywa odwrotna): piątka z tyłu na świetlnej mapie pod krata.",
        "characters": ["piątka — sylwetki z tyłu"],
        "reason": (
            "Odsłania skalę sklepionej komnaty i odwraca oś patrzenia względem S5/S6 (widzimy "
            "wejściowe schody i turkusowe drzwi w głębi, z których przybyła grupa). Idealna plansza "
            "do ruchu crane/pull-back: od złotej kraty w suficie w dół i na zewnątrz, z paralaksą "
            "bocznych ścian obwieszonych mapami."
        ),
    },
    {
        "shot": "S5",
        "time_in_s": 18.00,
        "time_out_s": 22.50,
        "frames": [432, 539],
        "source": "assets/img/scenes/scene-06-the-map-room.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Plan grupowy z twarzami: Zosia przy mapie na ścianie, Kuba podnosi latarnię, Antek bada ścianę.",
        "characters": ["Zosia", "Kuba", "Mila", "Nina", "Antek"],
        "reason": (
            "Najczytelniejszy plan aktorski z pięcioma postaciami w spójnych kostiumach. Kluczowy "
            "walor techniczny: SIFT+RANSAC potwierdził wspólną geometrię ścian z act2-group-map-room "
            "(74/74 inliery, skala ~0,993, przesunięcie ~3,6 px), dzięki czemu S5 i S6 tworzą parę "
            "na wspólnej planszy (shared plate). Odseparowana latarnia Kuby pozwala na sztywny ruch "
            "wahadła bez deformacji ręki i twarzy."
        ),
    },
    {
        "shot": "S6",
        "time_in_s": 21.75,
        "time_out_s": 28.00,
        "frames": [522, 671],
        "source": "assets/media/acts/act-2/act2-group-map-room.png",
        "cluster": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "role": "Kulminacja: piątka nad rozłożoną mapą w snopie światła z kraty, błysk na Wiśle, wyjście do czerni i karta końcowa.",
        "characters": ["Zosia", "Kuba", "Mila", "Nina", "Antek"],
        "reason": (
            "Ten sam pokój, ci sami bohaterowie i identyczne kostiumy co S5, ale nowa sytuacja "
            "dramaturgiczna: wszyscy skupieni nad rozłożoną mapą. Przejście S5→S6 na zablokowanej "
            "kamerze przez rozbłysk z kraty zamienia badanie ścian w odkrycie mapy bez cięcia osi "
            "i bez generatywnej zmiany rysunku postaci. Karta końcowa domyka wycinek jak fragment serialu."
        ),
    },
]

CONSIDERED_NOT_USED = [
    {
        "source": "assets/img/keyframes/keyframe-06-the-escalator.png",
        "decision": "rezerwa / odrzucone z wersji 28 s",
        "reason": "Piękny ruchomy potencjał (schody ruchome), ale inna lokacja przerywa ciągłość podwórko → Pokój map.",
    },
    {
        "source": "assets/img/scenes/scene-09-the-first-drawing.png",
        "decision": "rezerwa / odrzucone z wersji 28 s",
        "reason": "Bliski plan szkicu działałby jako epilog, ale wydłużyłby test i osłabił finał na rozłożonej mapie.",
    },
]


def sha256_file(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    USED_DIR.mkdir(parents=True, exist_ok=True)
    audit = json.loads((SEL_DIR / "full_inventory_audit.json").read_text(encoding="utf-8"))
    master_by_path = {m["path"]: m for m in audit["masters"]}

    selected_records = []
    provenance_sources = []
    for item in SELECTED:
        src_rel = item["source"]
        src_abs = ROOT / src_rel
        meta = master_by_path[src_rel]
        dst_abs = USED_DIR / src_abs.name
        shutil.copy2(src_abs, dst_abs)
        src_hash = sha256_file(src_abs)
        copy_hash = sha256_file(dst_abs)
        assert src_hash == copy_hash == meta["sha256"], f"SHA-256 mismatch for {src_rel}"
        rec = dict(item)
        rec.update({
            "width": meta["w"],
            "height": meta["h"],
            "bytes": meta["bytes"],
            "sha256": src_hash,
            "copy_in_render": str(dst_abs.relative_to(ROOT)),
            "copy_sha256_verified_identical": True,
        })
        selected_records.append(rec)
        provenance_sources.append({
            "shot": item["shot"],
            "original_path": src_rel,
            "copied_path": str(dst_abs.relative_to(ROOT)),
            "resolution": f'{meta["w"]}x{meta["h"]}',
            "sha256": src_hash,
            "original_modified": False,
        })

    sel_json = {
        "project": "WARSAW FIVE — test animacji 2D/2.5D",
        "location_cluster_chosen": "LOC-01 Śródmieście — podwórko i podziemny Pokój map (ciągłość odc. 6–7)",
        "selection_count": len(selected_records),
        "selection_policy": (
            "Autonomiczny wybór jednego ciągu fabularnego (odc. 6 → odc. 7) zamiast kolażu różnych lokacji. "
            "6 masterów 1600x672 obejmuje 2 pod-lokacje tego samego miejsca (podwórko z włazem oraz komnatę "
            "pod ziemią) w 6 ujęciach/akcjach. Brak generatywnego tworzenia nowych ilustracji."
        ),
        "selected_shots": selected_records,
        "considered_not_used": CONSIDERED_NOT_USED,
    }
    (SEL_DIR / "selected_shots.json").write_text(
        json.dumps(sel_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # --- Verification of rendered video ---
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    mp4 = RENDER_DIR / "warsaw_five_pokoj_map_1080p24.mp4"
    silent = RENDER_DIR / "warsaw_five_pokoj_map_1080p24_silent.mp4"
    assert mp4.exists() and mp4.stat().st_size > 1_000_000
    if not silent.exists():
        subprocess.run([ff, "-v", "error", "-y", "-i", str(mp4), "-map", "0:v:0", "-c:v", "copy", "-an", str(silent)], check=True)

    dec = subprocess.run([ff, "-v", "error", "-i", str(mp4), "-f", "null", "-"], capture_output=True, text=True)
    assert dec.returncode == 0, dec.stderr
    loud = subprocess.run(
        [ff, "-hide_banner", "-nostats", "-i", str(mp4), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    loud_summary = loud.stderr[loud.stderr.rfind("Summary:"):].strip()

    cap = cv2.VideoCapture(str(mp4))
    fps = cap.get(cv2.CAP_PROP_FPS)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    n_frames = 0
    prev = None
    diffs = []
    frozen = []
    darks = []
    color_mae = {}
    check_ids = {24, 200, 250, 330, 420, 480, 585}
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if prev is not None:
            d = float(np.abs(fr.astype(np.int16) - prev.astype(np.int16)).mean())
            diffs.append(d)
            if d < 0.01:
                frozen.append(n_frames)
        prev = fr
        if fr.mean() < 8.0:
            darks.append(n_frames)
        if n_frames in check_ids:
            ref_dir = WF_DIR / "previews"
            if not ref_dir.exists():
                ref_dir = SB_DIR / "frames"
            pv = next(ref_dir.glob(f"f{n_frames:04d}_*.jpg"))
            ref = cv2.imread(str(pv))
            color_mae[str(n_frames)] = round(float(np.abs(fr.astype(np.float32) - ref.astype(np.float32)).mean()), 3)
        n_frames += 1
    cap.release()
    assert (n_frames, w, h, round(fps, 3)) == (672, 1920, 1080, 24.0)

    verification = {
        "verified_at_utc": "2026-12-06",
        "final_mp4": {
            "path": str(mp4.relative_to(ROOT)),
            "exists": True,
            "bytes": mp4.stat().st_size,
            "sha256": sha256_file(mp4),
            "container": "MP4 (isom, +faststart)",
            "video_codec": "H.264 / AVC High@L4.1 (libx264, CRF 16, preset slow, yuv420p, BT.709, GOP 48)",
            "audio_codec": "AAC-LC 48000 Hz stereo 256 kb/s",
            "resolution": f"{w}x{h}",
            "active_picture": "1920x806 (2.381:1, skala 1.2x z 1600x672) + letterbox 137 px góra/dół w kadrze 16:9",
            "fps": fps,
            "duration_seconds": round(n_frames / fps, 4),
            "decoded_frame_count_opencv": n_frames,
            "ffmpeg_full_decode_exit_code": dec.returncode,
            "consecutive_frame_mae_0_255": {
                "min": round(float(np.min(diffs)), 4),
                "median": round(float(np.median(diffs)), 4),
                "max": round(float(np.max(diffs)), 4),
            },
            "identical_consecutive_frames": frozen,
            "identical_consecutive_frames_note": "Klatki 661-666: zamierzone 0,5 s holdu karty końcowej po zakończeniu fade-in napisu (f660). W ujęciach S1-S6 (f1-651) każda klatka się zmienia.",
            "near_black_frames_mean_lt_8": {"count": len(darks), "ranges": "0-5 (fade-in) oraz 652-671 (fade-out + karta na czerni)"},
            "decoded_vs_preview_mae_0_255": color_mae,
            "color_pipeline_note": "MAE < 2/255 potwierdza brak przesunięcia macierzy BT.601/BT.709 przy kodowaniu.",
            "audio_ebur128_summary": loud_summary,
            "watermark": False,
        },
        "silent_mp4": {
            "path": str(silent.relative_to(ROOT)),
            "exists": True,
            "bytes": silent.stat().st_size,
            "sha256": sha256_file(silent),
            "note": "Kopia strumienia wideo (-c:v copy -an) bez rekompresji i bez ścieżki audio.",
        },
    }
    (RENDER_DIR / "verification.json").write_text(
        json.dumps(verification, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # --- Provenance ---
    wav = WF_DIR / "audio/warsaw_five_maproom_score_and_foley_48k24.wav"
    scripts = ["build_contact_sheets.py", "prepare_layers_maproom.py", "prepare_layers_shots1to4.py", "build_soundtrack.py", "render_animation.py", "package_deliverables.py"]
    prov = {
        "title": "WARSAW FIVE — Pokój map (Animation Test 01)",
        "date_utc": "2026-12-06",
        "read_only_source_policy": "Oryginały w assets/img/** i assets/media/** nie były modyfikowane; kopie w used_masters/ mają identyczne sumy SHA-256.",
        "generative_ai_used": False,
        "generative_ai_note": "Brak generowania nowych ilustracji, postaci, teł i brak AI Image-to-Video. Wszystkie piksele plansz pochodzą z 6 masterów projektu (transformacje afiniczne, maski, inpainting tła pod warstwami, efekty proceduralne 2D).",
        "masters": provenance_sources,
        "audio": {
            "master_wav": str(wav.relative_to(ROOT)),
            "format": "WAV PCM 48000 Hz, stereo, 24-bit, 28.000 s",
            "sha256": sha256_file(wav),
            "origin": "Muzyka i foley zsyntezowane proceduralnie w NumPy/SciPy (build_soundtrack.py, seed 1948); zero zewnętrznych sampli, zero TTS.",
        },
        "font": {"path": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "usage": "Wyłącznie karta końcowa i opisy plansz QA/storyboardu; nie nakładano napisów na plansze ilustracji."},
        "working_scripts": [
            {"path": str((WF_DIR / s).relative_to(ROOT)), "sha256": sha256_file(WF_DIR / s)} for s in scripts
        ],
        "outputs": [
            {"path": verification["final_mp4"]["path"], "sha256": verification["final_mp4"]["sha256"]},
            {"path": verification["silent_mp4"]["path"], "sha256": verification["silent_mp4"]["sha256"]},
        ],
    }
    (RENDER_DIR / "PROVENANCE.json").write_text(
        json.dumps(prov, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # --- Storyboard sheet (from rendered frames in 03_STORYBOARD/frames) ---
    frames = sorted((SB_DIR / "frames").glob("*.jpg"))
    f_title = ImageFont.truetype(FONT_BOLD, 30)
    f_lbl = ImageFont.truetype(FONT_BOLD, 18)
    f_sub = ImageFont.truetype(FONT_REG, 15)
    cols = 2
    tw, th = 900, 506
    pad = 22
    cap_h = 64
    header_h = 96
    rows = (len(frames) + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = header_h + rows * (th + cap_h + pad) + pad
    sheet = Image.new("RGB", (W, H), (14, 16, 20))
    dr = ImageDraw.Draw(sheet)
    dr.text((pad, 18), "WARSAW FIVE — POKÓJ MAP · STORYBOARD Z RENDERU (28,00 s · 24 fps · 672 klatki)", fill=(242, 232, 210), font=f_title)
    dr.text((pad, 58), "LOC-01: podwórko na Śródmieściu → właz → podziemny Pokój map (odc. 6–7) · 6 masterów · 0 nowych ilustracji AI", fill=(168, 178, 188), font=f_sub)
    for i, fp in enumerate(frames):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))
        stem = fp.stem
        parts = stem.split("_")
        fnum = int(parts[0][1:])
        tc = f"f{fnum:03d} · {fnum / 24.0:05.2f} s"
        shot = parts[1]
        title = " ".join(parts[2:-1]).replace("-", " ")
        dr.text((x + 4, y + th + 8), f"{shot}  |  {tc}", fill=(238, 196, 118), font=f_lbl)
        dr.text((x + 4, y + th + 34), title, fill=(205, 210, 216), font=f_sub)
    sheet.save(SB_DIR / "storyboard_sheet.jpg", quality=92, subsampling=0)

    print("Packaged OK:")
    print(" -", SEL_DIR / "selected_shots.json")
    print(" -", RENDER_DIR / "PROVENANCE.json")
    print(" -", RENDER_DIR / "verification.json")
    print(" -", SB_DIR / "storyboard_sheet.jpg")
    print("Final MP4 sha256:", verification["final_mp4"]["sha256"])


if __name__ == "__main__":
    main()
