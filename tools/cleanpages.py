import json,re
p=json.load(open('pages_c.json'))
def f(t):
    t=re.sub(r'االا\b','لا',t); t=t.replace('خ الا','خلال').replace('خ اال','خلال')
    t=re.sub(r'(\S) اا(\S*)',r'\1لا\2',t)
    t=re.sub(r'�(\S) ',r'\1',t); t=t.replace('�','')
    t=re.sub(r'م\)\s*(\d{4})\s*[-–]\s*(\d{4})\(',r'(\2 - \1م)',t)
    t=t.replace('اهلل','الله').replace('االقتصاد','الاقتصاد')
    return t
p=[f(x) for x in p]
json.dump(p,open('pages_f.json','w'),ensure_ascii=False)
