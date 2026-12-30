// map-xuefu.js — 知識地圖的「學扶」：指標的先後順序、在三個版本的哪個單元、和 108 課綱不一樣的地方
// 資料 data/xuefu.json 由 scripts/build_xuefu.py 產生，不要手改
var XF_GUIDE = 'https://teacherwu.xdai.tw/math-guide/?u=';
var XF_TAGS = { '小': '學扶範圍比較小', '無': '108 有，學扶沒列', '多': '學扶多一點', '分': '分開放', '別考': '不要多考', '不做': '學扶不做這一項' };
var xfGrade = 4;

function isXuefu() { return publisher === 'xuefu'; }
// 學扶地圖一次只排一個年級；點指標時才把其他年級的先學、接著學帶出來
function baseHidden(u) { return isXuefu() && u.grade !== xfGrade; }
function xfItem(id) { return DATA.xuefu.find(function(x) { return x.id === id; }); }
// 從單元跳到別的年級的指標時，地圖跟著換年級
function xfSetGrade(g) {
  if (g === xfGrade) return;
  xfGrade = g; nodePositions = buildNodePositions(); filterCode = null; renderToolbar();
}
// 108 課綱有、教育部明說學扶不處理的：沒有指標可以點，列在年級的空白卡和課本單元上
function xfGradeGapsHTML() {
  var gaps = DATA.xuefuGaps.filter(function(d) { return d.grade === xfGrade; });
  return gaps.length ? '<div class="xf-gaps"><div class="section-label">' + xfGrade + '年級：108 課綱有、學扶不做的</div>' + gaps.map(xfGapHTML).join('') + '</div>' : '';
}
function xfGapHTML(d) { return '<div class="xf-on">108 課綱 ' + d.id + '</div>' + xfDiffHTML(d); }

// 地圖可用的範圍（扣掉上方工具列）
function xfArea() {
  var box = document.getElementById('vis-container'), top = document.getElementById('toolbar').offsetHeight + 24;
  return { w: box.clientWidth - 30, h: box.clientHeight - top - 14, top: top };
}
// 同一條課綱的指標排成一列（太長就折到下一列），照課綱順序往下排、排滿換下一欄；欄數和一列幾個選字最大的那一種
var XF_W = 190, XF_H = 98;
// 名稱超過 8 個字就分兩行，斷在標點或「和、的」後面（離中間太遠就直接對半），不要剩一個字
function xfLabel(t) {
  if (t.length <= 8) return t;
  var best = 0;
  for (var i = 2; i < t.length - 1; i++) {
    if ('，、和的'.indexOf(t[i - 1]) >= 0 && Math.abs(i - t.length / 2) <= 3 && (!best || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
  }
  best = best || Math.ceil(t.length / 2);
  return t.slice(0, best).trim() + '\n' + t.slice(best).trim();
}
function xfPositions() {
  var groups = [], area = xfArea(), best = null;
  units.forEach(function(u) {
    if (u.grade !== xfGrade) return;
    var key = u.id.split('-').slice(0, 3).join('-'), last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(u); else groups.push({ key: key, items: [u] });
  });
  for (var most = 5; most >= 2; most--) {
    var rows = [];
    groups.forEach(function(g) { for (var k = 0; k < g.items.length; k += most) rows.push(g.items.slice(k, k + most)); });
    for (var cols = 1; cols <= 5; cols++) {
      var per = Math.ceil(rows.length / cols), pos = {}, x = 0;
      for (var c = 0; c < cols; c++) {
        var part = rows.slice(c * per, (c + 1) * per), wide = 0;
        part.forEach(function(r, i) {
          wide = Math.max(wide, r.length);
          r.forEach(function(u, j) { pos[u.id] = { x: x + j * XF_W, y: i * XF_H }; });
        });
        x += wide * XF_W + 44;
      }
      var scale = Math.min(area.w / x, area.h / (per * XF_H));
      if (!best || scale > best.scale) best = { scale: scale, pos: pos, cx: (x - 44 - XF_W) / 2, cy: (per - 1) * XF_H / 2 };
    }
  }
  xfView = best;
  units.forEach(function(u) { if (!best.pos[u.id]) best.pos[u.id] = { x: 0, y: 0 }; });
  return best.pos;
}
var xfView = null;
function xfFit() { xfMove(xfView.cx, xfView.cy, Math.min(xfView.scale, 1.2)); }
// 點了指標以後的先後順序圖：整串都要在工具列下面看得到
function xfFitChain(ids, posOf) {
  var xs = ids.map(function(i) { return posOf(i).x; }), ys = ids.map(function(i) { return posOf(i).y; }), area = xfArea();
  var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  xfMove((x0 + x1) / 2, (y0 + y1) / 2, Math.min(area.w / (x1 - x0 + 190), area.h / (y1 - y0 + 90), 1.2));
}
function xfMove(x, y, scale) {
  network.moveTo({ position: { x: x, y: y }, scale: scale, offset: { x: 0, y: xfArea().top / 2 - 6 },
    animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
}

function xfDiffHTML(d) {
  var missing = d.tag === '無';
  return '<div class="xf-diff"><span class="xf-tag">' + XF_TAGS[d.tag] + '</span>' +
    '<div class="xf-diff-text">' + d.text + '</div>' +
    '<details><summary>看原文</summary>' +
      (missing
        ? '<p>108 課綱：「' + d.quote + '」（第 ' + d.page + ' 頁）</p><p>這一條是對照兩邊文字看出來的，教育部沒有另外說明。</p>'
        : '<p>學扶：「' + d.quote + '」（第 ' + d.page + ' 頁）</p>' + (d.base ? '<p>108 課綱：「' + d.base + '」</p>' : '')) +
    '</details></div>';
}
var XF_SOURCE = '<div class="source-note">依教育部《110 年國民小學數學科基本學習內容（修）》。</div>';

// ── 單元裡的哪幾個活動在教這個指標（xuefu.json 的 acts，是活動的序號） ─────────────
function xfActParts(a) {
  var m = /^(.*?)（(?:課本 )?(p[\d–、p]+)）/.exec(a);
  return m ? { name: m[1], page: m[2] } : { name: a, page: '' };
}
// 翰林課本印的是 4-2 這種編號，其他兩版叫「活動 2」
function xfActNo(pub, u, k) { return pub === 'hanlin' ? u.unit_number + '-' + k : '活動 ' + k; }
// 好幾個活動的頁碼，接得起來的併成一段
function xfPages(u, acts) {
  var runs = [];
  acts.forEach(function(k) {
    xfActParts(u.activities[k - 1]).page.split('、').forEach(function(s) {
      var n = s.match(/\d+/g), last = runs[runs.length - 1];
      if (!n) return;
      var a = +n[0], b = +n[n.length - 1];
      if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else runs.push([a, b]);
    });
  });
  return runs.length ? '課本 ' + runs.map(function(r) { return 'p' + r[0] + (r[1] > r[0] ? '–' + r[1] : ''); }).join('、') : '頁碼待確認';
}
function xfActLines(pub, u, acts) {
  var n = u.activities.length;
  if (!acts || !acts.length) return '';
  if (acts.length === n && n > 1) return '<span class="xf-act">整個單元（' + xfActNo(pub, u, 1) + '～' + (pub === 'hanlin' ? xfActNo(pub, u, n) : n) + '）<span class="xf-page">' + xfPages(u, acts) + '</span></span>';
  return acts.map(function(k) {
    return '<span class="xf-act"><b>' + xfActNo(pub, u, k) + '</b> ' + xfActParts(u.activities[k - 1]).name + '<span class="xf-page">' + xfPages(u, [k]) + '</span></span>';
  }).join('');
}
// 單元卡的課本活動下面：這個活動在教哪些學扶指標
function xfActInds(unit, k) {
  var hit = DATA.xuefu.filter(function(x) {
    return x.units && x.units[publisher] && x.units[publisher].some(function(r) { return r.id === unit.id && (r.acts || []).indexOf(k) >= 0; });
  });
  return hit.length ? '<span class="xf-act-inds">學扶：' + hit.map(function(x) {
    return '<a href="#" title="' + x.id + '" onclick="setPublisher(\'xuefu\',\'' + x.id + '\');return false">' + x.title + '</a>';
  }).join('、') + '</span>' : '';
}

// ── 學生常犯的錯：怎麼錯、怎麼帶、哪裡寫的 ─────────────
function xfErrs(list) {
  return (list || []).map(function(r) {
    return '<div class="xf-err"><b>' + r.e + '</b>' + (r.h ? '<span class="xf-help">' + r.h + '</span>' : '') + '<span class="xf-note">' + r.s + '</span></div>';
  }).join('');
}
// 兩個指標共用同一份教材時，同一條只列一次
function xfUnitErrs(items) {
  var seen = {};
  return items.map(function(x) {
    var list = (x.errors || []).filter(function(r) { var k = r.e + r.s, first = !seen[k]; seen[k] = 1; return first; });
    return list.length ? '<details class="xf-errs"><summary>' + x.title + '（' + list.length + '個）</summary>' + xfErrs(list) + '</details>' : '';
  }).join('');
}

function xfUnitItem(pub, ref) {
  if (!ref.id) return '<div class="empty-hint xf-none">' + ref.note + '</div>';
  var u = pubUnitById(pub, ref.id);
  if (!u) return '';
  return '<div class="layer-item xf-unit" onclick="setPublisher(\'' + pub + '\',\'' + u.id + '\')">' +
    '<span class="layer-grade">' + unitWhen(u) + '</span><span class="layer-title">第 ' + u.unit_number + ' 單元　' + u.title +
    (ref.note ? '<span class="xf-note">' + ref.note + '</span>' : '') + xfActLines(pub, u, ref.acts) + '</span></div>';
}

function xfCodeItem(x, cls) {
  return '<div class="layer-item ' + cls + '" onclick="setPublisher(\'xuefu\',\'' + x.id + '\')">' +
    '<span class="layer-grade">' + unitWhen(x) + '</span><span class="layer-title">' + x.title + '<span class="xf-code">' + x.id + '</span></span></div>';
}

function xfCardHTML(x) {
  var dc = DOMAIN_COLORS[x.domain];
  function links(ids, cls) {
    return ids.map(xfItem).filter(Boolean).map(function(y) { return xfCodeItem(y, cls); }).join('') || '<div class="empty-hint">無</div>';
  }
  var ind = x.indicators[0], same = x.same && xfItem(x.same);
  return '<div class="card-content">' +
    '<span class="card-badge" style="background:' + dc.bg + ';color:' + dc.text + '">學扶・' + unitWhen(x) + '・' + x.domain + '</span>' +
    '<div class="card-title">' + x.title + '</div>' +
    '<div class="card-summary"><b>' + x.id + '</b>' + (x.official ? '　' + x.official : '') + '</div>' +
    (x.guide ? '<div class="tool-list"><a class="tool-link" target="_blank" rel="noopener" href="' + XF_GUIDE + x.guide + '">學生動手做的網頁 →</a></div>' : '') +
    (same ? '<div class="source-note">和 <a href="#" onclick="setPublisher(\'xuefu\',\'' + same.id + '\');return false">' + same.id + '</a> 是同一件事，教育部兩個主題各列一次。</div>' : '') +
    '<div class="section-label">在課本的哪個單元、哪幾個活動</div>' +
    Object.keys(PUBLISHERS).filter(function(p) { return DATA[p].length; }).map(function(p) {
      return '<div class="xf-pub">' + PUBLISHERS[p] + '</div>' + x.units[p].map(function(r) { return xfUnitItem(p, r); }).join('');
    }).join('') +
    ((x.errors || []).length ? '<div class="section-label">學生常犯的錯、怎麼帶（' + x.errors.length + '個）</div>' + xfErrs(x.errors) : '') +
    '<div class="section-label">和 108 課綱不一樣的地方</div>' +
    (x.diffs.map(xfDiffHTML).join('') || '<div class="empty-hint">沒有看到範圍不同的地方</div>') +
    '<div class="section-label">學扶要學會的事</div><ul class="objectives-list">' + x.objectives.map(function(o) { return '<li>' + o + '</li>'; }).join('') + '</ul>' +
    '<div class="section-label">108 課綱原文</div><div class="indicator-item"><a class="xf-108" href="compare.html?tab=code&code=' + ind.code + '">' + ind.code + '</a>' + ind.text + '</div>' + XF_SOURCE +
    '<div class="section-label">先學會（' + x.prerequisites.length + '個）</div>' + links(x.prerequisites, 'prereq-item') +
    '<div class="section-label">接著學（' + x.successors.length + '個）</div>' + links(x.successors, 'succ-item') +
  '</div>';
}

// ── 課本單元卡片的「學扶」 ─────────────────────────────────────
function xfForUnit(unit) {
  return DATA.xuefu.filter(function(x) { return x.units[publisher].some(function(r) { return r.id === unit.id; }); });
}
function xfUnitGaps(unit) {
  return DATA.xuefuGaps.filter(function(d) { return d.units[publisher].some(function(r) { return r.id === unit.id; }); });
}
function xfUnitDiffs(items) {
  var seen = {}, out = [];
  items.forEach(function(x) {
    x.diffs.forEach(function(d) {
      var k = x.grade + '-' + d.key;
      if (seen[k]) seen[k].on.push(x); else { seen[k] = { d: d, on: [x] }; out.push(seen[k]); }
    });
  });
  return out;
}
function xfUnitChip(unit) {
  var items = xfForUnit(unit), n = xfUnitDiffs(items).length + xfUnitGaps(unit).length;
  if (!items.length && !n) return '';
  return '<button class="xf-chip" onclick="xfOpenTab()">' + (items.length ? '學扶指標 ' + items.length + ' 個' : '學扶沒有這個單元的指標') + (n ? '，和 108 課綱有 ' + n + ' 處不一樣' : '') + ' →</button>';
}
function xfOpenTab() {
  setCardTab('xuefu');
  document.querySelector('.card-tabs').previousElementSibling.scrollIntoView({ block: 'start' });
}
function xfUnitTab(unit) {
  var items = xfForUnit(unit), diffs = xfUnitDiffs(items), gaps = xfUnitGaps(unit);
  if (!DATA.xuefu.length) return '<div class="empty-hint">學扶資料讀不到，請重新整理</div>';
  if (!items.length && !gaps.length) return '<div class="empty-hint">這個單元沒有對應的學扶指標</div>';
  return '<div class="section-label">對應的學扶指標（' + items.length + '個）</div>' +
    items.map(function(x) {
      var ref = x.units[publisher].find(function(r) { return r.id === unit.id; }), note = ref.note;
      return '<div class="layer-item xf-ind" onclick="setPublisher(\'xuefu\',\'' + x.id + '\')"><span class="layer-title">' + x.title +
        '<span class="xf-code">' + x.id + '</span>' + (note ? '<span class="xf-note">' + note + '</span>' : '') + xfActLines(publisher, unit, ref.acts) + '</span></div>';
    }).join('') +
    (items.length ? '' : '<div class="empty-hint">這個單元教的，學扶沒有列成指標</div>') +
    (xfUnitErrs(items) ? '<div class="section-label">學生常犯的錯、怎麼帶</div>' + xfUnitErrs(items) : '') +
    '<div class="section-label">學扶和 108 課綱不一樣的地方</div>' +
    (gaps.map(xfGapHTML).concat(diffs.map(function(g) {
      return '<div class="xf-on">' + g.on.map(function(x) { return x.title; }).join('、') + '</div>' + xfDiffHTML(g.d);
    })).join('') || '<div class="empty-hint">沒有看到範圍不同的地方</div>') + XF_SOURCE;
}

function xfGradeButtons(tb) {
  var lbl = document.createElement('span');
  lbl.className = 'tb-label'; lbl.textContent = '年級'; lbl.style.cursor = 'default'; tb.appendChild(lbl);
  [1, 2, 3, 4, 5, 6].forEach(function(g) {
    var btn = document.createElement('button');
    btn.className = 'mode-btn' + (xfGrade === g ? ' active' : '');
    btn.textContent = g; btn.dataset.xfgrade = g;
    btn.onclick = function() { xfSetGrade(g); clearHighlight(); };
    tb.appendChild(btn);
  });
  var sep = document.createElement('div'); sep.className = 'tb-sep'; tb.appendChild(sep);
}
