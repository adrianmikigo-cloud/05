#!/usr/bin/env python3
"""Proceduralna muzyka + foley dla Testu 04 — WARSAW FIVE: Nocny tramwaj „Czwórka” (odc. 1, 28,00 s).

Zero zewnętrznych sampli i zero TTS: wszystko jest syntezowane deterministycznie w NumPy/SciPy (seed 678).
Oś czasu (24 fps, 672 klatki = 28,000 s):
  S1 0,00–3,58   deszczowa Miodowa: deszcz na bruku/wiacie, silnik 678 na postoju, dzwonek odjazdu 3,50/3,583 s
  S2 3,58–6,54   wejście piątki: mokre kroki na stopniu, syk i stuk drzwi 5,85–6,15 s, rozruch trakcji
  S3 6,08–9,79   wnętrze przy mapie: stukot wózków ta-kak, smugi latarni R->L, szelest kartki i ołówka
  S4 9,25–13,04  dekoracyjna linka: szarpnięcia 10,15 s i 10,95 s (martwy dzwonek, tempo szyn bez zmian)
  S5 12,42–16,21 trzy identyczne zakręty 13,15 / 14,20 / 15,25 s: 3x ta sama komórka 3 nut + stoper + łuki mapy
  S6 15,67–19,46 kabina Wandy: ząbek nastawnika 16,30 s, wycieraczka, wzrost tonu trakcji pod most
  S7 18,83–22,71 stalowa kładka nad Wisłą: wydrążony pogłos mostu od 18,8 s, wiatr znad rzeki
  S8 22,08–28,00 przystanek widmo: iskry pantografu 23,40 / 25,10 s, rozbłysk wiaty 24,60 s, brak hamowania,
                 oddalający się stukot i nierozwiązany akord pod kartę ODC. 1 · NOCNY TRAMWAJ

Wyjście: 48 kHz / 24-bit stereo WAV (git-ignored w 04_WORKING_FILES/audio/), auto-kalibracja do ~-15,3 LUFS, TP <= -1,9 dBTP.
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
RNG = np.random.default_rng(678)  # numer wagonu „4” na planszy S1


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
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * np.pi / 4.0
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
        bright = bandpass(noise, 240, 5200, 2)
        dark = lowpass(noise, 950, 2)
        mix = np.exp(-t / 0.55)
        ir[:, ch] = (bright * mix + dark * (1 - mix)) * env
    for delay_ms, g in early:
        idx = int(delay_ms * SR / 1000)
        ir[idx, 0] += g
        ir[idx + 47, 1] += g * 0.88
    ir = np.vstack([np.zeros((int(predelay_ms * SR / 1000), 2)), ir])
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9
    return ir.astype(np.float32)


IR_STREET = make_ir(1.1, 12.0, 41, [(19, 0.30), (33, 0.22), (52, 0.14)])
IR_TRAM = make_ir(0.45, 4.0, 42, [(7, 0.36), (13, 0.28), (21, 0.18)])
IR_BRIDGE = make_ir(2.4, 22.0, 43, [(29, 0.34), (53, 0.26), (89, 0.18), (137, 0.12)])


def reverb(x: np.ndarray, ir: np.ndarray, wet: float) -> np.ndarray:
    if x.ndim == 1:
        x = stereo_pan(x, 0.0)
    out = np.zeros_like(x, dtype=np.float32)
    for ch in range(2):
        out[:, ch] = signal.fftconvolve(x[:, ch], ir[:, ch])[: len(x)]
    return (x * (1 - wet) + out * wet).astype(np.float32)


def felt_piano(freq: float, dur: float = 3.2, vel: float = 1.0, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    B = 0.00026
    sig = np.zeros_like(t)
    for n, amp, tau in [(1, 1.0, 1.8), (2, 0.30, 1.0), (3, 0.11, 0.6), (4, 0.045, 0.35), (5.03, 0.02, 0.22)]:
        fn = n * freq * np.sqrt(1 + B * n * n)
        env = (1 - np.exp(-t / 0.004)) * (0.65 * np.exp(-t / tau) + 0.35 * np.exp(-t / (tau * 0.22)))
        sig += amp * env * np.sin(2 * np.pi * fn * t)
    hammer = bandpass(RNG.standard_normal(len(t)), 300, 1700, 2) * np.exp(-t / 0.011) * 0.11
    sig = (sig * 0.32 + hammer) * vel
    return stereo_pan(sig.astype(np.float32), pan)


def glass_bell(freq: float, dur: float = 2.2, vel: float = 1.0, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    sig = np.zeros_like(t)
    for ratio, amp, tau in [(1.0, 1.0, 1.0), (2.76, 0.26, 0.5), (5.40, 0.09, 0.25), (8.93, 0.035, 0.13)]:
        sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t / tau)
    sig *= (1 - np.exp(-t / 0.002)) * vel * 0.20
    return stereo_pan(sig.astype(np.float32), pan)


def pad_chord(freqs: list[float], dur: float, attack: float = 1.3, release: float = 2.0, cutoff: float = 900.0) -> np.ndarray:
    t = t_axis(dur)
    env = np.minimum(1.0, t / attack) * np.minimum(1.0, np.maximum(0.0, (dur - t) / release))
    env = env ** 1.35
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for f in freqs:
        for det, amp in [(-4.5, 0.5), (0.0, 0.6), (4.2, 0.5)]:
            fd = f * (2 ** (det / 1200.0))
            w = (np.sin(2 * np.pi * fd * t)
                 + 0.26 * np.sin(2 * np.pi * 2 * fd * t + 0.3)
                 + 0.12 * np.sin(2 * np.pi * 3 * fd * t + 0.7))
            breathe = 1.0 + 0.06 * np.sin(2 * np.pi * 0.25 * t + f)
            if det <= 0:
                left += w * amp * breathe
            if det >= 0:
                right += w * amp * (2.0 - breathe)
    st = np.stack([left, right], axis=1) / (len(freqs) * 2.2)
    st = lowpass(st, cutoff, 2)
    return (st * env[:, None]).astype(np.float32)


def tram_bell(dead: bool = False, pan: float = 0.0) -> np.ndarray:
    """Mosiężny dzwonek tramwajowy (żywy na odjazd / tłumiony 'dekoracyjny' na lince)."""
    dur = 0.55 if dead else 1.5
    t = t_axis(dur)
    sig = np.zeros_like(t)
    partials = ([(1.0, 1.0, 0.045), (2.41, 0.45, 0.030), (4.12, 0.20, 0.018)] if dead
                else [(1.0, 1.0, 0.55), (2.02, 0.42, 0.35), (2.76, 0.32, 0.25), (4.07, 0.16, 0.14), (5.43, 0.08, 0.08)])
    base = 720.0 if dead else 880.0
    for r, a, tau in partials:
        sig += a * np.sin(2 * np.pi * base * r * t) * np.exp(-t / tau)
    strike = bandpass(RNG.standard_normal(len(t)), 1200, 6500, 2) * np.exp(-t / 0.003) * (0.55 if dead else 0.40)
    sig = (sig + strike) * (1 - np.exp(-t / 0.0006)) * (0.30 if dead else 0.26)
    return stereo_pan(sig.astype(np.float32), pan)


def rail_joint(pan: float = 0.0, bridge: bool = False) -> np.ndarray:
    """Podwójne uderzenie dwóch osi wózka o złącze szyny: 'ta-kak'."""
    dur = 0.42 if bridge else 0.28
    t = t_axis(dur)
    out = np.zeros((len(t), 2), dtype=np.float32)
    for dt, g in [(0.0, 1.0), (0.068, 0.78)]:
        thud_f = 68.0 if bridge else 86.0
        thud = np.sin(2 * np.pi * (thud_f - 18.0 * t) * t) * np.exp(-t / (0.085 if bridge else 0.040))
        click = bandpass(RNG.standard_normal(len(t)), 900, 4200, 2) * np.exp(-t / 0.005) * 0.35
        rattle = bandpass(np.roll(RNG.standard_normal(len(t)), 211), 350, 1800, 2) * np.exp(-t / 0.035) * 0.14
        mono = ((thud * 0.55 + click + rattle) * (1 - np.exp(-t / 0.0005)) * 0.30 * g).astype(np.float32)
        place(out, stereo_pan(mono, pan), dt, 1.0)
    return out


def wet_step(pan: float = 0.0, metal: bool = False) -> np.ndarray:
    t = t_axis(0.30)
    n = RNG.standard_normal(len(t))
    scuff = bandpass(n, 500, 3600, 2) * np.exp(-t / 0.020) * 0.28
    thud = np.sin(2 * np.pi * (100 - 35 * t) * t) * np.exp(-t / 0.042) * 0.32
    ring = (np.sin(2 * np.pi * 410 * t) * np.exp(-t / 0.08) * 0.12) if metal else 0.0
    sig = (scuff + thud + ring) * (1 - np.exp(-t / 0.001))
    return stereo_pan(sig.astype(np.float32), pan)


def pneumatic_door() -> np.ndarray:
    t = t_axis(0.75)
    hiss = bandpass(RNG.standard_normal(len(t)), 700, 5200, 2) * np.sin(np.pi * np.clip(t / 0.42, 0, 1)) ** 1.3 * (t < 0.42) * 0.16
    clunk_t = np.maximum(0.0, t - 0.36)
    clunk = (np.sin(2 * np.pi * 130 * clunk_t) * 0.42 + bandpass(RNG.standard_normal(len(t)), 250, 2400, 2) * 0.30) * np.exp(-clunk_t / 0.035) * (t >= 0.36)
    return stereo_pan(((hiss + clunk) * (1 - np.exp(-t / 0.004))).astype(np.float32), -0.10)


def lamp_whoosh(dur: float = 0.65, p0: float = 0.65, p1: float = -0.65) -> np.ndarray:
    """Przejeżdżająca latarnia R->L z lekkim szumem sodowym i Dopplerem."""
    t = t_axis(dur)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2.0
    n = bandpass(RNG.standard_normal(len(t)), 180, 1800, 2) * 0.09
    f = 100.0 * (1.04 - 0.08 * (t / dur))
    hum = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.035 + np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * 0.015
    mono = (n + hum) * env
    pan = p0 + (p1 - p0) * (t / dur)
    ang = (pan + 1.0) * np.pi / 4.0
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1).astype(np.float32)


def strap_tug(pan: float = 0.28) -> np.ndarray:
    t = t_axis(0.35)
    creak_f = 340 + 140 * np.sin(2 * np.pi * 9 * t)
    creak = signal.sawtooth(2 * np.pi * np.cumsum(creak_f) / SR, width=0.5)
    creak = bandpass(creak, 300, 2200, 2) * np.exp(-t / 0.09) * 0.045
    snap = bandpass(RNG.standard_normal(len(t)), 800, 5000, 2) * np.exp(-t / 0.008) * 0.22
    return stereo_pan(((creak + snap) * (1 - np.exp(-t / 0.0005))).astype(np.float32), pan)


def flange_curve(pan: float = 0.0) -> np.ndarray:
    """Delikatny, stonowany pisk obręczy na łuku (bez ostrości)."""
    t = t_axis(0.85)
    env = np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 2.2
    f0 = 1480.0 + 90.0 * np.sin(2 * np.pi * 2.2 * t)
    vib = 18.0 * np.sin(2 * np.pi * 6.5 * t)
    sig = (np.sin(2 * np.pi * np.cumsum(f0 + vib) / SR) * 0.014
           + np.sin(2 * np.pi * np.cumsum(1.51 * (f0 + vib)) / SR) * 0.005) * env
    rumble = lowpass(RNG.standard_normal(len(t)), 180, 2) * env * 0.08
    return stereo_pan(((sig + rumble) * (1 - np.exp(-t / 0.02))).astype(np.float32), pan)


def mech_click(pan: float = 0.0, pitch: float = 1500.0, gain: float = 0.22) -> np.ndarray:
    t = t_axis(0.14)
    n = bandpass(RNG.standard_normal(len(t)), pitch * 0.7, min(9000.0, pitch * 3.2), 2) * np.exp(-t / 0.0025)
    body = np.sin(2 * np.pi * pitch * 0.45 * t) * np.exp(-t / 0.015) * 0.45
    return stereo_pan(((n * 0.5 + body) * (1 - np.exp(-t / 0.0003)) * gain).astype(np.float32), pan)


def paper_rustle(dur: float = 0.45, pan: float = 0.0) -> np.ndarray:
    t = t_axis(dur)
    n = bandpass(RNG.standard_normal(len(t)), 900, 6800, 2)
    crinkle = np.abs(np.sin(2 * np.pi * 7.3 * t) * np.sin(2 * np.pi * 12.7 * t)) ** 2
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return stereo_pan((n * (0.35 + 0.65 * crinkle) * env * 0.08).astype(np.float32), pan)


def wiper_swish(pan: float = 0.20) -> np.ndarray:
    t = t_axis(0.55)
    n = bandpass(RNG.standard_normal(len(t)), 250, 1600, 2)
    env = np.sin(np.pi * np.clip(t / 0.55, 0, 1)) ** 1.6
    motor = np.sin(2 * np.pi * 58 * t) * env * 0.03
    return stereo_pan(((n * env * 0.045 + motor) * (1 - np.exp(-t / 0.02))).astype(np.float32), pan)


def spark_crackle(pan: float = 0.10) -> np.ndarray:
    t = t_axis(0.22)
    n = highpass(RNG.standard_normal(len(t)), 2500, 2)
    bursts = (np.exp(-t / 0.004) + 0.6 * np.exp(-np.maximum(0, t - 0.045) / 0.003) * (t >= 0.045)
              + 0.4 * np.exp(-np.maximum(0, t - 0.09) / 0.003) * (t >= 0.09))
    zap = np.sin(2 * np.pi * 3200 * t) * np.exp(-t / 0.025) * 0.04
    return stereo_pan(((n * bursts * 0.11 + zap) * (1 - np.exp(-t / 0.0002))).astype(np.float32), pan)


def master_chain(mix: np.ndarray, target_tp_db: float = -1.9) -> np.ndarray:
    t_all = np.arange(len(mix)) / SR
    fi, fo = int(0.25 * SR), int(1.30 * SR)
    env = np.ones(len(mix))
    env[:fi] = np.linspace(0, 1, fi)
    env[-fo:] = np.linspace(1, 0, fo) ** 1.35
    mix = mix * env[:, None]
    mix = highpass(mix, 22.0, 2)
    mix = np.tanh(mix * 1.18) / np.tanh(1.18)
    # Miękki limiter szczytów powyżej -3 dBFS przed skalowaniem TP
    thr = 10 ** (-3.0 / 20.0)
    over = np.maximum(0.0, np.abs(mix) - thr)
    mix = np.sign(mix) * (np.minimum(np.abs(mix), thr) + np.tanh(over / (1.0 - thr)) * (1.0 - thr))
    up = signal.resample_poly(mix, 4, 1, axis=0)
    tp = float(np.max(np.abs(up)))
    mix = mix * ((10 ** (target_tp_db / 20.0)) / (tp + 1e-9))
    del t_all
    return mix.astype(np.float32)


def build() -> np.ndarray:
    t_all = np.arange(N) / SR

    # --- STEM 1: Deszcz i powietrze ulicy (mocny na zewnątrz, stłumiony w wagonie, powrót nad Wisłą i Wolą) ---
    rain_white = RNG.standard_normal((N, 2))
    rain_hi = highpass(rain_white, 1400, 2) * 0.022
    rain_mid = bandpass(rain_white, 350, 2200, 2) * 0.020
    rain_ext = rain_hi + rain_mid
    rain_roof = lowpass(rain_white, 750, 2) * 0.016 + bandpass(rain_white, 900, 3200, 2) * 0.005
    ext_env = np.where(t_all < 3.583, 1.0,
               np.where(t_all < 6.3, 1.0 - 0.80 * np.clip((t_all - 3.583) / 2.5, 0, 1),
               np.where(t_all < 18.8, 0.20,
               np.where(t_all < 22.1, 0.20 + 0.55 * np.clip((t_all - 18.8) / 0.8, 0, 1),
                        0.78))))
    gust = 0.86 + 0.14 * np.sin(2 * np.pi * 0.13 * t_all + 0.5)
    stem_rain = (rain_ext * ext_env[:, None] + rain_roof * (1.0 - 0.6 * ext_env)[:, None]) * gust[:, None]
    # Kroplówki o bruk i wiatę w S1 / S8
    for ts in np.arange(0.15, 3.4, 0.17):
        ts2 = float(ts + RNG.uniform(-0.05, 0.05))
        place(stem_rain, mech_click(float(RNG.uniform(-0.8, 0.8)), float(RNG.uniform(2200, 4200)), 0.05), ts2, 0.8)

    # --- STEM 2: Trakcja, szyny i drzwi ---
    stem_tram = np.zeros((N, 2), dtype=np.float32)
    # Silnik trakcyjny: postój 0..3.5s -> przyspieszenie od 3.58s -> lekki wzrost pod most 16.3..19s -> oddalenie od 25s
    ramp = np.clip((t_all - 3.58) / 4.0, 0.0, 1.0)
    climb = np.clip((t_all - 16.30) / 2.5, 0.0, 1.0) * np.clip((22.5 - t_all) / 1.5, 0.0, 1.0)
    fade_dist = 1.0 - 0.72 * np.clip((t_all - 25.0) / 2.4, 0.0, 1.0)
    f_mot = 52.0 + 26.0 * ramp + 14.0 * climb
    ph = 2 * np.pi * np.cumsum(f_mot) / SR
    whine_f = 330.0 + 240.0 * ramp + 90.0 * climb
    wh_ph = 2 * np.pi * np.cumsum(whine_f + 3.0 * np.sin(2 * np.pi * 0.7 * t_all)) / SR
    motor = (np.sin(ph) * 0.020 + np.sin(2 * ph) * 0.009 + np.sin(wh_ph) * (0.004 + 0.006 * ramp))
    interior_muffle = np.where((t_all > 6.2) & (t_all < 18.8), 0.75, 1.0)
    stem_tram += stereo_pan((motor * fade_dist * interior_muffle).astype(np.float32), -0.08)

    # Podwójny dzwonek odjazdu pod twarde cięcie f86 = 3,583 s
    place(stem_tram, reverb(tram_bell(False, -0.25), IR_STREET, 0.30), 3.45, 0.95)
    place(stem_tram, reverb(tram_bell(False, -0.20), IR_STREET, 0.30), 3.583, 1.00)
    # Kroki piątki wsiadającej do wagonu (S2)
    for i, ts in enumerate([3.95, 4.28, 4.60, 4.92, 5.22, 5.50]):
        pan = -0.35 + 0.13 * i
        place(stem_tram, reverb(wet_step(pan, metal=(i >= 3)), IR_STREET, 0.18), ts, 0.55)
    place(stem_tram, reverb(pneumatic_door(), IR_TRAM, 0.25), 5.85, 0.95)

    # Rytm złączy szyn: rusza po odjeździe (od 4,3 s), przyspiesza z 0,86 s do 0,70 s, na moście wydrążony
    tj = 4.30
    period = 0.86
    while tj < 26.2:
        on_bridge = 18.9 <= tj <= 22.1
        snd = rail_joint(pan=float(RNG.uniform(-0.12, 0.12)), bridge=on_bridge)
        ir = IR_BRIDGE if on_bridge else (IR_STREET if (tj < 6.2 or tj >= 22.1) else IR_TRAM)
        wet = 0.38 if on_bridge else 0.14
        g = 0.85 if on_bridge else (0.72 if tj >= 22.1 else 0.62)
        if tj > 24.8:
            g *= max(0.15, 1.0 - (tj - 24.8) / 1.8)
        place(stem_tram, reverb(snd, ir, wet), tj, g)
        tj += period
        period = max(0.68, period * 0.988)
    # Wycieraczka w kabinie Wandy
    for ts in (16.05, 17.65, 19.10):
        place(stem_tram, wiper_swish(0.25), ts, 0.85)
    # Iskry na pantografie w S8
    for ts in (23.40, 25.10):
        place(stem_tram, reverb(spark_crackle(0.12), IR_STREET, 0.35), ts, 0.85)

    # --- STEM 3: Latarnie R->L, linka Kuby, trzy zakręty, stoper, kaseta Niny ---
    stem_events = np.zeros((N, 2), dtype=np.float32)
    for ts in (7.35, 8.55, 9.50, 11.20, 12.68, 13.15, 14.20, 15.25):
        g = 1.15 if ts in (9.50, 12.68) else 0.85
        place(stem_events, reverb(lamp_whoosh(0.62), IR_TRAM, 0.20), ts - 0.28, g)
    # Magnetofon Niny przy stoliku (klik PLAY i delikatny szum taśmy 7,0..9,2 s)
    place(stem_events, mech_click(0.35, 1300.0, 0.20), 7.00, 0.8)
    hiss = bandpass(RNG.standard_normal((N, 2)), 2500, 8000, 2) * 0.0035
    hiss_env = np.clip((t_all - 7.02) / 0.05, 0, 1) * np.clip((9.25 - t_all) / 0.05, 0, 1)
    stem_events += hiss * hiss_env[:, None]
    # Szelest szkicownika i ołówek Zosi
    place(stem_events, paper_rustle(0.40, -0.25), 6.55, 0.8)
    pencil_t = t_axis(1.5)
    pencil = bandpass(RNG.standard_normal(len(pencil_t)), 1800, 6500, 2) * (np.abs(np.sin(2 * np.pi * 5.5 * pencil_t)) ** 3) * np.sin(np.pi * pencil_t / 1.5) * 0.018
    place(stem_events, stereo_pan(pencil.astype(np.float32), -0.30), 7.35, 0.9)

    # Dwa szarpnięcia „dekoracyjną” linką (10,15 s i 10,95 s)
    for ts in (10.15, 10.95):
        place(stem_events, strap_tug(0.30), ts - 0.03, 1.0)
        place(stem_events, reverb(tram_bell(True, 0.25), IR_TRAM, 0.25), ts + 0.02, 0.95)

    # Trzy identyczne zakręty: klik stopera + łuk obręczy + szelest mapy Antka + 3 dźwięki łuków
    for ts in (13.15, 14.20, 15.25):
        place(stem_events, mech_click(-0.05, 2600.0, 0.13), ts - 0.05, 1.0)
        place(stem_events, reverb(flange_curve(0.05), IR_TRAM, 0.22), ts - 0.30, 0.90)
    place(stem_events, paper_rustle(0.50, 0.20), 14.35, 1.0)
    # Ząbek mosiężnego nastawnika Wandy (16,30 s)
    place(stem_events, mech_click(0.15, 900.0, 0.28), 16.30, 1.0)
    place(stem_events, mech_click(0.15, 700.0, 0.24), 16.42, 0.8)

    # Odległy dźwięk dzwonka we mgle po minięciu przystanku-widma (26,15 s)
    place(stem_events, reverb(lowpass(tram_bell(False, 0.35), 1600, 2), IR_BRIDGE, 0.65), 26.15, 0.32)

    # --- STEM 4: Muzyka (5-nutowy motyw piątki + 3x identyczna komórka zakrętów + rozbłysk wiaty-widma) ---
    stem_music = np.zeros((N, 2), dtype=np.float32)
    pads = [
        (0.0, 6.8, [73.42, 110.00, 146.83, 174.61, 220.00], 1.6, 1.8, 640.0, 0.28),    # Dm noc/deszcz -> wejście
        (5.8, 7.4, [73.42, 110.00, 146.83, 164.81, 196.00], 1.4, 1.8, 820.0, 0.28),    # Dm(add9) wnętrze przy mapie
        (12.2, 4.4, [73.42, 98.00, 146.83, 220.00, 246.94], 0.9, 1.2, 780.0, 0.24),    # Gm6/D zawieszenie trzech zakrętów
        (15.6, 7.2, [58.27, 87.31, 116.54, 146.83, 220.00, 293.66], 1.2, 2.0, 1150.0, 0.33),  # Bbmaj9/D złote szyny i most
        (22.0, 6.0, [55.00, 110.00, 146.83, 164.81, 220.00], 1.0, 2.4, 950.0, 0.30),   # Asus2(add4) bez rozwiązania: przystanek widmo
    ]
    for start, dur, freqs, atk, rel, cut, gain in pads:
        place(stem_music, pad_chord(freqs, dur, atk, rel, cut), start, gain)

    D4, E4, F4, A4, C5, D5, E5 = 293.66, 329.63, 349.23, 440.00, 523.25, 587.33, 659.25
    notes = [
        (0.65, D4, 0.36, -0.18), (1.75, F4, 0.30, 0.12), (2.85, A4, 0.32, -0.08),
        (4.25, C5, 0.28, 0.15), (5.45, E5, 0.30, -0.05),
        (6.60, A4, 0.30, -0.15), (8.20, F4, 0.26, 0.10),
        (9.85, E4, 0.28, 0.05), (11.35, D4, 0.28, -0.10),
        (16.45, F4, 0.30, -0.12), (17.65, A4, 0.30, 0.10),
        (19.05, D5, 0.34, 0.00), (20.20, C5, 0.30, 0.14), (21.35, A4, 0.28, -0.10),
        (22.65, E5, 0.30, 0.08), (25.30, D4, 0.32, -0.05), (26.35, E4, 0.30, 0.00),
    ]
    for ts, freq, vel, pan in notes:
        place(stem_music, felt_piano(freq, dur=max(0.1, min(3.2, DUR - ts - 0.01)), vel=vel, pan=pan), ts, 1.0)

    # Trzy identyczne zakręty = trzykrotnie TA SAMA komórka D5-C5-A4 (identyczny synth seed per note nie jest wymagany,
    # bo partials są deterministyczne; młotek ma tę samą charakterystykę i głośność)
    for ts in (13.15, 14.20, 15.25):
        for dt, f in [(0.00, D5), (0.22, C5), (0.44, A4)]:
            place(stem_music, felt_piano(f, dur=1.1, vel=0.24, pan=0.0), ts + dt, 1.0)
        place(stem_music, glass_bell(880.0, dur=1.2, vel=0.26, pan=0.18), ts + 0.12, 1.0)

    # Szklany most nad Wisłą (18,9..21,8 s) i odwrócony dzwonek wiaty-widma (24,0->24,6 s)
    for ts, f, pan in [(18.95, A4, -0.20), (19.55, C5, -0.08), (20.15, D5, 0.06), (20.80, E5, 0.18), (21.50, 880.0, 0.0)]:
        place(stem_music, glass_bell(f, dur=2.2, vel=0.36, pan=pan), ts, 1.0)
    tb = t_axis(1.1)
    rev_env = (tb / 1.1) ** 2.4
    ghost_tone = (np.sin(2 * np.pi * 587.33 * tb) * 0.020 + np.sin(2 * np.pi * 880.0 * tb) * 0.010) * rev_env
    place(stem_music, reverb(stereo_pan(ghost_tone.astype(np.float32), -0.35), IR_BRIDGE, 0.60), 23.50, 1.0)
    stem_music = reverb(stem_music, IR_BRIDGE, wet=0.26)

    # --- MIX & MASTER ---
    duck = np.ones(N)
    for ts, depth, width in [(3.55, 0.20, 0.16), (6.10, 0.14, 0.14), (10.15, 0.22, 0.10), (10.95, 0.22, 0.10),
                             (13.15, 0.12, 0.14), (14.20, 0.12, 0.14), (15.25, 0.12, 0.14), (24.60, 0.12, 0.35)]:
        duck -= depth * np.exp(-0.5 * ((t_all - (ts + 0.08)) / width) ** 2)
    arc = 0.92 + 0.30 * np.exp(-0.5 * ((t_all - 20.0) / 2.8) ** 2)
    mix = stem_rain * 1.0 + stem_tram * 1.0 + stem_events * 1.0 + stem_music * (duck * arc)[:, None]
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
    i_lufs = float(re.search(r"I:\s+(-?[\d.]+)\s+LUFS", s).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+)\s+dBFS", s).group(1))
    lra = float(re.search(r"LRA:\s+(-?[\d.]+)\s+LU", s).group(1))
    return i_lufs, tp, lra


if __name__ == "__main__":
    raw = build()
    out = OUT_DIR / "warsaw_five_tram_score_and_foley_48k24.wav"
    write_wav_24(out, raw)
    i0, tp0, lra0 = measure_ebur128(out)
    print(f"Pass 1: I={i0:.1f} LUFS | TP={tp0:.2f} dBTP | LRA={lra0:.1f} LU")
    if abs(i0 - (-15.3)) > 0.35:
        gain_db = -15.3 - i0
        # Reguła głośności zachowująca limit TP (delikatna kompresja tylko przy podbiciu > +1,5 dB)
        g = 10 ** (gain_db / 20.0)
        boosted = raw * g
        if gain_db > 0:
            boosted = np.tanh(boosted * 1.06) / np.tanh(1.06)
        up = signal.resample_poly(boosted, 4, 1, axis=0)
        boosted *= (10 ** (-1.9 / 20.0)) / (float(np.max(np.abs(up))) + 1e-9)
        raw = boosted.astype(np.float32)
        write_wav_24(out, raw)
        i0, tp0, lra0 = measure_ebur128(out)
        print(f"Pass 2 (trim {gain_db:+.2f} dB): I={i0:.1f} LUFS | TP={tp0:.2f} dBTP | LRA={lra0:.1f} LU")
    print(f"Wrote {out} ({DUR:.3f}s, {SR} Hz stereo 24-bit)")
    for w0 in range(0, 28, 2):
        seg = raw[w0 * SR:(w0 + 2) * SR]
        print(f"  window {w0:02d}-{w0+2:02d}s RMS: {20*np.log10(np.sqrt(np.mean(seg**2)) + 1e-12):6.2f} dBFS")
