import json
WR=json.load(open('words_raw.json'))
SP={'L':1.08,'T':1.06,'K':1.1}
segs=[('L',0.12,3.95),('T',0.08,3.1),('L',5.6,10.55),('T',4.48,6.55),('K',0.25,4.45),('K',5.78,12.6),('K',13.76,20.4),('K',21.55,24.75),('K',25.8,33.4),('L',12.0,14.8),('T',7.55,12.6),('K',33.98,37.05),('L',16.1,18.35),('T',14.15,15.65)]
gaps=[.15,.2,.15,.25,.3,.25,.15,.3,.15,.15,.15,.35,.6]
t=0.05; out=[]; words=[]
for k,(w,s,e) in enumerate(segs):
    L=(e-s)/SP[w]; out.append(dict(who=w,src_s=s,src_e=e,at=round(t,3),len=round(L,3)))
    for (x,ws,we) in WR[w]:
        if ws>=s-0.01 and we<=e+0.2: words.append(dict(w=x,s=round(t+(ws-s)/SP[w],3),e=round(t+(we-s)/SP[w],3),line=k,who=w))
    print(k,w,round(t,2),round(t+L,2),' '.join(x['w'] for x in words if x['line']==k))
    t+=L+(gaps[k] if k<len(gaps) else 0)
json.dump(dict(segs=out,dur=round(t,3),speeds=SP),open('plan.json','w'),indent=1,ensure_ascii=False)
open('web/words.js','w').write('const WORDS='+json.dumps(words,ensure_ascii=False)+';\n')
print('dur',t)
