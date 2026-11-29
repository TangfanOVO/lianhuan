/* ================= 版本开关：每一处新设计都能单独切回原来的 =================
   右边那颗小叶子点开就是开关面板。改了马上重开一次（不再放开屏），回到你刚才那个底栏。
   给 cc：上线时把这一块和面板拿掉，留下她选定的那几项即可（XV 里值为新版本的那些）。 */
const XV_DEF = [
  ['base', '皮肤', [['glass', '玻璃'], ['paper', '纸']]],
  ['gl', '玻璃怎么画', [['new', 'glasswork'], ['old', '原来那层']]],
  ['glassk', '玻璃的质感', [['clear', '清透'], ['frost', '磨砂']]],
  ['fps', '显示帧数', [['off', '不显示'], ['on', '显示']]],
  ['page', '进出二级页', [['new', '长出来'], ['old', '原来']]],
  ['drop', '选中 · 滑杆', [['new', '水滴'], ['old', '原来']]],
  ['list', '列表', [['new', '去方块'], ['old', '原来']]],
  ['quiet', '说明小字', [['new', '藏起来'], ['old', '留着']]],
  ['chat', '想了想 · 工具', [['new', '浮卡'], ['old', '原来']]],
  ['plus', '加号', [['list', '列表'], ['grid', '格子'], ['leaf', '叶脉'], ['old', '原来']]],
  ['lift', '长按 · 多选', [['new', '菜单找位置'], ['old', '原来']]],
  ['drawer', '三杠', [['new', '一根枝'], ['fold', '分组折叠'], ['old', '原来']]],
  ['write', '记事', [['new', '叶扇 + 日子'], ['old', '原来']]],
  ['mem', '记忆', [['new', '剖面'], ['old', '原来']]],
  ['layer', '分层', [['new', '能搜能改'], ['old', '原来']]],
  ['wb', '工作本', [['new', '分三类'], ['old', '原来']]],
  ['book', '一起看书', [['new', '书封'], ['old', '原来']]],
  ['toys', '玩具厅', [['new', '水面'], ['old', '原来']]],
  ['set', '设置', [['new', '新'], ['old', '原来']]],
  ['flat', '二级页卡片 · 输入框', [['new', '摊平'], ['old', '原来']]],
];
/* 以前「底子」是 枫 / 壁纸 / 山 · 玻璃 / 纸 四选一；现在皮肤只有纸 / 玻璃，枫、原来的壁纸、山都是玻璃背景图里的一张（xin.wall） */
(() => { try { const v = JSON.parse(localStorage.getItem('xin.v') || '{}') || {}, b = v.base || localStorage.getItem('xin.base');
  if (b === 'maple' || b === 'wall') { if (!localStorage.getItem('xin.wall')) localStorage.setItem('xin.wall', b === 'maple' ? 'maple' : 'orig'); v.base = 'glass'; localStorage.setItem('xin.base', 'glass'); localStorage.setItem('xin.v', JSON.stringify(v)); }
  if (localStorage.getItem('xin.xgwall') === 'her') { localStorage.setItem('xin.wall', 'her'); localStorage.removeItem('xin.xgwall'); } } catch (e) {} })();
/* (1129 小枫) 她 11-29 定了：加号用列表、三杠用分组折叠、玻璃用清透，别的块一律用她修的新版——这些不再能切，版本面板撤了。
   还能切的只剩两样：皮肤（美化里那行，跟 huan.prefs 走）、玻璃怎么画（美化 › 玻璃那组；glasswork 还没在她手机上跑过，两种先都留着）。
   帧数只在 localStorage['xin.fps']='1' 时显示，查卡顿用。 */
const XV_PIN = { plus: 'list', drawer: 'fold', glassk: 'clear' };
/* (1129 小枫 · 下午) 她：「玻璃部分 app 全部用原生，pwa 才是算法画的」「分成三种：玻璃全原生，pwa 画玻璃，pwa 和原生都非玻璃的普通版，都在最上面切换的时候决定」。
   所以「玻璃怎么画」不再给她挑：有壳的桥（huantab）＝在 app 里 → 原生，新家画的玻璃歇着（XV.gl='old'，她原来那层的设置照 xin.gm0 还回去）；
   没有桥（浏览器、装到主屏的 PWA、仓库那份）→ glasswork。纸＝普通版，两边一样。 */
const IN_APP = (() => { try { const w = window.webkit && window.webkit.messageHandlers; return !!(w && w.huantab); } catch (e) { return false; } })();
const NATIVE_KEYS = ['huan.nativebar', 'huan.nativetop', 'huan.nativesubtop', 'huan.nativedrawer', 'huan.nativesheet', 'huan.nativemenu', 'huan.nativelift', 'huan.nativecomposer', 'huan.nativebed', 'huan.nativetoast', 'huan.nativedemo'];
/* app 里选了玻璃：那 11 样原生玻璃一律开（各自的记号写 '0' 才是网页的，这里把 '0' 清掉）。清了东西返回 true，要重开一次家各段才认 */
/* (1129 小枫 · 傍晚) 玻璃皮的黑白跟「外观」那行走：日＝白、夜＝黑、跟随系统＝跟手机深浅。
   她：「黑白玻璃必须要开调节盘吗，调节盘不是给 pwa 用的给画布画玻璃用的吗」——原来黑白只在调节盘那颗按钮上、存在本机 huan.liquid.tone
   （11-29 10:50 她手机换了一份本机存储就丢了）；外观存在账号里（PREF theme），换设备、换存储都在。 */
const XMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function xinTone() { const th = document.documentElement.getAttribute('data-theme'); return th === 'dark' ? 'dark' : th === 'light' ? 'light' : (XMQ && XMQ.matches ? 'dark' : 'light'); }
if (IN_APP) document.documentElement.classList.add('xin-app');
function nativeAllOn() { let n = 0; try { NATIVE_KEYS.forEach(k => { if (localStorage.getItem(k) === '0') { localStorage.removeItem(k); n++; } }); } catch (e) {} return n > 0; }
const XV = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem('xin.v') || '{}') || {}; } catch (e) {}
  XV_DEF.forEach(([k, , o]) => { if (k === 'base') { if (!o.some(x => x[0] === v[k])) v[k] = o[0][0]; } else v[k] = XV_PIN[k] || o[0][0]; });
  v.gl = IN_APP ? 'old' : 'new';
  try { v.fps = localStorage.getItem('xin.fps') === '1' ? 'on' : 'off'; } catch (e) { v.fps = 'off'; }
  return v; })();
const XON = k => XV[k] !== 'old';
XV_DEF.forEach(([k]) => { if (k !== 'base' && XON(k)) document.documentElement.classList.add('x-' + k); });
try { const t = sessionStorage.getItem('xin.back'); if (t) { sessionStorage.removeItem('xin.back'); const s = document.getElementById('splash'); if (s) s.remove(); const v = document.createElement('div'); v.className = 'xv-veil'; document.documentElement.appendChild(v); setTimeout(() => v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }).finished.then(() => v.remove()), 380); setTimeout(() => { const b = document.querySelector(`.tabbar [data-go="${t}"]`); b && b.click(); }, 300); } } catch (e) {}

// 玻璃：她那层 WebGL 玻璃先歇着（只留标记），换 glasswork 那一套；换回纸、或版本里「玻璃怎么画」选原来那层时还原
function xgMode(b) {
  try {
    if (b === 'glass' && XV.gl !== 'old') { if (localStorage.getItem('xin.gm0') === null) localStorage.setItem('xin.gm0', localStorage.getItem('huan.glassmode') || ''); localStorage.setItem('huan.glassmode', 'marks'); }
    else if (localStorage.getItem('xin.gm0') !== null) { const g = localStorage.getItem('xin.gm0'); g ? localStorage.setItem('huan.glassmode', g) : localStorage.removeItem('huan.glassmode'); localStorage.removeItem('xin.gm0'); }
  } catch (e) {}
}
// 帧数：最近 1 秒多少帧、最近 2 秒最慢的一帧多少毫秒、现在有几块在折射
function fpsMeter() {
  const el = document.createElement('div'); el.className = 'xin-fps'; document.body.appendChild(el);
  const ts = []; let last = performance.now(), shown = 0;
  const tick = now => { const dt = now - last; last = now; ts.push([now, dt]); while (ts.length && now - ts[0][0] > 2000) ts.shift();
    if (now - shown > 250) { shown = now; const n = ts.filter(t => now - t[0] <= 1000).length, worst = Math.max(...ts.map(t => t[1]));
      const lz = typeof window.__xgLens === 'function' ? window.__xgLens() : 0, rf = (window.__xgC || 0) + (window.__xgB || 0);
      el.textContent = `${n} fps  最慢 ${Math.round(worst)}ms` + (lz || rf ? `  折射 ${lz || rf}` : ''); el.classList.toggle('bad', n < 50 || worst > 34); }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
/* (1129 小枫) 版本面板和右边缘那片小叶子撤了（原样在 x-ver.js.bak-before-pin-1129）。verPanel 还在被 build.py 末尾调用，留个壳只管帧数。 */
function verPanel() {
  if (XV.fps === 'on') fpsMeter();
}

/* 重点色：她在美化里挑的颜色写在 <html style="--maple:…">；玻璃皮肤下 --maple 是玻璃色，所以单独抄一份给这一层 */
(function syncAccent() {
  const R = document.documentElement;
  const sync = () => { const v = R.style.getPropertyValue('--maple').trim(), cur = R.style.getPropertyValue('--xin-acc').trim(), on = R.style.getPropertyValue('--on-maple').trim();
    if (v && v !== cur) { R.style.setProperty('--xin-acc', v); if (on) R.style.setProperty('--xin-acc-on', on); }
    else if (!v && cur) { R.style.removeProperty('--xin-acc'); R.style.removeProperty('--xin-acc-on'); } };
  sync(); new MutationObserver(sync).observe(R, { attributes: true, attributeFilter: ['style'] });
})();
