/* Tuyển dụng nội bộ › Tuyển dụng: phễu, CV theo tháng, theo vị trí (đang tuyển = có CV trong 30 ngày), danh sách ứng viên (tên viết tắt). */
(function () {
  'use strict';
  var P = { hr: 'SCAN CV PASS', lm: 'PHÙ HỢP', r1: 'PASS', r2: 'PASS', fin: 'TRÚNG TUYỂN' };
  var STEPS = [['hrReview', 'hr', 'HR duyệt'], ['lmReview', 'lm', 'LM duyệt'], ['r1', 'r1', 'Vòng 1'], ['r2', 'r2', 'Vòng 2'], ['final', 'fin', 'Trúng tuyển']];
  function stage(c) {
    for (var i = STEPS.length - 1; i >= 0; i--) { var v = String(c[STEPS[i][0]] || '').trim(); if (!v) continue; var ok = v === P[STEPS[i][1]], fin = i === STEPS.length - 1; return { i: i + 1, t: fin ? (ok ? 'Trúng tuyển' : 'Kết quả cuối · ' + v) : STEPS[i][2] + ' · ' + v, ok: ok }; }
    return { i: 0, t: 'Mới nộp', ok: true };
  }
  var F = { q: '', vt: '' }, POLL;
  BX.tabs['tuyen-dung'] = function (el, BX) {
    var C = BX.C;
    el.innerHTML = '<div class="hd"><h1>Tuyển dụng nội bộ</h1><span id="t-vtmo"></span><div class="sp"></div><small id="t-up"></small></div><div id="t-body"><div class="load">Đang tải…</div></div>';
    /* luôn lấy bản mới từ file (hiện bản lưu ngay cho nhanh) + tự kiểm tra mỗi 60 giây, file đổi thì vẽ lại (bỏ qua lượt đang gõ tìm kiếm) */
    var at = location.hash, tBody = el.querySelector('#t-body'), base = null, sigOf = function (d) { return JSON.stringify(d.tuyendung); };
    clearInterval(POLL);
    POLL = setInterval(function () {
      if (location.hash !== at || !document.body.contains(tBody)) { clearInterval(POLL); return; }
      var a = document.activeElement;
      if (document.hidden || base === null || (a && el.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) return;
      BX.api('', { fresh: 1 }, { fast: false }).then(function (d) { BX.data.td = d; if (document.body.contains(tBody) && sigOf(d) !== base) BX.rerender(); }).catch(function () { /* lỗi mạng: thử lại lượt sau */ });
    }, 60000);
    BX.api('', { fresh: 1 }).then(function (d) { BX.data.td = d; base = sigOf(d); draw(d); }).catch(function (e) { el.querySelector('#t-body').innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
    function draw(d) {
      var T = d.tuyendung || [];
      el.querySelector('#t-up').textContent = 'Cập nhật ' + (d.updated || '');
      var VT = BX.viTriMo(d), nMo = VT.mo.length, st = el.querySelector('#t-vtmo');
      st.className = 'pill ' + (nMo ? 'up' : 'w'); st.innerHTML = nMo ? 'Đang tuyển ' + nMo + ' vị trí: ' + VT.ten : 'Tất cả vị trí đang đóng'; st.title = 'Vị trí có CV nộp trong 30 ngày gần nhất';
      var fn = [{ name: 'CV nộp', n: T.length }].concat(STEPS.map(function (s) { return { name: s[2], n: T.filter(function (c) { return String(c[s[0]] || '').trim() === P[s[1]]; }).length }; }));
      var drop = BX.drop(fn), hire = fn[5].n;
      /* theo tháng (12 tháng gần nhất có dữ liệu) */
      var m = {}; T.forEach(function (c) { var dt = BX.dmy(c.ngayNop); if (!dt) return; var k = BX.key(dt).slice(0, 7); m[k] = m[k] || { cv: 0, hire: 0 }; m[k].cv++; if (c.final === P.fin) m[k].hire++; });
      var months = Object.keys(m).sort().slice(-12), peak = months.reduce(function (a, k) { return !a || m[k].cv > m[a].cv ? k : a; }, null);
      /* theo vị trí */
      var v = {}; T.forEach(function (c) { var k = c.viTri || '—'; v[k] = v[k] || { cv: 0, hire: 0 }; v[k].cv++; if (c.final === P.fin) v[k].hire++; });
      var vt = Object.keys(v).sort(function (a, b) { return v[b].cv - v[a].cv; });
      var rate = vt.filter(function (k) { return v[k].cv >= 10; }).map(function (k) { return { k: k, r: v[k].hire / v[k].cv * 100, cv: v[k].cv }; }).sort(function (a, b) { return b.r - a.r; });
      var best = rate[0], worst = rate[rate.length - 1];
      el.querySelector('#t-body').innerHTML =
        '<div class="kp">' + BX.kcard({ icon: 'ti-file-cv', label: 'CV đã nhận', value: BX.n(T.length), hl: 1 }) + BX.kcard({ icon: 'ti-user-check', label: 'Trúng tuyển', value: BX.n(hire), pill: BX.pct(hire, T.length) + ' tỷ lệ đậu', pc: 'up' }) +
        BX.kcard({ icon: 'ti-briefcase', label: 'Vị trí đã tuyển', value: vt.length, pill: nMo ? nMo + ' đang tuyển · ' + (vt.length - nMo) + ' đóng' : 'Đang đóng', pc: nMo ? 'up' : 'w' }) + BX.kcard({ icon: 'ti-hourglass', label: 'Còn treo ở các bước', value: BX.n(T.filter(function (c) { var s = stage(c); return s.ok && s.i < 5; }).length) }) + '</div>' +
        '<div class="g2">' + BX.card('CV theo tháng', 't1', peak ? 'Nhiều CV nhất tháng <b>' + peak.slice(5) + '/' + peak.slice(0, 4) + '</b> (' + m[peak].cv + ' CV).' + (nMo ? '' : ' 30 ngày qua không có CV mới nên tất cả vị trí tính là đang đóng.') : '', { note: 'cột: CV · đường: trúng tuyển' }) +
        BX.card('Phễu tuyển dụng', 't2', drop ? 'Điểm nghẽn: <b>' + drop.from + ' → ' + drop.to + '</b>, chỉ giữ ' + BX.n(drop.keep * 100, 0) + '% (rơi ' + BX.n(drop.lost) + ' ứng viên).' : '', { note: BX.n(T.length) + ' → ' + hire }) + '</div>' +
        '<div class="g11">' + BX.card('CV theo vị trí', 't3', vt.length ? '<b>' + BX.esc(vt[0]) + '</b> nhiều CV nhất (' + BX.pct(v[vt[0]].cv, T.length, 0) + ').' : '') +
        BX.card('Tỷ lệ đậu theo vị trí', 't4', best ? 'Đậu cao nhất <b>' + BX.esc(best.k) + '</b> (' + BX.n(best.r, 1) + '%), thấp nhất <b>' + BX.esc(worst.k) + '</b> (' + BX.n(worst.r, 1) + '%) — vị trí này cần lọc CV kỹ hơn.' : '', { note: 'vị trí ≥ 10 CV' }) + '</div>' +
        '<div class="cd"><h3>Ứng viên<small id="t-cnt"></small></h3><div class="fbar"><input class="in" id="t-q" placeholder="Tìm tên viết tắt / mã" value="' + BX.esc(F.q) + '">' +
        '<select class="in" id="t-vt"><option value="">Tất cả vị trí</option>' + vt.map(function (k) { return '<option' + (F.vt === k ? ' selected' : '') + '>' + BX.esc(k) + '</option>'; }).join('') + '</select></div><div class="tw" id="t-list"></div></div>';
      BX.chart('t1', { grid: { left: 30, right: 28, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: months.map(function (k) { return 'T' + (+k.slice(5)) + '/' + k.slice(2, 4); }) }, BX.ax),
        yAxis: [Object.assign({ type: 'value' }, BX.ay), Object.assign({ type: 'value', splitLine: { show: false } }, { axisLabel: { color: C.mu, fontSize: 10 } })],
        series: [{ name: 'CV', type: 'bar', barWidth: '46%', data: months.map(function (k) { return m[k].cv; }), itemStyle: { color: C.or, borderRadius: [6, 6, 0, 0] } },
          { name: 'Trúng tuyển', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 7, data: months.map(function (k) { return m[k].hire; }), lineStyle: { color: C.ink, width: 2.4 }, itemStyle: { color: C.ink } }] });
      BX.funnel('t2', fn, drop);
      var top = vt.slice(0, 6), rest = vt.slice(6).reduce(function (a, k) { return a + v[k].cv; }, 0);
      BX.chart('t3', { tooltip: { trigger: 'item' }, legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'middle', textStyle: { color: C.mu, fontSize: 11 } },
        series: [{ type: 'pie', radius: ['50%', '78%'], center: ['32%', '50%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { show: false },
          data: top.map(function (k, i) { return { name: k, value: v[k].cv, itemStyle: { color: [C.or, C.ink, C.or2, C.gr, C.sand, C.or3][i] } }; }).concat(rest ? [{ name: 'Khác', value: rest, itemStyle: { color: '#EFE6DC' } }] : []) }] });
      BX.chart('t4', { grid: { left: 150, right: 44, top: 6, bottom: 6 }, tooltip: { trigger: 'item', formatter: function (p) { return p.name + ': ' + BX.n(p.value, 1) + '%'; } }, xAxis: { type: 'value', show: false }, yAxis: { type: 'category', inverse: true, data: rate.map(function (r) { return r.k; }), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink, width: 140, overflow: 'truncate' } },
        series: [{ type: 'bar', barWidth: 12, showBackground: true, backgroundStyle: { color: '#F5F2ED', borderRadius: 6 }, label: { show: true, position: 'right', formatter: function (p) { return BX.n(p.value, 1) + '%'; } },
          data: rate.map(function (r, i) { return { value: +r.r.toFixed(1), itemStyle: { color: i === 0 ? C.or : i === rate.length - 1 ? C.bad : C.or2, borderRadius: 6 } }; }) }] });
      var list = function () {
        var q = F.q.trim().toLowerCase(), rows = T.filter(function (c) { return (!F.vt || c.viTri === F.vt) && (!q || (String(c.maUV || c.ma || '') + ' ' + String(c.hoTenMask || '')).toLowerCase().indexOf(q) > -1); })
          .sort(function (a, b) { return (BX.dmy(b.ngayNop) || 0) - (BX.dmy(a.ngayNop) || 0); });
        el.querySelector('#t-cnt').textContent = BX.n(rows.length) + ' / ' + BX.n(T.length);
        el.querySelector('#t-list').innerHTML = '<table class="t"><thead><tr><th>Ngày nộp</th><th>Ứng viên</th><th>Vị trí</th><th>Bước hiện tại</th></tr></thead><tbody>' +
          rows.slice(0, 300).map(function (c) { var s = stage(c); return '<tr><td>' + BX.esc(c.ngayNop) + '</td><td>' + BX.esc(c.hoTenMask || '—') + '</td><td>' + BX.esc(c.viTri) + '</td><td><span class="pill ' + (s.i === 5 && s.ok ? 'up' : s.ok ? '' : 'dn') + '">' + BX.esc(s.t) + '</span></td></tr>'; }).join('') +
          '</tbody></table>' + (rows.length > 300 ? '<div class="empty">Hiện 300 dòng mới nhất — dùng ô tìm để lọc.</div>' : '');
      };
      el.querySelector('#t-q').addEventListener('input', function (e) { F.q = e.target.value; clearTimeout(F.t); F.t = setTimeout(list, 200); });
      el.querySelector('#t-vt').addEventListener('change', function (e) { F.vt = e.target.value; list(); });
      list();
    }
  };
})();
