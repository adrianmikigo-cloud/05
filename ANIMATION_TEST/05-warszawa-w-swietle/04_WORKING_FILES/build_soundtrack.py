#!/usr/bin/env python3
"""Proceduralna muzyka + foley przejść dla Testu 05 — „Warszawa w świetle” (28,000 s, 90 BPM).

90 BPM @ 24 fps => 1 beat = 16 klatek (0,6667 s), 1 takt 4/4 = 64 klatki (2,6667 s).
Każde z 9 przejść zaczyna się na 1. nucie taktu (f=64k) i ma szczyt wizualny na ósemce (f=64k+8):
  k=1 f072  3,000 s  zoom-through tunelem (niski powiew + rozbłysk)
  k=2 f136  5,667 s  luma-wipe (szklany połysk)
  k=3 f200  8,333 s  match-zoom PKiN (zegarowy dzwon D5/A5)
  k=4 f264 11,000 s  whip-pan L->R (pasmowy powiew powietrza z panoramą)
  k=5 f328 13,667 s  counter-zoom neon -> piekarnia (cichy szum neenu wygaszony w ciepły akord)
  k=6 f392 16,333 s  zasłona mgły / śnieg (chłodny, wysoki szum filtrowany)
  k=7 f456 19,000 s  mapa -> woda Wisły (kropla + szklane arpeggio)
  k=8 f520 21,667 s  horyzont: mgła -> zachód (ciepły oddech)
  k=9 f584 24,333 s  zachód -> świt (narastający blask i rozwiązanie D-dur)

Zero sampli, zero TTS — deterministyczna synteza NumPy/SciPy (seed 905).
Wyjście: 48 kHz / 24-bit stereo WAV (poza Git), auto-kalibracja do ~-15,3 LUFS, TP <= -1,9 dBTP.
"""
from __future__ import annotations

import pathlib
import re
import subprocess
import wave

import imageio_ffmpeg
import numpy as np
from scipy import signal

WF = pathlib.Path(__file__).resolve().parent
OUT_DIR = WF / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
DUR = 28.0
N = int(SR * DUR)
FPS = 24
BEAT = 16.0 / FPS          # 0.666667 s (90 BPM)
BAR = 64.0 / FPS           # 2.666667 s
RNG = np.random.default_rng(905)


def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(round(dur * SR)), dtype=np.float64) / SR


def place(buf: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= len(buf) or i0 + len(sig) <= 0:
        return
    s0 = max(0, -i0)
    i0 = max(0, i0)
    n = min(len(sig) - s0, len(buf) - i0)
    if sig.ndim == 1:
        buf[i0:i0 + n] += sig[s0:s0 + n, None] * gain
    else:
        buf[i0:i0 + n] += sig[s0:s0 + n] * gain


def stereo_pan(mono: np.ndarray, pan) -> np.ndarray:
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi / 4.0
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def bandpass(x, lo, hi, order=3):
    return signal.sosfilt(signal.butter(order, [lo, hi], btype="bandpass", fs=SR, output="sos"), x, axis=0)


def lowpass(x, cutoff, order=2):
    return signal.sosfilt(signal.butter(order, cutoff, btype="low", fs=SR, output="sos"), x, axis=0)


def highpass(x, cutoff, order=2):
    return signal.sosfilt(signal.butter(order, cutoff, btype="high", fs=SR, output="sos"), x, axis=0)


def make_ir(rt60: float, predelay_ms: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    t = t_axis(rt60 * 1.15)
    env = np.exp(-6.91 * t / rt60)
    ir = np.zeros((len(t), 2))
    for ch in range(2):
        noise = rng.standard_normal(len(t))
        bright = bandpass(noise, 260, 5200, 2)
        dark = lowpass(noise, 900, 2)
        mix = np.exp(-t / 0.65)
        ir[:, ch] = (bright * mix + dark * (1 - mix)) * env
    ir = np.vstack([np.zeros((int(predelay_ms * SR / 1000), 2)), ir])
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9
    return ir.astype(np.float32)


IR_HALL = make_ir(2.5, 24.0, 91)


def reverb(x: np.ndarray, ir: np.ndarray, wet: float) -> np.ndarray:
    if x.ndim == 1:
        x = stereo_pan(x, 0.0)
    out = np.zeros_like(x, dtype=np.float32)
    for ch in range(2):
        out[:, ch] = signal.fftconvolve(x[:, ch], ir[:, ch])[: len(x)]
    return (x * (1 - wet) + out * wet).astype(np.float32)


def felt_piano(freq: float, dur: float = 2.8, vel: float = 1.0, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    B = 0.00025
    sig = np.zeros_like(t)
    for n, amp, tau in [(1, 1.0, 1.7), (2, 0.28, 0.95), (3, 0.10, 0.55), (4, 0.04, 0.32), (5.03, 0.018, 0.20)]:
        fn = n * freq * np.sqrt(1 + B * n * n)
        env = (1 - np.exp(-t / 0.004)) * (0.65 * np.exp(-t / tau) + 0.35 * np.exp(-t / (tau * 0.22)))
        sig += amp * env * np.sin(2 * np.pi * fn * t)
    hammer = bandpass(RNG.standard_normal(len(t)), 300, 1700, 2) * np.exp(-t / 0.011) * 0.10
    return stereo_pan(((sig * 0.30 + hammer) * vel).astype(np.float32), pan)


def glass_bell(freq: float, dur: float = 2.4, vel: float = 1.0, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    sig = np.zeros_like(t)
    for r, a, tau in [(1.0, 1.0, 1.1), (2.76, 0.25, 0.5), (5.40, 0.08, 0.25), (8.93, 0.03, 0.12)]:
        sig += a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / tau)
    sig *= (1 - np.exp(-t / 0.002)) * vel * 0.18
    return stereo_pan(sig.astype(np.float32), pan)


def clock_bell(freq: float = 587.33, dur: float = 3.0, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    sig = np.zeros_like(t)
    for r, a, tau in [(0.5, 0.35, 1.6), (1.0, 1.0, 1.9), (2.0, 0.32, 1.0), (2.76, 0.22, 0.6), (4.07, 0.10, 0.3)]:
        sig += a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / tau)
    sig *= (1 - np.exp(-t / 0.0015)) * 0.11
    return stereo_pan(sig.astype(np.float32), pan)


def pad_chord(freqs: list[float], dur: float, attack: float = 0.9, release: float = 1.6, cutoff: float = 950.0) -> np.ndarray:
    t = t_axis(dur)
    env = np.minimum(1.0, t / attack) * np.minimum(1.0, np.maximum(0.0, (dur - t) / release))
    env = env ** 1.3
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for f in freqs:
        for det, amp in [(-4.5, 0.5), (0.0, 0.6), (4.2, 0.5)]:
            fd = f * (2 ** (det / 1200.0))
            w = (np.sin(2 * np.pi * fd * t)
                 + 0.24 * np.sin(2 * np.pi * 2 * fd * t + 0.3)
                 + 0.10 * np.sin(2 * np.pi * 3 * fd * t + 0.7))
            breathe = 1.0 + 0.05 * np.sin(2 * np.pi * (1.0 / BAR) * t + f)
            if det <= 0:
                left += w * amp * breathe
            if det >= 0:
                right += w * amp * (2.0 - breathe)
    st = lowpass(np.stack([left, right], axis=1) / (len(freqs) * 2.2), cutoff, 2)
    return (st * env[:, None]).astype(np.float32)


def soft_pulse(pan: float = 0.0, gain: float = 0.16) -> np.ndarray:
    """Miękkie, niskie uderzenie w takt 90 BPM (bez agresywnego kicka klubowego)."""
    t = t_axis(0.45)
    f = 68.0 * np.exp(-t / 0.09) + 44.0
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.16)
    air = lowpass(RNG.standard_normal(len(t)), 220, 2) * np.exp(-t / 0.03) * 0.25
    sig = (body + air) * (1 - np.exp(-t / 0.004)) * gain
    return stereo_pan(sig.astype(np.float32), pan)


def air_swell(dur: float = 0.90, lo: float = 180.0, hi: float = 2200.0, p0: float = 0.0, p1: float = 0.0,
              gain: float = 0.08, reverse: bool = False) -> np.ndarray:
    t = t_axis(dur)
    u = np.clip(t / dur, 0.0, 1.0)
    env = (u ** 2.0 if reverse else np.sin(np.pi * u) ** 1.6)
    n = bandpass(RNG.standard_normal(len(t)), lo, hi, 2)
    sub = lowpass(RNG.standard_normal(len(t)), 120.0, 2) * 0.8
    mono = (n + sub * (1.0 if lo < 250 else 0.2)) * env * gain
    pan = p0 + (p1 - p0) * u
    return stereo_pan(mono.astype(np.float32), pan)


def water_drop(pan: float = 0.2, pitch: float = 1150.0) -> np.ndarray:
    t = t_axis(0.55)
    f_inst = pitch * np.exp(-t / 0.03) + 380.0
    ph = 2 * np.pi * np.cumsum(f_inst) / SR
    sig = np.sin(ph) * np.exp(-t / 0.055) * (1 - np.exp(-t / 0.001)) * 0.16
    return stereo_pan(sig.astype(np.float32), pan)


def master_chain(mix: np.ndarray, target_tp_db: float = -1.9) -> np.ndarray:
    fi, fo = int(0.25 * SR), int(1.30 * SR)
    env = np.ones(len(mix))
    env[:fi] = np.linspace(0, 1, fi)
    env[-fo:] = np.linspace(1, 0, fo) ** 1.35
    mix = mix * env[:, None]
    mix = highpass(mix, 22.0, 2)
    mix = np.tanh(mix * 1.16) / np.tanh(1.16)
    thr = 10 ** (-3.0 / 20.0)
    over = np.maximum(0.0, np.abs(mix) - thr)
    mix = np.sign(mix) * (np.minimum(np.abs(mix), thr) + np.tanh(over / (1.0 - thr)) * (1.0 - thr))
    up = signal.resample_poly(mix, 4, 1, axis=0)
    tp = float(np.max(np.abs(up)))
    mix = mix * ((10 ** (target_tp_db / 20.0)) / (tp + 1e-9))
    return mix.astype(np.float32)


def build() -> np.ndarray:
    t_all = np.arange(N) / SR
    stem_music = np.zeros((N, 2), dtype=np.float32)
    stem_pulse = np.zeros((N, 2), dtype=np.float32)
    stem_fx = np.zeros((N, 2), dtype=np.float32)
    stem_air = np.zeros((N, 2), dtype=np.float32)

    # Tło przestrzeni (bez fabuły: czysta atmosfera powietrza, od chłodu metra po ciepły poranek)
    air_n = lowpass(RNG.standard_normal((N, 2)), 520, 2) * 0.016 + bandpass(RNG.standard_normal((N, 2)), 600, 2400, 2) * 0.005
    warm_progress = np.clip((t_all - 12.0) / 14.0, 0.0, 1.0)
    breathe = 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t_all)
    stem_air += air_n * (breathe * (0.85 + 0.30 * warm_progress))[:, None]

    # --- Partytura w taktach 4/4 (90 BPM) ---
    chords = [
        # (start_bar, bars, freqs, cutoff, gain)
        (0, 2, [73.42, 110.00, 146.83, 174.61, 164.81], 620.0, 0.30),   # takty 1-2: Dm(add9) metro + schody
        (2, 2, [58.27, 87.31, 116.54, 146.83, 220.00, 261.63], 880.0, 0.32),  # takty 3-4: Bbmaj9 Patelnia + zegar PKiN
        (4, 1, [98.00, 146.83, 174.61, 220.00, 293.66], 980.0, 0.30),   # takt 5: Gm9 neon Pragi
        (5, 2, [58.27, 87.31, 116.54, 174.61, 220.00, 293.66], 1050.0, 0.33), # takty 6-7: Bbmaj9 piekarnia -> śnieg
        (7, 2, [87.31, 130.81, 174.61, 220.00, 261.63, 329.63], 1250.0, 0.35),# takty 8-9: Fmaj9 Wisła -> zachód
        (9, 2, [73.42, 110.00, 146.83, 185.00, 220.00, 329.63], 1550.0, 0.38),# takty 10-11: D-dur(add9) świt!
    ]
    for b0, nb, freqs, cut, g in chords:
        start = b0 * BAR
        dur = min(DUR - start + 0.02, nb * BAR + 1.0)
        place(stem_music, pad_chord(freqs, dur, attack=0.85, release=1.35, cutoff=cut), start, g)

    # Motyw 5 nut piątki + ósemkowe arpeggia prowadzące do D-dur
    D4, E4, F4, FS4, A4, C5, D5, E5 = 293.66, 329.63, 349.23, 369.99, 440.00, 523.25, 587.33, 659.25
    arp_patterns = {
        0: [D4, A4, F4, E4], 1: [D4, F4, A4, C5],
        2: [293.66, 349.23, 440.00, 523.25], 3: [349.23, 440.00, 587.33, 523.25],
        4: [392.00, 466.16, 587.33, 440.00],
        5: [349.23, 440.00, 523.25, 587.33], 6: [440.00, 523.25, 698.46, 587.33],
        7: [349.23, 440.00, 523.25, 659.25], 8: [440.00, 523.25, 587.33, 659.25],
        9: [D4, FS4, A4, E5], 10: [A4, D5, E5, FS4],
    }
    for bar_idx in range(10):
        t0 = bar_idx * BAR
        pat = arp_patterns[bar_idx]
        for beat_idx, freq in enumerate(pat):
            ts = t0 + beat_idx * BEAT
            if ts >= 26.1:
                continue
            vel = 0.27 if beat_idx in (0, 2) else 0.20
            if bar_idx >= 7:
                vel += 0.04
            pan = (-0.16 if beat_idx % 2 == 0 else 0.16)
            place(stem_music, felt_piano(freq, dur=2.4, vel=vel, pan=pan), ts, 1.0)

    # Puls na 1 i 3 takcie oraz delikatne „&” pod szczyt każdego przejścia
    for bar_idx in range(10):
        t0 = bar_idx * BAR
        place(stem_pulse, soft_pulse(0.0, 0.15 if bar_idx < 9 else 0.18), t0, 1.0)
        if bar_idx >= 1:
            place(stem_pulse, soft_pulse(0.0, 0.08), t0 + 2 * BEAT, 1.0)

    # --- 9 zsynchronizowanych foley przejść (szczyt na f_mid = 64k + 8 => BAR*k + BEAT/2) ---
    mids = {k: k * BAR + 0.5 * BEAT for k in range(1, 10)}
    # k=1 T12 zoom-through (3,000 s)
    place(stem_fx, reverb(air_swell(0.95, 120.0, 1800.0, -0.1, 0.1, 0.11), IR_HALL, 0.35), mids[1] - 0.47, 1.0)
    place(stem_music, glass_bell(587.33, 2.2, 0.28, 0.0), mids[1], 1.0)
    # k=2 T23 luma-wipe (5,667 s)
    for dt, f, p in [(-0.15, 880.0, -0.2), (0.0, 1174.66, 0.1), (0.16, 1396.91, 0.25)]:
        place(stem_music, glass_bell(f, 1.6, 0.22, p), mids[2] + dt, 1.0)
    # k=3 T34 zegar PKiN (8,333 s)
    place(stem_music, reverb(clock_bell(587.33, 3.0, 0.05), IR_HALL, 0.45), mids[3], 1.0)
    place(stem_fx, reverb(air_swell(0.7, 200.0, 2400.0, 0.0, 0.0, 0.05), IR_HALL, 0.3), mids[3] - 0.35, 1.0)
    # k=4 T45 whip-pan L->R (11,000 s)
    place(stem_fx, air_swell(0.62, 350.0, 5200.0, 0.85, -0.85, 0.13), mids[4] - 0.31, 1.0)
    # k=5 T56 neon -> piekarnia (13,667 s): cichy brzęk neenu wygaszony w ciepły dzwonek
    tn = t_axis(0.9)
    neon_hum = (np.sin(2 * np.pi * 100 * tn) + 0.4 * np.sin(2 * np.pi * 200 * tn)) * np.exp(-tn / 0.25) * 0.014
    place(stem_fx, stereo_pan(neon_hum.astype(np.float32), -0.15), mids[5] - 0.35, 1.0)
    place(stem_music, glass_bell(698.46, 2.0, 0.26, 0.1), mids[5], 1.0)
    # k=6 T67 zasłona śnieżnej mgły (16,333 s)
    place(stem_fx, reverb(air_swell(1.1, 900.0, 4800.0, -0.3, 0.3, 0.05), IR_HALL, 0.4), mids[6] - 0.55, 1.0)
    place(stem_music, glass_bell(1046.50, 2.2, 0.24, -0.15), mids[6], 1.0)
    # k=7 T78 mapa -> woda (19,000 s)
    place(stem_fx, reverb(water_drop(0.25, 1180.0), IR_HALL, 0.5), mids[7] - 0.04, 1.0)
    for dt, f, p in [(0.0, 523.25, -0.1), (0.16, 659.25, 0.05), (0.33, 880.0, 0.2)]:
        place(stem_music, glass_bell(f, 2.0, 0.25, p), mids[7] + dt, 1.0)
    # k=8 T89 horyzont: mgła -> zachód (21,667 s)
    place(stem_fx, reverb(air_swell(1.0, 160.0, 1600.0, 0.0, 0.0, 0.07), IR_HALL, 0.35), mids[8] - 0.5, 1.0)
    # k=9 T910 zachód -> świt (24,333 s): narastanie + rozwiązanie D-dur
    place(stem_fx, reverb(air_swell(1.25, 140.0, 2600.0, -0.1, 0.1, 0.075, reverse=True), IR_HALL, 0.4), mids[9] - 1.05, 1.0)
    place(stem_fx, reverb(air_swell(1.4, 1500.0, 7000.0, 0.0, 0.0, 0.035), IR_HALL, 0.5), mids[9], 1.0)
    place(stem_music, reverb(clock_bell(587.33, 3.2, 0.0), IR_HALL, 0.45), mids[9], 0.9)
    place(stem_music, glass_bell(739.99, 2.6, 0.28, -0.1), 25.667, 1.0)
    place(stem_music, glass_bell(880.0, 2.4, 0.26, 0.1), 26.333, 1.0)

    stem_music = reverb(stem_music, IR_HALL, wet=0.27)
    duck = np.ones(N)
    for k in (1, 3, 4, 9):
        duck -= 0.14 * np.exp(-0.5 * ((t_all - mids[k]) / 0.16) ** 2)
    arc = 0.90 + 0.28 * np.clip((t_all - 15.0) / 9.5, 0.0, 1.0)
    mix = stem_air * 1.0 + stem_pulse * 1.0 + stem_fx * 1.0 + stem_music * (duck * arc)[:, None]
    return master_chain(mix, target_tp_db=-1.9)


def write_wav_24(path: pathlib.Path, audio: np.ndarray) -> None:
    pcm = np.clip(audio, -1.0, 1.0)
    ints = (pcm * 8388607.0).astype(np.int32)
    b = np.zeros((ints.size, 3), dtype=np.uint8)
    u = ints.reshape(-1).astype(np.uint32)
    b[:, 0] = u & 0xFF
    b[:, 1] = (u >> 8) & 0xFF
    b[:, 2] = (u >> 16) & 0xFF
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(3)
        wf.setframerate(SR)
        wf.writeframes(b.tobytes())


def measure_ebur128(path: pathlib.Path) -> tuple[float, float, float]:
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    r = subprocess.run([ff, "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = r.stderr[r.stderr.rfind("Summary:"):]
    return (
        float(re.search(r"I:\s+(-?[\d.]+)\s+LUFS", s).group(1)),
        float(re.search(r"Peak:\s+(-?[\d.]+)\s+dBFS", s).group(1)),
        float(re.search(r"LRA:\s+(-?[\d.]+)\s+LU", s).group(1)),
    )


if __name__ == "__main__":
    raw = build()
    out = OUT_DIR / "warsaw_five_showcase_score_90bpm_48k24.wav"
    write_wav_24(out, raw)
    i0, tp0, lra0 = measure_ebur128(out)
    print(f"Pass 1: I={i0:.1f} LUFS | TP={tp0:.2f} dBTP | LRA={lra0:.1f} LU")
    target_i = -15.2
    if abs(i0 - target_i) > 0.15:
        gain_db = target_i - i0
        g = 10 ** (gain_db / 20.0)
        max_tp = 10 ** (-1.95 / 20.0)
        thr = max_tp / g
        knee = thr * 0.87  # dotyka wyłącznie górnych ~1,2 dB szczytów
        head = max(1e-6, thr - knee)
        mag = np.abs(raw)
        lim = np.sign(raw) * (np.minimum(mag, knee) + np.tanh(np.maximum(0.0, mag - knee) / head) * head)
        cand = lim * g
        for it in range(3):
            write_wav_24(out, cand.astype(np.float32))
            ic, tpc, lrac = measure_ebur128(out)
            if abs(ic - target_i) <= 0.08 and tpc <= -1.85:
                break
            cand *= 10 ** ((target_i - ic) / 20.0)
            up = signal.resample_poly(cand, 4, 1, axis=0)
            tp_now = float(np.max(np.abs(up)))
            if tp_now > 10 ** (-1.86 / 20.0):
                # dodatkowe zawężenie kolana limitera tylko o brakujący ułamek dB
                cand *= (10 ** (-1.90 / 20.0)) / tp_now
        raw = cand.astype(np.float32)
        write_wav_24(out, raw)
        i0, tp0, lra0 = measure_ebur128(out)
        print(f"Calibrated (soft-knee peaks + {gain_db:+.2f} dB): I={i0:.1f} LUFS | TP={tp0:.2f} dBTP | LRA={lra0:.1f} LU")
    print(f"Wrote {out} ({DUR:.3f}s, {SR} Hz stereo 24-bit)")
    for b in range(10):
        i_a, i_b = int(b * BAR * SR), int(min(DUR, (b + 1) * BAR) * SR)
        seg = raw[i_a:i_b]
        print(f"  bar {b+1:02d} ({b*BAR:5.2f}-{min(DUR,(b+1)*BAR):5.2f}s) RMS: {20*np.log10(np.sqrt(np.mean(seg**2))+1e-12):6.2f} dBFS")
