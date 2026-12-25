
    /* ------------------------------------------------------------ the hour, and how dread undoes it */
    var FADE = [];
    function hour() {
      var was = { sky: day.sky.clone(), hemiSky: day.hemiSky.clone(), hemiGround: day.hemiGround.clone(), sun: day.sun.clone(), y: ctx.sunAt[1] };
      day.sky.setRGB(.150, .058, .150); day.hemiSky.setRGB(.60, .46, .86); day.hemiGround.setRGB(.40, .23, .27); day.sun.setRGB(1.75, .92, .62); ctx.sunAt[1] = 21;
      function now() { scene.background.copy(day.sky); if (scene.fog) scene.fog.color.copy(day.sky); ctx.hemi.color.copy(day.hemiSky); ctx.hemi.groundColor.copy(day.hemiGround); ctx.sun.color.copy(day.sun); } now();
      undo.push(function () { ['sky', 'hemiSky', 'hemiGround', 'sun'].forEach(function (k) { day[k].copy(was[k]); }); if (Math.abs(ctx.sunAt[1] - 21) < .01) ctx.sunAt[1] = was.y; });
    }
    function finish() {
      [[mWall, 0x7a4a4a], [mStone, 0x7a4a4a], [mStoneL, 0x7a4a4a], [mFlag, 0x7a4a4a], [mLeaf, 0x6a4030], [mGrass, 0x8a4a40], [mRoad, 0x8a5a5a], [mPave, 0x7a4444]].concat(FADE).forEach(function (f) { var e = { mat: f[0], from: new T.Color(0xffffff), to: new T.Color(f[1]) }; ctx.fading.push(e); undo.push(function () { var i = ctx.fading.indexOf(e); if (i >= 0) ctx.fading.splice(i, 1); }); });
      mesh(stone, mStone, { name: 'nyStone', recv: 1, cast: 1 }); mesh(bulbsG, mGlobeS, { name: 'nyLights', glow: 1 });
      var sm = keep(new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), s = mesh(shade, sm, { cast: 1, name: 'nyShade' }); s.userData.nyShade = 1; s.renderOrder = -20;
      (ctx.cloudGroups || []).forEach(hide);
      if (base.bm) { var c = CELL.banner, t = keep(atlas.tex.clone()), m0 = base.bm.map; t.repeat.set(c.u1 - c.u0, c.v1 - c.v0); t.offset.set(c.u0, c.v0); t.needsUpdate = true; base.bm.map = t; undo.push(function () { base.bm.map = m0; }); }
      buildField(); cuts = [mWall, mGlass, mTube, mLet].map(cutOf); [wall, metal, trimG, glass, glow, tubes, letters, signG, boards, small_, stone, bulbsG, shade] .forEach(function (g) { if (g) g.p = g.n = g.c = g.u = g.d = g.x = []; }); atlas.c = atlas.g = null;
    }
    // every shader is made now, plain, before anybody patches a material: three keeps one list of uniforms a material, the last made, and picture.js switches between two sets
    function warm() {
      FIELDS.forEach(function (f) { place(f, ctx.camera.position); f.cuts.forEach(function (c) { if (f.l[0] && f.l[0][5] && !c.m.instanceColor) c.m.setColorAt(0, COL.set(0xffffff)); c.m.visible = true; }); });          // every instanced mesh as it will be: an instance colour that turns up later is another shader
      var g = new T.Group(), ms = PARTS[0] && PARTS[0].ms; if (ms) cuts.forEach(function (m, i) { var o = new T.Mesh(ms[i].geometry, m); o.receiveShadow = !i; g.add(o); }); g.name = 'nyWarm'; root.add(g); scene.add(root); root.visible = false; warming = g;
    }
    var warming = null;
    function compile() { root.visible = true; try { renderer.compile(root, ctx.camera, scene); } catch (e) { try { renderer.compile(scene, ctx.camera); } catch (e2) {} } root.remove(warming); warming = null; root.visible = false; made = true; }
    // the old town goes and this one comes in one stroke, when all the parts are there (the shell says so): until then nothing is half replaced
    function show() { if (!made || up || gone) return; root.visible = true; hiddenNow(true); up = true; if (base.sky && base.sky.parent) { var p = base.sky.parent; p.remove(base.sky); undo.push(function () { p.add(base.sky); }); } }
    var small_ = null, cuts = [], made = false;
    function hiddenNow(on) { hidden.forEach(function (o) { o.visible = !on; }); }

    /* ------------------------------------------------------------ per frame */
    var V0 = new T.Vector3(), V1 = new T.Vector3();
    function flick(b, t, d) { // each sign has its own hour to fail: steady, then stuttering, then dark. Reduced motion: it only dims
      var x = (d - b.at * .75) / .22; if (x <= 0) return 1; if (ctx.reduced) return clamp(1 - x, .12, 1); if (x >= 1) return Math.sin(t * 1.3 + b.at * 50) > .985 ? .6 : .07; return Math.sin(t * 6.1 + b.at * 90) + Math.sin(t * 2.3 + b.at * 40) * 1.2 > 2.0 - 2.6 * (1 - x) - .9 ? 1 : .12 + .3 * (1 - x);
    }
    // which hills stand between the camera and the man? A line against a flattened ball, a little larger than it is. They go, and come back when he is clear of them
    function lookThrough(cam, dt) {
      var n = 0; for (var i = 0; i < HILLS.length; i++) { var h = HILLS[i], r = h[2] + .7, k = h[2] / (h[3] + 2), ax = cam.x - h[0], ay = (cam.y + 2) * k, az = cam.z - h[1], y1, yes = 0; for (var j = 0; j < 2; j++) { y1 = (uMan.value.y - 1.5 + j * 2.4 + 2) * k; var dx = uMan.value.x - h[0] - ax, dy = y1 - ay, dz = uMan.value.z - h[1] - az, t = clamp(-(ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), x = ax + dx * t, y = ay + dy * t, z = az + dz * t; if (x * x + y * y + z * z < r * r) yes = 1; }
        h[4] = clamp((h[4] || 0) + (yes ? 5 : -2.5) * dt, 0, 1); if (h[4] > 0 && n < 4) uHills.value[n++].set(h[0], h[1], h[2] + .5, h[4]); } while (n < 4) uHills.value[n++].set(1e6, 0, 0, 0);
    }
    var frame = 0, power = 1;
    function update(st) {
      if (st.endgame) { down(); return; } if (!up) show(); if (!up) return;
      var N = st.fight && ctx.parts && ctx.parts.night, n = N ? N.k : 0, more = N ? 1 + .30 * n + .40 * N.boost : 1; uNight.value = n; uCutR.value = N ? 0 : 3.1; if (N) uWind.value.copy(N.wind); else uWind.value.w = 0; uSky.value = n > .5 ? uDark.value : uDay.value;
      var d = st.dread, t = st.t, cam = st.camera, i, b, on = 0; frame++; uT.value = t % 10000; uDread.value = d; uSheen.value = ctx.parts && ctx.parts.picture ? 0 : 1; dome.position.copy(cam.position); uMan.value.set(st.player.position.x, st.player.position.y + 1.5, st.player.position.z); if (N) { for (i = 0; i < 4; i++) uHills.value[i].set(1e6, 0, 0, 0); } else lookThrough(cam.position, st.dt || .02);
      for (i = 0; i < PARTS.length; i++) {
        b = PARTS[i]; b.k += (flick(b, t, d) - b.k) * .22; on += b.k / PARTS.length; b.tube.color.setRGB(b.k * more, b.k * more * (1 - .5 * d), b.k * more * (1 - .5 * d)); b.let.color.copy(b.tube.color);
        // is the camera in the house, or the house between the camera and the man? In the fight only the first, and only a camera that flies about
        var p = b.p, c = Math.cos(p.yaw), s = Math.sin(p.yaw), x0 = cam.position.x - p.x, z0 = cam.position.z - p.z, x1 = uMan.value.x - p.x, z1 = uMan.value.z - p.z, ax = x0 * c - z0 * s, az = x0 * s + z0 * c, bx = x1 * c - z1 * s, bz = x1 * s + z1 * c, hw = p.w / 2 + 1, hd = p.d / 2 + 1.2; if (N) { hw = p.w / 2 - .5; hd = p.d / 2 - .5; }
        var inside = Math.abs(ax) < hw + .4 && Math.abs(az) < hd + .4 && cam.position.y < b.H + .3, t0 = 0, t1 = 1, dx = bx - ax, dz = bz - az;
        [[ax, dx, hw], [az, dz, hd]].forEach(function (q) { if (Math.abs(q[1]) < 1e-6) { if (Math.abs(q[0]) > q[2]) t1 = -1; return; } var a = (-q[2] - q[0]) / q[1], e = (q[2] - q[0]) / q[1]; t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e)); });
        if (!inside && t1 > t0 && t0 < .5 && Math.abs(ax) < hw + 2.4 && Math.abs(az) < hd + 2.8 && cam.position.y < b.H + .3 && !N) inside = true;      // under its canopy with the wall in the way: better no house than a ceiling
        var cut = !N && !inside && t1 > t0 && cam.position.y + (uMan.value.y - cam.position.y) * t1 < b.H + 1.5; b.g.visible = !inside; if (b.p.doorMesh) b.p.doorMesh.visible = !inside;
        if (cut !== b.cut) { b.cut = cut; b.ms[0].material = cut ? cuts[0] : mWall; b.ms[1].material = cut ? cuts[1] : mGlass; b.ms[2].material = cut ? cuts[2] : b.tube; b.ms[3].material = cut ? cuts[3] : b.let; } if (cut) { cuts[2].color.copy(b.tube.color); cuts[3].color.copy(b.tube.color); }
      }
      power += (on - power) * (1 - Math.exp(-(st.dt || .02) * 1.2)); uPow.value = (.25 + .75 * power) * (1 - .45 * d) * more;      // a sign may stutter; the light in the street follows slowly uPool.value = clamp(1.15 - d * 1.3, 0, 1);
      var g = clamp(1.2 - d * .9, .3, 1); mGlobe.color.setRGB(g, g * (1 - .72 * d), g * (1 - .85 * d));
      if (lodAt.distanceToSquared(cam.position) > 4 || frame === 1) { lodAt.copy(cam.position); for (i = 0; i < FIELDS.length; i++) place(FIELDS[i], cam.position); }
      if (stays && base.bm) stays.visible = base.bm.opacity > .5 && n < .5; if (N && !open_ && n > .5) { open_ = true; clearSquare(); }
      if (frame % 6 === 0) {
        for (i = 0; i < STR.length; i++) { b = STR[i]; if (!b.off && (!b.a.parent || !b.b.parent)) { b.off = true; b.m.forEach(function (m) { m.visible = false; }); } }
        var flat = false; if (flowers) for (i = 0; i < flowers.l.length; i++) { var q = flowers.l[i]; if (q.p.gone && q[7] === 1) { q[7] = .12; flat = true; } } if (flat) place(flowers, cam.position);
      }
    }
    // the fight is over the square: what hangs there at the height of his eyes comes down, or every target is behind a string of bulbs. The streets beyond keep theirs
    var open_ = false; function clearSquare() { STR.forEach(function (s) { if (s.off || Math.min(Math.abs(s.x0), Math.abs(s.x1)) > 20) return; s.off = true; s.m.forEach(function (m) { m.visible = false; }); }); (base.g ? base.g.children : []).forEach(function (m) { if (m.material === base.bm) m.visible = false; }); }
    function down() { // the old town again, whole
      if (gone) return; gone = true; if (up) hiddenNow(false); up = false; PARTS.forEach(function (b) { if (b.p.doorMesh) b.p.doorMesh.visible = true; }); scene.remove(root); undo.slice().reverse().forEach(function (f) { try { f(); } catch (e) {} }); undo.length = 0;
    }
    function quality(q) { qual = q; lodK = [.45, .8, 1][clamp(q | 0, 0, 2)]; lodAt.set(1e9, 0, 0); }
    quality(qual);
