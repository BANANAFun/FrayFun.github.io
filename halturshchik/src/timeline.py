import json; exec(open('words_raw.py').read())
SP={'V':1.06,'B':1.05,'N':1.1}
LEN={'V':7.44,'B':10.48,'N':45.44}
segs=[('V',0.0,3.95),('N',0.0,8.15),('B',0.15,3.5),('N',9.7,13.65),('B',4.6,7.3),('N',14.95,27.15),('N',27.25,35.75),('N',35.9,40.9),('N',41.1,45.44),('B',8.5,10.48),('V',4.95,7.44)]
gaps=[.18,.12,.15,.12,.3,.45,.4,.3,.3,.25]
t=0.05; out=[]; words=[]
for k,(w,s,e) in enumerate(segs):
    L=(e-s)/SP[w]; out.append(dict(who=w,src_s=s,src_e=e,at=round(t,3),len=round(L,3)))
    for (x,ws,we) in WORDS[w]:
        if ws>=s-0.01 and we<=e+0.2: words.append(dict(w=x,s=round(t+(ws-s)/SP[w],3),e=round(t+(we-s)/SP[w],3),line=k,who=w))
    print(k,w,round(t,2),round(t+L,2),' '.join(x['w'] for x in words if x['line']==k))
    t+=L+(gaps[k] if k<len(gaps) else 0)
json.dump(dict(segs=out,dur=round(t,3),speeds=SP),open('plan.json','w'),indent=1,ensure_ascii=False)
json.dump(words,open('words.json','w'),ensure_ascii=False)
print('dur',t)
