// The level's rules in plain Node: a stub page (anything asked of it answers), the city's real colliders (city.json, dumped from world.js), scripted players (bot.js).
// node rules.cjs <script.js>...   each script is one expression returning a string. mk(ctx) makes a level, BOT.play(level, {react, fire, clumsy, wonly, max}) plays it.
const fs = require('fs'), vm = require('vm'), path = require('path'), D = __dirname;
const ls = [];
function El(tag) { const o = { tagName: tag, style: {}, width: 1, height: 1, clientWidth: 1280, clientHeight: 720, offsetWidth: 0, kids: [], classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild(c) { this.kids.push(c); c.par = this; if (!this.firstChild) this.firstChild = c; return c; }, insertBefore(c) { this.kids.push(c); c.par = this; return c; }, remove() { if (this.par) this.par.kids = this.par.kids.filter(x => x !== this); }, querySelector() { return El('x'); }, querySelectorAll() { return [El('x'), El('x')]; }, getContext() { return G2; }, addEventListener(e, f, c) { ls.push([this, e, f]); }, removeEventListener(e, f) { const i = ls.findIndex(l => l[0] === this && l[1] === e && l[2] === f); if (i >= 0) ls.splice(i, 1); } }; o.firstChild = null; Object.defineProperty(o, 'innerHTML', { set() { this.firstChild = El('x'); } }); return o; }
const G2 = new Proxy(function () {}, { get(t, k) { if (k === 'measureText') return () => ({ width: 10 }); if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }); return () => G2; }, set() { return true; }, apply() { return G2; } });
const win = { performance, Math, console, setTimeout: () => 0, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, navigator: { userAgent: 'node' } }; win.window = win.self = win.globalThis = win;
win.addEventListener = (e, f) => ls.push([win, e, f]); win.removeEventListener = (e, f) => { const i = ls.findIndex(l => l[0] === win && l[1] === e && l[2] === f); if (i >= 0) ls.splice(i, 1); };
win.dispatchEvent = ev => ls.filter(l => l[0] === win && l[1] === ev.type).forEach(l => l[2](ev)); win.KeyboardEvent = function (t, o) { Object.assign(this, o, { type: t, preventDefault() {}, stopImmediatePropagation() {} }); };
win.document = Object.assign(El('doc'), { createElement: El, getElementById: () => HOST, createElementNS: (n, t) => El(t), hidden: false }); const HOST = win.HOST = El('host'); win.Path2D = function () { return G2; }; win.DOMMatrix = function () {}; win.ls = ls;
vm.createContext(win); const run = f => vm.runInContext(fs.readFileSync(path.join(D, f), 'utf8'), win, { filename: f });
const warn = console.warn; console.warn = () => {}; run('../three.min.js'); console.warn = warn; win.THREE = win.THREE || win.exports; win.COLJ = JSON.parse(fs.readFileSync(path.join(D, 'city.json'))).colliders; run(process.env.STREET || '../../../assets/js/newyear/street.js'); run('bot.js');
vm.runInContext(`// the rules without the city: real colliders and ground, people who are empty groups, nothing drawn
var T3 = THREE, DONE = null, SKIP = 0;
function mk(o) {
  var sc = new T3.Scene(), cam = new T3.PerspectiveCamera(50, innerWidth / innerHeight, .1, 900), cv = document.createElement('canvas'), ramp = { x: -57.7, z: -10, w: 4.6, len: 9.4, h: 2.1, x0: -53, x1: -62.4 };
  var W = { scene: sc, camera: cam, renderer: { domElement: cv }, movers: [], spots: { hero: {} }, colliders: COLJ, ramp: ramp, bounds: { x0: -61.6, x1: 40, z0: -26, z1: 26 }, update: function () {}, render: function () {}, resize: function () {}, bursts: 0, confettiBurst: function () { W.bursts++; }, splash: function () { W.splashed = 1; },
    ground: function (x, z) { if (x <= ramp.x0 && x >= ramp.x1 && Math.abs(z - ramp.z) <= ramp.w / 2) return ramp.h * (ramp.x0 - x) / ramp.len; if (x < -62) return Math.max(-1.3, .05 - 1.35 * (-62 - x) / 14); if (x < -58 || z > 30) return .14; if (x < -50) return 0; var a = Math.abs(z); return a > 6 && a < 14 ? 0 : a <= 6 && x > -50 && x < -46 ? 0 : .14; } };
  function per() { var g = new T3.Group(); return { group: g, head: new T3.Object3D(), pose: function (s) { this.s = s; }, lod: function () {} }; }
  window.W = W; var c = { THREE: T3, renderer: W.renderer, host: document.getElementById('h'), world: W, people: { palmer: per, reviewer: per, npc: per }, audio: function () { return null; }, music: function () {}, musicOn: function () { return false; }, hearts: 5, onDone: function (r) { DONE = r; }, onSkip: function () { SKIP++; } }; for (var k in o || {}) c[k] = o[k]; window.G = NYStreet(c); return G;
}
window.READY = 1;
`, win);
for (const f of process.argv.slice(2)) { console.log('== ' + path.basename(f)); const r = vm.runInContext(fs.readFileSync(f, 'utf8'), win); console.log(typeof r === 'string' ? r : JSON.stringify(r)); }
