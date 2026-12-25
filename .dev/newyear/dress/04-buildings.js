
    /* ------------------------------------------------------------ materials */
    var mWall, mStone, mGlass, mTube, mLet, PARTS = [];                                  // PARTS: the eight buildings { p, g, meshes, tube, let, at }
    function materials() {
      mWall = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNyUv*.14),b_=texture2D(nyNoise,vec2(vNyUv.x*.28,vNyUv.y*.022));float low_=smoothstep(1.7,.1,vNy.y)*(.30+.4*a_.g);diffuseColor.rgb*=(.82+.34*a_.r)*(1.-.22*smoothstep(.45,.75,b_.g)*smoothstep(.35,.6,a_.r))*(1.-.7*low_);');
      mStone = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.21+vNy.y*.13);diffuseColor.rgb*=.80+.38*a_.r;');
      mTube = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
      mTube.onBeforeCompile = function (s) { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CUTV).replace('#include <project_vertex>', '#include <project_vertex>' + CUTV2); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CUTF).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nnyCut();'); };
      mTube.customProgramCacheKey = function () { return 'nydt' + (this.defines && this.defines.NYCUT ? 'c' : ''); };
      mLet = keep(new T.MeshBasicMaterial({ vertexColors: true, map: atlas.tex, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false, fog: false }));
      mLet.onBeforeCompile = function (s) { mTube.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat m_=max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b));gl_FragColor=vec4(outgoingLight,vMapUv.y<' + BV.toFixed(3) + '?1.:vMapUv.x<.0078&&vMapUv.y>.9922?0.:smoothstep(.25,.7,m_)*.92);'); };
      mLet.customProgramCacheKey = function () { return 'nydl' + (this.defines && this.defines.NYCUT ? 'c' : ''); };
      // windows: a ray-cast room behind each pane, a party in the shops, the evening in the glass
      mGlass = keep(new T.ShaderMaterial({ fog: true, uniforms: Object.assign({ nySky: uSky, nyNoise: uNoise, uDread: uDread, uNight: uNight, uT: uT, uMan: uMan, uCutR: uCutR }, T.UniformsUtils.clone(T.UniformsLib.fog)),
        vertexShader: CUTV + '#include <fog_pars_vertex>\nattribute vec4 aRoom;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;void main(){vR=aRoom;vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n' + CUTV2 + '}',
        fragmentShader: NOISE + SKYFN + CUTF + '#include <fog_pars_fragment>\nuniform sampler2D nySky,nyNoise;uniform float uDread,uNight,uT;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;\n' + GLASS }));
    }
    function cutOf(m) {
      var c; if (m.userData.lit) c = lit.apply(null, m.userData.lit); else if (m.isShaderMaterial) c = keep(new T.ShaderMaterial({ fog: m.fog, uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }));
      else { c = keep(m.clone()); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
      c.defines = Object.assign({}, c.defines, { NYCUT: 1 }); if (m.userData.lit) c.color = m.color; return c;
    }

    /* ------------------------------------------------------------ the light field: every lamp and tube registers here, in the world's own coordinates */
    var lights = [], HERE = null; function light(x, y, z, c, k) { var g = (c[0] * .3 + c[1] * .5 + c[2] * .2) * .38 + .04; c = [c[0] * .62 + g, c[1] * .62 + g, c[2] * .62 + g]; if (HERE) { var a = ctx.placeAt(HERE, x, z); x = a.x; z = a.z; } lights.push([x, y, z, c, k]); }
    function buildField() {
      var W = 192, S = 128, acc = new Float32Array(W * W * 3), d = new Uint16Array(W * W * 4), h = T.DataUtils.toHalfFloat, i, k;
      lights.forEach(function (l) { var R = 15, x0 = Math.max(0, Math.floor((l[0] - R + 64) / S * W)), x1 = Math.min(W - 1, Math.ceil((l[0] + R + 64) / S * W)), z0 = Math.max(0, Math.floor((l[2] - R + 64) / S * W)), z1 = Math.min(W - 1, Math.ceil((l[2] + R + 64) / S * W)), y = Math.max(1.3, l[1]); for (var j = z0; j <= z1; j++) for (var i = x0; i <= x1; i++) { var dx = (i + .5) / W * S - 64 - l[0], dz = (j + .5) / W * S - 64 - l[2], r2 = dx * dx + dz * dz, e = l[4] * 2.9 * y / Math.pow(r2 + y * y, 1.5) * Math.max(0, 1 - r2 / (R * R)), o = (j * W + i) * 3; acc[o] += l[3][0] * e; acc[o + 1] += l[3][1] * e; acc[o + 2] += l[3][2] * e; } });
      for (i = 0; i < W * W; i++) { for (k = 0; k < 3; k++) d[i * 4 + k] = h(Math.min(acc[i * 3 + k], 12)); d[i * 4 + 3] = h(1); }
      var t = keep(new T.DataTexture(d, W, W, T.RGBAFormat, T.HalfFloatType)); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; uField.value = t;
    }

    /* ------------------------------------------------------------ the eight buildings. The plan is the old footprint with its corners turned; the door stays where it is
       r corner radii [left, right], n upper floors, nm / nt / nb neon of name frame, trim, base; py a stepped pylon { x, w, top }; sign the name { cell, x, y, h (letter) } */
    var LOOK = {
      warwick: { wall: 0xe07a63, trim: 0xf6e7cf, base: 0xc8604e, r: [2.0, 2.0], n: 0, nt: 'pink', cap: 'cyan', py: { x: .25, w: 5.6, top: 7.1, c: 0xf6e7cf, n: 'pink' }, name: { c: 'warwick', x: .25, y: 6.05, h: .84 }, tag: { c: 'tWarwick', x: 0, h: .5 }, icons: [['cup', -3.5, 6.05, 1.25]], stripes: 3 },
      stats: { wall: 0xf3dcae, trim: 0xfff2d8, base: 0xc48f70, r: [.4, .4], n: 0, nt: 'amber', cap: 'amber', zig: [[8.6, 6.9], [6.6, 7.8], [3.4, 8.6]], name: { c: 'stats', x: 0, y: 7.0, h: 1.12 }, board: { c: 'mStats', w: 6.6, h: 1.35, d: 1.15 }, icons: [['bell', 0, 8.35, .95]], fins: 'amber' },
      boston: { wall: 0x8fa9cf, trim: 0xf4f1ea, base: 0x4a5f8c, r: [.4, 2.6], n: 2, nt: 'cyan', cap: 'cyan', brow: .45, py: { x: -4.1, w: 2.5, top: 12.6, c: 0xf4f1ea, n: 'cyan' }, blade: { c: 'boston', x: -4.1, y: 8.55, h: 6.9 }, tag: { c: 'tBoston', x: 2.6, h: .56 }, tank: 1 },
      bdi: { wall: 0x7fd0cb, trim: 0xf7efe0, base: 0x2f7f86, r: [2.2, .4], n: 1, nt: 'pink', cap: 'cyan', name: { c: 'bdi', x: .4, y: 8.05, h: 1.1 }, board: { c: 'mBdi', w: 7.4, h: 1.4, d: 1.15 }, tagUp: { c: 'tBdi', x: 0, y: 6.15, h: .6 }, py: { x: 5.0, w: 1.5, top: 10.0, c: 0xf7efe0, n: 'pink' }, noFront: 1 },
      brava: { wall: 0xb79af0, trim: 0xfbeef6, base: 0x6b4fb0, r: [2.4, 2.4], n: 1, nt: 'violet', cap: 'pink', brow: .5, py: { x: 0, w: 2.7, top: 9.9, c: 0xfbeef6, n: 'pink' }, blade: { c: 'helix', x: 0, y: 6.0, h: 2.9, bare: 1 }, name: { c: 'brava', x: 0, y: 8.55, h: 1.2 }, tag: { c: 'tBrava', x: 0, h: .52 } },
      library: { wall: 0xf3c3a4, trim: 0xfff0dc, base: 0xc98a72, r: [.4, .4], n: 1, nt: 'amber', cap: 'amber', zig: [[8.4, 7.9], [5.4, 9.0], [2.4, 9.8]], name: { c: 'library', x: 0, y: 7.85, h: 1.1 }, tag: { c: 'tLibrary', x: 0, h: .52 }, fins: 'amber' },
      server: { wall: 0x3c4a78, trim: 0x8fa3d8, base: 0x232a4a, r: [.4, .4], n: 0, nt: 'green', cap: 'cyan', club: 1, rack: 1, zig: [[6.6, 7.4]], name: { c: 'server', x: 0, y: 7.1, h: 1.0 }, tag: { c: 'tServer', x: 0, h: .62 } },
      post: { wall: 0xf08d7c, trim: 0xfff0e0, base: 0xc25a50, r: [2.0, .4], n: 0, nt: 'cyan', cap: 'pink', py: { x: .6, w: 5.0, top: 7.0, c: 0xfff0e0, n: 'cyan' }, name: { c: 'post', x: 1.3, y: 6.0, h: 1.05 }, icons: [['mail', -1.55, 6.0, 1.05]], tag: { c: 'tPost', x: 0, h: .5 }, stripes: 3 }
    };
    function putGlow(L, G) { // glow quads (white times colour) into the letters mesh: they need a white texel
      var w = CELL.white, b = L.p.length / 3, i; for (i = 0; i < G.p.length / 3; i++) L.vert(G.p.slice(i * 3, i * 3 + 3), G.n.slice(i * 3, i * 3 + 3), G.c.slice(i * 3, i * 3 + 3), w); G.x.forEach(function (k) { L.x.push(b + k); });
    }
    function sign(cell, x, y, z, h, col, k, bare) {                                      // a dark board, a tube round it, the name in glass. h: height of the whole cell
      var w = h * cell.a, c = nrgb(col), hot = [c[0] * 2.6 + .1, c[1] * 2.6 + .1, c[2] * 2.6 + .1], W = w + .1, H = h * (bare ? 1 : .86), t = .05;
      if (!bare) { wall.box(x, y - H / 2 - .08, z, W + .16, H + .16, .26, hex(0x17101f)); z += .16;
        [[0, H / 2], [0, -H / 2]].forEach(function (q) { tubes.box(x + q[0], y + q[1] - t / 2, z, W, t, t, hot); }); [-1, 1].forEach(function (s) { tubes.box(x + s * W / 2, y - H / 2, z, t, H, t, hot); }); }
      panel(letters, cell, x, y, z + .05, 0, h, k || 1.9); light(x, Math.min(y, 5), z + 1.8, c, .8); return z;
    }
    function raise(p) {
      var o = LOOK[p.id] || LOOK.warwick, w = p.w, d = p.d, H = p.h, Z = d / 2, G = 4.12, B0 = .3, i, j, s, q; HERE = p;
      wall = new Geo(); trimG = wall; glass = new Geo(); glow = new Geo(); tubes = new Geo(); letters = new Geo();
      var P = new Path(0, Z, 0, w, d, o.r, 1), S = P.S, front = P.seg('front'), cl = P.seg('cl'), cr = P.seg('cr'), FA = cl.s, FB = cr.s + cr.L, mid = front.s + (w / 2 - o.r[0]), col = hex(o.wall), trim = hex(o.trim), bc = hex(o.base), fr = hex(0xe8e0d2, .9), dk = hex(0x2a2228), n = o.n, F = n ? (H - .1 - G) / n : 0;
      function band(y0, y1, list, sill, head, type, fr2, mull, wc) { P.slab(wall, 0, S, y0, sill, -.36, 0, wc, 'ft'); P.slab(wall, 0, S, head, y1, -.36, 0, wc, 'fb'); var s = 0; list.forEach(function (v) { P.slab(wall, s, v[0], sill, head, -.36, 0, wc, 'fe'); P.window(v[0], v[1], sill, head, v[2] === undefined ? type : v[2], fr2, mull(v)); s = v[1]; }); P.slab(wall, s, S, sill, head, -.36, 0, wc, 'fe'); }
      // the ground floor: shop windows either side of the door, round the corners, a few at the sides
      var shop = [], st = o.club ? 2 : 1; P.segs.forEach(function (g) {
        if (g.tag === 'front') [[g.s + .16, mid - 1.42], [mid + 1.42, g.s + g.L - .16]].forEach(function (r) { var L = r[1] - r[0], k = Math.max(1, Math.round(L / 3)); if (L > .9) for (var i = 0; i < k; i++) shop.push([r[0] + L * i / k + (i ? .1 : 0), r[0] + L * (i + 1) / k - (i < k - 1 ? .1 : 0), st]); });
        else if (g.arc && g.R > 1.2) shop.push([g.s + .1, g.s + g.L - .1, st]); else if (g.tag === 'back') [1.35, g.L - 1.35].forEach(function (c) { shop.push([g.s + c - .8, g.s + c + .8, 0]); }); else if (!g.arc) { var k = Math.max(1, Math.round(g.L / 3.4)); for (var j = 0; j < k; j++) { var c = g.s + g.L * (j + .5) / k; shop.push([c - .8, c + .8, st]); } }
      });
      band(B0, G, shop, B0 + .42, G - .72, 1, dk, function (v) { return Math.max(1, Math.round((v[1] - v[0]) / 1.4)); }, bc); P.slab(wall, 0, S, 0, B0, 0, .22, hex(0x3b3640), 'ft');
      for (i = 0; i < n; i++) {                                                           // the floors above: ribbon windows
        var y = G + i * F, all = []; P.segs.forEach(function (g) {
          if (g.arc) { if (g.R > 1.2) all.push([g.s + .1, g.s + g.L - .1]); return; } if (g.tag === 'front' && o.noFront) return; var L = g.L - .5, k = Math.max(1, Math.round(L / (g.tag === 'front' ? 2.3 : 2.9))), b = L / k;
          for (var j = 0; j < k; j++) { var c = g.s + .25 + b * (j + .5), hw = b * .5 - .16; if (g.tag === 'front' && o.py && Math.abs(c - mid - o.py.x) < o.py.w / 2 + hw + .05) continue; all.push([c - hw, c + hw]); } });
        band(y, y + F, all, y + F * .30, y + F * .80, 0, fr, function (v) { return Math.max(2, Math.round((v[1] - v[0]) / .8)); }, col);
        all.forEach(function (v) { P.slab(wall, v[0] - .06, v[1] + .06, y + F * .30 - .1, y + F * .30, 0, .1, trim, 'ftbe'); });
        if (o.brow) { P.slab(wall, FA - 1.2, FB + 1.2, y + F * .80 + .06, y + F * .80 + .2, 0, o.brow, trim, 'ftbe'); P.neon(FA - 1.2, FB + 1.2, y + F * .80 + .13, o.brow + .02, o.nt, 3.4, .012, .9); }
      }
      var top0 = G + n * F; P.slab(wall, 0, S, top0, H + .55, -.3, 0, col, 'fti'); P.slab(wall, 0, S, H + .55, H + .68, -.36, .1, trim, 'ftbi'); P.neon(0, S, H + .46, .05, o.cap, 3.2, .012, .7);
      if (o.stripes) for (i = 0; i < o.stripes; i++) P.slab(wall, 0, S, G + .42 + i * .2, G + .5 + i * .2, 0, .05, trim, 'ftbe');
      // roof
      var c0 = wall.p.length / 3, sts = P.stops(0, S), rc = hex(0x51485a); wall.vert([0, H, 0], [0, 1, 0], rc, [0, 0]); sts.forEach(function (s) { var a = P.at(s); wall.vert([a[0] - a[2] * .28, H, a[1] - a[3] * .28], [0, 1, 0], rc, [a[0], a[1]]); }); for (i = 0; i < sts.length - 1; i++) wall.x.push(c0, c0 + 1 + i, c0 + 2 + i); wall.x.push(c0, c0 + sts.length, c0 + 1);
      for (i = 0; i < 4; i++) { var rw = rr(.9, 1.7); wall.box(rr(-.32, .32) * w, H, -rr(.05, .32) * d, rw, rr(.6, 1.2), rr(.8, 1.4), hex(pick([0x9a94a0, 0x77727f, 0xb5a9a6]))); }
      if (o.tank) { wall.add(new T.CylinderGeometry(1.0, 1.0, 1.7, 18), mat(w * .24, H + 2.2, -d * .2), hex(0x8b6f62)); wall.add(new T.ConeGeometry(1.15, .6, 18), mat(w * .24, H + 3.35, -d * .2), hex(0x5c4a4c)); for (i = 0; i < 4; i++) wall.box(w * .24 + (i % 2 ? .6 : -.6), H, -d * .2 + (i < 2 ? .6 : -.6), .1, 1.4, .1, hex(0x3a3440)); }
      // the eyebrow over the pavement, lit underneath; the marker hangs below it
      var cd = o.board ? .8 : 1.0; P.slab(wall, FA + .05, FB - .05, G, G + .24, 0, cd, trim, 'ftbe', hex(0xffe9cc, .8)); P.neon(FA + .05, FB - .05, G + .12, cd + .02, o.nt, 3.8, .02, .7);
      for (s = FA + .7; s < FB - .3; s += 1.7) { P.slab(tubes, s - .1, s + .1, G - .02, G - .005, cd * .45, cd * .45 + .2, [4.6, 2.9, 1.4], 'b', [4.6, 2.9, 1.4]); q = P.at(s); light(q[0] + q[2] * 1.1, 2.9, q[1] + q[3] * 1.1, o.club ? [.3, .6, 1] : [1, .62, .32], .55); }
      [['left', 1], ['right', 1], ['back', .5]].forEach(function (e) { var g = P.seg(e[0]); for (s = g.s + 1.4; s < g.s + g.L; s += 3) { q = P.at(s); light(q[0] + q[2] * 1.2, 2, q[1] + q[3] * 1.2, o.club ? [.4, .45, 1] : [1, .58, .36], .5 * e[1]); } });
      // round the corner: the front's line of light and its stripes go all the way, a lamp over every window, and what a back wall has
      [[0, FA + .05], [FB - .05, S]].forEach(function (r) { P.slab(wall, r[0], r[1], G + .03, G + .21, 0, .24, trim, 'ftb'); P.neon(r[0], r[1], G + .12, .26, o.nt, 2.8, .012, .8); if (!o.stripes) for (i = 0; i < 2; i++) P.slab(wall, r[0], r[1], G + .42 + i * .17, G + .49 + i * .17, 0, .05, trim, 'ftb'); });
      shop.forEach(function (v) { var c = (v[0] + v[1]) / 2; if (c > FA && c < FB) return; q = P.at(c); var yw = Math.atan2(q[2], q[3]), X = q[0], Zz = q[1], nx = q[2], nz = q[3]; wall.box(X + nx * .12, 3.70, Zz + nz * .12, .10, .08, .26, dk, yw); wall.box(X + nx * .24, 3.62, Zz + nz * .24, .34, .10, .26, dk, yw); tubes.box(X + nx * .24, 3.555, Zz + nz * .24, .24, .06, .17, o.club ? [1.4, 2.4, 3.8] : [4.2, 2.6, 1.2], yw); halo(X + nx * .014, 2.95, Zz + nz * .014, yw, 2.6, 2.6, o.club ? [.35, .6, 1] : [1, .58, .28], .5); });
      wall.box(w / 2 - .46, 0, -Z - .07, .11, H + .5, .11, dk); wall.box(w / 2 - .46, H + .1, -Z - .09, .26, .2, .18, dk); wall.box(-w / 2 + .40, .75, -Z - .09, .42, .62, .16, hex(0x8b8790)); wall.box(-w / 2 + .40, 1.37, -Z - .06, .06, G - 1.37, .06, dk);
      var mw = Math.min(5.2, w - 5.6), mh = mw / CELL['w_' + p.id].a, my = 2.35; wall.box(0, my - mh / 2 - .07, -Z - .02, mw + .14, mh + .14, .07, trim); panel(letters, CELL['w_' + p.id], 0, my, -Z - .075, PI, mh, .46); [-.27, .27].forEach(function (a) { wall.box(a * mw, my + mh / 2 + .30, -Z - .22, .05, .05, .44, dk); wall.box(a * mw, my + mh / 2 + .22, -Z - .42, .42, .11, .2, dk); tubes.box(a * mw, my + mh / 2 + .17, -Z - .42, .30, .05, .12, [4.2, 2.8, 1.5]); halo(a * mw, my + mh * .22, -Z - .085, PI, mw * .72, mh * 1.05, [1, .66, .36], .30); });
      // stepped top: a ziggurat of slabs, or a pylon with fins and tubes up its edges
      var fz = Z + .10; if (o.zig) { var y0 = H + .3; o.zig.forEach(function (z, i) { wall.box(0, y0, fz - .55 + i * .06, z[0], z[1] - y0, 1.0, i % 2 ? trim : col); wall.box(0, z[1], fz - .55 + i * .06, z[0] + .16, .12, 1.12, trim); [-1, 1].forEach(function (sd) { tubes.box(sd * (z[0] / 2 - .1), y0 + .1, fz - .02 + i * .06, .05, z[1] - y0 - .2, .05, scaled(o.nt, 2.4)); }); }); }
      if (o.fins) [-1, 1].forEach(function (sd) { for (i = 0; i < 4; i++) wall.box(sd * (w / 2 - .5 - i * .42), G + .24, Z + .06, .2, H + .75 - G - .24 + (3 - i) * .16, .34, i % 2 ? col : trim); halo(sd * (w / 2 - 1.1), G + 1.1, Z + .03, 0, 2.2, 2.2, scaled(o.fins, 1), .5); light(sd * (w / 2 - 1.1), 4, Z + 1.4, nrgb(o.fins), .5); });
      if (o.py) { var y1 = o.py, pc = hex(y1.c); wall.box(y1.x, G + .24, fz, y1.w, y1.top - .9 - G, .55, pc); wall.box(y1.x, G + .24, fz - .05, y1.w * .72, y1.top - .35 - G - .24, .9, pc); wall.box(y1.x, G + .24, fz - .12, y1.w * .4, y1.top - G - .24, .8, pc);
        [-1, 1].forEach(function (sd) { wall.box(y1.x + sd * (y1.w / 2 + .3), G + .24, fz - .16, .6, H + 1.1 - G - .24, .5, col); tubes.box(y1.x + sd * (y1.w / 2 - .12), G + .5, fz + .3, .05, y1.top - 1.3 - G - .3, .05, scaled(y1.n, 2.8)); halo(y1.x + sd * (y1.w / 2 - .12), (G + y1.top) / 2 - .3, fz + .285, 0, 1.1, y1.top - G, nrgb(y1.n), .4); }); light(y1.x, 4.6, Z + 1.8, nrgb(y1.n), 1); }
      // names, tags, boards
      if (o.name) sign(CELL[o.name.c], o.name.x, o.name.y, fz + (o.zig ? .3 : .5), o.name.h * 2, o.nt);
      if (o.blade) sign(CELL[o.blade.c], o.blade.x, o.blade.y, fz + .5, o.blade.h, o.nt, 1.8, o.blade.bare);
      (o.icons || []).forEach(function (c) { sign(CELL[c[0]], c[1], c[2], fz + .52, c[3], o.nt, 1.7, 1); });
      if (o.tag) { q = o.tag.h * CELL[o.tag.c].a; wall.box(o.tag.x, G + .24, Z + cd - .16, q * .96, .50, .10, hex(0x1b1322)); panel(letters, CELL[o.tag.c], o.tag.x, G + .49, Z + cd - .05, 0, o.tag.h, 1.5); }
      if (o.tagUp) panel(letters, CELL[o.tagUp.c], o.tagUp.x, o.tagUp.y, Z + .12, 0, o.tagUp.h, 1.7);
      if (o.board) { var b = o.board, by = G + .24 + b.h / 2; wall.box(0, G + .2, Z + b.d / 2, b.w + .2, b.h + .1, b.d, hex(0x2a1c26)); panel(letters, CELL[b.c], 0, by, Z + b.d + .02, 0, b.h * .92, 1.05);
        [G + .24, G + .24 + b.h].forEach(function (y) { for (var k = 0, N = Math.round(b.w / .28); k <= N; k++) tubes.box(-b.w / 2 + b.w * k / N, y - .045, Z + b.d + .03, .09, .09, .09, k % 2 ? [3.6, 2.2, .9] : [2.4, 1.3, .5]); }); light(0, 3.4, Z + b.d + 1.2, [1, .72, .4], 1.6); }
      if (o.rack) for (i = 0; i < 4; i++) for (j = 0; j < 22; j++) { var rx = -w / 2 + .5 + j * (w - 1) / 21; if (rnd() < .82) tubes.box(rx, G + .5 + i * .32, Z + .02, rnd() < .5 ? .26 : .1, .07, .04, scaled(rnd() < .62 ? 'green' : rnd() < .6 ? 'cyan' : 'amber', rr(.5, 2.2))); }
      // the doorway: a stepped frame with a tube round it, and a lit porthole in the old door
      [-1, 1].forEach(function (sd) { wall.box(sd * 1.28, 0, Z + .1, .36, 3.0, .5, trim); wall.box(sd * 1.5, 0, Z + .05, .3, 2.7, .36, bc); tubes.box(sd * 1.02, .3, Z + .36, .05, 2.45, .05, scaled(o.nt, 3)); }); wall.box(0, 2.62, Z + .1, 2.2, .38, .5, trim); wall.box(0, 3.0, Z + .08, 1.5, .22, .42, trim); tubes.box(0, 2.72, Z + .36, 2.09, .05, .05, scaled(o.nt, 3));
      tubes.add(new T.CircleGeometry(.34, 20), mat(0, 1.62, Z + .285), o.club ? [.5, 1.5, 2.6] : [2.3, 1.25, .5]); wall.add(new T.TorusGeometry(.36, .05, 6, 22), mat(0, 1.62, Z + .29), hex(0xe9c98a)); wall.box(0, .92, Z + .29, 1.15, .06, .09, hex(0xe9c98a)); light(0, 2, Z + 1.6, nrgb(o.nt), .6);
      HERE = null;

      var g = new T.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.name = 'nyHouse ' + p.id; putGlow(letters, glow); var tm = keep(mTube.clone()), lm = keep(mLet.clone()); [[tm, mTube], [lm, mLet]].forEach(function (a) { a[0].onBeforeCompile = a[1].onBeforeCompile; a[0].customProgramCacheKey = a[1].customProgramCacheKey; });
      var ms = [[wall, mWall], [glass, mGlass], [tubes, tm], [letters, lm]].map(function (a, i) { var m = new T.Mesh(keep(a[0].geometry()), a[1]); m.receiveShadow = !i; if (i > 1) m.userData.nyGlow = true; if (i === 3) m.renderOrder = 6; g.add(m); return m; });
      root.add(g); PARTS.push({ p: p, g: g, ms: ms, tube: tm, let: lm, at: .42 + .5 * rnd(), k: 1, cut: false, H: Math.max(H, o.py ? o.py.top : 0, o.zig ? o.zig[o.zig.length - 1][1] : 0) }); s = PARTS[PARTS.length - 1]; s.C = Math.max(s.H, o.name ? o.name.y + o.name.h * .95 : 0, o.blade ? o.blade.y + o.blade.h / 2 : 0); (o.icons || []).forEach(function (c) { s.C = Math.max(s.C, c[2] + c[3] / 2); });
      // what the sun sees of it
      HERE = null; var c = Math.cos(p.yaw), sn = Math.sin(p.yaw); var M = new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x, 0, p.z), one = new Geo(); P.slab(one, 0, S, 0, H + .6, -.6, -.32, [1, 1, 1], 'ft'); P.slab(one, FA + .1, FB - .1, G + .02, G + .2, -.3, cd - .05, [1, 1, 1], 'ftb');
      one.vert([0, H, 0], [0, 1, 0], [1, 1, 1], [0, 0]); var o0 = one.p.length / 3 - 1; sts.forEach(function (s) { var a = P.at(s); one.vert([a[0] - a[2] * .3, H, a[1] - a[3] * .3], [0, 1, 0], [1, 1, 1], [0, 0]); }); for (i = 0; i < sts.length - 1; i++) one.x.push(o0, o0 + 1 + i, o0 + 2 + i);
      if (o.py) one.box(o.py.x, H, Z - .2, o.py.w, o.py.top - H - .4, .5, [1, 1, 1]); if (o.zig) o.zig.forEach(function (z) { one.box(0, H, Z - .35, z[0], z[1] - H, .5, [1, 1, 1]); }); shade.add(one.geometry(), M, [1, 1, 1]);
      // the old one steps aside: its door, its sign and its marker stay, for they are the game's
      p.group.children.forEach(function (m) { if (m !== p.sign && m !== p.doorMesh) hide(m); });
    }
    function scaled(n, k) { var c = nrgb(n); return [c[0] * k + .06, c[1] * k + .06, c[2] * k + .06]; }
    var shade = new Geo();
