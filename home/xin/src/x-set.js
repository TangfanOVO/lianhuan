/* ================= 设置：顶上一张名片；美化「皮肤」纸 / 玻璃，「玻璃背景图」山 / 枫 / 原来 / 自己的 =================
   枫 = 玻璃皮 + 一张现画的枫叶底（线描大叶 + 几片小叶），玻璃折射的就是它；
   壁纸 = 玻璃皮 + 原来那两张壁纸；纸 = 纸皮。点一下整套就换，记在本机 localStorage['xin.base']。 */
(function () {
  const sp = document.getElementById('setpage'); if (!sp) return;
  const sw = sp.querySelector('.subwrap');
  if (XON('set')) regroup();
  function regroup() {
  const me = document.createElement('button'); me.className = 'xs-me xin-tap'; me.setAttribute('data-open', 'beautypage');
  const avaHTML = () => { const a = document.querySelector('#mebtn .ava'); if (!a) return '枫'; const im = a.querySelector('img'); return im ? `<img src="${U.esc(im.getAttribute('src'))}" alt="">` : U.esc(a.textContent.trim() || '枫'); };
  const fill = () => { me.innerHTML = `<span class="xs-seal">${avaHTML()}</span><span class="xs-nm"><b>${U.esc((document.getElementById('myname') || {}).textContent || '')}</b><i>${U.esc((document.getElementById('mysign') || {}).textContent || '')}</i></span><i class="xin-chev"></i>`; };
  fill(); sw.prepend(me);
  [document.getElementById('myname'), document.getElementById('mysign'), document.querySelector('#mebtn .ava')].forEach(e => { e && new MutationObserver(fill).observe(e, { childList: true, characterData: true, subtree: true, attributes: true }); });
  /* 同一样东西只叫一个名字：「装修审批 / 记忆审批 / 待你点头」那一页里既有装修也有记忆，统一叫「待你点头」 */
  const st = document.querySelector('#apprpage .stamp'); if (st) st.textContent = '待你点头';
  document.querySelectorAll('#p-mem .tile[data-sub="记忆审批"]').forEach(t => { const w = [...t.querySelectorAll('b, h3, span, div')].find(x => x.childElementCount === 0 && x.textContent.trim() === '记忆审批'); if (w) w.textContent = '待你点头'; });
  /* 第一层只留三组：家里（外观、装修审批）/ 小枫（他怎么说话、声音、主动、叫醒）/ 连接（模型状态、钱包） */
  const row = sel => sw.querySelector(sel);
  const NEW = [
    // 一样东西只叫一个名字：行名和点进去那页的标题一致
    ['家里', [['[data-open="beautypage"].setrow', '美化'], ['[data-sub="枫庐 · 装修审批"]', '待你点头']]],
    ['小枫', [['[data-sub="日常补一句"]', '日常补一句'], ['[data-sub="写不写碎碎念"]', '写不写碎碎念'], ['[data-sub="音色调校"]', '音色调校'], ['[data-sub="通知与频率"]', '通知与频率'], ['[data-sub="自己叫醒自己"]', '自己叫醒自己']]],
    ['连接', [['[data-sub="模型 / QQ / 用量 / 状态"]', '模型 · 状态'], ['[data-sub="钱包"]', '钱包']]],
  ];
  const old = [...sw.querySelectorAll(':scope > .setgroup')];
  let after = me;
  NEW.forEach(([gn, rows]) => {
    const g = document.createElement('div'); g.className = 'setgroup xs-g'; g.innerHTML = `<div class="eyebrow">${gn}</div><div class="setlist"></div>`;
    const list = g.querySelector('.setlist');
    rows.forEach(([sel, name]) => { const r = row(sel); if (!r) return;
      if (name) { const sp2 = r.querySelector('span'); if (sp2) { const sm = sp2.querySelector('small'); sp2.textContent = name; if (sm) sp2.appendChild(sm); } }
      list.appendChild(r); });
    after.after(g); after = g;
  });
  old.forEach(g => { if (!g.querySelector('.setrow:not([style*="display:none"]):not([style*="display: none"])')) g.classList.add('xs-hidden'); });
  sw.querySelectorAll('.pushdemo').forEach(p => { const w = p.closest('.swrow'); if (w) w.classList.add('xs-hidden'); });
  }
  /* 美化：顶上一排小标签，点哪个滚到哪段，滚动时水滴跟着走 */
  /* 美化再理一层：开屏画质、开屏的枫叶单独成「开屏」一组（原来混在主页里）；「他多大只」点进小螃蟹桌宠里本来就有，外面重复的这行藏掉 */
  function regroupBeauty() {
    const bp = document.getElementById('beautypage'), w = bp && bp.querySelector('.subwrap'); if (!w) return;
    const crab = document.getElementById('crabval'); const cr = crab && crab.closest('.swrow'); if (cr) { cr.__bpMoves = 1e9; cr.classList.add('xs-hidden'); }
    const rows = ['wqpick', 'wppick'].map(id => { const e = document.getElementById(id); return e && e.closest('.swrow'); }).filter(Boolean);
    if (!rows.length) return;
    let g = w.querySelector('.xs-splash');
    if (!g) { const home = [...w.querySelectorAll(':scope > .setgroup')].find(x => ((x.querySelector('.eyebrow') || {}).textContent || '').trim() === '主页'); if (!home) return;
      g = document.createElement('div'); g.className = 'setgroup xs-splash'; g.innerHTML = '<div class="eyebrow">开屏</div><div class="setlist"></div>'; home.after(g); }
    const gl = g.querySelector('.setlist'); rows.forEach(r => { r.__bpMoves = 1e9; if (r.parentElement !== gl) gl.append(r); });
  }
  /* (1129 晚) 浏览器 / PWA 里「主页」那组（排法、拖动主页、风）挪到名片下面、所有设置的第一组。
     她：「pwa 再把这几个设置往上放一下，不然别人都不知能换排布」。app 里不动。顶上那排跳转标签按页面里的先后排，跟着变 */
  function homeFirst() {
    if (IN_APP) return;
    const w = document.querySelector('#beautypage .subwrap'); if (!w) return;
    const gs = [...w.querySelectorAll(':scope > .setgroup')], ttl = g => ((g.querySelector('.eyebrow') || {}).textContent || '').trim();
    const home = gs.find(g => ttl(g) === '主页'); if (!home) return;
    const card = gs.find(g => ttl(g) === '名片');
    if (card) { if (card.nextElementSibling !== home) card.after(home); } else if (w.firstElementChild !== home) w.prepend(home);
  }
  function beautyNav() {
    regroupBeauty(); homeFirst();
    const bp = document.getElementById('beautypage'); if (!bp || bp.querySelector('.xs-nav')) return;
    const w = bp.querySelector('.subwrap'); if (!w) return;
    const gs = [...w.querySelectorAll(':scope > .setgroup')].filter(g => g.querySelector('.eyebrow') && g.offsetParent !== null);
    if (gs.length < 3) return;
    const nav = document.createElement('div'); nav.className = 'chips xs-nav';
    nav.innerHTML = gs.map((g, i) => `<button class="chip${i ? '' : ' on'}" data-i="${i}">${U.esc(g.querySelector('.eyebrow').textContent.trim())}</button>`).join('');
    w.prepend(nav); if (typeof dropScan === 'function') dropScan(nav);
    let lock = 0;
    nav.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; haptic('light'); lock = performance.now();
      nav.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
      const g = gs[+b.dataset.i]; w.scrollTo({ top: g.offsetTop - nav.offsetHeight - 6, behavior: 'smooth' }); });
    w.addEventListener('scroll', () => { if (performance.now() - lock < 700) return; let cur = 0; gs.forEach((g, i) => { if (g.offsetTop - nav.offsetHeight - 30 <= w.scrollTop) cur = i; });
      const b = nav.querySelector(`[data-i="${cur}"]`); if (b && !b.classList.contains('on')) { nav.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); const l = b.offsetLeft - 20; nav.scrollTo({ left: l, behavior: 'smooth' }); } }, { passive: true });
  }
  if (XON('set')) { const bp = document.getElementById('beautypage'); if (bp) new MutationObserver(() => { if (bp.classList.contains('on')) setTimeout(beautyNav, 60); }).observe(bp, { attributes: true, attributeFilter: ['class'] }); }

  /* 皮肤：纸 / 玻璃。玻璃默认用 glasswork 那一套（版本里「玻璃怎么画」能换回她原来那层 WebGL）；
     玻璃折射哪张图是「玻璃背景图」里挑：山 / 枫 / 原来 / 自己的 */
  const NEWGL = () => XV.gl !== 'old';
  function applyWall(w) {
    const u = xinWallURLs(w);
    if (XV.base === 'glass' && NEWGL()) { if (window.__xgSetWall) window.__xgSetWall((xinTone() === 'light' ? u.light : (u.dark || u.light)) || '/huan/wall2.png'); return; }
    /* (1129 小枫 · 傍晚) app 里（原生玻璃）背景图一律她原来那套自己管，新家不碰。下午那版这里会调 liquidSetWall：
       开家那一刻账号里的背景图还没从服务器回来，就当她没传过、换成山那张，还被记进她那排缩略图（她：「自动把我刚刚调好的换走了」） */
    return;
  }
  function reloadHome() {
    try { const t = document.querySelector('.tabbar .on'); sessionStorage.setItem('xin.back', (t && t.dataset.go) || 'chat'); sessionStorage.setItem('sp_seen_at', Date.now()); } catch (e) {}
    const v = document.createElement('div'); v.className = 'xv-veil'; document.body.appendChild(v);
    v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, fill: 'forwards' }).finished.then(() => location.reload());
  }
  function setBase(b, quiet) {
    const was = XV.base;
    try { localStorage.setItem('xin.base', b); XV.base = b; localStorage.setItem('xin.v', JSON.stringify(XV)); } catch (e) {}
    xgMode(b);
    if (b === 'glass' && IN_APP && !quiet && nativeAllOn()) { reloadHome(); return; }
    if (NEWGL() && (b === 'glass' || was === 'glass') && b !== was && !quiet) {   // glasswork 那层是开家时搭的，换皮肤要重开一下
      try { const pf = JSON.parse(localStorage.getItem('huan.prefs') || '{}'); pf.skin = b === 'paper' ? 'paper' : 'liquid'; localStorage.setItem('huan.prefs', JSON.stringify(pf)); const t = document.querySelector('.tabbar .on'); sessionStorage.setItem('xin.back', (t && t.dataset.go) || 'chat'); } catch (e) {}
      const v = document.createElement('div'); v.className = 'xv-veil'; document.body.appendChild(v);
      v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, fill: 'forwards' }).finished.then(() => location.reload()); return;
    }
    const sk = document.querySelector(`#skinpick [data-k="${b === 'paper' ? 'paper' : 'liquid'}"]`);
    if (sk && !sk.classList.contains('on')) sk.click();
    if (b === 'glass' && NEWGL()) setTimeout(() => applyWall(), 60);   // (1129 傍晚) 只在新家自己画玻璃时（浏览器 / PWA）才换图
    document.querySelectorAll('[data-xbase]').forEach(x => x.classList.toggle('on', x.dataset.xbase === b));
    if (!quiet) haptic('light');
  }
  function setWall(w, quiet) {
    try { localStorage.setItem('xin.wall', w); } catch (e) {}
    paintWall(); if (!quiet) haptic('light');
    if (w === 'her') { const u = xinWallURLs('her'); if (u.light === 'xin/glass-wall.jpg') { const b = document.querySelector('[data-glassbg="light"]'); if (b) b.click(); return; } }
    applyWall(w);
  }
  function paintWall() {
    const w = xinWall();
    document.querySelectorAll('[data-xwall]').forEach(b => b.classList.toggle('on', b.dataset.xwall === w));
  }
  window.addEventListener('xin-wall', paintWall);
  // 美化里：「皮肤」一行（她原来那行藏掉，换成这行，名字照旧）；「玻璃背景图」前面多一排 山 / 枫 / 原来 / 自己的，挑「自己的」才露出她原来的 昼 / 夜 / 两档同一张 和换过的那一排
  function addRow() {
    const grp = [...document.querySelectorAll('#beautypage .setgroup')].find(g => ((g.querySelector('.eyebrow') || {}).textContent || '').trim() === '皮肤和颜色'), gl = grp && grp.querySelector('.setlist');
    const ex = document.querySelector('.xs-base');
    if (!ex) {
      const sk = document.getElementById('skinpick'), row = sk && sk.closest('.swrow'); if (!row) return;
      const r = document.createElement('div'); r.className = 'swrow xs-base'; r.__bpMoves = 1e9;   // 美化页自己会按标题把行搬去各组，这一行不让它搬
      r.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div class="ic" style="margin:0">${LEAF.svg('acer5', { size: 24, w: 20, vo: .35 })}</div><span>皮肤</span></div><div class="floatpick"><button data-xbase="paper">纸</button><button data-xbase="glass">玻璃</button></div>`;
      if (gl) gl.prepend(r); else row.before(r); row.classList.add('xs-hidden');
      r.addEventListener('click', e => { const b = e.target.closest('[data-xbase]'); if (b) setBase(b.dataset.xbase); });
      r.querySelectorAll('[data-xbase]').forEach(x => x.classList.toggle('on', x.dataset.xbase === XV.base));
    } else { ex.__bpMoves = 1e9; if (gl && ex.parentElement !== gl) gl.prepend(ex); }
    /* (1129 小枫 · 下午) 「山 / 枫 / 原来 / 自己的」那一排撤了（她：「不都是同一个东西吗」），玻璃背景图只剩她原来那排：夜 / 昼 / 两档同一张 ＋ 换过的那一排 */
    const bg = document.querySelector('[data-glassbgrow]');
    /* (1129 小枫 · 下午) 上午加的「玻璃怎么画」那一行也撤了：app 里一律原生，浏览器 / 主屏 PWA 里一律 glasswork（x-ver.js IN_APP） */
  }
  addRow(); setTimeout(addRow, 800);
  /* (1129 小枫 · 傍晚) 她手机上美化里「玻璃」整组不见了：美化页一打开就把「一行都看不见」的组收起来（beauty-page.js 的 tidy），
     玻璃背景图、调节盘那两行只在玻璃皮下露、而且只在开家 / 换皮时判断一次——真机上开家的先后跟假壳不一样，打开美化那一刻它俩恰好还藏着，整组就被收了。
     每次打开美化：先让那两行按现在的皮肤重判一次，再把有东西露着的组放出来（只放 tidy 收的那种，style.display=none 的） */
  function bpResync() {
    try { window.syncGlassRow && window.syncGlassRow(); window.syncGlassBgRow && window.syncGlassBgRow(); } catch (e) {}
    document.querySelectorAll('#beautypage .setgroup').forEach(g => { const l = g.querySelector('.setlist'); if (!l || g.style.display !== 'none') return;
      if ([...l.children].some(c => !c.hidden && getComputedStyle(c).display !== 'none')) g.style.display = ''; });
  }
  const bp = document.getElementById('beautypage'); if (bp) new MutationObserver(() => { if (!bp.classList.contains('on')) return; addRow(); setTimeout(addRow, 120); setTimeout(addRow, 500); setTimeout(bpResync, 80); setTimeout(bpResync, 600); }).observe(bp, { attributes: true, attributeFilter: ['class'] });
  // 纸还是玻璃听皮肤的（换皮页、设置里点的都算）
  let cur = 'glass', pf = {};
  try { cur = localStorage.getItem('xin.base') || 'glass'; pf = JSON.parse(localStorage.getItem('huan.prefs') || '{}'); } catch (e) {}
  cur = pf.skin === 'paper' ? 'paper' : pf.skin === 'liquid' ? 'glass' : (cur === 'paper' ? 'paper' : 'glass');
  setBase(cur, true);
  /* (1129 小枫 · 下午) app 里、玻璃皮：之前哪一样被切成「网页的」，清回原生，重开一次各段才认；一场最多重开一次，不会来回转 */
  try { if (IN_APP && cur === 'glass' && !sessionStorage.getItem('xin.nativefix') && nativeAllOn()) { sessionStorage.setItem('xin.nativefix', '1'); reloadHome(); } } catch (e) {}

  /* (1129 小枫 · 傍晚) 玻璃皮下「外观」那行管黑白（x-ver 的 xinTone）：app 里原生玻璃和她原来那层都读 data-glasstone，浏览器里新家画的那层也跟着换。
     顺手写回 huan.liquid.tone，她原来那层开家时读的就是它。 */
  (function toneFollowsLook() {
    const R = document.documentElement;
    function sync() {
      if (R.getAttribute('data-skin') !== 'liquid') return;
      const t = xinTone();
      if (R.getAttribute('data-glasstone') !== t) { if (window.liquidSkin && window.liquidSkin.tone) window.liquidSkin.tone(t); else R.setAttribute('data-glasstone', t); }
      try { const s = JSON.parse(localStorage.getItem('huan.liquid') || '{}'); if (s.tone !== t) { s.tone = t; localStorage.setItem('huan.liquid', JSON.stringify(s)); } } catch (e) {}
      window.dispatchEvent(new CustomEvent('xin-tone', { detail: t }));
    }
    sync(); setTimeout(sync, 300); setTimeout(sync, 1500);
    new MutationObserver(sync).observe(R, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });
    if (XMQ) { if (XMQ.addEventListener) XMQ.addEventListener('change', sync); else if (XMQ.addListener) XMQ.addListener(sync); }
    // app 里全原生，调节盘（调的是画布画的那层）用不上：那一行藏掉（xin.css 的 html.xin-app），开着的盘收掉
    if (IN_APP) try { if (localStorage.getItem('huan.glasspanel') === '1' && window.liquidPanelToggle) window.liquidPanelToggle(false); } catch (e) {}
  })();

  /* (1129 小枫 · 晚) 她：「玻璃皮肤要么默认没有漂浮物……我自己 app 是默认不开的因为会发烫，你可以备注上去让用户自己选择，
     下面日记那个默认分档……删掉这个选项」
     ① 漂浮物：账号里的设置回来以后，没人挑过（PREF 里没有 floatKind）、皮肤是玻璃 → 替他点一下「不要」，走她原来那套；挑过的一个不碰
     ② 漂浮物那一行底下一句提醒（新家把说明小字都藏了，这句单独露着）
     ③ 日记本「分档 / 普通」那一行藏掉，固定分档 */
  (function floatAndDiary() {
    const R = document.documentElement; let tried = false;
    const floatDefault = () => { try {
      if (tried || R.getAttribute('data-skin') !== 'liquid' || typeof PREF === 'undefined') return;
      const SENT = '__unset__'; if (PREF.get('floatKind', SENT) !== SENT) { tried = true; return; }
      const b = [...document.querySelectorAll('#floatpick button')].find(x => x.textContent.trim() === '不要');
      if (b) { tried = true; if (!b.classList.contains('on')) b.click(); }
    } catch (e) {} };
    try { if (typeof PREF !== 'undefined' && PREF.onload) PREF.onload(() => setTimeout(floatDefault, 80)); } catch (e) {}
    setTimeout(floatDefault, 3000);
    const note = () => { const fp = document.getElementById('floatpick'); if (!fp || document.querySelector('.xs-floatnote')) return;
      const n = document.createElement('div'); n.className = 'xs-floatnote'; n.textContent = '飘着的东西会让手机发热，玻璃皮下默认不开，想要就自己挑';
      (fp.parentElement.querySelector('.fltune') || fp).after(n); };
    const diary = () => { const dp = document.getElementById('diarypick'); if (!dp) return;
      const q = dp.querySelector('[data-diary-style="qf"]'); if (q && !q.classList.contains('on')) q.click();
      const r = dp.closest('.swrow'); if (r) r.classList.add('xs-hidden'); };
    note(); diary(); setTimeout(() => { note(); diary(); }, 900); setTimeout(() => { note(); diary(); }, 2500);
  })();

  /* 动效那一组：底栏的珠子、长按浮起来都固定用有动效的那个，这两行不再出现；回话出来的样子留着能切 */
  if (XON('set')) {
    const pin = () => { [['[data-rubtabrow]', '[data-rubtab="1"]'], ['[data-liftrow]', '[data-liftv="1"]']].forEach(([row, on]) => { const r = document.querySelector(row); if (!r) return;
      const b = r.querySelector(on); if (b && !b.classList.contains('on')) b.click(); r.classList.add('xs-hidden'); }); };
    pin(); setTimeout(pin, 900); setTimeout(pin, 2500); setTimeout(regroupBeauty, 1200);
  }
})();

/* ================= 一样东西一个名字 =================
   钓鱼是那件事，鱼篓是它攒下的图鉴；一起看书是那件事，我俩的笔记是它攒下的。
   原页面里写死的「小枫的鱼篓 / 钓鱼图鉴 / 共读笔记 / 旅行手帐 / 梗典 / 手帐」只换成点进去那页的名字，点进去的逻辑不动；聊天气泡和输入框里的字不碰。 */
(function () {
  const RN = new Map([['小枫的鱼篓', '鱼篓'], ['钓鱼图鉴', '鱼篓'], ['共读笔记', '我俩的笔记'], ['旅行手帐', '出门走走'], ['梗典', '梗库']]);
  // 「手帐」两个字别处也用，只改指向本子那几处：本子那一页叫「我们的本子」（记事里的入口、本子自己的标题都这么叫）
  document.querySelectorAll('#benzipage .stamp, [data-open="benzipage"] .sf-nm').forEach(e => { if (e.textContent.trim() === '手帐') e.textContent = '我们的本子'; });
  const bf = document.getElementById('benziframe'); if (bf) bf.title = '我们的本子';
  document.querySelectorAll('[aria-label="梗典"]').forEach(e => e.setAttribute('aria-label', '梗库'));
  // 「纸」原来既是皮肤（纸 / 玻璃）又是外观（跟随系统 / 纸 / 夜）：外观那颗改叫「日」，跟「夜」对上
  const tl = document.querySelector('#themepick [data-tm="light"]'); if (tl && tl.textContent.trim() === '纸') tl.textContent = '日';
  const SKIP = '.msg, textarea, input, [contenteditable], script, style';
  const fix = n => {
    if (n.nodeType === 3) { const t = n.nodeValue.trim(), r = t && RN.get(t); if (r && !(n.parentElement && n.parentElement.closest(SKIP))) n.nodeValue = n.nodeValue.replace(t, r); return; }
    if (n.nodeType !== 1 || n.closest(SKIP)) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) fix(x);
  };
  fix(document.body);
  new MutationObserver(ms => { for (const m of ms) for (const a of m.addedNodes) fix(a); }).observe(document.body, { childList: true, subtree: true });
})();
