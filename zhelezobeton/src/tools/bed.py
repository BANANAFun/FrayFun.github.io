# music + SFX bed (no voice), 48 kHz stereo, ducked under the voice using the word timings
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, '/home/claude/reel07/tools')
exec(open('/home/claude/reel07/tools/sfxlib.py').read())
WORDS = json.load(open('/home/claude/reel07/audio/words.json'))
sfx = np.zeros(N)
def P(x, at, g=1.0): place(sfx, x, at, g)
shots = [0, 4.62, 7.45, 13.62, 17.62, 20.38, 24.1, 28.42, 34.1, 39.38, 42.2, 45.6, 49.95, 53.35, 56.65]
for s in shots[1:]: P(whoosh(.4), s - .22, .4)
def knock():
    n = int(.12 * SR); t = T(n); return (np.sin(2 * np.pi * 240 * t) * .7 + bp(rng.standard_normal(n), 400, 2500) * .6) * np.exp(-t * 45)
def whistle_down(dur=.5):
    n = int(dur * SR); t = T(n); f = 1800 * (1 - .55 * t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * .35 * np.minimum(1, t / .03)
def crack():
    n = int(.25 * SR); t = T(n); x = hp(rng.standard_normal(n), 1500) * np.exp(-t * 30) * 1.2; x[:int(.01 * SR)] *= 2; return x + thud(110, .25, .5)[:n]
def creak(dur=1.6):
    n = int(dur * SR); t = T(n); f = 90 + 25 * np.sin(2 * np.pi * .7 * t)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; return bp(saw, 300, 1800) * (.5 + .5 * np.sin(2 * np.pi * 3 * t) ** 2) * .5 * np.minimum(1, t / .2)
def scrape(dur=1.2):
    n = int(dur * SR); t = T(n); return bp(rng.standard_normal(n), 2500, 7000) * (.6 + .4 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / dur) * .5
def rain(dur):
    n = int(dur * SR); x = hp(rng.standard_normal(n), 3000) * .25; return x * np.minimum(1, T(n) / .3) * np.minimum(1, (dur - T(n)) / .3)
def zap():
    n = int(.4 * SR); t = T(n); f = 300 + 2500 * t; return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .15 * np.exp(-t * 6)
# S0
P(knock(), 3.6, .9); P(knock(), 3.85, .9); P(pop(700), 4.17, .3)
# S1
P(sparkle_sfx(), 6.55, .35); P(pop(500), 6.2, .3)
# S2
P(pop(600), 7.65, .4); P(boing(260, .4), 9.15, .35); P(pop(800), 10.05, .35); P(whistle_down(.45), 11.75, .6)
P(thud(48, .6, 1.2), 12.2, .9); P(clang(260, .7) * .5, 12.2, .5); P(pop(650), 12.45, .4); P(boing(180, .6), 12.3, .3)
# S3
P(pop(600), 13.85, .35); P(creak(2.4), 13.9, .45); P(crack(), 16.12, .9); P(thud(70, .3), 16.45, .6); P(thud(65, .3), 16.55, .6); P(pop(700), 16.32, .35)
# S4
P(boing(330, .35), 17.75, .3); P(pop(900), 17.95, .35)
# S5
P(whoosh(.45), 21.85, .35); P(thud(60, .3, .8), 22.33, .7); P(creak(.8), 23.0, .5); P(boing(150, .7), 23.15, .5)
# S6
P(pop(500), 24.2, .4); P(pop(700), 25.7, .4)
for i in range(4): P(crack() * .5, 27.5 + i * .12, .5)
# S7
P(scrape(1.3), 28.72, .5); P(clang(700, .8), 30.02, .45); P(whoosh(.4), 30.45, .3); P(thud(60, .3, .7), 30.87, .6); P(chime(1568, .8), 31.0, .25)
P(pop(600), 32.0, .35); P(pop(750), 32.12, .35); P(sparkle_sfx(), 32.95, .4); P(chime(2093, .9), 33.0, .35)
# S8
P(pop(600), 34.3, .3); P(pop(700), 34.45, .3); P(riser(2.4), 34.7, .3); P(chime(1760, .9), 37.0, .35); P(pop(800), 36.5, .3); P(sparkle_sfx(), 38.3, .35)
# S9
P(rain(2.8), 39.4, .5); P(pop(600), 39.6, .3); P(pop(700), 39.8, .3); P(chime(1318, 1.0), 40.3, .3); P(pop(500), 41.2, .3)
# S10
P(pop(900), 43.4, .4); P(scribble(), 43.7, .4)
# S11
P(tweet(), 46.3, .25); P(tweet(), 48.9, .2); P(pop(700), 45.72, .4); P(pop(600), 47.0, .35); P(thud(55, .5, 1.0), 48.35, .7); P(sparkle_sfx(), 48.4, .3)
# S12
P(whoosh(.35, False), 49.95, .35); P(thud(70, .35, .9), 50.4, .8); P(zap(), 51.85, .5); P(pop(700), 52.05, .35)
# S13
for i in range(8): P(pop(400 + i * 60), 53.45 + i * .12, .28)
P(riser(1.6), 54.0, .2)
# S14
P(whoosh(.3), 57.95, .3); P(clang(400, .9), 58.1, .5); P(thud(55, .4, .9), 58.1, .7); P(boing(200, .5), 58.3, .3); P(pop(800), 58.3, .3)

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
groove(0.0, 45.6, 1.0)
groove(45.6, 53.35, .9, box=True)
groove(53.35, 58.7, 1.15)
# final chord
for m in (48, 60, 64, 67, 72): M(pz(m, 1.4), 58.7, .7)
M(pad([60, 64, 67, 72], 1.0), 58.7, 1.4); M(mbox(84, 1.2), 58.7, .5)
# small stings
M(pz(36, .8), 12.2, 1.0); M(pz(43, .6), 16.12, .8)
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
sf.write('/home/claude/reel07/audio/bed.wav', st.astype(np.float32), SR, subtype='PCM_16')
print('bed ok', N / SR)
