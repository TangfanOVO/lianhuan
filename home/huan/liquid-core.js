

(function () {
  'use strict';
  var MAX = 14;
  

  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var onMQ = function (e) { REDUCE = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMQ);
    else if (mq.addListener) mq.addListener(onMQ);
  }

  

  function Spring(v, response, damping) {
    this.x = v; this.v = 0; this.t = v;
    this.r = response == null ? 0.4 : response;
    this.z = damping == null ? 1.0 : damping;
  }
  Spring.prototype.to = function (t) { this.t = t; return this; };
  Spring.prototype.set = function (x) { this.x = x; this.t = x; this.v = 0; return this; };
  Spring.prototype.step = function (dt) {
    if (REDUCE) { this.x = this.t; this.v = 0; return this.x; }   
    dt = Math.min(dt, 1 / 30);
    var w = 2 * Math.PI / this.r;
    var a = -2 * this.z * w * this.v - w * w * (this.x - this.t);
    this.v += a * dt; this.x += this.v * dt;
    if (Math.abs(this.v) < 0.02 && Math.abs(this.x - this.t) < 0.02) { this.x = this.t; this.v = 0; }
    return this.x;
  };
   
  function project(v, d) { d = d || 0.998; return (v / 1000) * d / (1 - d); }
  function rubber(over, dim, c) { c = c || 0.55; return (over * dim * c) / (dim + c * Math.abs(over)); }

  var VS = '#version 300 es\n' +
    'in vec2 aPos; out vec2 vUV; void main(){ vUV = aPos; gl_Position = vec4(aPos*2.0-1.0,0.,1.); }';

  var FS = '#version 300 es\n' + [
    'precision highp float;',
    'in vec2 vUV; out vec4 outColor;',
    'uniform sampler2D uBg;',
    'uniform vec2 uRes;          // 画布像素',
    'uniform vec2 uBgOrigin;     // 壁纸在画布内画出来的原点',
    'uniform vec2 uBgSize;       // 壁纸画出来的尺寸',
    'uniform vec4 uShape[14];    // xy 中心, zw 半宽半高',
    'uniform vec4 uMeta[14];     // x 圆角, y 厚度(斜面带宽), z 附加料, w 压下量',
    'uniform vec4 uOpt[14];      // x SDF 指数（2=真圆，4=squircle）, y 1=磨砂层, z 淡色量, w 贴边散射倍率',
    'uniform int  uCount;',
    'uniform float uMerge;       // 融合半径 —— 「液态」那一味',
    'uniform vec2 uLight;',
    'uniform float uFrostLevel, uFrostTint;',
    'uniform float uIor, uDisp, uFrostRim, uFrostBody, uTint, uSpec, uMaxLod, uRefract, uBgBlur;',
    'uniform float uRimIn, uRimOut;   // 三路采样：Inner / Outer 两路的光学长度',
    

    'uniform float uTexPx;            // 一个纹理像素在屏幕上有多少 px（cover 缩放后）',
    'uniform vec3 uAccent;',
    'uniform vec3 uTintCol;',
    '',
    'vec3 bgAt(vec2 p, float lod){ return textureLod(uBg, (p - uBgOrigin) / uBgSize, lod).rgb; }',
    '',
    '// 超椭圆。n=2 是**真圆 / 真胶囊**，n≈4 才是 squircle。',
    '// ★ 一颗水珠必须是 n=2 —— 用 4 画出来的是方框（她 0910：我更想是圆形水珠）。',
    'float sdOne(vec2 p, vec4 s, float r, float n){',
    '  vec2 q = abs(p - s.xy) - s.zw + r;',
    '  float m = max(q.x, q.y);',
    '  if (m <= 0.0) return m - r;',
    '  vec2 v = max(q, 0.0);',
    '  if (n < 2.5) return length(v) - r;',
    '  return pow(pow(v.x, 4.0) + pow(v.y, 4.0), 0.25) - r;',
    '}',
    'float smin(float a, float b, float k){',
    '  if (k <= 0.001) return min(a,b);',
    '  float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0);',
    '  return mix(b, a, h) - k*h*(1.0-h);',
    '}',
    '/* ★ 两个场，不是一个。',
    '   df —— 磨砂层（底栏）：只散射，不折射，不跟任何东西融合',
    '   dg —— 液态玻璃层（那片会流的）',
    '   ⚠ 只算**距离**。权重混合（厚度/额外料/色）只有玻璃里头用得上，',
    '     上一版把两件事写在一个函数里，于是屏上每一个像素都在算它用不到的那一半；',
    '     而法线用的两次 glassOnly 又各跑了一遍全部 —— 一个像素四遍。 */',
    'void dists(vec2 p, out float dg, out float df, out int near){',
    '  dg = 1e9; df = 1e9; near = 0; float nd = 1e9;',
    '  for (int i = 0; i < 14; i++){',
    '    if (i >= uCount) break;',
    '    float dd = sdOne(p, uShape[i], uMeta[i].x, uOpt[i].x);',
    '    if (uOpt[i].y > 0.5) { df = min(df, dd); }',
    '    else { dg = min(dg, dd); if (dd < nd) { nd = dd; near = i; } }',
    '  }',
    '}',
    'float glassOnly(vec2 p){ float a, b; int nn; dists(p, a, b, nn); return a; }',
    '// 权重混合：只在 d < 1.5（真的在玻璃里）才跑一次',
    'void mixAt(vec2 p, out float thick, out float extra, out float bodyF){',
    '  thick = 12.0; extra = 0.0; bodyF = 0.0; float wsum = 0.0;',
    '  for (int i = 0; i < 14; i++){',
    '    if (i >= uCount) break;',
    '    if (uOpt[i].y > 0.5) continue;',
    '    float dd = sdOne(p, uShape[i], uMeta[i].x, uOpt[i].x);',
    '    float w = exp(-max(dd, 0.0) / max(uMerge, 8.0)) * exp(-max(-dd,0.0)/60.0);',
    '    thick = mix(thick, uMeta[i].y, w / (wsum + w + 0.0001));',
    '    extra += uMeta[i].z * w; bodyF += uOpt[i].z * w; wsum += w;',
    '  }',
    '}',
    '',
    'float ggx(vec3 n, vec3 v, vec3 l, float rough){',
    '  vec3 h = normalize(v + l);',
    '  float a = max(rough*rough, 1e-3);',
    '  float ndh = max(dot(n,h),0.0), ndl = max(dot(n,l),0.0), ndv = max(dot(n,v),0.0);',
    '  if (ndl <= 0.0 || ndv <= 0.0) return 0.0;',
    '  float dd = ndh*ndh*(a*a-1.0)+1.0;',
    '  float D = (a*a)/(3.14159265*dd*dd);',
    '  float k = a*0.5;',
    '  float G = (ndl/(ndl*(1.0-k)+k))*(ndv/(ndv*(1.0-k)+k));',
    '  return (D*G)/(4.0*ndl*ndv);',
    '}',
    '',
    'void main(){',
    '  vec2 p = vec2(vUV.x, 1.0 - vUV.y) * uRes;',
    '  float d, df; int near;',
    '  dists(p, d, df, near);',
    '',
    '  // ── BACKGROUND（这块画布自己的地面，两层采样的都是它）',
    '  /* ★ 背景本身的模糊（健康页读数要看清）。',
    '     糊的是 Background 层，不是给玻璃加磨砂 —— 两件事，别混。 */',
    '  vec3 base = bgAt(p, uBgBlur);',
    '  if (d > 44.0 && df > 2.0){ outColor = vec4(base, 1.0); return; }',
    '  // ── FROST（底栏）：整块一样糊、不折射。它就该是磨砂。',
    '  if (df < 1.5){',
    '    float aaF = 1.0 - smoothstep(-1.0, 1.0, df);',
    '    /* ★★ 磨砂的量必须按**屏幕像素**算，不是按 mipmap 层级。',
    '       旧式是 `uFrostLevel * uMaxLod` —— lod 是纹理空间的，而壁纸被 cover 缩到了',
    '       手机宽度（一个纹理像素大约 0.2 屏幕 px），于是 0.42 那一档落到屏幕上',
    '       只有三四个像素 —— 这就是她看到的「底部没有模糊」。',
    '       现在：frostLevel × 48 = 想要的屏幕模糊半径（px），再换算成 lod。 */',
    '    float flod = clamp(log2(max(uFrostLevel * 48.0 / max(uTexPx, 1e-4), 1.0)), 0.0, uMaxLod);',
    '    vec3 fb = mix(bgAt(p, flod), uTintCol, uFrostTint);',
    '    float cF = exp(-pow(abs(df + 1.2)/1.4, 2.0));',
    '    fb += vec3(1.0) * cF * 0.26;',
    '    base = mix(base, fb, aaF);',
    '  }',
    '',
    '  /* ★★ 0910 她圈出来的那一圈：玻璃只画到 d≤1、接地影从 d>6 才开始，',
    '     中间那 5px **既没有玻璃也没有影** —— 就是一圈原封不动的背景，',
    '     读起来像「阴影和水珠之间多了一层」。',
    '     治法：影从 d=0 就开始衰减，玻璃和地面用同一个 mix 接上，中间不留缝。 */',
    '  float sh = exp(-pow(max(d, 0.0)/15.0, 1.6)) * 0.20 * uMeta[near].w;',
    '  vec3 ground = base * (1.0 - sh);',
    '  if (d > 1.5){ outColor = vec4(ground, 1.0); return; }',
    '  float aa = 1.0 - smoothstep(-1.0, 1.2, d);',
    '  // 到这儿才真的在玻璃里 —— 权重混合只跑这一次',
    '  float thick, extra, bodyF;',
    '  mixAt(p, thick, extra, bodyF);',
    '  float rimMul = uOpt[near].w;',
    '',
    '  // ── 高度场：贴边隆起（meniscus），中心严格是平的',
    '  float e = clamp(-d / thick, 0.0, 1.0);',
    '  float h = sqrt(max(0.0, 1.0 - (1.0-e)*(1.0-e)));',
    '  float slope = (1.0 - e) / max(h, 0.08);',
    '  vec2 g = normalize(vec2(glassOnly(p + vec2(1.0,0.0)) - d,',
    '                          glassOnly(p + vec2(0.0,1.0)) - d) + 1e-6);',
    '  vec3 n = normalize(vec3(-g * slope * 0.95, 1.0));',
    '  vec3 v = vec3(0.0, 0.0, 1.0);',
    '',
    '  // ── 变量模糊：中心几乎不糊，只有斜面在散射。',
    '  //    ★ 珠子（rimMul≈0）一律不散射（她 0910：水滴不要那层磨砂描边）。',
    '  //    散射是大面积磨砂面的事，不是清玻璃珠的事。',
    '  //    ★ 逐块的**整块微散射**（data-blur）：聊天气泡要略带模糊，',
    '  //      否则字压在壁纸上看不清（她 0910：大概 5%）。量同样按**屏幕像素**给。',
    '  float lod = (uFrostBody + uFrostRim * rimMul * pow(1.0 - h, 2.2)) * uMaxLod;',
    '  if (bodyF > 0.001){',
    '    lod = max(lod, clamp(log2(max(bodyF * 48.0 / max(uTexPx, 1e-4), 1.0)), 0.0, uMaxLod));',
    '  }',
    '  lod = max(lod, uBgBlur);   // ★ 地面糊到哪一档，玻璃就从那一档开始算',
    '',
    '  // ── 双界面折射 ＋ 色散 ＋ **三路采样**（Face / Inner Rim / Outer Rim）',
    '  /* ★ 缺的那一味（CLAUDE.md 记的「p2 那种边缘像透镜把背后卷进来」）。',
    '     Face  —— 双界面折射，管平的中心和斜面主体。它一路就只是「位移」。',
    '     Inner —— 贴边把**里面**的图往边上拉：边缘那一圈被放大、被聚拢。',
    '     Outer —— 贴边把**外面**的图卷进来：框外的东西出现在唇上，',
    '              这才是「透镜边」而不是「有折射的位移」。',
    '     三路的权重全部挂在 rim = 1-h 上 —— 平的中心 rim=0，',
    '     所以 wFace 在中心严格是 1：判据一（中间跟框外一样清楚、一样大）不动。 */',
    '  float rim = 1.0 - h;',
    '  float wOut  = pow(rim, 7.0);',
    '  float wIn   = pow(rim, 2.6) * (1.0 - wOut);',
    '  float wFace = max(1.0 - wIn - wOut, 0.0);',
    '  /* Face：绿光一路物理光路，**不带色散**。',
    '     Ch4-04 / Ch5-04：色差只加在 Inner/Outer，Face 中心保持稳定。',
    '     ★ 它同时是判据一的保险：中心只有一次采样，连分色的余地都没有。',
    '     ⊙ 刻意不采纳 Ch5-01 那个 0.975 微放大 —— 那会让框内比框外大，',
    '       而她的判据一是「一样清楚、一样大」。她的判据赢。 */',
    '  vec3 r1 = refract(-v, n, 1.0/uIor);',
    '  vec2 o1 = r1.xy / max(-r1.z, 0.25) * thick * 0.85 * uRefract;',
    '  vec3 r2 = refract(normalize(r1), vec3(0.0,0.0,-1.0), uIor);',
    '  vec2 o2 = r2.xy / max(-r2.z, 0.25) * thick * 0.45 * uRefract;',
    '  vec3 col = bgAt(p + o1 + o2, lod) * wFace;',
    '  // Inner 更**清**（低 LOD，主要的压缩与拉伸）、Outer 更**柔**（高 LOD ＋位移×1.28，翻卷与 bleed）',
    '  float reachIn  = thick * 0.95 * uRimIn  * uRefract;',
    '  float reachOut = thick * 0.55 * 1.28 * uRimOut * uRefract;',
    '  for (int i = 0; i < 3; i++){',
    '    float k = 1.0 + (float(i) - 1.0) * uDisp * 7.0;',
    '    col[i] += bgAt(p - g * reachIn  * k, max(uBgBlur, lod * 0.25))[i] * wIn;',
    '    col[i] += bgAt(p + g * reachOut * k, min(lod * 1.35 + uMaxLod * 0.08, uMaxLod))[i] * wOut;',
    '  }',
    '',
    '  // ── 料：跟着底下亮度自适应。暗处几乎不加（否则就成灰板），亮处才加厚保可读。',
    '  vec3 around = bgAt(p, uMaxLod * 0.8);',
    '  float lum = dot(around, vec3(0.2126, 0.7152, 0.0722));',
    '  float adapt = smoothstep(0.45, 0.95, lum) * 0.16;',
    '  col = mix(col, uTintCol, clamp(uTint + adapt + extra, 0.0, 0.92));',
    '',
    '  // ── GGX 高光，只挂在有曲率的斜面上（rim=1-h）',
    '  // ── Ch6-02/03/04：F0 由 IOR 来、四点掠射柔光、只落在倒角的**外半段**',
    '  //    一圈等强的光就是描边；四盏强弱不同、冷暖略差，边上才会有“走光”',
    '  float f0 = pow((uIor - 1.0)/(uIor + 1.0), 2.0);',
    '  float support = smoothstep(0.42, 1.0, rim);   // outerBevelSupport：不让中心隆起',
    '  float lAng = atan(uLight.y, uLight.x);',
    '  vec3 spec = vec3(0.0);',
    '  vec3 l = normalize(vec3(uLight, 0.82));',
    '  for (int i = 0; i < 4; i++){',
    '    float a = lAng + float(i) * 1.5708 + 0.34;',
    '    vec3 li = normalize(vec3(cos(a) * 0.94, sin(a) * 0.94, 0.30 + float(i) * 0.035));',
    '    float w = 1.0 - float(i) * 0.19;',
    '    vec3 warm = mix(vec3(1.0,0.985,0.96), vec3(0.955,0.975,1.0), float(i) / 3.0);',
    '    vec3 hv = normalize(v + li);',
    '    float fr = f0 + (1.0 - f0) * pow(1.0 - max(dot(hv, v), 0.0), 5.0);',
    '    spec += warm * ggx(n, v, li, 0.32) * fr * w;',
    '  }',
    '  col += min(spec * uSpec * 0.014, vec3(0.85)) * support;',
    '',
    '  // ── 镜边发丝线：朝光那侧亮、背光那侧暗。这是「亮晶晶」的唯一来源，',
    '  //    也是它跟「描一圈白边」的区别 —— 沿周长强弱是变的。',
    '  float contour = exp(-pow(abs(d + 1.2) / 1.5, 2.0));',
    '  float facing = dot(normalize(vec3(-g, 0.35)), l);',
    '  col += vec3(1.0) * contour * max(facing, 0.0) * 0.55;',
    '  col -= vec3(0.35, 0.36, 0.40) * contour * max(-facing, 0.0) * 0.30;',
    '',
    '  // ── 菲涅尔唇',
    '  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);',
    '  col += vec3(0.92, 0.95, 1.0) * fres * mix(0.10, 0.30, rimMul) * support;',
    '',
    '  outColor = vec4(mix(ground, col, aa), 1.0);',
    '}'
  ].join('\n');

  

  var BLUR_FS = '#version 300 es\n' + [
    'precision highp float;',
    'in vec2 vUV; out vec4 outColor;',
    'uniform sampler2D uSrc;',
    'uniform vec2 uStep;      // 一格走多远（已含方向和 1/尺寸）',
    'uniform float uSigma;    // 以「格」为单位，不要超过 8/3，否则 17 抽尾巴被剪掉',
    'void main(){',
    '  vec3 acc = vec3(0.0); float sum = 0.0;',
    '  for (int i = -8; i <= 8; i++){',
    '    float x = float(i);',
    '    float w = exp(-0.5 * x * x / (uSigma * uSigma));',
    '    acc += texture(uSrc, vUV + uStep * x).rgb * w;',
    '    sum += w;',
    '  }',
    '  outColor = vec4(acc / sum, 1.0);',
    '}'
  ].join('\n');

  function compile(gl, t, src) {
    var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[liquid]', gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  var UNI = ['uBg','uRes','uBgOrigin','uBgSize','uShape','uMeta','uOpt','uCount','uMerge','uLight',
             'uIor','uDisp','uFrostRim','uFrostBody','uTint','uSpec','uMaxLod','uTintCol',
             'uFrostLevel','uFrostTint','uAccent','uRefract','uBgBlur','uRimIn','uRimOut','uTexPx'];

  function LiquidStage() { return Reflect.construct(HTMLElement, [], LiquidStage); }
  LiquidStage.prototype = Object.create(HTMLElement.prototype);
  LiquidStage.prototype.constructor = LiquidStage;
  Object.setPrototypeOf(LiquidStage, HTMLElement);

  LiquidStage.prototype.connectedCallback = function () {
    if (this._up) return; this._up = true;
    var self = this;
    this.style.position = 'relative';
    this.style.display = 'block';
    this.style.overflow = 'hidden';
    this.style.isolation = 'isolate';
    this.style.width = '100%';
    this.style.height = this.getAttribute('height') || this.getAttribute('stageheight') || '100%';
    this.style.minHeight = '80px';

    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block';
    this.insertBefore(cv, this.firstChild);
    this._cv = cv;

    

    cv.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();          
      self._pr = null; self._tex = null; self._painted = false;
      

      if (!self._parked) document.documentElement.setAttribute('data-liqgl', '0');
    });
    cv.addEventListener('webglcontextrestored', function () {
      self._parked = false;
      self._initGL();
    });

    this._gen = 0;              
    this._hosts = []; this._state = new WeakMap();
    this._scan();
    this._mo = new MutationObserver(function () { self._scanSoon(); });
    this._mo.observe(this.getAttribute('hosts') ? document.body : this,
                     { childList: true, subtree: true });

    this._bindDrag();
    this._gate();
     
    var forget = function () { self._fp = null; };
    document.addEventListener('visibilitychange', forget);
    window.addEventListener('pageshow', forget);
    this._last = performance.now();
    this._tick = function (now) {
      if (!self.isConnected) return;
      var dt = Math.min(0.05, (now - self._last) / 1000); self._last = now;
      if (self._vis !== false) self._revive();   
      self._frame(dt);
      self._raf = requestAnimationFrame(self._tick);
    };
    this._raf = requestAnimationFrame(this._tick);
  };

  

  LiquidStage.prototype._initGL = function () {
    var self = this, cv = this._cv;
    var gl = this._gl || cv.getContext('webgl2', { antialias: false, alpha: false });
    this._gl = gl;
    this._fp = null;                            
    if (!gl) {
       
      this.setAttribute('data-fallback', '1');
      document.documentElement.setAttribute('data-liqgl', '0');
      return false;
    }
    if (gl.isContextLost()) return false;
    

    this._ext = this._ext || gl.getExtension('WEBGL_lose_context');
    var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('[liquid]', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr); this._pr = pr;
    this._loc = {}; UNI.forEach(function (k) { self._loc[k] = gl.getUniformLocation(pr, k); });

    var buf = gl.createBuffer();
    this._vbo = buf;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 0,1, 1,0, 1,1]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'aPos');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

    this._tex = null; this._texSize = [1, 1];
     
    this._blurPr = null; this._rt = null; this._blurKey = null;
    var bvs = compile(gl, gl.VERTEX_SHADER, VS), bfs = compile(gl, gl.FRAGMENT_SHADER, BLUR_FS);
    if (bvs && bfs) {
      var bp = gl.createProgram();
      gl.attachShader(bp, bvs); gl.attachShader(bp, bfs); gl.linkProgram(bp);
      if (gl.getProgramParameter(bp, gl.LINK_STATUS)) {
        this._blurPr = bp;
        this._blurLoc = {
          src: gl.getUniformLocation(bp, 'uSrc'),
          step: gl.getUniformLocation(bp, 'uStep'),
          sigma: gl.getUniformLocation(bp, 'uSigma'),
          pos: gl.getAttribLocation(bp, 'aPos')
        };
      } else console.warn('[liquid] blur', gl.getProgramInfoLog(bp));
    }
    this._painted = false;
    this._tries = 0;
    this._gen = (this._gen || 0) + 1;       
    this._loadWall(this._wallSrc || this.getAttribute('wallpaper'));
    return true;
  };

  

  LiquidStage.prototype._gate = function () {
    var self = this;
    if (!('IntersectionObserver' in window)) { this._initGL(); return; }
    this._io = new IntersectionObserver(function (es) {
      self._vis = es[es.length - 1].isIntersecting;
      if (self._vis) {
        if (!self._gl) { self._initGL(); return; }
        self._revive();
      } else if (self._gl && self._pr && self._ext && !self._gl.isContextLost()) {
         
        self._parked = true;
        self._ext.loseContext();
      }
    }, { rootMargin: '250px' });
    this._io.observe(this);
  };

  

  LiquidStage.prototype._revive = function () {
    if (!this._gl || !this._gl.isContextLost() || !this._ext) return;
     
    if ((this._tries || 0) > 8) { document.documentElement.setAttribute('data-liqgl', '0'); return; }
    var now = performance.now();
    if (this._tryAt && now - this._tryAt < 500) return;
    this._tryAt = now; this._tries = (this._tries || 0) + 1;
    this._ext.restoreContext();
  };

  LiquidStage.prototype.disconnectedCallback = function () {
    cancelAnimationFrame(this._raf);
    if (this._mo) this._mo.disconnect();
    if (this._io) this._io.disconnect();
    this._up = false;
  };

  LiquidStage.prototype._loadWall = function (src) {
    if (!src) return;
    this._wallSrc = src;                    
    var self = this, gl = this._gl, im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      if (!gl || gl.isContextLost() || gl !== self._gl) return;
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      self._srcTex = t; self._srcSize = [im.naturalWidth, im.naturalHeight];
      self._blurKey = null;                 
      self._tex = t; self._texSize = self._srcSize.slice();
      self._texGen = (self._texGen || 0) + 1;   
      self._buildBlur();
    };
    im.src = src;
  };

  

  LiquidStage.prototype._buildBlur = function () {
    var gl = this._gl;
    if (!gl || gl.isContextLost() || !this._srcTex) return;
    var amt = Math.max(0, Math.min(1, num(this, 'bg-blur', 0)));
    var key = amt.toFixed(3) + '|' + this._srcSize.join('x');
    if (this._blurKey === key) return;
    this._blurKey = key;
    this._texGen = (this._texGen || 0) + 1;     
    if (amt <= 0.004 || !this._blurPr) {          
      this._tex = this._srcTex; this._texSize = this._srcSize.slice();
      return;
    }
    var sw = this._srcSize[0], sh = this._srcSize[1];
    

    var low = amt < 0.1 ? amt / 0.1 : 1;                           
    var cap = low < 1 ? Math.round(512 / Math.max(low, 0.25)) : 512;   
    var k = Math.min(1, cap / Math.max(sw, sh));
    var W = Math.max(4, Math.round(sw * k)), H = Math.max(4, Math.round(sh * k));
    var rt = this._ensureRT(W, H);
    if (!rt) { this._tex = this._srcTex; this._texSize = this._srcSize.slice(); return; }
    var L = this._blurLoc;
    gl.useProgram(this._blurPr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._vbo);
    gl.enableVertexAttribArray(L.pos);
    gl.vertexAttribPointer(L.pos, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, W, H);
    gl.uniform1f(L.sigma, low < 1 ? Math.max(0.35, 2.6 * low) : 2.6);   
    gl.uniform1i(L.src, 0);
    gl.activeTexture(gl.TEXTURE0);
    

    var passes = Math.max(1, Math.round(amt * 10));
    var srcTex = this._srcTex;
    for (var p = 0; p < passes; p++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt[0].fb);      
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform2f(L.step, 1 / W, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt[1].fb);      
      gl.bindTexture(gl.TEXTURE_2D, rt[0].tex);
      gl.uniform2f(L.step, 0, 1 / H);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      srcTex = rt[1].tex;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    

    gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    this._tex = srcTex; this._texSize = [W, H];
     
    gl.useProgram(this._pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._vbo);
    var a = gl.getAttribLocation(this._pr, 'aPos');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  };

  LiquidStage.prototype._ensureRT = function (W, H) {
    var gl = this._gl;
    if (this._rt && this._rt.w === W && this._rt.h === H) return this._rt;
    if (this._rt) this._rt.forEach(function (o) {
      gl.deleteFramebuffer(o.fb); gl.deleteTexture(o.tex);
    });
    var out = [];
    for (var i = 0; i < 2; i++) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      

      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        console.warn('[liquid] 离屏图建不起来，模糊退回 mipmap');
        return null;
      }
      out.push({ tex: t, fb: fb });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    out.w = W; out.h = H;
    this._rt = out;
    return out;
  };

  

  LiquidStage.prototype._scanSoon = function () {
    var self = this;
    if (this._pend) return;
    

    var now = performance.now();
    var wait = Math.max(0, 200 - (now - (this._scanAt || 0)));
    this._pend = 1;
    setTimeout(function () {
      self._pend = requestAnimationFrame(function () {
        self._pend = 0; self._scanAt = performance.now(); self._scan();
      });
    }, wait);
  };

  LiquidStage.prototype._scan = function () {
    

    var sel = this.getAttribute('hosts');
    var self = this;
    if (!this._vio && 'IntersectionObserver' in window) {
      this._vio = new IntersectionObserver(function (es) {
        for (var q = 0; q < es.length; q++) {
          var s2 = self._state.get(es[q].target);
          if (s2) s2.vis = es[q].isIntersecting;
        }
      }, { rootMargin: '80px' });
    }
    var list = Array.prototype.slice.call(
      sel ? document.querySelectorAll(sel) : this.querySelectorAll('[data-glass]'));
    

    

    

    var must = [], rest = [];
    for (var q2 = 0; q2 < list.length; q2++) {
      (list[q2].hasAttribute('data-drag') ? must : rest).push(list[q2]);
    }
    this._hosts = must.concat(rest.slice(0, Math.max(0, 72 - must.length)));
    this._hosts.forEach(function (el) {
      if (self._state.has(el)) return;
      self._state.set(el, {
        press: new Spring(0, 0.28, 1.0),
        sx: new Spring(0, 0.34, 0.72),   
        sy: new Spring(0, 0.34, 0.72),
        sw: new Spring(0, 0.42, 1.0)     
      });
      

      if (el.hasAttribute('data-drag') && getComputedStyle(el).position === 'static') {
        el.style.position = 'relative';
      }
       
      if (el.hasAttribute('data-drag')) {
        var s = self._state.get(el);
        s.x = new Spring(num(el, 'data-x', 0), 0.34, 1.0);
        s.y = new Spring(num(el, 'data-y', 0), 0.34, 1.0);
      }
      if (el.hasAttribute('data-press')) self._pressable(el);
    });
    

    if (this._vio) {
      this._vio.disconnect();
      for (var v = 0; v < this._hosts.length; v++) this._vio.observe(this._hosts[v]);
    }
  };

   
  LiquidStage.prototype._pressable = function (el) {
    var self = this;
    var down = function () { self._state.get(el).press.to(1); };
    var up = function () { self._state.get(el).press.to(0); };
    el.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { el.addEventListener(t, up); });
  };

   
  LiquidStage.prototype._bindDrag = function () {
    var self = this;
    var drag = null;
    this.addEventListener('pointerdown', function (e) {
      var el = e.target.closest ? e.target.closest('[data-drag]') : null;
      if (!el || !self._state.has(el)) return;
      el.setPointerCapture(e.pointerId);
      var st = self._state.get(el);
      drag = { el: el, st: st, px: e.clientX, py: e.clientY,
               ox: st.x.x, oy: st.y.x, hist: [], axis: el.getAttribute('data-drag') };
      st.press.to(1);
      el.setAttribute('data-dragging', '1');
      e.preventDefault();
    });
    this.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var st = drag.st, dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      var nx = drag.ox + (drag.axis === 'y' ? 0 : dx);
      var ny = drag.oy + (drag.axis === 'x' ? 0 : dy);
      var lim = self._limits(drag.el);
      if (nx < lim.x0) nx = lim.x0 + rubber(nx - lim.x0, 120);
      if (nx > lim.x1) nx = lim.x1 + rubber(nx - lim.x1, 120);
      if (ny < lim.y0) ny = lim.y0 + rubber(ny - lim.y0, 120);
      if (ny > lim.y1) ny = lim.y1 + rubber(ny - lim.y1, 120);
      if (drag.axis !== 'y') st.x.set(nx);
      if (drag.axis !== 'x') st.y.set(ny);
      drag.hist.push({ t: performance.now(), x: st.x.x, y: st.y.x });
      if (drag.hist.length > 6) drag.hist.shift();
      if (drag.el.__onDrag) {
        

        var lock = drag.el.__onDrag(st.x.x, st.y.x);
        if (typeof lock === 'number') st.y.to(lock);
      }
      e.preventDefault();
    });
    var end = function (e) {
      if (!drag) return;
      var st = drag.st, h = drag.hist;
      var vx = 0, vy = 0;
      if (h.length > 1) {
        var A = h[0], B = h[h.length - 1], dt = Math.max(1, B.t - A.t);
        vx = (B.x - A.x) / dt * 1000; vy = (B.y - A.y) / dt * 1000;
      }
      var el = drag.el;
      var tx = st.x.x + project(vx), ty = st.y.x + project(vy);
      var home = el.hasAttribute('data-home');
      var snap = el.__snap ? el.__snap(tx, ty, vx, vy)
               : home ? { x: 0, y: 0 } : { x: st.x.t, y: st.y.t };
      
      var bouncy = Math.abs(vx) + Math.abs(vy) > 260;
      st.x.z = st.y.z = bouncy ? 0.78 : 1.0;
      st.x.v = vx; st.y.v = vy;
      st.x.to(snap.x); st.y.to(snap.y);
      st.press.to(0);
      el.removeAttribute('data-dragging');
      drag = null;
    };
    this.addEventListener('pointerup', end);
    this.addEventListener('pointercancel', end);
  };

  LiquidStage.prototype._limits = function (el) {
    var a = (el.getAttribute('data-bounds') || '').split(',').map(Number);
    if (a.length === 4) return { x0: a[0], x1: a[1], y0: a[2], y1: a[3] };
    return { x0: -1e5, x1: 1e5, y0: -1e5, y1: 1e5 };
  };

  LiquidStage.prototype._frame = function (dt) {
    var gl = this._gl, cv = this._cv;
    if (!gl || !this._pr || !this._tex || gl.isContextLost()) return;
    var r = this.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = this._dprCap || (this._dprCap = Math.min(2, window.devicePixelRatio || 1));
    

    this._ema = this._ema == null ? dt : this._ema * 0.9 + dt * 0.1;
    if (this._ema > 0.026 && this._dprCap > 1.0) {
      this._dprCap = Math.max(1.0, this._dprCap - 0.25);
      this._ema = 0.016;
      console.warn('[liquid] 帧时间偏高，画布分辨率降到', this._dprCap);
    }
    var W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    

    this._buildBlur();
    gl.viewport(0, 0, W, H);
    gl.useProgram(this._pr);

    var shapes = new Float32Array(MAX * 4), metas = new Float32Array(MAX * 4);
    var opts = new Float32Array(MAX * 4), n = 0;
    var self = this;
    function push(cx, cy, hw, hh, rad, thick, tint, shadow, sdN, isFrost, bodyF, rimMul) {
      if (n >= MAX) return;
      shapes[n * 4] = cx; shapes[n * 4 + 1] = cy; shapes[n * 4 + 2] = hw; shapes[n * 4 + 3] = hh;
      metas[n * 4] = rad; metas[n * 4 + 1] = thick; metas[n * 4 + 2] = tint;
      metas[n * 4 + 3] = shadow == null ? 1 : shadow;      
      opts[n * 4] = sdN; opts[n * 4 + 1] = isFrost;
      opts[n * 4 + 2] = bodyF || 0;                        
      opts[n * 4 + 3] = rimMul == null ? 1 : rimMul;
      n++;
    }
    var cands = [], midY = r.height / 2;
     
    var tmul = Math.max(0.2, Math.min(1.5, num(this, 'thick-mul', 1)));
    

    var shMul = Math.max(0, Math.min(2, num(this, 'shadow', 1)));
    this._hosts.forEach(function (el) {
      var st = self._state.get(el); if (!st) return;
      st.press.step(dt);
      if (st.x) { st.x.step(dt); st.y.step(dt);
        el.style.transform = 'translate(' + st.x.x.toFixed(2) + 'px,' + st.y.x.toFixed(2) + 'px)';
        

        st.sx.to(Math.min(0.34, Math.abs(st.x.v) / 2200));
        st.sy.to(Math.min(0.34, Math.abs(st.y.v) / 2200));
        var swell = parseFloat(el.getAttribute('data-swell'));
        if (isFinite(swell) && swell > 0) {
          var sp = Math.hypot(st.x.v, st.y.v);
          st.sw.to(swell * Math.min(1, sp / 700));
        }
      }
      st.sw.step(dt);
      st.sx.step(dt); st.sy.step(dt);
    });
    

    this._hosts.forEach(function (el) {
      var st = self._state.get(el); if (!st) return;
      

      if (st.vis === false) return;
      

      if (el.hasAttribute('data-nogl')) return;
      var pg = el.closest ? el.closest('.page') : null;
      if (pg && !pg.classList.contains('on')) return;
      var sb = el.closest ? el.closest('.sub, .drawer, .sheet') : null;
      if (sb && !sb.classList.contains('on')) return;
      var b = el.getBoundingClientRect();
      if (b.width < 8 || b.height < 8) return;
      if (b.bottom < r.top - 40 || b.top > r.bottom + 40) return;
      cands.push({ el: el, st: st, b: b,
                   d: Math.abs(b.top - r.top + b.height / 2 - midY),
                   frost: el.hasAttribute('data-frost') });
    });
     
    cands.sort(function (a, b) { return (b.frost - a.frost) || (a.d - b.d); });
    cands.length = Math.min(cands.length, MAX);
    cands.forEach(function (c) {
      var el = c.el, st = c.st, b = c.b;
      var cx = (b.left - r.left + b.width / 2) * dpr;
      var cy = (b.top - r.top + b.height / 2) * dpr;
      var press = st.press.x;
      var sw = st.sw.x;
      var hw = b.width / 2 * dpr * (1 + sw + st.sx.x - st.sy.x * 0.25 - press * 0.035);
      var hh = b.height / 2 * dpr * (1 + sw + st.sy.x - st.sx.x * 0.25 - press * 0.035);
      var rad = parseFloat(el.getAttribute('data-radius'));
       
      if (!isFinite(rad)) {
        if (st.rad == null || st.radGen !== self._gen) {
          st.rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 18;
          st.radGen = self._gen;
        }
        rad = st.rad;
      }
      rad = Math.min(rad * dpr, Math.min(hw, hh));
      
      

      var round = rad >= Math.min(hw, hh) * 0.96;
      var sdN = round ? 2 : 4;
      var thick = Math.min(Math.min(hw, hh) * 0.62,
                           Math.max(7 * dpr, Math.min(hw, hh) * 0.40)) * tmul;
      var tint = (parseFloat(el.getAttribute('data-tint')) || 0) + press * 0.05;
      var frost = c.frost ? 1 : 0;
      

      var bodyF = parseFloat(el.getAttribute('data-blur')) || 0;
      var shadow = el.hasAttribute('data-noshadow') ? 0 : shMul;
      

      var rimMul = el.hasAttribute('data-clear') ? 0.10 : 1;
      push(cx, cy, hw, hh, rad, thick, tint, shadow, sdN, frost, bodyF, rimMul);
    });

    

    var fp = W + ',' + H + ',' + n + ',' + (this._texGen || 0) + ',' + this._blurKey + ',' + bgY(this) + ',' +
      Array.prototype.map.call(this.attributes, function (a) { return a.name + '=' + a.value; }).join(';') + ',' +
      Array.prototype.join.call(shapes.subarray(0, n * 4)) + ',' +
      Array.prototype.join.call(metas.subarray(0, n * 4)) + ',' +
      Array.prototype.join.call(opts.subarray(0, n * 4));
    var fpNow = performance.now();
    if (this._painted && fp === this._fp && fpNow - (this._fpAt || 0) < 2000) { this._idleN = (this._idleN || 0) + 1; return; }
    this._fp = fp; this._fpAt = fpNow; this._drawN = (this._drawN || 0) + 1;
    var L = this._loc;
    gl.uniform2f(L.uRes, W, H);
    var ts = this._texSize;
    var s = Math.max(W / ts[0], H / ts[1]);
    var dw = ts[0] * s, dh = ts[1] * s;
    gl.uniform2f(L.uBgOrigin, (W - dw) / 2, (H - dh) * bgY(this));
    gl.uniform2f(L.uBgSize, dw, dh);
    gl.uniform1f(L.uTexPx, dw / Math.max(1, ts[0]));   
    gl.uniform4fv(L.uShape, shapes);
    gl.uniform4fv(L.uMeta, metas);
    gl.uniform4fv(L.uOpt, opts);
    gl.uniform1f(L.uFrostLevel, num(this, 'frost-level', 0.42));
    gl.uniform1f(L.uFrostTint, num(this, 'frost-tint', 0.20));
    var ac = hex(this.getAttribute('accent') || '#b5533a');
    gl.uniform3f(L.uAccent, ac[0], ac[1], ac[2]);
    gl.uniform1i(L.uCount, n);
    gl.uniform1f(L.uMerge, (parseFloat(this.getAttribute('merge')) || 0) * dpr);
    var la = (parseFloat(this.getAttribute('light')) || 128) * Math.PI / 180;
    gl.uniform2f(L.uLight, Math.cos(la), Math.sin(la));
    gl.uniform1f(L.uIor, parseFloat(this.getAttribute('ior')) || 1.44);
    gl.uniform1f(L.uDisp, num(this, 'dispersion', 0.030));
    gl.uniform1f(L.uRefract, num(this, 'refract', 1.75));
     
    gl.uniform1f(L.uRimIn, num(this, 'rim-in', 1.0));
    gl.uniform1f(L.uRimOut, num(this, 'rim-out', 0.65));
    

    var maxLod = Math.log2(Math.max(ts[0], ts[1])) - 2.0;
    gl.uniform1f(L.uBgBlur, 0);
    gl.uniform1f(L.uFrostRim, num(this, 'frost-rim', 0.55));
    gl.uniform1f(L.uFrostBody, num(this, 'frost-body', 0.04));
    gl.uniform1f(L.uTint, num(this, 'tint', 0.05));
    gl.uniform1f(L.uSpec, num(this, 'specular', 1));
    gl.uniform1f(L.uMaxLod, maxLod);
    var dark = this.getAttribute('tone') === 'dark';
    gl.uniform3f(L.uTintCol, dark ? 0.10 : 1.0, dark ? 0.11 : 1.0, dark ? 0.14 : 1.0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._tex);
    gl.uniform1i(L.uBg, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    

    if (!this._painted) {
      this._painted = true;
      document.documentElement.setAttribute('data-liqgl', '1');
    }
  };

  

  function num(el, a, d) {
    var keys = [a, a.replace(/-/g, ''), 'data-' + a];
    for (var i = 0; i < keys.length; i++) {
      var v = parseFloat(el.getAttribute(keys[i]));
      if (isFinite(v)) return v;
    }
    return d;
  }
  function hex(s) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(s).trim());
    if (!m) return [0.71, 0.33, 0.23];
    var v = parseInt(m[1], 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  function bgY(el) {
    var v = parseFloat(el.getAttribute('data-bg-y'));
    if (!isFinite(v)) v = parseFloat(el.getAttribute('bg-y'));
    return isFinite(v) ? v : 0.32;
  }
   
  LiquidStage.prototype.invalidate = function () { this._gen = (this._gen || 0) + 1; };
  LiquidStage.prototype.spring = function (el) { return this._state.get(el); };
  LiquidStage.prototype.setWallpaper = function (src) { this._loadWall(src); };

  if (!customElements.get('liquid-stage')) customElements.define('liquid-stage', LiquidStage);
  window.LiquidSpring = Spring;
  window.liquidProject = project;
})();
