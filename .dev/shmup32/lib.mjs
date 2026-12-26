// What hook-test.mjs and shots.mjs share: a small static server of the working copies, and a bare page that runs the shooter alone
// (no 3D town, no sound), frame by frame, with a seeded Math.random. The page has the size and place the shooter has on the site.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
import { launch } from '../cdp-lib.mjs';
export const R = new URL('../../', import.meta.url).pathname, BEFORE = '3f1dd40';            // the last commit whose shmup.js knows nothing of skins
export const SRC = process.env.SHMUP || R + 'assets/js/shmup.js';                                                     // SHMUP=path: try another shmup.js than the working copy
const TYPE = { js: 'application/javascript', webp: 'image/webp', png: 'image/png', css: 'text/css', html: 'text/html', json: 'application/json' };
let oldSrc = null; const old = () => oldSrc || (oldSrc = execSync(`git -C "${R}" show ${BEFORE}:assets/js/shmup.js`, { maxBuffer: 1e8 }).toString());

// Test access from inside the shooter's closure, added while serving, the same text for the old and the new file. Nothing of it is in assets/.
const ACCESS = `
    self.x = (function () {
      function h32(h, u) { for (var i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return h; }
      function bytes(a) { return new Uint8Array(a.buffer, a.byteOffset, a.byteLength); }
      return {
        state: function () {                                              // everything the simulation reads, hashed
          var h = 2166136261, i, l = [bx, by, bvx, bvy, bt, bal, brot, mx, my, mvx, mvy, mal, mmag, px, py, pvx, pvy, pl, pml, pc, ps, sx_, sy_, svx, svy, sdm, sk, sal, stx, sty, BEAM, lockI, lockD], s;
          for (i = 0; i < l.length; i++) h = h32(h, bytes(l[i]));
          s = JSON.stringify([G, P, EN, PK, TX, RG, SP, keys, bCur, bLive, mCur, pCur, sCur, L2, BSP, HPM, SM], function (k, v) { return k === 'script' || k === 'def' ? undefined : v; });
          for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0;
        },
        pix: function () { return h32(2166136261, new Uint32Array(sx.getImageData(0, 0, scrW, scrH).data.buffer)) >>> 0; },
        field: function () { return (typeof skOn !== 'undefined' && skOn && !skNone && sf || pf).toDataURL('image/png'); },
        rect: function () { return [pfX / dpr, pfY / dpr, pfW / dpr, pfH / dpr]; },
        G: function () { return G; }, P: P, EN: EN, PK: PK, bLive: function () { return bLive; },
        kill: function () { P.inv = 0; P.bombT = 0; var gd = GOD; GOD = false; killPlayer(); GOD = gd; }, god: function (v) { GOD = v; },
        level: function (w, l) { G.weapon = w; G.level = l; }, hp: function (v) { if (G.boss) G.boss.hp = v; },
        stress: function (k) { if (k % 6 === 0) for (var i = 0; bLive < 250 && i < 5; i++) circle(rnd(60, 300), rnd(60, 200), 12, 45 + i * 9, k * 0.07, (k / 6 + i) % 6 | 0); if (k % 18 === 0) boom(rnd(40, W - 40), rnd(60, 300), 3, true); }
      };
    })();
    return self;
  };
})();`;
const PAGE = o => `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=block" rel="stylesheet">
<style>*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#0b0c10}#quest{position:relative;margin:72px 50px 0;border:1px solid rgba(255,255,255,.14);border-radius:14px;overflow:hidden}
.q-view{position:relative;aspect-ratio:16/9;width:100%}@media(max-width:640px){#quest{margin:72px 16px 0}.q-view{aspect-ratio:4/3}}</style>
<div id="quest"><div class="q-view"></div></div><span style="font:8px 'Press Start 2P';color:#0b0c10">.</span>
<script>
(function () {
  var st = ${o.seed} | 0, real = Math.random, q = [], ts = 1000, id = 0, off = 0, pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
  window.__n = 0; window.__err = []; window.onerror = function (m) { __err.push(String(m)); }; ['warn', 'error'].forEach(function (k) { var f = console[k]; console[k] = function () { __err.push(k + ': ' + [].join.call(arguments, ' ')); f.apply(console, arguments); }; });
  Math.random = function () { window.__n++; var s = st = st + 0x6D2B79F5 | 0, t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  performance.now = function () { return pn() + off; }; window.__skip = function (ms) { off += ms; }; window.__pn = pn; window.__raf = raf;
  if (!${!!o.live}) {
    window.requestAnimationFrame = function (f) { q.push([++id, f]); return id; };
    window.cancelAnimationFrame = function (i) { q = q.filter(function (x) { return x[0] !== i; }); };
    window.__up = function () { var l = q; q = []; l.forEach(function (x) { x[1](ts); }); }; window.__go = function (n, each) { for (var k = 0; k < n; k++) { var l = q; q = []; ts += 16.66667; l.forEach(function (x) { x[1](ts); }); if (each && each(k) === true) return k + 1; } return n; };
  } else { window.__cb = []; window.requestAnimationFrame = function (f) { return raf(function (t) { var a = pn(); f(t); __cb.push([t, pn() - a]); }); }; }
  var gc = HTMLCanvasElement.prototype.getContext; if (${!!o.read}) HTMLCanvasElement.prototype.getContext = function (t, a) { a = Object.assign({}, a); a.willReadFrequently = true; return gc.call(this, t, a); };   // comparing pixels: a canvas on the graphics card takes a second to read back
  window.__key = function (c, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: c, cancelable: true })); };
  window.__music = [];
  window.__api = { root: document.getElementById('quest'), view: document.querySelector('.q-view'), params: { loop: ${o.loop || 1}, timescale: 1 }, audio: function () { return null; }, music: function (n) { __music.push(n); }, stinger: function (n) { __music.push(n); return true; },
    musicWanted: function () { return true; }, setMusicWanted: function () {}, links: {}, restart: function () {}, startLoop2: function () {} };
})();
</script>
<script src="${o.old ? '/old' : ''}/assets/js/shmup.js"></script>
<script>try { localStorage.clear(); } catch (e) {} document.fonts.load('8px "Press Start 2P"').then(function (f) { window.__font = f.length; window.S = QuestShmup(__api); S.start({ loop: ${o.loop || 1} }); window.X = S.x; window.__ready = 1; });</script>`;

/* serve({skins: {a: '/path/skin.js'}, patch: fn(source) → source, assets: fn('assets/shmup32/..') → another path, delay: fn(path) → ms}) */
export async function serve(o = {}) {
  const st = { skins: o.skins || {}, patch: o.patch || null, reqs: [], assets: o.assets || null, delay: o.delay || null };
  const srv = createServer(async (q, a) => {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname); st.reqs.push(p); const wait = st.delay && st.delay(p); if (wait) await new Promise(r => setTimeout(r, wait));
    const say = (b, t, c = 200) => { a.writeHead(c, { 'Content-Type': t, 'Cache-Control': 'no-store' }); a.end(b); };
    if (p === '/') return say(PAGE(Object.fromEntries([...u.searchParams].map(([k, v]) => [k.replace(/^_/, ''), v === '0' ? 0 : v]))), 'text/html; charset=utf-8');
    const f = p.replace(/^\/old/, '').slice(1), sk = (f.match(/^assets\/js\/shmup32([ab])\.js$/) || [])[1];
    if (!/^assets\//.test(f) || /\.\./.test(f)) return say('no', 'text/plain', 404);
    try {
      if (sk && sk in st.skins) { const s = st.skins[sk]; if (s === null) return say('no', 'text/plain', 404); return say(/\n|function/.test(s) ? s : readFileSync(s), TYPE.js); }
      let b = f === 'assets/js/shmup.js' ? (p.startsWith('/old') ? old() : readFileSync(SRC, 'utf8')) : readFileSync(st.assets && /^assets\/(shmup32|js\/shmup32)/.test(f) ? st.assets(f) : R + f);
      if (f === 'assets/js/shmup.js') { const n = b.split('\n    return self;\n  };\n})();').length; if (n !== 2) throw new Error('the end of shmup.js has changed'); b = b.replace('\n    return self;\n  };\n})();', () => ACCESS); if (st.patch && !p.startsWith('/old')) b = st.patch(b); }
      say(b, TYPE[f.split('.').pop()] || 'application/octet-stream');
    } catch (e) { say(String(e), 'text/plain', 404); }
  });
  await new Promise(r => srv.listen(o.port || 0, '127.0.0.1', r)); st.url = 'http://127.0.0.1:' + srv.address().port + '/'; st.close = () => srv.close(); return st;
}
/* one page of it. o: {old, seed, loop, live, read, q: 'shmupstage=mid&...'}. A query without shmup32= is today's look: comparing needs a look that stays (pick: true: let the game choose) */
export async function page(b, srv, o = {}) {
  const s = new URLSearchParams(); for (const k of ['old', 'seed', 'loop', 'live', 'read']) if (o[k]) s.set('_' + k, o[k] === true ? 1 : o[k]); if (!o.seed) s.set('_seed', 7);
  b.errors.length = 0; await b.goto(srv.url + '?' + s + '&' + (o.q || '') + (o.pick || /shmup32=/.test(o.q || '') ? '' : '&shmup32=0'), 30);
  if (!await b.waitFor('window.__ready===1', 15000, 40)) throw new Error('the page did not start: ' + b.errors.join(' | '));
  if (!await b.ev('__font')) console.log('NOTE: Press Start 2P did not load (offline?): texts are in a stand-in font');
}
/* let the skin's script and pictures arrive (real time) while the game stands still, then one frame; → __qs.skin() */
export async function skinUp(b, ms = 8000) { const t = Date.now(); let k; do { await b.sleep(60); k = await b.ev('(function(){__go(1);return __qs.skin()})()'); } while (!k.on && !k.dead && Date.now() - t < ms); return k; }
/* The shooter without a browser: a document that only pretends, whose canvases hash every command drawn on them. Runs the whole game in seconds, so every frame
   can be compared, not a sample. A query without shmup32= is today's look, unless pick is given. o: {old, patch, seed, loop, q, size: [css width, css height, dpr], window: width,
     skin: source or null (404), the same for a and b, or skins: {a: source, b: null}; late: true (files come only when g.arrive() is called); idle: true (g.start() starts the shooter);
     pick: true or a function → 0-1 (the random source of the pick); mem: {} (localStorage, to share between pages) or 'blocked'; saveData; anon: true (a canvas counts by its size, not by when it was made: for pages with different pasts); pics: fn('assets/shmup32/..') → a file, whose size is given (pictures come after each arrive() and go(); without it they never do)}.
   → {W: the window, S: the shooter, X: access, qs, go(n), draw(): hash of every drawing command since the last draw(), arrive(name), start(), stop(), up(): frames in which no time passes, until the look is there and the first frame of the game is drawn, tunes: what the host was asked to play, scripts: what was fetched} */
export function pretend(o = {}) {
  let H = 2166136261, ids = 0, sids = 0; const mix = s => { for (let i = 0; i < s.length; i++) H = Math.imul(H ^ s.charCodeAt(i), 16777619); H = Math.imul(H ^ 44, 16777619); }, num = new Float64Array(1), n32 = new Int32Array(num.buffer);
  const add = v => { if (typeof v === 'number') { num[0] = v; H = Math.imul(H ^ n32[0], 16777619); H = Math.imul(H ^ n32[1], 16777619); } else if (v && v.__id) mix('#' + who(v)); else mix(String(v)); };
  const who = c => o.anon ? c.width + 'x' + c.height : c.__id;
  const PROPS = ['fillStyle', 'strokeStyle', 'globalAlpha', 'globalCompositeOperation', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'lineCap', 'lineJoin', 'shadowBlur', 'shadowColor', 'filter', 'lineDashOffset'];
  class Ctx { constructor(c) { this.canvas = c; this.v = {}; } getImageData(x, y, w, h) { if (w === 2 && h === 1) throw new Error('nothing to read here');   /* a look reads the mark of its build */
      return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } createImageData(w, h) { return this.getImageData(0, 0, w, h); } measureText(s) { return { width: s.length * 8 }; } getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; } }
  PROPS.forEach(p => Object.defineProperty(Ctx.prototype, p, { get() { return this.v[p]; }, set(x) { if (typeof x === 'number' && !isFinite(x)) return; this.v[p] = x; add(who(this.canvas)); mix(p); add(x); } }));
  'save restore scale rotate translate transform setTransform resetTransform beginPath closePath moveTo lineTo arc arcTo ellipse rect quadraticCurveTo bezierCurveTo fill stroke clip fillRect strokeRect clearRect fillText strokeText drawImage putImageData setLineDash'.split(' ').forEach(m => { Ctx.prototype[m] = function () { add(who(this.canvas)); mix(m); for (let i = 0; i < arguments.length; i++) add(arguments[i]); }; });
  ['createRadialGradient', 'createLinearGradient', 'createPattern', 'createConicGradient'].forEach(m => { Ctx.prototype[m] = function () { mix(m); for (const a of arguments) add(a); return { __id: ++ids, addColorStop(p, c) { mix('stop'); add(p); add(c); }, setTransform() {} }; }; });
  const [cw, ch, dpr] = o.size || [1178, 663, 1], scripts = [], L = {}, box = { left: 50, top: 72, right: 50 + cw, bottom: 72 + ch, width: cw, height: ch };
  const listen = (t, f) => { (L[t] = L[t] || []).push(f); }, mute = (t, f) => { L[t] = (L[t] || []).filter(x => x !== f); };
  const el = tag => { const e = { __id: tag === 'script' ? 's' + ++sids : ++ids, tagName: tag.toUpperCase(), style: {}, className: '', hidden: false, clientWidth: cw, clientHeight: ch, width: 300, height: 150, scrollHeight: 0, offsetParent: {}, kids: [], attr: {}, setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; }, getAttribute(k) { return this.attr[k]; },
    addEventListener() {}, removeEventListener() {}, focus() {}, setPointerCapture() {}, scrollIntoView() {}, getBoundingClientRect: () => box, querySelector: () => el('i'), querySelectorAll: () => [], removeChild() {}, insertBefore() {},
    appendChild(c) { this.kids.push(c); c.parentNode = this; if (c.tagName === 'SCRIPT') scripts.push(c); return c; } }; if (tag === 'canvas') { let x; e.getContext = () => x || (x = new Ctx(e)); e.toDataURL = () => ''; } return e; };
  const body = el('body'), doc = { hidden: false, body, head: el('head'), documentElement: el('html'), createElement: el, getElementById: () => null, querySelector: () => null, addEventListener: listen, removeEventListener: mute, fonts: { load: () => Promise.resolve([]) }, currentScript: { src: 'http://x/assets/js/shmup.js' } };
  const mem = o.mem && o.mem !== 'blocked' ? o.mem : {}, cons = [], tunes = [], pics = [], W = { document: doc, innerWidth: o.window || 1280, innerHeight: 900, devicePixelRatio: dpr, pageYOffset: 0, scrollTo() {}, addEventListener: listen, removeEventListener: mute, location: { search: '?' + (o.q || '') + (o.pick || /shmup32=/.test(o.q || '') ? '' : '&shmup32=0') }, navigator: { connection: { saveData: !!o.saveData } }, crypto: { getRandomValues(a) { a[0] = Math.floor((typeof o.pick === 'function' ? o.pick() : Math.random()) * 4294967296); return a; } }, localStorage: o.mem === 'blocked' ? { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } : { getItem: k => k in mem ? mem[k] : null, setItem(k, v) { mem[k] = String(v); } },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, console: { warn: (...a) => cons.push(a.join(' ')), error: (...a) => cons.push('error: ' + a.map(x => x && x.stack || x).join(' ')), log() {} }, Image: function () { const i = el('img'); i.complete = true; i.decode = o.pics ? undefined : () => Promise.resolve(); if (o.pics) { let u; Object.defineProperty(i, 'src', { get: () => u, set(x) { u = x; i.complete = false; pics.push(i); } }); } return i; } };
  let off = 0, q = [], id = 0, ts = 1000; W.window = W; W.performance = { now: () => performance.now() + off }; W.requestAnimationFrame = f => { q.push([++id, f]); return id; }; W.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
  const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];                    // each its own Math; plain arguments, because a vm context makes every global slow
  let st = (o.seed || 7) | 0; W.__n = 0; M.random = () => { W.__n++; const s = st = st + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const NAMES = ['window', 'document', 'location', 'localStorage', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'console', 'Image', 'Math'], vals = NAMES.map(n => n === 'Math' ? M : W[n]), ex = c => new Function(...NAMES, c)(...vals);
  let src = (o.old ? old() : readFileSync(SRC, 'utf8')).replace('\n    return self;\n  };\n})();', () => ACCESS); if (o.patch) src = o.patch(src);
  ex(src); const view = el('div'), S = W.QuestShmup({ root: el('div'), view, params: { loop: o.loop || 1, timescale: 1 }, audio: () => null, music(n) { tunes.push(n); }, stinger: () => true, musicWanted: () => true, setMusicWanted() {}, links: {} }), start = () => { S.start({ loop: o.loop || 1 }); if (!o.late) arrive(); };
  function show() { for (const i of pics.splice(0)) { const z = webpSize(o.pics(i.src.replace(/\?.*/, ''))); i.complete = true; if (z) { i.width = i.naturalWidth = z[0]; i.height = i.naturalHeight = z[1]; i.onload && i.onload(); } else i.onerror && i.onerror(); } }
  function arrive(only) {                                                                             // the files asked for so far come, or fail
    for (const s of scripts) { const n = (s.src.match(/shmup32([ab])\.js$/) || [])[1], k = o.skins ? o.skins[n] : o.skin; if (!n || s.done || only && only !== n) continue; s.done = true;
      if (typeof k !== 'string') s.onerror && s.onerror(); else { try { ex(k); } catch (e) { cons.push('script: ' + e); } s.onload(); } } if (o.pics) show();
  }
  if (!o.idle) start();
  const key = (c, down) => (L[down ? 'keydown' : 'keyup'] || []).slice().forEach(f => f({ type: down ? 'keydown' : 'keyup', code: c, target: null, preventDefault() {}, stopPropagation() {} }));
  return { W, S, X: S.x, get qs() { return W.__qs; }, key, cons, tunes, mem, arrive, start, stop: () => S.stop(), overlay: () => view.kids[view.kids.length - 1], rnds: () => W.__n, skip: ms => { off += ms; }, wait(ms) { for (; ms > 0; ms -= 250) { off += Math.min(ms, 250); this.up(1); } }, get scripts() { return scripts.map(s => s.src); }, draw: () => { const h = H >>> 0; H = 2166136261; return h; }, up(n = 90) { do { if (o.pics) show(); const l = q; q = []; for (const x of l) x[1](ts); } while (W.__qs && W.__qs.skin && W.__qs.skin().waiting && --n > 0); return this; }, go(n = 1) { for (; n > 0; n--) { if (o.pics) show(); const l = q; q = []; ts += 17067 / 1024; for (const x of l) x[1](ts); } } };   // a sixtieth of a second and a hair, as a sum of powers of two: a page that waited longer still gets the very same steps
}
/* width and height from the head of a webp; null if there is no such file */
function webpSize(f) { let b; try { b = readFileSync(f); } catch (e) { return null; } const k = b.toString('latin1', 12, 16);
  if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 16383), 1 + (v >>> 14 & 16383)]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; }
export { launch };
