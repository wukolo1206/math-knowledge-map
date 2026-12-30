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

# 康軒一個單元在其他版本拆成兩個單元時，各單元只列自己有教的（依該版手冊的單元目標與活動名稱）。
# 結果寫進 kx 的 skip（不教的項目）；沒列在這裡的單元照舊全列。
# 格式：各版單元 → 康軒單元 → 有教的概念。名稱後加「?」＝手冊的目標與活動名稱沒寫到，仍列出並標「待確認」。
TEACH = {
    'hanlin': {
        '1下U5': {'1d-u3': '形狀大小一樣的圖形 排圖形'},
        '1下U9': {'1d-u3': '分類活動 做紀錄和統計表'},
        '2上U5': {'2u-u10': '容量直接比較 容量間接比較'},
        '2下U2': {'2u-u10': '重量直接比較 重量間接比較 重量遞移律'},
        '3上U1': {'3u-u1': '10000以內的數 使用錢幣表示大數 10000以內數的大小比較'},
        '3上U3': {'3u-u1': '整數數線'},
        '3上U4': {'3u-u4': '二位數乘以一位數 三位數乘以一位數 乘法估算'},
        '3下U1': {'3d-u2': '二位數除以一位數 三位數除以一位數'},
        '3下U3': {'3u-u4': '連乘的兩步驟問題', '3d-u2': '加與除的兩步驟問題 減與除的兩步驟問題'},
        '4上U2': {'4d-u1': '三四位數乘以三位數 末幾位為0的乘法'},  # 2026-12-24 對過 115 上課本，說明見 REMARK
        '4上U4': {'4u-u9': '假分數與帶分數 假分數與帶分數互換 假分數帶分數大小比較', '4d-u7': '分數數線'},
        '4上U6': {'4d-u1': '三四位數除以三位數 末幾位為0的除法'},
        '4上U8': {'4u-u8': '加減兩步驟併式 乘除兩步驟併式 加減與乘的併式 加減與除的併式'},
        '4下U2': {'4u-u8': '加減兩步驟併式 乘除兩步驟併式 加減與乘的併式 加減與除的併式 整數四則混合計算約定'},
        '4下U4': {'4u-u9': '假分數帶分數加法 假分數帶分數減法 分數的整數倍'},
        '5上U1': {'5d-u5': '折線圖'},
        '5上U2': {'5u-u2': '整除 因數', '5u-u3': '倍數 判別2、5、10的倍數'},
        '5上U3': {'5u-u5': '多邊形 三角形的邊長關係 三角形和四邊形的內角和'},
        '5上U4': {'5u-u2': '公因數和最大公因數', '5u-u3': '公倍數和最小公倍數'},
        '5上U7': {'5u-u4': '擴分 約分 通分 異分母分數大小比較'},
        '5上U9': {'5u-u4': '整數相除之分數表示', '5d-u2': '整數乘分數'},
        '5上U10': {'5u-u5': '扇形與圓心角'},
        '5下U1': {'5d-u5': '億以上的數 數的十進位結構'},
        '6上U8': {'6d-u5': '和差問題 組合問題'},
        '6下U3': {'6d-u2': '平均速率問題'},
        '6下U5': {'6d-u5': '年齡問題 雞兔問題', '6d-u2': '相離和相遇問題 追趕問題 流水問題'},  # 2026-12-30 對過 115 下課本：反方向、相向前進都在 5-1
    },
    'nani': {
        '1上U7': {'1u-u5': '堆疊與分類 認識平面圖形', '1d-u3': '排圖形 分類活動'},
        '1下U5': {'1u-u5': '做造型', '1d-u3': '形狀大小一樣的圖形 排圖形'},
        '1下U9': {'1d-u3': '分類活動 做紀錄和統計表'},
        '2上U5': {'2u-u10': '容量直接比較 容量間接比較'},
        '2下U6': {'2u-u10': '重量直接比較 重量間接比較 重量遞移律'},
        '3上U3': {'3u-u4': '二位數乘以一位數 三位數乘以一位數 乘法估算'},
        '3下U1': {'3d-u2': '二位數除以一位數 三位數除以一位數'},
        '3下U4': {'3u-u4': '連乘的兩步驟問題', '3d-u2': '加與除的兩步驟問題 減與除的兩步驟問題'},
        '4上U4': {'4u-u4': '四位數除以一位數 二位數除以二位數 三位數除以二位數'},
        '4上U6': {'4u-u9': '假分數與帶分數 假分數與帶分數互換', '4d-u7': '分數數線'},
        '4下U1': {'4u-u4': '四位數除以二位數'},
        '4下U3': {'4u-u9': '假分數帶分數大小比較 假分數帶分數加法 假分數帶分數減法 分數的整數倍'},
        '4下U8': {'4d-u7': '等值分數 簡單異分母分數大小比較 分數和小數互換'},  # 數線在 4上U6，異分母加減到 5上U6 才教
        '5上U1': {'5d-u5': '折線圖'},
        '5上U3': {'5u-u5': '多邊形 三角形的邊長關係 三角形和四邊形的內角和'},
        '5上U10': {'5u-u10': '面與面的關係 柱體和錐體的展開圖'},  # 只到正方體、長方體
        '5下U2': {'5d-u5': '億以上的數 數的十進位結構'},
        '5下U4': {'5u-u5': '扇形與圓心角'},
        '6上U4': {'6u-u6': '圓周長公式 認識圓周率', '6u-u7': '圓面積公式'},
        '6上U6': {'6u-u6': '扇形周長', '6u-u7': '扇形面積'},
        '6上U7': {'6d-u2': '平均速率問題 相離和相遇問題'},  # 2026-12-30 翻過 115 上課本 p103–105：手冊目標只寫「速率的應用」，課本有這兩種題目
        '6上U8': {'6d-u5': '組合問題'},
        '6下U5': {'6d-u5': '年齡問題 雞兔問題', '6d-u2': '追趕問題 流水問題'},
    },
}[PUB]
# 翻過課本確定沒有教的概念：這個版本哪個單元都不列。只看手冊不能寫進來（2026-12-30 平均速率、相離和相遇就是這樣寫錯的）
NOT_TAUGHT = {'hanlin': set(), 'nani': {'和差問題', '簡單異分母分數加減'}}[PUB]
_AS = ['假分數帶分數加法', '假分數帶分數減法']
_DIV3 = ['二位數除以一位數', '三位數除以一位數']
_OP, _DB = 'https://teacherwu.xdai.tw/order-of-ops/', 'https://teacherwu.xdai.tw/division/'
ABOUT = {  # 迷思 id、教具網址 → 跟哪些概念有關；ALL＝整個單元都適用
    'C-FRAC-TYPE-CLASSIFY': ['假分數與帶分數'], 'C-FRAC-UNIT-WHOLE': ['假分數與帶分數'],
    'C-FRAC-MIXED-CONVERT': ['假分數與帶分數互換'], 'C-FRAC-DENOM-OP': _AS,
    'https://teacherwu.xdai.tw/fraction/': 'ALL',
    'https://teacherwu.xdai.tw/fraction/act1.html': ['假分數與帶分數'],
    'https://teacherwu.xdai.tw/fraction/act2.html': ['假分數與帶分數互換', '假分數帶分數大小比較'],
    'https://teacherwu.xdai.tw/fraction/lab.html': ['假分數與帶分數', '假分數與帶分數互換'],
    'https://teacherwu.xdai.tw/fraction/act3.html': _AS, 'https://teacherwu.xdai.tw/fraction/act3-steps.html': _AS,
    'https://teacherwu.xdai.tw/fraction/calc.html': _AS, 'https://teacherwu.xdai.tw/fraction/bakery3d.html': _AS,
    'https://teacherwu.xdai.tw/fraction/act4.html': ['分數的整數倍'],
    'C-DIVISION-PLACE-VALUE-MISALIGN': _DIV3, '../happy-division/index.html': _DIV3, '../unit7-game/machine.html': _DIV3,
    'C-ARITH-ORDER-MULDIV': ['整數四則混合計算約定'], 'C-ARITH-ORDER-LEFT': ['乘除兩步驟併式', '整數四則混合計算約定'],
    'C-ARITH-ADDSUB-REGROUP': ['加減兩步驟併式'],
    _OP: 'ALL', _OP + 'explore1.html': ['加減兩步驟併式'], _OP + 'addsub.html': ['加減兩步驟併式'],
    _OP + 'explore2.html': ['乘除兩步驟併式'], _OP + 'muldiv.html': ['乘除兩步驟併式'],
    _OP + 'explore3.html': ['加減與乘的併式'], _OP + 'addmul.html': ['加減與乘的併式'],
    _OP + 'explore4.html': ['加減與除的併式'], _OP + 'factory4.html': ['加減與除的併式'], _OP + 'adddiv.html': ['加減與除的併式'],
    _OP + 'mixed.html': ['整數四則混合計算約定'],
    'C-DIV-QUOTIENT-PLACE': 'ALL', 'C-DIV-INVERSE-REMAINDER': 'ALL', 'C-DIV-QUOTIENT-ZERO': 'ALL', 'C-DIV-REMAINDER-NOT-LESS': 'ALL',
    'C-DIV-HALVE-ALL': 'ALL', 'C-DIV-REVERSED-SMALL': ['二位數除以二位數'],
    _DB: 'ALL', 'https://teacherwu.xdai.tw/wordproblem-4a-div/': 'ALL', _DB + 'act1.html': ['四位數除以一位數'],
    _DB + 'act2.html': ['二位數除以二位數'], _DB + 'act3.html': ['三位數除以二位數'], _DB + 'act4.html': ['四位數除以二位數'],
    'https://teacherwu.xdai.tw/solid/': 'ALL',
    '../equivalent-fractions/index.html': ['等值分數'], '../fraction-add-subtract/index.html': ['簡單異分母分數加減'],
}
kx_by = {k['id']: k for k in kx}
for uid, per in TEACH.items():
    full = {kid: next(k for k in kx_by if k.startswith(kid + '-')) for kid in per}
    assert set(full.values()) <= {x['id'] for x in by[uid]['kx']}, uid
    for x in by[uid]['kx']:
        kid = next((a for a, b in full.items() if b == x['id']), None)
        if kid is None:
            continue
        k, marks = kx_by[x['id']], per[kid].split()
        taught = [n.rstrip('?') for n in marks]
        assert set(taught) <= {c['name'] for c in k['concepts']}, (uid, x['id'])
        no = lambda key: ABOUT[key] != 'ALL' and not set(ABOUT[key]) & set(taught)
        x['skip'] = {'concepts': [c['name'] for c in k['concepts'] if c['name'] not in taught],
                     'misconceptions': [m['id'] for m in k['misconceptions'] if no(m['id'])],
                     'tools': [t['url'] for t in k['tools'] if no(t['url'])]}
        if any(n.endswith('?') for n in marks):
            x['skip']['unsure'] = [n.rstrip('?') for n in marks if n.endswith('?')]
# 同一個概念在這個版本教的範圍和康軒不同時，卡片上加的說明
REMARK = {'hanlin': {('4上U2', '三四位數乘以三位數'): '翰林課本教三位數乘以三位數的直式；四位數乘以三位數只看到末尾有 0 的題目。',
                     ('6下U5', '相離和相遇問題'): '翰林放在「追趕問題」這個活動裡：兩人反方向前進、面對面前進。'},
          'nani': {('6上U7', '平均速率問題'): '南一放在「速率的應用」這個活動裡（課本 p103）。',
                   ('6上U7', '相離和相遇問題'): '南一放在「速率的應用」這個活動裡（課本 p104–105），同方向、反方向、面對面前進都有。'}}[PUB]
for (uid, name), note in REMARK.items():
    hits = [x for x in by[uid]['kx'] if 'skip' in x and name in {c['name'] for c in kx_by[x['id']]['concepts']} - set(x['skip']['concepts'])]
    assert len(hits) == 1, (uid, name)
    hits[0]['skip'].setdefault('remarks', {})[name] = note
def skipped(x):
    return x.get('skip', {}).get('concepts', [])
# 康軒的每個概念，在這個版本至少要有一個單元列出來
for k in kx:
    hit = [x for u in units for x in u['kx'] if x['id'] == k['id']]
    assert not hit or all(any(c['name'] not in skipped(x) for x in hit) for c in k['concepts'] if c['name'] not in NOT_TAUGHT), k['id']

# 概念銜接借用康軒；兩個概念在這個版本的先後和康軒相反時，記在 hide_relations，單元卡不顯示那一條
when = {}
for u in units:
    for x in u['kx']:
        for c in kx_by[x['id']].get('concepts') or []:
            if c['name'] not in skipped(x):
                when.setdefault(c['name'], []).append((u['grade'], u['semester'], u['unit_number']))
for u in units:
    hide = []
    for x in u['kx']:
        for r in kx_by[x['id']].get('concept_relations') or []:
            f, t, me = when.get(r['from'], []), when.get(r['to'], []), (u['grade'], u['semester'], u['unit_number'])
            pair = [r['from'], r['to']]
            late = r['type'] in ('銜接', '後續', '先備') and f and t and min(f) > max(t)
            if 'skip' in x:
                own = {c['name'] for c in kx_by[x['id']]['concepts']} - set(skipped(x))
                if not own & {r['from'], r['to']}:
                    continue  # 兩端都不是這個單元教的，網頁本來就不列
            if 'skip' in x and f and t:  # 拆開的單元：以這張卡教的那個概念為準，另一個概念不能順序相反
                late = late or (r['from'] in skipped(x) and min(f) > me) or (r['to'] in skipped(x) and max(t) < me)
            late = late or bool({r['from'], r['to']} & NOT_TAUGHT)  # 這個版本沒教的概念，銜接也不列
            if late and pair not in hide:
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
