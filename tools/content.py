# -*- coding: utf-8 -*-
# يبني data/plan.json من: الوثيقة الرئيسية (pages_f.json + policies) ومجلد البرامج (programs.json + vgoals.json)
import json, re, sys
sys.path.insert(0, '.')
from policies import cells

pages = json.load(open('pages_f.json'))
progs = json.load(open('programs.json'))
vgoals = json.load(open('vgoals.json'))

AXES = [
    dict(id=1, name='الإنسان والمجتمع', short='الإنسان', programs=52),
    dict(id=2, name='الاقتصاد والتنمية', short='الاقتصاد', programs=95),
    dict(id=3, name='البيئة المستدامة', short='البيئة', programs=21),
    dict(id=4, name='الحوكمة والأداء المؤسسي', short='الحوكمة', programs=22),
]
PRI = [
    (1, 1, 'التعليم والتعلم والبحث العلمي والقدرات الوطنية', 'التعليم', 96),
    (2, 1, 'الصحة', 'الصحة', 98),
    (3, 1, 'المواطنة والهوية والتراث والثقافة الوطنية', 'المواطنة والهوية', 100),
    (4, 1, 'الرفاه والحماية الاجتماعية', 'الرفاه والحماية', 102),
    (5, 2, 'القيادة والإدارة الاقتصادية', 'القيادة الاقتصادية', 104),
    (6, 2, 'التنويع الاقتصادي والاستدامة المالية', 'التنويع الاقتصادي', 106),
    (7, 2, 'سوق العمل والتشغيل', 'سوق العمل', 110),
    (8, 2, 'القطاع الخاص والاستثمار والتعاون الدولي', 'القطاع الخاص والاستثمار', 108),
    (9, 2, 'تنمية المحافظات والمدن المستدامة', 'تنمية المحافظات', 112),
    (10, 3, 'البيئة والموارد الطبيعية', 'البيئة والموارد', 114),
    (11, 4, 'التشريع والقضاء والرقابة', 'التشريع والقضاء', 116),
    (12, 4, 'حوكمة الجهاز الإداري للدولة والموارد والمشاريع', 'حوكمة الجهاز الإداري', 118),
]
# ترتيب الأولويات في الفصل السابع: 8 (القطاع الخاص) ص108 قبل 7 (سوق العمل) ص110

def tidy(s):
    s = re.sub(r'\s+', ' ', s).strip(' ،,')
    s = s.replace('ترسيخلال', 'ترسيخ الا').replace('المناخلال', 'المناخ الا').replace('وزارةلال', 'وزارة الا')
    s = s.replace('لإلحصاء', 'للإحصاء').replace('إقليم يا', 'إقليميا').replace('دول يا', 'دوليا').replace('محل يا', 'محليا')
    s = s.replace('مهن يا', 'مهنيا').replace('رسم يا', 'رسميا').replace('اجتما عيا', 'اجتماعيا').replace('سنو يا', 'سنويا')
    s = s.replace('عالم يا', 'عالميا').replace('أساس يا', 'أساسيا').replace('تدريج يا', 'تدريجيا').replace('وطن يا', 'وطنيا')
    s = s.replace('سلطنة ع مان', 'سلطنة عمان').replace('ع مان', 'عمان').replace('االقتصاد', 'الاقتصاد')
    for a, b in [('واإلقامة','والإقامة'),('اإلقامة','الإقامة'),('مجاالته','مجالاته'),('الساالت','السلالات'),('واإلحالل','والإحلال'),('الالمركزي','اللامركزي'),('مد ني','مدني'),('محفز ة','محفزة'),('مركز ا ','مركزا '),('مم كن','ممكن'),('متم كن','متمكن'),('فع لاة','فعالة'),('وإ طار','وإطار')]: s = s.replace(a, b)
    s = s.replace('وصواال', 'وصولا').replace('وصواالا', 'وصولا').replace('اتستهدف', 'تستهدف').replace('الإسامي', 'الإسلامي')
    s = re.sub(r'»\s*([^«»]+?)\s*«', r'«\1»', s)
    s = re.sub(r'\)\s*([^()]+?)\s*\(', r'(\1)', s) if s.count(')')>0 and s.find(')')<s.find('(') else s
    return s

priorities = []
for pid, ax, name, short, pg in PRI:
    t = pages[pg - 1]
    t = re.sub(r'^\s*\d+\s*', '', t)
    m = re.search(r'\d-\d-7\s*أولوية\s*' + re.escape(name), t)
    intro, goals_txt = (t[:m.start()], t[m.end():]) if m else (t, '')
    goals_txt = re.sub(r'\d-7\s*محور.*$|الأهداف الاستراتيجية للأولوية.*$', '', goals_txt, flags=re.S)
    goals_txt = goals_txt.replace('الأهداف الاستراتيجية للأولوية', '')
    pairs, left = cells(pg + 1)
    pol = []
    for a, b in pairs:
        pol.append(dict(t=tidy(a), d=tidy(b)))
    # بقايا أسطر قصيرة تُلحق بآخر وصف ينتهي بلا نقطة
    for l in left:
        for x in pol:
            if x['d'] and not x['d'].endswith('.'):
                x['d'] = tidy(x['d'] + ' ' + l); break
    codes = [p['code'] for p in progs if p['p'] == pid]
    priorities.append(dict(id=pid, axis=ax, name=name, short=short, page=pg, pages=[pg, pg + 1],
        intro=tidy(intro), narrative=tidy(goals_txt), policies=pol,
        goals=[g['id'] for g in vgoals if g['p'] == pid], programs=codes))

# صفحات البرامج في المجلد (من قوائم كل أولوية)
folder = open('folder_fixed.txt').read().replace('\r', '')
pg_of = {}
for m in re.finditer(r'\)\s*(\d+)\s*-\s*(\d+)\s*-\s*([تا])\s*\(\s*(.+?)\s+(\d{2,3})\s*$', folder, flags=re.M):
    a, b = int(m[1]), int(m[2])
    nm = m[4]
    pg_of.setdefault((a, b, nm[:25]), int(m[5]))
gid = {}
for g in vgoals:
    for c in g['programs']: gid.setdefault(c, []).append(g['id'])
out_progs = []
for p in progs:
    page = None
    for (a, b, nm), v in pg_of.items():
        if b == p['n'] and (a == p['p'] or nm[:12] == p['name'][:12]) and nm[:12] == p['name'][:12]:
            page = v; break
    page = page or {'3-10':53,'7-1':92,'7-3':94,'7-11':222}.get(p['code'])
    out_progs.append(dict(code=p['code'], p=p['p'], n=p['n'], name=tidy(p['name']), track=p['track'], wp=p['wp'],
        cost=p['cost'], leads=[tidy(x) for x in p['leads']], support=[tidy(x) for x in p['support']],
        goals=gid.get(p['code'], []), desc=tidy(p['desc']), elements=[tidy(e) for e in p['elements']], fpage=page))

# الأهداف الاستراتيجية الستة للخطة (ص19-24): المجالات تُستخرج من النص
PG = [(1, 'بناء اقتصاد متنوع ومستدام', 66, 19), (2, 'التحول التدريجي إلى اقتصاد منخفض الكربون وتعزيز الاستدامة البيئية', 20, 20),
      (3, 'تعزيز اللامركزية الاقتصادية للمحافظات', 34, 21), (4, 'رفع كفاءة سوق العمل والتشغيل', 21, 22),
      (5, 'تعزيز التنمية الاجتماعية المستدامة', 37, 23), (6, 'تعزيز الحوكمة والكفاءة المؤسسية', 44, 24)]
plan_goals = []
for i, name, n, pg in PG:
    t = pages[pg - 1]
    lead = re.split(r'ويرتكز هذا الهدف', t)[0]
    lead = re.sub(r'^\s*\d+\s*|الهدف الاستراتيجي \S+:\s*' + re.escape(name), '', lead)
    areas = []
    for m in re.finditer(r'•\s*([^:•\n]+):\s*([^•]+?)(?=•|الهدف الاستراتيجي|تتضمن الخطة|تشمل الخطة|يوجد في الخطة|$)', t, flags=re.S):
        areas.append(dict(t=tidy(m[1]), d=tidy(m[2])))
    plan_goals.append(dict(id=i, name=name, programs=n, page=pg, lead=tidy(lead), areas=areas))

json.dump(dict(priorities=priorities, programs=out_progs, vgoals=[dict(id=g['id'], p=g['p'], text=tidy(g['text']), programs=g['programs']) for g in vgoals],
               plan_goals=plan_goals, axes=AXES), open('built_core.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(priorities), len(out_progs), sum(1 for p in out_progs if p['fpage']), [len(x['policies']) for x in priorities])
for g in plan_goals: print(g['id'], len(g['areas']), g['lead'][:80])
