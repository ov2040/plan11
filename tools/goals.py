import json,collections,re
p=json.load(open('programs.json'))
EXP={1:7,2:5,3:8,4:7,5:4,6:6,7:4,8:7,9:6,10:7,11:7,12:7}
def toks(s):
    s=re.sub(r'[»«"\-\.،؛,:]',' ',s).replace('إ','ا').replace('أ','ا').replace('ة','ه').replace('ى','ي')
    s=re.sub(r'\s+','',s)  # char-level after removing spaces
    return {s[i:i+3] for i in range(len(s)-2)}
def sim(a,b): A,B=toks(a),toks(b); return len(A&B)/max(1,len(A|B))
out={}
for pr in range(1,13):
    items=[]
    for x in p:
        if x['p']!=pr: continue
        gs=[]
        for g in x['goals']:
            for q in re.split(r'(?<=\.)\s+(?=\S)',g):
                q=q.strip(' -–').strip()
                if len(q)>8: gs.append(q)
        x['goals']=gs
        for g in gs: items.append((g,x['code']))
    cl=[]
    for g,c in items:
        best=max(cl,key=lambda k:sim(k['rep'],g),default=None)
        if best and sim(best['rep'],g)>0.55:
            best['texts'][g]+=1; best['codes'].add(c)
        else:
            cl.append(dict(rep=g,texts=collections.Counter({g:1}),codes={c}))
    for k in cl: k['rep']=k['texts'].most_common(1)[0][0]
    out[pr]=cl
    print(pr,len(cl),EXP[pr], '' if len(cl)==EXP[pr] else '<<<')
    if len(cl)!=EXP[pr]:
        for k in cl: print('    ',len(k['codes']),k['rep'][:90])
json.dump(p,open('programs.json','w'),ensure_ascii=False,indent=1)
gl=[]
for pr,cl in out.items():
    for i,k in enumerate(sorted(cl,key=lambda k:-len(k['codes']))):
        gl.append(dict(id=f'{pr}.{i+1}',p=pr,text=k['rep'].rstrip('.').strip(),variants=list(k['texts']),programs=sorted(k['codes'],key=lambda s:int(s.split('-')[1]))))
json.dump(gl,open('vgoals.json','w'),ensure_ascii=False,indent=1)
