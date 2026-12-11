(function () {
  'use strict';

  var CFG = window.FB_CONFIG || {};
  var DEMO = new URLSearchParams(location.search).has('demo');
  var CUR = CFG.currencySymbol || '$';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ---------- helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  function pad(n) { return String(n).padStart(2, '0'); }
  function isoFromDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function today() { return isoFromDate(new Date()); }
  function addDays(iso, n) { var d = parseIso(iso); d.setDate(d.getDate() + n); return isoFromDate(d); }
  function shiftMonth(key, n) {
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1 + n, 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  }
  function monthLabel(key) { var p = key.split('-').map(Number); return MONTHS[p[1] - 1] + ' ' + p[0]; }
  function monthShort(key) { return MON[Number(key.split('-')[1]) - 1]; }
  function dayLabel(iso) { var d = parseIso(iso); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function money(n) {
    n = Math.round(n * 100) / 100;
    var a = Math.abs(n);
    var s = a.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(a) ? 0 : 2, maximumFractionDigits: 2 });
    return (n < 0 ? '-' : '') + CUR + s;
  }
  function signed(n) { return (n > 0 ? '+' : n < 0 ? '-' : '') + CUR + Math.abs(Math.round(n * 100) / 100).toLocaleString('en-US'); }

  // ---------- icons ----------
  var IC = {
    add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
    month: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    year: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
    log: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  // ---------- state ----------
  var S = {
    pin: store.get('fb_pin') || '',
    needPin: false,
    pinError: '',
    cats: [],
    entries: [],
    loaded: false,
    loading: false,
    error: '',
    lastSync: 0,
    tab: 'add',
    month: today().slice(0, 7),
    year: new Date().getFullYear(),
    type: 'expense',
    cat: '',
    amount: '',
    note: '',
    back: 0,
    custom: '',
    open: '',
    busy: false,
    modal: null
  };

  // ---------- API ----------
  var demoStore = null;
  function api(action, payload) {
    if (DEMO) return demoApi(action, payload || {});
    if (!CFG.api) return Promise.reject(new Error('not configured'));
    var body = JSON.stringify(Object.assign({ action: action, pin: S.pin }, payload || {}));
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 25000) : null;
    return fetch(CFG.api, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body,
      redirect: 'follow',
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (timer) clearTimeout(timer);
      return j;
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  function demoApi(action, p) {
    if (!demoStore) {
      var cats = [
        ['Salary - Elio', 'Income', 0], ['Salary - Wife', 'Income', 0], ['Other income', 'Income', 0],
        ['Home', 'Expense', 600], ['Bills', 'Expense', 150], ['Groceries', 'Expense', 400], ['Eating out', 'Expense', 120],
        ['Transportation', 'Expense', 150], ['Clothes', 'Expense', 80], ['Health', 'Expense', 60], ['Family', 'Expense', 100],
        ['Entertainment', 'Expense', 60], ['Gifts and events', 'Expense', 50], ['Savings and debts', 'Expense', 300], ['Other', 'Expense', 40]
      ].map(function (c) { return { name: c[0], type: c[1], budget: c[2] }; });
      var entries = [], row = 2, seed = 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      var now = new Date();
      for (var m = 13; m >= 0; m--) {
        var d0 = new Date(now.getFullYear(), now.getMonth() - m, 1);
        var key = isoFromDate(d0).slice(0, 7);
        var last = m === 0 ? now.getDate() : 28;
        entries.push({ row: row++, date: key + '-01', category: 'Salary - Elio', amount: 2400, note: '' });
        entries.push({ row: row++, date: key + '-01', category: 'Salary - Wife', amount: 900, note: '' });
        entries.push({ row: row++, date: key + '-02', category: 'Home', amount: 600, note: 'Rent' });
        for (var k = 0; k < 22; k++) {
          var day = Math.min(last, 1 + Math.floor(rnd() * last));
          var pick = cats[3 + Math.floor(rnd() * 12)];
          if (pick.name === 'Home') pick = cats[5];
          var amt = Math.round((5 + rnd() * (pick.budget || 40) / 3) * 100) / 100;
          entries.push({ row: row++, date: key + '-' + pad(day), category: pick.name, amount: amt, note: '' });
        }
      }
      demoStore = { cats: cats, entries: entries, next: row };
    }
    return new Promise(function (res) {
      setTimeout(function () {
        if (action === 'data') return res({ ok: true, categories: demoStore.cats, entries: demoStore.entries.slice(), title: 'Demo' });
        if (action === 'add') {
          var r = demoStore.next++;
          demoStore.entries.push({ row: r, date: p.date, category: p.category, amount: p.amount, note: p.note || '' });
          return res({ ok: true, row: r });
        }
        if (action === 'delete') {
          demoStore.entries = demoStore.entries.filter(function (e) { return e.row !== p.row; });
          return res({ ok: true });
        }
        res({ ok: false, error: 'unknown action' });
      }, 150);
    });
  }

  // ---------- data ----------
  function cache() {
    if (DEMO) return;
    store.set('fb_cache', JSON.stringify({ cats: S.cats, entries: S.entries, t: S.lastSync }));
  }
  function typeOf(name) {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].name === name) return S.cats[i].type.toLowerCase();
    return null;
  }
  function budgetOf(name) {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].name === name) return S.cats[i].budget || 0;
    return 0;
  }
  function totals(pred) {
    var inc = 0, exp = 0, by = {};
    S.entries.forEach(function (e) {
      if (!pred(e)) return;
      var t = typeOf(e.category);
      if (!t) return;
      by[e.category] = (by[e.category] || 0) + e.amount;
      if (t === 'income') inc += e.amount; else exp += e.amount;
    });
    return { inc: inc, exp: exp, by: by };
  }
  function monthTotals(key) { return totals(function (e) { return e.date.slice(0, 7) === key; }); }
  function yearTotals(y) { return totals(function (e) { return e.date.slice(0, 4) === String(y); }); }
  function sortedEntries(list) {
    return list.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.row - a.row; });
  }
  function chosenDate() { return S.custom || addDays(today(), -S.back); }

  function load(silent) {
    if (S.loading) return Promise.resolve();
    if (!DEMO && !CFG.api) { render(); return Promise.resolve(); }
    S.loading = true;
    if (!silent) render();
    return api('data').then(function (r) {
      if (!r.ok) {
        if (r.error === 'wrong pin' || r.error === 'locked' || r.error === 'pin not set') {
          S.needPin = true;
          S.pin = '';
          store.del('fb_pin');
          S.pinError = pinMessage(r);
        } else {
          S.error = 'The sheet returned an error. Showing the last saved data.';
        }
        return;
      }
      S.cats = r.categories || [];
      S.entries = r.entries || [];
      S.loaded = true;
      S.needPin = false;
      S.error = '';
      S.lastSync = Date.now();
      cache();
    }).catch(function () {
      S.error = 'Could not reach the sheet. Showing the last saved data.';
    }).then(function () {
      S.loading = false;
      render();
    });
  }

  function pinMessage(r) {
    if (r.error === 'locked') return 'Too many tries. Try again in ' + (r.retryInMin || 15) + ' minutes.';
    if (r.error === 'pin not set') return 'No PIN is set yet. Type one in the Settings sheet (cell G5).';
    return 'Wrong PIN.' + (r.triesLeft != null ? ' ' + r.triesLeft + ' tries left.' : '');
  }

  // ---------- views ----------
  function pinView() {
    var msg = !CFG.api && !DEMO ? 'This dashboard is not connected to the sheet yet.' : S.pinError;
    return '<div class="pin"><img src="icon-192.png" alt="">' +
      '<h1>Family Budget</h1><div class="muted">Enter your PIN</div>' +
      '<form id="pinForm" autocomplete="off">' +
      '<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN" autofocus>' +
      '<label class="remember"><input type="checkbox" id="remember" checked> Remember on this device</label>' +
      '<button class="primary" type="submit">Unlock</button></form>' +
      '<p class="error">' + esc(msg) + '</p></div>';
  }

  function headerView() {
    var title = { add: 'Add', month: 'Month', year: 'Year', log: 'Log' }[S.tab];
    var sub = S.loading ? 'Syncing…' : (S.lastSync ? 'Synced ' + new Date(S.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
    return '<header class="top"><h1>' + title + '<span class="sub">' + esc(sub) + '</span></h1>' +
      '<button class="icon-btn ' + (S.loading ? 'spin' : '') + '" data-act="refresh" aria-label="Refresh">' + IC.refresh + '</button>' +
      '<button class="icon-btn" data-act="settings" aria-label="Settings">' + IC.gear + '</button></header>' +
      (DEMO ? '<div class="demo">Demo mode: sample data only, nothing is saved.</div>' : '') +
      (S.error ? '<div class="warn">' + esc(S.error) + '</div>' : '');
  }

  function navView() {
    var tabs = [['add', 'Add'], ['month', 'Month'], ['year', 'Year'], ['log', 'Log']];
    return '<nav><div class="in">' + tabs.map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + IC[t[0]] + t[1] + '</button>';
    }).join('') + '</div></nav>';
  }

  function entryRow(e, withDelete) {
    var t = typeOf(e.category);
    var cls = t === 'income' ? 'inc' : 'exp';
    var sign = t === 'income' ? '+' : '';
    return '<div class="row"><div class="main"><div class="t">' + esc(e.category) + (t ? '' : ' (?)') + '</div>' +
      '<div class="s">' + esc(dayLabel(e.date)) + (e.note ? ' · ' + esc(e.note) : '') + '</div></div>' +
      '<div class="amtv ' + cls + '">' + sign + money(e.amount) + '</div>' +
      (withDelete ? '<button class="x" data-del="' + e.row + '" aria-label="Delete entry">&times;</button>' : '') + '</div>';
  }

  function addView() {
    var cur = monthTotals(today().slice(0, 7));
    var cats = S.cats.filter(function (c) { return c.type.toLowerCase() === S.type; });
    var date = chosenDate();
    var labels = ['Today', 'Yesterday', '2 days ago', '3 days ago'];
    var latest = sortedEntries(S.entries).slice(0, 6);
    return '<section class="card hero"><div><div class="muted">Spent this month</div><div class="big exp">' + money(cur.exp) + '</div></div>' +
      '<div style="text-align:right"><div class="muted">Income</div><div class="inc" style="font-weight:700">' + money(cur.inc) + '</div></div></section>' +
      '<section class="card">' +
      '<div class="seg"><button data-type="expense" class="' + (S.type === 'expense' ? 'on' : '') + '">Expense</button>' +
      '<button data-type="income" class="' + (S.type === 'income' ? 'on' : '') + '">Income</button></div>' +
      '<label class="amt"><span>' + esc(CUR) + '</span><input id="amount" inputmode="decimal" placeholder="0" autocomplete="off" value="' + esc(S.amount) + '"></label>' +
      '<div class="lbl">Category</div><div class="chips">' + cats.map(function (c) {
        return '<button class="chip ' + (S.cat === c.name ? 'on' : '') + '" data-cat="' + esc(c.name) + '">' + esc(c.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="lbl">Date<span class="muted">' + esc(dayLabel(date)) + '</span></div><div class="chips">' +
      labels.map(function (l, n) {
        return '<button class="chip ' + (!S.custom && S.back === n ? 'on' : '') + '" data-back="' + n + '">' + l + '</button>';
      }).join('') +
      '<label class="chip ' + (S.custom ? 'on' : '') + '">Other date<input type="date" id="customDate" max="' + today() + '" value="' + esc(S.custom) + '"></label></div>' +
      '<input id="note" class="note" placeholder="Note (optional)" maxlength="120" autocomplete="off" value="' + esc(S.note) + '">' +
      '<button class="primary" data-act="save"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Saving…' : 'Save') + '</button></section>' +
      '<h2>Latest entries</h2>' +
      (latest.length ? '<div class="list">' + latest.map(function (e) { return entryRow(e, true); }).join('') + '</div>'
        : '<div class="empty">' + (S.loaded ? 'No entries yet.' : 'Loading…') + '</div>');
  }

  function stepper(label, canNext) {
    return '<div class="stepper"><button data-act="prev" aria-label="Previous">&lsaquo;</button><b>' + esc(label) +
      '</b><button data-act="next" aria-label="Next"' + (canNext ? '' : ' disabled') + '>&rsaquo;</button></div>';
  }

  function delta(cur, prev, label, goodWhenDown) {
    if (!prev && !cur) return '';
    var d = cur - prev;
    if (Math.abs(d) < 0.005) return '<div class="d">same as ' + label + '</div>';
    var good = goodWhenDown ? d < 0 : d > 0;
    return '<div class="d ' + (good ? 'inc' : 'exp') + '">' + signed(d) + ' vs ' + label + '</div>';
  }

  function monthView() {
    var key = S.month, prevKey = shiftMonth(key, -1);
    var t = monthTotals(key), p = monthTotals(prevKey);
    var net = t.inc - t.exp, pnet = p.inc - p.exp;
    var pl = monthShort(prevKey);
    var html = stepper(monthLabel(key), key < today().slice(0, 7));
    html += '<div class="tiles">' +
      '<div class="tile"><div class="k">Income</div><div class="v inc">' + money(t.inc) + '</div>' + delta(t.inc, p.inc, pl, false) + '</div>' +
      '<div class="tile"><div class="k">Spent</div><div class="v exp">' + money(t.exp) + '</div>' + delta(t.exp, p.exp, pl, true) + '</div>' +
      '<div class="tile"><div class="k">Net</div><div class="v ' + (net < 0 ? 'exp' : 'inc') + '">' + money(net) + '</div>' + delta(net, pnet, pl, false) + '</div></div>';

    function catRows(type) {
      var rows = S.cats.filter(function (c) {
        return c.type.toLowerCase() === type && ((t.by[c.name] || 0) > 0 || (p.by[c.name] || 0) > 0 || (type === 'expense' && c.budget > 0));
      });
      if (!rows.length) return '<div class="empty">Nothing here this month.</div>';
      return '<div class="list">' + rows.map(function (c) {
        var cur = t.by[c.name] || 0, prev = p.by[c.name] || 0, b = c.budget || 0;
        var open = S.open === c.name;
        var meta = '';
        var bar = '';
        if (type === 'expense' && b > 0) {
          var left = b - cur;
          meta = '<span>' + (left >= 0 ? money(left) + ' left of ' + money(b) : 'Over by ' + money(-left)) + '</span>';
          bar = '<div class="bar ' + (cur > b ? 'over' : '') + '"><i style="width:' + Math.min(100, cur / b * 100) + '%"></i></div>';
        } else if (type === 'expense') {
          meta = '<span>No budget set</span>';
        }
        var dv = prev || cur ? '<span>' + (Math.abs(cur - prev) < 0.005 ? 'same as ' + pl : signed(cur - prev) + ' vs ' + pl) + '</span>' : '';
        var out = '<button class="cat" data-open="' + esc(c.name) + '"><div class="line"><span class="name">' + esc(c.name) +
          '</span><span class="val ' + (type === 'income' ? 'inc' : '') + '">' + money(cur) + '</span></div>' +
          '<div class="meta">' + (meta || '<span></span>') + dv + '</div>' + bar + '</button>';
        if (open) {
          var es = sortedEntries(S.entries.filter(function (e) { return e.category === c.name && e.date.slice(0, 7) === key; }));
          out += '<div class="sub-entries">' + (es.length ? es.map(function (e) { return entryRow(e, false); }).join('') : '<div class="empty">No entries.</div>') + '</div>';
        }
        return out;
      }).join('') + '</div>';
    }
    html += '<h2>Expenses</h2>' + catRows('expense') + '<h2>Income</h2>' + catRows('income');
    return html;
  }

  function yearView() {
    var y = S.year;
    var months = [];
    for (var m = 1; m <= 12; m++) {
      var key = y + '-' + pad(m);
      var t = monthTotals(key);
      months.push({ key: key, inc: t.inc, exp: t.exp });
    }
    var yt = yearTotals(y);
    var active = months.filter(function (m) { return m.inc + m.exp > 0; }).length;
    var net = yt.inc - yt.exp;
    var html = stepper(String(y), y < new Date().getFullYear());
    html += '<div class="tiles">' +
      '<div class="tile"><div class="k">Income</div><div class="v inc">' + money(yt.inc) + '</div>' + (active ? '<div class="d">' + money(yt.inc / active) + ' / month</div>' : '') + '</div>' +
      '<div class="tile"><div class="k">Spent</div><div class="v exp">' + money(yt.exp) + '</div>' + (active ? '<div class="d">' + money(yt.exp / active) + ' / month</div>' : '') + '</div>' +
      '<div class="tile"><div class="k">Net</div><div class="v ' + (net < 0 ? 'exp' : 'inc') + '">' + money(net) + '</div>' + (active ? '<div class="d">' + active + ' month' + (active > 1 ? 's' : '') + ' with data</div>' : '') + '</div></div>';

    // chart
    var max = 1;
    months.forEach(function (m) { max = Math.max(max, m.inc, m.exp); });
    var W = 360, H = 170, base = 140, top = 12, gw = (W - 16) / 12;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Income and spending by month">';
    svg += '<line x1="8" x2="' + (W - 8) + '" y1="' + base + '" y2="' + base + '" stroke="currentColor" opacity=".15"/>';
    months.forEach(function (m, i) {
      var x = 8 + i * gw;
      var hi = (m.inc / max) * (base - top), he = (m.exp / max) * (base - top);
      svg += '<g data-goto="' + m.key + '">' +
        '<rect x="' + x + '" y="0" width="' + gw + '" height="' + H + '" fill="transparent"/>' +
        '<rect x="' + (x + 3) + '" y="' + (base - hi) + '" width="' + (gw / 2 - 3.5) + '" height="' + Math.max(hi, m.inc > 0 ? 1.5 : 0) + '" rx="2" fill="var(--inc)"/>' +
        '<rect x="' + (x + gw / 2 + 0.5) + '" y="' + (base - he) + '" width="' + (gw / 2 - 3.5) + '" height="' + Math.max(he, m.exp > 0 ? 1.5 : 0) + '" rx="2" fill="var(--exp)"/>' +
        '<text x="' + (x + gw / 2) + '" y="158" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">' + MON[i].charAt(0) + '</text></g>';
    });
    svg += '</svg>';
    html += '<div class="card chart"><div class="legend"><span><i style="background:var(--inc)"></i>Income</span><span><i style="background:var(--exp)"></i>Spent</span><span>Tap a month to open it</span></div>' + svg + '</div>';

    // categories
    var exps = S.cats.filter(function (c) { return c.type.toLowerCase() === 'expense' && (yt.by[c.name] || 0) > 0; })
      .sort(function (a, b) { return yt.by[b.name] - yt.by[a.name]; });
    var top1 = exps.length ? yt.by[exps[0].name] : 1;
    html += '<h2>Spending by category</h2>';
    html += exps.length ? '<div class="list">' + exps.map(function (c) {
      var v = yt.by[c.name], yb = c.budget * 12;
      var pct = yt.exp ? Math.round(v / yt.exp * 100) : 0;
      return '<div class="cat" style="cursor:default"><div class="line"><span class="name">' + esc(c.name) + '</span><span class="val">' + money(v) + '</span></div>' +
        '<div class="meta"><span>' + pct + '% of spending</span>' + (yb > 0 ? '<span>' + (v > yb ? 'Over year budget by ' + money(v - yb) : money(yb - v) + ' left of ' + money(yb)) + '</span>' : '<span></span>') + '</div>' +
        '<div class="bar ' + (yb > 0 && v > yb ? 'over' : '') + '"><i style="width:' + (v / top1 * 100) + '%"></i></div></div>';
    }).join('') + '</div>' : '<div class="empty">No spending recorded in ' + y + '.</div>';

    var incs = S.cats.filter(function (c) { return c.type.toLowerCase() === 'income' && (yt.by[c.name] || 0) > 0; });
    if (incs.length) {
      html += '<h2>Income by source</h2><div class="list">' + incs.map(function (c) {
        return '<div class="row"><div class="main t">' + esc(c.name) + '</div><div class="amtv inc">' + money(yt.by[c.name]) + '</div></div>';
      }).join('') + '</div>';
    }

    // month table
    html += '<h2>Month by month</h2><div class="list">' + months.filter(function (m) { return m.inc + m.exp > 0; }).reverse().map(function (m) {
      var n = m.inc - m.exp;
      return '<button class="cat" data-goto="' + m.key + '"><div class="line"><span class="name">' + monthLabel(m.key) + '</span><span class="val ' + (n < 0 ? 'exp' : 'inc') + '">' + signed(n) + '</span></div>' +
        '<div class="meta"><span>Income ' + money(m.inc) + '</span><span>Spent ' + money(m.exp) + '</span></div></button>';
    }).join('') + '</div>';
    return html;
  }

  function logView() {
    var key = S.month;
    var list = sortedEntries(S.entries.filter(function (e) { return e.date.slice(0, 7) === key; }));
    var html = stepper(monthLabel(key), key < today().slice(0, 7));
    if (!list.length) return html + '<div class="empty">No entries in ' + monthLabel(key) + '.</div>';
    var out = '', lastDay = '';
    list.forEach(function (e) {
      if (e.date !== lastDay) { out += '<div class="day">' + dayLabel(e.date) + '</div>'; lastDay = e.date; }
      out += entryRow(e, true);
    });
    return html + '<div class="list">' + out + '</div>';
  }

  function modalView() {
    var m = S.modal;
    if (!m) return '';
    if (m.type === 'confirm') {
      var e = m.entry;
      return '<div class="scrim" data-act="close"><div class="sheet" data-stop="1"><h3>Delete this entry?</h3>' +
        '<div class="muted">' + esc(e.category) + ' · ' + money(e.amount) + ' · ' + esc(dayLabel(e.date)) + (e.note ? ' · ' + esc(e.note) : '') + '</div>' +
        '<button class="primary danger" data-act="confirmDelete"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Deleting…' : 'Delete') + '</button>' +
        '<button class="secondary" data-act="close">Cancel</button></div></div>';
    }
    if (m.type === 'settings') {
      return '<div class="scrim" data-act="close"><div class="sheet" data-stop="1"><h3>Settings</h3>' +
        '<div class="muted">' + (DEMO ? 'Demo data.' : 'Connected to your Google Sheet.') + ' ' + S.entries.length + ' entries loaded.</div>' +
        '<button class="secondary" data-act="refresh">Refresh now</button>' +
        (DEMO ? '' : '<button class="secondary" data-act="lock">Lock this device</button>') +
        '<button class="secondary" data-act="close">Close</button></div></div>';
    }
    return '';
  }

  // ---------- render ----------
  function render() {
    var app = $('#app');
    if (!DEMO && (!S.pin || S.needPin || !CFG.api)) {
      app.innerHTML = pinView();
      return;
    }
    var body;
    if (S.tab === 'add') body = addView();
    else if (S.tab === 'month') body = monthView();
    else if (S.tab === 'year') body = yearView();
    else body = logView();
    app.innerHTML = headerView() + '<main>' + (S.loaded || S.tab === 'add' ? body : '<div class="empty">Loading…</div>') + '</main>' + navView() + modalView();
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  // ---------- actions ----------
  function save() {
    var amount = Math.round(parseFloat(String(S.amount).replace(',', '.')) * 100) / 100;
    if (!(amount > 0)) { toast('Type an amount'); return; }
    if (!S.cat) { toast('Pick a category'); return; }
    var payload = { date: chosenDate(), category: S.cat, amount: amount, note: S.note.trim() };
    S.busy = true; render();
    api('add', payload).then(function (r) {
      if (!r.ok) throw new Error(r.error || 'failed');
      S.entries.push({ row: r.row, date: payload.date, category: payload.category, amount: payload.amount, note: payload.note });
      S.amount = ''; S.note = ''; S.cat = ''; S.back = 0; S.custom = '';
      cache();
      toast('Saved');
    }).catch(function (e) {
      toast(e && e.message && e.message !== 'Failed to fetch' ? 'Not saved: ' + e.message : 'Not saved. Check your connection.');
    }).then(function () {
      S.busy = false; render();
      if (!DEMO) { S.loading = false; load(true); }
    });
  }

  function confirmDelete() {
    var e = S.modal && S.modal.entry;
    if (!e) return;
    S.busy = true; render();
    api('delete', { row: e.row, date: e.date, category: e.category, amount: e.amount }).then(function (r) {
      if (!r.ok) throw new Error(r.error === 'changed' ? 'The sheet changed, refreshing' : (r.error || 'failed'));
      S.entries = S.entries.filter(function (x) { return x.row !== e.row; });
      toast('Deleted');
    }).catch(function (err) {
      toast(err && err.message ? err.message : 'Could not delete');
    }).then(function () {
      S.busy = false; S.modal = null; render();
      if (!DEMO) { S.loading = false; load(true); }
    });
  }

  function lock() {
    store.del('fb_pin'); store.del('fb_cache');
    S.pin = ''; S.entries = []; S.cats = []; S.loaded = false; S.modal = null; S.pinError = '';
    render();
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act],[data-tab],[data-type],[data-cat],[data-back],[data-open],[data-del],[data-goto]');
    if (!el) return;
    if (el.dataset.act === 'close' && ev.target.closest('[data-stop]') && !ev.target.closest('button')) return;
    var d = el.dataset;
    if (d.tab) { S.tab = d.tab; window.scrollTo(0, 0); render(); return; }
    if (d.type) { S.type = d.type; S.cat = ''; render(); return; }
    if (d.cat) { S.cat = S.cat === d.cat ? '' : d.cat; render(); return; }
    if (d.back != null && d.back !== '') { S.back = Number(d.back); S.custom = ''; render(); return; }
    if (d.open) { S.open = S.open === d.open ? '' : d.open; render(); return; }
    if (d.del) {
      var row = Number(d.del);
      var entry = S.entries.filter(function (e) { return e.row === row; })[0];
      if (entry) { S.modal = { type: 'confirm', entry: entry }; render(); }
      return;
    }
    if (d.goto) { S.month = d.goto; S.tab = 'month'; window.scrollTo(0, 0); render(); return; }
    switch (d.act) {
      case 'save': save(); break;
      case 'refresh': S.modal = null; S.loading = false; load(); break;
      case 'settings': S.modal = { type: 'settings' }; render(); break;
      case 'close': S.modal = null; render(); break;
      case 'confirmDelete': confirmDelete(); break;
      case 'lock': lock(); break;
      case 'prev':
        if (S.tab === 'year') S.year -= 1; else S.month = shiftMonth(S.month, -1);
        render(); break;
      case 'next':
        if (S.tab === 'year') S.year += 1; else S.month = shiftMonth(S.month, 1);
        render(); break;
    }
  });

  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'amount') S.amount = ev.target.value;
    else if (ev.target.id === 'note') S.note = ev.target.value;
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.id === 'customDate') {
      S.custom = ev.target.value || '';
      render();
    }
  });
  document.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'pinForm') return;
    ev.preventDefault();
    var v = $('#pin').value.trim();
    if (!v) return;
    var remember = $('#remember').checked;
    S.pin = v; S.pinError = ''; S.needPin = false;
    var btn = ev.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Checking…';
    S.loading = false;
    load(true).then(function () {
      if (S.pin && !S.needPin) {
        if (remember) store.set('fb_pin', S.pin);
      }
      render();
    });
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !DEMO && S.pin && Date.now() - S.lastSync > 60000) load(true);
  });

  // ---------- boot ----------
  if (DEMO) {
    S.pin = 'demo';
    load();
  } else {
    var c = store.get('fb_cache');
    if (c && S.pin) {
      try { var o = JSON.parse(c); S.cats = o.cats || []; S.entries = o.entries || []; S.lastSync = o.t || 0; S.loaded = true; } catch (e) { /* ignore */ }
    }
    render();
    if (S.pin) load(true);
  }
})();
