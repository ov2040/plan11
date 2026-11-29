import json,re
p=json.load(open('programs.json'))
FIXW={'لإلحصاء':'للإحصاء','لألعمال':'للأعمال','خا ل':'خلال','إطاق':'إطلاق','حمات':'حملات','لأخلاقيات':'لأخلاقيات','وزارة التراث السياحة':'وزارة التراث والسياحة','الع مانية':'العمانية','دلي ا':'دليلا','الإنتاج ية':'الإنتاجية','مم كن':'ممكن','متم كن':'متمكن'}
def fx(s):
    for a,b in FIXW.items(): s=s.replace(a,b)
    s=re.sub(r'\bخال\b','خلال',s)
    return re.sub(r'\s+',' ',s).strip()
for x in p:
    sup=[];extra=[]
    for s in x['support']:
        if '•' in s:
            parts=[q.strip() for q in s.split('•')]
            sup.append(parts[0]); extra+= [q for q in parts[1:] if q]
            continue
        sup.append(s)
    clean=[]
    for s in sup:
        s=re.split(r'\s(أولوية |مرتفع|منخفض|متوسط|البرامج الاستراتيجية)',s)[0]
        s=re.sub(r'^\d+\s*|\s*\d+$','',s); s=re.sub(r'\d{2,3}(?=\D)','',s)
        if len(s)<3 or re.match(r'^[\d()\s]+$',s): continue
        # split glued entities
        for q in re.split(r'\s(?=(?:وزارة|الأمانة العامة|غرفة|هيئة|الهيئة|جهاز|المركز|الأكاديمية|جامعة|شرطة|بلدية|المجلس|مجلس|البنك|صندوق|اللجنة)\s)',s):
            q=fx(q)
            if q and q not in clean and '(' not in q and ')' not in q and not re.search(r'\d',q) and len(q)<75: clean.append(q)
    x['support']=clean
    if extra: x['elements']+= [fx(e) for e in extra]
    x['lead']=fx(x['lead'])
    leads=re.split(r'\s(?=(?:وزارة|هيئة|الهيئة|جهاز)\s)',x['lead'])
    x['leads']=[l.strip() for l in leads if l.strip()]
    for k in ('goals','elements'): x[k]=[fx(e) for e in x[k]]
    x['desc']=fx(x['desc']); x['name']=fx(x['name'])
json.dump(p,open('programs.json','w'),ensure_ascii=False,indent=1)
for c in ['5-5','12-7','12-9','6-15','5-2']:
    x=next(y for y in p if y['code']==c); print(c,x['leads'],x['support'],len(x['elements']))
