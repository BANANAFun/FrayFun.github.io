# -*- coding: utf-8 -*-
# ============================================================================
#  compose.py — кадры renders/final/f_0001.jpg … (1080×1920) + субтитры -> out/video_subs.mp4 (без звука)
#  Субтитры: Montserrat Black 900, ВЕРХНИЙ РЕГИСТР, белые, толстая чёрная обводка 12 px + мягкая тень,
#  2–3 слова в группе, центр группы на 66 % высоты кадра, ширина ≤ 86 % (иначе 2 строки),
#  pop-анимация 0.78 → 1.06 → 1.0 за 0.12 с, смена групп по началу слов.
#
#  ПОРЯДОК ЗАПУСКА (Windows, из папки zimniy_vozduh):
#     python -X utf8 tools/sfx.py
#     python -X utf8 tools/sfx_plan.py
#     python -X utf8 mix.py
#     python -X utf8 compose.py            <- этот скрипт (использует все ядра процессора)
#     python -X utf8 final.py
#
#  Необязательные аргументы:  python -X utf8 compose.py [папка_кадров] [выходной.mp4]
#     --print-groups   только показать разбиение субтитров на группы и выйти
#  Если кадра нет — повторяется предыдущий (в начале — чёрный кадр).
# ============================================================================
import os, sys, json, subprocess, collections
from multiprocessing import Pool, cpu_count
from PIL import Image, ImageDraw, ImageFont, ImageFilter

P = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
FONT_PATH = os.path.join(P, "assets", "Montserrat-900.ttf")
FONT_SIZE, MIN_FONT = 92, 64
MAXW = int(W * 0.86)
CY = int(H * 0.66)
STROKE = 12
POP_T = 0.12
TAIL = 0.25
WEAK = {"а", "и", "в", "во", "на", "с", "со", "у", "к", "ко", "о", "об", "от", "до", "по", "за", "из", "под", "над",
        "не", "но", "что", "как", "это", "то", "при", "для", "без", "или"}
ENCL = {"же", "бы", "ли", "ж", "б"}                # не начинаем группу с частицы («хотя | бы» — плохо)
# Ручные разбиения (кол-во слов в группах) для отдельных реплик; применяются, только если число слов совпадает.
OVERRIDE = {
    7: [1, 3, 2, 2, 3, 2, 1, 3],    # ОТОПЛЕНИЕ | КОТЕЛЬНЫЕ И ПЕЧИ | ЖГУТ УГОЛЬ | И ДРОВА | А ХОЛОДНЫЙ МОТОР | ПЕРВЫЕ МИНУТЫ | ДЫМИТ | В РАЗЫ СИЛЬНЕЕ
    12: [1, 3, 3],                  # ЗНАЧИТ | В ТАКИЕ ДНИ | БЕГАЕМ В ЗАЛЕ?
    13: [1, 1, 2, 2, 2],            # ДА | ОБЪЯВИЛИ | НЕБЛАГОПРИЯТНЫЕ МЕТЕОУСЛОВИЯ | МЕНЬШЕ НАГРУЗОК | НА УЛИЦЕ
}
TRAIL = ",.:;—–-…\"»“”"


def clean(w):
    w = w.strip().lstrip("«\"“(").rstrip(")")
    w = w.rstrip(TRAIL)
    return w.upper()


def split_groups(words, font, line_i=None):
    """DP-разбиение строки на группы по 1–3 слова (слово никогда не делится)."""
    n = len(words)
    raw = [w["w"] for w in words]
    txt = [clean(w) for w in raw]
    ov = OVERRIDE.get(line_i)
    if ov and sum(ov) == n:
        res, i = [], 0
        for k in ov:
            res.append((" ".join(txt[i:i + k]), i, i + k)); i += k
        return res

    def cost(i, j):
        k = j - i
        c = {1: 2.5, 2: 0.0, 3: 0.45}[k] if n > 1 else 0.0
        for q in range(i, j - 1):                        # знаки препинания внутри группы
            r = raw[q].rstrip("»\"")
            if r[-1:] in ".!?…": c += 8                  # не склеиваем разные предложения
            elif r[-1:] in ",:;—–": c += 3.5
        if j < n and txt[j - 1].lower() in WEAK: c += 3  # не оставляем предлог/союз в конце группы
        if k == 1 and j < n and txt[i].lower() in WEAK: c += 3
        if txt[i].lower() in ENCL and i > 0: c += 4
        s = " ".join(txt[i:j])
        if font.getlength(s) > MAXW: c += 1.2            # придётся переносить на 2 строки
        c += max(0, len(s) - 17) * 0.12
        return c

    best = [0.0] + [1e9] * n
    back = [0] * (n + 1)
    for j in range(1, n + 1):
        for k in (1, 2, 3):
            i = j - k
            if i < 0: continue
            v = best[i] + cost(i, j)
            if v < best[j]: best[j], back[j] = v, i
    out, j = [], n
    while j > 0:
        out.append((back[j], j)); j = back[j]
    return [(" ".join(t for t in txt[i:j] if t), i, j) for i, j in reversed(out)]


def build_groups(SH, font):
    fps = SH["fps"]
    groups = []
    for l in SH["lines"]:
        ws = l["words"]
        for k, (txt, i, j) in enumerate(split_groups(ws, font, l["i"])):
            groups.append([ws[i]["s"], None, txt, l["i"], ws[j - 1]["e"]])
        # конец группы: старт следующей группы в строке; последняя — до конца строки + 0.25 с
        ln = [g for g in groups if g[3] == l["i"]]
        for a, b in zip(ln, ln[1:]): a[1] = b[0]
        ln[-1][1] = ln[-1][4] + TAIL
    for a, b in zip(groups, groups[1:]):                 # без наложений на следующую группу
        a[1] = min(a[1], b[0])
    return [(int(round(s * fps)), int(round(e * fps)), t) for s, e, t, _, _ in groups]


# ---------------------------------------------------------------- рендер (в процессах-воркерах)
G = {}


def _init(groups, src, total):
    G["groups"] = groups; G["src"] = src; G["total"] = total
    G["cache"] = {}; G["fonts"] = {}


def font_of(size):
    if size not in G["fonts"]: G["fonts"][size] = ImageFont.truetype(FONT_PATH, size)
    return G["fonts"][size]


def wrap(txt, font):
    if font.getlength(txt) <= MAXW or " " not in txt: return [txt]
    ws = txt.split(); best = None
    for i in range(1, len(ws)):
        a, b = " ".join(ws[:i]), " ".join(ws[i:])
        m = max(font.getlength(a), font.getlength(b))
        if best is None or m < best[0]: best = (m, [a, b])
    return best[1]


def sub_img(txt):
    c = G["cache"]
    if txt in c: return c[txt]
    size = FONT_SIZE
    while True:
        font = font_of(size)
        lines = wrap(txt, font)
        if max(font.getlength(x) for x in lines) <= MAXW or size <= MIN_FONT: break
        size -= 2
    lh = int(size * 1.1)
    pad = STROKE + 28
    asc, desc = font.getmetrics()
    w = int(max(font.getlength(x) for x in lines)) + pad * 2
    h = lh * (len(lines) - 1) + asc + desc + pad * 2
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0)); im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ds, d = ImageDraw.Draw(sh), ImageDraw.Draw(im)
    for i, x in enumerate(lines):
        y = pad + i * lh
        xx = (w - font.getlength(x)) / 2
        ds.text((xx, y + 9), x, font=font, fill=(0, 0, 0, 165), stroke_width=STROKE + 2, stroke_fill=(0, 0, 0, 165))
        d.text((xx, y), x, font=font, fill=(255, 255, 255, 255), stroke_width=STROKE, stroke_fill=(0, 0, 0, 255))
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    out = Image.alpha_composite(sh, im)
    c[txt] = out
    return out


def pop_scale(u):            # u = 0..1 за 0.12 с
    if u >= 1: return 1.0
    if u < 0.6: return 0.78 + (1.06 - 0.78) * (u / 0.6)
    return 1.06 - 0.06 * ((u - 0.6) / 0.4)


def load_frame(f):
    """кадр f (0-based) -> RGB 1080×1920; при отсутствии ищем ближайший предыдущий"""
    for k in range(f, -1, -1):
        p = os.path.join(G["src"], f"f_{k + 1:04d}.jpg")
        if os.path.isfile(p):
            try:
                im = Image.open(p); im.load()
                im = im.convert("RGB")
                if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
                return im, k == f
            except Exception:
                continue
    return Image.new("RGB", (W, H)), False


def render(f):
    fr, _ = load_frame(f)
    fps = 30
    g = next((x for x in G["groups"] if x[0] <= f < x[1]), None)
    if g:
        im = sub_img(g[2])
        s = pop_scale((f - g[0] + 0.5) / (POP_T * fps))
        if abs(s - 1.0) > 1e-3:
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BICUBIC)
        fr.paste(im, (W // 2 - im.width // 2, CY - im.height // 2), im)
    return fr.tobytes()


# ---------------------------------------------------------------- main
def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    SH = json.load(open(os.path.join(P, "audio", "shots.json"), encoding="utf-8"))
    fps, total = SH["fps"], SH["total"]
    assert fps == 30
    font = ImageFont.truetype(FONT_PATH, FONT_SIZE)
    groups = build_groups(SH, font)
    if "--print-groups" in sys.argv:
        for a, b, t in groups: print(f"{a / fps:6.2f}-{b / fps:6.2f}  {t}")
        return
    src = os.path.abspath(args[0]) if len(args) > 0 else os.path.join(P, "renders", "final")
    outp = os.path.abspath(args[1]) if len(args) > 1 else os.path.join(P, "out", "video_subs.mp4")
    os.makedirs(os.path.dirname(outp), exist_ok=True)
    have = sum(os.path.isfile(os.path.join(src, f"f_{k:04d}.jpg")) for k in range(1, total + 1))
    print(f"кадров найдено: {have}/{total} в {src}; групп субтитров: {len(groups)}")
    if have < total: print("  ! недостающие кадры будут заменены предыдущими")
    ff = subprocess.Popen(["ffmpeg", "-hide_banner", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
                           "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                           "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "17",
                           "-pix_fmt", "yuv420p", "-r", str(fps),
                           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
                           "-movflags", "+faststart", outp], stdin=subprocess.PIPE)
    nproc = max(1, (cpu_count() or 2) - 1)
    with Pool(nproc, initializer=_init, initargs=(groups, src, total)) as pool:
        q = collections.deque()
        nxt = 0
        for f in range(total):
            while nxt < total and len(q) < nproc * 3:      # ограниченное окно -> память не растёт
                q.append(pool.apply_async(render, (nxt,))); nxt += 1
            ff.stdin.write(q.popleft().get())
            if f % 150 == 0: print(f"  кадр {f + 1}/{total}", flush=True)
    ff.stdin.close()
    if ff.wait() != 0: sys.exit("ffmpeg error")
    print("COMPOSE_OK", outp, total, "frames")


if __name__ == "__main__":
    main()
