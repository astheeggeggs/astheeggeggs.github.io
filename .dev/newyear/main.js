/* =============================================================================
   MAIN.JS: puts the cast (people.js) into the city (world.js), and draws the
   HUD and the title card. New Year's Day prototype, GRANT THEFT AUTHOR.

   Query: people=box|real  cam=street|close|crowd|wide|title |second (keys 1-6)
          hud=0|1 (key h)  move=1 strides run on the spot
          hq=1  2x MSAA and faster shadows (for stills; the default is the setting that plays)
   window.NY = { W, cast, set(cam, hud), frame(p, t, fov) };  NYREADY, NYINFO for shot.mjs.

   STAGE  where everyone stands, per style: blocks are twice as wide as people,
          so the box crowd is spread wide enough for every face to show, while the
          real one is a loose mob whose shoulders overlap
   FEET   a soft dark patch under each shoe, following the ankle bone: the sun
          is behind the crowd, so without it wet asphalt leaves people floating
   HUD    a journal's idea of one: the manuscript's status, and Figure 1, a scatter plot of who is after you
   TITLE  lettering drawn from strokes defined here (LET), not a font: each word
          is one path stroked wide, then hollowed, then stroked thin, which gives
          the three parallel lines of a 1930s hotel sign and joins them cleanly
   ============================================================================= */
(function () {
  'use strict';
  function q(k, d) { var m = location.search.match(new RegExp('[?&]' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : d; }
  function $(id) { return document.getElementById(id); }
  var STYLE = q('people', 'real') === 'box' ? 'box' : 'real', BOX = STYLE === 'box', PI = Math.PI, KERB = .15, FAST = q('hq', '0') !== '1';
  var cpu = 0, gap = 33, T0 = performance.now(), W, cast = [], cam = q('cam', 'street'), hud = q('hud', '0') === '1', over = null, feet, r;

  /* ------------------------------------------------------------ STAGE */
  // [x, z, yaw offset, stride phase, speed]: reviewers walk east (+x) at the hero, who faces west
  var CROWD = BOX ? [[4.8, -9.4, 0, .9, 1], [3.8, -6.55, .08, 2.3, 1], [3.6, -12.4, -.08, 4.0, 1], [1.8, -7.75, .1, 5.2, 1], [1.6, -11.55, -.1, 1.5, 1], [.5, -6.3, .12, 3.4, 1], [-.7, -13.2, -.12, .4, 1], [-1.2, -8.35, 0, 2.8, 1], [-1.4, -11.25, .05, 4.6, 1]]
    : [[5.1, -9.4, .05, .9, 1], [4.5, -8.1, .16, 2.3, 1], [4.25, -10.55, -.18, 4.0, 1], [3.0, -8.75, .28, 5.2, 1], [2.9, -9.98, -.12, 1.5, 1], [2.5, -7.45, .3, 3.4, 1], [2.0, -11.65, -.25, .4, 1], [.8, -6.75, .2, 2.8, 1], [1.2, -12.35, -.3, 4.6, 1]];
  var GAZE = BOX ? {} : { 3: 5, 5: 3 };                                             // two of them are conferring
  var NPC = [{ x: 9.6, z: -6.6, yaw: 2.2 }, { x: 5.4, z: -14.9, yaw: 1.2, y: 1 }];
  var CAMS = {
    street: BOX ? { p: [18.1, 1.5, -7.0], t: [-12, 2.75, -11.3], fov: 43 } : { p: [18.1, 1.55, -7.75], t: [-12, 2.55, -10.75], fov: 43 },
    close: BOX ? { p: [15.2, 1.45, -10.35], t: [12.3, 1.36, -9.62], fov: 29, focus: 2.35 } : { p: [14.75, 1.55, -10.35], t: [12.3, 1.45, -9.66], fov: 23.5, focus: 2.15 },
    crowd: { p: [11.2, 1.25, -9.0], t: [-6, 1.95, -9.6], fov: 42.5 },
    wide: { p: [38, 20, -11.5], t: [-20, 2.0, -4.6], fov: 47 },
    // extra: Reviewer 2 at arm's length
    second: BOX ? { p: [6.45, 1.5, -6.95], t: [2.9, 1.36, -7.05], fov: 40, focus: 2.3 } : { p: [6.35, 1.55, -7.45], t: [3.55, 1.42, -8.55], fov: 38, focus: 1.8 },
    title: { p: [38, 20, -11.5], t: [-20, 12.5, -4.2], fov: 47 }
  };

  function place(o, x, z, yaw, act) { o.group.position.set(x, 0, z); o.group.rotation.y = yaw; W.scene.add(o.group); o.act = act; cast.push(o); (W.movers = W.movers || []).push(o.head); return o; }
  function act(o, i, t) {
    var a = o.act, go = a.speed, w = a.walk + (q('move', '0') === '1' ? t * 6.2 : 0);
    if (a.hero) { if (cam === 'close') go = 0; o.group.rotation.y = cam === 'close' ? 1.32 : W.spots.hero.yaw; }                      // for his portrait he turns his back on them, which is the joke
    o.pose({ walk: w, speed: go, t: t + i * 1.7, look: a.hero ? { yaw: cam === 'close' ? a.closeYaw : .5, pitch: 0 } : a.look });
  }

  /* ------------------------------------------------------------ FEET */
  function makeFeet(n) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, .92], [.35, .72], [.65, .26], [1, 0]].forEach(function (s) { var k = Math.round(s[1] * 255); d.addColorStop(s[0], 'rgb(' + [k, k, k] + ')'); }); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    var geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x050308, alphaMap: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n * 3);
    m.layers.set(1); m.frustumCulled = false; m.renderOrder = 6; W.scene.add(m); return m;
  }
  var v = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function groundFeet() {
    var n = 0; cast.forEach(function (o) {
      var sk = o.skel || (o.group.traverse(function (m) { if (m.isSkinnedMesh) o.skel = m.skeleton; }), o.skel), yaw = o.group.rotation.y; o.group.updateMatrixWorld(true); Q.setFromAxisAngle(UP, yaw);
      o.soles.forEach(function (s) { v.set(s[1], s[2], s[3]).applyMatrix4(sk.boneInverses[s[0]]).applyMatrix4(sk.bones[s[0]].matrixWorld); var k = Math.max(.05, 1 - Math.max(0, v.y - o.group.position.y) * 3.2); v.y = o.group.position.y + .014; S.set((BOX ? .40 : .24) * k, 1, (BOX ? .52 : .46) * k); feet.setMatrixAt(n++, M.compose(v, Q, S)); });
      v.set(o.group.position.x, o.group.position.y + .012, o.group.position.z); S.set(BOX ? 1.15 : .85, 1, BOX ? 1.0 : .85); feet.setMatrixAt(n++, M.compose(v, Q, S));
    }); feet.instanceMatrix.needsUpdate = true;
  }

  /* ------------------------------------------------------------ HUD and TITLE: one 2D canvas over the picture */
  var ov = document.createElement('canvas'), g2 = ov.getContext('2d'), INK = '#fbf1e4', RED = '#f0403c', FONT = '"Avenir Next Condensed","Gill Sans","Trebuchet MS",sans-serif';
  function text(s, x, y, px, weight, col, align, sp) { g2.font = weight + ' ' + px + 'px ' + FONT; g2.textAlign = align || 'left'; g2.letterSpacing = (sp || 0) + 'px'; g2.fillStyle = col || INK; g2.fillText(s, x, y); }
  var SERIF = '"Iowan Old Style","Palatino","Book Antiqua",Georgia,serif';
  function serif(s, x, y, px, style, col, align) { g2.font = style + ' ' + px + 'px ' + SERIF; g2.textAlign = align || 'left'; g2.letterSpacing = '0px'; g2.fillStyle = col; g2.fillText(s, x, y); }
  // Figure 1: author and reviewers, plotted along and across the street, on the journal's own paper
  function figure(x, y, w, h) {
    var g = g2, l = x + 40, r = x + w - 14, t = y + 14, b = y + h - 58, C = '#1d1a20', X0 = -4, X1 = 16, Z0 = -14, Z1 = -5; function X(v) { return l + (v - X0) / (X1 - X0) * (r - l); } function Y(v) { return t + (v - Z0) / (Z1 - Z0) * (b - t); }
    g.save(); g.shadowColor = 'rgba(16,6,22,.55)'; g.shadowBlur = 18; g.fillStyle = '#f6f0e2'; g.fillRect(x, y, w, h); g.restore(); g.strokeStyle = C; g.lineWidth = 1; g.beginPath(); g.moveTo(l + .5, t); g.lineTo(l + .5, b + .5); g.lineTo(r, b + .5); g.stroke();
    [0, 5, 10, 15].forEach(function (v) { var u = Math.round(X(v)) + .5; g.beginPath(); g.moveTo(u, b); g.lineTo(u, b + 5); g.stroke(); serif(String(v), u, b + 16, 10, '400', C, 'center'); }); [-6, -10, -14].forEach(function (v) { var u = Math.round(Y(v)) + .5; g.beginPath(); g.moveTo(l - 5, u); g.lineTo(l, u); g.stroke(); serif(String(v).replace('-', '\u2212'), l - 8, u + 3.5, 10, '400', C, 'right'); });
    g.fillStyle = 'rgba(29,26,32,.07)'; g.beginPath(); var P = cast.filter(function (o) { return !o.act.hero && !o.act.npc; }), mx = 0, mz = 0; P.forEach(function (o) { mx += o.group.position.x / P.length; mz += o.group.position.z / P.length; }); g.ellipse(X(mx), Y(mz), (r - l) * .235, (b - t) * .43, 0, 0, 7); g.fill(); g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
    cast.forEach(function (o) { var p = o.group.position, u = X(p.x), v = Y(p.z), k = 4; if (o.act.hero) { g.lineWidth = 1.8; g.beginPath(); g.arc(u, v, 4.5, 0, 7); g.stroke(); return; } if (o.act.npc) return; g.strokeStyle = '#b3141f'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(u - k, v - k); g.lineTo(u + k, v + k); g.moveTo(u - k, v + k); g.lineTo(u + k, v - k); g.stroke(); g.strokeStyle = C; });
    serif('Figure 1.', x + 12, y + h - 24, 12, '700', C); serif('Reviewers (\u00d7) and author (\u25cb).', x + 69, y + h - 24, 12, '400', C); serif('Ellipse: 95% region, and closing.', x + 12, y + h - 9, 12, 'italic 400', C);
  }
  function drawHud(w, h) {
    var x = 36, y = 44, i, L = 232; g2.shadowColor = 'rgba(16,6,22,.85)'; g2.shadowBlur = 9; serif('Manuscript 2027-0101', x, y, 15, 'italic 400', INK); serif('Under review', x - 1, y + 33, 34, '400', INK);
    g2.lineCap = 'butt'; g2.lineWidth = 2; g2.strokeStyle = 'rgba(251,241,228,.55)'; g2.beginPath(); g2.moveTo(x, y + 54); g2.lineTo(x + L, y + 54); g2.stroke(); g2.lineWidth = 4; g2.strokeStyle = RED; g2.beginPath(); g2.moveTo(x, y + 54); g2.lineTo(x + L * .6, y + 54); g2.stroke(); g2.lineWidth = 2; g2.strokeStyle = INK; for (i = 0; i <= 5; i++) { g2.beginPath(); g2.moveTo(x + L * i / 5, y + 49); g2.lineTo(x + L * i / 5, y + 59); g2.stroke(); }
    serif('3 of 5 reports in. Day 214.', x, y + 77, 15, '400', INK); g2.shadowBlur = 0; figure(28, h - 218, 262, 190);
  }
  // LETTERS: unit height, y down; [advance, path]. Tall and narrow with a low waist
  // stems run 0 to 1 and are cut square; bars and curves are inset by half a stroke, so everything ends on the same two lines
  var B = .62, e = .075, f = 1 - e, LET = {
    G: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, B - .06); g.lineTo(.24, B - .06); }],
    R: [.54, function (g, a) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(.20, e); a(.20, e + .27, .27, -PI / 2, PI / 2); g.lineTo(0, B - .005); g.moveTo(.21, B); g.lineTo(.47, 1); }],
    A: [.56, function (g, a) { g.moveTo(0, 1); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, 1); g.moveTo(0, B); g.lineTo(.50, B); }],
    N: [.56, function (g) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(.50, f); g.lineTo(.50, 0); }],
    T: [.52, function (g) { g.moveTo(-.02, e); g.lineTo(.48, e); g.moveTo(.23, e); g.lineTo(.23, 1); }],
    H: [.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.50, 0); g.lineTo(.50, 1); g.moveTo(0, B); g.lineTo(.50, B); }],
    E: [.48, function (g) { g.moveTo(.42, e); g.lineTo(0, e); g.lineTo(0, f); g.lineTo(.42, f); g.moveTo(0, B); g.lineTo(.34, B); }],
    F: [.46, function (g) { g.moveTo(.42, e); g.lineTo(0, e); g.lineTo(0, 1); g.moveTo(0, B); g.lineTo(.34, B); }],
    U: [.56, function (g, a) { g.moveTo(0, 0); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, 0); }],
    O: [.56, function (g, a) { g.moveTo(0, .5); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, .675); a(.25, .675, .25, 0, PI); g.closePath(); }]
  };
  var GAP = .15, SPC = .40;
  function measure(s) { var x = 0; s.split('').forEach(function (c) { x += c === ' ' ? SPC : LET[c][0] - .06 + GAP + .06; }); return x - GAP; }
  function sign(s, cx, y, H, dpr) {
    var c = document.createElement('canvas'), pad = H * .5, wd = measure(s) * H; c.width = Math.ceil((wd + pad * 2) * dpr); c.height = Math.ceil((H + pad * 2) * dpr); var g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, pad); g.scale(H, H); g.lineJoin = 'miter'; g.miterLimit = 2; g.lineCap = 'butt';
    var x = 0; g.beginPath(); var P = new Path2D(); s.split('').forEach(function (ch) { if (ch === ' ') { x += SPC; return; } var L = LET[ch], p = new Path2D(); L[1](p, function (ax, ay, r, a, b, cc) { p.arc(ax, ay, r, a, b, !!cc); }); P.addPath(p, new DOMMatrix([1, 0, 0, 1, x, 0])); x += L[0] + GAP; });
    var back = document.createElement('canvas'); back.width = c.width; back.height = c.height; var b = back.getContext('2d'); b.setTransform(g.getTransform()); b.lineJoin = 'miter'; b.miterLimit = 2; b.strokeStyle = 'rgba(44,12,48,.82)'; b.lineWidth = .185; b.stroke(P);
    [[.150, INK], [.102, 0], [.052, INK]].forEach(function (l) { g.globalCompositeOperation = l[1] ? 'source-over' : 'destination-out'; g.strokeStyle = l[1] || '#000'; g.lineWidth = l[0]; g.stroke(P); });
    var x0 = cx - wd / 2 - pad, y0 = y - pad, w = c.width / dpr, h = c.height / dpr; g2.save(); g2.shadowColor = 'rgba(40,6,40,.55)'; g2.shadowBlur = 26 * dpr; g2.drawImage(back, x0, y0, w, h); g2.shadowColor = 'rgba(255,120,96,.9)'; g2.shadowBlur = 12 * dpr; g2.drawImage(c, x0, y0, w, h); g2.restore(); return wd;
  }
  function drawTitle(w, h, dpr) {
    var sh = g2.createLinearGradient(0, 0, 0, h * .5); sh.addColorStop(0, 'rgba(30,14,52,.30)'); sh.addColorStop(.55, 'rgba(40,14,52,.18)'); sh.addColorStop(1, 'rgba(58,14,62,0)'); g2.fillStyle = sh; g2.fillRect(0, 0, w, h * .5);
    var s = 'GRANT THEFT AUTHOR', H = w * .86 / measure(s), y = h * .115, cx = w / 2, wd = sign(s, cx, y, H, dpr), ys = y + H + h * .085; g2.shadowColor = 'rgba(40,6,40,.9)'; g2.shadowBlur = 12;
    var px = Math.round(h * .036); text('VICE-CHANCELLOR CITY', cx + px * .24, ys, px, 600, INK, 'center', px * .48); var half = g2.measureText('VICE-CHANCELLOR CITY').width / 2 + px; g2.strokeStyle = INK; g2.lineWidth = 1.4; [-1, 1].forEach(function (d) { for (var i = 0; i < 3; i++) { g2.beginPath(); g2.moveTo(cx + d * half, ys - px * .34 + (i - 1) * 5); g2.lineTo(cx + d * (wd / 2 - i * 0), ys - px * .34 + (i - 1) * 5); g2.stroke(); } });
    g2.shadowBlur = 14; g2.shadowColor = 'rgba(16,6,22,1)'; text('Press any key to resubmit', w * .055, h - h * .06, Math.round(h * .032), 500, INK, 'left', .6); g2.shadowBlur = 0;
  }
  function overlay() {
    var w = innerWidth, h = innerHeight, d = window.devicePixelRatio || 1; ov.width = w * d; ov.height = h * d; ov.style.width = w + 'px'; ov.style.height = h + 'px'; g2.setTransform(d, 0, 0, d, 0, 0); g2.clearRect(0, 0, w, h);
    ov.style.display = hud || cam === 'title' ? 'block' : 'none'; if (cam === 'title') drawTitle(w, h, d); else if (hud) drawHud(w, h);
  }

  /* ------------------------------------------------------------ camera, input, loop */
  function aim() {
    var c = CAMS[cam] || W.cams[cam] || CAMS.street, C = W.camera, p = over && over.p || c.p, t = over && over.t || c.t; C.fov = over && over.fov || c.fov; C.position.set(p[0], p[1], p[2]); C.lookAt(t[0], t[1], t[2]); C.updateProjectionMatrix(); W.focus = c.focus || 0;
  }
  function set(c, h) { cam = c || cam; if (h !== undefined) hud = !!h; over = null; aim(); overlay(); }
  addEventListener('keydown', function (e) { var k = ['street', 'close', 'crowd', 'wide', 'title', 'second'][+e.key - 1]; if (k) set(k); else if (e.key === 'h') set(cam, !hud); else if (cam === 'title') set('street', 1); });
  addEventListener('resize', function () { if (!W) return; r.setSize(innerWidth, innerHeight); W.resize(innerWidth, innerHeight); aim(); overlay(); });

  function start() {
    var n = 0, last = performance.now(), t0 = last; feet = makeFeet(cast.length); overlay(); aim();
    (function loop() { var now = performance.now(), t = (now - t0) / 1000; gap = gap * .95 + (now - last) * .05; cast.forEach(function (o, i) { act(o, i, t); }); if (n < 2 || q('move', '0') === '1' || n % 30 === 0) groundFeet(); cast.forEach(function (o, i) { o.lod(W.camera, cam === 'close' ? !o.act.hero : cam === 'second' ? i !== 2 : false); }); W.update(Math.min(.05, (now - last) / 1000), t); last = now; W.render(); cpu = cpu * .95 + (performance.now() - now) * .05; if (++n === 4) { window.NYBUILT = Math.round(now - T0); window.NYREADY = true; $('load').style.opacity = 0; setTimeout(function () { $('load').remove(); }, 700); } requestAnimationFrame(loop); })();
  }
  function say(s, k) { $('msg').textContent = s; $('bar').style.width = Math.round(k * 100) + '%'; }
  // the build blocks the page for seconds at a time, so it goes one person per tick with a line of text in between
  function boot() {
    r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); document.body.insertBefore(r.domElement, document.body.firstChild); document.body.appendChild(ov); document.body.appendChild($('load'));
    W = window.NYWorld(THREE, r, { q: q, fast: FAST }); W.resize(innerWidth, innerHeight); var P = window.NYPeople(THREE, { style: STYLE, env: W.env, lod0: q('lod0', 0) * 1 || .5, lod1: .16, near: q('near', 0) * 1 || .345 }), jobs = [], H = W.spots.hero;
    jobs.push(['Finding an author', function () { place(P.palmer(), H.x, H.z, H.yaw, { hero: 1, walk: 1.05, speed: 1, look: 0, closeYaw: BOX ? .3 : .42 }); }]);
    CROWD.forEach(function (c, i) { jobs.push(['Inviting reviewer ' + (i + 1) + ' of 9', function () { place(P.reviewer(i), c[0], c[1], PI / 2 + c[2], { walk: c[3], speed: c[4], look: GAZE[i] !== undefined ? { x: CROWD[GAZE[i]][0], y: 1.6, z: CROWD[GAZE[i]][1] } : { x: H.x, y: BOX ? 1.5 : 1.66, z: H.z } }); }]); });
    NPC.forEach(function (s, i) { jobs.push([i ? 'Consulting research finance' : 'Waking the postdoc', function () { place(P.npc(i), s.x, s.z, s.yaw, { npc: 1, walk: 1 + i * 2, speed: 0, look: { x: H.x, y: 1.6, z: H.z } }).group.position.y = s.y ? KERB : 0; }]); });
    var i = 0; (function next() { if (i === jobs.length) { say('Desk rejecting', 1); return setTimeout(start, 30); } say(jobs[i][0], i / jobs.length); setTimeout(function () { jobs[i++][1](); soling(cast[cast.length - 1]); next(); }, 25); })();
    window.NY = { W: W, cast: cast, set: set, frame: function (p, t, f) { over = { p: p, t: t, fov: f }; aim(); }, redraw: overlay, feet: groundFeet, get feet_() { return feet; }, CAMS: CAMS };
  }
  // the soles in the skeleton's own rest space: [bone, x, y, z]
  function soling(o) { var sk; o.group.traverse(function (m) { if (m.isSkinnedMesh) sk = m.skeleton; }); o.skel = sk; var e = function (i) { return new THREE.Vector3().setFromMatrixPosition(M.copy(sk.boneInverses[i]).invert()); }, n = sk.bones.length; o.soles = (n > 10 ? [13, 16] : [n - 2, n - 1]).map(function (b) { var p = e(b); return n > 10 ? [b, p.x, .02, p.z + .06] : [b, p.x || (b === n - 2 ? -.22 : .22), .02, .05]; }); }
  window.NYINFO = function () { var i = W.info(); return { people: STYLE, cam: cam, triangles: i.triangles, drawCalls: i.drawCalls, size: i.size, cpuMs: +cpu.toFixed(1), builtMs: window.NYBUILT }; };
  say('Building the city', 0); setTimeout(boot, 60);
})();
