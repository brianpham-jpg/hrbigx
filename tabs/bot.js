/* Bot tuyển dụng: Tổng quan · Bot đăng bài · Số liệu Page (KPI 100k view cộng dồn) · Lịch sử group · Sức khoẻ hệ thống.
   Nguồn: action=aiops (Sheet AI Ops), action=bot (bot đăng group), action=health (giám sát tác vụ). */
(function () {
  'use strict';
  var BAD = /lỗi|loi|fail|thất bại|error|dừng/i;
  function pv(ops, chiSo) { var o = {}; (ops.metrics || []).forEach(function (m) { if (m.nguon === 'Page' && m.chiSo === chiSo) o[m.ngay] = Number(m.giaTri) || 0; }); return o; }
  function lastDays(n, today) { var a = []; for (var i = today ? n - 1 : n; i >= (today ? 0 : 1); i--) { var d = new Date(); d.setDate(d.getDate() - i); a.push(BX.key(d)); } return a; }
  function dm(k) { return k.slice(8) + '/' + k.slice(5, 7); }
  function head(el, t) { el.innerHTML = '<div class="hd"><h1>' + t + '</h1><div class="sp"></div><small id="b-up"></small></div><div id="b-body"><div class="load">Đang tải…</div></div>'; return el.querySelector('#b-body'); }
  function fail(body, e) { body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; }
  function botCard(o) { return '<div class="bot"><div class="ic"><i class="ti ' + o.icon + '"></i></div><div><h3>' + o.t + ' <span class="st ' + (o.cls || '') + '">' + o.st + '</span></h3><p>' + o.p + '</p><div class="fl">' + o.fl.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</div></div><div class="nx"><small>' + o.nl + '</small><b>' + o.nv + '</b><small>' + (o.ns || '') + '</small></div></div>'; }

  /* ---------- Tổng quan ---------- */
  BX.tabs['bot-tong'] = function (el, BX) {
    var body = head(el, 'Bot tuyển dụng · Tổng quan'), up0 = el.querySelector('#b-up'), C = BX.C;
    BX.watch([['aiops'], ['health']]);
    Promise.all([BX.api('aiops'), BX.api('health')]).then(function (r) {
      var ops = r[0], h = r[1], reg = ops.registry || [], log = ops.log || [], run = reg.filter(function (a) { return a.trangThai === 'dang-chay'; });
      var days = lastDays(14, 1), cnt = {}, err = {}; days.forEach(function (d) { cnt[d] = 0; err[d] = 0; });
      log.forEach(function (l) { var d = BX.dmy(l.luc); if (!d) return; var k = BX.key(d); if (k in cnt) { cnt[k]++; if (BAD.test(l.ketQua)) err[k]++; } });
      var byBot = {}; log.forEach(function (l) { byBot[l.id] = (byBot[l.id] || 0) + 1; }); var names = { lich_github: 'Lịch hẹn giờ (Apps Script)' }; reg.forEach(function (a) { names[a.id] = a.ten; });
      var bk = Object.keys(byBot).sort(function (a, b) { return byBot[b] - byBot[a]; }), bad = (h.jobs || []).filter(function (j) { return j.status !== 'run'; });
      var errN = Object.keys(err).reduce(function (a, k) { return a + err[k]; }, 0), runN = Object.keys(cnt).reduce(function (a, k) { return a + cnt[k]; }, 0);
      up0.textContent = 'Cập nhật ' + (ops.at || '');
      body.innerHTML = '<div class="kp">' + BX.kcard({ icon: 'ti-robot', label: 'Bot đang chạy tự động', value: run.length + '/' + reg.length, hl: 1 }) +
        BX.kcard({ icon: 'ti-player-play', label: 'Lượt chạy 14 ngày', value: runN, pill: errN ? errN + ' lượt lỗi' : 'Không lỗi', pc: errN ? 'dn' : 'up' }) +
        BX.kcard({ icon: 'ti-heartbeat', label: 'Sức khoẻ hệ thống', value: bad.length ? bad.length + ' cảnh báo' : 'Ổn định', pc: bad.length ? 'dn' : 'up', pill: (h.jobs || []).length + ' tác vụ được giám sát' }) +
        BX.kcard({ icon: 'ti-gauge', label: 'Hạn mức dùng hôm nay', value: (ops.quota || []).reduce(function (a, q) { return a + (+q.dung || 0); }, 0) + ' lượt' }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt chạy bot theo ngày', 'o1', errN ? 'Có <b>' + errN + '</b> lượt lỗi trong 14 ngày — xem ở tab Sức khoẻ hệ thống.' : 'Không có lượt lỗi trong 14 ngày.', { note: 'đỏ: lỗi' }) +
        BX.card('Bot chạy nhiều nhất', 'o2', bk.length ? '<b>' + BX.esc(names[bk[0]] || bk[0]) + '</b> chạy nhiều nhất (' + byBot[bk[0]] + ' lượt gần đây).' : 'Chưa có nhật ký.') + '</div>';
      BX.chart('o1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: [{ name: 'Thành công', type: 'bar', stack: 'a', barWidth: '50%', data: days.map(function (d) { return cnt[d] - err[d]; }), itemStyle: { color: C.or } }, { name: 'Lỗi', type: 'bar', stack: 'a', data: days.map(function (d) { return err[d]; }), itemStyle: { color: C.bad, borderRadius: [5, 5, 0, 0] } }] });
      BX.chart('o2', { tooltip: { trigger: 'item' }, legend: { type: 'scroll', bottom: 0, textStyle: { color: C.mu, fontSize: 11 } }, series: [{ type: 'pie', radius: ['42%', '66%'], center: ['50%', '45%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { show: false }, data: bk.slice(0, 6).map(function (k, i) { return { name: names[k] || k, value: byBot[k], itemStyle: { color: [C.or, C.ink, C.or2, C.gr, C.sand, C.or3][i] } }; }) }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Bot đăng bài: lịch nội dung Page (bot Đo lường đọc Meta: đã đăng + đã hẹn giờ) + bot group (Chrome) ---------- */
  var WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  /* Bài đã đăng: hỏi Meta trực tiếp lúc mở tab (action=pagelive, lưu tạm 5 phút); không gọi được thì dùng "Lịch đăng" bot Đo lường ghi lúc 21h.
     "Lịch đăng" = bot Đo lường đọc Meta (bài đã đăng, có lượt xem); "Lịch hẹn" = Claude ghi khi hẹn giờ trên Business Suite (Meta không trả bài hẹn qua API).
     Bài hẹn chỉ hiện khi ô đó (truyện / Reels) chưa có bài đã đăng và giờ hẹn chưa qua. */
  function lichPage(ops, live) {
    var D = {}, H = {}, o = {}, today = BX.key(new Date()), hm = new Date().toTimeString().slice(0, 5);
    (ops.metrics || []).forEach(function (m) { if (m.nguon !== 'Page' || (m.chiSo !== 'Lịch đăng' && m.chiSo !== 'Lịch hẹn')) return; var a = []; try { a = JSON.parse(m.giaTri); } catch (e) { a = []; } if (Array.isArray(a)) (m.chiSo === 'Lịch đăng' ? D : H)[m.ngay] = a; });
    if (live && live.ok) { Object.keys(D).forEach(function (k) { D[k] = D[k].filter(function (p) { return p.s !== 'dang'; }); }); (live.posts || []).forEach(function (p) { (D[p.ngay] = D[p.ngay] || []).push(Object.assign({ s: 'dang' }, p)); }); }
    Object.keys(D).concat(Object.keys(H)).forEach(function (k) {
      var a = (D[k] || []).filter(function (p) { return p.s === 'dang' || k > today || (k === today && p.g > hm); });
      (H[k] || []).forEach(function (p) { var reel = p.l === 'reel'; if ((k > today || (k === today && p.g > hm)) && !a.some(function (q) { return (q.l === 'reel') === reel && q.g === p.g; })) a.push(p); });
      o[k] = a;
    });
    return o;
  }
  function isTruyen(p) { return p.l !== 'reel'; }
  function slotHtml(p) {
    var r = p.l === 'reel', th = p.img ? '<img src="' + BX.url(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : (r ? '▶ Reels' : p.l === 'anh' ? 'Ảnh truyện' : 'Bài viết');
    var inner = '<div class="th">' + th + '</div><div class="tt" title="' + BX.esc(p.t) + '">' + (BX.esc(p.t) || (r ? 'Reels' : 'Bài viết')) + '</div><div class="mt"><span>' + BX.esc(p.g) + (p.s === 'dang' && p.v != null ? ' · ' + BX.n(p.v) + ' xem' : '') + '</span>' + (p.s === 'dang' ? '<span class="pill up">Đã đăng</span>' : '<span class="pill w">Đã hẹn</span>') + '</div>';
    return '<button type="button" class="sl' + (r ? ' r' : '') + '" data-k="' + BX.esc(p._k) + '">' + inner + '</button>';
  }
  function detailHtml(k, p) {
    var r = p.l === 'reel', st = p.s === 'dang' ? '<span class="pill up">Đã đăng</span>' : '<span class="pill w">Đã hẹn</span>';
    var nums = p.s === 'dang' ? [['Lượt xem', p.v], ['Cảm xúc', p.r], ['Bình luận', p.cm], ['Chia sẻ', p.sh]].filter(function (x) { return x[1] != null; }).map(function (x) { return '<span>' + x[0] + ': <b>' + BX.n(x[1]) + '</b></span>'; }).join('') : '';
    return '<div class="pd">' + (p.img ? '<img src="' + BX.url(p.img) + '" alt="" referrerpolicy="no-referrer">' : '<div class="ph">' + (r ? '▶ Reels' : 'Chưa có ảnh') + '</div>') +
      '<div><h4>' + (r ? 'Reels' : 'Truyện') + ' · ' + BX.esc(p.g) + ' ' + dm(k) + ' ' + st + '</h4>' + (nums ? '<div class="fl">' + nums + '</div>' : '') +
      '<div class="cap">' + (BX.esc(p.c || p.t) || '<i>Chưa có caption.</i>') + '</div>' + (p.url && p.s === 'dang' ? '<a class="btn ghost" href="' + BX.url(p.url) + '" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Xem trên Facebook</a>' : '') + '</div></div>';
  }
  /* Phần Reels: 4 KPI + bảng (7 ngày tới, rồi 10 Reels đã đăng gần nhất) + 2 biểu đồ. Tỉ lệ xem hết (p.xh, 0–100) chỉ hiện khi nguồn Meta có trả. */
  function reelsView(L, next7, days) {
    var isR = function (p) { return p.l === 'reel'; }, slots = next7.slice(0, 7), rows = [], done = [];
    slots.forEach(function (k) { var a = (L[k] || []).filter(isR); if (a.length) a.forEach(function (p) { rows.push({ k: k, p: p }); }); else rows.push({ k: k, p: null }); });
    Object.keys(L).sort().forEach(function (k) { L[k].filter(isR).sort(function (a, b) { return a.g.localeCompare(b.g); }).forEach(function (p) { if (p.s === 'dang') done.push({ k: k, p: p }); }); });
    var trong = rows.filter(function (x) { return !x.p; }), co = 7 - trong.length;
    var cv = done.filter(function (x) { return x.p.v != null; }), xh = done.filter(function (x) { return x.p.xh != null; });
    var tb = function (a, f) { return a.length ? a.reduce(function (s, x) { return s + f(x.p); }, 0) / a.length : null; };
    var top = cv.slice().sort(function (a, b) { return b.p.v - a.p.v; })[0], tbV = tb(cv, function (p) { return p.v; }), tbX = tb(xh, function (p) { return p.xh; });
    var num = function (v, suf) { return '<td class="n">' + (v == null ? '—' : BX.n(v) + (suf || '')) + '</td>'; };
    var row = function (x) {
      var p = x.p || {}, d = p.s === 'dang', th = p.img ? '<img src="' + BX.url(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : (x.p ? '▶' : ''), ten = BX.esc(p.t) || 'Reels';
      return '<tr><td>' + dm(x.k) + '</td><td>' + BX.esc(p.g || '20:00') + '</td><td><div class="rth' + (x.p ? '' : ' em') + '">' + th + '</div></td><td>' + (!x.p ? '<span class="mut">Chưa có Reels</span>' : d && p.url ? '<a href="' + BX.url(p.url) + '" target="_blank" rel="noopener">' + ten + '</a>' : ten) + '</td><td>' + (!x.p ? '<span class="pill dn">Trống</span>' : d ? '<span class="pill up">Đã đăng</span>' : '<span class="pill w">Đã hẹn</span>') + '</td>' +
        (d ? num(p.v) + num(p.xh, '%') + num(p.r) + num(p.cm) + num(p.sh) : num() + num() + num() + num() + num()) + '</tr>';
    };
    var past = done.filter(function (x) { return slots.indexOf(x.k) < 0; }).slice(-10).reverse();
    var ngay = function (k, f) { return (L[k] || []).filter(function (p) { return p.s === 'dang' && p.v != null && f(p); }).reduce(function (a, p) { return a + p.v; }, 0); };
    var vr = days.map(function (k) { return ngay(k, isR); }), vt = days.map(function (k) { return ngay(k, isTruyen); }), cong = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    var last = cv.slice(-10);
    return {
      html: '<div class="kp" style="margin-top:12px">' + BX.kcard({ icon: 'ti-calendar-week', label: 'Reels đã hẹn 7 ngày tới', value: co + '/7', hl: 1, pill: trong.length ? trong.length + ' suất trống' : 'Đủ lịch' }) +
        BX.kcard({ icon: 'ti-eye', label: 'Lượt xem TB/Reels', value: tbV == null ? '—' : BX.n(tbV), pill: cv.length ? cv.length + ' Reels có số liệu' : 'chưa có Reels đã đăng' }) +
        BX.kcard({ icon: 'ti-circle-check', label: 'Tỉ lệ xem hết TB', value: tbX == null ? '—' : BX.n(tbX) + '%', pill: tbX == null ? 'Meta chưa trả số này' : xh.length + ' Reels' }) +
        BX.kcard({ icon: 'ti-target', label: 'Reels xem nhiều nhất', value: top ? BX.n(top.p.v) + ' xem' : '—', pill: top ? BX.esc((top.p.t || 'Reels').slice(0, 30)) : '' }) + '</div>' +
        '<div class="cd" style="margin-top:12px"><h3>Bảng Reels<small>1 Reels mỗi tối · Veo</small></h3><div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Giờ</th><th>Khung đầu</th><th>Chủ đề</th><th>Trạng thái</th><th class="n">Lượt xem</th><th class="n">Xem hết</th><th class="n">Cảm xúc</th><th class="n">Bình luận</th><th class="n">Chia sẻ</th></tr></thead><tbody>' + rows.concat(past).map(row).join('') + '</tbody></table></div>' +
        BX.ai('7 ngày tới: Reels <b>' + co + '/7</b> ngày. ' + (trong.length ? 'Còn trống: <b>' + trong.map(function (x) { return dm(x.k); }).join(' · ') + '</b>. Veo khoảng 3 video/ngày nên cần làm tiếp mỗi ngày.' : 'Không còn suất trống.')) + '</div>' +
        '<div class="g2" style="margin-top:12px">' + BX.card('Lượt xem Reels theo bài', 'r1', top ? 'Cao nhất: <b>"' + BX.esc((top.p.t || 'Reels').slice(0, 40)) + '"</b> (' + BX.n(top.p.v) + ' xem).' : 'Chưa có Reels nào có số liệu.', { note: last.length + ' Reels gần nhất' }) +
        BX.card('Reels vs Truyện', 'r2', 'Tổng 14 ngày: Reels <b>' + BX.n(cong(vr)) + '</b> xem, truyện <b>' + BX.n(cong(vt)) + '</b> xem.', { note: 'theo ngày đăng · cam: Reels · đen: truyện' }) + '</div>',
      draw: function () {
        var C = BX.C;
        BX.chart('r1', { grid: { left: 40, right: 10, top: 16, bottom: 22 }, tooltip: { trigger: 'item' }, xAxis: Object.assign({ type: 'category', data: last.map(function (x) { return dm(x.k); }) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
          series: [{ type: 'bar', barWidth: '55%', data: last.map(function (x) { return { value: x.p.v, name: dm(x.k) + ' · ' + BX.esc(x.p.t || 'Reels'), itemStyle: { color: C.or, borderRadius: [5, 5, 0, 0] } }; }) }] });
        BX.chart('r2', { grid: { left: 40, right: 10, top: 16, bottom: 22 }, tooltip: { trigger: 'axis' }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
          series: [{ name: 'Truyện', type: 'bar', stack: 'a', barWidth: '50%', data: vt, itemStyle: { color: C.ink } }, { name: 'Reels', type: 'bar', stack: 'a', data: vr, itemStyle: { color: C.or, borderRadius: [5, 5, 0, 0] } }] });
      }
    };
  }
  var LP = { off: 0, mo: '' }; /* tuần đang xem + ô đang mở, giữ khi số mới về */
  BX.tabs['bot-dang'] = function (el, BX) {
    var body = head(el, 'Bot đăng bài'), up0 = el.querySelector('#b-up'), C = BX.C;
    BX.watch([['aiops'], ['bot'], ['pagelive']]);
    Promise.all([BX.api('aiops'), BX.api('bot'), BX.api('pagelive').catch(function () { return null; })]).then(function (r) {
      var ops = r[0], bot = r[1], live = r[2], L = lichPage(ops, live), has = Object.keys(L).length > 0, cfg = bot.config || {}, posts = bot.posts || [];
      var today = BX.key(new Date()), days = lastDays(14, 1), next7 = []; for (var i = 0; i < 14; i++) { var d = new Date(); d.setDate(d.getDate() + i); next7.push(BX.key(d)); }
      var miss = function (k) { var a = L[k] || [], m = []; if (!a.some(isTruyen)) m.push('Truyện 12:00'); if (!a.some(function (p) { return p.l === 'reel'; })) m.push('Reels 20:00'); return m; };
      /* KPI */
      var filled = next7.slice(0, 7).reduce(function (a, k) { return a + 2 - miss(k).length; }, 0), gap = next7.filter(function (k) { return miss(k).length; })[0];
      var dangDays = days.filter(function (k) { return (L[k] || []).some(function (p) { return p.s === 'dang'; }); }).length;
      var all = []; Object.keys(L).sort().forEach(function (k) { L[k].forEach(function (p) { if (p.s === 'dang') all.push({ k: k, p: p }); }); });
      var vv = all.filter(function (x) { return x.p.v != null; }), avg = function (a) { return a.length ? a.reduce(function (s, x) { return s + x.p.v; }, 0) / a.length : 0; };
      var vR = avg(vv.filter(function (x) { return x.p.l === 'reel'; })), vT = avg(vv.filter(function (x) { return x.p.l !== 'reel'; }));
      var up = []; next7.forEach(function (k) { (L[k] || []).forEach(function (p) { if (p.s === 'hen' && (k > today || p.g > new Date().toTimeString().slice(0, 5))) up.push({ k: k, p: p }); }); });
      /* group */
      var grp = {}, rm = {}; posts.forEach(function (p) { var d = BX.dmy(p.thoiGian); if (!d) return; var k = BX.key(d); if (p.trangThai === 'Đã đăng') grp[k] = (grp[k] || 0) + 1; if (p.trangThai === 'Bị gỡ') rm[k] = (rm[k] || 0) + 1; });
      var g14 = days.reduce(function (a, k) { return a + (grp[k] || 0); }, 0), r14 = days.reduce(function (a, k) { return a + (rm[k] || 0); }, 0), lastRun = (bot.runs || [])[(bot.runs || []).length - 1] || {};
      /* cùng luật với Sức khoẻ hệ thống: máy chủ đã đánh giá đợt gần nhất trong nhật ký chung */
      var gErr = BAD.test(((ops.log || []).filter(function (l) { return l.id === 'dang_group' && l.ketQua !== 'dang-chay'; })[0] || {}).ketQua || '');
      var cnt = function (k, f) { return (L[k] || []).filter(function (p) { return p.s === 'dang' && f(p); }).length; };
      up0.textContent = live && live.ok ? 'Số liệu Meta trực tiếp · ' + live.at : 'Bot Đo lường đọc Meta 21h mỗi ngày · ' + (ops.at || '');
      /* trạng thái + lịch của bot lấy từ Bảng phân công (agents.yaml → Sheet), không viết cứng ở đây */
      var pc = function (id) { return (ops.registry || []).filter(function (a) { return a.id === id; })[0] || {}; }, lich = function (id) { return BX.esc(pc(id).lich || 'chưa có trong Bảng phân công'); };
      var gTu = pc('dang_group').trangThai === 'dang-chay', gTat = cfg.TRANG_THAI !== 'BẬT', rTu = pc('video_ai').trangThai === 'dang-chay';
      var html = botCard({ icon: 'ti-brand-facebook', t: 'Lịch nội dung Page · Phố Remote BX', st: 'Theo lịch', p: 'Ảnh Ghế đẩu và Reels được hẹn giờ trên Business Suite, Meta tự đăng. Bài đã đăng + lượt xem lấy trực tiếp từ Meta khi mở trang. Bấm vào ô để xem ảnh, caption.', fl: ['Ảnh: <b>' + lich('lam_truyen') + '</b>', 'Làm Reels: <b>' + (rTu ? '' : 'Tạm dừng · ') + lich('video_ai') + '</b>', 'Nguồn: <b>' + (live && live.ok ? 'Meta trực tiếp' : 'bot Đo lường 21h') + '</b>'], nl: 'Bài tới', nv: up.length ? BX.esc(up[0].p.g + ' ' + dm(up[0].k)) : '—', ns: up.length ? (up[0].p.l === 'reel' ? 'Reels' : 'Truyện') + (up[0].p.t ? ' · ' + BX.esc(up[0].p.t.slice(0, 28)) : '') : 'chưa có bài hẹn' }) +
        '<div style="margin-top:12px">' + botCard({ icon: 'ti-users-group', t: 'Bot đăng bài group', st: gTat ? 'Đang tắt' : gErr ? 'Có lỗi' : gTu ? 'Tự động' : 'Chạy khi anh gọi', cls: gTat ? 'off' : gErr ? 'bad' : gTu ? '' : 'w', p: 'Claude dùng Chrome trên Mac, đăng tin tuyển CTV bằng Page vào group Marketing / Booking KOC, ghi link bài vào Nhật ký.', fl: ['Lịch: <b>' + lich('dang_group') + '</b>', '<b>' + BX.esc(cfg.SO_BAI_MOI_NGAY || '') + '</b> bài/đợt', 'Tối đa <b>' + BX.esc(cfg.MAX_BAI_GROUP_TUAN || '') + '</b> bài/group/tuần', 'Cần: <b>Mac + Chrome mở</b>'], nl: 'Đợt gần nhất', nv: BX.esc((lastRun.batDau || '—').slice(0, 16)), ns: 'đã đăng ' + (+lastRun.daDang || 0) + '/' + (+lastRun.keHoach || 0) + (+lastRun.choDuyet ? ' · ' + (+lastRun.choDuyet) + ' chờ duyệt' : '') + (+lastRun.loi ? ' · ' + (+lastRun.loi) + ' lỗi' : '') }) + '</div>';
      if (!has) { body.innerHTML = html + '<div class="cd empty" style="margin-top:12px">Chưa có dữ liệu lịch đăng — bot Đo lường sẽ ghi lúc 21h.</div>'; return; }
      var RV = reelsView(L, next7, days);
      html += '<div class="kp" style="margin-top:12px">' + BX.kcard({ icon: 'ti-calendar-week', label: 'Đã hẹn 7 ngày tới', value: filled + '/14', hl: 1, pill: filled < 14 ? (14 - filled) + ' suất còn trống' : 'Đủ lịch' }) +
        BX.kcard({ icon: 'ti-circle-check', label: 'Đã đăng 14 ngày', value: dangDays + '/14 ngày', pill: dangDays < 14 ? 'thiếu ' + (14 - dangDays) + ' ngày' : 'Không sót ngày', pc: dangDays < 14 ? 'dn' : 'up' }) +
        BX.kcard({ icon: 'ti-eye', label: 'Lượt xem TB/bài', value: vv.length ? BX.n(avg(vv)) : '—', pill: vR && vT ? 'Reels gấp ' + BX.n(vR / vT, 1) + ' lần truyện' : vv.length + ' bài có số liệu', pc: vR && vT ? 'up' : '' }) +
        BX.kcard({ icon: 'ti-alert-triangle', label: 'Ngày trống gần nhất', value: gap ? dm(gap) : 'Không có', pill: gap ? miss(gap).join(' · ') : '14 ngày tới đủ lịch', pc: gap ? 'w' : 'up' }) + '</div>' +
        '<div class="cd" style="margin-top:12px"><h3>Lịch đăng<small><span class="nvw"><button data-w="-7" title="Tuần trước">‹</button><span id="wk-lb"></span><button data-w="7" title="Tuần sau">›</button></span></small></h3><div class="wk" id="wk"></div><div id="wk-dt"></div><div id="wk-ai"></div></div>' +
        RV.html +
        '<div class="g2" style="margin-top:12px">' + BX.card('Bài đã đăng 14 ngày', 'g1', 'Page có bài <b>' + dangDays + '/14</b> ngày' + (dangDays < 14 ? ' (thiếu ' + (14 - dangDays) + ' ngày)' : '') + '. Group: <b>' + g14 + '</b> bài' + (r14 ? ', <b>' + r14 + '</b> bài bị admin gỡ (' + BX.pct(r14, g14 + r14, 0) + ').' : '.'), { note: 'đen: truyện · cam: Reels · xám: group · đỏ: bị gỡ' }) +
        BX.card('Lượt xem theo bài', 'g2', vv.length ? (function () { var a = vv.slice().sort(function (x, y) { return y.p.v - x.p.v; }); return 'Xem nhiều nhất: <b>' + (a[0].p.l === 'reel' ? 'Reels' : 'Truyện') + ' "' + BX.esc(a[0].p.t.slice(0, 40)) + '"</b> (' + BX.n(a[0].p.v) + ')' + (a.length > 1 ? '. Thấp nhất: "' + BX.esc(a[a.length - 1].p.t.slice(0, 40)) + '" (' + BX.n(a[a.length - 1].p.v) + ').' : '.'); })() : 'Chưa có lượt xem theo bài.', { note: '10 bài gần nhất' }) + '</div>';
      body.innerHTML = html;
      /* lịch tuần: 7 ngày bắt đầu từ hôm nay, ‹ › lùi/tiến 7 ngày trong khoảng bot có dữ liệu */
      var IDX = {};
      function week() {
        var ks = []; for (var i = 0; i < 7; i++) { var d = new Date(); d.setDate(d.getDate() + LP.off + i); ks.push({ k: BX.key(d), d: d }); }
        el.querySelector('#wk-lb').textContent = dm(ks[0].k) + ' – ' + dm(ks[6].k);
        el.querySelector('#wk').innerHTML = ks.map(function (x) {
          var a = (L[x.k] || []).slice().sort(function (p, q) { return p.g.localeCompare(q.g); }), fut = x.k >= today, m = miss(x.k); a.forEach(function (p, i) { p._k = x.k + '#' + i; IDX[p._k] = { k: x.k, p: p }; });
          return '<div class="dy' + (x.k === today ? ' td' : '') + '"><b>' + WD[x.d.getDay()] + ' <small>' + dm(x.k) + '</small></b>' + a.map(slotHtml).join('') +
            m.map(function (s) { return fut ? '<div class="sl em">Trống · ' + s + '</div>' : '<div class="sl em off">Không đăng · ' + s.split(' ')[0] + '</div>'; }).join('') + '</div>';
        }).join('');
        var em = ks.filter(function (x) { return x.k >= today; }).map(function (x) { return { k: x.k, m: miss(x.k) }; }).filter(function (x) { return x.m.length; });
        var nT = ks.filter(function (x) { return (L[x.k] || []).some(isTruyen); }).length, nR = ks.filter(function (x) { return (L[x.k] || []).some(function (p) { return p.l === 'reel'; }); }).length;
        el.querySelector('#wk-ai').innerHTML = BX.ai('7 ngày đang xem: truyện <b>' + nT + '/7</b> ngày, Reels <b>' + nR + '/7</b> ngày. ' + (em.length ? 'Còn trống: ' + em.map(function (x) { return '<b>' + dm(x.k) + '</b> (' + x.m.join(', ') + ')'; }).join(' · ') + '.' : 'Không còn suất trống.'));
        el.querySelectorAll('[data-w]').forEach(function (b) { var n = LP.off + +b.dataset.w; b.disabled = n < -14 || n > 7; });
        el.querySelector('#wk-dt').innerHTML = '';
        el.querySelectorAll('#wk .sl[data-k]').forEach(function (b) { b.onclick = function () { var x = IDX[b.dataset.k], on = b.classList.contains('on'); el.querySelectorAll('#wk .sl.on').forEach(function (y) { y.classList.remove('on'); }); el.querySelector('#wk-dt').innerHTML = on || !x ? '' : detailHtml(x.k, x.p); LP.mo = on ? '' : b.dataset.k; if (!on) b.classList.add('on'); }; if (LP.mo === b.dataset.k) b.click(); });
      }
      el.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { LP.off += +b.dataset.w; LP.mo = ''; week(); }; });
      week();
      RV.draw();
      BX.chart('g1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: [{ name: 'Truyện', type: 'bar', stack: 'a', barWidth: '50%', data: days.map(function (k) { return cnt(k, isTruyen); }), itemStyle: { color: C.ink } }, { name: 'Reels', type: 'bar', stack: 'a', data: days.map(function (k) { return cnt(k, function (p) { return p.l === 'reel'; }); }), itemStyle: { color: C.or } },
          { name: 'Group', type: 'bar', stack: 'a', data: days.map(function (k) { return grp[k] || 0; }), itemStyle: { color: C.sand } }, { name: 'Bị gỡ', type: 'bar', stack: 'a', data: days.map(function (k) { return rm[k] || 0; }), itemStyle: { color: C.bad, borderRadius: [5, 5, 0, 0] } }] });
      var last10 = vv.slice(-10).reverse();
      BX.chart('g2', { grid: { left: 96, right: 14, top: 8, bottom: 20 }, tooltip: { trigger: 'item' }, xAxis: Object.assign({ type: 'value' }, BX.ay), yAxis: Object.assign({ type: 'category', inverse: true, data: last10.map(function (x) { return (x.p.t || '').slice(0, 14) || dm(x.k); }) }, BX.ax),
        series: [{ type: 'bar', barWidth: '60%', data: last10.map(function (x) { return { value: x.p.v, name: dm(x.k) + ' · ' + (x.p.t || ''), itemStyle: { color: x.p.l === 'reel' ? C.or : C.ink, borderRadius: [0, 4, 4, 0] } }; }) }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Số liệu Page: số Meta trực tiếp + lịch sử theo kỳ (31/12/2026) ----------
     Mỗi 1 phút hỏi lại Meta khi tab đang mở; kỳ đang chọn (SP) giữ nguyên khi vẽ lại. Ngày cũ hơn 36 ngày lấy từ lịch sử máy chủ tự lưu. */
  var SP = { ky: '28', a: '', b: '', v: 'bai' }, SP_POLL = null;
  function addDay(k, n) { var d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return BX.key(d); }
  BX.tabs['so-lieu-page'] = function (el, BX) {
    var body = head(el, 'Số liệu Page'), up0 = el.querySelector('#b-up'), C = BX.C, at = location.hash, ops = null, live = null, busy = false, sig = '';
    var get = function (fresh) { return BX.api('pagelive', fresh ? { fresh: 1 } : null, { fast: false }); };
    clearInterval(SP_POLL);
    SP_POLL = setInterval(function () {
      if (location.hash !== at || !document.body.contains(body)) { clearInterval(SP_POLL); return; }
      if (document.hidden || busy || !ops) return;
      busy = true;
      get(1).then(function (d) {
        if (document.body.contains(body)) nhan(d);
      }).catch(function (e) { stamp(e.message); }).then(function () { busy = false; });
    }, 60000);
    var key = function (d) { return JSON.stringify([d.days, d.posts, d.uniq]); };
    /* có bản lưu: vẽ ngay rồi hỏi Meta ngầm; chưa có: chờ lượt tải đầu */
    var o0 = BX.saved('aiops'), l0 = BX.saved('pagelive');
    if (o0 && l0 && l0.ok) { ops = o0; live = l0; sig = key(live); draw(); up0.textContent = 'Số lúc ' + live.at + ' · đang lấy số mới…'; }
    busy = true;
    Promise.all([BX.api('aiops', null, { fast: false }), get(ops ? 1 : 0).catch(function (e) { return { ok: false, error: e.message }; })]).then(function (r) {
      if (!document.body.contains(body)) return;
      var doi = !ops || JSON.stringify(ops.metrics) !== JSON.stringify(r[0].metrics); ops = r[0];
      if (r[1].ok) nhan(r[1], doi); else if (live) { if (doi) draw(); stamp(r[1].error); } else draw(r[1].error);
    }).catch(function (e) { if (live) stamp(e.message); else fail(body, e); }).then(function () { busy = false; });

    /* nhận số mới: khác số đang hiện thì vẽ lại, giữ chỗ đang cuộn */
    function nhan(d, ep) {
      /* Meta trả thiếu chỉ số (vd chạm giới hạn gọi): giữ số cũ, không hiện thành 0 */
      if (BX.thieuSo(d) && live) { if (ep) draw(); stamp('Meta trả thiếu số'); return; }
      var moi = key(d), a = document.activeElement; live = d;
      if ((moi === sig && !ep) || (a && a.type === 'date' && body.contains(a))) { stamp(); return; }
      var tw = body.querySelector('.tw'), y1 = tw ? tw.scrollTop : 0, y2 = el.scrollTop;
      sig = moi; draw(); el.scrollTop = y2; tw = body.querySelector('.tw'); if (tw) tw.scrollTop = y1;
    }
    function stamp(err) { up0.textContent = err ? 'Chưa làm mới được (' + err + ')' + (live ? ' · số lúc ' + live.at : '') : live ? 'Trực tiếp từ Meta · ' + live.at + ' · tự làm mới mỗi phút' : 'Bot Đo lường cập nhật 21h mỗi ngày · ' + (ops.at || ''); }
    function draw(err) {
      var PV = BX.pageViews(ops, live), T = PV.today, MIN = PV.start < T ? PV.start : T, D = {}, posts = (live && live.posts || []).slice();
      var put = function (o, f) { Object.keys(o).forEach(function (k) { (D[k] = D[k] || {})[f] = o[k]; }); };
      put(PV.V, 'V'); put(pv(ops, 'Người xem (theo ngày)'), 'U'); put(pv(ops, 'Lượt xem video'), 'VD'); put(pv(ops, 'Theo dõi mới'), 'F'); put(pv(ops, 'Tương tác (BS)'), 'BS');
      /* tương tác chỉ lấy số trực tiếp: cột "Tương tác bài viết" trong Sheet là chỉ số khác, không cộng chung được */
      if (live) Object.keys(live.days || {}).forEach(function (k) { var d = live.days[k], o = D[k] = D[k] || {}; o.U = d.U; o.VD = d.VD; o.F = d.F; o.I = d.I; });
      var y = addDay(T, -1), KY = [['1', 'Hôm nay', T, T], ['7', '7 ngày', addDay(T, -7), y], ['28', '28 ngày', addDay(T, -28), y], ['thang', 'Tháng này', T.slice(0, 8) + '01', T], ['all', 'Từ khi mở Page', MIN, T]];
      var ky = KY.filter(function (x) { return x[0] === SP.ky; })[0]; if (ky) { SP.a = ky[2]; SP.b = ky[3]; }
      if (SP.a < MIN) SP.a = MIN;
      var ks = []; for (var k = SP.a; k <= SP.b && ks.length < 3660; k = addDay(k, 1)) ks.push(k);
      var N = ks.length, pa = addDay(SP.a, -N), pk = []; if (pa >= MIN) for (var q = pa; q < SP.a; q = addDay(q, 1)) pk.push(q);
      var val = function (x, f) { return D[x] && D[x][f] || 0; }, sum = function (l, f) { return l.reduce(function (s, x) { return s + val(x, f); }, 0); };
      /* bài đăng ghi theo giờ Việt Nam: từ 0h đến 15h ngày VN đã sang ngày mới còn Meta thì chưa, nên kỳ kết thúc hôm nay lấy cả ngày VN */
      var vn = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()), toi = SP.b === T && vn > T ? vn : SP.b;
      var ps = posts.filter(function (p) { return p.ngay >= SP.a && p.ngay <= toi; }).sort(function (a, b) { return (b.ngay + b.g).localeCompare(a.ngay + a.g); });
      var rl = ps.filter(function (p) { return p.l === 'reel'; }), im = ps.filter(function (p) { return p.l !== 'reel'; });
      var tb = function (a) { a = a.filter(function (p) { return p.v != null; }); return a.length ? a.reduce(function (s, p) { return s + p.v; }, 0) / a.length : 0; };
      var V = sum(ks, 'V'), V0 = sum(pk, 'V'), I = sum(ks, 'I'), dl = V0 ? (V / V0 - 1) * 100 : null, rng = N > 1 ? dm(SP.a) + '–' + dm(SP.b) : dm(SP.a);
      var uq = live && live.uniq && live.uniq[SP.ky === '28' ? 'u28' : SP.ky === '7' ? 'u7' : ''], uqv = uq && uq.days && uq.days[SP.b] != null ? uq.days[SP.b] : null;
      var bs = ks.filter(function (x) { return D[x] && D[x].BS != null; }), peak = ks.reduce(function (m, x) { return val(x, 'V') > val(m, 'V') ? x : m; }, ks[0]);
      var pks = toi > SP.b ? ks.concat(toi) : ks, coBai = {}; ps.forEach(function (p) { coBai[p.ngay] = 1; }); var trong = pks.filter(function (x) { return !coBai[x]; }).length;
      stamp(live ? '' : err);
      body.innerHTML = (live ? '' : BX.ai('Chưa lấy được số trực tiếp từ Meta' + (err ? ' (' + BX.esc(err) + ')' : '') + ' — đang hiện lượt xem bot lưu lúc 21h, chưa có số bài và tương tác.')) +
        '<div class="fbar pbar"><div class="chips noprint">' + KY.map(function (x) { return '<button data-ky="' + x[0] + '"' + (x[0] === SP.ky ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' +
        '<span class="rp"><span class="lb">Từ</span><input class="in" type="date" id="p-a" min="' + MIN + '" max="' + T + '" value="' + SP.a + '"><span class="lb">đến</span><input class="in" type="date" id="p-b" min="' + MIN + '" max="' + T + '" value="' + SP.b + '"></span>' +
        '<button class="btn or noprint" id="p-in"><i class="ti ti-file-export"></i>Xuất báo cáo PDF</button></div>' +
        '<div class="kp k5">' + BX.kpi({ label: '<i class="ti ti-target"></i> Tổng lượt xem Page', value: PV.total, target: BX.PAGE_KPI, unit: 'lượt', note: PV.note }) +
        BX.kcard({ icon: 'ti-eye', label: 'Lượt xem · ' + rng, value: BX.n(V), hl: 1, pill: SP.b === T ? 'gồm hôm nay, chưa hết ngày' : dl == null ? 'chưa có kỳ trước để so' : (dl >= 0 ? '▲ ' : '▼ ') + BX.n(Math.abs(dl)) + '% so với kỳ trước' }) +
        (uqv != null ? BX.kcard({ icon: 'ti-users', label: 'Người xem · ' + rng, value: BX.n(uqv), pill: 'không trùng' }) : BX.kcard({ icon: 'ti-users', label: 'Người xem TB/ngày', value: BX.n(sum(ks, 'U') / N), pill: rng })) +
        BX.kcard({ icon: 'ti-circle-check', label: 'Số bài đã đăng', value: live ? ps.length : '—', pill: live ? rl.length + ' Reels · ' + im.length + ' ảnh' : 'chưa có số trực tiếp' }) +
        BX.kcard({ icon: 'ti-heart', label: 'Tương tác', value: live ? BX.n(I) : '—', pill: bs.length ? 'Business Suite: ' + BX.n(sum(bs, 'BS')) + ', tới ' + dm(bs[bs.length - 1]) : 'Meta trực tiếp' }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt xem & người xem theo ngày', 'q1', V ? 'Đỉnh <b>' + dm(peak) + '</b> (' + BX.n(val(peak, 'V')) + ' lượt), bằng <b>' + BX.pct(val(peak, 'V'), V, 0) + '</b> lượt xem cả kỳ.' : 'Kỳ này chưa có lượt xem.', { size: 's', note: 'ngày theo giờ Meta' }) +
        BX.card('Số bài đã đăng theo ngày', 'q2', ps.length ? '<b>' + ps.length + '</b> bài trên Page' + (trong ? ', <b>' + trong + '</b> ngày không có bài.' : ', không sót ngày nào.') : 'Kỳ này chưa có bài.', { size: 's', note: 'cam: Reels · đen: ảnh' }) + '</div>' +
        '<div class="g11">' + BX.card('Tương tác theo ngày', 'q3', 'Tỉ lệ tương tác <b>' + BX.pct(I, V) + '</b> lượt xem (tốt khi ≥ 3%).', { size: 's', note: 'cảm xúc + bình luận + chia sẻ' }) +
        BX.card('Lượt xem TB mỗi bài', 'q4', tb(rl) && tb(im) ? 'Reels được xem gấp <b>' + BX.n(tb(rl) / tb(im), 1) + ' lần</b> bài ảnh.' : 'Chưa đủ 2 loại bài để so.', { size: 's', note: 'Reels và ảnh' }) + '</div>' +
        '<div class="cd"><h3>Lịch sử số liệu<div class="tg noprint" style="margin-left:auto"><button data-pv="bai"' + (SP.v === 'bai' ? ' class="on"' : '') + '>Theo bài</button><button data-pv="ngay"' + (SP.v === 'ngay' ? ' class="on"' : '') + '>Theo ngày</button></div></h3><div class="tw">' + (SP.v === 'bai' ? bBai() : bNgay()) + '</div>' +
        '<p class="src">Nguồn: Meta (Page Phố Remote BX). Chưa gồm bài đăng trong group và bài đang hẹn giờ.</p></div>';
      function bBai() {
        return '<table class="t"><thead><tr><th>Ngày</th><th>Giờ</th><th>Loại</th><th>Bài</th><th class="n">Lượt xem</th><th class="n">Cảm xúc</th><th class="n">Bình luận</th><th class="n">Chia sẻ</th></tr></thead><tbody>' + (ps.length ? ps.map(function (p) {
          var t = BX.esc(p.t || String(p.c || '').split('\n')[0].slice(0, 80) || 'Không có chữ');
          return '<tr><td>' + dm(p.ngay) + '</td><td>' + BX.esc(p.g) + '</td><td>' + (p.l === 'reel' ? 'Reels' : 'Ảnh') + '</td><td>' + (p.url ? '<a href="' + BX.url(p.url) + '" target="_blank" rel="noopener">' + t + '</a>' : t) + '</td><td class="n"><b>' + (p.v == null ? '—' : BX.n(p.v)) + '</b></td><td class="n">' + BX.n(p.r) + '</td><td class="n">' + BX.n(p.cm) + '</td><td class="n">' + BX.n(p.sh) + '</td></tr>';
        }).join('') : '<tr><td colspan="8" class="empty">Kỳ này chưa có bài.</td></tr>') + '</tbody></table>';
      }
      function bNgay() {
        return '<table class="t"><thead><tr><th>Ngày</th><th class="n">Lượt xem</th><th class="n">Người xem</th><th class="n">Lượt xem video</th><th class="n">Tương tác</th><th class="n">Theo dõi mới</th><th class="n">Số bài</th></tr></thead><tbody>' + pks.slice().reverse().map(function (x) {
          var o = D[x] || {}, s = function (f) { return '<td class="n">' + (o[f] == null ? '—' : BX.n(o[f])) + '</td>'; };
          return '<tr><td>' + dm(x) + '</td>' + s('V') + s('U') + s('VD') + s('I') + s('F') + '<td class="n">' + (live ? ps.filter(function (p) { return p.ngay === x; }).length : '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
      }
      body.querySelectorAll('[data-ky]').forEach(function (b) { b.onclick = function () { SP.ky = b.dataset.ky; draw(err); }; });
      body.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { SP.v = b.dataset.pv; draw(err); }; });
      [['p-a', 'a'], ['p-b', 'b']].forEach(function (x) {
        var i = body.querySelector('#' + x[0]);
        i.onchange = function () { if (!i.value || i.value < MIN || i.value > T) { draw(err); return; } SP.ky = ''; SP[x[1]] = i.value; if (SP.a > SP.b) SP[x[1] === 'a' ? 'b' : 'a'] = i.value; draw(err); };
      });
      body.querySelector('#p-in').onclick = function () { window.print(); };
      BX.clearCharts(); BX.animate(body);
      var X = function (l) { return Object.assign({ type: 'category', data: l.map(dm) }, BX.ax); }, Y = Object.assign({ type: 'value', minInterval: 1 }, BX.ay, { axisLabel: { color: C.mu, fontSize: 10, formatter: function (v) { return BX.n(v); } } }), sy = N === 1 ? 'circle' : 'none', col = function (f) { return ks.map(function (x) { return val(x, f); }); }, dem = function (l) { return pks.map(function (x) { return l.filter(function (p) { return p.ngay === x; }).length; }); };
      var G = { left: 44, right: 10, top: 26, bottom: 22 };
      BX.chart('q1', { grid: G, legend: { top: 0, right: 0, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: X(ks), yAxis: Y,
        series: [{ name: 'Lượt xem', type: 'line', smooth: 0.25, symbol: sy, symbolSize: 9, data: col('V'), itemStyle: { color: C.or }, lineStyle: { color: C.or, width: 2.4 }, areaStyle: { color: 'rgba(242,107,58,.14)' } }, { name: 'Người xem', type: 'line', smooth: 0.25, symbol: sy, symbolSize: 9, data: col('U'), itemStyle: { color: C.ink }, lineStyle: { color: C.ink, width: 2, type: 'dashed' } }] });
      BX.chart('q2', { grid: G, xAxis: X(pks), yAxis: Y, series: [{ name: 'Ảnh', type: 'bar', stack: 'a', barWidth: '55%', barMaxWidth: 26, data: dem(im), itemStyle: { color: C.ink } }, { name: 'Reels', type: 'bar', stack: 'a', data: dem(rl), itemStyle: { color: C.or } }] });
      BX.chart('q3', { grid: G, xAxis: X(ks), yAxis: Y, series: [{ name: 'Tương tác', type: 'bar', barWidth: '55%', barMaxWidth: 26, data: col('I'), itemStyle: { color: C.or2, borderRadius: [4, 4, 0, 0] } }] });
      BX.chart('q4', { grid: { left: 50, right: 50, top: 10, bottom: 22 }, tooltip: { trigger: 'item' }, xAxis: Y, yAxis: Object.assign({ type: 'category', data: ['Ảnh', 'Reels'] }, BX.ax),
        series: [{ type: 'bar', barWidth: 34, label: { show: true, position: 'right', color: C.ink, fontWeight: 600, formatter: function (p) { return BX.n(p.value); } }, data: [{ value: Math.round(tb(im)), itemStyle: { color: C.ink, borderRadius: [0, 5, 5, 0] } }, { value: Math.round(tb(rl)), itemStyle: { color: C.or, borderRadius: [0, 5, 5, 0] } }] }] });
    }
  };

  /* ---------- Lịch sử đăng bài group: từng bài bot đã đăng (Nhật ký đăng), lọc theo kỳ + trạng thái ---------- */
  var GP = { ky: '7', a: '', b: '', tt: '' }, GP_POLL = null;
  BX.tabs['lich-su-group'] = function (el, BX) {
    var body = head(el, 'Lịch sử group'), up0 = el.querySelector('#b-up'), C = BX.C, at = location.hash, posts = null, sig = '', busy = false;
    var TT = [['Đã đăng', 'up', C.or], ['Chờ duyệt', 'w', C.sand], ['Bị gỡ', 'dn', C.bad], ['Thất bại', '', C.ink]];
    var nhan = function (d) {
      if (!document.body.contains(body)) return;
      up0.textContent = 'Nhật ký bot · ' + (d.updated || '') + ' · tự làm mới mỗi phút';
      var a = document.activeElement, s = JSON.stringify(d.posts); if (s === sig || (a && a.type === 'date' && body.contains(a))) return;
      sig = s; posts = (d.posts || []).map(function (p) { var x = BX.dmy(p.thoiGian); return x ? Object.assign({ k: BX.key(x), g: String(p.thoiGian).slice(11, 16) }, p) : null; }).filter(Boolean).reverse();
      var tw = body.querySelector('.tw'), y1 = tw ? tw.scrollTop : 0, y2 = el.scrollTop; draw(); el.scrollTop = y2; tw = body.querySelector('.tw'); if (tw) tw.scrollTop = y1;
    };
    var load = function () { return BX.api('bot', { fresh: 1 }, { fast: false }).then(nhan); };
    clearInterval(GP_POLL);
    GP_POLL = setInterval(function () {
      if (location.hash !== at || !document.body.contains(body)) { clearInterval(GP_POLL); return; }
      if (document.hidden || busy) return;
      busy = true; load().catch(function (e) { up0.textContent = 'Chưa làm mới được (' + e.message + ')'; }).then(function () { busy = false; });
    }, 60000);
    /* có bản lưu: hiện ngay rồi tải bản mới ngầm */
    var cu = BX.saved('bot'); if (cu && cu.posts) { nhan(cu); up0.textContent = 'Nhật ký lúc ' + (cu.updated || '') + ' · đang lấy số mới…'; }
    busy = true; load().catch(function (e) { if (posts) up0.textContent = 'Chưa làm mới được (' + e.message + ')'; else fail(body, e); }).then(function () { busy = false; });

    function draw() {
      var T = BX.key(new Date()), MIN = posts.length ? posts.reduce(function (m, p) { return p.k < m ? p.k : m; }, T) : T;
      var KY = [['1', 'Hôm nay', T, T], ['7', '7 ngày', addDay(T, -6), T], ['28', '28 ngày', addDay(T, -27), T], ['thang', 'Tháng này', T.slice(0, 8) + '01', T], ['all', 'Tất cả', MIN, T]];
      var ky = KY.filter(function (x) { return x[0] === GP.ky; })[0]; if (ky) { GP.a = ky[2]; GP.b = ky[3]; } if (GP.a < MIN) GP.a = MIN;
      var ks = []; for (var k = GP.a; k <= GP.b && ks.length < 3660; k = addDay(k, 1)) ks.push(k);
      var ps = posts.filter(function (p) { return p.k >= GP.a && p.k <= GP.b; }), dem = function (t) { return ps.filter(function (p) { return p.trangThai === t; }).length; };
      var ok = dem('Đã đăng'), go = dem('Bị gỡ'), cho = dem('Chờ duyệt'), loi = dem('Thất bại'), list = GP.tt ? ps.filter(function (p) { return p.trangThai === GP.tt; }) : ps, nhom = {}; ps.forEach(function (p) { if (p.trangThai !== 'Thất bại') nhom[p.maGroup || p.tenGroup] = 1; });
      body.innerHTML = '<div class="fbar pbar"><div class="chips noprint">' + KY.map(function (x) { return '<button data-ky="' + x[0] + '"' + (x[0] === GP.ky ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' +
        '<span class="rp"><span class="lb">Từ</span><input class="in" type="date" id="p-a" min="' + MIN + '" max="' + T + '" value="' + GP.a + '"><span class="lb">đến</span><input class="in" type="date" id="p-b" min="' + MIN + '" max="' + T + '" value="' + GP.b + '"></span>' +
        '<button class="btn or noprint" id="p-in"><i class="ti ti-file-export"></i>Xuất báo cáo PDF</button></div>' +
        '<div class="kp k5">' + BX.kcard({ icon: 'ti-circle-check', label: 'Đã đăng', value: ok, hl: 1, pill: 'bài đang còn trong group' }) + BX.kcard({ icon: 'ti-users-group', label: 'Số group đã đăng', value: Object.keys(nhom).length, pill: 'không tính lượt lỗi' }) +
        BX.kcard({ icon: 'ti-clock', label: 'Chờ duyệt', value: cho, pill: 'admin group chưa duyệt' }) + BX.kcard({ icon: 'ti-x', label: 'Bị gỡ', value: go, pill: ok + go ? BX.pct(go, ok + go, 0) + ' số bài đã lên' : '', pc: go ? 'dn' : '' }) + BX.kcard({ icon: 'ti-alert-triangle', label: 'Đăng lỗi', value: loi, pill: 'bài chưa lên group' }) + '</div>' +
        BX.card('Bài đăng group theo ngày', 'h1', ps.length ? '<b>' + ps.length + '</b> lượt đăng: <b>' + ok + '</b> bài còn trong group' + (go ? ', <b>' + go + '</b> bài bị gỡ' : '') + (loi ? ', <b>' + loi + '</b> lượt lỗi' : '') + '.' : 'Kỳ này bot chưa đăng bài nào.', { size: 's', note: 'cam: đã đăng · be: chờ duyệt · đỏ: bị gỡ · đen: lỗi' }) +
        '<div class="cd"><h3>Lịch sử đăng bài<div class="chips noprint" style="margin-left:auto">' + [['', 'Tất cả', ps.length]].concat(TT.map(function (t) { return [t[0], t[0] === 'Thất bại' ? 'Đăng lỗi' : t[0], dem(t[0])]; })).map(function (x) { return '<button data-tt="' + x[0] + '"' + (x[0] === GP.tt ? ' class="on"' : '') + '>' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div></h3>' +
        '<div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Giờ</th><th>Group</th><th>Mẫu bài</th><th>Trạng thái</th><th class="n">Bình luận</th><th>Link bài</th></tr></thead><tbody>' + (list.length ? list.map(function (p) {
          var t = TT.filter(function (x) { return x[0] === p.trangThai; })[0] || ['', ''], co = /^https?:/i.test(p.linkBai || '');
          return '<tr><td>' + dm(p.k) + '</td><td>' + BX.esc(p.g) + '</td><td>' + BX.esc(p.tenGroup) + '</td><td>' + BX.esc(p.mau) + '</td><td><span class="pill ' + t[1] + '">' + BX.esc(p.trangThai === 'Thất bại' ? 'Đăng lỗi' : p.trangThai) + '</span></td><td class="n">' + (p.comment === '' || p.comment == null ? '—' : BX.esc(p.comment)) + '</td><td>' + (co ? '<a href="' + BX.url(p.linkBai) + '" target="_blank" rel="noopener">Xem bài</a>' : '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="7" class="empty">Không có bài nào.</td></tr>') + '</tbody></table></div><p class="src">Nguồn: nhật ký bot đăng group. Trạng thái và bình luận là số lần bot kiểm tra gần nhất.</p></div>';
      body.querySelectorAll('[data-ky]').forEach(function (b) { b.onclick = function () { GP.ky = b.dataset.ky; draw(); }; });
      body.querySelectorAll('[data-tt]').forEach(function (b) { b.onclick = function () { GP.tt = b.dataset.tt; var y = el.scrollTop; draw(); el.scrollTop = y; }; });
      [['p-a', 'a'], ['p-b', 'b']].forEach(function (x) { var i = body.querySelector('#' + x[0]); i.onchange = function () { if (!i.value || i.value < MIN || i.value > T) { draw(); return; } GP.ky = ''; GP[x[1]] = i.value; if (GP.a > GP.b) GP[x[1] === 'a' ? 'b' : 'a'] = i.value; draw(); }; });
      body.querySelector('#p-in').onclick = function () { window.print(); };
      BX.clearCharts();
      BX.chart('h1', { grid: { left: 34, right: 10, top: 14, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: ks.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: TT.map(function (t) { return { name: t[0] === 'Thất bại' ? 'Đăng lỗi' : t[0], type: 'bar', stack: 'a', barWidth: '50%', barMaxWidth: 30, itemStyle: { color: t[2] }, data: ks.map(function (x) { return ps.filter(function (p) { return p.k === x && p.trangThai === t[0]; }).length; }) }; }) });
    }
  };

  /* ---------- Sức khoẻ hệ thống (giám sát tác vụ, admin tạm dừng / chạy lại) ---------- */
  var SK_POLL = null;
  BX.tabs['suc-khoe'] = function (el, BX) {
    var body = head(el, 'Sức khoẻ hệ thống'), up0 = el.querySelector('#b-up'), co = false, cu = BX.saved('health'), at = location.hash, sig = '';
    function load() {
      BX.api('health', null, { fast: false }).then(ve).catch(function (e) { if (co) up0.textContent = 'Chưa làm mới được (' + e.message + ')'; else fail(body, e); });
    }
    function ve(h) {
        if (!document.body.contains(body)) return;
        co = true; up0.textContent = 'Kiểm tra lúc ' + (h.checkedAt || '') + ' · mỗi ' + (h.every || '?') + ' phút';
        var s = JSON.stringify([h.jobs, h.log]); if (s === sig) return; sig = s;
        var J = h.jobs || [], bad = J.filter(function (j) { return j.status !== 'run'; });
        body.innerHTML = (bad.length ? BX.ai('<b>' + bad.length + ' tác vụ đang dừng/lỗi</b>: ' + bad.map(function (j) { return BX.esc(j.name) + (j.err ? ' — ' + BX.esc(j.err) : ''); }).join(' · ')) : BX.ai('Tất cả ' + J.length + ' tác vụ đang chạy bình thường.')) +
          '<div class="cd"><h3>Tác vụ được giám sát' + (BX.role === 'admin' ? '<small><button class="btn ghost" data-a="guardCheckNow">Kiểm tra ngay</button></small>' : '') + '</h3><table class="t"><thead><tr><th>Tác vụ</th><th>Trạng thái</th><th>Lần chạy gần nhất</th><th>Kiểm tra</th><th></th></tr></thead><tbody>' +
          J.map(function (j) { var ok = j.status === 'run'; return '<tr><td><b>' + BX.esc(j.name) + '</b><br><small style="color:#8C847B">' + BX.esc(j.sub || '') + '</small></td><td><span class="st ' + (ok ? '' : 'bad') + '">' + (ok ? 'Đang chạy' : j.status === 'stop' ? 'Đã dừng' : 'Có lỗi') + '</span>' + (j.err ? '<br><small style="color:#C8362A">' + BX.esc(j.err) + '</small>' : '') + '</td><td>' + BX.esc(j.last || '—') + '</td><td>' + BX.esc(j.check || '') + (j.note ? '<br><small>' + BX.esc(j.note) + '</small>' : '') + '</td>' +
            '<td>' + (BX.role === 'admin' && j.canPause ? '<button class="btn ghost" data-a="' + (ok ? 'guardPause' : 'guardResume') + '" data-id="' + BX.esc(j.id) + '">' + (ok ? 'Tạm dừng' : 'Chạy lại') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          ((h.log || []).length ? '<div class="cd"><h3>Sự kiện gần đây</h3><table class="t"><tbody>' + h.log.map(function (l) { return '<tr><td>' + BX.esc(l.at || '') + '</td><td>' + BX.esc(l.msg || l.text || l.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
        body.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { b.disabled = true; BX.post({ action: b.dataset.a, job: b.dataset.id }).then(function () { BX.toast('Đã thực hiện.'); sig = ''; load(); }).catch(function (e) { BX.toast('Lỗi: ' + e.message); b.disabled = false; }); }; });
    }
    if (cu && cu.jobs) ve(cu);
    load();
    clearInterval(SK_POLL);
    SK_POLL = setInterval(function () { if (location.hash !== at || !document.body.contains(body)) { clearInterval(SK_POLL); return; } if (!document.hidden) load(); }, 60000);
  };
})();
