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
