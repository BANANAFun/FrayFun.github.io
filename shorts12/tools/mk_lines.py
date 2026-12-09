# script_and_sources.md -> lines.json [[who, shown, spoken], ...]; 'CH' = глава
import json,re,sys
src=sys.argv[1]; out=sys.argv[2]
t=open(src).read().split('---')[1]
L=[]; who=None
for l in t.splitlines():
    l=l.strip()
    if l.startswith('## '): L.append(['CH',l[3:],'']); who=None; continue
    if not l or l[0] in '[-#': continue
    m=re.match(r'^(РАССКАЗЧИК|ДЖИПИ|ДИПСИК):\s*(.*)',l)
    if m: who,l=m.group(1),m.group(2)
    l=re.sub(r'\s*\[\d\]','',l).strip()
    L.append([who,l,l])
json.dump(L,open(out,'w'),ensure_ascii=False,indent=0)
print(len(L),'строк')
