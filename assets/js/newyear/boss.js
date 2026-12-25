/* =============================================================================
   newyear/boss.js: the boss of Vice-Chancellor City, on New Year's Day only. window.NYBoss(api, city) -> the usual boss object of .dev/endgame-contract.md:
   start / stop / update / hitTest / active / cinematic / ended, and self.flies (shots are stopped by the height of a thing), self.night (from start to stop),
   self.phaseNo (1..3), self.launching (the usual rocket has the screen). Plan of the fight: .dev/newyear/boss-plan.md. Contract: .dev/newyear/BOSS.md.

   THE VICE-CHANCELLOR has come to restructure you in person. 1: a long white car with four outriders goes round the fountain square; the tyres, then the bonnet.
   2: the university's helicopter; engine, tail rotor, searchlight, in any order. 3: a golden parachute; five clauses on its lines, then the small print. Then he
   lands in front of Research Finance, every firework in the city goes up, and the usual rocket (boss.js, start({ launch: true })) leaves for the shooter.

   `city` (newyear/night.js) lights and reflects what is built here, throws the beam, the wind and the fireworks. Every call to it goes through C below, which answers
   by itself when the city, or a part of it, is missing: the fight then runs in whatever town is there.
   Everything is built once behind the card (build), kept over a retry and given back when nobody starts it again. Few meshes: a vehicle is one mesh per material, all
   shots of a kind are one instanced mesh, all fire, smoke and sparks another. Nothing is modelled on anybody. All sound is made here, on fpsfx.js's engine (nyb.*).
   ES5, never throws into the host. For the tests: self._().
   ============================================================================= */
(function () {
  'use strict';
  var FONTS = { serif: '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif', deco: '"Avenir Next Condensed","Roboto Condensed","Arial Narrow","Gill Sans","Trebuchet MS",sans-serif' };
  var INK = '#fbf1e4', PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function span(t, a, b) { return smooth((t - a) / (b - a)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function guard(fn) { try { return fn(); } catch (e) { if (window.console) console.error(e); } }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function media(q) { try { return !!window.matchMedia(q).matches; } catch (e) { return false; } }

  /* ------------------------------------------------------------ the city's three-line letters (as in newyear.js, with the four that were missing). Unit height, y down: [advance, path] */
  var LET = (function () {
    var B = 0.62, e = 0.075, f = 1 - e; return {
      A: [0.56, function (g) { g.moveTo(0, 1); g.lineTo(0, 0.325); g.arc(0.25, 0.325, 0.25, PI, 0); g.lineTo(0.5, 1); g.moveTo(0, B); g.lineTo(0.5, B); }],
      N: [0.56, function (g) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(0.5, f); g.lineTo(0.5, 0); }],
      T: [0.52, function (g) { g.moveTo(-0.02, e); g.lineTo(0.48, e); g.moveTo(0.23, e); g.lineTo(0.23, 1); }],
      H: [0.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(0.5, 0); g.lineTo(0.5, 1); g.moveTo(0, B); g.lineTo(0.5, B); }],
      E: [0.48, function (g) { g.moveTo(0.42, e); g.lineTo(0, e); g.lineTo(0, f); g.lineTo(0.42, f); g.moveTo(0, B); g.lineTo(0.34, B); }],
      O: [0.56, function (g) { g.moveTo(0, 0.5); g.lineTo(0, 0.325); g.arc(0.25, 0.325, 0.25, PI, 0); g.lineTo(0.5, 0.675); g.arc(0.25, 0.675, 0.25, 0, PI); g.closePath(); }],
      C: [0.56, function (g) { g.moveTo(0.5, 0.325); g.arc(0.25, 0.325, 0.25, 0, PI, true); g.lineTo(0, 0.675); g.arc(0.25, 0.675, 0.25, PI, 0, true); }],
      V: [0.56, function (g) { g.moveTo(0, 0); g.lineTo(0.25, 1); g.lineTo(0.5, 0); }],
      L: [0.46, function (g) { g.moveTo(0, 0); g.lineTo(0, f); g.lineTo(0.42, f); }],
      I: [0.06, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); }],
      R: [0.54, function (g) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(0.2, e); g.arc(0.2, e + 0.27, 0.27, -PI / 2, PI / 2); g.lineTo(0, B - 0.005); g.moveTo(0.21, B); g.lineTo(0.47, 1); }],
      P: [0.52, function (g) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(0.2, e); g.arc(0.2, e + 0.27, 0.27, -PI / 2, PI / 2); g.lineTo(0, B - 0.005); }],
      D: [0.56, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.moveTo(0, e); g.lineTo(0.2, e); g.arc(0.2, e + 0.3, 0.3, -PI / 2, 0); g.lineTo(0.5, f - 0.3); g.arc(0.2, f - 0.3, 0.3, 0, PI / 2); g.lineTo(0, f); }],
      S: [0.54, function (g) { g.arc(0.25, 0.2875, 0.2125, -0.5, PI / 2, true); g.arc(0.25, 0.7125, 0.2125, -PI / 2, PI - 0.5); }],
      B: [0.54, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.moveTo(0, e); g.lineTo(0.22, e); g.arc(0.22, 0.2875, 0.2125, -PI / 2, PI / 2); g.lineTo(0, 0.5); g.moveTo(0.2, 0.5); g.lineTo(0.27, 0.5); g.arc(0.27, 0.7125, 0.2125, -PI / 2, PI / 2); g.lineTo(0, f); }],
      '-': [0.32, function (g) { g.moveTo(0.02, 0.5); g.lineTo(0.26, 0.5); }]
    };
  })();
  function neonLine(s) { var P = new Path2D(), x = 0; s.split('').forEach(function (ch) { if (ch === ' ') { x += 0.4; return; } var L = LET[ch], p = new Path2D(); if (!L) return; L[1](p); P.addPath(p, new DOMMatrix([1, 0, 0, 1, x, 0])); x += L[0] + 0.15; }); return { path: P, width: x - 0.15 }; }
  // rows of words into a canvas laid over the view, k of its width; at: the top of the first row, in heights of the canvas
  function neonSign(cv, rows, k, top, tall) {
    var w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), g = cv.getContext('2d'); if (!w || !h) return 0; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var L = rows.map(neonLine), wide = Math.max.apply(null, L.map(function (l) { return l.width; })), H = Math.min(w * k / wide, h * tall), y = h * top;
    L.forEach(function (l, i) {
      var pad = H * 0.5, wd = l.width * H, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = Math.ceil((wd + pad * 2) * dpr); c.height = b.height = Math.ceil((H + pad * 2) * dpr);
      [c, b].forEach(function (n) { var q = n.getContext('2d'); q.scale(dpr, dpr); q.translate(pad, pad); q.scale(H, H); q.lineJoin = 'miter'; q.miterLimit = 2; q.lineCap = 'butt'; });
      var q = c.getContext('2d'), r = b.getContext('2d'); r.strokeStyle = 'rgba(44,12,48,.82)'; r.lineWidth = 0.185; r.stroke(l.path);
      [[0.150, INK], [0.102, 0], [0.052, INK]].forEach(function (n) { q.globalCompositeOperation = n[1] ? 'source-over' : 'destination-out'; q.strokeStyle = n[1] || '#000'; q.lineWidth = n[0]; q.stroke(l.path); });
      var x0 = (w - wd) / 2 - pad, y0 = y + i * H * 1.2 - pad; g.save(); g.scale(dpr, dpr); g.shadowColor = 'rgba(40,6,40,.6)'; g.shadowBlur = H * 0.26 * dpr; g.drawImage(b, x0, y0, c.width / dpr, c.height / dpr); g.shadowColor = 'rgba(255,120,96,.9)'; g.shadowBlur = H * 0.12 * dpr; g.drawImage(c, x0, y0, c.width / dpr, c.height / dpr); g.restore();
    });
    return (y + H * (1.2 * L.length - 0.2)) / h;                          // where the last row ends
  }

  /* ------------------------------------------------------------ the sounds: nyb.*, on fpsfx.js's engine and bus. [seconds, level (peak), how, extras]. Loops are fed every frame and die by themselves */
  // half: the three longest are stored at double speed and played at half, sample for sample the same sound in half the memory (as in townsounds.js)
  var SOUNDS = [], HALF = {};
  (function () {
    var F = window.FPSFX, X = F && F.add && F.lib; if (!X) return;
    var env = X.env, perc = X.perc, tone = X.tone, fm = X.fm, modes = X.modes, white = X.white, brown = X.brown, crinkle = X.crinkle, pops = X.pops, filt = X.filt, lp1 = X.lp1, hp1 = X.hp1, amp = X.amp, drive = X.drive, mixIn = X.mixIn, add = X.add, room = X.room, voice = X.voice, sm = X.smooth, M = X.MIX;
    function puff(c, t, d, type, f, q, e, g) { var n = white(c, d); filt(c, n, type, f, q); amp(c, n, e); add(c, n, t, g); }
    function thump(c, t, f0, f1, d, g) { var s = tone(c, d * 4, 'sin', env([0, f0, d * 1.6, f1], true)); amp(c, s, perc(0.0015, d)); add(c, s, t, g); }
    function paper(c, t, d, dens, f, g, e) { var p = crinkle(c, d, dens, 0.002); filt(c, p, 'bp', f, 0.7); lp1(c, p, 4600); amp(c, p, e || perc(0.004, d * 0.35)); add(c, p, t, g); }
    function swell(d, up) { return function (t) { var k = t / d; return k < up ? Math.pow(k / up, 1.6) : k > 1 ? 0 : Math.pow(1 - (k - up) / (1 - up), 1.5); }; }
    function def(n, what, len, level, mix, make, o) { var d = { use: 'New Year boss: ' + what, len: len, level: level, mix: mix, make: make, gate: 0.06, poly: 2 }, k; for (k in o) d[k] = o[k]; if (d.half) { HALF['nyb.' + n] = 1; d.len *= 0.5; d.rate *= 2; d.fin = 0.25; d.fout = 6; d.make = function (c) { c.sr *= 0.5; try { make(c); } finally { c.sr *= 2; } }; } if (F.add('nyb.' + n, d)) SOUNDS.push('nyb.' + n); else if (F.has('nyb.' + n) && SOUNDS.indexOf('nyb.' + n) < 0) SOUNDS.push('nyb.' + n); }
    // -- loops: every partial completes whole cycles in the loop's length, noise is crossfaded
    def('car', 'LOOP the long white car: a big lazy eight', 1.0, 0.5, M.ord - 5, function (c) {
      var L = 1, a = tone(c, L, 'saw', 32), b = tone(c, L, 'sqr', 48, { pw: 0.35 }), d = tone(c, L, 'saw', 64), i; mixIn(a, b, 0.6); mixIn(a, d, 0.4); var W = [1, 0.72, 0.9, 0.64, 1, 0.78, 0.86, 0.7];
      for (i = 0; i < a.length; i++) { var p = i / a.length * 16, k = p - Math.floor(p); a[i] *= W[Math.floor(p) % 8] * (0.35 + 0.65 * Math.exp(-k * 2.2)); }
      filt(c, a, 'lp', 520, 1.3); drive(a, 1.7); add(c, a, 0, 1); var n = brown(c, L); lp1(c, n, 420); add(c, n, 0, 0.35); puff(c, 0, L, 'bp', 2100, 1.4, function (t) { return 0.7 + 0.3 * Math.sin(TAU * 16 * t); }, 0.07);
    }, { loop: true, xf: 0.1, xlin: true, poly: 1, gate: 0.2, rate: 22050 });
    def('rim', 'LOOP the car on its rims', 1.0, 0.45, M.ord - 5, function (c) {
      puff(c, 0, 1, 'bp', function (t) { return 2300 + 300 * Math.sin(TAU * 5 * t); }, 2.6, function (t) { return 0.55 + 0.45 * Math.sin(TAU * 21 * t); }, 0.7); add(c, modes(c, 1, 410, [1, 2.31, 3.9], [1, 0.5, 0.3], [0.09, 0.05, 0.03]), 0, 0.6); add(c, modes(c, 0.5, 460, [1, 2.2, 3.7], [1, 0.5, 0.3], [0.09, 0.05, 0.03]), 0.5, 0.5);
    }, { loop: true, xf: 0.12, poly: 1, gate: 0.2 });
    def('rotor', 'LOOP the helicopter close by: the blades slap, the turbine whines', 1.0, 0.6, M.ord - 4, function (c) {
      var i; for (i = 0; i < 9; i++) { var t = i / 9; puff(c, t, 0.085, 'lp', env([0, 900, 0.05, 220], true), 1.1, perc(0.006, 0.022), 0.9); thump(c, t, 88, 46, 0.022, 1); }
      var w = tone(c, 1, 'saw', 390), v = tone(c, 1, 'tri', 780); filt(c, w, 'bp', 1150, 2.5); add(c, w, 0, 0.10); add(c, v, 0, 0.045); puff(c, 0, 1, 'bp', 1700, 0.8, function (t) { return 0.6 + 0.4 * Math.cos(TAU * 9 * t); }, 0.13);
    }, { loop: true, xf: 0.02, xlin: true, poly: 1, gate: 0.2, rate: 22050 });
    def('wind', 'LOOP the down-draught', 2.0, 0.5, M.ord - 5, function (c) { puff(c, 0, 2, 'bp', function (t) { return 420 + 160 * Math.sin(TAU * t) + 90 * Math.sin(TAU * 2.5 * t); }, 1.0, function (t) { return 0.72 + 0.28 * Math.sin(TAU * 9 * t); }, 1); puff(c, 0, 2, 'lp', 200, 0.8, function () { return 1; }, 0.8); }, { loop: true, xf: 0.25, poly: 1, gate: 0.2, rate: 22050 });
    def('fire', 'LOOP something of the university\'s burning', 2.0, 0.4, M.ord - 7, function (c) { var n = brown(c, 2); lp1(c, n, 500); add(c, n, 0, 0.7); add(c, pops(c, 2, 26, { f0: 500, f1: 2600, tau0: 0.0008, tau1: 0.005, a0: 0.1, a1: 1 }), 0, 0.7); puff(c, 0, 2, 'bp', 700, 0.7, function (t) { return 0.7 + 0.3 * Math.sin(TAU * 1.5 * t); }, 0.4); }, { loop: true, xf: 0.25, poly: 1, gate: 0.2, rate: 22050 });
    // -- the car
    def('horn', 'the car does not brake: three notes of a very expensive horn', 0.95, 0.5, M.ord, function (c) { [[233, 1], [294, 0.8], [349, 0.7], [466, 0.3]].forEach(function (k) { [0, 0.24].forEach(function (t, j) { var d = j ? 0.62 : 0.17, a = tone(c, d, 'sqr', k[0], { pw: 0.32 }); filt(c, a, 'bp', 1150, 0.9); amp(c, a, env([0, 0, 0.012, 1, d - 0.07, 0.85, d, 0])); add(c, a, t, k[1] * 0.4); }); }); room(c, c.out, { size: 1.2, rt: 0.6, damp: 0.5, mix: 0.16 }); }, { gate: 1.5, poly: 1, vary: 0, rate: 22050 });
    def('skid', 'tyres let go: the car turns round, or goes off the road', 1.25, 0.45, M.ord, function (c) { var e = env([0, 0, 0.07, 1, 0.8, 0.75, 1.2, 0]); [[1150, 1], [1720, 0.5], [2280, 0.25]].forEach(function (k) { var s = tone(c, 1.2, 'saw', env([0, k[0] * 0.92, 0.3, k[0] * 1.08, 1.2, k[0] * 0.8], true), { vib: { r: 27, d: 0.018 }, jit: 0.02, jr: 60 }); filt(c, s, 'bp', k[0] * 1.02, 3); amp(c, s, e); add(c, s, 0, k[1] * 0.5); }); puff(c, 0, 1.2, 'bp', 1900, 0.9, e, 0.5); }, { gate: 0.5, vary: 1, rate: 22050 });
    def('burst', 'a tyre goes', 0.9, 0.7, M.ord + 1, function (c) { puff(c, 0, 0.12, 'bp', env([0, 1900, 0.05, 700], true), 0.8, perc(0.0004, 0.02), 1); thump(c, 0, 150, 48, 0.045, 1); puff(c, 0.03, 0.8, 'bp', env([0, 3000, 0.75, 1300], true), 1.6, perc(0.004, 0.22), 0.45); for (var i = 0; i < 7; i++) puff(c, 0.12 + i * (0.06 + i * 0.006), 0.05, 'lp', 700, 0.9, perc(0.002, 0.012), 0.45 * (1 - i / 9)); }, { vary: 0.8, rate: 22050 });
    def('steam', 'the bonnet springs open', 1.3, 0.5, M.ord, function (c) { var m = modes(c, 0.4, 230, [1, 1.7, 2.9, 4.3], [1, 0.6, 0.4, 0.2], [0.1, 0.07, 0.05, 0.03]); add(c, m, 0, 0.9); puff(c, 0.04, 1.2, 'bp', env([0, 2600, 0.3, 3300, 1.2, 1900], true), 1.1, swell(1.2, 0.12), 0.7); }, { poly: 1 });
    def('bikes', 'an outrider breaks out of the line', 1.1, 0.5, M.ord, function (c) { var f = env([0, 62, 0.35, 128, 0.42, 92, 1.1, 186], true), a = tone(c, 1.05, 'saw', f), b = tone(c, 1.05, 'sqr', function (t) { return f(t) * 1.5; }, { pw: 0.3 }); mixIn(a, b, 0.4); filt(c, a, 'lp', env([0, 700, 1.05, 2100], true), 1.4); amp(c, a, env([0, 0, 0.05, 0.8, 0.38, 1, 0.43, 0.6, 0.95, 1, 1.05, 0])); drive(a, 2); add(c, a, 0, 1); }, { vary: 1, rate: 22050 });
    // -- what he throws
    def('book', 'a strategic plan lands: heavy, and mostly paper', 0.7, 0.65, M.ord, function (c) { thump(c, 0, 118, 44, 0.06, 1); puff(c, 0, 0.1, 'lp', 1200, 0.8, perc(0.001, 0.025), 0.8); paper(c, 0.02, 0.6, 900, 1900, 0.6, perc(0.01, 0.16)); }, { variants: 1, vary: 1.5, poly: 4, rate: 22050 });
    def('toss', 'something is thrown from a height', 0.4, 0.4, M.ord - 2, function (c) { puff(c, 0, 0.36, 'bp', env([0, 700, 0.15, 1500, 0.36, 800], true), 1.5, swell(0.36, 0.35), 1); paper(c, 0.03, 0.25, 500, 1700, 0.35); }, { variants: 1, vary: 1.5, poly: 4 });
    def('flick', 'parking notices, or envelopes, leave by the dozen', 0.5, 0.42, M.ord - 1, function (c) { for (var i = 0; i < 8; i++) { puff(c, i * 0.045, 0.05, 'bp', 1500 + 130 * i, 2, perc(0.002, 0.012), 0.7); paper(c, i * 0.045, 0.05, 1500, 2300, 0.4); } }, { vary: 1.5, poly: 3 });
    def('tape', 'red tape comes off the roll', 1.0, 0.45, M.ord, function (c) { var r = crinkle(c, 0.95, env([0, 500, 0.8, 3200]), 0.0011); filt(c, r, 'bp', env([0, 900, 0.9, 2200], true), 1.3); amp(c, r, env([0, 0, 0.05, 0.6, 0.85, 1, 0.95, 0])); add(c, r, 0, 1); thump(c, 0.88, 140, 60, 0.03, 0.7); }, { poly: 1, vary: 0.5 });
    def('bale', 'a bale of shredded budget lands', 0.6, 0.55, M.ord - 1, function (c) { thump(c, 0, 84, 40, 0.05, 1); puff(c, 0, 0.3, 'bp', env([0, 1500, 0.3, 600], true), 0.7, perc(0.003, 0.07), 0.7); paper(c, 0.02, 0.5, 1600, 2400, 0.35, perc(0.01, 0.14)); }, { variants: 1, vary: 2, poly: 5, rate: 22050 });
    def('shred', 'the shredder starts: budgets are about to be cut', 1.1, 0.42, M.ord, function (c) { var a = tone(c, 1.05, 'saw', env([0, 70, 0.25, 118, 0.9, 112, 1.05, 80], true)); filt(c, a, 'lp', 900, 1.1); amp(c, a, env([0, 0, 0.12, 1, 0.9, 0.9, 1.05, 0])); add(c, a, 0, 0.7); var r = crinkle(c, 0.8, 5200, 0.0009); filt(c, r, 'bp', 2400, 0.9); amp(c, r, env([0, 0, 0.1, 1, 0.7, 0.9, 0.8, 0])); add(c, r, 0.2, 0.55); }, { poly: 1, rate: 22050 });
    def('coins', 'severance: a great deal of small gold', 0.8, 0.42, M.ord - 1, function (c) { for (var i = 0; i < 14; i++) { var f = 1250 + 900 * c.r(), t = c.r() * 0.45; add(c, modes(c, 0.3, f, [1, 1.52, 2.31], [1, 0.6, 0.3], [0.07, 0.045, 0.03]), t, 0.2 + 0.25 * c.r()); } }, { variants: 1, vary: 1.5, poly: 3 });
    def('pot', 'garden leave: a plant pot lands', 0.6, 0.55, M.ord, function (c) { add(c, modes(c, 0.2, 620, [1, 1.83, 2.67, 3.9], [1, 0.7, 0.5, 0.3], [0.02, 0.014, 0.01, 0.008]), 0, 0.8); thump(c, 0, 120, 52, 0.04, 1); add(c, pops(c, 0.5, env([0, 120, 0.5, 6]), { f0: 700, f1: 2400, tau0: 0.001, tau1: 0.006, a0: 0.2, a1: 1 }), 0.02, 0.5); }, { variants: 1, vary: 1.5, poly: 4, rate: 22050 });
    def('bars', 'non-disclosure: something large and black is lowered', 1.0, 0.5, M.ord, function (c) { var a = tone(c, 0.95, 'saw', env([0, 58, 0.95, 41], true)), b = tone(c, 0.95, 'saw', env([0, 87.4, 0.95, 61.7], true)); mixIn(a, b, 0.8); filt(c, a, 'lp', env([0, 300, 0.5, 900, 0.95, 260], true), 1.8); amp(c, a, swell(0.95, 0.5)); drive(a, 1.6); add(c, a, 0, 1); [0, 0.08, 0.16, 0.24].forEach(function (t) { thump(c, 0.3 + t, 90, 45, 0.03, 0.5); }); }, { poly: 1, rate: 22050 });
    def('mega', 'he has found the megaphone: a squeak of feedback, then his point', 0.95, 0.4, M.ord, function (c) { var s = tone(c, 0.24, 'sin', env([0, 1250, 0.24, 1420], true)); amp(c, s, env([0, 0, 0.08, 0.6, 0.24, 0])); add(c, s, 0, 0.35); var f = sm(c, 0.7, 7), v = voice(c, 0.7, { f0: function (t) { return 128 * (1 + 0.2 * f(t)); }, vowel: function (t) { var k = 0.5 + 0.5 * Math.sin(t * 24); return [lerp(400, 760, k), lerp(900, 1500, k), 2450, 3400]; }, scale: 0.95, tilt: 2400, body: 0, amp: function (t) { return Math.max(0, 0.45 + 0.8 * Math.sin(t * 25)) * (1 - t / 0.72); } }); filt(c, v, 'bp', 1500, 0.9); drive(v, 3); add(c, v, 0.2, 0.9); room(c, c.out, { size: 1.6, rt: 0.8, damp: 0.5, mix: 0.2 }); }, { variants: 1, vary: 1.5, gate: 0.5, poly: 1, rate: 22050 });
    // -- the helicopter
    def('light', 'the searchlight comes on: a relay, and a hum', 0.7, 0.45, M.ord, function (c) { X.action(c, 0, 1100, 1.2); var h = tone(c, 0.65, 'saw', 100); filt(c, h, 'bp', 800, 1.1); amp(c, h, env([0, 0, 0.05, 1, 0.65, 0])); add(c, h, 0.02, 0.4); thump(c, 0, 110, 60, 0.04, 0.8); }, { poly: 1, rate: 22050 });
    def('lock', 'it has found you', 0.45, 0.42, M.ord, function (c) { [0, 0.11, 0.22].forEach(function (t) { var a = tone(c, 0.075, 'sqr', 880, { pw: 0.4 }); filt(c, a, 'bp', 1300, 1); amp(c, a, env([0, 0, 0.004, 1, 0.06, 0.8, 0.075, 0])); add(c, a, t, 0.6); }); }, { poly: 1, gate: 0.4 });
    def('sear', 'and value for money is measured', 0.8, 0.6, M.ord, function (c) { puff(c, 0, 0.75, 'bp', env([0, 3000, 0.7, 700], true), 0.8, perc(0.004, 0.17), 1); thump(c, 0, 130, 40, 0.09, 1); var b = tone(c, 0.5, 'saw', 100); filt(c, b, 'bp', 1400, 1.4); amp(c, b, perc(0.003, 0.12)); add(c, b, 0, 0.4); }, { poly: 1 });
    def('whine', 'the helicopter goes down', 3.0, 0.55, M.once - 3, function (c) { var f = env([0, 560, 0.7, 640, 3.3, 170], true), a = tone(c, 3.3, 'saw', f, { vib: { r: 5.2, d: 0.05 } }); filt(c, a, 'bp', function (t) { return f(t) * 2.3; }, 1.6); amp(c, a, env([0, 0, 0.2, 0.7, 2.9, 1, 3.3, 0])); add(c, a, 0, 0.5); var i, t = 0, g = 0.11; for (i = 0; t < 3.2; i++) { puff(c, t, 0.08, 'lp', 700, 1, perc(0.004, 0.02), 0.8); t += g; g *= 1.055; } }, { poly: 1, gate: 1, rate: 22050, half: 1 });
    def('splash', 'the lake receives a helicopter', 2.1, 0.8, M.once - 2, function (c) { thump(c, 0, 82, 30, 0.16, 1); puff(c, 0, 2.2, 'lp', env([0, 4200, 0.5, 1500, 2.2, 350], true), 0.8, perc(0.01, 0.45), 1); puff(c, 0.45, 1.6, 'bp', 2500, 0.8, swell(1.6, 0.25), 0.4); add(c, pops(c, 2, env([0, 160, 2, 14]), { f0: 300, f1: 1200, tau0: 0.004, tau1: 0.016, a0: 0.2, a1: 1 }), 0.15, 0.5); }, { poly: 1, rate: 22050, half: 1 });
    def('ladder', 'a rope ladder runs out', 0.9, 0.4, M.ord, function (c) { for (var i = 0; i < 11; i++) { var t = 0.6 * Math.pow(i / 11, 0.8); add(c, modes(c, 0.06, 900 + 60 * (i % 3), [1, 2.4], [1, 0.4], [0.012, 0.008]), t, 0.45); } thump(c, 0.66, 130, 70, 0.03, 0.9); }, { poly: 1, rate: 22050 });
    // -- the parachute
    def('chute', 'the golden parachute opens', 1.5, 0.75, M.once - 3, function (c) { puff(c, 0, 0.35, 'bp', env([0, 500, 0.3, 2400], true), 1, swell(0.35, 0.85), 0.6); thump(c, 0.3, 92, 38, 0.1, 1); puff(c, 0.3, 0.5, 'lp', env([0, 2600, 0.4, 300], true), 0.9, perc(0.003, 0.08), 1); puff(c, 0.36, 1.1, 'bp', 480, 0.9, function (t) { return Math.exp(-t * 3) * (0.6 + 0.4 * Math.sin(TAU * 11 * t)); }, 0.6); }, { poly: 1, rate: 22050 });
    def('snap', 'a clause is struck out: a line parts', 0.7, 0.6, M.ord + 1, function (c) { puff(c, 0, 0.03, 'hp', 1500, 0.8, perc(0.0003, 0.004), 0.9); var a = tone(c, 0.6, 'tri', env([0, 330, 0.05, 210, 0.6, 180], true), { vib: { r: 17, d: 0.05 } }); amp(c, a, perc(0.001, 0.13)); add(c, a, 0, 0.8); paper(c, 0.02, 0.35, 900, 2000, 0.4); thump(c, 0, 120, 60, 0.03, 0.7); }, { vary: 1, poly: 2, rate: 22050 });
    def('rip', 'the last of it: several metres of gold cloth', 1.6, 0.6, M.once - 3, function (c) { var r = crinkle(c, 1.3, env([0, 1500, 1.3, 4200]), 0.0012); filt(c, r, 'bp', env([0, 900, 1.3, 2300], true), 0.9); amp(c, r, env([0, 0, 0.03, 1, 1.0, 0.8, 1.3, 0])); add(c, r, 0, 1); puff(c, 0.1, 1.4, 'bp', 520, 0.9, function (t) { return Math.exp(-t * 1.6) * (0.55 + 0.45 * Math.sin(TAU * 13 * t)); }, 0.6); }, { poly: 1 });
    def('crowd', 'the city, on the whole, approves', 2.7, 0.5, M.once - 4, function (c) { var i; for (i = 0; i < 6; i++) (function (i) { var f = 150 + 46 * i + 20 * c.r(), t0 = 0.05 * i, v = voice(c, 2.6, { f0: env([0, f * 0.9, 0.5, f * 1.22, 2.6, f], true), vowel: function (t) { return [730, 1100 + 40 * (i % 3), 2440, 3400]; }, scale: 0.9 + 0.05 * (i % 5), tilt: 1500, breath: 0.35, jit: 0.04, amp: swell(2.6, 0.25) }); add(c, v, t0, 0.16); })(i); puff(c, 0, 3.1, 'bp', 1500, 0.6, swell(3.1, 0.25), 0.4); room(c, c.out, { size: 1.8, rt: 0.9, damp: 0.5, mix: 0.3 }); }, { poly: 1, gate: 2, rate: 22050, half: 1 });
    def('stamp', 'the dossier: a line, and the stamp', 0.4, 0.5, M.ord, function (c) { thump(c, 0, 150, 70, 0.035, 1); puff(c, 0, 0.05, 'lp', 1600, 0.8, perc(0.0008, 0.01), 0.7); paper(c, 0.01, 0.2, 500, 1600, 0.25); }, { variants: 1, vary: 1, rate: 22050 });
  })();

  window.NYBoss = function (api, city) {
    var T = api.THREE, scene = api.scene, camera = api.camera;
    var self = { active: false, cinematic: false, ended: false, flies: true, night: false, launching: false, phaseNo: 0, start: start, stop: stop, update: update, hitTest: hitTest };
    var MQ = !!(api.params && api.params.loop === 2), TOUCH = media('(hover: none), (max-width: 700px)'), CALM = media('(prefers-reduced-motion: reduce)');
    var NAME = 'The Vice-Chancellor', VOICE = { base: 118, wave: 'sawtooth', spread: 0.2 }, FIN = { base: 105, wave: 'sawtooth', spread: 0.18 };
    function shake(a, s) { if (!CALM) say('shake', a, s); }
    function say(fn, a, b) { try { return api[fn](a, b); } catch (e) {} }
    function mx(x) { return MQ ? -x : x; }
    var V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), M1 = new T.Matrix4(), Q1 = new T.Quaternion(), E1 = new T.Euler(), C1 = new T.Color(), O1 = new T.Object3D(), UP = new T.Vector3(0, 1, 0);

    /* ------------------------------------------------------------ the city, or a stand-in for whatever part of it is not there */
    var C = (function () {
      var told = {}, none = { x: 0, y: 0, z: 0, k: 0, r: 1, size: 1, pos: new T.Vector3(), from: new T.Vector3(), to: new T.Vector3(), hex: function () {}, off: function () {} };
      function f(n, d) { return function () { var c = city; if (c && typeof c[n] === 'function') try { var r = c[n].apply(c, arguments); if (r !== undefined || !d) return r; } catch (e) { if (!told[n] && window.console) console.warn('NYBoss: city.' + n, e); told[n] = 1; } return d ? d.apply(null, arguments) : undefined; }; }
      function roof(x, z) { var h = 0; (api.places || []).forEach(function (p) { if (Math.hypot(x - p.x, z - p.z) < Math.max(p.w, p.d) * 0.72) h = Math.max(h, p.h * 1.45 + 3); }); return h; }
      return { roof: f('roof', roof), lamp: f('lamp', function (x, y, z, h, k, r) { var o = Object.create(none); o.x = x; return o; }), flare: f('flare'), beam: f('beam', ownBeam), adopt: f('adopt'), phase: f('phase'), aim: f('aim'), wind: f('wind'), rocket: f('rocket'), finale: f('finale'), year: f('year'), cut: f('cut'),
        get plain() { return !city || !!city.plain; }, get quality() { return city && city.quality !== undefined ? +city.quality : 2; } };
    })();
    // a cone and a disc of light, for a town that cannot throw a beam of its own
    function ownBeam() {
      var mat = [0.30, 0.10].map(function (o) { return new T.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }); });
      var a = new T.Mesh(new T.CircleGeometry(1, 28), mat[0]), b = new T.Mesh(new T.CylinderGeometry(0.06, 1, 1, 20, 1, true), mat[1]); a.rotation.x = -PI / 2; a.visible = b.visible = false; scene.add(a); scene.add(b);
      var o = { from: new T.Vector3(), to: new T.Vector3(), r: 2.5, k: 0, hex: function (h) { mat.forEach(function (m) { m.color.setHex(h); }); }, off: function () { [a, b].forEach(function (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); OWN = null; },
        step: function () { a.visible = b.visible = o.k > 0.01; mat[0].opacity = 0.30 * Math.min(2.5, o.k); mat[1].opacity = 0.10 * Math.min(2.5, o.k); a.position.set(o.to.x, 0.14, o.to.z); a.scale.setScalar(o.r); V2.copy(o.from).sub(o.to); var L = V2.length() || 1; b.position.copy(o.to).addScaledVector(V2, 0.5); b.scale.set(o.r, L, o.r); b.quaternion.setFromUnitVectors(UP, V2.multiplyScalar(1 / L)); } };
      OWN = o; return o;
    }
    var OWN = null;

    /* ------------------------------------------------------------ geometry: boxes with their edges taken off, poured into one mesh per material */
    var res = []; function own(x) { res.push(x); return x; }
    function mat4(x, y, z, rx, ry, rz, sx, sy, sz) { E1.set(rx || 0, ry || 0, rz || 0, 'YXZ'); return new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(E1), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); }
    var BEV = {};
    function bevel(w, h, d, b) {
      var key = [w, h, d, b].join(); if (BEV[key]) return BEV[key]; var H = [w / 2, h / 2, d / 2], p = [], n = [];
      function V(k, s) { return [0, 1, 2].map(function (i) { return s[i] * (H[i] - (i === k ? 0 : b)); }); }
      function tri(a, c, e, m) { var ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; if ((uy * vz - uz * vy) * m[0] + (uz * vx - ux * vz) * m[1] + (ux * vy - uy * vx) * m[2] < 0) { var t = c; c = e; e = t; } p.push(a[0], a[1], a[2], c[0], c[1], c[2], e[0], e[1], e[2]); for (var i = 0; i < 3; i++) n.push(m[0], m[1], m[2]); }
      function quad(a, c, e, f, m) { var l = Math.hypot(m[0], m[1], m[2]); m = [m[0] / l, m[1] / l, m[2] / l]; tri(a, c, e, m); tri(a, e, f, m); }
      function S(k, sk, l, sl, m, sm) { var s = [0, 0, 0]; s[k] = sk; s[l] = sl; s[m] = sm; return s; }
      var k, l, m, s, q; for (k = 0; k < 3; k++) { l = (k + 1) % 3; m = (k + 2) % 3; for (s = -1; s < 2; s += 2) { var nn = [0, 0, 0]; nn[k] = s; quad(V(k, S(k, s, l, 1, m, 1)), V(k, S(k, s, l, 1, m, -1)), V(k, S(k, s, l, -1, m, -1)), V(k, S(k, s, l, -1, m, 1)), nn);
        if (b > 0) for (q = -1; q < 2; q += 2) { nn = [0, 0, 0]; nn[k] = s; nn[l] = q; quad(V(k, S(k, s, l, q, m, 1)), V(k, S(k, s, l, q, m, -1)), V(l, S(k, s, l, q, m, -1)), V(l, S(k, s, l, q, m, 1)), nn); } } }
      if (b > 0) for (k = 0; k < 8; k++) { s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]; tri(V(0, s), V(1, s), V(2, s), [s[0] * 0.577, s[1] * 0.577, s[2] * 0.577]); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return (BEV[key] = g);
    }
    var NM = new T.Matrix3(), WU = [0, 0];                                      // WU: a white spot in the atlas, for whatever has no picture
    function Geo(base) { this.p = []; this.n = []; this.c = []; this.u = []; this.m = base || null; }
    Geo.prototype.add = function (g, m, hex, k, cell) {                       // k: brightness (over 1 glows, on the glowing material); cell: its picture in the atlas
      if (g.index) g = g.toNonIndexed(); var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, i; if (this.m) m = this.m.clone().multiply(m); NM.getNormalMatrix(m); C1.setHex(hex === undefined ? 0xffffff : hex); k = k || 1;
      for (i = 0; i < P.count; i++) { V1.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(V1.x, V1.y, V1.z); V1.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); this.n.push(V1.x, V1.y, V1.z); this.c.push(C1.r * k, C1.g * k, C1.b * k); if (cell && U) this.u.push(lerp(cell[0], cell[2], U.getX(i)), lerp(cell[1], cell[3], U.getY(i))); else this.u.push(WU[0], WU[1]); }
      return this;
    };
    Geo.prototype.box = function (w, h, d, x, y, z, hex, o) { o = o || {}; var b = o.b === undefined ? Math.min(0.055, 0.2 * Math.min(w, h, d)) : o.b; return this.add(bevel(w, h, d, b), mat4(x, y, z, o.rx, o.ry, o.rz), hex, o.k); };
    Geo.prototype.cyl = function (r0, r1, h, x, y, z, hex, o) { o = o || {}; return this.add(new T.CylinderGeometry(r0, r1, h, o.n || 14, 1, !!o.open), mat4(x, y, z, o.rx, o.ry, o.rz), hex, o.k); };
    Geo.prototype.card = function (w, h, cell, x, y, z, o) { o = o || {}; return this.add(new T.PlaneGeometry(w, h), mat4(x, y, z, o.rx, o.ry, o.rz), o.hex === undefined ? 0xffffff : o.hex, o.k, cell); };
    // a side view [[z, y], ..] with wheel arches, given thickness along x, its middle at x
    Geo.prototype.slab = function (draw, thick, x, hex, o) {
      o = o || {}; var s = new T.Shape(), b = o.b === undefined ? 0.05 : o.b; draw(s); var g = new T.ExtrudeGeometry(s, { depth: thick - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 9, steps: 1 });
      var m = new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0)); m.setPosition(x + thick / 2 - b, 0, 0); return this.add(g, m, hex, o.k);
    };
    Geo.prototype.build = function () { var g = own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.computeBoundingSphere(); return g; };
    function mesh(G, m, parent, o) {
      o = o || {}; var k = new T.Mesh(G.build ? G.build() : G, m); if (o.shadow !== false && !m.userData.nyGlow) k.castShadow = true; k.receiveShadow = !!o.recv; if (m.userData.nyGlow) k.userData.nyGlow = true; if (m.userData.nyGloss !== undefined) k.userData.nyGloss = m.userData.nyGloss;
      if (o.big) k.userData.nyBig = true; if (o.dry) k.userData.nyMirror = false; if (o.order) k.renderOrder = o.order; if (parent) parent.add(k); return k;
    }
    function group(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }

    /* ------------------------------------------------------------ lettering and small pictures: one canvas */
    var ATLAS = null, CELL = {};
    function drawAtlas() {
      var S = 1024, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d'), X = 2, Y = 2, row = 0;
      function cell(n, w, h, fn) { if (X + w > S - 2) { X = 2; Y += row + 4; row = 0; } g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); CELL[n] = [(X + 0.75) / S, 1 - (Y + h - 0.75) / S, (X + w - 0.75) / S, 1 - (Y + 0.75) / S]; X += w + 4; row = Math.max(row, h); }
      function txt(s, x, y, px, col, face, wt, max) { g.fillStyle = col; g.font = (wt || '700') + ' ' + px + 'px ' + (face || FONTS.deco); g.textAlign = 'center'; g.textBaseline = 'middle'; var m = g.measureText(s).width, k = max && m > max ? max / m : 1; g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(s, 0, 0); g.restore(); }
      function crest(x, y, s, a, b) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = a; g.beginPath(); g.moveTo(-0.5, -0.55); g.lineTo(0.5, -0.55); g.lineTo(0.5, 0.05); g.quadraticCurveTo(0.45, 0.45, 0, 0.62); g.quadraticCurveTo(-0.45, 0.45, -0.5, 0.05); g.closePath(); g.fill(); g.strokeStyle = b; g.lineWidth = 0.07; g.stroke(); g.beginPath(); for (var i = 0; i <= 24; i++) { var u = i / 24 * 2 - 1; g[i ? 'lineTo' : 'moveTo'](u * 0.38, 0.12 - 0.42 * Math.exp(-u * u * 7)); } g.stroke(); g.fillStyle = b; g.fillRect(-0.3, 0.2, 0.6, 0.07); g.restore(); }   // a bell curve, over nothing
      cell('white', 16, 16, function (w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });
      cell('plate', 150, 50, function (w, h) { g.fillStyle = '#ffd98a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1030'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); txt('VC 1', w / 2, h / 2 + 2, 36, '#2a1030'); });
      cell('side', 460, 50, function (w, h) { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); txt('Excellence, pending', w / 2, h / 2, 36, '#a4702a', FONTS.serif, 'italic 700'); });
      cell('crest', 120, 140, function (w, h) { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); crest(w / 2, h / 2, 104, '#3a1050', '#ffc94a'); });
      cell('flag', 120, 80, function (w, h) { g.fillStyle = '#3a1050'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc94a'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); crest(w / 2, h / 2, 50, '#ffc94a', '#3a1050'); });
      cell('tail', 560, 46, function (w, h) { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); txt('PAID FOR BY YOUR OVERHEADS', w / 2, h / 2 + 2, 36, '#3a1050', null, '700', w - 14); });
      cell('air', 220, 60, function (w, h) { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); txt('UNIVERSITY AIR', w / 2, h * 0.36, 30, '#3a1050'); txt('one passenger', w / 2, h * 0.78, 18, '#a4702a', FONTS.serif, 'italic 400'); });
      cell('book', 170, 220, function (w, h) { g.fillStyle = '#fff3cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a1050'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); txt('STRATEGIC', w / 2, 40, 30, '#3a1050', null, '700', w - 30); txt('PLAN', w / 2, 74, 34, '#3a1050'); crest(w / 2, 128, 60, '#d2205f', '#fff3cf'); txt('2027 to 2035', w / 2, 184, 20, '#3a1050', FONTS.serif, 'italic 400'); });
      cell('ticket', 170, 100, function (w, h) { g.fillStyle = '#ffe23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16101c'; for (var i = -1; i < 10; i++) { g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 12, 0); g.lineTo(i * 24 + 2, 16); g.lineTo(i * 24 - 10, 16); g.fill(); g.beginPath(); g.moveTo(i * 24, h - 16); g.lineTo(i * 24 + 12, h - 16); g.lineTo(i * 24 + 2, h); g.lineTo(i * 24 - 10, h); g.fill(); } txt('PARKING', w / 2, 38, 26, '#16101c'); txt('NOTICE', w / 2, 63, 26, '#16101c'); });
      cell('env', 160, 100, function (w, h) { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d21f2a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 4; g.beginPath(); g.moveTo(6, 8); g.lineTo(w / 2, 46); g.lineTo(w - 6, 8); g.stroke(); txt('AT RISK', w / 2, 72, 28, '#d21f2a'); });
      cell('tape', 420, 50, function (w, h) { g.fillStyle = '#ff3a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); txt('RED TAPE', w * 0.25, h / 2 + 2, 34, '#fff'); txt('FORM 7b', w * 0.75, h / 2 + 2, 34, '#fff'); });
      cell('talk', 560, 50, function (w, h) { g.fillStyle = '#1c0f2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe07a'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4); txt('synergy, vision, delivery,', w / 2, h / 2, 34, '#ffe9a8', FONTS.serif, 'italic 700', w - 12); });
      cell('nda', 100, 120, function (w, h) { g.fillStyle = '#050308'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
      [['SYNERGY'], ['ESTATES'], ['PIVOTING'], ['INTERIM']].forEach(function (n, i) { cell('pvc' + i, 150, 60, function (w, h) { g.fillStyle = '#3a1050'; g.fillRect(0, 0, w, h); txt('PRO-VC', w / 2, 18, 20, '#ffd98a'); txt(n[0], w / 2, 42, 28, '#fff', null, '700', w - 12); }); });
      [['NOTICE', '36 months'], ['PENSION', 'enhanced'], ['HOUSE', 'his to keep'], ['CAR', 'to be replaced'], ['BLAME', 'none']].forEach(function (n, i) { cell('cl' + i, 230, 130, function (w, h) { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a2a10'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); txt('CLAUSE ' + (i + 1), w / 2, 28, 24, '#a4301a'); txt(n[0], w / 2, 64, 42, '#2a1030'); txt(n[1], w / 2, 104, 26, '#2a1030', FONTS.serif, 'italic 400', w - 24); }); });
      cell('small', 230, 160, function (w, h) { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a2a10'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); txt('THE SMALL PRINT', w / 2, 26, 24, '#a4301a', null, '700', w - 24); for (var i = 0; i < 11; i++) { g.fillStyle = 'rgba(42,16,48,.75)'; for (var x = 16; x < w - 20;) { var l = 5 + (i * 7 + x * 3) % 17; g.fillRect(x, 46 + i * 9.5, Math.min(l, w - 18 - x), 4); x += l + 4; } } });
      cell('form', 120, 160, function (w, h) { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, w, h); txt('FIN-7b', w / 2, 24, 30, '#c8102a'); txt('in triplicate', w / 2, 48, 17, '#2a1030', FONTS.serif, 'italic 400'); g.strokeStyle = '#2a1030'; g.lineWidth = 2; for (var i = 0; i < 6; i++) g.strokeRect(12, 62 + i * 15, w - 24, 10); });
      cell('page', 60, 80, function (w, h) { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4a60'; for (var i = 0; i < 8; i++) g.fillRect(8, 10 + i * 8, w - 16 - (i * 13) % 20, 3); });
      WU[0] = (CELL.white[0] + CELL.white[2]) / 2; WU[1] = (CELL.white[1] + CELL.white[3]) / 2; ATLAS = own(new T.CanvasTexture(c)); ATLAS.colorSpace = T.SRGBColorSpace; ATLAS.anisotropy = 4; if (Y + row > S && window.console) console.warn('NYBoss: atlas', Y + row);
    }

    /* ------------------------------------------------------------ materials: few, shared, each made once */
    var M = {};
    function materials() {
      function mark(m, gloss, glow) { own(m); if (glow) m.userData.nyGlow = true; else m.userData.nyGloss = gloss; return m; }
      var em = 0x0c0a12;
      M.body = mark(new T.MeshLambertMaterial({ vertexColors: true, emissive: em }), 0.9); M.cloth = mark(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x100c12 }), 0.2);
      M.dec = mark(new T.MeshLambertMaterial({ map: ATLAS, vertexColors: true, side: T.DoubleSide, emissive: em }), 0.5); M.card = mark(new T.MeshBasicMaterial({ map: ATLAS, vertexColors: true, side: T.DoubleSide, fog: false }), 0, 1);
      M.glow = mark(new T.MeshBasicMaterial({ vertexColors: true, fog: false }), 0, 1); M.glass = mark(new T.MeshBasicMaterial({ color: 0x0a1626, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }), 1);
      M.silk = mark(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x2a1604 }), 0.6); M.mark = own(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); M.mark.userData.nyGlow = true;
      M.blur = own(new T.MeshBasicMaterial({ color: 0xbfb4d8, transparent: true, opacity: 0.10, depthWrite: false, side: T.DoubleSide }));
    }
    function glowOf() { var m = own(new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.userData.nyGlow = true; return m; }      // one that can flash by itself

    /* ------------------------------------------------------------ box people: the game's own measurements (boxMan), with their edges taken off */
    var WHITE = 0xf6f0e4, GOLD = 0xe8a628, TAN = 0xe2955a, NIGHT = 0x17111f, PURPLE = 0x3a1050, WINE = 0x8a1038;
    // parts of a person into the geometries of G { t: torso, h: head, a: [left, right], l: [left, right], s: whatever shines }, each in its own frame: head from the neck, limbs from their joint
    function person(G, o) {
      var skin = o.skin || 0xf0c6a0, suit = o.suit, i, s; G.t.box(0.9, 1.1, 0.5, 0, 1.35, 0, suit); G.t.box(0.84, 0.16, 0.46, 0, 0.84, 0, o.leg || suit);
      if (o.shirt !== undefined) G.t.box(0.34, 0.98, 0.06, 0, 1.40, 0.25, o.shirt, { b: 0.01 }); if (o.tie !== undefined) G.t.box(0.12, 0.7, 0.05, 0, 1.42, 0.29, o.tie, { b: 0.01 }); G.t.box(0.34, 0.12, 0.34, 0, 1.93, 0, skin);
      G.h.box(0.8, 0.8, 0.8, 0, 0.42, 0, skin, { b: 0.07 }); G.h.box(0.14, 0.18, 0.12, 0, 0.38, 0.43, skin); [-1, 1].forEach(function (s) { G.h.box(0.08, 0.2, 0.16, s * 0.42, 0.40, 0, skin); });
      if (o.hair !== undefined) { G.h.box(0.88, 0.30, 0.88, 0, 0.76, 0, o.hair, { b: 0.06 }); G.h.box(0.88, 0.5, 0.25, 0, 0.52, -0.34, o.hair); }
      for (i = 0; i < 2; i++) { G.a[i].box(0.26, 0.86, 0.28, 0, -0.36, 0, suit); if (o.cuff !== undefined) G.a[i].box(0.28, 0.08, 0.30, 0, -0.78, 0, o.cuff, { b: 0.01 }); G.a[i].box(0.22, 0.20, 0.24, 0, -0.89, 0.01, skin); s = i ? 1 : -1; G.l[i].box(0.34, 0.8, 0.36, 0, -0.37, 0, o.leg || suit); G.l[i].box(0.34, 0.16, 0.50, 0, -0.80, 0.07, o.shoe || NIGHT); }
    }
    // a person who never moves a joint: sat or stood where m says, into geometry g (cloth) and s (shiny)
    function dummy(g, s, m, o, pose) {
      function at(x, y, z, rx, rz) { return g.sub(m.clone().multiply(mat4(x, y, z, rx, 0, rz))); } pose = pose || {};
      person({ t: at(0, 0, 0), h: at(0, 1.93, 0, pose.head || 0), a: [at(-0.6, 1.85, 0, pose.la || 0, pose.laz || 0), at(0.6, 1.85, 0, pose.ra || 0, pose.raz || 0)], l: [at(-0.22, 0.85, 0, pose.ll || 0, pose.lz || 0), at(0.22, 0.85, 0, pose.rl || 0, -(pose.lz || 0))], s: s }, o);
      return function (x, y, z) { return at(x, y, z); };
    }
    Geo.prototype.sub = function (m) { var k = new Geo(this.m ? this.m.clone().multiply(m) : m); k.p = this.p; k.n = this.n; k.c = this.c; k.u = this.u; return k; };

    function eyes(G, x, y, z) { [-1, 1].forEach(function (s) { G.box(0.10, 0.15, 0.03, x + s * 0.19, y, z, 0x1a1420, { b: 0 }); }); }

    function buildMan(interim) {
      var g = group(), rig = group(g), gold = interim ? 0xaab2c0 : GOLD, G = { t: new Geo(), h: new Geo(), a: [new Geo(), new Geo()], l: [new Geo(), new Geo()] }, S = new Geo(), HS = new Geo(), HG = new Geo(), W = new Geo(), i, s;
      person(G, { skin: TAN, suit: WHITE, shirt: interim ? 0x8a8f9a : 0x18b8b4, leg: WHITE, shoe: 0xf0e2c8, cuff: 0xffffff });
      [-1, 1].forEach(function (s) { G.t.box(0.17, 0.74, 0.05, s * 0.235, 1.46, 0.27, 0xffffff, { rz: s * 0.16, b: 0.015 }); G.t.box(0.22, 0.05, 0.05, s * 0.28, 1.02, 0.26, 0xd8cfbe, { b: 0.01 }); G.t.box(0.34, 0.08, 0.54, s * 0.36, 1.90, -0.01, 0xffffff); }); G.t.box(0.13, 0.12, 0.04, -0.3, 1.62, 0.28, 0xff4f8b, { b: 0.01, rz: 0.2 });
      S.box(0.86, 0.07, 0.49, 0, 0.92, 0.012, 0x3a2414, { b: 0.01 }); S.box(0.13, 0.10, 0.05, 0, 0.92, 0.27, gold, { b: 0.01 });
      for (i = -6; i <= 6; i++) { s = i / 6; S.box(0.105, 0.115, 0.05, s * 0.40, 1.86 - 0.62 * (1 - s * s) + 0.02, 0.305 - 0.03 * Math.abs(s), i % 2 ? gold : 0xffd66a, { b: 0.02, rz: s * 1.0 }); } S.cyl(0.17, 0.17, 0.06, 0, 1.13, 0.32, gold, { rx: PI / 2, n: 12 }); S.cyl(0.10, 0.10, 0.07, 0, 1.13, 0.33, interim ? 0x5a6070 : 0xc8102a, { rx: PI / 2, n: 8 });      // the chain of office
      G.h.box(0.90, 0.24, 0.92, 0, 0.80, -0.02, 0xece6da, { b: 0.07 }); G.h.box(0.86, 0.52, 0.2, 0, 0.56, -0.38, 0xded6c6); G.h.box(0.80, 0.24, 0.34, 0.03, 0.92, 0.30, 0xfaf6ee, { b: 0.08, rx: -0.32 }); G.h.box(0.6, 0.13, 0.4, 0.08, 1.02, 0.05, 0xf4eee2, { b: 0.05, rx: -0.1 }); [-1, 1].forEach(function (s) { G.h.box(0.08, 0.34, 0.22, s * 0.42, 0.60, -0.1, 0xd8d0c0); G.h.box(0.26, 0.07, 0.06, s * 0.2, 0.68, 0.41, 0xcfc6b4, { rz: -s * 0.12 }); });
      G.h.box(0.5, 0.08, 0.06, 0, 0.08, 0.38, 0xc87a44); HG.box(0.30, 0.075, 0.05, 0.02, 0.205, 0.405, 0xffffff, { b: 0.01, k: 1.15 }); HS.box(0.36, 0.025, 0.05, 0.02, 0.155, 0.405, 0xa85a34, { b: 0 }); HS.box(0.05, 0.06, 0.05, 0.19, 0.235, 0.405, 0xa85a34, { b: 0 });                                                // the smile
      [-1, 1].forEach(function (s) { HS.box(0.33, 0.23, 0.07, s * 0.19, 0.50, 0.42, 0x05040a, { b: 0.03 }); HS.box(0.35, 0.035, 0.08, s * 0.19, 0.625, 0.42, gold, { b: 0.01 }); HS.box(0.04, 0.05, 0.46, s * 0.41, 0.58, 0.2, gold, { b: 0.01 }); }); HS.box(0.10, 0.04, 0.07, 0, 0.58, 0.43, gold, { b: 0.01 });
      var u = { rig: rig }, head = group(rig, 0, 1.93, 0), la = group(rig, -0.6, 1.85, 0), ra = group(rig, 0.6, 1.85, 0), ll = group(rig, -0.22, 0.85, 0), rl = group(rig, 0.22, 0.85, 0);
      W.box(0.30, 0.10, 0.32, 0, -0.76, 0, gold, { b: 0.02 }); mesh(G.t, M.cloth, rig); mesh(S, M.body, rig); mesh(G.h, M.cloth, head); mesh(HS, M.body, head); mesh(HG, M.glow, head); mesh(G.a[0], M.cloth, la); mesh(W, M.body, la); mesh(G.a[1], M.cloth, ra); mesh(G.l[0], M.cloth, ll); mesh(G.l[1], M.cloth, rl);
      // the gown, worn as a cape: three panels that fly
      var K = [], p = group(rig, 0, 1.93, -0.27); for (i = 0; i < 3; i++) { var cg = new Geo(), h = [0.5, 0.52, 0.5][i], w = 1.06 + i * 0.10; cg.box(w, h, 0.05, 0, -h / 2, 0, interim ? 0x3a4050 : NIGHT, { b: 0.012 }); cg.box(w - 0.06, h, 0.02, 0, -h / 2, 0.032, interim ? 0x6a7080 : WINE, { b: 0 }); [-1, 1].forEach(function (s) { cg.box(0.09, h, 0.07, s * (w / 2 - 0.05), -h / 2, 0, gold, { b: 0.012 }); }); if (i === 2) cg.box(w, 0.09, 0.07, 0, -h + 0.05, 0, gold, { b: 0.012 }); mesh(cg, M.cloth, p); K.push(p); p = group(p, 0, -h, 0); }
      var mega = new Geo(); mega.cyl(0.08, 0.26, 0.5, 0, -0.98, 0.28, 0xf4efe6, { rx: -PI / 2, n: 12 }); mega.cyl(0.27, 0.27, 0.05, 0, -0.98, 0.54, gold, { rx: PI / 2, n: 12 }); u.mega = mesh(mega, M.body, ra); u.mega.visible = false;
      u.head = head; u.la = la; u.ra = ra; u.ll = ll; u.rl = rl; u.cape = K; u.g = g; u.pose = 'wave'; u.t = rand(0, 9); u.now = {}; u.throwT = 0; u.talk = 0; u.gust = 0.2; return u;
    }
    // arms: x forward and up is negative, z outward is away from the body
    var POSES = {
      stand: { la: 0.05, lz: -0.08, ra: 0.05, rz: 0.08, ll: 0, rl: 0 }, wave: { la: -0.9, lz: -0.05, ra: -2.7, rz: 0.35, ll: 0, rl: 0, wv: 1 }, hold: { la: -0.9, lz: -0.05, ra: -0.9, rz: 0.05, ll: 0, rl: 0 }, up: { la: -2.8, lz: -0.3, ra: -2.8, rz: 0.3, ll: 0.1, rl: -0.1 },
      point: { la: -0.4, lz: -0.2, ra: -1.6, rz: 0, ll: 0, rl: 0 }, sit: { la: -0.5, lz: -0.2, ra: -1.4, rz: 0.1, ll: -1.45, rl: -1.45 }, cling: { la: -3.0, lz: 0.1, ra: -3.0, rz: -0.1, ll: 0.3, rl: -0.3, kick: 1 }, hang: { la: -2.6, lz: -0.55, ra: -2.6, rz: 0.55, ll: -0.25, rl: 0.15, kick: 0.5 }, seated: { la: -0.4, lz: -0.3, ra: -0.4, rz: 0.3, ll: -1.5, rl: -1.5 }
    };
    function poseMan(u, h, gust) {
      u.t += h; var P = POSES[u.pose] || POSES.stand, n = u.now, k = Math.min(1, h * 9), i, t = u.t; ['la', 'lz', 'ra', 'rz', 'll', 'rl'].forEach(function (a) { n[a] = n[a] === undefined ? P[a] : n[a] + (P[a] - n[a]) * k; });
      if (u.throwT > 0) u.throwT -= h; if (u.talk > 0) u.talk -= h; var th = u.throwT > 0 ? Math.sin(clamp(u.throwT / 0.34, 0, 1) * PI) : 0, kick = P.kick || 0;
      u.la.rotation.set(n.la + kick * 0.12 * Math.sin(t * 3.1), 0, n.lz); u.ra.rotation.set(lerp(n.ra, -2.9 + 1.9 * (1 - clamp(u.throwT / 0.34, 0, 1)), th), 0, n.rz + (P.wv ? 0.32 * Math.sin(t * 6.2) : 0)); u.ll.rotation.set(n.ll + kick * 0.5 * Math.sin(t * 4.3), 0, 0); u.rl.rotation.set(n.rl - kick * 0.5 * Math.sin(t * 4.3), 0, 0);
      u.head.rotation.x = (u.talk > 0 ? 0.07 * Math.sin(t * 19) : 0.03 * Math.sin(t * 1.7)) + (u.nod || 0); u.head.rotation.y = 0.25 * Math.sin(t * 0.9) + (u.look || 0); u.gust += ((gust || 0) - u.gust) * Math.min(1, h * 4); for (i = 0; i < 3; i++) u.cape[i].rotation.x = (i ? 0.16 : 0.18) + u.gust * [0.75, 0.35, 0.3][i] + (0.05 + 0.10 * u.gust) * Math.sin(t * (4 + 7 * u.gust) - i * 1.1);
    }

    /* ------------------------------------------------------------ the car: white, eight metres, no roof. +z is forward */
    var WHEELS = [[1.17, 2.62], [-1.17, 2.62], [1.17, -2.52], [-1.17, -2.52]], WR = 0.62;
    function buildCar() {
      var g = group(), rig = group(g), B = new Geo(), K = new Geo(), D = new Geo(), L = new Geo(), Y = new Geo(), DR = new Geo(), i;
      function arch(s, z) { var r = 0.80, a = Math.asin((0.42 - WR) / r); s.absarc(z, WR, r, a, PI - a, false); }
      [-1, 1].forEach(function (sd) {
        B.slab(function (s) { s.moveTo(-3.95, 0.42); s.lineTo(-4.05, 0.95); s.lineTo(-4.32, 1.72); s.lineTo(-4.05, 1.74); s.lineTo(-2.75, 1.42); s.lineTo(-2.15, 1.40); s.lineTo(-1.75, 1.22); s.lineTo(0.62, 1.24); s.lineTo(1.12, 1.40); s.lineTo(2.6, 1.36); s.lineTo(3.75, 1.24); s.lineTo(4.05, 1.06); s.lineTo(3.98, 0.42); s.lineTo(2.62 + 0.80, 0.42); arch(s, 2.62); s.lineTo(-2.52 + 0.80, 0.42); arch(s, -2.52); s.lineTo(-3.95, 0.42); }, 0.34, sd * 1.22, WHITE, { b: 0.05 });
        Y.box(0.05, 0.07, 6.9, sd * 1.41, 0.98, -0.05, GOLD, { b: 0.015 }); Y.box(0.05, 0.05, 2.5, sd * 1.41, 0.50, 0.05, GOLD, { b: 0.015 }); Y.box(0.06, 0.05, 0.34, sd * 1.41, 1.10, -0.35, GOLD); D.card(2.05, 0.23, CELL.side, sd * 1.402, 0.76, 0.02, { ry: sd * PI / 2 });
        L.box(0.05, 0.06, 3.7, sd * 1.28, 0.33, 0.05, 0xff2f8e, { k: 3.4, b: 0.01 }); L.box(0.10, 0.34, 0.10, sd * 1.22, 1.42, -4.22, 0xff2a1a, { k: 4.5 }); L.box(0.5, 0.10, 0.06, sd * 0.72, 0.80, -4.06, 0xff2a1a, { k: 3 });
        [0.88, 1.24].forEach(function (x) { Y.cyl(0.175, 0.175, 0.12, sd * x, 1.0, 4.04, GOLD, { rx: PI / 2, n: 16 }); L.cyl(0.135, 0.135, 0.14, sd * x, 1.0, 4.05, 0xfff0cc, { rx: PI / 2, n: 14, k: 7 }); });
        K.box(0.10, 0.36, 2.9, sd * 1.02, 1.05, -0.55, WINE); K.box(0.95, 0.24, 0.8, sd * 0.52, 0.80, 0.05, WINE, { b: 0.07 }); K.box(0.95, 0.62, 0.18, sd * 0.52, 1.14, -0.42, WINE, { b: 0.07, rx: -0.18 });
        Y.cyl(0.02, 0.02, 0.75, sd * 1.22, 1.72, 3.3, GOLD, { n: 6 }); D.card(0.52, 0.34, CELL.flag, sd * 1.22, 1.94, 3.03, { ry: PI / 2, rx: 0 }); Y.box(0.06, 0.05, 0.55, sd * 1.36, 1.44, 0.95, GOLD); B.box(0.10, 0.18, 0.24, sd * 1.52, 1.46, 0.98, WHITE);
      });
      K.box(2.2, 0.2, 7.7, 0, 0.48, 0, NIGHT); K.box(2.12, 0.06, 2.9, 0, 0.62, -0.6, 0x5a0c28); B.box(2.12, 0.46, 1.72, 0, 1.13, -3.12, WHITE, { b: 0.06 }); B.box(2.12, 0.62, 0.34, 0, 0.92, -3.90, WHITE, { b: 0.06 }); B.box(2.12, 0.5, 0.30, 0, 0.88, 3.80, WHITE); K.box(2.1, 0.62, 0.1, 0, 0.98, 1.08, NIGHT); K.box(2.0, 0.36, 2.5, 0, 0.72, 2.5, 0x0c0a10);
      K.box(2.04, 0.34, 0.75, 0, 0.84, -1.86, WINE, { b: 0.08 }); K.box(2.04, 0.66, 0.2, 0, 1.26, -2.24, WINE, { b: 0.08, rx: -0.16 }); K.box(1.0, 0.9, 1.0, 0, 1.0, -2.05, 0x5a0c28); Y.box(1.06, 0.06, 1.06, 0, 1.46, -2.05, GOLD, { b: 0.015 });      // and a step, to be seen better
      for (i = -5; i <= 5; i++) Y.box(0.07, 0.36, 0.08, i * 0.135, 0.94, 3.98, i % 2 ? GOLD : 0xf4d68a, { b: 0.015 }); Y.box(1.62, 0.07, 0.10, 0, 1.15, 3.98, GOLD); Y.box(1.62, 0.07, 0.10, 0, 0.74, 3.98, GOLD); Y.box(2.9, 0.17, 0.24, 0, 0.54, 4.10, 0xd8c8a8, { b: 0.06 }); Y.box(2.9, 0.17, 0.24, 0, 0.54, -4.10, 0xd8c8a8, { b: 0.06 }); [-1, 1].forEach(function (s) { Y.box(0.16, 0.34, 0.16, s * 0.7, 0.60, 4.18, 0xd8c8a8); });
      D.card(0.62, 0.21, CELL.plate, 0, 0.78, -4.13, { ry: PI }); D.card(0.62, 0.21, CELL.plate, 0, 0.56, 4.235); Y.box(2.3, 0.08, 0.08, 0, 2.02, 0.42, GOLD, { b: 0.02 }); [-1, 1].forEach(function (s) { Y.box(0.08, 0.74, 0.08, s * 1.12, 1.68, 0.64, GOLD, { rx: -0.6, b: 0.02 }); Y.box(0.08, 1.3, 0.08, s * 0.92, 1.85, -1.42, GOLD, { b: 0.02 }); }); Y.box(1.92, 0.08, 0.08, 0, 2.48, -1.42, GOLD, { b: 0.02 });      // the rail he holds
      // his driver: grey cap, both hands on the wheel, sees nothing
      dummy(DR, DR, mat4(-0.52, -0.16, 0.0), { skin: 0xe8b890, suit: 0x2a3040, shirt: 0xf4f6fb, tie: 0x101014, hair: 0x2b1a10 }, { la: -1.25, ra: -1.25, laz: 0.2, raz: -0.2, ll: -1.4, rl: -1.4 }); DR.box(0.92, 0.2, 0.92, -0.52, 2.72, 0, 0x2a3040); DR.box(0.8, 0.06, 0.34, -0.52, 2.64, 0.52, NIGHT); eyes(DR, -0.52, 2.24, 0.41); K.add(new T.TorusGeometry(0.3, 0.035, 6, 18), mat4(-0.52, 1.52, 0.72, -0.5), NIGHT);
      mesh(B, M.body, rig, { big: 1 }); mesh(K, M.cloth, rig); var drv = mesh(DR, M.cloth, rig); mesh(Y, M.body, rig); mesh(L, M.glow, rig, { big: 1 }); mesh(D, M.dec, rig, { shadow: false }); var gl = new Geo(); gl.box(2.2, 0.72, 0.02, 0, 1.68, 0.64, 0xffffff, { rx: -0.6, b: 0 }); mesh(gl, M.glass, rig, { shadow: false, dry: 1 });
      // the bonnet on its hinge, and what is under it
      var bon = group(rig, 0, 1.36, 1.16), bg = new Geo(), by = new Geo(); bg.box(2.12, 0.10, 2.62, 0, 0.0, 1.31, WHITE, { rx: 0.045 }); bg.box(0.34, 0.12, 2.5, 0, 0.06, 1.31, 0xffffff, { rx: 0.05, b: 0.05 }); [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) bg.box(0.05, 0.05, 0.34, s * 0.62, 0.07 - i * 0.012, 0.7 + i * 0.42, 0x2a2430, { b: 0.01 }); });
      by.box(0.30, 0.04, 0.30, 0, 0.28, 2.45, GOLD, { ry: PI / 4 }); by.box(0.12, 0.14, 0.12, 0, 0.18, 2.45, GOLD); by.box(0.03, 0.16, 0.03, 0.17, 0.20, 2.45, 0xffe07a); mesh(bg, M.body, bon); mesh(by, M.body, bon);                                                                         // a gold mortar board where other cars have a cat
      var eb = new Geo(), eg = new Geo(), eng = group(rig, 0, 0.94, 2.46); eb.box(1.0, 0.5, 1.5, 0, 0.08, 0, 0x3a3f4a); [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) { eb.cyl(0.07, 0.09, 0.4, s * 0.62, 0.14, -0.55 + i * 0.36, 0x9a6a3a, { rz: s * 0.7, n: 8 }); eg.box(0.10, 0.14, 0.22, s * 0.36, 0.36, -0.55 + i * 0.36, 0xffb03a, { k: 3 }); } });
      eg.box(0.44, 0.24, 1.0, 0, 0.46, 0, 0xfff27a, { k: 3.2, b: 0.05 }); eb.box(0.52, 0.06, 1.1, 0, 0.34, 0, GOLD); var em = glowOf(); mesh(eb, M.body, eng); eng.visible = false; mesh(eg, em, eng);
      // four wheels, each its own: they turn, they burst
      var tg = new Geo(), rg = new Geo(), hg = new Geo(), ZX = { rz: PI / 2 }; tg.cyl(WR, WR, 0.36, 0, 0, 0, 0x0e0c12, { rz: PI / 2, n: 24 }); tg.cyl(WR * 0.80, WR * 0.80, 0.38, 0, 0, 0, 0xf4efe6, { rz: PI / 2, n: 24 }); tg.cyl(WR * 0.62, WR * 0.62, 0.40, 0, 0, 0, 0x14101a, { rz: PI / 2, n: 20 }); hg.cyl(WR * 0.56, WR * 0.56, 0.42, 0, 0, 0, GOLD, { rz: PI / 2, n: 18 }); for (i = 0; i < 8; i++) hg.box(0.44, 0.05, WR * 0.9, 0, 0, 0, 0xfff0c0, { rx: i * PI / 8, b: 0.01 }); hg.cyl(0.12, 0.12, 0.5, 0, 0, 0, 0xffe07a, { rz: PI / 2, n: 10 });
      rg.add(new T.TorusGeometry(WR - 0.07, 0.06, 8, 30), mat4(0, 0, 0, 0, PI / 2), 0xfff27a, 3.2); var TG = tg.build(), HG = hg.build(), RG = rg.build(), wheels = WHEELS.map(function (w) { var p = group(g, w[0], WR, w[1]), sp = group(p), rm = glowOf(), t = mesh(TG, M.cloth, sp), h = mesh(HG, M.body, sp), r = mesh(RG, rm, p); r.position.x = w[0] > 0 ? 0.23 : -0.23; return { p: p, spin: sp, tyre: t, hub: h, ring: r, mat: rm, x: w[0], z: w[1] }; });
      return { g: g, rig: rig, bon: bon, eng: eng, engMat: em, wheels: wheels, driver: drv };
    }

    /* ------------------------------------------------------------ outriders: a white bicycle would have been cheaper */
    function buildRider(i) {
      var g = group(), B = new Geo(), K = new Geo(), L = new Geo(), D = new Geo(), s, st = [PURPLE, 0x0f6f73, 0x8a3a10, 0x4a4a58][i];
      [1.05, -1.05].forEach(function (z) { K.cyl(0.46, 0.46, 0.24, 0, 0.46, z, 0x0e0c12, { rz: PI / 2, n: 18 }); B.cyl(0.24, 0.24, 0.27, 0, 0.46, z, GOLD, { rz: PI / 2, n: 12 }); B.box(0.30, 0.10, 0.9, 0, 0.98, z, WHITE, { b: 0.04 }); });
      B.box(0.42, 0.42, 1.0, 0, 1.0, 0.25, WHITE, { b: 0.10 }); B.box(0.5, 0.36, 0.8, 0, 0.56, 0, 0x6a6470); K.box(0.42, 0.16, 0.95, 0, 1.12, -0.55, NIGHT, { b: 0.05 }); B.box(0.72, 0.66, 0.10, 0, 1.48, 1.0, WHITE, { rx: -0.4, b: 0.04 }); [-1, 1].forEach(function (s) { B.box(0.34, 0.46, 0.75, s * 0.44, 0.86, -0.95, WHITE, { b: 0.06 }); B.box(0.35, 0.06, 0.76, s * 0.44, 0.94, -0.95, GOLD, { b: 0.01 }); L.box(0.14, 0.14, 0.10, s * 0.30, 1.30, 1.10, i % 2 ? 0x3ad8ff : 0xffa02a, { k: 5 }); K.box(0.36, 0.05, 0.05, s * 0.36, 1.50, 0.62, NIGHT); });
      L.cyl(0.15, 0.15, 0.08, 0, 1.16, 1.16, 0xfff0cc, { rx: PI / 2, n: 12, k: 6 }); L.box(0.34, 0.08, 0.05, 0, 1.0, -1.42, 0xff2a1a, { k: 4 });
      dummy(K, B, mat4(0, 0.36, -0.42, 0.06), { skin: 0xf0c6a0, suit: st, leg: 0x2a2430, cuff: 0xffe23a }, { la: -1.15, ra: -1.15, laz: 0.06, raz: -0.06, ll: -1.0, rl: -1.0, lz: -0.22 }); K.box(0.92, 0.16, 0.56, 0, 1.70, -0.38, 0xffe23a, { b: 0.02 }); D.card(0.84, 0.336, CELL['pvc' + i], 0, 2.05, -0.715, { ry: PI, k: 1.2 });
      B.box(0.94, 0.80, 0.94, 0, 2.80, -0.36, WHITE, { b: 0.12 }); B.box(0.86, 0.26, 0.1, 0, 2.70, 0.11, 0x0a0a12, { b: 0.03 }); K.box(1.36, 0.07, 1.36, 0, 3.26, -0.36, NIGHT, { ry: 0.5, b: 0.02 }); B.box(0.05, 0.36, 0.05, 0.50, 3.08, -0.14, 0xffc93c, { b: 0.01 });                                // the helmet is regulation, the mortar board is too
      var rm = glowOf(), rg = new Geo(); rg.add(new T.TorusGeometry(0.62, 0.05, 6, 26), mat4(0, 1.36, -0.36, PI / 2), 0xfff27a, 2.6);
      mesh(B, M.body, g); mesh(K, M.cloth, g); mesh(L, M.glow, g); mesh(D, M.dec, g, { shadow: false }); return { g: g, ring: mesh(rg, rm, g, { dry: 1 }), mat: rm, i: i, name: ['SYNERGY', 'ESTATES', 'PIVOTING', 'INTERIM ARRANGEMENTS'][i] };
    }

    /* ------------------------------------------------------------ the helicopter */
    function buildHeli() {
      var g = group(), rig = group(g), B = new Geo(), K = new Geo(), Y = new Geo(), L = new Geo(), D = new Geo(), W = new Geo(), PI1 = new Geo(), i;
      function nose(s) { s.moveTo(-2.3, -0.55); s.lineTo(-2.5, 0.9); s.lineTo(-1.9, 1.42); s.lineTo(0.9, 1.42); s.lineTo(1.9, 1.10); s.lineTo(2.85, 0.15); s.lineTo(3.0, -0.35); s.lineTo(2.6, -1.0); s.lineTo(-1.5, -1.1); s.lineTo(-2.3, -0.55); }
      B.slab(nose, 0.36, 0, WHITE, { b: 0.05 }); B.slab(function (q) { q.moveTo(0.9, -1.05); q.lineTo(1.25, 0.0); q.lineTo(2.92, -0.05); q.lineTo(2.97, -0.35); q.lineTo(2.57, -1.0); q.lineTo(0.9, -1.05); }, 1.5, 0, WHITE); [-1, 1].forEach(function (s) {        // two cheeks and a roof: the doors are off, for the photographs
        B.slab(function (q) { q.moveTo(-2.3, -0.55); q.lineTo(-2.5, 0.9); q.lineTo(-1.9, 1.42); q.lineTo(-1.15, 1.42); q.lineTo(-1.15, -1.1); q.lineTo(-1.5, -1.1); q.lineTo(-2.3, -0.55); }, 0.5, s * 0.95, WHITE); B.slab(function (q) { q.moveTo(-1.15, -1.1); q.lineTo(-1.15, -0.62); q.lineTo(1.0, -0.62); q.lineTo(1.25, 0.0); q.lineTo(2.95, -0.05); q.lineTo(3.0, -0.35); q.lineTo(2.6, -1.0); q.lineTo(-1.15, -1.1); }, 0.5, s * 0.95, WHITE); B.box(0.5, 0.2, 2.3, s * 0.95, 1.33, -0.05, WHITE);
        W.slab(function (q) { q.moveTo(1.05, 0.03); q.lineTo(1.0, 1.30); q.lineTo(1.85, 1.03); q.lineTo(2.78, 0.12); q.lineTo(1.05, 0.03); }, 0.1, s * 1.05, 0x0a1626, { b: 0.01 }); Y.box(0.06, 0.10, 5.2, s * 1.21, -0.78, 0.2, GOLD, { b: 0.02 }); Y.box(0.05, 1.75, 0.07, s * 1.21, 0.36, -1.10, GOLD, { b: 0.015 }); Y.box(0.06, 0.06, 2.0, s * 1.23, -0.55, 0.0, 0xffe07a);
        K.cyl(0.075, 0.075, 4.6, s * 1.25, -1.72, 0.2, 0x3a3440, { rx: PI / 2, n: 8 }); [1.2, -0.9].forEach(function (z) { K.box(0.09, 0.75, 0.09, s * 1.12, -1.38, z, 0x3a3440, { rz: s * 0.32 }); }); K.box(0.09, 0.09, 0.5, s * 1.25, -1.62, 2.6, 0x3a3440, { rx: -0.6 });
        D.card(3.5, 0.29, CELL.tail, s * 0.36, 0.74, -4.45, { ry: s * PI / 2 }); D.card(0.62, 0.72, CELL.crest, s * 1.215, 0.36, -1.72, { ry: s * PI / 2 }); L.box(0.08, 0.12, 0.2, s * 1.24, -0.9, 2.2, s > 0 ? 0x3dff7a : 0xff3b30, { k: 4 });
      });
      B.box(1.5, 0.3, 4.5, 0, -0.95, 0.4, WHITE); K.box(2.0, 0.1, 3.6, 0, -0.66, 0.2, 0x5a0c28); W.box(1.75, 1.5, 0.1, 0, 0.56, 2.25, 0x0a1626, { rx: -0.78, b: 0.03 }); B.box(0.62, 0.72, 5.0, 0, 0.72, -4.8, WHITE, { b: 0.1 }); Y.box(0.64, 0.07, 5.0, 0, 0.36, -4.8, GOLD, { b: 0.02 }); B.slab(function (s) { s.moveTo(-6.9, 0.5); s.lineTo(-7.9, 2.5); s.lineTo(-7.2, 2.5); s.lineTo(-6.1, 1.0); s.lineTo(-6.9, 0.5); }, 0.16, 0, PURPLE, { b: 0.03 }); B.box(2.1, 0.1, 0.6, 0, 0.82, -6.5, PURPLE); D.card(1.5, 0.41, CELL.air, 0.262, 0.90, -7.25, { ry: PI / 2, k: 1 });
      B.box(1.5, 0.75, 2.7, 0, 1.72, -0.75, WHITE, { b: 0.14 }); K.box(0.36, 0.9, 0.36, 0, 2.2, -0.4, 0x3a3440); K.box(1.0, 0.5, 0.2, 0, 1.76, 0.62, NIGHT); K.box(0.9, 0.7, 0.7, 0.5, -0.3, 1.6, WINE); dummy(PI1, PI1, mat4(0.45, -1.35, 1.25, 0, 0, 0), { skin: 0xe8b890, suit: 0x2a3040, hair: 0x2b1a10 }, { la: -1.1, ra: -1.1, ll: -1.5, rl: -1.5 }); eyes(PI1, 0.45, 1.0, 1.67); var pilot = mesh(PI1, M.cloth, rig);
      var fuse = mesh(B, M.body, rig, { big: 1 }); mesh(K, M.cloth, rig); mesh(Y, M.body, rig); mesh(L, M.glow, rig); mesh(D, M.dec, rig, { shadow: false }); mesh(W, M.body, rig);
      // the three that count
      function weak(x, y, z, fn) { var p = group(rig, x, y, z), G = new Geo(), m = glowOf(); fn(G, p); mesh(G, m, p); return { p: p, mat: m, r: 1 }; }
      var eng = weak(0, 1.75, -0.85, function (G) { [-1, 1].forEach(function (s) { G.cyl(0.30, 0.30, 0.10, s * 0.78, 0, -0.55, 0xfff27a, { rz: PI / 2, n: 18, k: 3.2 }); G.add(new T.TorusGeometry(0.60, 0.08, 8, 26), mat4(s * 0.80, 0, -0.55, 0, PI / 2), 0xfff27a, 2.8); for (var i = 0; i < 4; i++) G.box(0.05, 0.42, 0.09, s * 0.78, 0, 0.15 + i * 0.2, 0xffb03a, { k: 3 }); }); });
      var trot = group(rig, 0.34, 1.35, -7.5), tb = new Geo(); for (i = 0; i < 4; i++) tb.box(0.05, 2.5, 0.2, 0, 0, 0, 0x2a2430, { rx: i * PI / 4, b: 0.01 }); mesh(tb, M.body, trot);
      var tail = weak(0.42, 1.35, -7.5, function (G) { G.cyl(0.22, 0.22, 0.3, 0, 0, 0, 0xfff27a, { rz: PI / 2, n: 14, k: 3.2 }); G.add(new T.TorusGeometry(1.34, 0.075, 8, 34), mat4(0, 0, 0, 0, PI / 2), 0xfff27a, 2.8); });
      var pod = group(rig, 0, -1.42, 2.2), pb = new Geo(); pb.cyl(0.55, 0.42, 0.7, 0, 0, 0, 0x2a2430, { rx: PI / 2, n: 16 }); mesh(pb, M.body, pod); var lg = new Geo(), lm = glowOf(); lg.cyl(0.47, 0.47, 0.06, 0, 0, 0.36, 0xfff2c8, { rx: PI / 2, n: 18, k: 7 }); lg.add(new T.TorusGeometry(0.62, 0.075, 8, 26), mat4(0, 0, 0.30), 0xfff27a, 2.8); mesh(lg, lm, pod); var light = { p: pod, mat: lm };
      var rot = group(rig, 0, 2.62, -0.4), rb = new Geo(); for (i = 0; i < 4; i++) { rb.box(0.34, 0.06, 6.0, 0, 0, 0, 0x2a2430, { ry: i * PI / 4 + 0.001, b: 0.01 }); } for (i = 0; i < 4; i++) rb.box(0.36, 0.065, 0.3, Math.sin(i * PI / 2) * 5.9, 0, Math.cos(i * PI / 2) * 5.9, 0xffc93c, { ry: i * PI / 2 }); rb.cyl(0.34, 0.34, 0.24, 0, 0, 0, GOLD, { n: 12 });
      rb = new Geo(); for (i = 0; i < 4; i++) { rb.add(bevel(0.36, 0.06, 6.2, 0.01), mat4(Math.sin(i * PI / 2) * 3.2, 0, Math.cos(i * PI / 2) * 3.2, 0, i * PI / 2), 0x2a2430); rb.add(bevel(0.38, 0.07, 0.5, 0.01), mat4(Math.sin(i * PI / 2) * 6.1, 0, Math.cos(i * PI / 2) * 6.1, 0, i * PI / 2), 0xffc93c); } rb.cyl(0.34, 0.34, 0.24, 0, 0, 0, GOLD, { n: 12 }); mesh(rb, M.body, rot, { big: 1 });
      var disc = new T.Mesh(own(new T.CircleGeometry(6.4, 40)), M.blur); disc.rotation.x = -PI / 2; disc.position.y = 0.05; disc.userData.nyMirror = false; rot.add(disc);
      // the ladder, let down when he needs it
      var lad = group(rig, 0, -1.1, 0), lg2 = new Geo(); [-1, 1].forEach(function (s) { lg2.box(0.05, 7, 0.05, s * 0.32, -3.5, 0, 0xd8b070, { b: 0 }); }); for (i = 0; i < 15; i++) lg2.box(0.7, 0.07, 0.09, 0, -0.35 - i * 0.47, 0, 0xffe0a0, { b: 0.01 }); mesh(lg2, M.cloth, lad); lad.visible = false;
      return { g: g, rig: rig, rot: rot, trot: trot, eng: eng, tail: tail, light: light, lad: lad, seat: group(rig, 1.0, -0.62, -0.05), fuse: fuse, pilot: pilot };
    }

    /* ------------------------------------------------------------ the parachute. Its origin is the harness between his shoulders */
    var CLP = [0, 1, 2, 3, 4].map(function (i) { var a = i / 5 * TAU + 0.3; return [Math.sin(a) * 2.5, 3.5 + (i % 2) * 1.15, Math.cos(a) * 2.5]; }), CY = 8.4, CR = 6.2;
    function buildChute(silver) {
      var g = group(), top = group(g, 0, CY, 0), N = 40, H = 9, G = new Geo(), A = silver ? 0xc8d0dc : 0xffbe34, B = silver ? 0x8a94a8 : 0xffe49a, i, j, V = [];
      function pt(i, j) { var a = i / N * TAU, u = j / H, gore = Math.abs(((i / N * 20) % 1) - 0.5) * 2, r = CR * Math.sin(u * PI * 0.5) * (1 - 0.03 * gore * u), y = 3.6 * Math.cos(u * PI * 0.5) - (j === H ? 0.55 * (1 - gore) + 0.1 : 0) - 0.12 * gore; return new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); }
      for (i = 0; i < N; i++) for (j = 0; j < H; j++) { var a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), gl = Math.floor(i / N * 10) % 2; C1.setHex(gl ? A : B); if (j === H - 1) C1.setHex(silver ? 0x5a6478 : 0xc8102a); [[a, d, c], [a, c, b]].forEach(function (t) { V1.copy(t[1]).sub(t[0]).cross(V2.copy(t[2]).sub(t[0])).normalize(); t.forEach(function (p) { G.p.push(p.x, p.y, p.z); G.n.push(V1.x, V1.y, V1.z); G.c.push(C1.r, C1.g, C1.b); G.u.push(0, 0); }); }); }
      mesh(G, M.silk, top, { big: 1 }); var cap = new Geo(); cap.cyl(0.55, 0.8, 0.12, 0, 3.52, 0, silver ? 0x5a6478 : 0xc8102a, { n: 20 }); mesh(cap, M.silk, top);
      function cord(L, x0, y0, z0, x1, y1, z1, w) { var l = Math.hypot(x1 - x0, y1 - y0, z1 - z0); O1.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); O1.lookAt(x1, y1, z1); O1.updateMatrix(); L.add(new T.BoxGeometry(w, w, l), O1.matrix, 0xfff0c8, 1.1); }
      var cl = [], k; for (i = 0; i < 5; i++) {
        var p = CLP[i], L = new Geo(), a0 = Math.atan2(p[0], p[2]); [-0.42, 0, 0.42].forEach(function (d) { cord(L, p[0], p[1] + 0.5, p[2], Math.sin(a0 + d) * CR * 0.98, CY - 0.1, Math.cos(a0 + d) * CR * 0.98, 0.05); }); cord(L, 0, 0.1, 0, p[0], p[1] - 0.5, p[2], 0.07);
        var pl = group(g, p[0], p[1], p[2]), P = new Geo(), R = new Geo(), pm = own(new T.MeshBasicMaterial({ map: ATLAS, vertexColors: true, side: T.DoubleSide, fog: false })), rm = glowOf(); pm.userData.nyGlow = true; k = silver ? 'small' : 'cl' + i; P.card(1.9, 1.07, CELL[k], 0, 0, 0, { k: 1.25 }); [[2.1, 0.09, 0, 0.60], [2.1, 0.09, 0, -0.60], [0.09, 1.2, 1.02, 0], [0.09, 1.2, -1.02, 0]].forEach(function (q) { R.box(q[0], q[1], 0.09, q[2], q[3], 0, 0xfff27a, { k: 3, b: 0.02 }); });
        var pmsh = mesh(P, pm, pl), rmsh = mesh(R, rm, pl), ln = mesh(L, M.glow, g, { dry: 1 }); if (silver) { pl.visible = false; } cl.push({ p: pl, lines: ln, mat: rm, face: pm, x: p[0], y: p[1], z: p[2] }); }
      var sp = group(g, 0, 2.55, 0), sg = new Geo(), sr = new Geo(), smt = own(new T.MeshBasicMaterial({ map: ATLAS, vertexColors: true, side: T.DoubleSide, fog: false })), srm = glowOf(); smt.userData.nyGlow = true; sg.card(1.55, 1.08, CELL.small, 0, 0, 0, { k: 1.2 }); [[1.75, 0.09, 0, 0.60], [1.75, 0.09, 0, -0.60], [0.09, 1.2, 0.86, 0], [0.09, 1.2, -0.86, 0]].forEach(function (q) { sr.box(q[0], q[1], 0.09, q[2], q[3], 0, 0xfff27a, { k: 3, b: 0.02 }); }); mesh(sg, smt, sp); mesh(sr, srm, sp); sp.visible = false;
      // when the clauses have gone, the small print is all that holds him: two short lines to it, and a fan from it to the hem
      var lg = new Geo(); [-1, 1].forEach(function (s) { cord(lg, s * 0.3, 0.05, 0, s * 0.6, 1.95, 0, 0.08); }); for (i = 0; i < 10; i++) { var la = i / 10 * TAU; cord(lg, Math.sin(la) * 0.35, 3.15, Math.cos(la) * 0.35, Math.sin(la) * CR * 0.98, CY - 0.1, Math.cos(la) * CR * 0.98, 0.05); } var last = mesh(lg, M.glow, g, { dry: 1 }); last.visible = false;
      var hn = new Geo(); [-1, 1].forEach(function (s) { hn.box(0.12, 1.15, 0.58, s * 0.3, -0.5, 0, 0xc8102a, { b: 0.02 }); }); hn.box(0.94, 0.12, 0.60, 0, -0.75, 0, 0xc8102a, { b: 0.02 }); mesh(hn, M.cloth, g);
      return { g: g, top: top, cl: cl, last: last, small: { p: sp, mat: srm, face: smt }, hold: group(g, 0, -1.9, 0) };
    }

    /* ------------------------------------------------------------ fire, smoke, sparks: one instanced billboard. Colours over 1 bloom. a 0 adds light, a 1 covers */
    var FX = null, FXN = TOUCH ? 420 : 900;
    function fxInit() {
      var g = own(new T.InstancedBufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      var P = new T.InstancedBufferAttribute(new Float32Array(FXN * 4), 4), C = new T.InstancedBufferAttribute(new Float32Array(FXN * 4), 4), V = new T.InstancedBufferAttribute(new Float32Array(FXN * 4), 4); [P, C, V].forEach(function (a) { a.setUsage(T.DynamicDrawUsage); }); g.setAttribute('aP', P); g.setAttribute('aC', C); g.setAttribute('aV', V); g.instanceCount = 0;
      var m = own(new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        // aP: place, size. aC: colour, cover. aV: which way a spark is drawn out, and its kind: 0 smoke (+ turn / 10), 1 light, 2 spark
        vertexShader: 'attribute vec4 aP,aC,aV;varying vec4 vC;varying vec2 vU;varying float vK;void main(){vU=position.xy;vC=aC;vK=floor(aV.w);vec4 p=viewMatrix*vec4(aP.xyz,1.);if(vK>1.5){vec3 d=(viewMatrix*vec4(aV.xyz,0.)).xyz;vec2 s=normalize(vec2(-d.y,d.x)+1e-4);p.xyz+=d*position.y+vec3(s*position.x*aP.w,0.);}else{float r=fract(aV.w)*62.8;vec2 q=vec2(position.x*cos(r)-position.y*sin(r),position.x*sin(r)+position.y*cos(r));p.xy+=q*aP.w;}gl_Position=projectionMatrix*p;}',
        fragmentShader: 'varying vec4 vC;varying vec2 vU;varying float vK;void main(){float r=length(vU),a;if(vK>1.5)a=(1.-vU.x*vU.x)*(1.-vU.y*vU.y);else if(vK>.5){a=max(0.,1.-r);a*=a;}else{float n=sin(vU.x*5.+vU.y*2.)*sin(vU.y*6.-vU.x*3.);a=smoothstep(1.,.25,r+.13*n);}if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,vC.a*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      var k = new T.Mesh(g, m); k.frustumCulled = false; k.renderOrder = 8; k.name = 'nybFx'; k.userData.nyMirror = false; scene.add(k); FX = { m: k, g: g, P: P, C: C, V: V, live: [], pool: [] };
    }
    function col(h, k) { C1.setHex(h); return [C1.r * k, C1.g * k, C1.b * k]; }
    var FIRE = [col(0xfff0a0, 3.4), col(0xffb02a, 3), col(0xff6a14, 2.4)], SMOKE = [col(0x5a4660, 1), col(0x6a4c58, 1), col(0x443650, 1)], SPARK = [col(0xfff2b0, 5), col(0xffc040, 4.5)], WHITEH = [col(0xffffff, 1.6)], GOLDH = [col(0xffd24a, 3)], WATER = [col(0xa8c8ff, 0.8), col(0xe0ecff, 1.0)], DUST = [col(0x8a7090, 0.8), col(0xa88a90, 0.8)];
    // kind 0 smoke, 1 light, 2 spark
    function fx(kind, c, x, y, z, vx, vy, vz, life, s0, s1, g, drag, a) {
      if (!FX) return; var p = FX.live.length >= FXN ? FX.live.shift() : FX.pool.pop() || {}; p.k = kind; p.c = c; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.life = life; p.s0 = s0; p.s1 = s1; p.g = g || 0; p.d = drag || 0; p.a = a === undefined ? 1 : a; p.r = Math.random() * 0.0999; FX.live.push(p);
    }
    function burst(kind, cs, x, y, z, n, spd, up, life, s0, s1, g, drag, a) { for (var i = 0; i < n; i++) { var b = rand(0, TAU), s = rand(0.3, 1) * spd; fx(kind, cs[i % cs.length], x, y, z, Math.cos(b) * s, rand(0.25, 1) * up, Math.sin(b) * s, life * rand(0.6, 1), s0, s1, g, drag, a); } }
    function fxStep(h) {
      if (!FX) return; var L = FX.live, P = FX.P.array, C = FX.C.array, V = FX.V.array, i, p, n = 0, w = 0, k, f, j, q;
      for (i = 0; i < L.length; i++) {
        p = L[i]; p.t += h; if (p.t >= p.life) { if (FX.pool.length < FXN) FX.pool.push(p); continue; } L[w++] = p; if (h > 0) { f = Math.max(0, 1 - p.d * h); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (p.y < 0.08 && p.g > 0) { p.y = 0.08; p.vy = Math.abs(p.vy) * 0.35; p.vx *= 0.7; p.vz *= 0.7; } }
        k = p.t / p.life; j = n * 4; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = p.k === 0 ? lerp(p.s0, p.s1, Math.sqrt(k)) : lerp(p.s0, p.s1, k); q = p.k === 0 ? Math.min(1, k * 7) * (1 - k) * p.a : (1 - k) * p.a; C[j] = p.c[0] * q; C[j + 1] = p.c[1] * q; C[j + 2] = p.c[2] * q; C[j + 3] = p.k === 0 ? q : 0; f = 0.035; V[j] = p.vx * f; V[j + 1] = p.vy * f; V[j + 2] = p.vz * f; V[j + 3] = p.k + p.r; n++;
      }
      L.length = w; FX.g.instanceCount = n; FX.m.visible = n > 0; FX.P.needsUpdate = FX.C.needsUpdate = FX.V.needsUpdate = true;
    }
    function boom(x, y, z, s) { burst(0, SMOKE, x, y, z, Math.round(9 * s), 4 * s, 5 * s, 1.6, 0.6 * s, 2.3 * s, -0.6, 1.6, 0.5); burst(1, FIRE, x, y, z, Math.round(16 * s), 6 * s, 8 * s, 0.8, 2.0 * s, 0.5 * s, 1, 2); burst(2, SPARK, x, y, z, Math.round(16 * s), 15 * s, 13 * s, 0.8, 0.07, 0.03, 20, 0.6); }
    function blaze(p, h, s) { if (h <= 0) return; var n = 34 * h * s; while (n > Math.random()) { n--; fx(1, FIRE[Math.floor(rand(0, 3))], p.x + rand(-0.5, 0.5) * s, p.y + rand(-0.2, 0.3), p.z + rand(-0.5, 0.5) * s, rand(-0.6, 0.6), rand(2, 4.5), rand(-0.6, 0.6), rand(0.3, 0.7), 0.75 * s, 0.15 * s, 0, 0.5, 0.65); if (Math.random() < 0.45) fx(0, SMOKE[0], p.x + rand(-0.4, 0.4) * s, p.y + 0.9 * s, p.z + rand(-0.4, 0.4) * s, rand(-0.7, 0.7), rand(2.5, 4), rand(-0.7, 0.7), rand(1.2, 2.2), 0.5 * s, 1.9 * s, 0, 0.3, 0.42); } }

    /* ------------------------------------------------------------ paper in the air: strips and confetti, one instanced mesh */
    var SH = null, SHN = TOUCH ? 160 : 420, PAPER = [0xfff6e6, 0xffffff, 0xffe9b0, 0xffd24a, 0xf4d8e8];
    function sheetInit() { var g = own(new T.PlaneGeometry(1, 1)), m = own(new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, fog: true })), k = new T.InstancedMesh(g, m, SHN), i; k.frustumCulled = false; k.name = 'nybSheets'; k.userData.nyMirror = false; k.instanceMatrix.setUsage(T.DynamicDrawUsage); for (i = 0; i < SHN; i++) { k.setColorAt(i, C1.setHex(PAPER[i % 5])); k.setMatrixAt(i, ZERO); } scene.add(k); SH = { m: k, l: [], n: 0 }; for (i = 0; i < SHN; i++) SH.l.push({ on: false }); }
    var ZERO = new T.Matrix4().makeScale(0, 0, 0);
    // how big loose paper may be drawn: a sheet right before the lens would be the whole picture, for a frame, and white
    function lens(p, a) { return clamp((Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z) - a) / 1.2, 0, 1); }
    function sheet(x, y, z, vx, vy, vz, w, l, life) { if (!SH) return; var p = SH.l[SH.n = (SH.n + 1) % SHN]; p.on = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.w = w; p.l = l; p.t = life || 4; p.a = rand(0, TAU); p.b = rand(0, TAU); p.s = rand(2, 7); }
    function strips(x, y, z, n, spd, up) { for (var i = 0; i < n; i++) { var a = rand(0, TAU), s = rand(0.2, 1) * spd; sheet(x, y, z, Math.cos(a) * s, rand(0.3, 1) * up, Math.sin(a) * s, rand(0.05, 0.11), rand(0.3, 0.75), rand(2, 4)); } }
    function pages(x, y, z, n, spd, up) { for (var i = 0; i < n; i++) { var a = rand(0, TAU), s = rand(0.2, 1) * spd; sheet(x, y, z, Math.cos(a) * s, rand(0.3, 1) * up, Math.sin(a) * s, 0.42, 0.56, rand(2.2, 4)); } }
    function sheetStep(h) { if (!SH) return; var i, p, any = false, wx = WIND.k * 9; for (i = 0; i < SHN; i++) { p = SH.l[i]; if (!p.on) continue; any = true; p.t -= h; if (p.t <= 0) { p.on = false; SH.m.setMatrixAt(i, ZERO); continue; } if (p.y > 0.1) { p.vx *= 1 - 1.6 * h; p.vz *= 1 - 1.6 * h; p.vy = Math.max(p.vy - 9 * h, -1.7); p.x += (p.vx + Math.sin(p.a) * 0.6 + WIND.x * wx) * h; p.y += p.vy * h; p.z += (p.vz + Math.cos(p.a) * 0.6 + WIND.z * wx) * h; p.a += p.s * h; p.b += p.s * 0.7 * h; } else { p.y = 0.1; p.b = PI / 2; } var f = Math.min(1, p.t * 2) * lens(p, 1.6); E1.set(p.b, p.a, 0); M1.compose(V1.set(p.x, p.y, p.z), Q1.setFromEuler(E1), V2.set(p.w * f, p.l * f, 1)); SH.m.setMatrixAt(i, M1); } SH.m.visible = any; if (any) SH.m.instanceMatrix.needsUpdate = true; }

    /* ------------------------------------------------------------ pieces of car */
    var CH = null, CHN = 60;
    function chunkInit() { var k = new T.InstancedMesh(own(bevel(1, 1, 1, 0.12).clone()), own(new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x0c0a12 })), CHN), i, c = [WHITE, 0x2a2430, GOLD, WHITE, 0x5a0c28]; k.frustumCulled = false; k.castShadow = true; k.name = 'nybChunks'; k.instanceMatrix.setUsage(T.DynamicDrawUsage); CH = { m: k, l: [], n: 0 }; for (i = 0; i < CHN; i++) { k.setColorAt(i, C1.setHex(c[i % 5])); k.setMatrixAt(i, ZERO); CH.l.push({ on: false }); } scene.add(k); }
    function chunks(x, y, z, n, spd, up) { while (n--) { var p = CH.l[CH.n = (CH.n + 1) % CHN], a = rand(0, TAU), s = rand(0.3, 1) * spd; p.on = true; p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = rand(0.4, 1) * up; p.sx = rand(0.15, 0.7); p.sy = rand(0.08, 0.2); p.sz = rand(0.2, 0.9); p.a = rand(0, 6); p.b = rand(0, 6); p.w = rand(-9, 9); p.t = 7; } }
    function chunkStep(h) { var i, p, any = false; for (i = 0; i < CHN; i++) { p = CH.l[i]; if (!p.on) continue; any = true; p.t -= h; if (p.t <= 0) { p.on = false; CH.m.setMatrixAt(i, ZERO); continue; } if (p.y > 0.12 || p.vy > 0) { p.vy -= 22 * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.a += p.w * h; p.b += p.w * 0.6 * h; if (p.y < 0.12) { p.y = 0.12; if (p.vy < -5) p.vy *= -0.3; else { p.vy = 0; p.a = 0; } p.vx *= 0.5; p.vz *= 0.5; p.w *= 0.4; } } E1.set(p.a, p.b, 0); var f = Math.min(1, p.t); M1.compose(V1.set(p.x, p.y, p.z), Q1.setFromEuler(E1), V2.set(p.sx * f, p.sy * f, p.sz * f)); CH.m.setMatrixAt(i, M1); } CH.m.visible = any; if (any) CH.m.instanceMatrix.needsUpdate = true; }

    /* ------------------------------------------------------------ what he throws: one instanced mesh a kind. White or yellow, with a dark edge */
    var FL = {}, KN = { book: 10, ticket: 32, env: 14, bale: 14, cone: 10, coin: 48, bar: 12, pot: 12 };
    function flockInit() {
      function make(n, G, m, shadow) { var k = new T.InstancedMesh(G.build(), m, KN[n]); k.frustumCulled = false; k.castShadow = !!shadow; k.name = 'nyb_' + n; k.instanceMatrix.setUsage(T.DynamicDrawUsage); if (m.userData.nyGlow) k.userData.nyGlow = true; for (var i = 0; i < KN[n]; i++) k.setMatrixAt(i, ZERO); scene.add(k); FL[n] = k; }
      var g = new Geo(); g.box(1.12, 1.44, 0.30, 0, 0, 0, 0x2a0c3a, { b: 0.03 }); g.box(1.04, 1.36, 0.34, 0.06, 0, 0, 0xfff6e0, { b: 0.01, k: 1.1 }); g.card(1.0, 1.3, CELL.book, 0, 0, 0.18, { k: 1.25 }); g.card(1.0, 1.3, CELL.book, 0, 0, -0.18, { ry: PI, k: 1.25 }); make('book', g, M.card, 1);
      g = new Geo(); g.box(1.24, 0.78, 0.04, 0, 0, 0, 0x120a18, { b: 0 }); g.card(1.12, 0.66, CELL.ticket, 0, 0, 0.03, { k: 1.5 }); g.card(1.12, 0.66, CELL.ticket, 0, 0, -0.03, { ry: PI, k: 1.5 }); make('ticket', g, M.card);
      g = new Geo(); g.box(1.32, 0.86, 0.05, 0, 0, 0, 0x2a0610, { b: 0 }); g.card(1.2, 0.75, CELL.env, 0, 0, 0.035, { k: 1.5 }); g.card(1.2, 0.75, CELL.env, 0, 0, -0.035, { ry: PI, k: 1.5 }); make('env', g, M.card);
      g = new Geo(); g.box(1.5, 1.2, 1.5, 0, 0, 0, 0xfff4d8, { k: 1.05, b: 0.12 }); [-0.42, 0.42].forEach(function (x) { g.box(0.14, 1.26, 1.56, x, 0, 0, 0x2a0c3a, { b: 0 }); }); for (var i = 0; i < 34; i++) { var a = rand(0, TAU), b = rand(-1, 1); g.box(0.05, rand(0.3, 0.6), 0.02, Math.cos(a) * 0.8, b * 0.6, Math.sin(a) * 0.8, i % 3 ? 0xffffff : 0xffe07a, { b: 0, rx: rand(-1, 1), rz: rand(-1, 1), k: 1.2 }); } make('bale', g, M.card, 1);
      g = new Geo(); g.box(1.0, 0.08, 1.0, 0, 0.04, 0, 0x120a18); g.cyl(0.10, 0.38, 1.15, 0, 0.62, 0, 0xff6a1a, { n: 14, k: 1.4 }); g.cyl(0.215, 0.285, 0.26, 0, 0.66, 0, 0xffffff, { n: 14, k: 1.6 }); make('cone', g, M.card, 1);
      g = new Geo(); g.cyl(0.46, 0.46, 0.10, 0, 0, 0, 0x3a1c04, { n: 18, rx: PI / 2 }); g.cyl(0.38, 0.38, 0.14, 0, 0, 0, 0xffd24a, { n: 18, rx: PI / 2, k: 2.4 }); g.box(0.09, 0.42, 0.16, 0, 0, 0, 0x6a3a08, { b: 0 }); make('coin', g, M.card);
      g = new Geo(); g.box(1.36, 3.0, 0.22, 0, 1.55, 0, 0x050308, { b: 0.02 }); [[0, 3.03, 1.42, 0.08], [0, 0.08, 1.42, 0.08]].forEach(function (q) { g.box(q[2], q[3], 0.28, q[0], q[1], 0, 0xffffff, { k: 2, b: 0 }); }); [-1, 1].forEach(function (s) { g.box(0.08, 3.0, 0.28, s * 0.68, 1.55, 0, 0xffffff, { k: 2, b: 0 }); }); make('bar', g, M.card, 1);
      g = new Geo(); g.cyl(0.62, 0.42, 0.8, 0, 0, 0, 0xe8743a, { n: 14, k: 1.1 }); g.cyl(0.70, 0.70, 0.18, 0, 0.40, 0, 0xffffff, { n: 14, k: 1.2 }); for (i = 0; i < 9; i++) g.box(0.24, 1.0, 0.06, Math.cos(i * 0.7) * 0.28, 0.95, Math.sin(i * 0.7) * 0.28, i % 2 ? 0x5fd86a : 0xb8f08a, { b: 0, rx: Math.sin(i * 0.7) * 0.6, rz: -Math.cos(i * 0.7) * 0.6, k: 1.1 }); make('pot', g, M.card, 1);
      // rings on the ground: a thick edge and a disc that fills
      var R = own(new T.RingGeometry(0.84, 1, 44)), D = own(new T.CircleGeometry(1, 36)); [['ring', R, 40], ['thin', own(new T.RingGeometry(0.955, 1, 64)), 7], ['disc', D, 24]].forEach(function (q) { q[1].rotateX(-PI / 2); var k = new T.InstancedMesh(q[1], M.mark, q[2]), i; k.frustumCulled = false; k.renderOrder = 3; k.name = 'nyb_' + q[0]; k.userData.nyMirror = false; k.userData.nyGlow = true; k.instanceMatrix.setUsage(T.DynamicDrawUsage); for (i = 0; i < q[2]; i++) { k.setMatrixAt(i, ZERO); k.setColorAt(i, C1.setHex(0xff4a1a)); } scene.add(k); FL[q[0]] = k; });
      // a lane: two edges and arrows, 30 m, laid from its beginning
      var p = [], I = []; function quad(a, b, c, d) { var n = p.length / 3; [a, b, c, d].forEach(function (v) { p.push(v[0], 0, v[1]); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } for (i = 0; i < 10; i++) { var z = i * 3; [-1, 1].forEach(function (s) { quad([s * 1.45, z], [s * 1.45, z + 2.6], [s * 1.1, z + 2.6], [s * 1.1, z]); quad([0, z + 1.9], [0, z + 1.2], [s * 0.85, z + 0.3], [s * 0.85, z + 1.0]); }); } var lg = own(new T.BufferGeometry()); lg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); lg.setIndex(I);
      LANE = [0, 1, 2].map(function () { var m = own(M.mark.clone()); m.color.setHex(0xff4a1a).multiplyScalar(2); m.userData.nyGlow = true; var k = new T.Mesh(lg, m); k.position.y = 0.15; k.frustumCulled = false; k.renderOrder = 3; k.visible = false; k.userData.nyMirror = false; k.userData.nyGlow = true; k.name = 'nybLane'; scene.add(k); return k; });
      // a band of words that runs out along the ground: red tape, and him
      BAND = []; ['tape', 'talk'].forEach(function (n) { var P = [], N = [], U = [], CC = [], c = CELL[n], N0 = 64, i, j, k = 1.35, B; for (i = 0; i < N0; i++) { var a0 = i / N0 * TAU, a1 = (i + 1) / N0 * TAU, u0 = (i % 8) / 8, u1 = u0 + 0.125; [[a0, 0, u0], [a1, 0, u1], [a1, 1, u1], [a0, 0, u0], [a1, 1, u1], [a0, 1, u0]].forEach(function (v) { P.push(Math.sin(v[0]), v[1], Math.cos(v[0])); N.push(Math.sin(v[0]), 0, Math.cos(v[0])); U.push(lerp(c[0], c[2], v[2]), lerp(c[1], c[3], v[1])); CC.push(k, k, k); }); } B = own(new T.BufferGeometry()); B.setAttribute('position', new T.Float32BufferAttribute(P, 3)); B.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); B.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); B.setAttribute('color', new T.Float32BufferAttribute(CC, 3)); for (j = 0; j < 3; j++) { var m = new T.Mesh(B, M.card); m.frustumCulled = false; m.visible = false; m.userData.nyGlow = true; m.name = 'nybBand'; scene.add(m); BAND.push({ m: m, k: n, on: false }); } });
    }
    var LANE = [], BAND = [], SHOT = [], MARK = [], WIND = { x: 0, z: 0, k: 0 };
    function mark(x, z, r, dur) { var m = { x: x, z: z, r: r, t: 0, dur: dur }; MARK.push(m); return m; }
    function hurtAt(x, y, z, r, ry) { if (phase !== 'fight') return false; var p = api.player.position; if (Math.hypot(x - p.x, z - p.z) < r && Math.abs(y - (p.y + 1.3)) < ry) return hurt(); return false; }
    function hurt() { if (TOUCH && total - (F.hurtAt === undefined ? -9 : F.hurtAt) < 2.4) return true;   // thumbs need a moment to get out of the way of the next one
      F.touched++; F.hurtAt = total; var did = guard(function () { return api.hurt(1); }), out = guard(function () { return api.isOver(); }); if (out) aside(); if (did && !out && gate('taunt', 6) && phase === 'fight') speech(TAUNT[Math.floor(Math.random() * TAUNT.length)]); return true; }
    // REJECTED! stops everything where it stands, and a black bar half a metre before his eyes would be all he sees: those near him go
    function aside() { var p = api.player.position, m = FL.bar; SHOT.forEach(function (s) { if (s.k !== 'bar' || Math.hypot(s.x - p.x, s.z - p.z) > 6) return; s.gone = true; if (m && s.slot !== undefined && s.slot < KN.bar) { m.setMatrixAt(s.slot, ZERO); m.instanceMatrix.needsUpdate = true; } }); }
    // thrown high, onto a mark, in dur seconds
    function lob(kind, from, tx, tz, r, dur) { var g = 15, s = { k: kind, x: from.x, y: from.y, z: from.z, t: 0, dur: dur, r: r, m: mark(tx, tz, r, dur), sp: rand(-4, 4), a: rand(0, 6), lie: 0 }; s.vx = (tx - from.x) / dur; s.vz = (tz - from.z) / dur; s.vy = (0.6 - from.y + 0.5 * g * dur * dur) / dur; s.g = g; SHOT.push(s); if (gate('toss', 0.1)) play('nyb.toss', at(from, 26, { gain: 0.8 })); }
    // thrown straight; r: how near it has to come. wall: it stops at houses
    function dart(kind, x, y, z, dx, dy, dz, v, r, life) { SHOT.push({ k: kind, x: x, y: y, z: z, vx: dx * v, vy: dy * v, vz: dz * v, t: 0, r: r, life: life || 4, a: Math.atan2(dx, dz), fly: 1, sp: rand(6, 11), g: 0 }); }
    function solid(x, y, z) { try { return api.solid ? api.solid(x, y, z) : api.collide(x, z, 0.05); } catch (e) { return false; } }
    function shotStep(h) {
      var cnt = {}, i, w = 0, s, k, m, live = phase === 'fight', p = api.player.position; for (k in KN) cnt[k] = 0;
      for (i = 0; i < SHOT.length; i++) {
        s = SHOT[i]; s.t += h; var dead = false, sc = 1;
        if (s.lie) { s.lie -= h; sc = Math.min(1, s.lie * 3) * lens(s, 2); if (s.lie <= 0) dead = true; }
        else if (s.fly) {
          s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; if (s.t > s.life) dead = true; if (s.k === 'bar') { sc = Math.min(1, s.t * 3, (s.life - s.t) * 3); if (live && Math.abs((p.x - s.x) * s.nx + (p.z - s.z) * s.nz) < 0.55 && Math.abs((p.x - s.x) * s.nz - (p.z - s.z) * s.nx) < 0.95) { hurt(); if (s.gone) dead = true; } if (s.gone) dead = true; }
          else if (s.k === 'cone') { s.y = 0.05 + 0.25 * Math.abs(Math.sin(s.t * 7)); if (live && Math.hypot(p.x - s.x, p.z - s.z) < s.r && p.y < 0.85) { hurt(); dead = true; } else if (s.t > 0.5 && solid(s.x, 0.6, s.z)) dead = true; }
          else { if (live && Math.hypot(p.x - s.x, p.z - s.z) < s.r && Math.abs(s.y - (p.y + 1.35)) < 1.15) { hurt(); dead = true; } else if (s.y < 0.15 || (s.y < 13 && s.t > 0.35 && solid(s.x, s.y, s.z))) { dead = true; } if (dead && Math.random() < 0.7) { if (s.k === 'coin') burst(2, GOLDH, s.x, s.y, s.z, 4, 4, 5, 0.4, 0.05, 0.02, 14); else pages(s.x, s.y, s.z, 2, 2, 3); } }
        } else {
          s.vy -= s.g * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
          if (s.t >= s.dur) { s.x = s.m.x; s.z = s.m.z; s.y = 0.35; s.lie = 0.9; s.m.t = s.m.dur; if (live) hurtAt(s.x, 1.2, s.z, s.r * 0.95, 1.6); burst(0, DUST, s.x, 0.3, s.z, 5, 5, 1.6, 0.7, 0.4, 1.3, 0, 2.5, 0.5); burst(2, SPARK, s.x, 0.3, s.z, 5, 7, 6, 0.4, 0.05, 0.02, 16); if (s.k === 'bale') strips(s.x, 0.6, s.z, 7, 6, 8); else if (s.k === 'book') pages(s.x, 0.6, s.z, 3, 5, 7); if (gate('land', 0.07)) play(s.k === 'bale' ? 'nyb.bale' : s.k === 'pot' ? 'nyb.pot' : 'nyb.book', at(s, 18)); if (Math.hypot(s.x - p.x, s.z - p.z) < 6) shake(0.08, 0.2); }
        }
        if (dead) continue; SHOT[w++] = s; k = s.slot = cnt[s.k]++; m = FL[s.k]; if (k >= KN[s.k]) continue;
        if (s.k === 'bar') E1.set(0, Math.atan2(s.nx, s.nz), 0, 'YXZ'); else if (s.k === 'cone') E1.set(0.5 * Math.sin(s.t * 14), s.a, s.t * 9, 'YXZ'); else if (s.lie) E1.set(PI / 2, s.a, 0, 'YXZ'); else if (s.fly) { if (s.k === 'coin') E1.set(0, s.a + s.t * s.sp, 0, 'YXZ'); else E1.set(0.15 * Math.sin(s.t * 13), s.a, 0.35 * Math.sin(s.t * s.sp), 'YXZ'); } else E1.set(s.t * s.sp, s.a, s.t * s.sp * 0.6, 'YXZ');
        if (s.k === 'cone') { M1.compose(V1.set(s.x, s.y + 0.4, s.z), Q1.setFromEuler(E1), V2.set(1, 1, 1)); } else M1.compose(V1.set(s.x, s.y + (s.k === 'bar' ? -(1 - sc) * 3 : 0), s.z), Q1.setFromEuler(E1), s.k === 'bar' ? V2.set(1, 1, 1) : V2.set(sc, sc, sc)); m.setMatrixAt(k, M1);
      }
      SHOT.length = w; for (k in KN) { m = FL[k]; var c = Math.min(cnt[k], KN[k]); m.count = Math.max(1, c); m.visible = c > 0; if (c) m.instanceMatrix.needsUpdate = true; }
    }
    var MC = [col(0xff4a1a, 1.6), col(0xff7a2a, 2.4)];
    function markStep(h) {
      var i, w = 0, m, n = 0, d = 0, e = 0, R = FL.ring, D = FL.disc, E = FL.thin; function put(M, i, x, y, z, r, c, k) { M1.makeScale(r, 1, r); M1.setPosition(x, y, z); M.setMatrixAt(i, M1); M.setColorAt(i, C1.setRGB(c[0] * k, c[1] * k, c[2] * k)); }
      for (i = 0; i < MARK.length; i++) { m = MARK[i]; m.t += h; if (m.t >= m.dur) continue; MARK[w++] = m; var k = m.t / m.dur, a = Math.min(1, m.t * 8); if (n < 34) put(R, n++, m.x, 0.15, m.z, m.r, MC[k > 0.72 ? 1 : 0], a * 0.9); if (d < 24) put(D, d++, m.x, 0.14, m.z, m.r * 0.84 * k, MC[0], a * 0.30); } MARK.length = w;
      for (i = 0; i < BAND.length; i++) { var b = BAND[i]; if (b.on && e < 7) put(E, e++, b.x, 0.13, b.z, b.r, MC[1], 0.7 * b.a); }
      if (LIT.ring > 0 && n < 40) put(R, n++, LIT.x, 0.16, LIT.z, LIT.r, MC[LIT.lock ? 1 : 0], LIT.ring);
      R.count = Math.max(1, n); D.count = Math.max(1, d); R.visible = n > 0; D.visible = d > 0; E.count = Math.max(1, e); E.visible = e > 0; if (e) E.instanceMatrix.needsUpdate = E.instanceColor.needsUpdate = true; if (n) { R.instanceMatrix.needsUpdate = R.instanceColor.needsUpdate = true; } if (d) { D.instanceMatrix.needsUpdate = D.instanceColor.needsUpdate = true; }
    }
    function band(kind, x, z, v, max) { for (var i = 0; i < BAND.length; i++) { var b = BAND[i]; if (b.k === kind && !b.on) { b.on = true; b.x = x; b.z = z; b.r = 1.4; b.v = v; b.max = max; b.a = 1; b.hit = false; return b; } } }
    function bandStep(h) {
      var p = api.player.position; BAND.forEach(function (b) {
        b.m.visible = b.on; if (!b.on) return; b.r += b.v * h; b.a = clamp((b.max - b.r) / 4, 0, 1); if (b.r >= b.max) { b.on = b.m.visible = false; return; }
        b.m.position.set(b.x, 0.14, b.z); b.m.rotation.y = b.r * 0.05; b.m.scale.set(b.r, 0.62 * b.a + 0.01, b.r); var d = Math.hypot(p.x - b.x, p.z - b.z); if (phase === 'fight' && !b.hit && b.a > 0.4 && Math.abs(d - b.r) < 0.42 && p.y < 0.62) { b.hit = true; hurt(); }
      });
    }
    function lane(i, x, z, dx, dz, len, k) { var m = LANE[i]; if (!m) return; if (!(k > 0)) { m.visible = false; return; } m.visible = true; m.position.set(x, 0.15 + i * 0.004, z); m.rotation.y = Math.atan2(dx, dz); m.geometry.setDrawRange(0, 1e9); m.scale.set(1, 1, len / 30); m.material.opacity = k; }
    function clearShots() { SHOT.length = MARK.length = 0; BAND.forEach(function (b) { b.on = false; b.m.visible = false; }); LANE.forEach(function (m) { m.visible = false; }); LIT.ring = 0; WIND.k = 0; if (FL.ring) { shotStep(0); markStep(0); } }
    var LIT = { x: 0, z: 0, r: 2.6, ring: 0, lock: 0 };

    /* ------------------------------------------------------------ sound: the kit's own group, near things louder. Loops are fed every frame and follow the music button */
    // levels set against his music, from a whole fight played again (test/boss.mjs mix): the loops sit 13 to 19 dB under it, what warns and what breaks stands 3 dB clearer
    var K = null, gates = {}, loops = {}, LOUD = { 'nyb.car': 2, 'nyb.rim': 2, 'nyb.rotor': 2.8, 'nyb.wind': 3, 'nyb.fire': 1.4 };
    function kit() { if (!K && window.FPSFX) { try { K = window.FPSFX.kit(api.audio()); } catch (e) { K = null; } } return K; }
    function play(n, o) { var k = kit(); if (!k) return null; o = o || {}; o.group = 'boss'; if (HALF[n]) o.rate = 0.5 * (o.rate || 1); if (!LOUD[n] && /^nyb\./.test(n)) o.gain = (o.gain === undefined ? 1 : o.gain) * 1.4; try { return k.play(n, o); } catch (e) { return null; } }
    function gate(n, s) { if (gates[n] !== undefined && total - gates[n] < s) return false; gates[n] = total; return true; }
    function at(p, ref, o) { o = o || {}; o.pos = { x: p.x, y: p.y, z: p.z }; o.listener = camera; o.ref = ref || 20; o.floor = o.floor === undefined ? 0.25 : o.floor; return o; }
    function loop(n, p, ref, k, semi) {
      k *= LOUD[n] || 1;
      var L = loops[n], want = k > 0.02 && !!guard(function () { return api.musicWanted ? api.musicWanted() : true; }); if (!want) { if (L) { L.h.stop(0.25); loops[n] = null; } return; }
      if (!L || !L.h.playing || !L.h.playing()) { var h = play(n, at(p, ref, { ttl: 0.35, gain: k })); if (!h || !h.ok) return; L = loops[n] = { h: h, k: k, s: 0 }; }
      L.h.feed(); L.h.place({ x: p.x, y: p.y, z: p.z }, camera); if (Math.abs(L.k - k) > 0.06 * (LOUD[n] || 1)) { L.h.fade(k, 0.2); L.k = k; } if (semi !== undefined && Math.abs(L.s - semi) > 0.3) { L.h.pitch(semi, 0.2); L.s = semi; }
    }
    function tune(f, a, b) { try { return window.Riff && Riff[f] ? Riff[f](a, b) || 0 : 0; } catch (e) { return 0; } }
    function track() { var n = MQ ? 'nyboss2' : 'nyboss'; try { if (window.Riff && Riff.has && Riff.has(n)) return n; } catch (e) {} return MQ ? 'magician' : 'boss'; }
    var musicOn = false; function music(n) { musicOn = n !== 'silence'; say('music', n); }
    function stinger(n, b) { if (!say('stinger', n) && b) say('stinger', b); }

    /* ------------------------------------------------------------ on the screen */
    var dom = {}, D3 = FONTS.deco, SF = FONTS.serif, GLOW = 'text-shadow:0 0 .5em rgba(20,4,30,.95),0 .06em .12em #000';
    var CSS = [
      '.nyb{position:absolute;inset:0;z-index:5;pointer-events:none;color:' + INK + ';font:400 14px/1.3 ' + SF + '}.nyb *{box-sizing:border-box}',
      '.nyb-hp{position:absolute;left:50%;bottom:1.1em;transform:translateX(-50%);width:min(66%,50em);padding:.55em 1em .5em;background:rgba(16,5,24,.58);opacity:0;transition:opacity .7s}.nyb-hp.is-on{opacity:1}',
      '.nyb-hp__r{display:flex;justify-content:space-between;align-items:baseline;gap:1em;margin-bottom:.35em;' + GLOW + '}.nyb-hp__r b{font:700 1.18em/1 ' + D3 + ';letter-spacing:.2em;text-transform:uppercase}.nyb-hp__r i{font-size:1.02em;color:#ffd98a}',
      '.nyb-hp__b{display:flex;gap:.45em}.nyb-hp__c{flex:1;min-width:0;transition:opacity .4s}.nyb-hp__c u{display:block;position:relative;height:.72em;background:rgba(16,5,24,.82);border:.1em solid rgba(251,241,228,.85);box-shadow:0 0 .7em rgba(12,2,20,.9);text-decoration:none}',
      '.nyb-hp__c u s{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#fff9b0,#ffc62e);transition:width .12s}.nyb-hp__c em{display:block;margin-top:.28em;font:700 .74em/1 ' + D3 + ';letter-spacing:.12em;text-align:center;white-space:nowrap;overflow:hidden;' + GLOW + '}',
      '.nyb-hp__c.is-hit u s{background:#fff}.nyb-hp__c.is-dead{opacity:.42}.nyb-hp__c.is-dead em{text-decoration:line-through}.nyb-hp__c.is-shut u{border-color:rgba(251,241,228,.4)}.nyb-hp__c.is-shut u s{background:#6a5a78}.nyb-hp__c.is-shut em{opacity:.6}',
      '.nyb-cap{position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:96%;top:max(5.6em,6.3rem);padding:.5em 3.4em .6em;text-align:center;background:linear-gradient(90deg,rgba(16,5,24,0),rgba(16,5,24,.66) 16%,rgba(16,5,24,.66) 84%,rgba(16,5,24,0));' + GLOW + '}.nyb-cap b{display:block;font:700 1.75em/1.1 ' + D3 + ';letter-spacing:.16em;text-transform:uppercase}.nyb-cap i{display:block;margin-top:.15em;font-size:1.24em;color:#ffe07a}',
      '.nyb-sub{position:absolute;left:50%;bottom:5.4em;transform:translateX(-50%);max-width:min(84%,44em);width:max-content;padding:.45em 1em .5em;background:linear-gradient(90deg,rgba(16,5,24,0),rgba(16,5,24,.74) 9%,rgba(16,5,24,.74) 91%,rgba(16,5,24,0));text-align:center;font-size:1.22em;line-height:1.3;text-wrap:balance}.nyb-sub b{display:block;font:700 .62em/1.2 ' + D3 + ';letter-spacing:.2em;color:#ffc65a;text-transform:uppercase}',
      '.nyb-ind{position:absolute;display:flex;align-items:center;gap:.5em;transform:translate(-50%,-50%);padding:.3em .7em;background:rgba(16,5,24,.8);border:.1em solid #ffc65a;font:700 .9em/1 ' + D3 + ';letter-spacing:.14em;color:#ffd98a;white-space:nowrap}.nyb-ind i{width:0;height:0;border-left:.42em solid transparent;border-right:.42em solid transparent;border-bottom:.7em solid #ffc65a}',
      '.nyb-bar{position:absolute;left:0;right:0;height:9%;background:#0c0610;transition:transform .45s cubic-bezier(.2,.7,.3,1)}.nyb-bar--t{top:0;transform:translateY(-101%)}.nyb-bar--b{bottom:0;transform:translateY(101%)}.nyb.is-wide .nyb-bar{transform:none}.nyb.is-wide .nyb-hp,.nyb.is-wide .nyb-ind{display:none}.nyb.is-wide .nyb-sub{bottom:calc(9% + 1em)}.nyb.is-wide .nyb-cap{top:calc(9% + 1em)}',
      '.nyb-skip{position:absolute;right:1.2em;bottom:.7em;font-size:.95em;font-style:italic;color:rgba(251,241,228,.6)}',
      '.nyb-warn{position:absolute;left:0;right:0;bottom:0;height:34%;opacity:0;transition:opacity .14s;background:radial-gradient(70% 100% at 50% 100%,rgba(255,84,26,.62),rgba(255,84,26,.24) 48%,rgba(255,84,26,0) 100%)}.nyb-warn.is-on{opacity:1}.nyb-warn b{position:absolute;left:50%;transform:translateX(-50%);bottom:8.2em;white-space:nowrap;padding:.22em 1.1em .26em 1.32em;background:linear-gradient(90deg,rgba(16,5,24,0),rgba(16,5,24,.7) 18%,rgba(16,5,24,.7) 82%,rgba(16,5,24,0));font:700 1.7em/1 ' + D3 + ';letter-spacing:.22em;color:#fff3b0;' + GLOW + '}.nyb-warn.is-hot b{color:#ff8a4a}.nyb.is-wide .nyb-warn{display:none}',
      // the card
      '.nyb-card{position:absolute;inset:0;cursor:pointer;pointer-events:auto;background:radial-gradient(120% 90% at 50% 108%,#d8406a 0,#7a1c66 34%,#2a0f4c 68%,#12082c 100%);transition:opacity .5s,background-color .5s;overflow:hidden}.nyb-card.is-live{background:linear-gradient(90deg,rgba(16,5,32,.90) 0,rgba(16,5,32,.80) 38%,rgba(16,5,32,.16) 66%,rgba(16,5,32,.05) 100%)}.nyb-card.is-off{opacity:0}.nyb-card canvas{position:absolute;left:0;top:0;width:58%;height:100%}',
      '.nyb-tab{position:absolute;left:5.2%;width:43%;top:40%;font-size:1.18em}.nyb-tab h4{margin:0 0 .5em;font:italic 400 1.02em/1.3 ' + SF + ';color:#ffd9b0}.nyb-tab h4 b{font:700 .92em/1 ' + D3 + ';letter-spacing:.14em;color:' + INK + '}.nyb-tab table{width:100%;border-collapse:collapse;border-top:.12em solid ' + INK + ';border-bottom:.12em solid ' + INK + '}.nyb-tab td{padding:.24em 0;vertical-align:baseline;color:' + INK + '}.nyb-tab td+td{text-align:right;white-space:nowrap;color:#ffe07a}.nyb-tab tr{opacity:0;transition:opacity .25s}.nyb-tab tr.is-on{opacity:1}.nyb-tab p{margin:.5em 0 0;font-size:.84em;font-style:italic;color:rgba(251,241,228,.75)}',
      '.nyb-end{position:absolute;left:0;right:0;bottom:10%;padding:1em 0 1.6em;text-align:center;opacity:0;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(16,6,38,.82),rgba(16,6,38,.6) 55%,rgba(16,6,38,0))}.nyb-end canvas{display:block;width:100%;height:14em}.nyb-end p{margin:.1em auto 0;font-size:1.35em;width:max-content;max-width:90%;padding:.3em 1.6em .4em;background:linear-gradient(90deg,rgba(16,5,24,0),rgba(16,5,24,.66) 14%,rgba(16,5,24,.66) 86%,rgba(16,5,24,0));' + GLOW + '}',
      '.quest.qb-on .q-hurt{background:radial-gradient(ellipse at center,rgba(255,40,30,0) 38%,rgba(230,20,30,.42) 76%,rgba(200,0,20,.72) 100%)}',
      '.quest.qb-cine .q-pad,.quest.qb-cine .q-act,.quest.qb-cine .q-hud,.quest.qb-cine .q-cross{display:none!important}.quest.qb-on.is-over .nyb{display:none}',
      '@media (hover:none),(max-width:700px){.nyb-hp{bottom:auto;top:calc(var(--h,4.2em) + .7em);width:92%}.nyb:not(.is-wide) .nyb-hp__r{display:none}.nyb-hp__c u{height:.55em}.nyb-hp__c em{font-size:max(.66em,8px);letter-spacing:.02em}.nyb-cap{top:calc(var(--h,4.2em) + 3.3em);padding:.25em 1.6em .3em}.nyb-cap b{font-size:1.05em;letter-spacing:.09em}.nyb-cap i{font-size:1.02em;margin-left:.6em}.nyb:not(.is-wide) .nyb-cap b,.nyb:not(.is-wide) .nyb-cap i{display:inline}.nyb-sub{bottom:auto;top:calc(var(--h,4.2em) + 3.3em);font-size:.95em;padding:.2em 1em .25em}.nyb-sub b{font-size:max(.62em,8px)}.nyb.has-cap:not(.is-wide) .nyb-sub{visibility:hidden}.nyb-warn b{bottom:auto;top:-1.2em;font-size:1.5em}.nyb.is-wide .nyb-sub{top:auto}.nyb-skip{display:none}.nyb-end p{max-width:80%;text-wrap:balance}.quest.qb-on .q-hud .q-pill{font-size:.4rem;padding:.3rem .45rem;white-space:nowrap}.quest.qb-on .q-hits [data-hud]{font-size:.55rem;letter-spacing:0}.quest.qb-on .q-toast{top:5.7rem;left:auto;right:.6rem;transform:none;max-width:52%;font-size:.42rem;line-height:1.5;padding:.35rem .5rem}}',
      '@media (max-width:700px) and (orientation:portrait){.nyb-tab{top:38%;width:66%;left:4.5%;font-size:1em}.nyb-tab h4{font-size:.98em;letter-spacing:-.015em;white-space:nowrap}.nyb-tab td{padding:.19em 0;white-space:nowrap;letter-spacing:-.01em}.nyb-card.is-live{background:linear-gradient(90deg,rgba(16,5,32,.92) 0,rgba(16,5,32,.84) 62%,rgba(16,5,32,.22) 84%,rgba(16,5,32,.05) 100%)}.nyb-card canvas{width:78%}}'
    ].join('\n');
    function rootClass(n, on) { guard(function () { api.root.classList.toggle(n, !!on); }); }
    function el(cls, html, into) { var e = document.createElement('div'); e.className = cls; if (html) e.innerHTML = html; (into || dom.root).appendChild(e); return e; }
    function rm(n) { var e = dom[n]; if (e && e.parentNode) e.parentNode.removeChild(e); dom[n] = null; }
    function openDom() { if (dom.root) return; dom.style = document.createElement('style'); dom.style.textContent = CSS; document.head.appendChild(dom.style); dom.root = document.createElement('div'); dom.root.className = 'nyb'; api.view.appendChild(dom.root); dom.warn = el('nyb-warn', '<b></b>'); el('nyb-bar nyb-bar--t'); el('nyb-bar nyb-bar--b'); dom.w = 0; fit(); }
    function fit() { var w = api.view.clientWidth || 900, h = api.view.clientHeight || 500; guard(under); if (dom.w === w + 'x' + h) return; dom.w = w + 'x' + h; dom.root.style.fontSize = clamp(Math.min(w / 74, h / 41), 8.6, 24).toFixed(2) + 'px'; if (dom.sign) dom.sign(); }
    // on a small screen his bar goes under the game's own box, whose text may be one line or two
    function under() { var p = api.root.querySelector && api.root.querySelector('.q-hud .q-pill'); if (!p || !p.getBoundingClientRect || !dom.root.getBoundingClientRect) return; var d = p.getBoundingClientRect().bottom - dom.root.getBoundingClientRect().top; if (d > 8 && Math.abs(d - (dom.hud || 0)) > 1) { dom.hud = d; dom.root.style.setProperty('--h', Math.round(d) + 'px'); } }
    function closeDom() { ['hp', 'cap', 'sub', 'ind', 'card', 'end', 'skip', 'warn', 'style', 'root'].forEach(rm); if (dom.dying) clearTimeout(dom.dying); dom.dying = null; dom.sign = null; dom.cells = null; dom.live = false; dom.capT = 0; dom.hud = 0; subT = 0; dom.what = ''; subs.length = 0; }
    function wide(on) { if (dom.root) dom.root.classList.toggle('is-wide', !!on); rootClass('qb-cine', on); if (on && !dom.skip && !TOUCH) dom.skip = el('nyb-skip', 'F: get on with it'); if (!on) rm('skip'); }
    function caption(a, b, secs) { if (!dom.cap) dom.cap = el('nyb-cap'); dom.cap.innerHTML = '<b>' + esc(a) + '</b>' + (b ? '<i>' + esc(b) + '</i>' : ''); dom.cap.style.opacity = '1'; dom.capT = secs || 2.6; if (dom.root) dom.root.classList.add('has-cap'); }
    // what he says: a line at a time, with the game's own voice under it
    var subs = [], subT = 0, blip = 0, voiceNow = VOICE; function speech(text, secs, who, v) { subs.length = 0; subs.push({ t: text, s: secs || clamp(1.3 + text.length * 0.052, 2.2, 5.5), w: who || NAME, v: v || VOICE }); subT = 0; }
    function subStep(h) {
      if (dom.capT > 0) { dom.capT -= h; if (dom.capT <= 0) { rm('cap'); if (dom.root) dom.root.classList.remove('has-cap'); } else if (dom.cap && dom.capT < 0.4) dom.cap.style.opacity = String(dom.capT / 0.4); }
      if (subs.length) { var q = subs.shift(); rm('sub'); dom.sub = el('nyb-sub', '<b>' + esc(q.w) + '</b>' + esc(q.t)); subT = q.s; blip = Math.min(20, Math.round(q.t.length / 3.4)); dom.bt = 0; voiceNow = q.v; dom.txt = q.t.replace(/[^a-z]/gi, ''); if (MAN && q.w === NAME) MAN.talk = Math.min(q.s, 0.35 + q.t.length * 0.045); }
      if (subT > 0) { subT -= h; if (subT <= 0) rm('sub'); if (blip > 0 && (dom.bt -= h) <= 0) { dom.bt = 0.075; blip--; if (!CALM || blip % 2) guard(function () { api.speak(voiceNow, dom.txt.charAt((blip * 3) % (dom.txt.length || 1)) || 'a'); }); } }
    }
    function warnStep(w) { var hot = !!w && F.mode === 'light' && !!LIT.lock && !LIT.fired; if (!dom.warn || dom.what === w && dom.hot === hot) return; dom.what = w; dom.hot = hot; if (w) dom.warn.firstChild.textContent = w; dom.warn.classList.toggle('is-on', !!w); dom.warn.classList.toggle('is-hot', hot); }      // hot: the light has stopped hunting and is about to burn
    function sumHp(list, f) { var n = 0; list.forEach(function (t) { n += t[f]; }); return n; }
    function showHp() {
      rm('hp'); if (!dom.root) return; dom.hp = el('nyb-hp', '<div class="nyb-hp__r"><b>' + NAME + '</b><i></i></div><div class="nyb-hp__b">' + WEAK.map(function (t) { return '<div class="nyb-hp__c" style="flex-grow:' + (t.key === 'engine' || t.key === 'small' ? 1.7 : 1) + '"><u><s></s></u><em>' + t.label + '</em></div>'; }).join('') + '</div>');
      dom.cells = dom.hp.querySelectorAll('.nyb-hp__c'); dom.note = dom.hp.querySelector('.nyb-hp__r i'); dom.hpKey = ''; drawHp(); var e = dom.hp; setTimeout(function () { e.classList.add('is-on'); }, 30);
    }
    function drawHp() { if (!dom.hp) return; var key = WEAK.map(function (t) { return t.hp + (t.shut ? 's' : '') + (t.flash > 0 ? 'f' : ''); }).join(); if (key === dom.hpKey) return; dom.hpKey = key; WEAK.forEach(function (t, i) { var c = dom.cells[i]; if (!c) return; c.querySelector('s').style.width = (100 * t.hp / t.max).toFixed(1) + '%'; c.className = 'nyb-hp__c' + (t.hp <= 0 ? ' is-dead' : t.shut ? ' is-shut' : t.flash > 0 ? ' is-hit' : ''); }); }
    function note(s) { if (dom.note) dom.note.textContent = s; }
    function indStep() {
      var o = phase !== 'fight' ? null : F.ph === 1 ? CAR.g : F.ph === 2 ? HE.g : CHU.g; if (!o) { if (dom.ind) rm('ind'); return; }
      V1.copy(o.position); V1.y += F.ph === 3 ? 1 : 1.2; V1.project(camera); var beh = V1.z > 1, x = beh ? -V1.x : V1.x, y = beh ? -V1.y : V1.y; if (!beh && Math.abs(x) < 0.95 && Math.abs(y) < 0.95) { if (dom.ind) rm('ind'); return; }
      if (!dom.ind) dom.ind = el('nyb-ind', '<i></i><span>' + ['', 'MOTORCADE', 'HELICOPTER', 'PARACHUTE'][F.ph] + '</span>'); var dx = x, dy = -y, m = Math.max(Math.abs(dx) / 0.42, Math.abs(dy) / 0.26) || 1; dom.ind.style.left = (50 + dx / m * 100).toFixed(1) + '%'; dom.ind.style.top = Math.max(dom.capT > 0 ? TOUCH ? 38 : 33 : 0, 50 + dy / m * 100).toFixed(1) + '%'; dom.ind.firstChild.style.transform = 'rotate(' + Math.round(Math.atan2(dx, -dy) * 180 / PI) + 'deg)';
    }

    /* ------------------------------------------------------------ the card: Table 1 */
    var ROWS = [['Age, years', '61 (self-reported)'], ['Salary, relative to yours', '9.4 (rising)'], ['Strategic plans launched, n', '7'], ['Strategic plans finished, n (%)', '0 (0.0)'], ['Pro-vice-chancellors, n', '4 (one interim)'], ['Papers since 1998, n', '1 (a foreword)'], ['Lost to follow-up', 'all of his accountability']];
    function openCard() {
      rm('card'); dom.card = el('nyb-card', '<canvas></canvas><div class="nyb-tab"><h4><b>TABLE 1.</b> Baseline characteristics of the Vice-Chancellor (n = 1)</h4><table>' + ROWS.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table><p>Mean (SD) unless he states otherwise. He states otherwise.</p></div>');
      dom.rows = dom.card.querySelectorAll('tr'); dom.shown = 0; var cv = dom.card.querySelector('canvas'), tab = dom.card.querySelector('.nyb-tab'); dom.sign = function () { guard(function () { var e = neonSign(cv, ['THE', 'VICE-', 'CHANCELLOR'], TOUCH ? 0.80 : 0.82, 0.085, 0.082); tab.style.top = (100 * e + 5.5).toFixed(1) + '%'; }); }; dom.sign();
    }
    function cardStep(T) { if (!dom.card) return; var n = Math.floor((T - 1.1) / 0.42) + 1; while (dom.shown < n && dom.shown < dom.rows.length) { dom.rows[dom.shown++].classList.add('is-on'); play('nyb.stamp', { gain: 0.6, gate: 0 }); } }
    function closeCard() { var c = dom.card; if (!c) return; dom.sign = null; c.classList.add('is-off'); c.style.pointerEvents = 'none'; dom.dying = setTimeout(function () { dom.dying = null; rm('card'); }, 520); }

    /* ------------------------------------------------------------ the cast, and everything that can be hit */
    var MAN = null, INT = null, CAR = null, BK = [], HE = null, CHU = null, CH2 = null, built = false, WEAK = [], F = null, phase = '', pT = 0, total = 0, maxHp = 100;
    function build() {
      if (built) return; built = true; drawAtlas(); materials(); fxInit(); sheetInit(); chunkInit(); flockInit(); seeInit();
      CAR = buildCar(); CAR.g.rotation.order = 'YXZ'; MAN = buildMan(false); BK = [0, 1, 2, 3].map(function (i) { var b = buildRider(i); b.g.rotation.order = 'YXZ'; return b; }); HE = buildHeli(); HE.g.rotation.order = 'YXZ'; CHU = buildChute(false); CHU.g.rotation.order = 'YXZ'; if (MQ) { CH2 = buildChute(true); INT = buildMan(true); CH2.hold.add(INT.g); }
      path(); ALL = [CAR.g, HE.g, CHU.g, MAN.g].concat(BK.map(function (b) { return b.g; })); if (CH2) ALL.push(CH2.g); ALL.forEach(function (g) { scene.add(g); }); [FX.m, SH.m, CH.m, SEE.m].concat(LANE).concat(BAND.map(function (b) { return b.m; })).concat(Object.keys(FL).map(function (k) { return FL[k]; })).forEach(function (m) { ALL.push(m); });
    }
    var ALL = [];
    function dropModels() { ALL.forEach(function (g) { if (g.parent) g.parent.remove(g); if (g.isInstancedMesh && g.dispose) guard(function () { g.dispose(); }); }); if (MAN && MAN.g.parent) MAN.g.parent.remove(MAN.g); res.forEach(function (r) { guard(function () { r.dispose(); }); }); res = []; for (var k in BEV) { BEV[k].dispose(); delete BEV[k]; } ALL = []; MAN = INT = CAR = HE = CHU = CH2 = FX = SH = CH = SEE = null; BK = []; FL = {}; LANE = []; BAND = []; M = {}; PLN = null; CELL = {}; ATLAS = null; built = false; WEAK = []; }
    // (with two thumbs one cannot aim and shoot at once: fewer hits are asked there)
    function weak(key, label, hp, r, node, mats, o) { o = o || {}; hp = Math.max(1, Math.round(hp * maxHp / 100 * (MQ ? 1.2 : 1) * (TOUCH ? (MQ ? 0.5 : 0.7) : 1))); return { key: key, label: label, hp: hp, max: hp, r: r * (TOUCH ? 1.45 : 1), node: node, mats: mats, flash: 0, shut: !!o.shut, i: o.i || 0, show: o.show || [], p: new T.Vector3() }; }
    function targets(n) {
      if (n === 1) { WEAK = CAR.wheels.map(function (w, i) { return weak('tyre', 'TYRE', 9, 0.86, w.p, [w.mat], { i: i, show: [w.ring] }); }); WEAK.push(weak('engine', 'ENGINE', 24, 1.15, CAR.eng, [CAR.engMat], { shut: true })); }
      if (n === 2) WEAK = [weak('eng', 'ENGINE', 26, 1.45, HE.eng.p, [HE.eng.mat]), weak('tail', 'TAIL ROTOR', 26, 1.5, HE.tail.p, [HE.tail.mat]), weak('light', 'SEARCHLIGHT', 26, 1.25, HE.light.p, [HE.light.mat])];
      if (n === 3) { WEAK = CHU.cl.map(function (c, i) { return weak('clause', ['NOTICE', 'PENSION', 'HOUSE', 'CAR', 'BLAME'][i], 15, 1.08, c.p, [c.mat, c.face], { i: i }); }); WEAK.push(weak('small', 'SMALL PRINT', 26, 0.98, CHU.small.p, [CHU.small.mat, CHU.small.face], { shut: true })); }
      WEAK.forEach(function (t) { t.mats.forEach(function (m) { m.color.setRGB(1, 1, 1); }); }); showHp();
    }
    function weakStep(h) {
      var i, t, k = 1 + 0.28 * Math.sin(total * 5.2); for (i = 0; i < WEAK.length; i++) { t = WEAK[i]; t.node.getWorldPosition(t.p); if (t.flash > 0) t.flash -= h; var e = t.hp <= 0 ? 0.12 : t.shut ? 0.25 : t.flash > 0 ? 2.1 : k; if (t.e !== e) { t.e = e; t.mats[0].color.setRGB(e, e, e); if (t.mats[1]) { e = t.flash > 0 ? 1.7 : 1; t.mats[1].color.setRGB(e, e, e); } } } drawHp();
    }
    // a palm's crown stops no shot, but it hides what there is to shoot at: then the target's ring shows faintly through the leaves, and never through a wall
    var SEE = null;
    function seeInit() { var m = own(M.mark.clone()), k; m.depthTest = false; m.userData.nyGlow = true; k = new T.InstancedMesh(own(new T.RingGeometry(0.84, 1, 40)), m, 3); k.frustumCulled = false; k.renderOrder = 7; k.name = 'nybSee'; k.userData.nyMirror = false; k.userData.nyGlow = true; k.instanceMatrix.setUsage(T.DynamicDrawUsage); for (var i = 0; i < 3; i++) { k.setMatrixAt(i, ZERO); k.setColorAt(i, C1.setHex(0xfff27a)); } scene.add(k); SEE = { m: k, k: [0, 0, 0], on: [0, 0, 0], t: 0 }; }
    function leaves(p) {
      var e = camera.position, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, L = Math.hypot(dx, dy, dz) || 1, P = city && city.palms || [], hit = false, i, q, u; for (i = 0; i < P.length && !hit; i++) { q = P[i]; u = clamp(((q[0] - e.x) * dx + (q[2] - 0.5 - e.y) * dy + (q[1] - e.z) * dz) / (L * L), 0, 1); hit = u < 1 && Math.hypot(e.x + dx * u - q[0], e.y + dy * u - q[2] + 0.5, e.z + dz * u - q[1]) < q[3]; }
      for (u = 1; hit && u < L - 2; u += 1) if (solid(e.x + dx * u / L, e.y + dy * u / L, e.z + dz * u / L)) hit = false; return hit;
    }
    function seeStep(h) {
      if (!SEE) return; var n = 0, on = phase === 'fight' && F.ph === 2, look = (SEE.t -= h) <= 0; if (look) SEE.t = 0.1;
      if (on) WEAK.forEach(function (t, i) { if (look) SEE.on[i] = t.hp > 0 && leaves(t.p) ? 1 : 0; var k = SEE.k[i] += (SEE.on[i] - SEE.k[i]) * Math.min(1, h * 6); if (k < 0.03 || t.hp <= 0) return; M1.compose(t.p, camera.quaternion, V2.setScalar(t.r / (TOUCH ? 1.45 : 1) * 0.8)); SEE.m.setMatrixAt(n, M1); C1.setHex(0xfff27a).multiplyScalar(0.5 * k); SEE.m.setColorAt(n++, C1); });
      SEE.m.count = Math.max(1, n); SEE.m.visible = n > 0; if (n) SEE.m.instanceMatrix.needsUpdate = SEE.m.instanceColor.needsUpdate = true;
    }
    function left(key) { var n = 0; WEAK.forEach(function (t) { if (t.key === key && t.hp > 0) n++; }); return n; }

    /* ------------------------------------------------------------ round the square: a rounded rectangle on the crown of the roads */
    var PATH = [], PL = 0, SPOTS = [];
    function path() {
      var x0 = -23.5, x1 = 26, z = 10, r = 6, p = [], i, a; [[x1 - r, z - r, 0], [x0 + r, z - r, 1], [x0 + r, -z + r, 2], [x1 - r, -z + r, 3]].forEach(function (c) { for (i = 0; i <= 10; i++) { a = (c[2] + i / 10) * PI / 2; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } }); PATH = []; PL = 0;
      for (i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length], l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); if (l < 0.01) continue; PATH.push({ x: mx(p[i][0]), z: p[i][1], s: PL, l: l, dx: mx(q[0] - p[i][0]) / l, dz: (q[1] - p[i][1]) / l }); PL += l; }
      SPOTS = []; for (i = 0; i < PL; i += 0.5) { var c = pathAt(i, {}), ok = true; for (a = 0; a < 16 && ok; a++) if (api.collide(c.x + Math.cos(a * PI / 8) * 4.5, c.z + Math.sin(a * PI / 8) * 4.5, 0.5) || api.collide(c.x + Math.cos(a * PI / 8) * 3, c.z + Math.sin(a * PI / 8) * 3, 0.5)) ok = false; if (ok) SPOTS.push(i); }
    }
    function wrap(s) { return ((s % PL) + PL) % PL; }
    function pathAt(s, o) { s = wrap(s); var a = 0, b = PATH.length - 1, m; while (a < b) { m = (a + b + 1) >> 1; if (PATH[m].s <= s) a = m; else b = m - 1; } var q = PATH[a]; o.x = q.x + q.dx * (s - q.s); o.z = q.z + q.dz * (s - q.s); o.dx = q.dx; o.dz = q.dz; return o; }
    function nearest(x, z) { var b = 0, bd = 1e9, i, d; for (i = 0; i < PL; i += 1) { pathAt(i, PO); d = Math.hypot(PO.x - x, PO.z - z); if (d < bd) { bd = d; b = i; } } NEAR = bd; return b; }
    var PO = {}, PO2 = {}, NEAR = 0;
    function short(a) { a = wrap(a); return a > PL / 2 ? a - PL : a; }

    /* ------------------------------------------------------------ 1: the motorcade */
    function motorInit(s0) { CAR.s = s0; CAR.dir = 1; CAR.v = 0; CAR.turnT = -1; CAR.cool = 3; CAR.ram = 0; CAR.horn = 0; CAR.open = 0; CAR.shakeA = 0; CAR.dead = 0; CAR.eng.visible = false; CAR.eng.position.y = 0.94; CAR.bon.rotation.set(0, 0, 0); CAR.bon.visible = CAR.driver.visible = true; CAR.rig.rotation.set(0, 0, 0); CAR.rig.position.set(0, 0, 0); CAR.wheels.forEach(function (w) { w.tyre.visible = w.ring.visible = true; w.p.position.y = WR; w.hub.scale.setScalar(1); }); CAR.g.visible = true; pathAt(s0, PO); CAR.yaw = Math.atan2(PO.dx, PO.dz); BK.forEach(function (b, i) { b.off = i < 2 ? 9.5 : -9.5; b.lat = i % 2 ? 0.95 : -0.95; b.s = wrap(s0 + b.off); b.dir = 1; b.hp = b.max = Math.max(1, Math.round(3 * maxHp / 100)); b.st = 'escort'; b.g.visible = true; b.g.rotation.set(0, 0, 0); b.g.scale.setScalar(1); b.ring.visible = true; b.mat.color.setRGB(1, 1, 1); b.flash = 0; b.lean = 0; }); seat(); }
    function seat() { if (MAN.rig.parent !== MAN.g) MAN.g.add(MAN.rig); CAR.rig.add(MAN.g); MAN.g.position.set(0, 1.49, -2.05); MAN.g.rotation.set(0, 0, 0); MAN.g.scale.setScalar(1); MAN.pose = 'wave'; MAN.g.visible = true; MAN.look = 0; MAN.nod = 0; MAN.mega.visible = false; }
    function carStep(h, live) {
      var p = api.player.position, dead = 4 - left('tyre'), v = (dead > 3 ? 5.2 : 8.4 - dead * 0.5) * (MQ ? 1.18 : 1) * (F.touch ? 0.9 : 1), i, d; CAR.cool -= h;
      // somebody is standing in the road
      var inWay = 0; if (live && CAR.turnT < 0 && dead < 4) for (d = 5; d < 21; d += 2) { pathAt(CAR.s + CAR.dir * d, PO); if (Math.hypot(PO.x - p.x, PO.z - p.z) < 1.9) { inWay = d; break; } }
      if (inWay) { if (CAR.ram <= 0 && gate('horn', 3.2)) { play('nyb.horn', at(CAR.g.position, 24)); if (gate('road', 12)) caption('HE DOES NOT BRAKE', 'get off the road', 2); } CAR.ram = 0.7; } else CAR.ram -= h; if (CAR.ram > 0) v *= 1.45;
      if (CAR.turnT >= 0) {
        CAR.turnT += h; var k = clamp(CAR.turnT / 1.5, 0, 1); CAR.v = lerp(CAR.v0, -CAR.v0 * 0.6, smooth(k)); CAR.s += CAR.v * h; pathAt(CAR.s, PO); CAR.yaw = CAR.yaw0 + CAR.td * PI * smooth(k); CAR.rig.rotation.z = -CAR.td * 0.07 * Math.sin(k * PI); if (k < 0.8) for (i = 2; i < 4; i++) { wheelPos(i, V3); fx(0, DUST[0], V3.x, 0.3, V3.z, rand(-1, 1), rand(0.4, 1.2), rand(-1, 1), 0.9, 0.5, 1.7, 0, 1, 0.45); }
        if (k >= 1) { CAR.turnT = -1; CAR.dir = -CAR.dir; CAR.cool = 3.5; }
      } else { CAR.v += (v * CAR.dir - CAR.v) * Math.min(1, h * 2.2); CAR.s += CAR.v * h; pathAt(CAR.s, PO); var want = Math.atan2(PO.dx * CAR.dir, PO.dz * CAR.dir), wob = dead > 3 ? 0.05 * Math.sin(total * 7) : 0; CAR.yaw += turn(want, CAR.yaw) * Math.min(1, h * 9); CAR.rig.rotation.z += (clamp(turn(want, CAR.yaw), -0.5, 0.5) * 0.12 + wob * 0.4 - CAR.rig.rotation.z) * Math.min(1, h * 6);
        // he shows you the side you have not finished
        if (live && CAR.cool <= 0 && dead > 1 && dead < 4) { var sd = Math.sign((p.x - CAR.g.position.x) * Math.cos(CAR.yaw) - (p.z - CAR.g.position.z) * Math.sin(CAR.yaw)), a = 0; CAR.wheels.forEach(function (w, i) { if (Math.sign(w.x) === sd && WEAK[i].hp > 0) a++; }); if (!a && SPOTS.some(function (s) { return Math.abs(short(CAR.s - s)) < 0.4; })) { CAR.turnT = 0; CAR.v0 = CAR.v; CAR.yaw0 = CAR.yaw; CAR.td = (p.x - PO.x) * Math.cos(CAR.yaw) - (p.z - PO.z) * Math.sin(CAR.yaw) > 0 ? 1 : -1; play('nyb.skid', at(CAR.g.position, 22)); } }
      }
      CAR.s = wrap(CAR.s); CAR.g.position.set(PO.x, 0, PO.z); CAR.g.rotation.y = CAR.yaw; CAR.rig.position.y = 0.025 * Math.sin(total * 9) - (dead > 0 ? 0.05 * dead : 0); CAR.rig.rotation.x = 0.008 * Math.sin(total * 6.3) + (CAR.v * CAR.dir > 0 ? 0 : 0.02);
      CAR.wheels.forEach(function (w, i) { w.spin.rotation.x += CAR.v * CAR.dir / WR * h; if (WEAK[i] && F.ph === 1 && WEAK[i].hp <= 0) { w.p.position.y = WR * 0.62; if (h > 0 && Math.random() < 0.7 && Math.abs(CAR.v) > 2) { wheelPos(i, V3); var sx = -Math.sin(CAR.yaw) * CAR.dir, sz = -Math.cos(CAR.yaw) * CAR.dir; fx(2, SPARK[i % 2], V3.x, 0.1, V3.z, sx * rand(3, 9) + rand(-2, 2), rand(1, 5), sz * rand(3, 9) + rand(-2, 2), rand(0.2, 0.5), 0.05, 0.02, 14); } } });
      if (CAR.open > 0) { CAR.open = Math.min(1, CAR.open + h * 2.6); CAR.eng.position.y = 0.94 + 0.48 * smooth(CAR.open); CAR.bon.rotation.x = -1.12 * (1 - Math.pow(1 - CAR.open, 3)) + 0.04 * Math.sin(total * 21); if (Math.random() < h * 20) { CAR.eng.getWorldPosition(V3); fx(0, SMOKE[1], V3.x, V3.y + 0.5, V3.z, rand(-0.6, 0.6), rand(1.6, 3), rand(-0.6, 0.6), 1.3, 0.4, 1.5, 0, 0.4, 0.4); } }
      // and what it does to whoever is there
      if (live) { var lx = (p.x - CAR.g.position.x) * Math.cos(CAR.yaw) - (p.z - CAR.g.position.z) * Math.sin(CAR.yaw), lz = (p.x - CAR.g.position.x) * Math.sin(CAR.yaw) + (p.z - CAR.g.position.z) * Math.cos(CAR.yaw); if (Math.abs(lx) < 1.72 && Math.abs(lz) < 4.5 && p.y < 1.5) { hurt(); shove(p, Math.cos(CAR.yaw) * (lx < 0 ? -1 : 1), -Math.sin(CAR.yaw) * (lx < 0 ? -1 : 1), 2.3 - Math.abs(lx)); } }
      LN.car = CAR.ram > 0 && live ? 0.35 + 0.2 * Math.sin(total * 13) : 0; pathAt(CAR.s + CAR.dir * 4.5, PO2); lane(0, PO2.x, PO2.z, PO2.dx * CAR.dir, PO2.dz * CAR.dir, 17, LN.car);
      bikeStep(h, live); carLight(1);
      loop('nyb.rim', CAR.g.position, 16, dead > 0 ? 0.5 + 0.1 * dead : 0); loop('nyb.car', CAR.g.position, 18, 0.9, clamp((Math.abs(CAR.v) - 8) * 0.6, -4, 5));
    }
    var LN = { car: 0 };
    function wheelPos(i, o) { var w = CAR.wheels[i], c = Math.cos(CAR.yaw), s = Math.sin(CAR.yaw); return o.set(CAR.g.position.x + w.x * c + w.z * s, WR, CAR.g.position.z - w.x * s + w.z * c); }
    function shove(p, dx, dz, d) { if (d <= 0) return; for (var i = 0; i < 4; i++) { var x = p.x + dx * d / 4, z = p.z + dz * d / 4; if (api.collide(x, z, 0.5)) { x = p.x - dz * d / 4; z = p.z + dx * d / 4; if (api.collide(x, z, 0.5)) return; } p.x = x; p.z = z; } }
    function bikeStep(h, live) {
      var p = api.player.position; BK.forEach(function (b, i) {
        if (!b.g.visible) return; if (b.flash > 0) b.flash -= h; var e = b.flash > 0 ? 2 : 1 + 0.25 * Math.sin(total * 5.2 + i); b.mat.color.setRGB(e, e, e); var g = b.g.position;
        if (b.st === 'dead') { b.t += h; b.v *= 1 - 1.6 * h; g.x += b.dx * b.v * h; g.z += b.dz * b.v * h; if (api.collide(g.x, g.z, 0.8)) b.v = 0; g.y = Math.max(0.25, 1.4 * Math.sin(Math.min(1, b.t / 0.5) * PI)) * Math.min(1, b.t * 5); b.g.rotation.set(0, b.yaw + b.t * 5 * Math.min(1, b.v / 4), 1.35 * Math.min(1, b.t * 3)); if (b.v > 1) fx(2, SPARK[0], g.x, 0.15, g.z, rand(-3, 3), rand(1, 4), rand(-3, 3), 0.4, 0.05, 0.02, 14); if (b.t > 3.4) { b.g.scale.setScalar(clamp(1 - (b.t - 3.4) * 2, 0.001, 1)); if (b.t > 3.9) b.g.visible = false; } return; }
        if (b.st === 'aim') { b.t += h; var dx = p.x - g.x, dz = p.z - g.z, l = Math.hypot(dx, dz) || 1; if (b.t < 0.7) { b.dx = dx / l; b.dz = dz / l; b.len = Math.min(32, l + laneFar(p.x, p.z, b.dx, b.dz)); } b.yaw += turn(Math.atan2(b.dx, b.dz), b.yaw) * Math.min(1, h * 8); b.g.rotation.set(-0.12 * Math.sin(Math.min(1, b.t) * PI), b.yaw, 0); lane(1, g.x, g.z, b.dx, b.dz, b.len, 0.3 + 0.2 * Math.sin(total * (b.t < 0.7 ? 9 : 22))); if (Math.random() < h * 26) fx(0, DUST[0], g.x - b.dx, 0.3, g.z - b.dz, -b.dx * 3, 0.8, -b.dz * 3, 0.8, 0.4, 1.4, 0, 1, 0.45); if (b.t > (MQ ? 0.9 : 1.1)) { b.st = 'dash'; b.gone = 0; } return; }
        if (b.st === 'dash') { var v = (MQ ? 23 : 20) * h; g.x += b.dx * v; g.z += b.dz * v; b.gone += v; b.g.rotation.set(0, b.yaw, 0); lane(1, g.x, g.z, b.dx, b.dz, Math.max(1, b.len - b.gone), 0.3); if (live && Math.hypot(p.x - g.x, p.z - g.z) < 1.25 && p.y < 1.4) hurt(); if (b.gone >= b.len) { b.st = 'escort'; lane(1, 0, 0, 0, 1, 1, 0); b.s = nearest(g.x, g.z); b.join = 1; b.jx = g.x; b.jz = g.z; play('nyb.skid', at(g, 14, { gain: 0.4, pitch: 5 })); } return; }
        // in the line: he keeps his distance along the road
        var want = CAR.s + b.off, d = short(want - b.s), v2 = CAR.v + clamp(d * 1.8, -9, 9); b.s = wrap(b.s + v2 * h); pathAt(b.s, PO2); var dir = v2 < 0 ? -1 : 1, yw = Math.atan2(PO2.dx * dir, PO2.dz * dir), ty = turn(yw, b.yaw === undefined ? yw : b.yaw); b.yaw = b.yaw === undefined ? yw : b.yaw + ty * Math.min(1, h * 7); b.lean += (clamp(ty, -0.6, 0.6) * -0.9 - b.lean) * Math.min(1, h * 6); var x = PO2.x + PO2.dz * b.lat, z = PO2.z - PO2.dx * b.lat; if (b.join > 0) { b.join -= h * 1.1; var j = smooth(b.join); x = lerp(x, b.jx + (x - b.jx) * 0.2, j); z = lerp(z, b.jz + (z - b.jz) * 0.2, j); } g.set(x, 0, z); b.g.rotation.set(0, b.yaw, b.lean); if (live && Math.hypot(p.x - g.x, p.z - g.z) < 1.15 && p.y < 1.4) { hurt(); shove(p, (p.x - g.x) || 0.5, p.z - g.z, 0.8); }
      });
    }
    // how much further the lane goes: to the road on the far side, or as far as there is room
    function laneFar(x, z, dx, dz) { var d, last = 0; for (d = 1; d < 22; d += 1) { var a = x + dx * d, b = z + dz * d; if (api.collide(a, b, 0.9)) return Math.max(2, last); last = d; nearest(a, b); if (NEAR < 0.9 && d > 3) return d; } return 12; }
    function laneOpen(x, z, tx, tz) { var l = Math.hypot(tx - x, tz - z), d; if (l < 7 || l > 26) return false; for (d = 1.5; d < l; d += 1) if (api.collide(lerp(x, tx, d / l), lerp(z, tz, d / l), 0.9)) return false; return true; }
    function sack(b) { b.st = 'dead'; b.t = 0; b.v = Math.max(6, Math.abs(CAR.v)); b.dx = Math.sin(b.yaw); b.dz = Math.cos(b.yaw); b.ring.visible = false; lane(1, 0, 0, 0, 1, 1, 0); var g = b.g.position; boom(g.x, 1, g.z, 0.6); pages(g.x, 1.5, g.z, 8, 5, 9); play('hit.crit', at(g, 30, { gain: 0.8 })); play('nyb.skid', at(g, 18, { gain: 0.6, pitch: 3 })); if (api.hearts && api.hearts() < 5) { say('heal', 1); caption(b.name + ' TAKES EARLY RETIREMENT', 'and gives you a heart back', 2.6); } else caption(b.name + ' TAKES EARLY RETIREMENT', 'the post will not be filled', 2.4); }
    function carDown(t) {
      var p = t.p; if (t.key === 'tyre') { var w = CAR.wheels[t.i]; w.tyre.visible = w.ring.visible = false; play('nyb.burst', at(p, 26)); burst(0, SMOKE, p.x, 0.5, p.z, 8, 4, 2, 1.1, 0.5, 1.8, 0, 1.5, 0.6); burst(2, SPARK, p.x, 0.5, p.z, 14, 9, 8, 0.5, 0.06, 0.02, 18); chunks(p.x, 0.6, p.z, 5, 7, 8); var n = left('tyre'); if (n) { caption(['', 'ONE TYRE LEFT', 'TWO TYRES LEFT', 'ONE TYRE GONE'][n], n === 1 ? 'he has noticed' : '', 1.8); if (n === 2) speech(pick(['"Drive on. The wheels are an operational matter."', '"That tyre was a legacy commitment."'])); } else openEngine(); return; }
      setPhase('wreck');
    }
    function openEngine() { var t = WEAK[4]; t.shut = false; CAR.open = 0.01; CAR.eng.visible = true; play('nyb.steam', at(CAR.g.position, 26)); CAR.eng.getWorldPosition(V3); burst(0, [col(0xe8e0f0, 0.7)], V3.x, V3.y + 0.4, V3.z, 16, 3, 7, 1.4, 0.4, 2.2, -0.5, 1.2, 0.5); caption('THE ENGINE RUNS ON OVERHEADS', 'shoot it', 3); note('the bonnet is open'); speech('"Four wheels were never sustainable. We are moving to a leaner model."'); }

    /* ------------------------------------------------------------ 2: the helicopter */
    function heliInit(a) { HE.a = a; HE.smoke = 0; HE.y = 15; HE.v = 0.30; HE.x = 0; HE.z = -16; HE.lad.visible = false; HE.pilot.visible = HE.g.visible = true; HE.rig.rotation.set(0, 0, 0); HE.g.rotation.set(0, 0, 0); HE.rot.visible = true; HE.kick = 0; HE.yaw = 0; HE.spin = 0; }
    function sitHeli() { if (MAN.g.parent !== HE.seat) HE.seat.add(MAN.g); MAN.g.position.set(-0.05, -0.74, 0); MAN.g.rotation.set(0, PI / 2, 0); MAN.g.scale.setScalar(1); MAN.pose = 'sit'; MAN.g.visible = true; MAN.nod = 0.3; MAN.mega.visible = true; }
    function rotors(h, k) { HE.rot.rotation.y += 31 * h * k; HE.trot.rotation.x += 40 * h * (HE.tailDead ? 0.12 : 1); }
    function heliAt(a, c, o) { var R = 21; o.x = c.x + Math.sin(a) * R; o.z = c.z + Math.cos(a) * R; return o; }
    function heliStep(h, live) {
      var p = api.player.position, c = CEN; c.x += (clamp(p.x * 0.75, -20, 20) - c.x) * Math.min(1, h * 0.7); c.z += (clamp(p.z * 0.75, -20, 20) - c.z) * Math.min(1, h * 0.7); var dead = 3 - WEAK.filter(function (t) { return t.hp > 0; }).length, hover = F.mode === 'draught' ? 0.15 : 1; HE.v += ((0.30 + 0.05 * dead) * (MQ ? 1.2 : 1) * hover - HE.v) * Math.min(1, h * 1.5); HE.a += HE.v * h; heliAt(HE.a, c, V3);
      var ox = HE.x, oz = HE.z; HE.x += (V3.x - HE.x) * Math.min(1, h * 1.6); HE.z += (V3.z - HE.z) * Math.min(1, h * 1.6); var yw = Math.atan2(Math.cos(HE.a), -Math.sin(HE.a)); HE.yaw += turn(yw, HE.yaw) * Math.min(1, h * 2.4); var fw = 7, top = Math.max(C.roof(HE.x, HE.z), C.roof(HE.x + Math.sin(HE.yaw) * 5, HE.z + Math.cos(HE.yaw) * 5), C.roof(HE.x - Math.sin(HE.yaw) * fw, HE.z - Math.cos(HE.yaw) * fw)); HE.y += (Math.max(11.4, top + 3.8) + 0.5 * Math.sin(total * 0.9) - (F.mode === 'draught' ? 0.8 : 0) - HE.y) * Math.min(1, h * (top + 3.4 > HE.y ? 4 : 1.1)); HE.kick *= Math.exp(-4 * h);
      HE.spin = left('tail') ? 0 : 0.10 * Math.sin(total * 2.6); var sp = Math.hypot(HE.x - ox, HE.z - oz) / Math.max(h, 0.001); HE.g.position.set(HE.x, HE.y + HE.kick * 0.3, HE.z); HE.g.rotation.set(clamp(sp * 0.018, 0, 0.16), HE.yaw + HE.spin, 0.12 + 0.03 * Math.sin(total * 1.3) + HE.kick * 0.1); rotors(h, 1);
      if (!left('eng')) { HE.eng.p.getWorldPosition(V3); blaze(V3, h, 0.9); } if (!left('tail')) { HE.tail.p.getWorldPosition(V3); if (Math.random() < h * 24) { fx(0, SMOKE[0], V3.x, V3.y, V3.z, rand(-1, 1), 1.5, rand(-1, 1), 1.6, 0.4, 1.8, 0, 0.3, 0.6); fx(2, SPARK[0], V3.x, V3.y, V3.z, rand(-5, 5), rand(-1, 4), rand(-5, 5), 0.5, 0.05, 0.02, 12); } }
      loop('nyb.rotor', HE.g.position, 16, 1); if (F.mode !== 'light') ownLight(h);
    }
    var CEN = { x: 0, z: 0 }, BEAM = null;
    // the light follows him about, politely, while nothing is meant by it
    function beamTo(k, hex, r) { if (!BEAM) { BEAM = C.beam(); if (!BEAM) return; } HE.light.p.getWorldPosition(BEAM.from); BEAM.to.set(LIT.x, 0, LIT.z); BEAM.r = r; BEAM.k = k; if (BEAM.hx !== hex) { BEAM.hx = hex; BEAM.hex(hex); } HE.light.p.lookAt(LIT.x, 0, LIT.z); }
    function ownLight(h) { LIT.ring = 0; if (!left('light')) { beamOff(); return; } var p = api.player.position, a = total * 0.7, tx = p.x + Math.sin(a) * 4.5, tz = p.z + Math.cos(a * 1.3) * 4.5, dx = tx - LIT.x, dz = tz - LIT.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 5 * h); LIT.x += dx / d * s; LIT.z += dz / d * s; LIT.r += (3.0 - LIT.r) * Math.min(1, h * 4); beamTo(0.7, 0xdfe8ff, LIT.r); }
    function beamOff() { if (BEAM) { var b = BEAM; BEAM = null; guard(function () { b.off(); }); } LIT.ring = 0; }
    function lightStep(h) {
      if (!left('light')) { beamOff(); return true; } var p = api.player.position, t = F.t, hunt = MQ ? 2.6 : 3.0, sp = (MQ ? 6.2 : 5.4) * (F.touch ? 0.88 : 1); LIT.r += (2.6 - LIT.r) * Math.min(1, h * 5); if (t < 0.6) { LIT.lock = 0; LIT.fired = 0; }
      if (t < hunt) { var dx = p.x - LIT.x, dz = p.z - LIT.z, d = Math.hypot(dx, dz), s = Math.min(d, sp * h); if (d > 0.01) { LIT.x += dx / d * s; LIT.z += dz / d * s; } } else if (!LIT.lock) { LIT.lock = 1; play('nyb.lock', { gain: 0.9 }); }
      LIT.ring = LIT.lock ? 1.4 : 0.8; if (t > hunt + 0.55 && !LIT.fired) { LIT.fired = 1; play('nyb.sear', at({ x: LIT.x, y: 1, z: LIT.z }, 18)); C.flare(LIT.x, 2, LIT.z, 0xfff0c0, 5, 0.5); burst(2, SPARK, LIT.x, 0.2, LIT.z, 26, 7, 13, 0.6, 0.06, 0.02, 14); burst(1, FIRE, LIT.x, 0.3, LIT.z, 14, 5, 6, 0.4, 0.9, 0.3, 0, 1); if (phase === 'fight') hurtAt(LIT.x, 1.2, LIT.z, LIT.r, 3); }
      beamTo(LIT.fired ? 2.2 * Math.max(0.3, 1 - (t - hunt - 0.55) * 2) : LIT.lock ? 1.8 : 1.3, LIT.lock && !LIT.fired ? 0xff5a2a : 0xfff0c0, LIT.r); return t > hunt + 1.0;
    }
    function heliDown(t) {
      var p = t.p; boom(p.x, p.y, p.z, 1.1); C.flare(p.x, p.y, p.z, 0xffa040, 5, 0.6); HE.kick = 1; chunks(p.x, p.y, p.z, 7, 7, 6); play('explosion', at(p, 26, { gain: 0.8 })); shake(0.12, 0.35); var n = WEAK.filter(function (q) { return q.hp > 0; }).length;
      if (t.key === 'light') { beamOff(); if (F.mode === 'light') idle(); } if (t.key === 'tail') HE.tailDead = true; if (!n) { setPhase('lake'); return; }
      caption({ eng: 'ENGINE GONE', tail: 'TAIL ROTOR GONE', light: 'SEARCHLIGHT GONE' }[t.key], { eng: 'it was the only one', tail: 'it is a matter of time now', light: 'nobody will be held to account' }[t.key], 2.2); if (n === 2) speech(pick(['"This helicopter is essential! I have a lunch!"', '"Somebody will have to be let go for this. Not me."'])); else speech('"Pilot! Can we land on something with parking?"');
    }

    /* ------------------------------------------------------------ 3: the golden parachute */
    function chuteInit(x, y, z) { CHU.x = x; CHU.y = y; CHU.z = z; CHU.t = 0; CHU.kick = 0; CHU.sag = 0; CHU.open = 1; CHU.g.visible = true; CHU.g.scale.setScalar(1); CHU.top.scale.setScalar(1); CHU.top.rotation.set(0, 0, 0); CHU.top.position.y = CY; CHU.g.rotation.set(0, 0, 0); CHU.g.position.set(x, y, z); CHU.cl.forEach(function (c) { c.p.visible = c.lines.visible = true; c.p.scale.setScalar(1); c.fall = 0; c.p.position.set(c.x, c.y, c.z); }); CHU.small.p.visible = CHU.last.visible = false; CHU.last.scale.setScalar(1); CHU.small.p.position.set(0, 2.55, 0); CHU.small.p.rotation.z = 0; }
    function hang() { if (MAN.g.parent !== CHU.hold) CHU.hold.add(MAN.g); MAN.g.position.set(0, 0, 0); MAN.g.rotation.set(0, 0, 0); MAN.g.scale.setScalar(1); MAN.pose = 'hang'; MAN.g.visible = true; MAN.nod = 0.15; MAN.mega.visible = false; }
    function plates(c, p) { c.cl.forEach(function (q) { if (q.p.visible) { q.p.getWorldPosition(V3); q.p.rotation.y = Math.atan2(p.x - V3.x, p.z - V3.z) - c.g.rotation.y; } }); c.small.p.getWorldPosition(V3); c.small.p.rotation.y = Math.atan2(p.x - V3.x, p.z - V3.z) - c.g.rotation.y; }
    function chuteStep(h, live) {
      var p = api.player.position, lost = 5 - left('clause'), t, c = CHU; c.t += h; t = c.t; var a = 0.24 * t * (1 + 0.09 * lost) * (MQ ? 1.2 : 1) + 0.6, R = 17, tx = clamp(p.x * 0.8, -20, 20) + Math.sin(a) * R, tz = clamp(p.z * 0.6, -6, 6) + Math.cos(a) * R * 0.85, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1; if (d < 13) { tx = p.x + dx / d * 13; tz = p.z + dz / d * 13; }
      c.x += (tx - c.x) * Math.min(1, h * 0.8); c.z += (tz - c.z) * Math.min(1, h * 0.8); var y = Math.max(7.8 - 0.25 * lost, C.roof(c.x, c.z) + 3.4) + 0.5 * Math.sin(t * 0.8); c.y += (y - c.y) * Math.min(1, h * 1.3); c.kick *= Math.exp(-2.2 * h); var sw = 0.07 + 0.022 * lost + 0.10 * c.kick;
      c.g.position.set(c.x, c.y, c.z); var yw = Math.atan2(p.x - c.x, p.z - c.z); c.yaw = c.yaw === undefined ? yw : c.yaw + turn(yw, c.yaw) * Math.min(1, h * 1.6); c.g.rotation.set(sw * Math.sin(t * 1.15), c.yaw, sw * Math.cos(t * 0.93)); c.top.scale.set(1 + 0.015 * Math.sin(t * 2.3), 1 + 0.03 * Math.sin(t * 2.3 + 1) - 0.03 * lost, 1 + 0.015 * Math.cos(t * 2.3)); c.top.rotation.set(0.02 * lost * Math.sin(t), 0, 0.04 * lost); plates(c, camera.position);
      c.cl.forEach(function (q) { if (q.fall > 0) { q.fall += h; q.p.position.y -= q.fall * 9 * h; q.p.position.x += q.x * 0.6 * h; q.p.position.z += q.z * 0.6 * h; q.p.rotation.z += 4 * h; if (q.fall > 1.6) { q.p.visible = false; q.fall = 0; } } });
      if (CH2) { var b = a + PI; CH2.x = c.x * 0.25 + (clamp(p.x * 0.8, -20, 20) + Math.sin(b) * 18) * 0.75; CH2.z = c.z * 0.25 + Math.cos(b) * 14 * 0.75; CH2.yy = CH2.yy === undefined ? 30 : CH2.yy + (Math.max(8.4, C.roof(CH2.x, CH2.z) + 3.4) + 0.5 * Math.sin(t * 0.7 + 2) - CH2.yy) * Math.min(1, h * 0.7); CH2.g.position.set(CH2.x, CH2.yy, CH2.z); CH2.g.rotation.set(0.06 * Math.sin(t), Math.atan2(p.x - CH2.x, p.z - CH2.z), 0.06 * Math.cos(t * 0.9)); if (live && (F.t2 = (F.t2 || 2) - h) <= 0) { F.t2 = 3.6; V3.set(CH2.x, CH2.yy - 0.6, CH2.z); fan(V3, 3, 0.20, 12, 'env', 0); INT.throwT = 0.34; play('nyb.flick', at(V3, 18, { gain: 0.6 })); if (gate('int', 14)) speech('"I am only interim. Please direct this to my predecessor."', 3, 'The Interim Vice-Chancellor', { base: 150, wave: 'sawtooth', spread: 0.1 }); } }
      loop('nyb.wind', c.g.position, 12, 0.35);
    }
    function chuteDown(t) {
      var p = t.p; if (t.key === 'clause') { var q = CHU.cl[t.i]; q.lines.visible = false; q.fall = 0.01; CHU.kick = 1; play('nyb.snap', at(p, 24)); burst(2, GOLDH, p.x, p.y, p.z, 24, 8, 8, 0.8, 0.06, 0.02, 12); pages(p.x, p.y, p.z, 5, 4, 5); var n = left('clause'); caption(t.label + ' CLAUSE STRUCK OUT', ['', 'one clause left', 'two clauses left', 'three clauses left', 'four clauses left'][n], 2);
        if (n === 3) speech('"I shall be consulting. With myself, and at a day rate."'); if (n === 1) speech('"You cannot do this. I have not finished restructuring you."'); if (!n) { var s = WEAK[5]; s.shut = false; CHU.small.p.visible = CHU.last.visible = true; caption('THE SMALL PRINT', 'it is what holds him up', 3); note('nobody has read it'); play('nyb.tape', at(p, 24)); } return; }
      setPhase('end');
    }

    /* ------------------------------------------------------------ what he throws, and when */
    var CAPS = { plan: ['Strategic plan', 'leave the rings'], notices: ['Parking notices', 'step between them'], tape: ['Red tape', 'jump it'], pvc: ['A pro-vice-chancellor would like a word', 'leave the lane, or shoot'], light: ['Value for money', 'keep out of the light'], savings: ['Efficiency savings', 'step off the line'], draught: ['Down-draught', 'jump the cones'], risk: ['Notice of risk', 'keep moving'], coins: ['Severance package', 'step sideways'], nda: ['Non-disclosure', 'find the gap'], garden: ['Garden leave', 'leave the rings'], talk: ['He is still talking', 'jump, and jump again'] };
    var BAG = [null, ['plan', 'notices', 'tape', 'pvc'], ['light', 'savings', 'draught', 'risk'], ['coins', 'nda', 'garden', 'talk']], IDLE = [0, 1.9, 1.5, 1.35];
    var TAUNT = ['"Consider that feedback."', '"We value your wellbeing. There is a webinar."', '"Your comments have been noted. By nobody."', '"This is not a cut. It is a reprofiling."', '"I take full responsibility. In the abstract."', '"We are a family. You are a distant cousin."'];
    var LINES = [null, ['"Good evening! I am told that one of you still does research."', '"Every department must do more with less. I do less with more."', '"Wave back. It is in your contract."'], ['"From up here you all look the same. That is equality."', '"Do keep running. It improves our metrics."', '"I can see your office from here. It is a bistro now."'], ['"I leave this university in exactly the state I promised."', '"I am leaving to spend more time with my other salaries."', '"There will be a portrait. There is always a portrait."']];
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function idle() { F.mode = 'idle'; F.t = 0; F.sched.length = 0; F.rest = IDLE[F.ph] * (MQ ? 0.75 : 1) * (F.touch ? 1.2 : 1) * rand(0.85, 1.15); }
    function mouth(o) { MAN.head.getWorldPosition(o); return o; }
    function choose() {
      var bag = BAG[F.ph].filter(function (a) { if (a === F.last || a === 'light' && !left('light')) return false; if (a === 'pvc') return !!charger(); return a !== 'tape' || Math.hypot(CAR.g.position.x - api.player.position.x, CAR.g.position.z - api.player.position.z) > 5; }); if (!F.seen[F.ph]) F.seen[F.ph] = {}; var fresh = bag.filter(function (a) { return !F.seen[F.ph][a]; }); return pick(fresh.length ? fresh : bag);        // everything once before anything twice
    }
    function charger() { var p = api.player.position, l = BK.filter(function (b) { return b.st === 'escort' && !(b.join > 0) && laneOpen(b.g.position.x, b.g.position.z, p.x, p.z); }); return l.length ? pick(l) : null; }
    function attack(a) {
      var p = api.player.position, i, S = F.sched, n; F.mode = a; F.last = a; F.t = 0; S.length = 0; F.seen[F.ph][a] = 1; caption(CAPS[a][0], CAPS[a][1], 2.4); if (Math.random() < 0.4 && gate('line', 11)) speech(pick(LINES[F.ph]));
      if (a === 'plan') { n = MQ ? 7 : 5; for (i = 0; i < n; i++) S.push({ t: 0.55 + i * 0.3, k: 'book', i: i }); F.dur = 0.55 + n * 0.3 + 1.0; }
      if (a === 'garden') { n = MQ ? 8 : 6; for (i = 0; i < n; i++) S.push({ t: 0.5 + i * 0.26, k: 'pot', i: i }); F.dur = 0.5 + n * 0.26 + 1.0; }
      if (a === 'notices') { play('windup', at(CAR.g.position, 26, { dur: 0.7, gain: 0.6 })); n = MQ ? 3 : 2; for (i = 0; i < n; i++) S.push({ t: 0.8 + i * 0.85, k: 'ticket' }); F.dur = 0.8 + n * 0.85 + 0.5; }
      if (a === 'coins') { play('windup', at(CHU.g.position, 26, { dur: 0.7, gain: 0.6 })); n = MQ ? 4 : 3; for (i = 0; i < n; i++) S.push({ t: 0.75 + i * 0.72, k: 'coin', i: i }); F.dur = 0.75 + n * 0.72 + 0.5; }
      if (a === 'risk') { play('windup', at(HE.g.position, 26, { dur: 0.7, gain: 0.6 })); n = MQ ? 4 : 3; for (i = 0; i < n; i++) S.push({ t: 0.75 + i * 0.7, k: 'env' }); F.dur = 0.75 + n * 0.7 + 0.5; }
      if (a === 'tape') { play('nyb.tape', at(CAR.g.position, 26)); S.push({ t: 0.9, k: 'tape' }); if (MQ) S.push({ t: 1.9, k: 'tape' }); F.dur = MQ ? 4.2 : 3.2; }
      if (a === 'talk') { play('nyb.mega', at(CHU.g.position, 30)); MAN.mega.visible = true; n = MQ ? 3 : 2; for (i = 0; i < n; i++) S.push({ t: 0.95 + i * 1.0, k: 'talk' }); F.dur = 1 + n * 1.0 + 1.2; }
      if (a === 'pvc') { var b = charger(); if (!b) { idle(); return; } b.st = 'aim'; b.t = 0; b.yaw = b.g.rotation.y; play('nyb.bikes', at(b.g.position, 20)); F.dur = 2.6; }
      if (a === 'light') { play('nyb.light', at(HE.g.position, 26)); F.dur = 9; }
      if (a === 'savings') {
        play('nyb.shred', at(HE.g.position, 28)); var dx = p.x - HE.x, dz = p.z - HE.z, l = Math.hypot(dx, dz) || 1, ux = -dz / l, uz = dx / l, w = p.x * 0 + (Math.random() < 0.5 ? 1 : -1); n = MQ ? 11 : 9; F.line = { x: p.x + F.pvx * 0.35, z: p.z + F.pvz * 0.35, ux: ux * w, uz: uz * w }; for (i = 0; i < n; i++) S.push({ t: 0.7 + i * 0.13, k: 'bale', i: i - (n - 1) / 2 }); if (MQ) for (i = 0; i < 7; i++) S.push({ t: 2.3 + i * 0.13, k: 'bale2', i: i - 3 }); F.dur = (MQ ? 3.3 : 0.7 + n * 0.13) + 1.3;
      }
      if (a === 'draught') { n = MQ ? 8 : 6; for (i = 0; i < n; i++) S.push({ t: 0.95 + i * 0.42, k: 'cone', i: i }); F.dur = 0.95 + n * 0.42 + 0.9; play('windup', at(HE.g.position, 26, { dur: 0.9, gain: 0.6 })); }
      if (a === 'nda') { play('nyb.bars', at(CHU.g.position, 30)); S.push({ t: 0.35, k: 'nda' }); if (MQ) S.push({ t: 2.0, k: 'nda' }); F.dur = MQ ? 5.0 : 3.6; }
    }
    // n of them, level, sp radians apart; off: the whole fan turned
    function fan(o, n, sp, v, kind, off, lead) { var p = api.player.position, dx = p.x + F.pvx * (lead || 0) - o.x, dz = p.z + F.pvz * (lead || 0) - o.z, l = Math.max(2, Math.hypot(dx, dz)), a0 = Math.atan2(dx, dz) + (off || 0), i, dy = 1.35 - o.y; for (i = 0; i < n; i++) { var a = a0 + (i - (n - 1) / 2) * sp, q = Math.hypot(l, dy); dart(kind, o.x, o.y, o.z, Math.sin(a) * l / q, dy / q, Math.cos(a) * l / q, v * (F.touch ? 0.88 : 1) * (MQ ? 1.12 : 1), kind === 'coin' ? 0.62 : 0.66, 3.2); } }
    function lobAt(kind, i, r, dur) { var p = api.player.position, x = p.x, z = p.z, a = rand(0, TAU), q = i ? rand(1.4, 2.6 + i * 0.75) : 0, j; for (j = 0; j < 7; j++) { x = p.x + F.pvx * 0.6 + Math.cos(a) * q; z = p.z + F.pvz * 0.6 + Math.sin(a) * q; if (!api.collide(x, z, 0.6)) break; a += 1.1; } mouth(V3); lob(kind, V3, x, z, r, dur * (F.touch ? 1.15 : 1)); MAN.throwT = 0.34; }
    function cue(s) {
      var p = api.player.position, i, o;
      if (s.k === 'book') lobAt('book', s.i, 2.3, 1.25); if (s.k === 'pot') lobAt('pot', s.i, 2.1, 1.2);
      if (s.k === 'ticket') { mouth(V3); V3.y -= 0.5; fan(V3, 7, 0.17, 13, 'ticket', 0, 0.12); MAN.throwT = 0.34; play('nyb.flick', at(V3, 22)); }
      if (s.k === 'coin') { mouth(V3); V3.y -= 0.4; fan(V3, MQ ? 11 : 9, 0.155, 12, 'coin', s.i % 2 ? 0.0775 : 0, 0.1); MAN.throwT = 0.34; play('nyb.coins', at(V3, 22)); }
      if (s.k === 'env') { mouth(V3); fan(V3, 3, 0.13, 15, 'env', 0, 0.45); MAN.throwT = 0.34; play('nyb.flick', at(V3, 22, { gain: 0.8 })); }
      if (s.k === 'tape') { o = CAR.g.position; band('tape', o.x, o.z, 11, 36); }
      if (s.k === 'talk') { o = CHU.g.position; band('talk', o.x, o.z, 10.5, 30); play('nyb.mega', at(o, 26, { gain: 0.6, gate: 0 })); speech(pick(['"Going forward!"', '"Synergies!"', '"Our people!"', '"World-leading!"', '"Stakeholders!"']), 1.0); }
      if (s.k === 'bale' || s.k === 'bale2') { var L = F.line, x = L.x, z = L.z, ux = L.ux, uz = L.uz; if (s.k === 'bale2') { if (s.i === -3) { L.x2 = p.x + F.pvx * 0.3; L.z2 = p.z + F.pvz * 0.3; } x = L.x2; z = L.z2; ux = -L.uz; uz = L.ux; } x += ux * s.i * 2.7; z += uz * s.i * 2.7; o = HE.g.position; V3.set(o.x, o.y - 1.6, o.z); lob('bale', V3, x, z, 1.7, 1.15 * (F.touch ? 1.15 : 1)); strips(o.x, o.y - 1.6, o.z, 4, 4, 1); }
      if (s.k === 'cone') { var a = Math.atan2(p.x - HE.x, p.z - HE.z), sd = (s.i % 3 - 1) * 1.3, bx, bz, d; for (d = 13; d > 5; d -= 1) { bx = p.x - Math.sin(a) * d + Math.cos(a) * sd; bz = p.z - Math.cos(a) * d - Math.sin(a) * sd; if (!api.collide(bx, bz, 0.5)) break; } SHOT.push({ k: 'cone', x: bx, y: 0, z: bz, vx: Math.sin(a) * 10.5, vy: 0, vz: Math.cos(a) * 10.5, t: 0, r: 0.95, life: 2.6, a: a, fly: 1, sp: 1, g: 0 }); }
      if (s.k === 'nda') {
        o = CHU.g.position; var dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1, W = 1.5, n = 9, gap = pick([2, 3, 5, 6]); if (gap === F.gap) gap = 8 - gap; F.gap = gap; dx /= l; dz /= l; var sx = p.x - dx * 14, sz = p.z - dz * 14, v = 8.5 * (F.touch ? 0.88 : 1) * (MQ ? 1.12 : 1);
        for (i = 0; i < n; i++) { var u = (i - 4) * W; if (i === gap) { F.gapL = { x: sx + dz * u, z: sz - dx * u, dx: dx, dz: dz, t: 2.3 }; continue; } SHOT.push({ k: 'bar', x: sx + dz * u, y: 0, z: sz - dx * u, vx: dx * v, vy: 0, vz: dz * v, nx: dx, nz: dz, t: 0, r: 1, life: 24 / v, a: 0, fly: 1, sp: 0, g: 0 }); }
      }
    }
    // he is looking up: what is about to happen at his feet is said at the bottom of the screen
    function danger() {
      var p = api.player.position, L = LIT; if (F.ph === 1 && CAR.ram > 0) return 'MOVE';                       // nobody jumps over the car
      if (BAND.some(function (b) { var d = Math.hypot(p.x - b.x, p.z - b.z) - b.r; return b.on && b.a > 0.4 && d > -0.3 && d < b.v * 0.5; }) || SHOT.some(function (s) { return s.k === 'cone' && Math.hypot(s.x - p.x, s.z - p.z) < 4.6 && (p.x - s.x) * s.vx + (p.z - s.z) * s.vz > 0; })) return 'JUMP';
      if (MARK.some(function (m) { return m.t > 0.12 && Math.hypot(m.x - p.x, m.z - p.z) < m.r; }) || F.mode === 'light' && L.ring > 0 && !L.fired && Math.hypot(L.x - p.x, L.z - p.z) < L.r + 0.2 && (L.lock || F.t > 0.8) || F.ph === 1 && BK.some(function (b) { return (b.st === 'aim' || b.st === 'dash') && Math.abs((p.x - b.g.position.x) * b.dz - (p.z - b.g.position.z) * b.dx) < 1.5 && (p.x - b.g.position.x) * b.dx + (p.z - b.g.position.z) * b.dz > 0; })) return 'MOVE';
      if (SHOT.some(function (s) { var a = (p.x - s.x) * s.nx + (p.z - s.z) * s.nz; return s.k === 'bar' && a > 0 && a < 11 && Math.abs((p.x - s.x) * s.nz - (p.z - s.z) * s.nx) < 0.95; })) return TOUCH ? 'GAP' : 'FIND THE GAP'; return '';
    }
    function fightInit(ph, retry) { var p = api.player.position; F = { ph: ph, mode: 'idle', t: 0, rest: 1.2, sched: [], last: '', seen: [null, {}, {}, {}], px: p.x, pz: p.z, pvx: 0, pvz: 0, touched: F ? F.touched : 0, touch: TOUCH, retry: retry, body: 0, wait: 0 }; self.phaseNo = ph; C.phase(ph); }
    // to the next part: music, hearts, targets; he is quiet until the bar line
    function enterPart(n, secs) { fightInit(n, F && F.retry); targets(n); var s = +tune('nybossPhase', n, secs) || secs; if (!musicOn) music(track()); F.wait = clamp(s, 0.6, 5); if (n > 1) say('heal', 2); }
    // the player's own balls leave from in front of his nose: a white shape as big as the target, eight times a second. They are drawn from three metres on
    // (asked again just before the scene is drawn: the host fires after this file has run, and a new ball would fill the view for a frame)
    var hook0 = null; function nearHook() { if (hook0) hook0.apply(this, arguments); if (self.active && phase === 'fight') nearShots(); }
    function nearOn(on) { if (on && scene.onBeforeRender !== nearHook) { hook0 = scene.onBeforeRender; scene.onBeforeRender = nearHook; } if (!on && scene.onBeforeRender === nearHook) { scene.onBeforeRender = hook0; hook0 = null; } }
    function nearShots() { var L = scene.children, i, o, q; for (i = L.length - 1; i >= 0; i--) { o = L[i]; if (o.isMesh && (q = o.geometry.parameters) && q.radius === 0.13 && q.detail === 0) o.visible = o.position.distanceToSquared(camera.position) > 16; } }
    function fightStep(h) {
      var p = api.player.position, k = Math.min(1, h * 5), S; if (h > 5e-4) { F.pvx += (clamp((p.x - F.px) / h, -10, 10) - F.pvx) * k; F.pvz += (clamp((p.z - F.pz) / h, -10, 10) - F.pvz) * k; } F.px = p.x; F.pz = p.z; F.t += h; S = F.sched;
      while (S.length && S[0].t <= F.t && F.mode !== 'idle') cue(S.shift());
      if (F.ph === 1) carStep(h, true); else if (F.ph === 2) heliStep(h, true); else chuteStep(h, true); if (phase !== 'fight') return;
      WIND.k = 0; if (F.mode === 'draught') { var w = span(F.t, 0.2, 1.0) * (1 - span(F.t, F.dur - 0.7, F.dur)), dx = p.x - HE.x, dz = p.z - HE.z, l = Math.hypot(dx, dz) || 1, v = (F.touch ? 3.4 : 4.2) * w * h; WIND.x = dx / l; WIND.z = dz / l; WIND.k = w; C.wind(HE.x, HE.z, 26, w); if (!api.collide(p.x + WIND.x * v, p.z + WIND.z * v, 0.5)) { p.x += WIND.x * v; p.z += WIND.z * v; } loop('nyb.wind', camera.position, 20, 0.8 * w + 0.03); if (Math.random() < h * 40 * w) sheet(p.x - WIND.x * 9 + rand(-7, 7), rand(0.3, 3), p.z - WIND.z * 9 + rand(-7, 7), WIND.x * 13, rand(0, 2), WIND.z * 13, 0.3, 0.42, 1.8); }
      if (F.gapL) { F.gapL.t -= h; lane(2, F.gapL.x, F.gapL.z, F.gapL.dx, F.gapL.dz, 22, F.gapL.t > 0 ? 0.35 * Math.min(1, F.gapL.t * 2) : 0); if (F.gapL.t <= 0) F.gapL = null; }
      if (F.wait > 0) { F.wait -= h; if (F.wait <= 0) { F.t = 0; attack(choose()); } }
      else if (F.mode === 'idle') { if (F.t > F.rest) attack(choose()); } else if (F.mode === 'light' ? lightStep(h) : F.t > F.dur) { if (F.mode === 'talk') MAN.mega.visible = false; idle(); }
      var o = F.ph === 1 ? CAR.g : F.ph === 2 ? HE.g : CHU.g; if (F.ph === 1) { MAN.g.rotation.y = turn(Math.atan2(p.x - o.position.x, p.z - o.position.z), CAR.yaw) * 0.85; MAN.pose = F.mode === 'idle' || F.mode === 'pvc' ? 'wave' : 'hold'; } if (F.ph === 3) MAN.pose = F.mode === 'talk' ? 'point' : 'hang';
    }

    /* ------------------------------------------------------------ taking fire */
    function seg(a, b, c, r) { var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz, t = L > 1e-9 ? clamp(((c.x - a.x) * dx + (c.y - a.y) * dy + (c.z - a.z) * dz) / L, 0, 1) : 0; return Math.hypot(a.x + dx * t - c.x, a.y + dy * t - c.y, a.z + dz * t - c.z) < r ? t : -1; }
    var IM = new T.Matrix4(), HA = new T.Vector3(), HB = new T.Vector3(), HP = new T.Vector3();
    function boxHit(g, a, b, x0, x1, y0, y1, z0, z1) { IM.copy(g.matrixWorld).invert(); HA.set(a.x, a.y, a.z).applyMatrix4(IM); HB.set(b.x, b.y, b.z).applyMatrix4(IM); var t0 = 0, t1 = 1, A = [HA.x, HA.y, HA.z], B = [HB.x, HB.y, HB.z], lo = [x0, y0, z0], hi = [x1, y1, z1]; for (var i = 0; i < 3; i++) { var d = B[i] - A[i]; if (Math.abs(d) < 1e-9) { if (A[i] < lo[i] || A[i] > hi[i]) return -1; continue; } var u = (lo[i] - A[i]) / d, v = (hi[i] - A[i]) / d; if (u > v) { var w = u; u = v; v = w; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return -1; } return t0; }
    function body() { if (F.ph === 1) return [[CAR.rig, -1.45, 1.45, 0.3, 1.6, -4.3, 4.2], [CAR.rig, -0.75, 0.75, 1.6, 4.6, -2.5, -1.6], [CAR.rig, -1.0, 0, 1.5, 2.9, -0.5, 0.5]]; if (F.ph === 2) return [[HE.rig, -1.3, 1.3, -1.3, 2.2, -2.6, 3.0], [HE.rig, -0.4, 0.4, 0.3, 1.2, -7.2, -2.6]]; return [[CHU.g, -0.75, 0.75, -2.0, 1.0, -0.6, 0.6]]; }
    function hitTest(pos, prev, kind) {
      if (!self.active || phase !== 'fight' || !F || !pos) return null; var chain = !!(kind && typeof kind === 'object' && kind.kind === 'chain'), n = kind === 'bfg' ? 5 : 1, a = prev || pos, i, t, best = null, bt = 2, bb = 2, B = body(), L = Math.hypot(pos.x - a.x, pos.y - a.y, pos.z - a.z) || 1, more = F.ph === 1 ? (CAR.open > 0 ? 1.3 : 0.3) : 1.6, e;
      for (i = 0; i < B.length; i++) { t = boxHit(B[i][0], a, pos, B[i][1], B[i][2], B[i][3], B[i][4], B[i][5], B[i][6]); if (t >= 0 && t < bb) bb = t; }
      // a weak spot just behind the panel that was hit still counts: he is aiming at what glows
      e = bb < 2 ? 1 + more / L : 1; HP.set(lerp(a.x, pos.x, e), lerp(a.y, pos.y, e), lerp(a.z, pos.z, e)); for (i = 0; i < WEAK.length; i++) { var w = WEAK[i]; if (w.hp <= 0 || w.shut) continue; t = seg(a, HP, w.p, w.r); if (t >= 0) { t *= e; if (t < bt) { bt = t; best = w; } } }
      if (best && bb < 2 && bt > bb + more / L) best = null;
      if (F.ph === 1) for (i = 0; i < 4; i++) { var k = BK[i]; if (k.st === 'dead' || !k.g.visible) continue; V1.set(k.g.position.x, 1.5, k.g.position.z); t = seg(a, pos, V1, 1.15); if (t < 0) { V1.y = 2.7; t = seg(a, pos, V1, 0.8); } if (t >= 0 && t < Math.min(bb, best ? bt : 2)) { V2.set(lerp(a.x, pos.x, t), lerp(a.y, pos.y, t), lerp(a.z, pos.z, t)); k.hp -= n; k.flash = 0.09; burst(2, SPARK, V2.x, V2.y, V2.z, 5, 6, 5, 0.3, 0.05, 0.02, 14); if (k.hp <= 0) sack(k); else play('hit.weak', at(k.g.position, 30, { gain: 0.7, k: 0.3 })); return chain ? 'chain' : 'weak'; } }
      if (!best) {
        if (bb > 1) { if (F.ph === 3 && CH2 && boxHit(CH2.g, a, pos, -0.8, 0.8, -2, 1, -0.7, 0.7) >= 0) { if (gate('intT', 6)) caption('HE IS INTERIM', 'he changes nothing', 2); if (gate('block', 0.08)) play('hit.block', at(pos, 34)); return chain ? 'chain' : 'body'; } return null; } V2.set(lerp(a.x, pos.x, bb), lerp(a.y, pos.y, bb), lerp(a.z, pos.z, bb)); if (gate('clank', 0.07)) play('hit.armour', at(V2, 34, { gain: 0.6 })); burst(2, SPARK, V2.x, V2.y, V2.z, 4, 6, 5, 0.3, 0.05, 0.02, 16);
        if (++F.body === 5 || F.body === 45) caption(F.ph === 3 ? 'HE IS INSURED' : 'HE IS ARMOURED', F.ph === 1 ? (left('tyre') ? 'shoot the tyres' : 'shoot the engine') : F.ph === 2 ? 'shoot what glows' : 'shoot the clauses on his lines', 2.6); return chain ? 'chain' : 'body';
      }
      best.hp = Math.max(0, best.hp - n); best.flash = 0.09; V2.copy(best.p); burst(2, SPARK, V2.x, V2.y, V2.z, 7, 7, 6, 0.4, 0.06, 0.02, 14); if (F.ph === 3) sheet(V2.x, V2.y, V2.z, rand(-3, 3), rand(1, 4), rand(-3, 3), 0.2, 0.3, 2);
      var q = 1 - sumHp(WEAK, 'hp') / sumHp(WEAK, 'max'); if (best.hp > 0) { if (chain) { if (gate('tick', 0.07)) play('hit.armour', at(best.p, 34, { gain: 0.45, pitch: 3 })); } else play('hit.weak', at(best.p, 34, { k: q })); } else { play('hit.crit', at(best.p, 34, { k: q })); (F.ph === 1 ? carDown : F.ph === 2 ? heliDown : chuteDown)(best); } drawHp(); return chain ? 'chain' : 'weak';
    }

    /* ------------------------------------------------------------ light: a few lamps, always the same ones, moved to where they are wanted */
    var LAMP = null;
    function lights() { if (LAMP) return; function L(h, r) { var l = C.lamp(0, 2, 0, h, 0, r); return l || { k: 0, off: function () {} }; } LAMP = { head: L(0xfff0cc, 16), under: L(0xff2f8e, 9), fire: L(0xff8a3a, 20), key: L(0xffe0b0, 18) }; }
    function lampAt(n, x, y, z, k) { var l = LAMP && LAMP[n]; if (l) { l.x = x; l.y = y; l.z = z; l.k = k; } }
    function dark() { if (LAMP) for (var n in LAMP) LAMP[n].k = 0; }
    function lampsOff() { if (LAMP) for (var n in LAMP) (function (l) { guard(function () { l.off(); }); })(LAMP[n]); LAMP = null; }
    function carLight(k) { var g = CAR.g.position, s = Math.sin(CAR.yaw), c = Math.cos(CAR.yaw); lampAt('head', g.x + s * 8, 1.2, g.z + c * 8, 2.4 * k); lampAt('under', g.x, 0.5, g.z, 2.2 * k); lampAt('key', g.x + s * 1.5, 4.4, g.z + c * 1.5, 1.0 * k); if (CAR.open > 0) { CAR.eng.getWorldPosition(V3); lampAt('fire', V3.x, V3.y + 0.8, V3.z, 2 + 0.4 * Math.sin(total * 17)); } }
    function heliLight() { var g = HE.g.position; lampAt('head', g.x, g.y - 2.4, g.z, 1.3); lampAt('under', LIT.x, 1.2, LIT.z, 0); lampAt('key', g.x * 0.8 + camera.position.x * 0.2, g.y - 3, g.z * 0.8 + camera.position.z * 0.2, 2.2); if (!left('eng') && F.ph === 2) { HE.eng.p.getWorldPosition(V3); lampAt('fire', V3.x, V3.y, V3.z, 5 + 0.6 * Math.sin(total * 15)); } }
    // without the film picture there are no lamps: his whites are then lifted instead (the darks stay dark)
    var PLN = null; function plainLight() { var p = !!C.plain; if (p === PLN || !M.silk) return; PLN = p; M.silk.emissive.setHex(p ? 0x6a3a10 : 0x2a1604); M.silk.color.setScalar(p ? 1.5 : 1); M.cloth.color.setScalar(p ? 1.8 : 1); M.body.color.setScalar(p ? 1.9 : 1); M.dec.color.setScalar(p ? 1.7 : 1); }
    function chuteLight() { var g = CHU.g.position; lampAt('key', g.x * 0.75 + camera.position.x * 0.25, g.y + 1.5, g.z * 0.75 + camera.position.z * 0.25, 2.6); lampAt('head', g.x, g.y + 5, g.z, 2.6); lampAt('under', g.x, 0, g.z, 0); lampAt('fire', LAKE.x, 2, LAKE.z, 4 + 0.5 * Math.sin(total * 13)); }
    var LAKE = { x: 0, z: 40 };

    /* ------------------------------------------------------------ the camera, when it is not his. ang: from the subject, 0 = the way it faces */
    var SHK = 0, EYE = new T.Vector3(), LOOK = new T.Vector3();
    function palms() { try { return city && city.palms || []; } catch (e) { return []; } }
    // is there anything between the lens and the subject? Trunks are thin, crowns are wide
    function open3(x, y, z, ex, ey, ez) {
      if (api.collide(ex, ez, 0.7) && ey < 14 || solid(ex, ey - 0.6, ez)) return false; var u, i, P = palms(), l = Math.hypot(x - ex, z - ez) || 1;
      for (u = 0.04; u < 0.95; u += 0.05) { var a = lerp(ex, x, u), b = lerp(ez, z, u), c = lerp(ey, y, u); if (u < 0.6 && ey < 5 && c < 4 && api.collide(a, b, 0.8) || solid(a, c, b)) return false; for (i = 0; i < P.length; i++) { var d = Math.hypot(a - P[i][0], b - P[i][1]); if (d < 0.8 + 0.02 * l * u && c < P[i][2] || d < P[i][3] + 0.6 && c > P[i][2] - 3 && c < P[i][2] + 1.5) return false; } }
      return true;
    }
    function findEye(x, y, z, yaw, tries, o) { var i, q; for (i = 0; i < tries.length; i++) { q = tries[i]; var ex = x + Math.sin(yaw + q[0]) * q[1], ez = z + Math.cos(yaw + q[0]) * q[1]; if (open3(x, y, z, ex, q[2], ez)) return o.set(ex, q[2], ez); } q = tries[0]; return o.set(x + Math.sin(yaw + q[0]) * q[1], Math.max(q[2], C.roof(x + Math.sin(yaw + q[0]) * q[1], z + Math.cos(yaw + q[0]) * q[1]) + 2), z + Math.cos(yaw + q[0]) * q[1]); }
    function view(ex, ey, ez, x, y, z, side, h) { SHK *= Math.exp(-3 * (h || 0)); var s = CALM ? 0 : SHK; camera.position.set(ex + rand(-1, 1) * s, ey + rand(-1, 1) * s, ez + rand(-1, 1) * s); camera.up.set(0, 1, 0); camera.lookAt(x, y, z); if (side) camera.rotateY(side); }
    var FILM = null;
    function film(n) { FILM = { n: n, step: 0, said: 0 }; self.cinematic = true; wide(true); rm('cap'); rm('ind'); clearShots(); beamOff(); F.mode = 'idle'; SHK = 0; }
    function once(n) { if (FILM.step >= n) return false; FILM.step = n; return true; }

    /* ------------------------------------------------------------ the motorcade waits for its picture (behind the card), and sets off */
    var ST = { s: 0 };
    function park() { pathAt(nearest(mx(-4), -10), PO); ST.s = nearest(mx(-4), -10); motorInit(ST.s); CAR.g.position.set(PO.x, 0, PO.z); CAR.g.rotation.y = CAR.yaw; BK.forEach(function (b) { pathAt(b.s, PO2); b.yaw = Math.atan2(PO2.dx, PO2.dz); b.g.position.set(PO2.x + PO2.dz * b.lat, 0, PO2.z - PO2.dx * b.lat); b.g.rotation.y = b.yaw; }); ST.ok = false; }
    function parkView(h, t) {
      if (!ST.ok) { ST.ok = true; findEye(CAR.g.position.x, 1.8, CAR.g.position.z, CAR.yaw, [[0.62, 12.5, 1.5], [-0.62, 12.5, 1.5], [0.5, 11, 1.6], [-0.5, 11, 1.6], [0.75, 11, 1.7], [-0.75, 11, 1.7], [0.3, 13, 1.7], [-0.3, 13, 1.7]], EYE); C.cut(); }
      CAR.wheels.forEach(function (w) { w.spin.rotation.x = 0; }); CAR.rig.position.y = 0.012 * Math.sin(total * 24); MAN.g.rotation.y = 0.5 * (EYE.x > CAR.g.position.x === Math.cos(CAR.yaw) > 0 ? 1 : -1); carLight(1); view(EYE.x, EYE.y + t * 0.02, EYE.z, CAR.g.position.x, 2.0, CAR.g.position.z, 0.30, 0);
    }
    function arriveStep(h, t) {
      if (once(1)) { pathAt(CAR.s + 15, PO2); var sd = Math.hypot(PO2.x + PO2.dz * 4, PO2.z - PO2.dx * 4) < Math.hypot(PO2.x, PO2.z) ? 1 : -1; EYE.set(PO2.x + PO2.dz * 3.4 * sd, 1.0, PO2.z - PO2.dx * 3.4 * sd); if (api.collide(EYE.x, EYE.z, 0.6)) { EYE.x += PO2.dx * 3; EYE.z += PO2.dz * 3; } C.cut(); speech(F.retry ? pick(['"You again. I had you down as a saving."', '"Your post was deleted this morning. Did nobody say?"']) : '"Good evening! I am here to restructure you in person."'); play('nyb.horn', at(CAR.g.position, 26, { gain: 0.8 })); }
      carStep(h, false); pathAt(CAR.s, PO); var g = CAR.g.position; view(EYE.x, EYE.y, EYE.z, g.x, 2.2, g.z, 0, h);
    }

    /* ------------------------------------------------------------ the wreck: he leaves it as he leaves everything, upwards */
    var WR2 = { on: false, cols: [] };
    function wreckInit() {
      film('wreck'); clearRing(); tune('nybossBreak', true); stinger('nybphase', 'impact'); rm('hp'); var v = CAR.v || 6; FILM.v = v; FILM.dir = v < 0 ? -1 : 1; pathAt(CAR.s + v * 0.62, PO); FILM.x = PO.x; FILM.z = PO.z; FILM.yaw = CAR.yaw; FILM.y0 = turn(Math.atan2(PO.dx * CAR.dir, PO.dz * CAR.dir), CAR.yaw); CAR.eng.getWorldPosition(V3); boom(V3.x, V3.y, V3.z, 1.0); C.flare(V3.x, 2.5, V3.z, 0xffa040, 5, 0.6); play('explosion', at(V3, 30, { gain: 0.8 })); play('nyb.skid', at(V3, 24)); lane(0, 0, 0, 0, 1, 1, 0); lane(1, 0, 0, 0, 1, 1, 0);
      BK.forEach(function (b) { if (b.st === 'dead') return; b.st = 'escort'; var d = wrap(b.s - CAR.s); if (d > PL / 2) d -= PL; if (d * (CAR.dir || 1) < 5) b.g.visible = false; }); CAR.turnT = -1;   // those behind would ride through him: behind the cut they have gone
      findEye(FILM.x, 3, FILM.z, FILM.yaw + FILM.y0, [[0.75, 11.5, 1.7], [-0.75, 11.5, 1.7], [0.45, 12, 2], [-0.45, 12, 2], [1.1, 10.5, 2], [-1.1, 10.5, 2], [0.2, 13, 2.4], [2.4, 11, 2.2], [-2.4, 11, 2.2]], EYE); HE.x = FILM.x; HE.z = FILM.z; HE.y = 26; SHK = 0.25; C.cut();
    }
    function wreckStep(h, t) {
      var g = CAR.g.position, k, p; if (t < 1.4) { k = FILM.v * Math.pow(1 - t / 1.4, 1.26) ; CAR.v = k; CAR.s += k * h; pathAt(CAR.s, PO); g.set(PO.x, 0, PO.z); CAR.yaw = FILM.yaw + FILM.y0 * smooth(t); CAR.g.rotation.y = CAR.yaw; CAR.wheels.forEach(function (w) { w.spin.rotation.x += k * CAR.dir / WR * h; }); }
      CAR.eng.getWorldPosition(V3); blaze(V3, h, t > 4.4 ? 1.5 : 1); lampAt('fire', V3.x, V3.y + 1.2, V3.z, 4.5 + 0.6 * Math.sin(total * 15)); lampAt('head', g.x, 7, g.z, t > 1.2 && t < 4.4 ? 2.2 : 0); lampAt('under', 0, 0, 0, 0); lampAt('key', (g.x + EYE.x) / 2, 3.4, (g.z + EYE.z) / 2, 1.6); loop('nyb.fire', V3, 16, 0.9);
      BK.forEach(function (b) { if (b.st === 'escort' && b.g.visible) { b.s = wrap(b.s + 13 * h * (CAR.dir || 1)); pathAt(b.s, PO2); b.g.position.set(PO2.x + PO2.dz * b.lat, 0, PO2.z - PO2.dx * b.lat); b.yaw = Math.atan2(PO2.dx * CAR.dir, PO2.dz * CAR.dir); b.g.rotation.set(0, b.yaw, 0); if (t > 2.6) b.g.visible = false; } });
      if (t > 0.5 && FILM.said < 1) { FILM.said = 1; speech('"This is not a crash. It is a managed transition."', 2.4); } if (t < 1.6) MAN.pose = 'hold'; else if (t < 2.7) MAN.pose = 'up'; if (FILM.step < 2) MAN.g.rotation.y += turn(Math.atan2(EYE.x - g.x, EYE.z - g.z) - CAR.yaw, MAN.g.rotation.y) * Math.min(1, h * 6);
      // down comes the helicopter, with a ladder
      if (t > 1.0) { if (!HE.g.visible) { HE.g.visible = true; HE.lad.visible = true; HE.yaw = CAR.yaw + 0.5; HE.rig.rotation.set(0, 0, 0); HE.g.rotation.set(0.05, HE.yaw, 0.04); play('nyb.ladder', at(g, 20, { delay: 0.5 })); } var y = t < 2.7 ? lerp(26, 11.3, span(t, 1.0, 2.5)) : lerp(11.3, 25, Math.pow(clamp((t - 2.9) / 2.6, 0, 1), 1.5)), out = Math.pow(clamp((t - 2.9) / 2.8, 0, 1), 2) * 12; HE.x = g.x + Math.sin(HE.yaw) * out; HE.z = g.z + Math.cos(HE.yaw) * out; HE.y = y; HE.g.position.set(HE.x - Math.sin(CAR.yaw) * 0.9, y, HE.z - Math.cos(CAR.yaw) * 0.9); HE.lad.rotation.x = 0.06 * Math.sin(t * 3) - out * 0.02; rotors(h, 1); loop('nyb.rotor', HE.g.position, 16, 1); C.wind(HE.x, HE.z, 22, 0.8 * span(t, 1.2, 2.2)); }
      if (t > 2.35 && once(2)) { HE.lad.add(MAN.g); MAN.g.position.set(0, -8.4, 0.35); MAN.g.rotation.set(0, turn(Math.atan2(EYE.x - g.x, EYE.z - g.z), HE.yaw), 0); MAN.pose = 'cling'; play('ui.tick', { gain: 0.5 }); }
      if (FILM.step >= 2) { MAN.g.position.y = lerp(-8.6, -7.4, span(t, 2.35, 2.9)); if (t > 2.9 && FILM.said < 2) { FILM.said = 2; speech('"I am not leaving you. I am being promoted."', 2.6); } }
      if (t > 3.6) CAR.driver.visible = false; if (t > 4.4 && once(3)) { carBlow(true); caption('THE DRIVER IS FINE', 'he was agency staff', 2.2); }
      var up = span(t, 2.6, 4.2) * (1 - span(t, 4.25, 4.6)); view(EYE.x, EYE.y, EYE.z, lerp(g.x, HE.x, up * 0.6), lerp(2.4, HE.y - 6, up), lerp(g.z, HE.z, up * 0.6), 0, h);
    }
    function clearRing() { WEAK.forEach(function (t) { t.mats[0].color.setRGB(0.1, 0.1, 0.1); t.show.forEach(function (m) { m.visible = false; }); }); BK.forEach(function (b) { b.ring.visible = false; }); }
    function carBlow(loud) {                                                  // and the car goes up. What is left stays there
      var g = CAR.g.position; if (WR2.on) return; WR2.on = true; if (loud) { boom(g.x, 1.6, g.z, 1.9); boom(g.x - Math.sin(CAR.yaw) * 2.5, 1.2, g.z - Math.cos(CAR.yaw) * 2.5, 1.2); C.flare(g.x, 3, g.z, 0xffa040, 8, 0.9); chunks(g.x, 1.5, g.z, 26, 11, 17); pages(g.x, 2, g.z, 34, 8, 17); play('explosion', at(g, 34)); play('explosion', at(g, 30, { delay: 0.18, pitch: -4, gate: 0, gain: 0.7 })); SHK = 0.55; shake(0.2, 0.5); }
      CAR.rig.rotation.set(0.05, 0, -0.10); CAR.rig.position.y = -0.22; CAR.bon.rotation.x = -1.9; CAR.wheels.forEach(function (w, i) { w.tyre.visible = w.ring.visible = false; w.p.position.y = 0.36; if (i === 0) w.hub.scale.setScalar(0.001); }); CAR.eng.visible = true; CAR.driver.visible = false; CAR.engMat.color.setRGB(0.5, 0.35, 0.3);
      [-2.6, 0, 2.6].forEach(function (d) { var c = { x: g.x + Math.sin(CAR.yaw) * d, z: g.z + Math.cos(CAR.yaw) * d, r: 1.55, h: 1.7 }; api.colliders.push(c); WR2.cols.push(c); });
    }
    function wreckGone() { WR2.cols.forEach(function (c) { var i = api.colliders.indexOf(c); if (i >= 0) api.colliders.splice(i, 1); }); WR2.cols = []; WR2.on = false; }
    function wreckBurn(h) { if (!WR2.on || phase === 'wreck') return; CAR.eng.getWorldPosition(V3); if (camera.position.distanceTo(V3) < 60) blaze(V3, h * (C.quality > 0 ? 0.6 : 0.3), 1.0); if (F && F.ph === 2 && left('eng')) lampAt('fire', V3.x, V3.y + 1.2, V3.z, 3.4 + 0.5 * Math.sin(total * 15)); loop('nyb.fire', V3, 9, 0.7); }
    function toHeli() { carBlow(false); BK.forEach(function (b) { b.g.visible = false; }); sitHeli(); heliInit(Math.atan2(HE.x || 1, HE.z || -16)); HE.x = clamp(CAR.g.position.x, -14, 14); HE.z = CAR.g.position.z; HE.y = 18; HE.yaw = CAR.yaw; HE.tailDead = false; LIT.x = HE.x; LIT.z = HE.z * 0.5; }

    /* ------------------------------------------------------------ the lake receives a helicopter; the canopy opens over the town */
    function lakeInit() { film('lake'); tune('nybossBreak', true); stinger('nybphase', 'impact'); rm('hp'); clearRing(); FILM.p = HE.g.position.clone(); FILM.yaw = HE.yaw; MAN.g.visible = false; play('nyb.whine'); findEye(LAKE.x, 2.6, LAKE.z - 1, 0, [[mx(0.53), 16.5, 2.7], [mx(-0.4), 16.5, 2.7], [mx(0.2), 16.5, 2.7], [mx(0.75), 16, 2.7], [mx(-0.65), 16, 2.7], [0, 16.5, 2.7], [mx(0.95), 15.5, 2.7], [mx(-0.9), 15.5, 2.7], [mx(0.3), 15, 5], [mx(-0.3), 15, 5], [mx(0.4), 18, 8]], EYE); C.cut(); HE.lad.visible = HE.pilot.visible = false; HE.sunk = false; }
    function sink(loud) { if (HE.sunk) return; HE.sunk = true; HE.g.visible = true; HE.g.position.set(LAKE.x, 0.9, LAKE.z); HE.g.rotation.set(0.86, mx(0.7), 0.16); HE.rot.rotation.y = 0.4; HE.trot.rotation.x = 0.3; if (!loud) return; var i; for (i = 0; i < (TOUCH ? 40 : 90); i++) { var a = rand(0, TAU), s = rand(1, 9); fx(i % 3 ? 2 : 0, WATER[i % 2], LAKE.x + Math.cos(a) * 2, 0.3, LAKE.z + Math.sin(a) * 2, Math.cos(a) * s, rand(6, 19), Math.sin(a) * s, rand(0.8, 1.7), i % 3 ? 0.10 : 0.6, i % 3 ? 0.05 : 2.4, 16, 0.4, 0.5); } boom(LAKE.x, 2, LAKE.z, 1.5); C.flare(LAKE.x, 4, LAKE.z, 0xffa040, 7, 0.9); play('nyb.splash', at({ x: LAKE.x, y: 1, z: LAKE.z }, 40)); play('explosion', at({ x: LAKE.x, y: 1, z: LAKE.z }, 30, { gain: 0.7 })); SHK = 0.5; }
    function lakeStep(h, t) {
      var g = HE.g.position, k, T1 = 2.9; wreckBurn(h);
      if (t < T1) { k = t / T1; var e = smooth(k * 0.9 + 0.1 * k); g.set(lerp(FILM.p.x, LAKE.x, e) + Math.sin(t * 4.4) * 3 * (1 - k), lerp(FILM.p.y + 3 * Math.sin(k * PI), 1.2, k * k * k), lerp(FILM.p.z, LAKE.z, e)); HE.g.rotation.set(0.15 + 0.5 * k * k, FILM.yaw + t * t * 1.9, 0.25 * Math.sin(t * 5)); rotors(h, 1); blaze(g, h, 1.7); lampAt('fire', g.x, g.y, g.z, 6); lampAt('key', 0, 0, 0, 0); lampAt('head', 0, 0, 0, 0); loop('nyb.rotor', g, 24, 1); view(EYE.x, EYE.y, EYE.z, lerp(g.x, LAKE.x, 0.35), Math.max(3, g.y * 0.8), lerp(g.z, LAKE.z, 0.35), 0, h); if (t > 0.35 && !FILM.said) { FILM.said = 1; caption('MAINTENANCE HAD BEEN DEFERRED', 'for eleven years. The pilot swam.', 2.6); } return; }
      if (!HE.sunk) sink(true); V3.set(LAKE.x, 2.2, LAKE.z - 1); blaze(V3, h, 1.5); lampAt('fire', LAKE.x, 3, LAKE.z, 5 + 0.6 * Math.sin(total * 15)); loop('nyb.fire', V3, 20, 0.8); C.wind(LAKE.x, LAKE.z, 9, Math.max(0, 0.8 - (t - T1)));
      if (t < 3.95) { view(EYE.x, EYE.y, EYE.z, LAKE.x, 2.6, LAKE.z, 0, h); return; }
      if (once(2)) { chuteInit(mx(-1), 27, 15); CHU.yaw = 0; hang(); CHU.top.scale.set(0.10, 1.3, 0.10); CHU.cl.forEach(function (c) { c.p.scale.setScalar(0.001); }); findEye(CHU.x, 21, CHU.z, 0, [[mx(0.5), 18, 17], [mx(-0.5), 18, 17], [mx(0.2), 18, 17], [mx(-0.2), 18, 17], [mx(0.9), 18, 17], [mx(-0.9), 18, 17], [mx(1.3), 18, 17], [mx(-1.3), 18, 17], [mx(2.2), 18, 17], [mx(-2.2), 18, 17], [PI, 18, 17]], EYE); C.cut(); SHK = 0; C.aim(CHU.g); C.phase(3); }
      if (t > 4.5 && once(3)) { play('nyb.chute', at(CHU.g.position, 40)); burst(2, GOLDH, CHU.x, CHU.g.position.y + CY, CHU.z, 40, 13, 9, 1.1, 0.07, 0.02, 6); }
      k = clamp((t - 4.5) / 0.5, 0, 1); var o = k <= 0 ? 0 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 5.5); CHU.top.scale.set(lerp(0.10, 1, o), lerp(1.3, 1, o), lerp(0.10, 1, o)); CHU.cl.forEach(function (c) { c.p.scale.setScalar(Math.max(0.001, span(t, 4.8, 5.2))); });
      CHU.y = t < 4.5 ? 27 - (t - 3.95) * 9 : lerp(22, 17.5, 1 - Math.pow(1 - clamp((t - 4.5) / 2.9, 0, 1), 1.6)); CHU.g.position.set(CHU.x, CHU.y, CHU.z); CHU.g.rotation.set(0.10 * Math.sin(t * 2), mx(0.35), 0.07 * Math.cos(t * 1.7)); plates(CHU, EYE); lampAt('key', CHU.x + mx(2), CHU.y - 1, CHU.z + 5, 3.4); lampAt('head', CHU.x, CHU.y + 5, CHU.z, 3); if (t > 5.2 && FILM.said < 2) { FILM.said = 2; speech('"The exit package was agreed before I arrived."', 2.6); }
      view(EYE.x, EYE.y, EYE.z, CHU.x, CHU.y + 3.7, CHU.z, 0, h);
    }
    function toChute() { sink(false); MAN.g.visible = true; var x = CHU.x, y = CHU.y, z = CHU.z, was = FILM && FILM.step >= 2; if (!was) { x = mx(-1); y = 18; z = 14; } chuteInit(x, Math.min(y, 18), z); hang(); CHU.yaw = 0; if (CH2) { CH2.g.visible = true; CH2.yy = undefined; CH2.top.scale.setScalar(1); INT.pose = 'hang'; } C.aim(CHU.g); }

    /* ------------------------------------------------------------ the end of the post */
    var FORM = null, HER = null, LAND = { x: 40, z: -5.6 };
    function endInit() {
      film('end'); self.ended = true; music('silence'); rm('hp'); rm('sub'); clearRing(); dark(); var p = CHU.g.position; FILM.x = p.x; FILM.y = p.y; FILM.z = p.z; FILM.yaw = CHU.yaw || 0; HER = null; (api.npcs || []).forEach(function (n) { if (/finance/i.test((n.id || '') + (n.name || '') + (n.title || ''))) HER = n; }); HER = HER || (api.npcs || [])[1] || null; var hx = HER ? HER.x : mx(44), hz = HER ? HER.z : -8; LAND.x = hx - mx(4.2); LAND.z = hz + 1.6; FILM.hx = hx; FILM.hz = hz; if (HER && HER.mesh) FILM.hy = HER.mesh.rotation.y;
      play('nyb.rip', at(p, 40)); burst(2, GOLDH, p.x, p.y + 3, p.z, 40, 9, 8, 1, 0.07, 0.02, 9); pages(p.x, p.y + 2.5, p.z, 16, 5, 6); CHU.last.visible = false; findEye(p.x, p.y + 1, p.z, FILM.yaw, [[0.35, 12, 3], [-0.35, 12, 3], [0.8, 12, 3], [-0.8, 12, 3], [0, 15, 4], [0.35, 8, 2.5], [-0.35, 8, 2.5], [1.3, 10, 3], [-1.3, 10, 3], [0.6, 9, 6], [-0.6, 9, 6], [0.5, 10, 10], [2, 14, 16]], EYE); C.cut(); MAN.pose = 'hang'; if (CH2) FILM.iy = CH2.yy;
    }
    function toLand() { if (MAN.g.parent !== scene) scene.add(MAN.g); var y = Math.atan2(FILM.hx - LAND.x, FILM.hz - LAND.z); MAN.g.position.set(LAND.x, 0, LAND.z); function open(x, z, a) { return FILM && FILM.step >= 2 ? a + clamp(turn(Math.atan2(EYE.x - x, EYE.z - z), a), -0.8, 0.8) : a; } MAN.g.rotation.set(0, open(LAND.x, LAND.z, y), 0); MAN.g.visible = true; MAN.pose = 'stand'; MAN.nod = 0; if (HER && HER.mesh) HER.mesh.rotation.y = open(FILM.hx, FILM.hz, y + PI); }
    function endStep(h, t) {
      var k, T1 = 1.15, T2 = 3.5, g = CHU.g.position; wreckBurn(h); if (HE.sunk && Math.random() < 0.5) { V3.set(LAKE.x, 2.2, LAKE.z - 1); blaze(V3, h, 1.4); } if (CH2 && CH2.g.visible) { FILM.iy += h * 7; CH2.g.position.y = FILM.iy; if (FILM.iy > 60) CH2.g.visible = false; }
      CHU.cl.forEach(function (c) { c.p.visible = false; });
      if (t < T1) { k = t / T1; CHU.small.p.position.y -= 7 * h * k; CHU.small.p.rotation.z += 3 * h; CHU.top.scale.set(1 - 0.35 * k * k, 1 + 0.15 * k, 1 - 0.35 * k * k); CHU.top.rotation.z = 0.5 * k * k; g.y = FILM.y - 1.2 * k * k * k; MAN.pose = k > 0.35 ? 'up' : 'hang'; MAN.nod = k > 0.35 ? 0.1 : -0.35; lampAt('key', lerp(EYE.x, g.x, 0.6), g.y + 1, lerp(EYE.z, g.z, 0.6), 3); view(EYE.x, EYE.y, EYE.z, g.x, g.y + 1.6, g.z, 0, h); if (t > 0.45 && !FILM.said) { FILM.said = 1; speech('"Ah."', 0.9); } return; }
      if (once(1)) { CHU.cl.forEach(function (c) { c.lines.visible = false; }); CHU.last.visible = true; CHU.last.scale.set(0.62, 1, 0.62); CHU.small.p.visible = false; CHU.small.p.position.set(0, 2.55, 0); CHU.small.p.rotation.z = 0; var yh = Math.atan2(LAND.x - FILM.hx, LAND.z - FILM.hz); findEye((LAND.x + FILM.hx) / 2, 1.8, (LAND.z + FILM.hz) / 2, yh, [[1.35, 9.5, 2.3], [-1.35, 9.5, 2.3], [1.1, 9.5, 2.3], [-1.1, 9.5, 2.3], [1.6, 8.5, 2.2], [-1.6, 8.5, 2.2], [0.8, 10, 2.4], [-0.8, 10, 2.4], [1.4, 7, 2.2], [-1.4, 7, 2.2], [1.2, 12, 9], [-1.2, 12, 9]], EYE); C.aim(null); C.cut(); play('whistle', { dur: 2, gain: 0.45 }); }
      var mxm = (LAND.x + FILM.hx) / 2, mzm = (LAND.z + FILM.hz) / 2; lampAt('key', lerp(EYE.x, mxm, 0.55), 3.4, lerp(EYE.z, mzm, 0.55), 2.6); lampAt('head', LAND.x, 5, LAND.z, 1.6); lampAt('under', 0, 0, 0, 0);
      if (t < T2) { k = (t - T1) / (T2 - T1); g.set(LAND.x + mx(-7) * (1 - k), lerp(18, 2.0, k * k * 0.35 + k * 0.65), LAND.z + 6 * (1 - k)); CHU.g.rotation.set(0.12 * Math.sin(t * 5), t * 1.6, 0.16 * Math.cos(t * 4)); CHU.top.scale.set(0.62 + 0.05 * Math.sin(t * 17), 1.15, 0.62 + 0.05 * Math.cos(t * 15)); MAN.pose = 'cling'; var w4 = 1 - k * k * k * k; view(EYE.x, EYE.y, EYE.z, lerp(mxm, g.x, 0.75 * w4), lerp(1.9, g.y - 0.4, 0.92 * w4), lerp(mzm, g.z, 0.75 * w4), 0, h); return; }
      if (once(2)) { CHU.last.visible = false; toLand(); if (CHU.hold.children.length) CHU.hold.remove(MAN.g); play('nyb.book', at(LAND, 24)); play('nyb.rip', at(LAND, 24, { gain: 0.5, pitch: -5 })); burst(0, DUST, LAND.x, 0.3, LAND.z, 14, 6, 1.6, 1, 0.4, 1.7, 0, 2, 0.5); SHK = 0.22; C.finale(true); }
      // the canopy settles over the street behind him
      k = clamp((t - T2) / 2.2, 0, 1); var bx = LAND.x + mx(-7.2), bz = LAND.z + 1.5; CHU.g.rotation.set(0, 0.6, 0); g.set(lerp(LAND.x, bx, smooth(k)), 0, lerp(LAND.z, bz, smooth(k))); CHU.top.position.y = lerp(CY - 2, 0.05, smooth(k)); CHU.top.rotation.set(0, 0, 0.05); CHU.top.scale.set(lerp(0.62, 0.92, k), lerp(1.1, 0.26 + 0.02 * Math.sin(t * 3), smooth(k)), lerp(0.62, 0.86, k)); MAN.pose = 'stand'; MAN.nod = t < 6.6 ? 0.32 : 0.05;
      if (t > 4.0 && FILM.said < 2) { FILM.said = 2; speech('"Golden parachutes are a taxable benefit. Form FIN-7b, in triplicate."', 3.2, 'Research Finance', FIN); FORM.position.set(lerp(FILM.hx, LAND.x, 0.32), 2.0, lerp(FILM.hz, LAND.z, 0.32)); FORM.visible = true; play('nyb.stamp', { delay: 0.3 }); play('nyb.crowd', { gain: 0.9, delay: 0.4 }); }
      if (FORM.visible) { FORM.rotation.y = Math.atan2(EYE.x - FORM.position.x, EYE.z - FORM.position.z); FORM.scale.setScalar(span(t, 4.0, 4.4) * 1.15 + 0.001); FORM.rotation.z = 0.05 * Math.sin(t * 3); }
      if (t > 7.0 && FILM.said < 3) { FILM.said = 3; MAN.pose = 'hold'; speech('"Is there a webinar?"', 1.7); }
      // the year is lit on the last chord of the stinger, 4.1 s in, and has the sky to itself until the title comes
      if (t > 7.6 && once(3)) { stinger('nybvictory', 'victory'); C.year(4.1); FILM.end = t; }
      var up = span(t, 7.8, 10.4); if (t > 14.5 && !dom.end) { dom.end = el('nyb-end', '<canvas></canvas><p>The post will be advertised internally, and filled by a consultant.</p>'); var cv = dom.end.querySelector('canvas'); dom.sign = function () { neonSign(cv, ['POST', 'DISESTABLISHED'], 0.56, 0.10, 0.34); }; dom.sign(); }
      if (dom.end) dom.end.style.opacity = String(span(t, 14.5, 15.2)); if (t > 14.2 && once(4)) [-14, 0, 14].forEach(function (d, i) { C.rocket(LAND.x * 0.6 + d, LAND.z - 8, i % 2 ? 'peony' : 'chrysanthemum'); });
      view(lerp(EYE.x, EYE.x * 0.92, up), EYE.y + up * 5.5, lerp(EYE.z, EYE.z + (EYE.z > LAND.z ? 5 : -5), up), mxm, lerp(1.9, 11.5, up), mzm, 0, h); if (t > 19) setPhase('launch');
    }

    /* ------------------------------------------------------------ and away: the editor's own rocket, from open ground with room round it */
    var ship = null, fired = false;
    function launch() {
      rm('end'); dom.sign = null; rm('cap'); rm('sub'); rm('skip'); if (dom.root) dom.root.classList.remove('is-wide'); self.cinematic = true; self.launching = true; dark(); C.aim(null); if (FORM) FORM.visible = false; if (FILM && FILM.n === 'end' && FILM.step < 2) toLand();
      if (CHU) { CHU.g.visible = false; } var best = null, bc = 1e9;          // the rocket's camera orbits at 11 units, opening out: score each pad by what it would be inside
      [[0, -10], [0, 10], [-20, -10], [20, -10], [-20, 10], [20, 10], [-40, 0], [40, 0], [-30, -10], [30, -10], [-30, 10], [30, 10]].forEach(function (q) { var c = 0, i, g = CAR.g.position; if (Math.hypot(q[0] - g.x, q[1] - g.z) < 8) c += 9; if (Math.hypot(q[0] - LAND.x, q[1] - LAND.z) < 7) c += 3; for (i = 0; i < 12; i++) { var s = i * 0.5, tau = Math.max(0, s - 3.2), a = 0.7 + s * 0.26, d = lerp(11, 32, clamp(tau / 5, 0, 1)); if (api.collide(q[0] + Math.sin(a) * d, q[1] + Math.cos(a) * d, 1.6)) c += 4 - tau; if (api.collide(q[0] + Math.sin(a) * d * 0.5, q[1] + Math.cos(a) * d * 0.5, 0.6)) c += 1.5; } if (c < bc) { bc = c; best = q; } });
      guard(function () { api.teleport(best[0], best[1]); }); try { ship = window.QuestBoss ? window.QuestBoss(api) : null; if (ship) ship.start({ launch: true }); } catch (e) { ship = null; } if (!ship || !ship.active) { ship = null; done(); }
    }
    function done() { if (fired) return; fired = true; self.cinematic = false; guard(function () { api.onBossDefeated(); }); if (self.active) guard(stop); gone(50); }

    /* ------------------------------------------------------------ the order of things */
    function setPhase(n) { phase = n; pT = 0; guard(function () { enter(n); }); }
    function face() { var o = F.ph === 1 ? CAR.g.position : F.ph === 2 ? HE.g.position : CHU.g.position; guard(function () { api.lookAt(o.x, o.y + 1, o.z); }); }
    function enter(n) {
      if (n === 'card') { self.cinematic = true; openCard(); wide(true); rm('skip'); dom.root.classList.remove('is-wide'); tune('nybossBreak', true); music(track()); return; }
      if (n === 'arrive') { film('arrive'); return; }
      if (n === 'fight') { return; }
      if (n === 'wreck') { wreckInit(); return; }
      if (n === 'lake') { lakeInit(); return; }
      if (n === 'end') { endInit(); return; }
      if (n === 'launch') launch();
    }
    // out of a cinematic, however it ended: everything stands where the next part expects it
    function begin(ph) {
      wide(false); FILM = null; subs.length = 0; rm('cap'); self.cinematic = false; camera.up.set(0, 1, 0); camera.rotation.z = 0;
      if (ph === 1) { enterPart(1, F.retry ? 2.2 : 1.6); caption('THE MOTORCADE', TOUCH ? 'A: shoot the tyres. B: jump' : 'shoot the tyres', 3); note('the tyres first'); }
      if (ph === 2) { toHeli(); enterPart(2, 2.2); caption('UNIVERSITY AIR', 'shoot what glows', 3); note('paid for by your overheads'); var p = api.player.position; guard(function () { api.teleport(p.x, p.z); }); }
      if (ph === 3) { toChute(); enterPart(3, 2.2); caption('THE GOLDEN PARACHUTE', 'five clauses hold it up', 3); note('five clauses, in any order'); }
      setPhase('fight'); face(); C.cut();
    }
    function next() { if (phase === 'card') { closeCard(); setPhase('arrive'); } else if (phase === 'arrive') { guard(function () { api.teleport(mx(7.5), 1.5); }); begin(1); } else if (phase === 'wreck') begin(2); else if (phase === 'lake') begin(3); else if (phase === 'end') setPhase('launch'); }
    function canSkip() { return self.active && !ship && (phase === 'card' ? pT >= 1 && ready : (phase === 'arrive' || phase === 'wreck' || phase === 'lake') && pT > 1 || phase === 'end' && pT > 4); }
    function onSkip(e) { if (!canSkip()) return; if (e && e.preventDefault) e.preventDefault(); play('ui.confirm'); next(); }
    function onKey(e) { if (!e || e.repeat || (e.code !== 'KeyF' && e.code !== 'Space' && e.code !== 'Enter') || !canSkip()) return; e.stopPropagation(); onSkip(e); }

    // made behind the card, a piece a frame; then the city's light is put on all of it at once
    var STEPS = [], ready = false, adopted = false;
    function prepare(now) {
      if (built && adopted) { ready = true; STEPS = []; return; }
      function made() { ready = false; var L = ALL.slice(), n = 0, q = []; L.forEach(function (g) { try { var r = C.adopt(g); if (r && r.then) q.push(r); } catch (e) {} }); adopted = true; if (!window.Promise) { ready = true; return; } Promise.all(q).then(function () { ready = true; }, function () { ready = true; }); }
      STEPS = [function () { warm(); }, build, function () { form(); }, function () { made(); park(); }]; if (now) { STEPS.forEach(function (f) { if (!self.failed) step(f); }); STEPS = []; ready = true; }
    }
    // a piece that cannot be made (a phone out of canvas, say): everything of his goes, and quest.js, which looks at self.failed, sends for the year-round boss
    function step(f) { var n = scene.children.length; try { f(); } catch (e) { if (window.console) console.error(e); self.failed = true; STEPS = []; while (scene.children.length > n) scene.remove(scene.children[scene.children.length - 1]); guard(dropModels); FORM = null; adopted = false; } }
    function form() { if (FORM) return; var g = new Geo(); g.box(1.3, 1.72, 0.04, 0, 0, 0, 0x2a1030, { b: 0 }); g.card(1.2, 1.6, CELL.form, 0, 0, 0.03, { k: 1.1 }); FORM = mesh(g, M.card, null); FORM.visible = false; scene.add(FORM); ALL.push(FORM); }
    function warm() { var k = kit(); if (k && k.warm) guard(function () { k.warm(SOUNDS); }); }
    function hideAll() { ALL.forEach(function (g) { g.visible = false; }); if (MAN && MAN.g.parent === scene) MAN.g.visible = false; }
    var goneT = null; function gone(ms) { if (goneT) clearTimeout(goneT); goneT = setTimeout(function () { goneT = null; if (!self.active) guard(function () { dropModels(); FORM = null; adopted = false; }); }, ms); }

    function start(o) {
      o = o || {}; if (self.active) guard(stop); if (goneT) clearTimeout(goneT); goneT = null;
      guard(function () {
        maxHp = clamp(parseInt(o.hp, 10) || 100, 1, 9999); total = 0; pT = 0; F = null; ship = null; fired = false; gates = {}; loops = {}; FILM = null; HER = null;
        self.active = true; self.failed = false; self.cinematic = false; self.ended = false; self.night = true; self.launching = false; self.phaseNo = 1; openDom(); rootClass('qb-on', true); say('lockEnvironment', true); C.phase(1); C.aim(null); C.finale(false);
        window.addEventListener('keydown', onKey, true); api.view.addEventListener('pointerdown', onSkip); guard(function () { api.teleport(mx(7.5), 1.5); });
        prepare(!!(o.retry || o.skipIntro)); if (self.failed) return; if (o.retry || o.skipIntro) { hideAll(); fightInit(1, !!o.retry); lights(); park(); F.retry = !!o.retry; if (o.retry) begin(1); else setPhase('arrive'); return; }
        fightInit(1, false); setPhase('card');
      });
    }
    function stop() {
      guard(function () { window.removeEventListener('keydown', onKey, true); api.view.removeEventListener('pointerdown', onSkip); }); if (ship) { var s = ship; ship = null; guard(function () { if (s.active) s.stop(); }); }
      nearOn(false); guard(closeDom); guard(function () { if (built) { clearShots(); FX.live.length = 0; fxStep(0); SH.l.forEach(function (p, i) { p.on = false; SH.m.setMatrixAt(i, ZERO); }); CH.l.forEach(function (p, i) { p.on = false; CH.m.setMatrixAt(i, ZERO); }); if (FORM) FORM.visible = false; hideAll(); } }); guard(wreckGone); guard(beamOff); guard(function () { if (OWN) OWN.off(); }); guard(lampsOff); if (HE) HE.sunk = false;
      guard(function () { if (HER && HER.mesh && FILM && FILM.hy !== undefined) HER.mesh.rotation.y = FILM.hy; }); C.finale(false); C.aim(null); C.phase(1); guard(function () { if (K) K.stopAll(0.1, 'boss'); }); loops = {}; tune('nybossMuffle', 0);
      guard(function () { camera.rotation.z = 0; camera.up.set(0, 1, 0); }); rootClass('qb-on', false); rootClass('qb-cine', false); if (musicOn) music('silence'); say('setHud', true); say('lockEnvironment', false);
      self.active = false; self.cinematic = false; self.ended = false; self.night = false; self.launching = false; self.phaseNo = 0; phase = ''; F = null; STEPS = []; gone(4000);
    }
    function update(dt, t) {
      if (!self.active || self.failed) return; var h = clamp(+dt || 0, 0, 0.5); total += h; pT += h;
      guard(function () {
        if (ship) { ship.update(dt, t); if (ship) self.cinematic = !!ship.cinematic; if (ship && !ship.active) done(); if (self.active && built) { wreckBurn(h); fxStep(h); } return; }
        if ((dom.fitT = (dom.fitT || 0) - h) <= 0) { dom.fitT = 0.5; fit(); } subStep(h);
        if (phase === 'card') { if (STEPS.length) { if (pT > 0.12) step(STEPS.shift()); if (self.failed) return; if (!STEPS.length) { hideAll(); CAR.g.visible = MAN.g.visible = true; BK.forEach(function (b) { b.g.visible = true; }); lights(); } return; } cardStep(pT); if (CAR) { if (ready && dom.card && !dom.live) { dom.live = true; dom.card.classList.add('is-live'); } parkView(h, pT); poseMan(MAN, h, 0.1); } if (pT >= (ready ? 8.2 : 12)) next(); return; }
        if (!built) return; if (phase === 'arrive') { arriveStep(h, pT); if (pT > 2.9) next(); }
        else if (phase === 'fight') { nearOn(true); fightStep(h); if (phase === 'fight') { wreckBurn(h); if (F.ph === 2) heliLight(); if (F.ph === 3) { chuteLight(); V3.set(LAKE.x, 2.2, LAKE.z - 1); if (camera.position.distanceTo(V3) < 70) blaze(V3, h * 0.5, 1.3); } } }
        else if (phase === 'wreck') { wreckStep(h, pT); if (pT > 6.7) next(); } else if (phase === 'lake') { lakeStep(h, pT); if (pT > 7.6) next(); } else if (phase === 'end') endStep(h, pT);
        if (!self.active || ship || !built) return; plainLight(); poseMan(MAN, h, phase === 'fight' ? (F.ph === 1 ? 0.55 : F.ph === 2 ? 0.8 : 0.45) : phase === 'end' && pT > 3.5 ? 0.12 : 0.6); if (INT && CH2.g.visible) poseMan(INT, h, 0.4);
        warnStep(phase === 'fight' && F && !(F.wait > 0) ? danger() : ''); weakStep(h); seeStep(h); shotStep(h); markStep(h); bandStep(h); indStep(); fxStep(h); sheetStep(h); chunkStep(h); if (OWN) OWN.step();
      });
    }
    self.again = 'RESUBMITTED. HE HAS KEPT THE CAR.';
    // for the tests: read, and go to a part at once
    self._ = function () { return { get phase() { return phase; }, get t() { return pT; }, get total() { return total; }, get F() { return F; }, get weak() { return WEAK; }, get shots() { return SHOT; }, get marks() { return MARK; }, get bands() { return BAND; }, get bikes() { return BK; }, get car() { return CAR; }, get heli() { return HE; }, get chute() { return CHU; }, get lit() { return LIT; }, get fx() { return FX; }, get see() { return SEE; }, get man() { return MAN; }, get ready() { return ready; }, get built() { return built; }, get all() { return ALL; }, get cols() { return WR2.cols; }, get dom() { return dom; }, sounds: SOUNDS, path: function () { return { P: PATH, L: PL, spots: SPOTS }; }, pose: poseMan, park: park, plates: plates, next: next, go: setPhase, part: function (n) { beamOff(); begin(n); }, attack: function (a) { F.wait = 0; attack(a); }, drop: function () { if (goneT) clearTimeout(goneT); goneT = null; dropModels(); FORM = null; adopted = false; } }; };
    return self;
  };
})();
