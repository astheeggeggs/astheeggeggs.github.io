// ITU-R BS.1770-4 loudness for Float32Array buffers at any sample rate (the shared mix meter's core).
//   import { kweight, loudness, shortTerm, integrated, band, peakOvers, meter } from './kweight.mjs'
// Channels: pass an array of Float32Arrays ([L, R] or [mono]). A mono buffer is counted as DUAL MONO by default (the same
// signal on both speakers, which is what Web Audio's mono -> stereo up-mix does to the shooter's bank), so a mono sine
// reads like a stereo one; pass {mono: 'single'} to count it on one channel (the BS.1770 calibration case).
// K-weighting: the BS.1770 pre-filter (high shelf, +4 dB above ~1.7 kHz) and the RLB high-pass (~38 Hz), two biquads
// derived from their analog prototypes by the bilinear transform with prewarping, so any rate works; at 48 kHz they
// reproduce the coefficient table printed in BS.1770 (checked in controls.mjs).
// Loudness of a block = -0.691 + 10 log10(sum over channels of mean square of the K-weighted signal).
// shortTerm(): 400 ms windows, 100 ms hop (BS.1770's gating block; EBU calls this "momentary"). integrated(): the
// BS.1770 gated integration over the same blocks (absolute gate -70 LUFS, relative gate -10 LU).
// band(): the same windows after a 1.5-5 kHz band-pass (4th-order Butterworth high-pass and low-pass) on the K-weighted
// signal, offset like full-band loudness, so a tone inside the band reads the same in both.

const PRE = { f0: 1681.974450955533, G: 3.999843853973347, Q: 0.7071752369554196 };
const RLB = { f0: 38.13547087602444, Q: 0.5003270373238773 };

export function kCoefs(fs) {
  let K = Math.tan(Math.PI * PRE.f0 / fs);
  const Vh = Math.pow(10, PRE.G / 20), Vb = Math.pow(Vh, 0.4996667741545416), Q = PRE.Q;
  let a0 = 1 + K / Q + K * K;
  const pre = { b: [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], a: [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
  K = Math.tan(Math.PI * RLB.f0 / fs); a0 = 1 + K / RLB.Q + K * K;
  const rlb = { b: [1, -2, 1], a: [1, 2 * (K * K - 1) / a0, (1 - K / RLB.Q + K * K) / a0] };
  return [pre, rlb];
}
// RBJ cookbook Butterworth sections (4th order = two biquads with Q 0.5412 and 1.3066)
function rbj(type, f0, Q, fs) {
  const w = 2 * Math.PI * f0 / fs, c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  return { b: b.map(v => v / a0), a: [1, -2 * c / a0, (1 - al) / a0] };
}
const BW4 = [0.5411961001461969, 1.3065629648763766];
export function bandCoefs(fs, lo = 1500, hi = 5000) {
  const s = BW4.map(q => rbj('hp', lo, q, fs));
  if (hi < fs / 2 * 0.95) BW4.forEach(q => s.push(rbj('lp', hi, q, fs)));
  return s;
}
export function biquads(x, secs) {                       // Direct Form I in float64; returns a Float64Array
  const y = Float64Array.from(x);
  for (const { b, a } of secs) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const [b0, b1, b2] = b, a1 = a[1], a2 = a[2];
    for (let i = 0; i < y.length; i++) { const xi = y[i], yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = yi; y[i] = yi; }
  }
  return y;
}
function chans(x, opts) {
  const c = Array.isArray(x) ? x : [x];
  return c.length === 1 && (opts.mono || 'dual') === 'dual' ? [c[0], c[0]] : c;
}
export function kweight(x, fs, opts = {}) { const secs = kCoefs(fs); return chans(x, opts).map(c => biquads(c, secs)); }
export function bandWeight(x, fs, opts = {}) { const secs = kCoefs(fs).concat(bandCoefs(fs, opts.lo, opts.hi)); return chans(x, opts).map(c => biquads(c, secs)); }

// per-window loudness (LUFS) of already-weighted channels: windows of `win` s every `hop` s, starting at 0.
// A window with no energy is -Infinity. `t` holds each window's centre in seconds.
export function blocks(ws, fs, win = 0.4, hop = 0.1) {
  const W = Math.round(win * fs), H = Math.round(hop * fs), n = ws[0].length, L = [], t = [];
  // running sums of squares (float64 prefix sums) so the cost is linear
  const P = ws.map(y => { const p = new Float64Array(y.length + 1); for (let i = 0; i < y.length; i++) p[i + 1] = p[i] + y[i] * y[i]; return p; });
  for (let s = 0; s + W <= n; s += H) {
    let e = 0; for (const p of P) e += (p[s + W] - p[s]) / W;
    L.push(e > 0 ? -0.691 + 10 * Math.log10(e) : -Infinity); t.push((s + W / 2) / fs);
  }
  return { L, t, win, hop };
}
export const shortTerm = (x, fs, opts = {}) => blocks(kweight(x, fs, opts), fs, opts.win, opts.hop);
export const band = (x, fs, opts = {}) => blocks(bandWeight(x, fs, opts), fs, opts.win, opts.hop);

// BS.1770 gated integrated loudness from 400 ms blocks with 75% overlap (the blocks from shortTerm with the defaults)
export function gate(L) {
  const lin = v => Math.pow(10, (v + 0.691) / 10), toL = e => -0.691 + 10 * Math.log10(e);
  const abs = L.filter(v => v > -70); if (!abs.length) return -Infinity;
  const rel = toL(abs.reduce((s, v) => s + lin(v), 0) / abs.length) - 10;
  const g = abs.filter(v => v > rel); if (!g.length) return -Infinity;
  return toL(g.reduce((s, v) => s + lin(v), 0) / g.length);
}
export const integrated = (x, fs, opts = {}) => gate(shortTerm(x, fs, opts).L);

// sample peak (max |x| over channels) and overs: samples above `ceil`, the number of separate runs and the longest run
export function peakOvers(x, ceil = 1.0) {
  const c = Array.isArray(x) ? x : [x]; let peak = 0, overs = 0, runs = 0, longest = 0;
  for (let i = 0; i < c[0].length; i++) {
    let m = 0; for (const ch of c) { const a = Math.abs(ch[i]); if (a > m) m = a; }
    if (m > peak) peak = m;
    if (m > ceil) { overs++; if (!(i > 0 && c.some(ch => Math.abs(ch[i - 1]) > ceil))) runs++; }
  }
  // longest run, in a second pass (cheap)
  let run = 0; for (let i = 0; i < c[0].length; i++) { let o = false; for (const ch of c) if (Math.abs(ch[i]) > ceil) o = true; if (o) { run++; if (run > longest) longest = run; } else run = 0; }
  return { peak, overs, runs, longest };
}
export const q = (a, p) => { const s = a.filter(v => !Number.isNaN(v)).sort((x, y) => x - y); if (!s.length) return NaN; const r = p * (s.length - 1), i = Math.floor(r), u = r - i; return i + 1 < s.length ? (s[i + 1] === s[i] ? s[i] : s[i] + (s[i + 1] - s[i]) * u) : s[i]; };
export const db = v => 20 * Math.log10(v);
// one call for the whole set: short-term, integrated, band, peak/overs
export function meter(x, fs, opts = {}) {
  const st = shortTerm(x, fs, opts), bd = band(x, fs, opts);
  return { st, band: bd, I: gate(st.L), ...peakOvers(x, opts.ceil) };
}
