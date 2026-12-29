"""產生 data/xuefu.json（學扶指標、先後關係、三個版本的單元、和 108 課綱不一樣的地方）：python -X utf8 scripts/build_xuefu.py

來源：31_學扶數學 的基本學習內容 PDF（指標名稱、要會的事、108 課綱原文）、edges_combined.txt（先後關係）、互動引導 catalog.js（白話名稱、連結）
人工核對的內容在 scripts/xuefu_g<年級>.py；加年級就新增一個檔並列進 GRADES。
任何一條引用原文不在那一頁、單元 ID 不存在、指標漏填，都會停下來不產生。
"""
import importlib, json, pathlib, re, subprocess, sys, unicodedata
import fitz
ROOT = pathlib.Path(__file__).resolve().parent.parent
XF = ROOT.parent.parent / '31_學扶數學'
GRADES = [4]
sys.path.insert(0, str(ROOT / 'scripts'))
FOOT = '著作財產權為教育部國民及學前教育署所有'
same = lambda s: re.sub('[\u2e80-\u2fdf\uf900-\ufaff]', lambda m: unicodedata.normalize('NFKC', m[0]), s)  # PDF 裡有長得一樣但編碼不同的字
RAW = [same(p.get_text()) for p in fitz.open(XF / '課綱/110年國民小學數學科基本學習內容(修).pdf')]
squash = lambda s: re.sub(r'\s+', '', s).replace(FOOT, '').replace('\uf02d', '－').replace('\uf0b4', '×')
PAGE = {i + 1: squash(t) for i, t in enumerate(RAW)}
nat = lambda c: ('NSRD'.index(c[0]), [int(x) for x in re.findall(r'\d+', c)])


def tables():
    """每個年級前面的總表：108 課綱原文、指標名稱"""
    cont, name, cur = {}, {}, None
    for p in range(4, 38):
        for line in RAW[p - 1].split('\n'):
            line = line.strip()
            a = re.match(r'([NSRD])-(\d)-(\d+)(?=\s|$)(.*)', line); b = re.match(r'([NSRD])C?-(\d)-(\d+)-(\d+)\s*(.*)', line)
            if b:
                code = f'{b[1]}C-{b[2]}-{b[3]}-{b[4]}'
                if code not in name: name[code] = b[5]; cur = (name, code); continue
            if a and f'{a[1]}-{a[2]}-{a[3]}' not in cont:
                code = f'{a[1]}-{a[2]}-{a[3]}'; cont[code] = a[4]; cur = (cont, code); continue
            if re.fullmatch(r'\d*|[主題編碼數與量空間形狀關係資料不確定性]|學習內容|基本學習內容|國小數學基本學習內容|國民小學.年級數學基本學習內容', line): continue
            if cur: cur[0][cur[1]] += line
    return cont, name


def goals():
    out = {}
    for p in range(40, len(RAW) + 1):
        for m in re.finditer(r'基本學習表現(.*?)(?=◎|基本學習內容[NSRD]C|$)', PAGE[p]):
            for x in re.finditer(r'([NSRD]C)P?-(\d-\d+)-(\d+)-(\d+)(.*?)(?=[NSRD]CP?-\d-\d+-\d|$)', m[1]):
                out.setdefault((p, f'{x[1]}-{x[2]}-{x[3]}'), []).append(x[5])
    return out


CONT, NAME = tables()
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
UNIT_IDS = {pub: {x['id'] for x in json.loads((ROOT / f'data/{f}.json').read_text('utf8'))} for pub, f in (('kangxuan', 'units'), ('hanlin', 'units_hanlin'), ('nani', 'units_nani'))}
G = goals(); bad = []; done = {}
for g in GRADES:
    m = importlib.import_module(f'xuefu_g{g}')
    want = [c for c in CODES if c[3] == str(g)]
    bad += [f'{c} 沒有填單元' for c in want if c not in m.UNITS] + [f'{c} 不是官方指標' for c in m.UNITS if c not in want]
    for c, us in m.UNITS.items():
        bad += [f'{c} {pub} 沒有單元' for pub in UNIT_IDS if not us[pub]] + [f'{c} 單元不存在 {x}' for pub in us for x in us[pub] if x['id'] not in UNIT_IDS[pub]]
    for d in m.DIFFS:
        if squash(d['quote']) not in PAGE[d['page']]: bad.append(f"原文不在第 {d['page']} 頁：{d['quote']}")
        for c in d['on']:
            if c not in m.UNITS: bad.append(f'差異掛到不存在的指標 {c}')
            if 'base' in d and squash(d['base']) not in squash(CONT[c.replace('C', '').rsplit('-', 1)[0]]): bad.append(f"108 課綱沒有這句：{d['base']}")
    for c in m.UNITS: done[c] = m

out = []
AREA = {'N': '數與量', 'S': '空間與形狀', 'R': '關係', 'D': '資料與不確定性'}
for c in CODES:
    k = re.sub('C', '', c).rsplit('-', 1)[0]; m = done.get(c); guide = GUIDE.get(c)
    title = (m and m.TITLES.get(c)) or (guide and guide['title'])
    name = squash(NAME.get(c, '')).rstrip('。')
    item = dict(id=c, publisher='xuefu', grade=int(c[3]), semester=0, unit_number=int(c.split('-')[-1]), domain=AREA[c[0]], title=title or name, official=name if m else '',
                indicators=[dict(code=k, text=squash(CONT.get(k, '')).replace('備註:', '備註：') if m else '')], prerequisites=pre.get(c, []), successors=suc.get(c, []), objectives=[], activities=[], tools=[],
                guide=guide['id'] if guide else '', done=bool(m))
    if m:
        hit = [(p, v) for (p, x), v in G.items() if x == c]
        hit = [h for h in hit if m.PAGES[0] <= h[0] <= m.PAGES[1]]
        # RC-4-3-1 的學習表現在文件裡誤印成 SCP-4-3-1，照頁碼分開
        if c.startswith('RC-4-3-'): hit = [(p, v) for (p, x), v in G.items() if x == 'S' + c[1:] and p > 260]
        elif c.startswith('SC-4-3-'): hit = [h for h in hit if h[0] < 260]
        if c in m.GOALS: hit = [m.GOALS[c]]; bad += [f'{c} 學習表現不在第 {hit[0][0]} 頁：{x}' for x in hit[0][1] if squash(x) not in PAGE[hit[0][0]]]
        if not hit or not name or not item['indicators'][0]['text']: bad.append(f'{c} 名稱、課綱原文或學習表現抓不到')
        else: item.update(page=hit[0][0] - 3, objectives=[x.rstrip('。') for x in hit[0][1]])
        for a, b in m.FIX.items(): item['objectives'] = [o.replace(a, b) for o in item['objectives']]
        item.update(units=m.UNITS[c], diffs=[dict(tag=d['tag'], text=d['text'], quote=d['quote'], page=d['page'] - 3, **({'base': d['base']} if 'base' in d else {}), key=i) for i, d in enumerate(m.DIFFS) if c in d['on']])
        if c in m.SAME: item['same'] = m.SAME[c]
    if not item['title']: bad.append(f'{c} 沒有名稱')
    out.append(item)
if bad: print('\n'.join(bad)); sys.exit('沒有產生檔案')
(ROOT / 'data/xuefu.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', 'utf8', newline='\n')
print(len(out), '個指標，已核對', len(done), '個；差異', sum(len(importlib.import_module(f'xuefu_g{g}').DIFFS) for g in GRADES), '條')
