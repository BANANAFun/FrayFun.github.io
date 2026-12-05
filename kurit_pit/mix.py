# Звук: голоса по строкам (ускорение, раскладка по таймлайну) + музыка с приглушением под голос + SFX → loudnorm −16 LUFS, пик −1 dBTP.
import json, subprocess, sys
import os
P = os.path.dirname(os.path.abspath(__file__))
SH = json.load(open(f"{P}/audio/shots.json"))
FPS = 30; TOT = SH["total"] / FPS
SRC = {"D": f"{P}/audio/ded.mp3", "T": f"{P}/audio/paren.mp3"}
SPD = SH["speed"]
inputs, filt, labels = [], [], []
for k, l in enumerate(SH["lines"]):
    s0, e0 = l["src_start"] - 0.03, l["src_end"] + 0.12
    inputs += ["-ss", f"{s0:.3f}", "-t", f"{e0 - s0:.3f}", "-i", SRC[l["sp"]]]
    d = int((l["t0"] - 0.03 / SPD[l["sp"]]) * 1000)
    filt.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,atempo={SPD[l['sp']]},afade=t=in:d=0.02,afade=t=out:st={(e0 - s0) / SPD[l['sp']] - 0.05:.3f}:d=0.05,adelay={max(0,d)}|{max(0,d)}[v{k}]")
    labels.append(f"[v{k}]")
n = len(SH["lines"])
filt.append("".join(labels) + f"amix=inputs={n}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[voice]")
filt.append("[voice]asplit=2[vo][sc]")
mi = n
inputs += ["-i", f"{P}/public/music.wav"]
filt.append(f"[{mi}:a]atrim=0:{TOT:.2f},volume=0.62,afade=t=out:st={TOT - 1.5:.2f}:d=1.5[mus]")
filt.append("[mus][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[musd]")
# SFX
sfx = json.load(open(f"{P}/audio/sfx_plan.json"))
sl = []
for j, (name, t, vol) in enumerate(sfx):
    inputs += ["-i", f"{P}/public/{name}.wav"]
    idx = mi + 1 + j
    ms = int(t * 1000)
    filt.append(f"[{idx}:a]volume={vol},adelay={ms}|{ms}[s{j}]")
    sl.append(f"[s{j}]")
filt.append("".join(sl) + f"amix=inputs={len(sl)}:normalize=0[sfx]")
filt.append(f"[vo][musd][sfx]amix=inputs=3:normalize=0,atrim=0:{TOT:.2f},loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.89:level=false,aresample=48000[out]")
cmd = ["ffmpeg", "-v", "error", "-y"] + inputs + ["-filter_complex", ";".join(filt), "-map", "[out]", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", f"{P}/out/mix.wav"]
subprocess.run(cmd, check=True)
print("MIX_OK")
