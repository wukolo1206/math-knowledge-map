"""康軒 111 單元：補課本活動名稱（只填原本空白的）與學習表現（只加缺的，不改不刪既有項目）。2026-12-24，老師同意。可重跑。
python -X utf8 scripts/writeback_kx_activities_indicators.py
活動來源：../數學學習地圖/data/activities.csv（已與 12 冊教冊資料篇「教學計畫」頁逐單元核對）。
學習表現代碼來源：教冊資料篇各單元「連結架構」頁（下表數字是 PDF 頁次）；文字取課綱原文（沿用 units_hanlin／units_nani 已抽好的）。"""
import csv, json, re
from pathlib import Path
BASE = Path(__file__).resolve().parent.parent
PERF = {  # 單元: (教冊 PDF 頁次, 學習表現代碼)
    '1u-u1-10-以內的數': (28, 'n-I-1'),
    '1u-u2-比長短': (39, 'n-I-7'),
    '1u-u3-排順序-比多少': (49, 'n-I-1'),
    '1u-u4-分與合': (57, 'n-I-2'),
    '1u-u5-方盒-圓罐-球': (69, 's-I-1'),
    '1u-u6-30-以內的數': (77, 'n-I-1'),
    '1u-u7-10-以內的加法': (84, 'n-I-2 r-I-1'),
    '1u-u8-10-以內的減法': (91, 'n-I-2 r-I-1'),
    '1u-u9-幾點鐘': (98, 'n-I-9'),
    '1d-u1-50-以內的數': (27, 'n-I-1'),
    '1d-u2-18-以內的加法': (34, 'n-I-2 r-I-1 r-I-2'),
    '1d-u3-圖形與分類': (43, 's-I-1 d-I-1'),
    '1d-u4-18-以內的減法': (50, 'n-I-2 r-I-1'),
    '1d-u5-有多長': (59, 'n-I-7'),
    '1d-u6-100-以內的數': (70, 'n-I-1'),
    '1d-u7-認識錢幣': (77, 'n-I-3'),
    '1d-u8-二位數的加減': (84, 'n-I-2 r-I-1'),
    '1d-u9-幾月幾日星期幾': (91, 'n-I-9'),
    '2u-u1-200-以內的數': (25, 'n-I-1 n-I-3 r-I-1'),
    '2u-u2-二位數的直式加減': (33, 'n-I-2 n-I-3'),
    '2u-u3-量長度': (42, 'n-I-7'),
    '2u-u4-加減關係與應用': (56, 'n-I-2 n-I-3 r-I-3'),
    '2u-u5-面積的大小比較': (65, 'n-I-8'),
    '2u-u6-兩步驟的加減': (72, 'n-I-5 r-I-2'),
    '2u-u7-2-5-4-8-的乘法': (79, 'n-I-4 r-I-1'),
    '2u-u8-幾時幾分': (86, 'n-I-9'),
    '2u-u9-3-6-9-7-的乘法': (93, 'n-I-4'),
    '2u-u10-容量與重量': (105, 'n-I-8 r-I-1'),
    '2d-u1-1000-以內的數': (26, 'n-I-1 n-I-3 r-I-1'),
    '2d-u2-三位數的加減': (33, 'n-I-2 n-I-3 r-I-3'),
    '2d-u3-平面圖形': (45, 'n-I-7 s-I-1'),
    '2d-u4-年-月-日': (55, 'n-I-9'),
    '2d-u5-乘法': (63, 'n-I-4'),
    '2d-u6-兩步驟應用問題': (72, 'n-I-5'),
    '2d-u7-公尺和公分': (84, 'n-I-7'),
    '2d-u8-分類與立體形體': (95, 'd-I-1 s-I-1'),
    '2d-u9-分分看': (106, 'n-I-3 n-I-4 r-I-1'),
    '2d-u10-分數': (116, 'n-I-6'),
    '3u-u1-10000以內的數': (27, 'n-II-1 n-II-8'),
    '3u-u2-四位數的加減': (36, 'n-II-2 n-II-4'),
    '3u-u3-毫米': (47, 'n-II-9'),
    '3u-u4-乘法': (54, 'n-II-2 n-II-4 n-II-5'),
    '3u-u5-角': (66, 'n-II-9 s-II-1'),
    '3u-u6-面積': (77, 'n-II-9 s-II-4'),
    '3u-u7-除法': (85, 'n-II-3'),
    '3u-u8-公升和毫升': (92, 'n-II-9'),
    '3u-u9-分數': (105, 'n-II-6'),
    '3d-u1-分數的加減': (25, 'n-II-6'),
    '3d-u2-除法': (32, 'n-II-3 n-II-5'),
    '3d-u3-尋找規律': (42, 'r-II-2'),
    '3d-u4-公斤和公克': (49, 'n-II-9'),
    '3d-u5-小數': (60, 'n-II-7 n-II-9'),
    '3d-u6-圓': (67, 's-II-3'),
    '3d-u7-乘法與除法': (74, 'n-II-2 n-II-3 r-II-1'),
    '3d-u8-時間': (81, 'n-II-10'),
    '3d-u9-統計表': (93, 'd-II-1'),
    '4u-u1-一億以內的數': (22, 'n-II-1'),
    '4u-u2-整數的乘法': (32, 'n-II-2'),
    '4u-u3-角度': (39, 'n-II-9 s-II-4'),
    '4u-u4-整數的除法': (52, 'n-II-3'),
    '4u-u5-公里': (63, 'n-II-9'),
    '4u-u6-三角形': (71, 's-II-2 s-II-3'),
    '4u-u7-小數': (78, 'n-II-7'),
    '4u-u8-整數四則計算': (86, 'n-II-5 r-II-3'),
    '4u-u9-分數': (101, 'n-II-6'),
    '4u-u10-統計圖': (114, 'd-II-1'),
    '4d-u1-多位數的乘與除': (30, 'n-II-2 n-II-3'),
    '4d-u2-四邊形': (46, 's-II-3'),
    '4d-u3-概數': (54, 'n-II-4'),
    '4d-u4-數量規律': (69, 'r-II-2'),
    '4d-u5-小數乘法': (76, 'n-II-7 n-II-8'),
    '4d-u6-周長與面積': (84, 'n-II-9 s-II-1 r-II-5'),
    '4d-u7-等值分數': (103, 'n-II-6 n-II-8'),
    '4d-u8-簡化計算': (110, 'r-II-3 r-II-4'),
    '4d-u9-時間的計算': (117, 'n-II-10'),
    '4d-u10-立方公分': (131, 'n-II-9'),
    '5u-u1-多位小數與加減': (22, 'n-III-1 n-III-8'),
    '5u-u2-因數與公因數': (30, 'n-III-3'),
    '5u-u3-倍數與公倍數': (38, 'n-III-3'),
    '5u-u4-擴分-約分與通分': (45, 'n-III-4 n-III-5'),
    '5u-u5-多邊形與扇形': (52, 's-III-2 s-III-5'),
    '5u-u6-異分母分數的加減': (59, 'n-III-4'),
    '5u-u7-線對稱圖形': (66, 's-III-6'),
    '5u-u8-整數四則運算': (74, 'n-III-2 r-III-1'),
    '5u-u9-面積': (81, 's-III-1 r-III-3'),
    '5u-u10-柱體-錐體和球': (89, 's-III-3'),
    '5d-u1-體積': (23, 'n-III-11 s-III-4 r-III-3'),
    '5d-u2-分數的計算': (31, 'n-III-6'),
    '5d-u3-容積': (39, 'n-III-12'),
    '5d-u4-小數的乘法': (46, 'n-III-7'),
    '5d-u5-大數與折線圖': (53, 'n-III-1 d-III-1'),
    '5d-u6-整數-小數除以整數': (60, 'n-III-7 n-III-8'),
    '5d-u7-表面積': (67, 's-III-4'),
    '5d-u8-比率與百分率': (74, 'n-III-5 n-III-9'),
    '5d-u9-時間的乘除': (81, 'n-III-11'),
    '5d-u10-生活中的大單位': (88, 'n-III-11'),
    '6u-u1-最大公因數與最小公倍數': (23, 'n-III-3'),
    '6u-u2-分數除法': (31, 'n-III-3 n-III-6'),
    '6u-u3-數量關係': (38, 'n-III-10 r-III-3'),
    '6u-u4-小數除法': (45, 'n-III-7'),
    '6u-u5-比與比值': (53, 'n-III-9'),
    '6u-u6-圓周長與扇形周長': (60, 's-III-2'),
    '6u-u7-圓面積與扇形面積': (67, 's-III-2'),
    '6u-u8-認識速率': (74, 'n-III-9'),
    '6u-u9-放大圖-縮圖與比例尺': (82, 's-III-7 n-III-9'),
    '6d-u1-小數與分數的計算': (22, 'n-III-2 r-III-2'),
    '6d-u2-速率的應用': (30, 'n-III-9 n-III-10 r-III-3'),
    '6d-u3-柱體體積與表面積': (38, 's-III-4'),
    '6d-u4-基準量與比較量': (46, 'n-III-9'),
    '6d-u5-怎樣解題': (55, 'n-III-10 r-III-3'),
    '6d-u6-圓形圖': (62, 'd-III-1 d-III-2'),
}
def clean(s):  # 去空格、括號改全形、全形數字改半形
    s = re.sub(r'\s+', '', s).translate(str.maketrans('０１２３４５６７８９', '0123456789'))
    return s.replace('(', '（').replace(')', '）')
ACTS = {}
for r in csv.DictReader(open(BASE.parent / '數學學習地圖/data/activities.csv', encoding='utf-8-sig')):
    ACTS.setdefault(r['unit_id'], []).append((int(r['activity_no']), clean(r['activity_title'])))
TEXT = {}
for v in ('hanlin', 'nani'):
    for u in json.load(open(BASE / f'data/units_{v}.json', encoding='utf-8')):
        for i in u['indicators']:
            assert TEXT.setdefault(i['code'], i['text']) == i['text'], i['code'] + ' 兩版文字不同'
P = BASE / 'data/units.json'
b = P.read_bytes().decode('utf-8'); crlf = '\r\n' in b; b = b.replace('\r\n', '\n')
d = json.loads(b); dump = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
assert dump(d) == b.rstrip('\n'), '原檔無法無損重寫，停止'
assert {u['id'] for u in d} == set(PERF)
tail = b[len(b.rstrip('\n')):]; na = nu = ni = 0
rest = lambda u: dump({k: v for k, v in u.items() if k not in ('activities', 'indicators')})
before = [rest(u) for u in d]
for u in d:
    if not u['activities']:
        a = sorted(ACTS[f"G{u['grade']}{'AB'[u['semester'] - 1]}-U{u['unit_number']}"])
        assert [n for n, _ in a] == list(range(1, len(a) + 1)), u['id']
        u['activities'] = [t for _, t in a]; na += len(a); nu += 1
    have = {i['code'] for i in u['indicators']}
    for c in PERF[u['id']][1].split():
        if c not in have: u['indicators'].append({'code': c, 'text': TEXT[c]}); ni += 1
assert before == [rest(u) for u in d] and all(u['activities'] for u in d)
o = dump(d) + tail
P.write_bytes((o.replace('\n', '\r\n') if crlf else o).encode('utf-8'))
print(f'補活動 {nu} 單元 {na} 個；補學習表現 {ni} 筆')
