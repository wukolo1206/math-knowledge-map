// 版本比一比：比對邏輯（網頁與 node 測試共用，不碰畫面）
// 各版以康軒單元為共同對照點：非康軒單元的 kx 欄記錄對應的康軒單元。
// 加入新版本：在 VERSIONS 加一行，資料檔欄位與 units_hanlin.json 相同即可。
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CompareCore = factory();
})(typeof self !== 'undefined' ? self : this, function() {
  var VERSIONS = [
    { key: 'kangxuan', name: '康軒', file: 'data/units.json', year: '114' },
    { key: 'hanlin',   name: '翰林', file: 'data/units_hanlin.json', year: '115' },
    { key: 'nani',     name: '南一', file: 'data/units_nani.json', year: '115' },
  ];
  var PIVOT = 'kangxuan';
  // 差異總覽：排在不同學期的內容 [名稱, 康軒, 翰林, 南一]。學期由資料讀出；測試會檢查每列真的不同學期、且沒有漏掉的
  var TOPICS = [
    ['面積的大小比較', '2u-u5-面積的大小比較', 'hl-2a-u10', 'nn-2b-u10'],
    ['平面圖形', '2d-u3-平面圖形', 'hl-2b-u4', 'nn-2a-u10'],
    ['面積', '3u-u6-面積', 'hl-3b-u9', 'nn-3b-u5'],
    ['公升和毫升', '3u-u8-公升和毫升', 'hl-3b-u2', 'nn-3a-u7'],
    ['公斤和公克', '3d-u4-公斤和公克', 'hl-3a-u7', 'nn-3b-u6'],
    ['尋找規律', '3d-u3-尋找規律', 'hl-3a-u9', 'nn-3b-u2'],
    ['統計表', '3d-u9-統計表', 'hl-3a-u9', 'nn-3b-u10'],
    ['圓', '3d-u6-圓', 'hl-3b-u7', 'nn-3a-u9'],
    ['統計圖', '4u-u10-統計圖', 'hl-4a-u10', 'nn-4b-u5'],
    ['數量規律', '4d-u4-數量規律', 'hl-4b-u10', 'nn-4a-u7'],
    ['多位小數', '5u-u1-多位小數與加減', 'hl-5b-u1', 'nn-5b-u2'],
    ['折線圖', '5d-u5-大數與折線圖', 'hl-5a-u1', 'nn-5a-u1'],
    ['扇形', '5u-u5-多邊形與扇形', 'hl-5a-u10', 'nn-5b-u4'],
    ['線對稱圖形', '5u-u7-線對稱圖形', 'hl-5b-u10', 'nn-5a-u5'],
    ['時間的乘除', '5d-u9-時間的乘除', 'hl-5b-u6', 'nn-5a-u9'],
    ['圓面積', '6u-u7-圓面積與扇形面積', 'hl-6b-u2', 'nn-6a-u4'],
    ['速率', '6u-u8-認識速率', 'hl-6b-u3', 'nn-6a-u7'],
    ['放大圖、縮圖與比例尺', '6u-u9-放大圖-縮圖與比例尺', 'hl-6a-u7', 'nn-6b-u4'],
    ['基準量與比較量', '6d-u4-基準量與比較量', 'hl-6a-u5', 'nn-6b-u3']
  ];
  // 差異總覽：先備不同的單元 [康軒單元, 白話說明]。說明改了要同步改測試裡的對照
  var NOTES = [
    ['3d-u5-小數', '康軒從毫米和分數接過來；翰林、南一都從分數的加減接過來。'],
    ['4d-u7-等值分數', '康軒、南一把小數單元列為先備；翰林只列分數單元。'],
    ['5u-u4-擴分-約分與通分', '康軒、翰林都把因數、倍數的單元列為先備；南一列的都是分數單元。'],
    ['5d-u7-表面積', '南一在 5上認識正方體和長方體時就教表面積，比體積早；康軒、翰林在 5下，排在體積之後。'],
    ['6u-u6-圓周長與扇形周長', '翰林先教比與比值，再教圓周長；康軒、南一沒有把比與比值列為先備。'],
    ['6u-u8-認識速率', '康軒、翰林都先教比與比值；南一列的都是時間的單元。']
  ];

  function sem(u) { return (u.grade - 1) * 2 + u.semester; }
  function semName(s) { return Math.ceil(s / 2) + (s % 2 ? '上' : '下'); }
  function order(a, b) { return sem(a) - sem(b) || a.unit_number - b.unit_number; }
  function uniq(list) { return list.filter(function(x, i) { return list.indexOf(x) === i; }); }

  // data: { 版本key: [單元] }
  function create(data) {
    var keys = VERSIONS.map(function(v) { return v.key; }).filter(function(k) { return data[k] && data[k].length; });
    var byId = {}, verOf = {}, inverse = {};
    keys.forEach(function(k) {
      inverse[k] = {};
      data[k].forEach(function(u) { byId[u.id] = u; verOf[u.id] = k; });
    });
    keys.forEach(function(k) {
      if (k === PIVOT) return;
      data[k].forEach(function(u) {
        (u.kx || []).forEach(function(x) { (inverse[k][x.id] = inverse[k][x.id] || []).push(u); });
      });
    });

    function toPivot(u) {
      return verOf[u.id] === PIVOT ? [u] : (u.kx || []).map(function(x) { return byId[x.id]; }).filter(Boolean);
    }
    function link(u, p) { return (u.kx || []).filter(function(x) { return x.id === p.id; })[0]; }
    // 康軒單元 p 裡，單元 u 有教的概念
    function taught(u, p) {
      var skip = verOf[u.id] === PIVOT ? null : (link(u, p) || {}).skip;
      return (p.concepts || []).map(function(c) { return c.name; }).filter(function(n) { return !skip || skip.concepts.indexOf(n) < 0; });
    }
    // 對到同一個康軒單元還不夠（康軒的「容量與重量」在別版是兩個單元），要有一樣的概念才算對應
    function shares(a, b) {
      return toPivot(a).some(function(p) {
        if (!link(b, p)) return false;
        var t = taught(b, p);
        return taught(a, p).some(function(n) { return t.indexOf(n) >= 0; });
      });
    }
    // 單元 u 在 ver 版的對應單元
    function counterparts(u, ver) {
      if (verOf[u.id] === ver) return [u];
      var ps = toPivot(u);
      if (ver === PIVOT) return ps.slice().sort(order);
      var out = [];
      ps.forEach(function(p) { out = out.concat(inverse[ver][p.id] || []); });
      return uniq(out).filter(function(c) { return verOf[u.id] === PIVOT || shares(u, c); }).sort(order);
    }

    // 兩個單元是不是「只有部分內容相同」
    function isPartial(a, b) {
      function via(u, p) {
        if (u.id === p.id) return false;
        var x = (u.kx || []).filter(function(y) { return y.id === p.id; })[0];
        return x ? !!x.partial : null;
      }
      return !toPivot(a).some(function(p) { return via(a, p) === false && via(b, p) === false; });
    }

    // 原本讀 from、學到第 s 學期結束，轉到 to：to 已教而學生還沒學（或只學一部分）的單元
    function transferGap(from, to, s) {
      return data[to].filter(function(u) { return sem(u) <= s; }).sort(order).map(function(u) {
        var cs = counterparts(u, from);
        var late = cs.filter(function(c) { return sem(c) > s; });
        if (!late.length) return null;
        return { unit: u, whole: late.length === cs.length, late: late,
                 loose: late.every(function(c) { return isPartial(u, c); }),
                 done: cs.filter(function(c) { return sem(c) <= s; }) };
      }).filter(Boolean);
    }

    // 同一主題的單元歸成一列（有對應關係的連在一起）
    function progressRows(grade) {
      var pool = [];
      keys.forEach(function(k) { pool = pool.concat(data[k].filter(function(u) { return u.grade === grade; })); });
      // 上學期結束時，任兩版之間學生會缺的單元＝排在不同學期
      var marks = {};
      keys.forEach(function(a) { keys.forEach(function(b) {
        if (a !== b) transferGap(a, b, grade * 2 - 1).forEach(function(g) {
          [g.unit].concat(g.late).forEach(function(u) {
            if (marks[u.id] !== 'whole') marks[u.id] = g.whole ? 'whole' : 'part';
          });
        });
      }); });
      var seen = {}, rows = [];
      pool.forEach(function(start) {
        if (seen[start.id]) return;
        var row = {}, stack = [start];
        keys.forEach(function(k) { row[k] = []; });
        seen[start.id] = true;
        while (stack.length) {
          var u = stack.pop();
          row[verOf[u.id]].push(u);
          keys.forEach(function(k) {
            counterparts(u, k).forEach(function(c) { if (!seen[c.id]) { seen[c.id] = true; stack.push(c); } });
          });
        }
        var ms = [];
        keys.forEach(function(k) { row[k].sort(order).forEach(function(u) { if (marks[u.id]) ms.push(marks[u.id]); }); });
        rows.push({ units: row, marks: marks,
          shifted: ms.indexOf('whole') >= 0 ? 'whole' : ms.length ? 'part' : '',
          split: uniq(keys.map(function(k) { return row[k].length; })).length > 1 });
      });
      function first(r) { return keys.map(function(k) { return r.units[k][0]; }).filter(Boolean)[0]; }
      return rows.sort(function(a, b) { return order(first(a), first(b)); });
    }

    // 差異總覽；grade 空白＝全部年級。odd＝和另外兩版不同學期的那一版
    function overview(grade) {
      var ok = function(g) { return !grade || g === +grade; };
      var topics = TOPICS.map(function(t) {
        var units = {}, sems = {};
        VERSIONS.forEach(function(v, i) { if (byId[t[i + 1]]) { units[v.key] = byId[t[i + 1]]; sems[v.key] = sem(byId[t[i + 1]]); } });
        var odd = keys.filter(function(k) { return keys.filter(function(j) { return sems[j] === sems[k]; }).length === 1; });
        return { name: t[0], grade: units[PIVOT].grade, units: units, odd: keys.length > 2 && odd.length === 1 ? odd[0] : '' };
      }).filter(function(t) { return ok(t.grade); });
      var splits = [];
      [1, 2, 3, 4, 5, 6].filter(ok).forEach(function(g) {
        progressRows(g).forEach(function(r) { if (r.shifted !== 'whole' && (r.shifted || r.split)) splits.push({ grade: g, row: r }); });
      });
      var notes = NOTES.map(function(n) { return { unit: byId[n[0]], text: n[1], cols: compareUnit(byId[n[0]]) }; })
        .filter(function(n) { return ok(n.unit.grade); });
      return { topics: topics, splits: splits, notes: notes };
    }

    // 單元並排；每個先備／後續／課綱附上「幾版都有列」
    function compareUnit(u) {
      var cols = keys.map(function(k) {
        var us = counterparts(u, k), ids = us.map(function(x) { return x.id; });
        function gather(field) {
          var out = [];
          us.forEach(function(x) { out = out.concat(x[field]); });
          return uniq(out).filter(function(id) { return ids.indexOf(id) < 0 && byId[id]; })
            .map(function(id) { return byId[id]; }).sort(order);
        }
        var codes = {};
        us.forEach(function(x) { x.indicators.forEach(function(i) { codes[i.code] = true; }); });
        return { key: k, units: us, prerequisites: gather('prerequisites'), successors: gather('successors'),
                 codes: Object.keys(codes).sort(codeOrder) };
      });
      function shared(field, item, k) {
        return cols.filter(function(c) {
          if (c.key === k) return true;
          return counterparts(item, c.key).some(function(x) { return c[field].indexOf(x) >= 0; });
        }).length;
      }
      cols.forEach(function(c) {
        ['prerequisites', 'successors'].forEach(function(f) {
          c[f + 'Shared'] = c[f].map(function(x) { return shared(f, x, c.key); });
        });
        c.codesShared = c.codes.map(function(code) {
          return cols.filter(function(d) { return d.codes.indexOf(code) >= 0; }).length;
        });
      });
      return cols;
    }

    function tools(u) {
      var out = [];
      toPivot(u).forEach(function(p) {
        var skip = p === u ? null : link(u, p).skip;  // 這個版本沒教的部分，教具不列
        (p.tools || []).forEach(function(t) {
          if (skip && skip.tools.indexOf(t.url) >= 0) return;
          if (!out.some(function(o) { return o.url === t.url; })) out.push(t);
        });
      });
      return out;
    }

    // 學習內容（大寫開頭的代碼）在各版的位置
    function codeIndex() {
      var idx = {};
      keys.slice().reverse().forEach(function(k) {   // 康軒最後放；文字以先放的（取自課綱原文）為準
        data[k].forEach(function(u) {
          u.indicators.forEach(function(i) {
            if (!/^[A-Z]-\d-\d+$/.test(i.code)) return;
            var e = idx[i.code] = idx[i.code] || { code: i.code, text: i.text, units: {} };
            (e.units[k] = e.units[k] || []).push(u);
          });
        });
      });
      return Object.keys(idx).sort(codeOrder).map(function(c) {
        var e = idx[c];
        var sets = keys.map(function(k) {
          e.units[k] = (e.units[k] || []).sort(order);
          return uniq(e.units[k].map(sem)).join(',');
        });
        e.missing = keys.filter(function(k) { return !e.units[k].length; });
        e.shifted = !e.missing.length && uniq(sets).length > 1;
        return e;
      });
    }

    return { keys: keys, byId: byId, verOf: verOf, data: data, counterparts: counterparts, isPartial: isPartial, transferGap: transferGap,
             progressRows: progressRows, overview: overview, compareUnit: compareUnit, tools: tools, codeIndex: codeIndex };
  }

  function codeOrder(a, b) {
    var x = a.split('-'), y = b.split('-');
    var up = function(c) { return /[A-Z]/.test(c[0]) ? 0 : 1; };
    return up(a) - up(b) || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) ||
      'NSRDnsrd'.indexOf(x[0]) - 'NSRDnsrd'.indexOf(y[0]) || x[2] - y[2];
  }

  return { VERSIONS: VERSIONS, create: create, sem: sem, semName: semName };
});
