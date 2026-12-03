/* ============================================================
   BigX HR — ctv-koc.js  (tab "CTV Booking KOC", mockup đã duyệt 22/10/2026)
   - CHỈ ĐỌC: gọi API_URL?action=ctv (Apps Script đọc file "Đăng ký CTV Booking KOC",
     có kiểm tra đăng nhập, tên viết tắt, không SĐT/Email). Không ghi gì về file.
   - KHÔNG sửa app.js / các module khác: chỉ chèn 1 mục menu + bọc go() cho tab mới.
   - Mọi số và câu đánh giá tự tính lại mỗi lần mở tab / đổi bộ lọc.
   ============================================================ */
(function(){
'use strict';
if(window.__ctvLoaded) return; window.__ctvLoaded=true;
var TAB='ctv-koc', LS='bigx_ctv_cache_v1';

/* ---------- 1. Menu: chèn mục mới ngay sau Kho CV ---------- */
try{
  var grp=null; NAV.forEach(function(g){ g.items.forEach(function(it){ if(it.id==='kho-cv') grp=g; }); });
  if(!grp) grp=NAV[1]||NAV[0];
  if(!grp.items.some(function(it){return it.id===TAB;})){
    var item={ id:TAB, label:'CTV Booking KOC', icon:'ti-user-plus', badge:'new',
      lead:'Theo dõi tuyển Cộng tác viên Booking KOC từ form đăng ký.', points:[] };
    var idx=grp.items.findIndex(function(it){return it.id==='kho-cv';});
    grp.items.splice(idx>=0?idx+1:grp.items.length,0,item);
    MAP[TAB]={item:item, group:grp};
  }
}catch(e){ console.warn('[ctv] nav',e); }

/* ---------- 2. Dữ liệu ---------- */
var S=window.__ctv={ loaded:false, loading:false, error:null, data:null, view:'ngay', f:{q:'',hr:'',lh:'',kn:''}, chart:null };
try{ var c0=JSON.parse(localStorage.getItem(LS)||'null'); if(c0&&c0.ok){ S.data=c0; S.loaded=true; } }catch(e){}
function load(){
  if(S.loading) return; S.loading=true; S.error=null; if(window.currentTab===TAB) stamp(); attempt(2);
}
/* [22/10] thử lại tối đa 2 lần: Apps Script đôi khi trả 404/lỗi khi đang bận (nhiều yêu cầu cùng lúc / khởi động nguội) */
function attempt(n){
  var url=API_URL+'?action=ctv';
  var p=window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'});
  p.then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
   .then(function(d){ if(!d||!d.ok) throw new Error((d&&(d.error||d.reason))||'API lỗi');
     var same=S.data && JSON.stringify(S.data.rows)===JSON.stringify(d.rows) && JSON.stringify(S.data.group||[])===JSON.stringify(d.group||[]); // [27/10] so cả sheet Theo dõi Group
     S.data=d; S.loaded=true; S.fresh=true; S.last=Date.now(); try{ localStorage.setItem(LS,JSON.stringify(d)); }catch(e){}
     S.loading=false; if(window.currentTab===TAB && !same) render(); else if(window.currentTab===TAB) stamp();
     if(window.currentTab==='bao-cao' && !same && window.go) try{ window.go('bao-cao'); }catch(e){} })
   .catch(function(e){
     if(n>0){ setTimeout(function(){ attempt(n-1); },1500); return; }
     S.loading=false; S.error=e.message||'Lỗi kết nối'; if(window.currentTab===TAB) render(); });
}

/* ---------- 3. Tiện ích ---------- */
function E(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function vn(x,d){ if(x==null||isNaN(x)) return '—'; return Number(x).toLocaleString('vi-VN',{minimumFractionDigits:d||0,maximumFractionDigits:d==null?1:d}); }
function pc(a,b){ return b?Math.round(a/b*100):0; }
function pd(s){ var m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); if(!m) return null; return new Date(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)); }
function d0(d){ return new Date(d.getFullYear(),d.getMonth(),d.getDate()); }
function dd(d){ return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); }
function low(s){ return String(s||'').toLowerCase().normalize('NFC').trim(); }

/* trạng thái — đọc theo chữ để không phụ thuộc chính xác danh sách dropdown */
function hrOf(r){ var v=low(r.hrReview);
  if(!v||/^chưa/.test(v)) return 'chua';
  if(/fail|không đạt|loại/.test(v)) return 'fail';
  if(/cân nhắc|xem lại|xem tay/.test(v)) return 'can';
  if(/pass|đạt/.test(v)) return 'pass';
  return 'khac'; }
function lhOf(r){ var v=low(r.lienHe);
  if(!v||/^chưa/.test(v)) return 'chua';
  if(/nhận ctv/.test(v)) return 'nhan';
  if(/từ chối/.test(v)) return 'tuchoi';
  if(/không phản hồi/.test(v)) return 'khongph';
  if(/loại/.test(v)) return 'loai'; // [30/10] "Loại" ở cột Trạng thái liên hệ → không còn tính là Đã liên hệ / không gửi thư mời
  return 'da'; }
var HRP={pass:['teal','PASS'],can:['clay','Cân nhắc'],fail:['rust','FAIL'],chua:['gray','Chưa review']};
var LHP={nhan:['teal','Nhận CTV'],da:['clay','Đã liên hệ'],tuchoi:['rust','Từ chối'],khongph:['rust','Không phản hồi'],loai:['rust','Loại'],chua:['gray','Chưa liên hệ']};
function pill(map,k,raw){ var p=map[k]; return '<span class="pill '+(p?p[0]:'gray')+'">'+E(p?(k==='khac'||k==='da'?(raw||p[1]):p[1]):(raw||'—'))+'</span>'; }

/* nhóm đáp án (câu chọn nhiều có dấu phẩy trong nhãn → so theo từ khoá, không tách dấu phẩy) */
var KN=[['Chưa có',/chưa có/i],['Dưới 6 tháng',/dưới 6/i],['6 tháng – 1 năm',/6 tháng\s*[–-]\s*1 năm/i],['Trên 1 năm',/trên 1 năm/i]];
var TEP=[['Nano',/nano/i],['Micro',/micro/i],['Mid-tier',/mid/i],['Macro',/macro/i]];
var MANG=[['Thời trang',/thời trang/i],['Mỹ phẩm',/mỹ phẩm|làm đẹp/i],['F&B',/f&b|đồ ăn|thức uống/i],['Mẹ & bé',/mẹ\s*&\s*bé|mẹ và bé/i],['Gia dụng',/gia dụng|đời sống/i],['Công nghệ',/công nghệ/i]];
var KOC=[['Dưới 10',/dưới 10/i],['10 – 30',/10\s*[–-]\s*30/i],['30 – 50',/30\s*[–-]\s*50/i],['Trên 50',/trên 50/i]];
function tags(s,list,other){ s=String(s||''); var out=[], rest=s;
  list.forEach(function(x){ if(x[1].test(s)){ out.push(x[0]); } });
  if(other){ list.forEach(function(x){ rest=rest.replace(new RegExp(x[1].source,'ig'),''); });
    rest=rest.replace(/\([^)]*\)/g,'').replace(/[–\-,;&]/g,' ').replace(/đồ ăn|thức uống|làm đẹp|đời sống|bé/ig,' ').trim();
    if(/[a-zà-ỹ]{2,}/i.test(rest)) out.push('Khác'); }
  return out; }
function one(s,list){ for(var i=0;i<list.length;i++) if(list[i][1].test(String(s||''))) return list[i][0]; return s?'Khác':''; }
function count(rows,fn,list){ var m={}; rows.forEach(function(r){ [].concat(fn(r)).forEach(function(k){ if(k) m[k]=(m[k]||0)+1; }); });
  var order=list.map(function(x){return x[0];}).concat(['Khác']);
  return order.filter(function(k){return m[k];}).map(function(k){return [k,m[k]];}).concat(Object.keys(m).filter(function(k){return order.indexOf(k)<0;}).map(function(k){return [k,m[k]];})); }

/* ---------- 4. Tính toán ---------- */
function calc(rows){
  var n=rows.length, rev=0, pass=0, can=0, fail=0, chua=0, nhan=0, lhAll=0, fPass=0, fLh=0, fNhan=0, gap=[], waits=[];
  var now=new Date();
  rows.forEach(function(r){ var h=hrOf(r), l=lhOf(r);
    if(h==='chua'){ chua++; var d=pd(r.ngay); if(d) waits.push((now-d)/864e5); } else rev++;
    if(h==='pass') pass++; if(h==='can') can++; if(h==='fail') fail++;
    if(l==='nhan') nhan++; if(l!=='chua') lhAll++;
    if(h==='pass'){ fPass++; if(l!=='chua') fLh++; } if(l==='nhan') fNhan++; // [CTV] Nhận CTV ghi nhận theo cột Liên hệ, không phụ thuộc HR Review
    var a=pd(r.ngay), b=pd(r.ngayLienHe); if(a&&b){ var g=(d0(b)-d0(a))/864e5; if(g>=0) gap.push(g); }
  });
  return { n:n, rev:rev, pass:pass, can:can, fail:fail, chua:chua, nhan:nhan, lhAll:lhAll,
    funnel:[['Đăng ký form',n],['HR đã review',rev],['PASS',fPass],['Đã liên hệ',fLh],['Nhận CTV',fNhan]],
    gapAvg: gap.length? gap.reduce(function(s,x){return s+x;},0)/gap.length : null,
    oldest: waits.length? Math.floor(Math.max.apply(null,waits)) : null };
}
function series(rows,view){
  var now=d0(new Date()), keys=[], m={};
  if(view==='ngay'){ for(var i=13;i>=0;i--){ var d=new Date(now); d.setDate(d.getDate()-i); var k=dd(d); keys.push(k); m[k]=0; }
    rows.forEach(function(r){ var d=pd(r.ngay); if(d){ var k=dd(d); if(k in m) m[k]++; } }); }
  else if(view==='tuan'){ var mon=new Date(now); mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
    for(var j=7;j>=0;j--){ var s=new Date(mon); s.setDate(s.getDate()-7*j); var k2=dd(s); keys.push(k2); m[k2]=0; }
    rows.forEach(function(r){ var d=pd(r.ngay); if(!d) return; d=d0(d); var s=new Date(d); s.setDate(s.getDate()-((s.getDay()+6)%7)); var k=dd(s); if(k in m) m[k]++; }); }
  else { for(var t=5;t>=0;t--){ var x=new Date(now.getFullYear(),now.getMonth()-t,1); var k3=String(x.getMonth()+1).padStart(2,'0')+'/'+x.getFullYear(); keys.push(k3); m[k3]=0; }
    rows.forEach(function(r){ var d=pd(r.ngay); if(!d) return; var k=String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear(); if(k in m) m[k]++; }); }
  return keys.map(function(k){ return [k,m[k]]; });
}

/* ---------- 5. Đánh giá tự động ---------- */
function ev(items){ if(!items.length) items=[['in','Chưa đủ dữ liệu để đánh giá.']];
  var col={er:'var(--rust)',wa:'var(--clay)',ok:'var(--teal-2)',in:'#2a72b5'};
  return '<div class="ctv-ev"><b>● ĐÁNH GIÁ TỰ ĐỘNG</b>'+items.map(function(x){ return '<div><span class="ctv-dot" style="background:'+col[x[0]]+'"></span>'+x[1]+'</div>'; }).join('')+'</div>'; }
function evFunnel(k){
  var it=[], f=k.funnel; if(!k.n) return ev([]);
  var worst=null; for(var i=1;i<f.length;i++){ if(!f[i-1][1]) continue; var lost=1-f[i][1]/f[i-1][1]; if(!worst||lost>worst.l) worst={l:lost,a:f[i-1][0],b:f[i][0]}; }
  if(worst && worst.l>0) it.push([worst.l>=.5?'er':'wa','Rớt mạnh nhất ở bước <b>'+E(worst.a)+' → '+E(worst.b)+'</b> (mất '+Math.round(worst.l*100)+'%).']);
  if(k.chua) it.push([k.oldest>=3?'er':'wa','<b>'+k.chua+'</b> đơn chưa review'+(k.oldest!=null?', đơn cũ nhất đã chờ <b>'+k.oldest+' ngày</b>':'')+'.']);
  else it.push(['ok','Đã review hết đơn đăng ký.']);
  if(k.nhan) it.push(['ok','Cứ khoảng <b>'+vn(k.n/k.nhan,1)+'</b> người đăng ký thì nhận được 1 CTV.']);
  if(k.gapAvg!=null) it.push([k.gapAvg>2?'wa':'ok','Từ lúc đăng ký đến ngày phỏng vấn trung bình <b>'+vn(k.gapAvg,1)+' ngày</b>.']);
  return ev(it);
}
function evSeries(sr,view){
  var tot=sr.reduce(function(s,x){return s+x[1];},0); if(!tot) return ev([['in','Chưa có đơn đăng ký nào trong khoảng này.']]);
  var lab={ngay:'ngày',tuan:'tuần bắt đầu',thang:'tháng'}[view], top=sr.slice().sort(function(a,b){return b[1]-a[1];})[0];
  var zero=sr.filter(function(x){return !x[1];}).map(function(x){return x[0];});
  var it=[['ok','Cao nhất '+lab+' <b>'+top[0]+'</b>: '+top[1]+' đơn.']];
  if(zero.length && zero.length<sr.length) it.push(['wa', zero.length+' '+(view==='thang'?'tháng':view==='tuan'?'tuần':'ngày')+' không có đơn'+(zero.length<=4?' ('+zero.join(', ')+')':'')+'.']);
  it.push(['in','Tổng '+tot+' đơn trong '+sr.length+' '+(view==='thang'?'tháng':view==='tuan'?'tuần':'ngày')+' gần nhất.']);
  return ev(it);
}

/* ---------- 6. Vẽ ---------- */
function css(){ if(document.getElementById('ctv-css')) return; var s=document.createElement('style'); s.id='ctv-css'; s.textContent=
'.ctv-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:14px}'+
'.ctv-card{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;min-width:0}'+
'.ctv-k .l{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.ctv-k .v{font-size:24px;font-weight:600;color:var(--ink);margin-top:4px}.ctv-k .d{font-size:11px;color:var(--faint);margin-top:2px}'+
'.ctv-g2{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-bottom:14px}.ctv-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}'+
'.ctv-h{font-family:var(--serif);font-size:16px;font-weight:600;color:var(--ink)}.ctv-s{font-size:11px;color:var(--faint);margin:2px 0 12px}'+
'.ctv-fun .lab{display:flex;justify-content:space-between;font-size:12px;color:var(--text);margin-bottom:3px}.ctv-fun .row{margin-bottom:9px}'+
'.ctv-fun .bar{height:16px;border-radius:4px;background:linear-gradient(90deg,#8db33a,#8db33a);min-width:3px;transition:width .8s cubic-bezier(.2,.8,.2,1)}.ctv-fun .dr{font-size:10.5px;color:var(--faint);margin-top:2px}'+
'.ctv-ev{margin-top:12px;border-top:1px solid var(--line);padding-top:9px;font-size:12px;line-height:1.75;color:var(--text)}.ctv-ev>b{display:block;font-size:10px;letter-spacing:.12em;color:#5f8a0e}'+
'.ctv-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:7px;vertical-align:1px}'+
'.ctv-hb .r{display:grid;grid-template-columns:96px 1fr 28px;gap:8px;align-items:center;font-size:11.5px;color:var(--text);margin-bottom:7px}'+
'.ctv-hb .t{height:9px;background:var(--paper-2);border-radius:4px;overflow:hidden}.ctv-hb .t i{display:block;height:100%;background:#8db33a;border-radius:4px}.ctv-hb .n{text-align:right;color:var(--muted)}'+
'.ctv-seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden;float:right}.ctv-seg button{background:none;border:none;color:var(--muted);font:inherit;font-size:11.5px;padding:4px 10px;cursor:pointer}.ctv-seg button.on{background:#8db33a;color:#161618}'+
'.ctv-empty{padding:16px;border:1px dashed var(--line);border-radius:var(--radius);color:var(--muted);font-size:13px;margin-bottom:14px}'+
'.ctv-lk{color:#5f8a0e;text-decoration:underline}'+
'.ctv-wk td,.ctv-wk th{text-align:center}'+
'.bt-hid{font-size:12px;color:var(--faint);border:1px dashed var(--line);border-radius:8px;padding:9px 12px;margin-bottom:14px}'+
'.bt-host td,.bt-host th{text-align:center!important}.bt-host td.ov{color:var(--rust)!important;font-weight:700;background:rgba(200,64,47,0.08)}.bt-host td.z{color:#555559!important}.bt-host tr.tt td{border-top:1px solid var(--muted)}.bt-host .nt{font-size:11px;color:var(--faint);margin-top:6px}'+
'.bt-ctvtodo{margin:0;padding-left:18px;font-size:13px;line-height:1.8}'+
'.ctv-sub{display:inline-flex;gap:6px;margin:0 0 14px}.ctv-sub button{background:none;border:1px solid var(--line);color:var(--muted);border-radius:7px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}.ctv-sub button.on{background:#8db33a;border-color:#5f8a0e;color:#161618}'+
'.inv-grid{display:grid;grid-template-columns:1.15fr 1fr;gap:14px}.inv-c{margin-bottom:14px}.inv-st{display:inline-flex;width:20px;height:20px;border-radius:50%;background:#8db33a;color:#161618;font-size:11px;align-items:center;justify-content:center;margin-right:8px;vertical-align:2px;font-family:inherit}'+
'.inv-l{display:block;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin:10px 0 5px}.inv-i{width:100%;box-sizing:border-box;background:var(--paper-2);border:1px solid var(--line);border-radius:7px;color:var(--ink);font:inherit;padding:8px 10px}.inv-ta{min-height:150px;resize:vertical;line-height:1.6}'+
'.inv-r3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}.inv-fx{border:1px dashed var(--line);border-radius:7px;padding:8px 10px;color:var(--muted)}.inv-scroll{max-height:340px;overflow:auto}'+
'.inv-chips{display:flex;flex-wrap:wrap;gap:8px}.inv-chip{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:20px;padding:5px 11px;font-size:12px;cursor:pointer;color:var(--text)}.inv-chip.on{border-color:#5f8a0e;background:rgba(141,179,58,0.12);color:var(--ink)}.inv-chip.fix{cursor:default}'+
'.inv-btns{display:flex;gap:10px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}.inv-b{border:1px solid var(--line);background:none;color:var(--text);border-radius:7px;padding:9px 16px;font:inherit;cursor:pointer}.inv-b.pri{background:#8db33a;border-color:#5f8a0e;color:#161618;font-weight:500}.inv-b[disabled]{opacity:.45;cursor:not-allowed}'+
'.inv-msg{margin-top:10px;font-size:12.5px;color:var(--text)}'+
'.inv-note{margin-top:12px;border:1px solid rgba(176,120,16,0.45);background:rgba(176,120,16,0.08);border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.7;color:var(--text)}.inv-note>b{color:#b07810}.inv-note.ok{border-color:var(--line);background:none;color:var(--faint)}'+
'.ctv-hero{display:grid;grid-template-columns:1fr 150px;gap:20px;align-items:center;margin-bottom:14px}.ctv-ring{width:140px;height:140px}'+
'.ctv-ml{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.ctv-big{font-size:46px;font-weight:700;color:var(--ink);line-height:1;margin-top:8px;letter-spacing:-.02em}.ctv-big small{font-size:20px;font-weight:500;color:var(--muted);letter-spacing:0}'+
'.ctv-bds{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 26px}.ctv-bd{font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:99px;white-space:nowrap}.ctv-bd.ok{background:rgba(46,129,82,0.14);color:var(--teal-2)}.ctv-bd.wa{background:rgba(176,120,16,0.16);color:#b07810}.ctv-bd.er{background:rgba(200,64,47,0.14);color:var(--rust)}.ctv-bd.in{background:rgba(141,179,58,0.14);color:#5f8a0e}'+
'.ctv-pbar{position:relative;height:18px;border-radius:6px;background:var(--paper-2);border:1px solid var(--line)}.ctv-pbar>i{display:block;height:100%;border-radius:6px;background:var(--teal-2);transition:width .8s cubic-bezier(.2,.8,.2,1)}.ctv-pbar>b{position:absolute;top:-7px;bottom:-7px;border-left:2px dashed var(--ink)}.ctv-pbar>b span{position:absolute;top:-17px;left:-50px;width:100px;text-align:center;font-size:10px;font-weight:500;color:var(--ink);white-space:nowrap}'+
'.ctv-lg{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;font-size:11.5px;color:var(--muted)}.ctv-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}'+
'.ctv-mb{position:relative;height:8px;border-radius:4px;background:var(--paper-2);min-width:90px}.ctv-mb i{position:absolute;left:0;top:0;bottom:0;border-radius:4px}.ctv-mb b{position:absolute;right:0;top:-3px;bottom:-3px;border-left:2px solid var(--ink)}'+
'.ctv-hbw .r{grid-template-columns:110px 1fr 76px}.ctv-hbw .n{white-space:nowrap}'+
'.ctv-fun2 .ctv-fr{display:grid;grid-template-columns:130px 1fr 110px;gap:10px;align-items:center;margin:8px 0;font-size:12.5px;color:var(--text)}.ctv-fr .t{height:16px;background:var(--paper-2);border-radius:4px;overflow:hidden}.ctv-fr .t i{display:block;height:100%;background:var(--teal-2);border-radius:4px}.ctv-fr em{font-style:normal;color:var(--faint);font-size:11px}'+
'.ctv-sep{display:flex;align-items:center;gap:10px;margin:22px 0 12px}.ctv-sep>b{font-family:var(--serif);font-size:17px;color:var(--ink);white-space:nowrap}.ctv-sep .ln{flex:1;border-top:1px solid var(--line)}'+
'.ctv-sbar{display:flex;border-radius:6px;overflow:hidden;background:var(--paper-2);border:1px solid var(--line)}.ctv-sbar i{display:block;height:100%}'+
'.ctv-mk{position:absolute;top:-7px;bottom:-7px;border-left:2px dashed var(--ink)}.ctv-mk span{position:absolute;top:-17px;left:-50px;width:100px;text-align:center;font-size:10px;font-weight:500;color:var(--ink);white-space:nowrap}'+
'.ctv-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}.ctv-day{border:1px solid var(--line);border-radius:9px;padding:8px 6px;text-align:center}.ctv-day.td{border-color:#5f8a0e;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.35)}.ctv-day .n{font-size:20px;font-weight:700;color:var(--ink);margin:2px 0 6px}.ctv-day .x{font-size:10px;color:var(--muted);margin-top:5px;line-height:1.35}'+
'@media(max-width:820px){.ctv-hero{grid-template-columns:1fr}.ctv-ring{margin:0 auto}.ctv-days{grid-template-columns:repeat(4,minmax(0,1fr))}}'+
'@media(max-width:900px){.inv-grid,.inv-r3{grid-template-columns:1fr}}'+
'@media(max-width:1100px){.ctv-g4{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:820px){.ctv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ctv-g2,.ctv-g4{grid-template-columns:1fr}}';
document.head.appendChild(s); }

function hb(title,sub,arr){ var mx=Math.max.apply(null,[1].concat(arr.map(function(x){return x[1];})));
  return '<div class="ctv-card ctv-hb"><div class="ctv-h">'+title+'</div><div class="ctv-s">'+sub+'</div>'+
   (arr.length?arr.map(function(x){ return '<div class="r"><span>'+E(x[0])+'</span><div class="t"><i style="width:'+Math.round(x[1]/mx*100)+'%"></i></div><span class="n">'+x[1]+'</span></div>'; }).join(''):'<div style="color:var(--faint);font-size:12px">Chưa có dữ liệu</div>')+'</div>'; }

function stamp(){ var up=document.getElementById('ctv-up'); if(up&&S.data) up.innerHTML=E('Đọc lúc '+S.data.updated)+(S.loading?' · đang làm mới…':S.error?' · <span style="color:var(--rust)">chưa làm mới được ('+E(S.error)+'), đang hiện bản lưu</span> · <a href="javascript:void(0)" class="ctv-lk" onclick="__ctvLoad()">thử lại</a>':''); }

function page(){
  css();
  if(!S.loaded){
    if(S.error) return '<div class="page-head"><div class="page-h1">Tuyển CTV Booking KOC</div></div><div class="ctv-empty" style="border-color:var(--rust);color:var(--rust)">Không tải được dữ liệu: '+E(S.error)+' · <a href="javascript:void(0)" onclick="__ctv.error=null;__ctvLoad()" class="ctv-lk">thử lại</a></div>';
    return '<div class="page-head"><div class="page-h1">Tuyển CTV Booking KOC</div></div><div class="ctv-empty">Đang đọc file đăng ký CTV…</div>';
  }
  var rows=S.data.rows||[], k=calc(rows), f=k.funnel;
  var h='<div class="page-head"><div class="page-h1">Tuyển CTV Booking KOC</div>'+
    '<div class="page-lead">Nguồn: form <b>Đăng ký CTV Booking KOC</b> (chỉ đọc). Tự cập nhật khi có người điền form hoặc HR cập nhật trạng thái trong file. Tên viết tắt, không hiện SĐT/Email. <span id="ctv-up" style="color:var(--faint)"></span></div></div>';
  h+=subTabs(); if(S.sub==='moi' && isAdmin()) return h+invPage(rows); // [27/10] tab con Gửi thư mời
  if(S.sub==='td') return h+tdPage(rows); // [28/10] tab con Tiến độ phỏng vấn
  if(!rows.length) h+='<div class="ctv-empty"><i class="ti ti-inbox"></i> Chưa có ai đăng ký qua form. Khi có đơn đầu tiên, số liệu sẽ tự hiện ở đây.</div>';
  h+='<div class="ctv-kpis">'+
    kpi('Đăng ký',k.n,'tổng số đơn')+
    kpi('Đã review',k.rev,(k.n?pc(k.rev,k.n)+'% · ':'')+'còn '+k.chua+' chờ')+
    kpi('PASS',k.pass,k.rev?pc(k.pass,k.rev)+'% số đã review':'—','var(--teal-2)')+
    kpi('Đã nhận CTV',k.nhan,k.n?pc(k.nhan,k.n)+'% số đăng ký':'—','#5f8a0e')+
    kpi('Ngày xử lý TB',k.gapAvg==null?'—':vn(k.gapAvg,1),'từ đăng ký → phỏng vấn')+'</div>';
  var top=f[0][1]||1;
  h+='<div class="ctv-g2"><div class="ctv-card"><div class="ctv-h">Phễu tuyển CTV</div><div class="ctv-s">Mỗi bước = số người đã qua bước trước</div><div class="ctv-fun">'+
    f.map(function(x,i){ return '<div class="row"><div class="lab"><span>'+x[0]+'</span><b>'+x[1]+'</b></div><div class="bar" style="width:'+(x[1]?Math.max(2,Math.round(x[1]/top*100)):0)+'%"></div>'+
      (i&&f[i-1][1]?'<div class="dr">↓ '+pc(x[1],f[i-1][1])+'% đi tiếp</div>':'')+'</div>'; }).join('')+'</div>'+evFunnel(k)+'</div>';
  var sr=series(rows,S.view);
  h+='<div class="ctv-card"><div class="ctv-seg">'+[['ngay','Ngày'],['tuan','Tuần'],['thang','Tháng']].map(function(o){ return '<button class="'+(S.view===o[0]?'on':'')+'" onclick="__ctvView(\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div>'+
    '<div class="ctv-h">Đăng ký theo '+{ngay:'ngày',tuan:'tuần',thang:'tháng'}[S.view]+'</div><div class="ctv-s">'+{ngay:'14 ngày gần nhất',tuan:'8 tuần gần nhất (tính từ thứ 2)',thang:'6 tháng gần nhất'}[S.view]+'</div>'+
    '<div id="ctv-chart" style="height:190px"></div>'+evSeries(sr,S.view)+'</div></div>';
  h+='<div class="ctv-card" style="margin-bottom:14px"><div class="ctv-h">Theo tuần</div><div class="ctv-s">Nhóm theo tuần đăng ký (thứ 2 → CN) · Tỉ lệ nhận = Nhận CTV / Đăng ký · Có KOC đầu & số ngày lấy từ sheet Theo dõi Group (Ngày có KOC đầu tiên − Ngày bắt đầu)</div><div class="table-wrap ctv-wk">'+weekTable(rows,null,'dt')+'</div></div>'; // [27/10]
  h+='<div class="ctv-g4">'+
    hb('Kinh nghiệm','Booking KOC/KOL',count(rows,function(r){return one(r.kinhNghiem,KN);},KN))+
    hb('Tệp KOC','Theo lượng follow · chọn nhiều',count(rows,function(r){return tags(r.tepKoc,TEP);},TEP))+
    hb('Mảng ngành hàng','Chọn nhiều',count(rows,function(r){return tags(r.mang,MANG,true);},MANG))+
    hb('Năng suất dự kiến','KOC/tháng ứng viên tự khai',count(rows,function(r){return one(r.kocThang,KOC);},KOC))+'</div>';
  var f2=S.f;
  function opt(v,l,cur){ return '<option value="'+v+'"'+(cur===v?' selected':'')+'>'+l+'</option>'; }
  h+='<div class="ctv-card"><div class="ctv-h">Danh sách ứng viên CTV</div><div class="ctv-s">Mới nhất ở trên · bấm "Xem CV" mở file trong folder CV (cần quyền Drive)</div>'+
    '<div class="toolbar"><div class="tb-search"><i class="ti ti-search"></i><input id="ctv-q" placeholder="Tìm tên hoặc mã CTV…" value="'+E(f2.q)+'" oninput="__ctvF()"></div>'+
    '<select id="ctv-hr" onchange="__ctvF()">'+opt('','HR Review: tất cả',f2.hr)+opt('pass','PASS',f2.hr)+opt('can','Cân nhắc',f2.hr)+opt('fail','FAIL',f2.hr)+opt('chua','Chưa review',f2.hr)+'</select>'+
    '<select id="ctv-lh" onchange="__ctvF()">'+opt('','Liên hệ: tất cả',f2.lh)+opt('chua','Chưa liên hệ',f2.lh)+opt('da','Đã liên hệ',f2.lh)+opt('nhan','Nhận CTV',f2.lh)+opt('tuchoi','Từ chối',f2.lh)+opt('khongph','Không phản hồi',f2.lh)+opt('loai','Loại',f2.lh)+'</select>'+
    '<select id="ctv-kn" onchange="__ctvF()">'+opt('','Kinh nghiệm: tất cả',f2.kn)+KN.map(function(x){return opt(x[0],x[0],f2.kn);}).join('')+'</select>'+
    '<span class="tb-count" id="ctv-count"></span></div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Ngày gửi</th><th>Ứng viên</th><th>Kinh nghiệm</th><th>Tệp KOC</th><th>Mảng</th><th>KOC/tháng</th><th>CV</th><th>HR Review</th><th>Liên hệ</th><th>Mã CTV</th><th>Ghi chú</th></tr></thead><tbody id="ctv-body"></tbody></table></div></div>';
  return h;
}
/* [27/10/2026] Bảng theo tuần — nhóm theo TUẦN ĐĂNG KÝ (thứ 2 → CN).
   Nhận CTV = cột Liên hệ "Nhận CTV" (form). Có KOC đầu / số ngày = sheet "Theo dõi Group" (nối theo Mã CTV):
   số ngày = Ngày có KOC đầu tiên − Ngày bắt đầu. */
function wkStart(d){ d=d0(d); var w=(d.getDay()+6)%7; return new Date(d.getFullYear(),d.getMonth(),d.getDate()-w); }
function weekRows(rows,q){
  var G={}; ((S.data&&S.data.group)||[]).forEach(function(g){ if(g.maCtv) G[String(g.maCtv).trim().toUpperCase()]=g; });
  var W={};
  rows.forEach(function(r){ var d=pd(r.ngay); if(!d) return; var ws=wkStart(d);
    if(q && (ws<wkStart(q.start) || ws>q.end)) return;
    var key=ws.getTime(); var w=W[key]||(W[key]={ws:ws,n:0,nhan:0,koc:0,days:[]}); w.n++;
    if(lhOf(r)!=='nhan') return; w.nhan++;
    var g=G[String(r.maCtv||'').trim().toUpperCase()]; if(!g) return;
    var k=pd(g.kocDau), b=pd(g.batDau); if(!k) return; w.koc++;
    if(b){ var x=Math.round((d0(k)-d0(b))/864e5); if(x>=0) w.days.push(x); } });
  return Object.keys(W).map(function(k){return W[k];}).sort(function(a,b){return b.ws-a.ws;});
}
function weekTable(rows,q,cls){
  var L=weekRows(rows,q); if(!L.length) return '<div style="color:var(--faint);font-size:12px">Chưa có dữ liệu.</div>';
  function avg(a){ return a.length?vn(a.reduce(function(x,y){return x+y;},0)/a.length,1):'—'; }
  function pct(a,b){ return b?pc(a,b)+'%':'—'; }
  function ws(d){ var e=new Date(d.getFullYear(),d.getMonth(),d.getDate()+6); return dd(d)+' – '+dd(e); }
  var T={n:0,nhan:0,koc:0,days:[]};
  var body=L.map(function(w){ T.n+=w.n; T.nhan+=w.nhan; T.koc+=w.koc; T.days=T.days.concat(w.days);
    return '<tr><td style="text-align:left">'+ws(w.ws)+'</td><td>'+w.n+'</td><td><b>'+w.nhan+'</b></td><td>'+pct(w.nhan,w.n)+'</td><td>'+w.koc+'</td><td>'+pct(w.koc,w.nhan)+'</td><td>'+avg(w.days)+'</td></tr>'; }).join('');
  var tot=L.length>1?'<tr style="font-weight:600"><td style="text-align:left">Tổng</td><td>'+T.n+'</td><td>'+T.nhan+'</td><td>'+pct(T.nhan,T.n)+'</td><td>'+T.koc+'</td><td>'+pct(T.koc,T.nhan)+'</td><td>'+avg(T.days)+'</td></tr>':'';
  return '<table class="'+cls+'"><tr><th style="text-align:left">Tuần đăng ký</th><th>Đăng ký</th><th>Nhận CTV</th><th>Tỉ lệ nhận</th><th>Có KOC đầu</th><th>Tỉ lệ có KOC</th><th>TB ngày đến KOC</th></tr>'+body+tot+'</table>';
}

function kpi(l,v,d,c){ return '<div class="ctv-card ctv-k"><div class="l">'+l+'</div><div class="v"'+(c?' style="color:'+c+'"':'')+'>'+v+'</div><div class="d">'+d+'</div></div>'; }

function body(){
  var tb=document.getElementById('ctv-body'); if(!tb||!S.data) return;
  var f=S.f, q=low(f.q);
  var rows=(S.data.rows||[]).filter(function(r){
    if(f.hr && hrOf(r)!==f.hr) return false;
    if(f.lh && lhOf(r)!==f.lh) return false;
    if(f.kn && one(r.kinhNghiem,KN)!==f.kn) return false;
    if(q && low(r.ten+' '+r.maCtv).indexOf(q)<0) return false;
    return true;
  }).sort(function(a,b){ var x=pd(a.ngay), y=pd(b.ngay); return (y?y.getTime():0)-(x?x.getTime():0); });
  var cnt=document.getElementById('ctv-count'); if(cnt) cnt.textContent=rows.length+' ứng viên';
  if(!rows.length){ tb.innerHTML='<tr><td colspan="11" class="dt-empty">'+((S.data.rows||[]).length?'Không có ứng viên khớp bộ lọc.':'Chưa có đơn đăng ký.')+'</td></tr>'; return; }
  tb.innerHTML=rows.map(function(r){ var d=pd(r.ngay);
    return '<tr><td class="dt-date nw">'+(d?dd(d)+'/'+d.getFullYear():E(r.ngay))+'</td><td class="dt-name nw">'+E(r.ten||'—')+'</td>'+
      '<td class="nw">'+E(one(r.kinhNghiem,KN)||'—')+'</td><td class="nw">'+E(tags(r.tepKoc,TEP).join(', ')||'—')+'</td>'+
      '<td class="nw">'+E(tags(r.mang,MANG,true).join(', ')||'—')+'</td><td class="nw">'+E(one(r.kocThang,KOC)||'—')+'</td>'+
      '<td class="nw">'+(/^https:\/\/(drive|docs)\.google\.com\//.test(r.cv)?'<a class="ctv-lk" href="'+E(r.cv)+'" target="_blank" rel="noopener">Xem CV</a>':'—')+'</td>'+
      '<td class="nw">'+pill(HRP,hrOf(r),r.hrReview)+'</td><td class="nw">'+pill(LHP,lhOf(r),r.lienHe)+'</td>'+
      '<td class="nw">'+E(r.maCtv||'')+'</td><td>'+E(r.ghiChu||'')+'</td></tr>';
  }).join('');
}

function draw(){
  var el=document.getElementById('ctv-chart'); if(!el||!window.echarts||!S.data) return;
  var sr=series(S.data.rows||[],S.view);
  var c=echarts.getInstanceByDom(el)||echarts.init(el,null,{renderer:'svg'}); c.clear(); c.resize();
  var F='"Be Vietnam Pro",system-ui,sans-serif';
  c.setOption({ animationDuration:900, animationEasing:'cubicOut', grid:{left:28,right:8,top:18,bottom:24},
    tooltip:{trigger:'axis',axisPointer:{type:'shadow'},backgroundColor:'#0B0F17',borderColor:'#2A3348',textStyle:{color:'#D5DAE3',fontFamily:F,fontSize:12}},
    xAxis:{type:'category',data:sr.map(function(x){return x[0];}),axisLine:{lineStyle:{color:'#263045'}},axisTick:{show:false},axisLabel:{color:'#A7B0C2',fontSize:10.5,fontFamily:F}},
    yAxis:{type:'value',minInterval:1,splitLine:{lineStyle:{color:'#222B3D',type:[3,4]}},axisLabel:{color:'#A7B0C2',fontSize:10.5,fontFamily:F}},
    series:[{type:'bar',name:'Đơn đăng ký',data:sr.map(function(x){return x[1];}),barMaxWidth:26,itemStyle:{color:'#2FB59E',borderRadius:[3,3,0,0]},
      label:{show:true,position:'top',color:'#E8ECF3',fontSize:10.5,fontFamily:F,formatter:function(p){return p.value||'';}}}] });
  S.chart=c;
}

function render(){
  var content=document.getElementById('content'); if(!content) return;
  content.innerHTML=page(); stamp();
  setTimeout(function(){ if(S.sub==='td'){ try{ tdLoad(); }catch(e){} return; } if(S.sub==='moi' && isAdmin()){ try{ invLoad(); invCheck(); }catch(e){} return; } try{ body(); draw(); }catch(e){ console.warn('[ctv] draw',e); } },30);
}
window.__ctvLoad=load;
window.__ctvView=function(v){ S.view=v; render(); };
window.__ctvF=function(){ S.f.q=(document.getElementById('ctv-q')||{}).value||''; S.f.hr=(document.getElementById('ctv-hr')||{}).value||'';
  S.f.lh=(document.getElementById('ctv-lh')||{}).value||''; S.f.kn=(document.getElementById('ctv-kn')||{}).value||''; body(); };
window.addEventListener('resize',function(){ if(S.chart&&window.currentTab===TAB) try{ S.chart.resize(); }catch(e){} });

/* ---------- 6b. Phần CTV cho tab Báo cáo + PDF (baocao-td.js gọi window.ctvReport) — mockup duyệt 28/10/2026 ----------
   4 khối, chỉ số liệu: (1) chỉ số kỳ (2) chuyển đổi theo tuần đăng ký (3) phỏng vấn theo host (lịch HR BIGX) (4) cần xử lý.
   Số hẹn phỏng vấn = cột Ngày phỏng vấn trong file (Brian điền đủ). Bảng host = lịch HR BIGX (lịch "Booking" + phỏng vấn/trao đổi/CTV). */
S.rep=S.rep||{ key:'', data:null, loading:false, error:null, waits:[] };
function repKey(p,pv){ return ymd(pv.start)+'_'+ymd(p.end); }
function repFetch(p,pv){
  var key=repKey(p,pv), Rp=S.rep; if(Rp.key===key && (Rp.data||Rp.loading)) return;
  Rp.key=key; Rp.data=null; Rp.error=null; Rp.loading=true;
  var url=API_URL+'?action=ctvStats&from='+ymd(pv.start)+'&to='+ymd(p.end);
  (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'})).then(function(r){ return r.json(); })
    .then(function(d){ if(Rp.key!==key) return; if(d.ok) Rp.data=d; else Rp.error=d.error||d.reason||'lỗi'; })
    .catch(function(e){ if(Rp.key===key) Rp.error=e.message; })
    .then(function(){ if(Rp.key!==key) return; Rp.loading=false; var w=Rp.waits; Rp.waits=[]; w.forEach(function(f){ try{ f(); }catch(e){} });
      if(window.currentTab==='bao-cao' && window.go) try{ window.go('bao-cao'); }catch(e){} });
}
/* PDF chờ số liệu lịch xong (tối đa ~10 giây) */
window.__ctvRepWait=function(p,pv){ repFetch(p,pv); var Rp=S.rep; if(!Rp.loading) return Promise.resolve();
  return new Promise(function(ok){ Rp.waits.push(ok); setTimeout(ok,10000); }); };
window.ctvReport=function(p,pv){
  if(!S.loading && Date.now()-(S.last||0)>30000) load();
  if(!S.loaded) return null;
  try{ css(); }catch(e){}
  repFetch(p,pv);
  var rows=S.data.rows||[], G=S.data.group||[], today=d0(new Date());
  function inQ(d,q){ if(!d) return false; d=d0(d); return d>=q.start && d<=q.end; }
  var L=rows.filter(function(r){return inQ(pd(r.ngay),p);}), Lp=rows.filter(function(r){return inQ(pd(r.ngay),pv);});
  var k=calc(L), kp=calc(Lp), all=calc(rows);
  var pvF=rows.filter(function(r){return inQ(pd(r.ngayLienHe),p);}).length, pvFP=rows.filter(function(r){return inQ(pd(r.ngayLienHe),pv);}).length;
  var bd=G.filter(function(g){return inQ(pd(g.batDau),p);}).length, bdP=G.filter(function(g){return inQ(pd(g.batDau),pv);}).length;
  var nhanAll=all.nhan, kocAll=G.filter(function(g){return pd(g.kocDau);}).length;
  var passNoLich=rows.filter(function(r){ return hrOf(r)==='pass' && lhOf(r)==='da' && !String(r.ngayLienHe||'').trim(); }).length;
  /* lịch HR BIGX */
  var Rp=S.rep, EV=(Rp.data&&Rp.key===repKey(p,pv))?(Rp.data.events||[]):null;
  var days=[]; for(var d=new Date(p.start); d<=p.end; d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)) days.push(d0(d));
  var W=days.length<=7, cols;
  if(W) cols=days.map(function(x){ var D=['CN','T2','T3','T4','T5','T6','T7']; return {lab:D[x.getDay()]+' '+x.getDate(), a:x, b:x}; });
  else { cols=[]; days.forEach(function(x){ var ws=wkStart(x); var c=cols[cols.length-1]; if(!c||c.ws.getTime()!==ws.getTime()) cols.push({ws:ws,a:x,b:x}); else c.b=x; });
    cols.forEach(function(c){ c.lab=c.a.getDate()+'–'+c.b.getDate()+'/'+(c.b.getMonth()+1); }); }
  var host=null, over=[];
  if(EV){
    var inC=function(e,c){ var x=new Date(e.d+'T00:00'); return x>=c.a && x<=c.b; };
    var evP=EV.filter(function(e){ var x=new Date(e.d+'T00:00'); return x>=p.start && x<=p.end; });
    host={ tot:cols.map(function(c){ return evP.filter(function(e){return inC(e,c);}).length; }), rows:[] };
    TD_HOSTS.forEach(function(h){ var v=cols.map(function(c){ return evP.filter(function(e){ return inC(e,c) && (e.hosts||[]).indexOf(h)>=0; }).length; }), t=v.reduce(function(s,x){return s+x;},0); if(t) host.rows.push({h:h,v:v,t:t}); });
    host.rows.sort(function(a,b){return b.t-a.t;}); host.n=evP.length;
    TD_HOSTS.forEach(function(h){ var c={}; evP.forEach(function(e){ if((e.hosts||[]).indexOf(h)>=0) c[e.d]=(c[e.d]||0)+1; }); Object.keys(c).forEach(function(x){ if(c[x]>TD_MAX) over.push(h.split('@')[0]+' '+x.slice(8,10)+'/'+x.slice(5,7)+' ('+c[x]+')'); }); });
  }
  /* khối 4: cần xử lý */
  var todo=[];
  if(all.chua) todo.push('<b>'+all.chua+'</b> đơn CTV chưa review'+(all.oldest!=null?' (cũ nhất '+all.oldest+' ngày)':'')+'.');
  if(passNoLich) todo.push('<b>'+passNoLich+'</b> người PASS, đã liên hệ nhưng chưa có lịch phỏng vấn.');
  if(nhanAll) todo.push('<b>'+(nhanAll-kocAll)+'/'+nhanAll+'</b> CTV đã nhận chưa ghi nhận KOC đầu tiên (mốc 7 ngày).');
  if(over.length) todo.push('Vượt '+TD_MAX+' buổi/ngày: <b>'+over.join(', ')+'</b>.');
  function dl(c,pr){ var x=c-pr; return x?'<span class="'+(x>0?'up':'dn')+'">'+(x>0?'▲ ':'▼ ')+Math.abs(x)+'</span> vs '+pr:'— bằng kỳ trước'; }
  var K=[['Đơn đăng ký',k.n,dl(k.n,kp.n)],['HR đã review',k.rev,(k.n?pc(k.rev,k.n)+'% · ':'')+'còn '+k.chua],['PASS',k.pass,k.rev?pc(k.pass,k.rev)+'% số review':'—'],
    ['Hẹn phỏng vấn',pvF,dl(pvF,pvFP)],['CTV bắt đầu',bd,dl(bd,bdP)],['Có KOC đầu',kocAll,'/ '+nhanAll+' CTV đã nhận']];
  function hostTable(cls){
    if(!EV) return '<div style="font-size:11px;color:'+(cls==='ht'?'#8A93A7':'#727278')+'">'+(Rp.error?'Chưa đọc được lịch HR BIGX ('+E(Rp.error)+').':'Đang đọc lịch HR BIGX…')+'</div>';
    if(!host.n) return '<div style="font-size:11px;color:'+(cls==='ht'?'#8A93A7':'#727278')+'">Kỳ này chưa có lịch phỏng vấn CTV trên lịch HR BIGX.</div>';
    var s='<table class="'+cls+'"><tr><th style="text-align:left">Host</th>'+cols.map(function(c){return '<th>'+c.lab+'</th>';}).join('')+'<th>Tổng</th></tr>';
    host.rows.forEach(function(r){ s+='<tr><td style="text-align:left">'+r.h.split('@')[0]+'</td>'+r.v.map(function(v){ return '<td'+(W&&v>TD_MAX?' class="ov"':!v?' class="z"':'')+'>'+v+'</td>'; }).join('')+'<td><b>'+r.t+'</b></td></tr>'; });
    s+='<tr class="tt"><td style="text-align:left"><b>Tổng buổi</b></td>'+host.tot.map(function(v){return '<td><b>'+v+'</b></td>';}).join('')+'<td><b>'+host.n+'</b></td></tr></table>';
    return s+'<div class="nt">'+(W?'Đỏ = vượt '+TD_MAX+' buổi/ngày · ':'Cột = tuần · ')+'một buổi có thể có nhiều host · không tính ecom-drive (mail chung).</div>';
  }
  var wk={start:pv.start,end:p.end};
  var sum='CTV Booking KOC: <b>'+k.n+' đơn đăng ký</b>'+(kp.n||k.n?' ('+(k.n-kp.n?(k.n>kp.n?'▲ ':'▼ ')+Math.abs(k.n-kp.n):'bằng')+' so với kỳ trước)':'')+', <b>'+pvF+'</b> hẹn phỏng vấn, <b>'+bd+'</b> CTV bắt đầu'+(all.chua?', còn <b>'+all.chua+'</b> đơn chưa review':'')+'.';
  return { sum:sum, todo:[], K:K, todoList:todo,
    m:{k:k, kp:kp, chua:all.chua, oldest:all.oldest, pv:pvF, pvP:pvFP, nhan:bd, nhanP:bdP, passNoLh:passNoLich},
    weekTable:function(cls){ return weekTable(rows,wk,cls); }, hostTable:hostTable,
    html:function(sec,evHtml,n0){ n0=n0||7;
      var kp6='<div class="bt-kpis" style="grid-template-columns:repeat(6,minmax(0,1fr));margin:4px 0 4px">'+K.map(function(x){ return '<div class="bt-kpi"><div class="t">'+x[0]+'</div><div class="v">'+x[1]+'</div><div class="s">'+x[2]+'</div></div>'; }).join('')+'</div>';
      return sec(n0,'CTV Booking KOC · chỉ số kỳ','',kp6)
        +sec(n0+1,'Chuyển đổi theo tuần đăng ký','Kỳ này + kỳ trước · kết quả tính đến hôm nay','<div class="bt-scroll">'+weekTable(rows,wk,'bt-t')+'</div>')
        +sec(n0+2,'Phỏng vấn theo host','Số buổi theo lịch HR BIGX · mốc '+TD_MAX+' buổi/ngày','<div class="bt-scroll bt-host">'+hostTable('bt-t')+'</div>')
        +sec(n0+3,'Cần xử lý','',todo.length?'<ul class="bt-ctvtodo">'+todo.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>':'<div class="bt-mute">Không có việc tồn.</div>'); } };
};
/* ---------- 6c. [27/10/2026] Tab con "Gửi thư mời" (chỉ admin) — mockup duyệt 27/10/2026 ----------
   Web chỉ gửi Mã CTV + ngày giờ + nội dung; Apps Script (action ctvInvite) tự lấy họ tên đầy đủ + email trong file,
   tạo lịch Google Calendar trên lịch hr@bigx.vn (kèm Meet, 15 phút/người, xếp nối tiếp), rồi ghi Trạng thái liên hệ + Ngày phỏng vấn. */
var INV_GUESTS=['kim.nguyen@bigx.vn','uyen.nguyen@bigx.vn','nam.nguyen@bigx.vn','huy.nguyen@bigx.vn','dung.tong@bigx.vn','ecom-drive@bigx.vn','an.nguyen@bigx.vn'];
var INV_MIN=15; // [28/10] mỗi buổi 15 phút
var INV_MAX_DAY=6; // [28/10] tối đa 6 meeting / host / ngày (chỉ cảnh báo)
var INV_DESC='Chào {Họ tên},\n\nBigX mời bạn tham gia buổi trao đổi ngắn (15 phút) qua Google Meet về vị trí Cộng tác viên Booking KOC. Bạn vui lòng mở camera trong buổi trao đổi.\n\nThời gian: {Ngày} · {Giờ bắt đầu} – {Giờ kết thúc}\nLink tham gia: Google Meet đính kèm trong lịch này.\n\nTrân trọng,\nPhòng Nhân sự BigX';
function isAdmin(){ return window.BX_ROLE==='admin'; }
function tomorrow(){ var d=new Date(); d.setDate(d.getDate()+1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
S.sub=S.sub||'tong';
S.inv=S.inv||{ sel:{}, hr:'', q:'', title:'Meeting trao đổi - phỏng vấn CTV Booking KOC', date:tomorrow(), start:'14:00', gap:'0', desc:INV_DESC, guests:{}, confirm:false, sending:false, res:null, msg:'' };
function subTabs(){
  var L=isAdmin()?[['tong','Tổng quan'],['moi','Gửi thư mời'],['td','Tiến độ phỏng vấn']]:[['tong','Tổng quan'],['td','Tiến độ phỏng vấn']];
  return '<div class="ctv-sub">'+L.map(function(o){ return '<button class="'+(S.sub===o[0]?'on':'')+'" onclick="__ctvSub(\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div>';
}
function invEligible(rows){
  return rows.filter(function(r){ return r.maCtv && hrOf(r)==='pass' && lhOf(r)==='da' && !String(r.ngayLienHe||'').trim(); }) // [28/10] chỉ người HR PASS + Đã liên hệ + chưa có ngày PV
    .sort(function(a,b){ var x=pd(a.ngay), y=pd(b.ngay); return (y?y.getTime():0)-(x?x.getTime():0); });
}
function invList(rows){
  var I=S.inv, q=low(I.q);
  return invEligible(rows).filter(function(r){ if(I.hr && hrOf(r)!==I.hr) return false; if(q && low(r.ten+' '+r.maCtv).indexOf(q)<0) return false; return true; });
}
function invSelected(rows){ var I=S.inv; return invEligible(rows).filter(function(r){ return I.sel[r.maCtv]; }); }
/* [28/10] Thông báo: ai "Đã liên hệ" mà chưa có ngày phỏng vấn (chưa set lịch) — kể cả người chưa PASS (không gửi được) */
function invNotice(rows){
  var today=d0(new Date());
  var L=rows.filter(function(r){ return lhOf(r)==='da' && !String(r.ngayLienHe||'').trim() && hrOf(r)!=='fail'; })
    .sort(function(a,b){ var x=pd(a.ngay), y=pd(b.ngay); return (x?x.getTime():0)-(y?y.getTime():0); });
  if(!L.length) return '<div class="inv-note ok">✓ Không có ai "Đã liên hệ" mà chưa có lịch phỏng vấn.</div>';
  var ok=L.filter(function(r){return hrOf(r)==='pass';}), no=L.filter(function(r){return hrOf(r)!=='pass';});
  function nm(r){ var d=pd(r.ngay), w=d?Math.round((today-d0(d))/864e5):null; return '<b>'+E(r.maCtv)+'</b> '+E(r.ten)+(w!=null?' <span style="color:var(--faint)">(gửi đơn '+w+' ngày trước)</span>':''); }
  var h='<div class="inv-note"><b>⚠ '+L.length+' người "Đã liên hệ" nhưng chưa có lịch phỏng vấn</b>';
  if(ok.length) h+='<div style="margin-top:6px">Chờ gửi thư mời ('+ok.length+'): '+ok.map(nm).join(' · ')+'</div>';
  if(no.length) h+='<div style="margin-top:6px">Chưa PASS nên chưa gửi được ('+no.length+'): '+no.map(function(r){return nm(r)+' – '+E(r.hrReview||'Chưa review');}).join(' · ')+'</div>';
  h+='<div style="margin-top:6px;color:var(--faint)">Nếu đã hẹn tay ngoài hệ thống, điền "Ngày phỏng vấn" trong file để tắt nhắc.</div></div>';
  return h;
}
/* [28/10] Kiểm tra trùng lịch của host (mail nội bộ được tick, không tính brian). Host khác nhau trùng giờ = OK; cùng 1 host có lịch khác chồng giờ = cảnh báo. */
function invConfHtml(n){
  var C=S.inv.conf; if(!n || !INV_GUESTS.some(function(g){return S.inv.guests[g];})) return '';
  if(!C || C.loading) return '<div class="inv-msg" style="color:var(--faint)">Đang kiểm tra lịch trùng của người host…</div>';
  if(C.error) return '<div class="inv-msg" style="color:var(--faint)">Chưa kiểm tra được lịch trùng ('+E(C.error)+').</div>';
  var L=C.list||[], bad=L.filter(function(x){return !x.error;}), err=L.filter(function(x){return x.error;});
  var h='';
  if(bad.length) h+='<div class="inv-note"><b>⚠ Trùng lịch người host</b>'+bad.map(function(x){ return '<div style="margin-top:4px"><b>'+E(x.host)+'</b> đã có lịch '+E(x.busy)+' → trùng buổi #'+x.slots.join(', #')+'</div>'; }).join('')+
    '<div style="margin-top:6px;color:var(--faint)">Đổi giờ bắt đầu, bỏ tick người host đó, hoặc vẫn gửi nếu chấp nhận trùng.</div></div>';
  else h+='<div class="inv-note ok">✓ Người host được chọn không bị trùng lịch trong khung giờ này.</div>';
  if(err.length) h+='<div class="inv-msg" style="color:var(--faint)">Không xem được lịch rảnh/bận của: '+err.map(function(x){return E(x.host);}).join(', ')+'.</div>';
  // [28/10] giới hạn 6 meeting / host / ngày — chỉ cảnh báo, vẫn gửi được
  var LD=(C.load||[]).filter(function(x){return !x.error;}), over=LD.filter(function(x){return x.total>INV_MAX_DAY;});
  var ds=(S.inv.date||'').split('-'), dl=ds.length===3?ds[2]+'/'+ds[1]:'';
  if(over.length) h+='<div class="inv-note"><b>⚠ Vượt '+INV_MAX_DAY+' meeting / ngày ('+dl+')</b>'+over.map(function(x){ return '<div style="margin-top:4px"><b>'+E(x.host)+'</b>: đã có '+x.existing+' + thêm '+x.adding+' = <b>'+x.total+'</b> buổi</div>'; }).join('')+
    '<div style="margin-top:6px;color:var(--faint)">Chỉ cảnh báo, vẫn gửi được nếu cần.</div></div>';
  if(LD.length) h+='<div class="inv-msg" style="color:var(--faint)">Số buổi trong ngày '+dl+' (sau khi gửi): '+LD.map(function(x){ return E(x.host.split('@')[0])+' '+x.total+'/'+INV_MAX_DAY; }).join(' · ')+'</div>';
  return h;
}
function invSlotConf(k){ var C=S.inv.conf; if(!C||!C.list) return ''; return C.list.filter(function(x){ return !x.error && x.slots.indexOf(k)>=0; }).map(function(x){ return x.host.split('@')[0]+' '+x.busy; }).join(', '); }
/* [28/10] Số buổi/ngày của từng host hiện ngay cạnh ô tick (gọi ctvInvLoad theo ngày đang chọn) */
function invDayLabel(){ var ds=(S.inv.date||'').split('-'); return ds.length===3?ds[2]+'/'+ds[1]:''; }
function invDayBadge(g,adding){
  var D=S.inv.day; if(!D || D.date!==S.inv.date || D.loading) return ' <span class="inv-cnt" style="color:var(--faint)">…</span>';
  if(D.error || !D.counts) return ' <span class="inv-cnt" style="color:var(--faint)">?</span>';
  var t=(D.counts[g]||0)+adding, c=t>INV_MAX_DAY?'var(--rust)':t===INV_MAX_DAY?'#b07810':'var(--faint)';
  return ' <span class="inv-cnt" style="color:'+c+';font-weight:600">'+t+'/'+INV_MAX_DAY+(t>INV_MAX_DAY?' ⚠':t===INV_MAX_DAY?' (đầy)':'')+'</span>';
}
function invLoad(){
  var I=S.inv; if(!I.date) return; if(I.day && I.day.date===I.date && !I.day.stale) return;
  var date=I.date; I.day={date:date, loading:true};
  var opt={ method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ key:API_KEY, action:'ctvInvLoad', date:date }) };
  (window.bxAuthedFetch?window.bxAuthedFetch(API_URL,opt):fetch(API_URL,opt)).then(function(r){ return r.json(); })
    .then(function(d){ if(I.date!==date) return; I.day=d.ok?{date:date,counts:d.counts}:{date:date,error:d.error||'lỗi'}; })
    .catch(function(e){ if(I.date===date) I.day={date:date,error:e.message}; })
    .then(function(){ if(I.date===date && S.sub==='moi') rerender(); });
}
var invT=null;
function invCheck(){
  var I=S.inv, n=invSelected((S.data&&S.data.rows)||[]).length, g=INV_GUESTS.filter(function(x){return I.guests[x];});
  if(!n || !g.length || !I.date || !I.start) return;
  var key=JSON.stringify([I.date,I.start,I.gap,n,g]); if(I.conf && I.conf.key===key) return;
  I.conf={key:key, loading:true};
  clearTimeout(invT); invT=setTimeout(function(){
    var opt={ method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ key:API_KEY, action:'ctvInvCheck', date:I.date, start:I.start, gap:+I.gap||0, n:n, guests:g }) };
    (window.bxAuthedFetch?window.bxAuthedFetch(API_URL,opt):fetch(API_URL,opt)).then(function(r){ return r.json(); })
      .then(function(d){ if(!I.conf||I.conf.key!==key) return; I.conf=d.ok?{key:key,list:d.conflicts||[],load:d.load||[]}:{key:key,error:d.error||'lỗi'}; })
      .catch(function(e){ if(I.conf&&I.conf.key===key) I.conf={key:key,error:e.message}; })
      .then(function(){ if(I.conf&&I.conf.key===key&&S.sub==='moi') rerender(); });
  },600);
}
function hm(m){ return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }
function invPage(rows){
  var I=S.inv, L=invList(rows), SEL=invSelected(rows);
  function opt(v,l,cur){ return '<option value="'+v+'"'+(cur===v?' selected':'')+'>'+l+'</option>'; }
  var allOn=L.length && L.every(function(r){ return I.sel[r.maCtv]; });
  var h='<div class="inv-grid"><div>';
  h+='<div class="ctv-card inv-c"><div class="ctv-h"><span class="inv-st">1</span>Chọn người nhận</div><div class="ctv-s">HR Review PASS · Trạng thái "Đã liên hệ" · chưa có ngày phỏng vấn · email lấy từ file, không hiện trên web</div>'+
    '<div class="toolbar"><div class="tb-search"><i class="ti ti-search"></i><input id="inv-q" placeholder="Tìm tên hoặc mã CTV…" value="'+E(I.q)+'" oninput="__ctvInv.set(\'q\',this.value,1)"></div>'+
    '</div>'+
    '<div class="table-wrap inv-scroll"><table class="dt"><thead><tr><th><input type="checkbox" '+(allOn?'checked':'')+' onchange="__ctvInv.all(this.checked)"></th><th>Mã CTV</th><th>Ứng viên</th><th>Ngày gửi</th><th>Kinh nghiệm</th><th>HR Review</th></tr></thead><tbody>'+
    (L.length?L.map(function(r){ var d=pd(r.ngay);
      return '<tr><td><input type="checkbox" '+(I.sel[r.maCtv]?'checked':'')+' onchange="__ctvInv.sel(\''+E(r.maCtv)+'\',this.checked)"></td><td class="nw">'+E(r.maCtv)+'</td><td class="nw">'+E(r.ten)+'</td><td class="nw">'+(d?dd(d):'—')+'</td><td class="nw">'+E(one(r.kinhNghiem,KN)||'—')+'</td><td class="nw">'+pill(HRP,hrOf(r),r.hrReview)+'</td></tr>'; }).join('')
      :'<tr><td colspan="6" class="dt-empty">Không có ai PASS + Đã liên hệ mà chưa có lịch.</td></tr>')+'</tbody></table></div>'+
    '<div class="ctv-s" style="margin:10px 0 0">Đã chọn <b style="color:#5f8a0e">'+SEL.length+'</b> người</div>'+invNotice(rows)+'</div></div><div>';
  h+='<div class="ctv-card inv-c"><div class="ctv-h"><span class="inv-st">2</span>Thời gian &amp; nội dung</div><div class="ctv-s">Mỗi người 1 lịch riêng · 15 phút cố định · tự xếp nối tiếp · {Họ tên}, {Ngày}, {Giờ bắt đầu}, {Giờ kết thúc} tự điền cho từng người</div>'+
    '<label class="inv-l">Tiêu đề</label><input class="inv-i" value="'+E(I.title)+'" oninput="__ctvInv.set(\'title\',this.value)">'+
    '<div class="inv-r3"><div><label class="inv-l">Ngày phỏng vấn</label><input class="inv-i" type="date" value="'+E(I.date)+'" onchange="__ctvInv.set(\'date\',this.value,1)"></div>'+
    '<div><label class="inv-l">Giờ bắt đầu</label><input class="inv-i" type="time" step="300" value="'+E(I.start)+'" onchange="__ctvInv.set(\'start\',this.value,1)"></div>'+
    '<div><label class="inv-l">Thời lượng</label><div class="inv-fx">15 phút / người</div></div></div>'+
    '<label class="inv-l">Nghỉ giữa các lịch</label><select class="inv-i" onchange="__ctvInv.set(\'gap\',this.value,1)">'+opt('0','Không nghỉ (nối liền)',I.gap)+opt('5','5 phút',I.gap)+'</select>'+
    '<label class="inv-l">Nội dung thư</label><textarea class="inv-i inv-ta" oninput="__ctvInv.set(\'desc\',this.value)">'+E(I.desc)+'</textarea></div>';
  h+='<div class="ctv-card inv-c"><div class="ctv-h"><span class="inv-st">3</span>Người tham gia từ BigX</div><div class="ctv-s">Lịch gửi từ <b>hr@bigx.vn</b> · brian.pham@bigx.vn luôn tham gia · số bên cạnh = số buổi trong ngày '+invDayLabel()+' (đã có + sắp gửi), tối đa '+INV_MAX_DAY+'</div><div class="inv-chips">'+
    '<span class="inv-chip on fix"><input type="checkbox" checked disabled> brian.pham@bigx.vn <span style="color:var(--faint)">(mặc định)</span></span>'+
    INV_GUESTS.map(function(g){ return '<label class="inv-chip'+(I.guests[g]?' on':'')+'"><input type="checkbox" '+(I.guests[g]?'checked':'')+' onchange="__ctvInv.guest(\''+g+'\',this.checked)"> '+g+invDayBadge(g,I.guests[g]?SEL.length:0)+'</label>'; }).join('')+'</div></div></div></div>';
  // xem trước
  var t=String(I.start||'').split(':'), m0=(+t[0])*60+(+t[1]||0), gap=+I.gap||0, ds=(I.date||'').split('-'), dlab=ds.length===3?ds[2]+'/'+ds[1]:'—';
  var ng=1+INV_GUESTS.filter(function(g){return I.guests[g];}).length;
  h+='<div class="ctv-card inv-c"><div class="ctv-h"><span class="inv-st">4</span>Xem trước lịch</div><div class="ctv-s">Mỗi dòng = 1 thư mời Google Calendar kèm link Meet</div>'+
    '<div class="table-wrap inv-scroll"><table class="dt"><thead><tr><th>#</th><th>Giờ</th><th>Mã CTV</th><th>Ứng viên</th><th>Tiêu đề</th><th>Người tham gia</th></tr></thead><tbody>'+
    (SEL.length?SEL.map(function(r,i){ var a=m0+i*(INV_MIN+gap);
      var cf=invSlotConf(i+1); return '<tr'+(cf?' style="background:rgba(200,64,47,0.08)"':'')+'><td>'+(i+1)+'</td><td class="nw"><b>'+dlab+' · '+hm(a)+' – '+hm(a+INV_MIN)+'</b>'+(cf?' <span style="color:var(--rust)" title="'+E(cf)+'">⚠ trùng: '+E(cf)+'</span>':'')+'</td><td class="nw">'+E(r.maCtv)+'</td><td class="nw">'+E(r.ten)+'</td><td class="nw" style="color:var(--faint)">'+E(I.title.replace(/\{Họ tên\}/g,r.ten))+'</td><td class="nw">Ứng viên + '+ng+' mail BigX</td></tr>'; }).join('')
      :'<tr><td colspan="6" class="dt-empty">Chưa chọn người nhận.</td></tr>')+'</tbody></table></div>';
  var end=m0+SEL.length*(INV_MIN+gap)-gap;
  if(SEL.length) h+='<div class="ctv-s" style="margin:8px 0 0">Kết thúc lúc <b>'+hm(end)+'</b>'+(end>18*60?' · <span style="color:var(--warn,#b07810)">quá 18:00, nên chia sang ngày khác</span>':'')+(SEL.length>40?' · <span style="color:var(--rust)">tối đa 40 người / lần</span>':'')+'</div>';
  h+=invConfHtml(SEL.length);
  if(I.msg) h+='<div class="inv-msg">'+I.msg+'</div>';
  if(I.res) h+='<div class="table-wrap" style="margin-top:10px"><table class="dt"><thead><tr><th>Mã CTV</th><th>Kết quả</th></tr></thead><tbody>'+I.res.map(function(x){
      return '<tr><td class="nw">'+E(x.ma)+'</td><td>'+(x.ok?'<span style="color:var(--teal-2)">Đã gửi · '+E(x.time)+(x.meet?' · có Meet':'')+'</span>'+(x.warn?'<br><span style="color:#b07810">'+E(x.warn)+'</span>':''):'<span style="color:var(--rust)">'+E(x.error)+'</span>')+'</td></tr>'; }).join('')+'</tbody></table></div>';
  var dis=(I.sending||!SEL.length||SEL.length>40)?' disabled':'';
  h+='<div class="inv-btns"><button class="inv-b" onclick="__ctvInv.send(true)"'+(I.sending||!SEL.length?' disabled':'')+' title="Tạo 1 lịch mời riêng brian.pham@bigx.vn để xem thư hiển thị thế nào; không mời ứng viên, không ghi file">Gửi thử cho tôi</button>'+
    (I.confirm?'<button class="inv-b" onclick="__ctvInv.set(\'confirm\',false,1)">Huỷ</button><button class="inv-b pri"'+dis+' onclick="__ctvInv.send(false)">Xác nhận gửi '+SEL.length+' thư mời</button>'
      :'<button class="inv-b pri"'+dis+' onclick="__ctvInv.set(\'confirm\',true,1)">'+(I.sending?'Đang gửi…':'Gửi '+SEL.length+' thư mời')+'</button>')+'</div>'+
    '<div class="ctv-s" style="margin:10px 0 0">Gửi xong, file Đăng ký tự ghi <b>Ngày phỏng vấn</b> cho đúng những người đã gửi; các cột khác (kể cả Trạng thái liên hệ) giữ nguyên.</div></div>';
  return h;
}
function rerender(){ if(window.currentTab===TAB) render(); }
window.__ctvSub=function(v){ S.sub=v; rerender(); };
window.__ctvInv={
  set:function(k,v,re){ S.inv[k]=v; if(k!=='confirm') S.inv.confirm=false; if(re){ var a=document.activeElement, id=a&&a.id, pos=a&&a.selectionStart; rerender(); if(id){ var n=document.getElementById(id); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } } } },
  sel:function(m,on){ if(on) S.inv.sel[m]=1; else delete S.inv.sel[m]; S.inv.confirm=false; rerender(); },
  all:function(on){ invList((S.data&&S.data.rows)||[]).forEach(function(r){ if(on) S.inv.sel[r.maCtv]=1; else delete S.inv.sel[r.maCtv]; }); S.inv.confirm=false; rerender(); },
  guest:function(g,on){ S.inv.guests[g]=on?1:0; S.inv.confirm=false; rerender(); },
  send:function(test){
    var I=S.inv, SEL=invSelected((S.data&&S.data.rows)||[]); if(!SEL.length||I.sending) return;
    I.sending=true; I.confirm=false; I.res=null; I.msg=test?'Đang gửi thử…':'Đang gửi '+SEL.length+' thư mời… (khoảng 1–2 giây / người)'; rerender();
    var body=JSON.stringify({ key:API_KEY, action:'ctvInvite', test:!!test, ids:SEL.map(function(r){return r.maCtv;}), title:I.title, desc:I.desc, date:I.date, start:I.start, gap:+I.gap||0,
      guests:INV_GUESTS.filter(function(g){return I.guests[g];}) });
    var opt={ method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:body };
    (window.bxAuthedFetch?window.bxAuthedFetch(API_URL,opt):fetch(API_URL,opt))
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d.ok){ I.msg='<span style="color:var(--rust)">Không gửi được: '+E(d.error||'lỗi')+'</span>'; return; }
        I.res=d.results||[];
        if(d.test) I.msg=d.sent?'Đã gửi thử 1 lịch tới brian.pham@bigx.vn · mở Gmail/Calendar để xem thư.':'<span style="color:var(--rust)">Gửi thử chưa được, xem lỗi bên dưới.</span>';
        else { I.msg='Đã gửi <b>'+d.sent+'</b>/'+I.res.length+' thư mời.'; I.res.forEach(function(x){ if(x.ok) delete I.sel[x.ma]; }); }
      })
      .catch(function(e){ I.msg='<span style="color:var(--rust)">Lỗi kết nối: '+E(e.message)+'</span>'; })
      .then(function(){ I.sending=false; if(I.day) I.day.stale=true; I.conf=null; rerender(); if(!S.loading) load(); });
  }
};

/* ---------- 6d. [28/10/2026] Tab con "Tiến độ phỏng vấn" — mockup duyệt 28/10/2026 ----------
   Đọc lịch hr@ (chỉ lịch có "CTV Booking KOC", bỏ [THỬ]/đã huỷ) qua API ?action=ctvStats; đếm số buổi / host / ngày.
   Admin + người xem đều thấy (chỉ đọc). */
var TD_HOSTS=['kim.nguyen@bigx.vn','uyen.nguyen@bigx.vn','nam.nguyen@bigx.vn','huy.nguyen@bigx.vn','dung.tong@bigx.vn','an.nguyen@bigx.vn'], TD_SHARED='ecom-drive@bigx.vn', TD_MAX=6;
S.td=S.td||{ view:'tuan', off:0, data:null, key:'', loading:false, error:null, day:null };
function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function tdRange(){
  var T=S.td, t=d0(new Date()), a, b;
  if(T.view==='all'){ var m0=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)); a=new Date(CTV_START+'T00:00'); b=new Date(m0.getFullYear(),m0.getMonth(),m0.getDate()+6); }
  else if(T.view==='thang'){ a=new Date(t.getFullYear(),t.getMonth()+T.off,1); b=new Date(a.getFullYear(),a.getMonth()+1,0); }
  else { var len=T.view==='14'?14:7, m=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)); a=new Date(m.getFullYear(),m.getMonth(),m.getDate()+T.off*len); b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+len-1); }
  var days=[]; for(var d=new Date(a); d<=b; d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)) days.push(d);
  return { a:a, b:b, days:days };
}
/* [04/11/2026] Tăng tốc + luôn khớp lịch hr@bigx.vn:
   - Đọc 1 lần cho 6 tuần gần nhất (tuần này + 5 tuần trước) → chuyển tuần / lịch sử KPI ra ngay, không gọi API lại.
   - Lưu tạm trên máy (localStorage) → mở tab hiện ngay bản lần trước, rồi tải bản mới ở nền.
   - Mỗi lần đọc THAY TOÀN BỘ dữ liệu cũ → lịch bị sửa / xoá trên hr@ cập nhật đúng.
   - Tự đọc lại mỗi 60 giây khi đang mở tab Tiến độ phỏng vấn + khi quay lại cửa sổ; nút ⟳ Làm mới.
   - Khoảng ngoài 6 tuần (14 ngày / Tháng / tuần cũ hơn): đọc theo khoảng như trước, có nhớ tạm trong phiên. */
var LSC='bigx_ctv_cal_v1', CAL_WEEKS=6, KPI_WEEK=50;
S.cal=S.cal||{ ev:null, from:'', to:'', at:0, loading:false, error:null, errAt:0 };
try{ var c1=JSON.parse(localStorage.getItem(LSC)||'null'); if(c1&&c1.ev&&!S.cal.ev){ S.cal.ev=c1.ev; S.cal.from=c1.from; S.cal.to=c1.to; S.cal.at=c1.at||0; } }catch(e){}
var CTV_START='2026-10-19'; /* [04/11/2026] tuần bắt đầu làm CTV (form có người đăng ký đầu tiên 22/10/2026) — chế độ "Từ đầu tới nay" tính từ đây */
function calWin(){ var t=d0(new Date()), m=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)), a=ymd(new Date(m.getFullYear(),m.getMonth(),m.getDate()-7*(CAL_WEEKS-1)));
  return { a:a<CTV_START?a:CTV_START, b:ymd(new Date(m.getFullYear(),m.getMonth(),m.getDate()+6)) }; }
/* đọc lịch theo từng đoạn ≤ 42 ngày (khoảng quá dài API trả rỗng) rồi ghép lại */
function calChunks(a,b){ var out=[], x=new Date(a+'T00:00'), e=new Date(b+'T00:00');
  while(x<=e){ var y=new Date(x.getFullYear(),x.getMonth(),x.getDate()+41); if(y>e) y=e; out.push([ymd(x),ymd(y)]); x=new Date(y.getFullYear(),y.getMonth(),y.getDate()+1); } return out; }
function calFetch(a,b){ var url=API_URL+'?action=ctvStats&from='+a+'&to='+b;
  return (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'}))
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&(d.error||d.reason))||'lỗi'); return d.events||[]; }); }
function calStale(){ return !S.cal.ev || Date.now()-(S.cal.at||0)>55000 || S.cal.from!==calWin().a || S.cal.to!==calWin().b; }
function hhmm(t){ var d=new Date(t); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function tdStampTxt(){ var T=S.td, at=T.src==='cal'?S.cal.at:(T.at||0), busy=T.src==='cal'?S.cal.loading:T.loading;
  return '<span style="color:var(--faint)">'+(at?'Cập nhật '+hhmm(at):'Chưa đọc')+(busy?' · đang làm mới…':' · tự làm mới mỗi 1 phút')+
    (S.cal.error&&T.src==='cal'&&S.cal.ev?' · <span style="color:var(--rust)">lần đọc gần nhất lỗi, đang hiện bản lưu</span>':'')+'</span> · <a href="javascript:void(0)" class="ctv-lk" onclick="__ctvTd.reload()">⟳ Làm mới</a>'; }
function tdStamp(){ var el=document.getElementById('ctv-tdup'); if(el) el.innerHTML=tdStampTxt(); }
function calLoad(n){
  if(S.cal.loading) return; var W=calWin(); S.cal.loading=true; tdStamp(); if(n==null) n=1;
  var acc=[];
  calChunks(W.a,W.b).reduce(function(p,c){ return p.then(function(){ return calFetch(c[0],c[1]).then(function(e){ acc=acc.concat(e); }); }); },Promise.resolve())
    .then(function(){
      var ev=acc, same=!!S.cal.ev && S.cal.from===W.a && S.cal.to===W.b && JSON.stringify(S.cal.ev)===JSON.stringify(ev);
      S.cal.ev=ev; S.cal.from=W.a; S.cal.to=W.b; S.cal.at=Date.now(); S.cal.error=null; S.cal.loading=false;
      try{ localStorage.setItem(LSC,JSON.stringify({ev:ev,from:W.a,to:W.b,at:S.cal.at})); }catch(e){}
      if(window.currentTab===TAB && S.sub==='td'){ if(!same || !S.td.data) rerender(); else tdStamp(); } })
    .catch(function(e){
      if(n>0){ S.cal.loading=false; setTimeout(function(){ calLoad(n-1); },1500); return; }
      S.cal.loading=false; S.cal.error=e.message||'lỗi'; S.cal.errAt=Date.now();
      if(window.currentTab===TAB && S.sub==='td') rerender(); });
}
/* khoảng đang xem nằm trong 6 tuần → lấy từ bộ nhớ lịch, trả true */
function tdSync(){
  var T=S.td, R=tdRange(), W=calWin(), a=ymd(R.a), b=ymd(R.b); if(a<W.a || b>W.b) return false;
  T.key=a+'_'+b; T.src='cal';
  if(S.cal.ev && S.cal.from<=a && S.cal.to>=b){ T.data={ ok:true, events:S.cal.ev.filter(function(e){ return e.d>=a && e.d<=b; }) }; T.loading=false; T.error=null; }
  else { T.data=null; T.loading=S.cal.loading || !S.cal.error; T.error=S.cal.loading?null:S.cal.error; }
  return true;
}
function tdLoad(force){
  var T=S.td;
  if(tdSync()){ if(force || (calStale() && (!S.cal.error || Date.now()-(S.cal.errAt||0)>30000))) calLoad(); return; }
  var R=tdRange(), key=ymd(R.a)+'_'+ymd(R.b); T.mem=T.mem||{};
  if(!force && T.src==='rng' && T.key===key && (T.data||T.loading)) return;
  T.key=key; T.src='rng'; T.error=null; T.data=T.mem[key]||null; T.at=T.data?T.data.__at:0; T.loading=true;
  var url=API_URL+'?action=ctvStats&from='+ymd(R.a)+'&to='+ymd(R.b);
  (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'})).then(function(r){ return r.json(); })
    .then(function(d){ if(T.key!==key) return; if(d.ok){ d.__at=Date.now(); T.data=d; T.mem[key]=d; T.at=d.__at; } else if(!T.data) T.error=d.error||d.reason||'lỗi'; })
    .catch(function(e){ if(T.key===key && !T.data) T.error=e.message; })
    .then(function(){ if(T.key===key){ T.loading=false; if(S.sub==='td') rerender(); } });
}
var DAY_TGT=Math.round(KPI_WEEK/7);
function dlk(k){ var p=k.split('-'); return p[2]+'/'+p[1]; }
function dayCol(v,k,today){ return k>today?'var(--faint)':v>=DAY_TGT?'var(--teal-2)':k<today?'var(--rust)':'#b07810'; }
function kpiHero(K,keys){
  var cur=!K.past&&!K.future, ok=!K.thieu, b1, b2='';
  if(K.past) b1=ok?['ok','Đạt KPI tuần']:['er','Thiếu '+K.thieu+' lịch · '+K.pct+'%'];
  else if(K.future) b1=['in','Tuần chưa bắt đầu'];
  else if(ok) b1=['ok','Đã đủ KPI tuần'];
  else { b1=K.diff>0?['ok','Vượt nhịp +'+K.diff+' · mốc hôm nay '+K.moc]:K.diff===0?['ok','Đúng nhịp · mốc hôm nay '+K.moc]:['wa','Chậm nhịp '+K.diff+' · mốc hôm nay '+K.moc];
    b2='<span class="ctv-bd wa">Còn thiếu '+K.thieu+' · hạn CN '+dlk(keys[6])+'</span>'; }
  var C=2*Math.PI*50, ring='<svg class="ctv-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" style="fill:none;stroke:var(--paper-2);stroke-width:12"/>'+
    '<circle cx="60" cy="60" r="50" transform="rotate(-90 60 60)" style="fill:none;stroke:var(--teal-2);stroke-width:12;stroke-linecap:round;stroke-dasharray:'+(C*K.pct/100).toFixed(1)+' '+C.toFixed(1)+'"/>'+
    '<text x="60" y="60" text-anchor="middle" style="fill:var(--ink);font-size:24px;font-weight:700">'+K.pct+'%</text><text x="60" y="78" text-anchor="middle" style="fill:var(--faint);font-size:8.5px;letter-spacing:.1em">KPI TUẦN</text></svg>';
  return '<div class="ctv-card ctv-hero"><div><div class="ctv-ml">KPI tuần · '+KPI_WEEK+' meeting · '+dlk(keys[0])+' – '+dlk(keys[6])+' · tạo lịch = 1 meeting</div>'+
    '<div class="ctv-big">'+K.n+' <small>/ '+KPI_WEEK+' meeting</small></div>'+
    '<div class="ctv-bds"><span class="ctv-bd '+b1[0]+'">'+b1[1]+'</span>'+b2+'</div>'+
    '<div class="ctv-pbar"><i style="width:'+K.pct+'%"></i>'+(cur?'<b style="left:'+(K.done/7*100).toFixed(1)+'%"><span>mốc '+dlk(keys[K.done-1])+' · '+K.moc+'</span></b>':'')+'</div>'+
    '<div class="ctv-lg"><span><i style="background:var(--teal-2)"></i>Đã tạo lịch '+K.n+'</span><span><i style="background:var(--paper-2);border:1px solid var(--line)"></i>Còn thiếu '+K.thieu+'</span>'+(cur?'<span>┆ Mốc phải đạt tới hôm nay ('+KPI_WEEK+' ÷ 7 ngày)</span>':'')+'</div></div>'+ring+'</div>';
}
function paceChart(K,N,keys,today){
  var cum=[], c=0, lastI=-1; keys.forEach(function(k,i){ c+=N[k]; cum.push(c); if(N[k]||k<=today) lastI=i; });
  if(K.past) lastI=6;
  var ymax=Math.max(KPI_WEEK,c), Y=function(v){ return (195-v/ymax*175).toFixed(1); }, X=function(i){ return 76+i*71.5; };
  var g='', DW=['T2','T3','T4','T5','T6','T7','CN'];
  [0,.25,.5,.75,1].forEach(function(f){ var v=Math.round(ymax*f); g+='<line x1="40" x2="545" y1="'+Y(v)+'" y2="'+Y(v)+'" style="stroke:var(--line)"/><text x="34" y="'+(+Y(v)+3)+'" text-anchor="end" style="fill:var(--faint);font-size:10px">'+v+'</text>'; });
  g+='<line x1="40" x2="545" y1="'+Y(KPI_WEEK)+'" y2="'+Y(KPI_WEEK)+'" style="stroke:var(--rust);stroke-dasharray:2 3"/><text x="545" y="'+(+Y(KPI_WEEK)-5)+'" text-anchor="end" style="fill:var(--rust);font-size:10px">KPI '+KPI_WEEK+'</text>';
  keys.forEach(function(k,i){ if(N[k]) g+='<rect x="'+(X(i)-14)+'" y="'+Y(N[k])+'" width="28" height="'+(195-Y(N[k])).toFixed(1)+'" rx="3" style="fill:var(--teal-2);opacity:.35"/>'; });
  g+='<polyline points="'+keys.map(function(k,i){ return X(i)+','+Y(KPI_WEEK*(i+1)/7); }).join(' ')+'" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:5 4"/>';
  if(lastI>=0){ var pts=cum.slice(0,lastI+1).map(function(v,i){ return X(i)+','+Y(v); });
    g+='<polyline points="'+pts.join(' ')+'" style="fill:none;stroke:var(--teal-2);stroke-width:3"/>'+pts.map(function(p){ var q=p.split(','); return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="4" style="fill:var(--teal-2)"/>'; }).join(''); }
  if(K.thieu && !K.past && lastI>=0) g+='<line x1="'+X(6)+'" x2="'+X(6)+'" y1="'+Y(cum[lastI])+'" y2="'+Y(KPI_WEEK)+'" style="stroke:#b07810;stroke-width:2"/><text x="'+(X(6)-8)+'" y="'+((+Y(cum[lastI])+ +Y(KPI_WEEK))/2+4)+'" text-anchor="end" style="fill:#b07810;font-size:11px;font-weight:600">thiếu '+K.thieu+' tới hạn CN</text>';
  keys.forEach(function(k,i){ g+='<text x="'+X(i)+'" y="214" text-anchor="middle" style="fill:'+(k===today?'#8db33a':'var(--faint)')+';font-size:10px">'+DW[i]+(k===today?' · nay':'')+'</text>'; });
  return '<div class="ctv-card"><div class="ctv-h">Nhịp tích luỹ trong tuần</div><div class="ctv-s">Đường đậm = lịch đã tạo cộng dồn · đường đứt = nhịp chuẩn '+KPI_WEEK+' ÷ 7 ngày · cột = số lịch trong ngày</div>'+
    '<svg viewBox="0 0 560 222" width="100%" role="img" aria-label="Nhịp tích luỹ">'+g+'</svg></div>';
}
function weekHist(){
  var W=calWin(), m0=new Date(W.a+'T00:00'), cur=new Date(W.b+'T00:00'); cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()-6);
  if(!S.cal.ev || S.cal.from>W.a) return '<div class="ctv-card"><div class="ctv-h">Lịch sử KPI theo tuần</div><div class="ctv-empty">'+(S.cal.loading?'Đang đọc lịch 6 tuần…':'Chưa có dữ liệu.')+'</div></div>';
  var rows='';
  for(var i=0;i<CAL_WEEKS;i++){ var a=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()-7*i), b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+6), ka=ymd(a), kb=ymd(b);
    var n=S.cal.ev.filter(function(e){ return e.d>=ka && e.d<=kb; }).length, pct=Math.round(n/KPI_WEEK*100), now=i===0, ok=n>=KPI_WEEK;
    var col=ok?'var(--teal-2)':now?'var(--teal-2)':pct>=80?'#b07810':'var(--rust)';
    var st=now?'<span class="ctv-bd '+(ok?'ok':'wa')+'">'+(ok?'Đạt':'Đang chạy')+' · '+pct+'%</span>':ok?'<span class="ctv-bd ok">Đạt · '+pct+'%</span>':'<span class="ctv-bd '+(pct>=80?'wa':'er')+'">Thiếu '+(KPI_WEEK-n)+' · '+pct+'%</span>';
    rows+='<tr style="cursor:pointer'+(S.td.view==='tuan'&&S.td.off===-i?';background:rgba(141,179,58,0.08)':'')+'" onclick="__ctvTd.week('+(-i)+')"><td class="nw">'+dd(a)+' – '+dd(b)+'</td><td style="text-align:center;font-weight:600">'+n+'</td><td><div class="ctv-mb"><i style="width:'+Math.min(100,pct)+'%;background:'+col+'"></i><b></b></div></td><td class="nw">'+st+'</td></tr>'; }
  return '<div class="ctv-card"><div class="ctv-h">Lịch sử KPI theo tuần</div><div class="ctv-s">So với KPI '+KPI_WEEK+' meeting/tuần · vạch = '+KPI_WEEK+' · bấm 1 tuần để xem tuần đó</div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Tuần</th><th style="text-align:center">Meeting</th><th>Tiến độ</th><th>Kết quả</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
/* [04/11/2026] KPI nhận CTV — TÁCH RIÊNG khỏi KPI meeting: nguồn = file Đăng ký (rows từ ?action=ctv),
   tuần = tuần (T2–CN) của cột "Ngày phỏng vấn" (ngayLienHe), kết quả = cột "Trạng thái liên hệ". KPI 50 người nhận/tuần. */
var KPI_NHAN=50;
var NK={ nhan:['Nhận CTV','var(--teal-2)'], loai:['Loại','var(--rust)'], tuchoi:['Từ chối','#c8402f'], khongph:['Không phản hồi','#636369'], cho:['Chờ kết quả','#b07810'] };
function nkOf(r){ var v=lhOf(r); return v==='nhan'||v==='loai'||v==='tuchoi'||v==='khongph'?v:'cho'; }
function nhanWeek(rows,a,b){ var o={pv:0,nhan:0,loai:0,tuchoi:0,khongph:0,cho:0,byDay:{}};
  rows.forEach(function(r){ var d=pd(r.ngayLienHe); if(!d) return; var k=ymd(d0(d)); if(k<a||k>b) return; var c=nkOf(r); o.pv++; o[c]++;
    var D=o.byDay[k]=o.byDay[k]||{pv:0,nhan:0,loai:0,tuchoi:0,khongph:0,cho:0}; D.pv++; D[c]++; });
  o.nPv=o.nhan; o.kq=o.nPv+o.loai+o.tuchoi+o.khongph;
  // [06/11/2026] KPI nhận = số "Nhận CTV" có Ngày bắt đầu trong tuần (tab Theo dõi Group); nPv = số nhận trong nhóm phỏng vấn tuần này (để tính tỷ lệ)
  o.nhan=((S.data&&S.data.group)||[]).filter(function(g){ var d=pd(g.batDau); if(!d||!/nhận ctv/i.test(String(g.trangThai||''))) return false; var k=ymd(d0(d)); return k>=a&&k<=b; }).length;
  return o; }
function sbar(o,base,h){ return '<div class="ctv-sbar" style="height:'+(h||18)+'px">'+['nhan','loai','tuchoi','khongph','cho'].map(function(c){ return o[c]?'<i style="width:'+(o[c]/base*100).toFixed(1)+'%;background:'+NK[c][1]+'"></i>':''; }).join('')+'</div>'; }
function nhanBlock(rows,keys,today){
  var a=keys[0], b=keys[6], o=nhanWeek(rows,a,b), K=kpiWeek(null,(function(){ var N={}; keys.forEach(function(k){ N[k]=o.byDay[k]?o.byDay[k].nhan:0; }); return N; })(),keys,today);
  K.n=o.nhan; K.thieu=Math.max(0,KPI_NHAN-o.nhan); K.pct=Math.min(100,Math.round(o.nhan/KPI_NHAN*100)); K.diff=o.nhan-Math.round(KPI_NHAN*K.done/7); K.moc=Math.round(KPI_NHAN*K.done/7); K.per=K.left>0&&K.thieu>0?Math.ceil(K.thieu/K.left):0;
  var cur=!K.past&&!K.future, rate=o.kq?o.nPv/o.kq:null, rPv=o.pv?Math.round(o.nPv/o.pv*100):0, du=rate!=null?Math.round(o.nhan+o.cho*rate):null;
  var b1=K.past?(K.thieu?['er','Thiếu '+K.thieu+' · '+K.pct+'%']:['ok','Đạt KPI nhận']):K.future?['in','Tuần chưa bắt đầu']:!K.thieu?['ok','Đã đủ KPI nhận']:K.diff>=0?['ok',(K.diff?'Vượt nhịp +'+K.diff:'Đúng nhịp')+' · mốc hôm nay '+K.moc]:['wa','Chậm nhịp '+K.diff+' · mốc hôm nay '+K.moc];
  var C=2*Math.PI*50, ring='<svg class="ctv-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" style="fill:none;stroke:var(--paper-2);stroke-width:12"/>'+
    '<circle cx="60" cy="60" r="50" transform="rotate(-90 60 60)" style="fill:none;stroke:var(--teal-2);stroke-width:12;stroke-linecap:round;stroke-dasharray:'+(C*K.pct/100).toFixed(1)+' '+C.toFixed(1)+'"/>'+
    '<text x="60" y="60" text-anchor="middle" style="fill:var(--ink);font-size:24px;font-weight:700">'+K.pct+'%</text><text x="60" y="78" text-anchor="middle" style="fill:var(--faint);font-size:8.5px;letter-spacing:.1em">KPI NHẬN</text></svg>';
  var h='<div class="ctv-sep"><b>KPI nhận CTV · '+dlk(a)+' – '+dlk(b)+'</b><span class="ln"></span><span class="ctv-ml">nhận CTV theo Ngày bắt đầu (Theo dõi Group) · phỏng vấn theo Ngày phỏng vấn</span></div>';
  h+='<div class="ctv-card ctv-hero"><div><div class="ctv-ml">KPI tuần · '+KPI_NHAN+' người nhận CTV · tính theo tuần của Ngày bắt đầu (T2–CN)</div>'+
    '<div class="ctv-big">'+o.nhan+' <small>/ '+KPI_NHAN+' nhận CTV</small></div>'+
    '<div class="ctv-bds"><span class="ctv-bd '+b1[0]+'">'+b1[1]+'</span><span class="ctv-bd in">Tỷ lệ nhận '+rPv+'% ('+o.nPv+'/'+o.pv+' phỏng vấn tuần này)</span>'+(o.cho?'<span class="ctv-bd wa">'+o.cho+' người chờ kết quả</span>':'')+'</div>'+
    '<div style="position:relative">'+sbar({nhan:o.nPv,loai:o.loai,tuchoi:o.tuchoi,khongph:o.khongph,cho:o.cho},Math.max(KPI_NHAN,o.pv))+(cur?'<b class="ctv-mk" style="left:'+(K.done/7*100*KPI_NHAN/Math.max(KPI_NHAN,o.pv)).toFixed(1)+'%"><span>mốc '+dlk(today)+' · '+K.moc+'</span></b>':'')+'</div>'+
    '<div class="ctv-lg">'+['nhan','loai','tuchoi','khongph','cho'].filter(function(c){ return c!=='khongph'||o.khongph; }).map(function(c){ return '<span><i style="background:'+NK[c][1]+'"></i>'+(c==='nhan'?'Nhận (trong PV tuần này) '+o.nPv:NK[c][0]+' '+o[c])+'</span>'; }).join('')+
      (o.pv<KPI_NHAN?'<span><i style="background:var(--paper-2);border:1px solid var(--line)"></i>Chưa có người phỏng vấn '+(KPI_NHAN-o.pv)+' (tới mốc '+KPI_NHAN+')</span>':'')+'</div></div>'+ring+'</div>';
  h+='<div class="ctv-kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">'+
    kpi('Nhận CTV tuần này',o.nhan+' / '+KPI_NHAN,K.thieu?(K.past?'thiếu '+K.thieu:'còn thiếu '+K.thieu+(K.left&&cur?' · cần ≈'+K.per+'/ngày':'')):'đã đủ KPI',K.past&&K.thieu?'var(--rust)':'var(--teal-2)')+
    kpi('Tỷ lệ nhận (đã có kết quả)',rate==null?'—':Math.round(rate*100)+'%',o.kq?o.nPv+' nhận / '+o.kq+' có kết quả':'chưa ai có kết quả')+
    kpi('Chờ kết quả',o.cho,'"Đã liên hệ" / chưa cập nhật',o.cho?'#b07810':'')+
    kpi('Dự kiến cuối tuần',du==null?'—':'≈ '+du,du==null?'chưa đủ dữ liệu':o.nhan+' + '+o.cho+' chờ × '+Math.round(rate*100)+'% · nếu giữ tỷ lệ')+'</div>';
  var DW=['T2','T3','T4','T5','T6','T7','CN'];
  var days='<div class="ctv-days">'+keys.map(function(k,i){ var D=o.byDay[k]; var tx=D?['nhan','loai','tuchoi','khongph','cho'].filter(function(c){return D[c];}).map(function(c){ return D[c]+' '+({nhan:'nhận',loai:'loại',tuchoi:'từ chối',khongph:'không PH',cho:'chờ'})[c]; }).join(' · '):'';
    return '<div class="ctv-day'+(k===today?' td':'')+'"><div class="ctv-ml">'+DW[i]+' '+dlk(k).slice(0,2)+'</div><div class="n"'+(D?'':' style="color:var(--faint)"')+'>'+(D?D.pv:0)+'</div>'+(D?sbar(D,D.pv,6):'<div class="ctv-sbar" style="height:6px"></div>')+'<div class="x">'+tx+'</div></div>'; }).join('')+'</div>';
  var it=[];
  if(K.past) it.push([K.thieu?'er':'ok',K.thieu?'Tuần này nhận '+o.nhan+'/'+KPI_NHAN+' CTV, thiếu '+K.thieu+'.':'Đạt KPI nhận: '+o.nhan+'/'+KPI_NHAN+' CTV.']);
  else if(K.future) it.push(['in','Tuần chưa bắt đầu · đã có '+o.pv+' người hẹn phỏng vấn.']);
  else it.push([K.thieu?(K.diff>=0?'ok':'wa'):'ok','Đã nhận '+o.nhan+' CTV bắt đầu trong tuần · phỏng vấn tuần này '+o.pv+' người, nhận '+o.nPv+' ('+rPv+'%)'+(K.thieu?'; còn thiếu '+K.thieu+' để đạt '+KPI_NHAN+'.':' — đã đủ KPI.')]);
  if(o.cho) it.push(['wa',o.cho+' người đã phỏng vấn / hẹn phỏng vấn còn chờ kết quả (cột Trạng thái liên hệ chưa ghi Nhận / Loại / Từ chối).']);
  if(rate!=null && o.kq>=5) it.push(['in','Trong số đã có kết quả, tỷ lệ nhận '+Math.round(rate*100)+'% ('+o.nPv+'/'+o.kq+').'+(du!=null&&!K.past&&o.cho?' Nếu giữ tỷ lệ này, cuối tuần dự kiến ≈'+du+' CTV.':'')]);
  if(!K.past && o.pv<KPI_NHAN) it.push(['wa','Mới có '+o.pv+' người phỏng vấn trong tuần — dù nhận hết vẫn chưa đủ '+KPI_NHAN+'; cần thêm ít nhất '+(KPI_NHAN-o.pv)+' người phỏng vấn.']);
  var col={er:'var(--rust)',wa:'#b07810',ok:'var(--teal-2)',in:'#8db33a'};
  var hist=nhanHist(rows);
  h+='<div class="ctv-g2"><div class="ctv-card"><div class="ctv-h">Theo ngày phỏng vấn</div><div class="ctv-s">Mỗi ô = số người có Ngày phỏng vấn hôm đó, chia theo kết quả hiện tại</div>'+days+
    '<div class="ctv-ev"><b>● ĐÁNH GIÁ TỰ ĐỘNG</b>'+it.map(function(x){ return '<div><span class="ctv-dot" style="background:'+col[x[0]]+'"></span>'+x[1]+'</div>'; }).join('')+'</div></div>'+hist+'</div>';
  return h;
}
/* [04/11/2026] Chế độ "Từ đầu tới nay" — mockup duyệt 04/11/2026. Tổng kết từ tuần CTV_START tới hết tuần này. */
function allPage(rows,ev,nav,rng,R,today){
  var a=ymd(R.a), b=ymd(R.b), weeks=[], x=new Date(R.a);
  while(ymd(x)<=b){ var y=new Date(x.getFullYear(),x.getMonth(),x.getDate()+6); weeks.push([ymd(x),ymd(y),new Date(x)]); x=new Date(x.getFullYear(),x.getMonth(),x.getDate()+7); }
  function inW(k,w){ return k>=w[0] && k<=w[1]; }
  var regs=rows.map(function(r){ var d=pd(r.ngay); return d?ymd(d0(d)):null; });
  var W=weeks.map(function(w){ var o=nhanWeek(rows,w[0],w[1]);
    o.dk=regs.filter(function(k){ return k&&inW(k,w); }).length;
    o.pass=rows.filter(function(r,i){ return regs[i]&&inW(regs[i],w)&&hrOf(r)==='pass'; }).length;
    o.meet=ev.filter(function(e){ return inW(e.d,w); }).length; o.full=w[1]<today; o.w=w; return o; });
  var T={dk:0,pass:0,meet:0,pv:0,nhan:0,nPv:0,loai:0,tuchoi:0,khongph:0,cho:0}; W.forEach(function(o){ Object.keys(T).forEach(function(k){ T[k]+=o[k]; }); });
  var nW=W.length, full=W.filter(function(o){return o.full;}), okM=full.filter(function(o){return o.meet>=KPI_WEEK;}).length, okN=full.filter(function(o){return o.nhan>=KPI_NHAN;}).length;
  var kq=T.nPv+T.loai+T.tuchoi+T.khongph, rate=T.pv?T.nPv/T.pv:0;
  var hrAll={pass:0,fail:0,chua:0,can:0}; rows.forEach(function(r,i){ if(regs[i]&&regs[i]>=a) hrAll[hrOf(r)]++; });
  var gaps=[]; rows.forEach(function(r){ var p=pd(r.ngay), q=pd(r.ngayLienHe); if(p&&q){ var g=(d0(q)-d0(p))/864e5; if(g>=0) gaps.push(g); } }); gaps.sort(function(u,v){return u-v;});
  var gAvg=gaps.length?gaps.reduce(function(s,v){return s+v;},0)/gaps.length:null, gMed=gaps.length?gaps[Math.floor(gaps.length/2)]:null;
  var passNo=rows.filter(function(r){ var c=lhOf(r); return hrOf(r)==='pass' && !pd(r.ngayLienHe) && (c==='da'||c==='chua'); }).length;
  function kp(l,v,d,c){ return kpi(l,v,d,c); }
  var h='<div class="ctv-card" style="margin-bottom:14px">'+nav+'<div class="ctv-h">Tổng kết từ đầu tới nay</div><div class="ctv-s">'+rng+' · '+nW+' tuần ('+full.length+' tuần đủ'+(nW>full.length?' + tuần này':'')+') · tuần tính từ T2 → CN</div></div>';
  h+='<div class="ctv-kpis">'+
    kp('Đăng ký form',T.dk,'TB '+vn(T.dk/nW,1)+'/tuần')+
    kp('HR PASS',T.pass,pc(T.pass,T.dk)+'% · '+hrAll.fail+' FAIL · '+(hrAll.chua+hrAll.can)+' chưa review')+
    kp('Meeting (lịch hr@)',T.meet,'TB '+vn(T.meet/nW,1)+'/tuần · KPI '+KPI_WEEK+' · đạt '+okM+'/'+full.length+' tuần')+
    kp('Nhận CTV',T.nhan,'TB '+vn(T.nhan/nW,1)+'/tuần · KPI '+KPI_NHAN+' · đạt '+okN+'/'+full.length+' tuần','var(--teal-2)')+
    kp('Tỷ lệ nhận',pc(T.nPv,T.pv)+'%',T.nPv+' / '+T.pv+' phỏng vấn · '+pc(T.nPv,kq)+'% số có kết quả')+'</div>';
  // phễu
  var withPV=rows.filter(function(r,i){ return regs[i]&&regs[i]>=a&&pd(r.ngayLienHe); }).length, nhanAll=rows.filter(function(r,i){ return regs[i]&&regs[i]>=a&&lhOf(r)==='nhan'; }).length;
  var F=[['Đăng ký form',T.dk,''],['HR PASS',T.pass,pc(T.pass,T.dk)+'%'],['Có lịch phỏng vấn',withPV,pc(withPV,T.pass)+'% PASS'],['Nhận CTV',nhanAll,pc(nhanAll,withPV)+'% PV']];
  var fun=F.map(function(f){ return '<div class="ctv-fr"><span>'+f[0]+'</span><div class="t"><i style="width:'+(T.dk?f[1]/T.dk*100:0).toFixed(1)+'%"></i></div><span><b>'+f[1]+'</b> <em>'+f[2]+'</em></span></div>'; }).join('');
  var best=full.slice().sort(function(u,v){ return v.nhan-u.nhan || v.meet-u.meet; })[0];
  var rates=full.filter(function(o){return o.pv>=10;}).map(function(o){return o.nPv/o.pv;}), rLo=Math.min.apply(null,[rate].concat(rates)), rHi=Math.max.apply(null,[rate].concat(rates));
  var it=[];
  if(full.length) it.push([okM||okN?'ok':'er',(okM||okN?'Đạt KPI: meeting '+okM+'/'+full.length+' tuần, nhận '+okN+'/'+full.length+' tuần':'Chưa tuần nào đạt KPI '+KPI_WEEK+' meeting hay '+KPI_NHAN+' nhận')+(best?'; tốt nhất tuần '+dd(best.w[2])+': '+best.meet+' meeting · '+best.nhan+' nhận.':'.')]);
  if(rate>0){ var need=function(r){ return Math.ceil(KPI_NHAN/r); }, reg=T.pv&&T.dk?T.dk/T.pv:0;
    it.push(['wa','Hai KPI đang lệch nhau: tỷ lệ nhận '+Math.round(rLo*100)+(rHi>rLo+0.005?'–'+Math.round(rHi*100):'')+'% → muốn nhận '+KPI_NHAN+'/tuần cần ≈'+need(rHi)+(need(rLo)>need(rHi)?'–'+need(rLo):'')+' phỏng vấn/tuần'+(reg?' (≈'+Math.round(need(rate)*reg)+' đăng ký)':'')+'; chạy đủ '+KPI_WEEK+' meeting chỉ ra ≈'+Math.round(KPI_WEEK*rLo)+(rHi>rLo+0.005?'–'+Math.round(KPI_WEEK*rHi):'')+' CTV.']); }
  if(passNo) it.push(['wa',passNo+' người HR PASS chưa có lịch phỏng vấn (chưa có kết quả) — nguồn bù meeting nhanh nhất.']);
  if(gAvg!=null) it.push(['in','Từ đăng ký tới phỏng vấn: TB '+vn(gAvg,1)+' ngày (trung vị '+gMed+') · ≈'+(nhanAll?vn(T.dk/nhanAll,1):'—')+' đăng ký → 1 CTV.']);
  // host
  var H={}, sumH=0; TD_HOSTS.forEach(function(x){ H[x]=0; }); var shared=0;
  ev.forEach(function(e){ (e.hosts||[]).forEach(function(x){ if(H[x]!=null){ H[x]++; sumH++; } else if(x===TD_SHARED) shared++; }); });
  var hs=TD_HOSTS.slice().sort(function(u,v){ return H[v]-H[u]; }), hmx=Math.max(1,H[hs[0]]);
  if(sumH>=10 && hs.length>1){ var top2=H[hs[0]]+H[hs[1]]; if(top2/sumH>=0.5) it.push(['wa','Tải host lệch: '+hs[0].split('@')[0]+' + '+hs[1].split('@')[0]+' gánh '+pc(top2,sumH)+'% lượt host.']); }
  var hb='<div class="ctv-hb ctv-hbw">'+hs.map(function(x){ return '<div class="r"><span>'+x.split('@')[0]+'</span><div class="t"><i style="width:'+Math.round(H[x]/hmx*100)+'%"></i></div><span class="n">'+H[x]+' · '+pc(H[x],sumH)+'%</span></div>'; }).join('')+'</div>';
  // dữ liệu cần dọn
  var firstReg=regs.filter(Boolean).sort()[0]||a, pre=ev.filter(function(e){ return e.d<firstReg; }), noMa=ev.filter(function(e){ return !e.ma; });
  var cnt={}; ev.forEach(function(e){ if(e.ma){ var k=String(e.ma).toUpperCase(); cnt[k]=(cnt[k]||0)+1; } }); var dup=Object.keys(cnt).filter(function(k){ return cnt[k]>1; });
  var evMa={}; ev.forEach(function(e){ if(e.ma) evMa[String(e.ma).toUpperCase()]=1; });
  var pvNoEv=rows.filter(function(r){ var q=pd(r.ngayLienHe); return q && ymd(d0(q))>=a && r.maCtv && !evMa[String(r.maCtv).toUpperCase()]; });
  function dl2(k){ var p=k.split('-'); return p[2]+'/'+p[1]; }
  function grp(L){ var c={}, o=[]; L.forEach(function(e){ if(!c[e.d]){ c[e.d]=0; o.push(e.d); } c[e.d]++; }); o.sort(); return o.map(function(k){ return dl2(k)+(c[k]>1?' ×'+c[k]:''); }).join(', '); }
  var dq=[];
  if(pre.length) dq.push(pre.length+' lịch "CTV Booking KOC" trước khi có người đăng ký đầu tiên ('+grp(pre)+') — lịch thử? Lịch trong khoảng từ '+dd(R.a)+' vẫn được tính vào KPI.');
  if(noMa.length) dq.push(noMa.length+' lịch không ghi mã CTV ('+grp(noMa)+').');
  if(dup.length) dq.push(dup.length+' mã có nhiều lịch: '+dup.map(function(k){ return k+' ('+cnt[k]+')'; }).join(', ')+'.');
  if(pvNoEv.length) dq.push(pvNoEv.length+' người có Ngày phỏng vấn trong file nhưng không tìm thấy lịch: '+pvNoEv.slice(0,8).map(function(r){return E(r.maCtv);}).join(', ')+(pvNoEv.length>8?'…':'')+'.');
  var col={er:'var(--rust)',wa:'#b07810',ok:'var(--teal-2)',in:'#8db33a'};
  h+='<div class="ctv-g2"><div class="ctv-card"><div class="ctv-h">Phễu tổng từ đầu</div><div class="ctv-s">Người đăng ký từ '+dd(R.a)+' · mỗi người 1 dòng trong file Đăng ký</div><div class="ctv-fun2">'+fun+'</div>'+
    '<div class="ctv-ev"><b>● ĐÁNH GIÁ TỰ ĐỘNG (TOÀN KỲ)</b>'+it.map(function(q){ return '<div><span class="ctv-dot" style="background:'+col[q[0]]+'"></span>'+q[1]+'</div>'; }).join('')+'</div></div>'+
    '<div class="ctv-card"><div class="ctv-h">Tải host từ đầu</div><div class="ctv-s">Số buổi có mặt · lịch hr@ · ecom-drive (mail chung) '+shared+' buổi, không tính</div>'+hb+
    '<div class="ctv-h" style="margin-top:16px">Dữ liệu cần dọn</div><div class="ctv-s">Để KPI đếm đúng</div>'+(dq.length?'<ul class="bt-ctvtodo">'+dq.map(function(q){return '<li>'+q+'</li>';}).join('')+'</ul>':'<div style="font-size:12px;color:var(--faint)">Không thấy dữ liệu lệch.</div>')+'</div></div>';
  // bảng tuần
  function mb(v){ var p=Math.round(v/KPI_WEEK*100), c=v>=KPI_WEEK?'var(--teal-2)':p>=80?'#b07810':'var(--rust)'; return '<b>'+v+'</b><div class="ctv-mb" style="margin-top:4px"><i style="width:'+Math.min(100,p)+'%;background:'+c+'"></i><b></b></div>'; }
  var tr=W.slice().reverse().map(function(o){ return '<tr style="cursor:pointer" onclick="__ctvTd.goWeek(\''+o.w[0]+'\')"><td class="nw">'+dd(o.w[2])+' – '+dd(new Date(o.w[1]+'T00:00'))+(o.full?'':' <span style="color:var(--faint);font-size:11px">đang chạy</span>')+'</td><td style="text-align:center">'+o.dk+'</td><td style="text-align:center">'+o.pass+'</td><td>'+mb(o.meet)+'</td><td style="text-align:center">'+o.pv+'</td><td>'+mb(o.nhan)+'</td><td style="text-align:center;'+(o.cho?'color:#b07810':'')+'">'+o.cho+'</td><td style="text-align:center">'+(o.pv?pc(o.nPv,o.pv)+'%':'—')+'</td></tr>'; }).join('');
  tr+='<tr style="font-weight:700;border-top:1px solid var(--muted)"><td class="nw">Tổng '+nW+' tuần</td><td style="text-align:center">'+T.dk+'</td><td style="text-align:center">'+T.pass+'</td><td>'+T.meet+' <span style="color:var(--faint);font-weight:400;font-size:11px">· TB '+vn(T.meet/nW,1)+'/tuần</span></td><td style="text-align:center">'+T.pv+'</td><td style="color:var(--teal-2)">'+T.nhan+' <span style="color:var(--faint);font-weight:400;font-size:11px">· TB '+vn(T.nhan/nW,1)+'/tuần</span></td><td style="text-align:center">'+T.cho+'</td><td style="text-align:center">'+pc(T.nhan,T.pv)+'%</td></tr>';
  h+='<div class="ctv-card"><div class="ctv-h">KPI theo từng tuần (T2–CN)</div><div class="ctv-s">Đăng ký & PASS theo tuần đăng ký · Meeting theo lịch hr@ · Nhận theo tuần của Ngày bắt đầu · Phỏng vấn / Chờ theo tuần của Ngày phỏng vấn · vạch = KPI '+KPI_WEEK+' · bấm 1 tuần để xem chi tiết tuần đó</div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Tuần</th><th style="text-align:center">Đăng ký</th><th style="text-align:center">PASS</th><th>Meeting / '+KPI_WEEK+'</th><th style="text-align:center">PV (file)</th><th>Nhận / '+KPI_NHAN+'</th><th style="text-align:center">Chờ</th><th style="text-align:center">Tỷ lệ nhận</th></tr></thead><tbody>'+tr+'</tbody></table></div></div>';
  return h;
}
function nhanHist(rows){
  var W=calWin(), cur=new Date(W.b+'T00:00'); cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()-6); var tr='';
  for(var i=0;i<CAL_WEEKS;i++){ var a=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()-7*i), b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+6), ka=ymd(a), kb=ymd(b), o=nhanWeek(rows,ka,kb);
    var mt=S.cal.ev&&S.cal.from<=ka?S.cal.ev.filter(function(e){ return e.d>=ka&&e.d<=kb; }).length:'—', pct=Math.round(o.nhan/KPI_NHAN*100), ok=o.nhan>=KPI_NHAN, now=i===0;
    var st=ok?'<span class="ctv-bd ok">Đạt · '+pct+'%</span>':now?'<span class="ctv-bd wa">Đang chạy · '+pct+'%</span>':'<span class="ctv-bd '+(pct>=80?'wa':'er')+'">Thiếu '+(KPI_NHAN-o.nhan)+' · '+pct+'%</span>';
    tr+='<tr style="cursor:pointer'+(S.td.view==='tuan'&&S.td.off===-i?';background:rgba(141,179,58,0.08)':'')+'" onclick="__ctvTd.week('+(-i)+')"><td class="nw">'+dd(a)+' – '+dd(b)+'</td><td style="text-align:center;color:var(--faint)">'+mt+'</td><td style="text-align:center">'+o.pv+'</td><td style="text-align:center;font-weight:600;color:var(--teal-2)">'+o.nhan+'</td><td style="text-align:center">'+(o.loai+o.khongph)+' / '+o.tuchoi+'</td><td style="text-align:center;'+(o.cho?'color:#b07810':'')+'">'+o.cho+'</td><td style="text-align:center">'+(o.pv?Math.round(o.nPv/o.pv*100)+'%':'—')+'</td><td class="nw">'+st+'</td></tr>'; }
  return '<div class="ctv-card"><div class="ctv-h">Lịch sử KPI nhận theo tuần</div><div class="ctv-s">Nhận = theo Ngày bắt đầu · PV / Loại / Chờ = theo Ngày phỏng vấn · Meeting (lịch hr@) chỉ để đối chiếu · bấm 1 tuần để xem tuần đó</div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Tuần</th><th style="text-align:center">Meeting<br>(lịch)</th><th style="text-align:center">PV<br>(file)</th><th style="text-align:center">Nhận</th><th style="text-align:center">Loại / TC</th><th style="text-align:center">Chờ</th><th style="text-align:center">Tỷ lệ nhận</th><th>KPI '+KPI_NHAN+'</th></tr></thead><tbody>'+tr+'</tbody></table></div></div>';
}
/* KPI tuần: 50 lịch / 7 ngày (T2–CN). Tạo lịch = 1 meeting. */
function kpiWeek(R,N,keys,today){
  var n=keys.reduce(function(s,k){ return s+N[k]; },0), a=keys[0], b=keys[keys.length-1];
  var done=today<a?0:today>b?7:keys.indexOf(today)+1, moc=Math.round(KPI_WEEK*done/7), diff=n-moc, thieu=Math.max(0,KPI_WEEK-n), left=7-done;
  var per=left>0&&thieu>0?Math.ceil(thieu/left):0, pct=Math.min(100,Math.round(n/KPI_WEEK*100));
  return { n:n, done:done, moc:moc, diff:diff, thieu:thieu, left:left, per:per, pct:pct, past:today>b, future:today<a };
}
function tdPage(rows){
  tdSync();
  var T=S.td, R=tdRange(), today=ymd(d0(new Date()));
  var nav='<div class="ctv-seg">'+[['tuan','Tuần'],['14','14 ngày'],['thang','Tháng'],['all','Từ đầu tới nay']].map(function(o){ return '<button class="'+(T.view===o[0]?'on':'')+'" onclick="__ctvTd.view(\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div>';
  var rng='<a href="javascript:void(0)" class="ctv-lk" onclick="__ctvTd.move(-1)">‹ trước</a> · <b>'+dd(R.a)+' – '+dd(R.b)+'/'+R.b.getFullYear()+'</b> · <a href="javascript:void(0)" class="ctv-lk" onclick="__ctvTd.move(1)">sau ›</a>'+(T.off?' · <a href="javascript:void(0)" class="ctv-lk" onclick="__ctvTd.move(0)">về hiện tại</a>':'')+' · <span id="ctv-tdup">'+tdStampTxt()+'</span>';
  if(T.view==='all') rng='<b>'+dd(R.a)+' → nay ('+dd(d0(new Date()))+'/'+R.b.getFullYear()+')</b> · <span id="ctv-tdup">'+tdStampTxt()+'</span>';
  var h='';
  if(!T.data && !T.error) return h+'<div class="ctv-card">'+nav+'<div class="ctv-h">Số buổi phỏng vấn theo host · theo ngày</div><div class="ctv-s">'+rng+'</div><div class="ctv-empty">Đang đọc lịch HR BIGX…</div></div>';
  if(T.error && !T.data) return h+'<div class="ctv-card">'+nav+'<div class="ctv-h">Số buổi phỏng vấn theo host · theo ngày</div><div class="ctv-s">'+rng+'</div><div class="ctv-empty" style="color:var(--rust)">Không đọc được lịch: '+E(T.error)+' · <a href="javascript:void(0)" class="ctv-lk" onclick="__ctvTd.reload()">thử lại</a></div></div>';
  if(T.view==='all') return h+allPage(rows,T.data.events||[],nav,rng,R,today);
  var ev=T.data.events||[], hosts=TD_HOSTS.concat([TD_SHARED]);
  var M={}, N={}; R.days.forEach(function(d){ var k=ymd(d); N[k]=0; M[k]={}; hosts.forEach(function(x){ M[k][x]=0; }); });
  ev.forEach(function(e){ if(N[e.d]==null) return; N[e.d]++; (e.hosts||[]).forEach(function(x){ if(M[e.d][x]!=null) M[e.d][x]++; }); });
  var keys=R.days.map(ymd), tot={}, sumH=0, sumS=0, over=[];
  hosts.forEach(function(x){ tot[x]=keys.reduce(function(s,k){ return s+M[k][x]; },0); });
  TD_HOSTS.forEach(function(x){ sumH+=tot[x]; keys.forEach(function(k){ if(M[k][x]>TD_MAX) over.push([x,k,M[k][x]]); }); }); sumS=tot[TD_SHARED];
  var nBuoi=keys.reduce(function(s,k){ return s+N[k]; },0);
  var ecomSame=keys.every(function(k){ return M[k][TD_SHARED]===N[k]; });
  var best=keys.reduce(function(b,k){ return N[k]>(b?N[b]:-1)?k:b; },null);
  var busy=TD_HOSTS.reduce(function(b,x){ return tot[x]>(b?tot[b]:-1)?x:b; },null);
  var busyDays=busy?keys.filter(function(k){ return M[k][busy]>0; }).length:0;
  function sh(x){ return x.split('@')[0]; }
  function dl(k){ var p=k.split('-'); return p[2]+'/'+p[1]; }
  var DOW=['CN','T2','T3','T4','T5','T6','T7'];
  var KW=T.view==='tuan'?kpiWeek(R,N,keys,today):null;
  if(KW) h+=kpiHero(KW,keys);
  h+='<div class="ctv-kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">'+
    (KW?kpi(KW.past?'Kết quả tuần':'Cần tạo thêm / ngày',KW.past?(KW.thieu?'Thiếu '+KW.thieu:'Đạt'):KW.future?'≈ '+Math.ceil(KPI_WEEK/7):KW.thieu?(KW.per?'≈ '+KW.per:'—'):'Đạt',
        KW.past?KW.n+' / '+KPI_WEEK+' lịch':KW.future?'tuần chưa bắt đầu · '+KPI_WEEK+' lịch / 7 ngày':KW.thieu?(KW.left?KW.thieu+' lịch · '+KW.left+' ngày còn lại':'hết tuần hôm nay · còn thiếu '+KW.thieu):'đã đủ '+KPI_WEEK+' lịch tuần này',
        KW.past&&KW.thieu?'var(--rust)':'')
      :kpi('Tổng buổi phỏng vấn',nBuoi,'mỗi buổi = 1 ứng viên · '+dd(R.a)+' – '+dd(R.b)))+
    kpi('Ngày nhiều nhất',best&&N[best]?dl(best):'—',best&&N[best]?N[best]+' buổi':'chưa có lịch')+
    kpi('Host bận nhất',busy&&tot[busy]?sh(busy):'—',busy&&tot[busy]?tot[busy]+' buổi · TB '+vn(tot[busy]/Math.max(1,busyDays),1)+'/ngày làm':'')+
    kpi('Lượt vượt '+TD_MAX+' buổi/ngày',over.length,'host–ngày > '+TD_MAX+' (không tính ecom-drive)',over.length?'var(--rust)':'')+'</div>';
  var mx=Math.max(1,Math.max.apply(null,TD_HOSTS.map(function(x){return tot[x];})));
  function cell(v,k,shared){ var c=shared?'color:var(--faint)':!v?'color:#555559':v>TD_MAX?'color:var(--rust);font-weight:600;background:rgba(200,64,47,0.08)':v===TD_MAX?'color:#b07810;font-weight:600':'color:var(--ink)';
    return '<td style="text-align:center;'+c+(k===today?';box-shadow:inset 0 0 0 999px rgba(0,0,0,0.028)':'')+'">'+v+'</td>'; }
  h+='<div class="ctv-card" style="margin-bottom:14px">'+nav+'<div class="ctv-h">Số buổi phỏng vấn theo host · theo ngày</div><div class="ctv-s">Mỗi ô = số buổi host có mặt (lịch có "CTV Booking KOC" trên lịch HR BIGX) · mốc '+TD_MAX+' buổi/ngày · '+rng+' · bấm vào ngày để xem chi tiết</div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Host</th>'+keys.map(function(k,i){ var d=R.days[i]; return '<th style="text-align:center;cursor:pointer'+(k===today?';color:#5f8a0e':'')+(T.day===k?';text-decoration:underline':'')+'" onclick="__ctvTd.day(\''+k+'\')">'+DOW[d.getDay()]+' '+dl(k)+'</th>'; }).join('')+'<th style="text-align:center">Tổng</th></tr></thead><tbody>'+
    TD_HOSTS.map(function(x){ return '<tr><td class="nw">'+sh(x)+'</td>'+keys.map(function(k){ return cell(M[k][x],k); }).join('')+'<td class="nw" style="text-align:center;font-weight:600">'+tot[x]+'<span style="display:inline-block;height:6px;border-radius:3px;background:#2e8152;vertical-align:middle;margin-left:6px;width:'+Math.round(tot[x]/mx*60)+'px"></span></td></tr>'; }).join('')+
    (ecomSame?'':'<tr><td class="nw" style="color:var(--faint)">ecom-drive <span style="font-size:10px">(mail chung)</span></td>'+keys.map(function(k){ return cell(M[k][TD_SHARED],k,1); }).join('')+'<td style="text-align:center;color:var(--faint)">'+tot[TD_SHARED]+'</td></tr>')+
    '<tr style="font-weight:600;border-top:1px solid var(--muted)"><td class="nw">Tổng buổi (số ứng viên)</td>'+keys.map(function(k){ return '<td style="text-align:center;color:'+(KW?dayCol(N[k],k,today):'var(--ink)')+(k===today?';box-shadow:inset 0 0 0 999px rgba(0,0,0,0.028)':'')+'">'+N[k]+'</td>'; }).join('')+'<td style="text-align:center">'+nBuoi+'</td></tr>'+
    (KW?'<tr><td class="nw" style="color:var(--faint);font-size:12px">Mục tiêu mỗi ngày</td>'+keys.map(function(k){ return '<td style="text-align:center;color:var(--faint);font-size:12px'+(k===today?';box-shadow:inset 0 0 0 999px rgba(0,0,0,0.028)':'')+'">'+DAY_TGT+'</td>'; }).join('')+'<td style="text-align:center;color:var(--faint);font-size:12px">'+KPI_WEEK+'</td></tr>':'')+
    '</tbody></table></div>'+
    '<div class="ctv-s" style="margin:8px 0 0"><b style="color:var(--ink)">4</b> bình thường · <b style="color:#b07810">6</b> vừa đủ · <b style="color:var(--rust)">7</b> vượt '+TD_MAX+' buổi · <span style="color:#5f8a0e">cột tím = hôm nay</span>'+(KW?' · dòng Tổng: <b style="color:var(--teal-2)">xanh</b> = đạt mục tiêu '+DAY_TGT+'/ngày · <b style="color:var(--rust)">đỏ</b> = ngày đã qua mà thiếu · xám = ngày chưa tới':'')+(ecomSame?' · ecom-drive (mail chung) ẩn vì trùng dòng Tổng':'')+'</div>';
  // đánh giá
  var it=[];
  if(KW){ var ld=keys[keys.length-1];
    if(KW.past) it.push([KW.thieu?'er':'ok',KW.thieu?'Tuần này thiếu '+KW.thieu+' lịch so với KPI '+KPI_WEEK+' ('+KW.pct+'%).':'Đạt KPI tuần: '+KW.n+' / '+KPI_WEEK+' lịch.']);
    else if(KW.future) it.push(['in','Tuần chưa bắt đầu · đã có '+KW.n+' lịch, cần '+KPI_WEEK+' lịch (≈'+Math.ceil(KPI_WEEK/7)+'/ngày).']);
    else if(!KW.thieu) it.push(['ok','Đã đủ KPI tuần: '+KW.n+' / '+KPI_WEEK+' lịch.']);
    else it.push([KW.diff>=0?'ok':'wa',(KW.diff>0?'Vượt nhịp':KW.diff===0?'Đúng nhịp':'Chậm nhịp')+': '+KW.n+' lịch, mốc hết '+dl(today)+' là '+KW.moc+(KW.diff?' ('+(KW.diff>0?'+':'')+KW.diff+')':'')+'. Còn thiếu '+KW.thieu+(KW.left?', cần ≈'+KW.per+' lịch/ngày đến '+dl(ld)+'.':' trong hôm nay.')]);
    if(!KW.past){ var emp=keys.filter(function(k){ return k>today && !N[k]; }); if(emp.length && KW.thieu) it.push(['wa','Chưa có lịch: '+emp.map(function(k){ return DOW[new Date(k+'T00:00').getDay()]+' '+dl(k); }).join(', ')+'.']); }
  }
  if(over.length) it.push(['er','Vượt '+TD_MAX+' buổi/ngày: '+over.map(function(o){ return sh(o[0])+' '+dl(o[1])+' ('+o[2]+')'; }).join(', ')+'.']);
  if(sumH && busy){ var act=TD_HOSTS.filter(function(x){return tot[x]>0;}), idle=TD_HOSTS.filter(function(x){return !tot[x];}), share=Math.round(tot[busy]/sumH*100);
    if(act.length>1 && share>=35) it.push(['wa','Lệch tải: '+sh(busy)+' gánh '+tot[busy]+' buổi ('+share+'% lượt host)'+(idle.length?'; chưa có buổi nào: '+idle.map(sh).join(', ')+'.':'.')]);
    else if(idle.length) it.push(['in','Chưa có buổi nào: '+idle.map(sh).join(', ')+'.']); }
  var fut=keys.filter(function(k){ return k>today && !N[k] && [0,6].indexOf(new Date(k+'T00:00').getDay())<0; });
  if(fut.length && !KW) it.push(['ok','Ngày làm việc sắp tới chưa có lịch: '+fut.map(dl).join(', ')+'.']);
  if(!nBuoi) it.push(['in','Khoảng này chưa có buổi phỏng vấn CTV nào.']);
  var col={er:'var(--rust)',wa:'#b07810',ok:'var(--teal-2)',in:'#8db33a'};
  h+='<div class="ctv-ev"><b>● ĐÁNH GIÁ TỰ ĐỘNG</b>'+it.map(function(x){ return '<div><span class="ctv-dot" style="background:'+col[x[0]]+'"></span>'+x[1]+'</div>'; }).join('')+'</div></div>';
  if(KW) h+='<div class="ctv-g2">'+paceChart(KW,N,keys,today)+weekHist()+'</div>';
  if(KW) h+=nhanBlock(rows,keys,today);
  // chi tiết 1 ngày
  var dk=T.day && N[T.day]!=null ? T.day : (N[today]!=null?today:keys[0]);
  var L=ev.filter(function(e){ return e.d===dk; }).sort(function(a,b){ return a.t<b.t?-1:1; });
  var byMa={}; rows.forEach(function(r){ if(r.maCtv) byMa[String(r.maCtv).toUpperCase()]=r; });
  h+='<div class="ctv-card"><div class="ctv-h">Chi tiết ngày '+dl(dk)+'</div><div class="ctv-s">'+L.length+' buổi · bấm tiêu đề cột ngày ở bảng trên để đổi ngày · tên viết tắt</div>'+
    '<div class="table-wrap"><table class="dt"><thead><tr><th>Giờ</th><th>Mã CTV</th><th>Ứng viên</th><th>Host</th></tr></thead><tbody>'+
    (L.length?L.map(function(e){ var r=byMa[String(e.ma||'').toUpperCase()];
      return '<tr><td class="nw"><b>'+E(e.t)+' – '+E(e.t2)+'</b></td><td class="nw">'+E(e.ma||'—')+'</td><td class="nw">'+E(r?r.ten:'—')+'</td><td>'+(e.hosts||[]).map(function(x){ return '<span class="nw" style="'+(x===TD_SHARED?'color:var(--faint)':'')+'">'+sh(x)+'</span>'; }).join(' · ')+'</td></tr>'; }).join('')
      :'<tr><td colspan="4" class="dt-empty">Ngày này chưa có buổi phỏng vấn CTV.</td></tr>')+'</tbody></table></div></div>';
  return h;
}
window.__ctvTd={
  view:function(v){ S.td.view=v; S.td.off=0; S.td.day=null; tdLoad(); rerender(); },
  move:function(n){ S.td.off=n?S.td.off+n:0; S.td.day=null; tdLoad(); rerender(); },
  day:function(k){ S.td.day=k; rerender(); },
  reload:function(){ tdLoad(true); rerender(); },
  week:function(o){ S.td.view='tuan'; S.td.off=o; S.td.day=null; tdLoad(); rerender(); },
  goWeek:function(k){ var t=d0(new Date()), m=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)); S.td.view='tuan'; S.td.off=Math.round((new Date(k+'T00:00')-m)/6048e5); S.td.day=null; tdLoad(); rerender(); }
};

/* ---------- 7. Router ---------- */
var prevGo=window.__ctvPrevGo||window.go; window.__ctvPrevGo=prevGo;
window.go=function(id){
  prevGo.apply(this,arguments);
  if(id!==TAB) return;
  render(); load();
};

/* nạp muộn (app đã khởi động trước file này) → vẽ lại menu */
if(window.__bxAppBooted){ try{ window.renderNav(); if(window.currentTab) window.go(window.currentTab); }catch(e){ console.warn('[ctv] late boot',e); } }
/* [22/10] LUÔN tự cập nhật:
   - sau khi đăng nhập: đợi dữ liệu chính tải xong rồi mới gọi (gọi cùng lúc dễ bị Apps Script trả lỗi 404)
   - mỗi 60 giây khi trang đang mở trên màn hình (mọi tab), có thay đổi thì tự vẽ lại tab CTV / Báo cáo
   - quay lại cửa sổ web (sau khi chuyển tab trình duyệt) là làm mới ngay */
(function bootCtv(n){
  var note=(document.getElementById('tb-note')||{}).textContent||'';
  if(window.__bxAppBooted && window.BX_ROLE && window.HR && HR.loaded && !/đang làm mới|Đang tải/.test(note)){ setTimeout(function(){ if(!S.loading) load(); },800); setTimeout(function(){ if(calStale()) calLoad(); },4500); return; }
  if(n<240) setTimeout(function(){ bootCtv(n+1); },500); else if(!S.loading) load();
})(0);
setInterval(function(){ if(window.BX_ROLE && !S.loading && document.visibilityState==='visible') load(); },60000);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible' && window.BX_ROLE && !S.loading && Date.now()-(S.last||0)>30000) load(); });
/* [04/11/2026] lịch hr@: tự đọc lại mỗi 60 giây khi đang mở Tiến độ phỏng vấn (lệch 30 giây so với load() để không gọi API cùng lúc) + khi quay lại cửa sổ */
setTimeout(function(){ setInterval(function(){ if(window.BX_ROLE && document.visibilityState==='visible' && window.currentTab===TAB && S.sub==='td') tdLoad(true); },60000); },30000);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible' && window.BX_ROLE && window.currentTab===TAB && S.sub==='td' && Date.now()-(S.td.src==='cal'?S.cal.at:(S.td.at||0))>30000) tdLoad(true); });
})();
