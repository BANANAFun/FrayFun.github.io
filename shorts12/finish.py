# Сборка ролика 12 на ПК: голос (narr ускорен x1.06) + фон bed.wav + немое видео silent.mp4 -> ..\12_deepseek.mp4
# Запуск из папки Shorts\12_deepseek: python -X utf8 finish.py
import json, subprocess, os
HERE = os.path.dirname(os.path.abspath(__file__))
clips = json.load(open(os.path.join(HERE, 'web', 'clips.json'), encoding='utf-8'))
SP = {'narr.mp3': 1.06, 'gpt.mp3': 1.0, 'ds.mp3': 1.0}
FILES = ['narr.mp3', 'gpt.mp3', 'ds.mp3']
DUR = clips['end']
fc = []; labels = []
for k, c in enumerate(clips['clips']):
    i = FILES.index(c['file']); d = int(round(c['at'] * 1000)); ln = c['b'] - c['a']
    fc.append(f"[{i}:a]aresample=48000,atempo={SP[c['file']]},atrim={c['a']:.3f}:{c['b'] + 0.06:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st={max(0, ln + 0.02):.3f}:d=0.04,adelay={d}|{d},aformat=channel_layouts=stereo[v{k}]")
    labels.append(f"[v{k}]")
fc.append(''.join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad,atrim=0:{DUR},highpass=f=70,loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[vo]")
fc.append("[3:a]aresample=48000,volume=0.5[bed]")
fc.append("[vo][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=3:release=80,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]")
V = os.path.join(HERE, 'voice')
out = os.path.join(os.path.dirname(HERE), '12_deepseek.mp4')
cmd = ['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(V, 'narr.mp3'), '-i', os.path.join(V, 'gpt.mp3'), '-i', os.path.join(V, 'ds.mp3'), '-i', os.path.join(HERE, 'bed.flac'), '-i', os.path.join(HERE, 'silent.mp4'),
       '-filter_complex', ';'.join(fc), '-map', '4:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
       '-t', str(DUR), '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print('done:', out)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace')
print('\n'.join(l for l in r.stderr.splitlines()[-14:]))
