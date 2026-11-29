/* ================= 皮肤「玻璃」：照 glasswork 的作业做的液态玻璃，装成 PWA 也是这一套 =================
   和 iOS 一样分三层：
     内容（消息、卡片）：不是液态玻璃，是一层安静的磨砂，读字为主
     控件（顶上按钮、底栏、输入框、底栏珠子、语音条）：液态玻璃——几乎透明（底色 7%–22%）、背后只糊 1.5px、饱和 1.9、提亮 1.08，
       边缘把后面的东西弯进来、红蓝分开一点（glasswork 的 lens），左上亮边、右下暗一点的亮边；按下去鼓一下再弹回来
     浮起来的卡、菜单：玻璃加一点磨砂；整页的二级页、三杠：厚磨砂
   每块控件读它底下那块壁纸（adapt.js）：亮处深字、暗处换烟色玻璃配浅字，底色浓淡跟着那块的纹理走。
   边缘折射：电脑上的 Chromium（含 Claude 桌面端侧边栏）用 lens.js；iPhone 的 Safari / 装到主屏的 PWA 不认 backdrop-filter 里的 url()，
   就用 refract.js 拿 WebGL 把壁纸在那几块控件底下重新画一遍——弯边、红蓝分开、再调色。
   顶上不是一块板：往上滚的东西在按钮后面一点点糊掉、淡掉（iOS 的滚动边）。
   ★ 给 cc：原生壳里这几块控件直接换系统 Liquid Glass，网页这层 data-native-glass 标好了。 */
if (XV.base === 'glass' && XV.gl !== 'old') (function () {
  const root = document.documentElement, ua = navigator.userAgent;
  const webkit = /AppleWebKit/.test(ua) && !/Chrome\/|Chromium|Edg\//.test(ua);
  const CLEAR = XV.glassk !== 'frost';   // 清透（默认）：全是液态玻璃；磨砂：内容是磨砂、控件是玻璃
  root.classList.add('xg', CLEAR ? 'xg-clear' : 'xg-frost'); root.dataset.engine = webkit ? 'webkit' : 'blink';
  root.setAttribute('data-glasstone', xinTone());   // (1129 傍晚) 原来写死成白、谁改都改回白；现在跟外观走，后面的变化由 x-set 的 toneFollowsLook 管
  // 状态栏 / 手机顶上那条跟着壁纸顶上的颜色
  const metaTone = () => document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', root.getAttribute('data-glasstone') === 'light' ? '#d2d2d1' : '#16181d'));
  metaTone();

  /* ---------- 壁纸 ---------- */
  const wall = document.createElement('div'); wall.className = 'xg-wall'; wall.setAttribute('aria-hidden', 'true');
  const WALL = 'xin/glass-wall.jpg';
  const abs = u => { try { return /^data:/.test(u) ? u : new URL(u, location.href).href; } catch (e) { return u; } };   // 写进 CSS 变量的图要绝对地址，不然在 xin.css 里会按 xin/ 去找
  const pickWall = () => { const u = xinWallURLs(); return (root.getAttribute('data-glasstone') === 'light' ? u.light : (u.dark || u.light)) || '/huan/wall2.png'; };   // (1129 傍晚) 白用昼那张、黑用夜那张
  const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = pickWall();
  wall.append(img); APP.prepend(wall);
  /* 折射哪张图：美化「玻璃背景图」里挑（山 / 枫 / 原来 / 自己的），x-set 调 __xgSetWall；
     在「自己的」下面点 昼 / 夜 传了新图，她那边会调 liquidSetWall，这里接住、记成「自己的」 */
  let wantWall = 0;
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-glassbgfile]')) wantWall = Date.now(); }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-bgh="light"], [data-bgh="dark"]')) wantWall = Date.now(); }, true);   // 换过的那一排里点「用在昼 / 夜」
  const setWall = url => { if (!url || img.getAttribute('src') === url) return; img.src = url; root.style.setProperty('--xg-wall-css', url === WALL ? '' : `url("${abs(url)}")`);
    img.decode().catch(() => {}).then(() => { try { captured(); scan(); } catch (e) {} if (typeof wallAlign === 'function') wallAlign(); window.dispatchEvent(new Event('xg-wall')); }); };
  window.__xgSetWall = setWall;
  window.addEventListener('xin-tone', () => { setWall(pickWall()); metaTone(); });   // (1129 傍晚) 外观一换，背景图跟着换昼 / 夜
  if (img.getAttribute('src') !== WALL) root.style.setProperty('--xg-wall-css', `url("${abs(img.getAttribute('src'))}")`);
  const origSetWall = window.liquidSetWall;
  window.liquidSetWall = function (which, url) {
    const r = origSetWall ? origSetWall.apply(this, arguments) : undefined;
    if ((which === 'light' || which === 'dark') && url && Date.now() - wantWall < 20000 && !/\/huan\/wall2?\.png$/.test(url)) {
      try { localStorage.setItem('xin.wall', 'her'); } catch (e) {} if (which === (root.getAttribute('data-glasstone') === 'light' ? 'light' : 'dark')) setWall(url); window.dispatchEvent(new Event('xin-wall')); }   // (1129 傍晚) 只有传的正好是眼下那一档才马上换
    return r;
  };

  /* ---------- 哪些是液态玻璃（控件）---------- */
  const CTRL = ['#app > .top .iconbtn', '#app > .top .me', 'nav.tabbar', '#composer', '.vn-cap', '.vn-bead', '.xv-fab'].join(',');
  const CONTENT = '#app .msg:not(.vnmsg):not(.sticker):not(.papernote),#app .page [data-glass]:not([data-nogl]),.sub.on > .top .iconbtn,.sub.on > .top .stamp,.xin-search,.xw-dwrap,.chips.xs-nav,.xm-stage,.xm-read,.xin-book .bookcard,.sf-spine,.sf-laid';
  const LENSED = CTRL + ',.xin-card,.popmenu' + (CLEAR ? ',' + CONTENT + ',.drawer.on,.sheet' : '');
  const LENS_MAX = CLEAR ? 30 : 14;
  // 手机上画进 WebGL 的那几块（最多 8 块，挑最常在眼前的）
  const RF = ['#app > .top .iconbtn', '#app > .top .me', 'nav.tabbar', '#composer', '.xw-dwrap'];

  /* ---------- 清透：二级页 / 三杠 / 底下的单子自己是一层壁纸，和后面的壁纸对齐 ---------- */
  function wallAlign() {
    const W = APP.clientWidth, H = APP.clientHeight, iw = img.naturalWidth || 1207, ih = img.naturalHeight || 2576, k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
    const cx = (W - dw) / 2, cy = (H - dh) / 2;
    APP.style.setProperty('--xg-ws', `${dw}px ${dh}px`);
    APP.querySelectorAll('.sub, .drawer, .sheet').forEach(el => { el.style.setProperty('--xg-wx', (cx - el.offsetLeft) + 'px'); el.style.setProperty('--xg-wy', (cy - el.offsetTop) + 'px'); });
  }
  if (CLEAR) { img.decode().catch(() => {}).then(wallAlign); addEventListener('resize', wallAlign); setTimeout(wallAlign, 800); }

  /* ---------- 顶上的滚动边 ---------- */
  const edge = document.createElement('div'); edge.className = 'xg-edge'; edge.setAttribute('aria-hidden', 'true');
  const wallEl = APP.querySelector('.xg-wall'); (wallEl || APP.firstChild).after(edge);
  function edgeFit() {
    const A = APP.getBoundingClientRect(), top = APP.querySelector(':scope > .top'), fold = APP.querySelector('.mh-fold');
    let b = top ? top.getBoundingClientRect().bottom - A.top : 64;
    if (fold) { const r = fold.getBoundingClientRect(); if (r.height > 4 && getComputedStyle(fold).visibility !== 'hidden' && +getComputedStyle(fold).opacity > .1 && r.top - A.top < b + 30) b = Math.max(b, r.bottom - A.top); }
    APP.style.setProperty('--xg-edge', Math.round(b + 26) + 'px');
  }
  edgeFit(); addEventListener('resize', edgeFit);
  document.querySelectorAll('.tabbar [data-go]').forEach(t => t.addEventListener('click', () => setTimeout(edgeFit, 420)));
  setTimeout(edgeFit, 900);

  /* ---------- 按下去鼓一下（液态玻璃被手指压住的感觉），松开弹回来 ---------- */
  const PRESS = '#app > .top .iconbtn,#app > .top .me,.tabbar .leaf,.sub.on > .top .iconbtn,.vn-bead,.xv-fab,#composer button';
  APP.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest(PRESS); if (!el || RM()) return;
    if (el._xgp) el._xgp.cancel();
    el._xgp = el.animate([{ scale: '1' }, { scale: '1.09' }], { duration: 220, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' });
    const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
      const a = el._xgp; el._xgp = el.animate([{ scale: '1.09' }, { scale: '.97', offset: .45 }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' }); if (a) a.cancel(); };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }, true);

  /* ---------- 读壁纸，挑字色和浓淡（adapt.js） ---------- */
  const read = GW_ADAPT.sampler();
  const captured = () => read.capture(img, APP.clientWidth, APP.clientHeight);
  const setV = (el, k, v) => { const o = parseFloat(el.style.getPropertyValue(k)); if (!isFinite(o) || Math.abs(o - v) > .03) el.style.setProperty(k, v.toFixed(3)); };
  function decide(el, A) {
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.bottom < A.top || r.top > A.bottom) return;
    const patch = read.sample({ x: r.left - A.left, y: r.top - A.top, w: r.width, h: r.height }); if (!patch) return;
    const ink = GW_ADAPT.pickInk(patch.luminance, el.dataset.gink, .5), kind = ink === 'light' ? 'dark' : 'light';
    el.dataset.gink = ink; if (el.dataset.gk !== kind) el.dataset.gk = kind;
    const a = GW_ADAPT.adapt(patch, ink);
    setV(el, '--density', a.density); setV(el, '--keep', a.saturate);
    setV(el, '--floor', GW_ADAPT.tintFloor(patch.luminance, patch.texture, ink, kind === 'light' ? 1 : 30 / 255));
  }
  let scanT = 0;
  function scan() {
    scanT = 0; if (!read.ready && !captured()) return;
    const A = APP.getBoundingClientRect();
    APP.querySelectorAll(CLEAR ? CTRL + ',' + CONTENT : CTRL).forEach(el => decide(el, A)); document.querySelectorAll('body > .xv-fab').forEach(el => decide(el, A));
  }
  const soon = () => { if (!scanT) scanT = setTimeout(() => (window.requestIdleCallback || setTimeout)(scan), 220); };
  img.decode().catch(() => {}).then(() => { captured(); scan(); });
  addEventListener('resize', () => { captured(); soon(); });
  APP.addEventListener('scroll', soon, true);
  new MutationObserver(soon).observe(APP, { childList: true, subtree: true });

  /* ---------- 边缘折射 ---------- */
  const LENS = new Map();
  // 折射那一圈：glasswork 原来 40px 宽、往里拉 1.1 倍，在手机这么小的控件上太猛了，收到 14px、0.7 倍，分色也减半
  const GL0 = { rim: 14, edge: .7, disp: .08, blur: .5, cblur: 6, tint: 0, bri: 1.06 };   // 调节盘的默认值
  let GL = Object.assign({}, GL0); try { Object.assign(GL, JSON.parse(localStorage.getItem('xin.gl') || '{}')); } catch (e) {}
  let RIM = GL.rim, EDGE = GL.edge, DISP = GL.disp;
  const lensOpt = { rim: RIM, edge: EDGE, power: 2.6, dispersion: DISP };
  function lensSync() {
    if (!GW_LENS.isLensSupported() || forceRF) return;
    const want = new Set();
    const A = APP.getBoundingClientRect();   // 只给眼前的挂（滑出屏幕的拆掉），消息多也不卡
    document.querySelectorAll(LENSED).forEach(el => { const r = el.getBoundingClientRect(); if (r.width >= 32 && r.height >= 32 && r.bottom > A.top - 80 && r.top < A.bottom + 80 && r.right > A.left && r.left < A.right && getComputedStyle(el).visibility !== 'hidden') want.add(el); });
    LENS.forEach((l, el) => { if (!want.has(el) || !el.isConnected) { l.destroy(); LENS.delete(el); } });
    want.forEach(el => { if (!LENS.has(el) && LENS.size < LENS_MAX) LENS.set(el, GW_LENS.liquidGlass(el, lensOpt)); });
  }
  let lensT = 0; const lensSoon = () => { clearTimeout(lensT); lensT = setTimeout(lensSync, 260); };
  let forceRF = false; try { forceRF = localStorage.getItem('xin.xgrf') === '1'; } catch (e) {}
  if (GW_LENS.isLensSupported() && !forceRF) {
    new MutationObserver(lensSoon).observe(APP, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    APP.addEventListener('scroll', lensSoon, true);
    setTimeout(lensSync, 600);
  } else if (typeof WebGL2RenderingContext === 'function') {
    /* iPhone / Safari（装到主屏的 PWA 也是这条）：两张 WebGL 画布
       · 内容那张垫在壁纸上、页面下：消息、主页卡片后面只有壁纸，就在它们底下把壁纸弯过、分好色画一遍（最多 24 块）；这几块自己不再糊
       · 控件那张垫在页面上、控件下：底栏、输入框、顶上按钮只画边上那一圈弯过的壁纸，中间留空——后面滑过的字照样透过来 */
    const mk = (cls, before) => { const c = document.createElement('canvas'); c.className = 'xg-rf ' + cls; c.setAttribute('aria-hidden', 'true'); before ? before.after(c) : APP.append(c); return c; };
    const cvC = CLEAR ? mk('xg-rf-c', APP.querySelector('.xg-wall')) : null, cvB = mk('xg-rf-b');
    const subOn = () => !!APP.querySelector('.sub.on');
    const box = (el, A, o) => { const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.bottom < A.top || r.top > A.bottom || r.right < A.left || r.left > A.right) return null;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .05) return null;
      const k = parseFloat(el.style.getPropertyValue('--keep')) || 1;
      return { x: r.left - A.left, y: r.top - A.top, w: r.width, h: r.height, radius: parseFloat(cs.borderTopLeftRadius) || 0, rim: Math.min(RIM, Math.min(r.width, r.height) / 3.5),
        edge: EDGE, power: 2.6, blur: o.rim ? 0 : o.blur, saturate: o.rim ? 1 : 1.04, contrast: 1, brightness: o.rim ? 1 : GL.bri - .03, keep: o.rim ? -1 : k, dispersion: DISP }; };   // 只画边的那几块：调色交给它自己的 CSS，这里只弯，不然边上会亮一圈
    const barSurf = () => { const A = APP.getBoundingClientRect(), out = []; if (subOn()) return out;
      RF.forEach(sel => APP.querySelectorAll(sel).forEach(el => { if (out.length >= 8) return; const b = box(el, A, { blur: 1, rim: true }); b && out.push(b); })); window.__xgB = out.length; return out; };
    const conSurf = () => { const A = APP.getBoundingClientRect(), out = []; if (subOn()) { window.__xgC = 0; return out; }   // 背后模糊跟着调节盘
      APP.querySelectorAll('#app .msg:not(.vnmsg):not(.sticker):not(.papernote), #app .page [data-glass]:not([data-nogl]), #app .xm-stage, #app .xm-read, #app .sf-spine, #app .sf-laid').forEach(el => { if (out.length >= 24) return; const b = box(el, A, { blur: GL.blur }); if (b) { out.push(b); el.classList.add('xg-rfs'); } });
      window.__xgC = out.length; return out; };
    let imgOk = false;   // 图没完全解出来之前不传，传了半张会一直是黑的
    const src = () => (imgOk ? { el: img, moving: false } : null);
    const list = [];
    try { list.push(GW_REFRACT.createRefraction(cvB, { source: src, surfaces: barSurf })); } catch (e) {}
    if (cvC) try { list.push(GW_REFRACT.createRefraction(cvC, { source: src, surfaces: conSurf, max: 24 })); } catch (e) {}
    const rfs = list.filter(Boolean);
    if (rfs.length) {
      root.dataset.xgrf = 'webgl'; rfs.forEach(r => r.setEnabled(true));
      [cvB, cvC].forEach(c => c && c.addEventListener('refractionfailed', () => { rfs.forEach(r => r.setEnabled(false)); delete root.dataset.xgrf; }));
      const wake = () => rfs.forEach(r => r.wake());
      ['pointerdown', 'pointermove', 'pointerup', 'transitionend', 'animationend', 'touchmove'].forEach(t => APP.addEventListener(t, wake, { capture: true, passive: true }));
      APP.addEventListener('scroll', wake, { capture: true, passive: true }); addEventListener('resize', wake);
      new MutationObserver(wake).observe(APP, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
      img.decode().catch(() => {}).then(() => { imgOk = img.complete && img.naturalWidth > 0; rfs.forEach(r => r.reset()); });
      window.addEventListener('xg-wall', () => { imgOk = img.complete && img.naturalWidth > 0; rfs.forEach(r => r.reset()); });
    }
  }
  window.__xgLens = () => LENS.size;

  /* ---------- 美化「玻璃调节盘」：玻璃下调的是这一套（她原来那盘调的是另一层 WebGL 玻璃，这时候歇着） ---------- */
  function applyGL(save) {
    RIM = GL.rim; EDGE = GL.edge; DISP = GL.disp; lensOpt.rim = RIM; lensOpt.edge = EDGE; lensOpt.dispersion = DISP;
    LENS.forEach(l => l.update({ rim: RIM, edge: EDGE, dispersion: DISP }));
    root.style.setProperty('--gwx-blur', GL.blur + 'px'); root.style.setProperty('--gwx-cblur', GL.cblur + 'px');
    root.style.setProperty('--gwx-tint', GL.tint); root.style.setProperty('--gwx-bri', GL.bri);
    window.dispatchEvent(new Event('xg-wall'));
    if (save) try { localStorage.setItem('xin.gl', JSON.stringify(GL)); } catch (e) {}
  }
  applyGL(false);
  const ROWS = [['rim', '折射那一圈', 0, 40, 1, 'px'], ['edge', '弯多少', 0, 1.6, .05, ''], ['disp', '分色', 0, .3, .01, ''], ['blur', '背后模糊', 0, 8, .5, 'px'], ['cblur', '输入框模糊', 0, 20, 1, 'px'], ['tint', '加白', 0, .4, .01, ''], ['bri', '提亮', .9, 1.2, .01, '']];
  let pnl = null, perfT = 0;
  function xgPanel(on) {
    if (!on) { if (pnl) { const p = pnl; pnl = null; clearInterval(perfT); p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 220, fill: 'forwards' }).finished.then(() => p.remove()); } return; }
    if (pnl) return;
    pnl = document.createElement('div'); pnl.className = 'xg-panel'; pnl.setAttribute('data-native-glass', 'xin-panel');
    pnl.innerHTML = `<div class="xgp-h"><b>玻璃调节盘</b><button type="button" data-a="reset">还原</button><button type="button" data-a="fold" aria-label="收起"><i class="xin-chev"></i></button></div>`
      + ROWS.map(([k, n, mn, mx, st, u]) => `<label class="xgp-r"><span>${n}</span><em data-v="${k}">${GL[k]}${u}</em><input type="range" min="${mn}" max="${mx}" step="${st}" value="${GL[k]}" data-k="${k}"></label>`).join('')
      + `<div class="xgp-perf"></div><a class="xgp-cr" href="https://github.com/kubai087/glasswork" target="_blank" rel="noopener">玻璃改自 glasswork<br>kubai087 · MIT</a>`;
    document.body.appendChild(pnl);
    pnl.animate([{ opacity: 0, transform: 'translateY(14px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE.out });
    pnl.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; GL[k] = +e.target.value; const u = ROWS.find(r => r[0] === k)[5]; pnl.querySelector(`[data-v="${k}"]`).textContent = GL[k] + u; applyGL(true); });
    pnl.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; haptic('light');
      if (a.dataset.a === 'reset') { GL = Object.assign({}, GL0); applyGL(true); pnl.querySelectorAll('input[data-k]').forEach(i => { i.value = GL[i.dataset.k]; pnl.querySelector(`[data-v="${i.dataset.k}"]`).textContent = GL[i.dataset.k] + ROWS.find(r => r[0] === i.dataset.k)[5]; }); }
      else pnl.classList.toggle('fold'); });
    // 一行帧数：最近 1 秒多少帧、最慢一帧、几块在折射
    const ts = []; let last = performance.now();
    const tick = now => { if (!pnl) return; ts.push(now - last); last = now; if (ts.length > 120) ts.shift(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    perfT = setInterval(() => { const pf = pnl && pnl.querySelector('.xgp-perf'); if (!pf || !ts.length) return; const avg = ts.reduce((a, b) => a + b, 0) / ts.length;
      pf.textContent = `${Math.round(1000 / avg)} 帧 · 最慢 ${Math.round(Math.max(...ts))}ms · ${LENS.size || ((window.__xgC || 0) + (window.__xgB || 0))} 块在折射`; }, 400);
  }
  const panelWanted = () => { try { return localStorage.getItem('huan.glasspanel') === '1'; } catch (e) { return false; } };
  window.liquidPanelToggle = on => { try { localStorage.setItem('huan.glasspanel', on ? '1' : '0'); } catch (e) {} const hp = document.getElementById('liqpanel'); hp && hp.remove(); xgPanel(on); };
  const killHers = () => { const hp = document.getElementById('liqpanel'); hp && hp.remove(); };
  killHers(); setTimeout(killHers, 1500); if (panelWanted()) setTimeout(() => xgPanel(true), 600);
  /* (1129 傍晚) 黑白跟外观走以后，她原来那层一看到 data-glasstone 变了就会把自己的盘（#liqpanel，挂在 body 上）重新搭起来，
     浏览器里就同时摆着两块调节盘。它什么时候冒出来，就什么时候收掉（只在新家画玻璃时，这一段才跑） */
  new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(n => n.id === 'liqpanel'))) killHers(); }).observe(document.body, { childList: true });
})();
