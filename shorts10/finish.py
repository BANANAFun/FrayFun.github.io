# Сборка шортса 10 (ПК или сервер с доступом к ElevenLabs): скачивает 3 голоса, сводит с фоном bed.wav и немым видео -> ../10_chaynik.mp4
# Запуск: python -X utf8 finish.py  (ссылки в voice_urls.json действуют ~2 ч; новые даёт ElevenLabs flow 8CaeK9tMKYe2mmlvjnBq)
import json, subprocess, os, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
plan = json.load(open(os.path.join(HERE, 'plan.json'), encoding='utf-8'))
SP = plan['speeds']
URLS = json.load(open(os.path.join(HERE, 'voice_urls.json'), encoding='utf-8'))
NAMES = {'L': 'lera.mp3', 'T': 'tim.mp3', 'K': 'chaynik.mp3'}
os.makedirs(os.path.join(HERE, 'voice'), exist_ok=True)
src = {}
for k, u in URLS.items():
    p = os.path.join(HERE, 'voice', NAMES[k]); src[k] = p
    if not os.path.exists(p) or os.path.getsize(p) < 10000:
        print('download', NAMES[k]); urllib.request.urlretrieve(u, p)
IDX = {'L': 0, 'T': 1, 'K': 2}
SIL = os.path.join(HERE, 'silent.mp4')
if not os.path.exists(SIL):
    lst = os.path.join(HERE, 'parts.txt')
    open(lst, 'w').write(''.join(f"file '{os.path.join(HERE, f'part_{i}.mp4')}'\n" for i in (0, 1)))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', SIL], check=True)
out = os.path.join(os.path.dirname(HERE), '10_chaynik.mp4')
DUR = 56.3
fc = []; labels = []
for k, s in enumerate(plan['segs']):
    d = int(round(s['at'] * 1000))
    fc.append(f"[{IDX[s['who']]}:a]atrim={s['src_s']}:{s['src_e']},asetpts=PTS-STARTPTS,aresample=48000,atempo={SP[s['who']]},afade=t=in:d=0.02,afade=t=out:st={s['len'] - 0.04:.3f}:d=0.04,adelay={d}|{d},aformat=channel_layouts=stereo[v{k}]")
    labels.append(f"[v{k}]")
fc.append(''.join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad,atrim=0:{DUR},loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[vo]")
fc.append("[3:a]aresample=48000,volume=0.5[bed]")
fc.append("[vo][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=3:release=80,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]")
cmd = ['ffmpeg', '-y', '-v', 'error', '-i', src['L'], '-i', src['T'], '-i', src['K'], '-i', os.path.join(HERE, 'bed.wav'), '-i', SIL,
       '-filter_complex', ';'.join(fc), '-map', '4:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
       '-t', str(DUR), '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print('done:', out)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace')
print('\n'.join(l for l in r.stderr.splitlines()[-14:]))
