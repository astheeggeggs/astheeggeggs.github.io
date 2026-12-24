/* shirts.js: the people of the usual town on New Year's Day, dressed for Vice-Chancellor City.
 *
 *   var S = NYShirts(THREE, ctx)      -> { steps, update(st), quality(q), off(), state() }       (the contract is .dev/newyear/TOWN.md)
 *
 * ctx.men lists the reviewers and the two townspeople, ctx.player is the author. They keep everything the game knows them by: the group, its place, its turn,
 * its size, the REVIEWER n label, and the limbs in userData that quest.js swings. Only what one sees is changed: the grey boxes are hidden, and one of the
 * level's own box people (people.js, on the page's three.js here) stands in the same place, in the same measurements, made of cloth, leather and glass.
 *
 * How: a person of people.js is one mesh with a joint number in every vertex and all the joints in one small texture, so he costs one draw, and one in the shadow,
 * where boxMan cost up to eighteen. His own acting walks him, by the distance the game has moved him, so that the feet stay where they are put. When the
 * game has a pose of its own to show (knocked over by the Warthog), the four limbs are read from userData instead: see raw().
 * The author is dressed only if he wears nothing he has earned: with a hat or a skin of hats.js on he is left alone. The green cap of MASTER QUEST stays on.
 * people.js is loaded from beside this file unless it is there already. Without it, or without WebGL 2, this throws and the town keeps its usual people. */
(function () {
'use strict';
var HERE = (document.currentScript && document.currentScript.src) || '';
window.NYShirts = function (T, ctx) {
  var R = ctx.renderer, BS = 1.8 / 2.84, PIV = [null, null, null, [-0.6, 1.85], [0.6, 1.85], [-0.22, 0.85], [0.22, 0.85]], NB = 14, TAU = Math.PI * 2;      // PIV, NB: the joints of people.js, in its order
  var N = null, cast = [], joints = null, fill = { value: new T.Vector3(0.40, 0.33, 0.32) }, FILL = fill.value.clone(), rimL = { value: new T.Vector3() }, rimR = { value: new T.Vector3() }, Q = 2, gone = false, env = null;
  var A = new T.Matrix4(), B = new T.Matrix4(), C = new T.Matrix4(), E = new T.Euler(), V = new T.Vector3(), eye = { matrixWorldInverse: null, projectionMatrix: { elements: [0, 0, 0, 0, 0, 1] } };
  if (!R.capabilities.isWebGL2) throw new Error('no WebGL 2, no texture arrays');

  function people() {
    if (window.NYPeople) return null;
    var src = HERE; if (!src) { var s = document.querySelector('script[src*="newyear/shirts"]'); src = s ? s.src : '/assets/js/newyear/shirts.js'; }
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.onload = ok; s.onerror = function () { no(new Error('people.js did not load')); };
      s.src = src.replace(/shirts(?=[^\/]*$)/, 'people'); document.head.appendChild(s);
    });
  }
  function warm() {                                                // the cloth is woven in twenty small steps
    if (!window.NYPeople) throw new Error('no people.js');
    N = N || window.NYPeople(T, {});
    return new Promise(function (ok, no) { (function go() { var t = performance.now(); try { while (N.warm()) if (performance.now() - t > 25) { setTimeout(go, 0); return; } ok(); } catch (e) { no(e); } })(); });
  }
  /* what glass, lacquer and lamp chrome see: the sky of this evening, once, in 64 pixels */
  function evening() {
    var c = document.createElement('canvas'), x, g, u; c.width = 64; c.height = 32; x = c.getContext('2d'); g = x.createLinearGradient(0, 0, 0, 32);
    [[0, '#221a4c'], [0.25, '#4a2f78'], [0.4, '#a04a8c'], [0.49, '#f0785a'], [0.52, '#4a2838'], [1, '#191420']].forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, 64, 32);
    u = (Math.atan2(ctx.sunAt[2], ctx.sunAt[0]) / TAU + 0.5) * 64; [-64, 0, 64].forEach(function (d) { g = x.createRadialGradient(u + d, 14, 0, u + d, 14, 13); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(1, 'rgba(255,150,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 16); });
    [[9, '#30e0e8'], [24, '#ff4a9a'], [41, '#ffc060'], [55, '#8a5aff']].forEach(function (n) { x.fillStyle = n[1]; x.fillRect(n[0], 15, 4, 1); });                       // the neon across the street
    env = new T.CanvasTexture(c); env.mapping = T.EquirectangularReflectionMapping; env.colorSpace = T.SRGBColorSpace;
  }
  function tailor(m) {                                             // the one material of the cast, taught three things about the town: its evening, its neon and its dread
    var was = m.onBeforeCompile; m.envMap = env; m.envMapIntensity = 0.8;
    m.onBeforeCompile = function (s, r) {
      was.call(m, s, r); s.uniforms.uNYfill = fill; s.uniforms.uNYl = rimL; s.uniforms.uNYr = rimR;
      s.fragmentShader = 'uniform vec3 uNYfill,uNYl,uNYr;\n' + s.fragmentShader.replace('vec3(.40,.33,.32)', 'uNYfill')
        /* neon along his edges, pink from the left of the picture and blue from the right, so that he stands out from the street at night */
        .replace('vec3 vv_=normalize(vViewPosition);', 'vec3 vv_=normalize(vViewPosition);{float e_=1.-saturate(dot(normal,vv_));e_*=(.35+.65*saturate(normal.y+.6));outgoingLight+=(uNYl*saturate(-normal.x*1.3)+uNYr*saturate(normal.x*1.3))*(diffuseColor.rgb*.7+.09)*e_;}');
    };
    m.customProgramCacheKey = function () { return 'nytown'; }; m.userData.nyPerson = true; m.needsUpdate = true;
  }
  function earned(m) { var y = false; m.traverse(function (k) { if (k.userData.questHat) y = true; }); return y; }                  // hats.js marks everything it hangs on him
  function put(kind, i, m) {
    var p = kind === 'hero' ? N.palmer() : kind === 'npc' ? N.npc(i) : N.reviewer(i), g = p.group, main = null, prox = null, hid = [], last = m.children.indexOf(m.userData.rl);
    g.children.slice().forEach(function (k) { if (k.name === 'person') main = k; else if (k.name === 'proxy') prox = k; else g.remove(k); });     // the loose joints are not needed in the scene: people.js reckons with them, not we
    if (!cast.length) {
      evening(); tailor(main.material); prox.material.colorWrite = prox.material.depthWrite = false;                                                    // the light copy throws the shadow and is not seen
      var u = { uniforms: {}, vertexShader: '', fragmentShader: '' }; prox.material.onBeforeCompile(u); joints = u.uniforms.uB.value;
    }
    main.layers.set(0); prox.layers.set(0); prox.receiveShadow = false; main.renderOrder = 0; [main, prox].forEach(function (k) { k.userData.nyPerson = true; });
    m.children.forEach(function (k, n) { if (k.isMesh && (n <= last || kind === 'npc') && k.visible) hid.push(k); });
    g.scale.setScalar(1 / BS);
    var a = { p: p, m: m, g: g, kind: kind, i: i, hid: hid, prox: prox, row: main.geometry.attributes.aK.getW(0), h: p.info.h, d: 0, v: 0, x: m.position.x, z: m.position.z, act: '', t0: 0, was: 0, chase: false, flee: 0, cool: 0, look: null, tris: p.info.tris, tag: null, b: null };
    if (kind === 'reviewer') { a.b = (ctx.baddies || []).filter(function (b) { return b.mesh === m; })[0] || null; m.children.forEach(function (k) { if (!a.tag && k.isSprite && k.position.y > 3 && k.position.y < 3.4 && k.scale.x > 2) a.tag = [k, k.position.y]; }); }
    cast.push(a); return a;
  }
  function on() {                                                  // all of them at once
    cast.forEach(function (a) { a.hid.forEach(function (k) { k.visible = false; }); a.m.add(a.g); a.m.updateMatrixWorld(true); if (a.tag) a.tag[0].position.y = a.tag[1] + ([0, 7].indexOf(a.i % 9) >= 0 ? 0.24 : 0.1); });   // room for hats
    if (R.compile && ctx.camera) R.compile(cast[0].g, ctx.camera, ctx.scene);
  }

  /* the game's own limbs, on the level's man */
  function raw(a, t) {
    var u = a.m.userData, L = [u.la, u.ra, u.ll, u.rl], fly = a.m.position.y > 0.34, k, s = BS * a.h, j, r;
    a.p.pose({ t: t, snap: true, speed: 0 }); A.makeScale(s, s, s);
    for (k = 0; k < 4; k++) {
      j = k + 3; r = L[k].rotation; var sd = k & 1 ? 1 : -1, arm = k < 2;
      E.set(r.x + (fly ? (arm ? -1.4 : 0) + 0.7 * Math.sin(t * (17 + k * 2)) : 0), r.y, r.z + sd * (arm ? (fly ? 0.7 : 1.15) : 0.2));
      B.makeRotationFromEuler(E).setPosition(PIV[j][0], PIV[j][1], 0); C.makeTranslation(-PIV[j][0], -PIV[j][1], 0); B.premultiply(A).multiply(C).toArray(joints.image.data, (a.row * NB + j) * 16);
    }
    joints.needsUpdate = true;
  }
  function act(a, n, t) { a.act = n; a.t0 = t; }
  var LONG = { notice: 0.8, flinch: 0.42, swat: 0.46 }, S = { t: 0, speed: 0, dist: 0, act: '', k: undefined, look: null }, LK = { x: 0, y: 2.3, z: 0 };
  function one(a, st, hero) {
    var m = a.m, t = st.t, dt = st.dt, dx = m.position.x - a.x, dz = m.position.z - a.z, d = Math.sqrt(dx * dx + dz * dz), near, b = a.b, kk; a.x = m.position.x; a.z = m.position.z;
    if (!m.visible) return;
    if (d > 2.5) d = 0; if (dt > 0) a.v += (Math.min(16, d / dt) - a.v) * Math.min(1, dt * 14); if (a.v < 0.05) a.v = 0;
    // from the town's units to the person's metres; backwards if that is how he goes
    kk = BS / m.scale.x; if (dx * Math.sin(m.rotation.y) + dz * Math.cos(m.rotation.y) < -0.001) d = -d; a.d += d * kk;
    if (Math.abs(m.rotation.x) > 0.02 || b && b.ko > 0) { a.g.position.y = 0; raw(a, t); a.act = ''; return; }
    S.t = t; S.k = undefined; S.look = null; near = hero && a !== hero ? Math.hypot(ctx.player.position.x - m.position.x, ctx.player.position.z - m.position.z) : 99;
    if (a.kind === 'hero') {
      if (m.userData.la.rotation.x < -2.39) { if (a.act !== 'jump') act(a, 'jump', t); S.k = Math.min(0.78, (t - a.t0) / 0.75); } else if (a.act) a.act = '';     // quest.js: both arms at -2.4 is a man in the air
    } else {
      if (b) {                                                     // he has seen you; you have rebutted him; he has caught you
        if (b.chase && !a.chase && t - a.was > 5) { act(a, 'notice', t); a.was = t; } if (b.flee > a.flee + 3) act(a, 'flinch', t); else if (b.cool > a.cool + 3) act(a, 'swat', t);                 // (and until he has, his head does not turn: under the Snake skin that would give him away)
        a.chase = b.chase; a.flee = b.flee; a.cool = b.cool;
      }
      if (a.act && t - a.t0 > LONG[a.act]) a.act = '';
      if (near < 13 && (!b || b.chase)) { LK.x = ctx.player.position.x; LK.z = ctx.player.position.z; S.look = LK; }
    }
    // the game bobs its people up and down in place of a walk; here the walk does it
    a.g.position.y = a.act === 'jump' ? 0 : -m.position.y / m.scale.y;
    S.speed = N.speedFor(a.v * kk); S.dist = a.d; S.act = a.act; a.p.pose(S);
  }
  function update(st) {
    if (gone || !cast.length) return; var hero = ctx.player, i, dr = Math.min(1, st.dread || 0), pic = !st.endgame && ctx.parts && ctx.parts.picture, k = (1 - 0.6 * dr) * (pic ? 2.3 : 1), n = pic ? 2.6 : 0.7;      // the picture turns the lights down; the people must still be seen at a glance
    fill.value.copy(FILL).multiplyScalar(k); rimL.value.set(n, n * 0.22 * (1 - dr), n * 0.62 * (1 - dr)); rimR.value.set(n * (0.16 + 0.8 * dr), n * 0.62 * (1 - 0.8 * dr), n * (1 - 0.85 * dr)); cast[0].g.children[0].material.envMapIntensity = 0.8 * (1 - 0.6 * dr);
    eye.matrixWorldInverse = st.camera.matrixWorldInverse; eye.projectionMatrix.elements[5] = st.camera.projectionMatrix.elements[5] * 1.45;          // people.js counts in metres, the town in boxes
    for (i = 0; i < cast.length; i++) { one(cast[i], st, hero); cast[i].p.lod(eye, Q < 1); }
  }
  var steps = [people, warm];
  (ctx.men || []).forEach(function (n) { steps.push(function () { put(n.kind, n.i, n.mesh); }); });
  steps.push(function () { if (ctx.player && ctx.player.userData.rl && !earned(ctx.player)) put('hero', 0, ctx.player); }, on);
  return {
    steps: steps, update: update, quality: function (q) { Q = q; },
    off: function () { gone = true; cast.forEach(function (a) { a.m.remove(a.g); a.hid.forEach(function (k) { k.visible = true; }); if (a.tag) a.tag[0].position.y = a.tag[1]; }); if (N) N.dispose(); if (env) env.dispose(); cast = []; },
    state: function () { return cast.map(function (a) { return { kind: a.kind, i: a.i, name: a.p.info.name, act: a.act, v: a.v, tris: a.tris, light: a.p.info.light }; }); }      // for the tests
  };
};
})();
