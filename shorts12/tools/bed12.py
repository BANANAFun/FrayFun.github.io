# 12: своя музыка + SFX (без голоса), с ducking под голос по таймингам слов -> bed.wav
import json, re, os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
exec(open(os.path.join(HERE, 'sfxlib.py')).read())
s = open(os.path.join(ROOT, 'web/timeline.js'), encoding='utf-8').read()
LINES = json.loads(re.search(r'LINES=(.*?);\n', s).group(1)); WORDS = json.loads(re.search(r'WORDS0=(.*?);\n', s).group(1))
CH = json.loads(re.search(r'CH0=(.*?);\n', s).group(1)); END = float(re.search(r'END=([\d.]+)', s).group(1))
DUR = END; N = int(DUR * SR)
def at(i, off=0): return next(l['s'] for l in LINES if l['i'] == i) + off
def atEnd(i, off=0): return next(l['e'] for l in LINES if l['i'] == i) + off
def atW(i, sub, off=0, n=0):
    ws = [w for w in WORDS if w['line'] == i and sub.lower() in w['w'].lower()]; return (ws[n] if len(ws) > n else ws[0])['s'] + off
ch = lambda n: CH[n]['s']
sfx = np.zeros(N)
def P(x, t, g=1.0): place(sfx, x, t, g)
def cash():
    o = np.zeros(int(.6 * SR)); place(o, chime(2637, .4) * .6, 0); place(o, chime(3520, .5) * .6, .08); place(o, tick() * 1.5, 0); return o
def crowd(dur, lvl=1.0):
    n = int(dur * SR); t = T(n); x = bp(rng.standard_normal(n), 300, 3000) * (0.6 + .4 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * 1.7 * t))
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .6) * .5 * lvl
def crash():
    o = np.zeros(int(1.4 * SR)); n = int(1.2 * SR); t = T(n); f = 600 * np.exp(-t * 2.2) + 60
    place(o, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.2) * .5, 0); place(o, thud(50, 1.0, 1.0), .9); return o
def stamp(): return thud(80, .35, 1.0) + np.pad(hp(rng.standard_normal(int(.08 * SR)), 1500) * .5, (0, int(.27 * SR)))
def paper(dur=.5):
    n = int(dur * SR); t = T(n); return bp(rng.standard_normal(n), 2000, 8000) * (0.4 + .6 * np.abs(np.sin(2 * np.pi * 9 * t))) * np.sin(np.pi * t / dur) * .4
def buzzer(dur=.35):
    n = int(dur * SR); t = T(n); return lp(np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 116 * t)), 1800) * np.minimum(1, (dur - t) / .03) * .18
def laughs(dur=1.6):
    o = np.zeros(int(dur * SR))
    for k in range(18):
        n = int(.12 * SR); t = T(n); f = 260 + rng.random() * 260
        place(o, bp(np.sin(2 * np.pi * f * t) + .5 * rng.standard_normal(n) * .3, 200, 2500) * np.sin(np.pi * t / .12) * .25, rng.random() * (dur - .15))
    return o
def hum(dur, f=50): n = int(dur * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * 2 * f * t) + lp(rng.standard_normal(n), 400) * .4) * np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .5) * .3
def beeps(dur):
    o = np.zeros(int(dur * SR))
    for k in range(int(dur * 6)): place(o, chime(1500 + 800 * rng.random(), .12) * .15, rng.random() * (dur - .15))
    return o
def birds(dur):
    o = np.zeros(int(dur * SR))
    for k in range(int(dur / 2)): place(o, tweet(), rng.random() * max(.1, dur - 1.2), .6)
    return o
# --- хук: школа
P(birds(17), 0, .5); P(crowd(9, .5), 0.5, .35)
P(whoosh(.5), atW(1, 'новенький', -0.4), .5)
for k in range(5): P(thud(180, .1, .5), atW(1, 'новенький') + k * .42, .45)
P(pop(900), atW(1, 'так', 0.0), .5); P(pop(1000), atW(1, 'так', 0.3), .5); P(chime(1760, .5), atW(1, 'так', 0.35), .3)
P(boing(200, .5), atW(1, 'умный', 0.2), .35)
P(thud(120, .2, .8), at(2, -0.05), .6)
P(riser(2.0), at(3, 1.0), .3); P(whoosh(.6), ch(1) - 0.3, .5)
# --- 1. дата-центр
P(hum(ch(2) - ch(1), 50), ch(1), .5); P(beeps(ch(2) - ch(1)), ch(1), .5)
P(whoosh(.8), atW(5, 'ChatGPT', -0.4), .45)
for k in range(9): P(cash(), atW(5, 'обучение') + k * 0.32, .35)
P(whoosh(.6), ch(2) - 0.3, .5)
# --- 2. площадь + биржа
P(birds(at(8) - ch(2)), ch(2), .4); P(sparkle_sfx(), atW(7, 'R1', -0.1), .4)
P(crowd(4.5, 1.0), atW(7, 'обогнала'), .55); P(pop(700), atW(7, 'обогнала', .3), .4); P(chime(2093, .6), atW(7, 'Store'), .35)
P(whoosh(.5), at(8, -0.4), .5); P(crowd(5, .4), at(8), .25)
P(crash(), atW(8, 'подешевели', -0.2), .7); P(crowd(4, 1.2), atW(8, 'подешевели', 0.4), .5); P(thud(45, .8, 1.0), atW(8, 'рекорд'), .6)
P(whoosh(.6), ch(3) - 0.3, .5)
# --- 3. дистилляция
P(birds(at(15) - ch(3)), ch(3), .3)
P(thud(140, .15, .8), atW(10, 'заявила'), .4); P(scribble(.8), at(10, -0.2), .35)
for k in range(10): P(pop(500 + 60 * k), atW(11, 'задаёшь') + k * 0.18, .22)
for k in range(8): P(paper(.35), atW(11, 'записываешь') + k * 0.25, .4)
P(sparkle_sfx(), atW(11, 'учишь'), .35); P(boing(240, .4), at(12, 1.0), .3)
P(stamp(), at(13, 0.4), .7); P(buzzer(), at(13, 0.5), .45)
P(whoosh(.6), ch(4) - 0.3, .5)
# --- 4. улики
P(pop(800), atW(15, 'декабре'), .35); P(sparkle_sfx(), atW(15, 'называла', -0.6), .3); P(laughs(1.8), atW(15, 'называла', -0.2), .6)
P(whoosh(.8), atW(15, 'интернет', -0.4), .5); P(waves(5), atW(15, 'интернет', -0.3), .6); P(paper(1.2), atW(15, 'интернет'), .4)
P(whoosh(1.0), at(16, -0.2), .5); P(birds(at(18) - at(16)), at(16), .3)
for k in range(6): P(thud(160, .12, .4), atW(16, 'аккаунты') + k * 0.5, .35)
P(stamp(), atW(16, 'обвинение', -0.4), .8)
P(whoosh(.6), ch(5) - 0.3, .5)
# --- 5. вторая сторона
P(riser(1.4), atW(18, 'выложил', -0.6), .3); P(sparkle_sfx(), atW(18, 'доступ'), .45); P(crowd(3, .9), atW(18, 'доступ', 1.2), .45)
P(whoosh(.7), atW(18, 'статью', -0.5), .45); P(stamp(), atW(18, 'напечатали', -0.2), .7); P(chime(2093, .6), atW(18, 'напечатали'), .3)
w0, w1 = atW(19, 'проб', -0.5), atW(19, 'Стоило', -0.3)
for k in range(8):
    tk = w0 + (k + 0.5) * (w1 - w0) / 8
    P(buzzer(.25) if k % 4 == 1 else chime(1760 + 220 * (k % 3), .4), tk, .4 if k % 4 == 1 else .3)
P(whoosh(.7), w1, .5)
for nm in ('Стоило', 'плюс', 'базовую'): P(cash(), atW(19, nm, 0.05), .45)
P(whoosh(.6), ch(6) - 0.3, .5)
# --- 6. суд
P(crowd(6, .4), ch(6), .25); P(thud(120, .25, .8), atW(21, 'судят'), .5)
for k in range(3): P(thud(220, .15, 1.0) + 0, atW(21, 'спроса', -0.3) + k * 0.4, .6)
P(whoosh(.8), ch(7) - 0.3, .5)
# --- 7. финал
P(birds(DUR - ch(7)), ch(7), .3); P(chime(1568, .8), atW(23, 'комментах'), .3); P(sparkle_sfx(), atW(23, 'комментах', 0.4), .3)
# главы: «тиканье» титра
for n in range(1, len(CH)): P(pop(1100), ch(n) + 0.05, .3)

# ---------------- музыка ----------------
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def rhodes(m, dur=1.2):
    n = int(dur * SR); t = T(n); f = midi(m)
    x = np.sin(2 * np.pi * f * t + 1.2 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 1.8)
    return x * (1 + .15 * np.sin(2 * np.pi * 5 * t)) * np.minimum(1, t / .005) * np.minimum(1, (dur - t) / .08)
def ubass(m, dur=.5): n = int(dur * SR); t = T(n); f = midi(m); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5) * np.minimum(1, t / .01)
def brush(): n = int(.12 * SR); t = T(n); return bp(rng.standard_normal(n), 3000, 9000) * np.exp(-t * 30) * .25
def kick(): return thud(55, .25, .9)
def snare(): n = int(.18 * SR); t = T(n); return (bp(rng.standard_normal(n), 1200, 7000) * np.exp(-t * 22) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .5) * .6
def marimba(m, dur=.35):
    n = int(dur * SR); t = T(n); f = midi(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 9) * np.minimum(1, t / .002)
def pizz(m, dur=.4):
    n = int(dur * SR); t = T(n); f = midi(m); x = np.zeros(n)
    for h, a in ((1, 1), (2, .45), (3, .2)): x += a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (9 + 5 * h))
    return x * np.minimum(1, t / .003)
def synth(m, dur=.2, bright=1800):
    n = int(dur * SR); t = T(n); f = midi(m); x = (2 * ((f * t) % 1) - 1) + .5 * (2 * ((f * 1.005 * t) % 1) - 1)
    return lp(x, bright) * np.exp(-t * 7) * np.minimum(1, t / .004) * .5
def pad(ms, dur):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for m in ms: f = midi(m); x += np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t + .3)
    return lp(x, 1500) * np.minimum(1, t / .8) * np.minimum(1, (dur - t) / .8) * .15
music = np.zeros(N)
def M(x, t, g=1.0): place(music, x, t, g)
# A) игривый «школьный» фанк, ре мажор, 108 bpm: хук, дистилляция
def funk(t0, t1, g=1.0):
    B = 60 / 108; prog = [(38, [62, 66, 69]), (35, [62, 66, 71]), (43, [62, 67, 71]), (45, [61, 64, 69])]
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 8) % 4; root, chd = prog[bar]
        if i % 8 == 0: [M(rhodes(m, min(4 * B, t1 - t) + .1), t, .18 * g) for m in chd]
        if i % 4 == 0: M(kick(), t, .45 * g)
        if i % 8 == 4: M(snare(), t, .35 * g)
        M(brush(), t, .3 * g)
        if i % 2 == 0: M(pizz(root - 12 + (0, 12, 7, 12)[(i // 2) % 4], .35), t, .5 * g)
        if i % 8 in (3, 6) and bar % 2: M(marimba(chd[i % 3] + 12), t, .25 * g)
        t += B / 2; i += 1
# B) техно-арпеджио, ля минор, 120 bpm: дата-центр, биржа
def techno(t0, t1, g=1.0, tense=False):
    B = 60 / 120; prog = [(45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (43, [55, 59, 62, 67]), (40, [56, 59, 64, 68])]
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 16) % 4; root, chd = prog[bar]
        M(synth(chd[i % 4] + 12 * ((i // 4) % 2), .18), t, .22 * g)
        if i % 4 == 0: M(kick(), t, .5 * g)
        if i % 4 == 2: M(brush() * 2, t, .35 * g)
        if i % 2 == 0: M(ubass(root - 12, .22), t, .45 * g)
        if tense and i % 8 == 4: M(snare(), t, .3 * g)
        t += B / 4; i += 1
# C) детективное пиццикато, ре минор, 92 bpm: улики
def detective(t0, t1, g=1.0):
    B = 60 / 92; line = [50, None, 53, 57, 56, None, 53, 50, 49, None, 52, 55, 53, 52, 50, None]
    t = t0; i = 0
    while t < t1 - .05:
        m = line[i % 16]
        if m: M(pizz(m, .4), t, .55 * g)
        if i % 4 == 0: M(kick(), t, .3 * g)
        if i % 2 == 1: M(brush(), t, .25 * g)
        if i % 16 == 0: M(pad([62, 65, 69], min(8 * B, t1 - t) + .2), t, .8 * g)
        t += B / 2; i += 1
# D) светлая маримба, до мажор, 112 bpm: вторая сторона
def bright(t0, t1, g=1.0):
    B = 60 / 112; prog = [(36, [60, 64, 67, 72]), (33, [60, 64, 69, 72]), (41, [60, 65, 69, 72]), (43, [62, 67, 71, 74])]
    t = t0; i = 0
    while t < t1 - .05:
        bar = (i // 8) % 4; root, chd = prog[bar]
        M(marimba(chd[(i * 3) % 4] + (12 if i % 8 >= 4 else 0)), t, .3 * g)
        if i % 2 == 0: M(pizz(root, .4), t, .45 * g)
        if i % 4 == 0: M(kick(), t, .35 * g)
        M(brush(), t, .3 * g)
        t += B / 2; i += 1
funk(0, ch(1))
techno(ch(1), ch(2))
funk(ch(2), at(8), .9)
techno(at(8), ch(3), 1.1, True)
funk(ch(3), ch(4), .85)
detective(ch(4), ch(5))
bright(ch(5), ch(6))
detective(ch(6), ch(7), .8)
funk(ch(7), DUR - 2.0, .8)
for m in (50, 57, 62, 66, 69): M(rhodes(m, 2.0), DUR - 2.0, .22)
duck = np.ones(N)
for w in WORDS:
    i0 = max(0, int((w['s'] - .08) * SR)); i1 = min(N, int((w['e'] + .12) * SR)); duck[i0:i1] = .38
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same')
fade = np.ones(N); fi = int(.3 * SR); fade[:fi] = np.linspace(0, 1, fi); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
sduck = .55 + .45 * duck
bed = music * .22 * duck * fade + sfx * .5 * sduck * fade
bed = np.tanh(bed * 1.1) / 1.1
L = bed + np.roll(music * .22 * duck * fade, int(.012 * SR)) * .15; R = bed
st = np.stack([L, R], 1); st /= max(1e-6, np.abs(st).max()) / .7
sf.write(os.path.join(ROOT, 'bed.wav'), st.astype(np.float32), SR, subtype='PCM_16')
print('bed ok', N / SR)
