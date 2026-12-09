/* Bot tuyển dụng: Tổng quan · Đội AI · Bot đăng bài · Số liệu Page (KPI 100k view/tháng) · Sức khoẻ hệ thống.
   Nguồn: action=aiops (Sheet AI Ops), action=bot (bot đăng group), action=health (giám sát tác vụ). */
(function () {
  'use strict';
  var KPI_VIEW = 100000, BAD = /lỗi|loi|fail|thất bại|error|dừng/i;
  var TT = { 'dang-chay': ['Tự động', ''], 'sap-co': ['Sắp có', 'w'], 'chua-cau-hinh': ['Chưa cấu hình', 'off'], 'tam-dung': ['Tạm dừng', 'off'] };
  function pv(ops, chiSo) { var o = {}; (ops.metrics || []).forEach(function (m) { if (m.nguon === 'Page' && m.chiSo === chiSo) o[m.ngay] = Number(m.giaTri) || 0; }); return o; }
  function lastDays(n, today) { var a = []; for (var i = today ? n - 1 : n; i >= (today ? 0 : 1); i--) { var d = new Date(); d.setDate(d.getDate() - i); a.push(BX.key(d)); } return a; }
  function dm(k) { return k.slice(8) + '/' + k.slice(5, 7); }
  var PAGE_SUB = '<div class="tg"><button data-go="bot-dang">Bài đăng</button><button data-go="so-lieu-page">Số liệu Page</button></div>';
  function head(el, t, BX, sub) { el.innerHTML = '<div class="hd"><h1>' + t + '</h1>' + (sub ? PAGE_SUB : '') + '<div class="sp"></div><small id="b-up"></small></div><div id="b-body"><div class="load">Đang tải…</div></div>'; var h = location.hash.replace(/^#\/?/, ''); el.querySelectorAll('.tg [data-go]').forEach(function (b) { b.classList.toggle('on', b.dataset.go === h); }); return el.querySelector('#b-body'); }
  function fail(body, e) { body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; }
  function botCard(o) { return '<div class="bot"><div class="ic"><i class="ti ' + o.icon + '"></i></div><div><h3>' + o.t + ' <span class="st ' + (o.cls || '') + '">' + o.st + '</span></h3><p>' + o.p + '</p><div class="fl">' + o.fl.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</div></div><div class="nx"><small>' + o.nl + '</small><b>' + o.nv + '</b><small>' + (o.ns || '') + '</small></div></div>'; }

  /* ---------- Tổng quan ---------- */
  BX.tabs['bot-tong'] = function (el, BX) {
    var body = head(el, 'Bot tuyển dụng · Tổng quan', BX), C = BX.C;
    Promise.all([BX.api('aiops'), BX.api('health')]).then(function (r) {
      var ops = r[0], h = r[1], reg = ops.registry || [], log = ops.log || [], run = reg.filter(function (a) { return a.trangThai === 'dang-chay'; });
      var days = lastDays(14, 1), cnt = {}, err = {}; days.forEach(function (d) { cnt[d] = 0; err[d] = 0; });
      log.forEach(function (l) { var d = BX.dmy(l.luc); if (!d) return; var k = BX.key(d); if (k in cnt) { cnt[k]++; if (BAD.test(l.ketQua)) err[k]++; } });
      var byBot = {}; log.forEach(function (l) { byBot[l.id] = (byBot[l.id] || 0) + 1; }); var names = { lich_github: 'Lịch hẹn giờ (Apps Script)' }; reg.forEach(function (a) { names[a.id] = a.ten; });
      var bk = Object.keys(byBot).sort(function (a, b) { return byBot[b] - byBot[a]; }), bad = (h.jobs || []).filter(function (j) { return j.status !== 'run'; });
      var errN = Object.keys(err).reduce(function (a, k) { return a + err[k]; }, 0), runN = Object.keys(cnt).reduce(function (a, k) { return a + cnt[k]; }, 0);
      el.querySelector('#b-up').textContent = 'Cập nhật ' + (ops.at || '');
      body.innerHTML = '<div class="kp">' + BX.kcard({ icon: 'ti-robot', label: 'Bot đang chạy tự động', value: run.length + '/' + reg.length, hl: 1 }) +
        BX.kcard({ icon: 'ti-player-play', label: 'Lượt chạy 14 ngày', value: runN, pill: errN ? errN + ' lượt lỗi' : 'Không lỗi', pc: errN ? 'dn' : 'up' }) +
        BX.kcard({ icon: 'ti-heartbeat', label: 'Sức khoẻ hệ thống', value: bad.length ? bad.length + ' cảnh báo' : 'Ổn định', pc: bad.length ? 'dn' : 'up', pill: (h.jobs || []).length + ' tác vụ được giám sát' }) +
        BX.kcard({ icon: 'ti-gauge', label: 'Hạn mức dùng hôm nay', value: (ops.quota || []).reduce(function (a, q) { return a + (+q.dung || 0); }, 0) + ' lượt' }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt chạy bot theo ngày', 'o1', errN ? 'Có <b>' + errN + '</b> lượt lỗi trong 14 ngày — xem Nhật ký ở tab Đội AI.' : 'Không có lượt lỗi trong 14 ngày.', { note: 'đỏ: lỗi' }) +
        BX.card('Bot chạy nhiều nhất', 'o2', bk.length ? '<b>' + BX.esc(names[bk[0]] || bk[0]) + '</b> chạy nhiều nhất (' + byBot[bk[0]] + ' lượt gần đây).' : 'Chưa có nhật ký.') + '</div>';
      BX.chart('o1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: [{ name: 'Thành công', type: 'bar', stack: 'a', barWidth: '50%', data: days.map(function (d) { return cnt[d] - err[d]; }), itemStyle: { color: C.or } }, { name: 'Lỗi', type: 'bar', stack: 'a', data: days.map(function (d) { return err[d]; }), itemStyle: { color: C.bad, borderRadius: [5, 5, 0, 0] } }] });
      BX.chart('o2', { tooltip: { trigger: 'item' }, legend: { type: 'scroll', bottom: 0, textStyle: { color: C.mu, fontSize: 11 } }, series: [{ type: 'pie', radius: ['42%', '66%'], center: ['50%', '45%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { show: false }, data: bk.slice(0, 6).map(function (k, i) { return { name: names[k] || k, value: byBot[k], itemStyle: { color: [C.or, C.ink, C.or2, C.gr, C.sand, C.or3][i] } }; }) }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Đội AI: bảng phân công + hạn mức + nhật ký ---------- */
  BX.tabs['doi-ai'] = function (el, BX) {
    var body = head(el, 'Đội AI', BX);
    BX.api('aiops').then(function (ops) {
      var reg = ops.registry || [], q = {}; (ops.quota || []).forEach(function (x) { q[x.id] = Math.max(q[x.id] || 0, +x.dung || 0); });
      /* trạng thái thật: lần chạy gần nhất trong nhật ký bị lỗi thì báo lỗi, không ghi "Tự động" */
      var lastRun = {}; (ops.log || []).forEach(function (l) { var m = String(l.luc || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(\d{1,2}:\d{2})?/); if (!m) return; var k = m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0') + (m[4] || '00:00').padStart(5, '0'); if (!lastRun[l.id] || k > lastRun[l.id].k) lastRun[l.id] = { k: k, l: l }; });
      el.querySelector('#b-up').textContent = 'Sửa phân công ở agents.yaml · ' + (ops.at || '');
      var ph = {}; reg.forEach(function (a) { (ph[a.phong] = ph[a.phong] || []).push(a); });
      body.innerHTML = Object.keys(ph).map(function (p) {
        return '<div class="cd"><h3>Phòng ' + BX.esc(p) + '<small>' + ph[p].length + ' bot</small></h3><div class="tw"><table class="t"><thead><tr><th>Bot</th><th>Trạng thái</th><th>Chạy ở</th><th>Model</th><th>Lịch</th><th>Đầu vào → Đầu ra</th><th>Hạn mức hôm nay</th></tr></thead><tbody>' +
          ph[p].map(function (a) { var t = TT[a.trangThai] || [a.trangThai, 'off'], lr = lastRun[a.id]; if (a.trangThai === 'dang-chay' && lr && BAD.test(lr.l.ketQua)) t = ['Lỗi ' + BX.esc(String(lr.l.luc).slice(0, 5)), 'bad']; var lim = +a.hanMuc || 0, used = q[a.id] || 0;
            return '<tr><td><b>' + BX.esc(a.ten) + '</b><br><small style="color:#8C847B">' + BX.esc(a.vaiTro) + '</small></td><td><span class="st ' + t[1] + '">' + t[0] + '</span></td><td>' + BX.esc(a.chayO) + '</td><td>' + BX.esc(a.model) + '</td><td>' + BX.esc(a.lich) + '</td><td>' + BX.esc(a.dauVao) + ' → ' + BX.esc(a.dauRa) + '</td>' +
              '<td>' + (lim ? '<div class="bar" style="width:90px"><i style="width:' + Math.min(100, used / lim * 100) + '%"></i></div>' + used + '/' + lim + ' ' + BX.esc(a.donVi) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      }).join('') + '<div class="cd"><h3>Nhật ký chạy<small>' + (ops.log || []).length + ' lượt gần nhất</small></h3><div class="tw" style="max-height:360px"><table class="t"><thead><tr><th>Lúc</th><th>Bot</th><th>Kết quả</th><th>Ghi chú</th></tr></thead><tbody>' +
        (ops.log || []).map(function (l) { var ok = !BAD.test(l.ketQua); return '<tr><td>' + BX.esc(l.luc) + '</td><td>' + BX.esc(l.id) + '</td><td><span class="pill ' + (ok ? 'up' : 'dn') + '">' + BX.esc(l.ketQua) + '</span></td><td>' + BX.esc(l.ghiChu) + (l.link ? ' · <a href="' + BX.esc(l.link) + '" target="_blank" rel="noopener">mở</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Bot đăng bài: Page (Graph API) + group (Chrome) ---------- */
  BX.tabs['bot-dang'] = function (el, BX) {
    var body = head(el, 'Bot đăng bài', BX, 1), C = BX.C;
    Promise.all([BX.api('aiops'), BX.api('bot')]).then(function (r) {
      var ops = r[0], bot = r[1], P = ops.page || [], cfg = bot.config || {}, posts = bot.posts || [], days = lastDays(14, 1);
      var pageDay = pv(ops, 'Bài đã đăng'); P.forEach(function (p) { var d = BX.dmy(p.ngay) || BX.ymd(p.ngay); if (d) { var k = BX.key(d); pageDay[k] = Math.max(pageDay[k] || 0, 1); } });
      var grp = {}, rm = {}; posts.forEach(function (p) { var d = BX.dmy(p.thoiGian); if (!d) return; var k = BX.key(d); if (p.trangThai === 'Đã đăng') grp[k] = (grp[k] || 0) + 1; if (p.trangThai === 'Bị gỡ') rm[k] = (rm[k] || 0) + 1; });
      var g14 = days.reduce(function (a, k) { return a + (grp[k] || 0); }, 0), r14 = days.reduce(function (a, k) { return a + (rm[k] || 0); }, 0), p14 = days.filter(function (k) { return pageDay[k]; }).length;
      var last = P[P.length - 1], seo = P.map(function (p) { return parseFloat(String(p.seo).split('/')[0]); }).filter(function (x) { return !isNaN(x); });
      var cm = {}, md = {}; P.forEach(function (p) { if (p.chuyenMuc) cm[p.chuyenMuc] = (cm[p.chuyenMuc] || 0) + 1; if (p.model) md[p.model] = (md[p.model] || 0) + 1; });
      var lastRun = (bot.runs || [])[bot.runs.length - 1] || {}, now = new Date(), h19 = now.getHours() >= 19 || (last && BX.key(BX.dmy(last.ngay) || now) === BX.key(now));
      el.querySelector('#b-up').textContent = 'Cập nhật ' + (bot.updated || '');
      body.innerHTML = botCard({ icon: 'ti-brand-facebook', t: 'Bot đăng bài Page · Phố Remote BX', st: 'Tự động', p: 'Gemini viết bài chuẩn SEO Facebook + vẽ ảnh khuôn Phố → đăng thẳng lên Page bằng Graph API. Không cần duyệt.', fl: ['Lịch: <b>19h mỗi ngày</b>', 'Chuyên mục: <b>Hẻm nghề · Bảng tin phố · Quán cà phê phố</b>', 'Chỉ đăng khi <b>SEO ≥ 8/10</b>', 'CTA: <b>Nhắn CƯ DÂN</b>'], nl: 'Lần chạy tới', nv: h19 ? '19:00 ngày mai' : '19:00 hôm nay', ns: last ? 'Bài gần nhất ' + BX.esc(last.ngay) : '' }) +
        botCard({ icon: 'ti-users-group', t: 'Bot đăng bài group', st: cfg.TRANG_THAI === 'BẬT' ? 'Tự động' : 'Đang tắt', cls: cfg.TRANG_THAI === 'BẬT' ? '' : 'off', p: 'Claude dùng Chrome trên Mac, đăng tin tuyển CTV bằng Page vào group Marketing / Booking KOC, ghi link bài vào Nhật ký.', fl: ['Khung giờ: <b>' + BX.esc(cfg.KHUNG_GIO || '') + '</b>', '<b>' + BX.esc(cfg.SO_BAI_MOI_NGAY || '') + '</b> bài/đợt', 'Tối đa <b>' + BX.esc(cfg.MAX_BAI_GROUP_TUAN || '') + '</b> bài/group/tuần', 'Cần: <b>Mac + Chrome mở</b>'], nl: 'Đợt gần nhất', nv: BX.esc((lastRun.batDau || '—').slice(0, 16)), ns: 'đã đăng ' + (lastRun.daDang || 0) + '/' + (lastRun.keHoach || 0) }) +
        '<div class="g2">' + BX.card('Bài đã đăng 14 ngày', 'g1', 'Page: <b>' + p14 + '/14</b> ngày có bài' + (p14 < 14 ? ' (thiếu ' + (14 - p14) + ' ngày)' : ' — không sót ngày nào') + '. Group: <b>' + g14 + '</b> bài' + (r14 ? ', <b>' + r14 + '</b> bài bị admin gỡ (' + BX.pct(r14, g14 + r14, 0) + ') — điểm rơi cần xem lại group.' : '.'), { note: 'đen: Page · cam: group · đỏ: bị gỡ' }) +
        '<div class="cd"><h3>Bài Page mới nhất' + (last ? '<small>' + BX.esc(last.ngay + ' ' + (last.gio || '')) + '</small>' : '') + '</h3>' + (last ? '<div style="display:flex;gap:6px;margin-bottom:6px"><span class="pill">' + BX.esc(last.chuyenMuc) + '</span><span class="pill up">SEO ' + BX.esc(last.seo) + '</span></div><div style="white-space:pre-line;max-height:210px;overflow:auto;font-size:12px;color:#3A342F">' + BX.esc(last.noiDung) + '</div>' + (last.ghiChuSeo ? BX.ai('Chấm SEO: ' + BX.esc(last.ghiChuSeo)) : '') + (last.link ? '<a class="btn ghost" style="margin-top:8px" href="' + BX.esc(last.link) + '" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Xem trên Facebook</a>' : '') : '<div class="empty">Chưa có bài.</div>') + '</div></div>' +
        '<div class="g3">' + BX.card('Điểm SEO bài Page', 'g2', seo.length ? 'Trung bình <b>' + BX.n(seo.reduce(function (a, b) { return a + b; }, 0) / seo.length, 1) + '/10</b>. Ngưỡng đăng: 8/10.' : 'Chưa có dữ liệu.', { size: 's' }) +
        BX.card('Bài theo chuyên mục', 'g3', Object.keys(cm).length ? 'Lịch xoay: Hẻm nghề 3 ngày/tuần, Bảng tin phố và Quán cà phê phố 2 ngày/tuần.' : 'Chưa có dữ liệu.', { size: 's' }) +
        BX.card('Model Gemini đã dùng', 'g4', md['gemini-3.5-flash-lite'] ? '<b>' + BX.pct(md['gemini-3.5-flash-lite'], P.length, 0) + '</b> lượt phải dùng bản lite vì model chính quá 120 giây.' : 'Model chính chạy ổn.', { size: 's' }) + '</div>';
      BX.chart('g1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: [{ name: 'Page', type: 'bar', stack: 'a', barWidth: '50%', data: days.map(function (k) { return pageDay[k] ? 1 : 0; }), itemStyle: { color: C.ink } }, { name: 'Group', type: 'bar', stack: 'a', data: days.map(function (k) { return grp[k] || 0; }), itemStyle: { color: C.or } }, { name: 'Bị gỡ', type: 'bar', stack: 'a', data: days.map(function (k) { return rm[k] || 0; }), itemStyle: { color: C.bad, borderRadius: [5, 5, 0, 0] } }] });
      BX.chart('g2', { grid: { left: 26, right: 8, top: 12, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: P.map(function (p) { return /^\d{4}-/.test(p.ngay) ? dm(p.ngay) : String(p.ngay).slice(0, 5); }) }, BX.ax), yAxis: Object.assign({ type: 'value', min: 5, max: 10 }, BX.ay),
        series: [{ type: 'line', smooth: true, symbolSize: 7, data: seo, lineStyle: { color: C.or, width: 2.4 }, itemStyle: { color: C.or }, markLine: { symbol: 'none', data: [{ yAxis: 8 }], lineStyle: { color: C.bad, type: 'dashed' }, label: { formatter: 'ngưỡng 8', color: C.bad, fontSize: 10 } } }] });
      var pie = function (id, o) { BX.chart(id, { tooltip: { trigger: 'item' }, legend: { bottom: 0, textStyle: { color: C.mu, fontSize: 11 } }, series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '45%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { show: false }, data: Object.keys(o).map(function (k, i) { return { name: k, value: o[k], itemStyle: { color: [C.or, C.ink, C.or2, C.gr][i % 4] } }; }) }] }); };
      pie('g3', cm); pie('g4', md);
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Số liệu Page (bot Đo lường 21h) ---------- */
  BX.tabs['so-lieu-page'] = function (el, BX) {
    var body = head(el, 'Bot đăng bài', BX, 1), C = BX.C;
    BX.api('aiops').then(function (ops) {
      var V = pv(ops, 'Lượt xem nội dung'), U = pv(ops, 'Người xem (theo ngày)'), I = pv(ops, 'Tương tác bài viết'), VD = pv(ops, 'Lượt xem video'), FL = pv(ops, 'Theo dõi mới');
      var days = lastDays(30), now = new Date(), ym = BX.key(now).slice(0, 7), dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      var sum = function (o, f) { return Object.keys(o).filter(f).reduce(function (a, k) { return a + o[k]; }, 0); };
      var inM = function (k) { return k.slice(0, 7) === ym; }, in30 = function (k) { return days.indexOf(k) > -1; };
      var vM = sum(V, inM), v30 = sum(V, in30), u30 = sum(U, in30), i30 = sum(I, in30), vd30 = sum(VD, in30), f30 = sum(FL, in30);
      var vals = days.map(function (k) { return V[k] || 0; }), peak = vals.indexOf(Math.max.apply(null, vals)), withVideo = days.filter(function (k) { return VD[k] > 0; }), noVideo = days.filter(function (k) { return !VD[k] && V[k]; });
      var avg = function (a) { return a.length ? a.reduce(function (x, k) { return x + (V[k] || 0); }, 0) / a.length : 0; }, ratio = avg(noVideo) ? avg(withVideo) / avg(noVideo) : 0;
      el.querySelector('#b-up').textContent = 'Bot Đo lường cập nhật 21h mỗi ngày · ' + (ops.at || '');
      body.innerHTML = '<div class="kp">' + BX.kpi({ label: '<i class="ti ti-target"></i> KPI lượt xem tháng ' + (now.getMonth() + 1), value: vM, target: KPI_VIEW, unit: 'lượt', period: 'tháng', elapsed: Math.max(1, now.getDate() - 1) / dim }) +
        BX.kcard({ icon: 'ti-eye', label: 'Lượt xem 30 ngày', value: BX.n(v30), hl: 1 }) + BX.kcard({ icon: 'ti-users', label: 'Người xem 30 ngày', value: BX.n(u30) }) +
        BX.kcard({ icon: 'ti-heart', label: 'Tỉ lệ tương tác', value: BX.pct(i30, v30), pill: BX.n(i30) + ' tương tác · ' + f30 + ' theo dõi mới' }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt xem & người xem theo ngày', 'q1', 'Đỉnh <b>' + dm(days[peak]) + '</b> (' + BX.n(vals[peak]) + ' lượt)' + (ratio > 1 ? '. Ngày có video xem gấp <b>' + BX.n(ratio, 1) + ' lần</b> ngày chỉ có ảnh — nên đăng Reels đều hơn' : '') + '. Để đạt KPI cần trung bình <b>' + BX.n(KPI_VIEW / dim) + '</b> lượt/ngày.', { note: 'đỏ: mức cần/ngày' }) +
        BX.card('Lượt xem tích luỹ tháng ' + (now.getMonth() + 1) + ' so với KPI', 'q2', 'Đang đạt <b>' + BX.pct(vM, KPI_VIEW) + '</b> KPI. ' + (vM / Math.max(1, now.getDate() - 1) * dim < KPI_VIEW ? 'Theo nhịp hiện tại sẽ <b>không đạt</b> — điểm nghẽn là lượt tiếp cận, cần thêm video và chia sẻ vào group.' : 'Theo nhịp hiện tại sẽ đạt KPI.')) + '</div>' +
        '<div class="g11">' + BX.card('Tương tác theo ngày', 'q3', 'Tỉ lệ tương tác 30 ngày ' + BX.pct(i30, v30) + ' (tốt khi ≥ 3%).', { size: 's' }) + BX.card('Lượt xem video', 'q4', vd30 ? BX.n(vd30) + ' lượt xem video trong 30 ngày.' : 'Chưa có lượt xem video — Reels đang tạm ngưng.', { size: 's' }) + '</div>';
      BX.animate(body);
      BX.chart('q1', { grid: { left: 40, right: 10, top: 24, bottom: 22 }, legend: { top: 0, right: 100, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ name: 'Lượt xem', type: 'line', smooth: true, symbol: 'none', data: vals, lineStyle: { color: C.or, width: 2.4 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(242,107,58,.3)' }, { offset: 1, color: 'rgba(242,107,58,0)' }] } }, markLine: { symbol: 'none', data: [{ yAxis: Math.round(KPI_VIEW / dim) }], lineStyle: { color: C.bad, type: 'dashed' }, label: { show: false } } },
          { name: 'Người xem', type: 'line', smooth: true, symbol: 'none', data: days.map(function (k) { return U[k] || 0; }), lineStyle: { color: C.ink, width: 2, type: 'dashed' } }] });
      var md = [], acc = 0, ideal = []; for (var d = 1; d <= dim; d++) { var k = ym + '-' + String(d).padStart(2, '0'); if (d < now.getDate()) { acc += V[k] || 0; md.push(acc); } else md.push(null); ideal.push(Math.round(KPI_VIEW / dim * d)); }
      BX.chart('q2', { grid: { left: 50, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: ideal.map(function (_, i) { return i + 1; }) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ name: 'Thực tế', type: 'line', smooth: true, symbol: 'none', data: md, lineStyle: { color: C.or, width: 2.6 }, areaStyle: { color: 'rgba(242,107,58,.15)' } }, { name: 'Cần đạt', type: 'line', symbol: 'none', data: ideal, lineStyle: { color: C.bad, type: 'dashed', width: 1.6 } }] });
      BX.chart('q3', { grid: { left: 30, right: 10, top: 12, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay), series: [{ type: 'bar', barWidth: '55%', data: days.map(function (k) { return I[k] || 0; }), itemStyle: { color: C.or2, borderRadius: [4, 4, 0, 0] } }] });
      BX.chart('q4', { grid: { left: 30, right: 10, top: 12, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay), series: [{ type: 'bar', barWidth: '55%', data: days.map(function (k) { return VD[k] || 0; }), itemStyle: { color: C.ink, borderRadius: [4, 4, 0, 0] } }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Sức khoẻ hệ thống (giám sát tác vụ, admin tạm dừng / chạy lại) ---------- */
  BX.tabs['suc-khoe'] = function (el, BX) {
    var body = head(el, 'Sức khoẻ hệ thống', BX);
    function load() {
      BX.api('health', null, { noCache: true }).then(function (h) {
        var J = h.jobs || [], bad = J.filter(function (j) { return j.status !== 'run'; });
        el.querySelector('#b-up').textContent = 'Kiểm tra lúc ' + (h.checkedAt || '') + ' · mỗi ' + (h.every || '?') + ' phút';
        body.innerHTML = (bad.length ? BX.ai('<b>' + bad.length + ' tác vụ đang dừng/lỗi</b>: ' + bad.map(function (j) { return BX.esc(j.name) + (j.err ? ' — ' + BX.esc(j.err) : ''); }).join(' · ')) : BX.ai('Tất cả ' + J.length + ' tác vụ đang chạy bình thường.')) +
          '<div class="cd"><h3>Tác vụ được giám sát' + (BX.role === 'admin' ? '<small><button class="btn ghost" data-a="guardCheckNow">Kiểm tra ngay</button></small>' : '') + '</h3><table class="t"><thead><tr><th>Tác vụ</th><th>Trạng thái</th><th>Lần chạy gần nhất</th><th>Kiểm tra</th><th></th></tr></thead><tbody>' +
          J.map(function (j) { var ok = j.status === 'run'; return '<tr><td><b>' + BX.esc(j.name) + '</b><br><small style="color:#8C847B">' + BX.esc(j.sub || '') + '</small></td><td><span class="st ' + (ok ? '' : 'bad') + '">' + (ok ? 'Đang chạy' : 'Đã dừng') + '</span>' + (j.err ? '<br><small style="color:#C8362A">' + BX.esc(j.err) + '</small>' : '') + '</td><td>' + BX.esc(j.last || '—') + '</td><td>' + BX.esc(j.check || '') + (j.note ? '<br><small>' + BX.esc(j.note) + '</small>' : '') + '</td>' +
            '<td>' + (BX.role === 'admin' && j.canPause ? '<button class="btn ghost" data-a="' + (ok ? 'guardPause' : 'guardResume') + '" data-id="' + BX.esc(j.id) + '">' + (ok ? 'Tạm dừng' : 'Chạy lại') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          ((h.log || []).length ? '<div class="cd"><h3>Sự kiện gần đây</h3><table class="t"><tbody>' + h.log.map(function (l) { return '<tr><td>' + BX.esc(l.at || '') + '</td><td>' + BX.esc(l.msg || l.text || l.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
        body.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { b.disabled = true; BX.post({ action: b.dataset.a, job: b.dataset.id }).then(function () { BX.toast('Đã thực hiện.'); load(); }).catch(function (e) { BX.toast('Lỗi: ' + e.message); b.disabled = false; }); }; });
      }).catch(function (e) { fail(body, e); });
    }
    load();
  };
})();
