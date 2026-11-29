import sys,re,json; sys.path.insert(0,'.')
from blocks import blocks
def cells(pn):
    bl=[b for b in blocks(pn) if b['bbox'][1]>200 and b['bbox'][3]<800 and not re.fullmatch(r'\d+',b['t'])]
    for b in bl:
        b['title']= ('Medium' in b['font'] or 'Bold' in b['font'])
        b['cx']=(b['bbox'][0]+b['bbox'][2])/2
    bl.sort(key=lambda b:(b['bbox'][1]))
    cs=[]
    for b in bl:
        for c in cs:
            if c['title']==b['title'] and abs(c['cx']-b['cx'])<45 and 0<=b['bbox'][1]-c['bot']<(14 if b['title'] else 30):
                c['lines'].append(b['t']); c['bot']=b['bbox'][3]; break
        else:
            cs.append(dict(title=b['title'],cx=b['cx'],top=b['bbox'][1],bot=b['bbox'][3],lines=[b['t']]))
    T=[c for c in cs if c['title']]; D=[c for c in cs if not c['title']]
    pairs=[]
    used=set()
    for t in sorted(T,key=lambda c:(c['top'],-c['cx'])):
        cand=[(d['top']-t['bot'],i) for i,d in enumerate(D) if i not in used and abs(d['cx']-t['cx'])<60 and d['top']>=t['bot']-2]
        if cand:
            _,i=min(cand); used.add(i)
            pairs.append((' '.join(t['lines']),' '.join(D[i]['lines'])))
        else: pairs.append((' '.join(t['lines']),''))
    left=[' '.join(D[i]['lines']) for i in range(len(D)) if i not in used]
    return pairs,left
if __name__=='__main__':
    for pn in map(int,sys.argv[1:]):
        pr,l=cells(pn); print('=== page',pn)
        for a,b in pr: print('  ▶',a,'::',b[:110])
        if l: print('  LEFT:',[x[:60] for x in l])
