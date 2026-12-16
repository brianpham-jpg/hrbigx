/* Remote JOB › CTV Booking KOC: Tổng quan (KPI tháng 60–100 + tiến độ tuần, chọn kỳ, phễu, nguồn) · Gửi thư mời (admin) · Tiến độ phỏng vấn (lịch hr@bigx.vn). */
(function () {
  'use strict';
  var KPI = 50, GUESTS = ['kim.nguyen@bigx.vn', 'uyen.nguyen@bigx.vn', 'nam.nguyen@bigx.vn', 'huy.nguyen@bigx.vn', 'dung.tong@bigx.vn', 'ecom-drive@bigx.vn', 'an.nguyen@bigx.vn'], MIN = 15, MAXDAY = 6;
  var DESC = 'Chào {Họ tên},\n\nBigX mời bạn tham gia buổi trao đổi ngắn (15 phút) qua Google Meet về vị trí Cộng tác viên Booking KOC. Bạn vui lòng mở camera trong buổi trao đổi.\n\nThời gian: {Ngày} · {Giờ bắt đầu} – {Giờ kết thúc}\nLink tham gia: Google Meet đính kèm trong lịch này.\n\nTrân trọng,\nPhòng Nhân sự BigX';
  var low = function (s) { return String(s || '').toLowerCase().normalize('NFC').trim(); };
  function hrOf(r) { var v = low(r.hrReview); if (!v || /^chưa/.test(v)) return 'chua'; if (/fail|không đạt|loại/.test(v)) return 'fail'; if (/cân nhắc|xem lại|xem tay/.test(v)) return 'can'; if (/pass|đạt/.test(v)) return 'pass'; return 'khac'; }
  function lhOf(r) { var v = low(r.lienHe); if (!v || /^chưa/.test(v)) return 'chua'; if (/nhận ctv/.test(v)) return 'nhan'; if (/từ chối/.test(v)) return 'tuchoi'; if (/không phản hồi/.test(v)) return 'khongph'; if (/loại/.test(v)) return 'loai'; return 'da'; }
  function tomorrow() { var d = new Date(); d.setDate(d.getDate() + 1); return BX.key(d); }
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  var S = { sub: 'tong', inv: { sel: {}, q: '', title: 'Meeting trao đổi - phỏng vấn CTV Booking KOC - {Mã CTV}', date: tomorrow(), start: '14:00', gap: 0, desc: DESC, guests: {}, msg: '', res: null }, rng: { p: 'm' } };

  function rangeBar() {
    var P = [['w', 'Tuần này'], ['pw', 'Tuần trước'], ['m', 'Tháng này'], ['pm', 'Tháng trước'], ['3m', '3 tháng']], r = range();
    return '<div class="rp"><div class="tg">' + P.map(function (p) { return '<button data-p="' + p[0] + '" class="' + (S.rng.p === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<span class="lb">Từ</span><input class="in" type="date" id="r-a" value="' + BX.key(r[0]) + '"><span class="lb">đến</span><input class="in" type="date" id="r-b" value="' + BX.key(r[1]) + '"></div>';
  }
  function bindRange(el, BX) {
    el.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.rng = { p: b.dataset.p }; BX.rerender(); }; });
    ['#r-a', '#r-b'].forEach(function (id) { var i = el.querySelector(id); if (i) i.onchange = function () { var a = el.querySelector('#r-a').value, b = el.querySelector('#r-b').value; if (a && b) { S.rng = { p: 'c', from: a, to: b }; BX.rerender(); } }; });
  }

  BX.tabs.ctv = function (el, BX) {
    var subs = [['tong', 'Tổng quan'], ['td', 'Tiến độ phỏng vấn']]; if (BX.role === 'admin') subs.splice(1, 0, ['moi', 'Gửi thư mời']);
    el.innerHTML = '<div class="hd"><h1>CTV Booking KOC</h1><div class="tg">' + subs.map(function (s) { return '<button data-s="' + s[0] + '" class="' + (S.sub === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div><div class="sp"></div>' + (S.sub === 'tong' ? rangeBar() : '') + (S.sub === 'moi' ? '<button class="btn ghost" id="c-ref">Làm mới</button>' : '') + '<small id="c-up"></small></div><div id="c-body"><div class="load">Đang tải…</div></div>';
    el.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { S.sub = b.dataset.s; BX.rerender(); }; });
    var body = el.querySelector('#c-body');
    bindRange(el, BX);
    if (S.sub === 'td') return tienDo(body, BX);
    /* luôn lấy bản mới nhất từ file (bỏ qua bộ nhớ tạm máy chủ); vẫn hiện bản lưu ngay cho nhanh */
    BX.api('ctv', { fresh: 1 }, { cached: function (d) { S.d = d; } }).then(function (d) { S.d = d; go(); }).catch(function (e) { if (S.d) go(); else body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
    var ref = el.querySelector('#c-ref');
    if (ref) ref.onclick = function () {
      ref.disabled = true; ref.textContent = 'Đang tải…';
      BX.api('ctv', { fresh: 1 }, { noCache: true }).then(function (d) { S.d = d; try { localStorage.setItem('bx2_ctv', JSON.stringify(d)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ } go(); BX.toast('Đã lấy dữ liệu mới nhất từ file Đăng ký.'); })
        .catch(function (e) { BX.toast('Chưa làm mới được: ' + e.message); }).then(function () { ref.disabled = false; ref.textContent = 'Làm mới'; });
    };
    /* tự cập nhật mỗi 60 giây khi đang mở Tổng quan: file đổi thì vẽ lại */
    clearInterval(S.poll);
    if (S.sub === 'tong') {
      var at = location.hash;
      S.poll = setInterval(function () {
        if (location.hash !== at || S.sub !== 'tong' || !document.body.contains(body)) { clearInterval(S.poll); return; }
        if (document.hidden) return;
        BX.api('ctv', { fresh: 1 }, { noCache: true }).then(function (d) {
          if (!document.body.contains(body)) return;
          var same = S.d && JSON.stringify([S.d.rows, S.d.group]) === JSON.stringify([d.rows, d.group]);
          S.d = d; try { localStorage.setItem('bx2_ctv', JSON.stringify(d)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ }
          if (same) el.querySelector('#c-up').textContent = 'Cập nhật ' + (d.updated || ''); else go();
        }).catch(function () { /* lỗi mạng: thử lại lượt sau */ });
      }, 60000);
    }
    function go() { el.querySelector('#c-up').textContent = 'Cập nhật ' + (S.d.updated || ''); if (S.sub === 'moi' && BX.role === 'admin') moi(body, BX); else tong(body, BX); }
  };

  /* ---- KPI tháng (60–100 CTV tuỳ mùa) · KPI tuần = KPI tháng × ngày làm việc của tuần ---- */
  var KPI_M = { '2026-11': 100, '2026-12': 70, '2027-01': 80, '2027-02': 60, '2027-03': 100, '2027-04': 90, '2027-05': 70, '2027-06': 100 };
  var OFF = { '2027-01-01': 1, '2027-02-04': 1, '2027-02-05': 1, '2027-02-08': 1, '2027-02-09': 1, '2027-02-10': 1, '2027-04-30': 1 };
  function ym(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function isWork(d) { var w = d.getDay(); return w > 0 && w < 6 && !OFF[BX.key(d)]; }
  function workDays(a, b) { var n = 0, d = new Date(a); d.setHours(0, 0, 0, 0); while (d <= b) { if (isWork(d)) n++; d.setDate(d.getDate() + 1); } return n; }
  function addD(d, n) { d = new Date(d); d.setDate(d.getDate() + n); return d; }
  function dm(d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
  /* chia KPI tháng cho các tuần (trong tháng) theo ngày làm việc, tổng luôn = KPI tháng */
  function monthWeeks(m0) {
    var m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 0), K = KPI_M[ym(m0)] || 0, tot = workDays(m0, m1), W = [], s = new Date(m0);
    while (s <= m1) { var e = addD(BX.weekStart(s), 6); if (e > m1) e = new Date(m1); W.push({ a: new Date(s), b: e, wd: workDays(s, e) }); s = addD(e, 1); }
    var acc = 0, cum = 0; W.forEach(function (w) { cum += w.wd; var t = tot ? Math.round(K * cum / tot) : 0; w.k = t - acc; acc = t; });
    return { K: K, tot: tot, W: W, end: m1 };
  }
  function range() {
    var R = S.rng, t = new Date(); t.setHours(0, 0, 0, 0);
    if (R.p === 'w') return [BX.weekStart(t), addD(BX.weekStart(t), 6)];
    if (R.p === 'pw') return [addD(BX.weekStart(t), -7), addD(BX.weekStart(t), -1)];
    if (R.p === 'm') return [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)];
    if (R.p === 'pm') return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)];
    if (R.p === '3m') return [new Date(t.getFullYear(), t.getMonth() - 2, 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)];
    var a = new Date(R.from + 'T00:00'), b = new Date(R.to + 'T00:00'); if (isNaN(a) || isNaN(b)) return range.call(null, (S.rng = { p: 'm' }));
    return a <= b ? [a, b] : [b, a];
  }

  function tong(body, BX) {
    var C = BX.C, R0 = S.d.rows, G = S.d.group || [], now = new Date(), today = new Date(); today.setHours(0, 0, 0, 0);
    var nhan0 = G.filter(function (g) { return g.trangThai === 'Nhận CTV'; }), koc = G.filter(function (g) { return g.kocDau; }).length;
    var rate = nhan0.length / Math.max(1, R0.length);
    var rg = range(), A = rg[0], B = rg[1], inR = function (d) { return d && d >= A && d <= B; };
    var R = R0.filter(function (r) { return inR(BX.dmy(r.ngay)); }), nhan = nhan0.filter(function (g) { return inR(BX.dmy(g.batDau)); });
    /* mốc KPI: hôm nay nếu nằm trong kỳ, không thì ngày cuối kỳ */
    var isNow = today >= A && today <= B, anc = isNow ? today : B, M = monthWeeks(new Date(anc.getFullYear(), anc.getMonth(), 1));
    var cntIn = function (arr, f, a, b) { return arr.filter(function (x) { var d = BX.dmy(x[f]); return d && d >= a && d <= b; }).length; };
    M.W.forEach(function (w) { w.n = cntIn(nhan0, 'batDau', w.a, w.b); w.r = cntIn(R0, 'ngay', w.a, w.b); w.need = Math.ceil(w.k / Math.max(.01, rate)); w.cur = anc >= w.a && anc <= w.b; w.past = w.b < today; });
    var m0 = new Date(anc.getFullYear(), anc.getMonth(), 1), mN = cntIn(nhan0, 'batDau', m0, isNow || anc > M.end ? M.end : anc), mDone = workDays(m0, anc < M.end ? anc : M.end), mExp = M.tot ? Math.round(M.K * mDone / M.tot) : 0, mLeft = M.tot - mDone;
    var CW = M.W.filter(function (w) { return w.cur; })[0] || M.W[M.W.length - 1], wDone = workDays(CW.a, anc < CW.b ? anc : CW.b), wExp = CW.wd ? Math.round(CW.k * wDone / CW.wd) : 0;
    var mLbl = String(m0.getMonth() + 1).padStart(2, '0') + '/' + m0.getFullYear();
    /* biểu đồ tuần: các tuần trong kỳ, tối thiểu 8 tuần kết thúc ở cuối kỳ */
    var wEnd = BX.weekStart(B), wStart = BX.weekStart(A), weeks = [], wk = {}, reg = {}, wkK = {};
    if ((wEnd - wStart) / 864e5 / 7 < 7) wStart = addD(wEnd, -49);
    for (var d = new Date(wStart); d <= wEnd; d = addD(d, 7)) { var k = BX.key(d); weeks.push(k); wk[k] = 0; reg[k] = 0; }
    var lo = new Date(wStart), hi = addD(wEnd, 6), inW = function (x) { return x && x >= lo && x <= hi; };
    nhan0.forEach(function (g) { var x = BX.dmy(g.batDau); if (inW(x)) wk[BX.key(BX.weekStart(x))]++; });
    R0.forEach(function (r) { var x = BX.dmy(r.ngay); if (inW(x)) reg[BX.key(BX.weekStart(x))]++; });
    weeks.forEach(function (k) { var a = new Date(k + 'T00:00'), b = addD(a, 6), t = 0, has = false; for (var x = new Date(a); x <= b; x = addD(x, 1)) { var mm = ym(x); if (KPI_M[mm] == null || !isWork(x)) continue; has = true; var mw = monthWeeks(new Date(x.getFullYear(), x.getMonth(), 1)); t += mw.K / Math.max(1, mw.tot); } wkK[k] = has ? Math.round(t) : null; });
    var regCur = cntIn(R0, 'ngay', CW.a, CW.b);
    var last4 = [1, 2, 3, 4].map(function (i) { return BX.key(addD(BX.weekStart(today), -7 * i)); }), avgReg = last4.reduce(function (a, k) { return a + cntIn(R0, 'ngay', new Date(k + 'T00:00'), addD(new Date(k + 'T00:00'), 6)); }, 0) / 4;
    /* biểu đồ tháng */
    var MK = [], mm = new Date(2026, 9, 1); while (MK.length < 9) { MK.push(new Date(mm)); mm = new Date(mm.getFullYear(), mm.getMonth() + 1, 1); }
    var F = [{ name: 'Đăng ký form', n: R.length }, { name: 'HR PASS', n: R.filter(function (r) { return hrOf(r) === 'pass'; }).length },
      { name: 'Đã liên hệ', n: R.filter(function (r) { var l = lhOf(r); return l !== 'chua' && l !== 'loai'; }).length }, { name: 'Nhận CTV', n: R.filter(function (r) { return lhOf(r) === 'nhan'; }).length }];
    var drop = BX.drop(F);
    var kn = {}; R.forEach(function (r) { var k = r.kinhNghiem || 'Không rõ'; kn[k] = kn[k] || { n: 0, p: 0 }; kn[k].n++; if (lhOf(r) === 'nhan') kn[k].p++; });
    var knk = Object.keys(kn).sort(function (a, b) { return kn[b].n - kn[a].n; });
    var bestKn = knk.filter(function (k) { return kn[k].n >= 10; }).sort(function (a, b) { return kn[b].p / kn[b].n - kn[a].p / kn[a].n; })[0];
    var lost = {}; R.forEach(function (r) { var l = lhOf(r); if (l === 'tuchoi' || l === 'khongph' || l === 'loai') lost[l] = (lost[l] || 0) + 1; });
    var wait = R0.filter(function (r) { return hrOf(r) === 'pass' && lhOf(r) === 'da' && !String(r.ngayLienHe || '').trim(); }).length;
    var pc = function (a, b) { return b ? Math.min(100, a / b * 100) : 0; }, cls = function (a, e) { return a >= e ? 'up' : a >= e * .8 ? 'w' : 'dn'; };
    var kpiBox = function (o) { return '<div class="kpi"><div class="r"><span><i class="ti ' + o.icon + ' ic"></i> ' + o.label + '</span></div><div class="r"><b>' + BX.n(o.v) + '</b><small>/ ' + BX.n(o.k) + ' người</small><span class="pill ' + (o.k ? cls(o.v, o.e) : '') + '">' + (o.k ? BX.n(pc(o.v, o.k), 0) + '%' : 'Chưa đặt KPI') + '</span></div>' +
      '<div class="bar mkb"><i style="width:0" data-w="' + pc(o.v, o.k) + '"></i>' + (o.k ? '<span class="mk" style="left:' + pc(o.e, o.k) + '%"></span>' : '') + '</div><div class="mt"><span>Ngày làm việc ' + o.dn + '/' + o.dt + '</span><span>Đúng tiến độ: ' + BX.n(o.e) + '</span></div><p>' + o.note + '</p></div>'; };
    var gap = mN - mExp, need = Math.max(0, M.K - mN);
    var mNote = !M.K ? 'Tháng này chưa đặt KPI.' : mN >= M.K ? 'Đã <b>đạt KPI tháng</b>.' : (gap >= 0 ? 'Vượt tiến độ <b>' + gap + '</b> người. ' : 'Chậm <b>' + (-gap) + '</b> người. ') + (mLeft > 0 ? 'Còn ' + mLeft + ' ngày làm việc, cần <b>' + BX.n(need / mLeft, 1) + ' người/ngày</b>.' : 'Tháng đã hết, thiếu <b>' + need + '</b> người.');
    var wg = CW.n - wExp, wNote = !CW.k ? 'Tuần này chưa đặt KPI.' : CW.n >= CW.k ? 'Đã <b>đạt KPI tuần</b>.' : wg >= 0 ? 'Vượt tiến độ <b>' + wg + '</b> người — giữ nhịp là đạt tuần.' : 'Chậm <b>' + (-wg) + '</b> người so với tiến độ tuần.';
    var past = M.W.filter(function (w) { return w.past || w.cur; }), pR = past.reduce(function (a, w) { return a + w.r; }, 0), pNeed = past.reduce(function (a, w) { return a + w.need; }, 0);
    var tblAi = !M.K ? '' : pR >= pNeed ? 'Đầu phễu đủ: các tuần đã qua có <b>' + pR + '</b> đăng ký, mức cần ' + pNeed + '. Giữ nhịp đăng tin.' : 'Điểm nghẽn ở <b>đầu phễu</b>: các tuần đã qua có ' + pR + ' đăng ký, thiếu ' + (pNeed - pR) + ' so với mức cần (' + pNeed + '). Tỷ lệ nhận ' + BX.pct(nhan0.length, R0.length) + ', cần thêm khoảng <b>' + BX.n((pNeed - pR) / Math.max(1, past.length), 0) + ' đăng ký/tuần</b>.';
    var mVals = MK.map(function (x) { return cntIn(nhan0, 'batDau', x, new Date(x.getFullYear(), x.getMonth() + 1, 0)); });
    var hiM = MK.filter(function (x) { return KPI_M[ym(x)] === 100 && x > today; }).map(function (x) { return 'T' + String(x.getMonth() + 1).padStart(2, '0'); });
    /* Số liệu theo kỳ đang chọn: Meeting đã set (Ngày PV file Đăng ký) · CTV đã nhận (theo Ngày bắt đầu) — so với kỳ liền trước cùng độ dài */
    var kyLbl = dm(A) + '–' + dm(B), pA, pB, kyM = A.getDate() === 1 && addD(B, 1).getDate() === 1 ? (B.getFullYear() - A.getFullYear()) * 12 + B.getMonth() - A.getMonth() + 1 : 0;
    if (kyM) { pA = new Date(A.getFullYear(), A.getMonth() - kyM, 1); pB = addD(A, -1); } /* kỳ trọn tháng → so với các tháng liền trước */
    else { var kyLen = Math.round((B - A) / 864e5) + 1; pB = addD(A, -1); pA = addD(A, -kyLen); } /* tuần / tự chọn → cùng số ngày liền trước */
    var nhanPrev = cntIn(nhan0, 'batDau', pA, pB);
    var cmpPill = function (v, pv) { var d = v - pv; return '<span class="pill ' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '">' + (d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + (-d) : 'Bằng') + ' so với kỳ trước (' + BX.n(pv) + ')</span>'; };
    var kyBox = function (o) { return '<div class="kpi"><div class="r"><span><i class="ti ' + o.icon + ' ic"></i> ' + o.label + ' · ' + kyLbl + '</span></div><div class="r"><b>' + BX.n(o.v) + '</b><small>' + o.unit + '</small>' + o.pill + '</div>' +
      '<div class="bar"><i style="width:0" data-w="' + Math.min(100, o.w || 0) + '"></i></div><div class="mt"><span>' + o.l + '</span><span>' + o.rt + '</span></div><p>' + o.note + '</p></div>'; };
    function nhanBox(meet) {
      var chot = meet ? Math.min(100, nhan.length / meet * 100) : 0;
      return kyBox({ icon: 'ti-user-check', label: 'CTV đã nhận', v: nhan.length, unit: 'người', w: chot,
        pill: meet ? '<span class="pill ' + (chot >= 50 ? 'up' : chot >= 30 ? 'w' : 'dn') + '">Tỷ lệ chốt ' + BX.n(nhan.length / meet * 100, 0) + '% (nhận / meeting)</span>' : cmpPill(nhan.length, nhanPrev),
        l: 'Kỳ trước ' + BX.n(nhanPrev), rt: 'Tổng từ trước tới nay ' + BX.n(nhan0.length), note: 'Đếm theo Ngày bắt đầu (OBD) rơi vào kỳ đang chọn.' });
    }
    /* Meeting đã set: đếm theo cột Ngày PV (ngayLienHe) trong file Đăng ký — có sẵn, không gọi Calendar */
    var cntPV = function (a, b) { return R0.filter(function (r) { var d = BX.dmy(r.ngayLienHe); return d && d >= a && d <= b; }).length; };
    var meet = cntPV(A, B), meetPrev = cntPV(pA, pB), meetDone = today > B ? meet : today < A ? 0 : cntPV(A, addD(today, -1));
    function meetBox() {
      return kyBox({ icon: 'ti-calendar-event', label: 'Meeting đã set', v: meet, unit: 'buổi', w: meet ? meetDone / meet * 100 : 0, pill: cmpPill(meet, meetPrev),
        l: 'Đã diễn ra ' + BX.n(meetDone), rt: 'Hôm nay & sắp tới ' + BX.n(meet - meetDone), note: 'Đếm theo cột Ngày PV trong file Đăng ký, mỗi lịch = 1 meeting.' });
    }
    body.innerHTML = '<div class="kp">' +
      kpiBox({ icon: 'ti-target', label: 'KPI tháng ' + mLbl, v: mN, k: M.K, e: mExp, dn: mDone, dt: M.tot, note: mNote }) +
      kpiBox({ icon: 'ti-calendar-week', label: 'KPI tuần ' + dm(CW.a) + '–' + dm(CW.b), v: CW.n, k: CW.k, e: wExp, dn: wDone, dt: CW.wd, note: wNote }) +
      BX.kcard({ icon: 'ti-user-plus', label: isNow ? 'Đăng ký tuần này' : 'Đăng ký tuần ' + dm(CW.a) + '–' + dm(CW.b), value: regCur + ' <span class="sub2">/ cần ' + CW.need + '</span>', pill: 'Tỷ lệ nhận ' + BX.pct(nhan0.length, R0.length) + ' · TB 4 tuần ' + BX.n(avgReg, 1), hl: 1 }) +
      BX.kcard({ icon: 'ti-user-check', label: 'Đã nhận trong kỳ', value: BX.n(nhan.length), pill: dm(A) + '–' + dm(B) + ' · tổng ' + BX.n(nhan0.length), pc: 'up' }) +
      BX.kcard({ icon: 'ti-clock', label: 'Chờ gửi thư mời', value: wait, pill: wait ? 'HR PASS + đã liên hệ, chưa có lịch' : 'Không ai chờ', pc: wait ? 'w' : 'up' }) + '</div>' +
      '<div class="kp" id="c-ky" style="grid-template-columns:1fr 1fr">' + meetBox() + nhanBox(meet) + '</div>' +
      '<div class="g11"><div class="cd"><h3>Tiến độ KPI tháng ' + mLbl + ' theo tuần<small>KPI tuần = KPI tháng × ngày làm việc của tuần</small></h3><div class="tw"><table class="t"><thead><tr><th>Tuần</th><th class="n">Ngày làm</th><th class="n">KPI tuần</th><th class="n">Đã nhận</th><th>Tiến độ</th><th class="n">Đăng ký cần</th><th class="n">Đăng ký thật</th></tr></thead><tbody>' +
      M.W.map(function (w) { var fut = w.a > today; return '<tr' + (w.cur ? ' class="cur"' : '') + '><td>' + dm(w.a) + '–' + dm(w.b) + (w.cur ? ' <span class="pill">' + (isNow ? 'Tuần này' : 'Tuần cuối kỳ') + '</span>' : '') + '</td><td class="n">' + w.wd + '</td><td class="n">' + w.k + '</td><td class="n"><b>' + (fut && !w.n ? '—' : w.n) + '</b></td><td>' + (fut ? '<span class="pill">Chưa tới</span>' : !w.k ? '<span class="pill">—</span>' : '<span class="pill ' + cls(w.n, w.cur ? Math.round(w.k * wDone / Math.max(1, w.wd)) : w.k) + '">' + BX.n(pc(w.n, w.k), 0) + '%</span>') + '</td><td class="n">' + w.need + '</td><td class="n">' + (fut ? '—' : w.r) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td>Cả tháng</td><td class="n">' + M.tot + '</td><td class="n">' + M.K + '</td><td class="n">' + mN + '</td><td><span class="pill ' + cls(mN, mExp) + '">' + BX.n(pc(mN, M.K), 0) + '%</span></td><td class="n">' + M.W.reduce(function (a, w) { return a + w.need; }, 0) + '</td><td class="n">' + M.W.reduce(function (a, w) { return a + (w.a > today ? 0 : w.r); }, 0) + '</td></tr></tbody></table></div>' + (tblAi ? BX.ai(tblAi) : '') + '</div>' +
      BX.card('KPI theo tháng', 'c0', 'KPI 60–100 CTV tuỳ mùa: T02 thấp nhất (<b>60</b>, có Tết 06/02)' + (hiM.length ? ', cao điểm <b>' + hiM.join(', ') + '</b>: <b>100</b>' : '') + '. Tháng ' + mLbl + ': <b>' + mN + '/' + M.K + '</b>.', { note: 'cột xám: KPI · cột đậm: đã nhận' }) + '</div>' +
      '<div class="g2">' + BX.card('Đăng ký và nhận CTV theo tuần', 'c1', (isNow ? 'Nhận tuần này' : 'Nhận tuần cuối kỳ') + ' <b>' + CW.n + '/' + CW.k + '</b>. Để đạt KPI tuần cần khoảng <b>' + CW.need + '</b> lượt đăng ký với tỷ lệ nhận hiện tại (' + BX.pct(nhan0.length, R0.length) + '), đang có trung bình ' + BX.n(avgReg, 1) + '.', { note: 'đường đỏ: KPI tuần (theo KPI tháng)' }) +
      BX.card('Phễu CTV', 'c2', drop ? 'Rơi mạnh nhất ở <b>' + drop.from + ' → ' + drop.to + '</b>: giữ ' + BX.n(drop.keep * 100, 0) + '%. ' + (wait ? '<b>' + wait + '</b> người đang nghẽn ở bước gửi thư mời.' : '') : 'Chưa có dữ liệu trong kỳ.') + '</div>' +
      '<div class="g11">' + BX.card('Kinh nghiệm của người đăng ký', 'c3', bestKn ? 'Nhóm <b>' + BX.esc(bestKn) + '</b> có tỷ lệ được nhận cao nhất (' + BX.pct(kn[bestKn].p, kn[bestKn].n, 0) + ') — ưu tiên đăng tin nhắm nhóm này.' : '', { note: 'cột cam: được nhận' }) +
      BX.card('Lý do rơi', 'c4', 'Loại <b>' + (lost.loai || 0) + '</b> · Từ chối <b>' + (lost.tuchoi || 0) + '</b> · Không phản hồi <b>' + (lost.khongph || 0) + '</b>. ' + (koc ? '' : 'Cột KOC đầu tiên trong Theo dõi Group chưa có dữ liệu nên chưa đo được mốc 7 ngày.')) + '</div>';
    BX.animate(body);
    BX.chart('c0', { grid: { left: 30, right: 10, top: 28, bottom: 22 }, legend: { top: 0, right: 0, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: Object.assign({ type: 'category', data: MK.map(function (x) { return 'T' + String(x.getMonth() + 1).padStart(2, '0'); }) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
      series: [{ name: 'KPI', type: 'bar', barWidth: '42%', data: MK.map(function (x) { var v = KPI_M[ym(x)]; return v == null ? null : v; }), itemStyle: { color: C.sand, borderRadius: [5, 5, 0, 0] }, label: { show: true, position: 'top', color: C.mu, fontSize: 10 } },
        { name: 'Đã nhận', type: 'bar', barWidth: '42%', barGap: '-100%', data: MK.map(function (x, i) { var y = ym(x); if (x > today) return null; return y === ym(today) ? { value: mVals[i], itemStyle: { color: C.or } } : mVals[i]; }), itemStyle: { color: C.ink, borderRadius: [5, 5, 0, 0] } }] });
    BX.chart('c1', { grid: { left: 30, right: 10, top: 28, bottom: 22 }, legend: { top: 0, right: 0, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: Object.assign({ type: 'category', data: weeks.map(function (w) { return w.slice(8) + '/' + w.slice(5, 7); }) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
      series: [{ name: 'Đăng ký', type: 'bar', barWidth: '30%', data: weeks.map(function (w) { return reg[w]; }), itemStyle: { color: C.sand, borderRadius: [5, 5, 0, 0] } },
        { name: 'Nhận CTV', type: 'bar', barWidth: '30%', data: weeks.map(function (w) { return wk[w]; }), itemStyle: { color: C.or, borderRadius: [5, 5, 0, 0] } },
        { name: 'KPI tuần', type: 'line', step: 'middle', symbol: 'none', data: weeks.map(function (w) { return wkK[w]; }), itemStyle: { color: C.bad }, lineStyle: { color: C.bad, type: 'dashed', width: 1.5 } }] });
    BX.funnel('c2', F, drop);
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
