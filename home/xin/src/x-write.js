/* ================= 记事：不再一屏摊开九张方块，也不把所有东西一口气列出来 =================
   顶上一把叶扇挑「哪一类」，下面一条日子挑「哪一天」，只显示这两样对上的那几条；要找别的就搜。
   想看整本，点「翻开」进原来那一页（原来的页一个字没动，吃过的也照旧）。 */
if (XON('write')) (function () {
  const pg = document.getElementById('p-write'); if (!pg) return;
  const KINDS = [
    { k: 'letter', n: '信', open: '[data-sub="信"]' },
    { k: 'diary', n: '日记', open: '[data-sub="青枫日记"]' },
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
