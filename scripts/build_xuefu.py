"""產生 data/xuefu.json（學扶指標、先後關係、三個版本的單元、和 108 課綱不一樣的地方）：python -X utf8 scripts/build_xuefu.py

來源：31_學扶數學 的基本學習內容 PDF（指標名稱、要會的事、108 課綱原文）、edges_combined.txt（先後關係）、互動引導 catalog.js（白話名稱、連結）
人工核對的內容在 scripts/xuefu_g<年級>.py，單元裡的哪幾個活動在 scripts/xuefu_acts.py；加年級就新增一個檔並列進 GRADES。
任何一條引用原文不在那一頁、單元 ID 不存在、指標漏填，都會停下來不產生。
"""
import importlib, json, pathlib, re, subprocess, sys, unicodedata
import fitz
ROOT = pathlib.Path(__file__).resolve().parent.parent
XF = ROOT.parent.parent / '31_學扶數學'
GRADES = [1, 2, 3, 4, 5, 6]
sys.path.insert(0, str(ROOT / 'scripts'))
from xuefu_acts import ACTS
from xuefu_errors import HL, SAME_GUIDE
FOOT = '著作財產權為教育部國民及學前教育署所有'
same = lambda s: re.sub('[\u2e80-\u2fdf\uf900-\ufaff]', lambda m: unicodedata.normalize('NFKC', m[0]), s)  # PDF 裡有長得一樣但編碼不同的字
RAW = [same(p.get_text()) for p in fitz.open(XF / '課綱/110年國民小學數學科基本學習內容(修).pdf')]
squash = lambda s: re.sub(r'\s+', '', s).replace(FOOT, '').replace('\uf02d', '－').replace('\uf0b4', '×')
PAGE = {i + 1: squash(t) for i, t in enumerate(RAW)}
nat = lambda c: ('NSRD'.index(c[0]), [int(x) for x in re.findall(r'\d+', c)])


def errors(c, guide):
    """學生常犯的錯：教育部學扶教材的（讀互動引導的老師說明頁）＋翰林手冊補的（xuefu_errors.py）"""
    out = []
    for g in SAME_GUIDE.get(c, [guide] if guide else []):
        t = next((XF / '互動引導').glob(f'g*/{g}/teacher.html')).read_text('utf8')
        m = re.search(r'學生容易卡住的地方</b></p><ul>(.*?)</ul>', t, re.S)
        for li in re.findall(r'<li>(.*?)</li>', m[1], re.S) if m else []:
            s = re.search(r'<small>（教師版(第.*?頁)）</small>', li); x = re.sub(r'<[^>]+>', '', re.sub(r'<small>.*?</small>', '', li, flags=re.S)).strip()
            a, _, b = x.partition('：'); out.append(dict(e=a.rstrip('。'), h=b.strip(), s='教育部學扶教材' + (s[1] if s else '')))
    return out + [dict(e=e, h=h + '。' if h else '', s=f'翰林 {v} 手冊第 {p} 頁') for x, e, h, v, p in HL if x == c]


def tables():
    """每個年級前面的總表：108 課綱原文、指標名稱"""
    cont, name, cur = {}, {}, None
    for p in range(4, 38):
        for line in RAW[p - 1].split('\n'):
            line = line.strip()
            a = re.match(r'(?:狀 )?([NSRD])-(\d)-(\d+)(?=\s|$)(.*)', line); b = re.match(r'([NSRD])C?-(\d)-(\d+)-(\d+)\s*(.*)', line)
            if b:
                code = f'{b[1]}C-{b[2]}-{b[3]}-{b[4]}'
                if code not in name: name[code] = b[5]; cur = (name, code); continue
            if a and f'{a[1]}-{a[2]}-{a[3]}' not in cont:
                code = f'{a[1]}-{a[2]}-{a[3]}'; cont[code] = a[4]; cur = (cont, code); continue
            if re.fullmatch(r'\d*|[主題編碼數與量空間形狀關係資料不確定性]|學習內容|基本學習內容|國小數學基本學習內容|國民小學.年級數學基本學習內容', line): continue
            if cur: cur[0][cur[1]] += line
    return cont, name


def goals():
    """每個指標的學習表現：文件裡有不少編碼印錯，前綴對不上時歸給同一頁唯一的指標，或接在前一條後面"""
    out = {}
    for p in range(37, len(RAW) + 1):
        for m in re.finditer(r'基本學習表現(.*?)(?=◎|基本學習內容[NSRD]C|$)', PAGE[p]):
            head = PAGE[p][:m.start()]; head = head[head.rfind('基本學習內容'):] if '基本學習內容' in head else head
            cand = [c for c in re.findall(r'[NSRD]C-\d-\d+-\d', head)]; last = cand[0] if cand else None
            for x in re.finditer(r'(?<![NSRD])([NSRD]C)P?-(\d-\d+)-(\d+)(?:-(\d+))?(?!\d)(.*?)(?=[NSRD]CP?-\d-\d+-\d|[NSRD]-\d-\d|$)', m[1]):
                c = f'{x[1]}-{x[2]}-{x[3]}'
                c = next((y for y in cand if y[1:] == c[1:]), c)
                ok = c in cand or not cand or (c in NAME and c.rsplit('-', 1)[0] in [y.rsplit('-', 1)[0] for y in cand])
                c = c if ok else cand[0] if len(cand) == 1 else last
                out.setdefault((p, c), []).append(x[5]); last = c
    return out


CONT, NAME = tables()
# 分數抽成文字會不見或黏在一起、總表印錯的字：照說明頁的畫面改（單元格裡的原文不動）
for k, a, b in (('N-5-5', '成立備註', '成立。備註'), ('N-5-5', '「的」和「倍」', '「的 1/2」和「1/2 倍」'), ('N-5-16', '15分是14時（1560=14）；15時是12分（60×15=12）', '15分是 1/4 時（15/60＝1/4）；1/5 時是12分（60×1/5＝12）'),
                ('N-6-8', '弟弟身高為45', '弟弟身高為 4/5'), ('N-6-8', '哥哥身高為54', '哥哥身高為 5/4'), ('S-5-3', '的扇形是圓', '的扇形是 1/4 圓'), ('S-5-3', '能畫出圓、圓等', '能畫出 1/3 圓、1/6 圓等'),
                ('N-2-10', '教學線連續量', '教學限連續量'), ('R-5-1', 'R-5-1三步驟', '三步驟')):
    CONT[k] = squash(CONT[k]); assert a in CONT[k], (k, CONT[k]); CONT[k] = CONT[k].replace(a, b)
catalog = json.loads(subprocess.run(['node', '-e', "globalThis.window=globalThis;(0,eval)(require('fs').readFileSync(process.argv[1],'utf8'));console.log(JSON.stringify(CATALOG.map(c=>({id:c.id,code:c.code,also:c.also,title:c.title}))))",
                                     str(XF / '互動引導/shared/catalog.js')], capture_output=True, encoding='utf8', check=True).stdout)
GUIDE = {}  # 指標 → 互動引導單元；'NC-1-2-1、2' 這種合在一起寫的拆開
for c in catalog:
    last = ''
    for x in (c['code'] + ('、' + c['also'] if c.get('also') else '')).split('、'):
        last = x if x[0].isalpha() else last.rsplit('-', 1)[0] + '-' + x
        GUIDE.setdefault(last, c)

pre, suc = {}, {}
EDGES = [tuple(l.split(' --> ')) for l in (XF / '知識圖譜資料/edges_combined.txt').read_text('utf8').split('\n') if ' --> ' in l]
EDGES = [(a.strip(), b.strip()) for a, b in EDGES if a[3] < '7' and b.strip()[3] < '7']
CODES = sorted({c for e in EDGES for c in e} | {c for c in GUIDE if c.count('-') == 3} | set(NAME), key=nat)
for a, b in EDGES: pre.setdefault(b, []).append(a); suc.setdefault(a, []).append(b)
ACT_N = {pub: {x['id']: len(x['activities']) for x in json.loads((ROOT / f'data/{f}.json').read_text('utf8'))} for pub, f in (('kangxuan', 'units'), ('hanlin', 'units_hanlin'), ('nani', 'units_nani'))}
UNIT_IDS = {pub: set(x) for pub, x in ACT_N.items()}


def with_acts(c, units):  # 每個單元加上 acts：教這個指標的活動序號（xuefu_acts.py）
    out = {}
    for (pub, us), line in zip(units.items(), ACTS.get(c, ('', '', ''))):
        want = dict(x.split(':') for x in line.split())
        out[pub] = []
        for x in us:
            key = re.sub(r'^(hl|nn)-', '', re.match(r'(?:hl-|nn-)?\d[abud]-u\d+', x['id'])[0])
            v = want.pop(key, None)
            acts = [int(n) for n in v.split(',')] if v and v != '-' else []
            if v is None: bad.append(f'{c} {pub} {key} 沒有填活動')
            if v == '-' and not x.get('note'): bad.append(f'{c} {pub} {key} 沒有活動，要寫說明')
            if acts != sorted(set(acts)) or (acts and not 1 <= acts[0] <= acts[-1] <= ACT_N[pub][x['id']]): bad.append(f'{c} {pub} {key} 活動序號不對：{v}')
            out[pub].append(dict(x, acts=acts))
        bad.extend(f'{c} {pub} 填了多的單元 {k}' for k in want)
    return out
kind = lambda c: c.replace('C', '').rsplit('-', 1)[0]  # NC-4-1-1 → N-4-1
G = goals(); bad = []; done = {}; gaps = []
for g in GRADES:
    m = importlib.import_module(f'xuefu_g{g}')
    want = [c for c in CODES if c[3] == str(g)]
    bad += [f'{c} 沒有填單元' for c in want if c not in m.UNITS] + [f'{c} 不是官方指標' for c in m.UNITS if c not in want]
    for c, us in m.UNITS.items():
        bad += [f'{c} {pub} 沒有單元' for pub in UNIT_IDS if not us[pub]] + [f'{c} 單元不存在 {x}' for pub in us for x in us[pub] if x['id'] not in UNIT_IDS[pub] and not (x['id'] == '' and '待確認' in x['note'])]
    for d in m.DIFFS:
        if squash(d['quote']) not in PAGE[d['page']]: bad.append(f"原文不在第 {d['page']} 頁：{d['quote']}")
        for c in d['on']:
            if c not in m.UNITS: bad.append(f'差異掛到不存在的指標 {c}')
        if 'base' in d and not any(squash(d['base']) in squash(CONT[kind(c)]) for c in d['on']): bad.append(f"108 課綱沒有這句：{d['base']}")
    for d in getattr(m, 'GAPS', []):
        if squash(d['quote']) not in PAGE[d['page']]: bad.append(f"原文不在第 {d['page']} 頁：{d['quote']}")
        if squash(d['base']) not in squash(CONT[d['code']]): bad.append(f"108 課綱沒有這句：{d['base']}")
        bad += [f"{d['code']} 單元不存在 {x}" for pub in UNIT_IDS for x in d['units'][pub] if x['id'] not in UNIT_IDS[pub]]
        gaps.append(dict(id=d['code'], grade=g, tag='不做', text=d['text'], quote=d['quote'], page=d['page'] - 3, base=d['base'], units=d['units']))
    bad += [f'{c} 官方名稱不在文件裡' for c, v in getattr(m, 'OFFICIAL', {}).items() if not any(squash(v) in t for t in PAGE.values())]
    for c in m.UNITS: done[c] = m

out = []
AREA = {'N': '數與量', 'S': '空間與形狀', 'R': '關係', 'D': '資料與不確定性'}
for c in CODES:
    k = kind(c); m = done.get(c); guide = GUIDE.get(c)
    title = (m and m.TITLES.get(c)) or (guide and guide['title'])
    name = squash(m and getattr(m, 'OFFICIAL', {}).get(c) or NAME.get(c, '')).rstrip('。')
    item = dict(id=c, publisher='xuefu', grade=int(c[3]), semester=0, unit_number=int(c.split('-')[-1]), domain=AREA[c[0]], title=title or name, official=name if m else '',
                indicators=[dict(code=k, text=re.sub(r'\s*\n\s*', '', CONT[k] if ' 1/' in CONT.get(k, '') else squash(CONT.get(k, ''))).replace('備註:', '備註：') if m else '')], prerequisites=pre.get(c, []), successors=suc.get(c, []), objectives=[], activities=[], tools=[],
                guide=guide['id'] if guide else '', done=bool(m))
    if m:
        hit = [(p, v) for (p, x), v in G.items() if x == c]
        hit = [h for h in hit if m.PAGES[0] <= h[0] <= m.PAGES[1]]
        if c in m.GOALS: hit = [m.GOALS[c]]; bad += [f'{c} 學習表現不在第 {hit[0][0]} 頁：{x}' for x in hit[0][1] if squash(x) not in PAGE[hit[0][0]]]
        if not hit or not name or not item['indicators'][0]['text']: bad.append(f'{c} 名稱、課綱原文或學習表現抓不到')
        else: item.update(page=hit[0][0] - 3, objectives=[x.rstrip('。') for x in hit[0][1]])
        for a, b in m.FIX.items(): item['objectives'] = [o.replace(a, b) for o in item['objectives']]
        item.update(units=with_acts(c, m.UNITS[c]), diffs=[dict(tag=d['tag'], text=d['text'], quote=d['quote'], page=d['page'] - 3, **({'base': d['base']} if 'base' in d else {}), key=i) for i, d in enumerate(m.DIFFS) if c in d['on']])
        item['errors'] = errors(c, item['guide'])
        if c in m.SAME: item['same'] = m.SAME[c]
    if not item['title']: bad.append(f'{c} 沒有名稱')
    out.append(item)
bad += [f'xuefu_errors.py 有不存在的指標 {x[0]}' for x in HL if x[0] not in done]
bad += [f'xuefu_acts.py 有不存在的指標 {c}' for c in ACTS if c not in done]
used = {x['id'] for i in out + gaps if i.get('units') for us in i['units'].values() for x in us}
for f in ('units', 'units_hanlin', 'units_nani'):  # 課本每個單元都要有學扶指標，或寫明學扶不做
    bad += [f"單元沒有對應的學扶指標：{x['id']}" for x in json.loads((ROOT / f'data/{f}.json').read_text('utf8')) if x['grade'] in GRADES and x['id'] not in used]
if bad: print('\n'.join(bad)); sys.exit('沒有產生檔案')
(ROOT / 'data/xuefu.json').write_text(json.dumps(dict(items=out, gaps=gaps), ensure_ascii=False, indent=1) + '\n', 'utf8', newline='\n')
print(len(out), '個指標，已核對', len(done), '個；學扶不做的課綱', len(gaps), '條；差異', sum(len(importlib.import_module(f'xuefu_g{g}').DIFFS) for g in GRADES), '條')
