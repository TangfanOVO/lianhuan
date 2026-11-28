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
