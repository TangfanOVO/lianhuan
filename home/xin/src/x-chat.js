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
