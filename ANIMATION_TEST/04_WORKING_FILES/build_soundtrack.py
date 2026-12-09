#!/usr/bin/env python3
"""Procedural original score + foley/ambience design for the 28s WARSAW FIVE animation test.

No external audio samples are used: everything is synthesised deterministically with
NumPy/SciPy (felt-piano 5-note motif for the five kids, warm evolving pad, courtyard rain,
screenplay-accurate 3..2..4 underground knocks, stone rumble, chamber drips, cassette clicks).
Output: 48 kHz / 24-bit stereo WAV.
"""
from __future__ import annotations

import pathlib
import wave

import numpy as np
from scipy import signal

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "ANIMATION_TEST/04_WORKING_FILES/audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
DUR = 28.0
N = int(SR * DUR)
RNG = np.random.default_rng(1948)  # year of the historic tram in project props


def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR), dtype=np.float64) / SR


def place(buf: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= len(buf):
        return
    n = min(len(sig), len(buf) - i0)
    if sig.ndim == 1:
        buf[i0:i0 + n] += sig[:n, None] * gain
    else:
        buf[i0:i0 + n] += sig[:n] * gain


def stereo_pan(mono: np.ndarray, pan: float) -> np.ndarray:
    """Constant-power pan: -1 left .. +1 right."""
    ang = (pan + 1.0) * np.pi / 4.0
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def bandpass(x: np.ndarray, lo: float, hi: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, [lo, hi], btype="bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def lowpass(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def highpass(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def make_ir(rt60: float = 2.6, predelay_ms: float = 22.0, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    dur = rt60 * 1.15
    t = t_axis(dur)
    env = np.exp(-6.91 * t / rt60)
    ir = np.zeros((len(t), 2))
    for ch in range(2):
        noise = rng.standard_normal(len(t))
        # Darker tail over time: blend bright early + dark late
        bright = bandpass(noise, 250, 5200, 2)
        dark = lowpass(noise, 1100, 2)
        mix = np.exp(-t / 0.6)
        ir[:, ch] = (bright * mix + dark * (1 - mix)) * env
    # Early reflections (courtyard stone / vault)
    for delay_ms, g in [(19, 0.35), (31, 0.28), (47, 0.22), (73, 0.16), (109, 0.11)]:
        idx = int(delay_ms * SR / 1000)
        ir[idx, 0] += g * (1 if delay_ms % 2 else -1)
        ir[idx + 37, 1] += g * 0.9
    pre = np.zeros((int(predelay_ms * SR / 1000), 2))
    ir = np.vstack([pre, ir])
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9
    return ir.astype(np.float32)


IR_COURTYARD = make_ir(rt60=1.1, predelay_ms=12.0, seed=11)
IR_CHAMBER = make_ir(rt60=3.1, predelay_ms=26.0, seed=23)


def reverb(x: np.ndarray, ir: np.ndarray, wet: float) -> np.ndarray:
    if x.ndim == 1:
        x = stereo_pan(x, 0.0)
    out = np.zeros_like(x, dtype=np.float32)
    for ch in range(2):
        out[:, ch] = signal.fftconvolve(x[:, ch], ir[:, ch])[: len(x)]
    return (x * (1 - wet) + out * wet).astype(np.float32)


def felt_piano(freq: float, dur: float = 3.6, vel: float = 1.0) -> np.ndarray:
    t = t_axis(dur)
    B = 0.00028
    sig = np.zeros_like(t)
    partials = [(1, 1.0, 1.9), (2, 0.32, 1.1), (3, 0.12, 0.65), (4, 0.05, 0.38), (5.04, 0.025, 0.25)]
    for n, amp, tau in partials:
        fn = n * freq * np.sqrt(1 + B * n * n)
        env = (1 - np.exp(-t / 0.004)) * (0.65 * np.exp(-t / tau) + 0.35 * np.exp(-t / (tau * 0.22)))
        sig += amp * env * np.sin(2 * np.pi * fn * t)
    # Felt hammer transient (soft thump + noise)
    hammer = bandpass(RNG.standard_normal(len(t)), 300, 1800, 2) * np.exp(-t / 0.012) * 0.12
    sig = (sig * 0.32 + hammer) * vel
    # Stereo: tiny Haas + sympathetic detune on right
    right = np.roll(sig, 11) * 0.96
    return np.stack([sig, right], axis=1).astype(np.float32)


def pad_chord(freqs: list[float], dur: float, attack: float = 1.4, release: float = 2.2, cutoff: float = 900.0) -> np.ndarray:
    t = t_axis(dur)
    env = np.minimum(1.0, t / attack) * np.minimum(1.0, np.maximum(0.0, (dur - t) / release))
    env = env ** 1.4
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for f in freqs:
        for det, amp in [(-4.5, 0.5), (0.0, 0.6), (4.2, 0.5)]:
            fd = f * (2 ** (det / 1200.0))
            # Soft string/synth timbre: fundamental + warm odd/even low harmonics
            wave_f = (
                np.sin(2 * np.pi * fd * t)
                + 0.28 * np.sin(2 * np.pi * 2 * fd * t + 0.3)
                + 0.14 * np.sin(2 * np.pi * 3 * fd * t + 0.7)
                + 0.05 * np.sin(2 * np.pi * 4 * fd * t)
            )
            breathe = 1.0 + 0.06 * np.sin(2 * np.pi * 0.23 * t + f)
            if det <= 0:
                left += wave_f * amp * breathe
            if det >= 0:
                right += wave_f * amp * (2.0 - breathe)
    st = np.stack([left, right], axis=1) / (len(freqs) * 2.2)
    st = lowpass(st, cutoff, 2)
    return (st * env[:, None]).astype(np.float32)


def knock(strength: float = 1.0) -> np.ndarray:
    t = t_axis(1.4)
    modes = [(58, 0.32, 0.9), (116, 0.22, 0.65), (247, 0.13, 0.42), (418, 0.08, 0.25), (690, 0.045, 0.14)]
    sig = np.zeros_like(t)
    for f, tau, amp in modes:
        # Slight downward pitch drop of a struck stone/wood door
        f_inst = f * (1.0 - 0.04 * np.minimum(1.0, t / 0.03))
        phase = 2 * np.pi * np.cumsum(f_inst) / SR
        sig += amp * np.sin(phase) * np.exp(-t / tau)
    click = bandpass(RNG.standard_normal(len(t)), 400, 3200, 2) * np.exp(-t / 0.006) * 0.55
    sig = (sig + click) * (1 - np.exp(-t / 0.0008)) * strength * 0.55
    return stereo_pan(sig.astype(np.float32), -0.08)


def water_drip(pan: float, pitch: float = 1300.0) -> np.ndarray:
    t = t_axis(0.5)
    f_inst = pitch * np.exp(-t / 0.028) + 420.0
    phase = 2 * np.pi * np.cumsum(f_inst) / SR
    sig = np.sin(phase) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.001)) * 0.25
    return stereo_pan(sig.astype(np.float32), pan)


def mech_click(pan: float = 0.35, heavy: float = 1.0) -> np.ndarray:
    t = t_axis(0.25)
    n = bandpass(RNG.standard_normal(len(t)), 1200, 6500, 2) * np.exp(-t / 0.0025)
    body = np.sin(2 * np.pi * 820 * t) * np.exp(-t / 0.018) * 0.4
    spring = np.sin(2 * np.pi * 240 * t) * np.exp(-t / 0.04) * 0.2 * heavy
    sig = (n * 0.5 + body + spring) * (1 - np.exp(-t / 0.0004)) * 0.35
    return stereo_pan(sig.astype(np.float32), pan)


def build() -> np.ndarray:
    # --- STEM 1: Rain & courtyard air (0 .. 14.5s) ---
    rain_raw_l = RNG.standard_normal(N)
    rain_raw_r = RNG.standard_normal(N)
    rain_l = bandpass(rain_raw_l, 500, 6500, 2) * 0.11 + lowpass(rain_raw_l, 220, 2) * 0.16
    rain_r = bandpass(rain_raw_r, 500, 6500, 2) * 0.11 + lowpass(rain_raw_r, 220, 2) * 0.16
    rain = np.stack([rain_l, rain_r], axis=1)
    # Gust modulation
    t_all = np.arange(N) / SR
    gust = 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t_all + 0.5) + 0.06 * np.sin(2 * np.pi * 0.37 * t_all)
    rain *= gust[:, None]
    # Individual near droplets hitting stone (stochastic transients)
    drops = np.zeros(N)
    n_drops = 2600
    idxs = RNG.integers(0, int(13.2 * SR), n_drops)
    amps = RNG.uniform(0.03, 0.16, n_drops) ** 1.6
    dt = np.arange(int(0.008 * SR)) / SR
    kern = np.exp(-dt / 0.0012)
    for i, a in zip(idxs, amps):
        end = min(N, i + len(kern))
        drops[i:end] += a * kern[: end - i] * (1 if RNG.random() > 0.5 else -1)
    drops_st = np.stack([
        bandpass(drops, 1400, 6000, 2),
        bandpass(np.roll(drops, 43), 1400, 6000, 2),
    ], axis=1)
    rain += drops_st * 0.7
    # Outdoor -> underground occlusion envelope (muffle 12.4..14.2s, fade out by 15.5s)
    env_rain = np.ones(N)
    env_rain[: int(0.8 * SR)] = np.linspace(0.0, 1.0, int(0.8 * SR))
    muffle = np.clip((t_all - 12.4) / 2.2, 0.0, 1.0)
    fade_under = np.clip((15.4 - t_all) / 1.6, 0.0, 1.0)
    env_rain *= fade_under
    rain_dark = lowpass(rain, 520, 2)
    rain_mix = rain * (1 - muffle[:, None] * 0.85) + rain_dark * (muffle[:, None] * 0.85)
    stem_rain = reverb(rain_mix * env_rain[:, None], IR_COURTYARD, wet=0.22)

    # --- STEM 2: Underground knocks (3 .. 2 .. 4, screenplay rhythm) ---
    stem_knocks = np.zeros((N, 2), dtype=np.float32)
    knock_times = [4.50, 5.00, 5.50, 6.50, 7.00, 7.75, 8.00, 8.25, 8.50]
    for k_i, kt in enumerate(knock_times):
        g = 1.0 if k_i in (0, 3, 5) else 0.78
        place(stem_knocks, knock(g), kt, 1.0)
    stem_knocks = reverb(stem_knocks, IR_CHAMBER, wet=0.48)

    # --- STEM 3: Distant thunder + hatch rumble & descent whoosh ---
    stem_fx = np.zeros((N, 2), dtype=np.float32)
    brown = np.cumsum(RNG.standard_normal((N, 2)), axis=0)
    brown = highpass(brown, 18.0, 2)
    brown = lowpass(brown, 140.0, 3)
    brown /= np.max(np.abs(brown)) + 1e-9
    # Distant thunder around 1.3s and 4.3s
    th_env = np.exp(-np.maximum(0, t_all - 1.2) / 1.4) * (t_all >= 1.2) * 0.32
    th_env += np.exp(-np.maximum(0, t_all - 4.35) / 0.9) * (t_all >= 4.35) * 0.22
    # Hatch stone rumble 9.0..13.4s
    hatch_env = np.clip((t_all - 9.0) / 1.4, 0, 1) * np.clip((13.6 - t_all) / 1.0, 0, 1) * 0.28
    stem_fx += brown * (th_env + hatch_env)[:, None]
    # Airy descent whoosh swelling into the light transition (11.6..14.0s)
    air = bandpass(RNG.standard_normal((N, 2)), 220, 2200, 2)
    wh_env = np.exp(-0.5 * ((t_all - 12.9) / 0.75) ** 2) * 0.16
    stem_fx += air * wh_env[:, None]
    stem_fx = reverb(stem_fx.astype(np.float32), IR_CHAMBER, wet=0.3)

    # --- STEM 4: Subterranean room tone, drips, cassette foley ---
    stem_room = np.zeros((N, 2), dtype=np.float32)
    room_air = lowpass(RNG.standard_normal((N, 2)), 320, 2) * 0.018
    room_env = np.clip((t_all - 13.0) / 2.0, 0, 1) * np.clip((27.4 - t_all) / 1.4, 0, 1)
    stem_room += room_air * room_env[:, None]
    for dt_s, pan, pitch in [(14.6, -0.55, 1500), (16.3, 0.62, 1180), (18.9, -0.3, 1380), (21.2, 0.5, 1250), (24.1, -0.65, 1440)]:
        place(stem_room, reverb(water_drip(pan, pitch), IR_CHAMBER, wet=0.65), dt_s, 0.8)
    # Cassette PLAY at 17.65s, faint tape hiss 17.7..26.4s, STOP at 26.40s
    place(stem_room, mech_click(pan=0.35, heavy=1.0), 17.65, 0.85)
    place(stem_room, mech_click(pan=0.35, heavy=1.3), 26.40, 1.0)
    hiss = bandpass(RNG.standard_normal((N, 2)), 2500, 8500, 2) * 0.0045
    hiss_env = np.clip((t_all - 17.72) / 0.08, 0, 1) * np.clip((26.40 - t_all) / 0.015, 0, 1)
    stem_room += hiss * hiss_env[:, None]

    # --- STEM 5: Original score (5-note motif + warm pad) ---
    stem_music = np.zeros((N, 2), dtype=np.float32)
    # Pad progression
    pads = [
        (0.0, 13.2, [73.42, 110.00, 146.83, 164.81, 174.61], 2.2, 2.5, 620.0, 0.30),    # D2 A2 D3 E3 F3 (mysterious Dm add9)
        (12.0, 9.5, [73.42, 110.00, 146.83, 164.81, 220.00], 2.4, 2.6, 1150.0, 0.36),   # Map room opens: Dm add9 lift
        (18.0, 5.2, [69.30, 103.83, 138.59, 164.81, 207.65], 1.3, 1.8, 980.0, 0.26),    # C#? no: C# avoided -> use Bb2 colour below
        (22.0, 6.0, [58.27, 87.31, 116.54, 146.83, 174.61, 220.00], 1.6, 2.8, 1350.0, 0.34),  # Bb maj7 glow under unrolled map
    ]
    # Replace third chord with Gm/D -> D dorian lift (hope inside mystery)
    pads[2] = (17.8, 5.4, [73.42, 98.00, 146.83, 196.00, 233.08], 1.2, 1.8, 950.0, 0.27)     # D3 G2 D3 G3 Bb3 (Gm/D)
    for start, dur, freqs, atk, rel, cut, gain in pads:
        place(stem_music, pad_chord(freqs, dur, atk, rel, cut), start, gain)

    # 5-note motif (D4 - F4 - A4 - C5 - E5) scattered across scene, resolving on F#4/D5 at end
    D4, E4, F4, FS4, A4, C5, D5, E5 = 293.66, 329.63, 349.23, 369.99, 440.00, 523.25, 587.33, 659.25
    piano_notes = [
        (0.85, D4, 0.42, -0.18),
        (2.95, F4, 0.36, 0.14),
        (9.55, A4, 0.34, -0.10),
        (11.35, C5, 0.30, 0.18),
        (13.35, E5, 0.36, 0.00),
        (15.55, A4, 0.30, -0.15),
        (18.15, F4, 0.34, -0.22),
        (19.85, E4, 0.30, 0.10),
        (22.35, D5, 0.34, 0.00),
        (23.95, A4, 0.30, 0.12),
        (25.15, FS4, 0.34, -0.08),
        (26.35, D4, 0.40, 0.00),
    ]
    for ts, freq, vel, pan in piano_notes:
        note = felt_piano(freq, dur=min(3.8, DUR - ts - 0.01), vel=vel)
        # Apply gentle pan offset
        l = note[:, 0] * np.cos((pan + 1) * np.pi / 4) * 1.15
        r = note[:, 1] * np.sin((pan + 1) * np.pi / 4) * 1.15
        place(stem_music, np.stack([l, r], axis=1), ts, 1.0)
    stem_music = reverb(stem_music, IR_CHAMBER, wet=0.30)

    # --- MIX & MASTER ---
    # Duck pad slightly during knocks so transients read clearly
    duck = np.ones(N)
    for kt in knock_times:
        duck -= 0.22 * np.exp(-0.5 * ((t_all - (kt + 0.12)) / 0.22) ** 2)
    music_gain = 0.95 + 0.35 * np.clip((t_all - 12.5) / 4.0, 0.0, 1.0)
    mix = (
        stem_rain * 0.95
        + stem_knocks * 0.88
        + stem_fx * 0.95
        + stem_room * 1.0
        + stem_music * (duck * music_gain)[:, None]
    )
    # Global fade-in (0.25s) and fade-out (last 1.1s -> clean silence at 28.0s)
    master_env = np.ones(N)
    fi = int(0.25 * SR)
    fo = int(1.15 * SR)
    master_env[:fi] = np.linspace(0, 1, fi)
    master_env[-fo:] = np.linspace(1, 0, fo) ** 1.4
    mix *= master_env[:, None]

    # DC removal + soft limiter
    mix = highpass(mix, 22.0, 2)
    mix = np.tanh(mix * 1.15) / np.tanh(1.15)
    peak = np.max(np.abs(mix))
    target_peak = 10 ** (-1.5 / 20.0)  # -1.5 dBFS true-peak headroom
    mix = mix * (target_peak / (peak + 1e-9))
    return mix.astype(np.float32)


def write_wav_24(path: pathlib.Path, audio: np.ndarray) -> None:
    pcm = np.clip(audio, -1.0, 1.0)
    ints = (pcm * 8388607.0).astype(np.int32)
    # pack 24-bit little endian
    b = np.zeros((ints.size, 3), dtype=np.uint8)
    flat = ints.reshape(-1)
    u = flat.astype(np.uint32)
    b[:, 0] = u & 0xFF
    b[:, 1] = (u >> 8) & 0xFF
    b[:, 2] = (u >> 16) & 0xFF
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(3)
        wf.setframerate(SR)
        wf.writeframes(b.tobytes())


if __name__ == "__main__":
    mix = build()
    out = OUT_DIR / "warsaw_five_maproom_score_and_foley_48k24.wav"
    write_wav_24(out, mix)
    rms = np.sqrt(np.mean(mix ** 2))
    print(f"Wrote {out} ({DUR:.2f}s, {SR} Hz stereo 24-bit)")
    print(f"Peak: {20*np.log10(np.max(np.abs(mix))):.2f} dBFS | RMS: {20*np.log10(rms):.2f} dBFS")
