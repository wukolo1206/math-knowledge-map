const assert = require('assert'), fs = require('fs'), C = require('./compare-core.js');
const read = f => JSON.parse(fs.readFileSync(__dirname + '/' + f, 'utf8'));
const data = {}; C.VERSIONS.forEach(v => data[v.key] = read(v.file));
const c = C.create(data), T = r => r.map(g => g.unit.title + (g.whole ? '' : '*'));
const lab = u => C.semName(C.sem(u)) + 'U' + u.unit_number + u.title;

// 轉學銜接
assert.deepStrictEqual(T(c.transferGap('kangxuan', 'hanlin', 5)), ['公斤與公克', '列表與規律']);
assert.deepStrictEqual(T(c.transferGap('hanlin', 'kangxuan', 5)), ['乘法*', '面積', '公升和毫升']);
for (let s = 2; s <= 12; s += 2) for (const [a, b] of [['kangxuan', 'hanlin'], ['hanlin', 'kangxuan']])
  assert.strictEqual(c.transferGap(a, b, s).length, 0, '學年結束不應有缺口 ' + s);
// 進度對照：每個單元剛好出現一次
const all = [];
for (let g = 1; g <= 6; g++) c.progressRows(g).forEach(r => {
  c.keys.forEach(k => { assert(r.units[k].length, '有一版是空的'); r.units[k].forEach(u => { assert.strictEqual(u.grade, g); all.push(u.id); }); });
});
assert.strictEqual(all.length, 221); assert.strictEqual(new Set(all).size, 221);
const shiftOf = t => { const u = Object.values(c.byId).find(x => x.title === t); return c.progressRows(u.grade).find(r => c.keys.some(k => r.units[k].includes(u))).shifted; };
assert.strictEqual(shiftOf('面積的大小比較'), ''); assert.strictEqual(shiftOf('折線圖'), 'whole');
assert.strictEqual(shiftOf('認識速率'), 'whole'); assert.strictEqual(shiftOf('整數四則計算'), 'part'); assert.strictEqual(shiftOf('角度'), '');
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
assert.deepStrictEqual(c.keys.map(k => n3.units[k].map(lab)), [['3上U6面積'], ['3下U9面積']]);
assert.strictEqual(ci.filter(e => e.shifted).length + 0, 24);
assert(ci.every(e => e.text));
// 模擬第三版：複製翰林資料改 id，三版應可直接運作
C.VERSIONS.push({ key: 'nani', name: '南一' });
const ren = x => x.replace('hl-', 'nn-');
const c3 = C.create({ ...data, nani: data.hanlin.map(u => ({ ...u, id: ren(u.id), prerequisites: u.prerequisites.map(ren), successors: u.successors.map(ren) })) });
assert.strictEqual(c3.keys.length, 3);
assert(c3.counterparts(c3.byId['hl-3b-u9'], 'nani').some(u => u.id === 'nn-3b-u9'));
assert.strictEqual(c3.compareUnit(c3.byId['hl-3b-u9']).length, 3);
C.VERSIONS.pop();
if (process.argv[2]) {
  for (let s = 1; s < 12; s += 2) console.log(C.semName(s), '康→翰', T(c.transferGap('kangxuan', 'hanlin', s)).join('、'), '｜翰→康', T(c.transferGap('hanlin', 'kangxuan', s)).join('、'));
  for (let g = 1; g <= 6; g++) c.progressRows(g).forEach(r => r.shifted && console.log(g, r.shifted, r.split ? '拆合' : '', c.keys.map(k => r.units[k].map(lab).join('、')).join(' ｜ ')));
}
console.log('compare-core 測試通過');
