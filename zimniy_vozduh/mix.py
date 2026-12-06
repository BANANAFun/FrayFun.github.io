# -*- coding: utf-8 -*-
# ============================================================================
#  mix.py — звук ролика: голоса по строкам + музыка (с приглушением под голос) + SFX и подложки
#  -> out/mix.wav (48 кГц, стерео, 16 бит, −16 LUFS, true peak ≤ −1 dBTP)
#
#  ПОРЯДОК ЗАПУСКА (Windows, из папки zimniy_vozduh):
#     python -X utf8 tools/sfx.py
#     python -X utf8 tools/sfx_plan.py
#     python -X utf8 mix.py                <- этот скрипт
#     python -X utf8 compose.py
#     python -X utf8 final.py
#
#  Входы по умолчанию: audio/ded.mp3, audio/paren.mp3, public/music.wav, public/<sfx>.wav,
#  audio/shots.json, audio/sfx_plan.json. Переопределить (для тестов):
#     python -X utf8 mix.py --ded D:\x\ded.mp3 --paren D:\x\paren.mp3 --music D:\x\music.wav
#  Ключи: --sfxdir, --out, --music-vol (по умолчанию 0.15), --keep-stems
#
#  Этапы: 1) голосовая дорожка (atrim по src_start/src_end, atempo, фейды 20 мс, adelay до t0)
#         -> линейное выравнивание голоса до −16 LUFS
#         2) шина SFX + подложки собирается в numpy (без сотен входов ffmpeg)
#         3) музыка: выравнивание к −14 LUFS × music-vol, фейды, sidechaincompress от голоса
#         4) мастер: двухпроходный loudnorm I=−16 TP=−1.5 (linear) + alimiter, контроль true peak.
#  Промежуточные файлы: out/stems/ (удаляются, если не указан --keep-stems).
# ============================================================================
import os, sys, json, re, wave, shutil, argparse, subprocess
import numpy as np

P = os.path.dirname(os.path.abspath(__file__))
SR = 48000


def J(*a):
    return os.path.join(P, *a)


ap = argparse.ArgumentParser()
ap.add_argument("--ded", default=J("audio", "ded.mp3"))
ap.add_argument("--paren", default=J("audio", "paren.mp3"))
ap.add_argument("--music", default=J("public", "music.wav"))
ap.add_argument("--sfxdir", default=J("public"))
ap.add_argument("--out", default=J("out", "mix.wav"))
ap.add_argument("--music-vol", type=float, default=0.15)
ap.add_argument("--keep-stems", action="store_true")
A = ap.parse_args()

SH = json.load(open(J("audio", "shots.json"), encoding="utf-8"))
PLAN = json.load(open(J("audio", "sfx_plan.json"), encoding="utf-8"))
FPS = SH["fps"]; TOT = SH["total"] / FPS
NS = int(round(TOT * SR))                                   # точная длина в сэмплах
SPD = SH["speed"]
SRC = {"D": A.ded, "P": A.paren}
OUTD = os.path.dirname(os.path.abspath(A.out))
STEMS = os.path.join(OUTD, "stems")
os.makedirs(STEMS, exist_ok=True)
for k, f in list(SRC.items()) + [("music", A.music)]:
    if not os.path.isfile(f):
        sys.exit(f"НЕТ ФАЙЛА: {f}")


# ---------------------------------------------------------------- ffmpeg helpers
def ffver():
    try:
        s = subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True, encoding="utf-8", errors="replace").stdout
        m = re.search(r"ffmpeg version n?(\d+)\.", s)
        return int(m.group(1)) if m else 99   # git-сборки без номера считаем новыми
    except FileNotFoundError:
        sys.exit("ffmpeg не найден в PATH")


FFV = ffver()


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(" ".join(cmd)[:2000]); print(r.stderr[-4000:])
        raise RuntimeError("ffmpeg error")
    return r


def run_graph(pre, graph, post, tag):
    """filter_complex передаётся файлом (обход лимита длины командной строки Windows).
    ffmpeg ≥7: -/filter_complex <файл>; старые: -filter_complex_script <файл>. При ошибке пробуем второй вариант."""
    gpath = os.path.join(STEMS, f"{tag}_graph.txt")
    with open(gpath, "w", encoding="utf-8") as f:
        f.write(graph)
    opts = ["-/filter_complex", "-filter_complex_script"]
    if FFV < 7: opts.reverse()
    last = None
    for o in opts:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y"] + pre + [o, gpath] + post,
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode == 0: return r
        last = r
    print(last.stderr[-4000:])
    raise RuntimeError(f"ffmpeg error ({tag})")


def loud_json(path, extra_af=""):
    af = (extra_af + "," if extra_af else "") + "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json"
    r = run(["ffmpeg", "-hide_banner", "-nostdin", "-i", path, "-af", af, "-f", "null", "-"])
    m = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    return json.loads(m[-1])


def ebur(path):
    r = run(["ffmpeg", "-hide_banner", "-nostdin", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"])
    s = r.stderr[r.stderr.rfind("Summary:"):]
    I = float(re.search(r"I:\s*(-?[\d.]+|-inf)\s*LUFS", s).group(1))
    tp = re.search(r"True peak:\s*Peak:\s*(-?[\d.]+|-inf)", s)
    lra = re.search(r"LRA:\s*(-?[\d.]+)", s)
    return I, float(tp.group(1)) if tp else None, float(lra.group(1)) if lra else None


def read_wav(path):
    with wave.open(path, "rb") as w:
        assert w.getsampwidth() == 2, path
        ch, sr = w.getnchannels(), w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    x = x.reshape(-1, ch)
    if ch == 1: x = np.repeat(x, 2, 1)
    if sr != SR:   # на всякий случай: простая линейная передискретизация
        n = int(len(x) * SR / sr)
        xi = np.linspace(0, len(x) - 1, n)
        x = np.stack([np.interp(xi, np.arange(len(x)), x[:, c]) for c in range(2)], 1).astype(np.float32)
    return x[:, :2]


def write_wav16(path, x):
    pk = np.abs(x).max()
    if pk > 0.99:
        print(f"  ! {os.path.basename(path)}: пик {pk:.2f} — уменьшаю до 0.99"); x = x * (0.99 / pk)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


# ---------------------------------------------------------------- 1) голос
print(f"[1/4] голос: {len(SH['lines'])} реплик")
pre = ["-i", SRC["D"], "-i", SRC["P"]]
spk_idx = {"D": 0, "P": 1}
lines = SH["lines"]
cnt = {s: sum(1 for l in lines if l["sp"] == s) for s in "DP"}
g = []
for s in "DP":
    if cnt[s]:
        outs = "".join(f"[{s}{k}]" for k in range(cnt[s]))
        g.append(f"[{spk_idx[s]}:a]aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo,asplit={cnt[s]}{outs}" if cnt[s] > 1
                 else f"[{spk_idx[s]}:a]aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo[{s}0]")
used = {"D": 0, "P": 0}
labels = []
for k, l in enumerate(lines):
    s = l["sp"]; sp = SPD[s]
    a = max(0.0, l["src_start"] - 0.03)
    b = l["src_end"] + 0.10                                # короткий «хвост» после последнего слова
    dur_out = (b - a) / sp
    d = max(0, int(round((l["t0"] - (l["src_start"] - a) / sp) * 1000)))
    g.append(f"[{s}{used[s]}]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS,atempo={sp},"
             f"afade=t=in:st=0:d=0.02,afade=t=out:st={max(0, dur_out - 0.02):.3f}:d=0.02,adelay={d}|{d}[v{k}]")
    used[s] += 1
    labels.append(f"[v{k}]")
g.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,apad=whole_len={NS},atrim=end_sample={NS}[vo]")
vraw = os.path.join(STEMS, "voice_raw.wav")
run_graph(pre, ";\n".join(g), ["-map", "[vo]", "-ar", str(SR), "-c:a", "pcm_f32le", vraw], "voice")
m = loud_json(vraw)
gain_v = -16.0 - float(m["input_i"])
print(f"      голос до: {float(m['input_i']):.1f} LUFS, TP {float(m['input_tp']):.1f} -> усиление {gain_v:+.1f} dB (до −16 LUFS)")

# ---------------------------------------------------------------- 2) SFX-шина (numpy)
print(f"[2/4] SFX: {len(PLAN['events'])} событий, {len(PLAN['beds'])} подложек")
N = int(round(TOT * SR))
bus = np.zeros((N, 2), np.float32)
cache = {}
def snd(name):
    if name not in cache:
        cache[name] = read_wav(os.path.join(A.sfxdir, name + ".wav"))
    return cache[name]
for b in PLAN["beds"]:
    x = snd(b["name"]); L = len(x)
    i0, i1 = int(round(b["start"] * SR)), min(N, int(round(b["end"] * SR)))
    if i1 <= i0: continue
    idx = (np.arange(i0, i1) % L)                         # фаза петли = абсолютное время -> непрерывность
    seg = x[idx] * b["vol"]
    nf = min(int(b.get("fade", 0.25) * SR), (i1 - i0) // 2)
    if nf > 0:
        ramp = np.sin(np.linspace(0, np.pi / 2, nf, dtype=np.float32))[:, None] ** 2
        if i0 > 0: seg[:nf] *= ramp
        if i1 < N: seg[-nf:] *= ramp[::-1]
    bus[i0:i1] += seg
for name, t, vol in PLAN["events"]:
    x = snd(name)
    i = int(round(t * SR))
    if i >= N: continue
    n = min(len(x), N - i)
    bus[i:i + n] += x[:n] * vol
sfxp = os.path.join(STEMS, "sfx.wav")
write_wav16(sfxp, bus)

# ---------------------------------------------------------------- 3) музыка + сведение
print("[3/4] музыка + сведение")
mm = loud_json(A.music)
gain_m = -14.0 - float(mm["input_i"])
mv = A.music_vol * 10 ** (gain_m / 20)
print(f"      музыка: {float(mm['input_i']):.1f} LUFS -> −14 LUFS × {A.music_vol} (итоговый коэффициент {mv:.3f})")
g = [
    f"[0:a]aformat=sample_fmts=fltp:sample_rates={SR}:channel_layouts=stereo,volume={gain_v:.2f}dB,asplit=2[vo][sc]",
    f"[1:a]aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_len={NS},atrim=end_sample={NS},asetpts=PTS-STARTPTS,volume={mv:.4f},"
    f"afade=t=in:st=0:d=0.5,afade=t=out:st={TOT - 1.5:.3f}:d=1.5[mus]",
    # приглушение музыки под голос: ≈−6…−8 дБ, мягкая атака/отпускание
    "[mus][sc]sidechaincompress=threshold=0.025:ratio=5:attack=25:release=450:makeup=1:knee=4[musd]",
    f"[2:a]aformat=sample_fmts=fltp:sample_rates={SR}:channel_layouts=stereo[sfx]",
    f"[vo][musd][sfx]amix=inputs=3:normalize=0:duration=first,apad=whole_len={NS},atrim=end_sample={NS}[mx]",
]
premix = os.path.join(STEMS, "premix.wav")
run_graph(["-i", vraw, "-i", A.music, "-i", sfxp], ";\n".join(g), ["-map", "[mx]", "-c:a", "pcm_f32le", premix], "mix")

# ---------------------------------------------------------------- 4) мастер
print("[4/4] мастер: loudnorm 2 прохода + limiter")
m = loud_json(premix)
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
os.makedirs(OUTD, exist_ok=True)
extra = 0.0
for attempt in range(3):
    af = f"{ln},aresample={SR}," + (f"volume={extra:.2f}dB," if extra else "") + \
         f"alimiter=limit=0.85:attack=4:release=60:level=false,aresample={SR},apad=whole_len={NS},atrim=end_sample={NS}"
    run(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", premix, "-af", af, "-ac", "2", "-ar", str(SR),
         "-c:a", "pcm_s16le", A.out])
    I, tp, lra = ebur(A.out)
    print(f"      out: I={I:.1f} LUFS  TP={tp:.1f} dBTP  LRA={lra}")
    if tp is None or tp <= -1.0: break
    extra -= (tp + 1.0) + 0.15                              # редкий случай: чуть убавляем и повторяем
if not A.keep_stems:
    shutil.rmtree(STEMS, ignore_errors=True)
with wave.open(A.out, "rb") as w:
    print(f"MIX_OK {A.out}  {w.getnframes() / w.getframerate():.3f} s  {w.getframerate()} Hz  {w.getnchannels()} ch")
