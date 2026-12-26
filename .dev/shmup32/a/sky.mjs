// What stands higher than the clouds of stage 2: a beacon, the night train on its viaduct, a rock with a village of readers, the mail airship; and the dial THE IMPACT FACTOR hangs in front of. All in the second picture; without it the sky is simply empty.
import { paint, mat, sph, ell, box, cap, cyl, tor, ext, pext, poly, cut, fuse, tr, field, hash, noise, fbm, clamp, smooth, Img, rng, bayer4 } from './px.mjs';
import { M } from './cast.mjs'; import * as K from './world.mjs'; import { puffs } from './night.mjs';
const PI = Math.PI, abs = Math.abs, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, at2 = Math.atan2, lap = (u, n, d) => ((u % n) + n) % n < d, m = (r, o) => mat(r, { k: 1.1, ...o });
/* the clouds it stands in: a skirt round the foot, torn at the edge */
const skirt = (im, x0, x1, y, r, s, n = 22, up = 0) => { const g = rng(s), ps = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = x0 + (x1 - x0) * u + g.r(-6, 6), e = sin(PI * clamp(u, .06, .94)), yy = y - up * e + g.r(-4, 6); ps.push([x, yy, r * g.r(.6, 1) * (.55 + .45 * e), g.r(0, 6)]); if (i & 1) ps.push([x + g.r(-r, r), yy + r * .5, r * g.r(.3, .5), 8]); } puffs(im, ps, 0, 'moon', 2.3); return im; };
export function beacon() {
  const st = m('stone', { b: -1.7, f: (x, y, z) => lap(z, 26, 13) ? ['roofr', .1] : lap(z, 4.4, .7) ? -.6 : 0 }), rock = m('stone', { b: -2.4, f: (x, y, z) => (noise(x / 5, y / 5 + z / 4, 4) - .5) * 2.6 });
  const im = paint([fuse([ell(0, 0, 0, 34, 24, 22, rock), ell(-20, 6, -4, 22, 18, 18, rock), ell(24, 4, -6, 20, 16, 18, rock)], 6, rock), cyl(0, 0, 56, 'z', 12, 44, 1, st, 8.4), cyl(0, 0, 101, 'z', 12.6, 1.6, .6, m('iron')), tor(0, 0, 105, 12, .7, m('brass', { b: -1.4 })), cyl(0, 0, 107, 'z', 6.6, 5, .6, m('lamp', { glow: .98 })), ...[0, 1, 2, 3, 4, 5].map(i => cap(cos(i * PI / 3 + .3) * 6.8, sin(i * PI / 3 + .3) * 6.8, 102, cos(i * PI / 3 + .3) * 6.8, sin(i * PI / 3 + .3) * 6.8, 112, .7, .7, M.iron)), cyl(0, 0, 115, 'z', 8.6, 3.4, .6, m('red', { b: -2 }), 2), sph(0, 0, 119, 1.6, m('brass', { b: -1 })), box(28, 8, 14, 9, 6, 6, .4, m('stone', { b: -2.6, f: (x, y, z, nx, ny) => ny > .6 && abs(z - 13) < 2.2 && lap(x + 40, 6, 2.6) ? ['lamp', 0, .75] : 0 })), pext([[18, 0], [38, 0], [28, 6]], 0, 1, .2, m('roofb', { b: -2 }))], { w: 132, h: 150, ox: 62, oy: 108, tilt: .82, edgeZ: 3 });
  im.ax = 62; im.ay = 108; return skirt(im, 24, 106, 118, 20, 5, 20, -4);
}
export function viaduct() {
  const W = 384, st = m('stone', { b: -1.7, f: (x, y, z, nx, ny, nz) => nz > .6 ? -.4 : lap(z, 5, .8) ? -.7 : lap(x + 400 + (Math.floor(z / 5) & 1) * 4, 8, .8) ? -.5 : (hash(Math.floor((x + 400) / 8), Math.floor(z / 5), 2) - .5) * .9 }), P = 48;
  const wall = field((x, y, z) => { const u = ((x + 480) % P + P) % P - P / 2, a = z > 34 ? hyp(u, z - 34) - 17.5 : abs(u) - 17.5; return Math.max(abs(y) - 7, z - 60, -z - 30, -a, abs(x) - W / 2) * .9; }, [0, 0, 20], 220, st);
  const g = [wall, box(0, 0, 61, W / 2, 9, 1.6, .3, m('stone', { b: -2 })), box(0, -8.4, 64, W / 2, .7, 1.8, .2, m('stone', { b: -1.7 })), box(0, 8.4, 64, W / 2, .7, 1.8, .2, m('stone', { b: -1.4, f: x => lap(x + 400, 6, 1) ? -1 : 0 })), box(0, 0, 62.8, W / 2, 5.4, .5, .1, m('earth', { b: -2.4, f: (x, y) => abs(abs(y) - 3) < .7 ? ['steel', 1.6] : lap(x + 400, 4, 1.4) ? ['wood', -1] : 0 })), ...Array.from({ length: 8 }, (_, i) => [cyl(-168 + i * P, 9, 68, 'z', .7, 5, 0, M.iron), box(-168 + i * P, 9, 74, 1.5, 1.5, 1.5, .4, m('lamp', { glow: .86 }))]).flat()];
  const im = paint(g, { w: W, h: 124, ox: W / 2, oy: 74, tilt: .8, edgeZ: 3, line: false }); im.ax = W / 2; im.ay = 74; return skirt(im, -10, W + 10, 98, 24, 9, 46);
}
/* the night train: an engine and five coaches, somebody reading in every window. k: smoke has its own pictures; wheels do not show */
export function train(k) {
  const car = (x, c) => [box(x, 0, 6, 15.4, 4.6, 5, 1.6, m(c, { b: -1.9, f: (a, y, z, nx, ny) => ny > .6 && z > 4.6 && z < 8.4 ? lap(a - x + 40, 5.2, 3.4) && hash(Math.floor((a - x + 40) / 5.2), x, k) > .14 ? ['lamp', 0, .82] : -1 : 0 })), box(x, 0, 11, 15, 4, .9, .5, m('iron', { b: 0, f: a => lap(a - x + 40, 7, 1) ? -.8 : 0 }))];
  const g = [...[0, 1, 2, 3, 4].flatMap(i => car(-66 + i * 33, i === 1 ? 'teal' : 'red')), cyl(104, 0, 6, 'x', 4.4, 13, 1.4, m('iron', { b: .6, spec: .3, f: x => lap(x, 8, 1) ? ['brass', -1] : 0 })), box(88, 0, 7, 5, 4.8, 6, 1, m('green', { b: -1.6, f: (x, y, z, nx, ny) => ny > .6 && z > 7 && z < 11 && abs(x - 88) < 3 ? ['ember', 0, .6] : 0 })), cyl(110, 0, 12, 'z', 1.8, 2.6, .4, M.dark), sph(102, 0, 11, 2, m('brass', { b: -1 })), sph(118.4, 0, 6, 2.2, m('lamp', { glow: .98 }))];
  const im = paint(g, { w: 212, h: 26, ox: 84, oy: 18, tilt: .8, edgeZ: 3 }); im.ax = 84; im.ay = 18; return im;
}
/* a village that would rather read: book-roofed houses on a rock, one lit window after another */
export function rock() {
  const r = m('stone', { b: -3.1, f: (x, y, z, nx, ny, nz) => nz > .72 ? ['grass', -2.2 + noise(x / 4, y / 4, 3) * 1.6] : (noise(x / 6, z / 3 + y / 8, 4) - .5) * 3 }), W = 214, H = 168, ox = 104, oy = 98;
  const im = paint([fuse([ell(0, 0, -22, 72, 40, 48, r), ell(-40, 10, -30, 44, 30, 40, r), ell(48, 8, -30, 40, 28, 42, r), ell(6, 22, -34, 54, 26, 38, r)], 10, r)], { w: W, h: H, ox, oy, tilt: .62, edgeZ: 3 });
  const put = (p, x, y) => im.blit(p, ox + x - p.ax | 0, oy + y - p.ay | 0), dk = p => { const o = new Img(p.w, p.h); for (let i = 0; i < p.r.length; i++) if (p.r[i]) { o.r[i] = p.r[i]; o.t[i] = Math.max(0, p.r[i] === K.LAMP ? p.t[i] : p.t[i] - 1.6 - (p.t[i] > 4 ? .6 : 0)); } o.ax = p.ax; o.ay = p.ay; return o; };
  [[() => K.houses[3](), -34, -30], [() => K.pine(1), 38, -36], [() => K.houses[1](), 14, -36], [() => K.pine(2), -60, -22], [() => K.tree(1), 60, -20], [() => K.houses[4](), 46, -14], [() => K.houses[5](), -52, -4], [() => K.lamp(), -14, -8], [() => K.houses[0](), 4, -2], [() => K.lamp(), 34, 4], [() => K.tree(2), -26, 6], [() => K.pine(0), 62, 6], [() => K.bush(1), 32, 10]].forEach(([p, x, y]) => put(dk(p()), x, y));
  im.ax = ox; im.ay = oy; return skirt(im, 28, 184, 128, 24, 15, 30, -16);
}
/* the mail airship, going the other way */
export function airship(k) {
  const env = m('roofb', { b: -1.6, k: 1.3, f: (x, y, z) => { const a = at2(y, z + 0) / (PI / 5); if (abs(((a % 1) + 1) % 1 - .5) > .46) return -.8; if (abs(x) < 47 && abs(x) > 40) return ['red', -.4]; if (abs(x) < 54 && abs(x) > 51) return ['cream', -1.8]; return 0; } });
  const g = [ell(0, 0, 26, 74, 21, 21, env), ...[[0, 1], [0, -1], [1, 0]].map(([z, y]) => tr(pext([[-10, 0], [12, 0], [6, 15], [-12, 15]], 0, .9, .4, m('red', { b: -1.8 })), { x: -60, y: y * 9, z: 26 + z * 9, rx: z ? PI / 2 : y < 0 ? PI : 0 })), box(8, 6, 3, 21, 4.6, 4.4, 1.6, m('wood', { b: -1, f: (x, y, z, nx, ny) => ny > .5 && z > 1.8 && z < 5.4 && lap(x + 40, 5, 3) ? ['lamp', 0, .86] : 0 })), cyl(-20, 14, 8, 'x', 3, 4, 1, M.iron), cyl(30, 16, 8, 'x', 3, 4, 1, M.iron), tr(cap(-6, 0, 0, 6, 0, 0, .8, .8, m('steel')), { x: -26, y: 14, z: 8, rz: PI / 2, ry: k * PI / 2 }), sph(76, 0, 26, 1.8, m('ember', { glow: k ? .8 : .4 }))];
  const im = paint(g, { w: 164, h: 74, ox: 80, oy: 50, tilt: .55, edgeZ: 3 }); im.text('AIR MAIL', 82, 24, 'cream', [4, 4, 4, 3, 3, 3, 2, 2], { align: 'c' }); im.ax = 80; im.ay = 50; return im;
}
/* the dial: a ring of girders over the clouds, 0 to 100, lamps on its rim. It is darker than anything that shoots. red: 1 when the wheel has had enough */
export function dial(red) {
  const W = 340, H = 300, X = 170, Y = 150, SY = .86, im = new Img(W, H), put = (x, y, r, t) => im.px(x, y, r, clamp(t + (bayer4(x, y) - .5) * .5, 0, 7));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5 - X, dy = (y + .5 - Y) / SY, q = hyp(dx, dy), a = (at2(dy, dx) + 2 * PI) % (2 * PI), u = a / (PI / 24), l = (-dx - dy) / q * .55;
    if (q > 162 || q < 86) continue; const rim = q > 153, inr = q < 93, lat = !rim && !inr;
    if (rim) put(x, y, 'iron', q > 160.4 ? 1 : q < 154.6 ? 1.2 : 2.6 + l + (lap(a * 156, 9, 1.2) ? -1 : 0)); else if (inr) put(x, y, 'iron', q > 91.6 || q < 87.4 ? 1.2 : 2.7 + l);
    else { const s = (u % 2 + 2) % 2, main = abs(((u + 1.5) % 6 + 6) % 6 - 1.5) * PI / 24 * q; if (main < 3) { put(x, y, 'iron', main > 2 ? 1 : 2.4 - l * .4); continue; } const v = (q - 93) / 30, f = ((v + u * .5) % 1 + 1) % 1, g = ((v - u * .5) % 1 + 1) % 1; if (q < 153 && q > 93 && (f < .055 || g < .055) && q < 123) put(x, y, 'iron', 1.6); else if (abs(q - 123.5) < 1.3) put(x, y, 'iron', 2.4 + l); else if (q > 140 && abs(s - 1) > .93) put(x, y, red ? 'red' : 'brass', q > 144 && lap(u + .3, 6, .7) ? 2.4 : 1.7); }
  }
  for (let i = 0; i < 24; i++) { const a = i * PI / 12, x = X + cos(a) * 157, y = Y + sin(a) * 157 * SY; for (const [i2, j, t] of [[0, 0, 5], [-1, 0, 3], [1, 0, 3], [0, -1, 3], [0, 1, 3]]) im.px(x + i2, y + j, red ? 'ember' : 'lamp', red ? t - 1 : t); }
  im.outline({ ramp: 'ink', lit: 0 }); im.ax = X; im.ay = Y; return im;
}
