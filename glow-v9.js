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
/* biểu đồ ECharts: sau khi theme-v5 đổi màu, chuyển xanh lá/xanh chanh → cam, xanh dương → đen (như mẫu) */
var MAPC={'46,129,82':[242,107,58],'141,179,58':[242,107,58],'95,138,14':[30,26,23],'42,114,181':[30,26,23],'176,120,16':[247,162,127]};
function rgbOf(v){ var m; v=String(v).trim();
  if(v[0]==='#'){ var h=v.slice(1); if(h.length===3) h=h.split('').map(function(c){return c+c;}).join(''); if(h.length<6) return null; return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1]; }
  if((m=v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)$/i))) return [+m[1],+m[2],+m[3],m[4]==null?1:+m[4]];
  return null; }
function swap(v){ if(typeof v!=='string') return v; var c=rgbOf(v); if(!c) return v; var t=MAPC[c[0]+','+c[1]+','+c[2]]; if(!t) return v;
  return c[3]>=.999?'rgb('+t.join(',')+')':'rgba('+t.join(',')+','+c[3]+')'; }
function deep(o,d){ if(d>12||o==null) return o; if(typeof o==='string') return swap(o);
  if(Array.isArray(o)){ for(var i=0;i<o.length;i++) o[i]=deep(o[i],d+1); return o; }
  if(typeof o==='object'){ if(o.nodeType||typeof o.getContext==='function') return o; for(var k in o){ if(Object.prototype.hasOwnProperty.call(o,k) && typeof o[k]!=='function') o[k]=deep(o[k],d+1); } }
  return o; }
function patchEC(){ var ec=window.echarts; if(!ec||ec.__g9) return !!(ec&&ec.__g9);
  try{ var tmp=document.createElement('div'); tmp.style.cssText='position:absolute;left:-9999px;width:10px;height:10px'; document.body.appendChild(tmp);
    var inst=ec.init(tmp), proto=Object.getPrototypeOf(inst), so=proto.setOption; ec.dispose(inst); tmp.remove();
    if(so && !so.__g9){ var w=function(opt){ var a=[].slice.call(arguments); try{ a[0]=deep(a[0],0); }catch(e){} return so.apply(this,a); }; w.__g9=1; proto.setOption=w; }
    ec.__g9=true;
    if(window.__bxAppBooted && window.currentTab && typeof window.go==='function') window.go(window.currentTab);
  }catch(e){ console.warn('[g9] echarts',e); }
  return true; }
var ne=0;(function tryEC(){ if(!patchEC() && ne++<100) setTimeout(tryEC,100); })();
setInterval(function(){ try{ card(); greet(); }catch(e){} },3000); setTimeout(function(){ try{ card(); greet(); }catch(e){} },800);
})();
