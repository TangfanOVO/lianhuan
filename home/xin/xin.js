/* 连环 · 新家 —— 挂在原来的家后面的一层。拿掉 index.html 末尾三行就回到原样。源码分块在 xin/src/ 里。 */
(function () {
'use strict';
if (window.__XIN) return; window.__XIN = 1;
document.documentElement.classList.add('xin');
/* 合成事件没有真指针时 setPointerCapture 会抛错，包一层 */
(function () { const f = Element.prototype.setPointerCapture; if (f) Element.prototype.setPointerCapture = function (id) { try { return f.call(this, id); } catch (e) {} }; })();
/* ================= 小工具：DOM、弹簧、动画循环、打乱字、触感 ================= */

const U = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RM = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function frag(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 一个全局 rAF：谁要动谁挂上来，回 false 就摘掉。页面不可见时整体停。 */
  const subs = new Set(); let raf = 0, last = 0;
  function tick(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    subs.forEach(f => { if (f(dt, now) === false) subs.delete(f); });
    raf = subs.size ? requestAnimationFrame(tick) : 0; if (!raf) last = 0;
  }
  function loop(f) { subs.add(f); if (!raf) raf = requestAnimationFrame(tick); return () => subs.delete(f); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } else if (!document.hidden && subs.size && !raf) raf = requestAnimationFrame(tick); });

  /* 临界阻尼附近的弹簧：k 硬度，z 阻尼比（<1 会过冲一点点） */
  class Spring {
    constructor(x = 0, k = 170, z = .78) { this.x = x; this.v = 0; this.t = x; this.k = k; this.z = z; }
    step(dt) { const c = 2 * Math.sqrt(this.k) * this.z; const a = -this.k * (this.x - this.t) - c * this.v; this.v += a * dt; this.x += this.v * dt; return this.done(); }
    done() { return Math.abs(this.x - this.t) < .002 && Math.abs(this.v) < .002; }
    snap(x) { this.x = this.t = x; this.v = 0; }
  }

  /* 打乱字：先乱码，从左往右一个个落定。中文落定前用等宽的符号占位 */
  const GLYPH = '01·∙:;+×/\\<>[]{}=_-~^°%#*';
  function scramble(el, text, opt = {}) {
    if (!el) return;
    if (el._scr) el._scr();
    const dur = opt.dur || 520, t0 = performance.now(), target = String(text);
    if (RM()) { el.textContent = target; return; }
    el.classList.add('scr');
    const stop = loop((dt, now) => {
      const p = U.clamp((now - t0) / dur, 0, 1); let s = '';
      for (let i = 0; i < target.length; i++) {
        const lock = (i + 1) / target.length <= p * 1.15;
        s += lock || target[i] === ' ' ? target[i] : GLYPH[(Math.random() * GLYPH.length) | 0];
      }
      el.textContent = s;
      if (p >= 1) { el.textContent = target; el.classList.remove('scr'); el._scr = null; return false; }
    });
    el._scr = () => { stop(); el.textContent = target; el.classList.remove('scr'); };
  }

  /* 触感：原生壳有 huanhaptic 就走它；网页里退到 vibrate */
  function haptic(kind = 'light') {
    try { const H = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.huanhaptic; if (H) { H.postMessage(kind); return; } } catch (e) {}
    try { navigator.vibrate && navigator.vibrate(kind === 'heavy' ? 14 : 7); } catch (e) {}
  }

  /* 按压：按下去轻轻陷，松手弹回（子元素动，热区不动 —— 不会从手指底下滑走） */
  function press(root, sel) {
    root.addEventListener('pointerdown', e => {
      const el = e.target.closest(sel); if (!el || !root.contains(el)) return;
      el.classList.add('is-press');
      const up = () => { el.classList.remove('is-press'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  }

  /* 长按：按住时有进度（--hold 0→1），到点回调；手一动就算了 */
  function longpress(el, ms, cb, onProgress) {
    let tm = 0, x0 = 0, y0 = 0, t0 = 0, stop = null;
    el.addEventListener('pointerdown', e => {
      x0 = e.clientX; y0 = e.clientY; t0 = performance.now();
      stop = loop((dt, now) => { const p = Math.min(1, (now - t0) / ms); onProgress && onProgress(p, e); if (p >= 1) { cancel(); cb(e); haptic('medium'); return false; } });
    });
    const cancel = () => { if (stop) { stop(); stop = null; onProgress && onProgress(0); } };
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8) cancel(); });
    el.addEventListener('pointerup', cancel); el.addEventListener('pointercancel', cancel); el.addEventListener('pointerleave', cancel);
  }

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
  function anim(el, kf, opt) { if (!el) return Promise.resolve(); const a = el.animate(kf, Object.assign({ fill: 'both' }, opt, RM() ? { duration: Math.min(opt.duration || 200, 160) } : {})); return a.finished.catch(() => {}).then(() => a); }
  const EASE = { out: 'cubic-bezier(.16,1,.3,1)', inout: 'cubic-bezier(.65,0,.35,1)', in: 'cubic-bezier(.5,0,.75,0)', pop: 'cubic-bezier(.3,1.35,.5,1)', page: 'cubic-bezier(.22,.9,.12,1)' };

  /* 进场：[data-in] 的元素依次浮上来，[data-draw] 的线从左往右画出来。总延迟封顶 */
  function stagger(root, opt = {}) {
    const els = [...root.querySelectorAll('[data-in],[data-draw]')].filter(e => !e.closest('[hidden]'));
    const gap = opt.gap || 26, cap = opt.cap || 320, base = opt.delay || 0;
    els.forEach((el, i) => {
      const d = base + Math.min(cap, i * gap);
      if (el.hasAttribute('data-draw')) anim(el, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 620, delay: d, easing: EASE.out });
      else anim(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: d, easing: EASE.out });
    });
  }

  return { clamp, lerp, RM, h, frag, esc, loop, Spring, scramble, haptic, press, longpress, wait, anim, EASE, stagger };
})();


/* ---------- 枫叶生成：一个函数画所有的叶子 ----------
   原点 = 叶柄连叶片那一点，叶尖朝上(-y)。单位 1 ≈ 中裂长度。 */
const LEAF = (() => {
  const PRESET = {
    palm7: { lobes: 7, spread: 256, len: [.50, .80, .95, 1, .95, .80, .50], w: .2, bx: .5, palm: .12, teeth: .07, tn: 7 },
    acer5: { lobes: 5, spread: 212, len: [.62, .90, 1, .90, .62], w: .27, bx: .66, palm: .22, teeth: .07, tn: 6 },
    soft5: { lobes: 5, spread: 205, len: [.66, .92, 1, .92, .66], w: .31, bx: .7, wp: .8, palm: .26, teeth: 0, tn: 0 },
  };
  function tips(o) {
    const n = o.lobes, s = o.spread * Math.PI / 180;
    return o.len.map((l, k) => ({ a: -s / 2 + k * s / (n - 1), l }));
  }
  function lobeW(o, x) {          // 裂片半宽：x=沿裂片轴的比例 0..1，尖端收成尖
    const w = o.w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, x), o.bx || .72)), o.wp || 1);
    return w;
  }
  function radius(o, T, th) {
    // 掌心：以 (0,-c) 为心的小圆，决定裂口有多深
    const c = o.palm * .55, pr = o.palm;
    const sx = Math.sin(th), cy = -Math.cos(th);
    // 射线与掌心圆求交 (原点在圆内)
    const b = cy * (-c) * -1, dd = c * c - pr * pr;  // |t*u - (0,-c)|^2 = pr^2
    const B = -2 * (cy * -c) , C = c * c - pr * pr;
    let r = (-B + Math.sqrt(Math.max(0, B * B - 4 * C))) / 2;
    for (const t of T) {
      const da = th - t.a, ca = Math.cos(da), sa = Math.abs(Math.sin(da));
      if (ca <= 0) continue;
      const L = t.l, st = L / 90;
      let last = 0;
      for (let d = st; d <= L * 1.02; d += st) {
        const x = d * ca / L, half = lobeW(o, x) * L * (1 + (o.teeth ? o.teeth * (Math.abs(((x * o.tn) % 1) - .5) * 2 - .5) * Math.min(1, x * 3) : 0));
        if (d * sa <= half && x <= 1) last = d;
      }
      if (last > r) r = last;
    }
    return r;
  }
  function outline(name, N = 260) {
    const o = typeof name === 'string' ? PRESET[name] : name, T = tips(o), pts = [];
    for (let i = 0; i <= N; i++) { const th = -Math.PI + 2 * Math.PI * i / N; const r = radius(o, T, th); pts.push([r * Math.sin(th), -r * Math.cos(th)]); }
    return pts;
  }
  function toPath(pts, sx = 1, sy = sx, ox = 0, oy = 0) {
    let d = ''; for (let i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + (ox + pts[i][0] * sx).toFixed(2) + ' ' + (oy + pts[i][1] * sy).toFixed(2);
    return d + 'Z';
  }
  function veins(name) {          // 主脉：叶柄 → 每个裂尖；返回 [ [x0,y0,cx,cy,x1,y1], ... ]
    const o = PRESET[name] || name, T = tips(o);
    return T.map(t => { const x = Math.sin(t.a) * t.l * .94, y = -Math.cos(t.a) * t.l * .94; const cx = x * .45 - y * .04, cy = y * .55; return [0, 0, cx, cy, x, y]; });
  }
  function side(name) {           // 侧脉：每根主脉两侧斜出的小脉
    const o = PRESET[name] || name, T = tips(o), out = [];
    T.forEach(t => { for (let j = 1; j <= 3; j++) { const f = .25 + j * .18; const bx = Math.sin(t.a) * t.l * f, by = -Math.cos(t.a) * t.l * f; [-1, 1].forEach(sg => { const a = t.a + sg * .55; const L = t.l * .16 * (1 - j * .18); out.push([bx, by, bx + Math.sin(a) * L, by - Math.cos(a) * L]); }); } });
    return out;
  }
  function svg(name, opt = {}) {  // 小图标
    const s = opt.size || 24, k = s * .5, pts = outline(name, 160);
    const d = toPath(pts, k, k, s / 2, s * .78);
    const vv = opt.veins === false ? '' : veins(name).map(v => `<path d="M${s/2} ${s*.78}Q${(s/2+v[2]*k).toFixed(1)} ${(s*.78+v[3]*k).toFixed(1)} ${(s/2+v[4]*k).toFixed(1)} ${(s*.78+v[5]*k).toFixed(1)}" fill="none" stroke="${opt.vein||'currentColor'}" stroke-width="${opt.vw||.6}" opacity="${opt.vo||.55}"/>`).join('');
    const stem = `<path d="M${s/2} ${s*.78}L${s/2} ${s*.98}" stroke="currentColor" stroke-width="${opt.sw||1}" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 ${s} ${s}" width="${opt.w||s}" height="${opt.w||s}" class="${opt.cls||'lf'}" aria-hidden="true"><path d="${d}" fill="${opt.fill||'currentColor'}" stroke="${opt.stroke||'none'}" stroke-width="${opt.strokeW||1}" stroke-linejoin="round"/>${vv}${stem}</svg>`;
  }
  const cache = {};
  function path2d(name) { if (!cache[name]) cache[name] = new Path2D(toPath(outline(name, 200))); return cache[name]; }
  return { PRESET, outline, toPath, veins, side, svg, path2d, tips };
})();

/* ---- 玻璃背景图「枫」：现画一张（线描大叶 + 几片小叶） ---- */
function xinMapleWall(night) {
  const W = 760, H = 1640, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, W * .3, H); if (night) { gr.addColorStop(0, '#141a21'); gr.addColorStop(1, '#0d1116'); } else { gr.addColorStop(0, '#f6f1e9'); gr.addColorStop(1, '#ebe1d2'); }
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const big = (cx, cy, S, rot, alpha) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.strokeStyle = night ? `rgba(236,230,220,${alpha})` : `rgba(130,60,30,${alpha})`; x.lineWidth = 2.2;
    x.beginPath(); LEAF.outline('palm7', 240).forEach((q, i) => i ? x.lineTo(q[0] * S, q[1] * S) : x.moveTo(q[0] * S, q[1] * S)); x.closePath(); x.stroke();
    x.lineWidth = 1.6; x.beginPath(); LEAF.veins('palm7').forEach(v => { x.moveTo(0, 0); x.quadraticCurveTo(v[2] * S, v[3] * S, v[4] * S, v[5] * S); }); LEAF.side('palm7').forEach(v => { x.moveTo(v[0] * S, v[1] * S); x.lineTo(v[2] * S, v[3] * S); }); x.moveTo(0, 0); x.lineTo(0, S * .5); x.stroke(); x.restore(); };
  big(W * .78, H * .30, 620, -.5, .16); big(W * .05, H * .86, 520, .55, .11);
  const cols = night ? ['#b24a30', '#c9783e', '#8c3a26'] : ['#c4502f', '#d9733f', '#dca04a', '#a8452e'];
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 11; i++) { x.save(); x.translate(R() * W, R() * H); x.rotate(R() * 6.28); const k = 14 + R() * 22; x.scale(k * (.4 + R() * .6), k); x.globalAlpha = night ? .5 : .7; x.fillStyle = cols[i % cols.length]; x.fill(new Path2D(LEAF.toPath(LEAF.outline(R() < .6 ? 'palm7' : 'acer5', 160)))); x.restore(); }
  return c.toDataURL('image/jpeg', .86);
}
/* 玻璃背景图：山（默认，xin/glass-wall.jpg）/ 枫（现画）/ 原来（她那两张）/ 自己的（美化里传的那张）。返回 {light, dark}，null = 她的默认 */
const XWALL = { mtn: '山', maple: '枫', orig: '原来', her: '自己的' };
function xinWall() {   // (1129 小枫 · 下午) 她：「什么山枫乱七八糟的，不都是同一个东西吗」——不再挑：她传过玻璃背景图就用她的，没传过（仓库那份）才用山
  try { return (typeof PREF !== 'undefined' && (PREF.get('liquid.bg.light', null) || PREF.get('liquid.bg.dark', null))) ? 'her' : 'mtn'; } catch (e) { return 'mtn'; } }
let __xinMaple = null;
function xinWallURLs(w = xinWall()) {
  if (w === 'maple') return (__xinMaple = __xinMaple || { light: xinMapleWall(false), dark: xinMapleWall(true) });
  if (w === 'her') { let l = null, d = null; try { l = PREF.get('liquid.bg.light', null); d = PREF.get('liquid.bg.dark', null); } catch (e) {} if (l || d) return { light: l || d, dark: d || l }; w = 'mtn'; }
  if (w === 'mtn') return { light: 'xin/glass-wall.jpg', dark: './huan/wall.png' };   // (1129 傍晚) 夜里用暗的那张（仓库那份是暗灰山）
  return { light: null, dark: null };
}

/* ================= 玩具的小像：平涂 + 线，三渲二的感觉 ================= */
const TOYART = {
  crab: c => `<g><ellipse cx="50" cy="58" rx="24" ry="15" fill="${c.a}"/><path d="M30 52q-12-6-14-18q8 2 12 9M70 52q12-6 14-18q-8 2-12 9" fill="none" stroke="${c.a}" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="33" r="6" fill="${c.a}"/><circle cx="84" cy="33" r="6" fill="${c.a}"/><path d="M33 66l-9 10M38 70l-6 12M67 66l9 10M62 70l6 12" stroke="${c.a}" stroke-width="3.5" stroke-linecap="round"/><path d="M43 46v-9M57 46v-9" stroke="${c.ink}" stroke-width="2.5"/><circle cx="43" cy="36" r="3.4" fill="${c.ink}"/><circle cx="57" cy="36" r="3.4" fill="${c.ink}"/><path d="M38 56q12 5 24 0" fill="none" stroke="${c.hi}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>`,
  cloud: c => `<g><path d="M24 64a14 14 0 0 1 4-27a19 19 0 0 1 36-4a15 15 0 0 1 12 31z" fill="${c.b}"/><path d="M28 46q6-10 16-8M60 36q8 2 10 10" fill="none" stroke="${c.hi}" stroke-width="3" stroke-linecap="round"/><path d="M24 64h52" stroke="${c.ink}" stroke-width="2" stroke-linecap="round" opacity=".5"/></g>`,
  shell: c => `<g><path d="M50 24L20 64q30 14 60 0z" fill="${c.c}"/><path d="M50 24L32 66M50 24L44 69M50 24L56 69M50 24L68 66" stroke="${c.ink}" stroke-width="2" opacity=".55"/><path d="M42 72h16l-3 7h-10z" fill="${c.c}"/></g>`,
  guess: c => `<g><circle cx="50" cy="50" r="27" fill="none" stroke="${c.ink}" stroke-width="2.5"/><text x="50" y="61" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="32" font-style="italic" fill="${c.a}">42</text><path d="M50 16v6M50 78v6M16 50h6M78 50h6" stroke="${c.ink}" stroke-width="2.5" stroke-linecap="round"/></g>`,
  dice: c => `<g><path d="M50 18l28 14v32L50 80L22 64V32z" fill="${c.paper}" stroke="${c.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 32l28 14l28-14M50 46v34" fill="none" stroke="${c.ink}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="31" r="3.5" fill="${c.a}"/><circle cx="33" cy="51" r="3" fill="${c.ink}"/><circle cx="40" cy="64" r="3" fill="${c.ink}"/><circle cx="60" cy="51" r="3" fill="${c.ink}"/><circle cx="66" cy="57" r="3" fill="${c.ink}"/><circle cx="60" cy="66" r="3" fill="${c.ink}"/></g>`,
  coin: c => `<g><ellipse cx="50" cy="50" rx="27" ry="27" fill="${c.gold}"/><ellipse cx="50" cy="50" rx="20" ry="20" fill="none" stroke="${c.ink}" stroke-width="2" opacity=".5"/><path d="M50 36l3 7l7 .5l-5.5 4.5l2 7L50 51l-6.5 4l2-7l-5.5-4.5l7-.5z" fill="${c.ink}" opacity=".55"/></g>`,
  bell: c => `<g><path d="M50 16v8" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/><path d="M30 66V48a20 20 0 0 1 40 0v18l6 6H24z" fill="${c.b}"/><path d="M36 44a14 14 0 0 1 10-12" fill="none" stroke="${c.hi}" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="78" r="5" fill="${c.ink}"/></g>`,
  lamp: c => `<g><circle cx="50" cy="44" r="26" fill="${c.gold}" opacity=".22"/><path d="M38 52a14 14 0 1 1 24 0q-4 5-4 11H42q0-6-4-11z" fill="${c.gold}"/><path d="M42 68h16M44 74h12" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/><path d="M46 46q4-6 8 0" fill="none" stroke="${c.hi}" stroke-width="2.5" stroke-linecap="round"/></g>`,
  tide: c => `<g><path d="M14 56q9-10 18 0t18 0t18 0t18 0" fill="none" stroke="${c.b}" stroke-width="4" stroke-linecap="round"/><path d="M14 68q9-10 18 0t18 0t18 0t18 0" fill="none" stroke="${c.b}" stroke-width="4" stroke-linecap="round" opacity=".55"/><circle cx="68" cy="30" r="9" fill="${c.paper}" stroke="${c.ink}" stroke-width="2"/></g>`,
};
function toySVG(id, size = 64, tone = {}) {
  const c = Object.assign({ a: '#c4502f', b: '#5e8f8a', c: '#e3b48f', gold: '#d6a548', ink: '#2a241f', hi: '#ffffff', paper: '#fbf7f0' }, tone);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${(TOYART[id] || TOYART.guess)(c)}</svg>`;
}

/* ================= 版本开关：每一处新设计都能单独切回原来的 =================
   右边那颗小叶子点开就是开关面板。改了马上重开一次（不再放开屏），回到你刚才那个底栏。
   给 cc：上线时把这一块和面板拿掉，留下她选定的那几项即可（XV 里值为新版本的那些）。 */
const XV_DEF = [
  ['base', '皮肤', [['glass', '玻璃'], ['paper', '纸']]],
  ['gl', '玻璃怎么画', [['new', 'glasswork'], ['old', '原来那层']]],
  ['glassk', '玻璃的质感', [['clear', '清透'], ['frost', '磨砂']]],
  ['fps', '显示帧数', [['off', '不显示'], ['on', '显示']]],
  ['page', '进出二级页', [['new', '长出来'], ['old', '原来']]],
  ['drop', '选中 · 滑杆', [['new', '水滴'], ['old', '原来']]],
  ['list', '列表', [['new', '去方块'], ['old', '原来']]],
  ['quiet', '说明小字', [['new', '藏起来'], ['old', '留着']]],
  ['chat', '想了想 · 工具', [['new', '浮卡'], ['old', '原来']]],
  ['plus', '加号', [['list', '列表'], ['grid', '格子'], ['leaf', '叶脉'], ['old', '原来']]],
  ['lift', '长按 · 多选', [['new', '菜单找位置'], ['old', '原来']]],
  ['drawer', '三杠', [['new', '一根枝'], ['fold', '分组折叠'], ['old', '原来']]],
  ['write', '记事', [['new', '叶扇 + 日子'], ['old', '原来']]],
  ['mem', '记忆', [['new', '剖面'], ['old', '原来']]],
  ['layer', '分层', [['new', '能搜能改'], ['old', '原来']]],
  ['wb', '工作本', [['new', '分三类'], ['old', '原来']]],
  ['book', '一起看书', [['new', '书封'], ['old', '原来']]],
  ['toys', '玩具厅', [['new', '水面'], ['old', '原来']]],
  ['set', '设置', [['new', '新'], ['old', '原来']]],
  ['flat', '二级页卡片 · 输入框', [['new', '摊平'], ['old', '原来']]],
];
/* 以前「底子」是 枫 / 壁纸 / 山 · 玻璃 / 纸 四选一；现在皮肤只有纸 / 玻璃，枫、原来的壁纸、山都是玻璃背景图里的一张（xin.wall） */
(() => { try { const v = JSON.parse(localStorage.getItem('xin.v') || '{}') || {}, b = v.base || localStorage.getItem('xin.base');
  if (b === 'maple' || b === 'wall') { if (!localStorage.getItem('xin.wall')) localStorage.setItem('xin.wall', b === 'maple' ? 'maple' : 'orig'); v.base = 'glass'; localStorage.setItem('xin.base', 'glass'); localStorage.setItem('xin.v', JSON.stringify(v)); }
  if (localStorage.getItem('xin.xgwall') === 'her') { localStorage.setItem('xin.wall', 'her'); localStorage.removeItem('xin.xgwall'); } } catch (e) {} })();
/* (1129 小枫) 她 11-29 定了：加号用列表、三杠用分组折叠、玻璃用清透，别的块一律用她修的新版——这些不再能切，版本面板撤了。
   还能切的只剩两样：皮肤（美化里那行，跟 huan.prefs 走）、玻璃怎么画（美化 › 玻璃那组；glasswork 还没在她手机上跑过，两种先都留着）。
   帧数只在 localStorage['xin.fps']='1' 时显示，查卡顿用。 */
const XV_PIN = { plus: 'list', drawer: 'fold', glassk: 'clear' };
/* (1129 小枫 · 下午) 她：「玻璃部分 app 全部用原生，pwa 才是算法画的」「分成三种：玻璃全原生，pwa 画玻璃，pwa 和原生都非玻璃的普通版，都在最上面切换的时候决定」。
   所以「玻璃怎么画」不再给她挑：有壳的桥（huantab）＝在 app 里 → 原生，新家画的玻璃歇着（XV.gl='old'，她原来那层的设置照 xin.gm0 还回去）；
   没有桥（浏览器、装到主屏的 PWA、仓库那份）→ glasswork。纸＝普通版，两边一样。 */
const IN_APP = (() => { try { const w = window.webkit && window.webkit.messageHandlers; return !!(w && w.huantab); } catch (e) { return false; } })();
const NATIVE_KEYS = ['huan.nativebar', 'huan.nativetop', 'huan.nativesubtop', 'huan.nativedrawer', 'huan.nativesheet', 'huan.nativemenu', 'huan.nativelift', 'huan.nativecomposer', 'huan.nativebed', 'huan.nativetoast', 'huan.nativedemo'];
/* app 里选了玻璃：那 11 样原生玻璃一律开（各自的记号写 '0' 才是网页的，这里把 '0' 清掉）。清了东西返回 true，要重开一次家各段才认 */
/* (1129 小枫 · 傍晚) 玻璃皮的黑白跟「外观」那行走：日＝白、夜＝黑、跟随系统＝跟手机深浅。
   她：「黑白玻璃必须要开调节盘吗，调节盘不是给 pwa 用的给画布画玻璃用的吗」——原来黑白只在调节盘那颗按钮上、存在本机 huan.liquid.tone
   （11-29 10:50 她手机换了一份本机存储就丢了）；外观存在账号里（PREF theme），换设备、换存储都在。 */
const XMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function xinTone() { const th = document.documentElement.getAttribute('data-theme'); return th === 'dark' ? 'dark' : th === 'light' ? 'light' : (XMQ && XMQ.matches ? 'dark' : 'light'); }
if (IN_APP) document.documentElement.classList.add('xin-app');
function nativeAllOn() { let n = 0; try { NATIVE_KEYS.forEach(k => { if (localStorage.getItem(k) === '0') { localStorage.removeItem(k); n++; } }); } catch (e) {} return n > 0; }
const XV = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem('xin.v') || '{}') || {}; } catch (e) {}
  XV_DEF.forEach(([k, , o]) => { if (k === 'base') { if (!o.some(x => x[0] === v[k])) v[k] = o[0][0]; } else v[k] = XV_PIN[k] || o[0][0]; });
  v.gl = IN_APP ? 'old' : 'new';
  try { v.fps = localStorage.getItem('xin.fps') === '1' ? 'on' : 'off'; } catch (e) { v.fps = 'off'; }
  return v; })();
const XON = k => XV[k] !== 'old';
XV_DEF.forEach(([k]) => { if (k !== 'base' && XON(k)) document.documentElement.classList.add('x-' + k); });
try { const t = sessionStorage.getItem('xin.back'); if (t) { sessionStorage.removeItem('xin.back'); const s = document.getElementById('splash'); if (s) s.remove(); const v = document.createElement('div'); v.className = 'xv-veil'; document.documentElement.appendChild(v); setTimeout(() => v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }).finished.then(() => v.remove()), 380); setTimeout(() => { const b = document.querySelector(`.tabbar [data-go="${t}"]`); b && b.click(); }, 300); } } catch (e) {}

// 玻璃：她那层 WebGL 玻璃先歇着（只留标记），换 glasswork 那一套；换回纸、或版本里「玻璃怎么画」选原来那层时还原
function xgMode(b) {
  try {
    if (b === 'glass' && XV.gl !== 'old') { if (localStorage.getItem('xin.gm0') === null) localStorage.setItem('xin.gm0', localStorage.getItem('huan.glassmode') || ''); localStorage.setItem('huan.glassmode', 'marks'); }
    else if (localStorage.getItem('xin.gm0') !== null) { const g = localStorage.getItem('xin.gm0'); g ? localStorage.setItem('huan.glassmode', g) : localStorage.removeItem('huan.glassmode'); localStorage.removeItem('xin.gm0'); }
  } catch (e) {}
}
// 帧数：最近 1 秒多少帧、最近 2 秒最慢的一帧多少毫秒、现在有几块在折射
function fpsMeter() {
  const el = document.createElement('div'); el.className = 'xin-fps'; document.body.appendChild(el);
  const ts = []; let last = performance.now(), shown = 0;
  const tick = now => { const dt = now - last; last = now; ts.push([now, dt]); while (ts.length && now - ts[0][0] > 2000) ts.shift();
    if (now - shown > 250) { shown = now; const n = ts.filter(t => now - t[0] <= 1000).length, worst = Math.max(...ts.map(t => t[1]));
      const lz = typeof window.__xgLens === 'function' ? window.__xgLens() : 0, rf = (window.__xgC || 0) + (window.__xgB || 0);
      el.textContent = `${n} fps  最慢 ${Math.round(worst)}ms` + (lz || rf ? `  折射 ${lz || rf}` : ''); el.classList.toggle('bad', n < 50 || worst > 34); }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
/* (1129 小枫) 版本面板和右边缘那片小叶子撤了（原样在 x-ver.js.bak-before-pin-1129）。verPanel 还在被 build.py 末尾调用，留个壳只管帧数。 */
function verPanel() {
  if (XV.fps === 'on') fpsMeter();
}

/* 重点色：她在美化里挑的颜色写在 <html style="--maple:…">；玻璃皮肤下 --maple 是玻璃色，所以单独抄一份给这一层 */
(function syncAccent() {
  const R = document.documentElement;
  const sync = () => { const v = R.style.getPropertyValue('--maple').trim(), cur = R.style.getPropertyValue('--xin-acc').trim(), on = R.style.getPropertyValue('--on-maple').trim();
    if (v && v !== cur) { R.style.setProperty('--xin-acc', v); if (on) R.style.setProperty('--xin-acc-on', on); }
    else if (!v && cur) { R.style.removeProperty('--xin-acc'); R.style.removeProperty('--xin-acc-on'); } };
  sync(); new MutationObserver(sync).observe(R, { attributes: true, attributeFilter: ['style'] });
})();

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

/* ================= 工作记录：聊天里「这一轮做了什么」和工作本「记录」是同一套 =================
   一条记录 = 一个叶子节点挂在一根细脉上：做了什么（中文）· 工具原名（等宽小字）· 时间；
   点开往下长出「→ 给了什么 / ← 看到什么」。展开、收起都是高度跟着长，不是一下冒出来。 */
const REC_DID = {
  query_timeline: '翻了翻时间线', write_timeline: '在时间线记了一笔', search_memo: '翻了翻记忆', write_memo: '记下了一笔',
  query_health: '看了看你的身体数据', write_diary: '写了页日记', read_letters: '重读了信', get_kaomoji: '挑了个颜文字',
  query_tasks: '看了看待办', query_phone_activity: '看了眼你的动静', create_reminder: '设了个提醒', feng_calendar_read: '看了眼日历',
  write_letter: '写了封信', feng_moment: '发了条空间', feng_space_read: '翻了翻空间', feng_space_reply: '回了空间评论',
  feng_wallet: '看了看钱包', feng_wallet_spend: '花了点小钱', fish: '去钓了竿鱼', music_search: '搜了首歌', music_play: '点了首歌',
  search_book: '翻了翻书', read_book: '读了一段', book_mark: '划了一句', write_annot: '写了句批注', query_weather: '看了看天气',
  look: '睁眼看了看', voice: '录了段语音', renovate_home: '回枫庐动了动工', workbook_add: '往工作本里放了一条',
  WebSearch: '上网查了查', WebFetch: '打开看了个网页', Read: '看了看文件', Write: '写了点东西', Edit: '改了点东西',
  Glob: '找了找文件', Grep: '翻了翻代码', Bash: '跑了段命令', TodoWrite: '列了个清单', Task: '派了个帮手'
};
const recKey = n => String(n || '').replace(/^mcp__[a-z0-9_]+__/i, '');
const recLab = n => { const k = recKey(n); return REC_DID[k] || REC_DID[n] || '用了 ' + k; };
const recTime = t => {
  if (t == null || t === '') return null;
  if (typeof t === 'number' || /^\d{10,}$/.test(t)) { const d = new Date(+t < 1e12 ? +t * 1000 : +t); return isNaN(d) ? null : d; }
  if (/[T ]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(String(t))) { const d = new Date(t); if (!isNaN(d)) return d; }
  const m = String(t).match(/^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/);
  if (m) return new Date(+(m[1] || new Date().getFullYear()), +m[2] - 1, +m[3], +m[4], +m[5]);
  const d = new Date(t); return isNaN(d) ? null : d;
};
const hm = d => d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
/* 一条：s = { lab, key, in, out, t, leaf } */
function recRow(s, i) {
  const can = !!(s.in || s.out || s.body);
  return `<div class="xr${can ? '' : ' flat'}" style="--i:${i || 0}"><button class="xr-h" type="button"${can ? ' aria-expanded="false"' : ' tabindex="-1"'}>`
    + `<i class="xr-n">${LEAF.svg(s.leaf || 'acer5', { size: 24, w: 13, vo: .28 })}</i><b>${U.esc(s.lab)}</b>`
    + (s.key ? `<code>${U.esc(s.key)}</code>` : '') + (s.t ? `<time>${U.esc(s.t)}</time>` : '') + (can ? '<i class="xin-chev"></i>' : '') + '</button>'
    + (can ? `<div class="xr-d" hidden><div class="xr-di">${s.in ? `<p class="xr-in"><span>→</span>${U.esc(s.in)}</p>` : ''}${s.out ? `<p class="xr-out"><span>←</span>${U.esc(s.out)}</p>` : ''}${s.body ? `<p class="xr-body">${U.esc(s.body)}</p>` : ''}</div></div>` : '')
    + '</div>';
}
/* 高度跟着长：d 是要展开的那块（可以 hidden）；inner 里的孩子依次落下来。返回 [起, 止] 高度，给浮卡跟着长用 */
function xExpand(d, open, o = {}) {
  if (!d) return [0, 0];
  const run0 = d._xa; if (run0) run0.cancel();
  const from = d.hidden ? 0 : d.getBoundingClientRect().height;
  d.hidden = false; d.style.height = ''; const to = open ? d.scrollHeight : 0;
  if (RM()) { d.hidden = !open; return [from, to]; }
  d.style.overflow = 'hidden';
  const a = d._xa = d.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: open ? (o.dur || 460) : 320, easing: open ? EASE.out : 'cubic-bezier(.4,0,.2,1)' });
  const kids = o.kids ? [...d.querySelectorAll(o.kids)] : [d.firstElementChild].filter(Boolean);
  if (open) kids.forEach((k, j) => k.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(260, j * (o.step || 26)) + 40, easing: EASE.out, fill: 'backwards' }));
  else kids.slice(0, 12).forEach(k => k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }));
  a.onfinish = () => { if (d._xa !== a) return; d._xa = null; d.style.overflow = ''; if (!open) { d.hidden = true; kids.forEach(k => k.getAnimations().forEach(x => x.cancel())); } };
  return [from, to];
}
/* 全家通用：点 .xr-h 展开 / 收起；浮卡里会跟着长高 */
document.addEventListener('click', e => {
  const h = e.target.closest && e.target.closest('.xr-h'); if (!h || h.closest('.xr.flat')) return;
  const r = h.parentElement, open = !r.classList.contains('open');
  r.classList.toggle('open', open); h.setAttribute('aria-expanded', open); haptic('light');
  const n = h.querySelector('.xr-n svg'); n && n.animate([{ transform: `rotate(${open ? 0 : 72}deg) scale(1)` }, { transform: `rotate(${open ? 40 : 30}deg) scale(1.3)`, offset: .45 }, { transform: `rotate(${open ? 72 : 0}deg) scale(1)` }], { duration: 520, easing: EASE.out, fill: 'forwards' });
  const [f, t] = xExpand(r.querySelector('.xr-d'), open);
  const card = h.closest('.xin-card'); card && card._refit && card._refit(t - f);
});

/* ================= 聊天：思考卡、工具卡、加号叶 ================= */

/* ---------- 浮卡：两边留缝的玻璃卡，从点的那颗小按钮里长出来；三档吸附，往下甩回到原处 ---------- */
function floatCard(anchor, o) {
  const A = APP.getBoundingClientRect(), H = A.height, W = A.width;
  const fixed = !!o.fixedH, fit = !!o.fit, cardH = fixed ? o.fixedH : Math.round(H * (fit ? .86 : .88));
  let det = fixed ? [cardH] : [Math.round(H * .44), Math.round(H * .66), cardH];   // 露出来的高度
  const scrim = document.createElement('div'); scrim.className = 'xin-fscrim';
  const card = document.createElement('div'); card.className = 'xin-card'; card.setAttribute('data-native-glass', o.native || 'huanthink');
  card.style.height = cardH + 'px';
  card.innerHTML = `<div class="xin-grab"></div><div class="xin-ch"><b>${o.title || ''}</b>${o.meta ? `<span>${o.meta}</span>` : ''}</div><div class="xin-cb">${o.html || ''}</div>`;
  APP.append(scrim, card);
  const body = card.querySelector('.xin-cb');
  // fit：卡多高跟着里面的东西走（最矮 150，最高 86%），里面展开一条，卡跟着往上长
  const fitH = (dx = 0) => U.clamp(body.offsetTop + (body.firstElementChild ? body.firstElementChild.offsetHeight : 0) + dx + 30, 150, cardH);
  if (fit) det = [fitH()];
  const Y = new U.Spring(cardH, 260, .86);          // translateY：0 = 全开，cardH = 藏到底
  let idx = 0, stop = null;
  const top0 = H - 10 - cardH;
  card.style.top = top0 + 'px';
  const sk = document.documentElement.classList.contains('xg-clear') ? .04 : .6;   // 清透玻璃：卡不糊，后面那层浅灰要盖足，字才不打架
  const paint = () => { card.style.transform = `translateY(${Y.x}px)`; scrim.style.opacity = U.clamp(1 - Y.x / (cardH - det[0] + 1) * sk, 0, 1); };
  const run = () => { if (stop) return; stop = U.loop(dt => { Y.step(dt); paint(); if (Y.done()) { stop = null; return false; } }); };
  const goDet = i => { idx = U.clamp(i, 0, det.length - 1); Y.t = cardH - det[idx]; run(); };
  // 从按钮里长出来
  Y.snap(cardH - det[0]); paint();
  const r = anchor && anchor.isConnected ? relRect(anchor) : null;
  if (r && !RM()) {
    const cy = top0 + Y.x;
    card.animate([{ clipPath: `inset(${r.y - cy}px ${W - 10 - r.x - r.w}px ${cy + cardH - r.y - r.h}px ${r.x - 10}px round 14px)` }, { clipPath: `inset(0px 0px 0px 0px round 30px)` }], { duration: 520, easing: EASE.page });
    body.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 140, easing: EASE.out, fill: 'backwards' });
  }
  scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  let closed = false;
  function close(v = 0) {
    if (closed) return; closed = true; if (stop) { stop(); stop = null; }
    // 一律往下滑走：从手指松开的地方接着往下，速度接上手指的速度；不淡出、不缩回按钮（缩回去会闪）
    const from = Y.x, dist = cardH + 24 - from, sp = Math.max(1300, v || 0), dur = U.clamp(dist / sp * 1000 * 1.5, 200, 420);
    card.style.transform = `translateY(${cardH + 24}px)`;
    const a = card.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${cardH + 24}px)` }], { duration: dur, easing: 'cubic-bezier(.25,.75,.35,1)' });
    scrim.animate([{ opacity: +scrim.style.opacity || 1 }, { opacity: 0 }], { duration: dur, fill: 'forwards' });
    a.finished.then(() => { card.remove(); scrim.remove(); });
    haptic('light');
  }
  scrim.addEventListener('click', () => close());
  if (fit) card._refit = dx => { if (closed) return; det = [fitH(dx)]; if (!d) goDet(0); };
  card._close = close;
  // 拖：把手和标题随时能拖；正文滚到顶了也能往下拖
  let d = null;
  card.addEventListener('pointerdown', e => {
    if (e.target.closest('.xin-cb') && body.scrollTop > 0) return;
    d = { y0: e.clientY, b: Y.x, v: 0, ly: e.clientY, lt: performance.now(), moved: false, id: e.pointerId };
  });
  card.addEventListener('pointermove', e => {
    if (!d) return; const now = performance.now(); let y = d.b + (e.clientY - d.y0);
    if (!d.moved && Math.abs(e.clientY - d.y0) > 4) { d.moved = true; try { card.setPointerCapture(d.id); } catch (er) {} } if (!d.moved) return;
    if (y < 0) y = y / 3;                                  // 往上拉过头有阻力
    d.v = (e.clientY - d.ly) / Math.max(1, now - d.lt) * 1000; d.ly = e.clientY; d.lt = now;
    if (stop) { stop(); stop = null; } Y.snap(y); paint();
  });
  card.addEventListener('pointercancel', () => { if (!d) return; const D = d; d = null; if (D.moved) { let best = 0, bd = 1e9; det.forEach((h, i) => { const dd = Math.abs(h - (cardH - Y.x)); if (dd < bd) { bd = dd; best = i; } }); goDet(best); } });
  card.addEventListener('pointerup', () => {
    if (!d) return; const D = d; d = null; if (!D.moved) return;
    const vis = cardH - Y.x;
    if (D.v > 900) { if (idx === 0 || vis < det[0] - 40) return close(D.v); goDet(idx - 1); return; }
    if (D.v < -900) { goDet(idx + 1); return; }
    if (vis < det[0] - 70) return close(D.v);
    let best = 0, bd = 1e9; det.forEach((h, i) => { const dd = Math.abs(h - vis); if (dd < bd) { bd = dd; best = i; } }); goDet(best);
    Y.v = D.v * .6;
  });
  return { card, body, close };
}

/* ---------- 思考：「Thought process」换成「想了想」，点开是上面那张三档浮卡 ---------- */
const MAPLE_I = LEAF.svg('acer5', { size: 24, w: 12, vo: .3 });
function relabelThink(root) {
  (root.querySelectorAll ? root.querySelectorAll('.thinkbar:not([data-xin])') : []).forEach(b => {
    b.setAttribute('data-xin', '1');
    [...b.childNodes].forEach(n => { if (n.nodeType === 3 && n.nodeValue.trim()) n.remove(); });
    const s = document.createElement('span'); s.textContent = '想了想'; const cv = b.querySelector('.cv'); b.insertBefore(s, cv || null);
  });
}
// app 里、原生玻璃开着的那几块（思考面板、加号面板）她自己会换成苹果的玻璃——这时网页这层不接手
const NATIVE = a => document.documentElement.hasAttribute(a);
window.addEventListener('click', e => {
  if (!XON('chat') || NATIVE('data-nativethink')) return;
  const b = e.target.closest && e.target.closest('#chatlog .thinkbar, .dayrow .thinkbar'); if (!b) return;
  e.stopImmediatePropagation(); e.preventDefault(); haptic('light');
  const t = b.getAttribute('data-think') || '';
  const html = t ? t.split(/\n{2,}/).map(p => `<p>${U.esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '<p>她说外头风大，先把窗关上。</p><p>再问她晚上想吃什么，热的会好一点。</p>';
  floatCard(b, { title: '想了想', html, native: 'huanthink' });
}, true);

/* ---------- 工具：从「小枫翻了…」那行里长出来的浮卡，就是这一轮的工作记录；卡多高跟着条数走，点开一条卡跟着长 ---------- */
const HER_DID = { query_timeline: '翻了翻你们的时间线', write_timeline: '在时间线记了一笔', search_memo: '翻了翻记忆', write_memo: '悄悄记下了什么', query_health: '看了看你的身体数据',
  write_diary: '写了页日记', read_letters: '重读了信', get_kaomoji: '挑了个颜文字', query_tasks: '看了看待办', query_phone_activity: '看了眼你的动静', create_reminder: '设了个提醒',
  feng_calendar_read: '看了眼日历', write_letter: '写了封信', feng_moment: '发了条空间', feng_space_read: '翻了翻空间', feng_space_reply: '回了空间评论', feng_wallet: '看了看钱包',
  feng_wallet_spend: '花了点小钱', fish: '去钓了竿鱼', music_search: '搜了首歌', music_play: '点了首歌放给你', WebSearch: '上网查了查', WebFetch: '打开看了个网页', Read: '看了看东西', Write: '写了点东西', Edit: '改了点东西' };
const HER_KEY = Object.fromEntries(Object.entries(HER_DID).map(([k, v]) => [v, k]));
function toolSteps(root) {
  return [...root.querySelectorAll('.one')].map(one => {
    const lab = ((one.querySelector('.lab') || {}).textContent || '').trim();
    const key = HER_KEY[lab] || (/^[\w.-]+$/.test(lab) ? recKey(lab) : '');
    return { lab: key ? recLab(key) : lab, key, in: ((one.querySelector('.gv') || {}).textContent || '').replace(/^给出：/, '').trim(), out: ((one.querySelector('.sw') || {}).textContent || '').replace(/^看到：/, '').trim() };
  });
}
function noteTime(note) {
  for (let e = note && note.previousElementSibling, k = 0; e && k < 12; e = e.previousElementSibling, k++) {
    const t = e.matches('.metime, .timeline-t') ? e : e.querySelector && e.querySelector('.metime, .mt, time');
    if (t && /\d{1,2}:\d{2}/.test(t.textContent)) return t.textContent.match(/\d{1,2}:\d{2}/)[0];
  }
  return '';
}
new MutationObserver(recs => recs.forEach(r => r.addedNodes.forEach(n => {
  if (!XON('chat') || n.nodeType !== 1 || !n.classList.contains('toolwrap')) return;
  const steps = toolSteps(n); n.remove();
  const anchor = lastTap && lastTap.el && lastTap.el.closest('.toolnote') ? lastTap.el.closest('.toolnote') : document.querySelector('#chatlog .toolnote:last-of-type');
  const html = `<div class="xr-wrap"><div class="xr-list">${steps.map((s, i) => recRow(s, i)).join('')}</div><button class="xr-all" type="button">全部记录<i class="xin-chev"></i></button></div>`;
  const c = floatCard(anchor, { title: `做了 ${steps.length} 件事`, meta: noteTime(anchor), html, fit: true, native: 'huanthink' });
  c.card.classList.add('xr-card');
  [...c.body.querySelectorAll('.xr')].forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160 + i * 55, easing: EASE.out, fill: 'backwards' }));
  c.body.querySelector('.xr-all').addEventListener('click', () => { haptic('light'); c.close(); setTimeout(() => openWbRec(), 180); });
}))).observe(document.body, { childList: true });
function openWbRec() {
  window.__xwbWant = '记录';
  const t = document.querySelector('#p-mem .tile[data-sub="工作本"]') || document.querySelector('[data-sub="工作本"]');
  if (t) t.click(); else if (window.openEntry) window.openEntry('工作本');
}
/* 浮卡跟着页面走：换底栏页、开二级页、开三杠时都收掉，不会留在别的页面上面 */
(() => {
  const shut = () => APP.querySelectorAll('.xin-card').forEach(c => c._close && c._close());
  const watch = el => new MutationObserver(() => { if (el.classList.contains('on') !== !!el._xwas) { el._xwas = el.classList.contains('on'); shut(); } }).observe(el, { attributes: true, attributeFilter: ['class'] });
  APP.querySelectorAll('.page, .sub, .drawer').forEach(el => { el._xwas = el.classList.contains('on'); watch(el); });
})();

/* ---------- 加号：一根主脉从加号长上去，每组一根侧脉往右伸，东西直接长在脉上 —— 只有一层，一眼扫完 ---------- */
const PLUS = [
  { n: '发', keys: ['pick:photos', 'pick:files', 'door:相册', 'door:语音输入'] },
  { n: '表情', keys: ['act:stickers', 'door:颜文字'] },
  { n: '一起', keys: ['door:一起听', 'act:hearme', 'act:lull'] },
  { n: '电话', keys: ['act:call', 'act:elcall', 'act:screen'] },
  { n: '翻', keys: ['pull:space', 'pull:notes', 'pull:book', 'act:pickline'] },
  { n: '写', keys: ['door:空间', 'door:你的日记'] },
  { n: '对话', keys: ['act:sync', 'door:新开一段', 'id:mhpit'] },
];
function pitKey(p) { return p.id === 'mhpit' ? 'id:mhpit' : p.dataset.door ? 'door:' + p.dataset.door : p.dataset.pull ? 'pull:' + p.dataset.pull : p.dataset.pick ? 'pick:' + p.dataset.pick : 'act:' + p.dataset.act; }
function openLeaf(plusBtn) {
  const pits = [...document.querySelectorAll('#plusgrid .pit')].filter(p => p.style.display !== 'none' && !p.hidden);
  const byKey = new Map(pits.map(p => [pitKey(p), p]));
  const groups = PLUS.map(g => ({ ...g, items: g.keys.map(k => byKey.get(k)).filter(Boolean) })).filter(g => g.items.length);
  const used = new Set(groups.flatMap(g => g.items)); const rest = pits.filter(p => !used.has(p));
  if (rest.length) groups.push({ n: '别的', items: rest });
  const A = APP.getBoundingClientRect(), W = A.width, H = A.height;
  const pr = plusBtn ? relRect(plusBtn) : { x: 16, y: H - 160, w: 40, h: 40 };
  const MX = pr.x + pr.w / 2, Y0 = pr.y - 30;                       // 主脉从加号正上方起
  const ROW = Math.min(80, (Y0 - 150) / groups.length), X0 = MX + 58, DX = Math.min(70, (W - X0 - 30) / 3.6);
  const vy = (r, x) => Y0 - 10 - r * ROW - (x - MX) * .1;            // 侧脉微微往上翘
  let veins = `<path class="xv mid" d="M${MX} ${pr.y + 4}L${MX} ${vy(groups.length - 1, MX) - 26}"/>`, items = '', labs = '';
  groups.forEach((g, r) => {
    const n = g.items.length, xEnd = X0 + (n - 1) * DX + 30, y1 = vy(r, MX);
    veins += `<path class="xv" d="M${MX} ${y1 + 8}Q${MX + 30} ${y1} ${X0 - 26} ${vy(r, X0 - 26)}L${xEnd} ${vy(r, xEnd)}"/>`;
    veins += `<path class="xtip" d="${LEAF.toPath(LEAF.outline('acer5', 90), 9, 9, xEnd + 8, vy(r, xEnd + 8) + 6)}" transform="rotate(${62} ${xEnd + 8} ${vy(r, xEnd + 8) + 6})"/>`;
    labs += `<span class="xg" style="left:${MX + 12}px;top:${y1 - 14}px">${g.n}</span>`;
    g.items.forEach((p, k) => { const x = X0 + k * DX, y = vy(r, x); const ic = p.querySelector('.ic');
      items += `<button class="xi" data-k="${pitKey(p)}" style="left:${x}px;top:${y}px" data-r="${r}" data-c="${k}"><span class="xd">${ic ? ic.innerHTML : ''}</span><span class="xt">${U.esc(p.textContent.trim())}</span></button>`; });
  });
  const ov = document.createElement('div'); ov.className = 'xin-leaf'; ov.setAttribute('data-native-glass', 'huancomposer');
  ov.innerHTML = `<div class="xs"></div><svg class="xl" viewBox="0 0 ${W} ${H}" aria-hidden="true">${veins}</svg>${labs}${items}`;
  APP.appendChild(ov);
  plusBtn && plusBtn.classList.add('xin-plus-on');
  if (!RM()) {
    const mid = ov.querySelector('.xv.mid'), Lm = mid.getTotalLength(); mid.style.strokeDasharray = Lm;
    mid.animate([{ strokeDashoffset: Lm }, { strokeDashoffset: 0 }], { duration: 520, easing: EASE.out, fill: 'backwards' });
    ov.querySelectorAll('.xv:not(.mid)').forEach((p, r) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 520, delay: 90 + r * 55, easing: EASE.out, fill: 'backwards' }); });
    ov.querySelectorAll('.xtip').forEach((p, r) => p.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 420 + r * 55, easing: EASE.pop, fill: 'backwards', transformOrigin: 'center' }));
    ov.querySelectorAll('.xi').forEach(b => { const r = +b.dataset.r, c = +b.dataset.c; b.animate([{ transform: `translate(-50%,-50%) translate(${-(c + 1) * 26}px,6px) scale(.2)`, opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 460, delay: 140 + r * 55 + c * 45, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' }); });
    ov.querySelectorAll('.xg').forEach((b, r) => b.animate([{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 120 + r * 55, fill: 'backwards' }));
    ov.querySelector('.xs').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
  haptic('medium');
  let done = false;
  const close = (after) => {
    if (done) return; done = true; plusBtn && plusBtn.classList.remove('xin-plus-on');
    const n = ov.querySelectorAll('.xi').length;
    ov.querySelectorAll('.xi').forEach((b, i) => b.animate([{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-50%) translateY(10px) scale(.6)' }], { duration: 200, delay: (n - i) * 6, fill: 'forwards' }));
    ov.querySelectorAll('.xg,.xl').forEach(b => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 80, fill: 'forwards' }));
    ov.querySelector('.xs').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 60, fill: 'forwards' });
    setTimeout(() => { ov.remove(); after && after(); }, 400);
  };
  ov.querySelector('.xs').addEventListener('click', () => close());
  ov.addEventListener('click', e => { const b = e.target.closest('.xi'); if (!b) return; haptic('light');
    b.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.25)' }, { transform: 'translate(-50%,-50%) scale(.9)', opacity: 0 }], { duration: 300, fill: 'forwards' });
    const p = byKey.get(b.dataset.k); close(() => p && p.click()); });
  return close;
}
/* 加号的三种摆法（版本里切）：列表 / 格子 / 叶脉。三种都是一层，点了走原来那颗按钮 */
function plusGroups() {
  const pits = [...document.querySelectorAll('#plusgrid .pit')].filter(p => p.style.display !== 'none' && !p.hidden);
  const byKey = new Map(pits.map(p => [pitKey(p), p]));
  const groups = PLUS.map(g => ({ ...g, items: g.keys.map(k => byKey.get(k)).filter(Boolean) })).filter(g => g.items.length);
  const used = new Set(groups.flatMap(g => g.items)); const rest = pits.filter(p => !used.has(p));
  if (rest.length) groups.push({ n: '别的', items: rest });
  return { groups, byKey };
}
const pitIcon = p => { const ic = p.querySelector('svg'); return ic ? ic.outerHTML : ''; };
const pitName = p => p.textContent.trim();

/* 列表：背后整片糊开，东西从加号里一条条倒出来，排成两列，靠近手指的放最下面 */
function openList(plusBtn) {
  const { groups, byKey } = plusGroups();
  const A = APP.getBoundingClientRect(), H = A.height;
  const pr = plusBtn ? relRect(plusBtn) : { x: 16, y: H - 160, w: 40, h: 40 };
  const g = n => groups.find(x => x.n === n);
  const left = ['电话', '一起', '发'].map(g).filter(Boolean), right = ['对话', '写', '表情', '翻', '别的'].map(g).filter(Boolean);
  const col = gs => gs.map(gr => `<div class="xp-g"><span class="xp-n">${gr.n}</span>${gr.items.map(p => `<button class="xp-r" data-k="${pitKey(p)}"><i>${pitIcon(p)}</i><b>${U.esc(pitName(p))}</b></button>`).join('')}</div>`).join('');
  const ov = document.createElement('div'); ov.className = 'xp-list'; ov.setAttribute('data-native-glass', 'huancomposer');
  ov.innerHTML = `<div class="xp-sc"></div><div class="xp-cols" style="bottom:${Math.round(H - pr.y + 12)}px"><div class="xp-c">${col(left)}</div><div class="xp-c">${col(right)}</div></div>`;
  APP.appendChild(ov); plusBtn && plusBtn.classList.add('xin-plus-on'); haptic('medium');
  const rows = [...ov.querySelectorAll('.xp-r, .xp-n')], ox = pr.x + pr.w / 2, oy = pr.y + pr.h / 2;
  if (!RM()) {
    ov.querySelector('.xp-sc').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: EASE.out });
    // 越靠近加号的越先出来
    const pos = rows.map(r => { const b = relRect(r); return { r, dx: ox - (b.x + 18), dy: oy - (b.y + b.h / 2), d: Math.hypot(ox - b.x, oy - b.y) }; }).sort((a, b) => a.d - b.d);
    pos.forEach((o, i) => o.r.animate([{ transform: `translate(${o.dx}px,${o.dy}px) scale(.3)`, opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 16, easing: 'cubic-bezier(.2,1.15,.35,1)', fill: 'backwards' }));
  }
  let done = false;
  const close = after => {
    if (done) return; done = true; plusBtn && plusBtn.classList.remove('xin-plus-on');
    if (!RM()) rows.forEach((r, i) => { const b = relRect(r); r.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${ox - b.x - 18}px,${oy - b.y - b.h / 2}px) scale(.3)`, opacity: 0 }], { duration: 240, delay: Math.max(0, 60 - i * 3), easing: EASE.in, fill: 'forwards' }); });
    ov.querySelector('.xp-sc').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 60, fill: 'forwards' });
    setTimeout(() => { ov.remove(); after && after(); }, RM() ? 0 : 340);
  };
  ov.addEventListener('click', e => { const b = e.target.closest('.xp-r'); if (!b) { if (e.target.closest('.xp-sc, .xp-cols')) close(); return; }
    haptic('light'); b.classList.add('hit'); const p = byKey.get(b.dataset.k); setTimeout(() => close(() => p && p.click()), 90); });
  return close;
}

/* 格子：从加号长出一张玻璃卡（跟「想了想」那张同一套：能拖、往下甩就滑走），一行一组，图标不套圈 */
function openGrid(plusBtn) {
  const { groups, byKey } = plusGroups();
  const html = `<div class="xg-w">${groups.map(gr => `<div class="xg-row"><span class="xg-n">${gr.n}</span><div class="xg-is">${gr.items.map(p => `<button class="xg-i" data-k="${pitKey(p)}"><i>${pitIcon(p)}</i><b>${U.esc(pitName(p))}</b></button>`).join('')}</div></div>`).join('')}</div>`;
  const rowsN = groups.reduce((s, gr) => s + Math.ceil(gr.items.length / 4), 0);
  const fc = floatCard(plusBtn, { title: '', html, fixedH: Math.min(APP.clientHeight - 90, 56 + rowsN * 74 + 20), native: 'huancomposer' });
  fc.card.classList.add('xg-card'); plusBtn && plusBtn.classList.add('xin-plus-on');
  if (!RM()) [...fc.body.querySelectorAll('.xg-i, .xg-n')].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(12px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 + i * 14, easing: EASE.out, fill: 'backwards' }));
  const watch = new MutationObserver(() => { if (!fc.card.isConnected) { plusBtn && plusBtn.classList.remove('xin-plus-on'); watch.disconnect(); } }); watch.observe(APP, { childList: true });
  fc.body.addEventListener('click', e => { const b = e.target.closest('.xg-i'); if (!b) return; haptic('light'); const p = byKey.get(b.dataset.k); fc.close(); setTimeout(() => p && p.click(), 260); });
  return () => fc.close();
}

let leafClose = null;
window.addEventListener('click', e => {
  if (!XON('plus') || NATIVE('data-nativesheet')) return;
  const b = e.target.closest && e.target.closest('[data-sub="加号菜单"]'); if (!b) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (document.querySelector('.xin-leaf, .xp-list, .xg-card')) { leafClose && leafClose(); return; }
  leafClose = XV.plus === 'leaf' ? openLeaf(b) : XV.plus === 'grid' ? openGrid(b) : openList(b);
}, true);

/* 聊天里新冒出来的「想了想」也换字 */
const chatlog = document.getElementById('chatlog');
if (chatlog && XON('chat')) { relabelThink(chatlog); new MutationObserver(() => relabelThink(chatlog)).observe(chatlog, { childList: true, subtree: true }); }

/* ================= 记事：不再一屏摊开九张方块，也不把所有东西一口气列出来 =================
   顶上一把叶扇挑「哪一类」，下面一条日子挑「哪一天」，只显示这两样对上的那几条；要找别的就搜。
   想看整本，点「翻开」进原来那一页（原来的页一个字没动，吃过的也照旧）。 */
if (XON('write')) (function () {
  const pg = document.getElementById('p-write'); if (!pg) return;
  const KINDS = [
    { k: 'letter', n: '信', open: '[data-sub="信"]' },
    { k: 'diary', n: '日记', open: '[data-sub="小枫日记"]' },
    { k: 'notes', n: '碎碎念', open: '[data-sub="碎碎念"]' },
    { k: 'all', n: '全部' },
    { k: 'space', n: '空间', open: '[data-sub="空间"]' },
    { k: 'timeline', n: '时间线', open: '[data-sub="时间线"]' },
    { k: 'benzi', n: '本子', open: '[data-open="benzipage"]', only: 1 },
    { k: 'star', n: '收藏', open: '[data-open="starpage"]', only: 1 },
    { k: 'food', n: '吃过的', open: '[data-open="foodpage"]', only: 1 },
  ];
  const MID = 3, STEP = 31, R = 150;
  pg.classList.add('xin-write');
  const box = document.createElement('div'); box.className = 'xw';
  box.innerHTML = `<label class="xw-search mini"><svg viewBox="0 0 24 24" class="xi2"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input type="search" placeholder="搜" aria-label="搜记事"></label>
    <div class="xw-fan"><div class="xw-fin">${KINDS.map((k, i) => `<button class="xw-k" data-i="${i}" aria-label="${k.n}"><span class="xw-lf">${LEAF.svg(i % 2 ? 'acer5' : 'soft5', { size: 24, w: 44, vo: .4 })}</span><b>${k.n}</b></button>`).join('')}</div></div>
    <div class="xw-dwrap"><div class="xw-days" role="tablist"></div><div class="xw-month" hidden></div><button class="xw-grab" type="button" aria-label="展开日子"><i></i></button></div>
    <div class="xw-list"></div>
    <button class="xw-open xin-tap" hidden><span></span><i class="xin-chev"></i></button>`;
  const h2 = pg.querySelector(':scope > h2'); (h2 || pg.firstChild).after(box);
  const $ = s => box.querySelector(s);
  const list = $('.xw-list'), days = $('.xw-days'), dwrap = $('.xw-dwrap'), month = $('.xw-month'), grab = $('.xw-grab'), openBtn = $('.xw-open'), inp = $('input');
  /* 搜：平时是标题右边一颗放大镜，点开铺满标题那一行；空着失焦就收回去 */
  const sb = $('.xw-search');
  // 搜：从放大镜往左长，长到标题右边就停（不盖住「记事」、不一下铺到最左边）
  const placeS = () => { if (!h2) return; sb.style.top = (h2.offsetTop - box.offsetTop + (h2.offsetHeight - 42) / 2) + 'px';
    const r = document.createRange(); r.selectNodeContents(h2); const tw = r.getBoundingClientRect().width; if (tw) sb.style.setProperty('--xw-tw', Math.round(tw + 16) + 'px'); };
  requestAnimationFrame(placeS); new MutationObserver(() => { if (pg.classList.contains('on')) requestAnimationFrame(placeS); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  sb.addEventListener('click', () => { if (!sb.classList.contains('mini')) return; sb.classList.remove('mini'); haptic('light'); setTimeout(() => inp.focus(), 60); });
  inp.addEventListener('blur', () => { if (!inp.value.trim()) sb.classList.add('mini'); });
  let ALL = [], kind = 'all', day = null, q = '';

  /* ---- 叶扇：拖的方向跟手指走（往右拖，叶子往右转） ---- */
  const btns = [...box.querySelectorAll('.xw-k')], fan = $('.xw-fan');
  const A = new U.Spring(-MID * STEP, 170, .8); let sel = MID, spin = null;
  const draw = () => btns.forEach((b, i) => { const a = i * STEP + A.x, on = Math.abs(a) < STEP / 2, rad = a * Math.PI / 180;
    b.style.transform = `translate(${Math.sin(rad) * R}px,${R - Math.cos(rad) * R}px) rotate(${a * .85}deg) scale(${on ? 1.12 : .84})`;
    b.style.opacity = U.clamp(1.15 - Math.abs(a) / 118, 0, 1); b.classList.toggle('on', on);
    if (on && sel !== i) { sel = i; haptic('light'); pick(KINDS[i].k); } });
  const run = () => { if (spin) return; spin = U.loop(dt => { A.step(dt); draw(); if (A.done()) { spin = null; return false; } }); };
  let d = null;
  fan.addEventListener('pointerdown', e => { d = { x0: e.clientX, a0: A.x, moved: false }; fan.setPointerCapture(e.pointerId); });
  fan.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x0; if (Math.abs(dx) > 5) d.moved = true; if (!d.moved) return;
    if (spin) { spin(); spin = null; } A.snap(U.clamp(d.a0 + dx * .32, -(KINDS.length - 1) * STEP - 12, 12)); draw(); });
  fan.addEventListener('pointerup', e => { if (!d) return; const D = d; d = null;
    if (!D.moved) { const b = e.target.closest('.xw-k'); if (b) A.t = -(+b.dataset.i) * STEP; } else A.t = Math.round(A.x / STEP) * STEP;
    A.t = U.clamp(A.t, -(KINDS.length - 1) * STEP, 0); run(); });
  requestAnimationFrame(draw);

  /* ---- 数据：信 / 日记（他的 + 你的）/ 碎碎念 / 空间 / 时间线 ---- */
  const md = s => String(s || '').slice(5).replace('-', '·');
  async function load() {
    const [L, D1, D2, N, M, T] = await Promise.all([call('letters'), call('diary'), call('diary', { query: { who: 'me' } }), call('notes'), call('moments'), call('timeline')]);
    const out = [];
    ((L && L.items) || []).forEach(x => { const tt = /title:([^,]+)/.exec(x.tags || ''); out.push({ k: 'letter', who: 'he', day: x.day, t: '', title: tt ? tt[1] : '', x: x.content, tag: (x.tags || '').split(',')[0] }); });
    ((D1 && D1.items) || []).forEach(x => out.push({ k: 'diary', who: 'he', day: x.day, t: x.t, x: x.content, tag: x.mood || (x.kind === 'dream' ? '梦' : '') }));
    ((D2 && D2.items) || []).forEach(x => { if (!out.some(o => o.k === 'diary' && o.x === x.content)) out.push({ k: 'diary', who: 'she', day: x.day, t: x.t, x: x.content, tag: x.mood || '' }); });
    ((N && N.items) || []).forEach(x => out.push({ k: 'notes', who: 'he', day: x.day, t: (x.t || '').slice(-5), x: x.content, tag: { miss: '想你', sigh: '叹气', whisper: '耳语', note: '碎碎念' }[x.kind] || '' }));
    ((M && M.items) || []).forEach(x => out.push({ k: 'space', who: x.author === '幡幡' ? 'she' : 'he', day: x.day, t: (x.t || '').slice(-5), x: x.content, re: (x.comments || []).length }));
    ((T && T.items) || []).forEach(x => out.push({ k: 'timeline', who: 'he', day: x.date, t: x.time, x: x.content, tag: x.kind }));
    out.sort((a, b) => (b.day + (b.t || '')).localeCompare(a.day + (a.t || '')));
    ALL = out; if (!day) day = (ALL[0] || {}).day; paintDays(); paint(true); requestAnimationFrame(() => toDay(false));
  }
  /* ---------- 日子：一条能滑的日子条（右边是今天），往下拉 / 点底下那根小横线展开成一整个月 ----------
     每天底下一道短线 = 那天写了多少（越多越长越深）；选中的那天换成一片叶子；今天的星期写成「今」；跨月的地方夹一个「几月」 */
  const ds = t => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const WK = '日一二三四五六', LF = LEAF.svg('acer5', { size: 24, w: 11, vo: .3 });
  let CNT = {};
  const heat = n => n ? `<s style="--n:${Math.min(5, n)}"></s>` : '<s class="z"></s>';
  const cell = (t, today) => { const s = ds(t), n = CNT[s] || 0;
    return `<button class="xw-d${s === day ? ' on' : ''}${n ? '' : ' none'}${s === today ? ' today' : ''}" data-d="${s}" role="tab" aria-selected="${s === day}"><i>${s === today ? '今' : WK[t.getDay()]}</i><b>${t.getDate()}</b>${heat(n)}<em>${LF}</em></button>`; };
  function counts() { CNT = {}; ALL.forEach(e => { if (kind === 'all' || e.k === kind) CNT[e.day] = (CNT[e.day] || 0) + 1; }); }
  function paintDays() {
    counts();
    const now = new Date(), today = ds(now), old = ALL.length ? ALL[ALL.length - 1].day : today;
    const span = U.clamp(Math.ceil((now - new Date(old + 'T00:00:00')) / 864e5) + 1, 28, 120);
    let h = '';
    for (let i = 0; i < span; i++) { const t = new Date(now); t.setDate(now.getDate() - i); h += cell(t, today); if (t.getDate() === 1 && i < span - 1) h += `<span class="xw-mo">${t.getMonth() + 1}月</span>`; }
    const keep = days.scrollLeft; days.innerHTML = h; days.scrollLeft = keep;
    if (!month.hidden) paintMonth();
  }
  const toDay = (smooth) => { const b = days.querySelector('.xw-d.on'); if (!b) return; const r = b.getBoundingClientRect(), R = days.getBoundingClientRect();
    if (r.left < R.left + 20 || r.right > R.right - 20) days.scrollBy({ left: r.left - R.left - R.width / 2 + r.width / 2, behavior: smooth ? 'smooth' : 'auto' }); };
  function choose(d) { if (!d || d === day) return; haptic('light'); day = d; q = ''; inp.value = '';
    box.querySelectorAll('.xw-d').forEach(x => { const on = x.dataset.d === d; x.classList.toggle('on', on); x.setAttribute('aria-selected', on);
      if (on) { const l = x.querySelector('em svg'); l && l.animate([{ transform: 'scale(.2) rotate(-90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE.pop }); } });
    paint(); }
  days.addEventListener('click', e => { if (drag && drag.moved) return; const b = e.target.closest('.xw-d'); if (b) choose(b.dataset.d); });
  // 鼠标也能拖着滑（手指本来就能滑）；拖动时不交给页面翻页
  let drag = null;
  days.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; drag = { x: e.clientX, l: days.scrollLeft, v: 0, t: performance.now(), moved: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; days.classList.add('grabbing'); }
    if (!drag.moved) return; const now = performance.now(); drag.v = (days.scrollLeft - (drag.l - dx)) / Math.max(1, now - drag.t); drag.t = now; days.scrollLeft = drag.l - dx; e.preventDefault(); });
  addEventListener('pointerup', () => { if (!drag) return; const d = drag; days.classList.remove('grabbing'); setTimeout(() => { drag = null; }, 0);
    if (d.moved && Math.abs(d.v) > .05) { let v = -d.v * 16; const go = () => { days.scrollLeft += v; v *= .92; if (Math.abs(v) > .4) requestAnimationFrame(go); }; requestAnimationFrame(go); } });
  days.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
  ['pointerdown', 'touchstart'].forEach(t => dwrap.addEventListener(t, e => e.stopPropagation(), { passive: true }));

  /* ---------- 展开成一个月 ---------- */
  let mY = 0, mM = 0;
  function paintMonth() {
    const today = ds(new Date()), first = new Date(mY, mM, 1), lead = (first.getDay() + 6) % 7, nd = new Date(mY, mM + 1, 0).getDate();
    let g = '';
    for (let i = 0; i < lead; i++) g += '<span class="xw-gap"></span>';
    for (let d = 1; d <= nd; d++) { const t = new Date(mY, mM, d), c = cell(t, today).replace(/<i>[^<]*<\/i>/, ''); g += ds(t) > today ? c.replace('class="xw-d', 'disabled class="xw-d fut') : c; }
    month.innerHTML = `<div class="xw-mh"><button class="xw-mp" data-m="-1" aria-label="上个月"><i class="xin-chev"></i></button><b>${mY} · ${mM + 1}月</b><button class="xw-mp" data-m="1" aria-label="下个月"${mY * 12 + mM >= new Date().getFullYear() * 12 + new Date().getMonth() ? ' disabled' : ''}><i class="xin-chev"></i></button></div>`
      + `<div class="xw-wk">${'一二三四五六日'.split('').map(w => `<span>${w}</span>`).join('')}</div><div class="xw-grid">${g}</div>`;
  }
  const rows = () => [...month.querySelectorAll('.xw-grid > *')];
  function expand(open) {
    if (open === !month.hidden) return;
    haptic('light'); const h0 = dwrap.offsetHeight;
    if (open) { const t = new Date((day || ds(new Date())) + 'T00:00:00'); mY = t.getFullYear(); mM = t.getMonth(); paintMonth(); month.hidden = false; days.hidden = true; }
    else { month.hidden = true; days.hidden = false; requestAnimationFrame(() => toDay(false)); }
    dwrap.classList.toggle('open', open); grab.setAttribute('aria-label', open ? '收起' : '展开日子');
    if (RM()) return;
    const h1 = dwrap.offsetHeight;
    dwrap.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: open ? 460 : 340, easing: open ? EASE.out : 'cubic-bezier(.4,0,.2,1)' });
    const kids = open ? [month.querySelector('.xw-mh'), month.querySelector('.xw-wk')].concat(rows()) : [...days.children].slice(0, 12);
    kids.forEach((k, i) => k && k.animate([{ opacity: 0, transform: `translateY(${open ? -8 : 6}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, delay: open ? 40 + Math.floor(Math.max(0, i - 2) / 7) * 40 + (i % 7) * 8 : i * 14, easing: EASE.out, fill: 'backwards' }));
  }
  grab.addEventListener('click', () => { if (!grabDrag || !grabDrag.moved) expand(month.hidden); });
  let grabDrag = null;   // 往下拉展开、往上推收起
  dwrap.addEventListener('pointerdown', e => { if (e.target.closest('.xw-mp')) return; grabDrag = { y: e.clientY, x: e.clientX, moved: false }; });
  addEventListener('pointermove', e => { if (!grabDrag) return; const dy = e.clientY - grabDrag.y, dx = e.clientX - grabDrag.x;
    if (!grabDrag.moved && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.4) { grabDrag.moved = true; expand(dy > 0); } });
  addEventListener('pointerup', () => { setTimeout(() => { grabDrag = null; }, 0); });
  addEventListener('pointercancel', () => { grabDrag = null; if (drag) { days.classList.remove('grabbing'); drag = null; } });
  month.addEventListener('click', e => {
    const m = e.target.closest('.xw-mp'); if (m) { if (m.disabled) return; haptic('light'); const dir = +m.dataset.m; mM += dir; if (mM < 0) { mM = 11; mY--; } if (mM > 11) { mM = 0; mY++; }
      const g = month.querySelector('.xw-grid'); g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 24}px)` }], { duration: 140, fill: 'forwards' }).finished.then(() => { paintMonth(); month.querySelector('.xw-grid').animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE.out }); }); return; }
    if (grabDrag && grabDrag.moved) return;
    const b = e.target.closest('.xw-d'); if (!b) return; choose(b.dataset.d); setTimeout(() => expand(false), 220);
  });
  function pick(k) {
    kind = k; const K = KINDS.find(x => x.k === k);
    openBtn.hidden = k === 'all'; openBtn.querySelector('span').textContent = K.only ? `打开${K.n}` : `翻开整本${K.n}`;
    if (K.only) { list.innerHTML = ''; dwrap.classList.add('dim'); return; }
    dwrap.classList.remove('dim'); paintDays(); paint();
  }
  openBtn.addEventListener('click', () => { const K = KINDS.find(x => x.k === kind); const t = K && K.open && pg.querySelector(K.open); if (t) t.click(); });
  function row(e, i) {
    return `<div class="xw-e ${e.who}" data-i="${i}"><div class="xw-m"><span class="xw-tag">${KINDS.find(k => k.k === e.k).n}${e.tag && e.tag !== KINDS.find(k => k.k === e.k).n ? ' · ' + U.esc(e.tag) : ''}</span>${e.t ? `<span class="xw-t">${U.esc(e.t)}</span>` : ''}</div>
      ${e.title ? `<p class="xw-ti">${U.esc(e.title)}</p>` : ''}<p class="xw-x${e.x.length > 60 ? ' long' : ''}">${U.esc(e.x)}</p>${e.re ? `<span class="xw-re">${e.re} 条回复</span>` : ''}</div>`;
  }
  let shown = [];
  function paint(first) {
    shown = ALL.filter(e => (kind === 'all' || e.k === kind) && (q ? e.x.includes(q) || (e.title || '').includes(q) : e.day === day));
    const old = [...list.children];
    const put = () => { list.innerHTML = shown.length ? shown.slice(0, 40).map(row).join('') : `<div class="xw-none">${LEAF.svg('soft5', { size: 24, w: 22, vo: .3 })}</div>`;
      [...list.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(260, i * 36), easing: EASE.out, fill: 'backwards' })); };
    if (first || !old.length) return put();
    Promise.all(old.map((c, i) => c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 150, delay: i * 12, fill: 'forwards' }).finished)).then(put);
  }
  list.addEventListener('click', e => { const it = e.target.closest('.xw-e'); if (!it) return; const was = it.classList.contains('open'); haptic('light');
    const x = it.querySelector('.xw-x'); const h0 = it.offsetHeight; it.classList.toggle('open', !was); const h1 = it.offsetHeight;
    it.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 380, easing: EASE.out }); });
  let tq = 0;
  inp.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { q = inp.value.trim(); box.classList.toggle('searching', !!q); paint(); }, 160); });
  load();
})();

/* ================= 记忆：一块地的剖面 =================
   最上面是空气（潜在：还没落地的叶子在飘），往下是土层：短期是刚落的一层，长期压实了，核心里压着一枚叶子化石，
   最底下是校准——量地的基准面，上面一排刻度。记忆就是这么一层层沉下去的。
   点一层：进那一层。按住一层不动：一根取芯的竖线从地面往下钻，钻到底开始取芯——左右划念到哪条（左新右旧），
   上下挪换层，松手停在那条；点下面那段字进去。
   右边一列是能去的地方，各贴着它那一层：待你点头（飘在空中等落地的两片）、工作本、通话、我是谁（化石）、校准提议。 */
if (XON('mem')) (function () {
  const pg = document.getElementById('p-mem'); if (!pg) return;
  pg.classList.add('xin-mem');
  const LAB = { L3: '核心', L2: '长期', L1: '短期', manual: '校准', latent: '潜在' };
  const tile = s => pg.querySelector(`.tile[data-sub="${s}"]`);
  const box = document.createElement('div'); box.className = 'xm';
  box.innerHTML = `<div class="xm-n"><b id="xm-total"></b><span id="xm-today"></span></div><div class="xm-stage" data-native-glass="xin-sheet"></div>
    <div class="xm-read xin-tap"><div class="xm-k"><span>&nbsp;</span><em></em></div><p class="xm-x">&nbsp;</p></div>`;
  const h2 = pg.querySelector(':scope > h2'); (h2 || pg.firstChild).after(box);
  const $ = s => box.querySelector(s);
  const syncN = () => { $('#xm-total').textContent = (document.getElementById('memtotal') || {}).textContent || ''; $('#xm-today').textContent = (document.getElementById('memtoday') || {}).textContent || ''; };
  syncN(); ['memtotal', 'memtoday'].forEach(id => { const e = document.getElementById(id); e && new MutationObserver(syncN).observe(e, { childList: true, characterData: true, subtree: true }); });

  const MEM = {};
  const roK = $('.xm-k span'), roI = $('.xm-k em'), roX = $('.xm-x');
  let lastRead = '', curK = 'L1', curI = 0;
  // 中文字体按字切片加载：先把要显示的字都拉下来再露出来，免得先冒出默认字体再换
  const FONTS = ['400 16px "LXGW WenKai"', '400 16px "Noto Serif SC"', '600 15px "Noto Serif SC"', '500 13.5px "Noto Serif SC"', '500 11px "JetBrains Mono"'];
  const fontsFor = txt => Promise.race([Promise.all(FONTS.map(f => document.fonts.load(f, txt).catch(() => {}))), U.wait(1200)]);
  let swapA = null;
  const putX = (x, fast) => {
    if (swapA) { swapA.cancel(); swapA = null; }
    if (fast || RM()) { roX.textContent = x; return; }
    const inn = () => { roX.textContent = x; roX.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE.out }); };
    if (!roX.textContent.trim()) return inn();
    const a = swapA = roX.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-4px)' }], { duration: 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.onfinish = () => { if (swapA !== a) return; swapA = null; a.cancel(); inn(); };
  };
  const read = (lk, i, fast) => { const arr = MEM[lk] || []; if (!arr.length) { roK.textContent = LAB[lk]; roI.textContent = '0'; putX(' ', true); lastRead = ''; curK = lk; return; }
    i = U.clamp(i, 0, arr.length - 1); curK = lk; curI = i; const it = arr[i], key = lk + ':' + it.id; if (key === lastRead) return; lastRead = key;
    roK.textContent = `${LAB[lk]} · ${String(it.day || '').slice(5).replace('-', '·')}`; roI.textContent = `${String(i + 1).padStart(String(arr.length).length, '0')} / ${arr.length}`;
    putX(it.content, fast); };
  $('.xm-read').addEventListener('click', () => openLayer(curK));

  async function build() {
    const ov = await call('memOverview', { fallback: { layers: [] } });
    const cnt = {}; (ov.layers || []).forEach(l => cnt[l.key] = l.count);
    const [lat, a, b, c, m, ap, pr] = await Promise.all([call('latent'), call('memLayer', { path: 'L2' }), call('memLayer', { path: 'L3' }), call('memLayer', { path: 'L1' }), call('memLayer', { path: 'manual' }), call('approvals'), call('proposals')]);
    MEM.latent = (lat && lat.items || []).map(x => ({ id: 'z' + x.id, day: '2026-' + String(x.t || '').slice(0, 5), content: x.content })); cnt.latent = MEM.latent.length;
    MEM.L2 = (a && a.items) || []; MEM.L3 = (b && b.items) || []; MEM.L1 = (c && c.items) || []; MEM.manual = (m && m.items) || [];
    ['L1', 'L2', 'L3', 'manual'].forEach(k => { if (!cnt[k]) cnt[k] = MEM[k].length; });
    const pend = ((ap && ap.pending) || []).length, prc = ((pr && pr.items) || []).length;
    const all = ['L1', 'L2', 'L3', 'manual', 'latent'].map(k => (MEM[k] || []).map(x => x.content || '').join('')).join('') + '潜在短期长期核心校准待你点头工作本通话我是谁校准提议·0123456789/›';
    await fontsFor(all);
    ARGS = [cnt, pend, prc]; strata(cnt, pend, prc);
    read('L1', 0);
  }

  /* ---------- 剖面 ---------- */
  function strata(cnt, pend, prc) {
    const st = $('.xm-stage'); st.innerHTML = '';
    const W = Math.round(st.clientWidth || 393), tb = document.querySelector('.tabbar'), avail = (tb ? tb.getBoundingClientRect().top : innerHeight) - st.getBoundingClientRect().top - 128,
      H = Math.round(U.clamp(avail > 200 ? avail : 400, 380, 540)), AIR = 92, NX = Math.ceil(W / 7);
    const B = [
      { k: 'latent', n: '潜在', air: 1 },
      { k: 'L1', n: '短期', lines: 9, amp: 6.5 },
      { k: 'L2', n: '长期', lines: 8, amp: 4.6 },
      { k: 'L3', n: '核心', lines: 6, amp: 3.2 },
      { k: 'manual', n: '校准', lines: 3, amp: 2.2 },
    ];
    const CO = [['记忆审批', '待你点头', 0, pend], ['工作本', '工作本', 1], ['通话记录', '通话记录', 2], ['大脑 · 人设', '大脑 · 人设', 3], ['校准提议', '校准提议', 4, prc]];
    let rs = 11; const R = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    B.forEach((b, i) => { b.ph = [R() * 6.28, R() * 6.28, R() * 6.28]; b.wob = Array.from({ length: b.lines || 0 }, () => [R() * 6.28, .5 + R() * .7]);
      b.S = new U.Spring(1, 150, .82); b.w = .8 + Math.log10((cnt[b.k] || 0) + 1); });
    const leafD = { palm7: LEAF.toPath(LEAF.outline('palm7', 120)), acer5: LEAF.toPath(LEAF.outline('acer5', 120)), soft5: LEAF.toPath(LEAF.outline('soft5', 120)) };
    const veinD = n => LEAF.veins(n).map(v => `M0 0Q${v[2].toFixed(2)} ${v[3].toFixed(2)} ${v[4].toFixed(2)} ${v[5].toFixed(2)}`).join('') + LEAF.side(n).map(v => `M${v[0].toFixed(2)} ${v[1].toFixed(2)}L${v[2].toFixed(2)} ${v[3].toFixed(2)}`).join('') + 'M0 0L0 .42';
    const NS = 'http://www.w3.org/2000/svg', el = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'xm-sec'); svg.setAttribute('aria-label', '记忆'); st.appendChild(svg);

    // 层：每层一组（命中区、细线、边界）
    const G = B.map((b, i) => { const g = el('g', { class: 'bd' + (b.air ? ' air' : ''), 'data-b': i }); g.style.setProperty('--i', i);
      b.hit = el('rect', { class: 'hit', x: 0, width: W }, g);
      if (!b.air) { b.top = el('path', { class: 'edge' }, g); b.ls = b.wob.map(() => el('path', { class: 'ln' }, g)); }
      return g; });
    // 地表上的落叶、长期里压扁的叶、核心的化石、校准的刻度、空中的叶
    const surf = Array.from({ length: Math.min(12, 4 + Math.round((cnt.L1 || 0) / 30)) }, (_, i) => ({ x: 30 + R() * (W - 60), r: -50 + R() * 100, s: 10 + R() * 5, c: 'c' + (i % 5), n: R() < .6 ? 'palm7' : 'acer5' }));
    surf.forEach(o => o.e = el('path', { class: 'sl ' + o.c, d: leafD[o.n], 'vector-effect': 'non-scaling-stroke' }, G[1]));
    const flat = Array.from({ length: Math.min(4, 2 + Math.round((cnt.L2 || 0) / 20)) }, () => ({ x: 90 + R() * (W - 220), f: .35 + R() * .3, r: -70 + R() * 140, s: 8 + R() * 3 }));
    flat.forEach(o => o.e = el('path', { class: 'fl', d: leafD.soft5, 'vector-effect': 'non-scaling-stroke' }, G[2]));
    const fos = el('g', { class: 'fos' }, G[3]); el('path', { d: leafD.palm7, 'vector-effect': 'non-scaling-stroke' }, fos); el('path', { class: 'fv', d: veinD('palm7'), 'vector-effect': 'non-scaling-stroke' }, fos);
    const nt = Math.max(5, Math.min(36, cnt.manual || 0)), ticks = el('path', { class: 'tk' }, G[4]);
    // 空气：几缕风（细线顺着流），叶子有远有近、翻着飘（看得见叶脉），手指划过去会被吹开；隔一阵有一片落到地面上（潜在变成记住的）
    const winds = [0, 1, 2].map(k => { const y0 = 20 + k * 21, ph = R() * 6.28, amp = 4 + R() * 4; let d = ''; for (let x = -10; x <= W + 10; x += 8) d += (x < 0 ? 'M' : 'L') + x + ' ' + (y0 + Math.sin(x / W * 6.28 * (1 + k * .4) + ph) * amp).toFixed(1); return el('path', { class: 'wd w' + k, d }, G[0]); });
    const NA = Math.max(4, Math.min(8, cnt.latent || 0));
    const air = Array.from({ length: NA }, (_, i) => { const z = .55 + R() * .45; return { x: 84 + (i + .5) / NA * (W - 210) + (R() - .5) * 26, y: 16 + R() * (AIR - 44), z, r: R() * 360, vr: (R() - .5) * 16, s: (9 + R() * 5) * z, p: R() * 6.28, fw: .5 + R() * .7, n: ['acer5', 'soft5', 'palm7'][i % 3], ox: 0, oy: 0, vx: 0, vy: 0, fall: 0 }; });
    air.forEach(o => { o.e = el('g', { class: 'ag' }, G[0]); o.e.style.opacity = (.4 + o.z * .55).toFixed(2); el('path', { class: 'al', d: leafD[o.n], 'vector-effect': 'non-scaling-stroke' }, o.e); el('path', { class: 'av', d: veinD(o.n), 'vector-effect': 'non-scaling-stroke' }, o.e); });
    let nextFall = 6 + R() * 4, gust = null;
    const wait = Array.from({ length: Math.min(pend || 0, 4) }, (_, i) => ({ x: W - 46 - i * 26, s: 10.5, p: i * 1.7 }));
    wait.forEach(o => { o.th = el('path', { class: 'wt' }, G[0]); o.e = el('path', { class: 'wl', d: leafD.acer5, 'vector-effect': 'non-scaling-stroke' }, G[0]); });
    // 取芯线
    const core = el('g', { class: 'core' }); const cl = el('line', { y1: AIR - 10, y2: H }, core), cm = el('line', { class: 'cm' }, core), ct = el('text', { class: 'ct', 'text-anchor': 'middle' }, core);
    // 左：层名；右：能去的地方
    const LB = B.map((b, i) => { const g = el('g', { class: 'lb', 'data-b': i }); const t = el('text', { x: 16 }, g); t.innerHTML = `<tspan class="ln2">${b.n}</tspan><tspan class="lc" dx="6">${cnt[b.k] || 0}</tspan>`; return g; });
    const CB = CO.map(([s, n, bi, c]) => { const g = el('g', { class: 'co', 'data-t': s, 'data-b': bi, role: 'button', tabindex: 0 }); el('rect', { class: 'cohit', x: W - 120, y: -19, width: 118, height: 28 }, g); const t = el('text', { x: W - 16, 'text-anchor': 'end' }, g);
      t.innerHTML = `<tspan class="cn">${n}</tspan>${c ? `<tspan class="cc" dx="5">${c}</tspan>` : ''}<tspan class="ca" dx="5">›</tspan>`; return g; });

    let sel = 1, pressed = -1, T = 0, tops = [], stop = null, scrub = null, pre = null, coreA = new U.Spring(0, 200, .9), dirty = true;
    const amp = (b, x) => b.amp * (Math.sin(x / W * 6.28 * 1.1 + b.ph[0]) + .45 * Math.sin(x / W * 6.28 * 2.3 + b.ph[1]) + .2 * Math.sin(x / W * 6.28 * 4.7 + b.ph[2]));
    const yAt = (i, x) => i >= B.length ? H + 4 : tops[i] + amp(B[i], x);
    function layout() {
      const ws = B.slice(1).map(b => b.w * b.S.x), sum = ws.reduce((a, b) => a + b, 0), Gd = H - AIR - 6;
      tops = [0, AIR]; ws.forEach((w, j) => tops.push(tops[j + 1] + w / sum * Gd));
    }
    const line = f => { let d = ''; for (let k = 0; k <= NX; k++) { const x = Math.min(W, k * 7); d += (k ? 'L' : 'M') + x + ' ' + f(x).toFixed(1); } return d; };
    function paintStrata() {
      layout();
      B.forEach((b, i) => {
        const y0 = i ? tops[i] - b.amp : 0, y1 = i + 1 < B.length ? tops[i + 1] : H;
        b.hit.setAttribute('y', y0); b.hit.setAttribute('height', Math.max(1, y1 - y0));
        if (b.air) return;
        b.top.setAttribute('d', line(x => yAt(i, x)));
        b.ls.forEach((p, m) => { const f = (m + 1) / (b.lines + 1), [wp, wa] = b.wob[m];
          p.setAttribute('d', line(x => yAt(i, x) * (1 - f) + yAt(i + 1, x) * f + Math.sin(x * .045 + wp) * wa)); });
      });
      surf.forEach(o => o.e.setAttribute('transform', `translate(${o.x} ${(yAt(1, o.x) - o.s * .22).toFixed(1)}) rotate(${o.r}) scale(${o.s} ${o.s * .55})`));
      flat.forEach(o => { const y = yAt(2, o.x) * (1 - o.f) + yAt(3, o.x) * o.f; o.e.setAttribute('transform', `translate(${o.x} ${(y + o.s * .3).toFixed(1)}) rotate(${o.r}) scale(${o.s})`); });
      { const fx = W * .6, fy = (yAt(3, fx) + yAt(4, fx)) / 2 + 6, fs = U.clamp((tops[4] - tops[3]) * .62, 20, 34); fos.setAttribute('transform', `translate(${fx} ${fy.toFixed(1)}) rotate(-14) scale(${fs.toFixed(1)})`); }
      { let d = ''; const x0 = W * .2, x1 = W * .94; for (let k = 0; k < nt; k++) { const x = x0 + (x1 - x0) * k / (nt - 1), y = yAt(4, x); d += `M${x.toFixed(1)} ${(y + 1.5).toFixed(1)}v${k % 5 ? 5 : 10}`; } ticks.setAttribute('d', d); }
      LB.forEach((g, i) => { const y = i ? (tops[i] + (i + 1 < B.length ? tops[i + 1] : H)) / 2 + 5 : 30; g.setAttribute('transform', `translate(0 ${y.toFixed(1)})`); g.classList.toggle('on', i === sel); });
      CB.forEach((g, j) => { const i = CO[j][2], y = i ? (tops[i] + (i + 1 < B.length ? tops[i + 1] : H)) / 2 + 5 : 30; g.setAttribute('transform', `translate(0 ${y.toFixed(1)})`); });
      G.forEach((g, i) => g.classList.toggle('on', i === sel));
    }
    let DT = 1 / 60;
    function paint(t) {
      const sy = x => yAt(1, x);
      air.forEach(o => {
        // 被手指吹：弹簧拉回原位
        if (gust) { const gx = o.x + o.ox - gust.x, gy = o.y + o.oy - gust.y, D = Math.hypot(gx, gy); if (D < 60) { const k = (60 - D) / 60 * 900 * (gust.v || 1); o.vx += gx / (D + 1) * k * DT; o.vy += gy / (D + 1) * k * DT * .6; } }
        o.vx += -o.ox * 30 * DT; o.vy += -o.oy * 30 * DT; o.vx *= Math.pow(.04, DT); o.vy *= Math.pow(.04, DT); o.ox += o.vx * DT; o.oy += o.vy * DT;
        let x = o.x + Math.sin(t * .23 + o.p) * 14 * o.z + o.ox, y = o.y + Math.sin(t * .41 + o.p * 2) * 5 + o.oy, a = 1, r = o.r + t * o.vr;
        if (o.fall) { const f = U.clamp((t - o.fall) / 3.2, 0, 1), e = f * f * (3 - 2 * f), gy0 = sy(x) - o.s * .3;
          y = y + (gy0 - y) * e; x += Math.sin(f * 7) * 10 * (1 - f); r = o.r + Math.sin(f * 9) * 40;
          a = f < .82 ? 1 : 1 - (f - .82) / .18; if (f >= 1) { o.fall = 0; o.back = t; } }
        if (o.back) { const b = U.clamp((t - o.back) / 1.2, 0, 1); a = b; if (b >= 1) o.back = 0; }
        const fl = Math.cos(t * o.fw + o.p);                         // 翻面：横向缩放过零就是叶子侧过去了
        o.e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${(o.s * (.18 + .82 * Math.abs(fl)) * Math.sign(fl || 1)).toFixed(2)} ${o.s.toFixed(2)})`);
        o.e.style.opacity = ((.4 + o.z * .55) * a).toFixed(2);
      });
      if (!RM() && t > nextFall) { const c = air.filter(o => !o.fall && !o.back); if (c.length) c[(Math.random() * c.length) | 0].fall = t; nextFall = t + 7 + Math.random() * 6; }
      if (gust) { gust.v *= Math.pow(.02, DT); if (gust.v < .02) gust = null; }
      wait.forEach(o => { const y = sy(o.x) - 15 - Math.abs(Math.sin(t * 1.1 + o.p)) * 6, rr = Math.sin(t * .9 + o.p) * 18;
        o.e.setAttribute('transform', `translate(${o.x} ${y.toFixed(1)}) rotate(${rr.toFixed(1)}) scale(${o.s})`);
        o.th.setAttribute('d', `M${(o.x + 4).toFixed(1)} 40C${(o.x + 2).toFixed(1)} ${(40 + (y - 40) * .4).toFixed(1)} ${(o.x + Math.sin(rr / 57) * 6).toFixed(1)} ${(y - 18).toFixed(1)} ${(o.x + Math.sin(rr / 57) * o.s * .9).toFixed(1)} ${(y - o.s * .95).toFixed(1)}`); });
      // 取芯线：按住时从地面往下钻（pre），钻到底就进入取芯，跟着手指走（scrub）
      core.style.opacity = coreA.x.toFixed(3);
      if (scrub) { cl.setAttribute('x1', scrub.x); cl.setAttribute('x2', scrub.x); cl.setAttribute('y2', H);
        const y = sel ? (yAt(sel, scrub.x) + yAt(sel + 1, scrub.x)) / 2 : 40; cm.setAttribute('x1', scrub.x - 7); cm.setAttribute('x2', scrub.x + 7); cm.setAttribute('y1', y); cm.setAttribute('y2', y);
        ct.setAttribute('x', U.clamp(scrub.x, 24, W - 24)); ct.setAttribute('y', AIR - 16); ct.textContent = roI.textContent.replace(/\s/g, ''); }
      else if (pre) { const e = 1 - Math.pow(1 - pre.p, 3); cl.setAttribute('x1', pre.x); cl.setAttribute('x2', pre.x); cl.setAttribute('y2', (AIR - 10 + (H - AIR + 10) * e).toFixed(1)); }
    }
    function frame(dt) {
      if (!pg.classList.contains('on')) { stop = null; return false; }
      if (!RM()) T += dt;
      let mv = dirty; dirty = false; B.forEach(b => { if (!b.S.done()) { b.S.step(dt); mv = true; } }); coreA.step(dt);
      DT = dt || 1 / 60; drillTick(); if (mv) paintStrata(); paint(T);
    }
    const run = () => { if (!stop) stop = U.loop(frame); };
    const targets = () => { B.forEach((b, j) => b.S.t = (j === sel ? 1.75 : 1) + (j === pressed ? .16 : 0)); dirty = true; };
    function select(i, quiet) {
      if (i === sel) return; sel = i; targets(); if (!quiet) haptic('light');
      lastRead = ''; read(B[i].k, scrub ? curI : 0, !!scrub); run();
    }
    const press = i => { if (i === pressed) return; pressed = i; targets(); G.forEach((g, j) => g.classList.toggle('pr', j === i)); LB.forEach((g, j) => g.classList.toggle('pr', j === i)); run(); };
    B.forEach((b, j) => b.S.snap(j === sel ? 1.75 : 1));
    const loc = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    const bandAt = y => { let i = 0; for (let k = 1; k < B.length; k++) if (y >= tops[k] - B[k].amp * .5) i = k; return i; };
    const scrubRead = x => { const arr = MEM[B[sel].k] || []; if (!arr.length) { read(B[sel].k, 0, true); return; }
      const i = Math.floor(U.clamp((x - 6) / (W - 12), 0, .9999) * arr.length);
      if (i !== curI || lastRead.indexOf(B[sel].k + ':') !== 0) { read(B[sel].k, i, true); if (window.huanTick && arr.length < 80) window.huanTick('light'); } };
    // 点一下 = 进那一层；按住不动 = 一根取芯线从地面钻下去，钻到底开始取芯：左右划念那层的每一条（左新右旧），上下挪换层，松手停在那条；点下面那段字进去
    const LP0 = 150, LP = 440; let d = null;
    const unpre = () => { if (!pre) return; coreA.t = 0; const p0 = pre; setTimeout(() => { if (pre === p0) { pre = null; core.classList.remove('pre'); } }, 420); };
    function drillTick() {
      if (!d || d.drill || d.moved || d.co) return;
      const el = performance.now() - d.t; if (el < LP0) return;
      if (!pre) { core.classList.add('pre'); coreA.snap(1); }
      pre = { x: d.x, p: U.clamp((el - LP0) / (LP - LP0), 0, 1) };
      if (el >= LP) { d.drill = true; pre = null; core.classList.remove('pre'); scrub = { x: d.x }; press(-1); select(d.b, true); haptic('medium'); scrubRead(d.x); try { svg.setPointerCapture(d.id); } catch (er) {} }
    }
    svg.addEventListener('contextmenu', e => e.preventDefault());
    svg.addEventListener('touchmove', e => { if (d && d.drill && e.cancelable) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointerdown', e => { if (e.button > 0) return; const p = loc(e), co = e.target.closest('.co');
      d = { x: p.x, y: p.y, t: performance.now(), id: e.pointerId, moved: false, drill: false, co, b: co ? -1 : bandAt(p.y) };
      if (!co) press(d.b); run(); });
    svg.addEventListener('pointermove', e => {
      { const p0 = loc(e); if (p0.y < AIR + 10) { gust = { x: p0.x, y: p0.y, v: 1 }; run(); } }
      if (!d) return; const p = loc(e);
      if (!d.drill) { if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) > 9) { d.moved = true; press(-1); unpre(); } return; }
      scrub.x = U.clamp(p.x, 2, W - 2); const bi = bandAt(p.y); if (bi !== sel) select(bi);
      scrubRead(scrub.x);
    });
    const end = () => {
      if (!d) return; const D = d; d = null; press(-1);
      if (D.drill) { coreA.t = 0; setTimeout(() => { if (!d || !d.drill) scrub = null; }, 500); return; }
      unpre();
      if (D.moved) return;
      if (D.co) { haptic('light'); lastTap = { el: D.co, at: performance.now() }; const t = tile(D.co.dataset.t); t && t.click(); return; }
      const i = D.b; select(i, true); haptic('light'); lastTap = { el: B[i].hit, at: performance.now() };
      setTimeout(() => { lastTap = { el: B[i].hit, at: performance.now() }; openLayer(B[i].k); }, 120);
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', () => { if (!d) return; const D = d; d = null; press(-1); if (D.drill) { coreA.t = 0; setTimeout(() => { if (!d || !d.drill) scrub = null; }, 500); } else unpre(); });
    svg.addEventListener('keydown', e => { const g = e.target.closest('.co'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const t = tile(g.dataset.t); t && t.click(); } });

    // 进来：一层层浮上来；今天新落的几片从上面飘下来
    function enter() {
      if (RM()) return;
      G.concat(LB, CB).forEach(g => g.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 640, delay: 60 + (+g.dataset.b || 0) * 70, easing: EASE.out, fill: 'backwards' }));
      const n = Math.min(4, parseInt(($('#xm-today').textContent || '').replace(/\D/g, '')) || 0);
      surf.slice(0, n).forEach((o, k) => { const x0 = o.x + 40 - k * 25; o.e.animate([{ transform: `translate(${x0}px, -20px) rotate(${o.r + 160}deg) scale(${o.s}, ${o.s})`, opacity: 0 }, { opacity: 1, offset: .2 },
        { transform: `translate(${o.x}px, ${yAt(1, o.x) - o.s * .22}px) rotate(${o.r}deg) scale(${o.s}, ${o.s * .55})` }], { duration: 1600 + k * 240, delay: 380 + k * 180, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards', composite: 'replace' }); });
    }
    paintStrata(); paint(0); run(); enter();
    SEC = { run, enter, W };
  }
  let SEC = null, wasOn = pg.classList.contains('on'), ARGS = null;
  new MutationObserver(() => { const on = pg.classList.contains('on'); if (on && SEC) { SEC.run(); if (!wasOn) SEC.enter(); } wasOn = on; }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(() => { const w = Math.round($('.xm-stage').clientWidth); if (SEC && ARGS && w && Math.abs(w - SEC.W) > 2) strata(...ARGS); }).observe($('.xm-stage'));
  function openLayer(lk) {
    if (lk === 'latent') { const t = tile('潜在记忆'); t && t.click(); return; }
    const t = tile('分层浏览'); if (!t) return; const el = lastTap; t.click(); lastTap = el;
    setTimeout(() => { const c = document.querySelector(`#layerchips .chip[data-f="${LAB[lk]}"]`); c && !c.classList.contains('on') && c.click(); }, 60);
  }
  build();
})();

if (XON('layer')) (function () {
  /* ---------- 分层那一页：能搜；每天折起来只露今天；每条能改、删、升一层、降一层 ---------- */
  const lp = document.getElementById('layerpage'), ll = document.getElementById('layerlist');
  if (!lp || !ll) return;
  const chips = document.getElementById('layerchips');
  const sb = document.createElement('label'); sb.className = 'xin-search';
  sb.innerHTML = `<svg viewBox="0 0 24 24" class="xi2"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input type="search" placeholder="搜这一层" aria-label="搜这一层">`;
  chips.after(sb);
  const si = sb.querySelector('input');
  const UPDOWN = ['核心', '长期', '短期'];
  const curLayer = () => (chips.querySelector('.chip.on') || {}).dataset ? chips.querySelector('.chip.on').dataset.f : '短期';
  function decorate() {
    ll.querySelectorAll('.dday').forEach((dd, i) => {
      if (dd.dataset.xin) return; dd.dataset.xin = 1;
      const n = dd.querySelectorAll('.dit').length, dt = dd.querySelector('.dt');
      if (dt) { const c = document.createElement('em'); c.className = 'xin-dn'; c.textContent = n; dt.appendChild(c); dt.classList.add('xin-dt'); }
      if (i > 0) dd.classList.add('xin-fold');
    });
    ll.querySelectorAll('.dit').forEach(it => { if (it.dataset.xin) return; it.dataset.xin = 1;
      const L = curLayer(), i = UPDOWN.indexOf(L);
      const acts = document.createElement('div'); acts.className = 'xin-acts';
      acts.innerHTML = `<button data-a="edit">改</button>${i > 0 ? `<button data-a="up">升到${UPDOWN[i - 1]}</button>` : ''}${i >= 0 && i < 2 ? `<button data-a="down">降到${UPDOWN[i + 1]}</button>` : ''}<button data-a="del" class="del">删</button>`;
      it.appendChild(acts); });
    filter();
  }
  function filter() {
    const q = si.value.trim();
    ll.querySelectorAll('.dday').forEach(dd => { let any = 0; dd.querySelectorAll('.dit').forEach(it => { const hit = !q || it.textContent.includes(q); it.hidden = !hit; if (hit) any++; }); dd.hidden = !any; dd.classList.toggle('xin-q', !!q); });
  }
  new MutationObserver(decorate).observe(ll, { childList: true });
  si.addEventListener('input', filter);
  ll.addEventListener('click', e => {
    const dt = e.target.closest('.xin-dt');
    if (dt) { const dd = dt.closest('.dday'); const h0 = dd.offsetHeight; dd.classList.toggle('xin-fold'); const h1 = dd.offsetHeight; dd.animate([{ height: h0 + 'px', overflow: 'hidden' }, { height: h1 + 'px', overflow: 'hidden' }], { duration: 380, easing: EASE.out }); haptic('light'); return; }
    const b = e.target.closest('.xin-acts button'); if (!b) return;
    e.stopPropagation(); const it = b.closest('.dit'), tx = it.querySelector('.tx'), a = b.dataset.a; haptic('light');
    /* 后端：cc 接这四个 —— PATCH /api/memory/<id> {content} · {layer: L1|L2|L3} · DELETE /api/memory/<id>（id 按 memLayer 里的 content 对回去） */
    if (a === 'edit') {
      if (it.classList.contains('editing')) return; it.classList.add('editing', 'open'); tx.contentEditable = 'true'; tx.style.maxHeight = 'none'; tx.focus();
      const bar = document.createElement('div'); bar.className = 'xin-acts xin-ed'; bar.innerHTML = '<button data-s="1" class="ok">存</button><button data-s="0">算了</button>'; it.appendChild(bar);
      const old = tx.textContent;
      bar.addEventListener('click', ev => { ev.stopPropagation(); const s = ev.target.closest('button'); if (!s) return; if (s.dataset.s === '0') tx.textContent = old; else (window.toast || console.log)('改好了'); tx.contentEditable = 'false'; it.classList.remove('editing'); bar.remove(); });
      return;
    }
    if (a === 'del' && !b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '再点一下删'; setTimeout(() => { b.classList.remove('sure'); b.textContent = '删'; }, 2400); return; }
    const up = a === 'up', h = it.offsetHeight;
    const to = a === 'del' ? null : UPDOWN[UPDOWN.indexOf(curLayer()) + (up ? -1 : 1)];
    it.animate(a === 'del' ? [{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'blur(4px)', transform: 'scale(.96)' }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${up ? -30 : 30}px)` }], { duration: 380, easing: EASE.in, fill: 'forwards' }).finished
      .then(() => it.animate([{ height: h + 'px', marginBottom: getComputedStyle(it).marginBottom }, { height: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 300, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished)
      .then(() => { it.remove(); (window.toast || console.log)(to ? `挪到${to}了` : '删了'); });
  }, true);
})();

/* ================= 工作本：要做的 / 收着的 / 记录 =================
   记录：工作本里记下的 + 聊天里每一轮动过的工具，按天挂在一根脉上；点那一轮的那句话回到聊天里那条。
   要做的：没做完、做完了分开，点叶子就收工（走原来的 POST /api/workbook/<id> {status}）。
   收着的：捡来的仓库、文献、作业，各自分；每条有个状态 —— 还没看 / 看过 / 用了；
           「用了」的那条要记下原创是谁，以后有人问能答得上来。
   ★ 给 cc：后端 workbook 现在没有这三个字段，要加：ref_type(仓库|文献|作业|别的)、ref_status(没看|看过|用了)、credit(原创/出处，一行字)。
     这一版先存在本机 localStorage['xin.wb'] 里，接上以后把 save() 换成 POST /api/workbook/<id> 即可。 */
if (XON('wb')) (function () {
  const pg = document.getElementById('wbpage'); if (!pg) return;
  const wrap = pg.querySelector('.subwrap');
  const KEEP = (() => { try { return JSON.parse(localStorage.getItem('xin.wb') || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem('xin.wb', JSON.stringify(KEEP)); } catch (e) {} };
  const guessType = x => /github\.com|gitlab|gitee|npm|icons|repo/i.test(x.url + x.title) ? '仓库' : /【上学】|作业|报告|homework/i.test(x.title) ? '作业' : x.url ? '文献' : '别的';
  const TYPES = ['仓库', '文献', '作业', '别的'], STS = ['没看', '看过', '用了'];
  pg.classList.add('xin-wb');
  const box = document.createElement('div'); box.className = 'xwb';
  box.innerHTML = `<div class="chips xwb-top"></div><div class="chips chips2 xwb-sub"></div><div class="chips chips2 xwb-st"></div><div class="xwb-list"></div>`;
  wrap.prepend(box);
  const top = box.querySelector('.xwb-top'), sub = box.querySelector('.xwb-sub'), stc = box.querySelector('.xwb-st'), list = box.querySelector('.xwb-list');
  let ALL = [], TURNS = [], tab = '要做的', f1 = '没做完', f2 = '全部';
  const meta = x => KEEP[x.id] || (KEEP[x.id] = { type: x.ref_type || guessType(x), status: x.ref_status || '没看', credit: x.credit || '' });   // (1129) 条目自己带了这三项（后端接上以后、或演示数据）就先用它的
  const chip = (n, c, on) => `<button class="chip${on ? ' on' : ''}" data-f="${n}">${n}${c != null ? `<span class="c">${c}</span>` : ''}</button>`;
  function counts() {
    const todo = ALL.filter(x => x.kind === 'todo' || x.kind === 'idea'), res = ALL.filter(x => x.kind === 'resource'), note = ALL.filter(x => x.kind === 'note');
    return { todo, res, note, recN: note.length + TURNS.length };
  }
  function chipsPaint() {
    const { todo, res, recN } = counts();
    top.innerHTML = chip('要做的', todo.filter(x => x.status !== 'done').length, tab === '要做的') + chip('收着的', res.length, tab === '收着的') + chip('记录', recN, tab === '记录');
    if (tab === '要做的') { sub.innerHTML = chip('没做完', todo.filter(x => x.status !== 'done').length, f1 === '没做完') + chip('做完了', todo.filter(x => x.status === 'done').length, f1 === '做完了'); stc.innerHTML = ''; }
    else if (tab === '收着的') { sub.innerHTML = ['全部'].concat(TYPES).map(t => chip(t, t === '全部' ? res.length : res.filter(x => meta(x).type === t).length, f1 === t)).join('');
      stc.innerHTML = ['全部'].concat(STS).map(t => chip(t, t === '全部' ? null : res.filter(x => meta(x).status === t).length, f2 === t)).join(''); }
    else { sub.innerHTML = ''; stc.innerHTML = ''; }
    sub.hidden = !sub.innerHTML; stc.hidden = !stc.innerHTML;
  }
  function rows() {
    const { todo, res, note } = counts();
    if (tab === '要做的') return todo.filter(x => (f1 === '做完了') === (x.status === 'done')).map(x => `<div class="xwb-r todo${x.status === 'done' ? ' done' : ''}" data-id="${x.id}"><button class="xwb-ck" aria-label="${x.status === 'done' ? '挪回没做完' : '收工'}">${LEAF.svg('acer5', { size: 24, w: 22, vo: .3 })}</button>
      <div class="xwb-b"><b>${U.esc(x.title)}</b>${x.body ? `<p>${U.esc(x.body)}</p>` : ''}<span class="xwb-m">${x.kind === 'idea' ? '想法 · ' : ''}${U.esc(x.t || '')} · ${U.esc(x.created_by || '')}${x.status === 'doing' ? ' · 在做' : ''}</span></div></div>`);
    if (tab === '收着的') return res.filter(x => (f1 === '全部' || meta(x).type === f1) && (f2 === '全部' || meta(x).status === f2)).map(x => { const m = meta(x);
      return `<div class="xwb-r res st-${STS.indexOf(m.status)}" data-id="${x.id}"><div class="xwb-b"><b>${U.esc(x.title)}</b>${x.url ? `<a class="xwb-u" href="${U.esc(x.url)}" target="_blank" rel="noopener">${U.esc(x.url.replace(/^https?:\/\//, '').slice(0, 42))}</a>` : ''}
        <span class="xwb-m">${m.type} · ${U.esc(x.created_by || '')} · ${U.esc(x.t || '')}</span>
        <label class="xwb-cr"${m.status === '用了' ? '' : ' hidden'}><span>原创</span><input value="${U.esc(m.credit)}" placeholder="谁做的 · 哪儿来的" aria-label="原创是谁"></label></div>
        <button class="xwb-st2" aria-label="状态">${m.status}</button></div>`; });
    const h = recDays(note); return h ? [h] : [];
  }
  // 记录：工作本里记下的 + 聊天里每一轮动过的工具，按天排成一根脉（和聊天里那张「做了几件事」是同一套）
  const WK = '日一二三四五六';
  function recDays(note) {
    const ev = note.map(x => ({ d: recTime(x.t), note: x })).concat(TURNS.map(t => ({ d: t.d, turn: t }))).filter(e => e.d).sort((a, b) => b.d - a.d);
    const days = []; ev.forEach(e => { const k = e.d.toDateString(); let g = days[days.length - 1]; if (!g || g.k !== k) days.push(g = { k, d: e.d, ev: [] }); g.ev.push(e); });
    let i = 0;
    return days.map(g => `<section class="xr-day"><h4><b>${g.d.getMonth() + 1} 月 ${g.d.getDate()} 日</b><span>周${WK[g.d.getDay()]}</span></h4>` + g.ev.map(e => e.note
      ? `<div class="xr-list">${recRow({ lab: e.note.title, t: hm(e.d), body: e.note.body, leaf: 'soft5' }, i++)}</div>`
      : `<div class="xr-turn"><button class="xr-say" type="button" data-cid="${e.turn.cid}"><time>${hm(e.d)}</time><span>${U.esc(e.turn.say)}</span><i class="xin-chev"></i></button><div class="xr-list">${e.turn.steps.map(s => recRow(s, i++)).join('')}</div></div>`).join('') + '</section>').join('');
  }
  function toChat(cid) {
    haptic('light');
    [...APP.querySelectorAll('.sub.on')].reverse().forEach(s => { const c = s.querySelector('[data-close]'); c && c.click(); });
    const tb = document.querySelector('.tabbar [data-go="chat"]'); tb && tb.click();
    setTimeout(() => { const m = document.querySelector(`#chatlog [data-cid="${cid}"]`); if (!m) return; m.scrollIntoView({ block: 'center', behavior: 'smooth' });
      m.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 3px color-mix(in srgb, var(--xa) 45%, transparent)', offset: .3 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1600, delay: 350, easing: 'ease-out' }); }, 480);
  }
  function paint(anim) {
    chipsPaint(); const r = rows();
    list.innerHTML = r.length ? r.join('') : `<div class="xw-none">${LEAF.svg('soft5', { size: 24, w: 22, vo: .3 })}</div>`;
    if (anim) [...(tab === '记录' ? list.querySelectorAll('.xr-day h4, .xr-say, .xr') : list.children)].slice(0, 30).forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(240, i * 30), easing: EASE.out, fill: 'backwards' }));
  }
  box.addEventListener('click', async e => {
    const sy = e.target.closest('.xr-say'); if (sy) { toChat(sy.dataset.cid); return; }
    const c = e.target.closest('.chip');
    if (c) { haptic('light'); const p = c.parentElement, v = c.dataset.f;
      if (p === top) { tab = v; f1 = v === '要做的' ? '没做完' : '全部'; f2 = '全部'; } else if (p === sub) f1 = v; else if (p === stc) f2 = v; paint(true); return; }
    const ck = e.target.closest('.xwb-ck');
    if (ck) { const r = ck.closest('.xwb-r'), id = r.dataset.id, x = ALL.find(y => String(y.id) === id), to = x.status === 'done' ? 'inbox' : 'done'; haptic('medium');
      r.classList.toggle('done', to === 'done'); ck.firstElementChild.animate([{ transform: 'rotate(0) scale(1)' }, { transform: `rotate(${to === 'done' ? 220 : -220}deg) scale(1.35)` }, { transform: `rotate(${to === 'done' ? 360 : -360}deg) scale(1)` }], { duration: 620, easing: EASE.out });
      const ok = await call('workbook', { path: '/' + id, method: 'POST', body: { status: to }, fallback: null });
      if (ok !== null) x.status = to;
      setTimeout(() => { const h = r.offsetHeight; r.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px' }], { duration: 360, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished.then(() => paint()); }, 520);
      return; }
    const s = e.target.closest('.xwb-st2');
    if (s) { const r = s.closest('.xwb-r'), m = KEEP[r.dataset.id]; m.status = STS[(STS.indexOf(m.status) + 1) % 3]; save(); haptic('light');
      s.textContent = m.status; r.className = `xwb-r res st-${STS.indexOf(m.status)}`;
      s.animate([{ transform: 'scale(.85)' }, { transform: 'none' }], { duration: 380, easing: EASE.pop });
      const cr = r.querySelector('.xwb-cr'); const open = m.status === '用了';
      if (open && cr.hidden) { cr.hidden = false; cr.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE.out }); setTimeout(() => cr.querySelector('input').focus(), 200); } else if (!open) cr.hidden = true;
      chipsPaint(); }
  });
  box.addEventListener('input', e => { const i = e.target.closest('.xwb-cr input'); if (!i) return; KEEP[i.closest('.xwb-r').dataset.id].credit = i.value; save(); });
  const say1 = c => String(c || '').split('|||')[0].replace(/\[[^\]]*\]/g, '').replace(/^▎[^\n]*\n?/, '').trim().slice(0, 40) || '…';
  async function load() {
    const [d, h] = await Promise.all([call('workbook', { fallback: { items: [] } }), call('hist', { query: { who: 'klen', limit: 80, after: 0 }, fallback: { items: [] } })]);
    ALL = d.items || [];
    TURNS = ((h && h.items) || []).filter(m => m.role !== 'user' && m.tools_json).map(m => { let t = m.tools_json; if (typeof t === 'string') { try { t = JSON.parse(t); } catch (e) { t = null; } }
      return t && t.length ? { cid: m.id, d: recTime(m.ts), say: say1(m.content), steps: t.map(x => ({ lab: recLab(x && x.name || x), key: recKey(x && x.name || x), in: x && x.in ? String(x.in).slice(0, 200) : '', out: x && x.out ? String(x.out).slice(0, 300) : '' })) } : null; }).filter(Boolean);
    paint(true);
  }
  let wasOn = false; new MutationObserver(() => { const on = pg.classList.contains('on'); if (on && !wasOn) { if (window.__xwbWant) { tab = window.__xwbWant; f1 = '全部'; f2 = '全部'; window.__xwbWant = null; } load(); } wasOn = on; }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  load();
})();

/* ================= 一起看书：书封一样大、排成书架；点一本，目录从它底下长出来 =================
   连环自己的书 = 三列同比例（2:3）的书封：书名竖排、作者在下角、底边一根进度——你读到哪是一段实线，小枫读到哪挂一片小叶子。
   点书封：这本抬起来，别的淡下去，目录在这一排底下长出来（一条条落下），顶上有个小尖对着这本；再点一下 / 点别的书，先收回去再换。
   划过线的书、共读里的书单：同一套进度线，去掉泡泡卡和胶囊。 */
if (XON('book')) (function () {
  const pg = document.getElementById('bookpage'), list = document.getElementById('booklist'), chaps = document.getElementById('chaplist');
  if (!pg || !list || !chaps) return;
  pg.classList.add('xin-book');
  const QF = LEAF.svg('acer5', { size: 24, w: 11, vo: .25 });
  const KS = [16, 30, 9, 24, 40, 12, 20, 34];
  // 每次她重画书单，就把每本书换成书封
  function deco() {
    [...list.querySelectorAll('.bookrow:not([data-xb])')].forEach((row, i) => {
      row.setAttribute('data-xb', '1');
      const c = row.querySelector('.bookcard'), p = c && c.querySelector('.pg'); if (!c) return;
      c.style.setProperty('--k', KS[i % KS.length] + '%');
      const m = ((p && p.textContent) || '').match(/你\s*(\d+)\D+?(\d+)\D+?(\d+)/);
      const tot = m ? Math.max(1, +m[3]) : 1, me = m ? +m[1] : 0, qf = m ? +m[2] : 0;
      c.style.setProperty('--me', U.clamp(me / tot, 0, 1)); c.style.setProperty('--qf', U.clamp(qf / tot, 0, 1));
      const bar = document.createElement('span'); bar.className = 'xb-bar'; bar.innerHTML = `<i class="xb-me"></i><i class="xb-qf">${QF}</i>`;
      c.append(bar);
      const meta = document.createElement('div'); meta.className = 'xb-meta';
      meta.innerHTML = m ? `<span class="xb-n"><b>你 ${me}</b><i>小枫 ${qf}</i><em>/ ${tot}</em></span>` : '';
      const cur = row.querySelector('.bkcur'); if (cur) meta.append(cur);
      row.append(meta);
    });
    const r = openRow(); if (r) { mark(r); notch(r); }
  }
  new MutationObserver(deco).observe(list, { childList: true });

  // 当前这本做成顶上那一行：书名 + 进共读
  const go = document.getElementById('lhentry');
  if (go && !go.querySelector('.xb-go')) { const s = document.createElement('span'); s.className = 'xb-go'; go.append(s); }
  const syncGo = () => { const s = go && go.querySelector('.xb-go'); if (!s) return; const b = list.querySelector('.bookcard.cur b'); s.innerHTML = `<b>${U.esc(b ? b.textContent : '一起看书')}</b><i>共读</i><i class="xin-chev"></i>`; };
  new MutationObserver(syncGo).observe(list, { childList: true }); syncGo();

  /* ---------- 展开 / 收起 ---------- */
  const openRow = () => chaps.parentElement === list && chaps.childElementCount ? chaps.previousElementSibling : null;
  let pass = false, anim = null, wasEmpty = true;
  function notch(row) {
    const c = row && row.querySelector('.bookcard'); if (!c) return;
    const a = list.getBoundingClientRect(), r = c.getBoundingClientRect();
    chaps.style.setProperty('--nx', (r.left - a.left + r.width / 2) + 'px');
  }
  function mark(row) { list.querySelectorAll('.bookrow').forEach(r => r.classList.toggle('xb-on', r === row)); list.classList.toggle('xb-has', !!row); }
  function grow(fromH) {
    if (RM()) return; if (anim) anim.cancel();
    const to = chaps.scrollHeight;
    chaps.style.overflow = 'hidden';
    anim = chaps.animate([{ height: fromH + 'px' }, { height: to + 'px' }], { duration: fromH ? 380 : 480, easing: EASE.out });
    anim.onfinish = () => { chaps.style.overflow = ''; anim = null; };
    [...chaps.querySelectorAll('.chap')].slice(0, 24).forEach((k, j) => k.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 60 + j * 28, easing: EASE.out, fill: 'backwards' }));
  }
  function shrink(done) {
    const row = openRow(); if (!row || RM()) { done(); return; }
    if (anim) anim.cancel();
    const h = chaps.getBoundingClientRect().height; chaps.style.overflow = 'hidden';
    [...chaps.children].slice(0, 16).forEach(k => k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
    anim = chaps.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    mark(null);
    anim.onfinish = () => { anim = null; done(); requestAnimationFrame(() => { chaps.getAnimations().forEach(x => x.cancel()); chaps.style.overflow = ''; }); };
  }
  let lastH = 0;
  new MutationObserver(() => {
    const row = openRow();
    if (!row) { wasEmpty = true; mark(null); lastH = 0; return; }
    mark(row); notch(row);
    const fromH = wasEmpty ? 0 : lastH; wasEmpty = false;
    grow(fromH); lastH = chaps.scrollHeight;
  }).observe(chaps, { childList: true });
  // 收：点开着的那本 / 点「收起目录」/ 开着时点了别的书 —— 先收回去，再让原来的代码接着做
  function intercept(e) {
    if (pass) return;
    const row = openRow(); if (!row) return;
    const fold = e.target.closest('.chapfold'), card = e.target.closest('#booklist .bookcard');
    if (!fold && !card) return;
    e.stopImmediatePropagation(); e.preventDefault(); haptic('light');
    const t = fold || card;
    shrink(() => { pass = true; try { t.click(); } finally { pass = false; } });
  }
  list.addEventListener('click', intercept, true);
  chaps.addEventListener('click', intercept, true);
  addEventListener('resize', () => { const r = openRow(); r && notch(r); });
  deco();
})();

/* ================= 玩具厅：一池水，玩具是漂在上面的叶子 =================
   跟开屏那片水接上。手指划水起涟漪，涟漪把叶子推开；红叶是给你做的，青叶是枫庐里的。
   点一片它从水里浮起来、转正，底下冒出名字和「玩」；再点（或点「玩」）就是原来那个入口（原来的 <a> 照点，后端不动）。
   玩具多了：叶子按格子撒开，池子跟着变长，往下滑就是。 */
if (XON('toys')) (function () {
  const pg = document.getElementById('playspage'); if (!pg) return;
  const wrap = pg.querySelector('.subwrap'), src = document.getElementById('playslist'); if (!wrap || !src) return;
  pg.classList.add('xin-toys');
  const ART = { '小螃蟹': 'crab', '搓云': 'cloud', '捡贝壳': 'shell', '猜数字': 'guess', '掷骰子': 'dice', '扔硬币': 'coin', '敲钟': 'bell', '小灯': 'lamp', '潮汐表': 'tide' };
  const st = document.createElement('div'); st.className = 'xt-stage';
  st.innerHTML = `<canvas class="xt-water" aria-hidden="true"></canvas><div class="xt-leaves"></div><div class="xt-info" hidden><div><b></b><span></span></div><button class="xt-go">玩</button></div>`;
  wrap.prepend(st);
  const cv = st.querySelector('canvas'), g = cv.getContext('2d'), info = st.querySelector('.xt-info'), lv = st.querySelector('.xt-leaves');
  let L = [], A, B, img, GW, GH, CELL = 4, stop = null, sel = -1, t = 0, H = 700;
  function build() {
    const groups = [...src.querySelectorAll('.toys')];
    const toys = []; groups.forEach((gr, gi) => gr.querySelectorAll('a.toy').forEach(a => toys.push({ a, n: (a.querySelector('b') || a).textContent.trim(), him: gi > 0 })));
    if (!toys.length) return;
    const W = wrap.clientWidth || 393, rows = Math.ceil(toys.length / 3);
    H = Math.max(wrap.clientHeight - 20, 160 + rows * 150); st.style.height = H + 'px';
    GW = Math.round(W / CELL); GH = Math.round(H / CELL); cv.width = GW; cv.height = GH; A = new Float32Array(GW * GH); B = new Float32Array(GW * GH); img = g.createImageData(GW, GH);
    lv.innerHTML = toys.map((y, i) => `<button class="xt-l${y.him ? ' him' : ''}" data-i="${i}" aria-label="${U.esc(y.n)}"><span class="xt-rot"><span class="xt-leaf">${LEAF.svg(y.him ? 'palm7' : 'acer5', { size: 24, w: 62, vo: .4 })}</span>${ART[y.n] ? `<span class="xt-art">${toySVG(ART[y.n], 28, { ink: '#fff', a: '#fff', b: '#fff', c: '#fff', gold: '#fff', hi: 'rgba(255,255,255,.5)', paper: 'rgba(255,255,255,.2)' })}</span>` : ''}</span><b>${U.esc(y.n)}</b></button>`).join('');
    L = [...lv.children].map((el, i) => ({ el, rot: el.querySelector('.xt-rot'), toy: toys[i], x: 72 + (i % 3) * ((W - 144) / 2) + (Math.random() - .5) * 40, y: 110 + ((i / 3) | 0) * 150 + (Math.random() - .5) * 40, vx: 0, vy: 0, r: Math.random() * 360, vr: (Math.random() - .5) * 8, lift: new U.Spring(0, 170, .7) }));
  }
  const drop = (x, y, s = 60) => { const gx = (x / CELL) | 0, gy = (y / CELL) | 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = gx + i, Y = gy + j; if (X > 0 && Y > 0 && X < GW - 1 && Y < GH - 1) A[Y * GW + X] += s * Math.exp(-(i * i + j * j) / 2); } };
  const night = () => { const r = document.documentElement; return r.dataset.theme === 'dark' || (r.dataset.skin === 'liquid' && r.getAttribute('data-glasstone') !== 'light'); };
  function frame(dt) {
    if (!pg.classList.contains('on') && !pg.classList.contains('xin-out')) { stop = null; return false; }
    t += dt; if (Math.random() < dt * .7) drop(Math.random() * GW * CELL, Math.random() * H, 16);
    for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const k = y * GW + x; B[k] = ((A[k - 1] + A[k + 1] + A[k - GW] + A[k + GW]) * .5 - B[k]) * .985; }
    const tmp = A; A = B; B = tmp; const D = img.data, nt = night();
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const k = y * GW + x, l = U.clamp(((A[k + 1] || 0) - (A[k - 1] || 0)) * .9 - ((A[k + GW] || 0) - (A[k - GW] || 0)) * 1.2, -40, 40), v = y / GH, i = k * 4;
      if (nt) { D[i] = 16 + l * .6; D[i + 1] = 28 + l * .8 + v * 8; D[i + 2] = 34 + l + v * 10; } else { D[i] = 214 - v * 26 + l * 1.4; D[i + 1] = 226 - v * 20 + l * 1.4; D[i + 2] = 222 - v * 14 + l * 1.3; } D[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    const W = GW * CELL;
    L.forEach((p, i) => { const gx = U.clamp((p.x / CELL) | 0, 1, GW - 2), gy = U.clamp((p.y / CELL) | 0, 1, GH - 2), k = gy * GW + gx, sx = A[k + 1] - A[k - 1], sy = A[k + GW] - A[k - GW];
      if (i !== sel) { p.vx += (-sx * 2.2 + Math.sin(t * .3 + i) * 2) * dt; p.vy += (-sy * 2.2 + Math.cos(t * .23 + i * 2) * 2) * dt; }
      p.vx *= Math.pow(.6, dt); p.vy *= Math.pow(.6, dt); p.x += p.vx * dt * 10; p.y += p.vy * dt * 10; p.r += (p.vr + sx * .3) * dt;
      if (p.x < 40) p.vx += 30 * dt; if (p.x > W - 40) p.vx -= 30 * dt; if (p.y < 60) p.vy += 30 * dt; if (p.y > H - 80) p.vy -= 30 * dt;
      p.lift.step(dt); const lf = p.lift.x;
      p.el.style.transform = `translate(${p.x - 31}px,${p.y - 31}px) scale(${(1 + A[k] * .002) * (1 + lf * .35)})`; p.rot.style.transform = `rotate(${p.r * (1 - lf)}deg)`; p.el.style.setProperty('--lf', lf); });
  }
  const run = () => { if (stop || !L.length) return; stop = U.loop(frame); };
  let d = null; const loc = e => { const r = st.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  st.addEventListener('pointerdown', e => { const p = loc(e); d = { leaf: e.target.closest('.xt-l'), x: p.x, y: p.y, moved: false }; if (!d.leaf && !e.target.closest('.xt-info')) drop(p.x, p.y, 90); });
  st.addEventListener('pointermove', e => { if (!d || d.leaf) return; const p = loc(e); if (Math.hypot(p.x - d.x, p.y - d.y) > 8) { d.moved = true; drop(p.x, p.y, 26); d.x = p.x; d.y = p.y; } });
  st.addEventListener('pointerup', e => { const D = d; d = null; if (e.target.closest('.xt-info')) return; if (!D || !D.leaf) { if (D && !D.moved) unpick(); return; } pick(+D.leaf.dataset.i); });
  function pick(i) {
    const p = L[i]; if (sel === i) return go(p);
    unpick(); sel = i; p.lift.t = 1; p.el.classList.add('up'); drop(p.x, p.y, 120); haptic('medium');
    info.hidden = false; info.querySelector('b').textContent = p.toy.n; info.querySelector('span').textContent = '';
    info.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE.pop });
    info.querySelector('.xt-go').onclick = () => go(p);
  }
  function go(p) { openToy(p.toy.a.getAttribute('href'), p.el.querySelector('.xt-leaf'), p.toy.n); }
  function unpick() { if (sel < 0) return; const p = L[sel]; p.lift.t = 0; p.el.classList.remove('up'); drop(p.x, p.y, 70); sel = -1; info.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(() => info.hidden = true); }
  new MutationObserver(() => { build(); if (pg.classList.contains('on')) run(); }).observe(src, { childList: true });
  new MutationObserver(() => { if (pg.classList.contains('on')) { if (!L.length) build(); run(); } }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  build();
})();

/* 玩具打开：不再弹新窗口（侧边栏里也开不了），在家里浮一层，从点的那片叶子里长出来 */
function openToy(href, origin, name) {
  const ov = document.createElement('div'); ov.className = 'xt-play';
  ov.innerHTML = `<div class="xt-pt"><button class="xt-back" aria-label="返回"><i class="xin-chev"></i></button><b>${U.esc(name || '')}</b><span></span></div><iframe title="${U.esc(name || '玩具')}" src="${U.esc(href)}"></iframe>`;
  APP.appendChild(ov); haptic('medium');
  const r = origin && origin.isConnected ? relRect(origin) : null;
  if (r && !RM()) ov.animate([{ clipPath: `inset(${r.y}px ${r.W - r.x - r.w}px ${r.H - r.y - r.h}px ${r.x}px round 30px)` }, { clipPath: 'inset(0px round 0px)' }], { duration: 560, easing: EASE.page });
  const close = () => { const rr = origin && visibleIn(origin) ? relRect(origin) : null;
    (rr && !RM() ? ov.animate([{ clipPath: 'inset(0px round 0px)' }, { clipPath: `inset(${rr.y}px ${rr.W - rr.x - rr.w}px ${rr.H - rr.y - rr.h}px ${rr.x}px round 30px)` }], { duration: 420, easing: EASE.page }) : ov.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 320, easing: EASE.out })).finished.then(() => ov.remove()); };
  ov.querySelector('.xt-back').onclick = close;
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.toy[target="_blank"], a[href*="play/"][target="_blank"]'); if (!a) return;
  e.preventDefault(); e.stopPropagation(); openToy(a.getAttribute('href'), a, (a.querySelector('b') || a).textContent.trim());
}, true);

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
    if (XV.base === 'glass' && NEWGL()) { if (window.__xgSetWall) window.__xgSetWall((xinTone() === 'light' ? u.light : (u.dark || u.light)) || './huan/wall2.png'); return; }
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

/* ================= 三杠：左边一根枝，右边一页 =================
   左边一根竖着的枝，六个节：聊天 / 记事 / 记忆 / 书房 / 玩 / 设置（竖排字）；选中的那个节上长出一片红叶，
   换组的时候叶子顺着枝滑过去。右边是这一组的东西，两列，像一页目录；换组时整页翻过来。
   默认停在你现在那个底栏的组。按钮还是原来那些按钮（挪了位置、改了短名），点了走原来的逻辑。 */
/* (1129 小枫) app 里玻璃皮下三杠是壳画的原生玻璃：nativedrawer.js 只读 .dbody 第一层的分组和各项，新家一挪进折叠组，壳就只剩「搜全部」
   （她 11-29 截图：三杠空了）。那时候新家不动三杠，原样留给壳；浏览器、装到主屏的、纸皮、她在美化里把抽屉换成网页的，照旧是折叠组。 */
const NATIVE_DR = (() => { try { const w = window.webkit && window.webkit.messageHandlers; return !!(w && w.huandrawer) && localStorage.getItem('huan.nativedrawer') !== '0' && XV.base === 'glass'; } catch (e) { return false; } })();
if (XON('drawer') && !NATIVE_DR) (function () {
  const DR = document.getElementById('drawer'); if (!DR) return;
  const body = DR.querySelector('.dbody'); if (!body) return;
  const items = [...body.querySelectorAll('.ditem')];
  const pick = (how, v, nm) => {
    if (how === 'newsub') { let b = items.find(x => x.dataset.sub === v); if (b) return b; b = document.createElement('button'); b.className = 'ditem'; b.type = 'button'; b.dataset.sub = v; b.textContent = nm || v; body.appendChild(b); items.push(b); return b; }
    if (how === 'new') how = 'open';
    const b = items.find(b => (how === 'sub' && b.dataset.sub === v) || (how === 'open' && b.dataset.open === v) || (how === 'act' && b.dataset.act === v) || (how === 'id' && b.id === v));
    if (b || how !== 'open' || !document.getElementById(v)) return b;
    // 原来三杠里没有入口的页（代码架、健康、日历……）补一颗按钮，点了走原来的 data-open
    const nb = document.createElement('button'); nb.className = 'ditem'; nb.type = 'button'; nb.dataset.open = v; nb.textContent = v; body.appendChild(nb); items.push(nb); return nb; };
  // 跟别的项点进去是同一页的，不再单列（热力图 = 聊天记录；在读 = 一起看书；共读对话、共读笔记 = 我俩的笔记）
  const DROP = new Set(['聊天热力图', '在读', '共读对话', '共读笔记']);
  const G = [
    { n: '聊天', tab: 'chat', l: [['sub', '聊天记录'], ['sub', '收藏'], ['sub', '新开一段'], ['act', 'call', '打电话'], ['open', 'callspage', '通话记录'], ['open', 'qqpage', 'QQ · 在岗吗'], ['sub', 'QQ换新段', 'QQ 换新段'], ['open', 'botpage', '机器人'], ['open', 'touchpage', '摸摸'], ['sub', '另一间'], ['sub', '另一间足迹', '另一间记录'], ['sub', '小房间'], ['sub', '小房间足迹']] },   /* (1129 小枫) 线上叫「小房间」「小房间足迹」（预览去敏才换成「另一间」），两种都认；线上的名字照她原来的不改 */
    { n: '记事', tab: 'write', l: [['sub', '信'], ['sub', '小枫日记'], ['sub', '你的日记'], ['sub', '碎碎念'], ['sub', '空间'], ['sub', '时间线'], ['open', 'foodpage', '吃过的'], ['open', 'moodpage', '我的心情'], ['open', 'benzipage', '我们的本子']] },
    { n: '记忆', tab: 'mem', l: [['sub', '分层', '分层浏览'], ['sub', '潜在记忆'], ['sub', '记忆审批', '待你点头'], ['sub', '校准提议'], ['sub', '大脑', '大脑 · 人设'], ['sub', '工作本'], ['sub', '总览', '记忆总览']] },
    { n: '书房', tab: 'room', l: [['sub', '书架', '一起看书'], ['sub', '批注', '我俩的笔记'], ['open', 'toolpage', '代码架']] },
    { n: '主页', tab: 'home', l: [['newsub', '健康'], ['open', 'calpage', '日历'], ['open', 'tripspage', '出门走走'], ['newsub', '我此刻在哪'], ['newsub', '一起听'], ['open', 'sortpage', '排一排主页']] },
    { n: '玩', tab: null, l: [['sub', '玩具厅'], ['sub', '相册'], ['open', 'fishpage', '鱼篓'], ['sub', '想念骰子'], ['open', 'memepage', '梗库'], ['sub', '颜文字'], ['sub', '今天外面']] },
    { n: '设置', tab: null, l: [['id', 'dset', '设置'], ['open', 'beautypage', '美化'], ['newsub', '选模型', '模型 · 状态'], ['newsub', '钱包'], ['id', 'rfshall', '刷新全家']] },
  ];
  if (XV.drawer === 'fold') {
  /* 分组折叠：聊天 / 记事 / 记忆 / 书房 / 玩 / 设置 六组，一次只开一组，打开时自动展开你现在那个底栏的组 */
  DR.classList.add('xd', 'xd-fold');
  const used = new Set(), wrap = document.createElement('div'); wrap.className = 'xd-gs';
  G.forEach(g => {
    const el = document.createElement('div'); el.className = 'xd-g'; el.dataset.tab = g.tab || '';
    el.innerHTML = `<button class="xd-h" type="button"><b>${g.n}</b><span class="xd-n"></span><i class="xin-chev"></i></button><div class="xd-b"><div class="xd-in"></div></div>`;
    const inn = el.querySelector('.xd-in'); let n = 0;
    g.l.forEach(([how, v, name]) => { const b = pick(how, v, name); if (!b || used.has(b)) return; used.add(b);
      if (name) { const sm = b.querySelector('small'); [...b.childNodes].forEach(c => { if (c.nodeType === 3) c.remove(); }); b.insertBefore(document.createTextNode(name), sm || null); }
      inn.appendChild(b); if (b.style.display !== 'none' && !b.hidden) n++; });
    el.querySelector('.xd-n').textContent = n;
    wrap.appendChild(el);
  });
  items.forEach(b => { if (DROP.has(b.dataset.sub)) b.hidden = true; });
  const rest = items.filter(b => !used.has(b) && !DROP.has(b.dataset.sub) && b.style.display !== 'none' && !b.hidden);
  if (rest.length) { const el = document.createElement('div'); el.className = 'xd-g'; el.innerHTML = `<button class="xd-h" type="button"><b>别的</b><span class="xd-n">${rest.length}</span><i class="xin-chev"></i></button><div class="xd-b"><div class="xd-in"></div></div>`; rest.forEach(b => el.querySelector('.xd-in').appendChild(b)); wrap.appendChild(el); }
  body.querySelectorAll('.dgroup').forEach(d => d.style.display = 'none');
  const search = body.querySelector('.dsearch'); (search ? search.after(wrap) : body.prepend(wrap));
  const groups = [...wrap.querySelectorAll('.xd-g')];
  const setOpen = (g, anim) => groups.forEach(x => {
    if (x === g) x.classList.toggle('open'); else x.classList.remove('open');
    if (anim && x === g && x.classList.contains('open') && !RM()) [...x.querySelectorAll('.ditem')].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 60 + i * 28, easing: EASE.out, fill: 'backwards' })); });
  wrap.addEventListener('click', e => { const h = e.target.closest('.xd-h'); if (h) { haptic('light'); setOpen(h.parentElement, true); return; }
    const b = e.target.closest('.ditem'); if (b) { wrap.querySelectorAll('.ditem.xd-cur').forEach(x => x.classList.remove('xd-cur')); b.classList.add('xd-cur'); } });
  new MutationObserver(() => {
    if (!DR.classList.contains('on')) return;
    const t = (document.querySelector('.tabbar .on') || {}).dataset; const tab = t && t.go;
    const g = groups.find(x => x.dataset.tab === tab) || groups[0];
    if (!wrap.querySelector('.xd-g.open')) setOpen(g, false);
    if (!RM()) groups.forEach((x, i) => x.firstElementChild.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 80 + i * 40, easing: EASE.out, fill: 'backwards' }));
  }).observe(DR, { attributes: true, attributeFilter: ['class'] });
    return;
  }
  DR.classList.add('xd');
  const used = new Set(), packs = [];
  G.forEach(g => { const bs = []; g.l.forEach(([how, v, name]) => { const b = pick(how, v, name); if (!b || used.has(b)) return; used.add(b);
      if (name) { const sm = b.querySelector('small'); [...b.childNodes].forEach(c => { if (c.nodeType === 3) c.remove(); }); b.insertBefore(document.createTextNode(name), sm || null); }
      bs.push(b); }); packs.push({ n: g.n, tab: g.tab, bs }); });
  items.forEach(b => { if (DROP.has(b.dataset.sub)) b.hidden = true; });
  const rest = items.filter(b => !used.has(b) && !DROP.has(b.dataset.sub) && b.style.display !== 'none' && !b.hidden);
  if (rest.length) packs.push({ n: '别的', tab: null, bs: rest });
  body.querySelectorAll('.dgroup').forEach(d => d.style.display = 'none');
  const wrap = document.createElement('div'); wrap.className = 'xd2';
  wrap.innerHTML = `<div class="xd-rail"><svg class="xd-stem" aria-hidden="true"><path/></svg><span class="xd-mark" aria-hidden="true">${LEAF.svg('acer5', { size: 24, w: 26, vo: .45 })}</span>
      ${packs.map((p, i) => `<button class="xd-r" type="button" data-g="${i}"><b>${p.n}</b></button>`).join('')}</div>
    <div class="xd-pages">${packs.map((p, i) => `<section class="xd-pg" data-g="${i}" hidden><h3><b>${p.n}</b><i>${String(p.bs.filter(b => b.style.display !== 'none' && !b.hidden).length).padStart(2, '0')}</i></h3><div class="xd-grid"></div></section>`).join('')}</div>`;
  packs.forEach((p, i) => { const gr = wrap.querySelector(`.xd-pg[data-g="${i}"] .xd-grid`); p.bs.forEach(b => gr.appendChild(b)); });
  const search = body.querySelector('.dsearch'); (search ? search.after(wrap) : body.prepend(wrap));
  const rail = wrap.querySelector('.xd-rail'), rs = [...wrap.querySelectorAll('.xd-r')], pgs = [...wrap.querySelectorAll('.xd-pg')], mark = wrap.querySelector('.xd-mark'), stem = wrap.querySelector('.xd-stem');
  let cur = -1;
  function drawStem() { const h = rail.clientHeight, w = 52, cx = 15; stem.setAttribute('viewBox', `0 0 ${w} ${h}`); stem.style.height = h + 'px';
    let d = `M${cx + 2} -4C${cx - 4} ${h * .3} ${cx + 5} ${h * .62} ${cx - 1} ${h + 4}`;
    rs.forEach((r, i) => { const y = r.offsetTop + r.offsetHeight / 2; d += `M${cx} ${y + 10}q6 -3 9 -13`; });
    stem.querySelector('path').setAttribute('d', d); }
  function show(i, anim) {
    if (i === cur || !pgs[i]) return; const dir = i > cur ? 1 : -1, old = pgs[cur]; cur = i;
    rs.forEach((r, k) => r.classList.toggle('on', k === i));
    const r = rs[i]; mark.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2 - 13}px) rotate(${i % 2 ? -24 : 24}deg)`;
    const nw = pgs[i]; nw.hidden = false;
    if (old && old !== nw) { if (anim && !RM()) old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-dir * 18}px)` }], { duration: 200, easing: EASE.in || 'ease-in' }).finished.then(() => { if (pgs[cur] !== old) old.hidden = true; }); else old.hidden = true; }
    if (anim && !RM()) { nw.querySelector('h3').animate([{ opacity: 0, transform: `translateY(${dir * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 90, easing: EASE.out, fill: 'backwards' });
      [...nw.querySelectorAll('.ditem')].forEach((b, k) => b.animate([{ opacity: 0, transform: `translateY(${dir * 16}px)` }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 140 + k * 26, easing: EASE.out, fill: 'backwards' })); }
  }
  rail.addEventListener('click', e => { const r = e.target.closest('.xd-r'); if (!r) return; haptic('light'); show(+r.dataset.g, true); });
  wrap.addEventListener('click', e => { const b = e.target.closest('.ditem'); if (b) { wrap.querySelectorAll('.ditem.xd-cur').forEach(x => x.classList.remove('xd-cur')); b.classList.add('xd-cur'); } });
  new MutationObserver(() => {
    if (!DR.classList.contains('on')) return;
    const t = (document.querySelector('.tabbar .on') || {}).dataset, tab = t && t.go;
    const gi = Math.max(0, packs.findIndex(p => p.tab === tab));
    requestAnimationFrame(() => { drawStem(); if (cur < 0) show(gi, false); else if (cur !== gi) show(gi, true); else { const r = rs[cur]; mark.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2 - 13}px) rotate(${cur % 2 ? -24 : 24}deg)`; }
      if (!RM()) { rs.forEach((r, k) => r.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + k * 40, easing: EASE.out, fill: 'backwards' }));
        stem.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, easing: EASE.out }); } });
  }).observe(DR, { attributes: true, attributeFilter: ['class'] });
})();

/* ================= 长按：消息不动，菜单找地方 =================
   原来：下面放不下菜单，就把整条消息往上顶。现在：消息待在原地，
   下面放得下放下面，放不下放上面；上下都不够，就放空多的那边，菜单自己里面滑。
   文字消息（lift-js 的 #liftwrap）和语音（VoiceNote 的 .vn-menu）都这样。 */
if (XON('lift')) (function () {
  const log = document.getElementById('chatlog'); if (!log) return;
  const ceil = () => { const t = document.querySelector('#app > .top'); return t ? t.getBoundingClientRect().bottom + 8 : 60; };
  const floor = () => { let y = innerHeight - 10;
    ['#composer', '.tabbar'].forEach(s => { const e = document.querySelector(s); if (!e) return; const r = e.getBoundingClientRect(); if (r.height && r.top > innerHeight * .45) y = Math.min(y, r.top - 10); });
    const a = APP.getBoundingClientRect(); return Math.min(y, a.bottom - 10); };

  /* ---- 语音 ---- */
  function placeVN(vn) {
    if (typeof nativeMenu === 'function' && nativeMenu()) return;
    const msg = vn.closest('.msg'), menu = vn.querySelector('.vn-menu'), tog = vn.querySelector('.vn-cap2'), row = vn.querySelector('.vn-row');
    if (!menu || !row || !msg) return;
    msg.style.transition = 'none'; msg.style.transform = '';              // 不顶
    menu.style.maxHeight = ''; menu.style.overflowY = '';
    const vr = vn.getBoundingClientRect(), rr = row.getBoundingClientRect(), G = 10;
    if (menu.classList.contains('xin-2col')) menu.classList.remove('xin-2col');
    const th = tog && !tog.hidden ? tog.offsetHeight + 12 : 0, T = ceil(), B = floor();
    const below = B - rr.bottom - G, above = rr.top - th - G - T;
    let mh = menu.scrollHeight, up = false, cap = 0;
    if (mh > below && mh > above) { menu.classList.add('xin-2col'); mh = menu.scrollHeight; }   // 上下都不够：排成两列
    if (mh <= below) up = false; else if (mh <= above) up = true; else { up = above > below; cap = Math.max(132, up ? above : below); }
    const h = cap ? Math.min(mh, cap) : mh;
    menu.style.top = Math.round(up ? rr.top - vr.top - th - G - h : rr.bottom - vr.top + G) + 'px';
    if (cap) { menu.style.maxHeight = cap + 'px'; menu.style.overflowY = 'auto'; }
    menu.style.transformOrigin = up ? '24px 100%' : '24px 0';
    menu.classList.toggle('xin-up', up);
  }
  new MutationObserver(ms => ms.forEach(m => { const vn = m.target; if (vn.classList && vn.classList.contains('vn') && vn.classList.contains('menuon')) placeVN(vn); }))
    .observe(log, { subtree: true, attributes: true, attributeFilter: ['class'] });

  /* ---- 文字 ---- */
  const pm = document.getElementById('popmenu');
  const nativeMenu = () => ['data-nativemenu', 'data-nativebed'].some(a => document.documentElement.hasAttribute(a));   // app 里原生菜单开着：位置交给它
  function placeLift(wrap) {
    if (nativeMenu()) return;
    const c = wrap.querySelector('.lclone'), rb = wrap.querySelector('.lreact'); if (!c || !rb || !pm) return;
    const pr = APP.getBoundingClientRect(), G = 10;
    pm.style.maxHeight = ''; pm.style.overflowY = ''; if (pm.classList.contains('xin-2col')) pm.classList.remove('xin-2col');
    const top = parseFloat(c.style.top) || 0, h = c.offsetHeight, RH = rb.offsetHeight || 62;
    const T = ceil() - pr.top, B = floor() - pr.top;
    // 消息原地；只有螃蟹那一排在上面挤不下、或者消息本身被底栏挡住，才挪最少的那一点
    const want = Math.min(Math.max(top, T + RH + G), Math.max(T + RH + G, B - h));
    const below = B - (want + h + G), above = (want - G - RH - G) - T;
    let mh = pm.scrollHeight, up = false, cap = 0;
    if (mh > below && mh > above) { pm.classList.add('xin-2col'); mh = pm.scrollHeight;     // 上下都不够：排成两列
      const L = parseFloat(c.style.left) || 0, cw = parseFloat(c.style.width) || c.offsetWidth, mw = pm.offsetWidth, Wd = pr.width, me = c.classList.contains('me');
      pm.style.left = Math.round(U.clamp(me ? L + cw - mw : L, 8, Wd - mw - 8)) + 'px'; }
    if (mh <= below) up = false; else if (mh <= above) up = true; else { up = above > below; cap = Math.max(140, up ? above : below); }
    const hh = cap ? Math.min(mh, cap) : mh;
    c.style.setProperty('--dy', Math.round(want - top) + 'px');
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    rb._top = Math.round(want - G - RH); rb.style.top = rb._top + 'px';
    pm.style.top = Math.round(up ? want - G - RH - G - hh : want + h + G) + 'px';
    if (cap) { pm.style.maxHeight = cap + 'px'; pm.style.overflowY = 'auto'; }
    const po = (pm.style.getPropertyValue('--po') || '22px 0').split(' ')[0];
    pm.style.setProperty('--po', po + ' ' + (up ? '100%' : '0'));
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.id === 'liftwrap') placeLift(n); }))).observe(APP, { childList: true });
  if (pm) new MutationObserver(() => { if (!pm.classList.contains('on') && (pm.style.maxHeight || pm.classList.contains('xin-2col'))) { pm.style.maxHeight = ''; pm.style.overflowY = ''; if (pm.classList.contains('xin-2col')) pm.classList.remove('xin-2col'); } }).observe(pm, { attributes: true, attributeFilter: ['class'] });
})();

/* ================= 摊平：二级页里一层套一层的卡片、套着框的输入框、英文小标 =================
   卡片：去底、去影、去圆角，靠细线和留白分组；输入框：只留一条底线；
   小标里的英文（BODY · / RIGHT NOW / ENCYCLOPEDIA）拿掉，只剩中文；纯英文的整条藏掉；说明句（lede）藏掉。
   摸摸那页是 iframe，同样的规矩塞进去。主页、书房、吃过的、本子不动。 */
if (XON('flat')) (function () {
  const EN = /^[A-Za-z][A-Za-z0-9 &'’.\-]*\s*([·•|:：]\s*)?/;
  function strip(root) {
    root.querySelectorAll('.eyebrow:not([data-xf])').forEach(e => {
      e.setAttribute('data-xf', '1');
      const t = e.textContent.trim(); if (!EN.test(t)) return;
      const rest = t.replace(EN, '').trim();
      if (/[一-鿿]/.test(rest)) { if (e.children.length === 0) e.textContent = rest; else { const n = [...e.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (n) n.textContent = n.textContent.replace(EN, ''); } }
      else e.classList.add('xf-gone');
    });
  }
  let q = 0; const soon = () => { if (q) return; q = setTimeout(() => { q = 0; document.querySelectorAll('.sub').forEach(strip); }, 90); };
  const KEEP = new Set(['foodpage', 'foodhist', 'foodshop', 'foodmeal', 'foodcities', 'foodnew', 'bookpage', 'lhpage', 'readpage', 'bnpage', 'journalpage', 'benzipage', 'playspage', 'layerpage', 'wbpage', 'setpage', 'beautypage']);
  document.querySelectorAll('.sub').forEach(s => { if (!KEEP.has(s.id)) s.classList.add('xf'); });
  soon(); new MutationObserver(soon).observe(APP, { childList: true, subtree: true });

  const IFCSS = `.card{background:transparent!important;border:0!important;border-radius:0!important;border-bottom:1px solid var(--line)!important;padding:18px 0 20px!important;margin:0!important;box-shadow:none!important}
    .card:last-child{border-bottom:0!important}.eyebrow{letter-spacing:.04em!important;text-transform:none!important;font-size:12px!important;color:var(--sub)!important}.xf-gone{display:none!important}
    h1{font-size:20px!important}h2{font-size:15.5px!important}body{padding-top:14px!important}`;
  /* iframe 里的页自己有一套颜色，跟不上外面换的皮和重点色：每次把外面的颜色抄进去；玻璃皮下底色透明，让外面那层玻璃透上来 */
  const VARS = ['--ink', '--sub', '--hint', '--line', '--card', '--card2', '--bg'];
  function syncVars(fr) { try { const d = fr.contentDocument; if (!d || !d.documentElement) return; const cs = getComputedStyle(document.documentElement), R = d.documentElement.style, liq = document.documentElement.dataset.skin === 'liquid';
    VARS.forEach(v => { const x = cs.getPropertyValue(v).trim(); if (x) R.setProperty(v, x); });
    const xa = cs.getPropertyValue('--xa').trim() || cs.getPropertyValue('--maple').trim(); R.setProperty('--maple', xa); R.setProperty('--maple-soft', `color-mix(in srgb, ${xa} 18%, transparent)`); R.setProperty('--thread', cs.getPropertyValue('--line').trim());
    R.background = liq ? 'transparent' : ''; if (d.body) d.body.style.background = liq ? 'transparent' : 'var(--bg)'; fr.style.background = liq ? 'transparent' : ''; } catch (e) {} }
  const FR = [];
  function inject(fr) {
    FR.push(fr);
    const go = () => { try { const d = fr.contentDocument; if (!d || !d.head) return; syncVars(fr); if (d.getElementById('xf-css')) return; const s = d.createElement('style'); s.id = 'xf-css'; s.textContent = IFCSS; d.head.appendChild(s);
      strip(d); new MutationObserver(() => strip(d)).observe(d.body, { childList: true, subtree: true }); } catch (e) {} };
    fr.addEventListener('load', go); go();
  }
  new MutationObserver(() => FR.forEach(syncVars)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-theme', 'data-glasstone', 'style'] });
  ['touchframe'].forEach(id => { const f = document.getElementById(id); if (f) inject(f); });
})();

/* (1129 小枫) 三杠「设置」组和设置页最后一行的「版本」入口撤了，面板也撤了（原样在 x-flat.js.bak-before-pin-1129） */

/* 一起听的小唱片：开的时候按「当时」的宽度贴边，之后窗口变宽变窄它不跟，就会卡在框外只露一条边（右上角那块灰的半圆）；
   y 在唱片态也不夹，会压到顶栏上。现在：框一变宽窄、唱片一打开，都重新贴到边上、躲开顶栏和底下的输入框。 */
(function fixMini() {
  const mp = document.querySelector('#app > mini-player'); if (!mp || !mp.state) return;
  const fix = () => { const s = mp.state; if (s.closed || s.mode !== 'cd' || typeof mp._maxX !== 'function') return;
    const x = s.side === 'left' ? mp._minX() : mp._maxX(), y = mp._clampY(s.y);
    if (Math.abs(x - s.x) > .5 || Math.abs(y - s.y) > .5) { s.x = x; s.y = y; mp._save(); mp._render(); } };
  const o = mp.open && mp.open.bind(mp); if (o) mp.open = function () { o(); fix(); };
  new ResizeObserver(() => { clearTimeout(fix.t); fix.t = setTimeout(fix, 120); }).observe(APP);
  setTimeout(fix, 800);
})();

/* ================= glasswork（kubai087/glasswork，MIT）——搬进来，把 export 去掉、各自包一层 =================
   refract.js 改了两处（标着「连环改」）：最多几块做成参数；keep 为负时只画边上那一圈。
   Copyright (c) 2026 Kubai087 · MIT License · https://github.com/kubai087/glasswork（许可全文在 xin/LICENSE-glasswork.txt）
   lens.js：边缘折射（Chromium 用 SVG 位移图放进 backdrop-filter）
   refract.js：同样的折射用 WebGL 画（Safari / iOS / Firefox，PWA 装到手机上走这条）
   adapt.js：读玻璃底下那块壁纸，挑字色、挑浓淡、算最少要多厚字才看得清 */
const GW_LENS = (() => {
/*
 * The rim lens of Lumno's liquid glass, as a standalone module.
 *
 *   import { liquidGlass } from './lens.js';
 *   const lens = liquidGlass(element, { rim: 40, edge: 1.1, power: 2.6, dispersion: 0.15 });
 *   lens.update({ rim: 32 });   // change any option later
 *   lens.destroy();
 *
 * The wallpaper behind a surface's rim bends inward, the way the edge of a
 * thick glass slab refracts, and splits slightly into its colors there. An
 * SVG displacement map drives the bend through `backdrop-filter: url(#…)`,
 * which only Chromium draws; everywhere else nothing happens and the
 * CSS-only glass stays. The element must put `var(--glass-lens,)` last in
 * its backdrop-filter:
 *
 *   backdrop-filter: blur(2px) saturate(180%) var(--glass-lens,);
 *
 * Ported from lumno-extension (src/domain/liquid-glass-lens.ts and
 * src/newtab/dom/liquid-glass.ts). The map is a nine-slice lens: only the
 * rim bends, and a rim depends on the corner's radius and shape and the
 * rim's width alone, so a lens is four corner tiles and four one-pixel edge
 * strips (stretched along the sides) over a flat middle. The tiles are built
 * and decoded once per rim and shared by every surface; a surface that
 * resizes only moves its tiles.
 */

const LENS_DEFAULTS = {
  // The widest the rim gets, in CSS pixels. Small surfaces narrow it to a
  // third and a half of their short side, so they keep a flat middle.
  rim: 40,
  // How far inward the very edge samples the scene, in rim widths.
  edge: 1.1,
  // How fast the bend falls off across the rim: (1 - d / rim) ^ power.
  power: 2.6,
  // Red bends this much further and blue this much less; 0 for one pass.
  dispersion: 0.15,
  // The corner's radius in pixels and its superellipse exponent (2 is a
  // circle, 2^k is CSS superellipse(k)); read from the element when null.
  radius: null,
  corner: null,
  // Turns the lens off without destroying it.
  enabled: true,
  // The custom property the filter goes in.
  property: '--glass-lens',
};

// A circular corner's exponent (CSS corner-shape: round).
const ROUND_CORNER = 2;

// Too small a surface has no flat middle to look through.
const LENS_MIN_PX = 32;

// While the rim keeps changing (a slider being dragged, a window being
// resized), the lens already there bends to the new width and the new
// tiles are built once it has been still this long.
const SETTLE_MS = 140;

const SVG = 'http://www.w3.org/2000/svg';

// Only Chromium draws url() in backdrop-filter. Firefox parses it and draws
// nothing; Safari (and every browser on iOS) draws none of it either.
function isLensSupported() {
  if (typeof CSS === 'undefined' || !CSS.supports?.('backdrop-filter', 'url(#a)')) return false;
  const ua = navigator.userAgent;
  return /Chrome\//.test(ua) && !/Firefox\//.test(ua);
}

// The superellipse exponent of a computed CSS corner-shape. round is a
// circle and squircle is superellipse(2); anything else reads as round.
function cornerExponent(shape) {
  const value = String(shape || '').trim();
  if (value === 'squircle') return 4;
  const match = /^superellipse\(\s*([^)\s]+)\s*\)$/.exec(value);
  const k = match ? Number(match[1]) : Number.NaN;
  return Number.isFinite(k) && k >= 0 ? 2 ** k : ROUND_CORNER;
}

// ---------- The map ----------

// How much of the rim's bend a point keeps, `depth` of the way across it.
function rimStrength(depth, power) {
  return depth >= 1 ? 0 : (1 - Math.max(0, depth)) ** power;
}

// The rim's contours run from the outline (depth 0) to the rim's inner edge
// (depth 1), each the outline inset by that share of the rim. A corner
// tighter than the rim widens its inner contours toward one as wide as the
// rim, so the bend turns the corner smoothly instead of snapping along the
// diagonal (a seam the color split would light).
function contourRadius(depth, radius, bezel) {
  if (radius >= bezel) return radius - depth * bezel;
  return (1 - depth) * (radius + (bezel - radius) * depth * (2 - depth));
}

function isWithinContour(x, y, depth, radius, bezel, corner) {
  const inset = depth * bezel;
  if (x < inset || y < inset) return false;
  const curve = contourRadius(depth, radius, bezel);
  const center = inset + curve;
  if (x >= center || y >= center) return true;
  return ((center - x) / curve) ** corner + ((center - y) / curve) ** corner <= 1;
}

// The inward bend at a point `x` and `y` from a corner's two edges.
function bendNearCorner(x, y, radius, bezel, corner, power) {
  if (isWithinContour(x, y, 1, radius, bezel, corner)) return [0, 0];
  let depth = 0;
  if (isWithinContour(x, y, 0, radius, bezel, corner)) {
    // The contours are nested, so the depth a point lies at is found by halving.
    let low = 0;
    let high = 1;
    // 14 halvings place a point within 1/16000 of the rim: finer than a pixel.
    for (let step = 0; step < 14; step += 1) {
      const middle = (low + high) / 2;
      if (isWithinContour(x, y, middle, radius, bezel, corner)) low = middle;
      else high = middle;
    }
    depth = low;
  }
  const strength = rimStrength(depth, power);
  const curve = contourRadius(depth, radius, bezel);
  const center = depth * bezel + curve;
  if (x < center && y < center && curve > 0) {
    // Across the corner's curve: along its normal.
    const nx = Math.max(0, (center - x) / curve) ** (corner - 1);
    const ny = Math.max(0, (center - y) / curve) ** (corner - 1);
    const length = Math.hypot(nx, ny) || 1;
    return [(nx / length) * strength, (ny / length) * strength];
  }
  return x < y ? [strength, 0] : [0, strength];
}

// Inward offset at a point: unit direction times strength (1 at the rim's
// outer edge, 0 in the flat middle).
function rimDisplacement(x, y, width, height, { bezel, radius, corner = ROUND_CORNER, power = LENS_DEFAULTS.power }) {
  const rim = Math.min(bezel, height / 2, width / 2);
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const [inwardX, inwardY] = bendNearCorner(Math.min(x, width - x), Math.min(y, height - y), r, rim, corner, power);
  if (inwardX === 0 && inwardY === 0) return [0, 0];
  return [x < width / 2 ? inwardX : -inwardX, y < height / 2 ? inwardY : -inwardY];
}

// Where each tile sits on a surface of this size: corners (top left, top
// right, bottom left, bottom right) then edges (top, bottom, left, right).
function lensLayout(width, height, size) {
  const across = Math.max(1, width - size * 2);
  const down = Math.max(1, height - size * 2);
  return [
    [0, 0, size, size],
    [width - size, 0, size, size],
    [0, height - size, size, size],
    [width - size, height - size, size, size],
    [size, 0, across, size],
    [size, height - size, across, size],
    [0, size, size, down],
    [width - size, size, size, down],
  ];
}

// The tiles' pixels, read off a probe surface one pixel wider than two
// tiles. Red is the sideways bend and green the vertical one, 128 none.
function tilePixels(radius, bezel, corner, power) {
  const size = Math.max(1, Math.ceil(Math.max(radius, bezel)));
  const probe = size * 2 + 1;
  const geometry = { bezel, radius, corner, power };
  return {
    size,
    tiles: lensLayout(probe, probe, size).map(([left, top, w, h]) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const [dx, dy] = rimDisplacement(left + x + 0.5, top + y + 0.5, probe, probe, geometry);
          const i = (y * w + x) * 4;
          data[i] = Math.round(128 + dx * 127);
          data[i + 1] = Math.round(128 + dy * 127);
          data[i + 2] = 128;
          data[i + 3] = 255;
        }
      }
      return { width: w, height: h, data };
    }),
  };
}

// Tiles for one rim, as decoded PNG data URLs: a filter whose images are
// still decoding draws without its blur, so no surface points at one early.
const tileCache = new Map();
const TILE_CACHE_MAX = 48;

function lensTiles(radius, bezel, corner, power) {
  const key = `${radius}:${bezel}:${corner.toFixed(3)}:${power.toFixed(3)}`;
  let entry = tileCache.get(key);
  if (entry) {
    // Most recently used last.
    tileCache.delete(key);
    tileCache.set(key, entry);
    return entry;
  }
  const { size, tiles } = tilePixels(radius, bezel, corner, power);
  // Encoded with toBlob, which compresses off the main thread, and kept as
  // object URLs for as long as the page lives (a rim's tiles are small).
  entry = Promise.all(tiles.map((tile) => {
    const canvas = document.createElement('canvas');
    canvas.width = tile.width;
    canvas.height = tile.height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(tile.width, tile.height);
    image.data.set(tile.data);
    context.putImageData(image, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png')).then(async (blob) => {
      const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode().catch(() => {});
      return url;
    });
  })).then((urls) => ({ size, urls }));
  tileCache.set(key, entry);
  while (tileCache.size > TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value);
  return entry;
}

// ---------- The filter ----------

function node(tag, attrs, parent) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  parent?.append(el);
  return el;
}

let filterCount = 0;

// The lens tiles over a flat flood make the map; the backdrop is displaced
// by it once, or once per color channel by its own share of the bend, the
// three added back together (screen on single channels is a sum). Each
// filter gets an <svg> of its own: adding one to an <svg> that holds others
// can make Chrome reload all their images, and a backdrop naming a filter
// whose images are reloading drops its blur.
function buildFilter(width, height, tiles, split) {
  const id = `liquid-glass-lens-${++filterCount}`;
  const host = node('svg', {
    'aria-hidden': 'true', width: 0, height: 0,
    style: 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none',
  });
  const filter = node('filter', {
    id, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: 0, y: 0, width, height,
  }, host);
  node('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' }, filter);
  const rects = lensLayout(width, height, tiles.size);
  const pieces = rects.map(([x, y, w, h], index) => node('feImage', {
    href: tiles.urls[index], preserveAspectRatio: 'none', x, y, width: w, height: h, result: `t${index}`,
  }, filter));
  const merge = node('feMerge', { result: 'map' }, filter);
  node('feMergeNode', { in: 'flat' }, merge);
  rects.forEach((_, index) => node('feMergeNode', { in: `t${index}` }, merge));
  const passes = [];
  const pass = () => {
    passes.push({
      el: node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: 0 }, filter),
    });
  };
  if (split) {
    ['r', 'g', 'b'].forEach((name, channel) => {
      pass();
      // Keeps this channel and alpha: a 1 on the 4x5 matrix's diagonal.
      const keep = Array.from({ length: 20 }, (_, cell) => Number(cell === channel * 6 || cell === 18)).join(' ');
      node('feColorMatrix', { type: 'matrix', values: keep, result: name }, filter);
    });
    node('feBlend', { in: 'r', in2: 'g', mode: 'screen' }, filter);
    node('feBlend', { in2: 'b', mode: 'screen' }, filter);
  } else {
    pass();
  }
  document.body.append(host);
  return { id, host, filter, pieces, passes, tiles };
}

function placeFilter(lens, width, height) {
  lens.filter.setAttribute('width', width);
  lens.filter.setAttribute('height', height);
  lensLayout(width, height, lens.tiles.size).forEach(([x, y, w, h], index) => {
    const piece = lens.pieces[index];
    piece.setAttribute('x', x);
    piece.setAttribute('y', y);
    piece.setAttribute('width', w);
    piece.setAttribute('height', h);
  });
}

// ---------- A surface ----------

/*
 * Gives `el` a rim lens in its --glass-lens property and keeps it fitted as
 * the element resizes. Returns { supported, bezel, update(options),
 * refresh(), destroy() }.
 */
function liquidGlass(el, options = {}) {
  let opts = { ...LENS_DEFAULTS, ...options };
  const supported = isLensSupported();
  let current = null; // { key, lens, width, height }
  let token = 0;
  let frame = 0;
  let lastChange = 0;
  let settle = 0;
  let observer = null;
  const api = {
    supported,
    bezel: 0,
    update(next = {}) {
      opts = { ...opts, ...next };
      schedule();
    },
    refresh: () => schedule(),
    destroy,
  };
  if (!supported) {
    // Nothing to draw: every call is a no-op.
    api.update = () => {};
    api.refresh = () => {};
    api.destroy = () => {};
    return api;
  }

  function clear() {
    token += 1;
    el.style.removeProperty(opts.property);
    current?.lens.host.remove();
    current = null;
  }

  function setScale(lens, bezel) {
    const scale = 2 * opts.edge * bezel;
    const split = lens.passes.length > 1;
    lens.passes.forEach((p, channel) => {
      const share = split ? 1 + (1 - channel) * opts.dispersion : 1;
      p.el.setAttribute('scale', (scale * share).toFixed(1));
    });
  }

  async function fit() {
    frame = 0;
    const width = Math.round(el.offsetWidth);
    const height = Math.round(el.offsetHeight);
    if (!opts.enabled || width < LENS_MIN_PX || height < LENS_MIN_PX) {
      clear();
      return;
    }
    const style = getComputedStyle(el);
    const cssRadius = Number.parseFloat(style.borderTopLeftRadius) || 0;
    const radius = Math.round(Math.min(opts.radius ?? cssRadius, width / 2, height / 2));
    const corner = opts.corner ?? cornerExponent(style.getPropertyValue('corner-top-left-shape'));
    const bezel = Math.round(Math.max(4, Math.min(opts.rim, Math.min(width, height) / 3.5)));
    const split = opts.dispersion > 0;
    const key = `${radius}:${bezel}:${corner.toFixed(3)}:${opts.power.toFixed(3)}:${split}`;
    api.bezel = bezel;
    if (current?.key === key) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      return;
    }
    const now = performance.now();
    const settling = current && now - lastChange < SETTLE_MS;
    lastChange = now;
    if (settling) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      clearTimeout(settle);
      settle = setTimeout(schedule, SETTLE_MS);
      return;
    }
    // New tiles can take a few frames; until then the lens in use covers
    // the new size, so no part of the surface goes without it.
    if (current && (current.width !== width || current.height !== height)) {
      placeFilter(current.lens, width, height);
      current.width = width;
      current.height = height;
      setScale(current.lens, bezel);
    }
    const mine = ++token;
    const tiles = await lensTiles(radius, bezel, corner, opts.power);
    if (mine !== token) return;
    const lens = buildFilter(width, height, tiles, split);
    setScale(lens, bezel);
    const previous = current;
    current = { key, lens, width, height };
    el.style.setProperty(opts.property, `url(#${lens.id})`);
    // Let the new filter draw before the old one goes.
    if (previous) requestAnimationFrame(() => requestAnimationFrame(() => previous.lens.host.remove()));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(fit);
  }

  observer = new ResizeObserver(schedule);
  observer.observe(el);

  function destroy() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    clear();
  }

  schedule();
  return api;
}

  return { liquidGlass, isLensSupported, LENS_DEFAULTS };
})();
const GW_REFRACT = (() => {
/*
 * The glass's backdrop drawn in WebGL, for browsers that can't put an SVG
 * filter in backdrop-filter (Safari and every browser on iOS, Firefox).
 *
 * One canvas lies over the wallpaper and under the glass. It draws the
 * wallpaper again inside each glass surface only, as the material would
 * show it: the rim bending the scene inward (the same curve as lens.js:
 * the edge looks edge x rim x (1 - d / rim) ^ power inward), red bent a
 * little further than blue, then blur, saturation, contrast and
 * brightness. Elsewhere the canvas is clear and the wallpaper shows as it
 * is. The surfaces then draw their tint, rim light and ink over it without
 * a backdrop filter of their own.
 *
 *   const refraction = createRefraction(canvas, { source, surfaces });
 *   refraction.wake();   // something changed: draw for a moment
 *
 * source() returns the wallpaper element to draw (a video, an image or a
 * canvas), whether it moves, and whether something else says when it has
 * a new frame (frame(), for a canvas drawn elsewhere); surfaces() returns,
 * for each glass surface, its box in the canvas's CSS pixels and how to
 * draw it.
 *
 * It draws when the wallpaper has a new frame, so the glass never lags the
 * wallpaper around it: a video's own frames (requestVideoFrameCallback),
 * or frame() for a canvas. For a moment after wake() it draws every
 * display frame, so a dragged surface follows the pointer.
 */

const MAX0 = 8;   // 连环改：块数做成参数（消息要的块多），默认还是 8

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = (MAX) => `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uScale;
uniform vec4 uCover;
uniform int uCount;
uniform vec4 uRect[${MAX}];
uniform vec4 uShape[${MAX}];
uniform vec4 uTone[${MAX}];
uniform vec2 uMore[${MAX}];
out vec4 outColor;

// Signed distance to a rounded box (negative inside).
float box(vec2 p, vec2 hb, float r) {
  vec2 q = abs(p) - hb + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// The wallpaper at a point in CSS pixels, laid out as object-fit: cover.
vec3 scene(vec2 p) {
  return texture(uTex, clamp(p * uCover.xy + uCover.zw, 0.0, 1.0)).rgb;
}

// A small Gaussian blur of the given radius (CSS blur's standard
// deviation), from 12 samples on a spiral.
vec3 blurred(vec2 p, float radius) {
  if (radius < 0.6) return scene(p);
  vec3 sum = scene(p);
  float total = 1.0;
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float d = radius * 2.2 * sqrt((fi + 0.5) / 12.0);
    float a = fi * 2.39996;
    float w = exp(-(d * d) / (2.0 * radius * radius));
    sum += scene(p + vec2(cos(a), sin(a)) * d) * w;
    total += w;
  }
  return sum / total;
}

vec3 saturateBy(vec3 c, float s) {
  return vec3(
    (0.213 + 0.787 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 + 0.285 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 + 0.928 * s) * c.b);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCount) break;
    vec4 rect = uRect[i];
    vec2 hb = rect.zw * 0.5;
    vec2 local = p - rect.xy - hb;
    float radius = min(uShape[i].x, min(hb.x, hb.y));
    float d = box(local, hb, radius);
    if (d > 0.75) continue;
    // Inward, across the rim.
    float e = 0.5;
    vec2 grad = vec2(
      box(local + vec2(e, 0.0), hb, radius) - box(local - vec2(e, 0.0), hb, radius),
      box(local + vec2(0.0, e), hb, radius) - box(local - vec2(0.0, e), hb, radius));
    vec2 inward = -grad / max(length(grad), 1e-5);
    float rim = uShape[i].y;
    float depth = clamp(-d / rim, 0.0, 1.0);
    float amount = uShape[i].z * rim * pow(1.0 - depth, uShape[i].w);
    float split = uMore[i].y;
    vec4 tone = uTone[i];
    vec3 c;
    if (split > 0.0 && amount > 0.01) {
      c.r = blurred(p + inward * amount * (1.0 + split), tone.x).r;
      c.g = blurred(p + inward * amount, tone.x).g;
      c.b = blurred(p + inward * amount * (1.0 - split), tone.x).b;
    } else {
      c = blurred(p + inward * amount, tone.x);
    }
    c = saturateBy(c, tone.y);
    c = (c - 0.5) * tone.z + 0.5;
    c *= tone.w;
    float keep = uMore[i].x;
    c = saturateBy(c, abs(keep));
    float a = clamp(0.5 - d * uScale, 0.0, 1.0);
    // 连环改：keep 为负 = 只画边上那一圈（中间留给页面自己，后面滑过的字照样透出来）
    if (keep < 0.0) a *= 1.0 - smoothstep(0.55, 1.0, depth);
    outColor = vec4(clamp(c, 0.0, 1.0) * a, a);
    return;
  }
  outColor = vec4(0.0);
}`;

// How long a wake keeps drawing every display frame (a glide, a drag).
const AWAKE_MS = 800;

function createRefraction(canvas, { source, surfaces, max = MAX0 }) {
  const MAX = max;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const compile = (type, text) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG(MAX)));
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  const u = {
    res: at('uRes'), scale: at('uScale'), cover: at('uCover'), count: at('uCount'),
    rect: at('uRect'), shape: at('uShape'), tone: at('uTone'), more: at('uMore'),
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const rect = new Float32Array(MAX * 4);
  const shape = new Float32Array(MAX * 4);
  const tone = new Float32Array(MAX * 4);
  const more = new Float32Array(MAX * 2);

  let enabled = false;
  let frame = 0;
  let awakeUntil = 0;
  let hooked = null; // the video whose frames draw the glass
  let uploaded = null; // the still source last uploaded
  let failed = false;

  // A frame of the wallpaper into the texture: every frame for one that
  // moves, once for a still one. A wallpaper from another site without
  // CORS can't be read, and the page falls back to the CSS glass.
  function upload(el, moving) {
    if (!moving && uploaded === el) return true;
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
      uploaded = el;
      return true;
    } catch {
      return false;
    }
  }

  // fresh: the wallpaper has a new frame, so upload it even if it isn't
  // playing (a paused video that was seeked).
  function draw(fresh = false) {
    const { el, moving } = source() || {};
    const width = el && (el.videoWidth || el.naturalWidth || el.width);
    const height = el && (el.videoHeight || el.naturalHeight || el.height);
    const ready = width && height && !(el.readyState !== undefined && el.readyState < 2);
    if (!ready) return;
    if (!upload(el, moving || fresh)) {
      failed = true;
      canvas.dispatchEvent(new Event('refractionfailed'));
      return;
    }
    const scale = Math.min(devicePixelRatio || 1, 2);
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const w = Math.max(1, Math.round(cssWidth * scale));
    const h = Math.max(1, Math.round(cssHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // object-fit: cover, centred.
    const cover = Math.max(cssWidth / width, cssHeight / height);
    const dw = width * cover;
    const dh = height * cover;
    const list = surfaces().slice(0, MAX);
    list.forEach((s, i) => {
      rect.set([s.x, s.y, s.w, s.h], i * 4);
      shape.set([s.radius, s.rim, s.edge, s.power], i * 4);
      tone.set([s.blur, s.saturate, s.contrast, s.brightness], i * 4);
      more.set([s.keep, s.dispersion], i * 2);
    });
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.scale, scale);
    gl.uniform4f(u.cover, 1 / dw, 1 / dh, -(cssWidth - dw) / 2 / dw, -(cssHeight - dh) / 2 / dh);
    gl.uniform1i(u.count, list.length);
    gl.uniform4fv(u.rect, rect);
    gl.uniform4fv(u.shape, shape);
    gl.uniform4fv(u.tone, tone);
    gl.uniform2fv(u.more, more);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Each new frame of a playing video draws the glass, in step with it.
  function hookVideo(video) {
    if (hooked === video || !video.requestVideoFrameCallback) return;
    hooked = video;
    const onFrame = () => {
      if (hooked !== video || !enabled) return;
      draw(true);
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  }

  function loop(now) {
    frame = 0;
    if (!enabled || document.hidden) return;
    const src = source();
    const video = src?.el?.tagName === 'VIDEO' && src.el.requestVideoFrameCallback ? src.el : null;
    if (video) hookVideo(video);
    else hooked = null;
    // Moving wallpapers that say when they have a frame draw then; the rest
    // (a video without frame callbacks) draw on every display frame.
    const timed = Boolean(video) || src?.external;
    const awake = now < awakeUntil;
    if (awake || (src?.moving && !timed)) draw();
    if (awake || (src?.moving && !timed)) frame = requestAnimationFrame(loop);
  }

  function wake() {
    awakeUntil = performance.now() + AWAKE_MS;
    if (!frame && enabled) frame = requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', wake);

  return {
    get failed() {
      return failed;
    },
    setEnabled(on) {
      enabled = on;
      canvas.hidden = !on;
      if (on) {
        failed = false;
        uploaded = null;
        wake();
      }
    },
    // The wallpaper (a canvas drawn elsewhere) has a new frame.
    frame() {
      if (enabled && !document.hidden) draw(true);
    },
    // A new wallpaper: upload it afresh.
    reset() {
      uploaded = null;
      failed = false;
      wake();
    },
    wake,
  };
}

  return { createRefraction };
})();
const GW_ADAPT = (() => {
/*
 * Reading the wallpaper under a glass surface, and what the surface makes
 * of it. Ported from lumno-extension (newtab/wallpaper/wallpaper-adaptive-tone.ts
 * and domain/glass-legibility.ts).
 *
 * - sampler(): draws the wallpaper (an image or a video frame) the way CSS
 *   lays it out with object-fit: cover, small, and samples a 5 x 3 grid of
 *   points under a box, dropping the two darkest and two brightest.
 * - pickInk(): light text over a dark patch, dark text over a light one,
 *   with a band around the line so a surface never flickers at it.
 * - adapt(): how dense the tint should be and how much of the material's
 *   saturation boost to keep.
 * - tintFloor(): the least tint opacity at which the ink keeps 4.5:1 over
 *   the brightest (light ink) or darkest (dark ink) part of the patch.
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (v) => {
  const a = clamp(v, 0, 1);
  return a * a * (3 - 2 * a);
};
const luma = ([r, g, b]) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;
const chroma = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

// The scale the wallpaper is drawn at for sampling: plenty for a 5 x 3 grid
// under each surface, and little to copy back from the GPU.
const SAMPLE_SCALE = 0.125;

const XS = [0.18, 0.34, 0.5, 0.66, 0.82];
const YS = [0.24, 0.5, 0.76];

function sampler() {
  let canvas;
  let context;
  // A canvas that once drew an unreadable (cross-origin) image stays
  // unreadable, so it is replaced.
  const fresh = () => {
    canvas = document.createElement('canvas');
    context = canvas.getContext('2d', { willReadFrequently: true });
  };
  fresh();
  let pixels = null;
  let width = 1;
  let height = 1;

  const at = (x, y) => {
    const i = (clamp(Math.round(y * SAMPLE_SCALE), 0, height - 1) * width + clamp(Math.round(x * SAMPLE_SCALE), 0, width - 1)) * 4;
    return [pixels[i], pixels[i + 1], pixels[i + 2]];
  };

  return {
    // Draws `source` (img, video or canvas) as it covers a stage of this size.
    // Returns false when there is nothing to draw yet.
    capture(source, stageWidth, stageHeight) {
      const sw = source.videoWidth || source.naturalWidth || source.width;
      const sh = source.videoHeight || source.naturalHeight || source.height;
      if (!sw || !sh || (source.readyState !== undefined && source.readyState < 2)) return false;
      width = Math.max(1, Math.round(stageWidth * SAMPLE_SCALE));
      height = Math.max(1, Math.round(stageHeight * SAMPLE_SCALE));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const scale = Math.max(width / sw, height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      try {
        context.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
        pixels = context.getImageData(0, 0, width, height).data;
      } catch {
        // A cross-origin wallpaper can't be read.
        pixels = null;
        fresh();
        return false;
      }
      return true;
    },
    // Forgets the last wallpaper read, when there is none to read.
    clear() {
      pixels = null;
    },
    get ready() {
      return pixels !== null;
    },
    // A box in stage pixels: { x, y, w, h }.
    sample(box) {
      if (!pixels) return null;
      const grid = YS.flatMap((fy) => XS.map((fx) => {
        const color = at(box.x + box.w * fx, box.y + box.h * fy);
        return { color, luminance: luma(color) };
      }));
      const values = [...grid].sort((a, b) => a.luminance - b.luminance);
      const texture = values[values.length - 1].luminance - values[0].luminance;
      const kept = values.slice(2, -2);
      const mean = (pick) => kept.reduce((sum, v) => sum + pick(v), 0) / kept.length;
      return {
        luminance: mean((v) => v.luminance),
        texture,
        color: [0, 1, 2].map((i) => mean((v) => v.color[i])),
      };
    },
  };
}

// Light ink below the threshold. A surface that has an ink keeps it within
// `band` of the line.
function pickInk(luminance, previous, threshold = 0.5, band = 0.05) {
  const shift = previous === 'light' ? band : previous === 'dark' ? -band : 0;
  return luminance < threshold + shift ? 'light' : 'dark';
}

/*
 * density (0 thin, 1 dense): grows with texture and color, and as the
 * patch's brightness nears the ink's own. saturate: how much of the
 * material's saturation boost to keep; a vivid patch keeps less, or the
 * glass turns the wallpaper's color up.
 */
function adapt({ luminance, texture, color }, ink) {
  const near = ink === 'dark'
    ? smoothstep((0.8 - luminance) / 0.35)
    : smoothstep((luminance - 0.12) / 0.4);
  const c = chroma(color);
  return {
    density: clamp(near * 0.55 + texture * 0.7 + c * 0.3, 0, 1),
    saturate: clamp(1 - c * 0.75, 0.45, 1),
  };
}

// ---------- Legibility ----------

// Body text's contrast (WCAG AA).
const TEXT_CONTRAST = 4.5;
const INK_RGB = { light: [245, 245, 247], dark: [29, 29, 31] };
// Past this a plate stops reading as glass, and it reads anyway.
const MAX_FLOOR = 0.9;

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const relativeLuminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
function contrast(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const gray = (level) => {
  const v = Math.round(clamp(level, 0, 1) * 255);
  return [v, v, v];
};

/*
 * The least tint opacity (0-1) at which `ink` reads over a patch of mean
 * `luminance` whose brightest and darkest points are `texture` apart, with
 * a tint of brightness `tintLevel` (0-1) composited over it.
 */
function tintFloor(luminance, texture, ink, tintLevel) {
  const spread = clamp(Number(texture) || 0, 0, 1) / 2;
  const mean = clamp(Number(luminance) || 0, 0, 1);
  const backdrop = ink === 'light' ? Math.min(1, mean + spread) : Math.max(0, mean - spread);
  const reads = (alpha) => contrast(INK_RGB[ink], gray(backdrop + (tintLevel - backdrop) * alpha)) >= TEXT_CONTRAST;
  if (reads(0)) return 0;
  if (!reads(MAX_FLOOR)) return MAX_FLOOR;
  let low = 0;
  let high = MAX_FLOOR;
  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2;
    if (reads(middle)) high = middle;
    else low = middle;
  }
  return high;
}

  return { sampler, pickInk, adapt, tintFloor, luma };
})();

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
  const pickWall = () => { const u = xinWallURLs(); return (root.getAttribute('data-glasstone') === 'light' ? u.light : (u.dark || u.light)) || './huan/wall2.png'; };   // (1129 傍晚) 白用昼那张、黑用夜那张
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

verPanel();
})();
