#!/usr/bin/env python3
"""Pakietowanie i weryfikacja wykonawcza Testu 05 — WARSAW FIVE: „Warszawa w świetle” (zoom & przejścia).

- Kopiuje 10 masterów do 05_RENDER/used_masters/ i wymusza zgodność SHA-256 z showcase_audit.json.
- Zapisuje 01_SOURCE_SELECTION/selected_shots.json.
- Pełne dekodowanie FFmpeg (-f null -), OpenCV (672 kl. 1920x1080 @ 24 fps), SPS VUI przez trace_headers,
  czystość pasów letterboxa (outer max <= 1), brak zamrożeń poza kartą końcową,
  MAE koloru 10 zdekodowanych klatek vs bezstratne PNG (< 3/255), ebur128=peak=true na finalnym AAC,
  kontrola kopii katalogowej (SHA-256 identyczny) oraz strażnik read-only istniejących assets/.
- Zapisuje verification.json, PROVENANCE.{json,md} oraz 19-klatkowy storyboard_sheet.jpg.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import shutil
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from render_animation import SHOTS, TRANSITIONS, SOLO_CHECK

ROOT = pathlib.Path(__file__).resolve().parents[3]
TEST_DIR = ROOT / "ANIMATION_TEST/05-warszawa-w-swietle"
SEL_DIR = TEST_DIR / "01_SOURCE_SELECTION"
SB_DIR = TEST_DIR / "03_STORYBOARD"
WF_DIR = TEST_DIR / "04_WORKING_FILES"
RENDER_DIR = TEST_DIR / "05_RENDER"
USED_DIR = RENDER_DIR / "used_masters"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

CATALOG_STEM = "act1-anim05-warszawa-w-swietle"
ALLOWED_NEW_ASSETS = {
    f"assets/media/acts/act-1/{CATALOG_STEM}.mp4",
    f"assets/media/acts/act-1/{CATALOG_STEM}.jpg",
    "assets/media/acts/act-1/captions.json",
    "assets/data/media-manifest.json",
}

SHOT_NOTES = {
    "S1": (
        "Otwarcie w chłodnym turkusie: symetryczny peron metra Centrum o 00:47, czerwone światła w tunelu i postacie "
        "rozstawione wzdłuż linii zbiegu. Najazd wzdłuż osi tunelu (z=1,045→1,155) buduje pęd przed przejściem T12."
    ),
    "S2": (
        "Najsilniejsza perspektywa jednopunktowa w zbiorze klatek kluczowych: ruchome schody ze złotą taśmą sufitową "
        "na x=800 i świecącymi mapami po bokach. Kamera kontynuuje najazd (z=1,085→1,185) — brak zmiany kierunku ruchu po T12."
    ),
    "S3": (
        "Wyjście z podziemia na „Patelnię”: schody prowadzą wzrok z lewego dołu ku czerwonemu „M”, iglicy PKiN (x≈1002) "
        "i złotej smudze światła po prawej. Diagonalny najazd w górę i w prawo (tx=825→898, ty=350→322) celuje w PKiN."
    ),
    "S4": (
        "Bursztynowa tarcza zegara PKiN z lotu ptaka nad morzem świateł miasta. Odwrócenie kierunku: cofnięcie z bliska "
        "zegara (z=1,170→1,075) odsłania piątkę na tarasie i panoramę nocnej Warszawy."
    ),
    "S5": (
        "Najmocniejszy kontrast kolorystyczny w repo: magenta i cyjan neonów na Pradze odbite w mokrym bruku. "
        "Najazd w głąb alejki (tx=790→705, z=1,055→1,170) po dynamicznym whip-panie z S4."
    ),
    "S6": (
        "Ciepłe bursztynowe okno piekarni w chłodnej turkusowej ulicy przed świtem. Counter-zoom: kamera cofa się z okna "
        "(z=1,155→1,050), odsłaniając parę spod bruku, rower i gasnący rząd latarni w prawo."
    ),
    "S7": (
        "Zimowy błękit zasypanych dachów Starego Miasta zestawiony ze złotą mapą na tarasowym stole w prawym dolnym rogu. "
        "Powolne cofnięcie (z=1,125→1,045) od stołu ku dachom i żółtemu tramwajowi na moście."
    ),
    "S8": (
        "Pastelowa mgła nad Wisłą ze szkieletem stadionu w tle i złotym planem ulic świecącym pod wodą w prawym dolnym rogu "
        "— dokładny odpowiednik kompozycyjny mapy z S7. Delikatny najazd nad taflę (z=1,045→1,130)."
    ),
    "S9": (
        "Las anten: czarne sylwetki dachów i wzlatujące ptaki na tle ognistego pomarańczowo-turkusowego zachodu z PKiN. "
        "Najazd w stronę zachodzącego nieba i ptaków (tx=812→896, z=1,045→1,140)."
    ),
    "S10": (
        "Finał w brzoskwiniowo-złotym świcie: czwórka siedząca na murku dachu przed wschodzącym słońcem i iglicą PKiN. "
        "Majestatyczne cofnięcie (z=1,135→1,045) odsłania pełną panoramę przed wygaszeniem do karty końcowej."
    ),
}

TRANSITION_NOTES = {
    "T12": ("T1→2 · Zoom-through tunelem (f64–80)", "Przelot w punkt zbiegu metra → oś ruchomych schodów; radial blur 5 próbek i ciepły rozbłysk."),
    "T23": ("T2→3 · Luma-wipe światłem (f128–144)", "Rozpuszczenie sterowane luminancją: złota taśma sufitu rozmywa się w niebo i smugę „Patelni”."),
    "T34": ("T3→4 · Match-zoom na PKiN (f192–208)", "anchor_glide: znak „M”/iglica ze schodów pokrywa się w centrum z tarczą zegara z lotu ptaka."),
    "T45": ("T4→5 · Whip-pan L→R (f256–272)", "Szarpnięty ruch w lewo ±300 px z overscanem i rozmyciem 47 px; bursztyn PKiN → magenta neenu."),
    "T56": ("T5→6 · Counter-zoom neon ↔ okno (f320–336)", "Najazd w neon spotyka cofnięcie od okna piekarni; kotwice współosiowe w połowie przejścia."),
    "T67": ("T6→7 · Zasłona chłodnej mgły (f384–400)", "Przejście od dołu kadru w chłodnym błękicie: ulica przed świtem → zasypane dachy."),
    "T78": ("T7→8 · Match mapy z wodą (f448–464)", "Złota mapa na stole (S7) i plan ulic pod wodą Wisły (S8) w tym samym rogu kadru; luma bloom."),
    "T89": ("T8→9 · Match na horyzoncie (f512–528)", "Pas poświaty na linii horyzontu przenosi pastelową mgłę Wisły w ognisty zachód nad dachami."),
    "T910": ("T9→10 · Zachód → świt (f576–592)", "Zoom handoff na słońcu: najazd w zachód przechodzi w cofnięcie od wschodu za czwórką na dachu."),
}

SOLO_LABELS = {
    "S1": "S1 · Metro Centrum, 00:47 — najazd w tunel",
    "S2": "S2 · Ruchome schody — oś symetrii i złote światło",
    "S3": "S3 · Schody „Patelni” — diagonalny najazd ku PKiN",
    "S4": "S4 · Tarcza zegara PKiN — cofnięcie nad miasto",
    "S5": "S5 · Neonowe podwórko Pragi — magenta i cyjan",
    "S6": "S6 · Okno piekarni — cofnięcie w turkusową ulicę",
    "S7": "S7 · Pierwszy śnieg — błękit dachów i złota mapa",
    "S8": "S8 · Mgła nad Wisłą — ulice pod powierzchnią wody",
    "S9": "S9 · Las anten — sylwetki i ptaki na tle zachodu",
    "S10": "S10 · Dach o świcie — pełna panorama z PKiN",
}

CONSIDERED_NOT_USED_REASONS = [
    ("keyframe-01-the-depot-at-dawn", "Ładne otwarcie świtem, ale w pokazie noc→świt świt jest zarezerwowany na pojedynczą kulminację S10."),
    ("keyframe-02-the-erased-street", "Silny biały błysk z prawej strony zdominowałby tonację; lepszy do osobnego testu motywu „zatartej ulicy”."),
    ("keyframe-03-bikes-on-the-bridge", "Piękna kratownica mostu; odrzucona, by nie powtarzać tematu mostu z Testów 02/04."),
    ("keyframe-08-the-kiosk-at-midnight", "Świetne ciepłe okno, ale dublowało rolę okna piekarni w S6 — wybrano mocniejszą perspektywę ulicy w S6."),
    ("keyframe-13-the-underpass-echo", "Kameralne zbliżenie Niny przy ścianie; S1 i S2 mają czystsze linie zbiegu dla zoom-through."),
    ("keyframe-14-the-ghost-stop", "Wykorzystana jako finał Testu 04 — wykluczona (0 powtórzeń plansz)."),
    ("keyframe-19-the-winter-peacock", "Bardzo mocna kandydatka zimowa; S7 wybrano dla pary kompozycyjnej mapa→woda z S8."),
    ("keyframe-20-the-catwalk-above-the-city", "Spektakularne reflektory dachu stadionu; zarezerwowana na pokaz stadionu / dachu bez mieszania z S9."),
    ("keyframe-22-the-extra-station / keyframe-23", "Podobna paleta stacji metra co S1 — wybrano najbardziej czytelny kadr S1 z zegarem 00:47."),
    ("location-national-stadium-night / act2-ep04-street-goes-dark / scene-07", "Plansze użyte lub pokrewne Teście 03 — pominięte dla świeżości zestawu i czystego finału w S10."),
]


def sha256_file(p: pathlib.Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_sps_vui(ff: str, mp4: pathlib.Path) -> dict:
    r = subprocess.run([
        ff, "-hide_banner", "-loglevel", "info", "-i", str(mp4), "-map", "0:v:0", "-c:v", "copy",
        "-bsf:v", "trace_headers", "-frames:v", "1", "-f", "null", "-",
    ], capture_output=True, text=True, check=True)
    fields = {}
    for key in ("profile_idc", "level_idc", "video_signal_type_present_flag", "colour_description_present_flag",
                "colour_primaries", "transfer_characteristics", "matrix_coefficients"):
        m = re.search(rf"\b{key}\s+[01]+\s+=\s+(\d+)", r.stderr)
        if m:
            fields[key] = int(m.group(1))
    return fields


def main() -> None:
    USED_DIR.mkdir(parents=True, exist_ok=True)
    audit = json.loads((SEL_DIR / "showcase_audit.json").read_text(encoding="utf-8"))
    by_path = {r["path"]: r for r in audit["selected"]}

    selected_records = []
    provenance_sources = []
    for shot, d in SHOTS.items():
        rel = d["src"]
        meta = by_path[rel]
        src_abs = ROOT / rel
        dst_abs = USED_DIR / src_abs.name
        shutil.copy2(src_abs, dst_abs)
        src_hash = sha256_file(src_abs)
        copy_hash = sha256_file(dst_abs)
        assert src_hash == copy_hash == meta["sha256"], rel
        f0, f1 = d["span"]
        (z0, tx0, ty0), (z1, tx1, ty1) = d["cam"]
        rec = {
            "shot": shot,
            "time_in_s": round(f0 / 24.0, 3), "time_out_s": round((f1 + 1) / 24.0, 3),
            "frames_span": [f0, f1],
            "source": rel,
            "visual_role_pl": meta["visual_role_pl"],
            "reason_pl": SHOT_NOTES[shot],
            "camera_start_z_tx_ty": [z0, tx0, ty0],
            "camera_end_z_tx_ty": [z1, tx1, ty1],
            "camera_easing": "smootherstep 6t^5-15t^4+10t^3 (zero jerk na końcach)",
            "width": meta["width"], "height": meta["height"], "bytes": meta["bytes"],
            "sha256": src_hash, "copy_in_render": str(dst_abs.relative_to(ROOT)),
            "copy_sha256_verified_identical": True,
            "used_in_tests_01_04": False,
        }
        selected_records.append(rec)
        provenance_sources.append({
            "shot": shot, "original_path": rel, "copied_path": str(dst_abs.relative_to(ROOT)),
            "resolution": "1600x672", "sha256": src_hash, "original_modified": False,
        })

    sel_json = {
        "project": "WARSAW FIVE — test animacji 05 (Warszawa w świetle — pokaz zoomów i przejść)",
        "date_utc": "2026-12-06",
        "mode": (
            "Pokaz czysto wizualny na wyraźne życzenie użytkownika („same efekty zoom i przejścia, fabuła nieważna”). "
            "Brak ciągu przyczynowego między lokacjami; dobór pod kompozycję, światło, kolor i kierunek ruchu kamery. "
            "Bez puppetów, bez separacji warstw postaci i bez cząsteczek — wyłącznie pełnoklatkowe ruchy kamery i 9 przejść."
        ),
        "visual_arc": "Turkus podziemi → złote światła nocy → magenta/cyjan neenu → bursztyn okna → zimowy błękit → pastelowa mgła Wisły → ognisty zachód → brzoskwiniowy świt",
        "rhythm_lock": "90 BPM @ 24 fps: 16 klatek = 1 beat; każde przejście 16 kl. startuje co 64 klatki (1 takt 4/4), szczyt na f=64k+8",
        "repo_audit_summary": {
            "repo_media_files_total": audit["repo_media_files_total"],
            "repo_masters_total_png_jpg": audit["repo_masters_total_png_jpg"],
            "candidates_reviewed_on_contact_sheets": audit["candidates_reviewed_on_contact_sheets"],
            "overlap_with_tests_01_04": audit["overlap_with_tests_01_04"],
        },
        "selection_count": len(selected_records),
        "selected_shots": selected_records,
        "transitions": [
            {"code": code, "from": a, "to": b, "frames": [d0, d1], "peak_frame": (d0 + d1) // 2,
             "peak_time_s": round(((d0 + d1) // 2) / 24.0, 3), "type": kind, "description_pl": TRANSITION_NOTES[code][1]}
            for code, a, b, d0, d1, kind in TRANSITIONS
        ],
        "considered_not_used": [{"note": n, "reason_pl": r} for n, r in CONSIDERED_NOT_USED_REASONS],
    }
    (SEL_DIR / "selected_shots.json").write_text(json.dumps(sel_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    mp4 = RENDER_DIR / "warsaw_five_warszawa_w_swietle_1080p24.mp4"
    silent = RENDER_DIR / "warsaw_five_warszawa_w_swietle_1080p24_silent.mp4"
    assert mp4.exists() and mp4.stat().st_size > 1_000_000
    if not silent.exists():
        subprocess.run([ff, "-v", "error", "-y", "-i", str(mp4), "-map", "0:v:0", "-c:v", "copy", "-an", str(silent)], check=True)

    dec = subprocess.run([ff, "-v", "error", "-i", str(mp4), "-f", "null", "-"], capture_output=True, text=True)
    assert dec.returncode == 0, dec.stderr
    probe = subprocess.run([ff, "-hide_banner", "-i", str(mp4)], capture_output=True, text=True)
    stream_lines = [ln.strip() for ln in probe.stderr.splitlines() if "Stream #" in ln]

    sps = read_sps_vui(ff, mp4)
    assert sps.get("profile_idc") == 100 and sps.get("level_idc") == 41, sps
    assert (sps.get("colour_primaries"), sps.get("transfer_characteristics"), sps.get("matrix_coefficients")) == (1, 1, 1), sps

    loud = subprocess.run(
        [ff, "-hide_banner", "-nostats", "-i", str(mp4), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    loud_summary = loud.stderr[loud.stderr.rfind("Summary:"):].strip()
    lufs_i = float(re.search(r"I:\s+(-?[\d.]+)\s+LUFS", loud_summary).group(1))
    true_peak = float(re.search(r"Peak:\s+(-?[\d.]+)\s+dBFS", loud_summary).group(1))
    lra = float(re.search(r"LRA:\s+(-?[\d.]+)\s+LU", loud_summary).group(1))
    assert -16.5 <= lufs_i <= -13.5, lufs_i
    assert true_peak <= -1.5, true_peak

    ref_dir = WF_DIR / "previews/ref_png"
    cap = cv2.VideoCapture(str(mp4))
    fps = cap.get(cv2.CAP_PROP_FPS)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    n_frames = 0
    prev = None
    diffs, frozen, darks = [], [], []
    color_mae = {}
    letterbox_edge_max = 0
    letterbox_outer_max = 0
    transition_black_edge_max = 0
    trans_frames = {f for _, _, _, d0, d1, _ in TRANSITIONS for f in range(d0, d1 + 1)}
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        letterbox_edge_max = max(letterbox_edge_max, int(fr[:137].max()), int(fr[943:].max()))
        letterbox_outer_max = max(letterbox_outer_max, int(fr[16:120].max()), int(fr[960:1064].max()))
        if n_frames in trans_frames and 12 <= n_frames <= 630:
            # Skrajne 2 kolumny i 2 wiersze aktywnego obrazu w czasie przejść nie mogą być czarne (brak odsłoniętych brzegów)
            pic = fr[137:943]
            edge_min_mean = min(float(pic[:, :2].mean()), float(pic[:, -2:].mean()),
                                float(pic[:2, :].mean()), float(pic[-2:, :].mean()))
            assert edge_min_mean > 3.0, f"Possible black border during transition at frame {n_frames}: mean={edge_min_mean}"
        if prev is not None:
            d = float(np.abs(fr.astype(np.int16) - prev.astype(np.int16)).mean())
            diffs.append(d)
            if d < 0.01:
                frozen.append(n_frames)
        prev = fr
        if fr.mean() < 8.0:
            darks.append(n_frames)
        ref_png = ref_dir / f"f{n_frames:04d}.png"
        if ref_png.exists():
            ref = cv2.imread(str(ref_png), cv2.IMREAD_COLOR)
            color_mae[str(n_frames)] = round(float(np.abs(fr.astype(np.float32) - ref.astype(np.float32)).mean()), 3)
        n_frames += 1
    cap.release()
    assert (n_frames, w, h, round(fps, 3)) == (672, 1920, 1080, 24.0), (n_frames, w, h, fps)
    assert letterbox_outer_max <= 1, letterbox_outer_max
    assert len(color_mae) == 10 and max(color_mae.values()) < 3.0, color_mae
    assert all((f <= 2) or (f >= 658) for f in frozen), frozen

    mod_del = subprocess.run(["git", "diff", "--name-only", "--diff-filter=MD", "HEAD", "--", "assets/"],
                             cwd=str(ROOT), capture_output=True, text=True, check=True).stdout.splitlines()
    unexpected_mods = [p for p in mod_del if p not in ALLOWED_NEW_ASSETS]
    assert not unexpected_mods, unexpected_mods
    # Istniejący captions.json aktu 1: dozwolone wyłącznie DODANIE klucza Testu 05 bez zmiany starych wpisów
    cap_rel = "assets/media/acts/act-1/captions.json"
    head_cap_raw = subprocess.run(["git", "show", f"HEAD:{cap_rel}"], cwd=str(ROOT),
                                  capture_output=True, text=True)
    if head_cap_raw.returncode == 0:
        old_caps = json.loads(head_cap_raw.stdout)
        new_caps = json.loads((ROOT / cap_rel).read_text(encoding="utf-8"))
        for k, v in old_caps.items():
            assert k in new_caps and new_caps[k] == v, f"Existing caption modified: {k}"
        assert set(new_caps) - set(old_caps) <= {CATALOG_STEM}, set(new_caps) - set(old_caps)
    added = sorted(set(
        subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "--", "assets/"],
                       cwd=str(ROOT), capture_output=True, text=True, check=True).stdout.splitlines()
    ) | set(
        subprocess.run(["git", "diff", "--cached", "--name-only", "--diff-filter=A", "--", "assets/"],
                       cwd=str(ROOT), capture_output=True, text=True, check=True).stdout.splitlines()
    ))
    assert all(p in ALLOWED_NEW_ASSETS for p in added), added

    catalog_mp4 = ROOT / f"assets/media/acts/act-1/{CATALOG_STEM}.mp4"
    catalog_info = None
    if catalog_mp4.exists():
        assert sha256_file(catalog_mp4) == sha256_file(mp4)
        catalog_info = {
            "path": str(catalog_mp4.relative_to(ROOT)),
            "poster": f"assets/media/acts/act-1/{CATALOG_STEM}.jpg",
            "sha256_identical_to_test_master": True,
            "bytes": catalog_mp4.stat().st_size,
        }

    verification = {
        "verified_at_utc": "2026-12-06",
        "test": "05-warszawa-w-swietle",
        "passed": True,
        "final_mp4": {
            "path": str(mp4.relative_to(ROOT)),
            "exists": True,
            "bytes": mp4.stat().st_size,
            "sha256": sha256_file(mp4),
            "container": "MP4 (isom, +faststart)",
            "ffmpeg_streams": stream_lines,
            "video_codec": "H.264 / AVC High@L4.1 (libx264, CRF 18, preset slow, yuv420p, BT.709, GOP 48)",
            "h264_sps_vui_trace_headers": sps,
            "audio_codec": "AAC-LC 48000 Hz stereo 256 kb/s",
            "resolution": f"{w}x{h}",
            "active_picture": "1920x806 (2.381:1, skala 1.2x z 1600x672) + letterbox 137 px góra/dół",
            "fps": fps,
            "duration_seconds": round(n_frames / fps, 4),
            "decoded_frame_count_opencv": n_frames,
            "ffmpeg_full_decode_exit_code": dec.returncode,
            "ffmpeg_decode_stderr": dec.stderr.strip(),
            "letterbox_outer_rows_max_pixel_value_0_255": letterbox_outer_max,
            "letterbox_macroblock_edge_max_pixel_value_0_255": letterbox_edge_max,
            "transition_frames_checked_for_black_borders": len(trans_frames),
            "transition_black_border_check": "PASS — skrajne 2 px aktywnego obrazu mają średnią > 3/255 we wszystkich 153 klatkach przejść (overscan gwarantowany wzorami anchor_glide / shift_with_overscan)",
            "existing_assets_modified_or_deleted": unexpected_mods,
            "new_assets_files_only_allowed_dropzone": added,
            "consecutive_frame_mae_0_255": {
                "min": round(float(np.min(diffs)), 4),
                "median": round(float(np.median(diffs)), 4),
                "max": round(float(np.max(diffs)), 4),
            },
            "identical_consecutive_frames": frozen,
            "identical_consecutive_frames_note": "Identyczne sąsiednie klatki wyłącznie na zamierzonym holdzie statycznej karty końcowej na czerni (od f658).",
            "near_black_frames_mean_lt_8_count": len(darks),
            "decoded_vs_lossless_preencode_png_mae_0_255": color_mae,
            "decoded_vs_lossless_preencode_png_mae_max": max(color_mae.values()),
            "color_pipeline_note": "Porównanie 10 zdekodowanych klatek H.264/yuv420p BT.709 (po jednej z każdego ujęcia S1–S10) z bezstratnymi PNG sprzed enkodowania.",
            "audio_loudness": {
                "integrated_lufs": lufs_i, "true_peak_dbtp": true_peak, "lra_lu": lra,
                "target": "I ≈ -16..-14 LUFS (cel -15 LUFS), TP ≤ -1.5 dBTP",
                "tempo_bpm": 90.0,
            },
            "audio_ebur128_summary": loud_summary,
            "source_containment": "Wszystkie 672 klatki sprawdzone asercją tx±800/z ⊆ [0,1600], ty±336/z ⊆ [0,672]; 20/20 kluczy także przy imporcie modułu.",
            "technique": "Pełnoklatkowe zoom/pan (INTER_CUBIC) + 9 przejść 2D; 0 puppetów, 0 separacji postaci, 0 AI",
            "watermark": False,
        },
        "silent_mp4": {
            "path": str(silent.relative_to(ROOT)),
            "exists": True,
            "bytes": silent.stat().st_size,
            "sha256": sha256_file(silent),
            "note": "Ten sam strumień H.264 co w finalnym MP4 (bez rekompresji, z VUI BT.709), bez ścieżki audio.",
        },
        "catalog_copy": catalog_info,
        "masters_sha256_verified": len(provenance_sources),
        "overlap_with_tests_01_04": [],
    }
    (RENDER_DIR / "verification.json").write_text(json.dumps(verification, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    wav = WF_DIR / "audio/warsaw_five_showcase_score_90bpm_48k24.wav"
    scripts = ["build_showcase_audit.py", "build_soundtrack.py", "render_animation.py", "package_deliverables.py"]
    prov = {
        "title": "WARSAW FIVE — Warszawa w świetle (Animation Test 05: Zoom & Transitions Showcase)",
        "date_utc": "2026-12-06",
        "read_only_source_policy": (
            "Oryginały w assets/img/** i assets/media/** nie były modyfikowane; wszystkie 10 kopii w used_masters/ ma "
            "identyczne sumy SHA-256. Jedynymi zmianami w assets/ są nowe pliki publikacji katalogowej wg WORKFLOW.md §8a "
            "oraz regenerowany assets/data/media-manifest.json."
        ),
        "generative_ai_used": False,
        "generative_ai_note": (
            "Brak nowych ilustracji AI, brak AI I2V, brak TTS. Wszystkie piksele pochodzą z 10 istniejących masterów "
            "projektu poddanych wyłącznie transformacjom afinicznym kamery/ekranu, rozmyciu radialnemu/kierunkowemu "
            "w 16-klatkowych oknach przejść, mieszaniu luminancyjnemu i typografii karty końcowej."
        ),
        "masters": provenance_sources,
        "audio": {
            "master_wav": str(wav.relative_to(ROOT)),
            "format": "WAV PCM 48000 Hz, stereo, 24-bit, 28.000 s (regenerowany przez build_soundtrack.py; poza Git)",
            "sha256": sha256_file(wav),
            "origin": "Muzyka 90 BPM i foley przejść zsyntezowane proceduralnie w NumPy/SciPy (seed 905); zero sampli, zero mowy.",
        },
        "font": {
            "path": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf (+ DejaVuSans-Bold.ttf w storyboardzie)",
            "usage": "Wyłącznie karta końcowa i opisy arkuszy; brak napisów na ilustracjach.",
        },
        "working_scripts": [{"path": str((WF_DIR / s).relative_to(ROOT)), "sha256": sha256_file(WF_DIR / s)} for s in scripts],
        "outputs": [
            {"path": verification["final_mp4"]["path"], "sha256": verification["final_mp4"]["sha256"], "bytes": mp4.stat().st_size},
            {"path": verification["silent_mp4"]["path"], "sha256": verification["silent_mp4"]["sha256"], "bytes": silent.stat().st_size},
        ] + ([{"path": catalog_info["path"], "sha256": sha256_file(catalog_mp4), "bytes": catalog_info["bytes"]}] if catalog_info else []),
    }
    (RENDER_DIR / "PROVENANCE.json").write_text(json.dumps(prov, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    md = [
        "# PROVENANCE — Test 05: Warszawa w świetle (zoom & przejścia)",
        "",
        "- **Data (UTC):** 2026-12-06",
        "- **Polityka źródeł:** read-only `assets/**`; 10/10 kopii w `used_masters/` ma SHA-256 identyczne z oryginałami.",
        "- **Generatywne AI:** NIE — zero nowych ilustracji, zero I2V, zero TTS.",
        "- **Powtórzenia z Testów 01–04:** BRAK (0/10 plansz).",
        f"- **Finalny MP4:** `{verification['final_mp4']['path']}` ({mp4.stat().st_size:,} B)",
        f"  - SHA-256: `{verification['final_mp4']['sha256']}`",
        f"- **Wersja niema:** `{verification['silent_mp4']['path']}` ({silent.stat().st_size:,} B)",
        f"  - SHA-256: `{verification['silent_mp4']['sha256']}`",
        f"- **SPS VUI (trace_headers):** `profile_idc={sps['profile_idc']}`, `level_idc={sps['level_idc']}`, BT.709 `{sps['colour_primaries']}/{sps['transfer_characteristics']}/{sps['matrix_coefficients']}`",
        f"- **Master audio:** `{prov['audio']['master_wav']}` — 48 kHz / 24-bit stereo, 28,000 s, 90 BPM",
        f"  - SHA-256: `{prov['audio']['sha256']}`",
        f"- **Głośność finalnego AAC:** {lufs_i:.1f} LUFS, True Peak {true_peak:.1f} dBTP, LRA {lra:.1f} LU",
    ]
    if catalog_info:
        md += ["", f"- **Kopia katalogowa (`WORKFLOW.md` §8a):** `{catalog_info['path']}` — SHA-256 identyczny z masterem testu."]
    md += [
        "",
        "## Użyte mastery (10 / 10 zweryfikowane SHA-256)",
        "",
        "| Ujęcie | Oryginał w repo | Kopia w `05_RENDER/used_masters/` | SHA-256 |",
        "|---|---|---|---|",
    ]
    for s in provenance_sources:
        md.append(f"| {s['shot']} | `{s['original_path']}` | `{pathlib.Path(s['copied_path']).name}` | `{s['sha256']}` |")
    md += ["", "## Skrypty robocze", ""]
    for sc in prov["working_scripts"]:
        md.append(f"- `{sc['path']}` — `{sc['sha256']}`")
    (RENDER_DIR / "PROVENANCE.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # --- Storyboard sheet: 19 frames (10 solo + 9 transition midpoints) ---
    frames = sorted((SB_DIR / "frames").glob("*.jpg"))
    assert len(frames) == 19, len(frames)
    captions = {}
    for s, fnum in SOLO_CHECK.items():
        captions[fnum] = (SOLO_LABELS[s], SHOT_NOTES[s].split(".")[0] + ".")
    for code, _, _, d0, d1, _ in TRANSITIONS:
        captions[(d0 + d1) // 2] = TRANSITION_NOTES[code]

    f_title = ImageFont.truetype(FONT_BOLD, 27)
    f_lbl = ImageFont.truetype(FONT_BOLD, 16)
    f_sub = ImageFont.truetype(FONT_REG, 13)
    cols, tw, th, pad, cap_h, header_h = 2, 880, 495, 22, 66, 96
    rows = (len(frames) + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = header_h + rows * (th + cap_h + pad) + pad
    sheet = Image.new("RGB", (W, H), (13, 16, 20))
    dr = ImageDraw.Draw(sheet)
    dr.text((pad, 16), "WARSAW FIVE — WARSZAWA W ŚWIETLE · STORYBOARD Z RENDERU (28,00 s · 24 fps · 90 BPM)",
            fill=(242, 232, 210), font=f_title)
    dr.text((pad, 56), "Pokaz zoomów i 9 przejść bez fabuły: 10 nowych plansz 1600×672 · metro → Patelnia → PKiN → neon → piekarnia → śnieg → Wisła → zachód → świt",
            fill=(168, 178, 188), font=f_sub)
    for i, fp in enumerate(frames):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))
        fnum = int(fp.stem.split("_")[0][1:])
        title_pl, desc_pl = captions[fnum]
        dr.text((x + 4, y + th + 6), f"{title_pl}  |  f{fnum:03d} · {fnum / 24.0:05.2f} s", fill=(238, 196, 118), font=f_lbl)
        line = ""
        for wd in desc_pl.split():
            if len(line) + len(wd) + 1 > 112:
                break
            line = (line + " " + wd).strip()
        dr.text((x + 4, y + th + 32), line, fill=(205, 210, 216), font=f_sub)
    sheet.save(SB_DIR / "storyboard_sheet.jpg", quality=88, subsampling=1)

    print("Packaged & verified OK:")
    print(f"  frames={n_frames} {w}x{h}@{fps:.3f} | ffmpeg exit={dec.returncode} | SPS VUI={sps}")
    print(f"  letterbox outer_max={letterbox_outer_max} mb_edge_max={letterbox_edge_max} | transition border check=PASS ({len(trans_frames)} frames)")
    print(f"  frozen={frozen}")
    print(f"  color MAE (10 solo PNGs): {color_mae}")
    print(f"  audio: I={lufs_i:.1f} LUFS | TP={true_peak:.1f} dBTP | LRA={lra:.1f} LU")
    print("  Final MP4 sha256:", verification["final_mp4"]["sha256"])
    print("  Final MP4 bytes:", mp4.stat().st_size)


if __name__ == "__main__":
    main()
