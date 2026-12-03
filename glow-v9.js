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
function myName(){ return String(window.BX_NAME||''); } // tên & cách xưng hô do máy chủ trả (whoami)
function me(){
  var right=document.querySelector('#bx-topnav .tn-right'), av=right&&right.querySelector('.tn-av'); if(!av) return false;
  var email=String(window.BX_USER||''); if(!email) return false;
  var box=right.querySelector('.bx9-me');
  if(!box){ box=document.createElement('div'); box.className='bx9-me'; av.parentNode.insertBefore(box,av.nextSibling); }
  box.innerHTML='<b>'+E(myName()||email)+'</b><small>'+(window.BX_ROLE==='viewer'?'Chỉ xem':'Admin · toàn quyền')+'</small>';
  return true;
}
var n=0;(function tick(){ var ok=me(); if(!ok && n++<300) setTimeout(tick,100); })();
/* tiêu đề Bảng điều khiển: lời chào kiểu mẫu */
function greet(){ if(window.currentTab!=='overview') return; var t=document.getElementById('tb-title'), c=document.getElementById('tb-crumb'); if(!t) return;
  var nm=myName().split(' ')[0]||'bạn', x=String(window.BX_XUNG||'');
  t.innerHTML='Chào '+(x?E(x)+', ':'')+'<span>'+E(nm)+'.</span>';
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
/* ---- màu biểu đồ ECharts (chuyển từ theme-v5.js, 03/12/2026) ----
   Trước đây theme-v5.js đổi màu cả trang lúc chạy. Màu chữ/nền/viền nay đã ghi thẳng trong code các tab;
   riêng option biểu đồ vẫn đổi ở đây (bảng màu sáng), rồi mới chuyển xanh → cam/đen như mẫu. */
var OFF='[style*="-30000px"],[style*="-20000px"]'; // khung dựng PDF/ảnh ngoài màn hình → giữ màu in
function clamp(x){ return x<0?0:x>1?1:x; }
function rgb2hsl(r,g,b){ r/=255; g/=255; b/=255; var mx=Math.max(r,g,b), mn=Math.min(r,g,b), h=0, s=0, l=(mx+mn)/2;
  if(mx!==mn){ var d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn);
    h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; } return [h,s,l]; }
function hsl2rgb(h,s,l){ h=((h%360)+360)%360/360; function f(p,q,t){ if(t<0)t+=1; if(t>1)t-=1; if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q; if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; }
  if(s===0){ var v=Math.round(l*255); return [v,v,v]; } var q=l<.5?l*(1+s):l+s-l*s, p=2*l-q;
  return [Math.round(f(p,q,h+1/3)*255),Math.round(f(p,q,h)*255),Math.round(f(p,q,h-1/3)*255)]; }
function hex(c){ return '#'+c.map(function(v){ return ('0'+Math.max(0,Math.min(255,v)).toString(16)).slice(-2); }).join(''); }
function parse(tok){
  var m; tok=tok.trim();
  if(tok[0]==='#'){ var h=tok.slice(1); if(h.length===3||h.length===4) h=h.split('').map(function(c){return c+c;}).join('');
    if(h.length!==6&&h.length!==8) return null; return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1]; }
  if((m=tok.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i))){
    var a=m[4]==null?1:(/%$/.test(m[4])?parseFloat(m[4])/100:parseFloat(m[4])); return [+m[1],+m[2],+m[3],a]; }
  if(/^white$/i.test(tok)) return [255,255,255,1]; if(/^black$/i.test(tok)) return [0,0,0,1];
  return null;
}
function out(c,a){ return a>=.999?hex(c):'rgba('+c[0]+','+c[1]+','+c[2]+','+(Math.round(a*1000)/1000)+')'; }
/* bảng màu đích */
var THEME='light', P={light:{acc:[141,179,58],accInk:[95,138,14],ok:[46,129,82],okD:[46,129,82],high:[176,120,16],crit:[200,64,47],norm:[42,114,181]}};
/* role: bg | fg | line | shadow */
var CACHE={};
function mapColor(tok,role){
  var k=THEME+'|'+role+'|'+tok; if(CACHE[k]!==undefined) return CACHE[k];
  var c=parse(tok); if(!c){ CACHE[k]=tok; return tok; }
  var a=c[3], hs=rgb2hsl(c[0],c[1],c[2]), h=hs[0], s=hs[1], l=hs[2], T=P[THEME], res;
  var isBW=(c[0]===c[1]&&c[1]===c[2]);
  if(role==='shadow' || (isBW && l<0.02 && a<1)){ res=out([0,0,0],THEME==='light'?a*.35:a); }
  else if(s<0.4 || (l<0.26 && s<0.62)){ // trung tính (nền navy, chữ xám xanh) → xám trung tính
    var L;
    if(THEME==='dark'){ L=l<0.3?l*0.8:l>0.85?l:l*0.86; res=out(hsl2rgb(240,0.03,clamp(L)),a); }
    else{
      if(isBW&&l>0.98&&a<1){ res=out([0,0,0],a); }                       // lớp phủ trắng trong suốt → phủ đen nhạt
      else if(l<=0.10) L=role==='fg'?0.08:0.925;
      else if(l<=0.155) L=role==='fg'?0.10:1;
      else if(l<=0.19) L=role==='fg'?0.12:0.965;
      else if(l<=0.30) L=role==='fg'?0.30:0.875;
      else if(l<=0.45) L=role==='fg'?0.34:0.80;
      else if(l<=0.62) L=0.46;
      else if(l<=0.80) L=0.40;
      else if(l<=0.88) L=0.26;
      else L=role==='bg'&&!(a<1)?0.985:0.09;
      if(res===undefined) res=out(hsl2rgb(240,0.025,L),a);
    }
  }
  else if(h>=236&&h<=295){ res=out(role==='bg'?T.acc:T.accInk,a); }    // tím (màu nhấn cũ) → xanh chanh
  else if(h>=140&&h<200){ res=out(l<0.42&&role==='bg'?T.okD:T.ok,a); } // xanh ngọc → xanh lá
  else if(h>=200&&h<236){ res=out(T.norm,a); }                          // xanh dương
  else if(h>=20&&h<70){ res=out(T.high,a); }                            // vàng / cam
  else if(h<20||h>=330){ res=out(T.crit,a); }                           // đỏ
  else res=tok;
  CACHE[k]=res; return res;
}
var TOK=/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
function mapStr(str,role){ return String(str).replace(TOK,function(t){ return mapColor(t,role); }); }
function roleOf(prop){ prop=String(prop).toLowerCase();
  if(/shadow/.test(prop)) return 'shadow';
  if(/background|^fill$|stop-color|flood-color|accent-color/.test(prop)) return 'bg';
  if(/border|outline|stroke|column-rule/.test(prop)) return 'line';
  return 'fg'; }

var FGK=/label|textStyle|axisLabel|title|legend|nameTextStyle|subtextStyle|axisName|detail/;
function mapOpt(o,path,seen){ // seen = {k:[gốc], v:[đã đổi]}
  if(o==null) return o; var t=typeof o;
  if(t==='string'){ var key=path[path.length-1]||'';
    if(!TOK.test(o)){ TOK.lastIndex=0; return o; } TOK.lastIndex=0;
    if(key==='extraCssText') return o.replace(/([a-z-]+)\s*:\s*([^;]+)/gi,function(m,p,v){ return p+':'+mapStr(v,roleOf(p)); });
    var role=/shadowColor/.test(key)?'shadow':/borderColor/.test(key)?'line':key==='backgroundColor'?'bg':
      (key==='color'||key==='textBorderColor')&&path.some(function(p){return FGK.test(p);})?'fg':
      path.some(function(p){return /lineStyle|splitLine|axisLine|axisTick/.test(p);})?'line':'bg';
    return mapStr(o,role); }
  if(t==='function'){ if(path[path.length-1]==='formatter'){ return function(){ var r=o.apply(this,arguments); return typeof r==='string'?mapHtml(r):r; }; } return o; }
  if(t!=='object') return o;
  var si=seen.k.indexOf(o); if(si>=0) return seen.v[si];
  if(o.image||o.nodeType||o instanceof Date) return o;
  if(o.colorStops){ var g={}; for(var kk in o) g[kk]=o[kk]; g.colorStops=o.colorStops.map(function(cs){ var c2={}; for(var q in cs) c2[q]=cs[q]; c2.color=mapStr(cs.color,'bg'); return c2; }); seen.k.push(o); seen.v.push(g); return g; }
  var r=Array.isArray(o)?[]:{}; seen.k.push(o); seen.v.push(r);
  if(Array.isArray(o)){ for(var i=0;i<o.length;i++) r[i]=mapOpt(o[i],path.concat(path[path.length-1]||''),seen); return r; }
  for(var k in o){ if(Object.prototype.hasOwnProperty.call(o,k)) r[k]=mapOpt(o[k],path.concat(k),seen); } return r;
}
function mapHtml(s){ return String(s).replace(/style\s*=\s*(["'])(.*?)\1/gi,function(m,q,body){ return 'style='+q+body.replace(/([a-z-]+)\s*:\s*([^;]+)/gi,function(mm,p,v){ return p+':'+mapStr(v,roleOf(p)); })+q; }); }
function patchEC(){ var ec=window.echarts; if(!ec||ec.__g9) return !!(ec&&ec.__g9);
  try{ var tmp=document.createElement('div'); tmp.style.cssText='position:absolute;left:-9999px;width:10px;height:10px'; document.body.appendChild(tmp);
    var inst=ec.init(tmp), proto=Object.getPrototypeOf(inst), so=proto.setOption; ec.dispose(inst); tmp.remove();
    if(so && !so.__g9){ var w=function(opt){ var a=[].slice.call(arguments); try{ var dm=this.getDom&&this.getDom(); if(!(dm&&dm.closest&&dm.closest(OFF))) a[0]=mapOpt(a[0],[],{k:[],v:[]}); }catch(e){} try{ a[0]=deep(a[0],0); }catch(e){} return so.apply(this,a); }; w.__g9=1; proto.setOption=w; }
    ec.__g9=true;
    if(window.__bxAppBooted && window.currentTab && typeof window.go==='function') window.go(window.currentTab);
  }catch(e){ console.warn('[g9] echarts',e); }
  return true; }
var ne=0;(function tryEC(){ if(!patchEC() && ne++<100) setTimeout(tryEC,100); })();
setInterval(function(){ try{ card(); greet(); }catch(e){} },3000); setTimeout(function(){ try{ card(); greet(); }catch(e){} },800);
})();
