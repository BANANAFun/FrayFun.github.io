# music + SFX bed (no voice), 48 kHz stereo, ducked under the voice using the word timings
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, '/home/claude/reel07b/tools')
exec(open('/home/claude/reel07b/tools/sfxlib.py').read())
WORDS = json.load(open('/home/claude/reel07b/words.json'))
sfx = np.zeros(N)
def P(x, at, g=1.0): place(sfx, x, at, g)
shots = [0, 3.9, 8.2, 11.45, 14.85, 18.45, 21.35, 27.4, 32.9, 36.5, 41.0, 45.85, 50.1, 52.25]
for s_ in shots[1:]: P(whoosh(.4), s_ - .22, .4)
def zap():
    n = int(.4 * SR); t = T(n); f = 300 + 2500 * t; return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .15 * np.exp(-t * 6)
def knock():
    n = int(.12 * SR); t = T(n); return (np.sin(2 * np.pi * 240 * t) * .7 + bp(rng.standard_normal(n), 400, 2500) * .6) * np.exp(-t * 45)
def crack():
    n = int(.25 * SR); t = T(n); x = hp(rng.standard_normal(n), 1500) * np.exp(-t * 30) * 1.2; return x + thud(110, .25, .5)[:n]
def rumble(dur):
    n = int(dur * SR); t = T(n); x = lp(rng.standard_normal(n), 120, 2) * 6 + np.sin(2 * np.pi * 38 * t) * .4
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .6)
def crash(dur=1.6):
    n = int(dur * SR); t = T(n); x = lp(rng.standard_normal(n), 2500) * np.exp(-t * 2.5)
    for k in range(10): place(x, thud(60 + k * 9, .4, .8), k * .11)
    return x * .7
def pour(dur=1.8):
    n = int(dur * SR); t = T(n); return lp(rng.standard_normal(n), 900) * (.6 + .4 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .2) * .6
def clink(): return chime(2600, .3) * .6 + chime(3400, .3) * .3
def cash(): 
    out = np.zeros(int(.8 * SR)); place(out, chime(2093, .6), 0); place(out, chime(2637, .6), .08); place(out, tick() * 2, 0); return out
# S0
P(pour(1.8), 1.95, .5); P(pop(700), 2.2, .3)
for i in range(6): P(clang(1400 + i * 30, .2) * .15, .3 + i * .55, .3)
# S1
P(pop(600), .4 + 3.9, .3); P(pop(650), .6 + 3.9, .3); P(pop(800), 6.1, .35); P(whoosh(.3), 5.2, .2)
# S2 fast build
for i in range(12): P(tick(), 8.3 + i * .25, .35)
for i in range(4): P(thud(80, .2, .5), 8.5 + i * .6, .5)
P(pop(700), 10.8, .35)
# S3
P(sparkle_sfx(), 13.05, .4); P(pop(900), 13.15, .4)
for i in range(3): P(clap := hp(rng.standard_normal(int(.05 * SR)), 1000) * np.exp(-T(int(.05 * SR)) * 60), 12.0 + i * .25, .5)
# S4 slow tie
for i in range(10): P(clang(900, .25) * .2, 15.1 + i * .33, .35)
for i in range(5): P(scribble(.12), 15.3 + i * .6, .25)
P(pop(600), 16.5, .3); P(pop(700), 17.75, .3)
# S5
P(boing(140, .5), 18.95, .3); P(thud(50, .4, .6), 20.05, .5); P(pop(500), 20.05, .35)
# S6
P(pop(600), 21.95, .35); P(boing(260, .4), 23.25, .3); P(chime(1760, .8), 24.15, .3); P(pop(700), 25.15, .3); P(crack(), 26.35, .8); P(pop(800), 25.95, .35)
# S7
P(rumble(5.3), 27.5, .35); P(pop(600), 27.6, .3); P(pop(700), 30.3, .3); P(pop(700), 31.5, .3)
# S8 lunch -> shake
P(clink(), 33.3, .3); P(clink(), 34.2, .3); P(rumble(9.5), 35.5, .9); P(thud(40, .8, 1.2), 35.55, .9); P(crack(), 36.0, .6)
# S9 collapse
P(crack(), 36.8, .7); P(crack(), 37.3, .7); P(crash(2.0), 38.25, .9); P(pop(700), 39.05, .3)
# S10
P(creak_ := bp(rng.standard_normal(int(2.5 * SR)), 200, 900) * .3, 41.2, .35); P(zap(), 41.9, .4); P(sparkle_sfx(), 44.9, .4); P(chime(2093, .9), 44.9, .35)
# S11
P(pop(600), 46.25, .3); P(whoosh(.4, False), 47.85, .3); P(thud(70, .35, .9), 48.75, .8)
# S12
P(cash(), 50.6, .5); P(pop(800), 50.8, .35)
# S13
P(boing(220, .5), 53.25, .35); P(pop(900), 53.85, .35); P(tick(), 54.5, .3); P(tick(), 54.75, .3)

# ---- music: playful plucky underscore, 104 bpm, C major; sepia music-box in the 1867 part ----
BPM = 104; B = 60 / BPM
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def pz(m, dur=.4):
    n = int(dur * SR); t = T(n); f = midi(m)
    x = (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 9) * np.minimum(1, t / .004)
    return x
def mar(m, dur=.5):
    n = int(dur * SR); t = T(n); f = midi(m)
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 30)) * np.exp(-t * 7) * np.minimum(1, t / .002)
def mbox(m, dur=1.0):
    n = int(dur * SR); t = T(n); f = midi(m)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 8) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 20)) * np.exp(-t * 4) * .6
def pad(ms, dur):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for m in ms:
        f = midi(m); ph = np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5 * t))) / SR; x += (2 * (ph % 1) - 1)
    return lp(x, 1500) * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4) * .08
def shaker():
    n = int(.06 * SR); t = T(n); return hp(rng.standard_normal(n), 6000) * np.exp(-t * 60) * .25
music = np.zeros(N)
def M(x, at, g=1.0): place(music, x, at, g)
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
mel = [72, 74, 76, 79, 76, 74, 72, None, 69, 72, 74, 72, 69, 67, None, None, 65, 69, 72, 74, 72, 69, 65, None, 67, 71, 74, 72, 71, 67, 74, None]
def groove(t0, t1, g=1.0, melody=True, box=False):
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 8) % 4; root, ch = prog[bar]
        if i % 8 == 0: M(pz(root - 12, .6), t, .9 * g); M(pad(ch, min(8 * B / 2, t1 - t)), t, g)
        if i % 8 == 4: M(pz(root - 5, .5), t, .6 * g)
        if i % 2 == 1: M(pz(ch[(i // 2) % 3] - 12, .25), t, .35 * g)
        M(shaker(), t, (.6 if i % 2 else .3) * g)
        m = mel[i % 32]
        if melody and m: M((mbox(m + 12, 1.0) if box else mar(m, .5)), t, (.5 if box else .45) * g)
        t += B / 2; i += 1
groove(0.0, 32.9, 1.0)
# tension during the quake: low pulse, no melody
for k in range(int((41.0 - 32.9) / B)): M(pz(36, .5), 32.9 + k * B, .8); M(pad([48, 51, 55], .9), 32.9 + k * B, .5) if k % 2 == 0 else None
groove(41.0, 52.25, 1.0)
groove(52.25, 55.0, .8)
for m in (48, 60, 64, 67, 72): M(pz(m, 1.4), 55.0, .7)
M(mbox(84, 1.2), 55.0, .5); M(boing(330, .4), 55.0, .2)
# duck under voice
duck = np.ones(N)
for w in WORDS:
    i0 = max(0, int((w['s'] - .08) * SR)); i1 = min(N, int((w['e'] + .12) * SR)); duck[i0:i1] = .38
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same')
fade = np.ones(N); fi = int(.4 * SR); fade[:fi] = np.linspace(0, 1, fi); fo = int(.6 * SR); fade[-fo:] = np.linspace(1, 0, fo)
bed = music * .2 * duck * fade + sfx * .55
bed = np.tanh(bed * 1.1) / 1.1
L = bed + np.roll(music * .2 * duck * fade, int(.012 * SR)) * .15; R = bed
st = np.stack([L, R], 1); st /= max(1e-6, np.abs(st).max()) / .7
sf.write('/home/claude/reel07b/bed.wav', st.astype(np.float32), SR, subtype='PCM_16')
print('bed ok', N / SR)
