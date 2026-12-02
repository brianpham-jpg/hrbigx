/* ============================================================
   BigX HR — phong-ai.js  (tab "Phòng AI", mockup duyệt 25/11/2026)
   - Rủi ro hệ thống (API_URL?action=health) + Trao đổi · Robot · Nhiệm vụ · Chờ duyệt · Bảo mật (API_URL?action=pai).
   - Banner đỏ đầu trang (mọi tab) khi có tác vụ tự dừng.
   - Chạy lại / Tạm dừng: chỉ admin (máy chủ kiểm tra lần nữa).
   - KHÔNG sửa app.js / module khác: chỉ chèn 1 nhóm menu + bọc go(). Gỡ: xoá dòng phong-ai.js trong index.html.
   ============================================================ */
(function(){
'use strict';
if(window.__paiLoaded) return; window.__paiLoaded=true;
var TAB='phong-ai', LS='bigx_pai_health_v1';

/* ---------- 1. Menu: nhóm riêng "Phòng AI" ---------- */
try{
  if(!NAV.some(function(g){ return g.items.some(function(it){ return it.id===TAB; }); })){
    var item={ id:TAB, label:'Phòng AI', icon:'ti-robot', lead:'Robot làm việc tự động · giám sát rủi ro hệ thống.', points:[] };
    var grp={ group:'Phòng AI', items:[item] };
    NAV.push(grp); MAP[TAB]={item:item, group:grp};
  }
}catch(e){ console.warn('[pai] nav',e); }

/* ---------- 2. Dữ liệu ---------- */
var S=window.__pai={ wk:0, sel:null, f:{robot:'bien_tap',viec:'',lap:'weekly',ngay:['T2'],gio:'08:00',batDau:'',duyet:true}, data:null, loading:false, error:null, sub:'home', filter:'all', busy:'', pai:null, paiLoading:false, paiErr:null, sending:false, draft:'', tf:'all', open:{} };
var LS2='bigx_pai_state_v1';
try{ var c1=JSON.parse(localStorage.getItem(LS2)||'null'); if(c1&&c1.ok) S.pai=c1; }catch(e){}
try{ var c0=JSON.parse(localStorage.getItem(LS)||'null'); if(c0&&c0.ok) S.data=c0; }catch(e){}
function load(){
  if(S.loading||!window.BX_ROLE) return; S.loading=true; S.error=null;
  var url=API_URL+'?action=health';
  (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'}))
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&(d.error||d.reason))||'API lỗi'); set(d); })
    .catch(function(e){ S.error=e.message||'Lỗi kết nối'; })
    .then(function(){ S.loading=false; if(window.currentTab===TAB) render(); });
}
function set(d){ S.data=d; try{ localStorage.setItem(LS,JSON.stringify(d)); }catch(e){} banner(); }
function setPai(d){ S.pai=d; try{ localStorage.setItem(LS2,JSON.stringify(d)); }catch(e){}
  var busy=(d.tasks||[]).some(function(t){ return t.status==='Chờ chạy'||t.status==='Đang làm'; });
  clearTimeout(S.pollT); if(busy) S.pollT=setTimeout(function(){ if(window.currentTab===TAB && !S.sending) loadPai(); },8000); }
function loadPai(){
  if(S.paiLoading||!window.BX_ROLE) return; S.paiLoading=true; S.paiErr=null;
  var url=API_URL+'?action=pai';
  (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'}))
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&(d.error||d.reason))||'API lỗi'); setPai(d); })
    .catch(function(e){ S.paiErr=e.message||'Lỗi kết nối'; })
    .then(function(){ S.paiLoading=false; if(window.currentTab===TAB) render(); });
}
function paiPost(body, done){
  if(window.BX_ROLE!=='admin'){ try{ bxViewerToast(); }catch(e){} return; }
  body.key=API_KEY;
  var opt={ method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body) };
  (window.bxAuthedFetch?window.bxAuthedFetch(API_URL,opt):fetch(API_URL,opt))
    .then(function(r){ return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&d.error)||'Không thực hiện được'); setPai(d); S.paiErr=null; })
    .catch(function(e){ S.paiErr=e.message||'Lỗi kết nối'; })
    .then(function(){ if(done) done(); if(window.currentTab===TAB) render(); });
}
function act(action, job){
  if(window.BX_ROLE!=='admin'){ try{ bxViewerToast(); }catch(e){} return; }
  S.busy=action+(job||''); render();
  var opt={ method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ key:API_KEY, action:action, job:job||'' }) };
  (window.bxAuthedFetch?window.bxAuthedFetch(API_URL,opt):fetch(API_URL,opt))
    .then(function(r){ return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&d.error)||'Không thực hiện được'); set(d); })
    .catch(function(e){ S.error=e.message||'Lỗi kết nối'; })
    .then(function(){ S.busy=''; if(window.currentTab===TAB) render(); });
}

/* ---------- 3. Tiện ích ---------- */
function E(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
var ST={ run:['pai-st-run','Đang chạy'], warn:['pai-st-warn','Cảnh báo'], stop:['pai-st-stop','Đã dừng'] };
function st(s){ var p=ST[s]||ST.run; return '<span class="pai-st '+p[0]+'">'+p[1]+'</span>'; }
function jobs(){ return (S.data&&S.data.jobs)||[]; }
function stopped(){ return jobs().filter(function(j){ return j.status==='stop'; }); }

/* ---------- 4. CSS (theo mockup: menu trái mảnh + bảng gọn) ---------- */
function css(){
  if(document.getElementById('pai-css')) return;
  var s=document.createElement('style'); s.id='pai-css'; s.setAttribute('data-bx-v5',''); /* giữ đúng màu Phòng AI, không để theme-v5 đổi */ s.textContent=
'.pai-app{display:grid;grid-template-columns:210px 1fr;background:var(--x-s1,#FBF7F1);border:1px solid var(--x-line,#E3D5C2);border-radius:12px;min-height:620px;overflow:hidden;font-size:13px;color:var(--x-tx2,#4A3326)}'+
'.pai-side{border-right:1px solid var(--x-line,#E3D5C2);padding:14px 10px}'+
'.pai-ws{display:flex;align-items:center;gap:8px;padding:6px 8px 14px;font-weight:600;color:var(--x-tx,#3B2418)}'+
'.pai-ws b{width:22px;height:22px;border-radius:6px;background:var(--x-tx,#3B2418);color:var(--x-s1,#FBF7F1);display:grid;place-items:center;font-size:11px}'+
'.pai-grp{font-size:10.5px;letter-spacing:.06em;color:var(--x-fa,#7A6252);padding:14px 8px 6px;font-weight:600}'+
'.pai-it{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:7px;font-weight:500;cursor:pointer;color:var(--x-tx2,#4A3326)}'+
'.pai-it i{font-size:16px;color:var(--x-mu,#62493A)}.pai-it:hover{background:var(--x-s2,#F2E8DA)}'+
'.pai-it.on{background:var(--x-s3,#EADDCB);color:var(--x-tx,#3B2418)}'+
'.pai-it.off{color:var(--x-fa,#7A6252);cursor:default}.pai-it.off:hover{background:none}'+
'.pai-it .c{margin-left:auto;font-size:11px;color:var(--x-fa,#7A6252)}.pai-it .c.hot{color:#A3301E;font-weight:700}'+
'.pai-main{min-width:0;display:flex;flex-direction:column}'+
'.pai-bar{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--x-line,#E3D5C2);gap:10px}'+
'.pai-bar .t{font-weight:600;color:var(--x-tx,#3B2418)}.pai-bar small{color:var(--x-fa,#7A6252);font-weight:400;margin-left:6px}'+
'.pai-b{border:1px solid var(--x-line,#E3D5C2);background:var(--x-s1,#FBF7F1);color:var(--x-tx,#3B2418);padding:6px 11px;border-radius:7px;font-size:12px;font-weight:500;font-family:inherit;display:inline-flex;gap:6px;align-items:center;cursor:pointer;white-space:nowrap}'+
'.pai-b.dk{background:var(--x-tx,#3B2418);color:var(--x-s1,#FBF7F1);border-color:var(--x-tx,#3B2418)}.pai-b[disabled]{opacity:.55;cursor:wait}'+
'.pai-kp{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--x-line,#E3D5C2)}'+
'.pai-kp>div{padding:14px 16px;border-right:1px solid var(--x-line2,#ECE1D2)}.pai-kp>div:last-child{border-right:0}'+
'.pai-kp small{color:var(--x-fa,#7A6252)}.pai-kp b{display:block;font-size:22px;color:var(--x-tx,#3B2418);margin-top:4px}'+
'.pai-tb{display:flex;gap:6px;padding:10px 16px;border-bottom:1px solid var(--x-line2,#ECE1D2)}'+
'.pai-tb span{font-size:12px;color:var(--x-mu,#62493A);padding:4px 8px;border-radius:6px;cursor:pointer}.pai-tb span.on{background:var(--x-s3,#EADDCB);color:var(--x-tx,#3B2418);font-weight:600}'+
'.pai-t{width:100%;border-collapse:collapse}.pai-t th{text-align:left;font-size:11px;color:var(--x-fa,#7A6252);font-weight:600;padding:9px 16px;border-bottom:1px solid var(--x-line,#E3D5C2)}'+
'.pai-t td{padding:11px 16px;border-bottom:1px solid var(--x-line2,#ECE1D2);vertical-align:middle}'+
'.pai-t td b{color:var(--x-tx,#3B2418)}.pai-t td small{color:var(--x-fa,#7A6252)}.pai-t tr.stop td{background:#FCF1EE}'+
'.pai-t .err{color:#A3301E;font-size:12px}'+
'.pai-st{font-size:11px;font-weight:600;padding:2px 8px;border-radius:5px;white-space:nowrap}'+
'.pai-st-run{background:#E3EFE6;color:#22633D}.pai-st-warn{background:#F4E8CF;color:#6E4706}.pai-st-stop{background:#F6E3DF;color:#A3301E}'+
'.pai-rules{padding:14px 16px;display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;font-size:12.5px;border-top:1px solid var(--x-line,#E3D5C2)}'+
'.pai-rules h4{grid-column:1/-1;margin:0 0 4px;font-size:11px;color:var(--x-fa,#7A6252);letter-spacing:.06em}'+
'.pai-log{padding:0 0 6px}.pai-soon{padding:60px 20px;text-align:center;color:var(--x-fa,#7A6252)}'+
'.pai-msg{margin:10px 16px 0;padding:8px 12px;border-radius:8px;background:#F6E3DF;color:#8E2A1A;font-size:12.5px}'+
'#pai-alert{display:none;align-items:center;gap:10px;margin:0 0 12px;background:#F6E3DF;border:1px solid #EBCBC4;color:#8E2A1A;border-radius:10px;padding:10px 14px;font-weight:500;font-size:13px}'+
'#pai-alert i{font-size:18px}#pai-alert .sp{flex:1}#pai-alert button{border:1px solid #EBCBC4;background:#fff;color:#8E2A1A;border-radius:7px;padding:6px 11px;font-size:12px;font-weight:600;font-family:inherit;cursor:pointer}'+
'.pai-st-info{background:rgba(142,197,255,.3);color:#24578A}.pai-st-off{background:var(--x-s3,#EADDCB);color:var(--x-mu,#62493A)}'+
'.pai-b.ok{color:#22633D}.pai-b.no{color:#A3301E}a.pai-b{text-decoration:none}'+
'.pai-thread{flex:1;overflow:auto;padding:18px 0 10px;max-height:560px;min-height:380px}.pai-thread .col{width:680px;max-width:92%;margin:0 auto}'+
'.pai-me{display:flex;justify-content:flex-end;margin-bottom:16px}.pai-me .bx{background:var(--x-s2,#F2E8DA);border:1px solid var(--x-line2,#ECE1D2);border-radius:10px;padding:9px 12px;max-width:420px;line-height:1.55}'+
'.pai-ag{margin-bottom:18px;max-width:600px}.pai-ag .tx{line-height:1.6}.meta{font-size:11.5px;color:var(--x-fa,#7A6252);margin-bottom:4px}.meta b{color:var(--x-tx,#3B2418);font-weight:600}'+
'.pai-typing{color:var(--x-fa,#7A6252);font-style:italic}.pai-empty{color:var(--x-fa,#7A6252);text-align:center;padding:60px 10px;line-height:1.7}'+
'.pai-att{margin-top:10px;border:1px solid var(--x-line,#E3D5C2);border-radius:10px;background:#fff;overflow:hidden}.pai-att.big{margin:0 0 12px}'+
'.pai-att>.h{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border-bottom:1px solid var(--x-line2,#ECE1D2)}.pai-att>.h b{color:var(--x-tx,#3B2418)}'+
'.pai-att>.c{padding:10px 12px;color:var(--x-mu,#62493A);line-height:1.55}'+
'.pai-acts{display:flex;gap:6px;padding:9px 12px;border-top:1px solid var(--x-line2,#ECE1D2);background:var(--x-s1,#FBF7F1)}'+
'.pai-post{margin:8px 12px;border:1px solid var(--x-line2,#ECE1D2);border-radius:8px;padding:10px 12px;background:var(--x-s1,#FBF7F1)}.pai-post .h{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}'+
'.pai-post .c{line-height:1.6;white-space:normal}.pai-post .n,.pai-detail .n{font-size:12px;color:var(--x-fa,#7A6252);margin-top:6px}'+
'.pai-res{margin:8px 12px;line-height:1.65;white-space:normal}.pai-detail td{background:var(--x-s1,#FBF7F1)}.pai-row{cursor:pointer}.pai-row:hover td{background:var(--x-s2,#F2E8DA)}'+
'.pai-comp{width:680px;max-width:92%;margin:0 auto 6px;border:1px solid var(--x-line,#E3D5C2);border-radius:12px;background:#fff;box-shadow:0 8px 24px -16px rgba(59,36,24,.35)}'+
'.pai-comp textarea{width:100%;border:0;outline:0;resize:none;padding:12px;font:inherit;font-size:13.5px;color:var(--x-tx,#3B2418);background:transparent;box-sizing:border-box}'+
'.pai-comp .bot{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px 8px}.pai-comp .chips{display:flex;gap:6px;flex-wrap:wrap}'+
'.pai-comp .chips span{font-size:11.5px;color:var(--x-mu,#62493A);border:1px solid var(--x-line,#E3D5C2);background:var(--x-s1,#FBF7F1);border-radius:6px;padding:3px 8px;cursor:pointer}'+
'.pai-send{background:var(--x-tx,#3B2418);color:var(--x-s1,#FBF7F1);border:0;border-radius:7px;padding:7px 12px;font-size:12px;font-weight:600;display:inline-flex;gap:6px;align-items:center;cursor:pointer;font-family:inherit}.pai-send[disabled]{opacity:.5}'+
'.pai-disc{text-align:center;font-size:11px;color:var(--x-fa,#7A6252);padding:4px 0 14px}'+
'.pai-nm{display:flex;gap:10px;align-items:center}.pai-nm .ic{width:28px;height:28px;border-radius:7px;background:var(--x-s2,#F2E8DA);border:1px solid var(--x-line,#E3D5C2);display:grid;place-items:center;color:var(--x-tx,#3B2418)}'+
'.pai-pad{padding:14px 16px}.pai-muted{color:var(--x-fa,#7A6252)}'+
'.pai-legend{display:flex;gap:12px;font-size:11.5px;color:var(--x-mu,#62493A)}.pai-legend span{display:inline-flex;align-items:center;gap:5px}.pai-legend i{width:9px;height:9px;border-radius:2px;display:inline-block;border-left:0}'+
'.pg{display:grid;grid-template-columns:1fr 300px;min-height:620px}.pg-wk{border-right:1px solid var(--x-line,#E3D5C2);overflow:auto;max-height:760px}'+
'.pg-wkbar{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--x-line2,#ECE1D2)}.pg-wkbar .nav2{display:flex;gap:6px;align-items:center;font-weight:600;color:var(--x-tx,#3B2418)}'+
'.pg-grid{display:grid;grid-template-columns:48px repeat(7,1fr)}.pg-h{font-size:11px;color:var(--x-fa,#7A6252);text-align:center;padding:8px 0;border-bottom:1px solid var(--x-line,#E3D5C2);font-weight:600;position:sticky;top:0;background:var(--x-s1,#FBF7F1);z-index:1}'+
'.pg-h b{display:block;font-size:15px;color:var(--x-tx,#3B2418);margin-top:2px}.pg-h.today b{background:var(--x-tx,#3B2418);color:var(--x-s1,#FBF7F1);border-radius:6px;width:28px;margin:2px auto 0}'+
'.pg-hr{font-size:10.5px;color:var(--x-fa,#7A6252);text-align:right;padding:2px 6px 0 0;min-height:44px;border-bottom:1px solid var(--x-line2,#ECE1D2)}'+
'.pg-c{min-height:44px;border-bottom:1px solid var(--x-line2,#ECE1D2);border-left:1px solid var(--x-line2,#ECE1D2);padding:3px}.pg-c.today{background:rgba(142,197,255,.08)}'+
'.pg-band{grid-column:2/9;font-size:11.5px;color:var(--x-mu,#62493A);padding:7px 10px;border-bottom:1px solid var(--x-line2,#ECE1D2);background:var(--x-s2,#F2E8DA);display:flex;gap:18px;flex-wrap:wrap}.pg-band b{color:var(--x-tx,#3B2418)}'+
'.pg-ev{border-radius:5px;padding:4px 6px;font-size:11px;line-height:1.3;border-left:3px solid;cursor:pointer;margin-bottom:3px;overflow:hidden}.pg-ev b{display:block}.pg-ev.off{opacity:.45}.pg-ev.sel{box-shadow:0 0 0 2px var(--x-tx,#3B2418)}'+
'.pqv-bt{background:rgb(239,228,212);border-color:rgb(59,36,24);color:rgb(59,36,24)}.pqv-ts{background:rgb(220,235,250);border-color:rgb(36,87,138);color:rgb(30,70,112)}.pqv-bm{background:rgb(227,239,230);border-color:rgb(34,99,61);color:rgb(28,82,50)}.pqv-em{background:rgb(244,232,207);border-color:rgb(122,79,8);color:rgb(110,71,6)}'+
'.pai-legend i.pqv-bt{background:rgb(59,36,24)}.pai-legend i.pqv-ts{background:rgb(36,87,138)}.pai-legend i.pqv-bm{background:rgb(34,99,61)}.pai-legend i.pqv-em{background:rgb(122,79,8)}'+
'.pf{padding:14px 16px;display:flex;flex-direction:column;gap:12px}.pf h3{margin:0;font-size:14px;color:var(--x-tx,#3B2418)}.pf-h{display:flex;justify-content:space-between;align-items:center}'+
'.pf .fl label{display:block;font-size:11.5px;color:var(--x-fa,#7A6252);margin-bottom:5px;font-weight:500}'+
'.pf select,.pf input[type=time],.pf input[type=date],.pf textarea{width:100%;box-sizing:border-box;border:1px solid var(--x-line,#E3D5C2);background:#fff;border-radius:7px;padding:8px 10px;font-size:13px;font-family:inherit;color:var(--x-tx,#3B2418)}.pf textarea{resize:none;height:66px}'+
'.pf .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pf .seg{display:flex;border:1px solid var(--x-line,#E3D5C2);border-radius:7px;overflow:hidden}'+
'.pf .seg span{flex:1;text-align:center;padding:7px 0;font-size:12px;color:var(--x-mu,#62493A);border-right:1px solid var(--x-line,#E3D5C2);background:#fff;cursor:pointer}.pf .seg span:last-child{border-right:0}.pf .seg span.on{background:var(--x-s3,#EADDCB);color:var(--x-tx,#3B2418);font-weight:600}'+
'.pf .days{display:flex;gap:4px}.pf .days span{flex:1;text-align:center;padding:6px 0;font-size:11.5px;border:1px solid var(--x-line,#E3D5C2);border-radius:6px;background:#fff;color:var(--x-mu,#62493A);cursor:pointer}.pf .days span.on{background:var(--x-tx,#3B2418);color:var(--x-s1,#FBF7F1);border-color:var(--x-tx,#3B2418)}'+
'.pf .tg{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;cursor:pointer}.pf .tg input{width:16px;height:16px;accent-color:#3B2418}'+
'.pf .hint{font-size:11.5px;color:var(--x-fa,#7A6252);line-height:1.5;background:var(--x-s2,#F2E8DA);border-radius:7px;padding:8px 10px}.pai-b.wide{justify-content:center;padding:9px}'+
'.pf-d{display:flex;flex-direction:column;gap:5px;font-size:12.5px;line-height:1.5}.pf-d b{color:var(--x-tx,#3B2418)}.pf-acts{display:flex;gap:6px;flex-wrap:wrap}'+
'.pf-next{border-top:1px solid var(--x-line,#E3D5C2);padding:12px 16px}.pf-next h4{margin:0 0 8px;font-size:11px;color:var(--x-fa,#7A6252);letter-spacing:.06em}'+
'.pf-next .nx{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:6px 0;border-bottom:1px solid var(--x-line2,#ECE1D2);cursor:pointer}.pf-next .nx span:last-child{color:var(--x-fa,#7A6252);white-space:nowrap}'+
'@media(max-width:860px){.pai-app{grid-template-columns:1fr}.pai-side{border-right:0;border-bottom:1px solid var(--x-line,#E3D5C2)}.pai-kp{grid-template-columns:1fr 1fr}.pai-rules{grid-template-columns:1fr}.pai-t{display:block;overflow-x:auto}}';
  document.head.appendChild(s);
}

/* ---------- 5. Banner đỏ (mọi tab) ---------- */
function banner(){
  css();
  var c=document.getElementById('content'); if(!c||!c.parentNode) return;
  var el=document.getElementById('pai-alert');
  if(!el){ el=document.createElement('div'); el.id='pai-alert'; c.parentNode.insertBefore(el,c); }
  var s=stopped();
  if(!s.length){ el.style.display='none'; return; }
  var f=s[0];
  el.innerHTML='<i class="ti ti-alert-octagon"></i><span class="sp"><b>'+s.length+' tác vụ đã tự dừng:</b> '+
    E(s.map(function(j){return j.name;}).join(', '))+' — '+E(f.note||'')+(f.stoppedAt?' (lúc '+E(f.stoppedAt)+')':'')+'. Đã gửi email cho anh.</span>'+
    '<button type="button" onclick="__paiOpen()">Xem chi tiết</button>';
  el.style.display='flex';
}

/* ---------- 6. Trang ---------- */
var MENU=[
  ['home','ti-layout-grid','Tổng quan'],['robot','ti-robot','Đội AI'],['page','ti-chart-line','Số liệu Page'],['risk','ti-heart-rate-monitor','Sức khoẻ hệ thống'] ];
/* 02/12/2026: gỡ Trao đổi · Nhiệm vụ · Chờ duyệt · Lịch & giao việc (Brian không dùng); Rủi ro + Bảo mật + 2 Nhật ký gộp vào "Sức khoẻ hệ thống" */
var LIVE={ home:1, robot:1, page:1, risk:1, sec:1, runs:1, log:1 };
function side(){
  var ns=stopped().length;
  return '<aside class="pai-side"><div class="pai-ws"><b>AI</b>Phòng AI</div>'+MENU.map(function(m){
    if(typeof m==='string') return '<div class="pai-grp">'+m.slice(1)+'</div>';
    var on=S.sub===m[0]||(m[0]==='risk'&&/^(sec|runs|log)$/.test(S.sub)), live=LIVE[m[0]];
    var P=S.pai||{}, nT=(P.tasks||[]).length, nW=(P.tasks||[]).filter(function(t){return t.status==='Chờ duyệt';}).length;
    var cnt=m[0]==='risk'&&ns?'<span class="c hot">'+ns+'</span>':m[0]==='duyet'&&nW?'<span class="c hot">'+nW+'</span>':m[0]==='task'&&nT?'<span class="c">'+nT+'</span>':
      m[0]==='robot'?'<span class="c">'+(((S.ops&&S.ops.registry)||[]).length||(P.robots||[]).length||'')+'</span>':m[0]==='sec'&&P.security?'<span class="c">'+P.security.score+'</span>':(!live?'<span class="c">Sắp có</span>':'');
    return '<div class="pai-it'+(on?' on':'')+(live?'':' off')+'"'+(live?' onclick="__paiSub(\''+m[0]+'\')"':'')+'><i class="ti '+m[1]+'"></i>'+m[2]+cnt+'</div>';
  }).join('')+'</aside>';
}
function riskView(){
  var d=S.data, J=jobs(), admin=window.BX_ROLE==='admin';
  var nRun=J.filter(function(j){return j.status!=='stop';}).length, nStop=stopped().length, nWarn=J.filter(function(j){return j.status==='warn';}).length;
  var bar='<div class="pai-bar"><div class="t">Rủi ro hệ thống'+(S.loading?'<small>đang tải…</small>':'')+'</div>'+
    (admin?'<button class="pai-b" '+(S.busy?'disabled':'')+' onclick="__paiAct(\'guardCheckNow\')"><i class="ti ti-refresh"></i>Kiểm tra ngay</button>':'')+'</div>';
  if(!d) return bar+(S.error?'<div class="pai-msg">Không tải được: '+E(S.error)+'</div>':'<div class="pai-soon">Đang tải…</div>');
  var kp='<div class="pai-kp"><div><small>Tác vụ đang chạy</small><b>'+nRun+'</b></div><div><small>Đã tự dừng</small><b'+(nStop?' style="color:#A3301E"':'')+'>'+nStop+'</b></div>'+
    '<div><small>Cảnh báo</small><b'+(nWarn?' style="color:#7A4F08"':'')+'>'+nWarn+'</b></div><div><small>Kiểm tra gần nhất</small><b style="font-size:15px;padding-top:6px">'+E(d.checkedAt||'—')+' · mỗi '+(d.every||15)+' phút</b></div></div>';
  var F=S.filter, tb='<div class="pai-tb">'+[['all','Tất cả'],['stop','Đã dừng'],['warn','Cảnh báo']].map(function(o){ return '<span class="'+(F===o[0]?'on':'')+'" onclick="__paiF(\''+o[0]+'\')">'+o[1]+'</span>'; }).join('')+'</div>';
  var rows=J.filter(function(j){ return F==='all'||j.status===F; }).map(function(j){
    var btn='';
    if(admin){
      if(j.status==='stop') btn='<button class="pai-b dk" '+(S.busy?'disabled':'')+' onclick="__paiAct(\'guardResume\',\''+j.id+'\')">Chạy lại</button>';
      else if(j.canPause) btn='<button class="pai-b" '+(S.busy?'disabled':'')+' onclick="__paiAct(\'guardPause\',\''+j.id+'\')">Tạm dừng</button>';
    }
    var note=j.status==='stop'?'<span class="err">'+E(j.note)+'</span>':E(j.note||'—');
    return '<tr'+(j.status==='stop'?' class="stop"':'')+'><td><b>'+E(j.name)+'</b><br><small>'+E(j.sub)+'</small></td><td>'+E(j.check)+'</td><td>'+st(j.status)+'</td><td>'+E(j.last||'—')+'</td><td>'+note+'</td><td style="text-align:right">'+btn+'</td></tr>';
  }).join('')||'<tr><td colspan="6" style="color:var(--x-fa,#7A6252)">Không có tác vụ nào.</td></tr>';
  var tbl='<table class="pai-t"><thead><tr><th>Tác vụ</th><th>Kiểm tra</th><th>Trạng thái</th><th>Lần chạy cuối</th><th>Ghi chú</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>';
  var rules='<div class="pai-rules"><h4>QUY TẮC TỰ DỪNG</h4>'+(d.rules||[]).map(function(r){ return '<div>'+E(r)+'</div>'; }).join('')+'</div>';
  return bar+(S.error?'<div class="pai-msg">'+E(S.error)+'</div>':'')+kp+tb+tbl+rules;
}
function logView(){
  var L=(S.data&&S.data.log)||[];
  return '<div class="pai-bar"><div class="t">Nhật ký<small>Rủi ro hệ thống · 20 dòng gần nhất</small></div></div>'+
    '<div class="pai-log"><table class="pai-t"><thead><tr><th>Lúc</th><th>Tác vụ</th><th>Sự kiện</th></tr></thead><tbody>'+
    (L.map(function(x){ return '<tr><td style="white-space:nowrap">'+E(x.at)+'</td><td>'+E(x.who)+'</td><td>'+E(x.msg)+'</td></tr>'; }).join('')||'<tr><td colspan="3" style="color:var(--x-fa,#7A6252)">Chưa có sự kiện.</td></tr>')+
    '</tbody></table></div>';
}

/* ---------- 6b. Các màn Phòng AI ---------- */
var RN={ bao_cao:'Email báo cáo', truong_phong:'Gemini Điều phối', bien_tap:'Gemini Viết bài', trinh_sat:'Gemini Search', buu_ta:'Gmail gửi JD', le_tan:'Zalo soạn tin', gac_cong:'Gác cổng (quy tắc)', bao_mat:'Bảo mật', he_thong:'Hệ thống' };
var RI={ truong_phong:'ti-user-star', bien_tap:'ti-pencil', trinh_sat:'ti-telescope', buu_ta:'ti-mail', le_tan:'ti-message-circle', gac_cong:'ti-shield-check', bao_mat:'ti-shield-lock' };
var TS={ 'Hoàn tất':'pai-st-run','Đã duyệt':'pai-st-run','Đang làm':'pai-st-info','Chờ chạy':'pai-st-info','Chờ duyệt':'pai-st-warn','Lỗi':'pai-st-stop','Từ chối':'pai-st-off','Chưa cấu hình':'pai-st-off' };
function whyTxt(w){ return w==='REVIEW'?'Lịch yêu cầu anh duyệt kết quả':w; }
function tst(s){ return '<span class="pai-st '+(TS[s]||'pai-st-off')+'">'+E(s||'—')+'</span>'; }
function P(){ return S.pai||{}; }
function paiBar(t,sub,btn){ return '<div class="pai-bar"><div class="t">'+t+(sub?'<small>'+sub+'</small>':'')+'</div>'+(btn||'')+'</div>'; }
function waitMsg(){ return S.paiErr?'<div class="pai-msg">'+E(S.paiErr)+'</div>':''; }
function nl(s){ return E(s).replace(/\n/g,'<br>'); }
function taskById(id){ return (P().tasks||[]).filter(function(t){ return String(t.id)===String(id); })[0]; }
function decideBtns(t){
  if(!t||t.status!=='Chờ duyệt'||window.BX_ROLE!=='admin') return '';
  var dis=S.busy?' disabled':'';
  return '<div class="pai-acts"><button class="pai-b ok"'+dis+' onclick="__paiDecide('+t.id+',\'approve\')"><i class="ti ti-check"></i>'+(t.robot==='bien_tap'?'Duyệt bài':'Cho phép')+'</button>'+
    '<button class="pai-b no"'+dis+' onclick="__paiDecide('+t.id+',\'reject\')"><i class="ti ti-x"></i>Từ chối</button></div>';
}
function resultHtml(t){
  if(!t||!t.result) return '';
  if(t.robot==='bien_tap'){ var arr=null; try{ arr=JSON.parse(t.result); }catch(e){}
    if(Array.isArray(arr)) return arr.map(function(b,i){ var r=+b.ruiRo||0;
      return '<div class="pai-post"><div class="h"><b>Bài '+(i+1)+(b.tieuDe?' · '+E(b.tieuDe):'')+'</b><span class="pai-st '+(r>=60?'pai-st-stop':r>=30?'pai-st-warn':'pai-st-run')+'">Rủi ro '+r+'/100</span></div>'+
        '<div class="c">'+nl(b.noiDung)+'</div>'+(b.lyDo||b.goiYSua?'<div class="n">'+(b.lyDo?E(b.lyDo):'')+(b.goiYSua?' · Gợi ý: '+E(b.goiYSua):'')+'</div>':'')+'</div>'; }).join(''); }
  if(/^\{/.test(t.result)) return '';
  return '<div class="pai-res">'+nl(t.result)+'</div>';
}
function chatView(){
  var p=P(), C=p.chat||[], admin=window.BX_ROLE==='admin';
  var msgs=C.map(function(m){
    if(m.who==='Anh') return '<div class="pai-me"><div class="bx"><div class="meta"><b>Anh</b> · '+E(m.at)+'</div>'+nl(m.text)+'</div></div>';
    var cards='', seen={};
    String(m.text).replace(/#(\d+)/g,function(_,id){ if(seen[id]) return; seen[id]=1; var t=taskById(id); if(t&&t.status==='Chờ duyệt') cards+='<div class="pai-att"><div class="h"><b>#'+t.id+' · '+E(RN[t.robot]||t.robot)+'</b>'+tst(t.status)+'</div><div class="c">'+E(t.why||t.text)+'</div>'+resultHtml(t)+decideBtns(t)+'</div>'; });
    return '<div class="pai-ag"><div class="meta"><b>'+E(m.who)+'</b> · '+E(m.at)+'</div><div class="tx">'+nl(m.text)+'</div>'+cards+'</div>';
  }).join('');
  if(!C.length) msgs='<div class="pai-empty">Nhắn cho Gemini Điều phối để bắt đầu. Ví dụ: “Tuần này có bao nhiêu CV mới?”, “Viết 3 bài tuyển CTV Booking KOC”, “Nghiên cứu mức hoa hồng CTV booking KOC”.</div>';
  if(S.sending) msgs+='<div class="pai-ag"><div class="meta"><b>Gemini Điều phối</b></div><div class="tx pai-typing">Đang xử lý… Gemini có thể mất 1–2 phút, anh cứ để đó.</div></div>';
  var comp=admin?'<div class="pai-comp"><textarea id="pai-in" rows="2" placeholder="Nhắn cho Gemini Điều phối… (Enter để gửi, Shift+Enter xuống dòng)" onkeydown="__paiKey(event)"'+(S.sending?' disabled':'')+'>'+E(S.draft)+'</textarea>'+
    '<div class="bot"><div class="chips">'+['Tuần này có bao nhiêu CV mới?','Viết 3 bài tuyển CTV Booking KOC','Kiểm tra rủi ro hệ thống'].map(function(q){ return '<span onclick="__paiQ(this)">'+E(q)+'</span>'; }).join('')+'</div>'+
    '<button class="pai-send"'+(S.sending?' disabled':'')+' onclick="__paiSend()"><i class="ti ti-send"></i>Gửi</button></div></div>'+
    '<div class="pai-disc">Lệnh đụng dữ liệu ứng viên, gửi ra ngoài, xoá hoặc hàng loạt sẽ bị Gác cổng (quy tắc) giữ lại chờ anh duyệt.</div>'
    :'<div class="pai-disc">Tài khoản chỉ xem — không gửi lệnh được.</div>';
  return paiBar('Trao đổi','Gemini Điều phối'+(S.paiLoading?' · đang tải…':''), p.sheetUrl?'<a class="pai-b" href="'+E(p.sheetUrl)+'" target="_blank" rel="noopener"><i class="ti ti-table"></i>Sheet dữ liệu</a>':'')+waitMsg()+
    '<div class="pai-thread" id="pai-thread"><div class="col">'+msgs+'</div></div>'+comp;
}
var RS={ run:['pai-st-run','Đang chạy'], warn:['pai-st-warn','Cần xử lý'], err:['pai-st-stop','Lỗi'], off:['pai-st-off','Chưa cấu hình'] };
/* ---------- Bảng phân công (nguồn: agents.yaml trong repo bigx-ai-ops → Sheet AI Ops) — 02/12/2026 ---------- */
function loadOps(){
  if(S.opsLoading||!window.BX_ROLE) return; S.opsLoading=true; S.opsErr=null;
  var url=API_URL+'?action=aiops';
  (window.bxAuthedFetch?window.bxAuthedFetch(url,{cache:'no-store'}):fetch(url,{cache:'no-store'}))
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||!d.ok) throw new Error((d&&(d.error||d.reason))||'API lỗi'); S.ops=d; })
    .catch(function(e){ S.opsErr=e.message||'Lỗi kết nối'; })
    .then(function(){ S.opsLoading=false; if(window.currentTab===TAB&&/^(robot|runs|page|home)$/.test(S.sub)) render(); });
}
var OPS_ST={ 'dang-chay':['pai-st-run','Đang chạy'], 'chua-cau-hinh':['pai-st-off','Chưa cấu hình'], 'sap-co':['pai-st-info','Sắp có'], 'tam-dung':['pai-st-warn','Tạm dừng'] };
/* trạng thái sống: robot Apps Script lỗi / tác vụ nền tự dừng → ghi đè trạng thái khai báo */
function liveSt(id){
  var r=(P().robots||[]).filter(function(x){ return x.id===id; })[0]; if(r&&r.status==='err') return ['pai-st-stop','Lỗi'];
  var j=jobs().filter(function(x){ return x.id===id; })[0]; if(j&&j.status==='stop') return ['pai-st-stop','Đã dừng']; if(j&&j.status==='warn') return ['pai-st-warn','Cảnh báo'];
  return null;
}
function robotView(){
  hcss(); if(!S.ops&&!S.opsLoading) setTimeout(loadOps,0);
  var O=S.ops||{}, R=O.registry||[], Q={}; (O.quota||[]).forEach(function(q){ Q[q.id]=q; });
  var bar=paiBar('Đội AI · Bảng phân công',(S.opsLoading?'đang tải…':R.length+' AI · 3 phòng · mỗi AI một hạn mức riêng'),
    (O.sheetUrl?'<a class="pai-b" href="'+E(O.sheetUrl)+'" target="_blank" rel="noopener"><i class="ti ti-table"></i>Sheet AI Ops</a>':''));
  if(S.opsErr) return bar+'<div class="pai-msg">Không tải được Bảng phân công: '+E(S.opsErr)+'</div>';
  if(!R.length) return bar+'<div class="pai-soon">'+(S.opsLoading||!S.ops?'Đang tải…':'Chưa có Bảng phân công — vào repo bigx-ai-ops › Actions › chạy “Đồng bộ Bảng phân công”.')+'</div>';
  var nRun=0,nOff=0,gem=0,gcap=0;
  var groups={}; R.forEach(function(a){ (groups[a.phong]=groups[a.phong]||[]).push(a); });
  var rows=['Tuyển dụng','Truyền thông','Hệ thống'].concat(Object.keys(groups).filter(function(k){ return ['Tuyển dụng','Truyền thông','Hệ thống'].indexOf(k)<0; })).filter(function(k){ return groups[k]; }).map(function(k){
    return '<tr class="ph-gh"><td colspan="6">'+E(k)+' <span>'+groups[k].length+' AI</span></td></tr>'+groups[k].map(function(a){
      var st=liveSt(a.id)||OPS_ST[a.trangThai]||OPS_ST['dang-chay'], cap=Number(a.hanMuc)||0, q=Q[a.id], used=q?Number(q.dung)||0:0;
      if(st[1]==='Đang chạy') nRun++; if(a.trangThai==='chua-cau-hinh'||a.trangThai==='sap-co') nOff++;
      if(/^gemini/i.test(a.model)&&cap){ gcap+=cap; gem+=used; }
      var qh=cap?'<div class="ph-q"><b>'+used+'</b>/'+cap+' '+E(a.donVi)+'<span class="ph-qb"><i class="'+(used>=cap?'ph-c-stop':used>=cap*.8?'ph-c-warn':'ph-c-run')+'" style="width:'+Math.min(100,Math.round(used/cap*100))+'%"></i></span></div>':'<span class="pai-muted">—</span>';
      return '<tr><td class="ph-ai"><b>'+E(a.ten)+'</b> <span class="ph-role">'+E(a.vaiTro)+'</span><small>'+E(a.chayO)+'</small></td><td class="ph-mono">'+E(a.model)+'</td><td>'+qh+'</td><td class="ph-io"><span><em>Vào</em>'+E(a.dauVao)+'</span><span><em>Ra</em>'+E(a.dauRa)+'</span></td><td><small>'+E(a.lich)+'</small></td><td class="ph-stc"><span class="pai-st '+st[0]+'">'+st[1]+'</span></td></tr>';
    }).join('');
  }).join('');
  var kp='<div class="pai-kp"><div><small>AI đang chạy</small><b>'+nRun+' / '+R.length+'</b></div><div><small>Lượt Gemini hôm nay (repo)</small><b>'+gem+' / '+gcap+'</b></div><div><small>Chưa cấu hình / sắp có</small><b>'+nOff+'</b></div><div><small>Cập nhật</small><b style="font-size:15px;padding-top:6px">'+E((R[0]&&R[0].capNhat)||'—')+'</b></div></div>';
  var note='<div class="pai-rules"><h4>CÁCH SỬA</h4><div>Sửa model, hạn mức, đầu vào/đầu ra ở file <b>agents.yaml</b> trong repo <b>bigx-ai-ops</b> → tự đồng bộ lên đây.</div><div>Hạn mức đếm theo ngày giờ Việt Nam; tới trần thì chỉ AI đó dừng, các AI khác vẫn chạy.</div></div>';
  return bar+kp+'<div style="overflow:auto"><table class="pai-t ph-reg"><thead><tr><th>AI · vai trò</th><th>Model</th><th>Hạn mức hôm nay</th><th>Đầu vào → Đầu ra</th><th>Lịch</th><th>Trạng thái</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+note;
}
var RUN_ST={ 'xong':['pai-st-run','Xong'], 'loi':['pai-st-stop','Lỗi'], 'bo-qua':['pai-st-off','Bỏ qua'], 'het-han-muc':['pai-st-warn','Hết hạn mức'] };
function runsView(){
  hcss(); if(!S.ops&&!S.opsLoading) setTimeout(loadOps,0);
  var O=S.ops||{}, L=O.log||[], N={}; (O.registry||[]).forEach(function(a){ N[a.id]=a.ten; });
  var bar=paiBar('Nhật ký chạy',(S.opsLoading?'đang tải…':'mỗi lần AI chạy ghi 1 dòng · 200 dòng gần nhất'),'<button class="pai-b" onclick="__paiOps()"><i class="ti ti-refresh"></i>Tải lại</button>');
  if(S.opsErr) return bar+'<div class="pai-msg">Không tải được: '+E(S.opsErr)+'</div>';
  if(!L.length) return bar+'<div class="pai-soon">'+(S.opsLoading||!S.ops?'Đang tải…':'Chưa có lần chạy nào.')+'</div>';
  var rows=L.map(function(x){ var st=RUN_ST[x.ketQua]||['pai-st-off',x.ketQua];
    return '<tr><td style="white-space:nowrap">'+E(x.luc)+'</td><td><b>'+E(N[x.id]||x.id)+'</b></td><td><span class="pai-st '+st[0]+'">'+E(st[1])+'</span></td><td>'+E(x.dung||'0')+'</td><td>'+E(x.ghiChu)+(x.link?' · <a href="'+E(x.link)+'" target="_blank" rel="noopener">mở</a>':'')+'</td></tr>'; }).join('');
  return bar+'<div style="overflow:auto"><table class="pai-t"><thead><tr><th>Lúc</th><th>AI</th><th>Kết quả</th><th>Lượt</th><th>Ghi chú</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
window.__paiOps=function(){ S.ops=null; loadOps(); render(); };
function taskRows(list){
  return list.map(function(t){ var open=S.open[t.id];
    return '<tr class="pai-row" onclick="__paiOpenT('+t.id+')"><td>#'+E(t.id)+'</td><td>'+E(t.text)+'</td><td>'+E(RN[t.robot]||t.robot)+'</td><td>'+E(t.from)+'</td><td>'+tst(t.status)+'</td><td style="white-space:nowrap">'+E(t.upd||t.at)+'</td></tr>'+
      (open?'<tr class="pai-detail"><td></td><td colspan="5">'+(t.why?'<div class="n">'+E(whyTxt(t.why))+'</div>':'')+(resultHtml(t)||'<div class="n">Chưa có kết quả.</div>')+decideBtns(t)+'</td></tr>':''); }).join('');
}
function taskView(){
  var T=P().tasks||[], f=S.tf;
  var L=T.filter(function(t){ return f==='all'||(f==='wait'&&t.status==='Chờ duyệt')||(f==='err'&&t.status==='Lỗi')||(f==='done'&&(t.status==='Hoàn tất'||t.status==='Đã duyệt')); });
  var tb='<div class="pai-tb">'+[['all','Tất cả'],['wait','Chờ duyệt'],['done','Hoàn tất'],['err','Lỗi']].map(function(o){ return '<span class="'+(f===o[0]?'on':'')+'" onclick="__paiTF(\''+o[0]+'\')">'+o[1]+'</span>'; }).join('')+'</div>';
  return paiBar('Nhiệm vụ',T.length+' việc gần nhất · bấm 1 dòng để xem kết quả')+waitMsg()+tb+
    '<table class="pai-t"><thead><tr><th>#</th><th>Việc</th><th>Robot</th><th>Từ</th><th>Trạng thái</th><th>Cập nhật</th></tr></thead><tbody>'+(taskRows(L)||'<tr><td colspan="6" class="pai-muted">Chưa có nhiệm vụ.</td></tr>')+'</tbody></table>';
}
function duyetView(){
  var W=(P().tasks||[]).filter(function(t){ return t.status==='Chờ duyệt'; });
  var cards=W.map(function(t){ return '<div class="pai-att big"><div class="h"><b>#'+t.id+' · '+E(RN[t.robot]||t.robot)+'</b><span>'+tst(t.status)+'</span></div><div class="c"><b>'+E(t.text)+'</b><br><span class="pai-muted">'+E(t.why||'')+' · '+E(t.at)+'</span></div>'+resultHtml(t)+decideBtns(t)+'</div>'; }).join('');
  return paiBar('Chờ duyệt',W.length+' việc')+waitMsg()+'<div class="pai-pad">'+(cards||'<div class="pai-soon">Không có việc nào chờ duyệt.</div>')+'</div>';
}
function secView(){
  var s=P().security, admin=window.BX_ROLE==='admin';
  var btn=admin?'<button class="pai-b dk"'+(S.busy?' disabled':'')+' onclick="__paiScan()"><i class="ti ti-shield-search"></i>'+(S.busy==='scan'?'Đang quét…':'Quét ngay')+'</button>':'';
  if(!s) return paiBar('Bảo mật','')+waitMsg()+'<div class="pai-soon">Chưa có kết quả quét.</div>';
  var ok=s.checks.filter(function(c){return c.ok;}).length;
  var kp='<div class="pai-kp"><div><small>Điểm bảo mật</small><b'+(s.score<100?' style="color:#A3301E"':'')+'>'+s.score+'</b></div><div><small>Đạt</small><b>'+ok+'/'+s.checks.length+'</b></div><div><small>Lịch quét</small><b style="font-size:15px;padding-top:6px">Mỗi ngày 22:00</b></div><div><small>Quét gần nhất</small><b style="font-size:15px;padding-top:6px">'+E(s.at)+'</b></div></div>';
  var rows=s.checks.map(function(c){ return '<tr'+(c.ok?'':' class="stop"')+'><td><b>'+E(c.name)+'</b></td><td><span class="pai-st '+(c.ok?'pai-st-run':'pai-st-stop')+'">'+(c.ok?'Đạt':'Không đạt')+'</span></td><td>'+E(c.detail)+'</td></tr>'; }).join('');
  return paiBar('Bảo mật','quét tự động, không đọc dữ liệu ứng viên',btn)+waitMsg()+kp+'<table class="pai-t"><thead><tr><th>Hạng mục</th><th>Kết quả</th><th>Chi tiết</th></tr></thead><tbody>'+rows+'</tbody></table>';
}

/* ---------- Lịch & giao việc ---------- */
var DOW=['T2','T3','T4','T5','T6','T7','CN'], RC={ bien_tap:'pqv-bt', trinh_sat:'pqv-ts', bao_mat:'pqv-bm', bao_cao:'pqv-em' };
function pdm(s){ var m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m?new Date(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)):null; }
function z2(n){ return (n<10?'0':'')+n; }
function wkStart(off){ var d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)+7*off); return d; }
function occ(s, ws){ // các lần chạy trong tuần bắt đầu ws
  var out=[], hm=String(s.gio||'08:00').split(':'), h=+hm[0]||0, mi=+hm[1]||0, st=pdm(s.batDau), days=String(s.ngay||'').split(',');
  for(var i=0;i<7;i++){ var d=new Date(ws); d.setDate(d.getDate()+i); d.setHours(h,mi,0,0);
    if(st && d<new Date(st.getFullYear(),st.getMonth(),st.getDate())) continue;
    if(s.lap==='once'){ if(st && d.toDateString()===st.toDateString()) out.push({d:i,h:h,m:mi}); }
    else if(s.lap==='daily'||days.indexOf(DOW[i])>-1) out.push({d:i,h:h,m:mi}); }
  return out;
}
function lapTxt(s){ return s.lap==='once'?'1 lần · '+String(s.batDau||'').slice(0,10)+' '+s.gio:s.lap==='daily'?'Hằng ngày '+s.gio:'Hằng tuần '+String(s.ngay||'').replace(/,/g,', ')+' · '+s.gio; }
function lichView(){
  var p=P(), sc=p.sched||{}, L=sc.list||[], admin=window.BX_ROLE==='admin', ws=wkStart(S.wk), today=new Date(); today.setHours(0,0,0,0);
  var we=new Date(ws); we.setDate(we.getDate()+6);
  var ev={}, minH=7, maxH=23;
  L.forEach(function(s){ occ(s,ws).forEach(function(o){ if(o.h<minH) minH=o.h; var k=o.d+'_'+o.h; (ev[k]=ev[k]||[]).push(s); }); });
  var legend='<div class="pai-legend">'+[['bien_tap','Gemini Viết bài'],['trinh_sat','Gemini Search'],['bao_mat','Bảo mật'],['bao_cao','Email báo cáo']].map(function(x){ return '<span><i class="'+RC[x[0]]+'"></i>'+x[1]+'</span>'; }).join('')+'</div>';
  var head='<div class="pg-h"></div>'+DOW.map(function(d,i){ var dt=new Date(ws); dt.setDate(dt.getDate()+i); var t=dt.getTime()===today.getTime();
    return '<div class="pg-h'+(t?' today':'')+'">'+d+'<b>'+dt.getDate()+'</b></div>'; }).join('');
  var band='<div class="pg-hr" style="height:auto;padding:8px 6px 0 0">Liên tục</div><div class="pg-band">'+(sc.continuous||[]).map(function(x){ var a=x.split(' · '); return '<span><b>'+E(a[0])+'</b> '+E(a[1]||'')+'</span>'; }).join('')+'</div>';
  var rows='';
  for(var h=minH;h<=maxH;h++){ rows+='<div class="pg-hr">'+z2(h)+':00</div>';
    for(var d=0;d<7;d++){ var dt=new Date(ws); dt.setDate(dt.getDate()+d); var t=dt.getTime()===today.getTime();
      rows+='<div class="pg-c'+(t?' today':'')+'">'+(ev[d+'_'+h]||[]).map(function(s){ return '<div class="pg-ev '+(RC[s.robot]||'pqv-bt')+(s.bat?'':' off')+(S.sel===s.id?' sel':'')+'" onclick="__paiSel(\''+s.id+'\')"><b>'+E(RN[s.robot]||s.robot)+'</b>'+E(s.viec)+'</div>'; }).join('')+'</div>'; } }
  var grid='<div class="pg-wkbar"><div class="nav2"><button class="pai-b" onclick="__paiWk(-1)"><i class="ti ti-chevron-left"></i></button>Tuần '+z2(ws.getDate())+'/'+z2(ws.getMonth()+1)+' – '+z2(we.getDate())+'/'+z2(we.getMonth()+1)+'/'+we.getFullYear()+'<button class="pai-b" onclick="__paiWk(1)"><i class="ti ti-chevron-right"></i></button></div><button class="pai-b" onclick="__paiWk(0)">Hôm nay</button></div>'+
    '<div class="pg-grid">'+head+band+rows+'</div>';
  // panel phải: chi tiết lịch đang chọn hoặc form
  var side='', sel=L.filter(function(s){ return s.id===S.sel; })[0];
  if(sel){ side='<div class="pf"><div class="pf-h"><h3>'+E(RN[sel.robot]||sel.robot)+'</h3><button class="pai-b" onclick="__paiSel(null)"><i class="ti ti-x"></i></button></div>'+
      '<div class="pf-d"><b>'+E(sel.viec)+'</b><div>'+E(lapTxt(sel))+'</div><div>Lần tới: '+E(sel.next||'—')+'</div>'+(sel.lastRun?'<div>Chạy gần nhất: '+E(sel.lastRun)+'</div>':'')+(sel.sys?'<div class="pai-muted">Lịch hệ thống — cố định</div>':'<div>Trạng thái: '+(sel.bat?'Đang bật':'Đang tắt')+(sel.duyet?' · duyệt kết quả':'')+'</div>')+'</div>'+
      (admin&&!sel.sys?'<div class="pf-acts"><button class="pai-b dk"'+(S.busy?' disabled':'')+' onclick="__paiSch(\'runNow\',\''+sel.id+'\')"><i class="ti ti-player-play"></i>Chạy ngay</button><button class="pai-b"'+(S.busy?' disabled':'')+' onclick="__paiSch(\'toggle\',\''+sel.id+'\')">'+(sel.bat?'Tạm dừng':'Bật lại')+'</button><button class="pai-b no"'+(S.busy?' disabled':'')+' onclick="__paiSch(\'delete\',\''+sel.id+'\')">Xoá</button></div>':'')+'</div>'; }
  else if(admin){ var f=S.f;
    side='<div class="pf"><h3>Giao việc mới</h3>'+
      '<div class="fl"><label>Robot</label><select onchange="__paiFF(\'robot\',this.value)">'+[['bien_tap','Gemini Viết bài'],['trinh_sat','Gemini Search'],['bao_mat','Bảo mật'],['bao_cao','Email báo cáo']].map(function(o){ return '<option value="'+o[0]+'"'+(f.robot===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></div>'+
      '<div class="pai-muted" style="font-size:12px;margin-top:-6px">'+({bien_tap:'Gemini viết bài đăng tuyển dụng FB, chấm rủi ro chính sách — kết quả vào Chờ duyệt.',trinh_sat:'Gemini tra Google: thị trường, đối thủ, mức hoa hồng, rủi ro.',bao_mat:'Quét bảo mật hệ thống, có lỗi thì báo Gmail.',bao_cao:'Gửi báo cáo tuyển dụng tuần về mail anh.'}[f.robot]||'')+'</div>'+'<div class="fl"><label>Việc cần làm</label><textarea id="pf-viec" oninput="__paiFF(\'viec\',this.value,1)" placeholder="'+(f.robot==='bien_tap'?'VD: Viết 3 bài tuyển CTV Booking KOC, xoay keyword…':f.robot==='trinh_sat'?'VD: Đối thủ đang tuyển KOC với mức hoa hồng nào?':'Không cần ghi')+'">'+E(f.viec)+'</textarea></div>'+
      '<div class="fl"><label>Lặp lại</label><div class="seg">'+[['once','1 lần'],['daily','Hằng ngày'],['weekly','Hằng tuần']].map(function(o){ return '<span class="'+(f.lap===o[0]?'on':'')+'" onclick="__paiFF(\'lap\',\''+o[0]+'\')">'+o[1]+'</span>'; }).join('')+'</div></div>'+
      (f.lap==='weekly'?'<div class="fl"><label>Vào các ngày</label><div class="days">'+DOW.map(function(d){ return '<span class="'+(f.ngay.indexOf(d)>-1?'on':'')+'" onclick="__paiDay(\''+d+'\')">'+d+'</span>'; }).join('')+'</div></div>':'')+
      '<div class="row2"><div class="fl"><label>Giờ chạy</label><input type="time" value="'+E(f.gio)+'" onchange="__paiFF(\'gio\',this.value,1)"></div><div class="fl"><label>'+(f.lap==='once'?'Ngày chạy':'Bắt đầu từ')+'</label><input type="date" value="'+E(f.batDau)+'" onchange="__paiFF(\'batDau\',this.value,1)"></div></div>'+
      '<label class="tg"><span>Duyệt trước khi dùng kết quả</span><input type="checkbox"'+(f.duyet?' checked':'')+' onchange="__paiFF(\'duyet\',this.checked,1)"></label>'+
      '<div class="hint">Việc đụng dữ liệu ứng viên, gửi ra ngoài, xoá hoặc làm hàng loạt luôn phải qua Chờ duyệt, kể cả khi đã lên lịch.</div>'+
      '<button class="pai-b dk wide"'+(S.busy?' disabled':'')+' onclick="__paiAddSch()"><i class="ti ti-calendar-plus"></i>'+(S.busy==='sch'?'Đang lưu…':'Lên lịch')+'</button></div>'; }
  else side='<div class="pf"><div class="pai-muted">Tài khoản chỉ xem — không giao việc được.</div></div>';
  var up=L.filter(function(s){ return s.bat&&s.next; }).sort(function(a,b){ return pdm(a.next)-pdm(b.next); }).slice(0,5);
  side+='<div class="pf-next"><h4>SẮP CHẠY</h4>'+(up.map(function(s){ return '<div class="nx" onclick="__paiSel(\''+s.id+'\')"><span>'+E(RN[s.robot]||s.robot)+' · '+E(s.viec)+'</span><span>'+E(s.next)+'</span></div>'; }).join('')||'<div class="pai-muted">Chưa có lịch.</div>')+'</div>';
  return paiBar('Lịch & giao việc',(S.paiLoading?'đang tải…':''),legend)+waitMsg()+(sc.error?'<div class="pai-msg">'+E(sc.error)+'</div>':'')+'<div class="pg"><div class="pg-wk">'+grid+'</div><aside class="pg-side">'+side+'</aside></div>';
}

/* ---------- 6b. Tổng quan (mẫu GlowClaw, Brian duyệt 02/12/2026) — chỉ dùng số liệu thật từ API ---------- */
function hcss(){
  if(document.getElementById('pai-home-css')) return;
  var s=document.createElement('style'); s.id='pai-home-css'; s.setAttribute('data-bx-v5',''); s.textContent=
'.ph{display:grid;grid-template-rows:auto 270px 228px;gap:12px;padding:12px;background:#F5F2ED;flex:1;min-height:0}'+
'.ph-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.ph-k{background:#fff;border:1px solid #EEE8E0;border-radius:16px;padding:12px 14px;position:relative;overflow:hidden}'+
'.ph-k .t{display:flex;align-items:center;gap:8px;color:#3A342F;font-weight:500}.ph-k .ic{width:26px;height:26px;border-radius:8px;border:1px solid #F0E3DB;background:#FFF6F1;color:#F26B3A;display:grid;place-items:center;font-size:14px}'+
'.ph-k b{display:block;font-size:26px;font-weight:700;letter-spacing:-.02em;margin:8px 0 5px;color:#1E1A17}.ph-k b small{font-size:12px;font-weight:500;color:#8C847B;margin-left:3px}.ph-k p{margin:0;color:#8C847B;font-size:11px;display:flex;align-items:center;gap:6px}'+
'.ph-k.or{background:#F26B3A;border-color:#F26B3A}.ph-k.or .t,.ph-k.or b{color:#fff}.ph-k.or b small,.ph-k.or p{color:#FFE3D6}.ph-k.or .ic{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.3);color:#fff}'+
'.ph-k.or:before{content:"";position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;border:18px solid rgba(255,255,255,.08)}'+
'.ph-up{font-size:10.5px;font-weight:600;color:#2E7D4F;background:#E5F4EA;border-radius:5px;padding:1px 5px}.ph-dn{font-size:10.5px;font-weight:600;color:#C8362A;background:#FCE6E1;border-radius:5px;padding:1px 5px}.ph-k.or .ph-up,.ph-k.or .ph-dn{background:rgba(255,255,255,.22);color:#fff}'+
'.ph-r2{display:grid;grid-template-columns:1fr 290px;gap:12px;min-height:0}.ph-cd{background:#fff;border:1px solid #EEE8E0;border-radius:16px;padding:12px 14px;min-height:0;display:flex;flex-direction:column;overflow:hidden}'+
'.ph-ch{display:flex;align-items:flex-start;gap:8px}.ph-ch h3{margin:0;font-size:13px;font-weight:600;color:#1E1A17}.ph-ch p{margin:2px 0 0;color:#8C847B;font-size:11px}.ph-sp{flex:1}'+
'.ph-lg{display:flex;gap:10px;color:#6E665E;font-size:11px;align-items:center}.ph-lg i{width:8px;height:8px;border-radius:2px;display:inline-block;margin-right:4px}'+
'.ph-big{display:flex;align-items:center;gap:8px;margin:8px 0 2px}.ph-big b{font-size:20px;color:#1E1A17}.ph-big small{color:#8C847B}'+
'.ph-cw{flex:1;position:relative;min-height:0;display:grid;grid-template-columns:22px 1fr;grid-template-rows:1fr 16px;column-gap:6px}'+'.ph-yl{display:flex;flex-direction:column;justify-content:space-between;font-size:9px;color:#A39A90;text-align:right;line-height:1;margin:-4px 0}'+'.ph-pl{position:relative;min-height:0}.ph-pl svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}'+'.ph-xl{grid-column:2;display:flex;justify-content:space-between;font-size:9px;color:#A39A90;padding-top:4px}'+'.ph-pl .gl{stroke:#EFE9E1!important}.ph-pl .lp{stroke:#BDB3A8!important;fill:none!important}.ph-pl .lc{stroke:#F26B3A!important;fill:none!important}.ph-pl .pk{stroke:#F26B3A!important}.ph-pl .ar{fill:url(#phg)!important}.ph-pl .s0{stop-color:#F26B3A!important;stop-opacity:.28}.ph-pl .s1{stop-color:#F26B3A!important;stop-opacity:0}'+
'.ph-tip{position:absolute;background:#1E1A17;color:#fff;border-radius:8px;padding:5px 9px;transform:translate(calc(-100% - 12px),-50%);white-space:nowrap;pointer-events:none}.ph-tip small{display:block;font-size:9.5px;color:#C9C1B8}.ph-tip b{font-size:13px}'+
'.ph-rc{display:flex;flex-direction:column;gap:12px;min-height:0}'+
'.ph-dk{background:#1E1A17;color:#fff;border-radius:16px;padding:12px 14px;flex:1.3;display:flex;flex-direction:column;position:relative;overflow:hidden;min-height:0}.ph-dk:after{content:"";position:absolute;right:-40px;top:-40px;width:130px;height:130px;border-radius:50%;border:20px solid rgba(255,255,255,.04);pointer-events:none}'+
'.ph-dk h3{color:#fff;margin:0;font-size:13px;font-weight:600;align-self:center}.ph-dk .i2{width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.08);display:grid;place-items:center}.ph-dk .mg{margin-left:auto;color:#C9C1B8;font-size:11px;cursor:pointer;position:relative;z-index:1}'+
'.ph-ap{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:9px 10px;margin-top:9px;position:relative;z-index:1}.ph-ap b{font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph-ap p{margin:3px 0 7px;color:#C9C1B8;font-size:11px}'+
'.ph-ab{display:flex;gap:6px}.ph-ab button{border:0;border-radius:7px;padding:4px 10px;font:600 11px inherit;cursor:pointer}.ph-ab .y{background:#F26B3A;color:#fff}.ph-ab .n{background:rgba(255,255,255,.1);color:#fff}.ph-ab button[disabled]{opacity:.5}'+
'.ph-emp{color:#A39A90;font-size:11.5px;margin-top:10px;line-height:1.5}'+
'.ph-gv{background:#fff;border:1px solid #EEE8E0;border-radius:16px;padding:12px 14px}.ph-gv .i3{width:26px;height:26px;border-radius:8px;background:#FFF6F1;border:1px solid #F0E3DB;color:#F26B3A;display:grid;place-items:center;font:500 11px "JetBrains Mono",monospace}'+
'.ph-gv h3{margin:0;font-size:13px;font-weight:600;align-self:center;color:#1E1A17}.ph-gv a{margin-left:auto;color:#F26B3A;font-weight:600;font-size:11px;cursor:pointer;align-self:center}.ph-gv p{color:#8C847B;font-size:11px;margin:7px 0 8px}'+
'.ph-cmd{display:flex;align-items:center;gap:8px;background:#FFF8F4;border:1px dashed #F5C6B1;border-radius:9px;padding:7px 10px}.ph-cmd span{color:#F26B3A;font:500 11px "JetBrains Mono",monospace}.ph-cmd input{flex:1;border:0;outline:0;background:transparent;font:500 11.5px "JetBrains Mono",monospace!important;color:#1E1A17;min-width:0}.ph-cmd button{border:0;background:none;color:#F26B3A;cursor:pointer;font-size:15px;padding:0}'+
'.ph-r3{display:grid;grid-template-columns:.95fr 1.15fr .9fr;gap:12px;min-height:0}.ph-bt{margin-left:auto;border:1px solid #E6E0D8;border-radius:8px;padding:4px 9px;font-weight:500;font-size:11px;white-space:nowrap;cursor:pointer;background:#fff;color:#1E1A17}'+
'.ph-stk{display:flex;gap:3px;height:9px;margin:10px 0 4px}.ph-stk i{border-radius:3px}'+
'.ph-wr{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #F5F1EC;color:#3A342F;font-size:12px}.ph-wr:last-child{border-bottom:0}.ph-wr b{margin-left:auto;color:#1E1A17}.ph-wr small{color:#8C847B;margin-left:auto;font-size:11px;white-space:nowrap}'+
'.ph-c-prev{background:#BDB3A8!important}.ph-c-run{background:#F26B3A!important}.ph-c-warn{background:#F7A27F!important}.ph-c-stop{background:#1E1A17!important}.ph-c-off{background:#D9D2C9!important}.ph-j-run{background:#2E7D4F!important}.ph-j-warn{background:#F7A27F!important}.ph-j-stop{background:#C8362A!important}'+
'.ph-dt{width:7px;height:7px;border-radius:50%;display:inline-block;flex:none}.ph-ls{overflow:auto;min-height:0;scrollbar-width:thin}'+
'.ph-hm{display:grid;grid-template-columns:18px repeat(24,1fr);gap:2px;margin-top:10px;flex:1;align-content:center}.ph-hm i{height:12px;border-radius:2px}.ph-hm span{font-size:9px;color:#A39A90;line-height:12px}'+
'.ph-h0{background:#F7F2EC}.ph-h1{background:#FCDCCD}.ph-h2{background:#F9B898}.ph-h3{background:#F58A5E}.ph-h4{background:#F26B3A}'+
'.ph-hf{display:flex;justify-content:space-between;align-items:center;color:#A39A90;font-size:10px;margin-top:6px}.ph-hf span{display:flex;gap:2px;align-items:center}.ph-hf span i{width:9px;height:9px;border-radius:2px}.ph-hf b{color:#1E1A17;font-size:11px}'+
'.ph-sn{font-size:10.5px;font-weight:500;border-radius:20px;padding:1px 8px 1px 7px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;margin-left:auto}.ph-sn:before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}'+
'.ph-s-run{background:#E5F4EA;color:#2E7D4F}.ph-s-warn{background:#FCEFD9;color:#A55A0A}.ph-s-stop{background:#FCE6E1;color:#C8362A}.ph-s-off{background:#F0EBE4;color:#6E665E}'+
'.ph-gh td{background:#FBF8F3;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1E1A17;padding:9px 16px}.ph-gh span{color:#8C847B;font-weight:500;letter-spacing:0;text-transform:none;margin-left:6px}'+
'.ph-reg td{padding:10px 12px;vertical-align:top}.ph-reg th{padding:9px 12px;white-space:nowrap}.ph-ai{min-width:170px}.ph-ai b{white-space:nowrap}.ph-ai small{display:block;color:#8C847B;margin-top:2px}'+
'.ph-io{min-width:220px;font-size:12px;line-height:1.45}.ph-io span{display:block}.ph-io em{font-style:normal;font-size:10px;font-weight:600;color:#8C847B;display:inline-block;width:26px}.ph-stc{white-space:nowrap}.ph-reg .ph-mono{white-space:normal;min-width:110px}'+
'.ph-role{font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:4px;background:#FFF6F1;color:#C4471A;margin-left:4px}.ph-mono{font-size:12px;white-space:nowrap}'+
'.ph-q{display:flex;align-items:center;gap:8px;white-space:nowrap;font-size:11.5px;color:#8C847B}.ph-q b{color:#1E1A17}.ph-qb{display:inline-block;width:70px;height:5px;background:#EEE6DA;border-radius:3px;overflow:hidden}.ph-qb i{display:block;height:100%}'+
'@media(max-width:1100px){.ph{grid-template-rows:auto auto auto}.ph-kp{grid-template-columns:1fr 1fr}.ph-r2,.ph-r3{grid-template-columns:1fr}.ph-cw{height:200px;flex:none}}';
  document.head.appendChild(s);
}
function pdt(s){ var m=String(s||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m?new Date(+m[3],m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)):null; }
function homeEvents(){ var p=P(), out=[];
  (p.chat||[]).forEach(function(m){ var d=pdt(m.at); if(d) out.push(d); });
  (p.tasks||[]).forEach(function(t){ var d=pdt(t.at); if(d) out.push(d); var u=pdt(t.upd); if(u&&(!d||u-d>60000)) out.push(u); });
  ((S.data&&S.data.log)||[]).forEach(function(l){ var d=pdt(l.at); if(d) out.push(d); });
  ((S.ops&&S.ops.log)||[]).forEach(function(l){ var d=pdt(l.luc); if(d) out.push(d); });
  return out; }
function homeTeam(){ var p=P(), L=[];
  var RSN={run:'run',warn:'warn',err:'stop',off:'off'};
  (p.robots||[]).forEach(function(r){ L.push({name:r.name, sub:r.tool||'', st:RSN[r.status]||'run', note:r.note||''}); });
  jobs().forEach(function(j){ L.push({name:j.name, sub:j.sub||'', st:j.status==='stop'?'stop':j.status==='warn'?'warn':'run', note:j.note||'', last:j.last||''}); });
  return L; }
function homeView(){
  hcss();
  var p=P(), T=p.tasks||[], team=homeTeam(), admin=window.BX_ROLE==='admin';
  if(!S.pai&&!S.paiLoading) setTimeout(loadPai,0); if(!S.data&&!S.loading) setTimeout(load,0);
  var nRun=team.filter(function(x){return x.st==='run';}).length, nStop=team.filter(function(x){return x.st==='stop';}).length,
      nWarn=team.filter(function(x){return x.st==='warn';}).length, nOff=team.filter(function(x){return x.st==='off';}).length;
  var W=T.filter(function(t){return t.status==='Chờ duyệt';}), done=T.filter(function(t){return t.status==='Hoàn tất'||t.status==='Đã duyệt';}).length, err=T.filter(function(t){return t.status==='Lỗi';}).length;
  var sec=p.security||null;
  if(!S.ops&&!S.opsLoading) setTimeout(loadOps,0); pgCss(); var pg=pgHome7();
  /* 14 ngày: kỳ này vs kỳ trước, đếm hoạt động thật (tin Trao đổi, nhiệm vụ, nhật ký giám sát) */
  var ev=homeEvents(), today=new Date(); today.setHours(0,0,0,0);
  var cur=[],prev=[],lab=[]; for(var i=13;i>=0;i--){ var d0=new Date(today); d0.setDate(d0.getDate()-i); lab.push(('0'+d0.getDate()).slice(-2)+'/'+('0'+(d0.getMonth()+1)).slice(-2)); cur.push(0); prev.push(0); }
  ev.forEach(function(d){ var k=Math.floor((today-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5); if(k>=0&&k<14) cur[13-k]++; else if(k>=14&&k<28) prev[27-k]++; });
  var tot=cur.reduce(function(a,b){return a+b;},0), ptot=prev.reduce(function(a,b){return a+b;},0);
  var mx=Math.max(4,Math.max.apply(null,cur.concat(prev))); mx=Math.ceil(mx/4)*4;
  var Wd=560,Hd=160;
  function pts(a){ return a.map(function(v,i){ return [Math.round(i*Wd/13*10)/10, Math.round((Hd-Hd*v/mx)*10)/10]; }); }
  function path(q){ var d='M'+q[0][0]+','+q[0][1]; for(var i=1;i<q.length;i++){ var cx=(q[i-1][0]+q[i][0])/2; d+=' C'+cx+','+q[i-1][1]+' '+cx+','+q[i][1]+' '+q[i][0]+','+q[i][1]; } return d; }
  var pc=pts(cur), pp=pts(prev), lc=path(pc), pk=cur.indexOf(Math.max.apply(null,cur));
  var grid='', yl=''; for(var g=4;g>=0;g--){ var v=mx*g/4, y=Hd-Hd*v/mx; grid+='<line class="gl" x1="0" x2="'+Wd+'" y1="'+y+'" y2="'+y+'" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>'; yl+='<span>'+Math.round(v)+'</span>'; }
  var xl=''; for(var x=0;x<14;x+=2) xl+='<span>'+lab[x]+'</span>'; xl+='<span>'+lab[13]+'</span>';
  var svg='<div class="ph-yl">'+yl+'</div><div class="ph-pl"><svg viewBox="0 0 '+Wd+' '+Hd+'" preserveAspectRatio="none"><defs><linearGradient id="phg" x1="0" x2="0" y1="0" y2="1"><stop class="s0" offset="0"/><stop class="s1" offset="1"/></linearGradient></defs>'+grid+
    '<path class="lp" d="'+path(pp)+'" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/><path class="ar" d="'+lc+' L'+Wd+','+Hd+' L0,'+Hd+' Z"/><path class="lc" d="'+lc+'" stroke-width="2.4" vector-effect="non-scaling-stroke"/>'+
    (tot?'<line class="pk" x1="'+pc[pk][0]+'" x2="'+pc[pk][0]+'" y1="'+pc[pk][1]+'" y2="'+Hd+'" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>':'')+'</svg>'+
    (tot?'<div class="ph-tip" style="'+(pk<4?'transform:translate(12px,-50%);':'')+'left:'+(pc[pk][0]/Wd*100)+'%;top:'+(pc[pk][1]/Hd*100)+'%"><small>'+lab[pk]+' · cao nhất</small><b>'+cur[pk]+' hoạt động</b></div>':'')+'</div><div class="ph-xl">'+xl+'</div>';
  var chg=ptot?Math.round((tot-ptot)/ptot*100):null;
  var chgH=chg==null?'':'<span class="'+(chg>=0?'ph-up':'ph-dn')+'">'+(chg>=0?'▲ ':'▼ ')+Math.abs(chg)+'%</span>';
  /* heatmap: thứ x giờ, 14 ngày */
  var hm=[]; for(var a=0;a<7;a++){ hm.push([]); for(var h=0;h<24;h++) hm[a].push(0); }
  ev.forEach(function(d){ var k=Math.floor((today-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5); if(k<0||k>=14) return; hm[(d.getDay()+6)%7][d.getHours()]++; });
  var hmx=0, best=null; hm.forEach(function(r,ri){ r.forEach(function(v,hi){ if(v>hmx){ hmx=v; best=[ri,hi]; } }); });
  var DN=['T2','T3','T4','T5','T6','T7','CN'], hmH='';
  hm.forEach(function(r,ri){ hmH+='<span>'+DN[ri]+'</span>'+r.map(function(v){ var c=!v?0:hmx<=1?4:Math.min(4,Math.ceil(v/hmx*4)); return '<i class="ph-h'+c+'" title="'+v+'"></i>'; }).join(''); });
  /* trạng thái đội */
  var stk=[[nRun,'run'],[nWarn,'warn'],[nStop,'stop'],[nOff,'off']].filter(function(x){return x[0];}).map(function(x){ return '<i class="ph-c-'+x[1]+'" style="flex:'+x[0]+'"></i>'; }).join('');
  var SN={run:['ph-s-run','Đang chạy'],warn:['ph-s-warn','Cảnh báo'],stop:['ph-s-stop','Đã dừng'],off:['ph-s-off','Chưa cấu hình']}, ORD={stop:0,warn:1,off:2,run:3};
  var teamL=team.slice().sort(function(a,b){ return ORD[a.st]-ORD[b.st]; }).map(function(x){ var s=SN[x.st]; return '<div class="ph-wr"><span class="ph-dt ph-c-'+x.st+'"></span>'+E(x.name)+'<span class="ph-sn '+s[0]+'">'+s[1]+'</span></div>'; }).join('');
  var jobL=jobs().map(function(j){ return '<div class="ph-wr"><span class="ph-dt ph-j-'+(j.status==='stop'?'stop':j.status==='warn'?'warn':'run')+'"></span>'+E(j.name)+'<small>'+E(j.last||'—')+'</small></div>'; }).join('')||'<div class="ph-emp">Đang tải…</div>';
  /* chờ duyệt */
  var ap=W.slice(0,2).map(function(t){ var dis=S.busy?' disabled':'';
    return '<div class="ph-ap"><b>#'+E(t.id)+' · '+E(t.text)+'</b><p>'+E(RN[t.robot]||t.robot)+' · '+E(t.at||'')+'</p>'+(admin?'<div class="ph-ab"><button class="y"'+dis+' onclick="__paiDecide('+t.id+',\'approve\')">Duyệt</button><button class="n"'+dis+' onclick="__paiDecide('+t.id+',\'reject\')">Từ chối</button></div>':'')+'</div>'; }).join('')||'<div class="ph-emp">Không có việc nào chờ anh duyệt.</div>';
  var na='—'; function ld(v){ return (S.paiLoading&&!S.pai)?'…':v; }
  var kp='<div class="ph-kp">'+
    '<div class="ph-k or"><div class="t"><span class="ic"><i class="ti ti-bolt"></i></span>AI đang chạy</div><b>'+ld(nRun)+'<small>/ '+ld(team.length)+'</small></b><p>'+(nStop?'<span class="ph-dn">'+nStop+' đã dừng</span>':'<span class="ph-up">Không có AI dừng</span>')+(nOff?nOff+' chưa cấu hình':'')+'</p></div>'+
    '<div class="ph-k" style="cursor:pointer" onclick="__paiSub(\'page\')"><div class="t"><span class="ic"><i class="ti ti-eye"></i></span>Lượt xem Page</div><b>'+(pg?pgNf(pg.s.v):'…')+'<small>7 ngày</small></b><p>'+(pg?pgDelta(pg.s.v,pg.ps.v).replace(/pg-pill/g,'pg-pill')+' so 7 ngày trước':'Đang tải')+'</p></div>'+
    '<div class="ph-k" style="cursor:pointer" onclick="__paiSub(\'page\')"><div class="t"><span class="ic"><i class="ti ti-calendar-off"></i></span>Ngày không đăng bài</div><b>'+(pg?pg.s.run.length:'…')+'<small>/ 7 ngày</small></b><p>'+(pg?(pg.s.run.length?'<span class="ph-dn">'+pg.s.run.map(pgVn).join(', ')+'</span>':'<span class="ph-up">Ngày nào cũng có bài</span>'):'')+'</p></div>'+
    '<div class="ph-k"><div class="t"><span class="ic"><i class="ti ti-shield-lock"></i></span>Điểm bảo mật</div><b>'+(sec&&sec.score!=null?E(sec.score):na)+'<small>/100</small></b><p>'+(sec&&sec.at?'Quét lúc '+E(sec.at):'Chưa quét')+'</p></div></div>';
  var r2='<div class="ph-r2"><div class="ph-cd"><div class="ph-ch"><div><h3>Hoạt động theo ngày</h3><p>Lần chạy của đội AI và nhật ký giám sát</p></div><span class="ph-sp"></span><span class="ph-lg"><span><i class="ph-c-run"></i>14 ngày này</span><span><i class="ph-c-prev"></i>14 ngày trước</span></span></div>'+
    '<div class="ph-big"><b>'+tot+'</b>'+chgH+'<small>hoạt động trong 14 ngày</small></div><div class="ph-cw">'+svg+'</div></div>'+
    '<div class="ph-rc"><div class="ph-dk"><div class="ph-ch"><span class="i2"><i class="ti ti-chart-line"></i></span><h3>Page · 7 ngày</h3><span class="mg" onclick="__paiSub(\'page\')">Xem số liệu</span></div>'+pgHome(pg)+'</div>'+
    '<div class="ph-gv"><div class="ph-ch"><span class="i3"><i class="ti ti-alert-triangle"></i></span><h3>Cần chú ý</h3><a onclick="__paiSub(\'risk\')">Sức khoẻ hệ thống →</a></div>'+homeWarn(pg)+'</div></div></div>';
  var r3='<div class="ph-r3"><div class="ph-cd"><div class="ph-ch"><div><h3>Trạng thái đội AI</h3><p>'+team.length+' AI · robot + tác vụ nền</p></div><span class="ph-bt" onclick="__paiSub(\'robot\')">Robot</span></div><div class="ph-stk">'+stk+'</div><div class="ph-ls">'+teamL+'</div></div>'+
    '<div class="ph-cd"><div class="ph-ch"><div><h3>Giờ AI hoạt động</h3><p>Theo thứ và giờ · 14 ngày</p></div></div><div class="ph-hm">'+hmH+'</div><div class="ph-hf"><span>Ít <i class="ph-h0"></i><i class="ph-h1"></i><i class="ph-h2"></i><i class="ph-h3"></i><i class="ph-h4"></i> Nhiều</span><span>'+(best?'Bận nhất: <b>'+DN[best[0]]+', '+('0'+best[1]).slice(-2)+':00</b>':'Chưa có hoạt động')+'</span></div></div>'+
    '<div class="ph-cd"><div class="ph-ch"><div><h3>Tác vụ nền</h3><p>Lần chạy gần nhất</p></div><span class="ph-bt" onclick="__paiSub(\'risk\')">Rủi ro</span></div><div class="ph-ls" style="margin-top:6px">'+jobL+'</div></div></div>';
  return waitMsg()+(S.error?'<div class="pai-msg">'+E(S.error)+'</div>':'')+'<div class="ph">'+kp+r2+r3+'</div>';
}
window.__phGo=function(){ var el=document.getElementById('ph-cmd'), v=el?el.value.trim():''; if(!v) return; S.sub='chat'; S.draft=v; render(); window.__paiSend(); };
/* ---------- Số liệu Page (02/12/2026 — mockup GlowClaw đã duyệt) ----------
   Dữ liệu: API_URL?action=aiops → metrics (tab "Số liệu") + cfg (tab "Cấu hình": ngưỡng Tốt/Ổn — sửa ở Sheet, không cần sửa code).
   - Ngày của số liệu FB = ngày theo giờ Mỹ (FB chốt ngày như vậy); bài đăng & giờ đăng = giờ VN.
   - "Người xem": kỳ 7 ngày / 28 ngày lấy số KHÔNG TRÙNG của FB; kỳ khác chỉ cộng được "lượt người xem" → ghi rõ.
   - Tỉ lệ tương tác theo ngày: bỏ ngày có ít lượt xem hơn ngưỡng "Lọc nhiễu tỉ lệ" (mặc định 50) để khỏi vọt 4–5% giả.
   - Khung có style chứa "-30000px" + class v5: theme-v5 bỏ qua → giữ đúng màu cam·đen·kem. */
var PG_OR='#F26B3A', PG_INK='#1E1A17', PG_MU='#8C847B', PG_LN='#F0EBE4', PG_DW=['T2','T3','T4','T5','T6','T7','CN'];
var PG_K={ 'Lượt xem nội dung':'v', 'Người xem (theo ngày)':'u', 'Tương tác bài viết':'e', 'Theo dõi mới':'f', 'Lượt xem video':'vv', 'Bài đã đăng':'p', 'Giờ đăng':'h', 'Người xem 7 ngày':'w7', 'Người xem 28 ngày':'w28' };
function pgNum(s){ s=String(s==null?'':s).trim(); if(!s) return 0; return Number(s.replace(/[^\d-]/g,''))||0; }
function pgIso(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function pgDt(s){ var p=String(s).split('-'); return new Date(+p[0],p[1]-1,+p[2]); }
function pgAdd(s,n){ var d=pgDt(s); d.setDate(d.getDate()+n); return pgIso(d); }
function pgVn(s){ var p=String(s).split('-'); return p[2]+'/'+p[1]; }
function pgNf(n){ return (Math.round(n*10)/10).toLocaleString('vi-VN'); }
function pgDays(a,b){ var o=[]; for(var x=a;x<=b&&o.length<400;x=pgAdd(x,1)) o.push(x); return o; }
function pgToday(){ return pgIso(new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Ho_Chi_Minh'}))); }
function pgData(){
  var M=(S.ops&&S.ops.metrics)||[], D={};
  M.forEach(function(r){ if(r.nguon&&r.nguon!=='Page') return; var k=PG_K[r.chiSo]; if(!k||!/^\d{4}-\d{2}-\d{2}$/.test(r.ngay)) return;
    var o=D[r.ngay]=D[r.ngay]||{};
    if(k==='h'){ try{ o.h=JSON.parse(r.giaTri)||[]; }catch(e){ o.h=[]; } } else o[k]=pgNum(r.giaTri); });
  return D; }
function pgCfg(){ var C={}; ((S.ops&&S.ops.cfg)||[]).forEach(function(c){ C[c.chiSo]=c; });
  function g(k,t,o,u){ var c=C[k]; return { tot:c?c.tot:t, on:c?c.on:o, dv:c?c.donVi:u }; }
  return { v:g('Lượt xem/ngày',200,50,'lượt'), u:g('Người xem/ngày',100,30,'người'), r:g('Tỉ lệ tương tác',3,1,'%'), vv:g('Xem video/ngày',50,10,'lượt'),
    cov:g('Ngày có bài',90,60,'%'), f:g('Theo dõi mới/ngày',1,0.1,'người'), noise:(C['Lọc nhiễu tỉ lệ']?C['Lọc nhiễu tỉ lệ'].tot:50) }; }
function pgRange(D){
  var last=Object.keys(D).filter(function(d){ return D[d].v!=null; }).sort().pop()||pgToday();
  if(!S.pr) S.pr={k:'7',a:pgAdd(last,-6),b:last};
  return S.pr; }
function pgSum(D,L){ var s={v:0,u:0,e:0,f:0,vv:0,p:0,n:0,np:0,run:[],has:[]};
  L.forEach(function(d){ var o=D[d]; if(!o||o.v==null&&o.p==null) return; s.has.push(d); if(o.v!=null) s.n++;
    s.v+=o.v||0; s.u+=o.u||0; s.e+=o.e||0; s.f+=o.f||0; s.vv+=o.vv||0; s.p+=o.p||0;
    if(o.p!=null){ s.np++; if(!o.p) s.run.push(d); } });
  return s; }
function pgDelta(a,b){ if(!b||(b<30&&a>b*5)) return '<span class="pg-pill na">'+(b?'chưa đủ để so':'chưa có kỳ trước')+'</span>'; var c=Math.round((a-b)/b*100);
  return '<span class="pg-pill '+(c>=0?'up':'dn')+'">'+(c>=0?'▲':'▼')+' '+Math.abs(c)+'%</span>'; }
function pgCss(){
  if(document.getElementById('pg-css')) return;
  var s=document.createElement('style'); s.id='pg-css'; s.setAttribute('data-bx-v5',''); s.textContent=
'.pgs{display:grid;grid-template-rows:auto auto minmax(0,1fr) 248px;height:max(640px,calc(100vh - 150px));box-sizing:border-box;gap:12px;padding:12px;background:#F5F2ED;flex:1;min-height:0;color:#1E1A17;font-family:Inter,-apple-system,sans-serif}'+
'.pg-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.pg-hd h2{font-size:18px;font-weight:600;margin:0}.pg-hd h2 span{color:#F26B3A}.pg-hd p{margin:2px 0 0;color:#8C847B;font-size:12px}'+
'.pg-rg{position:relative;display:flex;gap:8px;align-items:center}'+
'.pg-seg{display:flex;background:#fff;border:1px solid #EEE8E0;border-radius:10px;padding:3px}.pg-seg span{padding:5px 11px;border-radius:7px;color:#6E665E;font-size:12px;cursor:pointer;user-select:none}.pg-seg span.on{background:#1E1A17;color:#fff}'+
'.pg-db{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #EEE8E0;border-radius:10px;padding:7px 11px;font-size:12px;cursor:pointer;font-feature-settings:"tnum"}.pg-db i{font-size:15px;color:#6E665E}'+
'.pg-pop{display:none;position:absolute;right:0;top:calc(100% + 8px);width:330px;background:#fff;border-radius:12px;box-shadow:0 12px 32px -12px rgba(30,26,23,.35);padding:14px;z-index:20}.pg-pop.on{display:block}'+
'.pg-pr{display:flex;align-items:flex-end;gap:8px}.pg-pr>span{padding-bottom:9px;color:#8C847B}.pg-pr label{flex:1;font-size:11px;color:#6E665E;display:flex;flex-direction:column;gap:5px}'+
'.pg-pr input{font:inherit;font-size:13px;color:#1E1A17;border:1px solid #E6E0D8;border-radius:8px;padding:6px 8px;background:#F5F2ED}'+
'.pg-qk{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.pg-qk span{font-size:11.5px;padding:5px 9px;border-radius:7px;background:#F5F2ED;cursor:pointer}.pg-qk span:hover{background:#FFF6F1;color:#C4471A}'+
'.pg-pf{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #F0EBE4;padding-top:10px}.pg-pf small{color:#8C847B;font-size:11px}.pg-pf small.err{color:#C8362A}'+
'.pg-pf button{font:inherit;font-size:12px;font-weight:600;background:#1E1A17;color:#fff;border:0;border-radius:8px;padding:7px 14px;cursor:pointer}'+
'.pg-c{background:#fff;border:1px solid #EEE8E0;border-radius:16px;padding:13px 15px;display:flex;flex-direction:column;min-height:0;min-width:0;position:relative;overflow:hidden}'+
'.pg-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}'+
'.pg-k .t{display:flex;align-items:center;gap:8px;font-size:12px;color:#3A342F;font-weight:500}.pg-k .ic{width:26px;height:26px;border-radius:8px;background:#FFF1EA;color:#F26B3A;display:grid;place-items:center;font-size:14px}'+
'.pg-k .sp{position:absolute;right:14px;top:12px;width:64px;height:26px}.pg-k b{font-size:24px;font-weight:600;letter-spacing:-.4px;margin:6px 0 4px;font-feature-settings:"tnum"}.pg-k b small{font-size:12px;font-weight:400;color:#8C847B;margin-left:3px}'+
'.pg-k .d{font-size:11px;color:#8C847B;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden}'+
'.pg-pill{display:inline-flex;align-items:center;gap:2px;font-size:10.5px;font-weight:600;padding:2px 6px;border-radius:5px}.pg-pill.up{background:#E5F4EA;color:#2E7D4F}.pg-pill.dn{background:#FCE6E1;color:#C8362A}.pg-pill.na{background:#F0EBE4;color:#8C847B;font-weight:500}'+
'.pg-k.hot{background:#F26B3A;border-color:#F26B3A;color:#fff}.pg-k.hot:before,.pg-k.hot:after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.09)}.pg-k.hot:before{width:150px;height:150px;right:-40px;top:-50px}.pg-k.hot:after{width:90px;height:90px;right:30px;bottom:-45px}'+
'.pg-k.hot .t,.pg-k.hot .d,.pg-k.hot b small{color:#FFE3D6}.pg-k.hot .ic{background:rgba(255,255,255,.2);color:#fff}.pg-k.hot .pg-pill{background:rgba(255,255,255,.2);color:#fff}'+
'.pg-r2{display:grid;grid-template-columns:1fr 260px;gap:12px;min-height:0}.pg-r3{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:12px;min-height:0}.pg-r2>.pg-c,.pg-r3>.pg-c{min-height:0}'+
'.pg-ch{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.pg-ch h3{font-size:13px;font-weight:600;margin:0}.pg-ch p{font-size:11px;color:#8C847B;margin:2px 0 0}'+
'.pg-big{display:flex;align-items:center;gap:8px;margin-top:6px}.pg-big b{font-size:21px;font-weight:600;font-feature-settings:"tnum"}.pg-big span{font-size:11px;color:#8C847B}'+
'.pg-lg{display:flex;gap:12px;font-size:11px;color:#6E665E;align-items:center;flex-wrap:wrap}.pg-lg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}'+
'.pg-cv{flex:1;min-height:90px}.pg-ev{display:flex;align-items:center;gap:7px;border:0!important;border-top:1px solid #F0EBE4!important;padding-left:0!important;padding-top:8px;margin-top:4px;font-size:11.5px;color:#3A342F}'+
'.pg-ev i{width:7px;height:7px;border-radius:50%;flex:none}.pg-ok{background:#2E7D4F}.pg-mid{background:#E0A43A}.pg-bad{background:#C8362A}'+
'.pg-dk{background:#1E1A17;border-color:#1E1A17;color:#fff}.pg-dk:before{content:"";position:absolute;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.04);right:-50px;top:-60px}'+
'.pg-dk h3{display:flex;align-items:center;gap:8px;font-size:13px;margin:0}.pg-dk h3 i{width:24px;height:24px;border-radius:7px;background:rgba(255,255,255,.1);display:grid;place-items:center;font-size:14px}'+
'.pg-al{background:rgba(242,107,58,.14);border:1px solid rgba(242,107,58,.35);border-radius:10px;padding:9px 10px;font-size:11.5px;color:#FFD9C9;display:flex;gap:8px;align-items:center}.pg-al i{color:#F26B3A;font-size:16px}.pg-al.ok{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12);color:#D9D2CA}.pg-al.ok i{color:#8FD3A8}'+
'.pg-sb{display:flex;gap:4px;height:10px;margin:10px 0 8px;flex:none}.pg-sb i{border-radius:3px}'+
'.pg-ls{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:2px;min-height:0}.pg-ls div{display:flex;align-items:center;gap:8px;font-size:12px;line-height:1.35}.pg-ls .dot{width:7px;height:7px;border-radius:50%;flex:none}'+
'.pg-ls .v{margin-left:auto;font-weight:600;font-feature-settings:"tnum"}.pg-ls .g{width:46px;text-align:right;font-size:10.5px;color:#8C847B}'+
'.pg-emp{flex:1;display:grid;place-items:center;color:#8C847B;font-size:12px;text-align:center}'+
'.pg-msg{margin:12px;padding:10px 12px;border-radius:10px;background:#FCE6E1;color:#8E2A1E;font-size:12.5px}'+
'.ph-pgv{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px 10px;margin-top:10px}.ph-pgv small{display:block;color:#B8AFA6;font-size:11px}.ph-pgv b{display:block;font-size:19px;color:#fff;font-weight:600;font-feature-settings:"tnum"}.ph-pgn{margin:8px 0 0;color:#8C847B;font-size:11px}'+
'@media(max-width:1100px){.pg-r3{grid-template-columns:1fr 1fr}.pg-r3>.pg-c:last-child{grid-column:1/-1}}'+
'@media(max-width:900px){.pg-cv{min-height:200px}.pg-k .sp{display:none}.pg-k .d{flex-wrap:wrap;white-space:normal}.pgs{grid-template-rows:none;height:auto}.pg-kp{grid-template-columns:1fr 1fr}.pg-r2,.pg-r3{grid-template-columns:1fr}.pg-r3>.pg-c:last-child{grid-column:auto}.pg-cv{min-height:200px}.pg-hd{align-items:flex-start}.pg-pop{width:290px}}';
  document.head.appendChild(s); }
function pgView(){
  pgCss(); hcss(); if(!S.ops&&!S.opsLoading) setTimeout(loadOps,0);
  if(S.opsErr) return '<div class="pg-msg">Không tải được số liệu: '+E(S.opsErr)+'</div>';
  if(!S.ops) return '<div class="pai-soon">Đang tải số liệu Page…</div>';
  var D=pgData();
  if(!Object.keys(D).length) return '<div class="pai-soon">Chưa có số liệu — bot Đo lường chạy lúc 21:07 mỗi ngày.</div>';
  var R=pgRange(D), L=pgDays(R.a,R.b), n=L.length, PL=pgDays(pgAdd(R.a,-n),pgAdd(R.a,-1)), C=pgCfg();
  var s=pgSum(D,L), ps=pgSum(D,PL), nd=s.n||1, rate=s.v?s.e/s.v*100:0, prate=ps.v?ps.e/ps.v*100:0;
  /* người xem: số không trùng khi kỳ = 7 / 28 ngày */
  var ob=D[R.b]||{}, uLab='Lượt người xem', uVal=s.u, uNote='cộng theo ngày', uPrev=ps.u;
  if(n===7&&ob.w7!=null){ uLab='Người xem'; uVal=ob.w7; uNote='không trùng · 7 ngày'; uPrev=(D[pgAdd(R.a,-1)]||{}).w7||0; }
  else if((n===28||n===30)&&ob.w28!=null){ uLab='Người xem'; uVal=ob.w28; uNote='không trùng · 28 ngày'; uPrev=(D[pgAdd(R.a,-1)]||{}).w28||0; }
  S.pgCache={D:D,L:L,PL:PL,C:C,s:s,ps:ps,rate:rate};
  var seg=[['7','1T'],['14','2T'],['30','1Th'],['90','3Th']].map(function(o){ return '<span class="'+(R.k===o[0]?'on':'')+'" onclick="__pgK(\''+o[0]+'\')">'+o[1]+'</span>'; }).join('');
  var hd='<div class="pg-hd"><div><h2>Số liệu Page · <span>Phố Remote BX</span></h2><p>Bot Đo lường cập nhật 21:07 mỗi ngày · '+E((S.ops&&S.ops.at)||'')+'</p></div>'+
    '<div class="pg-rg"><div class="pg-seg">'+seg+'</div><div class="pg-db" onclick="__pgPop()"><i class="ti ti-calendar"></i>'+pgVn(R.a)+' – '+pgVn(R.b)+'<i class="ti ti-chevron-down"></i></div>'+
    '<div class="pg-pop'+(S.pgPop?' on':'')+'" id="pg-pop"><div class="pg-pr"><label>Từ ngày<input type="date" id="pg-a" value="'+R.a+'" max="'+pgToday()+'"></label><span>→</span><label>Đến ngày<input type="date" id="pg-b" value="'+R.b+'" max="'+pgToday()+'"></label></div>'+
    '<div class="pg-qk"><span onclick="__pgQ(\'tw\')">Tuần này</span><span onclick="__pgQ(\'lw\')">Tuần trước</span><span onclick="__pgQ(\'tm\')">Tháng này</span><span onclick="__pgQ(\'lm\')">Tháng trước</span></div>'+
    '<div class="pg-pf"><small id="pg-msg">Tối đa 92 ngày</small><button onclick="__pgApply()">Áp dụng</button></div></div></div></div>';
  var K=[['hot','Lượt xem','eye',pgNf(s.v),'',pgDelta(s.v,ps.v)+'so kỳ trước','v'],
    ['',uLab,'users',pgNf(uVal),'',pgDelta(uVal,uPrev)+uNote,'u'],
    ['','Tỉ lệ tương tác','heart',pgNf(rate),'%',pgDelta(rate,prate)+pgNf(s.e)+' tương tác','r'],
    ['','Bài đã đăng','file-text',pgNf(s.p),'bài',pgDelta(s.p,ps.p)+(s.run.length?'<span style="color:#C8362A">'+s.run.length+' ngày trống</span>':'ngày nào cũng có'),'p']];
  var kp='<div class="pg-kp">'+K.map(function(k,i){ return '<div class="pg-c pg-k '+k[0]+'"><div class="t"><span class="ic"><i class="ti ti-'+k[2]+'"></i></span>'+k[1]+'</div>'+(k[0]?'':'<div class="sp" id="pg-sp'+i+'"></div>')+'<b>'+k[3]+'<small>'+k[4]+'</small></b><div class="d">'+k[5]+'</div></div>'; }).join('')+'</div>';
  var r2='<div class="pg-r2"><div class="pg-c"><div class="pg-ch"><div><h3>Lượt xem nội dung</h3><p>Mỗi ngày, so với kỳ trước</p></div><div class="pg-lg"><span><i style="background:#F26B3A"></i>Kỳ này</span><span><i style="background:#C9C2BA"></i>Kỳ trước</span></div></div>'+
      '<div class="pg-big"><b>'+pgNf(s.v)+'</b>'+pgDelta(s.v,ps.v)+'<span>lượt xem trong '+n+' ngày</span></div><div class="pg-cv" id="pg-c1"></div><div class="pg-ev" id="pg-e1"></div></div>'+
    '<div class="pg-c pg-dk"><h3><i class="ti ti-target-arrow"></i>Điểm hiệu quả</h3><div class="pg-cv" id="pg-c2" style="min-height:140px"></div><div id="pg-al"></div></div></div>';
  var r3='<div class="pg-r3"><div class="pg-c"><div class="pg-ch"><div><h3>Bảng đo lường hiệu quả</h3><p>So với ngưỡng ở tab Cấu hình</p></div>'+(S.ops.sheetUrl?'<a class="pg-pill na" style="text-decoration:none" href="'+E(S.ops.sheetUrl)+'" target="_blank" rel="noopener">Sửa ngưỡng</a>':'')+'</div><div class="pg-sb" id="pg-sb"></div><div class="pg-ls" id="pg-ls"></div></div>'+
    '<div class="pg-c"><div class="pg-ch"><div><h3>Lịch đăng bài</h3><p>Số bài theo giờ và thứ (giờ VN)</p></div></div><div class="pg-cv" id="pg-c3"></div><div class="pg-ev" id="pg-e3"></div></div>'+
    '<div class="pg-c"><div class="pg-ch"><div><h3>Theo thứ</h3><p>TB lượt xem · video</p></div><div class="pg-lg"><span><i style="background:#1E1A17"></i>Xem</span><span><i style="background:repeating-linear-gradient(45deg,#F26B3A 0 2px,#FBD3C2 2px 4px)"></i>Video</span></div></div><div class="pg-cv" id="pg-c4"></div><div class="pg-ev" id="pg-e4"></div></div></div>';
  setTimeout(pgDraw,0);
  return '<div class="pgs v5" style="--bx-keep:-30000px">'+hd+kp+r2+r3+'</div>';
}
var PG_EC={};
function pgEc(id){ var el=document.getElementById(id); if(!el||!window.echarts) return null; var c=PG_EC[id]; if(c&&c.getDom()===el) return c; if(c) try{ c.dispose(); }catch(e){} return (PG_EC[id]=echarts.init(el,null,{renderer:'svg'})); }
var PG_AX={axisLine:{show:false},axisTick:{show:false},axisLabel:{color:PG_MU,fontSize:10.5,fontFamily:'Inter'}};
var PG_TT={backgroundColor:PG_INK,borderWidth:0,padding:[6,10],textStyle:{color:'#fff',fontSize:11.5,fontFamily:'Inter'},extraCssText:'border-radius:8px;box-shadow:none'};
function pgEv(id,c,t){ var el=document.getElementById(id); if(el) el.innerHTML='<i class="pg-'+c+'"></i>'+t; }
var pgHatchC; function pgHatch(){ if(pgHatchC) return pgHatchC; var c=document.createElement('canvas'); c.width=c.height=6; var x=c.getContext('2d'); x.fillStyle='#FBD3C2'; x.fillRect(0,0,6,6); x.strokeStyle=PG_OR; x.lineWidth=1.6; x.beginPath(); x.moveTo(0,6); x.lineTo(6,0); x.moveTo(-1,1); x.lineTo(1,-1); x.moveTo(5,7); x.lineTo(7,5); x.stroke(); return (pgHatchC=c); }
function pgDraw(){
  var Q=S.pgCache; if(!Q||!window.echarts||!document.getElementById('pg-c1')) return;
  var D=Q.D, L=Q.L, PL=Q.PL, C=Q.C, s=Q.s, rate=Q.rate, H=L.filter(function(d){ return D[d]&&D[d].v!=null; });
  var nd=H.length||1, avg=s.v/nd;
  /* sparklines */
  [[1,'u',PG_OR],[2,'r',PG_INK],[3,'p',PG_OR]].forEach(function(z){ var c=pgEc('pg-sp'+z[0]); if(!c) return;
    var data=L.map(function(d){ var o=D[d]||{}; return z[1]==='r'?(o.v>=C.noise?o.e/o.v*100:null):(o[z[1]]==null?null:o[z[1]]); });
    c.setOption({grid:{left:0,right:0,top:2,bottom:2},xAxis:{type:'category',show:false,data:L},yAxis:{show:false},series:[{type:'line',smooth:true,symbol:'none',connectNulls:true,lineStyle:{color:z[2],width:1.6},data:data}]},true); });
  /* lượt xem: kỳ này vs kỳ trước */
  var cur=L.map(function(d){ return D[d]&&D[d].v!=null?D[d].v:null; }), prev=PL.map(function(d){ return D[d]&&D[d].v!=null?D[d].v:null; });
  var mx=-1, pi=-1; cur.forEach(function(v,i){ if(v!=null&&v>mx){ mx=v; pi=i; } });
  var c1=pgEc('pg-c1'); if(c1) c1.setOption({grid:{left:36,right:24,top:22,bottom:22},
    tooltip:Object.assign({trigger:'axis',axisPointer:{type:'line',lineStyle:{color:PG_OR,type:'dashed'}},formatter:function(p){ var i=p[0].dataIndex; return pgVn(L[i])+' · <b>'+pgNf(cur[i]||0)+'</b> lượt'+(prev[i]!=null?'<br><span style="color:#B8AFA6">kỳ trước '+pgVn(PL[i])+': '+pgNf(prev[i])+'</span>':''); }},PG_TT),
    xAxis:Object.assign({type:'category',boundaryGap:false,data:L.map(pgVn)},PG_AX),
    yAxis:Object.assign({type:'value',splitNumber:3,splitLine:{lineStyle:{color:PG_LN,type:'dashed'}}},PG_AX),
    series:[{type:'line',smooth:.45,symbol:'none',lineStyle:{color:PG_OR,width:2.4},
      areaStyle:{color:new echarts.graphic.LinearGradient(0,0,0,1,[{offset:0,color:'rgba(242,107,58,.28)'},{offset:1,color:'rgba(242,107,58,0)'}])},data:cur,
      markPoint:pi<0?undefined:{symbol:'circle',symbolSize:9,itemStyle:{color:'#fff',borderColor:PG_OR,borderWidth:2},label:{show:true,position:pi>L.length*.7?'left':'right',distance:8,formatter:pgVn(L[pi])+' · đỉnh\n{b|'+pgNf(cur[pi])+' lượt}',backgroundColor:PG_INK,color:'#fff',fontSize:10.5,padding:[5,8],borderRadius:7,lineHeight:15,rich:{b:{fontWeight:600,fontSize:12,color:'#fff'}}},data:[{coord:[pi,cur[pi]]}]},
      markLine:pi<0?undefined:{symbol:'none',silent:true,lineStyle:{color:PG_OR,type:'dashed',width:1},label:{show:false},data:[{xAxis:pi}]}},
      {type:'line',smooth:.45,symbol:'none',lineStyle:{color:'#C9C2BA',width:1.6,type:'dashed'},data:prev}]},true);
  var lastD=H[H.length-1];
  if(!H.length) pgEv('pg-e1','mid','Chưa có số liệu trong khoảng này');
  else if(lastD&&D[lastD].v<avg*.2&&H.length>2) pgEv('pg-e1','bad','Đỉnh '+pgVn(L[pi])+' ('+pgNf(mx)+') · cuối kỳ còn '+pgNf(D[lastD].v));
  else pgEv('pg-e1',avg>=C.v.tot?'ok':avg>=C.v.on?'mid':'bad','TB '+pgNf(avg)+' lượt/ngày · đỉnh '+(pi<0?'—':pgVn(L[pi])));
  /* bảng hiệu quả */
  var cov=s.np?(s.np-s.run.length)/s.np*100:0, uday=s.u/nd, vday=s.vv/nd, fday=s.f/nd;
  function lv(v,t){ return v>=t.tot?2:v>=t.on?1:0; }
  var rows=[['Lượt xem/ngày',pgNf(avg),lv(avg,C.v),'≥'+pgNf(C.v.tot)],['Lượt người xem/ngày',pgNf(uday),lv(uday,C.u),'≥'+pgNf(C.u.tot)],['Tỉ lệ tương tác',pgNf(rate)+'%',lv(rate,C.r),'≥'+pgNf(C.r.tot)+'%'],
    ['Xem video/ngày',pgNf(vday),lv(vday,C.vv),'≥'+pgNf(C.vv.tot)],['Ngày có bài',pgNf(cov)+'%',lv(cov,C.cov),'≥'+pgNf(C.cov.tot)+'%'],['Theo dõi mới/ngày',pgNf(fday),lv(fday,C.f),'≥'+pgNf(C.f.tot)]];
  var CL=['#C8362A','#F7A27F',PG_INK], TX=['Yếu','Ổn','Tốt'], cnt=[0,0,0]; rows.forEach(function(r){ cnt[r[2]]++; });
  var sb=document.getElementById('pg-sb'); if(sb) sb.innerHTML=[2,1,0].map(function(i){ return cnt[i]?'<i style="flex:'+cnt[i]+';background:'+CL[i]+'" title="'+TX[i]+': '+cnt[i]+'"></i>':''; }).join('');
  var ls=document.getElementById('pg-ls'); if(ls) ls.innerHTML=rows.map(function(r){ return '<div title="'+TX[r[2]]+'"><span class="dot" style="background:'+CL[r[2]]+'"></span>'+r[0]+'<span class="g">'+r[3]+'</span><span class="v">'+r[1]+'</span></div>'; }).join('');
  /* điểm hiệu quả */
  var score=Math.round(rows.reduce(function(a,r){ return a+r[2]; },0)/(rows.length*2)*100);
  var c2=pgEc('pg-c2'); if(c2) c2.setOption({series:[{type:'gauge',startAngle:210,endAngle:-30,radius:'92%',center:['50%','56%'],min:0,max:100,progress:{show:true,width:12,roundCap:true,itemStyle:{color:PG_OR}},
    axisLine:{roundCap:true,lineStyle:{width:12,color:[[1,'rgba(255,255,255,.1)']]}},axisTick:{show:false},splitLine:{show:false},axisLabel:{show:false},pointer:{show:false},anchor:{show:false},
    title:{offsetCenter:[0,'40%'],color:'#B8AFA6',fontSize:11,fontFamily:'Inter'},detail:{offsetCenter:[0,'-2%'],fontSize:32,fontWeight:600,color:'#fff',fontFamily:'Inter',formatter:'{value}'},
    data:[{value:score,name:cnt[2]+' tốt · '+cnt[1]+' ổn · '+cnt[0]+' yếu'}]}]},true);
  var al=document.getElementById('pg-al'); if(al) al.innerHTML=s.run.length?'<div class="pg-al"><i class="ti ti-alert-triangle"></i><span>'+s.run.length+' ngày không đăng bài'+(s.run.length<=4?' ('+s.run.map(pgVn).join(', ')+')':'')+'</span></div>':'<div class="pg-al ok"><i class="ti ti-circle-check"></i><span>Ngày nào cũng có bài</span></div>';
  /* lịch đăng bài: thứ × giờ */
  var hrs=[]; for(var h=6;h<=23;h++) hrs.push(h);
  var hm={}, hmx=0, tot=0, best=null; L.forEach(function(d){ var o=D[d]; if(!o||!o.h) return; var w=(pgDt(d).getDay()+6)%7; o.h.forEach(function(x){ var hh=Math.max(6,Math.min(23,x)); var k=w+'_'+hh; hm[k]=(hm[k]||0)+1; tot++; if(hm[k]>hmx){ hmx=hm[k]; best=[w,hh]; } }); });
  var hd=[]; PG_DW.forEach(function(_,y){ hrs.forEach(function(h,x){ hd.push([x,y,hm[y+'_'+h]||0]); }); });
  var c3=pgEc('pg-c3'); if(c3) c3.setOption({grid:{left:26,right:4,top:6,bottom:20},tooltip:Object.assign({formatter:function(p){ return PG_DW[p.value[1]]+' '+hrs[p.value[0]]+':00 · <b>'+p.value[2]+'</b> bài'; }},PG_TT),
    xAxis:{type:'category',data:hrs.map(function(h){ return h+'h'; }),axisLine:{show:false},axisTick:{show:false},axisLabel:{color:PG_MU,fontSize:10,interval:2}},
    yAxis:Object.assign({type:'category',data:PG_DW,inverse:true},PG_AX),
    visualMap:{show:false,min:0,max:Math.max(1,hmx),inRange:{color:['#F3EEE8','#FBD3C2','#F7A27F','#F26B3A']}},
    series:[{type:'heatmap',data:hd,itemStyle:{borderColor:'#fff',borderWidth:3,borderRadius:4}}]},true);
  var dc=[0,0,0,0,0,0,0], hc={}; for(var kk in hm){ var pp=kk.split('_'); dc[+pp[0]]+=hm[kk]; hc[pp[1]]=(hc[pp[1]]||0)+hm[kk]; }
  var bd=dc.indexOf(Math.max.apply(null,dc)), bh=Object.keys(hc).sort(function(x,y){ return hc[y]-hc[x]; })[0];
  if(!tot) pgEv('pg-e3','mid','Chưa có giờ đăng trong kỳ này');
  else pgEv('pg-e3',s.run.length?'mid':'ok',tot+' bài · nhiều nhất '+PG_DW[bd]+' ('+dc[bd]+' bài) · giờ hay đăng '+bh+'h');
  /* theo thứ trong tuần */
  var wv=[[],[],[],[],[],[],[]]; H.forEach(function(d){ wv[(pgDt(d).getDay()+6)%7].push(D[d]); });
  var av=wv.map(function(a){ return a.length?a.reduce(function(t,r){ return t+(r.v||0); },0)/a.length:0; }), vv=wv.map(function(a){ return a.length?a.reduce(function(t,r){ return t+(r.vv||0); },0)/a.length:0; });
  var bi=av.indexOf(Math.max.apply(null,av));
  var c4=pgEc('pg-c4'); if(c4) c4.setOption({grid:{left:34,right:4,top:10,bottom:20},
    tooltip:Object.assign({trigger:'axis',axisPointer:{type:'none'},formatter:function(p){ var i=p[0].dataIndex; return PG_DW[i]+' · TB <b>'+pgNf(av[i])+'</b> lượt xem · '+pgNf(vv[i])+' video'; }},PG_TT),
    xAxis:{type:'category',data:PG_DW.map(function(d,i){ return i===bi&&av[bi]?'{b|'+d+'}':d; }),axisLine:{show:false},axisTick:{show:false},axisLabel:{interval:0,color:PG_MU,fontSize:10.5,rich:{b:{fontWeight:700,color:PG_INK,fontSize:10.5}}}},
    yAxis:Object.assign({type:'value',splitNumber:3,splitLine:{lineStyle:{color:PG_LN,type:'dashed'}}},PG_AX),
    series:[{type:'bar',stack:'a',barWidth:16,data:av.map(function(v,i){ var b=Math.max(0,Math.round(v-Math.min(v,vv[i]))); return {value:b,itemStyle:{color:i===bi?PG_OR:PG_INK,borderRadius:vv[i]?0:[4,4,0,0]}}; })},
      {type:'bar',stack:'a',barWidth:16,data:vv.map(function(v,i){ return {value:Math.round(Math.min(v,av[i])),itemStyle:{borderRadius:[4,4,0,0],color:{image:pgHatch(),repeat:'repeat'}}}; })}]},true);
  setTimeout(pgResize,60); setTimeout(pgResize,400);
  if(av[bi]) pgEv('pg-e4','ok','Thứ tốt nhất: '+PG_DW[bi]+' · TB '+pgNf(av[bi])+' lượt'+(H.length<14?' (cần ≥ 2 tuần để chắc)':''));
  else pgEv('pg-e4','mid','Chưa có số liệu');
}
function pgResize(){ for(var k in PG_EC){ try{ if(document.body.contains(PG_EC[k].getDom())) PG_EC[k].resize(); }catch(e){} } }
window.addEventListener('resize',pgResize);
window.__pgK=function(k){ var D=pgData(), last=Object.keys(D).filter(function(d){ return D[d].v!=null; }).sort().pop()||pgToday(); S.pgPop=false; S.pr={k:k,a:pgAdd(last,1-(+k)),b:last}; render(); };
window.__pgPop=function(){ S.pgPop=!S.pgPop; var p=document.getElementById('pg-pop'); if(p) p.classList.toggle('on',S.pgPop); };
window.__pgQ=function(q){ var t=pgDt(pgToday()), a, b, mon=new Date(t); mon.setDate(t.getDate()-((t.getDay()+6)%7));
  if(q==='tw'){ a=mon; b=t; } if(q==='lw'){ a=new Date(mon); a.setDate(a.getDate()-7); b=new Date(mon); b.setDate(b.getDate()-1); }
  if(q==='tm'){ a=new Date(t.getFullYear(),t.getMonth(),1); b=t; } if(q==='lm'){ a=new Date(t.getFullYear(),t.getMonth()-1,1); b=new Date(t.getFullYear(),t.getMonth(),0); }
  var A=document.getElementById('pg-a'), B=document.getElementById('pg-b'); if(A) A.value=pgIso(a); if(B) B.value=pgIso(b); };
window.__pgApply=function(){ var a=(document.getElementById('pg-a')||{}).value, b=(document.getElementById('pg-b')||{}).value, m=document.getElementById('pg-msg');
  function err(t){ if(m){ m.textContent=t; m.className='err'; } }
  if(!a||!b) return err('Chọn đủ 2 ngày'); if(a>b) return err('Ngày bắt đầu phải trước ngày kết thúc'); if(pgDays(a,b).length>92) return err('Tối đa 92 ngày');
  S.pgPop=false; S.pr={k:'',a:a,b:b}; render(); };
document.addEventListener('click',function(e){ if(!S.pgPop) return; if(e.target.closest&&e.target.closest('.pg-rg')) return; S.pgPop=false; var p=document.getElementById('pg-pop'); if(p) p.classList.remove('on'); });

/* ---------- Sức khoẻ hệ thống: gộp Rủi ro · Bảo mật · Nhật ký chạy · Nhật ký giám sát ---------- */
var HEALTH=[['risk','Rủi ro'],['sec','Bảo mật'],['runs','Nhật ký chạy'],['log','Nhật ký giám sát']];
function healthTabs(){ return '<div class="pai-tb" style="background:#fff">'+HEALTH.map(function(h){ return '<span class="'+(S.sub===h[0]?'on':'')+'" onclick="__paiSub(\''+h[0]+'\')">'+h[1]+'</span>'; }).join('')+'</div>'; }

function pgHome7(){ if(!S.ops) return null; var D=pgData(), last=Object.keys(D).filter(function(d){ return D[d].v!=null; }).sort().pop(); if(!last) return null;
  var L=pgDays(pgAdd(last,-6),last), PL=pgDays(pgAdd(last,-13),pgAdd(last,-7)); return { s:pgSum(D,L), ps:pgSum(D,PL), last:last }; }
function pgHome(pg){ if(!pg) return '<div class="ph-emp" style="color:#B8AFA6">'+(S.opsErr?'Không tải được số liệu':'Đang tải…')+'</div>';
  var r=pg.s.v?pg.s.e/pg.s.v*100:0;
  return '<div class="ph-pgv">'+
    [['Lượt xem',pgNf(pg.s.v)],['Tương tác',pgNf(r)+'%'],['Bài đăng',pgNf(pg.s.p)]].map(function(x){ return '<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>'; }).join('')+'</div>'+
    '<p class="ph-pgn">Số liệu tới '+pgVn(pg.last)+' · cập nhật 21:07 mỗi ngày</p>'; }
function homeWarn(pg){ var L=[];
  stopped().forEach(function(j){ L.push(['stop',j.name+' đã tự dừng']); });
  if(pg&&pg.s.run.length) L.push(['warn','Page '+pg.s.run.length+' ngày không đăng bài ('+pg.s.run.map(pgVn).join(', ')+')']);
  var sc=P().security; if(sc&&sc.score!=null&&sc.score<100) L.push(['warn','Điểm bảo mật '+sc.score+'/100']);
  if(!L.length) return '<div class="ph-emp">Không có gì cần xử lý.</div>';
  return '<div class="ph-ls" style="margin-top:6px">'+L.slice(0,4).map(function(x){ return '<div class="ph-wr"><span class="ph-dt ph-c-'+x[0]+'"></span>'+E(x[1])+'</div>'; }).join('')+'</div>'; }
function page(){
  css();
  var V={home:homeView, robot:robotView, page:pgView, risk:riskView, sec:secView, runs:runsView, log:logView};
  if(!V[S.sub]) S.sub='home';
  var body=V[S.sub]();
  if(/^(risk|sec|runs|log)$/.test(S.sub)) body=healthTabs()+body;
  return '<div class="pai-app">'+side()+'<section class="pai-main">'+body+'</section></div>';
}
function render(){ var c=document.getElementById('content'); if(c&&window.currentTab===TAB){ c.innerHTML=page(); var th=document.getElementById('pai-thread'); if(th) th.scrollTop=th.scrollHeight; var ti=document.getElementById('pai-in'); if(ti&&!S.sending&&S.sub==='chat'){ ti.focus(); ti.selectionStart=ti.selectionEnd=ti.value.length; } } banner(); }

window.__paiSub=function(s){ S.sub=s; render(); if(s!=='risk'&&s!=='log') loadPai(); };
window.__paiKey=function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); window.__paiSend(); } else setTimeout(function(){ var el=document.getElementById('pai-in'); if(el) S.draft=el.value; },0); };
window.__paiQ=function(el){ S.draft=el.textContent; render(); var t=document.getElementById('pai-in'); if(t){ t.focus(); } };
window.__paiSend=function(){ var el=document.getElementById('pai-in'), txt=(el?el.value:S.draft).trim(); if(!txt||S.sending) return;
  S.sending=true; S.draft=''; var p=S.pai||{ok:true}; p.chat=(p.chat||[]).concat([{at:'vừa xong',who:'Anh',text:txt}]); S.pai=p; render();
  paiPost({ action:'paiChat', text:txt }, function(){ S.sending=false; }); };
window.__paiDecide=function(id,d){ S.busy='d'+id; render(); paiPost({ action:'paiDecide', id:id, decision:d }, function(){ S.busy=''; }); };
window.__paiScan=function(){ S.busy='scan'; render(); paiPost({ action:'paiScan' }, function(){ S.busy=''; }); };
window.__paiTF=function(f){ S.tf=f; render(); };
window.__paiWk=function(d){ S.wk=d?S.wk+d:0; render(); };
window.__paiSel=function(id){ S.sel=id; render(); };
window.__paiFF=function(k,v,quiet){ S.f[k]=v; if(!quiet) render(); };
window.__paiDay=function(d){ var a=S.f.ngay, i=a.indexOf(d); if(i>-1) a.splice(i,1); else a.push(d); render(); };
window.__paiAddSch=function(){ var f=S.f, bd=f.batDau?f.batDau.split('-').reverse().join('/'):''; var el=document.getElementById('pf-viec'); if(el) f.viec=el.value;
  S.busy='sch'; render(); paiPost({ action:'paiSched', op:'add', robot:f.robot, viec:f.viec, lap:f.lap, ngay:f.ngay, gio:f.gio, batDau:bd, duyet:f.duyet }, function(){ S.busy=''; if(!S.paiErr){ S.f.viec=''; } }); };
window.__paiSch=function(op,id){ S.busy='s'+id; render(); paiPost({ action:'paiSched', op:op, id:id }, function(){ S.busy=''; if(op==='delete') S.sel=null; }); };
window.__paiOpenT=function(id){ S.open[id]=!S.open[id]; render(); };
window.__paiF=function(f){ S.filter=f; render(); };
window.__paiAct=act;
window.__paiOpen=function(){ S.sub='risk'; S.filter='all'; window.go(TAB); };

/* ---------- 7. Router + làm mới ---------- */
var prevGo=window.__paiPrevGo||window.go; window.__paiPrevGo=prevGo;
window.go=function(id){ prevGo.apply(this,arguments); banner(); if(id!==TAB) return; render(); load(); loadPai(); };
if(window.__bxAppBooted){ try{ window.renderNav(); if(window.currentTab) window.go(window.currentTab); }catch(e){ console.warn('[pai] late boot',e); } }
(function first(n){ if(window.BX_ROLE){ banner(); load(); } else if(n<400) setTimeout(function(){ first(n+1); },250); })(0);
setInterval(function(){ if(window.BX_ROLE && document.visibilityState==='visible'){ load(); if(window.currentTab===TAB && !S.sending) loadPai(); } },300000);
})();
