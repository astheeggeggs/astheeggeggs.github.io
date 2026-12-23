/* winter.js - what the snow is for: footprints, skating on the lake, and New Year's Eve. Defines window.QuestWinter(api) only.
   festive.js builds it (inside decorate) and calls it; the host only sees it through the festive kit. Without this file the
   Christmas town is the same town with the lake shut and nobody leaving tracks.

   var w = window.QuestWinter({ THREE, scene, audio, height, view, showToast, day, hemi, sun, lake: {x, z, r} });
   w.nye       New Year's Eve: 31 December, and 1 January until six in the morning. The town is dark and there are fireworks
   w.newYear   31 December and 1 January: the wishes are for the new year rather than for Christmas
   w.ice(x, z)                      is that the frozen lake
   w.skate(dt, st)                  the man on the ice, in place of the host's walking. st: { player, pstate, wx, wz (where the keys
                                    push, world, unit length or 0), collide(x, z, r) }. -> true if it moved him, false: walk as usual
   w.skatePose(dt, st)              after the host's pose, every frame; st.skating: what skate() said (false puts his limbs back)
   w.update(dt, { player, baddies, air, driving, car: {x, z, yaw, speed}, endgame })      prints, tracks, scratches
   w.lift(pitch)                    how much higher than the man the camera looks that night
   w.sky(t, camera, st)             st: { running, endgame, dread }. rockets, stars, the countdown. -> the light they throw on the snow, 0..1 (w.light is its colour)
   Test hooks: ?festive=nye is the 31st whatever the date; &midnight=20 puts midnight 20 s after the page opened.

   The clock is the visitor's own: at their midnight the town counts down from ten. Plain ES5, never throws into the host. */
(function () {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function query(k) { try { var m = String(window.location.search || '').match(new RegExp('[?&]' + k + '=([^&]*)')); return m ? m[1] : null; } catch (e) { return null; } }

  window.QuestWinter = function (api) {
    var T = api.THREE, scene = api.scene, L = api.lake || { x: 0, z: 40, r: 9 }, self = {}, ICE_R = L.r * 0.965;    // the ice is a twelve-sided disc: this is where its sides are
    var d0 = new Date(), forced = query('festive') === 'nye', mo = d0.getMonth(), dd = d0.getDate();
    self.nye = forced || (mo === 11 && dd === 31) || (mo === 0 && dd === 1 && d0.getHours() < 6);
    self.newYear = self.nye || (mo === 0 && dd === 1);
    var YEAR = d0.getFullYear() + (mo === 11 ? 1 : 0);                          // the one that is coming, or has just come
    self.year = YEAR;

    /* ---------------------------------------------------------------- marks on the ground: one instanced quad each, oldest reused */
    var qm = new T.Matrix4(), qq = new T.Quaternion(), qe = new T.Euler(), qp = new T.Vector3(), qs = new T.Vector3(), qc = new T.Color(), now = 0;
    function Marks(n, life, colour, opacity) {
      var g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      var m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n), i;
      m.frustumCulled = false; m.receiveShadow = true; m.userData.questFest = 'bare'; m.renderOrder = 1; this.m = m; this.n = n; this.life = life; this.at = 0; this.scan = 0; this.rec = [];
      qm.makeScale(0, 0, 0); for (i = 0; i < n; i++) { m.setMatrixAt(i, qm); m.setColorAt(i, qc.setHex(colour)); this.rec.push(null); }
      scene.add(m);
    }
    Marks.prototype.put = function (i, k) { var r = this.rec[i]; qe.set(0, r.yaw, 0); qq.setFromEuler(qe); qp.set(r.x, r.y, r.z); qs.set(r.w * k, 1, r.l * k); qm.compose(qp, qq, qs); this.m.setMatrixAt(i, qm); this.m.instanceMatrix.needsUpdate = true; };
    Marks.prototype.add = function (x, y, z, yaw, w, l, hex) {
      var i = this.at; this.at = (i + 1) % this.n; this.rec[i] = { x: x, y: y, z: z, yaw: yaw, w: w, l: l, t: now }; this.put(i, 1);
      if (hex !== undefined) { this.m.setColorAt(i, qc.setHex(hex)); this.m.instanceColor.needsUpdate = true; }
    };
    Marks.prototype.age = function () {                                          // snow fills them in: a sixteenth of them looked at each frame
      for (var j = 0, k = Math.ceil(this.n / 16); j < k; j++) { var i = this.scan; this.scan = (i + 1) % this.n; var r = this.rec[i]; if (!r) continue; var u = (now - r.t - this.life) / 6; if (u <= 0) continue; if (u >= 1) { this.put(i, 0); this.rec[i] = null; } else this.put(i, 1 - u); }
    };
    var FOOT = 0x8ea4c8, prints = new Marks(620, 40, FOOT, 0.62), tyres = new Marks(420, 26, 0x8496b8, 0.5);
    function ice(x, z) { return Math.hypot(x - L.x, z - L.z) < ICE_R; }
    self.ice = ice;
    var KERB = [-12.2, -7.8, 7.8, 12.2];
    function ground(x, z) { if (Math.abs(x) < 45) for (var i = 0; i < 4; i++) if (Math.abs(z - KERB[i]) < 0.3) return 0.13; return 0.036; }    // the kerbs stand up out of it
    var walkers = [];
    function walk(key, x, z, yaw, onGround) {                                    // a print for each 0.62 units walked, left and right by turns
      var w = walkers[key]; if (!w) { walkers[key] = { x: x, z: z, d: 0, s: 1 }; return; }
      var d = Math.hypot(x - w.x, z - w.z); if (d > 3) { w.x = x; w.z = z; w.d = 0; return; }                     // put somewhere else: no trail across the town
      if (d < 0.001) return; var h = Math.atan2(x - w.x, z - w.z); w.x = x; w.z = z; w.d += d;
      if (w.d < 0.62) return; w.d = 0; w.s = -w.s;
      if (!onGround || ice(x, z) || Math.abs(x) > 78 || Math.abs(z) > 78) return;
      prints.add(x + Math.cos(h) * 0.17 * w.s, ground(x, z), z - Math.sin(h) * 0.17 * w.s, h, 0.23, 0.42, FOOT);
    }
    var carAt = null;
    function track(c) {
      if (!carAt) { carAt = { x: c.x, z: c.z }; return; }
      var d = Math.hypot(c.x - carAt.x, c.z - carAt.z); if (d < 0.9) return; if (d > 5) { carAt = null; return; }
      var s = Math.sin(c.yaw), k = Math.cos(c.yaw), h = Math.atan2(c.x - carAt.x, c.z - carAt.z), i, x, z; carAt.x = c.x; carAt.z = c.z;
      for (i = -1; i < 2; i += 2) { x = c.x + i * 1.05 * k - s * 1.4; z = c.z - i * 1.05 * s - k * 1.4; if (Math.abs(x) < 78 && Math.abs(z) < 78) tyres.add(x, ice(x, z) ? 0.046 : ground(x, z), z, h, 0.42, d + 0.12, ice(x, z) ? 0xffffff : 0x8496b8); }
    }
    self.update = function (dt, st) {
      now += dt; var i, b; if (st.driving) { on = false; upright(st.player); }
      if (!st.endgame) {
        if (st.driving) { walkers[0] = null; if (st.car) track(st.car); } else { carAt = null; walk(0, st.player.position.x, st.player.position.z, 0, !st.air); }
        for (i = 0; i < st.baddies.length; i++) { b = st.baddies[i]; if (b.mesh && b.mesh.visible && !(b.ko > 0)) walk(i + 1, b.mesh.position.x, b.mesh.position.z, 0, b.mesh.position.y < 0.3); else walkers[i + 1] = null; }
      }
      prints.age(); tyres.age();
    };

    /* ---------------------------------------------------------------- the ice: he keeps what speed he has, and the keys only lean on it */
    var PUSH = 13, DRAG = 0.3, TOP = 12.5, vx = 0, vz = 0, on = false, dirty = false, stride = 0, spin = 0, spinN = 0, wasAir = false, lean = 0, scr = 0, told = false, jumps = 0, best = 0;
    self.skate = function (dt, st) {
      var p = st.player.position, ps = st.pstate, here = ice(p.x, p.z);
      if (!here && !(on && ps.air)) { if (on) { on = false; ps.speed = Math.min(9, Math.hypot(vx, vz)); } return false; }
      if (!on) { on = true; vx = Math.sin(ps.yaw) * ps.speed; vz = Math.cos(ps.yaw) * ps.speed; stride = 0; spinN = 0; wasAir = ps.air; if (!told && api.showToast) { told = true; api.showToast('REVIEWERS DO NOT SKATE', 3.2); } }
      var n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, i, k = ps.air ? 0.2 : 1, sp, x, z, a;
      for (i = 0; i < n; i++) {
        vx += st.wx * PUSH * k * h; vz += st.wz * PUSH * k * h; a = Math.exp(-DRAG * k * h); vx *= a; vz *= a;
        sp = Math.hypot(vx, vz); if (sp > TOP) { vx *= TOP / sp; vz *= TOP / sp; } if (sp < 0.25 && !st.wx && !st.wz) vx = vz = 0;
        x = p.x + vx * h; z = p.z + vz * h;
        if (!st.collide(x, z, 0.5)) { p.x = x; p.z = z; } else if (!st.collide(x, p.z, 0.5)) { p.x = x; vz *= -0.35; } else if (!st.collide(p.x, z, 0.5)) { p.z = z; vx *= -0.35; } else { vx *= -0.35; vz *= -0.35; }
      }
      sp = Math.hypot(vx, vz); ps.speed = Math.min(9, sp); self.speed = sp;
      var want = sp > 0.6 ? Math.atan2(vx, vz) : st.wx || st.wz ? Math.atan2(st.wx, st.wz) : ps.yaw, d = turn(want, ps.yaw); ps.yaw += d * Math.min(1, dt * 7);
      // how hard he is turning: what the keys push across the way he is going
      var side = sp > 1 ? (st.wx * vz - st.wz * vx) / sp : 0; lean += (-side * 0.3 * Math.min(1, sp / 7) - lean) * Math.min(1, dt * 7);
      stride += dt * (st.wx || st.wz ? 6.2 : 0); self.pushing = !!(st.wx || st.wz);
      if (!ps.air && here && sp > 1.2) { scr += sp * dt; if (scr > 0.8) { scr = 0; var hd = Math.atan2(vx, vz), s = Math.sin(stride) > 0 ? 1 : -1; prints.add(p.x + Math.cos(hd) * 0.2 * s, 0.046, p.z - Math.sin(hd) * 0.2 * s, hd + (self.pushing ? 0.22 * s : 0), 0.06, 0.95, 0xffffff); } }
      return true;
    };
    var MARKS2 = ['1.4', '0.9', '2.0', '1.1', '0.0', '1.7'];
    function upright(m) { if (!dirty) return; dirty = false; var u = m.userData; m.rotation.z = 0; [u.la, u.ra, u.ll, u.rl].forEach(function (l) { l.rotation.z = 0; }); lean = 0; }
    self.skatePose = function (dt, st) {
      var m = st.player, u = m.userData, ps = st.pstate;
      if (!st.skating) { on = false; upright(m); return; }
      dirty = true; m.rotation.z = lean;
      if (ps.air) {
        if (!wasAir) { spin = 0; spinN = self.speed > 8 ? 3 : self.speed > 3.5 ? 2 : 1; } spin += dt * 6.2832 * spinN / 0.73; m.rotation.y = ps.yaw + Math.min(spin, 6.2832 * spinN);       // up for 0.73 s (quest.js: 9.5 up, 26 down)
        u.la.rotation.x = u.ra.rotation.x = -2.9; u.la.rotation.z = 0.16; u.ra.rotation.z = -0.16; u.ll.rotation.x = u.rl.rotation.x = 0; u.ll.rotation.z = -0.05; u.rl.rotation.z = 0.05; m.rotation.z = 0;
      } else {
        if (wasAir && spinN) {                                                    // down again, on the ice: the panel
          var s = clamp(4.6 + spinN * 0.32 + Math.min(0.4, self.speed / 30), 0, 5.9), rec = spinN > best; best = Math.max(best, spinN); jumps++;
          if (api.showToast) api.showToast('JUDGES: ' + s.toFixed(1) + ' · ' + (s - 0.1).toFixed(1) + ' · REVIEWER 2: ' + MARKS2[jumps % MARKS2.length], rec ? 3.2 : 2.4); spinN = 0;
        }
        var g = Math.min(1, self.speed / 5), w = self.pushing ? Math.sin(stride) : 0.35, a = Math.max(0, w), b = Math.max(0, -w);
        u.ll.rotation.x = 0.75 * a * g; u.ll.rotation.z = -0.34 * a * g; u.rl.rotation.x = 0.75 * b * g; u.rl.rotation.z = 0.34 * b * g;                                       // one leg pushes out and back while the other carries him
        u.la.rotation.x = -0.75 * w * g; u.ra.rotation.x = 0.75 * w * g; u.la.rotation.z = -(self.pushing ? 0.3 : 0.85) * g; u.ra.rotation.z = (self.pushing ? 0.3 : 0.85) * g;
        m.position.y = 0.03;
      }
      wasAir = ps.air;
    };

    /* ---------------------------------------------------------------- New Year's Eve */
    self.light = new T.Color(0x000000);
    if (!self.nye) { self.sky = function () { return 0; }; return self; }
    var D = api.day; if (D) { D.sky.setHex(0x141c3c); D.hemiSky.setHex(0x7d92d0); D.hemiGround.setHex(0x3c4874); D.sun.setHex(0x7f98e0); }
    // stars, and every spark of every firework: two clouds of square points. A spark's whole flight is worked out in the shader
    var VS = 'attribute vec3 vel; attribute vec4 info; attribute vec3 col; uniform float uT; uniform float uH; varying vec4 vC;\n' +          // info: born, life, gravity, size
      'void main(){ float a = uT - info.x; float u = a / info.y; vec3 p = position + vel * (1.0 - exp(-1.7 * a)) / 1.7; p.y -= info.z * a * a * 0.5;\n' +
      'vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float live = step(0.0, a) * step(u, 1.0);\n' +
      'float tw = u > 0.55 ? 0.35 + 0.65 * step(0.4, fract(sin(floor(a * 14.0) + position.x * 7.0 + vel.x * 31.0) * 43.0)) : 1.0; vC = vec4(col * (u < 0.06 ? 1.6 : 1.0), live * (1.0 - u * u) * tw);\n' +
      'gl_PointSize = live * info.w * uH / max(1.0, -mv.z); if (live < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }';
    var FS = 'varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, 1.0);\n#include <colorspace_fragment>\n}';
    var N = 3400, geo = new T.BufferGeometry(), aP = new Float32Array(N * 3), aV = new Float32Array(N * 3), aI = new Float32Array(N * 4), aC = new Float32Array(N * 3), at = 0, U = { uT: { value: 0 }, uH: { value: 500 } }, i;
    for (i = 0; i < N; i++) { aI[i * 4] = -999; aI[i * 4 + 1] = 1; }
    geo.setAttribute('position', new T.BufferAttribute(aP, 3)); geo.setAttribute('vel', new T.BufferAttribute(aV, 3)); geo.setAttribute('info', new T.BufferAttribute(aI, 4)); geo.setAttribute('col', new T.BufferAttribute(aC, 3));
    var sparks = new T.Points(geo, new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sparks.frustumCulled = false; sparks.renderOrder = 4; sparks.userData.questFest = 'bare'; scene.add(sparks);
    var sg = new T.BufferGeometry(), sp = new Float32Array(420 * 3), a, e; for (i = 0; i < 420; i++) { a = Math.random() * 6.2832; e = Math.asin(0.04 + 0.95 * Math.random()); sp[i * 3] = Math.cos(a) * Math.cos(e) * 190; sp[i * 3 + 1] = Math.sin(e) * 190; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 190; }
    sg.setAttribute('position', new T.BufferAttribute(sp, 3)); var stars = new T.Points(sg, new T.PointsMaterial({ color: 0xcfdcff, size: 2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -1; stars.userData.questFest = 'bare'; scene.add(stars);
    function spark(x, y, z, x2, y2, z2, born, life, grav, size, c) { var k = at; at = (at + 1) % N; aP[k * 3] = x; aP[k * 3 + 1] = y; aP[k * 3 + 2] = z; aV[k * 3] = x2; aV[k * 3 + 1] = y2; aV[k * 3 + 2] = z2; aI[k * 4] = born; aI[k * 4 + 1] = life; aI[k * 4 + 2] = grav; aI[k * 4 + 3] = size; aC[k * 3] = c.r; aC[k * 3 + 1] = c.g; aC[k * 3 + 2] = c.b; }
    var COL = [0xff4438, 0xffc83a, 0x46e06a, 0x4ab4ff, 0xd070ff, 0xff70b0, 0xfff2d0].map(function (h) { return new T.Color(h); });
    var DIGIT = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };   // five rows of three
    var rockets = [], flash = 0, next = 1.2, volley = 0, sinceYear = 0, count = -1, el = null, elT = 0, owed = false, greetT = -99, heard = false;
    function touch() { ['position', 'vel', 'info', 'col'].forEach(function (k) { geo.attributes[k].needsUpdate = true; }); }
    // from behind the roofs, mostly where he is looking: up for a second and a bit, a tail of embers, then the burst
    function rocket(t, cam, kind) {
      var f = Math.atan2(-cam.matrixWorld.elements[8], -cam.matrixWorld.elements[10]) + (Math.random() - 0.5) * (kind === 'year' ? 0.35 : 1.5), R = 62 + Math.random() * 22, x = cam.position.x + Math.sin(f) * R, z = cam.position.z + Math.cos(f) * R, y = 18 + Math.random() * 13, up = 1.15 + Math.random() * 0.4, c = COL[Math.random() * COL.length | 0], i;
      if (kind === 'year') y = 25;
      for (i = 0; i < 26; i++) { var u = i / 26, w = u * (2 - u); spark(x + (Math.random() - 0.5) * 0.5, 2 + (y - 2) * w, z + (Math.random() - 0.5) * 0.5, 0, 0, 0, t + u * up, 0.45, 3, 0.34, COL[1]); }
      rockets.push({ t: t + up, x: x, y: y, z: z, c: c, kind: kind || ['ball', 'ball', 'ring', 'willow', 'two'][Math.random() * 5 | 0], cam: { x: cam.position.x, z: cam.position.z } }); touch();
    }
    function burst(r) {
      var i, n, a, e, v, s, q, c2 = COL[(COL.indexOf(r.c) + 2) % COL.length], t = r.t;
      if (r.kind === 'year') {                                                    // the date in lights, square on to him
        var str = String(YEAR), dx = r.x - r.cam.x, dz = r.z - r.cam.z, dl = Math.hypot(dx, dz) || 1, rx = -dz / dl, rz = dx / dl, W = str.length * 4 - 1, k, row, b;
        for (k = 0; k < str.length; k++) for (row = 0; row < 5; row++) for (b = 0; b < 3; b++) if (DIGIT[str.charAt(k)][row] & (4 >> b)) for (q = 0; q < 4; q++) { var px = (k * 4 + b - (W - 1) / 2 + (q & 1) * 0.5) * 2.0 * 1.7, py = (2 - row - (q >> 1) * 0.5) * 2.0 * 1.7; spark(r.x, r.y, r.z, rx * px, py, rz * px, t, 4.4, 0.25, 0.62, COL[k === str.length - 1 ? 0 : 1]); }
      } else {
        n = r.kind === 'willow' ? 110 : r.kind === 'ring' ? 60 : 130; q = Math.random() * 3;
        for (i = 0; i < n; i++) {
          a = Math.random() * 6.2832; e = Math.asin(Math.random() * 2 - 1); v = r.kind === 'willow' ? 7 + Math.random() * 8 : 17 + Math.random() * 3; s = 1;
          if (r.kind === 'ring') { a = i / n * 6.2832; v = 19; spark(r.x, r.y, r.z, Math.cos(a) * v * Math.cos(q), Math.sin(a) * v * 0.92, Math.cos(a) * v * Math.sin(q), t, 1.9, 1.6, 0.5, r.c); continue; }
          if (r.kind === 'two' && i > n * 0.6) s = 0.45;
          spark(r.x, r.y, r.z, Math.cos(a) * Math.cos(e) * v * s, Math.sin(e) * v * s, Math.sin(a) * Math.cos(e) * v * s, t, r.kind === 'willow' ? 2.8 + Math.random() : 1.5 + Math.random() * 0.7, r.kind === 'willow' ? 3.4 : 2.2, 0.52, r.kind === 'willow' ? COL[1] : s < 1 ? c2 : r.c);
        }
      }
      touch(); flash = Math.min(1, flash + 0.75); self.light.copy(r.kind === 'willow' ? COL[1] : r.c); boom(Math.hypot(r.x - r.cam.x, r.z - r.cam.z) / 300, r.kind === 'willow' || r.kind === 'year');
    }
    function noise(ac) { if (noise.b && noise.ac === ac) return noise.b; var n = ac.sampleRate | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noise.b = b; noise.ac = ac; return b; }
    function quiet() { return !heard || (api.musicWanted && !api.musicWanted()); }                    // behind the title screens, or the music pill is off
    function boom(late, crackle) {                                                // far off and soft: it goes on all night behind a game that has its own noises
      if (quiet()) return;
      try {
        var ac = api.audio && api.audio(); if (!ac || ac.state !== 'running') return; var t = ac.currentTime + late, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise(ac); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0002, t + 0.85); s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + 0.9);
        if (crackle) for (var i = 0; i < 16; i++) { var o = ac.createBufferSource(), h = ac.createBiquadFilter(), q = ac.createGain(), tt = t + 0.35 + Math.random() * 1.3; o.buffer = noise(ac); h.type = 'highpass'; h.frequency.value = 3000; q.gain.setValueAtTime(0.014, tt); q.gain.exponentialRampToValueAtTime(0.0002, tt + 0.03); o.connect(h); h.connect(q); q.connect(ac.destination); o.start(tt, Math.random() * 0.8); o.stop(tt + 0.04); }
      } catch (e) {}
    }
    function bells() {                                                            // six bells in rounds, three times down the scale
      if (quiet()) return;
      try {
        var ac = api.audio && api.audio(); if (!ac || ac.state !== 'running') return; var F = [698.5, 587.3, 523.3, 466.2, 440, 349.2], k, j;
        for (k = 0; k < 18; k++) for (j = 0; j < 4; j++) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + 0.1 + k * 0.23 + Math.floor(k / 6) * 0.2; o.frequency.value = F[k % 6] * [0.5, 1, 1.19, 2][j]; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime([0.018, 0.03, 0.012, 0.01][j], t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + [2.4, 1.6, 1.1, 0.7][j]); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 2.5); }
      } catch (e) {}
    }
    /* the count: the last ten seconds of the year by their own clock, and what comes after */
    var born = Date.now(), qmid = query('midnight');
    function toMidnight() { if (qmid !== null && isFinite(+qmid)) return (born + (+qmid) * 1000 - Date.now()) / 1000; var n = new Date(); return (n.getMonth() === 11 ? new Date(n.getFullYear() + 1, 0, 1) : new Date(n.getFullYear(), 0, 1)).getTime() / 1000 - n.getTime() / 1000; }
    function show(html, cls) {
      if (!api.view) return; if (!el) { el = document.createElement('div'); el.className = 'qw-count'; el.setAttribute('aria-live', 'polite'); el.style.cssText = 'position:absolute;left:0;right:0;top:20%;z-index:6;pointer-events:none;text-align:center;font-family:"Press Start 2P",monospace;color:#ffd84a;text-shadow:3px 3px 0 #000,-2px 0 0 #000,0 -2px 0 #000;line-height:1.5'; api.view.appendChild(el); }
      el.style.fontSize = cls === 'n' ? 'clamp(2.4rem,11vw,6rem)' : 'clamp(.9rem,4.2vw,2.4rem)'; el.textContent = html;
    }
    function hide() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
    var lastT = -1, L2 = 0, gaze = 0;
    self.lift = function (pitch) { return (3.0 + 1.5 * gaze) * clamp(1.5 - pitch * 1.7, 0, 1); };                  // the host's camera looks this much higher; a view dragged to look down stays down
    self.sky = function (t, cam, st) {
      var dt = lastT < 0 ? 0 : clamp(t - lastT, 0, 0.2), i, m; lastT = t; U.uT.value = t; U.uH.value = api.height ? api.height() : 500;
      stars.position.copy(cam.position); var clear = 1 - clamp(st.dread * 1.6, 0, 1), away = !!st.endgame; stars.visible = clear > 0.02 && !away; stars.material.opacity = 0.9 * clear;
      m = toMidnight(); if (m > 0) owed = true; heard = !!st.running && !away;                  // owed: this page has seen the old year, so it is due the greeting, late if he was elsewhere
      if (st.running && !away) {
        if (m > 0 && m <= 10) { i = Math.ceil(m); if (i !== count) { count = i; show(String(i), 'n'); if (api.blip) try { api.blip(); } catch (e) {} } }
        else if (m <= 0 && owed && m > -600) { owed = false; greetT = t; show('HAPPY NEW YEAR', 'h'); volley = 16; next = 0; bells(); }
        else if (el && t - greetT > 5.5) hide();
      } else if (el) hide();
      if (away) { sparks.visible = rockets.length > 0; rockets.length = 0; flash = 0; if (L2 > 0) L2 = 0; return 0; }
      gaze += clamp((volley > 0 || (m <= 10 && m > 0) || t - greetT < 9 ? 1 : 0) - gaze, -dt * 0.4, dt * 0.6);
      sparks.visible = true; if ((next -= dt) <= 0 && dt > 0) {
        if (volley > 0) { volley--; rocket(t, cam, volley === 3 ? 'year' : null); next = 0.28 + Math.random() * 0.3; sinceYear = 0; }
        else { sinceYear++; var yr = sinceYear > 9; if (yr) sinceYear = 0; rocket(t, cam, yr ? 'year' : null); next = Math.random() < 0.3 ? 0.35 : 1.6 + Math.random() * 2.6; }
      }
      for (i = rockets.length - 1; i >= 0; i--) if (t >= rockets[i].t) burst(rockets.splice(i, 1)[0]);
      flash = Math.max(0, flash - dt * 1.5); L2 += clamp(flash * flash - L2, -dt * 0.35, dt * 4); return L2;
    };
    return self;
  };
})();
