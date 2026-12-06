# -*- coding: utf-8 -*-
# ============================================================================
#  final.py — склейка out/video_subs.mp4 + out/mix.wav -> out/04_zimniy_vozduh.mp4
#  H.264 High yuv420p crf 18 (maxrate 12M / bufsize 24M), AAC-LC 48 кГц стерео 192k,
#  +faststart, ровно 60.0 с. В конце печатает сводку ffprobe и измеренную громкость.
#
#  ПОРЯДОК ЗАПУСКА (Windows, из папки zimniy_vozduh):
#     python -X utf8 tools/sfx.py
#     python -X utf8 tools/sfx_plan.py
#     python -X utf8 mix.py
#     python -X utf8 compose.py
#     python -X utf8 final.py              <- этот скрипт
#
#  Необязательно:  python -X utf8 final.py [video_subs.mp4] [mix.wav] [выход.mp4]
# ============================================================================
import os, sys, json, re, subprocess

P = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
VID = os.path.abspath(args[0]) if len(args) > 0 else os.path.join(P, "out", "video_subs.mp4")
AUD = os.path.abspath(args[1]) if len(args) > 1 else os.path.join(P, "out", "mix.wav")
OUT = os.path.abspath(args[2]) if len(args) > 2 else os.path.join(P, "out", "04_zimniy_vozduh.mp4")
SH = json.load(open(os.path.join(P, "audio", "shots.json"), encoding="utf-8"))
FPS = SH["fps"]; NFR = SH["total"]; DUR = NFR / FPS          # 1800 кадров = 60.0 с

for f in (VID, AUD):
    if not os.path.isfile(f): sys.exit(f"НЕТ ФАЙЛА: {f}")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(r.stderr[-4000:]); sys.exit("ffmpeg error")
    return r


cmd = ["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", VID, "-i", AUD,
       "-map", "0:v:0", "-map", "1:a:0",
       "-vf", f"fps={FPS},format=yuv420p",
       "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "18",
       "-maxrate", "12M", "-bufsize", "24M", "-pix_fmt", "yuv420p", "-g", str(FPS * 2),
       "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
       "-af", f"aresample=48000,apad=whole_len={int(DUR * 48000)},atrim=end_sample={int(DUR * 48000)}",
       "-c:a", "aac", "-profile:a", "aac_low", "-b:a", "192k", "-ar", "48000", "-ac", "2",
       "-frames:v", str(NFR), "-t", f"{DUR:.3f}",
       "-movflags", "+faststart", OUT]
print("кодирую ->", OUT)
run(cmd)

# ---- сводка
pr = json.loads(run(["ffprobe", "-v", "error", "-show_entries",
                     "format=duration,bit_rate,size:stream=codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames,sample_rate,channels,bit_rate,duration",
                     "-of", "json", OUT]).stdout)
fm = pr["format"]
print(f"\nФАЙЛ: {OUT}")
print(f"  длительность {float(fm['duration']):.3f} с, размер {int(fm['size']) / 1e6:.1f} МБ, битрейт {int(fm['bit_rate']) / 1e6:.2f} Мбит/с")
for s in pr["streams"]:
    if s["codec_type"] == "video":
        print(f"  видео: {s['codec_name']} {s.get('profile')} {s['width']}x{s['height']} {s['pix_fmt']} {s['r_frame_rate']} кадров {s.get('nb_frames')} ({float(s.get('duration', 0)):.3f} с)")
    elif s["codec_type"] == "audio":
        print(f"  аудио: {s['codec_name']} {s.get('profile')} {s['sample_rate']} Гц {s['channels']} кан {int(s.get('bit_rate', 0)) // 1000} кбит/с ({float(s.get('duration', 0)):.3f} с)")
r = run(["ffmpeg", "-hide_banner", "-nostdin", "-i", OUT, "-map", "0:a", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"])
s = r.stderr[r.stderr.rfind("Summary:"):]
I = re.search(r"I:\s*(-?[\d.]+)\s*LUFS", s); LRA = re.search(r"LRA:\s*(-?[\d.]+)\s*LU", s)
TP = re.search(r"True peak:\s*Peak:\s*(-?[\d.]+)", s)
print(f"  громкость: {I.group(1) if I else '?'} LUFS, true peak {TP.group(1) if TP else '?'} dBTP, LRA {LRA.group(1) if LRA else '?'} LU")
print("FINAL_OK")
