/* =============================================================================
   newyear/dress.js: the usual town dressed as Vice-Chancellor City. window.NYDress = function (T, ctx) -> part.

     part = { steps: [fn, ..], update(st), quality(0..2), off(),       as .dev/newyear/TOWN.md has it
              field: { value: texture }, fieldAt: Vector4,             the light of every lamp and tube on a plan of the town: rgb at ((x, z) - xy) * zw
              sky: { value: texture }, skyGLSL,                        the evening as a panorama (linear, half float); vec2 nySkyUv(vec3 dir)
              sheen: { value: 0..1 },                                  a cheap reflection of the sky in my own wet meshes; 0 as soon as there is a picture part, which has a real one
              show(),                                                  the old town steps aside and this one stands there: when every part is ready, or at the first update()
              palms: [[x, z, top, radius], ..], crown(id),             what stands in the sky's way: the palms, and how high a house and its sign reach
              materials()                                              those I put on a house while it stands between the camera and the man
              houses()                                                 [{ p, top }]: the eight, and how high each reaches

   Nothing solid is added, moved or taken away. Everything of the old town that I replace is only hidden, and what the Warthog can smash
   (lamps, benches, bushes, flowers) is dressed inside its own group, so that it flies with it. On the first frame of a year-round endgame the old
   town is put back whole. When the city has a boss of its own (st.fight) it stays, and ctx.parts.night turns it to night: more windows lit, stronger neon, another sky (baked with the first);
   nothing is cut open or thinned out for the camera then, because the camera is the man. Marks: userData.nyGlow on what glows (HDR colours), userData.nyWet = 0..1.5 on ground, paving, road and lake.
   userData.nyShade = 1: a mesh that is there for the shadow map only (it writes neither colour nor depth).
   ============================================================================= */
(function () {
  'use strict';
  window.NYDress = function (T, ctx) {
    var PI = Math.PI, scene = ctx.scene, mx = ctx.mx, MQ = mx(1) < 0, renderer = ctx.renderer, day = ctx.day, base = ctx.base || {};
    var SEED = 20270101; function rnd() { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; }
    function rr(a, b) { return a + (b - a) * rnd(); } function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    function hex(h, k) { var c = new T.Color(h); k = k === undefined ? 1 : k; return [c.r * k, c.g * k, c.b * k]; }
    var root = new T.Group(); root.name = 'nyDress';
    var hidden = [], undo = [], own = [], up = false, gone = false, qual = ctx.touch ? 0 : 2;          // own: everything with a dispose()
    function hide(o) { if (o && o.visible && hidden.indexOf(o) < 0) hidden.push(o); }          // they go together, in finish()
    function keep(o) { own.push(o); return o; }
    var uField = { value: null }, uFieldAt = { value: new T.Vector4(-64, -64, 1 / 128, 1 / 128) }, uPow = { value: 1 }, uNoise = { value: null }, uSky = { value: null }, uT = { value: 0 }, uDread = { value: 0 }, uNight = { value: 0 }, uWind = { value: new T.Vector4(0, 0, 1, 0) }, uDay = { value: null }, uDark = { value: null }, uFogC = { value: scene.fog.color }, uSheen = { value: 1 },
      uMan = { value: new T.Vector3() }, uCutR = { value: 3.1 }, uHills = { value: [0, 0, 0, 0].map(function () { return new T.Vector4(1e6, 0, 0, 0); }) }, tall = [];
    var sun0 = new T.Vector3(ctx.sunAt[0], 0, ctx.sunAt[2]).normalize();                 // where the sun went down
