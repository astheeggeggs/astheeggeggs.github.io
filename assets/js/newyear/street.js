/* =============================================================================
   STREET.JS: the game in GRANT THEFT AUTHOR, the New Year's Day level of Palmer's Progress (.dev/newyear-contract.md).
   Everything is made here in code: no files, no downloads. ES5, never touches window.THREE, never throws into the host.

   var G = NYStreet(ctx)   ctx = { THREE, renderer, host, world (NYWorld), people (the NYPeople factory), audio() -> AudioContext,
                                   music(name), musicOn(), sfx (the kit of fpsfx.js, or null), touch, hearts (5), reduced, stage ('a'|'b'|'c'|'jump'|'end'), god, onDone(result), onSkip(), test }
     G.steps        [[label, fn], ...]  the slow part of the loading, one person per step: run them one per tick behind the title.
                    start() runs whatever is left.
     G.start(stage) overlays and listeners go on, the level begins      G.stop()   everything comes off again (called for you at the end and on skip)
     G.update(dt)   real seconds; sub-stepped                           G.render() one frame, through world.render()
     G.resize(w, h) the size of the host in CSS pixels                  G.active   G.debug (tests: go(stage), P, D, reviewers, bot ...)
   NYStreet.sign(text, height, dpr) -> canvas with the hotel-sign lettering (letters are strokes drawn here, not a font).

   How it plays
     a   first two reports: one straight ahead, one that needs a jump; one slow reviewer to practise on
     b   the panel convenes: two guarded reports, and one that keeps blowing away, back towards the car
     c   the car. Round the block (the ramp is shut: MAJOR REVISIONS), round again (MINOR REVISIONS) and again (ONE FURTHER POINT), across the plaza each time, then down main street and over the ramp.
         LIMITATIONS stand in the road, more of them each lap, and cost a revision each: the arrows go round them, holding W alone does not
     jump, end   slow motion against the sun, the sea, ACCEPTED*
   Losing every revision: DESK REJECTED, any key goes on from the last of a, b, c or the last quarter of the drive. Reports already in are kept.
   Forgiving on purpose: every report gives a revision back, the high report comes down if you stand under it, reviewers lose interest in somebody who does not
   move, the car steers itself a little, cannot turn over, slides off walls and is put back on the road if it stops getting anywhere.

   COURSE  the drive is a line round the block, driven LAPS times and wrapped at CO.wrap; plan() finds a clear way along it for each lap, past whatever the world has parked there and
           that lap's LIMITS. The road markings, the respawns and the test driver use that clear way; the steering help leans to it only if he steers, else to the middle of the road
   Angles: yaw 0 faces +z, west is -PI/2. x runs along the street (west is minus), z across it (the sea front is at x = -62).
   ============================================================================= */
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2, INK = '#fbf1e4', RED = '#f0403c', PAPER = '#f6f0e2';
  var SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }         // the short way from b to a
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ------------------------------------------------------------ the sign lettering: unit height, y down, [advance, path] */
  var LB = .62, LE = .075, LF = 1 - LE, LET = {
    G: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, LB - .06); g.lineTo(.24, LB - .06); }],
    R: [.54, function (g, a) { g.moveTo(0, 1); g.lineTo(0, LE); g.lineTo(.20, LE); a(.20, LE + .27, .27, -PI / 2, PI / 2); g.lineTo(0, LB - .005); g.moveTo(.21, LB); g.lineTo(.47, 1); }],
    P: [.54, function (g, a) { g.moveTo(0, 1); g.lineTo(0, LE); g.lineTo(.20, LE); a(.20, LE + .27, .27, -PI / 2, PI / 2); g.lineTo(0, LB - .005); }],
    A: [.56, function (g, a) { g.moveTo(0, 1); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, 1); g.moveTo(0, LB); g.lineTo(.50, LB); }],
    N: [.56, function (g) { g.moveTo(0, 1); g.lineTo(0, LE); g.lineTo(.50, LF); g.lineTo(.50, 0); }],
    T: [.52, function (g) { g.moveTo(-.02, LE); g.lineTo(.48, LE); g.moveTo(.23, LE); g.lineTo(.23, 1); }],
    H: [.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.50, 0); g.lineTo(.50, 1); g.moveTo(0, LB); g.lineTo(.50, LB); }],
    E: [.48, function (g) { g.moveTo(.42, LE); g.lineTo(0, LE); g.lineTo(0, LF); g.lineTo(.42, LF); g.moveTo(0, LB); g.lineTo(.34, LB); }],
    F: [.46, function (g) { g.moveTo(.42, LE); g.lineTo(0, LE); g.lineTo(0, 1); g.moveTo(0, LB); g.lineTo(.34, LB); }],
    U: [.56, function (g, a) { g.moveTo(0, 0); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, 0); }],
    O: [.56, function (g, a) { g.moveTo(0, .5); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, .675); a(.25, .675, .25, 0, PI); g.closePath(); }],
    C: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); }],
    D: [.56, function (g, a) { g.moveTo(0, LE); g.lineTo(.22, LE); a(.22, LE + .28, .28, -PI / 2, 0); g.lineTo(.50, LF - .28); a(.22, LF - .28, .28, 0, PI / 2); g.lineTo(0, LF); g.closePath(); }],
    S: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.bezierCurveTo(0, .53, .50, .47, .50, .675); a(.25, .675, .25, 0, PI); }],
    K: [.54, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.47, 0); g.lineTo(.03, LB); g.moveTo(.16, .47); g.lineTo(.49, 1); }],
    J: [.52, function (g, a) { g.moveTo(.46, 0); g.lineTo(.46, .695); a(.23, .695, .23, 0, PI); }],
    '*': [.42, function (g) { for (var i = 0; i < 3; i++) { var c = Math.cos(PI / 2 + i * PI / 3) * .19, s = Math.sin(PI / 2 + i * PI / 3) * .19; g.moveTo(.20 - c, .20 - s); g.lineTo(.20 + c, .20 + s); } }]
  }, GAP = .15, SPC = .40;
  function measure(s) { var x = 0; s.split('').forEach(function (c) { if (c === 'J') x -= .13; x += c === ' ' ? SPC : LET[c][0] + GAP; }); return x - GAP; }
  function sign(s, H, dpr, glow) {
    var c = document.createElement('canvas'), pad = H * .45, wd = measure(s) * H; dpr = dpr || 1;
    c.width = Math.ceil((wd + pad * 2) * dpr); c.height = Math.ceil((H + pad * 2) * dpr);
    var t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
    var g = t.getContext('2d'), b = c.getContext('2d'), P = new Path2D(), x = 0;
    s.split('').forEach(function (ch) { if (ch === ' ') { x += SPC; return; } if (ch === 'J') x -= .13; var p = new Path2D(); LET[ch][1](p, function (ax, ay, r, a0, a1, cc) { p.arc(ax, ay, r, a0, a1, !!cc); }); P.addPath(p, new DOMMatrix([1, 0, 0, 1, x, 0])); x += LET[ch][0] + GAP; });
    [g, b].forEach(function (q) { q.scale(dpr, dpr); q.translate(pad, pad); q.scale(H, H); q.lineJoin = 'miter'; q.miterLimit = 2; });
    b.shadowColor = 'rgba(40,6,40,.55)'; b.shadowBlur = 26 * dpr; b.strokeStyle = 'rgba(44,12,48,.82)'; b.lineWidth = .185; b.stroke(P);
    [[.150, 1], [.102, 0], [.052, 1]].forEach(function (l) { g.globalCompositeOperation = l[1] ? 'source-over' : 'destination-out'; g.strokeStyle = INK; g.lineWidth = l[0]; g.stroke(P); });
    b.setTransform(1, 0, 0, 1, 0, 0); b.shadowColor = glow || 'rgba(255,120,96,.9)'; b.shadowBlur = 12 * dpr; b.drawImage(t, 0, 0);
    c.style.width = '100%'; c.style.display = 'block'; return c;
  }

  window.NYStreet = function (ctx) {
    var THREE = ctx.THREE, W = ctx.world, scene = W.scene, cam = W.camera, host = ctx.host, reduced = !!ctx.reduced, MAXH = clamp(ctx.hearts || 5, 3, 7), test = ctx.test || {}, PDUR = { throw: .42, swat: .46, hit: .65, getup: 1.5, notice: .8, flinch: .4 };
    var self = { active: false, steps: [], start: start, stop: stop, update: update, render: render, resize: resize, debug: null };
    var CV = (ctx.renderer || W.renderer).domElement, V = new THREE.Vector3(), V2 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), E3 = new THREE.Euler(), C3 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);

    /* ------------------------------------------------------------ rules */
    var RUN = 7, JUMP = 6.7, GRAV = 19, BODY = .42, DAY0 = 214;
    var CHASERS = [2, 3, 5, 7], PACE = [3.9, 4.5, 5.1, 5.6];                       // by significance: how many come, and how fast (he runs at 7)
    var START = { x: 17.5, z: -9.6, yaw: -PI / 2 };
    var REPORTS = [                                                                  // [x, z, height, what it says]
      { x: 4.0, z: -9.7, y: 1.0, say: 'Report 1: \u201cThe authors should cite Reviewer 1 (2009, 2011, 2014a, 2014b).\u201d' },
      { x: 5.6, z: -1.6, y: 2.75, say: 'Report 2: \u201cI did not have time to read the paper, but I have concerns.\u201d', high: 1 },
      { x: -10.0, z: -15.1, y: 1.0, say: 'Report 3: \u201cHave the authors considered a completely different study?\u201d' },
      { x: -36.4, z: -10.0, y: 1.0, say: 'Report 4: \u201cThe figures are unclear.\u201d There are no figures.' },
      { x: -29.4, z: -10.1, y: 1.0, say: 'Report 5: \u201cSee my earlier comments.\u201d There are no earlier comments.', run: [[-29.4, -10.1], [-19, -8.4], [-7.5, -8.8], [2.5, -8.4], [10.5, -9.6]] }];
    var POSTS = [[-8.4, -10.7], [-35.2, -10.9], [-20.5, -8.2], [-12.0, -10.4], [-17.8, -10.2], [-37.6, -9.6], [-4.4, 3.4], [-26.5, -8.6], [-3.4, -8.0]];
    var LINEUP = [[4.8, -9.4], [3.8, -6.9], [3.6, -12.2], [1.8, -7.9], [1.6, -11.3], [.4, -6.8], [-.7, -13.0], [-1.2, -8.5], [-1.4, -11.0]];   // the opening shot, as on the title
    var LINES = {
      notice: ['A reviewer has noticed you.', 'Somebody would like more simulations.', '\u201cA few minor points.\u201d There are eleven.', '\u201cThis is more of a comment than a question.\u201d', 'A reviewer has opened your supplement.', '\u201cHave the authors seen my paper?\u201d'],
      hit: ['Major revision requested.', '\u201cPlease shorten the paper, and add the following.\u201d', '\u201cThe English needs checking.\u201d It is his English.', '\u201cNovelty is limited.\u201d', '\u201cWhy not a mixed model?\u201d It is a mixed model.', '\u201cThe sample is small.\u201d It was half a million.'],
      rebut: ['We thank the reviewer for this comment.', 'We respectfully disagree.', 'This is now in the supplement.', 'This has been added to the limitations.', 'Please see our response to Reviewer 1.', 'The point is well taken. So is the reviewer.', 'We have softened the wording.'],
      up: ['\u201cI am not persuaded.\u201d', '\u201cMy concerns remain.\u201d', '\u201cI shall want to see this again.\u201d'],
      leap: ['A reviewer recuses himself.', 'A reviewer has declined the invitation.', 'Conflict of interest: the front bumper.', 'A reviewer is unavailable at this time.'],
      bounce: ['Moved to the acknowledgements.', 'Point-by-point response delivered.', 'The reviewer now sees the bigger picture.', 'Thank you for your time and expertise.', 'Overturned on appeal.'],
      crash: ['Cosmetic damage. Major revision.', 'That parked car had a DOI.', 'An independent replication of the last crash.'],
      limit: ['That was a known limitation.', 'The limitation was not adequately discussed.', 'A limitation has been brought to your attention.'],
      past: ['Limitation acknowledged.', 'The limitation is addressed in the discussion.', 'We leave this to future work.'],
      wrong: ['This is the wrong direction, like most first drafts.', 'Turn round. The arrows are evidence based.'],
      idle: ['The author has not responded. The reviewers wait.', 'Six months pass. Nobody chases it up.']
    };
    var RADIO = ['95.0 CI FM. Wide, but honest.', 'Radio Null. Nothing to report, all day.', 'P-Wave 0.05. Only just on air.', 'Bayes FM. You already believed this.', 'The Long Tail. Hits from the 99th percentile.', 'Reviewer 2 Talk. One further comment.'];

    /* ------------------------------------------------------------ state */
    var stage = 'a', mode = 'off', t = 0, T = 0, runT = 0, modeT = 0, slow = 1, built = 0, god = !!(ctx.god || test.god), size = { w: 1280, h: 720 };   // mode: off intro play drive jump end dead
    var P = { i: 0, dist: 0, x: START.x, y: 0, z: START.z, vx: 0, vz: 0, vy: 0, yaw: START.yaw, v: 0, walk: 0, air: false, act: null, at: 0, ad: 1, inv: 0, stun: 0, hearts: MAXH, idle: 0, cool: 0, squash: 0, look: null, o: null };
    var RV = [], NP = [], reports = [], balls = [], got = 0, stars = 0, heat = 0, heatT = 0, chased = false, save = null, st = null;
    var CS = { yaw: PI / 2, pitch: .05, dist: 4.1, x: 0, y: 2, z: 0, tx: 0, ty: 1.4, tz: 0, fov: 50, shake: 0, cut: true, drag: 0 };
    var added = [], disposables = [], movers = W.movers = W.movers || [];
    function keep(o) { scene.add(o); added.push(o); return o; }
    function own(x) { disposables.push(x); return x; }

    /* ------------------------------------------------------------ solid things */
    var COL = [], BIGCOL = [], carBox = { x0: 0, x1: 0, z0: 0, z1: 0, h: 1.3, kind: 'hero', off: false }, shut = { x0: -54.6, x1: -53.2, z0: -12.4, z1: -7.6, h: 1.6, kind: 'shut', off: false };
    var RAMP = W.ramp || { x: -57.7, z: -10, w: 4.6, len: 9.4, h: 2.1, x0: -53, x1: -62.4 };
    if (RAMP.x0 === undefined) { RAMP.x0 = RAMP.x + RAMP.len / 2; RAMP.x1 = RAMP.x - RAMP.len / 2; }
    function ground(x, z) { return typeof W.ground === 'function' ? W.ground(x, z) || 0 : 0; }   // the world's heights are the only ones
    (function () {
      (W.colliders || []).forEach(function (c) { if (c.x1 < -75 || c.x0 > 75 || c.z1 < -32 || c.z0 > 34 || /^hero/.test(c.kind)) return; COL.push(c); });
      if (!W.colliders) [[-60, 80, -40, -17.4, 15], [-60, 80, 17.4, 40, 15], [-2.9, 2.9, -2.9, 2.9, .8], [-9.6, -7.6, -5, 1.6, 3.8], [-62.3, -61.7, -40, 40, 1]].forEach(function (c) { COL.push({ x0: c[0], x1: c[1], z0: c[2], z1: c[3], h: c[4], kind: 'plain' }); });
      COL.forEach(function (c) { if (Math.min(c.x1 - c.x0, c.z1 - c.z0) > .7 && c.h > 1.1) BIGCOL.push(c); }); COL.push(carBox); BIGCOL.push(carBox); COL.push(shut);
    })();
    function blocked(x, z, r, y) { for (var i = 0; i < COL.length; i++) { var c = COL[i]; if (!c.off && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r && c.h > (y || 0) + .25) return c; } return null; }
    // push a disc out of everything solid; o.x and o.z are moved, nx and nz say which way the last push went, and how far in all
    var hitN = { x: 0, z: 0, d: 0, kind: '' };
    function push(o, r, y, skip) {
      hitN.x = hitN.z = hitN.d = 0; hitN.kind = '';
      for (var pass = 0; pass < 3; pass++) {
        var any = false;
        for (var i = 0; i < COL.length; i++) {
          var c = COL[i]; if (c.off || c === skip || o.x <= c.x0 - r || o.x >= c.x1 + r || o.z <= c.z0 - r || o.z >= c.z1 + r || c.h <= y + .25) continue;
          var qx = clamp(o.x, c.x0, c.x1), qz = clamp(o.z, c.z0, c.z1), dx = o.x - qx, dz = o.z - qz, d = Math.hypot(dx, dz), k;
          if (d > r) continue;
          if (d > 1e-5) { k = r - d; dx /= d; dz /= d; }
          else { var a = o.x - c.x0, b = c.x1 - o.x, e = o.z - c.z0, f = c.z1 - o.z, m = Math.min(a, b, e, f); dx = m === a ? -1 : m === b ? 1 : 0; dz = dx ? 0 : m === e ? -1 : 1; k = m + r; }
          o.x += dx * (k + .001); o.z += dz * (k + .001); hitN.x = dx; hitN.z = dz; hitN.d += k; hitN.kind = c.kind; any = true;
        }
        if (!any) break;
      }
      return hitN.d > 0;
    }
    function seen(ax, az, bx, bz) {                                                  // a clear line at eye height
      var n = Math.ceil(Math.hypot(bx - ax, bz - az) / .5), i, j, x, z, c;
      for (i = 1; i < n; i++) { x = lerp(ax, bx, i / n); z = lerp(az, bz, i / n); for (j = 0; j < BIGCOL.length; j++) { c = BIGCOL[j]; if (!c.off && c.h > 1.45 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return false; } }
      return true;
    }

    /* ------------------------------------------------------------ the course: a line round the block, and a clear way along it */
    var LAPS = 3, PX = 9.5, CO = { p: [], line: [], lines: [], len: 0, step: 1 };
    var LIMITS = [[[86, 1]], [[26, 1], [96, 1]], [[60, 1], [82, -1], [118, 1]]];               // each lap's limitations: metres along, and which side of the middle they stand on
    (function () {
      var A = -43, B = PX - 5;                                                    // west along the main street, the beach road, back along the south street, and home across the plaza between the benches
      var seg = [['l', 4, -10, A, -10], ['a', A, -5, 5, 1.5 * PI, PI], ['l', A - 5, -5, A - 5, 5], ['a', A, 5, 5, PI, PI / 2], ['l', A, 10, B, 10], ['a', B, 5, 5, PI / 2, 0], ['l', PX, 5, PX, -5], ['a', B, -5, 5, 0, -PI / 2], ['l', B, -10, RAMP.x0, RAMP.z], ['l', RAMP.x0, RAMP.z, RAMP.x1, RAMP.z]];
      var raw = []; seg.forEach(function (s) { var L = s[0] === 'l' ? Math.hypot(s[3] - s[1], s[4] - s[2]) : s[3] * PI / 2, n = Math.max(1, Math.round(L / .25)), i, k; for (i = 0; i < n; i++) { k = i / n; if (s[0] === 'l') raw.push([lerp(s[1], s[3], k), lerp(s[2], s[4], k)]); else { var a = lerp(s[4], s[5], k); raw.push([s[1] + Math.cos(a) * s[3], s[2] + Math.sin(a) * s[3]]); } } });
      raw.push([RAMP.x1, RAMP.z]); var acc = 0; CO.p.push({ x: raw[0][0], z: raw[0][1] });
      for (var i = 1; i < raw.length; i++) { acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); if (acc >= CO.p.length) CO.p.push({ x: raw[i][0], z: raw[i][1] }); }
      CO.len = CO.p.length - 1; CO.p.forEach(function (p, i) { var a = CO.p[Math.max(0, i - 1)], b = CO.p[Math.min(CO.len, i + 1)]; p.yaw = Math.atan2(b.x - a.x, b.z - a.z); });
    })();
    CO.foot = CO.len - Math.round(RAMP.x0 - RAMP.x1);                                // where the ramp begins, in metres along the line
    CO.wrap = CO.len - Math.round(4 - RAMP.x1); CO.quarter = [0, 60, 104, CO.wrap - 5];                                    // where a retry, or a rescue, begins again (nudged by plan() to a clear spot)
    function plan() { CO.lines = LIMITS.map(planLap); CO.line = CO.lines[0]; }
    function planLap(lim) {                                                         // dynamic programming over lateral offsets, one station a metre
      var N = 25, O = 3, off = [], cost = [], from = [], out = [], i, j, k, c; for (j = 0; j < N; j++) off.push(-O + 2 * O * j / (N - 1));
      function free(p, o) { var x = p.x - Math.cos(p.yaw) * o, z = p.z + Math.sin(p.yaw) * o; if (blocked(x, z, 1.12)) return 400; if (blocked(x, z, 1.5)) return 8; return blocked(x, z, 2) ? 2.5 : 0; }
      shut.off = carBox.off = true; function lid(i, o) { var c = 0; lim.forEach(function (l) { var d = Math.abs(o - l[1] * .95); if (Math.abs(i - l[0] + 1) < 8) c = d < 1.8 ? 90 : d < 2.7 ? 12 * (2.7 - d) : 0; }); return c; }
      for (i = 0; i <= CO.len; i++) { cost.push([]); from.push([]); for (j = 0; j < N; j++) { var own_ = i > CO.foot - 6 ? 60 * off[j] * off[j] : .03 * off[j] * off[j]; c = own_ + (i > CO.foot - 1 ? 0 : free(CO.p[i], off[j]) + lid(i, off[j])); var best = 1e9, bk = j; for (k = Math.max(0, j - 2); k <= Math.min(N - 1, j + 2); k++) { var q = (i ? cost[i - 1][k] : 0) + (j - k) * (j - k) * 1.6 + (i > 1 && from[i - 1][k] !== undefined ? Math.pow((j - k) - (k - from[i - 1][k]), 2) * .8 : 0); if (q < best) { best = q; bk = k; } } cost[i][j] = best + c; from[i][j] = bk; } }
      shut.off = false; carBox.off = false;
      var b = 0; for (j = 1; j < N; j++) if (cost[CO.len][j] < cost[CO.len][b]) b = j; CO.worst = cost[CO.len][b];
      var os = []; for (i = CO.len; i >= 0; i--) { os[i] = off[b]; b = from[i][b]; }
      CO.p.forEach(function (p, i) { var a = 0, n = 0; for (k = -2; k <= 2; k++) if (os[i + k] !== undefined) { a += os[i + k]; n++; } p.o = a / n; out[i] = { x: p.x - Math.cos(p.yaw) * p.o, z: p.z + Math.sin(p.yaw) * p.o }; });
      out.forEach(function (p, i) { var a = out[Math.max(0, i - 1)], b = out[Math.min(CO.len, i + 1)]; p.yaw = Math.atan2(b.x - a.x, b.z - a.z); }); return out;
    }
    function total() { return D.lap * CO.wrap + D.best; }
    function line(s, lap) { return CO.lines[lap === undefined ? D.lap : lap][clamp(Math.round(s), 0, CO.len)]; }

    /* ------------------------------------------------------------ people */
    function actor(o, i) {
      var sk = null; o.group.traverse(function (m) { if (!sk && m.isSkinnedMesh) sk = m.skeleton; });
      var a = { o: o, i: i, x: 0, y: 0, z: 0, yaw: 0, v: 0, walk: i * 1.3, act: null, at: 0, ad: 1, look: null, sk: sk, soles: o.soles || null };
      if (!a.soles && sk) { var n = sk.bones.length; a.soles = [n - 2, n - 1].map(function (b, k) { var p = new THREE.Vector3().setFromMatrixPosition(M4.copy(sk.boneInverses[b]).invert()); return [b, p.x || (k ? .22 : -.22), .02, .05]; }); }
      o.group.visible = false; keep(o.group); if (o.head) movers.push(o.head); return a;
    }
    function act(a, name, dur) { a.act = name; a.at = 0; a.ad = dur || 1; }
    self.steps.push(['Finding an author', function () { P.o = ctx.people.palmer(); var a = actor(P.o, 0); P.sk = a.sk; P.soles = a.soles; }]);
    POSTS.forEach(function (p, i) { self.steps.push(['Inviting reviewer ' + (i + 1) + ' of 9', function () { var r = actor(ctx.people.reviewer(i), i + 1); r.n = i + 1; r.r = i; r.home = { x: p[0], z: p[1] }; r.mode = 'post'; r.hand = i % 2 ? 1 : -1; RV.push(r); }]); });
    [['Waking the postdoc', { x: 5.4, z: -6.5, yaw: 1.4 }, 'The postdoc: \u201cI applied for this street as well.\u201d'], ['Consulting research finance', { x: 10.6, z: -14.6, yaw: .1 }, 'Research finance: \u201cYou will need three quotes for that car.\u201d']].forEach(function (d, i) {
      self.steps.push([d[0], function () { var n = actor(ctx.people.npc(i), i + 10); n.x = d[1].x; n.z = d[1].z; n.yaw = d[1].yaw; n.say = d[2]; NP.push(n); }]); });
    self.steps.push(['Printing the forms', function () { props(); plan(); }]);
    self.steps.push(['Desk rejecting', warm]);

    function pose(a, dt) {                                                       // write one person into the scene
      var g = a.o.group; a.at += dt; var k = clamp(a.at / a.ad, 0, 1);
      if (a.act && a.at >= a.ad) { if (!a.hold) a.act = null; else if (a.act === 'hit' && a === P) act(a, 'down', .1); }
      if (a.parent !== undefined) return; g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.yaw, 0); if (a.spin) g.rotation.set(a.spin, a.yaw, 0, 'YXZ');
      a.o.pose({ dist: a.dist || 0, walk: (a.dist || 0) * 2.3, speed: a.v < .15 ? 0 : a.v < 1.4 ? a.v / 1.4 : Math.min(2, 1 + (a.v - 1.4) / 3.2), t: T + a.i * 1.7, look: a.look, act: a.act || undefined, k: a.act ? k : 0, armed: a === P ? P.cool > 0 && a.act !== 'throw' : false });
      if (a.o.lod) a.o.lod(cam);
      // the same sum as in people.js, so that a step sounds when a foot is put down: one at every multiple of pi
      var w0 = a.ph || 0, d = a.dist || 0; if (a.d0 !== undefined) a.ph = w0 + clamp(d - a.d0, -1, 1) / (a.o.stride ? a.o.stride() : .4); a.d0 = d; if (Math.floor((a.ph || 0) / PI) !== Math.floor(w0 / PI)) footfall(a);
    }
    function sat(a) { a.ph = 0; a.d0 = undefined; }                             // whoever sits starts his walk again when he is up

    /* contact shadows: the sun is behind everybody, so without a dark patch under each shoe wet asphalt leaves people floating */
    var feet = null;
    function makeFeet() {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      [[0, .92], [.35, .72], [.65, .26], [1, 0]].forEach(function (s) { var k = Math.round(s[1] * 255); d.addColorStop(s[0], 'rgb(' + [k, k, k] + ')'); }); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
      feet = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), own(new THREE.MeshBasicMaterial({ color: 0x050308, alphaMap: own(new THREE.CanvasTexture(c)), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 40);
      feet.layers.set(1); feet.frustumCulled = false; feet.renderOrder = 6; feet.count = 0; keep(feet);
    }
    function groundFeet() {
      var n = 0;
      [P].concat(RV, NP).forEach(function (a) {
        if (!a.o || !a.o.group.visible || a.parent !== undefined || !a.sk) return; a.o.group.updateMatrixWorld(true); var gy = ground(a.x, a.z), lift = a.y - gy; Q.setFromAxisAngle(UP, a.yaw);
        a.soles.forEach(function (s) { V.set(s[1], s[2], s[3]).applyMatrix4(a.sk.boneInverses[s[0]]).applyMatrix4(a.sk.bones[s[0]].matrixWorld); var k = Math.max(.05, 1 - Math.max(0, V.y - gy) * 2.6); V.y = gy + .014; S3.set(.40 * k, 1, .52 * k); feet.setMatrixAt(n++, M4.compose(V, Q, S3)); });
        var k = Math.max(.2, 1 - lift * .35) * (a.act === 'down' ? 1.5 : 1); V.set(a.x, gy + .012, a.z); S3.set(1.15 * k, 1, 1.0 * k); feet.setMatrixAt(n++, M4.compose(V, Q, S3));
      });
      feet.count = n; feet.instanceMatrix.needsUpdate = true;
    }

    /* ------------------------------------------------------------ things: pages, shafts of light, paper balls, scraps, cones, boxes, arrows, boards */
    var shafts = [], SCR = [], scraps = null, cones = null, boxes = null, limits = null, offer = null, PR = [], chev = null, signs = null, board = null, boardTex = [], bub = [], car = null, carO = null, carShaft = null;
    function tex(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var x = own(new THREE.CanvasTexture(c)); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; }
    function shaft(col, r) {                                                        // a soft column of light: two crossed planes
      var a = shaft.map = shaft.map || tex(64, 128, function (g, w, h) { var im = g.createImageData(w, h), x, y, i = 0; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var u = Math.abs(x / (w - 1) * 2 - 1), v = y / (h - 1), k = Math.pow(Math.max(0, 1 - u), 1.6) * Math.pow(v, 1.3) * (.8 + .2 * Math.cos(u * 9)); im.data[i++] = im.data[i++] = im.data[i++] = 255 * k; im.data[i++] = 255; } g.putImageData(im, 0, 0); });
      var m = own(new THREE.MeshBasicMaterial({ map: a, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), G = own(new THREE.PlaneGeometry(r * 2, 7).translate(0, 3.5, 0)), o = new THREE.Group();
      [0, 1].forEach(function (i) { var p = new THREE.Mesh(G, m); p.rotation.y = i * PI / 2 + .6; p.layers.set(1); p.renderOrder = 8; o.add(p); }); o.visible = false; keep(o); shafts.push(o); return o;
    }
    function page(n) {
      var x = tex(148, 200, function (g, w, h) { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3141f'; g.font = 'bold 21px ' + SERIF; g.textAlign = 'center'; g.fillText('REPORT ' + n, w / 2, 34); g.fillStyle = '#6b6472'; for (var i = 0; i < 11; i++) g.fillRect(16, 52 + i * 12, (i % 4 === 3 ? .5 : .78 + .12 * Math.sin(i * 7 + n)) * (w - 32), 3); g.strokeStyle = '#d01f2c'; g.lineWidth = 3; g.beginPath(); g.ellipse(w * .5, 100, 46, 15, -.1, 0, 7); g.stroke(); g.font = 'bold 26px ' + SERIF; g.fillStyle = '#d01f2c'; g.fillText('?!', w - 24, 176); });
      var g = own(new THREE.PlaneGeometry(.62, .84, 4, 6)), p = g.attributes.position, i; for (i = 0; i < p.count; i++) p.setZ(i, .05 * Math.sin(p.getY(i) * 5 + p.getX(i) * 2)); var m = new THREE.Mesh(g, own(new THREE.MeshBasicMaterial({ map: x, color: C3.setRGB(1.35, 1.25, 1.1).clone(), side: THREE.DoubleSide, fog: false }))); m.layers.set(1); m.visible = false; return keep(m);
    }
    function boardTexture(big, small, arrow, bg) {
      return tex(1024, 320, function (g, w, h) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#17131c'; g.lineWidth = 14; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#17131c'; g.textAlign = 'center'; var x = arrow ? w * .585 : w / 2, W1 = arrow ? w * .72 : w * .9, px = 120; do { px -= 4; g.font = 'bold ' + px + 'px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; } while (g.measureText(big).width > W1); g.fillText(big, x, 168); g.font = '52px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; g.fillText(small, x, 246); if (arrow) { g.beginPath(); [[40, 160], [130, 74], [130, 128], [214, 128], [214, 192], [130, 192], [130, 246]].forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.fill(); } });
    }
    function props() {
      var i, g, m, c;
      makeFeet();
      REPORTS.forEach(function (d, i) { reports.push({ i: i, d: d, got: false, x: d.x, y: d.y, z: d.z, leg: 0, under: 0, mesh: page(i + 1), shaft: shaft(C3.setRGB(.95, .62, .26).clone(), 1.05) }); });
      carShaft = shaft(C3.setRGB(.2, .75, .85).clone(), 1.9);
      // paper balls: a crumpled sheet
      g = own(new THREE.IcosahedronGeometry(.17, 1)); c = g.attributes.position; for (i = 0; i < c.count; i++) { V.fromBufferAttribute(c, i); var k = 1 + .22 * Math.sin(V.x * 61 + V.y * 37) * Math.cos(V.z * 53); c.setXYZ(i, V.x * k, V.y * k, V.z * k); } g.computeVertexNormals();
      m = own(new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: .9, flatShading: true, emissive: 0x6a5a4a })); for (i = 0; i < 6; i++) { var b = new THREE.Mesh(g, m); b.visible = false; b.castShadow = true; keep(b); balls.push({ m: b, live: 0 }); }
      // scraps of paper
      scraps = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(.16, .2)), own(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })), 160); scraps.count = 0; scraps.layers.set(1); scraps.frustumCulled = false; keep(scraps); for (i = 0; i < 160; i++) { SCR.push({ life: 0 }); scraps.setColorAt(i, C3.setHex([0xfffaf0, 0xf2ead8, 0xffffff, 0xf0b0a8][i % 4]).multiplyScalar(.85)); }
      // cones and boxes of appendices, for the drive
      var pts = [[.01, .62], [.05, .62], [.17, .06], [.25, .06], [.25, 0], [.01, 0]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      var cg = own(new THREE.LatheGeometry(pts, 12)), cp = cg.attributes.position, col = new Float32Array(cp.count * 3); for (i = 0; i < cp.count; i++) { var y = cp.getY(i), wh = y > .27 && y < .43; C3.setHex(wh ? 0xf8f2e6 : 0xff5a1f); col.set([C3.r, C3.g, C3.b], i * 3); } cg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      cones = new THREE.InstancedMesh(cg, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })), 40);
      var bt = tex(256, 192, function (g, w, h) { g.fillStyle = '#b98a58'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(0, 84, w, 24); g.fillStyle = '#2a1a10'; g.textAlign = 'center'; g.font = 'bold 34px "Arial Narrow",Arial,sans-serif'; g.fillText('APPENDIX', w / 2, 58); g.font = '22px "Arial Narrow",Arial,sans-serif'; g.fillText('pages 1 to 412', w / 2, 142); });
      boxes = new THREE.InstancedMesh(own(new THREE.BoxGeometry(.8, .6, .6)), own(new THREE.MeshStandardMaterial({ map: bt, roughness: .85 })), 18);
      var lt = tex(512, 256, function (g, w, h) { g.fillStyle = '#ffc93c'; g.fillRect(0, 0, w, h); g.fillStyle = '#17131c'; for (var x = -h; x < w; x += 72) [0, h - 46].forEach(function (y) { g.beginPath(); g.moveTo(x, y + 46); g.lineTo(x + 36, y + 46); g.lineTo(x + 72, y); g.lineTo(x + 36, y); g.fill(); }); g.fillStyle = '#ffc93c'; g.fillRect(0, 46, w, h - 92); g.fillStyle = '#17131c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 86px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; g.fillText('LIMITATION', w / 2, h / 2 + 4, w - 40); });
      limits = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1.3, .95, .55)), own(new THREE.MeshStandardMaterial({ map: lt, roughness: .55, emissive: 0x4a3408 })), 6);
      offer = keep(new THREE.Mesh(own(new THREE.PlaneGeometry(.42, .54)), own(new THREE.MeshBasicMaterial({ map: tex(168, 216, function (g, w, h) { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3141f'; g.textAlign = 'center'; g.font = 'bold 27px ' + SERIF; g.fillText('ONE', w / 2, 44); g.fillText('FURTHER', w / 2, 76); g.fillText('COMMENT', w / 2, 108); g.fillStyle = '#6b6472'; for (var i = 0; i < 6; i++) g.fillRect(18, 130 + i * 13, (i === 5 ? .4 : .86) * (w - 36), 4); }), color: C3.setRGB(1.2, 1.12, 1).clone(), side: THREE.DoubleSide, fog: false })))); offer.layers.set(1); offer.visible = false;
      [cones, boxes, limits].forEach(function (o) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.visible = false; keep(o); });
      // arrows on the road, along the clear way ahead
      var sh = new THREE.Shape(); [[0, .62], [.95, -.12], [.95, -.62], [0, .12], [-.95, -.62], [-.95, -.12]].forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); });
      chev = new THREE.InstancedMesh(own(new THREE.ShapeGeometry(sh).rotateX(PI / 2)), own(new THREE.MeshBasicMaterial({ color: C3.setRGB(.25, 1.5, 1.6).clone(), side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), 9); chev.layers.set(1); chev.frustumCulled = false; chev.renderOrder = 7; chev.visible = false; keep(chev);
      // the board at the foot of the ramp
      boardTex = [boardTexture('MAJOR REVISIONS', 'ramp closed. please go round again', 1, '#ffc93c'), boardTexture('MINOR REVISIONS', 'ramp still closed. once more, please', 1, '#ffe27a'), boardTexture('ONE FURTHER POINT', 'reviewer 2 has had a thought', 1, '#ffd0b0'), boardTexture('RESUBMIT HERE', 'at your own risk', 0, '#7fe0b8')];
      board = new THREE.Group(); var bm = own(new THREE.MeshBasicMaterial({ map: boardTex[0], fog: false })), bk = own(new THREE.MeshStandardMaterial({ color: 0x241c28, roughness: .7 })); board.face = new THREE.Mesh(own(new THREE.PlaneGeometry(4.7, 1.47)), bm); board.face.rotation.y = PI / 2; board.face.position.set(.06, 1.35, 0); var back = new THREE.Mesh(own(new THREE.BoxGeometry(.08, 1.55, 4.8)), bk); back.position.y = 1.35; board.add(board.face, back);
      board.legs = [-1.9, 1.9].map(function (z) { var l = new THREE.Mesh(own(new THREE.BoxGeometry(.1, 5.4, .1)), bk); l.position.set(-.05, -1.2, z); board.add(l); return l; }); board.position.set(RAMP.x0 - .7, 0, RAMP.z); board.up_ = 0; keep(board);
      // and one at each bend, which only stand there during the drive
      signs = new THREE.Group(); [['SEE METHODS', 'this way, and mind the fountain', -49.6, 15.1, PI], ['SEE SUPPLEMENT', 'across the square', PX + 7.6, 9.6, -PI / 2], ['AS ABOVE', 'main street, again', PX + 2.6, -15.0, 0]].forEach(function (d) { var o = new THREE.Group(), f = new THREE.Mesh(own(new THREE.PlaneGeometry(3.5, 1.09)), own(new THREE.MeshBasicMaterial({ map: boardTexture(d[0], d[1], 1, '#ffc93c'), color: C3.setRGB(.92, .92, .92).clone(), fog: false }))), b = new THREE.Mesh(own(new THREE.BoxGeometry(3.6, 1.18, .07)), bk); f.position.set(0, 1.5, .05); b.position.y = 1.5; o.add(f, b); [-1.4, 1.4].forEach(function (x) { var l = new THREE.Mesh(own(new THREE.BoxGeometry(.09, 1.1, .09)), bk); l.position.set(x, .5, -.02); o.add(l); }); o.position.set(d[2], ground(d[2], d[3]), d[3]); o.rotation.y = d[4]; signs.add(o); }); signs.visible = false; keep(signs);
      // asterisks over heads
      var at = tex(128, 128, function (g) { g.textAlign = 'center'; g.font = 'bold 210px ' + SERIF; g.lineWidth = 14; g.strokeStyle = '#fff6ea'; g.lineJoin = 'round'; g.strokeText('*', 64, 178); g.fillStyle = '#e01f2c'; g.fillText('*', 64, 178); });
      for (i = 0; i < 9; i++) { var s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: at, transparent: true, depthWrite: false, fog: false, color: C3.setRGB(1.25, 1.25, 1.25).clone() }))); s.layers.set(1); s.visible = false; s.renderOrder = 9; keep(s); bub.push(s); }
      // the car
      carO = W.heroCar || (W.makeCar ? W.makeCar() : null);
      if (!carO) { var q = new THREE.Group(), body = new THREE.Mesh(own(new THREE.BoxGeometry(4.3, .7, 1.9).translate(0, .6, 0)), own(new THREE.MeshStandardMaterial({ color: 0xd8475a, roughness: .3 }))); q.add(body); carO = { group: q, wheels: [], setLights: function () {}, size: { L: 4.3, W: 1.9, H: 1.2 }, seat: { x: .25, y: .4, z: .4 } }; }
      car = carO.group; carO.in_ = carO.body || car; if (!car.parent) keep(car);  carO.home = { x: car.position.x || 8, z: car.position.z || -12.7 }; movers.push(car);
    }
    function warm() {                                                               // draw one frame with everything on show, so nothing compiles in the middle of a chase
      var was = added.map(function (o) { return o.visible; }); added.forEach(function (o) { o.visible = true; }); scraps.count = cones.count = boxes.count = limits.count = chev.count = 1; V.set(8, 1, -9);
      [scraps, cones, boxes, limits, chev].forEach(function (o) { o.setMatrixAt(0, M4.makeTranslation(6, 1, -9)); o.instanceMatrix.needsUpdate = true; }); feet.count = 1; feet.setMatrixAt(0, M4);
      RV.concat(NP).forEach(function (a) { a.o.group.position.set(a.home ? a.home.x : a.x, 0, a.home ? a.home.z : a.z); });
      cam.position.set(16, 1.6, -9); cam.lookAt(-10, 1.5, -9); cam.updateProjectionMatrix(); boardTex.forEach(function (x) { try { (ctx.renderer || W.renderer).initTexture(x); } catch (e) {} }); try { W.update(.016, 0); W.render(); } catch (e) {}
      added.forEach(function (o, i) { o.visible = was[i]; }); scraps.count = 0; feet.count = 0; if (W.confettiBurst) try { W.confettiBurst(4, -60, -9, 4); } catch (e) {}
    }
    function burst(x, y, z, n, v) {
      for (var i = 0; i < SCR.length && n > 0; i++) if (SCR[i].life <= 0) { var s = SCR[i], a = rand(0, TAU), q = rand(.3, 1) * v; s.x = x; s.y = y; s.z = z; s.vx = Math.cos(a) * q; s.vz = Math.sin(a) * q; s.vy = rand(1, 3.2) * Math.sqrt(v / 3); s.rx = rand(0, 6); s.ry = rand(0, 6); s.w = rand(-9, 9); s.life = rand(1.2, 2.6); n--; }
    }
    function scrapStep(dt) {
      var n = 0; for (var i = 0; i < SCR.length; i++) { var s = SCR[i]; if (s.life <= 0) continue; s.life -= dt; s.vy -= 5.5 * dt; s.vy *= 1 - 1.6 * dt; s.vx *= 1 - 1.5 * dt; s.vz *= 1 - 1.5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; var gy = ground(s.x, s.z) + .02; if (s.y < gy) { s.y = gy; s.vx = s.vz = s.vy = 0; s.w = 0; s.rx = PI / 2; } s.rx += s.w * dt; s.ry += s.w * .7 * dt; var k = Math.min(1, s.life * 2); scraps.setMatrixAt(n++, M4.compose(V.set(s.x, s.y, s.z), Q.setFromEuler(E3.set(s.rx, s.ry, 0)), S3.set(k, k, k))); }
      scraps.count = n; if (n) scraps.instanceMatrix.needsUpdate = true; scraps.visible = n > 0;
    }

    /* ------------------------------------------------------------ sound. The level's effects are js/newyear/sounds.js, played on the shared kit (fpsfx.js) through SX, its desk.
       SND, engine() and murmur() below are the plain tones there were before it; they are used, all of them, only if either file is missing */
    var SX = null, AIR = { palms: null, neon: [[-34, -16.6], [-28, -16.6], [-12, -16.6], [-5, -16.6], [4.5, -16.6], [12, -16.6], [36, -16.6], [30.5, -16.6], [-30, 16.6], [-6, 16.6], [18, 16.6], [36, 16.6]], cars: null, gull: 5, talk: 7, die: 1 };
    function roll(a, b) { AIR.die = AIR.die * 16807 % 2147483647; return a + AIR.die / 2147483647 * (b - a); }        // its own dice, so that the level's fall as they did before there were gulls
    var AC = null, bus = null, NB = null, eng = null, mur = null;
    function audio() { if (AC) return AC; try { AC = ctx.audio && ctx.audio(); if (!AC) return null; bus = AC.createGain(); bus.gain.value = .42; bus.connect(AC.destination); NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = NB.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; } return AC; }
    function env(g, at, a, peak, d) { g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); }
    function out(x) { if (x === undefined || !AC.createStereoPanner) return bus; var p = AC.createStereoPanner(), c = Math.cos(CS.yaw), s = Math.sin(CS.yaw), dx = x.x - CS.x, dz = x.z - CS.z; p.pan.value = clamp((dx * c - dz * s) / 9, -.8, .8); p.connect(bus); return p; }
    function tone(f0, f1, dur, type, gain, delay, at, atk) { if (!audio()) return; var o = AC.createOscillator(), g = AC.createGain(), w = AC.currentTime + (delay || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, w); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), w + dur); env(g, w, atk || .005, gain, dur); o.connect(g); g.connect(out(at)); o.start(w); o.stop(w + dur + .1); }
    function hiss(type, f0, f1, q, dur, gain, delay, at, atk) { if (!audio()) return; var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), w = AC.currentTime + (delay || 0); s.buffer = NB; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, w); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), w + dur); env(g, w, atk || .005, gain, dur); s.connect(f); f.connect(g); g.connect(out(at)); s.start(w, Math.random()); s.stop(w + dur + .1); }
    var SND = {
      step: function () { hiss('bandpass', 900, 500, 1.2, .05, .10); },
      jump: function () { hiss('bandpass', 500, 1400, 1, .16, .16); }, land: function () { tone(120, 60, .1, 'sine', .3); hiss('lowpass', 700, 200, .7, .08, .2); },
      paper: function (p) { for (var i = 0; i < 4; i++) hiss('highpass', 2600 + i * 500, 1800, .8, .05 + .03 * i, .16, i * .045, p); },
      throwing: function () { hiss('bandpass', 700, 2200, 1.6, .17, .3); }, swat: function () { hiss('bandpass', 400, 1500, 1.4, .16, .4); },
      thump: function (p) { tone(190, 55, .2, 'triangle', .6, 0, p); hiss('lowpass', 1600, 300, .8, .1, .5, 0, p); },
      boing: function (p) { tone(150, 420, .3, 'triangle', .32, .02, p, .02); },
      notice: function (p) { tone(1174, 1174, .1, 'square', .07, 0, p); tone(1760, 1760, .2, 'square', .07, .08, p); },
      pick: function (n) { var sc = [0, 4, 7, 11, 14, 16]; for (var i = 0; i < 4; i++) { var f = 349.23 * Math.pow(2, (sc[Math.min(5, i + (n > 3 ? 1 : 0))] + n * 2 - 2) / 12); tone(f, f, .32, 'triangle', .3, i * .075); tone(f * 2, f * 2, .2, 'sine', .1, i * .075); } SND.paper(); },
      hurt: function () { tone(330, 110, .32, 'sawtooth', .22); tone(312, 98, .36, 'sawtooth', .2, .02); SND.thump(); },
      stage: function () { [0, 7, 12].forEach(function (s, i) { var f = 220 * Math.pow(2, s / 12); tone(f, f, .5, 'sawtooth', .10, i * .11, undefined, .02); }); },
      door: function () { tone(140, 70, .12, 'triangle', .5); hiss('lowpass', 900, 250, .8, .09, .5); tone(90, 60, .1, 'triangle', .4, .16); },
      crash: function () { tone(110, 45, .3, 'sawtooth', .35); hiss('bandpass', 1900, 500, .7, .28, .7); hiss('highpass', 4200, 2500, 1, .35, .16, .05); },
      cone: function (p) { tone(420, 170, .12, 'triangle', .3, 0, p); }, box: function (p) { hiss('lowpass', 900, 200, .8, .16, .5, 0, p); SND.paper(p); },
      radio: function () { hiss('bandpass', 1200, 3200, 5, .3, .14); tone(880, 880, .08, 'sine', .08, .3); },
      launch: function () { hiss('bandpass', 300, 2400, .8, 1.3, .5, 0, undefined, .4); tone(70, 230, 1.6, 'sawtooth', .12, 0, undefined, .3); },
      splash: function () { hiss('lowpass', 3800, 260, .7, 1.7, 1, 0, undefined, .02); hiss('bandpass', 900, 2400, 1, .9, .4, .12); tone(80, 38, .5, 'sine', .7); },
      accept: function () { [0, 4, 7, 12, 16, 19].forEach(function (s, i) { var f = 220 * Math.pow(2, s / 12); tone(f, f, 1.6, 'sawtooth', .07, i * .07, undefined, .03); tone(f * 2, f * 2, 1.2, 'triangle', .09, i * .07); }); },
      reject: function () { [0, -1, -2, -3].forEach(function (s, i) { var f = 196 * Math.pow(2, s / 12); tone(f, i === 3 ? f * .94 : f, i === 3 ? 1.4 : .34, 'sawtooth', .16, i * .36, undefined, .03); tone(f / 2, f / 2, i === 3 ? 1.4 : .34, 'triangle', .22, i * .36); }); },
      stamp: function () { tone(100, 45, .25, 'sine', .9); hiss('lowpass', 1500, 200, .8, .12, .8); }
    };
    function riff(f, a) { try { var R = window.Riff; if (R && typeof R[f] === 'function') return R[f](a); } catch (e) {} return false; }
    function drums() { if (riff('newyearDrive', true)) return; var R = window.Riff; if (R && R.has && R.has('newyear2') && !(R.playing && R.style === 'newyear2')) try { ctx.music('newyear2'); } catch (e) {} }      // the drive's track: a change-up on the next bar line, or from cold
    // something happened: n is its sound on the desk, at a if a is a place; was: which of the old tones stands in for it ('-' none; left out, the one of the same name)
    function snd(n, a, o, was) { try { if (SX) SX.ev(n, a, o); else if (SND[was || n]) SND[was || n](a); } catch (e) {} }
    // a foot comes down: his, every other one a little softer, or a reviewer's near by
    function footfall(a) {
      if (a.act === 'hit' || a.act === 'down' || a.act === 'getup') return;
      if (a === P) { if (mode !== 'play' || P.air || !(P.v > 1)) return; if (SX) SX.bed(ground(P.x, P.z) > .07 ? 'step.pave' : 'step.wet', null, { gain: clamp(.5 + P.v / RUN * .5, .5, 1) * (Math.floor(P.ph / PI) & 1 ? .6 : .8) }); else snd('step'); return; }
      if (SX && a.r !== undefined && (mode === 'intro' || mode === 'play') && a.v > .6 && a.mode !== 'fly' && a.mode !== 'down' && a.far <= earT && Math.hypot(a.x - CS.x, a.z - CS.z) < 13) SX.bed('step.them', a, { gain: clamp(.5 + a.v * .1, .5, 1.1) * (Math.floor(a.ph / PI) & 1 ? .8 : 1) });
    }
    // a reviewer has seen him. One of them says so, now and then; the others click a pen. In the drive there is no time: they leap
    var hmT = 0, penT = 0, earT = 99;      // earT: how far off the second nearest walker is; only those two are heard, or nine of them are a hailstorm
    function noticed(r) {
      if (!SX) { snd('notice', r); return; } if (mode === 'drive') return;
      if (T >= hmT && !(r.hm > T)) { snd('notice', r); r.hm = T + 14; hmT = T + 2.5; penT = T + .7; } else if (T >= penT) { SX.bed('pen', r); penT = T + .7; }
    }
    function picked(n) { if (!SX) { snd('pick', n); return; } snd('pick'); [[-7, -3, 0], [-5, 0, 2], [-3, 0, 5], [0, 5, 9], [0, 5, 9, 12]][clamp(n, 1, 5) - 1].forEach(function (k, i) { snd('chime', null, { pitch: k, delay: .1 + i * .085, gain: .85 }); }); }
    function radio(i, wait) { snd('radio', null, { variant: [0, 1, 0, 2, 0, 2][i % 6], pitch: [0, 0, 5, 1.5, -5, -2][i % 6], delay: wait || 0 }); }
    function speed() { return clamp(.45 + Math.abs(D.vF) / 26, .45, 1.1); }
    function engine(on, wait) {
      if (SX) { SX.engine(on, wait); return; }
      if (!on) { if (eng) { try { eng.g.gain.setTargetAtTime(0, AC.currentTime, .12); eng.sq.gain.setTargetAtTime(0, AC.currentTime, .05); eng.n.forEach(function (o) { o.stop(AC.currentTime + .8); }); } catch (e) {} eng = null; } return; }
      if (eng || !audio()) return; try { var o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), s = AC.createBufferSource(), sf = AC.createBiquadFilter(), sg = AC.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(bus); s.buffer = NB; s.loop = true; sf.type = 'bandpass'; sf.Q.value = 7; sf.frequency.value = 1050; sg.gain.value = 0; s.connect(sf); sf.connect(sg); sg.connect(bus); o1.start(); o2.start(); s.start(); eng = { a: o1, b: o2, f: f, g: g, sf: sf, sq: sg, n: [o1, o2, s] }; } catch (e) { eng = null; }
    }
    function engineSet(v, thr, slip) { if (!eng) return; var w = AC.currentTime, g = v < 7 ? v / 7 : v < 14 ? .45 + (v - 7) / 14 : .5 + (v - 14) / 16, hz = 44 + 62 * g; eng.a.frequency.setTargetAtTime(hz, w, .06); eng.b.frequency.setTargetAtTime(hz * .502, w, .06); eng.f.frequency.setTargetAtTime(260 + 620 * g + 380 * thr, w, .08); eng.g.gain.setTargetAtTime(.13 + .09 * thr, w, .1); eng.sq.gain.setTargetAtTime(clamp(slip, 0, 1) * .32, w, .05); eng.sf.frequency.setTargetAtTime(900 + v * 16, w, .1); }
    // every frame: what goes on by itself. Near things louder, all of it under the music, nothing at all with the music off
    function beds(dt, sd) {
      var nd = 99, nr = null, w1 = 99; earT = 99; RV.forEach(function (r) { var d = r.far = Math.hypot(r.x - P.x, r.z - P.z); if (r.mode !== 'down' && d < nd) { nd = d; nr = r; } if (r.v > .6 && r.mode !== 'fly' && r.mode !== 'down') { if (d < w1) { earT = w1; w1 = d; } else if (d < earT) earT = d; } }); var talk = mode === 'play' ? clamp(1 - nd / 14, 0, .8) : mode === 'intro' ? .8 : 0;
      if (!SX) { if (mode === 'drive') engineSet(Math.abs(D.vF), Math.max(0, input().y), D.slip); murmur(talk); return; }
      var x = CS.x, z = CS.z, road = mode === 'drive', sea = mode === 'jump' || mode === 'end' ? 1 : .1 + .9 * Math.exp(-Math.max(0, x + 60) / 16), v = Math.abs(D.vF), foot = !road && mode !== 'jump' && mode !== 'end', b, d, i, c;
      function near(l, far) { b = null; d = far; for (i = 0; i < l.length; i++) { c = Math.hypot(l[i][0] - x, l[i][1] - z); if (c < d) { d = c; b = l[i]; } } return b && { x: b[0], y: 3, z: b[1] }; }
      if (!AIR.palms) { AIR.palms = []; AIR.cars = []; COL.forEach(function (c) { var l = c.kind === 'palm' ? AIR.palms : c.kind === 'car' ? AIR.cars : null; if (l) l.push([(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2]); }); }
      var pp = near(AIR.palms, 30); SX.loop('palms', (road || foot) && pp ? (.3 + .7 * clamp(1.25 - d / 8, 0, 1)) * (road ? .5 : 1) : 0, pp); var np = foot ? near(AIR.neon, 13) : null; SX.loop('neon', np ? Math.pow(1 - d / 13, 1.2) : 0, np);
      SX.loop('surf', sea * (mode === 'jump' ? .4 : road ? .8 : 1), { x: x - 20, y: 0, z: z }); d = Math.hypot(x, z); SX.loop('fountain', road || foot ? clamp(1.2 - d / 15, 0, 1) * (road ? .6 : 1) : 0, { x: 0, y: 1, z: 0 });
      SX.loop('murmur', mode === 'dead' && !D.in ? .7 : talk * (mode === 'intro' ? 2.1 : 1.2), nr); if (road || mode === 'jump') SX.drive(dt, road ? v : -1, road ? Math.max(0, D.thr || 0) : J.g < .25 ? 1 : .12, slow, road ? 1 : .8);
      D.scr = Math.max(0, (D.scr || 0) - dt * 4); SX.loop('spray', road ? Math.pow(clamp(v / 17, 0, 1.1), 1.3) * (gag ? .4 : 1) : 0, null, (v / 17 - .7) * 7 - (gag ? 9 : 0)); SX.loop('skid', road && v > 2 ? clamp(D.slip, 0, 1) : 0, null, clamp(v / 17, 0, 1) * 4 - 2); SX.loop('scrape', road ? clamp(D.scr, 0, 1) : 0);
      SX.loop('hang', mode === 'jump' ? clamp((1 - slow) * 1.25, 0, 1) : 0); SX.loop('bob', mode === 'end' ? clamp(modeT - .6, 0, 1) : 0);
      if ((AIR.gull -= dt) < 0) { AIR.gull = roll(9, 18); if (x < -22 && mode !== 'jump') SX.bed('gull', { x: x - 9, y: 8, z: z + roll(-9, 9) }, { gain: Math.max(.35, sea) }); }
      if (foot && (AIR.talk -= dt) < 0) { AIR.talk = 1.5; var cp = near(AIR.cars, 9); if (cp && mode === 'play') { AIR.talk = roll(16, 26); SX.bed('talk', cp); } }
    }
    function murmur(k) { if (!AC && !k) return; if (!mur && k > 0 && audio()) try { var s = AC.createBufferSource(), f = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); s.buffer = NB; s.loop = true; s.playbackRate.value = .5; f.type = 'bandpass'; f.frequency.value = 430; f.Q.value = 2.4; f2.type = 'peaking'; f2.frequency.value = 700; f2.gain.value = 9; f2.Q.value = 3; g.gain.value = 0; l.frequency.value = 3.1; lg.gain.value = 150; l.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(f2); f2.connect(g); g.connect(bus); s.start(); l.start(); mur = { g: g, n: [s, l] }; } catch (e) { mur = null; } if (mur) { mur.g.gain.setTargetAtTime(k * .3, AC.currentTime, .3); if (k < 0) { mur.n.forEach(function (o) { try { o.stop(); } catch (e) {} }); mur = null; } } }

    /* ------------------------------------------------------------ the page: status, significance, task, subtitles, marker, Figure 1, cards, touch pad */
    var root = null, U = {}, figT = 0, bags = {}, sayT = 0, sayP = 0, sayA = 0, Qs = [], quiet = 0, taskS = '';
    function el(cls, html, p) { var e = document.createElement('div'); e.className = cls; if (html) e.innerHTML = html; (p || root).appendChild(e); return e; }
    var CSS = '.nys{position:absolute;inset:0;overflow:hidden;z-index:30;color:' + INK + ';font-family:' + SERIF + ';line-height:1.2;user-select:none;-webkit-user-select:none;pointer-events:none;text-shadow:0 1px 9px rgba(16,6,22,.9),0 0 2px rgba(16,6,22,.8);text-align:left}' +
      '.nys *{box-sizing:border-box}.nys-sh{position:absolute;left:0;right:0;top:0;height:13em;background:radial-gradient(ellipse 26em 11em at 5em 3.4em,rgba(20,7,30,.72),rgba(20,7,30,.5) 45%,rgba(20,7,30,0)),radial-gradient(ellipse 17em 9.5em at calc(100% - 4em) 3em,rgba(20,7,30,.72),rgba(20,7,30,.5) 45%,rgba(20,7,30,0)),radial-gradient(ellipse 30em 6em at 50% 2.6em,rgba(20,7,30,.62),rgba(20,7,30,.4) 50%,rgba(20,7,30,0)),linear-gradient(rgba(20,7,30,.5),rgba(20,7,30,0) 80%)}.nys-st{position:absolute;left:2.2em;top:1.7em}.nys-st i{font-size:1em;font-style:normal}.nys-st b{display:block;font-weight:400;font-size:1.9em;margin:.02em 0 .2em -.03em}.nys-st canvas{display:block;width:14.6em;height:.75em}.nys-st span{display:block;margin-top:.3em;font-size:1em}.nys-st .h{color:#ff6a62;font-size:1.5em;margin-top:.1em;line-height:1.1;letter-spacing:.14em}.nys-st .h s{text-decoration:none;color:rgba(251,241,228,.38)}' +
      '.nys-sg{position:absolute;right:2.2em;top:1.5em;text-align:right}.nys-sg i{font-size:1em;font-style:normal}.nys-sg b{display:block;height:1.1em;font-weight:700;font-size:2.7em;line-height:1.1em;color:#ff5750}.nys-sg b.n{font-weight:400;font-style:italic;font-size:2em;height:1.485em;line-height:1.3em;color:' + INK + '}.nys-sg span{display:block;font-size:1em}.nys-sg.up b{animation:nysp .5s}@keyframes nysp{40%{transform:scale(1.6)}}' +
      '.nys-tk{position:absolute;left:0;right:0;top:1.75em;text-align:center;padding:0 19em;transition:opacity .4s}.nys-tk b{display:block;font-weight:400;font-size:1.5em}.nys-tk span{display:block;font-size:1.12em;margin-top:.15em}.nys-tk.new b{animation:nyst .7s}@keyframes nyst{0%{transform:translateY(.6em) scale(1.25);opacity:0}}' +
      '.nys-sub{text-wrap:balance;position:absolute;left:0;right:0;bottom:2.3em;text-align:center;padding:0 20em;font-size:1.22em;line-height:1.42;transition:opacity .25s;opacity:0}.nys-sub span{background:rgba(20,7,30,.68);padding:.12em .55em .2em;-webkit-box-decoration-break:clone;box-decoration-break:clone}' +
      '.nys-kb{position:absolute;left:0;right:0;top:6em;text-align:center;font-size:1.14em}.nys-kb span{display:inline-block;margin:0 .2em;padding:.3em .8em .36em;background:rgba(20,7,30,.8);border:1px solid rgba(251,241,228,.4);transition:opacity .5s}.nys-kb b{font-weight:700;color:#ffd98a;margin-right:.45em}.nys-kb .ok{opacity:0}' +
      '.nys-mk{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;font-size:.95em;will-change:transform}.nys-mk svg{display:block;width:1.7em;height:1.7em;margin:0 auto .1em;filter:drop-shadow(0 1px 4px rgba(16,6,22,.9))}.nys-mk span{background:rgba(23,12,30,.6);padding:.1em .5em .15em}' +
      '.nys-fg{position:absolute;left:1.75em;bottom:1.75em;width:16.4em;height:11.9em;box-shadow:0 .2em 1.2em rgba(16,6,22,.55)}.nys-ask{position:absolute;left:50%;bottom:6.2em;transform:translateX(-50%);font-size:1.25em;padding:.35em .9em;background:rgba(23,12,30,.62);border:1px solid rgba(251,241,228,.55)}' +
      '.nys button{font:inherit;color:' + INK + ';background:rgba(23,12,30,.45);border:1px solid rgba(251,241,228,.5);border-radius:0;pointer-events:auto;cursor:pointer;touch-action:none;text-shadow:inherit;padding:.25em .8em;margin:0}.nys-skip{position:absolute;right:2.2em;bottom:1.75em;font-size:.9em!important}.nys-skip:focus-visible{outline:2px solid ' + INK + '}' +
      '.nys-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;transition:opacity .7s;background:linear-gradient(rgba(30,12,44,.42),rgba(30,12,44,.18) 60%,rgba(30,12,44,.5))}.nys-card .s{width:min(84%,62em);margin-bottom:-.6em}.nys-card .s.w{width:min(62%,46em)}'+
      '.nys-card.e{align-items:flex-start;padding-left:7%}.nys-card.e .s{align-self:center;margin-left:-7%;margin-bottom:.4em}.nys.nar .nys-card.e{align-items:center;padding-left:0}.nys.nar .nys-card.e .s{margin-left:0}.nys-card .f{font-style:italic;font-size:1.25em;margin-bottom:1.1em}' +
      '.nys-card table{border-collapse:collapse;font-size:1.08em;border-top:2px solid ' + INK + ';border-bottom:2px solid ' + INK + ';text-shadow:0 1px 8px #160620;background:rgba(23,10,32,.42)}.nys-card td{padding:.2em 1.1em}.nys-card td:last-child{text-align:right}.nys-card tr:first-child td{border-bottom:1px solid rgba(251,241,228,.7);font-style:italic}.nys-card .k{margin-top:1.4em;font-size:1.1em}' +
      '.nys-pad{position:absolute;left:1.4em;bottom:1.6em;width:9.4em;height:9.4em;border-radius:50%;border:1px solid rgba(251,241,228,.5);background:rgba(23,12,30,.35);pointer-events:auto;touch-action:none}.nys-pad i{position:absolute;left:50%;top:50%;width:3.8em;height:3.8em;margin:-1.9em 0 0 -1.9em;border-radius:50%;background:rgba(251,241,228,.55)}.nys-b1,.nys-b2{position:absolute!important;border-radius:50%!important;width:5.3em;height:5.3em;padding:0!important}.nys-b1{right:1.4em;bottom:4.4em}.nys-b2{right:6.6em;bottom:1.5em}' +
      '.nys.off .nys-pad,.nys.off .nys-b1,.nys.off .nys-b2{display:none}.nys.touch .nys-fg{left:auto;right:1.4em;bottom:auto;top:7.4em;width:11em;height:8em}.nys.touch .nys-skip{left:50%;right:auto;bottom:.9em;transform:translateX(-50%)}.nys.touch:not(.bars) .nys-sub{bottom:auto;top:9.6em}.nys.touch .nys-ask{bottom:16em}.nys.nar .nys-tk{top:9.6em;padding:0 1.4em}.nys.nar .nys-kb{top:13.6em}.nys.nar.touch:not(.bars) .nys-sub{top:17em}.nys.nar .nys-sub{padding:0 1.4em}.nys.nar .nys-fg{display:none}.nys.nar .nys-card table{font-size:.95em}.nys-lb{position:absolute;left:0;right:0;height:9%;background:#0c0610;transition:transform .6s}';
    var ARROW = '<svg viewBox="0 0 24 24"><path d="M12 21 3 9h5.5V3h7v6H21z" fill="#ffd98a" stroke="#2a1030" stroke-width="1.2"/></svg>';
    function build() {
      root = document.createElement('div'); root.className = 'nys' + (ctx.touch ? ' touch' : ''); var s = document.createElement('style'); s.textContent = CSS; root.appendChild(s); host.appendChild(root);
      U.sh = el('nys-sh'); U.st = el('nys-st', '<i>Manuscript 2027-0101</i><b></b><canvas width="468" height="24"></canvas><span></span><span class="h"></span>'); U.name = U.st.querySelector('b'); U.bar = U.st.querySelector('canvas'); U.cnt = U.st.querySelectorAll('span')[0]; U.h = U.st.querySelectorAll('span')[1];
      U.sg = el('nys-sg', '<i></i><b></b><span></span>'); U.sgt = U.sg.querySelector('i'); U.star = U.sg.querySelector('b'); U.pv = U.sg.querySelector('span');
      U.tk = el('nys-tk', '<b></b><span></span>'); U.tk.setAttribute('aria-live', 'polite'); U.sub = el('nys-sub', '<span></span>'); U.subt = U.sub.firstChild; U.sub.setAttribute('aria-live', 'polite'); U.mk = el('nys-mk', ARROW + '<span></span>'); U.mka = U.mk.querySelector('svg'); U.mkt = U.mk.querySelector('span'); U.mk.style.display = 'none';
      U.fig = document.createElement('canvas'); U.fig.className = 'nys-fg'; U.fig.width = 524; U.fig.height = 380; root.appendChild(U.fig); U.ask = el('nys-ask'); U.ask.style.display = 'none';
      if (ctx.touch) { U.pad = el('nys-pad', '<i></i>'); U.nub = U.pad.firstChild; U.b1 = button('nys-b1', 'REBUT'); U.b2 = button('nys-b2', 'JUMP'); }
      U.skip = button('nys-skip', ctx.touch ? 'SKIP' : 'SKIP (Esc)'); U.skip.setAttribute('aria-label', 'Skip to the usual town'); U.last = {};
    }
    function button(c, s) { var b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = s; root.appendChild(b); return b; }
    function put(k, e, s) { if (U.last[k] !== s) { U.last[k] = s; e.innerHTML = s; return true; } return false; }
    function show(v) { root.classList.toggle('off', !v); ['sh', 'st', 'sg', 'tk', 'fig', 'kb'].forEach(function (k) { if (U[k]) U[k].style.visibility = v ? '' : 'hidden'; }); if (!v) U.mk.style.display = U.ask.style.display = 'none'; }
    function bag(k) { var l = LINES[k], b = bags[k] = bags[k] || { l: [], last: -1 }; if (!b.l.length) { l.forEach(function (s, i) { if (i !== b.last || l.length < 2) b.l.push(i); }); b.l.sort(function () { return Math.random() - .5; }); } b.last = b.l.pop(); return l[b.last]; }
    // subtitles: pri 0 chatter (dropped if anything is showing or spoke lately), 1 worth saying, 2 now
    // A line of priority 2 gets 2.6 s before the next one, which waits its turn
    function say(s, pri, dur) {
      if (!root || (pri < 2 && sayT > 0 && sayP >= pri) || (pri === 0 && quiet > 0)) return false; if (pri > 1 && sayT > 0 && sayP > 1 && sayA < 2.6) { if (Qs.length < 2) Qs.push([s, dur]); return true; }
      U.subt.textContent = s; U.sub.style.opacity = 1; sayT = dur || clamp(1.6 + s.length * .045, 2.6, 5.5); sayP = pri; sayA = 0; quiet = 5; self.debug.said.push(s); return true;
    }
    function hushed() { sayT = 0; Qs.length = 0; U.sub.style.opacity = 0; }
    function subs(dt) { if (quiet > 0) quiet -= dt; sayA += dt; if (sayT > 0) { sayT -= dt; if (sayT <= 0) U.sub.style.opacity = 0; } if (Qs.length && (sayT <= 0 || sayA >= 2.6)) { var q = Qs.shift(); sayT = 0; say(q[0], 2, q[1]); } }
    function chat(k) { if (sayT <= 0 && quiet <= 0) say(bag(k), 0); }
    function task(a, b) { if (taskS === a + b) return; taskS = a + b; U.tk.querySelector('b').textContent = a; U.tk.querySelector('span').textContent = b || ''; U.tk.classList.remove('new'); void U.tk.offsetWidth; U.tk.classList.add('new'); }
    function keyword(k, touch) { return ctx.touch ? touch : k; }
    // the controls, in a row of their own: each goes once it has been used and has been up long enough to read
    var KB = { l: [], t: 0, life: 0 };
    function keysRow(l, life) { if (U.kb) U.kb.remove(); U.kb = null; KB.l = l; KB.t = 0; KB.life = life; if (l.length) { U.kb = el('nys-kb', l.map(function (k) { return '<span><b>' + k[0] + '</b>' + k[1] + '</span>'; }).join('')); KB.e = U.kb.querySelectorAll('span'); } }
    function keysTick(dt) { if (!U.kb) return; KB.t += dt; var left = 0; KB.l.forEach(function (k, i) { if (!k.used && k[2]()) k.used = true; var gone = k.used && KB.t > 5; if (!gone) left++; if (gone && !k.gone && KB.e[i]) { k.gone = true; KB.e[i].className = 'ok'; } }); if (!left || KB.t > KB.life) keysRow([], 0); }
    function footKeys() { keysRow([[keyword('W A S D', 'Stick'), 'run', function () { return P.v > 2; }], [keyword('Space', 'JUMP'), 'jump', function () { return P.air; }], [keyword('F', 'REBUT'), 'rebut a reviewer', function () { return P.cool > 0; }], [keyword('Q E', 'Drag'), 'look round', function () { return CS.drag > 0; }]], 24); }
    function roadKeys() { keysRow([[keyword('W', 'Stick'), 'drive', function () { return D.vF > 6; }], [keyword('A D', 'Left, right'), 'steer', function () { return Math.abs(input().x) > .3; }]].concat(ctx.touch ? [] : [['S', 'brake', function () { return K.down; }], ['Space', 'handbrake', function () { return K.jump; }]]), 10); }
    function hud(dt) {
      keysTick(dt);
      var day = DAY0 + Math.floor(runT), nm = mode === 'drive' ? (CO.final ? 'Resubmitted' : ['Major revision', 'Minor revision', 'Further revision'][D.lap]) : stage === 'a' ? 'Under review' : stage === 'b' ? 'Under heavy review' : 'Revise and resubmit'; put('n', U.name, nm);
      put('c', U.cnt, got + ' of 5 reports in. Day ' + day + '.'); var h = '', i; for (i = 0; i < MAXH; i++) h += i < P.hearts ? '\u2665' : '<s>\u2665</s>'; put('h', U.h, h);
      put('sg', U.sgt, mode === 'drive' ? 'Speed' : 'Significance');
      if (mode === 'drive') { var kph = Math.round(Math.abs(D.vF)); if (figT <= dt) { U.star.className = 'n'; put('s', U.star, kph + ' m/s'); put('p', U.pv, '95% CI ' + Math.max(0, kph - 11) + ' to ' + (kph + 27)); } }
      var after = RV.filter(function (r) { return r.mode === 'chase' || r.mode === 'notice'; }).length, sig = Math.max(stars, after > 2 && stage !== 'a' ? 2 : after ? 1 : 0);      // never 'nobody is worried' while somebody is
      if (mode === 'play' && put('s', U.star, ['n.s.', '*', '**', '***'][sig])) { U.star.className = sig ? '' : 'n'; put('p', U.pv, ['nobody is worried', 'p &lt; 0.05', 'p &lt; 0.01', 'p &lt; 0.001'][sig]); U.sg.classList.remove('up'); void U.sg.offsetWidth; if (sig) U.sg.classList.add('up'); }
      var frac = mode === 'drive' ? total() / (CO.wrap * (LAPS - 1) + CO.len) : got / 5, key = Math.round(frac * 100); if (U.last.b !== key) { U.last.b = key; var g = U.bar.getContext('2d'); g.clearRect(0, 0, 468, 24); g.fillStyle = 'rgba(251,241,228,.55)'; g.fillRect(2, 10, 464, 4); g.fillStyle = RED; g.fillRect(2, 8, 464 * frac, 8); g.fillStyle = INK; for (i = 0; i <= 5; i++) g.fillRect(Math.min(464, i * 92.8), 1, 4, 22); }
      var clearSky = mode === 'drive' && CO.final && D.s > CO.foot - 34; if (U.last.tkv !== clearSky) { U.last.tkv = clearSky; U.tk.style.opacity = clearSky ? 0 : 1; }      // the board over the ramp says it from here
      figT -= dt; if (figT <= 0 && U.fig.offsetWidth) { figT = .12; if (mode === 'drive') figureTwo(); else figureOne(); }
    }
    function serif(g, s, x, y, px, st, al, c) { g.font = st + ' ' + px + 'px ' + SERIF; g.textAlign = al || 'left'; g.fillStyle = c || '#1d1a20'; g.fillText(s, x, y); }
    function figureBase() { var g = U.fig.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, 262, 190); g.strokeStyle = '#1d1a20'; g.lineWidth = 1; return g; }
    function figureOne() {                                                          // who is after you, and what you are after
      var g = figureBase(), l = 40, r = 248, tp = 14, b = 132, x0 = Math.round(P.x - 15), x1 = x0 + 24, z0 = -17, z1 = 5; function X(v) { return l + (v - x0) / (x1 - x0) * (r - l); } function Y(v) { return tp + (v - z0) / (z1 - z0) * (b - tp); }
      g.beginPath(); g.moveTo(l + .5, tp); g.lineTo(l + .5, b + .5); g.lineTo(r, b + .5); g.stroke();
      for (var v = Math.ceil(x0 / 5) * 5; v <= x1; v += 5) { var u = Math.round(X(v)) + .5; g.beginPath(); g.moveTo(u, b); g.lineTo(u, b + 5); g.stroke(); serif(g, String(v).replace('-', '\u2212'), u, b + 16, 10, '400', 'center'); } [0, -7, -14].forEach(function (v) { var u = Math.round(Y(v)) + .5; g.beginPath(); g.moveTo(l - 5, u); g.lineTo(l, u); g.stroke(); serif(g, String(v).replace('-', '\u2212'), l - 8, u + 3.5, 10, '400', 'right'); });
      g.save(); g.beginPath(); g.rect(l, 4, r - l + 10, b - 4); g.clip();
      var C = RV.filter(function (o) { return o.mode === 'chase' || o.mode === 'notice'; }); if (C.length > 1) { var mx = 0, mz = 0, sx = 0, sz = 0; C.forEach(function (o) { mx += o.x / C.length; mz += o.z / C.length; }); C.forEach(function (o) { sx += Math.pow(o.x - mx, 2) / C.length; sz += Math.pow(o.z - mz, 2) / C.length; }); g.fillStyle = 'rgba(29,26,32,.08)'; g.beginPath(); g.ellipse(X(mx), Y(mz), 10 + Math.sqrt(sx) * 2 * (r - l) / 24, 10 + Math.sqrt(sz) * 2 * (b - tp) / 22, 0, 0, 7); g.fill(); g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); }
      g.fillStyle = '#c8871a'; reports.forEach(function (o) { if (o.got || (o.i > 1 && stage === 'a')) return; var u = clamp(X(o.x), l + 7, r), v = Y(o.z); g.beginPath(); g.moveTo(u, v - 6); g.lineTo(u + 5.5, v + 4); g.lineTo(u - 5.5, v + 4); g.fill(); }); if (stage === 'c') { g.fillRect(X(D.x) - 6, Y(D.z) - 3, 12, 6); }
      g.strokeStyle = '#b3141f'; g.lineWidth = 1.8; RV.forEach(function (o) { var u = X(o.x), v = Y(o.z), k = 4; g.globalAlpha = o.mode === 'down' ? .35 : 1; g.beginPath(); g.moveTo(u - k, v - k); g.lineTo(u + k, v + k); g.moveTo(u - k, v + k); g.lineTo(u + k, v - k); g.stroke(); }); g.globalAlpha = 1; g.strokeStyle = '#1d1a20'; g.beginPath(); g.arc(X(P.x), Y(P.z), 4.5, 0, 7); g.stroke(); g.restore();
      serif(g, 'Figure 1.', 12, 166, 12, '700'); serif(g, 'Author (\u25cb), reviewers (\u00d7),', 67, 166, 12, '400'); serif(g, (stage === 'c' ? 'and a car (\u25ac). ' : 'reports (\u25b2). ') + (C.length > 1 ? 'Ellipse: 95%, and closing.' : ''), 12, 181, 12, 'italic 400');
    }
    function figureTwo() {
      var g = figureBase(); function X(v) { return 26 + (v + 62) / 76 * 212; } function Y(v) { return 72 + v * 4.1; } g.lineWidth = 9; g.strokeStyle = '#d9d0bd'; g.lineJoin = 'round'; function path(a, b) { g.beginPath(); for (var i = a; i <= b; i += 2) { var p = CO.p[Math.min(CO.len, i)]; if (i === a) g.moveTo(X(p.x), Y(p.z)); else g.lineTo(X(p.x), Y(p.z)); } g.stroke(); }
      path(0, CO.len); g.lineWidth = 3; g.strokeStyle = '#b3141f'; path(0, CO.final ? Math.floor(D.best) : Math.min(CO.wrap, Math.floor(D.best))); g.fillStyle = '#c8871a'; g.beginPath(); g.moveTo(X(RAMP.x1) - 4, Y(RAMP.z) - 8); g.lineTo(X(RAMP.x0) + 2, Y(RAMP.z) + 5); g.lineTo(X(RAMP.x1) - 4, Y(RAMP.z) + 5); g.fill(); g.strokeStyle = '#1d1a20'; g.lineWidth = 2; g.fillStyle = PAPER; g.beginPath(); g.arc(X(D.x), Y(D.z), 5, 0, 7); g.fill(); g.stroke();
      serif(g, 'main street', X(-20), Y(-10) + 18, 10, 'italic 400', 'center', '#6b6472'); serif(g, 'Figure 2.', 12, 166, 12, '700'); serif(g, 'The road to acceptance.', 67, 166, 12, '400'); serif(g, 'Not to scale. Nothing here is.', 12, 181, 12, 'italic 400');
    }
    function marker() {                                                             // one arrow, for the one thing to do next
      var g = null, name = '', y = 2.2, i, best = 1e9, d;
      if (mode === 'play') { if (stage === 'c') { g = D; name = 'The car'; y = 2.5; } else for (i = 0; i < reports.length; i++) { var o = reports[i]; if (o.got || (stage === 'a' && i > 1)) continue; d = Math.hypot(o.x - P.x, o.z - P.z) + (i === 4 && got < 4 ? 60 : 0); if (d < best) { best = d; g = o; name = 'Report'; y = o.y + .75; } } }
      if (!g) { U.mk.style.display = 'none'; return; } d = Math.hypot(g.x - P.x, g.z - P.z); if (d < 2.2 && stage !== 'c') { U.mk.style.display = 'none'; return; }
      V.set(g.x, y, g.z).applyMatrix4(cam.matrixWorldInverse); var front = V.z < -.1; V.applyMatrix4(cam.projectionMatrix); var x = V.x, yy = V.y, a = 0, em = parseFloat(root.style.fontSize) || 16; if (!front || Math.abs(x) > .9 || Math.abs(yy) > .8) { V.set(g.x, y, g.z).applyMatrix4(cam.matrixWorldInverse); var an = Math.atan2(V.y * .3 + (V.z > 0 ? -Math.abs(V.z) * .15 : 0), V.x), c = Math.cos(an), s = Math.sin(an), k = Math.min(.88 / Math.abs(c || 1e-5), .42 / Math.abs(s || 1e-5)); x = c * k; yy = s * k; a = Math.atan2(-s, c) - PI / 2; }
      U.mk.style.display = ''; U.mk.style.transform = 'translate(' + clamp((x * .5 + .5) * size.w, 3.2 * em, size.w - 3.2 * em).toFixed(1) + 'px,' + ((-yy * .5 + .5) * size.h - 2.9 * em).toFixed(1) + 'px) translate(-50%,0)'; U.mka.style.transform = a ? 'rotate(' + a.toFixed(2) + 'rad)' : 'translateY(' + (Math.sin(T * 5) * 2.5).toFixed(1) + 'px)'; put('m', U.mkt, name + ', ' + Math.round(d) + ' m');
    }

    /* ------------------------------------------------------------ keys, pointer, touch */
    var K = {}, BIND = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyF: 'fire', KeyQ: 'ql', KeyE: 'qr', Escape: 'esc', Enter: 'ok' }, stick = { x: 0, y: 0, id: null }, drag = null, L = [], anyT = 0, touch0;
    var HELD = {}, MOVE = { up: 1, down: 1, left: 1, right: 1 };                    // the movement keys that are physically down, whoever they were meant for
    function grab() { for (var b in MOVE) if (HELD[b]) K[b] = true; }
    function onScreen() { if (!host.getBoundingClientRect) return true; var r = host.getBoundingClientRect(); return r.bottom > 0 && r.top < (window.innerHeight || 800); }
    function on(t, e, f, o) { t.addEventListener(e, f, o); L.push([t, e, f, o]); }
    function release() { K = {}; stick.x = stick.y = 0; stick.id = null; drag = null; if (U.nub) U.nub.style.transform = ''; }
    function away() { HELD = {}; release(); }
    function anyKey() {                                                             // a card or the opening is up: true if this press was for it
      if (mode === 'intro') { if (modeT > .5) begin(); return true; }
      if (mode === 'dead') { if (modeT > 2.2) retry(); return true; }
      if (mode === 'end') { if (U.card && modeT > 3.4) finish(); return true; }
      return false;
    }
    function listen() {
      on(window, 'keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return; var b = BIND[e.code], tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return; if (e.code === 'Tab' || !onScreen()) return; if (tg && /^(A|BUTTON|SUMMARY)$/.test(tg.tagName) && !host.contains(tg)) return;
        if (tg === U.skip && (b === 'ok' || b === 'jump')) return;                    // the SKIP button, by keyboard
        if (b) { e.preventDefault(); e.stopImmediatePropagation(); } if (MOVE[b]) HELD[b] = true; if (e.repeat) return; if (b === 'esc') { skip(); return; } if (anyKey()) { e.stopImmediatePropagation(); return; } if (!b) return; K[b] = true; if (b === 'fire' || b === 'ok') fire(); if (b === 'jump') jump();
      }, true);
      on(window, 'keyup', function (e) { var b = BIND[e.code]; if (b) { K[b] = HELD[b] = false; e.stopImmediatePropagation(); } }, true);
      on(window, 'blur', away); on(document, 'visibilitychange', function () { if (document.hidden) away(); });
      on(host, 'pointerdown', function (e) {
        if (e.target && e.target.closest && e.target.closest('button,.nys-pad')) return; if (e.button > 0) return; if (anyKey()) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; });
      on(window, 'pointermove', function (e) { if (stick.id === e.pointerId) { stickAt(e); return; } if (!drag || drag.id !== e.pointerId) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m > 6) { CS.yaw -= dx * .005; CS.pitch = clamp(CS.pitch + dy * .003, -.12, .6); CS.drag = 1.6; } });
      on(window, 'pointerup', function (e) { if (stick.id === e.pointerId) { stick.id = null; stick.x = stick.y = 0; U.nub.style.transform = ''; return; } if (drag && drag.id === e.pointerId) { if (drag.m <= 6 && performance.now() - drag.t < 400 && !ctx.touch) fire(); drag = null; } });
      on(window, 'pointercancel', function (e) { if (stick.id === e.pointerId) { stick.id = null; stick.x = stick.y = 0; U.nub.style.transform = ''; } if (drag && drag.id === e.pointerId) drag = null; }); if (host.style) { touch0 = host.style.touchAction; host.style.touchAction = 'none'; } on(U.skip, 'click', skip); on(host, 'contextmenu', function (e) { e.preventDefault(); });
      if (ctx.touch) { on(U.pad, 'pointerdown', function (e) { e.preventDefault(); if (anyKey()) return; stick.id = e.pointerId; stickAt(e); }); on(U.b1, 'pointerdown', function (e) { e.preventDefault(); if (!anyKey()) fire(); }); on(U.b2, 'pointerdown', function (e) { e.preventDefault(); if (!anyKey()) { K.jump = true; jump(); } }); on(U.b2, 'pointerup', function () { K.jump = false; }); on(U.b2, 'pointerleave', function () { K.jump = false; }); }
    }
    function stickAt(e) { var r = U.pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = Math.abs(x) < .14 ? 0 : x; stick.y = Math.abs(y) < .14 ? 0 : y; U.nub.style.transform = 'translate(' + (x * r.width * .3).toFixed(1) + 'px,' + (y * r.height * .3).toFixed(1) + 'px)'; }
    function input() { var x = (K.right ? 1 : 0) - (K.left ? 1 : 0) + stick.x, y = (K.up ? 1 : 0) - (K.down ? 1 : 0) - stick.y; return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; }

    /* ------------------------------------------------------------ Palmer on foot */
    var chestY = 1.05;
    function jump() { if (mode === 'play' && !P.air && P.stun <= 0) { P.vy = JUMP; P.air = true; act(P, 'jump', JUMP * 2 / GRAV); snd('jump'); st.jumps++; } }
    function fire() {
      if (mode !== 'play') return; if (stage === 'c' && nearCar()) { getIn(); return; } P.idle = 0; if (P.cool > 0 || P.stun > 0) return;
      var best = null, bs = 1e9, look = CS.yaw + PI; RV.forEach(function (r) { if (r.mode === 'down' || r.mode === 'fly' || r.mode === 'up') return; var dx = r.x - P.x, dz = r.z - P.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), off = Math.min(Math.abs(turn(a, look)), Math.abs(turn(a, P.yaw))); if (d > 14 || (off > (d < 3 ? 2.6 : .95)) || !seen(P.x, P.z, r.x, r.z)) return; var s = d + off * 5 - (r.mode === 'chase' ? 3 : 0); if (s < bs) { bs = s; best = r; } });
      var d = best ? Math.hypot(best.x - P.x, best.z - P.z) : 9; P.yaw = best ? Math.atan2(best.x - P.x, best.z - P.z) : P.v > 1 ? P.yaw : look; P.face = .35;
      if (d < 2.5) { act(P, 'swat', PDUR.swat); P.cool = .46; P.swing = .19; snd('swat'); } else { act(P, 'throw', PDUR.throw); P.cool = .44; P.toss = .17; P.aim = best; snd('throwing'); }
    }
    function release_() {                                                           // the ball leaves his hand
      for (var i = 0; i < balls.length; i++) if (!balls[i].live) { var b = balls[i], s = Math.sin(P.yaw), c = Math.cos(P.yaw), r = P.aim; b.x = P.x + s * .5 - c * .3; b.z = P.z + c * .5 + s * .3; b.y = P.y + 1.5; b.t = r; b.live = 1.5; var d = r ? Math.hypot(r.x - b.x, r.z - b.z) : 11, T1 = Math.max(.12, d / 19); b.vx = r ? (r.x + (r.vx || 0) * T1 - b.x) / T1 : s * 19; b.vz = r ? (r.z + (r.vz || 0) * T1 - b.z) / T1 : c * 19; b.vy = ((r ? r.y + 1.2 : 1.0) - b.y) / T1 + 4.5 * T1; b.m.visible = true; return; }
    }
    function ballStep(h) { balls.forEach(function (b) { if (!b.live) return; b.live -= h; b.vy -= 9 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; for (var i = 0; i < RV.length; i++) { var r = RV[i]; if (r.mode === 'down' || r.mode === 'fly') continue; if (Math.hypot(r.x - b.x, r.z - b.z) < .62 && b.y > r.y - .1 && b.y < r.y + 2.1) { b.live = 0; knock(r, b.vx, b.vz, 4.6, 3.4); break; } } if (b.live && (b.y < ground(b.x, b.z) + .1 || blocked(b.x, b.z, .1, b.y))) { b.live = 0; burst(b.x, b.y + .1, b.z, 3, 1.5); snd('ball', b, 0, '-'); } if (b.live <= 0) { b.live = 0; b.m.visible = false; } b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(T * 9, T * 7, 0); }); }
    function walkStep(h) {
      var i = input(), l = Math.hypot(i.x, i.y), s = Math.sin(CS.yaw), c = Math.cos(CS.yaw), wx = 0, wz = 0, want = 0;
      if (P.stun > 0) { P.stun -= h; l = 0; } if (l > .05) { if (l > 1) { i.x /= l; i.y /= l; l = 1; } wx = (i.x * c - i.y * s) / l; wz = (-i.x * s - i.y * c) / l; want = RUN * Math.min(1, l); P.idle = 0; } else { var w1 = P.idle; P.idle += h; if (Math.floor((P.idle + 10) / 20) > Math.floor((w1 + 10) / 20)) say(bag('idle'), 1); if (CS.glance > 0 && !(CS.drag > 0)) CS.yaw += turn(Math.atan2(P.x + 14, P.z + 9.5), CS.yaw) * Math.min(1, h * 3.2); }      // standing still: somebody remarks on it, and when the panel convenes he looks that way
      if (CS.glance > 0) CS.glance = l > .05 ? 0 : CS.glance - h;
      if (want) { if (!(P.face > 0)) P.yaw += turn(Math.atan2(wx, wz), P.yaw) * Math.min(1, h * 13); P.vx += (wx * want - P.vx) * Math.min(1, h * (P.air ? 5 : 13)); P.vz += (wz * want - P.vz) * Math.min(1, h * (P.air ? 5 : 13)); } else { var k = Math.max(0, 1 - h * (P.stun > 0 ? 4 : P.air ? 1 : 14)); P.vx *= k; P.vz *= k; }
      if (P.face > 0) P.face -= h; if (P.cool > 0) P.cool -= h; if (P.inv > 0) P.inv -= h; if (P.swing > 0) { P.swing -= h; if (P.swing <= 0) swat(); } if (P.toss > 0) { P.toss -= h; if (P.toss <= 0) release_(); }
      var ox = P.x, oz = P.z; P.x += P.vx * h; P.z += P.vz * h; push(P, BODY, P.y); var B = W.bounds || { x0: -61, x1: 40, z0: -17, z1: 17 }; P.x = clamp(P.x, Math.max(B.x0, RAMP.x0 + 1), B.x1); P.z = clamp(P.z, Math.max(B.z0, -17), Math.min(B.z1, 16));
      var g = ground(P.x, P.z); if (P.air) { P.vy -= GRAV * h; P.y += P.vy * h; if (P.y <= g && P.vy < 0) { P.y = g; P.air = false; P.vy = 0; P.squash = .16; if (P.act === 'jump') P.act = null; snd('land'); } } else P.y += (g - P.y) * Math.min(1, h * 16);
      var v = Math.hypot(P.x - ox, P.z - oz) / h; P.v += (v - P.v) * Math.min(1, h * 14); if (!P.air) P.dist = (P.dist || 0) + P.v * h; if (P.squash > 0) P.squash -= h;
      // the camera follows round behind him, gently, unless he has just been looking about or is running at it
      if (K.ql) { CS.yaw += 2.1 * h; CS.drag = 1; } if (K.qr) { CS.yaw -= 2.1 * h; CS.drag = 1; } if (CS.drag > 0) CS.drag -= h; else if (P.v > 2) { var a = turn(P.yaw + PI, CS.yaw); CS.yaw += a * Math.min(1, h * 1.5 * clamp(1.35 - Math.abs(a) / 2.1, 0, 1)); }
    }
    function swat() { var n = 0; RV.forEach(function (r) { if (r.mode === 'down' || r.mode === 'fly') return; var dx = r.x - P.x, dz = r.z - P.z, d = Math.hypot(dx, dz); if (d < 2.6 && Math.abs(turn(Math.atan2(dx, dz), P.yaw)) < 1.7) { knock(r, dx, dz, 5.4, 4.2); n++; } }); if (n > 1) say(n + ' reviewers, one rebuttal. An efficient estimator.', 1); }

    /* ------------------------------------------------------------ reviewers: post, notice, chase, rest, fly, down, up, home; in the drive: road */
    function knock(r, dx, dz, v, up, quietly) {
      var l = Math.hypot(dx, dz) || 1; r.mode = 'fly'; r.vx = dx / l * v; r.vz = dz / l * v; r.vy = up; r.y += .02; r.yaw = Math.atan2(-dx, -dz); r.hold = true; r.slide = quietly ? 0 : PDUR.hit; if (r.slide) r.vy = 0; act(r, 'hit', r.slide || up * 2 / GRAV); r.look = null; bubble(r, false);
      burst(r.x, r.y + 1.2, r.z, 9, 3.4); if (SX && up > 5) snd('bonnet', r); else { snd('thump', r); if (up > 5) snd('boing', r); } if (quietly) return; st.rebuts++; heat = Math.min(3.4, heat + .36); heatT = 7; if (st.rebuts === 1) say('We thank the reviewer for this comment.', 1); else chat('rebut');
    }
    function bubble(r, on_) { r.bub = on_ ? 1 : 0; if (on_) noticed(r); }
    function steer(r, tx, tz, sp, h) {                                              // walk towards a point, round what is in the way and never through a colleague
      var dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), i, a, ok, best = want; if (d < .05) { r.v *= .8; return d; }
      function clear(a) { for (var q = .7; q <= 2.3; q += .8) if (q < d - .35 && blocked(r.x + Math.sin(a) * q, r.z + Math.cos(a) * q, BODY, 0)) return false; return true; }
      if (r.via && ((r.viat -= h) <= 0 || Math.hypot(r.via.x - r.x, r.via.z - r.z) < .4)) r.via = null;
      if (r.det > 0) { r.det -= h; best = r.deta; } else if (r.via) best = Math.atan2(r.via.x - r.x, r.via.z - r.z); else if (!clear(want)) { ok = false; for (i = 1; i <= 6 && !ok; i++) for (var s = -1; s <= 1 && !ok; s += 2) { a = want + s * r.hand * i * .42; if (clear(a)) { ok = true; best = a; if (i > 1) { r.hand *= s; r.det = .28; r.deta = a; } } } }
      r.yaw += clamp(turn(best, r.yaw), -9 * h, 9 * h); var q = Math.abs(turn(best, r.yaw)), f = q > 1.2 ? .35 : 1 - q * .4, vx = Math.sin(r.yaw) * sp * f, vz = Math.cos(r.yaw) * sp * f;
      RV.forEach(function (o) { if (o === r || !o.o.group.visible) return; var ex = r.x - o.x, ez = r.z - o.z, l = Math.hypot(ex, ez); if (l < 1.35 && l > .001) { vx += ex / l * (1.35 - l) * 6; vz += ez / l * (1.35 - l) * 6; } });
      var m = Math.hypot(vx, vz), cap = sp * 1.1; if (m > cap) { vx *= cap / m; vz *= cap / m; } var ox = r.x, oz = r.z; r.x += vx * h; r.z += vz * h; push(r, BODY, 0); r.vx = (r.x - ox) / h; r.vz = (r.z - oz) / h; r.v += (Math.hypot(r.vx, r.vz) - r.v) * Math.min(1, h * 10);
      r.stuck = r.v < sp * .25 ? (r.stuck || 0) + h : 0; if (r.stuck > .7) { r.stuck = 0; r.via = null; r.det = .7; r.deta = want + r.hand * rand(1.2, 2.2); r.hand *= -1; }
      if (!r.via && !(r.det > 0) && !(d > (r.gap || 99) - .4)) { r.gap = d; r.gapt = 0; } else if (!r.via && (r.gapt = (r.gapt || 0) + h) > .6) { r.gap = d; r.gapt = 0; corner(r, tx, tz, d); } return d;
    }
    // getting no nearer, with something solid between them: make for the end of it (a parked car was a perfect place to hide)
    function corner(r, tx, tz, d) {
      var c = null, q, bs = 1e9; for (q = .5; q < d && !c; q += .3) { c = blocked(lerp(r.x, tx, q / d), lerp(r.z, tz, q / d), .1, 0); if (c && Math.max(c.x1 - c.x0, c.z1 - c.z0) < 1) c = null; } if (!c) return;
      [[c.x0, c.z0, -1, -1], [c.x0, c.z1, -1, 1], [c.x1, c.z0, 1, -1], [c.x1, c.z1, 1, 1]].forEach(function (k) {
        var x = k[0] + k[2] * .75, z = k[1] + k[3] * .75, l = Math.hypot(x - r.x, z - r.z), i; if (l < .5 || blocked(x, z, BODY)) return;
        for (i = .3; i < l; i += .3) { var u = lerp(r.x, x, i / l), v = lerp(r.z, z, i / l); if (u > c.x0 - .2 && u < c.x1 + .2 && v > c.z0 - .2 && v < c.z1 + .2) return; }
        var s = l + Math.hypot(x - tx, z - tz); if (s < bs) { bs = s; r.via = { x: x, z: z }; r.viat = 1 + l / 3; } });
    }
    function crowdStep(h) {
      var mercy = Math.min(2, st.deaths), cap = stage === 'a' ? 1 : Math.max(1, Math.max(CHASERS[stars], stage === 'c' || got >= 4 ? 4 : 0) - mercy), n = 0, i, waiting = P.idle > 11 || mode === 'dead'; chased = false;
      RV.forEach(function (r) { if (r.mode === 'chase' || r.mode === 'notice') n++; });
      for (i = 0; i < RV.length; i++) {
        var r = RV[i], dx = P.x - r.x, dz = P.z - r.z, d = Math.hypot(dx, dz), sp = PACE[stars] + (i % 3) * .22 - (stage === 'a' ? .7 : 0) - mercy * .35; r.tm = (r.tm || 0) - h; if (r.dull > 0) r.dull -= h;
        if (r.mode === 'fly' && r.slide > 0) { r.slide -= h; r.vx *= 1 - 2.2 * h; r.vz *= 1 - 2.2 * h; r.x += r.vx * h; r.z += r.vz * h; push(r, .3, 0); r.y = ground(r.x, r.z); if (r.slide <= 0) { r.mode = 'down'; act(r, 'down', 1); r.tm = r.nap || rand(1.9, 3.0); r.nap = 0; r.v = 0; snd('fall', r, 0, 'land'); } continue; }
        if (r.mode === 'fly') { r.vy -= GRAV * h; r.x += r.vx * h; r.z += r.vz * h; r.y += r.vy * h; push(r, .3, Math.max(0, r.y - .4)); var g = ground(r.x, r.z); if (r.y < g && r.vy < 0) { r.y = g; if (r.vy < -5.5) { r.vy *= -.34; r.vx *= .5; r.vz *= .5; snd('fall', r, 0, 'thump'); } else { snd('fall', r, { gain: .5 }, '-'); r.mode = 'down'; act(r, 'down', 1); r.tm = r.nap || rand(2.6, 3.8); r.nap = 0; r.v = 0; } } continue; }
        if (r.mode === 'down') { r.y = ground(r.x, r.z); push(r, .3, 0); if (r.tm <= 0) { r.mode = 'up'; r.tm = PDUR.getup; r.hold = false; act(r, 'getup', PDUR.getup); if (mode === 'play') snd('getup', r, 0, '-'); } continue; }
        if (r.mode === 'up') { if (r.tm <= 0) { r.act = null; r.mode = r.road ? 'cross' : 'home'; r.dull = 2.2; if (mode === 'play') { if (st.rebuts > 2) chat('up'); } } continue; }
        r.y += (ground(r.x, r.z) - r.y) * Math.min(1, h * 14); if (r.road) { roadStep(r, h); continue; }
        if (mode === 'drive' || mode === 'jump' || mode === 'end') { r.v = 0; r.look = null; continue; }
        var see = d < 18 && P.y < 3 && seen(r.x, r.z, P.x, P.z), front = Math.abs(turn(Math.atan2(dx, dz), r.yaw)) < 1.25;
        if (r.mode === 'post' || r.mode === 'home') {
          var rng = (stage === 'a' ? 7.5 : 10 + stars * 2.4) + (r.r === 0 || r.r === 3 || r.r === 1 || r.r === 5 ? 1 : 0); r.look = d < 14 && see ? { x: P.x, y: 1.5, z: P.z } : null;
          if (!waiting && !(r.dull > 0) && n < cap && see && (d < rng && front || d < 3.4) && P.stun <= 0) { r.mode = 'notice'; r.tm = .8; r.v = 0; n++; bubble(r, true); act(r, 'notice', PDUR.notice); if (!st.noticed) { st.noticed = 1; say('A reviewer has noticed you. ' + keyword('F or a click rebuts.', 'REBUT.'), 2, 4.5); } else chat('notice'); continue; }
          if (r.mode === 'home') { if (steer(r, r.home.x, r.home.z, 2.6, h) < .5) r.mode = 'post'; r.look = null; }
          else { if (r.tm <= 0) { r.tm = rand(2.5, 6); var a = rand(0, TAU), R = rand(.6, 2.4); r.gx = r.home.x + Math.cos(a) * R; r.gz = r.home.z + Math.sin(a) * R * .7; if (blocked(r.gx, r.gz, .6)) r.gx = undefined; } if (r.gx !== undefined && Math.hypot(r.gx - r.x, r.gz - r.z) > .3) steer(r, r.gx, r.gz, 1.25, h); else { r.v = 0; r.gx = undefined; } }
        } else if (r.mode === 'notice') { r.yaw += turn(Math.atan2(dx, dz), r.yaw) * Math.min(1, h * 8); r.look = { x: P.x, y: 1.5, z: P.z }; if (r.tm <= 0) { r.mode = 'chase'; r.lost = 0; bubble(r, false); } }
        else if (r.mode === 'chase') {
          chased = chased || d < 20; r.look = { x: P.x, y: 1.5, z: P.z }; if (see) r.lost = 0; else r.lost += h; if (d > 21 || r.lost > 3.2 || waiting || n > cap + 1) { r.mode = 'home'; r.dull = waiting ? 0 : 2; n--; if (SX && mode === 'play') SX.bed('tut', r); continue; }
          var ahead = clamp(d / 9, 0, .7), slot = (i * 2.4) % TAU, off = d > 3 ? 1.1 : 0; if (d > .95) steer(r, P.x + P.vx * ahead + Math.cos(slot) * off, P.z + P.vz * ahead + Math.sin(slot) * off, sp, h); else r.v = 0;
          if (Math.hypot(P.x - r.x, P.z - r.z) < 1.12 && P.y - r.y < 1.0 && P.inv <= 0 && mode === 'play') caught(r);
        } else if (r.mode === 'rest') { r.v = 0; if (r.tm > 1.1) steer(r, r.x - dx, r.z - dz, 1.6, h); if (r.tm <= 0) r.mode = 'home'; }
      }
      // he has fallen on his back: they step off him, and look down
      if (mode === 'dead') RV.forEach(function (r) { if (r.mode === 'fly' || r.parent !== undefined) return; [.1, 1.15].forEach(function (b) { var ex = r.x - P.x + Math.sin(P.yaw) * b, ez = r.z - P.z + Math.cos(P.yaw) * b, l = Math.hypot(ex, ez) || 1, w = Math.max(0, 1.35 - l) / l * Math.min(1, h * 9); r.x += ex * w; r.z += ez * w; }); if (r.mode !== 'down' && Math.hypot(r.x - P.x, r.z - P.z) < 6) { r.v = 0; r.yaw += turn(Math.atan2(P.x - r.x, P.z - r.z), r.yaw) * Math.min(1, h * 9); r.look = { x: P.x, y: .4, z: P.z }; } });
      else if (mode === 'play' && P.y < 1) RV.forEach(function (r) { if (r.mode !== 'down') return; var ex = r.x - P.x, ez = r.z - P.z, l = Math.hypot(ex, ez) || 1; if (l < .9) { r.x += ex / l * (.9 - l) * Math.min(1, h * 12); r.z += ez / l * (.9 - l) * Math.min(1, h * 12); } });
      // nobody stands inside anybody, or inside him
      for (i = 0; i < RV.length; i++) { var p = RV[i]; if (p.mode === 'fly' || p.mode === 'down') continue; for (var j = 0; j <= i; j++) { var o = j === i ? P : RV[j]; if (o.mode === 'fly' || o.mode === 'down' || (o === P && (mode !== 'play' || P.y > 1))) continue; var ex = p.x - o.x, ez = p.z - o.z, l = Math.hypot(ex, ez), m = o === P ? .95 : 1.1; if (l < m) { if (l < .01) { ex = 1; l = 1; } var w = (m - l) / l * (o === P ? 1 : .5); p.x += ex * w; p.z += ez * w; if (o !== P) { o.x -= ex * w; o.z -= ez * w; } } } }
      if (heatT > 0) { if (!chased) heatT -= h; } else if (!chased) heat = Math.max(0, heat - h * .14); var s = Math.min(3, Math.floor(heat)); if (stage === 'a') s = Math.min(s, 1); if (s !== stars) { if (s > stars) snd('sig', null, { pitch: s * 2 - 2 }, 'stage'); stars = s; }
    }
    function caught(r) {
      act(r, 'swat', PDUR.swat); P.inv = 2.2; P.stun = .45; var a = Math.atan2(P.x - r.x, P.z - r.z); P.vx = Math.sin(a) * 7; P.vz = Math.cos(a) * 7; act(P, 'flinch', .45); st.hits++; snd('hurt'); burst(P.x, 1.3, P.z, 8, 3); CS.shake = reduced ? 0 : .3;
      if (!god) P.hearts--; RV.forEach(function (o) { if (o.mode === 'chase' || o.mode === 'notice') { bubble(o, false); o.mode = 'rest'; o.tm = rand(1.4, 2.1); if (o !== r) act(o, 'cheer', .9); } }); if (P.hearts <= 0) die(); else if (P.hearts === 1) say('One revision left. ' + bag('hit'), 2); else say(bag('hit'), 1);
    }

    /* ------------------------------------------------------------ reports */
    function reportStep(h) {
      reports.forEach(function (o) {
        if (o.got) return; var live = !(stage === 'a' && o.i > 1), d = Math.hypot(P.x - o.x, P.z - o.z); o.mesh.visible = true; o.shaft.visible = true;
        if (o.d.high && live) { if (d < 2 && !P.air) o.under += h; if (o.under > 5) { o.y = Math.max(1.5, o.y - h * .6); if (!o.pity) { o.pity = 1; say('The wind takes pity on the author.', 1); } } else if (d < 2.4 && !o.told) { o.told = 1; say('It is caught on nothing at all. ' + keyword('Space', 'JUMP') + ' to jump.', 2, 4); } }
        if (o.d.run) { var R = o.d.run, q = R[o.leg]; if (o.leg === 0 && !o.off && !(got >= 4 || d < 4.4)) { /* waiting */ } else if (o.go || (d < 4.2 && o.leg < R.length - 1 && !o.go)) {
          if (!o.go) { if (o.leg < R.length - 1) { o.leg++; o.go = true; o.off = true; if (SX) { snd('gust', o, { gain: .5, ref: 9 }); snd('flurry', o, { gain: .5, ref: 9 }); } else snd('paper', o); if (o.leg === 1) say(got >= 4 ? 'The last report has blown off. After it!' : 'That one has blown away. Leave it, or run.', 2); if (o.leg === R.length - 1) say('It has stopped by the car. Of course it has.', 1); } }
          q = R[o.leg]; var dx = q[0] - o.x, dz = q[1] - o.z, l = Math.hypot(dx, dz), v = 9.2; if (l < .3) { o.go = false; } else { o.x += dx / l * Math.min(l, v * h); o.z += dz / l * Math.min(l, v * h); o.y = 1.0 + 1.1 * Math.sin(clamp(l / 11, 0, 1) * PI) + .25 * Math.sin(T * 9); } } if (!o.go) o.y += (1.0 - o.y) * Math.min(1, h * 5); }
        if (live && d < 1.35 && Math.abs(o.y - (P.y + 1.0)) < 1.15 && P.stun <= 0) collect(o);
      });
    }
    function collect(o) {
      o.got = true; o.mesh.visible = o.shaft.visible = false; got++; st.order.push(o.i + 1); picked(got); burst(o.x, o.y, o.z, 10, 2.4); if (P.hearts < MAXH) P.hearts++; if (o.told) sayA = 9; say(o.d.say, 2, 4.6);
      if (stage === 'a' && got >= 2) toStage('b'); else if (got === 5) toStage('c'); else { checkpoint(); tasks(); }
    }
    function tasks() {
      if (stage === 'a') task('Five referee reports have blown down the street. Pick them up.', got ? 'The second is above the plaza, on your left.' : 'The first is straight ahead.');
      else if (stage === 'b') { var g3 = !reports[2].got, g4 = !reports[3].got; task(got === 4 ? 'One report to go.' : 'Collect the other ' + (['', 'one', 'two', 'three'][5 - got] || '') + ' reports.', got === 4 && !reports[4].got ? 'It does not want to be read. Run it down.' : g3 && g4 ? 'Two of them are guarded. ' + keyword('F or a click rebuts a reviewer.', 'REBUT the reviewers.') : ''); }
      else if (mode === 'play') task('Resubmit in person. Get to the car.', 'Borrowed under open access.');
    }

    /* ------------------------------------------------------------ stages, retries, the end */
    function toStage(s) { stage = s; checkpoint(); snd('task', null, { delay: SX ? .55 : 0 }, 'stage'); if (s === 'b') { RV.forEach(function (r) { r.dull = 1.5; }); say('The panel has convened. All nine of them.', 2); CS.glance = 2.2; } if (s === 'c') { heat = Math.max(heat, 1.2); } tasks(); }
    var later = []; function setTimeoutSim(d, f) { later.push([T + d, f]); }
    function checkpoint() { save = { stage: stage, got: reports.map(function (o) { return o.got; }), s: D.s0, lap: D.lap, drive: mode === 'drive' }; }
    function die() { mode = 'dead'; modeT = 0; P.hearts = 0; st.deaths++; act(P, 'hit', PDUR.hit); P.hold = true; if (stage !== 'c' || !D.in) P.v = 0; engine(false); if (!riff('stinger', 'nyrejected')) snd('reject'); snd('bin', null, { delay: .5 }, '-'); riff('newyearMuffle', .75); show(false); hushed(); if (!reduced) CV.style.transition = 'filter 1.4s'; CV.style.filter = 'grayscale(1) brightness(.72)'; card('dead'); }
    function clearCard() { if (U.card) { U.card.remove(); U.card = null; } CV.style.filter = ''; CV.style.transition = ''; }
    function retry() {
      clearCard(); snd('resubmit', null, 0, '-'); riff('newyearMuffle', 0); show(true); var s = save || { stage: 'a', got: [], s: 0 }; stage = s.stage; got = 0; reports.forEach(function (o, i) { o.got = !!s.got[i]; if (o.got) got++; o.mesh.visible = o.shaft.visible = !o.got; o.x = o.d.x; o.z = o.d.z; o.y = o.d.y; o.leg = 0; o.go = o.off = false; o.under = 0; }); P.hearts = MAXH; P.hold = false; P.act = null; heat = stars = 0; later = [];
      placeCrowd(); if (s.drive) { mode = 'drive'; seat(); D.lap = s.lap; toRoad(s.s); D.s0 = s.s; D.in = true; engine(true); driveTask(); drums(); } else { mode = 'play'; D.in = false; riff('newyearDrive', false); stand(stage === 'a' ? START : stage === 'b' ? { x: 7.5, z: -9.4, yaw: -PI / 2 } : { x: 14, z: -10.4, yaw: -PI / 2 }); parkCar(); tasks(); } modeT = 0; release(); grab(); CS.cut = true; say(['Resubmitted. Nobody will know.', 'A fresh submission. Same paper.', 'The cover letter has been improved.'][Math.min(2, st.deaths - 1) % 3], 2, 3);
    }
    function stand(p) { P.x = p.x; P.z = p.z; P.y = ground(p.x, p.z); P.yaw = p.yaw; P.vx = P.vz = P.vy = P.v = 0; P.air = false; P.stun = 0; P.inv = 0; P.idle = 0; P.cool = 0; P.swing = P.toss = 0; P.act = null; P.hold = false; delete P.parent; if (P.o.group.parent !== scene) scene.add(P.o.group); P.o.group.scale.set(1, 1, 1); CS.yaw = p.yaw + PI; CS.pitch = .05; }
    function placeCrowd() { RV.forEach(function (r, i) { delete r.parent; if (r.o.group.parent !== scene) scene.add(r.o.group); r.x = r.home.x; r.z = r.home.z; r.y = ground(r.x, r.z); r.yaw = i === 8 ? -PI / 2 : rand(-PI, PI); r.mode = 'post'; r.road = null; r.hold = false; r.act = null; r.v = 0; r.vx = r.vz = 0; r.tm = rand(0, 3); r.dull = 0; r.gx = undefined; r.det = 0; bubble(r, false); r.o.group.visible = true; }); NP.forEach(function (n) { n.y = ground(n.x, n.z); n.o.group.visible = true; }); }
    function card(kind) {
      var c = el('nys-card'); U.card = c; if (kind !== 'dead') self.ending = true; var s = sign(kind === 'dead' ? 'DESK REJECTED' : 'ACCEPTED*', 110, Math.min(2, window.devicePixelRatio || 1) * 1, kind === 'dead' ? 'rgba(120,130,150,.8)' : undefined); s.className = 's' + (kind === 'dead' ? '' : ' w'); if (kind !== 'dead') c.className += ' e'; c.appendChild(s);
      if (kind === 'dead') { el('f', ['The editor thanks you for your interest in the street.', 'We receive many excellent streets.', 'This decision is final until you press a key.'][(st.deaths - 1) % 3], c); el('k', (ctx.touch ? 'Tap' : 'Press any key') + ' to resubmit', c); if (reduced) c.style.opacity = 1; }
      else {
        var sec = Math.round(st.time), clean = !st.hits && !st.crashes && !st.deaths, L_ = [['Reviewers\u2019 reports collected', '5 of 5'], ['Time from submission to acceptance', (DAY0 + sec) + ' days'], ['Reviewers rebutted', String(st.rebuts)], ['Reviewers sent to the acknowledgements', String(st.bounced)], ['Revisions requested', String(st.hits + st.crashes)], ['Previous rejections', String(st.deaths)], ['Reviewers still in the car', '1']];
        var foot = clean ? '* without revisions. The editors believe this to be a first.' : st.deaths + st.hits + st.crashes <= 3 ? '* pending minor formatting' : '* pending formatting, and a word with you about the car'; el('f', foot, c); var h = '<tr><td>Table 1. Summary of the review process</td><td></td></tr>'; L_.forEach(function (r) { h += '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }); var t_ = document.createElement('table'); t_.innerHTML = h; c.appendChild(t_); st.verdict = clean ? 'clean' : 'accepted';
        el('k', (ctx.touch ? 'Tap' : 'Press any key') + ' to go to work', c); c.style.justifyContent = 'flex-start'; c.style.paddingTop = '3%'; }
      c.style.pointerEvents = 'auto'; void c.offsetWidth; if (kind !== 'dead') c.style.opacity = 1;
    }
    function skip() { if (!self.active) return; stop('page'); try { if (ctx.onSkip) ctx.onSkip(); } catch (e) {} }
    function finish() { if (!self.active) return; var r = { result: 'accepted', verdict: st.verdict, time: st.time, rebuts: st.rebuts, bounced: st.bounced, revisions: st.hits + st.crashes, rejections: st.deaths }; stop('page'); try { if (ctx.onDone) ctx.onDone(r); } catch (e) {} }

    /* ------------------------------------------------------------ the drive */
    var D = { lap: 0, x: 8, y: 0, z: -12.7, yaw: -PI / 2, vF: 0, vL: 0, st: 0, s: 0, best: 0, s0: 0, pit: 0, sq: 0, rol: 0, by: 0, bv: 0, in: false, slip: 0, still: 0, bump: 0, wrong: 0, queue: 0, cool: 0 };
    var SPOTS = []; [[20, 32, 45, 70, 84, 98, 112, 137], [12, 13, 28, 42, 70, 71, 86, 87, 102, 114, 115, 137], [10, 11, 23, 24, 36, 45, 46, 70, 89, 90, 98, 99, 108, 109, 124, 137, 157, 158, 169, 170, 182, 183]].forEach(function (l, i) { l.forEach(function (s) { SPOTS.push(s + i * CO.wrap); }); });   // where reviewers stand in the road, in metres from the start; thicker each time round
    function nearCar() { return Math.hypot(P.x - D.x, P.z - D.z) < 3.3; }
    function boxCar() { var a = Math.abs(Math.sin(D.yaw)), b = Math.abs(Math.cos(D.yaw)), hl = 2.1, hw = .95, ex = a * hl + b * hw, ez = b * hl + a * hw; carBox.x0 = D.x - ex; carBox.x1 = D.x + ex; carBox.z0 = D.z - ez; carBox.z1 = D.z + ez; }
    function parkCar() { D.x = carO.home.x; D.z = carO.home.z; D.yaw = -PI / 2; D.y = 0; D.vF = D.vL = D.st = D.pit = D.rol = D.by = 0; D.s = D.best = D.s0 = D.lap = 0; D.in = D.go = false; carBox.off = false; boxCar(); drawCar(0); CO.final = false; gate(false); cones.visible = boxes.visible = limits.visible = chev.visible = signs.visible = false; if (carO.setLights) carO.setLights(false); car.visible = true; }
    function seat() { var g = P.o.group; carO.in_.add(g); P.parent = 1; g.position.set(carO.seat.x, carO.seat.y, carO.seat.z); g.rotation.set(0, -PI / 2, 0); g.scale.set(1, 1, 1); P.act = 'sit'; carBox.off = true; if (carO.setLights) carO.setLights(true); }
    function getIn() {
      if (D.in) return; D.in = true; CS.cy = D.yaw + turn(CS.yaw - PI, D.yaw); mode = 'drive'; modeT = 0; P.hearts = MAXH; P.inv = 0; stars = 0; heat = 0; snd('door'); snd('start', null, { delay: .2 }, '-'); seat(); D.s = D.best = D.s0 = D.lap = 0; D.moved = 0; D.still = 0; layProps(); D.queue = 0; engine(true, .62); if (SX) radio(0, 1.5); else snd('radio'); drums(); RV.forEach(function (r, i) { if (r.mode !== 'fly' && r.mode !== 'down') { r.mode = 'post'; r.act = null; } bubble(r, false); if (i !== 1) nextSpot(r); }); checkpoint(); driveTask(); roadKeys(); say('Radio: ' + RADIO[0], 2, 4); D.radio = 0; for (var i = 0; i < shafts.length; i++) shafts[i].visible = false;
    }
    function driveTask() { if (CO.final) task('Full speed at the ramp.', 'The sea has no page limit.'); else task(['The ramp is shut for revisions. Go round the block.', 'Minor revisions. Round the block once more.', 'One further point. Round the block again.'][D.lap], D.lap ? ['', 'Everybody has thought of something else.', 'It is about the references.'][D.lap] : 'Follow the arrows, round the limitations.'); }
    function toRoad(s) { var p; s = Math.round(s); p = line(s); D.x = p.x; D.z = p.z; D.yaw = p.yaw; D.vF = D.vL = D.st = 0; D.s = s; D.best = s; D.y = ground(D.x, D.z); D.still = D.wrong = 0; D.moved = s; CO.final = D.lap === LAPS - 1 && s > CO.foot - 105; gate(CO.final); D.queue = 0; while (D.queue < SPOTS.length && SPOTS[D.queue] < s + D.lap * CO.wrap + 14) D.queue++; layProps(); RV.forEach(function (r, i) { r.mode = 'post'; r.act = null; r.hold = false; if (i !== 1) nextSpot(r); }); if (CO.final) blocker(); CS.cut = true; D.cool = 1.5; }
    function gate(open) { shut.off = !!open; board.want = open ? 1 : 0; if (board.up_ === undefined) board.up_ = 0; board.face.material.map = boardTex[open ? 3 : D.lap]; }
    function nextSpot(r) { if (D.queue >= SPOTS.length) { r.road = null; r.o.group.visible = false; return; } var S = SPOTS[D.queue++], s, p, q, pair = SPOTS[D.queue] === S + 1 || SPOTS[D.queue - 2] === S - 1; var lp = Math.min(LAPS - 1, Math.floor(S / CO.wrap)); s = S - lp * CO.wrap; p = line(s, lp); q = CO.p[s]; var o = pair ? (SPOTS[D.queue] === S + 1 ? .85 : -.85) : [0, .9, -.9, .4, -.5][D.queue % 5]; r.road = { s: S }; r.x = p.x - Math.cos(q.yaw) * o; r.z = p.z + Math.sin(q.yaw) * o; push(r, .5, 0); r.y = ground(r.x, r.z); r.yaw = p.yaw + PI; r.mode = 'post'; r.v = 0; r.act = null; r.hold = false; r.o.group.visible = true; r.gx = undefined; }
    function blocker() { var r = RV[1]; r.o.group.visible = true; r.road = { s: CO.foot + CO.wrap * (LAPS - 1) + 1.2, last: true }; r.mode = 'post'; r.act = null; r.hold = false; r.x = RAMP.x0 - 1.2; r.z = RAMP.z; r.y = ground(r.x, r.z); r.yaw = PI / 2; r.v = 0; }
    function roadStep(r, h) {                                                       // a reviewer in the road: stands, stares, leaps
      var at = D.s + D.lap * CO.wrap, ds = r.road.s - at, dx = r.x - D.x, dz = r.z - D.z, d = Math.hypot(dx, dz); r.look = d < 25 ? { x: D.x, y: 1.3, z: D.z } : null; r.v = 0;
      if (r.road.last) return; if (r.mode === 'cross') { r.road.s = -1; r.mode = 'post'; }
      if (r.mode === 'post' && r.road.s > 0 && ds > -2 && ds < 5 + Math.abs(D.vF) * .62 && d < 5 + Math.abs(D.vF) * .7 && D.vF > 3) { if (!r.road.t) { r.road.t = r.r % 4 === 2 ? 9 : rand(.05, .28); bubble(r, true); } r.road.t -= h; if (r.road.t <= 0) { var f = Math.sin(D.yaw), g = Math.cos(D.yaw), side = dx * -g + dz * f > 0 ? 1 : -1, vx = -g * side, vz = f * side; if (blocked(r.x + vx * 2.4, r.z + vz * 2.4, .4)) { vx = -vx; vz = -vz; } r.mode = 'fly'; r.vx = vx * 5.6 + f * 1.4; r.vz = vz * 5.6 + g * 1.4; r.vy = 4.4; r.yaw = Math.atan2(vx, vz); r.nap = .7; r.hold = true; r.slide = 0; act(r, 'jump', .46); r.road.s = -1; bubble(r, false); snd('leap', r, 0, 'jump'); chat('leap'); st.leapt++; } }
      if (r.mode === 'post' && (r.road.s < 0 || ds < -14) && d > 22 && D.queue < SPOTS.length && SPOTS[D.queue] > at + 42) nextSpot(r);
    }
    function layProps(lap) {                                                        // cones and appendices beside the clear way, some of them on it: they are there to be driven through. Limitations are not
      if (lap === undefined) lap = D.lap; D.laid = lap; PR.length = 0; var i, s, p, q, side; function add(kind, x, y, z, yaw) { PR.push({ k: kind, x: x, y: y, z: z, yaw: yaw, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, w: 0, live: false, hit: false }); }
      for (i = 0, s = 14 + lap * 4; i < 20; i++, s += 15 - lap * 2) { if (s > CO.wrap - 8) break; if (LIMITS[lap].some(function (l) { return Math.abs(l[0] - s) < 5; })) continue; p = line(s, lap); q = CO.p[s]; side = i % 2 ? 1 : -1; var o = side * 1.75, x = p.x - Math.cos(q.yaw) * o, z = p.z + Math.sin(q.yaw) * o; if (blocked(x, z, .4)) continue; add(0, x, 0, z, 0); }
      [[38, 92, 118], [36, 66, 108, 139], [18, 40, 94, 104, 139]][lap].forEach(function (s, i) { p = line(s, lap); q = CO.p[s]; var o = [.3, -.9, .8, 0, -.4][i]; for (var j = 0; j < 3; j++) { var a = o + (j === 2 ? 0 : (j - .5) * .85); x = p.x - Math.cos(q.yaw) * a; z = p.z + Math.sin(q.yaw) * a; if (!blocked(x, z, .45)) add(1, x, j === 2 ? .6 : 0, z, q.yaw + PI / 2 + rand(-.15, .15)); } });
      LIMITS[lap].forEach(function (l) { q = CO.p[l[0]]; var o = l[1] * .95; add(2, q.x - Math.cos(q.yaw) * o, 0, q.z + Math.sin(q.yaw) * o, q.yaw); PR[PR.length - 1].s = l[0]; });
      [-1, 1].forEach(function (sd) { for (i = 0; i < 4; i++) add(0, RAMP.x0 + 1.5 + i * 3.4, 0, RAMP.z + sd * (RAMP.w / 2 + .35 + i * .42), 0); });   // a funnel into the ramp
      for (i = 0; i < 5; i++) [-1, 1].forEach(function (sd) { add(0, PX + 5.6 + i * .25, 0, sd * (7.2 + i * 1.45), 0); });   // and the far end of both streets coned off
      cones.visible = boxes.visible = limits.visible = chev.visible = signs.visible = true; drawProps();
    }
    function drawProps() { var n = [0, 0, 0]; PR.forEach(function (o) { if (n[o.k] >= [40, 18, 6][o.k]) return; V.set(o.x, o.y + ground(o.x, o.z) * (o.live ? 0 : 1) + [0, .3, .475][o.k], o.z); [cones, boxes, limits][o.k].setMatrixAt(n[o.k]++, M4.compose(V, Q.setFromEuler(E3.set(o.rx, o.yaw, o.rz)), S3.set(1, 1, 1))); }); cones.count = n[0]; boxes.count = n[1]; limits.count = n[2]; cones.instanceMatrix.needsUpdate = boxes.instanceMatrix.needsUpdate = limits.instanceMatrix.needsUpdate = true; }
    function inCar(x, z, pad, side) { var dx = x - D.x, dz = z - D.z, s = Math.sin(D.yaw), c = Math.cos(D.yaw); return Math.abs(dx * s + dz * c) < 2.15 + pad && Math.abs(-dx * c + dz * s) < .98 + (side || pad); }
    var HANDS = .5; function limitation(o) {                                                        // straight into one: it goes flying, and so does a revision
      var f = Math.sin(D.yaw), c = Math.cos(D.yaw), v = Math.max(3, D.vF); o.hit = o.live = true; o.vx = f * v * .9; o.vz = c * v * .9; o.vy = 4.5; o.w = rand(4, 7); D.vF *= .35; D.bv += 1.2; bang(bag('limit'), 'limit'); st.limits++;
    }
    function bang(line_, n) { snd(n || 'crash', null, 0, 'crash'); D.cool = 2; st.crashes++; burst(D.x + Math.sin(D.yaw) * 2, 1, D.z + Math.cos(D.yaw) * 2, 12, 4); if (!reduced) CS.shake = .35; if (!god) P.hearts--; if (P.hearts <= 0) die(); else say(line_, 2, 3); }
    function propStep(h) {
      var any = false, sp = Math.abs(D.vF); PR.forEach(function (o) {
        if (o.k === 2 && !o.hit) { if (!o.past && D.s > o.s + 3) { o.past = true; snd('pass', o, { gain: speed() }, '-'); if (sp > 6) say(bag('past'), 1, 2.4); } if (inCar(o.x, o.z, .25, .58)) limitation(o); else return; }
        if (!o.hit && o.y < 1 && inCar(o.x, o.z, o.k ? .4 : .22) && D.y < 1) { o.hit = o.live = true; var f = Math.sin(D.yaw), c = Math.cos(D.yaw), side = (o.x - D.x) * -c + (o.z - D.z) * f, v = Math.max(3, sp); o.vx = f * v * rand(.75, 1.15) - c * side * 3; o.vz = c * v * rand(.75, 1.15) + f * side * 3; o.vy = rand(2.5, 5) + v * .12; o.w = rand(-9, 9); if (o.k) { burst(o.x, .7, o.z, 9, 4); st.boxes++; D.vF *= .975; snd('box', o, { gain: speed() }); if (st.boxes === 1) say('Four hundred and twelve pages of appendix. Nobody noticed.', 1); } else { st.cones++; snd('cone', o, { gain: speed() }); } }
        if (!o.live) return; any = true; o.vy -= 16 * h; o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h; o.rx += o.w * h; o.rz += o.w * .6 * h; if (o.y < 0) { o.y = 0; if (Math.abs(o.vy) > 2) { o.vy *= -.35; o.vx *= .6; o.vz *= .6; o.w *= .6; } else { o.live = false; o.rx = o.k ? Math.round(o.rx / (PI / 2)) * PI / 2 : PI / 2; o.rz = o.k ? Math.round(o.rz / (PI / 2)) * PI / 2 : 0; if (!o.k) o.y = .1; } } }); if (any || propStep.was) drawProps(); propStep.was = any;
    }
    function driveStep(h) {
      var i = input(), thr = i.y, final = CO.final, s = Math.sin(D.yaw), c = Math.cos(D.yaw), n = 0, k; if (ctx.touch && thr > -.5) { if (stick.id !== null) D.go = true; if (D.go) thr = Math.max(thr, .9); }   // touch: once he has taken the wheel it goes by itself, and the stick is for steering
      var plaza = D.s > CO.wrap - 27 && D.s < CO.wrap - 3, top = plaza ? 11.5 : final && D.s >= CO.wrap - 3 ? 20 : [15, 16, 17][D.lap], onRamp = CO.final && D.s > CO.foot - 7; if (onRamp) { thr = 1; D.vF = Math.max(D.vF, Math.min(18, D.vF + 26 * h)); top = 21; }   // the ramp itself never fails
      D.thr = thr; if (!!K.jump !== !!D.hb) { D.hb = !!K.jump; if (D.hb && D.vF > 3) snd('handbrake', null, 0, '-'); } if (onRamp && D.x < RAMP.x0 + 1.4 && !D.plk) { D.plk = true; snd('planks', null, { rate: gag ? .42 : 1 }, '-'); } else if (!onRamp) D.plk = false;
      if (thr > .05) D.vF += (D.vF < 0 ? 24 : 12.5 * (1 - clamp(D.vF / top, 0, 1) * .75)) * thr * h * (D.vF < top ? 1 : 0); else if (thr < -.05) D.vF += (D.vF > .5 ? 24 : 7 * (D.vF > -5 ? 1 : 0)) * thr * h; else D.vF -= clamp(D.vF, -1, 1) * 3 * h; if (!i.x && !onRamp && plaza && D.vF > 10 && Math.abs(turn(CO.p[clamp(Math.floor(D.s) + 11, 0, CO.len)].yaw, CO.p[clamp(Math.floor(D.s), 0, CO.len)].yaw)) > .5) D.vF -= 26 * h;   // hands off the wheel before a bend: it slows for him
      if (D.vF > top) D.vF -= 8 * h; if (K.jump) D.vF -= clamp(D.vF, -1, 1) * 15 * h;
      // help with the steering: look ahead and lean that way. While he steers it is the clear way it leans to, gently. With nobody at the wheel it is only the middle of
      // the road, too weakly for the bends: the car gets round, but by way of the kerbs, and of every limitation
      if (i.x) D.hand = 1.1; else if (D.hand > 0) D.hand -= h; var at = D.s + clamp(5 + D.vF * .42, 5, 13), firm = plaza || CO.final && D.s > CO.foot - 26 || D.lap === 0 && D.s < 12, p = D.hand > 0 || firm ? line(at) : CO.p[clamp(Math.round(at), 0, CO.len)], want = clamp(turn(D.yaw, Math.atan2(p.x - D.x, p.z - D.z)) * 2.0, -1, 1), help = CO.final && D.s > CO.foot - 26 ? 1 : i.x ? (want * i.x > 0 ? .25 : plaza ? .5 : .3) : plaza ? .9 : firm ? .62 : D.hand > 0 ? .5 : HANDS, aim = D.vF > 1 ? clamp(i.x * (1 - (help >= 1 ? .75 : 0)) + want * help, -1, 1) : i.x;
      D.st += (aim - D.st) * Math.min(1, h * 7); var v = Math.abs(D.vF), rate = D.st * 2.0 * clamp(v / 5, 0, 1) * (1 - .3 * clamp((v - 9) / 10, 0, 1)) * (D.vF < 0 ? -1 : 1) * (K.jump ? 1.35 : 1); D.yaw -= rate * h; if (v > 9.5) D.vF -= Math.abs(D.st) * 5.5 * h;
      D.vL += rate * D.vF * h * .55; D.vL *= Math.exp(-(K.jump ? 2.2 : 6.5) * h); D.slip = Math.abs(D.vL) / 2.4 + (thr < -.1 && D.vF > 6 ? .6 : 0) - .45;
      s = Math.sin(D.yaw); c = Math.cos(D.yaw); var vx = s * D.vF + c * D.vL, vz = c * D.vF - s * D.vL, o = { x: 0, z: 0 }; D.x += vx * h; D.z += vz * h;
      // solid things, kerbs and the ends of the block, felt at three points along the car
      var nx = 0, nz = 0, dd = 0, tq = 0, kind = ''; for (k = -1; k <= 1; k++) { var ox = s * 1.25 * k, oz = c * 1.25 * k; o.x = D.x + ox; o.z = D.z + oz; var bx = o.x, bz = o.z; push(o, .92, D.y); var kk = hitN.kind; edge(o); var ex = o.x - bx, ez = o.z - bz; if (ex || ez) { D.x += ex; D.z += ez; nx += ex; nz += ez; tq += k * (ex * c - ez * s); dd += Math.hypot(ex, ez); if (kk) kind = kk; } }
      if (dd > 0) { var l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; var into = -(vx * nx + vz * nz); if (into > 0) { vx += nx * into * 1.12; vz += nz * into * 1.12; vx *= 1 - .5 * h; vz *= 1 - .5 * h; D.vF = vx * s + vz * c; D.vL = (vx * c - vz * s) * .4; D.yaw += clamp(tq * 9, -1, 1) * Math.min(1, into / 5) * 2.6 * h; var al = Math.atan2(vx, vz); if (Math.hypot(vx, vz) > 2 && Math.abs(turn(al, D.yaw)) < 1.2) D.yaw += turn(al, D.yaw) * Math.min(1, h * 5);
        if (into > 2.5 && D.bump <= 0) { D.bump = .4; D.bv += 1.2; if (kind && kind !== 'bench' && kind !== 'cone' && kind !== 'planter' && into > 9 && D.cool <= 0) { bang(bag('crash')); if (mode !== 'drive') return; } else snd('nudge', null, { gain: clamp(.4 + into / 12, .4, 1) }, 'thump'); } } if (Math.hypot(vx, vz) > 3) D.scr = clamp(Math.hypot(vx, vz) / 13, .25, 1); }
      // nose against something and still on the gas: the car is eased round it, nobody has to find reverse
      D.jam = clamp((D.jam || 0) + (dd > 0 && Math.abs(thr) > .05 && Math.abs(D.vF) < 3 ? h * 3 : -h * 1.5), 0, 1); if (D.jam > .5 && thr > 0) { var jl = line(D.s + 4), jx = jl.x - D.x, jz = jl.z - D.z, jd = Math.hypot(jx, jz) || 1; D.x += jx / jd * 2.4 * h; D.z += jz / jd * 2.4 * h; D.yaw += clamp(turn(Math.atan2(jx, jz), D.yaw) * 3, -1, 1) * 1.7 * h; }
      if (D.bump > 0) D.bump -= h; if (D.cool > 0) D.cool -= h;
      // where he is along the course
      var best = 1e9, bi = D.s; for (k = Math.max(0, Math.floor(D.s) - 6); k <= Math.min(CO.len, D.s + 9); k++) { var q = CO.p[k], e = Math.hypot(q.x - D.x, q.z - D.z); if (e < best) { best = e; bi = k; } } D.s = bi; if (bi > D.best) D.best = bi;
      if (D.lap < LAPS - 1 && D.s >= CO.wrap) { D.lap++; D.s -= CO.wrap; D.best = D.s; D.s0 = 0; D.moved = D.s; if (D.laid !== D.lap) layProps(); if (P.hearts < MAXH) P.hearts++; gate(false); checkpoint(); driveTask(); snd('task', null, { pitch: 2 }, 'stage'); say(['', 'Decision: minor revisions. Once more round the block.', 'Reviewer 2 has one further point. Round again.'][D.lap], 2, 3.6); }
      if (!CO.final && D.lap === LAPS - 1 && D.s > CO.foot - 105) { CO.final = true; gate(true); driveTask(); snd('task', null, { pitch: 2 }, 'stage'); snd('gate', null, { delay: .7 }, '-'); blocker(); say('Your revisions are complete. Resubmit.', 2, 3.4); }
      for (k = CO.quarter.length - 1; k > 0; k--) if (D.s >= CO.quarter[k]) { if (D.s0 < CO.quarter[k]) { D.s0 = CO.quarter[k]; checkpoint(); if (k === 3 && !CO.final) layProps(Math.min(LAPS - 1, D.lap + 1)); D.radio = (D.radio || 0) + 1; if (D.radio < 6) { if (SX) radio(D.radio); else snd('radio'); say('Radio: ' + RADIO[D.radio % 6], 1, 3.6); } } break; }
      var tn = CO.p[clamp(D.s, 0, CO.len)].yaw, dot = Math.cos(turn(tn, D.yaw)); if (dot < -.35 && v > 2) { D.wrong += h; if (D.wrong > 1.6) { D.wrong = -4; say(bag('wrong'), 2); } } else if (D.wrong > 0) D.wrong = 0;
      D.off = best > 11 ? (D.off || 0) + h : 0; if (D.off > 1.6) { D.off = 0; var bk = Math.max(0, D.best - 2); toRoad(bk); st.rescues++; snd('rescue', null, 0, '-'); say('That road is outside the scope of the journal.', 2, 3.6); }
      if (D.s > (D.moved || 0) + 3 || Math.abs(D.s - D.moved) > 40) { D.moved = D.s; D.still = 0; } else if (Math.abs(i.y) + Math.abs(i.x) > .1) D.still += h; if (D.still > 4.5) { var back = Math.max(0, D.best - 6); while (back > 0 && blocked(line(back).x, line(back).z, 1.1)) back--; toRoad(back); D.best = back; st.rescues++; snd('rescue', null, 0, '-'); say('An editorial assistant has put your car back on the road.', 2, 3.6); }
      // reviewers under the wheels: up they go
      RV.forEach(function (r) { if (r.mode === 'fly' || r.mode === 'down' || !r.o.group.visible || r.parent !== undefined || v < 2.5 || !inCar(r.x, r.z, .36) || D.y - r.y > 1.2) return; if (r.road && r.road.last) { passenger(r); return; } var sd = ((r.x - D.x) * -c + (r.z - D.z) * s) > 0 ? 1 : -1; r.nap = 1.6; knock(r, s * v + -c * sd * v * .45, c * v + s * sd * v * .45, Math.min(11, v * .62), 6.2 + v * .13, true); if (r.road) r.road.s = -1; D.vF *= .95; st.bounced++; chat('bounce'); });
      suspend(h, thr, rate); if (CO.final && D.x <= RAMP.x1 + 1.2) launch();
    }
    function edge(o) {                                                              // the kerbs are the walls of the course; the last stretch narrows to the ramp
      if (o.x < -46 && Math.abs(o.z) < 14.2) { if (CO.final && Math.abs(o.z - RAMP.z) < 3.4 && o.x < RAMP.x0 + 1) { var w = Math.max(.05, RAMP.w / 2 - .95); o.z = clamp(o.z, RAMP.z - w, RAMP.z + w); return; } o.x = Math.max(o.x, -57.2); }
      o.x = Math.min(o.x, PX + 5.9); o.z = clamp(o.z, -13.15, 13.15); if (CO.final && o.x > RAMP.x0 && o.x < RAMP.x0 + 16 && o.z < -5) { var m = lerp(RAMP.w / 2 - .95, 3.3, (o.x - RAMP.x0) / 16); o.z = clamp(o.z, RAMP.z - m, RAMP.z + m); }
      if (o.x > -45.9 && Math.abs(o.z) < 6.9 && Math.abs(o.x - PX) > 2.4) { var w1 = o.x < PX, a = w1 ? o.x + 45.9 : 1e9, b = Math.abs(o.x - PX) - 2.4, e = 6.9 - Math.abs(o.z), m2 = Math.min(a, b, e); if (m2 === e) o.z += (o.z > 0 ? 1 : -1) * e; else if (m2 === a) o.x = -45.9; else o.x = PX + (w1 ? -2.4 : 2.4); }
    }
    function suspend(h, thr, rate) {
      var s = Math.sin(D.yaw), c = Math.cos(D.yaw), f = ground(D.x + s * 1.35, D.z + c * 1.35), b = ground(D.x - s * 1.35, D.z - c * 1.35); if (D.x < RAMP.x1 + 1.4 && CO.final) f = Math.max(f, RAMP.h); var y = (f + b) / 2; var kb = f > .07 && f < .3; if (kb !== !!D.kb) { D.kb = kb; if (Math.abs(D.vF) > 1.5 && f < .3) snd('kerb', null, { gain: speed() }, '-'); } if (Math.abs(y - D.y) > .05) D.bv += (y - D.y) * 1.5; D.y += (y - D.y) * Math.min(1, h * 18); D.pit += (Math.atan2(f - b, 2.7) - D.pit) * Math.min(1, h * 12); D.sq += (clamp(thr, -1, 1) * .03 * (Math.abs(D.vF) > 14 ? .4 : 1) - D.sq) * Math.min(1, h * 6); D.rol += (clamp(rate * D.vF * .006, -.09, .09) - D.rol) * Math.min(1, h * 7); D.bv -= D.by * 150 * h; D.bv *= Math.exp(-9 * h); D.by = clamp(D.by + D.bv * h, -.09, .12);
    }
    function drawCar(dt) {
      var air = mode === 'jump' || mode === 'end' || !carO.set; carO.roll = (carO.roll || 0) + D.vF * dt; car.position.set(D.x, D.y, D.z); car.rotation.set(air ? D.rol : 0, D.yaw + PI / 2, -D.pit - (air ? D.sq : 0), 'YZX');
      if (carO.set) carO.set({ steer: D.st, roll: carO.roll, brake: mode === 'drive' && (K.down && D.vF > .5 || !!K.jump), pitch: air ? 0 : D.sq + D.by * .5, bank: air ? 0 : D.rol });
      if (D.in) { sat(P); P.o.pose({ walk: 0, speed: 0, t: T, look: { yaw: -D.st * .5, pitch: 0 }, act: mode === 'end' || (mode === 'jump' && modeT > .5) ? 'cheer' : 'sit', k: mode === 'jump' ? clamp(modeT / 2, 0, 1) : (T * .7) % 1, steer: D.st }); if (P.o.lod) P.o.lod(cam); }
    }
    function chevrons() { var n = 0, s0 = Math.ceil((D.s + 7 - (T * 5) % 4) / 1) , i; for (i = 0; i < 9; i++) { var s = D.s + 6.5 + i * 4 - (D.s % 4); if (s > CO.len - 10) break; var p = line(s), k = clamp(1.15 - i * .07, .4, 1); V.set(p.x, ground(p.x, p.z) + .03, p.z); chev.setMatrixAt(n++, M4.compose(V, Q.setFromAxisAngle(UP, p.yaw), S3.set(k, 1, k * (1 + .25 * Math.sin(T * 7 - i))))); } void s0; chev.count = n; chev.instanceMatrix.needsUpdate = true; }

    /* ------------------------------------------------------------ the jump, and the sea */
    var J = { t: 0 }, gag = 0;
    function passenger(r) { if (r.parent !== undefined) return; r.parent = 1; r.seat = 0; r.sx = r.x; r.sy = r.y; r.sz = r.z; bubble(r, false); r.act = 'hit'; r.hold = true; if (SX) snd('bonnet', r); else { snd('boing', r); snd('thump', r); } if (mode === 'drive') { gag = 1; show(false); hushed(); bars(true); CS.cut = true; } }
    function passengerStep(dt) {                                                    // Reviewer 2 comes along
      var r = RV[1]; if (r.parent === undefined) return; sat(r); r.seat += dt * (gag ? 5 : 2.1); var k = Math.min(1, r.seat), g = r.o.group; if (k >= 1 && g.parent !== carO.in_) { carO.in_.add(g); r.act = 'sit'; } if (k < 1) { V.set(carO.seat.x, carO.seat.y, -carO.seat.z); car.updateMatrixWorld(true); V.applyMatrix4(car.matrixWorld); g.position.set(lerp(r.sx, V.x, k), lerp(r.sy, V.y, k) + Math.sin(k * PI) * 1.9, lerp(r.sz, V.z, k)); g.rotation.set(-k * TAU, D.yaw, 0, 'YXZ'); r.o.pose({ walk: 0, speed: 0, t: T, act: k < .3 ? 'hit' : 'sit', k: k }); }
      else { g.position.set(carO.seat.x, carO.seat.y, -carO.seat.z); g.rotation.set(0, -PI / 2, 0); r.o.pose({ walk: 0, speed: 0, t: T, act: 'sit', k: 0, steer: 0, offer: mode === 'jump' || mode === 'end' ? smooth(modeT * 2.5) : 0, look: { yaw: mode === 'end' ? .45 : r.seat > 1.15 || mode === 'jump' ? .95 : 0, pitch: 0 } }); }
      if (offer) { offer.visible = k >= 1 && mode !== 'drive' && !!r.o.hand; if (offer.visible) { r.o.hand(V); offer.position.set(V.x, V.y + .2, V.z); offer.rotation.set(0, Math.atan2(CS.x - V.x, CS.z - V.z) * .8, 0); } } if (r.o.lod) r.o.lod(cam);
    }
    function launch() { if (RV[1].parent === undefined) passenger(RV[1]); mode = 'jump'; modeT = 0; gag = 0; CS.cut = true; J.vx = Math.sin(D.yaw) * 19; J.vz = Math.cos(D.yaw) * 5; J.vy = 8.6; J.y0 = D.y; J.yaw0 = D.yaw; J.burst = J.said = false; J.g = 0; D.by = 0; D.sq = 0; D.st = 0; if (!SX) engine(false); J.fell = J.gone = false; snd('launch'); riff('newyearMuffle', .55); show(false); hushed(); bars(true); chev.visible = false; st.time = runT; }
    function bars(on_) { root.classList.toggle('bars', !!on_); if (on_ && !U.lb) { U.lb = ['top', 'bottom'].map(function (p) { var e = el('nys-lb'); e.style[p] = 0; e.style.transform = 'translateY(' + (p === 'top' ? '-100%' : '100%') + ')'; void e.offsetWidth; e.style.transform = ''; root.insertBefore(e, U.sub); return e; }); U.sub.style.bottom = '1.35em'; } else if (!on_ && U.lb) { U.lb.forEach(function (e) { e.remove(); }); U.lb = null; U.sub.style.bottom = ''; } }
    function jumpStep(h) {
      J.g += h; J.vy -= 9.4 * h; D.x += J.vx * h; D.z += J.vz * h; D.y += J.vy * h; var k = smooth(J.g / 1.7); D.yaw = J.yaw0 + .95 * k; D.pit = lerp(.24, -.16, smooth(J.g / 1.9)); D.rol = .10 * Math.sin(k * PI);
      if (!J.burst && J.g > .5) { J.burst = true; if (W.confettiBurst) try { W.confettiBurst(D.x - 1, D.y + 1.5, D.z, 220); W.confettiBurst(D.x - 5, D.y + 1, D.z + 2, 160); } catch (e) {} burst(D.x, D.y + 1.6, D.z, 60, 6); snd('confetti', null, 0, '-'); }
      if (!J.fell && J.g > 1.1) { J.fell = true; snd('fall.sea', null, 0, '-'); }
      if (!J.said && J.g > .12) { J.said = true; say('Reviewer 2: \u201cOne further comment.\u201d', 2, 4); }
      if (D.y < -.7 && J.vy < 0) { mode = 'end'; modeT = 0; D.y = -.7; J.vx *= .16; engine(false); snd('splash'); riff('newyearMuffle', 0); if (W.splash) try { W.splash(D.x, D.z); } catch (e) {} burst(D.x, .3, D.z, 24, 6); if (!reduced) CS.shake = .4; }
    }
    function floatStep(h) { D.x += J.vx * h; D.z += J.vz * h * .3; J.vx *= Math.exp(-1.6 * h); D.yaw += (J.yaw0 + 2.5 + .1 * Math.sin(T * .6) - D.yaw) * Math.min(1, h * 1.5); D.y = -.84 + .08 * Math.sin(T * 1.7) - .5 * Math.exp(-modeT * 1.4) * Math.sin(modeT * 5); D.pit += (.05 * Math.sin(T * 1.3) - D.pit) * Math.min(1, h * 2.5); D.rol += (.06 * Math.sin(T * 1.05 + 1) - D.rol) * Math.min(1, h * 2.5); if (modeT > .8 && !J.gone) { J.gone = true; snd('steam', null, 0, '-'); } if (modeT > 1.7 && !U.card) { snd('stamp'); if (!riff('stinger', 'nyaccepted')) snd('accept'); hushed(); card('end'); if (W.confettiBurst) try { W.confettiBurst(D.x + 6, 5, D.z, 200); } catch (e) {} snd('confetti', null, { gain: .6, delay: .35 }, '-'); } }

    /* ------------------------------------------------------------ the camera */
    function solid3(x, y, z) { for (var i = 0; i < BIGCOL.length; i++) { var c = BIGCOL[i]; if (!c.off && c.h > y - .15 && x > c.x0 - .25 && x < c.x1 + .25 && z > c.z0 - .25 && z < c.z1 + .25) return true; } return y < ground(x, z) + .22; }
    function post(x, z) { for (var i = 0; i < COL.length; i++) { var c = COL[i]; if (c.h > 3 && c.x1 - c.x0 < .7 && x > c.x0 - .5 && x < c.x1 + .5 && z > c.z0 - .5 && z < c.z1 + .5) return true; } return false; }      // a trunk or a lamp post right in front of the lens
    var LK = { x: 0, y: 0, z: 0 };
    function camera(dt) {
      var x, y, z, tx, ty, tz, fov = 50, k, e = 1, s, c, upr = clamp(size.w / size.h, .5, 1);   // upr: under 1 on an upright phone, where he stands nearer the middle and the lens is wider
      if (mode === 'intro') { k = clamp(modeT / 4.6, 0, 1); var q = reduced ? .5 : k; x = lerp(11.6, 10.4, q); y = lerp(1.15, 1.5, q); z = -9.2; tx = -6; ty = 1.95; tz = -9.6; fov = 46; CS.cut = true; }
      else if (mode === 'play' || (mode === 'dead' && !D.in)) {
        s = Math.sin(CS.yaw); c = Math.cos(CS.yaw); var cp, sp, sh = .62 * upr, px = P.x + c * sh, pz = P.z - s * sh, py = P.y * .7 + 1.42; if (solid3(px, py, pz)) { px = P.x; pz = P.z; } var want = mode === 'dead' ? 3.4 + modeT * .3 : 4.0 + 1.1 * (1 - upr) * 2 + .5 * clamp(P.v / RUN, 0, 1);
        var reach = function (p) { var h = Math.cos(p), v = Math.sin(p), q = .3; while (q < want && !solid3(px + s * h * (q + .15), py + v * (q + .15), pz + c * h * (q + .15))) q += .15; while (q > .9 && post(px + s * h * q, pz + c * h * q)) q -= .15; return q; }, d = reach(CS.pitch), over = 0, d2;
        if (d < want - .6 && (d2 = reach(CS.pitch + .3)) > d + .6) { d = d2; over = .3; } else if (mode === 'play' && RV.filter(function (r) { return r.mode === 'chase'; }).length > 1) over = .13; CS.lift = (CS.lift || 0) + (over - (CS.lift || 0)) * Math.min(1, dt * 7); cp = Math.cos(CS.pitch + CS.lift); sp = Math.sin(CS.pitch + CS.lift);      // a parked car behind him: look over it, not down his collar
        CS.dist = d < CS.dist ? Math.max(d, CS.dist - dt * 30) : CS.dist + (d - CS.dist) * Math.min(1, dt * 3); d = CS.dist; x = px + s * cp * d; y = py + sp * d + .04; z = pz + c * cp * d; tx = px - s * 6; tz = pz - c * 6; ty = py - sp * 6 + (mode === 'dead' ? -1.6 * smooth(modeT / 1.5) : .22); fov = 50 + 6 * clamp(P.v / RUN, 0, 1) * (reduced ? 0 : 1); e = 1 - Math.exp(-dt * 13);
      } else if (gag && mode === 'drive') {                                          // from the ramp ahead, looking back at the two of them
        s = Math.sin(D.yaw); c = Math.cos(D.yaw); x = D.x + s * 4.4 + c * 1.5; z = D.z + c * 4.4 - s * 1.5; y = Math.max(D.y + 1.75, ground(x, z) + .8); tx = D.x - s * .3; tz = D.z - c * .3; ty = D.y + 1.15; fov = 44; e = 1;
      } else if (mode === 'drive' || mode === 'dead') { s = Math.sin(D.yaw); c = Math.cos(D.yaw); CS.cy = CS.cut || !isFinite(CS.cy) ? D.yaw : CS.cy + turn(D.yaw, CS.cy) * Math.min(1, dt * 4.2); var cs = Math.sin(CS.cy), cc = Math.cos(CS.cy), bk = 5.4 + clamp(D.vF, 0, 20) * .045 + (1 - upr) * 5; x = D.x - cs * bk; z = D.z - cc * bk; y = D.y + 2.4 + (1 - upr) * 1.6; tx = D.x + s * 5; tz = D.z + c * 5; ty = D.y + 1.05; fov = 52 + (1 - upr) * 14 + (reduced ? 0 : 11 * smooth((D.vF - 5) / 15)); e = 1 - Math.exp(-dt * 16); CS.yaw = D.yaw + PI; }
      else {                                                                        // behind and below, the car crossing the sun, which is a little left of due west and five degrees up
        k = mode === 'jump' ? J.g : 1.9; var dist = mode === 'jump' ? 8.6 + 1.6 * k + (1 - upr) * 9 : 10, sx = -.981, sz = .155, lat = mode === 'jump' ? lerp(1.9, -1.9, clamp(k / 1.7, 0, 1)) : -2.4; if (mode === 'jump' || !J.cam) { x = D.x - sx * dist + sz * lat; z = D.z - sz * dist - sx * -lat * -1; y = Math.max(ground(clamp(D.x + dist, -61, 0), z) + .7, D.y - .35 - .4 * smooth(k / 1.2)); if (D.x + dist < -62) y = Math.max(.75, D.y - .5); tx = D.x; ty = D.y + .75; tz = D.z; J.last = { x: x - D.x, z: z - D.z }; }
        if (mode === 'end') { J.cam = J.cam || { x: D.x + 9.4 + (1 - upr) * 12, z: D.z + J.last.z }; x = J.cam.x + (reduced ? 0 : Math.sin(T * .2) * .35); z = J.cam.z; y = 1.25 + .08 * Math.sin(T * .9); tx = D.x - 3; tz = D.z - .2 + (size.w > size.h ? 3.7 : 0); ty = 2.5; } fov = 44; e = CS.cut ? 1 : 1 - Math.exp(-dt * (mode === 'jump' ? 5 : 2.6)); }
      if (CS.cut) { e = 1; CS.cut = false; CS.jumped = true; CS.dist = mode === 'play' ? CS.dist : 4; } CS.x += (x - CS.x) * e; CS.y += (y - CS.y) * e; CS.z += (z - CS.z) * e; CS.tx += (tx - CS.tx) * e; CS.ty += (ty - CS.ty) * e; CS.tz += (tz - CS.tz) * e; CS.fov += (fov - CS.fov) * (e === 1 ? 1 : Math.min(1, dt * 3)); if (!isFinite(CS.x + CS.y + CS.z + CS.tx + CS.ty + CS.tz + CS.fov)) { CS.x = P.x + 5; CS.y = 2; CS.z = P.z; CS.tx = P.x; CS.ty = 1.4; CS.tz = P.z; CS.fov = 50; CS.yaw = isFinite(CS.yaw) ? CS.yaw : PI / 2; CS.cy = D.yaw; CS.cut = true; self.debug.lostCam = (self.debug.lostCam || 0) + 1; }      // a number gone wrong here is a black screen for good: start again from behind him
      var hx = 0, hy = 0; if (CS.shake > 0) { CS.shake -= dt; hx = Math.sin(T * 71) * CS.shake * .16; hy = Math.cos(T * 83) * CS.shake * .16; }
      cam.position.set(CS.x + hx, CS.y + hy, CS.z); cam.lookAt(LK.x = CS.tx, LK.y = CS.ty, LK.z = CS.tz); if (cam.fov !== CS.fov) { cam.fov = CS.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      if (W.spots && W.spots.hero) { W.spots.hero.x = D.in ? D.x : P.x; W.spots.hero.z = D.in ? D.z : P.z; }
    }

    /* ------------------------------------------------------------ the opening: the nine, as on the title, and then the wind */
    function intro() { mode = 'intro'; modeT = 0; show(false); bars(true); P.o.group.visible = false; RV.forEach(function (r, i) { r.x = LINEUP[i][0]; r.z = LINEUP[i][1]; r.y = 0; r.yaw = PI / 2 + (i % 3 - 1) * .08; r.v = 1.3; r.act = null; r.mode = 'post'; }); say('Nine reviewers. Five reports. ' + (DAY0 - 3) + ' days overdue.', 2, 2.6); J.w = false; reports.forEach(function (o, i) { var r = RV[[0, 3, 4, 7, 8][i]]; o.x = r.x + .5; o.z = r.z; o.y = 1.1; o.mesh.visible = false; }); }
    function introStep(h) {
      var blow = modeT > 2.3; RV.forEach(function (r, i) { if (!blow) { r.x += h * r.v; } else { r.v = 0; r.yaw += turn(-PI / 2, r.yaw) * Math.min(1, h * (4 + i % 3 * 2)) * (modeT > 2.7 ? 1 : 0); } r.look = blow ? null : { x: 14, y: 1.5, z: -9.6 }; });
      if (blow && !J.w) { J.w = true; snd('gust', null, 0, 'launch'); snd('flurry', null, { delay: SX ? .12 : 0 }, 'paper'); reports.forEach(function (o, i) { var r = RV[[0, 3, 4, 7, 8][i]]; o.x = r.x + .6; o.z = r.z; o.mesh.visible = true; }); burst(4, 1.4, -9.5, 40, 6); say('And then the wind got up.', 2, 2.4); RV.forEach(function (r, i) { if (i % 2) act(r, 'jump', .6); }); }
      if (blow) reports.forEach(function (o, i) { var k = modeT - 2.3; o.x -= h * (6 + 9 * k); o.y = 1.2 + 1.7 * smooth(k) + .4 * Math.sin(T * 6 + i); o.z += h * Math.sin(T * 3 + i * 2) * 2.4; }); SCR.forEach(function (s) { if (s.life > 0) s.vx -= 13 * h; });
      if (modeT > 4.6) begin();
    }
    function begin() {                                                              // hand him over
      mode = 'play'; modeT = 0; bars(false); show(true); P.o.group.visible = true; reports.forEach(function (o) { o.x = o.d.x; o.y = o.d.y; o.z = o.d.z; o.mesh.visible = o.shaft.visible = !o.got; }); stand(START); placeCrowd(); parkCar(); CS.cut = true; CS.dist = 4; taskS = ''; tasks(); if (stage === 'a') footKeys(); checkpoint(); hushed(); quiet = 2; release(); grab(); KB.t = 0; snd('task', null, 0, 'stage');
    }
    function go(s) {                                                                // straight to a stage (tests, and the shell's nystage)
      clearCard(); bars(false); show(true); J.cam = null; later = []; reports.forEach(function (o, i) { o.got = s === 'b' ? i < 2 : s !== 'a'; }); got = reports.filter(function (o) { return o.got; }).length; stage = s === 'a' ? 'a' : s === 'b' ? 'b' : 'c'; P.hearts = MAXH; heat = stars = 0; begin(); got = reports.filter(function (o) { return o.got; }).length; if (stage === 'b') stand({ x: 7.5, z: -9.4, yaw: -PI / 2 }); if (s === 'c') stand({ x: 14, z: -10.4, yaw: -PI / 2 }); checkpoint(); taskS = ''; tasks();
      if (s === 'drive' || s === 'jump' || s === 'end') { getIn(); if (s !== 'drive') { D.lap = LAPS - 1; toRoad(CO.foot - 44); D.best = D.s; D.s0 = D.s; checkpoint(); D.vF = 14; driveTask(); } if (s === 'end') { D.x = RAMP.x1 + 1; D.z = RAMP.z; D.yaw = -PI / 2; D.y = RAMP.h; launch(); RV[1].seat = 1; for (var i = 0; i < 400 && mode === 'jump'; i++) { jumpStep(.01); modeT += .01; } modeT = 1.2; } }
    }

    /* ------------------------------------------------------------ every frame */
    function update(dt) {
      if (!self.active) return; dt = clamp(+dt || 0, 0, .1); modeT += dt; slow = 1; if (mode === 'dead') slow = .28; if (gag && mode === 'drive') slow = .24; if (mode === 'jump') slow = J.g < .18 ? 1 : J.g < .95 ? lerp(1, .2, smooth((J.g - .18) / .1)) : lerp(.2, 1, smooth((J.g - .95) / .25)); if (reduced && mode === 'jump') slow = Math.max(slow, .35);
      var sd = dt * slow, n = Math.ceil(sd / .0167), h = n ? sd / n : 0, i; T += sd; if (mode === 'play' || mode === 'drive') runT += dt;
      for (i = 0; i < n && self.active; i++) {
        if (mode === 'intro') introStep(h); else if (mode === 'play') { walkStep(h); reportStep(h); if (mode === 'play' && self.active) crowdStep(h); } else if (mode === 'drive') { driveStep(h); crowdStep(h); propStep(h); } else if (mode === 'jump') jumpStep(h); else if (mode === 'end') floatStep(h); else if (mode === 'dead') { if (D.in) { D.vF *= Math.exp(-2.5 * h); D.x += Math.sin(D.yaw) * D.vF * h; D.z += Math.cos(D.yaw) * D.vF * h; } else crowdStep(h); } ballStep(h);
      }
      if (!self.active) return; for (i = later.length - 1; i >= 0; i--) if (T >= later[i][0]) { var f = later.splice(i, 1)[0][1]; f(); }
      if (mode === 'play' && stage === 'c') { boxCar(); var nr = nearCar(); if (nr && !D.nr) snd('ask', D, 0, '-'); D.nr = nr; D.wait = nr && P.v < 1 ? (D.wait || 0) + dt : 0; put('ask', U.ask, keyword('F &nbsp;Borrow the car', 'REBUT to borrow the car')); U.ask.style.display = nr ? '' : 'none'; if (D.wait > 1.6) getIn(); } else U.ask.style.display = 'none';
      if (mode === 'play') NP.forEach(function (p) { var d = Math.hypot(P.x - p.x, P.z - p.z); p.look = d < 9 ? { x: P.x, y: 1.5, z: P.z } : null; if (d < 3 && !p.told && st.time0 + 6 < T && sayT <= 0) { p.told = 1; say(p.say, 1, 4); } });
      if (mode === 'dead' && U.card && modeT > .9) U.card.style.opacity = 1;
      // draw
      var all = RV.concat(NP); if (!D.in) { all.push(P); if (P.squash > 0) { var q = Math.sin(P.squash / .16 * PI) * .12; P.o.group.scale.set(1 + q, 1 - q, 1 + q); } else P.o.group.scale.set(1, 1, 1); if (P.inv > 0 && mode === 'play' && P.stun <= 0 && !reduced) P.o.group.visible = (P.inv * 6) % 1 > .26 || P.inv > 1.75; else P.o.group.visible = mode !== 'intro'; } else P.o.group.visible = true;
      RV.forEach(function (r, i) { r.dist = (r.dist || 0) + r.v * sd; var b = bub[i]; b.visible = !!r.bub && r.o.group.visible; if (b.visible) { r.bub += dt; var k = Math.min(1, (r.bub - 1) * 7), z = .62 * k * (1 + .5 * Math.max(0, 1 - Math.abs((r.bub - 1.16) * 9))); b.scale.set(z, z, 1); b.position.set(r.x, r.y + 2.35, r.z); if (r.bub > 2.2) r.bub = 0; } if (r.parent === undefined) { var cd = Math.hypot(r.x - CS.x, r.z - CS.z); if (r.near !== (cd < .6)) { r.near = cd < .6; r.o.group.visible = !r.near; } } });
      all.forEach(function (a) { if (a.o.group.visible) pose(a, sd); }); passengerStep(sd); drawCar(sd); groundFeet(); scrapStep(sd);
      reports.forEach(function (o, i) { if (o.got) return; var dim = stage === 'a' && i > 1 && mode === 'play'; o.mesh.position.set(o.x, o.y + .08 * Math.sin(T * 2.2 + i) + ground(o.x, o.z), o.z); o.mesh.rotation.set(.12 * Math.sin(T * 1.7 + i), mode === 'intro' || o.go ? T * 9 + i : T * 1.6 + i, .1 * Math.sin(T * 2.3 + i)); o.shaft.position.set(o.x, ground(o.x, o.z), o.z); o.shaft.visible = o.shaft.visible && mode === 'play'; if (dim) o.shaft.scale.set(.6, .8, .6); else o.shaft.scale.set(1, 1, 1); });
      carShaft.visible = mode === 'play' && stage === 'c'; carShaft.position.set(D.x, 0, D.z); board.up_ += ((board.want || 0) - board.up_) * Math.min(1, dt * 1.6); board.position.y = board.up_ * 3.5; if (mode === 'drive') chevrons();
      camera(dt); try { beds(dt, sd); } catch (e) { try { SX.off(); } catch (e2) {} SX = null; } subs(dt); if (mode === 'play' || mode === 'drive') { hud(dt); marker(); } W.update(dt * (mode === 'jump' ? Math.max(slow, .3) : 1), T);
    }
    function render() {                                                             // nobody stands between the lens and the author: whoever does is seen through
      if (!self.active) return; var ax = D.in ? D.x : P.x, az = D.in ? D.z : P.z, vx = ax - CS.x, vz = az - CS.z, l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
      RV.concat(NP).forEach(function (r) {
        var x = r.x - CS.x, z = r.z - CS.z, f = x * vx + z * vz, q = Math.abs(x * vz - z * vx), d = Math.hypot(x, z), want = 0;
        if (r.parent !== undefined || mode === 'intro' || mode === 'jump' || mode === 'end') want = 0; else if (mode === 'drive') want = f > 0 && f < l - 2.6 && q < .95 && r.mode !== 'fly' ? .85 : 0;
        else if (f > -.4 && f < l - .45) want = d < 1.7 ? .88 : q < (mode === 'dead' ? .9 : .72) ? .78 : 0;
        r.thin = CS.jumped ? want : (r.thin || 0) + (want - (r.thin || 0)) * (want > (r.thin || 0) ? .35 : .12); if (r.o.fade) r.o.fade(r.thin); else r.o.group.visible = r.o.group.visible && r.thin < .5;
      }); CS.jumped = false; W.render();
    }
    function resize(w, h) { size.w = w; size.h = h; if (W.resize) W.resize(w, h); if (root) { root.style.fontSize = clamp(Math.min(h / 720, w / (ctx.touch && w < 900 || w < 760 || w < h * .9 ? 430 : 1180)) * 16, 9, 30).toFixed(2) + 'px'; root.classList.toggle('nar', w < 760 || w < h * .9); } }
    function start(s) {
      if (self.active) return; while (built < self.steps.length) self.steps[built++][1](); st = { time: 0, time0: 0, hits: 0, crashes: 0, rebuts: 0, bounced: 0, leapt: 0, deaths: 0, jumps: 0, rescues: 0, boxes: 0, cones: 0, limits: 0, order: [], noticed: 0, verdict: '' }; self.debug.st = st; self.active = true; runT = 0; T = 0; hmT = penT = 0; RV.forEach(function (r) { r.hm = 0; }); got = 0; stage = 'a'; self.debug.said.length = 0; build(); listen(); resize(host.clientWidth || size.w, host.clientHeight || size.h);
      car.visible = true; parkCar(); feet.visible = true; try { if (ctx.music) ctx.music('newyear'); } catch (e) {} SX = null; try { SX = window.NYSounds && ctx.sfx ? window.NYSounds({ kit: ctx.sfx, on: ctx.musicOn, listener: cam }) : null; } catch (e) {} if (!SX) audio(); s = s || ctx.stage || test.stage; if (s && s !== 'title') go(s); else { NP.forEach(function (n) { n.o.group.visible = true; n.y = ground(n.x, n.z); }); RV.forEach(function (r) { r.o.group.visible = true; }); intro(); }
    }
    function stop(last) {
      if (!self.active) return; self.active = false; if (host.style && touch0 !== undefined) host.style.touchAction = touch0; L.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); }); L.length = 0; release(); engine(false); riff('newyearMuffle', 0); murmur(-1); if (SX) { SX.off(last === 'page' ? last : ''); SX = null; } if (bus) try { bus.gain.setTargetAtTime(0, AC.currentTime, .25); var b = bus; setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 1500); } catch (e) {} AC = bus = null; mode = 'off'; clearCard(); if (root) root.remove(); root = null; U = {};
      if (P.o && P.o.group.parent !== scene) scene.add(P.o.group); RV.forEach(function (r) { if (r.o.group.parent !== scene) scene.add(r.o.group); });
      added.forEach(function (o) { scene.remove(o); }); disposables.forEach(function (x) { try { x.dispose(); } catch (e) {} }); [feet, scraps, cones, boxes, limits, chev].forEach(function (m) { if (m) try { m.dispose(); } catch (e) {} }); added.length = disposables.length = 0; movers.length = 0; self.done = true;
    }
    // the shell may run the steps itself: each one only ever once
    self.steps.forEach(function (s, i) { var f = s[1]; s[1] = function () { if (s.ran) return; s.ran = true; f(); built = Math.max(built, i + 1); }; });
    self.debug = { P: P, D: D, RV: RV, NP: NP, CO: CO, CS: CS, K: K, reports: reports, PR: PR, SPOTS: SPOTS, get chev() { return chev; }, COL: COL, said: [], st: null, go: go, release: release, blocked: blocked, listeners: function () { return L.length; }, keys: function () { return K; }, hurt: function () { P.inv = 0; caught(RV[0]); }, die: function () { P.hearts = 0; die(); }, god: function (v) { god = v; }, line: line, plan: plan,
      get gag() { return gag; }, get mode() { return mode; }, get stage() { return stage; }, get got() { return got; }, get stars() { return stars; }, get heat() { return heat; }, set heat(v) { heat = v; }, get modeT() { return modeT; }, get T() { return T; }, get runT() { return runT; }, get slow() { return slow; }, get sound() { return SX; }, get root() { return root; } };
    return self;
  };
  window.NYStreet.sign = sign;
})();
