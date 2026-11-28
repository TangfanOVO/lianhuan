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
