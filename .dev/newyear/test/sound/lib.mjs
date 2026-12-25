// Shared by record.mjs and ../sound.mjs. Everything is read from the working copies, never from what Jekyll serves.
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
export const R = '/Users/dpalmer/Repositories/astheeggeggs.github.io/', HERE = R + '.dev/newyear/test/sound/', src = f => readFileSync(R + f, 'utf8'); const SIDE = readFileSync(HERE + 'side.js', 'utf8');
import * as K from './kweight.mjs'; export { K }; export const SR = 44100;      // kweight.mjs: the shared meter of .dev/tmp/mixmeter, copied here because that folder is not in git
export function wav(path, x, y, sr) { const n = x.length, b = Buffer.alloc(44 + n * 4), q = v => Math.max(-32768, Math.min(32767, Math.round(v * 32767))); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(q(x[i]), 44 + i * 4); b.writeInt16LE(q(y[i]), 46 + i * 4); } writeFileSync(path, b); }
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('hook does not fit any more: ' + a); return s.replace(a, () => b); };
export const hookSounds = s => swap(swap(s, 'E = makeEngine(kit)', 'E = (window.__SL && window.__SL.live ? window.__SL.wrapE : function (e) { return e; })(makeEngine(kit))'), 'window.NYSounds.HALF = HALF;', 'window.NYSounds.HALF = HALF; window.NYSounds.__mk = makeEngine;');
// the running game with every sound written down in __SL.log
export function hook(b) {
  b.patch['assets/js/fpsfx.js'] = s => SIDE + '\nwindow.__SL.live = 1; try { localStorage.removeItem("quest.found"); } catch (e) {}\n' + s + '\nwindow.__SL.wrapKit(window.FPSFX); window.__SL.watch();';
  b.patch['assets/js/newyear/sounds.js'] = hookSounds;
  b.patch['assets/js/newyear/fireworks.js'] = s => swap(s, 's.start(t); ends.push(', 'if (window.__SL) window.__SL.w(name, g.gain.value, rate, f.frequency.value, p ? p.pan.value : 0, t - ac.currentTime); s.start(t); ends.push(');
  b.patch['assets/js/riff.js'] = s => s + '\n(function () { var s = window.Riff.stinger; window.Riff.stinger = function (n) { var r = s.call(window.Riff, n); if (r && window.__SL) window.__SL.sting(n); return r; }; })();';
  b.patch['assets/js/quest.js'] = s => swap(swap(s, 'o.connect(lp); lp.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.13);', 'if (window.__SL) window.__SL.v(voice.wave, freq, vowel); o.connect(lp); lp.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.13);'), "o.type = 'square'; o.frequency.value = freq;\n", "o.type = 'square'; o.frequency.value = freq; if (window.__SL) window.__SL.b(freq, dur);\n");
}
export const get = b => b.ev('JSON.stringify(__SL.log)').then(JSON.parse);
// a plain page with the audio files in it, for the replays
export async function stage(b) {
  await b.goto('http://127.0.0.1:4321/research/', 1200);
  const put = async (s, n) => { const r = await b.send('Runtime.evaluate', { expression: s + '\n//# sourceURL=' + n }); if (r.exceptionDetails) throw new Error(n + ': ' + JSON.stringify(r.exceptionDetails).slice(0, 300)); };
  await put(SIDE, 'side.js'); await put(`window.__K = (function () { ${src('.dev/newyear/test/sound/kweight.mjs').replace(/^export /gm, '')}\n return { shortTerm: shortTerm, peakOvers: peakOvers }; })();`, 'kweight.js'); for (const f of ['riff.js', 'fpsfx.js']) await put(src('assets/js/' + f), f); await put(hookSounds(src('assets/js/newyear/sounds.js')), 'sounds.js'); await put(src('assets/js/newyear/townsounds.js'), 'townsounds.js');
  const s = src('assets/js/newyear/fireworks.js'), a = s.indexOf('var RATE = 32000, NOISE'), z = s.indexOf('function hush()', a), m = s.match(/function mulberry\([^\n]*/)[0]; if (a < 0 || z < 0) throw new Error('fireworks.js has moved its noise');
  await put(`window.__FWN = (function () { var TAU = Math.PI * 2, PI = Math.PI; function clamp(x, a, b) { return x < a ? a : x > b ? b : x; } ${m}\n${s.slice(a, z)}\n buildNoiseA(); buildNoiseB(); return NOISE; })();`, 'fw.js');
}
export async function pull(b, key, n) { const o = [new Float32Array(n), new Float32Array(n)], C = 1 << 20; for (let c = 0; c < 2; c++) for (let s = 0; s < n; s += C) { const u = Buffer.from(await b.ev(`__get(${JSON.stringify(key)},${c},${s},${C})`), 'base64'); o[c].set(new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), s); } await b.ev(`__drop(${JSON.stringify(key)})`); return o; }
export async function sendLog(b, name, log) { const s = JSON.stringify(log), C = 400000; await b.ev(`window.__in='';1`); for (let i = 0; i < s.length; i += C) await b.ev(`__in+=${JSON.stringify(s.slice(i, i + C))};1`); await b.ev(`(window.__logs=window.__logs||{})[${JSON.stringify(name)}]=JSON.parse(__in);1`); }
// sels are rendered together, each context on its own thread -> [{ L: loudness of each 400 ms window, peak, plays, lost, x: [left, right] if asked for }]. Metered in the page: fetching a minute of samples takes longer than making it
export async function replays(b, name, secs, sels, samples) {
  const r = JSON.parse(await b.ev(`Promise.all(${JSON.stringify(sels)}.map(function(s,i){return __replay('x'+i,__logs[${JSON.stringify(name)}],${secs},s).then(function(r){var c=__chan('x'+i);r.L=__K.shortTerm(c,r.sr).L.map(function(v){return isFinite(v)?+v.toFixed(2):null});r.peak=__K.peakOvers(c).peak;return r})})).then(JSON.stringify)`));
  for (let i = 0; i < r.length; i++) { r[i].L = r[i].L.map(v => v === null ? -Infinity : v); if (samples) r[i].x = await pull(b, 'x' + i, r[i].n); else await b.ev(`__drop('x${i}')`); } return r;
}
// a tune, rendered once per version of its file
const CD = R + '.dev/tmp/nysound/mix/cache/';
export async function tune(b, style, secs, dread) {
  mkdirSync(CD, { recursive: true }); const files = src('assets/js/riff.js') + (/^newyear/.test(style) ? src('assets/js/newyear/tune.js') : ''), p = CD + style + '-' + createHash('sha1').update(files + secs + JSON.stringify(dread || 0)).digest('hex').slice(0, 12) + '.f32';
  if (!existsSync(p)) { if (/^newyear/.test(style)) await b.send('Runtime.evaluate', { expression: src('assets/js/newyear/tune.js') }); const r = JSON.parse(await b.ev(`__music('m',${JSON.stringify(style)},${secs},${JSON.stringify(dread || 0)}).then(JSON.stringify)`)), x = await pull(b, 'm', r.n); writeFileSync(p, Buffer.concat(x.map(c => Buffer.from(c.buffer)))); }
  const u = readFileSync(p), f = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), n = f.length / 2; return [f.slice(0, n), f.slice(n)];
}
// a stinger of tune.js, rendered the same way: a style of one note that calls it
export async function sting(b, n) {
  mkdirSync(CD, { recursive: true }); const p = CD + 'sting-' + n + '-' + createHash('sha1').update(src('assets/js/riff.js') + src('assets/js/newyear/tune.js')).digest('hex').slice(0, 12) + '.f32';
  if (!existsSync(p)) { await b.send('Runtime.evaluate', { expression: src('assets/js/newyear/tune.js') }); const r = JSON.parse(await b.ev(`(async function(){var fired=false;Riff.addStyle('stingtest',{dreadful:false,schedule:function(S){if(!fired){fired=true;Riff.stinger(${JSON.stringify(n)});}S.nextT=S.now+0.3;S.step++;}});return JSON.stringify(await __music('s','stingtest',9,0))})()`)), x = await pull(b, 's', r.n); if (!x[0].some(v => Math.abs(v) > .01)) throw new Error('the stinger ' + n + ' is silent'); writeFileSync(p, Buffer.concat(x.map(c => Buffer.from(c.buffer)))); }
  const u = readFileSync(p), f = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), m = f.length / 2; return [f.slice(0, m), f.slice(m)];
}
export function readWav(p) { const b = readFileSync(p); let o = 12, sr = SR, ch = 2; while (o < b.length) { const id = b.toString('latin1', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); sr = b.readUInt32LE(o + 12); } if (id === 'data') { const m = Math.floor(n / 2 / ch), d = Array.from({ length: ch }, () => new Float32Array(m)); for (let i = 0; i < m; i++) for (let c = 0; c < ch; c++) d[c][i] = b.readInt16LE(o + 8 + (i * ch + c) * 2) / 32768; if (sr !== SR) throw new Error('rate ' + sr); return d; } o += 8 + n + (n & 1); } }
