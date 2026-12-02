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
})();
