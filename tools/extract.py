import fitz,glob,unicodedata,json,sys
ALEFS='اأإآ'
def fix_span(chars):
    cs=[dict(c=c['c'],w=c['bbox'][2]-c['bbox'][0]) for c in chars]
    out=[];i=0
    while i<len(cs):
        a=cs[i]
        if i+1<len(cs) and a['c'] in ALEFS and abs(a['w'])<0.05 and cs[i+1]['c']=='ل':
            out.append('ل'+a['c']); i+=2; continue
        out.append(a['c']); i+=1
    return ''.join(out)
def page_text(p):
    rd=p.get_text("rawdict")
    lines=[]
    for b in rd['blocks']:
        bl=[]
        for l in b.get('lines',[]):
            t=''.join(fix_span(s['chars']) for s in l['spans'])
            bl.append(t)
        lines.append('\n'.join(bl))
    t='\n\n'.join(lines)
    t=unicodedata.normalize('NFKC',t).replace('ـ','')
    return t
if __name__=='__main__':
    d=fitz.open(sys.argv[1])
    pages=[page_text(p) for p in d]
    json.dump(pages,open(sys.argv[2],'w'),ensure_ascii=False)
