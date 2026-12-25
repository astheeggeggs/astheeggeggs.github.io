/* =============================================================================
   newyear/night.js: Vice-Chancellor City at night, for the fight. window.NYNight = function (T, ctx) -> part. Loaded by newyear.js with the town's other parts, on New Year's Day only.

     part = { steps, update(st), quality(q), off(),       as .dev/newyear/TOWN.md has it; update() does nothing until st.fight
              fall(dread, dt) -> dread,                   once a frame while the fight is on, before the other parts are told: how red the town still is. It dies away while the night comes up
              k, boost, wind,                             0..1 night, 0..1 finale, the down-draught: dress.js reads these
              pic,                                        what picture.js lights the town with, see there
              city }                                      what the boss gets: the list is at the end of .dev/newyear/BOSS.md

   dress.js keeps the set and paints the sky, picture.js draws it, fireworks.js flies the finale. This file owns the hour (sky light, moon, fog, the town's own colours), the searchlights over the skyline,
   the lamps and the one searchlight that the boss moves, and the table of what stands where. Every call answers with the picture, without it and with any part missing.
   Without the picture (phones) the same light falls as soft discs on the ground. No lights are added to the scene: three.js would make every shader again.
   Nothing here blinks: lamps and moods slide, a flare rises in .06 s and there are never more than three a second.
   ============================================================================= */
(function () {
  'use strict';
  window.NYNight = function (T, ctx) {
    var PI = Math.PI, scene = ctx.scene, mx = ctx.mx, REDUCED = !!ctx.reduced, Q = ctx.touch ? 0 : 2, on = false, gone = false, k = 0, raw = 0, t = 0, boost = 0, boostTo = 0, from = null;
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function smooth(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
    function part(n) { return ctx.parts && ctx.parts[n] || null; }
    var V = new T.Vector3(), C = new T.Color(), own = []; function keep(o) { own.push(o); return o; }
    var glowSide = new T.Vector2(ctx.sunAt[0], ctx.sunAt[2]).normalize(), moon = new T.Vector3(mx(46), 34, -36).normalize();           // where the sun went down; where the moon stands (the same in dress.js)

    /* ------------------------------------------------------------ the hour. Three moods; what is in force slides from one to the next */
    // sky, ground: the hemisphere light (the ground's is the stronger: this city is lit from below). warm, cool: the light in the shade toward the glow and away from it. field: how strong lamps and neon fall. beam: the skyline's searchlights
    var MOOD = [null,
      { sky: [.30, .30, .92], ground: [.62, .22, .60], hemi: .82, moon: [.62, .74, 1.45], sun: .62, fog: [.070, .024, .098], near: 60, far: 300, warm: [1.35, .52, 1.00], cool: [.46, .56, 1.30], haze: .0040, field: 1.65, exp: .98, beam: 1, low: 0 },
      { sky: [.22, .25, .86], ground: [.46, .16, .50], hemi: .72, moon: [.50, .68, 1.50], sun: .50, fog: [.050, .020, .092], near: 55, far: 280, warm: [1.20, .46, 1.05], cool: [.40, .54, 1.35], haze: .0048, field: 1.55, exp: .98, beam: .6, low: 1 },
      { sky: [.36, .30, .84], ground: [.80, .34, .46], hemi: .88, moon: [.74, .74, 1.30], sun: .62, fog: [.092, .034, .088], near: 60, far: 300, warm: [1.50, .70, .78], cool: [.54, .52, 1.20], haze: .0042, field: 1.85, exp: 1.04, beam: 1.1, low: 0 }];
    var now = JSON.parse(JSON.stringify(MOOD[1])), mood = 1;
    function toward(a, b, e) { for (var n in b) if (typeof b[n] === 'number') a[n] += (b[n] - a[n]) * e; else for (var i = 0; i < 3; i++) a[n][i] += (b[n][i] - a[n][i]) * e; }
    var W = new T.Vector4(0, 0, 1, 0), windT = 0, PIC = { k: 0, lp: [], lc: [], ln: 0, sp: new T.Vector4(0, 30, 0, 0), st: new T.Vector4(0, 0, 0, 1), sc: new T.Vector3(), wd: W, warm: new T.Vector3(), cool: new T.Vector3(), glow: glowSide, haze: .004, field: 1, exp: 1 };
    for (var i0 = 0; i0 < 6; i0++) { PIC.lp.push(new T.Vector4(0, -99, 0, 1)); PIC.lc.push(new T.Vector3()); }
    function begin() {
      on = true; var h = ctx.hemi, s = ctx.sun, f = scene.fog;
      from = { bg: scene.background.clone(), fog: f.color.clone(), near: f.near, far: f.far, hs: h.color.clone(), hg: h.groundColor.clone(), hi: h.intensity, sc: s.color.clone(), si: s.intensity, at: ctx.sunAt.slice(), mats: ctx.fading.map(function (n) { return n.mat.color.clone(); }) };
      (ctx.men || []).forEach(function (n) { if (n.kind === 'npc') n.mesh.children.forEach(function (c) { if (c.isSprite) c.visible = false; }); });          // the badges of the two townspeople: nobody is going to talk to them now
      show(true);
    }
    function hour() {                                                        // what applyDread() in quest.js does on other days
      var h = ctx.hemi, s = ctx.sun, f = scene.fog, m = now, a = from, i, w = smooth((raw - .45) / .5);
      f.color.copy(a.fog).lerp(C.setRGB(m.fog[0], m.fog[1], m.fog[2]), k); scene.background.copy(f.color); f.near = a.near + (m.near - a.near) * k; f.far = a.far + (m.far - a.far) * k;
      h.color.copy(a.hs).lerp(C.setRGB(m.sky[0], m.sky[1], m.sky[2]), k); h.groundColor.copy(a.hg).lerp(C.setRGB(m.ground[0], m.ground[1], m.ground[2]), k); h.intensity = a.hi + (m.hemi * (1 + .16 * boost) - a.hi) * k;
      // the sun is out before the moon is up: the shadows change sides in the dark
      var up = raw > .5; i = up ? smooth((raw - .5) / .5) : 1 - smooth(raw / .5); if (up) { s.color.setRGB(m.moon[0], m.moon[1], m.moon[2]); s.intensity = m.sun * i; ctx.sunAt[0] = moon.x * 74; ctx.sunAt[1] = moon.y * 74; ctx.sunAt[2] = moon.z * 74; } else { s.color.copy(a.sc); s.intensity = a.si * i; }
      for (i = 0; i < ctx.fading.length; i++) { var n = ctx.fading[i]; if (a.mats[i]) n.mat.color.copy(a.mats[i]).lerp(n.from, k); }
      PIC.k = k; PIC.warm.set(m.warm[0], m.warm[1], m.warm[2]); PIC.cool.set(m.cool[0], m.cool[1], m.cool[2]); PIC.haze = m.haze; PIC.field = m.field * (1 + .22 * boost); PIC.exp = m.exp * (1 + .06 * boost); return w;
    }

    /* ------------------------------------------------------------ searchlights: leaning cones of light, all in one draw call. The instance matrix takes a unit cone (tip at y 1, a circle of radius 1 at y 0) to
       wherever it goes, whatever its lean. The first is the boss's: tip at his lamp, circle on the ground. The others stand behind the hills, tip down, and end in the haze */
    var N = 9, SKYB = [], cones = null, coneC = null, aim = null, AIM = new T.Vector3(), aimK = 0;
    function cone() {
      var n = 28, p = [], a, i, g = keep(new T.BufferGeometry()), ix = []; for (i = 0; i <= n; i++) { a = i / n * 2 * PI; p.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a)); } for (i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); coneC = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); coneC.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', coneC);
      var m = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 } },
        // y: 0 the circle, 1 the tip. The normal is that of the slanted side, so that the cone is thick in the middle and nothing at its outline
        vertexShader: 'attribute vec4 aC;varying vec3 vN,vP;varying float vY;varying vec4 vC;void main(){vC=aC;vY=position.y;mat4 M=modelMatrix*instanceMatrix;vec3 tip=(M*vec4(0.,1.,0.,1.)).xyz,o=(M*vec4(0.,0.,0.,1.)).xyz,X=M[0].xyz,Z=M[2].xyz,r=X*position.x+Z*position.z,tg=Z*position.x-X*position.z,rim=o+r;vP=mix(rim,tip+r*.012,position.y);vN=normalize(cross(tg,tip-rim));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(aC.w<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
        fragmentShader: 'uniform float uT;varying vec3 vN,vP;varying float vY;varying vec4 vC;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){vec3 V=normalize(cameraPosition-vP);float e=abs(dot(normalize(vN),V));e=smoothstep(.0,.9,e);e*=e;float s=abs(vC.w)-1.,near=smoothstep(1.5,9.,length(cameraPosition-vP));' +
          'float along=s<.5?mix(.34,1.,vY*vY*vY)*(.88+.12*sin(vP.x*.9+vP.y*.7+uT*1.3)*sin(vP.z*.8-uT*.9)):pow(vY,1.7)*1.15*smoothstep(0.,.25,vY);gl_FragColor=vec4(max(vC.rgb*e*along*near*(1.+(h(gl_FragCoord.xy)-.5)*.05),0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      cones = new T.InstancedMesh(g, m, N); cones.frustumCulled = false; cones.name = 'nyBeams'; cones.renderOrder = 4; cones.visible = false; cones.userData.nyMirror = true; cones.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(cones);
      // round the town at the foot of the skyline, more of them where he looks first (north)
      [[-1.10, 96], [-1.55, 104], [-2.05, 98], [.10, 102], [3.05, 100], [1.05, 108], [1.62, 112], [2.20, 106]].forEach(function (q, i) { SKYB.push({ x: Math.cos(q[0]) * q[1] * (mx(1)), z: Math.sin(q[0]) * q[1], a: i * 2.4, s: .10 + .035 * (i % 3), c: i % 3 === 1 ? [1, .62, .90] : i % 3 ? [.72, .86, 1] : [.90, .90, 1], d: new T.Vector3(0, 1, 0), i: i }); });
    }
    var MAT = new T.Matrix4(); function put(i, tx, ty, tz, bx, by, bz, r, R, G, B, w) { var e = MAT.elements; e[0] = r; e[1] = e[2] = 0; e[4] = tx - bx; e[5] = ty - by; e[6] = tz - bz; e[8] = e[9] = 0; e[10] = r; e[12] = bx; e[13] = by; e[14] = bz; e[3] = e[7] = e[11] = 0; e[15] = 1; cones.setMatrixAt(i, MAT); coneC.setXYZW(i, R, G, B, w); }
    function sweep(dt) {
      var want = aim ? 1 : 0, i, b, D = V; aimK += clamp(want - aimK, -dt * .7, dt * .9); if (aim) { if (aim.isVector3) AIM.copy(aim); else if (aim.getWorldPosition) aim.getWorldPosition(AIM); }
      for (i = 0; i < SKYB.length; i++) {
        b = SKYB[i]; var tt = t * b.s * (REDUCED ? .5 : 1) + b.a, tilt = .52 - .20 * now.low + .26 * Math.sin(tt * 1.7), az = Math.atan2(-b.z, -b.x) + 1.15 * Math.sin(tt) + .5 * boost * (i % 2 ? 1 : -1), h = Math.cos(az) * Math.sin(tilt), z = Math.sin(az) * Math.sin(tilt);
        D.set(h, Math.cos(tilt), z); var L = 170, wide = 7.5, hold = 1; if (aimK > 0 && i < 4) { var ax = AIM.x - b.x, ay = AIM.y - 1, az2 = AIM.z - b.z, l = Math.hypot(ax, ay, az2) || 1, e = smooth(aimK); D.set(D.x + (ax / l - D.x) * e, D.y + (ay / l - D.y) * e, D.z + (az2 / l - D.z) * e).normalize(); L += (l * 1.35 - L) * e; wide += (6 - wide) * e; hold = 1 - .55 * e; } else hold = 1 - .6 * aimK;      // four of them hold him, and are not much more than a glow by then; the others step back
        b.d.lerp(D, 1 - Math.exp(-dt * 3)).normalize(); var g = .17 * hold * now.beam * k * (1 + .5 * boost) * (Q ? 1 : .8) * (city.plain ? .32 : 1);
        put(i + 1, b.x, 1, b.z, b.x + b.d.x * L, 1 + b.d.y * L, b.z + b.d.z * L, wide, b.c[0] * g, b.c[1] * g, b.c[2] * g, k > 0 ? 2 : 0);
      }
    }

    /* ------------------------------------------------------------ the boss's searchlight and lamps */
    var beam = null, beamK = 0, bF = new T.Vector3(0, 20, 0), bT = new T.Vector3(), LAMPS = [], FLARES = [], lastFlare = [-9, -9, -9], live = [];
    function rgb(h, o) { C.set(h === undefined ? 0xffffff : h); o.r0 = C.r; o.g0 = C.g; o.b0 = C.b; }
    function Beam() {
      if (beam) beam.dead = true; var b = { from: new T.Vector3(0, 20, 0), to: new T.Vector3(), r: 4, k: 1, dead: false, hex: function (h) { rgb(h, b); return b; }, off: function () { b.dead = true; } }; b.hex(0xe6f0ff); beam = b; return b;
    }
    function shine(dt) {
      var b = beam, want = b && !b.dead ? b.k : 0; beamK += (want - beamK) * (1 - Math.exp(-dt * 9)); if (b && b.dead && beamK < .01) { beam = b = null; beamK = 0; }
      if (!b || beamK <= .004) { PIC.sp.w = 0; put(0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0); return; }
      if (!b.dead) { bF.copy(b.from); bT.copy(b.to); PIC.st.w = Math.max(.2, b.r); } PIC.sp.set(bF.x, Math.max(1, bF.y), bF.z, 1); PIC.st.x = bT.x; PIC.st.y = 0; PIC.st.z = bT.z; PIC.sc.set(b.r0, b.g0, b.b0).multiplyScalar(4.6 * beamK);
      var g = beamK * (city.plain ? .13 : .42); put(0, bF.x, bF.y, bF.z, bT.x, .05, bT.z, PIC.st.w, b.r0 * g, b.g0 * g, b.b0 * g, 1);      // (without the picture light is added to finished colours: a third of it is as bright)
    }
    function Lamp(x, y, z, hex, a, r) { var l = { x: x, y: y, z: z, k: a === undefined ? 1 : a, r: r || 12, e: 0, hex: function (h) { rgb(h, l); return l; }, off: function () { l.dead = true; } }; l.hex(hex); LAMPS.push(l); if (LAMPS.length > 40) LAMPS.shift(); return l; }
    function flare(x, y, z, hex, a, secs) {
      var l; if (t - lastFlare[0] < 1) { l = FLARES[FLARES.length - 1]; if (l) { l.x = x; l.y = y; l.z = z; l.top = Math.max(l.top, (a || 4) * (REDUCED ? .35 : .65)); l.r = Math.max(l.r, 9 + 3 * Math.sqrt(a || 4)); } return; }         // a fourth within the second joins the last one
      lastFlare.shift(); lastFlare.push(t); l = Lamp(x, y, z, hex, 0, 9 + 3.4 * Math.sqrt(a || 4)); l.top = (a || 4) * (REDUCED ? .35 : .65); l.t0 = t; l.secs = secs || .7; FLARES.push(l); if (FLARES.length > 6) FLARES.shift().dead = true;
    }
    function lamps(dt, cam) {
      var i, l, n = Q > 1 ? 6 : 3, e = 1 - Math.exp(-dt * 22);
      for (i = FLARES.length - 1; i >= 0; i--) { l = FLARES[i]; var a = (t - l.t0) / l.secs; l.k = l.top * smooth(a * l.secs / .06) * Math.pow(Math.max(0, 1 - a), 1.6); if (a >= 1) { l.dead = true; FLARES.splice(i, 1); } }
      live.length = 0; for (i = LAMPS.length - 1; i >= 0; i--) { l = LAMPS[i]; l.e += ((l.dead ? 0 : l.k) - l.e) * e; if (l.dead && l.e < .02) { LAMPS.splice(i, 1); continue; } if (l.e <= .01) continue; var d = Math.hypot(l.x - cam.x, l.z - cam.z); l.w = l.e * l.r / (12 + d); live.push(l); }
      if (live.length > n) live.sort(function (a, b) { return b.w - a.w; }); PIC.ln = Math.min(n, live.length); for (i = 0; i < PIC.ln; i++) { l = live[i]; PIC.lp[i].set(l.x, l.y, l.z, l.r); PIC.lc[i].set(l.r0, l.g0, l.b0).multiplyScalar(l.e * 1.5); }
    }
    // without the picture: the same light as soft discs on the ground
    var discs = null; function disc() {
      var g = keep(new T.PlaneGeometry(2, 2)); g.rotateX(-PI / 2); var c = new T.InstancedBufferAttribute(new Float32Array(7 * 4), 4); c.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', c);
      discs = new T.InstancedMesh(g, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 aC;varying vec4 vC;varying vec2 vU;void main(){vC=aC;vU=position.xz;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 vC;varying vec2 vU;void main(){float r=length(vU);if(r>1.)discard;float a=vC.w>.5?smoothstep(1.,.92,r)*(.7+.3*smoothstep(.5,.95,r)):(1.-r*r)*(1.-r*r)/(1.+6.*r*r);gl_FragColor=vec4(vC.rgb*a,1.);\n#include <colorspace_fragment>\n}' })), 7); discs.frustumCulled = false; discs.renderOrder = 3; discs.visible = false; discs.name = 'nyDiscs'; discs.userData.nyMirror = false; discs.c = c; scene.add(discs);
    }
    function onGround() {
      var i, n = 0, e = MAT.elements; if (!(discs.visible = on && city.plain)) return; function lay(x, z, r, R, G, B, w) { MAT.identity(); e[0] = e[10] = r; e[12] = x; e[13] = .11 + n * .004; e[14] = z; discs.setMatrixAt(n, MAT); discs.c.setXYZW(n++, R, G, B, w); }
      if (PIC.sp.w) lay(PIC.st.x, PIC.st.z, PIC.st.w, PIC.sc.x * .034, PIC.sc.y * .034, PIC.sc.z * .034, 1); for (i = 0; i < PIC.ln; i++) { var p = PIC.lp[i], c = PIC.lc[i], q = .045 * 7 / (p.y * p.y * .5 + 5); lay(p.x, p.z, Math.min(p.w * .62, 14), c.x * q, c.y * q, c.z * q, 0); }
      discs.count = n; discs.instanceMatrix.needsUpdate = discs.c.needsUpdate = true;
    }

    /* ------------------------------------------------------------ halos: headlights, the lamp under the helicopter */
    var haloT = null, HALO = []; function haloTex() { var c = document.createElement('canvas'), g, r; c.width = c.height = 64; g = c.getContext('2d'); r = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.06, .85], [.14, .42], [.3, .15], [.6, .035], [1, 0]].forEach(function (s) { r.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); }); g.fillStyle = r; g.fillRect(0, 0, 64, 64); haloT = keep(new T.CanvasTexture(c)); haloT.colorSpace = T.NoColorSpace; }
    function glare(x, y, z, hex, size) {
      if (!haloT) haloTex(); var m = new T.SpriteMaterial({ map: haloT, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), s = new T.Sprite(m), h = { pos: s.position, size: size || 2, k: 1, hex: function (c) { rgb(c, h); return h; }, off: function () { h.dead = true; } }; h.hex(hex); h.s = s; s.position.set(x, y, z); s.name = 'nyHalo'; s.renderOrder = 6; scene.add(s); HALO.push(h); return h;
    }
    function halos() { for (var i = HALO.length - 1; i >= 0; i--) { var h = HALO[i]; if (h.dead) { scene.remove(h.s); h.s.material.dispose(); HALO.splice(i, 1); continue; } h.s.visible = on && h.k > .01; h.s.scale.setScalar(h.size); h.s.material.color.setRGB(h.r0 * h.k * 2.2, h.g0 * h.k * 2.2, h.b0 * h.k * 2.2); } }

    /* ------------------------------------------------------------ the rocket home (boss.js, start({ launch: true })) carries a real light, and a light that joins the scene has every shader made again: a stop of seconds, in the last scene.
       It gets a host whose lights are these lamps */
    function hostFor(api) {
      var a = Object.create(api), kit = {}, n; for (n in api.THREE) kit[n] = api.THREE[n]; kit.PointLight = function (color, power, reach) { var o = new T.Object3D(), l = null; o.color = new T.Color(color); o.intensity = power; o.distance = reach || 20; o.dispose = function () { o.dead = true; }; WICKS.push({ o: o, step: function () { var top = o; while (top.parent) top = top.parent; var lit = top === scene && !o.dead; if (lit && !l) l = Lamp(0, 0, 0, color, 0, o.distance); if (!l) return !o.dead; o.getWorldPosition(V); l.x = V.x; l.y = V.y; l.z = V.z; l.k = o.intensity; if (!lit) { l.off(); return false; } return true; } }); return o; }; a.THREE = kit; return a;
    }
    var WICKS = [];

    /* ------------------------------------------------------------ what the boss is given */
    var MATS = {}, places = ctx.places || [], palms = null;
    function houses() { var d = part('dress'), H = d && d.houses ? d.houses() : []; return places.map(function (p) { var top = p.h * 1.3; H.forEach(function (h) { if (h.p === p) top = h.top; }); return { id: p.id, x: p.x, z: p.z, w: p.w, d: p.d, yaw: p.yaw, top: top }; }); }
    function trees() { if (!palms) { var d = part('dress'); palms = d && d.palms ? d.palms.map(function (p) { return [p[4] === undefined ? p[0] : p[4], p[5] === undefined ? p[1] : p[5], p[2], p[3]]; }) : []; } return palms; }
    function loop() { var o = [], a, r = 3.2, i; [[40, 10, 0], [-40, 10, 1], [-40, -10, 2], [40, -10, 3]].forEach(function (c) { for (i = 0; i <= 5; i++) { a = PI / 2 * (c[2] + 0) + PI / 2 * i / 5; o.push([c[0] - Math.sign(c[0]) * r + Math.cos(a) * r, c[1] - Math.sign(c[1]) * r + Math.sin(a) * r]); } }); return o; }
    var city = {
      mx: mx, half: 52, lake: { x: 0, z: 40, r: 9, y: .05 }, loop: loop(), night: 0, quality: Q, plain: true,
      get houses() { return houses(); }, get palms() { return trees(); },
      roof: function (x, z) {
        var best = 0, i, H = houses(), P = trees(); H.forEach(function (p) { var c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z; if (Math.abs(dx * c - dz * s) < p.w / 2 + .6 && Math.abs(dx * s + dz * c) < p.d / 2 + 1.2) best = Math.max(best, p.top); }); for (i = 0; i < P.length; i++) if (Math.hypot(x - P[i][0], z - P[i][1]) < P[i][3]) best = Math.max(best, P[i][2]);
        if (Math.abs(x) < 6 && Math.abs(z + 14.2) < .6) best = Math.max(best, 7); (ctx.colliders || []).forEach(function (c) { if (c.prop && c.prop.kind === 'lamp' && Math.hypot(x - c.x, z - c.z) < .9) best = Math.max(best, 4.7); }); return best;
      },
      clear: function (x, z, r) { return !ctx.collide(x, z, r || .5); },
      paint: function (hex, o) {
        o = o || {}; var n = 'p' + new T.Color(hex).getHexString() + '|' + (o.gloss || 0) + '|' + (o.glow || 0) + '|' + (o.person ? 1 : 0), m = MATS[n]; if (m) return m;
        m = MATS[n] = keep(new T.MeshLambertMaterial({ color: hex })); if (o.glow) { m.emissive.set(hex); m.emissiveIntensity = o.glow * .6; } if (o.gloss !== undefined) m.userData.nyGloss = o.gloss; if (o.person) m.userData.nyPerson = true; return m;
      },
      glow: function (hex, a) { var n = 'g' + new T.Color(hex).getHexString() + '|' + (a || 2), m = MATS[n]; if (m) return m; m = MATS[n] = keep(new T.MeshBasicMaterial({ color: hex, fog: false })); m.color.multiplyScalar(a || 2); m.userData.nyGlow = true; return m; },
      adopt: function (o) { var p = part('picture'); try { if (p && p.adopt) return p.adopt(o); ctx.renderer.compile(o, ctx.camera, scene); } catch (e) {} return Promise.resolve(); },
      lamp: Lamp, flare: flare, beam: Beam, glare: glare,
      phase: function (n) { mood = clamp(n | 0, 1, 3); }, aim: function (o) { aim = o || null; },
      wind: function (x, z, r, a) { W.x = x; W.y = z; W.z = Math.max(1, r); W.w += (clamp(a, 0, 1) - W.w) * .25; windT = .12; },
      rocket: function (x, z, kind) { var f = part('fireworks'); try { if (f && f.from) f.from(x, z, kind); } catch (e) {} },
      finale: function (yes) { var f = part('fireworks'); boostTo = yes === false ? 0 : 1; try { if (f && f.show) f.show(yes !== false); } catch (e) {} },
      year: function (s) { var f = part('fireworks'); try { if (f && f.year) f.year(s); } catch (e) {} },
      cut: function () { var p = part('picture'); if (p && p.cut) p.cut(); },
      host: hostFor, reset: clear
    };
    // between two tries: whatever the last boss left burning is out
    function clear() { LAMPS.length = FLARES.length = 0; HALO.forEach(function (h) { h.dead = true; }); if (beam) beam.dead = true; aim = null; mood = 1; W.w = 0; city.finale(false); }
    function show(yes) { if (cones) cones.visible = yes; }

    var self = {
      steps: [cone, disc, haloTex, function () { sweep(.01); shine(.01); if (ctx.parts && !ctx.parts.picture) ctx.renderer.compile(scene, ctx.camera); }],
      k: 0, boost: 0, wind: W, pic: PIC, city: city,
      fall: function (dread, dt) {
        if (gone) return dread; if (!on) begin(); dt = Math.min(.1, dt || 0); if (raw < 1) raw = Math.min(1, raw + dt / 2.5); k = self.k = city.night = smooth(raw); return dread * (1 - smooth(raw * 1.6));
      },
      update: function (st) {
        if (gone || !st.fight || !on || !cones) return; var dt = Math.min(.1, st.dt || 0); t += dt; cones.material.uniforms.uT.value = t; var p = part('picture'); city.plain = !(p && p.on && p.on());
        toward(now, MOOD[mood], 1 - Math.exp(-dt * 1.7)); boost += (boostTo - boost) * (1 - Math.exp(-dt * 1.1)); self.boost = boost; if ((windT -= dt) < 0) W.w *= Math.exp(-dt * 4);
        for (var i = WICKS.length - 1; i >= 0; i--) if (!WICKS[i].step()) WICKS.splice(i, 1);
        hour(); sweep(dt); shine(dt); lamps(dt, st.camera.position); onGround(); halos(); cones.instanceMatrix.needsUpdate = true; coneC.needsUpdate = true;
      },
      quality: function (q) { Q = city.quality = clamp(q | 0, 0, 2); },
      off: function () { gone = true; clear(); HALO.forEach(function (h) { scene.remove(h.s); }); [cones, discs].forEach(function (m) { if (m) scene.remove(m); }); own.forEach(function (o) { try { o.dispose(); } catch (e) {} }); own = []; self.k = 0; PIC.k = PIC.ln = 0; PIC.sp.w = 0; },
      _: { mood: MOOD, now: now, lamps: LAMPS, state: function () { return { k: k, boost: boost, mood: mood, lamps: PIC.ln, beam: beamK }; } }
    };
    return self;
  };
})();
