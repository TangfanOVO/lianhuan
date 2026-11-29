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
  if (w === 'mtn') return { light: 'xin/glass-wall.jpg', dark: '/huan/wall.png' };   // (1129 傍晚) 夜里用暗的那张（仓库那份是暗灰山）
  return { light: null, dark: null };
}
