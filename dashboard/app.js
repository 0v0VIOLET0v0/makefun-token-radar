// Token Radar's dashboard. It reads window.RADAR (written beside dashboard/ by
// main.ts) and renders the board, a detail view per protocol, the live-token view
// and the model. No network: every byte it shows is in data.js.
//
// State lives in the URL hash, so a view is a link: #view=board, #detail=<slug>,
// #category=RWA, #scope=watchlist, #q=<text>, #sort=tvl. The screenshots are taken
// by loading the page at such a hash.

(function () {
  'use strict';
  var DATA = window.RADAR;
  if (!DATA) {
    document.getElementById('meta').textContent = 'No data: data.js did not load. Run main.ts to generate it.';
    return;
  }

  var FLOOR = DATA.floor_usd;
  var WATCH = {};
  DATA.watchlist.forEach(function (s) { WATCH[s] = true; });
  var ROWS = DATA.rows;
  var LIVE = DATA.live;

  // ------------------------------------------------------------ formatting

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function money(n) {
    if (n == null || !isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(n >= 1e10 ? 0 : 2).replace(/\.00$/, '') + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function moneyFull(n) {
    if (n == null || !isFinite(n)) return '—';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(v) {
    if (v == null || !isFinite(v)) return '—';
    var s = (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    return '<span class="' + (v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted') + '">' + s + '</span>';
  }
  function ageFmt(days) {
    if (days == null) return '—';
    if (days < 365) return days + 'd';
    var y = Math.floor(days / 365);
    var m = Math.floor((days % 365) / 30);
    return y + 'y' + (m > 0 ? ' ' + m + 'm' : '');
  }
  function multFmt(m) { return m == null ? '—' : m.toFixed(3); }

  // ------------------------------------------------------------ state

  var DEFAULTS = { view: 'board', detail: '', q: '', category: '', chain: '', tvl: '', sort: 'rank', scope: 'all' };
  var state = Object.assign({}, DEFAULTS);

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    var next = Object.assign({}, DEFAULTS);
    h.split('&').forEach(function (pair) {
      var i = pair.indexOf('=');
      if (i < 0) return;
      var k = decodeURIComponent(pair.slice(0, i));
      var v = decodeURIComponent(pair.slice(i + 1));
      if (k in next) next[k] = v;
    });
    if (['board', 'live', 'model'].indexOf(next.view) < 0) next.view = 'board';
    if (['rank', 'tvl', 'growth', 'age', 'name'].indexOf(next.sort) < 0) next.sort = 'rank';
    if (['all', 'watchlist', 'early'].indexOf(next.scope) < 0) next.scope = 'all';
    return next;
  }
  function writeHash() {
    var parts = [];
    Object.keys(DEFAULTS).forEach(function (k) {
      if (state[k] !== DEFAULTS[k] && state[k] !== '') parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(state[k]));
    });
    var h = parts.length ? '#' + parts.join('&') : '';
    if (window.location.hash !== h) window.history.replaceState(null, '', h || window.location.pathname + window.location.search);
  }

  // ------------------------------------------------------------ controls

  var $ = function (id) { return document.getElementById(id); };
  var qEl = $('q'), catEl = $('category'), chainEl = $('chain'), tvlEl = $('tvl'), sortEl = $('sort');

  function fillSelect(el, values) {
    var keep = el.value;
    el.querySelectorAll('option:not([value=""])').forEach(function (o) { o.remove(); });
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v;
      el.appendChild(o);
    });
    el.value = values.indexOf(keep) >= 0 ? keep : '';
  }
  var categories = [...new Set(ROWS.map(function (r) { return r.category; }).filter(Boolean))].sort();
  var chains = [...new Set(ROWS.flatMap(function (r) { return r.chains; }))].sort();
  fillSelect(catEl, categories);
  fillSelect(chainEl, chains);

  function syncControls() {
    qEl.value = state.q; catEl.value = state.category; chainEl.value = state.chain;
    tvlEl.value = state.tvl; sortEl.value = state.sort;
    document.querySelectorAll('input[name="scope"]').forEach(function (r) { r.checked = r.value === state.scope; });
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t.getAttribute('data-view') === state.view;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
  }

  // ------------------------------------------------------------ header + stats

  var top = ROWS[0];
  var implieds = ROWS.map(function (r) { return r.implied_value_usd; }).sort(function (a, b) { return a - b; });
  var medianImplied = implieds.length ? implieds[Math.floor(implieds.length / 2)] : 0;
  $('meta').innerHTML =
    'Snapshot <b>' + esc(DATA.as_of) + '</b> · ' + esc(DATA.source) +
    ' · Model <b>' + esc(DATA.model_version) + '</b> · ' + DATA.board_size + ' protocols ranked · ' +
    DATA.watchlist_size + ' on the watchlist · ' + DATA.early_size + ' early finds below the $' + (FLOOR / 1e6) + 'M floor';
  $('stats').innerHTML = [
    ['Board rows', DATA.board_size, DATA.watchlist_size + ' watchlist + ' + DATA.early_size + ' early'],
    ['Top implied value', money(top ? top.implied_value_usd : 0), top ? top.name : ''],
    ['Median implied', money(medianImplied), 'across the whole board'],
    ['Global multiple', DATA.global_multiple.toFixed(3), 'median mcap / TVL, live tokens ≥ $' + (FLOOR / 1e6) + 'M'],
    ['Live comps', DATA.live_size + ' shown', 'of the live-token market that prices the multiple'],
  ].map(function (s) {
    return '<div class="stat"><div class="k">' + s[0] + '</div><div class="v">' + esc(s[1]) + '</div><div class="s">' + esc(s[2]) + '</div></div>';
  }).join('');

  // ------------------------------------------------------------ board

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = ROWS.filter(function (r) {
      if (state.scope === 'watchlist' && !WATCH[r.slug]) return false;
      if (state.scope === 'early' && WATCH[r.slug]) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (state.tvl === 'watchlist' && r.tvl_usd < FLOOR) return false;
      if (state.tvl === '100' && r.tvl_usd < 1e8) return false;
      if (state.tvl === '10' && r.tvl_usd < 1e7) return false;
      if (state.tvl === 'early' && r.tvl_usd >= FLOOR) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var by = {
      rank: function (a, b) { return a.rank - b.rank; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd || a.rank - b.rank; },
      growth: function (a, b) { return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d) || a.rank - b.rank; },
      age: function (a, b) { return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days) || a.rank - b.rank; },
      name: function (a, b) { return a.name.localeCompare(b.name) || a.rank - b.rank; },
    }[state.sort];
    return rows.sort(by);
  }

  function renderBoard() {
    var rows = filtered();
    var watchCount = rows.filter(function (r) { return WATCH[r.slug]; }).length;
    $('count').innerHTML = 'Showing <b>' + rows.length + '</b> of ' + ROWS.length + ' rows · ' +
      watchCount + ' watchlist · ' + (rows.length - watchCount) + ' early';
    if (!rows.length) {
      $('rows').innerHTML = '<tr><td colspan="10" class="empty">No protocols match these filters. Clear the search or widen the filters.</td></tr>';
      return;
    }
    $('rows').innerHTML = rows.map(function (r) {
      var tag = WATCH[r.slug] ? '<span class="tag">Watchlist</span>' : '<span class="tag">Early</span>';
      return '<tr data-slug="' + esc(r.slug) + '" class="' + (state.detail === r.slug ? 'selected' : '') + '">' +
        '<td class="num rank">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span>' + tag + '<span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.slice(0, 3).join(', ') || '—') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageFmt(r.age_days) + '</td>' +
        '<td class="num">' + multFmt(r.multiple) + (r.multiple_comps ? ' <span class="muted">(' + r.multiple_comps + ')</span>' : '') + '</td>' +
        '<td class="num"><strong>' + money(r.implied_value_usd) + '</strong></td>' +
        '<td><button type="button" class="close" data-detail="' + esc(r.slug) + '">Detail</button></td>' +
        '</tr>';
    }).join('');
  }

  // ------------------------------------------------------------ detail

  function renderDetail() {
    var box = $('detail');
    var r = ROWS.find(function (x) { return x.slug === state.detail; });
    if (!r) { box.hidden = true; box.innerHTML = ''; return; }
    var growthPct = (r.growth_multiplier - 1) * 100;
    var comps = LIVE.filter(function (l) { return l.category === r.category; }).slice(0, 5);
    var compRows = comps.length
      ? '<h3>Live comps in ' + esc(r.category || 'this category') + '</h3><div class="table-wrap"><table><thead><tr><th scope="col">Protocol</th><th scope="col" class="num">TVL</th><th scope="col" class="num">Market cap</th><th scope="col" class="num">Mcap / TVL</th></tr></thead><tbody>' +
        comps.map(function (l) {
          return '<tr><td><span class="name">' + esc(l.name) + '</span><span class="slug">' + esc(l.slug) + '</span></td>' +
            '<td class="num">' + money(l.tvl_usd) + '</td><td class="num">' + money(l.mcap_usd) + '</td>' +
            '<td class="num">' + (l.mcap_per_tvl == null ? '—' : l.mcap_per_tvl.toFixed(3)) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<h3>Live comps</h3><p class="section-lede">No live-token protocol in this category is in the live view, so the multiple falls back to the global median.</p>';
    box.innerHTML =
      '<div class="detail-head"><div><h2>' + esc(r.name) + '</h2>' +
      '<p class="sub">Rank #' + r.rank + ' · ' + esc(r.slug) + ' · ' + esc(r.category || 'Uncategorised') + ' · ' +
      esc(r.chains.join(', ') || 'no chain listed') + ' · ' + (WATCH[r.slug] ? 'Watchlist' : 'Early find') +
      ' · listed ' + (r.listed_at ? esc(r.listed_at) : 'date unknown') + '</p></div>' +
      '<button type="button" class="close" id="close-detail">Close</button></div>' +
      '<div class="math">' +
      '<div class="cell"><div class="k">TVL</div><div class="v">' + moneyFull(r.tvl_usd) + '</div><div class="s">total value locked, snapshot ' + esc(DATA.as_of) + '</div></div>' +
      '<div class="cell"><div class="k">Multiple</div><div class="v">× ' + multFmt(r.multiple) + '</div><div class="s">' + (r.multiple_comps ? 'median of ' + r.multiple_comps + ' live comps in ' + esc(r.category || '') : 'global median — no category comps') + '</div></div>' +
      '<div class="cell"><div class="k">Growth × Maturity</div><div class="v">× ' + r.growth_multiplier.toFixed(3) + ' × ' + r.maturity_multiplier.toFixed(3) + '</div><div class="s">7-day change ' + (growthPct >= 0 ? '+' : '') + growthPct.toFixed(1) + '% · age ' + ageFmt(r.age_days) + '</div></div>' +
      '<div class="cell result"><div class="k">Implied value</div><div class="v">' + moneyFull(r.implied_value_usd) + '</div><div class="s">TVL × multiple × growth × maturity</div></div>' +
      '</div>' +
      '<p class="hint">Factors are shown rounded; the board\u2019s implied value is computed from the unrounded factors.</p>' +
      '<h3>Farm plan</h3>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      (r.risks.length ? '<h3>Risks</h3><ul class="risks">' + r.risks.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '') +
      compRows;
    box.hidden = false;
    $('close-detail').addEventListener('click', function () { state.detail = ''; render(); });
    box.scrollIntoView({ block: 'nearest' });
  }

  // ------------------------------------------------------------ live + model

  $('live-rows').innerHTML = LIVE.map(function (l) {
    return '<tr><td><span class="name">' + esc(l.name) + '</span><span class="slug">' + esc(l.slug) + '</span></td>' +
      '<td>' + esc(l.category || '—') + '</td>' +
      '<td class="num">' + money(l.tvl_usd) + '</td>' +
      '<td class="num">' + money(l.mcap_usd) + '</td>' +
      '<td class="num">' + (l.mcap_per_tvl == null ? '—' : l.mcap_per_tvl.toFixed(3)) + '</td>' +
      '<td class="num">' + pct(l.change_7d) + '</td></tr>';
  }).join('');

  var multRows = DATA.multiples.slice().sort(function (a, b) { return b.multiple - a.multiple; });
  $('mult-rows').innerHTML =
    '<tr><td><strong>Global (all categories)</strong></td><td class="num"><strong>' + DATA.global_multiple.toFixed(3) + '</strong></td><td class="num">' + LIVE.length + ' shown</td></tr>' +
    multRows.map(function (m) {
      return '<tr><td>' + esc(m.category) + '</td><td class="num">' + m.multiple.toFixed(3) + '</td><td class="num">' + (m.comps ? m.comps : '0 — global') + '</td></tr>';
    }).join('');

  // ------------------------------------------------------------ wiring

  function render() {
    syncControls();
    $('view-board').hidden = state.view !== 'board';
    $('view-live').hidden = state.view !== 'live';
    $('view-model').hidden = state.view !== 'model';
    if (state.view === 'board') { renderBoard(); renderDetail(); }
    else { $('detail').hidden = true; }
    writeHash();
  }

  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      state.view = t.getAttribute('data-view');
      if (state.view !== 'board') state.detail = '';
      render();
    });
  });
  qEl.addEventListener('input', function () { state.q = qEl.value; state.view = 'board'; render(); });
  catEl.addEventListener('change', function () { state.category = catEl.value; state.view = 'board'; render(); });
  chainEl.addEventListener('change', function () { state.chain = chainEl.value; state.view = 'board'; render(); });
  tvlEl.addEventListener('change', function () { state.tvl = tvlEl.value; state.view = 'board'; render(); });
  sortEl.addEventListener('change', function () { state.sort = sortEl.value; state.view = 'board'; render(); });
  document.querySelectorAll('input[name="scope"]').forEach(function (r) {
    r.addEventListener('change', function () { state.scope = r.value; state.view = 'board'; render(); });
  });
  $('rows').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-detail]');
    if (btn) { state.detail = btn.getAttribute('data-detail'); render(); return; }
    var tr = e.target.closest('tr[data-slug]');
    if (tr) { state.detail = tr.getAttribute('data-slug'); render(); }
  });
  window.addEventListener('hashchange', function () {
    state = readHash();
    render();
    if (!state.detail) window.scrollTo(0, 0);
  });

  state = readHash();
  render();
})();
