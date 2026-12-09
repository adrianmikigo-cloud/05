#!/usr/bin/env python3
"""Proceduralna muzyka + foley dla Testu 03 — WARSAW FIVE: Stadion Narodowy / Druga mapa (28,00 s).

Zero zewnętrznych sampli i zero TTS: wszystko jest syntezowane deterministycznie w NumPy/SciPy.
Motyw przewodni 5 nut (D4–F4–A4–C5–E5) nawiązuje do Testu 01 (piątka bohaterów).

Oś czasu (24 fps, 672 klatki = 28,000 s):
  S1  0,00–3,60   lot nocą nad Wisłą → Stadion Narodowy (wiatr znad rzeki, szum miasta, transformator fasady)
  S2  3,60–7,00   podejście do Bramy 7 (zamek bariery 3,60 s, kroki na mokrym betonie, puls fasady)
  S3  6,60–10,60  tunel płyty (kroki z pogłosem betonu, świetlówki, narastający powiew światła łuku)
  S4 10,10–13,80  balustrada i miska (otwarty pogłos stadionu)
  S5 13,80–17,40  puste trybuny: PLAY kasety 13,80 s, taśma śladu 41 (wow/flutter, wymazywana ulica — bez mowy),
                  przewinięcie 16,95–17,35 s i STOP 17,25 s
  S6 17,00–21,20  druga mapa: klik latarki 17,05 s, szelest papieru, szklany błysk wzdłuż ulicy 18,2–20,8 s
  S7 20,70–24,40  świetlna siatka ulic na posadzce: kryształowy puls i głęboki rozbłysk przejścia 20,9 s
  S8 24,00–28,00  świt na murawie: poranny wiatr, rozwiązanie D-dur i wyciszenie pod kartę końcową

Wyjście: 48 kHz / 24-bit stereo WAV (git-ignored w 04_WORKING_FILES/audio/).
"""
from __future__ import annotations

import pathlib
import wave

import numpy as np
from scipy import signal

WF = pathlib.Path(__file__).resolve().parent
OUT_DIR = WF / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 24
DUR = 28.0
N = int(SR * DUR)
RNG = np.random.default_rng(1998)  # rok biletu Sowy z puszki (odc. 9)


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


def stereo_pan(mono: np.ndarray, pan: float) -> np.ndarray:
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


def make_ir(rt60: float, predelay_ms: float, seed: int, early: list[tuple[int, float]]) -> np.ndarray:
    rng = np.random.default_rng(seed)
    t = t_axis(rt60 * 1.15)
    env = np.exp(-6.91 * t / rt60)
    ir = np.zeros((len(t), 2))
    for ch in range(2):
        noise = rng.standard_normal(len(t))
        bright = bandpass(noise, 220, 5200, 2)
        dark = lowpass(noise, 1000, 2)
        mix = np.exp(-t / 0.7)
        ir[:, ch] = (bright * mix + dark * (1 - mix)) * env
    for delay_ms, g in early:
        idx = int(delay_ms * SR / 1000)
        ir[idx, 0] += g
        ir[idx + 53, 1] += g * 0.88
    ir = np.vstack([np.zeros((int(predelay_ms * SR / 1000), 2)), ir])
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9
    return ir.astype(np.float32)


IR_PLAZA = make_ir(0.9, 10.0, 31, [(17, 0.30), (29, 0.22), (43, 0.15)])
IR_TUNNEL = make_ir(2.2, 18.0, 47, [(13, 0.42), (23, 0.36), (37, 0.28), (61, 0.18), (89, 0.12)])
IR_BOWL = make_ir(3.6, 38.0, 59, [(47, 0.26), (83, 0.22), (127, 0.16), (181, 0.11)])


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
    for n, amp, tau in [(1, 1.0, 1.9), (2, 0.32, 1.1), (3, 0.12, 0.65), (4, 0.05, 0.38), (5.04, 0.025, 0.25)]:
        fn = n * freq * np.sqrt(1 + B * n * n)
        env = (1 - np.exp(-t / 0.004)) * (0.65 * np.exp(-t / tau) + 0.35 * np.exp(-t / (tau * 0.22)))
        sig += amp * env * np.sin(2 * np.pi * fn * t)
    hammer = bandpass(RNG.standard_normal(len(t)), 300, 1800, 2) * np.exp(-t / 0.012) * 0.12
    sig = (sig * 0.32 + hammer) * vel
    return np.stack([sig, np.roll(sig, 11) * 0.96], axis=1).astype(np.float32)


def glass_bell(freq: float, dur: float = 2.4, vel: float = 1.0) -> np.ndarray:
    t = t_axis(dur)
    sig = np.zeros_like(t)
    for ratio, amp, tau in [(1.0, 1.0, 1.1), (2.76, 0.28, 0.55), (5.40, 0.10, 0.28), (8.93, 0.04, 0.15)]:
        sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t / tau)
    sig *= (1 - np.exp(-t / 0.002)) * vel * 0.22
    return stereo_pan(sig.astype(np.float32), 0.0)


def pad_chord(freqs: list[float], dur: float, attack: float = 1.4, release: float = 2.2, cutoff: float = 900.0) -> np.ndarray:
    t = t_axis(dur)
    env = np.minimum(1.0, t / attack) * np.minimum(1.0, np.maximum(0.0, (dur - t) / release))
    env = env ** 1.35
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for f in freqs:
        for det, amp in [(-4.5, 0.5), (0.0, 0.6), (4.2, 0.5)]:
            fd = f * (2 ** (det / 1200.0))
            w = (np.sin(2 * np.pi * fd * t)
                 + 0.28 * np.sin(2 * np.pi * 2 * fd * t + 0.3)
                 + 0.14 * np.sin(2 * np.pi * 3 * fd * t + 0.7)
                 + 0.05 * np.sin(2 * np.pi * 4 * fd * t))
            breathe = 1.0 + 0.06 * np.sin(2 * np.pi * 0.23 * t + f)
            if det <= 0:
                left += w * amp * breathe
            if det >= 0:
                right += w * amp * (2.0 - breathe)
    st = np.stack([left, right], axis=1) / (len(freqs) * 2.2)
    st = lowpass(st, cutoff, 2)
    return (st * env[:, None]).astype(np.float32)


def wet_step(pan: float = 0.0, hard: float = 1.0) -> np.ndarray:
    t = t_axis(0.32)
    n = RNG.standard_normal(len(t))
    scuff = bandpass(n, 500, 3800, 2) * np.exp(-t / 0.022) * 0.30
    grit = bandpass(np.roll(n, 97), 1800, 7500, 2) * np.exp(-np.maximum(0, t - 0.035) / 0.012) * (t >= 0.035) * 0.12
    thud = np.sin(2 * np.pi * (95 - 35 * t) * t) * np.exp(-t / 0.045) * 0.34 * hard
    sig = (scuff + grit + thud) * (1 - np.exp(-t / 0.001))
    return stereo_pan(sig.astype(np.float32), pan)


def gate_latch() -> np.ndarray:
    t = t_axis(1.1)
    sig = np.zeros_like(t)
    for f, tau, amp in [(180, 0.12, 0.5), (412, 0.22, 0.35), (937, 0.30, 0.18), (1580, 0.18, 0.10)]:
        sig += amp * np.sin(2 * np.pi * f * t * (1 - 0.03 * t)) * np.exp(-t / tau)
    clack = bandpass(RNG.standard_normal(len(t)), 900, 6500, 2) * np.exp(-t / 0.004) * 0.6
    sig = (sig + clack) * (1 - np.exp(-t / 0.0005)) * 0.45
    return stereo_pan(sig.astype(np.float32), 0.15)


def mech_click(pan: float = 0.30, heavy: float = 1.0) -> np.ndarray:
    t = t_axis(0.25)
    n = bandpass(RNG.standard_normal(len(t)), 1200, 6500, 2) * np.exp(-t / 0.0025)
    body = np.sin(2 * np.pi * 820 * t) * np.exp(-t / 0.018) * 0.4
    spring = np.sin(2 * np.pi * 240 * t) * np.exp(-t / 0.04) * 0.2 * heavy
    sig = (n * 0.5 + body + spring) * (1 - np.exp(-t / 0.0004)) * 0.38
    return stereo_pan(sig.astype(np.float32), pan)


def paper_rustle(dur: float = 0.55, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    n = bandpass(RNG.standard_normal(len(t)), 900, 7000, 2)
    crinkle = np.abs(np.sin(2 * np.pi * 7.3 * t) * np.sin(2 * np.pi * 13.1 * t)) ** 2
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    sig = n * (0.35 + 0.65 * crinkle) * env * 0.09
    return stereo_pan(sig.astype(np.float32), pan)


def water_drip(pan: float, pitch: float = 1300.0) -> np.ndarray:
    t = t_axis(0.5)
    f_inst = pitch * np.exp(-t / 0.028) + 420.0
    phase = 2 * np.pi * np.cumsum(f_inst) / SR
    sig = np.sin(phase) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.001)) * 0.22
    return stereo_pan(sig.astype(np.float32), pan)


def build() -> np.ndarray:
    t_all = np.arange(N) / SR

    # --- STEM 1: Outdoor night air, Vistula wind & stadium transformer hum ---
    wind_raw = RNG.standard_normal((N, 2))
    wind = lowpass(wind_raw, 480, 2) * 0.055 + bandpass(wind_raw, 600, 2600, 2) * 0.018
    gust = 0.80 + 0.16 * np.sin(2 * np.pi * 0.09 * t_all + 0.4) + 0.07 * np.sin(2 * np.pi * 0.31 * t_all)
    hum = (np.sin(2 * np.pi * 100.0 * t_all) * 0.010 + np.sin(2 * np.pi * 200.0 * t_all + 0.4) * 0.004)
    hum_st = stereo_pan(hum.astype(np.float32), -0.05)
    env_out = np.clip((10.6 - t_all) / 2.4, 0.0, 1.0)
    env_out[: int(0.6 * SR)] = np.linspace(0.0, 1.0, int(0.6 * SR))
    # Facade electrical pulse swells slightly with the red-white wave (3.6..6.9s)
    facade_pulse = 1.0 + 0.45 * np.exp(-0.5 * ((t_all - 5.4) / 1.1) ** 2)
    stem_out = reverb((wind * gust[:, None] + hum_st * facade_pulse[:, None]) * env_out[:, None], IR_PLAZA, wet=0.18)

    # --- STEM 2: Gate 7 latch + wet footsteps (plaza -> tunnel) ---
    stem_steps = np.zeros((N, 2), dtype=np.float32)
    place(stem_steps, reverb(gate_latch(), IR_PLAZA, wet=0.28), 3.583, 0.95)  # f86 = 3.5833 s cut S1->S2
    step_times = [3.95, 4.42, 4.90, 5.38, 5.86, 6.34, 6.82, 7.30, 7.78, 8.26, 8.74, 9.22, 9.70]
    for i, st in enumerate(step_times):
        pan = (-0.28 if i % 2 == 0 else 0.24) + float(RNG.uniform(-0.08, 0.08))
        snd = wet_step(pan, hard=float(RNG.uniform(0.8, 1.1)))
        ir = IR_PLAZA if st < 6.8 else IR_TUNNEL
        wet = 0.20 if st < 6.8 else 0.42
        g = 0.42 if st < 6.8 else 0.50
        place(stem_steps, reverb(snd, ir, wet=wet), st, g)

    # --- STEM 3: Interior under-stand room tone, fluorescent buzz, drips, transition whooshes ---
    stem_int = np.zeros((N, 2), dtype=np.float32)
    room = lowpass(RNG.standard_normal((N, 2)), 300, 2) * 0.016
    room_env = np.clip((t_all - 7.2) / 2.0, 0, 1) * np.clip((24.8 - t_all) / 1.6, 0, 1)
    fluo = bandpass(RNG.standard_normal(N), 90, 140, 1) * 0.004 + np.sin(2 * np.pi * 100 * t_all) * 0.003
    fluo_env = np.clip((t_all - 7.0) / 1.0, 0, 1) * np.clip((24.2 - t_all) / 1.0, 0, 1)
    stem_int += room * room_env[:, None] + stereo_pan(fluo.astype(np.float32), -0.2) * fluo_env[:, None]
    for dt_s, pan, pitch in [(7.6, -0.5, 1450), (9.1, 0.55, 1180), (11.4, -0.4, 1320), (18.3, 0.5, 1260), (22.6, -0.55, 1400)]:
        place(stem_int, reverb(water_drip(pan, pitch), IR_TUNNEL, wet=0.6), dt_s, 0.75)

    brown = np.cumsum(RNG.standard_normal((N, 2)), axis=0)
    brown = lowpass(highpass(brown, 18.0, 2), 150.0, 3)
    brown /= np.max(np.abs(brown)) + 1e-9
    air = bandpass(RNG.standard_normal((N, 2)), 240, 2600, 2)
    # Arch bloom whoosh S3->S4 (peak f248 = 10.33s)
    arch_env = np.exp(-0.5 * ((t_all - 10.33) / 0.55) ** 2)
    # Floor-grid bloom whoosh S6->S7 (peak f502 = 20.92s)
    grid_env = np.exp(-0.5 * ((t_all - 20.92) / 0.65) ** 2)
    stem_fx = brown * (0.16 * arch_env + 0.22 * grid_env)[:, None] + air * (0.075 * arch_env + 0.10 * grid_env)[:, None]
    stem_fx = reverb(stem_fx.astype(np.float32), IR_BOWL, wet=0.32)

    # --- STEM 4: Cassette track 41 (S5) + flashlight & paper (S6) ---
    stem_tape = np.zeros((N, 2), dtype=np.float32)
    place(stem_tape, mech_click(pan=0.28, heavy=1.0), 13.792, 1.0)   # f331 = 13.7917 s cut S4->S5 (PLAY)
    place(stem_tape, mech_click(pan=0.28, heavy=1.25), 17.25, 0.85)  # STOP
    hiss = bandpass(RNG.standard_normal((N, 2)), 2400, 8500, 2) * 0.0055
    hiss_env = np.clip((t_all - 13.86) / 0.06, 0, 1) * np.clip((17.25 - t_all) / 0.015, 0, 1)
    stem_tape += hiss * hiss_env[:, None]
    # Capstan motor + wow & flutter on a muffled, self-erasing urban recording (non-speech texture)
    tt = np.maximum(0.0, t_all - 13.85)
    wow_phase = 2 * np.pi * (110.0 * tt + 0.9 * np.sin(2 * np.pi * 0.55 * tt) + 0.25 * np.sin(2 * np.pi * 6.2 * tt))
    motor = np.sin(wow_phase) * 0.006 + np.sin(2 * wow_phase) * 0.002
    city_rec = lowpass(RNG.standard_normal(N), 700, 2)
    # Erase effect: spectral darkening + amplitude hollowing out in the middle, then partial return on rewind cue
    erase = (0.75 + 0.25 * np.sin(2 * np.pi * 0.8 * tt)) * np.clip((17.15 - t_all) / 1.2, 0.08, 1.0)
    tape_body = stereo_pan((motor + city_rec * 0.022 * erase).astype(np.float32), 0.22) * hiss_env[:, None]
    stem_tape += tape_body
    # Ghostly reversed chime fragment inside tape (14.4s & 15.6s) — pitched tape artefact, not speech
    for ts, f in [(14.35, 587.33), (15.65, 440.00)]:
        tb = t_axis(0.9)
        rev_env = (tb / 0.9) ** 2.2  # reversed decay = swelling tape reverse
        sig = (np.sin(2 * np.pi * f * tb + 0.3 * np.sin(2 * np.pi * 5.5 * tb)) * rev_env * 0.020).astype(np.float32)
        place(stem_tape, reverb(stereo_pan(sig, 0.18), IR_BOWL, wet=0.55), ts, 1.0)
    # Rewind zip ("odtwórz jeszcze raz") 16.95..17.35s leading into S6
    tz = t_axis(0.40)
    fz = 320 + 1500 * (tz / 0.40) ** 1.4
    zip_sig = signal.sawtooth(2 * np.pi * np.cumsum(fz) / SR, width=0.5)
    zip_sig = bandpass(zip_sig, 300, 4000, 2) * np.sin(np.pi * tz / 0.40) * 0.030
    place(stem_tape, stereo_pan(zip_sig.astype(np.float32), 0.20), 16.95, 1.0)
    # Flashlight click + paper rustle in S6
    place(stem_tape, mech_click(pan=-0.55, heavy=0.45), 17.042, 0.55)  # f409 = 17.0417 s
    place(stem_tape, reverb(paper_rustle(0.55, 0.05), IR_TUNNEL, wet=0.25), 17.45, 1.0)
    place(stem_tape, reverb(paper_rustle(0.42, -0.08), IR_TUNNEL, wet=0.25), 19.10, 0.75)

    # --- STEM 5: Morning breeze on the pitch (S8) ---
    morn = lowpass(RNG.standard_normal((N, 2)), 900, 2) * 0.026
    morn_env = np.clip((t_all - 23.9) / 1.2, 0, 1) * np.clip((27.6 - t_all) / 1.2, 0, 1)
    morn_gust = 0.85 + 0.15 * np.sin(2 * np.pi * 0.18 * t_all)
    stem_morn = reverb(morn * (morn_env * morn_gust)[:, None], IR_BOWL, wet=0.25)

    # --- STEM 6: Original score (5-note motif + evolving pad + map/floor glass bells) ---
    stem_music = np.zeros((N, 2), dtype=np.float32)
    pads = [
        (0.0, 7.6, [73.42, 110.00, 146.83, 164.81, 174.61], 1.8, 2.0, 640.0, 0.30),    # Dm(add9) night aerial -> Gate 7
        (6.6, 7.6, [73.42, 110.00, 146.83, 164.81, 220.00], 1.6, 2.2, 920.0, 0.32),    # tunnel arch -> bowl opens
        (13.2, 5.2, [73.42, 98.00, 146.83, 196.00, 233.08], 1.2, 1.6, 820.0, 0.26),    # Gm/D suspended under track 41
        (17.0, 7.8, [58.27, 87.31, 116.54, 146.83, 174.61, 220.00], 1.2, 2.2, 1150.0, 0.32),  # Bbmaj7 glow of second map / floor grid
        (23.6, 4.4, [73.42, 110.00, 146.83, 185.00, 220.00, 293.66], 1.2, 1.9, 1500.0, 0.36), # D major dawn resolution (F#3)
    ]
    for start, dur, freqs, atk, rel, cut, gain in pads:
        place(stem_music, pad_chord(freqs, dur, atk, rel, cut), start, gain)

    D4, E4, F4, FS4, A4, C5, D5, E5 = 293.66, 329.63, 349.23, 369.99, 440.00, 523.25, 587.33, 659.25
    piano_notes = [
        (0.70, D4, 0.40, -0.18),
        (2.55, F4, 0.34, 0.14),
        (4.85, A4, 0.34, -0.10),
        (7.10, C5, 0.30, 0.16),
        (10.35, E5, 0.36, 0.00),
        (12.40, A4, 0.28, -0.14),
        (17.60, F4, 0.32, -0.18),
        (19.20, E4, 0.28, 0.10),
        (21.10, D5, 0.34, 0.00),
        (22.80, A4, 0.30, 0.12),
        (24.35, FS4, 0.36, -0.08),
        (25.55, D5, 0.32, 0.08),
        (26.45, D4, 0.38, 0.00),
    ]
    for ts, freq, vel, pan in piano_notes:
        note = felt_piano(freq, dur=max(0.1, min(3.8, DUR - ts - 0.01)), vel=vel)
        l = note[:, 0] * np.cos((pan + 1) * np.pi / 4) * 1.15
        r = note[:, 1] * np.sin((pan + 1) * np.pi / 4) * 1.15
        place(stem_music, np.stack([l, r], axis=1), ts, 1.0)

    # Pen-trace glass shimmer along the map street (18.2..20.8s) & floor-grid arpeggio (21.0..23.8s)
    bells = [
        (18.25, A4, 0.42, -0.15), (18.75, C5, 0.38, -0.05), (19.25, D5, 0.40, 0.05),
        (19.80, E5, 0.40, 0.12), (20.40, 880.00, 0.44, 0.00),
        (21.05, D5, 0.36, -0.20), (21.55, E5, 0.34, -0.08), (22.05, 739.99, 0.34, 0.08), (22.65, 1174.66, 0.32, 0.18),
    ]
    for ts, freq, vel, pan in bells:
        b = glass_bell(freq, dur=max(0.1, min(2.4, DUR - ts - 0.01)), vel=vel)
        ang = (pan + 1) * np.pi / 4
        place(stem_music, np.stack([b[:, 0] * np.cos(ang), b[:, 1] * np.sin(ang)], axis=1), ts, 1.0)
    stem_music = reverb(stem_music, IR_BOWL, wet=0.28)

    # --- MIX & MASTER ---
    duck = np.ones(N)
    for ts, depth, width in [(3.60, 0.18, 0.18), (10.33, 0.14, 0.35), (13.80, 0.26, 0.16), (17.05, 0.15, 0.25), (20.92, 0.16, 0.40)]:
        duck -= depth * np.exp(-0.5 * ((t_all - (ts + 0.10)) / width) ** 2)
    arc_gain = 0.92 + 0.38 * np.clip((t_all - 16.5) / 7.5, 0.0, 1.0)
    mix = (
        stem_out * 1.0
        + stem_steps * 1.0
        + stem_int * 1.0
        + stem_fx * 1.0
        + stem_tape * 1.0
        + stem_morn * 1.0
        + stem_music * (duck * arc_gain)[:, None]
    )
    master_env = np.ones(N)
    fi, fo = int(0.25 * SR), int(1.20 * SR)
    master_env[:fi] = np.linspace(0, 1, fi)
    master_env[-fo:] = np.linspace(1, 0, fo) ** 1.35
    mix *= master_env[:, None]

    mix = highpass(mix, 22.0, 2)
    mix = np.tanh(mix * 1.20) / np.tanh(1.20)
    # 4x oversampled true-peak estimate for headroom before AAC encoding
    up = signal.resample_poly(mix, 4, 1, axis=0)
    tp = float(np.max(np.abs(up)))
    target_tp = 10 ** (-1.80 / 20.0)  # -1.8 dBTP pre-AAC => <= -1.5 dBTP post-AAC
    mix = mix * (target_tp / (tp + 1e-9))
    return mix.astype(np.float32)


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


if __name__ == "__main__":
    mix = build()
    out = OUT_DIR / "warsaw_five_stadion_score_and_foley_48k24.wav"
    write_wav_24(out, mix)
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)))
    peak = 20 * np.log10(np.max(np.abs(mix)))
    print(f"Wrote {out} ({DUR:.3f}s, {SR} Hz stereo 24-bit)")
    print(f"Sample peak: {peak:.2f} dBFS | RMS: {rms:.2f} dBFS")
    for w0 in range(0, 28, 2):
        seg = mix[w0 * SR:(w0 + 2) * SR]
        print(f"  window {w0:02d}-{w0+2:02d}s RMS: {20*np.log10(np.sqrt(np.mean(seg**2)) + 1e-12):6.2f} dBFS")
