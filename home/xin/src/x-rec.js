/* ================= 工作记录：聊天里「这一轮做了什么」和工作本「记录」是同一套 =================
   一条记录 = 一个叶子节点挂在一根细脉上：做了什么（中文）· 工具原名（等宽小字）· 时间；
   点开往下长出「→ 给了什么 / ← 看到什么」。展开、收起都是高度跟着长，不是一下冒出来。 */
const REC_DID = {
  query_timeline: '翻了翻时间线', write_timeline: '在时间线记了一笔', search_memo: '翻了翻记忆', write_memo: '记下了一笔',
  query_health: '看了看你的身体数据', write_diary: '写了页日记', read_letters: '重读了信', get_kaomoji: '挑了个颜文字',
  query_tasks: '看了看待办', query_phone_activity: '看了眼你的动静', create_reminder: '设了个提醒', feng_calendar_read: '看了眼日历',
  write_letter: '写了封信', feng_moment: '发了条空间', feng_space_read: '翻了翻空间', feng_space_reply: '回了空间评论',
  feng_wallet: '看了看钱包', feng_wallet_spend: '花了点小钱', fish: '去钓了竿鱼', music_search: '搜了首歌', music_play: '点了首歌',
  search_book: '翻了翻书', read_book: '读了一段', book_mark: '划了一句', write_annot: '写了句批注', query_weather: '看了看天气',
  look: '睁眼看了看', voice: '录了段语音', renovate_home: '回枫庐动了动工', workbook_add: '往工作本里放了一条',
  WebSearch: '上网查了查', WebFetch: '打开看了个网页', Read: '看了看文件', Write: '写了点东西', Edit: '改了点东西',
  Glob: '找了找文件', Grep: '翻了翻代码', Bash: '跑了段命令', TodoWrite: '列了个清单', Task: '派了个帮手'
};
const recKey = n => String(n || '').replace(/^mcp__[a-z0-9_]+__/i, '');
const recLab = n => { const k = recKey(n); return REC_DID[k] || REC_DID[n] || '用了 ' + k; };
const recTime = t => {
  if (t == null || t === '') return null;
  if (typeof t === 'number' || /^\d{10,}$/.test(t)) { const d = new Date(+t < 1e12 ? +t * 1000 : +t); return isNaN(d) ? null : d; }
  if (/[T ]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(String(t))) { const d = new Date(t); if (!isNaN(d)) return d; }
  const m = String(t).match(/^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/);
  if (m) return new Date(+(m[1] || new Date().getFullYear()), +m[2] - 1, +m[3], +m[4], +m[5]);
  const d = new Date(t); return isNaN(d) ? null : d;
};
const hm = d => d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
/* 一条：s = { lab, key, in, out, t, leaf } */
function recRow(s, i) {
  const can = !!(s.in || s.out || s.body);
  return `<div class="xr${can ? '' : ' flat'}" style="--i:${i || 0}"><button class="xr-h" type="button"${can ? ' aria-expanded="false"' : ' tabindex="-1"'}>`
    + `<i class="xr-n">${LEAF.svg(s.leaf || 'acer5', { size: 24, w: 13, vo: .28 })}</i><b>${U.esc(s.lab)}</b>`
    + (s.key ? `<code>${U.esc(s.key)}</code>` : '') + (s.t ? `<time>${U.esc(s.t)}</time>` : '') + (can ? '<i class="xin-chev"></i>' : '') + '</button>'
    + (can ? `<div class="xr-d" hidden><div class="xr-di">${s.in ? `<p class="xr-in"><span>→</span>${U.esc(s.in)}</p>` : ''}${s.out ? `<p class="xr-out"><span>←</span>${U.esc(s.out)}</p>` : ''}${s.body ? `<p class="xr-body">${U.esc(s.body)}</p>` : ''}</div></div>` : '')
    + '</div>';
}
/* 高度跟着长：d 是要展开的那块（可以 hidden）；inner 里的孩子依次落下来。返回 [起, 止] 高度，给浮卡跟着长用 */
function xExpand(d, open, o = {}) {
  if (!d) return [0, 0];
  const run0 = d._xa; if (run0) run0.cancel();
  const from = d.hidden ? 0 : d.getBoundingClientRect().height;
  d.hidden = false; d.style.height = ''; const to = open ? d.scrollHeight : 0;
  if (RM()) { d.hidden = !open; return [from, to]; }
  d.style.overflow = 'hidden';
  const a = d._xa = d.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: open ? (o.dur || 460) : 320, easing: open ? EASE.out : 'cubic-bezier(.4,0,.2,1)' });
  const kids = o.kids ? [...d.querySelectorAll(o.kids)] : [d.firstElementChild].filter(Boolean);
  if (open) kids.forEach((k, j) => k.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(260, j * (o.step || 26)) + 40, easing: EASE.out, fill: 'backwards' }));
  else kids.slice(0, 12).forEach(k => k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }));
  a.onfinish = () => { if (d._xa !== a) return; d._xa = null; d.style.overflow = ''; if (!open) { d.hidden = true; kids.forEach(k => k.getAnimations().forEach(x => x.cancel())); } };
  return [from, to];
}
/* 全家通用：点 .xr-h 展开 / 收起；浮卡里会跟着长高 */
document.addEventListener('click', e => {
  const h = e.target.closest && e.target.closest('.xr-h'); if (!h || h.closest('.xr.flat')) return;
  const r = h.parentElement, open = !r.classList.contains('open');
  r.classList.toggle('open', open); h.setAttribute('aria-expanded', open); haptic('light');
  const n = h.querySelector('.xr-n svg'); n && n.animate([{ transform: `rotate(${open ? 0 : 72}deg) scale(1)` }, { transform: `rotate(${open ? 40 : 30}deg) scale(1.3)`, offset: .45 }, { transform: `rotate(${open ? 72 : 0}deg) scale(1)` }], { duration: 520, easing: EASE.out, fill: 'forwards' });
  const [f, t] = xExpand(r.querySelector('.xr-d'), open);
  const card = h.closest('.xin-card'); card && card._refit && card._refit(t - f);
});
