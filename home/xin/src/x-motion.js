/* ================= 进出二级页、左缘侧滑退、水滴选中 =================
   原来：.sub 加/去 .on，靠 CSS 从右边滑进滑出（.3s / .22s）。
   现在：点的那个东西先浮一下，新页从它那块「长」出来；退的时候缩回它；找不到原处就横着滑。
   底下那页跟着往后退一点再回来。左边缘往右拖能跟手退（走的还是原来的 data-close，后端逻辑不变）。 */
const APP = document.getElementById('app');
const EASE = { page: 'cubic-bezier(.3,.8,.2,1)', out: 'cubic-bezier(.16,1,.3,1)', in: 'cubic-bezier(.5,0,.75,0)', pop: 'cubic-bezier(.3,1.35,.5,1)' };
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const haptic = k => { try { if (window.huanTick) return window.huanTick(k || 'light'); } catch (e) {} U.haptic(k); };
function relRect(el) { const a = APP.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, W: a.width, H: a.height }; }
function visibleIn(el) { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(), a = APP.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > a.top + 40 && r.top < a.bottom - 40 && getComputedStyle(el).visibility !== 'hidden'; }

let lastTap = null;
document.addEventListener('pointerdown', e => {
  const t = e.target.closest && e.target.closest('button, a, [data-sub], [data-open], .tile, .dit, .toy, .setrow, .ditem, .xin-tap, .sf-spine');
  lastTap = t ? { el: t, at: performance.now() } : null;
}, true);

const SUB = new WeakMap();
function underOf(el) { const subs = [...APP.querySelectorAll('.sub.on')].filter(s => s !== el); return subs.length ? subs[subs.length - 1] : document.getElementById('body'); }
function dimFor(el) { let d = el.previousElementSibling; if (!d || !d.classList.contains('xin-dim')) { d = document.createElement('div'); d.className = 'xin-dim'; el.before(d); } return d; }

function subEnter(el, st) {
  if (RM() || !XON('page')) return;
  el.getAnimations().forEach(a => a.cancel());
  const o = lastTap && performance.now() - lastTap.at < 900 && lastTap.el.isConnected && !el.contains(lastTap.el) && visibleIn(lastTap.el) ? lastTap.el : null;
  st.origin = o; st.under = underOf(el);
  const kids = [...el.children], dim = dimFor(el);
  dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, fill: 'forwards' });
  if (o) {
    const r = relRect(o), cx = r.x + r.w / 2 - r.W / 2, cy = r.y + r.h / 2 - r.H / 2;
    o.animate([{ transform: 'none' }, { transform: 'translateY(-2px) scale(1.04)' }, { transform: 'none' }], { duration: 620, easing: EASE.out });
    el.animate([{ clipPath: `inset(${r.y}px ${r.W - r.x - r.w}px ${r.H - r.y - r.h}px ${r.x}px round 18px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 540, delay: 40, easing: EASE.page, fill: 'backwards' });
    kids.forEach(k => k.animate([{ transform: `translate(${cx * .45}px,${cy * .45}px) scale(.92)`, opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 540, delay: 40, easing: EASE.page, fill: 'backwards' }));
  } else {
    el.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 480, easing: EASE.page });
  }
  if (st.under) { st.underT = o ? 'scale(.955)' : 'translateX(-22%)'; st.underAnim = st.under.animate([{ transform: 'none' }, { transform: st.underT }], { duration: 600, easing: EASE.page, fill: 'forwards' }); }
}
function subLeave(el, st) {
  const dim = el.previousElementSibling && el.previousElementSibling.classList.contains('xin-dim') ? el.previousElementSibling : null;
  if (RM() || !XON('page')) { dim && dim.getAnimations().forEach(a => a.cancel()); return; }
  el.classList.add('xin-out');
  const o = !st.swiped && visibleIn(st.origin) ? st.origin : null;
  const kids = [...el.children]; let a;
  if (o) {
    const r = relRect(o), cx = r.x + r.w / 2 - r.W / 2, cy = r.y + r.h / 2 - r.H / 2;
    a = el.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: `inset(${r.y}px ${r.W - r.x - r.w}px ${r.H - r.y - r.h}px ${r.x}px round 18px)` }], { duration: 420, easing: EASE.page });
    kids.forEach(k => k.animate([{ transform: 'none', opacity: 1 }, { opacity: 0, offset: .7 }, { transform: `translate(${cx * .45}px,${cy * .45}px) scale(.92)`, opacity: 0 }], { duration: 420, easing: EASE.page }));
    setTimeout(() => o.animate([{ transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 420, easing: EASE.pop }), 330);
  } else {
    const from = st.swiped || 0;
    a = el.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(100%)' }], { duration: from ? 260 : 340, easing: from ? EASE.out : 'cubic-bezier(.4,0,.6,1)' });
  }
  st.swiped = 0; el.style.transform = '';
  /* (1129 晚) 玻璃皮下关页：她原来那层给正在关的页挂 data-liqout，玻璃多撑 0.32 秒（够她原来 0.22 秒的滑出）；
     新家这段缩回去 / 滑走要 0.34–0.42 秒，最后一截玻璃先撤、露出纸色（她：「过程会变成纸色，而不是玻璃」）。动画没走完就一直续上，走完再摘 */
  if (a && document.documentElement.getAttribute('data-skin') === 'liquid') {
    const keep = () => { if (!el.hasAttribute('data-liqout')) el.setAttribute('data-liqout', ''); };
    keep(); const iv = setInterval(keep, 50);
    a.finished.catch(() => {}).then(() => { clearInterval(iv); if (!el.classList.contains('on')) el.removeAttribute('data-liqout'); });
  }
  const u = st.under || underOf(el);
  if (st.underAnim) { st.underAnim.cancel(); st.underAnim = null; }
  if (u && u !== el) { const from = u.style.transform || st.underT || 'scale(.955)'; u.style.transform = ''; u.animate([{ transform: from }, { transform: 'none' }], { duration: o ? 460 : 380, easing: EASE.page }); }
  if (dim) { dim.getAnimations().forEach(x => x.cancel()); dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380 }); }
  a.finished.catch(() => {}).then(() => { if (!el.classList.contains('on')) el.classList.remove('xin-out'); });
}

/* 左缘侧滑退 */
if (XON('page')) (function edgeSwipe() {
  let g = null;
  APP.addEventListener('pointerdown', e => {
    const subs = [...APP.querySelectorAll('.sub.on')]; if (!subs.length) return;
    const r = relRect(APP); const x = e.clientX - APP.getBoundingClientRect().left; if (x > 22) return;
    const el = subs[subs.length - 1]; const st = SUB.get(el) || {};
    g = { el, st, x0: e.clientX, dx: 0, v: 0, lx: e.clientX, lt: performance.now(), under: st.under || underOf(el), W: r.W, started: false };
  }, true);
  window.addEventListener('pointermove', e => {
    if (!g) return; const now = performance.now();
    g.dx = Math.max(0, e.clientX - g.x0); g.v = (e.clientX - g.lx) / Math.max(1, now - g.lt) * 1000; g.lx = e.clientX; g.lt = now;
    if (g.dx < 4) return;
    if (!g.started) { g.started = true; if (g.st.underAnim) { g.st.underAnim.cancel(); g.st.underAnim = null; } }
    const p = g.dx / g.W;
    g.el.style.transform = `translateX(${g.dx}px)`; g.el.style.boxShadow = '-18px 0 40px rgba(0,0,0,.12)';
    if (g.under) g.under.style.transform = (g.st.underT || '').startsWith('scale') ? `scale(${.955 + .045 * p})` : `translateX(${-22 * (1 - p)}%)`;
  }, { passive: true });
  const end = () => {
    if (!g) return; const G = g; g = null; G.el.style.boxShadow = '';
    if (G.dx < 4 || !G.started) { G.el.style.transform = ''; return; }
    if (G.dx > G.W * .32 || G.v > 520) {
      G.st.swiped = G.dx; haptic('light');
      /* (1129 晚) 她：「设置、美化、名字/头像，我返回应该是美化，但是会直接回到设置页。边缘从左往右滑」。
         app 壳自己接了左边缘（拉过 60pt 松手就 history.back()），iOS 的 Safari / PWA 也有系统的左边缘后退——
         加上这里再点一次返回，一划退两层。松手先不关，盯 0.7 秒：这期间系统 / 壳的后退到了（popstate）就不再关；没来（电脑上鼠标拖、轻甩没到壳的 60pt）才自己关 */
      const el = G.el; let popped = false;
      const onPop = () => { popped = true; };   // 系统 / 壳那一下后退到了：她的返回桥会关掉最上面这一层，这里就不再关
      addEventListener('popstate', onPop, true);
      setTimeout(() => {
        removeEventListener('popstate', onPop, true);
        if (popped || !el.classList.contains('on')) return;
        window.__edgeClosedAt = Date.now();   // 返回桥认得：之后再来的那一下后退是同一划带来的（index.html edgeback-1129）
        const c = el.querySelector(`[data-close="${el.id}"]`) || el.querySelector('[data-close]');
        if (c) c.click(); else el.classList.remove('on');
      }, 700);
    } else {
      G.el.animate([{ transform: `translateX(${G.dx}px)` }, { transform: 'none' }], { duration: 340, easing: EASE.out }); G.el.style.transform = '';
      if (G.under) { const f = G.under.style.transform; G.under.style.transform = ''; G.st.underAnim = G.under.animate([{ transform: f || 'none' }, { transform: G.st.underT || 'none' }], { duration: 340, easing: EASE.out, fill: 'forwards' }); }
    }
  };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
})();

/* 水滴：分段选择（.floatpick）和筛选（.chips）里选中那格底下一颗水滴，换的时候带着弹簧滑过去、拉长一点 */
const DROP = new WeakMap();
function dropSync(box, instant) {
  if (!XON('drop') && !box.closest('.xv-p')) return;
  const on = box.querySelector(':scope > .on, :scope > button.on');
  let D = DROP.get(box);
  if (!D) { D = { X: new U.Spring(0, 300, .72), Wd: new U.Spring(0, 300, .8), run: false, ready: false }; DROP.set(box, D); box.classList.add('xin-drop'); }
  if (!on || !on.offsetWidth || getComputedStyle(on).display === 'none') { box.style.setProperty('--dw', '0px'); box.removeAttribute('data-xd');
    // 量不到（页还没铺开、字体还没到）：盯着那颗按钮，有宽度了再补画
    if (on && !D.watch) { D.watch = on; dropRO.observe(on); } return; }
  box.setAttribute('data-xd', '1');
  D.X.t = on.offsetLeft; D.Wd.t = on.offsetWidth;
  if (instant || !D.ready) { D.X.snap(D.X.t); D.Wd.snap(D.Wd.t); D.ready = true; }
  D.on = on;   // 跑着的那一圈动画每帧都读最新的这颗（按钮被整排重画过的话，旧的那颗已经脱离页面，量出来全是 0）
  if (!D.paint) D.paint = () => { const o = D.on; if (!o || !o.isConnected) return; const st = Math.min(18, Math.abs(D.X.v) * .03); box.style.setProperty('--dx', (D.X.x - st / 2) + 'px'); box.style.setProperty('--dw', (D.Wd.x + st) + 'px'); box.style.setProperty('--dy', (1 - st / 60)); box.style.setProperty('--dt', o.offsetTop + 'px'); box.style.setProperty('--dh', o.offsetHeight + 'px'); };
  D.paint();
  if (D.run) return; D.run = true;
  U.loop(dt => { D.X.step(dt); D.Wd.step(dt); D.paint(); if (D.X.done() && D.Wd.done()) { D.run = false; return false; } });
}
const DROPSEL = '.floatpick, .chips';
const dropRO = new ResizeObserver(es => es.forEach(e => { const b = e.target.matches(DROPSEL) ? e.target : e.target.parentElement; if (b && b.matches && b.matches(DROPSEL)) dropSync(b, true); }));
function dropScan(root) { (root.matches && root.matches(DROPSEL) ? [root] : []).concat([...(root.querySelectorAll ? root.querySelectorAll(DROPSEL) : [])]).forEach(b => { if (!DROP.has(b)) { dropRO.observe(b); } dropSync(b, true); }); }

/* 一个观察者管两件事：二级页开关、水滴跟着 .on 走 */
const MO = new MutationObserver(recs => {
  const touched = new Set();
  for (const r of recs) {
    const t = r.target;
    if (r.type === 'attributes') {
      if (t.classList && t.classList.contains('sub')) {
        const on = t.classList.contains('on'), st = SUB.get(t) || { on: false };
        if (on !== st.on) { st.on = on; SUB.set(t, st); on ? subEnter(t, st) : subLeave(t, st); if (on) { requestAnimationFrame(() => dropScan(t)); setTimeout(() => dropScan(t), 400); } }
      }
      const p = t.parentElement; if (p && p.matches && p.matches(DROPSEL)) touched.add(p);
    } else if (r.type === 'childList') {
      if (t.matches && t.matches(DROPSEL)) touched.add(t);
      r.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.matches(DROPSEL) || n.querySelector(DROPSEL))) dropScan(n); });
    }
  }
  touched.forEach(b => dropSync(b));
});
APP.querySelectorAll('.sub.on').forEach(s => SUB.set(s, { on: true }));
MO.observe(APP, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
dropScan(APP);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => dropScan(APP));

/* 滑杆走过的那段染色 */
function rangeP(r) { const mn = +r.min || 0, mx = +r.max || 100; r.style.setProperty('--p', ((r.value - mn) / (mx - mn) * 100) + '%'); }
document.addEventListener('input', e => { if (e.target.type === 'range') rangeP(e.target); }, true);
document.querySelectorAll('input[type=range]').forEach(rangeP);
/* (1129 小枫) 后来才长进页面的滑杆（通知与频率那页是数据回来后整页拼的）没走过上面两行，--p 停在默认 50%，走过的那段跟拇指对不上
   （她 11-29 截图：我自己读书 2、想念骰子 0.06）。页面里一长出滑杆、二级页一打开，就把滑杆重算一遍；数据晚到、直接写 .value 的再补一遍。 */
let rgT = 0;
const rangeAll = () => document.querySelectorAll('input[type=range]').forEach(rangeP);
const rangeSoon = () => { if (rgT) return; rgT = setTimeout(() => { rgT = 0; rangeAll(); setTimeout(rangeAll, 1200); }, 150); };
new MutationObserver(ms => { for (const m of ms) {
  if (m.type === 'attributes' ? (m.target.classList && m.target.classList.contains('sub') && m.target.classList.contains('on'))
    : [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('input[type=range]') || n.querySelector('input[type=range]')))) { rangeSoon(); return; } } })
  .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
document.addEventListener('change', e => { if (e.target.type === 'range') rangeP(e.target); }, true);
/* 拇指那片叶：家里那片 acer5（和三杠、底子用的同一片），颜色跟重点色；山 · 玻璃下跟字色（--xin-leaf）。
   重点色、皮肤、深浅一变就重画一张，塞进 --xin-thumb */
(function () {
  const R = document.documentElement; let last = '';
  const probe = document.createElement('i'); probe.style.display = 'none';
  const rgb = c => { probe.style.color = ''; probe.style.color = c; (document.body || R).appendChild(probe); const v = getComputedStyle(probe).color; probe.remove(); return v; };
  const lum = c => { const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255; };
  function paint() {
    const cs = getComputedStyle(R), raw = cs.getPropertyValue('--xin-leaf').trim() || cs.getPropertyValue('--xa').trim() || '#b4452c';
    if (raw === last) return; last = raw;
    const c = rgb(raw), light = lum(c) > .62;
    const s = LEAF.svg('acer5', { size: 24, fill: c, vein: light ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.75)', vo: 1, vw: .75, sw: 1.4 })
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, c);
    R.style.setProperty('--xin-thumb', `url("data:image/svg+xml,${encodeURIComponent(s)}")`);
  }
  let q = 0; const soon = () => { if (!q) q = requestAnimationFrame(() => { q = 0; paint(); }); };
  paint(); new MutationObserver(soon).observe(R, { attributes: true }); window.addEventListener('xg-wall', soon);
})();

/* ---------- 底下弹出来的单子（换个脑子、表情这些）：她原来只有思考那张能拉，其余的把手是摆设——现在都能往下拉，拉过三成或甩一下就收，不够就弹回去 ---------- */
(() => {
  /* (1129 小枫) pullsheet 是线上 11-26 加的「翻一翻」先挑那张，新家做的时候还没有它；补进来，往下拉也能关 */
  const scrimOf = { mdsheet: 'mdscrim', plussheet: 'plusscrim', stksheet: 'stkscrim', pullsheet: 'pullscrim' };
  let d = null;
  APP.addEventListener('pointerdown', e => {
    const h = e.target.closest && e.target.closest('.sheet .sheethead, .sheet .grabber'); if (!h || e.button > 0) return;
    const sh = h.closest('.sheet'); if (!sh || !scrimOf[sh.id] || e.target.closest('button')) return;
    d = { sh, y0: e.clientY, ly: e.clientY, lt: performance.now(), v: 0, h: sh.offsetHeight, moved: false, id: e.pointerId };
  }, true);
  addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(dy) > 5) { d.moved = true; d.sh.classList.add('dragging'); try { d.sh.setPointerCapture(d.id); } catch (er) {} }
    if (!d.moved) return; const now = performance.now(); d.v = (e.clientY - d.ly) / Math.max(1, now - d.lt); d.ly = e.clientY; d.lt = now;
    d.sh.style.transform = `translateY(${Math.max(0, dy < 0 ? dy / 3 : dy)}px)`; e.preventDefault(); }, { passive: false });
  const end = () => { if (!d) return; const D = d; d = null; if (!D.moved) return; D.sh.classList.remove('dragging');
    const dy = D.ly - D.y0;
    if (dy > D.h * .3 || D.v > .6) { const sc = document.getElementById(scrimOf[D.sh.id]); haptic('light'); if (sc) sc.click(); else D.sh.style.transform = ''; }
    else { D.sh.style.transform = 'translateY(0)'; } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
})();
