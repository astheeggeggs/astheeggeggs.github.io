// FOLIO-ON-INK, painted as one strip 360 wide. v: how far north (0 = where you take off, bottom of the strip). Seen from above and a little from the south.
import { paint, mat, sph, ell, box, cap, cyl, tor, ext, pext, poly, cut, fuse, tr, field, hash, noise, fbm, clamp, lerp, smooth, Img, rng, bayer, bayer4, RAMP, rid } from './px.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto';
const TMP = new URL('../../tmp/shmup32/a/', import.meta.url).pathname, CACHE = TMP + 'cache/'; mkdirSync(CACHE, { recursive: true });
const PI = Math.PI, abs = Math.abs, sin = Math.sin, cos = Math.cos, TH = .62, CT = cos(TH), ST = sin(TH);
export const W = 360, HT = 3420, LOOP0 = 2460, LOOP = 960;
const pxs = readFileSync(new URL('./px.mjs', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').slice(0, 26000);
/* a thing on the ground, painted once and kept: size, foot, solids. The foot (ox, oy) is where 0,0,0 stands */
export function prop(key, w, h, ox, oy, build, o = {}) { w = Math.ceil(w); h = Math.ceil(h); ox = Math.round(ox); oy = Math.round(oy);
  const f = CACHE + createHash('md5').update(key + w + ',' + h + ',' + ox + ',' + oy + build.toString() + JSON.stringify(o) + MATV).digest('hex'), n = w * h;
  if (existsSync(f)) { const b = readFileSync(f), i = new Img(w, h); i.r.set(b.subarray(0, n)); i.t.set(b.subarray(n, 2 * n)); i.sh0 = new Uint8Array(b.subarray(2 * n, 3 * n)); i.ax = ox; i.ay = oy; return i; }
  const i = paint(build(), { w, h, ox, oy, tilt: TH, ground: 0, edgeZ: 3, amb: .16, dif: .52, fill: .17, ...o }); i.ax = ox; i.ay = oy; writeFileSync(f, Buffer.concat([Buffer.from(i.r), Buffer.from(i.t), Buffer.from(i.sh0)])); return i;
}
const MATV = 'v6';
/* materials of the town */
export const lap = (u, n, d) => ((u % n) + n) % n < d;
const m = (r, o) => mat(r, { k: 1.1, ...o });
export const windows = (wall, x0, step, z0, zs, lit = 0) => ({ ...wall, f: (x, y, z, nx, ny) => { if (ny < .7) return 0; const i = Math.floor((x - x0) / step), a = x - x0 - i * step, k = (z - z0) / zs, j = Math.floor(k), b = (k - j) * zs; if (a > 1.6 && a < step - 1.6 && b > 1.5 && b < zs - 1.6 && j >= 0) return hash(i, j, 5 + lit * 9) < lit ? ['brass', .4, .72] : a < 2.6 ? ['roofb', -2.4] : ['roofb', -3.4]; if (a > 1 && a < step - 1 && b > .6 && b <= 1.5) return 1.2; return lap(z, 3, .7) ? -.5 : 0; } });
const tiles = (r, o = {}) => m(r, { f: (x, y, z, nx, ny, nz) => { if (nz < .2) return -1; const j = Math.floor(z / 2.1), i = Math.floor((abs(nx) > abs(ny) ? y : x) / 2.6 + (j & 1) * .5); return (lap(z, 2.1, .7) ? -.8 : 0) + (hash(i, j, 3) - .5) * .9; }, ...o });
/* a house whose roof is an open book laid face down: spine for a ridge, page edges under the eaves, a title on the cover */
export function bookHouse(w, d, hg, roof, wall, o = {}) {
  const rise = o.rise || w * .34, a = Math.atan2(rise, w / 2), L = Math.hypot(rise, w / 2) + 2.4, cover = s => m(roof, { b: -.1, f: (x, y, z, nx, ny, nz) => { if (nz < .3) return -1.4; const u = abs(x), e = abs(abs(y) - d / 2); if (abs(e - 3) < .55 || abs(u - (L - 3)) < .55 && abs(y) < d / 2 - 2.6) return ['brass', -1.4]; if (s === (o.side || -1) && u > 4 && u < L - 6 && abs(y) < d / 2 - 6) { const q = y + d / 2 - 9; if (q > 0 && q < 1.8 && u < L - 8 || q > 3.4 && q < 5 && u > 6 && u < L - 10) return ['brass', -.9]; } return (noise(u * .5, y * .5, 4) - .5) * 1.3 - (lap(u, 5, .6) ? .4 : 0); } });
  const pages = m('cream', { b: -1.2, f: (x, y, z) => lap(z, 1.3, .55) ? -1.3 : 0 }), half = s => tr([box(s * L / 2, 0, 1, L / 2, d / 2 + 2.4, .8, .5, cover(s)), box(s * (L / 2 - .4), 0, -.9, L / 2 - 1.2, d / 2 + 1, 1.4, .3, pages)], { ry: s * a, z: hg + rise });
  const l = [box(0, 0, hg / 2, w / 2 - 1, d / 2, hg / 2, .3, windows(m(wall), -w / 2 + 1, w > 36 ? 7.4 : 6.6, 1.5, 9, o.lit || 0)), pext([[-w / 2 + 1, 0], [w / 2 - 1, 0], [0, rise]].map(p => [p[0], p[1]]), 0, d / 2, .1, m(wall))].slice(0, 1);
  l.push(field((x, y, z) => Math.max(abs(y) - d / 2, (abs(x) * sin(a) + (z - hg - rise) * cos(a)), hg - 1 - z), [0, 0, hg + rise / 2], Math.hypot(w, d) / 2, m(wall, { b: -.3 })), half(1), half(-1), cap(0, -d / 2 - 2.6, hg + rise + .6, 0, d / 2 + 2.6, hg + rise + .6, 1.7, 1.7, m(roof, { b: -.8, f: (x, y) => lap(y + 50, 6, 1.6) ? ['brass', -1] : 0 })));
  l.push(box(o.door ?? 0, d / 2 + .3, 4, 2.4, .5, 4, .2, m('wood', { b: -1 }))); if (o.chim) l.push(box(o.chim, -d / 4, hg + rise * .75, 2.4, 2.6, 7, .3, m('roofr', { b: -.6 })), box(o.chim, -d / 4, hg + rise * .75 + 7, 1.4, 1.5, .8, .1, m('black')));
  return l;
}
export const houses = [
  () => prop('h0', 78, 84, 32, 54, () => bookHouse(42, 36, 14, 'roofr', 'stone', { chim: 11, side: -1 })),
  () => prop('h1', 74, 80, 30, 52, () => bookHouse(38, 34, 13, 'roofb', 'earth', { chim: -10, side: 1, lit: .15 })),
  () => prop('h2', 84, 88, 34, 58, () => bookHouse(46, 40, 16, 'roofg', 'stone', { chim: 14 })),
  () => prop('h3', 66, 70, 27, 46, () => bookHouse(32, 28, 11, 'roofr', 'earth', { chim: 8, lit: .2 })),
  () => prop('h4', 74, 82, 30, 56, () => bookHouse(38, 30, 18, 'roofb', 'stone', { chim: 9, lit: .15, door: -8 })),
  () => prop('h5', 66, 68, 27, 44, () => bookHouse(32, 26, 11, 'roofg', 'earth', { chim: -8, lit: .25 }))
];
/* trees */
const leafy = (s, r = 'leaf') => m(r, { b: .2, k: 1.35, f: (x, y, z) => (noise(x * .9, y * .9 + z * .8, s) - .5) * 3.2 });
export const pine = (k, r = 'leaf') => prop('pine' + k + r, 30, 36, 11, 24, () => { const h = 17 + k * 2.4, rr0 = 5.4 + k * .5, mm = leafy(k, r); return [cyl(0, 0, 2, 'z', 1.1, 2, 0, m('wood', { b: -1 })), ...[0, 1, 2].map(i => field((x, y, z) => { const z0 = 3 + i * h * .25, zt = z0 + h * (.5 - i * .04), q = Math.hypot(x, y) + sin(Math.atan2(y, x) * 5 + i * 2 + k) * .5, rr = (rr0 - i * 1.3) * (1 - (z - z0) / (zt - z0)); return Math.max((q - rr) * .75, z0 - z); }, [0, 0, 3 + i * h * .25 + h * .25], h * .4 + 2, mm))]; });
export const tree = (k, r = 'leaf') => prop('tree' + k + r, 32, 32, 12, 20, () => { const g = rng(k * 31 + 5), mm = leafy(k + 9, r); return [cyl(0, 0, 3, 'z', 1.2, 3, 0, m('wood', { b: -1 })), fuse([0, 1, 2, 3, 4].map(i => sph(g.r(-3, 3), g.r(-3, 3), 8 + g.r(-1.5, 3), g.r(3.4, 5), mm)), 2, mm)]; });
export const bush = k => prop('bush' + k, 18, 14, 7, 9, () => { const mm = leafy(k + 20); return fuse([sph(-2, 0, 2, 2.8, mm), sph(2, .6, 1.8, 2.5, mm), sph(0, -1, 3, 2.6, mm)], 1.5, mm); });
export const lamp = () => prop('lamp', 14, 26, 4, 20, () => [cyl(0, 0, 6, 'z', .7, 6, 0, m('iron')), box(0, 0, 13, 1.7, 1.7, 1.8, .4, m('brass', { glow: .82 })), box(0, 0, 15.4, 2.2, 2.2, .6, .3, m('iron'))]);
/* the ribbon of paper on its trestles: centre line, width, height above ground */
export const RIB = { hw: 23, z: 15 };
export const ribX = v => v < 1080 ? 252 : 252 - 92 * smooth(1240, 1420, v) + 44 * smooth(1690, 1830, v) - 24 * smooth(2080, 2230, v);
/* ---------------------------------------------------------------- the strip */
export class Strip {
  constructor(v0, v1) { this.v0 = v0; this.v1 = v1; this.i = new Img(W, v1 - v0); this.spots = []; }
  y(v) { return this.v1 - v; }                                             // strip row of a distance north
  ground(f) { const { i } = this; for (let y = 0; y < i.h; y++) for (let x = 0; x < W; x++) { const q = f(x, this.v1 - y - 1); if (q) i.px(x, y, q[0], q[1] + (bayer4(x, y) - .5) * (q[2] ?? .9)); } return this; }
  shade(p, X, Y, d = -2) { for (let j = 0; j < p.h; j++) for (let k = 0; k < p.w; k++) if (p.sh0[j * p.w + k] && !p.r[j * p.w + k]) this.i.sh(X + k, Y + j, d); }
  put(p, x, v, d) { const X = Math.round(x) - p.ax | 0, Y = Math.round(this.y(v)) - p.ay | 0; this.shade(p, X, Y, d); this.i.blit(p, X, Y); }
  many(l) { l.filter(a => a[2] > this.v0 - 120 && a[2] < this.v1 + 120).sort((a, b) => b[2] - a[2]).forEach(a => this.put(typeof a[0] === 'function' ? a[0]() : a[0], a[1], a[2])); }
  spot(k, x, v, o) { this.spots.push([k, Math.round(x), Math.round(v), ...(o || [])]); }
}
/* light of the day along the way: [v, red, green, blue], over the ramps */
const DAY = [[0, .86, .92, .92], [500, .9, .93, .9], [1100, .94, .92, .88], [1500, .98, .88, .8], [1900, .92, .76, .78], [2250, .72, .64, .82], [2460, .6, .62, .84], [3420, .6, .62, .84]];
export function gradeAt(v) { let k = 0; while (k < DAY.length - 2 && v > DAY[k + 1][0]) k++; const a = DAY[k], b = DAY[k + 1], t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(i => lerp(a[i], b[i], t)); }
/* nothing on the ground may be as loud as a bullet: past a ceiling (lower in the press hall, where the fight is) lightness rises only a quarter as fast */
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, Lof = c => { const y = .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]); return y > .008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
export const LAMP = rid('lamp'), hush = (c, top) => { const l = Lof(c); if (l <= top) return c.map(Math.round); let a = 0, b = 1; const want = top + (l - top) * .25; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (Lof(c.map(q => q * m)) > want) b = m; else a = m; } return c.map(q => Math.round(q * a)); };
export const grade = s => { const memo = new Map(); return (c, x, y, r, t) => { let v = s.v1 - y; v = Math.round((v + (bayer(x, y) - .5) * 64) / 64) * 64; const key = v * 4096 + r * 16 + t; let o = memo.get(key); if (o) return o; const g = gradeAt(v), glow = r === rid('brass') && t >= 5, top = v > 2380 ? 40 : v > 2050 ? 48 : 58; o = r === rid('lamp') ? hush([c[0] * .82, c[1] * .74, c[2] * .8], top) : glow ? hush(c, top + 8) : hush([c[0] * g[0], c[1] * g[1], c[2] * g[2]], top); memo.set(key, o); return o; }; };
/* people: four pixels wide, six high; they have jobs */
export const folk = (s, x, v, k) => { const c = [['red', 3], ['teal', 4], ['yellow', 4], ['suit', 5], ['roofb', 4], ['cream', 5]][k % 6], y = Math.round(s.y(v)); x |= 0; for (let i = 0; i < 4; i++) { s.i.sh(x + 2 + i, y + 1, -2); s.i.sh(x + 3 + i, y + 2, -1); } s.i.rect(x, y - 5, 3, 2, k % 3 ? 'hair' : 'wood', k % 3 === 1 ? 4 : 2); s.i.rect(x, y - 3, 3, 1, 'skin', 3); s.i.rect(x, y - 2, 3, 3, c[0], c[1]); s.i.px(x + 2, y - 1, c[0], c[1] - 1); s.i.px(x + 2, y, c[0], c[1] - 2); s.i.rect(x, y + 1, 3, 1, 'suit', 1); };
export function ribbon(s, a, b, phase) {
  const { i } = s, hw = RIB.hw, lift = Math.round(RIB.z * ST);
  for (let v = Math.min(b, s.v1 + 40); v >= Math.max(a, s.v0 - 40); v--) { const y = s.y(v), cx = ribX(v); for (let k = -hw; k <= hw; k++) i.sh(Math.round(cx + k + 13), Math.round(y + 6), -2); }
  for (let v = Math.ceil(b / 44) * 44; v >= a; v -= 44) { const y = Math.round(s.y(v)), cx = Math.round(ribX(v)); for (const g of [-1, 1]) { const X = cx + g * (hw + 2) | 0; i.rect(X - 1, y - lift, 3, lift + 2, 'wood', 2); i.rect(X - 1, y - lift, 1, lift + 2, 'wood', 4); i.rect(X - 2, y + 1, 5, 2, 'stone', 2); } }
  for (let v = Math.min(b, s.v1 + 40); v >= Math.max(a, s.v0 - 40); v--) { const y = s.y(v) - lift, cx = Math.round(ribX(v)), bx = ribX(v + 1) - ribX(v), u = ((-v % 44) + 44) % 44, sag = u < 4 ? .8 : u > 34 ? -.9 : 0; for (let k = -hw - 1; k <= hw + 1; k++) { const e = abs(k); if (e === hw + 1) { i.px(cx + k, y, 'ink', 1); continue; } let t = 3.7 - smooth(2050, 2440, v) * .9 + sag + (noise(k / 9, v / 13, 5) - .5) * .5 + (k < -hw + 2 ? 1 : k > hw - 3 ? -1.2 : 0), q = phase(k, v, cx); i.px(cx + k, y, q ? q[0] : 'paper', (q ? q[1] - smooth(2050, 2440, v) * .8 : t) + (q && q[2] ? t - 4 : 0)); } }
  for (let v = Math.ceil(b / 44) * 44; v >= a; v -= 44) { const y = Math.round(s.y(v)) - lift, cx = Math.round(ribX(v)); if (v > b || v < a) continue; for (let k = -hw - 4; k <= hw + 4; k++) { const e = abs(k) > hw + 1; i.px(cx + k, y - 1, e ? 'brass' : 'steel', e ? 4 : 5); i.px(cx + k, y, e ? 'brass' : 'steel', e ? 3 : 4); i.px(cx + k, y + 1, e ? 'brass' : 'steel', e ? 2 : 2); i.px(cx + k, y + 2, e ? 'brass' : 'steel', 1); if (!e) i.sh(cx + k, y + 3, -2); } }
}
/* what is written on it */
export const txtA = (k, v) => { const c = Math.floor((k + 19) / 20), u = (k + 19) - c * 20, l = Math.floor(v / 3); if (abs(k) > 18 || u > 17 || v % 3 !== 1) return 0; const para = hash(l >> 3, c, 5); if (l % 8 === 7) return 0; if (l % 8 === 6 && u > 4 + para * 10) return 0; return hash(l, (u / 2.6 | 0) + c * 9, 8) > .22 ? ['paper', 2.2] : 0; };
