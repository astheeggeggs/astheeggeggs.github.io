/* people.js: the box people of the New Year's Day level. The game's own boxMan(), same measurements, in cloth, leather and glass.
 *
 *   var P = NYPeople(THREE, {});            THREE is the level's PRIVATE copy; the global one is never touched
 *   while (P.warm()) wait a tick;           optional: paints the textures in small steps (else the first person does it all at once)
 *   P.palmer(), P.reviewer(i) (0..8; 1 is Reviewer 2), P.npc(i) (0 postdoc, 1 research finance)
 *     -> person { group, head, info, lod, pose, stride, hand, fade, skel, soles }
 *   P.page(i), P.ball(), P.roll()           a flying sheet (mesh.flutter(t)), a crumpled ball, a rolled manuscript: cheap meshes, shared geometry
 *   P.dispose()                             frees every geometry, texture and material made here
 *
 *   group : feet at y = 0, faces +z, about 1.8 m tall. The caller moves and turns it.
 *   lod(camera, blurred)  once a frame, after the camera has moved. Meshes: layer 1 = detailed (camera), layer 2 = light (mirror and shadow).
 *   head  : for world.movers.  skel, soles : contact shadows as in the prototype's main.js.  hand(v) : world position of the right hand.
 *   fade(v) : 0 solid to 1 gone, by dither: for whoever stands between the lens and the author.
 *   info  : { name, tris, meshes, h (height factor), sit: { hands, top } } metres above the seat, for a car
 *
 *   pose(s), once a frame, s = { t, speed, walk | dist, look, act, k, ... }. Returns the k it used.
 *     t      seconds, steadily rising: all smoothing and blending comes from its steps. Blending between acts and speeds is done here.
 *     speed  0 stands, 1 walks, 2 runs, anything between.  P.speedFor(metresPerSecond) gives a natural one.
 *     dist   metres travelled so far (rising). EASIEST: the feet then never slide. Backwards = falling dist.
 *     walk   or give the stride phase yourself, in radians: walk += metres / person.stride(). At steady speeds stride() is
 *            P.STRIDE.walk or P.STRIDE.run metres per radian, times info.h.
 *     look   nothing, a yaw, { yaw, pitch }, or a world point { x, y, z }
 *     snap   true: no blending (the first frame, after a warp)
 *     act    with k its progress 0..1. Leave k out and the act runs on its own clock, P.DUR[act] seconds.
 *       over the legs, which go on walking or running underneath:
 *         'throw'  ball leaves the hand at k = P.AT.throw       'swat'  rolled manuscript lands at k = P.AT.swat
 *         'carry'  s.n = 0..5 reports in his arms               'flinch' a knock that does not fell him       'notice' sees somebody, points
 *       whole body:
 *         'jump'   in the air; k 0 take-off, 1 landing. The caller moves group.y.
 *         'hit'    knocked off his feet. The hop is drawn here; the caller slides the group 1.5 to 2.5 m along the ground (ease out).
 *                  s.dir = 1 on to his back (default, hit from the front), -1 on to his face; keep it for down and getup.
 *         'down'   flat out, any length of time                 'getup' bolt upright, then indignant from k = .6
 *         'sit'    s.steer -1..1 (1 = right). Seat surface at y = 0 of the group, legs straight out in front. s.offer 0..1: holds something out to the driver
 *         'cheer'  loops for as long as it is asked for. Straight after 'sit' he stays in his seat and only the arms go up
 *     armed  true: keeps the rolled manuscript in his hand between swats
 *
 * How: every person is one mesh, one joint per vertex, one material for the whole cast: a table of finishes (KIND) read by a number in each vertex, and two
 * texture arrays (weaves with their normals; prints and paper). So a person costs one draw in the camera, one in the mirror, one in the shadow. All the joints of
 * all the people are in one small texture (uB, a row each) sent once a frame: with a three.js skeleton each, twelve uploads would interrupt whichever pass came first. */
(function () {
'use strict';
window.NYPeople = function (THREE, opts) {
  opts = opts || {};
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, asin = Math.asin;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function bump(a, b, x) { return x <= a || x >= b ? 0 : sin((x - a) / (b - a) * PI); }
  function rngOf(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var HT = new Float32Array(4096); (function () { var r = rngOf(77); for (var i = 0; i < 4096; i++) HT[i] = r() * 2 - 1; })();
  function hsh(i, j, k) { return HT[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 5 & 4095]; }
  function noise(x, y, z) {                                        // value noise, -1..1
    var i = floor(x), j = floor(y), k = floor(z); x -= i; y -= j; z -= k; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
    return lerp(lerp(lerp(hsh(i, j, k), hsh(i + 1, j, k), x), lerp(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), x), y), lerp(lerp(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), x), lerp(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), x), y), z);
  }
  var trash = []; function keep(x) { trash.push(x); return x; }

  /* ================================================================ TEXTURES
   * uD, the weaves: normal x, normal y, thread brightness. uC, the prints: colour. */
  var S = 256, SC = 512;
  function tile(S, n, seed) {                                      // tileable value noise, -1..1
    var r = rngOf(seed), G = new Float32Array(n * n), o = new Float32Array(S * S), i, FX = new Float32Array(S), K0 = new Int32Array(S), K1 = new Int32Array(S); for (i = 0; i < G.length; i++) G[i] = r() * 2 - 1;
    for (i = 0; i < S; i++) { var f = i / S * n, k = f | 0; f -= k; FX[i] = f * f * (3 - 2 * f); K0[i] = k; K1[i] = (k + 1) % n; }
    for (var y = 0, q = 0; y < S; y++) { var a = K0[y] * n, b = K1[y] * n, fy = FX[y]; for (var x = 0; x < S; x++) { var g = FX[x], u = G[K0[x] + a], v = G[K0[x] + b]; u += (G[K1[x] + a] - u) * g; v += (G[K1[x] + b] - v) * g; o[q++] = u + (v - u) * fy; } }
    return o;
  }
  var nz = {}; function T(n) { return nz[n] || (nz[n] = tile(S, n, n + 3)); }
  var WEAVE = ['plain', 'tweed', 'twill', 'cotton', 'knit', 'linen', 'skin', 'hair', 'straw', 'stitch'], dData, cData;
  function weave(n) {                                              // one layer of uD
    var kind = WEAVE[n], H = new Float32Array(S * S), B = new Float32Array(S * S), i, j, q = 0, t32 = T(32), t64 = T(64), t16 = T(16), t128 = T(128), k = 0.9, r = rngOf(9), row = [], col = [], P = kind === 'knit' ? 16 : kind === 'cotton' || kind === 'linen' ? 4 : 8;
    for (i = 0; i < S; i++) { row.push(r() - 0.5); col.push(kind === 'hair' ? r() * 0.6 + 0.4 * sin(i * 0.9 + r()) : r() - 0.5); }
    for (j = 0; j < S; j++) for (i = 0; i < S; i++, q++) {
      var v = 0, b = 0.95;
      if (kind === 'skin') { v = -Math.pow(max(0, t64[q]), 2) * 1.6 + t128[q] * 0.4 + t16[q] * 0.6; b = 0.95 + t16[q] * 0.03 + t128[q] * 0.02; }
      else if (kind === 'hair') { var u = (i + T(6)[q] * 2.2 + S) % S, a = u | 0; v = lerp(col[a], col[(a + 1) % S], u - a) * 0.7; b = 0.8 + v * 0.34; }
      else if (kind === 'stitch') b = (i % 32) < 20 ? 1 : 0.22;
      else if (kind !== 'plain') {
        if (kind === 'twill') v = sin((i + j) / P * TAU) * 0.6 + 0.25 * sin((i - j) / P * TAU * 2);
        else if (kind === 'knit') { u = (i % P) / P; a = ((j + (u < 0.5 ? u : 1 - u) * P * 0.9) % P) / P; v = sin(a * PI) * 0.8 + abs(sin(u * TAU)) * 0.7 - 0.6; }
        else { v = ((i / P * 2 | 0) + (j / P * 2 | 0)) & 1 ? abs(sin(i / P * TAU)) : abs(sin(j / P * TAU)); if (P === 8) v += t64[q] * 0.6; }
        v += t32[q] * (kind === 'linen' ? 0.9 : 0.3); a = kind === 'tweed' ? 0.2 : kind === 'linen' ? 0.1 : 0.06; b = Math.pow(clamp(0.886 + v * a * 0.5 + t16[q] * 0.028 + t128[q] * a * 0.6 + (kind === 'linen' ? (row[j] + col[i]) * 0.13 : 0), 0, 1), 2.2);
      }
      H[q] = v; B[q] = b;
    }
    var o = n * S * S * 4; for (q = 0, j = 0; j < S; j++) { var up = ((j + S - 1) % S) * S, dn = ((j + 1) % S) * S; for (i = 0; i < S; i++, q++, o += 4) { a = (H[(i + 1) % S + j * S] - H[(i + S - 1) % S + j * S]) * k; b = (H[i + dn] - H[i + up]) * k; var l = 127 / sqrt(a * a + b * b + 1); dData[o] = 127.5 - a * l; dData[o + 1] = 127.5 - b * l; dData[o + 2] = clamp(B[q], 0, 1) * 255; dData[o + 3] = 255; } }
  }
  function css(c) { return '#' + ('00000' + (c >>> 0).toString(16)).slice(-6); }
  var SANS = 'Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  function say(x, s, X, Y, px, col, fam, wd) { x.fillStyle = col; x.textAlign = 'center'; x.font = 'bold ' + px + 'px ' + (fam || SANS); x.fillText(s, X, Y, wd || SC); }
  /* a holiday shirt for a statistician: fronds, hibiscus, and the odd bell curve */
  function shirt(o) { return function (x) {
    var r = rngOf(o.seed), N = SC; x.fillStyle = css(o.bg); x.fillRect(0, 0, N, N); x.lineCap = 'round';
    function put(n, md, R0, R1, f) { var pts = [], t = 0; while (pts.length < n && t++ < n * 40) { var X = r() * N, Y = r() * N; if (pts.some(function (p) { var a = abs(p[0] - X), b = abs(p[1] - Y); a = min(a, N - a); b = min(b, N - b); return a * a + b * b < md * md * N * N; })) continue; pts.push([X, Y]); var R = lerp(R0, R1, r()) * N, an = r() * TAU, w = r(); for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var cx = X + a * N, cy = Y + b * N; if (cx < -R * 1.6 || cy < -R * 1.6 || cx > N + R * 1.6 || cy > N + R * 1.6) continue; x.save(); x.translate(cx, cy); f(R, an, w); x.restore(); } } }
    put(13, 0.14, 0.16, 0.25, function (R, a, w) { x.rotate(a); x.strokeStyle = css(o.leaf[floor(w * o.leaf.length)]); x.lineWidth = R * 0.04; x.beginPath(); for (var q = 0; q <= 1; q += 0.07) { var px = q * R, py = -sin(q * 1.6) * R * 0.22, ln = R * 0.42 * sin(min(1, q + 0.18) * PI) + R * 0.05; [1, -1].forEach(function (s) { x.moveTo(px, py); x.quadraticCurveTo(px + ln * 0.35, py + s * ln * 0.5, px + ln * 0.8, py + s * ln * 0.85); }); } x.stroke(); });
    put(8, 0.23, 0.065, 0.09, function (R, a, w) { x.rotate(a); for (var p = 0; p < 5; p++) { x.rotate(TAU / 5); x.fillStyle = css(o.flower[floor(w * o.flower.length)]); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(R * 0.15, -R * 0.75, R * 0.95, -R * 0.75, R, -R * 0.08); x.bezierCurveTo(R * 1.02, R * 0.42, R * 0.42, R * 0.42, 0, 0); x.fill(); } x.fillStyle = css(o.eye); x.beginPath(); x.arc(0, 0, R * 0.24, 0, 7); x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(R * 0.1, -R * 0.1, R * 0.1, 0, 7); x.fill(); });
    if (o.bell) put(8, 0.24, 0.05, 0.062, function (R, a) { x.rotate((a / TAU - 0.5) * 0.9); x.strokeStyle = css(o.bell); x.lineWidth = R * 0.07; x.beginPath(); for (var q = -1; q <= 1.001; q += 0.1) x.lineTo(q * R, -Math.exp(-q * q * 6) * R); x.moveTo(-R, R * 0.05); x.lineTo(R, R * 0.05); x.stroke(); });
  }; }
  function form(k) { return function (x) {                          // a referee's report, marked up in red
    var r = rngOf(6 + k), N = SC, i, p, RED = '#c41e2c'; x.fillStyle = '#efeadd'; x.fillRect(0, 0, N, N); say(x, k ? 'REFEREE REPORT' : 'REVIEWER COMMENTS', N / 2, 56, 38, '#1b1b22', SERIF, 432); say(x, k ? 'Recommendation: REJECT' : 'Major revision (again)', N / 2, 96, 28, '#a3202c', SERIF);
    for (i = 0; i < 17; i++) { var y = 126 + i * 22, w = (300 + r() * 130) * (i % 6 === 5 ? 0.45 : 1); x.fillStyle = 'rgba(30,30,40,.62)'; for (p = 0; p < w;) { var q = 14 + r() * 40; x.fillRect(40 + p, y, q, 8); p += q + 9; } if (r() < 0.35) { x.strokeStyle = RED; x.lineWidth = 6; x.beginPath(); for (p = 0; p <= w; p += 20) x.lineTo(40 + p, y + 4 + (r() - 0.5) * 7); x.stroke(); } }
    x.strokeStyle = RED; x.lineWidth = 8; x.beginPath(); x.ellipse(300, 300, 120, 54, -0.1, 0, TAU); x.stroke(); say(x, k ? 'n = ?' : 'WHY?', 370, 440, 78, RED, '"Comic Sans MS", "Chalkboard SE", cursive');
  }; }
  function bell(x, X, Y, w, h, col, tail) { x.strokeStyle = col; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; function y(q) { return Y - Math.exp(-q * q * 5) * h; } x.fillStyle = tail; x.beginPath(); x.moveTo(X + 0.36 * w, Y); for (var q = 0.36; q <= 1.01; q += 0.08) x.lineTo(X + q * w, y(q)); x.lineTo(X + w, Y); x.fill(); x.beginPath(); for (q = -1; q <= 1.01; q += 0.1) x.lineTo(X + q * w, y(q)); x.moveTo(X - w, Y); x.lineTo(X + w, Y); x.stroke(); }
  var SHIRTS = {
    palmer: { seed: 21, bg: 0x1f6f78, leaf: [0x2f9486, 0x0f4a58, 0x57b39a], flower: [0xff7f6a, 0xffb28a, 0xf7ead2], eye: 0xa8283e, bell: 0xf7ead2 }, sunset: { seed: 5, bg: 0xe8764e, leaf: [0xb8443e, 0xf6a45c], flower: [0xfbe3b8, 0xf4c04e], eye: 0xa82a3a },
    pink: { seed: 11, bg: 0xf2b8bf, leaf: [0x6aa58c, 0x3f8276], flower: [0xffffff, 0xd9486a], eye: 0xd9486a }, lemon: { seed: 14, bg: 0xf2dfa0, leaf: [0x5f9a68, 0x8fbf7a], flower: [0xe86a4a, 0xf4a03e], eye: 0x7a1f2a }
  };
  var PRINT = {
    palmer: shirt(SHIRTS.palmer), sunset: shirt(SHIRTS.sunset), pink: shirt(SHIRTS.pink), lemon: shirt(SHIRTS.lemon), rev: form(0), rev2: form(1),
    stripe: function (x) { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, SC, SC); x.fillStyle = '#3a5a8a'; for (var i = 0; i < 16; i++) x.fillRect(i * 32, 0, 13, SC); },
    badge: function (x) { for (var i = 0; i < 15; i++) { var X = i % 3 * 170, Y = floor(i / 3) * 102, c = i === 9 ? '#1f6f78' : i === 10 ? '#2f5a34' : '#a3202c'; x.fillStyle = '#f8f6f0'; x.fillRect(X, Y, 170, 102); x.fillStyle = c; x.fillRect(X, Y, 170, 28); say(x, 'VICE-CHANCELLOR CITY', X + 85, Y + 19, 13, '#fff', SANS, 156); if (i < 9) { say(x, 'REVIEWER', X + 62, Y + 74, 21, '#1b1b22', SANS, 106); say(x, String(i + 1), X + 143, Y + 90, 62, '#1b1b22'); } else say(x, i === 9 ? 'POSTDOC' : 'FINANCE', X + 85, Y + 74, 27, '#1b1b22', SANS, 156); } },
    misc: function (x) {                                           // four quarters: the note on his back, the conference bag, two stamps
      x.fillStyle = '#fbf6e6'; x.fillRect(0, 0, 256, 256); say(x, 'REVISE', 128, 112, 74, '#c0182a', SANS, 236); say(x, 'ME', 128, 214, 108, '#c0182a', SANS, 236);
      x.fillStyle = '#ead9b4'; x.fillRect(256, 0, 256, 256); bell(x, 384, 138, 96, 108, '#7a3f8c', '#e0566a'); say(x, 'n = 1', 384, 226, 84, '#3a2a4a', SANS, 226);
      [['REJECT', '#b3141f'], ['MAJOR', '#8a4a10']].forEach(function (l, i) { x.fillStyle = '#f3ecdc'; x.fillRect(i * 256, 256, 256, 256); x.strokeStyle = l[1]; x.lineWidth = 10; x.strokeRect(i * 256 + 12, 268, 232, 232); say(x, l[0], i * 256 + 128, i ? 372 : 420, i ? 84 : 104, l[1], SANS, 208); if (i) say(x, 'REVISION', 384, 464, 84, l[1], SANS, 208); });
    },
    glass: function (x) { var g = x.createLinearGradient(40, 0, 472, SC); [[0, '#000'], [0.24, '#0c0610'], [0.27, '#b4604a'], [0.4, '#7a3560'], [0.42, '#07040a'], [0.5, '#07040a'], [0.52, '#48305c'], [0.56, '#2a2446'], [0.58, '#000'], [1, '#000']].forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, SC, SC); }
  }, PN = Object.keys(PRINT), cx2;
  function print(n) {
    if (!cx2) { var c = document.createElement('canvas'); c.width = c.height = SC; cx2 = c.getContext('2d', { willReadFrequently: true }); }
    cx2.save(); cx2.clearRect(0, 0, SC, SC); PRINT[PN[n]](cx2); cx2.restore(); var d = cx2.getImageData(0, 0, SC, SC).data, w = SC * 4, o = n * SC * w; for (var j = 0; j < SC; j++) cData.set(d.subarray((SC - 1 - j) * w, (SC - j) * w), o + j * w);
  }
  var jobs = null, mat = null, matP = null, prox = null, deep = null;
  function plan() {
    dData = new Uint8Array(S * S * 4 * WEAVE.length); cData = new Uint8Array(SC * SC * 4 * PN.length); jobs = [];
    WEAVE.forEach(function (k, i) { jobs.push(function () { weave(i); }); }); PN.forEach(function (k, i) { jobs.push(function () { print(i); }); }); jobs.push(finish);
  }
  function warm() { if (mat) return false; if (!jobs) plan(); jobs.shift()(); return !mat; }
  function arr(d, s, n, srgb) { var t = keep(new THREE.DataArrayTexture(d, s, s, n)); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = function () { t.image.data = null; t.onUpdate = null; }; return t; }

  /* ================================================================ THE ONE MATERIAL
   * KIND: roughness, metal, bump, rim light | weave repeats per unit, weave, wrap (0 cloth, 1 skin, 2 hair), fill light */
  var KIND = {
    tweed: [0.86, 0, 0.5, 0.16, 7, 'tweed', 0, 1], twill: [0.86, 0, 0.5, 0.16, 7, 'twill', 0, 1], cotton: [0.86, 0, 0.5, 0.16, 7, 'cotton', 0, 1], knit: [0.86, 0, 0.5, 0.16, 7, 'knit', 0, 1], linen: [0.86, 0, 0.5, 0.16, 7, 'linen', 0, 1],
    satin: [0.38, 0, 0.3, 0.16, 7, 'cotton', 0, 1], print: [0.74, 0, 0.5, 0.16, 6, 'cotton', 0, 1], plain: [0.62, 0, 0, 0.12, 1, 'plain', 0, 1], skin: [0.52, 0, 0.3, 0.17, 4, 'skin', 1, 1], hair: [0.48, 0, 0.6, 0.05, 1, 'hair', 2, 0.9],
    gloss: [0.16, 0, 0, 0, 1, 'plain', 0, 0], glass: [0.05, 0.6, 0, 0, 1, 'plain', 0, -1], shades: [0.06, 0.35, 0, 0, 1, 'plain', 0, 0], metal: [0.22, 1, 0, 0, 1, 'plain', 0, 0], straw: [0.8, 0, 0.8, 0.1, 3.4, 'straw', 0, 1], leather: [0.34, 0, 0.4, 0, 4, 'skin', 0, 0.3], paper: [0.8, 0, 0, 0.1, 1, 'plain', 0, 0.6], stitch: [0.7, 0, 0, 0.1, 4, 'stitch', 0, 1]
  }, KN = Object.keys(KIND), GREY = { tweed: 0.72, twill: 0.74, cotton: 0.74, knit: 0.74, linen: 0.74, satin: 0.74, hair: 0.8, straw: 0.72, leather: 0.95 };
  function vec(f) { return KN.map(function (k) { return 'vec4(' + f(KIND[k]).map(function (v) { return Number(v).toFixed(3); }).join(',') + ')'; }).join(','); }
  var ROWS = 32, bData = null, bTex = null, slot = 0, uB = { value: null };
  function joints(s) {                                             // each vertex goes with its joint: aK = finish, print, joint, person's row
    var m = 'int c_=int(aK.z+.5)*4,r_=int(aK.w+.5);mat4 bM=mat4(texelFetch(uB,ivec2(c_,r_),0),texelFetch(uB,ivec2(c_+1,r_),0),texelFetch(uB,ivec2(c_+2,r_),0),texelFetch(uB,ivec2(c_+3,r_),0));', n = s.vertexShader.indexOf('#include <beginnormal_vertex>') >= 0 && s.vertexShader.indexOf('USE_DISPLACEMENTMAP') < 0;
    s.uniforms.uB = uB; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK;uniform highp sampler2D uB;').replace('#include <begin_vertex>', (n ? '' : m) + 'vec3 transformed=(bM*vec4(position,1.)).xyz;'); if (n) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', m + 'vec3 objectNormal=(bM*vec4(normal,0.)).xyz;');
  }
  function finish() {
    var uD = { value: arr(dData, S, WEAVE.length) }, uC = { value: arr(cData, SC, PN.length, true) }; bData = new Float32Array(ROWS * BONES.length * 16); bTex = uB.value = keep(new THREE.DataTexture(bData, BONES.length * 4, ROWS, THREE.RGBAFormat, THREE.FloatType)); dData = cData = cx2 = null; nz = {};
    function make(key, walks) {
      var m = keep(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.1 }));
      m.onBeforeCompile = function (s) {
        s.uniforms.uD = uD; s.uniforms.uC = uC; if (walks) joints(s); else s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK;');
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vF;flat varying vec4 vA;flat varying vec4 vB;varying vec2 vU;varying float vL;const vec4 KA[' + KN.length + ']=vec4[' + KN.length + '](' + vec(function (k) { return k.slice(0, 4); }) + ');const vec4 KB[' + KN.length + ']=vec4[' + KN.length + '](' + vec(function (k) { return [k[4], WEAVE.indexOf(k[5]), k[6], k[7]]; }) + ');').replace('#include <uv_vertex>', 'int k_=int(aK.x+.5);vA=KA[k_];vB=KB[k_];vU=uv;vL=aK.y;vF=' + (walks ? 'texelFetch(uB,ivec2(0,int(aK.w+.5)),0).w' : '0.') + ';');
        var CH = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float ndl_=dot(geometryNormal,directLight.direction);vec3 irradiance=dotNL*directLight.color;vec3 soft_=wrap_.x>0.?directLight.color*pow(clamp((ndl_+wrap_)/(1.+wrap_),0.,1.),vec3(1.,1.12,1.18)):irradiance;').replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += soft_ *');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2DArray uD,uC;flat varying float vF;flat varying vec4 vA;flat varying vec4 vB;varying vec2 vU;varying float vL;vec3 wrap_=vec3(0.);')
          .replace('#include <lights_physical_pars_fragment>', CH)
          /* somebody in the way is seen through: a share of his pixels is left out, others each frame, and the temporal smoothing makes glass of it */
          .replace('#include <map_fragment>', 'if(vF>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*floor(vF),vec2(.06711056,.00583715))))<fract(vF))discard;vec3 de_=texture(uD,vec3(vU*vB.x,vB.y)).rgb,co_=texture(uC,vec3(vU,max(vL-1.,0.)),-.6).rgb;diffuseColor.rgb*=de_.b;if(vL>.5&&vB.w>-.5)diffuseColor.rgb*=co_;if(vB.z>.5)wrap_=vB.z>1.5?vec3(.45,.38,.30):vec3(.10,.05,.03);')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vA.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vA.y;')
          .replace('#include <normal_fragment_maps>', '{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 a_=cross(q1,normal),b_=cross(normal,q0),t_=a_*s0.x+b_*s1.x,u_=a_*s0.y+b_*s1.y;float d_=max(dot(t_,t_),dot(u_,u_));if(d_>0.&&vA.z>0.){d_=inversesqrt(d_);vec2 n_=(de_.rg*2.-1.)*vA.z;normal=normalize(normal+t_*d_*n_.x+u_*d_*n_.y);}}')
          .replace('#include <emissivemap_fragment>', 'if(vB.w<-.5)totalEmissiveRadiance+=co_*.55;')
          /* the sun is behind most of these people. A photographer would let it catch their edges and bounce a little light back from the front: a rim, and a weak fill from above the camera */
          .replace('#include <opaque_fragment>', '{vec3 vv_=normalize(vViewPosition);vec3 tint_=mix(vec3(.35),diffuseColor.rgb,.6);\n#if NUM_DIR_LIGHTS > 0\noutgoingLight+=directionalLights[0].color*tint_*vA.w*pow(1.-saturate(dot(normal,vv_)),3.)*saturate(dot(normal,directionalLights[0].direction)+.45);\n#endif\noutgoingLight+=diffuseColor.rgb*vec3(.40,.33,.32)*max(vB.w,0.)*saturate(dot(normal,vec3(-.452,.452,.769)));}\n#include <opaque_fragment>');
      };
      m.customProgramCacheKey = function () { return 'ny' + key; }; m.name = key; return m;
    }
    mat = make('people', true); matP = make('paper'); prox = keep(new THREE.MeshLambertMaterial({ vertexColors: true })); prox.shadowSide = THREE.DoubleSide; deep = keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); [prox, deep].forEach(function (m, i) { m.onBeforeCompile = joints; m.customProgramCacheKey = function () { return 'nyprox' + i; }; });
  }

  /* ================================================================ BOXES
   * quest.js measures: body .9 x 1.1 x .5 at 1.35, head .8 cube at 2.35, arms .26 x 1 x .26 at +-.6, legs .34 x .9 x .34 at +-.22, hair to 2.84.
   * Everything is built in those units, in the standing position, and scaled by BS so that the top of the hair is 1.8.
   * BONES: name, parent, joint. A box is drawn at three levels: rounded and soft, rounded, plain; and once more, a touch smaller, for mirror and shadow. */
  var BS = 1.8 / 2.84, BONES = [['root', -1, 0, 0.85, 0], ['body', 0, 0, 0.95, 0], ['head', 1, 0, 1.93, 0], ['la', 1, -0.6, 1.85, 0], ['ra', 1, 0.6, 1.85, 0], ['ll', 0, -0.22, 0.85, 0], ['rl', 0, 0.22, 0.85, 0], ['lid', 2, 0, 2.77, 0], ['specs', 2, 0, 2.36, 0.4], ['brow', 2, 0, 2.52, 0.46], ['bag', 1, 0.05, 1.32, -0.26], ['tail', 1, 0, 1.9, -0.27], ['held', 4, 0.6, 0.94, 0.04], ['pile', 1, 0, 1.12, 0.62]], BI = {};
  BONES.forEach(function (b, i) { BI[b[0]] = i; });
  var CAP = 60000, vP = new Float32Array(CAP * 3), vN = new Float32Array(CAP * 3), vC = new Float32Array(CAP * 3), vU = new Float32Array(CAP * 2), vK = new Uint8Array(CAP * 4), nV = 0, IX, PX, M4 = new THREE.Matrix4(), EU = new THREE.Euler(), COL = new THREE.Color(), COL2 = new THREE.Color();
  var fo = [0, 0, 0], fa = [0, 0, 0], fb = [0, 0, 0];
  /* what stands next to what: soft contact shade under the chin, between the legs, inside the arms, at the ankles */
  function shadeAt(l, x, y, z, nx, ny) {
    var v = 1; if (l === 1) { if (y > 1.7) v *= 1 - 0.5 * ss(1.72, 1.92, y) * ss(-0.3, 0.9, ny + 0.4); if (abs(nx) > 0.6) v *= 0.5 + 0.5 * ss(1.1, 0.75, y); if (ny < -0.5) v *= 0.45; }
    else if (l === 2) { if (ny < -0.5) v *= 0.62; v *= 1 - 0.14 * ss(2.08, 1.94, y); } else if (l === 3 || l === 4) { if (x * nx < 0) v *= 0.52; } else if (l === 5 || l === 6) { if (x * nx < 0) v *= 0.45; v *= 0.62 + 0.38 * ss(0.92, 0.7, y); } return v;
  }
  function vert(l, k, pr, x, y, z, nx, ny, nz, u, v, tint) {
    var i = nV * 3, a = shadeAt(l, x, y, z, nx, ny), w = k === 8 ? Math.pow(a, 0.84) : a; vP[i] = x; vP[i + 1] = y; vP[i + 2] = z; vN[i] = nx; vN[i + 1] = ny; vN[i + 2] = nz; vC[i] = COL.r * w; vC[i + 1] = COL.g * a; vC[i + 2] = COL.b * a; if (tint) tint(x, y, z, vC, i); vU[nV * 2] = u; vU[nV * 2 + 1] = v; i = nV * 4; vK[i] = k; vK[i + 1] = pr; vK[i + 2] = l; vK[i + 3] = 255; return nV++;
  }
  var AX = [[2, 0, 1], [0, 2, 1], [1, 0, 2]];
  function shell(l, k, pr, w, h, d, r, n, o, out, rot, X, Y, Z, us) {
    var E = [w / 2, h / 2, d / 2], e = M4.elements, f = o.f, a, s, i, j, p = [0, 0, 0], q = [0, 0, 0]; r = min(r, E[0] * 0.98, E[1] * 0.98, E[2] * 0.98);
    function ticks(H, m) { if (!n) return m > 1 && f ? [-H, 0, H] : [-H, H]; var t = [], i; for (i = 0; i <= n; i++) t.push(-H + r - r * cos(i / n * PI / 2)); for (i = 1; i < m; i++) t.push(lerp(-H + r, H - r, i / m)); for (i = 0; i <= n; i++) t.push(H - r + r * sin(i / n * PI / 2)); return t; }
    for (a = 0; a < 3; a++) for (s = 1; s > -2; s -= 2) {
      var A = AX[a], gu = ticks(E[A[1]], n > 0 && us ? o.mu || 1 : n ? 1 : o.mu), gv = ticks(E[A[2]], n > 0 && us ? o.mv || 1 : n ? 1 : o.mv), nu = gu.length, b = nV, flip = (s > 0) !== (a === 0);
      for (j = 0; j < gv.length; j++) for (i = 0; i < nu; i++) {
        p[A[0]] = s * E[A[0]]; p[A[1]] = gu[i]; p[A[2]] = gv[j]; var nx = 0, ny = 0, nz = 0, L, x, y, z;
        if (n) { q[0] = clamp(p[0], -E[0] + r, E[0] - r); q[1] = clamp(p[1], -E[1] + r, E[1] - r); q[2] = clamp(p[2], -E[2] + r, E[2] - r); nx = p[0] - q[0]; ny = p[1] - q[1]; nz = p[2] - q[2]; L = r / sqrt(nx * nx + ny * ny + nz * nz); nx *= L; ny *= L; nz *= L; x = q[0] + nx; y = q[1] + ny; z = q[2] + nz; nx /= r; ny /= r; nz /= r; }
        else { x = p[0]; y = p[1]; z = p[2]; if (!a) nz = s; else if (a === 1) nx = s; else ny = s; }
        if (f) {                                                   // bent boxes: the normal follows the bend, from two small steps along the surface
          var tx, ty, tz, H = 0.004; if (abs(ny) < 0.9) { tx = nz; ty = 0; tz = -nx; } else { tx = 0; ty = -nz; tz = ny; } L = 1 / sqrt(tx * tx + ty * ty + tz * tz); tx *= L; ty *= L; tz *= L; var bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
          f(x, y, z, fo); f(x + tx * H, y + ty * H, z + tz * H, fa); f(x + bx * H, y + by * H, z + bz * H, fb); x = fo[0]; y = fo[1]; z = fo[2]; tx = fa[0] - x; ty = fa[1] - y; tz = fa[2] - z; bx = fb[0] - x; by = fb[1] - y; bz = fb[2] - z; nx = ty * bz - tz * by; ny = tz * bx - tx * bz; nz = tx * by - ty * bx; L = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= L; ny *= L; nz *= L;
        }
        if (rot) { var x0 = x, y0 = y, n0 = nx, n1 = ny; x = e[0] * x0 + e[4] * y0 + e[8] * z; y = e[1] * x0 + e[5] * y0 + e[9] * z; z = e[2] * x0 + e[6] * y0 + e[10] * z; nx = e[0] * n0 + e[4] * n1 + e[8] * nz; ny = e[1] * n0 + e[5] * n1 + e[9] * nz; nz = e[2] * n0 + e[6] * n1 + e[10] * nz; }
        var U = k === 11 ? 4 : pr ? 1.15 : 1, V = k === 11 ? 5 : U; vert(l, k, pr, x + X, y + Y, z + Z, nx, ny, nz, gu[i] * U + (k === 11 ? 0.5 : a === 1 ? 0.37 : 0), gv[j] * V + (k === 11 ? 0.5 : 0), o.tint);
      }
      for (j = 0; j < gv.length - 1; j++) for (i = 0; i < nu - 1; i++) { var c = b + i + j * nu; if (flip) out.push(c, c + nu, c + 1, c + 1, c + nu, c + nu + 1); else out.push(c, c + 1, c + nu, c + 1, c + nu + 1, c + nu); }
    }
  }
  var NO = {}, meanOf = {};
  function box(bone, kind, w, h, d, r, col, x, y, z, rx, ry, rz, o) {
    var l = BI[bone], pr = 0, big = max(w, h, d), rot = !!(rx || ry || rz), i; o = o || NO; if (kind.slice(0, 2) === 'p:') { pr = PN.indexOf(kind.slice(2)) + 1; kind = 'print'; } if (kind === 'glass') pr = PN.indexOf('glass') + 1; var k = KN.indexOf(kind);
    COL.set(col); if (rot) M4.makeRotationFromEuler(EU.set(rx || 0, ry || 0, rz || 0)); function go(n, out, us, sh) { sh = sh || 0; shell(l, k, pr, w - sh, h - sh, d - sh, r, n, o, out, rot, x, y, z, us); }
    go(big < 0.06 ? 0 : o.n || (big < 0.27 ? 1 : 2), IX[0], true); if (big >= 0.06 && !o.fine) go(big > 0.3 && min(w, h, d) > 0.1 ? 1 : 0, IX[1]); if (big < 0.16 || o.fine) return; var a = nV; go(0, IX[2]);
    /* mirror and shadow: smaller than the person, or he would shade himself; colours flattened */
    if (kind === 'glass' || kind === 'metal' || min(w, h, d) < 0.012) return; COL2.setScalar(GREY[kind] || 0.9); if (pr) { i = SHIRTS[PN[pr - 1]]; COL2.set(i ? i.bg : 0xb8bcc8); if (i) COL2.lerp(new THREE.Color(i.flower[0]), 0.25); } COL.multiply(COL2); a = nV; go(0, PX.i, false, min(kind === 'hair' ? 0.05 : 0.024, w / 3, h / 3, d / 3)); PX.r.push([a, nV]);
  }
  function quad(bone, pr, rect, w, h, x, y, z, rx, ry, rz, col, lv) {        // a printed sheet: rect in the print, from its top left
    var l = BI[bone], e = M4.makeRotationFromEuler(EU.set(rx || 0, ry || 0, rz || 0)).elements, b = nV, i; COL.set(col === undefined ? 0xffffff : col); rect = rect || [0, 0, 1, 1];
    for (i = 0; i < 4; i++) { var p = (i & 1 ? 0.5 : -0.5), q = (i & 2 ? 0.5 : -0.5); vert(l, KN.indexOf(pr ? 'paper' : 'plain'), pr ? PN.indexOf(pr) + 1 : 0, x + e[0] * p * w + e[4] * q * h, y + e[1] * p * w + e[5] * q * h, z + e[2] * p * w + e[6] * q * h, e[8], e[9], e[10], rect[0] + (p + 0.5) * rect[2], 1 - rect[1] - (0.5 - q) * rect[3]); }
    for (i = 0; i < (lv || 3); i++) IX[i].push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  function geo(a, b, idx, row) {                                        // vertices a..b as a geometry
    var g = keep(new THREE.BufferGeometry()), n = b - a, K = vK.slice(a * 4, b * 4), i; for (i = 0; i < n; i++) K[i * 4 + 3] = row || 0;
    g.setAttribute('position', new THREE.BufferAttribute(vP.slice(a * 3, b * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(vN.slice(a * 3, b * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(vC.slice(a * 3, b * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(vU.slice(a * 2, b * 2), 2)); g.setAttribute('aK', new THREE.BufferAttribute(K, 4));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return g;
  }
  function begin() { nV = 0; IX = [[], [], []]; PX = { i: [], r: [] }; }

  /* ================================================================ TAILORING */
  function dark(c, k) { return new THREE.Color(c).multiplyScalar(k).getHex(); }
  function pale(c, k) { return new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex(); }
  function dress(D) {
    var sf = D.fab || 'tweed', sc = D.suit, th = D.thread || pale(sc, 0.32), shc = D.shirt === undefined ? 0xf4f1ea : D.shirt, shf = D.shirtFab || 'cotton', LA = ['la', 'ra'], LL = ['ll', 'rl'];
    function sag(a, y0) { return function (x, y, z, o) { var k = noise(x * 3.1 + 7 + y0, y * 4.2, z * 3.3) * a; o[0] = x + k * (abs(x) > 0.05 ? 1 : 0.3); o[1] = y; o[2] = z + k; }; }
    function hem(l, x, y, w, d, col) { var c = D.stitched ? col : dark(col, 0.3), k = D.stitched ? 'stitch' : 'plain', o = { fine: 1 }; [1, -1].forEach(function (s) { box(l, k, w - 0.08, 0.008, 0.004, 0.002, c, x, y, s * d / 2, 0, 0, 0, o); box(l, k, 0.004, 0.008, d - 0.08, 0.002, c, x + s * w / 2, y, 0, 0, 0, 0, o); }); }
    // the trunk
    box('body', sf, 0.9, 1.1, 0.5, 0.045, sc, 0, 1.35, 0, 0, 0, 0, { mu: 5, mv: 6, f: sag(0.008, 1) }); hem('body', 0, 0.86, 0.905, 0.505, th);
    box('body', shf, 0.32, 1.0, 0.08, 0.018, shc, 0, 1.38, 0.27, 0, 0, 0, { mv: 3, f: sag(0.004, 3) }); box('body', shf, 0.46, 0.09, 0.4, 0.03, shc, 0, 1.925, 0.02);
    if (D.tie) { box('body', 'satin', 0.12, 0.7, 0.05, 0.016, D.tie, 0, 1.35, 0.33, 0, 0, 0, { mv: 6, f: function (x, y, z, o) { o[0] = x * (1 + 0.4 * (0.35 - y) - 0.1); o[1] = y + (y < -0.33 ? -0.035 * (1 - abs(x) / 0.07) : 0); o[2] = z + 0.006 * sin(y * 9); } }); box('body', 'satin', 0.13, 0.1, 0.07, 0.022, D.tie, 0, 1.735, 0.335); }
    else for (var b = 0; b < 4; b++) box('body', 'gloss', 0.036, 0.036, 0.012, 0.01, 0xf2ead8, 0, 1.76 - b * 0.22, 0.316);
    [-1, 1].forEach(function (s) {
      if (D.lapel !== false) { box('body', sf, 0.13, 0.62, 0.035, 0.014, pale(sc, 0.05), s * 0.222, 1.55, 0.262, 0, 0, s * 0.06, { mv: 4, f: function (x, y, z, o) { o[0] = x * (0.35 + 0.65 * clamp((y + 0.31) / 0.62, 0, 1)); o[1] = y; o[2] = z; } }); box('body', D.stitched ? 'stitch' : 'plain', 0.007, 0.56, 0.004, 0.002, D.stitched ? th : dark(th, 0.3), s * 0.24, 1.55, 0.281, 0, 0, s * -0.1, { fine: 1 }); }
      box('body', sf, 0.2, 0.055, 0.03, 0.011, sc, s * 0.3, 1.06, 0.256);
    });
    if (D.lapel !== false) [1.18, 0.98].forEach(function (y) { box('body', 'gloss', 0.034, 0.034, 0.014, 0.01, 0x2a1a12, 0.2, y, 0.262); }); if (D.square) box('body', 'satin', 0.12, 0.05, 0.02, 0.008, D.square, 0.33, 1.585, 0.262);
    // arms, cuffs, hands (inside the game's own block: the last part of it is hand)
    LA.forEach(function (l, k) {
      var s = k ? 1 : -1, sl = D.sleeve || 0.82, y0 = 1.9 - sl, i; box(l, sf, 0.26, sl, 0.26, 0.036, sc, s * 0.6, 1.9 - sl / 2, 0, 0, 0, 0, { mv: 5, f: sag(0.007, 5 + k * 3) }); hem(l, s * 0.6, y0 + 0.05, 0.266, 0.266, th);
      if (sl > 0.7) { box(l, shf, 0.232, 0.05, 0.232, 0.018, shc, s * 0.6, y0 - 0.012, 0); for (i = 0; i < 3; i++) box(l, 'gloss', 0.01, 0.026, 0.026, 0.004, 0x2a1a12, s * 0.733, y0 + 0.08 + i * 0.045, -0.05, 0, 0, 0, { fine: 1 }); }
      box(l, 'skin', 0.205, 1.02 - sl, 0.2, 0.045, D.skin, s * 0.6, 0.9 + (1.0 - sl) / 2 - 0.005, 0); box(l, 'skin', 0.06, 0.1, 0.07, 0.026, D.skin, s * 0.56, 0.985, 0.115); for (i = -1; i < 2; i++) box(l, 'plain', 0.208, 0.07, 0.007, 0.003, dark(D.skin, 0.5), s * 0.6, 0.962, i * 0.05, 0, 0, 0, { fine: 1 });
    });
    // legs and shoes (the bottom of the same block)
    LL.forEach(function (l, k) {
      var x = k ? 0.22 : -0.22, y0 = D.shorts ? 0.5 : 0.13, c = D.shoe || 0x2a1710; box(l, D.legFab || 'twill', 0.34, 0.9 - y0, 0.34, 0.034, D.legs || 0x454d62, x, (0.9 + y0) / 2, 0, 0, 0, 0, { mv: 4, f: sag(0.007, 11 + k * 3) }); hem(l, x, y0 + 0.05, 0.345, 0.345, D.legThread || 0x596178);
      if (D.shorts) { box(l, 'skin', 0.25, 0.3, 0.25, 0.05, D.skin, x, 0.4, 0); box(l, 'knit', 0.262, 0.22, 0.262, 0.045, D.sock || 0xf0ece2, x, 0.2, 0); }
      box(l, 'leather', 0.33, 0.13, 0.43, 0.05, c, x, 0.095, 0.045, 0, 0, 0, { mu: 2, mv: 3, f: function (x, y, z, o) { o[0] = x * (z > 0.1 ? 1 - (z - 0.1) * 0.5 : 1); o[1] = y * (z > 0 ? 1 - z * 0.7 : 1) - (z > 0 ? z * 0.04 : 0); o[2] = z; } }); box(l, 'plain', 0.336, 0.04, 0.44, 0.014, D.sole || 0x15100d, x, 0.02, 0.045); for (var i = 0; i < 3; i++) box(l, 'plain', 0.12, 0.014, 0.018, 0.006, D.lace || 0x120c0a, x, 0.152 - i * 0.009, 0.11 + i * 0.045, 0.25, 0, 0, { fine: 1 });
    });
    // the head: a warm cube with the blush of the game's big plain face
    box('head', 'skin', 0.8, 0.8, 0.8, 0.075, D.skin, 0, 2.35, 0, 0, 0, 0, { n: 3, mu: 6, mv: 6, tint: function (x, y, z, c, i) { if (z < 0.2) return; var a = (abs(x) - 0.25), k = 0.3 * Math.exp(-(a * a + (y - 2.17) * (y - 2.17)) / 0.012) + 0.12 * Math.exp(-(x * x + (y - 2.22) * (y - 2.22)) / 0.006); c[i + 1] *= 1 - k * 0.55; c[i + 2] *= 1 - k * 0.6; } });
    [-1, 1].forEach(function (s) { box('head', 'skin', 0.05, 0.16, 0.11, 0.022, D.skin, s * 0.415, 2.31, -0.02); }); box('head', 'skin', 0.1, 0.11, 0.07, 0.03, D.skin, 0, 2.24, 0.415);
    // hair: carved from one block. Without a hat the top comes off, which is how we know about Reviewer 2
    var hc = D.hair, lid = D.wig ? 'lid' : 'head'; function carve(x, y, z, o) { var g = noise(x * 9, y * 3, z * 2.6) * 0.012 + noise(x * 23, y * 2, z * 3) * 0.006; o[0] = x * (1 + g); o[1] = y + g * (0.9 + 0.7 * clamp(y * 7, -1, 1)); o[2] = z * (1 + g); }
    box(lid, 'hair', 0.88, 0.32, 0.88, 0.055, hc, 0, 2.68, 0, 0, 0, 0, { mu: 12, mv: 4, f: carve }); box(lid, 'hair', 0.91, 0.5, 0.25, 0.055, hc, 0, 2.45, -0.345, 0, 0, 0, { mu: 12, mv: 3, f: carve });
    if (D.fringe) for (var i = 0; i < 7; i++) box('head', 'hair', 0.118, 0.1 + (i * 37 % 5) * 0.016, 0.055, 0.02, hc, -0.36 + i * 0.12, 2.545 - (i * 37 % 5) * 0.006, 0.425, 0.08, 0, (i - 3) * 0.02);
    if (D.specs !== false) {
      var fc = D.frame || 0x17120f, ly = 2.36; [-0.19, 0.19].forEach(function (x) { var w = D.big ? 0.31 : 0.26, h = D.big ? 0.25 : 0.2, t = 0.03; box('specs', D.dark ? 'shades' : 'glass', w - 0.02, h - 0.02, 0.022, 0.009, D.dark || 0x5a6478, x, ly, 0.428, 0, 0, 0, { mu: 4, mv: 4, f: function (x, y, z, o) { o[0] = x; o[1] = y; o[2] = z + 0.02 * (1 - (x * x + y * y) / 0.03); } }); [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [-w / 2, 0, t, h], [w / 2, 0, t, h]].forEach(function (r) { box('specs', 'gloss', r[2], r[3], 0.055, 0.0125, fc, x + r[0], ly + r[1], 0.43); }); });
      box('specs', 'gloss', 0.14, 0.036, 0.05, 0.014, fc, 0, ly + 0.03, 0.432); [-1, 1].forEach(function (s) { box('specs', 'gloss', 0.1, 0.045, 0.035, 0.012, fc, s * 0.383, ly + 0.05, 0.436); box('specs', 'gloss', 0.03, 0.045, 0.52, 0.012, fc, s * 0.417, ly + 0.05, 0.2); });
    } else [-0.19, 0.19].forEach(function (x) { box('head', 'shades', 0.08, 0.095, 0.05, 0.024, 0x0c0a0c, x, 2.36, 0.405); });
    if (D.angry) [-0.19, 0.19].forEach(function (x, i) { box('brow', 'hair', 0.3, 0.07, 0.06, 0.02, D.browCol || 0x4a3224, x, D.big ? 2.535 : 2.512, 0.468, 0, 0, i ? 0.35 : -0.35, { mu: 3 }); });
    box('body', sf, 0.56, 0.12, 0.07, 0.028, pale(sc, 0.05), 0, 1.875, -0.235); if (D.fab !== 'knit') box('body', 'plain', 0.011, 0.4, 0.006, 0.002, dark(sc, 0.36), 0, 1.02, -0.254);
    if (D.extra) D.extra(sc);
    // the manuscript, rolled up, asleep in every right hand; and the reports, for whoever carries them
    if (!(D.hold && D.hold.ra)) { box('held', 'paper', 0.15, 0.15, 1.0, 0.07, 0xf6f1e2, 0.6, 0.94, 0.34); box('held', 'plain', 0.158, 0.158, 0.05, 0.072, 0xc0182a, 0.6, 0.94, 0.3); box('held', 'plain', 0.07, 0.07, 1.004, 0.034, 0x8a8272, 0.6, 0.94, 0.34, 0, 0, 0, { fine: 1 }); }
    if (D.piles) for (i = 0; i < 5; i++) { box('pile', 'paper', 0.6, 0.075, 0.44, 0.012, [0xf6f1e2, 0xe9e2cf][i % 2], (i * 37 % 5 - 2) * 0.012, 1.16 + i * 0.08, 0.62, 0, (i * 53 % 7 - 3) * 0.03, 0); if (i === 4) quad('pile', 'rev', null, 0.56, 0.4, 0, 1.521, 0.62, -PI / 2, 0, 0); else box('pile', 'plain', 0.61, 0.012, 0.05, 0.004, 0xc0182a, 0, 1.196 + i * 0.08, 0.7, 0, (i * 53 % 7 - 3) * 0.03, 0, { fine: 1 }); }
  }
  /* ---------------------------------------------------------------- trimmings */
  function badge(n, y, strap) { [-1, 1].forEach(function (s) { box('body', 'satin', 0.032, (1.885 - y - 0.06) / 0.964, 0.012, 0.005, strap, s * (0.02 + 0.135 * (1.885 - y)), (y + 1.945) / 2, 0.372, 0, 0, s * -0.27); }); box('body', 'gloss', 0.32, 0.2, 0.018, 0.008, 0xf2f0ea, 0, y, 0.384); quad('body', 'badge', [(n % 3) * 170 / SC, floor(n / 3) * 102 / SC, 170 / SC, 102 / SC], 0.3, 0.18, 0, y - 0.002, 0.3945); }
  function board(l, v) { var x = l === 'la' ? -0.48 : 0.48, rx = 0.5, c = cos(rx), s = sin(rx); function at(dy, dz) { return [x, 0.86 + dy * c - dz * s, 0.2 + dy * s + dz * c]; } var p = at(0, 0); box(l, 'gloss', 0.46, 0.022, 0.62, 0.009, 0x9a6a40, x, p[1], p[2], rx); p = at(0.0135, 0.015); quad(l, v ? 'rev2' : 'rev', null, 0.42, 0.55, x, p[1], p[2], rx - PI / 2, 0, 0); p = at(0.024, -0.28); box(l, 'metal', 0.2, 0.03, 0.05, 0.01, 0xd8d8dc, x, p[1], p[2], rx); p = at(-0.0135, 0); quad(l, 'misc', [v ? 0.5 : 0, 0.5, 0.5, 0.5], 0.4, 0.3, x, p[1], p[2], rx + PI / 2, 0, v ? 0.05 : -0.06); }
  function pen(l) { var x = l === 'la' ? -0.6 : 0.6; box(l, 'gloss', 0.05, 0.46, 0.05, 0.016, 0xd4141f, x, 0.86, 0.15, 0.95, 0, 0.2); box(l, 'metal', 0.02, 0.06, 0.02, 0.008, 0xe0e0e0, x + 0.05, 0.705, -0.06, 0.95, 0, 0.2); }
  function hat(kind, col, band) {
    if (kind === 'mortar') { box('lid', 'twill', 0.92, 0.2, 0.92, 0.04, 0x17171d, 0, 2.8, 0); box('lid', 'twill', 1.36, 0.045, 1.36, 0.016, 0x19191f, 0, 2.92, 0, -0.05, 0.2, 0.03); box('lid', 'satin', 0.07, 0.03, 0.07, 0.012, 0xc9a24a, 0, 2.955, 0); box('lid', 'satin', 0.022, 0.022, 0.62, 0.008, 0xc9a24a, 0.27, 2.955, 0.22, 0.05, 0.95, 0); box('lid', 'satin', 0.024, 0.2, 0.024, 0.008, 0xc9a24a, 0.53, 2.84, 0.4); box('lid', 'satin', 0.075, 0.2, 0.075, 0.018, 0xc9a24a, 0.53, 2.68, 0.4); return; }
    var bk = kind === 'bucket', br = kind === 'sun' ? 1.75 : bk ? 1.16 : 1.42, f = bk ? 'twill' : 'straw', w = bk ? 0.9 : 0.86; box('lid', f, w, 0.34, w, 0.06, col, 0, 2.94, 0, 0, 0, 0, { mu: 4, mv: 3, f: function (x, y, z, o) { o[0] = x * (1 - y * 0.12); o[1] = y + (kind === 'panama' && y > 0.1 ? -0.05 * Math.exp(-x * x / 0.012) : 0); o[2] = z * (1 - y * 0.12); } });
    box('lid', f, br, 0.045, br, 0.018, col, 0, 2.79, 0, 0, 0, 0, { mu: 6, mv: 6, f: function (x, y, z, o) { o[0] = x; o[1] = y - (bk ? 0.55 : kind === 'sun' ? 0.16 : -0.06) * max(0, max(abs(x), abs(z)) - 0.42); o[2] = z; } }); box('lid', bk ? 'twill' : 'satin', w + 0.03, 0.085, w + 0.03, 0.02, band, 0, 2.85, 0);
  }
  function beard(col) { function f(x, y, z, o) { var g = noise(x * 30, y * 5, z * 5) * 0.014; o[0] = x * (1 + g); o[1] = y + (y < 0 ? 0.03 * noise(x * 14, 1, z * 9) : 0); o[2] = z + g; } box('head', 'hair', 0.84, 0.25, 0.2, 0.045, col, 0, 2.03, 0.34, 0, 0, 0, { mu: 16, mv: 3, f: f }); [-1, 1].forEach(function (s) { box('head', 'hair', 0.07, 0.42, 0.24, 0.025, col, s * 0.4, 2.2, 0.16); }); box('head', 'hair', 0.38, 0.085, 0.075, 0.03, col, 0, 2.165, 0.43); }
  function tache(col) { [-1, 1].forEach(function (s) { box('head', 'hair', 0.2, 0.095, 0.075, 0.03, col, s * 0.098, 2.168, 0.425, 0, 0, s * -0.24, { mu: 6, mv: 2, f: function (x, y, z, o) { var k = clamp((s * x + 0.1) / 0.2, 0, 1); o[0] = x; o[1] = y * (1 - 0.62 * k * k); o[2] = z * (1 - 0.3 * k); } }); }); box('head', 'plain', 0.17, 0.018, 0.012, 0.005, 0x6a2c24, 0, 2.085, 0.402); }
  function gown(col, trim) {                                       // the back of it hangs on its own bone, and streams when he runs
    [-1, 1].forEach(function (s) { box('body', 'cotton', 0.2, 1.5, 0.045, 0.018, col, s * 0.36, 1.17, 0.285, 0, 0, 0, { mv: 6, mu: 2, f: function (x, y, z, o) { o[0] = x * (1.1 - y * 0.35) + s * (0.75 - y) * 0.04; o[1] = y; o[2] = z + (0.75 - y) * 0.05 + 0.014 * sin(x * 20 + y * 5); } }); box('body', 'satin', 0.085, 1.5, 0.05, 0.016, trim, s * 0.235, 1.17, 0.296, 0, 0, 0, { mv: 2, f: function (x, y, z, o) { o[0] = x + s * (0.75 - y) * 0.02; o[1] = y; o[2] = z + (0.75 - y) * 0.05; } }); });
    box('tail', 'cotton', 1.0, 1.5, 0.06, 0.02, col, 0, 1.17, -0.285, 0, 0, 0, { mu: 14, mv: 5, f: function (x, y, z, o) { o[0] = x * (1.12 - y * 0.16); o[1] = y; o[2] = z - (0.75 - y) * 0.13 + 0.02 * sin(x * 26 + y * 2); } });
    ['la', 'ra'].forEach(function (l, k) { var x = k ? 0.6 : -0.6; box(l, 'cotton', 0.36, 0.72, 0.4, 0.04, col, x, 1.52, 0, 0, 0, 0, { mu: 2, mv: 2, f: function (x, y, z, o) { o[0] = x * (1 - y * 0.35); o[1] = y; o[2] = z * (1.05 - y * 0.6); } }); box(l, 'satin', 0.415, 0.05, 0.5, 0.018, trim, x, 1.175, 0); });
  }
  function confetti(seed) { var r = rngOf(seed), cols = [0xff5aa0, 0xffc83a, 0x3ad0e0, 0xf4f4f4, 0x9a6aff]; for (var i = 0; i < 14; i++) { var h = i > 8; quad(h ? 'head' : 'body', null, null, 0.04, 0.04, (r() - 0.5) * 0.78, h ? 2.862 : 1.906, (r() - 0.5) * (h ? 0.7 : 0.4), -PI / 2, 0, r() * 3, cols[i % 5], 1); } }

  /* ================================================================ THE CAST
   * hold: an arm kept up, [x, z] in radians. gait: b bounce, l lean, a arm swing, w waddle, c stride length. Red is the gang's colour, but in nine shades of it, and two of them have not had the memo;
   * what they all wear is the red lanyard. */
  var SK = 0xf2c9a4, HOLD = { la: [-1.12, 0.16] }, HOLDR = { ra: [-1.12, -0.16] }, PEN = { ra: [-1.5, -0.1] }, LANY = 0xc0182a;
  function rev(o) { o.angry = true; o.hair = o.hair || 0x6a4230; o.skin = o.skin || SK; return o; }
  var PALMER = { name: 'Palmer', suit: 0x7d879c, tie: 0xc9a1c9, hair: 0xf8d988, skin: SK, legs: 0x4a5368, fab: 'tweed', stitched: 1, fringe: 1, piles: 1, sole: 0xe8dcc8, extra: function (sc) {
    confetti(5);
    // what the player looks at all level: a conference bag with a rolled poster in it, its strap, and a note somebody has taped to him
    var cv = 0xead9b4; box('bag', 'cotton', 0.62, 0.56, 0.17, 0.05, cv, 0.05, 0.98, -0.37, 0, 0, 0, { mu: 4, mv: 4, f: function (x, y, z, o) { o[0] = x * (1 - y * 0.12); o[1] = y + (y > 0.2 ? 0.02 * cos(x * 10) : 0); o[2] = z * (1.15 - y * 0.8); } }); quad('bag', 'misc', [0.5, 0, 0.5, 0.5], 0.5, 0.46, 0.05, 0.97, -0.4755, 0.09, PI, 0);
    [[-0.035, 1.38, 0.42, -0.836], [0.195, 1.38, 0.32, 0.492]].forEach(function (b) { box('bag', 'twill', 0.055, b[2], 0.02, 0.008, 0x7a3f8c, b[0], b[1], -0.27, 0, 0, b[3]); }); box('body', 'twill', 0.075, 0.5, 0.022, 0.009, 0x7a3f8c, 0.237, 1.705, -0.268, 0, 0, -0.52); box('body', 'twill', 0.075, 0.03, 0.56, 0.01, 0x7a3f8c, 0.355, 1.908, 0); box('body', 'twill', 0.075, 0.62, 0.022, 0.009, 0x7a3f8c, 0.355, 1.6, 0.262);
    box('bag', 'plain', 0.15, 1.3, 0.15, 0.07, 0x2aa6a0, -0.16, 1.42, -0.37, 0.02, 0, 0.3, { n: 2 }); box('bag', 'gloss', 0.17, 0.07, 0.17, 0.07, 0xff8a3a, -0.352, 2.04, -0.383, 0.02, 0, 0.3, { n: 2 }); box('bag', 'plain', 0.156, 0.2, 0.156, 0.072, 0xf6f1e2, -0.262, 1.75, -0.377, 0.02, 0, 0.3, { n: 2 });
    quad('body', 'misc', [0, 0, 0.5, 0.5], 0.4, 0.4, 0.22, 1.585, -0.303, -0.05, PI, -0.08); box('body', 'plain', 0.13, 0.05, 0.006, 0.002, 0xf0d890, 0.21, 1.785, -0.297, -0.05, 0, 0.1);
  } };
  var REV = [
    { name: 'the emeritus', suit: 0x741824, fab: 'tweed', hair: 0xe4e0d8, browCol: 0xd8d4cc, shirtFab: 'p:sunset', shirt: 0xffffff, shorts: 1, legs: 0xcdb891, legThread: 0x8a7a58, sock: 0xece6d6, frame: 0xc9a24a, hold: HOLD, gait: { l: -0.05, w: 1.6, c: 0.8 }, extra: function () { hat('panama', 0xead9b0, 0x1d2a4a); beard(0xf0ece4); board('la', 0); badge(0, 1.3, LANY); } },
    { name: 'Reviewer 2', suit: 0xc01a1c, fab: 'twill', tie: 0x14141a, square: 0xf4f1ea, wig: 1, hold: PEN, gait: { a: 0.7, w: 0.5, l: 0.03 }, extra: function () { tache(0x5a3e2c); pen('ra'); badge(1, 1.24, LANY); } },
    { name: 'the methodologist', suit: 0x5f8a72, fab: 'knit', hair: 0xb8b4ae, browCol: 0x8a847c, shirtFab: 'p:pink', shirt: 0xffffff, frame: 0x7a1f3a, legs: 0xd8d0c0, legThread: 0xf4f0e6, shoe: 0xa8683a, lapel: false, wig: 1, hold: HOLDR, gait: { w: 1.3 }, extra: function () { box('lid', 'hair', 0.34, 0.28, 0.34, 0.08, 0xb8b4ae, 0, 2.95, -0.16); board('ra', 1); badge(2, 1.3, LANY); } },
    { name: 'the statistical editor', suit: 0x2c2c3a, fab: 'cotton', hair: 0x38291f, browCol: 0x241a14, skin: 0x7a4a30, shirt: 0xe8a23a, shorts: 1, legs: 0xffffff, legFab: 'p:palmer', sock: 0x7a4a30, shoe: 0x2a2f3a, sole: 0xe8e6e0, lapel: false, gait: { b: 1.3 }, extra: function () { gown(0x2c2c3a, 0xb01c26); hat('mortar'); beard(0x38291f); badge(3, 1.32, LANY); } },
    { name: 'the generalist', suit: 0xe0705a, fab: 'knit', hair: 0x7a5a3a, skin: 0xeab08e, shirt: 0xf0e8d8, sleeve: 0.5, lapel: false, shorts: 1, legs: 0x3d4a66, shoe: 0xe4e0d6, sole: 0xf4f2ec, dark: 0x241a26, gait: { b: 1.5, w: 1.8 }, extra: function () { hat('bucket', 0xe2d2ac, 0xcbb88e); badge(4, 1.26, LANY); } },
    { name: 'the associate editor', suit: 0xeadcc0, fab: 'linen', hair: 0x38291f, browCol: 0x241a14, skin: 0x5e3622, shirt: 0xa31c2a, dark: 0x2a1420, frame: 0x3a2014, big: 1, legs: 0xe8dcc4, legFab: 'linen', legThread: 0xb8a884, shoe: 0xb8502e, square: 0xc0182a, wig: 1, hold: PEN, extra: function () { [-1, 1].forEach(function (s) { box('head', 'hair', 0.12, 0.95, 0.42, 0.04, 0x38291f, s * 0.45, 2.2, -0.16, 0, 0, 0, { mv: 3 }); }); box('head', 'hair', 0.86, 0.95, 0.12, 0.04, 0x38291f, 0, 2.2, -0.44, 0, 0, 0, { mu: 6 }); pen('ra'); badge(5, 1.28, LANY); } },
    { name: 'the theorist', suit: 0xa04a2a, fab: 'tweed', hair: 0xb0602e, shirtFab: 'p:stripe', shirt: 0xffffff, shorts: 1, legs: 0x7a6a4a, legThread: 0xb0a07a, sock: 0x8a2a2a, h: 1.05, wig: 1, hold: HOLD, square: 0xe8d8b0, gait: { c: 1.1, l: 0.06 }, extra: function () { [-1, 1].forEach(function (s) { box('body', 'satin', 0.17, 0.13, 0.05, 0.02, 0x2a5a4a, s * 0.1, 1.76, 0.34, 0, 0, 0, { mu: 2, f: function (x, y, z, o) { o[0] = x; o[1] = y * (0.55 + abs(x + s * 0.085) * 3.6); o[2] = z; } }); }); box('body', 'satin', 0.06, 0.07, 0.07, 0.02, 0x2a5a4a, 0, 1.76, 0.345); board('la', 1); badge(6, 1.26, LANY); } },
    { name: 'the ethics chair', suit: 0x5c1a34, fab: 'cotton', hair: 0x7a4228, browCol: 0x4a2c1c, shirtFab: 'p:lemon', shirt: 0xffffff, dark: 0x1c1822, big: 1, lapel: false, legs: 0xf0e8d8, legFab: 'linen', legThread: 0xc8bea4, shoe: 0xd0a878, hold: HOLDR, extra: function () { gown(0x5c1a34, 0xc9a24a); hat('sun', 0xead9b0, 0xb01c26); [-1, 1].forEach(function (s) { box('head', 'hair', 0.11, 0.62, 0.7, 0.04, 0x7a4228, s * 0.45, 2.32, -0.06, 0, 0, 0, { mv: 4 }); }); board('ra', 0); badge(7, 1.3, LANY); } },
    { name: 'the early-career reviewer', suit: 0xe2503a, fab: 'linen', hair: 0x3a2e26, browCol: 0x241a14, skin: 0xe0b084, shirt: 0xf4f1ea, frame: 0xb8b8c0, shoe: 0xe4e0d6, sole: 0xf6f4ee, lace: 0xf6f4ee, wig: 1, h: 0.96, gait: { b: 1.4, a: 1.2 }, extra: function () { badge(8, 1.26, LANY); } }
  ].map(rev);
  var NPC = [
    { name: 'the postdoc', suit: 0x1f6f78, fab: 'knit', hair: 0x5e3a24, skin: SK, specs: false, fringe: 1, tie: 0xf4f1ea, h: 0.95, lapel: false, extra: function () { [-1, 1].forEach(function (s) { box('body', 'twill', 0.1, 1.0, 0.05, 0.018, 0x2f3a34, s * 0.33, 1.4, 0.262); }); box('body', 'twill', 0.72, 0.95, 0.32, 0.09, 0x2f3a34, 0, 1.42, -0.42); box('body', 'twill', 0.52, 0.4, 0.12, 0.05, 0x3a4840, 0, 1.22, -0.62); badge(9, 1.2, 0xe8a23a); } },
    { name: 'research finance', suit: 0x2f5a34, fab: 'twill', hair: 0x2b2420, skin: 0xd8a578, specs: false, fringe: 1, tie: 0xc9a24a, hold: HOLDR, extra: function () { board('ra', 0); badge(10, 1.26, 0x17171c); } }
  ];

  /* ================================================================ WALKING, honestly
   * A leg is one stiff block with a flat sole, so a planted foot rolls: heel edge, flat, toe edge. Solving that roll for a steady ground speed gives the leg's angle at every
   * moment of the step, and the hips' height with it: planted feet neither slide nor sink. The other leg is drawn up into the jacket a little on its way forward.
   * m 0..1 how much gait, r 0..1 walk to run, c the person's stride. All lengths in boxMan units. */
  var LEN = 0.85, HEEL = 0.175, TOE = 0.265, R1 = Math.hypot(LEN, HEEL), F1 = Math.atan2(HEEL, LEN), R2 = Math.hypot(LEN, TOE), F2 = Math.atan2(TOE, LEN);
  function depth(a) { return a > 0 ? LEN * cos(a) + HEEL * sin(a) : LEN * cos(a) - TOE * sin(a); }
  function reach(A) { return 2 * LEN * sin(A) + (HEEL + TOE) * (1 - cos(A)); }
  function ampOf(m, r, c) { return m * lerp(0.5, 0.86, r) * c; }
  function dutyOf(r) { return lerp(0.5, 0.36, r); }
  function strideOf(m, r, c, h) { return reach(ampOf(max(0.3, m), r, c)) / dutyOf(r) / TAU * BS * h; }
  function planted(A, x) { var d = x * reach(A), s1 = LEN * sin(A) - HEEL * cos(A) + HEEL; return d < s1 ? asin(clamp((LEN * sin(A) - HEEL * cos(A) - d) / R1, -1, 1)) + F1 : asin(clamp((TOE - (d - s1)) / R2, -1, 1)) - F2; }
  var STRIDE = { walk: strideOf(1, 0, 1, 1), run: strideOf(1, 1, 1, 1) }, DUR = { jump: 0.75, 'throw': 0.42, swat: 0.46, hit: 0.65, down: 1.2, getup: 1.5, flinch: 0.4, notice: 0.8 }, AT = { 'throw': 0.45, swat: 0.42 };
  function speedFor(v) { v = abs(v); return v < 1.4 ? v / 1.4 : min(2, 1 + (v - 1.4) / 3.2); }

  /* ================================================================ ACTING: every act fills X, a table of joint values; the table is blended, then given to the bones
   * root y z (hips) X Y Z  q squash | body bX bY bZ | head hX hY hZ hy | arms aX aY aZ (left) eX eY eZ (right) | legs cX cZ cy (left) dX dZ dy (right)
   * lid tX tZ ty tz | specs sZ sy | brow wy | bag gX gZ | tail kX | H held, N pile, nX its tilt. LEGS are left alone when only the arms change their business. */
  var LEGS = ['y', 'z', 'X', 'Y', 'Z', 'q', 'cX', 'cZ', 'cy', 'dX', 'dZ', 'dy'], KEYS = LEGS.concat('bX bY bZ hX hY hZ hy aX aY aZ eX eY eZ tX tZ ty tz sZ sy wy gX gZ kX H N nX'.split(' ')), UPPER = { 'throw': 1, swat: 1, carry: 1, flinch: 1, notice: 1, '': 1 }, BLEND = { hit: 0.06, down: 0.12, getup: 0.08, jump: 0.09, 'throw': 0.06, swat: 0.06, flinch: 0.05, notice: 0.08, sit: 0.3, cheer: 0.18, carry: 0.2, '': 0.17 };
  var LIE = PI / 2 - 0.13;
  function person(D, seed) {
    while (warm()); begin(); dress(D);
    var h = D.h || 1, g = new THREE.Group(), rig = new THREE.Group(), bones = [], u = {}, i, nMain; g.name = D.name; rig.scale.setScalar(BS * h); g.add(rig);
    BONES.forEach(function (b) { var o = new THREE.Object3D(), p = BONES[b[1]]; o.position.set(b[2] - (p ? p[2] : 0), b[3] - (p ? p[3] : 0), b[4] - (p ? p[4] : 0)); (p ? bones[b[1]] : rig).add(o); o.home = o.position.clone(); bones.push(o); u[b[0]] = o; });
    var row = slot++ % ROWS, skel = { bones: bones, boneInverses: BONES.map(function (b) { return new THREE.Matrix4().makeTranslation(-b[2], -b[3], -b[4]); }) }, chain = bones.map(function () { return new THREE.Matrix4(); }), JM = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.65), idx = IX[0].concat(IX[1], IX[2]), L = [[0, IX[0].length], [IX[0].length, IX[1].length], [IX[0].length + IX[1].length, IX[2].length]];
    // the light copy: its own few vertices
    var map = {}, a = nV, PI2 = PX.i.map(function (v) { if (map[v] === undefined) { map[v] = nV - a; vP.copyWithin(nV * 3, v * 3, v * 3 + 3); vN.copyWithin(nV * 3, v * 3, v * 3 + 3); vC.copyWithin(nV * 3, v * 3, v * 3 + 3); vK.copyWithin(nV * 4, v * 4, v * 4 + 4); nV++; } return map[v]; });
    var gm = geo(0, a, idx, row), gp = geo(a, nV, PI2, row); gp.deleteAttribute('uv');
    function mesh(ge, m, layer, name) { var k = new THREE.Mesh(ge, m); ge.boundingSphere = ball.clone(); k.name = name; k.layers.set(layer); k.receiveShadow = true; g.add(k); return k; }
    var main = mesh(gm, mat, 1, 'person'), px = mesh(gp, prox, 2, 'proxy'); px.castShadow = true; px.customDepthMaterial = deep; var probe = new THREE.Object3D(); probe.isSkinnedMesh = true; probe.skeleton = skel; probe.visible = false; g.add(probe); /* never drawn: for code that looks for the joints as main.js did */ gm.setDrawRange(0, L[0][1]);
    var LV = new THREE.Vector3(); function lod(cam, blurred) { LV.setFromMatrixPosition(g.matrixWorld).setY(LV.y + 1).applyMatrix4(cam.matrixWorldInverse); var k = cam.projectionMatrix.elements[5] / max(0.3, LV.length()), l = L[blurred || k < 0.15 ? 2 : k < 0.36 ? 1 : 0]; gm.setDrawRange(l[0], l[1]); }

    /* ---------------------------------------------------------------- the actor */
    var A = D.hold || {}, G = D.gait || {}, gb = G.b || 1, gl = G.l || 0, ga = G.a || 1, gw = G.w || 1, gc = G.c || 1, ph = seed * 1.7, X = {}, cur = {}, from = {}, act = '', prev = '', t0 = null, tA = 0, sp = 0, w = 0, d0 = null, bl = 1, blD = 0.1, live = true, seated = false, v = new THREE.Vector3(), lk = [0, 0], bag = 0, bagV = 0, lastB = 0;
    KEYS.forEach(function (k) { X[k] = cur[k] = from[k] = 0; });
    function leg(c, A, d, py, r) { if (c < d) return [planted(A, c / d), 0]; var q = (c - d) / (1 - d), e = q * q * (3 - 2 * q), an = lerp(-A, A, e) + sin(q * PI) * -0.12 * r; return [an, max(0, depth(an) - py + (0.05 + 0.07 * r) * sin(q * PI) * min(1, A * 4))]; }
    function gait(t) {
      var m = min(1, sp), r = clamp(sp - 1, 0, 1), id = 1 - m, A_ = ampOf(m, r, gc), d = dutyOf(r), c = w / TAU; c -= floor(c); var c2 = (c + 0.5) % 1, st = c < d ? c : c2 < d ? c2 : -1, s = sin(w), c1 = cos(w), run = m * r, br = sin(t * 1.5 + ph), sway = sin(t * 0.43 + ph), py;
      if (st >= 0) py = depth(planted(A_, st / d)); else { var f = ((c % 0.5) - d) / (0.5 - d); py = lerp(depth(-A_), depth(A_), f) + 0.62 * gb * run * f * (1 - f); }
      var a = leg(c, A_, d, py, run), b = leg(c2, A_, d, py, run); X.y = py - LEN; X.cX = -a[0]; X.cy = a[1]; X.dX = -b[0]; X.dy = b[1];
      // the game's run: both arms and both legs at full swing, sat up straight and pleased about it. The swing peaks as a foot lands: left foot forward (w = 0), right arm forward
      var sw = c1 * m * lerp(0.5, 1.0, r) * ga; X.aX = sw; X.eX = -sw; X.aZ = -0.02 * id - 0.10 * run - 0.012 * br * id; X.eZ = -X.aZ; X.bX = 0.02 * m + 0.09 * run + gl * m; X.bY = 0.09 * m * c1 * (1 + r * 0.5); X.bZ = 0.045 * gw * s * m * (1 - 0.3 * r) + 0.012 * sway * id; X.hZ = -X.bZ * 1.4 + 0.03 * sway * id; X.hY = -X.bY * 0.7; X.hX = -X.bX * 0.8 + 0.05 * run * cos(2 * w + 0.8); X.hy = 0.008 * br * id; X.q = 0.004 * br * id - 0.03 * run * cos(2 * w - 0.6);
      X.wy = D.angry ? -0.018 * run : 0; X.gX = -0.05 * run; X.gZ = 0.10 * m * s; X.kX = 0.12 * m + 0.75 * run + 0.08 * run * sin(2 * w + 1) + 0.02 * sway;
      if (A.la) { X.aX = A.la[0] + sw * 0.12 - run * (1.25 + 0.3 * sin(2 * w)); X.aZ = A.la[1] * (1 - run * 0.6); } if (A.ra) { X.eX = A.ra[0] - sw * 0.12 - run * (1.0 + 0.3 * sin(2 * w)); X.eZ = A.ra[1] * (1 - run * 0.6); }      // at a run, the clipboard is brandished
      if (D.angry && !A.la && !A.ra) { X.aX = lerp(X.aX, -1.45 + 0.22 * s, run); X.eX = lerp(X.eX, -1.45 - 0.22 * s, run); X.aZ += 0.12 * run; X.eZ -= 0.12 * run; }                                                                   // or he simply reaches for you
    }
    function lying(k, dir) { X.X = -dir * LIE * k; X.y = lerp(X.y, -LEN + (dir > 0 ? 0.29 : 0.36), k); }
    function perform(a, k, t, s) {
      var e, f, i; if (s.armed) X.H = 1;
      if (a === 'jump') {                                          // the game's own: both arms up, legs apart
        e = ss(0, 0.2, k); f = ss(0.8, 1, k); X.y = 0.02 * e; X.cy = X.dy = 0; X.aX = lerp(X.aX, -2.4 - 0.25 * sin(k * PI) + f * 0.7, e); X.eX = lerp(X.eX, -2.4 - 0.2 * sin(k * PI + 0.4) + f * 0.7, e); X.aZ = -0.12; X.eZ = 0.12; X.cX = 0.5 * (1 - f * 0.7); X.dX = -0.5 * (1 - f * 0.7); X.dy = 0.1 * (1 - f); X.bX = 0.12 * (1 - 2 * k); X.bY = X.bZ = 0; X.hX = -0.15 + 0.3 * k; X.q = 0.07 * (1 - k) - 0.05 * f; X.ty = D.wig || !D.angry ? 0 : 0.12 * sin(k * PI); X.gX = 0.5 * (k - 0.4); X.kX = 0.3 + 0.7 * k; X.sy = 0.03 * sin(k * PI);
      } else if (a === 'throw') {                                  // over the shoulder, off the front foot
        e = ss(0, 0.28, k) * (1 - ss(0.3, 0.48, k)); f = ss(0.3, 0.48, k) * (1 - ss(0.62, 1, k)); X.eX = lerp(X.eX, 0, max(e, f)) - 2.9 * e - 0.55 * f + (k > 0.28 && k < 0.5 ? -1.9 * bump(0.28, 0.5, k) : 0); X.eZ = 0.2 * e - 0.35 * f; X.aX = lerp(X.aX, -1.25, e) + 0.9 * f; X.bY = -0.5 * e + 0.55 * f; X.bX += -0.16 * e + 0.26 * f; X.hY = 0.42 * e - 0.4 * f; X.hX -= 0.15 * f; X.gZ += 0.5 * f - 0.3 * e; X.sZ = -0.06 * f; X.q += -0.03 * e + 0.03 * f;
      } else if (a === 'swat') {                                   // the rolled manuscript, high to low across the front, with his whole back in it
        X.H = 1; e = ss(0, 0.26, k) * (1 - ss(0.28, 0.44, k)); f = ss(0.28, 0.44, k) * (1 - ss(0.66, 1, k)); X.eX = lerp(X.eX, 0, max(e, f)) - 2.75 * e - 0.62 * f - 1.7 * bump(0.27, 0.45, k); X.eZ = 0.5 * e - 0.62 * f; X.eY = -0.3 * f; X.aX = lerp(X.aX, 0.6, e) - 0.3 * f; X.aZ -= 0.35 * max(e, f); X.bY = -0.6 * e + 0.75 * f; X.bX += -0.12 * e + 0.32 * f; X.bZ -= 0.08 * f; X.hY = 0.45 * e - 0.5 * f; X.hX = -0.1 * f; X.gZ += 0.7 * f - 0.4 * e; X.q += -0.05 * f; X.sZ = 0.08 * f;
      } else if (a === 'carry') {
        i = s.n === undefined ? 5 : s.n; X.N = i / 5; e = 0.03 * sin(2 * w) * min(1, sp); X.aX = X.eX = -0.98 + e; X.aZ = 0.24; X.eZ = -0.24; X.bX -= 0.07; X.hX = -0.12 - 0.02 * i; X.nX = e * 1.6 + 0.02 * sin(t * 2.2 + ph); X.bY *= 0.4;
      } else if (a === 'flinch') {
        e = ss(0, 0.18, k) * (1 - ss(0.35, 1, k)); X.bX = lerp(X.bX, -0.42, e); X.aX = lerp(X.aX, -1.9, e); X.eX = lerp(X.eX, -2.1, e); X.aZ -= 0.5 * e; X.eZ += 0.5 * e; X.hX = 0.35 * e; X.hZ += 0.2 * e; X.sZ = 0.3 * e; X.sy = 0.05 * e; X.ty = 0.3 * bump(0, 0.6, k); X.wy = 0.07 * e; X.q -= 0.08 * e; X.gZ += 0.5 * e; X.hy = 0.05 * e;
      } else if (a === 'notice') {                                 // a start, hat and eyebrows first; then the arm comes up
        e = bump(0, 0.42, k); f = ss(0.3, 0.5, k) * (1 - ss(0.88, 1, k)); X.y += 0.16 * e; X.q += 0.06 * e - 0.05 * bump(0.38, 0.6, k); X.ty = 0.34 * bump(0.02, 0.5, k); X.wy = 0.1 * e - 0.03 * f; X.bX += -0.2 * e + 0.14 * f; X.aX = lerp(X.aX, -0.5, e); X.aZ -= 0.7 * e; X.eX = lerp(lerp(X.eX, -0.5, e), -1.62 + 0.08 * sin(t * 26), f); X.eZ = lerp(X.eZ + 0.7 * e, 0, f); X.bY = lerp(X.bY, 0.18, f); X.hy = 0.09 * e;
      } else if (a === 'hit') {
        var dir = s.dir < 0 ? -1 : 1; e = ss(0, 0.75, k); lying(e, dir); X.y += 1.05 * 4 * k * (1 - k) * (1 - 0.35 * k) * (k < 0.86 ? 1 : 1) + 0.10 * bump(0.86, 1, k); X.Z = 0.22 * sin(k * PI) * (seed & 1 ? 1 : -1); X.cy = X.dy = 0; X.bX = -0.25 * dir * bump(0, 0.6, k); X.bY = X.bZ = 0;
        f = sin(k * PI); X.aX = -dir * (1.2 + 1.5 * f) * (1 - 0.8 * ss(0.8, 1, k)) + 0.5 * f * sin(k * 21); X.eX = -dir * (1.2 + 1.3 * f) * (1 - 0.8 * ss(0.8, 1, k)) + 0.5 * f * cos(k * 19); X.aZ = -lerp(0.5, 1.25, e); X.eZ = lerp(0.5, 1.25, e); X.cX = -dir * 0.9 * f + 0.25 * sin(k * 17) * f; X.dX = -dir * 0.7 * f - 0.25 * sin(k * 17) * f; X.cZ = -0.2 * e; X.dZ = 0.2 * e; X.hX = dir * 0.3 * f + 0.13 * e * dir; X.hY = 0.2 * f; X.hZ = 0; X.sZ = 0.42 * ss(0, 0.2, k); X.sy = 0.12 * f; X.wy = 0.1 * f; X.q = 0.08 * f - 0.12 * bump(0.84, 1, k);
        lidOff(k, dir); X.gZ = 1.1 * f; X.kX = 0.6 * f; X.N = 0;
      } else if (a === 'down') {
        dir = s.dir < 0 ? -1 : 1; lying(1, dir); X.cy = X.dy = 0; X.bX = X.bY = X.bZ = 0; X.aX = -dir * 0.24; X.eX = -dir * 0.24; X.aZ = -1.25 - 0.06 * sin(t * 2.1); X.eZ = 1.25; X.cZ = -0.2; X.dZ = 0.2; X.cX = 0; X.dX = -dir * 0.35 * Math.pow(max(0, sin(t * 2.3 + ph)), 14); X.hX = 0.13 * dir; X.hY = 0.10 * sin(t * 1.3 + ph); X.hZ = 0; X.sZ = 0.42; X.q = 0.015 * sin(t * 2.6); X.hy = 0; lidOff(1, dir); X.ty += dir > 0 ? 0.02 * sin(t * 2.6) : 0; X.gZ = 0; X.kX = 0;
      } else if (a === 'getup') {
        dir = s.dir < 0 ? -1 : 1; var a1 = ss(0, 0.2, k), a2 = ss(0.28, 0.44, k), in1 = ss(0.5, 0.58, k) * (1 - ss(0.94, 1, k)); X.cy = X.dy = 0;
        if (dir > 0) {                                             // sits up like a drawbridge, hat dropping back into place; then a hop, and he is on his feet
          X.X = -LIE * (1 - a1) + 0.1 * bump(0.16, 0.3, k); X.y = lerp(-LEN + lerp(0.29, 0.17, a1), 0, a2) + 0.26 * bump(0.28, 0.5, k); X.cX = X.dX = -(PI / 2) * a1 * (1 - a2); X.cZ = -0.2 * (1 - a2); X.dZ = 0.2 * (1 - a2);
        } else { X.X = LIE * (1 - ss(0.1, 0.42, k)); X.y = lerp(-LEN + 0.36, 0, ss(0.08, 0.42, k)) + 0.2 * bump(0.1, 0.5, k); X.cX = X.dX = 0; }    // off his face he comes up in one piece, like a rake that has been stepped on
        X.aX = lerp(-dir * 0.24, X.aX, a2); X.eX = lerp(-dir * 0.24, X.eX, a2); X.aZ = -1.25 * (1 - a1) - 0.02; X.eZ = -X.aZ; X.q = -0.10 * bump(0.44, 0.58, k); X.bX = X.bY = X.bZ = 0; X.sZ = 0.42 * (1 - ss(0.56, 0.62, k)); X.hX = 0.13 * dir * (1 - a1); X.hZ = 0; X.hY = 0;
        lidOff(1 - ss(0.12, 0.34, k), dir); X.ty += 0.5 * bump(0.12, 0.34, k); X.wy = -0.03 * in1;
        // indignant: straightens his glasses, stamps, and shakes a fist about it
        X.hY = in1 * 0.34 * sin((k - 0.5) * 38); X.bX += 0.12 * in1; X.eX = lerp(X.eX, -2.5 + 0.35 * sin(k * 75), in1); X.eZ = lerp(X.eZ, 0.1, in1); X.aX = lerp(X.aX, 0.15, in1); X.aZ = lerp(X.aZ, -0.5, in1); f = max(0, sin((k - 0.58) * 45)) * in1; X.dX = X.dX - 0.45 * f; X.dy = 0.2 * f; X.bZ += 0.05 * f;
      } else if (a === 'sit') {
        f = clamp(s.steer || 0, -1, 1); X.y = -LEN + 0.17; X.X = -0.06; X.cX = X.dX = -1.5; X.cZ = -0.06; X.dZ = 0.06; X.cy = X.dy = 0; X.aX = -1.32 + 0.34 * f; X.eX = -1.32 - 0.34 * f; X.aZ = 0.3; X.eZ = -0.3; X.bX = 0.03 + 0.012 * sin(t * 21); X.bZ = -0.13 * f; X.bY = -0.1 * f; X.hZ = -0.06 * f; X.hY = -0.3 * f; X.hX = -0.02 + 0.012 * sin(t * 17); X.q = 0.008 * sin(t * 23); X.gX = 0; X.gZ = 0.1 * f; X.kX = 0; if (s.offer) { X.eX = lerp(X.eX, -1.95, s.offer); X.eZ = lerp(X.eZ, 0.35, s.offer); X.aX = lerp(X.aX, -0.85, s.offer); }
      } else if (a === 'cheer' && seated) {
        perform('sit', 0, t, s); e = t * 7 + ph; X.aX = -2.85 + 0.25 * sin(2 * e); X.eX = -2.85 - 0.25 * sin(2 * e); X.aZ = -0.2; X.eZ = 0.2; X.y += 0.05 * abs(sin(e)); X.bX = -0.12; X.hX = -0.2; X.hZ = 0.1 * sin(e); X.wy = 0.05;
      } else if (a === 'cheer') {
        e = t * 7 + ph; f = abs(sin(e)); X.y = 0.3 * f; X.q = 0.06 * f - 0.09 * (1 - f) * (1 - f); X.cX = X.dX = 0; X.cy = X.dy = 0; X.cZ = -0.28 * f; X.dZ = 0.28 * f; X.aX = -2.95 + 0.22 * sin(2 * e); X.eX = -2.95 - 0.22 * sin(2 * e); X.aZ = -0.12 - 0.22 * f; X.eZ = 0.12 + 0.22 * f; X.bX = -0.08; X.bY = 0.22 * sin(e); X.bZ = 0; X.hX = -0.16; X.hZ = 0.12 * sin(e); X.ty = D.wig || !D.angry ? 0 : 0.25 * max(0, sin(2 * e - 1.4)); X.sy = 0.03 * f; X.gX = -0.3 * f; X.wy = 0.05; X.kX = 0.3 * f;
      }
    }
    /* the lid (hat, or hair that turns out not to be attached): up in an arc, and down over his face */
    function lidOff(k, dir) { if (dir < 0) { X.ty = 0.5 * sin(k * PI) + 0.02 * k; X.tz = -0.25 * k; X.tX = -0.5 * k; return; } var e = ss(0.35, 1, k); X.ty = 1.5 * sin(min(1, k) * PI) * (1 - 0.2 * k) - 0.42 * e; X.tz = 0.62 * e; X.tX = (PI / 2 - 0.15) * e + (k < 1 ? 0.9 * sin(k * PI) : 0); X.tZ = 0.35 * sin(k * PI) + 0.12 * e; }
    function look(s, dt, free) {
      var L_ = s.look, y = 0, p = 0; if (typeof L_ === 'number') y = L_; else if (L_ && L_.x !== undefined) { v.set(L_.x, L_.y === undefined ? 1.5 : L_.y, L_.z); g.worldToLocal(v); y = Math.atan2(v.x, v.z); p = -Math.atan2(v.y - 1.5, Math.hypot(v.x, v.z)); if (abs(y) > 2.2) y = 0; } else if (L_) { y = L_.yaw || 0; p = L_.pitch || 0; }
      var k = dt < 0 ? 1 : 1 - Math.exp(-dt * 9); lk[0] += (clamp(y, -1.05, 1.05) * free - lk[0]) * k; lk[1] += (clamp(p, -0.35, 0.35) * free - lk[1]) * k;
    }
    function pose(s) {
      s = s || {}; var t = s.t === undefined ? (t0 || 0) : s.t, dt = t0 === null ? -1 : t - t0, snap = s.snap || dt < 0 || dt > 0.5, a = s.act || '', i, k; t0 = t; if (snap) dt = -1;
      var want = clamp(s.speed || 0, 0, 2); sp = snap ? want : sp + (want - sp) * (1 - Math.exp(-dt * 11)); if (sp < 0.004) sp = 0;
      if (s.dist !== undefined) { if (d0 !== null && !s.snap) w += clamp(s.dist - d0, -1, 1) / stride(); d0 = s.dist; } else { w = s.walk || 0; d0 = null; }
      if (a !== act) { KEYS.forEach(function (k) { from[k] = cur[k]; }); live = !!(UPPER[a] && UPPER[act]); seated = a === 'sit' || a === 'cheer' && (act === 'sit' || seated); act = a; tA = t; bl = 0; blD = BLEND[a] === undefined ? 0.15 : BLEND[a]; if (live && a === '') blD = 0.14; }
      k = s.k !== undefined ? clamp(s.k, 0, 1) : DUR[a] ? clamp((t - tA) / DUR[a], 0, 1) : 0;
      for (i = 0; i < KEYS.length; i++) X[KEYS[i]] = 0; gait(t); perform(a, k, t, s);
      look(s, dt, a === 'hit' || a === 'down' || a === 'getup' && k < 0.4 ? 0 : a === 'cheer' ? 0.4 : 1); X.hY += lk[0] * 0.85; X.bY += lk[0] * 0.12 * (a === 'sit' ? 0 : 1); X.hX += lk[1];
      bl = snap ? 1 : min(1, bl + max(0, dt) / blD); if (bl < 1) { var e = bl * bl * (3 - 2 * bl); for (i = live ? LEGS.length : 0; i < KEYS.length; i++) { var q = KEYS[i]; X[q] = from[q] + (X[q] - from[q]) * e; } }
      // the bag is heavy and arrives everywhere a little late
      if (snap) { bag = bagV = 0; lastB = X.bY; } else if (dt > 0) { var n = min(4, Math.ceil(dt / 0.016)), hh = dt / n; bagV -= clamp((X.bY - lastB), -0.4, 0.4) * 2.2; lastB = X.bY; for (i = 0; i < n; i++) { bagV += (-bag * 130 - bagV * 9) * hh; bag += bagV * hh; } bag = clamp(bag, -0.6, 0.6); }
      for (i = 0; i < KEYS.length; i++) cur[KEYS[i]] = X[KEYS[i]]; apply(); return k;
    }
    function put(b, x, y, z, X_, Y_, Z_) { b.position.set(b.home.x + x, b.home.y + y, b.home.z + z); b.rotation.set(X_, Y_, Z_); }
    function apply() {
      var q = 1 + X.q; rig.scale.set(BS * h / sqrt(q), BS * h * q, BS * h / sqrt(q)); put(u.root, 0, X.y, X.z, X.X, X.Y, X.Z); put(u.body, 0, 0, 0, X.bX, X.bY, X.bZ); put(u.head, 0, X.hy, 0, X.hX, X.hY, X.hZ); put(u.la, 0, 0, 0, X.aX, X.aY, X.aZ); put(u.ra, 0, 0, 0, X.eX, X.eY, X.eZ); put(u.ll, 0, X.cy, 0, X.cX, 0, X.cZ); put(u.rl, 0, X.dy, 0, X.dX, 0, X.dZ);
      put(u.lid, 0, X.ty, X.tz, X.tX, 0, X.tZ); put(u.specs, 0, X.sy, 0, 0, 0, X.sZ); put(u.brow, 0, X.wy, 0, 0, 0, 0); put(u.bag, 0, 0, 0, X.gX, 0, X.gZ + bag); put(u.tail, 0, 0, 0, X.kX, 0, 0); put(u.held, 0, 0, 0, 0, 0, 0); u.held.scale.setScalar(max(1e-4, X.H)); put(u.pile, 0, 0, 0, X.nX, 0, -X.nX * 0.7); u.pile.scale.set(X.N > 0.01 ? 1 : 1e-4, max(1e-4, X.N), X.N > 0.01 ? 1 : 1e-4);
      rig.updateMatrix(); for (var i = 0; i < bones.length; i++) { var p = BONES[i][1]; bones[i].updateMatrix(); chain[i].multiplyMatrices(p < 0 ? rig.matrix : chain[p], bones[i].matrix); JM.multiplyMatrices(chain[i], skel.boneInverses[i]).toArray(bData, (row * bones.length + i) * 16); } bTex.needsUpdate = true;
    }
    function stride() { return strideOf(min(1, sp), clamp(sp - 1, 0, 1), gc, h); }
    // fade(v): 0 solid .. .9 nearly gone. Call it after pose(), every frame; it is kept in a corner of the first joint's matrix that nothing reads
    var frame = 0; function fade(v) { bData[row * bones.length * 16 + 3] = v > 0.02 ? 1 + (frame = (frame + 1) % 32) + min(0.95, v) : 0; bTex.needsUpdate = true; }
    function hand(o) { g.updateMatrixWorld(true); return (o || new THREE.Vector3()).set(0.6, 0.9, 0.05).applyMatrix4(skel.boneInverses[BI.ra]).applyMatrix4(u.ra.matrixWorld); }
    pose({ snap: true, t: 0 }); t0 = null;
    return { group: g, head: u.head, pose: pose, lod: lod, stride: stride, hand: hand, fade: fade, skel: skel, soles: [[BI.ll, -0.22, 0.02, 0.05], [BI.rl, 0.22, 0.02, 0.05]], info: { name: D.name, tris: L.map(function (l) { return l[1] / 3; }), light: PI2.length / 3, meshes: 2, h: h, sit: { hands: [0.62 * BS * h, 0.86 * BS * h], top: 2.16 * BS * h } } };
  }

  /* ================================================================ PAPER: things that fly about */
  var props = {};
  function prop(key, f) { while (warm()); if (!props[key]) { begin(); f(); props[key] = geo(0, nV, IX[0]); props[key].computeBoundingSphere(); } var m = new THREE.Mesh(props[key], matP); m.castShadow = m.receiveShadow = true; m.name = 'paper'; return m; }
  var SHEET = [['rev', 'rev2'], ['rev2', 'rev']];
  /* a sheet of the manuscript, bigger than life so that it reads: .5 x .5 m, curling. flutter(t) tumbles it; leave its rotation to that */
  function page(i) {
    i = i || 0; var m = prop('page' + i % 2, function () {
      COL.set(0xffffff); [1, -1].forEach(function (s, f) { var b = nV, N = 8, M = 3, pr = PN.indexOf(SHEET[i % 2][f]) + 1; for (var j = 0; j <= M; j++) for (var k = 0; k <= N; k++) { var U = k / N, V = j / M, x = (U - 0.5) * 0.52, y = (V - 0.5) * 0.52, a = (x + y * 0.4) * 7, z = 0.05 * sin(a), dx = 0.35 * cos(a), l = s / sqrt(1 + dx * dx * 1.16); vert(0, KN.indexOf('paper'), pr, x, y, z, -dx * l, -dx * 0.4 * l, l, s > 0 ? U : 1 - U, V); } for (j = 0; j < M; j++) for (k = 0; k < N; k++) { var c = b + k + j * (N + 1); if (s > 0) IX[0].push(c, c + 1, c + N + 1, c + 1, c + N + 2, c + N + 1); else IX[0].push(c, c + N + 1, c + 1, c + 1, c + N + 1, c + N + 2); } });
    }), p = i * 2.4; m.flutter = function (t) { m.rotation.set(-0.9 + 0.7 * sin(t * 2.3 + p), t * 0.9 + p, 0.5 * sin(t * 3.1 + p * 2)); m.scale.z = 1.5 * sin(t * 5.3 + p) || 0.01; }; return m;
  }
  function ball_() { return prop('ball', function () {              // crumpled: a sphere of flat facets, dented
    var g = new THREE.IcosahedronGeometry(0.13, 3), p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), i; for (i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); a.multiplyScalar(1 + 0.2 * noise(a.x * 26 + 3, a.y * 26, a.z * 26) + 0.12 * noise(a.x * 60, a.y * 60 + 5, a.z * 60)); p.setXYZ(i, a.x, a.y, a.z); }
    for (i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); COL.set(0xf6f1e2).multiplyScalar(0.72 + 0.28 * ss(0.108, 0.14, (a.length() + b.length() + c.length()) / 3)); [a, b, c].forEach(function (v) { IX[0].push(vert(0, KN.indexOf('paper'), 0, v.x, v.y, v.z, n.x, n.y, n.z, 0, 0)); }); }
  }); }
  function roll() { return prop('roll', function () { box('root', 'paper', 0.1, 0.1, 0.62, 0.046, 0xf6f1e2, 0, 0, 0); box('root', 'plain', 0.114, 0.114, 0.04, 0.052, 0xc0182a, 0, 0, 0); box('root', 'plain', 0.045, 0.045, 0.624, 0.02, 0x8a8272, 0, 0, 0); }); }

  return {
    warm: warm, palmer: function () { return person(PALMER, 0); }, reviewer: function (i) { i = ((i | 0) % 9 + 9) % 9; return person(REV[i], i + 1); }, npc: function (i) { i = (i | 0) & 1; return person(NPC[i], i + 11); }, page: page, ball: ball_, roll: roll,
    STRIDE: STRIDE, DUR: DUR, AT: AT, speedFor: speedFor, dispose: function () { trash.forEach(function (x) { try { x.dispose(); } catch (e) {} }); trash = []; props = {}; mat = matP = prox = null; jobs = null; }
  };
};
window.NYPeople.STRIDE = { walk: 0.175, run: 0.404 };
})();
