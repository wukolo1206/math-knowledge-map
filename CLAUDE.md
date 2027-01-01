---
project: knowledge-map
category: 學科工具集
status: 開發中
version: "一年級三版備課對照 8 個主題（已上線）2027-01-01；二年級三版備課對照 9 個主題（已上線）2027-01-01；三年級三版備課對照 9 個主題（已上線）2027-01-01；四年級三版對照 8 個主題審查修正（已上線）2026-12-31；五年級三版對照 10 個主題審查修正（已上線）2026-12-31；六年級三版對照 9 個主題審查修正（已上線）2026-12-31；康軒六上 U3 數量關係活動更正（已上線）2026-12-31；六年級三版備課對照（已上線）2026-12-31；五年級三版備課對照（已上線）2026-12-31；四年級三版備課對照（已上線）2026-12-30；課本補齊再核對，改 13 個指標（已上線）2026-12-30；翻課本核對學扶對應、修正版本配對（已上線）2026-12-30；學扶指標加上學生常犯的錯（已上線）2026-12-30；學扶指標對到課本活動和頁碼（已上線）2026-12-30；學扶指標單元對應用三版課本核對（已上線）2026-12-30；地圖加學扶指標（六個年級，已上線）2026-12-30；康軒單元先備照教冊修正 2026-12-25（已上線）；版本比一比「差異總覽」2026-12-24；康軒 111 單元課本活動、學習表現補齊 2026-12-24；翰林南一被拆開的單元（48 張卡）只列有教的 2026-12-23；康軒四上 U9 分數核心概念補成 6 個 2026-12-23；翰林、南一單元卡補齊目標、活動、概念銜接 2026-12-23；校內版 teacherwu.xdai.tw/math-map/ 上線 2026-12-23；南一版（已上線）2026-12-23；翰林版切換＋版本比一比（已上線）2026-12-23；互動教具全部接進地圖（23 單元）2026-12-23；前版四上 U6 登錄 tools 2026-11-07"
url: https://wukolo1206.github.io/math-knowledge-map/
next_action: 康軒六上 U3 補課本頁碼；一～六年級三版對照都審完上線，共 332 個單元；四上 U5～U10 補易錯影響與活動頁碼；處理 sync-g4a 會清掉四上迷思的風險
updated: 2027-01-01
---

# CLAUDE.md — knowledge-map

國小數學知識地圖。此專案資料量大，包含概念、活動、課綱、來源文件、跨年級主線與前端互動頁。

## 技術框架

- 靜態 HTML/JS
- `lib/`：vis-network 10.3.4、Chart.js 4.4.0 本機檔（要升級時換檔並重跑測試）
- `data/` 內 CSV/JSON 為主要資料來源
- `scripts/` 內檢查與同步腳本
- 兩處部署：GitHub Pages（push 即更新）、校內主機 https://teacherwu.xdai.tw/math-map/ （連 VPN 後執行 `bash ../知識地圖工具/center/deploy.sh`）；改版時兩邊都要更新

## 主要檔案

- `index.html`：互動知識地圖入口
- `map.js`：前端互動與資料顯示
- `stats.html`：統計/盤點頁
- `SOURCES.md`：資料來源
- `data/`：知識地圖資料
- `scripts/`：同步與檢查腳本
- `compare.html`／`compare.js`／`compare-core.js`：版本比一比；加新版本時在 `compare-core.js` 的 `VERSIONS` 加一行（地圖另需改 `map.js` 的 `PUBLISHERS`、`OTHER_PUBS`、`SOURCE_NOTE`）；差異總覽的清單與說明是同檔的 `TOPICS`、`NOTES`；測試 `node compare-core.test.js`、`scripts/e2e_compare.py`
- `data/units_hanlin.json`、`data/units_nani.json`：翰林版、南一版單元，由 `scripts/build_units_version.py hanlin|nani` 從 `../數學學習地圖/<版本>對照/<版本>單元與連線_v0.1.json` 產生，目標與活動取自 `../知識地圖工具/單元目標與活動/`（見該處 README）；要改內容改來源再重跑，不要手改產出檔
- `map-xuefu.js`、`data/xuefu.json`：地圖的「學扶指標」。人工核對的內容（指標在哪個單元、和 108 課綱差在哪）寫在 `scripts/xuefu_g<年級>.py`，對到第幾個活動寫在 `scripts/xuefu_acts.py`，學生常犯的錯寫在 `scripts/xuefu_errors.py`（教育部教材的部分直接讀互動引導的老師說明頁），執行 `python -X utf8 scripts/build_xuefu.py` 產生，不要手改 `xuefu.json`；簡稱寫法在 `xuefu_common.py`；108 有、學扶寫明不做的課綱寫在 `GAPS`；測試 `python -X utf8 scripts/e2e_xuefu.py <截圖資料夾>`（約 10 分鐘，後面加 `quick` 只抽查）
- `prep/g1/`～`prep/g6/`、`data/prep.json`：一～六年級三版備課對照。內容改 `../../31_學扶數學/docs/三版對照_<一～六>年級/資料/*.py` 再執行 `三版對照_四年級/build.py <年級數字>`，不要手改產出檔；測試 `scripts/e2e_prep.py`
- `docs/三版本比對分析_v0.1.md`：康軒／翰林／南一比對的好處與網站功能規劃
- `scripts/register_tools.py`：新教具上線後，把網址加進 `TOOLS` 再執行，即登錄到 `units.json`
- `docs/單元回寫知識地圖流程.md`：單元備課／教具成果回寫 `units.json` 的八步流程（範本腳本 `scripts/writeback_template_g4a_u1u2.py`）

## 不能動的地方

- 來源文件與資料引用關係，未查證不可改成確定內容。
- `data/` 的 ID 命名、關係鍵與課綱引用要保持一致。
- `.bak` 與校對文件不要任意刪除。

## 部署後驗證清單

- 開啟 `https://wukolo1206.github.io/math-knowledge-map/`。
- 確認首頁、地圖、指標/單元篩選可用。
- 跑資料品質檢查腳本。
- 抽查至少一個單元卡與一個課綱指標。

## 資料原則

- 以教材 PDF、教師手冊、學習地圖 PDF、課綱與既有 CSV/Markdown 為主。
- 不用推測補先備、後續、課綱對齊或易錯概念。
- 不足時標示待確認或待補資料。

