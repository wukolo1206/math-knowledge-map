"""把康軒教冊（資料篇，114 學年度）「教學指導計畫」表的課本頁碼寫進 data/units.json 的 activities。
python -X utf8 scripts/writeback_kx_pages_20261230.py <kxmap.json> [--write]
只在活動名稱後面加「（課本 p6–8）」；已有頁碼的活動只核對、不改。可重跑。"""
import json, re, sys
from pathlib import Path
P = Path(__file__).resolve().parent.parent / 'data' / 'units.json'
raw = P.read_bytes().decode('utf-8'); U = json.loads(raw); M = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
key = lambda s: re.sub(r'[\W_]', '', re.sub(r'（(課本 )?p.*', '', s)).lower()
rng = lambda p: f'p{p[0]}' if len(p) == 1 else f'p{p[0]}–{p[-1]}'
add = same = 0
for u in U:
    acts = [a for a in M[u['id']]['acts'] if re.search('動[0-9]', a['lab'])]
    assert len(acts) == len(u['activities']), u['id']
    for i, (a, old) in enumerate(zip(acts, u['activities'])):
        assert key(a['name']) == key(old) and a['p'] == list(range(a['p'][0], a['p'][-1] + 1)), (u['id'], old)
        m = re.search(r'（(?:課本 )?(p[\d–]+)）', old)
        if m:
            same += 1; assert m[1] == rng(a['p']), (u['id'], old, a['p'])
        else:
            u['activities'][i] = f'{old}（課本 {rng(a["p"])}）'; add += 1
print('加上頁碼', add, '原本就有且相同', same)
if '--write' in sys.argv:
    new = json.dumps(U, ensure_ascii=False, indent=2) + ('\n' if raw.endswith('\n') else '')
    P.write_bytes(new.replace('\n', '\r\n').encode('utf-8') if '\r\n' in raw else new.encode('utf-8'))
