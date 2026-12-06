# -*- coding: utf-8 -*-
"""Шортс 5 «Зачем в джинсах крошечный карман»: сборка видео из картинок + голос + музыка + SFX.
Запуск:  python -X utf8 build.py            (полная версия 1080x1920)
         python -X utf8 build.py --draft    (540x960, быстро)
Ожидает рядом: voice/ded.mp3, voice/paren.mp3, voice/timings.json, img/sNN.png, Montserrat-900.ttf
"""
import json, os, sys, subprocess, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(HERE, *a)
DRAFT = "--draft" in sys.argv
W, H = (540, 960) if DRAFT else (1080, 1920)
FPS = 30
SR = 48000
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
TEMPO = {"ded": 1.17, "paren": 1.06}
GAP_SAME, GAP_SWITCH, LEAD = 0.08, 0.16, 0.12
os.makedirs(P("out"), exist_ok=True)

def find_font(names):
    for n in names:
        for d in [HERE, r"C:\Windows\Fonts", "/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation"]:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return p
    raise SystemExit("font not found: %s" % names)

SUB_FONT = find_font(["Montserrat-900.ttf"])
SERIF_FONT = find_font(["georgiab.ttf", "DejaVuSerif-Bold.ttf", "LiberationSerif-Bold.ttf"])

# ---------------------------------------------------------------- audio io
def load_audio(path, tempo=1.0):
    af = "aresample=%d" % SR + ("" if tempo == 1.0 else ",atempo=%.4f" % tempo)
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", path, "-af", af, "-ac", "1", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def save_wav(path, x):
    x = np.asarray(x, np.float32)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    p = subprocess.Popen([FFMPEG, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                          "-c:a", "pcm_s24le", path], stdin=subprocess.PIPE)
    p.stdin.write(x.astype(np.float32).tobytes()); p.stdin.close(); p.wait()

# ---------------------------------------------------------------- voice
T = json.load(open(P("voice", "timings.json"), encoding="utf-8"))
src = {sp: load_audio(P("voice", sp + ".mp3"), TEMPO[sp]) for sp in ("ded", "paren")}
pieces, words, lines_t = [], [], []
t = LEAD
prev = None
for li, L in enumerate(T["lines"]):
    sp = L["speaker"]; k = TEMPO[sp]
    if prev is not None:
        t += GAP_SAME if prev == sp else GAP_SWITCH
    a, b = L["clip_start"] / k, L["clip_end"] / k
    seg = src[sp][int(a * SR):int(b * SR)].copy()
    f = int(0.008 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    pieces.append((t, seg))
    for wi, (w, ws, we) in enumerate(L["words"]):
        words.append({"w": w, "s": t + ws / k - a, "e": t + we / k - a, "line": li, "wi": wi, "sp": sp})
    lines_t.append((t, t + len(seg) / SR, sp))
    t += len(seg) / SR
    prev = sp
DUR = t + 0.9
N = int(math.ceil(DUR * FPS))
voice = np.zeros(int(DUR * SR) + SR, np.float32)
for st, seg in pieces:
    i = int(st * SR); voice[i:i + len(seg)] += seg
voice = voice[:int(DUR * SR)]
print("duration %.2f s, %d frames, %d words" % (DUR, N, len(words)))

def wstart(line, wi):
    for w in words:
        if w["line"] == line and w["wi"] == wi:
            return w["s"]
    raise KeyError((line, wi))

# ---------------------------------------------------------------- shot plan
# (image, line, word index where the shot starts, motion, overlay text, sfx)
PLAN = [
    ("s01", 0, 0, "in",  None,   None),
    ("s02", 1, 0, "out", None,   None),
    ("s03", 2, 0, "in",  None,   "boing"),
    ("s04", 3, 0, "out", None,   "magic"),
    ("s05", 4, 0, "panr", "1871", "pop"),
    ("s06", 4, 5, "in",  None,   None),
    ("s07", 5, 0, "panl", "РИГА", "pop"),
    ("s08", 6, 0, "in",  None,   None),
    ("s09", 6, 8, "in",  None,   "clink"),
    ("s10", 7, 0, "out", None,   "quill"),
    ("s11", 7, 4, "panr", "САН-ФРАНЦИСКО", "pop"),
    ("s12", 8, 0, "in",  "1873", "stamp"),
    ("s13", 8, 9, "out", None,   "sparkle"),
    ("s14", 9, 0, "in",  None,   None),
    ("s15", 10, 0, "panl", None, None),
    ("s16", 10, 2, "panr", None, "whistle"),
    ("s17", 10, 6, "in",  None,  "tick"),
    ("s18", 11, 0, "out", "1940-е", "pop"),
    ("s19", 12, 0, "in",  None,  None),
    ("s20", 13, 0, "out", None,  "ding"),
    ("s21", 14, 0, "in",  None,  None),
    ("s22", 14, 10, "in", None,  "pop"),
]
shots = []
for i, (img, li, wi, mv, ov, sfx) in enumerate(PLAN):
    s = 0.0 if i == 0 else wstart(li, wi) - 0.06
    shots.append({"img": img, "s": s, "mv": mv, "ov": ov, "sfx": sfx})
for i, sh in enumerate(shots):
    sh["e"] = shots[i + 1]["s"] if i + 1 < len(shots) else DUR
    print("%s %5.2f-%5.2f %s" % (sh["img"], sh["s"], sh["e"], sh["ov"] or ""))

# ---------------------------------------------------------------- images
OVER = 1.18  # base oversize for camera moves
def load_img(name):
    p = P("img", name + ".png")
    if not os.path.exists(p):
        im = Image.new("RGB", (768, 1344), (90, 70, 50))
        d = ImageDraw.Draw(im); d.text((40, 600), name, fill=(255, 230, 180), font=ImageFont.truetype(SERIF_FONT, 120))
    else:
        im = Image.open(p).convert("RGB")
    # cover-fit to W*OVER x H*OVER
    tw, th = int(W * OVER), int(H * OVER)
    sc = max(tw / im.width, th / im.height)
    im = im.resize((max(tw, round(im.width * sc)), max(th, round(im.height * sc))), Image.LANCZOS)
    l, t_ = (im.width - tw) // 2, (im.height - th) // 2
    return im.crop((l, t_, l + tw, t_ + th))
IM = {sh["img"]: load_img(sh["img"]) for sh in shots}

def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)

def cam(sh, tt):
    """returns zoom (>=1 relative to output), cx, cy (0..1 of oversized image)"""
    d = max(sh["e"] - sh["s"], 0.5)
    u = (tt - sh["s"]) / d
    k = ease(u) * 0.6 + u * 0.4
    mv = sh["mv"]
    if mv == "in":   z, cx, cy = 1.0 + 0.16 * k, 0.5, 0.5 - 0.03 * k
    elif mv == "out": z, cx, cy = 1.16 - 0.16 * k, 0.5, 0.47 + 0.03 * k
    elif mv == "panr": z, cx, cy = 1.06, 0.43 + 0.14 * k, 0.5
    else:              z, cx, cy = 1.06, 0.57 - 0.14 * k, 0.5
    # punch-in at shot start (quick settle), like the reference cuts
    pin = max(0.0, 1 - (tt - sh["s"]) / 0.25)
    z += 0.05 * pin * pin
    return z, cx, cy

def render_shot(sh, tt):
    im = IM[sh["img"]]
    z, cx, cy = cam(sh, tt)
    # visible window in oversized image: W/OVER/z ... (oversized is W*OVER wide)
    vw, vh = im.width / (OVER * z) * 1.0, im.height / (OVER * z)
    x0 = min(max(cx * im.width - vw / 2, 0), im.width - vw)
    y0 = min(max(cy * im.height - vh / 2, 0), im.height - vh)
    s = vw / W
    return im.transform((W, H), Image.AFFINE, (s, 0, x0, 0, s, y0), resample=Image.BICUBIC)

# vignette + warm grade
yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
VIG = (1 - 0.22 * np.clip(r - 0.55, 0, 1) ** 1.5)[..., None].astype(np.float32)
GRADE = np.array([1.03, 1.0, 0.95], np.float32)

# ---------------------------------------------------------------- overlays
def text_img(txt, font_path, size, fill, stroke, stroke_fill, shadow=True):
    f = ImageFont.truetype(font_path, size)
    bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), txt, font=f, stroke_width=stroke)
    w, h = bb[2] - bb[0] + 40, bb[3] - bb[1] + 40
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.text((20 - bb[0], 20 - bb[1]), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    if shadow:
        sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((20 - bb[0], 20 - bb[1]), txt, font=f, fill=(0, 0, 0, 170), stroke_width=stroke)
        sh = sh.filter(ImageFilter.GaussianBlur(size * 0.08))
        base = Image.new("RGBA", (w + 12, h + 12), (0, 0, 0, 0))
        base.alpha_composite(sh, (int(size * 0.05), int(size * 0.07)))
        base.alpha_composite(im, (0, 0))
        im = base
    return im

S = W / 1080
def pop_scale(age, dur=0.16):
    if age < 0: return 0
    if age < dur * 0.6: return 0.78 + (1.08 - 0.78) * (age / (dur * 0.6))
    if age < dur: return 1.08 - 0.08 * ((age - dur * 0.6) / (dur * 0.4))
    return 1.0

# subtitles: groups of 2-3 words
FUNC = {"не", "в", "на", "у", "и", "а", "для", "из", "с", "под", "что", "ты", "я", "он", "они", "это", "так", "ну", "то"}
def group_words(ws):
    groups, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w)
        txt = " ".join(x["w"] for x in cur)
        end_line = i + 1 == len(ws) or ws[i + 1]["line"] != w["line"]
        punct = w["w"][-1] in ".,!?:—"
        nxt_len = len(txt) + (len(ws[i + 1]["w"]) + 1 if i + 1 < len(ws) else 0)
        bare = w["w"].lower().strip(".,!?:;—")
        func = bare in FUNC and not end_line and len(cur) < 4
        strong = w["w"][-1] in ".!?:"
        comma = w["w"][-1] == "," and len(cur) >= 2
        if end_line or (not func and (len(cur) >= 3 or strong or comma or nxt_len > 17)):
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    out = []
    for gi, g in enumerate(groups):
        txt = " ".join(x["w"] for x in g).upper().replace("—", "").strip()
        txt = txt.rstrip(",:;").replace(" ,", ",")
        if txt.endswith(".") and not txt.endswith(".."): txt = txt[:-1]
        s = g[0]["s"] - 0.03
        e = groups[gi + 1][0]["s"] - 0.03 if gi + 1 < len(groups) else g[-1]["e"] + 0.5
        e = min(e, g[-1]["e"] + 0.6)
        out.append({"t": txt, "s": s, "e": e})
    return out
def merge_numbers(ws):
    out, i = [], 0
    while i < len(ws):
        seq = " ".join(x["w"].lower().strip(".,!?") for x in ws[i:i + 4])
        rep = {"тысяча восемьсот семьдесят первый": "1871-Й", "тысяча восемьсот семьдесят третьем": "1873-М"}.get(seq)
        if rep:
            last = ws[i + 3]["w"]; tail = last[-1] if last[-1] in ".,!?" else ""
            m = dict(ws[i]); m["w"] = rep + tail; m["e"] = ws[i + 3]["e"]; out.append(m); i += 4
        else:
            out.append(ws[i]); i += 1
    return out
SUBS = group_words(merge_numbers(words))
for sb in SUBS:
    fs = 92
    while True:
        sb["im"] = text_img(sb["t"], SUB_FONT, int(fs * S), (255, 255, 255, 255), int(12 * S * fs / 92), (0, 0, 0, 255))
        if sb["im"].width <= W * 0.92 or fs <= 56: break
        fs -= 4
json.dump([{k: v for k, v in sb.items() if k != "im"} for sb in SUBS], open(P("out", "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)

OVL = {}
for sh in shots:
    if sh["ov"]:
        OVL[sh["img"]] = text_img(sh["ov"], SERIF_FONT, int((150 if len(sh["ov"]) < 7 else 100) * S),
                                  (255, 236, 190, 255), int(9 * S), (60, 30, 10, 255))

def paste_center(frame, im, cx, cy, scale):
    if scale <= 0.01: return
    if abs(scale - 1) > 0.01:
        im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BICUBIC)
    frame.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))

# ---------------------------------------------------------------- video
XF = 0.17  # crossfade seconds
def frame_at(i):
    tt = i / FPS
    k = 0
    while k + 1 < len(shots) and shots[k + 1]["s"] <= tt: k += 1
    sh = shots[k]
    fr = render_shot(sh, tt)
    if k > 0 and tt - sh["s"] < XF:
        prev = render_shot(shots[k - 1], tt)
        a = (tt - sh["s"]) / XF
        fr = Image.blend(prev, fr, ease(a))
    arr = np.asarray(fr, np.float32) * VIG * GRADE
    fr = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")
    if sh["img"] in OVL:
        age = tt - sh["s"] - 0.1
        paste_center(fr, OVL[sh["img"]], W / 2, H * 0.17, pop_scale(age, 0.22))
    for sb in SUBS:
        if sb["s"] <= tt < sb["e"]:
            paste_center(fr, sb["im"], W / 2, H * 0.66, pop_scale(tt - sb["s"]))
            break
    if i < 6:  # fade from black very quickly
        fr = Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 255)), fr, i / 6)
    return fr.convert("RGB")

def render_video(path):
    enc = [FFMPEG, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H), "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-preset", "medium",
           "-crf", "24" if DRAFT else "18", "-maxrate", "14M", "-bufsize", "28M", path]
    p = subprocess.Popen(enc, stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(frame_at(i).tobytes())
        if i % 150 == 0: print("frame %d/%d" % (i, N), flush=True)
    p.stdin.close(); p.wait()

# ---------------------------------------------------------------- music (own synth)
rng = np.random.default_rng(7)
def tt_(d): return np.arange(int(d * SR)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def pluck(f, d=1.2, bright=1.0):
    t = tt_(d); y = np.zeros_like(t)
    for h in range(1, 9):
        y += np.sin(2 * np.pi * f * h * t + rng.random()) * (1 / h ** 1.3) * np.exp(-t * (2.2 + h * 1.4 / bright))
    a = int(0.004 * SR); y[:a] *= np.linspace(0, 1, a)
    return y * 0.5
def keys(f, d=1.6):
    t = tt_(d); y = np.zeros_like(t)
    for h, amp in [(1, 1), (2, .45), (3, .22), (4, .12), (6, .05)]:
        y += amp * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.6 + h * 0.9))
    a = int(0.003 * SR); y[:a] *= np.linspace(0, 1, a)
    return y * 0.5
def pad(freqs, d):
    t = tt_(d); y = np.zeros_like(t)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):
            ph = 2 * np.pi * f * (1 + det / 100) * t
            y += (np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph))
    env = np.minimum(1, np.minimum(t / 0.4, (d - t) / 0.4).clip(0))
    return y * env / (len(freqs) * 3)
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g

def make_music(dur):
    bpm = 104; beat = 60 / bpm; bar = beat * 4
    m = np.zeros(int((dur + 2) * SR), np.float32)
    # I - vi - IV - V  in D major, then ii - V - I - I
    prog = [(62, [62, 66, 69]), (59, [59, 62, 66]), (55, [55, 59, 62]), (57, [57, 61, 64]),
            (64, [64, 67, 71]), (57, [57, 61, 64]), (62, [62, 66, 69]), (62, [62, 66, 69])]
    melody = [74, 76, 78, 76, 74, 71, 73, 74, 71, 69, 71, 74, 73, 69, 76, 74]
    nbars = int(dur / bar) + 2
    for b in range(nbars):
        root, ch = prog[b % len(prog)]
        t0 = b * bar
        add(m, pad([midi(n) for n in ch], bar + 0.3), t0, 0.10)
        for q in range(4):  # bass on beats with walking feel
            bn = root - 24 + [0, 7, 12, 7][q]
            add(m, keys(midi(bn), 0.6), t0 + q * beat, 0.45)
        arp = [ch[0], ch[1], ch[2], ch[1] + 12 - 12, ch[2], ch[1], ch[0] + 12, ch[2]]
        for e in range(8):  # plucked 8ths (banjo/guitar feel), light swing
            sw = 0.035 if e % 2 else 0
            add(m, pluck(midi(arp[e]), 0.9, 1.2), t0 + e * beat / 2 + sw, 0.22 if e % 2 else 0.3)
        if b >= 2 and b % 2 == 0:  # simple keys melody every other bar
            for j in range(4):
                n = melody[(b * 2 + j) % len(melody)]
                add(m, keys(midi(n), 1.2), t0 + j * beat, 0.18)
        for s16 in range(16):  # soft shaker
            n = rng.standard_normal(int(0.05 * SR)) * np.exp(-np.arange(int(0.05 * SR)) / (0.012 * SR))
            add(m, n, t0 + s16 * beat / 4, 0.025 if s16 % 4 else 0.04)
    m = m[:int(dur * SR)]
    out = m.copy()
    f = int(0.4 * SR); out[:f] *= np.linspace(0, 1, f); f2 = int(1.2 * SR); out[-f2:] *= np.linspace(1, 0, f2)
    return out / (np.abs(out).max() + 1e-9)

# ---------------------------------------------------------------- sfx (synth)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def bandsweep(d, f0, f1, q=6.0):
    x = noise(d); t = tt_(d)
    # crude sweep: modulate noise by sine carrier
    f = f0 + (f1 - f0) * (t / d)
    car = np.sin(2 * np.pi * np.cumsum(f) / SR)
    y = x * car
    y = np.convolve(y, np.ones(8) / 8, "same")
    env = np.sin(np.pi * t / d) ** 2
    return y * env
def sfx_whoosh(): return bandsweep(0.32, 300, 2500) * 0.35
def sfx_pop():
    t = tt_(0.12); return np.sin(2 * np.pi * (900 - 2500 * t) * t) * np.exp(-t * 40) * 0.6
def sfx_clink():
    t = tt_(0.6); y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dd) for f, dd in [(2300, 9), (3710, 12), (5230, 16), (870, 7)])
    return y * 0.25 + noise(0.6) * np.exp(-tt_(0.6) * 60) * 0.3
def sfx_stamp():
    t = tt_(0.4); return (np.sin(2 * np.pi * 70 * t) * np.exp(-t * 12) + noise(0.4) * np.exp(-t * 35) * 0.4) * 0.9
def sfx_sparkle():
    out = np.zeros(int(1.0 * SR), np.float32)
    for j, n in enumerate([88, 93, 95, 100, 105]):
        t = tt_(0.5); add(out, np.sin(2 * np.pi * midi(n) * t) * np.exp(-t * 9) * 0.25, j * 0.06)
    return out
def sfx_quill():
    out = np.zeros(int(0.9 * SR), np.float32)
    for j in range(6):
        d = 0.08 + rng.random() * 0.06; x = np.diff(noise(d), prepend=0) * np.sin(np.pi * tt_(d) / d)
        add(out, x * 0.12, j * 0.14)
    return out
def sfx_tick():
    out = np.zeros(int(2.0 * SR), np.float32)
    for j in range(5):
        t = tt_(0.03); add(out, np.sin(2 * np.pi * (3000 if j % 2 else 2400) * t) * np.exp(-t * 300) * 0.5, j * 0.4)
    return out
def sfx_whistle():
    t = tt_(1.1); env = np.minimum(1, t / 0.08) * np.exp(-np.maximum(0, t - 0.7) * 6)
    y = sum(np.sin(2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 6 * t) * f) for f in (523, 659, 784)) / 3
    return (y + noise(1.1) * 0.08) * env * 0.35
def sfx_ding():
    t = tt_(1.2); return (np.sin(2 * np.pi * 1318 * t) + 0.4 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 4) * 0.25
def sfx_boing():
    t = tt_(0.45); return np.sin(2 * np.pi * (180 + 60 * np.sin(2 * np.pi * 9 * t)) * t) * np.exp(-t * 7) * 0.4
def sfx_magic():
    out = np.zeros(int(1.2 * SR), np.float32)
    for j in range(10):
        t = tt_(0.4); add(out, np.sin(2 * np.pi * midi(84 + (j * 5) % 19) * t) * np.exp(-t * 10) * 0.15, j * 0.05)
    return out + np.concatenate([bandsweep(0.9, 500, 4000) * 0.15, np.zeros(len(out) - int(0.9 * SR))])
SFX = {"pop": sfx_pop, "clink": sfx_clink, "stamp": sfx_stamp, "sparkle": sfx_sparkle, "quill": sfx_quill,
       "tick": sfx_tick, "whistle": sfx_whistle, "ding": sfx_ding, "boing": sfx_boing, "magic": sfx_magic}

def make_audio():
    n = len(voice)
    mus = make_music(DUR)[:n]
    mus = np.pad(mus, (0, n - len(mus)))
    # ducking envelope from voice (dense: music always present, dips under speech)
    env = np.abs(voice); k = int(0.05 * SR)
    env = np.convolve(env, np.ones(k) / k, "same")
    act = np.clip(env / (env.max() * 0.08 + 1e-9), 0, 1)
    k2 = int(0.25 * SR); act = np.convolve(act, np.ones(k2) / k2, "same")
    duck = 1.0 - 0.45 * act
    sfx = np.zeros(n, np.float32)
    for i, sh in enumerate(shots):
        if i > 0: add(sfx, sfx_whoosh(), sh["s"] - 0.12, 0.6)
        if sh["sfx"]: add(sfx, SFX[sh["sfx"]](), sh["s"] + 0.05, 0.8)
    v = voice / (np.abs(voice).max() + 1e-9) * 0.9
    mix = v + mus * duck * 0.30 + sfx * 0.45
    save_wav(P("out", "mix_raw.wav"), mix)
    # loudness: -14 LUFS, true peak -1.5 dBTP (two-pass loudnorm + limiter)
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", P("out", "mix_raw.wav"), "-af",
                        "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rfind("{"):r.stderr.rfind("}") + 1])
    af = ("loudnorm=I=-14:TP=-1.5:LRA=7:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true,"
          "alimiter=limit=0.84:level=false,aresample=48000" % (js["input_i"], js["input_tp"], js["input_lra"], js["input_thresh"], js["target_offset"]))
    subprocess.run([FFMPEG, "-v", "error", "-y", "-i", P("out", "mix_raw.wav"), "-af", af, "-ar", "48000", P("out", "mix.wav")], check=True)

if __name__ == "__main__":
    make_audio()
    if "--audio-only" in sys.argv: sys.exit()
    vid = P("out", "video_draft.mp4" if DRAFT else "video_noaudio.mp4")
    render_video(vid)
    final = P("out", "05_dzhinsy_draft.mp4" if DRAFT else "05_dzhinsy.mp4")
    subprocess.run([FFMPEG, "-v", "error", "-y", "-i", vid, "-i", P("out", "mix.wav"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest",
                    "-movflags", "+faststart", final], check=True)
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", final, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    print([l for l in r.stderr.splitlines() if "I:" in l or "Peak:" in l][-2:])
    print("done:", final)
