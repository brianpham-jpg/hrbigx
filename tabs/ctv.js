/* Remote JOB › CTV Booking KOC: Tổng quan (KPI 50 người/tuần, phễu, nguồn) · Gửi thư mời (admin) · Tiến độ phỏng vấn (lịch hr@bigx.vn). */
(function () {
  'use strict';
  var KPI = 50, GUESTS = ['kim.nguyen@bigx.vn', 'uyen.nguyen@bigx.vn', 'nam.nguyen@bigx.vn', 'huy.nguyen@bigx.vn', 'dung.tong@bigx.vn', 'ecom-drive@bigx.vn', 'an.nguyen@bigx.vn'], MIN = 15, MAXDAY = 6;
  var DESC = 'Chào {Họ tên},\n\nBigX mời bạn tham gia buổi trao đổi ngắn (15 phút) qua Google Meet về vị trí Cộng tác viên Booking KOC. Bạn vui lòng mở camera trong buổi trao đổi.\n\nThời gian: {Ngày} · {Giờ bắt đầu} – {Giờ kết thúc}\nLink tham gia: Google Meet đính kèm trong lịch này.\n\nTrân trọng,\nPhòng Nhân sự BigX';
  var low = function (s) { return String(s || '').toLowerCase().normalize('NFC').trim(); };
  function hrOf(r) { var v = low(r.hrReview); if (!v || /^chưa/.test(v)) return 'chua'; if (/fail|không đạt|loại/.test(v)) return 'fail'; if (/cân nhắc|xem lại|xem tay/.test(v)) return 'can'; if (/pass|đạt/.test(v)) return 'pass'; return 'khac'; }
  function lhOf(r) { var v = low(r.lienHe); if (!v || /^chưa/.test(v)) return 'chua'; if (/nhận ctv/.test(v)) return 'nhan'; if (/từ chối/.test(v)) return 'tuchoi'; if (/không phản hồi/.test(v)) return 'khongph'; if (/loại/.test(v)) return 'loai'; return 'da'; }
  function tomorrow() { var d = new Date(); d.setDate(d.getDate() + 1); return BX.key(d); }
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  var S = { sub: 'tong', inv: { sel: {}, q: '', title: 'Meeting trao đổi - phỏng vấn CTV Booking KOC', date: tomorrow(), start: '14:00', gap: 0, desc: DESC, guests: {}, msg: '', res: null } };

  BX.tabs.ctv = function (el, BX) {
    var subs = [['tong', 'Tổng quan'], ['td', 'Tiến độ phỏng vấn']]; if (BX.role === 'admin') subs.splice(1, 0, ['moi', 'Gửi thư mời']);
    el.innerHTML = '<div class="hd"><h1>CTV Booking KOC</h1><div class="tg">' + subs.map(function (s) { return '<button data-s="' + s[0] + '" class="' + (S.sub === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div><div class="sp"></div><small id="c-up"></small></div><div id="c-body"><div class="load">Đang tải…</div></div>';
    el.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { S.sub = b.dataset.s; BX.rerender(); }; });
    var body = el.querySelector('#c-body');
    if (S.sub === 'td') return tienDo(body, BX);
    BX.api('ctv', null, { cached: function (d) { S.d = d; } }).then(function (d) { S.d = d; go(); }).catch(function (e) { if (S.d) go(); else body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
    function go() { el.querySelector('#c-up').textContent = 'Cập nhật ' + (S.d.updated || ''); if (S.sub === 'moi' && BX.role === 'admin') moi(body, BX); else tong(body, BX); }
  };

  function tong(body, BX) {
    var C = BX.C, R = S.d.rows, G = S.d.group || [], now = new Date();
    var nhan = G.filter(function (g) { return g.trangThai === 'Nhận CTV'; }), koc = G.filter(function (g) { return g.kocDau; }).length;
    var ws = BX.weekStart(now), weeks = [], wk = {}, reg = {};
    for (var i = 9; i >= 0; i--) { var d = new Date(ws); d.setDate(d.getDate() - i * 7); var k = BX.key(d); weeks.push(k); wk[k] = 0; reg[k] = 0; }
    nhan.forEach(function (g) { var d = BX.dmy(g.batDau); if (d) { var k = BX.key(BX.weekStart(d)); if (k in wk) wk[k]++; } });
    R.forEach(function (r) { var d = BX.dmy(r.ngay); if (d) { var k = BX.key(BX.weekStart(d)); if (k in reg) reg[k]++; } });
    var cur = wk[weeks[9]], dow = ((now.getDay() + 6) % 7) + 1;
    var F = [{ name: 'Đăng ký form', n: R.length }, { name: 'HR PASS', n: R.filter(function (r) { return hrOf(r) === 'pass'; }).length },
      { name: 'Đã liên hệ', n: R.filter(function (r) { var l = lhOf(r); return l !== 'chua' && l !== 'loai'; }).length }, { name: 'Nhận CTV', n: nhan.length }];
    var drop = BX.drop(F);
    var kn = {}; R.forEach(function (r) { var k = r.kinhNghiem || 'Không rõ'; kn[k] = kn[k] || { n: 0, p: 0 }; kn[k].n++; if (lhOf(r) === 'nhan') kn[k].p++; });
    var knk = Object.keys(kn).sort(function (a, b) { return kn[b].n - kn[a].n; });
    var bestKn = knk.filter(function (k) { return kn[k].n >= 10; }).sort(function (a, b) { return kn[b].p / kn[b].n - kn[a].p / kn[a].n; })[0];
    var lost = {}; R.forEach(function (r) { var l = lhOf(r); if (l === 'tuchoi' || l === 'khongph' || l === 'loai') lost[l] = (lost[l] || 0) + 1; });
    var wait = R.filter(function (r) { return hrOf(r) === 'pass' && lhOf(r) === 'da' && !String(r.ngayLienHe || '').trim(); }).length;
    var avgReg = weeks.slice(5, 9).reduce(function (a, k) { return a + reg[k]; }, 0) / 4;
    body.innerHTML = '<div class="kp">' + BX.kpi({ label: '<i class="ti ti-target"></i> Nhận CTV tuần này', value: cur, target: KPI, unit: 'người', period: 'tuần', elapsed: dow / 7 }) +
      BX.kcard({ icon: 'ti-user-plus', label: 'Đăng ký tuần này', value: reg[weeks[9]], pill: 'TB 4 tuần: ' + BX.n(avgReg, 1), hl: 1 }) +
      BX.kcard({ icon: 'ti-user-check', label: 'Tổng đã nhận', value: BX.n(nhan.length), pill: BX.pct(nhan.length, R.length) + ' số đăng ký', pc: 'up' }) +
      BX.kcard({ icon: 'ti-clock', label: 'Chờ gửi thư mời', value: wait, pill: wait ? 'HR PASS + đã liên hệ, chưa có lịch' : 'Không ai chờ', pc: wait ? 'w' : 'up' }) + '</div>' +
      '<div class="g2">' + BX.card('Đăng ký và nhận CTV theo tuần', 'c1', 'Nhận tuần này <b>' + cur + '/' + KPI + '</b>. Để đạt KPI cần khoảng <b>' + BX.n(KPI / Math.max(.01, nhan.length / Math.max(1, R.length))) + '</b> lượt đăng ký/tuần với tỷ lệ nhận hiện tại (' + BX.pct(nhan.length, R.length) + '), đang có trung bình ' + BX.n(avgReg, 1) + '.', { note: 'đường đỏ: KPI 50' }) +
      BX.card('Phễu CTV', 'c2', drop ? 'Rơi mạnh nhất ở <b>' + drop.from + ' → ' + drop.to + '</b>: giữ ' + BX.n(drop.keep * 100, 0) + '%. ' + (wait ? '<b>' + wait + '</b> người đang nghẽn ở bước gửi thư mời.' : '') : '') + '</div>' +
      '<div class="g11">' + BX.card('Kinh nghiệm của người đăng ký', 'c3', bestKn ? 'Nhóm <b>' + BX.esc(bestKn) + '</b> có tỷ lệ được nhận cao nhất (' + BX.pct(kn[bestKn].p, kn[bestKn].n, 0) + ') — ưu tiên đăng tin nhắm nhóm này.' : '', { note: 'cột cam: được nhận' }) +
      BX.card('Lý do rơi', 'c4', 'Loại <b>' + (lost.loai || 0) + '</b> · Từ chối <b>' + (lost.tuchoi || 0) + '</b> · Không phản hồi <b>' + (lost.khongph || 0) + '</b>. ' + (koc ? '' : 'Cột KOC đầu tiên trong Theo dõi Group chưa có dữ liệu nên chưa đo được mốc 7 ngày.')) + '</div>';
    BX.animate(body);
    BX.chart('c1', { grid: { left: 30, right: 10, top: 24, bottom: 22 }, legend: { top: 0, right: 90, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: Object.assign({ type: 'category', data: weeks.map(function (w) { return w.slice(8) + '/' + w.slice(5, 7); }) }, BX.ax), yAxis: Object.assign({ type: 'value', max: BX.kmax(KPI) }, BX.ay),
      series: [{ name: 'Đăng ký', type: 'bar', barWidth: '30%', data: weeks.map(function (w) { return reg[w]; }), itemStyle: { color: C.sand, borderRadius: [5, 5, 0, 0] } },
        { name: 'Nhận CTV', type: 'bar', barWidth: '30%', data: weeks.map(function (w) { return wk[w]; }), itemStyle: { color: C.or, borderRadius: [5, 5, 0, 0] }, markLine: { symbol: 'none', data: [{ yAxis: KPI }], lineStyle: { color: C.bad, type: 'dashed' }, label: { formatter: 'KPI 50', position: 'insideEndTop', color: C.bad, fontSize: 10 } } }] });
    BX.chart('c2', { tooltip: { trigger: 'item' }, series: [{ type: 'funnel', left: 6, right: 160, top: 6, bottom: 6, minSize: '10%', gap: 3, sort: 'none', label: { position: 'right', color: C.ink, formatter: '{b}  {c}' }, labelLine: { show: false },
      data: F.map(function (f, i) { return { name: f.name, value: f.n, itemStyle: { color: drop && f.name === drop.to ? C.bad : [C.or, '#F48558', C.or2, C.ink][i] } }; }) }] });
    BX.chart('c3', { grid: { left: 150, right: 36, top: 6, bottom: 6 }, xAxis: { type: 'value', show: false }, yAxis: { type: 'category', inverse: true, data: knk, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink } },
      series: [{ name: 'Đăng ký', type: 'bar', barWidth: 14, barGap: '-100%', data: knk.map(function (k) { return kn[k].n; }), itemStyle: { color: '#F0E6DC', borderRadius: 6 }, label: { show: true, position: 'right', color: C.mu } },
        { name: 'Được nhận', type: 'bar', barWidth: 14, data: knk.map(function (k) { return kn[k].p; }), itemStyle: { color: C.or, borderRadius: 6 } }] });
    BX.chart('c4', { tooltip: { trigger: 'item' }, series: [{ type: 'pie', radius: ['50%', '78%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { color: C.ink, formatter: '{b}\n{c}' },
      data: [['Loại', lost.loai, C.bad], ['Từ chối', lost.tuchoi, C.or2], ['Không phản hồi', lost.khongph, C.gr]].map(function (x) { return { name: x[0], value: x[1] || 0, itemStyle: { color: x[2] } }; }) }] });
  }

  /* ---- Gửi thư mời (Google Calendar từ hr@bigx.vn) ---- */
  function moi(body, BX) {
    var I = S.inv, R = S.d.rows;
    var el = R.filter(function (r) { return r.maCtv && hrOf(r) === 'pass' && lhOf(r) === 'da' && !String(r.ngayLienHe || '').trim(); }).sort(function (a, b) { return (BX.dmy(b.ngay) || 0) - (BX.dmy(a.ngay) || 0); });
    function sel() { return el.filter(function (r) { return I.sel[r.maCtv]; }); }
    function list() { var q = low(I.q); return el.filter(function (r) { return !q || low(r.ten + ' ' + r.maCtv).indexOf(q) > -1; }); }
    function dayLoad() {
      if (!I.date || (I.day && I.day.date === I.date && !I.day.stale)) return; var date = I.date; I.day = { date: date, loading: 1 };
      BX.post({ action: 'ctvInvLoad', date: date }).then(function (d) { I.day = { date: date, counts: d.counts }; }).catch(function (e) { I.day = { date: date, error: e.message }; }).then(function () { if (I.date === date) draw(); });
    }
    function check() {
      var n = sel().length, g = GUESTS.filter(function (x) { return I.guests[x]; }); if (!n || !g.length) { I.conf = null; return; }
      var key = JSON.stringify([I.date, I.start, I.gap, n, g]); if (I.conf && I.conf.key === key) return; I.conf = { key: key, loading: 1 };
      clearTimeout(I.t); I.t = setTimeout(function () {
        BX.post({ action: 'ctvInvCheck', date: I.date, start: I.start, gap: +I.gap || 0, n: n, guests: g }).then(function (d) { if (I.conf && I.conf.key === key) I.conf = { key: key, list: d.conflicts || [], load: d.load || [] }; })
          .catch(function (e) { if (I.conf && I.conf.key === key) I.conf = { key: key, error: e.message }; }).then(function () { if (I.conf && I.conf.key === key) draw(); });
      }, 600);
    }
    function draw() {
      var L = list(), SEL = sel(), t = String(I.start || '').split(':'), m0 = (+t[0]) * 60 + (+t[1] || 0), gap = +I.gap || 0, ds = (I.date || '').split('-'), dl = ds.length === 3 ? ds[2] + '/' + ds[1] : '—';
      var cf = I.conf && I.conf.list ? I.conf.list.filter(function (x) { return !x.error; }) : [], over = I.conf && I.conf.load ? I.conf.load.filter(function (x) { return !x.error && x.total > MAXDAY; }) : [];
      var end = m0 + SEL.length * (MIN + gap) - gap, badge = function (g) { var D = I.day; if (!D || D.date !== I.date || D.loading) return '…'; if (D.error) return '?'; var n = (D.counts[g] || 0) + (I.guests[g] ? SEL.length : 0); return n + '/' + MAXDAY + (n > MAXDAY ? ' ⚠' : ''); };
      body.innerHTML = '<div class="g11"><div class="cd"><h3>1 · Chọn người nhận<small>HR PASS · Đã liên hệ · chưa có lịch</small></h3><div class="fbar"><input class="in" id="i-q" placeholder="Tìm tên / mã CTV" value="' + BX.esc(I.q) + '"><span class="pill">Đã chọn ' + SEL.length + '</span></div>' +
        '<div class="tw" style="max-height:320px"><table class="t"><thead><tr><th><input type="checkbox" id="i-all"' + (L.length && L.every(function (r) { return I.sel[r.maCtv]; }) ? ' checked' : '') + '></th><th>Mã CTV</th><th>Ứng viên</th><th>Ngày gửi</th><th>Kinh nghiệm</th></tr></thead><tbody>' +
        (L.length ? L.map(function (r) { var d = BX.dmy(r.ngay); return '<tr><td><input type="checkbox" data-m="' + BX.esc(r.maCtv) + '"' + (I.sel[r.maCtv] ? ' checked' : '') + '></td><td>' + BX.esc(r.maCtv) + '</td><td>' + BX.esc(r.ten) + '</td><td>' + (d ? BX.key(d).slice(8) + '/' + BX.key(d).slice(5, 7) : '—') + '</td><td>' + BX.esc(r.kinhNghiem || '—') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Không có ai chờ gửi thư mời.</td></tr>') + '</tbody></table></div></div>' +
        '<div class="cd"><h3>2 · Thời gian & người tham gia<small>15 phút/người · gửi từ hr@bigx.vn · brian luôn tham gia</small></h3>' +
        '<div class="fbar"><input class="in" style="flex:1" id="i-title" value="' + BX.esc(I.title) + '"></div><div class="fbar"><input class="in" type="date" id="i-date" value="' + BX.esc(I.date) + '"><input class="in" type="time" step="300" id="i-start" value="' + BX.esc(I.start) + '">' +
        '<select class="in" id="i-gap"><option value="0"' + (gap ? '' : ' selected') + '>Nối liền</option><option value="5"' + (gap === 5 ? ' selected' : '') + '>Nghỉ 5 phút</option></select></div>' +
        '<textarea class="in" id="i-desc" rows="6" style="width:100%">' + BX.esc(I.desc) + '</textarea><div class="chips" style="margin-top:8px">' + GUESTS.map(function (g) { return '<button data-g="' + g + '" class="' + (I.guests[g] ? 'on' : '') + '">' + g.split('@')[0] + ' · ' + badge(g) + '</button>'; }).join('') + '</div></div></div>' +
        '<div class="cd"><h3>3 · Xem trước & gửi<small>' + (SEL.length ? dl + ' · ' + hm(m0) + ' → ' + hm(end) : '') + '</small></h3>' +
        (SEL.length ? '<div class="tw" style="max-height:260px"><table class="t"><thead><tr><th>#</th><th>Giờ</th><th>Mã CTV</th><th>Ứng viên</th></tr></thead><tbody>' + SEL.map(function (r, i) { var a = m0 + i * (MIN + gap), hit = cf.filter(function (x) { return x.slots.indexOf(i + 1) > -1; }); return '<tr' + (hit.length ? ' style="background:#FCE6E1"' : '') + '><td>' + (i + 1) + '</td><td>' + hm(a) + '–' + hm(a + MIN) + (hit.length ? ' ⚠ trùng ' + hit.map(function (x) { return x.host.split('@')[0]; }).join(', ') : '') + '</td><td>' + BX.esc(r.maCtv) + '</td><td>' + BX.esc(r.ten) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">Chưa chọn người nhận.</div>') +
        (end > 18 * 60 && SEL.length ? BX.ai('Kết thúc sau 18:00 — nên chia sang ngày khác.') : '') + (cf.length ? BX.ai('<b>Trùng lịch người host</b>: ' + cf.map(function (x) { return BX.esc(x.host) + ' (' + BX.esc(x.busy) + ')'; }).join(' · ')) : '') +
        (over.length ? BX.ai('<b>Vượt ' + MAXDAY + ' buổi/ngày</b>: ' + over.map(function (x) { return BX.esc(x.host.split('@')[0]) + ' ' + x.total; }).join(' · ') + ' — chỉ cảnh báo.') : '') +
        (I.msg ? BX.ai(I.msg) : '') + (I.res ? '<table class="t"><tbody>' + I.res.map(function (x) { return '<tr><td>' + BX.esc(x.ma) + '</td><td>' + (x.ok ? '<span class="pill up">Đã gửi ' + BX.esc(x.time) + '</span>' + (x.warn ? ' ' + BX.esc(x.warn) : '') : '<span class="pill dn">' + BX.esc(x.error) + '</span>') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
        '<div class="fbar" style="margin-top:10px"><button class="btn ghost" id="i-test"' + (I.sending || !SEL.length ? ' disabled' : '') + '>Gửi thử cho tôi</button>' +
        (I.confirm ? '<button class="btn ghost" id="i-cancel">Huỷ</button><button class="btn or" id="i-send">Xác nhận gửi ' + SEL.length + ' thư mời</button>' : '<button class="btn or" id="i-ask"' + (I.sending || !SEL.length || SEL.length > 40 ? ' disabled' : '') + '>' + (I.sending ? 'Đang gửi…' : 'Gửi ' + SEL.length + ' thư mời') + '</button>') + '</div>' +
        '<small style="color:#8C847B">Gửi xong, file Đăng ký tự ghi Ngày phỏng vấn cho người đã gửi; các cột khác giữ nguyên.</small></div>';
      var $ = function (s) { return body.querySelector(s); }, set = function (k, v) { I[k] = v; I.confirm = false; };
      $('#i-q').oninput = function (e) { I.q = e.target.value; clearTimeout(I.qt); I.qt = setTimeout(draw, 250); };
      $('#i-all').onchange = function (e) { L.forEach(function (r) { if (e.target.checked) I.sel[r.maCtv] = 1; else delete I.sel[r.maCtv]; }); check(); draw(); };
      body.querySelectorAll('[data-m]').forEach(function (c) { c.onchange = function () { if (c.checked) I.sel[c.dataset.m] = 1; else delete I.sel[c.dataset.m]; I.confirm = false; check(); draw(); }; });
      body.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { I.guests[b.dataset.g] = !I.guests[b.dataset.g]; I.confirm = false; check(); draw(); }; });
      $('#i-title').oninput = function (e) { set('title', e.target.value); }; $('#i-desc').oninput = function (e) { set('desc', e.target.value); };
      $('#i-date').onchange = function (e) { set('date', e.target.value); dayLoad(); check(); draw(); }; $('#i-start').onchange = function (e) { set('start', e.target.value); check(); draw(); }; $('#i-gap').onchange = function (e) { set('gap', +e.target.value); check(); draw(); };
      if ($('#i-ask')) $('#i-ask').onclick = function () { I.confirm = true; draw(); };
      if ($('#i-cancel')) $('#i-cancel').onclick = function () { I.confirm = false; draw(); };
      if ($('#i-send')) $('#i-send').onclick = function () { send(false); };
      $('#i-test').onclick = function () { send(true); };
    }
    function send(test) {
      var SEL = sel(); if (!SEL.length || I.sending) return;
      I.sending = true; I.confirm = false; I.res = null; I.msg = test ? 'Đang gửi thử…' : 'Đang gửi ' + SEL.length + ' thư mời… (1–2 giây/người)'; draw();
      BX.post({ action: 'ctvInvite', test: !!test, ids: SEL.map(function (r) { return r.maCtv; }), title: I.title, desc: I.desc, date: I.date, start: I.start, gap: +I.gap || 0, guests: GUESTS.filter(function (g) { return I.guests[g]; }) })
        .then(function (d) { I.res = d.results || []; if (d.test) I.msg = d.sent ? 'Đã gửi thử tới brian.pham@bigx.vn — mở Calendar để xem.' : 'Gửi thử chưa được, xem lỗi bên dưới.'; else { I.msg = 'Đã gửi <b>' + d.sent + '</b>/' + I.res.length + ' thư mời.'; I.res.forEach(function (x) { if (x.ok) delete I.sel[x.ma]; }); } })
        .catch(function (e) { I.msg = 'Không gửi được: ' + BX.esc(e.message); })
        .then(function () { I.sending = false; if (I.day) I.day.stale = true; I.conf = null; if (!test) BX.api('ctv').then(function (d) { S.d = d; draw(); }); else draw(); });
    }
    dayLoad(); draw();
  }

  /* ---- Tiến độ phỏng vấn: số buổi theo ngày/host từ lịch hr@bigx.vn (KPI 50 buổi/tuần) ---- */
  function tienDo(body, BX) {
    var C = BX.C, ws = BX.weekStart(new Date()), from = new Date(ws); from.setDate(from.getDate() - 21); var to = new Date(ws); to.setDate(to.getDate() + 13);
    BX.api('ctvStats', { from: BX.key(from), to: BX.key(to) }).then(function (d) {
      var E = d.events || [], hosts = (d.hosts || []).map(function (h) { return h.split('@')[0]; }), today = BX.key(new Date());
      var weeks = [], wk = {}; for (var i = 0; i < 5; i++) { var x = new Date(from); x.setDate(x.getDate() + i * 7); var k = BX.key(x); weeks.push(k); wk[k] = 0; }
      E.forEach(function (e) { var k = BX.key(BX.weekStart(new Date(e.d + 'T00:00'))); if (k in wk) wk[k]++; });
      var days = []; for (var j = 0; j < 7; j++) { var y = new Date(ws); y.setDate(y.getDate() + j); days.push(BX.key(y)); }
      var hc = {}; E.filter(function (e) { return e.d >= days[0] && e.d <= days[6]; }).forEach(function (e) { (e.hosts || []).forEach(function (h) { h = h.split('@')[0]; hc[h] = hc[h] || {}; hc[h][e.d] = (hc[h][e.d] || 0) + 1; }); });
      var hk = Object.keys(hc).sort(), busy = null; hk.forEach(function (h) { days.forEach(function (dd) { var n = hc[h][dd] || 0; if (!busy || n > busy.n) busy = { h: h, d: dd, n: n }; }); });
      var cur = wk[BX.key(ws)], dow = ((new Date().getDay() + 6) % 7) + 1, up = E.filter(function (e) { return e.d >= today; }).sort(function (a, b) { return (a.d + a.t).localeCompare(b.d + b.t); });
      body.innerHTML = '<div class="kp">' + BX.kpi({ label: '<i class="ti ti-calendar-event"></i> Buổi phỏng vấn tuần này', value: cur, target: KPI, unit: 'buổi', period: 'tuần', elapsed: dow / 7 }) +
        BX.kcard({ icon: 'ti-calendar-time', label: 'Lịch sắp tới', value: up.length, hl: 1, pill: up.length ? 'gần nhất ' + up[0].d.slice(8) + '/' + up[0].d.slice(5, 7) + ' ' + up[0].t : 'chưa có lịch' }) +
        BX.kcard({ icon: 'ti-users', label: 'Người host', value: hosts.length }) + '</div>' +
        '<div class="g11">' + BX.card('Buổi phỏng vấn theo tuần', 'p1', 'Tuần này <b>' + cur + '/' + KPI + '</b> buổi. ' + weeks.filter(function (w) { return w < BX.key(ws); }).map(function (w) { return w.slice(8) + '/' + w.slice(5, 7) + ': ' + wk[w]; }).join(' · '), { note: 'đường đỏ: KPI 50' }) +
        BX.card('Tải từng host tuần này', 'p2', busy && busy.n ? 'Bận nhất: <b>' + BX.esc(busy.h) + '</b> ngày ' + busy.d.slice(8) + '/' + busy.d.slice(5, 7) + ' (' + busy.n + ' buổi' + (busy.n > MAXDAY ? ', vượt ' + MAXDAY + '/ngày' : '') + ').' : 'Tuần này chưa có lịch.', { note: 'tối đa 6 buổi/ngày' }) + '</div>' +
        '<div class="cd"><h3>Lịch sắp tới<small>' + up.length + ' buổi</small></h3><div class="tw" style="max-height:300px"><table class="t"><thead><tr><th>Ngày</th><th>Giờ</th><th>Mã CTV</th><th>Host</th></tr></thead><tbody>' +
        (up.length ? up.map(function (e) { return '<tr><td>' + e.d.slice(8) + '/' + e.d.slice(5, 7) + '</td><td>' + e.t + '–' + e.t2 + '</td><td>' + BX.esc(e.ma || '—') + '</td><td>' + BX.esc((e.hosts || []).map(function (h) { return h.split('@')[0]; }).join(', ')) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="empty">Chưa có lịch.</td></tr>') + '</tbody></table></div></div>';
      BX.animate(body);
      BX.chart('p1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: weeks.map(function (w) { return w.slice(8) + '/' + w.slice(5, 7); }) }, BX.ax), yAxis: Object.assign({ type: 'value', max: BX.kmax(KPI) }, BX.ay),
        series: [{ type: 'bar', barWidth: '45%', data: weeks.map(function (w) { return { value: wk[w], itemStyle: { color: w === BX.key(ws) ? C.or : w > BX.key(ws) ? C.sand : C.or3, borderRadius: [6, 6, 0, 0] } }; }), markLine: { symbol: 'none', data: [{ yAxis: KPI }], lineStyle: { color: C.bad, type: 'dashed' }, label: { formatter: 'KPI 50', position: 'insideEndTop', color: C.bad, fontSize: 10 } } }] });
      BX.chart('p2', { tooltip: { trigger: 'item' }, grid: { left: 80, right: 10, top: 10, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(function (x) { return x.slice(8) + '/' + x.slice(5, 7); }) }, BX.ax), yAxis: { type: 'category', data: hk, axisLabel: { color: C.ink }, axisLine: { show: false }, axisTick: { show: false } },
        visualMap: { show: false, min: 0, max: MAXDAY, inRange: { color: ['#F5F2ED', C.or2, C.or, C.bad] } },
        series: [{ type: 'heatmap', data: [].concat.apply([], hk.map(function (h, yi) { return days.map(function (x, xi) { return [xi, yi, hc[h][x] || 0]; }); })), label: { show: true, color: C.ink, formatter: function (p) { return p.value[2] || ''; } }, itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 6 } }] });
    }).catch(function (e) { body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
  }
})();
