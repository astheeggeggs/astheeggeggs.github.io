/* SHMUP32A.JS: the shooter PAINTED (?shmup32=a). A skin of shmup.js: it only draws; the interface is .dev/shmup32/HOOK.md.
   MADE BY .dev/shmup32/a/build.mjs from .dev/shmup32/a/skin.js: change it there. All pictures are painted by code in that folder. The place, the cast, the light: DESIGN.md there. ES5. */
(function () {
  'use strict';
  window.Shmup32 = function (v) {
    var F = 'FRAMES', G0 = 'GROUND', W = 360, H = 480, TAU = Math.PI * 2, DIR = v.base + '../shmup32/a/';
    var at = new Image(), gr = new Image(), left = 2, failed = '', ok = false, AT = null, WH = null, DK = null;
    at.onload = gr.onload = function () { left--; }; at.onerror = gr.onerror = function () { failed = 'a picture did not load'; };
    at.src = DIR + 'atlas.webp?' + 'STAMP'; gr.src = DIR + 'ground.webp?' + 'STAMP';   /* the picture and its table belong together: a new build is a new name */
    /* the second picture: PEER REVIEW and all that is behind it. Asked for once the first two are in use; until it is there the last boss is whole and unhurt over the night sky, and nobody waits */
    var la = null, LT = null, WL = null;
    function fetchLast() {
      if (la) return; la = new Image();
      la.onload = function () { try { if (la.width !== 'LASTW' || la.height !== 'LASTH') return; var c = mk(la.width, la.height); c.getContext('2d').drawImage(la, 0, 0); if (mark(la)) { WL = white(la, G0.last); LT = c; } } catch (e) { LT = null; } };
      la.src = DIR + 'last.webp?' + 'STAMP';
    }
    function white(im, h) { var c = mk(im.width, h), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.8; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, h); return c; }
    /* a frame of either picture; one of the second is left out while that is not there */
    function D(c, f, x, y) { if (!f[6]) S(c, f, x, y); else if (LT) T(c, LT, f, x, y); }
    function mk(w, h) { return v.mk(w, h); }
    function tinted(col, a) { var c = mk(at.width, at.height), x = c.getContext('2d'); x.drawImage(at, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }
    /* one frame of the atlas with its foot at x, y. S: as painted; T: from another sheet (white when hit, dark for shadows) */
    function S(c, f, x, y) { c.drawImage(AT, f[0], f[1], f[2], f[3], (x - f[4]) | 0, (y - f[5]) | 0, f[2], f[3]); }
    function T(c, s, f, x, y) { c.drawImage(s, f[0], f[1], f[2], f[3], (x - f[4]) | 0, (y - f[5]) | 0, f[2], f[3]); }
    function R(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
    function clamp(a, b, d) { return a < b ? b : a > d ? d : a; }

    /* ---------------------------------------------------------- what flies about for a moment: fixed pools */
    var FXN = 170, fx = [], fi = 0, BN = 150, bits = [], bi = 0, WVN = 14, wv = [], wi = 0, bigT = -9, i;
    for (i = 0; i < FXN; i++) fx.push({ f: null, a: 0, n: 0, t: 0, fps: 20, x: 0, y: 0, vx: 0, vy: 0, z: 0 });
    for (i = 0; i < BN; i++) bits.push({ t: 0, k: 0, r: 0, x: 0, y: 0, vx: 0, vy: 0, w: 0, d: 0 });
    for (i = 0; i < WVN; i++) wv.push({ t: -1, x: 0, y: 0, r0: 0, r1: 0, len: 1, cold: 0 });
    /* f: a list of frames, from a, n of them; z: 1 a thing in the air, 2 the glow on what is near, 3 rays; 2 and 3 are light, added to the picture */
    function puff(f, a, n, fps, x, y, vx, vy, z, delay) { var o = fx[fi]; fi = (fi + 1) % FXN; o.f = f; o.a = a; o.n = n; o.fps = fps; o.x = x; o.y = y; o.vx = vx || 0; o.vy = vy || 0; o.z = z || 0; o.t = -(delay || 0); return o; }
    /* debris waits a moment, so that it flies out of the fire instead of lying on it */
    function bit(k, x, y, sp) { var o = bits[bi], a = v.rnd(0, TAU), s = v.rnd(0.35, 1) * sp; bi = (bi + 1) % BN; o.d = 0.085; o.t = v.rnd(0.5, 1.15); o.k = k; o.r = v.rnd(0, 8); o.w = v.rnd(-22, 22); o.x = x + Math.cos(a) * 9; o.y = y + Math.sin(a) * 9; o.vx = Math.cos(a) * s; o.vy = Math.sin(a) * s - sp * 0.3; }
    /* a shock wave: two pixels of light, growing and gone */
    function wave(x, y, r0, r1, len, delay, cold) { var o = wv[wi]; wi = (wi + 1) % WVN; o.t = -(delay || 0) - 0.0001; o.on = true; o.x = x; o.y = y; o.r0 = r0; o.r1 = r1; o.len = len; o.cold = cold || 0; }
    function ring(c, x, y, r, w) { var d, a, b, q = r - w; for (d = -(r | 0); d <= r; d++) { a = Math.sqrt(r * r - d * d) + 0.5 | 0; b = d * d < q * q ? Math.sqrt(q * q - d * d) + 0.5 | 0 : 0; if (b) { c.fillRect(x - a, y + d, a - b, 1); c.fillRect(x + b, y + d, a - b, 1); } else c.fillRect(x - a, y + d, a * 2, 1); } }
    function waves(c) { var k, o, u, r, j; for (k = 0; k < WVN; k++) { o = wv[k]; if (!o.on || o.t < 0) continue; u = o.t / o.len; r = o.r0 + (o.r1 - o.r0) * (1 - (1 - u) * (1 - u)); j = (1 - u) * (v.calm ? 0.45 : 0.85); x_(c, o, r | 0, j, u); } c.globalAlpha = 1; }
    function x_(c, o, r, j, u) { c.globalAlpha = j; c.fillStyle = o.cold ? '#b4fce8' : u < 0.3 ? '#fff8e0' : '#ffc890'; ring(c, o.x | 0, o.y | 0, r, 2); if (r > 14) { c.globalAlpha = j * 0.35; c.fillStyle = o.cold ? '#147890' : '#d04a22'; ring(c, o.x | 0, o.y | 0, r - 2, 3 + r * 0.05 | 0); } }
    function boom(x, y, size, kind, many) {
      var k, n;
      if (many) { if (v.calm && v.t - bigT < 0.35 && v.t >= bigT) { puff(F.smoke, 0, 7, 12, x, y, 0, -20, 1); return; } bigT = v.t; puff(size > 2 ? F.fireL : F.fireM, 0, size > 2 ? 17 : 13, 16, x, y, 0, -10, 1, v.rnd(0, 0.25)); for (k = 0; k < 4; k++) bit((v.rand() * 6) | 0, x, y, 150); return; }
      if (size <= 1) puff(F.fireS, v.rand() < 0.5 ? 0 : 9, 9, 22, x, y, 0, -8, 1);
      else if (size === 2) { puff(F.fireM, v.rand() < 0.5 ? 0 : 13, 13, 21, x, y, 0, -10, 1); wave(x, y, 12, 64, 0.34); }
      else { puff(F.fireL, 0, 17, 17, x, y, 0, -9, 1); if (!(v.boss && v.boss.dying > 0)) wave(x, y, 22, 104, 0.42); for (k = 0; k < 4; k++) puff(F.fireS, k & 1 ? 0 : 9, 9, 17, x + v.rnd(-34, 34), y + v.rnd(-28, 28), 0, -8, 1, 0.16 + k * 0.1); }
      if (size > 1) puff(F.star, size > 2 ? (v.rand() * 2) | 0 : 2, 1, 26, x, y, 0, 0, 3);
      puff(F.glow, size > 1 ? 0 : 1, 1, size > 2 ? 3 : 5, x, y, 0, 0, 2);
      n = size === 1 ? 4 : size === 2 ? 8 : 12; for (k = 0; k < n; k++) bit(kind === 'red' && k % 3 === 0 ? 4 : v.rand() < 0.45 ? 0 : (v.rand() * 6) | 0, x, y, 80 + size * 48);
    }
    function kindOf(ty) { return ty === 'pen' || ty === 'bracketR' ? 'red' : ''; }

    /* ---------------------------------------------------------- each enemy's own memory */
    var mem = [], ship = { bank: 0, muz: 0, mw: 0, look: 0, x: 180, y: 420, was: 0 }, hitT = 0, gv = 0, gmode = 0, puffT = 0, glowT = -9;
    for (i = 0; i < 64; i++) mem.push({ id: -1, x: 0, y: 0, vx: 0, vy: 0, rec: 0, sm: 0 });
    function reset() { var k; rm = 0; ry = -60; dy = -99; hv.id = -1; hv.d = 0; hv.hat = 0; hv.rain = 0; for (k = 0; k < PLN; k++) plates[k].t = 0; for (k = 0; k < FXN; k++) fx[k].f = null; for (k = 0; k < BN; k++) bits[k].t = 0; for (k = 0; k < WVN; k++) wv[k].on = false; for (k = 0; k < 64; k++) mem[k].id = -1; ship.look = 1.6; gv = 0; gmode = 0; leave = 0; seam = -99; vs = 41; chute.on = false; for (k = 0; k < SMN; k++) sm[k].t = -1; }

    function tick(v) {
      var k, e, o, m, dt = v.dt, G = v.G, P = v.P;
      for (k = 0; k < v.nEvents; k++) {
        e = v.events[k]; if (e.type === 'on') { reset(); continue; } if (v.t - e.t > 0.6) continue;
        if (e.type === 'boom') boom(e.x, e.y, e.a > 3 ? 3 : e.a, '', e.b === 1 && e.a > 3);
        else if (e.type === 'kill') { if (e.s === 'bubble') { boom(e.x, e.y, 3, ''); for (m = 0; m < 10; m++) bit(0, e.x + v.rnd(-20, 20), e.y + v.rnd(-14, 14), 120); } else for (m = 0; m < 4; m++) bit(kindOf(e.s) ? 4 : 3, e.x, e.y, 110); }
        else if (e.type === 'shot') { ship.muz = 0.07; ship.mw = e.a; }
        else if (e.type === 'hit') { m = e.a > 9 ? e.a - 10 : e.a; puff(F.hit, m * 4, 4, 26, e.x + v.rnd(-3, 3), e.y - 2, 0, 0, 1); }
        else if (e.type === 'deflect') { if (v.rand() < 0.4) puff(F.hit, 12, 4, 26, P.x + v.rnd(-6, 6), e.y + 40, 0, 30, 1); }
        else if (e.type === 'phase' && e.s === 'typesetter') breakUp(e.x, e.y);
        else if (e.type === 'phase' && e.s === 'impact') breakUp(e.x, e.y);
        else if (e.type === 'phase' && e.s === 'hive') { hv.hat = 1; breakUp(e.x, e.y, e.a > 3 ? 2 : 1); for (m = 0; m < 16; m++) flying(e.x + v.rnd(-60, 60), e.y + v.rnd(-40, 30), 170, 3); }
        else if (e.type === 'bossDead' && e.s === 'hive') { lastWords(e.x, e.y); chute.k = 1; hv.rain = 4; for (m = 0; m < 34; m++) flying(e.x + v.rnd(-60, 60), e.y + v.rnd(-40, 40), 330, m % 4 ? 3 : 2); }
        else if (e.type === 'bossDead' && e.s === 'impact') lastWords(e.x, e.y, 1);
        else if (e.type === 'bossDead' && e.s === 'typesetter') { lastWords(e.x, e.y); chute.k = 0; }
        else if (e.type === 'bomb') { bm.x = e.x; bm.y = e.y; bm.hit = 0; }
        else if (e.type === 'fire') { o = near(e.x, e.y); if (o) o.rec = 0.16; if (!v.boss || v.t - glowT > 0.25 || v.t < glowT) { glowT = v.t; puff(F.glow, 1, 1, 9, e.x, e.y, 0, 0, 2); } }
        else if (e.type === 'dead') { boom(e.x, e.y, 3, ''); wave(e.x, e.y, 6, 150, 0.6, 0.08, 1); }
        else if (e.type === 'pickup') wave(e.x, e.y, 8, 46, 0.3, 0, 1);
        else if (e.type === 'respawn') ship.look = 1.4;
      }
      if (dt <= 0) return;
      for (k = 0; k < FXN; k++) { o = fx[k]; if (!o.f) continue; o.t += dt; if (o.t * o.fps >= o.n) { o.f = null; continue; } if (o.t > 0) { o.x += o.vx * dt; o.y += o.vy * dt; } }
      for (k = 0; k < WVN; k++) { o = wv[k]; if (o.on) { o.t += dt; if (o.t >= o.len) o.on = false; } }
      for (k = 0; k < BN; k++) { o = bits[k]; if (o.t <= 0) continue; if (o.d > 0) { o.d -= dt; continue; } o.t -= dt; o.vy += 190 * dt; o.vx *= 1 - 0.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.w * dt; }
      for (k = 0; k < PLN; k++) { o = plates[k]; if (o.t <= 0) continue; if (o.d > 0) { o.d -= dt; continue; } o.t -= dt; if (o.k === 3) { o.vy += (46 - o.vy) * 1.6 * dt; o.vx += (Math.sin(o.t * 3 + k) * 40 - o.vx) * 1.4 * dt; } else o.vy += 170 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.w * dt; if (o.k !== 3 && o.t > 0.6 && (k & 1) && v.rand() < 0.12) puff(F.smoke, 1, 6, 16, o.x, o.y, 0, -8, 0); }
      for (k = 0; k < 64; k++) { e = v.enemies[k]; if (!e.on) continue; m = mem[k]; if (m.id !== e.id) { m.id = e.id; m.x = e.x; m.y = e.y; m.vx = m.vy = 0; m.rec = 0; m.sm = 0; } m.vx += ((e.x - m.x) / dt - m.vx) * 0.25; m.vy += ((e.y - m.y) / dt - m.vy) * 0.25; m.x = e.x; m.y = e.y; m.rec -= dt;
        if (!e.boss && e.mhp > 9 && e.hp < e.mhp * 0.45) { m.sm -= dt; if (m.sm <= 0) { m.sm = 0.13; puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 11, e.x + v.rnd(-6, 6), e.y + v.rnd(-6, 4), v.rnd(-6, 6), -26, 1); } } }
      ship.bank += (P.bank - ship.bank) * Math.min(1, dt * 14); ship.muz -= dt; if (ship.look > 0) ship.look -= dt;
      if (v.boss && v.boss.on) { if (v.boss.type === 'typesetter') bossTick(v.boss, dt); else if (v.boss.type === 'impact') wheelTick(v.boss, dt); else if (v.boss.type === 'hive') hiveTick(v.boss, dt); }
      if (hv.rain > 0) { hv.rain -= dt; if (LT && v.rand() < dt * 9) { o = flying(v.rnd(20, 340), -16, 10, 3); o.t = 6; } }
      if (hv.hat > 0) hv.hat = Math.max(0, hv.hat - dt * 1.6);
      if (P.bombT > 0) bombTick(P, dt);
      if (chute.on) { chute.t += dt; chute.x += Math.cos(chute.t * 1.6) * 34 * dt; chute.y += (chute.t < 0.7 ? -60 : 46) * dt; if (chute.y > H + 40) chute.on = false; }
      ground(dt); air(dt);
    }
    function near(x, y) { var k, e, b = null, d, bd = 1e9; for (k = 0; k < 64; k++) { e = v.enemies[k]; if (!e.on || e.boss) continue; d = Math.abs(e.x - x) + Math.abs(e.y - y); if (d < bd) { bd = d; b = mem[k]; } } return bd < 40 ? b : null; }

    /* ---------------------------------------------------------- lettering: cells of 10 x 11, eight apart. col: 0 white 1 gold 2 red 3 cyan 4 green 5 grey 6 pink, on paper 7 ink 8 red 9 brown. al: 0 left 1 centre 2 right */
    function text(c, str, x, y, col, sc, al) {
      var f = F.font[col], k, q, n = str.length; if (al) x -= al === 1 ? (n * 8 * sc) >> 1 : n * 8 * sc; x |= 0;
      for (k = 0; k < n; k++) { q = str.charCodeAt(k) - 32; if (q > 0 && q < 95) c.drawImage(AT, f[0] + f[4] + q * 10, f[1], 10, f[3], x + (k * 8 - 1) * sc, y + (-1 - f[5]) * sc + (col > 6 ? sc : 0), 10 * sc, f[3] * sc); }
    }
    function colOf(h) { return h === '#fcd34d' ? 1 : h === '#fb923c' || h === '#e3625b' || h === '#ff5a4a' || h === '#ff6b7a' ? 2 : h === '#8ad4ff' || h === '#3f8fff' || h === '#7ac0ff' ? 3 : h === '#34d399' || h === '#22c55e' ? 4 : h === '#9aa3b8' ? 5 : h === '#ff4fa3' ? 6 : 0; }

    /* ---------------------------------------------------------- what lives on the ground, and the weather */
    var SMN = 46, sm = [], si = 0, spotT = 0, sky = [], birds = [], ball = { x: 300, y: -90, t: 0 };
    for (i = 0; i < SMN; i++) sm.push({ t: -1, x: 0, v: 0, d: 0, k: 0 });
    for (i = 0; i < 4; i++) sky.push({ x: [40, 330, 20, 300][i], y: [90, 330, 560, 700][i], k: i % 3, s: [62, 74, 66, 80][i] });
    for (i = 0; i < 9; i++) birds.push({ x: -60 - i * 9, y: 200 + (i % 3) * 14 + i * 7, k: i * 3, kind: i < 6 ? 0 : 1 });
    function air(dt) {
      var k, o, q, y, sp = G0.spots, G = v.G, fast = 1 + clamp((G.st - 63) * 2.4, 0, 5);
      for (k = 0; k < SMN; k++) { o = sm[k]; if (o.t >= 0) { o.t += dt; o.x += o.d * dt; o.v += 15 * dt; if (o.t > 1.5) o.t = -1; } }
      spotT -= dt; if (spotT <= 0) { spotT = 0.16; for (k = 0; k < sp.length; k++) { q = sp[k]; if (q[0] !== 'smoke' && q[0] !== 'ember') continue; y = 480 + gv - q[2]; if (y < -20 || y > 500 || (q[0] === 'ember' && v.rand() < 0.75)) continue; o = sm[si]; si = (si + 1) % SMN; o.t = 0; o.x = q[1] + v.rnd(-1, 1); o.v = q[2]; o.d = v.rnd(9, 17); o.k = q[0] === 'ember' ? 1 : 0; } }
      for (k = 0; k < sky.length; k++) { o = sky[k]; o.y += o.s * fast * dt; if (o.y > 540) { o.y = -70 - v.rnd(0, 150); o.x = v.rand() < 0.5 ? v.rnd(-20, 70) : v.rnd(290, 380); if (fast > 2) o.x = v.rnd(20, 340); } }
      for (k = 0; k < birds.length; k++) { o = birds[k]; o.x += (o.kind ? 30 : 38) * dt; o.y += ((o.kind ? 16 : 11) + Math.sin(v.t * 2 + o.k) * 9) * dt; if (o.x > 430) { o.x = -50 - (k % 6) * 13; o.y = 60 + ((v.t * 37) | 0) % 260 + (k % 3) * 12; } }
      ball.y += 58 * dt; ball.x += Math.sin(v.t * 0.7) * 5 * dt; if (ball.y > 2100) { ball.y = -100; ball.x = ball.x > 180 ? 44 : 318; }
    }
    function gy(q) { return 480 + (gv | 0) - q; }
    function alive_(c, t) {
      var k, o, q, y, x, sp = G0.spots, a, out = gv < G0.loop0 - 330;
      for (k = 0; k < sp.length; k++) {
        q = sp[k]; y = gy(q[2]); if (y < -60 || y > 600) { y -= G0.loop; if (gv < G0.loop0 || q[2] < G0.loop0 || y < -60 || y > 600) continue; }
        if (q[0] === 'vat') S(c, F.vat[((t * 5 | 0) + q[3]) % 6], q[1], y);
        else if (q[0] === 'press') { for (a = 0; a < 3; a++) { x = ((t * 2.2 + a / 3) % 1); R(c, '#0d1030', q[1] - 40, y - 57 - Math.cos(x * 3.1416) * 14 | 0, 80, 1); x = ((t * 1.7 + a / 3) % 1); R(c, '#0d1030', q[1] - 40, y - 12 - Math.cos(x * 3.1416) * 13 | 0, 80, 1); } }
        else if (q[0] === 'glint') { a = (t * 1.3 + k * 0.37) % 2.4; if (a < 0.5) { x = a < 0.12 || a > 0.38 ? 1 : 2; R(c, a > 0.2 && a < 0.3 ? '#a9c6d0' : '#5f8fa8', q[1] - x, y, x * 2 + 1, 1); if (x === 2) R(c, '#5f8fa8', q[1], y - 1, 1, 3); } }
        else if (q[0] === 'light') { a = (t * 0.7) % 1; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(a * 3.1416)); S(c, F.glow[1], q[1], y); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
        else if (q[0] === 'ember') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 + 0.08 * Math.sin(t * 7 + k); S(c, F.glow[1], q[1], y); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      }
      /* traffic: distances along the way, so that it belongs to the ground */
      y = gy(1300 + (t * 14 + 170) % 470); if (y > -60 && y < 560) S(c, F.tram[0], ribX(480 + gv - y) + 30, y);
      y = gy(2090 - (t * 9) % 270); if (y > -70 && y < 570) S(c, F.boat[0], 268, y);
      for (k = 0; k < 3; k++) { y = gy(480 + ((t * 26 + k * 170) % 440)); if (y > -40 && y < 520) S(c, F.cart[k], 214 + 18 * Math.sin((480 + gv - y) / 70), y); }
      for (k = 0; k < SMN; k++) { o = sm[k]; if (o.t < 0) continue; y = gy(o.v); if (y < -20 || y > 500) continue; if (o.k) { if ((o.t * 12 | 0) & 1) R(c, '#f8b040', o.x | 0, y - (o.t * 14 | 0), 1, 1); } else { c.globalAlpha = 0.72; S(c, F.steam[Math.min(6, o.t * 4.6 | 0)], o.x, y); } } c.globalAlpha = 1;
      if (!out) return;
      /* between the ground and you */
      c.globalAlpha = 0.26; for (k = 0; k < birds.length; k++) { o = birds[k]; T(c, DK, o.kind ? F.kite[1] : F.pigeon[(t * 9 + o.k | 0) & 3], o.x + 12, o.y + 20); } if (ball.y < 540) T(c, DK, F.balloon[0], ball.x + 26, ball.y + 46);
      c.globalAlpha = 0.2; for (k = 0; k < sky.length; k++) { o = sky[k]; T(c, DK, F.cloud[o.k], o.x + 34, o.y + 60); } c.globalAlpha = 1;
      for (k = 0; k < birds.length; k++) { o = birds[k]; S(c, o.kind ? F.kite[(t * 2 + o.k | 0) % 3] : F.pigeon[(t * 9 + o.k | 0) & 3], o.x, o.y); }
      if (ball.y < 540) S(c, F.balloon[(t * 4 | 0) & 1], ball.x, ball.y);
      c.globalAlpha = 0.8; for (k = 0; k < sky.length; k++) { o = sky[k]; S(c, F.cloud[o.k], o.x, o.y); } c.globalAlpha = 1;
    }
    function sm01(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
    function ribX(q) { return q < 1080 ? 252 : 252 - 92 * sm01(1240, 1420, q) + 44 * sm01(1690, 1830, q) - 24 * sm01(2080, 2230, q); }

    /* ---------------------------------------------------------- THE TYPESETTER */
    var KEYS = 26, chute = { on: false, k: 0, x: 0, y: 0, t: 0 }, bs = { smT: 0, slide: 15, ding: 0, gunL: 0, gunR: 0, q: -1, up: '', lo: '' };
    var L0 = ['QUERY 1 OF 214', 'WHERE IS FIG.1', 'QUERY 2 OF 214', '72 DPI? NO.', 'QUERY 3 OF 214', 'WHO IS ET AL.?', 'QUERY 4 OF 214', 'SEE QUERY 3', 'QUERY 5 OF 214', 'DEFINE "NOVEL"', 'QUERY 6 OF 214', 'IS THIS FINAL?', 'QUERY 7 OF 214', 'FINAL_V7.DOCX?'], L1 = ['FULLY', 'JUSTIFIED.', 'ETAOIN SHRDLU', 'LOREM IPSUM', 'QUERY 214:', 'HELP'];
    function keyX(k) { return k < 10 ? -52 + k * 11.6 : k < 19 ? -46 + (k - 10) * 11.6 : -40 + (k - 19) * 13.4; }
    function keyY(k) { return k < 10 ? 8 : k < 19 ? 18 : 28; }
    function bossTick(e, dt) {
      var c = e.a % 6.6, w, hurt = e.phase > 0;
      /* it types while it shoots: two lines a cycle, the carriage steps with the letters; while the carriage sweeps, the lines stand */
      var q = Math.floor(e.a / 6.6) * 2, L = hurt ? L1 : L0, u; if (hurt) { q = Math.floor(e.a / 1.5); u = (e.a % 1.5) / 1.2; } else if (c < 1.6) u = c / 1.45; else { q++; u = c < 3.2 ? (c - 1.6) / 1.45 : 1; } if (e.y < e.ty - 1) u = 0; u = clamp(u, 0, 1);
      if (bs.q !== q) { bs.q = q; bs.ding = 0.3; } bs.up = q > 0 ? L[(q - 1) % L.length] : ''; bs.lo = L[q % L.length].slice(0, Math.floor(u * 14.99)); if (e.lt > 0 || e.dying > 0) bs.lo = L1[0];
      if (e.phase === 0) w = c < 3.2 ? 15 - Math.floor(u * 14) / 14 * 30 : c < 6.2 ? -15 * Math.cos((c - 3.2) / 3 * TAU) : 15; else w = Math.round(Math.sin(v.t * 2.3) * 3) * 3;
      bs.slide += (w - bs.slide) * Math.min(1, dt * (e.phase === 0 && c < 3.2 && u > 0.1 ? 40 : 14)); bs.ding -= dt;
      if (e.y >= e.ty && e.phase === 0 && c < 3.2) { if (e.fired % 2) bs.gunL = e.ft > 0.36 ? 2 : e.ft > 0.24 ? 1 : 0; else bs.gunR = e.ft > 0.36 ? 2 : e.ft > 0.24 ? 1 : 0; } else bs.gunL = bs.gunR = 0;
      bs.smT -= dt; if (bs.smT <= 0) {
        bs.smT = hurt ? 0.07 : 0.2; if (e.dying > 0) bs.smT = 0.05;
        if (hurt) { puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 9, e.x - 52 + v.rnd(-8, 8), e.y - 26, v.rnd(-8, 14), -38, 1); if (v.rand() < 0.2) puff(F.fireS, v.rand() < 0.5 ? 0 : 9, 9, 20, e.x + v.rnd(-46, 46), e.y + v.rnd(20, 40), 0, -14, 1); if (e.hp < e.mhp * 0.3 && v.rand() < 0.4) puff(F.fireS, 0, 9, 18, e.x + 99 + v.rnd(-9, 9), e.y - 28, 0, -20, 1); }
        else { puff(F.steam, 0, 7, 9, e.x + 73, e.y - 44, v.rnd(2, 12), -26, 1); if (e.hp < e.mhp * 0.35) puff(F.smoke, 0, 7, 10, e.x + v.rnd(-60, 60), e.y + v.rnd(-20, 20), 0, -30, 1); }
      }
    }
    function breakUp(x, y, kind) { var k, o; for (k = 0; k < 7; k++) puff(k & 1 ? F.fireM : F.fireL, 0, k & 1 ? 13 : 17, 17, x + v.rnd(-60, 60), y + v.rnd(-16, 36), 0, -10, 1, k * 0.09); puff(F.star, 3, 1, 22, x, y, 0, 0, 3); puff(F.glow, 0, 1, 4, x - 50, y, 0, 0, 2); puff(F.glow, 0, 1, 4, x + 50, y, 0, 0, 2); wave(x, y, 40, 250, 0.6); wave(x, y, 20, 190, 0.7, 0.12); for (k = 0; k < 16; k++) flying(x + v.rnd(-50, 50), y + v.rnd(0, 30) - (kind ? 26 : 0), 150, kind); for (k = 0; k < 34; k++) bit(k % 3 ? 1 : 2, x + v.rnd(-50, 50), y + v.rnd(0, 34), 170); }
    function lastWords(x, y, alone) { var k; for (k = 0; k < 16; k++) puff(k % 3 ? F.fireM : F.fireL, 0, k % 3 ? 13 : 17, 14, x + v.rnd(-110, 110), y + v.rnd(-50, 50), 0, -12, 1, k * 0.07); puff(F.star, 3, 1, 20, x, y, 0, 0, 3); wave(x, y, 40, 330, 0.8); wave(x, y, 20, 270, 0.9, 0.16); wave(x, y, 10, 210, 1, 0.34); for (k = 0; k < 20; k++) flying(x + v.rnd(-110, 110), y + v.rnd(-40, 40), 260); for (k = 0; k < 36; k++) bit(k & 1 ? 0 : (v.rand() * 4) | 0, x + v.rnd(-120, 120), y + v.rnd(-50, 50), 280); if (alone) return; chute.on = true; chute.x = x; chute.y = y - 20; chute.t = 0; }
    var dusk = 0, shotN = 0, PW = [F.pickR, F.pickB, F.pickG], PLN = 64, plates = [], pi = 0; for (i = 0; i < PLN; i++) plates.push({ t: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, w: 0, d: 0, k: 0 });
    /* kind: 0 red lacquer, 1 porcelain, 2 a panel of the box, 3 somebody's manuscript */
    function flying(x, y, sp, kind) { var o = plates[pi], a = v.rnd(0, TAU); pi = (pi + 1) % PLN; o.k = LT ? kind || 0 : 0; o.t = o.k === 3 ? v.rnd(1.6, 3.4) : 1.6; o.d = v.rnd(0.06, 0.2); o.x = x + Math.cos(a) * 26; o.y = y + Math.sin(a) * 16; o.vx = Math.cos(a) * sp * v.rnd(0.4, 1); o.vy = Math.sin(a) * sp * v.rnd(0.4, 1) - 70; o.r = v.rnd(0, 8); o.w = o.k === 3 ? v.rnd(-7, 7) : v.rnd(-16, 16); if (kind && !LT) o.t = 0; return o; }
    function bossParts(c, e, sheet, dx, dy) {
      var b = e.phase > 0 || (e.dying > 0) ? 1 : 0, t = v.t, x = Math.round(e.x) + dx, y = Math.round(e.y) + dy, k, d, f = (t * 26) | 0;
      k = x + Math.round(bs.slide); d = y - 43 - (bs.ding > 0.22 ? 2 : 0); T(c, sheet, F.sheet[b], k, d - 8); if (sheet === AT) { text(c, bs.up, k - 56, d - 28, bs.up.charAt(0) === 'Q' ? 7 : 8, 1, 0); text(c, bs.lo, k - 56, d - 20, bs.lo.charAt(0) === 'Q' ? 7 : 8, 1, 0); }
      T(c, sheet, F.body[b], x, y); T(c, sheet, F.carr[b], k, d);
      if (sheet === DK) { T(c, sheet, F.gun[0], x - 72, y + 24); T(c, sheet, F.gun[0], x + 72, y + 24); return; }
      T(c, sheet, F.fan[f & 3], x - 99, y - 27); T(c, sheet, F.fan[b && e.hp < e.mhp * 0.3 ? (f >> 3) & 3 : (f + 2) & 3], x + 99, y - 27);
      if (b) { T(c, sheet, F.gear[(t * 11 | 0) % 5], x - 30, y + 27); T(c, sheet, F.gearS[4 - (t * 18 | 0) % 5], x - 9, y + 32); T(c, sheet, F.gear[4 - (t * 11 | 0) % 5], x + 12, y + 26); T(c, sheet, F.gearS[(t * 18 | 0) % 5], x + 33, y + 31); }
      for (k = 0; k < KEYS; k++) { if (b && (k > 9 || k === 2 || k === 6 || k === 7)) continue; d = Math.sin(k * 91.7 + Math.floor(t * 9 + k * 0.13) * 47.1) > (e.dying > 0 ? 0.2 : 0.78); T(c, sheet, d ? F.keyD[0] : F.key[k], x + keyX(k), y + keyY(k) + (d ? 1 : 0)); }
      T(c, sheet, F.op[e.dying > 0 || e.lt > 0 ? 3 : v.G.sayT > 0 && v.G.who === e.def.name && (t * 7 | 0) & 1 ? 2 : (t * 8 | 0) & 1], x, y - 13);
      d = Math.atan2(v.P.y - y, v.P.x - x); for (k = b ? 1 : 0; k < 2; k++) { T(c, sheet, F.iris[b], x + (k ? 52 : -52) + Math.round(Math.cos(d) * 3), y - 20 + Math.round(Math.sin(d) * 2)); T(c, sheet, F.brow[0], x + (k ? 52 : -52), y - 30 + (bs.ding > 0 ? -2 : b ? 1 : 0)); }
      T(c, sheet, F.gun[bs.gunL], x - 72, y + 24); T(c, sheet, F.gun[bs.gunR], x + 72, y + 24);
    }
    function drawBoss(c, e) {
      var ox = 0; if (e.dying > 0) ox = v.calm ? 0 : ((v.t * 40 | 0) % 3) - 1;
      bossParts(c, e, AT, ox, e.dying > 0 ? ((2.6 - e.dying) * 7) | 0 : 0);
      if (e.dying > 0 ? e.dying < 0.5 : e.flash > 0 && !v.calm && ((v.t * 16) | 0) & 1) { c.globalAlpha = e.dying > 0 ? (0.5 - e.dying) * (v.calm ? 0.8 : 1.6) : 0.2;   /* dying it goes white hot once, it does not flicker */ T(c, WH, F.body[e.phase > 0 ? 1 : 0], Math.round(e.x) + ox, Math.round(e.y)); c.globalAlpha = 1; }
      if (e.phase > 0 && e.dying <= 0 && e.lt <= 0 && e.ft > 1.1) { ox = Math.round(e.a2); if ((v.t * 14 | 0) & 1) { S(c, F.hit[8], ox - 24, e.y + 44); S(c, F.hit[8], ox + 24, e.y + 44); } }
    }

    /* ---------------------------------------------------------- THE IMPACT FACTOR: a wheel that turns, a face, the number it is so proud of, six journals */
    var spin = 0, cp = { x: 0, y: 0 }, bz = 0;
    function wheelTick(e, dt) { spin += dt * (e.phase === 2 ? 2.4 : 0.7) * (e.dying > 0 ? 2 : 1); if (spin > TAU) spin -= TAU; bs.smT -= dt; if (bs.smT > 0) return; bs.smT = e.dying > 0 ? 0.06 : e.phase === 2 ? 0.12 : 0.3; if (e.phase === 2 || e.dying > 0 || e.hp < e.mhp * 0.35) puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 10, e.x + v.rnd(-44, 44), e.y + v.rnd(-44, 20), v.rnd(-8, 8), -34, 1); if (e.phase > 0 && e.lt < 1.6 && v.rand() < 0.5) puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 9, e.x - 103 + v.rnd(-6, 6), e.y - 8, v.rnd(-6, 6), -36, 1);
      if (e.phase === 2 && v.rand() < 0.25) { puff(F.fireS, 0, 9, 18, e.x + v.rnd(-40, 40), e.y + v.rnd(-40, 40), 0, -20, 1); if (LT) puff(F.fireS, 9, 9, 18, e.x + 94, e.y + v.rnd(-8, 12), 0, -14, 1); } }
    function drawWheel(c, e) {
      var a = e.phase === 2 ? 1 : 0, x = Math.round(e.x) + (e.dying > 0 && !v.calm ? ((v.t * 40 | 0) % 3) - 1 : 0), y = Math.round(e.y), k, p, rest = e.hp / e.mhp * e.def.phases[e.phase], tot = 0, q, d, w = F.wheel[a * 6 + ((spin / TAU * 72 | 0) % 6)], white = e.dying > 0 ? (e.dying < 0.6 ? (0.6 - e.dying) * (v.calm ? 0.7 : 1.4) : 0) : e.flash > 0 ? (v.calm ? 0.1 : ((v.t * 16) | 0) & 1 ? 0.2 : 0) : 0;
      for (k = 0; k < e.def.phases.length; k++) { tot += e.def.phases[k]; if (k > e.phase) rest += e.def.phases[k]; }
      /* the second picture: its harness, and the wheel as the last phase left it. What breaks is changed behind the explosion */
      if (LT) {
        k = e.phase; if (e.lt > 1.66) k--; q = e.dying > 0 ? 4.2 - e.dying : 0; bz = Math.sin(v.t * (e.phase === 2 ? 9 : 3)) * 3; w = k < 1 ? F.wheel[(spin / TAU * 72 | 0) % 6] : k === 1 ? F.wheelD[clamp(3.5 + 4.6 * Math.sin(spin * 3) | 0, 0, 7)] : F.wheelR[(spin / TAU * 72 | 0) % 12]; a = k === 2 ? 1 : 0;
        d = q > 2 ? (q - 2) * (q - 2) * 150 | 0 : 0; if (d < 440) { D(c, F.bigw[5 - (spin * 0.7 / TAU * 144 | 0) % 6], x, y - 2 + d); }
        if (!q || q < 0.5) { D(c, F.ram[0], x - 70 + bz, y + 18); if (k < 2) D(c, F.ram[1], x + 70 - bz, y + 18); }
        d = q > 0.6 ? (q - 0.6) * (q - 0.6) * 120 | 0 : 0; if (d < 480) { D(c, F.mount[k], x, y + d); if (white && !q) { c.globalAlpha = white * 0.6; T(c, WL, F.mount[k], x, y); c.globalAlpha = 1; } }
        if (d < 480) D(c, F.quart[k], x, y + 66 + d);
      }
      for (p = 0; p < 2; p++) {
        if (p) { D(c, w, x, y); if (white) { c.globalAlpha = white; T(c, w[6] ? WL : WH, w, x, y); c.globalAlpha = 1; } S(c, F.hub[a], x, y); text(c, (Math.max(0, rest) / tot * 64.8).toFixed(3), x, y + 3, a && ((v.t * 8) | 0) & 1 && !v.calm ? 6 : 1, 1, 1); }
        if (e.phase < 2) for (k = 0; k < 6; k++) { v.cover(e, k, cp); if ((Math.sin(e.a2 + k / 6 * TAU) > 0) === (p === 1)) S(c, F.cover[k], Math.round(cp.x), Math.round(cp.y)); }
      }
    }

    /* ---------------------------------------------------------- the held beams */
    function beam(c, w) {
      var P = v.P, L = v.G.level - 1, f = (w === 0 ? F.beamR : F.beamG)[L * 4 + ((v.t * 24 | 0) & 3)], x = Math.round(P.x) - f[4], top = Math.max(0, P.top | 0), y = Math.round(P.y) - 26, off = (v.t * 640 | 0) % 32, h, sy;
      while (y > top) { sy = 32 - off; if (off === 0) sy = 32; h = Math.min(sy, y - top); c.drawImage(AT, f[0], f[1] + sy - h, f[2], h, x, y - h, f[2], h); y -= h; off = 0; }
    }
    function chain(c, x0, y0, x1, y1, sd) {                                       // lightning: pieces 26 long, each turned towards the end, straying in between
      var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.max(1, Math.round(len / 24)), k, a, x = x0, y = y0, X, Y, j, q = (v.t * 22 | 0) * 7 + sd;
      for (k = 1; k <= n && k < 20; k++) { j = k === n ? 0 : Math.sin(q * 12.9 + k * 78.2) * Math.min(13, len * 0.12); X = x0 + dx * k / n - dy / len * j; Y = y0 + dy * k / n + dx / len * j; a = (Math.round(Math.atan2(Y - y, X - x) / TAU * 32) + 32) & 31; S(c, F.bolt[a + ((q + k) & 1) * 32], (x + X) / 2, (y + Y) / 2); x = X; y = Y; }
    }
    function beamTip(c) {
      var P = v.P, G = v.G, w = G.weapon, x = Math.round(P.x), y = Math.round(P.y) - 26, k, e, n = v.locks.n, f = (v.t * 20 | 0) % 3;
      if (w === 1) { for (k = 0; k < (n || 2); k++) { if (n) { e = v.enemies[v.locks.i[k]]; chain(c, x, y, e.x, e.y, k * 17); if (G.level > 2) chain(c, x, y, e.x, e.y, k * 17 + 5); S(c, F.splash[3 + (f + k) % 3], e.x, e.y - 2); } else chain(c, x, y, x + (k ? 26 : -26), y - 60, k * 9); } }
      else if (w === 0 && P.top > 0) S(c, F.splash[f], x, P.top + 4);
      else if (w === 2) for (k = 0; k < 64; k++) { e = v.enemies[k]; if (e.on && e.y - e.hh < P.y && Math.abs(e.x - P.x) < e.hw + 5 && e.y > -e.hh) S(c, F.splash[6 + (f + k) % 3], x, e.y + e.hh - 2); }
      S(c, F.muz[w * 2 + ((v.t * 30 | 0) & 1)], x, y + 3); S(c, F.hit[w * 4 + ((v.t * 24 | 0) & 1)], x, y);
    }
    /* the point that can be hit: a dark disc, a gold ring that beats, a white heart as big as the point is */
    var DISC = [[3, 6], [4, 8], [5, 10], [5, 10], [5, 10], [5, 10], [5, 10], [5, 10], [4, 8], [3, 6]], RING = [[2, 4], [3, 6], [4, 8], [4, 8], [4, 8], [4, 8], [3, 6], [2, 4]];
    function heart(c, x, y) { var k = (v.t * 12 | 0) & 1, i; for (i = 0; i < 10; i++) R(c, '#0b0818', x - DISC[i][0], y - 5 + i, DISC[i][1], 1); for (i = 0; i < 8; i++) R(c, k ? '#fff080' : '#f8c838', x - RING[i][0], y - 4 + i, RING[i][1], 1); R(c, '#0b0818', x - 3, y - 2, 6, 4); R(c, '#0b0818', x - 2, y - 3, 4, 6); R(c, '#d13b74', x - 2, y - 1, 4, 2); R(c, '#d13b74', x - 1, y - 2, 2, 4); R(c, '#ffffff', x - 1, y - 1, 2, 2); }

    /* ---------------------------------------------------------- the bomb: a rubber stamp the size of the sky */
    var bm = { x: 0, y: 0, hit: 0, t: 0 };
    function bombTick(P, dt) { var k, a, age = 1.9 - P.bombT; if (age > 0.3 && !bm.hit) { bm.hit = 1; wave(180, 201, 60, 300, 0.6); wave(180, 201, 40, 250, 0.7, 0.1); for (k = 0; k < 40; k++) bit(k & 3 ? 4 : 0, 180 + v.rnd(-140, 140), 201 + v.rnd(-50, 50), 260); } bm.t -= dt; if (age > 0.3 && bm.t <= 0) { bm.t = 0.05; a = v.rnd(0, TAU); k = v.rnd(120, 178); puff(v.rand() < 0.35 ? F.fireM : F.fireS, 0, v.rand() < 0.35 ? 13 : 9, 20, 180 + Math.cos(a) * k, 201 + Math.sin(a) * k * 0.8, Math.cos(a) * 40, Math.sin(a) * 40, 0); } }
    function bomb(c, P) {
      var age = 1.9 - P.bombT, f = F.stamper[age < 0.1 ? 2 : age < 0.2 ? 1 : 0], k, x = 180, y = 201;
      if (age > 0.27) S(c, F.mark[P.bombT > 0.45 ? 0 : P.bombT > 0.3 ? 1 : P.bombT > 0.15 ? 2 : 3], x, y);
      if (age < 0.7) {   /* down it comes; then the hand lifts it away up the page */
        k = age < 0.3 ? 1 - age / 0.3 : 0; if (age > 0.4) y -= Math.pow((age - 0.4) / 0.3, 2) * 420;
        k = age < 0.3 ? k : age > 0.4 ? (age - 0.4) * 2 : 0; if (k > 0) { c.globalAlpha = 0.4; T(c, DK, f, x + k * 60, y + k * 90); c.globalAlpha = 1; }
        S(c, f, x, y - k * 40);
      }
    }
    function flash(c, v) { var q = v.screen; c.globalAlpha = Math.min(1, v.G.flash) * (v.calm ? 0.35 : 0.8); c.fillStyle = '#fff4d8'; c.fillRect(q.x, q.y, q.fw, q.fh); c.globalAlpha = 1; }

    /* ---------------------------------------------------------- what is written over the field */
    function bar(c, x, y, w, h, q, a, b, d) { q = clamp(q, 0, 1) * w | 0; if (q < 1) return; R(c, a, x, y, q, h); R(c, b, x, y, q, 1); R(c, d, x, y + h - 1, q, 1); }
    /* the name of a stage is a banner towed UNDER everything that flies: a bullet is never behind it */
    function card(c) {
      var G = v.G, a, s, x, k; cardOn = G.cardT > 0 && G.warnT <= 0; if (!cardOn) return;
      a = clamp((G.cardDur - G.cardT) * 4, 0, 1); s = clamp(G.cardT * 3, 0, 1); x = ((1 - a) * (1 - a) * -360 + (1 - s) * (1 - s) * 360) | 0; if (x) cardOn = false;
      c.globalAlpha = 0.4; R(c, '#0a0a24', Math.max(0, x), 206, W, 80); c.globalAlpha = 1; S(c, F.banner[0], x, 198); k = G.cardTitle.length * 24 > 320 ? 2 : 3; text(c, G.cardTitle, x + 182, 214 + (k === 2 ? 5 : 0), 9, k, 1); text(c, G.cardTitle, x + 180, 212 + (k === 2 ? 5 : 0), 8, k, 1); R(c, '#b89374', x + 60, 243, 240, 1); text(c, G.cardSub, x + 180, 251, 7, 1, 1);
    }
    var cardOn = false;
    function over(c, v) {
      var G = v.G, e = v.boss, k, x, y, t = v.t, fr = ((t * 12) | 0) & 1, a, s, on, o;
      if (e && e.on) {
        /* one strip along the top edge: whose life it is, how much of it, how many more lives */
        s = e.def.name; k = e.hp / e.mhp; o = e.def.phases.length - 1 - e.phase; R(c, '#0b0818', 0, 0, W, 12); R(c, '#7b3a22', 0, 12, W, 1); text(c, s, 5, 2, 1, 1, 0); x = s.length * 8 + 9; y = W - 5 - o * 10 - x; R(c, '#ad5f1f', x, 2, y, 8); R(c, '#f0bf43', x, 2, y, 1); R(c, '#1c0822', x + 1, 3, y - 2, 6);
        bar(c, x + 1, 3, y - 2, 6, k, k < 0.25 && fr ? '#ffd2b0' : o ? '#d63a35' : '#d13b74', k < 0.25 && fr ? '#ffffff' : '#ffabb0', '#751a3e'); for (k = x + (y >> 2); k < x + y - 6; k += y >> 2) R(c, '#1c0822', k, 3, 1, 6);
        for (k = 0; k < o; k++) { x = W - 11 - k * 10; R(c, '#6a3018', x, 2, 7, 8); R(c, '#f8c838', x + 1, 3, 5, 6); R(c, '#fff080', x + 1, 3, 4, 2); }
      }
      if (G.warnT > 0) {
        on = ((G.warnT * 3) | 0) % 2 === 0; c.globalAlpha = on ? 0.62 : 0.5; R(c, on ? '#5a0a26' : '#26061c', 0, 166, W, 148); c.globalAlpha = 1; x = (t * 60 | 0) % 24;
        S(c, F.hazard[0], x - 24, 158); S(c, F.hazard[0], x + 336, 158); S(c, F.hazard[0], -x, 310); S(c, F.hazard[0], 360 - x, 310);
        text(c, 'WARNING', 180, 186, on ? 2 : 1, 5, 1); if (G.warnKind === 2) { text(c, 'THE TRUE LAST BOSS', 180, 240, on ? 0 : 6, 1, 1); text(c, 'PEER REVIEW HAS CONVENED', 180, 254, 0, 1, 1); text(c, 'THEY HAVE NOT READ IT. THEY HAVE OPINIONS.', 180, 280, 6, 1, 1); }
        else { text(c, 'A HUGE EDITORIAL BOARD', 180, 240, 0, 1, 1); text(c, 'IS APPROACHING FAST', 180, 254, 0, 1, 1); text(c, 'NO REFUNDS ON ARTICLE PROCESSING CHARGES', 180, 280, 6, 1, 1); }
      }
      if (v.screen.narrow) hud(c, v, fr);
      if (G.mode === 'continue' || G.mode === 'gameover') {
        dim(c); paper(c, 40, 118, 280, 220);
        if (G.mode === 'continue') { text(c, 'CONTINUE?', 180, 142, 7, 3, 1); text(c, String(Math.max(0, Math.ceil(G.contT) - 1)), 184, 180, 8, 8, 1); if (fr || G.contT % 1 > 0.3) text(c, v.screen.narrow ? 'TAP TO RESUBMIT' : 'PRESS FIRE TO RESUBMIT', 180, 266, 8, 1, 1); text(c, 'THE SCORE RESETS.', 180, 292, 9, 1, 1); text(c, 'THE REVIEWS DO NOT.', 180, 304, 9, 1, 1); }
        else { text(c, 'GAME OVER', 182, 152, 7, 3, 1); text(c, 'DESK REJECTED', 180, 206, 8, 2, 1); R(c, '#a92438', 72, 200, 216, 1); R(c, '#a92438', 72, 226, 216, 1); S(c, F.well[4], 62, 236); S(c, F.bust[(t % 3) > 2.8 ? 2 : 0], 69, 243); text(c, 'SCORE', 226, 246, 9, 1, 1); text(c, v.fmt(G.score), 226, 259, 7, 1, 1); if (G.contT > 1 && ((t * 2) | 0) % 2) { text(c, v.screen.narrow ? 'TAP TO TRY' : 'PRESS FIRE TO TRY', 226, 290, 8, 1, 1); text(c, 'ANOTHER JOURNAL', 226, 302, 8, 1, 1); } }
      }
      if (G.paused && G.mode !== 'ending') { dim(c); paper(c, 8, 150, 344, 176); text(c, 'PAUSED', 180, 172, 7, 4, 1); text(c, v.screen.narrow ? 'TAP TO RESUME' : 'CLICK OR PRESS P TO RESUME', 180, 226, 8, 1, 1); text(c, 'EXIT LEAVES THE GAME AND RETURNS', 180, 250, 9, 1, 1); text(c, 'YOU TO THE SITE. IT KEEPS YOUR PLACE.', 180, 262, 9, 1, 1); text(c, 'OUT TO LUNCH. BACK IN 6-8 WEEKS.', 180, 290, 7, 1, 1); }
    }
    function dim(c) { c.globalAlpha = 0.62; R(c, '#0a0818', 0, 0, W, H); c.globalAlpha = 1; }
    function paper(c, x, y, w, h) { R(c, '#0b0818', x + 5, y + 6, w, h); R(c, '#2f1f38', x - 1, y - 1, w + 2, h + 2); R(c, '#f0dbae', x, y, w, h); R(c, '#fbf0d2', x, y, w, 2); R(c, '#dabb8e', x, y + h - 3, w, 3); R(c, '#dabb8e', x + w - 2, y, 2, h); R(c, '#d63a35', x + 12, y + 4, 1, h - 10); }
    function head() { return Math.ceil(v.screen.y / Math.max(1, Math.round(v.screen.u))); }
    /* what does not fit on the wood above the field: over 70 rows of it all of that fits, over 44 all but the chain and the weapon */
    function hud(c, v, fr) {
      var G = v.G, k, y = H - 16, n, th = head(), t = v.boss && v.boss.on ? 11 : 0;
      if (th < 44) {
        text(c, v.fmt(G.score), 6, 5 + t, 0, 1, 0); text(c, 'HI ' + v.fmt(G.hi), W - 6, 5 + t, 1, 1, 2);
        if (G.lives > 6) { S(c, F.head[0], 5, y); text(c, 'x' + G.lives, 22, y + 3, 0, 1, 0); } else if (G.lives > 0) for (k = 0; k < G.lives; k++) S(c, F.head[0], 5 + k * 16, y); else text(c, 'LAST ONE', 6, y + 3, 2, 1, 0);
        for (k = 0; k < Math.min(6, G.bombs); k++) S(c, F.stampi[0], 4 + k * 16, y - 18);
      } else t -= 12;
      if (th < 70) {
        if (G.chain > 0) { text(c, G.chain + ' HIT', 6, 17 + t, 1, 1, 0); R(c, '#0b0818', 5, 27 + t, 66, 5); bar(c, 6, 28 + t, 64, 3, G.gauge, G.gauge < 0.3 && fr ? '#ffffff' : '#53ac5c', '#cbf094', '#175a4e'); }
        if (v.loop === 2) { k = 33 + t; R(c, '#0b0818', 5, k, 66, 4); bar(c, 6, k + 1, 64, 2, G.rank, '#f56f8f', '#ffabb0', '#97205e'); }
        text(c, 'RBG'.charAt(G.weapon) + ' LV' + G.level, W - 6, y + 3, G.weapon + 2, 1, 2);
      } else y = H - 8;
      if (G.sayT > 0 && G.sayLines && !v.screen.bandSay) { n = Math.floor(G.sayN); y = H - 60 - G.sayLines.length * 10; text(c, G.who, 180, y, 1, 1, 1); for (k = 0; k < G.sayLines.length && n > 0; k++) { y += 11; text(c, G.sayLines[k].slice(0, n), 180, y, 0, 1, 1); n -= G.sayLines[k].length; } }
    }

    /* ---------------------------------------------------------- the cabinet: painted at the field's own pixel size, blown up whole, then fitted */
    var pan = [null, null], sayKey = '', sayLs = [], tgt = null, prev = -9;
    function makePan(w, h, m) { var a = mk(w, h), b = mk(w * m, h * m); return { w: w, h: h, m: m, a: a, ax: a.getContext('2d'), b: b, bx: b.getContext('2d') }; }
    function whoOf(w) { return w === 'COPYEDITOR' ? 3 : w === 'PRODUCTION' ? 6 : w === 'THE TYPESETTER' ? 9 : w === 'PUBLISHER' ? 12 : w === 'EDITORIAL OFFICE' ? 15 : w === 'PEER REVIEW' ? 21 : w === 'THE IMPACT FACTOR' ? 24 : 18; }
    function wood(c, w, h, side) { var x; for (x = side ? 0 : w - 258 * Math.ceil(w / 258); x < w; x += 258) { S(c, F.bench[0], x, 0); if (h > 512) S(c, F.bench[0], x, 512); } R(c, '#0b0818', 0, 0, w, 1); R(c, '#0b0818', 0, h - 1, w, 1); x = side ? 0 : w - 5; R(c, '#1f0e22', x, 0, 5, h); R(c, side ? '#ad5f1f' : '#7b3a22', x + 1, 0, 1, h); R(c, '#f0bf43', x + 2, 0, 1, h); R(c, '#ad5f1f', x + 3, 0, 1, h); }
    function row(c, lab, x, y) { text(c, lab, x, y, 1, 1, 0); }
    function panL(c, w, h) {
      var G = v.G, x = ((w - 220) >> 1) - 2, y = 10, e, k, t = v.t, s, f, room = h - 414;
      wood(c, w, h, 0); S(c, F.sign[0], x, y); y += 78 + clamp(room, 0, 60) / 6 | 0;
      row(c, '1P SCORE', x + 2, y); S(c, F.well[0], x, y + 10); text(c, v.fmt(G.score), x + 212, y + 19, 0, 2, 2); y += 48;
      row(c, 'HI-SCORE', x + 2, y + 8); S(c, F.well[1], x, y); R(c, '#110c1c', x + 5, y + 5, 90, 14); text(c, 'HI', x + 10, y + 8, 5, 1, 0); text(c, v.fmt(G.hi), x + 212, y + 8, 1, 1, 2); y += 30;
      S(c, F.well[3], x, y); s = G.tlb ? 'FINAL' : 'STAGE ' + (v.loop === 2 ? '2-' : '') + G.stage; k = s.length + v.stageName.length > 23 ? 1 : 0; text(c, s, x + 10, y + (k ? 4 : 11), 0, 1, 0); text(c, v.stageName, x + 210, y + (k ? 15 : 11), 3, 1, 2);
      R(c, '#5c4452', x + 11, y + 27, 198, 7); R(c, '#dabb8e', x + 12, y + 28, 196, 5); for (k = 0; k < 24; k++) if (k % 5 !== 4) R(c, '#8b6a62', x + 15 + k * 8, y + 30, 5, 1); k = G.stage === 1 ? clamp(G.st / 66, 0, 1) : clamp(G.st / 72, 0, 1); R(c, '#d63a35', x + 12, y + 28, 196 * k | 0, 1); S(c, F.head[0], x + 5 + 190 * k | 0, y + 23);
      R(c, '#40395a', x + 10, y + 42, 200, 1); text(c, 'HIT CHAIN', x + 10, y + 49, 5, 1, 0); if (G.chain > 0) text(c, G.chain + ' HIT', x + 210, y + 47, G.gauge < 0.3 && (t * 12 | 0) & 1 ? 0 : 1, G.chain > 999 ? 1 : 2, 2); else text(c, '-', x + 210, y + 49, 5, 1, 2);
      R(c, '#0b0818', x + 10, y + 70, 200, 10); R(c, '#0f3440', x + 11, y + 71, 198, 8); bar(c, x + 11, y + 71, 198, 8, G.gauge, G.gauge < 0.3 && (t * 12 | 0) & 1 ? '#fffff0' : '#53ac5c', '#cbf094', '#175a4e'); for (k = 0; k < 9; k++) R(c, '#0a1626', x + 30 + k * 20, y + 71, 1, 3); y += 98;
      if (v.loop === 2) { row(c, 'RANK', x + 2, y); R(c, '#0b0818', x + 50, y, 170, 8); bar(c, x + 51, y + 1, 168, 6, G.rank, '#f56f8f', '#ffabb0', '#97205e'); y += 14; }
      if (y + 56 < h - 22) { S(c, F.well[2], x, y); S(c, F.medal[(t * 10 | 0) & 7], x + 17, y + 17); text(c, 'CITED', x + 28, y + 13, 5, 1, 0); text(c, v.fmt(G.cites), x + 98, y + 31, 1, G.cites > 99999 ? 1 : 1, 2); S(c, F.well[2], x + 114, y); text(c, 'MAX CHAIN', x + 122, y + 13, 5, 1, 0); text(c, String(G.maxChain), x + 210, y + 31, 0, 1, 2); y += 58; }
      if (y + 90 < h - 14) {
        S(c, F.well[3], x, y); text(c, 'TARGET', x + 10, y + 11, 5, 1, 0); e = v.target; s = e ? e.def.name : '-'; if (s !== tgt) { tgt = s; tgtL = v.wrap(s, 13); } for (k = 0; k < tgtL.length && k < 4; k++) text(c, tgtL[k], x + 10, y + 29 + k * 12, 0, 1, 0);
        R(c, '#1a4244', x + 128, y + 8, 83, 73); R(c, '#265a4b', x + 128, y + 8, 83, 24); R(c, '#0c1a2b', x + 128, y + 8, 83, 1); R(c, '#0c1a2b', x + 128, y + 8, 1, 73);
        if (e) { f = icon(e); if (f) { k = Math.min(1, 80 / f[2], 62 / f[3]); mini(c, f, x + 169, y + 42, k); if (e.type === 'impact') { mini(c, F.hub[e.phase === 2 ? 1 : 0], x + 169, y + 42, k); text(c, 'IF', x + 170, y + 43, 1, 1, 1); } } else if (e.phase > 3) small(c, F.pbox[0], x + 169, y + 41, 0.45); else { small(c, F.pjaw[0], x + 169, y + 45, 0.5); small(c, F.pface[0], x + 169, y + 45, 0.5); small(c, F.pboard[0], x + 169, y + 13, 0.5); } if (e.mhp > 3) { R(c, '#0b0818', x + 132, y + 74, 75, 4); bar(c, x + 133, y + 75, 73, 2, e.hp / e.mhp, '#d63a35', '#fb9a63', '#751a3e'); } }
      }
      text(c, 'CREDIT ' + v.credit, w >> 1, h - 13, (t * 2 | 0) & 1 ? 4 : 5, 1, 1);
    }
    var tgtL = [];
    function mini(c, f, x, y, k) { c.drawImage(AT, f[0], f[1], f[2], f[3], x - f[2] * k / 2 | 0, y - f[3] * k / 2 | 0, f[2] * k | 0, f[3] * k | 0); }
    function small(c, f, x, y, k) { c.drawImage(AT, f[0], f[1], f[2], f[3], x - f[4] * k | 0, y - f[5] * k | 0, f[2] * k | 0, f[3] * k | 0); }
    function icon(e) { var y = e.type; return y === 'pen' ? F.pen[2] : y === 'staple' ? F.staple[2] : y === 'query' ? F.query[0] : y === 'bracket' ? (e.a2 === -1 ? F.bracketR : F.bracket)[0] : y === 'bubble' ? F.bubble[0] : y === 'box' ? F.parcel[0] : y === 'typesetter' ? F.body[e.phase > 0 ? 1 : 0] : y === 'fee' ? F.fee[0] : y === 'paywall' ? F.paywall[0] : y === 'sat' ? F.sat[0] : y === 'proof' ? F.proof[0] : y === 'impact' ? F.wheel[e.phase === 2 ? 6 : 0] : null; }
    /* how far down a button of the page reaches, in our pixels */
    function under(b) { return b && b.on ? Math.ceil((b.y + b.h) / v.screen.u) + 7 : 0; }
    function panR(c, w, h) {
      var G = v.G, x = ((w - 220) >> 1) + 2, y = 10, k, t = v.t, s, n, talk = G.sayT > 0 && G.say, L = v.legend, ly = h - 16 - L.length * 13, b;
      wood(c, w, h, 1); y = 32; k = Math.max(under(v.screen.exit), under(v.screen.pause)); if (k > y) y = k;
      S(c, F.well[2], x, y); text(c, 'SHIPS', x + 8, y + 10, 5, 1, 0); if (G.lives > 5) { S(c, F.head[0], x + 8, y + 26); text(c, 'x' + G.lives, x + 28, y + 29, 0, 1, 0); } else if (G.lives > 0) for (k = 0; k < G.lives; k++) S(c, F.head[0], x + 7 + k * 18, y + 26); else text(c, 'LAST ONE', x + 8, y + 29, 2, 1, 0);
      S(c, F.well[2], x + 114, y); text(c, 'BOMBS', x + 122, y + 10, 5, 1, 0); if (G.bombs > 0) for (k = 0; k < G.bombs; k++) S(c, F.stampi[0], x + 119 + k * 16, y + 24); else text(c, 'NONE', x + 122, y + 29, 2, 1, 0); y += 60;
      S(c, F.well[3], x, y); for (k = 0; k < 3; k++) S(c, F.bottle[k * 2 + (k === G.weapon ? 1 : 0)], x + 26 + k * 30, y + (k === G.weapon ? 34 : 38)); for (k = 0; k < 3; k++) text(c, 'RBG'.charAt(k), x + 22 + k * 30, y + (k === G.weapon ? 34 : 38), k === G.weapon ? 7 : 9, 1, 0);
      s = v.weapons[G.weapon].name; text(c, s, x + 10, y + 71, G.weapon + 2, 1, 0); text(c, 'POWER', x + 112, y + 13, 5, 1, 0); for (k = 0; k < 4; k++) S(c, F.cell[k < G.level ? 1 : 0], x + 112 + k * 15, y + 23); text(c, 'SPEED', x + 112, y + 40, 5, 1, 0); for (k = 0; k < 4; k++) S(c, F.cell[k < G.speed + 1 ? 2 : 0], x + 112 + k * 15, y + 50); y += 100;
      b = talk ? whoOf(G.who) : 0; S(c, F.well[4], x, y); S(c, F.bust[b + (talk ? (G.sayN < G.say.length && (t * 9 | 0) & 1 ? 1 : 0) : (t % 4.2) > 4.05 ? 2 : 0)], x + 7, y + 7);
      if (talk) { if (sayKey !== G.say) { sayKey = G.say; sayLs = v.wrap(G.say, 16); } R(c, '#0b0818', x + 85, y + 5, 137, Math.max(72, 24 + sayLs.length * 11)); k = Math.max(72, 24 + sayLs.length * 11); R(c, '#2f1f38', x + 82, y + 2, 138, k); R(c, '#f0dbae', x + 83, y + 3, 136, k - 2); R(c, '#fbf0d2', x + 83, y + 3, 136, 1); R(c, '#dabb8e', x + 83, y + k - 1, 136, 2); text(c, G.who.length > 15 ? G.who.replace('THE ', '') : G.who, x + 88, y + 9, 8, 1, 0); R(c, '#b89374', x + 88, y + 19, 126, 1); n = Math.floor(G.sayN); for (k = 0; k < sayLs.length && n > 0; k++) { text(c, sayLs[k].slice(0, n), x + 88, y + 24 + k * 11, 7, 1, 0); n -= sayLs[k].length + 1; } }
      else { S(c, F.well[2], x + 88, y); text(c, 'DUNCAN', x + 98, y + 13, 0, 1, 0); text(c, 'ON HIS WAY', x + 98, y + 30, 5, 1, 0); }
      n = ly - 12 - (y + 104); if (n > 60 && !(talk && sayLs.length > 6)) { S(c, F.drawer[0], x, y + 98 + ((n - 84) >> 1)); }
      for (k = 0; k < L.length; k++) { s = L[k].split(/\s+/); if (ly + k * 13 < y + 116) continue; S(c, F.keycap[0], x + 24, ly + k * 13); text(c, s[0], x + 47, ly + 1 + k * 13, 7, 1, 1); text(c, s.slice(1).join(' '), x + 84, ly + 2 + k * 13, 0, 1, 0); }
    }
    function panels(c, v) {
      var q = v.screen, u = q.u, lw = q.x, k, p, w, h, m, x; 
      m = Math.max(1, Math.ceil(u - 0.001)); h = Math.ceil(q.h / u);
      for (k = 0; k < 2; k++) { w = Math.ceil((k ? q.w - q.x - q.fw : lw) / u); p = pan[k]; if (!p || p.w !== w || p.h !== h || p.m !== m) { pan[k] = makePan(w, h, m); prev = -9; } }
      if (v.now - prev > 0.08 || v.now < prev || v.G.paused) { prev = v.now; k = (panN = !panN) ? 0 : 1; if (pan[0].fresh === undefined) { draw(0); draw(1); pan[0].fresh = 1; } else draw(k); }
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium'; c.drawImage(pan[0].b, 0, 0, lw, pan[0].h * u); x = q.x + q.fw; c.drawImage(pan[1].b, x, 0, pan[1].w * u, pan[1].h * u); c.imageSmoothingEnabled = false;
      R(c, '#1f0e22', q.x, 0, q.fw, q.y); R(c, '#1f0e22', q.x, q.y + q.fh, q.fw, q.h - q.y - q.fh); R(c, '#ad5f1f', q.x, q.y - 2, q.fw, 2); R(c, '#ad5f1f', q.x, q.y + q.fh, q.fw, 2);
    }
    var panN = false;
    function draw(k) { var p = pan[k]; p.ax.imageSmoothingEnabled = false; (p.w < 226 ? slim : k ? panR : panL)(p.ax, p.w, p.h, k); p.bx.imageSmoothingEnabled = false; p.bx.drawImage(p.a, 0, 0, p.w * p.m, p.h * p.m); }
    /* phones: the strip under the field, for whoever talks */
    var bandC = null, bandKey = '', bandLs = [];
    /* how far a row may reach before it runs into one of the page's buttons */
    function side(b, d, y) { return b && b.on && (b.y + b.h) / d > y ? b.x / d - 6 : 999; }
    function pit(c, x, y, w, h) { R(c, '#1f0e22', x, y, w, h); R(c, '#ad5f1f', x, y, w, h - 1); R(c, '#f0bf43', x, y, w - 1, 1); R(c, '#0b0818', x + 1, y + 1, w - 2, h - 3); R(c, '#17112c', x + 2, y + 3, w - 4, h - 6); }
    function narrowBand(c, v) {
      var q = v.screen, G = v.G, d = Math.max(1, Math.round(q.u)), w = Math.ceil(q.w / d), y0 = q.y + q.fh, h = Math.ceil((q.h - y0) / d), k, n, x, cc, th = Math.ceil(q.y / d);
      if (!bandC || bandC.width !== w || bandC.height !== Math.max(h, 1) + th) bandC = mk(w, Math.max(h, 1) + th); cc = bandC.getContext('2d'); cc.imageSmoothingEnabled = false;
      for (x = 0; x < w; x += 258) { S(cc, F.bench[0], x, 0); if (h + th > 512) S(cc, F.bench[0], x, 512); }
      if (th) { R(cc, '#1f0e22', 0, th - 3, w, 3); R(cc, '#f0bf43', 0, th - 2, w, 1); } R(cc, '#1f0e22', 0, th, w, 3); R(cc, '#f0bf43', 0, th + 1, w, 1);
      if (th >= 44) {
        /* room above the field: the score and what is left of you live there, not among the bullets. They keep clear of the page's own buttons */
        x = th - (th >= 70 ? 68 : 44); n = Math.min(262, q.w / d - 10, side(q.exit, d, x), side(q.pause, d, x)) | 0; k = (n - 9) >> 1;
        pit(cc, 5, x, k, 18); text(cc, v.fmt(G.score), 5 + k - 6, x + 5, 0, 1, 2); pit(cc, 9 + k, x, k, 18); text(cc, 'HI', 14 + k, x + 5, 5, 1, 0); text(cc, v.fmt(G.hi), 3 + 2 * k, x + 5, 1, 1, 2);
        pit(cc, 5, x + 20, k, 22); if (G.lives > 0) for (n = 0; n < Math.min(G.lives, k / 17 | 0); n++) S(cc, F.head[0], 9 + n * 17, x + 24); else text(cc, 'LAST ONE', 11, x + 25, 2, 1, 0);
        pit(cc, 9 + k, x + 20, k, 22); if (G.bombs > 0) for (n = 0; n < G.bombs; n++) S(cc, F.stampi[0], 13 + k + n * 17, x + 22); else text(cc, 'NO BOMBS', 15 + k, x + 25, 2, 1, 0);
        if (th >= 70) { pit(cc, 5, x + 44, 2 * k + 4, 18); if (G.chain > 0) text(cc, G.chain + ' HIT', 11, x + 49, 1, 1, 0); else text(cc, 'CHAIN', 11, x + 49, 5, 1, 0); n = 2 * k - 90; R(cc, '#0f3440', 92, x + 49, n, 7); bar(cc, 92, x + 49, n, 7, G.gauge, G.gauge < 0.3 && (v.t * 12 | 0) & 1 ? '#fffff0' : '#53ac5c', '#cbf094', '#175a4e'); if (v.loop === 2) bar(cc, 92, x + 57, n, 2, G.rank, '#f56f8f', '#ffabb0', '#97205e'); }
      }
      if (h > 196) S(cc, F.drawer[0], 6, th + h - 92);
      if (th >= 70) { x = h > 118 ? th + 96 : th + 12; k = h > 118 ? 6 : 94; if (h > 118 || !(q.bandSay && G.sayT > 0 && G.say)) { pit(cc, k, x, 176, 18); text(cc, v.weapons[G.weapon].name, k + 6, x + 5, G.weapon + 2, 1, 0); text(cc, 'LV' + G.level, k + 170, x + 5, 0, 1, 2); } }
      if (h > 60) {
        S(cc, F.well[4], 6, th + 10); k = q.bandSay && G.sayT > 0 && G.say; S(cc, F.bust[k ? whoOf(G.who) + (G.sayN < G.say.length && (v.t * 9 | 0) & 1 ? 1 : 0) : (v.t % 4.2) > 4.05 ? 2 : 0], 13, th + 17);
        if (k) { n = Math.max(10, ((q.bomb && q.bomb.on ? q.bomb.x : q.w) / d - 104) / 8 | 0); if (bandKey !== G.say + n) { bandKey = G.say + n; bandLs = v.wrap(G.say, n); } R(cc, '#0b0818', 95, th + 13, n * 8 + 8, 26 + bandLs.length * 11); R(cc, '#2f1f38', 91, th + 9, n * 8 + 10, 26 + bandLs.length * 11); R(cc, '#f0dbae', 92, th + 10, n * 8 + 8, 24 + bandLs.length * 11); text(cc, G.who, 96, th + 15, 8, 1, 0); x = Math.floor(G.sayN); for (k = 0; k < bandLs.length && x > 0; k++) { text(cc, bandLs[k].slice(0, x), 96, th + 28 + k * 11, 7, 1, 0); x -= bandLs[k].length + 1; } }
      }
      if (th) c.drawImage(bandC, 0, 0, w, th, 0, q.y - th * d, w * d, th * d); c.drawImage(bandC, 0, th, w, h, 0, y0, w * d, h * d);
    }

    /* ---------------------------------------------------------- the ground: 41 a second up to the press hall, which goes round for as long as the fight lasts */
    function ground(dt) {
      if (v.G.tlb) { roomTick(dt); return; } rm = 0;
      var g = v.G, a = g.st * 41, k, o, one = g.stage === 1; if (one && g.st < 59.99) { gv = a; gmode = 0; leave = 0; seam = -99; vs = 41; return; }
      if (!one && !leave) { seam = 999; leave = 1; }
      /* the boss is gone: open the throttle, out through the doors, over the edge of the clouds. seam: where the hall's front stands on the page */
      k = one ? clamp((g.st - 62.2) / 1.9, 0, 1) : seam < 560 ? 1 : g.mode === 'outro' && g.endT > 2.4 ? 1 : 0; vs += (41 + k * k * 290 - vs) * Math.min(1, dt * 3);
      if (one && g.st > 63.8) leave = 1; if (leave && seam < 900) seam += vs * dt;
      a = (20 + (vs - 41) * 0.3) * (g.warnT > 0 ? 0.5 : 1) * dt; sv = (sv + a) % G0.sky; sg = one ? 0 : sg + a;
      if (leave) for (k = 0; k < scr.length; k++) { o = scr[k]; o.y += o.s * (0.7 + vs / 90) * dt; if (o.y > 530) { o.y = -50 - v.rnd(0, 220); o.x = v.rand() < 0.5 ? v.rnd(-30, 34) : v.rnd(326, 390); } }
      if (!gmode) { gmode = 1; gv = Math.max(gv, G0.loop0 - 2); } gv += vs * dt; if (gv >= G0.loop0 + G0.loop) gv -= G0.loop;
    }
    var seam = -99, vs = 41, sv = 300, leave = 0, scr = []; for (i = 0; i < 5; i++) scr.push({ x: [20, 344, 4, 352, 30][i], y: [60, 200, 330, 460, -80][i], k: i % 3, s: [70, 96, 84, 110, 90][i] });
    /* rows of the night sky, down to row n */
    function night(c, n) { var o = sv | 0, a; n = n || H; a = Math.min(o, n); if (a > 0) c.drawImage(gr, 0, G0.h + G0.sky - o, W, a, 0, 0, W, a); if (n > o) c.drawImage(gr, 0, G0.h, W, n - o, 0, o, W, n - o); }
    function dark(c, shook) {
      var y = seam | 0, k, o, s = v.stars, n, G = v.G;
      if (y < H + 70) { if (y > 0) night(c, Math.min(H, y)); } else if (shook) night(c, 0);
      if (y > H && LT) marks(c);
      n = 2 + (vs - 41) / 12 | 0; for (k = 0; k < s.n; k++) { if (s.depth[k] < 1 || s.y[k] > y - 60) continue; R(c, s.depth[k] > 1 ? '#7f8db4' : '#46557f', s.x[k] | 0, s.y[k] | 0, 1, s.depth[k] > 1 ? n + 1 : 1); }
      for (k = 0; k < scr.length; k++) { o = scr[k]; if (o.y < y - 90) S(c, F.ncloud[o.k], o.x, o.y); }
      if (G.girderOn && y > H) { o = G.girderSide ? W - 20 : 20; for (k = 0; k < 10; k++) { n = G.girderY + k * 64; if (n > -64 && n < H) S(c, F.gantry[0], o, n); } n = G.girderY + 261; if (n > -12 && n < H + 12) S(c, F.beamX[0], 180, n); }
      if (y < H + 70) { S(c, F.bank[0], 0, y - 34); S(c, F.gate[0], 180, y); }
    }
    /* what stands higher than the clouds. sg: how far stage 2 has come; each thing comes by once, at its own distance */
    var sg = 0, dl = -200;
    function lamp(c, x, y, a) {                                                     // the beacon's light goes round over the clouds
      var i, k, u, w, s; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffd890'; for (k = 0; k < 2; k++) for (i = 0; i < 34; i++) { s = 7 + i * 5; u = Math.cos(a + k * 3.1416); w = 3 + i * 0.62 | 0; c.globalAlpha = 0.17 * (1 - i / 34); c.fillRect(x + u * s - w | 0, y + Math.sin(a + k * 3.1416) * s * 0.7 - w * 0.7 | 0, w * 2, w * 1.4 | 0); } c.globalAlpha = 0.5; S(c, F.glow[1], x, y); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    function marks(c) {
      var t = v.t, y, x, k, e = v.boss, i = e && e.on && e.type === 'impact', a, q;
      y = sg - 20; if (y > -40 && y < 600) { D(c, F.beacon[0], 292, y); lamp(c, 292, y - 79, v.calm ? 2.6 : t * 0.7); }
      y = sg - 420; if (y > -60 && y < 560) { D(c, F.viaduct[0], 180, y); x = y * 1.7 - 190; if (x < 480) { D(c, F.train[0], x, y - 43); c.globalAlpha = 0.3; for (k = 0; k < 6; k++) S(c, F.steam[k + 1], x + 24 - k * 11 - (t * 30 % 11), y - 58 - k * 3); c.globalAlpha = 1; } }
      y = sg - 800; if (y > -80 && y < 640) D(c, F.rock[0], 104, y);
      y = sg - 640; if (y > 0 && y < 420) D(c, F.airship[(t * 8 | 0) & 1], y * 1.25 - 80, 84 + y * 0.42);
      if (v.G.warnT > 0 && v.G.stage === 2 && !v.G.tlb) { a = clamp(v.G.warnT / 4.4, 0, 1); dl = 118 - 300 * a * a; } else if (i) { a = e.dying > 0 ? Math.max(0, 2.7 - e.dying) : 0; dl = 118 + a * a * 80; } else if (dl > -190) dl = -200;
      if (dl > -190 && dl < 650) {
        q = i && (e.phase === 2 && e.lt < 1.66 || e.dying > 0) ? 1 : 0; D(c, F.dial[q], 180, dl); a = 0; if (i) { for (k = 0; k < e.def.phases.length; k++) { x = e.def.phases[k]; a += k > e.phase ? x : k === e.phase ? e.hp / e.mhp * x : 0; } for (k = x = 0; k < e.def.phases.length; k++) x += e.def.phases[k]; a = Math.max(0, a) / x; }
        /* the hand: what is left of its factor, from three o'clock round over the top; it shakes when the thing is hurt */
        a = (0.75 + 1.5 * a) * 3.1416 + (i && e.phase > 0 && !v.calm ? Math.sin(t * 23) * 0.012 * e.phase : 0); x = Math.cos(a); y = Math.sin(a) * 0.86; for (k = 95; k < 151; k++) { R(c, '#0b0818', 180 + x * k - 2 | 0, dl + y * k - 2 | 0, 4, 4); } for (k = 95; k < 150; k++) R(c, k > 138 ? '#d63a35' : '#8a2338', 180 + x * k - 1 | 0, dl + y * k - 1 | 0, 2, 2);
      }
    }
    function drawGround(c, sx, sy) {
      var b = gv | 0, h = G0.h, y = h - b - H, n; if (gv >= G0.loop0 && y < 0) { n = -y; c.drawImage(gr, 0, h - G0.loop0 - n, W, n, sx, sy, W, n); c.drawImage(gr, 0, 0, W, H - n, sx, sy + n, W, H - n); } else c.drawImage(gr, 0, Math.max(0, y), W, H, sx, sy, W, H);
    }

    /* ---------------------------------------------------------- aircraft */
    function pick(f, k) { return f[clamp(k, 0, f.length - 1)]; }
    function drawEnemy(c, e, m, sheet, dx, dy) {                                    // sheet: AT, WH or DK (its shadow)
      var x = Math.round(e.x) + dx, y = Math.round(e.y) + dy, t = v.t + e.i * 0.37, k = (t * 20) | 0, ty = e.type, f;
      if (ty === 'pen') { T(c, sheet, pick(F.pen, 2 + Math.round(clamp(m.vx / 60, -2, 2))), x, y); if (sheet !== DK) T(c, sheet, F.prop[k & 3], x - (m.vx / 60 | 0), y - 15); }
      else if (ty === 'staple') { if (sheet === AT) { c.globalAlpha = 0.72; T(c, sheet, F.wings[k & 1], x, y + 1); c.globalAlpha = 1; } T(c, sheet, pick(F.staple, 2 - Math.round(clamp(m.vy / 45 * (m.vx > 0 ? 1 : -1), -2, 2))), x, y + ((t * 9 | 0) & 1)); }
      else if (ty === 'query') { y += Math.round(Math.sin(t * 3) * 1.5) - (m.rec > 0 ? 3 : 0); T(c, sheet, F.query[((t * 5 | 0) & 3) + (e.ft < 0.3 ? 4 : 0)], x, y); if (sheet === AT) { f = Math.atan2(v.P.y - y, v.P.x - x + 8); S(c, F.pupil[0], x - 7 + Math.round(Math.cos(f) * 1.6), y + Math.round(Math.sin(f) * 1.9)); } }
      else if (ty === 'bracket') { f = e.ft < 0.5 ? (e.ft < 0.25 ? 2 : 1) : m.rec > 0 ? 2 : 0; T(c, sheet, (e.a2 === -1 ? F.bracketR : F.bracket)[f + (k >> 1 & 1) * 3], x, y); }
      else if (ty === 'bubble') { y += Math.round(Math.sin(t * 2) * 1.5); T(c, sheet, F.bubble[(t * 7 | 0) & 1], x, y); if (sheet !== DK) { T(c, sheet, F.prop[k & 3], x - 22, y - 4); T(c, sheet, F.prop[k + 1 & 3], x + 22, y - 4); } }
      else if (ty === 'box') { T(c, sheet, F.parcel[(t * 3 | 0) & 1], x, y); if (sheet !== DK) { T(c, sheet, F.rotor[k % 3], x - 14, y - 3); T(c, sheet, F.rotor[(k + 1) % 3], x + 14, y - 3); } }
      else if (ty === 'fee') T(c, sheet, F.fee[(t * 9 | 0) & 1], x, y);
      else if (ty === 'paywall') T(c, sheet, F.paywall[k % 3], x, y - (m.rec > 0 ? 3 : 0));
      else if (ty === 'sat') T(c, sheet, F.sat[(t * 5 | 0) & 3], x, y);
      else if (ty === 'proof') T(c, sheet, F.proof[(t * 7 | 0) & 3], x, y + Math.round(Math.sin(t * 2.4) * 1.5));
      else T(c, sheet, F.parcel[1], x, y);
    }
    function drawShip(c, sheet, dx, dy) {
      var P = v.P, x = Math.round(P.x) + dx, y = Math.round(P.y) + dy, k = Math.round(clamp(ship.bank * 2.2, -2, 2)), n = (v.t * 22) | 0, L = v.G.level, w;
      if (sheet === AT) { w = v.keys.u || v.G.mode === 'outro'; S(c, F.flame[(w ? 4 : 0) + (n & 3)], x + (k > 0 ? -1 : k < 0 ? 1 : 0), y + 24); }
      T(c, sheet, ship.look > 0 && k === 0 ? F.ship[10 + ((v.t * 6 | 0) & 1)] : F.ship[k * 2 + 4 + ((v.t * 9 | 0) & 1)], x, y);
      if (L > 1) { w = 25 + Math.round(Math.sin(v.t * 3) * 1.5) - (v.P.laser ? 7 : 0); T(c, sheet, F.pod[v.G.weapon], x - w, y + 6 + (L > 2 ? 0 : 2)); T(c, sheet, F.pod[v.G.weapon], x + w, y + 6 + (L > 2 ? 0 : 2)); }
      if (sheet === AT && ship.muz > 0 && !P.laser) { k = ship.mw * 2 + (ship.muz < 0.035 ? 1 : 0); S(c, F.muz[k], x, y - 27); if (L > 1) { S(c, F.muz[ship.mw * 2 + 1], x - w, y - 7); S(c, F.muz[ship.mw * 2 + 1], x + w, y - 7); } }
    }
    /* is there fire, the beam or the boss behind this bullet? Then it gets a second dark line */
    var hot = new Float32Array(180), nHot = 0;
    function hotAt(x, y, lx, ly) { var k, dx, dy, e = v.boss; if (y < ly && x > lx - 16 && x < lx + 16) return true; if (e && e.type === 'typesetter' && y < e.y + 52 && x > e.x - 124 && x < e.x + 124) return true; if (e && e.type === 'hive' && y < e.y + 84 && x > e.x - 150 && x < e.x + 150) return true; if (v.beams.lethal && onRay(x, y)) return true; if (e && e.type === 'impact' && y < e.y + 98 && x > e.x - 146 && x < e.x + 146) return true; if (cardOn && y > 194 && y < 292) return true; for (k = 0; k < nHot; k++) { dx = x - hot[k * 3]; dy = y - hot[k * 3 + 1]; if (dx * dx + dy * dy < hot[k * 3 + 2]) return true; } return false; }
    function world(c, v) {
      var G = v.G, P = v.P, k, e, o, f, x, y, sx = 0, sy = 0, alive = P.dead <= 0 && G.mode !== 'ending', t = v.t, m = v.medals, s = v.shots, b = v.bullets, n8 = (t * 14) | 0, lx;
      if (G.shake > 0 && !v.calm) { sx = ((v.rand() - 0.5) * G.shake * 9) | 0; sy = ((v.rand() - 0.5) * G.shake * 9) | 0; }
      if (rm) { hall(c, 0); c.translate(sx, sy); hall(c, sx || sy ? 1 : 2); } else if (seam < 480) { drawGround(c, 0, 0); if (sx || sy) drawGround(c, sx, sy); c.translate(sx, sy); alive_(c, v.t); } else { night(c, 0); c.translate(sx, sy); }
      if (!rm && seam > -70) dark(c, sx || sy);
      /* the more is in the air, the further the ground steps back */
      dusk += (clamp((shotN - 4) / 40, 0, 1) * (rm === 1 ? 0.68 : 0.55) - dusk) * 0.03; if (dusk > 0.02) { c.globalAlpha = dusk; R(c, '#0b0820', -9, -9, W + 18, H + 18); c.globalAlpha = 1; }
      if (rm === 1 && LT) { c.globalAlpha = 0.42; e = v.boss; if (e && e.on && e.type === 'hive') D(c, F.shad[e.phase > 3 && e.lt < 1.6 ? 1 : 0], Math.round(e.x) + 20 + (e.ty - e.y) * 0.2, Math.round(e.y) + 40 + (e.ty - e.y) * 0.3); if (alive) drawShip(c, DK, 18, 26); c.globalAlpha = 1; }
      if (!rm && seam < 480) { c.globalAlpha = 0.42; if (v.boss && v.boss.on && v.boss.type === 'typesetter') bossParts(c, v.boss, DK, 16, 26); for (k = 0; k < 64; k++) { e = v.enemies[k]; if (e.on && !e.boss) drawEnemy(c, e, mem[k], DK, 18, 26); } if (alive) drawShip(c, DK, 18, 26); c.globalAlpha = 1; }
      card(c);
      for (k = 0; k < m.n; k++) if (m.on[k]) S(c, F.medal[(n8 + k * 3) & 7], m.x[k], m.y[k]);
      for (k = 0; k < v.pickups.length; k++) { o = v.pickups[k]; if (!o.on) continue; f = o.kind === 'W' ? PW[((o.t / 1.1) | 0) % 3] : o.kind === 'P' ? F.pickP : o.kind === 'S' ? F.pickS : o.kind === 'B' ? F.pickX : F.pick1; S(c, f[(t * 12 | 0) & 3], Math.round(o.x), Math.round(o.y + Math.sin(o.t * 4) * 1.5)); }
      if (alive && P.laser && G.weapon !== 1) beam(c, G.weapon);
      for (k = 0; k < 64; k++) { e = v.enemies[k]; if (!e.on) continue; if (e.boss) { if (e.type === 'typesetter') drawBoss(c, e); else if (e.type === 'impact') drawWheel(c, e); else if (!(storm = e.dying > 0 && e.dying <= 3.8)) drawHive(c, e); continue; } drawEnemy(c, e, mem[k], AT, 0, 0); if (e.flash > 0 && (v.calm || ((t * 16) | 0) & 1)) { c.globalAlpha = v.calm ? 0.25 : 0.8; drawEnemy(c, e, mem[k], WH, 0, 0); c.globalAlpha = 1; } }
      if (rm === 1 && dusk > 0.02) { c.globalAlpha = dusk * 0.36; R(c, '#0b0820', -9, -9, W + 18, H + 18); c.globalAlpha = 1; }   /* the last boss is white: it steps back too, a little */
      /* your shots fly over what they hit: they are seen until they land */
      for (k = 0; k < s.n; k++) if (s.on[k]) { if (s.kind[k] === 0) S(c, F.shotR[(n8 + k) & 1], s.x[k], s.y[k]); else if (s.kind[k] === 1) S(c, F.shotB[s.vx[k] < -70 ? 0 : s.vx[k] > 70 ? 2 : 1], s.x[k], s.y[k]); else S(c, F.shotG[(n8 + k) & 1], s.x[k], s.y[k]); }
      if (alive) { if (P.inv > 0 && G.mode !== 'outro' && (v.calm || ((t * 10) | 0) & 1)) { drawShip(c, WH, -1, 0); drawShip(c, WH, 1, 0); drawShip(c, WH, 0, -1); drawShip(c, WH, 0, 1); } drawShip(c, AT, 0, 0); }
      if (alive && P.laser) beamTip(c);
      if (alive && (P.laser || v.keys.focus)) heart(c, Math.round(P.x), Math.round(P.y));
      c.globalCompositeOperation = 'lighter'; for (k = 0; k < FXN; k++) { o = fx[k]; if (o.f && o.z === 2 && o.t >= 0) { c.globalAlpha = (o.t < 0.067 ? 0.85 : 0.85 * (1 - (o.t - 0.067) / (1 / o.fps - 0.067 + 0.001))) * (v.calm ? 0.5 : 1); if (c.globalAlpha > 0.02) S(c, o.f[o.a], o.x, o.y); } } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      nHot = 0;
      for (k = 0; k < FXN; k++) { o = fx[k]; if (o.f && o.z < 2 && o.t >= 0) { f = o.f[o.a + ((o.t * o.fps) | 0)]; S(c, f, o.x, o.y); if (f[2] > 24 && nHot < 60 && o.t * o.fps < o.n * 0.7 && (o.f === F.fireL || o.f === F.fireM || o.f === F.fireS)) { hot[nHot * 3] = o.x; hot[nHot * 3 + 1] = o.y; hot[nHot * 3 + 2] = f[2] * f[2] * 0.27; nHot++; } } }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = v.calm ? 0.4 : 0.8; for (k = 0; k < FXN; k++) { o = fx[k]; if (o.f && o.z === 3 && o.t >= 0) S(c, o.f[o.a], o.x, o.y); } waves(c); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      for (k = 0; k < PLN; k++) { o = plates[k]; if (o.t > 0 && o.d <= 0 && (o.t > 0.4 || (o.t * 30 | 0) & 1)) D(c, (o.k === 3 ? F.page : o.k === 2 ? F.slab : o.k ? F.shard : F.plate)[((o.r | 0) % 8 + 8) & 7], o.x, o.y); }
      for (k = 0; k < BN; k++) { o = bits[k]; if (o.t > 0 && o.d <= 0 && (o.t > 0.25 || (o.t * 40 | 0) & 1)) S(c, F.bit[o.k * 8 + (((o.r | 0) % 8 + 8) & 7)], o.x, o.y); }
      if (storm) { storm = false; if (v.boss) drawHive(c, v.boss); }   /* the paper storm turns before the fire, not in it */
      if (chute.on) { if (chute.k && LT) D(c, F.r2out[1], chute.x, chute.y + 26); else if (!chute.k) S(c, F.op[3], chute.x, chute.y + 24); S(c, F.canopy[0], chute.x, chute.y - 6); }
      if (P.bombT > 0) bomb(c, P);
      if (v.beams.alpha > 0) rays(c);
      if (alive && P.laser && G.weapon !== 1) lx = P.x; else lx = -99;
      /* all the second dark lines first: a ring that is just being born must not be put out by its own */
      for (k = 0; k < b.n; k++) if (b.on[k]) { x = Math.floor(b.x[k]) + 1; f = Math.floor(b.y[k]) + 1; if (hotAt(x, f, lx, P.y)) { y = b.type[k]; S(c, y > 3 ? F.haloN[b.rot[k]] : F.halo[y >> 1], x, f); } }
      shotN = 0; for (k = 0; k < b.n; k++) if (b.on[k]) { shotN++; y = b.type[k]; x = Math.floor(b.x[k]) + 1; f = Math.floor(b.y[k]) + 1;   /* the frames' feet are rounded up: + 1 puts the white heart on the point that kills */
        S(c, y < 2 ? F.orb[y * 4 + ((n8 + k) & 3)] : y < 4 ? F.big[(y - 2) * 4 + ((n8 + k) & 3)] : F.needle[(y - 4) * 32 + ((n8 & 1) * 16) + b.rot[k]], x, f); }
      for (k = 0; k < v.texts.length; k++) { o = v.texts[k]; if (o.on && !(o.life < 0.3 && ((t * 20) | 0) % 2) && !(o.life > 0.66 && (o.s.charCodeAt(0) < 58 || o.s === 'PHASE BREAK'))) text(c, o.s, o.x, o.y | 0, colOf(o.col), 1, 1); }
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    /* ---------------------------------------------------------- the end of loop 2: up the steps, into the READING ROOM, and out of it into the morning. rm: 0 not there, 1 the room, 2 morning only */
    var rm = 0, ry = -60, dy = -99, rv = 0, dv = 0;                    /* ry, dy: where the foot of the front wall, of the far wall stands on the page; rv, dv: how far the room, the morning have come */
    function roomTick(dt) {
      var G = v.G, k, o; if (!rm) { rm = 1; ry = -60; dy = -99; vs = 41; }
      if (G.mode === 'ending') { rm = 2; vs += (24 - vs) * Math.min(1, dt * 1.5); }
      else { k = G.mode === 'outro' && G.endT > 0.5 ? 1 : G.warnT > 0 && ry < 560 ? 0.36 : 0; vs += (41 + k * 290 - vs) * Math.min(1, dt * 3); if (ry < 640) ry += vs * dt; if (G.mode === 'outro' && G.endT > 0.7) { dy += vs * dt; if (dy > 580) rm = 2; } }
      rv = (rv + vs * dt) % G0.room; dv = (dv + vs * 0.6 * dt) % G0.dawn; sv = (sv + 20 * dt) % G0.sky;
      for (k = 0; k < scr.length; k++) { o = scr[k]; o.y += o.s * (0.4 + vs / 120) * dt; if (o.y > 530) { o.y = -60 - v.rnd(0, 200); o.x = v.rand() < 0.5 ? v.rnd(-20, 50) : v.rnd(310, 380); } }
    }
    /* rows a to b of a strip that comes back after n: its column u, its first row in the picture w, how far it has come o */
    function strip(c, u, w, n, o, a, b) { var y = Math.max(0, a), s, h; if (b > H) b = H; o |= 0; while (y < b) { s = ((y - o) % n + n) % n; h = Math.min(n - s, b - y); c.drawImage(LT, u, w + s, W, h, 0, y, W, h); y += h; } }
    /* how: 0 under everything and unshaken, 1 again where the shaking puts it, 2 no shaking, only what stands on it */
    function hall(c, how) {
      var k, o, y, a = dy > -90 ? dy - 6 | 0 : 0, b = ry | 0;
      if (!LT) { if (how !== 2) night(c, 0); if (how && rm === 1) { c.globalAlpha = 0.5; R(c, '#2a0418', -9, -9, W + 18, H + 18); c.globalAlpha = 1; } return; }
      if (how !== 2) { if (rm === 2) strip(c, 360, G0.last, G0.dawn, dv, 0, H); else { if (b < H + 70) night(c, 0); if (a > 0) strip(c, 360, G0.last, G0.dawn, dv, 0, a - 20); strip(c, 0, G0.last, G0.room, rv, a, b - 8); } }
      if (!how || rm === 2) return;
      c.globalCompositeOperation = 'lighter'; o = G0.lamps; for (k = 0; k < o.length; k++) { y = (o[k][1] + (rv | 0)) % G0.room; if (y > 510) y -= G0.room; if (y < a || y > b - 20) continue; c.globalAlpha = 0.13 + 0.04 * Math.sin(v.t * 5 + k * 2.3) + (Math.sin(v.t * 1.3 + k * 9) > 0.985 ? -0.1 : 0); S(c, F.glow[1], o[k][0], y - 6); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      o = v.stars; for (k = 0; k < o.n; k += 3) if (o.depth[k] && o.y[k] > a && o.y[k] < b - 20) R(c, k & 1 ? '#4c5478' : '#3c5a5c', (o.x[k] + Math.sin(v.t * 0.7 + k) * 5) | 0, o.y[k] | 0, 1, 1);
      if (b < H + 70) { D(c, F.front[0], 180, b); for (k = 0; k < 5; k++) S(c, F.ncloud[k % 3], 10 + k * 86, b + 66 + (k & 1) * 9); }
      if (a > 0) D(c, F.back[0], 180, dy);
    }

    /* ---------------------------------------------------------- PEER REVIEW: a gown, a mask with a bar over its eyes, two gloves; behind the mask a committee; behind that the BLACK BOX; in the box, Reviewer 2.
       The mouth is e.y + 0 .. 24 (all that leaves the middle leaves there), the eyes in the palms are x -/+ 96 and 48, e.y + 14 and + 24: the four places cellVolley shoots from */
    var storm = false, hv = { id: -1, hl: 96, hr: 96, fl: 0, fr: 0, jw: 0, n: 0, turn: 0, door: 0, smT: 0, hat: 0, rain: 0, d: 0, burst: 0, hit: 0 }, REV = [-41, -36, -14, -36, 14, -36, 41, -36, -41, -13, 41, -13, 22, -13];
    function hiveTick(e, dt) {
      var k, m, n, tl = 96, tr = 96, ph = e.phase, live = e.lt <= 0 && e.dying <= 0 && e.y >= e.ty - 1, o, open;
      if (hv.id !== e.id) { hv.id = e.id; hv.n = e.fired; hv.hl = hv.hr = 96; hv.fl = hv.fr = hv.jw = hv.turn = hv.door = hv.burst = hv.d = 0; }
      if (e.flash > 0) hv.hit = 0.5; hv.hit -= dt;
      /* the gloves go to where the next needles leave, and are thrown back when they have */
      m = ((e.fired % 4) + 4) % 4; if (live && (ph === 1 || (ph === 4 && e.shut > 0))) { tl = m === 1 || m === 2 ? 48 : 96; tr = m > 1 ? 48 : 96; }
      if (ph === 1 || ph === 4) { n = e.fired - hv.n; if (n > 0 && n < 5) for (k = 0; k < n; k++) { if ((hv.n + k) % 2) hv.fr = 1; else hv.fl = 1; } } hv.n = e.fired;
      k = Math.min(1, dt * 16); hv.hl += (tl - hv.hl) * k; hv.hr += (tr - hv.hr) * k; hv.fl = Math.max(0, hv.fl - dt * 5); hv.fr = Math.max(0, hv.fr - dt * 5);
      open = !live ? 0 : Math.min(1, e.a * 5) * (ph === 0 ? 0.7 + 0.3 * clamp(e.ft4, 0, 1) : ph === 1 ? 0.35 + 0.65 * clamp(e.ft3 / 0.8, 0, 1) : ph === 2 ? 1 : 0.45 + 0.55 * clamp(e.ft2 / 0.6, 0, 1)); if (e.lt > 0 && e.lt < 1.5) open = (v.t * 9 | 0) & 1 ? 0.5 : 0.1; hv.jw += (open - hv.jw) * Math.min(1, dt * 14);
      /* the box turns while it is shut; when it opens it comes round to the front first, then the doors */
      if (ph > 3) {
        if (e.dying > 0) hv.turn += dt * (7 + (6 - e.dying) * (6 - e.dying) * 9);
        else if (live && e.shut <= 0) { if (hv.turn % 8 > 0.01) { k = 8 - hv.turn % 8; hv.turn += Math.min(k, dt * 60); if (k <= dt * 60) hv.turn = 0; } else hv.door = Math.min(3, hv.door + dt * 16); }
        else if (hv.door > 0) hv.door = Math.max(0, hv.door - dt * 16); else hv.turn += dt * 6.6;
        if (hv.turn >= 8 && !(live && e.shut <= 0)) hv.turn %= 8;
      }
      if (e.y < e.ty - 1 && v.rand() < dt * 7) flying(e.x + v.rnd(-120, 120), e.y + v.rnd(20, 50), 60, 3);
      if (e.dying > 0) {
        hv.d = 6 - e.dying; k = hv.d; hv.smT -= dt;
        if (hv.smT <= 0) { hv.smT = k < 2.2 ? 0.09 : 0.14; o = flying(e.x + v.rnd(-20, 20), e.y - 40, 150, 3); o.d = 0; o.vy = -v.rnd(90, 230); puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 9, e.x + v.rnd(-50, 50), e.y + v.rnd(-40, 30), v.rnd(-10, 10), -44, 1); if (v.rand() < 0.2) puff(F.star, v.rand() < 0.5 ? 0 : 1, 1, 22, e.x, e.y, 0, 0, 3); if (k < 1.6) puff(F.smoke, 0, 7, 12, e.x - 96 - k * 22, e.y + 14 + k * k * 70, 0, -10, 0); }
        if (k >= 2.2 && !hv.burst) { hv.burst = 1; breakUp(e.x, e.y, 2); wave(e.x, e.y, 10, 330, 0.9); for (n = 0; n < 18; n++) flying(e.x + v.rnd(-40, 40), e.y + v.rnd(-40, 40), 260, n % 3 ? 3 : 2); }
        return;
      }
      hv.d = 0; hv.smT -= dt; if (hv.smT > 0) return; hv.smT = ph > 1 ? 0.1 : ph ? 0.22 : 0.3;
      if (ph === 1) puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 10, e.x + 54 + v.rnd(-6, 6), e.y - 66, v.rnd(-4, 12), -30, 1);
      else if (ph > 1 && ph < 4) { puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 9, e.x + (v.rand() < 0.6 ? 52 : -100) + v.rnd(-10, 10), e.y - 50 + v.rnd(-8, 20), v.rnd(-6, 14), -36, 1); if (v.rand() < 0.22) puff(F.fireS, v.rand() < 0.5 ? 0 : 9, 9, 18, e.x + [-104, 72, 112, 128][v.rand() * 4 | 0] + v.rnd(-8, 8), e.y + v.rnd(6, 38), 0, -18, 1); }
      else if (ph > 3 && e.hp < e.mhp * 0.5) puff(F.smoke, v.rand() < 0.5 ? 0 : 7, 7, 10, e.x + v.rnd(-40, 40), e.y - 40, v.rnd(-6, 10), -36, 1);
    }
    function drawHive(c, e) {
      var t = v.t, dying = e.dying > 0, x = Math.round(e.x) + (dying && !v.calm ? ((t * 40 | 0) % 3) - 1 : 0), y = Math.round(e.y), hy = y + Math.round(Math.sin(t * 1.7) * 3), ph = e.phase, k, f, o, q, rest = e.lt > 0, live = !rest && !dying && e.y >= e.ty - 1, d = hv.d, lit = !dying && e.flash > 0 && !v.calm && ((t * 16) | 0) & 1;
      if (rest && e.lt > 1.66 && ph > 0) ph--;                                  /* the blow falls first, then the damage is seen */
      if (ph < 4) {
        o = 6 + (LT ? Math.round(hv.jw * 10) : 0); f = LT ? F.face[ph] : F.pface[0];
        D(c, F.gown[ph > 1 ? 1 : 0], x, y);
        if (ph > 1 && LT) { D(c, F.gallery[0], x, hy); for (k = 0; k < 7; k++) { q = hv.hit > 0 && (k * 5 + (t * 3 | 0)) % 3 === 0 ? 2 : rest || Math.sin(t * 2.1 + k * 2.4) > 0.55 ? 3 : (t * 2.6 + k * 0.7 | 0) & 1; D(c, F.rev[(k % 3) * 4 + q], x + REV[k * 2], hy + REV[k * 2 + 1]); } }
        if (LT) D(c, F.throat[(t * 22 | 0) & 3], x, hy + 3 + (o >> 1));
        D(c, LT ? F.jaw[Math.min(ph, 2) * 4 + [0, 1, 2, 3][(t * 3.4 | 0) & 3]] : F.pjaw[0], x, hy + o); D(c, f, x, hy);
        if (lit && LT) { c.globalAlpha = 0.2; T(c, WL, f, x, hy); c.globalAlpha = 1; }
        /* what looks at you over the bar */
        q = Math.round(clamp((v.P.x - x) / 110, -1, 1) * 7); k = ph === 3 ? 1 : 0; o = rest ? (t * 12 | 0) & 1 : (t % 3.7) > 0.12;
        if (o) { S(c, F.eye[ph > 1 ? 1 : 0], x - 29 + q + k * 6, hy - 27 + k); if (ph < 2) S(c, F.eye[0], x + 29 + q, hy - 27); }
        k = Math.round(-hv.hat * 26 * Math.abs(Math.sin(hv.hat * 7)) + Math.sin(t * 1.7 - 0.7) * 2); D(c, LT ? F.board[ph ? 1 : 0] : F.pboard[0], x, y - 66 + k); D(c, F.tassel[rest ? 3 : [0, 1, 2, 1][(t * 2.2 | 0) & 3]], x, y - 68 + k);
        if (ph === 2 && v.beams.alpha > 0) maw(c, x, hy + 14);
        glove(c, -1, x, y + 14, hv.hl, hv.fl, 0); glove(c, 1, x, y + 24, hv.hr, hv.fr, 0);
        return;
      }
      /* the true form */
      if (dying && d >= 2.2 && LT) {
        for (k = 0; k < 22; k++) { q = t * 3.1 + k * 0.571; if (Math.sin(q) < 0) D(c, F.page[(k * 3 + t * 13 | 0) & 7], x + Math.cos(q) * (46 + (k % 5) * 9), hy + Math.sin(q) * (24 + (k % 4) * 7) - 6); }
        if (v.calm || d < 4.6 || (t * 11 | 0) & 1 || d > 5.5) D(c, F.core[(t * 14 | 0) & 3], x, hy); D(c, F.r2out[(t * 1.4 | 0) & 1], x, hy + 6 + Math.round(Math.sin(t * 9) * 2));
        for (k = 0; k < 22; k++) { q = t * 3.1 + k * 0.571; if (Math.sin(q) >= 0) D(c, F.page[(k * 3 + t * 13 | 0) & 7], x + Math.cos(q) * (46 + (k % 5) * 9), hy + Math.sin(q) * (24 + (k % 4) * 7) - 6); }
        return;
      }
      k = hv.turn & 7; o = Math.round(hv.door); f = !LT ? F.pbox[0] : dying ? (d < 0.5 ? F.boxX[0] : F.boxS[k]) : o ? F.boxO[o - 1] : e.hp < e.mhp * 0.5 ? F.boxS[k] : F.box[k];
      D(c, f, x, hy); if (LT && (o > 1 || (dying && d < 0.5))) D(c, F.r2[dying || hv.hit > 0 ? 2 : v.G.sayT > 0 && v.G.who === e.def.name ? 3 : (t * 0.8 | 0) & 1], x, hy + 31);
      if (LT && (lit || (dying && d > 1.7))) { c.globalAlpha = dying ? clamp(d - 1.7, 0, 0.5) * (v.calm ? 0.8 : 1.5) : 0.2; T(c, WL, f, x, hy); c.globalAlpha = 1; }
      if (v.beams.alpha > 0 && !o) maw(c, x, hy + 8);
      if (!dying) { glove(c, -1, x, y + 14 + Math.round(Math.sin(t * 2.3) * 2), hv.hl, hv.fl, 1); glove(c, 1, x, y + 24 + Math.round(Math.sin(t * 2.3 + 2) * 2), hv.hr, hv.fr, 1); }
      else if (d < 2) { q = Math.max(0, d - 0.25); glove(c, -1, x - q * 22, y + 14 + q * q * 90, 48, 0, 1); q = Math.max(0, d - 0.55); glove(c, 1, x + q * 26, y + 24 + q * q * 90, 48, 0, 1); }
    }
    /* one hand: s -1 the reader's left; h how far out it is; r thrown back; off: it has lost its arm */
    function glove(c, s, x, y, h, r, off) {
      var k = clamp(Math.round((96 - h) / 12), 0, 4), X = Math.round(x + s * h), j = r > 0.45 ? 1 : 0;
      if (off) D(c, F.hand[(s > 0 ? 4 : 0) + (h < 72 ? 2 : 0) + j], X, y); else D(c, LT ? (s > 0 ? F.armR : F.armL)[k * 2 + j] : (s > 0 ? F.parmR : F.parmL)[0], X, y);
      if (r > 0.1) S(c, F.eye[1], X, y - j * 2); else if (v.boss && v.boss.lt <= 0 && v.boss.phase !== 0 && v.boss.dying <= 0) S(c, F.eye[0], X, y);
    }
    function maw(c, x, y) { var a = v.beams.lethal ? 1 : v.beams.alpha; if (!LT || (!v.beams.lethal && (v.t * 16 | 0) & 1 && !v.calm)) return; c.globalAlpha = a; D(c, F.maw[(v.t * 18 | 0) & 3], x, y); c.globalAlpha = 1; }

    /* ---------------------------------------------------------- the two beams, laid slice by slice so that every pixel stays whole: white heart, pink as wide as it kills, dark rim. Dashes while they only aim */
    function onRay(x, y) { var b = v.beams, k, a, dx = x - b.x, dy = y - b.y, p; for (k = 0; k < 2; k++) { a = k ? b.a1 : b.a0; p = dx * Math.cos(a) + dy * Math.sin(a); if (p > 0 && Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) < 12) return true; } return false; }
    function rays(c) {
      var b = v.beams, k, a, u, w, f, s, r, g, x, y, off = v.t * (b.lethal ? 460 : 90), m, n = b.lethal ? 1 : 0; c.globalAlpha = b.lethal ? 1 : 0.6 + 0.4 * b.alpha; if (!LT) return raysPlain(c, n);
      for (k = 0; k < 2; k++) {
        a = k ? b.a1 : b.a0; u = Math.cos(a); w = Math.sin(a);
        if (Math.abs(w) > Math.abs(u)) { f = F.ray[n]; g = 1 / Math.abs(w); m = f[2] * g + 0.5 | 0; for (y = Math.round(b.y) + (w > 0 ? 4 : -4); y > -2 && y < H + 2; y += w > 0 ? 1 : -1) { s = (y - b.y) / w; r = (((s - off) % 64 + 64) % 64 | 0) + f[5]; if (r < 0 || r >= f[3]) continue; c.drawImage(LT, f[0], f[1] + r, f[2], 1, Math.round(b.x + u * s - f[4] * g), y, m, 1); } }
        else { f = F.rayH[n]; g = 1 / Math.abs(u); m = f[3] * g + 0.5 | 0; for (x = Math.round(b.x) + (u > 0 ? 6 : -6); x > -2 && x < W + 2; x += u > 0 ? 1 : -1) { s = (x - b.x) / u; r = (((s - off) % 64 + 64) % 64 | 0) + f[4]; if (r < 0 || r >= f[2]) continue; c.drawImage(LT, f[0] + r, f[1], 1, f[3], x, Math.round(b.y + w * s - f[5] * g), 1, m); } }
      }
      c.globalAlpha = 1;
    }
    /* the same without the second picture */
    function raysPlain(c, n) { var b = v.beams, k, a, u, w, s, y, q, i; for (i = 0; i < 3; i++) for (k = 0; k < 2; k++) { a = k ? b.a1 : b.a0; u = Math.cos(a); w = Math.max(0.12, Math.sin(a)); q = (n ? [15, 10, 5][i] : [5, 3, 1][i]) / w | 0; for (y = Math.round(b.y) + 4; y < H; y++) { s = (y - b.y) / w; R(c, ['#26082e', '#d13b74', '#ffffff'][i], Math.round(b.x + u * s - q / 2), y, q, 1); } } c.globalAlpha = 1; }

    /* ---------------------------------------------------------- the page's own buttons and the ending, on the same paper: looks only, and only while this skin is on */
    function dress() {
      try {
        if (document.getElementById('qs-skin-a')) return; var e = document.createElement('style'), o = '.qs-ov[data-skin="a"] '; e.id = 'qs-skin-a';
        e.textContent = [
          '.qs-btn{background:rgba(28,8,34,.74);border-color:#f0bf43;color:#fbf0d2;box-shadow:3px 3px 0 rgba(11,8,24,.8)}', '.qs-btn:active{background:#f0bf43;color:#2f1f38;border-color:#fff}',
          '.qs-end{background:rgba(11,8,24,.38)}',
          '.qs-end__in{box-sizing:border-box;padding:26px 26px 24px 40px;color:#2f1f38;background:linear-gradient(90deg,transparent 20px,#d63a35 20px,#d63a35 22px,transparent 22px),repeating-linear-gradient(0deg,rgba(139,106,98,.16) 0 1px,transparent 1px 20px),#f0dbae;box-shadow:0 0 0 2px #2f1f38,0 0 0 4px #f0bf43,0 0 0 6px #ad5f1f,0 0 0 8px #1f0e22,14px 16px 0 6px rgba(11,8,24,.6)}',
          '.qs-end__stamp{display:inline-block;color:#a92438;text-shadow:2px 2px 0 #dabb8e;border:4px solid #a92438;outline:2px solid #a92438;outline-offset:3px;padding:10px 14px 6px}', '.qs-end__stamp.is-tenure{color:#175a4e;border-color:#175a4e;outline-color:#175a4e}',
          '.qs-end__cite,.qs-end__stats span,.qs-end__dim{color:#5c4452}', '.qs-end__stats b{color:#a92438;text-shadow:2px 2px 0 #dabb8e}', '.qs-end__tease{color:#97205e}',
          '.qs-end__links a{color:#12304a;border-color:#12304a;background:rgba(251,240,210,.6)}', '.qs-end__links a:hover,.qs-ov[data-skin="a"] .qs-end__links a:focus{background:#12304a;color:#fbf0d2}',
          '.qs-end__btns button{background:#f0bf43;color:#2f1f38;border-color:#2f1f38;box-shadow:4px 4px 0 #2f1f38}', '.qs-end__btns button.qs-l2{background:#a92438;color:#fff8e0}',
          '.qs-end.is-back .qs-end__in{padding:12px 12px 12px 30px}', '.qs-end.is-back .qs-end__stamp{border-width:3px;padding:6px 9px 3px}'
        ].map(function (r) { return o + r; }).join('') + '@media (max-width:520px){' + o + '.qs-end__in{padding:20px 12px 18px 28px}}';
        (document.head || document.documentElement).appendChild(e);
      } catch (x) {}
    }

    /* ---------------------------------------------------------- a small window: columns of 80 to 226. The same bench, one thing under another */
    var slimKey = '', slimLs = [];
    function slim(c, w, h, k) {
      var G = v.G, x = k ? 9 : 4, n = w - 13, y = 7, t = v.t, i, s, e = v.target, talk = G.sayT > 0 && G.say, q, m;
      function box(lab, val, col) { pit(c, x, y, n, 27); text(c, lab, x + 5, y + 5, 5, 1, 0); text(c, val, x + n - 5, y + 15, col, 1, 2); y += 30; }
      wood(c, w, h, k);
      if (!k) {
        box('SCORE', v.fmt(G.score), 0); box('HI', v.fmt(G.hi), 1); if (n > 130) { box(G.tlb ? 'FINAL' : 'STAGE ' + (v.loop === 2 ? '2-' : '') + G.stage, v.stageName.length * 8 < n - 10 ? v.stageName : v.stageName.split(' ')[0], 3); } else box('STAGE', G.tlb ? 'FINAL' : (v.loop === 2 ? '2-' : '') + G.stage, 3);
        pit(c, x, y, n, 36); text(c, 'CHAIN', x + 5, y + 5, 5, 1, 0); text(c, G.chain > 0 ? String(G.chain) : '-', x + n - 5, y + 15, 1, 1, 2); R(c, '#0f3440', x + 5, y + 26, n - 10, 5); bar(c, x + 5, y + 26, n - 10, 5, G.gauge, G.gauge < 0.3 && (t * 12 | 0) & 1 ? '#fffff0' : '#53ac5c', '#cbf094', '#175a4e'); y += 39;
        if (v.loop === 2) { pit(c, x, y, n, 26); text(c, 'RANK', x + 5, y + 5, 5, 1, 0); R(c, '#26082e', x + 5, y + 16, n - 10, 5); bar(c, x + 5, y + 16, n - 10, 5, G.rank, '#f56f8f', '#ffabb0', '#97205e'); y += 29; }
        box('CITED', v.fmt(G.cites), 1); if (y + 32 < h - 18) box(n > 86 ? 'MAX CHAIN' : 'MAX', String(G.maxChain), 0);
        if (e && y + 80 < h - 18) { pit(c, x, y, n, 78); s = icon(e); q = x + (n >> 1); if (s) { m = Math.min(1, (n - 10) / s[2], 58 / s[3]); mini(c, s, q, y + 36, m); if (e.type === 'impact') mini(c, F.hub[e.phase === 2 ? 1 : 0], q, y + 36, m); } else if (e.phase > 3) small(c, F.pbox[0], q, y + 38, 0.42); else { m = Math.min(0.45, (n - 8) / 160); small(c, F.pjaw[0], q, y + 40, m); small(c, F.pface[0], q, y + 40, m); small(c, F.pboard[0], q, y + 40 - 66 * m | 0, m); } if (e.mhp > 3) bar(c, x + 5, y + 71, n - 10, 2, e.hp / e.mhp, '#d63a35', '#fb9a63', '#751a3e'); y += 81; }
        if (y < h - 16) text(c, n > 76 ? 'CREDIT ' + v.credit : 'CR ' + v.credit, w >> 1, h - 13, (t * 2 | 0) & 1 ? 4 : 5, 1, 1);
        return;
      }
      y = Math.max(8, under(v.screen.exit), under(v.screen.pause)); m = Math.max(1, (n - 8) / 17 | 0);
      pit(c, x, y, n, 34); text(c, 'SHIPS', x + 5, y + 5, 5, 1, 0); if (G.lives > m) { S(c, F.head[0], x + 5, y + 15); text(c, 'x' + G.lives, x + 24, y + 18, 0, 1, 0); } else if (G.lives > 0) for (i = 0; i < G.lives; i++) S(c, F.head[0], x + 5 + i * 17, y + 15); else text(c, 'LAST ONE', x + 5, y + 18, 2, 1, 0); y += 37;
      pit(c, x, y, n, 36); text(c, 'BOMBS', x + 5, y + 5, 5, 1, 0); if (G.bombs > m) { S(c, F.stampi[0], x + 5, y + 14); text(c, 'x' + G.bombs, x + 24, y + 19, 0, 1, 0); } else if (G.bombs > 0) for (i = 0; i < G.bombs; i++) S(c, F.stampi[0], x + 5 + i * 17, y + 14); else text(c, 'NONE', x + 5, y + 19, 2, 1, 0); y += 39;
      pit(c, x, y, n, 56); for (i = 0; i < 3; i++) S(c, F.bottle[i * 2 + (i === G.weapon ? 1 : 0)], x + 14 + i * (n - 28 >> 1), y + 24); text(c, 'LV' + G.level, x + 5, y + 44, G.weapon + 2, 1, 0); for (i = 0; i < 4 && n > 100; i++) S(c, F.cell[i < G.level ? 1 : 0], x + n - 66 + i * 15, y + 43); y += 59;
      if (y + 84 < h) { q = talk ? whoOf(G.who) : 0; i = x + (n - 80 >> 1); if (n < 80) { pit(c, x, y, n, 72); c.save(); c.beginPath(); c.rect(x + 3, y + 3, n - 6, 66); c.clip(); } else S(c, F.well[4], i, y); S(c, F.bust[q + (talk ? (G.sayN < G.say.length && (t * 9 | 0) & 1 ? 1 : 0) : (t % 4.2) > 4.05 ? 2 : 0)], n < 80 ? x + (n - 66 >> 1) : i + 7, y + (n < 80 ? 3 : 7)); if (n < 80) c.restore(); y += 84; }
      if (talk) { m = Math.max(6, (n - 10) / 8 | 0); if (slimKey !== G.say + m) { slimKey = G.say + m; slimLs = v.wrap(G.say, m); } i = Math.min(slimLs.length, (h - y - 14) / 11 | 0); if (i > 0) { R(c, '#0b0818', x + 3, y + 4, n, i * 11 + 9); R(c, '#2f1f38', x, y, n, i * 11 + 10); R(c, '#f0dbae', x + 1, y + 1, n - 2, i * 11 + 8); q = Math.floor(G.sayN); for (s = Math.max(0, slimLs.length - i), m = 0; m < s; m++) q -= slimLs[m].length + 1; for (m = 0; m < i && q > 0; m++) { text(c, slimLs[s + m].slice(0, q), x + 5, y + 5 + m * 11, 7, 1, 0); q -= slimLs[s + m].length + 1; } } }
      else { s = v.legend; if (n > 118 && h - y > s.length * 13 + 14) for (i = 0; i < s.length; i++) { q = s[i].split(/\s+/); S(c, F.keycap[0], x, h - 12 - (s.length - i) * 13); text(c, q[0], x + 23, h - 11 - (s.length - i) * 13, 7, 1, 1); text(c, q.slice(1).join(' '), x + 54, h - 10 - (s.length - i) * 13, 0, 1, 0); } }
    }
    /* two pixels in the last row of each picture name the build it was made in. A wrong or half-loaded one: better today's look than a torn one */
    function mark(im) { var x = mk(2, 1).getContext('2d'), s = 'STAMP', d, j; x.drawImage(im, 0, im.height - 1, 2, 1, 0, 0, 2, 1); try { d = x.getImageData(0, 0, 2, 1).data; } catch (e) { return true; } for (j = 0; j < 6; j++) if (Math.abs(d[j < 3 ? j : j + 1] - parseInt(s.substr(j < 3 ? j * 2 : 2 + (j - 3) * 2, 2), 16)) > 2) return false; return true; }
    function signed() { var z = ['SIZE']; if (at.width !== z[0] || at.height !== z[1] || gr.width !== z[2] || gr.height !== z[3]) throw new Error('a picture has the wrong size'); if (!mark(at) || !mark(gr)) throw new Error('a picture is not of this build'); }
    return {
      scale: 1, fit: 'sharp',
      ready: function () { if (failed) throw new Error(failed); if (left > 0) return false; if (ok) return true;   /* one piece of the work a frame, behind the old look, so that no frame is long */
        if (!AT) { AT = mk(at.width, at.height); AT.getContext('2d').drawImage(at, 0, 0); signed(); } else if (!WH) WH = tinted('#ffffff', 0.8); else if (!DK) DK = tinted('#0a0a24', 1); else { ok = true; dress(); fetchLast(); return true; } return false; },
      tick: tick, world: world, over: over, panels: panels, narrow: narrowBand, flash: flash
    };
  };
})();
