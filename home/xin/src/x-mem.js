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
