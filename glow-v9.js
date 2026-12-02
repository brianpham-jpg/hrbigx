/* ============================================================
   BigX HR — glow-v9.js  (giao diện kiểu GlowClaw — 02/12/2026)
   - Luôn dùng nền sáng (mẫu GlowClaw chỉ có bản sáng).
   - Thêm tên + quyền tài khoản vào chân thanh bên trái.
   - KHÔNG sửa logic cũ. Gỡ dòng glow-v9.js khỏi index.html là tắt.
   ============================================================ */
(function(){
'use strict';
if(window.__bxGlow9) return; window.__bxGlow9=true;
document.documentElement.setAttribute('data-theme','light');
try{ if(typeof window.bxSetTheme==='function') window.bxSetTheme('light'); }catch(e){}
/* theme-v5 có thể đổi lại theo máy → giữ sáng */
try{ new MutationObserver(function(){ if(document.documentElement.getAttribute('data-theme')!=='light') document.documentElement.setAttribute('data-theme','light'); })
  .observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']}); }catch(e){}

function E(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
var NAME={ 'brian.pham@bigx.vn':'Brian Pham', 'kim.nguyen@bigx.vn':'Kim Nguyễn', 'uyen.nguyen@bigx.vn':'Uyên Nguyễn' };
function me(){
  var right=document.querySelector('#bx-topnav .tn-right'), av=right&&right.querySelector('.tn-av'); if(!av) return false;
  var email=String(window.BX_USER||''); if(!email) return false;
  var box=right.querySelector('.bx9-me');
  if(!box){ box=document.createElement('div'); box.className='bx9-me'; av.parentNode.insertBefore(box,av.nextSibling); }
  box.innerHTML='<b>'+E(NAME[email]||email)+'</b><small>'+(window.BX_ROLE==='viewer'?'Chỉ xem':'Admin · toàn quyền')+'</small>';
  return true;
}
var n=0;(function tick(){ var ok=me(); if(!ok && n++<300) setTimeout(tick,100); })();
/* tiêu đề Bảng điều khiển: lời chào kiểu mẫu */
function greet(){ if(window.currentTab!=='overview') return; var t=document.getElementById('tb-title'), c=document.getElementById('tb-crumb'); if(!t) return;
  var email=String(window.BX_USER||''), nm=(NAME[email]||'').split(' ')[0]||'bạn';
  t.innerHTML=(email==='brian.pham@bigx.vn'?'Chào anh, ':'Chào chị, ')+'<span>'+E(email==='brian.pham@bigx.vn'?'Brian':nm==='Kim'?'Kim':'Uyên')+'.</span>';
  if(c) c.textContent='Đây là tình hình tuyển dụng của BigX hôm nay.'; }
var pg=window.go; if(typeof pg==='function' && !pg.__g9){ var w=function(id){ var r=pg.apply(this,arguments); try{ greet(); }catch(e){} return r; }; w.__g9=1; window.go=w; }
/* thẻ chân thanh bên: tác vụ nền đang chạy (số liệu thật từ Rủi ro hệ thống) */
function card(){
  var nav=document.getElementById('bx-topnav'), right=nav&&nav.querySelector('.tn-right'); if(!right) return;
  var el=nav.querySelector('.bx9-cl'); if(!el){ el=document.createElement('div'); el.className='bx9-cl'; el.onclick=function(){ try{ window.__paiOpen(); }catch(e){} }; nav.insertBefore(el,right); }
  var d=window.__pai&&window.__pai.data, J=(d&&d.jobs)||[]; if(!J.length){ el.innerHTML='<div class="h"><span>Tác vụ nền</span></div><b>…</b><small>Đang tải</small>'; return; }
  var run=J.filter(function(j){return j.status!=='stop';}).length, stop=J.length-run;
  el.innerHTML='<div class="h"><span>Tác vụ nền đang chạy</span><a>Xem</a></div><b>'+run+' / '+J.length+'</b><div class="pb"><i style="width:'+Math.round(run/J.length*100)+'%"></i></div><small>'+(stop?stop+' đã tự dừng · kiểm tra lúc '+E(d.checkedAt||''):'Tất cả ổn · kiểm tra lúc '+E(d.checkedAt||''))+'</small>';
}
setInterval(function(){ try{ card(); greet(); }catch(e){} },3000); setTimeout(function(){ try{ card(); greet(); }catch(e){} },800);
})();
