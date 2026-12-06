# Строит audio/shots.json: строки по порядку, ускорение голосов, паузы между репликами.
import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from words_raw import DED, PAREN, ORDER
FPS = 30
SPD = {"D": 1.2, "P": 1.08}
GAP = {"same": 0.22, "swap": 0.32}
lines = []; t = 0.35; prev = None
for i, (sp, k) in enumerate(ORDER):
    W = (DED if sp == "D" else PAREN)[k]
    s0, e0 = W[0][1], W[-1][2]
    if prev is not None:
        t += GAP["same" if prev == sp else "swap"]
    words = [{"w": w, "s": round(t + (a - s0) / SPD[sp], 3), "e": round(t + (b - s0) / SPD[sp], 3)} for (w, a, b) in W]
    dur = (e0 - s0) / SPD[sp]
    lines.append({"i": i + 1, "sp": sp, "src_start": s0, "src_end": e0, "t0": round(t, 3), "t1": round(t + dur, 3), "words": words,
                  "text": " ".join(w for w, _, _ in W)})
    t += dur; prev = sp
total_s = t + 1.6
out = {"fps": FPS, "speed": SPD, "total": int(round(total_s * FPS)), "lines": lines}
json.dump(out, open(os.path.join(os.path.dirname(__file__), "shots.json"), "w"), ensure_ascii=False, indent=1)
for l in lines: print(l["i"], l["sp"], l["t0"], l["t1"], int(l["t0"]*FPS)+1, l["text"][:50])
print("TOTAL", round(total_s, 2), out["total"])
