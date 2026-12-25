/* =============================================================================
   SOUNDS.JS: the sound effects of GRANT THEFT AUTHOR, the New Year's Day level (.dev/newyear/SOUND.md). Loaded by newyear.js, played by street.js.
   Everything is synthesised here from the helpers of fpsfx.js (FPSFX.lib) and played on that engine and its one bus. ES5, touches nothing when loaded but
   FPSFX's list of names, never throws into the host. Without fpsfx.js there is no window.NYSounds, and street.js keeps the plain tones it had.

   Names  ny.*: SHOTS and LOOPS below, each with the event it is for. The dressed town may play any of them through its own kit: k.play('ny.step.wet', o).
          The sounds in NYSounds.HALF are rendered at double speed, to take half the memory: play those with rate 0.5 (NYSounds.rate(name) says which: 0.5 or 1).
          ny.chime and ny.task are in F (the street); pitch 2 puts them in G (the drive).
   Level  LUFS is where each sound sits by itself: K-weighted, its loudest 400 ms, at gain 1, near and in the middle. The street's tune and the drive's are both
          at -14. Whatever goes on all the time (steps, beds, engine, knocks) is meant to add up to 9 dB under that or less; single events stay below the tune itself.

   NYSounds.warm(kit, go())   renders every buffer on a thread of its own (or, without one, in the browser's idle moments), one sound at a time, while go() is true: from the
                              first key on, behind the loading; what is not ready when that ends is made while he plays, in the order it will be wanted
   var S = NYSounds({ kit, on(), listener })      -> the level's desk, or null. on(): is the music wanted; listener: the camera
     S.ev(name, p, o)   something happened: 'ny.' + name, from the place p {x, y, z} if there is one. o as in fpsfx.js. Sounds whatever the music button says
     S.bed(name, p, o)  the same for footsteps and what is only there for the air: nothing when the music is off
     S.loop(name, gain, p, pitch)   every frame: a loop at that gain (0 lets it go). It dies by itself half a second after the frames stop
     S.engine(on)       the car's engine: live oscillators into the same bus, because a recording played faster and slower cannot take load without changing its whole size
     S.drive(dt, v, thr, slow)      every frame: metres a second, throttle 0..1, and the film's speed 0..1. Works out gear and revs; plays the gear change and the overrun
     S.ev('accept') and S.ev('reject') are little tunes made of ny.chime, for when the music is off
     S.off(last)        all of it, gently; last: a sound to leave on
   ============================================================================= */
(function () {
  'use strict';
  var F = window.FPSFX, X = F && F.add && F.lib; if (!X) return;
  var TAU = X.TAU, clamp = X.clamp, env = X.env, perc = X.perc, tone = X.tone, fm = X.fm, modes = X.modes, white = X.white, crinkle = X.crinkle, pops = X.pops, filt = X.filt,
      lp1 = X.lp1, hp1 = X.hp1, amp = X.amp, drive = X.drive, mixIn = X.mixIn, add = X.add, room = X.room, voice = X.voice, smooth = X.smooth, norm = X.norm, HALF = {};

  /* ------------------------------------------------------------ figures that several sounds share */
  // a puff of filtered noise: type, frequency (or envelope), q, amplitude envelope
  function puff(c, t, d, type, f, q, e, g) { var n = white(c, d); filt(c, n, type, f, q); amp(c, n, e); add(c, n, t, g); }
  function thud(c, t, f0, f1, d, g) { var s = tone(c, d * 4, 'sin', env([0, f0, d * 1.6, f1], true)); amp(c, s, perc(0.0015, d)); add(c, s, t, g); }
  function paper(c, t, d, dens, f, g, e) { var p = crinkle(c, d, dens, 0.0022); filt(c, p, 'bp', f, 0.7); lp1(c, p, 4200); amp(c, p, e || perc(0.004, d * 0.35)); add(c, p, t, g); }
  function swell(d, up) { return function (t) { var k = t / d; return k < up ? Math.pow(k / up, 1.6) : k > 1 ? 0 : Math.pow(1 - (k - up) / (1 - up), 1.5); }; }
  function click(c, t, f, g) { var m = modes(c, 0.03, f, [1, 1.62, 2.37], [1, 0.5, 0.3], [0.004, 0.003, 0.002]); add(c, m, t, g); puff(c, t, 0.008, 'bp', f * 1.3, 1, perc(0.0002, 0.0012), g * 0.5); }
  function drops(c, t, d, dens, f0, f1, g) { add(c, pops(c, d, dens, { f0: f0, f1: f1, tau0: 0.002, tau1: 0.008, a0: 0.15, a1: 1 }), t, g); }
  // small hard bits (glass, keys): n of them from t on, thinning out over `span`; each a struck piece between f0 and f1
  function bits(c, t, n, span, thin, f0, f1, ratios, t0, t1, g) { for (var i = 0; i < n; i++) { var u = Math.pow(c.r(), thin), a = c.rs(t0, t1); add(c, modes(c, a * 6, c.rs(f0, f1), ratios, [1, 0.55, 0.3], [a, a * 0.7, a * 0.45]), t + u * span, g * c.rs(0.35, 1) * (1 - 0.55 * u)); } }
  // air: noise above f, no brighter than `top`, that follows e. What is heard of the sea and of wet tyres over a tune that is full below 2 kHz
  function hiss(c, d, f, top, e, g) { var n = white(c, d); filt(c, n, 'hp', f, 0.7); lp1(c, n, top); amp(c, n, e); add(c, n, 0, g); }
  // a soft electric-piano note: the level's own colour for anything tuned
  function ep(c, t, f, d, g) { var a = fm(c, d, f, 1, env([0, 1.1, d * 0.5, 0.25])), b = tone(c, d, 'sin', f * 2.003); amp(c, b, perc(0.003, d * 0.1)); mixIn(a, b, 0.25); amp(c, a, perc(0.005, d * 0.24)); add(c, a, t, g); }
  // somebody murmuring through a closed mouth, or nearly: syllables, no words
  function mumble(c, d, f0, sc, rate, seed) {
    var V = ['uh', 'o', 'e', 'a', 'er', 'u', 'i', 'uh'], p = [], t = 0, i = seed; while (t < d) { p.push(t, V[i++ * 5 % 8]); t += 0.12 + 0.12 * c.r(); }
    var s = smooth(c, d, rate), w = smooth(c, d, 3), h = smooth(c, d, 0.9);
    return voice(c, d, { f0: function (x) { return f0 * (1 + 0.13 * w(x)); }, vowel: path(p), scale: sc, tilt: 1100, breath: 0.12, body: 0.2, amp: function (x) { return Math.max(0, 0.42 + 0.75 * s(x)) * (h(x) > -0.45 ? 1 : 0.12); } });
  }
  var VOW = { a: [730, 1090, 2440, 3400], uh: [640, 1190, 2390, 3300], e: [530, 1840, 2480, 3500], i: [270, 2290, 3010, 3700], o: [570, 840, 2410, 3300], u: [300, 870, 2240, 3300], er: [490, 1350, 1690, 3300] };
  function path(q) { var out = [0, 0, 0, 0], m = q.length; return function (t) { var k = 0, j; while (k < m - 2 && t >= q[k + 2]) k += 2; var A = VOW[q[k + 1]], B = k + 2 < m ? VOW[q[k + 3]] : A, u = k + 2 < m ? clamp((t - q[k]) / (q[k + 2] - q[k]), 0, 1) : 0; for (j = 0; j < 4; j++) out[j] = A[j] + (B[j] - A[j]) * u; return out; }; }
  function grunt(c, t, d, f0, f1, v, sc, g) { var y = voice(c, d, { f0: env([0, f0, d, f1], true), vowel: path([0, v[0], d, v[1]]), scale: sc, tilt: 1300, breath: 0.25, amp: env([0, 0, 0.018, 1, d * 0.5, 0.7, d, 0]) }); lp1(c, y, 2200); add(c, y, t, g); }

  /* ------------------------------------------------------------ one-shots: name: [what for, seconds, LUFS, how, extras]. whole: rendered at its own speed, see above */
  var SHOTS = {
    // the title and the loading
    'press': ['the title: a key goes down and the hotel sign strikes, twice, and holds', 0.95, -24, function (c) {
      [[0, 0.05, 0.5], [0.11, 0.04, 0.4], [0.2, 0.7, 1]].forEach(function (k) { var b = tone(c, k[1], 'sqr', 100, { pw: 0.3 }); filt(c, b, 'bp', 900, 0.8); amp(c, b, k[1] > 0.5 ? env([0, 1, 0.08, 0.5, 0.7, 0]) : env([0, 1, k[1], 0.6])); add(c, b, k[0], 0.4 * k[2]); click(c, k[0], 1300, 0.5 * k[2]); });
      thud(c, 0, 120, 60, 0.05, 0.9); }],
    'line': ['the loading: the next line of the paperwork, a card turned over', 0.1, -36, function (c) { paper(c, 0, 0.07, 900, 1500 + 200 * c.v, 0.7, perc(0.002, 0.018)); thud(c, 0.022, 210 + 20 * c.v, 120, 0.012, 0.7); }, { variants: 3, vary: 1, gate: 0.12, whole: 1 }],
    'sorry': ['the title: no level for this machine; the sign goes out', 0.9, -24, function (c) {
      var b = tone(c, 0.8, 'sqr', env([0, 100, 0.5, 98, 0.8, 60]), { pw: 0.3 }), s = smooth(c, 0.8, 22); filt(c, b, 'bp', 800, 0.8); amp(c, b, function (t) { return (s(t) > -0.1 + t * 0.7 ? 1 : 0.08) * (1 - t / 0.8); }); add(c, b, 0, 0.6); click(c, 0.52, 700, 0.6); thud(c, 0.53, 100, 48, 0.06, 1); }],
    'page': ['leaving: the closing card, or SKIP; a page turned', 0.36, -29, function (c) { puff(c, 0, 0.3, 'bp', env([0, 700, 0.12, 1900, 0.3, 1100], true), 0.8, swell(0.3, 0.45), 0.8); paper(c, 0.03, 0.3, 500, 1700, 0.8, swell(0.3, 0.5)); thud(c, 0.27, 170, 90, 0.014, 0.4); }, { whole: 1 }],
    // the opening
    'gust': ['the wind gets up: the opening, and a report that blows away (softer)', 2.6, -22, function (c) {
      var s = smooth(c, 2.5, 6); puff(c, 0, 2.5, 'bp', function (t) { return 330 + 620 * Math.pow(Math.sin(Math.PI * clamp(t / 2.4, 0, 1)), 1.5) + 130 * s(t); }, 1.4, swell(2.5, 0.3), 1); puff(c, 0, 2.5, 'bp', function (t) { return 760 + 520 * Math.sin(Math.PI * clamp(t / 2.4, 0, 1)) + 150 * s(t); }, 3, swell(2.5, 0.36), 0.3); puff(c, 0, 2.4, 'lp', 240, 0.7, swell(2.4, 0.3), 0.7); }, { gate: 0.5, rate: 16000 }],
    'flurry': ['the opening: five reports and forty scraps leave nine hands', 1.5, -23, function (c) { paper(c, 0, 1.45, env([0, 120, 0.25, 1200, 0.9, 420, 1.45, 30]), 1700, 1, swell(1.45, 0.2)); for (var i = 0; i < 11; i++) { var t = 0.05 + c.r() * 1.0, r = c.rs(17, 34), f = white(c, 0.2); filt(c, f, 'bp', c.rs(700, 1500), 1); amp(c, f, (function (r) { return function (x) { return Math.pow(0.5 + 0.5 * Math.sin(TAU * r * x), 4) * (1 - x / 0.2); }; })(r)); add(c, f, t, 0.5); } }],
    'task': ['something new to do: a sheet laid on the desk and two soft notes, up a fourth', 0.95, -23, function (c) { paper(c, 0, 0.12, 700, 1500, 0.3); thud(c, 0.03, 150, 80, 0.02, 0.35); ep(c, 0.02, 261.63, 0.6, 0.6); ep(c, 0.14, 349.23, 0.8, 0.8); room(c, c.out, { rt: 0.5, size: 1, damp: 0.5, mix: 0.2, tone: 2500 }); }, { gate: 0.3 }],
    // on foot
    'step.wet': ['his foot on the wet road', 0.17, -29, function (c) { var v = c.v; thud(c, 0, 118 - 6 * v, 62, 0.013, 0.75); puff(c, 0.002, 0.13, 'bp', env([0, 620 + 70 * v, 0.03, 1250 + 90 * v, 0.13, 800], true), 0.9, perc(0.004, 0.022 + 0.003 * v), 0.75); drops(c, 0.018, 0.13, env([0, 200, 0.13, 20]), 700, 1700, 0.3); puff(c, 0.055 + 0.005 * v, 0.05, 'bp', 1500, 1, perc(0.003, 0.012), 0.25); }, { variants: 5, vary: 1.2, gate: 0.09, whole: 1 }],
    'step.pave': ['his foot on the paving: a heel, then a sole', 0.14, -29, function (c) { var v = c.v; thud(c, 0, 150 + 9 * v, 80, 0.009, 0.7); add(c, modes(c, 0.05, 520 + 37 * v, [1, 1.83, 2.9], [1, 0.45, 0.2], [0.006, 0.004, 0.003]), 0, 0.42); puff(c, 0.001, 0.03, 'bp', 1300 + 110 * v, 0.8, perc(0.0006, 0.005), 0.4); puff(c, 0.044 + 0.004 * v, 0.07, 'bp', 1050 + 90 * (4 - v), 0.8, perc(0.003, 0.014), 0.3); }, { variants: 5, vary: 1.2, gate: 0.09, whole: 1 }],
    'step.them': ['a reviewer\'s sensible shoe', 0.12, -32, function (c) { var v = c.v; thud(c, 0, 105 + 8 * v, 58, 0.013, 0.9); puff(c, 0, 0.09, 'bp', 480 + 90 * v, 0.9, perc(0.002, 0.014), 0.5); puff(c, 0.05, 0.05, 'bp', 900 + 60 * v, 0.9, perc(0.003, 0.01), 0.2); }, { variants: 4, vary: 2, gate: 0.055, poly: 3, whole: 1 }],
    'jump': ['he jumps: a scuff and his jacket', 0.24, -28, function (c) { var v = c.v; puff(c, 0, 0.05, 'bp', 800 + 100 * v, 0.9, perc(0.002, 0.012), 0.6); puff(c, 0.015, 0.2, 'bp', env([0, 380, 0.1, 900 + 80 * v, 0.2, 600], true), 1, swell(0.2, 0.35), 0.8); thud(c, 0, 110, 70, 0.014, 0.4); }, { variants: 2, vary: 1, whole: 1 }],
    'land': ['he lands, both feet, in the wet', 0.28, -26, function (c) { thud(c, 0, 125, 50, 0.028, 1); thud(c, 0.022 + 0.005 * c.v, 140, 60, 0.02, 0.5); puff(c, 0.002, 0.16, 'bp', env([0, 1300, 0.15, 520], true), 0.8, perc(0.003, 0.032), 0.55); drops(c, 0.03, 0.22, env([0, 220, 0.22, 10]), 650, 1700, 0.35); }, { variants: 2, vary: 1, whole: 1 }],
    'throwing': ['a rebuttal is thrown: sleeve and paper', 0.26, -28, function (c) { puff(c, 0, 0.22, 'bp', env([0, 450, 0.11, 1500 + 150 * c.v, 0.22, 700], true), 1.3, swell(0.22, 0.5), 1); paper(c, 0.01, 0.1, 600, 1800, 0.35); }, { variants: 2, vary: 1.2 }],
    'swat': ['a rebuttal at arm\'s length: a rolled-up journal through the air', 0.26, -27, function (c) { var r = 46 + 6 * c.v; puff(c, 0, 0.23, 'bp', env([0, 300, 0.12, 1050, 0.23, 420], true), 1.2, function (t) { return swell(0.23, 0.55)(t) * (0.75 + 0.25 * Math.sin(TAU * r * t)); }, 1); puff(c, 0.02, 0.18, 'lp', 260, 0.7, swell(0.18, 0.5), 0.5); }, { variants: 2, vary: 1.2 }],
    'ball': ['a paper ball that hit nobody', 0.12, -33, function (c) { paper(c, 0, 0.09, 1100, 1500 + 200 * c.v, 0.8, perc(0.001, 0.016)); thud(c, 0, 240, 150, 0.008, 0.5); }, { variants: 2, vary: 2 }],
    'thump': ['a reviewer rebutted: the folder, the reviewer, the pages, a small loss of breath', 0.42, -24, function (c) { var v = c.v; puff(c, 0, 0.05, 'bp', 1150 + 130 * v, 0.7, perc(0.0006, 0.009), 1); thud(c, 0, 165 - 12 * v, 58, 0.04, 1); paper(c, 0.012, 0.3, env([0, 900, 0.3, 60]), 1500 + 120 * v, 0.5); grunt(c, 0.035, 0.14, 150 + 22 * v, 100 + 12 * v, ['uh', 'u'], 0.95, 0.42); }, { variants: 3, vary: 1.2, gate: 0.06, poly: 3 }],
    'fall': ['a reviewer comes down on wet paving; so does the clipboard', 0.5, -28, function (c) { var v = c.v; thud(c, 0, 100 - 8 * v, 46, 0.045, 1); puff(c, 0, 0.2, 'lp', env([0, 900, 0.2, 260], true), 0.8, perc(0.004, 0.045), 0.6); drops(c, 0.04, 0.2, 90, 600, 1500, 0.2); [0.13 + 0.03 * v, 0.24 + 0.02 * v, 0.3 + 0.02 * v].forEach(function (t, i) { add(c, modes(c, 0.06, 390 + 60 * v, [1, 2.1, 3.3], [1, 0.4, 0.2], [0.011, 0.007, 0.004]), t, 0.3 / (i + 1)); }); }, { variants: 2, vary: 1.5, poly: 3 }],
    'getup': ['a reviewer gets up again, unpersuaded', 0.55, -33, function (c) { var s = smooth(c, 0.5, 14); puff(c, 0, 0.5, 'bp', 700 + 90 * c.v, 0.8, function (t) { return swell(0.5, 0.4)(t) * Math.max(0, 0.45 + 0.6 * s(t)); }, 0.7); grunt(c, 0.12, 0.34, 92 + 14 * c.v, 112 + 9 * c.v, ['u', 'uh'], 0.92, 0.6); }, { variants: 2, vary: 2, gate: 0.3, poly: 1 }],
    'notice': ['a reviewer has noticed him: \u201chm?\u201d, and the pen clicks', 0.42, -28, function (c) { var v = c.v; grunt(c, 0, 0.24, 108 + 17 * v, 150 + 26 * v, ['u', ['o', 'uh', 'u'][v]], 0.95, 1); click(c, 0.27, 1050 + 70 * v, 0.55); click(c, 0.335, 820 + 60 * v, 0.4); }, { variants: 3, vary: 1.5, gate: 2, poly: 1 }],
    'pen': ['the next reviewers to notice him, while the first is still at it: a pen, once', 0.05, -34, function (c) { click(c, 0, 1000 + 90 * c.v, 1); thud(c, 0, 230, 150, 0.006, 0.3); }, { variants: 3, vary: 2, gate: 0.4, poly: 1, whole: 1 }],
    'tut': ['a reviewer gives up the chase: tut, tut', 0.3, -32, function (c) { [0, 0.15 + 0.02 * c.v].forEach(function (t, i) { var m = modes(c, 0.05, (980 + 90 * c.v) * (1 - 0.06 * i), [1, 1.9], [1, 0.3], [0.006, 0.003]); add(c, m, t, 1 - 0.25 * i); puff(c, t, 0.02, 'bp', 1500, 1, perc(0.001, 0.005), 0.5); }); }, { variants: 2, vary: 1.5, gate: 1.2, poly: 1 }],
    'pick': ['a report snatched out of the air', 0.34, -26, function (c) { puff(c, 0, 0.12, 'bp', env([0, 800, 0.07, 1900, 0.12, 1300], true), 1, swell(0.12, 0.6), 0.6); paper(c, 0.06, 0.26, env([0, 1500, 0.26, 120]), 1600, 1, perc(0.002, 0.06)); thud(c, 0.075, 190, 95, 0.018, 0.6); }, { vary: 0.8, whole: 1 }],
    'chime': ['and its notes: three or four, higher with each report', 1.0, -25, function (c) { ep(c, 0, 523.25, 0.98, 1); }, { gate: 0, poly: 7 }],
    'hurt': ['caught: a referee report, rolled, on the head', 0.5, -22, function (c) { puff(c, 0, 0.05, 'bp', 950, 0.7, perc(0.0006, 0.011), 1); add(c, modes(c, 0.14, 262, [1, 1.52, 2.4], [1, 0.5, 0.25], [0.028, 0.02, 0.012]), 0.001, 0.6); thud(c, 0, 150, 46, 0.055, 1); paper(c, 0.02, 0.2, 500, 1500, 0.3); grunt(c, 0.05, 0.22, 205, 128, ['a', 'uh'], 1.08, 0.6); }, { vary: 0.8, gate: 0.3 }],
    'sig': ['one more star of significance: an asterisk typed, and a low note', 0.62, -26, function (c) { click(c, 0, 760, 0.8); thud(c, 0.004, 200, 110, 0.012, 0.8); click(c, 0.075, 560, 0.3); ep(c, 0.01, 146.83, 0.58, 0.8); ep(c, 0.03, 155.56, 0.4, 0.22); }, { gate: 0.3 }],
    'ask': ['beside the car: keys', 0.42, -34, function (c) { bits(c, 0.005, 7, 0.09, 1, 2300, 4300, [1, 1.47, 2.09], 0.012, 0.035, 0.8); bits(c, 0.17, 6, 0.1, 1, 2300, 4000, [1, 1.47, 2.09], 0.012, 0.03, 0.6); lp1(c, c.out, 4500); }, { variants: 2, vary: 1, gate: 3, whole: 1 }],
    // the car
    'door': ['into the car: latch, a door that shuts like a safe, and the seat', 0.5, -23, function (c) { click(c, 0, 640, 0.5); thud(c, 0.13, 112, 44, 0.05, 1); add(c, modes(c, 0.2, 128, [1, 1.7, 2.9, 4.2], [1, 0.6, 0.3, 0.16], [0.045, 0.03, 0.018, 0.01]), 0.13, 0.65); click(c, 0.138, 900, 0.35); puff(c, 0.2, 0.24, 'bp', 480, 0.9, swell(0.24, 0.35), 0.28); }],
    'start': ['the starter, and the engine catches: he may be off already, so it is quick', 1.15, -22, function (c) {
      var e0 = 0.36, w = tone(c, e0, 'saw', env([0, 60, 0.06, 132, e0, 148]), { jit: 0.02 }), n = white(c, e0), q = function (t) { return 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(TAU * 10 * t), 1.5); }; mixIn(w, tone(c, e0, 'tri', env([0, 180, 0.06, 410, e0, 455]), { jit: 0.02 }), 0.35); filt(c, w, 'lp', 1100, 0.8); amp(c, w, function (t) { return q(t) * (t < 0.02 ? t / 0.02 : t > e0 - 0.04 ? Math.max(0, (e0 - t) / 0.04) : 1); }); add(c, w, 0, 0.6); filt(c, n, 'bp', 620, 0.9); amp(c, n, function (t) { return q(t) * (1 - t / e0); }); add(c, n, 0, 0.3);
      var d = 0.8, f = env([0, 30, 0.12, 64, 0.26, 76, 0.55, 46, d, 34]), e = tone(c, d, 'raw', f, { jit: 0.03 }); mixIn(e, tone(c, d, 'sqr', function (t) { return f(t) / 2; }, { pw: 0.35, jit: 0.03 }), 0.6); filt(c, e, 'lp', env([0, 420, 0.24, 1500, 0.5, 640, d, 420], true), 0.9); amp(c, e, env([0, 0, 0.03, 1, 0.25, 0.95, 0.5, 0.45, d, 0])); drive(e, 1.7); add(c, e, 0.32, 1); }],
    'radio': ['the car radio finds a station: 0 a jingle, 1 nothing at all, 2 somebody going on', 1.15, -28, function (c) {
      var d = 0.4, s = smooth(c, d, 9); puff(c, 0, d, 'bp', function (t) { return 1100 + 700 * s(t); }, 3, env([0, 0, 0.03, 1, 0.3, 0.7, d, 0.1]), 0.6); var w = tone(c, d, 'sin', env([0, 1500, 0.16, 520, 0.27, 940, d, 330], true)); amp(c, w, env([0, 0, 0.05, 1, 0.32, 0.8, d, 0])); add(c, w, 0, 0.22);
      if (c.v === 0) [392, 493.88, 587.33, 783.99].forEach(function (f, i) { var a = tone(c, 0.3, 'tri', f), b = tone(c, 0.3, 'sqr', f, { pw: 0.25 }); mixIn(a, b, 0.25); amp(c, a, perc(0.004, 0.09)); add(c, a, 0.4 + i * 0.11, 0.8); });
      else if (c.v === 1) { puff(c, 0.38, 0.7, 'bp', 1700, 0.6, env([0, 0.5, 0.5, 0.35, 0.7, 0]), 0.35); click(c, 0.42, 500, 0.4); }
      else { var m = mumble(c, 0.72, 118, 0.95, 7, 3); amp(c, m, env([0, 0, 0.04, 1, 0.6, 1, 0.72, 0])); add(c, m, 0.38, 1); }
      hp1(c, c.out, 380); hp1(c, c.out, 380); lp1(c, c.out, 2600); lp1(c, c.out, 3200); drive(c.out, 1.6); }, { variants: 3, gate: 0.5, poly: 1 }],
    'shift': ['a gear change', 0.15, -31, function (c) { thud(c, 0, 128 - 14 * c.v, 62, 0.018, 1); add(c, modes(c, 0.06, 265 + 40 * c.v, [1, 1.9, 3.1], [1, 0.5, 0.2], [0.01, 0.007, 0.004]), 0.004, 0.5); click(c, 0.05, 620, 0.2); }, { variants: 2, vary: 1, gate: 0.25 }],
    'burble': ['off the gas: the exhaust has the last word', 0.5, -30, function (c) { var t = 0; for (var i = 0; i < 6; i++) { thud(c, t, c.rs(95, 140), 52, 0.014, c.rs(0.4, 1)); puff(c, t, 0.05, 'lp', c.rs(500, 900), 1.2, perc(0.001, 0.01), c.rs(0.3, 0.7)); t += c.rs(0.045, 0.1); } }, { variants: 2, vary: 1.5, gate: 1.8, poly: 1 }],
    'handbrake': ['the handbrake', 0.24, -32, function (c) { for (var i = 0; i < 5; i++) click(c, i * 0.032, 720 + 45 * i, 0.6 + 0.08 * i); thud(c, 0.15, 140, 70, 0.016, 0.8); }, { gate: 0.6 }],
    'cone': ['a traffic cone, bonk, and again further off', 0.4, -28, function (c) { var v = c.v; [0, 0.17 + 0.03 * v, 0.29 + 0.02 * v].forEach(function (t, i) { add(c, modes(c, 0.13, (232 + 34 * v) * (1 + 0.07 * i), [1, 2.24, 3.6], [1, 0.42, 0.15], [0.03, 0.016, 0.008]), t, [1, 0.3, 0.14][i]); }); puff(c, 0, 0.04, 'bp', 780, 0.9, perc(0.0008, 0.008), 0.6); }, { variants: 3, vary: 2.5, gate: 0.05, poly: 3 }],
    'box': ['four hundred and twelve pages of appendix', 0.62, -24, function (c) { var v = c.v; puff(c, 0, 0.16, 'lp', env([0, 1500, 0.15, 260], true), 1, perc(0.001, 0.034), 1); add(c, modes(c, 0.12, 142 + 22 * v, [1, 1.7, 2.6], [1, 0.6, 0.3], [0.024, 0.016, 0.01]), 0, 0.7); puff(c, 0.03, 0.12, 'bp', 520, 0.9, perc(0.004, 0.03), 0.5); paper(c, 0.03, 0.56, env([0, 1700, 0.2, 800, 0.56, 40]), 1500 + 150 * v, 0.8, perc(0.01, 0.17)); }, { variants: 2, vary: 1.5, gate: 0.05, poly: 3 }],
    'limit': ['straight into a limitation: a board, a post and an apology of metal', 0.95, -21, function (c) { thud(c, 0, 118, 38, 0.075, 1); [0, 0.018, 0.05].forEach(function (t, i) { puff(c, t, 0.05, 'bp', 1050 - 170 * i, 0.8, perc(0.0005, 0.011), 0.9 - 0.2 * i); add(c, modes(c, 0.12, 305 - 40 * i, [1, 1.6, 2.7, 4.1], [1, 0.7, 0.4, 0.2], [0.022, 0.016, 0.01, 0.006]), t, 0.7); }); add(c, modes(c, 0.6, 208, [1, 1.47, 2.09, 2.56, 3.9], [1, 0.8, 0.6, 0.4, 0.2], [0.16, 0.12, 0.09, 0.06, 0.03]), 0.012, 0.36); add(c, pops(c, 0.7, env([0, 120, 0.7, 4]), { f0: 380, f1: 1200, tau0: 0.002, tau1: 0.007, a0: 0.2, a1: 1 }), 0.1, 0.4); drive(c.out, 1.3); }, { vary: 0.6, gate: 0.4 }],
    'crash': ['into something that was parked: metal, glass, and a hubcap that takes its time', 1.45, -20, function (c) {
      thud(c, 0, 105, 33, 0.09, 1); puff(c, 0, 0.35, 'bp', env([0, 1500, 0.3, 380], true), 0.7, perc(0.001, 0.07), 0.9); add(c, modes(c, 0.5, 134, [1, 1.38, 2.21, 2.9, 4.3, 5.6], [1, 0.9, 0.7, 0.5, 0.3, 0.2], [0.13, 0.1, 0.07, 0.05, 0.03, 0.02]), 0.002, 0.7); add(c, pops(c, 0.6, env([0, 170, 0.6, 5]), { f0: 1300, f1: 2900, tau0: 0.003, tau1: 0.013, a0: 0.1, a1: 0.7 }), 0.05, 0.26);
      [0, 0.025, 0.06].forEach(function (t, i) { var n = white(c, 0.25); filt(c, n, 'bp', 2200, 0.6); amp(c, n, perc(0.0008, 0.045)); drive(n, 2); add(c, n, t, 0.6 - 0.12 * i); });
      var ph = 0, h = modes(c, 0.95, 505, [1, 1.33, 2.2], [1, 0.6, 0.25], [0.5, 0.4, 0.2]), i; for (i = 0; i < h.length; i++) { var t = i / c.sr; ph += (5 + 26 * t * t) / c.sr; h[i] *= Math.pow(0.5 + 0.5 * Math.cos(TAU * ph), 3) * (t > 0.85 ? Math.max(0, (0.95 - t) * 10) : 1); } add(c, h, 0.46, 0.2); drive(c.out, 1.2);
      bits(c, 0.04, 32, 0.7, 1.7, 2500, 6000, [1, 1.51, 2.27], 0.008, 0.03, 0.35); }, { vary: 0.5, gate: 0.4, whole: 1 }],
    'nudge': ['the car leans on something', 0.32, -26, function (c) { thud(c, 0, 92 - 9 * c.v, 42, 0.05, 1); puff(c, 0, 0.12, 'lp', 520, 0.9, perc(0.002, 0.026), 0.6); add(c, modes(c, 0.14, 178 + 20 * c.v, [1, 1.7, 2.6], [1, 0.4, 0.2], [0.026, 0.016, 0.01]), 0.002, 0.35); }, { variants: 2, vary: 1.5, gate: 0.2 }],
    'kerb': ['up a kerb, or down one: the front wheels, then the back', 0.26, -27, function (c) { [0, 0.105 - 0.015 * c.v].forEach(function (t, i) { thud(c, t, 98 - 10 * i, 44, 0.024, 1 - 0.25 * i); puff(c, t, 0.06, 'bp', 430, 0.9, perc(0.001, 0.011), 0.45); }); add(c, modes(c, 0.08, 345, [1, 1.9], [1, 0.4], [0.012, 0.008]), 0.03, 0.16); }, { variants: 2, vary: 1.5, gate: 0.22 }],
    'leap': ['a reviewer gets out of the road', 0.3, -29, function (c) { puff(c, 0, 0.06, 'bp', 680 + 80 * c.v, 0.9, perc(0.002, 0.014), 0.7); grunt(c, 0.02, 0.13, 190 + 30 * c.v, 270 + 30 * c.v, ['uh', 'a'], 1, 0.55); puff(c, 0.06, 0.22, 'bp', env([0, 420, 0.1, 880, 0.22, 500], true), 1, swell(0.22, 0.4), 0.7); }, { variants: 2, vary: 2, poly: 2 }],
    'bonnet': ['a reviewer over the bonnet: tin, springs and dignity', 0.75, -22, function (c) { var v = c.v; thud(c, 0, 128, 50, 0.045, 1); add(c, modes(c, 0.55, 97 + 11 * v, [1, 1.52, 2.31, 3.27, 4.4], [1, 0.8, 0.5, 0.3, 0.15], [0.12, 0.09, 0.06, 0.035, 0.02]), 0, 0.8); var b = tone(c, 0.5, 'tri', env([0, 138, 0.18, 236 + 20 * v, 0.5, 176], true), { vib: { r: 13, d: env([0, 0.13, 0.5, 0.05]) } }); amp(c, b, perc(0.012, 0.12)); add(c, b, 0.04, 0.36); grunt(c, 0.03, 0.16, 170 + 30 * v, 120, ['a', 'u'], 1, 0.3); }, { variants: 2, vary: 1.2, gate: 0.08, poly: 2 }],
    'pass': ['a limitation goes by', 0.5, -31, function (c) { puff(c, 0, 0.48, 'bp', env([0, 640, 0.2, 860, 0.3, 480, 0.48, 330], true), 1.3, swell(0.48, 0.42), 1); puff(c, 0, 0.4, 'lp', 240, 0.8, swell(0.4, 0.5), 0.4); }, { vary: 1.5 }],
    'rescue': ['an editorial assistant puts the car back: ratchet, hook, down', 1.0, -26, function (c) { for (var i = 0; i < 9; i++) click(c, i * 0.058, 480 + 14 * i, 0.4 + 0.02 * i); add(c, modes(c, 0.3, 330, [1, 1.49, 2.2], [1, 0.6, 0.3], [0.07, 0.05, 0.03]), 0.56, 0.45); thud(c, 0.7, 88, 40, 0.055, 1); puff(c, 0.7, 0.15, 'lp', 480, 0.9, perc(0.002, 0.03), 0.5); thud(c, 0.83, 82, 42, 0.03, 0.4); }],
    'gate': ['the ramp is open: the board winds up out of the way', 1.3, -26, function (c) { for (var i = 0; i < 15; i++) click(c, i * 0.066, 400 + 9 * i, 0.32); var w = tone(c, 1.0, 'saw', env([0, 74, 0.2, 98, 1, 108]), { jit: 0.02 }); filt(c, w, 'lp', 420, 1); amp(c, w, env([0, 0, 0.05, 1, 0.9, 0.9, 1, 0])); add(c, w, 0, 0.35); thud(c, 1.03, 130, 60, 0.03, 0.9); add(c, modes(c, 0.16, 255, [1, 1.7, 2.8], [1, 0.5, 0.25], [0.03, 0.02, 0.01]), 1.03, 0.6); }],
    'planks': ['on to the ramp: boards under the wheels, closer and closer', 0.72, -22, function (c) { var t = 0, g = 0.105; while (t < 0.62) { thud(c, t, c.rs(105, 135), 55, 0.02, c.rs(0.7, 1)); add(c, modes(c, 0.07, c.rs(205, 290), [1, 1.8, 2.9], [1, 0.5, 0.2], [0.014, 0.009, 0.005]), t, 0.6); t += g; g *= 0.86; if (g < 0.034) g = 0.034; } }],
    'talk': ['a parked car with its radio left on: Reviewer 2 Talk, all day', 2.4, -34, function (c) { var m = mumble(c, 2.35, 104, 0.92, 6, c.v * 3 + 1); add(c, m, 0, 1); hp1(c, c.out, 320); hp1(c, c.out, 320); lp1(c, c.out, 1500); lp1(c, c.out, 1700); amp(c, c.out, env([0, 0, 0.25, 1, 2, 1, 2.35, 0])); }, { vary: 2.5, gate: 6, poly: 1, rate: 16000 }],
    // the jump and after
    'launch': ['off the end of the ramp: springs, a slam of air, and then everything holds its breath', 1.9, -18, function (c) { thud(c, 0, 92, 30, 0.12, 1); add(c, modes(c, 0.4, 118, [1, 1.62, 2.7, 3.9], [1, 0.6, 0.35, 0.2], [0.09, 0.06, 0.035, 0.02]), 0, 0.5); puff(c, 0, 1.85, 'bp', env([0, 380, 0.17, 1700, 0.42, 620, 1.0, 210, 1.85, 130], true), 0.9, env([0, 0.2, 0.15, 1, 0.45, 0.6, 1, 0.3, 1.85, 0]), 0.8); var s = tone(c, 1.8, 'sin', env([0, 175, 0.4, 88, 1.8, 41], true)); amp(c, s, env([0, 0, 0.12, 1, 0.7, 0.5, 1.8, 0])); add(c, s, 0, 0.45); }, { rate: 16000 }],
    'fall.sea': ['and lets it go again: the way down', 1.2, -21, function (c) { puff(c, 0, 1.18, 'bp', env([0, 200, 0.7, 760, 1.1, 1500, 1.18, 1300], true), 1, function (t) { return Math.pow(t / 1.12, 2.2) * (t > 1.12 ? Math.max(0, (1.18 - t) / 0.06) : 1); }, 1); puff(c, 0, 1.15, 'lp', 260, 0.8, function (t) { return Math.pow(t / 1.15, 2) * (t > 1.1 ? Math.max(0, (1.15 - t) * 20) : 1); }, 0.5); }],
    'confetti': ['confetti: a cork of air and a lot of paper', 1.0, -25, function (c) { thud(c, 0, 210, 82, 0.024, 1); puff(c, 0, 0.07, 'bp', 820, 0.8, perc(0.001, 0.014), 0.9); paper(c, 0.04, 0.94, env([0, 900, 0.3, 520, 0.94, 20]), 1900, 0.4, perc(0.05, 0.26)); }, { vary: 1, gate: 0.3 }],
    'splash': ['the sea has no page limit', 3.0, -16.5, function (c) {
      thud(c, 0, 82, 27, 0.16, 1); puff(c, 0, 0.5, 'lp', env([0, 3600, 0.12, 1500, 0.5, 420], true), 0.8, perc(0.003, 0.12), 1); puff(c, 0.1, 1.9, 'bp', env([0, 520, 0.5, 1300, 1.9, 760], true), 0.6, swell(1.9, 0.28), 0.7);
      [[0.34, 72, 150], [0.62, 95, 190], [0.95, 120, 215]].forEach(function (g, i) { var s = tone(c, 0.2, 'sin', env([0, g[1], 0.17, g[2]], true)); amp(c, s, swell(0.2, 0.4)); add(c, s, g[0], 0.42 - 0.1 * i); });
      drops(c, 0.5, 2.3, env([0, 30, 0.45, 260, 1.2, 90, 2.3, 4]), 420, 1500, 0.4); puff(c, 0.9, 2.05, 'bp', 1900, 0.6, env([0, 0, 0.3, 0.6, 2.05, 0]), 0.2);
      var w = smooth(c, 1.8, 35); [[0, 1.75, 0.025, 0.35, 0.5], [0.25, 0.9, 0.012, 0.16, 0.34]].forEach(function (k) { var n = white(c, k[1]), e = perc(k[2], k[3]); filt(c, n, 'hp', 1500, 0.7); lp1(c, n, 7000); amp(c, n, function (t) { return e(t) * (0.72 + 0.28 * w(t)); }); add(c, n, k[0], k[4]); });      // the sheet of spray, and a second slap
      drops(c, 0.3, 1.7, env([0, 400, 1.6, 0]), 900, 3500, 0.34); }, { whole: 1 }],
    'steam': ['the engine puts its last point, under water', 2.0, -26, function (c) { [0, 0.2, 0.47, 0.85].forEach(function (t, i) { thud(c, t, 92 - 9 * i, 40, 0.035, 0.9 - 0.17 * i); var s = tone(c, 0.13, 'sin', env([0, 130 - 12 * i, 0.12, 250 - 20 * i], true)); amp(c, s, swell(0.13, 0.4)); add(c, s, t + 0.06, 0.5 - 0.08 * i); }); puff(c, 0.15, 1.8, 'bp', env([0, 1500, 1.8, 900], true), 0.7, env([0, 0, 0.35, 1, 1.8, 0]), 0.3); drops(c, 0.3, 1.6, env([0, 60, 1.6, 8]), 300, 800, 0.35); }, { rate: 16000 }],
    'stamp': ['ACCEPTED*, by rubber stamp', 0.55, -19, function (c) { thud(c, 0.004, 148, 48, 0.055, 1); puff(c, 0, 0.06, 'bp', 760, 0.8, perc(0.0006, 0.012), 0.9); add(c, modes(c, 0.24, 186, [1, 1.61, 2.55, 3.9], [1, 0.6, 0.3, 0.15], [0.05, 0.034, 0.02, 0.01]), 0.002, 0.7); paper(c, 0.01, 0.1, 500, 1300, 0.25); puff(c, 0.26, 0.09, 'bp', 1200, 1.1, swell(0.09, 0.6), 0.16); click(c, 0.34, 520, 0.12); room(c, c.out, { size: 0.8, rt: 0.35, damp: 0.5, mix: 0.18, tone: 2000 }); }, { whole: 1 }],
    'bin': ['DESK REJECTED: the manuscript, crumpled, into a metal bin', 1.3, -22, function (c) { paper(c, 0, 0.45, env([0, 500, 0.2, 1800, 0.45, 300]), 1500, 0.8, swell(0.45, 0.5)); puff(c, 0.05, 0.38, 'bp', 700, 0.7, swell(0.38, 0.5), 0.35); [0.74, 0.93, 1.03].forEach(function (t, i) { add(c, modes(c, 0.24, 268 * (1 + 0.05 * i), [1, 1.52, 2.24, 3.1, 4.3], [1, 0.8, 0.5, 0.3, 0.15], [0.06, 0.045, 0.03, 0.02, 0.01]), t, [0.8, 0.32, 0.16][i]); }); thud(c, 0.74, 135, 60, 0.03, 0.8); }],
    'resubmit': ['another go: a clean sheet rolled in, and the carriage home', 0.85, -26, function (c) { for (var i = 0; i < 11; i++) click(c, i * 0.023, 640 + 12 * i, 0.4); puff(c, 0.28, 0.24, 'bp', env([0, 520, 0.24, 980], true), 1.6, swell(0.24, 0.7), 0.5); thud(c, 0.52, 175, 85, 0.02, 0.9); click(c, 0.52, 700, 0.6); var b = modes(c, 0.3, 1318.5, [1, 2.02], [1, 0.12], [0.07, 0.03]); add(c, b, 0.55, 0.28); }],
    'gull': ['a gull, unsolicited', 1.75, -28, function (c) {
      var v = c.v, t0 = 0; [0.45, 0.3, 0.25, 0.2].slice(0, 3 + v).forEach(function (d, i) { var p = (1 - 0.035 * i) * (1 + 0.07 * v), g = env([0, 900 * p, 0.06, 1500 * p, d * 0.78, 950 * p, d, 820 * p], true), f = fm(c, d, function (t) { return g(t) * (1 + 0.08 * Math.sin(TAU * 55 * t)); }, 1, env([0, 3, d, 1.5])), h = new Float32Array(f); filt(c, f, 'bp', 2200, 1.6); filt(c, h, 'bp', 3100, 2.4); mixIn(f, h, 0.6); amp(c, f, env([0, 0, 0.025, 1, d * 0.6, 0.75, d, 0])); add(c, f, t0, 1 - 0.15 * i); t0 += d + 0.09 - 0.02 * i; });
      room(c, c.out, { size: 1.6, rt: 0.9, damp: 0.5, mix: 0.3, tone: 2600 }); }, { variants: 2, vary: 1.5, gate: 2.5, poly: 1 }]
  };

  /* ------------------------------------------------------------ loops: name: [what for, seconds, LUFS, how, extras]. The last xf seconds are folded over the start */
  var LOOPS = {
    'murmur': ['the panel, conferring', 5, -28, function (c, d) { [[95, 0.9], [112, 0.97], [133, 1.03]].forEach(function (v, i) { add(c, mumble(c, d, v[0], v[1], 4.4 + i * 0.5, i * 3), 0, 1 - i * 0.1); }); lp1(c, c.out, 900); lp1(c, c.out, 1500); }, { xf: 0.8, rate: 16000 }],
    'surf': ['the sea, from wherever he stands', 7.6, -27, function (c, d) { var L = d - 1.6, w = function (t, p, k) { var u = ((t / L * k + p) % 1 + 1) % 1; return u < 0.35 ? Math.pow(u / 0.35, 2) : Math.pow(1 - (u - 0.35) / 0.65, 1.7); }; puff(c, 0, d, 'lp', function (t) { return 300 + 900 * w(t, 0, 2); }, 0.7, function (t) { return 0.25 + 0.75 * w(t, 0, 2); }, 1); puff(c, 0, d, 'bp', function (t) { return 700 + 700 * w(t, 0.45, 2); }, 0.6, function (t) { return 0.12 + 0.5 * w(t, 0.45, 2); }, 0.4); hiss(c, d, 2400, 6000, function (t) { return 0.06 + 0.94 * Math.pow(w(t, -0.04, 2), 1.4); }, 0.75); }, { xf: 1.6, rate: 24000 }],
    'palms': ['palms and flags in the breeze', 4.6, -32, function (c, d) { var s = smooth(c, d, 1.1), q = smooth(c, d, 9); puff(c, 0, d, 'bp', function (t) { return 1500 + 300 * s(t); }, 0.8, function (t) { return clamp(0.5 + 0.45 * s(t), 0.08, 1) * (0.75 + 0.25 * q(t)); }, 1); add(c, lp1(c, crinkle(c, d, function (t) { return 90 + 80 * s(t); }, 0.006), 1700), 0, 0.35); }, { xf: 1 }],
    'neon': ['a neon sign that should have been looked at', 0.6, -35, function (c, d) { var b = tone(c, d, 'sqr', 100, { pw: 0.22, ph: 0.6 }); filt(c, b, 'bp', 950, 0.8); add(c, b, 0, 1); var h = tone(c, d, 'sin', 200); add(c, h, 0, 0.4); lp1(c, c.out, 2400); }, { xf: 0.1, xlin: true, whole: 1 }],
    'fountain': ['the fountain: a normal distribution, in water', 3, -29, function (c, d) { puff(c, 0, d, 'bp', 820, 0.6, function () { return 1; }, 1); drops(c, 0, d, 190, 420, 1500, 0.8); }, { xf: 0.5 }],
    'spray': ['wet tyres', 2, -29, function (c, d) { var s = smooth(c, d, 13); puff(c, 0, d, 'bp', 1150, 0.55, function (t) { return 0.82 + 0.18 * s(t); }, 1); puff(c, 0, d, 'lp', 210, 0.8, function (t) { return 0.8 + 0.2 * s(t); }, 0.8); hiss(c, d, 2600, 5500, function (t) { return 0.75 + 0.25 * s(t); }, 1); }, { xf: 0.4 }],
    'skid': ['the tyres let go, on a wet road: more hiss than squeal', 1.8, -28, function (c, d) { var s = smooth(c, d, 17), j = function (f) { return function (t) { return f * (1 + 0.05 * s(t)); }; }; puff(c, 0, d, 'bp', j(740), 6, function (t) { return 0.7 + 0.3 * s(t); }, 1); puff(c, 0, d, 'bp', j(1120), 7, function (t) { return 0.7 - 0.3 * s(t); }, 0.5); var q = tone(c, d, 'tri', j(690), { jit: 0.03, jr: 45 }); add(c, q, 0, 0.3); puff(c, 0, d, 'bp', 1700, 0.7, function () { return 1; }, 0.35); }, { xf: 0.4 }],
    'scrape': ['paint, along something hard', 1.4, -29, function (c, d) { var s = smooth(c, d, 26); puff(c, 0, d, 'bp', function (t) { return 760 + 130 * s(t); }, 1.6, function (t) { return 0.6 + 0.4 * s(t); }, 1); add(c, lp1(c, crinkle(c, d, 260, 0.004), 2200), 0, 0.5); puff(c, 0, d, 'bp', 340, 5, function (t) { return 0.7 - 0.3 * s(t); }, 0.6); hiss(c, d, 2600, 5500, function (t) { return 0.35 + 0.65 * Math.max(0, s(t)); }, 0.9); }, { xf: 0.3 }],
    'hang': ['in the air: wind in the ears, a long way off', 4, -26, function (c, d) { var s = smooth(c, d, 2.2); puff(c, 0, d, 'bp', function (t) { return 300 + 90 * s(t); }, 1.1, function (t) { return 0.75 + 0.25 * s(t); }, 1); puff(c, 0, d, 'lp', 130, 0.8, function () { return 1; }, 0.7); }, { xf: 0.8, rate: 16000 }],
    'bob': ['afloat: the sea against the doors', 5, -29, function (c, d) { var L = d - 1, k = function (t, p) { return Math.pow(0.5 + 0.5 * Math.sin(TAU * (t / L * 2 + p)), 3); }; puff(c, 0, d, 'lp', function (t) { return 350 + 650 * k(t, 0); }, 0.9, function (t) { return 0.2 + 0.8 * k(t, 0); }, 1); drops(c, 0, d, function (t) { return 6 + 34 * k(t, -0.12); }, 300, 900, 0.5); hiss(c, d, 2400, 6000, function (t) { return 0.05 + 0.95 * k(t, -0.03); }, 0.9); drops(c, 0, d, function (t) { return 30 * k(t, -0.1); }, 1800, 3400, 0.3); }, { xf: 1, rate: 24000 }]
  };

  var LV = /*LV*/{ 'press': -4.2, 'line': -12.5, 'sorry': -5.2, 'page': -12.8, 'gust': -7.1, 'flurry': -6, 'task': -7, 'step.wet': -4.6, 'step.pave': -1.4, 'step.them': -6, 'jump': -5.1, 'land': -3.4, 'throwing': -5.5, 'swat': -4.4, 'ball': -5.8, 'thump': 2.1, 'fall': -6.1, 'getup': -15.4, 'pen': -3.9, 'notice': -9.1, 'tut': -5.2, 'pick': -0.9, 'chime': -8.4, 'hurt': 3.7, 'sig': -4.1, 'ask': -16.5, 'door': -1.8, 'start': -8.2, 'radio': -16.7, 'shift': -7, 'burble': -9.9, 'handbrake': -4.7, 'cone': -1.8, 'box': -4.1, 'limit': -2.1, 'crash': -2.7, 'nudge': -2.7, 'kerb': -4.4, 'leap': -11.9, 'bonnet': -1.6, 'pass': -13, 'rescue': -5.8, 'gate': -5.2, 'planks': -5.4, 'talk': -16.4, 'launch': -3.5, 'fall.sea': -5.5, 'confetti': -2, 'splash': 2.5, 'steam': -9.4, 'stamp': 2.1, 'bin': -1.7, 'resubmit': -4.3, 'gull': -19.5, 'murmur': -12.1, 'surf': -12.0, 'palms': -19.4, 'neon': -25.1, 'fountain': -14.9, 'spray': -13.7, 'skid': -13.2, 'scrape': -13.3, 'hang': -11.5, 'bob': -12.3 }/*LV*/;                      // dB that puts each sound (peak 0.5) at its LUFS: worked out by .dev/tmp/nysound/level/calibrate.mjs; then a dozen of what he does and is told raised 2 to 4 dB in the mix, by hand: running that again undoes it
  var STASH = {}, RAW = null;                   // what the worker below has made: a sound found there is copied, not worked out again
  function reg(n, d, loop) {
    var x = d[4] || {}, h = !x.whole, k = h ? 0.5 : 1; if (h) HALF['ny.' + n] = 1;
    F.add('ny.' + n, { use: d[0], loop: loop, len: d[1] * k, xf: (x.xf || 0.1) * k, xlin: x.xlin, level: 0.5, mix: LV[n] === undefined ? -20 : LV[n], vary: x.vary || 0, gate: x.gate === undefined ? loop ? 0 : 0.08 : x.gate, poly: x.poly || (loop ? 1 : 2), variants: x.variants, rate: x.rate, fin: 0.7, fout: 14,
      make: function (c) {
        var q = STASH['ny.' + n + '|' + c.v]; if (q && q.length === c.out.length) { delete STASH['ny.' + n + '|' + c.v]; c.out.set(q); return; }
        c.sr *= k; try { d[3](c, d[1]); } finally { c.sr /= k; } if (RAW) RAW.d = new Float32Array(c.out);
      } });
  }
  Object.keys(SHOTS).forEach(function (n) { reg(n, SHOTS[n], false); }); Object.keys(LOOPS).forEach(function (n) { reg(n, LOOPS[n], true); });
  function rate(name) { return HALF[name] ? 0.5 : 1; }

  /* ------------------------------------------------------------ the engine: four cylinders out of two waves that share one phase. One period is a whole cycle of the crank,
     so every fourth harmonic is the firing and what lies between is the unevenness of an old car. Load moves the sound from one wave to the other and opens the filter;
     the throttle also breathes, noise beaten by the firing. Every parameter glides, so nothing steps when the frames do */
  var IDLE = 820, GEAR = [450, 280, 195], UP = [6.4, 12.8], DOWN = [4, 8.4];
  function makeEngine(kit) {
    var ac = kit.ac, G = null, rpm = IDLE, load = 0, gear = 0, chg = 0, was = 0, wait = 0, held = 0;
    function wave(roll, odd) { var n = 72, re = new Float32Array(n), im = new Float32Array(n), k; for (k = 1; k < n; k++) { var a = Math.pow(k / 4, -roll) * (k % 4 === 0 ? 1 : k % 2 === 0 ? odd : odd * 0.45) * (k < 4 ? 0.5 : 1), p = 2.4 * Math.sin(k * 1.7) + k * 0.4; re[k] = a * Math.cos(p); im[k] = a * Math.sin(p); } return ac.createPeriodicWave(re, im); }
    function glide(p, v, tau) { var t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); }
    function on(lead) {
      if (G) return; try {
        var o = [ac.createOscillator(), ac.createOscillator(), ac.createOscillator()], g = [ac.createGain(), ac.createGain()], sh = ac.createWaveShaper(), cv = new Float32Array(513), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(),
          m = ac.createGain(), nb = ac.createBuffer(1, Math.round(ac.sampleRate * 1.3), ac.sampleRate), d = nb.getChannelData(0), n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(), nm = ac.createGain(), i, r = 7, wob = ac.createOscillator(), wg = ac.createGain();
        for (i = 0; i < 513; i++) { var x = i / 256 - 1; cv[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); } sh.curve = cv; for (i = 0; i < d.length; i++) { r = r * 16807 % 2147483647; d[i] = r / 1073741824 - 1; }
        o[0].setPeriodicWave(wave(1.5, 0.3)); o[1].setPeriodicWave(wave(0.75, 0.42)); o[2].type = 'sine'; f1.type = f2.type = 'peaking'; f1.frequency.value = 135; f1.Q.value = 1; f1.gain.value = 5; f2.frequency.value = 390; f2.Q.value = 1.3; f2.gain.value = 6; lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.value = 500; hp.type = 'highpass'; hp.frequency.value = 42; hp.Q.value = 0.6;
        n.buffer = nb; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 560; nf.Q.value = 0.7; ng.gain.value = 0; nm.gain.value = 0.55; m.gain.value = 0; g[0].gain.value = 0.7; g[1].gain.value = 0; wob.frequency.value = 5.3; wg.gain.value = 0.12;
        o[0].connect(g[0]); o[1].connect(g[1]); g[0].connect(sh); g[1].connect(sh); sh.connect(f1); f1.connect(f2); f2.connect(lp); lp.connect(hp); hp.connect(m); n.connect(nf); nf.connect(nm); o[2].connect(ng); ng.connect(nm.gain); nm.connect(m); wob.connect(wg); wg.connect(o[0].frequency); wg.connect(o[1].frequency); m.connect(kit.bus);
        rpm = IDLE; load = gear = chg = was = held = 0; wait = lead || 0; [o[0], o[1]].forEach(function (q) { q.frequency.value = IDLE / 120; }); o[2].frequency.value = IDLE / 30; var t = ac.currentTime + 0.01; o.concat([n, wob]).forEach(function (q) { q.start(t); });
        G = { o: o, g: g, lp: lp, m: m, nm: nm, ng: ng, n: o.concat([n, wob]), all: [o[0], o[1], o[2], g[0], g[1], sh, f1, f2, lp, hp, m, n, nf, ng, nm, wob, wg] };
      } catch (e) { G = null; }
    }
    function off() { var q = G; G = null; if (!q) return; try { var t = ac.currentTime; glide(q.m.gain, 0, 0.13); [0, 1].forEach(function (i) { glide(q.o[i].frequency, 2.5, 0.25); }); glide(q.o[2].frequency, 10, 0.25); q.n[0].onended = function () { q.all.forEach(function (x) { try { x.disconnect(); } catch (e) {} }); }; q.n.forEach(function (x) { x.stop(t + 1); }); } catch (e) {} }
    // -> 'up' or 'down' when it changes gear, 'lift' when he takes his foot off at speed
    function set(dt, v, thr, slow, loud) {
      if (!G) return ''; var did = '', free = v < 0; if (free) v = 0; held -= dt; if (chg > 0) chg -= dt; else if (!free && held <= 0) { if (gear < 2 && v > UP[gear]) { gear++; chg = 0.26; did = 'up'; } else if (gear > 0 && v < DOWN[gear - 1]) { gear--; chg = 0.18; did = 'down'; } if (did) held = 0.9; }
      var want = free ? IDLE + 3300 * thr : Math.max(IDLE + 950 * thr, IDLE + v * GEAR[gear]), l = chg > 0 && did !== 'down' ? 0.05 : thr; if (was > 0.6 && thr < 0.1 && rpm > 2700 && !free) did = did || 'lift'; was = thr; rpm += (want - rpm) * (1 - Math.exp(-dt * (chg > 0 ? 13 : 8))); load += (l - load) * (1 - Math.exp(-dt * 11));
      if (wait > 0) { wait -= dt; loud = 0; } var bend = 0.42 + 0.58 * clamp(slow, 0, 1), fc = rpm / 120 * bend, k = clamp((rpm - IDLE) / 3900, 0, 1), t = ac.currentTime;
      try {
        glide(G.o[0].frequency, fc, 0.05); glide(G.o[1].frequency, fc, 0.05); glide(G.o[2].frequency, fc * 4, 0.05); glide(G.g[0].gain, 0.75 - 0.45 * load, 0.07); glide(G.g[1].gain, 0.12 + 0.62 * load, 0.07); glide(G.lp.frequency, (330 + 520 * k + 1150 * load * (0.45 + 0.55 * k)) * (0.5 + 0.5 * bend), 0.08);
        glide(G.nm.gain, (0.05 + 0.2 * load) * (0.4 + 0.6 * k), 0.08); glide(G.ng.gain, 0.04 + 0.16 * load, 0.08); glide(G.m.gain, loud * ENG * (0.72 + 0.28 * load) * (1 - 0.25 * k), 0.09); G.m.gain.setTargetAtTime(0, t + 0.5, 0.1);      // no frames, no engine
      } catch (e) {}
      return did;
    }
    return { on: on, off: off, set: set, get rpm() { return rpm; }, get gear() { return gear; }, get up() { return !!G; } };
  }
  var ENG = 0.075;

  /* ------------------------------------------------------------ the desk */
  function desk(o) {
    var kit = o && o.kit; if (!kit || !kit.ac || !kit.bus || !kit.has('ny.stamp')) return null;
    var H = {}, E = makeEngine(kit), dead = false;
    function on() { try { return !o.on || !!o.on(); } catch (e) { return false; } }
    function opt(n, p, x) { var r = { group: 'ny' }, k; for (k in x || {}) r[k] = x[k]; r.rate = rate(n) * (r.rate || 1); if (p) { r.pos = { x: p.x, y: p.y || 0, z: p.z }; r.listener = o.listener; if (r.ref === undefined) r.ref = 5.5; if (r.floor === undefined) r.floor = 0.06; } return r; }
    function ev(n, p, x) { if (dead) return null; n = 'ny.' + n; return kit.play(n, opt(n, p, x)); }
    // the two verdicts for a player with the music off: the pick-up's own notes, going up and coming down
    var TUNES = { accept: [[-17, 0], [-13, 0.075], [-10, 0.15], [-5, 0.225], [-1, 0.3], [2, 0.375], [7, 0.45]], reject: [[-17, 0], [-18, 0.36], [-19, 0.72], [-20, 1.08], [-32, 1.08]] };
    function tune(n) { TUNES[n].forEach(function (k) { ev('chime', null, { pitch: k[0], delay: k[1], gain: 1.25 }); }); }
    function bed(n, p, x) { return on() ? ev(n, p, x) : null; }
    function loop(n, gain, p, semi) {
      if (dead) return; var h = H[n]; if (!on()) gain = 0; if (!(gain > 0.012)) { if (h) { h.h.stop(0.35); H[n] = null; } return; }
      if (!h || !h.h.playing()) { var x = opt('ny.' + n, p, { gain: 1, ttl: 0.5, attack: 0.25, ref: 1e6 }), q = kit.play('ny.' + n, x); if (!q.ok) return; h = H[n] = { h: q, g: 1 }; h.h.fade(h.g = Math.min(gain, 0.05), 0.02); }
      h.g += clamp(gain - h.g, -0.09, 0.09); h.h.fade(h.g, 0.12); h.h.feed(); if (p) h.h.place(p, o.listener); if (semi !== undefined) h.h.pitch(semi, 0.2);
    }
    return {
      ev: function (n, p, x) { return TUNES[n] ? tune(n) : ev(n, p, x); }, bed: bed, loop: loop, engine: function (v, lead) { if (v && !dead) E.on(lead); else E.off(); },
      drive: function (dt, v, thr, slow, loud) { var d = E.set(dt, v, clamp(thr, 0, 1), slow === undefined ? 1 : slow, on() ? loud === undefined ? 1 : loud : 0); if (d === 'up') bed('shift'); else if (d === 'lift') bed('burble'); },
      off: function (last) { E.off(); H = {}; dead = true; kit.stopAll(0.25, 'ny'); if (last) kit.play('ny.' + last, { rate: rate('ny.' + last) }); }, state: E
    };
  }
  window.NYSounds = function (o) { try { return desk(o); } catch (e) { return null; } };
  window.NYSounds.HALF = HALF; window.NYSounds.rate = rate;
  // what is heard first is made first
  var FIRST = ['press', 'line', 'murmur', 'step.them', 'gust', 'flurry', 'task', 'step.wet', 'step.pave', 'palms', 'surf', 'jump', 'land', 'notice', 'throwing', 'swat', 'thump', 'pick', 'chime', 'fall', 'hurt', 'neon', 'fountain', 'pen', 'tut', 'getup', 'sig', 'ball', 'swat',
    'ask', 'door', 'start', 'radio', 'spray', 'shift', 'burble', 'leap', 'cone', 'box', 'skid', 'scrape', 'kerb', 'nudge', 'bonnet', 'pass', 'handbrake', 'limit', 'crash', 'bin', 'resubmit'], QUEUE = FIRST.concat(Object.keys(SHOTS), Object.keys(LOOPS)).filter(function (n, i, a) { return a.indexOf(n) === i; });
  // The work is done by a worker: the same two files, run once more on a thread of their own, so the loading takes no longer for it and no frame waits. The page only copies.
  // Where a worker cannot be had (another origin, a page with everything inlined) the page does it itself, a sound at a time, in the browser's idle moments
  var MINE = ''; try { MINE = document.currentScript.src; } catch (e) {}
  if (!window.document && window.importScripts) window.onmessage = function () {
    QUEUE.forEach(function (n) { n = 'ny.' + n; for (var v = 0, m = F.info(n).variants; v < m; v++) { RAW = {}; F.render(n, 48000, { variant: v }); window.postMessage({ n: n, v: v, d: RAW.d, last: v === m - 1 }, [RAW.d.buffer]); } }); window.postMessage({ done: 1 });
  };
  window.NYSounds.warm = function (kit, go) {
    var W = null, url = '', got = 0, i = 0, idle = window.requestIdleCallback ? function (f) { window.requestIdleCallback(f, { timeout: 250 }); } : function (f) { setTimeout(f, 40); };
    if (!kit) return;
    function gone() { return go && !go(); }
    function self_() { (function next() { idle(function () { try { if (i >= QUEUE.length || gone()) return; kit.warm(['ny.' + QUEUE[i++]], next); } catch (e) {} }); })(); }
    function shut() { try { if (W) W.terminate(); if (url) URL.revokeObjectURL(url); } catch (e) {} W = null; url = ''; }
    try {
      var tag = document.querySelector('script[src*="fpsfx"]'); if (!MINE || !tag || !window.Worker) throw 0;
      url = URL.createObjectURL(new Blob(['self.window=self;importScripts(' + JSON.stringify(tag.src) + ',' + JSON.stringify(MINE) + ');'], { type: 'application/javascript' })); W = new Worker(url);
      W.onmessage = function (ev) { var m = ev.data; if (m.done || gone()) { shut(); setTimeout(function () { STASH = {}; }, 3000); return; } got++; STASH[m.n + '|' + m.v] = m.d; if (m.last) kit.warm([m.n]); };
      W.onerror = function (ev) { try { ev.preventDefault(); } catch (e) {} shut(); if (!got) self_(); }; W.postMessage(1);
    } catch (e) { shut(); self_(); }
  };
})();
