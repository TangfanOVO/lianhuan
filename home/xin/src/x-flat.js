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

/* (1129 青枫) 三杠「设置」组和设置页最后一行的「版本」入口撤了，面板也撤了（原样在 x-flat.js.bak-before-pin-1129） */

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
