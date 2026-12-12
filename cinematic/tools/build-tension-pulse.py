#!/usr/bin/env python3
"""Tense pulsing stem for the FIVE VOICES dynamic score ('tense' layer).

Companion to build-piano-ambient.py, same house rules: no external samples,
everything synthesised deterministically with NumPy/SciPy. A slow heartbeat
pulse on D, a minor-second cluster that keeps scraping, a tremolo pad and
noise swells into every eighth bar — the tail folds back onto the head, so
the loop point is seamless.

Output: cinematic/assets/music/tension-pulse.ogg (48 kHz stereo Vorbis).

Regenerate with:  python3 cinematic/tools/build-tension-pulse.py
"""
from __future__ import annotations

import pathlib

import numpy as np
import scipy.signal as signal
import soundfile as sf

SR = 48000
LOOP_S = 64.0
N = int(SR * LOOP_S)
TAIL = int(SR * 4.0)
BUF = N + TAIL
RNG = np.random.default_rng(1939)

PULSE_S = 0.5            # 120 bpm heartbeat
SWELL_EVERY_S = 8.0      # swell into every eighth bar
TREMOLO_HZ = 1.5         # 64 s / (2/3 s) = 96 pełnych cykli — czysty loop
CLUSTER = [50, 53, 57, 58]  # D3 F3 A3 Bb3 — minor second na górze


def midi_hz(note: float) -> float:
    return 440.0 * 2.0 ** ((note - 69.0) / 12.0)


def place(buf: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    n = min(len(sig), len(buf) - i0)
    if n > 0:
        buf[i0 : i0 + n] += sig[:n] * gain


def stereo_pan(mono: np.ndarray, pan: float) -> np.ndarray:
    ang = (pan + 1.0) * np.pi / 4.0
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def pulse_hit(dur: float = 0.42) -> np.ndarray:
    """Heartbeat: deep sine with a fast decay plus a soft sub thump."""
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    body = np.sin(2 * np.pi * midi_hz(38) * t) * np.exp(-t / 0.16)
    sub = np.sin(2 * np.pi * midi_hz(26) * t) * np.exp(-t / 0.10) * 0.7
    attack = int(0.004 * SR)
    out = body + sub
    out[:attack] *= np.linspace(0.0, 1.0, attack)
    return out


def scrape(dur: float = 2.6) -> np.ndarray:
    """Minor-second dyad with a sharp, slightly metallic attack."""
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    out = np.zeros_like(t)
    for note, amp in ((69, 1.0), (70, 0.85)):  # A4 + Bb4
        f = midi_hz(note)
        for k, h in ((1, 1.0), (2, 0.35), (3, 0.18), (5, 0.07)):
            out += amp * h * np.sin(2 * np.pi * f * k * t + RNG.uniform(0, 2 * np.pi)) * np.exp(-t / (1.4 / k**0.6))
    attack = int(0.012 * SR)
    out[:attack] *= np.linspace(0.0, 1.0, attack)
    return out * 0.32


def build() -> np.ndarray:
    dry = np.zeros((BUF, 2), dtype=np.float64)

    # Heartbeat pulse across the whole buffer (tails fold back on loop).
    hit = pulse_hit()
    k = 0
    t0 = 0.0
    while t0 < LOOP_S + PULSE_S:
        accent = 1.0 if k % 4 == 0 else 0.55
        place(dry, stereo_pan(hit, -0.08 if k % 2 else 0.08), t0, 0.34 * accent)
        t0 += PULSE_S
        k += 1

    # Tremolo cluster pad — full buffer so the loop point is continuous.
    t_all = np.arange(BUF, dtype=np.float64) / SR
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * TREMOLO_HZ * t_all)
    for i, note in enumerate(CLUSTER):
        f = midi_hz(note)
        tone = 0.030 * trem * (np.sin(2 * np.pi * f * t_all + i)
                               + 0.35 * np.sin(2 * np.pi * f * 2.002 * t_all + 1.7 * i))
        dry += stereo_pan(tone, -0.35 + 0.22 * i)

    # Low pedal D1/D2, slowly breathing.
    for mult, amp in ((0.5, 0.045), (1.0, 0.03)):
        f = midi_hz(38) * mult
        breath = 0.75 + 0.25 * np.sin(2 * np.pi * (1.0 / LOOP_S) * 2 * t_all)
        tone = amp * breath * np.sin(2 * np.pi * f * t_all + 0.4 * mult)
        dry += stereo_pan(tone, 0.0)

    # Scrapes: one per eight seconds, alternating sides; one lands on the loop
    # point (placed at N so its peak folds onto the head of the buffer).
    for i, t0 in enumerate([t - SWELL_EVERY_S for t in range(0, int(LOOP_S) + 1, int(SWELL_EVERY_S))]):
        place(dry, stereo_pan(scrape(), 0.4 if i % 2 else -0.4), t0, 0.8)

    # Noise swell rising into every eighth bar.
    swell_len = int(2.4 * SR)
    swell_t = np.arange(swell_len, dtype=np.float64) / SR
    env = (swell_t / swell_t[-1]) ** 2
    sos = signal.butter(2, [300, 2400], btype="bandpass", fs=SR, output="sos")
    for t0 in [t - SWELL_EVERY_S for t in range(0, int(LOOP_S) + 1, int(SWELL_EVERY_S))]:
        noise = signal.sosfilt(sos, RNG.standard_normal(swell_len)) * env * 0.05
        place(dry, stereo_pan(noise, 0.0), t0)

    # Dark plate reverb.
    ir_len = int(1.1 * SR)
    ir_t = np.arange(ir_len, dtype=np.float64) / SR
    ir = RNG.standard_normal((ir_len, 2)) * np.exp(-ir_t / 0.32)[:, None]
    sos = signal.butter(2, 3000, btype="low", fs=SR, output="sos")
    ir = signal.sosfilt(sos, ir, axis=0)
    ir[: int(0.015 * SR)] *= np.linspace(0, 1, int(0.015 * SR))[:, None]
    ir /= np.sqrt(np.sum(ir ** 2, axis=0)).max()

    wet = np.empty_like(dry)
    for ch in range(2):
        wet[:, ch] = signal.fftconvolve(dry[:, ch], ir[:, ch], mode="full")[:BUF]

    mix = dry * 0.8 + wet * 0.3

    out = mix[:N].copy()
    out[:TAIL] += mix[N : N + TAIL]
    peak = np.max(np.abs(out)) + 1e-9
    return out / peak * 0.6


def main() -> None:
    out = build()
    dest = pathlib.Path(__file__).resolve().parents[1] / "assets/music/tension-pulse.ogg"
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Strumieniowy zapis OGG — jednorazowy zapis dużego bufora segfaultuje.
    with sf.SoundFile(dest, "w", SR, channels=2, format="OGG", subtype="VORBIS") as handle:
        step = SR * 4
        for i in range(0, len(out), step):
            handle.write(out[i : i + step])
    print(f"wrote {dest} ({dest.stat().st_size / 1024:.0f} KiB, {LOOP_S:.0f}s loop)")


if __name__ == "__main__":
    main()
