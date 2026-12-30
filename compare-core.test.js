const assert = require('assert'), fs = require('fs'), C = require('./compare-core.js');
const read = f => JSON.parse(fs.readFileSync(__dirname + '/' + f, 'utf8'));
const data = {}; C.VERSIONS.forEach(v => data[v.key] = read(v.file));
const c = C.create(data), T = r => r.map(g => g.unit.title + (g.whole ? '' : '*'));
const lab = u => C.semName(C.sem(u)) + 'U' + u.unit_number + u.title;

// 轉學銜接
assert.deepStrictEqual(T(c.transferGap('kangxuan', 'hanlin', 5)), ['公斤與公克', '列表與規律']);
assert.deepStrictEqual(T(c.transferGap('hanlin', 'kangxuan', 5)), ['乘法*', '面積', '公升和毫升']);
assert.deepStrictEqual(T(c.transferGap('kangxuan', 'nani', 5)), ['圓']);
assert.deepStrictEqual(T(c.transferGap('nani', 'kangxuan', 5)), ['乘法*', '面積']);
assert.deepStrictEqual(T(c.transferGap('hanlin', 'nani', 5)), ['公升和毫升', '圓']);
for (let s = 2; s <= 12; s += 2) for (const a of c.keys) for (const b of c.keys) if (a !== b)
  assert.strictEqual(c.transferGap(a, b, s).length, 0, '學年結束不應有缺口 ' + s);
// 進度對照：每個單元剛好出現一次
const all = [];
for (let g = 1; g <= 6; g++) c.progressRows(g).forEach(r => {
  c.keys.forEach(k => { assert(r.units[k].length, '有一版是空的'); r.units[k].forEach(u => { assert.strictEqual(u.grade, g); all.push(u.id); }); });
});
assert.strictEqual(all.length, 332); assert.strictEqual(new Set(all).size, 332);
const shiftOf = t => { const u = Object.values(c.byId).find(x => x.title === t); return c.progressRows(u.grade).find(r => c.keys.some(k => r.units[k].includes(u))).shifted; };
assert.strictEqual(shiftOf('面積的大小比較'), 'whole'); assert.strictEqual(shiftOf('折線圖'), 'whole');
assert.strictEqual(shiftOf('認識速率'), 'whole'); assert.strictEqual(shiftOf('整數四則計算'), 'part'); assert.strictEqual(shiftOf('角度'), ''); assert.strictEqual(shiftOf('圓'), 'whole');
// 差異總覽
const ov = c.overview(''), pre = (n, k) => n.cols.find(x => x.key === k).prerequisites.map(u => u.title);
ov.topics.forEach(t => {
  assert(t.odd, t.name + ' 應剛好有一版不同學期');
  const r = c.progressRows(t.grade).find(x => x.units.kangxuan.includes(t.units.kangxuan));
  assert.strictEqual(r.shifted, 'whole', t.name); c.keys.forEach(k => assert(r.units[k].includes(t.units[k]), t.name + k));
});
for (let g = 1; g <= 6; g++) {
  const rs = c.progressRows(g), o = c.overview(g);
  rs.filter(r => r.shifted === 'whole').forEach(r => assert(o.topics.some(t => r.units.kangxuan.includes(t.units.kangxuan)), '總表漏了 ' + r.units.kangxuan.map(lab)));
  assert.strictEqual(o.splits.length, rs.filter(r => r.shifted !== 'whole' && (r.shifted || r.split)).length);
}
assert.strictEqual(ov.topics.length, 19); assert.strictEqual(ov.splits.length, 11);
{ // 白話說明要和資料相符
  const [dec, eq, red, sur, cir, spd] = ov.notes, has = (n, k, t) => pre(n, k).some(x => x.includes(t));
  assert(has(dec, 'kangxuan', '毫米') && has(dec, 'kangxuan', '分數') && !has(dec, 'hanlin', '毫米') && !has(dec, 'nani', '毫米') && has(dec, 'hanlin', '分數與加減') && has(dec, 'nani', '分數的加減'));
  assert(has(eq, 'kangxuan', '小數') && has(eq, 'nani', '小數') && pre(eq, 'hanlin').every(x => x.includes('分數')));
  assert(has(red, 'hanlin', '公因數') && has(red, 'kangxuan', '公因數') && has(red, 'kangxuan', '公倍數') && pre(red, 'nani').every(x => x.includes('分數')));
  const at = (k, t) => { const u = data[k].find(x => x.title === t); return C.sem(u) * 100 + u.unit_number; };
  assert(at('nani', '正方體和長方體') < at('nani', '體積') && at('kangxuan', '表面積') > at('kangxuan', '體積') && at('hanlin', '表面積') > at('hanlin', '長方體與正方體的體積'));
  assert(c.byId['nn-5a-u10'].indicators.some(i => i.code === 'S-5-5') && sur.cols[2].units[0].id === 'nn-5a-u10');
  assert(has(cir, 'hanlin', '比與比值') && !has(cir, 'kangxuan', '比與') && !has(cir, 'nani', '比和'));
  assert(has(spd, 'kangxuan', '比與比值') && has(spd, 'hanlin', '比與比值') && pre(spd, 'nani').every(x => x.includes('時間')));
}
// 單元比一比
Object.values(c.byId).forEach(u => {
  const cols = c.compareUnit(u);
  assert.strictEqual(cols.length, c.keys.length);
  cols.forEach(col => { assert(col.units.length); assert.strictEqual(col.prerequisites.length, col.prerequisitesShared.length); });
  assert(cols.find(x => x.key === c.verOf[u.id]).units.includes(u));
});
// 沒有版本偏向：甲看乙有對應，乙看甲也要有
Object.values(c.byId).forEach(u => c.keys.forEach(k => c.counterparts(u, k).forEach(v =>
  assert(c.counterparts(v, c.verOf[u.id]).includes(u)))));
// 課綱
const ci = c.codeIndex(), n3 = ci.find(e => e.code === 'N-3-14');
assert.deepStrictEqual(c.keys.map(k => n3.units[k].map(lab)), [['3上U6面積'], ['3下U9面積'], ['3下U5面積']]);
assert.strictEqual(ci.filter(e => e.shifted).length, 46);
assert(ci.every(e => e.text));
// 不經過康軒單元本身，翰林與南一也要能互相對到
assert(c.counterparts(c.byId['hl-3b-u9'], 'nani').some(u => u.id === 'nn-3b-u5'));
// 只因為都接到康軒同一個單元，但教的東西不一樣，不能算對應
const pairs = []; data.hanlin.forEach(u => c.counterparts(u, 'nani').forEach(v => pairs.push([u, v])));
assert.strictEqual(pairs.length, 127);
pairs.forEach(([u, v]) => assert(!(/容量|公升/.test(u.title) && /重量|公斤/.test(v.title)) && !(/重量|公斤/.test(u.title) && /容量|公升/.test(v.title)), lab(u) + ' / ' + lab(v)));
data.hanlin.forEach(u => assert(c.counterparts(u, 'nani').length, lab(u) + ' 沒有對應')); data.nani.forEach(u => assert(c.counterparts(u, 'hanlin').length, lab(u) + ' 沒有對應'));
// 少一版資料時仍可運作
const c2 = C.create({ kangxuan: data.kangxuan, hanlin: data.hanlin });
assert.strictEqual(c2.keys.length, 2); assert.strictEqual(c2.overview('').topics.length, 19); assert.strictEqual(c2.codeIndex().filter(e => e.shifted).length, 22);
if (process.argv[2]) {
  for (const a of c.keys) for (const b of c.keys) if (a !== b) for (let s = 1; s < 12; s += 2)
    console.log(a, '→', b, C.semName(s), T(c.transferGap(a, b, s)).join('、') || '無');
  for (let g = 1; g <= 6; g++) c.progressRows(g).forEach(r => r.shifted && console.log(g, r.shifted, r.split ? '拆合' : '', c.keys.map(k => r.units[k].map(lab).join('、')).join(' ｜ ')));
}
console.log('compare-core 測試通過');
