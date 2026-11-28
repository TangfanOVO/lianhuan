/* ================= glasswork（kubai087/glasswork，MIT）——搬进来，把 export 去掉、各自包一层 =================
   refract.js 改了两处（标着「连环改」）：最多几块做成参数；keep 为负时只画边上那一圈。
   Copyright (c) 2026 Kubai087 · MIT License · https://github.com/kubai087/glasswork（许可全文在 xin/LICENSE-glasswork.txt）
   lens.js：边缘折射（Chromium 用 SVG 位移图放进 backdrop-filter）
   refract.js：同样的折射用 WebGL 画（Safari / iOS / Firefox，PWA 装到手机上走这条）
   adapt.js：读玻璃底下那块壁纸，挑字色、挑浓淡、算最少要多厚字才看得清 */
const GW_LENS = (() => {
/*
 * The rim lens of Lumno's liquid glass, as a standalone module.
 *
 *   import { liquidGlass } from './lens.js';
 *   const lens = liquidGlass(element, { rim: 40, edge: 1.1, power: 2.6, dispersion: 0.15 });
 *   lens.update({ rim: 32 });   // change any option later
 *   lens.destroy();
 *
 * The wallpaper behind a surface's rim bends inward, the way the edge of a
 * thick glass slab refracts, and splits slightly into its colors there. An
 * SVG displacement map drives the bend through `backdrop-filter: url(#…)`,
 * which only Chromium draws; everywhere else nothing happens and the
 * CSS-only glass stays. The element must put `var(--glass-lens,)` last in
 * its backdrop-filter:
 *
 *   backdrop-filter: blur(2px) saturate(180%) var(--glass-lens,);
 *
 * Ported from lumno-extension (src/domain/liquid-glass-lens.ts and
 * src/newtab/dom/liquid-glass.ts). The map is a nine-slice lens: only the
 * rim bends, and a rim depends on the corner's radius and shape and the
 * rim's width alone, so a lens is four corner tiles and four one-pixel edge
 * strips (stretched along the sides) over a flat middle. The tiles are built
 * and decoded once per rim and shared by every surface; a surface that
 * resizes only moves its tiles.
 */

const LENS_DEFAULTS = {
  // The widest the rim gets, in CSS pixels. Small surfaces narrow it to a
  // third and a half of their short side, so they keep a flat middle.
  rim: 40,
  // How far inward the very edge samples the scene, in rim widths.
  edge: 1.1,
  // How fast the bend falls off across the rim: (1 - d / rim) ^ power.
  power: 2.6,
  // Red bends this much further and blue this much less; 0 for one pass.
  dispersion: 0.15,
  // The corner's radius in pixels and its superellipse exponent (2 is a
  // circle, 2^k is CSS superellipse(k)); read from the element when null.
  radius: null,
  corner: null,
  // Turns the lens off without destroying it.
  enabled: true,
  // The custom property the filter goes in.
  property: '--glass-lens',
};

// A circular corner's exponent (CSS corner-shape: round).
const ROUND_CORNER = 2;

// Too small a surface has no flat middle to look through.
const LENS_MIN_PX = 32;

// While the rim keeps changing (a slider being dragged, a window being
// resized), the lens already there bends to the new width and the new
// tiles are built once it has been still this long.
const SETTLE_MS = 140;

const SVG = 'http://www.w3.org/2000/svg';

// Only Chromium draws url() in backdrop-filter. Firefox parses it and draws
// nothing; Safari (and every browser on iOS) draws none of it either.
function isLensSupported() {
  if (typeof CSS === 'undefined' || !CSS.supports?.('backdrop-filter', 'url(#a)')) return false;
  const ua = navigator.userAgent;
  return /Chrome\//.test(ua) && !/Firefox\//.test(ua);
}

// The superellipse exponent of a computed CSS corner-shape. round is a
// circle and squircle is superellipse(2); anything else reads as round.
function cornerExponent(shape) {
  const value = String(shape || '').trim();
  if (value === 'squircle') return 4;
  const match = /^superellipse\(\s*([^)\s]+)\s*\)$/.exec(value);
  const k = match ? Number(match[1]) : Number.NaN;
  return Number.isFinite(k) && k >= 0 ? 2 ** k : ROUND_CORNER;
}

// ---------- The map ----------

// How much of the rim's bend a point keeps, `depth` of the way across it.
function rimStrength(depth, power) {
  return depth >= 1 ? 0 : (1 - Math.max(0, depth)) ** power;
}

// The rim's contours run from the outline (depth 0) to the rim's inner edge
// (depth 1), each the outline inset by that share of the rim. A corner
// tighter than the rim widens its inner contours toward one as wide as the
// rim, so the bend turns the corner smoothly instead of snapping along the
// diagonal (a seam the color split would light).
function contourRadius(depth, radius, bezel) {
  if (radius >= bezel) return radius - depth * bezel;
  return (1 - depth) * (radius + (bezel - radius) * depth * (2 - depth));
}

function isWithinContour(x, y, depth, radius, bezel, corner) {
  const inset = depth * bezel;
  if (x < inset || y < inset) return false;
  const curve = contourRadius(depth, radius, bezel);
  const center = inset + curve;
  if (x >= center || y >= center) return true;
  return ((center - x) / curve) ** corner + ((center - y) / curve) ** corner <= 1;
}

// The inward bend at a point `x` and `y` from a corner's two edges.
function bendNearCorner(x, y, radius, bezel, corner, power) {
  if (isWithinContour(x, y, 1, radius, bezel, corner)) return [0, 0];
  let depth = 0;
  if (isWithinContour(x, y, 0, radius, bezel, corner)) {
    // The contours are nested, so the depth a point lies at is found by halving.
    let low = 0;
    let high = 1;
    // 14 halvings place a point within 1/16000 of the rim: finer than a pixel.
    for (let step = 0; step < 14; step += 1) {
      const middle = (low + high) / 2;
      if (isWithinContour(x, y, middle, radius, bezel, corner)) low = middle;
      else high = middle;
    }
    depth = low;
  }
  const strength = rimStrength(depth, power);
  const curve = contourRadius(depth, radius, bezel);
  const center = depth * bezel + curve;
  if (x < center && y < center && curve > 0) {
    // Across the corner's curve: along its normal.
    const nx = Math.max(0, (center - x) / curve) ** (corner - 1);
    const ny = Math.max(0, (center - y) / curve) ** (corner - 1);
    const length = Math.hypot(nx, ny) || 1;
    return [(nx / length) * strength, (ny / length) * strength];
  }
  return x < y ? [strength, 0] : [0, strength];
}

// Inward offset at a point: unit direction times strength (1 at the rim's
// outer edge, 0 in the flat middle).
function rimDisplacement(x, y, width, height, { bezel, radius, corner = ROUND_CORNER, power = LENS_DEFAULTS.power }) {
  const rim = Math.min(bezel, height / 2, width / 2);
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const [inwardX, inwardY] = bendNearCorner(Math.min(x, width - x), Math.min(y, height - y), r, rim, corner, power);
  if (inwardX === 0 && inwardY === 0) return [0, 0];
  return [x < width / 2 ? inwardX : -inwardX, y < height / 2 ? inwardY : -inwardY];
}

// Where each tile sits on a surface of this size: corners (top left, top
// right, bottom left, bottom right) then edges (top, bottom, left, right).
function lensLayout(width, height, size) {
  const across = Math.max(1, width - size * 2);
  const down = Math.max(1, height - size * 2);
  return [
    [0, 0, size, size],
    [width - size, 0, size, size],
    [0, height - size, size, size],
    [width - size, height - size, size, size],
    [size, 0, across, size],
    [size, height - size, across, size],
    [0, size, size, down],
    [width - size, size, size, down],
  ];
}

// The tiles' pixels, read off a probe surface one pixel wider than two
// tiles. Red is the sideways bend and green the vertical one, 128 none.
function tilePixels(radius, bezel, corner, power) {
  const size = Math.max(1, Math.ceil(Math.max(radius, bezel)));
  const probe = size * 2 + 1;
  const geometry = { bezel, radius, corner, power };
  return {
    size,
    tiles: lensLayout(probe, probe, size).map(([left, top, w, h]) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const [dx, dy] = rimDisplacement(left + x + 0.5, top + y + 0.5, probe, probe, geometry);
          const i = (y * w + x) * 4;
          data[i] = Math.round(128 + dx * 127);
          data[i + 1] = Math.round(128 + dy * 127);
          data[i + 2] = 128;
          data[i + 3] = 255;
        }
      }
      return { width: w, height: h, data };
    }),
  };
}

// Tiles for one rim, as decoded PNG data URLs: a filter whose images are
// still decoding draws without its blur, so no surface points at one early.
const tileCache = new Map();
const TILE_CACHE_MAX = 48;

function lensTiles(radius, bezel, corner, power) {
  const key = `${radius}:${bezel}:${corner.toFixed(3)}:${power.toFixed(3)}`;
  let entry = tileCache.get(key);
  if (entry) {
    // Most recently used last.
    tileCache.delete(key);
    tileCache.set(key, entry);
    return entry;
  }
  const { size, tiles } = tilePixels(radius, bezel, corner, power);
  // Encoded with toBlob, which compresses off the main thread, and kept as
  // object URLs for as long as the page lives (a rim's tiles are small).
  entry = Promise.all(tiles.map((tile) => {
    const canvas = document.createElement('canvas');
    canvas.width = tile.width;
    canvas.height = tile.height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(tile.width, tile.height);
    image.data.set(tile.data);
    context.putImageData(image, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png')).then(async (blob) => {
      const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode().catch(() => {});
      return url;
    });
  })).then((urls) => ({ size, urls }));
  tileCache.set(key, entry);
  while (tileCache.size > TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value);
  return entry;
}

// ---------- The filter ----------

function node(tag, attrs, parent) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  parent?.append(el);
  return el;
}

let filterCount = 0;

// The lens tiles over a flat flood make the map; the backdrop is displaced
// by it once, or once per color channel by its own share of the bend, the
// three added back together (screen on single channels is a sum). Each
// filter gets an <svg> of its own: adding one to an <svg> that holds others
// can make Chrome reload all their images, and a backdrop naming a filter
// whose images are reloading drops its blur.
function buildFilter(width, height, tiles, split) {
  const id = `liquid-glass-lens-${++filterCount}`;
  const host = node('svg', {
    'aria-hidden': 'true', width: 0, height: 0,
    style: 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none',
  });
  const filter = node('filter', {
    id, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: 0, y: 0, width, height,
  }, host);
  node('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' }, filter);
  const rects = lensLayout(width, height, tiles.size);
  const pieces = rects.map(([x, y, w, h], index) => node('feImage', {
    href: tiles.urls[index], preserveAspectRatio: 'none', x, y, width: w, height: h, result: `t${index}`,
  }, filter));
  const merge = node('feMerge', { result: 'map' }, filter);
  node('feMergeNode', { in: 'flat' }, merge);
  rects.forEach((_, index) => node('feMergeNode', { in: `t${index}` }, merge));
  const passes = [];
  const pass = () => {
    passes.push({
      el: node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: 0 }, filter),
    });
  };
  if (split) {
    ['r', 'g', 'b'].forEach((name, channel) => {
      pass();
      // Keeps this channel and alpha: a 1 on the 4x5 matrix's diagonal.
      const keep = Array.from({ length: 20 }, (_, cell) => Number(cell === channel * 6 || cell === 18)).join(' ');
      node('feColorMatrix', { type: 'matrix', values: keep, result: name }, filter);
    });
    node('feBlend', { in: 'r', in2: 'g', mode: 'screen' }, filter);
    node('feBlend', { in2: 'b', mode: 'screen' }, filter);
  } else {
    pass();
  }
  document.body.append(host);
  return { id, host, filter, pieces, passes, tiles };
}

function placeFilter(lens, width, height) {
  lens.filter.setAttribute('width', width);
  lens.filter.setAttribute('height', height);
  lensLayout(width, height, lens.tiles.size).forEach(([x, y, w, h], index) => {
    const piece = lens.pieces[index];
    piece.setAttribute('x', x);
    piece.setAttribute('y', y);
    piece.setAttribute('width', w);
    piece.setAttribute('height', h);
  });
}

// ---------- A surface ----------

/*
 * Gives `el` a rim lens in its --glass-lens property and keeps it fitted as
 * the element resizes. Returns { supported, bezel, update(options),
 * refresh(), destroy() }.
 */
function liquidGlass(el, options = {}) {
  let opts = { ...LENS_DEFAULTS, ...options };
  const supported = isLensSupported();
  let current = null; // { key, lens, width, height }
  let token = 0;
  let frame = 0;
  let lastChange = 0;
  let settle = 0;
  let observer = null;
  const api = {
    supported,
    bezel: 0,
    update(next = {}) {
      opts = { ...opts, ...next };
      schedule();
    },
    refresh: () => schedule(),
    destroy,
  };
  if (!supported) {
    // Nothing to draw: every call is a no-op.
    api.update = () => {};
    api.refresh = () => {};
    api.destroy = () => {};
    return api;
  }

  function clear() {
    token += 1;
    el.style.removeProperty(opts.property);
    current?.lens.host.remove();
    current = null;
  }

  function setScale(lens, bezel) {
    const scale = 2 * opts.edge * bezel;
    const split = lens.passes.length > 1;
    lens.passes.forEach((p, channel) => {
      const share = split ? 1 + (1 - channel) * opts.dispersion : 1;
      p.el.setAttribute('scale', (scale * share).toFixed(1));
    });
  }

  async function fit() {
    frame = 0;
    const width = Math.round(el.offsetWidth);
    const height = Math.round(el.offsetHeight);
    if (!opts.enabled || width < LENS_MIN_PX || height < LENS_MIN_PX) {
      clear();
      return;
    }
    const style = getComputedStyle(el);
    const cssRadius = Number.parseFloat(style.borderTopLeftRadius) || 0;
    const radius = Math.round(Math.min(opts.radius ?? cssRadius, width / 2, height / 2));
    const corner = opts.corner ?? cornerExponent(style.getPropertyValue('corner-top-left-shape'));
    const bezel = Math.round(Math.max(4, Math.min(opts.rim, Math.min(width, height) / 3.5)));
    const split = opts.dispersion > 0;
    const key = `${radius}:${bezel}:${corner.toFixed(3)}:${opts.power.toFixed(3)}:${split}`;
    api.bezel = bezel;
    if (current?.key === key) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      return;
    }
    const now = performance.now();
    const settling = current && now - lastChange < SETTLE_MS;
    lastChange = now;
    if (settling) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      clearTimeout(settle);
      settle = setTimeout(schedule, SETTLE_MS);
      return;
    }
    // New tiles can take a few frames; until then the lens in use covers
    // the new size, so no part of the surface goes without it.
    if (current && (current.width !== width || current.height !== height)) {
      placeFilter(current.lens, width, height);
      current.width = width;
      current.height = height;
      setScale(current.lens, bezel);
    }
    const mine = ++token;
    const tiles = await lensTiles(radius, bezel, corner, opts.power);
    if (mine !== token) return;
    const lens = buildFilter(width, height, tiles, split);
    setScale(lens, bezel);
    const previous = current;
    current = { key, lens, width, height };
    el.style.setProperty(opts.property, `url(#${lens.id})`);
    // Let the new filter draw before the old one goes.
    if (previous) requestAnimationFrame(() => requestAnimationFrame(() => previous.lens.host.remove()));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(fit);
  }

  observer = new ResizeObserver(schedule);
  observer.observe(el);

  function destroy() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    clear();
  }

  schedule();
  return api;
}

  return { liquidGlass, isLensSupported, LENS_DEFAULTS };
})();
const GW_REFRACT = (() => {
/*
 * The glass's backdrop drawn in WebGL, for browsers that can't put an SVG
 * filter in backdrop-filter (Safari and every browser on iOS, Firefox).
 *
 * One canvas lies over the wallpaper and under the glass. It draws the
 * wallpaper again inside each glass surface only, as the material would
 * show it: the rim bending the scene inward (the same curve as lens.js:
 * the edge looks edge x rim x (1 - d / rim) ^ power inward), red bent a
 * little further than blue, then blur, saturation, contrast and
 * brightness. Elsewhere the canvas is clear and the wallpaper shows as it
 * is. The surfaces then draw their tint, rim light and ink over it without
 * a backdrop filter of their own.
 *
 *   const refraction = createRefraction(canvas, { source, surfaces });
 *   refraction.wake();   // something changed: draw for a moment
 *
 * source() returns the wallpaper element to draw (a video, an image or a
 * canvas), whether it moves, and whether something else says when it has
 * a new frame (frame(), for a canvas drawn elsewhere); surfaces() returns,
 * for each glass surface, its box in the canvas's CSS pixels and how to
 * draw it.
 *
 * It draws when the wallpaper has a new frame, so the glass never lags the
 * wallpaper around it: a video's own frames (requestVideoFrameCallback),
 * or frame() for a canvas. For a moment after wake() it draws every
 * display frame, so a dragged surface follows the pointer.
 */

const MAX0 = 8;   // 连环改：块数做成参数（消息要的块多），默认还是 8

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = (MAX) => `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uScale;
uniform vec4 uCover;
uniform int uCount;
uniform vec4 uRect[${MAX}];
uniform vec4 uShape[${MAX}];
uniform vec4 uTone[${MAX}];
uniform vec2 uMore[${MAX}];
out vec4 outColor;

// Signed distance to a rounded box (negative inside).
float box(vec2 p, vec2 hb, float r) {
  vec2 q = abs(p) - hb + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// The wallpaper at a point in CSS pixels, laid out as object-fit: cover.
vec3 scene(vec2 p) {
  return texture(uTex, clamp(p * uCover.xy + uCover.zw, 0.0, 1.0)).rgb;
}

// A small Gaussian blur of the given radius (CSS blur's standard
// deviation), from 12 samples on a spiral.
vec3 blurred(vec2 p, float radius) {
  if (radius < 0.6) return scene(p);
  vec3 sum = scene(p);
  float total = 1.0;
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float d = radius * 2.2 * sqrt((fi + 0.5) / 12.0);
    float a = fi * 2.39996;
    float w = exp(-(d * d) / (2.0 * radius * radius));
    sum += scene(p + vec2(cos(a), sin(a)) * d) * w;
    total += w;
  }
  return sum / total;
}

vec3 saturateBy(vec3 c, float s) {
  return vec3(
    (0.213 + 0.787 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 + 0.285 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 + 0.928 * s) * c.b);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCount) break;
    vec4 rect = uRect[i];
    vec2 hb = rect.zw * 0.5;
    vec2 local = p - rect.xy - hb;
    float radius = min(uShape[i].x, min(hb.x, hb.y));
    float d = box(local, hb, radius);
    if (d > 0.75) continue;
    // Inward, across the rim.
    float e = 0.5;
    vec2 grad = vec2(
      box(local + vec2(e, 0.0), hb, radius) - box(local - vec2(e, 0.0), hb, radius),
      box(local + vec2(0.0, e), hb, radius) - box(local - vec2(0.0, e), hb, radius));
    vec2 inward = -grad / max(length(grad), 1e-5);
    float rim = uShape[i].y;
    float depth = clamp(-d / rim, 0.0, 1.0);
    float amount = uShape[i].z * rim * pow(1.0 - depth, uShape[i].w);
    float split = uMore[i].y;
    vec4 tone = uTone[i];
    vec3 c;
    if (split > 0.0 && amount > 0.01) {
      c.r = blurred(p + inward * amount * (1.0 + split), tone.x).r;
      c.g = blurred(p + inward * amount, tone.x).g;
      c.b = blurred(p + inward * amount * (1.0 - split), tone.x).b;
    } else {
      c = blurred(p + inward * amount, tone.x);
    }
    c = saturateBy(c, tone.y);
    c = (c - 0.5) * tone.z + 0.5;
    c *= tone.w;
    float keep = uMore[i].x;
    c = saturateBy(c, abs(keep));
    float a = clamp(0.5 - d * uScale, 0.0, 1.0);
    // 连环改：keep 为负 = 只画边上那一圈（中间留给页面自己，后面滑过的字照样透出来）
    if (keep < 0.0) a *= 1.0 - smoothstep(0.55, 1.0, depth);
    outColor = vec4(clamp(c, 0.0, 1.0) * a, a);
    return;
  }
  outColor = vec4(0.0);
}`;

// How long a wake keeps drawing every display frame (a glide, a drag).
const AWAKE_MS = 800;

function createRefraction(canvas, { source, surfaces, max = MAX0 }) {
  const MAX = max;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const compile = (type, text) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG(MAX)));
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  const u = {
    res: at('uRes'), scale: at('uScale'), cover: at('uCover'), count: at('uCount'),
    rect: at('uRect'), shape: at('uShape'), tone: at('uTone'), more: at('uMore'),
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const rect = new Float32Array(MAX * 4);
  const shape = new Float32Array(MAX * 4);
  const tone = new Float32Array(MAX * 4);
  const more = new Float32Array(MAX * 2);

  let enabled = false;
  let frame = 0;
  let awakeUntil = 0;
  let hooked = null; // the video whose frames draw the glass
  let uploaded = null; // the still source last uploaded
  let failed = false;

  // A frame of the wallpaper into the texture: every frame for one that
  // moves, once for a still one. A wallpaper from another site without
  // CORS can't be read, and the page falls back to the CSS glass.
  function upload(el, moving) {
    if (!moving && uploaded === el) return true;
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
      uploaded = el;
      return true;
    } catch {
      return false;
    }
  }

  // fresh: the wallpaper has a new frame, so upload it even if it isn't
  // playing (a paused video that was seeked).
  function draw(fresh = false) {
    const { el, moving } = source() || {};
    const width = el && (el.videoWidth || el.naturalWidth || el.width);
    const height = el && (el.videoHeight || el.naturalHeight || el.height);
    const ready = width && height && !(el.readyState !== undefined && el.readyState < 2);
    if (!ready) return;
    if (!upload(el, moving || fresh)) {
      failed = true;
      canvas.dispatchEvent(new Event('refractionfailed'));
      return;
    }
    const scale = Math.min(devicePixelRatio || 1, 2);
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const w = Math.max(1, Math.round(cssWidth * scale));
    const h = Math.max(1, Math.round(cssHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // object-fit: cover, centred.
    const cover = Math.max(cssWidth / width, cssHeight / height);
    const dw = width * cover;
    const dh = height * cover;
    const list = surfaces().slice(0, MAX);
    list.forEach((s, i) => {
      rect.set([s.x, s.y, s.w, s.h], i * 4);
      shape.set([s.radius, s.rim, s.edge, s.power], i * 4);
      tone.set([s.blur, s.saturate, s.contrast, s.brightness], i * 4);
      more.set([s.keep, s.dispersion], i * 2);
    });
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.scale, scale);
    gl.uniform4f(u.cover, 1 / dw, 1 / dh, -(cssWidth - dw) / 2 / dw, -(cssHeight - dh) / 2 / dh);
    gl.uniform1i(u.count, list.length);
    gl.uniform4fv(u.rect, rect);
    gl.uniform4fv(u.shape, shape);
    gl.uniform4fv(u.tone, tone);
    gl.uniform2fv(u.more, more);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Each new frame of a playing video draws the glass, in step with it.
  function hookVideo(video) {
    if (hooked === video || !video.requestVideoFrameCallback) return;
    hooked = video;
    const onFrame = () => {
      if (hooked !== video || !enabled) return;
      draw(true);
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  }

  function loop(now) {
    frame = 0;
    if (!enabled || document.hidden) return;
    const src = source();
    const video = src?.el?.tagName === 'VIDEO' && src.el.requestVideoFrameCallback ? src.el : null;
    if (video) hookVideo(video);
    else hooked = null;
    // Moving wallpapers that say when they have a frame draw then; the rest
    // (a video without frame callbacks) draw on every display frame.
    const timed = Boolean(video) || src?.external;
    const awake = now < awakeUntil;
    if (awake || (src?.moving && !timed)) draw();
    if (awake || (src?.moving && !timed)) frame = requestAnimationFrame(loop);
  }

  function wake() {
    awakeUntil = performance.now() + AWAKE_MS;
    if (!frame && enabled) frame = requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', wake);

  return {
    get failed() {
      return failed;
    },
    setEnabled(on) {
      enabled = on;
      canvas.hidden = !on;
      if (on) {
        failed = false;
        uploaded = null;
        wake();
      }
    },
    // The wallpaper (a canvas drawn elsewhere) has a new frame.
    frame() {
      if (enabled && !document.hidden) draw(true);
    },
    // A new wallpaper: upload it afresh.
    reset() {
      uploaded = null;
      failed = false;
      wake();
    },
    wake,
  };
}

  return { createRefraction };
})();
const GW_ADAPT = (() => {
/*
 * Reading the wallpaper under a glass surface, and what the surface makes
 * of it. Ported from lumno-extension (newtab/wallpaper/wallpaper-adaptive-tone.ts
 * and domain/glass-legibility.ts).
 *
 * - sampler(): draws the wallpaper (an image or a video frame) the way CSS
 *   lays it out with object-fit: cover, small, and samples a 5 x 3 grid of
 *   points under a box, dropping the two darkest and two brightest.
 * - pickInk(): light text over a dark patch, dark text over a light one,
 *   with a band around the line so a surface never flickers at it.
 * - adapt(): how dense the tint should be and how much of the material's
 *   saturation boost to keep.
 * - tintFloor(): the least tint opacity at which the ink keeps 4.5:1 over
 *   the brightest (light ink) or darkest (dark ink) part of the patch.
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (v) => {
  const a = clamp(v, 0, 1);
  return a * a * (3 - 2 * a);
};
const luma = ([r, g, b]) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;
const chroma = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

// The scale the wallpaper is drawn at for sampling: plenty for a 5 x 3 grid
// under each surface, and little to copy back from the GPU.
const SAMPLE_SCALE = 0.125;

const XS = [0.18, 0.34, 0.5, 0.66, 0.82];
const YS = [0.24, 0.5, 0.76];

function sampler() {
  let canvas;
  let context;
  // A canvas that once drew an unreadable (cross-origin) image stays
  // unreadable, so it is replaced.
  const fresh = () => {
    canvas = document.createElement('canvas');
    context = canvas.getContext('2d', { willReadFrequently: true });
  };
  fresh();
  let pixels = null;
  let width = 1;
  let height = 1;

  const at = (x, y) => {
    const i = (clamp(Math.round(y * SAMPLE_SCALE), 0, height - 1) * width + clamp(Math.round(x * SAMPLE_SCALE), 0, width - 1)) * 4;
    return [pixels[i], pixels[i + 1], pixels[i + 2]];
  };

  return {
    // Draws `source` (img, video or canvas) as it covers a stage of this size.
    // Returns false when there is nothing to draw yet.
    capture(source, stageWidth, stageHeight) {
      const sw = source.videoWidth || source.naturalWidth || source.width;
      const sh = source.videoHeight || source.naturalHeight || source.height;
      if (!sw || !sh || (source.readyState !== undefined && source.readyState < 2)) return false;
      width = Math.max(1, Math.round(stageWidth * SAMPLE_SCALE));
      height = Math.max(1, Math.round(stageHeight * SAMPLE_SCALE));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const scale = Math.max(width / sw, height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      try {
        context.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
        pixels = context.getImageData(0, 0, width, height).data;
      } catch {
        // A cross-origin wallpaper can't be read.
        pixels = null;
        fresh();
        return false;
      }
      return true;
    },
    // Forgets the last wallpaper read, when there is none to read.
    clear() {
      pixels = null;
    },
    get ready() {
      return pixels !== null;
    },
    // A box in stage pixels: { x, y, w, h }.
    sample(box) {
      if (!pixels) return null;
      const grid = YS.flatMap((fy) => XS.map((fx) => {
        const color = at(box.x + box.w * fx, box.y + box.h * fy);
        return { color, luminance: luma(color) };
      }));
      const values = [...grid].sort((a, b) => a.luminance - b.luminance);
      const texture = values[values.length - 1].luminance - values[0].luminance;
      const kept = values.slice(2, -2);
      const mean = (pick) => kept.reduce((sum, v) => sum + pick(v), 0) / kept.length;
      return {
        luminance: mean((v) => v.luminance),
        texture,
        color: [0, 1, 2].map((i) => mean((v) => v.color[i])),
      };
    },
  };
}

// Light ink below the threshold. A surface that has an ink keeps it within
// `band` of the line.
function pickInk(luminance, previous, threshold = 0.5, band = 0.05) {
  const shift = previous === 'light' ? band : previous === 'dark' ? -band : 0;
  return luminance < threshold + shift ? 'light' : 'dark';
}

/*
 * density (0 thin, 1 dense): grows with texture and color, and as the
 * patch's brightness nears the ink's own. saturate: how much of the
 * material's saturation boost to keep; a vivid patch keeps less, or the
 * glass turns the wallpaper's color up.
 */
function adapt({ luminance, texture, color }, ink) {
  const near = ink === 'dark'
    ? smoothstep((0.8 - luminance) / 0.35)
    : smoothstep((luminance - 0.12) / 0.4);
  const c = chroma(color);
  return {
    density: clamp(near * 0.55 + texture * 0.7 + c * 0.3, 0, 1),
    saturate: clamp(1 - c * 0.75, 0.45, 1),
  };
}

// ---------- Legibility ----------

// Body text's contrast (WCAG AA).
const TEXT_CONTRAST = 4.5;
const INK_RGB = { light: [245, 245, 247], dark: [29, 29, 31] };
// Past this a plate stops reading as glass, and it reads anyway.
const MAX_FLOOR = 0.9;

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const relativeLuminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
function contrast(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const gray = (level) => {
  const v = Math.round(clamp(level, 0, 1) * 255);
  return [v, v, v];
};

/*
 * The least tint opacity (0-1) at which `ink` reads over a patch of mean
 * `luminance` whose brightest and darkest points are `texture` apart, with
 * a tint of brightness `tintLevel` (0-1) composited over it.
 */
function tintFloor(luminance, texture, ink, tintLevel) {
  const spread = clamp(Number(texture) || 0, 0, 1) / 2;
  const mean = clamp(Number(luminance) || 0, 0, 1);
  const backdrop = ink === 'light' ? Math.min(1, mean + spread) : Math.max(0, mean - spread);
  const reads = (alpha) => contrast(INK_RGB[ink], gray(backdrop + (tintLevel - backdrop) * alpha)) >= TEXT_CONTRAST;
  if (reads(0)) return 0;
  if (!reads(MAX_FLOOR)) return MAX_FLOOR;
  let low = 0;
  let high = MAX_FLOOR;
  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2;
    if (reads(middle)) high = middle;
    else low = middle;
  }
  return high;
}

  return { sampler, pickInk, adapt, tintFloor, luma };
})();
