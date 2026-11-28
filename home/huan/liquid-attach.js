

(function () {
  'use strict';
  var root = document.documentElement;
  

  var OFF = true;
  try {
    var _q = new URLSearchParams(location.search).get('noglass');
    if (_q === '0') { localStorage.setItem('huan.noglass', '0'); }
    else if (_q !== null) { localStorage.setItem('huan.noglass', '1'); }
    

    

    if (_q === null) { try { localStorage.removeItem('huan.noglass'); } catch (e2) {} }
    OFF = (_q !== null && _q !== '0');
  } catch (e) {}
   
  

  var WALL = { dark: './huan/wall.png', light: './huan/wall2.png' };

  

  window.liquidSetWall = function (which, url) {
    if (which === 'sync') {
      if (url) WALL.light = WALL.dark;           
      return window.liquidRepaintWall && window.liquidRepaintWall();
    }
    if (url) WALL[which] = url;
    else WALL[which] = (which === 'dark' ? './huan/wall.png' : './huan/wall2.png');
    return window.liquidRepaintWall && window.liquidRepaintWall();
  };

  

  var GLASS = [
    '.tile', '.card', '.stub', '.note', '.hb', '.dcard', '.nwdoor',
    '.silkcard', '.meme', '.codoor', '.sf-desk', '.sf-out',
    

    '#healthpage .h4 > .c'
  ].join(',');
  

  

  

  

  

  var THICK = { '.msg.me': 0.16 };
  

  var BLUR = { '.msg': 0.05 };
  var NOSHADOW = ['.msg'].join(',');
   
  var BEADS = ['#liqbead'].join(',');
  

  

  var FROST_GL = [].join(',');
  

  var FROST_CSS = ['.top', '.composer', '.drawer', '.sub', '.sheet', '.popmenu', 'nav.tabbar'].join(',');
  

  

  

  

  var FROST_MAT = ['#app > .top', '.sub.on .top', '.sub[data-liqout] .top', '.composer', 'nav.tabbar',
                   '.drawer', '.sheet', '.popmenu', '.sub.on', '.sub[data-liqout]', '.toolcard'].join(',');
  

  var FROST_BLUR = ['#app > .top', '.composer', 'nav.tabbar',
                    '.drawer', '.sheet', '.popmenu', '.sub.on', '.sub[data-liqout]', '.toolcard'].join(',');
  var FROST_LIVE = FROST_MAT;

  function on() { return root.getAttribute('data-skin') === 'liquid'; }
  

  function frostSel(pfx, suffix, list) {
    return (list || FROST_MAT).split(',').map(function (s) {
      return pfx + ' ' + s + (suffix ? ' ' + suffix : '');
    }).join(',');
  }
  function tone() { return root.getAttribute('data-glasstone') === 'light' ? 'light' : 'dark'; }

  

  var MODE = 'full';
  try {
    var _m = new URLSearchParams(location.search).get('glass');
    if (_m) { localStorage.setItem('huan.glassmode', _m); }
    MODE = localStorage.getItem('huan.glassmode') || 'full';
  } catch (e) {}
  if (MODE !== 'css' && MODE !== 'marks') MODE = 'full';

  function chip(cur) {
    if (document.getElementById('liqmode')) return;
    var box = document.createElement('div');
    box.id = 'liqmode';
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;display:flex;gap:4px;' +
      'background:rgba(16,21,29,.86);border-radius:999px;padding:4px;' +
      'font:11px/1 system-ui,-apple-system,"PingFang SC",sans-serif;' +
      'box-shadow:0 10px 26px -14px rgba(0,0,0,.8)';
    [['off','关'], ['css','CSS'], ['marks','标记'], ['full','全']].forEach(function (o) {
      var b = document.createElement('button');
      b.textContent = o[1];
      b.style.cssText = 'border:0;cursor:pointer;border-radius:999px;padding:5px 9px;font:inherit;' +
        (o[0] === cur ? 'background:#fff;color:#12161d' : 'background:transparent;color:rgba(255,255,255,.7)');
      b.onclick = function () {
        try {
          if (o[0] === 'off') { localStorage.setItem('huan.noglass', '1'); }
          else { localStorage.setItem('huan.noglass', '0'); localStorage.setItem('huan.glassmode', o[0]); }
        } catch (e) {}
        location.href = location.pathname;
      };
      box.appendChild(b);
    });
    

    var out = document.createElement('i');
    out.style.cssText = 'align-self:center;padding:0 8px 0 4px;font-style:normal;' +
      'color:rgba(255,255,255,.62);font-variant-numeric:tabular-nums';
    out.textContent = '—';
    box.appendChild(out);
    document.body.appendChild(box);
    (function () {
      var last = performance.now(), acc = [], n = 0;
      (function tick(now) {
        var d = now - last; last = now;
        acc.push(d); if (acc.length > 60) acc.shift();
        if (++n % 30 === 0) {
          var s = acc.slice().sort(function (a, b) { return a - b; });
          out.textContent = s[s.length >> 1].toFixed(1) + ' / ' + s[s.length - 1].toFixed(0) + 'ms';
        }
        requestAnimationFrame(tick);
      })(last);
    })();
  }
  

  var _BAR = false;
  try { _BAR = new URLSearchParams(location.search).get('glassbar') === '1'; } catch (e) {}
  if (_BAR) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { chip(OFF ? 'off' : MODE); });
    } else chip(OFF ? 'off' : MODE);
  }
  if (OFF) {
    console.warn('[liquid] 已按 noglass 跳过整张皮 —— 这是对照用的那一次。左下角能开回来。');
    window.liquidSkin = { off: true };
    return;
  }

  

  var css = document.createElement('style');
  css.id = 'liquid-skin-slim';
  var L = ':root[data-skin="liquid"]';
  var W = ':root[data-skin="liquid"][data-glasstone="light"]';
  var D = ':root[data-skin="liquid"]:not([data-glasstone="light"])';
  var G = ':root[data-skin="liquid"][data-liqgl="1"]';   
  css.textContent = [
     
    

    ':root[data-skin="liquid"][data-liqgl="1"] .wallbg{display:none}',

    

    D + '{--ink:#ffffff;--sub:rgba(255,255,255,.74);--hint:rgba(255,255,255,.52);' +
        '--line:rgba(255,255,255,.14);' +
        '--card:rgba(12,17,24,.38);--card2:rgba(12,17,24,.24);' +
        '--maple:rgba(255,255,255,.76);--maple-soft:rgba(255,255,255,.14);--on-maple:#12161d;' +
        '--thread:rgba(255,255,255,.22);--cast:0,0,0}',
    W + '{--ink:#16191c;--sub:rgba(22,25,28,.72);--hint:rgba(22,25,28,.5);' +
        '--line:rgba(22,25,28,.12);' +
        '--card:rgba(255,255,255,.34);--card2:rgba(255,255,255,.20);' +
        '--maple:rgba(26,30,36,.62);--maple-soft:rgba(22,25,28,.09);--on-maple:#ffffff;' +
        '--thread:rgba(22,25,28,.2);--cast:120,124,130}',
    

     
    L + ' #healthpage .tide .ln, ' + L + ' #healthsubpage .ln{stroke-width:1.3}',
    L + ' #healthpage .tide .ar{opacity:.07}',
    L + ' .mini polyline, ' + L + ' .mini .ln{stroke-width:1.3}',
    L + ' .acts svg, ' + L + ' .hacts svg{stroke-width:1.55}',
     
    D + ' .card, ' + D + ' .tile, ' + D + ' .msg, ' + D + ' .stub{text-shadow:0 1px 2px rgba(0,0,0,.42)}',

    

    

    G + ' [data-glass]:not([data-nogl]){',
    '  background:none!important;background-color:transparent!important;',
    '  background-image:none!important;',
    '  box-shadow:none!important;border-color:transparent!important;',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '}',
    

    L + ' #liqstage{position:absolute;inset:0;width:auto;height:auto;z-index:0;pointer-events:none}',

     
    L + ' .tabbar .tab{position:relative;z-index:3;color:var(--ink)}',
    L + ' .tabbar .tab .i{stroke:currentColor}',
    L + ' .tabbar .tab.on{color:var(--ink)}',
    

    L + ' #liqbead{position:absolute;z-index:1;border-radius:14px;',
    '  transition:width .34s var(--e-out,cubic-bezier(.32,.72,0,1)),',
    '             height .34s var(--e-out,cubic-bezier(.32,.72,0,1)),',
    '             top .34s var(--e-out,cubic-bezier(.32,.72,0,1));',
    '  -webkit-backdrop-filter:blur(3px) saturate(1.6);backdrop-filter:blur(3px) saturate(1.6);}',
    D + ' #liqbead{background:rgba(255,255,255,.16);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.5), inset 0 -1px 0 rgba(0,0,0,.22),',
    '             0 8px 20px -12px rgba(0,0,0,.7)}',
    W + ' #liqbead{background:rgba(255,255,255,.62);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.95), inset 0 -1px 0 rgba(22,25,28,.10),',
    '             0 5px 12px -9px rgba(60,64,70,.30)}',
    

    

    L + ' .tabbar .leaf{z-index:6;transform:translateY(-9px);border-radius:999px;',
    '  -webkit-backdrop-filter:blur(10px) saturate(1.5);backdrop-filter:blur(10px) saturate(1.5)}',
    D + ' .tabbar .leaf{background:rgba(255,255,255,.14)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.5), inset 0 -1px 0 rgba(0,0,0,.2)!important}',
    W + ' .tabbar .leaf{background:rgba(255,255,255,.66)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.95), inset 0 -1px 0 rgba(22,25,28,.1)!important}',
     
    L + ' .tabbar .leaf svg{fill:var(--ink);opacity:.9}',
    

    L + ' #liqdot{border-radius:999px;',
    '  -webkit-backdrop-filter:blur(2px) saturate(1.7);backdrop-filter:blur(2px) saturate(1.7);}',
    D + ' #liqdot{background:rgba(255,255,255,.20);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.75), 0 6px 14px -8px rgba(0,0,0,.75)}',
    W + ' #liqdot{background:rgba(255,255,255,.72);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,1), 0 6px 14px -8px rgba(60,64,70,.5)}',

     
    L + ' .bar i{background:rgba(255,255,255,.55)}',
    W + ' .bar i{background:rgba(22,25,28,.45)}',
     
    D + ' .tile .ic, ' + D + ' .card .ic{background:rgba(255,255,255,.14)!important;color:var(--ink)}',
    W + ' .tile .ic, ' + W + ' .card .ic{background:rgba(22,25,28,.08)!important;color:var(--ink)}',

     
    L + ' input, ' + L + ' textarea{color:var(--ink)}',
    L + ' input::placeholder, ' + L + ' textarea::placeholder{color:var(--hint)}',

    '@media (prefers-reduced-motion:reduce){' + L + ' #liqbead{transition:none}}',

    

    frostSel(L, '', FROST_BLUR) + '{',
    '  -webkit-backdrop-filter:blur(var(--liq-frost,22px)) saturate(1.5);',
    '  backdrop-filter:blur(var(--liq-frost,22px)) saturate(1.5);',
    '}',
    

    

    L + '[data-liqgl="1"][data-liqgblur] [data-glass]:not([data-nogl]){',
    '  -webkit-backdrop-filter:blur(var(--liq-gblur,0px))!important;',
    '  backdrop-filter:blur(var(--liq-gblur,0px))!important;',
    '}',
    frostSel(D) + '{',
    '  background:rgba(16,21,29,.62)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.16), 0 18px 40px -22px rgba(0,0,0,.7)!important;',
    '}',
    frostSel(W) + '{',
    '  background:rgba(246,247,249,.70)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.9), 0 10px 22px -20px rgba(60,64,70,.22)!important;',
    '}',
    

    

    L + ' nav.tabbar{z-index:14!important}',
    

    

    L + ' .tile{border-radius:var(--liq-r,24px)}',
    

    L + ' #liqbead{border-radius:14px}',
    L + ' #liqbead[data-slot="leaf"]{border-radius:999px}',
    L + ' .card, ' + L + ' .note, ' + L + ' .dcard, ' + L + ' .stub, ' +
      L + ' .silkcard, ' + L + ' .meme{border-radius:18px}',
    L + ' .hb, ' + L + ' .codoor, ' + L + ' .nwdoor{border-radius:13px}',
     
    L + ' .sf-spine, ' + L + ' .sf-laid, ' + L + ' .sf-desk, ' + L + ' .sf-bot{border-radius:4px}',
     
    

    L + ' .composer, ' + L + ' .drawer, ' +
      L + ' .sheet, ' + L + ' .popmenu{border-radius:var(--liq-r,24px)}',
    L + ' .top{border-radius:0}',
    

    L + ' .sub{border-radius:0}',
    

    

    L + ' [data-glass-thin]{border-radius:16px}',
    

    frostSel(L, '[data-glass-thin]', FROST_BLUR) + '{',
    '  -webkit-backdrop-filter:blur(calc(var(--liq-frost,22px) * .4)) saturate(1.35);',
    '  backdrop-filter:blur(calc(var(--liq-frost,22px) * .4)) saturate(1.35);',
    '}',
    

    D + ' [data-glass-thin]{',
    '  background:rgba(10,15,21,.18)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 0 rgba(0,0,0,.28),',
    '             0 10px 24px -18px rgba(0,0,0,.8)!important;',
    '}',
    

    

    W + ' [data-glass-thin]{',
    '  background:rgba(255,255,255,.10)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.7), inset 0 -1px 0 rgba(22,25,28,.07),',
    '             0 6px 14px -14px rgba(60,64,70,.2)!important;',
    '}',
     
    L + ' [data-glass-thin]{transition:transform .16s var(--e-out,cubic-bezier(.32,.72,0,1))}',
    L + ' [data-glass-thin]:active{transform:scale(.985)}',

     
    ':root[data-skin="liquid"][data-liqgl="0"] [data-glass]:not([data-nogl]){',
    '  -webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);',
    '}',
    ':root[data-skin="liquid"][data-liqgl="0"]:not([data-glasstone="light"]) [data-glass]:not([data-nogl]){',
    '  background:rgba(20,26,34,.52)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14)!important;',
    '}',
    ':root[data-skin="liquid"][data-liqgl="0"][data-glasstone="light"] [data-glass]:not([data-nogl]){',
    '  background:rgba(248,249,251,.62)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.9)!important;',
    '}',
    

    

    L + '{--r:var(--liq-r,24px)}',
    

    L + ' .msg.me{color:var(--ink)}',
    L + ' .msg.me .qref .ic{color:var(--ink)}',
    L + ' .msg.me::after{background:var(--ink)}',
    L + ' .msg.him{box-shadow:none}',

    

    L + ' .s-class, ' + L + ' .calgrid .dots .class{background:var(--ink)}',
    L + ' .s-ical, ' + L + ' .calgrid .dots .ical{background:transparent;' +
        'box-shadow:inset 0 0 0 1.5px var(--ink)}',
    L + ' .callege i.s-ical{box-shadow:inset 0 0 0 2px var(--ink)}',
    L + ' .s-reminder, ' + L + ' .calgrid .dots .reminder{background:var(--sub)}',
    L + ' .s-anniv, ' + L + ' .calgrid .dots .anniv{background:var(--sub)}',

    

    L + ' [data-skin-only]:not([data-skin-only~="liquid"]){display:none!important}',
    

    L + ' #liqdot{border-radius:999px;-webkit-backdrop-filter:none;backdrop-filter:none}',
    D + ' #liqdot{background:#ffffff;box-shadow:0 2px 6px -2px rgba(0,0,0,.8)}',
    W + ' #liqdot{background:#1b1f24;box-shadow:0 2px 6px -2px rgba(60,64,70,.6)}',
    

    L + ' #healthpage .big, ' + L + ' #healthsubpage .big, ' +
      L + ' #healthsubpage .rd b, ' + L + ' .hcard b{color:var(--ink)!important}',
     
    L + ' #healthsubpage .dcard .gd{display:none}',
     
    L + ' .hb, ' + L + ' .hcard{transition:transform .16s var(--e-out,cubic-bezier(.32,.72,0,1))}',
    L + ' .hb:active, ' + L + ' .hcard:active{transform:scale(.985)}',

    

    L + ' .composer{',
    '  -webkit-backdrop-filter:blur(calc(var(--liq-frost,22px) * .5)) saturate(1.25);',
    '  backdrop-filter:blur(calc(var(--liq-frost,22px) * .5)) saturate(1.25);',
    '}',
    D + ' .composer{background:rgba(16,21,29,.34)!important}',
    W + ' .composer{background:rgba(248,249,251,.44)!important}',
     

    

    L + ' #p-chat.on .msg{',
    '  -webkit-backdrop-filter:blur(5px) saturate(1.2);backdrop-filter:blur(5px) saturate(1.2);',
    '}',
    D + ' #p-chat.on .msg{background:rgba(14,19,26,.30);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.16)}',
    

    D + ' #p-chat.on .msg.me{background:rgba(14,19,26,.46);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.26)}',
    W + ' #p-chat.on .msg{background:rgba(255,255,255,.30);',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.85)}',
    W + ' #p-chat.on .msg.me{background:rgba(255,255,255,.62)}',

    

    D + ' #app > .top{background:rgba(16,21,29,.26)!important;',
    '  box-shadow:none!important}',
    W + ' #app > .top{background:rgba(255,255,255,.16)!important;',
    '  box-shadow:none!important}',
    L + ' #app > .top .iconbtn, ' + L + ' #app > .top .me{',
    '  -webkit-backdrop-filter:blur(calc(var(--liq-frost,22px) * .6)) saturate(1.4);',
    '  backdrop-filter:blur(calc(var(--liq-frost,22px) * .6)) saturate(1.4);',
    '}',
    D + ' #app > .top .iconbtn, ' + D + ' #app > .top .me{',
    '  background:rgba(255,255,255,.13)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.46), inset 0 -1px 0 rgba(0,0,0,.30),',
    '             0 6px 14px -10px rgba(0,0,0,.6)!important;}',
    W + ' #app > .top .iconbtn, ' + W + ' #app > .top .me{',
    '  background:rgba(255,255,255,.52)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(22,25,28,.12),',
    '             0 6px 14px -12px rgba(60,64,70,.35)!important;}',

    

    L + ' #accentpick, ' + L + ' [data-accentpick]{display:none!important}',

    

    D + ' #p-room{--card:rgba(11,16,23,.46);--card2:rgba(11,16,23,.34);--cast:0,0,0}',
    W + ' #p-room{--card:rgba(255,255,255,.66);--card2:rgba(255,255,255,.52);--cast:120,124,130}',
    

    L + ' #p-room.on .sf-spine, ' + L + ' #p-room.on .sf-laid, ' + L + ' #p-room.on .sf-bot{',
    '  -webkit-backdrop-filter:blur(10px) saturate(1.3);backdrop-filter:blur(10px) saturate(1.3);',
    '}',
    

    D + ' #p-room{--thread:rgba(9,13,19,.62)}',
    W + ' #p-room{--thread:rgba(255,255,255,.78)}',
     
    D + ' #p-room .sf-nm, ' + D + ' #p-room .sf-lab{text-shadow:0 1px 2px rgba(0,0,0,.5)}',

    

    D + ' #calpage{--card2:rgba(255,255,255,.07)}',
    W + ' #calpage{--card2:rgba(22,25,28,.06)}',
    D + ' #histpage{--card2:rgba(255,255,255,.07)}',
    W + ' #histpage{--card2:rgba(22,25,28,.06)}',
    L + ' .heatgrid .heatcell{position:relative;z-index:1}',
    L + ' .heatgrid .heatcell.today{box-shadow:inset 0 0 0 1px var(--line)}',
    L + ' .liqcal{position:absolute;z-index:0;border-radius:10px;pointer-events:none;',
    

    '  -webkit-backdrop-filter:blur(10px) saturate(1.4);backdrop-filter:blur(10px) saturate(1.4);',
    

    '  opacity:0;transform:scale(.9);',
    '  transition:opacity .11s var(--e-in,cubic-bezier(.4,0,1,1)),',
    '             transform .11s var(--e-in,cubic-bezier(.4,0,1,1))}',
    L + ' .liqcal.on{opacity:1;transform:none;',
    '  transition:opacity .13s var(--e-out,cubic-bezier(.32,.72,0,1)),',
    '             transform .2s var(--e-out,cubic-bezier(.32,.72,0,1))}',
    '@media (prefers-reduced-motion:reduce){' + L + ' .liqcal{transition:none}}',
    

    D + ' .liqcal{background:rgba(10,14,20,.42);',
    '  box-shadow:0 6px 16px -12px rgba(0,0,0,.55)}',
    W + ' .liqcal{background:rgba(255,255,255,.55);',
    '  box-shadow:0 5px 14px -12px rgba(60,64,70,.34)}',
    

    L + ' .heatcell.on{box-shadow:none}',
    L + ' .chip.on{border-color:transparent!important;color:var(--ink)!important;font-weight:600;',
    '  -webkit-backdrop-filter:blur(6px) saturate(1.5);backdrop-filter:blur(6px) saturate(1.5)}',
    D + ' .chip.on{',
    '  background:radial-gradient(64% 52% at 26% 16%,',
    '      rgba(255,255,255,.34) 0%, rgba(255,255,255,0) 76%),',
    '    rgba(255,255,255,.10)!important;',
    '  box-shadow:inset 1.4px 1.4px 0 rgba(255,255,255,.72),',
    '             inset -2px -3px 7px -4px rgba(0,0,0,.45)}',
    W + ' .chip.on{',
    '  background:radial-gradient(64% 52% at 26% 16%,',
    '      rgba(255,255,255,.92) 0%, rgba(255,255,255,0) 76%),',
    '    rgba(255,255,255,.46)!important;',
    '  box-shadow:inset 1.4px 1.4px 0 rgba(255,255,255,1),',
    '             inset -2px -3px 7px -4px rgba(80,92,110,.26)}',

    

    L + ' mini-player{--mp-blur:20px;--mp-sat:1.6;--mp-tint:rgba(255,255,255,.2)}',
    D + ' mini-player{--mp-surface:rgba(16,21,29,.60);--mp-ink:#ffffff;',
    '  --mp-sub:rgba(255,255,255,.74);--mp-track:rgba(255,255,255,.18);',
    '  --mp-shadow:0 18px 40px -22px rgba(0,0,0,.78)}',
    W + ' mini-player{--mp-surface:rgba(246,247,249,.72);--mp-ink:#16191c;',
    '  --mp-sub:rgba(22,25,28,.7);--mp-track:rgba(22,25,28,.14);',
    '  --mp-shadow:0 18px 40px -22px rgba(60,64,70,.4)}',

    

    D + ' #lhpage > *{--bg:rgba(19,24,32,.88)}',
    W + ' #lhpage > *{--bg:rgba(246,247,249,.90)}',
    

    D + ' .toast{color:#16191c}',
    W + ' .toast{color:#ffffff}',
    L + ' #lhpage [role="dialog"][aria-hidden="false"]{' +
      '-webkit-backdrop-filter:blur(var(--liq-frost,22px)) saturate(1.5);' +
      'backdrop-filter:blur(var(--liq-frost,22px)) saturate(1.5)}',

    

    D + ' #tvcard .tv-tape.blue{background:' +
      'repeating-linear-gradient(90deg,rgba(255,255,255,.30) 0 4px,transparent 4px 9px),' +
      'repeating-linear-gradient(0deg,rgba(255,255,255,.30) 0 4px,transparent 4px 9px),' +
      'color-mix(in srgb,var(--card) 78%,transparent)}',
    W + ' #tvcard .tv-tape.blue{background:' +
      'repeating-linear-gradient(90deg,rgba(255,255,255,.62) 0 4px,transparent 4px 9px),' +
      'repeating-linear-gradient(0deg,rgba(255,255,255,.62) 0 4px,transparent 4px 9px),' +
      'color-mix(in srgb,var(--card) 78%,transparent)}',
    

    D + ' #tvcard .tv-pc{background:' +
      'linear-gradient(var(--card),var(--card)) padding-box,' +
      'repeating-linear-gradient(45deg,rgba(255,255,255,.34) 0 7px,transparent 7px 14px,' +
      'rgba(255,255,255,.16) 14px 21px,transparent 21px 28px) border-box}',
    W + ' #tvcard .tv-pc{background:' +
      'linear-gradient(var(--card),var(--card)) padding-box,' +
      'repeating-linear-gradient(45deg,rgba(255,255,255,.75) 0 7px,transparent 7px 14px,' +
      'rgba(255,255,255,.42) 14px 21px,transparent 21px 28px) border-box}'
  ].join('\n');
  document.head.appendChild(css);

  var stage = null, bead = null, tabs = [], bar = null;

  

  function tabsOf() { return Array.prototype.slice.call(bar.querySelectorAll('.tab, .leaf')); }
  function slotW(i) {
    var t = tabs[i]; if (!t) return 64;
    return t.classList.contains('leaf') ? t.offsetWidth : Math.round(t.offsetWidth);
  }
  function slotH(i) {
    var t = tabs[i]; if (!t) return 40;
    return t.classList.contains('leaf') ? t.offsetHeight : Math.max(34, bar.clientHeight - 8);
  }
  function slotX(i) {
    var t = tabs[i];
    return t ? t.offsetLeft + (t.offsetWidth - slotW(i)) / 2 : 0;
  }
  function activeIndex() {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].classList.contains('on')) return i;
    return 0;
  }
   
  function fitTo(i) {
    var t = tabs[i]; if (!t) return;
    var w = slotW(i), h = slotH(i), leaf = t.classList.contains('leaf');
    bead.style.width = w + 'px';
    bead.style.height = h + 'px';
    bead.style.top = Math.round(t.offsetTop + (t.offsetHeight - h) / 2 - (leaf ? 9 : 0)) + 'px';
    

    bead.setAttribute('data-slot', leaf ? 'leaf' : 'tab');
  }
  function flowTo(i, instant) {
    var st = stage && stage.spring ? stage.spring(bead) : null;
    if (!st || !st.x) return;
    fitTo(i);
    st.x.z = 1.0;                       
    if (instant) st.x.set(slotX(i)); else st.x.to(slotX(i));
  }

   
  function markAll() {
    

    var g = document.querySelectorAll(GLASS);
    for (var i = 0; i < g.length; i++) {
      var gi = g[i];
      if (gi.hasAttribute('data-glass') || gi.hasAttribute('data-glass-thin')) continue;
      gi.setAttribute((gi.closest && gi.closest(FROST_CSS)) ? 'data-glass-thin' : 'data-glass', '');
    }
    

    ['swatches', 'threadsw'].forEach(function (id) {
      var e = document.getElementById(id);
      var row = e && e.closest ? e.closest('.swrow') : null;
      if (row) row.setAttribute('data-skin-only', 'paper minimal dark night');
    });
    Object.keys(THICK).forEach(function (sel) {
      var q = document.querySelectorAll(sel);
      for (var i2 = 0; i2 < q.length; i2++) {
        if (!q[i2].hasAttribute('data-tint')) q[i2].setAttribute('data-tint', String(THICK[sel]));
      }
    });
    Object.keys(BLUR).forEach(function (sel) {
      var q = document.querySelectorAll(sel);
      for (var i3 = 0; i3 < q.length; i3++) {
        if (!q[i3].hasAttribute('data-blur')) q[i3].setAttribute('data-blur', String(BLUR[sel]));
      }
    });
    var ns = document.querySelectorAll(NOSHADOW);
    for (var i4 = 0; i4 < ns.length; i4++) {
      if (!ns[i4].hasAttribute('data-noshadow')) ns[i4].setAttribute('data-noshadow', '');
    }
    var b = document.querySelectorAll(BEADS);
    for (var j = 0; j < b.length; j++) {
      if (!b[j].hasAttribute('data-clear')) b[j].setAttribute('data-clear', '');
      if (!b[j].hasAttribute('data-radius')) b[j].setAttribute('data-radius', '999');
    }
    var f = FROST_GL ? document.querySelectorAll(FROST_GL) : [];
    for (var k = 0; k < f.length; k++) {
      if (!f[k].hasAttribute('data-glass')) f[k].setAttribute('data-glass', '');
      if (!f[k].hasAttribute('data-frost')) f[k].setAttribute('data-frost', '');
    }
  }

  

  var KEYS = { r: 24, refract: 1.75, thick: 1, frost: 22, disp: 0.030, bgblur: 0, gblur: 0 };
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem('huan.liquid') || '{}');
      Object.keys(KEYS).forEach(function (k) {
        if (typeof s[k] === 'number' && isFinite(s[k])) KEYS[k] = s[k];
      });
      if (s.tone === 'light' || s.tone === 'dark') {
        

        if (!root.hasAttribute('data-glasstone')) root.setAttribute('data-glasstone', s.tone);
      }
    } catch (e) {}
  }
  function save() {
    try {
      var o = {}; Object.keys(KEYS).forEach(function (k) { o[k] = KEYS[k]; });
      o.tone = tone();
      localStorage.setItem('huan.liquid', JSON.stringify(o));
    } catch (e) {}
  }
  function apply() {
    root.style.setProperty('--liq-r', KEYS.r + 'px');
    root.style.setProperty('--liq-frost', KEYS.frost + 'px');
     
    root.style.setProperty('--liq-gblur', KEYS.gblur + 'px');
    if (KEYS.gblur > 0) root.setAttribute('data-liqgblur', '');
    else root.removeAttribute('data-liqgblur');
    if (stage) {
      stage.setAttribute('refract', String(KEYS.refract));
      stage.setAttribute('thick-mul', String(KEYS.thick));
      stage.setAttribute('dispersion', String(KEYS.disp));
      if (stage.invalidate) stage.invalidate();   
      

      bgSync();
    }
  }

  

  function panelOn() {
    try { return localStorage.getItem('huan.glasspanel') === '1'; } catch (e) { return false; }
  }
  window.liquidPanelToggle = function (on) {
    try { localStorage.setItem('huan.glasspanel', on ? '1' : '0'); } catch (e) {}
    var p = document.getElementById('liqpanel');
    if (on) { if (p) p.style.display = ''; else panel(); }
    else if (p) p.remove();
  };
  function panel() {
    if (!panelOn()) return;
    if (document.getElementById('liqpanel')) return;
    var p = document.createElement('div');
    p.id = 'liqpanel';
    p.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99998;' +
      'font:11px/1.5 system-ui,-apple-system,"PingFang SC",sans-serif;' +
      'background:rgba(16,21,29,.86);color:#fff;border-radius:14px;padding:10px 12px;' +
      'box-shadow:0 14px 34px -18px rgba(0,0,0,.8);width:186px;' +
      '-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)';
    var rows = [
      ['r', '圆角', 0, 60, 1, 'px'],
      ['refract', '折射', 0, 4, 0.05, ''],
      ['thick', '高度', 0.2, 1.5, 0.05, ''],
      ['disp', '色散', 0, 0.08, 0.002, ''],
       
      ['frost', '二级页磨砂', 0, 44, 1, 'px'],
      ['gblur', '玻璃内糊', 0, 30, 1, 'px'],
      

      ['bgblur', '背景', 0, 1, 0.005, '', 'sq']
    ];
    var SQ = {};
    rows.forEach(function (q) { if (q[6] === 'sq') SQ[q[0]] = 1; });
    var html = '<div style="display:flex;align-items:center;justify-content:space-between;' +
      'margin:0 0 8px"><b style="letter-spacing:.14em;font-weight:600;font-size:9.5px;' +
      'opacity:.7">LIQUID GLASS</b>' +
      '<button data-liqtone style="border:0;background:rgba(255,255,255,.14);color:#fff;' +
      'border-radius:8px;padding:3px 8px;font:inherit;cursor:pointer">黑/白</button></div>';
    rows.forEach(function (q) {
      html += '<label style="display:block;margin:0 0 6px">' +
        '<span style="display:flex;justify-content:space-between;opacity:.72">' +
        '<span>' + q[1] + '</span><i data-out="' + q[0] + '" style="font-style:normal;' +
        'font-variant-numeric:tabular-nums"></i></span>' +
        '<input type="range" data-key="' + q[0] + '" min="' + q[2] + '" max="' + q[3] +
        '" step="' + q[4] + '" style="width:100%">' +
        '</label>';
    });
    html += '<div data-liqfps style="opacity:.6;margin:2px 0 6px;font-variant-numeric:tabular-nums">—</div>';
    

    html += '<button data-liqhide style="width:100%;margin-top:4px;border:0;' +
      'background:rgba(255,255,255,.1);color:#fff;border-radius:8px;padding:4px;' +
      'font:inherit;cursor:pointer">收起</button>';
    

    html = '<style>' +
      '#liqpanel input[type=range]{height:4px;margin:9px 0 4px;border-radius:99px;background:rgba(255,255,255,.3)}' +
      '#liqpanel input[type=range]::-webkit-slider-thumb{width:20px;height:20px;background:#fffdf9;box-shadow:0 1px 4px rgba(0,0,0,.5)}' +
      '#liqpanel input[type=range]::-moz-range-thumb{width:20px;height:20px;background:#fffdf9}' +
      '</style>' + html;
    p.innerHTML = html;
    document.body.appendChild(p);

    function refresh() {
      rows.forEach(function (q) {
        var i = p.querySelector('[data-key="' + q[0] + '"]');
        var o = p.querySelector('[data-out="' + q[0] + '"]');
        i.value = SQ[q[0]] ? Math.sqrt(Math.max(0, +KEYS[q[0]] || 0)) : KEYS[q[0]];
        o.textContent = (q[4] < 1 ? (+KEYS[q[0]]).toFixed(3) : KEYS[q[0]]) + q[5];
      });
    }
    p.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-key');
      if (!k) return;
      KEYS[k] = parseFloat(e.target.value);
      if (SQ[k]) KEYS[k] = Math.round(KEYS[k] * KEYS[k] * 1e6) / 1e6;           
      apply(); save(); refresh();
    });
    p.querySelector('[data-liqtone]').addEventListener('click', function () {
      root.setAttribute('data-glasstone', tone() === 'light' ? 'dark' : 'light');
      save();
    });
     
     
    (function () {
      var out = p.querySelector('[data-liqfps]');
      var last = performance.now(), acc = [], n = 0;
      (function tick(now) {
        var d = now - last; last = now;
        acc.push(d); if (acc.length > 60) acc.shift();
        if (++n % 30 === 0 && out) {
          var s = acc.slice().sort(function (a, b) { return a - b; });
          out.textContent = s[s.length >> 1].toFixed(1) + 'ms · 最差 ' +
            s[s.length - 1].toFixed(0) + 'ms · ' +
            document.querySelectorAll('[data-glass]').length + ' 块';
        }
        requestAnimationFrame(tick);
      })(last);
    })();
    p.querySelector('[data-liqhide]').addEventListener('click', function () {
      p.style.display = 'none';
      var t = document.createElement('button');
      t.textContent = '◍';
      t.title = '液态玻璃';
      t.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99998;width:34px;' +
        'height:34px;border:0;border-radius:999px;background:rgba(16,21,29,.8);color:#fff;' +
        'cursor:pointer;font-size:15px';
      t.onclick = function () { p.style.display = ''; t.remove(); };
      document.body.appendChild(t);
    });
    refresh();
  }


  

  function healthOn() {
    var p = document.getElementById('healthpage');
    return !!(p && p.classList.contains('on') && p.offsetParent);
  }
  function bgSync() {
    if (!stage) return;
    

    var base = Math.max(0, Math.min(1, KEYS.bgblur || 0));
    stage.setAttribute('bg-blur', String(healthOn() ? Math.max(0.62, base) : base));
  }

   
  function scrub() {
    var svg = document.querySelector('#healthpage .tide svg');
    if (!svg) return;
    if (svg.__liq) { if (svg.__liqFollow) svg.__liqFollow(); return; }
    svg.__liq = 1;
    var wrap = svg.parentElement;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';

    var dot = document.createElement('i');
    dot.setAttribute('aria-hidden', 'true');
    dot.id = 'liqdot';
    

    dot.setAttribute('data-glass', '');
    dot.setAttribute('data-nogl', '');
    dot.setAttribute('data-swell', '0.14');
    dot.setAttribute('data-drag', 'x');
    dot.style.cssText = 'position:absolute;left:0;top:0;width:15px;height:15px;' +
                        'z-index:3;pointer-events:auto;touch-action:none;cursor:grab';
    wrap.appendChild(dot);

    

    function ptPos() {
      var c = svg.querySelector('.mdots .pt') || svg.querySelector('.pt');
      var m = svg.getScreenCTM && svg.getScreenCTM();
      if (!c || !m) return null;
      var sp = svg.createSVGPoint();
      sp.x = parseFloat(c.getAttribute('cx')); sp.y = parseFloat(c.getAttribute('cy'));
      var q = sp.matrixTransform(m), wr = wrap.getBoundingClientRect();
      return { x: q.x - wr.left, y: q.y - wr.top };
    }

    


    

    function pts() {
      var hits = svg.querySelectorAll('.hit');
      var ln = svg.querySelector('.ln');
      var wr = wrap.getBoundingClientRect(), out = [], i;
      var m = svg.getScreenCTM && svg.getScreenCTM();
      if (ln && ln.points && ln.points.numberOfItems && m) {
        for (i = 0; i < ln.points.numberOfItems; i++) {
          var sp = svg.createSVGPoint();
          sp.x = ln.points.getItem(i).x; sp.y = ln.points.getItem(i).y;
          var q = sp.matrixTransform(m);
          out.push({ x: q.x - wr.left, y: q.y - wr.top, el: hits[i] || null });
        }
        return out;
      }
      for (i = 0; i < hits.length; i++) {
        var r = hits[i].getBoundingClientRect();
        out.push({ x: r.left - wr.left + r.width / 2,
                   y: r.top - wr.top + r.height / 2, el: hits[i] });
      }
      return out;
    }
    function put(p, instant) {
      var sp = stage && stage.spring ? stage.spring(dot) : null;
      if (!sp || !sp.x || !p) return;
      var x = p.x - dot.offsetWidth / 2, y = p.y - dot.offsetHeight / 2;
      

      if (instant || !dot.__placed) { sp.x.set(x); sp.y.set(y); dot.__placed = 1; }
      else { sp.x.z = sp.y.z = 1.0; sp.x.to(x); sp.y.to(y); }
    }
     
    dot.__onDrag = function (x) {
      var P = pts(), cx = x + dot.offsetWidth / 2, b = P[0];
      if (!b) return 0;
      for (var i = 0; i < P.length; i++) if (Math.abs(P[i].x - cx) < Math.abs(b.x - cx)) b = P[i];
      return b.y - dot.offsetHeight / 2;
    };
    dot.__snap = function (tx) {
      var P = pts(), cx = tx + dot.offsetWidth / 2, b = P[0];
      if (!b) return { x: tx, y: 0 };
      for (var i = 0; i < P.length; i++) if (Math.abs(P[i].x - cx) < Math.abs(b.x - cx)) b = P[i];
      if (b.el) b.el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return { x: b.x - dot.offsetWidth / 2, y: b.y - dot.offsetHeight / 2 };
    };
     
    svg.addEventListener('pointerdown', function (e) {
      var P = pts(); if (!P.length) return;
      var wr = wrap.getBoundingClientRect(), cx = e.clientX - wr.left, b = P[0];
      for (var i = 0; i < P.length; i++) if (Math.abs(P[i].x - cx) < Math.abs(b.x - cx)) b = P[i];
      put(b);
    }, { passive: true });

    svg.__liqFollow = function () { var p = ptPos(); if (p) put(p); };
    requestAnimationFrame(function () {
      var p = ptPos() || pts()[pts().length - 1];
      if (p) put(p, true);
      var P = pts();
      if (P.length) dot.setAttribute('data-bounds',
        Math.round(P[0].x - dot.offsetWidth / 2) + ',' +
        Math.round(P[P.length - 1].x - dot.offsetWidth / 2) + ',-400,400');
    });
  }

  

  function calBead() {
    var gs = document.querySelectorAll('.heatgrid');
    for (var i = 0; i < gs.length; i++) calFlow(gs[i]);
  }
  function beadFor(grid) {
    var b = grid.__liqbead;
    if (b && b.isConnected) return b;
    var wrap = grid.parentElement;
    if (!wrap) return null;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    b = document.createElement('i');
    b.className = 'liqcal';
    b.setAttribute('aria-hidden', 'true');
    b.setAttribute('data-glass', '');
    b.setAttribute('data-nogl', '');
    

    b.style.cssText = 'position:absolute;left:0;top:0;width:10px;height:10px;' +
                      'z-index:0;pointer-events:none';
    wrap.insertBefore(b, grid);
    grid.__liqbead = b;
     
    wrap.addEventListener('pointerdown', function (e) {
      var c = e.target.closest && e.target.closest('.heatcell');
      if (c && !c.classList.contains('void')) calFlow(grid, c);
    }, { passive: true });
    return b;
  }
  function calFlow(grid, cell) {
    if (!grid || !grid.isConnected) return;
    var b = beadFor(grid);
    if (!b) return;
    cell = cell || grid.querySelector('.heatcell.on') || grid.querySelector('.heatcell.today');
    

    if (!cell) { if (b.classList.contains('on')) b.classList.remove('on'); return; }
    var w = cell.offsetWidth, h = cell.offsetHeight;
    if (!w) { if (b.classList.contains('on')) b.classList.remove('on'); return; }
    var x = cell.offsetLeft, y = cell.offsetTop;
    

    var PAD = 3;
    var place = function () {
      b.style.width = (w + PAD * 2) + 'px'; b.style.height = (h + PAD * 2) + 'px';
      b.style.left = (x - PAD) + 'px'; b.style.top = (y - PAD) + 'px';
      b.__x = x; b.__y = y;
    };
     
    if (b.__seen !== 1 || !b.classList.contains('on')) {
      b.__seen = 1; place();
      requestAnimationFrame(function () { b.classList.add('on'); });
      return;
    }
    if (b.__x === x && b.__y === y) return;       
    

    b.classList.remove('on');
    place();
    void b.offsetWidth;                           
    requestAnimationFrame(function () { b.classList.add('on'); });
  }

  function build() {
    bar = document.querySelector('nav.tabbar');
    if (!bar || document.getElementById('liqstage')) return;
    

    var shell = bar.offsetParent || document.getElementById('app') || document.body;
    if (getComputedStyle(shell).position === 'static') shell.style.position = 'relative';

    markAll();

    bead = document.createElement('i');
    bead.id = 'liqbead';
    bead.setAttribute('aria-hidden', 'true');
    

    bead.setAttribute('data-glass', '');
    bead.setAttribute('data-nogl', '');         
    bead.setAttribute('data-swell', '0.16');    
    bead.setAttribute('data-drag', 'x');        
    bar.insertBefore(bead, bar.firstChild);

    tabs = tabsOf();
    bead.style.position = 'absolute';
    bead.style.left = '0';
    bead.style.pointerEvents = 'auto';
    bead.style.touchAction = 'none';
    fitTo(activeIndex());

    stage = document.createElement('liquid-stage');
    stage.id = 'liqstage';
    stage.setAttribute('hosts', '[data-glass]');
    stage.setAttribute('wallpaper', WALL[tone()]);
    stage.setAttribute('merge', '0');
    stage.setAttribute('light', '132');
    stage.setAttribute('frost-level', '0.42');
    stage.setAttribute('frost-tint', tone() === 'light' ? '0.52' : '0.34');
    stage.setAttribute('tone', tone());
    stage.setAttribute('data-bg-y', '0.28');
    

    stage.setAttribute('tint', tone() === 'light' ? '0.10' : '0.22');
    shell.insertBefore(stage, shell.firstChild);
    

    stage.style.cssText = 'position:absolute;inset:0;width:auto;height:auto;' +
                          'z-index:0;pointer-events:none;display:block;overflow:hidden';

    requestAnimationFrame(function () {
      flowTo(activeIndex(), true);
      bead.setAttribute('data-bounds', '0,' + Math.max(0, slotX(tabs.length - 1)) + ',0,0');
       
      bead.__snap = function (tx) {
        var bi = 0;
        for (var i = 0; i < tabs.length; i++) {
          if (Math.abs(slotX(i) - tx) < Math.abs(slotX(bi) - tx)) bi = i;
        }
        if (!tabs[bi].classList.contains('on')) tabs[bi].click();
        return { x: slotX(bi), y: 0 };
      };
    });

    

    tabs.forEach(function (t, i) {
      t.addEventListener('pointerdown', function () { if (on()) flowTo(i); }, { passive: true });
    });

    

    

    var pend = 0;
    var lastMark = 0;
    var needMark = false;
    new MutationObserver(function (muts) {
      if (!on()) return;
      

      for (var i = 0; i < muts.length; i++) {
        if (muts[i].type === 'childList' && muts[i].addedNodes.length) { needMark = true; break; }
      }
      if (pend) return;
      pend = requestAnimationFrame(function () {
        pend = 0;
        if (needMark) {
          needMark = false;
           
          var now = performance.now();
          if (now - lastMark > 120) { lastMark = now; markAll(); }
        }
        tabs = tabsOf();
        flowTo(activeIndex());
        bgSync();
        scrub();
        calBead();
      });
    }).observe(document.body, { childList: true, subtree: true, attributeFilter: ['class'] });

    window.addEventListener('resize', function () {
      if (!on() || !tabs.length) return;
      if (stage.invalidate) stage.invalidate();
      flowTo(activeIndex(), true);
    });
  }

  function sync() {
    if (!on()) {
      if (stage) stage.style.display = 'none';
      var pp = document.getElementById('liqpanel'); if (pp) pp.style.display = 'none';
      return;
    }
    load();
    

    if (MODE === 'css') { root.setAttribute('data-liqgl', '0'); return; }
    if (MODE === 'marks') { markAll(); root.setAttribute('data-liqgl', '0'); return; }
    if (!stage) { build(); apply(); panel(); return; }
    stage.style.display = '';
    markAll();
    apply();
    panel();
    bgSync();
    scrub();
    calBead();
    stage.setAttribute('tone', tone());
    stage.setAttribute('tint', tone() === 'light' ? '0.10' : '0.22');
    

    stage.setAttribute('shadow', '0');
    stage.setAttribute('frost-tint', tone() === 'light' ? '0.52' : '0.34');
    stage.setAttribute('wallpaper', WALL[tone()]);
    if (stage.setWallpaper) stage.setWallpaper(WALL[tone()]);
     
    window.liquidRepaintWall = function () {
      var s2 = document.querySelector('liquid-stage'); if (!s2) return;
      s2.setAttribute('wallpaper', WALL[tone()]);
      if (s2.setWallpaper) s2.setWallpaper(WALL[tone()]);
    };
    flowTo(activeIndex(), true);
  }

  new MutationObserver(sync).observe(root, {
    attributes: true, attributeFilter: ['data-skin', 'data-glasstone']
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();
  window.addEventListener('load', sync);

  window.liquidSkin = {
    sync: sync,
    tone: function (t) { root.setAttribute('data-glasstone', t); }
  };

  

  (function () {
    var subs = document.querySelectorAll('.sub');
    if (!subs.length) return;
    var obs = new MutationObserver(function (muts) {
      if (root.getAttribute('data-skin') !== 'liquid') return;
      muts.forEach(function (m) {
        var el = m.target;
        if (!el.classList || !el.classList.contains('sub')) return;
        var had = /(^|\s)on(\s|$)/.test(m.oldValue || '');
        var has = el.classList.contains('on');
        if (had && !has) {
          el.setAttribute('data-liqout', '');
          var t;
          var done = function () {
            el.removeAttribute('data-liqout');
            el.removeEventListener('transitionend', te);
            clearTimeout(t);
          };
          var te = function (ev) { if (ev.target === el && ev.propertyName === 'transform') done(); };
          el.addEventListener('transitionend', te);
          t = setTimeout(done, 320);
        } else if (has) {
          el.removeAttribute('data-liqout');
        }
      });
    });
    Array.prototype.forEach.call(subs, function (el) {
      obs.observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    });
  })();

   
  setTimeout(function () {
    if (MODE !== 'full') return;
    if (on() && root.getAttribute('data-liqgl') !== '1') {
      root.setAttribute('data-liqgl', '0');
      console.warn('[liquid] 画布没能开始绘制 —— 壁纸层保留，玻璃降为 CSS 那一层。');
    }
  }, 3000);
})();
