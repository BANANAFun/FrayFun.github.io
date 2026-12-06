#!/usr/bin/env python3
"""Original background music for the Short: slow D-minor waltz, cello + piano.

Fully synthesized (no samples): additive piano with inharmonicity and
per-partial decay, additive bowed cello with vibrato/portamento/body
resonances, synthetic stereo convolution reverb, BS.1770 loudness normalize.

Usage: python3 tools/music.py [out.wav]
Default output: <project>/public/music.wav  (62.0 s, 48 kHz, 16-bit stereo)
"""
import os
import sys
import numpy as np
from multiprocessing import Pool
from scipy import signal
from scipy.io import wavfile

SR = 48000
TOTAL = 62.0
BPM = 90.0
BPM_END = 72.0          # ritardando over the last bars
RIT_START_BEAT = 81     # bar 28
START_OFFSET = 0.15     # seconds of air before the first note
TARGET_LUFS = -18.0
PEAK_CEIL_DB = -3.0
SEED = 20261206

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_OUT = os.path.join(os.path.dirname(HERE), "public", "music.wav")


# ----------------------------------------------------------------- timing
_grid = np.arange(0, 200, 0.01)
_tempo = np.where(_grid < RIT_START_BEAT, BPM,
                  np.maximum(BPM_END, BPM - (BPM - BPM_END) * (_grid - RIT_START_BEAT) / 9.0))
_secs = np.concatenate([[0], np.cumsum(60.0 / _tempo[:-1] * 0.01)])


def beat_time(p):
    return START_OFFSET + float(np.interp(p, _grid, _secs))


def bt(bar, beat):
    """bar is 1-based, beat 0..2 (may be fractional)."""
    return beat_time((bar - 1) * 3 + beat)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


# ----------------------------------------------------------------- harmony
# (bass midi, upper voicing)
CH = {
    "Dm":    (38, [53, 57, 62]),
    "Dm/C":  (36, [53, 57, 62]),
    "Gm":    (43, [55, 58, 62]),
    "Gm7":   (43, [53, 58, 62]),
    "A7":    (45, [55, 61, 64]),
    "C7":    (36, [52, 58, 60]),
    "F":     (41, [53, 57, 60]),
    "F/A":   (45, [53, 57, 60]),
    "Bb":    (46, [53, 58, 62]),
    "Em7b5": (40, [55, 58, 62]),
    "Dm/A":  (45, [53, 57, 62]),
    "D":     (38, [54, 57, 62]),
}
PROG = ["Dm", "Dm", "Gm", "A7",                      # 1-4 intro
        "Dm", "Dm", "Gm", "Gm", "C7", "F", "Bb", "A7",  # 5-12 A
        "Dm", "Dm/C", "Bb", "Em7b5", "Dm/A", "A7", "Dm", "Dm",  # 13-20 A'
        "Gm", "C7", "F", "A7",                       # 21-24 bridge
        "Bb", "F/A", "Gm7", "A7", "D", "D"]          # 25-30 lift + Picardy
ARP_BARS = {4, 12, 20, 21, 22}                       # where the cello rests

# cello phrases: (bar, beat, dur_beats, midi)
PHRASES = [
    [(5, 0, 2, 57), (5, 2, 1, 62), (6, 0, 3, 65), (7, 0, 1, 64), (7, 1, 1, 62),
     (7, 2, 1, 58), (8, 0, 2, 62)],
    [(9, 0, 2, 60), (9, 2, 1, 58), (10, 0, 3, 57), (11, 0, 1.5, 62), (11, 1.5, 0.5, 60),
     (11, 2, 1, 58), (12, 0, 2.2, 57)],
    [(13, 1, 1, 53), (13, 2, 1, 57), (14, 0, 3, 62), (15, 0, 2, 65), (15, 2, 1, 62),
     (16, 0, 2.6, 64)],
    [(17, 0, 2, 65), (17, 2, 1, 64), (18, 0, 3, 61), (19, 0, 5, 62)],
    [(23, 0, 1, 57), (23, 1, 1, 60), (23, 2, 1, 65), (24, 0, 2.6, 64)],
    [(25, 0, 2, 62), (25, 2, 1, 65), (26, 0, 2, 69), (26, 2, 1, 65), (27, 0, 2, 62),
     (27, 2, 1, 58), (28, 0, 2, 61), (28, 2, 1, 64), (29, 0, 3, 66), (30, 0, 8, 62)],
]


# ----------------------------------------------------------------- piano
def piano_note(args):
    midi, vel, dur, seed = args
    rng = np.random.default_rng(seed)
    f0 = mtof(midi)
    B = np.interp(midi, [36, 84], [0.0003, 0.0008])
    rel = 0.28
    n_s = int((dur + rel + 0.05) * SR)
    t = np.arange(n_s) / SR
    out = np.zeros(n_s)
    nstr = 2 if midi < 45 else 3
    detune = [0.0, 0.9, -0.7][:nstr]                     # cents
    tau0 = float(np.clip(4.5 * (220.0 / f0) ** 0.6, 1.2, 9.0))
    hpos = 1.0 / 7.3                                      # hammer strike position
    bright = 0.35 + 0.65 * vel
    for n in range(1, 17):
        fn = n * f0 * np.sqrt(1 + B * n * n)
        if fn > 14000:
            break
        a = (1.0 / n ** 1.15) * abs(np.sin(np.pi * n * hpos)) ** 0.6
        a *= np.exp(-(n - 1) * (1.0 - bright) * 0.45)
        tau_fast = tau0 / (1 + 0.45 * (n - 1)) * 0.35
        tau_slow = tau0 / (1 + 0.22 * (n - 1))
        env = 0.65 * np.exp(-t / tau_fast) + 0.35 * np.exp(-t / tau_slow)
        p = np.zeros(n_s)
        for d in detune:
            fd = fn * 2 ** ((d + rng.normal(0, 0.15)) / 1200.0)
            p += np.sin(2 * np.pi * fd * t + rng.uniform(0, 2 * np.pi))
        out += a * env * p / nstr
    # hammer attack + felt thump
    att = np.minimum(1.0, t / 0.0025)
    out *= att
    nl = int(0.03 * SR)
    noise = rng.normal(0, 1, nl)
    sos = signal.butter(2, [min(f0 * 2, 3000), min(f0 * 12, 9000)], "bandpass", fs=SR, output="sos")
    noise = signal.sosfilt(sos, noise) * np.exp(-np.arange(nl) / SR / 0.006)
    out[:nl] += noise * 0.05 * vel
    # damper release
    k = int(dur * SR)
    if k < n_s:
        out[k:] *= np.exp(-(t[k:] - dur) / (rel / 4.0))
    return out * vel


def piano_events(rng):
    ev = []  # (time, midi, vel, dur)

    def add(time, midi, vel, dur):
        ev.append((time + rng.normal(0, 0.007), midi, float(np.clip(vel * rng.uniform(0.9, 1.08), 0.1, 1)), dur))

    for b, name in enumerate(PROG, start=1):
        bass, up = CH[name]
        bar_end = bt(b + 1, 0) + 0.06                 # pedal overlap
        lift = 1.12 if b >= 25 else 1.0
        if b == 29:                                   # rolled D major, rings to the end
            end = TOTAL - bt(b, 0) + 0.5
            notes = [26, 38, 45, 50, 54, 57, 62, 69]
            for i, m in enumerate(notes):
                add(bt(b, 0) + i * 0.045, m, (0.5 if i < 2 else 0.36) * lift, end - i * 0.045)
            continue
        if b == 30:
            continue
        if b in ARP_BARS:
            seq = [bass, up[0], up[1], up[2], up[1] + 12 if b in (20, 22) else up[1], up[0]]
            for i, m in enumerate(seq):
                s = bt(b, i * 0.5)
                add(s, m, (0.5 if i == 0 else 0.33 - 0.02 * abs(i - 3)), bar_end - s)
            continue
        s = bt(b, 0)
        add(s, bass, 0.52 * lift, bar_end - s)
        if b in (1, 5, 13, 25):                       # deeper octave on section starts
            add(s, bass - 12, 0.3, bar_end - s)
        for beat, v in ((1, 0.30), (2, 0.25)):
            s2 = bt(b, beat)
            for j, m in enumerate(up):
                add(s2 + j * 0.004, m, v * lift * (1.08 if j == len(up) - 1 else 1.0), bar_end - s2)
    return ev


# ----------------------------------------------------------------- cello
BODY = [(205, 6.0, 1.3), (460, 4.5, 1.6), (720, -3.0, 1.5), (1300, 3.0, 2.0), (2500, 4.0, 2.5)]


def peaking(f, gain_db, q):
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]
    a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return np.array(b) / a[0], np.array(a) / a[0]


def smooth_noise(rng, n, cutoff, scale=1.0):
    sos = signal.butter(2, cutoff, "lowpass", fs=SR, output="sos")
    x = signal.sosfilt(sos, rng.normal(0, 1, n + SR))[SR:]
    return x / (np.std(x) + 1e-12) * scale


def smoothstep(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def cello_phrase(args):
    phrase, seed = args
    rng = np.random.default_rng(seed)
    notes = [(bt(b, be), bt(b, be + d) if bt(b, be + d) < TOTAL else bt(b, be) + d * 0.8, m)
             for (b, be, d, m) in phrase]
    t0 = notes[0][0] - 0.02
    t_end = min(notes[-1][1] + 0.45, TOTAL + 0.3)
    n_s = int((t_end - t0) * SR)
    t = t0 + np.arange(n_s) / SR

    # --- pitch curve (midi), with portamento on chosen transitions
    pitch = np.full(n_s, float(notes[0][2]))
    glide = np.zeros(n_s)
    for i in range(1, len(notes)):
        on, _, m = notes[i]
        pm = notes[i - 1][2]
        jump = m - pm
        do_glide = abs(jump) >= 4 or (abs(jump) == 3 and jump > 0)
        gt = 0.11 if do_glide else 0.025
        x = smoothstep((t - (on - gt)) / gt)
        pitch = pitch + jump * x
        if do_glide:
            glide = np.maximum(glide, np.exp(-((t - on + gt / 2) / gt) ** 2))
    # --- vibrato (delayed per note), rate wobble, pitch drift
    depth = np.zeros(n_s)
    for i, (on, off, m) in enumerate(notes):
        ts = t - on
        mask = (t >= on) & (t < (notes[i + 1][0] if i + 1 < len(notes) else t_end))
        d = 20.0 * smoothstep((ts - 0.25) / 0.4) * (1 - 0.15 * smoothstep((ts - 2.0) / 1.5))
        depth[mask] = np.maximum(d[mask], 0)
    depth *= (1 - 0.7 * glide)
    rate = 5.5 + 0.25 * smooth_noise(rng, n_s, 0.7)
    vphase = 2 * np.pi * np.cumsum(rate) / SR
    cents = depth * np.sin(vphase) + 3.0 * smooth_noise(rng, n_s, 1.5)
    f = 440 * 2 ** ((pitch - 69 + cents / 100) / 12)
    phase = 2 * np.pi * np.cumsum(f) / SR

    # --- bow amplitude envelope
    env = np.zeros(n_s)
    for i, (on, off, m) in enumerate(notes):
        nxt = notes[i + 1][0] if i + 1 < len(notes) else None
        seg_end = nxt if nxt is not None else off
        mask = (t >= on - 0.0) & (t < seg_end)
        ts = t[mask] - on
        L = seg_end - on
        if i == 0:
            a = smoothstep(ts / 0.12)
        else:
            rebow = (abs(phrase[i][1]) < 1e-6)          # bow change on downbeats
            floor = 0.55 if rebow else 0.82
            a = floor + (1 - floor) * smoothstep(ts / (0.10 if rebow else 0.08))
        shape = 0.85 + 0.15 * np.sin(np.pi * np.clip(ts / max(L, 1e-3), 0, 1)) ** 0.8
        env[mask] = a * shape
    last_off = notes[-1][1]
    tail = t >= last_off
    env[tail] = env[np.argmax(tail) - 1 if tail.any() else -1] * np.exp(-(t[tail] - last_off) / 0.09)
    # phrase arc (gentle swell to the middle, soft end)
    span = (t - notes[0][0]) / max(last_off - notes[0][0], 1e-3)
    env *= 0.82 + 0.18 * np.sin(np.pi * np.clip(span, 0, 1))
    env *= 1 + 0.04 * smooth_noise(rng, n_s, 3.0)
    env = np.maximum(env, 0)
    env = signal.sosfiltfilt(signal.butter(2, 30, fs=SR, output="sos"), env)
    env = np.maximum(env, 0)

    # --- additive band-limited bowed string
    out = np.zeros(n_s)
    fmax = f.max()
    for n in range(1, 30):
        if n * fmax > 11000:
            break
        a = 1.0 / n
        if n % 2 == 0:
            a *= 0.85
        jitter = 1 + 0.12 * smooth_noise(rng, n_s, 4.0)
        tilt = np.power(env + 1e-4, 0.06 * (n - 1))    # softer = darker
        out += a * jitter * tilt * np.sin(n * phase + rng.uniform(0, 2 * np.pi))
    out *= env
    # bow noise (hiss + attack scratch)
    hiss = signal.sosfilt(signal.butter(2, [1500, 6000], "bandpass", fs=SR, output="sos"),
                          rng.normal(0, 1, n_s))
    denv = np.maximum(np.gradient(env) * SR, 0)
    denv /= denv.max() + 1e-9
    out += hiss * (0.012 * env + 0.03 * denv)
    # body resonances
    for fc, g, q in BODY:
        b, a = peaking(fc, g, q)
        out = signal.lfilter(b, a, out)
    out = signal.sosfilt(signal.butter(2, 60, "highpass", fs=SR, output="sos"), out)
    out = signal.sosfilt(signal.butter(2, 6500, "lowpass", fs=SR, output="sos"), out)
    return int(round(t0 * SR)), out


# ----------------------------------------------------------------- reverb
def make_ir(rng, length=3.2):
    n = int(length * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    bands = [("lowpass", 400, 2.6), ("bandpass", (400, 3500), 2.2), ("highpass", 3500, 1.2)]
    pre = int(0.022 * SR)
    for ch in range(2):
        acc = np.zeros(n)
        for kind, fc, rt in bands:
            sos = signal.butter(3, fc, kind, fs=SR, output="sos")
            nz = signal.sosfilt(sos, rng.normal(0, 1, n))
            acc += nz * np.exp(-6.91 * t / rt)
        acc *= smoothstep(t / 0.035)
        tail = np.zeros(n)
        tail[pre:] = acc[:n - pre]
        # early reflections
        for _ in range(12):
            d = int(rng.uniform(0.006, 0.085) * SR)
            tail[d] += rng.uniform(0.25, 0.7) * (1 if rng.random() > 0.3 else -1) * np.exp(-d / SR / 0.06) * 8
        ir[:, ch] = tail
    ir /= np.sqrt(np.sum(ir ** 2) / 2)
    return ir


def pan(x, p):
    th = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], axis=1)


# ----------------------------------------------------------------- loudness
def lufs(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1, -1.99004745483398, 0.99007225036621]
    y = signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([np.sum(np.mean(y[i:i + blk] ** 2, axis=0)) for i in range(0, len(y) - blk, hop)])
    l = -0.691 + 10 * np.log10(ms + 1e-12)
    g = ms[l > -70]
    rel = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g2 = ms[(l > -70) & (l > rel)]
    return -0.691 + 10 * np.log10(np.mean(g2))


# ----------------------------------------------------------------- main
def main():
    out_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_OUT
    rng = np.random.default_rng(SEED)
    N = int(TOTAL * SR)
    pad = N + 4 * SR
    dry_p = np.zeros((pad, 2))
    dry_c = np.zeros((pad, 2))

    ev = piano_events(rng)
    jobs = [(m, v, d, SEED + i) for i, (_, m, v, d) in enumerate(ev)]
    cjobs = [(ph, SEED * 7 + i) for i, ph in enumerate(PHRASES)]
    with Pool(os.cpu_count()) as pool:
        cres = pool.map_async(cello_phrase, cjobs)
        pres = pool.map(piano_note, jobs, chunksize=4)
        cres = cres.get()

    for (s, m, v, d), x in zip(ev, pres):
        i0 = max(0, int(round(s * SR)))
        x = x[:pad - i0]
        p = 0.22 + np.clip((m - 55) / 40.0, -0.25, 0.25)  # slightly right, low notes nearer centre
        dry_p[i0:i0 + len(x)] += pan(x, p)
    for i0, x in cres:
        x = x[:pad - i0]
        dry_c[i0:i0 + len(x)] += pan(x, -0.28)

    # balance: cello sits a little above piano, both soft
    dry_p *= 0.5 / (np.sqrt(np.mean(dry_p[:N] ** 2)) + 1e-12) * 0.085
    dry_c *= 0.5 / (np.sqrt(np.mean(dry_c[:N] ** 2)) + 1e-12) * 0.062

    ir = make_ir(np.random.default_rng(SEED + 99))
    send = dry_p * 0.22 + dry_c * 0.32
    wet = np.stack([signal.fftconvolve(send[:, 0], ir[:, 0])[:pad],
                    signal.fftconvolve(send[:, 1], ir[:, 1])[:pad]], axis=1)
    mix = dry_p + dry_c + wet * 0.55

    # master EQ: low cut 60 Hz, soft high shelf above ~8 kHz
    mix = signal.sosfilt(signal.butter(2, 60, "highpass", fs=SR, output="sos"), mix, axis=0)
    A = 10 ** (-6 / 40)
    w = 2 * np.pi * 8000 / SR
    al = np.sin(w) / 2 * np.sqrt(2)
    cs = np.cos(w)
    b = [A * ((A + 1) + (A - 1) * cs + 2 * np.sqrt(A) * al), -2 * A * ((A - 1) + (A + 1) * cs),
         A * ((A + 1) + (A - 1) * cs - 2 * np.sqrt(A) * al)]
    a = [(A + 1) - (A - 1) * cs + 2 * np.sqrt(A) * al, 2 * ((A - 1) - (A + 1) * cs),
         (A + 1) - (A - 1) * cs - 2 * np.sqrt(A) * al]
    mix = signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], mix, axis=0)

    mix = mix[:N]
    t = np.arange(N) / SR
    mix *= smoothstep(t / 0.03)[:, None]
    fade = np.clip((TOTAL - t) / 2.0, 0, 1)
    mix *= (np.sin(fade * np.pi / 2) ** 2)[:, None]

    gain_db = TARGET_LUFS - lufs(mix)
    mix *= 10 ** (gain_db / 20)
    peak = 20 * np.log10(np.max(np.abs(mix)) + 1e-12)
    if peak > PEAK_CEIL_DB:
        mix *= 10 ** ((PEAK_CEIL_DB - peak) / 20)
    print(f"LUFS(internal)={lufs(mix):.2f}  peak={20*np.log10(np.max(np.abs(mix))):.2f} dBFS  "
          f"piano notes={len(ev)}")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    wavfile.write(out_path, SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16))
    print("wrote", out_path)


if __name__ == "__main__":
    main()
