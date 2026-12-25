"""依康軒教冊「教材地位」修正單元先備（清單與頁碼見 docs/學扶指標關係比對_v0.1.md 的 2-1、2-5）。就地改 data/units.json，可重跑。"""
import json, pathlib
F = pathlib.Path(__file__).resolve().parent.parent / 'data/units.json'
ADD = [((1,2,3),(2,1,5)), ((1,1,5),(2,1,5)), ((1,2,1),(2,1,7)), ((1,2,6),(2,1,7)), ((2,1,6),(2,1,7)), ((3,1,2),(4,2,3)),
       ((4,1,2),(4,2,5)), ((5,1,2),(5,1,4)), ((5,1,3),(5,1,4)), ((3,2,4),(5,2,10)), ((4,2,6),(5,2,10)), ((3,2,4),(6,2,2)),
       ((4,1,8),(6,2,1))]  # 最後一條：教冊印「第七冊第六單元」，但說明寫兩步驟整數四則，應是第八單元
DEL = [((1,2,3),(2,1,4)), ((1,1,5),(2,1,4)),  # 放錯單元，應在 2上U5
       ((4,1,6),(6,2,1)), ((5,2,10),(6,2,6))]  # 教冊單元印錯；6下U6 的折線圖單元 5下U5 原本就有
d = json.loads(F.read_bytes().decode('utf-8')); U = {(u['grade'], u['semester'], u['unit_number']): u for u in d}
def put(l, x, on):
    if on and x not in l: l.append(x)
    if not on and x in l: l.remove(x)
for es, on in ((ADD, True), (DEL, False)):
    for a, b in es: put(U[b]['prerequisites'], U[a]['id'], on); put(U[a]['successors'], U[b]['id'], on)
I = {u['id']: u for u in d}
for u in d:
    assert len(set(u['prerequisites'])) == len(u['prerequisites'])
    for p in u['prerequisites']: assert u['id'] in I[p]['successors'], (p, u['id'])
    for s in u['successors']: assert u['id'] in I[s]['prerequisites'], (u['id'], s)
    for p in u['prerequisites']: assert (I[p]['grade'], I[p]['semester'], I[p]['unit_number']) < (u['grade'], u['semester'], u['unit_number']), (p, u['id'])
F.write_bytes(json.dumps(d, ensure_ascii=False, indent=2).replace('\n', '\r\n').encode('utf-8'))
print('先備', sum(len(u['prerequisites']) for u in d), '條')
