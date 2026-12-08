# Сборка шортса 07b на ПК: голоса (3 mp3 ElevenLabs) + фон (bed.wav) + немое видео с субтитрами -> 07b_halturshchik.mp4
# Запуск из папки Shorts\07_zhelezobeton:  python -X utf8 finish.py
import json, subprocess, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
plan = json.load(open(os.path.join(HERE, 'plan.json'), encoding='utf-8'))
SP = plan['speeds']
src = {'V': os.path.join(HERE, 'voice', 'vasya.mp3'), 'B': os.path.join(HERE, 'voice', 'boss.mp3'), 'N': os.path.join(HERE, 'voice', 'narr.mp3')}
IDX = {'V': 0, 'B': 1, 'N': 2}
out = os.path.join(os.path.dirname(HERE), '07b_halturshchik.mp4')
fc = []; labels = []
for k, s in enumerate(plan['segs']):
    inp = IDX[s['who']]
    d = int(round(s['at'] * 1000))
    fc.append(f"[{inp}:a]atrim={s['src_s']}:{s['src_e']},asetpts=PTS-STARTPTS,aresample=48000,atempo={SP[s['who']]},afade=t=in:d=0.02,afade=t=out:st={s['len'] - 0.04:.3f}:d=0.04,adelay={d}|{d},aformat=channel_layouts=stereo[v{k}]")
    labels.append(f"[v{k}]")
fc.append(''.join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad,atrim=0:56,loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[vo]")
fc.append("[3:a]aresample=48000,volume=0.5[bed]")
fc.append("[vo][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=3:release=80,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]")
cmd = ['ffmpeg', '-y', '-v', 'error', '-i', src['V'], '-i', src['B'], '-i', src['N'], '-i', os.path.join(HERE, 'bed.wav'), '-i', os.path.join(HERE, 'silent.mp4'),
       '-filter_complex', ';'.join(fc), '-map', '4:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
       '-t', '56', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print('done:', out)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace')
print('\n'.join(l for l in r.stderr.splitlines()[-14:]))
