#!/usr/bin/env python3
"""Делает озвучку «человечнее»: паузы после фраз + лёгкое замедление.

Читает zvuk/golos.mp3 и zvuk/words.json (тайминги слов от ElevenLabs),
пишет zvuk/golos_final.wav, zvuk/words_final.json, subs.json и
переносит склейки сцен ("at_src" -> "at") в plan.json.
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
Z = os.path.join(ROOT, "zvuk")
TEMPO = 0.96            # 4% медленнее, высота голоса не меняется
PAUSE = {".": 0.28, "?": 0.38, "…": 0.4, ":": 0.12, ",": 0.0, "—": 0.12}
EXTRA = {"сейчас?": 0.35, "тубус.": 0.2, "золота.": 0.25, "письмо.": 0.3,
         "строгий.": 0.15, "да?": 0.2, "мастерке.": 0.4, "ответа.": 0.25}

words = json.load(open(os.path.join(Z, "words.json")))
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                     "-of", "csv=p=0", os.path.join(Z, "golos.mp3")]))

# точки вставки пауз: середина промежутка после слова с пунктуацией
cuts = []  # (время в исходнике, длина паузы)
for i, (w, s, e) in enumerate(words[:-1]):
    p = PAUSE.get(w[-1], 0) + EXTRA.get(w, 0)
    if words[i + 1][0] == "—":
        p = max(p, PAUSE["—"])
    if p > 0:
        nxt = words[i + 1][1]
        cuts.append(((e + nxt) / 2, p))


def remap(t):
    add = sum(p for c, p in cuts if c <= t)
    return (t + add) / TEMPO


# собираем аудио: куски + тишина, затем atempo
segs, prev = [], 0.0
for c, p in cuts:
    segs.append((prev, c, p)); prev = c
segs.append((prev, dur + 0.05, 0))
parts, fc = [], []
for k, (a, b, p) in enumerate(segs):
    fc.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,"
              f"afade=t=out:st={max(0, b - a - 0.015):.3f}:d=0.015[s{k}]")
    parts.append(f"[s{k}]")
    if p:
        fc.append(f"anullsrc=r=44100:cl=mono,atrim=0:{p:.3f}[z{k}]")
        parts.append(f"[z{k}]")
fc.append("".join(parts) + f"concat=n={len(parts)}:v=0:a=1,atempo={TEMPO},apad=pad_dur=0.6[out]")
out = os.path.join(Z, "golos_final.wav")
subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(Z, "golos.mp3"),
                       "-filter_complex", ";".join(fc), "-map", "[out]", "-ar", "48000", "-ac", "1", out])

W2 = [(w, round(remap(s), 3), round(remap(e), 3)) for w, s, e in words]
json.dump(W2, open(os.path.join(Z, "words_final.json"), "w"), ensure_ascii=False)

# субтитры: 1–3 слова, разрыв на пунктуации
OFF = 0.25
short = {"а", "в", "и", "о", "не", "на", "что", "бы", "уж", "—", "его", "вы", "ста"}
subs, cur = [], []


def flush():
    if cur:
        txt = " ".join(w[0] for w in cur if w[0] != "—").replace("…", "").strip(" ,:")
        subs.append({"t0": round(cur[0][1] + OFF, 3), "t1": round(cur[-1][2] + OFF, 3), "text": txt.rstrip(".")})
        cur.clear()


for w in W2:
    cur.append(w)
    chars = sum(len(x[0]) for x in cur)
    if w[0][-1] in ".,?:…" or (chars >= 11 and w[0].lower() not in short) or len(cur) >= 3:
        flush()
flush()
fix = {"девятнадцатого": "XIX века", "века рабочие": "рабочие", "кружка пива и": "кружка пива"}
for x in subs:
    x["text"] = fix.get(x["text"], x["text"])
if subs[1]["text"] == "что в тысяча":
    subs[1]["text"] = "что в 1890-х"; subs[1]["t1"] = subs[2]["t1"]; del subs[2]
for a, b in zip(subs, subs[1:]):
    a["t1"] = b["t0"] if b["t0"] - a["t1"] < 0.4 else a["t1"] + 0.2
subs[-1]["t1"] += 0.8
json.dump(subs, open(os.path.join(ROOT, "subs.json"), "w"), ensure_ascii=False, indent=0)

plan = json.load(open(os.path.join(ROOT, "plan.json")))
for s in plan["scenes"]:
    s.setdefault("at_src", s["at"])
    s["at"] = 0 if s["at_src"] == 0 else round(remap(s["at_src"]), 3)
json.dump(plan, open(os.path.join(ROOT, "plan.json"), "w"), ensure_ascii=False, indent=1)
print(f"голос: {dur:.2f} c -> {remap(dur) + 0.6:.2f} c, пауз: {len(cuts)}")
