/* =============================================================================
   KARAMBIT-TRICKS.JS: the tricks of karambit.js, one for every key the fight does not need, with their props and sounds, in three parts. Data and small
   functions; nothing runs when this is loaded. The format, the frames of reference and how to look at one: .dev/karambit/TRICKS.md
   ============================================================================= */
(window.KarambitTricks = window.KarambitTricks || []).push(function (K) {
  'use strict';
  var B = K.B, TAU = Math.PI * 2;

  /* ------------------------------------------------------------ sounds: kb.<name>, on fpsfx.js's engine. Quiet: LV is where they sit, at least 6 dB under the paper gun */
  function snd(use, len, db, make, o) { return function (X) { var d = { use: 'karambit: ' + use, len: len, level: 0.48, mix: db, vary: 0, gate: 0.04, poly: 2, variants: 3, make: function (c) { make(c, X); } }; for (var k in o || {}) d[k] = o[k]; return d; }; }
  function puff(X, c, t, d, type, f, q, e, g) { var n = X.white(c, d); X.filt(c, n, type, f, q); X.amp(c, n, e); X.add(c, n, t, g); }
  function thud(X, c, t, f0, f1, d, g) { var s = X.tone(c, d * 4, 'sin', X.env([0, f0, d * 1.6, f1], true)); X.amp(c, s, X.perc(0.0015, d)); X.add(c, s, t, g); }
  // steel, small: three partials that do not agree, gone at once; the ring of it stays under 2 kHz, only the tick at the front is higher
  function steel(X, c, t, f, tau, g) { X.add(c, X.modes(c, tau * 7, f, [1, 1.47, 2.09], [1, 0.55, 0.3], [tau, tau * 0.6, tau * 0.35]), t, g); puff(X, c, t, 0.006, 'bp', 3800, 0.9, X.perc(0.0002, 0.0012), g * 0.7); }
  function rustle(X, c, t, d, dens, f, g, e) { var p = X.crinkle(c, d, dens, 0.0022); X.filt(c, p, 'bp', f, 0.7); X.lp1(c, p, 4200); X.amp(c, p, e || X.perc(0.004, d * 0.35)); X.add(c, p, t, g); }
  var sounds = {
    draw: snd('taken out: a slide of steel and the grip landing', 0.42, -25, function (c, X) { puff(X, c, 0, 0.2, 'bp', X.env([0, 1100, 0.18, 2600]), 1.6, X.env([0, 0, 0.12, 1, 0.2, 0]), 0.5); steel(X, c, 0.17, 1240, 0.035, 0.7); thud(X, c, 0.18, 190, 110, 0.02, 0.8); }, { variants: 1, gate: 0.3 }),
    snap: snd('into the grip', 0.16, -25, function (c, X) { steel(X, c, 0.012, 1050 + 90 * c.v, 0.018, 0.7); thud(X, c, 0, 230, 120, 0.018, 1); puff(X, c, 0, 0.03, 'bp', 1500, 0.8, X.perc(0.001, 0.008), 0.6); }),
    'catch': snd('caught: palm, then steel', 0.2, -25, function (c, X) { thud(X, c, 0, 170, 85, 0.026, 1); puff(X, c, 0, 0.05, 'lp', 1600, 0.7, X.perc(0.001, 0.012), 0.8); steel(X, c, 0.018, 900 + 70 * c.v, 0.014, 0.4); }),
    toss: snd('let go: a little air', 0.2, -27, function (c, X) { puff(X, c, 0, 0.18, 'bp', X.env([0, 500, 0.08, 1300, 0.18, 700]), 1.2, X.env([0, 0, 0.05, 1, 0.18, 0]), 1); steel(X, c, 0, 1150 + 60 * c.v, 0.008, 0.3); }),
    whirr: snd('one turn of the ring on the finger', 0.14, -29, function (c, X) { puff(X, c, 0, 0.13, 'bp', X.env([0, 700, 0.05, 1500 + 120 * c.v, 0.13, 800]), 2.2, X.env([0, 0, 0.045, 1, 0.13, 0]), 1); puff(X, c, 0.03, 0.03, 'bp', 2600, 3, X.perc(0.004, 0.006), 0.22); }, { gate: 0.07 }),
    tick: snd('the edge on a finger nail', 0.05, -29, function (c, X) { steel(X, c, 0, 1500 + 120 * c.v, 0.006, 1); }, { gate: 0.05 }),
    clack: snd('grip against knuckle', 0.09, -27, function (c, X) { X.add(c, X.modes(c, 0.07, 620 + 50 * c.v, [1, 1.9, 2.7], [1, 0.6, 0.3], [0.009, 0.006, 0.004]), 0, 1); puff(X, c, 0, 0.012, 'bp', 1800, 1, X.perc(0.0005, 0.003), 0.6); }),
    clatter: snd('dropped on the floor', 0.6, -26, function (c, X) { [0, 0.11, 0.19, 0.25, 0.29].forEach(function (t, i) { var g = Math.pow(0.68, i); steel(X, c, t, 780 + 260 * c.r(), 0.03, 0.8 * g); thud(X, c, t, 160, 90, 0.014, 0.7 * g); }); }, { variants: 2, gate: 0.2 }),
    slice: snd('through something soft', 0.14, -27, function (c, X) { puff(X, c, 0, 0.09, 'bp', X.env([0, 2200, 0.08, 700]), 1.4, X.env([0, 0, 0.012, 1, 0.09, 0]), 0.8); thud(X, c, 0.06, 260, 150, 0.014, 0.9); }),
    paper: snd('a sheet of paper moves', 0.24, -28, function (c, X) { rustle(X, c, 0, 0.22, 1100, 1700 + 150 * c.v, 1, X.env([0, 0, 0.03, 1, 0.09, 0.5, 0.22, 0])); }, { gate: 0.08 }),
    tear: snd('paper cut along a fold', 0.3, -28, function (c, X) { rustle(X, c, 0, 0.27, X.env([0, 1500, 0.27, 3800]), 2100, 1, X.env([0, 0, 0.02, 0.7, 0.22, 1, 0.27, 0])); }, { variants: 2 }),
    peel: snd('apple skin coming off', 0.3, -28, function (c, X) { X.add(c, X.pops(c, 0.28, 240, { f0: 500, f1: 1500, tau0: 0.001, tau1: 0.004, a0: 0.2, a1: 1 }), 0, 1); rustle(X, c, 0, 0.28, 700, 1100, 0.4, X.env([0, 0, 0.06, 1, 0.28, 0])); }, { gate: 0.12 }),
    crunch: snd('a bite', 0.2, -27, function (c, X) { X.add(c, X.pops(c, 0.16, X.env([0, 900, 0.16, 100]), { f0: 400, f1: 1700, tau0: 0.001, tau1: 0.005, a0: 0.3, a1: 1 }), 0, 1); thud(X, c, 0, 210, 120, 0.016, 0.8); }),
    spoon: snd('steel against a tea cup', 0.3, -30, function (c, X) { X.add(c, X.modes(c, 0.28, 1270 + 110 * c.v, [1, 1.51, 2.3], [1, 0.35, 0.12], [0.05, 0.03, 0.015]), 0, 1); }, { gate: 0.07 }),
    scratch: snd('a pencil, a nib, a blade on wood', 0.13, -29, function (c, X) { rustle(X, c, 0, 0.12, 2600, 1500 + 200 * c.v, 1, X.env([0, 0, 0.02, 1, 0.07, 0.6, 0.12, 0])); }, { gate: 0.06 }),
    pop: snd('a cork, a bubble', 0.08, -27, function (c, X) { var s = X.tone(c, 0.07, 'sin', X.env([0, 320, 0.04, 780 + 60 * c.v], true)); X.amp(c, s, X.perc(0.002, 0.016)); X.add(c, s, 0, 1); }),
    boing: snd('a ruler on the edge of a desk', 0.5, -29, function (c, X) { var s = X.tone(c, 0.48, 'tri', X.env([0, 150, 0.45, 260 + 20 * c.v]), { vib: { r: 17, d: 0.12 } }); X.amp(c, s, X.perc(0.003, 0.11)); X.add(c, s, 0, 1); }, { variants: 2, gate: 0.1 }),
    ding: snd('a small bell', 0.7, -30, function (c, X) { X.add(c, X.modes(c, 0.68, 1046, [1, 1.5, 1.88], [1, 0.3, 0.2], [0.13, 0.08, 0.05]), 0, 1); }, { variants: 1, gate: 0.1 }),
    whoosh: snd('a wide swing', 0.36, -28, function (c, X) { puff(X, c, 0, 0.34, 'bp', X.env([0, 260, 0.16, 900 + 80 * c.v, 0.34, 300]), 1, X.env([0, 0, 0.15, 1, 0.34, 0]), 1); }, { gate: 0.12 }),
    rotor: snd('one beat of a rotor', 0.11, -26, function (c, X) { puff(X, c, 0, 0.1, 'lp', 520 + 40 * c.v, 0.9, X.env([0, 0, 0.02, 1, 0.1, 0]), 1); thud(X, c, 0.005, 95, 60, 0.02, 0.7); }, { gate: 0.05, poly: 3 }),
    slide: snd('something falls a long way', 0.7, -39, function (c, X) { var s = X.tone(c, 0.68, 'sin', X.env([0, 1180, 0.68, 330], true), { vib: { r: 6, d: 0.012 } }); X.amp(c, s, X.env([0, 0, 0.06, 1, 0.5, 0.7, 0.68, 0])); X.add(c, s, 0, 1); }, { variants: 1, gate: 0.4 }),
    thud: snd('something heavy, put down', 0.2, -25, function (c, X) { thud(X, c, 0, 130, 58, 0.04, 1); puff(X, c, 0, 0.03, 'lp', 700, 0.8, X.perc(0.001, 0.01), 0.5); }),
    clap: snd('a small applause: one pair of hands and a few from the back', 1.1, -30, function (c, X) { for (var i = 0; i < 26; i++) { var t = 0.03 + 0.98 * c.r(), g = (0.3 + 0.7 * c.r()) * Math.min(1, (1.08 - t) * 2.2); puff(X, c, t, 0.03, 'bp', 700 + 900 * c.r(), 1.1, X.perc(0.0008, 0.007), g); } }, { variants: 2, gate: 0.3 }),
    pour: snd('tea into a cup', 0.6, -31, function (c, X) { X.add(c, X.pops(c, 0.56, 130, { f0: 350, f1: 1200, tau0: 0.004, tau1: 0.014, a0: 0.2, a1: 1 }), 0, 1); }, { variants: 1, gate: 0.2 })
  };

  /* ------------------------------------------------------------ props */
  var props = {
    // an envelope with its flap (part.flap) and the letter in it (part.sheet): the front looks at the player
    envelope: function () {
      var body = B.mesh([B.box(0.62, 0.36, 0.006, 0xcdbd9a, 0, 0, -0.024), B.box(0.62, 0.36, 0.008, 0xe9dcc0, 0, 0, 0), B.flat([-0.31, -0.18, 0.31, -0.18, 0, 0.05], 0.008, 0xf6ecd6, 0, 0, 0.012), B.box(0.075, 0.09, 0.006, 0xb91c1c, 0.24, 0.115, 0.007), B.box(0.05, 0.062, 0.004, 0xf6ecd6, 0.24, 0.115, 0.012), B.text('EDITOR', 0.038, 0x6b5b45, -0.19, 0.135, 0.006)]);
      var flap = B.group(B.mesh(B.flat([-0.31, 0, 0, -0.2, 0.31, 0], 0.008, 0xd8c8a6))); flap.position.set(0, 0.18, 0.022);
      var sheet = B.mesh([B.box(0.54, 0.34, 0.006, 0xf8f9fc), B.text('REJECT', 0.098, 0xc81e1e, 0, -0.03, 0.005), B.box(0.44, 0.012, 0.004, 0x9aa3b8, 0, 0.13, 0.003), B.box(0.36, 0.012, 0.004, 0x9aa3b8, -0.04, 0.095, 0.003), B.box(0.3, 0.012, 0.004, 0x9aa3b8, -0.07, -0.13, 0.003)]);
      var g = B.group(body, flap, sheet); g.userData = { flap: flap, sheet: sheet }; return g;
    },
    // a salami lying along x: its cut end at x = 0, the rest to the right of it (part.log); part.cut[0..4] are the slices, each with its number
    salami: function () {
      var log = B.mesh([B.cyl(0.098, 0.098, 0.52, 10, 0x7c2230, 0.26, 0, 0, 0, 0, 90, 0xc4545c), B.cyl(0.101, 0.101, 0.05, 10, 0xe9dcc0, 0.3, 0, 0, 0, 0, 90), B.cyl(0.101, 0.101, 0.05, 10, 0xe9dcc0, 0.45, 0, 0, 0, 0, 90), B.cyl(0.035, 0.1, 0.06, 10, 0x641a26, 0.545, 0, 0, 0, 0, 90)]), cut = [], g = B.group(log), i;
      for (i = 0; i < 5; i++) { var s = B.mesh([B.cyl(0.098, 0.098, 0.022, 12, 0x7c2230, 0, 0, 0, 90, 0, 0, 0xc4545c), B.box(0.03, 0.026, 0.004, 0xf3d9cf, -0.05, 0.05, 0.012), B.box(0.024, 0.026, 0.004, 0xf3d9cf, 0.055, -0.045, 0.012), B.box(0.02, 0.022, 0.004, 0xf3d9cf, 0.05, 0.045, 0.012), B.text(String(i + 1), 0.092, 0xffffff, 0, 0, 0.015)]); cut.push(s); g.add(s); }
      g.userData = { log: log, cut: cut }; return g;
    },
    // an apple in nine bands of skin over the flesh (part.skin[0] is the top one) and the ribbon that they become (part.rib)
    apple: function () {
      var g = B.group(), skin = [], rib = [], i, n = 9, r = 0.165, a = [];
      function rad(y) { var k = y / r; return r * Math.sqrt(Math.max(0.04, 1 - k * k * 0.9)) * (1 + 0.06 * k); }
      for (i = 0; i < n; i++) { var y1 = r * (1 - 2 * i / n), y0 = r * (1 - 2 * (i + 1) / n); a.push(B.cyl(rad(y0) * 0.93, rad(y1) * 0.93, y1 - y0, 10, 0xf4ecc8, 0, (y0 + y1) / 2, 0)); var m = B.mesh(B.cyl(rad(y0), rad(y1), y1 - y0 + 0.002, 10, i % 2 ? 0xc62828 : 0xd43a32, 0, (y0 + y1) / 2, 0)); skin.push(m); g.add(m); }
      g.add(B.mesh(a)); g.add(B.mesh([B.box(0.018, 0.08, 0.018, 0x5b3a1e, 0, r + 0.03, 0, 0, 0, 12), B.box(0.075, 0.012, 0.04, 0x4c9a3a, 0.045, r + 0.05, 0, 0, 0, 20)]));
      var hang = B.group(); hang.position.set(r * 0.9, 0, 0.03); g.add(hang);
      for (i = 0; i < 48; i++) { var th = i / 12 * TAU, q = B.mesh([B.box(0.05, 0.05, 0.007, i % 2 ? 0xc62828 : 0xd43a32), B.box(0.05, 0.046, 0.006, 0xf4ecc8, 0, 0, -0.005)]); q.position.set(Math.sin(th) * 0.082, -i * 0.0085, Math.cos(th) * 0.082); q.rotation.set(0, th, -0.18); hang.add(q); rib.push(q); }
      g.userData = { skin: skin, rib: rib, hang: hang }; return g;
    }
  };

  /* ------------------------------------------------------------ tricks */
  var tricks = [
    { id: 'draw', hidden: true, dur: 1.25, back: 0.24,
      rows: [
        [0, { pre: 'away', hx: -0.35, hy: -1.0, hz: 0.15, hrx: -60, on: 'ring', spin: -0.3 }],
        [0.34, { pre: 'away', hx: 0.1, hy: 0.14, hz: 0, spin: 0.35 }, 'out'],
        [0.86, { spin: 4, hx: 0.04, hy: 0.08 }, 'io'],
        [0.96, { on: 'grip', pre: 'fist', hrx: -34, hry: 60, hrz: -8, hy: 0.05 }, 'snap']
      ], ev: [[0.12, 'draw'], [0.9, 'snap']] },
    { id: 'redraw', hidden: true, dur: 0.66, back: 0.2,
      rows: [
        [0, { pre: 'away', hx: -0.3, hy: -0.9, hrx: -66, on: 'ring', spin: 0 }],
        [0.38, { pre: 'away', hx: 0.05, hy: 0.1, hz: 0, spin: 2 }, 'out'],
        [0.46, { on: 'grip', pre: 'fist', hrx: -34, hry: 50, hrz: -10 }, 'snap']
      ], ev: [[0.02, 'draw'], [0.42, 'snap']] },

    // flair
    { key: 'KeyR', id: 'doubleblind', name: 'THE DOUBLE BLIND', dur: 1.5,                                  // three fast turns one way, three the other, seen as a full disc
      rows: [
        [0.13, { pre: 'away', hx: 0.06, hy: 0.14, on: 'ring', spin: -0.14 }, 'out'],
        [0.62, { spin: 3 }, 'io'],
        [0.70, { spin: 3.12, hy: 0.19 }, 'out'],
        [1.16, { spin: 0, hy: 0.12 }, 'io'],
        [1.24, { on: 'grip', pre: 'fist', hrx: -30, hry: 44, hrz: -12, hy: 0.02 }, 'snap']
      ], ev: [[0.66, 'clack'], [1.19, 'snap']] },
    { key: 'KeyT', id: 'twotailed', name: 'TWO-TAILED TEST', dur: 1.35,                                    // up with two turns, down into the hand
      rows: [
        [0.14, { hy: -0.13, hrx: -46, hrz: -4 }, 'out'],
        [0.26, { pre: 'cup', hy: 0.16, hrx: -24 }, 'in'],
        [0.4, { pre: 'open', hy: 0.02, hrx: -40, hry: 10 }, 'out'],
        [0.8, { hy: 0.12, hrx: -44, hrz: -8 }, 'io'],
        [0.9, { pre: 'fist', hy: 0.0, hrx: -32, hry: 24, hrz: -14 }, 'snap']
      ], fly: [[0.25, 0.86, { h: 0.62, x: 0.1, turns: 2, axis: 'z' }]], ev: [[0.95, 'glint']] },
    { key: 'KeyG', id: 'rolling', name: 'ROLLING REVIEW', dur: 1.75,                                       // over the knuckles to the little finger and back
      rows: [
        [0.16, { hx: 0.04, hy: 0.1, hrx: -58, hry: 176, hrz: -6, f1: 0.05, f2: 0.32, f3: 0.36, f4: 0.42, th: 0.5, on: 'ring', spin: 0 }, 'out'],
        [0.34, { spin: 0.5 }, 'io'], [0.36, { on: 'f2', f1: 0.34, f2: 0.05 }], [0.54, { spin: 1 }, 'io'], [0.56, { on: 'f3', f2: 0.38, f3: 0.05 }], [0.74, { spin: 1.5 }, 'io'], [0.76, { on: 'f4', f3: 0.4, f4: 0.05 }],
        [0.96, { spin: 2, hrz: -16 }, 'io'], [1.0, { spin: 2 }], [1.14, { spin: 1.5 }, 'io'], [1.15, { on: 'f3', f4: 0.42, f3: 0.05 }], [1.26, { spin: 1 }], [1.27, { on: 'f2', f3: 0.4, f2: 0.05 }], [1.38, { spin: 0.5, hrz: 0 }], [1.39, { on: 'ring', f2: 0.4, f1: 0.05 }],
        [1.5, { spin: 0 }], [1.5, { on: 'grip' }]
      ], ev: [[0.36, 'clack'], [0.56, 'clack'], [0.76, 'clack'], [1.15, 'clack'], [1.27, 'clack'], [1.39, 'clack'], [1.5, 'snap']], quiet: true },
    { key: 'KeyB', id: 'withdrawn', name: 'WITHDRAWN. RESUBMITTED.', dur: 1.7,                             // behind his back, and in again from the other side
      rows: [
        [0.12, { hx: 0.16, hrz: -30, hry: 40 }, 'out'],
        [0.38, { hx: -1.5, hy: -0.5, hz: 0.5, hrz: 50, hry: 80 }, 'in'],
        [0.5, { on: 'free', kx: 1.9, ky: -0.7, kz: 0.1, krz: 40 }],
        [0.7, { pre: 'open', hx: -1.1, hy: -0.5, hz: 0.3, hrx: -40, hry: 20, hrz: 20 }, 'io'],
        [1.05, { pre: 'open', hx: 0.12, hy: 0.06, hz: 0, hrx: -36, hrz: -20 }, 'out'],
        [1.26, { hx: 0.16 }], [1.36, { pre: 'fist', hx: -0.1, hy: 0, hrx: -30, hry: 24, hrz: 0 }, 'snap']
      ], fly: [[0.62, 1.3, { h: 0.55, turns: 2, axis: 'z' }]], ev: [[0.16, 'whoosh'], [0.56, 'whoosh', { pan: 0.5 }]] },
    { key: 'KeyI', id: 'closereading', name: 'CLOSE READING', dur: 2.9, back: 0.4,                         // turned over slowly, with the light along the edge
      rows: [
        [0.5, { hx: 0.12, hy: 0.24, hz: 0.12, hrx: -12, hry: 4, hrz: 4, f3: 0.74, f4: 0.66 }, 'io'],
        [1.0, { hry: -26, hrz: 12, gl: 0, krz: 0 }, 'io'],
        [1.55, { hry: 8, hrz: -6, gl: 1, krz: 10 }, 'io'],
        [1.95, { krx: 180, krz: 0, hrz: 6, hy: 0.32, hx: 0.04 }, 'back'],                                   // and the other side
        [2.45, { hrz: -4, hry: -8, krz: -10 }, 'lin']
      ], ev: [[1.7, 'tick'], [1.98, 'glint']] },

    // and the others
    { key: 'KeyL', id: 'letter', name: 'LETTER FROM THE EDITOR', out: ['toss', 1.9], dur: 2.5, back: 0.34,                      // opens an envelope. It is not good news
      props: { envelope: [0.0, 2.44] },
      rows: [                                                                                              // the hand
        [0.3, { hx: -0.4, hy: 0.06, hrx: -28, hry: 14, hrz: -12, krz: -4 }, 'io'], [0.42, { hx: -0.44 }, 'out'], [0.62, { hx: 0.0, hy: 0.08, hrz: -4 }, 'in'], [0.74, { hx: 0.06, hy: 0.36, hrz: 14 }, 'out'],
        [1.05, { hx: -0.14, hy: -0.06, hrz: 6, hrx: -34, hry: 30, krz: 0 }, 'io'],
        [1.62, {}], [1.72, { hrz: 18, hy: -0.12 }, 'out'], [1.9, { hrz: 2, hy: -0.04 }, 'io']              // a small nod: as expected
      ],
      lanes: [[                                                                                            // the envelope
        [0, { 'envelope.s': 0.86, 'envelope.x': 0.3, 'envelope.y': -1.0, 'envelope.z': -0.1, 'envelope.rz': 24, 'envelope.rx': -10 }], [0.3, { 'envelope.y': 0.02, 'envelope.rz': -3 }, 'back'],
        [0.42, {}], [0.62, { 'envelope.x': 0.25, 'envelope.rz': 0 }, 'in'], [1.9, {}], [1.98, { 'envelope.y': 0.06, 'envelope.rz': 2 }, 'out'], [2.44, { 'envelope.y': -1.3, 'envelope.rz': -50 }, 'in']
      ]],
      ev: [[0.02, 'paper'], [0.44, 'tear'], [0.92, 'paper'], [1.24, 'tick'], [2.0, 'paper']],
      fn: function (p, t, k) {
        var q = k.prop('envelope').part, o = k.u(t, 0.62, 0.8, 'back'), up = k.u(t, 0.86, 1.2, 'back');
        q.flap.rotation.x = -3.32 * o; q.flap.position.z = 0.022 - 0.054 * o; q.sheet.position.set(0, 0.31 * up, -0.013); q.sheet.rotation.z = 0.05 * Math.sin(t * 5) * up;
      } },
    { key: 'KeyX', id: 'salami', name: 'SALAMI SLICING', fit: [0.84, 0.113], out: ['whirl', 1.95], dur: 2.6, back: 0.36,                              // one salami, five least publishable units
      props: { salami: [0.0, 2.5] },
      rows: [
        [0.28, { hx: -0.14, hy: 0.3, hz: 0.04, hrx: -30, hry: 16, hrz: 2, krx: 180 }, 'io'],               // the hook turned down
        [1.72, {}], [1.98, { hx: -0.1, hy: 0.04, hz: 0, krx: 180, hrz: 0 }, 'io']
      ],
      lanes: [[[0, { 'salami.x': 1.3, 'salami.y': -0.6, 'salami.z': 0, 'salami.s': 0.9 }], [0.26, { 'salami.x': 0.35, 'salami.y': 0.04 }, 'out'], [2.12, {}], [2.5, { 'salami.y': -1.1 }, 'in']]],
      ev: [[0.42, 'slice'], [0.68, 'slice'], [0.94, 'slice'], [1.2, 'slice'], [1.46, 'slice'], [1.98, 'ding']],
      fn: function (p, t, k) {
        var q = k.prop('salami').part, i, chop = 0, gone = 0;
        for (i = 0; i < 5; i++) {
          var h = 0.42 + i * 0.26, c = q.cut[i]; chop = Math.max(chop, t < h ? k.u(t, h - 0.1, h, 'in') : 1 - k.u(t, h + 0.02, h + 0.15, 'out'));
          // a slice falls over on to its back and stands in the queue, its number to the front
          var f = k.u(t, h, h + 0.24, 'out'); if (t >= h) gone = i + 1;
          c.position.set(k.lerp(0.012, -0.34 + i * 0.205, f), -0.26 * f * f + 0.16 * k.bump(t, h, h + 0.24) - (i % 2) * 0.012 * f, 0.15 * Math.min(1, f * 2.2)); c.rotation.set(0, k.lerp(Math.PI / 2, 0, f) + 0.1 * Math.sin(t * 40) * k.bump(t, h + 0.24, h + 0.36), 0); c.visible = t >= h;
        }
        q.log.scale.x = 1 - gone * 0.1;
        if (t > 0.3 && t < 1.75) { p.hy -= 0.17 * chop; p.hrz -= 15 * chop; }
      } },
    { key: 'KeyH', id: 'helicopter', name: 'HELICOPTER VIEW', dur: 2.7, back: 0.3,                          // the ring as a rotor, and he is nearly taken along
      rows: [
        [0.2, { pre: 'up', hx: -0.06, hy: -0.16, hz: -0.14, on: 'ring', spin: 0 }, 'out'],
        [0.7, { hy: -0.22 }, 'io'], [1.2, { hy: 0.1, hx: 0 }, 'io'], [1.72, { hy: 0.5, hx: 0.12, hrz: -8 }, 'io'], [2.02, { hy: -0.26, hx: -0.04, hrz: 0 }, 'in'], [2.2, { hy: -0.12 }, 'back'],
        [2.32, { on: 'grip', pre: 'fist', hrx: -30, hry: 24, hrz: -14, hz: 0 }, 'snap']
      ],
      lanes: [[[0.2, {}], [0.9, { spin: 3.4 }, 'in'], [1.75, { spin: 10.4 }, 'lin'], [2.25, { spin: 12 }, 'out']]],
      ev: [[2.03, 'thud'], [2.3, 'snap']],
      fn: function (p, t, k) {
        var lift = k.bump(t, 0.85, 2.0); p.hx += 0.035 * lift * k.wave(t, 7.3); p.hrz += 5 * lift * k.wave(t, 6.1, 0.3); p.hy += 0.02 * lift * k.wave(t, 9.7);
        p.f2 -= 0.35 * lift; p.f3 -= 0.45 * lift; p.f4 -= 0.55 * lift; p.th -= 0.5 * lift;                       // the other fingers lose their nerve
        var b = Math.floor(p.spin * 2); if (t > 0.5 && t < 2.1 && b !== k.mem.n) { k.mem.n = b; k.play('rotor', { gain: 0.45 + 0.55 * lift, rate: 0.9 + 0.3 * lift }); }
      }, quiet: true },
    { key: 'KeyP', id: 'peel', name: 'PEEL REVIEW', fit: [0.74, 0], out: ['roll', 2.05], dur: 2.8, back: 0.34,                                   // an apple, in one ribbon
      props: { apple: [0.0, 2.74] },
      rows: [
        [0.28, { hx: 0.0, hy: 0.32, hrx: -34, hry: 20, hrz: -8, krz: 0 }, 'io'],
        [1.85, { hx: 0.0, hy: 0.02, hrz: -14 }, 'lin'], [2.1, { hx: -0.1, hy: -0.04, hrz: -2 }, 'io']
      ],
      lanes: [[[0, { 'apple.x': 0.42, 'apple.y': -1.0, 'apple.z': -0.24, 'apple.rx': 12 }], [0.28, { 'apple.y': 0.12 }, 'back'], [1.9, {}], [2.1, { 'apple.rx': 0 }, 'io'], [2.34, { 'apple.y': 0.2 }, 'out'], [2.74, { 'apple.y': -1.1 }, 'in']]],
      ev: [[0.36, 'peel'], [0.62, 'peel'], [0.88, 'peel'], [1.14, 'peel'], [1.4, 'peel'], [1.66, 'peel'], [2.06, 'glint'], [2.12, 'ding']],
      fn: function (p, t, k) {
        var a = k.prop('apple'), q = a.part, u = k.clamp((t - 0.34) / 1.5, 0, 1), n = u * 9, i;
        a.o.rotation.y = -u * 9 * 1.7; q.hang.rotation.y = u * 9 * 1.7;                                             // the apple turns, what hangs from it does not
        for (i = 0; i < 9; i++) q.skin[i].visible = i >= n;
        // the ribbon grows at the cut and pushes what is there already down: the last piece is the one at the knife
        for (i = 0; i < 48; i++) { var j = u * 48 - i; q.rib[i].visible = j > 0; q.rib[i].position.y = -j * 0.0085 * (1 + 0.10 * Math.sin(t * 7)); }
        q.hang.rotation.y += -u * 48 / 12 * TAU + 0.6; var g = -a.o.rotation.y + 0.45, y = 0.15 - 0.29 * u, rr = 0.165 * Math.sqrt(Math.max(0.1, 1 - y * y / 0.03)) + 0.03;
        q.hang.position.set(rr * Math.sin(g), y - 1.6 * k.u(t, 1.9, 2.3, 'in'), rr * Math.cos(g)); q.hang.visible = t < 2.3;
        if (t > 0.34 && t < 1.85) { p.hx += 0.018 * k.wave(t, 3.8); p.krz += 6 * k.wave(t, 3.8, 0.25); }
      } },
    { key: 'KeyU', id: 'followup', name: 'LOST TO FOLLOW-UP', dur: 3.5, back: 0.3,                           // up, and gone. He waits. It does come back
      rows: [
        [0.16, { hy: -0.2, hrx: -50 }, 'out'], [0.27, { hy: 0.3, hrx: -20, pre: 'open' }, 'in'],
        [0.6, { hy: 0.0, hrx: -34 }, 'io'], [0.95, {}],
        [1.2, { pre: 'tray', hx: 0.02, hy: -0.02 }, 'io'], [2.75, {}],
        [2.96, { pre: 'cup', hrx: -52, hry: 12, hy: 0.14 }, 'io'], [3.04, {}], [3.12, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hy: -0.04 }, 'snap']
      ], fly: [[0.26, 3.05, { h: 7, turns: 7, axis: 'z' }]], ev: [[0.5, 'slide', { rate: 1.5, gain: 0.5 }], [2.2, 'slide']],
      fn: function (p, t, k) {                                                                                    // fingers drum, from the little one on; then he holds the hand a little to the left. And to the right
        if (t > 1.25 && t < 2.1) { var c = (t * 2.6) % 1, i, n = ['f4', 'f3', 'f2', 'f1']; for (i = 0; i < 4; i++) p[n[i]] += 0.34 * k.bump(c, i * 0.16, i * 0.16 + 0.34); if (c < k.mem.n) k.play('tick', { gain: 0.5 }); k.mem.n = c; }
        if (t > 2.05 && t < 2.8) p.hx += 0.14 * Math.sin((t - 2.05) / 0.75 * TAU);
      } },

    // the keys of the fight itself: a third of a second, no name, only when nothing else is going on
    { key: 'Space', id: 'f-jump', flick: true, dur: 0.42, back: 0.1, rows: [[0.06, { on: 'ring', f1: 0.35, f2: 0.7, spin: 0, hy: -0.03 }], [0.32, { spin: 1, hy: 0.05 }, 'io'], [0.33, { on: 'grip' }]], ev: [[0.33, 'tick']] },
    { key: 'KeyF', id: 'f-fire', flick: true, dur: 0.3, back: 0.18, rows: [[0.08, { hrz: 14, hrx: -44, hx: -0.07, hy: 0.05, krz: 16 }, 'out'], [0.12, {}]] },
    { key: 'KeyW', id: 'f-forward', flick: true, dur: 0.42, back: 0.24, rows: [[0.14, { hrx: -52, hry: 44, hz: -0.1, hy: 0.05, krz: 34, f2: 0.7, f3: 0.6, f4: 0.5 }, 'out'], [0.18, {}]] }
  ];
  return { props: props, sounds: sounds, tricks: tricks };
});

/* =============================================================================
   The number row, the function keys and the corner above the arrows: knife flair, and jokes about statistics, genetics and experiments. Names begin with a_
   ============================================================================= */
(window.KarambitTricks = window.KarambitTricks || []).push(function (K) {
  'use strict';
  var B = K.B, TAU = Math.PI * 2, RAD = Math.PI / 180, V = new K.THREE.Vector3(), V2 = new K.THREE.Vector3(), O = new K.THREE.Vector3(0, 0, 0);
  var PAPER = 0xf8f9fc, CREAM = 0xf3ead2, INK = 0x35405c, RED = 0xc81e1e, GOLD = 0xfde725, BLUE = 0x3b6fd4, GREEN = 0x2fae66;

  /* ------------------------------------------------------------ helpers */
  // a prop that comes up from below at t0..t1 and goes down again at t2..t3: a lane for it
  function visit(n, o, t0, t1, t2, t3) { var a = {}, b = {}, c = {}, k; for (k in o) a[n + '.' + k] = o[k]; a[n + '.y'] = -1.05; b[n + '.y'] = [o.y || 0, 'back']; c[n + '.y'] = [-1.15, 'in']; return [[t0, a], [t1, b], [t2, {}], [t3, c]]; }
  // how far down a blade is that strikes at each of these times: quick down, slower up
  function chop(k, t, hits, pre, post) { var m = 0, i, h; for (i = 0; i < hits.length; i++) { h = hits[i]; m = Math.max(m, t < h ? k.u(t, h - pre, h, 'in') : 1 - k.u(t, h + 0.03, h + post, 'out')); } return m; }
  // something let go at time a: thrown with vx vy, turning w degrees a second
  function drop(o, t, a, x, y, z, vx, vy, w) { var s = Math.max(0, t - a); o.position.set(x + vx * s, y + vy * s - 2.6 * s * s, z); o.rotation.z = w * RAD * s; }
  function pop(k, o, t, a, e) { o.visible = t >= a; if (o.visible) o.scale.setScalar(Math.max(0.001, k.u(t, a, a + 0.2, e || 'back'))); }
  function star(r, col, x, y, z) { var a = [], i; for (i = 0; i < 5; i++) a.push(B.flat([-r * 0.33, r * 0.3, r * 0.33, r * 0.3, 0, r], 0.014, col, x, y, z, 0, 0, i * 72)); a.push(B.cyl(r * 0.42, r * 0.42, 0.014, 5, col, x, y, z, 90, 0, 0)); return a; }
  function lines(w, n, x, y, dy, z, col) { var a = [], i; for (i = 0; i < n; i++) a.push(B.box(w * (i === n - 1 ? 0.6 : i % 3 === 1 ? 0.9 : 1), 0.013, 0.004, col || 0x9aa3b8, x - (i === n - 1 ? w * 0.2 : i % 3 === 1 ? w * 0.05 : 0), y - i * dy, z)); return a; }
  // spell(): a word as its letters, [x of the middle, parts] for each; word(): the same words in one piece
  function spell(s, h, col, y, z) { var k = -B.width(s, h) / 2, a = [], i, c; for (i = 0; i < s.length; i++) { c = B.width(s[i], h); a.push([k + c / 2, s[i] === ' ' ? [] : [B.text(s[i], h, col, 0, y || 0, z || 0)]]); k += c + h / 5; } return a; }
  function word(s, h, col, x, y, z) { return [B.text(s, h, col, x, y, z)]; }
  function sign(w, h, col, list) { return B.mesh([B.box(w, h, 0.012, col, 0, 0, -0.01)].concat(list)); }
  function kids(n, make) { var a = [], i; for (i = 0; i < n; i++) a.push(make(i)); return a; }
  function pack(part, list) { var g = B.group.apply(B, list); g.userData = part; return g; }

  /* ------------------------------------------------------------ sounds */
  var sounds = {
    a_type: function (X) { return { use: 'karambit: a key of a typewriter', len: 0.07, level: 0.48, mix: -29, vary: 0, gate: 0.04, poly: 2, variants: 3, make: function (c) { var n = X.white(c, 0.02); X.filt(c, n, 'bp', 1700 + 150 * c.v, 0.9); X.amp(c, n, X.perc(0.0005, 0.004)); X.add(c, n, 0, 1); X.add(c, X.modes(c, 0.06, 410 + 40 * c.v, [1, 2.3], [1, 0.4], [0.01, 0.005]), 0.004, 0.8); } }; },
    a_squeak: function (X) { return { use: 'karambit: a rubber duck, pressed', len: 0.26, level: 0.48, mix: -31, vary: 0, gate: 0.1, poly: 1, variants: 2, make: function (c) { var s = X.tone(c, 0.24, 'tri', X.env([0, 620, 0.05, 1150 + 90 * c.v, 0.13, 900, 0.24, 640], true), { vib: { r: 31, d: 0.03 } }); X.amp(c, s, X.env([0, 0, 0.012, 1, 0.1, 0.7, 0.14, 0.15, 0.17, 0.6, 0.24, 0])); X.add(c, s, 0, 1); } }; },
    a_mew: function (X) { return { use: 'karambit: a very small cat', len: 0.36, level: 0.48, mix: -34, vary: 0, gate: 0.2, poly: 1, variants: 2, make: function (c) { var s = X.tone(c, 0.34, 'tri', X.env([0, 520, 0.1, 880 + 60 * c.v, 0.34, 560], true), { vib: { r: 9, d: 0.02 } }); X.filt(c, s, 'bp', X.env([0, 700, 0.12, 1500, 0.34, 800]), 1.1); X.amp(c, s, X.env([0, 0, 0.04, 1, 0.2, 0.7, 0.34, 0])); X.add(c, s, 0, 1); } }; },
    a_rewind: function (X) { return { use: 'karambit: a tape runs backwards', len: 0.36, level: 0.48, mix: -30, vary: 0, gate: 0.2, poly: 1, variants: 1, make: function (c) { var n = X.white(c, 0.34); X.filt(c, n, 'bp', X.env([0, 500, 0.3, 1700, 0.34, 900]), 3); X.amp(c, n, X.env([0, 0, 0.05, 0.7, 0.3, 1, 0.34, 0])); X.add(c, n, 0, 1); var s = X.tone(c, 0.34, 'tri', X.env([0, 240, 0.32, 760], true), { vib: { r: 22, d: 0.09 } }); X.amp(c, s, X.env([0, 0, 0.04, 1, 0.34, 0])); X.add(c, s, 0, 0.35); } }; },
    a_pump: function (X) { return { use: 'karambit: one stroke of an air pump', len: 0.2, level: 0.48, mix: -29, vary: 0, gate: 0.08, poly: 1, variants: 2, make: function (c) { var n = X.white(c, 0.18); X.filt(c, n, 'bp', X.env([0, 420, 0.16, 1100 + 80 * c.v]), 1.6); X.amp(c, n, X.env([0, 0, 0.03, 1, 0.14, 0.8, 0.18, 0])); X.add(c, n, 0, 1); } }; },
    a_hiss: function (X) { return { use: 'karambit: the air goes out', len: 0.5, level: 0.48, mix: -30, vary: 0, gate: 0.2, poly: 1, variants: 1, make: function (c) { var n = X.white(c, 0.48); X.filt(c, n, 'bp', X.env([0, 1900, 0.48, 500]), 1.3); X.amp(c, n, X.env([0, 0, 0.01, 1, 0.48, 0])); X.add(c, n, 0, 1); var s = X.tone(c, 0.46, 'tri', X.env([0, 330, 0.46, 110], true), { vib: { r: 27, d: 0.16 } }); X.amp(c, s, X.env([0, 0, 0.02, 1, 0.46, 0])); X.add(c, s, 0, 0.5); } }; },
    a_beep: function (X) { return { use: 'karambit: a computer, unimpressed', len: 0.2, level: 0.48, mix: -33, vary: 0, gate: 0.08, poly: 1, variants: 1, make: function (c) { var s = X.tone(c, 0.18, 'tri', X.env([0, 392, 0.08, 392, 0.081, 294, 0.18, 294])); X.amp(c, s, X.env([0, 0, 0.004, 1, 0.15, 0.8, 0.18, 0])); X.add(c, s, 0, 1); } }; }
  };

  /* ------------------------------------------------------------ props */
  function pea(col, bad) { var p = [B.cyl(0.026, 0.05, 0.026, 9, col, 0, -0.031, 0), B.cyl(0.05, 0.05, 0.036, 9, col), B.cyl(0.05, 0.026, 0.026, 9, col, 0, 0.031, 0), B.box(0.018, 0.018, 0.01, 0xffffff, -0.018, 0.022, 0.044)]; if (bad) p.push(B.box(0.05, 0.012, 0.02, 0x1f5a24, 0.01, -0.012, 0.043, 0, 0, 24), B.box(0.012, 0.04, 0.02, 0x1f5a24, 0.026, 0.01, 0.038, 0, 0, -20), B.box(0.034, 0.01, 0.02, 0x1f5a24, -0.02, 0.0, 0.046, 0, 0, -30)); return p; }
  function shift(parts, x, y, z) { parts.forEach(function (p) { for (var i = 0; i < p.p.length; i += 3) { p.p[i] += x; p.p[i + 1] += y; p.p[i + 2] += z; } }); return parts; }
  function person(c, s) {                                                                                  // cut from paper: head, body, arms that reach the neighbours, legs
    return B.mesh([B.cyl(0.036 * s, 0.036 * s, 0.006, 8, c, 0, 0.118 * s, 0, 90, 0, 0), B.box(0.022 * s, 0.03 * s, 0.006, c, 0, 0.08 * s, 0), B.flat([-0.042 * s, -0.05 * s, 0.042 * s, -0.05 * s, 0.03 * s, 0.07 * s, -0.03 * s, 0.07 * s], 0.006, c), B.box(0.136, 0.022 * s, 0.006, c, 0, 0.052 * s, 0), B.box(0.028 * s, 0.1 * s, 0.006, c, -0.024 * s, -0.098 * s, 0, 0, 0, -6), B.box(0.028 * s, 0.1 * s, 0.006, c, 0.024 * s, -0.098 * s, 0, 0, 0, 6),
      B.box(0.008 * s, 0.01 * s, 0.003, INK, -0.012 * s, 0.124 * s, 0.005), B.box(0.008 * s, 0.01 * s, 0.003, INK, 0.012 * s, 0.124 * s, 0.005)]);
  }
  function spinz(p, d) { var c = Math.cos(d * RAD), s = Math.sin(d * RAD), i, x; for (i = 0; i < p.p.length; i += 3) { x = p.p[i]; p.p[i] = x * c - p.p[i + 1] * s; p.p[i + 1] = x * s + p.p[i + 1] * c; } return p; }
  function valley(x) { return x < 0.2 ? 0.3 * (1 - x / 0.2) * (1 - x / 0.2) : x < 0.5 ? 0.1 * (1 - Math.cos(Math.PI * (x - 0.2) / 0.3)) : x < 0.8 ? 0.2 - 0.2 * (1 - Math.cos(Math.PI * (x - 0.5) / 0.3)) : -0.2 + 8 * (x - 0.8) * (x - 0.8); }
  function slotX(i) { return 0.045 + i * 0.09 + Math.floor(i / 3) * 0.035; }
  var WALK = [[0.2, 0.1], [0.4, 0.26], [0.22, 0.44], [0.46, 0.6], [0.52, 0.3], [0.3, 0.02], [0.6, 0.08], [0.42, -0.2], [0.72, -0.16]], KM = [[0.06, 0.46], [0.24, 0.36], [0.4, 0.2], [0.6, 0.08], [0.74, -0.12], [0.92, -0.26]];
  var props = {
    // a scatter plot, with one point that spoils it
    a_scatter: function () {
      var card = [B.box(0.68, 0.46, 0.01, CREAM, 0, 0, -0.012), B.box(0.014, 0.38, 0.008, INK, -0.28, 0.005, 0), B.box(0.58, 0.014, 0.008, INK, 0.01, -0.18, 0)], i, j = [0.02, -0.018, 0.012, -0.02, 0.018, -0.008, 0.01];
      for (i = 0; i < 7; i++) card.push(B.box(0.032, 0.032, 0.012, BLUE, -0.2 + i * 0.066, -0.13 + i * 0.043 + j[i], 0.004, 0, 0, 45));
      var fit = B.mesh(B.box(0.54, 0.012, 0.006, 0xe08a1e)), bad = B.mesh([B.box(0.052, 0.052, 0.02, RED, 0, 0, 0, 0, 0, 45), B.box(0.02, 0.02, 0.022, 0xff8a80, -0.006, 0.006, 0, 0, 0, 45)]), r = B.mesh(word('R=1.00', 0.085, GREEN));
      return pack({ fit: fit, bad: bad, r: r }, [B.mesh(card), fit, bad, r]);
    },
    // three axes, each lit while it is used
    a_axes: function () { var a = [B.mesh(B.box(1.0, 0.012, 0.012, 0xff6b5e)), B.mesh(B.box(0.012, 0.86, 0.012, 0x59d98a)), B.mesh(kids(20, function (i) { return B.box(0.045, 0.012, 0.012, 0x6fb1ff, Math.cos(i / 20 * TAU) * 0.4, Math.sin(i / 20 * TAU) * 0.4, 0, 0, 0, i * 18 + 90); }))]; return pack({ a: a }, a); },
    a_punnett: function () {
      var c = [B.box(0.52, 0.52, 0.012, CREAM, 0, 0, -0.02), B.box(0.012, 0.52, 0.012, INK, -0.1, 0, -0.012), B.box(0.012, 0.52, 0.012, INK, 0.08, 0, -0.012), B.box(0.52, 0.012, 0.012, INK, 0, 0.1, -0.012), B.box(0.52, 0.012, 0.012, INK, 0, -0.08, -0.012)], y = 0xf2c230, g = 0x54b04a;
      [[-0.01, 0.175, y], [0.17, 0.175, g], [-0.175, 0.01, y], [-0.175, -0.17, g]].forEach(function (d) { c = c.concat(shift(pea(d[2]), d[0], d[1], 0)); });
      var p = [[-0.01, 0.01, y], [0.17, 0.01, y], [-0.01, -0.17, y], [0.17, -0.17, g]].map(function (d, i) { var m = B.mesh(pea(d[2], i === 3)); m.position.set(d[0], d[1], 0.02); return m; });
      return pack({ p: p }, [B.mesh(c)].concat(p));
    },
    // P = 0.06, .05, .04
    a_pvalue: function () {
      var d = ['6', '5', '4'].map(function (s) { var m = B.mesh(B.text(s, 0.14, s === '6' ? RED : s === '5' ? 0xd98a1e : GREEN)); m.position.set(0.203, 0, 0.008); return m; }), chip = kids(6, function (i) { return B.mesh(B.box(0.028, 0.028, 0.02, i < 3 ? RED : 0xd98a1e)); }), s = B.mesh(star(0.1, GOLD, 0, 0, 0));
      s.position.set(0.23, 0.13, 0.03); return pack({ d: d, chip: chip, star: s }, [B.mesh([B.box(0.6, 0.24, 0.014, CREAM, 0, 0, -0.008), B.box(0.6, 0.016, 0.016, INK, 0, 0.12, -0.008), B.box(0.6, 0.016, 0.016, INK, 0, -0.12, -0.008)].concat(word('P=.0', 0.14, INK, -0.055, 0, 0.006)))].concat(d, chip, [s]));
    },
    a_authors: function () { var m = kids(6, function (i) { return person(i % 2 ? 0xdfe7f5 : PAPER, i === 5 ? 0.6 : 1); }), bits = kids(5, function (i) { return B.mesh(B.flat([-0.02, -0.012, 0.02, -0.012, 0, 0.022], 0.004, i % 2 ? PAPER : 0xdfe7f5)); }); return pack({ m: m, bits: bits }, m.concat(bits)); },
    // the way the tip goes, an eight lying down
    a_eight: function () { var m = kids(15, function (i) { return B.mesh(kids(3, function (j) { var a = (i * 3 + j) / 45 * TAU; return B.box(0.034, 0.014, 0.004, j % 2 ? 0x1c8f6c : 0x2c62b8, 0.34 * Math.sin(a), 0.15 * Math.sin(2 * a), 0, 0, 0, Math.atan2(0.3 * Math.cos(2 * a), 0.34 * Math.cos(a)) / RAD); }), { glow: true }); }); return pack({ m: m }, m); },
    a_dial: function () { var m = kids(10, function (i) { return B.mesh(kids(3, function (j) { var d = 84 - (i * 3 + j) * 12; return B.box(0.085, 0.022, 0.004, i > 8 ? 0xc02818 : 0x1c8f6c, Math.cos(d * RAD) * 0.72, Math.sin(d * RAD) * 0.72, 0, 0, 0, d + 90); }), { glow: true }); }); return pack({ m: m }, m); },
    a_nil: function () { return B.mesh([B.box(0.014, 0.26, 0.014, 0xcbb489, 0, 0.13, 0), B.box(0.2, 0.17, 0.012, PAPER, 0.08, 0.3, 0), B.text('0', 0.12, RED, 0.08, 0.3, 0.008)]); },
    a_plinth: function () { return B.mesh([B.box(0.66, 0.15, 0.2, 0xd7dbe6, 0, 0, 0), B.box(0.72, 0.03, 0.24, PAPER, 0, 0.088, 0), B.box(0.02, 0.07, 0.03, 0x9aa3b8, -0.22, 0.13, 0), B.box(0.02, 0.07, 0.03, 0x9aa3b8, 0.16, 0.13, 0)].concat(word('PLACEBO', 0.09, INK, 0, 0, 0.104))); },
    a_back: function () { return B.mesh([B.flat([-0.12, 0, 0, -0.08, 0, 0.08], 0.004, 0x3f86b8, 0, 0, 0), B.flat([-0.12, 0, 0, -0.08, 0, 0.08], 0.004, 0x3f86b8, 0.13, 0, 0)], { glow: true }); },
    // a page in the typewriter: three columns, each filled when he stops there
    a_sign: function () { return sign(B.width('N = 1', 0.13) + 0.13, 0.22, PAPER, word('N = 1', 0.13, RED, 0, 0, 0.002).concat([B.box(0.02, 0.1, 0.014, 0xcbb489, 0, -0.15, -0.02)])); },
    a_xy: function () { var x = sign(0.17, 0.19, PAPER, word('X', 0.13, BLUE, 0, 0, 0.002)), y = sign(0.17, 0.19, PAPER, word('Y', 0.13, RED, 0, 0, 0.002)); return pack({ x: x, y: y }, [x, y]); },
    a_columns: function () {
      var c = ['N', 'P', 'SE'].map(function (s, i) { var a = word(s, 0.09, INK, 0, 0.12, 0.004), j; for (j = 0; j < 4; j++) a.push(B.box(0.12 - 0.03 * ((i + j) % 2), 0.02, 0.003, 0x7f8aa6, 0, 0.03 - j * 0.052, 0.003)); var m = B.mesh(a); m.position.set(-0.27 + i * 0.27, 0, 0.004); return m; });
      return pack({ c: c }, [B.mesh([B.box(0.86, 0.42, 0.01, PAPER, 0, 0, -0.008), B.box(0.86, 0.02, 0.012, 0xb9c1d4, 0, 0.2, -0.006), B.box(0.82, 0.01, 0.004, 0xb9c1d4, 0, 0.065, -0.002)].concat(kids(4, function (i) { return B.box(0.01, 0.38, 0.004, 0xb9c1d4, -0.405 + i * 0.27, -0.01, -0.002); })))].concat(c));
    },
    a_pan: function () { var butter = B.mesh([B.box(0.09, 0.03, 0.09, 0xffe066), B.box(0.09, 0.006, 0.09, 0xfff3b0, 0, 0.017, 0)]); return pack({ butter: butter }, [B.mesh([B.cyl(0.24, 0.3, 0.055, 16, 0x4a5162, 0, 0, 0, 0, 0, 0, 0x6b7488), B.cyl(0.31, 0.31, 0.012, 16, 0x9aa3b8, 0, 0.022, 0, 0, 0, 0, 0x5a6377), B.cyl(0.27, 0.27, 0.006, 16, 0x343946, 0, 0.031, 0), B.box(0.36, 0.032, 0.055, 0x9b5b2e, -0.46, 0.02, 0)]), butter]); },
    a_hoop: function () { return B.mesh(kids(18, function (i) { var a = i / 18 * TAU; return B.box(0.078, 0.03, 0.03, [0xff5fa2, PAPER, 0x3fd6c8][i % 3], Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0, 90 - i * 20, 0); })); },
    a_ceiling: function () {
      var c = [B.box(0.62, 0.13, 0.12, 0xe4e8f2, 0.02, 0, 0), B.box(0.64, 0.025, 0.14, 0x9aa3b8, 0.02, 0.07, 0), B.text('MAX. 10', 0.09, RED, 0.04, 0, 0.064), B.box(0.05, 0.56, 0.02, CREAM, -0.31, -0.24, 0.03)], i, d = kids(6, function (i) { return B.mesh(B.box(0.022, 0.022, 0.022, i % 2 ? 0xe4e8f2 : 0xb9c1d4, 0, 0, 0, 0, 0, 30)); });
      for (i = 0; i < 6; i++) c.push(B.box(i % 5 ? 0.03 : 0.05, 0.012, 0.006, INK, i % 5 ? -0.3 : -0.31, -0.02 - i * 0.092, 0.042)); var crack = B.mesh([B.box(0.1, 0.01, 0.01, 0x4a5162, 0.03, -0.05, 0.062, 0, 0, 24), B.box(0.09, 0.01, 0.01, 0x4a5162, -0.05, -0.046, 0.062, 0, 0, -34)]); return pack({ d: d, crack: crack }, [B.mesh(c), crack].concat(d));
    },
    // the estimate with its interval: part.l, part.r the ends, part.m the line between
    a_interval: function () { var l = B.mesh(B.box(0.018, 0.13, 0.018, 0xffd84a)), r = B.mesh(B.box(0.018, 0.13, 0.018, 0xffd84a)), m = B.mesh(B.box(1, 0.016, 0.014, 0xffd84a)); return pack({ l: l, r: r, m: m }, [l, r, m]); },
    a_sample: function () { var a = B.mesh([B.box(0.36, 0.17, 0.012, CREAM, 0, 0, -0.008), B.text('N=9', 0.11, RED)]), b = B.mesh([B.box(0.7, 0.17, 0.012, PAPER, 0, 0, -0.008), B.text('N=90000', 0.11, GREEN)]); return pack({ a: a, b: b }, [a, b]); },
    // the valley he cannot get out of, and the deeper one next to it
    a_valley: function () {
      var a = [], i, n = 30; for (i = 0; i < n; i++) { var x0 = i / n, x1 = (i + 1) / n, y0 = valley(x0), y1 = valley(x1), l = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)); a.push(B.box(l + 0.006, 0.022, 0.05, i % 2 ? 0xd7dbe6 : 0xaab4cc, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(y1 - y0, x1 - x0) / RAD)); }
      var s = B.mesh(star(0.055, GOLD, 0, 0, 0)); s.position.set(0.8, -0.13, 0); return pack({ star: s }, [B.mesh(a), s]);
    },
    a_flag: function () { var l = ['H', 'E', 'L', 'P'], m = l.map(function (c, i) { return B.mesh([B.box(0.112, 0.2, 0.008, PAPER, 0.056, 0, 0)].concat([B.text(c, 0.12, RED, 0.056, 0, 0.007)])); }); return pack({ m: m }, m); },
    a_version: function () { var m = [['DRAFT 1', INK], ['FINAL', GREEN], ['FINAL 2', GREEN], ['FINAL 27', GREEN], ['DRAFT 2', RED]].map(function (d) { return sign(0.72, 0.24, PAPER, word(d[0], 0.095, d[1], 0, 0, 0.002).concat([B.box(0.72, 0.014, 0.014, 0xb9c1d4, 0, 0.12, -0.01), B.box(0.1, 0.03, 0.02, 0x9aa3b8, 0, 0.125, -0.006)])); }); return pack({ m: m }, m); },
    a_light: function () { return pack({ spot: null }, [B.mesh([B.cyl(0.085, 0.085, 0.002, 14, 0x3c3a26, 0, 0, 0, 90, 0, 0), B.cyl(0.05, 0.05, 0.002, 12, 0x4a4426, 0, 0, 0.002, 90, 0, 0)], { glow: true })]); },
    a_beam: function () { return B.mesh(B.flat([0, -0.008, 1, -0.05, 1, 0.05, 0, 0.008], 0.002, 0x24230f), { glow: true }); },
    a_cat: function () {
      var f = 0xf0913a, d = 0xc96f22, w = 0xfff1de, tail = B.mesh([B.box(0.028, 0.13, 0.028, d, 0, 0.06, 0), B.box(0.03, 0.035, 0.03, w, 0, 0.13, 0)]), head = B.mesh([B.box(0.12, 0.1, 0.11, f), B.flat([-0.018, 0, 0.018, 0, 0, 0.05], 0.03, d, -0.035, 0.048, 0), B.flat([-0.018, 0, 0.018, 0, 0, 0.05], 0.03, d, 0.035, 0.048, 0), B.box(0.05, 0.036, 0.012, w, 0.02, -0.024, 0.056), B.box(0.018, 0.024, 0.008, 0x1c5c3c, -0.012, 0.014, 0.057), B.box(0.018, 0.024, 0.008, 0x1c5c3c, 0.042, 0.014, 0.057), B.box(0.014, 0.01, 0.008, 0xff8a9a, 0.02, -0.01, 0.063)]);
      tail.position.set(-0.1, 0.06, 0); head.position.set(0.12, 0.13, 0.01); return pack({ tail: tail, head: head }, [B.mesh([B.box(0.22, 0.1, 0.1, f, 0, 0.055, 0), B.box(0.03, 0.104, 0.104, d, -0.04, 0.056, 0), B.box(0.03, 0.104, 0.104, d, 0.03, 0.056, 0), B.box(0.035, 0.05, 0.035, w, 0.08, -0.015, 0.03), B.box(0.035, 0.05, 0.035, w, -0.08, -0.015, 0.03), B.box(0.035, 0.05, 0.035, d, 0.05, -0.015, -0.03), B.box(0.035, 0.05, 0.035, d, -0.05, -0.015, -0.03)]), tail, head]);
    },
    // a pencil with its rubber at x = 0 and the point to the left; part.body gets shorter, part.tip follows it
    a_pencil: function () {
      var body = B.mesh([B.cyl(0.042, 0.042, 0.56, 6, 0xf2b52b, -0.28, 0, 0, 0, 0, 90), B.box(0.56, 0.012, 0.006, 0xd18f14, -0.28, 0, 0.037)]), tip = B.mesh([B.cyl(0.042, 0.012, 0.1, 6, 0xecd0a0, -0.05, 0, 0, 0, 0, 90), B.cyl(0.013, 0.001, 0.035, 6, 0x4a5162, -0.117, 0, 0, 0, 0, 90)]), c = kids(12, function (i) { return B.mesh([B.box(0.055, 0.012, 0.03, i % 3 ? 0xecd0a0 : 0xf2b52b, 0, 0, 0, 0, 0, 20), B.box(0.03, 0.012, 0.03, 0xecd0a0, 0.034, 0.012, 0, 0, 0, 75)]); });
      return pack({ body: body, tip: tip, c: c }, [B.mesh([B.cyl(0.044, 0.044, 0.045, 8, 0xb9c1d4, 0.02, 0, 0, 0, 0, 90), B.cyl(0.042, 0.038, 0.06, 8, 0xf08a96, 0.07, 0, 0, 0, 0, 90)]), body, tip].concat(c));
    },
    a_bar: function () {
      var f = B.mesh(shift([B.box(0.6, 0.075, 0.012, GREEN)], 0.3, 0, 0)), p = [['8%', INK], ['64%', INK], ['99%', INK], ['0%', RED]].map(function (d) { var m = B.mesh(B.text(d[0], 0.1, d[1])); m.position.set(0, 0.075, 0.006); return m; }); f.position.set(-0.3, -0.045, 0);
      return pack({ f: f, p: p }, [B.mesh([B.box(0.7, 0.3, 0.012, PAPER, 0, 0.02, -0.02), B.box(0.63, 0.1, 0.01, 0x9aa3b8, 0, -0.045, -0.012), B.box(0.6, 0.075, 0.01, 0xe4e8f2, 0, -0.045, -0.008)]), f].concat(p));
    },
    a_walk: function () { var m = kids(8, function (i) { var a = WALK[i], b = WALK[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy), q = B.mesh([B.box(l, 0.014, 0.01, 0xffd84a, l / 2, 0, 0), B.box(0.036, 0.036, 0.014, 0xff7a5c, 0, 0, 0, 0, 0, 45)]); q.position.set(a[0], a[1], 0); q.rotation.z = Math.atan2(dy, dx); return q; }); return pack({ m: m }, m); },
    a_finding: function () { var n = sign(0.94, 0.16, CREAM, word('NOT', 0.1, RED, -0.29, 0, 0.002)), s = sign(0.94, 0.17, CREAM, word('SIGNIFICANT', 0.09, INK, 0, 0, 0.002)); s.position.y = -0.085; return pack({ n: n, s: s }, [n, s]); },
    // eleven chromosomes and one that became a building
    a_manhattan: function () {
      var seed = 7, c = kids(12, function (i) { var a = [], j, k, n; for (j = 0; j < 3; j++) { seed = seed * 16807 % 2147483647; n = 2 + seed % 5; for (k = 0; k < n; k++) a.push(B.box(0.017, 0.017, 0.012, i % 2 ? 0x8fb7ff : 0x4f7be0, -0.021 + j * 0.021, 0.014 + k * 0.023, 0)); } var m = B.mesh(a); m.position.set(0.035 + i * 0.07, 0, 0); return m; });
      var t = [B.box(0.076, 0.34, 0.05, 0x5f7fc8, 0, 0.17, 0), B.box(0.056, 0.07, 0.04, 0x7f9be0, 0, 0.375, 0), B.box(0.034, 0.05, 0.03, 0x9fb7f0, 0, 0.43, 0), B.box(0.01, 0.09, 0.01, 0xe4e8f2, 0, 0.49, 0)], i, j; for (i = 0; i < 9; i++) for (j = 0; j < 3; j++) t.push(B.box(0.012, 0.02, 0.004, (i * 3 + j) % 4 ? 0xffe680 : 0x3b4f8a, -0.022 + j * 0.022, 0.035 + i * 0.034, 0.027));
      var tower = B.mesh(t), lamp = B.mesh(B.cyl(0.02, 0.02, 0.002, 8, 0xd02818, 0, 0, 0, 90, 0, 0), { glow: true }), line = B.mesh(kids(14, function (i) { return B.box(0.04, 0.012, 0.01, 0xff5a48, 0.03 + i * 0.062, 0.2, 0.03); })); tower.position.set(0.525, 0, 0.01); lamp.position.set(0.525, 0.54, 0.02);
      return pack({ c: c, tower: tower, lamp: lamp, line: line }, [B.mesh(B.box(0.88, 0.016, 0.04, PAPER, 0.42, -0.004, 0)), tower, lamp, line].concat(c));
    },
    // the survival curve: part.s[i] goes along and then down
    a_curve: function () { var s = kids(5, function (i) { var a = KM[i], b = KM[i + 1]; return B.mesh([B.box(b[0] - a[0] + 0.02, 0.02, 0.012, 0x6fd6ff, (a[0] + b[0]) / 2, a[1], 0), B.box(0.02, a[1] - b[1] + 0.02, 0.012, 0x6fd6ff, b[0], (a[1] + b[1]) / 2, 0), B.box(0.01, 0.05, 0.012, 0xe4f6ff, a[0] + 0.07, a[1], 0.002)]); }); return pack({ s: s }, s); },
    a_ten: function () {
      var one = B.mesh([B.box(0.34, 0.44, 0.01, PAPER, 0, 0, -0.008), B.box(0.24, 0.036, 0.004, INK, 0, 0.16, 0)].concat(lines(0.26, 8, 0, 0.1, 0.034, 0))), m = kids(10, function (i) { return B.mesh([B.box(0.16, 0.27, 0.004, i % 2 ? 0xe2e8f4 : PAPER, 0, 0.31, 0), B.text(String(i + 1), 0.07, RED, i < 9 ? -0.045 : -0.03, 0.4, 0.004)].concat(lines(0.12, 4, 0, 0.335, 0.03, 0.003))); });
      return pack({ one: one, m: m }, [one].concat(m));
    },
    a_duck: function () { var y = 0xffd53a; return B.mesh([B.box(0.24, 0.13, 0.2, y, 0, 0, 0), B.box(0.2, 0.04, 0.16, K.shade(y, 0.86), 0, -0.075, 0), B.box(0.07, 0.07, 0.06, K.shade(y, 0.92), 0, 0.055, -0.11, 30), B.box(0.03, 0.08, 0.13, K.shade(y, 0.9), -0.13, 0.005, -0.01), B.box(0.03, 0.08, 0.13, K.shade(y, 0.9), 0.13, 0.005, -0.01), B.box(0.15, 0.14, 0.14, y, 0, 0.13, 0.05), B.box(0.09, 0.026, 0.06, 0xf0762a, 0, 0.115, 0.14), B.box(0.07, 0.014, 0.04, 0xc9551a, 0, 0.096, 0.134), B.box(0.022, 0.03, 0.008, 0x20242e, -0.04, 0.155, 0.121), B.box(0.022, 0.03, 0.008, 0x20242e, 0.04, 0.155, 0.121)]); },
    // what a browser shows of it: part.box round the knife, part.card what it is, part.arrow the pointer
    a_inspect: function () {
      var c = 0x5aa7ff, w = 0.76, h = 0.42, box = B.group(B.mesh([B.box(w, 0.012, 0.01, c, 0, h / 2, 0), B.box(w, 0.012, 0.01, c, 0, -h / 2, 0), B.box(0.012, h, 0.01, c, -w / 2, 0, 0), B.box(0.012, h, 0.01, c, w / 2, 0, 0)].concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(function (d) { return B.box(0.034, 0.034, 0.012, PAPER, d[0] * w / 2, d[1] * h / 2, 0); }))), B.mesh(B.box(w, h, 0.001, 0x0a1a30, 0, 0, -0.03), { glow: true }));
      var card = sign(0.72, 0.29, PAPER, word('DIV.KNIFE', 0.09, BLUE, 0, 0.065, 0.002).concat(word('USE: NONE', 0.09, RED, 0, -0.065, 0.002))), arrow = B.mesh([B.flat([0, 0, 0.03, -0.13, 0.095, -0.085], 0.01, 0x20242e, -0.008, 0.012, -0.006), B.flat([0, 0, 0.026, -0.105, 0.075, -0.07], 0.012, PAPER), B.box(0.024, 0.06, 0.012, PAPER, 0.068, -0.118, 0, 0, 0, 34)]);
      arrow.position.z = 0.1; return pack({ box: box, card: card, arrow: arrow }, [box, card, arrow]);
    },
    a_codons: function () {
      var t = 'THECATSATN'.split('').map(function (c, i) { return B.mesh([B.box(0.082, 0.13, 0.02, i === 9 ? 0xff7a5c : PAPER, 0, 0, -0.014), B.text(c, 0.09, i === 9 ? PAPER : INK, 0, 0, 0)]); });
      return pack({ t: t }, [B.mesh([0x4f7be0, 0x2fae66, 0xe0a02a].map(function (c, i) { return B.box(0.284, 0.19, 0.016, c, slotX(i * 3 + 1), 0, -0.036); }))].concat(t));
    },
    a_helix: function () {
      var P = [[0xff7a6b, 0x6fb1ff], [0x59d98a, 0xffd84a], [0x6fb1ff, 0xff7a6b], [0xffd84a, 0x59d98a]], m = kids(12, function (i) { var c = P[(i * 7 + (i >> 2)) % 4]; return B.mesh([B.box(0.026, 0.11, 0.026, c[0], 0, 0.055, 0), B.box(0.026, 0.11, 0.026, c[1], 0, -0.055, 0), B.box(0.066, 0.036, 0.05, 0xe4e8f2, 0, 0.125, 0), B.box(0.066, 0.036, 0.05, 0xb9c1d4, 0, -0.125, 0)]); });
      var a = B.mesh([B.flat([-0.05, 0.06, 0, 0, 0.05, 0.06], 0.02, 0xff5a48), B.box(0.03, 0.05, 0.02, 0xff5a48, 0, 0.08, 0), B.box(0.32, 0.12, 0.014, CREAM, 0, 0.165, 0)].concat(word('HERE', 0.085, RED, 0, 0.165, 0.009))); return pack({ m: m, a: a }, m.concat([a]));
    },
    // a small house: part.door on its hinge, part.lit the window with somebody at a screen, part.smoke
    a_house: function () {
      var w = B.mesh([B.box(0.44, 0.3, 0.2, 0xf0dfb8), B.flat([-0.27, 0.14, 0.27, 0.14, 0, 0.34], 0.24, 0xc8503c), B.box(0.07, 0.16, 0.07, 0x9a5a48, -0.12, 0.27, 0), B.box(0.09, 0.025, 0.09, 0xd7dbe6, -0.12, 0.355, 0), B.box(0.135, 0.215, 0.006, 0x3a2c30, -0.09, -0.042, 0.1), B.box(0.145, 0.125, 0.008, 0xf8f9fc, 0.11, 0.0, 0.1), B.box(0.12, 0.1, 0.01, 0x3b4a78, 0.11, 0.0, 0.101), B.box(0.2, 0.02, 0.08, 0x9aa3b8, -0.09, -0.15, 0.13), B.box(0.5, 0.02, 0.26, 0x54a050, 0, -0.158, 0.01)]),
        lit = B.mesh([B.box(0.12, 0.1, 0.004, 0xffe27a, 0.11, 0.0, 0.108), B.box(0.05, 0.036, 0.004, 0x3b6fd4, 0.125, -0.022, 0.112), B.box(0.028, 0.03, 0.004, 0x5a3a2c, 0.075, 0.01, 0.112), B.box(0.04, 0.03, 0.004, 0x5a3a2c, 0.072, -0.03, 0.112)]), door = B.group(B.mesh([B.box(0.13, 0.21, 0.012, 0x2f8a8a, 0.065, 0, 0), B.box(0.018, 0.018, 0.014, GOLD, 0.11, -0.01, 0.008)])), smoke = kids(4, function () { return B.mesh([B.cyl(0.035, 0.035, 0.01, 7, 0xd7dbe6, 0, 0, 0, 90, 0, 0)]); });
      door.position.set(-0.155, -0.042, 0.108); var all = B.group.apply(B, [w, lit, door].concat(smoke)); return pack({ lit: lit, door: door, smoke: smoke, all: all }, [all]);
    },
    a_stop: function () { return B.mesh([B.cyl(0.21, 0.21, 0.02, 8, PAPER, 0, 0, -0.012, 90, 0, 0), B.cyl(0.19, 0.19, 0.024, 8, 0xd0281e, 0, 0, -0.01, 90, 0, 0), B.box(0.03, 0.5, 0.02, 0x9aa3b8, 0, -0.42, -0.02)].map(function (p, i) { return i < 2 ? shift([spinz(p, 22.5)], 0, 0, 0)[0] : p; }).concat(word('STOP', 0.09, PAPER, 0, 0, 0.004))); },
    a_review: function () { var l = spell('REVIEWER 2', 0.095, BLUE, 0, 0).map(function (d) { var m = d[1].length ? B.mesh(d[1]) : null; if (m) m.position.set(d[0], -0.09, 0.006); return m; }).filter(function (m) { return m; }); return pack({ l: l }, [B.mesh([B.box(0.92, 0.46, 0.012, PAPER, 0, 0, -0.01), B.box(0.84, 0.012, 0.004, 0x9aa3b8, 0, -0.155, 0)].concat(word('SIGNED:', 0.07, INK, -0.24, 0.02, 0.002), lines(0.82, 3, 0, 0.18, 0.035, 0)))].concat(l)); }
  };

  /* ------------------------------------------------------------ tricks: the row of digits, and round it */
  var SEVEN = [0.18, 0.44, 0.66, 0.84, 0.98, 1.1, 1.2];
  function eightAt(t) { return TAU * 2 * K.clamp((t - 0.24) / 1.3, 0, 1); }
  var tricks = [
    { key: 'F5', id: 'a_outlier', name: 'OUTLIER REMOVED', fit: [1.0, 0.083], out: ['wheel', 1.8, 1.35], dur: 2.3, back: 0.32,                     // one point spoils the fit. It is dealt with
      props: { a_scatter: [0, 2.28] }, lanes: [visit('a_scatter', { x: 0.5, y: -0.08, z: -0.34, s: 1.12 }, 0, 0.28, 1.95, 2.28)],
      rows: [[0.3, { hx: -0.3, hy: 0.02, hrz: 4 }, 'io'], [0.6, { hx: -0.38, hy: -0.02, hrz: 14 }, 'out'], [0.74, { hx: -0.12, hy: 0.06, hrz: -14 }, 'in'], [0.9, { hx: -0.16, hy: -0.04, hrz: -22 }, 'out'], [1.3, { hx: -0.3, hy: -0.08, hrz: -8 }, 'io'], [1.95, {}]],
      ev: [[0.02, 'paper'], [0.7, 'tick'], [0.72, 'whoosh', { rate: 1.4 }], [1.12, 'snap'], [1.32, 'ding']],
      fn: function (p, t, k) {
        var q = k.prop('a_scatter').part, u = k.u(t, 0.95, 1.2, 'back'); q.bad.visible = t < 1.5; if (t < 0.7) { q.bad.position.set(-0.17, 0.15, 0.03 + 0.0 * t); q.bad.rotation.z = 0; } else drop(q.bad, t, 0.7, -0.17, 0.15, 0.03, 1.5, 1.7, -900);
        q.fit.position.set(0, k.lerp(0.07, 0.0, u), 0.012); q.fit.rotation.z = k.lerp(-0.12, 0.575, u); q.r.position.set(-0.055, 0.165, 0.02); pop(k, q.r, t, 1.28);
      } },
    { key: 'Digit1', id: 'a_one', name: 'N = 1', dur: 2.35, back: 0.2,                                     // one slow, high turn; it stands on one finger. He could not be prouder
      props: { a_sign: [1.2, 1.94] }, lanes: [[[1.2, { 'a_sign.x': 0.5, 'a_sign.y': -0.05, 'a_sign.s': 0.2, 'a_sign.rz': -14 }], [1.42, { 'a_sign.s': 1, 'a_sign.rz': 4 }, 'back'], [1.8, {}], [1.94, { 'a_sign.s': 0.2, 'a_sign.y': -0.3 }, 'in']]],
      rows: [[0.14, { hy: -0.14, hrx: -46, hrz: -6 }, 'out'], [0.26, { pre: 'open', hy: 0.12, hrx: -26, hrz: -10 }, 'in'], [0.27, { krz: 90 }, 'hold'], [0.62, { pre: 'up', hx: 0.06, hy: -0.2, hrx: -14, hry: 20 }, 'io'], [1.08, {}], [1.16, { hy: -0.27 }, 'out'], [1.32, { hy: -0.18 }, 'io'], [1.74, {}], [1.84, { hy: -0.26 }, 'out'], [1.92, { hy: -0.06 }, 'in'], [2.06, { pre: 'open', hy: 0, hrx: -36 }, 'io'], [2.18, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.01, hy: -0.03 }, 'snap']],
      fly: [[0.25, 1.08, { h: 0.55, turns: 1, axis: 'z', to: 'tip' }], [1.9, 2.15, { h: 0.12, turns: 1, axis: 'z' }]], ev: [[1.24, 'pop'], [1.44, 'glint'], [1.5, 'clap', { gain: 0.5 }]],
      fn: function (p, t, k) { if (t > 1.08 && t < 1.9) p.krz += 11 * Math.exp(-4.2 * (t - 1.08)) * Math.sin((t - 1.08) * 17); } },
    { key: 'Digit2', id: 'a_anova', name: 'TWO-WAY ANOVA', dur: 1.75,                                        // the finger points to the right: a wheel. It points up: a rotor. Never from the front
      rows: [[0.16, { pre: 'up', hrx: -20, hry: 0, hrz: -76, hx: -0.12, hy: 0.06, on: 'ring', spin: -0.12 }, 'out'], [0.66, { spin: 2.5 }, 'io'], [0.84, { hrx: -34, hry: 20, hrz: 0, hx: 0.02, hy: -0.1, hz: -0.06, spin: 2.9 }, 'io'], [1.36, { spin: 5 }, 'io'], [1.44, { on: 'grip', pre: 'fist', hrx: -30, hry: 40, hrz: -12, hy: 0, hz: 0 }, 'snap']],
      ev: [[0.68, 'clack'], [1.4, 'snap']] },
    { key: 'Digit3', id: 'a_freedom', name: '3 DEGREES OF FREEDOM', dur: 2.35, back: 0.3,                     // let go of, it turns once about each axis
      props: { a_axes: [0.3, 1.95] },
      rows: [[0.16, { hy: -0.06, hrx: -44 }, 'out'], [0.3, { pre: 'tray', hx: -0.02, hy: -0.1, hrx: -64 }, 'io'], [0.3, { on: 'free', kx: 0.24, ky: 0.18, pv: 0.5 }], [0.42, { ky: 0.3 }, 'out'], [1.9, {}], [2.0, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.02, hy: 0.1 }, 'io'], [2.0, { on: 'grip' }]],
      lanes: [[[0.3, { 'a_axes.x': 0.24, 'a_axes.y': 0.3 }], [1.95, {}]]],
      ev: [[0.28, 'pop'], [0.44, 'whoosh', { rate: 1.3 }], [0.94, 'whoosh', { rate: 1.45 }], [1.44, 'whoosh', { rate: 1.6 }], [0.86, 'tick'], [1.36, 'tick'], [1.86, 'tick'], [2.0, 'snap']], quiet: true,
      fn: function (p, t, k) {
        var a = k.prop('a_axes').part.a, i; p.krx += 360 * k.u(t, 0.44, 0.86); p.kry += 360 * k.u(t, 0.94, 1.36); p.krz += 360 * k.u(t, 1.44, 1.86);
        if (t > 0.3 && t < 1.95) { p.ky += 0.012 * k.wave(t, 1.6); p.f2 += 0.1 * k.wave(t, 2.2); p.f3 += 0.1 * k.wave(t, 2.2, 0.2); }
        for (i = 0; i < 3; i++) { a[i].visible = t > 0.4 + i * 0.5 && t < 0.9 + i * 0.5; }
      } },
    { key: 'Digit4', id: 'a_punnett', name: 'PUNNETT SQUARE', fit: [0.84, 0.018], out: ['flip', 1.95], dur: 2.6, back: 0.34,                          // three yellow, one green and wrinkled. As ever
      props: { a_punnett: [0, 2.58] }, lanes: [visit('a_punnett', { x: 0.52, y: -0.05, z: -0.36, s: 1.16 }, 0, 0.28, 2.2, 2.58)],
      rows: [[0.36, { hx: -0.06, hy: 0.02, hrz: -8 }, 'io'], [0.42, { hz: -0.06 }, 'in'], [0.52, { hz: 0 }, 'out'], [0.68, { hx: 0.12, hy: 0.02 }, 'io'], [0.74, { hz: -0.06 }, 'in'], [0.84, { hz: 0 }, 'out'], [1.0, { hx: -0.06, hy: -0.16 }, 'io'], [1.06, { hz: -0.06 }, 'in'], [1.16, { hz: 0 }, 'out'], [1.32, { hx: 0.12, hy: -0.16 }, 'io'], [1.38, { hz: -0.06 }, 'in'], [1.6, { hx: -0.24, hy: -0.1, hz: 0, hrz: 6 }, 'io'], [2.2, {}]],
      ev: [[0.02, 'paper'], [0.42, 'pop'], [0.74, 'pop'], [1.06, 'pop'], [1.38, 'pop', { rate: 0.62 }], [1.7, 'boing', { rate: 1.5, gain: 0.7 }]],
      fn: function (p, t, k) { var q = k.prop('a_punnett').part.p, i; for (i = 0; i < 4; i++) pop(k, q[i], t, 0.42 + i * 0.32); q[3].position.y = -0.17 + 0.09 * k.bump(t, 1.68, 1.9) + 0.04 * k.bump(t, 1.9, 2.04); q[3].rotation.z = 0.5 * Math.sin(Math.max(0, t - 1.6) * 20) * k.bump(t, 1.6, 2.15); } },
    { key: 'Digit5', id: 'a_phack', name: 'P-HACK', fit: [1.0, 0.014], out: ['over', 1.75], dur: 2.2, back: 0.32,                                     // 0.06 is chopped until it is a finding
      props: { a_pvalue: [0, 2.18] }, lanes: [visit('a_pvalue', { x: 0.5, y: -0.08, z: -0.2 }, 0, 0.28, 1.85, 2.18)],
      rows: [[0.3, { hx: 0.12, hy: 0.36, hrx: -30, hry: 16, hrz: 2, krx: 180 }, 'io'], [1.12, {}], [1.32, { hx: -0.3, hy: 0.14, hrz: 6, krx: 180 }, 'io'], [1.85, {}]],
      ev: [[0.02, 'paper'], [0.52, 'slice'], [0.53, 'crunch'], [0.98, 'slice'], [0.99, 'crunch'], [1.34, 'ding'], [1.36, 'glint']],
      fn: function (p, t, k) {
        var q = k.prop('a_pvalue').part, c = chop(k, t, [0.52, 0.98], 0.1, 0.24), i, s = t < 0.52 ? 0 : t < 0.98 ? 1 : 2, h, sh = k.bump(t, 0.52, 0.64) + k.bump(t, 0.98, 1.1); p.hy -= 0.2 * c; p.hrz -= 12 * c;
        for (i = 0; i < 3; i++) { q.d[i].visible = i === s; q.d[i].position.y = 0.012 * sh * k.wave(t, 24); }
        for (i = 0; i < 6; i++) { h = i < 3 ? 0.52 : 0.98; q.chip[i].visible = t > h && t < h + 0.7; drop(q.chip[i], t, h, 0.22, 0.04, 0.04, 0.25 + 0.32 * (i % 3), 0.7 + 0.3 * ((i * 2) % 3), 500 + 200 * i); }
        pop(k, q.star, t, 1.32); q.star.rotation.z = -0.5 * (1 - k.u(t, 1.32, 1.7, 'out')); if (t > 1.6) q.star.scale.setScalar(1 + 0.12 * k.bump(t, 1.6, 1.8));
      } },
    { key: 'Digit6', id: 'a_sixth', name: 'SIXTH AUTHOR', fit: [1.0, 0.031], out: ['rotor', 2.1, 1.25], dur: 2.7, back: 0.34,                               // folded paper, three snips, and there they all are. The sixth did the work
      props: { a_authors: [0, 2.68] }, lanes: [visit('a_authors', { x: 0.2, y: -0.02, z: -0.04 }, 0, 0.26, 2.28, 2.68)],
      rows: [[0.28, { hx: -0.24, hy: 0.24, krx: 180, hry: 16, hrz: 0 }, 'io'], [1.0, {}], [1.2, { hx: -0.36, hy: 0.06, hrz: 4 }, 'io'], [1.24, { krx: 180 }], [2.28, {}]],
      ev: [[0.02, 'paper'], [0.42, 'slice'], [0.62, 'slice'], [0.82, 'slice'], [1.06, 'paper', { rate: 0.8 }], [1.2, 'paper'], [1.72, 'pop', { rate: 1.4 }], [1.96, 'pop', { rate: 1.4 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_authors').part, u = k.u(t, 1.02, 1.5, 'back'), a = (1 - u) * 88 * RAD, w = 0.136 * Math.max(0.04, Math.cos(a)), i, c = chop(k, t, [0.42, 0.62, 0.82], 0.08, 0.12); p.hy -= 0.13 * c; p.hrz -= 9 * c;
        for (i = 0; i < 6; i++) { q.m[i].position.set((i + 0.5) * w, (i === 5 ? -0.055 : 0) + 0.02 * k.bump(t, 1.3 + i * 0.03, 1.5 + i * 0.03), i * 0.002); q.m[i].rotation.set(0, (i % 2 ? 1 : -1) * Math.min(1.25, a), 0); }
        q.m[0].rotation.y = -a * 0.35 * (t < 1.02 ? 1 : 1 - u);
        q.m[5].position.y += 0.07 * (k.bump(t, 1.7, 1.9) + k.bump(t, 1.94, 2.14));
        for (i = 0; i < 5; i++) { var h = 0.42 + 0.2 * (i % 3); q.bits[i].visible = t > h && t < h + 0.6; drop(q.bits[i], t, h, 0.06, 0.04 + 0.04 * i, 0.05, 0.1 + 0.16 * i, 0.3, 400 + 150 * i); }
      } },
    { key: 'Digit7', id: 'a_minor', name: 'SEVEN MINOR REVISIONS', dur: 1.75, back: 0.3,                      // forward grip, reverse grip, forward grip ..
      rows: [[0.12, { hx: 0.16, hy: 0.12, hrx: -50, hry: 168, hrz: -4, f1: 0.55, f2: 0.7, f3: 0.8, f4: 0.86, th: 0.4 }, 'out'], [1.24, {}], [1.42, { hx: 0.06, hy: 0.06, hry: 184, hrz: 6 }, 'back']],
      ev: SEVEN.map(function (t, i) { return [t + 0.07, 'clack', { rate: 0.9 + i * 0.05 }]; }).concat([[1.46, 'glint']]), quiet: true,
      fn: function (p, t, k) { var s = 0, i; for (i = 0; i < 7; i++) s += (i % 2 ? -1 : 1) * k.u(t, SEVEN[i], SEVEN[i] + (i < 3 ? 0.13 : 0.09), 'snap'); p.spin += 0.5 * s + 0.5 * k.u(t, 1.45, 1.6, 'io'); var b = 0; for (i = 0; i < 7; i++) b += k.bump(t, SEVEN[i], SEVEN[i] + 0.12); p.f2 -= 0.4 * b; p.f3 -= 0.4 * b; p.f4 -= 0.4 * b; p.th -= 0.3 * b; p.hrz += 5 * b; } },
    { key: 'Digit8', id: 'a_infinity', name: 'N TENDS TO INFINITY', dur: 1.95, back: 0.3,                     // an eight that has lain down
      props: { a_eight: { t: [0.2, 1.85], fade: 0.16 } }, lanes: [[[0, { 'a_eight.x': 0.44, 'a_eight.y': 0.0, 'a_eight.z': -0.05 }]]],
      rows: [[0.22, { hx: -0.085, hy: -0.03, hrx: -34, hrz: -14, hry: 24 }, 'io'], [1.6, {}]], ev: [[0.26, 'whoosh', { rate: 1.1 }], [0.58, 'whoosh', { rate: 1.2 }], [0.9, 'whoosh', { rate: 1.3 }], [1.22, 'whoosh', { rate: 1.4 }], [1.6, 'glint']],
      fn: function (p, t, k) { var a = eightAt(t), m = k.prop('a_eight').part.m, i, g; if (t < 1.66) { var f = 1 - k.u(t, 1.54, 1.66); p.hx += 0.34 * Math.sin(a) * f; p.hy += 0.15 * Math.sin(2 * a) * f; p.krz += 14 * Math.cos(a) * k.bump(t, 0.2, 1.6); } for (i = 0; i < 15; i++) { g = a - i / 15 * TAU; m[i].visible = g > 0; } } },
    { key: 'Digit9', id: 'a_ninety', name: '0.9 TURNS (ROUNDED UP)', dur: 2.1, back: 0.28,                    // it does not quite get there. It is helped
      props: { a_dial: { t: [0.14, 1.75], fade: 0.12 } },
      rows: [[0.14, { pre: 'away', hx: 0.02, hy: 0.06, on: 'ring', spin: 0.18 }, 'out'], [0.24, { spin: 0.14 }, 'out'], [0.95, { spin: 1.08 }, 'out'], [1.3, {}], [1.36, { hy: 0.0, hrz: 10 }, 'out'], [1.42, { hy: 0.1, hrz: -4 }, 'in'], [1.52, { spin: 1.18 }, 'back'], [1.66, {}], [1.74, { on: 'grip', spin: [1, 'snap'], pre: 'fist', hrx: -30, hry: 44, hrz: -12, hy: 0.02 }, 'snap']],
      ev: [[0.9, 'tick', { gain: 0.6 }], [1.42, 'thud'], [1.5, 'ding'], [1.7, 'snap']],
      fn: function (p, t, k) { var m = k.prop('a_dial'), i, s = t > 1.46 ? 1 : p.spin - 0.18; if (t > 0.86 && t < 1.42) p.spin += 0.006 * k.wave(t, 9) * k.bump(t, 0.86, 1.42); if (t > 0.18 && t < 1.7) m.o.position.set(p.hx + 0.03, p.hy + 0.05, -0.26); for (i = 0; i < 10; i++) { m.part.m[i].visible = i > 8 ? t > 0.9 && (t > 1.46 || Math.sin(t * 26) > 0) : s > (i + 0.6) / 10; } } },
    { key: 'Digit0', id: 'a_null', name: 'NULL RESULT', dur: 2.35, back: 0.32,                                // an enormous run-up to nothing at all
      props: { a_nil: [1.18, 2.3] }, lanes: [[[1.1, { 'a_nil.x': 0.42, 'a_nil.y': -0.1, 'a_nil.z': 0.06, 'a_nil.s': 0.01, 'a_nil.rz': 40 }], [1.34, { 'a_nil.y': 0.06, 'a_nil.s': 1, 'a_nil.rz': -6 }, 'spring'], [2.0, {}], [2.3, { 'a_nil.rz': -100, 'a_nil.y': -0.2 }, 'in']]],
      rows: [[0.5, { hx: -0.24, hy: -0.26, hz: 0.12, hrx: -10, hrz: 34, hry: 40 }, 'io'], [0.72, {}], [0.84, { hx: 0.14, hy: 0.12, hz: -0.05, hrx: -40, hrz: -12, hry: 24 }, 'in3'], [1.1, {}], [1.4, { hx: 0.02, hy: 0.0, hrz: -8 }, 'io'], [2.0, {}]],
      ev: [[0.1, 'whoosh', { rate: 0.7 }], [0.74, 'whoosh', { rate: 1.3 }], [0.84, 'clack'], [1.2, 'boing']],
      fn: function (p, t, k) { var s = k.bump(t, 0.3, 0.76); p.hx += 0.02 * s * k.wave(t, 17); p.hy += 0.014 * s * k.wave(t, 21, 0.3); } },
    { key: 'Minus', id: 'a_negative', name: 'NEGATIVE CONTROL', fit: [1.0, 0.103], dur: 2.7, back: 0.3,                          // the same trick without the knife
      props: { a_plinth: [0, 2.5] }, lanes: [visit('a_plinth', { x: 0.55, y: -0.13, z: -0.05 }, 0, 0.26, 2.2, 2.5)],
      rows: [[0.3, { hx: 0.06, hy: 0.02 }, 'io'], [0.42, { pre: 'open', hx: 0.0 }, 'snap'], [0.42, { on: 'free', kx: 0.32, ky: 0.05, kz: -0.02 }], [0.66, { pre: 'away', hx: -0.12, hy: 0.16, f1: 0.06 }, 'io'], [1.7, {}], [1.9, { pre: 'open', hx: 0.0, hy: 0.0, hrx: -34, hry: 24, hrz: -14 }, 'io'], [2.22, { hx: 0.02 }], [2.3, { pre: 'fist', hx: 0.0, hy: -0.02 }, 'snap']], fly: [[1.86, 2.26, { h: 0.34, turns: 2, axis: 'z' }]],
      ev: [[0.04, 'thud'], [0.42, 'clack'], [0.78, 'whoosh', { gain: 0.6 }], [1.12, 'whoosh', { gain: 0.6 }], [1.46, 'whoosh', { gain: 0.6 }], [1.68, 'tick']],
      fn: function (p, t, k) { var u = k.u(t, 0.7, 1.66), b = k.bump(t, 0.68, 1.7); p.hx += 0.085 * Math.sin(u * TAU * 3) * Math.min(1, b * 3); p.hy += 0.085 * (Math.cos(u * TAU * 3) - 1) * Math.min(1, b * 3) + 0.03 * b; p.f1 += 0.1 * Math.sin(u * TAU * 3) * b; } },
    { key: 'Backspace', id: 'a_retracted', name: 'RETRACTED', dur: 1.95, back: 0.28,                          // thrown, and taken back again, the same way
      props: { a_back: { t: [0.76, 1.36], fade: 0.06 } }, lanes: [[[0, { 'a_back.x': 0.36, 'a_back.y': 0.3, 'a_back.z': 0.1 }]]],
      rows: [[0.12, { hx: -0.08, hy: -0.12, hrz: 6 }, 'out'], [0.24, { pre: 'open', hx: 0.04, hy: 0.14, hrx: -30, hrz: -26 }, 'in'], [0.72, { hy: 0.02, hrz: -14 }, 'io'], [1.0, {}], [1.38, { hx: 0.04, hy: 0.14, hrz: -26 }, 'io'], [1.46, { pre: 'fist', hx: -0.08, hy: -0.1, hrx: -30, hrz: 4 }, 'snap'], [0.24, { kx: 0.02, ky: 0.62, pv: 0 }, 'hold']],
      fly: [[0.22, 0.7, { h: 0.2, x: 0.22, turns: -2, axis: 'z', ease: 'out', to: 'free', quiet: true }], [0.96, 1.4, { h: 0.2, x: 0.22, turns: 2, axis: 'z', ease: 'in' }]],
      ev: [[0.22, 'toss'], [0.72, 'tick'], [0.8, 'a_type'], [0.92, 'a_rewind']], quiet: true,
      fn: function (p, t, k) { var o = k.prop('a_back').o; if (o.visible) o.position.x = 0.36 - 0.06 * ((t * 5) % 1); } },
    { key: 'Tab', id: 'a_tab', name: 'TAB-SEPARATED VALUES', fit: [1.0, 0.05], out: ['over', 2.05], dur: 2.4,                    // three stops, a full flip on the way to each. Then it is opened in a spreadsheet: all in the first cell
      props: { a_columns: [0, 2.46] }, lanes: [visit('a_columns', { x: 0.6, y: -0.06, z: -0.16, s: 0.94 }, 0, 0.24, 2.12, 2.46)],
      rows: [[0.24, { hx: -0.42, hy: 0.26, hrz: -8 }, 'io'], [0.32, {}], [0.46, { hx: -0.3 }, 'io'], [0.6, {}], [0.74, { hx: -0.12 }, 'io'], [0.88, {}], [1.02, { hx: 0.05 }, 'io'], [1.16, {}], [1.28, { hx: 0.1, hrz: -24 }, 'out'], [1.46, { hx: -0.42, hrz: 10 }, 'in'], [1.56, { hx: -0.36, hrz: 2 }, 'out'], [2.05, {}]],
      ev: [[0.02, 'paper'], [0.46, 'a_type'], [0.74, 'a_type'], [1.02, 'a_type'], [1.3, 'whoosh', { rate: 1.3 }], [1.46, 'thud'], [1.48, 'a_beep'], [1.62, 'boing', { rate: 1.2, gain: 0.7 }]], quiet: true,
      fn: function (p, t, k) {
        var m = k.prop('a_columns'), c = m.part.c, i, s = [0.32, 0.6, 0.88], u = k.u(t, 1.3, 1.46, 'in'), e = Math.max(0, t - 1.46);
        for (i = 0; i < 3; i++) { p.krx += 360 * k.u(t, s[i], s[i] + 0.15); p.hy += 0.12 * k.bump(t, s[i], s[i] + 0.15); c[i].visible = t > s[i] + 0.14; c[i].position.x = k.lerp(-0.27 + i * 0.27, [-0.36, -0.29, -0.2][i], u); c[i].scale.set(k.lerp(1, 0.52, u), k.lerp(k.u(t, s[i] + 0.14, s[i] + 0.24, 'back'), 0.8, u), 1); }
        m.o.rotation.z += 0.09 * Math.exp(-4 * e) * Math.sin(e * 24);
      } },

    { key: 'KeyY', id: 'a_prior', name: 'FLAT PRIOR', fit: [0.84, 0.107], dur: 2.7, back: 0.34,                                   // tossed like a pancake, and served with butter
      props: { a_pan: [0, 2.62] },
      rows: [[0.3, { pre: 'fist', hx: -0.3, hy: -0.12, hrx: -50, hry: 60, hrz: -20 }, 'io'], [0.3, { on: 'free', kx: 0.42, ky: -0.02, kz: 0.13, krx: -64, pv: 0.5 }], [2.2, {}], [2.32, { hx: 0, hy: 0, hrx: -30, hry: 24, hrz: -14 }, 'io'], [2.32, { on: 'grip' }]],
      lanes: [[[0, { 'a_pan.x': 0.42, 'a_pan.y': -1.0, 'a_pan.z': 0, 'a_pan.rx': 26 }], [0.26, { 'a_pan.y': -0.08 }, 'back'], [2.2, {}], [2.62, { 'a_pan.y': -1.2 }, 'in']]],
      ev: [[0.3, 'clack'], [0.6, 'toss'], [1.02, 'clack'], [1.03, 'thud'], [1.24, 'toss'], [1.8, 'clack'], [1.81, 'thud'], [2.02, 'pop', { rate: 0.7 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_pan'), a = k.clamp((t - 0.6) / 0.42, 0, 1), b = k.clamp((t - 1.24) / 0.56, 0, 1), dip = 0.1 * (k.bump(t, 0.44, 0.6) + k.bump(t, 1.08, 1.24)) + 0.06 * (k.bump(t, 1.02, 1.12) + k.bump(t, 1.8, 1.92)) - 0.09 * (k.bump(t, 0.56, 0.76) + k.bump(t, 1.2, 1.42));
        if (t < 2.2) q.o.position.y -= dip; q.o.rotation.z = 0.25 * (k.bump(t, 0.52, 0.76) + k.bump(t, 1.16, 1.42)); p.hy -= dip;
        if (t > 0.3 && t < 2.32) { p.ky += -dip * (a > 0 && a < 1 || b > 0 && b < 1 ? 0 : 1) + 0.42 * 4 * a * (1 - a) + 0.62 * 4 * b * (1 - b); p.krz += 360 * a - 360 * b; p.krx += 360 * b; }
        var o = q.part.butter, d = k.u(t, 1.86, 2.02, 'in'); o.visible = t > 1.84; o.position.set(0.05, 0.65 - 0.5 * d, 0.19); o.rotation.y = 0.5; o.scale.y = 1 - 0.5 * k.bump(t, 2.02, 2.14);
      } },
    { key: 'KeyO', id: 'a_circular', name: 'ADMINISTRATIVE HOOPS', dur: 2.6, back: 0.32,                          // round and round, and in the end it falls down
      props: { a_hoop: [0.04, 2.58] },
      rows: [[0.26, { hx: 0.16, hy: -0.2, krz: 74, pv: 0.3, hrz: -4 }, 'back'], [2.1, {}], [2.3, { krz: 0, pv: 0, hrz: -14 }, 'io']],
      ev: [[0.3, 'tick'], [0.42, 'whirr', { rate: 0.8 }], [0.68, 'whirr', { rate: 0.95 }], [0.92, 'whirr', { rate: 1.05 }], [1.14, 'whirr', { rate: 1.1 }], [1.36, 'whirr', { rate: 1 }], [1.6, 'whirr', { rate: 0.85 }], [1.88, 'clatter', { rate: 1.3, gain: 0.8 }]], quiet: true,
      fn: function (p, t, k) {
        var o = k.prop('a_hoop').o, u = k.clamp((t - 0.3) / 1.45, 0, 1), a = TAU * 7 * k.E.io(u) * 0.9, live = k.u(t, 0.28, 0.42) * (1 - k.u(t, 1.7, 1.9)), y = k.lerp(0.02, 0.3, k.u(t, 0.3, 1.1)) - 0.36 * k.u(t, 1.62, 1.88, 'in'), x = p.hx + 0.02;
        p.hx += 0.045 * live * Math.cos(a + 2.4); p.hz += 0.05 * live * Math.sin(a + 2.4); p.krz += 7 * live * Math.cos(a);
        o.position.set(x + 0.09 * live * Math.cos(a), k.lerp(0.9, y, k.u(t, 0.04, 0.3, 'in')) - 1.2 * k.u(t, 2.2, 2.56, 'in'), 0.04 + 0.09 * live * Math.sin(a)); o.rotation.set(0.3 + 0.2 * live * Math.sin(a), -a * 0.9, 0.22 * live * Math.cos(a), 'ZXY');
      } },
    { key: 'F11', id: 'a_dependent', name: 'DEPENDENT VARIABLE', out: ['whirl', 1.95], dur: 2.3,               // whatever X does, Y does it too. Half a beat later
      props: { a_xy: [0.2, 2.0] },
      rows: [[0.22, { pre: 'away', hx: -0.02, hy: 0.3, hrx: -80, f1: 0.3, on: 'ring', spin: -0.32, ks: 0.74 }, 'back'], [1.95, {}]],
      ev: [[0.24, 'clack'], [0.62, 'whoosh', { gain: 0.6 }], [1.06, 'whoosh', { gain: 0.6, rate: 0.9 }], [1.5, 'whoosh', { gain: 0.6 }]], quiet: true,
      fn: function (p, t, k) {
        var q = k.prop('a_xy').part, w = k.u(t, 0.3, 0.5) * (1 - k.u(t, 1.8, 1.95)); if (t < 1.95) { p.hx += 0.2 * w * k.wave(t - 0.36, 1.12); p.spin += 0.13 * w * k.wave(t - 0.36, 1.12, -0.36); }
        q.x.position.set(k.hand.position.x - 0.02, k.hand.position.y + 0.17, 0.12); pop(k, q.x, t, 0.26); k.point(V.copy(k.TIP).multiplyScalar(0.74), V2); q.y.position.set(V2.x + 0.02, V2.y - 0.03, 0.2); pop(k, q.y, t, 0.4);
      } },
    { key: 'F3', id: 'a_ceiling', name: 'CEILING EFFECT', out: ['flip', 1.66], dur: 2.3,                       // a throw cannot be higher than the scale allows
      props: { a_ceiling: [0, 1.6] }, lanes: [[[0, { 'a_ceiling.x': 0.12, 'a_ceiling.y': 1.3, 'a_ceiling.z': -0.02 }], [0.2, { 'a_ceiling.y': 0.6 }, 'out'], [1.26, {}], [1.6, { 'a_ceiling.y': 1.5 }, 'in']], [[0.2, {}], [0.42, { ks: 0.7 }, 'io'], [1.26, {}], [1.5, { ks: 1 }, 'io']]],
      rows: [[0.14, { hy: -0.16, hrx: -46 }, 'out'], [0.26, { pre: 'open', hy: 0.06, hrx: -24 }, 'in'], [0.27, { kx: 0.1, ky: 0.11, kz: 0, krz: 64 }, 'hold'], [0.56, { hy: -0.14, hx: -0.04, hrx: -40 }, 'io'], [0.9, {}], [1.06, { pre: 'tray', hy: -0.16, hx: 0.04 }, 'io'], [1.24, {}], [1.4, { pre: 'cup', hrx: -50, hry: 12, hy: 0.04, hx: 0.02 }, 'io'], [1.56, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hy: -0.05 }, 'snap']],
      fly: [[0.25, 0.42, { turns: 1, axis: 'z', to: 'free', ease: 'lin', quiet: true }], [1.26, 1.52, { h: 0.04, turns: 1, axis: 'z', ease: 'in' }]],
      ev: [[0.25, 'toss'], [0.42, 'thud'], [0.43, 'boing', { rate: 1.3 }], [1.06, 'tick', { gain: 0.5 }], [1.24, 'pop'], [1.52, 'catch']],
      fn: function (p, t, k) { var q = k.prop('a_ceiling'), i; if (t > 0.42 && t < 1.26) p.krz += 11 * Math.exp(-4.5 * (t - 0.42)) * Math.sin((t - 0.42) * 46) + 5 * k.bump(t, 1.06, 1.26) * k.wave(t, 14); q.part.crack.visible = t > 0.42; q.o.position.y += 0.03 * k.bump(t, 0.42, 0.54); for (i = 0; i < 6; i++) { var a = 0.43 + i * 0.03; q.part.d[i].visible = t > a && t < a + 0.5; drop(q.part.d[i], t, a, -0.06 + 0.03 * i, -0.07, 0.1, -0.3 + 0.13 * i, 0, 300); } } },
    { key: 'Backslash', id: 'a_point', name: 'POINT ESTIMATE', dur: 2.6, back: 0.26,                          // balanced on its tip, while the interval gets narrower
      props: { a_interval: { t: [0.36, 2.02], fade: 0.12 } },
      rows: [[0.14, { hy: -0.04 }, 'out'], [0.3, { pre: 'up', hx: 0.18, hy: -0.32, hz: 0, on: 'tip', pv: 1, krz: -110 }, 'io'], [2.0, {}], [2.1, { hy: -0.38 }, 'out'], [2.2, { hy: -0.1 }, 'in'], [2.3, { on: 'grip', pre: 'fist', hx: 0.02, hy: 0.02, hrx: -30, hry: 34, hrz: -12 }, 'snap']],
      ev: [[0.32, 'tick'], [1.62, 'ding', { gain: 0.7 }], [1.6, 'glint'], [2.24, 'snap']],
      fn: function (p, t, k) {
        var s = Math.max(0, t - 0.3), w = 1 - k.u(t, 0.4, 1.5, 'out'), a = 19 * Math.sin(s * 6.1) * w + 6 * Math.sin(s * 11.3) * w, q = k.prop('a_interval'), e = 0.055 + 0.42 * w;
        if (t > 0.3 && t < 2.2) { p.krz = -125 + a * k.u(t, 0.3, 0.44); p.hx -= 0.0042 * a; p.f3 -= 0.3 * w * k.bump(t, 0.3, 1.5); p.f4 -= 0.4 * w * k.bump(t, 0.3, 1.5); p.th -= 0.5 * w * k.bump(t, 0.3, 1.5); }
        k.point(k.TIP, V2); q.o.position.set(V2.x, V2.y, V2.z + 0.03); q.part.l.position.x = -e; q.part.r.position.x = e; q.part.m.scale.x = 2 * e;
      } },
    { key: 'CapsLock', id: 'a_winner', name: 'WINNER\'S CURSE', fit: [0.98, 0.112], dur: 2.8, back: 0.3,                           // a small study finds a very large effect. A large study does not
      props: { a_sample: [0, 2.78] }, lanes: [visit('a_sample', { x: 0.5, y: -0.12, z: 0.12 }, 0, 0.24, 2.42, 2.78)],
      rows: [[0.3, { hx: -0.24, hy: 0.14, hrz: -8 }, 'io'], [2.42, {}]],
      ev: [[0.02, 'paper'], [0.34, 'a_pump'], [0.62, 'a_pump', { rate: 0.9 }], [0.9, 'a_pump', { rate: 0.8 }], [1.1, 'glint'], [1.44, 'paper'], [1.56, 'a_hiss'], [2.0, 'pop', { rate: 1.5 }], [2.5, 'pop', { rate: 0.8 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_sample').part, i, s = 1, h = [0.34, 0.62, 0.9]; for (i = 0; i < 3; i++) { s += 0.25 * k.u(t, h[i], h[i] + 0.24, 'spring'); p.th += 0.4 * k.bump(t, h[i] - 0.06, h[i] + 0.12); p.hy -= 0.03 * k.bump(t, h[i] - 0.06, h[i] + 0.14); }
        s = k.lerp(s, 0.5, k.u(t, 1.56, 2.0, 'io')); s = k.lerp(s, 1, k.u(t, 2.5, 2.68, 'back')); p.ks = s; if (t > 1.56 && t < 2.02) { p.krz += 12 * k.wave(t, 11) * k.bump(t, 1.56, 2.02); p.hx += 0.02 * k.wave(t, 13) * k.bump(t, 1.56, 2.02); }
        p.hrz += 10 * k.bump(t, 2.05, 2.45); q.a.visible = t < 1.46; q.b.visible = !q.a.visible; q.b.scale.y = Math.max(0.01, k.u(t, 1.46, 1.6, 'back')); q.a.scale.y = 1 - k.u(t, 1.38, 1.46, 'in') * 0.98;
      } },

    // the function keys, and the corner above the arrows
    { key: 'Escape', id: 'a_minimum', name: 'LOCAL MINIMUM', fit: [0.84, 0.055], dur: 2.7, back: 0.28,                            // no way out. The better place is just over the hill
      props: { a_valley: [0, 2.68] }, lanes: [visit('a_valley', { x: 0.06, y: -0.08, z: -0.06 }, 0, 0.28, 2.3, 2.68)],
      rows: [[0.26, { hx: -0.24, hy: 0.2, hrz: -6 }, 'io'], [0.36, { pre: 'open', hx: -0.3 }, 'snap'], [0.36, { on: 'free', pv: 0.45, kx: 0.1, ky: 0.24, kz: 0, ks: 0.62 }], [0.7, { hx: -0.34, hy: 0.02 }, 'io'], [2.0, {}], [2.24, { pre: 'cup', hx: -0.04, hy: 0.12 }, 'io'], [2.36, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0, hy: 0.0 }, 'snap']],
      fly: [[2.0, 2.3, { h: 0.2, turns: 1, axis: 'z' }]],
      ev: [[0.36, 'clack'], [0.6, 'whoosh', { gain: 0.8 }], [1.12, 'whoosh', { gain: 0.6, rate: 0.9 }], [1.62, 'whoosh', { gain: 0.4, rate: 0.8 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_valley').part, s = Math.max(0, t - 0.38), w = Math.exp(-0.95 * s), c = -Math.cos(s * 6.2), x = 0.2 + w * c * (c > 0 ? 0.35 : 0.14); q.star.rotation.z = 0.25 * k.wave(t, 1.3); q.star.scale.setScalar(1 + 0.35 * k.bump(t, 0.75, 1.1) + 0.35 * k.bump(t, 1.75, 2.0));
        if (t >= 0.36) p.ks = k.lerp(0.62, 1, k.u(t, 2.0, 2.2)); if (t >= 0.36 && t < 2.0) { var a = Math.atan2(valley(x + 0.02) - valley(x - 0.02), 0.04); p.kx = 0.06 + x - 0.1 * Math.sin(a); p.ky = -0.08 + valley(x) + 0.15 * Math.cos(a); p.krz = a / RAD * 0.8 - 18; }
      } },
    { key: 'F1', id: 'a_help', name: 'HELP FILE NOT FOUND', fit: [1.0, 0.106], out: ['toss', 2.05], dur: 2.6, back: 0.32,                              // the knife is a flagpole. Nobody comes
      props: { a_flag: [0.24, 2.2] },
      rows: [[0.24, { hx: -0.02, hy: -0.22, krz: 70, pv: 0.3, hrz: -4 }, 'back'], [2.1, {}], [2.28, { krz: 0, pv: 0, hrz: -14 }, 'io']],
      ev: [[0.28, 'paper'], [0.7, 'whoosh', { rate: 0.9, gain: 0.7 }], [1.1, 'whoosh', { rate: 1, gain: 0.7 }], [1.7, 'paper', { rate: 0.7 }], [1.95, 'a_beep']],
      fn: function (p, t, k) {
        var q = k.prop('a_flag'), m = q.part.m, i, x = 0, y = 0, a, d = k.u(t, 1.66, 1.92, 'in'), o = k.u(t, 0.26, 0.5, 'back'); p.hrz += 7 * k.wave(t, 1.25) * k.bump(t, 0.3, 1.7); p.krz -= 5 * d;
        k.point(V.set(0.5, 0.0, 0), V2); q.o.position.set(V2.x + 0.01, V2.y - 0.05, V2.z + 0.03);
        for (i = 0; i < 4; i++) { a = 0.32 * Math.sin(t * 11 - i * 1.3) * (1 - d) * Math.min(1, 0.3 + i * 0.35) - 1.42 * d + 0.1 * d * i; m[i].position.set(x, y, 0.003 * i); m[i].rotation.set(0, 0.5 * Math.sin(t * 11 - i * 1.3 + 1) * (1 - d), a); m[i].scale.x = Math.max(0.02, o); x += 0.108 * Math.cos(a) * o; y += 0.108 * Math.sin(a) * o; }
      } },
    { key: 'F2', id: 'a_version', name: 'VERSION CONTROL', fit: [1.0, 0.022], out: ['whirl', 2.15], dur: 2.8, back: 0.32,                               // draft, final, final 2, final 27 ..
      props: { a_version: [0, 2.78] }, lanes: [visit('a_version', { x: 0.6, y: -0.06, z: -0.2 }, 0, 0.26, 2.4, 2.78)],
      rows: [[0.3, { hx: -0.3, hy: -0.12, hrz: -8 }, 'io'], [2.4, {}]],
      ev: [[0.02, 'paper'], [0.5, 'a_type'], [0.52, 'paper'], [0.86, 'a_type'], [0.88, 'paper'], [1.16, 'a_type'], [1.18, 'paper'], [1.62, 'a_type', { rate: 0.8 }], [1.64, 'paper', { rate: 0.8 }], [1.86, 'boing', { rate: 1.2, gain: 0.7 }]],
      fn: function (p, t, k) {
        var m = k.prop('a_version').part.m, h = [0.5, 0.86, 1.16, 1.62], i, n = 0, y = 1; for (i = 0; i < 4; i++) { p.hrz += 26 * (k.bump(t, h[i] - 0.1, h[i] + 0.14)); p.hy += 0.09 * k.bump(t, h[i] - 0.08, h[i] + 0.14); if (t > h[i] + 0.08) n = i + 1; if (t > h[i] && t < h[i] + 0.16) y = Math.abs(Math.cos(Math.PI * (t - h[i]) / 0.16)); }
        for (i = 0; i < 5; i++) { m[i].visible = i === n; m[i].scale.y = Math.max(0.03, y); m[i].rotation.z = n === 4 ? -0.09 * k.u(t, 1.78, 1.94, 'back') : 0; }
      } },
    { key: 'BracketRight', id: 'a_reflective', name: 'REFLECTIVE PRACTICE', fit: [0.8, 0.117], out: ['toss', 2.4], pace: 1.06, dur: 3, back: 0.34,                           // the blade as a mirror. Somebody is very interested in the light
      props: { a_light: [0.4, 2.44], a_beam: [0.4, 2.4], a_cat: [0.3, 2.98] },
      rows: [[0.36, { hx: -0.14, hy: 0.14, hz: 0.04, hrx: -20, hry: 6, hrz: 6 }, 'io'], [2.6, {}]],
      ev: [[0.4, 'glint'], [0.66, 'tick', { gain: 0.6 }], [1.0, 'tick', { gain: 0.6 }], [1.3, 'tick', { gain: 0.6 }], [1.74, 'thud', { gain: 0.5 }], [2.16, 'a_mew']],
      fn: function (p, t, k) {
        function sx(t) { return 0.38 + 0.44 * k.u(t, 0.62, 0.86) - 0.42 * k.u(t, 0.98, 1.2) + 0.42 * k.u(t, 1.3, 1.54); }
        var on = k.u(t, 1.94, 2.06, 'snap'), c = k.prop('a_cat'), x = sx(t), cx = t < 0.62 ? k.lerp(1.5, 0.66, k.u(t, 0.3, 0.6, 'out')) : k.lerp(sx(t - 0.2), sx(t - 0.12), 0.5) + (x > cx0(t) ? -0.06 : 0.06), dir = t < 0.62 ? -1 : t < 1.0 ? 1 : t < 1.32 ? -1 : 1, cy = -0.32, run = Math.abs(sx(t - 0.1) - sx(t - 0.22)) * 6;
        function cx0(t) { return sx(t - 0.16); }
        cy += 0.13 * k.bump(t, 1.52, 1.76) + 0.05 * Math.min(1, run) * Math.abs(Math.sin(t * 22)); if (t > 2.6) cx += (t - 2.6) * 1.6;
        c.o.position.set(cx, cy, 0.02); c.o.scale.x = Math.abs(c.o.scale.x) * dir; c.part.tail.rotation.z = 0.35 + 0.35 * Math.sin(t * (t > 1.8 ? 5 : 15)); c.part.head.rotation.z = t > 1.8 && t < 2.6 ? 0.3 * k.bump(t, 1.84, 2.6) : -0.2 * Math.min(1, run); c.part.head.position.y = 0.13 + 0.01 * k.wave(t, 3);
        var y = -0.28, l = k.prop('a_light').o; x = k.lerp(x, cx + 0.11 * dir, on); y = k.lerp(y, cy + 0.27, on); l.position.set(x, y, 0.12); l.scale.setScalar(l.scale.x * (1 + 0.1 * k.wave(t, 6)));
        p.krz += (0.7 - x) * 20; p.gl = t > 0.45 && t < 2.35 ? 0.62 : 0; k.point(V.set(0.5, 0.09, 0), V2); var b = k.prop('a_beam').o, dx = x - V2.x, dy = y - V2.y; b.position.set(V2.x, V2.y, 0.1); b.rotation.set(0, 0, Math.atan2(dy, dx)); b.scale.set(Math.sqrt(dx * dx + dy * dy), 1, 1);
      } },
    { key: 'F4', id: 'a_sharp', name: 'A SHARP NULL', out: ['whirl', 2.1], dur: 2.7, back: 0.34,                                    // sharpened until there is hardly any pencil left
      props: { a_pencil: [0, 2.68] }, lanes: [visit('a_pencil', { x: 0.86, y: -0.1, z: -0.16, rz: 3 }, 0, 0.26, 2.3, 2.68)],
      rows: [[0.3, { hx: -0.14, hy: 0.16, krx: 180, hry: 14, hrz: -2 }, 'io'], [1.86, {}], [2.04, { hx: -0.24, hy: 0.06, krx: 180, hrz: 4 }, 'io'], [2.3, {}]],
      ev: [0.44, 0.72, 0.98, 1.2, 1.4, 1.58, 1.74].map(function (t, i) { return [t, 'scratch', { rate: 0.9 + i * 0.05 }]; }).concat([[1.96, 'ding', { rate: 1.1 }]]),
      fn: function (p, t, k) {
        var h = [0.44, 0.72, 0.98, 1.2, 1.4, 1.58, 1.74], q = k.prop('a_pencil').part, i, n = 0, s = 0; for (i = 0; i < 7; i++) { n += k.u(t, h[i], h[i] + 0.12, 'out'); s += k.bump(t, h[i] - 0.05, h[i] + 0.14); }
        var L = 1 - 0.135 * n; q.body.scale.x = L; q.tip.position.x = -0.56 * L; q.tip.scale.setScalar(1 + 0.18 * k.bump(t, 1.94, 2.12)); if (t > 0.3) { p.hx += ((1 - L) * 0.36 + 0.12) * k.u(t, 0.3, 0.42) * (1 - k.u(t, 1.84, 2.08)) - 0.12 * s; p.hy -= 0.05 * s; p.hrz += 9 * s; }
        for (i = 0; i < 12; i++) { var a = h[Math.min(6, i >> 1)] + (i % 2) * 0.06; q.c[i].visible = t > a && t < a + 0.6; drop(q.c[i], t, a, -0.62 + 0.076 * Math.min(6, i >> 1), 0.02, 0.05, -0.35 - 0.2 * (i % 3), 0.5 + 0.2 * (i % 2), 420 + 90 * i); }
      } },
    { key: 'Backquote', id: 'a_queue', name: 'QUEUED ON THE CLUSTER', fit: [0.86, 0.115], dur: 2.9, back: 0.3,                             // it goes round, it says 99 %. It starts again
      props: { a_bar: [0.04, 2.86] }, lanes: [visit('a_bar', { x: 0.62, y: -0.2, z: 0.02 }, 0.04, 0.28, 2.5, 2.86)],
      rows: [[0.16, { pre: 'away', hx: -0.04, hy: 0.16, on: 'ring', spin: 0.125 }, 'out'], [2.2, {}], [2.36, { hy: 0.06, hrz: 14 }, 'out'], [2.5, {}], [2.58, { on: 'grip', spin: [2, 'snap'], pre: 'fist', hrx: -30, hry: 40, hrz: -12, hx: 0, hy: 0 }, 'snap']],
      ev: [[2.16, 'a_beep'], [2.54, 'snap']], quiet: true,
      fn: function (p, t, k) {
        var q = k.prop('a_bar').part, i, n = 0, u = 0, a = 0.24, st = 0.1; for (i = 0; i < 14; i++) { n += k.u(t, a, a + 0.07, 'snap'); if (t > a) u = i + 1; if (i > 8) st += 0.032; a += st; } if (t > 0.1 && t < 2.5) p.spin += n / 8; else if (t < 0.1) p.spin = 0;
        if (u !== k.mem.n && t < 2.2) { k.mem.n = u; k.play('tick', { gain: 0.8, rate: 0.8 }); } var f = t < 2.14 ? Math.min(0.99, u / 9.1) : 0.99 * (1 - k.u(t, 2.14, 2.26, 'in')); q.f.scale.x = Math.max(0.002, f);
        var s = t > 2.2 ? 3 : u > 8 ? 2 : u > 3 ? 1 : 0; for (i = 0; i < 4; i++) q.p[i].visible = i === s; q.p[3].scale.setScalar(1 + 0.3 * k.bump(t, 2.2, 2.4));
      } },
    { key: 'F6', id: 'a_walk', name: 'RANDOM WALK', fit: [1.0, 0.098], dur: 2.35, back: 0.28,                                      // eight steps, each independent of the last
      props: { a_walk: { t: [0.3, 2.14], fade: 0.14 } },
      rows: [[0.18, { hy: -0.1, hrz: -4 }, 'out'], [0.28, { pre: 'open', hy: 0.1, hrz: -20 }, 'in'], [0.28, { on: 'free', pv: 0.45, kx: 0.2, ky: 0.1, kz: 0.05 }], [0.6, { hx: -0.2, hy: -0.08, hrz: -14 }, 'io'], [1.74, {}], [1.98, { pre: 'cup', hx: 0.06, hy: 0.0 }, 'io'], [2.07, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.02, hy: -0.04 }, 'snap']],
      fly: [[1.76, 2.05, { h: 0.24, turns: 1, axis: 'z' }]], quiet: true,
      ev: [[0.28, 'toss']].concat(kids(8, function (i) { return [0.36 + i * 0.16, 'tick', { rate: [0.8, 1.1, 0.7, 1.3, 0.9, 1.2, 0.75, 1][i] }]; })),
      fn: function (p, t, k) {
        var m = k.prop('a_walk').part.m, i, x = WALK[0][0], y = WALK[0][1], r = 0, R = [70, -130, 160, -60, 190, -120, 80, -190]; for (i = 0; i < 8; i++) { var u = k.u(t, 0.36 + i * 0.16, 0.36 + i * 0.16 + 0.1, 'snap'); x = k.lerp(x, WALK[i + 1][0], u); y = k.lerp(y, WALK[i + 1][1], u); r += R[i] * u; m[i].visible = u > 0; m[i].scale.x = Math.max(0.02, u); }
        if (t >= 0.28) p.ks = 1 - 0.42 * k.u(t, 0.28, 0.4) * (1 - k.u(t, 1.76, 2.0)); if (t >= 0.28 && t < 1.76) { var c = Math.cos(r * RAD), n = Math.sin(r * RAD); p.kx = x - n * 0.13 * p.ks; p.ky = y + c * 0.13 * p.ks; p.krz = r; } p.hrz += 6 * k.wave(t, 3.1) * k.bump(t, 0.5, 1.7);
      } },
    { key: 'F7', id: 'a_spin', name: 'SPIN (IN THE ABSTRACT)', dur: 2.6, back: 0.32,                             // one small word is in the way
      props: { a_finding: [0, 2.58] }, lanes: [visit('a_finding', { x: 0.62, y: -0.02, z: -0.3, s: 1.08 }, 0, 0.26, 2.22, 2.58)],
      rows: [[0.3, { hx: -0.36, hy: -0.1, hrz: -24, hrx: -34 }, 'io'], [0.44, { hx: -0.4 }, 'out'], [0.7, { hx: 0.26, hy: -0.08 }, 'in'], [0.8, { hx: 0.3, hy: 0.02, hrz: -4 }, 'out'], [1.1, { hx: -0.26, hy: -0.02, hrz: -10 }, 'io'], [1.2, { pre: 'away', on: 'ring', hx: -0.2, hy: 0.1, spin: 0 }, 'out'], [1.64, { spin: 3 }, 'io'], [1.72, { on: 'grip', pre: 'fist', hrx: -30, hry: 30, hrz: 0, hx: -0.22, hy: 0.02 }, 'snap'], [2.22, {}]],
      ev: [[0.02, 'paper'], [0.5, 'tear'], [0.78, 'paper', { rate: 0.8 }], [1.68, 'snap'], [1.72, 'ding']],
      fn: function (p, t, k) { var q = k.prop('a_finding').part, a = Math.max(0, t - 0.74); q.n.position.set(0.12 * a, 0.08 + 0.02 * k.bump(t, 0.6, 0.8) - 2.4 * a * a, 0.02 + 0.3 * Math.min(1, a * 3)); q.n.rotation.z = -1.5 * a; q.n.visible = t < 1.4; q.s.position.y = -0.085 + 0.03 * k.bump(t, 1.72, 1.9); q.s.scale.setScalar(1 + 0.07 * k.bump(t, 1.72, 1.94)); } },
    { key: 'F8', id: 'a_manhattan', name: 'MANHATTAN PLOT', fit: [0.8, 0.035], out: ['flip', 2.2, 1.65], dur: 2.8, back: 0.34,                                // most of it is noise. One of them is a skyscraper
      props: { a_manhattan: [0, 2.78] }, lanes: [visit('a_manhattan', { x: 0.18, y: -0.27, z: 0 }, 0, 0.2, 2.42, 2.78)],
      rows: [[0.28, { hx: -0.3, hy: -0.16, hrz: -30 }, 'io'], [0.86, { hy: 0.06, hrz: 8 }, 'io'], [1.12, { hy: -0.1, hrz: -18 }, 'out'], [1.24, { hy: 0.18, hrz: 22 }, 'in'], [1.6, { hy: 0.14, hrz: 14 }, 'io'], [2.42, {}]],
      ev: [[0.36, 'peel', { rate: 0.8 }], [0.62, 'peel', { rate: 0.95 }], [1.2, 'whoosh', { rate: 1.2 }], [1.28, 'thud'], [1.44, 'ding'], [1.46, 'glint']],
      fn: function (p, t, k) { var q = k.prop('a_manhattan').part, i; for (i = 0; i < 12; i++) q.c[i].scale.y = Math.max(0.02, k.u(t, 0.32 + i * 0.045, 0.56 + i * 0.045, 'back')) * (1 + 0.16 * k.bump(t, 1.26 + Math.abs(i - 7) * 0.03, 1.42 + Math.abs(i - 7) * 0.03)); q.c[7].visible = t < 1.24; q.tower.visible = t >= 1.22; q.tower.scale.y = Math.max(0.05, k.u(t, 1.22, 1.6, 'spring')); q.line.visible = t > 0.9 && (t > 1.2 || Math.sin(t * 40) > 0); q.lamp.visible = t > 1.55 && t < 2.6 && Math.sin(t * 13) > -0.2; } },
    { key: 'F9', id: 'a_survival', name: 'KAPLAN-MEIER', fit: [0.96, 0.116], dur: 2.5, back: 0.28,                                   // down the survival curve, head over heels
      props: { a_curve: { t: [0.24, 2.3], fade: 0.14 } },
      rows: [[0.18, { hx: -0.14, hy: 0.26, hrz: -8 }, 'io'], [0.26, { pre: 'open' }, 'snap'], [0.26, { on: 'free', pv: 0.45, kx: 0.14, ky: 0.54, kz: 0.03 }], [0.6, { hx: -0.24, hy: 0.02 }, 'io'], [1.7, {}], [1.95, { pre: 'cup', hx: 0.06, hy: 0.0 }, 'io'], [2.14, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.02, hy: -0.04 }, 'snap']],
      fly: [[1.78, 2.12, { h: 0.42, turns: 1, axis: 'z' }]],
      ev: kids(5, function (i) { return [0.36 + (i + 1) * 0.25, 'clack', { rate: 1.25 - i * 0.12 }]; }), quiet: true,
      fn: function (p, t, k) {
        var s = k.prop('a_curve').part.s, i, x = 0.14, y = 0.5, r = -14; for (i = 0; i < 5; i++) { var a = 0.36 + i * 0.25, u = k.clamp((t - a) / 0.25, 0, 1), b = KM[i + 1], tx = b[0] + (i < 4 ? 0.09 : 0), ty = b[1] + 0.05; x = k.lerp(x, tx, u); y = k.lerp(y, ty, u * u) + 0.13 * 4 * u * (1 - u); r -= 360 * u; s[i].visible = u > 0.35; }
        if (t >= 0.26) p.ks = 1 - 0.42 * k.u(t, 0.26, 0.4) * (1 - k.u(t, 1.8, 2.05)); if (t >= 0.26 && t < 1.78) { var c = Math.cos(r * RAD), n = Math.sin(r * RAD); p.kx = x - n * 0.13 * p.ks; p.ky = y + c * 0.13 * p.ks; p.krz = r; }
      } },
    { key: 'F10', id: 'a_ten', name: 'ONE IDEA, TEN PAPERS', fit: [0.9, 0.093], out: ['wheel', 2.35, 1.25], dur: 2.9, back: 0.34,                                // and they make a good fan
      props: { a_ten: [0, 2.88] }, lanes: [visit('a_ten', { x: 0.5, y: -0.06, z: -0.2, s: 1.08 }, 0, 0.26, 2.5, 2.88)],
      rows: [[0.28, { hx: 0.09, hy: 0.34, krx: 180, hry: 16, hrz: 2 }, 'io'], [0.98, {}], [1.16, { hx: -0.36, hy: 0.08, krx: 180, hrz: 6 }, 'io'], [2.5, {}]],
      ev: [[0.02, 'paper'], [0.44, 'slice'], [0.62, 'slice', { rate: 1.1 }], [0.8, 'slice', { rate: 1.2 }], [0.94, 'paper'], [1.06, 'paper', { rate: 1.2 }], [1.5, 'whoosh', { rate: 0.9 }], [1.8, 'whoosh', { rate: 0.95 }], [2.1, 'whoosh', { rate: 0.9 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_ten').part, i, c = chop(k, t, [0.44, 0.62, 0.8], 0.09, 0.12), o = k.u(t, 0.9, 1.26, 'back'), f = Math.sin((t - 1.4) / 0.6 * TAU) * k.u(t, 1.4, 1.5) * (1 - k.u(t, 2.25, 2.4)); p.hy -= 0.26 * c; p.hrz -= 14 * c; q.one.visible = t < 0.9; q.one.position.x = 0.012 * c * k.wave(t, 26);
        for (i = 0; i < 10; i++) { q.m[i].visible = t >= 0.9; q.m[i].position.set(0, -0.27 + 0.02 * (1 - o), 0.004 * i); q.m[i].rotation.z = (4.5 - i) * 0.235 * o * (1 - 0.18 * Math.abs(f)) + 0.24 * f; } p.f1 -= 0.2 * Math.abs(f); p.hrz += 4 * f;
      } },
    { key: 'BracketLeft', id: 'a_duck', name: 'RUBBER DUCK DEBUGGING', dur: 2.9, back: 0.28,                              // up goes a knife, down comes a duck. It listens. It is thrown back
      props: { a_duck: [0.56, 2.24] },
      rows: [[0.13, { hy: -0.16, hrx: -46 }, 'out'], [0.24, { pre: 'open', hy: 0.12, hrx: -24 }, 'in'], [0.6, { pre: 'tray', hx: 0.08, hy: -0.12 }, 'io'], [0.88, {}], [0.94, { hy: -0.2 }, 'out'], [1.12, { hy: -0.02, hx: 0.12 }, 'io'], [1.8, {}], [1.9, { hy: -0.16 }, 'out'], [2.0, { hy: 0.06 }, 'in'], [2.24, { pre: 'open', hx: 0.02, hy: 0.02, hrx: -40, hry: 14 }, 'io'], [2.52, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.0, hy: -0.05 }, 'snap'], [0.24, { kx: 0.1, ky: 0.62, pv: 0 }, 'hold']],
      fly: [[0.23, 0.58, { h: 0.15, turns: 2, axis: 'z', ease: 'out', to: 'free' , quiet: true }], [2.22, 2.5, { turns: 1, axis: 'z', ease: 'in' }]],
      ev: [[0.23, 'toss'], [0.57, 'pop'], [0.9, 'a_squeak'], [1.42, 'a_squeak', { rate: 0.9 }], [1.98, 'toss'], [2.21, 'pop']],
      fn: function (p, t, k) {
        var o = k.prop('a_duck').o, v = k.hand.position, a = k.clamp((t - 0.56) / 0.34, 0, 1), b = k.clamp((t - 1.98) / 0.26, 0, 1), sq = 0.3 * k.bump(t, 0.89, 1.02) + 0.32 * k.bump(t, 1.4, 1.62), x = v.x + 0.02, y = v.y + 0.17; if (t > 0.56 && t < 2.22) p.ks = 0; if (t > 1.36 && t < 1.66) p.th = 0.5 * k.bump(t, 1.36, 1.66);
        o.position.set(k.lerp(0.32, x, a), k.lerp(0.68, y, a * a) - 0.1 * sq + 0.42 * b * (2 - b), 0.1); o.rotation.set(0.12, -0.5 + 1.0 * k.u(t, 1.05, 1.3) - 0.3 * k.u(t, 1.66, 1.78), TAU * (1 - a) * 0.75 - TAU * b + 0.24 * k.bump(t, 1.12, 1.38), 'ZXY'); var s = o.scale.x * 1.05; o.scale.set(s * (1 + 0.6 * sq), s * (1 - sq), s * (1 + 0.6 * sq));
      } },
    { key: 'F12', id: 'a_inspect', name: 'INSPECT ELEMENT', fit: [0.78, 0.02], dur: 2.7, back: 0.3,                                  // right click. It is a DIV
      props: { a_inspect: [0.3, 2.36] }, lanes: [[[0, { 'a_inspect.x': 0.27, 'a_inspect.y': 0.2, 'a_inspect.z': 0.06 }]]],
      rows: [[0.2, { hx: -0.06, hy: 0.06 }, 'io'], [0.32, { pre: 'open', hx: -0.16, hy: 0.0 }, 'snap'], [0.32, { on: 'free', kx: 0.26, ky: 0.215, kz: 0.02, pv: 0.5 }], [0.6, { pre: 'tray', hx: -0.12, hy: -0.12 }, 'io'], [2.16, {}], [2.34, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.0, hy: 0.04 }, 'io'], [2.36, { on: 'grip' }]],
      ev: [[0.32, 'pop'], [0.92, 'a_type'], [1.0, 'a_type', { rate: 1.2 }], [1.36, 'a_type'], [1.42, 'a_beep'], [2.36, 'snap']],
      fn: function (p, t, k) {
        var q = k.prop('a_inspect').part, u = k.u(t, 0.4, 0.84), v = k.u(t, 1.06, 1.3), c = 0.2 * (k.bump(t, 0.88, 1.0) + k.bump(t, 1.32, 1.44)); if (t > 0.32 && t < 2.36) { p.ky += 0.012 * k.wave(t, 0.9); p.kry += 360 * k.u(t, 1.5, 2.12); }
        q.arrow.position.x = k.lerp(0.9, 0.1, u) + 0.27 * v; q.arrow.position.y = k.lerp(-0.7, -0.02, u) + 0.03 * v; q.arrow.visible = t > 0.4; q.arrow.scale.setScalar(1.15 - c);
        q.box.visible = t > 0.94; q.box.scale.setScalar(Math.max(0.05, k.u(t, 0.94, 1.08, 'back'))); q.card.position.set(0.22, -0.375 + 0.05, 0.05); pop(k, q.card, t, 1.38);
      } },
    { key: 'F13', id: 'a_major', name: 'MAJOR REVISION', dur: 2.5, back: 0.28,                                     // everything at once
      rows: [[0.12, { pre: 'away', hx: 0.04, hy: 0.12, on: 'ring', spin: -0.1 }, 'out'], [0.48, { spin: 2 }, 'io'], [0.6, { on: 'grip', pre: 'fist', hrx: -40, hry: 30, hrz: 6, hx: -0.04, hy: -0.12 }, 'snap'], [0.7, { pre: 'open', hy: 0.14, hrx: -24, hrz: -10 }, 'in'], [1.0, { pre: 'up', hrx: -30, hx: 0.04, hy: -0.06, hz: -0.06 }, 'io'], [1.22, {}], [1.66, { spin: 6, hy: 0.0 }, 'io'], [1.76, { hy: -0.1 }, 'out'], [1.9, { pre: 'open', hrx: -36, hz: 0, hx: 0.0, hy: 0.1 }, 'in'], [2.2, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.02, hy: -0.03 }, 'snap']],
      fly: [[0.69, 1.14, { h: 0.5, x: 0.14, turns: -2, axis: [0.4, 0, 1], to: 'ring' }], [1.88, 2.16, { h: 0.36, turns: 1, axis: 'z' }]], ev: [[0.54, 'snap'], [2.2, 'glint']] },
    { key: ['Insert', 'F17'], id: 'a_frameshift', name: 'FRAMESHIFT', fit: [1.0, 0.04], out: ['over', 2.3, 1.35], dur: 2.9, back: 0.34,                                 // THE CAT SAT. One letter more, and nothing does
      props: { a_codons: [0, 2.88] }, lanes: [visit('a_codons', { x: 0.16, y: -0.08, z: 0 }, 0, 0.26, 2.5, 2.88)],
      rows: [[0.3, { hx: 0.0, hy: 0.48, krx: 180, hry: 18, hrz: 0 }, 'io'], [0.62, {}], [0.76, { hy: 0.32 }, 'in'], [0.86, {}], [1.2, { hx: -0.2, hy: 0.26, krx: 180 }, 'io'], [2.5, {}]],
      ev: [[0.02, 'paper'], [0.76, 'snap'], [0.86, 'a_type'], [0.94, 'a_type', { rate: 1.05 }], [1.02, 'a_type', { rate: 1.1 }], [1.1, 'a_type', { rate: 1.15 }], [1.18, 'a_type', { rate: 1.2 }], [1.26, 'a_type', { rate: 1.25 }], [1.7, 'boing', { rate: 0.9, gain: 0.8 }]],
      fn: function (p, t, k) {
        var m = k.prop('a_codons'), q = m.part.t, i, u; for (i = 0; i < 9; i++) { u = i < 3 ? 0 : k.u(t, 0.78 + (8 - i) * 0.0 + (i - 3) * 0.08, 0.9 + (i - 3) * 0.08, 'back'); q[i].position.set(k.lerp(slotX(i), slotX(i + 1), u) + (i === 8 ? 0.02 * u : 0), 0.03 * k.bump(t, 0.78 + (i - 3) * 0.08, 0.92 + (i - 3) * 0.08) * (i < 3 ? 0 : 1), 0); q[i].rotation.z = i === 8 ? -0.3 * k.u(t, 1.7, 1.9, 'spring') : 0; }
        k.point(k.TIP, V2); u = k.u(t, 0.72, 0.78); q[9].position.set(k.lerp(V2.x - m.o.position.x, slotX(3), u), k.lerp(V2.y - m.o.position.y - 0.03, 0, u), 0.03 * (1 - u) + 0.004); q[9].visible = t > 0.2;
      } },
    { key: 'Delete', id: 'a_offtarget', name: 'OFF-TARGET EFFECT', fit: [0.82, 0], out: ['roll', 2.2, 1.4], dur: 2.8, back: 0.34,                           // a very precise cut, somewhere else
      props: { a_helix: [0, 2.78] }, lanes: [visit('a_helix', { x: 0.2, y: -0.12, z: -0.14 }, 0, 0.26, 2.42, 2.78)],
      rows: [[0.3, { hx: 0.06, hy: 0.38, krx: 180, hry: 16, hrz: 0 }, 'io'], [0.5, { hx: 0.2, hy: 0.36 }, 'io'], [0.78, {}], [0.9, { hx: -0.05, hy: 0.42 }, 'io'], [0.98, { hy: 0.18, hrz: -12 }, 'in'], [1.06, {}], [1.3, { hx: -0.26, hy: 0.2, hrz: 4 }, 'io'], [1.32, { krx: 180 }], [2.42, {}]],
      ev: [[0.5, 'tick'], [0.96, 'slice'], [0.98, 'snap'], [1.2, 'clack'], [1.6, 'boing', { rate: 1.3, gain: 0.8 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_helix').part, i, g = k.u(t, 1.1, 1.28, 'back'); for (i = 0; i < 12; i++) { if (i === 3) continue; q.m[i].position.set(0.035 + i * 0.068 - (i > 3 ? 0.068 * g : 0) + (t > 0.98 && t < 1.1 ? (i > 3 ? 0.02 : -0.02) : 0), 0.012 * k.bump(t, 0.98, 1.1) * k.wave(t, 20), 0); q.m[i].rotation.set(0, 0, 0); q.m[i].rotation.x = i * 0.52 + t * 0.9; }
        if (t < 0.98) { q.m[3].visible = true; q.m[3].position.set(0.035 + 3 * 0.068, 0, 0); q.m[3].rotation.set(3 * 0.52 + t * 0.9, 0, 0); } else { q.m[3].visible = t < 1.8; drop(q.m[3], t, 0.98, 0.24, 0.02, 0.1, 0.25, 1.15, -420); q.m[3].rotation.x = 0; }
        q.a.position.set(0.035 + 7.5 * 0.068 - 0.068 * g, 0.16 + 0.018 * Math.abs(k.wave(t, 1.6)) , 0.02); q.a.rotation.z = -0.32 * k.u(t, 1.6, 1.8, 'spring');
      } },
    { key: 'Home', id: 'a_home', name: 'WORKING FROM HOME', fit: [0.7, 0.022], dur: 2.8, back: 0.26,                                    // in at the door. The light goes on, somebody types. Out again
      props: { a_house: [0, 2.78] }, lanes: [visit('a_house', { x: 0.62, y: -0.12, z: -0.08, ry: -10 }, 0, 0.26, 2.44, 2.78), [[0.38, {}], [0.76, { ks: 0.24 }, 'io'], [0.8, { ks: 0 }, 'lin'], [1.88, {}], [1.92, { ks: 0.24 }, 'lin'], [2.26, { ks: 1 }, 'out']]],
      rows: [[0.28, { hx: -0.16, hy: -0.06, hrz: 6 }, 'out'], [0.38, { pre: 'open', hx: -0.06, hy: 0.1, hrz: -26 }, 'in'], [0.38, { kx: 0.54, ky: -0.15, kz: 0.06 }, 'hold'], [0.7, { pre: 'cup', hx: -0.28, hy: -0.02, hrz: -6 }, 'io'], [1.86, {}], [2.06, { pre: 'open', hx: -0.12, hy: 0.04, hrz: -20 }, 'io'], [2.36, { pre: 'fist', hx: -0.06, hy: -0.06, hrx: -30, hry: 24, hrz: -8 }, 'snap']],
      fly: [[0.37, 0.8, { h: 0.34, turns: -1, axis: 'z', to: 'free', quiet: true }], [1.9, 2.3, { h: 0.34, turns: 1, axis: 'z' }]],
      ev: [[0.37, 'toss'], [0.8, 'thud', { gain: 0.6 }], [0.92, 'tick'], [1.08, 'a_type'], [1.2, 'a_type'], [1.29, 'a_type'], [1.44, 'a_type'], [1.52, 'a_type'], [1.64, 'ding', { gain: 0.6 }], [1.84, 'tick'], [2.46, 'pop', { rate: 0.8 }]],
      fn: function (p, t, k) {
        var q = k.prop('a_house').part, i, s, u; q.lit.visible = t > 0.92 && t < 1.84; q.door.rotation.y = -1.9 * (k.u(t, 0.6, 0.74) - k.u(t, 0.82, 0.92) + k.u(t, 1.8, 1.9) - k.u(t, 2.1, 2.3));
        for (i = 0; i < 4; i++) { s = q.smoke[i]; u = ((t - 0.95) / 0.7 + i / 4) % 1; s.visible = t > 0.95 + i * 0.12 && t < 2.3; s.position.set(-0.12 - 0.06 * u + 0.02 * Math.sin(u * 7 + i), 0.36 + 0.26 * u, 0); s.scale.setScalar(0.5 + 0.9 * k.bump(u, 0, 1)); }
        q.all.scale.set(1 + 0.05 * k.bump(t, 0.78, 0.94), 1 - 0.07 * k.bump(t, 0.78, 0.94), 1);
      } },
    { key: 'End', id: 'a_futility', name: 'STOPPED FOR FUTILITY', dur: 2.4, back: 0.36,                               // it was going so well
      props: { a_stop: [0.74, 2.3] }, lanes: [[[0.7, { 'a_stop.x': 0.56, 'a_stop.y': -0.9, 'a_stop.z': 0.16 }], [0.9, { 'a_stop.y': 0.02 }, 'back'], [1.96, {}], [2.3, { 'a_stop.y': -1.0 }, 'in']]],
      rows: [[0.14, { pre: 'away', hx: 0.02, hy: 0.1, on: 'ring', spin: 0 }, 'out'], [0.86, { spin: 3.4, hy: 0.2, hz: 0.06 }, 'in'], [0.9, { spin: 3.42 }, 'out'], [1.5, {}], [1.74, { spin: 3.75, hy: 0.02, hrz: 16 }, 'in'], [1.96, {}], [2.04, { on: 'grip', spin: [4, 'snap'], pre: 'fist', hrx: -30, hry: 34, hrz: 4, hx: 0, hy: -0.06, hz: 0 }, 'out']],
      ev: [[0.86, 'clack', { rate: 0.7 }], [0.88, 'thud'], [1.5, 'whoosh', { rate: 0.6, gain: 0.6 }], [2.0, 'tick']],
      fn: function (p, t, k) { p.hx += 0.012 * k.wave(t, 18) * k.bump(t, 0.86, 1.06); k.prop('a_stop').o.rotation.z = 0.16 * Math.exp(-5 * Math.max(0, t - 0.86)) * Math.sin(Math.max(0, t - 0.86) * 26); } },
    { key: 'PageUp', id: 'a_signed', name: 'SIGNED REVIEW', fit: [1.0, 0.062], out: ['toss', 2.35, 1.8], dur: 3, back: 0.34,                                         // openness, up to a point
      props: { a_review: [0, 2.98] }, lanes: [visit('a_review', { x: 0.62, y: -0.06, z: -0.34, s: 1.08 }, 0, 0.26, 2.6, 2.98)],
      rows: [[0.34, { hx: -0.2, hy: 0.12, krx: 180, hry: 16, hrz: 0 }, 'io'], [1.3, { hx: 0.4 }, 'lin'], [1.4, { hx: 0.46, hy: 0.22 }, 'out'], [1.74, { hx: -0.26, hy: 0.04, hrz: 6 }, 'io'], [1.76, { krx: 180 }], [2.6, {}]],
      ev: [[0.02, 'paper']].concat(kids(6, function (i) { return [0.38 + i * 0.16, 'scratch', { rate: 0.9 + 0.08 * (i % 3) }]; })).concat([[1.42, 'glint'], [1.8, 'ding', { rate: 0.8 }]]),
      fn: function (p, t, k) { var l = k.prop('a_review').part.l, i, w = k.bump(t, 0.34, 1.3); for (i = 0; i < l.length; i++) l[i].visible = t > 0.42 + i * 0.1; p.hy += Math.min(1, w * 5) * 0.03 * k.wave(t, 8.6); p.hrz += Math.min(1, w * 5) * 5 * k.wave(t, 8.6, 0.25); } },

    // the keys of the fight
    { key: 'KeyA', id: 'a_f_left', flick: true, dur: 0.4, back: 0.24, rows: [[0.13, { hx: -0.08, hrz: 10, hry: 6, krz: -26 }, 'out'], [0.16, {}]] },
    { key: 'KeyD', id: 'a_f_right', flick: true, dur: 0.4, back: 0.24, rows: [[0.13, { hx: 0.07, hrz: -34, hry: 40, krz: 28 }, 'out'], [0.16, {}]] },
    { key: 'ArrowLeft', id: 'a_f_roll', flick: true, dur: 0.38, back: 0.2, rows: [[0.14, { hx: -0.05, krx: -75, hrx: -40, f2: 0.7, f3: 0.74 }, 'out'], [0.18, {}]] },
    { key: 'ArrowRight', id: 'a_f_unroll', flick: true, dur: 0.38, back: 0.2, rows: [[0.14, { hx: 0.05, krx: 75, hrx: -20, f2: 0.7, f3: 0.74 }, 'out'], [0.18, {}]] },
    { key: 'KeyQ', id: 'a_f_look', flick: true, dur: 0.42, back: 0.16, rows: [[0.05, { on: 'ring', f1: 0.4, f2: 0.7, spin: 0 }], [0.17, { spin: -0.22, hrz: -4 }, 'out'], [0.26, { spin: 0, hrz: -14 }, 'in'], [0.27, { on: 'grip' }]], ev: [[0.26, 'tick']] }
  ];

  return { props: props, sounds: sounds, tricks: tricks };
});

/* =============================================================================
   The letters J K N M Z C V, the punctuation beside them, the modifiers, the number pad, PageDown, and five flicks. Names begin with b_
   Tea, music, meetings, money and authorship; in between some flair that is not a plain spin.
   ============================================================================= */
(window.KarambitTricks = window.KarambitTricks || []).push(function (K) {
  'use strict';
  var B = K.B, T3 = K.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2, UP = 115.7;                            // UP: the angle between the grip and the line from ring to tip, + 90

  /* ------------------------------------------------------------ helpers the engine does not have */
  var V = new T3.Vector3(), V2 = new T3.Vector3(), O3 = new T3.Vector3(), AX = new T3.Vector3(1, 0, 0), AY = new T3.Vector3(0, 1, 0), AZ = new T3.Vector3(0, 0, 1), Q = new T3.Quaternion(), Q2 = new T3.Quaternion(), EU = new T3.Euler();
  var GP = K.grip.p, GQ = K.grip.q;                                                                        // how the fist holds it
  // the tip of a held knife goes to x y z: the hand follows, its angles stay (w: how much of this, 0..1)
  function reach(p, k, x, y, z, w) {
    EU.set(p.krx * RAD, p.kry * RAD, p.krz * RAD, 'ZXY'); V.copy(k.TIP).multiplyScalar(p.ks).applyQuaternion(Q.setFromEuler(EU)).applyQuaternion(GQ).add(GP); V.x += p.kx; V.y += p.ky; V.z += p.kz;
    EU.set(p.hrx * RAD, p.hry * RAD, p.hrz * RAD, 'ZXY'); V.applyQuaternion(Q.setFromEuler(EU)); if (w == null) w = 1;
    p.hx += (x - V.x - p.hx) * w; p.hy += (y - V.y - p.hy) * w; p.hz += (z - V.z - p.hz) * w;
  }
  function turn(p, q) { EU.setFromQuaternion(q, 'ZXY'); p.krx = EU.x / RAD; p.kry = EU.y / RAD; p.krz = EU.z / RAD; }                 // the knife's angles from a rotation
  // a free knife stays exactly where a hand in this pose would have held it
  function heldBy(p, o) { EU.set(o.hrx * RAD, o.hry * RAD, o.hrz * RAD, 'ZXY'); Q.setFromEuler(EU); V.copy(GP).applyQuaternion(Q); p.kx = o.hx + V.x; p.ky = o.hy + V.y; p.kz = o.hz + V.z; turn(p, Q.multiply(GQ)); }
  // a prop that comes up from below, stays, and leaves the same way
  function visit(n, o, a, b, c) { var f = {}, u = {}, d = {}, k; for (k in o) f[n + '.' + k] = o[k]; f[n + '.y'] = -1.05; u[n + '.y'] = o.y; d[n + '.y'] = -1.2; return [[0, f], [a, u, 'back'], [b, {}], [c, d, 'in']]; }
  function keyframes(L, t, e, k) { var i; if (t <= L[0][0]) return L[0][1]; for (i = 1; i < L.length; i++) if (t < L[i][0]) return k.lerp(L[i - 1][1], L[i][1], k.E[L[i][2] || e || 'io']((t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return L[L.length - 1][1]; }
  function card(w, h, c, edge) { return [B.box(w + 0.02, h + 0.02, 0.01, edge == null ? 0x7a6f8a : edge, 0, 0, -0.008), B.box(w, h, 0.012, c == null ? 0xf4f2ea : c)]; }
  function twin() { return K.blade(); }                                                                    // a second karambit: the very same
  function pale(parts, u) { parts.forEach(function (p) { for (var i = 0; i < p.c.length; i++) p.c[i] += (1 - p.c[i]) * u; }); return parts; }
  function heart(s, c) { return [B.box(s * 0.5, s * 0.5, 0.02, c, 0, 0, 0, 0, 0, 45), B.cyl(s * 0.27, s * 0.27, 0.02, 8, c, -s * 0.19, s * 0.19, 0, 90), B.cyl(s * 0.27, s * 0.27, 0.02, 8, c, s * 0.19, s * 0.19, 0, 90)]; }

  /* ------------------------------------------------------------ sounds */
  function snd(use, len, db, make, o) { return function (X) { var d = { use: 'karambit: ' + use, len: len, level: 0.48, mix: db, vary: 0, gate: 0.04, poly: 3, variants: 1, make: function (c) { make(c, X); } }; for (var k in o || {}) d[k] = o[k]; return d; }; }
  function puff(X, c, t, d, type, f, q, e, g) { var n = X.white(c, d); X.filt(c, n, type, f, q); X.amp(c, n, e); X.add(c, n, t, g); }
  function pluck(X, c, t, f, tau, g) { var s = X.tone(c, tau * 6, 'tri', f), h = X.tone(c, tau * 3, 'sin', f * 2); X.amp(c, s, X.perc(0.003, tau)); X.amp(c, h, X.perc(0.002, tau * 0.5)); X.add(c, s, t, g); X.add(c, h, t, g * 0.35); }
  var sounds = {
    b_pizz: snd('a plucked string, for the conductor', 0.4, -28, function (c, X) { pluck(X, c, 0, 294, 0.055, 1); puff(X, c, 0, 0.012, 'bp', 1400, 1, X.perc(0.0005, 0.003), 0.4); }),
    b_fiddle: snd('the smallest violin in the building: one bow', 0.5, -34, function (c, X) { var s = X.tone(c, 0.48, 'saw', X.env([0, 640, 0.07, 660, 0.48, 652]), { vib: { r: 6, d: 0.014 } }); X.filt(c, s, 'bp', 1000, 1.1); X.lp1(c, s, 1500); X.amp(c, s, X.env([0, 0, 0.07, 1, 0.34, 0.8, 0.48, 0])); X.add(c, s, 0, 1); }, { poly: 2 }),
    b_stamp: snd('a rubber stamp', 0.18, -26, function (c, X) { var s = X.tone(c, 0.12, 'sin', X.env([0, 180, 0.05, 80], true)); X.amp(c, s, X.perc(0.001, 0.025)); X.add(c, s, 0, 1); puff(X, c, 0, 0.04, 'lp', 1500, 0.8, X.perc(0.0008, 0.009), 0.9); puff(X, c, 0.07, 0.03, 'bp', 1200, 1.2, X.perc(0.001, 0.005), 0.3); }),
    b_puff: snd('blown up a little more', 0.32, -28, function (c, X) { puff(X, c, 0, 0.3, 'bp', X.env([0, 420, 0.28, 1200]), 1.1, X.env([0, 0, 0.05, 1, 0.22, 0.8, 0.3, 0]), 1); }),
    b_type: snd('a typewriter key', 0.09, -28, function (c, X) { X.add(c, X.modes(c, 0.07, 840 + 60 * c.v, [1, 1.7, 2.2], [1, 0.5, 0.3], [0.007, 0.005, 0.003]), 0, 1); puff(X, c, 0, 0.02, 'bp', 1900, 0.9, X.perc(0.0004, 0.004), 0.9); }, { variants: 3 }),
    b_zip: snd('the carriage goes back', 0.36, -28, function (c, X) { X.add(c, X.pops(c, 0.3, 90, { f0: 700, f1: 1500, tau0: 0.001, tau1: 0.003, a0: 0.5, a1: 1 }), 0, 1); puff(X, c, 0, 0.3, 'bp', X.env([0, 700, 0.3, 1500]), 1.4, X.env([0, 0, 0.1, 1, 0.3, 0.3]), 0.4); puff(X, c, 0.3, 0.03, 'lp', 1200, 0.9, X.perc(0.001, 0.008), 1); }, { gate: 0.1 }),
    b_clap: snd('one pair of hands', 0.12, -26, function (c, X) { puff(X, c, 0, 0.08, 'bp', 1050 + 90 * c.v, 1.1, X.perc(0.0008, 0.011), 1); puff(X, c, 0, 0.05, 'lp', 420, 0.8, X.perc(0.001, 0.014), 0.7); }, { variants: 3 }),
    b_ratchet: snd('a stiff joint, one tooth', 0.05, -29, function (c, X) { X.add(c, X.modes(c, 0.04, 480 + 40 * c.v, [1, 2.1], [1, 0.4], [0.006, 0.003]), 0, 1); }, { variants: 2 }),
    b_wah: snd('not this year: two sad notes', 0.8, -33.5, function (c, X) { [[0, 311, 0.24], [0.27, 262, 0.5]].forEach(function (n) { var s = X.tone(c, n[2], 'saw', X.env([0, n[1], n[2], n[1] * 0.95]), { vib: { r: 6, d: 0.015 } }); X.filt(c, s, 'lp', X.env([0, 500, n[2] * 0.4, 1300, n[2], 500]), 1.1); X.amp(c, s, X.env([0, 0, 0.03, 1, n[2] * 0.7, 0.7, n[2], 0])); X.add(c, s, n[0], 1); }); }, { gate: 0.4, poly: 1 }),
    b_reel: snd('a wheel with numbers clicks round', 0.7, -30, function (c, X) { for (var i = 0; i < 16; i++) { var t = 0.03 * i + 0.0009 * i * i; X.add(c, X.modes(c, 0.03, 560, [1, 1.9], [1, 0.4], [0.005, 0.003]), t, 0.8 - i * 0.03); } }, { gate: 0.2, poly: 2 }),
    b_lock: snd('a padlock gives in', 0.2, -26, function (c, X) { X.add(c, X.modes(c, 0.12, 700, [1, 1.62, 2.4], [1, 0.6, 0.3], [0.014, 0.01, 0.006]), 0.02, 1); puff(X, c, 0, 0.03, 'bp', 1500, 1, X.perc(0.0006, 0.005), 0.8); var s = X.tone(c, 0.1, 'sin', 150); X.amp(c, s, X.perc(0.001, 0.018)); X.add(c, s, 0.02, 0.8); }),
    b_like: snd('somebody liked it', 0.2, -30, function (c, X) { pluck(X, c, 0, 660, 0.022, 0.7); pluck(X, c, 0.07, 880, 0.022, 0.8); }),
    b_string: snd('the string runs out, and back', 0.3, -30, function (c, X) { puff(X, c, 0, 0.28, 'bp', X.env([0, 500, 0.14, 1100, 0.28, 600]), 3, X.env([0, 0, 0.05, 1, 0.28, 0]), 1); })
  };

  /* ------------------------------------------------------------ props */
  var skin = function () { var h = K.palette.hand; return h == null ? 0xf6d3b0 : h; }, sleeve = function () { var h = K.palette.sleeve; return h == null ? 0x6f7787 : h; };
  function many(n, f) { var g = B.group(), a = [], i, m; for (i = 0; i < n; i++) { m = f(i); a.push(m); g.add(m); } g.userData = { all: a }; return g; }
  var props = {
    b_mug: function () {                                                                                      // a mug of tea; part.steam, three wisps
      var a = [B.cyl(0.1, 0.12, 0.22, 12, 0xeef1f8, 0, 0, 0, 0, 0, 0, 0xeef1f8), B.cyl(0.105, 0.105, 0.012, 12, 0xa9642c, 0, 0.108, 0), B.cyl(0.123, 0.123, 0.05, 12, 0x3f7fd0, 0, -0.03, 0), B.box(0.06, 0.03, 0.035, 0xdfe4f0, 0.14, 0.06, 0), B.box(0.03, 0.13, 0.035, 0xdfe4f0, 0.175, 0.01, 0), B.box(0.07, 0.03, 0.035, 0xdfe4f0, 0.14, -0.05, 0)], i;
      for (i = 0; i < 12; i++) a.push(B.box(0.064, 0.026, 0.018, 0xffffff, Math.cos(i / 12 * TAU) * 0.115, 0.118, Math.sin(i / 12 * TAU) * 0.115, 0, 90 - i * 30, 0));
      var g = B.group(B.mesh(a)), s = []; for (i = 0; i < 3; i++) { var m = B.mesh([B.box(0.018, 0.05, 0.004, 0x55585f), B.box(0.018, 0.05, 0.004, 0x3c3f46, 0.012, 0.05, 0), B.box(0.018, 0.05, 0.004, 0x26282c, 0, 0.1, 0)], { glow: true }); s.push(m); g.add(m); } g.userData = { steam: s }; return g;
    },
    b_bag: function () { return B.mesh([B.box(0.008, 0.15, 0.008, 0xf4f2ea, 0, -0.075, 0), B.box(0.1, 0.12, 0.02, 0xb98048, 0, -0.2, 0), B.box(0.1, 0.02, 0.024, 0xd9b98a, 0, -0.15, 0), B.box(0.07, 0.07, 0.024, 0x8a5528, 0, -0.215, 0)]); },
    b_pause: function () { var a = B.mesh([B.box(0.05, 0.19, 0.01, 0xf4f2ea, -0.05, 0, 0), B.box(0.05, 0.19, 0.01, 0xf4f2ea, 0.05, 0, 0)]), b = B.mesh(B.flat([-0.07, -0.1, 0.1, 0, -0.07, 0.1], 0.01, 0x9af07a)), g = B.group(a, b); g.userData = { pause: a, play: b }; return g; },
    b_hand: function () { return K.hands(skin(), sleeve(), true); },                                                                                                  // his other hand, for once without paper
    b_pvalue: function () { return B.mesh(card(0.66, 0.18).concat([B.text('P = 0.4', 0.105, 0xb91c1c, 0, 0, 0.009)])); },
    b_violin: function () {
      var w = 0xb0622a, d = 0x8a4720;
      return B.mesh([B.cyl(0.115, 0.115, 0.05, 10, w, 0, -0.14, 0, 90, 0, 0, 0xc87838), B.cyl(0.085, 0.085, 0.05, 10, w, 0, 0.02, 0, 90, 0, 0, 0xc87838), B.box(0.1, 0.12, 0.048, 0xc87838, 0, -0.06, 0), B.box(0.034, 0.3, 0.03, 0x54382c, 0, 0.13, 0.03), B.box(0.05, 0.05, 0.05, d, 0, 0.3, 0.02), B.box(0.09, 0.014, 0.016, 0x54382c, 0, 0.285, 0.02), B.box(0.09, 0.014, 0.016, 0x54382c, 0, 0.312, 0.02), B.box(0.07, 0.014, 0.05, 0xf0e2c0, 0, -0.11, 0.035), B.box(0.05, 0.07, 0.02, 0x54382c, 0, -0.2, 0.035),
        B.box(0.005, 0.4, 0.004, 0xf4f2ea, -0.014, 0.04, 0.058), B.box(0.005, 0.4, 0.004, 0xf4f2ea, 0, 0.04, 0.058), B.box(0.005, 0.4, 0.004, 0xf4f2ea, 0.014, 0.04, 0.058), B.box(0.01, 0.06, 0.004, 0x54382c, -0.055, -0.09, 0.028, 0, 0, 10), B.box(0.01, 0.06, 0.004, 0x54382c, 0.055, -0.09, 0.028, 0, 0, -10)]);
    },
    b_z: function () {                                                                                        // three strokes of light, each grows from its own beginning; then the number
      function bar(l, a, x, y) { var m = B.group(B.mesh([B.box(l, 0.036, 0.004, 0x9ff0c0, l / 2, 0, 0), B.box(l, 0.07, 0.002, 0x1c5a48, l / 2, 0, -0.004)], { glow: true })); m.position.set(x, y, 0); m.rotation.z = a; return m; }
      var a = bar(0.4, 0, -0.2, 0.18), b = bar(Math.sqrt(0.16 + 0.1296), Math.PI + Math.atan2(0.36, 0.4), 0.2, 0.18), c = bar(0.4, 0, -0.2, -0.18), n = B.group(B.mesh(B.text('= 1.96', 0.12, 0xc8f8a0), { glow: true })); n.position.set(0.5, -0.12, 0); var g = B.group(a, b, c, n); g.userData = { s: [a, b, c], n: n }; return g;
    },
    b_notes: function () { return many(8, function (i) { var c = [0xfde725, 0x5ec9a2, 0xf4f2ea, 0xffa070][i % 4]; return B.mesh(i % 2 ? [B.cyl(0.032, 0.032, 0.014, 8, c, 0, 0, 0, 90, 0, 0), B.box(0.012, 0.13, 0.012, c, 0.026, 0.065, 0), B.box(0.05, 0.022, 0.012, c, 0.048, 0.115, 0, 0, 0, -25)] : [B.cyl(0.032, 0.032, 0.014, 8, c, -0.05, 0, 0, 90, 0, 0), B.cyl(0.032, 0.032, 0.014, 8, c, 0.06, 0.012, 0, 90, 0, 0), B.box(0.012, 0.13, 0.012, c, -0.024, 0.065, 0), B.box(0.012, 0.13, 0.012, c, 0.086, 0.077, 0), B.box(0.122, 0.026, 0.012, c, 0.031, 0.136, 0, 0, 0, 6)]); }); },
    b_no: function () { return B.mesh(card(0.3, 0.2, 0xf4f2ea, 0xb91c1c).concat([B.text('NO.', 0.13, 0xc81e1e, 0, -0.005, 0.009)])); },
    b_metronome: function () { return B.mesh([B.flat([-0.27, -0.24, 0.27, -0.24, 0.13, 0.3, -0.13, 0.3], 0.1, 0xa8622e), B.flat([-0.17, -0.13, 0.17, -0.13, 0.095, 0.26, -0.095, 0.26], 0.104, 0xf0dfb8), B.box(0.66, 0.13, 0.14, 0x7a4420, 0, -0.27, 0), B.box(0.1, 0.012, 0.004, 0x7a4420, 0, 0.19, 0.055), B.box(0.13, 0.012, 0.004, 0x7a4420, 0, 0.1, 0.055), B.box(0.16, 0.012, 0.004, 0x7a4420, 0, 0.01, 0.055), B.text('1 / YEAR', 0.085, 0xfff4d8, 0, -0.272, 0.074)]); },
    b_stop: function () { return B.mesh(B.box(0.07, 0.07, 0.03, 0xfde725)); },
    b_list: function () {
      var g = B.group(B.mesh(card(0.88, 0.35).concat([B.text('TEA, CAKE', 0.1, 0x2c3a66, -0.04, 0.075, 0.009), B.text('AND DATA', 0.1, 0x2c3a66, -0.05, -0.075, 0.009)]))), c = B.group(B.mesh([B.box(0.05, 0.05, 0.012, 0xd42020, 0, 0, 0), B.box(0.028, 0.045, 0.012, 0xd42020, 0.004, -0.035, 0, 0, 0, -24)]));
      c.position.set(0.32, 0.04, 0.016); g.add(c); g.userData = { comma: c }; return g;
    },
    b_ribbon: function () {
      function half(d) { var m = B.group(B.mesh([B.box(1.5, 0.09, 0.012, 0xd4243a, d * -0.75, 0, 0), B.box(1.5, 0.018, 0.014, 0xf08090, d * -0.75, 0, 0)])); m.position.x = d * 1.5; return m; }
      var l = half(-1), r = half(1), bow = B.group(B.mesh([B.flat([0, 0, -0.17, -0.08, -0.17, 0.08], 0.03, 0xe83a50), B.flat([0, 0, 0.17, 0.08, 0.17, -0.08], 0.03, 0xe83a50), B.box(0.06, 0.06, 0.05, 0xf08090), B.flat([-0.02, 0, -0.09, -0.17, -0.03, -0.18], 0.012, 0xc01c30, 0, 0, -0.01), B.flat([0.02, 0, 0.03, -0.18, 0.09, -0.17], 0.012, 0xc01c30, 0, 0, -0.01)])); r.add(bow); bow.position.set(-1.33, 0, 0.02);
      var c = [], g = B.group(l, r), i; for (i = 0; i < 14; i++) { var m = B.mesh(B.box(0.055, 0.035, 0.004, [0xfde725, 0x5ec962, 0x58b8f0, 0xf4f2ea, 0xff80b0][i % 5])); c.push(m); g.add(m); } g.userData = { l: l, r: r, bow: bow, c: c }; return g;
    },
    b_signs: function () {                                                                                    // the control and the treated, who is a second knife on a stick
      function sign(s, c) { return [B.box(0.02, 0.14, 0.02, 0x9a7a50, 0, -0.13, -0.02)].concat(card(B.width(s, 0.09) + 0.07, 0.15)).concat([B.text(s, 0.09, c, 0, 0, 0.009)]); }
      var a = B.group(B.mesh(sign('CONTROL', 0x2c3a66))), b = B.group(B.mesh(sign('TREATED', 0xb91c1c)), B.mesh(B.box(0.02, 0.3, 0.02, 0x9a7a50, 0, 0.2, -0.02))), k = B.group(B.mesh(twin())), e = B.group(B.mesh(B.text('P = 0.81', 0.095, 0xfde725))); k.position.set(0, 0.34, 0.02); k.scale.setScalar(0.5); b.add(k); var g = B.group(a, b, e); g.userData = { a: a, b: b, k: k, e: e }; return g;
    },
    b_forest: function () {                                                                                   // four studies, a line at zero, and what they add up to
      var a = card(0.66, 0.62), r = [], i, w = [0.2, 0.13, 0.17, 0.1], x = [-0.06, 0.05, -0.02, 0.03], g; a.push(B.box(0.012, 0.56, 0.004, 0x9aa3b8, 0, 0, 0.009));
      g = B.group(B.mesh(a)); for (i = 0; i < 4; i++) { var m = B.mesh([B.box(w[i] * 2, 0.014, 0.004, 0x2c3a66, x[i], 0, 0), B.box(0.012, 0.045, 0.004, 0x2c3a66, x[i] - w[i], 0, 0), B.box(0.012, 0.045, 0.004, 0x2c3a66, x[i] + w[i], 0, 0), B.box(0.05, 0.05, 0.006, 0x3f7fd0, x[i], 0, 0.002)]); m.position.set(0, 0.235 - i * 0.105, 0.013); r.push(m); g.add(m); }
      var d = B.group(B.mesh(B.flat([-0.13, 0, 0, -0.06, 0.13, 0, 0, 0.06], 0.02, 0xd42020))); d.position.set(0, -0.22, 0.02); g.add(d); g.userData = { r: r, d: d }; return g;
    },
    b_mini: function () { var c = B.group(B.mesh(pale(twin(), 0.5))), b = B.group(B.mesh(pale(twin(), 0.28)), c); c.position.set(0.563, 0.271, 0); c.scale.setScalar(0.5); b.userData = { c: c }; return b; },
    b_phone: function () {
      var g = B.group(B.mesh([B.box(0.34, 0.6, 0.03, 0x39415a), B.box(0.3, 0.52, 0.034, 0xe8f0ff), B.box(0.26, 0.2, 0.036, 0x9ec4f4, 0, 0.13, 0), B.text('FIG. 1', 0.06, 0xffffff, 0, 0.13, 0.02), B.box(0.24, 0.014, 0.036, 0x9aa3b8, -0.01, -0.0, 0), B.box(0.18, 0.014, 0.036, 0x9aa3b8, -0.04, -0.035, 0)].concat(heart(0.1, 0xd42040).map(function (p) { for (var i = 0; i < p.p.length; i += 3) { p.p[i] -= 0.07; p.p[i + 1] -= 0.15; p.p[i + 2] += 0.018; } return p; })))), n = [], h = [], i;
      for (i = 0; i < 3; i++) { var m = B.mesh(B.text(String(i), 0.12, 0x2c3a66, 0.07, -0.15, 0.02)); n.push(m); g.add(m); } for (i = 0; i < 2; i++) { var q = B.group(B.mesh(heart(0.13, 0xf0405c))); h.push(q); g.add(q); } g.userData = { n: n, h: h }; return g;
    },
    b_papers: function () { return many(3, function (i) { var m = B.mesh(card(0.42, 0.5).concat([B.text(['DATA', 'FIG. 1', 'LIES'][i], 0.1, 0x2c3a66, 0, 0.17, 0.009), B.box(0.32, 0.014, 0.004, 0x9aa3b8, 0, 0.08, 0.008), B.box(0.32, 0.014, 0.004, 0x9aa3b8, 0, -0.2, 0.008)])), o = B.mesh([B.text('OK', 0.17, 0x1c9a4a, 0, -0.06, 0.011, 0, 0, 10), B.box(0.27, 0.02, 0.003, 0x1c9a4a, 0.02, 0.055, 0.01, 0, 0, 10), B.box(0.27, 0.02, 0.003, 0x1c9a4a, -0.02, -0.175, 0.01, 0, 0, 10)]), g = B.group(m, o); g.userData = { ok: o }; return g; }); },
    b_pad: function () {                                                                                      // a supplement; its pages turn about the lower edge
      var T = ['SUPPL.', 'FIG. S12', 'FIG. S94', 'N = 3'], g = B.group(), a = [], i; for (i = 0; i < 4; i++) { var q = B.group(B.mesh([B.box(0.56, 0.36, 0.006, i === 3 ? 0xfff0b0 : i % 2 ? 0xe4e8f4 : 0xf4f2ea, 0, 0.18, 0), B.text(T[i], i === 3 ? 0.13 : 0.09, i === 3 ? 0xc81e1e : 0x2c3a66, 0, 0.19, 0.005), B.box(0.44, 0.012, 0.003, 0x9aa3b8, 0, 0.07, 0.004), B.box(0.44, 0.012, 0.003, 0x9aa3b8, 0, 0.31, 0.004)])); q.position.set(0, -0.18, 0.03 - i * 0.012); a.push(q); g.add(q); }
      g.add(B.mesh([B.box(0.58, 0.38, 0.02, 0x4a5a90, 0, 0, -0.025), B.box(0.06, 0.03, 0.05, 0x9aa3b8, -0.16, -0.19, 0), B.box(0.06, 0.03, 0.05, 0x9aa3b8, 0.16, -0.19, 0)])); g.userData = { p: a }; return g;
    },
    b_padlock: function () {
      var b = B.mesh([B.box(0.42, 0.32, 0.1, 0xe0a52c), B.box(0.42, 0.03, 0.104, 0xb87c18, 0, -0.13, 0), B.text('PAY', 0.11, 0x6a4408, -0.06, 0.06, 0.054), B.cyl(0.036, 0.036, 0.006, 10, 0x54382c, 0.12, 0.0, 0.053, 90), B.box(0.022, 0.09, 0.006, 0x54382c, 0.12, -0.045, 0.053)]), s = B.group(B.mesh([B.box(0.045, 0.36, 0.045, 0xb8c2d4, 0, 0.06, 0), B.box(0.045, 0.2, 0.045, 0xb8c2d4, 0.24, 0.14, 0), B.box(0.285, 0.045, 0.045, 0xd4dcea, 0.12, 0.25, 0)]));
      s.position.set(-0.12, 0.13, 0); var r = B.group(B.mesh([B.box(0.36, 0.33, 0.006, 0xf4f2ea, 0, -0.165, 0), B.text('APC', 0.09, 0x2c3a66, 0, -0.12, 0.005), B.text('9500', 0.1, 0xc81e1e, 0, -0.25, 0.005)])); r.position.set(0, -0.14, -0.02); var g = B.group(b, s, r); g.userData = { s: s, r: r }; return g;
    },
    b_cake: function () {                                                                                     // one pie in three parts: ten twelfths, one, one
      function part(a, b, s, fl) { var p = [], i, r = 0.26; for (i = a; i < b; i++) { var c0 = Math.cos(i / 24 * TAU), s0 = Math.sin(i / 24 * TAU), c1 = Math.cos((i + 1) / 24 * TAU), s1 = Math.sin((i + 1) / 24 * TAU); p.push(B.flat([0, 0, c0 * r, s0 * r, c1 * r, s1 * r], 0.09, 0xc8842c, 0, 0, -0.045)); p.push(B.flat([0, 0, c0 * r * 0.88, s0 * r * 0.88, c1 * r * 0.88, s1 * r * 0.88], 0.012, i % 2 ? 0xd43a4a : 0xe04a58, 0, 0, 0.004)); p.push(B.box(0.045, 0.07, 0.03, 0xe8b45c, (c0 + c1) / 2 * r * 0.95, (s0 + s1) / 2 * r * 0.95, 0.008, 0, 0, (i + 0.5) * 15)); }
        var m = B.group(B.mesh(p)), am = (a + b) / 2 / 24 * TAU, f = B.group(B.mesh([B.box(0.012, 0.26, 0.012, 0xf4f2ea, 0, 0.13, 0)].concat(card(fl[0], 0.13).map(function (q) { for (var i = 1; i < q.p.length; i += 3) q.p[i] += 0.27; return q; })).concat([B.text(s, 0.095, fl[1], 0, 0.27, 0.009)]))); f.position.set(Math.cos(am) * r * fl[2], Math.sin(am) * r * fl[2], 0); f.rotation.x = 50 * RAD; m.add(f); m.userData = { f: f }; return m; }
      var A = part(2, 23, 'PROF.', [0.44, 0x2c3a66, 0.35]), C = part(23, 26, 'ME', [0.18, 0xb91c1c, 0.62]), g = B.group(A, C); g.userData = { a: A, c: C }; return g;
    },
    b_fan: { on: 'knife', make: function () { return many(5, function () { return B.group(B.mesh(twin())); }); } },
    b_money: function () { return many(5, function (i) { return B.group(B.mesh([B.box(0.155, 0.25, 0.02, i % 2 ? 0x3f9a68 : 0x4aa876), B.box(0.155, 0.02, 0.024, 0xbfe8c8, 0, 0.105, 0), B.box(0.155, 0.02, 0.024, 0xbfe8c8, 0, -0.105, 0), B.text(i ? '0' : '1', 0.13, 0xf4fff0, 0, 0, 0.013)])); }); },
    b_balloon: function () {                                                                                 // part.b: the balloon with its numbers; what it bursts into; and the tag with what was in it
      var P = [[-0.215, 0.03], [-0.17, 0.105], [-0.09, 0.172], [0.01, 0.2], [0.11, 0.172], [0.18, 0.1], [0.215, 0.0]], a = [], i, c = 0x4f9ce8, L = ['D=0.2', 'D=0.8', 'D=2.5'];
      for (i = 0; i < 6; i++) a.push(B.cyl(P[i][1], P[i + 1][1], P[i + 1][0] - P[i][0], 12, i > 3 ? 0x6fb4f4 : i < 2 ? 0x3f84cc : c, 0, (P[i][0] + P[i + 1][0]) / 2, 0)); a.push(B.flat([-0.03, -0.03, 0.03, -0.03, 0, 0.02], 0.03, 0x3f84cc, 0, -0.225, 0), B.box(0.006, 0.12, 0.006, 0xf4f2ea, 0, -0.3, 0), B.box(0.03, 0.06, 0.01, 0xe8f4ff, -0.09, 0.115, 0.13, 0, 0, -30));
      var d = L.map(function (s) { return B.mesh([B.box(0.3, 0.12, 0.004, 0x2c5a98, 0, 0, 0.2), B.text(s, 0.08, 0xffffff, 0, 0, 0.204)]); }), b = B.group.apply(B, [B.mesh(a)].concat(d)), bits = [], g; for (i = 0; i < 10; i++) bits.push(B.mesh(B.flat([-0.04, -0.02, 0.045, -0.012, 0.0, 0.05], 0.006, i % 2 ? 0x6fb4f4 : c)));
      var tag = B.group(B.mesh(card(0.38, 0.17, 0xf4f2ea, 0xb91c1c).concat([B.text('D=0.1', 0.1, 0xc81e1e, 0, 0, 0.009)]))); g = B.group.apply(B, [b, tag].concat(bits)); g.userData = { b: b, d: d, tag: tag, bits: bits }; return g;
    },
    // a camera, its flash (part.flash), and the picture it gives (part.photo): the knife, small
    b_camera: function () {
      var c = B.mesh([B.box(0.38, 0.23, 0.12, 0xe4e8f4), B.box(0.38, 0.05, 0.124, 0x4fa0a0, 0, -0.03, 0), B.box(0.12, 0.05, 0.1, 0xb8c2d4, 0, 0.135, 0), B.box(0.09, 0.06, 0.02, 0xfff4c0, -0.125, 0.07, 0.06), B.cyl(0.085, 0.085, 0.05, 14, 0x5a6070, 0.02, -0.015, 0.075, 90, 0, 0), B.cyl(0.06, 0.06, 0.05, 14, 0x3a4f8a, 0.02, -0.015, 0.09, 90, 0, 0, 0x5a78c8), B.box(0.02, 0.02, 0.01, 0xffffff, -0.005, 0.01, 0.12), B.cyl(0.02, 0.02, 0.03, 8, 0xd4243a, 0.14, 0.125, 0)]);
      var k = B.group(B.mesh(twin())), f = B.group(B.mesh([0, 45, 90, 135].map(function (a) { return B.flat([-0.34, 0, 0, -0.045, 0.34, 0, 0, 0.045], 0.001, 0xfff8e0, 0, 0, 0, 0, 0, a); }), { glow: true })), ph = B.group(B.mesh([B.box(0.3, 0.34, 0.008, 0xf8f9fc), B.box(0.25, 0.22, 0.01, 0xbcd4f4, 0, 0.035, 0.001), B.box(0.25, 0.05, 0.012, 0xf0c8a0, 0, -0.05, 0.001)]), k), g = B.group(ph, c, f);
      k.scale.set(0.36, 0.36, 0.1); k.position.set(-0.1, 0.015, 0.012); f.position.set(-0.125, 0.07, 0.1); g.userData = { flash: f, photo: ph, k: k }; return g;
    },
    b_scroll: function () {                                                                                  // the references: part.l run upwards, part.s is the sheet, part.r the roll at its lower end
      var n = ['1', '2', '3', '47', '112', '208', '411', '999'], s = B.group(B.mesh(B.box(0.5, 0.52, 0.008, 0xf3ead2, 0, -0.26, 0))), r = B.mesh([B.cyl(0.04, 0.04, 0.54, 10, 0xe0d0a8, 0, 0, 0, 0, 0, 90), B.cyl(0.024, 0.024, 0.64, 8, 0xa8622e, 0, 0, 0, 0, 0, 90)]), t = B.mesh([B.cyl(0.05, 0.05, 0.54, 10, 0xe0d0a8, 0, 0, 0.01, 0, 0, 90), B.cyl(0.028, 0.028, 0.66, 8, 0xa8622e, 0, 0, 0.01, 0, 0, 90)]);
      var l = n.map(function (c, i) { var w = 0.2 + 0.03 * (i * 5 % 4); return B.mesh([B.text(c, 0.052, 0xb91c1c, -0.225 + B.width(c, 0.052) / 2, 0, 0.008), B.box(w, 0.012, 0.003, 0x54607c, -0.06 + w / 2, 0.012, 0.008), B.box(w * 0.7, 0.012, 0.003, 0x9aa3b8, -0.06 + w * 0.35, -0.014, 0.008)]); });
      var g = B.group.apply(B, [s, r, t].concat(l)); g.userData = { s: s, r: r, l: l }; return g;
    },
    b_beach: function () {                                                                                   // sand, a deckchair, a parasol (part.p) and a pair of sunglasses (part.g)
      var a = [B.box(0.86, 0.05, 0.34, 0xf0d890, 0, -0.2, 0), B.box(0.03, 0.03, 0.3, 0xa8622e, -0.2, -0.13, 0), B.box(0.03, 0.03, 0.3, 0xa8622e, 0.16, -0.13, 0), B.box(0.04, 0.12, 0.03, 0xa8622e, -0.18, -0.14, 0.1), B.box(0.04, 0.12, 0.03, 0xa8622e, 0.16, -0.14, 0.1)], i; for (i = 0; i < 4; i++) a.push(B.box(0.12, 0.02, 0.24, i % 2 ? 0xf4f2ea : 0x3f9fd0, -0.23 + i * 0.115, 0.035 - i * 0.04, 0, 0, 0, -19));
      var c = [B.box(0.016, 0.6, 0.016, 0xf4f2ea, 0, -0.3, 0)]; for (i = 0; i < 6; i++) c.push(B.flat([-0.3 + i * 0.1, -0.09, -0.2 + i * 0.1, -0.09, (-0.2 + i * 0.1) * 0.12, 0.06, (-0.3 + i * 0.1) * 0.12, 0.06], 0.03, i % 2 ? 0xf4f2ea : 0xd8404c)); var p = B.group(B.mesh(c)); p.position.set(0.3, 0.37, -0.1); p.rotation.z = 0.12;
      var g = B.mesh([B.box(0.07, 0.055, 0.02, 0x2c3a66, -0.045, 0, 0), B.box(0.07, 0.055, 0.02, 0x2c3a66, 0.045, 0, 0), B.box(0.2, 0.014, 0.022, 0xf0c040, 0, 0.028, 0), B.box(0.02, 0.012, 0.022, 0xffffff, -0.055, 0.01, 0.003), B.box(0.02, 0.012, 0.022, 0xffffff, 0.035, 0.01, 0.003)]), o = B.group(B.mesh(a), p, g); o.userData = { p: p, g: g }; return o;
    },
    b_menu: function () {                                                                                    // cut, copy, paste, in two halves (part.a, part.b); part.h the line that is chosen
      var T = [['CU', 'T'], ['CO', 'PY'], ['PA', 'STE']], h = 0.085, L = [], R = [], i, w, hl = B.mesh([B.box(0.155, 0.13, 0.004, 0x3b6fd4, -0.1275, 0.14, 0.006), B.box(0.265, 0.13, 0.004, 0x3b6fd4, 0.0825, 0.14, 0.006), B.text('CU', h, 0xffffff, -0.058 - B.width('CU', h) / 2, 0.14, 0.013), B.text('T', h, 0xffffff, -0.042 + B.width('T', h) / 2, 0.14, 0.013)]);
      L.push(B.box(0.17, 0.46, 0.012, 0x54607c, -0.135, 0, -0.008), B.box(0.155, 0.44, 0.012, 0xf4f6fc, -0.1275, 0, -0.004)); R.push(B.box(0.28, 0.46, 0.012, 0x54607c, 0.09, 0, -0.008), B.box(0.265, 0.44, 0.012, 0xf4f6fc, 0.0825, 0, -0.004));
      for (i = 0; i < 3; i++) { w = B.width(T[i][0], h); L.push(B.text(T[i][0], h, i ? 0x2c3a66 : 0x16204a, -0.05 - w / 2 - 0.008, 0.14 - i * 0.14, 0.01)); R.push(B.text(T[i][1], h, i ? 0x2c3a66 : 0x16204a, -0.042 + B.width(T[i][1], h) / 2, 0.14 - i * 0.14, 0.01)); }
      var a = B.group(B.mesh(L)), b = B.group(B.mesh(R)), g = B.group(a, b, hl); g.userData = { a: a, b: b, h: hl }; return g;
    },
    b_equals: function () { return many(1, function () { return B.group(B.mesh(twin())); }); },
    // the air round a top: two cones, base to base; and what it is worth
    b_whirl: function () { return B.mesh([B.cyl(0.005, 0.15, 0.3, 18, 0x14362e, 0, 0.16, 0, 0, 0, 0, 0), B.cyl(0.15, 0.045, 0.3, 18, 0x1c3040, 0, 0.46, 0, 0, 0, 0, 0)], { glow: true }); },
    b_if: function () { var a = B.group(B.mesh(card(0.74, 0.22).concat([B.text('IF: 64.8', 0.12, 0x1c9a4a, 0, 0, 0.009)]))), b = B.group(B.mesh(card(0.64, 0.22, 0xf4f2ea, 0xb91c1c).concat([B.text('IF: 0.3', 0.12, 0xc81e1e, 0, 0, 0.009)]))), g = B.group(a, b); g.userData = { a: a, b: b }; return g; },
    b_typewriter: function () {
      var a = [B.box(0.66, 0.12, 0.2, 0x3f8a8a, 0, -0.13, 0.05), B.flat([-0.33, -0.08, 0.33, -0.08, 0.27, 0.06, -0.27, 0.06], 0.14, 0x4fa0a0, 0, 0, 0), B.box(0.2, 0.05, 0.15, 0x2c6060, 0, 0.05, 0)], i, j; for (j = 0; j < 3; j++) for (i = 0; i < 8; i++) a.push(B.box(0.046, 0.032, 0.03, 0xf4f2ea, -0.245 + i * 0.067 + j * 0.012, -0.095 - j * 0.045, 0.155 + j * 0.012));
      var p = [B.box(0.46, 0.4, 0.008, 0xf4f2ea, 0, 0.27, -0.06), B.cyl(0.045, 0.045, 0.64, 10, 0x39415a, 0, 0.09, -0.03, 0, 0, 90), B.cyl(0.055, 0.055, 0.04, 10, 0x9aa3b8, 0.35, 0.09, -0.03, 0, 0, 90), B.box(0.016, 0.15, 0.02, 0xc8d0e0, -0.335, 0.15, 0.0, 0, 0, 20), B.box(0.04, 0.04, 0.03, 0xd4243a, -0.36, 0.225, 0)], c = B.group(B.mesh(p)), L = []; for (i = 0; i < 5; i++) { var m = B.mesh(B.text('SORRY'[i], 0.09, 0x2c3a66, -0.18 + i * 0.09, 0.2, -0.05)); L.push(m); c.add(m); }
      var g = B.group(B.mesh(a), c); g.userData = { c: c, l: L }; return g;
    },
    b_dots: function () { return many(9, function () { return B.mesh(B.box(0.05, 0.05, 0.004, 0xd8f060, 0, 0, 0, 0, 0, 45), { glow: true }); }); },
    b_weights: function () { function w(s, x, y, c, d) { return B.group(B.mesh([B.box(0.008, 0.1, 0.008, 0xf4f2ea, 0, -0.05, 0), B.box(0.05, 0.03, 0.03, 0x9aa3b8, 0, -0.105, 0), B.box(x, y, 0.09, c, 0, -0.12 - y / 2, 0), B.text(s, 0.1, 0xffffff, 0, -0.12 - y / 2, 0.047)])); } var a = w('PI', 0.19, 0.15, 0x4a78c0), b = w('ME', 0.3, 0.24, 0xc0503a), g = B.group(a, b); g.userData = { a: a, b: b }; return g; },
    b_tie: function () {                                                                                      // on a hanger. Three pieces, to be cut from the bottom
      var c = 0xb8283c, d = 0xf0c040, a = [B.box(0.34, 0.022, 0.022, 0xd0a060, -0.15, 0.2, 0, 0, 0, 26), B.box(0.34, 0.022, 0.022, 0xd0a060, 0.15, 0.2, 0, 0, 0, -26), B.box(0.6, 0.02, 0.02, 0xd0a060, 0, 0.13, 0), B.box(0.014, 0.08, 0.014, 0xc8d0e0, 0, 0.31, 0), B.box(0.05, 0.014, 0.014, 0xc8d0e0, 0.02, 0.35, 0), B.flat([-0.045, 0.16, -0.03, 0.08, 0.03, 0.08, 0.045, 0.16], 0.05, 0xd03a50)];
      var s0 = B.mesh(a.concat([B.flat([-0.03, 0.08, -0.05, -0.06, 0.05, -0.06, 0.03, 0.08], 0.02, c), B.flat([-0.046, -0.03, 0.047, 0.02, 0.043, 0.04, -0.043, -0.01], 0.024, d)])), s1 = B.group(B.mesh([B.flat([-0.05, 0.08, -0.068, -0.08, 0.068, -0.08, 0.05, 0.08], 0.02, c), B.flat([-0.063, -0.03, 0.06, 0.03, 0.058, 0.05, -0.06, -0.01], 0.024, d)])), s2 = B.group(B.mesh([B.flat([-0.068, 0.08, -0.084, -0.06, 0, -0.14, 0.084, -0.06, 0.068, 0.08], 0.02, c), B.flat([-0.08, -0.04, 0.074, 0.03, 0.072, 0.05, -0.078, -0.02], 0.024, d)]));
      var g = B.group(s0, s1, s2); g.userData = { p: [s1, s2] }; return g;
    },
    b_trials: function () { return many(2, function () { return B.group(B.mesh(twin())); }); },
    b_pile: function () {                                                                                    // a pile of papers (part.s) under a calendar (part.m: the leaves that fall)
      var a = [], i, m = ['JAN', 'MAY', 'OCT', 'DEC'].map(function (n, i) { return B.mesh([B.box(0.27, 0.25, 0.005, 0xf4f2ea), B.box(0.27, 0.06, 0.007, i === 3 ? 0x3f7fd0 : 0xc81e1e, 0, 0.095, 0), B.text(n, 0.095, 0x2c3a66, 0, -0.03, 0.005)]); }); for (i = 0; i < 7; i++) a.push(B.box(0.7 - 0.02 * (i % 3), 0.03, 0.2, i % 2 ? 0xdfe4f0 : 0xf4f2ea, 0.012 * ((i * 5) % 4 - 1.5), -0.1 + i * 0.033, 0));
      a.push(B.box(0.6, 0.15, 0.008, 0xf8ecc8, 0, 0.0, 0.11), B.text('REVIEW', 0.105, 0xb91c1c, 0, 0, 0.116)); var s = B.group(B.mesh(a)), g = B.group.apply(B, [s].concat(m)); m[3].position.set(0.02, 0.31, 0.03); g.userData = { s: s, m: m }; return g;
    },
    b_line: function () { return B.mesh(B.box(0.01, 1, 0.01, 0xf4f2ea, 0, -0.5, 0)); },
    b_arms: function () { var w = B.width('PLACEBO', 0.095); return B.mesh([B.box(w + 0.14, 0.34, 0.01, 0xb91c1c), B.box(w + 0.12, 0.32, 0.014, 0xf4f2ea), B.text('HEADS:', 0.095, 0x2c3a66, 0, 0.075, 0.009), B.text('PLACEBO', 0.095, 0xc81e1e, 0, -0.07, 0.009), B.text('TAILS:', 0.095, 0x2c3a66, 0, 0.075, -0.009, 0, 180, 0), B.text('PLACEBO', 0.095, 0xc81e1e, 0, -0.07, -0.009, 0, 180, 0)]); },
    b_slots: function () {
      var g = B.group(B.mesh([B.box(0.66, 0.54, 0.12, 0xb8283c), B.box(0.62, 0.13, 0.124, 0xf0c040, 0, 0.185, 0), B.text('GRANTS', 0.095, 0x7c1420, 0, 0.185, 0.065), B.box(0.6, 0.22, 0.124, 0x7c1420, 0, -0.01, 0), B.box(0.17, 0.19, 0.13, 0xf4f2ea, -0.19, -0.01, 0), B.box(0.17, 0.19, 0.13, 0xf4f2ea, 0, -0.01, 0), B.box(0.17, 0.19, 0.13, 0xf4f2ea, 0.19, -0.01, 0), B.box(0.3, 0.06, 0.126, 0x54202a, 0, -0.2, 0)])), l = B.group(B.mesh([B.box(0.03, 0.26, 0.03, 0xc8d0e0, 0, 0.13, 0), B.box(0.08, 0.08, 0.07, 0xf0c040, 0, 0.28, 0)])), d = [], i, j;
      l.position.set(-0.37, -0.02, 0.03); g.add(l); for (i = 0; i < 3; i++) { var r = []; for (j = 0; j < 4; j++) { var m = B.group(B.mesh(B.text('7263'[j], 0.13, j ? 0x2c3a66 : 0xc81e1e))); m.position.set((i - 1) * 0.19, -0.01, 0.07); r.push(m); g.add(m); } d.push(r); } g.userData = { l: l, d: d }; return g;
    }
  };

  /* ------------------------------------------------------------ tricks */
  var HOOK = { hrx: -30, hry: 18, hrz: -4, krx: 180 }, DROPPOSE = { hx: 0.2, hy: 0.22, hz: -0.06, hrx: -30, hry: 24, hrz: -14 }, FREEPOSE = { hx: 0.1, hy: 0.1, hz: 0, hrx: -30, hry: 24, hrz: -14 };
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  var tricks = [
    /* the letters and the keys beside them */
    { key: 'KeyJ', id: 'b_tea', name: 'THE STIRRING COMMITTEE', fit: [0.94, 0.117], out: ['whirl', 2.5], pace: 1.08, dur: 2.9, back: 0.34,                          // stirs, taps the rim, and fishes out the bag
      props: { b_mug: [0, 2.86], b_bag: [1.62, 2.62] },
      rows: [[0.3, mix(HOOK, { hx: -0.1, hy: 0.34 }), 'io'], [2.5, {}]], lanes: [visit('b_mug', { x: 0.44, y: -0.12, z: -0.04, rx: 20 }, 0.3, 2.4, 2.86)],
      ev: [[0.5, 'spoon'], [0.72, 'spoon', { rate: 0.94 }], [0.94, 'spoon'], [1.16, 'spoon', { rate: 0.94 }], [1.4, 'spoon', { rate: 1.3 }], [1.53, 'spoon', { rate: 1.3 }], [1.74, 'pop'], [2.5, 'pop', { rate: 0.7 }]],
      fn: function (p, t, k) {
        var s = k.prop('b_mug').part.steam, i, w = k.u(t, 0.26, 0.44) * (1 - k.u(t, 2.42, 2.6)), a = (t - 0.4) * TAU * 2.27, x = 0.44 + 0.065 * Math.cos(a), y = -0.01 + 0.018 * Math.sin(a), z = 0.02 + 0.05 * Math.sin(a), o;
        for (i = 0; i < 3; i++) { o = (t * 0.8 + i * 0.34) % 1; s[i].position.set((i - 1) * 0.06 + 0.015 * Math.sin(t * 5 + i * 2), 0.14 + o * 0.16, 0); s[i].scale.setScalar(0.6 + 0.6 * Math.sin(Math.PI * o)); s[i].visible = o > 0.05 && o < 0.95; }
        if (t > 1.3) { i = k.u(t, 1.3, 1.38); x = k.lerp(x, 0.36, i); y = k.lerp(y, 0.06, i); z = k.lerp(z, 0.04, i); y += 0.05 * (k.bump(t, 1.4, 1.53) + k.bump(t, 1.53, 1.62)); i = k.u(t, 1.62, 1.86, 'back'); x = k.lerp(x, 0.44, i); y += 0.33 * i - 0.28 * k.u(t, 2.36, 2.54, 'in'); }
        reach(p, k, x, y, z, w);
        o = k.prop('b_bag'); if (t > 1.6) { k.point(k.TIP, V2); o.x = V2.x; o.y = V2.y; o.z = V2.z; o.rz = 24 * Math.exp(-(t - 1.62) * 1.6) * Math.sin((t - 1.62) * 9.5); o.o.position.copy(V2); o.o.rotation.z = o.rz * RAD; }
      } },
    { key: 'KeyK', id: 'b_kfold', name: 'K-FOLD (K = 3)', dur: 2.0,                                            // three throws, each higher than the last, each in its own plane
      rows: [
        [0.12, { hy: -0.1, hx: -0.12, hrx: -44 }, 'out'], [0.2, { pre: 'cup', hy: 0.06 }, 'in'], [0.3, { pre: 'open', hy: 0 }, 'out'], [0.45, { pre: 'fist', hx: -0.04, hrx: -30 }, 'snap'],
        [0.55, { hy: -0.12, hx: 0 }, 'out'], [0.64, { pre: 'cup', hy: 0.08 }, 'in'], [0.76, { pre: 'open', hy: 0 }, 'out'], [0.98, { pre: 'fist', hx: 0.12, hrx: -30 }, 'snap'],
        [1.08, { hy: -0.16, hx: 0.12, hrx: -50 }, 'out'], [1.17, { pre: 'cup', hy: 0.12, hrx: -26 }, 'in'], [1.3, { pre: 'open', hy: 0 }, 'out'], [1.65, { hx: 0.02 }, 'io'], [1.74, { pre: 'fist', hrx: -30, hy: -0.02 }, 'snap']
      ], fly: [[0.18, 0.44, { h: 0.18, turns: 1, axis: 'z' }], [0.62, 0.97, { h: 0.34, turns: -1, axis: 'x' }], [1.15, 1.7, { h: 0.66, turns: 3, axis: 'z', x: -0.05 }]], ev: [[1.76, 'glint']] },
    { key: 'Semicolon', id: 'b_pause', name: 'PAUSE; RESUME', dur: 2.3,                                        // stops in the air, until somebody presses play
      props: { b_pause: [0.52, 1.72] },
      rows: [
        [0.13, { hy: -0.13, hrx: -46 }, 'out'], [0.24, { pre: 'open', hy: 0.12, hrx: -24 }, 'in'], [0.24, { on: 'free', kx: -0.06, ky: 0.62, krz: -40 }], [0.4, { hy: -0.05 }, 'out'], [0.8, {}],
        [0.98, { pre: 'point', hx: 0.26, hy: -0.12, hrx: -34, hry: 10, hrz: -14 }, 'io'], [1.12, { hx: 0.42, hy: -0.24 }, 'out'], [1.2, { hx: 0.5, hy: -0.12 }, 'in'], [1.32, { hy: -0.2 }, 'out'],
        [1.62, { pre: 'open', hx: 0.0, hy: 0.0, hrx: -38, hry: 20 }, 'io'], [1.78, { pre: 'fist', hy: 0, hrx: -30, hry: 24, hrz: -14 }, 'snap']
      ], fly: [[0.24, 0.5, { h: 0.1, turns: 1, axis: 'z', to: 'free', quiet: true }], [1.32, 1.74, { h: 0.12, turns: 1, axis: 'z', quiet: true }]],
      lanes: [[[0, { 'b_pause.x': 0.52, 'b_pause.y': 0.16, 'b_pause.z': 0 }]]],
      ev: [[0.22, 'toss'], [0.5, 'tick'], [1.2, 'pop'], [1.33, 'toss'], [1.75, 'catch'], [1.8, 'glint']],
      fn: function (p, t, k) { var q = k.prop('b_pause'); q.part.pause.visible = t < 1.2; q.part.play.visible = t >= 1.2; q.o.scale.multiplyScalar(1 - 0.25 * k.bump(t, 1.16, 1.3)); } },
    { key: 'Quote', id: 'b_quotes', name: '"SIGNIFICANT"', fit: [0.78, 0.03], out: ['flip', 1.85], dur: 2.3, back: 0.32,                               // both hands, two fingers each
      props: { b_hand: [0, 2.26], b_pvalue: [0, 2.26] },
      rows: [[0.3, { hx: -0.26, hy: 0.08, hrx: -8, hry: 12, hrz: 6, f1: 0, f2: 0, f3: 0.95, f4: 1, th: 0.9, sp: 0.6 }, 'back'], [1.9, {}]],
      lanes: [visit('b_hand', { x: 0.52, y: 0.06, z: -0.02, rx: -8, ry: -8, rz: -6 }, 0.34, 1.9, 2.26), visit('b_pvalue', { x: 0.16, y: -0.14, z: 0.12, rx: -6 }, 0.4, 1.92, 2.26)],
      ev: [[0.3, 'paper'], [0.7, 'tick'], [0.94, 'tick'], [1.36, 'tick', { rate: 0.9 }], [1.6, 'tick', { rate: 0.9 }]],
      fn: function (p, t, k) { var b = k.bump(t, 0.58, 0.82) + k.bump(t, 0.82, 1.06) + k.bump(t, 1.24, 1.48) + k.bump(t, 1.48, 1.72), h = k.prop('b_hand'), f = h.part.f; p.f1 += 0.72 * b; p.f2 += 0.72 * b; p.hy -= 0.035 * b; h.o.position.y -= 0.035 * b; f[0].rotation.x = f[1].rotation.x = 1.25 * b; f[0].rotation.z = -0.1; f[1].rotation.z = 0.06; f[2].rotation.x = f[3].rotation.x = 1.9; f[0].scale.y = f[1].scale.y = 1; f[2].scale.y = f[3].scale.y = 0.55; h.part.th.rotation.x = 1.0; } },
    { key: 'ShiftLeft', id: 'b_paradigm', name: 'PARADIGM SHIFT', dur: 1.75,                                   // the knife stays where it is. The hand goes once round it
      rows: [
        [0.16, { hx: 0.1, hy: 0.1 }, 'out'], [0.22, { on: 'free', pre: 'open' }, 'snap'], [0.26, { on: 'free' }], [0.46, { hx: 0.12, hy: -0.32, hz: 0.1, hrz: -40 }, 'io'], [0.7, { hx: 0.78, hy: -0.12, hz: -0.1, hrz: -30, hry: 150 }, 'io'],
        [0.94, { hx: 0.5, hy: 0.42, hz: -0.42, hrz: 10, hry: 200 }, 'io'], [1.22, { hx: -0.06, hy: 0.2, hz: -0.1, hry: 60, hrz: -10 }, 'io'], [1.34, { hx: 0.1, hy: 0.1, hz: 0, hry: 24, hrz: -14 }, 'in'], [1.4, { on: 'grip', pre: 'fist' }, 'snap']
      ], ev: [[0.2, 'tick'], [0.5, 'whoosh'], [0.9, 'whoosh'], [1.38, 'snap']],
      fn: function (p, t) { if (t >= 0.22 && t < 1.4) heldBy(p, FREEPOSE); } },
    { key: 'IntlBackslash', id: 'b_fiddle', name: 'SECOND FIDDLE', fit: [0.74, 0.003], out: ['toss', 2.35], dur: 2.8, back: 0.34,                       // the smallest violin in the building, for the author in the middle
      props: { b_violin: [0, 2.76] },
      rows: [[0.3, { hx: -0.2, hy: 0.1, hrx: -26, hry: 6, hrz: 4, krx: 180 }, 'io'], [2.3, {}]], lanes: [visit('b_violin', { x: 0.5, y: -0.05, z: -0.12, rz: -12, rx: 0 }, 0.3, 2.42, 2.76)],
      ev: [[0.42, 'b_fiddle', { rate: 1 }], [0.88, 'b_fiddle', { rate: 0.944 }], [1.34, 'b_fiddle', { rate: 0.84 }], [1.8, 'b_fiddle', { rate: 0.75 }], [2.34, 'tick']],
      fn: function (p, t, k) { var w = k.u(t, 0.28, 0.42), x = keyframes([[0.42, 0.46], [0.84, 0.72], [1.3, 0.46], [1.76, 0.72], [2.22, 0.46]], t, 'io', k); reach(p, k, x, -0.2 - 0.012 * k.wave(t, 6), 0.02, w * (1 - k.u(t, 2.22, 2.4))); var o = k.prop('b_violin').o; o.rotation.z += 0.05 * k.wave(t, 1.08) * w; p.hy += 0.22 * k.bump(t, 2.22, 2.5); } },
    { key: 'KeyZ', id: 'b_zscore', name: 'Z-SCORE', dur: 2.0, back: 0.3,                                        // three strokes that stay in the air
      props: { b_z: [0.3, 1.86] },
      rows: [[0.22, { hx: -0.26, hy: 0.1, hrx: -40, hry: 30, hrz: -4, krz: 12 }, 'io'], [1.5, {}]], lanes: [[[0, { 'b_z.x': 0.36, 'b_z.y': 0.06, 'b_z.z': 0 }], [1.5, {}], [1.86, { 'b_z.y': 0.2 }, 'in']]],
      ev: [[0.3, 'whoosh', { rate: 1.5 }], [0.5, 'whoosh', { rate: 1.3 }], [0.74, 'whoosh', { rate: 1.5 }], [1.0, 'ding']],
      fn: function (p, t, k) {
        var q = k.prop('b_z').part, a = k.u(t, 0.32, 0.46, 'out'), b = k.u(t, 0.5, 0.68, 'io'), c = k.u(t, 0.74, 0.88, 'out'), f = 1 - k.u(t, 1.5, 1.82), x = 0.16 + 0.4 * a - 0.4 * b + 0.4 * c, y = 0.24 - 0.36 * b;
        q.s[0].scale.set(Math.max(0.001, a), f + 0.001, 1); q.s[1].scale.set(Math.max(0.001, b), f + 0.001, 1); q.s[2].scale.set(Math.max(0.001, c), f + 0.001, 1); q.n.scale.set(1, Math.max(0.001, k.u(t, 0.98, 1.1, 'back') * f), 1);
        reach(p, k, x, y, 0.02, k.u(t, 0.2, 0.32) * (1 - k.u(t, 0.92, 1.14)));
      } },
    { key: 'KeyC', id: 'b_conduct', name: 'CONDUCTING RESEARCH', out: ['whirl', 2.45], pace: 1.08, dur: 2.9, back: 0.3,                           // four in a bar, two bars, and the cut-off
      props: { b_notes: [0.3, 2.6] },
      rows: [[0.26, { hx: 0.0, hy: -0.02, hrx: -24, hry: 10, hrz: 10, krz: 58, f2: 0.7, f3: 0.6, f4: 0.45, sp: 0.4 }, 'io'], [2.5, {}]],
      ev: [[0.5, 'b_pizz', { rate: 0.75 }], [0.74, 'b_pizz', { rate: 1.26 }], [0.98, 'b_pizz', { rate: 1 }], [1.22, 'b_pizz', { rate: 1.26 }], [1.46, 'b_pizz', { rate: 0.89 }], [1.7, 'b_pizz', { rate: 1.335 }], [1.94, 'b_pizz', { rate: 1.12 }], [2.3, 'b_pizz', { rate: 1.5 }], [2.3, 'b_pizz', { rate: 0.75 }]],
      fn: function (p, t, k) {
        var x = keyframes(BX, t, 'io', k), y = keyframes(BY, t, 'io', k), n = k.prop('b_notes').part.all, i, h, u; p.hx += x; p.hy += y; p.hrz -= x * 90; p.krz -= x * 60 + 10 * y; p.hrx -= 40 * k.bump(t, 2.2, 2.42);
        for (i = 0; i < 8; i++) { h = 0.5 + i * 0.24 + (i === 7 ? 0.12 : 0); u = (t - h) / 0.75; n[i].visible = u > 0 && u < 1; if (n[i].visible) { n[i].position.set(0.36 + (i * 0.37 % 0.5) + 0.03 * Math.sin(t * 9 + i), -0.12 + 0.36 * u, 0.02); n[i].rotation.z = 0.2 * Math.sin(t * 7 + i * 2); n[i].scale.setScalar(1.25 * Math.min(1, u * 7, (1 - u) * 4)); } }
      } },
    { key: 'KeyV', id: 'b_drop', name: 'NO FURTHER QUESTIONS', dur: 3.1, back: 0.24,                           // drops it on purpose. It was on purpose. He looks for it
      rows: [
        [0.26, { hx: 0.2, hy: 0.22, hz: -0.06 }, 'back'], [0.56, {}], [0.57, { on: 'free' }], [0.64, { pre: 'open', sp: 1, hy: 0.28 }, 'snap'],
        [1.3, {}], [1.46, { hrz: 6, hy: 0.24 }, 'io'], [1.62, { hrz: -28 }, 'io'], [1.76, { hrz: -14, pre: 'cup' }, 'io'], [1.94, {}],
        [2.16, { hx: 0.24, hy: -0.95 }, 'in'], [2.2, { on: 'grip', pre: 'fist' }], [2.56, {}], [2.84, { hx: 0.02, hy: 0.04 }, 'out']
      ], ev: [[0.58, 'toss'], [1.02, 'clatter'], [2.24, 'scratch'], [2.4, 'clatter', { gain: 0.4, rate: 1.2 }], [2.84, 'snap']],
      fn: function (p, t, k) { if (t >= 0.57 && t < 2.2) { var u = Math.max(0, t - 0.6); heldBy(p, DROPPOSE); p.ky -= 5.6 * u * u; p.krz -= 260 * u; p.kx += 0.12 * u; } if (t > 2.2 && t < 2.6) p.hx += 0.06 * k.wave(t, 5); } },
    { key: 'KeyN', id: 'b_desk', name: 'DESK REJECTED', dur: 2.35, back: 0.28,                                 // thrown a long way out; it is back at once, with an answer
      props: { b_no: [0.86, 2.3] },
      rows: [
        [0.18, { hx: -0.2, hy: 0.06, hz: 0.12, hrz: 26, hrx: -30 }, 'out'], [0.32, { hx: 0.24, hy: 0.06, hz: -0.16, hrz: -30, pre: 'open', hrx: -50 }, 'in'], [0.32, { on: 'free' }], [0.55, { hx: 0.04, hy: -0.06, hz: 0, hrz: -14, hrx: -34 }, 'io'], [0.95, {}],
        [1.24, { hx: -0.12, hy: 0.04, hrz: -8 }, 'io'], [1.36, { on: 'grip', pre: 'fist', hx: -0.22, hy: 0, hrx: -30 }, 'snap'], [2.0, { hx: -0.16 }, 'io']
      ],
      ev: [[0.3, 'whoosh'], [0.34, 'toss'], [1.02, 'whoosh', { pan: -0.6 }], [1.36, 'catch'], [1.4, 'paper'], [2.02, 'paper']],
      fn: function (p, t, k) {
        if (t >= 0.32 && t < 1.36) { var u = (t - 0.32) / 1.04, a = u * TAU; p.kx = 0.22 - 0.42 * u + 1.5 * Math.sin(a) * (u < 0.5 ? 1 : 0.6); p.ky = 0.14 + 0.35 * Math.sin(Math.PI * u); p.kz = -3.0 * (1 - Math.cos(a)); p.krx = 74 * k.bump(u, -0.25, 1.1); p.krz = 14; p.spin = -7 * u; }
        var o = k.prop('b_no'); if (t > 0.85) { k.point(k.TIP, V2); var f = k.u(t, 1.98, 2.26, 'in'), h = k.u(t, 1.3, 1.46); o.o.position.set(k.lerp(V2.x, 0.36, h * 0.9), k.lerp(V2.y, 0.06, h * 0.9) - 1.1 * f, V2.z + 0.05); o.o.rotation.z = -0.12 + 0.3 * Math.exp(-Math.max(0, t - 1.36) * 5) * Math.sin(Math.max(0, t - 1.36) * 22) - 0.8 * f; }
      } },
    { key: 'KeyM', id: 'b_metronome', name: 'THE PACE OF REVIEW', fit: [0.7, 0.035], dur: 3.4, pace: 1.13, back: 0.3,                          // tick. Tick. ...
      props: { b_metronome: [0, 3.3] },
      rows: [[0.28, { hx: 0.0, hy: 0.04 }, 'io'], [0.36, { on: 'free' }], [0.4, { pre: 'open' }, 'snap'], [0.66, { hx: -0.3, hy: -0.06, hrx: -30, pre: 'cup' }, 'io'], [2.62, {}], [2.72, { pre: 'point', hx: -0.12, hrz: -30, hrx: -30 }, 'io'], [2.8, { hx: -0.02 }, 'in'], [3.0, { on: 'grip', pre: 'fist', hx: 0.02, hy: 0.02, hrx: -30, hrz: -14 }, 'io']],
      lanes: [visit('b_metronome', { x: 0.38, y: -0.07, z: -0.1 }, 0.3, 2.95, 3.3)], ev: [[0.62, 'clack'], [0.98, 'clack', { rate: 0.94 }], [1.5, 'clack', { rate: 0.88 }], [2.3, 'clack', { rate: 0.8 }], [2.8, 'tick'], [3.02, 'snap']],
      fn: function (p, t, k) {
        if (t >= 0.36 && t < 3) { var a = keyframes([[0.4, -4], [0.62, 26, 'in'], [0.98, -26, 'io'], [1.5, 26, 'io'], [2.3, -26, 'io'], [2.62, -23, 'io'], [2.8, -23], [2.98, -8]], t, 'io', k); p.kx = 0.38; p.ky = -0.21; p.kz = 0.0; p.krz = 64.3 - a; p.krx = 0; }
        if (t > 0.75 && t < 2.6) { var c = (t * 1.5) % 1; p.f4 += 0.4 * k.bump(c, 0, 0.35); p.f3 += 0.4 * k.bump(c, 0.14, 0.5); p.f2 += 0.4 * k.bump(c, 0.28, 0.64); p.f1 += 0.4 * k.bump(c, 0.42, 0.8); }
      } },
    { key: 'Comma', id: 'b_oxford', name: 'THE OXFORD COMMA', fit: [0.92, 0.118], out: ['wheel', 1.8, 1.3], dur: 2.4, back: 0.32,                             // one stroke of the pen. Friendships have ended over less
      props: { b_list: [0, 2.36] },
      rows: [[0.32, mix(HOOK, { hx: -0.1, hy: 0.3 }), 'io'], [1.0, {}], [1.24, { hx: -0.42, hy: 0.3, krx: 180 }, 'io'], [1.95, {}]], lanes: [visit('b_list', { x: 0.42, y: -0.12, z: -0.08, rz: -5, rx: -6, s: 0.92 }, 0.3, 1.98, 2.36)],
      ev: [[0.04, 'paper'], [0.56, 'tick'], [0.86, 'scratch'], [0.98, 'pop'], [1.3, 'ding'], [2.0, 'paper']],
      fn: function (p, t, k) { var q = k.prop('b_list'), c = q.part.comma, s = k.u(t, 0.9, 1.16, 'spring'); c.scale.setScalar(Math.max(0.001, s * 1.35)); q.o.rotation.z += 5 * RAD * k.u(t, 1.0, 1.2, 'back'); reach(p, k, keyframes([[0.46, 0.42], [0.74, 0.75], [0.96, 0.74]], t, 'io', k), keyframes([[0.46, 0.2], [0.74, 0.1], [0.88, -0.06, 'in'], [0.97, -0.1], [1.12, 0.14]], t, 'io', k), 0.02, k.u(t, 0.3, 0.46) * (1 - k.u(t, 1.02, 1.24))); } },
    { key: 'Period', id: 'b_fullstop', name: 'FULL STOP.', fit: [0.86, 0.107], dur: 1.8, back: 0.28, props: { b_stop: [0.79, 1.42] },                               // four turns on the way across, and then nothing moves at all
      rows: [[0.16, { pre: 'away', hx: -0.3, hy: 0.12, on: 'ring', spin: -0.1 }, 'out'], [0.78, { hx: 0.28, hy: 0.04, spin: 4.62 }, 'in'], [1.38, {}], [1.42, { spin: [5, 'hold'], on: 'grip' }], [1.5, { pre: 'fist', hrx: -30, hry: 30, hrz: -14, hx: 0.12 }, 'snap']],
      ev: [[0.79, 'clack'], [0.79, 'thud', { gain: 0.6 }], [1.1, 'glint'], [1.44, 'snap']],
      fn: function (p, t, k) { var o = k.prop('b_stop').o; if (t > 0.79 && t < 1.4) { p.spin = 4.62; p.hx = 0.28; p.hy = 0.04; if (t > 0.86) { k.point(k.TIP, V2); o.position.set(V2.x - 0.01, V2.y - 0.07, V2.z); } else o.visible = false; } } },
    { key: 'Slash', id: 'b_ribbon', name: 'OPENING CEREMONY', out: ['whirl', 1.5], dur: 2.1, back: 0.34,                             // the new building. There are no desks in it
      props: { b_ribbon: [0, 2.06] },
      rows: [[0.34, { hx: -0.24, hy: -0.16, hrx: -30, hry: 20, hrz: 0 }, 'io'], [0.44, {}], [1.7, {}]], lanes: [[[0, { 'b_ribbon.x': 0.36, 'b_ribbon.y': -0.8, 'b_ribbon.z': -0.14 }], [0.28, { 'b_ribbon.y': 0.06 }, 'back'], [2.06, {}]]],
      ev: [[0.54, 'slice'], [0.62, 'tear'], [0.72, 'clap'], [1.3, 'clap', { gain: 0.6 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_ribbon').part, f = k.u(t, 0.56, 0.92, 'in'), i, u, a; q.l.rotation.z = -0.62 * f; q.r.rotation.z = 0.62 * f; q.l.position.y = q.r.position.y = -1.0 * k.u(t, 1.0, 1.7, 'in'); q.bow.rotation.z = 0.15 * Math.sin(t * 6);
        for (i = 0; i < 14; i++) { u = (t - 0.58 - i * 0.008) / 1.4; a = i * 2.4; q.c[i].visible = u > 0 && u < 1; q.c[i].position.set(0.1 + (0.12 + 0.3 * (i * 0.618 % 1)) * Math.cos(a) * k.E.out(Math.min(1, u * 1.6)) * 1.3, 0.24 * Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.6) * (0.7 + i * 0.06) - 0.75 * u * u, 0.1); q.c[i].rotation.set(t * 9 + i, t * 7 + i * 2, i); }
        reach(p, k, keyframes([[0.44, 0.2], [0.62, 0.6, 'in'], [0.86, 0.52, 'out']], t, 'io', k), keyframes([[0.44, -0.14], [0.62, 0.32, 'in'], [0.86, 0.26, 'out']], t, 'io', k), 0.02, k.u(t, 0.3, 0.44) * (1 - k.u(t, 1.0, 1.4)));
      } },
    { key: 'ShiftRight', id: 'b_coauthor', name: 'PASSED TO A CO-AUTHOR', dur: 1.95,                            // over to the paper hand and, unread, back
      rows: [[0.16, { hx: -0.14, hy: -0.06, hrz: 14 }, 'out'], [0.28, { hx: 0.1, hy: 0.08, hrz: -26, pre: 'cup' }, 'in'], [0.46, { pre: 'open', hx: 0.06, hy: -0.02, hrz: -24 }, 'out'], [1.0, {}], [1.3, { hx: 0.12, hy: 0.04, hrx: -40 }, 'io'], [1.52, { pre: 'fist', hx: -0.06, hy: 0, hrx: -30, hrz: -14 }, 'snap']],
      fly: [[0.27, 0.74, { h: 0.34, turns: -1, axis: 'z', to: 'right' }], [1.0, 1.47, { h: 0.34, turns: 2, axis: 'z' }]],
      lanes: [[[0.74, {}], [1.0, { spin: 1 }, 'io'], [1.01, { spin: 0 }, 'hold']]], ev: [[0.76, 'paper'], [1.55, 'glint']] },

    /* the modifiers */
    { key: 'ControlLeft', id: 'b_control', name: 'CONTROL GROUP', fit: [0.86, 0.107], out: ['toss', 2.4], pace: 1.06, dur: 3.0, back: 0.3,                          // his own knife does nothing. The one that was treated has the time of its life
      props: { b_signs: [0, 2.96] }, rows: [[0.3, { hx: -0.2, hy: 0.22 }, 'io'], [2.6, {}]], lanes: [visit('b_signs', { x: 0, y: 0, z: 0 }, 0.34, 2.6, 2.96)],
      ev: [[0.36, 'thud', { gain: 0.5 }], [0.7, 'whirr', { pan: 0.3 }], [0.95, 'whirr', { pan: 0.3 }], [1.2, 'whirr', { pan: 0.3 }], [1.45, 'whirr', { pan: 0.3 }], [1.75, 'tick', { pan: 0.3 }], [1.92, 'b_ratchet']],
      fn: function (p, t, k) { var q = k.prop('b_signs').part; q.a.position.set(0.24, -0.2, 0.06); q.b.position.set(0.92, -0.26, 0.02); q.k.rotation.z = -TAU * 6 * k.u(t, 0.5, 1.75, 'io') + 0.4; q.k.position.y = 0.36 + 0.06 * Math.abs(k.wave(t, 2.2)) * k.bump(t, 0.5, 1.8); q.e.position.set(0.5, 0.0, 0.1); q.e.scale.setScalar(Math.max(0.001, k.u(t, 1.9, 2.05, 'back'))); } },
    { key: 'AltLeft', id: 'b_gyro', name: 'ALTERNATIVE HYPOTHESIS', dur: 2.0,                                   // it goes on turning; the hand turns the plane it turns in: disc, rotor, disc
      rows: [[0.16, { pre: 'away', hx: -0.16, hy: 0.12, on: 'ring' }, 'out'], [0.5, {}], [0.86, { hrx: -8, hry: 60, hx: 0.06, hy: -0.12 }, 'io'], [1.0, {}], [1.36, { hrx: -84, hry: 150, hrz: -20, hx: 0.24, hy: 0.1 }, 'io'], [1.62, {}], [1.76, { on: 'grip', pre: 'fist', hrx: -30, hry: 34, hrz: -14, hx: 0.06, hy: 0.02 }, 'out3']],
      lanes: [[[0.14, {}], [0.4, { spin: 0.8 }, 'in'], [1.5, { spin: 6.4 }, 'lin'], [1.66, { spin: 7 }, 'out']]], ev: [[1.66, 'snap']] },
    { key: 'MetaLeft', id: 'b_forest', name: 'META-ANALYSIS', fit: [0.92, 0.091], out: ['over', 1.95], dur: 2.7, back: 0.34,                             // four studies that found nothing find it together
      props: { b_forest: [0, 2.66] }, rows: [[0.3, { hx: -0.3, hy: 0.1, hrx: -30, hry: 16, hrz: -6, krx: 180 }, 'io'], [2.2, {}]], lanes: [visit('b_forest', { x: 0.44, y: -0.06, z: -0.12, ry: -6, s: 0.76 }, 0.32, 2.3, 2.66)],
      ev: [[0.5, 'tick'], [0.72, 'tick'], [0.94, 'tick'], [1.16, 'tick'], [1.52, 'thud'], [1.56, 'boing']],
      fn: function (p, t, k) { var q = k.prop('b_forest').part, i, h; for (i = 0; i < 4; i++) q.r[i].scale.setScalar(Math.max(0.001, k.u(t, 0.48 + i * 0.22, 0.62 + i * 0.22, 'back'))); h = k.u(t, 1.34, 1.52, 'in'); q.d.visible = t > 1.34; q.d.position.y = -0.22 + 0.42 * (1 - h); q.d.scale.setScalar(1.0 + 1.3 * (1 - h)); q.d.rotation.z = t > 1.52 ? 0.35 * Math.exp(-(t - 1.52) * 5) * Math.sin((t - 1.52) * 30) : 0; reach(p, k, 0.24 + 0.03 * k.wave(t, 4.5), keyframes([[0.46, 0.14], [1.16, -0.12, 'lin'], [1.34, -0.06], [1.52, -0.24, 'in'], [1.8, -0.2]], t, 'io', k), 0.02, k.u(t, 0.28, 0.44) * (1 - k.u(t, 1.7, 1.92))); } },
    { key: 'MetaRight', id: 'b_studies', name: 'A STUDY OF STUDIES', dur: 2.75, back: 0.2,                       // one turns. On its tip a smaller one turns. On that one's tip a smaller one. Then all of them, slowly
      props: { b_mini: { t: [0.62, 2.48], on: 'knife', fade: 0 } },
      rows: [[0.16, { pre: 'away', hx: -0.06, hy: 0.06, on: 'ring', ks: 0.8, spin: 0.44 }, 'out'], [0.58, { spin: 1.44 }, 'io'], [1.56, {}], [2.36, { spin: 2.44 }, 'io'], [2.5, { on: 'grip', pre: 'fist', hrx: -30, hry: 34, hrz: -14, hy: 0.02, hx: 0.04, ks: 1, spin: 3 }, 'snap']],
      ev: [[0.58, 'clack'], [0.66, 'pop'], [1.06, 'clack', { rate: 1.2 }], [1.12, 'pop', { rate: 1.4 }], [1.46, 'clack', { rate: 1.4 }], [2.46, 'snap']],
      fn: function (p, t, k) { var o = k.prop('b_mini'), g = 1 - k.u(t, 2.34, 2.47), f = 0.5 * TAU * k.u(t, 1.56, 2.36); o.o.position.copy(k.TIP); o.o.scale.setScalar(0.62 * Math.max(0.001, k.u(t, 0.62, 0.74, 'back') * g)); o.o.rotation.z = -1.2 - TAU * k.u(t, 0.76, 1.06) - 2 * f; o.part.c.rotation.z = -1.2 + TAU * k.u(t, 1.2, 1.46) + 3 * f; o.part.c.scale.setScalar(Math.max(0.001, 0.62 * k.u(t, 1.08, 1.2, 'back'))); } },
    { key: 'AltRight', id: 'b_altmetrics', name: 'ALTMETRIC SCORE: 2', fit: [0.88, 0.113], out: ['flip', 2.0], dur: 2.8, back: 0.34,                    // two likes. One of them is his own. So is the other
      props: { b_phone: [0, 2.76] }, rows: [[0.3, mix(HOOK, { hx: -0.2, hy: 0.24, hrz: -10 }), 'io'], [2.4, {}]], lanes: [visit('b_phone', { x: 0.42, y: -0.03, z: -0.1, rx: -8, rz: -4 }, 0.32, 2.4, 2.76)],
      ev: [[0.74, 'tick'], [0.76, 'b_like'], [1.5, 'tick'], [1.52, 'b_like', { rate: 1.12 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_phone').part, n = t < 0.76 ? 0 : t < 1.52 ? 1 : 2, i, u; for (i = 0; i < 3; i++) { q.n[i].visible = i === n; } q.n[n].position.y = 0.05 * (k.bump(t, 0.76, 0.96) + k.bump(t, 1.52, 1.72));
        for (i = 0; i < 2; i++) { u = (t - 0.76 - i * 0.76) / 0.8; q.h[i].visible = u > 0 && u < 1; q.h[i].position.set(-0.07 + 0.05 * Math.sin(u * 9), -0.12 + 0.5 * u, 0.06); q.h[i].scale.setScalar(Math.max(0.001, Math.min(1, u * 6, (1 - u) * 4) * (1 + 0.5 * u))); }
        var d = k.bump(t, 0.62, 0.9) + k.bump(t, 1.38, 1.66); reach(p, k, k.lerp(0.22, 0.33, d), k.lerp(0.02, -0.17, d), k.lerp(0.14, 0.0, d), k.u(t, 0.28, 0.5) * (1 - k.u(t, 1.75, 1.97)));
      } },
    { key: 'ControlRight', id: 'b_stamp', name: 'QUALITY CONTROL', fit: [0.84, 0.12], out: ['roll', 2.4], pace: 1.08, dur: 2.9, back: 0.3,                         // everything is in order. He has not looked
      props: { b_papers: [0, 2.86] }, rows: [[0.3, { pre: 'fist', hx: 0.06, hy: 0.4, hrx: -30, hry: 70, hrz: -6 }, 'io'], [2.5, {}]], lanes: [[[0, { 'b_papers.x': 0.4, 'b_papers.y': -0.14, 'b_papers.z': -0.06 }]]],
      ev: [[0.12, 'paper'], [0.6, 'b_stamp'], [0.96, 'paper'], [1.36, 'b_stamp'], [1.72, 'paper'], [2.12, 'b_stamp'], [2.5, 'paper']],
      fn: function (p, t, k) {
        var a = k.prop('b_papers').part.all, i, h, d = 0, e, o; for (i = 0; i < 3; i++) { h = 0.6 + i * 0.76; e = k.u(t, h - 0.44, h - 0.2, 'out'); o = k.u(t, h + 0.36, h + 0.6, 'in'); a[i].visible = t > h - 0.44 && t < h + 0.62; a[i].position.set(1.1 * (1 - e) - 0.1 * o, -0.7 * (1 - e) - 1.0 * o - 0.03 * k.bump(t, h, h + 0.12), 0.01 * i); a[i].rotation.set(-28 * RAD, 0, -0.5 * (1 - e) + 0.06 * (i - 1)); a[i].scale.setScalar(0.84); a[i].userData.ok.visible = t >= h; d = Math.max(d, t < h ? k.u(t, h - 0.13, h, 'in') : 1 - k.u(t, h + 0.05, h + 0.24, 'out')); }
        if (t > 0.3 && t < 2.5) { p.hx += 0.3 * d; p.hy -= 0.44 * d; p.hrx -= 50 * d; p.hy += 0.03 * k.bump(t, 0.36, 0.48); }
      } },

    /* the number pad and what is round it */
    { key: 'PageDown', id: 'b_suppl', name: 'SUPPLEMENTARY MATERIAL', out: ['rotor', 2.3, 1.9], pace: 1.04, dur: 3.0, back: 0.34,                     // page after page, to where the number of patients is
      props: { b_pad: [0, 2.96] }, rows: [[0.3, { hx: -0.38, hy: 0.06, hrx: -28, hry: 14, hrz: -2 }, 'io'], [2.4, {}]], lanes: [visit('b_pad', { x: 0.44, y: 0.06, z: -0.12 }, 0.3, 2.6, 2.96)],
      ev: [[0.06, 'thud', { gain: 0.5 }], [0.62, 'paper'], [1.02, 'paper'], [1.42, 'paper'], [1.8, 'ding'], [1.95, 'tick']],
      fn: function (p, t, k) {
        var a = k.prop('b_pad').part.p, i, h, f, d = 0, m = 0; for (i = 0; i < 3; i++) { h = 0.56 + i * 0.4; a[i].rotation.x = (176 - i * 3) * RAD * k.u(t, h, h + 0.3, 'io'); a[i].position.z = 0.03 - i * 0.012; f = Math.max(0, t - h - 0.26); a[i].position.y = -0.18 - 5 * f * f; a[i].position.x = (i - 1) * 0.5 * f; a[i].rotation.z = (1 - i || 0.6) * 1.5 * f; a[i].visible = f < 0.55; d = Math.max(d, k.bump(t, h - 0.14, h + 0.26)); } m = k.u(t, 1.7, 1.86, 'back'); a[3].scale.setScalar(1 + 0.06 * k.bump(t, 1.76, 2.0));
        reach(p, k, 0.24 + 0.02 * d, 0.02 + 0.22 * d, 0.0, k.u(t, 0.28, 0.44) * (1 - k.u(t, 1.6, 1.84)));
      } },
    { key: 'NumLock', id: 'b_openaccess', name: 'OPEN ACCESS', fit: [0.72, 0.055], out: ['whirl', 2.2, 1.5], dur: 2.8, back: 0.34,                            // it opens. There is a bill in it
      props: { b_padlock: [0, 2.76] }, rows: [[0.32, { hx: -0.4, hy: 0.2, hrx: -30, hry: 14, hrz: -6, krx: 180 }, 'io'], [2.4, {}]], lanes: [visit('b_padlock', { x: 0.42, y: 0.02, z: -0.14 }, 0.3, 2.42, 2.76)],
      ev: [[0.5, 'tick'], [0.66, 'b_ratchet'], [0.8, 'b_ratchet'], [0.94, 'b_ratchet', { rate: 1.1 }], [1.1, 'b_lock'], [1.48, 'paper'], [1.8, 'b_wah']],
      fn: function (p, t, k) {
        var o = k.prop('b_padlock'), q = o.part, u = k.u(t, 1.08, 1.24, 'back'), r = k.u(t, 1.46, 1.72, 'back'); q.s.position.y = 0.13 + 0.09 * u; q.s.rotation.y = 2.4 * k.u(t, 1.14, 1.4); q.r.visible = r > 0.001; q.r.scale.y = Math.max(0.001, r); o.o.rotation.z = 0.05 * k.wave(t, 7.2) * k.bump(t, 0.52, 1.08); o.o.position.y += 0.03 * k.bump(t, 1.08, 1.24);
        p.krz += 9 * k.wave(t, 7.2) * k.bump(t, 0.52, 1.08); reach(p, k, 0.54, keyframes([[0.44, 0.16], [0.52, 0.0], [1.1, 0.0], [1.3, 0.26]], t, 'io', k), keyframes([[0.44, 0.1], [0.52, -0.06], [1.1, -0.06], [1.2, 0.1]], t, 'io', k), k.u(t, 0.3, 0.44) * (1 - k.u(t, 1.16, 1.42)));
      } },
    { key: 'NumpadDivide', id: 'b_credit', name: 'DIVISION OF CREDIT', fit: [0.78, 0.073], out: ['toss', 2.2, 1.45], dur: 2.8, back: 0.34,                     // two cuts
      props: { b_cake: [0, 2.76] }, rows: [[0.3, mix(HOOK, { hx: -0.4, hy: 0.3 }), 'io'], [2.4, {}]], lanes: [visit('b_cake', { x: 0.46, y: -0.14, z: -0.12, rx: -50, s: 0.86 }, 0.3, 2.4, 2.76)],
      ev: [[0.6, 'slice'], [0.98, 'slice'], [1.3, 'pop'], [1.46, 'pop', { rate: 1.5, gain: 0.6 }], [1.75, 'boing']],
      fn: function (p, t, k) {
        var q = k.prop('b_cake').part, s = k.u(t, 1.1, 1.36, 'out'), f; q.a.position.set(-0.045 * s, 0.0, 0); q.c.position.set(0.13 * s, 0.0, 0); f = k.u(t, 1.26, 1.44, 'back'); q.a.userData.f.scale.setScalar(Math.max(0.001, f)); f = k.u(t, 1.44, 1.6, 'back'); q.c.userData.f.scale.setScalar(Math.max(0.001, f)); q.c.rotation.z = 0.12 * Math.exp(-Math.max(0, t - 1.75) * 5) * Math.sin(Math.max(0, t - 1.75) * 30);
        reach(p, k, keyframes([[0.44, 0.44], [0.62, 0.66], [0.8, 0.44], [1.0, 0.66]], t, 'io', k), keyframes([[0.44, 0.06], [0.52, -0.1], [0.62, -0.24], [0.8, 0.1], [0.88, -0.1], [1.0, -0.14], [1.2, 0.2]], t, 'io', k), 0.02, k.u(t, 0.28, 0.44) * (1 - k.u(t, 1.06, 1.34)));
      } },
    { key: 'NumpadMultiply', id: 'b_multiple', name: 'MULTIPLE TESTING', dur: 2.1,                              // one knife, six knives, one knife
      props: { b_fan: { t: [0.24, 1.7], on: 'knife', fade: 0 } },
      rows: [[0.18, { pre: 'away', hx: 0.02, hy: 0.06, on: 'ring', ks: 0.84 }, 'out'], [0.62, {}], [1.42, { spin: 2 }, 'io'], [1.72, {}], [1.8, { on: 'grip', pre: 'fist', hrx: -30, hry: 34, hrz: -14, hy: 0.02, ks: 1 }, 'snap']],
      ev: [[0.28, 'tick'], [0.34, 'tick', { rate: 1.06 }], [0.4, 'tick', { rate: 1.12 }], [0.46, 'tick', { rate: 1.19 }], [0.52, 'tick', { rate: 1.26 }], [1.5, 'whoosh', { rate: 1.6 }], [1.72, 'snap']],
      fn: function (p, t, k) { var a = k.prop('b_fan').part.all, i; for (i = 0; i < 5; i++) { a[i].rotation.z = (i + 1) / 6 * TAU * k.u(t, 0.26, 0.6, 'back') + (TAU - (i + 1) / 6 * TAU) * k.u(t, 1.42, 1.68, 'in'); a[i].position.z = -0.012 * (i + 1); } } },
    { key: 'NumpadSubtract', id: 'b_budget', name: 'BUDGET CUTS', fit: [1.0, 0.098], out: ['wheel', 2.2], dur: 2.9, back: 0.34,                          // the zeros, one after the other
      props: { b_money: [0, 2.86] }, rows: [[0.3, mix(HOOK, { hx: -0.37, hy: 0.2, hs: 0.94 }), 'io'], [2.5, {}]], lanes: [visit('b_money', { x: 0.44, y: -0.06, z: 0.14, rx: -6, s: 0.76 }, 0.3, 2.5, 2.86)],
      ev: [[0.54, 'slice'], [0.88, 'slice'], [1.22, 'slice'], [1.56, 'slice'], [2.06, 'tick']],
      fn: function (p, t, k) {
        var a = k.prop('b_money').part.all, i, h, u, d = 0, x = 0.44 + 1.5 * 0.119; for (i = 0; i < 5; i++) { h = 0.54 + (4 - i) * 0.34; u = i ? Math.max(0, t - h) : 0; a[i].position.set((i - 2) * 0.157 + 0.5 * u, 0.5 * u - 4.2 * u * u, 0.06 * Math.min(1, u * 9)); a[i].rotation.z = -5 * u; a[i].visible = u < 0.7; if (i) d = Math.max(d, t < h ? k.u(t, h - 0.1, h, 'in') : 1 - k.u(t, h + 0.03, h + 0.16, 'out')); }
        a[0].rotation.z = 0.22 * k.bump(t, 1.95, 2.2) * Math.sin(t * 40); x -= 0.119 * keyframes([[0.56, 0], [0.78, 1], [0.9, 1], [1.12, 2], [1.24, 2], [1.46, 3]], t, 'io', k); reach(p, k, x, k.lerp(0.14, -0.18, d), 0.18, k.u(t, 0.28, 0.42) * (1 - k.u(t, 1.76, 2.0)));
      } },
    { key: 'NumpadAdd', id: 'b_inflated', name: 'INFLATED EFFECT SIZE', fit: [0.8, 0], out: ['flip', 2.1], dur: 2.8, back: 0.32,                    // three good breaths, and what is left when somebody looks at it closely
      props: { b_balloon: { t: [0.1, 2.76], fade: 0 } },
      rows: [[0.3, { hx: -0.3, hy: -0.02, hrz: -4 }, 'io'], [2.4, {}]],
      lanes: [[[0, { 'b_balloon.x': 0.5, 'b_balloon.y': 0.04, 'b_balloon.z': -0.1 }]]],
      ev: [[0.24, 'b_puff'], [0.6, 'b_puff', { rate: 1.12 }], [0.96, 'b_puff', { rate: 1.25 }], [1.56, 'pop', { rate: 0.7 }], [1.56, 'clack'], [1.7, 'paper'], [2.4, 'paper', { gain: 0.6 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_balloon').part, a = [0.24, 0.6, 0.96], i, n = 0, s = 0.3, b = 0, u; for (i = 0; i < 3; i++) { s += [0.24, 0.22, 0.24][i] * k.u(t, a[i], a[i] + 0.26, 'back'); b += k.bump(t, a[i], a[i] + 0.3); if (t > a[i] + 0.12) n = i; }
        s *= k.u(t, 0.1, 0.24); p.hy -= 0.05 * b; p.hrx += 10 * b;                                             // the hand pumps
        q.b.visible = t < 1.56; if (q.b.visible) { q.b.scale.set(s * (1 - 0.06 * b), s * (1 + 0.05 * b), s); q.b.position.y = 0.05 + 0.015 * k.wave(t, 1.1); q.b.rotation.z = 0.05 * k.wave(t, 0.9); } for (i = 0; i < 3; i++) q.d[i].visible = i === n;
        for (i = 0; i < 10; i++) { u = t - 1.56; q.bits[i].visible = u >= 0 && u < 0.7; if (q.bits[i].visible) { var c = i / 10 * TAU, v = 1.5 + 0.5 * (i % 3); q.bits[i].position.set(Math.cos(c) * (0.14 + v * 0.2 * (1 - Math.exp(-6 * u))), 0.05 + Math.sin(c) * (0.14 + v * 0.2 * (1 - Math.exp(-6 * u))) - 1.9 * u * u, 0.05); q.bits[i].rotation.z = c + u * 9; q.bits[i].scale.setScalar(1 - 0.8 * u / 0.7); } }
        q.tag.visible = t >= 1.56; if (q.tag.visible) { u = t - 1.56; q.tag.position.y = 0.05 - 0.2 * k.u(t, 1.6, 1.86, 'bounce') - 1.1 * k.u(t, 2.42, 2.76, 'in'); q.tag.rotation.z = 0.3 * Math.exp(-4 * u) * Math.sin(u * 16); q.tag.scale.setScalar(0.3 + 0.7 * k.u(t, 1.56, 1.7, 'back')); }
        reach(p, k, keyframes([[1.3, 0.12], [1.55, 0.3, 'in'], [1.8, 0.16]], t, 'io', k), 0.1, 0.06, k.u(t, 1.2, 1.4) * (1 - k.u(t, 1.75, 2.1)));
      } },
    { key: 'NumpadEnter', id: 'b_carriage', name: 'CARRIAGE RETURN', fit: [0.78, 0.075], out: ['over', 2.35], pace: 1.05, dur: 3.0, back: 0.34,                       // Dear reviewer
      props: { b_typewriter: [0, 2.96] }, rows: [[0.3, mix(HOOK, { hx: -0.4, hy: 0.24 }), 'io'], [2.5, {}]], lanes: [visit('b_typewriter', { x: 0.44, y: -0.19, z: -0.14, rx: 0, s: 0.78 }, 0.3, 2.6, 2.96)],
      ev: [[0.54, 'b_type'], [0.7, 'b_type'], [0.86, 'b_type'], [1.02, 'b_type'], [1.18, 'b_type'], [1.32, 'ding'], [1.72, 'b_zip'], [2.02, 'b_lock', { gain: 0.6 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_typewriter').part, i, h, d = 0, x = 0, n = 0; for (i = 0; i < 5; i++) { h = 0.54 + i * 0.16; q.l[i].visible = t >= h; x += k.u(t, h, h + 0.05, 'out'); if (t > h + 0.08) n = i + 1; d = Math.max(d, k.bump(t, h - 0.08, h + 0.08)); }
        q.c.position.x = 0.16 - 0.08 * x + 0.24 * k.u(t, 1.72, 2.0, 'in'); n = Math.min(4, n);
        var kx = 0.34 + 0.24 * ((n * 0.618) % 1), w = k.u(t, 1.36, 1.6); kx = k.lerp(kx, 0.0 + 0.2 * k.u(t, 1.72, 2.0, 'in'), w); reach(p, k, kx, k.lerp(-0.18 - 0.09 * d, 0.0, w) + 0.12 * k.bump(t, 1.36, 1.66), 0.1, k.u(t, 0.3, 0.46) * (1 - k.u(t, 2.04, 2.3)));
      } },
    { key: 'NumpadDecimal', id: 'b_discrete', name: 'DISCRETE DATA', dur: 1.95,                                  // eight values, nothing in between; then back over all of them
      props: { b_dots: [0.2, 1.8] },
      rows: [[0.18, { pre: 'away', hx: 0.02, hy: 0.06, on: 'ring', spin: 0, ks: 0.84 }, 'out'], [1.7, {}], [1.82, { on: 'grip', pre: 'fist', hrx: -30, hry: 34, hrz: -14, hy: 0.02, ks: 1 }, 'out3']],
      ev: [[0.24, 'tick'], [0.36, 'tick', { rate: 1.06 }], [0.48, 'tick', { rate: 1.12 }], [0.6, 'tick', { rate: 1.19 }], [0.72, 'tick', { rate: 1.26 }], [0.84, 'tick', { rate: 1.33 }], [0.96, 'tick', { rate: 1.41 }], [1.08, 'tick', { rate: 1.5 }], [1.36, 'whoosh', { rate: 1.6 }], [1.72, 'snap']], quiet: true,
      fn: function (p, t, k) {
        var n = k.clamp(Math.floor((t - 0.24) / 0.12), 0, 8), i, a = k.prop('b_dots').part.all, f = k.clamp((t - 0.24 - n * 0.12) / 0.05, 0, 1); if (t < 1.7) p.spin = t < 0.24 ? 0 : t < 1.3 ? (n >= 8 ? 1 : (n + k.E.out(f)) / 8 - 0) : 1 - 2 * k.u(t, 1.34, 1.66, 'io');
        k.point(V.copy(k.TIP).multiplyScalar(0.84), V2); for (i = 0; i < 9; i++) { if (t > 0.24 + i * 0.12 + 0.06 && t < 0.24 + (i + 1) * 0.12 && i < 8) { a[i].position.copy(V2); } a[i].visible = i < 8 && t > 0.24 + i * 0.12 + 0.07 && t < 1.42 + (7 - i) * 0.03; a[i].scale.setScalar(1 + 1.2 * k.bump(t, 0.24 + i * 0.12 + 0.02, 0.24 + i * 0.12 + 0.24)); }
      } },
    { key: 'Equal', id: 'b_equal', name: 'EQUAL CONTRIBUTION', fit: [0.86, 0.107], dur: 2.7, back: 0.26,                       // these authors contributed equally
      props: { b_weights: [0.3, 2.1] },
      rows: [[0.24, { pre: 'up', hx: 0.16, hy: -0.16, hry: 8, on: 'tip', pv: 0.5, krz: -26, ky: 0.1, kz: 0.04 }, 'io'], [1.7, {}], [2.02, { hy: -0.3 }, 'io'], [2.12, { on: 'grip', pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.04, hy: -0.06 }, 'snap'], [2.4, { hx: 0, hy: 0 }, 'io']],
      ev: [[0.42, 'tick'], [0.86, 'tick', { rate: 0.8 }], [1.02, 'boing'], [1.72, 'slide', { rate: 1.7, gain: 0.6 }], [2.14, 'snap'], [2.2, 'thud']],
      fn: function (p, t, k) {
        var q = k.prop('b_weights').part, f = k.u(t, 1.66, 2.0, 'in'); if (t > 0.24 && t < 2.12) { p.krz = -26 + 4 * k.wave(t, 1.9) * k.bump(t, 0.24, 0.9) - 26 * k.u(t, 0.9, 1.5, 'spring') - 50 * f; p.kx += 0.12 * f; p.ky += -0.2 * f; }
        k.point(O3, V2); q.a.position.copy(V2); q.a.position.y -= 1.1 * f; k.point(k.TIP, V2); q.b.position.copy(V2); q.b.position.y -= 1.3 * f; q.a.rotation.z = 0.12 * k.wave(t, 1.6); q.b.rotation.z = -0.1 * k.wave(t, 1.3); q.a.scale.setScalar(Math.max(0.001, k.u(t, 0.34, 0.48, 'back'))); q.b.scale.setScalar(Math.max(0.001, k.u(t, 0.78, 0.92, 'back')));
      } },
    { key: 'Numpad0', id: 'b_top', name: 'TOP JOURNAL', dur: 2.95, back: 0.24,                                   // a top on the palm, on its tip. While it turns it is worth 64.8
      props: { b_whirl: { t: [0.24, 2.1], fade: 0.1 }, b_if: [0.4, 2.8] }, lanes: [[[0.4, { 'b_if.x': 0.66, 'b_if.y': 0.06, 'b_if.z': -0.08, 'b_if.s': 0.2 }], [0.62, { 'b_if.s': 1 }, 'back'], [2.56, {}], [2.8, { 'b_if.y': -0.6, 'b_if.s': 0.4 }, 'in']]],
      rows: [[0.2, { pre: 'tray', hx: 0.0, hy: -0.18, hz: 0 }, 'io'], [0.22, { on: 'palm', pv: 1, ky: 0.02 }], [2.06, {}], [2.16, { f1: 0.4, f2: 0.4, f3: 0.4, f4: 0.4, th: 0.5 }, 'snap'], [2.44, {}], [2.62, { pre: 'open', hrx: -30, hry: 24, hrz: -14, hx: 0.04, hy: -0.04 }, 'io'], [2.7, { pre: 'fist' }, 'snap']], fly: [[2.44, 2.7, { h: 0.2, turns: 1, axis: 'z' }]],
      ev: [[0.2, 'toss'], [0.3, 'whirr'], [0.42, 'whirr', { rate: 1.2 }], [0.54, 'whirr', { rate: 1.3 }], [0.68, 'whirr', { rate: 1.2 }], [0.84, 'whirr', { rate: 1.1 }], [1.02, 'whirr'], [1.24, 'whirr', { rate: 0.9 }], [1.5, 'whirr', { rate: 0.8 }], [2.08, 'clack'], [2.12, 'b_reel', { rate: 1.3 }], [2.3, 'b_wah', { gain: 0.8 }]], quiet: true,
      fn: function (p, t, k) {
        var q = k.prop('b_if').part; q.a.visible = t < 2.12; q.b.visible = !q.a.visible; q.b.rotation.z = -0.16 * k.u(t, 2.14, 2.34, 'back'); q.a.position.y = 0.012 * k.wave(t, 9) * k.u(t, 1.5, 2.1);
        if (t < 0.22 || t >= 2.45) return; var u = k.clamp((t - 0.22) / 1.84, 0, 1), th = -TAU * 7.5 * (1 - (1 - u) * (1 - u)), w = (4 + 9 * k.u(t, 1.2, 1.7) + 66 * k.u(t, 1.72, 2.08, 'in')) * RAD, pr = Math.min(t * 7, 10.996), o = k.prop('b_whirl').o; p.pv = 1;
        Q.setFromAxisAngle(V2.set(Math.cos(pr), 0, Math.sin(pr)), w); o.quaternion.copy(Q); k.point(k.TIP, V2); o.position.copy(V2); Q.multiply(Q2.setFromAxisAngle(AY, th)); Q.multiply(Q2.setFromAxisAngle(AZ, -UP * RAD)); turn(p, Q); p.hx -= 0.02 * Math.sin(pr) * Math.min(w, 0.3) * 4;
        var s = k.u(t, 0.24, 0.5) * (1 - k.u(t, 1.3, 1.9)); o.scale.set(Math.max(0.001, s), 1, Math.max(0.001, s)); if (s < 0.02) o.visible = false;
      } },
    { key: 'NumpadEqual', id: 'b_equivalence', name: 'EQUIVALENCE TRIAL', dur: 2.95, back: 0.24, bare: true,     // thrown up, it is two. They do the same. Which one was it? This one. Or that one
      props: { b_equals: { t: [0.5, 2.8], fade: 0 } },
      rows: [[0.12, { hy: -0.1, hrz: -4 }, 'out'], [0.2, { pre: 'open', hy: 0.08, hrz: -24 }, 'in'], [0.22, { on: 'free' }], [0.5, { hx: -0.22, hy: -0.14, hrz: -8 }, 'io'], [1.24, {}], [1.42, { pre: 'point', hx: -0.26, hy: 0.16, hrx: -30, hry: 40, hrz: -50 }, 'back'], [1.62, {}], [1.76, { hy: -0.12 }, 'back'], [1.94, {}], [2.04, { hy: 0.14 }, 'back'], [2.16, {}], [2.34, { pre: 'open', hx: 0.0, hy: -0.12, hrx: -30, hry: 24, hrz: -14 }, 'io'], [2.4, { on: 'grip' }], [2.48, { pre: 'fist', hrx: -30, hy: -0.08 }, 'snap']],
      ev: [[0.2, 'toss'], [0.58, 'pop'], [0.72, 'whoosh', { rate: 1.3 }], [0.96, 'whoosh', { rate: 1.5 }], [1.42, 'tick'], [1.76, 'tick', { rate: 0.8 }], [2.04, 'tick'], [2.4, 'snap'], [2.72, 'clatter', { gain: 0.6 }]], quiet: true,
      fn: function (p, t, k) {
        var m = k.prop('b_equals').part.all[0]; m.visible = t > 0.56; if (t < 0.22) return; var s = k.u(t, 0.22, 0.56, 'out'), d = 0.2 * k.u(t, 0.56, 0.72, 'back'), r = -TAU * 2 * k.u(t, 0.68, 1.22), x = k.lerp(0.22, 0.26, s), y = k.lerp(0.08, 0.2, s), e = 0.24 * (1 - s) - 0.1 * s, c = Math.cos(r + e), n = Math.sin(r + e), f = Math.max(0, t - 2.4);
        d += 0.0; x -= 0.28 * 0.9 * c - 0.063 * n; y -= 0.28 * 0.9 * n + 0.063 * c; if (t < 2.4) { p.kx = x; p.ky = y - d + 0.012 * k.wave(t, 1.3); p.kz = 0.02; p.krz = (r + e) / RAD; p.ks = k.lerp(1, 0.9, s); } else p.ks = k.lerp(0.9, 1, k.u(t, 2.4, 2.6));
        m.position.set(x + 0.2 * f, y + d + 0.012 * k.wave(t, 1.3) + 0.5 * f - 5 * f * f, 0.02); m.rotation.z = r + e - 5 * f; m.scale.setScalar(k.lerp(1, 0.9, s));
      } },
    { key: 'Numpad1', id: 'b_tie', name: 'BUSINESS CASUAL', fit: [0.74, 0.07], out: ['roll', 1.95], dur: 2.7, back: 0.34,                                // the tie gets less formal with every cut
      props: { b_tie: [0, 2.66] }, rows: [[0.3, mix(HOOK, { hx: -0.32, hy: 0.24 }), 'io'], [2.3, {}]], lanes: [visit('b_tie', { x: 0.4, y: -0.02, z: -0.12 }, 0.3, 2.3, 2.66)],
      ev: [[0.66, 'slice'], [1.22, 'slice'], [1.6, 'tick'], [1.75, 'ding']],
      fn: function (p, t, k) {
        var o = k.prop('b_tie'), q = o.part.p, i, h, u, s = 0.05 * Math.exp(-Math.max(0, t - 0.66) * 2) * Math.sin(Math.max(0, t - 0.66) * 16) + 0.06 * (t > 1.22 ? Math.exp(-(t - 1.22) * 2) * Math.sin((t - 1.22) * 16) : 0); o.o.rotation.z = s;
        for (i = 0; i < 2; i++) { h = i ? 0.66 : 1.22; u = Math.max(0, t - h); q[i].position.set(0.25 * u, -0.14 - 0.16 * i - 3.4 * u * u, 0.02); q[i].rotation.z = -2.2 * u; q[i].visible = u < 0.7; }
        var a = k.u(t, 0.54, 0.76), b = k.u(t, 1.1, 1.32), y = keyframes([[0.44, -0.2], [0.54, -0.18], [0.76, -0.26], [1.04, -0.04], [1.32, -0.1], [1.5, 0.08]], t, 'io', k); reach(p, k, 0.22 + 0.36 * a - 0.36 * k.u(t, 0.8, 1.02) + 0.36 * b, y, 0.02, k.u(t, 0.3, 0.44) * (1 - k.u(t, 1.36, 1.6)));
      } },
    { key: 'Numpad2', id: 'b_reviewer2', name: 'CONSTRUCTIVE FEEDBACK', dur: 2.6, back: 0.28,                    // it begins so well
      rows: [[0.12, { hy: -0.1 }, 'out'], [0.36, { pre: 'thumb', hx: 0.1, hy: 0.26, hz: 0.06, hs: 1.22, hrx: -10, hry: -6, hrz: -84, th: -0.4, on: 'free' }, 'back'], [0.96, {}], [1.5, { hry: 176, hrz: -66, hx: 0.02, hy: 0.4 }, 'lin'], [1.58, { hy: 0.28 }, 'in'], [1.7, { hy: 0.36 }, 'out'], [2.06, {}], [2.3, { on: 'grip', pre: 'fist', hs: 1, hz: 0, hrx: -30, hry: 34, hrz: -14, hx: 0.02, hy: 0 }, 'io']],
      ev: [[0.36, 'pop'], [0.4, 'ding', { gain: 0.6 }], [0.98, 'b_ratchet'], [1.07, 'b_ratchet'], [1.16, 'b_ratchet'], [1.25, 'b_ratchet'], [1.34, 'b_ratchet'], [1.43, 'b_ratchet'], [1.58, 'thud'], [1.66, 'b_wah', { gain: 0.8 }]], quiet: true,
      fn: function (p, t, k) {                                                                               // the knife hangs from the little finger, whichever way that is
        if (t < 0.36 || t >= 2.3) return; EU.set(p.hrx * RAD, p.hry * RAD, p.hrz * RAD, 'ZXY'); V.set(0.085, k.lerp(0.13, 0.2, k.u(t, 1.0, 1.4)), 0.06).multiplyScalar(p.hs).applyQuaternion(Q.setFromEuler(EU)); p.kx = p.hx + V.x; p.ky = p.hy + V.y; p.kz = p.hz + k.lerp(0.12, -0.1, k.u(t, 1.1, 1.4)); p.ks = 0.6;
        p.krz = -112 + 24 * Math.exp(-2.6 * (t - 0.36)) * Math.sin((t - 0.36) * 9) + 26 * k.bump(t, 1.0, 1.58) - (t > 1.58 ? 30 * Math.exp(-3 * (t - 1.58)) * Math.sin((t - 1.58) * 11) : 0);
      } },
    { key: 'Numpad3', id: 'b_threearm', name: 'THREE-ARM TRIAL', dur: 3.1, back: 0.3,                           // juggles three. Two drop out
      props: { b_trials: { t: [0.3, 2.9], fade: 0 } },
      rows: [[0.24, { pre: 'cup', hx: 0.14, hy: -0.16, hrx: -48, hry: 8, hrz: -6, on: 'free' }, 'io'], [1.86, {}], [1.88, { on: 'grip' }], [1.96, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.0, hy: 0.0 }, 'snap'], [2.2, { hx: -0.16, hy: 0.04, hrz: 0 }, 'io'], [2.5, { hrz: -6 }, 'io'], [2.8, {}]],
      ev: [[0.3, 'toss'], [0.6, 'toss'], [0.9, 'toss'], [1.2, 'catch', { gain: 0.6 }], [1.5, 'catch', { gain: 0.6 }], [1.88, 'catch'], [2.44, 'clatter'], [2.74, 'clatter', { gain: 0.8, rate: 0.9 }]], quiet: true,
      fn: function (p, t, k) {
        var P = 0.9, i, u, x, y, r, q = k.prop('b_trials').part.all, e = 1.85, c;
        for (i = 0; i < 3; i++) {                                                                               // 0 is the real one
          u = (t - 0.3 - i * 0.3) / P; c = Math.floor(Math.max(0, u)); var v = Math.max(0, u) - c, late = t > e && i; q[i ? i - 1 : 0].scale.setScalar(1); if (i && late) { c = Math.floor((e - 0.3 - i * 0.3) / P); v = (t - 0.3 - i * 0.3) / P - c; }
          if (v < 0.74 || late) { var s = v / 0.74; x = k.lerp(0.02, 0.36, s); y = -0.02 + 4 * 0.62 * s * (1 - s); r = -s * TAU; } else { s = (v - 0.74) / 0.26; x = k.lerp(0.36, 0.02, k.E.io(s)); y = -0.02 - 0.09 * Math.sin(Math.PI * s); r = 0; }
          if (u < 0) { x = 0.02; y = -0.02; r = 0; }
          if (i) { q[i - 1].visible = u > -0.05; q[i - 1].rotation.z = r; q[i - 1].position.set(x - 0.2 * Math.cos(r), y - 0.2 * Math.sin(r), -0.04 * i); }
          else if (t >= 0.24 && t < 1.88) { p.kx = x - 0.2 * Math.cos(r); p.ky = y - 0.2 * Math.sin(r); p.kz = 0.02; p.krz = r / RAD; }
        }
        if (t > 0.3 && t < 1.88) { var h = ((t - 0.3) / 0.3) * TAU; p.hx += 0.12 * Math.sin(h); p.hy += 0.05 * Math.cos(h); }
      } },
    { key: 'Numpad4', id: 'b_yoyo', name: 'YO-YO FUNDING', dur: 2.7, back: 0.26,                                 // down, asleep, up; and once more to the side
      props: { b_line: [0.3, 2.34] },
      rows: [[0.12, { hy: 0.1, hx: 0.1 }, 'out'], [0.28, { hx: -0.04, hy: 0.24, hrx: -8, hry: 4, hrz: -74, f1: 0.04, f2: 0.7, f3: 0.86, f4: 0.92, th: 0.3 }, 'back'], [0.3, { on: 'free' }], [2.3, {}], [2.38, { on: 'grip', pre: 'fist', hrx: -30, hry: 30, hrz: -14, hx: 0.04, hy: 0.04 }, 'snap']],
      lanes: [[[0, { 'b_line.x': 0.225, 'b_line.y': 0.36, 'b_line.z': 0.02 }]]], ev: [[0.32, 'b_string'], [1.06, 'b_string', { rate: 1.2 }], [1.3, 'tick'], [1.4, 'b_string', { rate: 1.1 }], [2.0, 'b_string', { rate: 1.2 }], [2.32, 'snap']],
      fn: function (p, t, k) {
        if (t < 0.3 || t >= 2.38) return; var l = keyframes([[0.3, 0.04], [0.58, 0.46, 'out'], [1.02, 0.46], [1.28, 0.05, 'in'], [1.38, 0.05], [1.68, 0.54, 'out'], [1.92, 0.54], [2.26, 0.04, 'in']], t, 'io', k), a = -0.03 + 0.85 * k.bump(t, 1.4, 2.3), s = k.prop('b_line');
        s.o.scale.set(1, l, 1); s.o.rotation.z = a; s.o.visible = l > 0.045; p.kx = 0.225 + Math.sin(a) * l; p.ky = 0.36 - Math.cos(a) * l; p.kz = 0.03; p.ks = 0.72; p.krz = 20; p.spin = -3.2 * (t - 0.3) - 1.2 * Math.max(0, t - 0.55); p.hy += 0.05 * (k.bump(t, 0.98, 1.24) + k.bump(t, 1.9, 2.16)) - 0.04 * k.bump(t, 0.3, 0.5);
      } },
    { key: 'Numpad5', id: 'b_ovation', name: 'STANDING OVATION (SELF)', dur: 2.7, back: 0.3,                    // throws it out of the picture to have both hands free
      props: { b_hand: [0.36, 2.2] },
      rows: [[0.14, { hy: -0.16, hrx: -48 }, 'out'], [0.26, { pre: 'open', hy: 0.26, hrx: -20 }, 'in'], [0.6, { hx: 0.22, hy: -0.06, hrx: -26, hry: 84, hrz: 2, f1: 0, f2: 0, f3: 0, f4: 0.04, th: 0.1, sp: 0.2 }, 'io'], [1.86, {}], [2.12, { pre: 'cup', hx: 0.04, hy: 0.12, hrx: -50, hry: 12, hrz: -10 }, 'io'], [2.32, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hy: -0.02, hx: 0 }, 'snap']],
      fly: [[0.25, 2.26, { h: 3.6, turns: 6, axis: 'z' }]], lanes: [visit('b_hand', { x: 0.29, y: -0.08, z: 0.02, rx: 0, ry: -84, rz: -3 }, 0.62, 1.84, 2.18)],
      ev: [[0.74, 'b_clap'], [0.92, 'b_clap'], [1.1, 'b_clap'], [1.28, 'b_clap'], [1.46, 'b_clap'], [1.64, 'b_clap']],
      fn: function (p, t, k) { var o = k.prop('b_hand'), f = o.part.f, i, w = k.u(t, 0.5, 0.66) * (1 - k.u(t, 1.72, 1.86)), c = 0.5 + 0.5 * Math.cos((t - 0.74) / 0.18 * TAU), d = 0.15 * (1 - c) * w + 0.12 * (1 - w); if (t > 0.45 && t < 1.95) { p.hx -= d - 0.02; o.o.position.x += d; } for (i = 0; i < 4; i++) { f[i].rotation.set(0.05, 0, 0); f[i].scale.y = 1; } o.part.th.rotation.x = 0; } },
    { key: 'Numpad6', id: 'b_randomised', name: '1:1 RANDOMISATION', dur: 2.75, back: 0.28,                      // tossed like a coin. Either way
      props: { b_arms: [1.12, 2.44] },
      rows: [[0.14, { hy: -0.1, hrx: -40, th: 0.95 }, 'out'], [0.22, { hy: 0.04, th: 0.0, hrx: -28 }, 'snap'], [0.24, { on: 'free', kx: -0.16, ky: 0.1, kz: -0.02, krx: -78, krz: -6 }], [0.7, { pre: 'open', hx: 0.0, hy: 0.02, hrx: -74, hry: 180, hrz: -4, f1: 0, f2: 0, f3: 0, f4: 0.05, sp: 0.2 }, 'io'], [1.0, {}], [1.06, { hy: -0.03 }, 'out'], [1.2, { hy: 0.02 }, 'io'], [2.1, {}], [2.44, { pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0, hy: 0 }, 'io']],
      fly: [[0.24, 1.0, { h: 0.6, turns: 5, axis: 'x', to: 'free', quiet: true }], [2.08, 2.42, { h: 0.26, turns: 2, axis: 'x' }]], lanes: [[[0, { 'b_arms.x': 0.68, 'b_arms.y': 0.02, 'b_arms.z': -0.12 }]]],
      ev: [[0.22, 'tick'], [0.24, 'toss'], [1.0, 'catch'], [1.16, 'paper'], [1.56, 'whoosh', { rate: 1.5 }], [1.74, 'boing', { rate: 1.3, gain: 0.7 }]],
      fn: function (p, t, k) { var o = k.prop('b_arms').o; o.rotation.y = -TAU / 4 * (1 - k.u(t, 1.12, 1.28, 'back')) + TAU / 2 * k.u(t, 1.54, 1.76, 'back'); o.position.y += 0.05 * k.bump(t, 1.54, 1.76) - 1.1 * k.u(t, 2.16, 2.44, 'in'); } },
    { key: 'Numpad7', id: 'b_lottery', name: 'THE GRANT LOTTERY', fit: [1.0, 0.098], out: ['toss', 2.45, 1.3], dur: 3.2, pace: 1.07, back: 0.34,                          // so close
      props: { b_slots: [0, 3.16] }, rows: [[0.32, mix(HOOK, { hx: -0.42, hy: 0.22, hs: 0.95 }), 'io'], [2.7, {}]], lanes: [visit('b_slots', { x: 0.48, y: -0.06, z: -0.16, s: 0.78 }, 0.3, 2.8, 3.16)],
      ev: [[0.76, 'b_ratchet'], [0.86, 'b_lock'], [0.92, 'b_reel'], [1.3, 'b_reel', { rate: 0.9 }], [1.4, 'clack'], [1.72, 'clack'], [2.14, 'clack', { rate: 0.8 }], [2.3, 'b_wah']],
      fn: function (p, t, k) {
        var q = k.prop('b_slots').part, u = k.u(t, 0.66, 0.86, 'in') * (1 - k.u(t, 0.96, 1.2, 'back')), i, j, s, n, f, stop = [1.4, 1.72, 2.14], end = [0, 0, 2]; q.l.rotation.x = 1.7 * u; q.l.rotation.z = 0.12;
        for (i = 0; i < 3; i++) { s = t > 0.88 && t < stop[i]; n = s ? Math.floor(t * (i === 2 && t > 1.75 ? 9 : 17) + i) % 4 : t < 0.88 ? (i + 1) % 4 : end[i]; f = s ? (t * (i === 2 && t > 1.75 ? 9 : 17) + i) % 1 : 0.5; for (j = 0; j < 4; j++) { q.d[i][j].visible = j === n; q.d[i][j].position.y = -0.01 + (s ? (0.5 - f) * 0.1 : 0.025 * k.bump(t, stop[i], stop[i] + 0.12)); q.d[i][j].scale.y = s ? 0.6 + 0.4 * Math.sin(Math.PI * f) : 1; } }
        reach(p, k, 0.16, k.lerp(0.2, -0.06, u), k.lerp(-0.08, 0.14, u), k.u(t, 0.36, 0.56) * (1 - k.u(t, 0.98, 1.24)));
      } },
    { key: 'Numpad8', id: 'b_circular', name: 'CIRCULAR REASONING', dur: 2.4,                                    // round and round the one finger that started it
      rows: [[0.2, { pre: 'up', hx: 0.12, hy: -0.18, hry: 20 }, 'io'], [0.22, { on: 'free' }], [2.0, {}], [2.12, { on: 'grip', pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.02, hy: 0 }, 'snap']],
      ev: [[0.3, 'whoosh', { rate: 1.2 }], [0.75, 'whoosh', { rate: 1.4 }], [1.15, 'whoosh', { rate: 1.5 }], [1.55, 'whoosh', { rate: 1.4 }], [2.08, 'snap']], quiet: true,
      fn: function (p, t, k) {
        if (t < 0.22 || t >= 2.12) return; var u = (t - 0.22) / 1.9, a = -TAU * 4.1 * (u * u * (3 - 2 * u) * 0.5 + u * 0.5) + 2.6, r = 0.36, x = Math.cos(a) * r, z = -Math.sin(a) * r, T = 38 * RAD;     // the orbit leans towards him, so that it is seen as a ring
        Q.setFromAxisAngle(AZ, 0.12); Q.multiply(Q2.setFromAxisAngle(AX, T)); Q.multiply(Q2.setFromAxisAngle(AY, a - 0.9)); Q.multiply(Q2.setFromAxisAngle(AX, 86 * RAD)); turn(p, Q);
        p.kx = 0.12 + x; p.ky = 0.23 + x * 0.12 - z * Math.sin(T); p.kz = z * Math.cos(T); p.ks = 0.74; p.hx -= x * 0.06; p.hrz += x * 14; p.hrx += z * 14;
      } },
    { key: 'Numpad9', id: 'b_under', name: 'UNDER REVIEW', fit: [1.0, 0.072], out: ['flip', 2.2], dur: 2.9,                         // under the pile. The year goes by. It comes out as it went in
      props: { b_pile: [0, 2.66] }, lanes: [visit('b_pile', { x: 0.44, y: -0.02, z: 0.04 }, 0.24, 2.3, 2.66)],
      rows: [[0.26, { hx: -0.34, hy: 0.0, hrz: -4 }, 'io'], [0.34, { hx: -0.4 }, 'out'], [0.44, { hx: -0.3, pre: 'open' }, 'in'], [0.44, { on: 'free' }], [0.7, { hx: -0.36, hy: -0.04, pre: 'cup' }, 'io'], [1.92, {}], [2.08, { hx: -0.24, hy: -0.06, pre: 'open' }, 'io'], [2.12, { on: 'grip' }], [2.2, { pre: 'fist' }, 'snap']],
      ev: [[0.04, 'thud'], [0.46, 'paper'], [0.94, 'paper', { gain: 0.8 }], [1.24, 'paper', { gain: 0.8 }], [1.54, 'paper', { gain: 0.8 }], [1.84, 'ding'], [1.9, 'paper'], [2.12, 'snap']],
      fn: function (p, t, k) {
        var q = k.prop('b_pile').part, i, f, x = k.lerp(-0.36, 0.3, k.u(t, 0.44, 0.66, 'in')) - 0.62 * k.u(t, 1.88, 2.1, 'out'); if (t >= 0.44 && t < 2.12) { p.kx = x; p.ky = -0.08; p.kz = -0.1; p.krz = -12; p.ks = t > 0.68 && t < 1.88 ? 0 : 0.86; }
        q.s.scale.y = 1 + 0.1 * k.bump(t, 0.58, 0.78) + 0.1 * k.bump(t, 1.82, 1.98); for (i = 0; i < 3; i++) { f = Math.max(0, t - 0.94 - i * 0.3); q.m[i].visible = f < 0.5; q.m[i].position.set(0.02 + 0.45 * f, 0.31 + 0.2 * f - 2.6 * f * f, 0.05 - i * 0.006 + 0.1 * Math.min(1, f * 5)); q.m[i].rotation.z = -2.4 * f; }
        if (t > 0.8 && t < 1.8) { f = (t * 1.7) % 1; p.f4 += 0.35 * k.bump(f, 0, 0.35); p.f3 += 0.35 * k.bump(f, 0.14, 0.5); p.f2 += 0.35 * k.bump(f, 0.28, 0.64); }
      } },

    /* above the arrows and beyond F12, on a long keyboard. F14 to F18 stand on a Mac where others have PrintScreen and the like */
    { key: ['PrintScreen', 'F14'], id: 'b_camera', name: 'CAMERA-READY COPY', fit: [0.74, 0.025], out: ['over', 2.1, 1.5], dur: 2.7, back: 0.32,             // hold still
      props: { b_camera: [0, 2.68] }, lanes: [visit('b_camera', { x: 0.56, y: -0.16, z: -0.06, ry: -14 }, 0.28, 2.3, 2.68)],
      rows: [[0.3, { hx: -0.2, hy: 0.02, hrz: 4 }, 'io'], [0.62, { hy: 0.1, hrz: 14, hry: 10 }, 'back'], [2.3, {}]],
      ev: [[0.4, 'tick'], [0.6, 'tick'], [0.84, 'clack', { rate: 1.4 }], [0.84, 'pop', { rate: 1.6 }], [0.86, 'glint'], [1.0, 'paper'], [1.5, 'tick', { gain: 0.5 }]],
      fn: function (p, t, k) { var q = k.prop('b_camera').part, f = k.bump(t, 0.82, 1.02), u = k.u(t, 1.0, 1.36, 'out'); q.flash.visible = f > 0; q.flash.scale.setScalar(Math.max(0.001, 0.3 + 0.8 * f)); q.photo.visible = t > 1; q.photo.position.set(0.02, -0.06 + 0.3 * u, -0.02); q.photo.rotation.z = 0.06 * k.wave(t, 1.3) * u; q.k.scale.set(0.36, 0.36, Math.max(0.001, 0.1 * k.u(t, 1.4, 1.5))); q.k.visible = t > 1.4; } },
    { key: ['ScrollLock', 'F15'], id: 'b_scroll', name: 'SCROLLED TO THE REFERENCES', fit: [0.82, 0.097], out: ['flip', 2.1], dur: 2.8, back: 0.34,     // there are nine hundred and ninety-nine
      props: { b_scroll: [0, 2.78] }, lanes: [visit('b_scroll', { x: 0.42, y: 0.12, z: -0.1, ry: -8, s: 0.86 }, 0.28, 2.38, 2.78)],
      rows: [[0.3, mix(HOOK, { hx: -0.36, hy: 0.2 }), 'io'], [2.3, {}]],
      ev: [[0.04, 'paper'], [0.3, 'thud', { gain: 0.5 }], [0.56, 'tick'], [0.82, 'tick'], [1.06, 'tick', { rate: 1.1 }], [1.28, 'paper'], [1.55, 'paper', { rate: 1.15 }], [2.0, 'clack']],
      fn: function (p, t, k) {
        var q = k.prop('b_scroll').part, i, y, s = k.u(t, 0.24, 0.5, 'out'), v = 0.1 * (k.u(t, 0.52, 0.66, 'out') + k.u(t, 0.78, 0.92, 'out') + k.u(t, 1.02, 1.16, 'out')) + 1.6 * k.u(t, 1.24, 2.0), f = k.bump(t, 0.5, 0.7) + k.bump(t, 0.76, 0.96) + k.bump(t, 1.0, 1.2) + k.bump(t, 1.22, 1.5);
        q.s.scale.y = Math.max(0.01, s); q.r.position.y = -0.52 * s; q.r.rotation.x = -v * 20; for (i = 0; i < 8; i++) { y = ((i * 0.062 - v) % 0.496 + 0.496) % 0.496; q.l[i].position.y = -0.055 - y; q.l[i].visible = y < 0.45 * s; }
        reach(p, k, 0.2, -0.16 + 0.2 * f, 0.04, k.u(t, 0.3, 0.46) * (1 - k.u(t, 1.6, 1.9)));
      } },
    { key: ['Pause', 'F16'], id: 'b_sabbatical', name: 'SABBATICAL', fit: [0.72, 0.035], dur: 3.0, back: 0.24,                      // back in a year
      props: { b_beach: [0, 2.98] }, lanes: [visit('b_beach', { x: 0.44, y: -0.12, z: -0.06 }, 0.28, 2.62, 2.98), [[0.4, {}], [0.76, { ks: 0.72 }, 'io'], [2.24, {}], [2.56, { ks: 1 }, 'io']]],
      rows: [[0.3, { hx: -0.14, hy: -0.06, hrz: 4 }, 'out'], [0.4, { pre: 'open', hx: -0.08, hy: 0.1, hrz: -24 }, 'in'], [0.4, { kx: 0.27, ky: -0.0, kz: 0.05, krz: -19 }, 'hold'], [0.72, { hx: -0.3, hy: 0.0, hrz: 0 }, 'io'], [2.1, {}], [2.3, { hx: -0.14, hy: 0.0 }, 'io'], [2.62, { pre: 'fist', hx: -0.06, hy: -0.06, hrz: -10 }, 'snap']],
      fly: [[0.39, 0.8, { h: 0.36, turns: -1, axis: 'z', to: 'free' }], [2.2, 2.58, { h: 0.34, turns: 1, axis: 'z' }]],
      ev: [[0.02, 'paper'], [1.02, 'tick'], [1.06, 'glint'], [1.0, 'whoosh', { rate: 0.55, gain: 0.8 }], [1.66, 'whoosh', { rate: 0.5, gain: 0.8 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_beach').part, d = k.u(t, 0.84, 1.02, 'in'); q.p.rotation.z = 0.12 + 0.03 * k.wave(t, 0.7); q.g.visible = t > 0.84 && t < 2.2; q.g.position.set(-0.13, 0.04 + 0.3 * (1 - d) + 0.004 * k.wave(t, 0.6), 0.09); q.g.rotation.z = -0.3 + 0.5 * (1 - d);
        if (t > 1.1 && t < 2.1) p.hrz += 16 * k.wave(t - 1.1, 2) * k.bump(t, 1.1, 2.1);                         // he waves
      } },
    { key: ['ContextMenu', 'F18'], id: 'b_context', name: 'TAKEN OUT OF CONTEXT', fit: [0.92, 0.115], out: ['whirl', 1.75], dur: 2.4, back: 0.32,                  // cut
      props: { b_menu: [0, 2.38] }, lanes: [visit('b_menu', { x: 0.46, y: -0.08, z: -0.08, ry: -6 }, 0.26, 2.0, 2.38)],
      rows: [[0.3, mix(HOOK, { hx: -0.2, hy: 0.34 }), 'io'], [0.8, {}], [1.3, { hx: -0.36, hy: 0.1 }, 'out'], [2.0, {}]],
      ev: [[0.16, 'pop'], [0.5, 'tick'], [0.92, 'slice'], [0.98, 'tear'], [1.5, 'thud', { gain: 0.5 }]],
      fn: function (p, t, k) {
        var q = k.prop('b_menu').part, s = Math.max(0, t - 0.98); q.h.visible = t > 0.5 && t < 0.98; q.a.position.x = -0.03 * k.u(t, 0.98, 1.1, 'out'); q.a.rotation.z = 0.05 * k.u(t, 0.98, 1.2, 'spring');
        q.b.visible = s < 0.8; q.b.position.set(0.04 * k.u(t, 0.98, 1.1, 'out') + 0.3 * s, -2.4 * s * s, 0); q.b.rotation.z = -1.1 * s;
        reach(p, k, k.lerp(0.44, 0.38, k.u(t, 0.8, 1.02)), keyframes([[0.46, 0.2], [0.78, 0.26], [1.0, -0.36, 'in']], t, 'io', k), 0.06, k.u(t, 0.34, 0.5) * (1 - k.u(t, 1.04, 1.3)));
      } },

    { key: 'F19', id: 'b_last', name: 'LAST AUTHOR', dur: 1.8, back: 0.26,                                       // all of it on the little finger
      rows: [[0.12, { hy: -0.08, hrz: 4 }, 'out'], [0.26, { on: 'f4', hrx: -50, hry: 6, hrz: 12, hx: -0.02, hy: -0.04, f1: 0.9, f2: 0.94, f3: 0.96, f4: -0.04, th: 0.85, spin: 0.1 }, 'io'], [0.4, { spin: -0.05 }, 'out'], [1.2, { spin: 4 }, 'io'], [1.44, {}], [1.52, { on: 'grip', pre: 'fist', hrx: -30, hry: 24, hrz: -14, hx: 0.04, hy: 0.0 }, 'snap']],
      ev: [[0.24, 'tick'], [1.22, 'glint'], [1.5, 'snap']], fn: function (p, t, k) { p.hrz += 3 * k.wave(t, 3) * k.bump(t, 0.4, 1.2); } },

    /* the keys of the fight: small */
    { key: 'KeyS', id: 'b_f-back', flick: true, dur: 0.42, back: 0.22, rows: [[0.14, { hz: 0.14, hy: -0.05, hrx: -8, hrz: -26, krz: -22, f3: 0.8, f4: 0.7 }, 'out'], [0.2, {}]] },
    { key: 'KeyE', id: 'b_f-turn', flick: true, dur: 0.4, back: 0.2, rows: [[0.14, { hry: -34, hrz: -30, hx: 0.05, krx: 40 }, 'out'], [0.2, {}]] },
    { key: 'ArrowUp', id: 'b_f-up', flick: true, dur: 0.42, back: 0.14, rows: [[0.07, { hy: -0.04 }, 'out'], [0.12, { pre: 'cup', hy: 0.05 }, 'out'], [0.28, { pre: 'fist', hy: -0.01 }, 'in']], fly: [[0.09, 0.27, { h: 0.12, quiet: true }]], ev: [[0.27, 'tick', { gain: 0.6 }]] },
    { key: 'ArrowDown', id: 'b_f-down', flick: true, dur: 0.42, back: 0.2, rows: [[0.16, { krx: 180, hy: -0.03, hrz: -4 }, 'out'], [0.22, {}]], ev: [[0.15, 'tick', { gain: 0.5 }]] },
    { key: 'Enter', id: 'b_f-enter', flick: true, dur: 0.36, back: 0.18, rows: [[0.08, { hy: 0.06, hrz: 6 }, 'out'], [0.15, { hy: -0.05, hrz: -26 }, 'in'], [0.18, {}]] }
  ];
  // the conductor's beat: down, left, right, up, twice, and the ring in the air that ends it
  var BX = [[0.3, 0], [0.5, 0], [0.74, -0.16], [0.98, 0.2], [1.22, 0], [1.46, 0], [1.7, -0.18], [1.94, 0.22], [2.1, 0.12], [2.3, 0.02], [2.5, 0.02]], BY = [[0.3, 0.22], [0.5, -0.12, 'in'], [0.62, 0.02], [0.74, -0.06, 'in'], [0.86, 0.05], [0.98, -0.06, 'in'], [1.22, 0.24], [1.46, -0.14, 'in'], [1.58, 0.02], [1.7, -0.06, 'in'], [1.82, 0.05], [1.94, -0.06, 'in'], [2.14, 0.26], [2.3, 0.0, 'in'], [2.5, 0.0]];
  return { props: props, sounds: sounds, tricks: tricks };
});
