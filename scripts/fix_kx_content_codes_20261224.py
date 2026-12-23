"""康軒 23 個單元的學習內容代碼依教冊更正（2026-12-24，老師同意）。可重跑。
python -X utf8 scripts/fix_kx_content_codes_20261224.py
依據：教冊資料篇「連結架構」頁、「教學計畫」頁的學習內容條目，加上書末「課程綱要內容對照表」。
只在「備註」裡提到的代碼不算（3上U7 的 N-2-9、5下U2 的 N-5-10、5下U8 的 N-6-8 因此不加）。
2上U4 的 N-2-2、6下U2 的 N-6-9／R-6-4：單元頁有列、書末表沒列，老師決定以單元頁為準。"""
import json
from pathlib import Path
D = Path(__file__).resolve().parent.parent / 'data'
ADD = {'1u-u7': 'N-1-2', '1u-u8': 'N-1-2', '1d-u2': 'N-1-2', '1d-u4': 'N-1-2', '2u-u1': 'N-2-1', '2d-u1': 'N-2-1',
       '2u-u4': 'N-2-2 N-2-3', '2d-u2': 'N-2-2 N-2-3 N-2-4', '2d-u9': 'N-2-7', '6u-u3': 'R-6-4', '6d-u2': 'N-6-9 R-6-4', '6d-u5': 'R-6-4'}
DROP = {'1u-u2': 'S-1-2', '2d-u3': 'S-2-3', '3d-u3': 'R-3-1', '3d-u5': 'N-3-11', '4u-u6': 'S-4-2', '4d-u2': 'S-4-2', '4d-u4': 'R-4-2',
        '4d-u9': 'N-4-12', '6u-u9': 'N-6-9', '6d-u1': 'N-6-2', '6d-u3': 'S-6-3', '6d-u5': 'R-6-1'}
TEXT = {i['code']: i['text'] for v in ('hanlin', 'nani')
        for u in json.loads((D / f'units_{v}.json').read_text(encoding='utf-8')) for i in u['indicators']}
P = D / 'units.json'
b = P.read_bytes().decode('utf-8'); crlf = '\r\n' in b; b = b.replace('\r\n', '\n'); U = json.loads(b)
dump = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
assert dump(U) == b.rstrip('\n'), '無法無損重寫，停止'
tail = b[len(b.rstrip('\n')):]; na = nd = 0; seen = set()
def order(i):  # 學習內容在前（N S R D、再依號碼），學習表現維持原順序在後
    c = i['code']; return (0, 'NSRD'.index(c[0]), [int(x) for x in c.split('-')[1:]]) if c[0].isupper() else (1, 0, [])
for u in U:
    k = '-'.join(u['id'].split('-')[:2]); a = ADD.get(k, '').split(); r = DROP.get(k, '').split()
    if not a and not r: continue
    seen.add(k); have = {i['code'] for i in u['indicators']}
    new = [i for i in u['indicators'] if i['code'] not in r]; nd += len(u['indicators']) - len(new)
    for c in a:
        if c not in have: new.append({'code': c, 'text': TEXT[c]}); na += 1
    u['indicators'] = sorted(new, key=order)
    assert u['indicators'][0]['code'][0].isupper()
assert seen == set(ADD) | set(DROP) and len(seen) == 23
o = dump(U) + tail; P.write_bytes((o.replace('\n', '\r\n') if crlf else o).encode('utf-8'))
print('補', na, '拿掉', nd)
