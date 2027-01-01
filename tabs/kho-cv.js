/* Tuyển dụng nội bộ › Kho CV: nạp CV (tự đọc email/SĐT/giới tính từ CV) + Chấm CV theo JD.
   Ghi qua BX.post (máy chủ kiểm đăng nhập Google + quyền admin). */
(function () {
  'use strict';
  /* SRI: trình duyệt từ chối file thư viện nếu bị sửa trên CDN (worker pdf.js tự tải, không gắn được integrity) */
  var SRI = { 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js': 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e', 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js': 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG' };
  var LIB = { pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', worker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', zip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js' };
  var KL = { 'ĐẠT': ['Đạt', 'up', '#2E7D4F'], 'XEM TAY': ['Xem tay', 'w', '#A55A0A'], 'KHÔNG ĐẠT': ['Không đạt', 'dn', '#C8362A'] };
  var S = { sub: 'nap', files: [], vt: '', busy: false, st: '', result: '', ai: null, f: { vt: '', kl: '', q: '' }, sel: null, msg: '' };
  var libs = {};
  function load(src) { return libs[src] || (libs[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; if (SRI[src]) { s.integrity = SRI[src]; s.crossOrigin = 'anonymous'; } s.onload = res; s.onerror = function () { delete libs[src]; rej(new Error('Không tải được thư viện đọc CV')); }; document.head.appendChild(s); })); }
  function b64(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(file); }); }

  /* ---- đọc chữ CV trên trình duyệt (PDF, DOCX); thiếu thì nhờ máy chủ OCR ---- */
  function readPdf(file) {
    return load(LIB.pdf).then(function () { pdfjsLib.GlobalWorkerOptions.workerSrc = LIB.worker; return file.arrayBuffer(); }).then(function (buf) { return pdfjsLib.getDocument({ data: buf }).promise; }).then(function (pdf) {
      var links = [], jobs = [];
      for (var i = 1; i <= Math.min(pdf.numPages, 4); i++) jobs.push(pdf.getPage(i).then(function (pg) {
        return Promise.all([pg.getTextContent(), pg.getAnnotations().catch(function () { return []; })]).then(function (r) {
          r[1].forEach(function (a) { if (a.url) links.push(a.url); });
          var out = '', prev = null;
          r[0].items.forEach(function (it) { if (!it.str) return; var x = it.transform[4], y = it.transform[5]; if (prev) { if (Math.abs(y - prev.y) > 2) out += '\n'; else if (x - (prev.x + prev.w) > 1.5) out += ' '; } out += it.str; prev = { x: x, y: y, w: it.width || 0 }; if (it.hasEOL) { out += '\n'; prev = null; } });
          return out;
        });
      }));
      return Promise.all(jobs).then(function (a) { return { text: a.join('\n'), links: links }; });
    });
  }
  function readDocx(file) {
    return load(LIB.zip).then(function () { return file.arrayBuffer(); }).then(function (buf) { return JSZip.loadAsync(buf); }).then(function (z) {
      var names = Object.keys(z.files).filter(function (n) { return /^word\/(document|header\d*|footer\d*|footnotes)\.xml$/.test(n) || /^word\/_rels\/.*\.rels$/.test(n); });
      return Promise.all(names.map(function (n) { return z.file(n).async('string').then(function (x) { return { n: n, x: x }; }); })).then(function (parts) {
        var text = [], links = [];
        parts.forEach(function (p) {
          if (/\.rels$/.test(p.n)) { (p.x.match(/Target="[^"]+"/g) || []).forEach(function (t) { links.push(t.slice(8, -1).replace(/&amp;/g, '&')); }); return; }
          text.push(p.x.replace(/<w:tab\/>/g, ' ').replace(/<\/w:p>|<w:br\/>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
        });
        return { text: text.join('\n'), links: links };
      });
    });
  }
  function readLocal(file) { var n = String(file.name || '').toLowerCase(); if (/\.pdf$/.test(n) || /pdf/.test(file.type)) return readPdf(file); if (/\.docx$/.test(n)) return readDocx(file); return Promise.resolve({ text: '', links: [] }); }
  function readServer(file) { return b64(file).then(function (b) { return BX.post({ action: 'cvxOcr', fileName: file.name, mimeType: file.type || '', b64: b }); }).then(function (d) { return { text: d.text || '', links: [] }; }); }
  /* tách email / SĐT / giới tính từ chữ CV */
  function parse(text, links) {
    var o = {}, m; text = String(text || ''); links = links || [];
    var t = text.replace(/ /g, ' ').replace(/\s*[\[(]\s*(?:at|a còng)\s*[\])]\s*/gi, '@').replace(/\s*@\s*/g, '@').replace(/@([A-Za-z0-9\-]+)\s*(?:\.|\[dot\]|\(dot\))\s*([A-Za-z]{2,})\b/gi, '@$1.$2');
    var emRe = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}/g, ems = [];
    links.forEach(function (u) { var x = String(u).match(/^mailto:([^?]+)/i); if (x) ems.push({ v: decodeURIComponent(x[1]).trim(), s: 100 }); });
    while ((m = emRe.exec(t))) { var pre = t.slice(Math.max(0, m.index - 25), m.index).toLowerCase(); ems.push({ v: m[0].replace(/^[._\-]+|[._\-]+$/g, ''), s: (/mail|e-mail|liên hệ|contact/.test(pre) ? 20 : 0) - m.index / 1e6 }); }
    ems = ems.filter(function (x) { return !/\.(png|jpe?g|gif|pdf)$/i.test(x.v) && !/@(example|domain|email)\./i.test(x.v); });
    if (ems.length) { ems.sort(function (a, b) { return b.s - a.s; }); o.email = ems[0].v.toLowerCase(); }
    function norm(raw) { var d = String(raw).replace(/[^\d]/g, ''); if (/^840\d{9}$/.test(d)) d = d.slice(2); else if (/^84\d{9}$/.test(d)) d = '0' + d.slice(2); else if (/^[35789]\d{8}$/.test(d)) d = '0' + d; return (/^0[35789]\d{8}$/.test(d) || /^02\d{9}$/.test(d)) ? d : null; }
    var ph = [];
    links.forEach(function (u) { var x = String(u).match(/^(?:tel|callto|sms):(.+)$/i); if (x) { var n = norm(decodeURIComponent(x[1])); if (n) ph.push({ v: n, s: 100 }); } var z = String(u).match(/(?:zalo\.me|wa\.me)\/(\+?\d{9,12})/i); if (z) { var n2 = norm(z[1]); if (n2) ph.push({ v: n2, s: 60 }); } });
    var t2 = text.replace(/ /g, ' '), phRe = /(?:\+[ \t]?)?\(?\d[\d \t.\-()]{7,20}\d/g;
    while ((m = phRe.exec(t2))) {
      var raw = m[0], digits = raw.replace(/[^\d]/g, ''); if (digits.length < 9 || digits.length > 22) continue;
      var n = norm(raw); if (!n) { var parts = raw.split(/[ \t]+/); while (!n && parts.length > 1) { parts.pop(); n = norm(parts.join(' ')); } if (!n) continue; raw = parts.join(' '); }
      var p2 = t2.slice(Math.max(0, m.index - 30), m.index).toLowerCase(), post = t2.slice(m.index + raw.length, m.index + raw.length + 3);
      if (/\d/.test(post.charAt(0))) continue;
      var sc = /^0[35789]/.test(n) ? 10 : 0;
      if (/(công ty|cong ty|company|văn phòng|office|fax)/.test(p2)) sc -= 20;
      if (/(phone|mobile|tel|sđt|sdt|điện thoại|dien thoai|đt|liên hệ|hotline|zalo|di động|contact|số điện)/.test(p2)) sc += 30;
      if (/(cccd|cmnd|căn cước|mst|mã số thuế|stk|tài khoản|account|id)/.test(p2)) sc -= 50;
      if (/\d{1,2}\/\d{1,2}\/\d{4}/.test(raw)) sc -= 50;
      ph.push({ v: n, s: sc - m.index / 1e6 });
    }
    if (ph.length) { ph.sort(function (a, b) { return b.s - a.s; }); if (ph[0].s > -40) o.sdt = ph[0].v; }
    var g = text.match(/giới\s*tính\s*[:.\-|]*\s*(nam|nữ)(?![A-Za-zÀ-ỹ])/i) || text.match(/(?:gender|sex)\s*[:.\-|]*\s*(male|female)(?![A-Za-z])/i);
    if (g) { var v = g[1].toLowerCase(); o.gt = (v === 'nam' || v === 'male') ? 'Nam' : 'Nữ'; }
    return o;
  }
  function apply(f, o) { f.auto = f.auto || {}; ['email', 'sdt', 'gt'].forEach(function (k) { if (o[k] && !String(f[k] || '').trim()) { f[k] = o[k]; f.auto[k] = 1; } }); }
  function need(f) { return !String(f.email || '').trim() || !String(f.sdt || '').trim(); }
  function scan(f, redraw) {
    f.st = 'Đang đọc CV…'; redraw();
    readLocal(f.file).catch(function () { return { text: '', links: [] }; }).then(function (r) {
      f.text = String(r.text || ''); apply(f, parse(r.text, r.links));
      if (!need(f)) return '';
      f.st = 'CV dạng ảnh/scan — đang nhờ Google đọc chữ (5–15 giây)…'; redraw();
      return readServer(f.file).then(function (r2) { if (r2.text.length > f.text.length) f.text = r2.text; apply(f, parse(r2.text, [])); return need(f) ? 'CV không ghi đủ email/SĐT — nhập tay nếu có.' : ''; })
        .catch(function () { return 'Chưa đọc được tự động — nhập tay hoặc cứ nạp.'; });
    }).then(function (msg) { f.st = msg; redraw(); });
  }

  BX.tabs['kho-cv'] = function (el, BX) {
    el.innerHTML = '<div class="hd"><h1>Kho CV</h1><div class="tg"><button data-s="nap">Nạp CV</button><button data-s="ai">Chấm CV theo JD</button></div><div class="sp"></div></div><div id="k-body"></div>';
    el.querySelectorAll('[data-s]').forEach(function (b) { b.classList.toggle('on', b.dataset.s === S.sub); b.onclick = function () { S.sub = b.dataset.s; BX.rerender(); }; });
    var body = el.querySelector('#k-body');
    if (S.sub === 'ai') return ai(body, BX);
    BX.td().then(function (d) { nap(body, d.viTriList || [], BX); }).catch(function (e) { body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
  };

  function nap(body, viTri, BX) {
    body.innerHTML = '<div class="cd"><h3>Nạp hồ sơ ứng viên<small>file vào đúng thư mục vị trí trên Drive · thêm dòng vào file Tuyển dụng</small></h3>' +
      '<div class="fbar"><select class="in" id="k-vt"><option value="">— Chọn vị trí —</option>' + viTri.map(function (v) { return '<option' + (S.vt === v ? ' selected' : '') + '>' + BX.esc(v) + '</option>'; }).join('') + '</select>' +
      '<label class="btn ghost"><i class="ti ti-upload"></i>Chọn file CV<input type="file" id="k-f" multiple accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" hidden></label>' +
      '<button class="btn or" id="k-go" disabled><i class="ti ti-cloud-upload"></i>Nạp vào Tuyển dụng</button><span id="k-st" class="pill"></span></div>' +
      '<div id="k-list"></div></div><div id="k-res">' + S.result + '</div>';
    var vt = body.querySelector('#k-vt'), go = body.querySelector('#k-go');
    function valid() { go.disabled = S.busy || !(vt.value && S.files.length && S.files.every(function (f) { return String(f.hoTen).trim(); })); }
    function redraw() {
      body.querySelector('#k-list').innerHTML = S.files.length ? '<table class="t"><thead><tr><th>File</th><th>Họ tên</th><th>Email</th><th>Giới tính</th><th>SĐT</th><th></th></tr></thead><tbody>' + S.files.map(function (f, i) {
        var a = f.auto || {}, hl = function (k) { return a[k] ? ' style="border-color:#F26B3A" title="Tự điền từ CV — kiểm tra lại"' : ''; };
        return '<tr><td>' + BX.esc(f.file.name) + (f.st ? '<br><small style="color:#8C847B">' + BX.esc(f.st) + '</small>' : '') + '</td>' +
          '<td><input class="in" data-i="' + i + '" data-k="hoTen" value="' + BX.esc(f.hoTen) + '"></td><td><input class="in" data-i="' + i + '" data-k="email" value="' + BX.esc(f.email || '') + '"' + hl('email') + '></td>' +
          '<td><select class="in" data-i="' + i + '" data-k="gt"' + hl('gt') + '><option value="">—</option><option' + (f.gt === 'Nam' ? ' selected' : '') + '>Nam</option><option' + (f.gt === 'Nữ' ? ' selected' : '') + '>Nữ</option></select></td>' +
          '<td><input class="in" data-i="' + i + '" data-k="sdt" value="' + BX.esc(f.sdt || '') + '"' + hl('sdt') + '></td><td><button class="btn ghost" data-x="' + i + '"><i class="ti ti-x"></i></button></td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">Chưa chọn file. Tên ứng viên lấy sẵn từ tên file; email/SĐT tự đọc từ CV.</div>';
      valid();
    }
    body.querySelector('#k-list').addEventListener('input', function (e) { var t = e.target; if (t.dataset.i == null) return; var f = S.files[t.dataset.i]; f[t.dataset.k] = t.value; if (f.auto) delete f.auto[t.dataset.k]; valid(); });
    body.querySelector('#k-list').addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (b) { S.files.splice(+b.dataset.x, 1); redraw(); } });
    vt.onchange = function () { S.vt = vt.value; valid(); };
    /* trang tự vẽ lại giữa chừng (có số liệu mới) → việc đang chạy ghi vào màn hình hiện tại, không ghi vào bản cũ */
    S.paint = function () { var st = body.querySelector('#k-st'); st.textContent = S.st; st.className = 'pill' + (/^Lỗi/.test(S.st) ? ' dn' : ''); body.querySelector('#k-res').innerHTML = S.result; redraw(); };
    body.querySelector('#k-f').onchange = function (e) {
      [].forEach.call(e.target.files, function (file) { var f = { rid: 'cv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), file: file, hoTen: file.name.replace(/\.[^.]+$/, '') }; S.files.push(f); scan(f, function () { S.paint(); }); });
      e.target.value = ''; redraw();
    };
    go.onclick = function () {
      if (S.busy) return; S.busy = true; S.st = 'Đang tải lên…'; S.paint();
      Promise.all(S.files.map(function (f) { return b64(f.file).then(function (b) { return { rid: f.rid, hoTen: f.hoTen.trim(), email: String(f.email || '').trim(), gioiTinh: f.gt || '', sdt: String(f.sdt || '').trim(), fileName: f.file.name, mimeType: f.file.type || 'application/octet-stream', b64: b, text: f.text && f.text.length > 150 ? f.text.slice(0, 45000) : undefined }; }); }))
        .then(function (items) { return BX.post({ viTri: vt.value, items: items }); })
        .then(function (d) {
          /* CV nào đã ghi thì bỏ khỏi danh sách, CV lỗi giữ lại để bấm nạp lại */
          var loi = {}; (d.failed || []).forEach(function (x) { loi[x.rid] = x.error; });
          var gui = {}; d.added.forEach(function (a) { gui[a.rid] = 1; });
          S.files = S.files.filter(function (f) { if (loi[f.rid]) f.st = 'Chưa nạp được: ' + loi[f.rid]; return !gui[f.rid]; });
          S.st = S.files.length ? 'Lỗi: ' + S.files.length + ' CV chưa nạp, bấm nạp lại' : ''; S.busy = false;
          S.result = '<div class="cd"><h3><i class="ti ti-circle-check" style="color:#2E7D4F"></i> Đã nạp ' + d.added.length + ' CV</h3><table class="t"><thead><tr><th>Mã UV</th><th>Họ tên</th><th>Vị trí</th><th>CV</th></tr></thead><tbody>' +
            d.added.map(function (a) { return '<tr><td>' + BX.esc(a.maUV) + '</td><td>' + BX.esc(a.hoTen) + '</td><td>' + BX.esc(a.viTri) + '</td><td><a href="' + BX.url(a.url) + '" target="_blank" rel="noopener">Mở CV</a></td></tr>'; }).join('') + '</tbody></table></div>';
          S.paint(); BX.td(true);
        })
        .catch(function (e) { S.busy = false; S.st = 'Lỗi: ' + e.message; S.paint(); });
    };
    S.paint();
  }

  function ai(body, BX) {
    body.innerHTML = '<div class="load">Đang tải kết quả chấm CV…</div>';
    if (!S.running) BX.watch([['cvai']]);
    BX.api('cvai', S.fresh ? { fresh: 1 } : null, { cached: function (c) { S.ai = c; } }).then(function (d) { S.ai = d; S.fresh = false; draw(); })
      .catch(function (e) { if (S.ai) draw(); else body.innerHTML = '<div class="cd empty">' + BX.esc(e.message) + '</div>'; });
    function draw() {
      var D = S.ai, all = D.rows || [], cfg = D.config || {}, C = BX.C;
      var cnt = function (k) { return all.filter(function (r) { return r.kl === k; }).length; };
      var pass = all.filter(function (r) { return r.hr === 'SCAN CV PASS'; }), agree = pass.filter(function (r) { return r.kl === 'ĐẠT'; }).length;
      var vts = {}; all.forEach(function (r) { vts[r.viTri] = vts[r.viTri] || { d: 0, x: 0, k: 0 }; vts[r.viTri][r.kl === 'ĐẠT' ? 'd' : r.kl === 'XEM TAY' ? 'x' : 'k']++; });
      var vk = Object.keys(vts).sort(function (a, b) { var A = vts[a], B = vts[b]; return (B.d + B.x + B.k) - (A.d + A.x + A.k); });
      var worst = vk.filter(function (k) { var o = vts[k]; return o.d + o.x + o.k >= 10; }).sort(function (a, b) { var A = vts[a], B = vts[b]; return B.k / (B.d + B.x + B.k) - A.k / (A.d + A.x + A.k); })[0];
      body.innerHTML = '<div class="kp">' + BX.kcard({ icon: 'ti-sparkles', label: 'Đã chấm', value: BX.n(all.length), hl: 1, pill: D.pending ? D.pending + ' CV chờ chấm' : 'Không có CV chờ' }) +
        BX.kcard({ icon: 'ti-circle-check', label: 'Đạt', value: cnt('ĐẠT'), pill: '≥ ' + String(cfg.DAT || '').replace('.', ',') + ' điểm', pc: 'up' }) + BX.kcard({ icon: 'ti-eye', label: 'Xem tay', value: cnt('XEM TAY'), pc: 'w', pill: 'cần HR xem' }) +
        BX.kcard({ icon: 'ti-target', label: 'Khớp với HR', value: pass.length ? BX.pct(agree, pass.length, 0) : '—', pill: agree + '/' + pass.length + ' CV HR PASS được AI chấm Đạt' }) + '</div>' +
        '<div class="g11">' + BX.card('Kết luận AI theo vị trí', 'a1', worst ? 'Tỷ lệ <b>Không đạt</b> cao nhất ở <b>' + BX.esc(worst) + '</b> (' + BX.pct(vts[worst].k, vts[worst].d + vts[worst].x + vts[worst].k, 0) + ') — nguồn CV vị trí này chưa đúng yêu cầu JD.' : '') +
        BX.card('Phân bố điểm', 'a2', 'Bot <b>AI chấm CV</b> tự chấm CV mới mỗi giờ. Vùng giữa (Xem tay) là CV cần HR đọc lại.') + '</div>' +
        '<div class="cd"><div class="fbar"><select class="in" id="a-vt"><option value="">Tất cả vị trí</option>' + vk.map(function (v) { return '<option' + (S.f.vt === v ? ' selected' : '') + '>' + BX.esc(v) + '</option>'; }).join('') + '</select>' +
        '<div class="chips">' + [['', 'Tất cả'], ['ĐẠT', 'Đạt'], ['XEM TAY', 'Xem tay'], ['KHÔNG ĐẠT', 'Không đạt']].map(function (c) { return '<button data-kl="' + c[0] + '" class="' + (S.f.kl === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<input class="in" id="a-q" placeholder="Tìm mã / tên viết tắt" value="' + BX.esc(S.f.q) + '"><div class="sp" style="flex:1"></div>' +
        '<button class="btn or" id="a-run"' + (!D.pending || S.running ? ' disabled' : '') + '><i class="ti ti-sparkles"></i>' + (S.running ? 'Đang chấm…' : 'Chấm ngay (' + (D.pending || 0) + ')') + '</button></div>' +
        (S.msg ? BX.ai(BX.esc(S.msg)) : '') + '<div class="g2" style="margin-top:8px"><div class="tw" id="a-list"></div><div id="a-det"></div></div></div>';
      BX.chart('a1', { grid: { left: 140, right: 20, top: 24, bottom: 6 }, legend: { top: 0, right: 0, textStyle: { color: C.mu, fontSize: 11 } }, xAxis: { type: 'value', show: false }, yAxis: { type: 'category', inverse: true, data: vk, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: C.ink, width: 130, overflow: 'truncate' } },
        series: [['Đạt', 'd', C.ok], ['Xem tay', 'x', '#E0A84A'], ['Không đạt', 'k', C.bad]].map(function (s) { return { name: s[0], type: 'bar', stack: 'a', barWidth: 12, data: vk.map(function (k) { return vts[k][s[1]]; }), itemStyle: { color: s[2] } }; }) });
      var bins = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; all.forEach(function (r) { if (r.diem != null && r.diem !== '') bins[Math.min(9, Math.floor(+r.diem))]++; });
      BX.chart('a2', { grid: { left: 30, right: 10, top: 14, bottom: 22 }, xAxis: Object.assign({ type: 'category', data: bins.map(function (_, i) { return i + '–' + (i + 1); }) }, BX.ax), yAxis: Object.assign({ type: 'value' }, BX.ay),
        series: [{ type: 'bar', barWidth: '60%', data: bins.map(function (v, i) { return { value: v, itemStyle: { color: i >= (+cfg.DAT || 7) ? C.ok : i >= (+cfg.XEM_TAY || 5) ? '#E0A84A' : C.bad, borderRadius: [5, 5, 0, 0] } }; }) }] });
      function list() {
        var q = S.f.q.trim().toLowerCase(), rows = all.filter(function (r) { return (!S.f.vt || r.viTri === S.f.vt) && (!S.f.kl || r.kl === S.f.kl) && (!q || (r.ma + ' ' + String(r.ten || '')).toLowerCase().indexOf(q) > -1); }).sort(function (a, b) { return b.ma - a.ma; });
        if (!rows.some(function (r) { return r.ma === S.sel; })) S.sel = rows.length ? rows[0].ma : null;
        body.querySelector('#a-list').innerHTML = '<table class="t"><thead><tr><th>Mã</th><th>Ứng viên</th><th>Vị trí</th><th>Điểm</th><th>AI</th></tr></thead><tbody>' + rows.map(function (r) {
          var k = KL[r.kl] || [BX.esc(r.kl), '']; return '<tr data-ma="' + BX.esc(r.ma) + '" style="cursor:pointer' + (r.ma === S.sel ? ';background:#FFF6F1' : '') + '"><td>' + BX.esc(r.ma) + '</td><td>' + BX.esc(r.ten || '—') + '</td><td>' + BX.esc(r.viTri) + '</td><td>' + (r.diem == null ? '—' : BX.n(r.diem, 1)) + '</td><td><span class="pill ' + k[1] + '">' + k[0] + '</span></td></tr>';
        }).join('') + '</tbody></table>';
        detail(all.filter(function (r) { return r.ma === S.sel; })[0]);
      }
      function detail(r) {
        var el = body.querySelector('#a-det'); if (!r) { el.innerHTML = '<div class="empty">Chọn một CV.</div>'; return; }
        var jd = (D.map || {})[r.viTri], crit = (D.rubric || {})[jd] || [], det = r.det || {}, byId = {}, k = KL[r.kl] || [r.kl, ''];
        crit.forEach(function (c) { byId[c.id] = c; });
        var li = function (a) { return a && a.length ? '<ul style="margin:4px 0 0;padding-left:18px">' + a.map(function (x) { return '<li>' + BX.esc(x) + '</li>'; }).join('') + '</ul>' : '<div style="color:#8C847B">—</div>'; };
        var cr = (det.lt || []).map(function (x) { return '<div style="margin-top:6px"><b>' + BX.esc((byId[x[0]] || {}).t || 'Điều kiện #' + x[0]) + '</b> <span class="pill ' + (x[1] === 'Đạt' ? 'up' : x[1] === 'Không đạt' ? 'dn' : 'w') + '">' + BX.esc(x[1]) + '</span>' + (x[2] ? '<div style="color:#6E665E;font-style:italic">“' + BX.esc(x[2]) + '”</div>' : '') + '</div>'; }).join('') +
          (det.d || []).slice().sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { var c = byId[x[0]] || {}; return '<div style="margin-top:6px"><b>' + BX.esc(c.t || 'Tiêu chí #' + x[0]) + '</b>' + (c.w ? ' · ' + c.w + '%' : '') + ' · ' + x[1] + '/3' + (x[2] ? '<div style="color:#6E665E;font-style:italic">“' + BX.esc(x[2]) + '”</div>' : '') + '</div>'; }).join('');
        el.innerHTML = '<div class="cd" style="background:#F7F3EE"><h3>' + BX.esc(r.ten || '—') + '<small>Mã ' + BX.esc(r.ma) + ' · ' + BX.esc(r.ngay) + '</small></h3>' +
          '<div style="display:flex;gap:10px;align-items:center;margin:6px 0"><b style="font-size:28px">' + (r.diem == null ? '—' : BX.n(r.diem, 1)) + '</b><span class="pill ' + k[1] + '">' + k[0] + '</span><small style="color:#8C847B">HR: ' + BX.esc(r.hr || 'chưa review') + '</small></div>' +
          '<b>Ưu điểm so với JD</b>' + li(det.uu) + '<b style="display:block;margin-top:8px">Còn thiếu</b>' + li(det.nh) + (cr ? '<b style="display:block;margin-top:8px">Theo tiêu chí</b>' + cr : '') +
          (det.gc ? BX.ai('<b>Cần xác minh:</b> ' + BX.esc(det.gc)) : '') + (r.fileId ? '<a class="btn ghost" style="margin-top:10px" href="https://drive.google.com/file/d/' + encodeURIComponent(r.fileId) + '/view" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Mở CV</a>' : '') + '</div>';
      }
      body.querySelector('#a-vt').onchange = function (e) { S.f.vt = e.target.value; list(); };
      body.querySelector('#a-q').oninput = function (e) { S.f.q = e.target.value; clearTimeout(S.qt); S.qt = setTimeout(list, 200); };
      body.querySelectorAll('[data-kl]').forEach(function (b) { b.onclick = function () { S.f.kl = b.dataset.kl; body.querySelectorAll('[data-kl]').forEach(function (x) { x.classList.toggle('on', x === b); }); list(); }; });
      body.querySelector('#a-list').onclick = function (e) { var tr = e.target.closest('[data-ma]'); if (tr) { S.sel = +tr.dataset.ma; list(); } };
      body.querySelector('#a-run').onclick = function () {
        S.running = true; S.msg = 'Đang chấm… (mỗi CV ~10 giây, tối đa 10 CV/lần)'; draw();
        BX.post({ action: 'cvaiRun', limit: 10 }).then(function (d) { S.msg = d.busy ? 'Đang có lượt chấm khác, thử lại sau ít phút.' : 'Đã chấm ' + (d.done || 0) + ' CV · còn ' + (d.left || 0) + ' CV chờ' + ((d.errors && d.errors.length) ? ' · lỗi: ' + d.errors.join('; ') : ''); })
          .catch(function (e) { S.msg = 'Lỗi: ' + e.message; }).then(function () { S.running = false; S.fresh = true; BX.rerender(); });
      };
      list();
    }
  }
})();
