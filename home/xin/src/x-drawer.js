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
