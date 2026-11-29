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
