import fitz,glob,unicodedata,re,json,sys
sys.path.insert(0,'.')
from extract import fix_span
d=fitz.open(glob.glob('/mnt/user-data/uploads/c6d18d00*.pdf')[0])
H=re.compile('[ً-ْ]')
def blocks(pn):
    rd=d[pn-1].get_text("rawdict"); out=[]
    for b in rd['blocks']:
        lines=[];fonts=set();size=0
        for l in b.get('lines',[]):
            t=''.join(fix_span(s['chars']) for s in l['spans'])
            for s in l['spans']:
                if s['chars']: fonts.add(s['font']); size=max(size,s['size'])
            lines.append(t)
        t=H.sub('',unicodedata.normalize('NFKC',' '.join(lines)).replace('ـ',''))
        t=re.sub(r'\s+',' ',t).strip()
        if t: out.append(dict(bbox=[round(x) for x in b['bbox']],t=t,font=','.join(sorted(fonts)),size=round(size,1)))
    return out
if __name__=='__main__':
    for b in blocks(int(sys.argv[1])): print(b['bbox'],b['size'],b['font'][:40],'|',b['t'][:90])
