#!/usr/bin/env python3
"""Монтаж шортса «Капсула времени» из фото + озвучки.

Использование:
  python3 capsule/build.py            # финал (нужен capsule/zvuk/golos.mp3)
  python3 capsule/build.py --draft    # черновик без голоса, 540x960

Берёт план из plan.json, длительности сцен растягивает под длину голоса,
субтитры берёт из subs.json (если есть): [{"t0":..,"t1":..,"text":".."}].
"""
import json, math, os, subprocess, sys, wave
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
DRAFT = "--draft" in sys.argv
PLAN = json.load(open(os.path.join(ROOT, "plan.json")))
FPS = PLAN["fps"]
W, H = PLAN["size"]
if DRAFT:
    W, H = W // 2, H // 2
XF = PLAN["xfade"]
VOICE = next((p for p in (os.path.join(ROOT, "zvuk", "golos_final.wav"),
                          os.path.join(ROOT, "zvuk", "golos.mp3"),
              os.path.join(ROOT, "..", "zvuk", "golos.mp3")) if os.path.exists(p)),
             os.path.join(ROOT, "zvuk", "golos.mp3"))
OUT_DIR = os.path.join(ROOT, "out")
TMP = os.path.join(OUT_DIR, "tmp")
FONT = os.path.join(ROOT, "..", "short-gearbox", "edit", "public", "Montserrat-900.ttf")
SR = 48000
os.makedirs(TMP, exist_ok=True)


def probe_dur(path):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).strip())


HAS_VOICE = os.path.exists(VOICE) and not DRAFT
VOICE_START = 0.25
TOTAL = (probe_dur(VOICE) + VOICE_START + 0.9) if HAS_VOICE else 46.0

# ---------- таймлайн ----------
scenes = PLAN["scenes"]
n = len(scenes)
wsum = sum(s["w"] for s in scenes)
k = (TOTAL + (n - 1) * XF) / wsum
t = 0.0
if HAS_VOICE and all("at" in s for s in scenes):
    # склейки по таймингам слов озвучки
    for i_, s in enumerate(scenes):
        s["t0"] = 0.0 if i_ == 0 else s["at"] + VOICE_START - XF / 2
    for i_, s in enumerate(scenes):
        s["t1"] = scenes[i_ + 1]["t0"] + XF if i_ + 1 < n else TOTAL + 0.1
        s["dur"] = s["t1"] - s["t0"]
else:
    for s in scenes:
        s["dur"] = s["w"] * k
        s["t0"] = t
        s["t1"] = t + s["dur"]
        t = s["t1"] - XF
NFRAMES = int(round(TOTAL * FPS))

SUBS = []
sp = os.path.join(ROOT, "subs.json")
if os.path.exists(sp) and not DRAFT:
    SUBS = json.load(open(sp))


def ease(p):
    return p * p * (3 - 2 * p)


# ---------- кадр ----------
_cache = {}


def src(name):
    if name not in _cache:
        _cache[name] = Image.open(os.path.join(ROOT, "photos", name)).convert("RGB")
    return _cache[name]


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 * 0.8 + ((yy - H / 2) / (H / 2)) ** 2)
VIGN = np.clip(1.0 - 0.42 * np.clip(_r - 0.45, 0, None) ** 1.6, 0, 1)[..., None]
RNG = np.random.default_rng(7)
GRAIN = [RNG.normal(0, 7.5, (H, W, 1)).astype(np.float32) for _ in range(6)]
del xx, yy, _r


def scene_frame(s, tt):
    img = src(s["img"])
    iw, ih = img.size
    p = ease(min(max((tt - s["t0"]) / s["dur"], 0), 1))
    a, b = s["from"], s["to"]
    cx, cy, z = (a[i] + (b[i] - a[i]) * p for i in range(3))
    sc = max(W / iw, H / ih) * z
    rw, rh = W / sc, H / sc
    x0 = min(max(cx * iw - rw / 2, 0), iw - rw)
    y0 = min(max(cy * ih - rh / 2, 0), ih - rh)
    out = img.transform((W, H), Image.Transform.EXTENT, (x0, y0, x0 + rw, y0 + rh),
                        Image.Resampling.BICUBIC)
    return np.asarray(out, dtype=np.float32)


def grade(f, i):
    f = f * np.array([1.035, 1.0, 0.93], dtype=np.float32)
    f = 255 * (0.5 + (f / 255 - 0.5) * 1.08)
    f = f * VIGN + GRAIN[i % len(GRAIN)]
    return f


_font_cache = {}
_sub_cache = {}


def sub_layer(text):
    if text not in _sub_cache:
        size = int(H * 0.05)
        font = _font_cache.setdefault(size, ImageFont.truetype(FONT, size))
        lines, cur = [], ""
        for w_ in text.upper().split():
            test = (cur + " " + w_).strip()
            if font.getlength(test) > W * 0.82 and cur:
                lines.append(cur)
                cur = w_
            else:
                cur = test
        lines.append(cur)
        lh = int(size * 1.15)
        layer = Image.new("RGBA", (W, lh * len(lines) + size), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        sh = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        ds = ImageDraw.Draw(sh)
        for j, ln in enumerate(lines):
            x = (W - font.getlength(ln)) / 2
            y = size * 0.3 + j * lh
            ds.text((x, y + size * 0.06), ln, font=font, fill=(0, 0, 0, 170))
            d.text((x, y), ln, font=font, fill=(255, 255, 255, 255),
                   stroke_width=max(2, size // 11), stroke_fill=(0, 0, 0, 255))
        sh = sh.filter(ImageFilter.GaussianBlur(size * 0.12))
        _sub_cache[text] = Image.alpha_composite(sh, layer)
    return _sub_cache[text]


def render(i):
    tt = i / FPS
    act = [s for s in scenes if s["t0"] <= tt < s["t1"]] or [scenes[-1]]
    f = scene_frame(act[0], tt)
    if len(act) > 1:
        a = ease(min((tt - act[1]["t0"]) / XF, 1))
        f = f * (1 - a) + scene_frame(act[1], tt) * a
    # затемнение в начале и в конце
    fade = min(1, tt / 0.25, max(0, (TOTAL - tt) / 0.6))
    f = np.clip(grade(f, i) * fade, 0, 255).astype(np.uint8)
    for sb in SUBS:
        if sb["t0"] <= tt < sb["t1"]:
            im = Image.fromarray(f)
            lay = sub_layer(sb["text"])
            pop = min(1, (tt - sb["t0"]) / 0.12)
            sc = 0.86 + 0.14 * ease(pop)
            if sc < 1:
                lay = lay.resize((max(1, int(lay.width * sc)), max(1, int(lay.height * sc))))
            x = (W - lay.width) // 2
            y = int(H * 0.69 - lay.height / 2)
            im.paste(lay, (x, y), lay)
            f = np.asarray(im)
            break
    return f.tobytes()


# ---------- звук ----------
def wav_write(path, x):
    x = np.clip(x, -1, 1)
    st = (np.stack([x, x], 1) * 32767).astype(np.int16) if x.ndim == 1 else (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w_:
        w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR)
        w_.writeframes(st.tobytes())


def lp(x, cutoff):
    # быстрый фильтр низких частот через FFT
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (fr / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def hp(x, cutoff):
    return x - lp(x, cutoff)


def tl(d):
    return np.arange(int(d * SR)) / SR


def make_sfx():
    r = np.random.default_rng(3)
    S = {}
    tt = tl(0.9)
    hit = (0.5 * np.sin(2 * np.pi * 2350 * tt) + 0.35 * np.sin(2 * np.pi * 3720 * tt)
           + 0.25 * np.sin(2 * np.pi * 5100 * tt)) * np.exp(-tt * 14)
    hit += hp(r.normal(0, 1, len(tt)), 1500) * np.exp(-tt * 45) * 0.6
    hit += np.sin(2 * np.pi * 90 * tt) * np.exp(-tt * 20) * 0.7
    S["hit"] = hit * 0.55
    tt = tl(1.8)
    nz = r.normal(0, 1, len(tt))
    env = (tt / 1.8) ** 2.2 * np.minimum(1, (1.8 - tt) / 0.05)
    S["riser"] = hp(lp(nz, 3500), 300) * env * 0.35 + np.sin(2 * np.pi * (60 + 80 * tt) * tt) * env * 0.25
    tt = tl(0.7)
    env = np.sin(np.pi * tt / 0.7) ** 3
    S["whoosh"] = hp(lp(r.normal(0, 1, len(tt)), 2200), 250) * env * 0.5
    tt = tl(0.8)
    S["thud"] = (np.sin(2 * np.pi * 62 * tt) * np.exp(-tt * 9) * 0.9
                 + lp(r.normal(0, 1, len(tt)), 600) * np.exp(-tt * 25) * 0.5)
    tt = tl(1.4)
    coin = np.zeros(len(tt))
    for k_, (t0, g) in enumerate([(0, 1), (0.22, 0.6), (0.38, 0.4), (0.5, 0.25)]):
        m = tt >= t0; u = tt[m] - t0
        coin[m] += g * sum(np.sin(2 * np.pi * f_ * u) * np.exp(-u * dk)
                           for f_, dk in [(4180, 9), (5630, 12), (7240, 16), (9800, 22)]) / 3
    S["coin"] = coin * 0.35
    tt = tl(1.0)
    imp = (r.random(len(tt)) < 0.004) * r.normal(0, 1, len(tt))
    pap = hp(lp(imp + r.normal(0, 0.04, len(tt)), 6000), 900)
    S["paper"] = pap * np.sin(np.pi * tt / 1.0) * 1.6
    return S


def make_wind(d):
    r = np.random.default_rng(11)
    tt = tl(d)
    nz = lp(r.normal(0, 1, len(tt)), 700)
    mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * tt) * np.sin(2 * np.pi * 0.07 * tt + 1)
    env = np.minimum(1, np.minimum(tt / 0.8, (d - tt) / 0.8))
    return nz / (np.abs(nz).max() + 1e-9) * mod * env * 0.45


def make_music(d):
    tt = tl(d)
    out = np.zeros(len(tt))
    # гул ре-минор
    for f_, g in [(73.42, 0.5), (110.0, 0.35), (146.83, 0.2), (174.61, 0.12)]:
        out += g * np.sin(2 * np.pi * f_ * tt + np.sin(2 * np.pi * 0.11 * tt) * 0.8)
    out *= 0.25 * (0.75 + 0.25 * np.sin(2 * np.pi * 0.05 * tt))
    # редкие ноты «пианино»
    notes = [293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 261.63, 220.0]
    step = 1.5
    for j, t0 in enumerate(np.arange(0.4, d - 1, step)):
        f_ = notes[j % len(notes)]
        m = tt >= t0; u = tt[m] - t0
        tone = sum(np.sin(2 * np.pi * f_ * h * u) / h ** 1.6 for h in (1, 2, 3, 4))
        out[m] += tone * np.exp(-u * 1.6) * 0.16 * min(1, 0.5 + t0 / d)
    out = lp(out, 4000)
    fade = np.minimum(1, np.minimum(tt / 1.5, (d - tt) / 1.2))
    return out * fade


def build_audio():
    S = make_sfx()
    mix = np.zeros(int((TOTAL + 1) * SR))

    def put(x, t0):
        a = int(t0 * SR); b = min(len(mix), a + len(x))
        mix[a:b] += x[:b - a]

    for s in scenes:
        for e in s["sfx"]:
            name, off = e.split("@")
            t0 = s["t0"] + float(off)
            if name == "wind":
                put(make_wind(s["dur"] + 0.6), max(0, t0 - 0.3))
            else:
                put(S[name], t0)
    sfx_path = os.path.join(TMP, "sfx.wav")
    mus_path = os.path.join(TMP, "music.wav")
    wav_write(sfx_path, mix * 0.8)
    wav_write(mus_path, make_music(TOTAL + 1) * 0.9)
    return sfx_path, mus_path


# ---------- сборка ----------
def main():
    print(f"длина {TOTAL:.2f} c, кадров {NFRAMES}, голос: {HAS_VOICE}, субтитры: {len(SUBS)}")
    sfx_path, mus_path = build_audio()
    name = "draft.mp4" if DRAFT else "capsule_short.mp4"
    out = os.path.join(OUT_DIR, name)
    # 1) отдельно сводим звук в wav нужной длины
    mix_path = os.path.join(TMP, "mix.wav")
    acmd = ["ffmpeg", "-y", "-v", "error", "-i", mus_path, "-i", sfx_path]
    if HAS_VOICE:
        d = int(VOICE_START * 1000)
        acmd += ["-i", VOICE]
        fc = (f"[2:a]aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=9,aresample={SR},"
              f"adelay={d}|{d},apad,asplit=2[v][vk];"
              f"[0:a]volume=0.55[m0];[m0][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=500[m];"
              f"[1:a]volume=0.9[s];[v][m][s]amix=inputs=3:normalize=0:duration=longest,"
              f"alimiter=limit=0.95,atrim=0:{TOTAL:.3f},afade=t=out:st={TOTAL-0.5:.3f}:d=0.5[a]")
    else:
        fc = "[0:a]volume=0.8[m];[1:a]volume=0.9[s];[m][s]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]"
    subprocess.check_call(acmd + ["-filter_complex", fc, "-map", "[a]", "-ar", str(SR), mix_path])
    print(f"звук: {probe_dur(mix_path):.2f} c")
    # 2) видео + готовый звук
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", mix_path]
    fc = "[1:a]anull[a]"
    cmd += ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{TOTAL:.3f}",
            "-c:v", "libx264", "-preset", "medium" if not DRAFT else "veryfast",
            "-crf", "20" if not DRAFT else "26", "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(os.cpu_count()) as pool:
        for j, fr in enumerate(pool.imap(render, range(NFRAMES), chunksize=6)):
            p.stdin.write(fr)
            if j % (FPS * 5) == 0:
                print(f"  кадр {j}/{NFRAMES}", flush=True)
    p.stdin.close()
    p.wait()
    print("готово:", out)


if __name__ == "__main__":
    main()
