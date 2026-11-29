import re,json,itertools,collections
TAT='ـ'; HAR=re.compile('[ً-ْٰ]')
AR=re.compile(r'[ء-ي]+')
def base(s): return HAR.sub('',s.replace(TAT,''))
def build_vocab(texts):
    c=collections.Counter()
    for t in texts:
        for w in AR.findall(base(t)): c[w]+=1
    return c
PAIRS={'ال':'لا','أل':'لأ','إل':'لإ','آل':'لآ'}
PRE=('وال','بال','فال','كال','لل','ال','و','ب','ف','ك','ل')
def candidates(w):
    idx=[m.start() for m in re.finditer('(?=(ال|أل|إل|آل))',w)]
    idx=[i for i in idx if True][:6]
    outs=set()
    for r in range(len(idx)+1):
        for comb in itertools.combinations(idx,r):
            if any(b-a<2 for a,b in zip(comb,comb[1:])): continue
            s=list(w)
            for i in comb:
                s[i],s[i+1]=s[i+1],s[i]
            outs.add(''.join(s))
    return outs
def score(w,V):
    if w in V: return V[w]*10
    # strip prefixes
    for p in ('وال','بال','فال','كال','وب','ول','و','ب','ف','ك','ل','لل','ال'):
        if w.startswith(p) and w[len(p):] in V: return V[w[len(p):]]
    for s in ('ها','هم','ات','ية','ة','ي','ين','ون'):
        if w.endswith(s) and w[:-len(s)] in V: return V[w[:-len(s)]]*0.5
    return 0
def rule(w):
    # safe rules for unseen words
    w=re.sub(r'^(و|ب|ف|ك)?ا(ا|أ|إ|آ)ل',lambda m:(m.group(1) or '')+'ال'+m.group(2),w)
    return w
CACHE={}
def fix_word(w,V):
    if w in CACHE: return CACHE[w]
    if 'ال' not in w and 'أل' not in w and 'إل' not in w and 'آل' not in w: CACHE[w]=w; return w
    if w=='اهلل': return 'الله'
    cs=candidates(w)
    best=max(cs,key=lambda c:(score(c,V),c==w))
    if score(best,V)==0: best=rule(w)
    CACHE[w]=best; return best
def fix_text(t,V):
    t=base(t)
    t=t.replace('اهلل','الله')
    return AR.sub(lambda m:fix_word(m.group(0),V),t)
EXTRA='''السلامة سلامة وسلامة السلاسة وسلاسة سلاسة استغلال واستغلال الاستغلال الأخلاقية الأخلاق الإسلامي الإسلامية التدخلات تلائم ملازم الملاحق استصلاح واستصلاح علامة العلامة للحالات الحالات للأطفال للأحياء للاختصاصات للالتحاق للاستفادة للارتقاء للأعمال للاستثمار للاستدامة إصلاح الإصلاح علاج العلاج والعلاجية العلاجية المؤهلات خلال إطلاق الإطلاق انطلاق الانطلاق أخلاقيات اختلالات الاختلالات استقلالية الاستقلالية فلاتر بلاستيك البلاستيك تلاميذ ولاية ولايات الولايات ملاءمة صلاحيات الصلاحيات ملاك الملاك أملاك الأملاك إعلام الإعلام الإعلامي الإعلامية إعلامية إعلان الإعلان استهلاك الاستهلاك الاستهلاكية امتلاك تلاعب الفلاحين الملاحة ملاحة الملاحية بلاغات البلاغات علاقات العلاقات علاوة العلاوات تحلية التحلية اللازمة لازمة'''.split()
