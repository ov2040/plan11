import json,sys,re,gzip,os; sys.path.insert(0,'.')
import fixar
from fixar import *
import spellchecker
main=json.load(open('clean.json'))
V=build_vocab(main)
for w in EXTRA: V[w]+=50
VM=dict(V)
for w in EXTRA: V[w]+=50
ar=json.load(gzip.open(os.path.dirname(spellchecker.__file__)+'/resources/ar.json.gz'))
for w,c in ar.items():
    w=re.sub('[ً-ْ]','',w)
    if c>=3: V[w]+=min(30,max(1,int(c**0.3)))
_orig=fixar.rule
def rule2(w):
    w=_orig(w)
    return re.sub(r'^(و)?لا?ل([اأإآ])',lambda m:(m.group(1) or '')+'لل'+m.group(2),w) if re.match(r'^(و)?ل[اأإآ]ل',w) else w
fixar.rule=rule2
AR=V  # الكل
def fw(w,V):
    if w in fixar.CACHE: return fixar.CACHE[w]
    if not re.search('ال|أل|إل|آل',w): return w
    if w=='اهلل': return 'الله'
    cs=fixar.candidates(w)
    sm=lambda c: fixar.score(c,VM)
    best=max(cs,key=lambda c:(sm(c),c==w))
    if sm(best)>0: r=best
    else:
        sf=lambda c: fixar.score(c,AR)-fixar.score(c,VM)
        bf=max(cs,key=lambda c:(sf(c),c==w))
        r=bf if (bf!=w and sf(bf)>5*max(1,sf(w))) else fixar.rule(w)
    fixar.CACHE[w]=r; return r
fixar.fix_word=fw
t=open('folder.txt').read()
ft=fix_text(t,V)
ft=re.sub(r'من خال\b','من خلال',ft)
open('folder_fixed.txt','w').write(ft)
for w in ['المالئم','القالع','الستبقاء','الكتشاف','العبا','خالل','الالزمة','األعمال','لالستثمار']: print(w,'→',fix_word(w,V))
