/* BigX TA — core.js (lõi web mới · 03/12/2026)
   Đăng nhập Google (Firebase) → máy chủ Apps Script quyết định quyền (action=whoami).
   Menu nhóm + tab nhỏ, điều hướng theo #hash, tab nào mở mới tải file tab đó (tabs/*.js).
   Helper chung: api/post, biểu đồ ECharts, nhận xét tự động, KPI tiến độ, escape. */
(function () {
  'use strict';
  var API_URL = 'https://script.google.com/macros/s/AKfycbwEnVeOgLI8DSnLjCWDGyCZx-878CJNVRWtobRX8AXadpiXfy4lXCQvXx0KMNUSm2AQ/exec';
  var VER = '46';
  var C = { or: '#F26B3A', or2: '#F7A27F', or3: '#F9C9B2', ink: '#1E1A17', mu: '#8C847B', ln: '#F0EBE4', gr: '#A59C92', bad: '#C8362A', ok: '#2E7D4F', sand: '#E2D9CE' };

  var NAV = [
    { id: 'dash', label: 'Bảng điều khiển', icon: 'ti-layout-dashboard' },
    { id: 'noibo', label: 'Tuyển dụng nội bộ', icon: 'ti-building', sub: [
      { id: 'tuyen-dung', label: 'Tuyển dụng' }, { id: 'kho-cv', label: 'Kho CV' }] },
    { id: 'remote', label: 'Remote JOB', icon: 'ti-world', sub: [
      { id: 'ctv', label: 'CTV Booking KOC' }] },
    { id: 'botg', label: 'Bot tuyển dụng', icon: 'ti-robot', sub: [
      { id: 'bot-tong', label: 'Tổng quan' }, { id: 'bot-dang', label: 'Bot đăng bài' }, { id: 'so-lieu-page', label: 'Số liệu Page' }, { id: 'lich-su-group', label: 'Lịch sử group' }, { id: 'suc-khoe', label: 'Sức khoẻ hệ thống' }] }
  ];
  var FILE = { dash: 'dash', 'tuyen-dung': 'noibo', 'kho-cv': 'kho-cv', ctv: 'ctv', 'bot-tong': 'bot', 'bot-dang': 'bot', 'so-lieu-page': 'bot', 'lich-su-group': 'bot', 'suc-khoe': 'bot' };

  var BX = window.BX = { C: C, tabs: {}, role: null, user: null, charts: [], data: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- tiện ích ---------- */
  BX.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  BX.n = function (x, d) { return Number(x || 0).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 0 : d }); };
  BX.pct = function (a, b, d) { return b ? BX.n(a / b * 100, d == null ? 1 : d) + '%' : '—'; };
  BX.dmy = function (s) { var p = String(s || '').trim().split(/\s+/)[0].split('/'); if (p.length !== 3 || !/^\d{4}$/.test(p[2])) return null; var d = new Date(+p[2], +p[1] - 1, +p[0]); return (isNaN(d) || d.getDate() !== +p[0]) ? null : d; };
  BX.ymd = function (s) { var d = s ? new Date(s) : null; return d && !isNaN(d) ? d : null; };
  /* link lấy từ dữ liệu: chỉ cho http/https (chặn javascript:, data:…) rồi escape */
  BX.url = function (u) { u = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(u) ? BX.esc(u) : '#'; };
  BX.toast = function (msg) { var t = $('#toast'); t.textContent = msg; t.classList.remove('hide'); clearTimeout(BX._tt); BX._tt = setTimeout(function () { t.classList.add('hide'); }, 3500); };
  BX.key = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  BX.weekStart = function (d) { d = new Date(d); var w = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - w); return d; };
  /* KPI nhận CTV dùng chung (tab CTV + Bảng điều khiển): T12/2026 = 70, mỗi tháng sau tự tăng 15%; KPI tuần = KPI tháng chia theo số ngày của tuần trong tháng */
  BX.CTV = (function () {
    function addD(d, n) { d = new Date(d); d.setDate(d.getDate() + n); return d; }
    /* KPI của tháng chứa ngày d; T11/2026 = 100 (KPI cũ), trước đó chưa có KPI → null */
    function kpiM(d) { var i = (d.getFullYear() - 2026) * 12 + d.getMonth() - 11; return i === -1 ? 100 : i < 0 ? null : Math.round(70 * Math.pow(1.15, i)); }
    function days(a, b) { return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5) + 1; }
    /* các tuần (T2–CN) trong tháng, KPI chia đều theo ngày (tuần 3 ngày ít hơn tuần 7 ngày), tổng luôn = KPI tháng */
    function monthWeeks(m0) {
      var m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 0), K = kpiM(m0) || 0, tot = days(m0, m1), cum = 0, W = [], s = new Date(m0);
      while (s <= m1) { var e = addD(BX.weekStart(s), 6); if (e > m1) e = new Date(m1); W.push({ a: new Date(s), b: e, wd: days(s, e) }); s = addD(e, 1); }
      W.forEach(function (w) { var c0 = cum; cum += w.wd; w.k = Math.round(K * cum / tot) - Math.round(K * c0 / tot); });
      return { K: K, tot: tot, W: W, end: m1 };
    }
    /* KPI của 1 tuần lịch (key = thứ 2): tuần vắt qua 2 tháng = cộng KPI 2 đoạn; chưa có KPI → null */
    function weekK(k) {
      var a = new Date(k + 'T00:00'), b = addD(a, 6), t = 0, has = false;
      (a.getMonth() === b.getMonth() ? [a] : [a, b]).forEach(function (x) {
        if (kpiM(x) == null) return;
        has = true; monthWeeks(new Date(x.getFullYear(), x.getMonth(), 1)).W.forEach(function (w) { if (w.a >= a && w.b <= b) t += w.k; });
      });
      return has ? t : null;
    }
    return { kpiM: kpiM, days: days, monthWeeks: monthWeeks, weekK: weekK };
  })();

  /* ---------- API ---------- */
  /* Meta trả thiếu chỉ số (vd chạm giới hạn gọi) → câu báo lỗi; các API khác không có warn → undefined. Bản thiếu không được lưu, không đè số đúng */
  BX.thieuSo = function (d) { return (d && d.warn || []).filter(function (m) { return !/^(post|token)/.test(m); })[0]; };
  function token() { var u = firebase.auth().currentUser; return u ? u.getIdToken() : Promise.resolve(null); }
  function withAuth(url) { return token().then(function (t) { return url + (url.indexOf('?') > -1 ? '&' : '?') + 'auth=' + encodeURIComponent(t || ''); }); }
  function getJSON(url, tries) {
    return withAuth(url).then(function (u) { return fetch(u, { cache: 'no-store' }); })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      /* Google trục trặc thoáng qua, chưa phải hết phiên: thử lại, không đăng xuất */
      .then(function (d) { if (d && d.error === 'unauthorized' && d.reason === 'exception') throw new Error('Google chưa xác nhận được đăng nhập, thử lại sau ít phút'); return d; })
      .catch(function (e) { if (tries > 0) return new Promise(function (r) { setTimeout(r, 1200); }).then(function () { return getJSON(url, tries - 1); }); throw e; });
  }
  /* api('ctv') → API_URL?action=ctv ; api('') → dữ liệu tuyển dụng. Lưu bản gần nhất để mở nhanh lần sau. */
  var INFLIGHT = {};
  BX.api = function (action, params, opt) {
    opt = opt || {};
    var q = []; if (action) q.push('action=' + action);
    Object.keys(params || {}).forEach(function (k) { q.push(k + '=' + encodeURIComponent(params[k])); });
    var key = 'bx2_' + (action || 'td') + (params ? JSON.stringify(params) : '');
    /* bộ nhớ tạm trên máy: không tham số → 'bx2_<action>'; có tham số (vd khoảng ngày) → 1 ô duy nhất 'bx2_<action>_p' {p,d}; 'fresh' không tính */
    var sp = {}; Object.keys(params || {}).forEach(function (k) { if (k !== 'fresh') sp[k] = params[k]; });
    var spJ = Object.keys(sp).length ? JSON.stringify(sp) : '', sk = 'bx2_' + (action || 'td') + (spJ ? '_p' : '');
    /* cùng 1 yêu cầu trong 20 giây → dùng chung 1 lần tải (tránh gọi API trùng khi mở web) */
    var f = INFLIGHT[key];
    if (!f || Date.now() - f.t > 20000 || (params && params.fresh)) {
      f = INFLIGHT[key] = { t: Date.now(), p: getJSON(API_URL + (q.length ? '?' + q.join('&') : ''), 2).then(function (d) {
        if (d && d.error === 'unauthorized') { firebase.auth().signOut(); throw new Error('Phiên đăng nhập hết hạn'); }
        if (d && d.ok === false) throw new Error(d.error || 'API lỗi');
        return d;
      }) };
      f.p.catch(function () { if (INFLIGHT[key] === f) delete INFLIGHT[key]; });
    }
    var p = f.p.then(function (d) {
      if (!opt.noCache && !BX.thieuSo(d)) { try { localStorage.setItem(sk, JSON.stringify(spJ ? { p: spJ, d: d } : d)); } catch (e) { /* đầy bộ nhớ: bỏ qua lưu tạm */ } }
      return d;
    });
    var c = null; try { c = JSON.parse(localStorage.getItem(sk) || 'null'); } catch (e) { localStorage.removeItem(sk); }
    if (c && spJ) c = c.p === spJ ? c.d : null;
    if (c && opt.cached) opt.cached(c);
    /* fast: có bản lưu thì trả ngay, bản mới tải ngầm để lần mở sau dùng */
    if (c && opt.fast !== false && !opt.noCache) {
      var at = location.hash, old = JSON.stringify(c);
      p.then(function (d) {
        if (location.hash !== at || JSON.stringify(d) === old) return;
        if (coreOf(d) !== coreOf(c)) { softRerender(at); return; }
        doiGio(c, d);
      })
        .catch(function (e) { if (location.hash === at) BX.toast('Chưa làm mới được số liệu (' + e.message + ') — đang hiện bản lưu gần nhất.'); });
      return Promise.resolve(c);
    }
    return p;
  };
  function coreOf(d) { return JSON.stringify(Object.assign({}, d, { at: 0, updated: 0, checkedAt: 0 })); }
  /* số không đổi, chỉ khác giờ cập nhật: sửa dòng giờ, không vẽ lại cả trang */
  function doiGio(c, d) { document.querySelectorAll('#content .hd small').forEach(function (s) { ['at', 'updated'].forEach(function (f) { if (c[f] && d[f]) s.textContent = s.textContent.replace(c[f], d[f]); }); }); }
  /* realtime dùng chung: tab khai báo nguồn cần theo dõi [[action, params]], mỗi 60 giây hỏi lại bản mới, số đổi mới vẽ lại. Đổi tab thì route() xoá. */
  var WATCH = null;
  BX.watch = function (list) { WATCH = { list: list, last: {}, busy: false }; };
  setInterval(function () {
    var w = WATCH; if (!w || w.busy || document.hidden || !BX.role) return;
    w.busy = true;
    Promise.all(w.list.map(function (x, i) {
      var cu = w.last[i] || BX.saved(x[0], x[1]);
      return BX.api(x[0], Object.assign({ fresh: 1 }, x[1]), { fast: false }).then(function (d) {
        if (BX.thieuSo(d)) return false;
        w.last[i] = d; if (!cu) return false; if (coreOf(cu) !== coreOf(d)) return true; doiGio(cu, d); return false;
      }).catch(function () { return false; /* lỗi mạng: thử lại lượt sau */ });
    })).then(function (a) { w.busy = false; if (WATCH === w && a.some(Boolean)) softRerender(location.hash); });
  }, 60000);
  /* bản lưu gần nhất trên máy (null nếu chưa có): tab vẽ ngay bản này rồi tải số mới ngầm */
  BX.saved = function (action, params) {
    try { var o = JSON.parse(localStorage.getItem('bx2_' + action + (params ? '_p' : '')) || 'null'); return !params || !o ? o : o.p === JSON.stringify(params) ? o.d : null; } catch (e) { return null; }
  };
  /* có số liệu mới khi đang gõ trong ô nhập → chờ rời ô rồi mới vẽ lại (không mất chữ đang gõ) */
  function softRerender(at) {
    var a = document.activeElement, box = $('#content');
    if (a && box && box.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
      a.addEventListener('blur', function () { setTimeout(function () { if (location.hash === at) softRerender(at); }, 300); }, { once: true });
      return;
    }
    var y = box ? box.scrollTop : 0; BX.rerender();
    if (y) setTimeout(function () { if (location.hash === at) box.scrollTop = y; }, 250); /* giữ chỗ đang cuộn */
  }
  BX.post = function (body) {
    if (BX.role !== 'admin') { BX.toast('Tài khoản chỉ có quyền xem.'); return Promise.reject(new Error('viewer')); }
    return withAuth(API_URL).then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }); })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { if (!d || d.ok === false) throw new Error((d && d.error) || 'Lỗi máy chủ'); return d; });
  };
  /* dữ liệu tuyển dụng dùng chung (Bảng điều khiển + Tuyển dụng + Kho CV) */
  BX.td = function (fresh) {
    if (BX.data.td && !fresh) return Promise.resolve(BX.data.td);
    return BX.api('', fresh ? { fresh: 1 } : null, { fast: !fresh }).then(function (d) { BX.data.td = d; return d; });
  };

  /* vị trí nội bộ đang tuyển = có CV nộp trong 30 ngày gần nhất; ten: chữ hiện trên thẻ (tối đa 3 tên, đã escape) */
  BX.viTriMo = function (td) {
    var lim = new Date(), co = {}; lim.setHours(0, 0, 0, 0); lim.setDate(lim.getDate() - 30);
    (td.tuyendung || []).forEach(function (c) { var d = BX.dmy(c.ngayNop); if (d && d >= lim && c.viTri) co[c.viTri] = 1; });
    var mo = Object.keys(co).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
    return { mo: mo, tong: Math.max((td.viTriList || []).length, mo.length), ten: BX.esc(mo.slice(0, 3).join(' · ')) + (mo.length > 3 ? ' +' + (mo.length - 3) : '') };
  };

  /* ---------- biểu đồ + nhận xét + KPI ---------- */
  var base = { textStyle: { fontFamily: 'Inter' }, animationDuration: 1200, animationEasing: 'cubicOut', tooltip: { trigger: 'axis', confine: true } };
  BX.kmax = function (k) { return function (v) { return Math.max(v.max, Math.ceil(k * 1.15)); }; };
  BX.ax = { axisLine: { lineStyle: { color: C.ln } }, axisTick: { show: false }, axisLabel: { color: C.mu, fontSize: 10 } };
  BX.ay = { splitLine: { lineStyle: { color: C.ln, type: 'dashed' } }, axisLabel: { color: C.mu, fontSize: 10 } };
  BX.chart = function (el, opt) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el || !window.echarts) return null;
    var c = echarts.init(el); c.setOption(Object.assign({}, base, opt)); BX.charts.push(c);
    /* khung đổi kích thước sau khi vẽ (nội dung bên dưới hiện ra) → co biểu đồ theo khung, không đè lên chữ */
    if (window.ResizeObserver) { c._ro = new ResizeObserver(function () { if (!c.isDisposed() && el.clientWidth && el.clientHeight && (c.getWidth() !== el.clientWidth || c.getHeight() !== el.clientHeight)) c.resize(); }); c._ro.observe(el); }
    return c;
  };
  BX.ai = function (html) { return '<div class="ai"><i class="ti ti-sparkles"></i><span>' + html + '</span></div>'; };
  BX.card = function (title, id, ai, opt) { opt = opt || {}; return '<div class="cd' + (opt.cls ? ' ' + opt.cls : '') + '"><h3>' + title + (opt.note ? '<small>' + opt.note + '</small>' : '') + '</h3><div class="ch' + (opt.size ? ' ' + opt.size : '') + '" id="' + id + '"></div>' + (ai ? BX.ai(ai) : '') + '</div>'; };
  BX.kcard = function (o) { return '<div class="k' + (o.hl ? ' or' : '') + '"><div class="t"><i class="ti ' + o.icon + '"></i>' + o.label + '</div><b>' + o.value + '</b>' + (o.pill ? '<span class="pill ' + (o.pc || '') + '">' + o.pill + '</span>' : '')  + '</div>'; };
  /* KPI tiến độ: thực tế / mục tiêu, kèm dự báo cuối kỳ theo nhịp hiện tại */
  /* Lượt xem Page theo ngày: số bot lưu trong Sheet + số Meta trực tiếp đè lên (36 ngày gần nhất). KPI = cộng dồn từ khi mở Page */
  BX.PAGE_KPI = 100000;
  BX.pageViews = function (ops, live) {
    var V = {}; (ops.metrics || []).forEach(function (m) { if (m.nguon === 'Page' && m.chiSo === 'Lượt xem nội dung') V[m.ngay] = Number(m.giaTri) || 0; });
    if (live) Object.keys(live.days || {}).forEach(function (k) { V[k] = Number(live.days[k].V) || 0; });
    /* ngày số liệu = ngày giờ Mỹ (như Meta); hôm nay chưa đủ ngày nên nhịp tính 7 ngày kết thúc hôm qua */
    var la = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), l7 = 0;
    for (var i = 1; i <= 7; i++) { var d = new Date(la + 'T12:00:00'); d.setDate(d.getDate() - i); l7 += V[BX.key(d)] || 0; }
    var ks = Object.keys(V).sort(), start = ks.filter(function (k) { return V[k] > 0; })[0] || la, total = ks.reduce(function (a, k) { return a + V[k]; }, 0);
    var left = Math.max(0, BX.PAGE_KPI - total), pace = l7 / 7;
    var note = !left ? 'Đã đạt mốc.' : 'Còn thiếu <b>' + BX.n(left) + '</b>. ' + (pace ? 'Nhịp 7 ngày qua ' + BX.n(pace) + ' lượt/ngày: còn khoảng <b>' + BX.n(Math.ceil(left / pace)) + ' ngày</b>.' : 'Chưa có lượt xem trong 7 ngày qua.');
    return { V: V, total: total, start: start, today: la, note: note };
  };
  BX.kpi = function (o) {
    var p = o.target ? Math.min(100, o.value / o.target * 100) : 0, fc = o.elapsed > 0 && o.target ? o.value / o.elapsed / o.target : 0, cls = fc >= 1 ? 'up' : fc >= .8 ? 'w' : 'dn';
    var dub = o.elapsed > 0 ? 'Dự báo cuối ' + o.period + ': <b>' + BX.n(o.value / o.elapsed) + '</b> / ' + BX.n(o.target) + (fc >= 1 ? ' — đạt KPI.' : ' — thiếu ' + BX.n(o.target - o.value / o.elapsed) + ', cần tăng tốc.') : (o.note || '');
    return '<div class="kpi"><div class="r"><span>' + o.label + '</span></div><div class="r"><b>' + BX.n(o.value) + '</b><small>/ ' + BX.n(o.target) + ' ' + (o.unit || '') + '</small><span class="pill ' + cls + '">' + BX.n(p, 0) + '%</span></div>' +
      '<div class="bar"><i style="width:0" data-w="' + p + '"></i></div><p>' + dub + '</p></div>';
  };
  BX.animate = function (root) { requestAnimationFrame(function () { (root || document).querySelectorAll('.bar i[data-w]').forEach(function (i) { i.style.width = i.dataset.w + '%'; }); }); };
  /* tìm chỗ rơi mạnh nhất trong 1 chuỗi bước [{name,n}] */
  BX.drop = function (steps) {
    var w = null; for (var i = 1; i < steps.length; i++) { var a = steps[i - 1].n, b = steps[i].n; if (!a) continue; var keep = b / a; if (!w || keep < w.keep) w = { from: steps[i - 1].name, to: steps[i].name, keep: keep, lost: a - b }; } return w;
  };
  /* phễu dùng chung: bước rơi mạnh nhất tô đỏ (truyền drop đã tính, hoặc tự tính) */
  BX.funnel = function (el, steps, drop, right) {
    var cols = [C.or, '#F48558', C.or2, C.or3, C.sand, C.ink]; drop = drop === undefined ? BX.drop(steps) : drop;
    return BX.chart(el, { tooltip: { trigger: 'item', formatter: function (p) { return p.name + ': ' + BX.n(p.value); } },
      series: [{ type: 'funnel', left: 6, right: right || 160, top: 6, bottom: 6, minSize: '8%', gap: 3, sort: 'none', label: { position: 'right', color: C.ink, formatter: function (p) { return p.name + '  ' + BX.n(p.value); } }, labelLine: { show: false },
        data: steps.map(function (f, i) { return { name: f.name, value: f.n, itemStyle: { color: drop && f.name === drop.to ? C.bad : i === steps.length - 1 ? C.ink : cols[i % 5] } }; }) }] });
  };
  function disposeCharts() { BX.charts.forEach(function (c) { if (c._ro) c._ro.disconnect(); try { c.dispose(); } catch (e) { /* đã huỷ */ } }); BX.charts = []; }
  BX.clearCharts = disposeCharts;
  window.addEventListener('resize', function () { BX.charts.forEach(function (c) { c.resize(); }); });

  /* ---------- menu + điều hướng ---------- */
  function findParent(id) { for (var i = 0; i < NAV.length; i++) { var g = NAV[i]; if (g.id === id) return g; if (g.sub && g.sub.some(function (s) { return s.id === id; })) return g; } return null; }
  function renderNav(cur) {
    var par = findParent(cur), open = BX._open || {};
    if (par && par.sub) open[par.id] = true; BX._open = open;
    $('#nav').innerHTML = NAV.map(function (g) {
      if (!g.sub) return '<div class="nv' + (g.id === cur ? ' on' : '') + '" data-go="' + g.id + '"><i class="ti ' + g.icon + '"></i>' + g.label + '</div>';
      return '<div class="nv' + (open[g.id] ? ' open' : '') + (par === g ? ' act' : '') + '" data-tg="' + g.id + '"><i class="ti ' + g.icon + '"></i>' + g.label + '<i class="ti ti-chevron-down cv"></i></div>' +
        '<div class="sub">' + g.sub.map(function (s) { return '<a class="' + (s.id === cur ? 'on' : '') + '" data-go="' + s.id + '">' + s.label + '</a>'; }).join('') + '</div>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]'); if (a) { location.hash = '#/' + a.dataset.go; return; }
    var t = e.target.closest('[data-tg]'); if (t) { BX._open = BX._open || {}; BX._open[t.dataset.tg] = !BX._open[t.dataset.tg]; renderNav(cur()); }
  });
  function cur() { var h = location.hash.replace(/^#\/?/, ''); return FILE[h] ? h : 'dash'; }
  var loaded = {};
  function loadFile(f) {
    if (loaded[f]) return loaded[f];
    loaded[f] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'tabs/' + f + '.js?v=' + VER; s.onload = res; s.onerror = function () { delete loaded[f]; rej(new Error('Không tải được ' + f)); }; document.head.appendChild(s); });
    return loaded[f];
  }
  function route() {
    var id = cur(), el = $('#content'); renderNav(id); disposeCharts(); WATCH = null;
    el.innerHTML = '<div class="load">Đang tải…</div>';
    loadFile(FILE[id]).then(function () {
      var t = BX.tabs[id]; if (!t) throw new Error('Tab chưa có: ' + id);
      el.innerHTML = ''; el.className = 'mn fade'; void el.offsetWidth;
      return t(el, BX);
    }).catch(function (e) { el.innerHTML = '<div class="cd empty"><i class="ti ti-alert-triangle"></i> ' + BX.esc(e.message) + ' · <a href="javascript:location.reload()">Tải lại</a></div>'; });
  }
  BX.rerender = route;
  window.addEventListener('hashchange', route);

  /* ---------- đăng nhập ---------- */
  firebase.initializeApp({ apiKey: 'AIzaSyBX9fCTBfE0Z7WWtJaZu_n8F4NySn1Dq1U', authDomain: 'bigx-chamcong-hr.firebaseapp.com', projectId: 'bigx-chamcong-hr', appId: '1:576164766996:web:37dcc1e67b61ac661cce01' });
  var WHO = 'bx2_who';
  /* xoá bộ nhớ tạm của web trên máy (all: cả thông tin đăng nhập; không thì chỉ dọn mục cũ thừa: khoá có tham số kiểu cũ, whoami) */
  /* dữ liệu tạm của các bản web cũ (trước 03/12/2026), không còn dùng: xoá đích danh, không đụng khoá khác */
  var OLD = ['bigx_hr_cache_v1', 'bigx_ctv_cache_v1', 'bigx_ctv_cal_v1', 'bigx_cvai_cache_v1', 'bigx_bot_cache_v1', 'bigx_pai_state_v1', 'bigx_pai_health_v1', 'bx_who_v1', 'bx_theme_v5'];
  function clearCache(all) {
    OLD.forEach(function (k) { localStorage.removeItem(k); });
    var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('bx2_') === 0) ks.push(k); }
    ks.forEach(function (k) { if (all || k.indexOf('{') > -1 || k === 'bx2_whoami') localStorage.removeItem(k); });
  }
  try { clearCache(false); } catch (e) { /* trình duyệt chặn bộ nhớ: bỏ qua */ }
  function show(who) {
    BX.role = who.role; BX.user = who.email; BX.name = who.name || '';
    $('#gate').classList.add('hide'); $('#app').classList.remove('hide');
    $('#uname').textContent = who.name || who.email.split('@')[0]; $('#urole').textContent = who.role === 'admin' ? 'Quản trị' : 'Chỉ xem';
    $('#uava').textContent = (who.name || who.email).split(/[\s.@]+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
    if (!BX._booted) { BX._booted = true; route(); setTimeout(function () { ['ctv', 'aiops', 'bot', 'cvai', 'pagelive', 'health'].forEach(function (a) { BX.api(a, null, { fast: false }).catch(function () { /* tải trước: lỗi thì tab tự tải lại khi mở */ }); }); }, 1500); }
  }
  function gate(msg) { $('#app').classList.add('hide'); $('#gate').classList.remove('hide'); var e = $('#gerr'); e.textContent = msg || ''; e.classList.toggle('hide', !msg); }
  firebase.auth().onAuthStateChanged(function (u) {
    if (!u) { BX.role = null; gate(''); return; }
    var email = String(u.email || '').toLowerCase(), c = null;
    try { c = JSON.parse(localStorage.getItem(WHO) || 'null'); } catch (e) { localStorage.removeItem(WHO); }
    if (c && c.email !== email) { clearCache(true); c = null; } /* đổi tài khoản trên cùng máy → bỏ dữ liệu của người trước */
    if (c) show(c);
    BX.api('whoami', null, { noCache: true }).then(function (d) {
      if (!d.role) throw new Error('unauthorized');
      var who = { email: email, role: d.role, name: d.name || '' };
      localStorage.setItem(WHO, JSON.stringify(who));
      if (!c || c.role !== who.role) { if (BX._booted) location.reload(); else show(who); }
    }).catch(function (e) {
      if (/hết hạn|unauthorized/.test(e.message)) { clearCache(true); firebase.auth().signOut(); gate('Tài khoản ' + email + ' không có quyền truy cập.'); }
      else if (!c) gate('Chưa kiểm tra được quyền (mạng chậm?) — tải lại trang.');
    });
  });
  $('#gbtn').addEventListener('click', function () {
    var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    firebase.auth().signInWithPopup(p).catch(function (e) { gate('Đăng nhập thất bại: ' + e.message); });
  });
  $('#logout').addEventListener('click', function () { clearCache(true); firebase.auth().signOut().then(function () { location.reload(); }); });
})();
