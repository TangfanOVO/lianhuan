

(function (global) {
  'use strict';

  var CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789<>/\\{}[]()=+-*#$%&@?!";

  

  var FACES = {
    '细黑': { fam: '"Helvetica Neue", Helvetica, Arial, sans-serif', w: 200, wl: 500 },
    '轻黑': { fam: '"Helvetica Neue", Helvetica, Arial, sans-serif', w: 300, wl: 600 },
    '衬线': { fam: 'Georgia, "Times New Roman", serif', w: 400, wl: 700 },
    '粗黑': { fam: 'Inter, system-ui, sans-serif', w: 700, wl: 700 }
  };

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296;
    };
  }

  

  function raster(paint) {
    var S = 320, c = document.createElement('canvas');
    c.width = c.height = S;
    var x = c.getContext('2d');
    paint(x, S);
    var data = x.getImageData(0, 0, S, S).data;
    var hit = new Uint8Array(S * S);
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, any = 0;
    for (var i = 0; i < S * S; i++) {
      if (data[i * 4 + 3] <= 128) continue;
      hit[i] = 1; any++;
      var gx = i % S, gy = (i / S) | 0;
      if (gx < x0) x0 = gx; if (gx > x1) x1 = gx;
      if (gy < y0) y0 = gy; if (gy > y1) y1 = gy;
    }
    if (!any) return null;
    return { S: S, hit: hit, x0: x0, x1: x1, y0: y0, y1: y1,
             span: Math.max(x1 - x0, y1 - y0) || 1,
             mx: (x0 + x1) / 2, my: (y0 + y1) / 2 };
  }

  

  function sample(R, spacing, rand) {
    if (!R) return [];
    var cell = Math.max(1.6, spacing * R.span), out = [];
    for (var gy = R.y0; gy < R.y1; gy += cell) {
      for (var gx = R.x0; gx < R.x1; gx += cell) {
        var jx = gx + rand() * cell, jy = gy + rand() * cell;
        var ix = jx | 0, iy = jy | 0;
        if (ix < 0 || ix >= R.S || iy < 0 || iy >= R.S || !R.hit[iy * R.S + ix]) continue;
        out.push({ x: (jx - R.mx) / R.span, y: (jy - R.my) / R.span });
      }
    }
    return out;
  }

  

  function order(set) {
    return set.map(function (p, i) {
      return { i: i, a: Math.atan2(p.y, p.x), r: Math.hypot(p.x, p.y) };
    }).sort(function (u, v) { return u.a - v.a || u.r - v.r; })
      .map(function (o) { return o.i; });
  }

  

  var D_CCODE = "M21 10.5h3v3h-3v3h-1.5v3H18v-3h-1.5v3H15v-3H9v3H7.5v-3H6v3H4.5v-3H3v-3H0v-3h3v-6h18Zm-15 0h1.5v-3H6Zm10.5 0H18v-3h-1.5z";
  var D_CLAUDE = "m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z";

  var D_MAPLE = "M383.8 351.7c2.5-2.5 105.2-92.4 105.2-92.4l-17.5-7.5c-10-4.9-7.4-11.5-5-17.4 2.4-7.6 20.1-67.3 20.1-67.3s-47.7 10-57.7 12.5c-7.5 2.4-10-2.5-12.5-7.5s-15-32.4-15-32.4-52.6 59.9-55.1 62.3c-10 7.5-20.1 0-17.6-10 0-10 27.6-129.6 27.6-129.6s-30.1 17.4-40.1 22.4c-7.5 5-12.6 5-17.6-5C293.5 72.3 255.9 0 255.9 0s-37.5 72.3-42.5 79.8c-5 10-10 10-17.6 5-10-5-40.1-22.4-40.1-22.4S183.3 182 183.3 192c2.5 10-7.5 17.5-17.6 10-2.5-2.5-55.1-62.3-55.1-62.3S98.1 167 95.6 172s-5 9.9-12.5 7.5C73 177 25.4 167 25.4 167s17.6 59.7 20.1 67.3c2.4 6 5 12.5-5 17.4L23 259.3s102.6 89.9 105.2 92.4c5.1 5 10 7.5 5.1 22.5-5.1 15-10.1 35.1-10.1 35.1s95.2-20.1 105.3-22.6c8.7-.9 18.3 2.5 18.3 12.5S241 512 241 512h30s-5.8-102.7-5.8-112.8 9.5-13.4 18.4-12.5c10 2.5 105.2 22.6 105.2 22.6s-5-20.1-10-35.1 0-17.5 5-22.5z";

  var SHAPES = [
    { d: D_CCODE, box: 24, name: 'Clawd' },
    { d: D_CLAUDE, box: 24, name: 'Claude' },
    { d: D_MAPLE, box: 512, name: '枫叶' }
  ].map(function (s) {
    return {
      name: s.name,
      paint: function (x, S) {
        x.setTransform(S / s.box, 0, 0, S / s.box, 0, 0);
        x.fillStyle = '#000';
        x.fill(new Path2D(s.d), 'evenodd');
        x.setTransform(1, 0, 0, 1, 0, 0);
      }
    };
  });

  function hex2rgb(v, fb) {
    v = String(v || fb).replace('#', '');
    if (v.length === 3) v = v.split('').map(function (c) { return c + c; }).join('');
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }

  function create(cv, opts) {
    opts = opts || {};
    var A_ = {
      memories: opts.memories || [],
      accent: opts.accent || '#d97757',
      face: opts.face || '粗黑',
      linkDensity: opts.linkDensity == null ? 1.75 : opts.linkDensity,
      depth: opts.depth == null ? 0.1 : opts.depth,
      showLinks: opts.showLinks !== false,
      mutate: opts.mutate !== false,
      accentDim: opts.accentDim !== false,    
      centerY: opts.centerY == null ? 0.5 : opts.centerY,
      linkAlpha: opts.linkAlpha,         
      onSelect: opts.onSelect || function () {},
      onReady: opts.onReady || function () {}
    };
    

    var S = { shape: 0, sel: null, pick: false, light: !!opts.light,
              whiteLinks: opts.whiteLinks !== false, spin: false };

    

    var LIGHTNODE = hex2rgb(opts.inkLight, '#425262'), DARKNODE = hex2rgb(opts.inkDark, '#8a94a0');
    var LINE = hex2rgb(opts.lineColor, '#9184d9');
    var self = {}, ink64 = [], hot64 = [], line64 = [], HOT = [217, 119, 87], hotCss = '';
    var pair = [], links = [], leaf = [], adj = [], focusAdj = [];
    var px, py, pd, pz, orderIdx, FS = 0.0165, nGlyph = 0, nLink = 0;
    var from = 0, to = 0;               
    var viewX = 0, viewXT = 0, viewY = 0, viewYT = 0, zoom = 1, zoomT = 1;
    var panX = 0, panY = 0, hover = -1, m = 1, target = 1, drag = null;
    var pts = new Map(), pinch = null, w = 0, h = 0, dpr = 1, mx = 0, my = 0;
    var raf = 0, t0 = 0, prev = 0, ro = null, dead = false;
    var reduceMotion = window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function buildInk() {
      var ink = S.light ? LIGHTNODE : DARKNODE;
      var floor = S.light ? 0.27 : 0.30, spread = S.light ? 0.19 : 0.20;
      ink64 = [];
      for (var q = 0; q < 64; q++) ink64.push('rgba(' + ink + ',' + (floor + q / 63 * spread).toFixed(4) + ')');
      

      var lc = S.whiteLinks ? ink : LINE;
      var ceil = A_.linkAlpha != null ? A_.linkAlpha : (S.light ? 0.25 : 0.36);
      line64 = [];
      for (var k = 0; k < 24; k++) line64.push('rgba(' + lc + ',' + (k / 23 * ceil).toFixed(4) + ')');
    }
    function buildHot() {
      var rgb = hex2rgb(A_.accent, '#d97757');
      

      if (S.light && A_.accentDim) rgb = rgb.map(function (c) { return Math.round(c * 0.66); });
      HOT = rgb; hotCss = 'rgb(' + rgb + ')';
      hot64 = [];
      for (var q = 0; q < 64; q++) hot64.push('rgba(' + rgb + ',' + (0.62 + q / 63 * 0.38).toFixed(4) + ')');
    }

    

    var RS = SHAPES.map(function (s) { return raster(s.paint); });
    function countAt(fs) {
      var gap = (fs * 0.62 * 1.06) / 0.62, min = 1e9;
      for (var k = 0; k < RS.length; k++) {
        min = Math.min(min, sample(RS[k], gap, rng(9152026)).length);
      }
      return min;       
    }
    function solveFS(n) {
      var lo = 0.004, hi = 0.08;           
      for (var k = 0; k < 22; k++) {
        var mid = (lo + hi) / 2;
        if (countAt(mid) > n) lo = mid; else hi = mid;
      }
      return lo;                            
    }

    function build() {
      var mem = A_.memories, n = mem.length;
      if (!n || RS.indexOf(null) >= 0) { pair = []; nGlyph = 0; nLink = 0; return; }
      FS = solveFS(n);
      var gap = (FS * 0.62 * 1.06) / 0.62;
      var rand = rng(9152026);
      

      var sets = RS.map(function (R) { return sample(R, gap, rand); });
      if (sets.some(function (s) { return !s.length; })) { pair = []; nGlyph = 0; return; }
      var ords = sets.map(order);
      var M = n;
      for (var si = 0; si < sets.length; si++) M = Math.min(M, sets[si].length);

      pair = [];
      for (var j = 0; j < M; j++) {
        var p = [];
        for (var k = 0; k < sets.length; k++) {
          var q = sets[k][ords[k][(j * sets[k].length / M) | 0]];
           
          p.push([q.x, q.y, (rand() - 0.5) * 0.5]);
        }
        pair.push({
          p: p, cur: null,
          ax: p[0][0], ay: p[0][1],        
          bx: p[1][0], by: p[1][1],
          c: CHARS.charAt((rand() * CHARS.length) | 0),
          nf: 0, ph: rand() * Math.PI * 2,
          sp: 0.5 + rand() * 0.85, wob: 0.4 + rand() * 0.8
        });
      }
      nGlyph = pair.length;

      

      var dens = A_.linkDensity;
      links = []; leaf = [];
      var hubs = [];
      function rel(i, j) {
        var a = pair[i].p, b = pair[j].p, worst = 0, sum = 0;
        for (var k = 0; k < a.length; k++) {
          var d = Math.hypot(b[k][0] - a[k][0], b[k][1] - a[k][1]);
          if (d > worst) worst = d;
          sum += d;
        }
        

        return worst + (sum / a.length) * 0.36;
      }
      if (dens > 0) {
        var step = Math.max(2, Math.round(7 / dens));
        for (var i = 0; i < pair.length; i += step) hubs.push(i);
        var seen = {};
        hubs.forEach(function (i) {
          hubs.filter(function (j) { return j !== i; })
            .map(function (j) { return { j: j, d: rel(i, j) }; })
            .sort(function (u, v) { return u.d - v.d; }).slice(0, 3)
            .forEach(function (o) {
              var id = i < o.j ? i * 100000 + o.j : o.j * 100000 + i;
              if (seen[id]) return;
              seen[id] = 1; links.push(i, o.j);
            });
        });
        

        for (var q = 0; q < pair.length; q++) {
          if (q % step === 0) continue;
          var best = -1, bd = 1e9;
          for (var hi2 = 0; hi2 < hubs.length; hi2++) {
            var d2 = rel(q, hubs[hi2]);
            if (d2 < bd) { bd = d2; best = hubs[hi2]; }
          }
          if (best >= 0) leaf.push(q, best);
        }
      }
      nLink = links.length / 2;
      adj = pair.map(function () { return []; });
      for (var k = 0; k < links.length; k += 2) {
        adj[links[k]].push(links[k + 1]); adj[links[k + 1]].push(links[k]);
      }
      for (var k2 = 0; k2 < leaf.length; k2 += 2) {
        adj[leaf[k2]].push(leaf[k2 + 1]); adj[leaf[k2 + 1]].push(leaf[k2]);
      }
      focusAdj = adj.map(function (items, i) {
        var uniq = items.filter(function (v, k3) { return items.indexOf(v) === k3; });
        return uniq.sort(function (a, b) { return rel(i, a) - rel(i, b); }).slice(0, 6);
      });
      px = new Float32Array(pair.length); py = new Float32Array(pair.length);
      pd = new Float32Array(pair.length); pz = new Float32Array(pair.length);
      orderIdx = new Array(pair.length);
    }

    function size() {
      var r = cv.getBoundingClientRect();
      if (!r.width) return;
      dpr = Math.min(1.75, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      w = r.width; h = r.height;
      cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }

     
    function scaleAt(sx, sy, ratio) {
      var before = zoomT, next = Math.max(0.55, Math.min(5, before * ratio)), k = next / before;
      var bx = w / 2 + Math.min(w, h) * 0.06, by = h * A_.centerY;
      panX = (sx - bx) - k * ((sx - bx) - panX);
      panY = (sy - by) - k * ((sy - by) - panY);
      zoomT = next;
    }

     
    function pick(sx, sy) {
      if (!px) return -1;
      var best = -1, bd = 22 * 22;
      for (var i = 0; i < px.length; i++) {
        var dx = px[i] - sx, dy = py[i] - sy, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    

    function toggle() {
      var e = m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2;
      for (var i = 0; i < pair.length; i++) {
        var g = pair[i], A = from < 0 ? g.cur : g.p[from], B = g.p[to];
        g.cur = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e];
      }
      from = -1;
      to = (to + 1) % SHAPES.length;
      m = 0; target = 1;
      S.shape = to;
    }

    function emit(index) {
      var mem = A_.memories;
      var detail = (index === null || index < 0 || !pair.length) ? null : {
        index: index,
        memory: mem[index] || null,
        glyph: pair[index].c,
        relations: (focusAdj[index] || []).map(function (j) {
          return { index: j, memory: mem[j] || null };
        })
      };
      A_.onSelect(detail);
    }
    function selectMemory(i) { S.sel = i >= 0 ? i : null; emit(S.sel); }

    function bind() {
      cv.addEventListener('pointerdown', function (e) {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2) {
          var v = [].slice.call(pts.values());
          pinch = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1;
          drag = null; return;
        }
        drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY,
                 viewX: viewXT, viewY: viewYT, moved: 0 };
         
        var r0 = cv.getBoundingClientRect();
        hover = pick(e.clientX - r0.left, e.clientY - r0.top);
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        cv.style.cursor = 'grabbing';
      });
      cv.addEventListener('pointermove', function (e) {
        if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2 && pinch) {
          var v = [].slice.call(pts.values());
          var d = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1;
          var r2 = cv.getBoundingClientRect();
          scaleAt((v[0].x + v[1].x) / 2 - r2.left, (v[0].y + v[1].y) / 2 - r2.top, d / pinch);
          pinch = d; return;
        }
        var r = cv.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
        

        hover = pick(mx, my);
        if (!drag) {
          cv.style.cursor = (S.pick && hover >= 0) ? 'pointer' : 'grab';
          return;
        }
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (e.shiftKey) { panX += dx; panY += dy; }
        else {
          var tx = e.clientX - drag.startX, ty = e.clientY - drag.startY;
          viewXT = Math.max(-0.28, Math.min(0.28, drag.viewX + tx / Math.max(1, w) * 0.82));
          viewYT = Math.max(-0.18, Math.min(0.18, drag.viewY - ty / Math.max(1, h) * 0.82));
        }
        drag.x = e.clientX; drag.y = e.clientY;
      });
      cv.addEventListener('pointerleave', function () { hover = -1; });
      function up(e) {
        pts.delete(e.pointerId);
        if (pts.size < 2) pinch = null;
         
        if (drag && drag.moved < 6) {
          var r = cv.getBoundingClientRect();
          var hit = pick(e.clientX - r.left, e.clientY - r.top);
          if (!S.pick) toggle(); else selectMemory(hit);
        }
        drag = null; hover = -1; cv.style.cursor = 'grab';
      }
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', function (e) {
        pts.delete(e.pointerId);
        if (pts.size < 2) pinch = null;
        drag = null; cv.style.cursor = 'grab';
      });
      

      ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
        cv.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
      });
      cv.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches.length > 1) e.preventDefault();
      }, { passive: false });
      cv.addEventListener('wheel', function (e) {
        e.preventDefault();
        var r = cv.getBoundingClientRect();
        scaleAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0014));
      }, { passive: false });
    }

    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(64, now - prev); prev = now;
      if (!w || !pair.length) return;
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      zoom += (zoomT - zoom) * Math.min(1, dt / 180);
      var follow = reduceMotion ? 1 : Math.min(1, dt / 70);
      viewX += (viewXT - viewX) * follow;
      viewY += (viewYT - viewY) * follow;
      m += (target - m) * Math.min(1, dt / 520);
      var e = m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2;
      var travel = 4 * e * (1 - e);
      var t = (now - t0) / 1000;

      var u = Math.min(w, h), span = u * 0.60 * zoom;
      var cx = w / 2 + u * 0.06 + panX, cy = h * A_.centerY + panY, F = span * 2.6;
      

      var sway = (S.spin && !drag) ? Math.sin(t * 0.25) * 0.14 : 0;
      var vX = viewX + sway, vY = viewY, inflate = A_.depth;

      var P = pair, n = P.length, i;
      for (i = 0; i < n; i++) {
        var g = P[i];
        var SA = from < 0 ? g.cur : g.p[from], SB = g.p[to];
        var ux = SA[0] + (SB[0] - SA[0]) * e;
        var uy = SA[1] + (SB[1] - SA[1]) * e;
        var uz = (SA[2] + (SB[2] - SA[2]) * e) * inflate;
        ux += Math.sin(t * g.sp + g.ph) * 0.009 * g.wob;
         
        uy += Math.cos(t * g.sp * 0.9 + g.ph) * 0.009 * g.wob - travel * Math.sin(g.ph) * 0.075;
        var x1 = ux + uz * vX * 2.2, y2 = uy - uz * vY * 2.2;
        var d = F / (F - uz * span);
        px[i] = cx + x1 * span * d; py[i] = cy + y2 * span * d;
        pd[i] = d; pz[i] = uz; orderIdx[i] = i;
      }

      var sel = S.sel !== null ? S.sel : (hover >= 0 ? hover : null);
      

      var near1 = (sel !== null && focusAdj.length) ? focusAdj[sel] : null;

      if (A_.mutate && !reduceMotion) {
        for (i = 0; i < n; i++) {
          var gg = P[i];
          var active = (i === sel) || (near1 && near1.indexOf(i) >= 0);
          

          if (active) { gg.c = CHARS.charAt((Math.random() * CHARS.length) | 0); gg.nf = now + 1; continue; }
          if (now <= gg.nf) continue;
          gg.c = CHARS.charAt((Math.random() * CHARS.length) | 0);
          gg.nf = now + 1800 + Math.random() * 6000;
        }
      }

      

      if (A_.showLinks && links.length) {
        var rest = 0.15, buckets = [];
        for (var k = 0; k < links.length; k += 2) {
          var a = links[k], b = links[k + 1];
          var ddx = px[a] - px[b], ddy = py[a] - py[b];
          var len = Math.hypot(ddx, ddy) / span;
          var stretch = Math.max(0, 1 - Math.max(0, len - rest) / (rest * 2.6));
          var depth = (pz[a] + pz[b]) * 0.5;
          var al = stretch * (0.42 + 0.58 * Math.min(1, Math.max(0, depth + 0.5)));
          if (al < 0.04) continue;
          var lv = Math.min(23, (al * 23) | 0);
          (buckets[lv] || (buckets[lv] = [])).push(a, b);
        }
        ctx.lineWidth = 1;
        for (var lv2 = 0; lv2 < 24; lv2++) {
          var arr = buckets[lv2];
          if (!arr) continue;
          ctx.strokeStyle = line64[lv2];
          ctx.beginPath();
          for (var q2 = 0; q2 < arr.length; q2 += 2) {
            ctx.moveTo(px[arr[q2]], py[arr[q2]]);
            ctx.lineTo(px[arr[q2 + 1]], py[arr[q2 + 1]]);
          }
          ctx.stroke();
        }
      }

      if (sel !== null && near1 && near1.length) {
        ctx.strokeStyle = 'rgba(' + HOT + ',' + (S.light ? 0.5 : 0.88) + ')';
        ctx.lineWidth = S.light ? 1 : 1.5;
        ctx.beginPath();
        for (var b2 = 0; b2 < near1.length; b2++) {
          ctx.moveTo(px[sel], py[sel]);
          ctx.lineTo(px[near1[b2]], py[near1[b2]]);
        }
        ctx.stroke();
      }

       
      orderIdx.sort(function (a, b) { return pz[a] - pz[b]; });
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fsBase = u * FS * zoom, fd = FACES[A_.face] || FACES['细黑'];
      var lastFont = '', lastKey = -1;
      for (var kk = 0; kk < n; kk++) {
        var ii = orderIdx[kk], gl = P[ii], dd = pd[ii];
        var near = Math.max(0, Math.min(1, pz[ii] + 0.5));
        var boost = 0, grow = 1, hotRamp = false;
        if (sel !== null) {
          if (ii === sel) { boost = 0.5; grow = 1.5; hotRamp = true; }
          else if (near1 && near1.indexOf(ii) >= 0) { boost = 0.3; grow = 1.22; hotRamp = true; }
        }
        var fs = Math.round(fsBase * dd * (0.72 + 0.5 * near) * grow * 4) / 4;
        if (fs < 2) continue;
         
        var f = ((S.light && fs < 11) ? fd.wl : fd.w) + ' ' + fs + 'px ' + fd.fam;
        if (f !== lastFont) { ctx.font = f; lastFont = f; }
        var lv3 = Math.min(63, Math.max(0, (Math.pow(near, 1.15) + boost) * 63 | 0));
        var key = (hotRamp ? 64 : 0) + lv3;
        if (key !== lastKey) { ctx.fillStyle = (hotRamp ? hot64 : ink64)[lv3]; lastKey = key; }
        ctx.fillText(gl.c, px[ii], py[ii]);
      }
    }

    buildInk(); buildHot(); build(); bind();
    ro = new ResizeObserver(size); ro.observe(cv);
    size();
    t0 = performance.now(); prev = t0;
    raf = requestAnimationFrame(frame);
    A_.onReady({ n: nGlyph, links: nLink, fs: FS });

    self.setMemories = function (list) { A_.memories = list || []; S.sel = null; build(); emit(null); };
    self.setLight = function (v) { S.light = !!v; buildInk(); buildHot(); };
    self.setPick = function (v) { S.pick = !!v; S.sel = null; emit(null); };
    self.setWhiteLinks = function (v) { S.whiteLinks = !!v; buildInk(); };
    self.setAccent = function (v) { A_.accent = v; buildHot(); };
    self.setLineColor = function (v) { LINE = hex2rgb(v, '#9184d9'); buildInk(); };
    self.setInk = function (light, dark) {
      LIGHTNODE = hex2rgb(light, '#425262'); DARKNODE = hex2rgb(dark, '#8a94a0'); buildInk();
    };
    self.setFace = function (v) { A_.face = v; };
    self.setSpin = function (v) { S.spin = !!v; };
    self.setCenterY = function (v) { A_.centerY = v; };
    self.setDepth = function (v) { A_.depth = v; };
    self.setLinkAlpha = function (v) { A_.linkAlpha = v; buildInk(); };
    self.select = selectMemory;
    self.toggleShape = toggle;
    self.reset = function () {
      viewX = viewXT = viewY = viewYT = 0; zoomT = 1; panX = panY = 0;
      S.sel = null; emit(null);
      from = 0; to = 0; m = 1; target = 1;
      for (var i = 0; i < pair.length; i++) pair[i].cur = null;
    };
    self.shapeName = function () { return SHAPES[to].name; };
    self.state = S;
    self.stats = function () { return { n: nGlyph, links: nLink }; };
    self.destroy = function () { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
    return self;
  }

  global.GlyphCloud = { create: create, CHARS: CHARS, FACES: FACES };
})(window);
