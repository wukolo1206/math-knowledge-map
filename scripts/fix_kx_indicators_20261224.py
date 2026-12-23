"""更正康軒課綱指標的既有錯誤（2026-12-24，老師同意）。可重跑。
python -X utf8 scripts/fix_kx_indicators_20261224.py
1. 三下 U1～U8 刪掉錯誤的學習表現（正確代碼已由 writeback_kx_activities_indicators.py 補上），U9 d-II-1 換回課綱原文。
2. 8 條學習內容文字（截斷或混到別條）換回課綱原文。
3. 考古題的錯誤代碼改成正確代碼；三下 U5 補教冊連結架構頁有列的 N-3-12（毫米），原有毫米考題才會留在該單元。"""
import json
from pathlib import Path
D = Path(__file__).resolve().parent.parent / 'data'
DROP = {'3d-u1-分數的加減': 'n-II-10', '3d-u2-除法': 'n-II-6', '3d-u3-尋找規律': 'a-II-1', '3d-u4-公斤和公克': 'm-II-3',
        '3d-u5-小數': 'n-II-11 m-II-2', '3d-u6-圓': 's-II-4 s-II-5', '3d-u7-乘法與除法': 'a-II-2', '3d-u8-時間': 'm-II-4 m-II-5'}
RETEXT = 'd-II-1 N-2-10 N-6-6 N-6-7 S-4-2 S-6-2 S-6-3 R-6-2 R-6-3'.split()
EXAM = {'m-II-2': 'n-II-9', 'm-II-3': 'n-II-9', 's-II-4': 's-II-3', 's-II-5': 's-II-3'}  # 用到的題目都是三年級長度、重量、圓
TEXT = {i['code']: i['text'] for v in ('hanlin', 'nani')
        for u in json.loads((D / f'units_{v}.json').read_text(encoding='utf-8')) for i in u['indicators']}
dump = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
def load(name):
    b = (D / name).read_bytes().decode('utf-8'); crlf = '\r\n' in b; b = b.replace('\r\n', '\n'); d = json.loads(b)
    assert dump(d) == b.rstrip('\n'), name + ' 無法無損重寫，停止'
    return d, crlf, b[len(b.rstrip('\n')):]
def save(name, d, crlf, tail):
    o = dump(d) + tail; (D / name).write_bytes((o.replace('\n', '\r\n') if crlf else o).encode('utf-8'))
U, *fu = load('units.json'); E, *fe = load('exam_questions.json'); n = [0, 0, 0]
for u in U:
    drop = DROP.get(u['id'], '').split(); keep = [i for i in u['indicators'] if i['code'] not in drop]
    n[0] += len(u['indicators']) - len(keep); u['indicators'] = keep
    for i in keep:
        if i['code'] in RETEXT and i['text'] != TEXT[i['code']]: i['text'] = TEXT[i['code']]; n[1] += 1
    if u['id'] == '3d-u5-小數' and all(i['code'] != 'N-3-12' for i in keep):
        k = [i['code'] for i in keep].index('N-3-11') + 1; keep.insert(k, {'code': 'N-3-12', 'text': TEXT['N-3-12']})
    assert any(i['code'][0].islower() for i in keep), u['id']
for q in E:
    new = list(dict.fromkeys(EXAM.get(c, c) for c in q['indicators'])); n[2] += new != q['indicators']; q['indicators'] = new
save('units.json', U, *fu); save('exam_questions.json', E, *fe)
print('刪錯誤代碼', n[0], '改文字', n[1], '改考題', n[2])
