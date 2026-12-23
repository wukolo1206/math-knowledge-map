"""四上 U9 分數：核心概念由 1 個補成 6 個（2026-12-23，老師同意）。可重跑。
python -X utf8 scripts/writeback_g4a_u9.py
來源：教冊（資料篇）p87 教學計畫活動目標 1-1～5-3、p88 教學研究；課本 p116–128。
同時寫 ../數學學習地圖/data/ 的 concepts、relations、activity_concepts（概念表）與 data/units.json。"""
import csv, io, json
from pathlib import Path
BASE = Path(__file__).resolve().parent.parent
CSVD = BASE.parent / '數學學習地圖' / 'data'
DOC = '114(1)數學4上教冊(資料篇)'
MIX, CONV, CMP, ADD, SUB, MUL = ('C-FRACTION-IMPROPER-MIXED', 'C-FRACTION-IMPROPER-MIXED-CONVERT', 'C-FRACTION-IMPROPER-MIXED-COMPARE',
    'C-FRACTION-IMPROPER-MIXED-ADD', 'C-FRACTION-IMPROPER-MIXED-SUB', 'C-FRACTION-INTEGER-MULTIPLE')
CONCEPTS = [  # id, 名稱, 說明, 來源, 活動
    (MIX, '假分數與帶分數', '知道分數是幾個單位分數合起來的，能用假分數或帶分數表示等於或超過1的量，並分辨真分數、假分數和帶分數',
     '第九單元活動一目標1-1至1-4；課本p116–118', '01'),
    (CONV, '假分數與帶分數互換', '把整數或帶分數換成假分數，也能把假分數換成整數或帶分數', '第九單元活動二目標2-1至2-3；課本p119–120', '02'),
    (CMP, '假分數帶分數大小比較', '比較同分母的帶分數、假分數大小，形式不同時先換成同一種再比', '第九單元活動二目標3-1；課本p121', '02'),
    (ADD, '假分數帶分數加法', '解決同分母真分數、假分數與帶分數的加法問題，並說明解題過程', '第九單元活動三目標4-1；課本p122–123', '03'),
    (SUB, '假分數帶分數減法', '解決同分母分數的減法問題，包括整數減分數，以及分數部分不夠減時從整數拿1來換，並說明解題過程',
     '第九單元活動三目標4-2；課本p124–125', '03'),
]
RELS = [  # from id, to id, 類型, 說明
    ('C-FRACTION-SAME-DENOM-COMPARE', CMP, 'progression', '三上比較同分母真分數，四上擴展到假分數與帶分數'),
    ('C-FRACTION-SAME-DENOM-ADD', ADD, 'progression', '三下同分母分數加法，四上擴展到假分數與帶分數'),
    ('C-FRACTION-SAME-DENOM-SUB', SUB, 'progression', '三下同分母分數減法，四上擴展到假分數與帶分數'),
    (MIX, CONV, 'same_unit', '知道幾個單位分數合起來是1，才能做假分數與帶分數的互換'),
    (CONV, CMP, 'same_unit', '一個是假分數、一個是帶分數時，先換成同一種再比較'),
    (CONV, ADD, 'same_unit', '可先換成假分數或帶分數再相加，答案滿1時換成帶分數'),
    (CONV, SUB, 'same_unit', '不夠減時要把1換成分數，或全部換成假分數再減'),
]
TYPE = {'progression': '銜接', 'same_unit': '同單元'}

NL = {}
def load(name):
    raw = (CSVD / name).read_bytes().decode('utf-8-sig')
    n = raw.count('\r\n'); assert n in (0, raw.count('\n')), name + ' 換行混用，停止'
    NL[name] = '\r\n' if n else '\n'  # 照原檔換行寫回
    raw = raw.replace('\r\n', '\n'); assert raw.endswith('\n')
    return raw, list(csv.reader(io.StringIO(raw)))
def line(row): return ','.join('"' + c.replace('"', '""') + '"' for c in row)
def save(name, raw): (CSVD / name).write_bytes(('\ufeff' + raw.replace('\n', NL[name])).encode('utf-8'))
def append(raw, row): return raw if line(row) in raw.split('\n') else raw.rstrip('\n') + '\n' + line(row) + '\n'

# 概念表
raw, rows = load('concepts.csv')
new = {c[0]: [c[0], c[1], 'G4A-U9', '核心概念', c[2], DOC, c[3]] for c in CONCEPTS}
old = next(r for r in rows if r[0] == MIX)
assert raw.count(line(old)) == 1
raw = raw.replace(line(old), line(new[MIX]))  # 原本標成「後續概念」，所以沒進網站
have = {r[0] for r in rows}
for k, r in new.items():
    if k not in have: raw = append(raw, r)
save('concepts.csv', raw)
name = {r[0]: r[1] for r in csv.reader(io.StringIO(raw))}
raw, _ = load('relations.csv')
for f, t, ty, note in RELS: raw = append(raw, [f, t, ty, note, DOC])
save('relations.csv', raw)
raw, rows = load('activity_concepts.csv')
for c in CONCEPTS:
    if not any(r[0] == 'A-G4A-U9-' + c[4] and r[1] == c[0] for r in rows):
        raw = append(raw, ['A-G4A-U9-' + c[4], c[0], 'teaches', '活動' + '一二三四'[int(c[4]) - 1] + '：' + c[1]])
save('activity_concepts.csv', raw)

# 網站資料
P = BASE / 'data' / 'units.json'
b = P.read_bytes().decode('utf-8'); crlf = '\r\n' in b; b = b.replace('\r\n', '\n')
d = json.loads(b); dump = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
assert dump(d) == b.rstrip('\n'), '原檔無法無損重寫，停止'
tail = b[len(b.rstrip('\n')):]
u = next(x for x in d if x['id'] == '4u-u9-分數')
before = {x['id']: dump(x) for x in d if x is not u}; keep = {k: dump(v) for k, v in u.items() if k not in ('concepts', 'concept_relations', 'notes')}
mul = next(c for c in u['concepts'] if c['id'] == MUL)
u['concepts'] = [{'id': c[0], 'name': c[1], 'description': c[2], 'source_note': c[3]} for c in CONCEPTS] + [mul]
add = [{'from': name[f], 'to': name[t], 'type': TYPE[ty], 'note': n} for f, t, ty, n in RELS]
u['concept_relations'] = add + [r for r in u['concept_relations'] if r not in add]
u['notes'] = u['notes'].replace('（註：本單元 concepts 目前僅 1 筆，4 個活動只對應 1 個概念，資料偏薄待補。）', '')
assert before == {x['id']: dump(x) for x in d if x is not u} and all(dump(u[k]) == v for k, v in keep.items())
o = dump(d) + tail
P.write_bytes((o.replace('\n', '\r\n') if crlf else o).encode('utf-8'))
print('概念', [c['name'] for c in u['concepts']], '銜接', len(u['concept_relations']))
