#!/usr/bin/env python3
"""Atmospheric felt-piano loop for the FIVE VOICES background score.

Follows the house rule of ANIMATION_TEST/build_soundtrack.py: no external
audio samples — everything is synthesised deterministically with NumPy/SciPy.
A soft felt-piano (damped partials, hammer noise) plays a slow eight-chord
progression over a warm pad and a whisper of room air. The tail of every
voice and of the reverb is folded back onto the head of the buffer, so the
loop point is seamless.

Output: cinematic/assets/music/piano-ambient.ogg (48 kHz stereo Vorbis).

Regenerate with:  python3 cinematic/tools/build-piano-ambient.py
"""
from __future__ import annotations

import pathlib

import numpy as np
import scipy.signal as signal
import soundfile as sf

SR = 48000
LOOP_S = 64.0
N = int(SR * LOOP_S)
TAIL = int(SR * 4.0)  # room for note + reverb tails that fold back on loop
BUF = N + TAIL
RNG = np.random.default_rng(1948)  # the historic tram again

# Eight bars of eight seconds: Am9 · Fmaj7 · Cmaj7 · G6 · Dm9 · Fmaj7 · Em7 · Esus4
# Voiced like a felt piano at the keyboard: bass root, close colour on top.
PROGRESSION = [
    (45, [64, 67, 71, 74]),  # A2 · E4 G4 B4 D5   Am9
    (41, [60, 65, 69, 72]),  # F2 · C4 F4 A4 C5   Fmaj7
    (48, [64, 67, 72, 76]),  # C3 · E4 G4 C5 E5   Cmaj7
    (43, [62, 67, 71, 74]),  # G2 · D4 G4 B4 D5   G6/9 colour
    (38, [65, 69, 72, 76]),  # D2 · F4 A4 C5 E5   Dm9
    (41, [60, 65, 72, 77]),  # F2 · C4 F4 C5 F5   Fmaj7
    (40, [64, 67, 71, 76]),  # E2 · E4 G4 B4 E5   Em7
    (40, [62, 66, 71, 74]),  # E2 · D4 F#4 B4 D5  Esus4 — falls back to Am
]
BAR_S = LOOP_S / len(PROGRESSION)


def midi_hz(note: float) -> float:
    return 440.0 * 2.0 ** ((note - 69.0) / 12.0)


def felt_note(freq: float, dur: float, gain: float, rng: np.random.Generator) -> np.ndarray:
    """One felt-piano strike: damped inharmonic partials + soft hammer noise."""
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    out = np.zeros_like(t)
    inharmonicity = 0.0004
    for k in range(1, 7):
        partial = freq * k * np.sqrt(1.0 + inharmonicity * k * k)
        if partial > SR * 0.45:
            break
        amp = gain / (k ** 1.6)
        # felt damps the highs first — higher partials die quicker.
        tau = 3.6 / (k ** 0.9)
        out += amp * np.sin(2 * np.pi * partial * t + rng.uniform(0, 2 * np.pi)) * np.exp(-t / tau)
    attack = int(0.008 * SR)
    if attack and len(out) > attack:
        out[:attack] *= np.linspace(0.0, 1.0, attack)
    hammer = rng.standard_normal(min(len(out), int(0.03 * SR))) * gain * 0.05
    if len(hammer):
        sos = signal.butter(2, [800, 3200], btype="bandpass", fs=SR, output="sos")
        hammer = signal.sosfilt(sos, hammer)
        out[: len(hammer)] += hammer * np.exp(-np.arange(len(hammer)) / (0.01 * SR))
    return out


def place(buf: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    n = min(len(sig), len(buf) - i0)
    if n > 0:
        buf[i0 : i0 + n] += sig[:n] * gain


def stereo_pan(mono: np.ndarray, pan: float) -> np.ndarray:
    ang = (pan + 1.0) * np.pi / 4.0
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def pinkish(n: int, rng: np.random.Generator) -> np.ndarray:
    white = rng.standard_normal(n)
    b = signal.lfilter([0.049922035, -0.095993537, 0.050612699, -0.004408786],
                       [1, -2.494956002, 2.017265875, -0.522189400], white)
    return b / (np.max(np.abs(b)) + 1e-9)


def build() -> np.ndarray:
    dry = np.zeros((BUF, 2), dtype=np.float64)

    # Piano: one strike per bar on the downbeat plus a slow inner voice.
    for bar, (bass, chord) in enumerate(PROGRESSION):
        t0 = bar * BAR_S
        place(dry, stereo_pan(felt_note(midi_hz(bass), 9.0, 0.30, RNG), -0.25), t0)
        for i, note in enumerate(chord):
            pan = -0.45 + 0.3 * i
            place(dry, stereo_pan(felt_note(midi_hz(note), 8.0, 0.16, RNG), pan), t0 + 0.02 * i)
        # A soft echo of the third of the chord halfway through the bar.
        place(dry, stereo_pan(felt_note(midi_hz(chord[1] + 12), 5.0, 0.07, RNG), 0.35),
              t0 + BAR_S * 0.55)

    # Pad: root and fifth an octave down, five-second attack, one per bar.
    t_all = np.arange(BUF, dtype=np.float64) / SR
    for bar, (bass, _chord) in enumerate(PROGRESSION):
        t0 = bar * BAR_S
        seg = np.arange(int((BAR_S + 3.0) * SR), dtype=np.float64) / SR
        env = np.minimum(seg / 5.0, 1.0) * np.exp(-np.maximum(seg - BAR_S, 0) / 1.6)
        for mult, amp in ((0.5, 0.05), (1.0, 0.035), (1.5, 0.02)):
            f = midi_hz(bass) * mult
            tone = amp * env * (np.sin(2 * np.pi * f * seg)
                                + 0.4 * np.sin(2 * np.pi * f * 1.003 * seg + 1.1))
            place(dry, stereo_pan(tone, 0.0), t0)

    # Room air, very quiet, looped from a fixed seed.
    air = pinkish(BUF, RNG)[:, None] * 0.012
    dry += air * np.array([1.0, 0.92])

    # Small-plate reverb: exponentially decaying noise IR, deterministic.
    ir_len = int(1.4 * SR)
    ir_t = np.arange(ir_len, dtype=np.float64) / SR
    ir = RNG.standard_normal((ir_len, 2)) * np.exp(-ir_t / 0.45)[:, None]
    sos = signal.butter(2, 5200, btype="low", fs=SR, output="sos")
    ir = signal.sosfilt(sos, ir, axis=0)
    ir[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]  # pre-delay ramp
    ir /= np.sqrt(np.sum(ir ** 2, axis=0)).max()

    wet = np.empty_like(dry)
    for ch in range(2):
        wet[:, ch] = signal.fftconvolve(dry[:, ch], ir[:, ch], mode="full")[:BUF]

    mix = dry * 0.78 + wet * 0.34

    # Fold the tail back onto the head so the loop point is seamless.
    out = mix[:N].copy()
    out[:TAIL] += mix[N : N + TAIL]
    peak = np.max(np.abs(out)) + 1e-9
    return out / peak * 0.62


def main() -> None:
    out = build()
    dest = pathlib.Path(__file__).resolve().parents[1] / "assets/music/piano-ambient.ogg"
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Zapis kawałkami: jednorazowy zapis dużej paczki w tej wersji
    # libsndfile+Vorbis segfaultuje w sandboxie, strumień przechodzi.
    with sf.SoundFile(dest, "w", SR, channels=2, format="OGG", subtype="VORBIS") as handle:
        step = SR * 4
        for i in range(0, len(out), step):
            handle.write(out[i : i + step])
    print(f"wrote {dest} ({dest.stat().st_size / 1024:.0f} KiB, {LOOP_S:.0f}s loop)")


if __name__ == "__main__":
    main()
