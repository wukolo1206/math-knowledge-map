"""python -X utf8 scripts/build_units_version.py hanlin|nani
由 ../數學學習地圖/<版本>對照/<版本>單元與連線_v0.1.json 產生 data/units_<代號>.json。
學習目標（改寫過，非教冊原文）與課本活動名稱取自 ../知識地圖工具/單元目標與活動/單元內容_<代號>.json。
公開網站不放教冊原文。不會改動 data/units.json。"""
import json, re, sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
PUB = sys.argv[1]
NAME, PREFIX = {'hanlin': ('翰林', 'hl-'), 'nani': ('南一', 'nn-')}[PUB]
SRC = BASE.parent / '數學學習地圖' / f'{NAME}對照' / f'{NAME}單元與連線_v0.1.json'
src = json.loads(SRC.read_text(encoding='utf-8'))
kx = json.loads((BASE / 'data' / 'units.json').read_text(encoding='utf-8'))
CONTENT = json.loads((BASE.parent / '知識地圖工具' / '單元目標與活動' / f'單元內容_{PUB}.json').read_text(encoding='utf-8'))
assert set(CONTENT) == {s['id'] for s in src['units']}
kx_dom = {u['id']: u['domain'] for u in kx}

# 領域：依翰林「學習地圖」的列；單元跨兩列時取第一個出現的列
DOMAIN = {
    '數': '1上1 1上3 1上8 1下4 1下6 2上1 2下1 2下10 3上1 3上8 3下4 3下5 4上1 4上4 4上9 4下1 4下8 5下1',
    '計算': '1上4 1上6 1上7 1下1 1下3 1下8 2上2 2上4 2上6 2上7 2上9 2下3 2下5 2下7 2下9 3上2 3上4 3上6 3下1 3下3 3下8 '
            '4上2 4上6 4上8 4下4 4下6 5上2 5上4 5上7 5上9 5下2 5下4 5下8 6上1 6上2 6上3 6上5 6下1',
    '量測': '1上2 1上9 1下2 1下7 2上3 2上5 2上8 2下2 2下6 2下8 3上3 3上7 3下2 3下6 4上5 4下9 5下5 5下6 5下7 6上4 6下3',
    '空間': '1上5 1下5 2上10 2下4 3上5 3下7 3下9 4上3 4上7 4下3 4下5 4下7 5上3 5上5 5上8 5上10 5下3 5下9 5下10 6上6 6上7 6下2 6下6',
    '關係': '3上9 4下2 4下10 5上6 6上8 6下5',
    '統計': '1下9 4上10 5上1 6下4',
}
dom = {}
for name, s in DOMAIN.items():
    for k in s.split():
        assert k not in dom, k
        dom[k] = name

def domain_of(s, key):
    # 南一手冊沒有全冊領域分類，沿用第一個對應康軒單元的領域
    return dom[key] if PUB == 'hanlin' else kx_dom[s['kx'][0]['id']]

# 課綱文字一律取自課綱 PDF 原文（units.json 有部分 n-II 文字與課綱不符，不沿用）
import fitz
_t = '\n'.join(p.get_text() for p in fitz.open(
    BASE.parent / '數學學習地圖' / '十二年國民基本教育課程綱要國民中小學暨普通型高級中等學校-數學領域.pdf'))
_CODE = re.compile(r'(?m)^([nsrdNSRD]-(?:[IV]+|\d)-\d+) *\n')

def std_text(code):
    for m in _CODE.finditer(_t):
        if m[1] != code:
            continue
        rest = _t[m.end():]
        if code[0].islower():
            nx = _CODE.search(rest)
            raw = rest[:nx.start()]
            raw = re.split(r'\n第.學習階段|\n\s*\n|\n關係（|\n空間|\n資料', raw)[0]
        else:
            raw = re.split(r' \n', rest, maxsplit=1)[0]
            if '：' not in raw:
                continue
        lines = [x.strip() for x in raw.split('\n') if x.strip()]
        keep = []
        for x in lines:  # PDF 文字層有重複疊字的行
            if keep and keep[-1].endswith(x):
                continue
            keep.append(x)
        return ''.join(keep)
    return ''

text = {c: std_text(c) for c in {c for s in src['units'] for c in s['codes']}}
# PDF 跨頁、跨欄而抽壞的兩條，人工對照課綱原文補正
text['N-5-4'] = ('異分母分數：用約分、擴分處理等值分數並做比較。用通分做異分母分數的加減。通分不鼓勵以分母直接相乘。'
                 '通分數字限（1）分母均為一位數；（2）一分母為另一分母的倍數，且兩數小於100；'
                 '（3）乘以2、3、4、5 就可以找到兩分母之公倍數（如12 與18）。')
text['S-4-1'] = text['N-4-10'].replace('同S-4-1', '同N-4-10')
assert not [c for c, t in text.items() if '備註' in t or '；；' in t or not t.endswith(('。', '）'))]

def hid(k):
    return PREFIX + k.replace('上', 'a-').replace('下', 'b-').replace('U', 'u')

units, by = [], {}
for s in src['units']:
    m = re.fullmatch(r'(\d)([上下])U(\d+)', s['id'])
    u = {
        'id': hid(s['id']), 'publisher': PUB, 'grade': int(m[1]), 'semester': 1 if m[2] == '上' else 2,
        'unit_number': int(m[3]), 'title': re.sub(r'(\d) 以內', r'\1以內', s['title']), 'domain': domain_of(s, m[1] + m[2] + m[3]),
        'objectives': CONTENT[s['id']]['objectives'], 'indicators': [{'code': c, 'text': text.get(c, '')} for c in s['codes']],
        'activities': CONTENT[s['id']]['activities'], 'prerequisites': [], 'successors': [], 'tools': [], 'notes': '',
        'kx': s['kx'], 'source': NAME + '115學年 ' + s['source'], 'corrections': [],
    }
    assert all(x['id'] in kx_dom for x in s['kx'])
    units.append(u)
    by[s['id']] = u
for e in src['edges']:
    if not e['use']:
        continue
    a, b = by[e['from']], by[e['to']]
    a['successors'].append(b['id'])
    b['prerequisites'].append(a['id'])
    for c in e.get('corrected', []):
        other = b if c['in'] == e['from'] else a
        by[c['in']]['corrections'].append({'side': c['side'], 'original': c['original'], 'to': other['id']})

# 概念銜接借用康軒；兩個概念在這個版本的先後和康軒相反時，記在 hide_relations，單元卡不顯示那一條
owner = {}
for k in kx:
    for c in k.get('concepts') or []:
        owner.setdefault(c['name'], set()).add(k['id'])
when = {}
for u in units:
    for x in u['kx']:
        when.setdefault(x['id'], []).append((u['grade'], u['semester'], u['unit_number']))
kx_by = {k['id']: k for k in kx}
for u in units:
    hide = []
    for x in u['kx']:
        for r in kx_by[x['id']].get('concept_relations') or []:
            f = [t for k in owner.get(r['from'], ()) for t in when.get(k, ())]
            t = [t for k in owner.get(r['to'], ()) for t in when.get(k, ())]
            pair = [r['from'], r['to']]
            if r['type'] in ('銜接', '後續', '先備') and f and t and min(f) > max(t) and pair not in hide:
                hide.append(pair)
    if hide:
        u['hide_relations'] = hide
out = BASE / 'data' / f'units_{PUB}.json'
out.write_text(json.dumps(units, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
print(len(units), '單元', sum(len(u['successors']) for u in units), '連線',
      '銜接順序相反不顯示', [(u['id'], r) for u in units for r in u.get('hide_relations', [])],
      '沒有活動名稱', [u['id'] for u in units if not u['activities']],
      '更正', sum(len(u['corrections']) for u in units),
      '缺課綱文字', sorted({i['code'] for u in units for i in u['indicators'] if not i['text']}))
