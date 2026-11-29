import re,json
t=open('folder_fixed.txt').read().replace('\r','').replace('المؤهات','المؤهلات')
L=t.split('\n')
HR=re.compile(r'^\s*البرنامج\s*\)\s*(\d+)\s*-\s*(\d+)\s*-\s*([تا])\s*\(\s*:?\s*(.+?)\s*$')
heads=[]
for i,l in enumerate(L):
    m=HR.match(l)
    if m: heads.append([int(m[1]),int(m[2]),m[3],m[4],i])
for h in heads:
    if h[0]==11 and h[1]==12: h[0],h[1]=12,11
wp2_line=next(i for i,l in enumerate(L) if 'برنامج العمل الثاني' in l and i>6000)
# segment starts: look back for 'مستوى التكلفة'
starts=[]
for h in heads:
    s=h[4]
    for k in range(h[4]-1,max(h[4]-9,0),-1):
        if 'مستوى التكلفة' in L[k]: s=k;break
    starts.append(s)
NOISE=re.compile(r'^(مجلد البرامج الاستراتيجية.*|لخطة التنمية الخمسية الحادية عشرة|محور .*|\d+\s*-\s*\d+ .*أولوية.*|\d+-\d+ أولوية.*|\d{1,3}|الخطة التنفيذية الثانية.*)$')
def norm(s): return re.sub(r'\s+',' ',s).strip()
progs=[]
for n,h in enumerate(heads):
    seg=L[starts[n]:(starts[n+1] if n+1<len(heads) else len(L))]
    meta=' '.join(seg[:10])
    cost=re.search(r'مستوى التكلفة\s*\n?\s*(منخفض|متوسط|مرتفع)', '\n'.join(seg))
    body=[]
    for l in seg:
        s=l.strip()
        if l.startswith('\t') and s: s='• '+s
        if not s or NOISE.match(s) or s.startswith('تابع:') or HR.match(s): continue
        if re.match(r'^(مستوى التكلفة|منخفض|متوسط|مرتفع|المسار الزمني.*|برنامج العمل (الأول|الثاني).*)$',s): continue
        body.append(s)
    txt='\n'.join(body)
    # label normalisation
    txt=re.sub(r'أهداف رؤية\s*\n\s*عمان 2040\s*\n\s*المرتبطة\s*\n\s*بالبرنامج','\n@@GOALS\n',txt)
    txt=re.sub(r'وصف\s*\n\s*البرنامج','\n@@DESC\n',txt)
    txt=re.sub(r'العناصر\s*\n\s*الأساسية\s*\n\s*للبرنامج','\n@@ELEM\n',txt)
    cut=re.search(r'(قائمة البرامج الاستراتيجية|\nالملاحق|\nأولوية |\nبرنامج العمل الثاني|\nالمحور\s*\n)',txt)
    if cut: txt=txt[:cut.start()]
    mm=re.search(r'الجهة\s+المسؤولة',txt)
    tail=''
    if mm: tail=txt[mm.start():]; txt=txt[:mm.start()]
    tail=re.sub(r'الجهة\s+المسؤولة|عن\s+التنفيذ|الجهات(?=\s*(\n|-|–|المساندة))|المساندة|[\x00-\x08]|\d{3}',' ',tail)
    tail=re.sub(r'\s+',' ',tail).strip()
    pp=[x.strip(' .،') for x in re.split(r'\s*[-–]\s*',tail)]
    pp=[x for x in pp if x]
    LEADV=pp[0] if pp else ''
    SUPV=pp[1:]
    parts=re.split(r'\n@@(GOALS|DESC|ELEM|LEAD|SUP)\n',txt)
    d={'GOALS':[],'DESC':[],'ELEM':[],'LEAD':[],'SUP':[]}
    for k in range(1,len(parts),2): d[parts[k]].append(parts[k+1])
    def bullets(chunks):
        out=[]
        for c in chunks:
            for b in re.split(r'\s*[▪•]\s*',c):
                b=norm(b)
                if len(b)>3 and b not in out: out.append(b)
        return out
    track={'ت':'تنموي','ا':'اقتصادي'}[h[2]]
    lead=LEADV
    sup=SUPV
    progs.append(dict(code=f'{h[0]}-{h[1]}',p=h[0],n=h[1],track=track,name=norm(h[3]),
        wp=2 if h[4]>wp2_line else 1,cost=cost.group(1) if cost else '',
        goals=bullets(d['GOALS']),desc=norm(' '.join(dict.fromkeys(d['DESC']))),elements=bullets(d['ELEM']),lead=lead,support=sup))
json.dump(progs,open('programs.json','w'),ensure_ascii=False,indent=1)
import collections
print(len(progs),collections.Counter(p['p'] for p in progs))
for f in ['goals','desc','elements','lead','support','cost']:
    print(f,sum(1 for p in progs if not p[f]))
print(collections.Counter(p['wp'] for p in progs),collections.Counter(p['track'] for p in progs),collections.Counter(p['cost'] for p in progs))
print(json.dumps(progs[0],ensure_ascii=False,indent=1))
