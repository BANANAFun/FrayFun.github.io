# Сборка: кадры Blender (720x1280) → 1080x1920 + субтитры (Montserrat 900, pop) → ffmpeg (без звука) → video_subs.mp4
import json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import os
P = os.path.dirname(os.path.abspath(__file__))
SH = json.load(open(f"{P}/audio/shots.json"))
SUBS = json.load(open(f"{P}/script/subs.json"))
FPS = 30; W, H = 1080, 1920; TOTAL = SH["total"]
font = ImageFont.truetype(f"{P}/assets/Montserrat-900.ttf", 92)
groups = []
for l in SH["lines"]:
    ws = l["words"]; g = SUBS[str(l["i"])]
    for k, (txt, wi) in enumerate(g):
        s = ws[wi]["s"]
        e = ws[g[k + 1][1]]["s"] if k + 1 < len(g) else ws[-1]["e"] + 0.25
        groups.append((int(round(s * FPS)), int(round(e * FPS)), txt))
# не даём группам пересекаться
for k in range(len(groups) - 1):
    a, b, t = groups[k]
    groups[k] = (a, min(b, groups[k + 1][0]), t)
cache = {}
def sub_img(txt):
    if txt in cache: return cache[txt]
    lines = [txt]
    if font.getlength(txt) > W * 0.86:
        ws = txt.split(); best = None
        for i in range(1, len(ws)):
            a, b = " ".join(ws[:i]), " ".join(ws[i:])
            m = max(font.getlength(a), font.getlength(b))
            if best is None or m < best[0]: best = (m, [a, b])
        lines = best[1]
    lh = 100; pad = 40
    w = int(max(font.getlength(x) for x in lines)) + pad * 2; h = lh * len(lines) + pad * 2
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ds, d = ImageDraw.Draw(sh), ImageDraw.Draw(im)
    for i, x in enumerate(lines):
        y = pad + i * lh
        xx = (w - font.getlength(x)) / 2
        ds.text((xx, y + 8), x, font=font, fill=(0, 0, 0, 170), stroke_width=13, stroke_fill=(0, 0, 0, 170))
        d.text((xx, y), x, font=font, fill=(255, 255, 255, 255), stroke_width=12, stroke_fill=(0, 0, 0, 255))
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    out = Image.alpha_composite(sh, im)
    cache[txt] = out
    return out
def ease_pop(t):  # 0..1 за 0.12 с: 0.78 → 1.06 → 1
    if t >= 1: return 1.0
    if t < 0.6: return 0.78 + (1.06 - 0.78) * (t / 0.6)
    return 1.06 - 0.06 * ((t - 0.6) / 0.4)
src = sys.argv[1] if len(sys.argv) > 1 else f"{P}/renders/final"
outp = sys.argv[2] if len(sys.argv) > 2 else f"{P}/out/video_subs.mp4"
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", outp], stdin=subprocess.PIPE)
last = None
for f in range(1, TOTAL + 1):
    try:
        fr = Image.open(f"{src}/f_{f:04d}.jpg").convert("RGB")
        last = fr
    except Exception:
        fr = last if last is not None else Image.new("RGB", (720, 1280))
    fr = fr.resize((W, H), Image.LANCZOS)
    g = next((x for x in groups if x[0] <= f - 1 < x[1]), None)
    if g:
        im = sub_img(g[2])
        s = ease_pop((f - 1 - g[0]) / (0.12 * FPS))
        if s != 1.0:
            im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BILINEAR)
        cx, cy = W // 2, int(H * 0.66)
        fr.paste(im, (cx - im.width // 2, cy - im.height // 2), im)
    ff.stdin.write(fr.tobytes())
ff.stdin.close(); ff.wait()
print("COMPOSE_OK", outp, len(groups), "groups")
