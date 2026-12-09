# Скачивает исходники ролика 12 из ветки GitHub в текущую папку (только shorts12/)
import json, os, urllib.request
BR = 'claude/project-thread-seigzb'; REPO = 'BANANAFun/FrayFun.github.io'
tree = json.load(urllib.request.urlopen(f'https://api.github.com/repos/{REPO}/git/trees/{BR}?recursive=1'))['tree']
for it in tree:
    p = it['path']
    if it['type'] != 'blob' or not p.startswith('shorts12/'): continue
    dst = p[len('shorts12/'):]
    os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
    urllib.request.urlretrieve(f'https://raw.githubusercontent.com/{REPO}/{BR}/{p}', dst); print('ok', dst, it.get('size'))
