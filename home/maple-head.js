

(function () {
'use strict';
if (window.MapleHead) return;
var app = document.getElementById('app'),
    topEl = app && app.querySelector(':scope > .top'),
    pchat = document.getElementById('p-chat'),
    logEl = document.getElementById('chatlog'),
    bodyEl = document.getElementById('body'),
    mebtn = document.getElementById('mebtn'),
    cpEl = document.getElementById('composer'),
    taEl = document.getElementById('ta');
if (!app || !topEl || !pchat || !logEl || !bodyEl) return;
var root = document.documentElement;
var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
var SVGNS = 'http://www.w3.org/2000/svg';
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
var buzz = function (ms) { try { if (window.huanTick) { window.huanTick('light'); return; } if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} };

 
var DEF = {on: true, carrier: 'branch', variant: 'line', season: 0, speed: 0.5, wind: false, leaves: true, doze: true, up: false, press: 'kao', paper: true};
function hasPREF() { try { return typeof PREF !== 'undefined' && !!PREF && typeof PREF.get === 'function'; } catch (e) { return false; } }
function loadPrefs() {
  var o = null;
  if (hasPREF()) { try { o = PREF.get('mapleHead', null); } catch (e) {} }
  if (!o) { try { o = JSON.parse(localStorage.getItem('huan.maple.prefs') || 'null'); } catch (e) {} }
  var s = {};
  for (var k in DEF) s[k] = (o && o[k] !== undefined && o[k] !== null) ? o[k] : DEF[k];
  s.on = !!s.on; s.wind = !!s.wind; s.leaves = !!s.leaves; s.doze = !!s.doze; s.up = !!s.up; s.paper = !!s.paper;
  if (s.carrier !== 'rope') s.carrier = 'branch';
  if (s.variant !== 'drop') s.variant = 'line';
  s.season = +s.season === 1 ? 1 : 0;
  if ([0.5, 0.75, 1].indexOf(+s.speed) < 0) s.speed = 0.5; else s.speed = +s.speed;
  if (['kao', 'crab', 'stamp', 'bits'].indexOf(s.press) < 0) s.press = 'kao';
  return s;
}
function savePrefs() {
  var o = {};
  for (var k in DEF) o[k] = S[k];                  
  if (hasPREF()) { try { PREF.set('mapleHead', o); return; } catch (e) {} }
  try { localStorage.setItem('huan.maple.prefs', JSON.stringify(o)); } catch (e) {}
}
var S = loadPrefs();

 
var CSS = `
.mh-fold{position:relative;z-index:13;flex:none;height:0;overflow:hidden;-webkit-user-select:none;user-select:none}
#app.mh-hide>.mh-l{display:none!important}
.mh-row{position:relative;line-height:1.4;--mh-tile:linear-gradient(var(--maple-soft),var(--maple-soft)),linear-gradient(var(--card),var(--card)) var(--bg)}
.mh-in{position:relative;width:100%}
.mh-w{position:relative;cursor:pointer;color:var(--ink);transition:color .3s;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.mh-w.cur{color:var(--maple)}
.mh-n{font-size:10px;color:var(--maple);margin-left:2px;font-weight:700;display:inline-block;vertical-align:4px;line-height:1;transition:transform .3s cubic-bezier(.3,1.6,.5,1),opacity .25s}
.mh-w.zero .mh-n{transform:scale(0);opacity:0}
.mh-row.line .mh-in{display:flex;justify-content:center;gap:28px;padding:5px 18px 9px;font-size:13px;letter-spacing:.5px}
.mh-row.line .mh-w{opacity:0;transform:translateY(-9px);transition:transform .5s cubic-bezier(.3,1.7,.5,1) var(--d),opacity .2s var(--d),color .3s}
.mh-row.line.on .mh-w{opacity:1;transform:none}
.mh-row.line .mh-ul{position:absolute;left:-3px;bottom:-5px;width:calc(100% + 6px);height:6px;overflow:visible;fill:none;stroke:var(--maple);stroke-width:1.4;stroke-linecap:round}
.mh-row.line .mh-ul path{stroke-dasharray:1 1;stroke-dashoffset:0;transition:stroke-dashoffset .45s ease}
.mh-row.line .mh-w.zero .mh-ul path{stroke-dashoffset:-1}
.mh-row.line .mh-w.zero .mh-ul{opacity:0;transition:opacity .1s .42s}
.mh-row.line .mh-w:active{transform:scale(.9)}
.mh-row.drop .mh-in{height:34px}
.mh-row.drop .mh-gl{position:absolute;left:0;right:0;top:-24px;bottom:-8px;filter:url(#mh-goo);pointer-events:none}
.mh-row.drop .mh-gl b{position:absolute;left:0;top:34px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:var(--mh-tile)}
.mh-row.drop .mh-gl s{position:absolute;left:0;top:0;height:0;background:var(--mh-tile);text-decoration:none}
.mh-row.drop .mh-gl i{position:absolute;left:0;top:29px;height:23px;border-radius:12px;background:var(--mh-tile)}
.mh-row.drop .mh-lb{position:relative;height:100%;display:flex;justify-content:center;align-items:center;gap:30px;font-size:12px;padding:0 20px 1px}
.mh-row.drop .mh-lb .mh-w{padding:0 1px;opacity:0;transition:opacity .25s,color .3s;font-weight:600}
.mh-row.drop.on .mh-lb .mh-w{opacity:1;transition-delay:var(--d),0s}
.mh-dd{position:absolute;inset:0;z-index:12;pointer-events:none;--mh-tile:linear-gradient(var(--maple-soft),var(--maple-soft)),linear-gradient(var(--card),var(--card)) var(--bg)}
.mh-dd .mh-gg{position:absolute;inset:0;filter:url(#mh-goo2)}
.mh-dd .mh-gg i{position:absolute;left:0;top:0;width:0;height:0;background:var(--mh-tile)}
.mh-dd .mh-ct{position:absolute;left:0;top:0;padding:6px;font-size:13px;line-height:1.45;color:var(--ink);opacity:0;pointer-events:none;transition:opacity .14s;max-height:calc(100% - 150px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-webkit-user-select:none;user-select:none}
.mh-dd .mh-ct::-webkit-scrollbar{display:none}
.mh-dd.on .mh-ct{opacity:1;pointer-events:auto;transition-delay:.12s}
.mh-dd .mh-lbl{font-size:11px;color:var(--sub);padding:7px 9px 3px}
.mh-dd .mh-it,.mh-dd .mh-rr{opacity:0;transform:translateY(-4px);transition:background .15s,opacity .22s calc(.1s + var(--i)*26ms),transform .35s cubic-bezier(.3,1.6,.5,1) calc(.1s + var(--i)*26ms)}
.mh-dd.on .mh-it,.mh-dd.on .mh-rr{opacity:1;transform:none}
.mh-dd .mh-it{display:flex;align-items:flex-start;gap:8px;width:100%;border:0;background:none;font-family:inherit;font-size:13px;line-height:1.45;color:var(--ink);text-align:left;padding:7px 9px;border-radius:9px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mh-dd .mh-it:active,.mh-dd .mh-ro:active{background:rgba(60,40,20,.07)}
.mh-dd .mh-it.gone{opacity:0;transform:translateX(14px);transition:opacity .2s,transform .2s}
.mh-dd .mh-tx{flex:1;min-width:0;line-height:1.45;word-break:break-word}
.mh-dd .mh-sh{flex:none;font-size:11px;color:var(--sub);line-height:1.9}
.mh-dd .mh-it.mute{color:var(--sub)}.mh-dd .mh-it.warn{color:var(--maple)}
.mh-dd .mh-ck{flex:none;width:14px;color:var(--maple);line-height:1.45}
.mh-dd .mh-prev{flex:none;display:flex;gap:3px;align-items:center}
.mh-dd .mh-prev img{display:block}
.mh-dd .mh-sep{height:1px;background:var(--line);margin:4px 8px}
.mh-dd .mh-empty{padding:10px 9px;color:var(--sub);text-align:center}
.mh-dd .mh-ct.grid{display:grid;grid-template-columns:1fr 1fr 1fr}
.mh-dd .mh-ct.grid .mh-it{justify-content:center}
.mh-dd .mh-rr{display:flex;align-items:center;gap:0;padding:0 0 0 9px}
.mh-dd .mh-rl{flex:none;width:62px;font-size:11.5px;color:var(--sub)}
.mh-dd .mh-ro{display:flex;align-items:center;gap:3px;border:0;background:none;font-family:inherit;font-size:13px;line-height:1.45;color:var(--ink);padding:7px 8px 7px 5px;border-radius:9px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .15s,color .2s}
.mh-dd .mh-ro .mh-ck{width:13px}
.mh-dd .mh-ro.on{color:var(--maple)}
.mh-tree{position:absolute;left:0;top:0;width:100%;height:100%;z-index:7;pointer-events:none;overflow:hidden}
.mh-tree .mh-hit{pointer-events:stroke;cursor:pointer}
.mh-crab,.mh-knob{position:absolute;z-index:11;left:0;top:0;width:0;height:0;touch-action:none;cursor:grab;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.mh-crab{display:none}.mh-crab.here{display:block}
.mh-crab.fly,.mh-crab.held,.mh-knob.held,.mh-knob.swing,.mh-knob.gone{pointer-events:none}
.mh-crab svg{position:absolute;left:-35.25px;top:-12.9px;width:40px;height:40px;overflow:visible;transform-origin:35.25px 12.9px}
.mh-crab.tick svg,.mh-knob.tick svg{animation:mh-tick .26s cubic-bezier(.3,1.5,.5,1)}
@keyframes mh-tick{35%{transform:scale(1.14,.86)}}
.mh-l .mh-lg{transform-box:fill-box;transform-origin:top center}
.mh-l.fly .mh-lg.a,.mh-l.held .mh-lg.a{animation:mh-dangle1 .5s infinite linear}
.mh-l.fly .mh-lg.b,.mh-l.held .mh-lg.b{animation:mh-dangle2 .5s infinite linear}
@keyframes mh-dangle1{0%,100%{transform:rotate(0) scaleY(1)}50%{transform:rotate(-25deg) scaleY(.7)}}
@keyframes mh-dangle2{0%,100%{transform:rotate(-25deg) scaleY(.7)}50%{transform:rotate(0) scaleY(1)}}
.mh-crab .mh-wave{transform-box:fill-box;transform-origin:100% 50%;animation:mh-wave 2.6s infinite ease-in-out}
@keyframes mh-wave{0%,55%,100%{transform:rotate(0)}62%,76%{transform:rotate(70deg)}69%,83%{transform:rotate(40deg)}}
.mh-l .mh-eye.s,.mh-l .mh-eye.q{display:none}
.mh-l.fly .mh-eye.o,.mh-l.held .mh-eye.o{display:none}.mh-l.fly .mh-eye.q,.mh-l.held .mh-eye.q{display:inline}
.mh-l .mh-eye.o{transform-box:fill-box;transform-origin:center;animation:mh-blink 5s infinite}
@keyframes mh-blink{0%,95%,100%{transform:none}97%{transform:scaleY(.1)}}
.mh-l.sleep:not(.fly):not(.held) .mh-eye.o{display:none}.mh-l.sleep:not(.fly):not(.held) .mh-eye.s{display:inline}
.mh-l .mh-zz{position:absolute;font:700 11px/1 -apple-system,sans-serif;color:var(--sub);pointer-events:none;opacity:0}
.mh-crab .mh-zz{left:-36px;top:-24px}.mh-knob .mh-zz{left:12px;top:2px}
.mh-l.sleep:not(.fly):not(.held) .mh-zz{animation:mh-zz 2.6s infinite ease-out}
.mh-l.sleep:not(.fly):not(.held) .mh-zz.b{animation-delay:1.3s;font-size:8px}
@keyframes mh-zz{0%{opacity:0;transform:translate(0,0)}25%{opacity:.9}100%{opacity:0;transform:translate(-9px,-18px)}}
.mh-crab.sleep:not(.fly):not(.held) .mh-wave{animation:none}
.mh-crab .mh-bd{transform-box:view-box;transform-origin:14px 5.5px}
.mh-knob .mh-bd{transform-box:view-box;transform-origin:7.5px -3px}
.mh-l.poked .mh-bd{animation:mh-poked .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes mh-poked{20%{transform:translateX(-1.4px) rotate(-9deg)}45%{transform:translateX(1.2px) rotate(8deg)}70%{transform:translateX(-.6px) rotate(-3deg)}}
.mh-knob{transform-origin:0 0}
.mh-knob.gone{visibility:hidden}
.mh-knob svg{position:absolute;left:-20px;top:-2.35px;width:40px;height:49.4px;overflow:visible;transform-origin:20px 2.35px}
.mh-cord{position:absolute;left:0;top:0;width:100%;height:100%;z-index:11;pointer-events:none;overflow:visible}
.mh-bang{position:absolute;z-index:11;font:800 17px/1 -apple-system,sans-serif;color:var(--maple);pointer-events:none;animation:mh-bang 1s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes mh-bang{0%{transform:translate(-50%,6px) scale(.3);opacity:0}30%{transform:translate(-50%,-4px) scale(1.2);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-12px) scale(1);opacity:0}}
.mh-fall{position:absolute;inset:0;z-index:9;pointer-events:none;overflow:hidden}
.mh-fleaf{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.mh-pill{position:absolute;z-index:12;display:flex;gap:2px;padding:5px;border-radius:24px;background:var(--card);box-shadow:0 8px 22px rgba(60,40,20,.16),0 0 0 1px var(--line);
  transform-origin:var(--tx) 0;transform:scale(.6) translateY(-8px);opacity:0;pointer-events:none;transition:transform .34s cubic-bezier(.3,1.5,.5,1),opacity .18s;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
.mh-pill.on{transform:none;opacity:1;pointer-events:auto}
.mh-pill::before,.mh-pill::after{content:"";position:absolute;left:var(--tx);border-radius:50%;background:var(--card);box-shadow:0 0 0 1px var(--line)}
.mh-pill::before{top:-7px;width:10px;height:10px;margin-left:-5px}.mh-pill::after{top:-17px;width:5px;height:5px;margin-left:1px}
.mh-pk{width:40px;height:40px;border:0;background:none;border-radius:50%;display:grid;place-items:center;padding:0;cursor:pointer;color:var(--ink);transform:scale(.4);opacity:0;transition:transform .3s cubic-bezier(.3,1.7,.5,1),opacity .2s;-webkit-tap-highlight-color:transparent}
.mh-pk img{display:block;pointer-events:none;-webkit-user-drag:none}
.mh-pill.on .mh-pk{transform:none;opacity:1;transition-delay:calc(40ms + var(--i) * 35ms)}
.mh-pill.on .mh-pk.hot{transform:scale(1.28) translateY(-4px);transition-delay:0s}
.mh-pk.wide{width:auto;padding:0 5px;border-radius:20px}
.mh-pill.big{flex-wrap:wrap;width:var(--bw);border-radius:18px;justify-content:center;max-height:calc(100% - 140px);overflow-y:auto}
.mh-pk.more{color:var(--sub)}
.mh-kao{white-space:nowrap;font-weight:600;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:1px 4px;line-height:1.3}
.mh-rain{position:absolute;inset:0;z-index:13;pointer-events:none;overflow:hidden}
.mh-rain .mh-p{position:absolute;left:0;top:0;display:grid;place-items:center;will-change:transform}
.mh-rain .mh-p img{display:block}
#chatlog.mh-shatter .msg,#chatlog.mh-shatter .msg *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}
#chatlog.mh-fx .msg,#chatlog.mh-fx .msg *{transition:color .5s,-webkit-text-fill-color .5s}
.mh-game{position:absolute;inset:0;z-index:14;display:none;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none}
.mh-game.on{display:block}
.mh-game canvas{display:block;width:100%;height:100%}
.mh-ghud{position:absolute;left:0;right:0;top:calc(12px + env(safe-area-inset-top,0px));display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:13px;color:var(--ink);pointer-events:none}
.mh-ghud b{font-size:22px;font-weight:700;margin-right:2px}
.mh-ch{pointer-events:auto;position:relative;font-family:inherit;font-size:15px;line-height:1.3;background:none;border:0;padding:4px 2px;color:var(--sub);cursor:pointer;transition:transform .25s cubic-bezier(.3,1.7,.5,1);-webkit-tap-highlight-color:transparent}
.mh-ch:active{transform:scale(.9)}
.mh-ch.main{color:var(--maple);font-weight:600}
.mh-ch .mh-ul{position:absolute;left:-3px;bottom:-3px;width:calc(100% + 6px);height:6px;overflow:visible;fill:none;stroke:var(--maple);stroke-width:1.4;stroke-linecap:round}
.mh-ch .mh-ul path{stroke-dasharray:1 1;stroke-dashoffset:1}
.mh-gover.on .mh-ch .mh-ul path{transition:stroke-dashoffset .5s ease .45s;stroke-dashoffset:0}
.mh-ghud .mh-ch{font-size:13px}
.mh-gover{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%) scale(.8);opacity:0;pointer-events:none;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 24px;text-align:center;
  box-shadow:0 10px 30px rgba(60,40,20,.18);transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .2s;white-space:nowrap;color:var(--ink)}
.mh-gover.on{transform:translate(-50%,-50%);opacity:1;pointer-events:auto}
.mh-gover b{display:block;font-size:19px;color:var(--maple);margin-bottom:6px}
.mh-gover span{color:var(--sub);font-size:13px}
.mh-gover .mh-bt{display:flex;gap:14px;justify-content:center;align-items:center;margin-top:12px}
.mh-gover .mh-bt i{font-style:normal;color:var(--line)}
#chatlog>.mh-old{display:none!important}
#chatlog>.mh-was{opacity:.55}
:root[data-nativebed][data-skin="liquid"] #chatlog>.mh-was{opacity:1}
#chatlog>.mh-prevhint{display:block;text-align:center;color:var(--sub);font-size:13px;line-height:1.5;padding:14px;margin:6px auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
#chatlog>.mh-prevhint.pending{display:none}
.top .me .mh-leafbtn{flex:none;margin-left:auto;margin-right:-8px;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;color:var(--hint);cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent}
.top .me .mh-leafbtn.on{color:var(--maple)}
.top .me .mh-leafbtn svg{width:17px;height:17px;fill:currentColor;stroke:none;pointer-events:none}   /* 家里那片实心枫叶：开着枫红，收着浅灰 */
.top .me .mh-leafbtn .mh-dot{position:absolute;top:4px;right:4px;width:6px;height:6px;border-radius:50%;background:var(--maple);display:none;pointer-events:none}
.top .me .mh-leafbtn.dot .mh-dot{display:block}
#plusgrid .pit.mh-on .ic{color:var(--maple)}
:root[data-skin="liquid"] .mh-row,:root[data-skin="liquid"] .mh-dd{--mh-tile:#fff}
:root[data-skin="liquid"]:not([data-glasstone="light"]) .mh-row,:root[data-skin="liquid"]:not([data-glasstone="light"]) .mh-dd{--mh-tile:rgb(14,19,26)}
:root[data-skin="liquid"] .mh-row.drop .mh-gl{opacity:.42}
:root[data-skin="liquid"] .mh-dd .mh-gg{opacity:.38}
:root[data-skin="liquid"] .mh-dd .mh-ct{border-radius:14px;-webkit-backdrop-filter:blur(16px) saturate(1.6);backdrop-filter:blur(16px) saturate(1.6)}
:root[data-skin="liquid"] .mh-pill,:root[data-skin="liquid"] .mh-gover{-webkit-backdrop-filter:blur(16px) saturate(1.6);backdrop-filter:blur(16px) saturate(1.6);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.28),0 10px 26px rgba(0,0,0,.16);border-color:transparent}
:root[data-skin="liquid"] .mh-pill::before,:root[data-skin="liquid"] .mh-pill::after{-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.28)}
:root[data-skin="liquid"] .mh-dd .mh-it:active,:root[data-skin="liquid"] .mh-dd .mh-ro:active{background:rgba(255,255,255,.14)}
@media (prefers-reduced-motion:reduce){.mh-l .mh-eye.o,.mh-crab .mh-wave,.mh-l.fly .mh-lg,.mh-l.held .mh-lg{animation:none}}
`;
var st = document.createElement('style');
st.id = 'maple-head-css';
st.textContent = CSS;
document.head.appendChild(st);

 
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
var fold = el('div', 'mh-fold mh-l'), row = el('div', 'mh-row');
fold.appendChild(row);
topEl.after(fold);
var goo = document.createElementNS(SVGNS, 'svg');
goo.setAttribute('width', '0'); goo.setAttribute('height', '0'); goo.setAttribute('aria-hidden', 'true');
goo.setAttribute('class', 'mh-l'); goo.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
goo.innerHTML = '<filter id="mh-goo2"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>'
  + '<filter id="mh-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>';
app.appendChild(goo);
var treeSvg = document.createElementNS(SVGNS, 'svg');
treeSvg.setAttribute('class', 'mh-tree mh-l'); treeSvg.setAttribute('aria-hidden', 'true');
treeSvg.innerHTML = '<path class="stemsB" fill="none" stroke="#6E4535" stroke-width=".9" stroke-linecap="round"/><g class="leavesB"></g><g class="barkG"></g>'
  + '<path class="barklo" fill="none" stroke="#3E2C22" stroke-width="1.6" stroke-linecap="round" opacity=".28"/>'
  + '<path class="barkhi" fill="none" stroke="#B39883" stroke-width="1" stroke-linecap="round" opacity=".55"/>'
  + '<path class="stems" fill="none" stroke="#8E5240" stroke-width="1" stroke-linecap="round"/><g class="leavesF"></g>'
  + '<path class="mh-hit" fill="none" stroke="transparent" stroke-width="26"/>';
app.appendChild(treeSvg);
var tq = function (c) { return treeSvg.querySelector('.' + c); };
var fallL = el('div', 'mh-fall mh-l');
app.appendChild(fallL);
var cordSvg = document.createElementNS(SVGNS, 'svg');
cordSvg.setAttribute('class', 'mh-cord mh-l'); cordSvg.setAttribute('aria-hidden', 'true');
cordSvg.innerHTML = '<path fill="none" stroke="#B9AE9F" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
var ropePath = cordSvg.firstChild;
app.appendChild(cordSvg);
 
var EYES3 = '<g class="mh-eye o" fill="#000"><rect x="4" y="8" width="1" height="2"/><rect x="10" y="8" width="1" height="2"/></g>'
  + '<g class="mh-eye s" fill="#000"><rect x="3.5" y="9" width="2" height=".4"/><rect x="9.5" y="9" width="2" height=".4"/></g>'
  + '<g class="mh-eye q" fill="none" stroke="#000" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" shape-rendering="auto"><polyline points="4,8 5.5,9 4,10"/><polyline points="11,8 9.5,9 11,10"/></g>';
var LEGS = '<rect class="mh-lg a" x="3" y="13" width="1" height="2"/><rect class="mh-lg b" x="5" y="13" width="1" height="2"/><rect class="mh-lg a" x="9" y="13" width="1" height="2"/><rect class="mh-lg b" x="11" y="13" width="1" height="2"/>';
var crab = el('div', 'mh-crab mh-l', '<svg viewBox="-1 0 17 17" shape-rendering="crispEdges"><g class="mh-bd"><g fill="#DE886D">' + LEGS
  + '<rect x="2" y="6" width="11" height="7"/><rect x="13" y="7" width="2" height="2"/><rect x="13" y="5" width="2" height="2"/><rect class="mh-wave" x="0" y="9" width="2" height="2"/></g>'
  + EYES3 + '</g></svg><span class="mh-zz a">z</span><span class="mh-zz b">z</span>');
crab.setAttribute('aria-label', '小枫');
app.appendChild(crab);
var crabSvg = crab.querySelector('svg');
 
var knob = el('div', 'mh-knob mh-l gone', '<svg viewBox="-1 -4 17 21" shape-rendering="crispEdges"><g class="mh-bd">'
  + '<path d="M7.5 -3 L1 7.2 M7.5 -3 L14 7.2" stroke="#B9AE9F" stroke-width=".7" stroke-linecap="round" fill="none" shape-rendering="auto"/>'
  + '<g fill="#DE886D">' + LEGS + '<rect x="2" y="6" width="11" height="7"/><rect x="0" y="7" width="2" height="2"/><rect x="13" y="7" width="2" height="2"/></g>'
  + EYES3 + '</g></svg><span class="mh-zz a">z</span><span class="mh-zz b">z</span>');
knob.setAttribute('aria-label', '小枫');
app.appendChild(knob);
var dd = el('div', 'mh-dd mh-l', '<div class="mh-gg"><i class="tb"></i><i class="pb"></i></div><div class="mh-ct"></div>');
app.appendChild(dd);
var ddc = dd.querySelector('.mh-ct');
var pill = el('div', 'mh-pill mh-l');
app.appendChild(pill);
var rain = el('div', 'mh-rain mh-l');
app.appendChild(rain);
var ULP = '<svg class="mh-ul" viewBox="0 0 40 6" preserveAspectRatio="none"><path pathLength="1" d="M0 3.6 Q5 1.4 10 3 T20 3.1 T30 2.5 T40 3.3"/></svg>';
var game = el('div', 'mh-game mh-l', '<canvas></canvas><div class="mh-ghud"><span><b class="gsc">0</b>分</span><button type="button" class="mh-ch gx">不玩了</button></div>'
  + '<div class="mh-gover"><b class="gtitle">小枫痛痛T^T</b><span class="gres"></span><div class="mh-bt"><button type="button" class="mh-ch main gre">再来' + ULP + '</button><i>·</i><button type="button" class="mh-ch gquit">不玩了</button></div></div>');
app.appendChild(game);
var gq = function (c) { return game.querySelector('.' + c); };

 
var Wd = 390, Hd = 800, barB = 60;
function measure() {
  var ar = app.getBoundingClientRect(), tr = topEl.getBoundingClientRect();
  Wd = app.clientWidth || ar.width || 390; Hd = app.clientHeight || ar.height || 800;
  var b = Math.round(tr.bottom - ar.top);
  if (tr.height && b > 0) barB = b;
  var c = 'inset(' + barB + 'px 0px 0px 0px)';      
  if (treeSvg.style.clipPath !== c) treeSvg.style.clipPath = c;
}
var appXY = function (e) { var r = app.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
measure();

 
var UNREAD = [], uTotal = 0, uKeys = {}, uKnown = false, uBusy = false, uAt = 0;
var ukey = function (m) { return String(m.src || '') + ':' + String(m.id == null ? '' : m.id); };
var unreadTotal = function () { return Math.max(UNREAD.length, uTotal); };    
function fetchUnread(force) {
  if (uBusy) return;
  if (!force && Date.now() - uAt < 8000) return;
  uBusy = true; uAt = Date.now();
  fetch('/api/unread', {credentials: 'same-origin', cache: 'no-store'})
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (d) { setUnread((d && Array.isArray(d.items)) ? d.items : [], d && +d.total); }, function () { setUnread([], 0); })
    .then(function () { uBusy = false; });
}
function inRoom() { try { return typeof CHAT !== 'undefined' && CHAT.who === 'private'; } catch (e) { return false; } }
function setUnread(items, total) {
  items = items.filter(function (m) { return m && typeof m === 'object'; });
  if (shown && inRoom() && items.some(function (m) { return m.src === 'room'; })) {    
    var nr = items.filter(function (m) { return m.src === 'room'; }).length; items = items.filter(function (m) { return m.src !== 'room'; });
    if (isFinite(total)) total = Math.max(0, total - nr); postSeen({src: 'room'});
  }
  uTotal = isFinite(total) && total > 0 ? total : items.length;
  var fresh = false, keys = {};
  items.forEach(function (m) { var k = ukey(m); keys[k] = 1; if (uKnown && !uKeys[k]) fresh = true; });
  uKeys = keys; uKnown = true; UNREAD = items;
  refreshCount();
  if (menu === 'unread') rebuildMenu();
  if (fresh) newArrived();
}
function postSeen(body) {
  try { fetch('/api/unread/seen', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(function () {}); } catch (e) {}
}
var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
function fmtAt(v) {
  if (v == null || v === '') return '';
  var t = typeof v === 'number' ? v : (/^\d+(\.\d+)?$/.test(String(v)) ? +v : Date.parse(v));
  if (!isFinite(t)) return String(v).slice(0, 12);
  if (t < 1e12) t *= 1000;
  var d = new Date(t), now = new Date(), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  var day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (t >= day0) return hm;
  if (t >= day0 - 864e5) return '昨天 ' + hm;
  return (d.getMonth() + 1) + '-' + d.getDate() + ' ' + hm;
}
 
var DEST = [{t: '空间', d: 'space'}, {t: '电话', d: 'call'}, {t: '本子', d: 'journal'}, {t: '共读', d: 'read'},
            {t: '信', d: 'letter'}, {t: '钓鱼', d: 'pond'}, {t: '廊下', d: 'porch'}, {t: '日历', d: 'cal'}];
var ALIAS = {room: ['chat', 'room:private'], private: ['chat', 'room:private'], fish: ['pond'], book: ['journal'], benzi: ['journal'], coread: ['read'], calendar: ['cal']};
var DOORS = {letter: '信', porch: '今天外面', engawa: '今天外面'};
function goDest(dest, id) {
  dest = String(dest || '').trim().toLowerCase(); id = id == null ? '' : String(id);
  if (ALIAS[dest]) { var a = ALIAS[dest]; dest = a[0]; if (a[1]) id = a[1]; }
  if (DOORS[dest]) { if (window.openEntry && window.openEntry(DOORS[dest])) return; dest = 'chat'; }
  if (typeof window.huanGo === 'function') { try { window.huanGo(dest, id); } catch (e) {} }
}
function goItem(m) {
  if (m.entry && window.openEntry) { try { if (window.openEntry(m.entry)) return; } catch (e) {} }    
  if (m.go && typeof m.go === 'string' && m.go.indexOf(':') < 0) { goDest(m.go, m.gid || ''); return; }
  var g = m.go, dest = '', id = '';
  if (Array.isArray(g)) { dest = g[0]; id = g[1]; }
  else if (g && typeof g === 'object') { dest = g.dest || g.to || ''; id = g.id || ''; }
  else if (typeof g === 'string' && g) { var i = g.indexOf(':'); if (i < 0) dest = g; else { dest = g.slice(0, i); id = g.slice(i + 1); } }
  if (!dest) dest = m.src || '';
  goDest(dest, id);
}

 
var TRIG = [{k: 'unread', t: '未读'}, {k: 'go', t: '去哪儿'}, {k: 'press', t: '长按'}, {k: 'tree', t: '设置'}, {k: 'play', t: '玩一下'}];
var menu = null, open = false;
var wob = function (i) { var r = function (n) { return (Math.sin(i * 12.9 + n * 78.2) * 43758.5 % 1 + 1) % 1; }; var d = 'M0 ' + (3 + r(0) * 1.5); for (var s = 1; s <= 4; s++) d += ' Q' + (s * 10 - 5) + ' ' + (1 + r(s) * 4) + ' ' + (s * 10) + ' ' + (2.5 + r(s + 9) * 1.5); return d; };
var blobs = [], graf = 0, glast = 0;
function render() {
  var v = S.variant;
  row.className = 'mh-row ' + v + (open ? ' on' : ''); row._U = TRIG.map(function (t) { return t.k; });
  var n = unreadTotal();
  var ul = function (i) { return v === 'line' ? '<svg class="mh-ul" viewBox="0 0 40 6" preserveAspectRatio="none"><path pathLength="1" d="' + wob(i) + '"/></svg>' : ''; };
  var lab = function (t, i, dl) { return '<span class="mh-w' + (t.k === 'unread' && !n ? ' zero' : '') + (menu === t.k ? ' cur' : '') + '" data-k="' + t.k + '" style="--d:' + dl + 'ms">' + t.t
    + (t.k === 'unread' ? '<sup class="mh-n">' + (n || '') + '</sup>' + ul(i) : '') + '</span>'; };
  if (v === 'line') row.innerHTML = '<div class="mh-in">' + TRIG.map(function (t, i) { return lab(t, i, i * 55); }).join('') + '</div>';
  else {
    blobs = [];
    row.innerHTML = '<div class="mh-in"><div class="mh-gl">' + TRIG.map(function () { return '<s></s><b></b>'; }).join('') + TRIG.map(function () { return '<i></i>'; }).join('')
      + '</div><div class="mh-lb">' + TRIG.map(function (t, i) { return lab(t, i, 380 + i * 110 + 420); }).join('') + '</div></div>';
    requestAnimationFrame(function () { drip(open); });
  }
}
 
function SRC() { var x = S.carrier === 'rope' ? AX() - 14 : (mode === 'hang' ? cx - 8 : Wd * 0.62); return {x: Math.max(24, Math.min(Wd - 44, x)) - 14, w: 28}; }
function drip(o) {
  var inn = row.querySelector('.mh-in'), lb = row.querySelector('.mh-lb'); if (!lb || !inn) return;
  var rr = inn.getBoundingClientRect(), r0 = row.getBoundingClientRect(), now = performance.now();
  var keys = row._U || [], n = keys.length, step = Math.min(110, 600 / Math.max(1, n)), sr = SRC(), src = {x: sr.x - (rr.left - r0.left), w: sr.w};
  var bs = row.querySelectorAll('.mh-gl b'), ns = row.querySelectorAll('.mh-gl s');
  [].forEach.call(row.querySelectorAll('.mh-gl i'), function (e, i) {
    var k = keys[i], lab = lb.querySelector('[data-k="' + k + '"]'); if (!lab) return;
    var s = lab.getBoundingClientRect();
    var b = blobs[i] || (blobs[i] = {k: k, x: src.x + 7, y: -30, w: 14, vx: 0, vy: 0, vw: 0, tr: [{f: 0.4, x: src.x + 14, y: -30, vx: 0, vy: 0}]});
    b.el = e; b.k = k; b.tr[0].el = bs[i]; b.neck = ns[i];
    var home = {tx: s.left - rr.left - 11, ty: 0, tw: s.width + 22}, drop = {tx: src.x, ty: 0, tw: src.w}, up = {tx: src.x + 7, ty: -30, tw: 14}, back = Math.min(70, 300 / Math.max(1, n));
    b.plan = o ? [Object.assign({at: now, k: 70}, drop), Object.assign({at: now + 380 + i * step, k: 55}, home)]
               : [Object.assign({at: now + (n - 1 - i) * back, k: 90}, drop), Object.assign({at: now + (n - 1) * back + 260, k: 80}, up)];
  });
  if (!graf) { glast = now; graf = requestAnimationFrame(gstep); }
}
function gstep(now) {
  var dt = Math.min(0.033, (now - glast) / 1000); glast = now; var busy = false;
  blobs.forEach(function (b) {
    if (!b || !b.plan || !b.el) return;
    var p = b.plan[0]; b.plan.forEach(function (s) { if (s.at <= now) p = s; }); if (p !== b.plan[b.plan.length - 1]) busy = true;
    var k = p.k, c = 2 * Math.sqrt(k) * 0.62;
    ['x', 'y', 'w'].forEach(function (q) { var t = p['t' + q]; b['v' + q] += (-k * (b[q] - t) - c * b['v' + q]) * dt; b[q] += b['v' + q] * dt; if (Math.abs(b[q] - t) > 0.3 || Math.abs(b['v' + q]) > 0.3) busy = true; });
    b.el.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)'; b.el.style.width = Math.max(4, b.w) + 'px';
    var cxx = b.x + b.w / 2;
    b.tr.forEach(function (t) {
      var tk = k * t.f, tc = 2 * Math.sqrt(tk) * 0.7;
      t.vx += (-tk * (t.x - cxx) - tc * t.vx) * dt; t.x += t.vx * dt; t.vy += (-tk * (t.y - b.y) - tc * t.vy) * dt; t.y += t.vy * dt;
      if (Math.abs(t.x - cxx) > 0.3 || Math.abs(t.vx) > 0.3) busy = true; if (t.el) t.el.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px)';
    });
    var t = b.tr[0], x0 = Math.min(cxx, t.x), nw = Math.abs(cxx - t.x), nh = Math.max(0, 12 - nw / 14);
    if (b.neck) { b.neck.style.width = nw + 'px'; b.neck.style.height = nh + 'px'; b.neck.style.transform = 'translate(' + x0 + 'px,' + (40.5 + (b.y + t.y) / 2 - nh / 2) + 'px)'; }
  });
  graf = busy ? requestAnimationFrame(gstep) : 0;
}
render();
 
var fh = 0, fv = 0, fraf = 0, flast = 0, hold = 0;
function setOpen(o) {
  if (!o) closeMenu();
  if (o && !open) { render(); void row.offsetWidth; fetchUnread(); }
  open = o; row.classList.toggle('on', o);
  if (S.variant === 'drop') { drip(o); var n = (row._U || []).length; hold = o ? 0 : performance.now() + Math.min(70 * Math.max(0, n - 1), 300) + 300; }
  if (!fraf) { flast = performance.now(); fraf = requestAnimationFrame(fstep); }
  wake();
}
function fstep(now) {
  var dt = Math.min(0.033, (now - flast) / 1000); flast = now;
  var keep = open || now < hold, t = keep ? row.offsetHeight : 0, k = 300, c = 2 * Math.sqrt(k) * 0.6;
  fv += (-k * (fh - t) - c * fv) * dt; fh += fv * dt; fold.style.height = Math.max(0, fh) + 'px'; wake();
  if (now < hold || Math.abs(fh - t) > 0.4 || Math.abs(fv) > 0.4) fraf = requestAnimationFrame(fstep);
  else { fh = t; fv = 0; fold.style.height = t + 'px'; fraf = 0; }
}
row.addEventListener('click', function (e) { var w = e.target.closest('.mh-w'); if (!w) return; touch(); openMenu(w.dataset.k); });

 
var BLOB = {tb: dd.querySelector('.tb'), pb: dd.querySelector('.pb')};
var ggEl = dd.querySelector('.mh-gg');    
var B = {tb: {x: 0, y: 0, w: 0, h: 0, v: {}, t: {x: 0, y: 0, w: 0, h: 0}}, pb: {x: 0, y: 0, w: 0, h: 0, v: {}, t: {x: 0, y: 0, w: 0, h: 0}}};
var ddraf = 0, ddlast = 0;
var CHECK = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
 
var RADIOS = [
  {k: 'carrier', t: '挂着', o: [['branch', '枫枝'], ['rope', '秋千']]},
  {k: 'variant', t: '那行小字', o: [['line', '一行字'], ['drop', '水滴']]},
  {k: 'season', t: '季节', o: [[0, '青枫'], [1, '红枫']], branch: 1},
  {k: 'speed', t: '切字速度', o: [[0.5, '慢'], [0.75, '中'], [1, '快']]}
];
var OPTS = [
  {k: 'doze', t: '没人理就打瞌睡'}, {k: 'wind', t: '有风', branch: 1}, {k: 'leaves', t: '飘叶子', branch: 1},
  {k: 'up', t: '长按的东西往上冒'}, {k: 'paper', t: '新开一段揉成纸团'}
];
function menuHTML(k) {
  var i = 0;
  var it = function (a, inner, cls) { return '<button type="button" class="mh-it ' + (cls || '') + '" ' + a + ' style="--i:' + (i++) + '">' + inner + '</button>'; };
  if (k === 'unread') {
    if (!UNREAD.length) return '<div class="mh-empty">都看过了</div>';
    var h = '', groups = [], by = {};
    UNREAD.forEach(function (m, idx) { var g = String(m.place || m.src || '别处'); if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(idx); });
    groups.forEach(function (g) {
      h += '<div class="mh-lbl">' + esc(g) + '</div>';
      by[g].forEach(function (idx) { var m = UNREAD[idx]; h += it('data-mhu="' + idx + '"', '<span class="mh-tx">' + esc(m.text || '') + '</span><span class="mh-sh">' + esc(fmtAt(m.at)) + '</span>'); });
    });
    return h + '<div class="mh-sep"></div>' + it('data-mh="allread"', '<span class="mh-tx">都标成看过了</span>', 'mute');
  }
  if (k === 'go') return DEST.map(function (d) { return it('data-mhgo="' + d.d + '"', '<span>' + d.t + '</span>'); }).join('');
  if (k === 'press') return '<div class="mh-lbl">长按螃蟹出来哪一种</div>' + Object.keys(SETS).map(function (sk) { var SS = SETS[sk], L = SS.items();
    return it('data-mhset="' + sk + '"', '<span class="mh-ck">' + (S.press === sk ? CHECK : '') + '</span><span class="mh-tx">' + SS.t + '</span><span class="mh-prev">' + L.slice(0, 3).map(function (x) { return SS.icon(x, 18); }).join('') + '</span>'); }).join('');
  if (k === 'tree') {
    var br = S.carrier === 'branch', out = '';
    RADIOS.forEach(function (R) {
      if (R.branch && !br) return;
      out += '<div class="mh-rr" style="--i:' + (i++) + '"><span class="mh-rl">' + R.t + '</span>' + R.o.map(function (o) {
        var on = String(S[R.k]) === String(o[0]);
        return '<button type="button" class="mh-ro' + (on ? ' on' : '') + '" data-mhr="' + R.k + '" data-v="' + o[0] + '"><span class="mh-ck">' + (on ? CHECK : '') + '</span>' + o[1] + '</button>';
      }).join('') + '</div>';
    });
    out += '<div class="mh-sep"></div>';
    OPTS.forEach(function (o) { if (o.branch && !br) return; out += it('data-mhopt="' + o.k + '"', '<span class="mh-ck">' + (S[o.k] ? CHECK : '') + '</span><span class="mh-tx">' + o.t + '</span>'); });
    return out + '<div class="mh-sep"></div>' + it('data-mh="hide"', '<span class="mh-tx">收起</span>', 'warn');
  }
  if (k === 'play') return it('data-mhplay="slice"', '<span class="mh-tx">切字</span>') + it('data-mhplay="pelt"', '<span class="mh-tx">砸小枫</span>');
  return '';
}
 
function settled(e) {
  var r = e.getBoundingClientRect(), m = getComputedStyle(e).transform, tx = 0, ty = 0;
  if (m && m !== 'none') { var v = m.slice(m.indexOf('(') + 1, -1).split(',').map(parseFloat); if (v.length === 6) { tx = v[4]; ty = v[5]; } else if (v.length === 16) { tx = v[12]; ty = v[13]; } }
  var w = e.offsetWidth, h = e.offsetHeight; return {l: (r.left + r.right) / 2 - tx - w / 2, t: (r.top + r.bottom) / 2 - ty - h / 2, w: w, h: h};
}
function trigRect(k) { var e = row.querySelector('.mh-w[data-k="' + k + '"]'); if (!e) return null; var ar = app.getBoundingClientRect(), r = settled(e); return {x: r.l - ar.left, y: r.t - ar.top, w: r.w, h: r.h}; }
function openMenu(k) {
  if (menu === k) { closeMenu(); return; }
  var r = trigRect(k); if (!r) return; var was = !!menu; menu = k;
  row.querySelectorAll('.mh-w').forEach(function (w) { w.classList.toggle('cur', w.dataset.k === k); });
  if (k === 'unread') fetchUnread();
  ddc.className = 'mh-ct' + (k === 'go' ? ' grid' : ''); ddc.innerHTML = menuHTML(k);
  var PW = Math.min(k === 'go' ? 240 : k === 'unread' ? 290 : k === 'play' ? 170 : k === 'tree' ? 262 : 250, Wd - 16); ddc.style.width = PW + 'px';
  var PH = ddc.offsetHeight, left = Math.max(8, Math.min(Wd - 8 - PW, r.x + r.w / 2 - PW / 2)), top = r.y + r.h + 9;
  ddc.style.left = left + 'px'; ddc.style.top = top + 'px';
  B.tb.t = {x: r.x - 7, y: r.y - 3, w: r.w + 14, h: r.h + 6}; if (!was) Object.assign(B.tb, {x: r.x + r.w / 2, y: r.y + r.h / 2, w: 0, h: 0});
  if (!was) Object.assign(B.pb, {x: r.x + r.w / 2 - 11, y: r.y + r.h - 5, w: 22, h: 16});
  B.pb.t = {x: left, y: top, w: PW, h: PH}; dd.classList.remove('on'); void dd.offsetWidth; dd.classList.add('on'); kick();
}
function closeMenu() {
  if (!menu) return; menu = null;
  row.querySelectorAll('.mh-w.cur').forEach(function (w) { w.classList.remove('cur'); }); dd.classList.remove('on');
  var t = B.tb.t; B.pb.t = {x: t.x + t.w / 2 - 10, y: t.y + t.h - 8, w: 20, h: 12}; B.tb.t = {x: t.x + t.w / 2, y: t.y + t.h / 2, w: 0, h: 0}; kick();
  setTimeout(function () { if (!menu) { Object.assign(B.pb.t, {x: t.x + t.w / 2, y: t.y + t.h - 4, w: 0, h: 0}); kick(); } }, 260);    
}
function rebuildMenu() { if (!menu) return; ddc.innerHTML = menuHTML(menu); B.pb.t.h = ddc.offsetHeight; kick(); }
function kick() { if (menu) dd.style.visibility = ''; if (!ddraf) { ddlast = performance.now(); ddraf = requestAnimationFrame(ddStep); } }    
function ddStep(now) {
  var dt = Math.max(0, Math.min(0.033, (now - ddlast) / 1000)); ddlast = now; var busy = false;
  ['tb', 'pb'].forEach(function (n) {
    var b = B[n];
    ['x', 'y', 'w', 'h'].forEach(function (q) { var k = n === 'pb' ? (q === 'h' ? 170 : 230) : 320, c = 2 * Math.sqrt(k) * (n === 'pb' ? 0.6 : 0.75);
      b.v[q] = (b.v[q] || 0) + (-k * (b[q] - b.t[q]) - c * (b.v[q] || 0)) * dt; b[q] += b.v[q] * dt; if (Math.abs(b[q] - b.t[q]) > 0.3 || Math.abs(b.v[q]) > 0.3) busy = true; });
  });
  

  var X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity, M = 40;
  ['tb', 'pb'].forEach(function (n) { var b = B[n], w = Math.max(0, b.w), h = Math.max(0, b.h); if (w > 0.5 && h > 0.5) { X0 = Math.min(X0, b.x); Y0 = Math.min(Y0, b.y); X1 = Math.max(X1, b.x + w); Y1 = Math.max(Y1, b.y + h); } });
  if (X0 === Infinity) { X0 = Y0 = 0; ggEl.style.width = ggEl.style.height = '0px'; }
  else { X0 -= M; Y0 -= M; ggEl.style.left = X0 + 'px'; ggEl.style.top = Y0 + 'px'; ggEl.style.width = (X1 + M - X0) + 'px'; ggEl.style.height = (Y1 + M - Y0) + 'px'; }
  ['tb', 'pb'].forEach(function (n) {
    var b = B[n], e = BLOB[n], w = Math.max(0, b.w), h = Math.max(0, b.h);
    e.style.transform = 'translate(' + (b.x - X0) + 'px,' + (b.y - Y0) + 'px)'; e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.borderRadius = Math.min(n === 'pb' ? 14 : 99, w / 2, h / 2) + 'px';
  });
  ddraf = busy ? requestAnimationFrame(ddStep) : 0;
  if (!busy && !menu) {
    ['tb', 'pb'].forEach(function (n) { var b = B[n]; b.w = b.h = 0; BLOB[n].style.width = BLOB[n].style.height = '0px'; });
    ggEl.style.width = ggEl.style.height = '0px';
    dd.style.visibility = 'hidden';    
  }
}
ddc.addEventListener('click', function (e) {
  var b = e.target.closest('.mh-it, .mh-ro'); if (!b) return; touch(); var d = b.dataset;
  if (d.mhu != null) {
    var m = UNREAD[+d.mhu]; if (!m) return;
    postSeen({src: m.src, id: m.id});
    UNREAD = UNREAD.filter(function (x) { return x !== m; }); uTotal = Math.max(UNREAD.length, uTotal - 1); delete uKeys[ukey(m)]; refreshCount();
    b.classList.add('gone');
    setTimeout(function () { closeMenu(); setOpen(false); goItem(m); }, 200);
    return;
  }
  if (d.mh === 'allread') { var bf = UNREAD.reduce(function (a, x) { return Math.max(a, +x.at || 0); }, 0);    
    postSeen(bf ? {all: true, before: bf} : {all: true}); UNREAD = []; uTotal = 0; uKeys = {}; refreshCount(); rebuildMenu(); setTimeout(closeMenu, 700); return; }
  if (d.mhgo) { var g = d.mhgo; closeMenu(); setTimeout(function () { setOpen(false); goDest(g); }, 200); return; }
  if (d.mhset) { S.press = d.mhset; savePrefs(); rebuildMenu(); return; }
  if (d.mhr) { setRadio(d.mhr, d.v); return; }
  if (d.mhopt) { setOpt(d.mhopt, !S[d.mhopt]); rebuildMenu(); return; }
  if (d.mhplay) { var pk = d.mhplay; closeMenu(); setOpen(false); if (pk === 'slice') setTimeout(startGame, 300); else setTimeout(function () { openPill(false); }, 350); return; }
  if (d.mh === 'hide') { closeMenu(); setOn(false); }
});
document.addEventListener('pointerdown', function (e) { if (menu && !e.target.closest('.mh-dd .mh-ct') && !e.target.closest('.mh-row')) closeMenu(); }, true);
function refreshCount() {
  var n = unreadTotal(), w = row.querySelector('.mh-w[data-k="unread"]');
  if (w) { w.classList.toggle('zero', !n); var c = w.querySelector('.mh-n'); if (c && n) c.textContent = n; }
  paintLeaf(); rWake();
}
function setVariant(v) { if (v === S.variant) return; S.variant = v; savePrefs(); if (open) { open = false; setOpen(true); } else render(); if (menu) requestAnimationFrame(placeMenuAgain); }
function placeMenuAgain() {    
  if (!menu) return; var r = trigRect(menu); if (!r) return;
  row.querySelectorAll('.mh-w').forEach(function (w) { w.classList.toggle('cur', w.dataset.k === menu); });
  var PW = parseFloat(ddc.style.width) || 250, left = Math.max(8, Math.min(Wd - 8 - PW, r.x + r.w / 2 - PW / 2)), top = r.y + r.h + 9;
  ddc.style.left = left + 'px'; ddc.style.top = top + 'px'; B.tb.t = {x: r.x - 7, y: r.y - 3, w: r.w + 14, h: r.h + 6}; B.pb.t = {x: left, y: top, w: PW, h: ddc.offsetHeight}; kick();
}
function setRadio(k, v) {
  if (k === 'carrier') { setCarrier(v === 'rope' ? 'rope' : 'branch'); rebuildMenu(); return; }
  if (k === 'variant') { setVariant(v === 'drop' ? 'drop' : 'line'); rebuildMenu(); return; }
  if (k === 'season') { S.season = +v === 1 ? 1 : 0; savePrefs(); autumnTo = S.season; if (!sraf) { slast = performance.now(); sraf = requestAnimationFrame(seasonStep); } rebuildMenu(); return; }
  if (k === 'speed') { S.speed = +v; savePrefs(); rebuildMenu(); }
}
function setOpt(k, v) {
  S[k] = !!v; savePrefs();
  if (k === 'doze') { if (!v) setSleep(false); else lastTouch = 0; rWake(); }
  if (k === 'wind') wake();
}

 
var W = function () { return Wd; }, BY = function () { return barB + Math.max(0, fh) + 42; }, LB = function () { return Wd * 0.46; };
var SG = 0.9;
var d = 0, dv = 0, dRest = 0;
var toff = 0, toffV = 0, treeShown = S.on && S.carrier === 'branch';
var toffT = function () { return treeShown ? 0 : Wd * 0.62; };
var shape = function (s) { var L = LB(), u = s / L; return {x: W() + 6 - s + toff, y: BY() - 16 * u * u + d * u * u * (3 - u) / 2, slope: (-32 * u + d * (6 * u - 3 * u * u) / 2) / L}; };
var knot = function (s) { var u = s / LB(); return (1.6 * Math.sin(s * 0.07 + 0.8) + 0.7 * Math.sin(s * 0.21)) * Math.max(0, 1 - Math.max(0, u - 0.72) / 0.16); };
var rs = 20261110; var rnd = function () { return (rs = rs * 16807 % 2147483647) / 2147483647; };
var rr = function (a, b) { return a + (b - a) * rnd(); }, DEG = 180 / Math.PI;
var BRS = [
  {p: -1, t: 0.15, a: 0.68, len: 58, bend: -0.6, w: 3.4},
  {p: 0, t: 0.52, a: -0.66, len: 23, bend: 0.3, w: 1.5},
  {p: -1, t: 0.37, a: -0.5, len: 42, bend: 0.6, w: 2.6},
  {p: -1, t: 0.59, a: 0.44, len: 27, bend: -0.18, w: 1.8},
  {p: -1, t: 0.74, a: -0.42, len: 8, bend: 0, w: 1.7, stub: 1}
];
var LEAVES = [
  {p: -1, t: 0.07, side: 1, pa: 1.15, pl: 10, ba: 0.3, R: 11.5, back: 1},
  {p: -1, t: 0.27, side: -1, pa: 1.05, pl: 9, ba: 0.2, R: 12, back: 1},
  {p: -1, t: 0.48, side: 1, pa: 0.95, pl: 10, ba: 0.15, R: 12.5},
  {p: -1, t: 0.66, side: -1, pa: 1.25, pl: 8, ba: 0.05, R: 10.5, back: 1},
  {p: -1, t: 0.85, side: -1, pa: 0.85, pl: 9, ba: 0.35, R: 11.5},
  {p: -1, t: 1, side: 1, pa: 0.3, pl: 7, ba: 0.05, R: 10, drop: 1},
  {p: -1, t: 0.97, side: -1, pa: 0.7, pl: 5, ba: 0.2, R: 6.5},
  {p: 0, t: 0.4, side: -1, pa: 1.0, pl: 9, ba: 0.2, R: 12, back: 1},
  {p: 0, t: 1, side: 1, pa: 0.18, pl: 8, ba: 0, R: 13.5},
  {p: 0, t: 0.86, side: -1, pa: 0.95, pl: 10, ba: 0.3, R: 10.5},
  {p: 1, t: 1, side: -1, pa: 0.3, pl: 8, ba: 0.1, R: 12},
  {p: 1, t: 0.55, side: 1, pa: 1.15, pl: 6, ba: 0.25, R: 8},
  {p: 2, t: 0.5, side: -1, pa: 0.85, pl: 9, ba: 0.2, R: 12.5},
  {p: 2, t: 1, side: 1, pa: 0.32, pl: 8, ba: 0.05, R: 13},
  {p: 2, t: 0.9, side: -1, pa: 0.75, pl: 10, ba: 0.35, R: 9.5},
  {p: 3, t: 1, side: 1, pa: 0.12, pl: 7, ba: 0, R: 12},
  {p: 3, t: 0.68, side: -1, pa: 1.3, pl: 6, ba: 0.4, R: 8.5}
];
var smooth = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
var f3 = function (v) { return Math.round(v * 1000) / 1000; };
var f1 = function (v) { return v.toFixed(1); };
function leafShape() {
  var seven = rnd() < 0.3, A = seven ? [-142, -98, -50, 0, 50, 98, 142] : [-125, -62, 0, 62, 125], Ls = seven ? [0.34, 0.64, 0.88, 1, 0.88, 0.64, 0.34] : [0.57, 0.83, 1, 0.83, 0.57];
  var skew = rr(-7, 7), rs2 = rr(0.24, 0.3), bs = seven ? 0.13 : 0.17;
  var lobes = A.map(function (a, i) { return {a: a + skew * (1 - Math.abs(a) / 160) + rr(-4, 4), L: Ls[i] * (a ? rr(0.86, 1.08) : rr(0.94, 1.04)), bl: rr(0.17, 0.23), br: rr(0.17, 0.23), bend: rr(-0.04, 0.04)}; });
  var n = lobes.length, pol = function (a, r) { return [Math.sin(a / DEG) * r, -Math.cos(a / DEG) * r]; }, Q = function (p) { return f3(p[0]) + ' ' + f3(p[1]); };
  var sinus = function (i) { return i < 0 ? pol(lobes[0].a - 24, bs) : i >= n - 1 ? pol(lobes[n - 1].a + 24, bs) : pol((lobes[i].a + lobes[i + 1].a) / 2, rs2 * Math.min(1, (lobes[i].L + lobes[i + 1].L) / 2 + 0.25)); };
  var out = 'M' + Q(pol(180, bs * 0.9)) + 'L' + Q(sinus(-1)), shade = '', veins = '';
  lobes.forEach(function (lo, i) {
    var th = lo.a / DEG, u = [Math.sin(th), -Math.cos(th)], nr = [Math.cos(th), Math.sin(th)], L = lo.L,
        tip = [u[0] * L + nr[0] * lo.bend, u[1] * L + nr[1] * lo.bend],
        cl = [u[0] * L * 0.52 - nr[0] * L * lo.bl, u[1] * L * 0.52 - nr[1] * L * lo.bl], cr = [u[0] * L * 0.52 + nr[0] * L * lo.br, u[1] * L * 0.52 + nr[1] * L * lo.br], s2 = sinus(i);
    out += 'Q' + Q(cl) + ' ' + Q(tip) + 'Q' + Q(cr) + ' ' + Q(s2); shade += 'M0 0L' + Q(tip) + 'Q' + Q(cr) + ' ' + Q(s2) + 'Z'; veins += 'M0 0L' + Q([tip[0] * 0.86, tip[1] * 0.86]);
  });
  return {outline: out + 'Z', shade: shade, veins: veins};
}
var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
var mix = function (a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); };
var rgb = function (c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; };
var GREEN = ['#4D8B45', '#5F9E4F', '#76B05A', '#91C068', '#B5CB69'].map(hex), RED = ['#A2303B', '#BF3F31', '#D4553A', '#E1773A', '#E9A13F'].map(hex);
var pal = function (Pp, x) { var f = Math.max(0, Math.min(1, x)) * (Pp.length - 1), i = Math.min(Pp.length - 2, Math.floor(f)); return mix(Pp[i], Pp[i + 1], f - i); };
var DK = hex('#1F2A1C'), DKR = hex('#3A0F14'), LT = hex('#FFF6D8');
var autumn = S.season, autumnTo = S.season;
function tint(g, r, k, back, small) { var c = mix(pal(GREEN, g), pal(RED, r), k); if (small) c = mix(c, LT, 0.1); var dk = mix(DK, DKR, k); if (back) c = mix(c, dk, 0.22);
  return {fill: rgb(c), edge: rgb(mix(c, dk, 0.45)), vein: rgb(mix(c, dk, 0.35))}; }
function leafColor(l) { return tint(l.g, l.rp, smooth(l.dl * 0.6, l.dl * 0.6 + 0.4, autumn), l.back, l.R < 13); }
function mainPts() { var L = LB(), n = 28, a = []; for (var i = 0; i <= n; i++) { var s = L * i / n, p = shape(s); a.push({x: p.x, y: p.y + knot(s), w: 1.8 + 7 * Math.pow(1 - i / n, 0.85)}); } return a; }
function at(p, t) { var f = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), r = f - i, A = p[i], Bq = p[i + 1];
  return {x: A.x + (Bq.x - A.x) * r, y: A.y + (Bq.y - A.y) * r, w: A.w + (Bq.w - A.w) * r, th: Math.atan2(Bq.y - A.y, Bq.x - A.x)}; }
function subPts(b, par) { var o = at(par, b.t), n = 8, w0 = Math.min(b.w, o.w * 0.8), a = [], x = o.x, y = o.y;
  for (var j = 0; j <= n; j++) { var u = j / n; a.push({x: x, y: y, w: w0 * (1 - u) + (b.stub ? w0 * 0.85 : 0.6) * u}); var ang = o.th + b.a + b.bend * u + b.th * Math.pow(u, 0.8); x += Math.cos(ang) * b.len / n; y += Math.sin(ang) * b.len / n; } return a; }
function tube(p, cap) { var L = [], R = [];
  for (var i = 0; i < p.length; i++) { var A = p[Math.max(0, i - 1)], Bq = p[Math.min(p.length - 1, i + 1)], dx = Bq.x - A.x, dy = Bq.y - A.y, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, h = p[i].w / 2;
    L.push(f1(p[i].x + nx * h) + ',' + f1(p[i].y + ny * h)); R.push(f1(p[i].x - nx * h) + ',' + f1(p[i].y - ny * h)); }
  var t = p[p.length - 1], u = p[p.length - 2]; return 'M' + L.join('L') + (cap ? 'L' : 'Q' + f1(t.x * 2 - u.x) + ',' + f1(t.y * 2 - u.y) + ' ') + R[R.length - 1] + 'L' + R.reverse().join('L') + 'Z'; }
function edgeLine(p, k, side, frac) { var dd2 = '', e = Math.floor(p.length * frac);
  for (var i = 0; i < e; i++) { var A = p[Math.max(0, i - 1)], Bq = p[Math.min(p.length - 1, i + 1)], dx = Bq.x - A.x, dy = Bq.y - A.y, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m; if (ny > 0) { nx = -nx; ny = -ny; }
    dd2 += (i ? 'L' : 'M') + f1(p[i].x + nx * p[i].w * k * side) + ',' + f1(p[i].y + ny * p[i].w * k * side); } return dd2; }
function allPts() { var M = mainPts(), P2 = [M]; BRS.forEach(function (b, i) { P2[i + 1] = subPts(b, P2[b.p + 1]); }); return P2; }
function leafPose(l, P2) { var o = at(P2[l.p + 1], l.t), psi = o.th + l.side * l.pa + l.ph * 0.35, beta = o.th + l.betaR + l.ph,
  C = {x: o.x + Math.cos(psi) * l.pl * 0.6, y: o.y + Math.sin(psi) * l.pl * 0.6}, E = {x: C.x + Math.cos(beta) * l.pl * 0.45, y: C.y + Math.sin(beta) * l.pl * 0.45}; return {o: o, C: C, E: E, beta: beta}; }
BRS.forEach(function (b) { b.th = 0; b.tv = 0; b.ta = 0; b.k = Math.min(1400, 9000 / b.len) * rr(0.9, 1.1); b.uM = b.p < 0 ? b.t : BRS[b.p].t; b.r = Math.max(18, b.len * 0.5); });
(function () { var t0 = toff; toff = 0; var P2 = allPts();
  LEAVES.forEach(function (l) { l.R *= 1.5; l.pl *= 1.25; var o = at(P2[l.p + 1], l.t), psi = o.th + l.side * l.pa, down = Math.PI / 2, beta = psi - l.side * l.ba;
    beta += Math.atan2(Math.sin(down - beta), Math.cos(down - beta)) * rr(0.08, 0.22);
    l.betaR = beta - o.th; l.shape = leafShape(); l.sx = (rnd() < 0.15 ? rr(0.58, 0.72) : rr(0.78, 1)) * (rnd() < 0.5 ? -1 : 1); l.sy = rr(0.88, 1);
    l.g = l.drop ? 0.98 : (rnd() < 0.14 ? rr(0.75, 0.95) : rr(0.05, 0.62)); l.rp = l.drop ? 0.9 : rr(0, 1); l.dl = Math.min(1, Math.max(0, rnd() * 0.8 + (l.back ? 0.15 : 0) - (l.t > 0.9 ? 0.15 : 0)));
    l.ph = 0; l.pv = 0; l.k = rr(150, 240); l.uM = l.p < 0 ? l.t : BRS[l.p].uM; l.r = Math.max(16, l.pl + l.R * 0.6); });
  toff = t0; })();
var mk = function (tag, a, par) { var e = document.createElementNS(SVGNS, tag); for (var k in a) e.setAttribute(k, a[k]); if (par) par.appendChild(e); return e; };
function leafG(sh, R, par) { var g = mk('g', {}, par);
  var o = mk('path', {d: sh.outline, fill: 'currentColor', 'stroke-width': f3(0.9 / R), 'stroke-linejoin': 'round', 'stroke-opacity': '.6'}, g);
  mk('path', {d: sh.shade, fill: '#2A1408', 'fill-opacity': '.1', stroke: 'none'}, g);
  var v = mk('path', {d: sh.veins, fill: 'none', 'stroke-width': f3(0.7 / R), 'stroke-linecap': 'round', 'stroke-opacity': '.7'}, g); return {g: g, o: o, v: v}; }
function paintG(x, c) { x.g.setAttribute('color', c.fill); x.o.setAttribute('stroke', c.edge); x.v.setAttribute('stroke', c.vein); }
LEAVES.forEach(function (l) { var x = leafG(l.shape, l.R, tq(l.back ? 'leavesB' : 'leavesF')); l.el = x.g; l.gx = x; });
var barkG = tq('barkG'), BARK = [mk('path', {fill: '#6F5545'}, barkG)];
BRS.forEach(function (b) { BARK.push(mk('path', {fill: b.p < 0 ? '#76503F' : '#82513F'}, null)); });
BARK.slice(1).forEach(function (e) { barkG.insertBefore(e, BARK[0]); });
function paintLeaves() { LEAVES.forEach(function (l) { l.col = leafColor(l); paintG(l.gx, l.col); }); }
paintLeaves();
var fsh = function (u) { return u * u * (3 - u) / 2; };
var treeE = 0;
function stepTree(dt, acc) { var e = 0, cl = function (v, m) { return Math.max(-m, Math.min(m, v)); };
  BRS.forEach(function (b) { var P0 = b.p < 0 ? 0 : BRS[b.p].ta, dir = Math.cos(Math.PI + b.a);
    b.ta = -b.k * b.th - 2 * Math.sqrt(b.k) * 0.13 * b.tv - 0.3 * acc * fsh(b.uM) * dir / b.r - 0.5 * P0; b.tv = cl(b.tv + b.ta * dt, 8); b.th = cl(b.th + b.tv * dt, 0.35); e = Math.max(e, Math.abs(b.th) + Math.abs(b.tv) * 0.05); });
  LEAVES.forEach(function (l) { if (l.gone) return; var P0 = l.p < 0 ? 0 : BRS[l.p].ta, dir = Math.cos(Math.PI + l.betaR);
    var a = -l.k * l.ph - 2 * Math.sqrt(l.k) * 0.12 * l.pv - 0.14 * acc * fsh(l.uM) * dir / l.r - 0.4 * P0; l.pv = cl(l.pv + a * dt, 9); l.ph = cl(l.ph + l.pv * dt, 0.45); e = Math.max(e, Math.abs(l.ph) + Math.abs(l.pv) * 0.05); });
  treeE = e; }
var drawSig = '', hitPath = tq('mh-hit');
function drawTree() {
  var sig = f1(d) + '|' + f1(toff) + '|' + BY() + '|' + W() + '|' + (treeE > 0.0005 ? treeE : 0) + '|' + LEAVES.filter(function (l) { return l.gone; }).length;
  if (sig === drawSig) return; drawSig = sig;    
  var P2 = allPts(), M = P2[0];
  BARK.forEach(function (e, i) { e.setAttribute('d', tube(P2[i], i > 0 && BRS[i - 1].stub)); });
  tq('barkhi').setAttribute('d', edgeLine(M, 0.24, 1, 0.8) + BRS.map(function (b, i) { return b.p < 0 && !b.stub ? edgeLine(P2[i + 1], 0.2, 1, 0.6) : ''; }).join(''));
  tq('barklo').setAttribute('d', edgeLine(M, 0.3, -1, 0.85));
  hitPath.setAttribute('d', 'M' + M.filter(function (_, i) { return i % 3 === 0; }).map(function (q) { return f1(q.x) + ',' + f1(q.y); }).join('L'));
  var sB = '', sF = '';
  LEAVES.forEach(function (l) {
    if (l.gone) { l.el.style.display = 'none'; return; } l.el.style.display = '';
    var ps = leafPose(l, P2), o = ps.o, C = ps.C, E = ps.E, s = 'M' + f1(o.x) + ',' + f1(o.y) + 'Q' + f1(C.x) + ',' + f1(C.y) + ' ' + f1(E.x) + ',' + f1(E.y);
    if (l.back) sB += s; else sF += s;
    l.x = E.x; l.y = E.y; l.ang = ps.beta;
    l.el.setAttribute('transform', 'translate(' + f1(E.x) + ',' + f1(E.y) + ') rotate(' + f1(ps.beta * DEG + 90) + ') scale(' + f3(l.R * l.sx) + ',' + f3(l.R * l.sy) + ')');
  });
  tq('stemsB').setAttribute('d', sB); tq('stems').setAttribute('d', sF);
}
var sraf = 0, slast = 0;
function seasonStep(now) { var dt = Math.min(0.05, (now - slast) / 1000); slast = now; var dA = autumnTo - autumn, stp = dt * 0.5;
  autumn = Math.abs(dA) <= stp ? autumnTo : autumn + Math.sign(dA) * stp; paintLeaves(); sraf = autumn !== autumnTo ? requestAnimationFrame(seasonStep) : 0; }

 
var TILT = -0.52;
var mode = 'gone', cx = 0, cy = 0, vx = 0, vy = 0, phi = 0, pv = 0, sway = 0;
function grip() { return shape(LB() * SG); }
function arrive() { if (!shown || !treeShown || mode !== 'gone') return; mode = 'fall'; var g = grip(); cx = g.x + (Math.random() - 0.5) * 10; cy = -40; vx = 0; vy = 60; phi = (Math.random() < 0.5 ? -1 : 1) * 0.35; pv = 0;
  crab.classList.add('here'); setFly(true); bWake(); }
function leave() { if (mode === 'gone') return;
  mode = 'up'; vx = -40; vy = -Math.sqrt(2 * 1400 * (Math.max(0, cy) + 150));
  dRest = 0; dv -= 140; setFly(true); bWake(); }
function catchIt() { mode = 'hang'; var g = grip(); cx = g.x; cy = g.y; dRest = 22; dv += vy * 0.55; vy = 0; pv += (Math.random() < 0.5 ? -1 : 1) * 1.6; setFly(false);
  var lf = LEAVES.filter(function (l) { return l.drop && !l.gone; })[0]; if (lf && Math.random() < 0.85) dropLeaf(lf); }
var flyOn = false; function setFly(f) { if (f !== flyOn) { flyOn = f; crab.classList.toggle('fly', f); } }

 
var rr2 = function (a, b) { return a + (b - a) * Math.random(); };
var FALL = [], LANDED = [], fraf2 = 0, flast2 = 0;
var SHAPES = Array.from({length: 6}, leafShape);
function ibox() { if (!cpEl || !cpEl.classList.contains('on')) return null; var r = cpEl.getBoundingClientRect(), p = app.getBoundingClientRect(); if (!r.width) return null; return {top: r.top - p.top, left: r.left - p.left, right: r.right - p.left}; }
function runFall() { if (!fraf2) { flast2 = performance.now(); fraf2 = requestAnimationFrame(fallStep); } }
function spawnFall(o) { var Sz = o.R * 2.6, e = document.createElementNS(SVGNS, 'svg'); e.setAttribute('viewBox', '-1.3 -1.3 2.6 2.6'); e.setAttribute('class', 'mh-fleaf');
  e.style.width = e.style.height = Sz + 'px'; var x = leafG(o.shape, o.R, e); paintG(x, o.col); x.g.setAttribute('transform', 'scale(' + f3(o.sx) + ',' + f3(o.sy) + ')'); fallL.appendChild(e);
  FALL.push({el: e, S: Sz, R: o.R, x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0, rot0: o.rot, rot: o.rot, fl: 1, t: 0, w: rr2(2, 3.2), ph: rr2(0, 6.28), amp: rr2(16, 30),
    term: rr2(62, 92) * (o.R < 12 ? 0.85 : 1), spin: rr2(-35, 35), flipW: rr2(1.1, 2.4), wind: rr2(-12, 6), op: 1}); runFall(); }
function fallStep(now) { var dt = Math.min(0.033, (now - flast2) / 1000); flast2 = now; var ib = ibox(), Hh = Hd;
  for (var i = FALL.length - 1; i >= 0; i--) { var f = FALL[i]; if (f.done) continue; f.t += dt; var rot, fl;
    if (f.landed) { var k = Math.min(1, f.k += dt / 0.45), e = 1 - Math.pow(1 - k, 3); f.y = f.fy + (f.ly - f.fy) * e; rot = f.frot + (f.lrot - f.frot) * e; fl = f.ffl + (f.lfl - f.ffl) * e; if (k >= 1) f.done = true; }
    else {
      if (f.brush) { f.vy += 900 * dt; f.op -= dt * 1.4; } else { f.vy += (f.term - f.vy) * Math.min(1, dt * 1.6); f.vx += (f.wind + windX + Math.cos(f.t * f.w + f.ph) * f.amp - f.vx) * Math.min(1, dt * 2.2); }
      f.x += f.vx * dt; f.y += f.vy * dt; rot = f.rot0 + f.spin * f.t + Math.sin(f.t * f.w + f.ph) * 42;
      var c = Math.cos(f.t * f.flipW + f.ph); fl = Math.abs(c) < 0.2 ? (c < 0 ? -0.2 : 0.2) : c;
      if (f.y > Hh + f.S || f.op <= 0) { f.el.remove(); FALL.splice(i, 1); continue; }
      if (ib && !f.brush && f.vy > 0 && f.y + f.R * 0.3 >= ib.top && f.y < ib.top + 12 && f.x > ib.left + f.R * 0.5 && f.x < ib.right - f.R * 0.5) land(f, rot, fl, ib); }
    f.rot = rot; f.fl = fl; f.el.style.transform = 'translate(' + f1(f.x - f.S / 2) + 'px,' + f1(f.y - f.S / 2) + 'px) rotate(' + f1(rot) + 'deg) scale(' + f3(fl) + ',1)'; f.el.style.opacity = Math.max(0, f.op); }
  fraf2 = FALL.some(function (f) { return !f.done; }) ? requestAnimationFrame(fallStep) : 0; }
function land(f, rot, fl, ib) { f.landed = true; clearTimeout(f.rmT); f.rmT = setTimeout(function () { fadeLanded(f); }, rr2(5500, 9000));
  f.k = 0; f.fy = f.y; f.frot = rot; f.ffl = fl;
  var near = LANDED.filter(function (g) { return Math.abs(g.x - f.x) < f.R * 1.2; }).length;
  f.ly = ib.top - f.R * 0.08 - near * f.R * 0.2;
  f.lrot = (Math.random() < 0.5 ? -1 : 1) * rr2(72, 108); f.lrot += Math.round((rot - f.lrot) / 360) * 360;
  f.lfl = (fl < 0 ? -1 : 1) * rr2(0.62, 0.78);
  LANDED.push(f); if (LANDED.length > 9) brush(LANDED[0], true); }
function fadeLanded(f) { var i = LANDED.indexOf(f); if (i < 0) return; LANDED.splice(i, 1); f.el.style.transition = 'opacity 1.4s ease'; f.el.style.opacity = '0';
  setTimeout(function () { f.el.remove(); var j = FALL.indexOf(f); if (j >= 0) FALL.splice(j, 1); }, 1500); }
function brush(f, quiet) { clearTimeout(f.rmT); f.el.style.transition = ''; var i = LANDED.indexOf(f); if (i >= 0) LANDED.splice(i, 1); var ib = ibox() || {left: 0, right: Wd}, mid = (ib.left + ib.right) / 2;
  f.landed = false; f.done = false; f.brush = true; f.rot0 = f.rot; f.t = 0; f.spin = rr2(-220, 220) * (quiet ? 0.3 : 1);
  f.vx = (f.x < mid ? -1 : 1) * rr2(50, 120) * (quiet ? 0.3 : 1); f.vy = -rr2(50, 110) * (quiet ? 0.2 : 1); runFall(); }
function brushAll(q) { LANDED.slice().forEach(function (f) { brush(f, q); }); }
if (taEl) taEl.addEventListener('focus', function () { brushAll(false); });    
function detach(l, vx2, vy2) { if (l.gone) return; l.gone = true; drawSig = ''; bWake();
  spawnFall({shape: l.shape, col: l.col, R: l.R, sx: l.sx, sy: l.sy, x: l.x, y: l.y, rot: l.ang * DEG + 90, vx: vx2, vy: vy2});
  clearTimeout(l.rt); l.rt = setTimeout(function () { regrow(l); }, rr2(3200, 6500)); }
function regrow(l) { if (!l.gone) return; l.gone = false; drawSig = ''; l.back0 = performance.now(); var e = l.el; e.style.transition = 'none'; e.style.opacity = '0'; bWake();
  requestAnimationFrame(function () { requestAnimationFrame(function () { e.style.transition = 'opacity 1.8s ease'; e.style.opacity = '1'; }); }); }
function dropLeaf(l) { detach(l, rr2(-25, 10), rr2(10, 40)); }
function extraLeaf(big) { var live = LEAVES.filter(function (l) { return !l.gone && l.x != null; }); if (!live.length) return; var s = live[Math.floor(Math.random() * live.length)], R = big ? rr2(15, 21) : rr2(8, 12);
  spawnFall({shape: SHAPES[Math.floor(Math.random() * SHAPES.length)], col: tint(Math.random() < 0.15 ? rr2(0.7, 0.95) : rr2(0.05, 0.6), Math.random(), autumn, false, R < 13),
    R: R, sx: rr2(0.6, 1) * (Math.random() < 0.5 ? -1 : 1), sy: rr2(0.85, 1), x: s.x + rr2(-10, 10), y: s.y + rr2(-6, 10), rot: rr2(0, 360), vx: rr2(-20, 20), vy: rr2(0, 25)}); }
function shedCheck(dt) { var s = Math.max(0, (Math.abs(dv) - 520) / 400); if (!s) return;
  var gone = LEAVES.filter(function (l) { return l.gone; }).length, cap = Math.ceil(LEAVES.length * 0.45), now = performance.now();
  for (var i = 0; i < LEAVES.length; i++) { var l = LEAVES[i]; if (gone >= cap) break; if (l.gone || now - (l.back0 || 0) < 2000) continue;
    if (Math.random() < s * 2.2 * dt * (0.4 + fsh(l.uM))) { detach(l, rr2(-50, 50), dv * fsh(l.uM) * 0.45); gone++; } }
  if (S.leaves && Math.random() < s * 7 * dt) extraLeaf(Math.random() < 0.5); }
(function ambient() {
  if (!RM && shown && !document.hidden && treeShown && S.leaves && FALL.filter(function (f) { return !f.landed && !f.brush; }).length < (S.wind ? 8 : 4)) extraLeaf(Math.random() < 0.45);
  setTimeout(ambient, S.wind ? rr2(900, 2400) : rr2(4500, 10000));
})();

 
var held = null, grab = {x: 0, y: 0}, down = null, moved = false, clicked = false, lpT = 0;
crab.addEventListener('pointerdown', function (e) {
  if (mode !== 'hang') return; e.preventDefault(); try { crab.setPointerCapture(e.pointerId); } catch (er) {}
  down = appXY(e); grab = {x: cx - down.x, y: cy - down.y};
  held = {x: cx, y: cy}; moved = false; crab.classList.add('held'); crab.style.cursor = 'grabbing'; touch(); bWake();
  clearTimeout(lpT); lpT = setTimeout(function () { if (held && !moved) openPill(true); }, 420);
});
function gripRestY() { var u = SG; return BY() - 16 * u * u + 22 * u * u * (3 - u) / 2; }
function letGo() { if (!held) return; held = null; clicked = false; crab.classList.remove('held'); crab.style.cursor = 'grab';
  dv = Math.max(-500, Math.min(500, dv)); pv = Math.max(-4, Math.min(4, pv)); bWake(); }
addEventListener('pointermove', function (e) {
  if (picking) { hotAt(e); return; }
  if (held) {
    if (e.pointerType === 'mouse' && e.buttons === 0) { letGo(); return; }
    var f = appXY(e); held = {x: f.x + grab.x, y: f.y + grab.y}; if (Math.hypot(f.x - down.x, f.y - down.y) > 5) { moved = true; clearTimeout(lpT); }
    var over = held.y - gripRestY() > 40;
    if (over && !clicked) { crab.classList.remove('tick'); void crab.offsetWidth; crab.classList.add('tick'); buzz(8); } clicked = over;
    return;
  }
  if (rHeld) ropeMove(e);
});
addEventListener('pointercancel', function () { letGo(); rLetGo(); });
addEventListener('blur', function () { letGo(); rLetGo(); });
addEventListener('pointerup', function (e) {
  if (picking) { picking = false; var k = hotKey(e); clearHot(); if (k) pickIt(k); return; }    
  clearTimeout(lpT);
  if (held) { var pull = held.y - gripRestY(); letGo(); if (!moved) setOpen(!open); else if (pull > 40) setOpen(true); return; }
  if (rHeld) ropeUp(e);
});
hitPath.addEventListener('pointerdown', function () { dv += 160; bWake(); });    

 
var braf = 0, blast = 0, bcalm = 0, dvEnd = 0, windX = 0;
function btick(now) {
  braf = 0; if (!shown) return;
  var dt = Math.max(0, Math.min(0.033, (now - blast) / 1000)); blast = now; sway += dt; var u = SG, fu = u * u * (3 - u) / 2;
  if (held) { var want = (held.y - (BY() - 16 * u * u)) / fu, D = 90;
    var nd = want > 0 ? D * Math.tanh(want / D) : -16 * Math.tanh(-want / 16);    
    dv = (nd - d) / Math.max(dt, 0.008); d = nd; var g0 = grip(), np = Math.max(-1.1, Math.min(1.1, Math.atan2(g0.x - held.x, Math.max(12, held.y - g0.y + 20))));
    pv = (np - phi) / Math.max(dt, 0.008); phi = np; }
  else { var k = 190, c = 2 * Math.sqrt(k) * 0.11; dv += (-k * (d - dRest) - c * dv) * dt; d += dv * dt;
    if (mode === 'hang') { var ay = -(-k * (d - dRest) - c * dv) * fu, w2 = Math.max(300, 1400 + ay * 0.5) / 26; pv += (-w2 * Math.sin(phi) - 1.5 * pv) * dt; phi += pv * dt; if (Math.abs(phi) > 1.25) { phi = Math.sign(phi) * 1.25; pv *= -0.3; } } }
  var wAcc = 0;
  if (S.wind && treeShown && !RM) { var gu = Math.max(0, Math.sin(sway * 0.8) + 0.55 * Math.sin(sway * 2.1 + 1) + 0.3 * Math.sin(sway * 4.7 + 2)); windX = -34 * gu; wAcc = gu * 650 * Math.sin(sway * 9.3);
    if (!held) dv += gu * 380 * Math.sin(sway * 5.3) * dt; if (mode === 'hang' && !held) pv -= gu * 1.1 * dt; } else windX *= 0.97;
  stepTree(dt, (dv - dvEnd) / Math.max(dt, 0.008) + wAcc); dvEnd = dv; shedCheck(dt);
  if (mode === 'fall') { vy += 1400 * dt; cx += (grip().x - cx) * Math.min(1, dt * 6); cy += vy * dt; phi += (0 - phi) * dt * 2; if (cy >= grip().y) catchIt(); }
  else if (mode === 'up') { vy += 1400 * dt; cx += vx * dt; cy += vy * dt;
    if ((cy < -90 && vy < 0) || (vy > 0 && cy > Hd + 60)) { mode = 'gone'; crab.classList.remove('here'); setFly(false); if (treeShown) setTimeout(function () { if (treeShown && mode === 'gone') arrive(); }, 500); } }
  else if (mode === 'hang') { var g = grip(); cx = g.x; cy = g.y; }
  stepToff(dt); drawTree(); crab.style.left = cx + 'px'; crab.style.top = cy + 'px'; crabSvg.style.transform = 'rotate(' + (TILT + phi) + 'rad)';
  var busy = held || mode === 'fall' || mode === 'up' || Math.abs(dv) > 0.5 || Math.abs(d - dRest) > 0.2 || Math.abs(pv) > 0.01 || Math.abs(phi) > 0.003 || treeE > 0.004 || (S.wind && treeShown) || Math.abs(toff - toffT()) > 0.5 || Math.abs(toffV) > 0.5;
  bcalm = busy ? 0 : bcalm + 1; if (bcalm <= 20) braf = requestAnimationFrame(btick);
}
function bWake() { bcalm = 0; if (!braf && shown && (treeShown || mode !== 'gone' || treeSvg.style.display !== 'none')) { blast = performance.now(); braf = requestAnimationFrame(btick); } }
function stepToff(dt) { var T = toffT(), k = 110, c = 2 * Math.sqrt(k) * 0.8; toffV += (-k * (toff - T) - c * toffV) * dt; toff += toffV * dt;
  if (!treeShown && Math.abs(toff - T) < 1 && Math.abs(toffV) < 1) { toff = T; if (treeSvg.style.display !== 'none') treeSvg.style.display = 'none'; } }
function setTree(on) {
  treeShown = on;
  if (!on) { leave(); }
  else { treeSvg.style.display = ''; drawSig = ''; if (mode === 'gone') setTimeout(arrive, 450); }
  bWake();
}
if (!treeShown) { toff = Wd * 0.62; treeSvg.style.display = 'none'; }

 
var RN = 9, RG = 1400, RDAMP = 0.92;
var ropeOn = S.on && S.carrier === 'rope', ropeLen = 0, ropeV = 0, rLastT = 0, rJump = false, rraf = 0, rcalm = 0, rSlack = 1, rRecoil = 0, rLast = 0;
var rHeld = null, rDown = null, rMoved = false, rClicked = false, rGrab = {x: 0, y: 0}, rVis = false, rSwing = false;
var AX = function () { return Wd * 0.8; }, AY = function () { return barB + Math.max(0, fh); };
function ropeTarget() { if (!ropeOn) return 0; if (open) return 22; return (unreadTotal() || !S.doze) ? 46 : 8; }
var segLen = function () { return ropeLen / RN; };
var P = [];
(function () { for (var i = 0; i <= RN; i++) P.push({x: AX(), y: AY(), px: AX(), py: AY()}); })();
function rsim(dt) {
  var rt = ropeTarget();
  if (rt > rLastT + 0.5) { rJump = true; ropeV = (rt - rLastT) * 9; P[RN].px = P[RN].x + (Math.random() < 0.5 ? -1.2 : 1.2); }
  else if (rt < rLastT - 0.5) rJump = false;
  rLastT = rt;
  if (rJump) { var k = 150, c = 2 * Math.sqrt(k) * 0.26; ropeV += (-k * (ropeLen - rt) - c * ropeV) * dt; ropeLen += ropeV * dt;
    if (Math.abs(ropeLen - rt) < 0.3 && Math.abs(ropeV) < 4) { rJump = false; ropeLen = rt; ropeV = 0; } }
  else { ropeLen += (rt - ropeLen) * (1 - Math.exp(-dt * 4)); if (Math.abs(rt - ropeLen) < 0.05) ropeLen = rt; }
  ropeLen = Math.max(0, ropeLen);
  var fly = rJump && !rHeld; if (knob.classList.contains('fly') !== fly) knob.classList.toggle('fly', fly);
  for (var i = 1; i <= RN; i++) { var p = P[i]; if (rHeld && i === RN) continue;
    var vx2 = (p.x - p.px) * RDAMP, vy2 = (p.y - p.py) * RDAMP; p.px = p.x; p.py = p.y; p.x += vx2; p.y += vy2 + RG * dt * dt; }
  P[0].x = AX(); P[0].y = AY();
  if (rHeld) { P[RN].px = P[RN].x; P[RN].py = P[RN].y; P[RN].x = rHeld.x; P[RN].y = rHeld.y; }
  var L = segLen();
  if (rHeld) rSlack = Math.max(1, Math.hypot(rHeld.x - AX(), rHeld.y - AY()) / Math.max(0.001, L * RN));
  else if (rSlack > 1) { rSlack = 1 + (rSlack - 1) * 0.82; if (rSlack < 1.003) rSlack = 1; }
  for (var it = 0; it < 14; it++) {
    for (var j = 0; j < RN; j++) { var a = P[j], b = P[j + 1], dx = b.x - a.x, dy = b.y - a.y, dd2 = Math.hypot(dx, dy) || 1;
      var max = L * rSlack, target = dd2 > max ? max : dd2, diff = (dd2 - target) / dd2;
      if (j === 0) { b.x -= dx * diff; b.y -= dy * diff; } else if (rHeld && j + 1 === RN) { a.x += dx * diff; a.y += dy * diff; } else { a.x += dx * diff / 2; a.y += dy * diff / 2; b.x -= dx * diff / 2; b.y -= dy * diff / 2; } }
    P[0].x = AX(); P[0].y = AY(); }
  if (rHeld) { var ax = AX(), ay2 = AY(), hx = P[RN].x, hy = P[RN].y, q = Math.hypot(hx - ax, hy - ay2) / Math.max(0.001, L * RN), t2 = Math.min(1, Math.max(0, (q - 0.92) / 0.08));
    if (t2 > 0) for (var m2 = 1; m2 < RN; m2++) { var f = m2 / RN; P[m2].x += (ax + (hx - ax) * f - P[m2].x) * t2; P[m2].y += (ay2 + (hy - ay2) * f - P[m2].y) * t2; } }
  var topY = AY(); for (var n = 1; n <= RN; n++) { var pp = P[n], lim = n === RN ? topY + 3 : topY; if (pp.y < lim) { pp.y = lim; if (pp.py < lim) pp.py = lim; } }
  if (!rHeld && rRecoil > 0) { rRecoil--; P.forEach(function (p2) { var a1 = p2.x - p2.px, a2 = p2.y - p2.py, v = Math.hypot(a1, a2), cap = 3; if (v > cap) { p2.px = p2.x - a1 * cap / v; p2.py = p2.y - a2 * cap / v; } }); }
}
function rdraw() {
  var dS = 'M' + f1(P[0].x) + ',' + f1(P[0].y);
  for (var i = 1; i < RN; i++) { var mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2; dS += ' Q' + f1(P[i].x) + ',' + f1(P[i].y) + ' ' + f1(mx) + ',' + f1(my); }
  dS += ' L' + f1(P[RN].x) + ',' + f1(P[RN].y);
  ropePath.setAttribute('d', ropeLen > 0.5 ? dS : '');
  knob.style.left = P[RN].x + 'px'; knob.style.top = P[RN].y + 'px';
  var a = P[RN], b = P[RN - 3], ang = Math.atan2(-(a.x - b.x), Math.max(0.1, a.y - b.y));
  knob.style.transform = 'rotate(' + ang + 'rad)';
  var sw = Math.abs(ang) > 0.9; if (sw !== rSwing) { rSwing = sw; knob.classList.toggle('swing', sw); }    
}
function rtick(now) {
  rraf = 0; if (!shown) return;
  var dt = Math.min(0.033, (now - rLast) / 1000); rLast = now; rsim(dt); rdraw();
  var v = P.reduce(function (s, p) { return s + Math.abs(p.x - p.px) + Math.abs(p.y - p.py); }, 0);
  rcalm = v < 0.05 && !rHeld && ropeLen === ropeTarget() ? rcalm + 1 : 0;
  if (!ropeOn && ropeLen < 0.6 && !rHeld) { if (rVis) { rVis = false; knob.classList.add('gone'); cordSvg.style.display = 'none'; } ropeLen = 0; rLastT = 0; return; }
  if (rcalm <= 30) rraf = requestAnimationFrame(rtick);
}
function rWake() {
  if (ropeOn && !rVis && shown) { rVis = true; knob.classList.remove('gone'); cordSvg.style.display = ''; for (var i = 0; i <= RN; i++) { P[i].x = P[i].px = AX(); P[i].y = P[i].py = AY() + i * segLen(); } }
  if (!rVis) return;
  rcalm = 0; if (!rraf && shown) { rLast = performance.now(); rraf = requestAnimationFrame(rtick); }
}
function setRope(on) { ropeOn = on; if (!on) { rLetGo(); } rWake(); }
if (!ropeOn) cordSvg.style.display = 'none';
var ropeReach = function (q) { var ax = AX(), ay = AY(), dx = q.x - ax, dy = q.y - ay, dd2 = Math.hypot(dx, dy) || 1, L = segLen() * RN, give = 110,
  r = dd2 <= L ? dd2 : L + give * Math.tanh((dd2 - L) / give); return {x: ax + dx * r / dd2, y: Math.max(ay + 3, ay + dy * r / dd2)}; };
knob.addEventListener('pointerdown', function (e) {
  if (!ropeOn) return; e.preventDefault(); try { knob.setPointerCapture(e.pointerId); } catch (er) {}
  rDown = appXY(e); rGrab = {x: P[RN].x - rDown.x, y: P[RN].y - rDown.y}; rMoved = false; rHeld = {x: P[RN].x, y: P[RN].y};
  knob.classList.add('held'); knob.style.cursor = 'grabbing'; touch(); rWake();
  clearTimeout(lpT); lpT = setTimeout(function () { if (rHeld && !rMoved) openPill(true); }, 420);
});
function ropeMove(e) {
  if (e.pointerType === 'mouse' && e.buttons === 0) { rLetGo(); return; }
  var f = appXY(e), q = {x: f.x + rGrab.x, y: f.y + rGrab.y}; if (Math.hypot(f.x - rDown.x, f.y - rDown.y) > 5) { rMoved = true; clearTimeout(lpT); }
  rHeld = ropeReach(q);
  var over = q.y - AY() - segLen() * RN > 40;
  if (over && !rClicked) { knob.classList.remove('tick'); void knob.offsetWidth; knob.classList.add('tick'); buzz(8); } rClicked = over;
}
function rLetGo() { if (!rHeld) return; rHeld = null; rClicked = false; rRecoil = 24; knob.classList.remove('held'); knob.style.cursor = 'grab';
  P.forEach(function (p) { var a1 = p.x - p.px, a2 = p.y - p.py, v = Math.hypot(a1, a2), cap = 2.5; if (v > cap) { p.px = p.x - a1 * cap / v; p.py = p.y - a2 * cap / v; } }); rWake(); }
function ropeUp(e) { var pull = appXY(e).y + rGrab.y - AY() - segLen() * RN; var mv = rMoved; rLetGo(); if (!mv) setOpen(!open); else if (pull > 40) setOpen(true); }

 
function wake() { bWake(); rWake(); }
function crabBody() {    
  if (S.carrier === 'rope') return {x: P[RN].x, y: P[RN].y + 24, ok: ropeOn && rVis};
  return {x: cx - 14, y: cy + 14, ok: mode === 'hang'};
}
function crabEl() { return S.carrier === 'rope' ? knob : crab; }
function setCarrier(c) { if (c === S.carrier) return; S.carrier = c; savePrefs(); reconcile(); }
function setOn(v) { S.on = !!v; savePrefs(); if (!S.on) { closeMenu(); if (open) setOpen(false); closePill(); } reconcile(); }
function reconcile() {    
  var want = S.on, wb = want && S.carrier === 'branch', wr = want && S.carrier === 'rope';
  if (wb !== treeShown) setTree(wb);
  if (wr !== ropeOn) setRope(wr);
  paintLeaf(); paintPit();
}

 
var lastTouch = performance.now();
function touch() { lastTouch = performance.now(); setSleep(false); }
function setSleep(v) { [crab, knob].forEach(function (c) { if (c.classList.contains('sleep') !== v) c.classList.toggle('sleep', v); }); }
setInterval(function () {
  if (!shown) return;
  if (S.carrier === 'rope') { setSleep(S.doze && ropeOn && !rHeld && !open && !unreadTotal()); return; }
  setSleep(S.doze && mode === 'hang' && !held && performance.now() - lastTouch > (unreadTotal() ? 25000 : 7000));
}, 800);
 
function hop() { if (mode !== 'hang' || held) return; mode = 'fall'; var g = grip(); cx = g.x; cy = g.y - 1; vy = -330; dRest = 0; dv -= 90; setFly(true); bWake(); }
function newArrived() { touch(); if (!S.on || !shown) return; if (S.carrier === 'branch') { if (mode === 'hang') hop(); else if (mode === 'gone') arrive(); } else rWake(); }

 
var MORE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="6" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/></svg>';
var EYE = {norm: '<g fill="#000"><rect x="4" y="8" width="1" height="2"/><rect x="10" y="8" width="1" height="2"/></g>',
  happy: '<g fill="none" stroke="#000" stroke-width=".7" stroke-linecap="round" shape-rendering="auto"><polyline points="3.4,9.6 4.5,8.4 5.6,9.6"/><polyline points="9.4,9.6 10.5,8.4 11.6,9.6"/></g>',
  squint: '<g fill="none" stroke="#000" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" shape-rendering="auto"><polyline points="4,8 5.5,9 4,10"/><polyline points="11,8 9.5,9 11,10"/></g>',
  shut: '<g fill="#000"><rect x="3.5" y="9" width="2" height=".5"/><rect x="9.5" y="9" width="2" height=".5"/></g>',
  wide: '<g fill="#000"><rect x="3.5" y="7.5" width="2" height="2.5"/><rect x="9.5" y="7.5" width="2" height="2.5"/></g><g fill="#fff"><rect x="3.5" y="7.5" width=".8" height=".8"/><rect x="9.5" y="7.5" width=".8" height=".8"/></g>',
  dizzy: '<g fill="none" stroke="#000" stroke-width=".6" shape-rendering="auto"><circle cx="4.5" cy="9" r="1"/><circle cx="10.5" cy="9" r="1"/></g>'};
var BLUSH = '<g fill="#F2A58D"><rect x="2.6" y="10.4" width="1.8" height=".9"/><rect x="10.6" y="10.4" width="1.8" height=".9"/></g>';
var ARMS = '<rect x="0" y="9" width="2" height="2"/><rect x="13" y="9" width="2" height="2"/>', UPARMS = '<rect x="0" y="5" width="2" height="2"/><rect x="13" y="5" width="2" height="2"/><rect x="1" y="7" width="1" height="2"/><rect x="13" y="7" width="1" height="2"/>';
var crabPose = function (o, s) { return '<svg viewBox="-1 -1 17 17" width="' + s + '" height="' + s + '" shape-rendering="crispEdges">' + (o.extra || '') + '<g fill="#DE886D"><rect x="3" y="13" width="1" height="2"/><rect x="5" y="13" width="1" height="2"/><rect x="9" y="13" width="1" height="2"/><rect x="11" y="13" width="1" height="2"/><rect x="2" y="6" width="11" height="7"/>' + (o.arms || ARMS) + '</g>' + o.eyes + '</svg>'; };
var CRABS = [{t: '高兴', eyes: EYE.happy, arms: UPARMS, extra: '<g fill="#F7CC4A"><rect x="1" y="1" width="1" height="1"/><rect x="0" y="2" width="3" height="1"/><rect x="1" y="3" width="1" height="1"/><rect x="13" y="0" width="1" height="1"/><rect x="12" y="1" width="3" height="1"/><rect x="13" y="2" width="1" height="1"/></g>'},
  {t: '害羞', eyes: EYE.shut + BLUSH, extra: '<path d="M11.5 2.2c.6-.9 2-.5 1.8.6-.2.8-1.8 1.9-1.8 1.9s-1.6-1.1-1.8-1.9c-.2-1.1 1.2-1.5 1.8-.6z" fill="#E86A7A" shape-rendering="auto"/>'},
  {t: '被戳', eyes: EYE.wide, extra: '<g fill="#D9573F"><rect x="7" y="0" width="1.2" height="3"/><rect x="7" y="3.8" width="1.2" height="1.1"/></g>'},
  {t: '不高兴', eyes: EYE.norm + '<g fill="#000"><rect x="3" y="6.6" width="2.4" height=".5" transform="rotate(15 4.2 6.8)"/><rect x="9.6" y="6.6" width="2.4" height=".5" transform="rotate(-15 10.8 6.8)"/></g>', extra: '<text x="12.5" y="4.6" font-size="5" font-weight="800" fill="#8C847C" font-family="sans-serif">?</text>'},
  {t: '晕了', eyes: EYE.dizzy, extra: '<g fill="#F7CC4A"><rect x="3" y="2" width="1" height="1"/><rect x="7" y="0.5" width="1" height="1"/><rect x="11" y="2" width="1" height="1"/></g>'},
  {t: '睡了', eyes: EYE.shut, extra: '<text x="12" y="4" font-size="4.5" font-weight="800" fill="#8C847C" font-family="sans-serif">z</text>'},
  {t: '哭哭', eyes: EYE.norm + '<g fill="#40C4FF"><rect x="4" y="10" width="1" height="2"/><rect x="10" y="10" width="1" height="1.5"/></g>'},
  {t: '><', eyes: EYE.squint + BLUSH}, {t: '盯着你', eyes: EYE.wide}];
var KAO = ['(｡•́︿•̀｡)', '(´･ω･`)', '(≧▽≦)', 'ヾ(•ω•`)o', '(๑•̀ㅂ•́)و✧', '(つд⊂)', '(｡･ω･｡)ﾉ♡', '(╯°□°）╯', '(￣▽￣)', '(*/ω＼*)', 'ฅ^•ﻌ•^ฅ', '(；′⌒`)'];
var STAMPS = ['戳', '理我', '想你', '抱抱', '哼', '在吗', '亲亲', '饿了', '晚安', '坏蛋'];
var stampSvg = function (t, s) { var two = t.length > 1, vw = two ? 30 : 24; return '<svg viewBox="0 0 ' + vw + ' 24" width="' + (two ? s * 1.25 : s) + '" height="' + s + '"><rect x="1.2" y="1.2" width="' + (vw - 2.4) + '" height="21.6" rx="4" fill="#FFFDF8" stroke="#B4433A" stroke-width="1.6"/><text x="' + (vw / 2) + '" y="16.3" text-anchor="middle" font-size="' + (two ? 10 : 11.5) + '" font-weight="800" fill="#B4433A" font-family="PingFang SC,sans-serif">' + esc(t) + '</text></svg>'; };
var heart = function (c) { return function (s) { return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '"><path d="M12 20.5s-7.3-4.4-9.3-9C1.3 8.1 3.3 4.6 6.7 4.6c2 0 3.5 1.1 5.3 3.1 1.8-2 3.3-3.1 5.3-3.1 3.4 0 5.4 3.5 4 6.9-2 4.6-9.3 9-9.3 9z" fill="' + c + '"/></svg>'; }; };
var leafOf = function (f, e, n) { return function (s) { var sh = SHAPES[n]; return '<svg viewBox="-1.15 -1.12 2.3 2.24" width="' + s + '" height="' + s + '"><path d="' + sh.outline + '" fill="' + f + '" stroke="' + e + '" stroke-width=".04"/><path d="' + sh.veins + '" fill="none" stroke="' + e + '" stroke-width=".04" stroke-opacity=".7"/></svg>'; }; };
var BITS = [{t: '喜欢你', svg: heart('#D9573F')}, {t: '粉粉的', svg: heart('#F2A0A8')}, {t: '红叶', svg: leafOf('#D4553A', '#A2303B', 2)}, {t: '青叶', svg: leafOf('#76B05A', '#4D8B45', 1)}, {t: '黄叶', svg: leafOf('#E9A13F', '#B8771F', 3)},
  {t: '星星', svg: function (s) { return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '"><path d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" fill="#F2C14E" stroke="#C99A2E" stroke-width=".8" stroke-linejoin="round"/></svg>'; }},
  {t: '小螃蟹', svg: function (s) { return crabPose({eyes: EYE.norm}, s); }}];
 
var REACT6 = ['happy', 'aegyo-shy', 'react-double-jump', 'dizzy', 'react-annoyed', 'about-hero'];
var stk = function (id) { return window.stkSrc ? window.stkSrc(id) : './pet/sticker-' + id + '.svg'; };
function crabList() {
  var Pz = window.CRAB_POSES || [], names = {};
  Pz.forEach(function (p) { names[p[0]] = p[1]; });
  var base = REACT6.filter(function (id) { return names[id]; }).concat(Pz.map(function (p) { return p[0]; }).filter(function (id) { return REACT6.indexOf(id) < 0; }));
  var f = {}; try { f = JSON.parse(localStorage.getItem('huan.crabfreq') || '{}') || {}; } catch (e) {}
  return base.map(function (id, i) { return {id: id, i: i, n: f[id] || 0}; }).sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (o) { return [o.id, names[o.id] || o.id]; });
}
var _crabs = null;
var SETS = {
  kao: {t: '颜文字', items: function () { return KAO; }, name: function (x) { return x; }, wide: function () { return true; }, icon: function (x, s) { return '<span class="mh-kao" style="font-size:' + Math.round(s * 0.36) + 'px">' + esc(x) + '</span>'; }},
  crab: {t: '螃蟹', items: function () { return _crabs || (_crabs = crabList()); }, name: function (x) { return x[1]; }, wide: function () { return false; },
    icon: function (x, s) { return '<img src="' + esc(stk(x[0])) + '" width="' + s + '" height="' + s + '" alt="" draggable="false">'; }},
  stamp: {t: '小字章', items: function () { return STAMPS; }, name: function (x) { return x; }, wide: function (x) { return x.length > 1; }, icon: stampSvg},
  bits: {t: '小东西', items: function () { return BITS; }, name: function (x) { return x.t; }, wide: function () { return false; }, icon: function (x, s) { return x.svg(s); }}
};
var picking = false, holdT = 0, combo = 0, comboT = 0, comboWhat = '';
function fillPill(big) {
  var SS = SETS[S.press], all = SS.items(), list = big ? all : all.slice(0, 5), sz = S.press === 'kao' ? 34 : S.press === 'crab' ? 40 : 28;    
  pill.classList.toggle('big', !!big); pill.style.setProperty('--bw', Math.min(Wd - 16, big && S.press === 'kao' ? 330 : 250) + 'px');
  pill.innerHTML = list.map(function (x, i) { return '<button type="button" class="mh-pk' + (SS.wide(x) ? ' wide' : '') + '" data-i="' + all.indexOf(x) + '" style="--i:' + i + '" aria-label="' + esc(SS.name(x)) + '">' + SS.icon(x, sz) + '</button>'; }).join('')
    + (!big && all.length > 5 ? '<button type="button" class="mh-pk more" data-i="more" style="--i:5" aria-label="更多">' + MORE + '</button>' : '');
  if (!big) { var mx = Wd - 16, ks = [].slice.call(pill.querySelectorAll('.mh-pk:not(.more)')); while (pill.offsetWidth > mx && ks.length > 2) ks.pop().remove(); }    
}
function placePill() {
  var cb = crabBody(), pw = pill.offsetWidth || 260, ph2 = pill.offsetHeight || 50, left = Math.max(8, Math.min(Wd - 8 - pw, cb.x + 14 - pw * 0.62)), top = cb.y + 34;
  var lim = Hd - 110 - ph2; if (top > lim) top = Math.max(barB + 8, lim);
  pill.style.left = left + 'px'; pill.style.top = top + 'px'; pill.style.setProperty('--tx', Math.max(18, Math.min(pw - 18, cb.x - left)) + 'px');
}
function openPill(fromHold) {
  if (!S.on || !crabBody().ok) return;
  if (held) { held = null; clicked = false; crab.classList.remove('held'); crab.style.cursor = 'grab'; }    
  if (rHeld) { rHeld = null; rClicked = false; knob.classList.remove('held'); knob.style.cursor = 'grab'; }
  _crabs = null; picking = !!fromHold; closeMenu(); fillPill(false); placePill(); pill.classList.add('on');
  var ce = crabEl(); ce.classList.remove('tick'); void ce.offsetWidth; ce.classList.add('tick'); buzz(10);
}
function expandPill() { fillPill(true); pill.classList.remove('on'); void pill.offsetWidth; placePill(); pill.classList.add('on'); }
function closePill() { pill.classList.remove('on'); picking = false; stopHold(); clearHot(); }
function hotKey(e) { var t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest && t.closest('.mh-pk'); return b && pill.contains(b) ? b.dataset.i : null; }
function hotAt(e) { var k = hotKey(e); pill.querySelectorAll('.mh-pk').forEach(function (b) { b.classList.toggle('hot', b.dataset.i === k); }); }
function clearHot() { pill.querySelectorAll('.mh-pk.hot').forEach(function (b) { b.classList.remove('hot'); }); }
function stopHold() { clearInterval(holdT); holdT = 0; }
function pickIt(k) { if (k === 'more') expandPill(); else react(+k); }
pill.addEventListener('pointerdown', function (e) {
  e.stopPropagation(); var b = e.target.closest('.mh-pk'); if (!b) return; e.preventDefault();    
  var k = b.dataset.i; if (k === 'more') { expandPill(); return; }
  b.classList.add('hot'); react(+k); stopHold(); holdT = setInterval(function () { react(+k); }, 550);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { pill.addEventListener(t, function () { stopHold(); if (!picking) clearHot(); }); });
document.addEventListener('pointerdown', function (e) { if (pill.classList.contains('on') && !e.target.closest('.mh-pill') && !e.target.closest('.mh-crab') && !e.target.closest('.mh-knob')) closePill(); }, true);
addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePill(); closeMenu(); } });
function burst(x) {
  var SS = SETS[S.press], Wd2 = Wd, H = Hd, up = S.up, n = RM ? 2 : 5, cap = S.press === 'crab' ? 36 : 60;
  for (var i = 0; i < n; i++) { if (rain.childElementCount > cap) break;
    var Sz = S.press === 'kao' ? 44 : Math.round(rr2(30, 44)), e = document.createElement('div'); e.className = 'mh-p'; e.innerHTML = SS.icon(x, Sz); rain.appendChild(e);
    var x0 = rr2(10, Wd2 - 10 - Sz), drift = rr2(-70, 70), tilt = rr2(8, 26) * (Math.random() < 0.5 ? -1 : 1), dur = rr2(1700, 2500), y0 = up ? H + 10 : -Sz - 10, y1 = up ? -Sz * 2 : H + Sz;
    e.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';
    var kf = (function (x0, y0, y1, Sz) { return function (f, dx, r, sc, op, bl) { return {transform: 'translate(' + (x0 + dx) + 'px,' + (y0 + (y1 - y0) * f) + 'px) rotate(' + r + 'deg) scale(' + sc + ')', opacity: op, filter: 'blur(' + bl + 'px)', offset: f}; }; })(x0, y0, y1, Sz);
    try {
      e.animate([kf(0, 0, 0, 0.6, 0, 0), kf(0.1, drift * 0.15, tilt, 1.12, 1, 0), kf(0.5, drift * 0.55, -tilt * 0.6, 1, 1, 0), kf(0.82, drift * 0.85, tilt * 0.4, 0.9, 1, 0), kf(1, drift, tilt * 0.3, 0.8, 0, Sz * 0.12)],
        {duration: dur, delay: i * 180 + rr2(0, 80), easing: up ? 'cubic-bezier(.4,.3,.5,1)' : 'cubic-bezier(.45,.08,.75,.6)', fill: 'both'}).onfinish = (function (e2) { return function () { e2.remove(); }; })(e);
    } catch (er) { setTimeout((function (e2) { return function () { e2.remove(); }; })(e), 2600); }
  }
}
 
var BIT_WHAT = {'喜欢你': '爱心', '粉粉的': '粉色爱心'};
function whatOf(k, x) {    
  var s = k === 'kao' ? '颜文字' + x : k === 'crab' ? x[1] + '的小螃蟹' : k === 'stamp' ? '「' + x + '」小字章' : (BIT_WHAT[x.t] || x.t);
  return s.slice(0, 40);
}
function pokeWeb(what, n) {
  if (!what || !n) return; n = Math.min(20, n);
  try { fetch('/api/poke/web', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({what: what, n: n})}).catch(function () {}); } catch (e) {}
}
function react(i) {
  var SS = SETS[S.press], list = SS.items(), x = list[i]; if (x == null) return;
  var what = whatOf(S.press, x);
  if (combo && what !== comboWhat) { pokeWeb(comboWhat, combo); combo = 0; }
  comboWhat = what; burst(x); touch(); combo++; clearTimeout(comboT);
  comboT = setTimeout(function () { pokeWeb(comboWhat, combo); combo = 0; comboWhat = ''; bang(); }, 1300);
  var ce = crabEl(); ce.classList.remove('poked'); void ce.offsetWidth; ce.classList.add('poked');
  if (S.carrier === 'branch') { dv += 60; bWake(); } else { P[RN].px -= (Math.random() < 0.5 ? -1 : 1) * 1.4; rWake(); }
  buzz(6);
}
function bang() { var cb = crabBody(); if (!cb.ok) return; var b = el('div', 'mh-bang mh-l'); b.textContent = '！'; b.style.left = (cb.x - 10) + 'px'; b.style.top = (cb.y - 44) + 'px'; app.appendChild(b); setTimeout(function () { b.remove(); }, 1100); }



var gcv = game.querySelector('canvas'), gx = gcv.getContext('2d'), GG = 900;
var G = null, graf2 = 0, glast2 = 0, gBest = 0;
var CRAB_IMG = CRABS.map(function (c) { var im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(crabPose(c, 64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return im; });
function gSize() { var r = app.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); gcv.width = Math.round(r.width * dpr); gcv.height = Math.round(r.height * dpr); gx.setTransform(dpr, 0, 0, dpr, 0, 0); return {w: r.width, h: r.height}; }
function pageChars() {
  var pr = app.getBoundingClientRect(), br = bodyEl.getBoundingClientRect(), cr = cpEl && cpEl.classList.contains('on') ? cpEl.getBoundingClientRect() : null, out = [];
  var y0 = Math.max(br.top, pr.top), y1 = Math.min(br.bottom, cr ? cr.top : br.bottom);
  logEl.querySelectorAll('.msg').forEach(function (b) {
    if (b.closest('.mh-old')) return;
    var bb = b.getBoundingClientRect(); if (!bb.width || bb.bottom < y0 || bb.top > y1) return;
    var fs = parseFloat(getComputedStyle(b).fontSize) || 15, tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) { for (var i = 0; i < n.data.length && out.length < 260; i++) { var ch = n.data[i]; if (!ch.trim()) continue; var rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
      var r = rg.getBoundingClientRect(); if (r.width && r.top > y0 && r.bottom < y1) out.push({ch: ch, x: r.left - pr.left + r.width / 2, y: r.top - pr.top + r.height / 2, sz: fs}); } }
  });
  return out;
}
function cssColor(prop, fb) { var p = el('span'); p.style.cssText = 'position:absolute;visibility:hidden;color:var(' + prop + ',' + fb + ')'; app.appendChild(p); var c = getComputedStyle(p).color; p.remove(); return c || fb; }
function startGame() {
  if (G || !shown) return; closeMenu(); closePill(); if (open) setOpen(false); measure();
  var sz = gSize(), cs = pageChars();
  G = {w: sz.w, h: sz.h, pieces: [], halves: [], dots: [], pops: [], trail: [], stroke: [], score: 0, combo: 0, comboT: 0, over: false, spawn: 1.7, t: 0, flash: 0, prev: null, down: false, pool: cs.map(function (c) { return c.ch; }),
       ink: cssColor('--ink', '#2A2522'), maple: cssColor('--maple', '#B4433A'), veil: 'rgba(0,0,0,0)'};
  var bgc = getComputedStyle(app).backgroundColor; G.veil = /rgba?\(/.test(bgc) && !/,\s*0\)$/.test(bgc) ? bgc.replace(/rgba?\(([^,]+),([^,]+),([^,)]+).*$/, 'rgba($1,$2,$3,.3)') : 'rgba(251,248,242,.18)';
  if (!G.pool.length) G.pool = '欺负小枫'.split('');
  logEl.classList.add('mh-fx', 'mh-shatter');    
  cs.forEach(function (c, i) { G.pieces.push({x: c.x, y: c.y, vx: rr2(-90, 90), vy: -rr2(280, 560), rot: 0, vr: rr2(-3, 3), ch: c.ch, crab: -1, delay: i * 0.014, size: c.sz}); });    
  gq('mh-ghud').style.top = (barB + 6) + 'px';    
  game.classList.add('on'); gq('mh-gover').classList.remove('on'); gq('gsc').textContent = '0'; touch();
  if (!graf2) { glast2 = performance.now(); graf2 = requestAnimationFrame(gStep); }
}
function throwOne() { var w = G.w, h = G.h, isCrab = G.t > 1.5 && Math.random() < 0.16, apex = rr2(0.42, 0.72), x = w * rr2(0.14, 0.86);
  G.pieces.push({x: x, y: h + 30, vx: (w / 2 - x) * 0.28 + rr2(-45, 45), vy: -Math.sqrt(2 * GG * h * apex), rot: rr2(0, 6.28), vr: rr2(-3.4, 3.4),
    ch: isCrab ? '' : G.pool[Math.floor(Math.random() * G.pool.length)], crab: isCrab ? Math.floor(Math.random() * CRAB_IMG.length) : -1, delay: 0, size: 28}); }
function segDist(ax, ay, bx, by, px, py) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l > 0 ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (ax + dx * t), py - (ay + dy * t)); }
function sweep(ax, ay, bx, by) { for (var i = G.pieces.length - 1; i >= 0 && !G.over; i--) { var p = G.pieces[i]; if (p.delay > 0 || p.bonk) continue; var r = p.crab >= 0 ? 22 : p.size * 0.6 + 9;    
  if (segDist(ax, ay, bx, by, p.x, p.y) <= r) cutP(i, Math.atan2(by - ay, bx - ax)); } }
function cutP(i, ang) { var p = G.pieces[i]; G.pieces.splice(i, 1); if (p.crab >= 0) { bonk(p, ang); return; } var nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2), kk = rr2(150, 240);
  [0, 1].forEach(function (sd) { var sg = sd ? 1 : -1; G.halves.push(Object.assign({}, p, {vx: p.vx + nx * kk * sg, vy: p.vy + ny * kk * sg, vr: p.vr + sg * 2.2, cutA: ang - p.rot, side: sd, life: 1.4})); });
  for (var k = 0; k < 7; k++) { var a = rr2(0, 6.28), v = rr2(60, 220); G.dots.push({x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rr2(0.4, 0.8), r: rr2(1.2, 2.8), sq: false}); }
  G.comboT = 0.45; G.combo++; G.score += G.combo; if (G.combo >= 3) G.pops.push({x: p.x, y: p.y - 22, t: 0, txt: '连切 ×' + G.combo}); gq('gsc').textContent = G.score; buzz(4); }
 
function bonk(p, ang) { p.bonk = true; p.crab = 6; p.vx = Math.cos(ang) * 260 + rr2(-40, 40); p.vy = -rr2(260, 360); p.vr = (Math.random() < 0.5 ? -1 : 1) * rr2(7, 11); G.pieces.push(p);
  for (var k = 0; k < 10; k++) { var a = rr2(0, 6.28), v = rr2(60, 200); G.dots.push({x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rr2(0.5, 0.9), r: rr2(1.4, 2.6), sq: true}); }
  G.pops.push({x: p.x, y: p.y - 28, t: 0, txt: '痛！'}); gameOver(); }
function gameOver() { G.over = true; G.flash = 1; gq('gtitle').textContent = Math.random() < 0.5 ? '小枫痛痛T^T' : '谋杀亲夫惹T^T'; var best = gBest; gBest = Math.max(gBest, G.score);
  var ce = crabEl(); ce.classList.remove('poked'); void ce.offsetWidth; ce.classList.add('poked'); setTimeout(bang, 300);
  gq('gres').textContent = G.score + ' 分' + (G.score > best && best > 0 ? '，新纪录' : best > G.score ? '，最好 ' + best : '');
  setTimeout(function () { if (G) gq('mh-gover').classList.add('on'); }, 450); buzz(20); }
function gStep(now) { var rdt = Math.max(0, Math.min(0.05, (now - glast2) / 1000)); glast2 = now; if (!G) { graf2 = 0; return; } var dt = rdt * S.speed; G.t += dt;    
  if (G.flash > 0) G.flash = Math.max(0, G.flash - rdt * 2.5); if (G.comboT > 0) { G.comboT -= rdt; if (G.comboT <= 0) G.combo = 0; }
  var stt = G.stroke; if (!G.over) for (var i = 0; i + 1 < stt.length; i += 2) { var bx = stt[i], by = stt[i + 1]; G.trail.push(bx, by, 0); if (G.prev) sweep(G.prev.x, G.prev.y, bx, by); G.prev = {x: bx, y: by}; }
  stt.length = 0; for (i = 2; i < G.trail.length; i += 3) G.trail[i] += rdt; while (G.trail.length && G.trail[2] > 0.22) G.trail.splice(0, 3);
  G.pieces.forEach(function (p) { if (p.delay > 0) { p.delay -= dt; return; } p.vy += GG * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.size < 28) p.size = Math.min(28, p.size + dt * 40); });
  G.halves.forEach(function (q) { q.vy += GG * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; q.life -= dt; });
  G.dots.forEach(function (d2) { d2.vy += GG * 0.6 * dt; d2.x += d2.vx * dt; d2.y += d2.vy * dt; d2.life -= dt; });
  G.pops.forEach(function (pp) { pp.t += rdt; });
  G.pieces = G.pieces.filter(function (p) { return p.y < G.h + 60 || p.vy < 0; }); G.halves = G.halves.filter(function (q) { return q.life > 0 && q.y < G.h + 80; }); G.dots = G.dots.filter(function (d2) { return d2.life > 0; }); G.pops = G.pops.filter(function (p) { return p.t < 0.9; });
  if (!G.over) { G.spawn -= dt * Math.min(2.2, 1 + G.score * 0.012); if (G.spawn <= 0) { G.spawn = 0.95; var n = 2 + Math.floor(Math.random() * 3); for (i = 0; i < n; i++) throwOne(); } }    
  gPaint(); graf2 = requestAnimationFrame(gStep); }
function gPaint() { var w = G.w, h = G.h; gx.clearRect(0, 0, w, h); gx.fillStyle = G.veil; gx.fillRect(0, 0, w, h);
  var drawP = function (p, cl) { gx.save(); gx.translate(p.x, p.y); gx.rotate(p.rot);
    if (cl) { var R = 40; gx.beginPath(); gx.save(); gx.rotate(cl.cutA); gx.rect(-R, cl.side ? 0 : -R, 2 * R, R); gx.restore(); gx.clip(); }
    if (p.crab >= 0) { var im = CRAB_IMG[p.crab]; if (im.complete) gx.drawImage(im, -25, -25, 50, 50); }
    else { gx.fillStyle = G.ink; gx.font = '600 ' + p.size + 'px -apple-system,"PingFang SC",sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText(p.ch, 0, 1); }
    gx.restore(); };
  G.halves.forEach(function (q) { gx.globalAlpha = Math.max(0, Math.min(1, q.life / 0.6)); drawP(q, q); }); gx.globalAlpha = 1;
  G.pieces.forEach(function (p) { drawP(p, null); });
  G.dots.forEach(function (d2) { gx.globalAlpha = Math.max(0, Math.min(1, d2.life * 2)); if (d2.sq) { gx.fillStyle = '#F7CC4A'; gx.fillRect(d2.x - d2.r, d2.y - d2.r, d2.r * 2, d2.r * 2); } else { gx.fillStyle = G.ink; gx.beginPath(); gx.arc(d2.x, d2.y, d2.r, 0, 6.283); gx.fill(); } });
  var tr = G.trail; gx.strokeStyle = G.maple; gx.lineCap = 'round';
  for (var i = 3; i < tr.length; i += 3) { var k = Math.max(0, 1 - tr[i + 2] / 0.22); gx.globalAlpha = k * 0.9; gx.lineWidth = Math.max(1, 7 * k); gx.beginPath(); gx.moveTo(tr[i - 3], tr[i - 2]); gx.lineTo(tr[i], tr[i + 1]); gx.stroke(); }
  gx.font = '700 14px -apple-system,"PingFang SC",sans-serif'; gx.textAlign = 'center'; gx.fillStyle = G.maple;
  G.pops.forEach(function (pp) { gx.globalAlpha = Math.max(0, 1 - pp.t / 0.9); gx.fillText(pp.txt, pp.x, pp.y - pp.t * 30); });
  gx.globalAlpha = 1; if (G.flash > 0) { gx.globalAlpha = G.flash * 0.3; gx.fillStyle = G.maple; gx.fillRect(0, 0, w, h); gx.globalAlpha = 1; } }
function endGame() { if (!G) return; G = null; game.classList.remove('on'); gq('mh-gover').classList.remove('on'); logEl.classList.remove('mh-shatter'); setTimeout(function () { if (!G) logEl.classList.remove('mh-fx'); }, 600); }    
var gpos = function (e) { var r = gcv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
gcv.addEventListener('pointerdown', function (e) { if (!G || G.over) return; e.preventDefault(); try { gcv.setPointerCapture(e.pointerId); } catch (er) {} G.down = true; G.prev = gpos(e); });
gcv.addEventListener('pointermove', function (e) { if (!G || !G.down) return; var p = gpos(e); G.stroke.push(p.x, p.y); if (G.stroke.length > 64) G.stroke.splice(0, G.stroke.length - 64); });
addEventListener('pointerup', function () { if (G) { G.down = false; G.prev = null; } });
gq('gx').onclick = endGame; gq('gquit').onclick = endGame; gq('gre').onclick = function () { endGame(); setTimeout(startGame, 60); };



/* MIT，见仓库根目录的 LICENSE · 截图默认用 html-to-image（MIT），页面上没有就从 CDN 加载。没有 WebGL 或截不了图时，退成缩小转走。 */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var seeded = function (s) { return function () { return (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }; };
  var H2I = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';

  function loadScript(src) {
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function shoot(el, bg) {
    return (root.htmlToImage ? Promise.resolve() : loadScript(H2I)).then(function () {
      return root.htmlToImage.toPng(el, { pixelRatio: Math.min(2, root.devicePixelRatio || 1), backgroundColor: bg });
    }).then(function (url) { var im = new Image(); im.src = url; return im.decode().then(function () { return im; }); });
  }
  function rgb(c) {
    var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return [.94, .91, .87];
    var v = parseInt(m[1], 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
  }
   
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
  function mul(A, B) {
    var o = new Array(9);
    for (var k = 0; k < 9; k++) { var r = (k / 3 | 0) * 3, c = k % 3; o[k] = A[r] * B[c] + A[r + 1] * B[c + 3] + A[r + 2] * B[c + 6]; }
    return o;
  }

   
  function fold(cols, rows, asp, seed) {
    var rnd = seeded(seed), n = (cols + 1) * (rows + 1), P = new Float32Array(n * 3), Q, uv = new Float32Array(n * 2), tri = [];
    var r, q, i, j, k;
    for (r = 0; r <= rows; r++) for (q = 0; q <= cols; q++) {
      i = r * (cols + 1) + q;
      var rim = q === 0 || q === cols || r === 0 || r === rows;
      var u = (q + (rim ? 0 : (rnd() - .5) * .44)) / cols, v = (r + (rim ? 0 : (rnd() - .5) * .44)) / rows;   
      uv[i * 2] = u; uv[i * 2 + 1] = v; P[i * 3] = u - .5; P[i * 3 + 1] = (v - .5) * asp;
      if (q < cols && r < rows) { var a = i, b = i + 1, c = i + cols + 1, d = c + 1; if (rnd() < .5) tri.push(a, b, d, a, d, c); else tri.push(a, b, c, b, d, c); }
    }
     
    for (k = 0; k < tri.length; k += 3) {
      var A0 = tri[k], B0 = tri[k + 1], C0 = tri[k + 2];
      if ((uv[B0 * 2] - uv[A0 * 2]) * (uv[C0 * 2 + 1] - uv[A0 * 2 + 1]) - (uv[C0 * 2] - uv[A0 * 2]) * (uv[B0 * 2 + 1] - uv[A0 * 2 + 1]) < 0) { tri[k + 1] = C0; tri[k + 2] = B0; }
    }
    Q = P.slice();
     
    var sets = [];
    for (k = 0; k < 7; k++) { var t = rnd() * Math.PI; sets.push({ nx: -Math.sin(t), ny: Math.cos(t), gap: .28 + rnd() * .3, off: rnd(), w: .5 + rnd() * .5 }); }
    function crease(x, y) {
      var best = 0;
      for (var s = 0; s < sets.length; s++) {
        var f = sets[s], p = (x * f.nx + y * f.ny) / f.gap + f.off, d = (p - Math.round(p)) * f.gap;
        best = Math.max(best, Math.exp(-d * d * 520) * f.w);
      }
      return best;
    }
     
    var waves = [];
    for (k = 0; k < 6; k++) { var tw = rnd() * Math.PI * 2, fq = 5 + rnd() * 7; waves.push({ x: Math.cos(tw) * fq, y: Math.sin(tw) * fq, ph: rnd() * Math.PI * 2, w: .4 + rnd() * .6 }); }
    var lift = new Float32Array(n);
    for (i = 0; i < n; i++) {
      var z = 0; for (k = 0; k < waves.length; k++) z += Math.sin(P[i * 3] * waves[k].x + P[i * 3 + 1] * waves[k].y + waves[k].ph) * waves[k].w;
      lift[i] = z / waves.length * 2 + (rnd() - .5) * .4;
    }
     
    var reach = new Float32Array(n); for (i = 0; i < n; i++) reach[i] = .86 + rnd() * .26;
    function dist(a, b) { return Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); }
     
    var seen = new Map(), rods = [], bends = [];
    for (var t3 = 0; t3 < tri.length; t3 += 3) for (k = 0; k < 3; k++) {
      var A = tri[t3 + k], B = tri[t3 + (k + 1) % 3], O = tri[t3 + (k + 2) % 3], key = A < B ? A * n + B : B * n + A, other = seen.get(key);
      if (other === undefined) { seen.set(key, O); rods.push(A, B, dist(A, B)); }
      else bends.push(other, O, dist(other, O), .7 - .62 * crease((P[A * 3] + P[B * 3]) / 2, (P[A * 3 + 1] + P[B * 3 + 1]) / 2));
    }
    function pull(L, stride, k0, back) {
      var m = L.length / stride;
      for (var jj = 0; jj < m; jj++) {
        var e = (back ? m - 1 - jj : jj) * stride, a = L[e] * 3, b = L[e + 1] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz);
        if (d < 1e-7) continue;
        var s = (1 - L[e + 2] / d) * .5 * k0 * (stride === 4 ? L[e + 3] : 1);
        P[a] += dx * s; P[a + 1] += dy * s; P[a + 2] += dz * s; P[b] -= dx * s; P[b + 1] -= dy * s; P[b + 2] -= dz * s;
      }
    }
     
    var gap = .036, far2 = .05, box = new Map(), CX = new Int16Array(n), CY = new Int16Array(n), CZ = new Int16Array(n);
    function cellKey(a, b, c) { return ((a + 64) * 128 + (b + 64)) * 128 + (c + 64); }
    function keepApart() {
      box.clear();
      for (var a = 0; a < n; a++) {
        CX[a] = Math.floor(P[a * 3] / gap); CY[a] = Math.floor(P[a * 3 + 1] / gap); CZ[a] = Math.floor(P[a * 3 + 2] / gap);
        var kk = cellKey(CX[a], CY[a], CZ[a]), list = box.get(kk); if (!list) box.set(kk, list = []); list.push(a);
      }
      for (var p = 0; p < n; p++) for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) for (var oz = -1; oz <= 1; oz++) {
        var cell = box.get(cellKey(CX[p] + ox, CY[p] + oy, CZ[p] + oz)); if (!cell) continue;
        for (var ci = 0; ci < cell.length; ci++) {
          var w = cell[ci]; if (w <= p) continue;
          var du = uv[p * 2] - uv[w * 2], dv = (uv[p * 2 + 1] - uv[w * 2 + 1]) * asp; if (du * du + dv * dv < far2) continue;
          var dx = P[w * 3] - P[p * 3], dy = P[w * 3 + 1] - P[p * 3 + 1], dz = P[w * 3 + 2] - P[p * 3 + 2], d = Math.hypot(dx, dy, dz);
          if (d >= gap || d < 1e-7) continue;
          var s = (gap - d) / d * .5;
          P[p * 3] -= dx * s; P[p * 3 + 1] -= dy * s; P[p * 3 + 2] -= dz * s; P[w * 3] += dx * s; P[w * 3 + 1] += dy * s; P[w * 3 + 2] += dz * s;
        }
      }
    }
    var r1 = .13 * Math.sqrt(asp), steps = 140, shots = [P.slice()];
    for (var st = 1; st <= steps; st++) {
      var tt = st / steps, e = tt * tt * (3 - 2 * tt);
      var ex = .72 + (r1 * .95 - .72) * e, ey = .72 * asp + (r1 * 1.05 - .72 * asp) * e, ez = .6 + (r1 * .85 - .6) * e;
      for (j = 0; j < n * 3; j++) { var vel = clamp((P[j] - Q[j]) * .6, -.02, .02); Q[j] = P[j]; P[j] += vel; }   
      for (i = 0; i < n; i++) P[i * 3 + 2] += lift[i] * .0009 * Math.sin(tt * Math.PI);
      for (var it = 0; it < 10; it++) {
        pull(bends, 4, .3, it & 1);
        for (i = 0; i < n; i++) {
          var dd = Math.hypot(P[i * 3] / ex, P[i * 3 + 1] / ey, P[i * 3 + 2] / ez);
          if (dd > reach[i]) {   
            var kk2 = (1 - reach[i] / dd) * .5; P[i * 3] *= 1 - kk2; P[i * 3 + 1] *= 1 - kk2; P[i * 3 + 2] *= 1 - kk2;
            P[i * 3 + 2] += (lift[i] < 0 ? -1 : 1) * (dd - reach[i]) * .05;
          }
        }
        pull(rods, 3, 1, !(it & 1));
        if (it % 4 === 3) keepApart();
      }
      for (j = 0; j < bends.length; j += 4) { var cur = dist(bends[j], bends[j + 1]); if (cur < bends[j + 2] * .9) bends[j + 2] += (cur - bends[j + 2]) * .18; }   
      if (st % 2 === 0) shots.push(P.slice());
    }
    return { shots: shots, uv: uv, tri: tri, n: n };
  }

   
  var VS = [
    'attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;attribute float aO;',
    'uniform mat3 uM;uniform vec2 uC;uniform float uS;uniform vec2 uV;uniform float uF;',
    'varying vec2 vU;varying vec3 vN;varying vec3 vP;varying float vO;',
    'void main(){vec3 p=uM*aP;float w=(uF-p.z)/uF;vec2 s=uC+p.xy*uS/w;',
    'gl_Position=vec4((s.x/uV.x*2.-1.)*w,(1.-s.y/uV.y*2.)*w,-p.z*.3*w,w);',
    'vU=aU;vN=uM*aN;vP=p*uS;vO=aO;}'
  ].join('\n');
  var FS = [
    '#ifdef GL_OES_standard_derivatives', '#extension GL_OES_standard_derivatives : enable', '#endif',
    'precision mediump float;',
    'uniform sampler2D uT;uniform vec3 uB;uniform float uL;uniform float uH;',
    'varying vec2 vU;varying vec3 vN;varying vec3 vP;varying float vO;',
    'void main(){vec3 n=normalize(vN);',
    '#ifdef GL_OES_standard_derivatives',
    'vec3 f=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(f,n)<0.)f=-f;n=normalize(mix(n,f,uH));',   
    '#endif',
    'vec3 c;if(gl_FrontFacing){c=texture2D(uT,vU).rgb;}else{c=uB;n=-n;}',
    'float d=max(dot(n,normalize(vec3(-.42,-.62,.66))),0.);',
    'float g=fract(sin(dot(floor(vU*vec2(620.,1100.)),vec2(12.9898,78.233)))*43758.5453);',   
    'vec3 lit=c*(.5+.74*d)*vO*(1.-.05*g);',
    'gl_FragColor=vec4(mix(c,lit,uL),1.);}'
  ].join('\n');

  function makeGL(cv) {
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    gl.getExtension('OES_standard_derivatives');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    return { gl: gl, pr: pr };
  }

   
  function simple(el, reduced) {
    var a = el.animate(reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'scale(.15) rotate(220deg)', opacity: 0 }],
      { duration: reduced ? 220 : 700, easing: 'cubic-bezier(.5,0,.75,0)' });
    return a.finished.then(function () {});
  }

  

  function crumple(el, opts) {
    opts = opts || {};
    var host = opts.host || el.parentElement || document.body;
    var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return simple(el, true);
    var bg = opts.background || (function () { var c = getComputedStyle(el).backgroundColor; return c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent' ? c : '#ffffff'; })();
    var got = opts.image ? Promise.resolve(opts.image) : shoot(el, bg);
    return got.then(function (img) { return run(el, host, img, opts); }).catch(function (err) {
      if (root.console) console.warn('paper-crumple: 退成简单的缩小转走', err);
      el.style.visibility = '';
      return simple(el, false);
    });
  }

  function run(el, host, img, opts) {
    var hr = host.getBoundingClientRect(), er = el.getBoundingClientRect(), W0 = hr.width, H0 = hr.height, dpr = Math.min(2, root.devicePixelRatio || 1);
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;left:' + hr.left + 'px;top:' + hr.top + 'px;width:' + W0 + 'px;height:' + H0 + 'px;z-index:2147483000;touch-action:none;cursor:grab';
    cv.width = Math.round(W0 * dpr); cv.height = Math.round(H0 * dpr);
    var ctx = makeGL(cv); if (!ctx) throw new Error('没有 WebGL');
    var gl = ctx.gl, pr = ctx.pr;
    var R0 = { x: er.left - hr.left, y: er.top - hr.top, w: er.width, h: er.height }, asp = R0.h / R0.w, cols = 12, rows = Math.max(12, Math.round(cols * asp)), S = R0.w;
    var paper = fold(cols, rows, asp, (Math.random() * 1e9) | 0), shots = paper.shots, uv = paper.uv, tri = paper.tri, n = paper.n;
    var X = Float32Array.from(shots[0]), N = new Float32Array(n * 3), O = new Float32Array(n).fill(1);
    var dur = opts.duration || 1000, waitMs = opts.wait == null ? 1800 : opts.wait, F = 3.5;
    var floor = function () { var f = typeof opts.floor === 'function' ? opts.floor() : opts.floor; return f == null ? H0 : f; };

    function buf(data, size, name, dynamic) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b;
    }
    var bP = buf(X, 3, 'aP', true), bN = buf(N, 3, 'aN', true), bO = buf(O, 1, 'aO', true); buf(uv, 2, 'aU', false);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tri), gl.STATIC_DRAW);
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    var U = {}; ['uM', 'uC', 'uS', 'uV', 'uF', 'uT', 'uB', 'uL', 'uH'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1f(U.uS, S); gl.uniform2f(U.uV, W0, H0); gl.uniform1f(U.uF, F); gl.uniform1i(U.uT, 0);
    var bc = rgb(opts.backColor || '#F0E9DD'); gl.uniform3f(U.uB, bc[0], bc[1], bc[2]);
    gl.uniform1f(U.uH, opts.sharpness == null ? .55 : clamp(opts.sharpness, 0, 1));
    gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.frontFace(gl.CW); gl.clearColor(0, 0, 0, 0);

     
    function shade(deep) {
      var i, k; N.fill(0);
      for (k = 0; k < tri.length; k += 3) {
        var a = tri[k] * 3, b = tri[k + 1] * 3, c = tri[k + 2] * 3;
        var ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
      }
      var cx = 0, cy = 0, cz = 0, rm = 1e-6;
      for (i = 0; i < n; i++) { cx += X[i * 3]; cy += X[i * 3 + 1]; cz += X[i * 3 + 2]; }
      cx /= n; cy /= n; cz /= n;
      for (i = 0; i < n; i++) rm = Math.max(rm, Math.hypot(X[i * 3] - cx, X[i * 3 + 1] - cy, X[i * 3 + 2] - cz));
      for (i = 0; i < n; i++) {
        var r = Math.hypot(X[i * 3] - cx, X[i * 3 + 1] - cy, X[i * 3 + 2] - cz) / rm, s = clamp((r - .3) / .7, 0, 1);
        O[i] = 1 - deep * (1 - (.5 + .5 * s * s * (3 - 2 * s)));
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, X);
      gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferSubData(gl.ARRAY_BUFFER, 0, N);
      gl.bindBuffer(gl.ARRAY_BUFFER, bO); gl.bufferSubData(gl.ARRAY_BUFFER, 0, O);
    }
    function draw(M, cx, cy, lit) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(U.uM, false, [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]]);
      gl.uniform2f(U.uC, cx, cy); gl.uniform1f(U.uL, lit);
      gl.drawElements(gl.TRIANGLES, tri.length, gl.UNSIGNED_SHORT, 0);
    }

    return new Promise(function (resolve) {
      var phase = 'crumple', t0 = 0, last = 0, sx = R0.x + R0.w / 2, sy = R0.y + R0.h / 2, vx = 0, vy = 0, R = 60, M = [1, 0, 0, 0, 1, 0, 0, 0, 1], waited = 0, still = 0, grab = null, raf = 0;
      function setShape(f) {
        var fr = clamp(f, 0, 1) * (shots.length - 1), lo = Math.floor(fr), hi = Math.min(lo + 1, shots.length - 1), m = fr - lo, A = shots[lo], B = shots[hi];
        for (var i = 0; i < X.length; i++) X[i] = A[i] + (B[i] - A[i]) * m;
      }
       
      function toBall() {
        var ox = 0, oy = 0, oz = 0, rm = 0, i;
        for (i = 0; i < n; i++) { ox += X[i * 3]; oy += X[i * 3 + 1]; oz += X[i * 3 + 2]; }
        ox /= n; oy /= n; oz /= n;
        for (i = 0; i < n; i++) { X[i * 3] -= ox; X[i * 3 + 1] -= oy; X[i * 3 + 2] -= oz; rm = Math.max(rm, Math.hypot(X[i * 3], X[i * 3 + 1], X[i * 3 + 2])); }
        sx += (M[0] * ox + M[1] * oy + M[2] * oz) * S; sy += (M[3] * ox + M[4] * oy + M[5] * oz) * S; R = rm * S * .86;
        shade(1);
      }
      function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      function down(e) {
        if (phase === 'crumple' || phase === 'fade') return;
        var p = pt(e); if (Math.hypot(p.x - sx, p.y - sy) > R * 1.5) return;
        e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        grab = { dx: sx - p.x, dy: sy - p.y, t: performance.now() }; phase = 'held'; vx = vy = 0; cv.style.cursor = 'grabbing';
      }
      function move(e) {
        if (!grab) return;
        var p = pt(e), now = performance.now(), dt = Math.max(.008, (now - grab.t) / 1000), nx = p.x + grab.dx, ny = p.y + grab.dy;
        vx = vx * .5 + ((nx - sx) / dt) * .5; vy = vy * .5 + ((ny - sy) / dt) * .5;
        M = mul(mul(rotZ((nx - sx) / R), rotX(-(ny - sy) / R * .6)), M);   
        sx = nx; sy = ny; grab.t = now;
      }
      function up() {
        if (!grab) return; grab = null; cv.style.cursor = 'grab';
        var sp = Math.hypot(vx, vy); if (sp > 2600) { vx *= 2600 / sp; vy *= 2600 / sp; }
        phase = 'fly';
      }
      cv.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);

      function frame(now) {
        var dt = Math.max(0, Math.min(.033, (now - last) / 1000)); last = now;
        if (phase === 'crumple') {
          var k = Math.min(1, (now - t0) / dur), e = k * k * (3 - 2 * k);   
          setShape(e); shade(e * e); M = mul(rotZ(e * .4), rotX(e * .3)); draw(M, sx, sy, clamp(e / .3, 0, 1));
          if (k >= 1) { toBall(); phase = 'wait'; }
        } else {
          var show = M;
          if (phase === 'wait') {   
            waited += dt * 1000; sy += Math.sin(now / 170) * .35; show = mul(rotY(Math.sin(now / 420) * .18), M);
            if (waited > waitMs) { phase = 'fly'; vx = (Math.random() - .5) * 180; vy = -80; }
          } else if (phase === 'fly' || phase === 'fade') {
            vy += 2300 * dt; sx += vx * dt; sy += vy * dt;
            var fl = floor() - R;
            if (sy > fl) { sy = fl; if (vy > 0) { vy = -vy * .46; vx *= .84; if (Math.abs(vy) < 90) vy = 0; } }   
            if (sx < R) { sx = R; vx = -vx * .55; } if (sx > W0 - R) { sx = W0 - R; vx = -vx * .55; } if (sy < R) { sy = R; vy = Math.abs(vy) * .5; }
            var ground = sy >= fl - .5 && vy === 0;
            if (ground) { vx *= Math.pow(.3, dt); still += dt; } else still = 0;
            M = mul(mul(rotZ(vx * dt / R), rotX(-vy * dt / R * .35)), M); show = M;   
            if (phase === 'fly' && (still > .45 || (ground && Math.abs(vx) < 10))) {
              phase = 'fade'; cv.style.transition = 'opacity .9s ease'; cv.style.opacity = '0'; setTimeout(done, 950);
            }
          }
          draw(show, sx, sy, 1);
        }
        raf = requestAnimationFrame(frame);
      }
      function done() {
        cancelAnimationFrame(raf);
        cv.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move); root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', up);
        var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        cv.remove(); el.style.visibility = vis; resolve();
      }
      var vis = el.style.visibility;
      document.body.appendChild(cv); shade(0); draw(M, sx, sy, 0);
      requestAnimationFrame(function () { el.style.visibility = 'hidden'; t0 = last = performance.now(); raf = requestAnimationFrame(frame); });   
    });
  }

  root.PaperCrumple = { crumple: crumple };
})(window);
var h2cP = null;
function loadH2C() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  if (h2cP) return h2cP;
  h2cP = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = './html2canvas.min.js';
    s.onload = function () { window.html2canvas ? ok(window.html2canvas) : no(new Error('脚本空的')); }; s.onerror = function () { h2cP = null; no(new Error('拉不到')); };
    setTimeout(function () { if (!window.html2canvas) { h2cP = null; no(new Error('拉太久')); } }, 15000); document.head.appendChild(s); });
  return h2cP;
}
 
var COLRE = /color\(\s*srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s*(?:\/\s*([\d.eE+-]+%?)\s*)?\)/g;
var to255 = function (x) { return Math.max(0, Math.min(255, Math.round(parseFloat(x) * 255))); };
function fixColor(v) { return v.replace(COLRE, function (_, r, g, b, a) { var bd = to255(r) + ', ' + to255(g) + ', ' + to255(b); if (a == null || a === '') return 'rgb(' + bd + ')'; return 'rgba(' + bd + ', ' + (/%$/.test(a) ? parseFloat(a) / 100 : parseFloat(a)) + ')'; }); }
function copyStyles(s, dst) {
  var cs = getComputedStyle(s), sty = dst.style;
  for (var i = 0; i < cs.length; i++) { var k = cs[i], v = cs.getPropertyValue(k); if (!v) continue; if (v.indexOf('color(') >= 0) v = fixColor(v); if (/okl(ab|ch)\(|lab\(|lch\(/.test(v)) continue; try { sty.setProperty(k, v); } catch (e) {} }
  sty.setProperty('transition', 'none'); sty.setProperty('animation', 'none');
  

  if (s.hasAttribute && s.hasAttribute('data-bed') && root.hasAttribute('data-nativebed')) {
    ['data-bed', 'data-nogl', 'data-bed-nogl'].forEach(function (a) { dst.removeAttribute(a); });
    var day = root.getAttribute('data-glasstone') === 'light';
    sty.setProperty('background', day ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.13)');
    sty.setProperty('box-shadow', day ? '0 1px 2px rgba(0,0,0,0.06), inset 0 0 0 0.5px rgba(255,255,255,0.9)' : 'inset 0 0 0 0.5px rgba(255,255,255,0.22)');
  }
  for (var j = 0; j < s.children.length && j < dst.children.length; j++) copyStyles(s.children[j], dst.children[j]);
}
function pageBg() { var c = getComputedStyle(app).backgroundColor; if (!c || /rgba\([^)]*,\s*0\)$/.test(c) || c === 'transparent') return getComputedStyle(document.body).backgroundColor || '#f4f1ec'; return fixColor(c); }
 
function snapshot(olds) {
  var ar = app.getBoundingClientRect(), br = bodyEl.getBoundingClientRect(), cr = cpEl && cpEl.classList.contains('on') ? cpEl.getBoundingClientRect() : null;
  var y0 = br.top, y1 = Math.min(br.bottom, cr ? cr.top + 8 : br.bottom);
   
  var night = root.getAttribute('data-skin') === 'liquid' && root.getAttribute('data-glasstone') !== 'light';
  var R0 = {x: br.left - ar.left, y: y0 - ar.top, w: br.width, h: Math.max(60, y1 - y0)}, bg = night ? 'rgb(24,29,37)' : pageBg();
  var wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;left:-30000px;top:0;z-index:-1;overflow:hidden;pointer-events:none;width:' + R0.w + 'px;height:' + R0.h + 'px;background:' + bg + ';';
  var any = 0;
  olds.forEach(function (e) {
    if (!e.isConnected) return; var r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < y0 || r.top > y1) return;
    var c = e.cloneNode(true); copyStyles(e, c);
    c.style.setProperty('position', 'absolute'); c.style.setProperty('left', (r.left - br.left) + 'px'); c.style.setProperty('top', (r.top - y0) + 'px');
    c.style.setProperty('right', 'auto'); c.style.setProperty('bottom', 'auto'); c.style.setProperty('margin', '0'); c.style.setProperty('transform', 'none');
    c.style.setProperty('width', r.width + 'px'); c.style.setProperty('height', r.height + 'px'); c.style.setProperty('box-sizing', 'border-box');
    c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
    wrap.appendChild(c); any++;
  });
  if (!any) return Promise.resolve(null);
  document.body.appendChild(wrap);
  return loadH2C().then(function (h2c) {
    return h2c(wrap, {backgroundColor: bg, scale: Math.min(2, window.devicePixelRatio || 1), logging: false, useCORS: true,
      ignoreElements: function (x) { return x.parentNode === document.body && x !== wrap && x.tagName !== 'STYLE' && x.tagName !== 'LINK'; }});    
  }).then(function (cv) { wrap.remove(); return {cv: cv, R0: R0}; }, function (e) { wrap.remove(); throw e; });
}
var segOld = [], hint = null, cbusy = false, hintMo = null;
function markOld() {    
  if (hint && hint.parentNode) hint.remove();
  segOld = [].slice.call(logEl.children).filter(function (e) { return e !== hint && !e.classList.contains('mh-prevhint') && !e.hasAttribute('data-bed-spacer'); });
  hint = document.createElement('div'); hint.className = 'mh-prevhint pending'; hint.textContent = '点一下，看上一轮';
  logEl.appendChild(hint);    
  watchLog();
}
function hideOld() { segOld.forEach(function (e) { if (e.isConnected && !e.classList.contains('mh-old')) { e.classList.remove('mh-was'); e.classList.add('mh-old'); } }); }
function showHint() { if (hint && hint.isConnected) hint.classList.remove('pending'); cbusy = false; }
function watchLog() {    
  if (hintMo) return;
  hintMo = new MutationObserver(function (ms) {
    if (!hint || !hint.isConnected) { hintMo.disconnect(); hintMo = null; segOld = []; hint = null; return; }
    ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {
      if (n.nodeType !== 1 || n === hint || n.classList.contains('mh-old')) return;
      if (n.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING) { segOld.push(n); if (!hint.classList.contains('pending')) n.classList.add('mh-old'); }
    }); });
  });
  hintMo.observe(logEl, {childList: true});
}
logEl.addEventListener('click', function (e) {
  var h = e.target.closest && e.target.closest('.mh-prevhint'); if (!h || h !== hint) return;
  var hr = h.getBoundingClientRect(), keepY = hr.top;
  segOld.forEach(function (x) { if (x.classList.contains('mh-old')) { x.classList.remove('mh-old'); x.classList.add('mh-was'); } });
  var last = null; for (var i = segOld.length - 1; i >= 0; i--) { if (segOld[i].isConnected && segOld[i].getClientRects().length) { last = segOld[i]; break; } }
  h.remove(); hint = null; segOld = []; if (hintMo) { hintMo.disconnect(); hintMo = null; }
  if (last) bodyEl.scrollTop += last.getBoundingClientRect().bottom - keepY;    
});
function cleared() { hideOld(); showHint(); }
function fadeFallback(olds) {
  if (RM) { cleared(); return; }
  olds.forEach(function (e) { if (e.isConnected) { e.style.transition = 'opacity .4s ease'; e.style.opacity = '0'; } });
  setTimeout(function () { olds.forEach(function (e) { e.style.transition = ''; e.style.opacity = ''; }); cleared(); }, 420);
}
function crumpleSeg() {
  markOld();
  var olds = segOld.slice();
  if (!shown || !S.paper || RM) { cleared(); return; }
  if (cbusy) { cleared(); return; }
  cbusy = true;
  setTimeout(function () {    
    snapshot(olds).then(function (snap) {
      if (!snap) { cleared(); return; }
      throwPaper(snap);
    }).catch(function (e) { console.warn('[maple] 纸团退成淡出', e); fadeFallback(olds); });
  }, 260);
}
function throwPaper(snap) {
   
  var cr0 = cpEl && cpEl.classList.contains('on') ? cpEl.getBoundingClientRect() : null, ar0 = app.getBoundingClientRect();
  var T0 = barB, F0 = cr0 ? cr0.top - ar0.top : Hd - 90, H0 = Math.max(120, Math.round(F0 - T0 + 6));
  var band = el('div', 'mh-l'); band.style.cssText = 'position:absolute;left:0;top:' + T0 + 'px;width:100%;height:' + H0 + 'px;pointer-events:none';
  var pic = snap.cv; pic.className = 'mh-l';
  pic.style.cssText = 'position:absolute;z-index:14;pointer-events:none;left:' + snap.R0.x + 'px;top:' + snap.R0.y + 'px;width:' + snap.R0.w + 'px;height:' + snap.R0.h + 'px';
  app.appendChild(band); app.appendChild(pic); hideOld();    
  var bye = function () { band.remove(); pic.remove(); showHint(); };
  PaperCrumple.crumple(pic, {image: snap.cv, host: band, backColor: '#F0E9DD',
    floor: function () { var r2 = cpEl && cpEl.classList.contains('on') ? cpEl.getBoundingClientRect() : null; return (r2 ? r2.top - app.getBoundingClientRect().top : F0) - T0; }
  }).then(bye, bye);
}
 
(function wrapNewSeg() {
  if (typeof CHAT === 'undefined' || !CHAT || typeof CHAT.newSeg !== 'function' || CHAT.newSeg.__mh) return;
  var orig = CHAT.newSeg;
  var w = function (slot) { var r = orig.apply(CHAT, arguments); if (!slot) { try { crumpleSeg(); } catch (e) { console.warn('[maple] 纸团', e); } } return r; };
  w.__mh = true; w.__orig = orig;
  CHAT.newSeg = w;
})();



 
var LEAF_D = 'M383.8 351.7c2.5-2.5 105.2-92.4 105.2-92.4l-17.5-7.5c-10-4.9-7.4-11.5-5-17.4 2.4-7.6 20.1-67.3 20.1-67.3s-47.7 10-57.7 12.5c-7.5 2.4-10-2.5-12.5-7.5s-15-32.4-15-32.4-52.6 59.9-55.1 62.3c-10 7.5-20.1 0-17.6-10 0-10 27.6-129.6 27.6-129.6s-30.1 17.4-40.1 22.4c-7.5 5-12.6 5-17.6-5C293.5 72.3 255.9 0 255.9 0s-37.5 72.3-42.5 79.8c-5 10-10 10-17.6 5-10-5-40.1-22.4-40.1-22.4S183.3 182 183.3 192c2.5 10-7.5 17.5-17.6 10-2.5-2.5-55.1-62.3-55.1-62.3S98.1 167 95.6 172s-5 9.9-12.5 7.5C73 177 25.4 167 25.4 167s17.6 59.7 20.1 67.3c2.4 6 5 12.5-5 17.4L23 259.3s102.6 89.9 105.2 92.4c5.1 5 10 7.5 5.1 22.5-5.1 15-10.1 35.1-10.1 35.1s95.2-20.1 105.3-22.6c8.7-.9 18.3 2.5 18.3 12.5S241 512 241 512h30s-5.8-102.7-5.8-112.8 9.5-13.4 18.4-12.5c10 2.5 105.2 22.6 105.2 22.6s-5-20.1-10-35.1 0-17.5 5-22.5z';
var leafBtn = null;
if (mebtn) {
  leafBtn = el('span', 'mh-leafbtn', '<svg viewBox="0 0 512 512" aria-hidden="true"><path d="' + LEAF_D + '"/></svg><i class="mh-dot"></i>');
  leafBtn.setAttribute('role', 'button'); leafBtn.setAttribute('aria-label', '头顶的枫枝'); leafBtn.style.display = 'none';
  mebtn.appendChild(leafBtn);
  leafBtn.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); setOn(!S.on); if (S.on) touch(); });
}
var pit = null, pgrid = document.getElementById('plusgrid');
if (pgrid) {
  pit = el('button', 'pit', '<span class="ic"><svg class="i" viewBox="0 0 512 512" style="fill:currentColor;stroke:none"><path d="' + LEAF_D + '"/></svg></span>头顶的枫枝');
  pit.type = 'button'; pit.id = 'mhpit'; pit.style.display = 'none';
  pgrid.appendChild(pit);    
  pit.addEventListener('click', function () { var x = document.getElementById('plusclose'); if (x) x.click(); setTimeout(function () { setOn(!S.on); }, 120); });
}
function nativeTop() { return root.hasAttribute('data-nativetop') && root.getAttribute('data-skin') === 'liquid'; }
 
var LEAFNB = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.huanleaf;
var lastLeaf = '', lastNB = '';
function paintLeaf() {    
  if (!leafBtn) return;
  if (LEAFNB) { var nb = JSON.stringify({show: shown && nativeTop(), on: S.on, dot: !S.on && unreadTotal() > 0}); if (nb !== lastNB) { lastNB = nb; try { LEAFNB.postMessage(JSON.parse(nb)); } catch (e) {} } }
  var vis = shown && !nativeTop(), sig = (vis ? 1 : 0) + '|' + (S.on ? 1 : 0) + '|' + (!S.on && unreadTotal() ? 1 : 0);
  if (sig === lastLeaf) return; lastLeaf = sig;
  var disp = vis ? '' : 'none'; if (leafBtn.style.display !== disp) leafBtn.style.display = disp;
  leafBtn.classList.toggle('on', S.on); leafBtn.classList.toggle('dot', !S.on && unreadTotal() > 0);
  leafBtn.setAttribute('aria-pressed', S.on ? 'true' : 'false');
}
function paintPit() { if (!pit) return; var disp = nativeTop() && !LEAFNB ? '' : 'none'; if (pit.style.display !== disp) pit.style.display = disp; pit.classList.toggle('mh-on', S.on); }

 
var shown = false, everShown = false;
function syncShown() {
  var want = pchat.classList.contains('on');
  if (want !== shown) {
    shown = want;
    app.classList.toggle('mh-hide', !want);
    if (!want) { closePill(); closeMenu(); if (open) { open = false; row.classList.remove('on'); } fh = fv = 0; fold.style.height = '0px'; endGame(); }
    else { measure(); drawSig = ''; if (!everShown) { everShown = true; if (treeShown && mode === 'gone') setTimeout(arrive, 700); } fetchUnread(true); wake(); }
  }
  paintLeaf(); paintPit();
}
app.classList.add('mh-hide');
new MutationObserver(syncShown).observe(pchat, {attributes: true, attributeFilter: ['class']});
new MutationObserver(function () { paintLeaf(); paintPit(); }).observe(root, {attributes: true, attributeFilter: ['data-skin', 'data-nativetop']});
addEventListener('resize', function () { measure(); drawSig = ''; wake(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden && shown) { fetchUnread(); wake(); } });
setInterval(function () { if (shown && !document.hidden) { var b0 = barB, w0 = Wd; measure(); if (b0 !== barB || w0 !== Wd) { drawSig = ''; wake(); } } }, 1000);    
setInterval(function () { if (shown && !document.hidden) fetchUnread(); }, 60000);
if (hasPREF() && typeof PREF.onload === 'function') {
  PREF.onload(function () {    
    var n = loadPrefs(), vChanged = n.variant !== S.variant, sChanged = n.season !== S.season;
    S = n; if (vChanged) render(); if (sChanged) { autumnTo = S.season; if (!sraf) { slast = performance.now(); sraf = requestAnimationFrame(seasonStep); } }
    reconcile(); if (menu) rebuildMenu();
  });
}
 
var VISIT = {spacepage: 'space', tripspage: 'trip', letterpage: 'letter', benzipage: 'book', journalpage: 'book', readpage: 'read', lhpage: 'read', callspage: 'call'};
function visited(src) {
  postSeen({src: src});
  var nb = UNREAD.length; UNREAD = UNREAD.filter(function (m) { return m.src !== src; });
  if (UNREAD.length !== nb) { uTotal = Math.max(UNREAD.length, uTotal - (nb - UNREAD.length)); refreshCount(); if (menu === 'unread') rebuildMenu(); }
}
Object.keys(VISIT).forEach(function (id) {
  var p = document.getElementById(id); if (!p) return;
  var was = p.classList.contains('on');
  new MutationObserver(function () { var on = p.classList.contains('on'); if (on && !was) visited(VISIT[id]); was = on; }).observe(p, {attributes: true, attributeFilter: ['class']});
});
var roomWas = false;
function roomCheck() { var r = shown && inRoom(); if (r && !roomWas) visited('room'); roomWas = r; }
if (typeof CHAT !== 'undefined' && CHAT && typeof CHAT.on === 'function') { try { CHAT.on(function (type) { if (type === 'room') setTimeout(roomCheck, 0); }); } catch (e) {} }
new MutationObserver(roomCheck).observe(pchat, {attributes: true, attributeFilter: ['class']});
 
if (typeof CHAT !== 'undefined' && CHAT && typeof CHAT.on === 'function') {
  try { CHAT.on(function (type, ev) { if (type === 'play') API.onEvent(Object.assign({}, ev || {}, {type: 'play'})); }); } catch (e) {}
}
var playN = null, playAt = 0;
var API = {
  play: function (kind) {
    kind = kind || 'slice';
    if (!pchat.classList.contains('on') && typeof window.huanGo === 'function') { try { window.huanGo('chat'); } catch (e) {} }
    setTimeout(function () { if (kind === 'pelt') openPill(false); else startGame(); }, pchat.classList.contains('on') ? 0 : 400);
    return true;
  },
  onEvent: function (ev) {
    if (!ev || ev.type !== 'play' || G) return false;
    if (ev.n != null && ev.n === playN && Date.now() - playAt < 30000) return false;    
    playN = ev.n; playAt = Date.now();
    var k = ev.kind || ev.game || 'slice';
    setTimeout(function () { API.play(k); }, 900);    
    return true;
  },
  unreadRefresh: function () { fetchUnread(true); }
};
window.MapleHead = API;
syncShown();
reconcile();
drawTree();
})();
