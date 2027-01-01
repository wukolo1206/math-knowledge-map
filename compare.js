// 版本比一比：畫面。比對邏輯在 compare-core.js。
(function() {
  var Core = CompareCore, C, codes;
  var NAME = {}; Core.VERSIONS.forEach(function(v) { NAME[v.key] = v.name; });
  var TABS = [['overview', '差異總覽'], ['transfer', '轉學銜接'], ['progress', '進度對照表'], ['unit', '單元比一比'], ['code', '查課綱']];
  var DEFAULTS = { tab: 'overview', only: '', from: 'kangxuan', to: 'hanlin', when: '5', grade: '3', diff: '', unit: '4u-u9-分數', code: 'N-3-14' };
  var st = {};
  var main = document.getElementById('main'), PREP = {}; // PREP：單元 → 備課對照頁

  function esc(s) { return String(s).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function semTag(u) { return '<span class="sem s' + u.semester + '">' + Core.semName(Core.sem(u)) + '</span>'; }
  function mapHref(u) {
    var pub = C.verOf[u.id];
    return 'index.html?' + (pub === 'kangxuan' ? '' : 'pub=' + pub + '&') + 'unit=' + encodeURIComponent(u.id);
  }
  function unitLink(u, extra) {
    return '<a class="unit" href="' + mapHref(u) + '" title="到知識地圖看這個單元">' + semTag(u) +
      '<span class="t">第' + u.unit_number + '單元　' + esc(u.title) + '</span></a>' + (extra ? ' ' + extra : '');
  }
  function list(items) { return items.length ? '<ul>' + items.map(function(x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<span class="muted">—</span>'; }
  function toolLinks(u) {
    return list(C.tools(u).map(function(t) { return '<a class="tool" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.name) + '</a>'; }));
  }
  function options(pairs, value) {
    return pairs.map(function(p) { return '<option value="' + esc(p[0]) + '"' + (String(p[0]) === String(value) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('');
  }
  function select(key, label, pairs) { return '<label>' + label + '<select data-key="' + key + '">' + options(pairs, st[key]) + '</select></label>'; }
  var versionPairs = function() { return C.keys.map(function(k) { return [k, NAME[k]]; }); };
  var PRINT = '<button class="btn push" data-print>列印這一頁</button>';

  // ── 差異總覽 ──
  function overviewPage() {
    var o = C.overview(st.only), who = st.only ? st.only + ' 年級' : '';
    function table(head, rows) {
      return '<div class="scroll"><table class="ov"><thead><tr>' + head.map(function(h) { return '<th>' + h + '</th>'; }).join('') + '<th class="noprint"></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
    }
    function go2(u) { return '<td class="noprint"><a class="tool" data-go href="' + href({ tab: 'unit', unit: u.id }) + '">比一比</a></td>'; }
    var names = C.keys.map(function(k) { return NAME[k]; });
    var none = '<div class="none">' + who + '沒有這一種差異。</div>';
    return '<p class="lead">各版教的主題幾乎相同，每學年結束時都對得上。不同的主要是下面三種。</p><div class="controls">' +
      select('only', '年級', [['', '全部年級']].concat([1, 2, 3, 4, 5, 6].map(function(g) { return [g, g + ' 年級']; }))) + PRINT + '</div>' +
      (who ? '<p class="printonly">' + who + '</p>' : '') +
      '<h2>一、教的學期不同（' + o.topics.length + ' 個）</h2>' + (o.topics.length ? '<p class="sub">借別版的考卷或學習單以前，先看這張表，避免考到還沒教的內容。</p>' +
        table(['年級', '內容'].concat(names), o.topics.map(function(t) {
          return '<tr><td class="g">' + t.grade + ' 年級</td><td><strong>' + esc(t.name) + '</strong></td>' + C.keys.map(function(k) {
            return '<td' + (t.odd === k ? ' class="odd"' : '') + '>' + unitLink(t.units[k], t.odd === k ? '<span class="tag whole">這版不同</span>' : '') + '</td>'; }).join('') + go2(t.units[C.keys[0]]) + '</tr>';
        })) : none) +
      '<h2>二、單元切法不同，或只有一部分排在不同學期（' + o.splits.length + ' 個）</h2>' + (o.splits.length ? '<p class="sub">同一列是同一個主題。有的版本一個單元教完，有的分成幾段。</p>' +
        table(['年級'].concat(names, '差在哪裡'), o.splits.map(function(x) {
          var r = x.row;
          return '<tr><td class="g">' + x.grade + ' 年級</td>' + C.keys.map(function(k) { return '<td>' + list(r.units[k].map(function(u) { return unitLink(u); })) + '</td>'; }).join('') +
            '<td>' + (r.split ? '<span class="tag split">分成幾個單元不同</span> ' : '') + (r.shifted ? '<span class="tag part">一部分排在不同學期</span>' : '') + '</td>' +
            go2(C.keys.map(function(k) { return r.units[k][0]; }).filter(Boolean)[0]) + '</tr>';
        })) : none) +
      '<h2>三、前面接的單元不同（舉 ' + o.notes.length + ' 個例子）</h2>' + (o.notes.length ? '<p class="sub">表格裡是各版手冊列出的先備單元。其他單元請到「單元比一比」查。</p>' +
        table(['單元', '差在哪裡'].concat(names), o.notes.map(function(n) {
          return '<tr><td>' + semTag(n.unit) + ' <strong>' + esc(n.unit.title) + '</strong></td><td class="say">' + esc(n.text) + '</td>' +
            n.cols.map(function(c) { return '<td>' + list(c.prerequisites.map(function(u) { return unitLink(u); })) + '</td>'; }).join('') + go2(n.unit) + '</tr>';
        })) : '<div class="none">' + who + '沒有舉例，請到「單元比一比」查。</div>') +
      '<p class="note">康軒是 114 學年教冊（上學期的課本頁碼已改成 115 學年），翰林、南一是 115 學年教師手冊。各版單元的對應是依單元名稱、課綱和手冊整理的，不是出版社提供，正式引用前請翻課本確認。手冊沒有列出的先備，不代表不需要先會。</p>';
  }

  // ── 轉學銜接 ──
  function transferPage() {
    var s = +st.when, from = st.from, to = st.to;
    var times = []; for (var i = 1; i <= 11; i++) times.push([i, Core.semName(i) + ' 學完']);
    var html = '<p class="lead">學生從別版轉來，先看哪些單元新班級已經教過、學生卻還沒學。</p><div class="controls">' +
      select('from', '學生原本讀', versionPairs()) + select('to', '轉到', versionPairs()) + select('when', '轉學時間', times) + PRINT + '</div>';
    if (from === to) return html + '<div class="none">兩邊是同一個版本，請把其中一邊改成別的版本。</div>';
    var gap = C.transferGap(from, to, s), ahead = C.transferGap(to, from, s);
    var inGap = {}; gap.forEach(function(g) { inGap[g.unit.id] = g; });

    html += '<p class="printonly">' + NAME[from] + '轉到' + NAME[to] + '，' + Core.semName(s) + ' 學完</p><h2>要補的單元（' + gap.length + ' 個）</h2>';
    if (!gap.length) {
      html += '<div class="none">' + Core.semName(s) + ' 學完時，' + NAME[to] + '教過的單元，在' + NAME[from] + '也都教過了，沒有要補的單元。</div>';
    } else {
      html += '<p class="sub">' + NAME[to] + '在 ' + Core.semName(s) + ' 以前教過，' + NAME[from] + '要到之後才教。照順序補即可。</p>' +
        '<div class="scroll"><table><thead><tr><th>' + NAME[to] + '的單元</th><th>要補多少</th><th>要先會的單元</th><th>後面哪裡會用到</th><th>可用的互動教具</th></tr></thead><tbody>' +
        gap.map(function(g) {
          var late = g.late.map(function(u) { return Core.semName(Core.sem(u)) + '「' + esc(u.title) + '」'; }).join('、');
          return '<tr class="' + (g.whole ? 'whole' : 'part') + '"><td>' + unitLink(g.unit) + '</td><td>' +
            (g.whole ? '<span class="tag whole">整個單元</span>' : '<span class="tag part">一部分</span>') +
            '<div class="sub">' + NAME[from] + '排在 ' + late + (g.loose && g.whole ? '，兩邊內容只有部分相同' : '') + '</div></td><td>' +
            list(g.unit.prerequisites.map(function(id) { return unitLink(C.byId[id], inGap[id] ? '<span class="tag part">這個也要補</span>' : ''); })) + '</td><td>' +
            list(g.unit.successors.map(function(id) { return unitLink(C.byId[id]); })) + '</td><td>' + toolLinks(g.unit) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    if (ahead.length) {
      html += '<h2>學生已經學過、新班級之後才教（' + ahead.length + ' 個）</h2><p class="sub">上到這些單元時，學生會覺得學過了，可以改請他說明做法或做進階題。</p>' +
        '<div class="scroll"><table><thead><tr><th>' + NAME[from] + '學過的單元</th><th>' + NAME[to] + '什麼時候教</th></tr></thead><tbody>' +
        ahead.map(function(g) { return '<tr><td>' + unitLink(g.unit) + '</td><td>' + list(g.late.map(function(u) { return unitLink(u, g.whole ? '' : '<span class="tag part">一部分</span>'); })) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    return html + '<p class="note">這裡以「學期學完」來算。學期中間轉來的，請再看「進度對照表」，對照兩班各教到第幾單元。「一部分」表示只有單元裡的某些內容還沒學，實際缺哪幾節要翻課本確認。</p>';
  }

  // ── 進度對照表 ──
  function progressPage() {
    var rows = C.progressRows(+st.grade), n = rows.filter(function(r) { return r.shifted; }).length;
    var shown = st.diff ? rows.filter(function(r) { return r.shifted; }) : rows;
    return '<p class="lead">同一列是同一個主題。借別版的教材或考題以前，先看學生教過了沒。</p><div class="controls">' +
      select('grade', '年級', [1, 2, 3, 4, 5, 6].map(function(g) { return [g, g + ' 年級']; })) +
      '<label class="check"><input type="checkbox" data-key="diff"' + (st.diff ? ' checked' : '') + '>只看排在不同學期的</label>' + PRINT + '</div>' +
      '<h2>' + st.grade + ' 年級</h2><p class="sub">' + (n ? '共 ' + rows.length + ' 個主題，' + n + ' 個排在不同學期。' : '共 ' + rows.length + ' 個主題，各版都排在同一學期。') + '</p>' +
      (shown.length ? '<div class="scroll"><table><thead><tr>' + C.keys.map(function(k) { return '<th>' + NAME[k] + '</th>'; }).join('') + '<th>差在哪裡</th><th class="noprint"></th></tr></thead><tbody>' +
      shown.map(function(r) {
        var tags = (r.shifted === 'whole' ? '<span class="tag whole">排在不同學期</span> ' : r.shifted ? '<span class="tag part">一部分排在不同學期</span> ' : '') +
          (r.split ? '<span class="tag split">分成幾個單元不同</span>' : '');
        var u = C.keys.map(function(k) { return r.units[k][0]; }).filter(Boolean)[0];
        return '<tr class="' + r.shifted + '">' + C.keys.map(function(k) { return '<td>' + list(r.units[k].map(function(x) { return unitLink(x); })) + '</td>'; }).join('') +
          '<td>' + tags + '</td><td class="noprint"><a class="tool" href="' + href({ tab: 'unit', unit: u.id }) + '" data-go>比一比</a></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="none">這個年級沒有排在不同學期的單元。</div>');
  }

  // ── 單元比一比 ──
  function unitPage() {
    var u = C.byId[st.unit] || C.data.kangxuan[0], ver = C.verOf[u.id], cols = C.compareUnit(u), total = cols.length;
    st.unit = u.id;
    var units = C.data[ver].filter(function(x) { return x.grade === u.grade; });
    function share(n) { return total > 1 && n > 1 ? '<span class="tag share">' + (n === total ? (total === 2 ? '兩版' : '各版') : n + ' 版') + '都有</span>' : ''; }
    function row(title, fn, cls) {
      return cols.map(function(c) { return '<div class="cell ' + (cls || '') + '">' + (title ? '<h3>' + title + '</h3>' : '') + fn(c) + '</div>'; }).join('');
    }
    function units2(f) { return function(c) { return list(c[f].map(function(x, i) { return unitLink(x, share(c[f + 'Shared'][i])); })); }; }
    return '<p class="lead">標「' + (total === 2 ? '兩版' : '各版') + '都有」的先備，是各版編者都認為要先會的，課前診斷和補救可以先查這些。</p><div class="controls">' +
      '<label>版本<select data-pick="ver">' + options(versionPairs(), ver) + '</select></label>' +
      '<label>年級<select data-pick="grade">' + options([1, 2, 3, 4, 5, 6].map(function(g) { return [g, g + ' 年級']; }), u.grade) + '</select></label>' +
      '<label>單元<select data-key="unit">' + options(units.map(function(x) { return [x.id, Core.semName(Core.sem(x)) + ' 第' + x.unit_number + '單元 ' + x.title]; }), u.id) + '</select></label>' + PRINT + '</div>' +
      (PREP[u.id] ? '<p class="lead"><a class="tool" href="' + PREP[u.id] + '">看三版備課對照：核心概念、學生容易卡住的地方、備課提醒 →</a></p>' : '') +
      '<div class="scroll"><div class="cols" style="--n:' + total + '">' +
      row('', function(c) {
        return '<h3 class="ver">' + NAME[c.key] + '</h3><div class="main">' + list(c.units.map(function(x) {
          return unitLink(x, x !== u && C.isPartial(u, x) ? '<span class="tag part">部分內容相同</span>' : ''); })) + '</div>'; }, 'first') +
      row('要先會的單元', units2('prerequisites')) +
      row('後面會用到的單元', units2('successors')) +
      row('課綱（綠色是' + (total === 2 ? '兩版' : '各版') + '都有）', function(c) {
        return '<div class="codes">' + c.codes.map(function(code, i) {
          var cls = 'code' + (total > 1 && c.codesShared[i] === total ? ' on' : '');
          return /^[A-Z]/.test(code) ? '<a class="' + cls + '" data-go href="' + href({ tab: 'code', code: code }) + '">' + code + '</a>' : '<span class="' + cls + '">' + code + '</span>';
        }).join('') + '</div>'; }) +
      row('可用的互動教具', function(c) {
        var seen = {}, out = [];
        c.units.forEach(function(x) { C.tools(x).forEach(function(t) { if (!seen[t.url]) { seen[t.url] = 1; out.push('<a class="tool" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.name) + '</a>'); } }); });
        return list(out); }, 'last') +
      '</div></div><p class="note">只有一版列出的先備，不代表其他版漏掉，因為各版手冊寫先備的詳細程度不同。</p>';
  }

  // ── 查課綱 ──
  function codePage() {
    var e = codes.filter(function(x) { return x.code === st.code; })[0] || codes[0]; st.code = e.code;
    var groups = {}; codes.forEach(function(x) { (groups[x.code.split('-')[1]] = groups[x.code.split('-')[1]] || []).push(x); });
    var shifted = codes.filter(function(x) { return x.shifted; });
    return '<p class="lead">選一條課綱，看各版放在哪個單元教。</p><div class="controls"><label>課綱代碼<select data-key="code">' +
      Object.keys(groups).map(function(g) { return '<optgroup label="' + g + ' 年級">' + options(groups[g].map(function(x) {
        return [x.code, x.code + '　' + x.text.split(/[：:。]/)[0].slice(0, 18)]; }), e.code) + '</optgroup>'; }).join('') + '</select></label>' + PRINT + '</div>' +
      '<div class="codebox"><strong>' + e.code + '</strong>　' + esc(e.text) + (e.shifted ? ' <span class="tag whole">排在不同學期</span>' : '') + '</div>' +
      '<div class="scroll"><table><thead><tr>' + C.keys.map(function(k) { return '<th>' + NAME[k] + '</th>'; }).join('') + '</tr></thead><tbody><tr>' +
      C.keys.map(function(k) { return '<td>' + (e.units[k].length ? list(e.units[k].map(function(u) { return unitLink(u); })) : '<span class="muted">這一版的手冊沒有把這一條列在單元裡</span>') + '</td>'; }).join('') +
      '</tr></tbody></table></div>' +
      '<div class="noprint"><h2>排在不同學期的課綱（' + shifted.length + ' 條）</h2><div class="quick">' +
      shifted.map(function(x) { return '<a class="code" data-go href="' + href({ code: x.code }) + '" title="' + esc(x.text) + '">' + x.code + '</a>'; }).join('') + '</div></div>' +
      '<p class="note">依各版教師手冊列出的課綱代碼整理。手冊沒有列，不代表課本沒教。</p>';
  }

  var PAGES = { overview: overviewPage, transfer: transferPage, progress: progressPage, unit: unitPage, code: codePage };
  var KEYS = { overview: ['only'], transfer: ['from', 'to', 'when'], progress: ['grade', 'diff'], unit: ['unit'], code: ['code'] };

  function href(change) {
    var s = Object.assign({}, st, change), q = new URLSearchParams({ tab: s.tab });
    KEYS[s.tab].forEach(function(k) { if (s[k]) q.set(k, s[k]); });
    return 'compare.html?' + q;
  }
  function read() {
    var q = new URLSearchParams(location.search);
    Object.keys(DEFAULTS).forEach(function(k) { st[k] = q.has(k) ? q.get(k) : (st[k] === undefined ? DEFAULTS[k] : st[k]); });
    if (!PAGES[st.tab]) st.tab = DEFAULTS.tab;
    ['from', 'to'].forEach(function(k) { if (C.keys.indexOf(st[k]) < 0) st[k] = DEFAULTS[k]; });
    if (!(+st.when >= 1 && +st.when <= 11)) st.when = DEFAULTS.when;
    if (!/^[1-6]?$/.test(st.only)) st.only = '';
    if (!/^[1-6]$/.test(st.grade)) st.grade = DEFAULTS.grade;
  }
  function render() {
    document.getElementById('tabs').innerHTML = TABS.map(function(t) {
      return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (st.tab === t[0]) + '">' + t[1] + '</button>'; }).join('');
    main.innerHTML = PAGES[st.tab]();
  }
  function go(change) {
    Object.assign(st, change); render();
    history.pushState(null, '', href({}));
  }

  document.addEventListener('click', function(ev) {
    var t = ev.target.closest('[data-tab]'); if (t) { go({ tab: t.dataset.tab }); document.querySelector('[data-tab=' + st.tab + ']').focus(); return; }
    if (ev.target.closest('[data-print]')) { window.print(); return; }
    var a = ev.target.closest('a[data-go]');
    if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
      ev.preventDefault(); history.pushState(null, '', a.getAttribute('href')); read(); render(); window.scrollTo(0, 0);
    }
  });
  document.addEventListener('change', function(ev) {
    var el = ev.target, key = el.dataset.key, pick = el.dataset.pick, sel;
    if (key) {
      var change = {}; change[key] = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value;
      go(change); sel = '[data-key=' + key + ']';
    } else if (pick) {
      var u = C.byId[st.unit], next = pick === 'ver' ? C.counterparts(u, el.value)[0]
        : C.data[C.verOf[u.id]].filter(function(x) { return x.grade === +el.value; })[0];
      go({ unit: next.id }); sel = '[data-pick=' + pick + ']';
    }
    if (sel) document.querySelector(sel).focus();
  });
  window.addEventListener('popstate', function() { st = {}; read(); render(); });

  Promise.all(Core.VERSIONS.map(function(v) { return v.file; }).concat('data/prep.json').map(function(file) {
    return fetch(file).then(function(r) { return r.ok ? r.json() : []; }).catch(function() { return []; });
  })).then(function(all) {
    PREP = all.pop();
    var data = {}; Core.VERSIONS.forEach(function(v, i) { data[v.key] = all[i]; });
    if (all.filter(function(x) { return x.length; }).length < 2) { main.textContent = '資料讀取失敗，請重新整理再試一次。'; return; }
    C = Core.create(data); codes = C.codeIndex(); read(); render();
  });
})();
