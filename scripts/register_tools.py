"""把已上線的互動教具登錄到 units.json 的 tools 欄位。

只新增 tools 裡沒有的網址，不改、不刪既有連結，也不動其他欄位；可重複執行。
新教具上線後：在 TOOLS 加一筆，再執行 python -X utf8 scripts/register_tools.py
"""
import json
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / 'data' / 'units.json'
G = 'https://wukolo1206.github.io/'
C = 'https://teacherwu.xdai.tw/'

TOOLS = {
    '2u-u9-3-6-9-7-的乘法': [('九九乘法診斷（需班級代碼）', G + 'times-table-diagnostic/')],
    '2d-u5-乘法': [('九九乘法診斷（需班級代碼）', G + 'times-table-diagnostic/')],
    '2d-u9-分分看': [('快樂分分看', G + 'happy-division/')],
    '3u-u7-除法': [('快樂分分看', G + 'happy-division/')],
    '3d-u6-圓': [
        ('組合圖形推算', G + 'circle-game/combo.html'),
        ('圓規量路', G + 'circle-game/map.html')],
    '3d-u7-乘法與除法': [
        ('乘與除的關係', G + 'unit7-game/mul.html'),
        ('應用題分析', G + 'unit7-game/analyze.html')],
    '3d-u9-統計表': [
        ('讀一維表格', G + 'unit9-stats-game/table1d.html'),
        ('讀二維表格', G + 'unit9-stats-game/table2d.html'),
        ('製作統計表', G + 'unit9-stats-game/make-table.html')],
    '4u-u3-角度': [
        ('活動一 量角器的認識與報讀', G + 'angle-protractor/act1.html'),
        ('活動二 測量角和畫角', G + 'angle-protractor/act2.html'),
        ('活動三 旋轉角', G + 'angle-protractor/act3.html'),
        ('活動四 角的合成與分解', G + 'angle-protractor/act4.html')],
    '4u-u4-整數的除法': [
        ('除法直式板', C + 'division/'),
        ('活動一 四位數÷一位數', C + 'division/act1.html'),
        ('活動二 二位數÷二位數', C + 'division/act2.html'),
        ('活動三 三位數÷二位數', C + 'division/act3.html'),
        ('活動四 四位數÷二位數', C + 'division/act4.html'),
        ('除法應用題互動', C + 'wordproblem-4a-div/')],
    '4u-u5-公里': [
        ('公里公尺換算板', C + 'kilometer/'),
        ('活動一 認識公里', C + 'kilometer/act1.html'),
        ('活動二 換算與大小比較', C + 'kilometer/act2.html'),
        ('活動三 公里與公尺的加減', C + 'kilometer/act3.html'),
        ('八大經典應用題', C + 'kilometer/wordproblems.html')],
    '4u-u6-三角形': [
        ('活動一 認識三角形', C + 'triangle/act1.html'),
        ('活動二 以邊分類', C + 'triangle/act2.html'),
        ('活動三 以角分類', C + 'triangle/act3.html'),
        ('活動四 繪製三角形', C + 'triangle/act4.html'),
        ('活動五 全等三角形', C + 'triangle/act5.html')],
    '4u-u7-小數': [
        ('小數工作室', C + 'decimal/'),
        ('活動一 認識二位小數', C + 'decimal/act1.html'),
        ('活動二 長度與小數大小比較', C + 'decimal/act2.html'),
        ('活動三 小數加減', C + 'decimal/act3.html'),
        ('動手拼小數', C + 'decimal/block-lab.html'),
        ('闖關 7-1 小數工廠（需登入）', C + 'decimal-quest/'),
        ('闖關 7-2 運動會（需登入）', C + 'decimal-quest/?u=7-2'),
        ('闖關 7-3 市集（需登入）', C + 'decimal-quest/?u=7-3')],
    '4u-u8-整數四則計算': [
        ('四則應用題分析', C + 'order-of-ops/'),
        ('活動一 探索桌：加減兩步驟', C + 'order-of-ops/explore1.html'),
        ('活動一 練習', C + 'order-of-ops/addsub.html'),
        ('活動二 探索桌：乘除兩步驟', C + 'order-of-ops/explore2.html'),
        ('活動二 練習', C + 'order-of-ops/muldiv.html'),
        ('活動三 探索桌：加減與乘', C + 'order-of-ops/explore3.html'),
        ('活動三 練習', C + 'order-of-ops/addmul.html'),
        ('活動四 探索桌：加減與除', C + 'order-of-ops/explore4.html'),
        ('活動四 果園裝箱場（3D）', C + 'order-of-ops/factory4.html'),
        ('活動四 練習', C + 'order-of-ops/adddiv.html'),
        ('活動五 四則綜合', C + 'order-of-ops/mixed.html')],
    '4u-u9-分數': [
        ('分數工作桌', C + 'fraction/'),
        ('活動一 真分數、假分數和帶分數', C + 'fraction/act1.html'),
        ('活動二 互換與比大小', C + 'fraction/act2.html'),
        ('活動三 同分母分數的加減', C + 'fraction/act3.html'),
        ('活動三 加減一步一步算', C + 'fraction/act3-steps.html'),
        ('活動四 分數的整數倍', C + 'fraction/act4.html'),
        ('分數點點看', C + 'fraction/lab.html'),
        ('分數加減圖解與算式對照', C + 'fraction/calc.html'),
        ('果汁烘焙坊（3D）', C + 'fraction/bakery3d.html')],
    '4u-u10-統計圖': [
        ('統計圖工作桌', C + 'chart/'),
        ('活動一 報讀生活中的統計圖', C + 'chart/act1.html'),
        ('活動二 報讀與繪製長條圖', C + 'chart/act2.html'),
        ('活動三 報讀折線圖', C + 'chart/act3.html'),
        ('活動四 報讀複雜的統計圖', C + 'chart/act4.html'),
        ('統計圖操作台', C + 'chart/lab.html'),
        ('分類練習', C + 'chart/practice.html')],
    '5u-u10-柱體-錐體和球': [('立體形體觀察桌', C + 'solid/')],
}


def dump(units):
    return json.dumps(units, ensure_ascii=False, indent=2)


raw = PATH.read_bytes().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
body = raw.replace('\r\n', '\n')
units = json.loads(body)
tail = body[len(body.rstrip('\n')):]
assert dump(units) + tail == body, '檔案格式與預期不同，停止以免動到其他內容'

by_id = {u['id']: u for u in units}
added = 0
for uid, items in TOOLS.items():
    tools = by_id[uid]['tools']
    have = {t['url'] for t in tools}
    for name, url in items:
        if url not in have:
            tools.append({'name': name, 'url': url})
            added += 1
PATH.write_bytes((dump(units) + tail).replace('\n', nl).encode('utf-8'))
print('新增', added, '個連結；有教具的單元', sum(bool(u['tools']) for u in units))
