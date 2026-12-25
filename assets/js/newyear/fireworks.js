/* fireworks.js - New Year's Day over the usual town: the display, and the noise it makes. Defines window.NYFireworks(T, ctx) only.
   newyear.js (townUp) loads it, runs its steps behind the title and calls it every frame; the contract is .dev/newyear/TOWN.md.

   var f = window.NYFireworks(T, ctx);
   f.steps        built one a tick: the sparks, the smoke, the noises
   f.update(st)   st: { t, dt, camera, player, dread, endgame, running, quality }
   f.light        { color: T.Color, k: 0..1, pos: T.Vector3 }: the colour and place of what is burning now. k is slewed (about 0.2 s up, 1.2 s
                  down), so it cannot flicker: whoever lights the town with it should let k = 1 add no more than a tenth to the picture
   f.lift(pitch)  metres the camera looks higher; 0 once he has dragged the view down, and 0 when the night has gone bad
   f.quality(q)   0 | 1 | 2: how many sparks a shell has, and whether there is smoke
   f.off()        takes it all away
   In the fight (st.fight) the programme rests. f.show(true) .. f.show(false): the finale over the whole city, again and again; f.from(x, z, kind): one rocket from there;
                  f.year(s): in s seconds the year stands in the sky, and for three seconds nothing else bursts over it
   f._            for the tests: go(name) starts a passage now, burst(kind) one shell, year, stats()

   How it works. A spark is one instance of a ribbon a few segments long. The CPU writes its birth once (place, speed, drag, gravity, colours) and the
   vertex shader does the rest from the clock: where it is, where it was a moment ago (the ribbon lies along that), how hot it still is. So a
   whole shell, crossette and all, is written when the rocket leaves, and a frame costs the CPU nothing. Colours are above 1 for the bloom; drawn
   straight to the screen the shader rolls them off itself and gives each burst a soft halo, because nobody else will. Smoke is a few big soft
   sprites that drift and take the light of the last four bursts.
   The programme is a list of cues on this file's own clock, which stops when the page does. Two bright flashes are never less than 0.34 s apart: a burst
   that would be is lit softly instead. */
(function () {
  'use strict';
  window.NYFireworks = function (T, ctx) {
    var PI = Math.PI, TAU = PI * 2, REDUCED = !!ctx.reduced, TOUCH = !!ctx.touch, scene = ctx.scene, self = {};
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var rnd = mulberry((Date.now() / 1000) | 0);                                    // another display every night
    function R(a, b) { return a + (b - a) * rnd(); }
    function pick(a) { return a[rnd() * a.length | 0]; }

    var d0 = new Date(), YEAR = d0.getFullYear() + (d0.getMonth() > 5 ? 1 : 0);      // the one that is coming, or has just come
    // linear light, strong colours: the heat is added on top
    var C = { red: [1, .05, .04], coral: [1, .2, .1], gold: [1, .5, .1], amber: [1, .32, .04], lemon: [1, .8, .2], green: [.12, 1, .22], teal: [.03, .85, .8], blue: [.08, .32, 1], violet: [.36, .16, 1], pink: [1, .1, .5], rose: [1, .32, .55], silver: [.8, .9, 1], white: [1, .88, .74] };
    var PAIRS = [['teal', 'gold'], ['teal', 'silver'], ['gold', 'red'], ['violet', 'gold'], ['green', 'silver'], ['blue', 'silver'], ['lemon', 'teal'], ['red', 'silver'], ['silver', 'blue'], ['pink', 'lemon'], ['green', 'gold']];
    var bad = 0;                                                                    // 0..1: how far the evening has gone wrong
    function col(n) { var c = C[n] || n; return bad > 0 ? [c[0] + (.95 - c[0]) * bad, c[1] * (1 - .85 * bad) + .03 * bad, c[2] * (1 - .9 * bad)] : c; }

    /* ================================================================ sparks */
    var N = TOUCH ? 3200 : 7600, F = 24, SEG = TOUCH ? 5 : 8, buf = new Float32Array(N * F), at = 0, high = 0, deadAt = 0, dirtyA = 1e9, dirtyB = -1, wrapped = false;
    var IB, GEO, MESH, MAT, U = { uT: { value: 0 }, uH: { value: 800 }, uPlain: { value: 0 }, uVis: { value: 1 }, uEase: { value: 1 }, uAsp: { value: 1.7 }, uCalm: { value: REDUCED ? 1 : 0 }, uWind: { value: new T.Vector3(1.1, 0, .35) } };
    var W = U.uWind.value;
    var VS = [
      'attribute vec3 aC; attribute vec4 iP; attribute vec4 iV; attribute vec4 iA; attribute vec4 iK; attribute vec4 iD; attribute vec4 iE;',        // aC: 0 head .. 1 tail, side, cap
      '// iP place, born; iV speed, life; iA gravity, drag, half width, tail in seconds; iK colour, heat; iD second colour, when it changes; iE glitter (-1: burns to the end), twinkle, crackle (-1: a halo, and then twinkle is how far it dims the sky behind the burst), seed',
      'uniform float uT, uH, uPlain, uVis, uEase, uAsp, uCalm; uniform vec3 uWind; varying vec4 vX; varying vec4 vK; varying vec4 vM;',
      'float h1(float n){ return fract(sin(n) * 43758.5453); }',
      'vec3 at(float t){ float k = iA.y, E = (1.0 - exp(-k * t)) / k; return iP.xyz + iV.xyz * E + vec3(uWind.x, -iA.x / k, uWind.z) * (t - E); }',
      'void main(){',
      '  float a = uT - iP.w, u = a / iV.w; vX = vec4(0.0); vK = vec4(0.0); vM = vec4(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
      '  if (a < 0.0 || u >= 1.0 || uVis <= 0.0) return;',
      '  mat4 M = projectionMatrix * modelViewMatrix; float halo = step(iE.z, -0.5);',
      '  float tail = min(iA.w * (1.0 - 0.3 * u), a), s = aC.x, t = a - tail * s, k = iA.y, e = exp(-k * t);',
      '  vec3 p = at(t), v = iV.xyz * e + vec3(uWind.x, -iA.x / k, uWind.z) * (1.0 - e);',
      '  vec4 c = M * vec4(p, 1.0), n = M * vec4(p + v * 0.03, 1.0), hd = M * vec4(at(a), 1.0), tl = M * vec4(at(a - tail), 1.0);',
      '  if (c.w < 0.3 || n.w < 0.3 || hd.w < 0.3 || tl.w < 0.3) return;',
      '  vec2 asp = vec2(uAsp, 1.0), q = c.xy / c.w, d = (n.xy / n.w - q) * asp; float dl = length(d); d = dl > 1e-5 ? d / dl : vec2(0.0, 1.0);',
      '  float px = iA.z * projectionMatrix[1][1] * uH * 0.5 / hd.w, want = max(px, uPlain > 0.5 ? 1.7 : 1.5), dim = clamp(px / want, 0.3, 1.0);',
      '  float w = want * 2.0 / uH, len = length((hd.xy / hd.w - tl.xy / tl.w) * asp) / w;',
      '  float cr = 1.0, seed = iE.w * 97.0;',
      '  if (iE.z > 0.0 && u > 0.62) { float f = step(0.86 - 0.2 * uCalm, h1(floor(uT * mix(24.0, 5.0, uCalm)) + seed)); cr = mix(1.0, 0.12 + 5.0 * f, iE.z * smoothstep(0.62, 0.7, u)); w *= 1.0 + 0.8 * f * iE.z; }',
      '  float ww = w * mix(1.0, 0.4, s * (1.0 - halo));',
      '  vec2 o = q * asp + vec2(-d.y, d.x) * aC.y * ww + d * aC.z * w; gl_Position = vec4(o / asp, c.z / c.w, 1.0);',
      '  float tw = iE.y > 0.0 ? mix(1.0, 0.18 + 1.5 * step(0.45, h1(floor(uT * mix(13.0, 3.0, uCalm) + iE.w * 7.0) + seed)), iE.y * smoothstep(0.3, 0.55, u)) : 1.0;',
      '  float fade = halo > 0.5 ? smoothstep(0.0, 0.06, a) * exp(-a * 2.6) * (1.0 - u) * mix(0.5, 0.7, uPlain) : (1.0 - smoothstep(iE.x < 0.0 ? 0.8 : 0.6, 1.0, u)) * (1.0 + 1.3 * exp(-a * 5.0)) * tw * cr * dim;',
      '  float hot = halo > 0.5 ? 0.0 : (1.0 - smoothstep(0.02, 0.32, u)) * 0.75 + (cr > 1.5 ? 1.0 : 0.0);',
      '  vX = vec4(s * len - aC.z, len, aC.y, t + iP.w); vK = vec4(mix(iK.rgb, iD.rgb, iD.w > 0.0 ? smoothstep(iD.w - 0.04, iD.w + 0.06, u) : 0.0), iK.w * fade * uVis * uEase * (halo > 0.5 ? 1.0 : mix(1.7, 0.95, uPlain))); vM = vec4(max(iE.x, 0.0), halo > 0.5 ? iE.y * smoothstep(0.0, 0.25, a) * (1.0 - smoothstep(0.35, 1.0, u)) * uVis * uEase * uEase : hot, seed, halo);',
      '}'].join('\n');
    var FS = [
      'uniform float uPlain; varying vec4 vX; varying vec4 vK; varying vec4 vM; float h1(float n){ return fract(sin(n) * 43758.5453); }',
      'void main(){',
      '  float over = max(max(-vX.x, vX.x - vX.y), 0.0), r2 = over * over + vX.z * vX.z; if (r2 > 1.0) discard; float g, al = clamp(vX.x / (vX.y + 0.001), 0.0, 1.0) * smoothstep(0.0, 3.0, vX.y); vec3 c;',
      '  if (vM.w > 0.5) { g = max(exp(-r2 * 4.2) - 0.015, 0.0); c = vK.rgb * vK.a * g; }',
      '  else { g = max(exp(-r2 * 3.6) - 0.027, 0.0); float t = pow(1.0 - al, 1.15);',
      '    if (vM.x > 0.0) { float n = h1(floor(vX.w * 34.0) + vM.z); t = mix(t, pow(1.0 - al, 0.8) * (0.12 + 2.1 * step(0.55, n) * n), vM.x * smoothstep(0.02, 0.12, al)); }',
      '    c = (vK.rgb * g * t + vec3(1.0, 0.86, 0.66) * vM.y * exp(-r2 * 7.0) * exp(-al * 7.0)) * vK.a; }',
      '  float m = max(c.r, max(c.g, c.b)); if (uPlain > 0.5) { vec3 q = c / max(m, 0.001); c = (q + (1.0 - q) * 0.5 * smoothstep(1.6, 5.0, m)) * (1.0 - exp(-m * 1.1)); }      // the hue kept, and white only where it is hottest',
      '  gl_FragColor = vec4(c, vM.w > 0.5 ? vM.y * g : clamp(m * 0.75, 0.0, 0.92));',                      // it covers a little of the bright sky behind it, or every colour would come out pink
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    function ribbon(own) {
      var g = new T.InstancedBufferGeometry(), c = [], id = [], i, j, n = SEG + 3; for (i = 0; i < n; i++) for (j = -1; j < 2; j += 2) c.push(clamp((i - 1) / SEG, 0, 1), j, i === 0 ? 1 : i === n - 1 ? -1 : 0);
      for (i = 0; i < n - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setIndex(id); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('aC', new T.Float32BufferAttribute(c, 3)); return g;      // position is all noughts: with somebody's override material it draws nothing at all
    }
    var vp = new T.Vector4(), mats = [];
    function before(rn) { var rt = rn.getRenderTarget(); rn.getCurrentViewport(vp); U.uH.value = vp.w || 800; U.uAsp.value = vp.z / (vp.w || 1) || 1.7; U.uPlain.value = rt ? 0 : 1; for (var i = 0; i < mats.length; i++) mats[i].uniformsNeedUpdate = true; }
    function material(vs, fs, u) { var m = new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false, fog: false }); mats.push(m); return m; }
    function buildSparks() {
      for (var i = 0; i < N; i++) { buf[i * F + 3] = -1e6; buf[i * F + 7] = 1; buf[i * F + 9] = 1; }
      GEO = ribbon(); IB = new T.InstancedInterleavedBuffer(buf, F, 1); IB.setUsage(T.DynamicDrawUsage);
      ['iP', 'iV', 'iA', 'iK', 'iD', 'iE'].forEach(function (n, k) { GEO.setAttribute(n, new T.InterleavedBufferAttribute(IB, 4, k * 4)); }); GEO.instanceCount = 0;
      MAT = material(VS, FS, U); MESH = new T.Mesh(GEO, MAT); MESH.frustumCulled = false; MESH.renderOrder = 6; MESH.userData.nyGlow = true; MESH.name = 'ny-fireworks'; MESH.onBeforeRender = before; MESH.raycast = function () {}; scene.add(MESH);
    }
    var clock = 0;                                                                  // this file's own time, in seconds: it stands still when the page does
    // o: { g gravity, k drag, w half width, tail, heat, c2, turn, glit, tw, crack }
    function spark(x, y, z, vx, vy, vz, born, life, c, o) {
      if (at >= N) { at = 0; wrapped = true; } var i = at * F, c2 = o.c2 || c;
      buf[i] = x; buf[i + 1] = y; buf[i + 2] = z; buf[i + 3] = born; buf[i + 4] = vx; buf[i + 5] = vy; buf[i + 6] = vz; buf[i + 7] = life;
      buf[i + 8] = o.g === undefined ? 3 : o.g; buf[i + 9] = o.k || 1.5; buf[i + 10] = o.w || .17; buf[i + 11] = o.tail === undefined ? .4 : o.tail;
      buf[i + 12] = c[0]; buf[i + 13] = c[1]; buf[i + 14] = c[2]; buf[i + 15] = o.heat || 3.2; buf[i + 16] = c2[0]; buf[i + 17] = c2[1]; buf[i + 18] = c2[2]; buf[i + 19] = o.c2 ? o.turn || .45 : 0;
      buf[i + 20] = o.glit || 0; buf[i + 21] = o.tw || 0; buf[i + 22] = o.crack || 0; buf[i + 23] = rnd();
      if (at < dirtyA) dirtyA = at; if (at > dirtyB) dirtyB = at; at++; if (at > high) high = at; if (born + life > deadAt) deadAt = born + life;
    }
    function flush() {
      if (dirtyB < 0) return; IB.addUpdateRange(dirtyA * F, (dirtyB - dirtyA + 1) * F); IB.needsUpdate = true; dirtyA = 1e9; dirtyB = -1; GEO.instanceCount = high;
    }

    /* ================================================================ smoke: soft sprites, lit from inside by whatever bursts next */
    var NS = 44, sbuf = new Float32Array(NS * 8), sat = 0, SB, SGEO, SMESH, LP = [], LC = [], lat = 0, i;
    for (i = 0; i < 4; i++) { LP.push(new T.Vector4(0, 0, 0, 0)); LC.push(new T.Vector3()); }
    var SU = { uT: U.uT, uVis: U.uVis, uPlain: U.uPlain, uWind: U.uWind, uP: { value: LP }, uC: { value: LC }, uAmb: { value: new T.Vector3(.2, .12, .2) }, tM: { value: null } };
    var SVS = ['attribute vec2 aQ; attribute vec4 iS; attribute vec4 iZ; uniform float uT, uVis; uniform vec3 uWind, uAmb; uniform vec4 uP[4]; uniform vec3 uC[4]; varying vec2 vU; varying vec4 vK; varying float vR;',      // iS place, born; iZ size, life, turn, thickness
      'void main(){ float a = uT - iS.w, u = a / iZ.y; vU = aQ; vK = vec4(0.0); vR = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (a < 0.0 || u >= 1.0 || uVis <= 0.0) return;',
      ' vec3 p = iS.xyz + vec3(uWind.x, 0.1, uWind.z) * a * 1.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); float r = iZ.x * (0.5 + 0.8 * (1.0 - exp(-a * 0.7)) + 0.35 * u), n = iZ.z + a * 0.03 * sign(iZ.z - 3.0), s = sin(n), c = cos(n);',
      ' vec3 l = uAmb; for (int i = 0; i < 4; i++) { vec3 d = p - uP[i].xyz; l += uC[i] * uP[i].w / (1.0 + dot(d, d) / 130.0); }',
      ' mv.xy += aQ * r; vU = mat2(c, s, -s, c) * aQ * 0.5 + 0.5; vR = u; vK = vec4(l, iZ.w * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.3, 1.0, u)) * uVis); gl_Position = projectionMatrix * mv; }'].join('\n');
    var SFS = ['uniform sampler2D tM; uniform float uPlain; varying vec2 vU; varying vec4 vK; varying float vR; void main(){ float a = texture2D(tM, vU).r; a = smoothstep(0.02 + 0.3 * vR, 0.9, a) * vK.a; vec3 c = uPlain > 0.5 ? 1.0 - exp(-vK.rgb) : vK.rgb; gl_FragColor = vec4(c, 1.0);',
      '#include <colorspace_fragment>', 'gl_FragColor = vec4(gl_FragColor.rgb * a, a); }'].join('\n');
    function buildSmoke() {
      // torn wisps: noise bent by noise, thinning out to nothing at the edge
      var S = 128, d = new Uint8Array(S * S * 4), r = mulberry(7), G = [], x, y, k; for (k = 0; k < 1024; k++) G.push(r());
      function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); function g(a, b) { return G[((b & 31) << 5) + (a & 31)]; } return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }
      function fbm(x, y) { return vn(x, y) * .5 + vn(x * 2.1 + 5, y * 2.1) * .27 + vn(x * 4.3, y * 4.3 + 9) * .15 + vn(x * 8.7 + 3, y * 8.7) * .08; }
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) { var px = x / S, py = y / S, e = Math.hypot(px - .5, py - .5) * 2, w1 = fbm(px * 3 + 1, py * 3), w2 = fbm(px * 3, py * 3 + 7), v = fbm(px * 4 + w1 * 2.6, py * 4 + w2 * 2.6), f = clamp(1.08 - e + (w1 - .5) * .7, 0, 1) * smooth(1, .3, e); k = (y * S + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255 * clamp((v - .3) * 2.4, 0, 1) * smooth(0, .75, f) * smooth(1, .15, e); d[k + 3] = 255; }
      var tx = new T.DataTexture(d, S, S); tx.magFilter = T.LinearFilter; tx.minFilter = T.LinearFilter; tx.needsUpdate = true; SU.tM.value = tx;
      for (k = 0; k < NS; k++) { sbuf[k * 8 + 3] = -1e6; sbuf[k * 8 + 5] = 1; }
      SGEO = new T.InstancedBufferGeometry(); SGEO.setIndex([0, 1, 2, 1, 3, 2]); SGEO.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(12), 3)); SGEO.setAttribute('aQ', new T.Float32BufferAttribute([-1, -1, 1, -1, -1, 1, 1, 1], 2));
      SB = new T.InstancedInterleavedBuffer(sbuf, 8, 1); SGEO.setAttribute('iS', new T.InterleavedBufferAttribute(SB, 4, 0)); SGEO.setAttribute('iZ', new T.InterleavedBufferAttribute(SB, 4, 4)); SGEO.instanceCount = NS;
      SMESH = new T.Mesh(SGEO, material(SVS, SFS, SU)); SMESH.frustumCulled = false; SMESH.renderOrder = 5; SMESH.name = 'ny-smoke'; SMESH.raycast = function () {}; SMESH.onBeforeRender = before; scene.add(SMESH);
    }
    function puff(x, y, z, size, life, thick) { var k = sat * 8; sat = (sat + 1) % NS; sbuf[k] = x; sbuf[k + 1] = y; sbuf[k + 2] = z; sbuf[k + 3] = clock; sbuf[k + 4] = size; sbuf[k + 5] = life; sbuf[k + 6] = rnd() * 6; sbuf[k + 7] = thick; SB.needsUpdate = true; }

    /* ================================================================ noise. Worked out once as samples; a bang is then one buffer, one filter, one pan */
    var RATE = 32000, NOISE = {}, BUFS = null, bufAc = null, bus = null, ends = [], loud = false, wantLoud = false;
    function norm(a) { var m = 0, i; for (i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); for (i = 0; i < a.length; i++) a[i] /= m || 1; return a; }
    function tail(a, ms) { var n = RATE * ms / 1000 | 0, i; for (i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; return a; }
    function boomWave(seed, len, dark) {                                            // the crack, the thump under it, and the hills handing it back
      var r = mulberry(seed), n = RATE * len | 0, a = new Float32Array(n), out = new Float32Array(n), l1 = 0, l2 = 0, l3 = 0, ph = 0, i, j, t, f;
      for (i = 0; i < n; i++) { t = i / RATE; f = 1 - Math.exp(-TAU * (70 + 1500 * dark * Math.exp(-t * 16) + 260 * Math.exp(-t * 3.5)) / RATE); l1 += (r() * 2 - 1 - l1) * f; l2 += (l1 - l2) * f; l3 += (l2 - l3) * f; ph += TAU * (32 + 50 * Math.exp(-t * 11)) / RATE; a[i] = (l3 * 7 * (Math.exp(-t * 7) + .22 * Math.exp(-t * 2.2)) + Math.sin(ph) * .75 * Math.exp(-t * 6.5)) * Math.min(1, t / .003); }
      var E = [[0, 1], [.19 + r() * .05, .3], [.36 + r() * .08, .2], [.62 + r() * .1, .12]], lp = 0; for (j = 0; j < E.length; j++) { var d = RATE * E[j][0] | 0; lp = 0; for (i = d; i < n; i++) { lp += (a[i - d] - lp) * (j ? .07 : 1); out[i] += lp * E[j][1]; } }
      return tail(norm(out), 150);
    }
    function crackWave(seed, len, pops) {
      var r = mulberry(seed), n = RATE * len | 0, a = new Float32Array(n), k, i, prev = 0; for (k = 0; k < pops; k++) { var s = Math.pow(r(), 1.25) * (n - 600) | 0, g = (.15 + .85 * r() * r()) * (1 - s / n * .7), d = 40 + r() * 90; for (i = 0; i < 500; i++) a[s + i] += (r() * 2 - 1) * g * Math.exp(-i / d); }
      for (i = 0; i < n; i++) { var v = a[i]; a[i] = v - prev * .8; prev = v; } return tail(norm(a), 60);
    }
    function whistleWave(seed) {
      var r = mulberry(seed), n = RATE * 1.15 | 0, a = new Float32Array(n), ph = 0, i, t, u, w = 0; for (i = 0; i < n; i++) { t = i / RATE; u = i / n; ph += TAU * (1250 + 1500 * Math.pow(u, .6) + 45 * Math.sin(t * 74) - 500 * Math.max(0, u - .8)) / RATE; w += ((r() * 2 - 1) - w) * .4; a[i] = (Math.sin(ph) + .22 * Math.sin(ph * 2) + w * .16) * Math.pow(Math.sin(PI * Math.pow(u, .7)), 1.2); } return norm(a);
    }
    function hissWave(seed, len, up) { var r = mulberry(seed), n = RATE * len | 0, a = new Float32Array(n), p = 0, q = 0, i, u; for (i = 0; i < n; i++) { u = i / n; if (i % 640 === 0) q = .45 + .55 * r(); var v = r() * 2 - 1; a[i] = (v - p * .85) * q * Math.pow(1 - u, 1.6) * Math.min(1, u / up); p = v; } return norm(a); }
    function buildNoiseA() { NOISE.boom0 = boomWave(3, 1.9, 1); NOISE.boom1 = boomWave(11, 2.1, .6); NOISE.boom2 = boomWave(29, 1.6, 1.5); }
    function buildNoiseB() { NOISE.crack0 = crackWave(5, 1.7, 110); NOISE.crack1 = crackWave(17, 1.3, 60); NOISE.whistle = whistleWave(4); NOISE.sizzle = hissWave(8, 2.6, .25); NOISE.foomp = boomWave(41, .5, .25); }
    function hush() { wantLoud = false; if (bus) try { var t = bus.context.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .06); } catch (e) {} loud = false; }
    function onHide() { if (document.hidden) hush(); }
    function listen(on) {                                                           // once a frame: may it be heard at all
      wantLoud = on; if (!on) { if (loud) hush(); return; } if (loud) return;
      try {
        var ac = ctx.audio && ctx.audio(); if (!ac || ac.state !== 'running') return;
        if (bufAc !== ac) { bufAc = ac; BUFS = {}; for (var k in NOISE) { BUFS[k] = ac.createBuffer(1, NOISE[k].length, RATE); BUFS[k].copyToChannel(NOISE[k], 0); } bus = ac.createGain(); bus.gain.value = 0; var c = ac.createDynamicsCompressor(); c.threshold.value = -24; c.ratio.value = 5; c.attack.value = .004; c.release.value = .3; bus.connect(c); c.connect(ac.destination); }
        bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(1, ac.currentTime, .2); loud = true;
      } catch (e) {}
    }
    var v3 = new T.Vector3();
    function play(name, gain, x, y, z, o) {                                         // where it is decides when it is heard, how loud, how dull and from which side
      if (!loud || !bus || document.hidden) return; o = o || {};
      try {
        var ac = bus.context, cam = view.pos, dx = x - cam.x, dz = z - cam.z, dist = Math.hypot(dx, y - cam.y, dz), t = ac.currentTime + (o.at || 0) + dist / 230, i;      // shells are meant to be further off than the town has room for: sound goes slower to say so
        for (i = ends.length - 1; i >= 0; i--) if (ends[i] < ac.currentTime) ends.splice(i, 1); if (ends.length > 11) return;
        var s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner ? ac.createStereoPanner() : null, rate = (o.rate || 1) * (.93 + rnd() * .14);
        s.buffer = BUFS[name]; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = clamp((o.lp || 5200) * 70 / (dist + 20), 500, 14000); g.gain.value = gain * clamp(80 / (dist + 10), .15, 1.6);
        s.connect(f); f.connect(g); if (p) { p.pan.value = clamp((dx * view.rx + dz * view.rz) / (Math.hypot(dx, dz) || 1), -1, 1) * .8; g.connect(p); p.connect(bus); } else g.connect(bus);
        s.start(t); ends.push(t + s.buffer.duration / rate);
      } catch (e) {}
    }

    /* ================================================================ where to aim */
    var view = { pos: new T.Vector3(), yaw: 0, fx: 0, fz: -1, rx: 1, rz: 0, top: .37, clear: .3, half: .7, small: false };      // the camera, as numbers: which way, how high the top of the picture is, and what is below the pills, half its width
    var pills = .08, pillsAt = -9;
    function measure() { if (clock - pillsAt < 2) return; pillsAt = clock; var h = ctx.view && ctx.view.clientHeight || 660; view.small = h < 430; pills = clamp((view.small ? 78 : 54) / h, .05, .32); }      // how much of the picture the game's own pills cover
    function look(cam) {
      var e = cam.matrixWorld.elements, fy = -e[9]; view.pos.setFromMatrixPosition(cam.matrixWorld); view.yaw = Math.atan2(-e[8], -e[10]); view.fx = Math.sin(view.yaw); view.fz = Math.cos(view.yaw); view.rx = -view.fz; view.rz = view.fx;
      var h = (cam.fov || 55) * PI / 360; view.top = Math.asin(clamp(fy, -1, 1)) + h; view.half = Math.atan(Math.tan(h) * (cam.aspect || 1.7));
      view.clear = Math.asin(clamp(fy, -1, 1)) + Math.atan(Math.tan(h) * (1 - 2 * pills));
    }
    function roof(yaw, wide, sign) {                                                // how high the town's roofs stand in that direction, as an angle; sign: with the name that floats over them
      var crown = ctx.parts && ctx.parts.dress && ctx.parts.dress.crown, best = .13, P = ctx.places || [], k; for (k = 0; k < P.length; k++) { var p = P[k], dx = p.x - view.pos.x, dz = p.z - view.pos.z, d = Math.hypot(dx, dz), b = Math.atan2(dx, dz) - yaw, hw = Math.hypot(p.w, p.d) / 2; b = Math.abs(Math.atan2(Math.sin(b), Math.cos(b))); if (d > hw && b < Math.atan(hw / d) + wide) best = Math.max(best, Math.atan2((sign && crown ? crown(p.id) + 2.4 : p.h * 1.4) - view.pos.y, Math.max(3, d - hw * .4))); } return best;
    }
    // how much of a shape (yaw and el its middle, hw and hh its half size, as angles) the palms hide from here: 0 none, 1 or more all of it
    var SUN = Math.atan2(ctx.sunAt[0], ctx.sunAt[2]); function sunny(yaw) { return smooth(.35, .7, Math.cos(yaw - SUN)); }      // 1 toward the bright side of the sky
    function lap(a, b, h) { return Math.max(0, Math.min(b, h) - Math.max(a, -h)) / (2 * h); }
    function palms(yaw, el, hw, hh) {
      var L = ctx.parts && ctx.parts.dress && ctx.parts.dress.palms || [], s = 0, k, p, dx, dz, d, b, w, up; for (k = 0; k < L.length; k++) { p = L[k]; dx = p[4] - view.pos.x; dz = p[5] - view.pos.z; d = Math.hypot(dx, dz); if (d < 5 || d > 90) continue;
        b = Math.atan2(dx, dz) - yaw; b = Math.atan2(Math.sin(b), Math.cos(b)); w = Math.atan(p[3] / d); if (Math.abs(b) > hw + w) continue; up = Math.atan2(p[2] - view.pos.y, d) - el;
        s += lap(b - w, b + w, hw) * lap(up - w, up + w * .5, hh) + (Math.abs(b) < hw ? .25 * lap(-9, up, hh) : 0); } return s;
    }
    // off: -1..1 across the picture; size: the radius of what goes there. -> a place in the sky that can be seen from here
    function aim(off, size, o) {
      o = o || {}; var far = o.far || R(74, 98), wide = size / far, tall = (o.v || size) / far, m = Math.max(0, view.half - wide * (o.whole ? 1 : .5)), yaw = view.yaw - off * m, el, best = 9, k, cand, rise, cost, share = o.high === undefined ? rnd() : o.high;
      function height(yaw) { var lo = roof(yaw, wide * (o.clear ? .8 : .4), o.clear) + tall * (o.whole ? .95 : .45), hi = Math.max(view.clear, .16) - tall * (o.whole ? 1 : .5), e = hi > lo ? lo + (hi - lo) * share : lo * .3 + hi * .7; return clamp(e, view.small ? (o.clear ? .165 : .13) : .19, .72); }
      el = height(yaw); if (o.clear) for (k = 0; k < 9; k++) { cand = view.yaw - [off, -.25, .25, -.5, .5, -.75, .75, -1, 1][k] * m; rise = height(cand); cost = roof(cand, wide, true) + k * .012 + .7 * palms(cand, rise, wide, tall) + .10 * sunny(cand); if (cost < best) { best = cost; yaw = cand; el = rise; } }
      return { x: view.pos.x + Math.sin(yaw) * far, y: view.pos.y + Math.tan(el) * far, z: view.pos.z + Math.cos(yaw) * far, yaw: yaw, far: far, rx: -Math.cos(yaw), rz: Math.sin(yaw) };
    }

    /* ================================================================ shells. Each writes its sparks from the moment t0, which may be yet to come */
    var DEN = 1, SMOKE = true;
    function count(n) { return Math.max(6, Math.round(n * DEN)); }
    function ball(n, f) { for (var i = 0; i < n; i++) { var y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + rnd() * .35, r = Math.sqrt(1 - y * y); f(Math.cos(a) * r, y, Math.sin(a) * r, i); } }      // evenly over a sphere
    var SHELL = {
      chrysanthemum: function (b, t, c, c2, s) { ball(count(210), function (x, y, z) { var v = 30 * s * R(.94, 1.04); spark(b.x, b.y, b.z, x * v, y * v, z * v, t, R(2.1, 2.7), c, { k: 1.9, g: 2.6, w: .19, tail: .95, heat: 3, c2: c2, turn: .52, glit: .25, tw: .6 }); }); },
      peony: function (b, t, c, c2, s) {
        ball(count(185), function (x, y, z) { var v = 36 * s * R(.97, 1.03); spark(b.x, b.y, b.z, x * v, y * v, z * v, t, R(2, 2.4), c, { k: 2.4, g: 2.2, w: .3, tail: .12, heat: 3.2, c2: c2, turn: .44, tw: .3 }); });
        ball(count(52), function (x, y, z) { var v = 15 * s; spark(b.x, b.y, b.z, x * v, y * v, z * v, t, R(1.7, 2.1), c2, { k: 2.4, g: 2.2, w: .27, tail: .1, heat: 3.4, c2: C.white, turn: .5 }); });
      },
      willow: function (b, t, c, c2, s) { ball(count(150), function (x, y, z) { var v = 21 * s * R(.8, 1.06); spark(b.x, b.y, b.z, x * v, y * v + 3, z * v, t, R(4.2, 5.8), col('gold'), { k: 1.45, g: 3.5, w: .18, tail: 3.2, heat: 2.9, c2: col('amber'), turn: .5, glit: 1 }); }); },
      crown: function (b, t, c, c2, s) { ball(count(135), function (x, y, z) { var v = 24 * s * R(.9, 1.04); spark(b.x, b.y, b.z, x * v, y * v + 3, z * v, t, R(3.8, 4.8), col('gold'), { k: 1.5, g: 3.3, w: .16, tail: 2.6, heat: 2.7, c2: c, turn: .58, glit: .9, crack: .8 }); }); },
      palm: function (b, t, c, c2, s) {
        var n = 12, k, j; for (k = 0; k < n; k++) { var a = k / n * TAU + R(-.12, .12), e = R(.22, .85), x = Math.cos(a) * Math.cos(e), y = Math.sin(e), z = Math.sin(a) * Math.cos(e), v = 25 * s * R(.88, 1.08);
          for (j = 0; j < count(8); j++) spark(b.x, b.y, b.z, x * v + R(-.8, .8), y * v + R(-.8, .8), z * v + R(-.8, .8), t, R(2.5, 3.3), col('gold'), { k: 1.25, g: 6.8, w: j ? .16 : .42, tail: j ? R(.7, 1.3) : 1.15, heat: j ? 2.1 : 3.4, c2: j ? null : c2, turn: .6, glit: j ? 1 : .55 }); }
      },
      ring: function (b, t, c, c2, s) {
        var n = count(64), k, h, tilt = R(-.6, .6), q = R(.25, .55); for (h = 0; h < 2; h++) for (k = 0; k < n; k++) { var a = k / n * TAU, u = Math.cos(a), w = Math.sin(a), d = h ? -q : q, up = u * Math.sin(tilt) + w * Math.cos(tilt) * Math.cos(d), rt = u * Math.cos(tilt) - w * Math.sin(tilt) * Math.cos(d), bk = w * Math.sin(d), v = 36 * s; spark(b.x, b.y, b.z, (b.rx * rt + b.rz * bk) * v, up * v, (b.rz * rt - b.rx * bk) * v, t, R(2, 2.3), h ? c2 : c, { k: 2.4, g: 1.8, w: .28, tail: .16, heat: 3.3, tw: .5 }); if (s < .8) break; }
        ball(count(44), function (x, y, z) { var v = 11 * s; spark(b.x, b.y, b.z, x * v, y * v, z * v, t, 2, col('silver'), { k: 2.4, g: 1.8, w: .2, tail: .1, heat: 3, tw: 1 }); });
      },
      crossette: function (b, t, c, c2, s) {                                        // every star breaks in four, all at once
        var T1 = .8, k = 1.2, g = 3, E = (1 - Math.exp(-k * T1)) / k, e = Math.exp(-k * T1), m = 0; ball(Math.max(9, Math.round(15 * Math.sqrt(DEN))), function (x, y, z) {
          var v = 21 * s * R(.92, 1.05), vx = x * v, vy = y * v, vz = z * v, j; spark(b.x, b.y, b.z, vx, vy, vz, t, T1 * 1.02, col('white'), { k: k, g: g, w: .3, tail: .4, heat: 3.2, glit: .5 });
          var px = b.x + vx * E + W.x * (T1 - E), py = b.y + vy * E - g / k * (T1 - E), pz = b.z + vz * E + W.z * (T1 - E), a0 = R(0, TAU); m++;
          for (j = 0; j < 4; j++) { var a = a0 + j * PI / 2, r = Math.cos(a) * 15 * s, h = Math.sin(a) * 15 * s; spark(px, py, pz, b.rx * r + vx * e * .5, h + vy * e * .5, b.rz * r + vz * e * .5, t + T1, R(1.05, 1.4), m % 2 ? c : c2, { k: 2.1, g: 2.4, w: .24, tail: .34, heat: 3.4, crack: 1 }); }
        });
      },
      strobe: function (b, t, c, c2, s) { ball(count(120), function (x, y, z) { var v = 27 * s * R(.35, 1.05); spark(b.x, b.y, b.z, x * v, y * v, z * v, t, R(2.8, 3.9), c, { k: 2, g: 1.5, w: .27, tail: .05, heat: 3.4, c2: col('silver'), turn: .25, tw: 1 }); }); },
      dragon: function (b, t, c, c2, s) { ball(count(170), function (x, y, z) { var v = 28 * s * R(.55, 1.05); spark(b.x, b.y, b.z, x * v, y * v, z * v, t, R(1.9, 2.6), col('amber'), { k: 1.9, g: 3, w: .16, tail: .4, heat: 2, c2: col('lemon'), turn: .6, glit: .7, crack: 1 }); }); },
      dud: function (b, t) { ball(10, function (x, y, z) { spark(b.x, b.y, b.z, x * 5, y * 5, z * 5, t, R(.7, 1.3), col('red'), { k: 2, g: 7, w: .15, tail: .3, heat: 1.4 }); }); }
    };
    var FLOWERS = ['chrysanthemum', 'peony', 'chrysanthemum', 'peony', 'strobe', 'ring', 'dragon'], LOW = { willow: 1, crown: 1, palm: 1 };

    /* ---------------------------------------------------------------- the ones that say something: strokes, dotted out evenly, square on to him */
    function seg(a, b, c, d) { return function (u) { return [a + (c - a) * u, b + (d - b) * u]; }; }
    function arc(x, y, rx, ry, a, b) { a *= PI / 180; b *= PI / 180; return function (u) { var q = a + (b - a) * u; return [x + rx * Math.cos(q), y + ry * Math.sin(q)]; }; }
    function curve(a, b, c, d, e, f) { return function (u) { var v = 1 - u; return [v * v * a + 2 * u * v * c + u * u * e, v * v * b + 2 * u * v * d + u * u * f]; }; }
    var DIGIT = [[arc(0, 0, .6, 1, 90, 450)], [seg(-.36, .58, .06, 1), seg(.06, 1, .06, -1)], [arc(0, .42, .57, .58, 165, -38), seg(.45, .06, -.6, -1), seg(-.6, -1, .62, -1)], [arc(-.02, .5, .54, .5, 150, -88), arc(-.02, -.49, .61, .51, 88, -150)], [seg(.26, -1, .26, 1), seg(.26, 1, -.66, -.38), seg(-.66, -.38, .66, -.38)],
      [seg(.52, 1, -.42, 1), seg(-.42, 1, -.5, .1), arc(-.02, -.36, .61, .64, 135, -145)], [arc(0, -.42, .58, .58, 90, 450), curve(-.58, -.42, -.55, .62, .34, 1)], [seg(-.6, 1, .62, 1), seg(.62, 1, -.18, -1)], [arc(0, .5, .48, .48, 90, 450), arc(0, -.49, .6, .51, 90, 450)], [arc(0, .42, .58, .58, 90, 450), curve(.58, .42, .55, -.62, -.34, -1)]];
    function bell(x) { return -.72 + 1.75 * Math.exp(-x * x * 2.4); }
    var SAY = {                                                                     // [strokes, in what colour] ... in a box about 2 high
      asterisk: function () { var L = [], k, a, x, y; for (k = 0; k < 5; k++) { a = k * TAU / 5; x = Math.sin(a); y = Math.cos(a); L.push([seg(0, 0, x * .8, y * .8), [1, .05, .26], 2]); L.push([seg(x * .86, y * .86, x * 1.02, y * 1.02), 'silver', 2]); } return { s: L, w: 1 }; },      // the banner's footnote mark: five arms, in its pink
      p: function () { return { s: [[seg(-.62, -1.05, -.24, .62), 'teal', 2], [arc(.14, .02, .5, .62, 128, -148), 'teal', 2], [seg(-.46, .52, -.24, .62), 'teal', 1]], w: .85 }; },
      bell: function () { return { s: [[function (u) { var x = -.86 + 1.72 * u; return [x * 1, bell(x)]; }, 'silver', 1], [function (u) { var x = -1.6 + .72 * u; return [x, bell(x)]; }, 'pink', 2], [function (u) { var x = .88 + .72 * u; return [x, bell(x)]; }, 'pink', 2], [seg(-1.7, -.86, 1.7, -.86), 'gold', 1], [seg(0, -.7, 0, .86), 'teal', .55]], w: 1.7 }; },
      heart: function () { return { s: [[function (u) { var a = u * TAU, s = Math.sin(a); return [s * s * s * 1.08, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.5 + .1]; }, 'red', 1.6]], w: 1.1 }; },
      year: function () { var s = String(YEAR), L = [], W2 = (s.length - 1) * .82; s.split('').forEach(function (ch, i) { DIGIT[+ch].forEach(function (f) { L.push([function (u) { var q = f(u); return [q[0] + i * 1.64 - W2, q[1]]; }, i === s.length - 1 ? 'pink' : 'gold', 1]); }); }); return { s: L, w: W2 + .65 }; }
    };
    function drawn(name, b, t, s, hot) {                                            // s: metres for one unit; hot: against the sunset, where colour alone is lost: a white line, edged with its colour
      var S = SAY[name](), k = 3, step = clamp(s * .112, .7, 1.2), fat = S.w < 1.3 ? .58 : .5; S.s.forEach(function (st) {
        var f = st[0], c = col(st[1]), len = 0, q = f(0), P = [q], i, u, n; for (i = 1; i <= 48; i++) { u = f(i / 48); len += Math.hypot(u[0] - q[0], u[1] - q[1]); q = u; P.push([u[0], u[1], len]); } n = Math.max(2, Math.round(len * s / step * (st[2] < 1 ? st[2] : 1))); var j = 0, rows = st[2] >= 1 ? hot ? 3 : 2 : 1, o;
        for (i = 0; i <= n; i++) { var want = len * i / n; while (j < 47 && (P[j + 1][2] || 0) < want) j++; var a = P[j], z = P[j + 1], v = clamp((want - (a[2] || 0)) / ((z[2] - (a[2] || 0)) || 1), 0, 1), x = a[0] + (z[0] - a[0]) * v, y = a[1] + (z[1] - a[1]) * v, tx = z[0] - a[0], ty = z[1] - a[1], tl = Math.hypot(tx, ty) || 1;
          for (o = 0; o < rows; o++) { var core = rows === 3 && o === 1, h = rows > 1 ? (o - (rows - 1) / 2) * .8 / s : 0, X = (x - ty / tl * h) * s * k, Y = (y + tx / tl * h) * s * k; spark(b.x, b.y, b.z, b.rx * X, Y, b.rz * X, t, R(4.7, 5), core ? C.white : c, { k: k, g: .5, w: fat, tail: .06, heat: core ? 5 : 3.4, glit: -1 }); } }
      });
    }

    /* ================================================================ the programme */
    var cues = [], light = { color: new T.Color(0, 0, 0), k: 0, pos: new T.Vector3(0, 30, -60) }, energy = 0, want = new T.Color(), lastBang = -9, last = -1, begun = false, alight = 0, gaze = 0, eased = 0, shots = 0, ended = false, gone = 0;
    self.light = light;
    function cue(t, f) { var i = cues.length; while (i > 0 && cues[i - 1].t > t) i--; cues.splice(i, 0, { t: t, f: f }); }
    // what is behind a burst, written before it so that it is drawn first: a glow, and a dimmer sky, or white on a sunset would be lost. Never two bright ones within a third of a second
    function glow(t, x, y, z, c, s, shade) {
      var calm = Math.abs(t - lastBang) < .34; if (!calm) lastBang = t;
      spark(x, y, z, 0, 0, 0, t, 3, c, { g: 0, k: 1, w: 21 * s, tail: 0, heat: calm ? .1 : .24, crack: -1, tw: shade }); if (!calm) spark(x, y, z, 0, 0, 0, t, .3, C.white, { g: 0, k: 1, w: 3.4 * s, tail: 0, heat: .9, crack: -1 }); return calm;
    }
    function veil(t, x, y, z, w, shade) { spark(x, y, z, 0, 0, 0, t, 7, C.white, { g: 0, k: 1, w: w, tail: 0, heat: 0, crack: -1, tw: shade }); }      // only the darker sky, for as long as there is something to read before it
    function flare(calm, x, y, z, c, s) {                                          // the same burst, as light on the town and as smoke
      energy = Math.min(1.1, energy + (calm ? .25 : .7) * s); alight += s; want.setRGB(c[0], c[1], c[2]); light.pos.set(x, y, z);
      var l = LP[lat], q = LC[lat]; lat = (lat + 1) % 4; l.set(x, y, z, .8 * s); q.set(c[0], c[1], c[2]);
      if (SMOKE) for (var i = 0; i < 3; i++) puff(x + R(-6, 6) * s, y + R(-4, 5) * s, z + R(-4, 4) * s, R(8, 13) * s, R(6, 9.5), R(.16, .26));
    }
    function sound(kind, b, s) {
      play('boom' + (rnd() * 3 | 0), .26 * s, b.x, b.y, b.z, { rate: 1.12 - .22 * (s - 1) }); if (kind === 'willow') play('sizzle', .02, b.x, b.y, b.z, { at: .5, lp: 14000 });
      if (kind === 'crossette') { play('crack1', .035, b.x, b.y, b.z, { at: .8, lp: 16000 }); } if (kind === 'dragon' || kind === 'crown') play('crack0', .04, b.x, b.y, b.z, { at: kind === 'crown' ? 2.4 : 1.2, lp: 16000 });
    }
    // f.year() has the middle of the sky to itself: what would still burn over it goes to the side of it if there is room in the picture, or stays on the ground. LONG: the ones that hang
    var plate = null, LONG = { willow: 1, crown: 1, palm: 1, strobe: 1 }, sky = [];
    function early(kind, t) { return t + (LONG[kind] ? 5 : 1.6) < plate.from; }
    function beside(s) {
      if (plate.yaw === null) return null; var wide = 17 * s / 86, m = Math.max(.01, view.half - 15 * s / 86 * .5), d = plate.half + wide + .03, a = [d, -d].map(function (q) { return (view.yaw - plate.yaw - q) / m; }).filter(function (off) { return Math.abs(off) < 1.1; }); return a.length ? a[plate.n++ % a.length] : null;
    }
    /* one rocket: up from behind the hills with a tail of embers, then what it carries. o: { off, size, high, c, c2, up, say, clear, far } */
    function rocket(kind, o) {
      measure();
      o = o || {}; var t = clock, s = (o.size || R(.85, 1.2)) * (view.small ? .85 : 1.12), pr = pick(PAIRS), c = col(o.c || pr[0]), c2 = col(o.c2 || pr[1]), up = o.up || R(1, 1.5), say = !!SAY[kind], b, unit = 0;
      if (bad > .25 && rnd() < bad * .45) kind = 'dud', say = false;
      if (plate && clock > plate.to + 1) plate = null;
      if (plate && !say && t + up < plate.to && !early(kind, t + up)) { if (LONG[kind] && !o.from && early('peony', t + up)) kind = 'peony'; else { i = o.from ? null : beside(s); if (i === null) return null; if (LONG[kind]) kind = 'peony'; o = { off: i, high: o.high, far: 86 }; } }
      if (say) { var far = 88, w = SAY[kind]().w, one = w < 1.3, tall = Math.max(view.clear, .24) - .12; unit = Math.min(o.unit || (one ? 12 : 8.6), Math.tan(view.half) * .84 * far / w, Math.max(view.small ? 4.4 : one ? 7 : 5, tall * far * (one ? .62 : .55))); b = aim(o.off || 0, w * unit, { far: far, clear: true, high: .6, whole: true, v: unit }); }
      else b = aim(o.off === undefined ? R(-.85, .85) : o.off, 15 * s, { high: kind === 'palm' ? R(.35, .6) : LOW[kind] ? R(.6, .95) : o.high, far: o.far });
      if (o.from) { b.x = o.from[0] + R(-4, 4); b.z = o.from[1] + R(-4, 4); b.y = R(30, 38); } var ax = o.from ? o.from[0] : b.x + b.rx * R(-7, 7), az = o.from ? o.from[1] : b.z + b.rz * R(-7, 7), ay = 2, k = .9, g = 5, E = (1 - Math.exp(-k * up)) / k, D = up - E, vx = (b.x - ax - W.x * D) / E, vy = (b.y - ay + g / k * D) / E, vz = (b.z - az - W.z * D) / E, i;
      b.unit = unit; sky.push({ kind: kind, t: t + up, x: b.x, y: b.y, z: b.z, w: say ? SAY[kind]().w * unit : 17 * s, h: say ? unit : 17 * s, rx: b.rx, rz: b.rz }); if (sky.length > 80) sky.shift();      // for the tests
      spark(ax, ay, az, vx, vy, vz, t, up, col('gold'), { k: k, g: g, w: kind === 'palm' ? .42 : .24, tail: kind === 'palm' ? 1 : .55, heat: 1.7, glit: .8 }); for (i = 0; i < count(5); i++) spark(ax, ay, az, vx + R(-.7, .7), vy * R(.93, .985), vz + R(-.7, .7), t, up * R(.85, 1.05), col('amber'), { k: k, g: g, w: .1, tail: .5, heat: 1, glit: 1 });
      shots++; if (rnd() < .4) play('foomp', .07, ax, 2, az); if (o.whistle || (!say && rnd() < .16)) play('whistle', .011, b.x, b.y * .6, b.z, { lp: 9000 });
      var lc = LOW[kind] ? col('gold') : say ? col('rose') : c, calm = kind === 'dud' || glow(t + up, b.x, b.y, b.z, lc, say ? unit * .1 : s, say ? .1 : .42);
      if (say) { var hot = sunny(b.yaw) > .3, wd = SAY[kind]().w * unit, m = Math.max(1, Math.round(wd / unit / .9)); for (i = 0; i < m; i++) { var sx = m > 1 ? (i / (m - 1) - .5) * 1.5 * wd : 0; veil(t + up, b.x + b.rx * sx, b.y, b.z + b.rz * sx, unit * 1.75, hot ? .72 : .28); } drawn(kind, b, t + up, unit, hot); } else SHELL[kind](b, t + up, c, c2, s);
      cue(t + up, function () { if (kind === 'dud') { play('foomp', .05, b.x, b.y, b.z); return; } flare(calm, b.x, b.y, b.z, lc, say ? .8 : s); sound(kind, b, say ? .8 : s); });
      return b;
    }
    /* comets in a fan from behind a building he can see, or from behind the hills */
    function fan(o) {
      if (plate && clock > plate.from - 2 && clock < plate.to) return; o = o || {}; var P = (ctx.places || []).filter(function (p) { var dx = p.x - view.pos.x, dz = p.z - view.pos.z, d = Math.hypot(dx, dz); return d > 20 && d < 85 && Math.abs(Math.atan2(dx * view.rx + dz * view.rz, dx * view.fx + dz * view.fz)) < view.half * .92; }), side = o.side || 0, x, z, d, base, n = o.n || 9, i, t = clock, c = col(o.c || pick(['gold', 'silver', 'pink', 'teal'])), roofY = 6;
      if (side) P = P.filter(function (p) { return ((p.x - view.pos.x) * view.rx + (p.z - view.pos.z) * view.rz) * side > 0; });
      if (P.length && !o.hills) { base = pick(P); x = base.x; z = base.z; d = Math.hypot(x - view.pos.x, z - view.pos.z); i = Math.hypot(base.w, base.d) / 2 + 2; x += (x - view.pos.x) / d * i; z += (z - view.pos.z) / d * i; d += i; roofY = base.h * 1.4; }
      else { d = 80; i = view.yaw - (side || R(-1, 1)) * R(.35, .7) * view.half; x = view.pos.x + Math.sin(i) * d; z = view.pos.z + Math.cos(i) * d; }
      var H = clamp(view.pos.y + d * Math.tan(clamp(view.top - .06, .16, .5)), roofY + 5, 30), v = Math.sqrt(2 * 9 * H) * 1.22;
      for (i = 0; i < n; i++) { var a = n > 1 ? (i / (n - 1) - .5) * 1.5 : 0, vr = Math.sin(a) * v * .8, vy = v * (.72 + .28 * Math.cos(a * 1.4)), tb = t + (o.sweep ? (side < 0 ? i : n - 1 - i) * o.sweep : 0); spark(x, 1, z, view.rx * vr, vy, view.rz * vr, tb, R(1.9, 2.3), c, { k: .5, g: 9, w: .22, tail: .8, heat: 2.6, glit: .75, crack: o.crack ? 1 : 0 }); }
      play('foomp', .13, x, 4, z); if (o.crack) play('crack1', .035, x, H, z, { at: 1.3, lp: 16000 }); energy = Math.min(1, energy + .25); want.setRGB(c[0], c[1], c[2]); light.pos.set(x, H * .6, z);
      if (SMOKE) puff(x, roofY * .9, z, 7, 7, .16);
    }
    var LAKE = [0, 40];                                                             // quest.js: the same in both quests
    function lakeInView() { var dx = LAKE[0] - view.pos.x, dz = LAKE[1] - view.pos.z, d = Math.hypot(dx, dz); return d > 15 && d < 62 && (dx * view.fx + dz * view.fz) / d > .86; }
    function fountains() {                                                          // five on the lake, in a row across his view
      var t = clock, j, i, n = count(80), x, z, c; for (j = -2; j < 3; j++) { x = LAKE[0] + view.rx * j * 3; z = LAKE[1] + view.rz * j * 3; c = col(j % 2 ? 'gold' : 'silver'); for (i = 0; i < n; i++) spark(x, .15, z, R(-1.5, 1.5), R(12, 16) * (1 - Math.abs(j) * .13), R(-1.5, 1.5), t + Math.abs(j) * .25 + i / n * 4.6, R(1, 1.45), c, { k: .7, g: 12, w: .085, tail: .26, heat: 2.6, glit: .3, c2: j % 2 ? col('pink') : col('teal'), turn: .5 }); }
      play('sizzle', .05, LAKE[0], 3, LAKE[1], { lp: 9000, rate: .7 });
    }

    /* the passages. Each lays down its cues from now and says how long it wants */
    var JEST = ['bell', 'asterisk', 'heart', 'p', 'year'], jest = 0;
    function on(d, f) { cue(clock + d, f); }
    var PASS = {
      opening: function () {                                                       // the first three seconds: comets at once, then the sky opens
        on(.1, function () { fan({ side: -1, c: 'gold', n: 7, sweep: .05 }); }); on(.35, function () { fan({ side: 1, c: 'gold', n: 7, sweep: .05 }); });
        on(.45, function () { rocket('chrysanthemum', { off: 0, size: 1.25, up: .95, c: 'pink', c2: 'gold', high: .8 }); }); on(1.1, function () { rocket('peony', { off: -.55, size: 1.05, up: .9, c: 'teal', c2: 'violet' }); }); on(1.5, function () { rocket('peony', { off: .55, size: 1.05, up: .9, c: 'violet', c2: 'teal' }); });
        on(2.2, function () { rocket('palm', { off: -.25, size: 1.1, up: 1 }); }); on(2.7, function () { rocket('crossette', { off: .35, size: 1.1, up: 1, c: 'teal', c2: 'pink' }); });
        on(4.4, function () { rocket('year', { off: 0, up: 1.1, whistle: true }); }); on(8.6, function () { rocket('willow', { off: -.62, size: 1.2, up: 1.1 }); }); on(9.1, function () { rocket('willow', { off: .62, size: 1.2, up: 1.1 }); }); on(9.7, function () { rocket('crown', { off: 0, size: 1.3, up: 1.2, c: 'pink' }); });
        return REDUCED ? 17 : 14.5;
      },
      quiet: function () { var n = REDUCED ? 2 : 3, t = .2, i; for (i = 0; i < n; i++) { on(t, function () { rocket(pick(['willow', 'palm', 'ring', 'willow', 'peony', 'strobe']), { size: R(.95, 1.2) }); }); t += R(2.8, 4.4); } return t; },
      pairs: function () { var i, a = pick(['peony', 'chrysanthemum', 'ring', 'palm']), b = pick(['willow', 'strobe', 'crossette']); for (i = 0; i < 3; i++) (function (i) { var p = pick(PAIRS), w = [.3, .55, .8][i], s = i === 2 ? b : a; on(i * 1.9, function () { rocket(s, { off: -w, c: p[0], c2: p[1], up: 1.2, high: .6 }); }); on(i * 1.9 + .36, function () { rocket(s, { off: w, c: p[0], c2: p[1], up: 1.2, high: .6 }); }); })(i); return 8; },
      volley: function () { var n = 7, i, p = pick(PAIRS), k = pick(['peony', 'chrysanthemum', 'dragon']), d = rnd() < .5 ? -1 : 1; for (i = 0; i < n; i++) (function (i) { on(i * .38, function () { rocket(k, { off: d * (i / (n - 1) * 1.6 - .8), size: .82, c: p[i % 2], c2: p[1 - i % 2], up: 1.05, high: i % 2 ? .75 : .3 }); }); })(i); on(4.2, function () { rocket('crown', { off: 0, size: 1.2, c: p[0] }); }); return 9; },
      fans: function () { on(0, function () { fan({ side: -1, sweep: .09, c: 'silver' }); }); on(.9, function () { fan({ side: 1, sweep: .09, c: 'silver' }); }); on(2, function () { fan({ crack: 1, c: 'gold', n: 11 }); }); on(2.6, function () { rocket('crossette', { off: R(-.4, .4), size: 1.1 }); }); on(4.2, function () { rocket('crossette', { off: R(-.6, .6), size: 1 }); }); return 8; },
      jest: function () { var n = JEST[jest++ % JEST.length]; on(.2, function () { rocket(n, { off: R(-.15, .15), whistle: true }); }); on(5.4, function () { fan({ crack: 1, c: 'gold', n: 5 }); }); return 9.5; },
      lake: function () { if (!lakeInView()) return PASS.pairs(); on(0, fountains); on(2.4, function () { rocket('palm', { off: 0, size: 1.1 }); }); on(4.6, function () { rocket('willow', { off: R(-.3, .3), size: 1.15 }); }); return 10; },
      rest: function () { return R(3.5, 6); },
      finale: function () {
        if (REDUCED) { ['peony', 'chrysanthemum', 'ring', 'palm', 'peony', 'chrysanthemum'].forEach(function (k, i) { on(.4 + i * 1.5, function () { rocket(k, { off: [-.6, .5, 0, .7, -.4, .2][i], size: 1.05 }); }); }); on(10.4, function () { rocket('asterisk', { off: 0 }); }); [-.7, .7, 0].forEach(function (x, i) { on(15 + i * 1.4, function () { rocket(i > 1 ? 'crown' : 'willow', { off: x, size: 1.2, c: 'silver' }); }); }); return 23; }
        var i, seq = ['peony', 'chrysanthemum', 'peony', 'ring', 'chrysanthemum', 'dragon', 'peony', 'chrysanthemum', 'strobe', 'peony', 'crossette', 'chrysanthemum'];
        for (i = 0; i < 4; i++) (function (i) { on(i * .8, function () { fan({ side: i % 2 ? 1 : -1, sweep: .06, c: ['gold', 'pink', 'teal', 'silver'][i] }); }); })(i);
        seq.forEach(function (k, i) { on(1.6 + i * .44, function () { rocket(k, { off: [-.7, .5, -.2, .8, -.5, .2, .65, -.8, 0, .4, -.35, .1][i], size: .9 + .3 * (i / 12), up: 1.05, high: [.2, .8, .5][i % 3] }); }); });
        on(8.4, function () { rocket('asterisk', { off: -.55, unit: 6, up: 1 }); }); on(8.8, function () { rocket('asterisk', { off: 0, unit: 6, up: 1 }); }); on(9.2, function () { rocket('asterisk', { off: .55, unit: 6, up: 1 }); });
        for (i = 0; i < 6; i++) (function (i) { on(11.8 + i * .37, function () { rocket(i === 5 ? 'crown' : 'willow', { off: [-.85, .85, -.45, .45, -.05, .05][i], size: i > 3 ? 1.35 : 1.15, up: 1.2, c: 'silver' }); }); })(i);
        on(12.6, function () { fan({ side: -1, sweep: .05, c: 'gold', n: 11 }); }); on(13.2, function () { fan({ side: 1, sweep: .05, c: 'gold', n: 11 }); });
        return 22;
      }
    };
    // the fight is won: the whole sky, round and round, beyond both edges of the view. A new burst every .36 s or so, so the picture swells and does not blink
    PASS.city = function () {
      var K = ['chrysanthemum', 'peony', 'willow', 'chrysanthemum', 'ring', 'peony', 'crown', 'dragon', 'chrysanthemum', 'willow', 'peony', 'crossette'], n = REDUCED ? 12 : 30, gap = REDUCED ? .95 : .34, i;
      for (i = 0; i < 4; i++) (function (i) { on(i * .30, function () { fan({ side: i % 2 ? 1 : -1, sweep: .05, c: ['gold', 'pink', 'silver', 'teal'][i], n: 9 }); }); })(i);
      [-.45, .45, 0].forEach(function (x, i) { on(.05 + i * .36, function () { rocket(['peony', 'chrysanthemum', 'willow'][i], { off: x, size: [1.05, 1.05, 1.35][i], up: .85, high: [.45, .55, .85][i], c: ['pink', 'gold', 'silver'][i], c2: ['gold', 'pink', 'gold'][i] }); }); });
      for (i = 0; i < n; i++) (function (i) { var g = (i * .618034) % 1; on(1.5 + i * gap, function () { var p = pick(PAIRS); rocket(K[i % K.length], { off: (g * 2 - 1) * (i % 3 ? .9 : 1.35), size: i % 5 === 4 ? 1.4 : .95 + .2 * (i % 2), up: 1.05, high: [.25, .8, .5, .95][i % 4], far: i % 3 === 1 ? 125 : undefined, c: p[0], c2: p[1] }); }); })(i);
      return 1.5 + n * gap;
    };
    var fought = false, showing = false;
    self.show = function (yes) { if (!!yes !== showing) { cues.length = 0; nextAt = clock; plate = null; } showing = !!yes; };
    self.year = function (s) {
      var up = 1.1; plate = { from: clock + Math.max(up, s), to: clock + Math.max(up, s) + 3, yaw: null, half: 0, n: 0 };
      cue(plate.from - up, function () { var b = rocket('year', { off: 0, up: up, whistle: true }); if (b && plate) { plate.yaw = b.yaw; plate.half = SAY.year().w * b.unit / b.far; } });
    };
    self.from = function (x, z, kind) { if (SHELL[kind || 'peony']) rocket(kind || 'peony', { from: [x, z], size: .9, up: 1.1 }); };
    var ORDER = ['quiet', 'jest', 'volley', 'lake', 'rest', 'pairs', 'jest', 'fans', 'rest', 'quiet'], step = 0, nextAt = 0, nextFinale = 1e9, passing = '', tick = 0;
    function direct(live) {
      if (clock < nextAt) return; var thin = smooth(.4, .72, tick), len;
      if (!live) { cue(clock, function () { rocket(pick(['willow', 'palm', 'peony', 'chrysanthemum']), {}); }); nextAt = clock + R(3.5, 5.5); return; }
      if (thin >= 1) { nextAt = clock + 2; return; }
      if (thin > .15) { cue(clock, function () { rocket(pick(['willow', 'chrysanthemum', 'dragon', 'peony']), {}); }); nextAt = clock + 2 + 9 * thin * R(.7, 1.3); passing = 'thin'; return; }
      if (clock >= nextFinale) { passing = 'finale'; nextFinale = clock + 125; } else { passing = ORDER[step++ % ORDER.length]; if (REDUCED && (passing === 'volley' || passing === 'fans')) passing = 'quiet'; }
      len = PASS[passing](); nextAt = clock + len + (REDUCED ? 4 : passing === 'finale' ? 5 : R(.6, 1.6));
    }

    self.steps = [buildSparks, buildSmoke, buildNoiseA, buildNoiseB, function () { document.addEventListener('visibilitychange', onHide); }];
    var amb = [0, 0, 0];
    self.update = function (st) {
      if (!MESH || !SMESH) return; var now = st.t, dt = last < 0 ? 0 : clamp(now - last, 0, .1), i; last = now; if (ended) return;
      if (st.endgame) { gone += dt; U.uVis.value = Math.max(0, 1 - gone * 2.2); cues.length = 0; listen(false); light.k = 0; put(0); if (gone > .5) { ended = true; MESH.visible = SMESH.visible = false; } return; }
      if (st.quality !== undefined && st.quality !== asked) { asked = st.quality; self.quality(asked); }
      clock += dt; U.uT.value = clock; tick = st.dread; bad = smooth(.35, .7, st.dread); look(st.camera);
      listen(!!st.running && !document.hidden && !(ctx.musicWanted && !ctx.musicWanted()));
      if (clock > deadAt + .1 && at) { at = high = 0; GEO.instanceCount = 0; }            // an empty sky: start again from the front, so that a quiet night draws little
      if (st.running && !begun) { begun = true; cues.length = 0; nextFinale = clock + 120; if (st.dread < .4) { passing = 'opening'; nextAt = clock + PASS.opening(); } }
      while (cues.length && cues[0].t <= clock) cues.shift().f();
      if (st.fight) { if (!fought) { fought = true; cues.length = 0; nextAt = clock; } if (showing && clock >= nextAt) { passing = 'city'; nextAt = clock + PASS.city(); } } else direct(!!st.running && begun); flush();
      // the light: a leaky bucket, so that however many go off it breathes rather than flashes
      energy *= Math.exp(-dt * 1.5); var to = energy * energy > 1 ? 1 : energy * (.4 + .6 * energy); to = Math.min(1, to) * (1 - smooth(.55, .8, st.dread)); light.k += (to - light.k) * (1 - Math.exp(-dt / (to > light.k ? .2 : .8))); if (light.k < .002) light.k = 0;
      alight *= Math.exp(-dt * .33); i = 1 - (REDUCED ? .5 : .45) * smooth(1.5, 6.5, alight); U.uEase.value += (i - U.uEase.value) * (1 - Math.exp(-dt / (i < U.uEase.value ? .25 : 1)));      // many at once: the eye closes a little, as a camera's would, so that a finale is fuller and not brighter
      i = 1 - Math.exp(-dt * 5); light.color.r += (want.r - light.color.r) * i; light.color.g += (want.g - light.color.g) * i; light.color.b += (want.b - light.color.b) * i;
      for (i = 0; i < 4; i++) LP[i].w *= Math.exp(-dt * 1.7); if (scene.fog) SU.uAmb.value.set(scene.fog.color.r * .55, scene.fog.color.g * .6, scene.fog.color.b * .75);
      put(ctx.parts && ctx.parts.picture && !TOUCH ? 0 : light.k);
      var hold = clock < nextAt && (passing === 'opening' || passing === 'finale') ? 1 : 0; gaze += clamp(hold - gaze, -dt * .3, dt * .55); eased += clamp((st.running ? 1 : 0) - eased, -dt, dt * .7);
    };
    /* the flash on the town when there is no picture to do it: a little on the sky light, by way of the day's own colour (the host works the light out from that every frame) */
    function put(k) { var h = ctx.day && ctx.day.hemiSky; if (!h) return; k *= .1; var r = light.color.r * k, g = light.color.g * k, b = light.color.b * k; h.r += r - amb[0]; h.g += g - amb[1]; h.b += b - amb[2]; amb[0] = r; amb[1] = g; amb[2] = b; }
    self.lift = function (pitch) { if (ended || gone) return 0; return (REDUCED ? 2.6 : (3.1 + 1.4 * gaze + (view.small ? .8 : 0)) * (.35 + .65 * smooth(0, 1, eased))) * clamp(1.5 - pitch * 1.7, 0, 1) * (1 - smooth(.55, .78, tick)); };
    var asked = -1;
    self.quality = function (q) { DEN = [.42, .72, 1][clamp(q | 0, 0, TOUCH ? 1 : 2)] * (REDUCED ? .8 : 1); SMOKE = q > 0; if (SMESH) SMESH.visible = SMOKE && !ended; };
    self.quality(TOUCH ? 1 : 2);
    self.off = function () {
      hush(); put(0); document.removeEventListener('visibilitychange', onHide); cues.length = 0; ended = true; light.k = 0; [MESH, SMESH].forEach(function (m) { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }); if (SU.tM.value) SU.tM.value.dispose();
    };
    self._ = { year: YEAR, view: view, sky: sky, shells: Object.keys(SHELL), noise: NOISE, go: function (n) { cues.length = 0; passing = n; nextAt = clock + PASS[n]() + 1; }, burst: function (k, o) { rocket(k, o); }, hold: function (s) { cues.length = 0; nextAt = clock + s; }, stats: function () { var a = 0, i; for (i = 0; i < high; i++) if (buf[i * F + 3] <= clock && buf[i * F + 3] + buf[i * F + 7] > clock) a++; return { clock: clock, alive: a, high: high, wrapped: wrapped, passing: passing, shots: shots, year: YEAR, k: light.k, voices: ends.length, loud: loud, lift: self.lift(.34) }; } };
    return self;
  };
})();
