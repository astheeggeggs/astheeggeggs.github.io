/* SHMUP32B.JS: the RENDERED look of the shooter (?shmup32=b). Made by .dev/shmup32/b/pack.mjs from skin.js there; edit that one. ES5.
   All pictures are path-traced offline by our own renderer (.dev/shmup32/b/rt.h) and packed into assets/shmup32/b/. The interface is .dev/shmup32/HOOK.md. */
(function () {
  'use strict';
  window.Shmup32 = function (v) {
    var FR = /*FRAMES*/{}, NOTES = /*NOTES*/[], FILES = ['fx', 'lit', 'ui', 'spr', 'sky', 'strip', 'pit'], IM = [], got = 0, bad = '', step = 0;
    var TAU = Math.PI * 2, W = 720, H = 960, A0 = 4000, LOOP = 2560, SPEED = 64, STRIP = A0 + LOOP;        // field pixels; the strip: A0, then a piece that repeats
    var lighter = 'lighter', over_ = 'source-over';
    var NIGHT = /*NIGHT*/[], LATE = ['spr2', 'strip2', 'hall'], LATE0 = 7, BOSS0 = 20, RAW = [], WARM = [], DK = [];     // IM[7..9]: what only stage 2 needs; IM[20 + k]: file k of BOSSFILES (bosses.part.js), its frames in FR with that number first; DK: the same as shadows. All of these come while stage 1 is played (lateAsk in night.part.js)
    /* off the main thread where the browser can (a bitmap made from the file); otherwise an ordinary picture */
    function fetchPic(n, ok, no) {
      var url = v.base + '../shmup32/b/' + n + '.webp?' + (/*STAMPS*/{}[n] || 0), plain = function () { var im = new Image(); im.onload = function () { if (im.decode) im.decode().then(function () { ok(im); }, no); else ok(im); }; im.onerror = no; im.src = url; };
      if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || typeof Promise !== 'function') { plain(); return; }
      fetch(url).then(function (r) { if (!r.ok) throw new Error('404'); return r.blob(); }).then(function (f) { return createImageBitmap(f); }).then(ok, plain);
    }
    FILES.forEach(function (n, i) { fetchPic(n, function (m) { IM[i] = m; got++; }, function () { bad = n; }); });
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

    /* ---- pictures */
    var DARK2 = null, STRIPE = null, GLOW = {}, NEED = [], shadowK = 2;
    function put(c, n, k, x, y) { var f = FR[n], r = f[k + 1]; c.drawImage(IM[f[0]], r[0], r[1], r[2], r[3], Math.round(x) - r[4], Math.round(y) - r[5], r[2], r[3]); }
    function putS(c, n, k, x, y, sx, sy) { var f = FR[n], r = f[k + 1]; c.drawImage(IM[f[0]], r[0], r[1], r[2], r[3], x - r[4] * sx, y - r[5] * sy, r[2] * sx, r[3] * sy); }
    function putR(c, n, k, x, y, a, sx, sy) { var f = FR[n], r = f[k + 1], q = Math.cos(a), s = Math.sin(a); c.setTransform(q * sx, s * sx, -s * sy, q * sy, x + SX, y + SY); c.drawImage(IM[f[0]], r[0], r[1], r[2], r[3], -r[4], -r[5], r[2], r[3]); c.setTransform(1, 0, 0, 1, SX, SY); }
    function shade(c, n, k, x, y, a, s) { var f = FR[n], r = f[k + 1], q = Math.cos(a) * s, z = Math.sin(a) * s; c.setTransform(q, z, -z, q, x + SX, y + SY); c.drawImage(DK[f[0]], r[0] / shadowK, r[1] / shadowK, r[2] / shadowK, r[3] / shadowK, -r[4], -r[5], r[2], r[3]); c.setTransform(1, 0, 0, 1, SX, SY); }
    function glowMade(rgb) { var c = v.mk(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64), i, t; for (i = 0; i <= 8; i++) { t = i / 8; q.addColorStop(t, 'rgba(' + rgb + ',' + (Math.pow(1 - t, 2.2) * (1 - t * 0.2)).toFixed(3) + ')'); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }
    function glow(c, col, x, y, r, a) { if (a <= 0) return; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(GLOW[col], x - r, y - r, r * 2, r * 2); }
    var COLS = { fire: '255,150,50', white: '255,240,215', red: '255,70,36', blue: '70,170,255', green: '60,255,140', pink: '255,60,160', gold: '255,200,90', deep: '90,110,255' }, WCOL = ['red', 'blue', 'green'];

    /* ---- letters: the pixel font cast in metal. One sheet per size and style, drawn letter by letter */
    var ST = {                                                                     // stops from top to bottom, outline
      white: ['#ffffff', '#ffffff', '#c3cbe6', '#8f9ccb', '#070a1e'], gold: ['#fff6cf', '#ffd968', '#e8952a', '#ffcf6a', '#2a0d05'], blue: ['#f0fbff', '#9ad9ff', '#3f93e8', '#a5e2ff', '#04102c'], pink: ['#fff0f8', '#ff9ccc', '#e83a8c', '#ffb0d8', '#2a0418'],
      red: ['#fff0dc', '#ff8a5a', '#d8231a', '#ff9a6a', '#2a0406'], green: ['#f0fff4', '#8affb4', '#1fae63', '#9affc4', '#03200f'], dim: ['#aab6d8', '#8c99c0', '#6b78a4', '#8c99c0', '#060818'] };
    var SHEET = {};
    function sheet(size, st) {
      var m = SHEET[st] || (SHEET[st] = {}), s = m[size], c, g, k, x, y, ch, q, o, cell = size + 6, i, j; if (s) return s; c = v.mk(cell * 16, cell * 6); g = c.getContext('2d'); g.textBaseline = 'top'; g.textAlign = 'left'; g.font = size + 'px ' + v.font; o = Math.max(1, Math.round(size / 16)); q = ST[st];
      for (k = 0; k < 95; k++) { ch = String.fromCharCode(32 + k); x = (k % 16) * cell + 3; y = (k / 16 | 0) * cell + 3; g.fillStyle = q[4]; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (i || j) g.fillText(ch, x + i * o, y + j * o); g.fillText(ch, x + o * 2, y + o * 2); }
      var d = v.mk(cell * 16, cell * 6), h = d.getContext('2d'), gr; h.textBaseline = 'top'; h.textAlign = 'left'; h.font = g.font; h.fillStyle = '#fff'; for (k = 0; k < 95; k++) h.fillText(String.fromCharCode(32 + k), (k % 16) * cell + 3, (k / 16 | 0) * cell + 3);
      h.globalCompositeOperation = 'source-in'; gr = h.createLinearGradient(0, 0, 0, cell * 6); for (k = 0; k < 6; k++) { y = (k * cell + 3) / (cell * 6); j = size * 0.9 / (cell * 6); gr.addColorStop(y, q[0]); gr.addColorStop(y + j * 0.42, q[1]); gr.addColorStop(y + j * 0.5, q[2]); gr.addColorStop(Math.min(1, y + j), q[3]); } h.fillStyle = gr; h.fillRect(0, 0, d.width, d.height);
      g.drawImage(d, 0, 0); return (m[size] = { c: c, cell: cell, size: size });
    }
    function text(c, s, x, y, size, st, al) { var h = sheet(size, st), i, k, n = s.length; if (al === 'c') x -= n * size / 2; else if (al === 'r') x -= n * size; x = Math.round(x); y = Math.round(y); for (i = 0; i < n; i++) { k = s.charCodeAt(i) - 32; if (k > 0 && k < 95) c.drawImage(h.c, (k % 16) * h.cell, (k / 16 | 0) * h.cell, h.cell, h.cell, x + i * size - 3, y - 3, h.cell, h.cell); } }

    /* ---- small moving things: fixed pools */
    var NP = 300, pn = 0, P_ = []; function mkP() { return { on: false, k: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, m: 1, a: 0, w: 0, f: 0, s: 1 }; } for (var i0 = 0; i0 < NP; i0++) P_.push(mkP());
    var NB = 64, B_ = [], bnn = 0; for (i0 = 0; i0 < NB; i0++) B_.push({ on: false, n: '', x: 0, y: 0, t: 0, d: 0, s: 1, q: 0, z: 1, vx: 0, vy: 0, len: 0, fps: 24, lit: 0 });
    var NR = 16, R_ = []; for (i0 = 0; i0 < NR; i0++) R_.push({ on: false, x: 0, y: 0, t: 0, m: 1, r: 0, col: 'white', a: 1 });
    var FL = []; for (i0 = 0; i0 < 24; i0++) FL.push({ on: false, x: 0, y: 0, t: 0, m: 0.1, col: 'white', s: 1, star: true });
    function part(k, x, y, vx, vy, m, s) { var o = P_[pn]; pn = (pn + 1) % NP; o.on = true; o.k = k; o.x = x; o.y = y; o.vx = vx; o.vy = vy; o.t = 0; o.m = m; o.a = v.rnd(0, TAU); o.w = v.rnd(-9, 9); o.f = v.rand() * 97 | 0; o.s = s || 1; return o; }
    function burst(k, x, y, n, sp, m, s) { for (var i = 0, a, z; i < n; i++) { a = v.rnd(0, TAU); z = sp * v.rnd(0.25, 1); part(k, x, y, Math.cos(a) * z, Math.sin(a) * z, m * v.rnd(0.6, 1.2), s); } }
    function ball(n, x, y, s, d, vx, vy) { var o = B_[bnn]; bnn = (bnn + 1) % NB; o.on = true; o.n = n; o.x = x; o.y = y; o.s = s; o.t = -(d || 0); o.q = v.rand() * TAU; o.z = v.rand() < 0.5 ? -1 : 1; if (n === 'booml' && v.rand() < 0.5) o.n = 'boomk'; o.vx = vx || 0; o.vy = vy || 0; o.len = FR[n].length - 1; o.fps = n === 'booms' ? 27 : n === 'boomm' ? 24 : 21; o.lit = (n === 'booms' ? 70 : n === 'boomm' ? 120 : 200) * s; return o; }
    function ringAt(x, y, r, m, col, a) { for (var i = 0, o = R_[0]; i < NR; i++) if (!R_[i].on) { o = R_[i]; break; } o.on = true; o.x = x; o.y = y; o.r = r; o.m = m; o.t = 0; o.col = col; o.a = a || 0.8; }
    function flash(x, y, m, col, s, star) { for (var i = 0, o = FL[0]; i < FL.length; i++) if (!FL[i].on) { o = FL[i]; break; } o.on = true; o.x = x; o.y = y; o.m = m; o.t = 0; o.col = col; o.s = s; o.star = star !== false; }
    function boom(x, y, size, several) {                                           // x, y in pixels
      var i, a, d; if (size <= 1) { ball('booms', x, y, v.rnd(0.95, 1.2)); burst(0, x, y, 6, 330, 0.35); flash(x, y, 0.1, 'fire', 0.7); }
      else if (size === 2) { ball('boomm', x, y, 1); ball('booms', x + v.rnd(-30, 30), y + v.rnd(-26, 26), 1, 0.09); burst(0, x, y, 10, 420, 0.45); burst(2, x, y, 4, 220, 0.9); flash(x, y, 0.12, 'fire', 1.1); ringAt(x, y, 110, 0.32, 'fire', 0.5); }
      else { a = several ? v.rand() * 0.5 : 0; ball('booml', x, y, size > 3 ? 1.35 : 1.05, a); d = size > 3 ? 90 : 64; for (i = 0; i < (several ? 2 : 4); i++) { a = v.rnd(0, TAU); ball(i % 2 ? 'boomm' : 'booms', x + Math.cos(a) * d * v.rnd(0.5, 1), y + Math.sin(a) * d * v.rnd(0.5, 1), v.rnd(0.9, 1.2), (several ? v.rand() * 0.4 : 0) + 0.07 + i * 0.07); } burst(0, x, y, several ? 8 : 20, 560, 0.55, 1.3); burst(2, x, y, several ? 3 : 9, 300, 1.2, 1.2); burst(1, x, y, 8, 170, 0.9); if (!several) flash(x, y, 0.16, 'white', 2); if (!several || v.rand() < 0.2) ringAt(x, y, size > 3 ? 300 : 210, 0.5, 'fire', 0.75); }
    }

    /* ---- state of our own */
    var ES = [], cam = 0, extra = 0, lastStage = 0, fade = 0, SX = 0, SY = 0, shotT = 0, podX = [0, 0, 0, 0], podY = [0, 0, 0, 0], tt = 0; for (i0 = 0; i0 < 64; i0++) ES.push({ id: -1, x: 0, y: 0, a: 0, hit: 0, lit: 0, hx: 0, hy: 0, fire: 0 });
    var sprBig = null;
    function forget() { var i; for (i = 0; i < NP; i++) P_[i].on = false; for (i = 0; i < NB; i++) B_[i].on = false; for (i = 0; i < NR; i++) R_[i].on = false; for (i = 0; i < FL.length; i++) FL[i].on = false; for (i = 0; i < 64; i++) ES[i].id = -1; ARM.on = false; WRECK.on = false; for (i = 0; i < WK.length; i++) WK[i].on = false; RUSH.on = false; night = false; hallA = hallP = dawn = fade = 0; extra = 0; lastStage = 0; for (i = 0; i < 4; i++) { podX[i] = v.P.x * 2; podY[i] = v.P.y * 2; } }
    function darkOf(s, k) { var d = v.mk(Math.ceil(s.width / k), Math.ceil(s.height / k)), g = d.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(s, 0, 0, d.width, d.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#02030e'; g.fillRect(0, 0, d.width, d.height); return d; }
    function build() {                                                             // a little at each asking
      var c, g, k, s = IM[3]; if (step < FILES.length) { warm(step++); return false; } switch (step++ - FILES.length) {
        case 0: DK[3] = darkOf(s, shadowK); return false;
        case 1: for (k in COLS) GLOW[k] = glowMade(COLS[k]); return false;
        case 2: sheet(16, 'white'); sheet(16, 'gold'); return false; case 3: sheet(16, 'blue'); sheet(16, 'pink'); sheet(32, 'white'); return false; case 4: needles(); return false; case 5: sheet(48, 'white'); sheet(16, 'green'); return false;
        case 6: DARK2 = darkOf(IM[4], 4); return false;
        case 7: furniture(); return false; case 8: sheet(16, 'red'); sheet(16, 'dim'); return false; case 9: sheet(64, 'red'); return false; case 10: sheet(64, 'gold'); return false; case 11: hulk(0); return false; case 12: hulk(1); return false; default: return true; }
    }
    /* each atlas is drawn once, tiny, so that its way to the graphics card is behind us before the first frame; and its last picture must be there: a file cut in half counts as loaded */
    function warm(i) { var im = IM[i], c = v.mk(24, 24), g = c.getContext('2d'), n, k, r = null, d, a = 0; for (n in FR) if (FR[n][0] === i) for (k = 1; k < FR[n].length; k++) if (!r || FR[n][k][1] + FR[n][k][3] > r[1] + r[3]) r = FR[n][k]; if (r) g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, 24, 24); else g.drawImage(im, 300, im.height - 400, 120, 64, 0, 0, 24, 24); if (typeof ImageBitmap === 'undefined') return; try { d = g.getImageData(0, 0, 24, 24).data; } catch (e) { return; } for (k = 3; k < d.length; k += 4) a += d[k]; if (!a) bad = FILES[i]; g.clearRect(0, 0, 24, 24); g.drawImage(im, 0, 0, 24, 24); }
    /* the wreck of THE TYPESETTER in two halves, torn along a crooked line */
    var HALF = [], CRACK = [[0, 22], [26, -8], [52, 16], [80, -18], [112, 10], [140, -14], [168, 20], [200, -6], [240, 14]];
    function hulk(i) { var r = FR.tsbody[3], c = v.mk(r[2], r[3]), g = c.getContext('2d'), k; g.drawImage(IM[FR.tsbody[0]], r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.moveTo(i ? r[2] : 0, 0); for (k = 0; k < CRACK.length; k++) g.lineTo(r[4] + CRACK[k][1], CRACK[k][0]); g.lineTo(i ? r[2] : 0, r[3]); g.closePath(); g.fillStyle = '#000'; g.fill(); HALF[i] = c; }
    function lin(g, x0, y0, x1, y1, st) { var q = g.createLinearGradient(x0, y0, x1, y1), i; for (i = 0; i < st.length; i += 2) q.addColorStop(st[i], st[i + 1]); return q; }
    function gauge(w, h) {                                                         // a glass tube in a gold frame; the fillings beside it: red, pink, green, grey
      var c = v.mk(w, h * 5), g = c.getContext('2d'), F = [['#5a0a0a', '#ff7a4a', '#e02418', '#7a0a10'], ['#5a0636', '#ffa0d0', '#f02c8c', '#7a0a4a'], ['#04382a', '#a0ffd0', '#22c274', '#06503a'], ['#555', '#fff', '#ddd', '#888']], i; g.fillStyle = '#1a0a04'; g.fillRect(0, 0, w, h); g.fillStyle = lin(g, 0, 0, 0, h, [0, '#fff0b8', 0.2, '#f0b040', 0.55, '#8a4a14', 0.8, '#e8a848', 1, '#5a2a0a']); g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = '#0a0612'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = lin(g, 0, 5, 0, h - 5, [0, '#1a1030', 0.5, '#0c0818', 1, '#2a1c40']); g.fillRect(5, 5, w - 10, h - 10);
      for (i = 0; i < 4; i++) { g.fillStyle = lin(g, 0, h * (i + 1), 0, h * (i + 2), [0, F[i][0], 0.3, F[i][1], 0.45, F[i][2], 1, F[i][3]]); g.fillRect(0, h * (i + 1) + 5, w, h - 10); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, h * (i + 1) + 7, w, 2); } return { c: c, w: w, h: h };
    }
    function drawGauge(c, b, x, y, u, k) { var n = Math.round((b.w - 10) * clamp(u, 0, 1)); c.drawImage(b.c, 0, 0, b.w, b.h, x, y, b.w, b.h); if (n > 0) c.drawImage(b.c, 0, b.h * (k + 1) + 5, n, b.h - 10, x + 5, y + 5, n, b.h - 10); }
    function furniture() { var g, i; STRIPE = v.mk(784, 24); g = STRIPE.getContext('2d'); g.fillStyle = '#f0a020'; g.fillRect(0, 0, 784, 24); g.fillStyle = '#0a0612'; for (i = 0; i < 784; i++) { g.fillRect(i, 0, 1, 0); } for (i = 0; i < 24; i++) for (var k = -1; k < 15; k++) g.fillRect(k * 56 + 28 - i, i, 28, 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, 784, 3); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 20, 784, 4); }
    var NEEDLE = null; function needles() { var q, r, f, g, a, fr, o; NEEDLE = v.mk(56 * 16, 56 * 5); g = NEEDLE.getContext('2d'); g.imageSmoothingEnabled = true; for (q = 0; q < 2; q++) for (f = 0; f < 2; f++) for (r = 0; r < 16; r++) { fr = FR['bn' + q]; o = fr[f + 1]; a = r / 16 * TAU; g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), r * 56 + 28, (q * 2 + f) * 56 + 28); g.drawImage(IM[fr[0]], o[0], o[1], o[2], o[3], -o[4], -o[5], o[2], o[3]); } for (r = 0; r < 16; r++) { fr = FR.bnk; o = fr[1]; a = r / 16 * TAU; g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), r * 56 + 28, 252); g.drawImage(IM[fr[0]], o[0], o[1], o[2], o[3], -o[4], -o[5], o[2], o[3]); } g.setTransform(1, 0, 0, 1, 0, 0); }

    /* ---- events */
    var nBoom = 0;
    function tick() {
      nBoom = 0;
      var k, e, x, y, i, o, G = v.G, P = v.P, dt = v.dt, s;
      for (k = 0; k < v.nEvents; k++) {
        e = v.events[k]; if (e.type === 'on') { forget(); continue; } if (v.t - e.t > 1) continue; x = e.x * 2; y = e.y * 2;
        switch (e.type) {
          case 'boom': boom(x, y, e.a, e.n === 1 || ++nBoom > 1); break;
          case 'kill': if (e.a > 1) burst(3, x, y, 5, 160, 1.6); wrecked(e.s, x, y); break;
          case 'shot': shotT = 0.06; break;
          case 'hit': i = e.a >= 10 ? e.a - 10 : e.a; if (e.a >= 10) { flash(x + v.rnd(-8, 8), y + v.rnd(-6, 6), 0.09, WCOL[i], 0.6); burst(0, x, y, 2, 260, 0.25, 0.8); } else { flash(x, y, 0.08, WCOL[i], 0.34); part(0, x, y, v.rnd(-140, 140), v.rnd(60, 220), 0.2, 0.7); } if (ES[e.b]) { ES[e.b].hit = 0.1; ES[e.b].hx = x; ES[e.b].hy = y; } break;
          case 'deflect': flash(x, y, 0.07, 'blue', 0.3); break;
          case 'fire': flash(x, y, 0.1, e.b % 2 ? 'blue' : 'pink', 0.42); break;
          case 'dead': ringAt(x, y, 330, 0.6, 'blue', 0.9); burst(3, x, y, 14, 240, 2); break;
          case 'pickup': ringAt(x, y, 90, 0.35, e.s === 'W' ? WCOL[e.a] : 'gold', 0.8); burst(1, x, y, 10, 150, 0.6); break;
          case 'medal': flash(x, y, 0.1, 'gold', 0.3); break;
          case 'extend': ringAt(x, y, 140, 0.6, 'green', 0.8); break;
          case 'bomb': ringAt(x, y, 520, 0.8, 'fire', 1); ringAt(x, y, 330, 0.5, 'white', 0.8); flash(x, y, 0.3, 'white', 4); burst(0, x, y, 26, 700, 0.8, 1.5); break;
          case 'phase': if (e.s === 'typesetter') armOff(x, y); if (e.s === 'hive') hallP = 1; break;
          case 'bossDead': ringAt(x, y, 640, 1, 'white', 0.9); ball('booml', x, y, 1.7); for (i = 1; i < 14; i++) { k = i * 2.4; ball(i % 3 ? 'booml' : 'boomm', x + Math.cos(k) * (30 + i * 15) * 1.25, y + Math.sin(k) * (20 + i * 7), v.rnd(0.6, 1.4), i * 0.085 + v.rnd(0, 0.04)); } burst(2, x, y, 34, 460, 2, 1.6); burst(3, x, y, 24, 300, 2.6); if (e.s === 'typesetter') { WRECK.on = true; WRECK.t = 0; WRECK.x = x; WRECK.y = y + OY; rush(G); } break;
        }
      }
      if (!asked && (v.t > 1.5 || G.stage > 1)) lateAsk(); lateStep(); camStep(G, dt); tt += dt;
      for (i = 0; i < NP; i++) { o = P_[i]; if (!o.on) continue; o.t += dt; if (o.t >= o.m) { o.on = false; continue; } o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; if (o.k === 0) { o.vx *= 1 - 2.4 * dt; o.vy *= 1 - 2.4 * dt; } else if (o.k === 3) { o.vx *= 1 - 2 * dt; o.vy += (90 - o.vy) * 1.5 * dt; } else if (o.k === 4) { o.vy += 120 * dt; } else { o.vx *= 1 - 1.4 * dt; o.vy = o.vy * (1 - 1.2 * dt) + 60 * dt; } }
      for (i = 0; i < NB; i++) { o = B_[i]; if (!o.on) continue; o.t += dt; o.x += o.vx * dt; o.y += (o.vy + 26) * dt; if (o.t > 0 && o.t * o.fps >= o.len) o.on = false; }
      for (i = 0; i < NR; i++) if (R_[i].on && (R_[i].t += dt) >= R_[i].m) R_[i].on = false; for (i = 0; i < FL.length; i++) if (FL[i].on && (FL[i].t += dt) >= FL[i].m) FL[i].on = false;
      for (i = 0; i < 64; i++) { e = v.enemies[i]; s = ES[i]; if (!e.on) continue; if (s.id !== e.id) { s.id = e.id; s.x = e.x; s.y = e.y; s.a = 0; s.hit = 0; s.lit = 0; s.vx = 0; s.vy = 0; } if (dt > 0) { x = (e.x - s.x) / dt; y = (e.y - s.y) / dt; s.vx += (x - s.vx) * Math.min(1, dt * 14); s.vy += (y - s.vy) * Math.min(1, dt * 14); s.x = e.x; s.y = e.y; } if (s.hit > 0) s.hit -= dt; s.lit = s.hit > 0 || e.flash > 0 ? 1 : Math.max(0, s.lit - dt * 9); smokeOf(e, dt); }
      if (v.boss && v.boss.type === 'typesetter' && dt > 0) bossStep(v.boss, dt); bombStep(dt); fallStep(dt); wreckStep(dt); bossTick(v); if (shotT > 0) shotT -= dt;
      var foc = P.laser || v.keys.focus, sp = foc ? 34 : 56; for (i = 0; i < 4; i++) { x = P.x * 2 + (i % 2 ? 1 : -1) * (i < 2 ? sp : sp * 1.72); y = P.y * 2 + (i < 2 ? 12 : 30) + (foc ? -14 : 0); k = Math.min(1, dt * (i < 2 ? 16 : 11)); podX[i] += (x - podX[i]) * k; podY[i] += (y - podY[i]) * k; if (Math.abs(podX[i] - x) > 200 || Math.abs(podY[i] - y) > 200) { podX[i] = x; podY[i] = y; } }
    }

    /* ---- the world */
    function strip(c, off) {                                                       // off: strip pixels already below the field's foot
      var im = IM[5], y = H, a = off, n; while (y > 0) { if (a >= A0) { a = A0 + (a - A0) % LOOP; n = Math.min(y, STRIP - a); } else n = Math.min(y, A0 - a); c.drawImage(im, 0, STRIP - a - n, W, n, 0, y - n, W, n); y -= n; a += n; }
    }
    function sy(a, off) { var y = H - (a * 2 - off); if (off + H > A0 && a * 2 >= A0) { while (y > H + 200) y -= LOOP; } return y; }   // where a place of the strip (units up from its foot) is now
    function hash(n) { n = Math.sin(n * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); }
    function sheetOf(n) { return IM[FR[n][0]]; }
    /* clouds. sea: under the works, dense and rose at the gate; over them a few that pass, with their shadows. And a bank that stands where the city ends (SEAM: x, how far up the strip, size, which) */
    var SEAM = [[90, 1000, 1.0, 2], [610, 1010, 1.05, 3], [350, 972, 0.95, 2], [-10, 930, 1.05, 3], [700, 926, 1.05, 2], [210, 900, 0.95, 0], [520, 890, 1.0, 1]];
    function cloudAt(c, k, x, y, s, flip) { var r = FR.cloud[k + 1]; if (flip) { c.setTransform(-1, 0, 0, 1, x + SX, y + SY); c.drawImage(IM[4], r[0], r[1], r[2], r[3], -r[2] * s / 2, -r[3] * s / 2, r[2] * s, r[3] * s); c.setTransform(1, 0, 0, 1, SX, SY); } else c.drawImage(IM[4], r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); }
    function sea(c, off) { var z = off * 0.72, i, y, x, i0 = Math.floor((z - 260) / 104), i1 = Math.ceil((z + H + 260) / 104); for (i = i1; i >= i0; i--) { if (i * 104 > 1270) continue; y = H - (i * 104 - z); x = (hash(i * 1.9 + 3) * 0.44 + (i & 1 ? 0.56 : 0)) * W; c.globalAlpha = 1 - smooth(1000, 1270, i * 104); cloudAt(c, i % 3 === 0 ? 1 : 0, x, y, 1.15 + hash(i + 8) * 0.45, hash(i * 7.7) < 0.5); } c.globalAlpha = 1; }
    function seam(c, off) { var i, q, y; for (i = 0; i < SEAM.length; i++) { q = SEAM[i]; y = H - (q[1] - off * 1.0); if (y < -260 || y > H + 260) continue; c.globalAlpha = 0.96; cloudAt(c, q[3], q[0], y, q[2], i & 1); } c.globalAlpha = 1; }
    function many(z) { return z < 900 ? 0.5 : z < 2100 ? 0.42 : z < 3000 ? 0.3 : z < 3900 ? 0.34 : 0.2; }
    function clouds(c, off, shadow) {
      var z = off * 1.5, gap = 420, i0 = Math.floor((z - 400) / gap), i1 = Math.ceil((z + H + 400) / gap), i, q, y, x, s, k, r; for (i = i0; i <= i1; i++) { if (hash(i * 5.3 + 9) > many(off)) continue; q = hash(i * 3.7 + 9); y = H - (i * gap - z) + (hash(i + 18) - 0.5) * gap * 0.6; x = (hash(i * 1.9 + 9) * 1.24 - 0.12) * W; if (off > 1500) x = q < 0.5 ? x * 0.2 - 50 : W - x * 0.2 + 50; s = 0.72 + q * 0.4; k = (off < 700 ? 0 : 2) + (i & 1); r = FR.cloud[k + 1];
        if (shadow) { c.globalAlpha = 0.26; c.drawImage(DARK2, r[0] / 4, r[1] / 4, r[2] / 4, r[3] / 4, x + 90 - r[2] * s / 2, y + 130 - r[3] * s / 2, r[2] * s, r[3] * s); } else { c.globalAlpha = off < 700 ? 0.6 : 0.45; cloudAt(c, k, x, y, s, hash(i * 7.7 + 9) < 0.5); } } c.globalAlpha = 1;
    }
    /* the colour of the air, place by place: haze over the wheels far below, haze over the works. Strings are made once */
    var AIRS = [[0, 112, 50, 84, 0.72, 24, 10, 30, 0.27], [860, 112, 50, 84, 0.72, 24, 10, 30, 0.27], [1120, 14, 22, 66, 0.3, 6, 9, 34, 0.2], [1950, 14, 22, 66, 0.3, 6, 9, 34, 0.2], [2120, 4, 34, 58, 0.42, 3, 13, 28, 0.17], [2860, 4, 34, 58, 0.42, 3, 13, 28, 0.17], [3040, 6, 44, 40, 0.5, 4, 18, 18, 0.2], [3820, 6, 44, 40, 0.5, 4, 18, 18, 0.2], [4020, 66, 20, 18, 0.56, 20, 6, 10, 0.16], [9999, 66, 20, 18, 0.56, 20, 6, 10, 0.16]], AIRL = [], AIRH = [];
    (function () { var i, k = 0, z, u, a, b, m = function (n) { return (a[n] + (b[n] - a[n]) * u); }; for (i = 0; i < 280; i++) { z = i * 16; while (k < AIRS.length - 2 && AIRS[k + 1][0] <= z) k++; a = AIRS[k]; b = AIRS[k + 1]; u = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); AIRL.push('rgba(' + (m(1) | 0) + ',' + (m(2) | 0) + ',' + (m(3) | 0) + ',' + m(4).toFixed(3) + ')'); AIRH.push('rgba(' + (m(5) | 0) + ',' + (m(6) | 0) + ',' + (m(7) | 0) + ',' + m(8).toFixed(3) + ')'); } })();
    var PUFF = [[-150, 560], [120, 600], [-60, 690], [160, 700], [-168, 860], [130, 905], [60, 960], [-60, 1190], [56, 1240], [168, 1300], [-168, 1360], [150, 1530], [-150, 1610], [150, 1760], [-150, 1880], [140, 2110], [-146, 2230], [152, 2390], [-130, 2520]];
    function print(c, ya, yb, off) {                                              // the lines of type that run up the web
      var y0 = Math.round(sy(ya, off)), y1 = Math.round(sy(yb, off)), r = FR.print[1], th = r[3], o = Math.round(v.t * 150) % th, y = y0, h, a; if (y0 < 0 || y1 > H) return; for (; y > y1; y -= h) { a = ((y0 - y) + th * 40 - o) % th; h = Math.min(y - y1, th - a); if (h < 1) break; c.drawImage(sheetOf('print'), r[0], r[1] + th - a - h, r[2], h, 360 - r[2] / 2, y - h, r[2], h); }
    }
    function ground(c) {
      if (night && v.G.stage > 1) { nightGround(c); morning(c); return; }
      var off = Math.max(0, cam), p = IM[6], ph = p.height, y, i, n, a, x, t = v.t, q;
      c.imageSmoothingEnabled = false; y = (off * 0.42) % ph; for (y = y - ph; y < H; y += ph) if (y + ph > 0) c.drawImage(p, 0, Math.round(y)); c.imageSmoothingEnabled = true;
      x = Math.min(279, (off + 420) / 16 | 0); c.fillStyle = AIRL[x]; c.fillRect(-20, -20, W + 40, H + 40); if (off < 1650) sea(c, off); if (off > A0 - H) { c.globalCompositeOperation = lighter; for (i = 0; i < 3; i++) { y = (off * 0.42 + hash(i + 3) * 200 + i * 460) % 1380 - 210; glow(c, i ? 'fire' : 'red', 360 + (hash(i + 21) - 0.5) * 300, y, 230 + 14 * Math.sin(t * 1.3 + i), 0.34 * smooth(A0 - H, A0, off)); } c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      c.imageSmoothingEnabled = false; strip(c, Math.round(off)); c.imageSmoothingEnabled = true; off = Math.round(off); if (off < 1300) seam(c, off);
      for (i = 0; i < NOTES.length; i++) { n = NOTES[i]; if (n[0] === 'web') { y = sy(n[3], off); if (y > H + 200 || y < -300) continue; c.globalAlpha = 0.6; if (n[5]) { print(c, n[3], n[5], off); print(c, n[6], n[4], off); } else print(c, n[3], n[4], off); c.globalAlpha = 1; } else if (n[0] === 'gear') { y = sy(n[2], off); if (y < -60 || y > H + 60) continue; a = (t * 9 | 0) % 6; put(c, 'wgear', n[3] ? a : 5 - a, 360 + n[1] * 2, y); } }
      c.globalCompositeOperation = lighter;
      if (off > 60 && off < 2100) for (i = 0; i < 16; i++) { q = (hash(i + 40) * 460 + t * (i % 2 ? 26 : -20) * (0.7 + hash(i) * 0.7)) % 460; if (q < 0) q += 460; q += 530; if (Math.abs(q - 782) < 56) continue; y = sy(q, off); if (y < -20 || y > H + 20) continue; x = 360 + (i % 2 ? 9 : -9); glow(c, i % 2 ? 'gold' : 'red', x, y, 9, 0.75); }
      if (off + H > A0) for (i = 0; i < 18; i++) { q = (i * 142 - t * 84 + 1e5) % LOOP; y = q - 100; for (; y < H + 100; y += LOOP) for (n = -1; n < 2; n += 2) { if (H - y + off < A0 + 30) continue; c.globalAlpha = 0.26; c.drawImage(GLOW.fire, 360 + n * 196 - 12, y - 56, 24, 112); } }
      c.globalCompositeOperation = over_; c.globalAlpha = 1;
      if (FR.steam) for (i = 0; i < PUFF.length; i++) { y = sy(PUFF[i][1], off); if (y < -120 || y > H + 60) continue; for (n = 0; n < 3; n++) { a = (t * 0.45 + n / 3 + i * 0.37) % 1; c.globalAlpha = 0.5 * Math.min(1, a * 6) * (1 - a); putS(c, 'steam', a * (FR.steam.length - 1) | 0, 360 + PUFF[i][0] * 2 + a * 46, y - a * 70, 0.7 + a, 0.7 + a); } c.globalAlpha = 1; }
      clouds(c, off, true); clouds(c, off, false);
      c.fillStyle = AIRH[Math.min(279, (off + 420) / 16 | 0)]; c.fillRect(-20, -20, W + 40, H + 40);         // the air between us and it
      morning(c);
    }

    function sparks(c) { for (var i = 0, o, u; i < NP; i++) { o = P_[i]; if (!o.on || o.k > 1) continue; u = 1 - o.t / o.m; if (o.k === 0) { c.globalAlpha = Math.min(1, u * 1.8); putR(c, 'spark', 0, o.x, o.y, Math.atan2(o.vy, o.vx), o.s * (0.35 + 0.75 * u), o.s * (0.6 + 0.5 * u)); } else glow(c, 'fire', o.x, o.y, 9 * o.s * (0.5 + u), u); } }
    function rubble(c) { for (var i = 0, o, u; i < NP; i++) { o = P_[i]; if (!o.on || o.k < 2) continue; u = 1 - o.t / o.m; c.globalAlpha = Math.min(1, u * 3); if (o.k === 4) { c.globalAlpha = 0.85 * u; putS(c, 'smoke', Math.min(9, o.t / o.m * 10 | 0), o.x, o.y, o.s * (0.7 + o.t), o.s * (0.7 + o.t)); } else if (o.k === 2 && FR.junk) putR(c, 'junk', o.f % (FR.junk.length - 1), o.x, o.y, o.a, o.s, o.s); else if (o.k === 3 && FR.scrap) putR(c, 'scrap', (o.f + (o.t * 10 | 0)) % (FR.scrap.length - 1), o.x, o.y, o.a * 0.4, o.s, o.s); } c.globalAlpha = 1; }
    function balls(c) { var i, o; c.globalAlpha = 1 - 0.4 * crowd; for (i = 0; i < NB; i++) { o = B_[i]; if (o.on && o.t > 0) putR(c, o.n, Math.min(o.len - 1, o.t * o.fps | 0), o.x, o.y, o.q, o.s * o.z, o.s); } c.globalAlpha = 1; }
    function lights(c, k) { var i, o, u, n = 0; if (v.calm) k *= 0.5; for (i = 0; i < NB; i++) if (B_[i].on && B_[i].t > 0 && B_[i].t * B_[i].fps < B_[i].len * 0.4) n += B_[i].s; k /= 1 + 0.3 * n; for (i = 0; i < NB; i++) { o = B_[i]; if (!o.on || o.t <= 0) continue; u = o.t * o.fps / o.len; if (u < 0.6) glow(c, 'fire', o.x, o.y, o.lit, k * (1 - u / 0.6)); } }

    var FLAP = [0, 1, 2, 3, 2, 1];
    function enemyShade(c, e, s) { var k = 0, n = e.type, x = e.x * 2 + 30, y = e.y * 2 + 44; if (e.type === 'typesetter' && FR.tsbody) { shade(c, 'tsbody', hurt(e), e.x * 2 + 40, e.y * 2 + 66 + OY, 0, 0.92); return; } if (e.boss) { bossShade(c, e); return; } if (n === 'bracket' && e.a2 === -1) n = 'bracketR'; if (STAND[n]) { if (has(n)) { k = frameOf(e); x += n === 'fee' ? 0 : 4; } else n = STAND[n][0]; } if (FR[n]) shade(c, n, k, x, y, n === 'pen' ? penA(s) : 0, 0.86); }
    function penA(s) { return clamp(Math.atan2(-s.vx, Math.max(40, s.vy)), -1, 1); }
    function enemy(c, e, s) {
      var n = e.type, x = e.x * 2, y = e.y * 2, t = e.t, k = 0, a = 0, hot = s.lit * (v.calm ? 0.15 : 0.5); if (n === 'bracket' && e.a2 === -1) n = 'bracketR';
      if (n === 'typesetter' && FR.tsbody) { typesetter(c, e, s); return; }
      if (STAND[n]) { nightEnemy(c, e, s); return; }
      if (n === 'impact') { bossImpact(c, e, v); return; } if (n === 'hive') { bossPeer(c, e, v); return; }
      if (!FR[n]) { stand(c, e); return; }
      if (n === 'pen') { k = (t * 14 + e.i * 3 | 0) % 8; a = penA(s); c.globalCompositeOperation = lighter; glow(c, 'fire', x + Math.sin(a) * 40, y - Math.cos(a) * 40, 20 + 4 * Math.sin(t * 50), 0.9); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      else k = (t * 12 | 0) % (FR[n].length - 1);
      if (n === 'staple') { c.globalAlpha = 0.8; shade(c, n, k, x, y + 1, 0, 1.13); c.globalAlpha = 1; }   // steel over steel: a dark line round it
      if (a) putR(c, n, k, x, y, a, 1, 1); else put(c, n, k, x, y); if (n === 'staple') { c.globalCompositeOperation = lighter; c.globalAlpha = 0.3; put(c, n, k, x, y); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      if (n === 'bubble') { c.globalCompositeOperation = lighter; k = (t * 3.4 | 0) % 4; for (a = 0; a < 3; a++) if (a < k) glow(c, 'blue', x + (a - 1) * 22.4, y - 6, 16, 0.95); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      if (n === 'box' && e.drop) { c.globalCompositeOperation = lighter; glow(c, e.drop === 'W' ? WCOL[(v.t / 1.1 | 0) % 3] : PKC[e.drop] || 'gold', x + 17, y - 16, 17 + 4 * Math.sin(t * 6), 0.95); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      if (hot > 0.02) { c.globalCompositeOperation = lighter; c.globalAlpha = hot; if (a) putR(c, n, k, x, y, a, 1, 1); else put(c, n, n === 'bubble' ? (t * 12 | 0) % (FR[n].length - 1) : k, x, y); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
    }

    /* ---- the ship and what it fires */
    function beamAt(c, n, x, top, bot, w, sp) { var f = FR[n], r = f[1], o = (v.t * sp) % 128, y = bot, h, a; c.save && 0; for (y = bot + 0; y > top; y -= h) { a = ((bot - y) + 128 * 50 - o) % 128; h = Math.min(y - top, 128 - a); if (h <= 0.5) break; c.drawImage(IM[f[0]], r[0], r[1] + 128 - a - h, 96, h, x - w, y - h, w * 2, h); } }
    function arc(c, x0, y0, x1, y1, k) { var d = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), n = Math.max(1, Math.round(d / 130)), a = Math.atan2(y1 - y0, x1 - x0), i, px = x0, py = y0, qx, qy, l, b; for (i = 1; i <= n; i++) { l = i === n ? 0 : v.rnd(-16, 16); qx = x0 + (x1 - x0) * i / n - Math.sin(a) * l; qy = y0 + (y1 - y0) * i / n + Math.cos(a) * l; b = Math.sqrt((qx - px) * (qx - px) + (qy - py) * (qy - py)); putR(c, 'bolt', v.rand() * 4 | 0, px, py, Math.atan2(qy - py, qx - px), b / 128, k * (v.rand() < 0.5 ? 1 : -1)); px = qx; py = qy; } }
    function laser(c) {
      var P = v.P, G = v.G, L = G.level - 1, x = P.x * 2, y = P.y * 2 - 52, w, i, e, top; c.globalCompositeOperation = lighter;
      if (G.weapon === 0) { top = Math.max(0, P.top * 2); w = [30, 36, 42, 52][L]; c.globalAlpha = 0.55; c.drawImage(GLOW.red, 0, 63, 128, 2, x - w * 2.4, top, w * 4.8, y - top); c.globalCompositeOperation = over_; c.globalAlpha = 1 - 0.3 * crowd; beamAt(c, 'beam0', x, top, y, w * (1 + 0.05 * Math.sin(v.t * 60)), 1500); c.globalCompositeOperation = lighter; if (P.top > 0) { glow(c, 'fire', x, top, w * 3.2, 0.9 - 0.5 * crowd); c.globalAlpha = 1; putR(c, 'star', (v.t * 24 | 0) % 4, x, top, v.t * 5, w / 24, w / 24); } }
      else if (G.weapon === 2) { w = [22, 24, 30, 36][L]; c.globalAlpha = 0.5; c.drawImage(GLOW.green, 0, 63, 128, 2, x - w * 2.6, 0, w * 5.2, y); c.globalCompositeOperation = over_; c.globalAlpha = 1 - 0.3 * crowd; beamAt(c, 'beam2', x, 0, y, w, 1900); c.globalCompositeOperation = lighter; }
      else { c.globalAlpha = 1; if (v.locks.n) for (i = 0; i < v.locks.n; i++) { e = v.enemies[v.locks.i[i]]; arc(c, x, y, e.x * 2, e.y * 2, 1 + L * 0.22); glow(c, 'blue', e.x * 2, e.y * 2, 46, 0.8); c.globalAlpha = 1; putS(c, 'star', (v.t * 24 + i | 0) % 4, e.x * 2, e.y * 2, 0.8, 0.8); } else { arc(c, x, y, x - 60, y - 130, 0.9); arc(c, x, y, x + 60, y - 130, 0.9); } }
      glow(c, WCOL[G.weapon], x, y, 58 + 8 * Math.sin(v.t * 40), 0.95); c.globalAlpha = 1; putS(c, 'star', (v.t * 20 | 0) % 4, x, y, 0.8, 0.8); c.globalCompositeOperation = over_;
    }
    function shots(c) { var s = v.shots, i, k, f = v.calm ? 0 : (v.t * 20 | 0) % 2, n = s.n; c.globalAlpha = v.calm ? 0.5 : 0.88; for (i = 0; i < n; i++) if (s.on[i]) { k = s.kind[i]; if (k === 2) put(c, 's2', f, s.x[i] * 2, s.y[i] * 2); else putR(c, k ? 's1' : 's0', f, s.x[i] * 2, s.y[i] * 2, Math.atan2(s.vx[i], -s.vy[i]), 1, 1); } c.globalAlpha = 1; }
    var POD = ['podR', 'podB', 'podG'], PODC = ['fire', 'blue', 'green'];
    var push = 1;
    function ship(c) {
      var P = v.P, G = v.G, x = P.x * 2, y = P.y * 2, k = clamp(Math.round(P.bank * 2), -2, 2) + 2, f = v.calm ? 1 : (P.flame * 11 | 0) % 6, up = v.keys.u ? 1.3 : v.keys.d ? 0.75 : 1, col = WCOL[G.weapon], i, n = G.level > 2 ? 4 : 2, on = P.inv <= 0 || G.mode === 'outro' || (v.t * 15 | 0) % 2 === 0, bx = [14.5, 14, 14.5, 14, 14.5][k]; if (G.mode === 'outro' && G.endT > 2.6) up = 2.2; if (RUSH.on) up = 1.7; push += (up - push) * 0.16; up = push;
      c.globalCompositeOperation = lighter; glow(c, 'blue', x, y + 54, 60, 0.55); c.globalAlpha = 1; putS(c, 'flame', f, x, y + 34, 1.15, 0.9 * up); putS(c, 'flame', (f + 2) % 6, x - bx, y + 28, 0.8, 0.66 * up); putS(c, 'flame', (f + 4) % 6, x + bx, y + 28, 0.8, 0.66 * up); c.globalCompositeOperation = over_;
      for (i = 0; i < n; i++) { put(c, POD[G.weapon], (v.t * 7 + i * 2 | 0) % 6, podX[i], podY[i]); c.globalCompositeOperation = lighter; glow(c, PODC[G.weapon], podX[i], podY[i] + 4, 11 + 2 * Math.sin(v.t * 9 + i), 0.35); if (shotT > 0 && !v.calm) glow(c, PODC[G.weapon], podX[i], podY[i] - 20, 15, 0.8); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      if (!on) c.globalAlpha = 0.35; put(c, 'ship', k, x, y); c.globalAlpha = 1;
      if (P.inv > 0 && P.inv < 3.2 && G.mode === 'play') { c.globalCompositeOperation = lighter; c.globalAlpha = 0.28 + 0.12 * Math.sin(v.t * 14); c.drawImage(IM[FR.ring[0]], FR.ring[1][0], FR.ring[1][1], FR.ring[1][2], FR.ring[1][3], x - 62, y - 66, 124, 132); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      if (shotT > 0 && !v.calm) { c.globalCompositeOperation = lighter; glow(c, col, x, y - 54, 30, 0.6); c.globalAlpha = 0.9; putS(c, 'star', (v.t * 30 | 0) % 4, x, y - 57, 0.5, 0.5); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
    }
    function heart(c) { var P = v.P, x = P.x * 2, y = P.y * 2; if (!(P.laser || v.keys.focus) || P.dead > 0) return; c.fillStyle = '#0c0610'; c.beginPath(); c.arc(x, y, 10.5, 0, TAU); c.fill(); c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(x, y, 8.6, 0, TAU); c.fill(); c.fillStyle = '#0c0610'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.4 + 0.8 * Math.sin(v.t * 18), 0, TAU); c.fill(); }   // gold and white: pink is always theirs
    var BN = ['bs0', 'bs1', 'bb0', 'bb1'];
    function bullets(c) { var b = v.bullets, i, k, n = b.n, d;
      c.globalAlpha = 1; if (b.live) for (i = 0; i < n; i++) if (b.on[i]) { k = b.type[i]; if (k > 3) { c.drawImage(NEEDLE, b.rot[i] * 56, 224, 56, 56, (b.x[i] * 2 | 0) - 28, (b.y[i] * 2 | 0) - 28, 56, 56); continue; } d = FR.bdim[k > 1 ? 2 : 1]; c.drawImage(IM[1], d[0], d[1], d[2], d[3], (b.x[i] * 2 | 0) - d[4], (b.y[i] * 2 | 0) - d[5], d[2], d[3]); }     // first a little dark under all of them, then all of them
      var t = v.t * 14 | 0, f = (v.t * 10 | 0) % 2, F, r, im = IM[1]; for (i = 0; i < n; i++) if (b.on[i]) { k = b.type[i]; if (k > 3) { c.drawImage(NEEDLE, b.rot[i] * 56, ((k & 1) * 2 + f) * 56, 56, 56, (b.x[i] * 2 | 0) - 28, (b.y[i] * 2 | 0) - 28, 56, 56); continue; } F = FR[BN[k]]; r = F[(t + i) % (F.length - 1) + 1]; c.drawImage(im, r[0], r[1], r[2], r[3], (b.x[i] * 2 | 0) - r[4], (b.y[i] * 2 | 0) - r[5], r[2], r[3]); } }

    var crowd = 0;                                                                 // 0: room to look; 1: the field is full of bullets, and fire, beam and flashes step back
    function world(c) {
      crowd = smooth(70, 170, v.bullets.live);
      var i, e, o, G = v.G, P = v.P, sh = v.calm ? 0 : G.shake, alive = P.dead <= 0 && G.mode !== 'ending', E = v.enemies, u, m, x, y;
      SX = sh > 0 ? Math.round((v.rand() - 0.5) * sh * 16) : 0; SY = sh > 0 ? Math.round((v.rand() - 0.5) * sh * 16) : 0; c.fillStyle = '#070a1e'; c.fillRect(0, 0, W, H); c.setTransform(1, 0, 0, 1, SX, SY);
      ground(c); if (fade > 0) { c.globalAlpha = clamp(fade * 1.4, 0, 1); c.fillStyle = '#0a1030'; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; }   // only the ground changes behind it: what flies is always there
      if (crowd > 0.02 && night) { c.globalAlpha = 0.24 * crowd; c.fillStyle = '#05050f'; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; } c.globalCompositeOperation = lighter; lights(c, 0.5); c.globalCompositeOperation = over_; c.globalAlpha = 0.5;
      for (i = 0; i < 64; i++) if (E[i].on) enemyShade(c, E[i], ES[i]); if (alive) shade(c, 'ship', 2, P.x * 2 + 30, P.y * 2 + 46, 0, 0.84); c.globalAlpha = 1;
      nameCard(c);
      falling(c); bossFall(c); m = v.medals; if (FR.medal) for (i = 0; i < m.n; i++) if (m.on[i]) put(c, 'medal', (v.t * 16 + i * 3 | 0) % (FR.medal.length - 1), m.x[i] * 2, m.y[i] * 2);
      for (i = 0; i < 8; i++) { o = v.pickups[i]; if (o.on) pickup(c, o); }
      for (i = 0; i < 64; i++) if (E[i].on) enemy(c, E[i], ES[i]);
      rubble(c); shots(c); balls(c); if (alive && P.laser) laser(c); if (alive) ship(c);
      c.globalCompositeOperation = lighter; sparks(c); lights(c, 0.32 * (1 - 0.75 * crowd));
      for (i = 0; i < NR; i++) { o = R_[i]; if (!o.on) continue; u = o.t / o.m; x = o.r * (0.15 + 0.85 * (1 - (1 - u) * (1 - u))); c.globalAlpha = o.a * (1 - u) * (v.calm ? 0.45 : 1); m = FR.ring[1]; c.drawImage(IM[1], m[0], m[1], m[2], m[3], o.x - x, o.y - x, x * 2, x * 2); glow(c, o.col, o.x, o.y, x, 0.35 * (1 - u)); }
      for (i = 0; i < FL.length; i++) { o = FL[i]; if (!o.on) continue; u = (1 - o.t / o.m) * (v.calm ? 0.5 : 1); glow(c, o.col, o.x, o.y, 60 * o.s * (1.2 - 0.3 * u), u * (1 - 0.5 * crowd)); if (o.star) { c.globalAlpha = u; putS(c, 'star', (o.t * 40 | 0) % 4, o.x, o.y, o.s * 0.9, o.s * 0.9); } }
      c.globalCompositeOperation = over_; c.globalAlpha = 1; if (P.bombT > 0) bomb(c);
      if (v.beams.alpha > 0) { bossBeams(c, v); c.globalAlpha = 1; c.globalCompositeOperation = over_; }
      heart(c); bullets(c);
      for (i = 0; i < 20; i++) { o = v.texts[i]; if (!o.on) continue; for (u = 0, x = 0; x < 20; x++) { m = v.texts[x]; if (x !== i && m.on && Math.abs(m.x - o.x) < 40 && Math.abs(m.y - o.y) < 12 && Math.abs(m.life - o.life) < 0.3 && (m.life < o.life || (m.life === o.life && x < i))) u++; } if (o.life > 0.3 || (v.t * 20 | 0) % 2) text(c, o.s, clamp(o.x * 2, o.s.length * 8 + 8, W - o.s.length * 8 - 8), o.y * 2 - u * 20, 16, o.s === 'PHASE BREAK' ? 'white' : o.col === '#ff6b7a' ? 'red' : o.col === '#34d399' ? 'green' : o.col === '#8ad4ff' || o.col === '#60a5fa' ? 'blue' : 'gold', 'c'); }
    }
    var PKW = ['pickR', 'pickB', 'pickG'], PKN = { P: 'pickP', S: 'pickS', B: 'pickX', '1': 'pick1' }, PKC = { P: 'fire', S: 'blue', B: 'white', '1': 'green' };
    function pickup(c, o) { var x = o.x * 2, y = o.y * 2 + Math.sin(o.t * 4) * 3, w = Math.floor(o.t / 1.1) % 3, n = o.kind === 'W' ? PKW[w] : PKN[o.kind] || 'pickP'; c.globalCompositeOperation = lighter; glow(c, o.kind === 'W' ? WCOL[w] : PKC[o.kind] || 'gold', x, y, 52 + 6 * Math.sin(o.t * 7), 0.75); c.globalCompositeOperation = over_; c.globalAlpha = 1; put(c, n, (o.t * 8 | 0) % 6, x, y); }

    /* ---- the bomb: the printer's flower. Twelve pen nibs round a wax seal open over the page, and everything burns */
    var bombN = 0;
    function bombStep(dt) { var P = v.P, age = 1.9 - P.bombT, a, r, x, y; if (P.bombT <= 0) { bombN = 0; return; } while (bombN < age * 17 && age < 1.45) { bombN++; a = bombN * 2.4; r = 90 + 330 * Math.min(1, age / 0.9) * (0.5 + 0.5 * hash(bombN)); x = clamp(360 + Math.cos(a) * r, 40, 680); y = 400 + Math.sin(a) * r * 1.1; ball(bombN % 3 ? 'boomm' : 'booml', x, y, v.rnd(1, 1.35)); burst(0, x, y, 4, 520, 0.5, 1.3); } }
    function bomb(c) {
      var P = v.P, age = 1.9 - P.bombT, g = Math.min(1, age / 0.5), e = 1 - (1 - g) * (1 - g), x = P.bombX * 2 + (360 - P.bombX * 2) * e, y = P.bombY * 2 + (H * 0.42 - P.bombY * 2) * e, out = Math.min(1, P.bombT / 0.45), s = (0.3 + 1.05 * e) * (1 + 0.35 * (1 - out)), k = v.calm ? 0.2 : 1, a = (age * 2.6 + 1.5 * e) * k, q = 1 - out, i;
      c.globalCompositeOperation = lighter; glow(c, 'red', x, y, 620 * e, 0.8 * out); glow(c, 'fire', x, y, 420 * e, 0.8 * out); c.globalAlpha = 0.4 * out; putR(c, 'star', 1, x, y, v.t * 0.7, 9 * e, 9 * e); putR(c, 'star', 2, x, y, -v.t * 0.5, 7 * e, 7 * e); c.globalCompositeOperation = over_; c.globalAlpha = Math.min(1, out * 1.1) * Math.min(1, age * 8); putR(c, 'bloom', 0, x, y, 0.26 - a * 0.7, s * (1.3 + q), s * (1.3 + q)); putR(c, 'bloom', 0, x, y, a, s * (1.02 + 0.5 * q), s * (1.02 + 0.5 * q)); putS(c, 'bheart', 0, x, y, s * 1.12, s * 1.12);
      c.globalCompositeOperation = lighter; c.globalAlpha = 0.34 * out; putR(c, 'bloom', 0, x, y, a, s * (1.02 + 0.5 * q), s * (1.02 + 0.5 * q)); glow(c, 'fire', x, y, (120 + 14 * Math.sin(v.t * 14)) * s, 0.55 * out); for (i = 0; i < 12; i++) glow(c, i & 1 ? 'fire' : 'gold', x + Math.sin(i * Math.PI / 6 + a) * 132 * s, y - Math.cos(i * Math.PI / 6 + a) * 132 * s, 26 * s, 0.8 * out); c.globalCompositeOperation = over_; c.globalAlpha = 1;
    }

    /* ---- THE TYPESETTER, put together from its parts. M: a place on the model (units) to field pixels */
    var KEYS = [], bossId = -1, carX = 0, keyT = [], keyN = 0, lastFired = 0, recoil = [0, 0]; (function () { for (var r = 0, i; r < 3; r++) for (i = 0; i < 12 - r; i++) { KEYS.push([(-49.5 + i * 9 + r * 4.5) * 2, -2 * ((-6 - r * 8.4) * 0.913 + (13 - r * 2.2) * 0.408)]); keyT.push(0); } })();
    var WOUND = [[-92, 18], [8, 15], [-96, -8], [57, 9], [-47, -17], [72, -34], [38, -24], [108, 14]], OY = 10, was = 0, ARM = { on: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, t: 0, n: 0 }, WRECK = { on: false, x: 0, y: 0, t: 0 };
    function hurt(e) { return e.dying > 0 || (e.phase && e.hp < e.mhp * 0.35) ? 2 : e.phase ? 1 : 0; }          // 0 whole, 1 the left arm gone, 2 nearly done
    function armOff(x, y) { ARM.on = true; ARM.x = x - 206; ARM.y = y - 4; ARM.vx = -40; ARM.vy = -150; ARM.a = 0; ARM.t = 0; ARM.n = 0; ball('booml', x - 176, y + 6, 1.15, 0.03); ball('boomm', x - 226, y - 34, 1, 0.12); burst(0, x - 176, y, 18, 560, 0.7, 1.3); burst(2, x - 176, y, 9, 340, 1.4, 1.3); ringAt(x - 176, y, 240, 0.5, 'fire', 0.7); }
    /* what comes off does not vanish: it falls, turning, smaller and darker, to the works below */
    function fallStep(dt) {
      var o = ARM, k; if (o.on) { o.t += dt; o.vy += 330 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a -= (1.4 + o.t) * dt; while (o.n < o.t * 24) { o.n++; part(4, o.x + v.rnd(-14, 14), o.y + v.rnd(-14, 14), v.rnd(-16, 16), v.rnd(-30, 10), 0.9, 1.3 * (1 - o.t * 0.36)); if (o.n % 3 === 0) part(1, o.x, o.y, v.rnd(-70, 70), v.rnd(-90, 50), 0.6, 1); } if (o.t > 1.75) { o.on = false; ball('boomm', o.x, o.y, 0.6); burst(2, o.x, o.y, 5, 120, 0.8, 0.6); } }
      o = WRECK; if (o.on) { k = o.t; o.t += dt; o.y += camV; for (var i = -1; i < 2; i += 2) if (v.rand() < dt * 22) part(4, o.x + i * (110 + o.t * 60) + v.rnd(-60, 60), o.y + o.t * 50 + v.rnd(-20, 20), v.rnd(-20, 20), -60, 1.1, 1.5); if ((k * 4 | 0) !== (o.t * 4 | 0)) ball('boomm', o.x + v.rnd(-190, 190), o.y + o.t * 50, 0.8 - o.t * 0.2); if (o.t > 2) { o.on = false; for (i = -1; i < 2; i += 2) { ball('booml', o.x + i * 200, o.y + 90, 0.6); flash(o.x + i * 200, o.y + 90, 0.2, 'fire', 1.6); } } }
    }
    function falling(c) { var o = ARM, u; wrecks(c); if (o.on) { u = o.t / 1.75; putR(c, 'tsarm', 0, o.x, o.y, o.a, -(1 - 0.6 * u), 1 - 0.6 * u); } o = WRECK; if (o.on) { u = o.t / 2; c.globalAlpha = 1 - smooth(0.8, 1, u); halves(c, o.x, o.y + o.t * o.t * 30, 84 + o.t * 90, 0.22 + o.t * 0.26, 1 - 0.5 * u, 2); c.globalAlpha = 1; } }
    /* the two halves of it, gap apart, leaning outwards */
    function halves(c, x, y, gap, lean, s, g) { var i, r = FR.tsbody[3], a, d; for (i = 0; i < 2; i++) { d = i ? 1 : -1; a = d * lean; c.save(); c.translate(x + d * gap * 0.5, y); c.rotate(a); c.scale(s, s); c.translate(d * 120, 0); c.translate(-d * 120, 0); c.drawImage(HALF[i], -r[4], -r[5]); put(c, 'tsgear', g, d * 196, -16); if (i) put(c, 'tsstump', 0, 144, 59); else put(c, 'tsgun', 5, -144, 59); c.restore(); } }
    var BARS = {};
    function bossBar(c, e) {                                                      // along the upper edge, over everything: the name in a dark plate, then the tube, then a stud for each phase to come
      var y = 3, m = e.def.phases.length - 1, n = m - e.phase, k, u = e.hp / e.mhp, x1 = W - 8, s = e.def.name, x0 = s.length * 16 + 22, b = BARS[s] || (BARS[s] = gauge(x1 - m * 20 - 4 - x0, 22)); c.fillStyle = 'rgba(4,5,18,.82)'; c.fillRect(0, 0, W, 28); c.fillStyle = '#8a4a14'; c.fillRect(0, 28, W, 2); drawGauge(c, b, x0, y, u, u < 0.25 && (v.t * 3 | 0) % 2 && !v.calm ? 3 : n ? 0 : 1); text(c, s, 10, y + 3, 16, 'gold'); for (k = 0; k < n; k++) { c.fillStyle = '#2a0d05'; c.fillRect(x1 - 22 - k * 20, y + 3, 16, 16); c.fillStyle = '#f0a83a'; c.fillRect(x1 - 20 - k * 20, y + 5, 12, 12); c.fillStyle = '#fff0b8'; c.fillRect(x1 - 18 - k * 20, y + 7, 5, 5); }
    }
    function bossStep(e, dt) {
      var c = e.a % 6.6, want, i, x = e.x * 2, y = e.y * 2 + OY, d, hurtN, st = hurt(e); if (bossId !== e.id) { bossId = e.id; was = 0; carX = 0; lastFired = e.fired; recoil[0] = recoil[1] = 0; }
      if (e.dying > 0) want = carX; else if (e.phase === 0 && !(e.lt > 0)) want = c < 3.2 ? 30 - 60 * Math.floor(c / 0.52) / 6 : c < 6.2 ? 30 * Math.cos((c - 3.2) / 3 * TAU) : 30; else want = e.lt > 0 ? 20 * Math.sin(v.t * 30) : 30 - 60 * ((v.t * 1.7) % 1);
      carX += (want - carX) * Math.min(1, dt * (want > carX + 20 ? 16 : 11));
      if (e.fired !== lastFired) { lastFired = e.fired; for (i = 0; i < 3; i++) keyT[v.rand() * KEYS.length | 0] = 0.13; if (e.phase === 0 && c < 3.2) { i = e.fired % 2 ? 0 : 1; recoil[i] = 0.16; flash(x + (i ? 144 : -144), y + 74, 0.13, 'pink', 0.8); } } if (e.phase && e.y >= e.ty && v.rand() < dt * 22) keyT[v.rand() * KEYS.length | 0] = 0.12;
      for (i = 0; i < KEYS.length; i++) if (keyT[i] > 0) keyT[i] -= dt; for (i = 0; i < 2; i++) if (recoil[i] > 0) recoil[i] -= dt;
      if (v.rand() < dt * 9) { i = v.rand() < 0.5 ? -1 : 1; part(4, x + i * (80 + 28 * (v.rand() * 3 | 0)), y - 100, v.rnd(-14, 14), -60, 0.9, 0.9); }
      if (st === 2 && was < 2) { was = 2; ball('booml', x + 150, y + 56, 1); ball('boomm', x + 216, y - 30, 1, 0.1); ball('boomm', x + 80, y + 10, 0.9, 0.2); ball('booms', x - 90, y + 30, 1.2, 0.28); burst(2, x + 150, y + 56, 12, 380, 1.4, 1.2); burst(0, x + 150, y + 56, 16, 560, 0.6, 1.2); ringAt(x + 150, y + 56, 190, 0.45, 'fire', 0.7); }
      hurtN = (st ? 3 : 0) + (st > 1 ? 4 : 0) + (e.dying > 0 ? 1 : 0); for (i = 0; i < hurtN; i++) if (v.rand() < dt * 9) { d = WOUND[i]; part(4, x + d[0] * 2, y - d[1] * 2 - 14, v.rnd(-20, 20), v.rnd(-120, -50), 1.1, 1.2); if (v.rand() < 0.5) part(1, x + d[0] * 2, y - d[1] * 2 - 14, v.rnd(-60, 60), v.rnd(-160, 40), 0.7, 1); }
      if (st && v.rand() < dt * 7) burst(0, x - 196, y - 12, 4, 260, 0.3, 0.7);          // the bare wheel grinds
      if (e.dying > 0 && v.rand() < dt * 6) { d = clamp((2.6 - e.dying) / 2.6, 0, 1); ball(v.rand() < 0.6 ? 'boomm' : 'booms', x + (v.rand() < 0.5 ? v.rnd(-26, 26) : v.rnd(-210, 210)), y + v.rnd(-90, 80) + d * 24, v.rnd(0.7, 1.3)); }
      if (e.lt > 1.2 && v.rand() < dt * 8) ball(v.rand() < 0.4 ? 'booml' : 'boomm', x + v.rnd(-150, 150), y + v.rnd(-80, 50), v.rnd(0.7, 1.1));
    }
    function typesetter(c, e, s) {
      var j = e.dying > 0 && !v.calm ? 4 : 0, b = hurt(e), d = e.dying > 0 ? clamp((2.6 - e.dying) / 2.6, 0, 1) : 0, x = Math.round(e.x * 2 + (j ? v.rnd(-j, j) : 0)), y = Math.round(e.y * 2 + OY + d * 24), i, k, g = (v.t * (b ? 14 : 8) | 0) % 6, lit = s ? s.lit : 0, pass, a, gx, gy, p = 0.5 + 0.5 * Math.sin(v.t * (b ? 13 : 6)), wob = b ? 3 * Math.sin(v.t * 21) : 0, w2 = b ? 2.4 * Math.cos(v.t * 27) : 0, open = smooth(0.18, 0.85, d);
      if (d > 0.18) {                                                              // it breaks in two over the furnace
        c.globalCompositeOperation = lighter; glow(c, 'fire', x, y, 90 + 120 * open, 0.9); glow(c, 'white', x, y - 20, 40 + 60 * open, 0.8); c.globalCompositeOperation = over_; c.globalAlpha = 1; halves(c, x, y, 10 + 74 * open, 0.02 + 0.2 * open, 1, g); putR(c, 'tscar', 1, x + carX * 2 - open * 40, y - 92 - open * 44, -0.24 * open, 1, 1);
        c.globalCompositeOperation = lighter; for (i = 0; i < 7; i++) glow(c, i & 1 ? 'fire' : 'gold', x + CRACK[i + 1][1] * 0.6, y - 100 + i * 32, 20 + 26 * open + 6 * p, 0.8); c.globalCompositeOperation = over_; c.globalAlpha = 1; return; }
      for (pass = 0; pass < (lit > 0.02 ? 2 : 1); pass++) { if (pass) { c.globalCompositeOperation = lighter; c.globalAlpha = lit * (v.calm ? 0.1 : 0.18); }
        put(c, 'tsbody', b, x, y); put(c, 'tsgear', g, x - 196 + wob, y - 16 + w2); if (b < 2 || (v.t * 3 | 0) % 3) put(c, 'tsgear', 5 - g, x + 196, y - 16); else put(c, 'tsgear', 0, x + 196, y - 15); if (!pass) for (i = 0; i < KEYS.length; i++) if (keyT[i] > 0) { c.globalAlpha = 0.55; c.fillStyle = '#05060f'; c.beginPath(); c.arc(x + KEYS[i][0], y + KEYS[i][1], 6, 0, TAU); c.fill(); c.globalAlpha = 1; }
        put(c, 'tscar', b > 1 ? 1 : 0, x + carX * 2, y - 92);
        for (i = 0; i < 2; i++) { gx = x + (i ? 144 : -144); gy = y + 59; if (i && b > 1) { put(c, 'tsstump', 0, gx, gy); continue; } a = Math.atan2(v.P.x * 2 - gx, Math.max(30, v.P.y * 2 - gy)); k = clamp(Math.round(a / 0.3), -3, 3); put(c, 'tsgun', k + 3, gx - Math.sin(k * 0.3) * (recoil[i] > 0 ? 7 : 0), gy - Math.cos(k * 0.3) * (recoil[i] > 0 ? 7 : 0)); } }
      c.globalCompositeOperation = lighter; if (lit > 0.02 && s) glow(c, 'gold', s.hx, s.hy, 90, lit * (v.calm ? 0.12 : 0.34));
      gy = y - 38; glow(c, b ? 'gold' : 'red', x, gy, (b ? 74 : 46) + 12 * p, b ? 0.95 : 0.7); if (b) glow(c, 'white', x, gy, 34 + 8 * p, 0.8); if (!b && e.snd) glow(c, 'blue', x, gy, 60, 0.8); for (i = -1; i < 2; i += 2) for (k = 0; k < 3; k++) { if ((i < 0 && b && k === 2) || (b > 1 && k === 1)) continue; glow(c, 'fire', x + i * (80 + k * 28), y - 97, 15 + 4 * Math.sin(v.t * 23 + k * 2 + i), 0.75); } if (b > 1) { glow(c, 'fire', x + 144, gy + 97, 30 + 6 * p, 0.7); for (i = 3; i < 7; i++) if (i !== 5) glow(c, 'fire', x + WOUND[i][0] * 2, y - WOUND[i][1] * 1.83 - 10, 26 + 8 * Math.sin(v.t * 11 + i * 2), 0.42); }
      for (i = 0; i < KEYS.length; i++) if (keyT[i] > 0) glow(c, 'gold', x + KEYS[i][0], y + KEYS[i][1], 13, 0.7);
      c.globalCompositeOperation = over_; c.globalAlpha = 1;
      if (e.phase === 1 && !(e.lt > 0) && !(e.dying > 0) && e.ft > 1) { c.globalCompositeOperation = lighter; c.globalAlpha = (e.ft - 1) * 1.5; k = FR.ring[1]; a = 60 + (1.5 - e.ft) * 60; c.drawImage(IM[1], k[0], k[1], k[2], k[3], e.a2 * 2 - a, e.y * 2 + 80 - a, a * 2, a * 2); glow(c, 'green', e.a2 * 2, e.y * 2 + 80, a, (e.ft - 1) * 1.6); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
    }
    /*NIGHTPART*/
    /*BOSSES*/
    /*OVER*/
    return { scale: 2, fit: 'smooth', ready: function () { if (bad) throw new Error('no picture: ' + bad); return got === FILES.length && build(); }, tick: tick, world: world, over: over, panels: panels, narrow: narrow, flash: whiteout };
  };
})();
