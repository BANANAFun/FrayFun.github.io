# 10: music + SFX bed (no voice), ducked under the voice by word timings
import json, numpy as np, soundfile as sf
exec(open('/home/claude/r10/sfxlib.py').read())
WORDS = json.loads(open('/home/claude/r10/web/words.js').read()[12:-2])
sfx = np.zeros(N)
def P(x, at, g=1.0): place(sfx, x, at, g)
def rumble(dur, lvl=1.0, rate=60):
    n = int(dur * SR); t = T(n)
    x = lp(rng.standard_normal(n), 900) * .35 + bp(rng.standard_normal(n), 2000, 6000) * .12
    out = x.copy()
    clicks = np.zeros(n)
    for k in range(int(dur * rate)):
        i = int(rng.random() * (n - 2000)); L = 600 + int(rng.random() * 900); tt = T(L)
        clicks[i:i + L] += np.sin(2 * np.pi * (500 + rng.random() * 1500) * tt) * np.exp(-tt * (60 + rng.random() * 80)) * (.3 + rng.random() * .7)
    out += bp(clicks, 300, 5000) * .5
    e = np.minimum(1, t / .15) * np.minimum(1, (dur - t) / .2)
    return out * e * lvl
def bloop(f=None):
    f = f or 300 + rng.random() * 500; n = int(.14 * SR); t = T(n); fr = f * (1 + 1.6 * t / .14)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * t / .14) ** 2 * .5
def pour(dur):
    n = int(dur * SR); t = T(n); x = bp(rng.standard_normal(n), 400, 3000) * (1 + .4 * np.sin(2 * np.pi * 7 * t)) * .35
    return x * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .2)
def hiss(dur): n = int(dur * SR); t = T(n); return hp(rng.standard_normal(n), 3000) * .12 * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .4)
def kclick(): return tick() * 1.4 + thud(260, .05, .6)[:len(tick())]
def bigpop():
    n = int(.5 * SR); t = T(n); return thud(90, .5, 1.0)[:n] + bp(rng.standard_normal(n), 800, 6000) * np.exp(-t * 25) * .9 + bloop(900)[:n] if False else thud(90, .5, 1.0) + np.pad(bp(rng.standard_normal(int(.5*SR)), 800, 6000) * np.exp(-T(int(.5*SR)) * 25) * .9, (0, 0))
def meow():
    n = int(.6 * SR); t = T(n); f = 520 + 380 * np.sin(np.pi * t / .6) - 200 * t
    ph = np.cumsum(f) / SR; x = np.sin(2 * np.pi * ph) + .5 * np.sin(4 * np.pi * ph) + .3 * np.sin(6 * np.pi * ph)
    return bp(x, 400, 3000) * np.sin(np.pi * t / .6) ** .7 * .35
def buzzer(dur=.4):
    n = int(dur * SR); t = T(n); return lp(np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 116 * t)), 1800) * np.minimum(1, (dur - t) / .03) * .2
# S0/S1 roaring kettle
P(rumble(5.6, 1.0), 0.0, .55); P(rumble(1.2, 1.0, 30), 5.5, .3)
P(pop(700), .2, .3); P(pop(800), 2.7, .35); P(pop(900), 4.6, .3)
# S2 pour, 80 degrees
P(whoosh(.4), 6.5, .35); P(pour(2.1), 7.3, .6); P(pop(800), 7.9, .3); P(pop(700), 8.3, .3); P(pop(900), 9.72, .35); P(boing(140, .6), 9.9, .3)
# S3
P(boing(260, .4), 12.0, .3); P(chime(1760, .5), 13.1, .25)
# S4 indignant hops, zoom into the kettle
for k in range(4): P(thud(160, .12, .5), 13.7 + k * .45, .5)
P(sparkle_sfx(), 15.1, .3); P(pop(800), 15.25, .3); P(riser(1.5), 16.3, .35); P(whoosh(.6), 17.3, .5)
# S5 inside: heater hum, bubbles born
P(lp(rng.standard_normal(int(6.4 * SR)), 300) * .25 * np.minimum(1, T(int(6.4 * SR)) / 1.0), 17.8, .6)
P(pop(700), 18.35, .3); P(pop(800), 19.05, .3); P(pop(900), 22.05, .3)
for k in range(14): P(bloop(), 21.0 + k * .22 + rng.random() * .1, .25)
# S6 cold top, hero bubble -> ХЛОП
P(rumble(6.2, .5, 15), 24.2, .25); P(pop(700), 24.8, .25); P(pop(700), 25.1, .25)
P(riser(3.0), 25.8, .3); P(bigpop(), 28.88, .9); P(sparkle_sfx(), 28.95, .25)
# S7 thousands of pops = roar
P(rumble(3.4, 1.2, 160), 30.3, .65); P(pop(800), 30.5, .3); P(thud(70, .5, 1.0), 32.42, .6)
# S8 all hot: roar fades, gentle bloops
x = rumble(2.6, 1.0, 80); x *= np.linspace(1, 0, len(x)); P(x, 33.6, .5)
for k in range(26): P(bloop(250 + rng.random() * 250), 35.8 + k * .18 + rng.random() * .08, .3)
P(pop(800), 35.2, .3)
# S9 chart
P(whoosh(.4), 40.5, .35); P(scribble(.8), 40.9, .4); P(scribble(.8), 41.8, .35); P(pop(900), 42.3, .35)
# S10 recap
P(rumble(2.3, .6, 40), 43.45, .35); P(pop(800), 44.25, .3); P(buzzer(), 44.5, .5)
for k in range(10): P(bloop(), 45.8 + k * .22, .25)
P(pop(900), 45.95, .3)
# S11 click
P(hiss(3), 48.35, .5); P(kclick(), 49.6, 1.0); P(chime(2093, .7), 49.75, .3); P(sparkle_sfx(), 49.9, .3); P(pour(.9), 50.1, .3)
# S12/S13
P(meow(), 51.7, .5); P(sparkle_sfx(), 55.4, .35); P(pop(900), 55.45, .3)
# ---------------- music ----------------
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def rhodes(m, dur=1.2):
    n = int(dur * SR); t = T(n); f = midi(m)
    x = np.sin(2 * np.pi * f * t + 1.2 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 1.8)
    return x * (1 + .15 * np.sin(2 * np.pi * 5 * t)) * np.minimum(1, t / .005) * np.minimum(1, (dur - t) / .08)
def ubass(m, dur=.5): n = int(dur * SR); t = T(n); f = midi(m); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5) * np.minimum(1, t / .01)
def brush(): n = int(.12 * SR); t = T(n); return bp(rng.standard_normal(n), 3000, 9000) * np.exp(-t * 30) * .25
def kick(): return thud(55, .25, .9)
def marimba(m, dur=.35):
    n = int(dur * SR); t = T(n); f = midi(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 9) * np.minimum(1, t / .002)
def pizz(m, dur=.4):
    n = int(dur * SR); t = T(n); f = midi(m); x = np.zeros(n)
    for h, a in ((1, 1), (2, .45), (3, .2)): x += a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (9 + 5 * h))
    return x * np.minimum(1, t / .003)
music = np.zeros(N)
def M(x, at, g=1.0): place(music, x, at, g)
# cozy lo-fi in F, 84 bpm (swing)
B = 60 / 84
progL = [(41, [57, 60, 64, 67]), (38, [57, 60, 62, 65]), (43, [58, 62, 65, 69]), (36, [58, 60, 64, 67])]
melL = [72, None, 69, 67, None, 65, 67, None]
def lofi(t0, t1, g=1.0):
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 8) % 4; root, ch = progL[bar]
        sw = B / 2 * (1.18 if i % 2 == 0 else .82)
        if i % 8 == 0: [M(rhodes(m, min(4 * B, t1 - t) + .1), t, .22 * g) for m in ch]
        if i % 4 == 0: M(kick(), t, .45 * g)
        if i % 4 == 2: M(brush() * 2, t, .5 * g)
        M(brush(), t, .35 * g)
        if i % 2 == 0: M(ubass(root - 12 + (0, 7, 12, 7)[(i // 2) % 4], .45), t, .6 * g)
        m = melL[i % 8]
        if m and bar % 2 == 1: M(rhodes(m + 12, .5), t, .14 * g)
        t += sw; i += 1
lofi(0, 17.6)
# science: marimba + pizzicato in C, 112 bpm
Bs = 60 / 112
progS = [(36, [60, 64, 67, 72]), (33, [60, 64, 69, 72]), (41, [60, 65, 69, 72]), (43, [62, 67, 71, 74])]
def science(t0, t1, g=1.0, dense=False):
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 8) % 4; root, ch = progS[bar]
        M(marimba(ch[(i * (3 if dense else 1)) % 4] + (12 if i % 8 >= 4 else 0)), t, .32 * g)
        if i % 2 == 0: M(pizz(root, .4), t, .45 * g)
        if i % 4 == 0: M(kick(), t, .35 * g)
        if dense: M(brush(), t, .5 * g)
        t += Bs / 2; i += 1
science(17.75, 30.3)
science(30.3, 33.6, 1.1, True)
science(33.6, 40.6, .9)
lofi(40.7, 55.2, .95)
for m in (53, 57, 60, 64, 69): M(rhodes(m, 1.8), 55.2, .25)
M(marimba(77, .8), 55.4, .3)
duck = np.ones(N)
for w in WORDS:
    i0 = max(0, int((w['s'] - .08) * SR)); i1 = min(N, int((w['e'] + .12) * SR)); duck[i0:i1] = .4
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same')
fade = np.ones(N); fi = int(.2 * SR); fade[:fi] = np.linspace(0, 1, fi); fo = int(.6 * SR); fade[-fo:] = np.linspace(1, 0, fo)
sduck = .55 + .45 * duck
bed = music * .22 * duck * fade + sfx * .55 * sduck
bed = np.tanh(bed * 1.1) / 1.1
L = bed + np.roll(music * .22 * duck * fade, int(.012 * SR)) * .15; R = bed
st = np.stack([L, R], 1); st /= max(1e-6, np.abs(st).max()) / .7
sf.write('/home/claude/r10/bed.wav', st.astype(np.float32), SR, subtype='PCM_16')
print('bed ok', N / SR)
