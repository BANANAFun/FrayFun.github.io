# Разметка озвучки без моделей: режем каждый mp3 по длинным паузам на реплики,
# слова раскладываем по озвученным участкам пропорционально длине. Затем собираем общий таймлайн.
# python3 align.py <voice_dir> <out_dir>
import json, re, subprocess, sys
VOICE, OUT = sys.argv[1], sys.argv[2]
G = json.load(open(__import__('os').path.dirname(__file__)+'/voice_groups.json'))
L = json.load(open(__import__('os').path.dirname(__file__)+'/lines.json'))
FILES = {'РАССКАЗЧИК': 'narr.mp3', 'ДЖИПИ': 'gpt.mp3', 'ДИПСИК': 'ds.mp3'}

import os
PRE = json.load(open(VOICE + '/silences.json')) if os.path.exists(VOICE + '/silences.json') else None
def dur(f):
    if PRE: return PRE[os.path.basename(f)]['dur']
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())
def silences(f, db=-38, d=0.12):
    if PRE: return [tuple(x) for x in PRE[os.path.basename(f)]['sil']]
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', f'silencedetect=noise={db}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]; e = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return list(zip(s, e[:len(s)]))

FORCE = json.load(open('tools/force_cuts.json')) if os.path.exists('tools/force_cuts.json') else {}
seg = {}  # line idx -> (file, a, b, words[(w, s, e)])
for g, info in G.items():
    f = f'{VOICE}/{FILES[g]}'; D = dur(f); sil = silences(f)
    n = len(info['idx'])
    inner = [(s, e) for s, e in sil if s > 0.05 and e < D - 0.05]
    # выбор границ: DP по ожидаемым позициям (пропорционально длине произносимого текста)
    lens = [len(L[i][2]) for i in info['idx']]; tot = sum(lens); start = next((e for s, e in sil if s <= 0.02), 0.0)
    endv = next((s for s, e in sil if e >= D - 0.05), D)
    exp = []; acc = 0
    for ln in lens[:-1]: acc += ln; exp.append(start + (endv - start) * acc / tot)
    m = len(inner); INF = 1e18
    if n > 1 and m >= n - 1:
        cost = lambda k, j: ((inner[j][0] + inner[j][1]) / 2 - exp[k]) ** 2 / 4.0 - 6.0 * (inner[j][1] - inner[j][0]) + (0 if str(k) not in FORCE.get(g, {}) or abs(inner[j][0] - FORCE[g][str(k)]) < 0.05 else 1e9)
        dp = [[INF] * m for _ in range(n - 1)]; bk = [[-1] * m for _ in range(n - 1)]
        for j in range(m): dp[0][j] = cost(0, j)
        for k in range(1, n - 1):
            best, bj = INF, -1
            for j in range(m):
                if j - 1 >= 0 and dp[k - 1][j - 1] < best: best, bj = dp[k - 1][j - 1], j - 1
                if bj >= 0: dp[k][j] = best + cost(k, j); bk[k][j] = bj
        j = min(range(m), key=lambda j: dp[n - 2][j]); sel = []
        for k in range(n - 2, -1, -1): sel.append(j); j = bk[k][j]
        cuts = [inner[j] for j in sorted(sel)]
    else: cuts = []
    if len(cuts) < n - 1: print('WARN мало пауз', g, len(cuts), n - 1)
    bounds = []; a = next((e for s, e in sil if s <= 0.02), 0.0)
    for s, e in cuts: bounds.append((a, s)); a = e
    lastsil = [x for x in sil if x[1] >= D - 0.05]; bounds.append((a, lastsil[0][0] if lastsil else D))
    for (a, b), i in zip(bounds, info['idx']):
        text = L[i][1]; ws = text.split()
        voiced = []; cur = a
        for s, e in sil:
            if e <= a or s >= b: continue
            if s > cur: voiced.append((cur, min(s, b)))
            cur = max(cur, e)
        if cur < b: voiced.append((cur, b))
        if not voiced: voiced = [(a, b)]
        tot = sum(y - x for x, y in voiced)
        SPK = {'2025-го': 20, '2024-го': 18, '2026-го': 16, '589': 26, '294': 30, 'GPT-4.': 12, 'R1': 6, 'R1:': 6, 'ChatGPT': 10, 'ChatGPT,': 10, 'ChatGPT.': 10, 'DeepSeek': 7, 'OpenAI': 8}
        wts = [SPK.get(w, len(re.sub(r'[^\wё-]', '', w, flags=re.I))) + 1.5 for w in ws]; W = sum(wts)
        # раскладываем «озвученное время» по словам
        def at(u):  # u в [0,tot] -> реальное время
            for x, y in voiced:
                if u <= y - x: return x + u
                u -= y - x
            return voiced[-1][1]
        words = []; u = 0
        for w, wt in zip(ws, wts):
            du = tot * wt / W; words.append((w, round(at(u), 3), round(at(u + du * 0.94), 3))); u += du
        seg[i] = (FILES[g], round(a, 3), round(b, 3), words)
    print(g, 'реплик', n, 'длительность', round(D, 1))

# общий таймлайн
EXTRA = json.load(open('tools/extra_pauses.json')) if __import__('os').path.exists('tools/extra_pauses.json') else {}
t = 1.2; lines = []; words = []; chapters = []; clips = []; prev = None
for i, (who, orig, txt) in enumerate(L):
    if who == 'CH':
        if chapters: chapters[-1]['e'] = t
        if i > 0: t += 0.5
        chapters.append({'s': round(t, 3), 'name': orig, 'line': i}); t += 1.0; prev = None; continue
    f, a, b, ws = seg[i]
    gap = 0 if prev is None else (0.3 if prev == who else 0.45)
    t += gap + EXTRA.get(str(i), 0)
    off = t - a
    clips.append({'file': f, 'a': a, 'b': b, 'at': round(t, 3), 'who': who, 'line': i})
    for w, s, e in ws: words.append({'w': w, 's': round(s + off, 3), 'e': round(e + off, 3), 'line': i, 'who': who})
    lines.append({'i': i, 'who': who, 's': round(t, 3), 'e': round(b + off, 3), 'text': orig})
    t = b + off; prev = who
chapters[-1]['e'] = t + 2.5
END = round(t + 3.0, 3)
open(f'{OUT}/timeline.js', 'w').write('// generated by align.py from real voice\nexport const LINES=' + json.dumps(lines, ensure_ascii=False) + ';\nexport const WORDS0=' + json.dumps(words, ensure_ascii=False) + ';\nexport const CH0=' + json.dumps(chapters, ensure_ascii=False) + ';\nexport const END=' + str(END) + ';\n')
json.dump({'clips': clips, 'end': END}, open(f'{OUT}/clips.json', 'w'), ensure_ascii=False, indent=0)
print('итог', END, 'с =', round(END / 60, 2), 'мин')
