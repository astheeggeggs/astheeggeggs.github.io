/* festive.js - Christmas Eve to six on New Year's morning the town is under snow. Defines window.QuestFestive(api) only; nothing
   happens until the host calls it, and outside the window it hands back a kit that does nothing.

   The window: 24 December to 05:59 on 1 January, in the visitor's own calendar (local time, any year); the rest of that day is
   newyear.js's, and ?newyear=1 beats everything here.
   ?festive=1 forces it on, ?festive=0 forces it off, ?festive=nye is New Year's Eve (test hooks). The boss of the season is
   santa.js; footprints, skating and the fireworks of the 31st are winter.js, which decorate() builds and update() and sky() run.

   var fx = window.QuestFestive({ THREE: THREE, scene: scene, sfx: sfx, audio: audio });   // fx.on: false outside the window
   fx.dress(player, { hat: bool })   the plain man's Christmas jumper, scarf and mittens; the Santa hat only on a bare head
   fx.palette()                      {sleeve, hand, cuff} for the host's first-person arm once he is dressed, else null
   fx.arm(paperMesh)                 the first-person hand holds a snowball where the crumpled paper was
   fx.reviewer(mesh, i)              the i-th reviewer's costume (0 an elf, 1 a badly wrapped present, 2 a gingerbread man, 3 a snowman,
                                     4 a nutcracker, 5 a Christmas tree, 6 a Christmas pudding, 7 Krampus, 8 Marley's ghost)
   fx.npc(mesh, i)                   0 the postdoc in a bobble hat and a jumper, 1 Research Finance as Ebenezer Scrooge
   fx.decorate({ scene, places, placeAt, colliders, collide, mx, npcs, ground, lake, hemi, sun, day })
                                     snow on every upward face, falling snow, lights, wreaths, a tree, snowmen, candy-cane lamps
   fx.throwBall(player, target, yaw) a snowball: at a reviewer record (it leads him and bends a little), or just ahead.
                                     -> false while his arm is still coming back
   fx.pick(list, player, yaw, range) the reviewer a throw would go for: near, and roughly where he is facing. null if nobody
   fx.update(dt, { baddies, npcs, collide, endgame, santa, onHit(b), onNpc(n) })     per frame, after the man's pose
   fx.frozen(), fx.ice(x, z), fx.skate(dt, st), fx.skatePose(dt, st)     the lake: see winter.js. fx.nye, fx.newYear: set by decorate. fx.lift(pitch): how far up the camera looks that night
   fx.sky(t, camera, dread, night, { running, endgame })   per frame, whatever else has the screen: the falling snow, the lights, the snow's tint

   Everything built is a box with a flat Lambert material, like the man himself (boxMan in quest.js: +z is his front, -x is
   his right, so his right arm "la" is the one at -x). The snow lying on the town is not geometry: every town material gets a
   few lines of shader that whiten whatever faces up. Plain ES5, never throws into the host, never draws the host's rnd(). */
(function () {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function gate() {
    var q = null;
    if (/[?&]newyear=1(&|$)/.test(String(window.location.search || ''))) return false;
    try { var m = String(window.location.search || '').match(/[?&]festive=([^&]*)/); q = m ? m[1] : null; } catch (e) { q = null; }
    if (q === '1' || q === 'nye') return true;
    if (q === '0') return false;
    var d = new Date(), mo = d.getMonth(), dd = d.getDate();
    return (mo === 11 && dd >= 24) || (mo === 0 && dd === 1 && d.getHours() < 6);
  }

  window.QuestFestive = function (api) {
    api = api || {};
    var T = api.THREE || window.THREE, on = false;
    try { on = !!T && gate(); } catch (e) { on = false; }
    var nop = function () {}, no = function () { return false; }, nil = function () { return null; };
    if (!on) return { on: false, dress: no, palette: nil, arm: nop, reviewer: nop, npc: nop, decorate: nop, throwBall: no, pick: nil, update: nop, sky: nop };
    function warn(w, e) { if (window.console && console.warn) console.warn('QuestFestive.' + w, e); }

    /* ---------------------------------------------------------------- resources (ours, shared between our meshes, kept for the page) */
    var MAT = {}, GEO = {}, DMAT = {};
    function mat(hex) { var k = 'm' + hex; return MAT[k] || (MAT[k] = new T.MeshLambertMaterial({ color: hex })); }
    function glow(hex, em, k) { var key = 'g' + hex + '_' + em + '_' + k; return MAT[key] || (MAT[key] = new T.MeshLambertMaterial({ color: hex, emissive: em, emissiveIntensity: k })); }
    function dmat(hex) { return DMAT[hex] || (DMAT[hex] = new T.MeshLambertMaterial({ color: hex })); }      // the decorations': these take the snow, costumes do not
    function geo(w, h, d) { var k = w + '_' + h + '_' + d; return GEO[k] || (GEO[k] = new T.BoxGeometry(w, h, d)); }
    function box(w, h, d, c, x, y, z, parent, shadow) {
      var m = new T.Mesh(geo(w, h, d), typeof c === 'number' ? mat(c) : c);
      m.position.set(x, y, z); if (shadow) m.castShadow = true; m.userData.questFest = true; parent.add(m); return m;
    }
    function grp(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); g.userData.questFest = true; parent.add(g); return g; }
    function canvasTex(w, h, draw) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      draw(cv.getContext('2d'), w, h);
      var tx = new T.CanvasTexture(cv); tx.magFilter = T.NearestFilter; tx.minFilter = T.LinearFilter; tx.generateMipmaps = false;
      if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
      return tx;
    }
    // rows of characters, one pixel each, looked up in a palette ('.' is left clear)
    function pixels(c, rows, pal, ox, oy) {
      for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) { var p = pal[rows[y].charAt(x)]; if (p) { c.fillStyle = p; c.fillRect(ox + x, oy + y, 1, 1); } }
    }

    /* ---------------------------------------------------------------- boxMan's parts (the same identification hats.js uses) */
    function near(a, b) { return Math.abs(a - b) < 0.02; }
    function isBox(m, w, h, d) { var p = m.geometry && m.geometry.parameters; return !!p && near(p.width, w) && near(p.height, h) && near(p.depth, d); }
    function parts(man) {
      var u = man.userData || {}, P = { la: u.la, ra: u.ra, ll: u.ll, rl: u.rl, lens: [], brows: [], badge: null }, i, m;
      for (i = 0; i < man.children.length; i++) {
        m = man.children[i];
        if (m.isSprite && !P.badge) P.badge = m;
        if (!m.isMesh || m.userData.questHat || m.userData.questFest || m === u.la || m === u.ra || m === u.ll || m === u.rl) continue;
        if (isBox(m, 0.9, 1.1, 0.5)) P.body = m;
        else if (isBox(m, 0.32, 1.0, 0.08)) P.shirt = m;
        else if (isBox(m, 0.12, 0.7, 0.05)) P.tie = m;
        else if (isBox(m, 0.8, 0.8, 0.8)) P.head = m;
        else if (isBox(m, 0.88, 0.32, 0.88)) P.hair = m;
        else if (isBox(m, 0.88, 0.5, 0.25)) P.hairBack = m;
        else if (isBox(m, 0.26, 0.2, 0.06) || isBox(m, 0.14, 0.05, 0.05)) P.lens.push(m);
        else if (isBox(m, 0.3, 0.07, 0.06)) P.brows.push(m);
      }
      return P;
    }
    // fn(mesh, sd, arm, top, bot, gnd): sd +1/-1 outward, top/bot the limb's real extent in its own space, gnd where the
    // ground cuts a standing leg
    function limbs(P, fn) {
      [[P.la, true], [P.ra, true], [P.ll, false], [P.rl, false]].forEach(function (e) {
        var m = e[0], top = e[1] ? -0.4 : -0.35, bot = e[1] ? -1.4 : -1.25, bb;
        if (!m) return;
        try {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          bb = m.geometry.boundingBox;
          if (isFinite(bb.max.y) && isFinite(bb.min.y) && bb.max.y > bb.min.y) { top = bb.max.y; bot = bb.min.y; }
        } catch (e2) {}
        fn(m, m.position.x < 0 ? -1 : 1, e[1], top, bot, clamp(-m.position.y, bot, top));
      });
    }
    function paint(m, c) { if (m) m.material = typeof c === 'number' ? mat(c) : c; }
    function hide(m) { if (m) m.visible = false; }
    function bare(P) { hide(P.shirt); hide(P.tie); P.lens.forEach(hide); P.brows.forEach(hide); }
    function suit(P, body, arms, legs) { paint(P.body, body); paint(P.la, arms); paint(P.ra, arms); paint(P.ll, legs); paint(P.rl, legs); }
    function hands(P, c, w) { limbs(P, function (m, sd, arm, top, bot) { if (arm) box(w || 0.29, 0.2, w || 0.29, c, 0, bot + 0.1, 0, m); }); }
    function cuffs(P, c, y) { limbs(P, function (m, sd, arm, top, bot) { if (arm) box(0.32, 0.12, 0.32, c, 0, bot + (y || 0.26), 0, m); }); }
    function boots(P, c, h, d) { limbs(P, function (m, sd, arm, top, bot, gnd) { if (!arm) box(0.38, h || 0.2, d || 0.42, c, 0, gnd + (h || 0.2) / 2 - 0.02, d ? (d - 0.36) / 2 : 0.03, m); }); }
    function lift(P, y) { if (P.badge) P.badge.position.y = y; }                         // a tall hat pushes the REVIEWER n badge up

    // the hat: a white band, a red crown, then three shrinking boxes flopping over to one side, and the bobble
    function santaHat(parent, y, red, trim, sd) {
      var g = grp(parent, 0, y, 0), a, b; red = red || 0xc8202a; trim = trim || 0xf7f7f2; sd = sd || 1;
      box(0.98, 0.18, 0.98, trim, 0, 0.05, 0, g, true);
      box(0.84, 0.22, 0.84, red, 0, 0.24, 0, g, true);
      a = grp(g, sd * 0.1, 0.34, -0.06); a.rotation.z = -sd * 0.35; box(0.6, 0.24, 0.6, red, 0, 0.1, 0, a);
      b = grp(a, sd * 0.12, 0.2, -0.02); b.rotation.z = -sd * 0.75; box(0.38, 0.28, 0.38, red, 0, 0.12, 0, b);
      var c = grp(b, 0, 0.24, 0); c.rotation.z = -sd * 0.75; box(0.22, 0.26, 0.22, red, 0, 0.1, 0, c); box(0.26, 0.26, 0.26, trim, 0, 0.32, 0, c);
      return { g: g, tip: b, end: c };
    }
    function holly(parent, x, y, z) {
      var a = box(0.2, 0.04, 0.1, 0x2f8f3e, x - 0.1, y, z, parent), b = box(0.2, 0.04, 0.1, 0x2f8f3e, x + 0.1, y, z, parent); a.rotation.y = 0.4; b.rotation.y = -0.4;
      box(0.09, 0.09, 0.09, 0xd8202a, x, y + 0.03, z + 0.05, parent); box(0.07, 0.07, 0.07, 0xd8202a, x + 0.07, y + 0.03, z - 0.03, parent);
    }
    function scarf(g, c1, c2, sd) {
      sd = sd || 1;
      box(1.0, 0.2, 0.66, c1, 0, 1.93, 0.02, g, true);
      var t = grp(g, sd * 0.26, 1.86, 0.35); t.rotation.z = sd * 0.08;
      for (var k = 0; k < 4; k++) box(0.24, 0.16, 0.07, k % 2 ? c2 : c1, 0, -0.1 - k * 0.16, 0, t);
      [-0.08, 0, 0.08].forEach(function (x) { box(0.04, 0.1, 0.05, c1, x, -0.75, 0, t); });
    }
    // the front of a Christmas jumper: 18 x 22 pixels, bands and zigzags round a motif
    var REINDEER = ['b.b...b.b', 'bbb...bbb', '..b...b..', '..bbbbb..', '..bkbkb..', '..bbbbb..', '...brb...'], TREE = ['....y....', '....g....', '...ggg...', '..grggg..', '...ggg...', '..gggyg..', '.gygggrg.', '....b....'];
    function jumper(base, band, motif) {
      return new T.MeshLambertMaterial({ map: canvasTex(18, 22, function (c, w, h) {
        c.fillStyle = base; c.fillRect(0, 0, w, h);
        c.fillStyle = band; for (var x = 0; x < w; x++) { c.fillRect(x, 1 + (x % 4 < 2 ? x % 4 : 4 - x % 4), 1, 1); c.fillRect(x, 17 + (x % 4 < 2 ? x % 4 : 4 - x % 4), 1, 1); if (x % 2) { c.fillRect(x, 5, 1, 1); c.fillRect(x, 15, 1, 1); } }
        pixels(c, motif, { b: '#6b4326', k: '#17120e', r: '#ff3a3a', g: '#2f9a48', y: '#ffd84a' }, 5, 7);
      }) });
    }
    function wearJumper(P, g, hex, m) {
      suit(P, hex, hex, 0x2b303c); hide(P.shirt); hide(P.tie);
      box(0.88, 1.08, 0.03, m, 0, 1.35, 0.255, g);
    }

    /* ---------------------------------------------------------------- the nine reviewers */
    var blink = [];                                                                       // the Christmas tree's bulbs: { m: [materials], k }
    var CAST = [
      function elf(P, g, hd) {
        var green = 0x2f9a48, deep = 0x1f6e33, red = 0xc8202a, white = 0xf7f7f2, skin = 0xf6d3b0, gold = 0xf2c230;
        suit(P, green, green, white); hide(P.shirt); hide(P.tie); P.lens.forEach(hide); paint(P.hair, 0xc8632a); paint(P.hairBack, 0xc8632a);
        limbs(P, function (m, sd, arm, top, bot, gnd) {
          if (arm) { box(0.32, 0.1, 0.32, white, 0, bot + 0.26, 0, m); box(0.29, 0.2, 0.29, skin, 0, bot + 0.1, 0, m); return; }
          for (var y = top - 0.1; y > gnd + 0.22; y -= 0.22) box(0.36, 0.1, 0.36, red, 0, y, 0, m);        // striped tights
          box(0.38, 0.18, 0.5, green, 0, gnd + 0.08, 0.06, m); box(0.2, 0.16, 0.14, green, 0, gnd + 0.2, 0.34, m); box(0.12, 0.12, 0.12, gold, 0, gnd + 0.34, 0.34, m);   // curled toes, and a bell
        });
        [-0.36, -0.12, 0.12, 0.36].forEach(function (x, k) { var t = box(0.24, 0.24, 0.56, deep, x, 0.76 - (k % 2) * 0.03, 0, g); t.rotation.z = Math.PI / 4 * 0.2 * (k % 2 ? 1 : -1); });
        box(0.94, 0.12, 0.54, 0x3a2416, 0, 1.02, 0, g); box(0.2, 0.18, 0.04, gold, 0, 1.02, 0.28, g);
        [-1, 1].forEach(function (sd) {                                                                      // a pointed collar and pointed ears
          var c = box(0.3, 0.3, 0.06, red, sd * 0.2, 1.8, 0.26, g); c.rotation.z = Math.PI / 4;
          box(0.16, 0.22, 0.16, skin, sd * 0.46, 2.36, 0, hd); var e = box(0.22, 0.1, 0.1, skin, sd * 0.6, 2.48, 0, hd); e.rotation.z = sd * 0.6;
          box(0.1, 0.12, 0.03, 0x1a1a1a, sd * 0.17, 2.36, 0.41, hd); box(0.12, 0.08, 0.02, 0xf0a08a, sd * 0.27, 2.2, 0.41, hd);
        });
        box(0.24, 0.05, 0.03, 0x8a2a20, 0, 2.1, 0.41, hd);
        box(0.96, 0.14, 0.96, red, 0, 2.86, 0, hd, true); box(0.78, 0.2, 0.78, green, 0, 3.02, 0, hd, true); box(0.54, 0.2, 0.54, green, 0.05, 3.2, 0, hd); box(0.3, 0.2, 0.3, green, 0.14, 3.37, 0, hd); box(0.16, 0.16, 0.16, gold, 0.26, 3.5, 0, hd);
        lift(P, 3.95);
      },
      function parcel(P, g, hd) {                                                                             // a badly wrapped present
        var blue = 0x3a5fc8, deep = 0x2c489c, gold = 0xffd84a, tape = 0xdfe6ee, white = 0xf7f7f2;
        suit(P, blue, blue, 0x2b303c); bare(P); paint(P.hair, 0x4a2a1a); paint(P.hairBack, 0x4a2a1a);
        box(1.34, 1.24, 1.06, blue, 0, 1.26, 0, g, true); box(1.38, 0.1, 1.1, deep, 0, 1.86, 0, g);
        box(0.24, 1.26, 1.1, gold, 0, 1.26, 0, g); box(1.38, 0.22, 1.1, gold, 0, 1.3, 0, g);
        [[-0.42, 1.62], [0.4, 0.9], [-0.44, 0.96], [0.42, 1.66]].forEach(function (p) { box(0.14, 0.14, 0.02, white, p[0], p[1], 0.54, g); });   // spots on the paper
        [[-0.5, 1.74, 0.5], [0.44, 1.1, -0.4], [0.2, 0.74, 0.2]].forEach(function (p) { var t = box(0.36, 0.1, 0.02, tape, p[0], p[1], 0.56, g); t.rotation.z = p[2]; });   // far too much tape
        var fl = box(0.44, 0.34, 0.03, deep, 0.62, 0.72, 0.55, g); fl.rotation.z = 0.5;                      // and a corner that never stayed down
        var tag = grp(g, 0.34, 1.42, 0.58); tag.rotation.z = -0.25; box(0.4, 0.26, 0.02, white, 0, 0, 0, tag); [0.05, -0.04].forEach(function (y) { box(0.26, 0.03, 0.01, 0x8a909c, 0.02, y, 0.015, tag); });
        [-1, 1].forEach(function (sd) {                                                                      // the bow, worn on his head
          var l = box(0.5, 0.26, 0.24, gold, sd * 0.32, 3.02, 0, hd, true); l.rotation.z = sd * 0.42; var u = box(0.3, 0.12, 0.26, 0xc89a20, sd * 0.32, 3.02, 0, hd); u.rotation.z = sd * 0.42;
          var e = box(0.14, 0.36, 0.05, gold, sd * 0.2, 2.74, 0.45, hd); e.rotation.z = sd * 0.35;
          box(0.1, 0.12, 0.03, 0x1a1a1a, sd * 0.17, 2.34, 0.41, hd); var b = box(0.28, 0.07, 0.05, 0x2b1a10, sd * 0.19, 2.49, 0.42, hd); b.rotation.z = sd * 0.35;
        });
        box(0.24, 0.24, 0.28, gold, 0, 2.96, 0, hd); box(0.26, 0.05, 0.03, 0x8a2a20, 0, 2.12, 0.41, hd);
        box(0.92, 0.1, 0.92, gold, 0, 2.62, 0, hd);
        limbs(P, function (m, sd, arm, top, bot) { if (arm) { box(0.3, 0.1, 0.3, gold, 0, bot + 0.5, 0, m); box(0.29, 0.2, 0.29, 0xf6d3b0, 0, bot + 0.1, 0, m); } });
        lift(P, 3.65);
      },
      function gingerbread(P, g, hd) {
        var bis = 0xb06a30, edge = 0x8f5222, ice = 0xfdfaf2;
        suit(P, bis, bis, bis); bare(P); paint(P.head, bis); hide(P.hair); hide(P.hairBack);
        box(0.98, 0.98, 0.4, bis, 0, 2.42, 0, hd, true); box(1.0, 1.0, 0.3, edge, 0, 2.42, -0.02, hd);         // one big flat biscuit of a head
        [-1, 1].forEach(function (sd) { box(0.15, 0.15, 0.04, ice, sd * 0.2, 2.56, 0.41, hd); box(0.07, 0.07, 0.03, 0x2a1408, sd * 0.2, 2.56, 0.435, hd); var c = box(0.13, 0.06, 0.04, ice, sd * 0.25, 2.26, 0.41, hd); c.rotation.z = sd * 0.7; });
        box(0.36, 0.06, 0.04, ice, 0, 2.2, 0.41, hd);
        [-0.36, -0.18, 0, 0.18, 0.36].forEach(function (x, k) { box(0.17, 0.06, 0.04, ice, x, 2.8 + (k % 2) * 0.05, 0.41, hd); });   // an icing fringe
        [[1.68, 0xe0303a], [1.4, 0x2fae5a], [1.12, 0xf2c230]].forEach(function (b) { box(0.17, 0.17, 0.08, b[1], 0, b[0], 0.28, g); });   // gumdrop buttons
        limbs(P, function (m, sd, arm, top, bot, gnd) {
          var y = arm ? bot + 0.18 : gnd + 0.18, w = arm ? 0.29 : 0.37;
          [-1, 0, 1].forEach(function (k) { box(w / 3 + 0.01, 0.06, w, ice, k * w / 3, y + (k ? 0.05 : 0), 0, m); });
          if (!arm) box(0.36, 0.12, 0.44, edge, 0, gnd + 0.04, 0.03, m);
        });
      },
      function snowman(P, g, hd) {
        var snow = 0xf6f9fd, shade = 0xdde6f0, coal = 0x17181c, stick = 0x5a3a22, orange = 0xf08020;
        suit(P, snow, stick, snow); bare(P); paint(P.head, snow); hide(P.hair); hide(P.hairBack);
        box(1.3, 0.92, 1.1, snow, 0, 0.62, 0, g, true); box(1.12, 0.2, 0.94, shade, 0, 1.12, 0, g); box(1.08, 0.8, 0.9, snow, 0, 1.45, 0, g, true);
        [1.7, 1.42, 1.14, 0.82].forEach(function (y, k) { box(0.13, 0.13, 0.06, coal, 0, y, k < 2 ? 0.47 : k < 3 ? 0.49 : 0.57, g); });
        [P.la, P.ra].forEach(function (a) { if (a) a.scale.set(0.42, 1, 0.42); });                           // stick arms (pose() only turns them)
        limbs(P, function (m, sd, arm, top, bot) { if (arm) { var t = box(0.12, 0.34, 0.2, stick, sd * 0.24, bot + 0.02, 0, m), u = box(0.12, 0.34, 0.2, stick, -sd * 0.2, bot + 0.04, 0, m); t.rotation.z = sd * 0.7; u.rotation.z = -sd * 0.7; } });
        [-1, 1].forEach(function (sd) { box(0.13, 0.13, 0.05, coal, sd * 0.18, 2.5, 0.41, hd); var b = box(0.24, 0.06, 0.05, coal, sd * 0.19, 2.64, 0.41, hd); b.rotation.z = sd * 0.35; });
        box(0.15, 0.15, 0.22, orange, 0, 2.34, 0.5, hd); box(0.1, 0.1, 0.22, orange, 0, 2.33, 0.7, hd); box(0.05, 0.05, 0.14, orange, 0, 2.32, 0.86, hd);
        [-0.24, -0.12, 0, 0.12, 0.24].forEach(function (x, k) { box(0.07, 0.07, 0.04, coal, x, 2.1 + Math.abs(k - 2) * 0.035, 0.41, hd); });
        scarf(g, 0xc8202a, 0xf7f7f2, -1);
        box(1.14, 0.08, 1.14, coal, 0, 2.8, 0, hd, true); box(0.76, 0.56, 0.76, coal, 0, 3.1, 0, hd, true); box(0.79, 0.12, 0.79, 0xc8202a, 0, 2.92, 0, hd); holly(hd, 0.16, 2.95, 0.41);
        lift(P, 3.75);
      },
      function nutcracker(P, g, hd) {
        var red = 0xb81c26, gold = 0xe8b830, white = 0xf4f2ea, black = 0x17171b, blue = 0x24386e;
        suit(P, red, red, white); bare(P); paint(P.hair, white); paint(P.hairBack, white);
        box(0.62, 0.94, 0.03, blue, 0, 1.4, 0.26, g);
        [1.66, 1.42, 1.18].forEach(function (y) { box(0.56, 0.05, 0.03, gold, 0, y, 0.285, g); [-1, 1].forEach(function (sd) { box(0.08, 0.1, 0.04, gold, sd * 0.28, y, 0.29, g); }); });
        box(0.94, 0.12, 0.54, black, 0, 0.94, 0, g); box(0.16, 0.16, 0.04, gold, 0, 0.94, 0.28, g);
        limbs(P, function (m, sd, arm, top, bot, gnd) {
          if (!arm) { box(0.38, 0.5, 0.42, black, 0, gnd + 0.23, 0.03, m); box(0.4, 0.06, 0.44, gold, 0, gnd + 0.5, 0.03, m); return; }
          box(0.42, 0.1, 0.44, gold, sd * 0.05, top + 0.01, 0, m); [-0.14, 0, 0.14].forEach(function (z) { box(0.06, 0.14, 0.07, gold, sd * 0.22, top - 0.08, z, m); });
          box(0.3, 0.12, 0.3, blue, 0, bot + 0.28, 0, m); box(0.28, 0.18, 0.28, white, 0, bot + 0.1, 0, m);
        });
        [-1, 1].forEach(function (sd) { box(0.15, 0.15, 0.03, 0xffffff, sd * 0.18, 2.42, 0.41, hd); box(0.08, 0.1, 0.03, blue, sd * 0.18, 2.42, 0.425, hd); box(0.22, 0.05, 0.04, black, sd * 0.18, 2.55, 0.42, hd); box(0.12, 0.1, 0.03, 0xe88a7a, sd * 0.28, 2.27, 0.41, hd); });
        box(0.5, 0.07, 0.06, black, 0, 2.24, 0.43, hd);                                                        // moustache
        box(0.42, 0.13, 0.05, white, 0, 2.14, 0.42, hd); [-0.12, 0, 0.12].forEach(function (x) { box(0.02, 0.13, 0.02, 0x55504a, x, 2.14, 0.445, hd); });   // the teeth
        box(0.5, 0.2, 0.12, 0xe8b894, 0, 1.98, 0.42, hd); box(0.44, 0.24, 0.1, white, 0, 1.84, 0.46, hd);      // the jaw, and a beard
        box(0.94, 0.12, 0.94, black, 0, 2.86, 0, hd); box(0.84, 0.58, 0.84, black, 0, 3.18, 0, hd, true); box(0.88, 0.08, 0.88, gold, 0, 3.44, 0, hd); box(0.24, 0.24, 0.05, gold, 0, 3.16, 0.44, hd); box(0.6, 0.06, 0.24, black, 0, 2.82, 0.54, hd);
        box(0.12, 0.3, 0.12, red, 0, 3.62, 0.3, hd);
        lift(P, 4.05);
      },
      function tree(P, g, hd) {
        var pine = 0x1f7a3a, deep = 0x175c2c, bark = 0x5a3a22, gold = glow(0xffd84a, 0xffb000, 0.8), k;
        suit(P, pine, pine, bark); bare(P); paint(P.hair, pine); paint(P.hairBack, pine);
        [[0.62, 1.7, 1.4], [0.95, 1.5, 1.24], [1.28, 1.3, 1.06], [1.61, 1.12, 0.9]].forEach(function (t, i) { box(t[1], 0.26, t[2], i % 2 ? deep : pine, 0, t[0], 0, g, true); box(t[1] * 0.8, 0.12, t[2] * 0.8, deep, 0, t[0] + 0.17, 0, g); });
        [[2.76, 1.16], [3.0, 0.88], [3.22, 0.6], [3.42, 0.34]].forEach(function (t, i) { box(t[1], 0.22, t[1], i % 2 ? deep : pine, 0, t[0], -0.02, hd, true); });
        box(0.12, 0.44, 0.1, gold, 0, 3.7, 0, hd); box(0.44, 0.12, 0.1, gold, 0, 3.72, 0, hd); var s = box(0.24, 0.24, 0.09, gold, 0, 3.71, 0, hd); s.rotation.z = Math.PI / 4;
        var C = [[0xff4a4a, 0xff1010], [0xffd84a, 0xffa000], [0x5ac8ff, 0x1a90ff], [0xff7ad0, 0xff20a0]];
        [[-0.6, 0.6, 0.71], [0.1, 0.56, 0.71], [0.62, 0.62, 0.71], [-0.36, 0.95, 0.63], [0.4, 0.93, 0.63], [-0.5, 1.27, 0.54], [0.02, 1.3, 0.54], [0.52, 1.25, 0.54], [-0.3, 1.62, 0.46], [0.34, 1.6, 0.46]].forEach(function (b, i) {
          var c = C[i % 4], m = box(0.13, 0.13, 0.1, glow(c[0], c[1], 0.75), b[0], b[1], b[2], g); blink.push({ m: m, lit: m.material, dim: mat(c[0]), k: i });
        });
        for (k = 0; k < 4; k++) { var c = C[(k + 1) % 4], m = box(0.12, 0.12, 0.1, glow(c[0], c[1], 0.75), -0.36 + k * 0.24, 2.76, 0.58, hd); blink.push({ m: m, lit: m.material, dim: mat(c[0]), k: k + 1 }); }
        [-1, 1].forEach(function (sd) { box(0.1, 0.13, 0.03, 0x1a1a1a, sd * 0.17, 2.4, 0.41, hd); var b = box(0.26, 0.06, 0.04, deep, sd * 0.18, 2.53, 0.42, hd); b.rotation.z = sd * 0.35; });
        box(0.26, 0.05, 0.03, 0x5a1a10, 0, 2.12, 0.41, hd);
        limbs(P, function (m, sd, arm, top, bot) { if (arm) { box(0.42, 0.16, 0.42, deep, 0, bot + 0.6, 0, m); box(0.38, 0.16, 0.38, deep, 0, bot + 0.3, 0, m); } });
        lift(P, 4.2);
      },
      function pudding(P, g, hd) {
        var brown = 0x4a2a1a, deep = 0x331a10, cream = 0xfdf6e3, plum = 0x7a3a24;
        suit(P, brown, brown, deep); bare(P); paint(P.head, brown); hide(P.hair); hide(P.hairBack);
        box(1.5, 0.9, 1.3, brown, 0, 1.24, 0, g, true); box(1.24, 1.24, 1.06, brown, 0, 1.24, 0, g, true); box(1.2, 0.1, 1.0, deep, 0, 0.6, 0, g);
        [[-0.5, 1.5, 0.66], [0.3, 1.1, 0.66], [-0.2, 0.95, 0.66], [0.56, 1.44, 0.66], [0, 1.6, 0.54], [-0.58, 1.0, 0.66]].forEach(function (p, i) { box(0.12, 0.12, 0.04, i % 2 ? plum : 0x1c0e08, p[0], p[1], p[2], g); });
        box(0.96, 0.24, 0.96, cream, 0, 2.78, 0, hd, true); box(0.7, 0.12, 0.7, cream, 0, 2.94, 0, hd);        // the brandy butter, running down
        [[-0.34, 0.3], [-0.12, 0.16], [0.14, 0.34], [0.36, 0.2]].forEach(function (d) { box(0.17, d[1], 0.06, cream, d[0], 2.68 - d[1] / 2, 0.45, hd); box(0.06, d[1] * 0.9, 0.17, cream, 0.45, 2.68 - d[1] / 2, d[0], hd); box(0.06, d[1] * 1.1, 0.17, cream, -0.45, 2.68 - d[1] / 2, -d[0], hd); });
        holly(hd, 0, 3.04, 0.05);
        [-1, 1].forEach(function (sd) { box(0.14, 0.12, 0.03, 0xffffff, sd * 0.2, 2.3, 0.415, hd); box(0.07, 0.09, 0.03, 0x111111, sd * 0.18, 2.29, 0.43, hd); });
        box(0.3, 0.06, 0.03, 0xfdf6e3, 0, 2.08, 0.41, hd);
      },
      function krampus(P, g, hd) {
        var fur = 0x2a201c, deep = 0x17110f, horn = 0xd8c7a0, red = 0xb8141c, skin = 0x6a3a30, iron = 0x7a8088;
        suit(P, fur, fur, fur); bare(P); paint(P.head, skin); paint(P.hair, deep); paint(P.hairBack, deep);
        [0.86, 1.14, 1.42, 1.7].forEach(function (y, r) { [-0.36, -0.12, 0.12, 0.36].forEach(function (x, k) { var t = box(0.22, 0.2, 0.58, r % 2 ? deep : fur, x + (r % 2 ? 0.06 : -0.02), y - (k % 2) * 0.05, 0, g); t.rotation.z = (k % 2 ? 1 : -1) * 0.12; }); });
        [-1, 1].forEach(function (sd) {
          var a = grp(hd, sd * 0.3, 2.84, 0.1), b, c; a.rotation.z = -sd * 0.4; a.rotation.x = -0.3; box(0.2, 0.34, 0.2, horn, 0, 0.12, 0, a);
          b = grp(a, 0, 0.27, 0); b.rotation.x = -0.6; box(0.16, 0.34, 0.16, horn, 0, 0.12, 0, b); c = grp(b, 0, 0.27, 0); c.rotation.x = -0.6; box(0.1, 0.3, 0.1, horn, 0, 0.12, 0, c);   // horns, swept back
          box(0.14, 0.09, 0.03, glow(0xffd040, 0xff8a00, 0.9), sd * 0.18, 2.42, 0.415, hd); var e = box(0.3, 0.09, 0.07, deep, sd * 0.19, 2.52, 0.42, hd); e.rotation.z = sd * 0.4;
          box(0.06, 0.1, 0.03, 0xf3efe2, sd * 0.12, 2.1, 0.43, hd); box(0.24, 0.1, 0.08, deep, sd * 0.52, 2.44, 0, hd);
        });
        box(0.36, 0.09, 0.03, 0x1a0808, 0, 2.15, 0.415, hd); box(0.13, 0.5, 0.05, red, 0.03, 1.9, 0.46, hd); box(0.09, 0.14, 0.05, red, 0.05, 1.6, 0.47, hd);   // the tongue
        box(0.7, 0.8, 0.44, 0x8a6236, 0, 1.5, -0.5, g, true); box(0.78, 0.1, 0.52, 0x6b4a26, 0, 1.92, -0.5, g); [-0.2, 0.06, 0.24].forEach(function (x, k) { box(0.05, 0.6, 0.05, 0xb08a50, x, 2.1 + k * 0.05, -0.5, g); });   // the basket and its birches
        for (var k = 0; k < 6; k++) { var l = box(0.14, 0.1, 0.05, iron, -0.36 + k * 0.145, 1.74 - k * 0.12, 0.32, g); l.rotation.z = k % 2 ? 0.5 : -0.9; }
        limbs(P, function (m, sd, arm, top, bot, gnd) { if (arm) { for (var j = 0; j < 3; j++) box(0.05, 0.14, 0.05, 0xe8e0c8, -0.09 + j * 0.09, bot - 0.04, 0.09, m); } else box(0.36, 0.18, 0.4, deep, 0, gnd + 0.07, 0.04, m); });
        lift(P, 3.85);
      },
      function marley(P, g, hd) {
        var pale = 0xa9c9d6, coat = 0x6f93a5, deep = 0x4f7284, iron = 0x3f5560, band = 0xdcebf0, k;
        function gh(c) { return glow(c, c, 0.3); }
        suit(P, gh(coat), gh(coat), gh(deep)); bare(P); paint(P.head, gh(pale)); paint(P.hair, gh(0xcfdfe6)); paint(P.hairBack, gh(0xcfdfe6));
        box(0.98, 0.7, 0.58, gh(coat), 0, 0.62, 0, g, true); box(0.34, 0.9, 0.03, gh(band), 0, 1.42, 0.265, g); box(0.34, 0.2, 0.06, gh(band), 0, 1.86, 0.29, g);
        box(0.14, 0.94, 0.9, gh(band), 0.35, 2.38, 0, hd); box(0.14, 0.94, 0.9, gh(band), -0.35, 2.38, 0, hd); box(0.88, 0.1, 0.4, gh(band), 0, 2.88, 0, hd); box(0.84, 0.1, 0.4, gh(band), 0, 1.93, 0.06, hd);   // the bandage that holds his jaw on
        [-1, 1].forEach(function (sd) { box(0.17, 0.15, 0.03, 0x24363f, sd * 0.17, 2.42, 0.41, hd); box(0.06, 0.06, 0.03, glow(0xd8f4ff, 0x9adfff, 1), sd * 0.17, 2.42, 0.43, hd); });
        box(0.2, 0.18, 0.03, 0x24363f, 0, 2.13, 0.41, hd);
        for (k = 0; k < 9; k++) { var a = box(0.16, 0.11, 0.06, iron, -0.42 + k * 0.105, 1.78 - k * 0.13, 0.33, g), b = box(0.16, 0.11, 0.06, iron, 0.42 - k * 0.105, 1.78 - k * 0.13, 0.35, g); a.rotation.z = k % 2 ? 0.6 : -0.8; b.rotation.z = k % 2 ? -0.6 : 0.8; }
        box(1.0, 0.12, 0.62, iron, 0, 0.98, 0, g);
        [[-0.4, 0.62], [0.05, 0.5], [0.42, 0.66]].forEach(function (p, i) { box(0.3, 0.24, 0.18, i === 1 ? 0x8a7a3a : iron, p[0], p[1], 0.4, g); box(0.07, 0.1, 0.03, 0x10181c, p[0], p[1], 0.5, g); });   // cash boxes and a padlock
        limbs(P, function (m, sd, arm, top, bot, gnd) { if (arm) { box(0.34, 0.12, 0.34, iron, 0, bot + 0.26, 0, m); box(0.27, 0.2, 0.27, gh(pale), 0, bot + 0.1, 0, m); } else { box(0.4, 0.12, 0.4, iron, 0, gnd + 0.3, 0, m); } });
      }
    ];
    function costume(name, man, fn) {
      try { if (!man || !man.add) return false; fn(parts(man), grp(man, 0, 0, 0), grp(man, 0, 0, 0)); return true; }
      catch (e) { warn(name, e); return false; }
    }
    function reviewer(man, i) { costume('reviewer', man, CAST[((i | 0) % CAST.length + CAST.length) % CAST.length]); }

    /* ---------------------------------------------------------------- the two colleagues */
    var FOLK = [
      function postdoc(P, g, hd) {                                                                            // a jumper his supervisor's mother knitted
        wearJumper(P, g, 0x2f8f5a, jumper('#2f8f5a', '#f7f7f2', TREE)); cuffs(P, 0xf7f7f2); hands(P, 0xc8202a, 0.3); boots(P, 0x5a3a22, 0.22);
        scarf(g, 0xf2c230, 0xc8202a, -1);
        box(0.98, 0.2, 0.98, 0xf7f7f2, 0, 2.7, 0, hd, true); box(0.92, 0.3, 0.92, 0xc8202a, 0, 2.94, 0, hd, true); box(0.94, 0.08, 0.94, 0xf2c230, 0, 2.93, 0, hd); box(0.6, 0.14, 0.6, 0xc8202a, 0, 3.14, 0, hd); box(0.32, 0.3, 0.32, 0xf7f7f2, 0, 3.34, 0, hd);
        [-1, 1].forEach(function (sd) { box(0.1, 0.12, 0.03, 0x1a1a1a, sd * 0.17, 2.34, 0.41, hd); }); box(0.12, 0.1, 0.04, 0xf08a7a, 0, 2.22, 0.42, hd);
      },
      function scrooge(P, g, hd) {
        var black = 0x1c1e26, grey = 0xb8bcc4, plum = 0x4a2f4f, gold = 0xe8b830;
        suit(P, black, black, 0x3a3c46); paint(P.shirt, plum); paint(P.tie, 0xf4f2ea); paint(P.hair, grey); paint(P.hairBack, grey);
        [1.6, 1.36, 1.12].forEach(function (y) { box(0.06, 0.06, 0.03, gold, 0.1, y, 0.32, g); });
        box(0.3, 0.04, 0.03, gold, 0.24, 1.2, 0.28, g); box(0.96, 0.5, 0.56, black, 0, 0.64, -0.03, g, true);  // a watch chain, coat tails
        [-1, 1].forEach(function (sd) {
          box(0.12, 0.46, 0.4, grey, sd * 0.42, 2.18, 0.12, hd);                                              // side whiskers
          box(0.09, 0.1, 0.03, 0x1a1a1a, sd * 0.17, 2.36, 0.41, hd); var b = box(0.28, 0.08, 0.05, grey, sd * 0.19, 2.49, 0.42, hd); b.rotation.z = sd * 0.35;
          box(0.2, 0.03, 0.03, gold, sd * 0.17, 2.28, 0.44, hd);                                              // half-moon spectacles
        });
        box(0.13, 0.2, 0.16, 0xe8b894, 0, 2.24, 0.46, hd); box(0.26, 0.05, 0.03, 0x6a3a30, 0, 2.06, 0.41, hd);
        box(1.16, 0.08, 1.16, black, 0, 2.82, 0, hd, true); box(0.8, 0.66, 0.8, black, 0, 3.18, 0, hd, true); box(0.83, 0.12, 0.83, plum, 0, 2.93, 0, hd); holly(hd, -0.14, 2.97, 0.43);
        hands(P, 0x2b2b30);
        limbs(P, function (m, sd, arm, top, bot) {                                                            // the overheads, on his person
          if (!arm || sd < 0) return;
          box(0.42, 0.44, 0.36, 0x9a7a4a, 0, bot - 0.2, 0.06, m); box(0.22, 0.1, 0.22, 0x7a5e36, 0, bot + 0.06, 0.06, m); box(0.05, 0.24, 0.02, gold, 0, bot - 0.2, 0.25, m); box(0.16, 0.05, 0.02, gold, 0, bot - 0.14, 0.25, m); box(0.16, 0.05, 0.02, gold, 0, bot - 0.26, 0.25, m);
        });
      }
    ];
    function npc(man, i) { if (FOLK[i]) costume('npc', man, FOLK[i]); }

    /* ---------------------------------------------------------------- the man himself */
    var man0 = null, hat = null, thr = 0, THROW = 0.42;
    function dress(man, o) {
      if (man0) return true;
      var ok = costume('dress', man, function (P, g, hd) {
        wearJumper(P, g, 0xb81c26, jumper('#b81c26', '#f7f7f2', REINDEER));
        cuffs(P, 0xf7f7f2); hands(P, 0x2f8f3e, 0.3); boots(P, 0x5a3a22, 0.24);
        scarf(g, 0x2f8f3e, 0xf7f7f2, 1);
        if (o && o.hat) hat = santaHat(hd, 2.8, 0xc8202a, 0xf7f7f2, 1);
      });
      if (ok) man0 = man;
      return ok;
    }
    function palette() { return man0 ? { sleeve: 0xb81c26, hand: 0x2f8f3e, cuff: 0xf7f7f2 } : null; }
    function arm(paper) {                                                                                      // the first-person hand: the paper away, a snowball in its place
      try {
        if (!paper || !paper.parent) return;
        var lit = new T.MeshLambertMaterial({ color: 0xf4f8ff, emissive: 0xf4f8ff, emissiveIntensity: 0.4 }), g = grp(paper.parent, 0.0, 0.1, -0.08); g.scale.setScalar(0.62); g.rotation.set(0.3, 0.6, 0.2);
lit.flatShading = true; var ball = new T.Mesh(new T.IcosahedronGeometry(0.25, 1), lit); ball.scale.set(1, 0.94, 1.04); g.add(ball);
        paper.visible = false;
      } catch (e) { warn('arm', e); }
    }

    /* ---------------------------------------------------------------- the snow
       Lying: each of the town's flat materials is given a few lines of shader. Whatever faces up in the world turns to snow,
       in half-unit cells so the edge is ragged; uSnow is one shared colour, so the whole town's snow follows the dread, and
       the night of the boss, together. Roads get less of it (they have been walked on).
       Falling: square flakes in a box that wraps round the camera, all of it in the vertex shader. */
    var uSnow = { value: new T.Color(0xf2f7ff) }, uGlow = { value: 0.2 }, SNOW0 = new T.Color(0xf4f8ff), SNOW1 = new T.Color(0x9a7480), SNOWN = new T.Color(0xc8d8ff), tmpC = new T.Color();
    function snowOn(m, amt) {
      if (!m || m.userData.snow || !m.isMeshLambertMaterial || m.transparent) return;
      m.userData.snow = true;
      var uAmt = { value: amt };
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uSnow = uSnow; sh.uniforms.uSnowGlow = uGlow; sh.uniforms.uSnowAmt = uAmt;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnN;\nvarying vec3 vSnP;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnN = mat3(modelMatrix) * objectNormal;\nvSnP = (modelMatrix * vec4(position, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSnow;\nuniform float uSnowAmt;\nuniform float uSnowGlow;\nvarying vec3 vSnN;\nvarying vec3 vSnP;')
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat snN = 0.0; { vec2 c = floor(vSnP.xz * 2.0 + vSnP.y); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);\n' +
            'float n = smoothstep(0.36, 0.52, normalize(vSnN).y + (h - 0.5) * 0.16); diffuseColor.rgb = mix(diffuseColor.rgb, uSnow * (0.955 + 0.045 * h), n * uSnowAmt); snN = n * uSnowAmt; }')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uSnow * (snN * snN * uSnowGlow);');   // by day it throws some of the light back
      };
      m.customProgramCacheKey = function () { return 'questSnow'; };
      m.needsUpdate = true;
    }
    function snowTown(o) {
      var skip = [], i;
      o.scene.traverse(function (m) {
        if (!m.isMesh || !m.material || m.userData.questFest === 'bare') return;
        for (var p = m; p; p = p.parent) if (p === o.player || p === o.camera) return;
        var mm = m.material; if (Array.isArray(mm)) return;
        if (mm.emissive && mm.emissive.getHex() !== 0) return;                                                 // windows, lamps, markers, bulbs
        var hex = mm.color ? mm.color.getHex() : 0;
        snowOn(mm, hex === 0xcbb47e ? 0.62 : hex === 0xb8b09a ? 0.85 : hex === 0xe5d59a ? 0.8 : 0.96);        // roads, kerbs, sand, everything else
      });
    }
    var flakes = null;
    function makeFlakes(sc) {
      var N = 1700, pos = new Float32Array(N * 3), s = new Float32Array(N * 4), i;
      for (i = 0; i < N; i++) {
        pos[i * 3] = hash(i * 1.17) * 70; pos[i * 3 + 1] = hash(i * 2.31 + 5) * 36; pos[i * 3 + 2] = hash(i * 3.73 + 9) * 70;
        s[i * 4] = 1.7 + hash(i * 4.1) * 1.9; s[i * 4 + 1] = hash(i * 5.9) * 6.283; s[i * 4 + 2] = 0.3 + hash(i * 6.7) * 0.9; s[i * 4 + 3] = 0.09 + hash(i * 7.3) * 0.11;
      }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 4));
      var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new T.Vector3() }, uH: { value: 500 }, uCol: { value: new T.Color(0xffffff) } },
        vertexShader: 'attribute vec4 aS; uniform float uT; uniform vec3 uC; uniform float uH;\nvoid main() {\n  vec3 B = vec3(70.0, 36.0, 70.0), p = position;\n' +
          '  p.y -= uT * aS.x; p.x += sin(uT * 0.8 + aS.y) * aS.z + uT * 0.7; p.z += cos(uT * 0.6 + aS.y) * aS.z;\n  p = mod(p - uC + B * 0.5, B) - B * 0.5 + uC;\n' +
          '  vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;\n  float d = max(-mv.z, 0.01); gl_PointSize = d < 1.2 || p.y < 0.0 ? 0.0 : clamp(aS.w * uH / d, 1.5, 11.0);\n}',
        fragmentShader: 'uniform vec3 uCol;\nvoid main() { gl_FragColor = vec4(uCol, 0.9); }' });
      flakes = new T.Points(g, m); flakes.frustumCulled = false; flakes.renderOrder = 5; sc.add(flakes);
    }

    /* ---------------------------------------------------------------- the town, dressed */
    var bulbs = null, bulbCol = [], bulbTick = -1, BULB = [0xff3a3a, 0xffd23a, 0x3adf6a, 0x4ab8ff, 0xff6ad8];
    function roadish(x, z) {
      if (Math.abs(z + 10) < 3.6 || Math.abs(z - 10) < 3.6) return true;
      if (Math.abs(x) < 3.6 && Math.abs(z) < 14) return true;
      if (Math.abs(Math.abs(x) - 40) < 3.6 && Math.abs(z) < 14) return true;
      if (Math.hypot(x, z - 40) < 13) return true;
      return Math.hypot(x, z) < 7;
    }
    function dbox(w, h, d, c, x, y, z, parent, shadow) { return box(w, h, d, typeof c === 'number' ? dmat(c) : c, x, y, z, parent, shadow); }
    function giftMat(paper, ribbon) {
      return new T.MeshLambertMaterial({ map: canvasTex(16, 16, function (c) { c.fillStyle = paper; c.fillRect(0, 0, 16, 16); c.fillStyle = 'rgba(255,255,255,.35)'; [[2, 3], [12, 2], [3, 12], [12, 12]].forEach(function (p) { c.fillRect(p[0], p[1], 2, 2); }); c.fillStyle = ribbon; c.fillRect(6, 0, 4, 16); c.fillRect(0, 6, 16, 4); }) });
    }
    var GIFTS = null;
    function gifts() { return GIFTS || (GIFTS = [giftMat('#c8202a', '#f7f7f2'), giftMat('#2f9a48', '#ffd84a'), giftMat('#3a6ad8', '#f7f7f2'), giftMat('#8a4ac8', '#ffd84a'), giftMat('#f7f7f2', '#c8202a')]); }
    function gift(parent, x, y, z, s, i) {
      var g = grp(parent, x, y, z), h = s * (0.6 + hash(i * 3.1) * 0.5), M = gifts(); g.rotation.y = hash(i * 5.7) * 1.5;
      box(s, h, s, M[i % M.length], 0, h / 2, 0, g, true); var a = dbox(s * 0.34, s * 0.16, s * 0.16, 0xffd84a, -s * 0.16, h + s * 0.06, 0, g), b = dbox(s * 0.34, s * 0.16, s * 0.16, 0xffd84a, s * 0.16, h + s * 0.06, 0, g); a.rotation.z = -0.5; b.rotation.z = 0.5;
      return g;
    }
    function bigTree(sc, x, z, list) {
      var g = grp(sc, x, 0, z), pine = 0x1f7a3a, deep = 0x175c2c, k, i, a, w;
      dbox(0.9, 1.3, 0.9, 0x5a3a22, 0, 0.65, 0, g, true);
      for (k = 0; k < 7; k++) {
        w = 4.6 - k * 0.6; var t = grp(g, 0, 1.6 + k * 1.02, 0); t.rotation.y = k % 2 ? Math.PI / 4 : 0;
        dbox(w, 0.62, w, k % 2 ? deep : pine, 0, 0, 0, t, true); dbox(w * 0.72, 0.5, w * 0.72, deep, 0, 0.54, 0, t);
        for (i = 0; i < 4; i++) for (a = -1; a <= 1; a += 1) {                                                 // bulbs along the edge of every tier
          if (w < 2 && a) continue;
          var r = i * Math.PI / 2 + t.rotation.y, lx = a * w * 0.36, lz = w / 2 + 0.05;
          list.push([x + lx * Math.cos(r) + lz * Math.sin(r), 1.42 + k * 1.02 + (a ? 0 : -0.1), z - lx * Math.sin(r) + lz * Math.cos(r), 0.24]);
        }
      }
      var gold = new T.MeshLambertMaterial({ color: 0xffd84a, emissive: 0xffb000, emissiveIntensity: 0.8 }), st = grp(g, 0, 8.95, 0);
      dbox(0.3, 1.3, 0.24, gold, 0, 0, 0, st); dbox(1.3, 0.3, 0.24, gold, 0, 0.08, 0, st); var q = dbox(0.7, 0.7, 0.22, gold, 0, 0.04, 0, st); q.rotation.z = Math.PI / 4;
      st.rotation.y = Math.atan2(-x, -z);
      for (k = 0; k < 9; k++) { a = k / 9 * 6.283 + hash(k) * 0.4; gift(g, Math.cos(a) * (1.35 + hash(k * 2.2) * 0.7), 0, Math.sin(a) * (1.35 + hash(k * 2.2) * 0.7), 0.5 + hash(k * 4.4) * 0.45, k); }
    }
    function snowman(sc, x, z, yaw, i) {
      var g = grp(sc, x, 0, z), white = 0xf4f8fd, coal = 0x17181c; g.rotation.y = yaw; var s = 0.8 + hash(i * 7.7) * 0.35; g.scale.set(s, s, s);
      dbox(1.4, 1.0, 1.3, white, 0, 0.5, 0, g, true); dbox(1.05, 0.8, 0.98, white, 0, 1.35, 0, g, true); dbox(0.78, 0.72, 0.74, white, 0, 2.08, 0, g, true);
      [1.55, 1.25].forEach(function (y) { dbox(0.11, 0.11, 0.05, coal, 0, y, 0.5, g); });
      [-1, 1].forEach(function (sd) { dbox(0.1, 0.1, 0.05, coal, sd * 0.17, 2.2, 0.38, g); var a = dbox(0.9, 0.07, 0.07, 0x5a3a22, sd * 0.9, 1.6, 0, g); a.rotation.z = sd * (0.35 + hash(i + sd) * 0.4); });
      dbox(0.12, 0.12, 0.34, 0xf08020, 0, 2.06, 0.5, g);
      dbox(0.86, 0.16, 0.82, [0xc8202a, 0x2f9a48, 0x3a6ad8][i % 3], 0, 1.74, 0, g);
      if (i % 2) { dbox(0.98, 0.07, 0.98, 0x2f3442, 0, 2.46, 0, g); dbox(0.62, 0.42, 0.62, 0x2f3442, 0, 2.7, 0, g, true); }   // a mortarboard's cousin
      else { dbox(0.7, 0.14, 0.7, 0x2f3442, 0, 2.48, 0, g); var bd = dbox(1.0, 0.06, 1.0, 0x2f3442, 0, 2.58, 0, g); bd.rotation.y = 0.6; dbox(0.05, 0.3, 0.05, 0xf2c230, 0.44, 2.42, 0.3, g); }
    }
    function decorate(o) {
      try {
        var sc = o && o.scene; if (!sc) return;
        scene = sc;
        var mx = o.mx || function (x) { return x; }, list = [], i, k;
        var taken = (o.npcs || []).map(function (n) { return { x: n.x, z: n.z, r: 3.5 }; });
        function free(x, z, r) {
          if (roadish(x, z) || o.collide(x, z, r)) return false;
          for (var j = 0; j < taken.length; j++) if (Math.hypot(x - taken[j].x, z - taken[j].z) < taken[j].r + r) return false;
          return true;
        }
        function spot(x, z, r) {                                                                               // the open ground nearest to where it was wanted
          for (var d = 0; d < 9; d += 0.6) for (var a = 0; a < 12; a++) { var sx = x + Math.cos(a * 0.5236) * d, sz = z + Math.sin(a * 0.5236) * d; if (free(sx, sz, r)) { taken.push({ x: sx, z: sz, r: r }); return { x: sx, z: sz }; } }
          return null;
        }
        // a paler day, with the light coming back up off the ground
        if (o.day) {
          o.day.sky.setHex(0xb4cde4); o.day.hemiSky.setHex(0xdcebff); o.day.hemiGround.setHex(0x9fb4cc); o.day.sun.setHex(0xfff0d8);
          if (sc.background && sc.background.copy) sc.background.copy(o.day.sky); if (sc.fog) sc.fog.color.copy(o.day.sky);
          if (o.hemi) { o.hemi.color.copy(o.day.hemiSky); o.hemi.groundColor.copy(o.day.hemiGround); } if (o.sun) o.sun.color.copy(o.day.sun);
        }
        if (window.QuestWinter) try {
          winter = window.QuestWinter({ THREE: T, scene: sc, audio: api.audio, height: api.height, view: api.view, showToast: api.showToast, musicWanted: api.musicWanted, blip: api.blip, day: o.day, lake: { x: 0, z: 40, r: 9 } });
          if (winter.nye && o.day) { if (sc.background && sc.background.copy) sc.background.copy(o.day.sky); if (sc.fog) sc.fog.color.copy(o.day.sky); if (o.hemi) { o.hemi.color.copy(o.day.hemiSky); o.hemi.groundColor.copy(o.day.hemiGround); } if (o.sun) o.sun.color.copy(o.day.sun); }
        } catch (e) { winter = null; warn('winter', e); }
        kit.nye = !!(winter && winter.nye); kit.newYear = !!(winter && winter.newYear);
        if (o.lake) { o.lake.color.setHex(0xbfe0f2); o.lake.opacity = 0.97; (o.fading || []).forEach(function (f) { if (f.mat === o.lake) { f.from.setHex(0xbfe0f2); f.to.setHex(0x5a3a4a); } }); }   // frozen
        // lights along the eaves of every building, a wreath on every door
        var wreath = new T.MeshLambertMaterial({ alphaTest: 0.5, map: canvasTex(16, 16, function (c) {
          pixels(c, ['.....gggggg.....', '...gGgggrggGg...', '..gggGggggGggg..', '.ggrgg....ggGgg.', '.gGgg......gggg.', 'gggg........grgg', 'gGgg........ggGg', 'gggg........gggg', 'grgg........gGgg', 'gggg........gggg', '.gGgg......ggrg.', '.gggrg....ggggg.', '..rrrgrrrrgrrr..', '..rrrrrrrrrrrr..', '..rrr.rrrr.rrr..', '.....rr..rr.....'],
            { g: '#2f8f3e', G: '#1f6e2e', r: '#d8202a' }, 0, 0); }) });
        (o.places || []).forEach(function (p) {
          var y = p.h - 0.12, w = p.w / 2 + 0.44, d = p.d / 2 + 0.44, u, at;
          for (u = -w; u <= w + 0.01; u += 2 * w / Math.round(2 * w / 0.85)) { at = o.placeAt(p, u, d); list.push([at.x, y - (Math.round((u + w) * 10) % 2 ? 0.1 : 0), at.z, 0.2]); }
          for (u = -d; u < d - 0.4; u += 2 * d / Math.round(2 * d / 0.85)) [-1, 1].forEach(function (sd) { at = o.placeAt(p, sd * w, u); list.push([at.x, y, at.z, 0.2]); });
          if (p.group) { var wm = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), wreath); wm.position.set(0, 1.72, p.d / 2 + 0.3); wm.userData.questFest = 'bare'; p.group.add(wm); }
        });
        // the lamp posts are candy canes
        var cane = null; try { var tx = canvasTex(16, 16, function (c) { c.fillStyle = '#f7f7f2'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#d8202a'; for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) if ((x + y) % 16 < 8) c.fillRect(x, y, 1, 1); }); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1, 5); cane = new T.MeshLambertMaterial({ map: tx }); } catch (e) {}
        var caneGeo = new T.CylinderGeometry(0.12, 0.13, 3.1, 8);
        (o.colliders || []).forEach(function (c) { if (cane && c.prop && c.prop.kind === 'lamp') { var m = new T.Mesh(caneGeo, cane); m.position.y = 1.55; m.castShadow = true; m.userData.questFest = 'bare'; c.prop.group.add(m); } });
        // the tree, west of the fountain square, and snowmen about the place
        var s = spot(mx(-12), -1, 3.0) || spot(mx(12), -1, 3.0);
        if (s) { bigTree(sc, s.x, s.z, list); if (o.colliders) o.colliders.push({ x: s.x, z: s.z, r: 2.1, h: 9 }); }
        [[-25, 4], [20, -3], [9, 27], [-19, 33], [31, 2], [-46, -14], [25, 36]].forEach(function (y, n) {
          var q = spot(mx(y[0]), y[1], 1.1); if (!q) return;
          snowman(sc, q.x, q.z, Math.atan2(-q.x, -q.z) + (hash(n * 9.9) - 0.5), n); if (o.colliders) o.colliders.push({ x: q.x, z: q.z, r: 0.75, h: 2.4 });
        });
        // every bulb in town is one instanced mesh
        bulbs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff, fog: true }), list.length); bulbs.frustumCulled = false; bulbs.userData.questFest = 'bare';
        var M = new T.Matrix4(); for (i = 0; i < list.length; i++) { k = list[i]; M.makeScale(k[3], k[3], k[3]); M.setPosition(k[0], k[1], k[2]); bulbs.setMatrixAt(i, M); bulbCol.push(new T.Color(BULB[i % BULB.length])); bulbs.setColorAt(i, bulbCol[i]); }
        sc.add(bulbs);
        snowTown(o);
        makeFlakes(sc);
      } catch (e) { warn('decorate', e); }
    }

    /* ---------------------------------------------------------------- snowballs */
    var scene = api.scene || null, balls = [], bits = [], hits = [], last = [], G = 20, SPEED = 21, ballMat = null, bitGeo = null, tmpV = new T.Vector3();
    function noise(ac) { if (noise.b && noise.ac === ac) return noise.b; var n = ac.sampleRate * 0.4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noise.b = b; noise.ac = ac; return b; }
    // two small noises of our own at the town's own level (quest.js blip): air as it leaves, a soft crunch as it lands
    function puffSfx(land, vol) {
      try {
        var ac = api.audio && api.audio(); if (!ac) return;
        var t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), L = land ? 0.2 : 0.16;
        s.buffer = noise(ac); f.type = land ? 'lowpass' : 'bandpass'; f.Q.value = land ? 0.8 : 1.6;
        f.frequency.setValueAtTime(land ? 2600 : 700, t); f.frequency.exponentialRampToValueAtTime(land ? 260 : 2100, t + L);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((land ? 0.16 : 0.06) * (vol || 1), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
        s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + L + 0.02);
      } catch (e) {}
    }
    function pick(listB, man, yaw, range, clear) {                                                            // clear(b), optional: is there anything between them
      var best = null, bs = 1e9, i, b, dx, dz, d, a, s;
      for (i = 0; i < (listB || []).length; i++) {
        b = listB[i]; if (!b.mesh || !b.mesh.visible || b.flee > 0 || b.ko > 0) continue;
        dx = b.mesh.position.x - man.position.x; dz = b.mesh.position.z - man.position.z; d = Math.hypot(dx, dz);
        if (d > range) continue;
        a = Math.abs(turn(Math.atan2(dx, dz), yaw)); if (a > 1.1 && d > 4) continue;                         // in front of him, or right on top of him
        s = d < 5 ? d - 100 : d * (1 + a);                                                                       // whoever is about to catch him comes first
        if (s < bs && !(clear && d > 3 && !clear(b))) { bs = s; best = b; }
      }
      return best;
    }
    function throwBall(man, target, yaw) {
      try {
        if (!scene || thr > 0) return false;
        if (!ballMat) ballMat = new T.MeshLambertMaterial({ color: 0xf6faff, emissive: 0xb8c8e0, emissiveIntensity: 0.35 });
        var g = new T.Group(), x = man.position.x, z = man.position.z, y = man.position.y + 2.2;
        box(0.3, 0.3, 0.3, ballMat, 0, 0, 0, g, true); box(0.38, 0.2, 0.2, ballMat, 0, 0, 0, g); box(0.2, 0.38, 0.2, ballMat, 0, 0, 0, g); box(0.2, 0.2, 0.38, ballMat, 0, 0, 0, g);
        var tx = x + Math.sin(yaw) * 13, tz = z + Math.cos(yaw) * 13, ty = 0.2, d, t;
        if (target) {
          var m = target.mesh.position, v = velOf(target); d = Math.hypot(m.x - x, m.z - z); t = clamp(d / SPEED, 0.12, 0.9);
          tx = m.x + v.x * t; tz = m.z + v.z * t; ty = 1.7;
        }
        d = Math.hypot(tx - x, tz - z); t = clamp(d / SPEED, 0.12, 0.9);
        g.position.set(x, y, z); scene.add(g);
        balls.push({ g: g, vx: (tx - x) / t, vz: (tz - z) / t, vy: (ty - y + 0.5 * G * t * t) / t, target: target, age: 0 });
        thr = THROW; puffSfx(false);
        return true;
      } catch (e) { return false; }
    }
    function velOf(b) { for (var i = 0; i < last.length; i++) if (last[i].b === b) return last[i]; return { x: 0, z: 0 }; }
    function track(dt, bs) {                                                                                   // how fast each reviewer is really going, for the lead
      var i, p, l, k = Math.min(1, dt * 8);
      for (i = 0; i < bs.length; i++) {
        p = bs[i].mesh.position; l = last[i]; if (!l || l.b !== bs[i]) { last[i] = { b: bs[i], px: p.x, pz: p.z, x: 0, z: 0 }; continue; }
        l.x += (clamp((p.x - l.px) / dt, -12, 12) - l.x) * k; l.z += (clamp((p.z - l.pz) / dt, -12, 12) - l.z) * k; l.px = p.x; l.pz = p.z;
      }
    }
    function splat(x, y, z, n, sp) {
      if (!bitGeo) bitGeo = new T.BoxGeometry(0.16, 0.16, 0.16);
      for (var i = 0; i < n && bits.length < 90; i++) {
        var m = new T.Mesh(bitGeo, ballMat), a = Math.random() * 6.283, s = sp * (0.4 + Math.random() * 0.8);
        m.position.set(x, y, z); m.scale.setScalar(0.5 + Math.random()); scene.add(m);
        bits.push({ m: m, vx: Math.cos(a) * s, vy: 1 + Math.random() * 3.6, vz: Math.sin(a) * s, t: 0.75, s: m.scale.x });
      }
    }
    // a hit: knocked back on his heels, a faceful of snow that he wears until he has stopped running. -> seconds to hold him still
    function smack(b, vx, vz) {
      var m = b.mesh, i; for (i = 0; i < hits.length; i++) if (hits[i].b === b) { hits[i].t = 0; return; }
      var g = grp(m, 0, 0, 0), l = Math.hypot(vx, vz) || 1;
      box(0.62, 0.5, 0.2, ballMat, 0.03, 2.36, 0.48, g); box(0.4, 0.34, 0.3, ballMat, -0.05, 2.42, 0.52, g); box(0.34, 0.2, 0.2, ballMat, 0.1, 1.9, 0.4, g); box(0.5, 0.24, 0.16, ballMat, -0.08, 1.55, 0.34, g);
      hits.push({ b: b, g: g, t: 0, vx: vx / l, vz: vz / l, fell: false });
      m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-vx, -vz);                                           // so the tilt is about his own heels, whichever way he faces
    }
    var KO = 0.95;
    function hitStep(h, dt, collide) {
      var m = h.b.mesh, u; h.t += dt; u = h.t / KO;
      if (u < 1) {                                                                                             // over backwards and up again
        m.rotation.x = -Math.sin(Math.min(1, u * 1.5) * Math.PI * (u < 0.667 ? 0.5 : 1)) * 0.75; if (u >= 0.667) m.rotation.x = -0.75 * (1 - (u - 0.667) / 0.333);
        m.position.y = Math.max(0, Math.sin(Math.min(1, u * 2) * Math.PI)) * 0.45;
        if (u < 0.45) { var nx = m.position.x + h.vx * 5 * dt, nz = m.position.z + h.vz * 5 * dt; if (!collide || !collide(nx, nz, 0.55)) { m.position.x = nx; m.position.z = nz; } }
        var l = m.userData; [l.la, l.ra].forEach(function (a, i) { if (a) a.rotation.x = -2.2 + Math.sin(h.t * 22 + i * 2) * 0.6; });
      } else if (!h.fell) { h.fell = true; m.rotation.x = 0; m.rotation.order = 'XYZ'; m.position.y = 0; }
      if (h.t > KO && !(h.b.flee > 0.4) || h.t > 9) { splat(m.position.x, 2.2, m.position.z, 5, 1.2); m.remove(h.g); return true; }   // it slides off when he stops running
      return false;
    }
    function ballStep(b, h, st) {                                                                              // -> true when it is spent
      var p = b.g.position, i, o, d, t = b.target, k;
      b.age += h; b.vy -= G * h;
      if (t && t.mesh.visible && b.age < 0.9) {                                                               // a small bend toward the man it was thrown at
        var dx = t.mesh.position.x - p.x, dz = t.mesh.position.z - p.z, l = Math.hypot(dx, dz), v = Math.hypot(b.vx, b.vz);
        if (l > 0.4 && (dx * b.vx + dz * b.vz) > 0) { k = Math.min(1, h * 7); b.vx += (dx / l * v - b.vx) * k; b.vz += (dz / l * v - b.vz) * k; }
      }
      p.x += b.vx * h; p.y += b.vy * h; p.z += b.vz * h;
      if (st.baddies && !st.endgame) for (i = 0; i < st.baddies.length; i++) {
        o = st.baddies[i]; if (!o.mesh.visible) continue;
        d = Math.hypot(p.x - o.mesh.position.x, p.z - o.mesh.position.z);
        if (d < 0.95 && p.y < 3.4 && p.y > 0) {
          splat(p.x, p.y, p.z, 12, 3); puffSfx(true);
          if (!(o.ko > 0) && !(o.flee > 0)) { smack(o, b.vx, b.vz); if (st.onHit) st.onHit(o, KO); }         // one already running just gets another down the neck
          return true;
        }
      }
      if (st.npcs && !st.endgame) for (i = 0; i < st.npcs.length; i++) { o = st.npcs[i]; if (Math.hypot(p.x - o.x, p.z - o.z) < 0.95 && p.y < 3.2) { splat(p.x, p.y, p.z, 10, 2.6); puffSfx(true); if (st.onNpc) st.onNpc(o); return true; } }
      if (p.y < 0.12 || b.age > 3 || (b.age > 0.05 && (st.solid ? st.solid(p.x, p.y, p.z) : st.collide && p.y < 6 && st.collide(p.x, p.z, 0.08, true)))) { splat(p.x, Math.max(0.15, p.y), p.z, 7, 2); puffSfx(true, 0.55); return true; }
      return false;
    }
    function update(dt, st) {
      try {
        st = st || {}; dt = clamp(+dt || 0, 0, 1); var i, n, h, j, b;
        if (st.baddies && dt > 0 && !st.endgame) track(dt, st.baddies);
        if (thr > 0) {                                                                                         // his right arm: over the top and through
          thr = Math.max(0, thr - dt); var u = 1 - thr / THROW, a = man0 || st.player; a = a && a.userData && a.userData.la;
          if (a && !st.endgame) a.rotation.x = u < 0.2 ? -2.9 : -2.9 + (u - 0.2) / 0.8 * 3.4;
        }
        for (i = balls.length - 1; i >= 0; i--) {
          b = balls[i]; n = Math.max(1, Math.ceil(dt / 0.02)); h = dt / n;
          for (j = 0; j < n; j++) if (ballStep(b, h, st)) { scene.remove(b.g); balls.splice(i, 1); break; }
        }
        for (i = balls.length - 1; i >= 0; i--) { balls[i].g.rotation.x += dt * 11; balls[i].g.rotation.z += dt * 7; }
        for (i = hits.length - 1; i >= 0; i--) if (hitStep(hits[i], dt, st.collide)) hits.splice(i, 1);
        for (i = bits.length - 1; i >= 0; i--) {
          b = bits[i]; b.t -= dt; if (b.t <= 0) { scene.remove(b.m); bits.splice(i, 1); continue; }
          b.vy -= 13 * dt; b.m.position.x += b.vx * dt; b.m.position.y = Math.max(0.05, b.m.position.y + b.vy * dt); b.m.position.z += b.vz * dt; b.m.scale.setScalar(b.s * Math.min(1, b.t * 3));
        }
        if (hat && st.run !== undefined) { var w = Math.sin(st.walk || 0) * 0.25 * st.run; hat.tip.rotation.z = -0.75 - w; hat.end.rotation.z = -0.75 + w * 1.4 + (st.air ? 0.5 : 0); }
        if (winter && st.player) try { winter.update(dt, { player: st.player, baddies: st.baddies || [], air: st.air, driving: !!st.driving, car: st.car, endgame: !!st.endgame }); } catch (e) {}
        if (st.endgame && !st.santa && bulbs && bulbs.visible) bulbs.visible = false;                         // the Editor came after all, and flattened what they hung on
      } catch (e) {}
    }

    var night = 0, skyT = 0, winter = null, SNOWE = new T.Color(0x8fa5dc);
    function sky(t, cam, dread, wantNight, st) {
      try {
        var dt = clamp(t - skyT, 0, 0.2); skyT = t; night += clamp((wantNight ? 1 : 0) - night, -dt, dt * 0.6);
        tmpC.copy(SNOW0).lerp(SNOW1, clamp(+dread || 0, 0, 1) * 0.85); uSnow.value.copy(tmpC).lerp(SNOWN, night); uGlow.value = 0.2 * (1 - clamp(+dread || 0, 0, 1)) * (1 - night);
        if (winter) { var fl = winter.sky(t, cam, { running: !!(st && st.running), endgame: !!(st && st.endgame), dread: +dread || 0 }); if (winter.nye) { uSnow.value.lerp(SNOWE, 0.75 * (1 - clamp(+dread || 0, 0, 1)) * (1 - night)).lerp(winter.light, fl * 0.45); uGlow.value = uGlow.value * 0.45 + fl * 0.28; } }
        if (flakes && cam) { var U = flakes.material.uniforms; U.uT.value = t; U.uC.value.set(cam.position.x, Math.max(17.5, cam.position.y), cam.position.z); U.uCol.value.setHex(0xffffff).lerp(tmpC, 0.35 * (1 - night)); U.uH.value = (api.height ? api.height() : 500); }
        var k = Math.floor(t * 2.4), i, on2;
        if (bulbs && k !== bulbTick) {
          bulbTick = k;
          for (i = 0; i < bulbCol.length; i++) { on2 = (i + k) % 3 ? 1 : 0.28; tmpC.copy(bulbCol[i]).multiplyScalar(on2); bulbs.setColorAt(i, tmpC); }
          if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
          for (i = 0; i < blink.length; i++) blink[i].m.material = (blink[i].k + k) % 3 ? blink[i].lit : blink[i].dim;
        }
      } catch (e) {}
    }

    // the lake (winter.js). ice(x, z): may he stand there; skate and skatePose: see that file
    function ice(x, z) { return !!winter && winter.ice(x, z); }
    function skate(dt, st) { try { return !!winter && winter.skate(dt, st); } catch (e) { return false; } }
    function skatePose(dt, st) { try { if (winter) winter.skatePose(dt, st); } catch (e) {} }

    var kit = { on: true, nye: false, newYear: false, frozen: function () { return !!winter; }, ice: ice, lift: function (p) { return winter && winter.nye ? winter.lift(p) : 0; }, skate: skate, skatePose: skatePose, dress: dress, palette: palette, arm: arm, reviewer: reviewer, npc: npc, decorate: decorate, throwBall: throwBall, pick: pick, update: update, sky: sky };
    return kit;
  };
})();
