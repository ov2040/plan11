# -*- coding: utf-8 -*-
# يبني data/alignment.json: مقارنة مستهدفات الخطة بمستهدفات الرؤية 2030 + لقطة احتياطية من بيانات المؤشرات + ملف الربط اليدوي
import json
I = json.load(open('/home/claude/vision-indicators/data/dataset.json'))
P = json.load(open('plan.json'))
T = {t['id']: t for t in P['tables']}
def row(tid, label):
    return next(r for r in T[tid]['rows'] if r[0] == label)
num = lambda s: float(str(s).replace(',', '').replace('(', '-').replace(')', ''))
t7 = lambda lab: row('t7', lab)  # 2026..2030, avg
gdp_c = t7('الناتج المحلي بالأسعار الجارية (مليون ر.ع)')
gdp_k = t7('الناتج المحلي بالأسعار الثابتة (مليون ر.ع)')
nonoil = t7('ناتج الأنشطة غير النفطية بالأسعار الثابتة (مليون ر.ع)')
exp_all = t7('صادرات السلع والخدمات إلى الناتج (%)')
exp_no = t7('الصادرات غير النفطية إلى الناتج (%)')
spend = row('t9', 'إجمالي الإنفاق العام')

def r1(x): return round(x, 1)
C = []
def cmp(code, plan2030, planavg, basis, how, pages, kind='direct', flag=None, note=''):
    C.append(dict(code=code, plan2030=plan2030, planavg=planavg, basis=basis, how=how, pages=pages, kind=kind, flag=flag, note=note))

cmp('U-22', num(t7('نمو الناتج بالأسعار الثابتة (%)')[5]), num(t7('نمو الناتج بالأسعار الثابتة (%)')[6]), 'avg',
    'متوسط نمو الناتج الحقيقي في الإطار الاقتصادي (جدول 7)', [73, 74],
    note='تذكر الخطة أن بلوغ 5% يتطلب نحو 15.6 مليار ر.ع استثمارات إضافية خلال سنوات الخطة (ص 74).')
cmp('U-25', r1(num(nonoil[5]) / num(gdp_k[5]) * 100), r1(num(nonoil[6]) / num(gdp_k[6]) * 100), '2030',
    'ناتج الأنشطة غير النفطية ÷ الناتج الإجمالي، بالأسعار الثابتة (جدول 7)', [73], kind='derived')
cmp('U-35', num(t7('مساهمة القطاع الخاص في الناتج (%)')[5]), num(t7('مساهمة القطاع الخاص في الناتج (%)')[6]), '2030',
    'مساهمة القطاع الخاص في الناتج (جدول 7)', [73])
cmp('U-38', num(t7('الاستثمار الخاص إلى الناتج (%)')[5]), num(t7('الاستثمار الخاص إلى الناتج (%)')[6]), '2030',
    'الاستثمار الخاص إلى الناتج (جدول 7)', [73])
cmp('U-37', num(t7('تدفقات الاستثمار الأجنبي المباشر إلى الناتج (%)')[5]), num(t7('تدفقات الاستثمار الأجنبي المباشر إلى الناتج (%)')[6]), '2030',
    'تدفقات الاستثمار الأجنبي المباشر إلى الناتج (جدول 7)', [73], flag='الخطة تقيس «التدفقات» والمؤشر يقيس «صافي التدفقات»؛ قد لا يكون الرقمان قابلين للمقارنة.')
cmp('U-28', r1(num(exp_no[5]) / num(exp_all[5]) * 100), r1(num(exp_no[6]) / num(exp_all[6]) * 100), '2030',
    'الصادرات غير النفطية ÷ صادرات السلع والخدمات (جدول 7)', [73], kind='derived',
    flag='المؤشر يستثني إعادة التصدير ويقيس الصادرات الوطنية، والخطة تذكر صادرات السلع والخدمات؛ يلزم تأكيد التعريف.')
cmp('U-29', r1(num(spend[5]) / num(gdp_c[5]) * 100), r1(sum(num(x) for x in spend[1:6]) / sum(num(x) for x in gdp_c[1:6]) * 100), '2030',
    'إجمالي الإنفاق العام (جدول 9) ÷ الناتج بالأسعار الجارية (جدول 7)', [73, 76], kind='derived')
cmp('U-30', num(t7('الدين العام إلى الناتج (%)')[5]), num(t7('الدين العام إلى الناتج (%)')[6]), '2030',
    'الدين العام إلى الناتج (جدول 7)', [73], note='مستهدف الرؤية سقف أعلى.')
cmp('U-42', 20.0, None, '2030', 'تذكر الخطة مستهدف الرؤية: 20% من إجمالي استهلاك الطاقة بحلول 2030', [53], kind='text')

# لقطة احتياطية من بيانات المؤشرات (تُستخدم فقط إن تعذّرت القراءة المباشرة)
inds = {i['code']: i for i in I['indicators']}
latest = {}
for r in I['readings']:
    if r[2] is None: continue
    if r[0] not in latest or r[1] > latest[r[0]][0]: latest[r[0]] = (r[1], r[2])
snap = {}
for i in I['indicators']:
    if i['set'] == 'محدث' and i['active'] == 'نعم':
        snap[i['code']] = dict(name=i['name'], priority=i['priority'], unit=i['unit'], dir=i['dir'], t30=i['t30'], base=i['base'],
                               last=latest.get(i['code']), owner=i['owner'])
# ربط يدوي: فارغ حتى يعتمده الفريق
links = dict(schema=dict(code='رمز المؤشر', goals='أهداف الرؤية (مثل 6.1)', programs='رموز البرامج (مثل 6-3)', type='مباشر | جزئي',
                         status='مقترح | معتمد', why='مبرر الربط', src='المصدر', by='من اعتمد', date='تاريخ الاعتماد'), items=[])
out = dict(built='2026-11-29', priorityAlias={'المواطنة والهوية والثقافة والقيم': 'المواطنة والهوية والتراث والثقافة الوطنية'},
           indicatorsUrl='../vision-indicators/', comparisons=C, snapshot=dict(date=I['meta'].get('built'), indicators=snap), links=links)
json.dump(out, open('/home/claude/plan11/data/alignment.json', 'w'), ensure_ascii=False, indent=1)
for c in C: print(c['code'], snap.get(c['code'], {}).get('t30'), c['plan2030'], c['planavg'], snap.get(c['code'], {}).get('last'))
