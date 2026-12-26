// The painter's toolkit. Everything is painted as (ramp, tone) pairs, never as free colours: light, shadow, wear and grading move along hand-chosen ramps.
// Solids are described as distance fields, lit from the upper left, quantised to the ramps, cleaned of stray pixels, then lined, then corrected by hand with stamps.
import { deflateSync, inflateSync } from 'node:zlib'; import { readFileSync, writeFileSync } from 'node:fs';
const HERE = new URL('.', import.meta.url).pathname;
/* ---------------------------------------------------------------- ramps: dark and cool to light and warm */
const RAMPDEF = {
  ink: '0b0818 17112c 261c44 3a2d5e 54467a 776a97 a097b5',
  steel: '110f24 212545 36415f 526280 7689a0 a0b4bd cfdcd6 fbfdf0',
  brass: '1f0e22 48202a 7b3a22 ad5f1f d68f28 f0bf43 fbe383 fffcd8',
  red: '1c0822 43103a 751a3e a92438 d63a35 f0623e fb9a63 ffdcb0',
  cream: '2f1f38 5c4452 8b6a62 b89374 dabb8e f0dbae fbf0d2 ffffff',
  green: '0a1626 0f3440 175a4e 2a8456 53ac5c 8dd06a cbf094 faffdc',
  teal: '0a1428 12304a 1a5265 2b7a80 4fa396 87c9a8 c4e8c2 f5fde4',
  suit: '12142a 252a44 3b435e 566176 77838f 9fa9ac c9cfc6 eef0e0',
  hair: '3c2028 74441f ae7422 dba534 f4cf5a fdec97 fffbd8',
  skin: '4a2030 874537 c37a53 e8ad82 f9d4ad fff0d8',
  wood: '180e22 331c2e 573332 7d503d a57450 c89c69 e6ca98',
  card: '2a1626 553036 85543f b07d50 d2a56c e9c88f f8e6ba',
  yellow: '2c1430 62303a a05e2e d08f2a edbb3a fbdc5e fff1a0 fffde0',
  grass: '0c1a2b 122d39 1a4244 265a4b 3c7450 5a8c54 80a55e a9bd74',
  leaf: '091525 0e2632 14393c 1d4f43 2f6846 49804a 6b9852 94b062',
  earth: '1c1630 35273f 53404c 735b55 93785f b0966e ccb584',
  roofb: '131430 212a4b 34425f 4c5e79 697e90 8c9ea6 b2beb8',
  roofr: '221030 441d3a 6a323e 904a44 b1684e c98d63 deb285',
  roofg: '0e1a2c 183540 26524e 3c7060 5f8f72 8bab86 b5c49b',
  stone: '1b1832 312f4b 4c4a62 6b6a78 8d8b8c aeaa9f cdc7b2',
  paper: '29254a 47446c 6a688c 8d8ba4 aeacb8 cbc8c6 e4dfd0',
  water: '0a0a24 111436 1a2350 26376a 385182 56739a 86a0b2 bccbc8',
  river: '0a1530 102a48 193f5c 265970 3b7684 5b949a 8cb6b0 c2d8c8',
  iron: '0a0a1c 14162c 20253e 303850 455066 5f6c7e 838f98 adb5b0',
  glass: '0b1230 143058 205a86 3a8cb0 74bfd0 b8e6e4 f4ffff',
  pink: '26082e 5a1048 97205e d13b74 f56f8f ffabb0 ffe4dc',
  blue: '0a1030 142660 1f4a9c 2f7ad4 58aef4 9ad8ff e2f8ff',
  cyan: '08182c 0e3a50 147890 22b2b8 62e4d4 b4fce8 f6fffa',
  gold: '2a1020 6a3018 a86018 dc9820 f8c838 fff080 ffffe8',
  ember: '1a0c24 3c1430 74202e b83420 ec6018 fc9c28 fcd858 fff8c0 ffffff',
  fire: '1c1428 32203a 4e2f48 6e3446 9c3034 d04a22 f47e1e fcb834 fee878 fffce0',
  smoke: '1d1830 312a46 4a4160 675d78 887e90 aca2a6 d0c8be',
  black: '07060f 100d1c 1b172c 2a2540 40395a 615a7a 928ca2 cdcad2',
  lamp: '120c1e 281c30 473248 6e4c4e 966c54 b98c62 d8b47c f0dca8',
  moon: '14173a 252e58 384672 526089 8092b0',
};
export const RN = Object.keys(RAMPDEF), RAMP = [null], RID = {};
RN.forEach((n, i) => { RID[n] = i + 1; RAMP.push(RAMPDEF[n].split(' ').map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)])); });
export const rid = n => { if (typeof n === 'number') return n; if (!RID[n]) throw new Error('no ramp ' + n); return RID[n]; };
export const len = n => RAMP[rid(n)].length;
/* ---------------------------------------------------------------- numbers */
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const hash = (x, y = 0, s = 0) => { let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x85ebca6b) ^ Math.imul((y | 0) + 0x165667b1, 0xc2b2ae35) ^ Math.imul((s | 0) + 1, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
export const noise = (x, y, s = 0, px = 0, py = 0) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (a, p) => p ? ((a % p) + p) % p : a, h = (a, b) => hash(w(a, px), w(b, py), s); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
export const fbm = (x, y, o = 4, s = 0, px = 0, py = 0) => { let a = 0.5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * noise(x, y, s + i * 7, px, py); t += a; a *= 0.5; x *= 2; y *= 2; px *= 2; py *= 2; } return r / t; };
export const rng = seed => { let s = seed | 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(f.r(a, b + 1)); f.pick = l => l[Math.floor(f() * l.length)]; return f; };
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
export const bayer = (x, y) => (B8[(y & 7) * 8 + (x & 7)] + 0.5) / 64, bayer4 = (x, y) => ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] + 0.5) / 16;
/* ---------------------------------------------------------------- a picture of (ramp, tone) */
export class Img {
  constructor(w, h) { this.w = w; this.h = h; this.r = new Uint8Array(w * h); this.t = new Uint8Array(w * h); }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.r[y * this.w + x] > 0; }
  px(x, y, n, t) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (!n) { this.r[i] = 0; return; } const id = rid(n); this.r[i] = id; this.t[i] = clamp(Math.round(t), 0, RAMP[id].length - 1); }
  sh(x, y, d, min = 0) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.r[i]) this.t[i] = clamp(this.t[i] + d, min, RAMP[this.r[i]].length - 1); }   // move a pixel along its ramp
  rect(x, y, w, h, n, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, n, t); return this; }
  frame(x, y, w, h, n, t, t2 = t) { for (let i = 0; i < w; i++) { this.px(x + i, y, n, t); this.px(x + i, y + h - 1, n, t2); } for (let j = 0; j < h; j++) { this.px(x, y + j, n, t); this.px(x + w - 1, y + j, n, t2); } return this; }
  line(x0, y0, x1, y1, n, t) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { if (typeof n === 'function') n(x0, y0); else this.px(x0, y0, n, t); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return this; }
  stamp(x, y, rows, map, flip) { rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const c = s[flip ? s.length - 1 - i : i], m = map[c]; if (m) this.px(x + i, y + j, m[0], m[1]); else if (c === '~') this.px(x + i, y + j, 0); } }); return this; }
  blit(o, x, y, f) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const k = j * o.w + i; if (!o.r[k]) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; if (f && !f(X, Y, i, j)) continue; const q = Y * this.w + X; this.r[q] = o.r[k]; this.t[q] = o.t[k]; } return this; }
  crop(x, y, w, h) { const o = new Img(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.has(x + i, y + j)) { o.r[j * w + i] = this.r[(y + j) * this.w + x + i]; o.t[j * w + i] = this.t[(y + j) * this.w + x + i]; } return o; }
  copy() { const o = new Img(this.w, this.h); o.r.set(this.r); o.t.set(this.t); return o; }
  flip() { const o = new Img(this.w, this.h); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { o.r[j * this.w + i] = this.r[j * this.w + this.w - 1 - i]; o.t[j * this.w + i] = this.t[j * this.w + this.w - 1 - i]; } return o; }
  bounds() { let a = this.w, b = this.h, c = -1, d = -1; for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.r[j * this.w + i]) { if (i < a) a = i; if (i > c) c = i; if (j < b) b = j; if (j > d) d = j; } return c < 0 ? [0, 0, 1, 1] : [a, b, c - a + 1, d - b + 1]; }
  remap(f) { for (let i = 0; i < this.r.length; i++) if (this.r[i]) { const q = f(this.r[i], this.t[i], i % this.w, i / this.w | 0); if (q) { this.r[i] = rid(q[0]); this.t[i] = clamp(Math.round(q[1]), 0, RAMP[this.r[i]].length - 1); } } return this; }
  /* outer line one pixel wide in the darkest tone of what it borders; on the lit side one tone up */
  outline(o = {}) {
    const add = [], W = this.w, H = this.h; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (this.r[y * W + x]) continue; const R = this.has(x + 1, y), D = this.has(x, y + 1), L = this.has(x - 1, y), U = this.has(x, y - 1); if (!(R || D || L || U)) continue; const lit = (R || D) && !(L || U), q = R ? y * W + x + 1 : D ? (y + 1) * W + x : U ? (y - 1) * W + x : y * W + x - 1; add.push(y * W + x, o.ramp ? rid(o.ramp) : this.r[q], (lit ? (o.lit ?? 1) : 0)); }
    for (let i = 0; i < add.length; i += 3) { this.r[add[i]] = add[i + 1]; this.t[add[i]] = add[i + 2]; } return this;
  }
  text(s, x, y, n, t, o = {}) {                                            // Press Start 2P. t: tone, or a list of eight (one a row)
    const F = font(), sc = o.s || 1, w = s.length * 8 * sc; x = Math.round(x - (o.align === 'c' ? (w - sc) / 2 : o.align === 'r' ? w - sc : 0));
    const put = (dx, dy, nn, tt) => { for (let k = 0; k < s.length; k++) { const g = F[s.charCodeAt(k)]; if (!g) continue; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (g[j] & 128 >> i) this.rect(x + dx + (k * 8 + i) * sc, y + dy + j * sc, sc, sc, nn, Array.isArray(tt) ? tt[j] : tt); } };
    if (o.sh) put(o.shx ?? sc, o.shy ?? sc, o.sh[0], o.sh[1]); if (o.line) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) put(a, b, o.line[0], o.line[1]); put(0, 0, n, t); return this;
  }
  rgba(grade) { const o = Buffer.alloc(this.w * this.h * 4); for (let i = 0; i < this.r.length; i++) if (this.r[i]) { let c = RAMP[this.r[i]][this.t[i]]; if (grade) c = grade(c, i % this.w, i / this.w | 0, this.r[i], this.t[i]); o[i * 4] = c[0]; o[i * 4 + 1] = c[1]; o[i * 4 + 2] = c[2]; o[i * 4 + 3] = 255; } return o; }
}
let FNT; export function font() { if (!FNT) { FNT = {}; const j = JSON.parse(readFileSync(HERE + 'font.json')); for (const k in j) FNT[k] = j[k].match(/../g).map(h => parseInt(h, 16)); } return FNT; }
/* ---------------------------------------------------------------- distance fields. Units: pixels. x right, y down (north is up), z towards you */
const V = (x, y, z) => [x, y, z], I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const part = (d, c, r, m) => ({ d, c, r, m, M: I3, T: [0, 0, 0], s: 1 });       // world → local: q = M (p - T) / s
export const sph = (x, y, z, r, m) => part((X, Y, Z) => Math.hypot(X - x, Y - y, Z - z) - r, V(x, y, z), r, m);
export const ell = (x, y, z, a, b, c, m) => part((X, Y, Z) => { const p = (X - x) / a, q = (Y - y) / b, w = (Z - z) / c, k0 = Math.sqrt(p * p + q * q + w * w), k1 = Math.hypot(p / a, q / b, w / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }, V(x, y, z), Math.max(a, b, c), m);
export const box = (x, y, z, a, b, c, r, m) => part((X, Y, Z) => { const p = Math.abs(X - x) - a + r, q = Math.abs(Y - y) - b + r, w = Math.abs(Z - z) - c + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(w, 0)) + Math.min(Math.max(p, q, w), 0) - r; }, V(x, y, z), Math.hypot(a, b, c), m);   // half sizes, rounding
export const cap = (ax, ay, az, bx, by, bz, r1, r2, m) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1; return part((X, Y, Z) => { const h = clamp(((X - ax) * dx + (Y - ay) * dy + (Z - az) * dz) / L, 0, 1); return Math.hypot(X - ax - dx * h, Y - ay - dy * h, Z - az - dz * h) - (r1 + (r2 - r1) * h); }, V((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Math.sqrt(L) / 2 + Math.max(r1, r2), m); };
export const cyl = (x, y, z, ax, r, hl, rd, m, r2 = r) => part((X, Y, Z) => { X -= x; Y -= y; Z -= z; const a = ax === 'x' ? X : ax === 'y' ? Y : Z, q = ax === 'x' ? Math.hypot(Y, Z) : ax === 'y' ? Math.hypot(X, Z) : Math.hypot(X, Y), R = r2 === r ? r : r + (r2 - r) * clamp((a + hl) / (2 * hl), 0, 1), dr = q - R + rd, da = Math.abs(a) - hl + rd; return Math.min(Math.max(dr, da), 0) + Math.hypot(Math.max(dr, 0), Math.max(da, 0)) - rd; }, V(x, y, z), Math.hypot(hl, Math.max(r, r2)), m);
export const tor = (x, y, z, R, r, m, ax = 'z') => part((X, Y, Z) => { X -= x; Y -= y; Z -= z; const a = ax === 'x' ? X : ax === 'y' ? Y : Z, q = ax === 'x' ? Math.hypot(Y, Z) : ax === 'y' ? Math.hypot(X, Z) : Math.hypot(X, Y); return Math.hypot(q - R, a) - r; }, V(x, y, z), R + r, m);
export const ext = (f, c, R, z, hz, rd, m) => part((X, Y, Z) => { const q = f(X, Y) + rd, w = Math.abs(Z - z) - hz + rd; return Math.min(Math.max(q, w), 0) + Math.hypot(Math.max(q, 0), Math.max(w, 0)) - rd; }, V(c[0], c[1], z), Math.hypot(R, hz), m);   // a flat shape given height; f: its 2D distance
export const field = (d, c, r, m) => part(d, c, r, m);
export const poly = pts => (X, Y) => { let d = 1e9, s = 1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = X - ax, wy = Y - ay, h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), qx = wx - ex * h, qy = wy - ey * h; d = Math.min(d, qx * qx + qy * qy); const c1 = Y >= ay, c2 = Y < by, c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * Math.sqrt(d); };
export const pext = (pts, z, hz, rd, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return ext(poly(pts), [(a + c) / 2, (b + d) / 2], Math.hypot(c - a, d - b) / 2, z, hz, rd, m); };
export const cut = (p, q) => { const f = p.d, g = q.d; return { ...p, d: (X, Y, Z) => Math.max(f(X, Y, Z), -g(X, Y, Z)) }; };                     // p without q
export const fuse = (l, k, m) => { let c = [0, 0, 0]; l.forEach(p => { c = c.map((v, i) => v + p.c[i] / l.length); }); let r = 0; l.forEach(p => { r = Math.max(r, Math.hypot(...p.c.map((v, i) => v - c[i])) + p.r); }); return part((X, Y, Z) => { let d = l[0].d(X, Y, Z); for (let i = 1; i < l.length; i++) { const e = l[i].d(X, Y, Z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; } return d; }, c, r + k, m || l[0].m); };   // melted together
const mul = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; }, app = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const flat = l => Array.isArray(l) ? l.flatMap(flat) : l ? [l] : [];
/* move, turn (radians, about x then y then z), scale a group; the material keeps its own coordinates */
export function tr(l, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) {
  const c = Math.cos, n = Math.sin, X = [1, 0, 0, 0, c(rx), -n(rx), 0, n(rx), c(rx)], Y = [c(ry), 0, n(ry), 0, 1, 0, -n(ry), 0, c(ry)], Z = [c(rz), -n(rz), 0, n(rz), c(rz), 0, 0, 0, 1], F = mul(Z, mul(Y, X)), inv = [F[0], F[3], F[6], F[1], F[4], F[7], F[2], F[5], F[8]];
  return flat(l).map(p => { const cc = app(F, p.c.map(v => v * s)), T0 = app(F, p.T.map(v => v * s)); return { ...p, c: [cc[0] + x, cc[1] + y, cc[2] + z], r: p.r * s, M: mul(p.M, inv), T: [T0[0] + x, T0[1] + y, T0[2] + z], s: p.s * s }; });
}
/* a material: ramp, k (contrast), b (tones up or down), spec (0-1), gl (tightness), glow (0-1: own light), dith, f(x, y, z local, nx, ny, nz) → tone shift, or [ramp, shift, own light] */
export const mat = (ramp, o = {}) => ({ ramp: rid(ramp), k: 1, b: 0, spec: 0, gl: 18, glow: -1, dith: 0, ...o });
/* paint the solids. o: w, h, ox, oy (where 0,0,0 is), tilt (radians from straight above, towards the south), ss, line (false = none), sun [x,y,z], amb, dif, fill, edge, ground (also return the shadow they throw on z = ground) */
export function paint(parts, o) {
  parts = flat(parts); const { w, h, ox, oy } = o, ss = o.ss || 2, th = o.tilt || 0, st = Math.sin(th), ct = Math.cos(th), D = [0, -st, -ct], img = new Img(w, h), Z = new Float32Array(w * h).fill(-1e9), tone = new Float32Array(w * h);
  const sl = o.sun || [-0.52, -0.55, 0.66], sn = Math.hypot(...sl), L = sl.map(v => v / sn), amb = o.amb ?? 0.13, dif = o.dif ?? 0.56, fill = o.fill ?? 0.13, Vw = [0, st, ct], Hv = [L[0] + Vw[0], L[1] + Vw[1], L[2] + Vw[2]], hn = Math.hypot(...Hv), HV = Hv.map(v => v / hn);
  const N = parts.length, sxs = parts.map(p => p.c[0]), sys = parts.map(p => p.c[1] * ct - p.c[2] * st), dl = parts.map(p => { const [a, b, c, d, e, f, g, i, j] = p.M, [tx, ty, tz] = p.T, s = p.s, fn = p.d; return p.M === I3 ? fn : (X, Y, Zz) => { X = (X - tx) / s; Y = (Y - ty) / s; Zz = (Zz - tz) / s; return fn(a * X + b * Y + c * Zz, d * X + e * Y + f * Zz, g * X + i * Y + j * Zz) * s; }; });
  let zmax = -1e9, zmin = 1e9; parts.forEach(p => { zmax = Math.max(zmax, p.c[2] + p.r); zmin = Math.min(zmin, p.c[2] - p.r); });
  const grd = o.ground, RB = parts.map(p => p.r + 0.5), act = new Int32Array(N), idx = { i: -1 };
  const at = (X, Y, Zz, n) => { let m = 1e9; for (let k = 0; k < n; k++) { const i = act[k], d = dl[i](X, Y, Zz); if (d < m) { m = d; idx.i = i; } } return m; };
  const all = (X, Y, Zz) => { let m = 1e9; for (let i = 0; i < N; i++) { const p = parts[i], b = Math.hypot(X - p.c[0], Y - p.c[1], Zz - p.c[2]) - p.r; if (b > m) continue; const d = b > 6 ? b + 1 : dl[i](X, Y, Zz); if (d < m) m = d; } return m; };
  const dark = (X, Y, Zz) => { let t = 0.8, k = 0, m = 1; while (t < 90 && k++ < 40) { const d = all(X + L[0] * t, Y + L[1] * t, Zz + L[2] * t); if (d < 0.03) return 0; m = Math.min(m, 6 * d / t); t += Math.max(d, 0.35); if (Zz + L[2] * t > zmax) break; } return smooth(0.1, 0.6, m); };
  const cnt = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x + 0.5 - ox, sy = y + 0.5 - oy; let n = 0; for (let i = 0; i < N; i++) { const a = sxs[i] - sx, b = sys[i] - sy; if (a * a + b * b < (RB[i] + 0.7) * (RB[i] + 0.7)) act[n++] = i; }
    if (!n) continue; let hits = 0, sum = 0, zt = 0; cnt.clear(); let glow = 0;
    for (let u = 0; u < ss; u++) for (let v = 0; v < ss; v++) {
      const X = sx + (v + 0.5) / ss - 0.5, Y = sy + (u + 0.5) / ss - 0.5, t0 = (zmax + 4 + Math.abs(Y) * st) / ct, p0 = X; let t = 0, hit = false;
      // a point on the picture plane: Y along (0, ct, -st), then back along the view until above everything
      const oyy = Y * ct + st * t0, ozz = -Y * st + ct * t0; let k = 0; const far = t0 + (Math.abs(Y) * st - zmin + 4) / ct;
      while (t < far && k++ < 90) { const d = at(p0, oyy + D[1] * t, ozz + D[2] * t, n); if (d < 0.02) { hit = true; break; } t += Math.max(d * 0.92, 0.04); }
      if (!hit) continue; const px = p0, py = oyy + D[1] * t, pz = ozz + D[2] * t, i = idx.i, e = 0.18, q = parts[i], f = dl[i];
      let nx = f(px + e, py, pz) - f(px - e, py, pz), ny = f(px, py + e, pz) - f(px, py - e, pz), nz = f(px, py, pz + e) - f(px, py, pz - e); const nn = Math.hypot(nx, ny, nz) || 1; nx /= nn; ny /= nn; nz /= nn;
      const mt = q.m, M = q.M; let lx = (px - q.T[0]) / q.s, ly = (py - q.T[1]) / q.s, lz = (pz - q.T[2]) / q.s; const Lx = M[0] * lx + M[1] * ly + M[2] * lz, Ly = M[3] * lx + M[4] * ly + M[5] * lz, Lz = M[6] * lx + M[7] * ly + M[8] * lz;
      let r = mt.ramp, sft = mt.b, gw = mt.glow; if (mt.f) { const a = mt.f(Lx, Ly, Lz, M[0] * nx + M[1] * ny + M[2] * nz, M[3] * nx + M[4] * ny + M[5] * nz, M[6] * nx + M[7] * ny + M[8] * nz); if (Array.isArray(a)) { if (a[0]) r = rid(a[0]); sft += a[1] || 0; if (a[2] !== undefined) gw = a[2]; } else if (a) sft += a; }
      const NL = nx * L[0] + ny * L[1] + nz * L[2], hx = px + nx * 0.6, hy = py + ny * 0.6, hz = pz + nz * 0.6; let ao = 1; if (o.ao !== 0) { ao = clamp((all(px + nx * 1.6, py + ny * 1.6, pz + nz * 1.6) / 1.6 + all(px + nx * 4, py + ny * 4, pz + nz * 4) / 4) / 2, 0, 1); ao = 0.45 + 0.55 * ao; }
      const lit = NL > 0 ? NL * (o.shadow === false ? 1 : dark(hx, hy, hz)) : 0, nv = Math.max(0, nx * Vw[0] + ny * Vw[1] + nz * Vw[2]), nh = Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]);
      let T = amb * ao + dif * lit * (0.6 + 0.4 * ao) + fill * nv * ao + Math.max(0, ny) * 0.05; T = 0.45 + (T - 0.45) * mt.k; if (mt.spec && lit > 0.05) T += mt.spec * Math.pow(nh, mt.gl); const LN = RAMP[r].length; if (gw >= 0) T = gw; T += sft / (LN - 1); if (gw >= 0) glow++;
      hits++; sum += T; zt = Math.max(zt === 0 ? -1e9 : zt, pz); cnt.set(r * 1000 + i % 1000, (cnt.get(r * 1000 + i % 1000) || 0) + 1);
    }
    if (hits < ss * ss * (o.cover ?? 0.5)) continue; let br = 0, bc = -1; for (const [k, c] of cnt) if (c > bc) { bc = c; br = k; } const q = y * w + x, dd = parts[br % 1000].m.dith; br = br / 1000 | 0;
    img.r[q] = br; Z[q] = zt; let T = sum / hits * (RAMP[br].length - 1); T += dd ? (bayer4(x, y) - 0.5) * dd : 0; tone[q] = T; img.t[q] = clamp(Math.round(T), 0, RAMP[br].length - 1);
  }
  clean(img, o.clean ?? 1);
  if (o.edge !== false) {                                                  // where one thing stands over another: a dark contact line below it, a light edge on its lit side
    const t2 = img.t.slice(), thr = o.edgeZ || 2.2; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const q = y * w + x; if (!img.r[q]) continue; const z = Z[q], a = Z[q - 1], b = Z[q - w], c = Z[q + 1], d = Z[q + w], G = RAMP[img.r[q]].length; let s = 0; if ((a > -1e8 && a - z > thr) || (b > -1e8 && b - z > thr)) s = -2; else if ((c > -1e8 && c - z > thr) || (d > -1e8 && d - z > thr)) s = -1; else if (z - a > thr || z - b > thr) s = 1; if (s) t2[q] = clamp(img.t[q] + s, 0, G - 1); } img.t = t2;
  }
  img.z = Z; if (o.line !== false) img.outline(o.line || {});
  if (grd !== undefined) { const s = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + 0.5 - ox, Y = (y + 0.5 - oy + grd * st) / ct; let t = 0.5, k = 0, z = grd; while (k++ < 50 && z < zmax) { const d = all(X + L[0] * t, Y + L[1] * t, z = grd + L[2] * t); if (d < 0.1) { s[y * w + x] = 1; break; } t += Math.max(d, 0.4); } } img.sh0 = s; }
  return img;
}
/* no pixel stands alone: one that differs from all four neighbours of its own ramp takes their middle tone */
export function clean(img, n = 1) {
  const { w, h } = img; for (; n > 0; n--) { const t = img.t.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (!img.r[q]) continue; const v = []; let same = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (img.r[k] !== img.r[q]) continue; if (img.t[k] === img.t[q]) { same = true; break; } v.push(img.t[k]); } if (!same && v.length >= 3) { v.sort((a, b) => a - b); t[q] = v[v.length >> 1]; } } img.t = t; } return img;
}
/* ---------------------------------------------------------------- png, sheets for looking at */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; }), crc = b => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
export function png(w, h, rgba) { const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); } const ch = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, d.length + 8)), d.length + 8); return o; }, H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', H), ch('IDAT', deflateSync(raw, { level: 6 })), ch('IEND', Buffer.alloc(0))]); }
export function unpng(b) { let p = 8, w, h, z = []; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw new Error('png kind'); } else if (t === 'IDAT') z.push(d); p += n + 12; } const r = inflateSync(Buffer.concat(z)), o = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) { if (r[y * (w * 4 + 1)]) throw new Error('png filter'); o.set(r.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4); } return { w, h, data: o }; }
/* lay pictures side by side, blown up, on a mid ground: for my own eyes */
export function sheet(file, imgs, sc = 4, o = {}) { const gap = 4, maxw = (o.w || 1500) / sc | 0; let x = gap, y = gap, rh = 0, W = 0; const pos = imgs.map(i => { if (x + i.w + gap > maxw && x > gap) { x = gap; y += rh + gap; rh = 0; } const p = [x, y]; x += i.w + gap; rh = Math.max(rh, i.h); W = Math.max(W, x); return p; }); const H = y + rh + gap, bg = o.bg || [58, 84, 84], d = Buffer.alloc(W * sc * H * sc * 4); for (let i = 0; i < d.length; i += 4) { const X = (i / 4) % (W * sc) / sc | 0, Y = (i / 4) / (W * sc) / sc | 0, k = (X >> 3) + (Y >> 3) & 1 ? 0 : 6; d[i] = bg[0] + k; d[i + 1] = bg[1] + k; d[i + 2] = bg[2] + k; d[i + 3] = 255; } imgs.forEach((im, n) => { const c = im.data || im.rgba(o.grade); for (let j = 0; j < im.h * sc; j++) for (let i = 0; i < im.w * sc; i++) { const s = ((j / sc | 0) * im.w + (i / sc | 0)) * 4; if (!c[s + 3]) continue; const q = ((pos[n][1] * sc + j) * W * sc + pos[n][0] * sc + i) * 4; d[q] = c[s]; d[q + 1] = c[s + 1]; d[q + 2] = c[s + 2]; } }); writeFileSync(file, png(W * sc, H * sc, d)); }
