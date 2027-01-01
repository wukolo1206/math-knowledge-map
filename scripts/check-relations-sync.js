// 總表 relations.csv 的每一條銜接，兩頭的單元卡都要有：node scripts/check-relations-sync.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), src = path.resolve(root, '..', '數學學習地圖', 'data');
function csv(file) {
  const rows = []; let row = [], cell = '', q = false;
  const t = fs.readFileSync(path.join(src, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < t.length; i += 1) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] || ''])));
}
const concepts = new Map(csv('concepts.csv').map((c) => [c.concept_id, c]));
const units = new Map(JSON.parse(fs.readFileSync(path.join(root, 'data', 'units.json'), 'utf8'))
  .map((u) => ['G' + u.grade + 'AB'[u.semester - 1] + '-U' + u.unit_number, u]));
const missing = []; let checked = 0;
csv('relations.csv').forEach((r) => {
  const a = concepts.get(r.from_id), b = concepts.get(r.to_id);
  if (!a || !b) return;
  new Set([a.unit_id, b.unit_id]).forEach((id) => {
    const u = units.get(id);
    if (!u) return;
    checked += 1;
    if (!(u.concept_relations || []).some((x) => x.from === a.concept_name && x.to === b.concept_name)) {
      missing.push(u.id + '：' + a.concept_name + ' → ' + b.concept_name);
    }
  });
});
if (missing.length || !checked) { console.error('單元卡漏掉的銜接 ' + missing.length + ' 條\n' + missing.join('\n')); process.exit(1); }
console.log('Relations sync check passed (' + checked + ')');
