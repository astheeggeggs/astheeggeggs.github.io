/* =============================================================================
   KARAMBIT.JS: after five finished games the first-person man has a knife in his left hand. Every key the fight does not need is a trick with it.
   It does nothing useful, and that is the joke: no hit test, no score, no Math.random, nothing in the fight can tell that it is there.

   The tricks themselves are data in karambit-tricks.js; how to write one is in .dev/karambit/TRICKS.md. Built by quest.js, only at five clears and only
   for the fight; nothing happens when this file is loaded. ES5, never throws into the host: any fault puts the knife away for good.

   var K = QuestKarambit({ THREE, camera, renderer, root, audio(), palette {hand, sleeve, cuff}, weapon, fore [the BFG's own left hand's meshes] })   -> null if it cannot be
     K.draw(short)          take it out at the next frame it may be seen (short: after REJECTED!)
     K.key(code, down, e)   a key went down or up. Decides for itself what is a trick, what a flick, and what must not reach the browser
     K.update(dt, s)        every frame of the fight. s: { on, bfg, speed, walkT, yaw, pitch, aspect, hurt, control }
     K.setVisible(false)    away at once (REJECTED!, the HUD off, the rocket). update() with s.on brings it back
     (neon: true in the lit city of New Year's Day, whose picture brightens what is self-lit)
     K.blur()  K.dispose()  K.names()  K.play(id or code)  K.info()

   The stage: everything lives in one group that hangs from the camera. Its origin is where the left hand rests, x right, y up, z towards the player; the unit is
   the paper hand's (the hand is 0.22 wide, the knife 0.62 long). Angles in degrees, spin in turns.
   ============================================================================= */
(function () {
  'use strict';
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ------------------------------------------------------------ easing: how a movement arrives */
  var E = {
    lin: function (u) { return u; },
    in: function (u) { return u * u; }, in3: function (u) { return u * u * u; },
    out: function (u) { return 1 - (1 - u) * (1 - u); }, out3: function (u) { u = 1 - u; return 1 - u * u * u; },
    io: function (u) { return u * u * (3 - 2 * u); },
    snap: function (u) { return u >= 1 ? 1 : 1 - Math.pow(2, -9 * u); },                                    // there at once, then settles
    back: function (u) { u -= 1; return 1 + u * u * (2.7 * u + 1.7); },                                     // a tenth too far, and back
    anti: function (u) { return u * u * (2.7 * u - 1.7); },                                                 // draws back first
    spring: function (u) { return u >= 1 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(u * 15); },                // rings two or three times
    bounce: function (u) { var n = 7.5625, d = 2.75; return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + 0.75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + 0.9375 : n * (u -= 2.625 / d) * u + 0.984375; },
    hold: function (u) { return u >= 1 ? 1 : 0; }
  };

  /* ------------------------------------------------------------ the pose: one number per channel */
  // hand: hx hy hz place, hrx hry hrz angles, f1..f4 fingers (0 straight, 1 fist; f1 is the index finger), th thumb (0 out, 1 over the fingers), sp spread
  // knife: kx ky kz, krx kry krz, spin (turns round the ring), pv (what the angles turn about: 0 the ring, 0.5 the middle, 1 the tip), ks size; gl: the glint along the edge, 0..1
  var CH = ['hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'f1', 'f2', 'f3', 'f4', 'th', 'sp', 'kx', 'ky', 'kz', 'krx', 'kry', 'krz', 'spin', 'pv', 'ks', 'gl', 'hs'];
  var ANG = { hrx: 360, hry: 360, hrz: 360, krx: 360, kry: 360, krz: 360, spin: 1 }, KCH = ['kx', 'ky', 'kz', 'krx', 'kry', 'krz', 'pv'], PCH = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'];
  var IDLE = { hx: 0, hy: 0, hz: 0, hrx: -30, hry: 24, hrz: -14, f1: 0.62, f2: 0.86, f3: 0.9, f4: 0.94, th: 0.72, sp: 0, kx: 0, ky: 0, kz: 0, krx: 0, kry: 0, krz: 0, spin: 0, pv: 0, ks: 1, gl: 0, hs: 1 };
  // hands to start from: { pre: 'point' } in a row stands for all of these
  var PRE = {
    idle: IDLE,
    fist:  { f1: 0.9, f2: 0.95, f3: 0.97, f4: 1, th: 0.85, sp: 0 },
    open:  { f1: 0.12, f2: 0.08, f3: 0.1, f4: 0.16, th: 0.1, sp: 0.6 },
    cup:   { f1: 0.4, f2: 0.42, f3: 0.44, f4: 0.48, th: 0.3, sp: 0.35 },                                   // a hollow hand: catching, holding an apple
    point: { f1: 0.0, f2: 0.92, f3: 0.95, f4: 0.98, th: 0.8, sp: 0 },                                      // the index finger alone: for the ring to turn on
    away:  { hrx: -84, hry: 150, hrz: 0, f1: 0.02, f2: 0.9, f3: 0.94, f4: 0.98, th: 0.7, sp: 0 },          // pointing at the fight: a spin is a full disc from here
    up:    { hrx: -6, hry: 20, hrz: 0, f1: 0.0, f2: 0.92, f3: 0.95, f4: 0.98, th: 0.8, sp: 0 },            // pointing at the sky: a spin is a rotor
    tray:  { hrx: -72, hry: 0, hrz: 0, f1: 0.05, f2: 0.03, f3: 0.05, f4: 0.1, th: 0.05, sp: 0.5 },         // the flat hand, palm up
    thumb: { hrx: -58, hry: 96, hrz: 0, f1: 0.95, f2: 0.96, f3: 0.97, f4: 1, th: 0, sp: 0 }                // thumbs up
  };

  /* ------------------------------------------------------------ keys */
  var CONTROLS = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, KeyQ: 1, KeyE: 1, Space: 1, KeyF: 1, Enter: 1 };
  var MODS = { ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Control', ControlRight: 'Control', AltLeft: 'Alt', AltRight: 'Alt', MetaLeft: 'Meta', MetaRight: 'Meta', OSLeft: 'Meta', OSRight: 'Meta' };
  // what would scroll the page, open the quick search or go back: by place on the keyboard and by what it types (layouts, and a number pad without NumLock)
  var GRAB = { Quote: 1, Slash: 1, Backspace: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, NumpadDivide: 1 }, GRABKEY = { '/': 1, "'": 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Backspace: 1 };
  var MAC = typeof navigator !== 'undefined' && /Mac|iP(hone|ad|od)/.test(navigator.platform || '');

  /* ------------------------------------------------------------ a trick from its rows (TRICKS.md): one list of keys per channel */
  function ease(e) { return typeof e === 'function' ? e : E[e] || E.io; }
  function put(T, ch, t, v, e) { var k = T[ch] || (T[ch] = { t: [], v: [], e: [] }); k.t.push(t); k.v.push(v); k.e.push(e); }
  function home(ch, v) { var m = ANG[ch]; return m ? Math.round((v - IDLE[ch]) / m) * m + IDLE[ch] : IDLE[ch]; }
  // how a trick with a prop ends: the ring once more, while the card falls. out: [kind, when, from when he lets it turn slowly on the finger while the card is looked at (or nothing)]
  var GRIP = { pre: 'fist', hrx: -30, hry: 40, hrz: -12, hx: 0.02, hy: 0.02, hz: 0, on: 'grip' }, BYE = {
    whirl: { a: { pre: 'away', hx: 0, hy: 0.1, hz: 0 }, n: 2 }, wheel: { a: { pre: 'up', hrx: -20, hry: 0, hrz: -76, hx: -0.12, hy: 0.1, hz: 0 }, n: 2 }, rotor: { a: { pre: 'up', hrx: -34, hx: 0.04, hy: -0.08, hz: -0.06 }, n: 3 },
    toss: { ax: 'z', n: 1, h: 0.34 }, over: { ax: 'x', n: -2, h: 0.4 }
  };
  function leave(tr) {
    if (!tr.out) return tr;
    var o = {}, k, n = tr.out[0], t = tr.out[1], sh = tr.out[2], b = BYE[n], s = 0, r, e, ev = (tr.ev || []).slice(); for (k in tr) o[k] = tr[k];
    r = (tr.rows || []).filter(function (x) { return x[0] < (sh || t) - 1e-6; }); r.push([sh || t, {}]);
    function pose(a, q) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in q) o[k] = q[k]; return o; }
    if (sh) { s = 0.75 * (t - sh - 0.16); r.push([sh + 0.16, { pre: 'away', hx: tr.outx == null ? -0.34 : tr.outx, hy: 0.06, hz: 0, on: 'ring', spin: 0, ks: 0.86 }, 'io'], [t, { spin: s }, 'in']); }
    if (n === 'toss' || n === 'over') {
      r.push([t + 0.1, { hy: -0.12, hrx: -46 }, 'io'], [t + 0.18, { pre: 'open', hy: 0.12, hrx: -26, ks: 1 }, 'in'], [t + 0.34, { hx: 0, hy: 0, hry: 24, hrz: -14 }, 'io'], [t + 0.6, { pre: 'fist', hrx: -30, hx: 0.01, hy: -0.02 }, 'snap']);
      o.fly = (tr.fly || []).concat([[t + 0.17, t + 0.56, { h: b.h, turns: b.n, axis: b.ax }]]); e = t + 0.78;
    } else if (n === 'roll') {
      r.push([t + 0.15, { hx: 0.02, hy: 0.1, hz: 0, hrx: -58, hry: 176, hrz: -6, f1: 0.05, f2: 0.32, f3: 0.36, f4: 0.42, th: 0.5, on: 'ring', spin: s, ks: 1 }, 'io'], [t + 0.21, { spin: s + 0.5 }], [t + 0.22, { on: 'f2', f1: 0.34, f2: 0.05 }], [t + 0.33, { spin: s + 1 }], [t + 0.34, { on: 'f3', f2: 0.38, f3: 0.05 }], [t + 0.58, { spin: Math.ceil(s) + 2 }, 'io'], [t + 0.66, GRIP, 'snap']);
      ev.push([t + 0.22, 'clack'], [t + 0.34, 'clack'], [t + 0.62, 'snap']); e = t + 0.84;
    } else if (n === 'flip') {
      r.push([t + 0.15, { hx: 0.1, hy: 0.1, hz: 0, hrx: -50, hry: 168, hrz: -4, f1: 0.5, f2: 0.55, f3: 0.6, f4: 0.7, th: 0.4, krx: 0, kry: 0, krz: 0, ks: 1, on: 'grip', spin: s }, 'io'], [t + 0.22, { spin: Math.ceil(s) + 0.5 }, 'snap'], [t + 0.35, { spin: Math.ceil(s) + 1 }, 'snap'], [t + 0.5, { spin: Math.ceil(s) + 2, hry: 184, hrz: 6 }, 'snap']);
      ev.push([t + 0.13, 'clack'], [t + 0.25, 'clack', { rate: 1.08 }], [t + 0.38, 'clack', { rate: 1.16 }], [t + 0.52, 'glint']); e = t + 0.76;
    } else if (b) {
      r.push([t + 0.16, pose(b.a, { on: 'ring', spin: s, ks: 1 }), 'io'], [t + 0.5, { spin: Math.ceil(s) + b.n }, 'io'], [t + 0.58, GRIP, 'snap']); ev.push([t + 0.54, 'snap']); e = t + 0.78;
    } else throw new Error('trick ' + tr.id + ': no way out called ' + n);
    o.rows = r; o.ev = ev; o.back = 0.18; o.dur = Math.max(e, tr.dur); return o;
  }
  function compile(tr, list) {
    var src = tr; tr = leave(tr);
    var T = {}, P = {}, on = [[0, 'grip']], fly = [], ev = [], dur = tr.dur, back = tr.back == null ? 0.26 : tr.back, rows = [], i, k, c;
    (tr.fly || []).forEach(function (f) {
      var o = f[2] || {}, F = { t0: f[0], t1: f[1], h: o.h || 0, x: o.x || 0, z: o.z || 0, turns: o.turns || 0, ax: o.axis === 'x' ? 1 : o.axis === 'y' || o.axis === 'z' ? 0 : (o.axis || [0, 0, 1])[0] || 0, ay: o.axis === 'y' ? 1 : typeof o.axis === 'string' ? 0 : (o.axis || [0, 0, 1])[1] || 0, az: o.axis === 'z' ? 1 : typeof o.axis === 'string' ? 0 : (o.axis || [0, 0, 1])[2] || 0, e: ease(o.ease || 'lin'), to: o.to || 'grip' };
      var l = Math.sqrt(F.ax * F.ax + F.ay * F.ay + F.az * F.az) || 1; F.ax /= l; F.ay /= l; F.az /= l;
      fly.push(F); rows.push([F.t0, { on: F.to }, null, 1]);
      if (!o.quiet) { ev.push([F.t0, 'toss']); ev.push([F.t1, 'catch']); }
    });
    // a knife channel changes its meaning when what carries the knife changes: it steps there and does not slide
    function step(t, except) { KCH.forEach(function (c) { if (!(except && c in except)) put(T, c, t, 0, E.hold); }); }
    function lane(list) {
      var prev = 0, cur = 0;
      list.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
        var t = r[0], o = r[1], e = ease(r[2]), q = {}, n, G, g;
        if (!r[3] && t > cur) { prev = cur; cur = t; }
        if (o.pre) { if (!PRE[o.pre]) throw new Error('trick ' + tr.id + ': no hand called ' + o.pre); for (n in PRE[o.pre]) q[n] = PRE[o.pre][n]; }
        for (n in o) if (n !== 'pre' && n !== 'on') q[n] = o[n];
        if (o.on) { on.push([t, o.on]); step(t, q); }
        for (n in q) {
          var v = q[n], ee = e, d = n.indexOf('.'); if (v && v.length) { ee = ease(v[1]); v = v[0]; }
          if (d > 0) { G = P[n.slice(0, d)] || (P[n.slice(0, d)] = {}); g = n.slice(d + 1); } else { G = T; g = n; if (!(n in IDLE)) throw new Error('trick ' + tr.id + ': no channel ' + n); }
          if (o.on && KCH.indexOf(n) >= 0) ee = E.hold;
          // it moves from the row before this one; until then it stays what it was
          var k = G[g], l = k ? k.t.length - 1 : -1;
          if (prev > 0 && ee !== E.hold && (l < 0 ? d < 0 : k.t[l] < prev)) put(G, g, prev, l < 0 ? IDLE[n] : k.v[l], E.lin);
          put(G, g, t, v, ee);
        }
      });
    }
    lane(rows.concat(tr.rows || [])); (tr.lanes || []).forEach(function (l) { lane(l.slice()); });
    on.sort(function (a, b) { return a[0] - b[0]; });
    var last = on[on.length - 1], tb = Math.max(dur - back, last[0]);
    if (last[1] !== 'grip') { on.push([tb, 'grip']); step(tb, null); }
    // everything goes home at the end: angles by the shorter way, a spin to a whole turn
    for (c in T) { k = T[c]; var n = k.t.length - 1, h = home(c, k.v[n]); if (Math.abs(k.v[n] - h) > 1e-6) { if (k.t[n] < dur - back) { k.t.push(dur - back); k.v.push(k.v[n]); k.e.push(E.lin); } k.t.push(Math.max(dur, k.t[n] + 0.05)); k.v.push(h); k.e.push(c === 'gl' ? E.hold : E.io); } }
    var tracks = [], ptracks = [], props = [], pd = tr.props || {};
    for (i = 0; i < CH.length; i++) if (T[CH[i]]) tracks.push({ c: CH[i], t: T[CH[i]].t, v: T[CH[i]].v, e: T[CH[i]].e, d: IDLE[CH[i]] });
    if (pd.length) { var z = {}; pd.forEach(function (n) { z[n] = [0, dur]; }); pd = z; }
    for (var name in pd) {
      if (!list[name]) throw new Error('trick ' + tr.id + ': no prop ' + name);
      var w = pd[name]; if (w.length) w = { t: w };
      props.push({ p: list[name], t0: w.t ? w.t[0] : 0, t1: w.t ? w.t[1] : dur, on: w.on || list[name].on || 'stage', fade: w.fade == null ? 0.09 : w.fade, tr: [] });
    }
    for (name in P) {
      var own = null; for (i = 0; i < props.length; i++) if (props[i].p.name === name) own = props[i];
      if (!own) throw new Error('trick ' + tr.id + ': rows move ' + name + ', which is not among its props');
      for (i = 0; i < PCH.length; i++) if (P[name][PCH[i]]) own.tr.push({ c: PCH[i], t: P[name][PCH[i]].t, v: P[name][PCH[i]].v, e: P[name][PCH[i]].e, d: P[name][PCH[i]].v[0] });
      for (c in P[name]) if (PCH.indexOf(c) < 0) throw new Error('trick ' + tr.id + ': props have no channel ' + c);
    }
    (tr.ev || []).forEach(function (x) { ev.push(x); });
    ev.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 0; i < on.length; i++) if (!ATTACH[on[i][1]]) throw new Error('trick ' + tr.id + ': on what is ' + on[i][1]);
    return { src: src, id: tr.id, name: tr.name || '', dur: dur, pace: tr.pace || 1, tracks: tracks, props: props, on: on, fly: fly, ev: ev, fn: tr.fn || null, fit: tr.fit || null, bare: !!tr.bare, flick: !!tr.flick, quiet: !!tr.quiet, auto: tr.auto !== false && !tr.flick };
  }
  var ATTACH = { grip: 1, ring: 1, f2: 1, f3: 1, f4: 1, tip: 1, palm: 1, free: 1, right: 1 };
  function at(k, t) {
    var T = k.t, n = T.length, i;
    if (t < T[0]) return T[0] <= 0 ? k.v[0] : lerp(k.d, k.v[0], k.e[0](clamp(t / T[0], 0, 1)));
    for (i = 1; i < n; i++) if (t < T[i]) return lerp(k.v[i - 1], k.v[i], k.e[i]((t - T[i - 1]) / (T[i] - T[i - 1])));
    return k.v[n - 1];
  }

  window.QuestKarambit = function (api) {
    var T3 = api && api.THREE; if (!T3 || !api.camera || !api.root) return null;
    var V3 = T3.Vector3, Q4 = T3.Quaternion;
    // black gloves: so dark that five fingers are one shape in a red sky. Lighter, every second finger lighter still, and pale plates on the joints
    var pal = {}, dark = false; (function () { var p = api.palette || {}, k, c; for (k in p) pal[k] = p[k]; c = pal.hand; if (c != null && (c >> 16 & 255) * 0.3 + (c >> 8 & 255) * 0.6 + (c & 255) * 0.1 < 70) { dark = true; pal.hand = 0x4a5564; } else if (api.neon) pal.hand = shade(c == null ? 0xf6d3b0 : c, 0.9); })();
    var dead = false, fault = '', visible = false, seed = 0x5eed;
    function rnd() { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

    /* ------------------------------------------------------------ building: boxes and simple prisms with the colour in the corners, one material for everything */
    var lit = new T3.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: api.neon ? 0.3 : 0.52, vertexColors: true });
    lit.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor;'); };
    lit.customProgramCacheKey = function () { return 'karambit'; };
    var glow = new T3.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false, side: T3.DoubleSide });
    // everything of ours is drawn into the front sliver of the depth range: a wall he stands against does not cut the hand in two
    var gl = null; try { gl = api.renderer && api.renderer.getContext(); } catch (e0) { gl = null; }
    function near() { gl.depthRange(0, 0.08); } function far() { gl.depthRange(0, 1); }
    function front(m) { m.frustumCulled = false; if (gl && gl.depthRange) { m.onBeforeRender = near; m.onAfterRender = far; } return m; }
    var tmpM = new T3.Matrix4(), tmpE = new T3.Euler(), tmpV = new V3(), tmpQ = new Q4(), tmpC = new T3.Color(), ONE = new V3(1, 1, 1);
    // a part: { p: corners of triangles, c: colours }. Turned by degrees about x, then y, then z, and put at x y z
    function place(p, x, y, z, rx, ry, rz) {
      if (!(x || y || z || rx || ry || rz)) return p;
      tmpE.set((rx || 0) * RAD, (ry || 0) * RAD, (rz || 0) * RAD, 'ZYX'); tmpM.compose(tmpV.set(x || 0, y || 0, z || 0), tmpQ.setFromEuler(tmpE), ONE);
      for (var i = 0; i < p.p.length; i += 3) { tmpV.set(p.p[i], p.p[i + 1], p.p[i + 2]).applyMatrix4(tmpM); p.p[i] = tmpV.x; p.p[i + 1] = tmpV.y; p.p[i + 2] = tmpV.z; }
      return p;
    }
    function quad(p, c, a, b, d, e) { p.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], a[0], a[1], a[2], d[0], d[1], d[2], e[0], e[1], e[2]); for (var i = 0; i < 6; i++) p.c.push(c.r, c.g, c.b); }
    function tri(p, c, a, b, d) { p.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]); for (var i = 0; i < 3; i++) p.c.push(c.r, c.g, c.b); }
    function rgb(c) { return tmpC.setHex(c).clone(); }
    var B = {
      box: function (w, h, d, col, x, y, z, rx, ry, rz) {
        var p = { p: [], c: [] }, c = rgb(col), a = w / 2, b = h / 2, e = d / 2;
        quad(p, c, [-a, -b, e], [a, -b, e], [a, b, e], [-a, b, e]); quad(p, c, [a, -b, -e], [-a, -b, -e], [-a, b, -e], [a, b, -e]);
        quad(p, c, [a, -b, e], [a, -b, -e], [a, b, -e], [a, b, e]); quad(p, c, [-a, -b, -e], [-a, -b, e], [-a, b, e], [-a, b, -e]);
        quad(p, c, [-a, b, e], [a, b, e], [a, b, -e], [-a, b, -e]); quad(p, c, [-a, -b, -e], [a, -b, -e], [a, -b, e], [-a, -b, e]);
        return place(p, x, y, z, rx, ry, rz);
      },
      // a round thing that stands along y: radius below, radius above, height, sides, colour (and one for the lids)
      cyl: function (r0, r1, h, n, col, x, y, z, rx, ry, rz, lid) {
        var p = { p: [], c: [] }, c = rgb(col), l = lid == null ? c : rgb(lid), i, a, b;
        for (i = 0; i < n; i++) {
          a = i / n * TAU; b = (i + 1) / n * TAU; var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), y0 = -h / 2, y1 = h / 2;
          quad(p, c, [cb * r0, y0, sb * r0], [ca * r0, y0, sa * r0], [ca * r1, y1, sa * r1], [cb * r1, y1, sb * r1]);
          if (r1 > 0) tri(p, l, [0, y1, 0], [cb * r1, y1, sb * r1], [ca * r1, y1, sa * r1]); if (r0 > 0) tri(p, l, [0, y0, 0], [ca * r0, y0, sa * r0], [cb * r0, y0, sb * r0]);
        }
        return place(p, x, y, z, rx, ry, rz);
      },
      // a flat shape cut out of board: corners [x, y, x, y ..] of a convex outline, anticlockwise, thickness, colour
      flat: function (pts, d, col, x, y, z, rx, ry, rz) {
        var p = { p: [], c: [] }, c = rgb(col), n = pts.length / 2, e = d / 2, i;
        for (i = 1; i < n - 1; i++) { tri(p, c, [pts[0], pts[1], e], [pts[i * 2], pts[i * 2 + 1], e], [pts[i * 2 + 2], pts[i * 2 + 3], e]); tri(p, c, [pts[0], pts[1], -e], [pts[i * 2 + 2], pts[i * 2 + 3], -e], [pts[i * 2], pts[i * 2 + 1], -e]); }
        for (i = 0; i < n; i++) { var j = (i + 1) % n; quad(p, c, [pts[i * 2], pts[i * 2 + 1], -e], [pts[j * 2], pts[j * 2 + 1], -e], [pts[j * 2], pts[j * 2 + 1], e], [pts[i * 2], pts[i * 2 + 1], e]); }
        return place(p, x, y, z, rx, ry, rz);
      },
      // pixel letters as thin tiles, centred, facing +z: text, height of a letter, colour. A Z 0 9 and . , ! ? - + = ( ) / : % ' < > *
      text: function (s, h, col, x, y, z, rx, ry, rz) {
        var p = { p: [], c: [] }, c = rgb(col), u = h / 5, W = 0, i, k; s = String(s).toUpperCase();
        for (i = 0; i < s.length; i++) W += (glyph(s[i]).w + 1) * u; W -= u;
        for (i = 0, k = -W / 2; i < s.length; i++) {
          var g = glyph(s[i]);
          for (var r = 0; r < 5; r++) for (var q = 0; q < g.w; q++) if (g.b[r] >> (g.w - 1 - q) & 1) { var q1 = q; while (q1 + 1 < g.w && g.b[r] >> (g.w - 2 - q1) & 1) q1++; quad(p, c, [k + q * u, h / 2 - (r + 1) * u, 0], [k + (q1 + 1) * u, h / 2 - (r + 1) * u, 0], [k + (q1 + 1) * u, h / 2 - r * u, 0], [k + q * u, h / 2 - r * u, 0]); q = q1; }
          k += (g.w + 1) * u;
        }
        p.t = 1;
        return place(p, x, y, z, rx, ry, rz);
      },
      // how wide B.text(s, h) will be
      width: function (s, h) { for (var i = 0, w = -1; i < s.length; i++) w += glyph(s[i]).w + 1; return w * h / 5; },
      // parts into one mesh. o: { glow: true } for light (steam, sparks, air): adds to what is behind it
      mesh: function (parts, o) {
        var n = 0, i, g = new T3.BufferGeometry(); if (parts.p) parts = [parts];
        for (i = 0; i < parts.length; i++) n += parts[i].p.length;
        var P = new Float32Array(n), C = new Float32Array(n), k = 0;
        for (i = 0; i < parts.length; i++) { P.set(parts[i].p, k); C.set(parts[i].c, k); k += parts[i].p.length; }
        g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.computeVertexNormals();
        var m = front(new T3.Mesh(g, o && o.glow ? glow : lit)); for (i = 0; i < parts.length; i++) if (parts[i].t) (m.userData.words = m.userData.words || []).push(parts[i].p);        // (where there is something to read: test.mjs looks at it)
        geos.push(g); if (o && o.glow) m.renderOrder = 3; return m;
      },
      group: function () { var g = new T3.Group(); for (var i = 0; i < arguments.length; i++) if (arguments[i]) g.add(arguments[i]); return g; }
    };
    var geos = [];
    var GL = {};
    // three wide, five high, one octal digit a row
    'A:25755 C:34443 E:74647 F:74644 G:34553 H:55755 I:72227 J:11152 K:55655 L:44447 T:72222 U:55557 V:55552 X:55255 Y:55222 Z:71247 0:75557 1:26227 2:71747 3:71317 4:55711 5:74717 6:74757 7:71122 8:75757 9:75717 -:00700 +:02720 =:07070 /:11244 %:51245 ?:61202 *:05250 <:12421 >:42124'.split(' ').forEach(function (d) { GL[d[0]] = { w: 3, b: d.slice(2).split('').map(Number) }; });
    GL.M = { w: 5, b: [17, 27, 21, 17, 17] }; GL.W = { w: 5, b: [17, 17, 21, 27, 17] }; GL.N = { w: 4, b: [9, 13, 11, 9, 9] }; GL.Q = { w: 4, b: [6, 9, 9, 10, 5] }; GL['.'] = { w: 1, b: [0, 0, 0, 0, 1] }; GL[','] = { w: 1, b: [0, 0, 0, 1, 1] }; GL['!'] = { w: 1, b: [1, 1, 1, 0, 1] }; GL["'"] = { w: 1, b: [1, 1, 0, 0, 0] }; GL[':'] = { w: 1, b: [0, 1, 0, 1, 0] };
    GL['('] = { w: 2, b: [1, 2, 2, 2, 1] }; GL[')'] = { w: 2, b: [2, 1, 1, 1, 2] }; GL[' '] = { w: 2, b: [0, 0, 0, 0, 0] };
    // four wide: in three they are guesses
    GL.P = { w: 4, b: [15, 9, 15, 8, 8] }; GL.R = { w: 4, b: [15, 9, 15, 10, 9] }; GL.B = { w: 4, b: [14, 9, 14, 9, 14] }; GL.D = { w: 4, b: [14, 9, 9, 9, 14] }; GL.S = { w: 4, b: [15, 8, 15, 1, 15] }; GL.O = { w: 4, b: [15, 9, 9, 9, 15] };
    function glyph(c) { return GL[c] || GL['?']; }

    /* ------------------------------------------------------------ the knife. Its own frame: the ring's centre is the origin, the ring's axis z, the grip runs along +x and the claw hooks up towards +y */
    var RAMP = [0x3b0f58, 0x472f7d, 0x3b528b, 0x2c728e, 0x21918c, 0x28ae80, 0x5ec962, 0xaddc30, 0xfde725], N = RAMP.length;
    var stage = new T3.Group(), knife = new T3.Group(), hand = new T3.Group(), arm = new T3.Group(), SCALE = 0.42;
    stage.scale.setScalar(SCALE); stage.visible = false;
    var EDGE = [], TIP = new V3(), COM = new V3(0.2, 0.01, 0), BASE = new V3(0.29, 0, 0);
    function buildKnife() { knife.add(B.mesh(knifeParts())); }
    // the parts of it: a trick that needs a second one gets the very same (K.blade)
    function knifeParts() {
      EDGE.length = 0; var parts = [], i, k, a;
      for (i = 0; i < 12; i++) { a = i / 12 * TAU; parts.push(B.box(0.0345, 0.019, 0.026, i % 3 ? 0x343946 : 0x4a5162, Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0, 0, 0, (a + Math.PI / 2) / RAD)); }
      // the grip: three blocks in a slight bend, the finger grooves on the inside of the bend, two pins
      [[0.095, -0.004, 5, 0.076], [0.165, 0.001, 0, 0.074], [0.234, -0.002, -4, 0.074]].forEach(function (g, j) {
        parts.push(B.box(0.074, 0.05, 0.04, j === 1 ? 0x2a2e39 : 0x232630, g[0], g[1], 0, 0, 0, g[2]));
        parts.push(B.box(0.03, 0.014, 0.034, 0x14161c, g[0], g[1] + 0.022, 0.001, 0, 0, g[2])); parts.push(B.box(0.022, 0.018, 0.043, 0x3a404f, g[0] + 0.037, g[1] + 0.024, 0, 0, 0, g[2]));
        parts.push(B.box(0.013, 0.013, 0.046, 0x9aa3b8, g[0], g[1] - 0.006, 0, 0, 0, 45));
      });
      parts.push(B.box(0.022, 0.072, 0.05, 0x9aa3b8, 0.281, -0.003, 0, 0, 0, -4));                         // the collar
      // the claw: a spine that turns through a little over a right angle, thick at the back, nothing at the inner edge
      var L = 0.47, S = 14, x = 0.288, y = -0.006, sec = [], ang, p = { p: [], c: [] };
      for (i = 0; i <= S; i++) {
        k = i / S; ang = (-6 + 118 * Math.pow(k, 1.12)) * RAD; var w = 0.1 * (1 - Math.pow(k, 1.8)) + 0.0015 + 0.014 * Math.sin(Math.PI * Math.min(1, k * 1.6)), nx = -Math.sin(ang), ny = Math.cos(ang), th = 0.017 * (1 - k * 0.72);
        sec.push({ o: [x - nx * w * 0.5, y - ny * w * 0.5], r: [x - nx * w * 0.06, y - ny * w * 0.06], i: [x + nx * w * 0.5, y + ny * w * 0.5], t: th });
        x += Math.cos(ang) * L / S; y += Math.sin(ang) * L / S;
      }
      for (i = 0; i < S; i++) {
        var A = sec[i], D = sec[i + 1], c = rgb(RAMP[Math.min(N - 1, Math.floor(i / S * N))]), hi = c.clone().multiplyScalar(1.55).lerp(new T3.Color(0.75, 0.9, 1), 0.1), lo = c.clone().multiplyScalar(0.6);
        for (k = 1; k >= -1; k -= 2) {
          var o0 = [A.o[0], A.o[1], k * A.t], o1 = [D.o[0], D.o[1], k * D.t], r0 = [A.r[0], A.r[1], k * A.t], r1 = [D.r[0], D.r[1], k * D.t], i0 = [A.i[0], A.i[1], 0], i1 = [D.i[0], D.i[1], 0];
          if (k > 0) { quad(p, c, o0, o1, r1, r0); quad(p, hi, r0, r1, i1, i0); } else { quad(p, c, o1, o0, r0, r1); quad(p, hi, r1, r0, i0, i1); }
        }
        quad(p, lo, [A.o[0], A.o[1], -A.t], [D.o[0], D.o[1], -D.t], [D.o[0], D.o[1], D.t], [A.o[0], A.o[1], A.t]);
        EDGE.push(new V3(A.i[0], A.i[1], 0));
      }
      EDGE.push(new V3(sec[S].i[0], sec[S].i[1], 0)); TIP.copy(EDGE[S]);
      parts.push(p); return parts;
    }

    /* ------------------------------------------------------------ the hand. Its own frame: fingers up y, the palm looks along z, the thumb on -x. At angles 0 he looks into his own palm */
    var FX = [-0.0825, -0.0275, 0.0275, 0.0825], FL = [0.1, 0.112, 0.104, 0.084], FBASE = 0.088, fing = [], thumb = null;
    function buildHand() {
      var p = pal, skin = p.hand == null ? 0xf6d3b0 : p.hand, sl = p.sleeve == null ? 0x6f7787 : p.sleeve, cu = p.cuff == null ? sl : p.cuff;
      var sh = dark ? 0x9fb0c4 : shade(skin, 0.86), s2 = shade(skin, dark ? 1.25 : 0.94), i;
      hand.add(B.mesh([B.box(0.222, 0.19, 0.082, skin, 0, 0, 0), B.box(0.07, 0.12, 0.03, s2, -0.07, -0.025, 0.045), B.box(0.05, 0.15, 0.022, s2, 0.082, -0.01, 0.043)]));      // the palm with its two pads
      for (i = 0; i < 4; i++) {
        var a = new T3.Group(), b = new T3.Group(), l = FL[i];
        a.position.set(FX[i], FBASE, 0); b.position.set(0, l - 0.006, 0);
        a.add(B.mesh(B.box(0.05, l + 0.014, 0.052, i % 2 ? s2 : skin, 0, l / 2 - 0.007, 0))); b.add(B.mesh([B.box(0.047, l * 0.9, 0.048, (i % 2 === 0) === dark ? skin : s2, 0, l * 0.42, 0), B.box(0.03, 0.026, 0.006, sh, 0, l * 0.68, -0.025)].concat(dark ? [B.box(0.034, 0.03, 0.006, sh, 0, 0.004, -0.026), B.box(0.034, 0.02, 0.006, 0x7c8b9e, 0, l * 0.3, 0.025)] : [])));
        a.add(b); hand.add(a); fing.push({ a: a, b: b });
      }
      var t = new T3.Group(), u = new T3.Group(); t.position.set(-0.095, -0.045, 0.02); u.position.set(0, 0.088, 0);
      t.add(B.mesh(B.box(0.06, 0.1, 0.058, s2, 0, 0.044, 0))); u.add(B.mesh([B.box(0.054, 0.085, 0.052, skin, 0, 0.034, 0), B.box(0.034, 0.028, 0.006, sh, 0, 0.05, -0.027)])); t.add(u); hand.add(t); thumb = { a: t, b: u };
      arm.add(B.mesh([B.box(0.2, 0.07, 0.13, shade(skin, 0.9), 0, 0.03, 0), B.box(0.262, 0.1, 0.2, cu, 0, -0.045, 0), B.box(0.246, 1.2, 0.186, sl, 0, -0.66, 0)]));
    }
    function shade(c, k) { return (Math.round((c >> 16 & 255) * k) << 16) | (Math.round((c >> 8 & 255) * k) << 8) | Math.round((c & 255) * k); }

    /* ------------------------------------------------------------ streaks: what the blade has just swept, as one strip of light; and the glint, a small star */
    var SN = 40, sGeo = null, sPos = null, sCol = null, sAge = new Float32Array(SN), sAmt = new Float32Array(SN), sR = new Float32Array(SN * 3), sT = new Float32Array(SN * 3), sHead = 0, sLen = 0, streak = null, star = null;
    var LIFE = 0.1, C0 = null, C1 = null;
    function buildLight() {
      sGeo = new T3.BufferGeometry(); sPos = new Float32Array(SN * 6); sCol = new Float32Array(SN * 6);
      var ix = [], i; for (i = 0; i < SN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      sGeo.setAttribute('position', new T3.BufferAttribute(sPos, 3)); sGeo.setAttribute('color', new T3.BufferAttribute(sCol, 3)); sGeo.setIndex(ix);
      sGeo.attributes.position.usage = sGeo.attributes.color.usage = 35048; sGeo.setDrawRange(0, 0); geos.push(sGeo);
      streak = front(new T3.Mesh(sGeo, glow)); streak.renderOrder = 2; stage.add(streak);
      C0 = rgb(0x2f4fa8); C1 = rgb(0xd8f060);
      star = B.mesh([[0, 0.1, 0.013], [90, 0.075, 0.011], [45, 0.036, 0.009], [-45, 0.036, 0.009]].map(function (d) { return B.flat([-d[1], 0, 0, -d[2], d[1], 0, 0, d[2]], 0.0004, 0xf4fff0, 0, 0, 0, 0, 0, d[0]); }), { glow: true });
      star.visible = false; star.renderOrder = 4; stage.add(star);
    }

    /* ------------------------------------------------------------ props: what the silly ones need. Made once, all of them, and shown by the trick that is running */
    var PROPS = {}, defs = [], tricks = [], byId = {}, MAP = {}, flicks = {}, pocket = [], own = [], soundDefs = {}, clash = [];
    var G = { stage: stage, hand: hand, knife: knife, right: new T3.Group(), root: stage };
    function gather() {
      var lists = window.KarambitTricks || [], K = { B: B, E: E, IDLE: IDLE, PRE: PRE, THREE: T3, clamp: clamp, lerp: lerp, RAMP: RAMP, palette: pal, shade: shade, blade: knifeParts, hands: spare, grip: { p: GRIPP, q: GRIPQ } }, i;
      for (i = 0; i < lists.length; i++) {
        var L = lists[i](K), n;
        for (n in L.props || {}) { var d = L.props[n]; if (typeof d === 'function') d = { make: d }; if (PROPS[n]) clash.push('prop ' + n); PROPS[n] = { name: n, on: d.on || 'stage', make: d.make, o: null, part: null, n: 0, out: 0 }; }
        for (n in L.sounds || {}) { if (soundDefs[n]) clash.push('sound ' + n); soundDefs[n] = L.sounds[n]; }
        own = own.concat(L.tricks || []);
      }
      own.forEach(function (t) { var c = compile(t, PROPS); if (byId[t.id]) clash.push('trick ' + t.id); byId[t.id] = c; if (!t.hidden) tricks.push(c); [].concat(t.key || []).forEach(function (k) { if ((CONTROLS[k] ? flicks : MAP)[k]) clash.push('key ' + k); if (CONTROLS[k]) flicks[k] = c; else MAP[k] = c; }); });
      if (!tricks.length) throw new Error('no tricks');
      tricks = tricks.filter(function (c) { return !c.flick && MAP[[].concat(c.src.key)[0]] === c; });
      pocket = tricks.filter(function (c) { return c.auto && !c.props.length && c.dur / c.pace <= 2.05; });          // on a phone they start by themselves: short ones, with nothing in front of the fight
    }
    // somebody else's hand, for tricks that need one: a box hand with its cuff, fingers up, palm to +z (mirrored: a right hand). part.f[0..3], part.th
    function spare(skin, cuff, right) {
      var g = new T3.Group(), f = [], i, m = right ? -1 : 1;
      g.add(B.mesh([B.box(0.222, 0.19, 0.082, skin), B.box(0.25, 0.3, 0.17, cuff, 0, -0.24, 0)]));
      for (i = 0; i < 4; i++) { var a = new T3.Group(); a.position.set(FX[i] * m, FBASE, 0); a.add(B.mesh([B.box(0.05, FL[i] * 1.75, 0.05, i % 2 ? shade(skin, dark ? 1.25 : 0.94) : skin, 0, FL[i] * 0.86, 0)].concat(dark ? [B.box(0.034, 0.022, 0.006, 0x9fb0c4, 0, FL[i] * 0.86, 0.026)] : []))); g.add(a); f.push(a); }
      var t = new T3.Group(); t.position.set(-0.1 * m, -0.045, 0.02); t.rotation.z = 0.7 * m; t.add(B.mesh(B.box(0.056, 0.16, 0.054, shade(skin, 0.94), 0, 0.07, 0))); g.add(t);
      g.userData.f = f; g.userData.th = t; return g;
    }

    /* ------------------------------------------------------------ sound */
    var kitOf = null, ready = {}, KICK = { toss: [0, 1.1], 'catch': [0, -1.7], snap: [0.5, -1.2], clack: [0, -0.6], thud: [0, -1], tick: [0, 0.25] };
    function kit() { if (kitOf || !window.FPSFX) return kitOf; try { kitOf = window.FPSFX.kit(api.audio()); } catch (e) { kitOf = null; } return kitOf; }
    // own generator for pitch and variant: the engine would ask Math.random otherwise
    function play(name, o) {
      var k = kit(); if (!k) return; name = 'kb.' + name; var i = ready[name]; if (!i) return;
      o = o || {};
      try { k.play(name, { group: 'karambit', vary: 0, variant: i.variants > 1 ? (i.v = (i.v + 1 + Math.floor(rnd() * (i.variants - 1))) % i.variants) : 0, rate: (o.rate || 1) * (1 + (rnd() * 2 - 1) * 0.045), gain: o.gain == null ? 1 : o.gain, pan: o.pan == null ? -0.3 : o.pan, delay: o.delay || 0 }); } catch (e) {}
    }
    function buildSounds() {
      var F = window.FPSFX; if (!F || !F.add || !F.lib) return;
      for (var n in soundDefs) { var name = 'kb.' + n; F.add(name, soundDefs[n](F.lib)); if (F.has(name)) ready[name] = { variants: soundDefs[n].variants || 1, v: 0 }; ready[name].variants = F.info(name).variants; }
      var k = kit(); if (k) k.warm(Object.keys(ready));
    }

    /* ------------------------------------------------------------ the words */
    var tag = null, tagA = null, tagB = null, tagT = 0, chain = 0, chainT = 0, seen = {};
    var LINES = [[3, 'NO EFFECT.'], [4, 'NO EFFECT (P = 0.61)'], [5, 'STILL NO EFFECT.'], [6, 'CONSIDER A COVARIATE.'], [7, 'NO EFFECT (P = 0.94)'], [8, 'ALL WELL WITHIN NOISE.'], [9, 'EFFECT SIZE: 0.00'], [10, 'THE BOSS HAS NOT NOTICED.'], [12, 'THIS IS NOW A PILOT STUDY.'], [14, 'UNDERPOWERED, SOMEHOW.'], [16, 'NO EFFECT (P = 1.00)'], [18, 'A REPLICATION OF NOTHING.'],
      [20, 'THIS WILL NOT COUNT FOR REF.'], [24, 'THE NULL IS UNDEFEATED.'], [28, 'THAT IS A PHD. NO EFFECT.'], [32, 'SHOWING OFF. NO EFFECT.'], [40, 'PLEASE STOP. NO EFFECT.'], [50, 'META-ANALYSIS: NO EFFECT.'], [75, 'NOBODY IS CITING THIS.']];
    function buildTag() {
      tag = document.createElement('div'); tag.className = 'q-trick'; tag.setAttribute('aria-hidden', 'true');
      var t = isTouch(), css = document.createElement('style');                                             // a phone: one line under A and B, beside the pad, the name only. Else on the left, above where the hand works
      tag.style.cssText = 'position:absolute;' + (t ? 'left:calc(50% + 2.9rem);transform:translateX(-50%);bottom:.1rem;white-space:nowrap;padding:.15rem .3rem;font-size:.45rem;' : 'left:1.1rem;top:38%;transform:translateY(-100%);max-width:40%;padding:.45rem .6rem;font-size:.8rem;') + 'z-index:3;pointer-events:none;font-family:"Press Start 2P",monospace;line-height:1.5;color:#fff;background:rgba(8,12,20,.8);opacity:0;transition:opacity .18s linear;';
      tagA = document.createElement('div'); tagB = document.createElement('div'); tagB.style.cssText = 'font-size:.66rem;color:#b8f0c8;' + (t ? 'display:none;' : ''); tag.appendChild(tagA); tag.appendChild(tagB);
      // while a prop is out, his warning at the bottom of the picture gets something dark behind it: it must be read, whatever is held up there
      css.textContent = '.kb-prop .qb-cap,.kb-prop .qm-cap,.kb-prop .qs-cap{background:linear-gradient(90deg,rgba(8,12,20,0) 28%,rgba(8,12,20,.84) 36%,rgba(8,12,20,.84) 64%,rgba(8,12,20,0) 72%)}'; tag.appendChild(css); api.root.appendChild(tag);
    }
    function say(a, b, secs) { tagA.textContent = a; tagB.textContent = b || ''; tag.style.opacity = 1; tagT = secs; }
    var plate = false; function plates(on) { if (on !== plate) { plate = on; api.root.classList.toggle('kb-prop', on); } }
    function hush() { if (tagT > 0) { tagT = 0; tag.style.opacity = 0; } }
    function count(tr) {
      if (chainT <= 0) { chain = 0; seen = {}; }
      if (!seen[tr.id]) { seen[tr.id] = 1; chain++; }
      var s = ''; if (chain >= 3) { for (var i = 0; i < LINES.length; i++) if (chain >= LINES[i][0]) s = LINES[i][1]; s = chain + ' IN A ROW. ' + s; }
      return s;
    }
    function isTouch() { return !!(window.matchMedia && window.matchMedia('(hover: none), (max-width: 700px)').matches); }

    /* ------------------------------------------------------------ the pose of this frame, and how one movement becomes the next */
    var P = {}, i0; for (i0 = 0; i0 < CH.length; i0++) P[CH[i0]] = IDLE[CH[i0]];
    var tr = null, tt = 0, evI = 0, flyI = 0, onNow = 'grip', nextOn = 0, clock = 0, idleT = 0, autoAt = 9, lastDur = 0;
    var mode = 'off', drawn = false, wantDraw = 0, onceDrawn = false;
    var HP = new V3(), HQ = new Q4(), KP = new V3(), KQ = new Q4(), kp0 = new V3(), kq0 = new Q4(), oP = new V3(), oV = new V3(), oQ = new Q4(), oF = new Float32Array(6), oT = 9, ID = new Q4();
    var kP = new V3(), kV = new V3(), kQ = new Q4(), kT = 9, lastHP = new V3(), lastKP = new V3(), vH = new V3(), vK = new V3(), lastHQ = new Q4(), lastKQ = new Q4(), lastF = new Float32Array(6), fresh = true;
    var fP = new V3(), fQ = new Q4(), a3 = new V3(), b3 = new V3(), c3 = new V3(), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), eul = new T3.Euler(), ZAX = new V3(0, 0, 1), XAX = new V3(1, 0, 0), YAX = new V3(0, 1, 0);
    var RINGQ = new Q4().setFromAxisAngle(XAX, -Math.PI / 2), GRIPP = new V3(-0.088, 0.112, 0.066), GRIPQ = new Q4().setFromEuler(new T3.Euler(0.10, 0.05, -0.13));
    var ELBOW = new V3(-0.36, -1.12, 0.42), fA = new Float32Array(4), HS = 1, foreK = 0;
    var FN = ['f1', 'f2', 'f3', 'f4', 'th', 'sp'], spr = { x: 0, y: 0, vx: 0, vy: 0, sx: 0, sy: 0, sr: 0, vsx: 0, vsy: 0, yaw: 0, pitch: 0, has: false }, spinRate = 0, spinSum = 0, gT = -1;
    var OM = 40, KOM = 55;                                                                                  // how fast the rest of the old movement dies away: a tenth is left after 0.1 s
    function die(w, t) { return (1 + w * t) * Math.exp(-w * t); }
    function carryOver() {                                                                                  // from here on the new pose, plus what was left between it and what was on the screen
      carry = true; kT = 9;
    }
    var carry = false;

    function start(c) {
      leaveProps(); tr = c; tt = 0; evI = 0; flyI = 0; onNow = 'grip'; nextOn = 1; idleT = 0; if (c.on.length > 1 && c.on[1][0] <= 0) { onNow = c.on[1][1]; nextOn = 2; }
      for (var i = 0; i < c.props.length; i++) {
        var q = c.props[i], p = q.p; make(p); p.out = 0; p.use = q; p.x = p.y = p.z = p.rx = p.ry = p.rz = 0; p.s = 1; p.o.visible = false;
        var g = G[q.on] || stage; if (p.o.parent !== g) g.add(p.o);
        if (p.o.userData.reset) p.o.userData.reset(p.o);
      }
      carryOver(); lastDur = c.dur / c.pace; mem.n = 0; plates(c.props.length > 0);
    }
    function make(p) { if (!p.o) { p.o = p.make(B); p.part = p.o.userData; p.o.visible = false; stage.add(p.o); } return p.o; }
    function leaveProps() { if (tr) for (var i = 0; i < tr.props.length; i++) { var p = tr.props[i].p; if (p.o && p.o.visible) { p.out = 0.1; p.s0 = p.o.scale.x; } } }
    function propsFrame(dt) {
      var i, k, n;
      if (tr) for (i = 0; i < tr.props.length; i++) {
        var q = tr.props[i], p = q.p, o = p.o;
        if (p.out > 0) continue;
        o.visible = tt >= q.t0 && tt < q.t1; if (!o.visible) continue;
        for (k = 0; k < q.tr.length; k++) p[q.tr[k].c] = at(q.tr[k], tt);
        n = q.fade ? Math.min(1, (tt - q.t0) / q.fade, (q.t1 - tt) / q.fade) : 1;
        o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx * RAD, p.ry * RAD, p.rz * RAD, 'ZYX'); o.scale.setScalar(Math.max(0.001, p.s * E.io(clamp(n, 0, 1))));
      }
      for (n in PROPS) { p = PROPS[n]; if (p.out > 0) { p.out -= dt; if (p.out <= 0) { p.out = 0; p.o.visible = false; } else { p.o.scale.setScalar(Math.max(0.001, p.s0 * p.out / 0.1)); p.o.position.y -= dt * 1.5; } } }
    }
    // the frames a knife can hang from. pos in a3, rotation in q1
    function finger(i) { eul.set(fA[i], 0, 0); q1.setFromEuler(eul); q1.premultiply(HQ); a3.set(FX[i], FBASE, 0).multiplyScalar(HS).applyQuaternion(HQ).add(HP); }
    function knifeAt(on, outP, outQ) {
      eul.set(P.krx * RAD, P.kry * RAD, P.krz * RAD, 'ZXY'); q2.setFromEuler(eul); q3.setFromAxisAngle(ZAX, (P.spin % 1) * TAU);
      if (on === 'grip') { outQ.copy(HQ).multiply(GRIPQ).multiply(q2); outP.set(GRIPP.x + P.kx, GRIPP.y + P.ky, GRIPP.z + P.kz).multiplyScalar(HS).applyQuaternion(HQ).add(HP); }
      else if (on === 'ring' || on === 'f2' || on === 'f3' || on === 'f4') { finger(on === 'ring' ? 0 : +on[1] - 1); outQ.copy(q1).multiply(RINGQ).multiply(q2); outP.set(P.kx, 0.07 + P.ky, P.kz).multiplyScalar(HS).applyQuaternion(q1).add(a3); }
      else if (on === 'tip') { finger(0); b3.set(0, FL[0] * 1.0, 0); outP.copy(b3).multiplyScalar(HS).applyQuaternion(q1).add(a3); eul.set(P.f1 * 1.75, 0, 0); q1.multiply(kq0.setFromEuler(eul)); b3.set(0, FL[0] * 0.88, 0).multiplyScalar(HS).applyQuaternion(q1); outP.add(b3); outP.x += P.kx; outP.y += P.ky; outP.z += P.kz; outQ.copy(q2); }
      else if (on === 'palm') { outP.set(0, 0.03, 0.05).multiplyScalar(HS).applyQuaternion(HQ).add(HP); outP.x += P.kx; outP.y += P.ky; outP.z += P.kz; outQ.copy(q2); }
      else if (on === 'right') { outP.copy(G.right.position); outP.x += P.kx; outP.y += P.ky; outP.z += P.kz; outQ.copy(q2); }
      else { outP.set(P.kx, P.ky, P.kz); outQ.copy(q2); }
      outQ.multiply(q3);
      if (P.pv) outP.sub(b3.copy(TIP).multiplyScalar(P.pv * P.ks).applyQuaternion(outQ));
    }
    function event(e) {
      var n = e[1], k = KICK[n];
      if (n === 'glint') { gT = 0; return; }
      play(n, e[2]); if (k) { spr.vx += k[0]; spr.vy += k[1]; }
      if (n === 'snap') gT = 0;
    }
    // what a trick's own function gets besides the pose
    var mem = { n: 0 }, X = {
      E: E, clamp: clamp, lerp: lerp, rnd: rnd, mem: mem, knife: knife, hand: hand, stage: stage, right: G.right.position, TIP: TIP,
      prop: function (n) { return PROPS[n]; },
      u: function (t, a, b, e) { return ease(e || 'io')(clamp((t - a) / (b - a), 0, 1)); },                 // how far through a..b, eased
      bump: function (t, a, b) { return t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)); },     // 0, up to 1, and back
      wave: function (t, hz, ph) { return Math.sin(TAU * (t * hz + (ph || 0))); },
      point: function (v, out) { return out.copy(v).applyQuaternion(KQ).add(KP); },                          // a point of the knife (X.TIP) on the stage, as it was a frame ago
      play: play, kick: function (x, y) { spr.vx += x; spr.vy += y; }, glint: function () { gT = 0; }, say: function (a, b, s) { say(a, b, s || 1.2); }
    };
    function idlePose() {
      var c = clock, i; for (i = 0; i < CH.length; i++) P[CH[i]] = IDLE[CH[i]];
      P.hy += 0.010 * Math.sin(c * 1.7); P.hrz += 1.2 * Math.sin(c * 1.1 + 1); P.hrx += 1.0 * Math.sin(c * 0.83);
      var w = Math.sin(c * 0.9) * Math.sin(c * 0.37 + 2); if (w > 0.55) { var k = (w - 0.55) * 2; P.f2 -= 0.12 * k; P.f3 -= 0.08 * k * Math.sin(c * 9); P.spin = -0.012 * k; }      // restless fingers, now and then
    }

    /* ------------------------------------------------------------ one frame */
    function frame(dt, s) {
      clock += dt; var i, k, had = !!tr;
      if (chainT > 0 && !tr) chainT -= dt;
      // the trick's own clock, its sounds, what carries the knife
      if (tr) {
        tt += dt * tr.pace;
        while (evI < tr.ev.length && tr.ev[evI][0] <= tt) event(tr.ev[evI++]);
        if (tt >= tr.dur) { var id = tr.id; leaveProps(); tr = null; plates(false); onNow = 'grip'; carryOver(); if (id === 'fore') { mode = 'fore'; hide(); return; } if (s.bfg) { toFore(); return; } }
      }
      for (i = 0; i < CH.length; i++) P[CH[i]] = IDLE[CH[i]];
      if (tr) {
        for (i = 0; i < tr.tracks.length; i++) { k = tr.tracks[i]; P[k.c] = at(k, tt); }
        while (nextOn < tr.on.length && tr.on[nextOn][0] <= tt) { onNow = tr.on[nextOn++][1]; if (!(flying() && flying().to === onNow)) { kCarry(); } }
      } else idlePose();
      propsFrame(dt);
      if (tr && tr.fn) tr.fn(P, tt, X, dt);
      HS = P.hs || 1;
      // the hand: springs on top of the pose, so that what is caught weighs something
      spr.vx += (-spr.x * 260 - spr.vx * 17) * dt; spr.vy += (-spr.y * 260 - spr.vy * 17) * dt; spr.x += spr.vx * dt; spr.y += spr.vy * dt;
      HP.set(P.hx + spr.x * 0.7, P.hy + spr.y, P.hz); eul.set((P.hrx + spr.y * 90) * RAD, P.hry * RAD, (P.hrz - spr.x * 80) * RAD, 'ZXY'); HQ.setFromEuler(eul);
      if (carry) {
        if (fresh) { oT = 9; } else {
          oP.copy(lastHP).sub(HP); oV.copy(vH); oQ.copy(HQ).invert().premultiply(lastHQ); if (oQ.w < 0) { oQ.x = -oQ.x; oQ.y = -oQ.y; oQ.z = -oQ.z; oQ.w = -oQ.w; }
          for (i = 0; i < 6; i++) oF[i] = lastF[i] - P[FN[i]]; oT = 0;
        }
      }
      if (oT < 0.4) { oT += dt; k = die(OM, oT); HP.addScaledVector(oP, k).addScaledVector(oV, oT * Math.exp(-OM * oT)); q1.copy(ID).slerp(oQ, k); HQ.premultiply(q1); for (i = 0; i < 6; i++) P[FN[i]] += oF[i] * k; }
      for (i = 0; i < 6; i++) lastF[i] = P[FN[i]];
      for (i = 0; i < 4; i++) { var c = P[FN[i]]; fA[i] = clamp(c, -0.25, 1.05) * 1.38; fing[i].a.rotation.set(fA[i], 0, -(i - 1.5) * 0.13 * P.sp); fing[i].b.rotation.x = clamp(c, -0.15, 1.05) * 1.75; }
      k = P.th; thumb.a.rotation.set(lerp(0.05, 0.95, k), lerp(0, 0.5, k), lerp(0.95, -0.5, k)); thumb.b.rotation.set(lerp(-0.1, 0.35, k), 0, lerp(-0.15, -0.75, k));
      hand.position.copy(HP); hand.quaternion.copy(HQ); hand.scale.setScalar(HS);
      // the forearm runs from the wrist to an elbow that hardly moves
      a3.set(0, -0.1, 0).multiplyScalar(HS).applyQuaternion(HQ).add(HP); arm.position.copy(a3); b3.copy(ELBOW); b3.x += HP.x * 0.45; b3.z += HP.z * 0.7; a3.sub(b3).normalize();
      c3.set(1, 0, 0).applyQuaternion(HQ); c3.addScaledVector(a3, -c3.dot(a3)); if (c3.lengthSq() < 0.02) c3.set(1, 0, 0).addScaledVector(a3, -a3.x); c3.normalize(); b3.copy(c3).cross(a3); tmpM.makeBasis(c3, a3, b3); arm.quaternion.setFromRotationMatrix(tmpM); arm.scale.set(HS, HS, HS);
      // the knife: where its carrier has it, or on its way through the air
      knifeAt(onNow, KP, KQ);
      var f = flying();
      if (f) {
        if (!f.live) { f.live = true; fP.copy(fresh ? KP : lastKP); fQ.copy(fresh ? KQ : lastKQ); kT = 9; }
        var u = clamp((tt - f.t0) / (f.t1 - f.t0), 0, 1), arc = 4 * u * (1 - u);
        a3.copy(COM).applyQuaternion(fQ).add(fP); b3.copy(COM).applyQuaternion(KQ).add(KP); a3.lerp(b3, f.e(u)); a3.x += f.x * arc; a3.y += f.h * arc; a3.z += f.z * arc;
        q1.copy(fQ).slerp(KQ, E.io(u)); b3.set(f.ax, f.ay, f.az); q2.setFromAxisAngle(b3, f.turns * u * TAU); KQ.copy(q2).multiply(q1); KP.copy(a3).sub(b3.copy(COM).applyQuaternion(KQ));
      }
      if (carry || kCar) {
        if (fresh) kT = 9; else { kP.copy(lastKP).sub(KP); kV.copy(vK).multiplyScalar(0.5); kQ.copy(KQ).invert().premultiply(lastKQ); if (kQ.w < 0) { kQ.x = -kQ.x; kQ.y = -kQ.y; kQ.z = -kQ.z; kQ.w = -kQ.w; } kT = 0; }
      }
      carry = kCar = false;
      if (kT < 0.3) { kT += dt; k = die(KOM, kT); KP.addScaledVector(kP, k).addScaledVector(kV, kT * Math.exp(-KOM * kT)); q1.copy(ID).slerp(kQ, k); KQ.premultiply(q1); }
      knife.position.copy(KP); knife.quaternion.copy(KQ); knife.scale.setScalar(Math.max(0.001, P.ks * HS)); knife.visible = P.ks > 0.02;
      light(dt);
      if (dt > 0) { vH.copy(HP).sub(lastHP).multiplyScalar(1 / dt); vK.copy(KP).sub(lastKP).multiplyScalar(1 / dt); if (fresh) { vH.set(0, 0, 0); vK.set(0, 0, 0); } if (vH.lengthSq() > 100) vH.setLength(10); if (vK.lengthSq() > 200) vK.setLength(14); }
      lastHP.copy(HP); lastHQ.copy(HQ); lastKP.copy(KP); lastKQ.copy(KQ); fresh = false;
      if (tagT > 0) { tagT -= dt; if (tagT <= 0) { tagT = 0; tag.style.opacity = 0; } }
      if (!had) idleT += dt;
    }
    var kCar = false;
    function kCarry() { kCar = true; }
    function flying() { if (!tr) return null; for (var i = 0; i < tr.fly.length; i++) { var f = tr.fly[i]; if (tt >= f.t0 && tt < f.t1) return f; f.live = false; } return null; }

    // the streak and the glint, from where the knife was a frame ago to where it is now; and the whirr of a ring that turns
    function light(dt) {
      var i, k, n, sp, d;
      for (i = 0; i < SN; i++) sAge[i] += dt;
      if (!fresh && dt > 0 && knife.visible) {
        d = Math.abs(lastKQ.dot(KQ)); var ang = 2 * Math.acos(Math.min(1, d)); spinRate = ang / dt / TAU;
        a3.copy(TIP).multiplyScalar(P.ks).applyQuaternion(lastKQ).add(lastKP); b3.copy(TIP).multiplyScalar(P.ks).applyQuaternion(KQ).add(KP); sp = a3.distanceTo(b3) / dt;
        var amt = sp > 40 || tr && tr.bare ? 0 : clamp((sp - 4) / 9, 0, 1) * (0.3 + 0.7 * clamp(spinRate / 1.4, 0, 1)), m = Math.max(1, Math.min(9, Math.ceil(ang / 0.21)));
        for (n = 1; n <= m; n++) {
          k = n / m; q1.copy(lastKQ).slerp(KQ, k); c3.copy(lastKP).lerp(KP, k); sHead = (sHead + 1) % SN; sLen = Math.min(SN, sLen + 1); i = sHead * 3;
          // the middle travels in a straight line, the ends turn about it
          a3.copy(BASE).multiplyScalar(P.ks).applyQuaternion(q1).add(c3); sR[i] = a3.x; sR[i + 1] = a3.y; sR[i + 2] = a3.z; a3.copy(TIP).multiplyScalar(P.ks).applyQuaternion(q1).add(c3); sT[i] = a3.x; sT[i + 1] = a3.y; sT[i + 2] = a3.z;
          sAge[sHead] = dt * (1 - k); sAmt[sHead] = amt;
        }
        if (spinRate > 1.3) { spinSum += ang / TAU; if (spinSum > 0.9) { spinSum = 0; if (!(tr && tr.quiet)) play('whirr', { rate: clamp(0.62 + spinRate * 0.13, 0.7, 1.6), gain: clamp(spinRate / 4.5, 0.3, 1) }); } } else spinSum = 0.5;
      } else { sLen = 0; spinRate = 0; }
      var live = 0;
      for (n = 0; n < sLen; n++) {
        var h = (sHead - n + SN) % SN, j = h * 3, w = n * 6, f = clamp(1 - sAge[h] / LIFE, 0, 1); f = f * f * sAmt[h] * 0.38;
        sPos[w] = sR[j]; sPos[w + 1] = sR[j + 1]; sPos[w + 2] = sR[j + 2]; sPos[w + 3] = sT[j]; sPos[w + 4] = sT[j + 1]; sPos[w + 5] = sT[j + 2];
        sCol[w] = C0.r * f * 0.5; sCol[w + 1] = C0.g * f * 0.5; sCol[w + 2] = C0.b * f * 0.5; sCol[w + 3] = C1.r * f; sCol[w + 4] = C1.g * f; sCol[w + 5] = C1.b * f;
        if (f > 0.004) live = n + 1;
      }
      streak.visible = live > 1; if (live > 1) { sGeo.setDrawRange(0, (live - 1) * 6); sGeo.attributes.position.needsUpdate = sGeo.attributes.color.needsUpdate = true; }
      var g = P.gl; if (gT >= 0) { gT += dt; if (gT > 0.36) gT = -1; else g = Math.max(g, 0.02 + gT / 0.36); }
      star.visible = g > 0.001 && g < 1 && knife.visible;
      if (star.visible) { k = g * (EDGE.length - 1); i = Math.min(EDGE.length - 2, Math.floor(k)); a3.copy(EDGE[i]).lerp(EDGE[i + 1], k - i).multiplyScalar(P.ks).applyQuaternion(KQ).add(KP); star.position.copy(a3); star.position.z += 0.03; star.rotation.z = g * 1.2; star.scale.setScalar(0.25 + 1.15 * Math.sin(Math.PI * g)); }
    }

    /* ------------------------------------------------------------ taking it out, putting it away, and the BFG */
    function show() { stage.visible = true; visible = true; fresh = true; sLen = 0; }
    function hide() { stage.visible = false; visible = false; foreShown(true); leaveProps(); tr = null; plates(false); fitS = 1; fitY = 0; for (var n in PROPS) if (PROPS[n].o) { PROPS[n].o.visible = false; PROPS[n].out = 0; } hush(); }
    function foreShown(on) { var L = api.fore || []; for (var i = 0; i < L.length; i++) L[i].visible = on; }
    // the foregrip on the stage, for the hand to leave from and come back to. IDLE's place is written over in the two movements that need it
    function foreAt(c, first) {
      var L = api.fore; if (!L || !L.length) return;
      L[0].updateWorldMatrix(true, false); stage.updateWorldMatrix(true, false); a3.setFromMatrixPosition(L[0].matrixWorld); stage.worldToLocal(a3);
      for (var i = 0; i < c.tracks.length; i++) { var k = c.tracks[i], j = first ? 0 : k.v.length - 1; if (k.c === 'hx') k.v[j] = a3.x; if (k.c === 'hy') k.v[j] = a3.y - 0.02; if (k.c === 'hz') k.v[j] = a3.z; }
    }
    var fore = null, up = null, drawC = null, shortC = null;
    function buildOwn() {
      // back to the foregrip: the knife goes up the sleeve, the hand gets as small as the distance makes it
      fore = compile({ id: 'fore', dur: 0.3, back: 0, rows: [[0.3, { hx: 0, hy: 0, hz: 0, hs: 0.6, hrx: -88, hry: 200, hrz: 6, f1: 0.8, f2: 0.8, f3: 0.8, f4: 0.8, ks: [0.0, 'out3'] }, 'io']], auto: false }, PROPS);
      ['hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'hs', 'ks', 'f1', 'f2', 'f3', 'f4'].forEach(function (c) { for (var i = 0; i < fore.tracks.length; i++) if (fore.tracks[i].c === c) { var k = fore.tracks[i]; k.t.length = k.v.length = k.e.length = 1; } });
      up = compile({ id: 'up', dur: 0.34, back: 0.01, auto: false, rows: [[0, { hx: -0.12, hy: -0.75, hz: 0.1, hrx: -70, hrz: 10 }], [0.34, { hx: 0, hy: 0, hz: 0, hrx: IDLE.hrx, hrz: IDLE.hrz }, 'back']] }, PROPS);
      drawC = byId.draw || up; shortC = byId.redraw || drawC;
    }
    function toFore() {
      if (!api.fore || !api.fore.length) return;
      start(fore); foreAt(fore, false); foreShown(false);
    }
    function begin(c, mine) {                                                                               // a trick, from a key (mine) or from boredom
      if (!c) return;
      mode = 'on';
      if (!visible) {                                                                                       // the BFG is in the way: this hand leaves the foregrip for it
        show(); foreShown(false); foreStart();
      }
      start(c); if (c.flick) return;
      chainOf(c, mine);
    }
    function foreStart() {
      var L = api.fore; if (!L || !L.length) return;
      L[0].updateWorldMatrix(true, false); stage.updateWorldMatrix(true, false); lastHP.setFromMatrixPosition(L[0].matrixWorld); stage.worldToLocal(lastHP);
      eul.set(-88 * RAD, 200 * RAD, 6 * RAD, 'ZXY'); lastHQ.setFromEuler(eul); lastKP.copy(lastHP); lastKQ.copy(lastHQ); vH.set(0, 0, 0); vK.set(0, 0, 0); for (var i = 0; i < 6; i++) lastF[i] = 0.8; fresh = false; sLen = 0;
    }
    function chainOf(c, mine) {
      var b = mine ? count(c) : ''; chainT = 2.2; if (c.name) say(c.name, b, Math.min(1.5, Math.max(1, c.dur / c.pace * 0.6)) + (b ? 0.35 : 0));
    }

    /* ------------------------------------------------------------ keys */
    var bare = {}, capsT = -9, on = false;
    function typing(e) { var t = e && e.target; return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable)); }
    // scrolled on to the rest of the page: PageDown, End, / and the like are the page's again
    function inView() { var r = api.root.getBoundingClientRect(), y = (r.top + r.bottom) / 2; return y >= 0 && y <= (window.innerHeight || 1e9); }
    function pick(code) { return MAP[code] || (tricks.length ? tricks[hash(String(code)) % tricks.length] : null); }
    function key(code, down, e) {
      e = e || {}; if (!code || code === 'Unidentified') code = e.key || 'Unidentified'; var m = MODS[code], c;
      if (m) {                                                                                              // a modifier by itself: on the way up, if it was not for something else
        if (down) { if (!e.repeat) { for (var b in bare) bare[b] = false; bare[code] = !typing(e); } }
        else { c = bare[code]; bare[code] = false; if (c && on && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) begin(pick(code), true); }
        return;
      }
      if (down && !e.repeat) for (b in bare) bare[b] = false;                                               // (a key held on repeat, W or F, is not a shortcut)
      if (!on || typing(e)) return;
      if (code === 'CapsLock') {                                                                            // a Mac says down for on and up for off, everybody else says both
        if (down ? e.repeat : !MAC || clock - capsT < 0.3) return; capsT = clock; begin(pick(code), true); return;
      }
      if (code === 'PrintScreen' ? down : !down) return;                                                     // Windows says only up for this one
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (CONTROLS[code]) { if (!e.repeat && !tr && visible && flicks[code]) begin(flicks[code], true); return; }
      if (e.preventDefault && (GRAB[code] || GRABKEY[e.key] || (code === 'Tab' && document.pointerLockElement)) && !/^F\d+$/.test(code) && inView()) e.preventDefault();
      if (e.repeat) return;
      c = pick(code); if (c) begin(c, true);
    }

    /* ------------------------------------------------------------ made ready while his card is up: one thing a frame is drawn behind the lens, so its buffers and the one shader are there before it is wanted */
    var queue = [];
    function warm() {
      var i, n = 0; stage.visible = true; stage.position.set(0, 0, 6); hand.visible = arm.visible = knife.visible = true; star.visible = streak.visible = true;
      for (i = 0; i < warmed.length; i++) warmed[i].visible = false; warmed.length = 0;
      while (queue.length && n++ < 2) { var p = queue.shift(); make(p); p.o.visible = true; warmed.push(p.o); }
      if (!queue.length && !warmed.length) warmDone = true;
    }
    var warmed = [], warmDone = false;
    function unwarm() { for (var i = 0; i < warmed.length; i++) warmed[i].visible = false; warmed.length = 0; stage.visible = visible; star.visible = false; }

    /* ------------------------------------------------------------ the host's side */
    var warming = false, hadBfg = false, auto = 0, touch = false, hurtT = 0;
    function update(dt, s) {
      on = !!s.on;
      if (!on) { if (visible) hide(); mode = 'off'; if (!warmDone) { warming = true; warm(); } else if (warming) { warming = false; unwarm(); } return; }
      if (warming) { warming = false; unwarm(); }
      // where the stage hangs: with the paper hand's step, a little behind the head, nearer the middle in a narrow window
      var hw = Math.tan(27.5 * RAD) * 0.62 * (s.aspect || 1.78), sway = Math.min(1, (s.speed || 0) / 9), sm = touch ? 0.86 : 1;
      var bx = -Math.min(0.3, hw * (touch ? 0.38 : 0.56)), by = touch ? -0.13 : -0.145, y;                   // a phone: to the right of the pad, below the crosshair
      if (spr.has && dt > 0) { y = s.yaw - spr.yaw; y -= Math.round(y / TAU) * TAU; spr.sx += clamp(y * 0.16, -0.05, 0.05); spr.sy += clamp((s.pitch - spr.pitch) * -0.14, -0.05, 0.05); }
      spr.yaw = s.yaw || 0; spr.pitch = s.pitch || 0; spr.has = true; y = Math.exp(-9 * dt); spr.sx = clamp(spr.sx * y, -0.06, 0.06); spr.sy = clamp(spr.sy * y, -0.05, 0.05);
      // a trick with props is held a little smaller and higher (its fit), so that nothing that must be read is behind his bar and his warning; more so while somebody talks in the box
      if ((talkT -= dt) <= 0) { talkT = 0.2; if (!box) box = api.root.querySelector('.q-dialog'); talk = !touch && !!box && !box.hidden; }
      var fs = 1, fy = 0; if (tr && tr.props.length && !touch) { if (tr.fit) { fs = tr.fit[0]; fy = tr.fit[1]; } if (talk) { fs *= 0.82; fy += 0.13; } }
      y = 1 - Math.exp(-13 * dt); fitS += (fs - fitS) * y; fitY += (fy - fitY) * y; var K1 = SCALE * sm; sm *= fitS;
      stage.scale.setScalar(SCALE * sm);
      stage.position.set(bx + K1 * 0.3 * (1 - fitS) - Math.sin(s.walkT || 0) * 0.02 * sway + spr.sx, by + K1 * (0.32 * (1 - fitS) + fitY) + Math.abs(Math.cos((s.walkT || 0) + 0.5)) * 0.022 * sway + spr.sy, -0.62); stage.rotation.z = spr.sx * 0.9;
      if (api.weapon) { a3.copy(api.weapon.position); G.right.position.set((a3.x - stage.position.x) / (SCALE * sm) - 0.02, (a3.y - stage.position.y) / (SCALE * sm) + 0.05, 0.1); if (s.bfg) G.right.position.set(1.1, 0.0, 0.1); }
      if (mode === 'off') {
        mode = 'on'; idleT = 0; autoAt = nextAuto();
        if (wantDraw) {
          show(); foreShown(!s.bfg); start(wantDraw === 2 ? shortC : drawC); if (wantDraw === 1 && !onceDrawn && !touch) sayAt = 1.25; onceDrawn = true; wantDraw = 0; drawn = true;
        } else if (drawn) { if (s.bfg) mode = 'fore'; else { show(); start(up); } }
        else mode = 'off';
        if (mode === 'off') return;
      }
      if (sayAt > 0) { sayAt -= dt; if (sayAt <= 0 && !tagT) say('PRESS ANY KEY.', 'IT WILL NOT HELP.', 2.6); }
      if (s.hurt) hurtT = 3; else if (hurtT > 0) hurtT -= dt;
      if (!!s.bfg !== hadBfg) { hadBfg = !!s.bfg; foreShown(!visible || !hadBfg); }
      if (s.bfg && visible && !tr) toFore(); else if (!s.bfg && !visible) { show(); foreShown(true); mode = 'on'; start(up); }
      if (visible) frame(dt, s); else { idleT += dt; if (chainT > 0) chainT -= dt; if (tagT > 0) { tagT -= dt; if (tagT <= 0) hushNow(); } }
      if (!tr && idleT > autoAt && hurtT <= 0 && tricks.length) {
        var L = touch ? pocket : tricks, c = null, i; for (i = 0; i < 8 && !c && L.length; i++) { c = L[Math.floor(rnd() * L.length)]; if (!c.auto || c === auto) c = null; }
        if (c) { auto = c; begin(c, false); } idleT = 0; autoAt = nextAuto();
      }
    }
    var sayAt = 0, fitS = 1, fitY = 0, talkT = 0, talk = false, box = null;
    function hushNow() { tagT = 0; tag.style.opacity = 0; }
    function nextAuto() { return touch ? 6 + 6 * rnd() : 26 + 24 * rnd(); }

    function kill(e) {
      if (dead) return; dead = true; fault = String(e && e.stack || e);
      try { stage.visible = false; if (stage.parent) stage.parent.remove(stage); foreShown(true); if (tag && tag.parentNode) tag.parentNode.removeChild(tag); api.root.classList.remove('kb-prop'); } catch (x) {}
      try { if (kitOf) kitOf.stopAll(0.05, 'karambit'); } catch (x) {}
      if (window.console && console.warn) console.warn('karambit put away: ' + fault);
    }
    function safe(f) { return function (a, b, c) { if (dead) return; try { return f(a, b, c); } catch (e) { kill(e); } }; }

    try {
      buildKnife(); buildHand(); buildLight(); stage.add(knife); stage.add(hand); stage.add(arm); stage.add(G.right);
      gather(); buildOwn(); buildTag(); touch = isTouch(); for (var pn in PROPS) queue.push(PROPS[pn]);
      buildSounds(); api.camera.add(stage);
    } catch (e) { kill(e); return { dead: true, fault: fault, draw: noop, key: noop, update: noop, setVisible: noop, blur: noop, dispose: noop, play: noop, names: function () { return []; }, info: function () { return { fault: fault }; } }; }
    function noop() {}

    return {
      draw: safe(function (short) { wantDraw = short ? 2 : 1; mode = 'off'; if (visible) hide(); }),
      key: safe(key),
      update: safe(update),
      setVisible: safe(function (v) { if (!v) { on = false; mode = 'off'; if (visible) hide(); hushNow(); } }),
      blur: safe(function () { for (var b in bare) bare[b] = false; }),
      dispose: safe(function () { stage.visible = false; if (stage.parent) stage.parent.remove(stage); foreShown(true); if (tag.parentNode) tag.parentNode.removeChild(tag); plates(false); geos.forEach(function (g) { g.dispose(); }); lit.dispose(); glow.dispose(); dead = true; }),
      // for tests and for the curious: play('KeyR') or play('doubleblind'); names() is every trick with its keys; info() what is going on
      play: safe(function (n) { var c = byId[n] || flicks[n] || pick(n); if (on && c) begin(c, false); return c ? c.id : null; }),
      names: function () { return own.map(function (t) { return { id: t.id, name: t.name || '', key: [].concat(t.key || []), dur: +(byId[t.id].dur / (t.pace || 1)).toFixed(2), flick: !!t.flick, hidden: !!t.hidden, props: byId[t.id].props.length }; }); },
      info: function () { return { fault: fault, dead: dead, on: on, visible: visible, mode: mode, trick: tr ? tr.id : null, t: tt, chain: chain, tag: tag && +tag.style.opacity ? tagA.textContent + '|' + tagB.textContent : '', idle: idleT, warm: warmDone, meshes: geos.length, knife: KP.toArray().concat(KQ.toArray()), hand: HP.toArray().concat(HQ.toArray()), spin: spinRate, keys: Object.keys(MAP), flicks: Object.keys(flicks), clash: clash }; },
      stage: stage
    };
  };
})();
