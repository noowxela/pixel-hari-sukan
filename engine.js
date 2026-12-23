'use strict';
// Pixel Hari Sukan engine: renderer, scenery, people, HUD and sound, shared by every game as globals.
// Load it after the page markup (it needs #c, #big, #small, #status), then shell.js, then the game.
/* Pixel renderer adapted from Pixel Plays engine.js (github.com/amirmushichge/pixel-plays).
   MIT License. Copyright (c) 2026 Amir Mushich.
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
   permit persons to whom the Software is furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in all copies or substantial portions of
   the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS
   OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
const W = 360, H = 280, S = 10;
const SIN = 0.5, COS = Math.sqrt(3) / 2, R2 = Math.SQRT2;
let OX = W / 2, OY = H / 2, SHADOW_X = 1.0, SHADOW_Y = -.4;
const canvas = document.getElementById('c');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const image = ctx.createImageData(W, H);
const pix = new Uint32Array(image.data.buffer);
const zb = new Float32Array(W * H);
const bakedPix = new Uint32Array(W * H), bakedZ = new Float32Array(W * H), pristinePix = new Uint32Array(W * H);
const ground = new Uint8Array(W * H), shadowMask = new Uint8Array(W * H), groundZ = new Float32Array(W * H);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const COOL = [46, 38, 84], WARM = [255, 232, 180];
const SHOE = [226, 222, 212], BARK = [92, 74, 60];
const GRASS = [[34, 74, 46], [50, 102, 52], [78, 132, 56], [118, 158, 64], [164, 180, 76]]; // greener than the original: tropical park
const GRADIENT_Y = COS / (S * SIN), EDGE = .28;
const rgb = (r, g, b) => (255 << 24 | Math.min(255, b | 0) << 16 | Math.min(255, g | 0) << 8 | Math.min(255, r | 0)) >>> 0;
let BG = rgb(255, 255, 255);
const ramps = new WeakMap();
function rampOf(c) {
  let ramp = ramps.get(c);
  if (ramp) return ramp;
  const mix = (m, t, k) => rgb(lerp(c[0] * m, t[0], k), lerp(c[1] * m, t[1], k), lerp(c[2] * m, t[2], k));
  ramp = [mix(.4, COOL, .34), mix(.62, COOL, .18), mix(.84, COOL, .05), mix(1, WARM, 0), mix(1.1, WARM, .22)];
  ramps.set(c, ramp);
  return ramp;
}
const bayerAt = (ix, iy) => BAYER[(iy & 3) * 4 + (ix & 3)];
function tint(i, r, g, b) { const c = pix[i]; pix[i] = rgb((c & 255) * r, (c >> 8 & 255) * g, (c >> 16 & 255) * b); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = ease(x - ix), fy = ease(y - iy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), fx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
}
function project(x, y, z) { const u = (x - y) / R2, v = (x + y) / R2; return { sx: OX + u * S, sy: OY + (v * SIN - z * COS) * S, d: v * COS + z * SIN }; }
function unproject(sx, sy) { const u = (sx - OX) / S, v = (sy - OY) / (S * SIN); return { x: (u + v) / R2, y: (v - u) / R2 }; }
let capture = null;
function sphere(x, y, z, r, c, mode) {
  const ramp = rampOf(c);
  const p = project(x, y, z), rp = Math.max(r * S, .75);
  const y0 = Math.max(0, Math.floor(p.sy - rp)), y1 = Math.min(H - 1, Math.ceil(p.sy + rp));
  const x0 = Math.max(0, Math.floor(p.sx - rp)), x1 = Math.min(W - 1, Math.ceil(p.sx + rp));
  for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
    const dx = (ix + .5 - p.sx) / rp, dy = (iy + .5 - p.sy) / rp, nn = dx * dx + dy * dy;
    if (nn > 1) continue;
    const nz = Math.sqrt(1 - nn), d = p.d + r * nz, i = iy * W + ix;
    if (d <= zb[i]) continue;
    let l = clamp(-.55 * dx - .6 * dy + .58 * nz, 0, 1);
    if (mode === 'rough') l += (hash(ix, iy) - .5) * .55;
    if (dy > .35) l = Math.max(l, .12 + dy * .24);
    if (capture) { capture.push(ix, iy, d, ramp[clamp(Math.floor(l * 4.4 + .2 + (bayerAt(ix, iy) - .5) * .7), 0, 4)]); continue; }
    zb[i] = d;
    if (mode === 'gloss' && l > .9) { pix[i] = rgb(255, 250, 232); continue; }
    if (mode === 'solid') { pix[i] = ramp[clamp(Math.floor(l * 4.4 + .2), 1, 4)]; continue; }
    pix[i] = ramp[clamp(Math.floor(l * 4.4 + .2 + (bayerAt(ix, iy) - .5) * .7), 0, 4)];
  }
}
function capsule(a, b, r0, r1, colorOf, mode) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.ceil(len / (Math.min(r0, r1) * .45)));
  for (let k = 0; k <= n; k++) { const t = k / n, z = lerp(a[2], b[2], t); sphere(lerp(a[0], b[0], t), lerp(a[1], b[1], t), z, lerp(r0, r1, t), colorOf(z), mode); }
}
function box(x0, y0, z0, x1, y1, z1, c, seed = 0) {
  const ramp = rampOf(c);
  const paint = (x, y, z, base, grain) => {
    const p = project(x, y, z), ix = p.sx | 0, iy = p.sy | 0;
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    const i = iy * W + ix;
    if (p.d <= zb[i]) return;
    zb[i] = p.d;
    pix[i] = ramp[clamp(Math.floor(base + (grain - .5) * 1.3 + (bayerAt(ix, iy) - .5) * .5), 0, 4)];
  };
  const step = .045, longX = x1 - x0 >= y1 - y0;
  for (let a = x0; a <= x1; a += step) for (let b = y0; b <= y1; b += step) paint(a, b, z1, 3.4, longX ? noise(a * .8 + seed, b * 9) : noise(a * 9, b * .8 + seed));
  for (let a = x0; a <= x1; a += step) for (let b = z0; b <= z1; b += step) paint(a, y1, b, 2.3, noise(a * .8 + seed, b * 9));
  for (let a = y0; a <= y1; a += step) for (let b = z0; b <= z1; b += step) paint(x1, a, b, 1.2, noise(a * .8 + seed, b * 9));
}
function castShadow(x, y, z, r, strength = 1, dither = .4) {
  const p = project(x + SHADOW_X * z, y + SHADOW_Y * z, 0);
  const rx = r * S * 1.05, ry = rx * SIN + 1;
  const y0 = Math.max(0, Math.floor(p.sy - ry)), y1 = Math.min(H - 1, Math.ceil(p.sy + ry));
  const x0 = Math.max(0, Math.floor(p.sx - rx)), x1 = Math.min(W - 1, Math.ceil(p.sx + rx));
  for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
    const dx = (ix + .5 - p.sx) / rx, dy = (iy + .5 - p.sy) / ry;
    if (dx * dx + dy * dy + (bayerAt(ix, iy) - .5) * dither > 1) continue;
    const i = iy * W + ix;
    if (shadowMask[i] < strength) shadowMask[i] = strength;
  }
}
function applyShadows(refZ) {
  for (let i = 0; i < pix.length; i++) {
    const s = shadowMask[i];
    if (!s) continue;
    shadowMask[i] = 0;
    if (!ground[i] || zb[i] !== refZ[i]) continue;
    if (s === 1) tint(i, .54, .52, .72); else tint(i, .36, .34, .56);
  }
}
function shadeEdges() {
  for (let iy = 1; iy < H - 1; iy++) for (let ix = 1; ix < W - 1; ix++) {
    const i = iy * W + ix, d = zb[i];
    if (d < -1e8 || d === groundZ[i]) continue;
    const a = i - W, b = i + W, c = i - 1, e = i + 1;
    if (zb[a] === groundZ[a] || zb[b] === groundZ[b] || zb[c] === groundZ[c] || zb[e] === groundZ[e]) tint(i, .68, .66, .76);
    else if (d - zb[a] - GRADIENT_Y > EDGE || d - zb[c] > EDGE) { const p = pix[i]; pix[i] = rgb(lerp(p & 255, WARM[0], .3), lerp(p >> 8 & 255, WARM[1], .3), lerp(p >> 16 & 255, WARM[2], .22)); }
    else if (zb[e] - d > EDGE || zb[b] - GRADIENT_Y - d > EDGE) tint(i, .74, .72, .82);
  }
}
const KIND_NONE = 0, KIND_PAVE = 1, KIND_DIRT = 2, KIND_GRASS = 3;
const kinds = new Uint8Array(W * H);
const WIND_FPS = 8;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tufts = [], leaves = [];
const staticShadow = new Uint8Array(W * H);
const tuftLit = GRASS.map(c => rgb(...c)), tuftDark = GRASS.map(c => rgb(c[0] * .54, c[1] * .52, c[2] * .72));
function growGrass() {
  for (let iy = 3; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
    const i = iy * W + ix;
    if (kinds[i] !== KIND_GRASS || hash(ix * 3, iy * 5) > .17) continue;
    const height = 1 + (hash(ix, iy * 2) * 3 | 0);
    const red = hash(ix * 7, iy) < .02; // bunga raya red among the white and yellow blooms
    tufts.push({ ix, iy, i, height, base: Math.round(noise(ix * .09, iy * .18) * 2.2), phase: ix * .11 + iy * .19 + hash(ix, iy) * .9,
      bloom: red ? rgb(214, 40, 52) : hash(ix * 5, iy * 3) < .02 ? rgb(...(hash(ix, iy) > .5 ? [250, 246, 226] : [240, 200, 84])) : 0 });
  }
}
function drawTufts(t) {
  for (const tuft of tufts) {
    const gust = Math.sin(t * .8 + tuft.phase) + .5 * Math.sin(t * 2.1 + tuft.phase * 2.3);
    const colors = staticShadow[tuft.i] ? tuftDark : tuftLit;
    for (let k = 1; k <= tuft.height; k++) {
      const jx = tuft.ix + Math.round(gust * .95 * k / 3), jy = tuft.iy - k;
      if (jx < 0 || jx >= W) continue;
      const j = jy * W + jx;
      if ((kinds[j] !== KIND_GRASS && kinds[j] !== KIND_NONE) || zb[j] !== groundZ[j]) continue;
      pix[j] = tuft.bloom && k === tuft.height ? tuft.bloom : colors[clamp(tuft.base + k + (gust > 1 ? 1 : 0), 1, 4)];
    }
  }
}
function drawLeaves(t) {
  for (const leaf of leaves) {
    const reach = clamp((leaf.z - 2.5) / 3, .3, 1);
    const swayX = (Math.sin(t * .9 + leaf.x * .5 + leaf.z * .7) + .55 * Math.sin(t * 2.3 + leaf.k * 1.7)) * reach;
    const dx = Math.round(swayX * .9), dy = Math.round(Math.sin(t * 1.3 + leaf.y + leaf.k) * reach * .45);
    const px = leaf.pixels;
    for (let n = 0; n < px.length; n += 4) {
      const ix = px[n] + dx, iy = px[n + 1] + dy;
      if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
      const i = iy * W + ix;
      if (px[n + 2] <= zb[i]) continue;
      zb[i] = px[n + 2]; pix[i] = px[n + 3];
    }
    if (leaf.k % 2 === 0) castShadow(leaf.x + swayX * .12, leaf.y, leaf.z, leaf.r);
  }
}
function bakeOcclusion() {
  const offsets = [];
  for (const r of [2, 4]) for (let k = 0; k < 8; k++) offsets.push([Math.round(Math.cos(k * Math.PI / 4) * r), Math.round(Math.sin(k * Math.PI / 4) * r * .7)]);
  for (let iy = 4; iy < H - 4; iy++) for (let ix = 4; ix < W - 4; ix++) {
    const i = iy * W + ix;
    if (!ground[i] || zb[i] !== groundZ[i]) continue;
    let hits = 0;
    for (const [ox, oy] of offsets) { const j = (iy + oy) * W + ix + ox; if (zb[j] !== groundZ[j]) hits++; }
    if (!hits) continue;
    if (hits >= 8) tint(i, .56, .54, .72); else if (hits / 8 > bayerAt(ix, iy)) tint(i, .74, .72, .84);
  }
}
function plot(x, y, z, color) {
  const p = project(x, y, z), ix = p.sx | 0, iy = p.sy | 0;
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
  const i = iy * W + ix;
  if (p.d <= zb[i]) return;
  zb[i] = p.d; pix[i] = color;
}
function figure(px, py, yaw, pose, palette, addBone) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw), sx = -fy, sy = fx, base = pose.z || 0, k = pose.scale || 1;
  const P = (a, b, c) => [px + (fx * a + sx * b) * k, py + (fy * a + sy * b) * k, c * k + base];
  const add = (a, b, r0, r1, f) => addBone(a, b, r0 * k, r1 * k, f);
  const t = palette;
  const shirt = z => (Math.floor(z * 3.2) % 2 ? t.shirt : t.stripe);
  const legs = () => t.legs, skin = () => t.skin;
  const crouch = pose.crouch || 0, lean = pose.lean || 0;
  const hipZ = 1.28 - crouch * .4, hipA = -crouch * .15;
  const shA = hipA + Math.sin(lean) * .95, shZ = hipZ + Math.cos(lean) * .95;
  const neck = P(shA, 0, shZ + .08), head = P(shA + Math.sin(lean) * .32, 0, shZ + .36);
  const stance = pose.stance == null ? .2 : pose.stance;
  const footB = P(-stance * 1.2, .2, .12), footF = P(stance * 2, -.2, .12);
  const kneeB = P(-stance * .4 + crouch * .12, .22, .68 - crouch * .1), kneeF = P(stance * 1.2 + crouch * .34, -.22, .72 - crouch * .08);
  const hipB = P(hipA, .15, hipZ), hipF = P(hipA, -.15, hipZ);
  add(hipB, kneeB, .17, .13, legs); add(kneeB, footB, .13, .1, legs);
  add(hipF, kneeF, .17, .13, legs); add(kneeF, footF, .13, .1, legs);
  add(footB, P(-stance * 1.2 + .16, .2, .08), .1, .09, () => SHOE);
  add(footF, P(stance * 2 + .16, -.2, .08), .1, .09, () => SHOE);
  add(P(hipA, 0, hipZ), neck, .3, .32, shirt);
  add(neck, head, .11, .12, skin);
  add(head, head, .24, .24, () => t.skin);
  const hh = [head[0] - fx * .06 * k, head[1] - fy * .06 * k, head[2] + .08 * k];
  add(hh, hh, .205, .205, () => t.hair);
  const shR = P(shA, .36, shZ - .03), shL = P(shA, -.36, shZ - .03);
  const armR = pose.armR == null ? 0 : pose.armR, armL = pose.armL == null ? .08 : pose.armL;
  const elbowR = P(shA + Math.sin(armR) * .46, .4, shZ - .03 - Math.cos(armR) * .46);
  const handR = P(shA + Math.sin(armR + .18) * .95, .42, shZ - .03 - Math.cos(armR + .18) * .95);
  const elbowL = P(shA + Math.sin(armL) * .46, -.42, shZ - .03 - Math.cos(armL) * .46);
  const handL = P(shA + Math.sin(armL + .2) * .9, -.43, shZ - .03 - Math.cos(armL + .2) * .9);
  add(shR, elbowR, .12, .1, shirt); add(elbowR, handR, .09, .08, skin);
  add(shL, elbowL, .12, .1, shirt); add(elbowL, handL, .09, .08, skin);
  return handR;
}
const pendingShadows = [];
const dynamicAdd = (a, b, r0, r1, f) => { capsule(a, b, r0, r1, f, 'solid'); pendingShadows.push(a, r0, b, r1); };
function flushShadows() {
  for (let i = 0; i < pendingShadows.length; i += 4) {
    const a = pendingShadows[i], ra = pendingShadows[i + 1], c = pendingShadows[i + 2];
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / .25));
    for (let k = 0; k <= n; k++) { const t = k / n; castShadow(lerp(a[0], c[0], t), lerp(a[1], c[1], t), lerp(a[2], c[2], t), ra * .9, 1, 0); }
    if (a[2] < .25) castShadow(a[0], a[1], 0, .2, 2, 0);
  }
  pendingShadows.length = 0;
}
function drawDots(points, color) {
  for (const [sx, sy] of points) { const ix = sx | 0, iy = sy | 0; if (ix >= 0 && iy >= 0 && ix < W && iy < H) pix[iy * W + ix] = color; }
}
const ARROW = ['....ooooo....', '....oXXXo....', '....oXXXo....', '....oXXXo....', 'oooooXXXooooo', 'oXXXXXXXXXXXo', '.oXXXXXXXXXo.', '..oXXXXXXXo..', '...oXXXXXo...', '....oXXXo....', '.....oXo.....', '......o......'];
const INK = rgb(28, 27, 25), SIGNAL = rgb(255, 214, 10), PAPER = rgb(255, 255, 255), HOT = rgb(232, 110, 40), DANGER = rgb(214, 58, 48);
function haloDots(points) {
  const halo = [];
  for (const [x, y] of points) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) halo.push([x + dx, y + dy]);
  drawDots(halo, PAPER);
}
function drawArrow(sx, sy, time) {
  const bob = STILL ? 0 : Math.floor(time * 3) % 2 * 2;
  const left = Math.round(sx) - 6, top = Math.round(sy) - ARROW.length - bob, ink = [], fill = [];
  ARROW.forEach((row, y) => [...row].forEach((cell, x) => { if (cell === 'o') ink.push([left + x, top + y]); if (cell === 'X') fill.push([left + x, top + y]); }));
  haloDots(ink); drawDots(ink, INK); drawDots(fill, SIGNAL);
}
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const fitScale = Math.min(innerWidth / W, (innerHeight - 40) / H);
  const scale = Math.max(1, Math.floor(fitScale * dpr)) / dpr;
  canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
}

/* ================= shared world helpers ================= */
const LINE = rgb(246, 244, 236);
const SK = [[222, 176, 140], [196, 146, 108], [170, 118, 82], [140, 96, 66]];
const HOUSE = { merah: [198, 52, 44], biru: [44, 86, 172], kuning: [234, 188, 42], hijau: [52, 142, 74] };
const SONGKOK = [28, 26, 30], WOOD = [124, 82, 50], STEEL = [80, 88, 94], WHITE = [244, 244, 238];
const P = (shirt, skin, extra = {}) => ({ shirt, stripe: extra.stripe || shirt, legs: extra.legs || [52, 50, 58], hair: extra.hair || [26, 24, 24], skin: SK[skin], ...extra });
let clock = 0;
const pick = a => a[Math.random() * a.length | 0];
const pingpong = t => { const f = t % 2; return f < 1 ? f : 2 - f; };
const toneCache = new Map();
function tones(c) {
  let t = toneCache.get(c);
  if (!t) { t = [.88, .93, .98, 1.03].map(m => rgb(c[0] * m, c[1] * m, c[2] * m)); toneCache.set(c, t); }
  return t;
}
function surface(c, x, y, ix, iy, lift = 0) {
  const v = .46 + (noise(x * .6, y * .7) - .5) * .6 + lift;
  return tones(c)[clamp(Math.floor(v * 4 + (bayerAt(ix, iy) - .5) * .6), 0, 3)];
}
// a ragged, dithered rim dissolving into the page
function edgeAt(x, y, rx, ry, ix, iy) {
  const e = Math.pow(Math.pow(Math.abs(x) / rx, 4) + Math.pow(Math.abs(y) / ry, 4), .25) + (noise(x * 1.3, y * 1.3) - .5) * .1;
  if (e > 1.04) return false;
  return !(e > .94 && hash(ix, iy) < (e - .94) / .1);
}
function grassAt(x, y, ix, iy, i, lift = 0) {
  kinds[i] = KIND_GRASS;
  const t = noise(x * .9, y * .9) * 1.15 + (hash(ix, iy) - .5) * .55 - .08 + lift;
  return rgb(...GRASS[clamp(Math.floor(t * 4.2), 0, 3)]);
}
function bakeGround(fn) {
  for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
    const g = unproject(ix + .5, iy + .5), i = iy * W + ix, c = fn(g.x, g.y, ix, iy, i);
    if (!c) continue;
    pix[i] = c; ground[i] = 1; zb[i] = (g.x + g.y) / R2 * COS;
  }
  growGrass();
  groundZ.set(zb);
}
const DIGITS = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };
function groundText(str, sx, sy, color) {
  let x0 = Math.round(sx - (str.length * 4 - 1) / 2);
  const y0 = Math.round(sy - 2);
  for (const ch of str) {
    const g = DIGITS[ch];
    if (g) for (let k = 0; k < 15; k++) if (g[k] === '1') {
      const ix = x0 + k % 3, iy = y0 + (k / 3 | 0), i = iy * W + ix;
      if (ix >= 0 && iy >= 0 && ix < W && iy < H && ground[i]) pix[i] = color;
    }
    x0 += 4;
  }
}
function fence(x0, y0, x1, y1, h = 3) {
  const wire = rgb(116, 122, 116);
  const len = Math.hypot(x1 - x0, y1 - y0);
  for (let a = 0; a <= len; a += .035) for (let z = 0; z <= h; z += .035) {
    const f = (a + z) * 1.5, g = (a - z) * 1.5;
    if (f - Math.floor(f) > .11 && g - Math.floor(g) > .11) continue;
    const t = a / len;
    plot(lerp(x0, x1, t), lerp(y0, y1, t), z, wire);
  }
  for (let a = 0; a <= len + .01; a += 4) {
    const t = a / len, x = lerp(x0, x1, t), y = lerp(y0, y1, t);
    box(x - .07, y - .07, 0, x + .07, y + .07, h, STEEL, a | 0);
    castShadow(x, y, 1.2, .1);
  }
  capsule([x0, y0, h], [x1, y1, h], .05, .05, () => STEEL, 'solid');
}
// angsana / rain tree: a wide flat umbrella of leaves on a short trunk
const LEAF_T = [[40, 82, 50], [64, 112, 58], [104, 146, 68]];
function rainTree(x, y, s = 1, count = 340, seed = 0) {
  const bark = () => BARK;
  capsule([x, y, 0], [x + .2 * s, y + .1 * s, 2 * s], .36 * s, .24 * s, bark, 'rough');
  for (const [dx, dy] of [[-1.7, -.5], [1.6, .6], [-.5, 1.5], [.7, -1.4]]) capsule([x + .2 * s, y + .1 * s, 2 * s], [x + dx * s, y + dy * s, 3.3 * s], .2 * s, .11 * s, bark, 'rough');
  for (let n = 0; n < count; n++) {
    const k = n + seed, a = hash(k, 7) * 6.283, d = Math.sqrt(hash(k, 9)) * 3.2;
    const rx = Math.cos(a) * d, ry = Math.sin(a) * d * .92, rz = 3.6 + (1 - d / 3.2) * .9 + (hash(k, 8) - .5) * .7;
    const tone = hash(k, 10) + (rz - 4) * .35;
    capture = [];
    sphere(x + rx * s, y + ry * s, rz * s, (.24 + hash(k, 11) * .24) * s, tone > .78 ? LEAF_T[2] : tone > .32 ? LEAF_T[1] : LEAF_T[0], 'rough');
    leaves.push({ x: x + rx * s, y: y + ry * s, z: rz * s, k, r: .5 * s, pixels: capture });
    capture = null;
  }
}
// pokok kelapa: a curved trunk and drooping fronds that sway
const FROND = [[46, 96, 52], [70, 128, 58], [112, 158, 66]], PALM_BARK = [136, 114, 88], COCONUT = [96, 112, 46];
function palm(x, y, h = 5, seed = 0) {
  const lx = (hash(seed, 1) - .5) * 1.4 + .5, ly = (hash(seed, 2) - .5) * 1.2;
  let prev = [x, y, 0];
  for (let k = 1; k <= 8; k++) {
    const t = k / 8, c = [x + lx * t * t, y + ly * t * t, h * t];
    capsule(prev, c, lerp(.21, .13, t - .12), lerp(.21, .13, t), () => PALM_BARK, 'rough');
    prev = c;
  }
  const top = prev;
  for (let k = 0; k < 3; k++) sphere(top[0] + Math.cos(k * 2.1) * .18, top[1] + Math.sin(k * 2.1) * .18, top[2] - .2, .14, COCONUT, 'solid');
  let n = 0;
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * 6.283 + hash(seed, f) * .5, len = 2 + hash(seed, f + 9) * .7, up = f % 2 ? .45 : .75;
    for (let d = .25; d <= len; d += .17) {
      const s = d / len, px = top[0] + Math.cos(a) * d, py = top[1] + Math.sin(a) * d, pz = top[2] + up * d * .6 - d * d * .34;
      for (const side of [-1, 0, 1]) {
        const o = side * .22 * (1 - s * .5), qx = px - Math.sin(a) * o, qy = py + Math.cos(a) * o, qz = pz - Math.abs(side) * .12;
        capture = [];
        sphere(qx, qy, qz, side ? .12 : .08, FROND[clamp(Math.floor(hash(n, seed) * 2 + (side ? .6 : 0) + (1 - s) * .5), 0, 2)], 'rough');
        leaves.push({ x: qx, y: qy, z: qz, k: n++ + seed * 1000, r: .24, pixels: capture });
        capture = null;
      }
    }
  }
}
function khemah(x, y, w, d, color, seed = 0) {
  const pole = [210, 210, 206];
  for (const [px, py] of [[x, y], [x + w, y], [x, y + d], [x + w, y + d]]) box(px - .05, py - .05, 0, px + .05, py + .05, 2.3, pole, seed);
  box(x - .15, y - .15, 2.3, x + w + .15, y + d + .15, 2.45, color, seed + 1);
  box(x + .5, y + .4, 2.45, x + w - .5, y + d - .4, 2.72, color, seed + 2);
  box(x - .15, y + d + .1, 2.08, x + w + .15, y + d + .15, 2.3, WHITE, seed + 3);
  box(x + w + .1, y - .15, 2.08, x + w + .15, y + d + .15, 2.3, WHITE, seed + 4);
  for (let a = x; a <= x + w; a += .5) for (let b = y; b <= y + d; b += .5) castShadow(a, b, 2.4, .45);
}
const ROOF = [150, 58, 40], FLOOR = [168, 122, 74];
function wakaf(x, y, seed = 0) {
  for (const [px, py] of [[x, y], [x + 3, y], [x, y + 3], [x + 3, y + 3]]) { box(px - .09, py - .09, 0, px + .09, py + .09, 2.2, WOOD, seed); }
  box(x, y, .42, x + 3, y + 3, .58, FLOOR, seed + 1);
  for (let i = 0; i < 4; i++) { const k = i * .42; box(x - .45 + k, y - .45 + k, 2.2 + i * .25, x + 3.45 - k, y + 3.45 - k, 2.45 + i * .25, ROOF, seed + i); }
  for (let a = x - .4; a <= x + 3.4; a += .5) for (let b = y - .4; b <= y + 3.4; b += .5) castShadow(a, b, 2.5, .45);
}
const LAMP = [252, 236, 190];
function lamp(x, y, h = 4.3) {
  capsule([x, y, 0], [x, y, h], .07, .05, () => STEEL, 'solid');
  capsule([x, y, h], [x + .55, y - .25, h + .12], .04, .04, () => STEEL, 'solid');
  sphere(x + .6, y - .27, h + .02, .13, LAMP, 'gloss');
  for (let z = .4; z < h; z += .5) castShadow(x, y, z, .07);
}
const SEAT = [160, 112, 64], SEAT_BACK = [140, 96, 56], LEG = [66, 62, 60];
function bench(x, y, len = 2.4) {
  box(x, y, .45, x + len, y + .45, .55, SEAT, 3);
  box(x, y - .05, .7, x + len, y + .05, 1.05, SEAT_BACK, 4);
  for (const a of [x + .15, x + len - .3]) box(a, y, 0, a + .12, y + .45, .45, LEG, 5);
  for (let a = x; a <= x + len; a += .3) castShadow(a, y + .22, .5, .25);
}
const BIN = [44, 118, 72], BIN_LID = [34, 92, 56];
function bin(x, y) {
  capsule([x, y, .2], [x, y, .8], .28, .28, () => BIN, 'solid');
  capsule([x, y, .9], [x, y, .92], .3, .3, () => BIN_LID, 'solid');
  castShadow(x, y, .5, .3);
}
const TABLE = [226, 224, 216];
function table(x, y) {
  box(x, y, .7, x + 1.8, y + .8, .78, TABLE, 1);
  for (const [a, b] of [[x + .1, y + .1], [x + 1.6, y + .1], [x + .1, y + .6], [x + 1.6, y + .6]]) box(a, b, 0, a + .08, b + .08, .7, LEG, 2);
  for (let a = x; a <= x + 1.8; a += .3) castShadow(a, y + .4, .75, .35);
}
// Jalur Gemilang, simplified to stripes 3px tall so it stays readable
const FLAG_R = [204, 30, 40], FLAG_W = [244, 242, 236], FLAG_B = [24, 40, 120], FLAG_Y = [246, 204, 40], POLE = [200, 200, 204], KNOB = [230, 196, 60];
function flag(x, y) {
  capsule([x, y, 0], [x, y, 4.5], .055, .045, () => POLE, 'solid');
  sphere(x, y, 4.56, .08, KNOB, 'gloss');
  for (let z = .4; z < 4.4; z += .4) castShadow(x, y, z, .06);
  const RD = rampOf(FLAG_R), WH = rampOf(FLAG_W), BL = rampOf(FLAG_B), YL = rampOf(FLAG_Y);
  for (let a = 0; a <= 2.1; a += .02) for (let zz = 0; zz <= 1.05; zz += .02) {
    const w = Math.sin(a * 2.4) * .14, lit = Math.cos(a * 2.4) > 0 ? 3 : 2;
    let R = zz < .35 ? RD : zz < .7 ? WH : RD;
    if (a < 1.05 && zz < .7) {
      R = BL;
      const c1 = Math.hypot(a - .4, zz - .35), c2 = Math.hypot(a - .5, zz - .35), st = Math.hypot(a - .78, zz - .35);
      if ((c1 < .25 && c2 > .2) || st < .1) R = YL;
    }
    plot(x + .7071 * a + .7071 * w, y - .7071 * a + .7071 * w, 4.4 - zz - a * .04, R[lit]);
  }
  for (let a = 0; a < 2.1; a += .3) castShadow(x + .7071 * a, y - .7071 * a, 3.9, .3, 1, .6);
}
const TYRE = [34, 34, 38], HUB = [170, 170, 176], MOTOR_SEAT = [30, 30, 32];
function kapcai(x, y, yaw, color) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw), Q = (a, z, s = 0) => [x + fx * a - fy * s, y + fy * a + fx * s, z];
  for (const a of [-.75, .75]) {
    for (let t = 0; t < 6.283; t += .25) sphere(...Q(a + Math.cos(t) * .3, .32 + Math.sin(t) * .3), .07, TYRE, 'solid');
    sphere(...Q(a, .32), .08, HUB, 'solid');
  }
  capsule(Q(-.7, .58), Q(.45, .62), .2, .16, () => color, 'solid');
  capsule(Q(-.55, .84), Q(.05, .84), .13, .13, () => MOTOR_SEAT, 'solid');
  capsule(Q(.5, .55), Q(.66, 1.05), .06, .06, () => HUB, 'solid');
  capsule(Q(.66, 1.08, -.32), Q(.66, 1.08, .32), .04, .04, () => HUB, 'solid');
  sphere(...Q(.76, .96), .08, LAMP, 'gloss');
  for (let a = -.8; a <= .8; a += .25) castShadow(...Q(a, .55), .25);
}
function headOf(x, y, yaw, pose) {
  const k = pose.scale || 1, base = pose.z || 0, crouch = pose.crouch || 0, lean = pose.lean || 0;
  const hipZ = 1.28 - crouch * .4, hipA = -crouch * .15, shA = hipA + Math.sin(lean) * .95, shZ = hipZ + Math.cos(lean) * .95;
  const a = shA + Math.sin(lean) * .32;
  return [x + Math.cos(yaw) * a * k, y + Math.sin(yaw) * a * k, (shZ + .36) * k + base];
}
function person(x, y, yaw, pose, pal) {
  const hand = figure(x, y, yaw, pose, pal, dynamicAdd);
  if (pal.wear) {
    const h = headOf(x, y, yaw, pose), k = pose.scale || 1, fx = Math.cos(yaw), fy = Math.sin(yaw);
    if (pal.wear === 'tudung') dynamicAdd([h[0] - fx * .07 * k, h[1] - fy * .07 * k, h[2] + .03 * k], [h[0] - fx * .1 * k, h[1] - fy * .1 * k, h[2] - .3 * k], .26 * k, .31 * k, () => pal.tudung);
    else if (pal.wear === 'songkok') dynamicAdd([h[0], h[1], h[2] + .12 * k], [h[0], h[1], h[2] + .28 * k], .21 * k, .21 * k, () => SONGKOK);
  }
  return hand;
}
function walkPose(p, extra = {}) {
  const run = p.moved > 2.2, walk = p.moved > .3, s = Math.sin(clock * (run ? 15 : 9));
  return { crouch: run ? .2 : .06, lean: run ? .24 : .06, stance: walk ? (run ? .16 + s * .22 : .12 + s * .14) : .2, armR: walk ? .2 - s * .5 : .1, armL: walk ? .2 + s * .5 : .12, ...extra };
}
function moveTo(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), step = Math.min(d, speed * dt);
  if (d > .001) { p.x += dx / d * step; p.y += dy / d * step; }
  p.moved = dt > 0 ? step / dt : 0;
}
function crowd(list, cheer, focus) {
  list.forEach((c, k) => {
    let yaw = c.yaw;
    if (focus || yaw == null) { const f = focus || { x: 0, y: 0 }; yaw = Math.round(Math.atan2(f.y - c.y, f.x - c.x) / .35) * .35; }
    const beat = cheer > 0 && Math.floor(clock * 9 + k * 1.6) % 2, up = cheer > 0;
    person(c.x, c.y, yaw, { scale: c.scale || .9, stance: .06, armR: up ? (beat ? 1.5 : 1.15) : .1, armL: up ? (beat ? 1.5 : 1.15) : .12 }, c.pal);
  });
}
let puffs = [];
function puff(x, y, n, col, spd = 2.4, up = 1.2, z = .1) {
  for (let k = 0; k < n; k++) puffs.push({ x, y, z, vx: (Math.random() - .5) * spd, vy: (Math.random() - .5) * spd, vz: up * (.6 + Math.random() * .8), life: .35 + Math.random() * .1, col });
}
function stepPuffs(dt) {
  for (const d of puffs) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 7 * dt; d.life -= dt; }
  if (puffs.length) puffs = puffs.filter(d => d.life > 0 && d.z > 0);
}
function dent(x, y) {
  const p = project(x, y, 0);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (Math.abs(dx) === 2 && dy) continue;
    const ix = (p.sx | 0) + dx, iy = (p.sy | 0) + dy;
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
    const i = iy * W + ix;
    if (!ground[i]) continue;
    const c = bakedPix[i];
    bakedPix[i] = rgb((c & 255) * .62, (c >> 8 & 255) * .56, (c >> 16 & 255) * .5);
  }
}
// a vertical power bar; lo..hi gets yellow notches either side, danger and above is red
function vmeter(sx, sy, v, lo, hi, danger) {
  const h = 34, w = 4, x0 = Math.round(sx), y0 = Math.round(sy) - h;
  const ink = [], paper = [], fill = [], red = [], notch = [], notchInk = [];
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const px = x0 + x, py = y0 + y;
    if (y === -1 || y === h || x === -1 || x === w) { ink.push([px, py]); continue; }
    const lv = 1 - (y + .5) / h;
    if (lv <= v) fill.push([px, py]); else if (danger != null && lv >= danger) red.push([px, py]); else paper.push([px, py]);
  }
  let first = -1, last = -1;
  for (let y = 0; y < h; y++) {
    const lv = 1 - (y + .5) / h;
    if (lv >= lo && lv <= hi) { if (first < 0) first = y; last = y; notch.push([x0 - 3, y0 + y], [x0 - 2, y0 + y], [x0 + w + 1, y0 + y], [x0 + w + 2, y0 + y]); notchInk.push([x0 - 4, y0 + y], [x0 + w + 3, y0 + y]); }
  }
  if (first >= 0) for (const y of [first - 1, last + 1]) for (const x of [x0 - 4, x0 - 3, x0 - 2, x0 + w + 1, x0 + w + 2, x0 + w + 3]) notchInk.push([x, y0 + y]);
  haloDots(ink.concat(notchInk));
  drawDots(paper, PAPER); drawDots(red, DANGER);
  drawDots(fill, v >= lo && v <= hi ? SIGNAL : HOT);
  drawDots(ink, INK); drawDots(notchInk, INK); drawDots(notch, SIGNAL);
}
function ring(sx, sy, rx, ry, ok) {
  const r = [], o = [];
  for (let a = 0; a < 6.283; a += .1) {
    r.push([sx + Math.cos(a) * rx, sy + Math.sin(a) * ry], [sx + Math.cos(a) * (rx - 1), sy + Math.sin(a) * (ry - 1)]);
    o.push([sx + Math.cos(a) * (rx + 1), sy + Math.sin(a) * (ry + 1)]);
  }
  drawDots(o, ok ? INK : PAPER);
  drawDots(r, ok ? SIGNAL : INK);
  drawDots([[sx, sy], [sx - 1, sy], [sx + 1, sy], [sx, sy - 1], [sx, sy + 1]], ok ? SIGNAL : INK);
}
function frameStart() { pix.set(bakedPix); zb.set(bakedZ); pendingShadows.length = 0; }
function frameEnd() {
  const wt = STILL ? 0 : Math.floor(clock * WIND_FPS) / WIND_FPS;
  drawLeaves(wt); drawTufts(wt);
  flushShadows(); applyShadows(bakedZ); shadeEdges();
  for (const d of puffs) { const q = project(d.x, d.y, d.z); drawDots([[q.sx, q.sy]], d.col); }
}
const present = () => ctx.putImageData(image, 0, 0);
function loadBest(k) { try { const v = localStorage.getItem('sukan-taman-' + k); return v ? +v : 0; } catch (e) { return 0; } }
function saveBest(k, v) { try { localStorage.setItem('sukan-taman-' + k, String(v)); } catch (e) { /* storage off: fine */ } }

/* ================= HUD and sound ================= */
const nodes = { big: document.getElementById('big'), small: document.getElementById('small'), status: document.getElementById('status') };
const hudCache = { big: null, small: null, status: null };
function setHud(big, small) {
  if (big !== hudCache.big) { hudCache.big = big; nodes.big.textContent = big; }
  if (small !== hudCache.small) { hudCache.small = small; nodes.small.textContent = small; }
}
function setStatus(t) { if (t !== hudCache.status) { hudCache.status = t; nodes.status.textContent = t; } }
let audio = null, muted = false, noiseBuf = null;
function ensureAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    audio = new AC();
    noiseBuf = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { audio = null; }
}
function burst(at, len, lvl, freq, q = .8) {
  const src = audio.createBufferSource(), g = audio.createGain(), f = audio.createBiquadFilter();
  src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(lvl, at); g.gain.exponentialRampToValueAtTime(.0005, at + len);
  src.connect(f).connect(g).connect(audio.destination); src.start(at); src.stop(at + len + .01);
}
function tone(f0, f1, len, lvl, type, at) {
  at = at == null ? audio.currentTime : at;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len);
  g.gain.setValueAtTime(lvl, at); g.gain.exponentialRampToValueAtTime(.0005, at + len);
  o.connect(g).connect(audio.destination); o.start(at); o.stop(at + len + .01);
}
function sound(kind, amt = .6) {
  if (!audio || muted) return;
  const now = audio.currentTime;
  switch (kind) {
    case 'bounce': tone(150, 70, .09, .3 * amt + .06, 'sine'); burst(now, .03, .05, 500); break;
    case 'rim': tone(760, 560, .22, .09, 'triangle'); tone(1240, 1100, .16, .04, 'sine'); burst(now, .04, .1, 2500); break;
    case 'board': tone(220, 120, .1, .2, 'square'); burst(now, .05, .12, 900); break;
    case 'swish': burst(now, .22, .18, 4200, .5); break;
    case 'shoot': burst(now, .05, .07, 1800); break;
    case 'hit': tone(1100, 420, .05, .12, 'square'); burst(now, .025, .12, 3200); break;
    case 'smash': tone(900, 200, .08, .18, 'square'); burst(now, .05, .22, 2600); break;
    case 'net': tone(130, 70, .12, .2, 'triangle'); break;
    case 'tap': tone(400, 200, .04, .06, 'sine'); break;
    case 'kick': tone(120, 50, .12, .5, 'sine'); burst(now, .04, .2, 900); break;
    case 'post': tone(1500, 1400, .35, .08, 'triangle'); tone(900, 880, .3, .07, 'sine'); break;
    case 'save': tone(200, 90, .1, .3, 'sine'); burst(now, .06, .15, 700); break;
    case 'whistle': for (let k = 0; k < 6; k++) tone(2300 + (k % 2) * 160, 2300 + (k % 2) * 160, .05, .05, 'square', now + k * .05); break;
    case 'gun': burst(now, .35, .6, 1400, .4); tone(90, 40, .2, .4, 'sine'); break;
    case 'thud': tone(90, 40, .18, .55, 'sine'); burst(now, .08, .25, 350); break;
    case 'beep': tone(880, 880, .08, .07, 'square'); break;
    case 'step': burst(now, .02, .05, 700); break;
    case 'cheer': for (let k = 0; k < 14; k++) burst(now + .03 + k * .07 + Math.random() * .05, .05, .05 + Math.random() * .06, 1400 + Math.random() * 1400); break;
    case 'point': if (amt > .6) sound('cheer'); tone(660, 880, .16, .07, 'triangle'); break;
  }
}

