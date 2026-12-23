/* Bot tuyển dụng: Tổng quan · Đội AI · Bot đăng bài · Số liệu Page (KPI 100k view cộng dồn) · Sức khoẻ hệ thống.
   Nguồn: action=aiops (Sheet AI Ops), action=bot (bot đăng group), action=health (giám sát tác vụ). */
(function () {
  'use strict';
  var BAD = /lỗi|loi|fail|thất bại|error|dừng/i;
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
    var body = head(el, 'Bot tuyển dụng · Tổng quan', BX), up0 = el.querySelector('#b-up'), C = BX.C;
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
        '<div class="g2">' + BX.card('Lượt chạy bot theo ngày', 'o1', errN ? 'Có <b>' + errN + '</b> lượt lỗi trong 14 ngày — xem Nhật ký ở tab Đội AI.' : 'Không có lượt lỗi trong 14 ngày.', { note: 'đỏ: lỗi' }) +
        BX.card('Bot chạy nhiều nhất', 'o2', bk.length ? '<b>' + BX.esc(names[bk[0]] || bk[0]) + '</b> chạy nhiều nhất (' + byBot[bk[0]] + ' lượt gần đây).' : 'Chưa có nhật ký.') + '</div>';
      BX.chart('o1', { grid: { left: 30, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay),
        series: [{ name: 'Thành công', type: 'bar', stack: 'a', barWidth: '50%', data: days.map(function (d) { return cnt[d] - err[d]; }), itemStyle: { color: C.or } }, { name: 'Lỗi', type: 'bar', stack: 'a', data: days.map(function (d) { return err[d]; }), itemStyle: { color: C.bad, borderRadius: [5, 5, 0, 0] } }] });
      BX.chart('o2', { tooltip: { trigger: 'item' }, legend: { type: 'scroll', bottom: 0, textStyle: { color: C.mu, fontSize: 11 } }, series: [{ type: 'pie', radius: ['42%', '66%'], center: ['50%', '45%'], padAngle: 2, itemStyle: { borderRadius: 5 }, label: { show: false }, data: bk.slice(0, 6).map(function (k, i) { return { name: names[k] || k, value: byBot[k], itemStyle: { color: [C.or, C.ink, C.or2, C.gr, C.sand, C.or3][i] } }; }) }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Đội AI: bảng phân công + hạn mức + nhật ký ---------- */
  BX.tabs['doi-ai'] = function (el, BX) {
    var body = head(el, 'Đội AI', BX), up0 = el.querySelector('#b-up');
    /* số CV chờ chấm: lỗi cũ của AI chấm CV không còn đúng khi mọi CV đã chấm xong; không lấy được thì giữ nguyên báo lỗi */
    Promise.all([BX.api('aiops'), BX.api('cvai').catch(function () { return {}; })]).then(function (rs) {
      var ops = rs[0], cvDone = rs[1].pending === 0, reg = ops.registry || [], q = {}; (ops.quota || []).forEach(function (x) { q[x.id] = Math.max(q[x.id] || 0, +x.dung || 0); });
      /* trạng thái thật: lần chạy gần nhất trong nhật ký bị lỗi thì báo lỗi, không ghi "Tự động" */
      var lastRun = {}; (ops.log || []).forEach(function (l) { var m = String(l.luc || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(\d{1,2}:\d{2})?/); if (!m) return; var k = m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0') + (m[4] || '00:00').padStart(5, '0'); if (!lastRun[l.id] || k > lastRun[l.id].k) lastRun[l.id] = { k: k, l: l }; });
      up0.textContent = 'Sửa phân công ở agents.yaml · ' + (ops.at || '');
      var ph = {}; reg.forEach(function (a) { (ph[a.phong] = ph[a.phong] || []).push(a); });
      body.innerHTML = Object.keys(ph).map(function (p) {
        return '<div class="cd"><h3>Phòng ' + BX.esc(p) + '<small>' + ph[p].length + ' bot</small></h3><div class="tw"><table class="t"><thead><tr><th>Bot</th><th>Trạng thái</th><th>Chạy ở</th><th>Model</th><th>Lịch</th><th>Đầu vào → Đầu ra</th><th>Hạn mức hôm nay</th></tr></thead><tbody>' +
          ph[p].map(function (a) { var t = TT[a.trangThai] || [a.trangThai, 'off'], lr = lastRun[a.id]; if (a.trangThai === 'dang-chay' && lr && BAD.test(lr.l.ketQua) && !(a.id === 'cvai' && cvDone)) t = ['Lỗi ' + BX.esc(String(lr.l.luc).slice(0, 5)), 'bad']; var lim = +a.hanMuc || 0, used = q[a.id] || 0;
            return '<tr><td><b>' + BX.esc(a.ten) + '</b><br><small style="color:#8C847B">' + BX.esc(a.vaiTro) + '</small></td><td><span class="st ' + t[1] + '">' + t[0] + '</span></td><td>' + BX.esc(a.chayO) + '</td><td>' + BX.esc(a.model) + '</td><td>' + BX.esc(a.lich) + '</td><td>' + BX.esc(a.dauVao) + ' → ' + BX.esc(a.dauRa) + '</td>' +
              '<td>' + (lim ? '<div class="bar" style="width:90px"><i style="width:' + Math.min(100, used / lim * 100) + '%"></i></div>' + used + '/' + lim + ' ' + BX.esc(a.donVi) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      }).join('') + '<div class="cd"><h3>Nhật ký chạy<small>' + (ops.log || []).length + ' lượt gần nhất</small></h3><div class="tw" style="max-height:360px"><table class="t"><thead><tr><th>Lúc</th><th>Bot</th><th>Kết quả</th><th>Ghi chú</th></tr></thead><tbody>' +
        (ops.log || []).map(function (l) { var ok = !BAD.test(l.ketQua); return '<tr><td>' + BX.esc(l.luc) + '</td><td>' + BX.esc(l.id) + '</td><td><span class="pill ' + (ok ? 'up' : 'dn') + '">' + BX.esc(l.ketQua) + '</span></td><td>' + BX.esc(l.ghiChu) + (l.link ? ' · <a href="' + BX.url(l.link) + '" target="_blank" rel="noopener">mở</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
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
        '<div class="cd" style="margin-top:12px"><h3>Bảng Reels<small>20:00 mỗi ngày · Veo</small></h3><div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Giờ</th><th>Khung đầu</th><th>Chủ đề</th><th>Trạng thái</th><th class="n">Lượt xem</th><th class="n">Xem hết</th><th class="n">Cảm xúc</th><th class="n">Bình luận</th><th class="n">Chia sẻ</th></tr></thead><tbody>' + rows.concat(past).map(row).join('') + '</tbody></table></div>' +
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
  BX.tabs['bot-dang'] = function (el, BX) {
    var body = head(el, 'Bot đăng bài', BX, 1), up0 = el.querySelector('#b-up'), C = BX.C;
    Promise.all([BX.api('aiops'), BX.api('bot'), BX.api('pagelive', null, { noCache: true }).catch(function () { return null; })]).then(function (r) {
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
      var html = botCard({ icon: 'ti-brand-facebook', t: 'Lịch nội dung Page · Phố Remote BX', st: 'Theo lịch', p: 'Claude vẽ truyện Ghế đẩu (Gemini) + làm Reels (Veo) → hẹn giờ trên Business Suite. Bài đã đăng + lượt xem lấy trực tiếp từ Meta khi mở trang. Bấm vào ô để xem ảnh, caption.', fl: ['Truyện tranh: <b>12:00</b> mỗi ngày', 'Reels: <b>20:00</b> mỗi ngày', 'Nguồn: <b>' + (live && live.ok ? 'Meta trực tiếp' : 'bot Đo lường 21h') + '</b>', 'Bot 19h cũ: <b>đã tắt</b>'], nl: 'Bài tới', nv: up.length ? BX.esc(up[0].p.g + ' ' + dm(up[0].k)) : '—', ns: up.length ? (up[0].p.l === 'reel' ? 'Reels' : 'Truyện') + (up[0].p.t ? ' · ' + BX.esc(up[0].p.t.slice(0, 28)) : '') : 'chưa có bài hẹn' }) +
        '<div style="margin-top:12px">' + botCard({ icon: 'ti-users-group', t: 'Bot đăng bài group', st: cfg.TRANG_THAI !== 'BẬT' ? 'Đang tắt' : gErr ? 'Có lỗi' : 'Tự động', cls: cfg.TRANG_THAI !== 'BẬT' ? 'off' : gErr ? 'bad' : '', p: 'Claude dùng Chrome trên Mac, đăng tin tuyển CTV bằng Page vào group Marketing / Booking KOC, ghi link bài vào Nhật ký.', fl: ['Khung giờ: <b>' + BX.esc(cfg.KHUNG_GIO || '') + '</b>', '<b>' + BX.esc(cfg.SO_BAI_MOI_NGAY || '') + '</b> bài/đợt', 'Tối đa <b>' + BX.esc(cfg.MAX_BAI_GROUP_TUAN || '') + '</b> bài/group/tuần', 'Cần: <b>Mac + Chrome mở</b>'], nl: 'Đợt gần nhất', nv: BX.esc((lastRun.batDau || '—').slice(0, 16)), ns: 'đã đăng ' + (+lastRun.daDang || 0) + '/' + (+lastRun.keHoach || 0) + (+lastRun.choDuyet ? ' · ' + (+lastRun.choDuyet) + ' chờ duyệt' : '') + (+lastRun.loi ? ' · ' + (+lastRun.loi) + ' lỗi' : '') }) + '</div>';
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
      var off = 0, IDX = {};
      function week() {
        var ks = []; for (var i = 0; i < 7; i++) { var d = new Date(); d.setDate(d.getDate() + off + i); ks.push({ k: BX.key(d), d: d }); }
        el.querySelector('#wk-lb').textContent = dm(ks[0].k) + ' – ' + dm(ks[6].k);
        el.querySelector('#wk').innerHTML = ks.map(function (x) {
          var a = (L[x.k] || []).slice().sort(function (p, q) { return p.g.localeCompare(q.g); }), fut = x.k >= today, m = miss(x.k); a.forEach(function (p, i) { p._k = x.k + '#' + i; IDX[p._k] = { k: x.k, p: p }; });
          return '<div class="dy' + (x.k === today ? ' td' : '') + '"><b>' + WD[x.d.getDay()] + ' <small>' + dm(x.k) + '</small></b>' + a.map(slotHtml).join('') +
            m.map(function (s) { return fut ? '<div class="sl em">Trống · ' + s + '</div>' : '<div class="sl em off">Không đăng · ' + s.split(' ')[0] + '</div>'; }).join('') + '</div>';
        }).join('');
        var em = ks.filter(function (x) { return x.k >= today; }).map(function (x) { return { k: x.k, m: miss(x.k) }; }).filter(function (x) { return x.m.length; });
        var nT = ks.filter(function (x) { return (L[x.k] || []).some(isTruyen); }).length, nR = ks.filter(function (x) { return (L[x.k] || []).some(function (p) { return p.l === 'reel'; }); }).length;
        el.querySelector('#wk-ai').innerHTML = BX.ai('7 ngày đang xem: truyện <b>' + nT + '/7</b> ngày, Reels <b>' + nR + '/7</b> ngày. ' + (em.length ? 'Còn trống: ' + em.map(function (x) { return '<b>' + dm(x.k) + '</b> (' + x.m.join(', ') + ')'; }).join(' · ') + '.' : 'Không còn suất trống.'));
        el.querySelectorAll('[data-w]').forEach(function (b) { var n = off + +b.dataset.w; b.disabled = n < -14 || n > 7; });
        el.querySelector('#wk-dt').innerHTML = '';
        el.querySelectorAll('#wk .sl[data-k]').forEach(function (b) { b.onclick = function () { var x = IDX[b.dataset.k], on = b.classList.contains('on'); el.querySelectorAll('#wk .sl.on').forEach(function (y) { y.classList.remove('on'); }); el.querySelector('#wk-dt').innerHTML = on || !x ? '' : detailHtml(x.k, x.p); if (!on) b.classList.add('on'); }; });
      }
      el.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { off += +b.dataset.w; week(); }; });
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

  /* ---------- Số liệu Page (bot Đo lường 21h) ---------- */
  BX.tabs['so-lieu-page'] = function (el, BX) {
    var body = head(el, 'Bot đăng bài', BX, 1), up0 = el.querySelector('#b-up'), C = BX.C;
    Promise.all([BX.api('aiops'), BX.api('pagelive', null, { noCache: true }).catch(function () { return null; })]).then(function (r) {
      var ops = r[0], live = r[1] && r[1].ok ? r[1] : null;
      var PV = BX.pageViews(ops, live), V = PV.V, U = pv(ops, 'Người xem (theo ngày)'), I = live ? {} : pv(ops, 'Tương tác bài viết'), VD = pv(ops, 'Lượt xem video'), FL = pv(ops, 'Theo dõi mới'), U28 = pv(ops, 'Người xem 28 ngày'), BSI = pv(ops, 'Tương tác (BS)');
      /* số Meta trực tiếp đè lên số bot đã lưu cho các ngày Meta trả về (36 ngày gần nhất) */
      if (live) Object.keys(live.days || {}).forEach(function (k) { var d = live.days[k]; U[k] = d.U; I[k] = d.I; VD[k] = d.VD; FL[k] = d.F; });
      /* ngày số liệu = ngày giờ Mỹ (như Meta Business Suite); "28 ngày qua" kết thúc hôm qua theo giờ Mỹ */
      var la = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), y = new Date(la + 'T12:00:00'); y.setDate(y.getDate() - 1);
      var d28 = []; for (var i = 27; i >= 0; i--) { var t = new Date(y); t.setDate(t.getDate() - i); d28.push(BX.key(t)); }
      var days = lastDays(30);
      var sum = function (o, f) { return Object.keys(o).filter(f).reduce(function (a, k) { return a + (Number(o[k]) || 0); }, 0); };
      var in28 = function (k) { return d28.indexOf(k) > -1; };
      var v28 = sum(V, in28), i28 = sum(I, in28), vd30 = sum(VD, function (k) { return days.indexOf(k) > -1; }), f28 = sum(FL, in28), bsK = Object.keys(BSI).filter(in28), bs28 = sum(BSI, in28), bsTo = bsK.sort().slice(-1)[0];
      var lu = live && live.uniq && live.uniq.u28, u28 = lu && lu.days && lu.days[d28[27]] != null ? lu.days[d28[27]] : U28[d28[27]];
      var vals = days.map(function (k) { return V[k] || 0; }), peak = vals.indexOf(Math.max.apply(null, vals)), withVideo = days.filter(function (k) { return VD[k] > 0; }), noVideo = days.filter(function (k) { return !VD[k] && V[k]; });
      var avg = function (a) { return a.length ? a.reduce(function (x, k) { return x + (V[k] || 0); }, 0) / a.length : 0; }, ratio = avg(noVideo) ? avg(withVideo) / avg(noVideo) : 0;
      var miss = days.filter(function (k) { return !(k in V); });
      up0.textContent = live ? 'Số liệu Meta trực tiếp · ' + live.at + ' (làm mới mỗi 5 phút)' : 'Bot Đo lường cập nhật 21h mỗi ngày · ' + (ops.at || '');
      var rng = dm(d28[0]) + '–' + dm(d28[27]);
      body.innerHTML = (live ? '' : BX.ai('Chưa lấy được số trực tiếp từ Meta' + (r[1] && r[1].error ? ' (' + BX.esc(r[1].error) + ')' : '') + ' — đang hiện số bot lưu lúc 21h.')) +
        '<div class="kp">' + BX.kpi({ label: '<i class="ti ti-target"></i> Tổng lượt xem Page', value: PV.total, target: BX.PAGE_KPI, unit: 'lượt', note: PV.note }) +
        BX.kcard({ icon: 'ti-eye', label: 'Lượt xem 28 ngày', value: BX.n(v28), hl: 1, pill: rng }) + BX.kcard({ icon: 'ti-users', label: 'Người xem 28 ngày', value: u28 != null ? BX.n(u28) : '—', pill: 'không trùng · ' + rng }) +
        BX.kcard({ icon: 'ti-heart', label: 'Tương tác 28 ngày', value: bsK.length ? BX.n(bs28) : '—', pill: (bsK.length ? 'Business Suite, tới ' + dm(bsTo) : 'chưa có số Business Suite') + ' · realtime: ' + (live ? BX.n(i28) + ' cảm xúc, chưa gồm bình luận trong group' : 'chưa có') + ' · ' + f28 + ' theo dõi mới' }) + '</div>' +
        '<div class="g2">' + BX.card('Lượt xem & người xem theo ngày', 'q1', 'Đỉnh <b>' + dm(days[peak]) + '</b> (' + BX.n(vals[peak]) + ' lượt)' + (ratio > 1 ? '. Ngày có video xem gấp <b>' + BX.n(ratio, 1) + ' lần</b> ngày chỉ có ảnh — nên đăng Reels đều hơn' : '') + '.' + (miss.length ? ' Thiếu số liệu ' + miss.length + ' ngày.' : ''), { note: 'ngày theo giờ Meta' }) +
        BX.card('Tổng lượt xem từ khi mở Page', 'q2', 'Đang đạt <b>' + BX.pct(PV.total, BX.PAGE_KPI) + '</b> mốc ' + BX.n(BX.PAGE_KPI) + '. ' + PV.note, { note: 'đỏ: mốc ' + BX.n(BX.PAGE_KPI) }) + '</div>' +
        '<div class="g11">' + BX.card('Tương tác theo ngày', 'q3', 'Tỉ lệ tương tác 28 ngày ' + BX.pct(bsK.length ? bs28 : i28, v28) + ' (tốt khi ≥ 3%). Cột: số đầy đủ Business Suite (cập nhật 21h) · đường: cảm xúc realtime.', { size: 's', note: 'cột: Business Suite · đường: realtime' }) + BX.card('Lượt xem video', 'q4', vd30 ? BX.n(vd30) + ' lượt xem video trong 30 ngày.' : 'Chưa có lượt xem video trong 30 ngày.', { size: 's' }) + '</div>';
      BX.animate(body);
      BX.chart('q1', { grid: { left: 40, right: 10, top: 24, bottom: 22 }, legend: { top: 0, right: 100, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ name: 'Lượt xem', type: 'line', smooth: true, symbol: 'none', data: vals, itemStyle: { color: C.or }, lineStyle: { color: C.or, width: 2.4 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(242,107,58,.3)' }, { offset: 1, color: 'rgba(242,107,58,0)' }] } } },
          { name: 'Người xem', type: 'line', smooth: true, symbol: 'none', data: days.map(function (k) { return U[k] || 0; }), itemStyle: { color: C.ink }, lineStyle: { color: C.ink, width: 2, type: 'dashed' } }] });
      var ck = Object.keys(V).filter(function (k) { return k >= PV.start && k <= PV.today; }).sort(), acc = 0, cum = ck.map(function (k) { acc += V[k]; return acc; });
      BX.chart('q2', { grid: { left: 50, right: 10, top: 16, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: ck.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', max: BX.kmax(BX.PAGE_KPI) }, BX.ay),
        series: [{ name: 'Tổng lượt xem', type: 'line', smooth: true, symbol: 'none', data: cum, itemStyle: { color: C.or }, lineStyle: { color: C.or, width: 2.6 }, areaStyle: { color: 'rgba(242,107,58,.15)' }, markLine: { symbol: 'none', data: [{ yAxis: BX.PAGE_KPI }], lineStyle: { color: C.bad, type: 'dashed', width: 1.6 }, label: { show: false } } }] });
      BX.chart('q3', { grid: { left: 30, right: 10, top: 12, bottom: 22 }, tooltip: { trigger: 'axis' }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value', minInterval: 1 }, BX.ay), series: [{ name: 'Business Suite', type: 'bar', barWidth: '55%', data: days.map(function (k) { return k in BSI ? BSI[k] : null; }), itemStyle: { color: C.or2, borderRadius: [4, 4, 0, 0] } }, { name: 'Cảm xúc realtime', type: 'line', symbol: 'none', data: days.map(function (k) { return I[k] || 0; }), itemStyle: { color: C.ink }, lineStyle: { color: C.ink, width: 1.6 } }] });
      BX.chart('q4', { grid: { left: 30, right: 10, top: 12, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: days.map(dm) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay), series: [{ type: 'bar', barWidth: '55%', data: days.map(function (k) { return VD[k] || 0; }), itemStyle: { color: C.ink, borderRadius: [4, 4, 0, 0] } }] });
    }).catch(function (e) { fail(body, e); });
  };

  /* ---------- Sức khoẻ hệ thống (giám sát tác vụ, admin tạm dừng / chạy lại) ---------- */
  BX.tabs['suc-khoe'] = function (el, BX) {
    var body = head(el, 'Sức khoẻ hệ thống', BX), up0 = el.querySelector('#b-up');
    function load() {
      BX.api('health', null, { noCache: true }).then(function (h) {
        var J = h.jobs || [], bad = J.filter(function (j) { return j.status !== 'run'; });
        up0.textContent = 'Kiểm tra lúc ' + (h.checkedAt || '') + ' · mỗi ' + (h.every || '?') + ' phút';
        body.innerHTML = (bad.length ? BX.ai('<b>' + bad.length + ' tác vụ đang dừng/lỗi</b>: ' + bad.map(function (j) { return BX.esc(j.name) + (j.err ? ' — ' + BX.esc(j.err) : ''); }).join(' · ')) : BX.ai('Tất cả ' + J.length + ' tác vụ đang chạy bình thường.')) +
          '<div class="cd"><h3>Tác vụ được giám sát' + (BX.role === 'admin' ? '<small><button class="btn ghost" data-a="guardCheckNow">Kiểm tra ngay</button></small>' : '') + '</h3><table class="t"><thead><tr><th>Tác vụ</th><th>Trạng thái</th><th>Lần chạy gần nhất</th><th>Kiểm tra</th><th></th></tr></thead><tbody>' +
          J.map(function (j) { var ok = j.status === 'run'; return '<tr><td><b>' + BX.esc(j.name) + '</b><br><small style="color:#8C847B">' + BX.esc(j.sub || '') + '</small></td><td><span class="st ' + (ok ? '' : 'bad') + '">' + (ok ? 'Đang chạy' : j.status === 'stop' ? 'Đã dừng' : 'Có lỗi') + '</span>' + (j.err ? '<br><small style="color:#C8362A">' + BX.esc(j.err) + '</small>' : '') + '</td><td>' + BX.esc(j.last || '—') + '</td><td>' + BX.esc(j.check || '') + (j.note ? '<br><small>' + BX.esc(j.note) + '</small>' : '') + '</td>' +
            '<td>' + (BX.role === 'admin' && j.canPause ? '<button class="btn ghost" data-a="' + (ok ? 'guardPause' : 'guardResume') + '" data-id="' + BX.esc(j.id) + '">' + (ok ? 'Tạm dừng' : 'Chạy lại') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          ((h.log || []).length ? '<div class="cd"><h3>Sự kiện gần đây</h3><table class="t"><tbody>' + h.log.map(function (l) { return '<tr><td>' + BX.esc(l.at || '') + '</td><td>' + BX.esc(l.msg || l.text || l.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
        body.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { b.disabled = true; BX.post({ action: b.dataset.a, job: b.dataset.id }).then(function () { BX.toast('Đã thực hiện.'); load(); }).catch(function (e) { BX.toast('Lỗi: ' + e.message); b.disabled = false; }); }; });
      }).catch(function (e) { fail(body, e); });
    }
    load();
  };
})();
