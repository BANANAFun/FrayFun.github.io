# -*- coding: utf-8 -*-
# ============================================================================
#  tools/sfx.py — синтез звуковых эффектов (SFX) и фоновых подложек в public/*.wav
#  48 кГц, стерео, 16 бит. Нужны только numpy (без scipy).
#
#  ПОРЯДОК ЗАПУСКА (Windows, из папки zimniy_vozduh):
#     python -X utf8 tools/sfx.py          <- этот скрипт (≈10–20 с)
#     python -X utf8 tools/sfx_plan.py
#     python -X utf8 mix.py
#     python -X utf8 compose.py
#     python -X utf8 final.py
#
#  Опционально:  python -X utf8 tools/sfx.py <папка_вывода>   (по умолчанию public/)
#  Все звуки детерминированы (фиксированные seed) — повторный запуск даёт те же файлы.
# ============================================================================
import os, sys, wave
import numpy as np

SR = 48000
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # папка проекта
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(P, "public")


# ---------------------------------------------------------------- утилиты
def T(d):
    return np.arange(int(round(d * SR))) / SR


def write_wav(name, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    x = np.clip(x, -1, 1)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    pk = 20 * np.log10(np.abs(x).max() + 1e-12)
    rms = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
    print(f"  {name:20s} {len(x) / SR:6.2f} s   peak {pk:6.1f} dBFS   rms {rms:6.1f} dBFS")


def norm_peak(x, peak=0.7):
    return x * (peak / (np.abs(x).max() + 1e-12))


def norm_rms(x, rms_db=-26.0, peak_cap=0.6):
    g = 10 ** (rms_db / 20) / (np.sqrt((x ** 2).mean()) + 1e-12)
    x = x * g
    pk = np.abs(x).max()
    return x * (peak_cap / pk) if pk > peak_cap else x


def fade(x, fi=0.005, fo=0.02):
    x = x.copy(); n = len(x)
    a, b = int(fi * SR), int(fo * SR)
    if a: x[:a] *= (np.linspace(0, 1, a) ** 2)[:, None] if x.ndim == 2 else np.linspace(0, 1, a) ** 2
    if b: x[n - b:] *= (np.linspace(1, 0, b) ** 2)[:, None] if x.ndim == 2 else np.linspace(1, 0, b) ** 2
    return x


def st(x, pan=0.0):
    """моно -> стерео с панорамой (-1..1), равномощностная. pan может быть массивом."""
    a = (np.asarray(pan) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * np.sqrt(2)


def place(dst, src, t):
    i = int(round(t * SR))
    if i >= len(dst): return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n]


def shaped_noise(dur, gain_fn, seed, nfft=2048, hop=512, chans=2):
    """Шум со спектром, меняющимся во времени: gain_fn(t[:,None], f[None,:]) -> |H|.
    Синтез STFT со случайной фазой + overlap-add (окно Ханна)."""
    N = int(round(dur * SR))
    nfr = N // hop + nfft // hop + 2
    freqs = np.fft.rfftfreq(nfft, 1 / SR)
    times = (np.arange(nfr) * hop - nfft / 2) / SR
    G = gain_fn(np.clip(times, 0, dur)[:, None], freqs[None, :]).astype(np.float64)
    G = np.broadcast_to(G, (nfr, len(freqs)))
    win = np.hanning(nfft)
    rng = np.random.default_rng(seed)
    out = np.zeros((N + nfft * 2, chans))
    for c in range(chans):
        ph = rng.uniform(0, 2 * np.pi, G.shape)
        fr = np.fft.irfft(G * np.exp(1j * ph), nfft, axis=1) * win
        buf = np.zeros(nfr * hop + nfft)
        for k in range(nfr):
            buf[k * hop:k * hop + nfft] += fr[k]
        out[:len(buf[nfft // 2:nfft // 2 + N]), c] = buf[nfft // 2:nfft // 2 + N]
    out = out[:N]
    return out / (np.sqrt((out ** 2).mean()) + 1e-12) * 0.1


def bp(f, fc, bw_oct):
    """гауссов полосовой фильтр в лог-частоте (bw_oct — «сигма» в октавах)"""
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1.0) / fc) / bw_oct) ** 2)


def lp(f, fc, order=2):
    return 1.0 / np.sqrt(1 + (f / fc) ** (2 * order))


def hp(f, fc, order=2):
    return 1.0 / np.sqrt(1 + (fc / np.maximum(f, 1.0)) ** (2 * order))


def fft_filter(x, H):
    """статическая фильтрация в частотной области; H(f)"""
    n = len(x)
    m = 1 << int(np.ceil(np.log2(n + 1)))
    f = np.fft.rfftfreq(m, 1 / SR)
    X = np.fft.rfft(x, m, axis=0)
    h = H(f)
    return np.fft.irfft(X * (h[:, None] if x.ndim == 2 else h), m, axis=0)[:n]


def reverb(x, rt=0.8, mix=0.15, seed=7, predelay=0.012, bright=4000):
    """простая стерео-реверберация: свёртка с экспоненциально затухающим шумом"""
    if x.ndim == 1: x = st(x)
    rng = np.random.default_rng(seed)
    n = int(rt * SR * 1.2)
    t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * t / rt)[:, None]
    ir = fft_filter(ir, lambda f: lp(f, bright, 2))
    ir[:int(predelay * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(0, keepdims=True))
    m = 1 << int(np.ceil(np.log2(len(x) + n)))
    y = np.fft.irfft(np.fft.rfft(np.vstack([x, np.zeros((n, 2))]), m, axis=0) * np.fft.rfft(ir, m, axis=0), m, axis=0)[:len(x) + n]
    dry = np.vstack([x, np.zeros((n, 2))])
    return dry * (1 - mix) + y * mix * 1.4


def osc(freq, dur=None, t=None, phase=0.0):
    """синус с переменной частотой (freq — число или массив)"""
    if t is None: t = T(dur)
    f = np.broadcast_to(np.asarray(freq, dtype=np.float64), t.shape)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


def loopable(x, xf=1.5):
    """делает файл бесшовно зацикливаемым: хвост равномощностно сводится в начало"""
    n = int(xf * SR)
    body = x[:-n].copy()
    a = np.linspace(0, np.pi / 2, n)[:, None]
    body[:n] = body[:n] * np.sin(a) + x[-n:] * np.cos(a)
    return body


def smooth_rand(t, seed, rate=0.15, n=5):
    """плавная случайная кривая ~[-1..1] из суммы медленных синусов"""
    rng = np.random.default_rng(seed)
    y = np.zeros_like(t)
    for _ in range(n):
        y += np.sin(2 * np.pi * rng.uniform(0.3, 1.0) * rate * t + rng.uniform(0, 2 * np.pi))
    return y / np.sqrt(n / 2) / 1.6


# ---------------------------------------------------------------- звуки
def whoosh(dur, f0, f1, seed, pan0=-0.6, pan1=0.6, peak_at=0.55, bw=0.55):
    def g(t, f):
        u = t / dur
        fc = f0 * (f1 / f0) ** np.clip(u / peak_at, 0, 1) if f1 > f0 else f0 * (f1 / f0) ** u
        env = np.where(u < peak_at, (u / peak_at) ** 2.2, ((1 - u) / (1 - peak_at)) ** 1.6)
        return env * (bp(f, fc, bw) + 0.25 * bp(f, fc * 2.2, bw * 0.8)) * hp(f, 120)
    x = shaped_noise(dur, g, seed)
    m = x.mean(1)
    pan = np.linspace(pan0, pan1, len(m))
    y = st(m, pan) * 0.8 + x * 0.2
    return fade(reverb(y, rt=0.6, mix=0.12), 0.003, 0.05)


def soft_pop():
    t = T(0.18)
    f = 220 + 520 * np.exp(-t / 0.012)
    x = osc(f, t=t) * np.exp(-t / 0.045) * (1 - np.exp(-t / 0.0015))
    x += 0.5 * osc(f * 2.01, t=t) * np.exp(-t / 0.02)
    click = np.random.default_rng(3).standard_normal(len(t)) * np.exp(-t / 0.0025) * 0.25
    x += fft_filter(click, lambda fr: bp(fr, 2500, 0.8))
    return fade(reverb(st(x), rt=0.35, mix=0.1), 0.0005, 0.03)


def glass_clang():
    """Огромная стеклянная крышка падает на город: удар + металлический звон + стеклянный блеск,
    отскоки и «дребезг» оседающей крышки."""
    dur = 4.2
    t = T(dur)
    out = np.zeros((len(t), 2))
    rng = np.random.default_rng(11)

    def hit(amp, ring_amp, seed):
        h = np.zeros((len(t), 2))
        # низкий «бум» с падением высоты
        fth = 46 + 55 * np.exp(-t / 0.035)
        thud = osc(fth, t=t) * np.exp(-t / 0.32) * (1 - np.exp(-t / 0.002))
        thud += 0.5 * osc(fth * 1.5, t=t) * np.exp(-t / 0.12)
        nb = shaped_noise(0.6, lambda tt, f: np.exp(-tt / 0.07) * lp(f, 260, 2), seed)[:, 0]
        nb = np.pad(nb, (0, len(t) - len(nb)))
        h += st(thud * 0.9 + nb * 2.2) * amp
        # жёсткий транзиент удара (стекло о крыши)
        tr = shaped_noise(0.12, lambda tt, f: np.exp(-tt / 0.008) * hp(f, 1800, 1), seed + 1)
        h[:len(tr)] += tr * 3.0 * amp
        # металлические неармонические партиалы (обод крышки), L/R чуть расстроены -> биения
        base = 174.0
        ratios = [1.0, 2.17, 3.39, 4.93, 6.79, 8.92, 11.3, 14.05]
        amps = [1.0, 0.75, 0.6, 0.45, 0.33, 0.24, 0.16, 0.1]
        decs = [2.4, 2.0, 1.6, 1.25, 0.95, 0.7, 0.52, 0.38]
        ring = np.zeros((len(t), 2))
        for r, a, d in zip(ratios, amps, decs):
            det = rng.uniform(0.0008, 0.0025)
            for c, s in ((0, -1), (1, 1)):
                ring[:, c] += a * np.sin(2 * np.pi * base * r * (1 + s * det) * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
        # стеклянный блеск: высокие быстро гаснущие партиалы
        for fq, a, d in [(2430, .35, .55), (3180, .3, .45), (4120, .25, .35), (5310, .2, .28), (6870, .14, .2), (8650, .08, .14)]:
            vib = 1 + 0.002 * np.sin(2 * np.pi * rng.uniform(4, 7) * t)
            ring += st(osc(fq * vib, t=t) * np.exp(-t / d) * a, rng.uniform(-.5, .5))
        h += ring * ring_amp * (1 - np.exp(-t / 0.001))[:, None]
        return h

    # главный удар + два отскока
    for t0, a, ra, sd in [(0.0, 1.0, 0.55, 21), (0.21, 0.42, 0.3, 31), (0.355, 0.2, 0.16, 41)]:
        place(out, hit(a, ra, sd), t0)
    # оседание: крышка «качается» — ускоряющиеся касания обода (как монетка на столе)
    tw = T(1.6)
    rate = 4 + 14 * (tw / 1.6) ** 1.6
    ph = np.cumsum(rate) / SR
    ticks = np.flatnonzero(np.diff(np.floor(ph)) > 0)
    for k, i in enumerate(ticks):
        tt = i / SR
        a = 0.13 * (1 - tt / 1.6) ** 1.3
        n = int(0.09 * SR); tk = np.arange(n) / SR
        s = (np.sin(2 * np.pi * 1890 * tk) * 0.6 + np.sin(2 * np.pi * 2960 * tk) * 0.4 + np.sin(2 * np.pi * 377 * tk) * 0.5) * np.exp(-tk / 0.03)
        place(out, st(s * a, 0.3 * np.sin(k)), 0.5 + tt)
    out = reverb(out, rt=1.6, mix=0.22, bright=6000)
    return fade(out[:int(dur * SR)], 0.0005, 0.4)


def wind_ambience(dur=20.0, seed=101):
    full = dur + 2.0
    def g(t, f):
        lvl = 0.62 + 0.38 * smooth_rand(t, seed, 0.12)
        fc = 380 * 2 ** (0.7 * smooth_rand(t, seed + 1, 0.09))
        whfc = 950 * 2 ** (0.35 * smooth_rand(t, seed + 2, 0.07))
        wh = 0.10 * np.clip(smooth_rand(t, seed + 3, 0.1), 0, 1) * bp(f, whfc, 0.06)
        return lvl * (lp(f, fc, 1.5) * hp(f, 70, 2) + wh)
    x = shaped_noise(full, g, seed, nfft=4096, hop=1024)
    return norm_rms(loopable(x, 2.0), -26)


def wind_gust(seed=202):
    dur = 3.4
    def g(t, f):
        u = t / dur
        env = np.where(u < 0.38, np.sin(np.pi / 2 * u / 0.38) ** 2, np.cos(np.pi / 2 * (u - 0.38) / 0.62) ** 1.5)
        fc = 300 + 1000 * np.sin(np.pi * np.clip(u / 0.9, 0, 1)) ** 2
        wh = 0.18 * bp(f, 700 + 900 * env, 0.05) + 0.08 * bp(f, 1500 + 1200 * env, 0.04)
        return env * (lp(f, fc, 1.3) * hp(f, 60, 2) + wh * env)
    x = shaped_noise(dur, g, seed, nfft=4096, hop=1024)
    m = x.mean(1)
    x = x * 0.6 + st(m, np.linspace(-0.5, 0.5, len(m))) * 0.4
    return norm_peak(fade(x, 0.05, 0.2), 0.7)


def engine_start(seed=303):
    """холодный пуск: стартер ~0.85 с, схватывает, перегазовка и холостой ход"""
    dur = 3.8
    t = T(dur)
    rng = np.random.default_rng(seed)
    out = np.zeros(len(t))
    tc = 0.85                                  # момент схватывания
    # --- стартер: «рур-рур-рур» — компрессия тормозит мотор (≈4.6 Гц)
    cm = t < tc + 0.05
    tt = t[cm]
    comp = 0.5 + 0.5 * np.cos(2 * np.pi * 4.6 * tt)
    f_st = (150 + 25 * tt / tc) * (1 - 0.12 * comp)
    whine = osc(f_st, t=tt) * 0.5 + osc(f_st * 2, t=tt) * 0.3 + osc(f_st * 3.02, t=tt) * 0.15
    mech = shaped_noise(len(tt) / SR, lambda a, f: bp(f, 1800, 0.6), seed)[:, 0] * 2.5
    rum = shaped_noise(len(tt) / SR, lambda a, f: lp(f, 220, 2), seed + 1)[:, 0] * 4
    st_env = (1 - 0.65 * comp) * np.minimum(1, tt / 0.03) * np.clip((tc + 0.05 - tt) / 0.06, 0, 1)
    out[cm] += (whine * 0.55 + mech * 0.35 + rum) * st_env * 0.55
    # --- двигатель: вспышки в цилиндрах; rpm: схватывание -> 1700 -> холостые 850
    tr = np.clip(t - tc, 0, None)
    rpm = np.where(t < tc, 0, 850 + 900 * (tr / 0.22) * np.exp(1 - tr / 0.22) + 120 * np.exp(-tr / 1.2))
    fire = rpm / 60 * 2                       # 4 цилиндра
    ph = np.cumsum(fire) / SR
    idx = np.flatnonzero(np.diff(np.floor(ph)) > 0)
    kn = int(0.06 * SR); tk = np.arange(kn) / SR
    for i in idx:
        a = rng.uniform(0.8, 1.15) * (0.6 if rng.random() < 0.06 else 1)  # неровный холодный мотор
        f1 = rng.uniform(70, 95)
        k = (np.sin(2 * np.pi * f1 * tk) * np.exp(-tk / 0.018) + rng.standard_normal(kn) * 0.35 * np.exp(-tk / 0.006))
        n = min(kn, len(out) - i)
        out[i:i + n] += k[:n] * a * 0.5
    eng_env = np.where(t < tc, 0, np.minimum(1, (t - tc) / 0.02))
    body = fft_filter(out * 1.0, lambda f: lp(f, 700, 2) + 0.15 * bp(f, 2600, 0.5))
    rumble = shaped_noise(dur, lambda a, f: lp(f, 160, 2), seed + 2)[:, 0] * 2.2 * eng_env * (rpm / 1700 + 0.3)
    valve = shaped_noise(dur, lambda a, f: bp(f, 3200, 0.4), seed + 3)[:, 0] * 0.4 * eng_env * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(fire / 2) / SR))
    y = np.where(t < tc, out, body) + rumble + valve
    # общий спад к концу (холостой ход уходит в микс)
    y *= np.clip((dur - t) / 1.4, 0, 1) ** 1.2
    x = st(y) * 0.85 + shaped_noise(dur, lambda a, f: lp(f, 300, 2), seed + 4) * 0.4 * eng_env[:, None]
    x = reverb(x, rt=0.5, mix=0.12)
    return norm_peak(fade(x[:len(t)], 0.003, 0.3), 0.7)


def exhaust_puff(seed=404):
    dur = 0.9
    def g(t, f):
        env = (1 - np.exp(-t / 0.012)) * np.exp(-t / 0.22)
        return env * (lp(f, 420, 2) + 0.25 * bp(f, 1300, 0.6) * np.exp(-t / 0.08))
    x = shaped_noise(dur, g, seed, nfft=1024, hop=256)
    return norm_peak(fade(reverb(x, rt=0.5, mix=0.15), 0.002, 0.2), 0.7)


def cat_sneeze(seed=505):
    """крошечное кошачье «пфф-тсчи»"""
    dur = 0.55
    x = np.zeros((int(dur * SR), 2))
    inh = shaped_noise(0.16, lambda t, f: (t / 0.16) ** 2 * bp(f, 4200, 0.7), seed) * 0.25
    place(x, inh, 0.02)
    def g(t, f):
        env = (1 - np.exp(-t / 0.003)) * np.exp(-t / 0.055)
        return env * (bp(f, 3600, 0.55) + 0.5 * bp(f, 7000, 0.4))
    burst = shaped_noise(0.25, g, seed + 1, nfft=512, hop=128)
    place(x, burst, 0.2)
    tt = T(0.05)
    chirp = osc(1250 - 500 * tt / 0.05, t=tt) * np.hanning(len(tt)) * 0.12
    place(x, st(chirp), 0.205)
    return norm_peak(fade(reverb(x, rt=0.3, mix=0.1), 0.002, 0.05), 0.7)


def purr(seed=606):
    """мурчание: вдох (≈23 Гц) / выдох (≈26 Гц), 3 цикла -> бесшовная петля"""
    cyc = [(1.05, 23.0, 0.75), (0.2, 0, 0), (1.45, 26.0, 1.0), (0.25, 0, 0)]
    clen = sum(c[0] for c in cyc)
    dur = clen * 3
    n = int(round(dur * SR))
    rng = np.random.default_rng(seed)
    exc = np.zeros(n)
    kn = int(0.022 * SR); tk = np.arange(kn) / SR
    pos = 0.0
    for _ in range(3):
        for d, f, a in cyc:
            if f > 0:
                tt = 0.0
                while tt < d:
                    env = np.sin(np.pi * tt / d) ** 0.6
                    k = rng.standard_normal(kn) * np.exp(-tk / 0.006) + np.sin(2 * np.pi * 110 * tk) * np.exp(-tk / 0.008) * 0.8
                    i = int((pos + tt) * SR)
                    m = min(kn, n - i)
                    if m > 0: exc[i:i + m] += k[:m] * env * a * rng.uniform(0.85, 1.1)
                    tt += 1.0 / (f * rng.uniform(0.97, 1.03))
            pos += d
    y = fft_filter(exc, lambda f: (lp(f, 480, 2) + 0.6 * bp(f, 240, 0.4)) * hp(f, 40, 2))
    x = st(y) * 0.9 + shaped_noise(dur, lambda t, f: bp(f, 300, 0.8), seed) * 0.02
    return norm_rms(x, -24, 0.6)


def clock_tick():
    """настенные часы: тик (0.05 с) / так (1.05 с), петля 2 с"""
    dur = 2.0
    x = np.zeros((int(dur * SR), 2))
    for t0, parts, wood in [(0.05, (3150, 4720, 6240), 980), (1.05, (2630, 3940, 5410), 860)]:
        tt = T(0.08)
        s = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) * a for f, d, a in zip(parts, (0.018, 0.012, 0.008), (1, .6, .35)))
        s += np.sin(2 * np.pi * wood * tt) * np.exp(-tt / 0.012) * 0.7
        s += np.random.default_rng(int(t0 * 10)).standard_normal(len(tt)) * np.exp(-tt / 0.0015) * 0.5
        place(x, st(s, -0.15), t0)
    x = reverb(x, rt=0.4, mix=0.18, bright=5000)
    y = x[:int(dur * SR)].copy()
    tail = x[int(dur * SR):]
    y[:len(tail)] += tail                      # хвост реверберации переносим в начало -> бесшовно
    return norm_peak(y, 0.6)


def notification_ding():
    dur = 1.6
    x = np.zeros((int(dur * SR), 2))
    for t0, f0, a in [(0.0, 1318.5, 0.85), (0.11, 1975.5, 1.0)]:
        tt = T(dur - t0)
        s = sum(np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / d) * g for r, d, g in [(1, .55, 1), (2.0, .25, .25), (3.01, .12, .12), (4.2, .08, .06)])
        s *= 1 - np.exp(-tt / 0.002)
        place(x, st(s * a), t0)
    return norm_peak(fade(reverb(x, rt=0.7, mix=0.15, bright=7000), 0.0, 0.2)[:int(dur * SR)], 0.6)


def room_tone(dur=20.0, seed=707):
    full = dur + 2.0
    def g(t, f):
        lvl = 1 + 0.08 * smooth_rand(t, seed, 0.1)
        return lvl * lp(f, 900, 1) * hp(f, 40, 2) / np.sqrt(np.maximum(f, 20) / 100)
    x = shaped_noise(full, g, seed, nfft=4096, hop=1024)
    t = T(full)
    hum = (np.sin(2 * np.pi * 100 * t) * 0.6 + np.sin(2 * np.pi * 200 * t) * 0.25 + np.sin(2 * np.pi * 300 * t) * 0.08) * 0.012
    x = x + st(hum * (1 + 0.1 * smooth_rand(t, seed + 1, 0.05)))
    return norm_rms(loopable(x, 2.0), -30)


def summer_ambience(dur=20.0, seed=808):
    full = dur + 2.0
    rng = np.random.default_rng(seed)
    t = T(full)
    air = shaped_noise(full, lambda tt, f: (0.8 + 0.2 * smooth_rand(tt, seed, 0.1)) * lp(f, 500, 2) * hp(f, 60, 2), seed) * 0.35
    # цикады: высокий шум, пульсирующий ≈160 Гц, медленно накатывает
    cic_mod = (0.5 + 0.5 * np.sin(2 * np.pi * 160 * t)) ** 3
    swell = 0.55 + 0.45 * smooth_rand(t, seed + 1, 0.08)
    cic = shaped_noise(full, lambda tt, f: bp(f, 5600, 0.18) + 0.5 * bp(f, 7400, 0.12), seed + 2) * (cic_mod * swell)[:, None] * 0.10
    birds = np.zeros((len(t), 2))
    tp = 0.6
    while tp < full - 2.5:
        nchirp = rng.integers(2, 7)
        base = rng.uniform(2600, 4600)
        kind = rng.integers(0, 3)
        pan = rng.uniform(-0.8, 0.8)
        lvl = rng.uniform(0.25, 0.8)
        tc = tp
        for k in range(nchirp):
            d = rng.uniform(0.045, 0.12)
            tt = T(d); u = tt / d
            if kind == 0:   f = base * (1 + 0.45 * u)                       # восходящий свист
            elif kind == 1: f = base * (1.4 - 0.5 * u)                      # нисходящий
            else:           f = base * (1 + 0.12 * np.sin(2 * np.pi * 38 * tt))  # трель
            s = (osc(f, t=tt) + 0.15 * osc(2 * f, t=tt)) * np.sin(np.pi * u) ** 1.5
            place(birds, st(s * lvl, pan), tc)
            tc += d + rng.uniform(0.03, 0.09)
        tp = tc + rng.uniform(0.9, 3.0)
    birds = reverb(birds, rt=0.9, mix=0.25, bright=7000)[:len(t)]
    x = air + cic + birds * 0.35
    return norm_rms(loopable(x, 2.0), -27, 0.5)


def riser(seed=909):
    dur = 1.6
    t = T(dur)
    def g(tt, f):
        u = tt / dur
        return (u ** 2.5) * bp(f, 300 * (5000 / 300) ** u, 0.45)
    x = shaped_noise(dur, g, seed)
    u = t / dur
    tone = osc(180 * 2 ** (2 * u ** 1.5), t=t) * u ** 3 * 0.08
    x = x + st(tone)
    return norm_peak(fade(x, 0.05, 0.03), 0.6)


def timelapse_swoosh(seed=1001):
    """таймлапс: серия «вжух»-ов (смена дня и ночи) + ускоряющееся тиканье"""
    dur = 3.9
    x = np.zeros((int(dur * SR), 2))
    for k in range(4):
        w = whoosh(0.95, 350, 1900, seed + k, pan0=(-0.7 if k % 2 == 0 else 0.7), pan1=(0.7 if k % 2 == 0 else -0.7), peak_at=0.5, bw=0.5)
        place(x, w * (0.8 if k % 2 else 1.0), 0.05 + k * 0.92)
    t = T(dur)
    rate = 5 + 11 * (t / dur)
    ph = np.cumsum(rate) / SR
    tt = T(0.04)
    tick = (np.sin(2 * np.pi * 3300 * tt) * np.exp(-tt / 0.008) + np.sin(2 * np.pi * 950 * tt) * np.exp(-tt / 0.01) * 0.6)
    for j, i in enumerate(np.flatnonzero(np.diff(np.floor(ph)) > 0)):
        place(x, st(tick * 0.035 * (1 if j % 2 else 0.75), -0.2), i / SR)
    env = np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.4)
    return norm_peak(x[:len(t)] * env[:, None], 0.65)


# ---------------------------------------------------------------- main
def main():
    print("SFX ->", OUT)
    jobs = [
        ("whoosh_a", lambda: norm_peak(whoosh(0.75, 380, 2600, 1), 0.65)),
        ("whoosh_b", lambda: norm_peak(whoosh(1.1, 220, 1300, 2, pan0=0.5, pan1=-0.5, peak_at=0.45, bw=0.7), 0.65)),
        ("pop", lambda: norm_peak(soft_pop(), 0.6)),
        ("glass_clang", lambda: norm_peak(glass_clang(), 0.8)),
        ("wind_ambience", wind_ambience),
        ("wind_gust", wind_gust),
        ("engine_start", engine_start),
        ("exhaust_puff", exhaust_puff),
        ("cat_sneeze", cat_sneeze),
        ("purr", purr),
        ("clock_tick", clock_tick),
        ("notification_ding", notification_ding),
        ("room_tone", room_tone),
        ("summer_ambience", summer_ambience),
        ("riser", riser),
        ("timelapse_swoosh", timelapse_swoosh),
    ]
    for name, fn in jobs:
        write_wav(name, fn())
    print("SFX_OK", len(jobs), "files")


if __name__ == "__main__":
    main()
