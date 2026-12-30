// map.js — 國小數學知識地圖
// 目前年級（保留供未來擴充用，地圖本身不特殊標示）
const CURRENT_GRADE = 3;
const CURRENT_SEMESTER = 2;

// 考古題資料（init() 載入後填入）
var examIndex = {};   // indicatorCode → [{year,grade,q_no,stem,options,answer,has_image,image_path}]

function buildExamIndex(questions) {
  examIndex = {};
  questions.forEach(function(q) {
    (q.indicators || []).forEach(function(code) {
      if (/^[a-z]/.test(code)) return; // 學習表現（小寫）好幾個單元共用，只用學習內容配題
      if (!examIndex[code]) examIndex[code] = [];
      examIndex[code].push(q);
    });
  });
}

function renderExamQuestions(unit) {
  var codes = (unit.indicators || []).map(function(i) { return i.code || i; });
  var seen = {};
  var qs = [];
  codes.forEach(function(code) {
    (examIndex[code] || []).forEach(function(q) {
      var key = q.year + '_' + q.grade + '_' + q.q_no;
      if (!seen[key]) { seen[key] = true; qs.push(q); }
    });
  });
  if (!qs.length) return '';

  var gradeMap = {3:'三',4:'四',5:'五',6:'六'};
  var items = qs.map(function(q) {
    var label = q.year + '年 ' + (gradeMap[q.grade]||q.grade) + '年級 第' + q.q_no + '題';
    var stem = q.stem || '';
    var syms = ['①','②','③','④'];
    var optHtml = '';
    if (!q.has_image && q.options && Object.keys(q.options).length) {
      optHtml = '<div class="exam-q-options">' +
        [1,2,3,4].filter(function(i){ return q.options[String(i)]; })
          .map(function(i){ return '<div class="exam-q-option">' + syms[i-1] + ' ' + q.options[String(i)] + '</div>'; })
          .join('') +
        '</div>';
    }
    var imgHtml = '';
    if (q.has_image) {
      imgHtml = q.image_path
        ? '<img src="' + q.image_path + '" class="exam-q-img" loading="lazy" onclick="document.getElementById(\'lightbox-img\').src=this.src;document.getElementById(\'lightbox\').classList.add(\'open\')">'
        : '<div class="exam-q-pending">（含圖，待補）</div>';
    }
    return '<div class="exam-q-item">' +
      '<div class="exam-q-label">' + label + '</div>' +
      (stem ? '<div class="exam-q-stem">' + stem + '</div>' : '') +
      optHtml + imgHtml +
    '</div>';
  }).join('');

  return '<div class="section-label exam-section-toggle" onclick="toggleExamSection(this)">'+
    '歷年考題（' + qs.length + '題）▾</div>' +
    '<div class="exam-section-body">' + items + '</div>';
}

function toggleExamSection(label) {
  var body = label.nextElementSibling;
  var open = body.style.display !== 'none';
  body.style.display = open ? 'none' : '';
  label.textContent = label.textContent.replace(open ? '▾' : '▸', open ? '▸' : '▾');
}

const DOMAIN_COLORS = {
  '數':  { bg: '#dbeafe', text: '#1d4ed8' },
  '計算':{ bg: '#d1fae5', text: '#065f46' },
  '量測':{ bg: '#fef3c7', text: '#92400e' },
  '空間':{ bg: '#ede9fe', text: '#5b21b6' },
  '關係':{ bg: '#fce7f3', text: '#9d174d' },
  '統計':{ bg: '#e0f2fe', text: '#0c4a6e' },
  '數與量':       { bg: '#dbeafe', text: '#1d4ed8' },  // 以下三個是學扶指標的主題
  '空間與形狀':   { bg: '#ede9fe', text: '#5b21b6' },
  '資料與不確定性':{ bg: '#e0f2fe', text: '#0c4a6e' },
};

const GRADE_LABELS = [
  [1,1],[1,2],[2,1],[2,2],[3,1],[3,2],
  [4,1],[4,2],[5,1],[5,2],[6,1],[6,2],
];

const STRANDS = {
  '整數位值': ['G1A-U1','G1A-U3','G1A-U6','G1B-U1','G1B-U6','G2A-U1','G2B-U1','G3A-U1','G4A-U1','G4B-U3'],
  '加減':    ['G1A-U4','G1A-U7','G1A-U8','G1B-U2','G1B-U4','G1B-U8','G2A-U2','G2A-U6','G2B-U2','G3A-U2'],
  '乘除':    ['G2A-U7','G2A-U9','G2B-U5','G2B-U6','G2B-U9','G3A-U4','G3A-U7','G3B-U2','G4A-U2','G4A-U4','G4A-U8','G4B-U1','G4B-U8','G5A-U8'],
  '分數':    ['G2B-U10','G3A-U9','G3B-U1','G4A-U9','G4B-U7','G5A-U4','G5A-U6','G5B-U2','G6A-U2','G6B-U1'],
  '小數':    ['G3B-U5','G4A-U7','G4B-U5','G4B-U7','G5A-U1','G5B-U4','G5B-U6','G5B-U8','G6A-U4','G6B-U1'],
  '因倍數':  ['G5A-U2','G5A-U3','G6A-U1'],
  '幾何':    ['G1A-U5','G1B-U3','G2B-U3','G2B-U8','G3A-U5','G3B-U6','G4A-U3','G4A-U6','G4B-U2','G5A-U5','G5A-U7','G5A-U10','G6A-U6','G6A-U9'],
  '量測':    ['G1A-U2','G1B-U5','G1B-U7','G2A-U3','G2A-U10','G2B-U7','G3A-U3','G3A-U8','G3B-U4','G4A-U5','G5B-U10'],
  '面積體積':['G2A-U5','G3A-U6','G4B-U6','G4B-U10','G5A-U9','G5B-U1','G5B-U3','G5B-U7','G6A-U7','G6B-U3'],
  '時間':    ['G1A-U9','G1B-U9','G2A-U8','G2B-U4','G3B-U8','G4B-U9','G5B-U9'],
  '規律關係':['G2A-U4','G3B-U3','G3B-U7','G4B-U4','G6A-U3'],
  '統計':    ['G3B-U9','G4A-U10','G5B-U5','G6B-U6'],
  '比率速率':['G5B-U8','G6A-U5','G6A-U8','G6B-U2','G6B-U4'],
  '綜合解題':['G6B-U5'],
};

const STRAND_COLORS = {
  '整數位值':'#78716c', '加減':'#ef4444', '乘除':'#10b981',
  '分數':'#ec4899',     '小數':'#06b6d4', '因倍數':'#8b5cf6',
  '幾何':'#6366f1',     '量測':'#f59e0b', '面積體積':'#f97316',
  '時間':'#0ea5e9',     '規律關係':'#14b8a6', '統計':'#84cc16',
  '比率速率':'#d946ef', '綜合解題':'#64748b',
};

let units = [];              // 目前顯示的版本
// 康軒以外的版本都用 kx 欄對到康軒單元；加新版本在這裡加一行（資料檔 data/units_<代號>.json）
const PUBLISHERS = { kangxuan: '康軒', hanlin: '翰林', nani: '南一' };
const OTHER_PUBS = ['hanlin', 'nani'];
const SOURCE_NOTE = { hanlin: '「教材地位」與手冊內的「學習地圖」。', nani: '「教材分析」。' };
const DATA = { kangxuan: [], hanlin: [], nani: [], xuefu: [], xuefuGaps: [] };  // xuefu 是學扶指標，畫面在 map-xuefu.js
let publisher = 'kangxuan';  // PUBLISHERS 的代號
let viewMode   = 'all';    // 'all' | 'click'
let cardMode   = 'side';   // 'side' | 'float'
let layoutMode = 'fixed';  // 'fixed' | 'auto'
let cardTab    = 'concepts'; // 'concepts' | 'relations' | 'sources'
let selectedId = null;
let filterCode = null;  // null = 正常模式；'N-3-1' 等 = 篩選模式
var toolsOnly = false;
let unitStrandColor = {};
let nodesDS, edgesDS, network, nodePositions;

// ── ID 對照 ────────────────────────────────────────────────────
function gToJsonId(gid) {
  var m = gid.match(/^G(\d)([AB])-U(\d+)$/);
  if (!m) return null;
  var grade = parseInt(m[1]), sem = m[2] === 'A' ? 1 : 2, no = parseInt(m[3]);
  var u = units.find(function(u) { return u.grade===grade && u.semester===sem && u.unit_number===no; });
  return u ? u.id : null;
}

function buildStrandColorMap() {
  Object.keys(STRANDS).forEach(function(name) {
    var color = STRAND_COLORS[name];
    STRANDS[name].forEach(function(gid) {
      var id = gToJsonId(gid);
      if (id && !unitStrandColor[id]) unitStrandColor[id] = color;
    });
  });
}

// 其他版本沒有自己的主線歸類，沿用第一個對應康軒單元的顏色
function buildOtherStrandColors() {
  OTHER_PUBS.forEach(function(pub) {
    DATA[pub].forEach(function(u) {
      var first = (u.kx || []).find(function(x) { return unitStrandColor[x.id]; });
      if (first) unitStrandColor[u.id] = unitStrandColor[first.id];
    });
  });
}

// 內容（概念、迷思、教具）的來源單元：康軒是自己，其他版本是對應的康軒單元
// kx 有 skip 時（康軒一個單元在這個版本拆成兩個），只留這個單元有教的
function onlyTaught(k, skip) {
  if (!skip) return k;
  var names = (k.concepts || []).map(function(c) { return c.name; });
  function taught(n) { return names.indexOf(n) !== -1 && skip.concepts.indexOf(n) === -1; }
  var copy = Object.assign({}, k);
  copy.concepts = (k.concepts || []).filter(function(c) { return taught(c.name); }).map(function(c) {
    var remark = (skip.remarks || {})[c.name], unsure = (skip.unsure || []).indexOf(c.name) !== -1;
    return unsure || remark ? Object.assign({}, c, { unsure: unsure, remark: remark }) : c;
  });
  copy.misconceptions = (k.misconceptions || []).filter(function(m) { return skip.misconceptions.indexOf(m.id) === -1; });
  copy.tools = k.tools.filter(function(t) { return skip.tools.indexOf(t.url) === -1; });
  copy.concept_relations = (k.concept_relations || []).filter(function(r) {
    return taught(r.from) || taught(r.to);
  }).map(function(r) {
    // 康軒在同一單元、這個版本分在不同單元的，改標成銜接
    return r.type === '同單元' && !(taught(r.from) && taught(r.to)) ? Object.assign({}, r, { type: '銜接' }) : r;
  });
  return copy;
}
function contentSources(unit) {
  if (unit.publisher === undefined) return [{ unit: unit, partial: false }];
  return (unit.kx || []).map(function(x) {
    var k = pubUnitById('kangxuan', x.id);
    return { unit: k && onlyTaught(k, x.skip), partial: !!x.partial, picked: !!x.skip };
  }).filter(function(s) { return s.unit; });
}
function hasTools(unit) {
  return contentSources(unit).some(function(s) { return s.unit.tools.length; });
}

function pubUnitById(pub, id) {
  return DATA[pub].find(function(u) { return u.id === id; });
}

// 切換版本；selectId 可直接打開另一版本的某個單元
function setPublisher(pub, selectId) {
  if (!DATA[pub] || !DATA[pub].length) return;
  if (pub !== publisher) {
    if (pub === 'xuefu' && selectedId) xfGrade = unitById(selectedId).grade; // 正在看幾年級的單元，就開幾年級的指標
    publisher = pub;
    units = DATA[pub];
    filterCode = null;
    toolsOnly = false;
    selectedId = null;
    layoutMode = 'fixed';
    network.setOptions({ physics: { enabled: false } });
    nodePositions = buildNodePositions();
    var ds = buildVisDatasets();
    nodesDS = ds.nodesDS;
    edgesDS = ds.edgesDS;
    network.setData({ nodes: nodesDS, edges: edgesDS });
    renderToolbar();
    clearHighlight();
    var url = new URL(window.location.href);
    if (pub !== 'kangxuan') url.searchParams.set('pub', pub);
    else url.searchParams.delete('pub');
    url.searchParams.delete('unit');
    window.history.replaceState(null, '', url);
  }
  if (selectId) selectUnit(selectId);
}

function buildNodePositions() {
  if (isXuefu()) return xfPositions();
  var SEM_IDX = {
    '1-1':0,'1-2':1,'2-1':2,'2-2':3,'3-1':4,'3-2':5,
    '4-1':6,'4-2':7,'5-1':8,'5-2':9,'6-1':10,'6-2':11
  };
  var pos = {};
  units.forEach(function(u) {
    pos[u.id] = { x: SEM_IDX[u.grade+'-'+u.semester] * 220, y: u.unit_number * 100 + 20 };
  });
  return pos;
}

function buildVisDatasets() {
  var nodeItems = units.map(function(u) {
    var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
    var sc = unitStrandColor[u.id];
    var border = sc || dc.text;
    var p = nodePositions[u.id];
    var xf = isXuefu();
    return {
      id: u.id,
      label: xf ? u.id + '\n' + xfLabel(u.title) : unitWhen(u) + (hasTools(u) ? ' 🎮' : '') + '\n' + u.title,
      title: xf ? unitWhen(u) + '・' + u.id + '・' + u.title : unitWhen(u) + ' U' + u.unit_number + '・' + u.title,
      hidden: baseHidden(u),
      x: p.x, y: p.y,
      fixed: { x: true, y: true },
      font: { size: xf ? 19 : 12, color: dc.text, face: 'system-ui', multi: false },
      color: {
        background: dc.bg, border: border,
        highlight: { background: dc.bg, border: border }
      },
      borderWidth: 3, borderWidthSelected: 4,
      shape: 'box', margin: 6,
      widthConstraint: { maximum: xf ? 175 : 110 }
    };
  });

  var edgeItems = [];
  var drawn = new Set();
  units.forEach(function(u) {
    (u.successors || []).forEach(function(sid) {
      var key = u.id + '|' + sid;
      if (drawn.has(key)) return;
      drawn.add(key);
      var toUnit = unitById(sid);
      edgeItems.push({
        id: key, from: u.id, to: sid, hidden: baseHidden(u) || !toUnit || baseHidden(toUnit),
        dashes: (toUnit && toUnit.grade !== u.grade) ? [5, 3] : false,
        color: { color: '#cbd5e1' },
        width: 1,
        arrows: { to: { enabled: true, scaleFactor: 0.5 } },
        smooth: { type: 'curvedCW', roundness: 0.1 }
      });
    });
  });

  return {
    nodesDS: new vis.DataSet(nodeItems),
    edgesDS: new vis.DataSet(edgeItems)
  };
}

function getDefaultNodeStyle(u) {
  var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
  var sc = unitStrandColor[u.id];
  var border = (viewMode === 'all' && sc) ? sc : dc.text;
  return {
    id: u.id,
    color: { background: dc.bg, border: border,
             highlight: { background: dc.bg, border: border } },
    borderWidth: 3, opacity: (toolsOnly && !hasTools(u)) ? 0.12 : 1
  };
}

// 只看有互動教具的單元：沒有教具的變淡
function toggleToolsOnly() {
  toolsOnly = !toolsOnly;
  if (filterCode) clearFilter();
  clearHighlight();
  renderToolbar();
}

function clearHighlight() {
  selectedId = null;
  nodesDS.update(units.map(function(u) {
    var p = nodePositions[u.id];
    return Object.assign(getDefaultNodeStyle(u), { hidden: baseHidden(u), x: p.x, y: p.y, fixed: { x: true, y: true } });
  }));
  resetEdges();
  document.getElementById('card-panel').innerHTML = emptyCardHTML();
  if (cardMode === 'float') {
    document.getElementById('float-card').classList.remove('visible');
  }
  if (isXuefu()) xfFit();
  else network.fit({ animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
}

function resetEdges() {
  edgesDS.update(edgesDS.get().map(function(e) {
    var a = unitById(e.from), b = unitById(e.to);
    return { id: e.id, hidden: !a || !b || baseHidden(a) || baseHidden(b), color: { color: '#cbd5e1' }, width: 1 };
  }));
}

function emptyCardHTML() {
  return '<div class="card-empty"><div><div style="font-size:48px;margin-bottom:12px">🗺️</div>' +
    '<div>' + (isXuefu() ? '點選一個指標<br>看它在三個版本的哪個單元<br>和 108 課綱差在哪裡' : '點選單元<br>查看知識脈絡') + '</div>' + (isXuefu() ? xfGradeGapsHTML() : '') + '</div></div>';
}

function filterByCode(code) {
  filterCode = code;
  var sel = document.getElementById('filter-code-select');
  if (sel) sel.value = code;

  var matchIds = new Set();
  units.forEach(function(u) {
    if ((u.indicators || []).some(function(ind) { return ind.code === code; })) {
      matchIds.add(u.id);
    }
  });
  var visibleIds = buildIndicatorContextIds(matchIds);
  if (isXuefu()) visibleIds.forEach(function(id) { if (!unitById(id) || baseHidden(unitById(id))) visibleIds.delete(id); }); // 別的年級沒有排位置

  nodesDS.update(units.map(function(u) {
    if (matchIds.has(u.id)) {
      var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
      return { id: u.id, opacity: 1,
               color: { background: dc.bg, border: '#1e293b',
                        highlight: { background: dc.bg, border: '#1e293b' } },
               borderWidth: 4, hidden: false };
    }
    if (visibleIds.has(u.id)) {
      return { id: u.id, opacity: 0.42, hidden: false, borderWidth: 2,
               color: { background: '#f8fafc', border: '#cbd5e1',
                        highlight: { background: '#f8fafc', border: '#94a3b8' } },
               className: 'filter-context' };
    }
    return { id: u.id, hidden: true };
  }));

  edgesDS.update(edgesDS.get().map(function(edge) {
    if (!visibleIds.has(edge.from) || !visibleIds.has(edge.to)) {
      return { id: edge.id, hidden: true };
    }
    var touchesMatch = matchIds.has(edge.from) || matchIds.has(edge.to);
    return {
      id: edge.id,
      hidden: false,
      color: { color: touchesMatch ? '#94a3b8' : 'rgba(203,213,225,0.35)' },
      width: touchesMatch ? 2 : 1
    };
  }));

  selectedId = null;
  renderFilterPanel(code, matchIds);
  renderToolbar();
  if (isXuefu()) {
    nodesDS.update(Array.from(visibleIds).map(function(i) { return { id: i, x: nodePositions[i].x, y: nodePositions[i].y }; }));
    xfFitChain(Array.from(visibleIds), function(i) { return nodePositions[i]; });
  }
  else network.fit({ nodes: Array.from(visibleIds), animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
}

function clearFilter() {
  filterCode = null;
  var sel = document.getElementById('filter-code-select');
  if (sel) sel.value = '';
  nodesDS.update(units.map(function(u) {
    return Object.assign(getDefaultNodeStyle(u), { hidden: baseHidden(u) });
  }));
  resetEdges();
  document.getElementById('card-panel').innerHTML = emptyCardHTML();
  renderToolbar();
}

function buildIndicatorContextIds(matchIds) {
  var visibleIds = new Set();
  matchIds.forEach(function(id) {
    visibleIds.add(id);
    var u = unitById(id);
    if (!u) return;
    (u.prerequisites || []).forEach(function(pid) { visibleIds.add(pid); });
    (u.successors || []).forEach(function(sid) { visibleIds.add(sid); });
  });
  return visibleIds;
}

function visibleNodeIdsForCurrentView() {
  if (!selectedId) return units.filter(function(u) { return !baseHidden(u); }).map(function(u) { return u.id; });
  var ids = new Set([selectedId]);
  allAncestors(selectedId).forEach(function(id) { ids.add(id); });
  allDescendants(selectedId).forEach(function(id) { ids.add(id); });
  return Array.from(ids);
}

function fitCurrentView() {
  if (!network) return;
  if (isXuefu()) return selectedId ? selectUnit(selectedId) : xfFit();
  network.fit({
    nodes: visibleNodeIdsForCurrentView(),
    animation: { duration: 450, easingFunction: 'easeInOutQuad' }
  });
}

function setZoomScale(value) {
  if (!network) return;
  if (value === 'fit') {
    fitCurrentView();
    setActiveZoomButton(value);
    return;
  }
  var scale = parseFloat(value);
  if (!scale) return;
  network.moveTo({
    scale: scale,
    animation: { duration: 350, easingFunction: 'easeInOutQuad' }
  });
  setActiveZoomButton(value);
}

function setActiveZoomButton(value) {
  document.querySelectorAll('[data-zoom]').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.zoom === value);
  });
}

function getIndicatorTextMap() {
  var codeTextByCode = {};
  units.forEach(function(u) {
    (u.indicators || []).forEach(function(ind) {
      if (ind.code && ind.text && !codeTextByCode[ind.code]) {
        codeTextByCode[ind.code] = ind.text;
      }
    });
  });
  return codeTextByCode;
}

function formatIndicatorOption(code, codeTextByCode) {
  var text = codeTextByCode[code] || '';
  if (text.length > 28) text = text.slice(0, 28) + '…';
  return text ? code + '｜' + text : code;
}

function toggleFilterUnit(id) {
  var el = document.getElementById('filter-unit-' + id);
  if (el) el.classList.toggle('collapsed');
}

function renderFilterPanel(code, matchIds) {
  var matchUnits = units.filter(function(u) { return matchIds.has(u.id); });
  matchUnits.sort(function(a, b) {
    return (a.grade * 2 + a.semester) - (b.grade * 2 + b.semester);
  });

  var codeText = '';
  for (var i = 0; i < matchUnits.length; i++) {
    var found = (matchUnits[i].indicators || []).find(function(ind) { return ind.code === code; });
    if (found && found.text) { codeText = found.text; break; }
  }

  var html = '<div class="filter-header">' +
    '<span class="filter-code-title">' + code + '</span>' +
    '<button class="filter-close" onclick="clearFilter()">✕</button>' +
    '</div>';

  if (codeText) {
    html += '<div class="filter-desc-text">' + codeText + '</div>';
  }

  var gradeSummary = Array.from(new Set(matchUnits.map(function(u) {
    return unitWhen(u);
  }))).join('、') || '無';
  var domainSummary = Array.from(new Set(matchUnits.map(function(u) { return u.domain; }))).join('、') || '無';
  html += '<div class="filter-summary-grid">' +
    '<div class="filter-summary-item"><div class="filter-summary-label">' + (isXuefu() ? '相關指標' : '相關單元') + '</div><div class="filter-summary-value">' + matchUnits.length + ' 個</div></div>' +
    '<div class="filter-summary-item"><div class="filter-summary-label">涵蓋年級</div><div class="filter-summary-value">' + gradeSummary + '</div></div>' +
    '<div class="filter-summary-item"><div class="filter-summary-label">領域</div><div class="filter-summary-value">' + domainSummary + '</div></div>' +
    '</div>';

  html += '<div class="filter-count">' + (isXuefu() ? '這一條課綱的學扶指標' : '符合此指標的單元') + '</div>';

  matchUnits.forEach(function(u) {
    var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
    var isCurrent = (u.grade === CURRENT_GRADE && u.semester === CURRENT_SEMESTER);
    var indicatorObjectives = (u.objectives || []);
    var objHTML = indicatorObjectives.map(function(o) {
      return '<li style="margin-bottom:3px">' + o + '</li>';
    }).join('');

    html += '<div class="filter-unit" id="filter-unit-' + u.id + '">' +
      '<div class="filter-unit-header" onclick="toggleFilterUnit(\'' + u.id + '\')">' +
        '<span class="card-badge" style="background:' + dc.bg + ';color:' + dc.text + ';margin:0;flex-shrink:0">' +
          unitWhen(u) + '・' + u.domain + '</span>' +
        '<span style="font-size:13px;font-weight:700;color:#1e293b">' + u.title + '</span>' +
        (isCurrent ? '<span class="current-grade-badge">現正授課</span>' : '') +
        '<span class="filter-unit-toggle">▼</span>' +
      '</div>' +
      '<div class="filter-unit-body">' +
        '<ul class="filter-objective-list">' + objHTML + '</ul>' +
        '<button class="filter-locate-btn" onclick="focusFilterUnit(\'' + u.id + '\')">' + (isXuefu() ? '看這個指標' : '定位地圖') + '</button>' +
      '</div>' +
    '</div>';
  });

  document.getElementById('card-panel').innerHTML = html;
}

function focusFilterUnit(id) {
  var unit = unitById(id);
  if (!unit) return;
  if (isXuefu()) { filterCode = null; renderToolbar(); selectUnit(id); return; }
  network.selectNodes([id]);
  network.focus(id, {
    scale: 1.15,
    animation: { duration: 450, easingFunction: 'easeInOutQuad' }
  });
}

// ── 輔助函式 ───────────────────────────────────────────────────
function unitWhen(u) { return u.semester ? u.grade + '年' + semLabel(u.semester) : u.grade + '年級'; }  // 學扶指標不分上下學期
function semLabel(s) { return s === 1 ? '上' : '下'; }
function gradeLabel(g, s) { return g + semLabel(s); }
function unitById(id) { return units.find(function(u) { return u.id === id; }); }

function allAncestors(id) {
  var visited = new Set(), queue = [id];
  while (queue.length) {
    var u = unitById(queue.shift());
    if (!u) continue;
    u.prerequisites.forEach(function(p) { if (!visited.has(p)) { visited.add(p); queue.push(p); } });
  }
  return visited;
}
function allDescendants(id) {
  var visited = new Set(), queue = [id];
  while (queue.length) {
    var u = unitById(queue.shift());
    if (!u) continue;
    u.successors.forEach(function(s) { if (!visited.has(s)) { visited.add(s); queue.push(s); } });
  }
  return visited;
}

function buildChain(id) {
  var up = [], cur = id, n = 0;
  while (cur && n++ < 30) {
    var u = unitById(cur); if (!u) break;
    up.unshift(cur);
    var preds = u.prerequisites.map(unitById).filter(Boolean)
      .sort(function(a,b){ return (a.grade*2+a.semester)-(b.grade*2+b.semester); });
    cur = preds.length ? preds[0].id : null;
  }
  var dn = [], cur2 = id; n = 0;
  while (cur2 && n++ < 30) {
    var u2 = unitById(cur2); if (!u2) break;
    if (cur2 !== id) dn.push(cur2);
    var succs = u2.successors.map(unitById).filter(Boolean)
      .sort(function(a,b){ return (a.grade*2+a.semester)-(b.grade*2+b.semester); });
    cur2 = succs.length ? succs[0].id : null;
  }
  return up.concat(dn);
}

// ── 子圖位置計算 ──────────────────────────────────────────────
function calcSubgraphPositions(id, ancestors, descendants) {
  var levels = {};
  levels[id] = 0;

  // BFS upward (prerequisites → negative levels)
  var queue = [{ nid: id, level: 0 }];
  while (queue.length) {
    var item = queue.shift();
    var u = unitById(item.nid);
    if (!u) continue;
    u.prerequisites.forEach(function(pid) {
      if (ancestors.has(pid) && !(pid in levels)) {
        levels[pid] = item.level - 1;
        queue.push({ nid: pid, level: item.level - 1 });
      }
    });
  }

  // BFS downward (successors → positive levels)
  queue = [{ nid: id, level: 0 }];
  while (queue.length) {
    var item = queue.shift();
    var u = unitById(item.nid);
    if (!u) continue;
    u.successors.forEach(function(sid) {
      if (descendants.has(sid) && !(sid in levels)) {
        levels[sid] = item.level + 1;
        queue.push({ nid: sid, level: item.level + 1 });
      }
    });
  }

  // Group nodes by level, then assign x/y
  var byLevel = {};
  Object.keys(levels).forEach(function(nid) {
    var lv = levels[nid];
    if (!byLevel[lv]) byLevel[lv] = [];
    byLevel[lv].push(nid);
  });

  var positions = {};
  Object.keys(byLevel).forEach(function(lv) {
    var nodes = byLevel[lv];
    nodes.forEach(function(nid, i) {
      positions[nid] = {
        x: (i - (nodes.length - 1) / 2) * 180,
        y: parseInt(lv) * 150
      };
    });
  });
  return positions;
}

function buildLayeredLists(id) {
  var prereqLayers = [];
  var visited = new Set([id]);
  var currentLayer = (unitById(id).prerequisites || []).filter(function(pid) {
    if (!unitById(pid) || visited.has(pid)) return false;
    visited.add(pid);
    return true;
  });
  while (currentLayer.length) {
    prereqLayers.push(currentLayer.slice());
    var nextLayer = [];
    currentLayer.forEach(function(pid) {
      var pu = unitById(pid);
      if (!pu) return;
      (pu.prerequisites || []).forEach(function(ppid) {
        if (unitById(ppid) && !visited.has(ppid)) { visited.add(ppid); nextLayer.push(ppid); }
      });
    });
    currentLayer = nextLayer;
  }

  var succLayers = [];
  visited = new Set([id]);
  currentLayer = (unitById(id).successors || []).filter(function(sid) {
    if (!unitById(sid) || visited.has(sid)) return false;
    visited.add(sid);
    return true;
  });
  while (currentLayer.length) {
    succLayers.push(currentLayer.slice());
    var nextLayer = [];
    currentLayer.forEach(function(sid) {
      var su = unitById(sid);
      if (!su) return;
      (su.successors || []).forEach(function(ssid) {
        if (unitById(ssid) && !visited.has(ssid)) { visited.add(ssid); nextLayer.push(ssid); }
      });
    });
    currentLayer = nextLayer;
  }

  return { prereqLayers: prereqLayers, succLayers: succLayers };
}

function setCardTab(tab) {
  cardTab = tab;
  if (!selectedId) return;
  var unit = unitById(selectedId);
  if (unit) renderCard(unit, selectedId);
}

// ── 工具列 ────────────────────────────────────────────────────

// ── 選取單元 ──────────────────────────────────────────────────
function selectUnit(id) {
  var unit = unitById(id);
  if (!unit) return;
  selectedId = id;
  if (isXuefu()) xfSetGrade(unit.grade);

  var ancestors   = allAncestors(id);
  var descendants = allDescendants(id);
  var visible = new Set([id]);
  ancestors.forEach(function(aid) { visible.add(aid); });
  descendants.forEach(function(did) { visible.add(did); });

  var subPos = calcSubgraphPositions(id, ancestors, descendants);

  nodesDS.update(units.map(function(u) {
    if (!visible.has(u.id)) {
      return { id: u.id, hidden: true };
    }
    var p = subPos[u.id] || nodePositions[u.id];
    var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
    var colorStyle;
    if (u.id === id) {
      colorStyle = { color: { background: dc.bg, border: '#1e293b',
                    highlight: { background: dc.bg, border: '#1e293b' } }, borderWidth: 4 };
    } else if (ancestors.has(u.id)) {
      colorStyle = { color: { background: '#fff7ed', border: '#f97316',
                    highlight: { background: '#fff7ed', border: '#f97316' } }, borderWidth: 3 };
    } else {
      colorStyle = { color: { background: '#f0fdf4', border: '#22c55e',
                    highlight: { background: '#f0fdf4', border: '#22c55e' } }, borderWidth: 3 };
    }
    return Object.assign({ id: u.id, hidden: false, opacity: 1, x: p.x, y: p.y, fixed: { x: true, y: true } }, colorStyle);
  }));

  edgesDS.update(edgesDS.get().map(function(edge) {
    if (!visible.has(edge.from) || !visible.has(edge.to)) {
      return { id: edge.id, hidden: true };
    }
    var isPrereq = ancestors.has(edge.from) && (ancestors.has(edge.to) || edge.to === id);
    var isSucc   = (edge.from === id || descendants.has(edge.from)) && descendants.has(edge.to);
    var color = isPrereq ? '#f97316' : (isSucc ? '#22c55e' : '#cbd5e1');
    var width = (isPrereq || isSucc) ? 2.5 : 1;
    return { id: edge.id, hidden: false, color: { color: color }, width: width };
  }));

  if (isXuefu()) xfFitChain(Array.from(visible), function(i) { return subPos[i] || nodePositions[i]; });
  else network.fit({ nodes: Array.from(visible), animation: { duration: 500, easingFunction: 'easeInOutQuad' } });
  renderCard(unit, id);
}

// ── 卡片 ──────────────────────────────────────────────────────
// 其他版本的對應單元（AI 依課綱與內容判斷，不是出版社提供）
function unitsForKx(pub, kxId) {
  var out = [];
  DATA[pub].forEach(function(u) {
    (u.kx || []).forEach(function(x) { if (x.id === kxId) out.push({ unit: u, partial: !!x.partial }); });
  });
  return out;
}

function crossPairs(unit, other) {
  if (publisher === 'kangxuan') return unitsForKx(other, unit.id);
  if (other === 'kangxuan') {
    return (unit.kx || []).map(function(x) { return { unit: pubUnitById('kangxuan', x.id), partial: !!x.partial }; });
  }
  // 兩個都不是康軒：透過共同對到的康軒單元找；有一條兩邊都完整對到就不算部分
  // 對到同一個康軒單元還不夠（康軒的「容量與重量」在別版是兩個單元），要有一樣的概念才算對應
  function names(k, x) { return onlyTaught(k, x.skip).concepts.map(function(c) { return c.name; }); }
  var found = {}, out = [];
  (unit.kx || []).forEach(function(x) {
    var k = pubUnitById('kangxuan', x.id), mine = names(k, x);
    unitsForKx(other, x.id).forEach(function(p) {
      var theirs = names(k, p.unit.kx.filter(function(y) { return y.id === x.id; })[0]);
      if (!mine.some(function(n) { return theirs.indexOf(n) >= 0; })) return;
      var partial = !!x.partial || p.partial;
      if (found[p.unit.id]) found[p.unit.id].partial = found[p.unit.id].partial && partial;
      else { found[p.unit.id] = { unit: p.unit, partial: partial }; out.push(found[p.unit.id]); }
    });
  });
  return out;
}

var PREP = {}; // 單元 → 備課對照頁（data/prep.json，由 31_學扶數學/docs/三版對照_四年級/build.py 產生）

function crossPublisherHTML(unit) {
  var html = Object.keys(PUBLISHERS).filter(function(k) { return k !== publisher && DATA[k].length; }).map(function(other) {
    var pairs = crossPairs(unit, other).filter(function(p) { return p.unit; });
    if (!pairs.length) return '';
    return '<div class="section-label">' + PUBLISHERS[other] + '版的對應單元</div>' +
      pairs.map(function(p) {
        return '<div class="layer-item cross-item" onclick="setPublisher(\'' + other + '\',\'' + p.unit.id + '\')">' +
          '<span class="layer-grade">' + p.unit.grade + '年' + semLabel(p.unit.semester) + '</span>' +
          '<span class="layer-title">' + p.unit.title +
            (p.partial ? '<span class="cross-partial">部分內容相同</span>' : '') +
            (hasTools(p.unit) ? ' 🎮' : '') + '</span></div>';
      }).join('');
  }).join('');
  return html && html +
    (PREP[unit.id] ? '<a class="cross-compare" href="' + PREP[unit.id] + '">三版備課對照 →</a><br>' : '') +
    '<a class="cross-compare" href="compare.html?tab=unit&unit=' + encodeURIComponent(unit.id) + '">並排比較各版 →</a>';
}

function correctionsHTML(unit) {
  if (!unit.corrections || !unit.corrections.length) return '';
  return unit.corrections.map(function(c) {
    var t = unitById(c.to);
    return '<div class="source-note">' + c.side + '「' + t.title + '」：手冊印的是「' + c.original +
      '」，但那一格寫的內容是「' + t.title + '」，所以連到這裡。</div>';
  }).join('');
}

function renderCard(unit, selectedId) {
  var panel = cardMode === 'float'
    ? document.getElementById('float-card-body')
    : document.getElementById('card-panel');
  if (cardMode === 'float') {
    document.getElementById('float-card').classList.add('visible');
  }
  if (isXuefu()) { panel.innerHTML = xfCardHTML(unit); panel.scrollTop = 0; return; }
  var dc = DOMAIN_COLORS[unit.domain] || { bg:'#e2e8f0', text:'#475569' };

  var lists = buildLayeredLists(selectedId);
  var directPrereq = lists.prereqLayers[0] || [];
  var directSucc   = lists.succLayers[0]   || [];

  function directLayerHTML(ids, cls) {
    if (!ids.length) return '<div class="empty-hint">無</div>';
    return ids.map(function(nid) {
      var u = unitById(nid); if (!u) return '';
      var sl = u.semester === 1 ? '上' : '下';
      return '<div class="layer-item ' + cls + '" onclick="selectUnit(\'' + nid + '\')">' +
        '<span class="layer-grade">' + u.grade + '年' + sl + '</span>' +
        '<span class="layer-title">' + u.title + '</span></div>';
    }).join('');
  }

  var prereqHTML = directLayerHTML(directPrereq, 'prereq-item');
  var succHTML   = directLayerHTML(directSucc,   'succ-item');

  var indHTML = unit.indicators.length
    ? unit.indicators.map(function(i) {
        return '<div class="indicator-item">' +
          '<div class="indicator-code" onclick="filterByCode(\'' + i.code + '\')" title="點擊篩選此代碼">' +
            i.code +
          '</div>' + i.text +
        '</div>';
      }).join('') : '<div class="empty-hint">待填入</div>';

  var actHTML = unit.activities.length
    ? unit.activities.map(function(a,i) {
        return '<div class="activity-item"><div class="activity-num">'+(i+1)+'</div><span>'+a+xfActInds(unit, i+1)+'</span></div>';
      }).join('') : '<div class="empty-hint">' + (publisher === 'kangxuan' ? '待填入' : '這個單元的活動名稱待補') + '</div>';

  var isOther = publisher !== 'kangxuan';
  var sources = contentSources(unit);
  // 逐一列出來源單元的內容；其他版本在每段前標明取自哪個康軒單元
  function fromSources(render) {
    return sources.map(function(s) {
      var html = render(s.unit);
      if (!html || !isOther) return html;
      return '<div class="borrowed-from">取自康軒 ' + gradeLabel(s.unit.grade, s.unit.semester) + '第' + s.unit.unit_number +
        '單元「' + s.unit.title + '」' + (s.partial || s.picked ? '<span class="cross-partial">' + (s.picked ? '只列這個單元有教的' : '部分內容相同') + '</span>' : '') + '</div>' + html;
    }).join('');
  }
  function sourceNote(note, style) {
    return note ? '<div class="source-note"' + (style || '') + '>' + (isOther ? '康軒教材：' : '') + note + '</div>' : '';
  }

  var toolItems = fromSources(function(u) {
    return u.tools.length ? '<div class="tool-list">' + u.tools.map(function(t) {
      return '<a href="'+t.url+'" target="_blank" rel="noopener" class="tool-link">'+t.name+' →</a>';
    }).join('') + '</div>' : '';
  });
  var toolsHTML = toolItems ? '<div class="section-label">互動教具</div>' + toolItems : '';

  var notesHTML = unit.notes
    ? '<div class="section-label">備課提醒</div><div class="notes-box">'+unit.notes+'</div>' : '';

  var objHTML = unit.objectives.length
    ? '<ul class="objectives-list">' +
        unit.objectives.map(function(o) { return '<li>'+o+'</li>'; }).join('') + '</ul>'
    : '<div class="empty-hint">待填入</div>';

  var conceptHTML = fromSources(function(u) {
    return (u.concepts || []).map(function(c) {
      return '<div class="concept-card">' +
        '<div class="concept-name">' + c.name + (c.unsure ? '<span class="cross-partial">手冊目標沒寫到，待確認</span>' : '') + '</div>' +
        '<div class="concept-desc">' + c.description + '</div>' +
        (c.remark ? '<div class="concept-desc concept-remark"><strong>這個版本：</strong>' + c.remark + '</div>' : '') +
        sourceNote(c.source_note) +
      '</div>';
    }).join('');
  });

  var misconceptionHTML = fromSources(function(u) {
    return (u.misconceptions || []).map(function(m) {
      return '<div class="notes-box" style="margin-bottom:6px">' +
        '<div style="font-weight:700;margin-bottom:2px">' + m.name + '</div>' +
        '<div>' + m.description + '</div>' +
        sourceNote(m.source_note, ' style="color:#a16207"') +
      '</div>';
    }).join('');
  });

  // 這個版本先後順序和康軒相反的銜接（hide_relations）不顯示
  var hideRelations = (unit.hide_relations || []).map(function(p) { return p.join('→'); });
  var relationCount = 0;
  var relationHTML = fromSources(function(u) {
    var rels = (u.concept_relations || []).filter(function(r) {
      return hideRelations.indexOf(r.from + '→' + r.to) === -1;
    });
    relationCount += rels.length;
    return rels.length ? '<ul class="relation-list">' +
        rels.map(function(r) {
          return '<li><strong>' + r.type + '</strong>：' + r.from + ' → ' + r.to +
            (r.note ? '<br><span class="relation-note">' + r.note + '</span>' : '') + '</li>';
        }).join('') + '</ul>'
    : '';
  });

  function tabButton(tab, label) {
    return '<button class="card-tab-btn' + (cardTab === tab ? ' active' : '') +
      '" onclick="setCardTab(\'' + tab + '\')">' + label + '</button>';
  }

  var conceptCount = (unit.concepts || []).length;
  var sourceCount = (unit.indicators || []).length + (unit.activities || []).length;
  var summaryHTML = '<div class="card-summary">' +
    '核心概念 ' + conceptCount + ' 個，直接先備 ' + directPrereq.length +
    ' 個，直接後續 ' + directSucc.length + ' 個。' +
    '</div>';

  var crossHTML = crossPublisherHTML(unit);
  if (isOther) {
    summaryHTML = '<div class="card-summary">直接先備 ' + directPrereq.length +
      ' 個，直接後續 ' + directSucc.length + ' 個。</div>';
  }

  var tab = cardTab;
  var bodyHTML = '';
  if (tab === 'xuefu') {
    bodyHTML = xfUnitTab(unit);
  } else if (isOther && tab === 'sources') {
    bodyHTML =
      '<div class="section-label">課綱指標</div>' + indHTML +
      '<div class="section-label">學習目標</div>' + objHTML +
      '<div class="source-note">依教師手冊的目標改寫成較短的句子，完整內容請看手冊。</div>' +
      '<div class="section-label">課本活動</div>' + actHTML +
      '<div class="section-label">資料來源</div>' +
      '<div class="source-note">' + unit.source + SOURCE_NOTE[publisher] + '</div>' +
      correctionsHTML(unit) +
      renderExamQuestions(unit);
  } else if (tab === 'concepts') {
    bodyHTML =
      (conceptHTML ? '<div class="section-label">核心概念</div>' + conceptHTML : '<div class="empty-hint">待填入核心概念</div>') +
      (misconceptionHTML ? '<div class="section-label">容易卡住的點</div>' + misconceptionHTML : '') +
      '<div class="section-label">直接先備（' + directPrereq.length + '個）</div>' + prereqHTML +
      '<div class="section-label">直接後續（' + directSucc.length + '個）</div>' + succHTML;
  } else if (tab === 'relations') {
    bodyHTML =
      (relationHTML ? '<div class="section-label">概念銜接（' + relationCount + '條）</div>' +
        (isOther ? '<div class="source-note">說明中提到的年級，是康軒教材的年級。</div>' : '') + relationHTML : '<div class="empty-hint">尚無概念銜接資料</div>') +
      '<div class="section-label">知識地圖先備</div>' + prereqHTML +
      '<div class="section-label">知識地圖後續</div>' + succHTML;
  } else {
    bodyHTML =
      '<div class="section-label">課綱指標</div>' + indHTML +
      '<div class="section-label">學習目標</div>' + objHTML +
      '<div class="section-label">課本活動</div>' + actHTML +
      notesHTML +
      renderExamQuestions(unit);
  }

  panel.innerHTML =
    '<div class="card-content">' +
      '<span class="card-badge" style="background:'+dc.bg+';color:'+dc.text+'">' +
        (isOther ? PUBLISHERS[publisher] + '・' : '') + gradeLabel(unit.grade,unit.semester)+'・'+unit.domain+'</span>' +
      '<div class="card-title">'+unit.title+'</div>' +
      summaryHTML +
      toolsHTML +
      crossHTML +
      xfUnitChip(unit) +
      '<div class="card-tabs">' +
        tabButton('concepts', '概念') +
        tabButton('relations', '關聯') +
        tabButton('sources', '來源') +
        tabButton('xuefu', '學扶') +
      '</div>' +
      bodyHTML +
    '</div>';
}

// ── 初始化 ────────────────────────────────────────────────────

function renderToolbar() {
  var tb = document.getElementById('toolbar');
  tb.innerHTML = '';

  // 版本切換
  var pubs = Object.keys(PUBLISHERS).filter(function(k) { return DATA[k].length; });
  if (pubs.length > 1) {
    var pubLbl = document.createElement('span');
    pubLbl.className = 'tb-label'; pubLbl.textContent = '版本'; pubLbl.style.cursor = 'default';
    tb.appendChild(pubLbl);
    pubs.forEach(function(pub) {
      var btn = document.createElement('button');
      btn.className = 'mode-btn' + (publisher === pub ? ' active' : '');
      btn.textContent = PUBLISHERS[pub]; btn.dataset.pub = pub;
      btn.onclick = function() { setPublisher(pub); };
      tb.appendChild(btn);
    });
    if (DATA.xuefu.length) {
      var xfBtn = document.createElement('button');
      xfBtn.className = 'mode-btn xf-btn' + (isXuefu() ? ' active' : '');
      xfBtn.textContent = '學扶指標'; xfBtn.dataset.pub = 'xuefu';
      xfBtn.onclick = function() { setPublisher('xuefu'); };
      tb.appendChild(xfBtn);
    }
    var cmpLink = document.createElement('a');
    cmpLink.href = 'compare.html';
    cmpLink.id = 'compare-link';
    cmpLink.textContent = '🔀 版本比一比';
    cmpLink.style.cssText = 'padding:3px 12px;border-radius:16px;border:1.5px solid #cbd5e1;background:white;color:#64748b;font-size:11px;text-decoration:none;display:inline-flex;align-items:center;gap:4px;';
    tb.appendChild(cmpLink);
    var sepPub = document.createElement('div'); sepPub.className = 'tb-sep'; tb.appendChild(sepPub);
  }

  if (isXuefu()) xfGradeButtons(tb);
  else {
  // 主線群組
  var strandLbl = document.createElement('span');
  strandLbl.className = 'tb-label'; strandLbl.textContent = '主線';
  strandLbl.title = '展開/收起圖例'; strandLbl.onclick = toggleLegend;
  tb.appendChild(strandLbl);
  [['全線標示','all'],['點選高亮','click']].forEach(function(pair) {
    var btn = document.createElement('button');
    btn.className = 'mode-btn' + (viewMode === pair[1] ? ' active' : '');
    btn.textContent = pair[0]; btn.dataset.strand = pair[1];
    btn.onclick = function() { setStrandMode(pair[1]); };
    tb.appendChild(btn);
  });

  var sep1 = document.createElement('div'); sep1.className = 'tb-sep'; tb.appendChild(sep1);

  // 佈局群組
  var layoutLbl = document.createElement('span');
  layoutLbl.className = 'tb-label'; layoutLbl.textContent = '佈局';
  tb.appendChild(layoutLbl);
  [['固定年級','fixed'],['自動排列','auto']].forEach(function(pair) {
    var btn = document.createElement('button');
    btn.className = 'mode-btn' + (layoutMode === pair[1] ? ' active' : '');
    btn.textContent = pair[0]; btn.dataset.layout = pair[1];
    btn.onclick = function() { setLayout(pair[1]); };
    tb.appendChild(btn);
  });

  var sep2 = document.createElement('div'); sep2.className = 'tb-sep'; tb.appendChild(sep2);
  }

  // 卡片群組
  var cardLbl = document.createElement('span');
  cardLbl.className = 'tb-label'; cardLbl.textContent = '卡片';
  tb.appendChild(cardLbl);
  [['側欄','side'],['浮窗','float']].forEach(function(pair) {
    var btn = document.createElement('button');
    btn.className = 'mode-btn' + (cardMode === pair[1] ? ' active' : '');
    btn.textContent = pair[0]; btn.dataset.card = pair[1];
    btn.onclick = function() { setCardMode(pair[1]); };
    tb.appendChild(btn);
  });

  var sep3 = document.createElement('div'); sep3.className = 'tb-sep'; tb.appendChild(sep3);

  // 搜尋框
  var search = document.createElement('input');
  search.id = 'search-box'; search.placeholder = isXuefu() ? '搜尋指標…' : '搜尋單元…';
  search.oninput = function() { applySearch(this.value.trim()); };
  tb.appendChild(search);

  var sep4 = document.createElement('div'); sep4.className = 'tb-sep'; tb.appendChild(sep4);

  [
    ['100%', '1'],
    ['75%', '0.75'],
    ['50%', '0.5'],
    ['125%', '1.25'],
    ['150%', '1.5'],
    ['200%', '2'],
    ['適合畫面', 'fit']
  ].forEach(function(pair) {
    var btn = document.createElement('button');
    btn.className = 'zoom-btn' + (pair[1] === 'fit' ? ' zoom-fit-btn' : '');
    btn.textContent = pair[0];
    btn.dataset.zoom = pair[1];
    btn.onclick = function() { setZoomScale(pair[1]); };
    if (pair[1] === '1') btn.classList.add('active');
    tb.appendChild(btn);
  });

  var sepZoom = document.createElement('div'); sepZoom.className = 'tb-sep'; tb.appendChild(sepZoom);

  var filterSelect = document.createElement('select');
  filterSelect.id = 'filter-code-select';
  filterSelect.className = 'tb-select';
  var defaultOpt = document.createElement('option');
  defaultOpt.value = ''; defaultOpt.textContent = '課綱代碼';
  filterSelect.appendChild(defaultOpt);

  var allCodes = [];
  var codeTextByCode = getIndicatorTextMap();
  units.forEach(function(u) {
    if (baseHidden(u)) return;
    (u.indicators || []).forEach(function(ind) {
      if (allCodes.indexOf(ind.code) === -1) allCodes.push(ind.code);
    });
  });
  allCodes.sort().forEach(function(code) {
    var opt = document.createElement('option');
    opt.value = code; opt.textContent = formatIndicatorOption(code, codeTextByCode);
    filterSelect.appendChild(opt);
  });

  filterSelect.value = filterCode || '';
  filterSelect.onchange = function() {
    if (this.value) filterByCode(this.value);
    else clearFilter();
  };
  tb.appendChild(filterSelect);

  renderFilterChip(tb);

  var toolsBtn = document.createElement('button');
  toolsBtn.className = 'mode-btn' + (toolsOnly ? ' active' : '');
  toolsBtn.textContent = '🎮 只看有教具的單元';
  toolsBtn.onclick = toggleToolsOnly;
  if (!isXuefu()) tb.appendChild(toolsBtn);

  var sepStats = document.createElement('div'); sepStats.className = 'tb-sep'; tb.appendChild(sepStats);

  var statsLink = document.createElement('a');
  statsLink.href = 'stats.html';
  statsLink.target = '_blank';
  statsLink.innerHTML = '📊 試題分析';
  statsLink.style.cssText = 'padding:3px 12px;border-radius:16px;border:1.5px solid #cbd5e1;background:white;color:#64748b;font-size:11px;text-decoration:none;display:inline-flex;align-items:center;gap:4px;';
  tb.appendChild(statsLink);

  var examLink = document.createElement('a');
  examLink.href = 'https://wukolo1206.github.io/past-exam-trainer/';
  examLink.target = '_blank';
  examLink.innerHTML = '📝 考古題練習';
  examLink.style.cssText = 'padding:3px 12px;border-radius:16px;border:1.5px solid #cbd5e1;background:white;color:#64748b;font-size:11px;text-decoration:none;display:inline-flex;align-items:center;gap:4px;';
  tb.appendChild(examLink);

  buildLegend();
}

function renderFilterChip(toolbar) {
  if (!filterCode) return;
  var codeTextByCode = getIndicatorTextMap();
  var label = formatIndicatorOption(filterCode, codeTextByCode);
  var chip = document.createElement('span');
  chip.className = 'filter-chip';
  chip.title = label;
  chip.innerHTML = '<span>' + label + '</span><button type="button" aria-label="清除指標篩選">×</button>';
  chip.querySelector('button').onclick = clearFilter;
  toolbar.appendChild(chip);
}

function buildLegend() {
  var leg = document.getElementById('strand-legend');
  leg.innerHTML = '';
  Object.keys(STRAND_COLORS).forEach(function(name) {
    var item = document.createElement('span');
    item.className = 'legend-item';
    item.innerHTML = '<i style="background:' + STRAND_COLORS[name] + '"></i>' + name;
    leg.appendChild(item);
  });
}

function toggleLegend() {
  document.getElementById('strand-legend').classList.toggle('open');
}

function setStrandMode(mode) {
  viewMode = mode;
  document.querySelectorAll('[data-strand]').forEach(function(b) {
    b.classList.toggle('active', b.dataset.strand === mode);
  });
  if (selectedId) {
    selectUnit(selectedId);
  } else {
    nodesDS.update(units.map(function(u) { return getDefaultNodeStyle(u); }));
  }
}

function applySearch(q) {
  if (!q) {
    if (selectedId) { selectUnit(selectedId); return; }
    nodesDS.update(units.map(function(u) { return getDefaultNodeStyle(u); }));
    edgesDS.update(edgesDS.getIds().map(function(eid) {
      return { id: eid, color: { color: '#cbd5e1' }, width: 1 };
    }));
    return;
  }
  var ql = q.toLowerCase();
  nodesDS.update(units.map(function(u) {
    var dc = DOMAIN_COLORS[u.domain] || { bg: '#e2e8f0', text: '#475569' };
    if ((u.title + (isXuefu() ? ' ' + u.id + ' ' + u.official : '')).toLowerCase().indexOf(ql) !== -1) {
      return { id: u.id, color: { background: dc.bg, border: '#1e293b',
               highlight: { background: dc.bg, border: '#1e293b' } }, borderWidth: 3, opacity: 1 };
    }
    return { id: u.id, opacity: 0.1 };
  }));
  edgesDS.update(edgesDS.getIds().map(function(eid) {
    return { id: eid, color: { color: 'rgba(203,213,225,0.06)' }, width: 1 };
  }));
}

function setLayout(mode) {
  layoutMode = mode;
  document.querySelectorAll('[data-layout]').forEach(function(b) {
    b.classList.toggle('active', b.dataset.layout === mode);
  });
  if (mode === 'auto') {
    nodesDS.update(units.map(function(u) {
      return { id: u.id, fixed: { x: false, y: false } };
    }));
    network.setOptions({ physics: {
      enabled: true,
      barnesHut: { gravitationalConstant: -3000, centralGravity: 0.3, springLength: 180 }
    }});
    network.once('stabilized', function() {
      network.setOptions({ physics: { enabled: false } });
    });
  } else {
    network.setOptions({ physics: { enabled: false } });
    nodesDS.update(units.map(function(u) {
      var p = nodePositions[u.id];
      return { id: u.id, x: p.x, y: p.y, fixed: { x: true, y: true } };
    }));
    network.fit({ animation: { duration: 600, easingFunction: 'easeInOutQuad' } });
  }
}

function setCardMode(mode) {
  cardMode = mode;
  if (isXuefu()) setTimeout(function() { nodePositions = buildNodePositions(); fitCurrentView(); }, 80); // 地圖寬度變了，重新對齊
  var cardPanel = document.getElementById('card-panel');
  var floatCard = document.getElementById('float-card');
  document.querySelectorAll('[data-card]').forEach(function(b) {
    b.classList.toggle('active', b.dataset.card === mode);
  });
  if (mode === 'float') {
    cardPanel.classList.add('hidden');
    if (selectedId) {
      var unit = unitById(selectedId);
      if (unit) renderCard(unit, selectedId);
    }
  } else {
    cardPanel.classList.remove('hidden');
    floatCard.classList.remove('visible');
    if (selectedId) {
      var unit = unitById(selectedId);
      if (unit) renderCard(unit, selectedId);
    }
  }
}

function makeDraggable(el, handle) {
  handle.addEventListener('mousedown', function(e) {
    var rect = el.getBoundingClientRect();
    var startX = e.clientX, startY = e.clientY;
    var startLeft = rect.left;
    var startTop = rect.top;
    el.style.right = 'auto'; el.style.bottom = 'auto';
    el.style.left = startLeft + 'px'; el.style.top = startTop + 'px';
    function onMove(e) {
      el.style.left = (startLeft + e.clientX - startX) + 'px';
      el.style.top  = (startTop  + e.clientY - startY) + 'px';
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    e.preventDefault();
  });
}

async function init() {
  try {
    var resp = await fetch('data/units.json');
    DATA.kangxuan = await resp.json();
    units = DATA.kangxuan;

    // 其他版本讀不到時，康軒照常可用
    await Promise.all(OTHER_PUBS.map(async function(pub) {
      try {
        var r = await fetch('data/units_' + pub + '.json');
        if (r.ok) DATA[pub] = await r.json();
      } catch (e) { DATA[pub] = []; }
    }));

    try {
      var rx = await fetch('data/xuefu.json');
      if (rx.ok) { var xf = await rx.json(); DATA.xuefu = xf.items; DATA.xuefuGaps = xf.gaps; }
    } catch (e) { DATA.xuefu = []; }

    try {
      var rp = await fetch('data/prep.json');
      if (rp.ok) PREP = await rp.json();
    } catch (e) { PREP = {}; }

    fetch('data/exam_questions.json')
      .then(function(r) { return r.json(); })
      .then(function(qs) { buildExamIndex(qs); });

    buildStrandColorMap();
    buildOtherStrandColors();
    nodePositions = buildNodePositions();

    var ds = buildVisDatasets();
    nodesDS = ds.nodesDS;
    edgesDS = ds.edgesDS;

    var container = document.getElementById('vis-container');
    network = new vis.Network(container, { nodes: nodesDS, edges: edgesDS }, {
      physics: { enabled: false },
      interaction: {
        hover: true, tooltipDelay: 200,
        zoomView: true, dragView: true,
        dragNodes: false, selectConnectedEdges: false
      },
      nodes: { shape: 'box', margin: 6, widthConstraint: { maximum: 110 } },
      edges: {
        arrows: { to: { enabled: true, scaleFactor: 0.5 } },
        smooth: { type: 'curvedCW', roundness: 0.1 }
      }
    });

    network.on('click', function(params) {
      if (params.nodes.length > 0) {
        var nodeId = params.nodes[0];
        if (filterCode) {
          var el = document.getElementById('filter-unit-' + nodeId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            el.classList.add('filter-unit-flash');
            setTimeout(function() { el.classList.remove('filter-unit-flash'); }, 400);
          }
        } else {
          selectUnit(nodeId);
        }
      } else {
        if (filterCode) clearFilter();
        else clearHighlight();
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        if (filterCode) clearFilter();
        else clearHighlight();
      }
    });

    document.getElementById('float-card-close').onclick = function() {
      document.getElementById('float-card').classList.remove('visible');
      clearHighlight();
    };

    makeDraggable(
      document.getElementById('float-card'),
      document.getElementById('float-card-header')
    );

    renderToolbar();
    var startQuery = new URLSearchParams(window.location.search);
    if (OTHER_PUBS.concat('xuefu').indexOf(startQuery.get('pub')) >= 0) setPublisher(startQuery.get('pub'));
    var startUnit = startQuery.get('unit');
    if (startUnit && unitById(startUnit)) selectUnit(startUnit);
  } catch(err) {
    document.getElementById('vis-container').innerHTML =
      '<p style="color:red;padding:16px">資料載入失敗：' + err.message +
      '<br>請用 python -m http.server 8080 啟動，再開啟 http://localhost:8080/knowledge-map/</p>';
  }
}

init();
