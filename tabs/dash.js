/* Bảng điều khiển: KPI (CTV 50/tuần · Page 100k view cộng dồn) + phễu CTV + nhận CTV theo tuần + Page + tuyển dụng nội bộ. In/PDF bằng nút Xuất báo cáo. */
(function () {
  'use strict';
  var POLL; /* KPI nhận CTV: dùng chung BX.CTV (KPI tháng → tuần) như tab CTV */
  BX.tabs.dash = function (el, BX) {
    var C = BX.C, now = new Date();
    el.innerHTML = '<div class="hd"><h1>Chào anh, <span>' + BX.esc((BX.user || '').split('@')[0].split('.')[0].replace(/^\w/, function (c) { return c.toUpperCase(); })) + '.</span></h1><div class="sp"></div>' +
      '<small id="d-up"></small><button class="btn or noprint" onclick="window.print()"><i class="ti ti-file-export"></i>Xuất báo cáo PDF</button></div><div id="d-body"><div class="load">Đang tải số liệu…</div></div>';
    /* luôn lấy bản mới từ file (hiện bản lưu ngay cho nhanh) + tự kiểm tra mỗi 60 giây, file đổi thì vẽ lại */
    var at = location.hash, dBody = el.querySelector('#d-body'), base = null, sigOf = function (c, t) { return JSON.stringify([c.rows, c.group, t.tuyendung]); };
    var tdF = function (o) { return BX.api('', { fresh: 1 }, o).then(function (d) { BX.data.td = d; return d; }); };
    clearInterval(POLL);
    POLL = setInterval(function () {
      if (location.hash !== at || !document.body.contains(dBody)) { clearInterval(POLL); return; }
      if (document.hidden || base === null) return;
      Promise.all([BX.api('ctv', { fresh: 1 }, { fast: false }), tdF({ fast: false })]).then(function (r) { if (document.body.contains(dBody) && sigOf(r[0], r[1]) !== base) BX.rerender(); }).catch(function () { /* lỗi mạng: thử lại lượt sau */ });
    }, 60000);
    /* số Page trực tiếp từ Meta tải chậm hơn: vẽ trước bằng số bot lưu, có số Meta thì vẽ lại */
    var live = null, got = null;
    BX.watch([['pagelive'], ['aiops']]);
    BX.api('pagelive', null, { fast: 1 }).then(function (d) { live = d; if (got && document.body.contains(dBody)) { BX.clearCharts(); draw(got[0], got[1], got[2]); } })
      .catch(function (e) { BX.toast('Chưa lấy được số Page trực tiếp (' + e.message + ') — đang hiện số bot lưu.'); });
    Promise.all([BX.api('ctv', { fresh: 1 }, { fast: 1 }), BX.api('aiops', null, { fast: 1 }), tdF()]).then(function (r) { base = sigOf(r[0], r[2]); got = r; draw(r[0], r[1], r[2]); })
      .catch(function (e) { el.querySelector('#d-body').innerHTML = '<div class="cd empty">Không tải được số liệu: ' + BX.esc(e.message) + '</div>'; });

    function draw(ctv, ops, td) {
      /* --- CTV: nhận theo tuần (ngày bắt đầu, tab Theo dõi Group) --- */
      var ws = BX.weekStart(now), weeks = [], wk = {};
      for (var i = 7; i >= 0; i--) { var d = new Date(ws); d.setDate(d.getDate() - i * 7); var k = BX.key(d); weeks.push(k); wk[k] = 0; }
      var nhan = ctv.group.filter(function (g) { return g.trangThai === 'Nhận CTV'; });
      nhan.forEach(function (g) { var d = BX.dmy(g.batDau); if (!d) return; var k = BX.key(BX.weekStart(d)); if (k in wk) wk[k]++; });
      /* KPI tuần hiện tại: giống thẻ KPI tuần ở tab CTV (KPI tháng chia theo số ngày của tuần) */
      var K = BX.CTV, t0 = new Date(now); t0.setHours(0, 0, 0, 0);
      var MW = K.monthWeeks(new Date(now.getFullYear(), now.getMonth(), 1)), CW = MW.W.filter(function (w) { return t0 >= w.a && t0 <= w.b; })[0] || MW.W[MW.W.length - 1];
      var thisWeek = nhan.filter(function (g) { var d = BX.dmy(g.batDau); return d && d >= CW.a && d <= CW.b; }).length, kpiW = CW.k, wEl = K.days(CW.a, t0 < CW.b ? t0 : CW.b) / CW.wd;
      var wkT = {}; weeks.forEach(function (w) { wkT[w] = K.weekK(w); });
      var cwLbl = String(CW.a.getDate()).padStart(2, '0') + '/' + String(CW.a.getMonth() + 1).padStart(2, '0') + '–' + String(CW.b.getDate()).padStart(2, '0') + '/' + String(CW.b.getMonth() + 1).padStart(2, '0');
      /* --- phễu CTV --- */
      var R = ctv.rows, koc = {}; ctv.group.forEach(function (g) { if (g.kocDau) koc[g.maCtv] = 1; });
      var F = [{ name: 'Đăng ký form', n: R.length }, { name: 'HR duyệt PASS', n: R.filter(function (r) { return r.hrReview === 'PASS'; }).length },
        { name: 'Đã liên hệ', n: R.filter(function (r) { return r.lienHe && r.lienHe !== 'Loại'; }).length },
        { name: 'Nhận CTV', n: nhan.length }, { name: 'Có KOC đầu tiên', n: Object.keys(koc).length }];
      var noKoc = !F[4].n, drop = BX.drop(noKoc ? F.slice(0, 4) : F);
      /* --- Page: lượt xem theo ngày (30 ngày) + tổng từ khi mở Page --- */
      var PV = BX.pageViews(ops, live), pv = PV.V, from = PV.start.slice(8) + '/' + PV.start.slice(5, 7) + '/' + PV.start.slice(0, 4);
      var days = [], vals = []; for (var j = 29; j >= 0; j--) { var dd = new Date(PV.today + 'T12:00:00'); dd.setDate(dd.getDate() - j - 1); var key = BX.key(dd); days.push(key.slice(8) + '/' + key.slice(5, 7)); vals.push(pv[key] || 0); }
      var peak = vals.indexOf(Math.max.apply(null, vals));
      /* --- tuyển dụng nội bộ (lịch sử + vị trí đang tuyển) --- */
      var VT = BX.viTriMo(td), T = td.tuyendung || [], P = { hr: 'SCAN CV PASS', lm: 'PHÙ HỢP', r1: 'PASS', r2: 'PASS', fin: 'TRÚNG TUYỂN' };
      var TF = [{ name: 'CV nộp', n: T.length }, { name: 'HR duyệt', n: T.filter(function (c) { return c.hrReview === P.hr; }).length }, { name: 'LM duyệt', n: T.filter(function (c) { return c.lmReview === P.lm; }).length },
        { name: 'Vòng 1', n: T.filter(function (c) { return c.r1 === P.r1; }).length }, { name: 'Vòng 2', n: T.filter(function (c) { return c.r2 === P.r2; }).length }, { name: 'Trúng tuyển', n: T.filter(function (c) { return c.final === P.fin; }).length }];
      var tdrop = BX.drop(TF);

      el.querySelector('#d-up').textContent = 'Cập nhật ' + (ctv.updated || '');
      el.querySelector('#d-body').innerHTML =
        '<div class="kp">' + BX.kpi({ label: '<i class="ti ti-users"></i> Nhận CTV tuần ' + cwLbl, value: thisWeek, target: kpiW, unit: 'người', period: 'tuần', elapsed: wEl }) +
        BX.kpi({ label: '<i class="ti ti-eye"></i> Tổng lượt xem Page', value: PV.total, target: BX.PAGE_KPI, unit: 'lượt', note: PV.note }) +
        BX.kcard({ icon: 'ti-user-plus', label: 'CTV đăng ký', value: BX.n(R.length), pill: BX.pct(F[3].n, R.length) + ' được nhận', pc: 'up' }) +
        BX.kcard({ icon: 'ti-building', label: 'Vị trí nội bộ đang tuyển', value: VT.mo.length + ' <span class="sub2">/ ' + VT.tong + '</span>', pill: VT.ten || 'Tất cả đang đóng', pc: VT.mo.length ? 'up' : 'w' }) + '</div>' +
        '<div class="g2">' + BX.card('Nhận CTV theo tuần', 'd1', 'Tuần này <b>' + thisWeek + '/' + kpiW + '</b> (KPI tháng ' + MW.K + ' chia theo số ngày). ' + weekNote(weeks, wk, wkT), { note: 'đường đỏ: KPI tuần (theo KPI tháng)' }) +
        BX.card('Phễu CTV Booking KOC', 'd2', (drop ? 'Rơi mạnh nhất ở <b>' + drop.from + ' → ' + drop.to + '</b>: chỉ giữ ' + BX.n(drop.keep * 100, 0) + '% (mất ' + BX.n(drop.lost) + ' người).' : '') + (noKoc ? ' Cột <b>KOC đầu tiên</b> trong Theo dõi Group chưa có dữ liệu nên chưa đo được bước cuối.' : ''), { note: BX.n(F[0].n) + ' → ' + BX.n(F[4].n) }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt xem Page 30 ngày', 'd3', 'Đỉnh <b>' + days[peak] + '</b> (' + BX.n(vals[peak]) + ' lượt). Tổng từ ' + from + ' đạt <b>' + BX.pct(PV.total, BX.PAGE_KPI) + '</b> mốc ' + BX.n(BX.PAGE_KPI) + '.') +
        BX.card('Tuyển dụng nội bộ', 'd4', tdrop ? 'Lịch sử ' + BX.n(TF[0].n) + ' CV: rơi mạnh nhất ở <b>' + tdrop.from + ' → ' + tdrop.to + '</b>, giữ ' + BX.n(tdrop.keep * 100, 0) + '%.' : '', { note: VT.mo.length ? VT.mo.length + ' vị trí đang tuyển' : 'tất cả vị trí đang đóng' }) + '</div>';
      BX.animate(el);
      BX.chart('d1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: weeks.map(function (w) { return w.slice(8) + '/' + w.slice(5, 7); }) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ type: 'bar', barWidth: '48%', data: weeks.map(function (w, i) { var v = wk[w]; return { value: v, itemStyle: { color: i === weeks.length - 1 ? C.or : wkT[w] != null && v >= wkT[w] ? C.ink : C.or3, borderRadius: [6, 6, 0, 0] } }; }) },
          { name: 'KPI tuần', type: 'line', step: 'middle', symbol: 'none', data: weeks.map(function (w) { return wkT[w]; }), lineStyle: { color: C.bad, type: 'dashed', width: 1.5 }, itemStyle: { color: C.bad } }] });
      BX.funnel('d2', F, drop); BX.funnel('d4', TF, tdrop);
      BX.chart('d3', { grid: { left: 44, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ type: 'line', data: vals, smooth: true, symbol: 'none', lineStyle: { color: C.or, width: 2.4 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(242,107,58,.3)' }, { offset: 1, color: 'rgba(242,107,58,0)' }] } } }] });
    }
    function weekNote(weeks, wk, wkT) {
      var past = weeks.slice(0, -1).filter(function (w) { return wkT[w] != null; }), hit = past.filter(function (w) { return wk[w] >= wkT[w]; }).length;
      var best = Math.max.apply(null, weeks.slice(0, -1).map(function (w) { return wk[w]; })); return hit + '/' + past.length + ' tuần trước (có KPI) đạt KPI, cao nhất ' + best + ' người.';
    }
  };
})();
