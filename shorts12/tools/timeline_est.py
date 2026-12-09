# Предварительный таймлайн до озвучки: оценка по числу символов
import json,re,sys
L=json.load(open('/tmp/eng/lines.json'))
t=0.6; lines=[]; words=[]; chapters=[]
rate={'РАССКАЗЧИК':15.5,'МАРИНА':14.5,'ГОША':14.0,'АРТЁМ':13.5}
for i,(who,orig,txt) in enumerate(L):
    if who=='CH':
        if chapters: chapters[-1]['e']=t
        t+=1.8 if i>0 else 0; chapters.append({'s':t,'name':orig,'line':i}); continue
    shown=orig
    dur=len(txt)/rate[who]
    ws=shown.split(); tot=sum(len(w) for w in ws)
    s=t; 
    for w in ws:
        d=dur*len(w)/tot; words.append({'w':w,'s':round(t,3),'e':round(t+d*0.92,3),'line':i,'who':who}); t+=d
    lines.append({'i':i,'who':who,'s':round(s,3),'e':round(t,3),'text':shown})
    t+=0.45
chapters[-1]['e']=t+1.5
out='// generated\nexport const LINES='+json.dumps(lines,ensure_ascii=False)+';\nexport const WORDS0='+json.dumps(words,ensure_ascii=False)+';\nexport const CH0='+json.dumps(chapters,ensure_ascii=False)+';\nexport const END='+str(round(t+1.5,3))+';\n'
open('/tmp/eng/web/timeline.js','w').write(out)
print('total',round(t,1),'s', len(lines))
