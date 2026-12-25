// a scripted player, for node and for the page: think(Z, S, h) -> { mx, mz (which way to walk), jump, yaw, pitch, fire }. S: { p, pvy, air, eye, collide }
(typeof window !== 'undefined' ? window : globalThis).mkBot = function (o) {
  o = Object.assign({ aim: true, dodge: true, err: 0.022, turn: 3.6, lag: 0.22, walk: 'dodge' }, o); var st = { dir: [0, 0], next: 0, t: 0, yaw: null, pitch: 0, last: {}, hist: [], ex: 0, ey: 0, et: 0, jump: false, sd: 1 };
  function ang(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function risk(Z, S, dx, dz) {
    var p = S.p, c = 0, i, q, T, F = Z.F, stuck = false, x = p.x, z = p.z, sh = Z.shots, L = Z.lit; for (T = 0.05; T < 1.15; T += 0.09) {
      if (!stuck && (dx || dz)) { var nx = x + dx * 0.81, nz = z + dz * 0.81; if (S.collide(nx, nz, 0.5)) stuck = true; else { x = nx; z = nz; } }
      for (i = 0; i < sh.length; i++) { q = sh[i]; if (!q.fly) continue; var X = q.x + q.vx * T, Y = q.y + q.vy * T, Zz = q.z + q.vz * T; if (q.k === 'bar') { if (Math.abs((x - X) * q.nx + (z - Zz) * q.nz) < 0.9 && Math.abs((x - X) * q.nz - (z - Zz) * q.nx) < 1.05) c += 6; } else if (Math.hypot(x - X, z - Zz) < q.r + 0.25 && Math.abs(Y - 1.35) < 1.3) c += 6; }
      Z.marks.forEach(function (m) { var left = m.dur - m.t; if (Math.abs(left - T) < 0.06 && Math.hypot(x - m.x, z - m.z) < m.r + 0.3) c += 9; else if (left > T && Math.hypot(x - m.x, z - m.z) < m.r) c += 0.15; });
      if (F.ph === 1) { var g = Z.car.g.position, s = Math.sin(Z.car.yaw), k = Math.cos(Z.car.yaw), v = Math.abs(Z.car.v), gx = g.x + s * v * T, gz = g.z + k * v * T, lx = (x - gx) * k - (z - gz) * s, lz = (x - gx) * s + (z - gz) * k; if (Math.abs(lx) < 2.4 && Math.abs(lz) < 5.4) c += 6; Z.bikes.forEach(function (b) { if (b.st === 'dash' || b.st === 'aim') { var u = (x - b.g.position.x) * b.dx + (z - b.g.position.z) * b.dz, w = Math.abs((x - b.g.position.x) * b.dz - (z - b.g.position.z) * b.dx); if (u > -1 && w < 1.7) c += 0.8; } else if (b.st === 'escort' && b.g.visible && Math.hypot(x - b.g.position.x, z - b.g.position.z) < 2.4) c += 1; }); }
      if (F.mode === 'light' && Math.hypot(x - L.x, z - L.z) < L.r + 0.6) c += L.lock ? 2 : 0.35;
    }
    var home = Math.hypot(x, z - 3); c += Math.max(0, home - 10) * 0.12 + (stuck ? 1.2 : 0) + (dx || dz ? 0.02 : 0.05); return c;
  }
  return function (Z, S, h) {
    var out = { mx: 0, mz: 0, jump: false, yaw: st.yaw || 0, pitch: st.pitch, fire: false }, p = S.p, F = Z.F, i; st.t += h; if (st.yaw === null) st.yaw = S.yaw || 0; if (!F || Z.phase !== 'fight') return out;
    if (o.walk === 'dodge') { if (st.t > st.next) { st.next = st.t + o.lag; var best = 1e9, D = [[0, 0]]; for (i = 0; i < 8; i++) D.push([Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]); D.forEach(function (d) { var c = risk(Z, S, d[0], d[1]) - (d[0] === st.dir[0] && d[1] === st.dir[1] ? 0.1 : 0); if (c < best) { best = c; st.dir = d; } }); } out.mx = st.dir[0]; out.mz = st.dir[1];
      Z.bands.forEach(function (b) { if (!b.on || b.a < 0.4) return; var d = Math.hypot(p.x - b.x, p.z - b.z) - b.r; if (d > 0 && d / b.v < 0.30) out.jump = true; }); Z.shots.forEach(function (q) { if (q.k === 'cone' && Math.hypot(q.x - p.x, q.z - p.z) < 3.2) out.jump = true; }); }
    if (o.walk === 'strafe') { if (st.t > st.next) { st.next = st.t + 0.7 + Math.random() * 0.9; st.sd = -st.sd; } var y = st.yaw; out.mx = Math.cos(y) * st.sd; out.mz = -Math.sin(y) * st.sd; if (S.collide(p.x + out.mx * 0.7, p.z + out.mz * 0.7, 0.5)) { st.sd = -st.sd; } if (Math.random() < h * 0.45) out.jump = true; }
    // the nearest thing that glows, by the angle he has to turn
    var T = null, bs = 1e9, e = S.eye; Z.weak.forEach(function (w) { if (w.hp <= 0 || w.shut) return; var dx = w.p.x - e.x, dy = w.p.y - e.y, dz = w.p.z - e.z, d = Math.hypot(dx, dy, dz), a = Math.abs(ang(Math.atan2(-dx, -dz), st.yaw)) + d * 0.02, side = 0; if (F.ph === 1 && w.key === 'tyre') { var c = Z.car, lx = (e.x - c.g.position.x) * Math.cos(c.yaw) - (e.z - c.g.position.z) * Math.sin(c.yaw); if (lx * c.wheels[w.i].x < 0) side = 9; } if (a + side < bs && !side) { bs = a; T = w; } });
    if (T && o.aim) { var k = T.key + T.i, L = st.last[k], v = { x: 0, y: 0, z: 0 }; st.hist.push([st.t, k, T.p.x, T.p.y, T.p.z]); while (st.hist.length > 12) st.hist.shift(); var f = st.hist[0]; if (f[1] === k && st.t - f[0] > 0.05) { v.x = (T.p.x - f[2]) / (st.t - f[0]); v.y = (T.p.y - f[3]) / (st.t - f[0]); v.z = (T.p.z - f[4]) / (st.t - f[0]); }
      var d0 = Math.hypot(T.p.x - e.x, T.p.y - e.y, T.p.z - e.z), ft = d0 / 70, ax = T.p.x + v.x * ft - e.x, ay = T.p.y + v.y * ft - e.y + 1.25 * ft * ft, az = T.p.z + v.z * ft - e.z; if ((st.et -= h) <= 0) { st.et = 0.25; st.ex = (Math.random() + Math.random() - 1) * o.err * 1.6; st.ey = (Math.random() + Math.random() - 1) * o.err * 1.6; } var wy = Math.atan2(-ax, -az) + st.ex, wp = Math.atan2(ay, Math.hypot(ax, az)) + st.ey, dy = ang(wy, st.yaw), m = o.turn * h; st.yaw += Math.max(-m, Math.min(m, dy)); st.pitch += Math.max(-m, Math.min(m, wp - st.pitch)); out.fire = Math.abs(ang(wy, st.yaw)) < 0.10 && Math.abs(wp - st.pitch) < 0.1; }
    out.yaw = st.yaw; out.pitch = st.pitch; return out;
  };
};
// two thumbs: the left one holds one arrow of the pad, the right one drags the view, or holds A, or taps B, and never two of them. think -> { dir: 'up'|'down'|'left'|'right'|'', act, jump, drag: [dyaw, dpitch] }
(typeof window !== 'undefined' ? window : globalThis).mkThumbs = function (o) {
  var bot = mkBot(Object.assign({ walk: 'dodge', lag: 0.32, err: 0.03, turn: 99 }, o)), t = 0, mode = 'drag', since = 0, SPEED = (o && o.drag) || 2.6, hop = 0;
  return function (Z, S, h) {
    var w = bot(Z, S, h), out = { dir: '', act: false, jump: false, drag: [0, 0] }, dy = Math.atan2(Math.sin(w.yaw - S.yaw), Math.cos(w.yaw - S.yaw)), dp = w.pitch - S.pitch, e = Math.max(Math.abs(dy), Math.abs(dp)); t += h; since += h;
    var fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), a = w.mx * fx + w.mz * fz, s = w.mx * -fz + w.mz * fx; if (Math.hypot(a, s) > 0.1) out.dir = Math.abs(a) > Math.abs(s) ? (a > 0 ? 'up' : 'down') : (s > 0 ? 'right' : 'left');
    if (w.jump && t > hop) { hop = t + 0.5; mode = 'hop'; since = 0; } if (mode === 'hop') { out.jump = since < 0.09; if (since > 0.14) { mode = 'drag'; since = 0; } return out; }
    if (mode === 'drag') { var m = SPEED * h; out.drag = [Math.max(-m, Math.min(m, dy)), Math.max(-m, Math.min(m, dp))]; if (e < 0.035 && since > 0.12) { mode = 'lift'; since = 0; } }
    else if (mode === 'lift') { if (since > 0.10) { mode = 'fire'; since = 0; } }                      // the thumb goes from the view to the button
    else { out.act = true; if (e > 0.10 && since > 0.12 || since > 1.6) { mode = 'back'; since = 0; } }
    if (mode === 'back') { out.act = false; if (since > 0.10) { mode = 'drag'; since = 0; } } return out;
  };
};
