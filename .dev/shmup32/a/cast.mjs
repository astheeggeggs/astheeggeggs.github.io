// The cast of stage 1. Every machine is modelled in pixels around (0,0), nose the way it flies, then corrected by hand.
import { paint, mat, sph, ell, box, cap, cyl, tor, ext, pext, poly, cut, fuse, tr, field, rid, hash, noise, clamp, lerp, smooth, Img, rng, bayer4 } from './px.mjs';
const PI = Math.PI, abs = Math.abs, sin = Math.sin, cos = Math.cos;
export const M = {
  red: mat('red', { spec: .5, gl: 14, k: 1.25 }), redM: mat('red', { k: 1.2, b: -.3 }), redD: mat('red', { b: -1.2, spec: .3, k: 1.1 }), brass: mat('brass', { spec: .55, gl: 12, k: 1.35 }), steel: mat('steel', { spec: .6, gl: 12, k: 1.35 }), dark: mat('iron', { spec: .35, gl: 10, b: -.8 }), iron: mat('steel', { b: -1.6, spec: .4 }),
  ivory: mat('cream', { spec: .3, gl: 10 }), black: mat('black', { spec: .5, gl: 10, b: -.6 }), glass: mat('glass', { spec: .8, gl: 20, b: -1 }), suit: mat('suit', { k: 1.3 }), trous: mat('suit', { b: -1, k: 1.1 }), hair: mat('hair', { k: 1.3 }), skin: mat('skin', { k: 1.2 })
};
const P = (l, w, h, ox, oy, o = {}) => { const i = paint(l, { w, h, ox, oy, ...o }); i.ax = ox; i.ay = oy; return i; };
const band = (m, f) => ({ ...m, f });

/* ------------------------------------------------ the red pen */
export function pen(k) { const roll = k * .3;
  const red = band(M.red, (x, y, z) => y > -2.1 && y < -.4 ? ['brass', 1.4] : y > 3.1 && y < 4.1 ? ['brass', 1] : 0);
  const nib = band(M.brass, (x, y) => abs(x) < .5 && y > 9.5 ? -3.4 : Math.hypot(x, y - 9.6) < 1.1 ? -4 : 0);
  const wing = s => pext([[s * 3, -3], [s * 13.5, -7.6], [s * 14.5, -5], [s * 12.4, .5], [s * 3, 4.4]], -.6, .9, .7, band(M.redM, (x, y) => { const a = abs(x); return a > 9.2 && a < 10.9 ? ['cream', 0] : a > 12.4 ? ['brass', 0] : a < 5 ? -1 : 0; }));
  const fin = s => pext([[s * 1, -10.6], [s * 6.2, -13.4], [s * 6.6, -11.4], [s * 2, -7.6]], 0, .8, .6, M.redD);
  const g = [cap(0, -8.6, 0, 0, 4, 0, 4.5, 4.1, red), cyl(0, 6, 0, 'y', 3.3, 1.7, .8, M.black), ext((x, y) => { const p = [[-3.2, 7], [-3.4, 9.8], [0, 16.6], [3.4, 9.8], [3.2, 7]]; return poly(p)(x, y); }, [0, 11.6], 6, 0, 1.1, .8, nib), cyl(0, -12.6, 0, 'y', 2.4, 1.4, .8, M.brass), wing(1), wing(-1), fin(1), fin(-1),
    cap(0, -10.4, 4.9, 0, -1.6, 5.2, .95, .8, M.brass), sph(0, -1.2, 5, 1.35, M.brass)];
  const im = P(tr(g, { ry: roll, rz: -k * .2 }), 37, 39, 18.5, 19.5, { });
  const ex = Math.round(-roll * 5 + k * .7); if (abs(k) < 2) im.stamp(15 + ex, 22, ['w.....w', 'kw...wk', '.k...k.'], { w: ['cream', 7], k: ['ink', 0] });
  return im;
}
/* the propeller: two blades and the disc they leave in the air (drawn over, half clear) */
export function prop(k, r = 7) { const a = k * PI / 4 + .4; return P(tr([cap(-r, 0, 0, -1, 0, 0, 1.2, .7, M.steel), cap(1, 0, 0, r, 0, 0, .7, 1.2, M.steel), sph(0, 0, .6, 1.3, M.brass)], { rz: a }), r * 2 + 5, r * 2 + 5, r + 2.5, r + 2.5, {}); }

/* ------------------------------------------------ you: Duncan on his back along a rolled manuscript, looking up at you. bank -2 .. 2; w: the tie flaps (0, 1); o.look: he waves */
export function ship(bank, w = 0, o = {}) {
  const ry = bank * .2, S = Math.sign(bank), A = abs(bank);
  const words = (x, y) => { const v = ((y % 2.6) + 2.6) % 2.6; return v < .95 && hash(Math.floor((y + 60) / 2.6), Math.floor((x + 9) / 2.2), 3) > .24; };
  const roll_ = band(mat('cream', { k: 1.35, b: .3 }), (x, y, z) => { const sp = y - x * .5; if (y > -20.6 && y < -16.6) return ['red', y < -20 || y > -17.4 ? -.8 : .7]; if (abs(x - 3.4) < .45 && y < 20) return -3; return x < 3 && (y > 12) && words(x, y) ? -2.7 : 0; });
  const page = band(mat('cream', { b: 1.2 }), (x, y) => x > 7.6 ? -2 : words(x, y) && abs(y) < 14 ? -2.8 : 0);
  /* a quill for each wing: the shaft, barbs in rows, two notches, the blue dipped end */
  const quill = s => { const k = S === 0 ? 1 : s === S ? 1 - .19 * A : 1 + .04 * A, pts = [[6, -4.6], [10.6, -8.4], [17, -8.4], [22, -4.6], [25.6, 1.6], [27.6, 10.4], [24.2, 7.4], [23, 9.6], [20.2, 5.4], [18.4, 8.2], [15.8, 3.6], [14, 6.6], [11.4, 2.8], [8, 4.8], [6, 2.8]].map(p => [(6 + (p[0] - 6) * k) * s, p[1] + (s === S ? A * 1.1 : -A * .5)]), dy = s === S ? A * 1.1 : -A * .5;
    return [pext(pts, .2, .8, .6, band(mat('blue', { k: 1.15, b: .9 }), (x, y0) => { const a = 6 + (abs(x) - 6) / k, y = y0 - dy, sp = y - (-5.4 + Math.pow(Math.max(0, a - 6) / 21, 2) * 15); if (abs(sp) < .62 && a < 26) return ['cream', 1.4]; const c = (a * .8 + y * 1.1 + 30) % 3.4; return [a > 13.6 ? 'blue' : 'cream', (a > 21 ? -1.9 : a > 13.6 ? -.3 : .5) - (c < .9 ? 1.2 : 0) - (sp > 1.4 ? .8 : 0)]; })), cap(s * 5, -3, 1.4, s * 9.6, -5 + dy * .5, 1.2, 1.4, .9, M.brass)]; };
  const su = mat('suit', { k: 1.3, b: .35 }), tr0 = mat('suit', { k: 1.15, b: -.5 });
  const jet = [cyl(0, 20.6, 0, 'y', 5.3, 1.7, 1, M.brass), cyl(0, 23.4, 0, 'y', 3.7, 1.6, .6, M.dark)];
  const leg = s => [cap(s * 3.6, 9.6, 8.6, s * 7.6, 14.2, 7, 2.6, 2.3, tr0), cap(s * 7.6, 14.2, 7, s * 6.6, 18.6, 4, 2.2, 1.8, tr0), box(s * 6.7, 21.4, 3.6, 1.9, 2.2, 1.8, 1, M.black)];
  const torso = box(0, 4.6, 9.6, 7, 6.2, 3, 1.8, band(su, (x, y, z, nx, ny, nz) => { if (nz < .4) return 0; const q = 3.9 - (y + 1.6) * .52, a = abs(x); if (y < 6 && a < q - .9) return ['cream', 1.2]; if (y < 6.4 && abs(a - q) < .95) return -2.2; return abs(x - .2) < .5 && y > 6.4 ? -1.8 : x > 3 && x < 5.8 && abs(y - 4.4) < .5 ? ['cream', .6] : 0; }));
  const arm = s => [cap(s * 7.6, 1.2, 9.6, s * 11, 4.6, 8, 2.5, 2.2, su), cap(s * 11, 4.6, 8, s * 10.2, -.6, 7, 2, 1.8, su), sph(s * 10, -2.4, 7.2, 1.9, M.skin)];
  const wave = [cap(7.6, 1.2, 9.6, 12.4, .4, 10, 2.5, 2.2, su), cap(12.4, .4, 10, 13.4 + w * 1.6, -6, 12, 2, 1.8, su), sph(13.7 + w * 2.2, -8.6, 12.6, 2.3, M.skin)];
  const tie = [box(0, .2, 13, 1.5, 1.2, .8, .4, M.red), cap(0, 1.8, 13, -S * .8 + w * .8, 6.4, 13.6, 1.1, 1.9, M.red), cap(-S * .8 + w * .8, 6.4, 13.6, -S * 1.8 + (w ? 2 : -.4), 10.6, 13.2, 1.8, .9, M.red)];
  const im = P(tr([cyl(0, -4, 0, 'y', 6, 23, .8, roll_), pext([[1, -15.4], [7, -15.6], [8.6, -11], [8.2, -5], [2, -4]], 4, .5, .4, page), jet, quill(1), quill(-1), leg(1), leg(-1), torso, arm(-1), o.look ? wave : arm(1), tie], { ry }), 65, 59, 32.5, 30.5, { tilt: .08 });
  heroNose(im, 32 + Math.round(ry * 3), 1, bank); heroHead(im, 25 + Math.round(ry * 9), 14, bank, o.look && w); return im;
}
/* the end of the roll, cut askew so that the coil shows */
function heroNose(im, cx, y, bank) { im.stamp(cx - 6, y, ['....kkkkk....', '..kkWWWWWkk..', '.kWWWkkkWWWk.', 'kWWkkCCCkWWCk', 'kWWkCWkCCkCCk', 'kCWWkkkCCkCDk', '.kCCWCCCkCDk.', '.kkCCCCDDDkk.', 'kLWkkkkkkkCDk'], { k: ['cream', 0], W: ['cream', 7], C: ['cream', 5], D: ['cream', 3], L: ['cream', 6] }); }
/* his head: 15 x 15, the same face as in the panel. He looks into the turn: 0 straight, 1 and 2 further round. Letters are parts; the light is laid on afterwards */
function heroHead(im, x, y, bank, grin) {
  const F = [[
    '....kkkkkkkk...', '..kkhhhhhhhhk..', '.khhhhhhhhhhhk.', '.khhhhshhhhhhk.', 'khhhhshhhhhhhhk', 'khhhshhhhhhhhhk', 'khhfshfhhfhhhhk', 'khffffffffffhhk', 'kKKKKKKfKKKKKKk', 'kfKWeeKKKWeeKfk', 'kfKeeeKfKeeeKfk', 'kffKKKfgfKKKffk', '.kfffffmmmfffk.', '..kfffffffffk..', '...kkkkkkkkk...'], [
    '....kkkkkkkk...', '..kkhhhhhhhhk..', '.khhhhhhhhhhhk.', '.khhhhhshhhhhk.', 'khhhhhshhhhhhhk', 'khhhhshhhhhhhhk', 'khhhfshfhhfhhhk', 'khhffffffffffhk', 'khKKKKKKfKKKKKk', 'khfKWeeKKKWeeKk', 'khfKeeeKfKeeeKk', 'kfffKKKffgKKKfk', '.kffffffmmmffk.', '..kfffffffffk..', '...kkkkkkkkk...'], [
    '....kkkkkkkk...', '..kkhhhhhhhhk..', '.khhhhhhhhhhhk.', '.khhhhhhshhhhk.', 'khhhhhhshhhhhhk', 'khhhhhshhhhhhhk', 'khhhhfshhfhhfhk', 'khhhfffffffffhk', 'khhhKKKKKfKKKKk', 'khhffKWeKKKWeKk', 'khhffKeeKfKeeKk', 'khffffKKKfgKKfk', '.khfffffffmmfk.', '..kkffffffffk..', '....kkkkkkkk...']][abs(bank)], fl = bank < 0;
  for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) { const c = F[j][fl ? 14 - i : i], X = x + i, Y = y + j; if (c === '.') continue; const u = i + j * .8;
    if (c === 'h') im.px(X, Y, 'hair', u < 6.4 ? 6 : u < 10 && i < 9 ? 5 : i > 12 || (i > 10 && j < 4) ? 2 : i > 10 ? 3 : hash(i * 3 + (j >> 1), j >> 2, 5) > .72 ? 3 : 4); else if (c === 's') im.px(X, Y, 'hair', 2); else if (c === 'f') im.px(X, Y, 'skin', j === 7 ? 3 : i > 11 || j > 12 ? 3 : i < 4 ? 5 : 4); else if (c === 'g') im.px(X, Y, 'skin', 2); else if (c === 'k') im.px(X, Y, j < 8 ? 'hair' : 'skin', 0); else if (c === 'K') im.px(X, Y, 'ink', j === 8 ? 1 : 0); else if (c === 'W') im.px(X, Y, 'cream', 7); else if (c === 'e') im.px(X, Y, 'glass', j === 9 ? 4 : 2); else if (c === 'm') im.px(X, Y, grin ? 'cream' : 'red', grin ? 7 : 2); }
  for (let i = 3; i < 12; i++) im.sh(x + i, y + 15, -2);
}

/* ------------------------------------------------ the staple: a chrome midge */
export function staple(k) {
  const st = mat('steel', { spec: .7, gl: 9, k: 1.5, f: (x, y) => abs(abs(x) - 5.4) < .5 && y < -1 ? -2 : 0 });
  const g = [fuse([cap(-8.6, -3.4, 0, 8.6, -3.4, 0, 2.7, 2.7, st), cap(-8.8, -3, 0, -8, 6, 0, 2.5, 1.9, st), cap(8.8, -3, 0, 8, 6, 0, 2.5, 1.9, st)], 1.4, st), cap(-8, 6, 0, -6.6, 9.6, 0, 1.7, .4, st), cap(8, 6, 0, 6.6, 9.6, 0, 1.7, .4, st),
    ell(0, -2.4, 1.6, 4.6, 4, 3.4, M.red), sph(0, .3, 3.6, 2.3, mat('cream', { b: 1.4 })), cap(-3, -2.2, 4.4, 3, -2.2, 4.4, 1, 1, M.redD), ...[-1, 1].map(s => cap(s * 1.6, -5.6, 1.6, s * 3.6, -10, 2, .7, .5, M.dark)), ...[-1, 1].map(s => sph(s * 3.8, -10.4, 2, 1.1, M.brass))];
  const im = P(tr(g, { rz: k * .26, ry: k * .2 }), 31, 31, 15.5, 15.5, {}); const ex = 15 - Math.round(k * .4), ey = 16; im.rect(ex - 0, ey, 2, 2, 'red', 1); im.px(ex, ey, 'red', 6); return im;
}
export function wings(f) { const im = new Img(41, 23); for (let y = 0; y < 23; y++) for (let x = 0; x < 41; x++) for (const q of [-1, 1]) for (const [cx, cy, a, b, an] of f ? [[10.5, -4, 8.6, 2.2, -.5], [8, 2.2, 5.8, 1.6, .3]] : [[10.5, -5.4, 8.8, 3.4, -.24], [8, 1.4, 6, 2.2, .24]]) { const X = (x + .5 - 20.5) * q - cx, Y = y + .5 - 12.5 - cy, c = cos(an), s = sin(an), u = (X * c + Y * s) / a, v = (-X * s + Y * c) / b, d = Math.hypot(u, v - .25 * u * u); if (d < 1) im.px(x, y, 'glass', d > .74 ? 6 : abs(v) < .16 || abs(u - .3) < .07 ? 3.4 : 5); } im.ax = 20.5; im.ay = 12.5; return im; }
/* ------------------------------------------------ the author query: a brass periscope */
export function query(k, o = 0) {
  const sw = [0, 1, 0, -1][k] * .11;
  const pts = [[-7.6, -5.6], [-7.2, -10], [-3.6, -13.4], [1, -14], [5.6, -12], [7.6, -7.6], [6.4, -3.2], [3, .2], [.6, 3.6], [.4, 6.6]], br = mat('yellow', { spec: .3, gl: 10, k: 1.45, b: -.7 });
  const g = [...tr([fuse(pts.slice(1).map((p, i) => cap(pts[i][0], pts[i][1], 0, p[0], p[1], 0, 3.5, 3.5, br)), .8, br), ...[[2, 5], [5, 7], [7, 9]].map(([a, b]) => { const p = pts[a], q = pts[a + 1]; return cap(p[0], p[1], 0, p[0] + (q[0] - p[0]) * .22, p[1] + (q[1] - p[1]) * .22, 0, 4.2, 4.2, M.brass); }),
    cyl(-7.8, -4, 0, 'y', 4.8, 2.4, 1, M.dark), sph(-7.8, -1.6, .6, 4.9 + o * .9, mat('cream', { b: 1.3, spec: .3 })), ...(o ? [tor(-7.8, -1.6, 2.4, 5.6, .9, mat('red', { glow: .7 }))] : [])], { rz: sw }), cyl(.4, 14, 0, 'z', 5.8, 3.4, 1.6, M.red), cyl(.4, 14, 3.4, 'z', 3.4, 1, .4, M.brass), sph(.4, 14, 4.2, 1.9, mat('ember', { glow: o ? 1 : .72 + (k & 1) * .14 })), cap(.4, 8, 0, .4, 10, 0, 1.6, 1.6, M.dark),
    ...[-1, 1].map(s => pext([[s * 5 + .4, 11.6], [s * 12 + .4, 14.2], [s * 13 + .4, 19.4], [s * 5 + .4, 17]], -.4, .8, .6, band(M.redM, x => abs(x) > 9.4 ? ['cream', -.6] : 0))), ...[-1, 1].map(s => cyl(s * 4.4 + .4, 19.6, -.6, 'y', 1.5, 1.6, .4, M.dark))];
  return P(g, 37, 45, 18.5, 20.5, {});
}
export function pupil() { const i = new Img(3, 3); i.stamp(0, 0, ['wkk', 'kkk', 'kkk'], { w: ['cream', 7], k: ['ink', 0] }); i.ax = 1.5; i.ay = 1.5; return i; }
/* ------------------------------------------------ tracked changes: a clamp. s 1 = [ green, -1 = ] red; o 0-2 how far it is open */
export function bracket(s, o, u = 0) {
  const col = s > 0 ? 'green' : 'red', en = mat(col, { spec: .3, gl: 14, k: 1.35, b: -.9, f: (x, y) => { const e = abs(y); return e > 7.4 && e < 9 ? ['brass', .4] : abs(x * s + 6.4) < .5 && e < 7 ? 1.4 : 0; } }), hz = mat('yellow', { k: 1.1, b: -.4, f: (x, y) => ((x * s + y * Math.sign(y || 1) + 40) % 4.4) < 2.2 ? ['ink', 1.4] : 0 }), d = o * 1.7;
  const jaw = q => [box(s * -1, q * (15.6 + d), 0, 7.4, 3.6, 3.6, 1.4, en), box(s * 5.8, q * (15.6 + d), .4, 2.4, 4.4, 4, 1.2, hz), cap(s * 7.6, q * (12.8 + d), 0, s * 8, q * (9.2 + d), 0, 1.9, .6, M.steel), cap(s * 3.4, q * (12.8 + d), 0, s * 3.4, q * (10.2 + d), 0, 1.5, .5, M.steel), cap(s * -4, q * 7, 3.4, s * -4, q * (14 + d), 3.6, 1.3, 1.3, M.steel), cyl(s * -4, q * 6.6, 3.4, 'y', 2.2, 3.2, .6, M.dark)];
  const g = [box(s * -4.6, 0, 0, 3.8, 14, 3.8, 1.4, en), jaw(1), jaw(-1), cyl(s * -3.4, 0, 3, 'z', 5.6, 2.4, 1.2, M.brass), cyl(s * -3.4, 0, 5.6, 'z', 3.7, .8, .3, M.dark), ...[0, 1, 2].map(i => { const a = (i + u / 3) * 2.094; return cap(s * -3.4 + Math.cos(a) * 3.4, Math.sin(a) * 3.4, 5.4, s * -3.4 + Math.cos(a) * 5.6, Math.sin(a) * 5.6, 5.4, 1, 1, M.dark); }), sph(s * -3.4, 0, 5, 2.6, mat(s > 0 ? 'cyan' : 'fire', { glow: .8 })), cap(s * 1, 0, 3, s * 5, 0, 3, 1.9, 1.9, M.dark), cap(s * 4.4, 0, 3, s * 6, 0, 3, 2.3, 2.3, M.brass), pext([[s * -8, -7], [s * -13, -2.4], [s * -13, 2.4], [s * -8, 7]], -.5, .9, .6, mat(col, { b: -1 })), cyl(s * -12.6, 0, -.4, 'x', 2.3, 1.4, .5, M.dark), cap(s * -14, 0, 0, s * (-15.2 - u % 2), 0, 0, 1.4, .5, mat('fire', { glow: .9 }))];
  return P(g, 35, 49, 17.5, 24.5, {});
}
/* ------------------------------------------------ the comment bubble: a blimp full of remarks, and the clerk who wrote them */
export function bubble(k) {
  const lines = [[-9, 13], [-5.2, 10], [-1.4, 14], [2.4, 7]], sk = mat('yellow', { k: 1.45, spec: .3, gl: 9, b: -.3, f: (x, y, z) => { if (z < 1) return -.6; for (let i = 0; i < 4; i++) { const [Y, L] = lines[i], w = (x + 14) / 3.4; if (abs(y - Y) < .72 && x > -14 && x < -14 + L * 2 && hash(Math.floor(w * 1.35), i, 4) > .16) return i === 3 ? ['red', -2.4] : ['ink', -4]; } const u = abs(((x + 22) % 11) - 5.5); return u > 5.05 ? -1 : 0; } });
  const env = fuse([ell(0, -2, 6, 21.5, 14.6, 11, sk), cap(-9, 8, 5, -13.4, 18, 3, 4.6, .8, sk)], 4, sk);
  const prp = s => [cyl(s * 21.6, 1, 5, 'y', 2.9, 4.4, 1.2, M.red), cap(s * 17, 1, 5, s * 21, 1, 5, 1.3, 1.3, M.brass), cyl(s * 21.6, -3.8, 5, 'y', 1.4, 1, .4, M.brass)];
  const bask = [box(3, 20, 0, 8.2, 5.4, 4, 1.4, mat('wood', { b: 1, f: (x, y, z) => ((x + 40) % 3 < 1) !== ((y + z + 40) % 3 < 1) ? -1.2 : .3 })), box(3, 20, 4, 8.8, 6, .8, .6, mat('wood', { b: 1.8 })), box(3, 19.6, 4.4, 6.8, 4, .8, .3, mat('wood', { b: -2.4 })), ...[-4.6, 10.6].map(x => cap(x, 15, 4, x, 9, 8, .6, .6, M.dark))];
  const im = P([env, prp(1), prp(-1), bask, pext([[-3, -15], [3, -15], [4, -20], [-4, -20]], 7, .8, .6, M.redM), cap(0, -10, 14.6, 0, -19, 9.6, .9, .9, M.red)], 61, 61, 30.5, 26.5, { tilt: .16 });
  im.rect(28, 45, 11, 3, 'teal', 3); im.rect(28, 45, 3, 2, 'teal', 5); im.rect(37, 45, 2, 3, 'teal', 1); person(im, 30, 37, 'wood', 3, k & 1); im.stamp(37, 41 + (k & 1), ['..kk.', 'kkwwk', 'wccwk', 'kkwwk', '..kk.'], { k: ['ink', 1], w: ['cream', 6], c: ['cream', 4] }); return im;
}
/* ------------------------------------------------ supplementary material: a parcel under two rotors */
export function parcel(k) {
  const c = mat('card', { k: 1.2, f: (x, y, z, nx, ny, nz) => nz > .6 ? (abs(x) < 1.7 ? ['cream', -1.4] : abs(y - 1) < .55 ? ['red', -.4] : abs(x + 9.4) < .4 ? -1 : (noise(x, y * .4, 3) - .5) * 1.1) : ny > .6 && abs(x) < 1.7 ? ['cream', -1.6] : 0 });
  const im = P([box(0, 1, 0, 10.6, 8.8, 7, .9, c), box(0, 1, 8, 13.6, 1.5, 1.2, .6, M.dark), cyl(0, 1, 9, 'z', 3, 1.2, .5, M.red), ...[-1, 1].flatMap(s => [cyl(s * 14, 1, 7, 'z', 2.6, 3, .8, M.brass)]), ...[-1, 1].map(s => cap(s * 1.4, 1, 10.4, s * 4.2, -2.4, 10, .8, .8, M.red)), box(5.4, 5.6, 7.4, 4.7, 4.2, .5, .3, mat('cream', { b: .8 })), sph(-6.4, 5.4, 7.6, 1.9, mat('ember', { glow: k ? 1 : .35 }))], 37, 33, 18.5, 17.5, { tilt: .3 }), was = im.r.slice(); im.outline({ ramp: 'cream' }); for (let i = 0; i < was.length; i++) if (!was[i] && im.r[i]) im.t[i] = 6; return im;
}
/* a rotor: the blades and what they leave in the air */
export function rotor(k, r = 9) { const a = k * PI / 6 + .2; return P(tr([cap(-r, 0, 0, r, 0, 0, 1, 1, mat('steel', { spec: .5 })), cyl(0, 0, .8, 'z', 1.6, .8, .3, M.brass)], { rz: a }), 2 * r + 5, 2 * r + 5, r + 2.5, r + 2.5, {}); }
export function pod(k) { return P([cap(0, -3, 0, 0, 3, 0, 3.8, 4.2, mat(['red', 'blue', 'green'][k], { spec: .7, gl: 8, k: 1.3, b: .3 })), cyl(0, -7.4, 0, 'y', 2.2, 1.6, .5, M.brass), cap(0, -9, 0, 0, -12, 0, 1.2, .4, M.brass), box(0, 1.6, 4, 2.6, 1.8, .7, .3, mat('cream', { b: .8 })), ...[-1, 1].map(s => pext([[s * 3.4, 0], [s * 8, 3.4], [s * 7.6, 6.4], [s * 3, 4.6]], 0, .7, .5, M.brass))], 21, 27, 10.5, 14.5, {}); }

/* a box person's head, seen from the front: 8 x 8. mouth open or shut, with or without glasses */
export function person(im, x, y, hair, ht, open, o = {}) { const H = [hair, ht], S = ['skin', 4], D = ['skin', 2], K = ['ink', 0]; im.stamp(x - 1, y - 1, ['.kkkkkk.', 'kHhhhHDk', 'kHHHHHDk', 'kSSSSSsk', o.glasses ? 'kGGSGGsk' : 'kSkSSksk', 'kSSSSSsk', open ? 'kSkkkSsk' : 'kSSkkSsk', '.kkkkkk.'], { k: K, H, h: [hair, ht + 2], D: [hair, ht - 1], S, s: D, G: ['ink', 1] }); }
