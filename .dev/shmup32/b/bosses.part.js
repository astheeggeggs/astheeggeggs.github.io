    /* ---- THE IMPACT FACTOR and PEER REVIEW. Pasted into skin.js like over.part.js; uses its helpers. Models bosses.h, atlases bossif and bosspr (bosses.sh, bosses.pack.mjs).
       What the skin must do: bossTick(v) once a tick, before its own events are forgotten; bossImpact(c, e, v) / bossPeer(c, e, v) instead of its own enemy(); bossBeams(c, v) under the bullets;
       bossShade(c, e) where shadows are laid (alpha 0.5 set); bossFall(c) beside falling(c): what has come off goes on falling when the boss is gone.
       Pictures: BOSSFILES. The skin fetches them (IM[BOSS0 + k]); a skin without lateAsk leaves that to bossTick. Until they are there: bossPlain. So all of these may be called at any time, pictures or not */
    var BOSSFILES = ['bossif', 'bosspr'], BFR = /*BOSSFRAMES*/{"ifback":[0,[49,1,318,289,159,141],[369,1,318,289,159,141],[689,1,318,289,159,141]],"ifcore":[0,[1,843,154,156,77,81],[157,843,154,156,77,81],[313,843,154,156,77,81]],"ifcovA":[0,[319,1001,49,70,26,36],[955,1001,51,66,27,34],[266,1073,50,60,26,31],[625,1001,53,66,27,34],[1,1001,51,70,26,36]],"ifcovB":[0,[370,1001,49,70,26,36],[1,1073,51,66,27,34],[318,1073,50,60,26,31],[680,1001,53,66,27,34],[54,1001,51,70,26,36]],"ifcovC":[0,[421,1001,49,70,26,36],[54,1073,51,66,27,34],[370,1073,50,60,26,31],[735,1001,53,66,27,34],[107,1001,51,70,26,36]],"ifcovP":[0,[472,1001,49,70,26,36],[107,1073,51,66,27,34],[422,1073,50,60,26,31],[790,1001,53,66,27,34],[160,1001,51,70,26,36]],"ifcovR":[0,[523,1001,49,70,26,36],[160,1073,51,66,27,34],[474,1073,50,60,26,31],[845,1001,53,66,27,34],[213,1001,51,70,26,36]],"ifcovT":[0,[574,1001,49,70,26,36],[213,1073,51,66,27,34],[526,1073,50,60,26,31],[900,1001,53,66,27,34],[266,1001,51,70,26,36]],"ifdrum":[0,[1,1,22,352,11,16],[25,1,22,352,11,16]],"ifgear":[0,[1,355,246,242,123,121],[227,599,242,238,121,119]],"ifred":[0,[249,355,246,242,123,121],[719,599,246,231,123,121],[745,355,224,242,111,121],[497,355,246,242,123,121],[471,599,246,235,123,114],[1,599,224,242,113,121]],"prbox":[1,[1,1114,226,216,113,108],[717,651,230,224,115,112],[241,651,236,232,118,116],[721,387,238,236,119,118],[475,387,244,236,122,118],[1,651,238,235,119,118],[479,651,236,232,118,116],[1,888,230,224,115,112]],"prcav":[1,[1,1475,70,78,35,-12]],"prdie":[1,[73,1475,60,68,30,34],[135,1475,60,68,30,34],[197,1475,60,68,30,34],[259,1475,58,66,29,33],[379,1475,54,64,27,32],[491,1475,50,60,25,30],[435,1475,54,64,27,32],[319,1475,58,66,29,33]],"prhalo":[1,[1,1,402,384,201,193]],"prhandL":[1,[913,1114,81,141,48,70],[84,1332,64,131,32,60]],"prhandR":[1,[1,1332,81,141,33,70],[150,1332,64,131,32,60]],"prjaw":[1,[400,1332,70,92,35,-14],[472,1332,70,92,35,-14]],"prlink":[1,[1,1599,28,24,14,12]],"prmask":[1,[233,888,189,223,95,128],[424,888,188,223,95,128],[614,888,174,223,87,128],[790,888,171,223,87,128]],"prmini":[1,[216,1332,90,92,45,46],[308,1332,90,92,45,46]],"propen":[1,[229,1114,226,216,113,108],[457,1114,226,216,113,108],[685,1114,226,216,113,108],[247,387,226,248,113,108],[1,387,244,262,122,108]],"prshard":[1,[543,1475,45,48,22,23],[1,1555,40,42,19,20],[97,1555,29,29,15,15],[43,1555,52,33,26,14],[128,1555,24,29,11,16]],"prwig":[1,[405,1,308,306,154,167],[715,1,308,304,154,165]]}/*END*/, BI = [0, 0], BDK = [null, null], BJ = typeof BOSS0 === 'number' ? BOSS0 : 60, bPiece = {}, bStep = [0, 0];
    function bossFetch(i) {                                                        // 1 asked for, 2 here, 3 ready to draw, -1 not to be had
      if (BI[i]) return; BI[i] = 1; var j = BJ + i, url = v.base + '../shmup32/b/' + BOSSFILES[i] + '.webp', im;
      function plain() { im = new Image(); im.onload = function () { IM[j] = im; BI[i] = 2; }; im.onerror = function () { BI[i] = -1; }; im.src = url; }
      if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || typeof Promise !== 'function') { plain(); return; }
      fetch(url).then(function (r) { if (!r.ok) throw new Error('404'); return r.blob(); }).then(function (f) { return createImageBitmap(f); }).then(function (m) { IM[j] = m; BI[i] = 2; }, plain);
    }
    function bossPics(i, want) {
      var j = BJ + i, n, g, s = IM[j]; if (BI[i] === 3) return true; if (!s || !s.width) { if (want && !BI[i] && typeof lateAsk !== 'function') bossFetch(i); return false; }
      switch (bStep[i]++) {                                             // a little at each asking
        case 0: for (n in BFR) if (BFR[n][0] === i) { FR[n] = BFR[n].slice(); FR[n][0] = j; } BDK[i] = v.mk(Math.ceil(s.width / 4), Math.ceil(s.height / 4)); g = BDK[i].getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(s, 0, 0, BDK[i].width, BDK[i].height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#02030e'; g.fillRect(0, 0, 1024, 1024); return false;
        case 1: if (!RAY) raysMade(); if (i) torn('mask', 'prmask', 3, [[0, 8], [40, -10], [78, 14], [112, -12], [150, 8], [186, -10], [230, 12], [300, 0]]); else wedges('gear', 'ifred', 0, 5); return false;
        case 2: if (i) torn('wig', 'prwig', 1, [[0, 6], [80, -10], [180, 12], [260, -8], [400, 6]]); else { torn('core', 'ifcore', 2, [[0, 10], [30, -12], [62, 14], [96, -8], [150, 10]]); drumShade(); } return false;
        case 3: if (i) { wedges('box', 'prbox', 0, 6); beamMade(); } else torn('back', 'ifback', 2, [[0, 0], [90, 18], [170, -14], [240, 10], [340, 0]]); return false;
        case 4: bWarm(BDK[i]); return false;                              // drawn once small: the graphics card has them before the boss comes
        case 5: for (n in bPiece) if (BFR[PIECEOF[n]][0] === i) for (g = 0; g < bPiece[n].length; g++) if (!bPiece[n][g].warm) { bPiece[n][g].warm = true; bWarm(bPiece[n][g].c); bStep[i] = 5; return false; } return false;     // one a tick
        default: BI[i] = 3; return true; }
    }
    var WRM = null, PIECEOF = { mask: 'prmask', wig: 'prwig', box: 'prbox', gear: 'ifred', core: 'ifcore', back: 'ifback' }; function bWarm(m) { if (!WRM) WRM = v.mk(24, 24); WRM.getContext('2d').drawImage(m, 0, 0, 24, 24); }
    function cut(n, k, path) { var r = FR[n][k + 1], c = v.mk(r[2], r[3]), g = c.getContext('2d'); g.drawImage(IM[FR[n][0]], r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.globalCompositeOperation = 'destination-in'; g.beginPath(); path(g, r); g.closePath(); g.fillStyle = '#000'; g.fill(); return { c: c, ax: r[4], ay: r[5] }; }
    function torn(name, n, k, L) { bPiece[name] = [0, 1].map(function (h) { return cut(n, k, function (g, r) { g.moveTo(h ? r[2] : 0, 0); for (var i = 0; i < L.length; i++) g.lineTo(r[4] + L[i][1], L[i][0]); g.lineTo(h ? r[2] : 0, r[3]); }); }); }
    function wedges(name, n, k, m) { var out = [], i; for (i = 0; i < m; i++) out.push(cut(n, k, function (g, r) { var a = i / m * TAU + 0.2, b = (i + 1) / m * TAU + 0.2, q = r[2] * 0.8, j; g.moveTo(r[4], r[5]); for (j = 1; j < 6; j++) g.lineTo(r[4] + Math.cos(a) * q * j / 5 - Math.sin(a) * (j & 1 ? 9 : -9), r[5] + Math.sin(a) * q * j / 5 + Math.cos(a) * (j & 1 ? 9 : -9)); g.lineTo(r[4] + Math.cos((a + b) / 2) * q * 1.6, r[5] + Math.sin((a + b) / 2) * q * 1.6); for (j = 5; j > 0; j--) g.lineTo(r[4] + Math.cos(b) * q * j / 5 - Math.sin(b) * (j & 1 ? 9 : -9), r[5] + Math.sin(b) * q * j / 5 + Math.cos(b) * (j & 1 ? 9 : -9)); })); bPiece[name] = out; }
    function bit(c, o, x, y, a, s, sy) { var q = Math.cos(a), z = Math.sin(a); sy = sy || s; c.setTransform(q * s, z * s, -z * sy, q * sy, x + SX, y + SY); c.drawImage(o.c, -o.ax, -o.ay); c.setTransform(1, 0, 0, 1, SX, SY); }
    function bShade(c, n, k, x, y, s) { var f = FR[n], r = f[k + 1], i = BFR[n][0]; c.drawImage(BDK[i], r[0] / 4, r[1] / 4, r[2] / 4, r[3] / 4, x - r[4] * s, y - r[5] * s, r[2] * s, r[3] * s); }
    var DRS = null, BT = [];
    function drumShade() { var g; DRS = v.mk(124, 32); g = DRS.getContext('2d'); g.fillStyle = lin(g, 0, 0, 0, 32, [0, 'rgba(4,3,10,.95)', 0.2, 'rgba(4,3,10,.45)', 0.4, 'rgba(4,3,10,0)', 0.55, 'rgba(4,3,10,0)', 0.8, 'rgba(4,3,10,.5)', 1, 'rgba(4,3,10,.97)']); g.fillRect(0, 0, 124, 32); }
    /* a burst of light in soft rays, drawn once; rays(): turned and stretched, twice against itself */
    var RAY = null;
    function raysMade() { var g, i, j, a, w; RAY = v.mk(320, 320); g = RAY.getContext('2d'); g.translate(160, 160); for (i = 0; i < 13; i++) for (j = 1; j < 5; j++) { a = i / 13 * TAU + 0.35 * Math.sin(i * 7.3); w = (0.045 + 0.05 * (0.5 + 0.5 * Math.sin(i * 4.1))) * j / 2.4; g.globalAlpha = 0.17; g.fillStyle = lin2(g, i & 1 ? '255,214,130' : '255,238,196'); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 200, Math.sin(a - w) * 200); g.lineTo(Math.cos(a + w) * 200, Math.sin(a + w) * 200); g.fill(); } }
    function lin2(g, col) { var q = g.createRadialGradient(0, 0, 0, 0, 0, 158); q.addColorStop(0, 'rgba(' + col + ',1)'); q.addColorStop(0.35, 'rgba(' + col + ',.55)'); q.addColorStop(1, 'rgba(' + col + ',0)'); return q; }
    function rays(c, x, y, r, a, al) { if (!RAY) return; var k, q, z, s = r / 160; c.globalAlpha = al; for (k = 0; k < 2; k++) { q = Math.cos(a) * s; z = Math.sin(a) * s; c.setTransform(q, z, -z, q, x + SX, y + SY); c.drawImage(RAY, -160, -160); a = -a * 0.7 + 1; s *= 0.8; } c.setTransform(1, 0, 0, 1, SX, SY); }
    /* the beam's stuff: one tile 128 long, 64 across, for before (thin, dim) and after (white core, pink, dark edge) */
    function beamMade() {
      for (var q = 0; q < 2; q++) { var c = v.mk(128, 64), g = c.getContext('2d'), d = g.createImageData(128, 64), p = d.data, x, y, u, w, n, a, r, k; for (y = 0; y < 64; y++) for (x = 0; x < 128; x++) { k = (y * 128 + x) * 4; n = 0.5 + 0.25 * Math.sin(x / 128 * TAU * 2 + y * 0.35) + 0.25 * Math.sin(x / 128 * TAU * 5 - y * 0.6 + 1); u = Math.abs(y - 31.5);
          if (q) { w = 6.2 + 1.6 * n; a = u < 13 ? 1 : u < 15.5 ? 0.85 * (15.5 - u) / 2.5 : 0; if (u < w) { p[k] = 255; p[k + 1] = 236 + 19 * n; p[k + 2] = 248; } else if (u < 10.6) { r = (u - w) / (10.6 - w); p[k] = 255; p[k + 1] = 190 * (1 - r) + 40; p[k + 2] = 235 * (1 - r) + 150 * r; } else { p[k] = 70; p[k + 1] = 4; p[k + 2] = 44; } p[k + 3] = 255 * a; }
          else { a = u < 1.6 ? 0.95 : u < 7 ? 0.4 * (1 - (u - 1.6) / 5.4) : 0; if ((x + 128) % 32 < 12) a *= 0.35; p[k] = 255; p[k + 1] = u < 1.6 ? 170 : 60; p[k + 2] = u < 1.6 ? 215 : 150; p[k + 3] = 255 * a; } }
        g.putImageData(d, 0, 0); BT[q] = c; }
    }

    /* ---- what comes off falls, turning, smaller and darker, to whatever is below */
    var BP = [], bpn = 0, bpDone = -1; for (i0 = 0; i0 < 24; i0++) BP.push({ on: false, o: null, n: '', k: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, t: 0, m: 1, s: 1, f: 1, smoke: 0 });
    function off(o, n, k, x, y, vx, vy, w, m, smoke, a) { var p = BP[bpn]; bpn = (bpn + 1) % 24; p.on = true; p.o = o; p.n = n; p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.a = a || 0; p.w = w; p.t = 0; p.m = m; p.s = 1; p.f = 0; p.smoke = smoke; return p; }
    function bossFallStep(dt) { for (var i = 0, p, u; i < 24; i++) { p = BP[i]; if (!p.on) continue; p.t += dt; u = p.t / p.m; p.vy += 300 * dt; p.vx *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.smoke) { p.f += dt * 20 * p.smoke; while (p.f > 1) { p.f--; part(4, p.x + v.rnd(-20, 20), p.y + v.rnd(-20, 20), v.rnd(-16, 16), v.rnd(-40, 0), 0.9, 1.4 * (1 - 0.55 * u)); if (v.rand() < 0.3) part(1, p.x, p.y, v.rnd(-70, 70), v.rnd(-90, 50), 0.6, 1); } } if (u >= 1) { p.on = false; if (p.smoke) { ball('boomm', p.x, p.y, 0.62); burst(2, p.x, p.y, 4, 120, 0.8, 0.6); } } } }
    function bossFall(c) { c.imageSmoothingEnabled = true; if (bpDone === v.n) return; bpDone = v.n; for (var i = 0, p, s; i < 24; i++) { p = BP[i]; if (!p.on) continue; s = 1 - 0.62 * p.t / p.m; if (p.o) bit(c, p.o, p.x, p.y, p.a, s); else if (FR[p.n]) putR(c, p.n, p.k, p.x, p.y, p.a, s, s); } }

    /* ---- state */
    var BO = { id: -1, th: 0, sp: 0.7, num: 0, fired: 0, rec: 0, big: 0, fx: 0, st: 0, jaw: 0, hl: 230, hr: 230, fl: 0, fr: 0, yaw: 0, turn: 0, open: 0, die: 0, halo: 0, came: false, broke: false, h1: false, h2: false, ring: 0, hurt: false }, bPos = { x: 0, y: 0 }, HOLEI = [[-58, -40], [52, -66], [84, 24], [-70, 44], [20, 78], [0, -10]], HOLEP = [[56, 8], [70, -34], [-50, -96], [44, -96], [-68, 14], [6, -112]];
    function bossTick(v) {
      var G = v.G, e = v.boss, dt = v.dt, k, a, x, y, q, d;
      bossPics(0, G.stage > 1 || G.st > 12); if ((v.loop > 1 || G.tlb) && (BI[0] === 3 || !IM[BJ])) bossPics(1, G.stage > 1 || G.st > 12);
      for (k = 0; k < v.nEvents; k++) { q = v.events[k]; if (q.type === 'on') { for (a = 0; a < 24; a++) BP[a].on = false; BO.id = -1; continue; } if (v.t - q.t > 1) continue; if (q.s === 'impact') impactEvent(q, q.x * 2, q.y * 2); else if (q.s === 'hive') peerEvent(q, q.x * 2, q.y * 2); }
      bossFallStep(dt); if (!e || dt <= 0 || (e.type !== 'impact' && e.type !== 'hive')) return;
      x = e.x * 2; y = e.y * 2; if (BO.id !== e.id) { BO.id = e.id; BO.fired = e.fired; BO.num = 64.8; BO.th = 0; BO.sp = 0.7; BO.rec = 0; BO.jaw = 0; BO.hl = BO.hr = 250; BO.fl = BO.fr = 0; BO.yaw = 0; BO.turn = 0; BO.open = 0; BO.die = 0; BO.came = false; BO.broke = BO.h1 = BO.h2 = false; BO.ring = 0; BO.hurt = false; }
      if (!BO.came && e.y >= e.ty) { BO.came = true; ringAt(x, y, 420, 0.7, 'white', 0.7); flash(x, y + (e.type === 'hive' ? 20 : 0), 0.35, 'red', 3, false); }
      if (e.type === 'impact') impactStep(e, x, y, dt); else peerStep(e, x, y, dt);
      // wounds smoke and spit
      d = e.dying > 0 ? 6 : e.hp < e.mhp * 0.35 && e.phase === e.def.phases.length - 1 ? 5 : e.phase; q = e.type === 'impact' ? HOLEI : HOLEP; if (e.type === 'hive' && e.phase > 3 && !(e.dying > 0)) d = e.hp < e.mhp * 0.4 ? 3 : 0; for (k = 0; k < d; k++) if (v.rand() < dt * 6) { part(4, x + q[k][0], y + q[k][1], v.rnd(-20, 20), v.rnd(-120, -50), 1.1, 1.15); if (v.rand() < 0.5) part(1, x + q[k][0], y + q[k][1], v.rnd(-60, 60), v.rnd(-160, 40), 0.7, 1); }
      if (e.lt > 1.1 && v.rand() < dt * 8) ball(v.rand() < 0.4 ? 'booml' : 'boomm', x + v.rnd(-120, 120), y + v.rnd(-90, 80), v.rnd(0.7, 1.1));
    }
    function bossShade(c, e) { c.imageSmoothingEnabled = true;
      var x = e.x * 2 + 44, y = e.y * 2 + 70; if (e.type === 'impact' && BI[0] === 3) { bShade(c, 'ifback', e.phase, x, y, 0.94); } else if (e.type === 'hive' && BI[1] === 3 && !BO.broke) { bShade(c, 'prhalo', 0, x, y - 20, 0.92); if (e.phase > 3) bShade(c, 'prbox', 0, x, y, 0.92); else bShade(c, 'prwig', 0, x, y, 0.92); bShade(c, 'prhandL', 0, x - BO.hl, y + 28, 0.92); bShade(c, 'prhandR', 0, x + BO.hr, y + 48, 0.92); }
    }

    /* ---- THE IMPACT FACTOR */
    var COV = ['ifcovA', 'ifcovB', 'ifcovC', 'ifcovP', 'ifcovR', 'ifcovT'];
    function impactEvent(q, x, y) {
      var k, e = v.enemies[q.type === 'phase' ? q.b : q.a], a; if (!FR.ifgear) return;
      if (q.type === 'phase' && q.a === 1) { for (k = 0; k < 3; k++) { a = -0.7 + k * 0.5; ball('boomm', x + Math.cos(a) * 110, y + Math.sin(a) * 110, 1, k * 0.09); burst(2, x + Math.cos(a) * 110, y + Math.sin(a) * 110, 5, 320, 1.3, 1.2); } }
      if (q.type === 'phase' && q.a === 2) { for (k = 0; k < 6; k++) { v.cover(e, k, bPos); a = Math.atan2(bPos.y * 2 - y, bPos.x * 2 - x); off(null, COV[k], k % 5, bPos.x * 2, bPos.y * 2, Math.cos(a) * 190, Math.sin(a) * 150 - 130, v.rnd(-5, 5), v.rnd(1.3, 1.9), 0.8); ball('booms', bPos.x * 2, bPos.y * 2, 1.2, k * 0.04); } ringAt(x, y, 330, 0.6, 'red', 0.9); flash(x, y, 0.3, 'red', 3.4, false); }
      if (q.type === 'bossDead' && bPiece.gear) { for (k = 0; k < 5; k++) { a = (k + 0.5) / 5 * TAU + 0.2; off(bPiece.gear[k], '', 0, x + Math.cos(a) * 60, y + Math.sin(a) * 60, Math.cos(a) * 230, Math.sin(a) * 200 - 90, v.rnd(1.2, 2.6) * (k & 1 ? 1 : -1), v.rnd(1.8, 2.4), 1.2); } for (k = 0; k < 2; k++) { off(bPiece.core[k], '', 0, x, y, (k ? 1 : -1) * 90, -170, (k ? 1 : -1) * 1.5, 2.3, 1); off(bPiece.back[k], '', 0, x, y, (k ? 1 : -1) * 130, -60, (k ? 1 : -1) * 0.6, 2.6, 0.8); } }
    }
    function impactStep(e, x, y, dt) {
      var d = e.dying > 0 ? 4.2 - e.dying : 0, want = e.dying > 0 ? (d < 0.7 ? 5 : 2.6 * Math.max(0, 1 - d / 2.4)) : e.lt > 0 ? (e.phase === 2 ? 6 : 0.1) : e.phase === 2 ? 2.4 : 0.7, k, a, hpm = e.mhp / e.def.phases[e.phase], rest = e.hp / hpm, tot = 0;
      BO.sp += (want - BO.sp) * Math.min(1, dt * 4); BO.th += BO.sp * dt; for (k = 0; k < e.def.phases.length; k++) { tot += e.def.phases[k]; if (k > e.phase) rest += e.def.phases[k]; } BO.num += (Math.max(0, rest) / tot * 64.8 - BO.num) * Math.min(1, dt * 7);
      if (e.fired !== BO.fired) { BO.fired = e.fired; BO.rec = 1; } BO.rec = Math.max(0, BO.rec - dt * 8);
      if (v.rand() < dt * 10) part(4, x + (v.rand() < 0.5 ? -1 : 1) * (v.rand() < 0.5 ? 46 : 74), y - 116, v.rnd(-14, 14), -60, 0.9, 0.9);
      if (e.phase === 2 && !v.calm && v.rand() < dt * 40) { a = v.rnd(0, TAU); part(0, x + Math.cos(a) * 112, y + Math.sin(a) * 106, -Math.sin(a) * 330 + Math.cos(a) * 90, Math.cos(a) * 330 + Math.sin(a) * 90, 0.35, 0.8); }
      if (e.dying > 0) { if (v.rand() < dt * (5 + d * 3)) ball(v.rand() < 0.5 ? 'boomm' : v.rand() < 0.5 ? 'booml' : 'booms', x + v.rnd(-120, 120), y + v.rnd(-110, 110), v.rnd(0.7, 1.2)); if (d > 1 && v.rand() < dt * 14) { a = v.rnd(0, TAU); part(2, x + Math.cos(a) * 60, y + Math.sin(a) * 60, Math.cos(a) * 300, Math.sin(a) * 300 - 60, 1.2, 1.1); } }
      else if (e.phase === 2 && e.hp < e.mhp * 0.35 && !BO.hurt && !(e.lt > 0)) { BO.hurt = true; ball('booml', x - 66, y - 60, 1); ball('boomm', x + 90, y + 40, 1, 0.12); burst(2, x, y, 12, 380, 1.4, 1.2); ringAt(x, y, 220, 0.45, 'fire', 0.7); }
    }
    function gearAt(c, x, y, red) {                                                // two pictures of the wheel, laid over each other: the light stays where it is while the wheel turns
      var P = Math.PI / 12, a, k, f; if (!red) { a = BO.th % (2 * P); k = a < P ? 0 : 1; f = a / P - k; putR(c, 'ifgear', k, x, y, f * P, 1, 1); c.globalAlpha *= f; putR(c, 'ifgear', 1 - k, x, y, (f - 1) * P, 1, 1); }
      else { P = Math.PI / 3; a = (TAU - BO.th % TAU) % TAU / P; k = Math.floor(a) % 6; f = a - Math.floor(a); putR(c, 'ifred', k, x, y, -f * P, 1, 1); c.globalAlpha *= f * f * (3 - 2 * f); putR(c, 'ifred', (k + 1) % 6, x, y, (1 - f) * P, 1, 1); }
    }
    function counter(c, e, x, y) {                                                 // five drums and a point
      var r = FR.ifdrum[e.phase === 2 ? 2 : 1], n = BO.num * 1000, j, p = 0, low = 0, px, im = IM[FR.ifdrum[0]], q = [0, 0, 0, 0, 0], roll = e.dying > 0; if (roll) n = e.dying > 3 ? v.rand() * 64800 : 0;
      for (j = 0; j < 5; j++) { p = j ? Math.floor(n / Math.pow(10, j)) % 10 + Math.max(0, low - 9) : n % 10; q[4 - j] = p; low = p; } c.fillStyle = '#05040c'; c.fillRect(x - 62, y - 16, 124, 32);
      for (j = 0; j < 5; j++) { px = Math.round(x - 60 + j * 22.4 + (j > 1 ? 8 : 0)); c.drawImage(im, r[0], r[1] + Math.min(q[j], 10) * 32 + 1, r[2], 30, px, y - 15, r[2], 30); } c.fillStyle = e.phase === 2 ? '#ff6a3a' : '#ffd968'; c.fillRect(x - 14, y + 7, 6, 6); c.drawImage(DRS, x - 62, y - 16);
    }
    function bossImpact(c, e, v) { c.imageSmoothingEnabled = true;
      if (BI[0] !== 3) { bossPlain(c, e); return; } if (!FR.ifgear) return; bossFall(c);
      var s = ES[e.i], lit = s ? s.lit : 0, ph = e.phase, d = e.dying > 0 ? 4.2 - e.dying : 0, j = e.dying > 0 && !v.calm ? 3 + d : e.lt > 0.6 && !v.calm ? 3 : 0, x = Math.round(e.x * 2 + (j ? v.rnd(-j, j) : 0)), y = Math.round(e.y * 2 + (j ? v.rnd(-j, j) : 0)), k, a, o, pass, p = 0.5 + 0.5 * Math.sin(v.t * (ph === 2 ? 13 : 5)), open = smooth(2.3, 4.1, d), next = ((e.fired % 6) + 6) % 6, n, hot = ph === 2 ? 1 : 0;
      c.globalCompositeOperation = lighter; glow(c, hot ? 'red' : 'gold', x, y, 230 + 14 * p, (hot ? 0.5 : 0.26) + open * 0.4); if (open > 0) glow(c, 'fire', x, y, 140 + 200 * open, 0.9); c.globalCompositeOperation = over_; c.globalAlpha = 1;
      if (ph < 2) for (k = 0; k < 6; k++) coverAt(c, e, k, 0, next);
      if (ph === 1 && !(e.lt > 0.9)) cartel(c, e, 0);
      for (pass = 0; pass < (lit > 0.02 ? 2 : 1); pass++) { a = 1; if (pass) { c.globalCompositeOperation = lighter; a = lit * (v.calm ? 0.1 : 0.2); } c.globalAlpha = a;
        if (open > 0 && bPiece.back) { for (k = 0; k < 2; k++) bit(c, bPiece.back[k], x + (k ? 1 : -1) * 34 * open, y, (k ? 1 : -1) * 0.1 * open, 1); for (k = 0; k < 5; k++) { n = (k + 0.5) / 5 * TAU + 0.2; bit(c, bPiece.gear[k], x + Math.cos(n) * 46 * open, y + Math.sin(n) * 46 * open, 0.12 * open * (k & 1 ? 1 : -1), 1); } } else { put(c, 'ifback', ph, x, y + (ph < 2 ? 0 : 1)); gearAt(c, x, y, hot); c.globalAlpha = a; }
        if (open > 0) continue; put(c, 'ifcore', ph, x, y); if (!pass) counter(c, e, x, y - 8); }
      if (open > 0) { c.globalCompositeOperation = lighter; c.globalAlpha = 1; glow(c, 'gold', x, y, 70 + 90 * open, 1); glow(c, 'white', x, y, 40 + 70 * open, 1); rays(c, x, y, 160 + 190 * open, v.t * 0.5, 0.9 * open); c.globalCompositeOperation = over_; c.globalAlpha = 1; for (k = 0; k < 2; k++) bit(c, bPiece.core[k], x + (k ? 1 : -1) * 26 * open, y - 8 * open, (k ? 1 : -1) * 0.3 * open, 1); counter(c, e, x, y - 8); }
      c.globalCompositeOperation = lighter; if (lit > 0.02 && s) glow(c, 'gold', s.hx, s.hy, 84, lit * (v.calm ? 0.12 : 0.34));
      for (k = 0; k < 4; k++) { if (hot && k === 0) continue; glow(c, 'fire', x + [-74, -44, 44, 74][k], y - (k % 3 ? 122 : 106), 15 + 4 * Math.sin(v.t * 23 + k * 2), 0.75); }
      if (!hot) { glow(c, 'fire', x, y + 28, 22 + 5 * p, 0.6); } else { glow(c, 'fire', x, y + 32, 48 + 8 * p, 0.75); glow(c, 'red', x, y, 120, 0.25 + 0.15 * p); }
      if (ph) for (k = 0; k < (hot ? 4 : 2); k++) { a = BO.th * (hot ? 1 : 1) - [0.9, 2.5, 3.95, 5.5][k]; glow(c, 'fire', x + Math.cos(a) * 82, y - 10 + Math.sin(a) * 78, 26 + 6 * Math.sin(v.t * 11 + k * 2), 0.5); }
      for (k = -1; k < 2; k += 2) if (BO.rec > 0) glow(c, 'fire', x + k * 26, y + 140, 26, BO.rec * 0.7); c.globalCompositeOperation = over_; c.globalAlpha = 1;
      if (ph === 1 && !(e.lt > 0.9)) cartel(c, e, 1); if (ph < 2) for (k = 0; k < 6; k++) coverAt(c, e, k, 1, next);
    }
    function coverAt(c, e, k, front, next) {
      var a = e.a2 + k / 6 * TAU, q = Math.sin(a), s, x, y, u = 0, f; if ((q > 0) !== !!front) return; v.cover(e, k, bPos); x = bPos.x * 2; y = bPos.y * 2 + 3 * Math.sin(v.t * 3 + k * 2); s = 0.98 + 0.16 * q; f = clamp(Math.round(Math.cos(a) * 2 + 0.6 * Math.sin(v.t * 2.2 + k)), -2, 2) + 2;
      if (e.phase === 0 && !(e.lt > 0) && e.y >= e.ty) u = k === next ? smooth(0.32, 0, e.ft) : k === (next + 5) % 6 ? smooth(0.35, 0.55, e.ft) : 0;
      if (u > 0) { c.globalCompositeOperation = lighter; glow(c, 'fire', x, y, 58 + 14 * u, u); c.globalCompositeOperation = over_; c.globalAlpha = 1; } putS(c, COV[k], f, x, y, s * (1 + 0.1 * u), s * (1 + 0.1 * u));
      if (u > 0) { c.globalCompositeOperation = lighter; glow(c, 'gold', x, y + 3, 22, 0.4 * u); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
    }
    /* the cartel: they cite one another. Gold threads from journal to journal, a citation running along each */
    function cartel(c, e, front) {
      var k, x0, y0, x1, y1, u; c.globalCompositeOperation = lighter; for (k = 0; k < 6; k++) { if ((Math.sin(e.a2 + (k + 0.5) / 6 * TAU) > 0) !== !!front) continue; v.cover(e, k, bPos); x0 = bPos.x * 2; y0 = bPos.y * 2; v.cover(e, (k + 1) % 6, bPos); x1 = bPos.x * 2; y1 = bPos.y * 2; c.globalAlpha = 0.28; c.strokeStyle = '#ff9a2a'; c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.globalAlpha = 0.7; c.strokeStyle = '#ffd98a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); u = (v.t * 1.6 + k * 0.17) % 1; glow(c, 'gold', x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 13, 0.9); } c.globalCompositeOperation = over_; c.globalAlpha = 1;
    }

    /* ---- PEER REVIEW. The mask sits HEADY above e.y, so that the mouth is where the bullets and the beams leave */
    var HEADY = -16, MINI = [[-178, -96], [178, -96]];
    function peerEvent(q, x, y) {
      var k, a; if (BI[1] !== 3) return; y += HEADY;
      if (q.type === 'phase') { for (k = 0; k < (q.a > 2 ? 9 : 6); k++) off(null, 'prshard', k % 5, x + v.rnd(-20, 70), y + v.rnd(-80, 50), v.rnd(-140, 260), v.rnd(-240, -40), v.rnd(-6, 6), v.rnd(1.1, 1.7), 0);
        if (q.a < 3) { a = q.a - 1; off(null, 'prmini', a, x + MINI[a][0], y + MINI[a][1], (a ? 1 : -1) * 70, -160, a ? 2 : -2, 1.8, 1); ball('booml', x + MINI[a][0], y + MINI[a][1], 0.9); burst(2, x + MINI[a][0], y + MINI[a][1], 8, 320, 1.2, 1.1); }
        if (q.a === 2) burst(3, x, y - 40, 12, 260, 1.6); if (q.a === 3) { burst(3, x + 90, y - 40, 16, 300, 2); ball('booml', x + 60, y - 50, 1.2, 0.05); }
        if (q.a === 4) { for (k = 0; k < 2; k++) { off(bPiece.wig[k], '', 0, x, y, (k ? 1 : -1) * 200, -170, (k ? 1 : -1) * 0.9, 2.1, 1); off(bPiece.mask[k], '', 0, x, y, (k ? 1 : -1) * 150, -230, (k ? 1 : -1) * 1.6, 1.9, 1); } burst(3, x, y, 24, 380, 2.2); ringAt(x, y, 460, 0.7, 'white', 0.9); BO.yaw = 0; BO.turn = 0; } }
      if (q.type === 'bossDead') { off(null, 'prhalo', 0, x, y, 0, -40, 0.8, 2.6, 0.6, BO.halo); burst(3, x, y, 30, 420, 3); for (k = 0; k < 3; k++) ringAt(x, y, 420 + k * 220, 0.8 + k * 0.3, k ? 'fire' : 'white', 0.7 - k * 0.2); }
    }
    function peerStep(e, x, y, dt) {
      var ph = e.phase, rest = e.lt > 0, live = !rest && !(e.dying > 0) && e.y >= e.ty - 1, m = ((e.fired % 4) + 4) % 4, tl = 192, tr = 192, n, k, open, d = e.dying > 0 ? 6 - e.dying : 0, a;
      if (e.y < e.ty) { a = smooth(0.35, 1, (e.y + 56) / (e.ty + 56)); tl = tr = 250 - 58 * a; }
      if (live && (ph === 1 || (ph === 4 && e.shut > 0))) { tl = m === 1 || m === 2 ? 96 : 192; tr = m > 1 ? 96 : 192; }
      if (ph === 1 || ph === 4) { n = e.fired - BO.fired; if (n > 0 && n < 5) for (k = 0; k < n; k++) { if ((BO.fired + k) % 2) BO.fr = 1; else BO.fl = 1; } } BO.fired = e.fired; a = Math.min(1, dt * 16); BO.hl += (tl - BO.hl) * a; BO.hr += (tr - BO.hr) * a; BO.fl = Math.max(0, BO.fl - dt * 5); BO.fr = Math.max(0, BO.fr - dt * 5);
      open = !live ? 0 : Math.min(1, e.a * 5) * (ph === 0 ? 0.7 + 0.3 * clamp(e.ft4, 0, 1) : ph === 1 ? 0.35 + 0.65 * clamp(e.ft3 / 0.8, 0, 1) : ph === 2 ? 1 : 0.45 + 0.55 * clamp(e.ft2 / 0.6, 0, 1)); BO.jaw += (open - BO.jaw) * Math.min(1, dt * 14); BO.halo += dt * (e.dying > 0 ? 2.5 * Math.max(0, 1 - d / 5) : [0.25, 0.4, 0.55, 0.7, 1.1][ph]);
      // the box turns a quarter, waits, turns again; open, it stands still
      if (ph > 3) { k = e.dying > 0 ? (d < 2.2 ? 1 : 0) : live && !(e.shut > 0) && e.a > 1 ? 1 : 0; if (BO.turn > 0) { BO.turn -= dt * (k ? 5 : 2); if (BO.turn <= 0) { BO.turn = 0; BO.yaw = 0; } } else if (!k && !(BO.open > 0)) { BO.yaw += dt; if (BO.yaw > 0.75) { BO.turn = 1; BO.yaw = 0; } } n = BO.open; BO.open = clamp(BO.open + dt * (k && BO.turn <= 0 ? 3.6 : -5), 0, 1); if (n === 0 && BO.open > 0) { ringAt(x, y, 260, 0.5, 'gold', 0.9); flash(x, y, 0.25, 'gold', 2.6, false); burst(0, x, y, 14, 420, 0.5, 1); } BO.die += dt * (e.dying > 0 ? (d < 4.6 ? 16 : 16 * Math.max(0, 1 - (d - 4.6) / 0.8)) : 13); }
      if (e.dying > 0) {
        if (!BO.h1 && d > 0.25) { BO.h1 = true; off(null, 'prhandL', 0, x - BO.hl, y + 28, -70, -120, -2.2, 1.9, 1); ball('boomm', x - BO.hl, y + 28, 1.1); burst(2, x - BO.hl, y + 28, 8, 300, 1.2, 1); } if (!BO.h2 && d > 0.55) { BO.h2 = true; off(null, 'prhandR', 0, x + BO.hr, y + 48, 70, -140, 2.4, 1.9, 1); ball('boomm', x + BO.hr, y + 48, 1.1); burst(2, x + BO.hr, y + 48, 8, 300, 1.2, 1); }
        if (!BO.broke && d >= 2.2) { BO.broke = true; for (k = 0; k < 6; k++) { a = (k + 0.5) / 6 * TAU + 0.2; if (bPiece.box) off(bPiece.box[k], '', 0, x + Math.cos(a) * 20, y + Math.sin(a) * 20, Math.cos(a) * 250, Math.sin(a) * 240 - 110, v.rnd(-2.6, 2.6), v.rnd(1.6, 2.3), 1.1); ball('booml', x + Math.cos(a) * 70, y + Math.sin(a) * 70, 1, k * 0.05); } ringAt(x, y, 520, 0.9, 'white', 1); ringAt(x, y, 330, 0.6, 'fire', 0.9); flash(x, y, 0.4, 'white', 4, false); burst(3, x, y, 26, 420, 2.4); burst(2, x, y, 20, 460, 1.6, 1.3); }
        if (d < 2.2) { if (v.rand() < dt * 9) ball(v.rand() < 0.5 ? 'boomm' : 'booms', x + v.rnd(-120, 120), y + v.rnd(-110, 110), v.rnd(0.7, 1.2)); } else { BO.ring -= dt; if (BO.ring <= 0) { BO.ring = 0.62 - 0.08 * (d - 2.2); ringAt(x, y, 240, 0.6, 'gold', 0.5); } if (v.rand() < dt * 16) { a = v.rnd(0, TAU); part(1, x + Math.cos(a) * 190, y + Math.sin(a) * 190, -Math.cos(a) * 230, -Math.sin(a) * 230, 0.8, 1.3); } if (v.rand() < dt * 9) part(3, v.rnd(20, 700), y + v.rnd(-180, 40), v.rnd(-30, 30), 60, 3); }
      } else if (ph > 0 && ph < 4 && v.rand() < dt * 7) burst(0, x + 54, y + 8, 3, 220, 0.3, 0.7);
    }
    function hand(c, x, y, r, fist, gl, on) {
      put(c, r ? 'prhandR' : 'prhandL', fist ? 1 : 0, x, y - (gl > 0 ? 5 * gl : 0)); c.globalCompositeOperation = lighter; var gx = x + (fist ? (r ? -8 : 8) : 0), gy = y - (fist ? 7 : 1); if (on) glow(c, 'red', gx, gy, 22 + 4 * Math.sin(v.t * 9 + (r ? 2 : 0)), 0.75); if (gl > 0) { glow(c, 'fire', gx, gy, 54, gl * 0.8); glow(c, 'white', gx, gy, 24, gl); } c.globalCompositeOperation = over_; c.globalAlpha = 1;
    }
    function arm(c, x0, y0, x1, y1) { for (var i = 0, n = 5, u; i < n; i++) { u = (i + 0.4) / n; put(c, 'prlink', 0, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 26 * Math.sin(u * Math.PI)); } }
    function bossPeer(c, e, v) { c.imageSmoothingEnabled = true;
      if (BI[1] !== 3) { bossPlain(c, e); return; } bossFall(c);
      var s = ES[e.i], lit = s ? s.lit : 0, ph = e.phase, d = e.dying > 0 ? 6 - e.dying : 0, rest = e.lt > 0, live = !rest && !(e.dying > 0) && e.y >= e.ty - 1, j = v.calm ? 0 : e.dying > 0 ? 3 + 1.5 * Math.min(d, 2.2) : e.lt > 0.7 ? 3 : 0, x = Math.round(e.x * 2 + (j ? v.rnd(-j, j) : 0)), y0 = Math.round(e.y * 2 + (j ? v.rnd(-j, j) : 0)), y = y0 + Math.round(Math.sin(v.t * 1.7) * 5) + HEADY, p = 0.5 + 0.5 * Math.sin(v.t * (ph > 3 ? 14 : 8)), pass, k, a, off_, ex, ey, P = v.P, awake = e.y >= e.ty - 1 ? 1 : 0;
      c.globalCompositeOperation = lighter; glow(c, ph > 1 ? 'red' : 'gold', x, y, 300, (ph > 1 ? 0.42 : 0.3) + 0.06 * p); c.globalCompositeOperation = over_; c.globalAlpha = 1;
      if (ph > 3) { box(c, e, x, y0 + Math.round(Math.sin(v.t * 1.7) * 5), d, p, lit, s); }
      else {
        off_ = Math.round(BO.jaw * 25); for (pass = 0; pass < (lit > 0.02 ? 2 : 1); pass++) { if (pass) { c.globalCompositeOperation = lighter; c.globalAlpha = lit * (v.calm ? 0.08 : 0.16); }
          haloAt(c, x, y - 14); if (ph < 1) put(c, 'prmini', 0, x + MINI[0][0], y + MINI[0][1] + 4 * Math.sin(v.t * 2.3)); if (ph < 2) put(c, 'prmini', 1, x + MINI[1][0], y + MINI[1][1] + 4 * Math.sin(v.t * 2.3 + 2)); put(c, 'prwig', ph > 1 ? 1 : 0, x, y); if (!pass) { c.globalAlpha = 0.6; bShade(c, 'prmask', ph, x + 9, y + 10, 1.03); c.globalAlpha = 1; } put(c, 'prmask', ph, x, y); put(c, 'prcav', 0, x, y);
          if (off_ > 2 && !pass) { c.globalCompositeOperation = lighter; glow(c, 'fire', x, y + 40, 30 + off_ + 6 * p, 0.9); if (ph === 2 && v.beams.alpha > 0) glow(c, 'pink', x, y + 36, 60, v.beams.alpha); c.globalCompositeOperation = over_; c.globalAlpha = 1; } put(c, 'prjaw', ph > 1 ? 1 : 0, x, y + off_); }
        c.globalCompositeOperation = lighter; if (lit > 0.02 && s) glow(c, 'gold', s.hx, s.hy, 90, lit * (v.calm ? 0.12 : 0.34));
        if (ph > 1 && !rest) { ex = clamp((P.x * 2 - x) / 220, -1, 1) * 5; for (k = -1; k < 2; k += 2) { ey = y - 45; a = ph > 2 && k > 0 ? 1.5 : 1; glow(c, 'red', x + k * 36 + ex, ey, (30 + 5 * p) * a, 0.95); glow(c, 'white', x + k * 36 + ex, ey, 9 * a, 0.95); } }
        if (ph) for (k = 0; k < ph + 1; k++) glow(c, 'fire', x + HOLEP[k][0], y + 16 + HOLEP[k][1], 30 + 8 * Math.sin(v.t * 11 + k * 2), 0.42); c.globalCompositeOperation = over_; c.globalAlpha = 1;
      }
      if (e.dying > 0 && d > 0.6) return; a = ph > 3 ? 90 : 124; k = ph > 3 ? 60 : 92;
      if (!BO.h1) { arm(c, x - a, y0 + k, x - BO.hl, y0 + 28 + 68); hand(c, Math.round(x - BO.hl), y0 + 28, 0, BO.hl < 144, BO.fl, awake); } if (!BO.h2) { arm(c, x + a, y0 + k, x + BO.hr, y0 + 48 + 68); hand(c, Math.round(x + BO.hr), y0 + 48, 1, BO.hr < 144, BO.fr, awake); }
    }
    function haloAt(c, x, y) { var P = TAU / 8, a = BO.halo % P; if (a > P / 2) a -= P; putR(c, 'prhalo', 0, x, y, a, 1, 1); }
    function box(c, e, x, y, d, p, lit, s) {
      var k, q, r, u, sc = e.lt > 0 ? 0.35 + 0.65 * smooth(1.75, 1.2, e.lt) : 1, gone = BO.broke, pass, f, o = BO.open; if (e.dying > 0 && d > 5) haloAt(c, x, y); else haloAt(c, x, y);
      if (gone) {                                                                  // only the die is left, and it is still deciding
        u = clamp((d - 2.2) / 3.8, 0, 1); c.globalCompositeOperation = lighter; glow(c, 'fire', x, y, 190 + 60 * p + 160 * u * u, 0.8); glow(c, 'gold', x, y, 100 + 130 * u * u, 0.7); rays(c, x, y, 210 + 230 * u, v.t * 0.45, 0.6 + 0.35 * u); c.globalCompositeOperation = over_; c.globalAlpha = 1; r = 1.25 + 0.7 * u; putR(c, 'prdie', (BO.die | 0) % 8, x, y, Math.sin(v.t * 2) * 0.25 * (1 - u), r, r); if (u > 0.72) { c.globalCompositeOperation = lighter; glow(c, 'white', x, y, 500 * smooth(0.72, 1, u), smooth(0.72, 1, u)); c.globalCompositeOperation = over_; c.globalAlpha = 1; } return; }
      f = BO.turn > 0 ? smooth(1, 0, BO.turn) * 8 : 0; f = Math.min(7, f | 0); if (o > 0) { c.globalCompositeOperation = lighter; glow(c, 'gold', x, y, 260, 0.55 * o); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
      for (pass = 0; pass < (lit > 0.02 ? 2 : 1); pass++) { if (pass) { c.globalCompositeOperation = lighter; c.globalAlpha = lit * (v.calm ? 0.1 : 0.22); } if (o > 0) put(c, 'propen', Math.min(4, o * 5 | 0), x, y); else if (sc < 1) putS(c, 'prbox', f, x, y, sc, sc); else put(c, 'prbox', f, x, y); } c.globalAlpha = 1;
      c.globalCompositeOperation = lighter; if (o > 0) { glow(c, 'fire', x, y, 110 + 14 * p, 0.8 * o); rays(c, x, y, 215, v.t * 0.5, 0.8 * o); c.globalCompositeOperation = over_; c.globalAlpha = 1; q = 0.5 + 0.85 * o; putR(c, 'prdie', (BO.die | 0) % 8, x, y - 2, Math.sin(v.t * 5) * 0.3, q, q); c.globalCompositeOperation = lighter; glow(c, 'gold', x, y - 2, 60 + 8 * p, 0.3 * o); }
      else if (e.shut > 0 && (e.a % 7.4) > 4.2) glow(c, 'gold', x, y, 90, 0.5 * p); if (lit > 0.02 && s) glow(c, o > 0 ? 'gold' : 'blue', s.hx, s.hy, 90, lit * (v.calm ? 0.12 : 0.34)); if (e.dying > 0) glow(c, 'fire', x, y, 120 + 60 * d, 0.3 * d); c.globalCompositeOperation = over_; c.globalAlpha = 1;
    }

    /* ---- the two lasers: first a dim broken line, then a white core in pink with a dark edge. The picture's bright part is as wide as what kills: 5 units either side */
    function bossBeams(c, v) { c.imageSmoothingEnabled = true;
      var b = v.beams, k, a, x = b.x * 2, y = b.y * 2, on = b.lethal, o, i, t, w; if (!(b.alpha > 0)) return; t = BT[on ? 1 : 0]; if (!t) { beamMade(); t = BT[on ? 1 : 0]; } o = (v.t * (on ? 900 : 260)) % 128; w = on ? 1 + (v.calm ? 0 : 0.05 * Math.sin(v.t * 60)) : 1;
      for (k = 0; k < 2; k++) { a = k ? b.a1 : b.a0; c.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x + SX, y + SY); c.globalCompositeOperation = lighter; c.globalAlpha = (on ? 0.42 : 0.2) * b.alpha * (v.calm ? 0.6 : 1); c.drawImage(GLOW.pink, 63, 0, 2, 128, 0, on ? -52 : -26, 1200, on ? 104 : 52); c.globalCompositeOperation = over_; c.globalAlpha = on ? 1 : 0.35 + 0.65 * b.alpha; c.drawImage(t, 128 - o, 0, o, 64, 0, -32 * w, o, 64 * w); for (i = 0; i < 9; i++) c.drawImage(t, o + i * 128, -32 * w, 128, 64 * w); }
      c.setTransform(1, 0, 0, 1, SX, SY); c.globalCompositeOperation = lighter; if (on) { glow(c, 'pink', x, y, 74 + 8 * Math.sin(v.t * 31), 0.9); glow(c, 'white', x, y, 34, 1); c.globalAlpha = 0.9; putS(c, 'star', (v.t * 24 | 0) % 4, x, y, 1.1, 1.1); } else glow(c, 'pink', x, y, 26 + 34 * b.alpha, 0.8 * b.alpha); c.globalCompositeOperation = over_; c.globalAlpha = 1;
    }

    /* ---- the pictures are late: the same machine in rough, from what stage 1 already has */
    function bossPlain(c, e) {
      var x = Math.round(e.x * 2), y = Math.round(e.y * 2), k, a, d = e.dying > 0 ? 1 : 0, h = e.type === 'hive', g = (v.t * 10 | 0) % 6, lit = ES[e.i] ? ES[e.i].lit : 0; if (!FR.tsgear) return; if (d && !v.calm) { x += v.rnd(-3, 3); y += v.rnd(-3, 3); } c.globalCompositeOperation = lighter; glow(c, h || e.phase > 1 ? 'red' : 'gold', x, y, 220, 0.5); c.globalCompositeOperation = over_; c.globalAlpha = 1;
      putR(c, 'tsgear', g, x, y, v.t * 0.7, 2.9, 2.9); if (h) { putS(c, 'bheart', 0, x, y - 6, 1.5, 1.5); for (k = -1; k < 2; k += 2) putS(c, 'tsgun', 3, x + k * 192, y + (k < 0 ? 28 : 48), 1.3, 1.3); }
      else { c.fillStyle = '#0a0612'; c.beginPath(); c.arc(x, y, 58, 0, TAU); c.fill(); c.strokeStyle = '#e8a848'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 58, 0, TAU); c.stroke(); text(c, 'IF', x, y - 34, 16, 'white', 'c'); text(c, BO.num.toFixed(3), x, y - 8, 16, 'gold', 'c'); if (e.phase < 2) for (k = 0; k < 6; k++) { v.cover(e, k, bPos); putS(c, 'box', 0, bPos.x * 2, bPos.y * 2, 0.62, 0.8); } }
      if (lit > 0.02 && ES[e.i]) { c.globalCompositeOperation = lighter; glow(c, 'gold', ES[e.i].hx, ES[e.i].hy, 90, lit * 0.4); c.globalCompositeOperation = over_; c.globalAlpha = 1; }
    }
