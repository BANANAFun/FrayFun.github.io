import json,re
alex=[["Дед,",0.24,0.68],["ну",0.8,0.88],["зачем",0.96,1.28],["ты",1.36,1.44],["железки",1.52,1.92],["в",1.96,2],["бетон",2.04,2.32],["кладёшь?",2.4,3.067],["Бетон",3.2,3.44],["же",3.52,3.6],["и",3.68,3.76],["так",3.8,3.92],["как",4,4.16],["камень!",4.24,4.8],["И",5.653,5.68],["что?",5.88,6.32],["Лавку",6.56,6.8],["же",6.88,6.96],["никто",7.04,7.2],["не",7.28,7.36],["растягивает.",7.48,8.2],["И",9.2,9.28],["кто",9.44,9.6],["это",9.64,9.76],["придумал?",9.84,10.68],["Инженер",10.72,11.04],["какой-нибудь?",11.12,11.96],["Ладно,",12.96,13.4],["понял.",13.44,14.12],["Неси",14.16,14.4],["железки.",14.48,15.2]]
ivan=json.load(open('/home/claude/reel07/tools/ivan_words.json'))
SP={'A':1.08,'I':1.2}
# segments: (who, src_start, src_end)
segs=[('A',0.15,4.95),('I',0.0,15.35),('A',5.55,8.3),('I',16.55,42.6),('A',9.1,12.05),('I',43.95,57.52),('A',12.85,15.12)]
GAP=0.18
src={'A':alex,'I':ivan}
t=0.05; out=[]; words=[]
for k,(w,s,e) in enumerate(segs):
    L=(e-s)/SP[w]
    out.append(dict(who=w,src_s=s,src_e=e,at=round(t,3),len=round(L,3)))
    for (x,ws,we) in src[w]:
        if ws>=s-0.01 and we<=e+0.2:
            words.append(dict(w=x,s=round(t+(ws-s)/SP[w],3),e=round(t+(we-s)/SP[w],3),line=k,who=w))
    t+=L+GAP
json.dump(dict(segs=out,dur=round(t,3)),open('/home/claude/reel07/audio/plan.json','w'),indent=1,ensure_ascii=False)
json.dump(words,open('/home/claude/reel07/audio/words.json','w'),ensure_ascii=False)
print('dur',t)
for k in range(len(segs)):
    ws=[x for x in words if x['line']==k]; print(k,ws[0]['s'],ws[-1]['e'],' '.join(x['w'] for x in ws))
