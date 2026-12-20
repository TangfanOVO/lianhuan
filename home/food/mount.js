

(function () {
  'use strict';
  if (window.__foodUI) return;
  window.__foodUI = 1;

  var SOLO = !!window.FOOD_STANDALONE;
  var TITLE = SOLO ? '吃了吗' : '吃过的';
  var V = { good: '好吃', meh: '一般', bad: '踩雷' };
  var SLOTS = ['早饭', '午饭', '加餐', '晚饭', '夜宵', '纯记录'];   
  var PICK = ['早饭', '午饭', '晚饭', '夜宵', '纯记录'];            
  var TK = { never: '不能吃', hate: '不爱吃', love: '爱吃' };
  var TORDER = ['never', 'hate', 'love'];                            
  var AU = /悉尼|墨尔本|阿德莱德|布里斯班|珀斯|堪培拉|霍巴特|达尔文|黄金海岸|凯恩斯|sydney|melbourne|adelaide|brisbane|perth|canberra|hobart|darwin/i;
  var PLATS = ['美团', '饿了么', 'Uber Eats', 'DoorDash', 'Menulog', 'HungryPanda'];
  var CUR = { CNY: '¥', AUD: 'A$', USD: '$', GBP: '£', EUR: '€', JPY: 'JP¥' }, CURS = Object.keys(CUR);
  var IC = {
    back: '<path d="M5 12l14 0"/><path d="M5 12l6 6"/><path d="M5 12l6 -6"/>',
    close: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
    chev: '<path d="M9 6l6 6l-6 6"/>',
    down: '<path d="M6 9l6 6l6 -6"/>',
    search: '<path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/>',
    good: '<path d="M7 11v8a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-7a1 1 0 0 1 1 -1h3a4 4 0 0 0 4 -4v-1a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1 -2 2h-7a3 3 0 0 1 -3 -3"/>',
    bad: '<path d="M7 13v-8a1 1 0 0 0 -1 -1h-2a1 1 0 0 0 -1 1v7a1 1 0 0 0 1 1h3a4 4 0 0 1 4 4v1a2 2 0 0 0 4 0v-5h3a2 2 0 0 0 2 -2l-1 -5a2 3 0 0 0 -2 -2h-7a3 3 0 0 0 -3 3"/>',
    meh: '<path d="M6 12l12 0"/>',
    check: '<path d="M5 12l5 5l10 -10"/>',
    dice: '<path d="M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z"/><path d="M8.5 8.5l.01 0"/><path d="M15.5 15.5l.01 0"/><path d="M12 12l.01 0"/><path d="M15.5 8.5l.01 0"/><path d="M8.5 15.5l.01 0"/>',
    cam: '<path d="M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2"/><path d="M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>'
  };

  function fl(label, input) { return '<label class="fd-fl" style="--fl:' + (label.length * 13 + 26) + 'px"><span>' + label + '</span>' + input + '</label>'; }
  function svg(k, cls) { return '<svg class="' + (cls || 'i') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function low(s) { return String(s || '').trim().toLowerCase(); }
  function say(m) { try { if (typeof window.toast === 'function') window.toast(m); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function money(v, cur) {
    if (v == null || v === '') return '';
    return (CUR[cur] || '¥') + (Math.round(Number(v) * 100) / 100).toFixed(2).replace(/\.00$/, '');
  }
  function curFor(city) { return city && AU.test(city) ? 'AUD' : 'CNY'; }
  function dayName(iso, today) {
    var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var s = (+p[1]) + '月' + (+p[2]) + '日 · 周' + '日一二三四五六'[d.getDay()];
    if (today) {
      var t = today.split('-'), diff = Math.round((new Date(+t[0], +t[1] - 1, +t[2]) - d) / 864e5);
      if (diff === 0) return '今天 · ' + s;
      if (diff === 1) return '昨天 · ' + s;
      if (diff === -1) return '明天 · ' + s;
    }
    return s;
  }
  function howName(h) { return h === '堂食' || h === '自取' ? '店里吃' : (h || ''); }   
  function short(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[1]) + '月' + (+p[2]) + '日' : ''; }
  function slotNow(back) {   
    var h = (new Date().getHours() + 24 - (back == null ? 1 : back)) % 24;
    return h >= 5 && h < 10 ? '早饭' : h >= 10 && h < 16 ? '午饭' : h >= 16 && h < 22 ? '晚饭' : '夜宵';
  }
  function api(path, body) {
    return fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })
      .catch(function () { throw new Error('连不上，等一下再试'); })   
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.err || ('出错了 ' + r.status)); return j; }); });
  }

   
  var css = document.createElement('style');
  css.id = 'food-ui-css';
  css.textContent = [
    '.fdp [hidden]{display:none!important}',
    '.fdp ::selection{background:var(--maple-soft)}',
    '.fdp ::placeholder{color:var(--sub);opacity:1}',
    '.fdp:not(.on){pointer-events:none}',
    '.fdp input,.fdp textarea{caret-color:var(--maple)}',
    '.fdp button:focus-visible,.fdp input:focus-visible,.fdp textarea:focus-visible{outline:2px solid color-mix(in srgb,var(--maple) 55%,transparent);outline-offset:2px}',
    '.fdp svg.i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.fdp .subwrap{padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}',
    '.fd-topbtn{width:auto!important;min-width:52px;padding:0 12px;font-family:inherit;font-size:14px}',
     
    '.fd-segbar{flex:none;padding:0 16px 10px}',
    '.fd-seg{display:flex;gap:3px;padding:3px;background:var(--card2);border:1px solid var(--line);border-radius:14px}',
    '.fd-seg button{flex:1;min-height:44px;border:0;border-radius:11px;background:transparent;color:var(--sub);font-family:inherit;font-size:15px;cursor:pointer;transition:background .2s var(--e-out),color .2s var(--e-out)}',
    '.fd-seg button.on{background:var(--card);color:var(--ink);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.10),0 0 0 1px var(--line)}',    
     
    '.fd-sec{margin:4px 0 28px}',
    '.fd-sh{display:flex;align-items:center;gap:10px;min-height:44px;margin:0 2px 6px}',
    '.fd-sh h2{margin:0;font-size:20px;font-weight:650;color:var(--ink);letter-spacing:.01em}',
    '.fd-sh .meta{font-size:13.5px;color:var(--sub)}',
    '.fd-right{margin-left:auto}',
    '.fd-link{border:0;background:none;color:var(--maple);font-family:inherit;font-size:14.5px;min-height:44px;min-width:44px;padding:0 4px;cursor:pointer;white-space:nowrap}',
    '.fd-city{display:inline-flex;align-items:center;gap:2px;min-height:34px;padding:0 8px 0 12px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--ink);font-family:inherit;font-size:14px;cursor:pointer}',
    '.fd-city svg.i{width:15px;height:15px}',
    '.fd-city{position:relative}.fd-city::after{content:"";position:absolute;inset:-5px 0}',
    '.fd-empty{margin:0 2px;padding:4px 0;font-size:14.5px;line-height:1.7;color:var(--sub)}',
     
    '.fd-list{background:var(--card);border-radius:var(--r);box-shadow:var(--shadow);overflow:hidden}',
    '.fd-row{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:11px 14px;border:0;background:none;color:var(--ink);font-family:inherit;text-align:left;cursor:pointer}',
    '.fd-row + .fd-row,.fd-row + .fd-te,.fd-te + .fd-row,.fd-baddr + .fd-row{border-top:1px solid var(--line)}',
    'button.fd-row:active{background:color-mix(in srgb,var(--ink) 5%,transparent)}',
    'div.fd-row{cursor:default}',
    '.fd-slot{flex:none;width:3.2em;font-size:13.5px;color:var(--sub)}',
    '.fd-main{flex:1;min-width:0}',
    '.fd-main .t{display:block;font-size:15.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fd-main .s{display:block;margin-top:2px;font-size:13.5px;line-height:1.5;color:var(--sub)}',
    '.fd-amt{flex:none;font-size:14px;color:var(--sub);font-variant-numeric:tabular-nums}',
    '.fd-chev{flex:none;width:16px;height:16px;fill:none;stroke:var(--sub);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.fd-tag{flex:none;font-size:13px;color:var(--sub);border:1px solid var(--line);border-radius:999px;padding:3px 9px;white-space:nowrap}',
     
    '.fd-tag.bad{background:transparent;border:1.5px solid var(--ink);color:var(--ink);font-weight:700}', '.fd-tag.wave{background:transparent;border:1.5px dashed var(--maple);color:var(--maple)}',    
    '.fd-vw{font-weight:500;color:var(--ink)}',
    '.fd-vw.meh{font-weight:400;color:inherit}',
    '.fd-vw.bad{font-weight:700;color:var(--ink)}',
    '.fd-gh{margin:18px 2px 8px;font-size:14px;font-weight:600;color:var(--sub)}',
    '.fd-gh:first-child{margin-top:4px}',
    '.fd-filter{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 14px}',
    '.fdp .chips .chip,.fd-filter .chip{min-height:44px;padding:0 15px;font-size:14px}',
     
    '.fd-tg{margin:0 0 20px}',
    '.fd-tg h3{margin:0 2px 10px;font-size:13.5px;font-weight:600;color:var(--sub);letter-spacing:.06em}',    
    '.fd-cloud{display:flex;flex-wrap:wrap;gap:8px}',
     
    '.fd-chip{display:inline-flex;align-items:baseline;gap:6px;padding:8px 12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);font-size:15px;line-height:1.3;color:var(--ink)}',
    '.fd-chip small{font-size:12.5px;color:var(--sub)}',
     
    '.fd-del{position:relative;flex:none;width:60px;min-height:36px;padding:0;border:1px solid var(--line);border-radius:999px;background:var(--card2);color:var(--ink);font-family:inherit;font-size:14px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}',
    '.fd-del::after{content:"";position:absolute;inset:-4px -2px}',
    '.fd-del:active{transform:scale(.96)}',
    '.fd-del.armed{background-color:var(--maple);border-color:var(--maple);color:var(--on-maple);background-image:linear-gradient(var(--on-maple),var(--on-maple));background-repeat:no-repeat;background-position:50% calc(100% - 5px);background-size:60% 2px;animation:fdcount 3s linear forwards}',
    '@keyframes fdcount{to{background-size:0 2px}}',
    '.fd-te{padding:4px 14px 14px;background:var(--card2)}',
    '.fd-trow{cursor:pointer!important}',
    '.fd-tbtn:active{background:color-mix(in srgb,var(--ink) 5%,transparent)}',
    '.fd-te .chips{margin:0 0 8px;padding:0;margin-left:0;margin-right:0}',
     
    '.fd-dock{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}',
    '.fd-dock.col{flex-direction:column;align-items:stretch;gap:8px}',
    '.fd-search{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 6px 0 14px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--sub)}',
    '.fd-search input{flex:1;min-width:0;border:0;background:transparent;outline:none;color:var(--ink);font-family:inherit;font-size:16px}',
    '.fd-search input:focus-visible{outline:none}',
    '.fd-search input::-webkit-search-cancel-button{-webkit-appearance:none;display:none}',
    '.fd-search button{flex:none;width:44px;height:44px;border:0;background:none;color:var(--sub);cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.fd-primary{flex:none;min-height:48px;padding:0 22px;border:0;border-radius:14px;background:var(--maple);color:var(--on-maple,#fff);font-family:inherit;font-size:16px;font-weight:600;cursor:pointer}',
    '.fd-primary:active{transform:scale(.97)}',
    '.fd-primary[disabled]{background:var(--card2);color:var(--sub);box-shadow:inset 0 0 0 1px var(--line);cursor:default}',    
    '.fd-wide{width:100%}',
    '.fd-btn{min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font-family:inherit;font-size:14.5px;cursor:pointer}',
    '.fd-btn:active{transform:scale(.97)}',
    '.fd-acts{display:flex;flex-wrap:wrap;gap:8px}',
    '.fd-banner{margin:0 0 22px;padding:14px 14px 12px;border-radius:var(--r);background:var(--maple-soft)}',
    '.fd-banner p{margin:0 0 10px;font-size:15.5px;line-height:1.6;color:var(--ink)}',
     
    '.fd-head{margin:2px 2px 18px}',
    '.fd-head h2{margin:0 0 4px;font-size:21px;font-weight:650;color:var(--ink);line-height:1.3}',
    '.fd-head p{margin:0;font-size:14px;line-height:1.6;color:var(--sub)}',
    '.fd-note{margin:12px 2px 0;font-size:15px;line-height:1.7;color:var(--ink);white-space:pre-wrap;word-break:break-word}',
    '.fd-ph{display:block;width:100%;max-height:320px;object-fit:cover;border-radius:var(--r);margin:14px 0 0;background:var(--card2)}',
    '.fd-in{width:100%;box-sizing:border-box;min-height:44px;margin:0 0 8px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font-family:inherit;font-size:16px;outline:none;-webkit-appearance:none;appearance:none}',
    '.fd-in:focus{border-color:color-mix(in srgb,var(--maple) 45%,var(--line))}',
    'textarea.fd-in{resize:vertical;line-height:1.55}',
    'input[type=date].fd-in{min-height:46px}',
    '.fd-pair{display:flex;gap:8px}',
    '.fd-baddr{padding:0 14px 6px}',
    '.fd-baddr .fd-in{margin:0 0 6px}',
    '.fd-pair > *{flex:1;min-width:0}',
    '.fd-err{margin:-2px 2px 10px;font-size:13.5px;color:var(--maple)}',
     
    '#foodnew{transform:translateY(100%)}',
    '#foodnew.on{transform:none}',
    '.fd-fh{margin:20px 2px 10px;font-size:16px;font-weight:600;color:var(--ink)}',
    '.fd-fh:first-child{margin-top:6px}',
    '.fd-fs{margin:14px 2px 8px;font-size:14px;font-weight:600;color:var(--sub)}',
    '.fd-dish{position:relative;margin:0 0 10px;padding:12px;border-radius:var(--r);background:var(--card);box-shadow:var(--shadow)}',
    '.fd-dish .fd-in{background:var(--card2)}',
    '.fd-dish .fd-in.fdn{padding-right:44px}',
    '.fd-dish .fd-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border:0;background:none;color:var(--sub);cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.fd-vbig{display:flex;gap:8px;margin:0 0 8px}',
    '.fd-vbig button{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--ink);font-family:inherit;font-size:15px;cursor:pointer}',
    '.fd-vbig button svg.i{width:17px;height:17px}',
    '.fd-vbig button.on{border-color:transparent;background:var(--maple-soft);color:var(--maple);font-weight:600}',
    '.fd-sum{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:52px;margin:16px 0 8px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:transparent;color:var(--ink);font-family:inherit;font-size:15px;text-align:left;cursor:pointer}',
    '.fd-sum .r{flex:none;display:flex;align-items:center;gap:4px;color:var(--sub);font-size:14px}',
    '.fd-sum .r svg.i{width:16px;height:16px;transition:transform .2s var(--e-out)}',
    '.fd-sum.open .r svg.i{transform:rotate(180deg)}',
    '.fd-cur{flex:none!important;width:64px;margin:0 0 8px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--ink);font-family:inherit;font-size:15px;cursor:pointer}',
    '.fd-photo{display:flex;align-items:center;gap:10px;margin:6px 0 4px}',
    '.fd-photo img{width:64px;height:64px;object-fit:cover;border-radius:10px}',
    '.fd-photo .fd-btn{display:inline-flex;align-items:center;gap:6px}',
    '.fd-photo svg.i{width:17px;height:17px}',
     
    '.fd-seg.sm{padding:2px;border-radius:12px}',
    '.fd-seg.sm button{position:relative;flex:none;min-height:36px;padding:0 12px;font-size:13.5px;border-radius:10px}',
    '.fd-seg.sm button::after{content:"";position:absolute;inset:-5px -2px}',    
     
    '.fd-dice{display:flex;flex-direction:column;box-sizing:border-box;height:272px;overflow:hidden;padding:16px;border-radius:var(--r);background:var(--card);box-shadow:var(--shadow)}',
    '.fd-dice .fd-dfoot{margin-top:auto;padding-top:14px}',
    '.fd-dice-hint{margin:0 0 12px;font-size:14.5px;line-height:1.6;color:var(--sub)}',
    '.fd-dpick{display:block;width:100%;min-height:44px;margin:0;padding:0;border:0;background:none;color:inherit;font-family:inherit;text-align:left;cursor:pointer}',
    'button.fd-dpick:active{opacity:.6}', 'div.fd-dpick{cursor:default}',    
    '.fd-fl{position:relative;display:block;margin:0 0 8px}',    
    '.fd-fl>span{position:absolute;left:13px;top:0;height:44px;display:flex;align-items:center;font-size:13px;color:var(--sub);pointer-events:none;z-index:1}',
    '.fd-fl>.fd-in{margin:0;padding-left:var(--fl,56px)}',
    '.fd-tch{width:15px;height:15px;margin-left:5px;vertical-align:-2px;color:var(--sub);fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s var(--e-out,ease-out)}',    
    '@media (max-width:359px){.fd-pair.fd-cs{flex-direction:column;gap:0}}',    
    '.fd-ferr{margin:-4px 2px 8px;font-size:13px;line-height:1.45;color:var(--maple)}', '.fd-nw{white-space:nowrap}', '.fd-tbtn[aria-expanded=true] .fd-tch{transform:rotate(180deg)}',
    '.fd-lrow{display:flex;gap:8px;align-items:flex-start}', '.fd-lrow>.fd-in{flex:1;min-width:0}', '.fd-lrow>.fd-del{margin-top:4px}', '.fd-lrow>.fd-btn{flex:none;min-height:44px}',
    '.fd-in[aria-invalid=true]{border-color:var(--maple)}',
    '#fdshopname{transition:opacity .18s var(--e-out,ease-out)}',
    '.fd-dname{display:flex;align-items:center;gap:6px;font-size:24px;font-weight:650;line-height:1.3;color:var(--ink);white-space:nowrap;overflow:hidden}',
    '.fd-dname b{font-weight:inherit;overflow:hidden;text-overflow:ellipsis}',
    '.fd-dname .fd-chev{width:20px;height:20px}',
    '.fd-dpick .fd-dmeta{display:block}',
    '.fd-dice.way .fd-dpick .fd-dmeta{white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;line-height:1.6}',    
    '.fd-dice .fd-wait{height:31px;width:46%;border-radius:8px;background:var(--card2)}',
    '.fd-dmeta{margin-top:4px;font-size:14px;line-height:1.5;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fd-dnotes{margin:10px 0 0;font-size:14.5px;line-height:1.55;color:var(--ink);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',    
    '.fd-dnotes span{display:block}',
    '.fd-dacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:10px}',    
    '.fd-dacts + .fd-dfoot{margin-top:0;padding-top:10px}',
    '.fd-dacts .fd-btn{min-height:40px;font-size:14px;position:relative}',
    '.fd-dacts .fd-btn::after{content:"";position:absolute;inset:-2px 0}',
    '.fd-dfoot .fd-link{min-height:44px;font-size:13px;padding:0 2px}',
    '.fd-dfoot{display:flex;align-items:center;gap:10px}',
    '.fd-dfoot .meta{flex:1;min-width:0;font-size:13px;line-height:1.5;color:var(--sub)}',
    '.fd-dicebtn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:7.6em;margin-left:auto;white-space:nowrap}',
    '.fd-dicebtn[aria-disabled=true]{opacity:.6}',
    '.fd-dicebtn svg.i{width:18px;height:18px}',
    '@keyframes fdroll{0%{transform:none}30%{transform:rotate(-1.5deg) scale(.985)}65%{transform:rotate(1deg)}100%{transform:none}}',
    '.fd-dice.roll{animation:fdroll .36s var(--e-out)}',
    '@media (prefers-reduced-motion:reduce){.fd-dice.roll{animation:none}}',
     
    '#fdmain{display:flow-root}',
    '.fdp :is(.chip,.fd-seg button,.fd-vbig button,.fd-sum,.fd-x,.fd-city,.fd-cur,.fd-search button,.fd-primary,.fd-btn,.fd-del,.fd-topbtn){transition-property:background-color,color,border-color,box-shadow,transform,opacity;transition-duration:.15s,.15s,.15s,.15s,.1s,.15s;transition-timing-function:var(--e-out,ease-out)}',
    '.fdp :is(.chip,.fd-seg button,.fd-vbig button,.fd-sum,.fd-x,.fd-city,.fd-cur,.fd-search button,.fd-primary,.fd-btn,.fd-del,.fd-topbtn):active{transform:scale(.96)}',
    '.fd-link{transition:opacity .1s}', '.fd-link:active{opacity:.55}',
    '.fd-list .fd-row:focus-visible,.fd-list button:focus-visible{outline-offset:-3px}',
    '.fd-trow{padding:0 14px 0 0}',
    '.fd-tbtn{flex:1;min-width:0;align-self:stretch;display:flex;flex-direction:column;justify-content:center;min-height:56px;padding:11px 0 11px 14px;border:0;background:none;color:inherit;font-family:inherit;text-align:left;cursor:pointer}',
    '.fd-tbtn .t{display:block;font-size:15.5px;line-height:1.35}', '.fd-tbtn .s{display:block;margin-top:2px;font-size:13.5px;line-height:1.5;color:var(--sub)}',
    '@keyframes fdte{from{opacity:0;transform:translateY(-6px)}}',
    '.fd-te{animation:fdte .2s var(--e-out,ease-out)}',
    '#fdadd:not([hidden]),#fddock:not([hidden]){animation:fdte .2s var(--e-out,ease-out)}',
    '.fd-in:disabled{opacity:.6}',
    '#fnRecent:not([hidden]){min-height:56px}',
    '#fnMoreBox{display:flow-root}',    
    '#fnRecent .chip.hide{display:none}',
    '.fd-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '#foodcities{transform:translateY(100%)}', '#foodcities.on{transform:none}',
    '@media (prefers-reduced-motion:reduce){.fd-te{animation:none!important}}',
    '@keyframes fdfade{from{opacity:0}}',
    '.fd-fade{animation:fdfade .18s var(--e-out,ease-out) backwards;animation-delay:var(--m6d,0ms)}',    
    '@media (prefers-reduced-motion:reduce){.fd-fade{animation:none}}',
    '#fdqx:not([hidden]){animation:fdfade .15s var(--e-out,ease-out)}',
    '@media (prefers-reduced-motion:reduce){#fdqx{animation:none!important}}',
    '.fd-room{pointer-events:none}',
    '.fd-undo{position:fixed;left:16px;right:16px;margin:0 auto;width:fit-content;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:center;gap:6px;max-width:calc(100vw - 32px);padding:6px 6px 6px 16px;border-radius:14px;background:var(--ink);color:var(--bg);box-shadow:0 8px 24px rgba(0,0,0,.2);font-size:14px;line-height:1.3;font-family:inherit;animation:fdte .2s var(--e-out,ease-out)}',
    '.fd-undo span{flex:1;min-width:0;white-space:normal;line-height:1.4}',
    '.fd-undo button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--bg);font-size:14px;font-weight:600;font-family:inherit;text-decoration:underline;cursor:pointer}',
    '.fd-te-k{display:flex;align-items:center;gap:8px;margin:0 0 8px}', '.fd-te-k > span{flex:none;font-size:13px;color:var(--sub)}',
    'select.fd-cur{appearance:none;-webkit-appearance:none;min-height:44px;text-align:center;text-align-last:center;padding:0 20px 0 6px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23998f86%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 9l6 6l6 -6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 7px center}',    
    '.fd-check{flex:none;width:18px;height:18px;fill:none;stroke:var(--maple);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}'
  ].join('\n');
  document.head.appendChild(css);

   
  var app, page, hist, shopP, mealP, form, citiesP;
  function top(id, title, opts) {
    opts = opts || {};
    var left = opts.noBack ? (opts.spacer ? '<span style="flex:none;width:52px" aria-hidden="true"></span>' : '') :     '<button class="iconbtn" data-close="' + id + '" aria-label="' + (opts.closeX ? '关上' : '返回') + '">' + svg(opts.closeX ? 'close' : 'back') + '</button>';
    return '<div class="top">' + left + '<div class="stamp" role="heading" aria-level="1">' + title + '</div>' + (opts.right || '') + '</div>';
  }
  function sub(id) { var el = document.createElement('div'); el.className = 'sub fdp'; el.id = id; return el; }
  function build() {
    app = document.getElementById('app');
    if (!app || $('foodpage')) return false;
    page = sub('foodpage');
    page.innerHTML = top('foodpage', TITLE, { noBack: SOLO, spacer: SOLO, right: '<button class="iconbtn fd-topbtn" id="fdtopdone" data-tedit style="visibility:hidden" tabindex="-1" aria-hidden="true">完成</button>' }) +    
      '<div class="fd-segbar"><div class="fd-seg">' +
      '<button data-v="today">时间线</button><button data-v="shops">店</button><button data-v="taste">口味</button></div></div>' +   
      '<div class="subwrap"><div id="fdmain"><p class="fd-empty">翻一下…</p></div><div class="fd-live" id="fdlive" aria-live="polite"></div></div>' +
      '<div class="fd-dock" id="fddock"><label class="fd-search">' + svg('search') +
      '<input id="fdq" type="search" placeholder="找店、找菜" autocomplete="off" enterkeyhint="search">' +
      '<button id="fdqx" aria-label="清掉" hidden>' + svg('close') + '</button></label>' +
      '<button class="fd-primary" id="foodadd">记一笔</button></div>' +
      '<div class="fd-dock col" id="fdadd" hidden><div class="fd-pair"><input class="fd-in" id="fdaddin" placeholder="写一样" autocomplete="off" style="margin:0;flex:3">' +
      '<input class="fd-in" id="fdaddnote" placeholder="备注" autocomplete="off" style="margin:0;flex:2"></div>' +
      '<div class="fd-pair" style="align-items:center"><div class="fd-seg" id="fdaddk">' +
      TORDER.map(function (k) { return '<button data-addk="' + k + '">' + TK[k] + '</button>'; }).join('') +
      '</div><button class="fd-primary" id="fdaddgo" style="flex:none">加</button></div></div>';
    hist = sub('foodhist');
    hist.innerHTML = top('foodhist', '更早', { right: '<span style="flex:none;width:44px" aria-hidden="true"></span>' }) + '<div class="subwrap"><div id="fdhistbody"></div></div>';
    shopP = sub('foodshop');
    shopP.innerHTML = top('foodshop', '<span id="fdshopname">店</span>', { right: '<button class="iconbtn fd-topbtn" id="fdshopedit">编辑</button>' }) +
      '<div class="subwrap"><div id="fdshopbody"></div></div>' +
      '<div class="fd-dock" id="fdshopdock"><button class="fd-primary fd-wide" id="fdagain">在这家再记一顿</button></div>';
    mealP = sub('foodmeal');
    mealP.innerHTML = top('foodmeal', '<span id="fdmealname">一顿</span>', { right: '<button class="iconbtn fd-topbtn" id="fdmealedit">编辑</button>' }) +
      '<div class="subwrap"><div id="fdmealbody"></div></div>';
    citiesP = sub('foodcities');
    citiesP.innerHTML = top('foodcities', '看哪座城', { closeX: true, right: '<span style="flex:none;width:44px" aria-hidden="true"></span>' }) + '<div class="subwrap"><div id="fdcitybody"></div></div>';
    form = sub('foodnew');
    form.innerHTML = buildForm();
    var ours = [page, hist, shopP, mealP, citiesP, form];
    function syncInert() {   
      var kids = [].slice.call(app.children);
      ours.forEach(function (p) {
        var on = p.classList.contains('on');
        p.inert = !on || ours.some(function (o) { return o !== p && o.classList.contains('on') && kids.indexOf(o) > kids.indexOf(p); });
      });
    }
    ours.forEach(function (p) {
      app.appendChild(p);
      new MutationObserver(syncInert).observe(p, { attributes: true, attributeFilter: ['class'] });
    });
    syncInert();
    wire();
    return true;
  }

   
  function openSub(el) {
    el.__from = document.activeElement;   
    app.appendChild(el);
    void el.offsetWidth;
    el.classList.add('on');
    setTimeout(function () { var bk = el.querySelector('.top [data-close]'); if (bk && bk.offsetParent) try { bk.focus({ preventScroll: true }); } catch (e) {} }, 320);   
  }
  function closeSub(el) {
    if (!el.classList.contains('on')) return;
    el.classList.remove('on');
    if (el === form) formUndoOff();
    if (window.navBack) window.navBack();
    var f = el.__from;
    if (f && f.isConnected) Promise.resolve().then(function () { if (!f.closest('.sub:not(.on)') && !f.closest('[inert]')) try { f.focus({ preventScroll: true }); } catch (e) {} });   
  }
  function isOn(el) { return el && el.classList.contains('on'); }

   
  var D = null, X = null;
  var view = 'today', scope = null, shopFilter = 'all', q = '', tasteEdit = false, tasteOpen = {}, openedNow = 0, tasteMore = {}, addKind = '';   
  var diceMode = 'dish', diceBy = { dish: null, way: null }, rolling = false, autoRolled = false, shownDice = '', onlyCuisine = '';   
  var banner = null, histLimit = 30, tlDays = 14, shopId = 0, shopEdit = false, mealId = 0, mealEdit = false;

  function index(d) {
    var x = { shop: {}, branch: {}, meal: {}, dish: {}, byMeal: {}, byDish: {}, byBranch: {}, branchesOf: {}, dishesOf: {}, say: {} };
    d.shops.forEach(function (s) { x.shop[s.id] = s; x.branchesOf[s.id] = []; x.dishesOf[s.id] = []; });
    d.branches.forEach(function (b) { x.branch[b.id] = b; (x.branchesOf[b.shop_id] = x.branchesOf[b.shop_id] || []).push(b); x.byBranch[b.id] = []; });
    d.meals.forEach(function (m) { x.meal[m.id] = m; x.byMeal[m.id] = []; if (m.branch_id && x.byBranch[m.branch_id]) x.byBranch[m.branch_id].push(m); });
    d.dishes.forEach(function (ds) { x.dish[ds.id] = ds; x.byDish[ds.id] = []; (x.dishesOf[ds.shop_id] = x.dishesOf[ds.shop_id] || []).push(ds); });
    d.logs.forEach(function (l) { (x.byMeal[l.meal_id] = x.byMeal[l.meal_id] || []).push(l); if (l.dish_id) (x.byDish[l.dish_id] = x.byDish[l.dish_id] || []).push(l); });
    Object.keys(x.dishesOf).forEach(function (k) { x.dishesOf[k] = x.dishesOf[k].filter(function (ds) { return x.byDish[ds.id].length; }); });   
    return x;
  }
  function here() { return (D && D.here) || { city: '', today: new Date().toISOString().slice(0, 10) }; }
  function curCity() { return scope === null ? (here().city || '') : scope; }   
  

  var NZ = /新西兰|克赖斯特彻奇|皇后镇|瓦纳卡|特卡波|奥克兰|惠灵顿|但尼丁|christchurch|queenstown|wanaka|tekapo|auckland|wellington|dunedin/i;
  function isRegion(c) { return c === '国内'; }
  function inC(city, c) { return !c || (isRegion(c) ? !!city && /[\u4e00-\u9fff]/.test(city) && !AU.test(city) && !NZ.test(city) : city === c); }
  function realCity() {   
    var hc = here().city || '';
    if (!isRegion(hc)) return hc;
    var m = D.meals.filter(function (x) { return x.city && !isRegion(x.city) && inC(x.city, hc); }).sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; })[0];
    return m ? m.city : '';
  }
  function shopOfMeal(m) { var b = m.branch_id && X.branch[m.branch_id]; return b ? X.shop[b.shop_id] : null; }
  function mealKey(m) { return m.eaten_on + '|' + (SLOTS.indexOf(m.slot) < 0 ? 9 : SLOTS.indexOf(m.slot)) + '|' + ('00000000' + m.id).slice(-8); }
  function dishName(l) { return l.dish_id ? (X.dish[l.dish_id] || {}).name : l.name; }
  function whereOf(m) {
    var s = shopOfMeal(m), b = m.branch_id && X.branch[m.branch_id];
    return s ? s.name + (b && b.area ? ' · ' + b.area : '') : (m.place || '没写在哪');   
  }
   
  function stat(logs) {
    var r = { n: 0, good: 0, meh: 0, bad: 0, last: null, note: '', price: null, date: '', cities: {}, trail: [] };
    logs.slice().sort(function (a, b) { return (mealKey(X.meal[a.meal_id]) + a.id) < (mealKey(X.meal[b.meal_id]) + b.id) ? -1 : 1; })
      .forEach(function (l) {
        var m = X.meal[l.meal_id];
        r.n++;
        if (l.verdict) { r[l.verdict]++; r.last = l.verdict; r.trail.push([m ? m.eaten_on : '', l.verdict]); }
        if (l.note) r.note = l.note;
        if (l.price != null) r.price = l.price;
        if (m) { r.date = m.eaten_on; if (m.city) r.cities[m.city] = 1; }
      });
    r.mixed = !!(r.good && r.bad);   
    return r;
  }
  function wave(st) {    
    return st.mixed ? '时好时坏：' + st.trail.slice(-4).map(function (t) { return short(t[0]) + V[t[1]]; }).join('、') : '';
  }
  function cities() {
    var cs = {};
    D.meals.forEach(function (m) { if (m.city) cs[m.city] = (cs[m.city] || 0) + 1; });
    D.branches.forEach(function (b) { if (b.city && !cs[b.city]) cs[b.city] = 0; });
    var hc = here().city;
    return Object.keys(cs).sort(function (a, b) { return (hc ? inC(b, hc) - inC(a, hc) : 0) || cs[b] - cs[a]; }).map(function (c) { return { city: c, n: cs[c] }; });
  }
  function shopInCity(s, c) { return !c || (X.branchesOf[s.id] || []).some(function (b) { return inC(b.city, c); }); }
  function mealsOfShop(s) {
    var ms = [];
    (X.branchesOf[s.id] || []).forEach(function (b) { ms = ms.concat(X.byBranch[b.id] || []); });
    return ms.sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; });
  }
  function shopInfo(s, c) {
    var ms = mealsOfShop(s).filter(function (m) { return inC(m.city, c); });
    var ds = (X.dishesOf[s.id] || []).map(function (d) { return { d: d, st: stat(X.byDish[d.id] || []) }; });
    return { ms: ms, ds: ds, bad: ds.filter(function (x) { return x.st.last === 'bad'; }), good: ds.filter(function (x) { return x.st.last === 'good'; }) };
  }
  

  function mealSay(m) {   
    if (m.verdict) return m.verdict;
    var g = 0, b = 0, n = 0;
    (X.byMeal[m.id] || []).forEach(function (l) { if (l.verdict) { n++; if (l.verdict === 'good') g++; else if (l.verdict === 'bad') b++; } });
    return g ? 'good' : b ? 'bad' : n ? 'meh' : null;
  }
  function shopSay(s) {
    if (!s) return { v: null, auto: false };
    if (X.say[s.id]) return X.say[s.id];
    var pin = s.verdict || '', at = s.verdict_at || '~', ms = mealsOfShop(s), r = { v: pin || null, auto: false };
    for (var i = 0; i < ms.length; i++) {
      var v = mealSay(ms[i]);
      if (!v || (pin && !(String(ms[i].created_at || '') > at))) continue;
      r = { v: v, auto: true }; break;
    }
    return (X.say[s.id] = r);
  }
  function rec(s) { return shopSay(s).v === 'good'; }                          
  function black(s) { var r = shopSay(s); return r.v === 'bad' && !r.auto; }   
   
  function badList(c) {
    var out = [];
    D.shops.forEach(function (s) {
      if (black(s) && shopInCity(s, c)) out.push({ shop: s, name: s.name, why: s.note || '整家拉黑', tag: '拉黑', date: (mealsOfShop(s)[0] || {}).eaten_on || String(s.verdict_at || '').slice(0, 10) });
    });
    D.dishes.forEach(function (d) {
      var s = X.shop[d.shop_id], st = stat(X.byDish[d.id] || []);
      if (st.last === 'bad' && !(s && black(s)) && (!c || Object.keys(st.cities).some(function (x) { return inC(x, c); }))) out.push({ shop: s, name: d.name + (s ? ' · ' + s.name : ''), why: [wave(st), st.note].filter(Boolean).join(' · '), tag: '踩雷', date: st.date });
    });
    var seen = {};   
    D.meals.slice().sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; }).forEach(function (m) {
      var s = shopOfMeal(m);
      if (m.verdict !== 'bad' || !s || black(s) || seen[s.id] || !inC(m.city, c)) return;
      if ((X.byMeal[m.id] || []).some(function (l) { return l.verdict === 'bad'; })) return;
      seen[s.id] = 1;
      out.push({ shop: s, name: s.name + ' · 这顿整体', why: m.note || short(m.eaten_on) + ' 那顿', tag: '踩雷', date: m.eaten_on });
    });
    return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function vw(v) { return v ? ' <b class="fd-vw ' + v + '">' + V[v] + '</b>' : ''; }
  function tname(t) {   
    var sc = (t.scope || '').trim();
    if (!sc) return t.item;
    return sc + ({ love: '加', hate: '里不要', never: '里不能有' }[t.kind] || ' · ') + t.item;
  }
  function tasteOf(k) { return (D.taste || []).filter(function (t) { return t.kind === k; }).sort(function (a, b) { return b.id - a.id; }); }

   
  var pend = null;
  function cascade(d, kind, id) {
    var drop = { shop: {}, branch: {}, meal: {}, dish: {} };
    if (kind === 'shop') { drop.shop[id] = 1; d.branches.forEach(function (b) { if (b.shop_id === id) drop.branch[b.id] = 1; }); d.dishes.forEach(function (x) { if (x.shop_id === id) drop.dish[x.id] = 1; }); }
    if (kind === 'branch') drop.branch[id] = 1;
    d.meals.forEach(function (m) { if ((kind === 'meal' && m.id === id) || drop.branch[m.branch_id]) drop.meal[m.id] = 1; });
    return Object.assign({}, d, {
      shops: d.shops.filter(function (x) { return !drop.shop[x.id]; }), branches: d.branches.filter(function (x) { return !drop.branch[x.id]; }),
      meals: d.meals.filter(function (x) { return !drop.meal[x.id]; }), dishes: d.dishes.filter(function (x) { return !drop.dish[x.id]; }),
      logs: d.logs.filter(function (l) { return !drop.meal[l.meal_id] && !(l.dish_id && drop.dish[l.dish_id]) && !(kind === 'log' && l.id === id); }),
      taste: kind === 'taste' ? (d.taste || []).filter(function (t) { return t.id !== id; }) : d.taste
    });
  }
  function undoBar(text, onUndo) {
    var old = document.getElementById('fdundo'); if (old) old.remove();
    var ts = document.getElementById('toast'); if (text && ts) ts.classList.remove('on');   
    if (!text) return;
    var el = document.createElement('div'); el.id = 'fdundo'; el.className = 'fd-undo'; el.setAttribute('role', 'status');
    el.style.bottom = 'calc(' + ($('fdadd') && !$('fdadd').hidden && isOn(page) && !isOn(form) ? 140 : 82) + 'px + env(safe-area-inset-bottom,0px))';
    el.innerHTML = '<span>' + esc(text) + '</span><button type="button">撤销</button>';
    el.querySelector('button').addEventListener('click', onUndo);
    var hold = function () { if (pend) clearTimeout(pend.timer); }, go = function () { if (pend) { clearTimeout(pend.timer); pend.timer = setTimeout(function () { flushDel(); }, 5000); } };
    el.addEventListener('pointerenter', hold); el.addEventListener('focusin', hold); el.addEventListener('pointerleave', go); el.addEventListener('focusout', go);
    document.body.appendChild(el);
    return el;
  }
  function formUndoOff() { var u = document.getElementById('fdundo'); if (u && u.dataset.form) u.remove(); }   
  function flushDel(keep) {    
    if (!pend) return Promise.resolve();
    var p0 = pend; pend = null; clearTimeout(p0.timer); undoBar(null);
    return fetch('/api/food/del', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: p0.kind, id: p0.id }), keepalive: !!keep })
      .then(function (r) { if (!r.ok) throw new Error('没删成 ' + r.status); }).catch(function (e) { say(e.message); }).then(function () { if (!keep) return load(true); });
  }
  function softDel(kind, id, label) {
    flushDel();
    pend = { kind: kind, id: id };
    D = cascade(D, kind, id); X = index(D);
    if (kind === 'shop') closeSub(shopP);
    if (kind === 'meal') closeSub(mealP);
    if (kind === 'taste') delete tasteOpen[id];
    render(false);
    pend.timer = setTimeout(function () { flushDel(); }, 5000);
    undoBar('删掉了' + label, function () { var p0 = pend; if (!p0) return; clearTimeout(p0.timer); pend = null; undoBar(null); say('回来了'); load(true); });
  }
  window.addEventListener('pagehide', function () { flushDel(true); });

  function load(quiet) {
    return api('/api/food').then(function (d) { D = pend ? cascade(d, pend.kind, pend.id) : d; X = index(D); render(quiet !== true); })
      .catch(function (e) { if (!D) $('fdmain').innerHTML = '<p class="fd-empty">没翻开：' + esc(e.message) + '</p><div class="fd-acts" style="justify-content:center"><button class="fd-btn" data-retry>再试一次</button></div>'; else say(e.message); });
  }

   
  var anchorKey = null, scrollOf = {}, searchFrom = null, fromBadall = false;
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var KEYS = ['data-topen', 'data-tedit', 'data-shop', 'data-meal', 'data-sf', 'data-tmore', 'data-dm', 'data-roll', 'data-tek', 'data-sv',
    'data-ms', 'data-mh', 'data-mv', 'data-lv', 'data-addk', 'data-bnok', 'data-bnblack', 'data-fgo', 'data-del', 'data-city', 'data-dpick', 'data-donly'];
  function keyOf(el) {
    for (var n = el; n && n.getAttribute; n = n.parentElement) {
      for (var i = 0; i < KEYS.length; i++) if (n.hasAttribute(KEYS[i])) { var v = n.getAttribute(KEYS[i]); return '[' + KEYS[i] + (v ? '="' + v.replace(/"/g, '\\"') + '"' : '') + ']'; }
      if (n.classList.contains('subwrap')) break;
    }
    return null;
  }
  function typingIn(box) { var a = document.activeElement; return !!(a && box.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function rebuild(box, html, redo) {    
    if (typingIn(box)) { box.__redo = redo || null; return false; }
    box.__redo = null;
    var sw = box.closest('.subwrap'), a = anchorKey && sw ? sw.querySelector(anchorKey) : null, before = a ? a.getBoundingClientRect().top : 0;
    var f = document.activeElement, fk = f && box.contains(f) ? keyOf(f) : null;
    box.innerHTML = html;
    nameInputs(box); syncPressed(box);
    if (a) { var n = sw.querySelector(anchorKey); if (n) { var d = n.getBoundingClientRect().top - before; if (Math.abs(d) > 0.5) sw.scrollTop += d; } }
    if (fk) { var g = box.querySelector(fk); if (!g && /data-(dpick|donly)/.test(fk)) g = box.querySelector('[data-roll]'); if (!g && /data-del="log:/.test(fk)) g = box.querySelector('[data-newlog]'); if (g) try { g.focus({ preventScroll: true }); } catch (e) {} }   
    return true;
  }
  function swOf(el) { return el.querySelector('.subwrap'); }
  function syncPressed(root) { [].forEach.call(root.querySelectorAll('[data-sf], [data-addk], [data-sv], [data-ms], [data-mh], [data-mv], [data-lv], [data-tek], [data-dm]'), function (b) { b.setAttribute('aria-pressed', b.classList.contains('on')); }); }
  function nameInputs(root) { [].forEach.call(root.querySelectorAll('input.fd-in, textarea.fd-in, select.fd-cur, #fdq, #fdaddin, #fdaddnote'), function (i) { if (!i.getAttribute('aria-label') && i.placeholder) i.setAttribute('aria-label', i.placeholder); }); }
   
  var EO = 'cubic-bezier(.22,.61,.36,1)', EI = 'cubic-bezier(.4,0,1,1)';
  function grow(el, ms) {
    if (RM || !el || !el.animate) return;
    var h = el.offsetHeight, cs = getComputedStyle(el);
    el.style.overflow = 'hidden';
    var an = el.animate([{ height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', marginBottom: '0px' },
      { height: h + 'px', opacity: 1, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginBottom: cs.marginBottom }], { duration: ms || 240, easing: EO });
    an.onfinish = an.oncancel = function () { el.style.overflow = ''; };
  }
  function fold(el, done, ms) {   
    if (RM || !el || !el.animate) { done(); return; }
    el.style.overflow = 'hidden';
    var an = el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', marginBottom: '0px', marginTop: '0px' }],
      { duration: ms || 200, easing: EI, fill: 'forwards' });
    an.onfinish = function () { done(); };
  }
  

  function addRoom(sw, need) {
    if (!sw || !(need > 0.5)) return;
    var sp = sw.querySelector(':scope > .fd-room');
    if (!sp) { sp = document.createElement('div'); sp.className = 'fd-room'; sp.setAttribute('aria-hidden', 'true'); sw.appendChild(sp); }
    sp.style.height = (sp.offsetHeight + need) + 'px';
    if (sw.__room) return;
    sw.__room = function () {   
      var h = sp.offsetHeight, left = Math.max(0, Math.min(h, sw.scrollTop + sw.clientHeight - (sw.scrollHeight - h)));
      if (left < h) sp.style.height = left + 'px';
      if (left <= 0) dropRoom(sw);
    };
    sw.addEventListener('scroll', sw.__room, { passive: true });
  }
  function dropRoom(sw) {
    var sp = sw && sw.querySelector(':scope > .fd-room'); if (sp) sp.remove();
    if (sw && sw.__room) { sw.removeEventListener('scroll', sw.__room); sw.__room = null; }
  }
  function keepRoom(sw, lost) { if (sw) addRoom(sw, lost - (sw.scrollHeight - sw.scrollTop - sw.clientHeight)); }   
  function holdAt(sw, st) { if (!sw) return; addRoom(sw, st + sw.clientHeight - sw.scrollHeight); if (Math.abs(sw.scrollTop - st) > 0.5) sw.scrollTop = st; }   
  function goView(v, top) {    
    var sw = swOf(page);
    if (!q) scrollOf[view] = sw.scrollTop;
    dropRoom(sw);
    if (v !== 'shops' && fromBadall) { shopFilter = 'all'; fromBadall = false; }
    view = v; q = ''; searchFrom = null; $('fdq').value = ''; $('fdqx').hidden = true; tasteEdit = false; tasteOpen = {}; anchorKey = null;
    render(true);
    sw.scrollTop = top ? 0 : (scrollOf[v] || 0);
  }

   
  function render(anim) {
    if (!D) return;
    [].forEach.call(page.querySelectorAll('.fd-seg [data-v]'), function (b) { var on = !q && b.dataset.v === view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });   
    var box = $('fdmain');
    var did = rebuild(box, q ? drawSearch() : view === 'today' ? drawToday() : view === 'shops' ? drawShops() : drawTaste(), function () { render(false); });
    var editing = view === 'taste' && tasteEdit && !q;
    $('fddock').hidden = editing;
    var anyOpen = Object.keys(tasteOpen).some(function (k) { return tasteOpen[k]; });
    var swp = swOf(page), st0 = swp.scrollTop;   
    $('fdadd').hidden = !editing || anyOpen;
    var td = $('fdtopdone'); td.style.visibility = editing ? 'visible' : 'hidden'; td.tabIndex = editing ? 0 : -1; td.setAttribute('aria-hidden', !editing);   
    [].forEach.call($('fdaddk').children, function (b) { b.classList.toggle('on', b.dataset.addk === addKind); b.setAttribute('aria-pressed', b.dataset.addk === addKind); });
    $('fdaddgo').textContent = addKind ? '加到' + TK[addKind] : '先选一档';
    $('fdaddgo').disabled = !addKind;
    if (anim && did) stamp(box);
    if (did && view === 'taste' && !tasteEdit && !q && !autoRolled && !diceBy.dish) { autoRolled = true; rollDice(true); }   
    if (did && openedNow) {   
      var ob = box.querySelector('[data-topen="' + openedNow + '"]'), te = ob && ob.closest('.fd-trow').nextElementSibling, sw = swOf(page);
      openedNow = 0;
      if (te && !te.classList.contains('fd-te')) te = null;
      if (te) {
        var over = te.getBoundingClientRect().bottom - sw.getBoundingClientRect().bottom + 12;
        grow(te, 220);
        holdAt(sw, st0);   
        if (over > 0) { box.style.paddingBottom = over + 'px'; sw.scrollBy({ top: over, behavior: RM ? 'auto' : 'smooth' }); setTimeout(function () { box.style.paddingBottom = ''; }, 360); }   
      }   
    }
    if (isOn(hist)) renderHist();
    if (isOn(shopP)) renderShop();
    if (isOn(mealP)) renderMeal();
    if (isOn(citiesP)) renderCities();
  }
  function stamp(box) {    
    [].forEach.call(box.children, function (el, i) { el.style.setProperty('--m6d', Math.min(i, 3) * 30 + 'ms'); el.classList.add('fd-fade'); });   
  }
  function cityBtn() {
    var cs = cities(), c = curCity();
    if (cs.length < 2) return c ? '<span class="meta">' + esc(c) + '</span>' : '';
    return '<button class="fd-city" data-fgo="cities">' + esc(c || '哪座城都算') + svg('down') + '</button>';
  }
  function mealRow(m) {
    var logs = X.byMeal[m.id] || [];
    var ds = logs.map(function (l) { return esc(dishName(l)) + vw(l.verdict); }).join(' · ') || esc(m.note || '');
    if (m.verdict) ds += (ds ? ' · ' : '') + '整体' + vw(m.verdict);
    return '<button class="fd-row" data-meal="' + m.id + '"><span class="fd-slot">' + esc(m.slot || '一顿') + '</span>' +
      '<span class="fd-main"><span class="t">' + esc(whereOf(m)) + '</span>' + (ds ? '<span class="s">' + ds + '</span>' : '') + '</span>' +
      (m.total != null ? '<span class="fd-amt">' + money(m.total, m.currency) + '</span>' : '') +
      '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
  }
  function badRow(b) {
    return '<button class="fd-row" data-shop="' + (b.shop ? b.shop.id : '') + '"><span class="fd-main"><span class="t">' + esc(b.name) + '</span>' +
      (b.why ? '<span class="s">' + esc(b.why) + '</span>' : '') + '</span><span class="fd-tag bad">' + b.tag + '</span><svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
  }
  function drawToday() {   

    var t = here().today, h = '';
    if (banner && banner.shopId && !X.shop[banner.shopId]) banner = null;   
    if (banner) {
      h += '<div class="fd-banner"><p>记下了。<b>' + esc(banner.names.join('、')) + '</b> 放进别点了，下回替你挡。</p><div class="fd-acts">' +
        (banner.shopId && X.shop[banner.shopId] && !black(X.shop[banner.shopId]) ? '<button class="fd-btn" data-bnblack="' + banner.shopId + '">这家整家拉黑</button>' : '') +
        '<button class="fd-btn" data-bnok>好</button></div></div>';
    }
    var by = {}, days = [t];
    by[t] = [];
    D.meals.slice().sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; }).forEach(function (m) {
      var d = m.eaten_on >= t ? t : m.eaten_on;
      if (!by[d]) { by[d] = []; days.push(d); }
      by[d].push(m);
    });
    var wk = D.meals.filter(function (m) { var dd = (new Date(t) - new Date(m.eaten_on)) / 864e5; return dd < 7 && m.slot !== '纯记录'; }).length;
    days.slice(0, tlDays).forEach(function (d, k) {
      var ms = by[d].slice().reverse();   
      h += '<section class="fd-sec"><div class="fd-sh"><h2' + (k ? ' style="font-size:16px"' : '') + '>' + dayName(d, t) + '</h2>' +
        (!k && wk ? '<span class="meta fd-right">近 7 天 ' + wk + ' 顿</span>' : '') + '</div>' +
        (ms.length ? '<div class="fd-list">' + ms.map(mealRow).join('') + '</div>' : '<p class="fd-empty">今天还没记。</p>') + '</section>';
    });
    if (days.length > tlDays) h += '<button class="fd-link" data-tlmore>还有 ' + (days.length - tlDays) + ' 天 ›</button>';
    return h;
  }
  function diceCard() {
    var dice = diceBy[diceMode];
    var btn = '<button class="fd-btn fd-dicebtn" data-roll aria-disabled="' + rolling + '">' + svg('dice') + (dice ? '再丢一次' : '丢一下') + '</button>';
    if (!dice && (rolling || (diceMode === 'dish' && !autoRolled))) return '<div class="fd-dice"><div class="fd-wait"></div><div class="fd-dfoot">' + btn + '</div></div>';   
    if (!dice) return '<div class="fd-dice"><p class="fd-dice-hint">' + (diceMode === 'way' ? '不知道吃哪一路，丢一个方向：川菜、日料、韩餐…' : '照你的口味丢一道，不能吃的、不爱吃的先剔掉。') + '</p><div class="fd-dfoot">' + btn + '</div></div>';
    if (dice.empty) return '<div class="fd-dice"><p class="fd-dice-hint">照你的口味剔完，一道都不剩了。去口味里看看是不是剔多了。</p><div class="fd-dfoot">' + btn + '</div></div>';
    var main = dice.mode === 'way' ? dice.cuisine : dice.name;
    var KL = { 饭: '饭', 面粉: '面 · 粉', 菜: '', 汤粥: '汤 · 粥', 小吃: '小吃', 锅: '锅' };
    var pre = dice.mode === 'way' ? dice.cuisine.replace(/(菜|餐|料理)$/, '') : '';   
    var meta = dice.mode === 'way' ? '比如 ' + dice.examples.map(function (x) { return pre.length >= 2 && x.indexOf(pre) === 0 && x.length > pre.length + 1 ? x.slice(pre.length) : x; }).join('、') : dice.cuisine + (KL[dice.dish_kind] ? ' · ' + KL[dice.dish_kind] : '');
    var dk = dice.mode + ':' + (dice.name || dice.cuisine), fresh = dk !== shownDice; shownDice = dk;   
    return '<div class="fd-dice' + (dice.mode === 'way' ? ' way' : '') + (fresh ? ' fd-fade' : '') + '" aria-live="polite"><div class="fd-dpick"><span class="fd-dname"><b>' + esc(main) + '</b></span><span class="fd-dmeta">' + esc(meta) + '</span></div>' +
      ((dice.notes || []).length ? '<p class="fd-dnotes">' + dice.notes.map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('') + '</p>' : '') +
      '<div class="fd-dacts">' + (dice.mode === 'way' ? '<button class="fd-btn" data-dpick>只在' + esc(dice.cuisine) + '里丢一道 ›</button>'
        : (garnish(dice) ? '<button class="fd-btn" data-dcopy>复制备注</button>' : '') + '<button class="fd-btn" data-dpick>就吃这个，记一笔 ›</button>') + '</div>' +
      '<div class="fd-dfoot"><span class="meta">' + (dice.mode === 'way' ? '<span class="fd-nw">' + dice.cuisines + ' 个菜系里丢的</span> · <span class="fd-nw">按口味剔掉 ' + dice.removed + ' 道菜</span>'
        : dice.only ? '只在' + esc(dice.only) + '里 · ' + dice.count + ' 道 <button class="fd-link" data-donly>不限 ›</button>'
        : '<span class="fd-nw">' + dice.count + ' 道里丢的</span>' + (dice.removed ? ' · <span class="fd-nw">按口味剔掉 ' + dice.removed + ' 道</span>' : '')) + '</span>' + btn + '</div></div>';
  }
  function garnish(dice) {    
    var n = (dice.notes || []).filter(function (x) { return x.indexOf('备注') >= 0; })[0];
    return n ? n.replace(/^.*?备注[：:]\s*/, '') : '';
  }
  function rollDice(quiet, want, tries) {
    if (rolling) return;
    rolling = true;
    var mode = diceMode, prev = diceBy[mode];
    api('/api/food/dice', { mode: mode, want: want || '', only: mode === 'dish' ? onlyCuisine : '' }).then(function (r) {
      if (!quiet && !want && prev && !r.empty && (tries || 0) < 3 && (mode === 'way' ? r.cuisine === prev.cuisine : r.name === prev.name)) { rolling = false; rollDice(quiet, want, (tries || 0) + 1); return; }   
      diceBy[mode] = r; rolling = false; render(false);
      if (quiet) return;   
      $('fdlive').textContent = r.empty ? '一道都不剩了' : r.mode === 'way' ? '丢到' + r.cuisine : '丢到' + r.name;
      var card = page.querySelector('.fd-dice');
      if (card) { card.classList.remove('roll'); void card.offsetWidth; card.classList.add('roll'); }
      try { if (typeof window.haptic === 'function') window.haptic(); else if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}   
    }).catch(function (er) { rolling = false; say(er.message); render(false); });
  }
  function tasteCloud(limit, kinds) {
    var h = '', any = false;
    (kinds || TORDER).forEach(function (k) {
      var rows = tasteOf(k);
      if (!rows.length) return;
      any = true;
      var lim = k === 'never' || tasteMore[k] || rows.length <= limit + 2 ? rows.length : limit, shown = rows.slice(0, lim);
      h += '<div class="fd-tg fd-tg-' + k + '"><h3>' + TK[k] + '</h3><div class="fd-cloud">' + shown.map(function (t) {
        return '<span class="fd-chip">' + esc(tname(t)) + (t.note ? '<small>' + esc(t.note) + '</small>' : '') + '</span>';
      }).join('') + '</div>' + (rows.length > lim ? '<button class="fd-link" data-tmore="' + k + '">还有 ' + (rows.length - lim) + ' 样 ›</button>'
        : tasteMore[k] && k !== 'never' && rows.length > limit + 2 ? '<button class="fd-link" data-tmore="' + k + '">收起</button>' : '') + '</div>';
    });
    return any ? h : '<p class="fd-empty">还没写。点「编辑」写几样，或者在聊天里说一句「我不吃香菜」。</p>';
  }

  
  function drawShops() {
    var c = curCity();
    var h = '<div class="fd-filter"><div class="chips chips2" style="margin:0;padding:0;overflow:visible">' +
      [['all', '全部'], ['good', '认准'], ['bad', '别点']].map(function (p) { return '<button class="chip' + (shopFilter === p[0] ? ' on' : '') + '" data-sf="' + p[0] + '">' + p[1] + '</button>'; }).join('') +
      '</div>' + '<span class="fd-right">' + cityBtn() + '</span></div>';
    var list = D.shops.filter(function (s) { return shopInCity(s, c); }).map(function (s) { var i = shopInfo(s, c); i.s = s; return i; }).filter(function (i) {
      return shopFilter === 'all' || (shopFilter === 'good' ? rec(i.s) : (black(i.s) || i.bad.length || i.ms.some(function (m) { return m.verdict === 'bad'; })));
    }).sort(function (a, b) {   
      var ka = a.ms[0] ? mealKey(a.ms[0]) : '', kb = b.ms[0] ? mealKey(b.ms[0]) : '';
      return ka < kb ? 1 : ka > kb ? -1 : b.ms.length - a.ms.length;
    });
    if (!list.length) {
      return h + '<p class="fd-empty">' + (shopFilter === 'bad' ? '这里还没有拉黑的店、踩过的雷。' : shopFilter === 'good' ? '还没认准哪家。去一家店的页面，点「编辑」就能认准它。' : '还没记过店。点「记一笔」，吃过的店就会出现在这儿。') + '</p>';
    }
    var groups = {}, order = [];
    list.forEach(function (i) {
      var keys = c && !isRegion(c) ? [c] : (X.branchesOf[i.s.id] || []).map(function (b) { return b.city; }).filter(function (v, k, a) { return inC(v, c) && a.indexOf(v) === k; });
      if (!keys.length) keys = ['没写在哪'];
      keys.forEach(function (k) { if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(i); });
    });
    order.forEach(function (g) {
      if (!c || isRegion(c)) h += '<div class="fd-gh">' + esc(g) + '</div>';
      h += '<div class="fd-list">' + groups[g].map(shopRow).join('') + '</div>';
    });
    return h;
  }
  function shopRow(i) {
    var s = i.s, areas = (X.branchesOf[s.id] || []).map(function (b) { return b.area; }).filter(Boolean).filter(function (v, k, a) { return a.indexOf(v) === k; });
    var meta = [s.cuisine, areas.join('、'), i.ms.length ? short(i.ms[0].eaten_on) + (i.ms.length > 1 ? ' · 来过 ' + i.ms.length + ' 次' : '') : mealsOfShop(s).length ? '' : '没吃过'].filter(Boolean).map(esc).join(' · ');   
    var badline = i.bad.length ? '<span class="s"><b class="fd-vw bad">踩雷</b> ' + i.bad.map(function (x) { return esc(x.d.name); }).join('、') + '</span>' : '';
    return '<button class="fd-row" data-shop="' + s.id + '"><span class="fd-main"><span class="t">' + esc(s.name) + '</span>' +
      (meta ? '<span class="s">' + meta + '</span>' : '') + badline + '</span>' +
      (black(s) ? '<span class="fd-tag bad">拉黑</span>' : rec(s) ? '<span class="fd-tag">认准</span>' : '') +
      '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
  }

  
  function drawTaste() {
    if (!tasteEdit) {
      var h = '<section class="fd-sec"><div class="fd-sh"><h2>这顿吃什么</h2><div class="fd-seg sm fd-right">' +   
        [['dish', '一道菜'], ['way', '一个方向']].map(function (p) { return '<button class="' + (diceMode === p[0] ? 'on' : '') + '" data-dm="' + p[0] + '" aria-pressed="' + (diceMode === p[0]) + '">' + p[1] + '</button>'; }).join('') +
        '</div></div>' + diceCard() + '</section>';
      h += '<section class="fd-sec"><div class="fd-sh"><h2>我的口味</h2><button class="iconbtn fd-topbtn fd-right" data-tedit>编辑</button></div>' + tasteCloud(12) + '</section>';
      [['goodx', '吃到好吃的', goodList(), ''], ['badx', '踩过的雷', badList(''), 1]].forEach(function (g) {   
        var all = g[2], lim = tasteMore[g[0]] || all.length <= 10 ? all.length : 8;
        if (!all.length) return;
        h += '<section class="fd-sec"><div class="fd-sh"><h2>' + g[1] + '</h2></div><div class="fd-list">' + all.slice(0, lim).map(function (x) { return sayRow(x, g[3] ? x.tag : ''); }).join('') + '</div>' +
          (all.length > lim ? '<button class="fd-link" data-tmore="' + g[0] + '">还有 ' + (all.length - lim) + ' 样 ›</button>' : tasteMore[g[0]] && all.length > 10 ? '<button class="fd-link" data-tmore="' + g[0] + '">收起</button>' : '') + '</section>';
      });
      return h;
    }
    var e = '<section class="fd-sec"><div class="fd-sh"><h2>改口味</h2></div>';   
    TORDER.forEach(function (k) {
      var rows = tasteOf(k);
      e += '<div class="fd-tg"><h3>' + TK[k] + '</h3>' + (rows.length ? '<div class="fd-list">' + rows.map(function (t) {
        var open = !!tasteOpen[t.id];
        return '<div class="fd-row fd-trow"><button class="fd-tbtn" data-topen="' + t.id + '" aria-expanded="' + open + '">' +
          '<span class="t">' + esc(tname(t)) + svg('down', 'fd-tch') + '</span>' + (t.note ? '<span class="s">' + esc(t.note) + '</span>' : '') + '</button>' +
          '<button class="fd-del" data-del="taste:' + t.id + '" aria-label="删掉 ' + esc(tname(t)) + '">删</button></div>' +
          (open ? '<div class="fd-te">' + fl('名字', '<input class="fd-in" data-tei="item" data-id="' + t.id + '" value="' + esc(tname(t)) + '">') +
            '<div class="fd-te-k"><span>放在</span><div class="fd-seg sm">' + TORDER.map(function (kk) { return '<button class="' + (t.kind === kk ? 'on' : '') + '" aria-pressed="' + (t.kind === kk) + '" data-tek="' + t.id + ':' + kk + '">' + TK[kk] + '</button>'; }).join('') + '</div></div>' +
            '<div style="margin-bottom:-8px">' + fl('备注', '<input class="fd-in" data-tei="note" data-id="' + t.id + '" value="' + esc(t.note || '') + '">') + '</div></div>' : '');
      }).join('') + '</div>' : '<p class="fd-empty">还没写。</p>') + '</div>';
    });
    return e + '</section>';
  }
  function items() {
    var out = [];
    D.dishes.forEach(function (d) { var s = X.shop[d.shop_id]; out.push({ name: d.name, shop: s, where: s ? s.name : '', st: stat(X.byDish[d.id] || []) }); });
    var by = {};
    D.logs.forEach(function (l) { if (!l.dish_id && l.name) (by[low(l.name)] = by[low(l.name)] || []).push(l); });
    Object.keys(by).forEach(function (k) { var ls = by[k], m = X.meal[ls[ls.length - 1].meal_id]; out.push({ name: ls[ls.length - 1].name, shop: null, where: (m && m.place) || '没挂店的', st: stat(ls) }); });
    return out;
  }
  function goodList() {    
    var out = [], seen = {};
    items().forEach(function (x) { if (x.st.last === 'good' && !(x.shop && black(x.shop))) out.push({ shop: x.shop, name: x.name, why: [x.shop ? x.shop.name : x.where, x.st.note].filter(Boolean).join(' · '), date: x.st.date }); });
    D.meals.slice().sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; }).forEach(function (m) {
      var s = shopOfMeal(m);
      if (m.verdict !== 'good' || !s || seen[s.id] || black(s) || (X.byMeal[m.id] || []).some(function (l) { return l.verdict === 'good'; })) return;
      seen[s.id] = 1;
      out.push({ shop: s, name: s.name + ' · 这顿整体', why: m.note || '', date: m.eaten_on });
    });
    return out.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function sayRow(x, tag) {   
    var tg = x.shop ? 'button' : 'div';
    return '<' + tg + ' class="fd-row"' + (x.shop ? ' data-shop="' + x.shop.id + '"' : '') + '><span class="fd-main"><span class="t">' + esc(x.name) + '</span>' +
      '<span class="s">' + esc([short(x.date), x.why && x.why.indexOf(short(x.date)) !== 0 ? x.why : ''].filter(Boolean).join(' · ')) + '</span></span>' +
      (tag ? '<span class="fd-tag bad">' + tag + '</span>' : '') + (x.shop ? '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg>' : '') + '</' + tg + '>';
  }
  
  function drawSearch() {
    var k = low(q), h = '';
    var shops = D.shops.filter(function (s) { return low(s.name).indexOf(k) >= 0 || low(s.cuisine).indexOf(k) >= 0; });
    var dishes = D.dishes.filter(function (d) { return low(d.name).indexOf(k) >= 0 && (X.byDish[d.id] || []).length; });
    var tastes = (D.taste || []).filter(function (t) { return low(tname(t)).indexOf(k) >= 0; });
    if (!shops.length && !dishes.length && !tastes.length) return '<p class="fd-empty">没找到「' + esc(q) + '」。没记过，或者叫法不一样。</p><div class="fd-acts"><button class="fd-btn" data-newshop="' + esc(q) + '">记成一家店</button><button class="fd-btn" data-newdish="' + esc(q) + '">记成一道菜</button></div>';
    if (shops.length) h += '<section class="fd-sec"><div class="fd-sh"><h2>店</h2></div><div class="fd-list">' + shops.map(function (s) { var i = shopInfo(s, ''); i.s = s; return shopRow(i); }).join('') + '</div></section>';
    if (dishes.length) {
      h += '<section class="fd-sec"><div class="fd-sh"><h2>菜</h2></div><div class="fd-list">' + dishes.map(function (d) {
        var s = X.shop[d.shop_id], st = stat(X.byDish[d.id] || []);
        return '<button class="fd-row" data-shop="' + (s ? s.id : '') + '"><span class="fd-main"><span class="t">' + esc(d.name) + '</span>' +
          '<span class="s">' + esc((s ? s.name : '') + ' · 吃过 ' + st.n + ' 次' + (st.note ? ' · ' + st.note : '')) + '</span></span>' +
          (st.last ? '<span class="fd-tag' + (st.last === 'bad' ? ' bad' : '') + '">' + V[st.last] + '</span>' : '') + '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
      }).join('') + '</div></section>';
    }
    if (tastes.length) {
      h += '<section class="fd-sec"><div class="fd-sh"><h2>口味</h2></div><div class="fd-list">' + tastes.map(function (t) {
        return '<button class="fd-row" data-fgo="taste"><span class="fd-main"><span class="t">' + esc(tname(t)) + '</span>' + (t.note ? '<span class="s">' + esc(t.note) + '</span>' : '') +
          '</span><span class="fd-tag' + (t.kind === 'never' ? ' bad' : '') + '">' + TK[t.kind] + '</span><svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
      }).join('') + '</div></section>';
    }
    return h;
  }

   
  function openHist() { renderHist(); hist.querySelector('.subwrap').scrollTop = 0; openSub(hist); }
  function renderHist() {
    var ms = D.meals.filter(function (m) { return m.eaten_on < here().today; }).sort(function (a, b) { return mealKey(a) < mealKey(b) ? 1 : -1; });
    var days = [], by = {};
    ms.forEach(function (m) { if (!by[m.eaten_on]) { by[m.eaten_on] = []; days.push(m.eaten_on); } by[m.eaten_on].push(m); });
    var h = '';
    days.slice(0, histLimit).forEach(function (d) {
      h += '<section class="fd-sec"><div class="fd-sh"><h2 style="font-size:16px">' + dayName(d, here().today) + '</h2></div><div class="fd-list">' +
        by[d].slice().reverse().map(mealRow).join('') + '</div></section>';
    });
    if (days.length > histLimit) h += '<button class="fd-link" data-histmore>还有 ' + (days.length - histLimit) + ' 天 ›</button>';
    rebuild($('fdhistbody'), h || '<p class="fd-empty">还一顿都没记。</p>');
  }

  function shopTitle() {    
    var n = $('fdshopname'), b = $('fdshopbody'), h2 = b && b.querySelector('.fd-head h2'), tb = shopP.querySelector('.top');
    if (!n) return;
    n.style.opacity = shopEdit || !h2 || h2.getBoundingClientRect().bottom <= tb.getBoundingClientRect().bottom + 2 ? '1' : '0';
    var sw = shopP.querySelector('.subwrap'); if (sw && !sw.__tt) { sw.__tt = 1; sw.addEventListener('scroll', shopTitle, { passive: true }); }
  }
  function openShop(id) { if (!id) return; shopId = +id; shopEdit = false; if (!renderShop()) return; shopP.querySelector('.subwrap').scrollTop = 0; openSub(shopP); }
  function renderShop() {
    var s = X && X.shop[shopId];
    if (!s) { closeSub(shopP); return false; }
    $('fdshopname').textContent = shopEdit ? '改这家店' : s.name;   
    setTimeout(shopTitle, 0);
    $('fdagain').className = (black(s) ? 'fd-btn' : 'fd-primary') + ' fd-wide';
    $('fdagain').textContent = mealsOfShop(s).length ? (black(s) ? '又吃了一次，记一笔' : '在这家再记一顿') : (black(s) ? '还是吃了，记一笔' : '在这家记一顿');
    $('fdshopedit').textContent = shopEdit ? '完成' : '编辑';
    $('fdshopdock').hidden = shopEdit;
    var i = shopInfo(s, ''), brs = X.branchesOf[s.id] || [], h;
    if (!shopEdit) {
      var where = brs.map(function (b) { return [b.city, b.area].filter(Boolean).join(' '); }).filter(function (v, k, a) { return v && a.indexOf(v) === k; }).join('、');
      h = (black(s) ? '<div class="fd-banner"><p><b>整家拉黑了。</b>下回别点它，我也会替你挡着。</p></div>' : '') +
        '<div class="fd-head"><h2>' + esc(s.name) + '</h2><p>' + [s.cuisine, where, i.ms.length ? '来过 ' + i.ms.length + ' 次' : '没吃过', rec(s) ? '认准这家' : ''].filter(Boolean).map(esc).join(' · ') + '</p>' +
        (s.note ? '<p class="fd-note">' + esc(s.note) + '</p>' : '') + '</div>';
      if (i.ds.length) {
        h += '<section class="fd-sec"><div class="fd-sh"><h2>点过的菜</h2></div><div class="fd-list">' + i.ds.sort(function (a, b) { return a.st.date < b.st.date ? 1 : a.st.date > b.st.date ? -1 : b.st.n - a.st.n; }).map(function (x) {
          var bits = ['吃过 ' + x.st.n + ' 次'].concat(['good', 'meh', 'bad'].filter(function (v) { return x.st[v]; }).map(function (v) { return V[v] + ' ' + x.st[v] + ' 次'; }));
          if (x.st.price != null) bits.push(money(x.st.price, curFor(Object.keys(x.st.cities)[0])));
          return '<div class="fd-row"><span class="fd-main"><span class="t">' + esc(x.d.name) + '</span><span class="s">' + esc(bits.join(' · ')) + (x.st.mixed ? '<br>时好时坏：' + x.st.trail.slice(-4).map(function (t) { return '<span class="fd-nw">' + esc(short(t[0]) + V[t[1]]) + '</span>'; }).join('、') : '')     + (x.st.note ? '<br>' + esc(x.st.note) : '') + '</span></span>' +
            (x.st.mixed ? '<span class="fd-tag wave">时好时坏</span>' : x.st.last ? '<span class="fd-tag' + (x.st.last === 'bad' ? ' bad' : '') + '">' + V[x.st.last] + '</span>' : '') + '</div>';
        }).join('') + '</div></section>';
      }
      if (i.ms.length) h += '<section class="fd-sec"><div class="fd-sh"><h2>来过</h2></div><div class="fd-list">' + i.ms.slice(0, 20).map(function (m) {
        var logs = X.byMeal[m.id] || [];
        return '<button class="fd-row" data-meal="' + m.id + '"><span class="fd-main"><span class="t">' + esc(short(m.eaten_on) + ' ' + (m.slot || '') + (m.how ? ' · ' + howName(m.how) : '')) + '</span>' +
          '<span class="s">' + logs.map(function (l) { return esc(dishName(l)) + vw(l.verdict); }).join(' · ') + (m.verdict ? (logs.length ? ' · ' : '') + '整体' + vw(m.verdict) : '') + '</span></span>' +
          (m.total != null ? '<span class="fd-amt">' + money(m.total, m.currency) + '</span>' : '') + '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true">' + IC.chev + '</svg></button>';
      }).join('') + '</div></section>';
      if (brs.length) h += '<section class="fd-sec"><div class="fd-sh"><h2>分店</h2></div><div class="fd-list">' + brs.map(function (b) {
        return '<div class="fd-row"><span class="fd-main"><span class="t">' + esc([b.city, b.area, b.label].filter(Boolean).join(' · ')) + '</span>' +
          ([b.address, b.platform].filter(Boolean).length ? '<span class="s">' + esc([b.address, b.platform].filter(Boolean).join(' · ')) + '</span>' : '') + '</span></div>';
      }).join('') + '</div></section>';
    } else {
      h = '<h3 class="fd-fs" style="margin-top:4px">这一家</h3><div class="chips chips2" style="margin:0 0 6px;padding:0;overflow:visible">' +
        [['good', '认准'], ['', '普通'], ['bad', '拉黑']].map(function (p) { return '<button class="chip' + ((black(s) ? 'bad' : rec(s) ? 'good' : '') === p[0] ? ' on' : '') + '" data-sv="' + s.id + ':' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +   
        '<h3 class="fd-fs">店名、菜系、想说的</h3>' +
        fl('店名', '<input class="fd-in" data-se="name" value="' + esc(s.name) + '">') +
        fl('菜系', '<input class="fd-in" data-se="cuisine" value="' + esc(s.cuisine || '') + '" list="fdlCuis">') +
        '<textarea class="fd-in" data-se="note" rows="2" placeholder="想说的">' + esc(s.note || '') + '</textarea>';
      if (brs.length) h += '<h3 class="fd-fs">分店</h3><div class="fd-list">' + brs.map(function (b) {
        return '<div class="fd-row"><span class="fd-main"><span class="t">' + esc([b.city, b.area, b.label].filter(Boolean).join(' · ')) + '</span>' +
          '<span class="s">' + esc(((X.byBranch[b.id] || []).length) + ' 顿') + '</span></span><button class="fd-del" data-del="branch:' + b.id + '" aria-label="删掉分店 ' + esc([b.city, b.area, b.label].filter(Boolean).join(' · ')) + '">删</button></div>' +
          '<div class="fd-baddr">' + fl('地址', '<input class="fd-in" data-be="address" data-id="' + b.id + '" value="' + esc(b.address || '') + '" autocomplete="off">') + '</div>';
      }).join('') + '</div>';
      h += '<div style="margin-top:28px"><button class="fd-btn" data-del="shop:' + s.id + '" style="color:var(--sub)">删掉这家店</button></div>';
    }
    rebuild($('fdshopbody'), h, renderShop);
    return true;
  }

  function openMeal(id) { mealId = +id; mealEdit = false; if (!renderMeal()) return; mealP.querySelector('.subwrap').scrollTop = 0; openSub(mealP); }
  function renderMeal() {
    var m = X && X.meal[mealId];
    if (!m) { closeSub(mealP); return false; }
    var s = shopOfMeal(m), logs = X.byMeal[m.id] || [];
    $('fdmealname').textContent = short(m.eaten_on) + ' ' + (m.slot || '');
    $('fdmealedit').textContent = mealEdit ? '完成' : '编辑';
    var h = '<div class="fd-head"><h2>' + esc(whereOf(m)) + '</h2><p>' + [howName(m.how), m.city, m.total != null ? money(m.total, m.currency) : '', m.verdict ? '整体' + V[m.verdict] : ''].filter(Boolean).map(esc).join(' · ') + '</p></div>';
    if (!mealEdit) {
      if (logs.length) h += '<div class="fd-list">' + logs.map(function (l) {
        return '<div class="fd-row"><span class="fd-main"><span class="t">' + esc(dishName(l)) + '</span>' + (l.note || l.price != null ? '<span class="s">' + esc([l.price != null ? money(l.price, m.currency) : '', l.note].filter(Boolean).join(' · ')) + '</span>' : '') + '</span>' +
          (l.verdict ? '<span class="fd-tag' + (l.verdict === 'bad' ? ' bad' : '') + '">' + V[l.verdict] + '</span>' : '') + '</div>';
      }).join('') + '</div>';
      if (m.note) h += '<p class="fd-note">' + esc(m.note) + '</p>';
      if (m.photo) h += '<img class="fd-ph" src="' + esc(m.photo) + '" alt="这一顿的照片" loading="lazy">';
      if (s) h += '<div style="margin-top:10px"><button class="fd-link" data-shop="' + s.id + '">去这家店 ›</button></div>';
    } else {
      h += '<h3 class="fd-fs" style="margin-top:0">哪天、哪一顿</h3><input class="fd-in" type="date" data-md aria-label="哪天" max="' + esc(here().today) + '" value="' + esc(m.eaten_on) + '">' +
        '<div class="chips chips2" style="margin:0;padding:0;overflow:visible;flex-wrap:wrap">' +
        PICK.concat(m.slot && PICK.indexOf(m.slot) < 0 ? [m.slot] : []).map(function (sl) { return '<button class="chip' + (m.slot === sl ? ' on' : '') + '" data-ms="' + sl + '">' + sl + '</button>'; }).join('') + '</div>';
      if (s) h += '<h3 class="fd-fs">店里吃还是外卖</h3><div class="chips chips2" style="margin:0;padding:0;overflow:visible">' +
        [['堂食', '店里吃'], ['外卖', '外卖']].map(function (p) { return '<button class="chip' + ((m.how || '外卖') === p[0] || (p[0] === '堂食' && m.how === '自取') ? ' on' : '') + '" data-mh="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
      h += '<h3 class="fd-fs">花了多少</h3><div class="fd-pair"><input class="fd-in" data-mf="total" inputmode="decimal" value="' + (m.total != null ? esc(m.total) : '') + '" placeholder="这顿一共多少钱" autocomplete="off">' +
        '<select class="fd-cur" data-mf="currency" aria-label="币种">' + CURS.map(function (k) { return '<option value="' + k + '"' + (m.currency === k ? ' selected' : '') + '>' + CUR[k] + '</option>'; }).join('') + '</select></div>';
      h += '<h3 class="fd-fs">每道菜</h3>' + logs.map(function (l) {
        return '<div class="fd-dish" style="padding-bottom:4px"><div class="fd-lrow"><input class="fd-in" data-ln="' + l.id + '" value="' + esc(dishName(l)) + '" placeholder="菜名" autocomplete="off">' +
          '<button class="fd-del" data-del="log:' + l.id + '" aria-label="删掉 ' + esc(dishName(l)) + '">删</button></div><div class="fd-vbig">' +
          ['good', 'meh', 'bad'].map(function (v) { return '<button class="' + (l.verdict === v ? 'on' : '') + '" data-lv="' + l.id + ':' + v + '">' + svg(v) + V[v] + '</button>'; }).join('') + '</div>' +
          '<input class="fd-in" data-lnote="' + l.id + '" value="' + esc(l.note || '') + '" placeholder="一句话" autocomplete="off"></div>';
      }).join('') +
        '<div class="fd-lrow"><input class="fd-in" data-newlog placeholder="再加一道" autocomplete="off"><button class="fd-btn" data-addlog>加上</button></div>';   
      if (s) h += '<h3 class="fd-fs">这顿整体</h3><div class="fd-vbig">' + ['good', 'meh', 'bad'].map(function (v) { return '<button class="' + (m.verdict === v ? 'on' : '') + '" data-mv="' + v + '">' + svg(v) + V[v] + '</button>'; }).join('') + '</div>';
      h += '<h3 class="fd-fs">想说的</h3><textarea class="fd-in" data-mf="note" rows="2" aria-label="想说的">' + esc(m.note || '') + '</textarea>';
      h += '<div style="margin-top:24px"><button class="fd-btn" data-del="meal:' + m.id + '" style="color:var(--sub)">删掉这一顿</button></div>';
    }
    rebuild($('fdmealbody'), h, renderMeal);
    return true;
  }

  function openCities() { renderCities(); openSub(citiesP); }
  function renderCities() {
    var cs = cities(), c = curCity();
    var h = '<div class="fd-list"><button class="fd-row" data-city=""><span class="fd-main"><span class="t">哪座城都算</span></span>' + (c === '' ? svg('check', 'fd-check') : '') + '</button>' +
      (isRegion(here().city) ? '<button class="fd-row" data-city="' + esc(here().city) + '"><span class="fd-main"><span class="t">' + esc(here().city) + '</span><span class="s">我现在在这儿 · ' +
        D.meals.filter(function (m) { return inC(m.city, here().city); }).length + ' 顿</span></span>' + (c === here().city ? svg('check', 'fd-check') : '') + '</button>' : '') +
      cs.map(function (x) {
        return '<button class="fd-row" data-city="' + esc(x.city) + '"><span class="fd-main"><span class="t">' + esc(x.city) + '</span><span class="s">' + (x.city === here().city ? '我现在在这儿' + (here().spot ? ' · ' + esc(here().spot) : '') + ' · ' : '') + x.n + ' 顿</span></span>' +
          (c === x.city ? svg('check', 'fd-check') : '') + '</button>';
      }).join('') + '</div>';
    if (SOLO) {
      h += '<h3 class="fd-fs" style="margin-top:32px;padding-top:18px;border-top:1px solid var(--line)">我现在在哪</h3>' +
        fl('城市', '<input class="fd-in" id="fdmovein" autocomplete="off" value="' + esc(here().city || '') + '">') +
        '<div class="fd-pair">' + fl('附近', '<input class="fd-in" id="fdmovespot" autocomplete="off" value="' + esc(here().spot || '') + '">') +
        '<button class="fd-primary" id="fdmovego" style="flex:none;min-height:46px;margin-bottom:8px">记住</button></div>';
    }
    rebuild($('fdcitybody'), h);
  }

   
  function arm(b, go) {    
    if (b.dataset.armed && Date.now() - +b.dataset.armed < 3000) { go(); return; }
    b.dataset.armed = Date.now();
    b.dataset.txt = b.dataset.txt || b.textContent;
    b.dataset.al = b.dataset.al || b.getAttribute('aria-label') || '';
    if (b.dataset.al) b.setAttribute('aria-label', '再点一下就' + b.dataset.al);
    b.textContent = b.classList.contains('fd-del') ? '确定' : '再点一下，删掉';   
    b.classList.add('armed');
    setTimeout(function () { if (b.isConnected) { b.textContent = b.dataset.txt; b.classList.remove('armed'); delete b.dataset.armed; if (b.dataset.al) b.setAttribute('aria-label', b.dataset.al); } }, 3000);
  }
  var editEl = null;
  function edit(kind, id, fields, ok) {
    var el = editEl; editEl = null;
    return api('/api/food/edit', { kind: kind, id: id, fields: fields }).then(function () { if (el) el.removeAttribute('aria-invalid'); if (ok) say(ok); return load(true); })
      .catch(function (er) { say(er.message); if (el && el.isConnected) { el.setAttribute('aria-invalid', 'true'); var pe = el.parentNode.querySelector('.fd-ferr[data-for]'); if (!pe) { pe = document.createElement('p'); pe.className = 'fd-ferr'; pe.setAttribute('data-for', ''); pe.id = 'fdferr' + Date.now(); (el.closest('.fd-fl') || el).insertAdjacentElement('afterend', pe); } pe.textContent = '没存上：' + er.message + (/同名/.test(er.message) ? '。换个名字，或者回去改原来那条' : '。改一下再离开这一格'); el.setAttribute('aria-describedby', pe.id); } });   
  }
  function onTap(e) {
    var b;
    anchorKey = e.target.closest && e.target.closest('.subwrap') ? keyOf(e.target) : null;
    if ((b = e.target.closest('[data-close]'))) {
      var p = $(b.dataset.close);
      if (p === page) { page.classList.remove('on'); if (window.navBack) window.navBack(); } else closeSub(p);
      return;
    }
    if ((b = e.target.closest('[data-v]'))) {
      if (b.dataset.v === view && !q) { swOf(page).scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); return; }   
      goView(b.dataset.v); return;
    }
    if ((b = e.target.closest('[data-fgo]'))) {   
      var g = b.dataset.fgo;
      if (g === 'hist') openHist();
      else if (g === 'cities') openCities();
      else { if (g === 'badall') { shopFilter = 'bad'; fromBadall = true; } goView(g === 'badall' ? 'shops' : g, true); if (g === 'badall') fromBadall = true; }
      return;
    }
    if ((b = e.target.closest('[data-meal]'))) { openMeal(b.dataset.meal); return; }
    if ((b = e.target.closest('[data-shop]'))) {
      if (b.closest('#foodmeal') && isOn(shopP)) {   
        if (+b.dataset.shop !== shopId) { shopId = +b.dataset.shop; shopEdit = false; renderShop(); }
        closeSub(mealP); return;
      }
      openShop(b.dataset.shop); return;
    }
    if ((b = e.target.closest('[data-sf]'))) { shopFilter = b.dataset.sf; fromBadall = false; render(false); [].forEach.call($('fdmain').querySelectorAll('.fd-list, .fd-gh, .fd-empty'), function (el) { el.style.setProperty('--m6d', '0ms'); el.classList.add('fd-fade'); }); return; }
    if ((b = e.target.closest('[data-tmore]'))) { tasteMore[b.dataset.tmore] = !tasteMore[b.dataset.tmore]; render(false); return; }
    if ((b = e.target.closest('[data-tedit]'))) { var hadF = b.contains(document.activeElement); tasteEdit = !tasteEdit; tasteOpen = {}; addKind = ''; render(true); if (hadF) { var tf = tasteEdit ? $('fdtopdone') : $('fdmain').querySelector('[data-tedit]'); if (tf) try { tf.focus({ preventScroll: true }); } catch (er) {} } return; }       
    if ((b = e.target.closest('[data-topen]')) && !e.target.closest('[data-del]')) { var oid = +b.dataset.topen; if (tasteOpen[oid]) { var ot = b.closest('.fd-trow').nextElementSibling; tasteOpen[oid] = false; if (ot && ot.classList.contains('fd-te')) { keepRoom(swOf(page), ot.offsetHeight); fold(ot, function () { render(false); }); return; } } else { tasteOpen[oid] = true; openedNow = oid; } render(false);     return; }
    if ((b = e.target.closest('[data-tek]'))) { var tk = b.dataset.tek.split(':'); edit('taste', +tk[0], { kind: tk[1] }, '挪到「' + TK[tk[1]] + '」了'); return; }
    if ((b = e.target.closest('[data-addk]'))) { addKind = b.dataset.addk; render(false); return; }
    if (e.target.closest('#fdaddgo')) { addTaste(); return; }
    if ((b = e.target.closest('[data-bnblack]'))) { var bs = +b.dataset.bnblack; dropBanner(function () { edit('shop', bs, { verdict: 'bad' }, '整家拉黑了，下回替你挡'); }); return; }
    if (e.target.closest('[data-bnok]')) { dropBanner(function () { render(false); }); return; }
    if ((b = e.target.closest('[data-dm]'))) { if (diceMode !== b.dataset.dm) { diceMode = b.dataset.dm; if (onlyCuisine) { onlyCuisine = ''; diceBy.dish = null; } if (!diceBy[diceMode]) rollDice(true); render(false); } return; }   
    if (e.target.closest('[data-dpick]')) {   
      var dk = diceBy[diceMode]; if (!dk) return;
      if (dk.mode === 'way') { diceMode = 'dish'; onlyCuisine = dk.cuisine; render(false); rollDice(false); }   
      else { openForm(null, '', dk.name); pick('fnSlot', slotNow(0)); if (dateAuto) $('fnDate').value = autoDay(slotNow(0)); summary(); }
      return;
    }   
    if (e.target.closest('[data-retry]')) { $('fdmain').innerHTML = '<p class="fd-empty">翻一下…</p>'; load(); return; }
    if (e.target.closest('[data-addlog]')) { addLog(true); return; }   
    if (e.target.closest('[data-donly]')) { onlyCuisine = ''; rollDice(false); return; }
    if (e.target.closest('[data-dcopy]')) {
      var gt = garnish(diceBy.dish || {});
      if (gt && navigator.clipboard) navigator.clipboard.writeText(gt).then(function () { say('复制了：' + gt + '，点外卖时贴进备注'); }, function () { say('复制不了，记着：' + gt); });
      else if (gt) say('记着：' + gt);
      return;
    }
    if ((b = e.target.closest('[data-roll]'))) { if (rolling) return; b.setAttribute('aria-disabled', 'true'); rollDice(); return; }   
    if ((b = e.target.closest('[data-newshop]'))) { openForm(null, b.dataset.newshop); return; }
    if ((b = e.target.closest('[data-newdish]'))) { openForm(null, '', b.dataset.newdish); return; }
    if ((b = e.target.closest('[data-histmore]'))) { histLimit += 30; renderHist(); return; }
    if (e.target.closest('[data-tlmore]')) { tlDays += 14; render(false); return; }   
    if (e.target.closest('#fdshopedit')) { shopEdit = !shopEdit; renderShop(); return; }
    if ((b = e.target.closest('[data-sv]'))) { var sv = b.dataset.sv.split(':'); edit('shop', +sv[0], { verdict: sv[1] || 'meh' }, sv[1] === 'bad' ? '拉黑了，下回替你挡' : sv[1] === 'good' ? '记住了，认准这家' : '好'); return; }
    if (e.target.closest('#fdagain')) { openForm(X.shop[shopId]); return; }
    if (e.target.closest('#fdmealedit')) { mealEdit = !mealEdit; renderMeal(); return; }
    if ((b = e.target.closest('[data-ms]'))) { edit('meal', mealId, { slot: b.dataset.ms }); return; }
    if ((b = e.target.closest('[data-mh]'))) { edit('meal', mealId, { how: b.dataset.mh }); return; }
    if ((b = e.target.closest('[data-mv]'))) { var mm = X.meal[mealId]; edit('meal', mealId, { verdict: mm && mm.verdict === b.dataset.mv ? null : b.dataset.mv }); return; }
    if ((b = e.target.closest('[data-lv]'))) {
      var lv = b.dataset.lv.split(':'), lg = D.logs.filter(function (l) { return l.id === +lv[0]; })[0];
      edit('log', +lv[0], { verdict: lg && lg.verdict === lv[1] ? null : lv[1] });   
      return;
    }
    if ((b = e.target.closest('[data-city]'))) {
      scope = b.dataset.city === here().city ? null : b.dataset.city; closeSub(citiesP); render(false);
      [].forEach.call($('fdmain').querySelectorAll(view === 'today' ? '[data-sec="bie"]' : '.fd-list, .fd-gh, .fd-empty'), function (el) { el.style.setProperty('--m6d', '0ms'); el.classList.add('fd-fade'); });   
      return;
    }
    if (e.target.closest('#fdmovego')) { moveCity(); return; }
    if ((b = e.target.closest('[data-del]'))) {
      var r = b.dataset.del.split(':'), rid = +r[1];
      var n0 = r[0] === 'branch' ? (X.byBranch[rid] || []).length : r[0] === 'shop' ? mealsOfShop(X.shop[rid] || {}).length : 0;
      if (!b.dataset.armed && n0) say('再点一下，连吃过的 ' + n0 + ' 顿一起删');   
      arm(b, function () {
        var tt = r[0] === 'taste' ? (D.taste || []).filter(function (x) { return x.id === rid; })[0] : null, bb = r[0] === 'branch' ? X.branch[rid] : null, ss = r[0] === 'shop' ? X.shop[rid] : null, mm = r[0] === 'meal' ? X.meal[rid] : null;
        var label = tt ? '「' + tname(tt) + '」' : bb ? '分店 ' + [bb.city, bb.area, bb.label].filter(Boolean).join(' · ') + (n0 ? '，连 ' + n0 + ' 顿' : '') : ss ? '「' + ss.name + '」' + (n0 ? '，连 ' + n0 + ' 顿' : '') : mm ? short(mm.eaten_on) + ' ' + (mm.slot || '') + ' 那一顿' : '';
        var lg0 = r[0] === 'log' ? D.logs.filter(function (x) { return x.id === rid; })[0] : null;
        softDel(r[0], rid, lg0 ? '「' + dishName(lg0) + '」' : label);
      });
    }
  }
  function dropBanner(then) {    
    var el = $('fdmain').querySelector('.fd-banner');
    banner = null;
    if (!el) { then(); return; }
    fold(el, then, 220);
  }
  function addTaste() {
    var inp = $('fdaddin'), item = inp.value.trim(), note = $('fdaddnote').value.trim();
    if (!item) { inp.focus(); return; }
    if (!addKind) { say('选一下放进哪一档'); return; }
    api('/api/food/taste', { item: item, kind: addKind, note: note }).then(function (r) {
      inp.value = ''; $('fdaddnote').value = '';
      say(r.moved ? '「' + item + '」挪到「' + TK[addKind] + '」了' : '记上了：' + TK[addKind] + ' · ' + item);
      return load(true);
    }).then(function () { inp.focus(); }).catch(function (er) { say(er.message); });
  }
  function moveCity() {
    var v = ($('fdmovein').value || '').trim(), sp = ($('fdmovespot').value || '').trim();
    if (!v) { $('fdmovein').focus(); return; }
    api('/api/settings', { city: v, spot: sp }).then(function () { scope = null; closeSub(citiesP); say('记住了，你在' + v + (sp ? ' ' + sp : '')); return load(true); }).catch(function (er) { say(er.message); });
  }
  var addingLog = false;
  function addLog(fromBtn) {    
    var ni = $('fdmealbody').querySelector('[data-newlog]'), b = $('fdmealbody').querySelector('[data-addlog]'), nn = ni && ni.value.trim();
    if (!nn) { if (fromBtn && ni) ni.focus(); return; }
    if (addingLog) return;
    addingLog = true; if (b) b.disabled = true;
    var back = isOn(mealP) && mealEdit && (document.activeElement === ni || document.activeElement === b);
    ni.value = ''; ni.blur();
    api('/api/food/addlog', { meal_id: mealId, dish: { name: nn } }).then(function () { say('加上了'); return load(true); })
      .catch(function (er) { say(er.message); var n2 = $('fdmealbody').querySelector('[data-newlog]'); if (n2 && !n2.value) n2.value = nn; })
      .then(function () { addingLog = false; var b2 = $('fdmealbody').querySelector('[data-addlog]'); if (b2) b2.disabled = false;
        if (back) { var n3 = $('fdmealbody').querySelector('[data-newlog]'); if (n3) try { n3.focus({ preventScroll: true }); } catch (er) {} } });
  }
  function onChange(e) {    
    var t = e.target;
    editEl = t;
    if (t.matches('[data-tei]')) {
      var f = {}; f[t.dataset.tei] = t.value;
      if (t.dataset.tei === 'item' && !t.value.trim()) { render(false); return; }
      var tt = (D.taste || []).filter(function (x) { return x.id === +t.dataset.id; })[0];
      if (t.dataset.tei === 'item' && tt && tt.scope) {   
        if (t.value.trim() === tname(tt)) { render(false); return; }
        f.scope = '';
      }
      edit('taste', +t.dataset.id, f, '存了');
    } else if (t.matches('[data-se]')) {
      var g = {}; g[t.dataset.se] = t.value;
      if (t.dataset.se === 'name' && !t.value.trim()) { renderShop(); return; }
      edit('shop', shopId, g, '存了');
    } else if (t.matches('[data-be]')) {
      var bf = {}; bf[t.dataset.be] = t.value.trim() || null;
      edit('branch', +t.dataset.id, bf, '存了');
    } else if (t.matches('[data-mf]')) {
      var mf = {}; mf[t.dataset.mf] = t.value.trim() || null;
      edit('meal', mealId, mf, '存了');
    } else if (t.matches('[data-ln]')) {
      var lg = D.logs.filter(function (x) { return x.id === +t.dataset.ln; })[0], nv = t.value.trim();
      if (!lg || !nv || nv === dishName(lg)) { renderMeal(); return; }
      var shopD = lg.dish_id && X.dish[lg.dish_id] ? X.dish[lg.dish_id].shop_id : null;
      var taken = shopD != null && D.dishes.some(function (x) { return x.shop_id === shopD && x.id !== lg.dish_id && low(x.name) === low(nv); });   
      if (lg.dish_id && ((X.byDish[lg.dish_id] || []).length > 1 || taken)) {   
        api('/api/food/addlog', { meal_id: lg.meal_id, dish: { name: nv, verdict: lg.verdict, note: lg.note, price: lg.price } })
          .then(function () { return api('/api/food/del', { kind: 'log', id: lg.id }); }).then(function () { say('这一顿改好了，别的几顿没动'); return load(true); })
          .catch(function (er) { say(er.message); });
      } else if (lg.dish_id) edit('dish', lg.dish_id, { name: nv }, '改好了'); else edit('log', lg.id, { name: nv }, '改好了');
    } else if (t.matches('[data-newlog]')) {
      addLog(false);
    } else if (t.matches('[data-lnote]')) {
      edit('log', +t.dataset.lnote, { note: t.value.trim() || null }, '存了');
    } else if (t.matches('[data-md]') && t.value) {
      edit('meal', mealId, { eaten_on: t.value }, '改好了');
    }
  }
  function onEsc(e) {    
    if (e.key !== 'Escape' || !isOn(page)) return;
    var tops = [form, citiesP, mealP, shopP, hist].filter(isOn).sort(function (a, b) { return [].indexOf.call(app.children, b) - [].indexOf.call(app.children, a); });
    if (tops.length) {   
      if (tops[0] === mealP && mealEdit) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); mealEdit = false; renderMeal(); try { $('fdmealedit').focus({ preventScroll: true }); } catch (er) {} return; }
      if (tops[0] === shopP && shopEdit) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); shopEdit = false; renderShop(); try { $('fdshopedit').focus({ preventScroll: true }); } catch (er) {} return; }
      closeSub(tops[0]); return;
    }
    if (Object.keys(tasteOpen).some(function (k) { return tasteOpen[k]; })) { var lost = 0; [].forEach.call($('fdmain').querySelectorAll('.fd-te'), function (t) { lost += t.offsetHeight; }); keepRoom(swOf(page), lost); tasteOpen = {}; render(false); return; }   
    if (tasteEdit) { tasteEdit = false; render(true); }
  }
  function onKey(e) {
    if (e.key !== 'Enter') return;
    var t = e.target;
    if (t.id === 'fdaddin' || t.id === 'fdaddnote') { e.preventDefault(); addTaste(); }
    else if (t.id === 'fdmovein' || t.id === 'fdmovespot') { e.preventDefault(); moveCity(); }
    else if (t.matches('[data-newlog]')) { e.preventDefault(); var ab = t.parentNode.querySelector('[data-addlog]'); if (ab) ab.click(); }
    else if (t.matches('[data-tei], input[data-se], [data-be], input[data-mf], [data-ln], [data-lnote]')) { e.preventDefault(); t.blur(); }
    else if (t.id === 'fdq') { e.preventDefault(); t.blur(); }
    else if (t.matches('[data-topen]')) { e.preventDefault(); t.click(); }
  }
  function wire() {
    [page, hist, shopP, mealP, citiesP].forEach(function (p) {
      p.addEventListener('click', onTap);
      p.addEventListener('change', onChange);
      p.addEventListener('keydown', onKey);
    });
    document.addEventListener('keydown', onEsc);
    $('foodadd').addEventListener('click', function () { openForm(); });
    function setQ(v) {
      var sw = swOf(page), was = q;
      if (!was && v) searchFrom = sw.scrollTop;
      q = v; $('fdqx').hidden = !q; anchorKey = null; render(false);
      if (was && !q && searchFrom != null) { sw.scrollTop = searchFrom; searchFrom = null; }
      else if (q) sw.scrollTop = 0;
    }
    $('fdq').addEventListener('input', function () { setQ(this.value.trim()); });
    $('fdqx').addEventListener('click', function (e) { e.preventDefault(); $('fdq').value = ''; setQ(''); $('fdq').focus({ preventScroll: true }); });
    document.addEventListener('touchstart', function () {}, { passive: true });   
    document.addEventListener('focusout', function () {   
      setTimeout(function () { ['fdmain', 'fdshopbody', 'fdmealbody'].forEach(function (id) { var bx = $(id); if (bx && bx.__redo && !typingIn(bx)) { var f = bx.__redo; bx.__redo = null; f(); } }); }, 0);
    }, true);
    wireForm();
    nameInputs(page); nameInputs(form);
    if (!SOLO) {    
      new MutationObserver(function () { if (page.classList.contains('on') && !page.__was) load(); page.__was = page.classList.contains('on'); })
        .observe(page, { attributes: true, attributeFilter: ['class'] });
    }
  }

   
  function buildForm() {
    return top('foodnew', '记一笔', { closeX: true, right: '<button class="iconbtn fd-topbtn" id="fnClear">清空</button>' }) +
      '<div class="subwrap">' +
      '<h2 class="fd-fh">在哪家</h2>' +
      '<input class="fd-in" id="fnShop" list="fdlShops" placeholder="店名" autocomplete="off">' +
      '<p class="fd-err" id="fnShopErr" hidden></p>' +
      '<div class="chips chips2" id="fnRecent" style="margin-top:-2px" hidden></div>' +
      '<h2 class="fd-fh">吃了什么</h2>' +
      '<div id="fnDishes"></div>' +
      '<button class="fd-link" id="fnMore">再加一道 ›</button>' +
      '<h3 class="fd-fs">这顿整体</h3>' +
      '<div class="fd-vbig" id="fnVerdict">' + ['good', 'meh', 'bad'].map(function (v) { return '<button data-v="' + v + '">' + svg(v) + V[v] + '</button>'; }).join('') + '</div>' +
      '<button class="fd-sum" id="fnSumBtn" aria-expanded="false"><span id="fnSum"></span><span class="r"><span id="fnSumT">更多</span>' + svg('down') + '</span></button>' +
      '<div id="fnMoreBox" hidden>' +
      '<h3 class="fd-fs">哪天、哪一顿</h3>' +
      '<input class="fd-in" type="date" id="fnDate" aria-label="哪天">' +
      '<div class="chips chips2" id="fnSlot" style="flex-wrap:wrap;margin:0 0 8px;padding:0">' + PICK.map(function (s) { return '<button class="chip" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<h3 class="fd-fs">店里吃还是外卖</h3>' +
      '<div class="chips chips2" id="fnFrom" style="margin:0 0 8px;padding:0"><button class="chip" data-v="dine">店里吃</button><button class="chip on" data-v="deliver">外卖</button></div>' +
      fl('平台', '<input class="fd-in" id="fnPlat" list="fdlPlats" autocomplete="off">') +
      '<h3 class="fd-fs">在哪</h3>' +
      '<div class="fd-pair fd-cs">' + fl('城市', '<input class="fd-in" id="fnCity" list="fdlCities" autocomplete="off">') +
      fl('区', '<input class="fd-in" id="fnArea" list="fdlAreas" autocomplete="off">') + '</div>' +
      '<p class="fd-err" id="fnCityErr" hidden></p>' +
      '<div class="chips chips2" id="fnBranches" style="flex-wrap:wrap;margin:0 0 8px;padding:0" hidden></div>' +
      fl('分店', '<input class="fd-in" id="fnLabel" autocomplete="off">') +
      fl('地址', '<input class="fd-in" id="fnAddr" autocomplete="off">') +
      '<h3 class="fd-fs">这家店</h3>' +
      '<input class="fd-in" id="fnCui" list="fdlCuis" placeholder="菜系" autocomplete="off">' +
      '<h3 class="fd-fs">花了多少</h3>' +
      '<div class="fd-pair"><input class="fd-in" id="fnTotal" inputmode="decimal" placeholder="这顿一共多少钱" autocomplete="off">' +
      '<select class="fd-cur" id="fnCur" aria-label="币种">' + CURS.map(function (k) { return '<option value="' + k + '">' + CUR[k] + '</option>'; }).join('') + '</select></div>' +
      '<h3 class="fd-fs">想说的</h3>' +
      '<textarea class="fd-in" id="fnNote" rows="2" placeholder="随便写两句"></textarea>' +
      '<div class="fd-photo"><button class="fd-btn" id="fnPhotoBtn">' + svg('cam') + '<span>加张照片</span></button>' +
      '<input type="file" accept="image/*" id="fnPhoto" hidden><img id="fnPhotoImg" alt="这一顿的照片" hidden></div>' +
      '</div></div>' +
      '<div class="fd-dock"><button class="fd-primary fd-wide" id="fnSave">记下来</button></div>' +
      ['Shops', 'Cities', 'Areas', 'Cuis', 'Plats', 'Dishes'].map(function (n) { return '<datalist id="fdl' + n + '"></datalist>'; }).join('');
  }
  var photo = '', dirty = false, dateAuto = true;
  function autoDay(slot) {    
    var t = here().today;
    if (new Date().getHours() !== 5 || slot === '早饭') return t;
    var yd = new Date(t + 'T12:00:00'); yd.setDate(yd.getDate() - 1);
    return yd.getFullYear() + '-' + ('0' + (yd.getMonth() + 1)).slice(-2) + '-' + ('0' + yd.getDate()).slice(-2);
  }
  function pick(box, v) { [].forEach.call($(box).querySelectorAll('[data-v]'), function (c) { c.classList.toggle('on', c.dataset.v === v); c.setAttribute('aria-pressed', c.dataset.v === v); }); }
  function picked(box) { var c = $(box).querySelector('[data-v].on'); return c ? c.dataset.v : ''; }
  function fill(id, arr) { $(id).innerHTML = arr.filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<option value="' + esc(v) + '">'; }).join(''); }
  function shopKey(n) {   
    var s = String(n || '').trim().replace(/^\s*[^|｜·•()（）]{1,8}[|｜]\s*/, '').split(/\s*[·•]\s*/)[0];
    return low(s.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '')) || low(String(n || '').trim());
  }
  function shopByName(n) {
    if (!D || !n) return null;
    var k = low(n), hit = D.shops.filter(function (s) { return low(s.name) === k; })[0];
    if (hit) return hit;
    k = shopKey(n);   
    return D.shops.filter(function (s) { return shopKey(s.name) === k; })[0] || null;
  }
  function setCur(cur) { $('fnCur').value = CUR[cur] ? cur : 'CNY'; }
  function dishRow() {
    var d = document.createElement('div');
    d.className = 'fd-dish';
    d.innerHTML = '<input class="fd-in fdn" list="fdlDishes" placeholder="菜名" autocomplete="off">' +
      '<button class="fd-x" aria-label="不要这一道">' + svg('close') + '</button>' +
      '<div class="fd-vbig">' + ['good', 'meh', 'bad'].map(function (v) { return '<button data-dv="' + v + '">' + svg(v) + V[v] + '</button>'; }).join('') + '</div>' +
      '<input class="fd-in fdc" placeholder="一句话" autocomplete="off" style="margin:0">';
    $('fnDishes').appendChild(d);
    return d;
  }
  function recentShops() {
    var c = $('fnCity').value.trim() || here().city, seen = {}, out = [];   
    D.meals.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).forEach(function (m) {
      var s = shopOfMeal(m);
      if (s && !seen[s.id] && !black(s) && inC(m.city, c)) { seen[s.id] = 1; out.push(s); }
    });
    return out.slice(0, 6);
  }
  function refreshLists() {
    if (!D) return;
    var s = shopByName($('fnShop').value), c = $('fnCity').value.trim();
    fill('fdlShops', D.shops.map(function (x) { return x.name; }));
    fill('fdlCities', [here().city].concat(D.branches.map(function (b) { return b.city; }), D.meals.map(function (m) { return m.city; })));
    fill('fdlAreas', D.branches.filter(function (b) { return !c || low(b.city) === low(c); }).map(function (b) { return b.area; }));
    fill('fdlCuis', ['川菜', '粤菜', '湘菜', '火锅', '日料', '韩餐', '东南亚', '西餐', '快餐', '奶茶甜品'].concat(D.shops.map(function (x) { return x.cuisine; })));
    fill('fdlPlats', PLATS.concat(D.branches.map(function (b) { return b.platform; })));
    fill('fdlDishes', s ? (X.dishesOf[s.id] || []).map(function (d) { return d.name; }) : []);
    var rs = recentShops(), rb = $('fnRecent'), typed = low($('fnShop').value);
    rb.hidden = !rs.length;   
    rb.innerHTML = rs.map(function (x) { var n = low(x.name), hit = !typed || n.indexOf(typed) >= 0; return '<button class="chip' + (hit ? '' : ' hide') + (typed && n === typed ? ' on' : '') + '" data-rs="' + x.id + '">' + esc(x.name) + '</button>'; }).join('');
    var brs = s ? (X.branchesOf[s.id] || []) : [], bx = $('fnBranches');
    bx.hidden = brs.length < 2;
    bx.innerHTML = brs.map(function (b) { return '<button class="chip" data-br="' + b.id + '">' + esc([b.city, b.area, b.label].filter(Boolean).join(' · ')) + '</button>'; }).join('') +
      '<button class="chip" data-br="">新的一家分店</button>';
    if (s && s.cuisine && !$('fnCui').value) $('fnCui').placeholder = '菜系：' + s.cuisine;
  }
  function summary() {
    var d = $('fnDate').value, t = here().today;
    $('fnSum').textContent = [d === t ? '今天' : short(d), picked('fnSlot'), picked('fnFrom') === 'dine' ? '店里吃' : '外卖', $('fnCity').value.trim() || '城市还没写'].filter(Boolean).join(' · ');
    $('fnPlat').disabled = picked('fnFrom') !== 'deliver';
  }
  function setMore(open) { $('fnMoreBox').hidden = !open; $('fnSumBtn').classList.toggle('open', open); $('fnSumBtn').setAttribute('aria-expanded', open); $('fnSumT').textContent = open ? '收起' : '更多'; }
  function useBranch(b) {
    $('fnCity').value = b.city; $('fnArea').value = b.area || ''; $('fnLabel').value = b.label || '';
    $('fnAddr').value = b.address || ''; $('fnPlat').value = b.platform || '';
    setCur(curFor(b.city));
  }
  function latestBranch(s) {
    var m = mealsOfShop(s)[0];
    return (m && X.branch[m.branch_id]) || (X.branchesOf[s.id] || [])[0];
  }
  function clearErr() { $('fnShopErr').hidden = true; $('fnCityErr').hidden = true; [].forEach.call($('fnDishes').querySelectorAll('.fd-err'), function (p) { p.remove(); }); }
  var FIELDS = ['fnShop', 'fnCity', 'fnArea', 'fnLabel', 'fnCui', 'fnAddr', 'fnPlat', 'fnTotal', 'fnNote', 'fnDate', 'fnCur'];
  function snapForm() {
    var v = {}; FIELDS.forEach(function (i) { v[i] = $(i).value; });
    return { v: v, slot: picked('fnSlot'), from: picked('fnFrom'), verdict: picked('fnVerdict'), photo: photo,
      dishes: [].map.call($('fnDishes').children, function (r) { var on = r.querySelector('[data-dv].on'); return { n: r.querySelector('.fdn').value, c: r.querySelector('.fdc').value, v: on ? on.dataset.dv : '' }; }) };
  }
  function restoreForm(sn) {
    FIELDS.forEach(function (i) { $(i).value = sn.v[i]; });
    pick('fnSlot', sn.slot); pick('fnFrom', sn.from); pick('fnVerdict', sn.verdict);
    photo = sn.photo; if (photo) { $('fnPhotoImg').src = photo; $('fnPhotoImg').hidden = false; }
    $('fnDishes').innerHTML = '';
    sn.dishes.forEach(function (d) { var r = dishRow(); r.querySelector('.fdn').value = d.n; r.querySelector('.fdc').value = d.c; if (d.v) { var b = r.querySelector('[data-dv="' + d.v + '"]'); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } });
    if (!sn.dishes.length) dishRow();
    refreshLists(); summary();
    dirty = true;   
  }
  function hasDraft() {    
    if (photo) return true;
    if (['fnShop', 'fnArea', 'fnLabel', 'fnAddr', 'fnPlat', 'fnCui', 'fnTotal', 'fnNote'].some(function (i) { return $(i).value.trim(); })) return true;
    if (picked('fnVerdict')) return true;
    return [].some.call($('fnDishes').children, function (r) { return r.querySelector('.fdn').value.trim() || r.querySelector('.fdc').value.trim() || r.querySelector('[data-dv].on'); });
  }
  function openForm(shop, name, dish) {
    formUndoOff(); dropRoom(form.querySelector('.subwrap'));
    dirty = dirty && hasDraft();   
    var ds0 = $('fnShop').value.trim();
    if (dirty && (name || dish || (shop && ds0 && low(ds0) !== low(shop.name)))) { var sn0 = snapForm(); resetForm(shop || null); undoBar('换成这一笔了，上回那笔' + (sn0.v.fnShop ? '（' + sn0.v.fnShop + '）' : '') + '点撤销拿回来', function () { undoBar(null); restoreForm(sn0); }).dataset.form = '1'; setTimeout(function () { var u = document.getElementById('fdundo'); if (u && !pend && u.dataset.form) u.remove(); }, 10000); }   
    else if (dirty) {   
      var ds = $('fnShop').value.trim();
      if (shop && !ds) { $('fnShop').value = shop.name; var lb0 = latestBranch(shop); if (lb0 && !$('fnArea').value) useBranch(lb0); refreshLists(); summary(); }
      openSub(form);
      say(shop && ds && low(ds) !== low(shop.name) ? '上回没记完的那笔（' + ds + '）还在，不要了点右上角「清空」' : '接着填上回没记完的那笔，不要了点右上角「清空」');
      return;
    }
    else resetForm(shop);
    if (name) { $('fnShop').value = name; refreshLists(); }
    if (dish) { var r0 = $('fnDishes').querySelector('.fdn'); if (r0) r0.value = dish; }
    form.querySelector('.subwrap').scrollTop = 0;
    openSub(form);
  }
  function resetForm(shop) {
    ['fnShop', 'fnCity', 'fnArea', 'fnLabel', 'fnCui', 'fnAddr', 'fnPlat', 'fnTotal', 'fnNote'].forEach(function (i) { $(i).value = ''; });
    $('fnCui').placeholder = '菜系';
    $('fnDishes').innerHTML = '';
    dishRow();
    photo = '';
    $('fnPhotoImg').hidden = true;
    clearErr();
    $('fnSave').disabled = false;
    $('fnDate').value = here().today;
    $('fnDate').value = autoDay(slotNow()); dateAuto = true;
    $('fnDate').max = here().today;
    pick('fnSlot', slotNow());
    pick('fnFrom', 'deliver');
    pick('fnVerdict', '');
    $('fnCity').value = realCity();   
    setCur(curFor($('fnCity').value));
    if (shop) { $('fnShop').value = shop.name; var b = latestBranch(shop); if (b) useBranch(b); }
    refreshLists();
    summary();
    setMore(!$('fnCity').value);   
    dirty = false;
  }
  function shrink(file) {    
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('这张图打不开')); };
      img.src = url;
    });
  }
  function showErr(id, field, msg, openMore) {
    if (openMore) setMore(true);
    var p = $(id); p.textContent = msg; p.hidden = false;
    $(field).focus();
    $(field).scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' });
  }
  function save() {
    clearErr();
    var dishes = [], noname = null;
    [].forEach.call($('fnDishes').children, function (r) {
      var n = r.querySelector('.fdn').value.trim(), v = r.querySelector('[data-dv].on');
      if (!n) { if ((v || r.querySelector('.fdc').value.trim()) && !noname) noname = r; return; }   
      dishes.push({ name: n, verdict: v ? v.dataset.dv : null, note: r.querySelector('.fdc').value.trim() || null });
    });
    var name = $('fnShop').value.trim(), city = $('fnCity').value.trim();
    if (!name) { showErr('fnShopErr', 'fnShop', '店名要写', false); return; }
    if (!city) { showErr('fnCityErr', 'fnCity', '城市要写，不同城市的雷分开放', true); return; }
    if (noname) {
      var ep = document.createElement('p'); ep.className = 'fd-err'; ep.textContent = '这道叫什么？写上名字才记得住';
      noname.querySelector('.fdn').insertAdjacentElement('afterend', ep);
      noname.querySelector('.fdn').focus(); noname.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' });
      return;
    }
    var body = {
      shop: { name: name, cuisine: $('fnCui').value.trim() || null },
      branch: { city: city, area: $('fnArea').value.trim(), label: $('fnLabel').value.trim(), address: $('fnAddr').value.trim() || null, platform: picked('fnFrom') === 'deliver' ? ($('fnPlat').value.trim() || null) : null },
      meal: { eaten_on: $('fnDate').value, slot: picked('fnSlot') || null, how: picked('fnFrom') === 'dine' ? '堂食' : '外卖',
        total: $('fnTotal').value.trim() || null, currency: $('fnCur').value, verdict: picked('fnVerdict') || null,
        note: $('fnNote').value.trim() || null, photo: photo || null },
      dishes: dishes
    };
    flushDel();
    $('fnSave').disabled = true;
    api('/api/food/log', body).then(function (r) {
      var bad = dishes.filter(function (d) { return d.verdict === 'bad'; }).map(function (d) { return d.name; });
      var whole = !bad.length && picked('fnVerdict') === 'bad';   
      banner = bad.length ? { names: bad, shopId: r.shop_id } : whole ? { names: [name + ' 这一顿'], shopId: r.shop_id } : null;
      if (!banner) say('记下了');
      dirty = false;
      closeSub(form);
      view = 'today'; q = ''; $('fdq').value = ''; $('fdqx').hidden = true; tasteEdit = false;
      return load().then(function () { page.querySelector('.subwrap').scrollTop = 0; });
    }).catch(function (e) { say(e.message); $('fnSave').disabled = false; });
  }
  function wireForm() {
    form.addEventListener('input', function () { dirty = true; });
    form.addEventListener('click', function (e) {
      var b;
      if (e.target.closest('button') && !e.target.closest('[data-close], #fnSave, #fnSumBtn')) dirty = true;
      if ((b = e.target.closest('[data-close]'))) { closeSub(form); return; }
      if ((b = e.target.closest('#fnSlot .chip, #fnFrom .chip'))) { pick(b.parentNode.id, b.dataset.v); if (b.parentNode.id === 'fnSlot' && dateAuto) $('fnDate').value = autoDay(b.dataset.v); summary(); return; }
      if ((b = e.target.closest('#fnVerdict [data-v]'))) { pick('fnVerdict', b.classList.contains('on') ? '' : b.dataset.v); return; }
      if ((b = e.target.closest('[data-rs]'))) {
        var s = X.shop[+b.dataset.rs]; if (!s) return;
        $('fnShop').value = s.name; var lb = latestBranch(s); if (lb) useBranch(lb);
        clearErr(); refreshLists(); summary(); $('fnDishes').querySelector('.fdn').focus();
        return;
      }
      if ((b = e.target.closest('[data-br]'))) {
        var br = b.dataset.br && X.branch[+b.dataset.br];
        [].forEach.call($('fnBranches').children, function (c) { c.classList.toggle('on', c === b); });
        if (br) useBranch(br); else { ['fnArea', 'fnLabel', 'fnAddr', 'fnPlat'].forEach(function (i) { $(i).value = ''; }); $('fnArea').focus(); }
        summary();
        return;
      }
      if ((b = e.target.closest('[data-dv]'))) {
        var on = b.classList.contains('on');
        [].forEach.call(b.parentNode.children, function (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
        if (!on) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }            
        return;
      }
      if ((b = e.target.closest('.fd-x'))) {
        var row = b.closest('.fd-dish');
        if ($('fnDishes').children.length > 1) fold(row, function () { var hadF = row.contains(document.activeElement); row.remove(); if (hadF) try { $('fnMore').focus({ preventScroll: true }); } catch (er) {} });
        else { row.querySelectorAll('input').forEach(function (i) { i.value = ''; }); row.querySelectorAll('[data-dv]').forEach(function (x) { x.classList.remove('on'); }); row.querySelectorAll('.fd-err').forEach(function (x) { x.remove(); }); }   
        return;
      }
      if (e.target.closest('#fnMore')) { var nd = dishRow(); grow(nd); nd.querySelector('.fdn').focus({ preventScroll: true }); setTimeout(function () { nd.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); }, RM ? 0 : 280); return; }
      if (e.target.closest('#fnSumBtn')) {
        var mb = $('fnMoreBox');
        if (mb.hidden) { setMore(true); grow(mb, 280); setTimeout(function () { var sw2 = form.querySelector('.subwrap'), over = mb.getBoundingClientRect().top + 220 - sw2.getBoundingClientRect().bottom; if (over > 0) sw2.scrollBy({ top: over, behavior: RM ? 'auto' : 'smooth' }); }, 120); }
        else {
          keepRoom(form.querySelector('.subwrap'), mb.offsetHeight);   
          fold(mb, function () { mb.getAnimations().forEach(function (a) { a.cancel(); }); mb.style.overflow = ''; setMore(false); }, 220);
        }
        return;
      }
      if (e.target.closest('#fnClear')) {
        if (!hasDraft()) { say('本来就是空的'); return; }
        var snap = snapForm();
        resetForm(null);
        undoBar('清空了这一笔', function () { undoBar(null); restoreForm(snap); say('回来了'); }).dataset.form = '1';   
        setTimeout(function () { var u = document.getElementById('fdundo'); if (u && !pend) u.remove(); }, 6000);
        return;
      }
      if (e.target.closest('#fnPhotoBtn')) { $('fnPhoto').click(); return; }
      if (e.target.closest('#fnSave')) { save(); }
    });
    $('fnShop').addEventListener('input', function () { clearErr(); refreshLists(); });
    $('fnShop').addEventListener('change', function () {
      var s = shopByName($('fnShop').value);
      refreshLists();
      if (s && !$('fnArea').value) { var lb = latestBranch(s); if (lb) useBranch(lb); summary(); }
    });
    $('fnCity').addEventListener('input', function () { $('fnCityErr').hidden = true; summary(); });
    $('fnCity').addEventListener('change', function () { setCur(curFor($('fnCity').value.trim())); refreshLists(); summary(); });
    $('fnDate').addEventListener('change', function () { dateAuto = false; summary(); });
    $('fnPhoto').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      say('传照片…');
      shrink(f).then(function (du) { return api('/api/upload', { dataURL: du }); })
        .then(function (j) { photo = j.url; $('fnPhotoImg').src = j.url; $('fnPhotoImg').hidden = false; dirty = true; })
        .catch(function (e) { say(e.message); });
      this.value = '';
    });
  }

  function start() {
    if (!build()) return;
    if (SOLO) { page.classList.add('on'); load(); }
  }
  if (document.getElementById('app')) start(); else document.addEventListener('DOMContentLoaded', start);
  window.foodUI = { reload: load };
})();
