
    /* ------------------------------------------------------------ palms and planting, on the trunks that are there */
    var FIELDS = [], mLeaf, lodAt = new T.Vector3(1e9, 0, 0), lodK = 1, flowers = null, GEO = {};
    function palmStep(i) { // the middle cut for near, a sparse broad-leaved one for far
      var o = [{ h: 8.6, r: .17, lean: .8, fronds: 21, leaf: 15, len: 3.6, ll: .95, lw: .068, grav: .050 }, { h: 10.4, r: .19, lean: .3, fronds: 19, leaf: 15, len: 3.6, ll: 1.0, lw: .070, grav: .055, shaft: true }, { h: 6.6, r: .17, lean: 1.3, fronds: 21, leaf: 14, len: 3.3, ll: .9, lw: .068, grav: .050 }][i], s = SEED;
      GEO['p' + i] = keep(palmGeo(Object.assign({ far: true }, o))); SEED = s; GEO['f' + i] = keep(palmGeo(Object.assign({}, o, { far: true, leaf: 8, fronds: Math.round(o.fronds * .8), lw: .125 })));
    }
    function plantGeo() { // a clump of long arching leaves, half a metre and more: agaves by the rocks and at the doors
      var G = new Geo(); for (var i = 0; i < 22; i++) { var a = i * 2.39996, e = .35 + 1.05 * Math.pow(i / 22, .8), L = rr(.75, 1.15), p = new T.Vector3(Math.cos(a) * .08, 0, Math.sin(a) * .08), d = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = new T.Vector3(-Math.sin(a), 0, Math.cos(a)), prev = null, v = rr(.7, 1.2), hot = i % 7 === 3;
        for (var j = 0; j <= 4; j++) { var t = j / 4, w = .085 * Math.sin(PI * (.18 + .8 * t)), A = p.clone().addScaledVector(s, -w), B = p.clone().addScaledVector(s, w), n = new T.Vector3().crossVectors(s, d).normalize(); if (n.y < 0) n.negate(); var c = hot ? [.42 * v, .05 * v, .16 * v] : [(.05 + .07 * t) * v, (.13 + .08 * t) * v, .06 * v]; if (prev) G.quad(prev[0], prev[1], B.toArray(), A.toArray(), [n.x, n.y, n.z], c, [[0, 0], [1, 0], [1, 1], [0, 1]]); prev = [A.toArray(), B.toArray()]; p.addScaledVector(d, L / 4); d.y -= .20; d.normalize(); } }
      return G.geometry();
    }
    function treeGeo(far) { // a clipped bay on a trunk with a ring of bulbs' worth of light in it: a ball, a gap, a smaller ball
      var G = new Geo(), b = bushGeo(far ? 110 : 430, far ? 1.55 : .92); G.add(new T.CylinderGeometry(.10, .17, 1.9, 8), mat(0, .95, 0), [.10, .065, .05]); G.add(b, mat(0, 1.45, 0, 0, 1.15, 1.05, 1.15), [1, 1, 1]); G.add(new T.CylinderGeometry(.06, .06, .5, 6), mat(0, 2.65, 0), [.10, .065, .05]); G.add(b, mat(0, 2.75, 0, 2, .72, .72, .72), [1.05, 1.05, 1.05]); return G.geometry();
    }
    function field(list, cuts, o) { // instanced, cut by distance; list: [x, z, turn, size, y, tint, off, flattened, tilt]
      var f = { l: list, cuts: cuts.map(function (c) { var m = new T.InstancedMesh(c[0], o.m || mLeaf, Math.max(1, list.length)); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; m.name = o.name; m.count = 0; root.add(m); return { m: m, R: c[1] }; }) }; FIELDS.push(f); return f;
    }
    var D3 = new T.Object3D(), COL = new T.Color(); function place(f, cam) {
      f.cuts.forEach(function (c) { c.m.count = 0; }); f.l.forEach(function (p) { if (p[6]) return; var d = Math.hypot(p[0] - cam.x, p[1] - cam.z) / lodK, k = 0; while (k < f.cuts.length - 1 && d > f.cuts[k].R) k++; var m = f.cuts[k].m; D3.position.set(p[0], p[4] || 0, p[1]); D3.rotation.set(0, p[2], p[8] || 0, 'YXZ'); D3.scale.set(p[3], p[3] * (p[7] || 1), p[3]); D3.updateMatrix(); if (p[5]) m.setColorAt(m.count, COL.set(p[5])); m.setMatrixAt(m.count++, D3.matrix); });
      f.cuts.forEach(function (c) { c.m.visible = c.m.count > 0; c.m.instanceMatrix.needsUpdate = true; if (c.m.instanceColor) c.m.instanceColor.needsUpdate = true; });
    }
    function plant() {
      mLeaf = lit({ color: 0xffffff, side: T.DoubleSide }, 'if(vNyUv.y>.99&&distance(vNy,cameraPosition)<1.7+1.3*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;diffuseColor.rgb*=1.8;', '{float ph_=0.;\n#ifdef USE_INSTANCING\nph_=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;\n#endif\nfloat hh_=max(position.y-2.5,0.);transformed.x+=hh_*hh_*.0016*sin(uT*.9+ph_);float lf_=step(.99,uv.y)*step(4.,position.y);transformed.y+=lf_*uv.x*.09*sin(uT*2.7+ph_*1.3+position.x*2.);transformed.x+=lf_*uv.x*.08*sin(uT*2.2+ph_+position.z*2.);if(uWind.w>0.){vec4 f_=vec4(0.,0.,0.,1.);mat3 r_=mat3(1.);\n#ifdef USE_INSTANCING\nf_=instanceMatrix*f_;r_=mat3(instanceMatrix);\n#endif\nf_=modelMatrix*f_;vec2 w_=f_.xz-uWind.xy;float l_=length(w_),g_=uWind.w*smoothstep(uWind.z,uWind.z*.35,l_)*(.8+.2*sin(uT*9.+ph_*3.));vec3 q_=vec3(w_.x/max(l_,.5),-.35,w_.y/max(l_,.5))*r_;transformed+=q_*min(hh_*hh_*.022,1.9+hh_*.05)*g_*(1.+.12*lf_*sin(uT*21.+position.x*3.));}}');
      mLeaf.defines = Object.assign({}, mLeaf.defines, { NYWHOLE: 1 });
      var palms = [[], [], []], bays = [], rocks = [], n = 0, paved = function (x, z) { return Math.abs(x) < 9 && Math.abs(z) < 7.8 || Math.abs(z) > 5.4 && Math.abs(z) < 14.9; };
      // the palms of dusk(), on the same spots
      (base.g ? base.g.children : []).forEach(function (m) { if (!m.isInstancedMesh) return; for (var i = 0; i < m.count; i++) { var M = new T.Matrix4(), e; m.getMatrixAt(i, M); e = M.elements; var s = Math.hypot(e[0], e[2]), x = e[12], z = e[14]; palms[Math.hypot(x, z - 40) < 12 ? 2 : 1 - i % 2].push([x, z, rnd() * 6.28, s, 0]); if (paved(x, z)) planter(x, z, .62); if (Math.hypot(x, z - 40) > 12) uplight(x, z); } hide(m); });
      function planter(x, z, r) { stone.add(new T.LatheGeometry([[r * 1.02, 0], [r * 1.25, .06], [r * 1.18, .42], [r * 1.24, .46], [r * 1.24, .52], [r, .52], [r, .4], [0, .4]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 18), mat(x, 0, z), hex(0xa8928a)); rocks.push([x, z, rnd() * 6, .8 * r / .62, .36]); }
      function uplight(x, z) { var c = pick(['pink', 'cyan', 'violet', 'amber']); light(x, 1.4, z, nrgb(c), .42); }
      scene.children.forEach(function (o) {                                               // trees: a group on a tapered trunk
        if (!o.isGroup || !o.visible || !o.children[0] || !o.children[0].geometry) return; var q = o.children[0].geometry.parameters; if (!q || q.radiusTop !== .22 || q.radiusBottom !== .42) return;
        var x = o.position.x, z = o.position.z, s = o.scale.x, pine = o.children.length < 6; hide(o); n++;
        if (pine || n % 4 === 0) { var k = n % 3; palms[k].push([x, z, o.rotation.y, .74 + .27 * s, 0]); if (paved(x, z)) planter(x, z, .5 * s); } else { bays.push([x, z, o.rotation.y, .72 + .30 * s, 0]); if (paved(x, z)) planter(x, z, .5 * s); if (n % 3 === 0) { light(x, 1.6, z, nrgb('amber'), .5); for (var i = 0; i < 26; i++) { var a = i * 2.4, y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), S = .72 + .30 * s; if (y < -.5) continue; bulbsG.add(BULB, mat(x + Math.cos(a) * r * 1.2 * S, (1.95 + y * .95 + .1) * S, z + Math.sin(a) * r * 1.2 * S, 0, .75), [3.4, 2.0, .8]); } } }
      });
      scene.children.forEach(function (m) { if (!m.isMesh || m.geometry.type !== 'DodecahedronGeometry') return; hide(m); var s = m.scale.x; stone.add(new T.DodecahedronGeometry(.6, 0), mat(m.position.x, .02, m.position.z, m.rotation.y, s, s * .5, s), hex(0x8d6f74)); rocks.push([m.position.x, m.position.z, rnd() * 6, .55 + .5 * s, .16 * s]); });
      // a palm that stands before a front leans away from its door, out of the way of the sign; the foot stays where it was. Not the two that hold the banner
      palms.forEach(function (l, k) { l.forEach(function (p) { if (!(Math.abs(p[0]) < 8 && Math.abs(p[1] + 14.2) < .5)) ctx.places.forEach(function (b) { var c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = p[0] - b.x, dz = p[1] - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (lz < b.d / 2 || lz > b.d / 2 + 13 || Math.abs(lx) > b.w / 2 + 1.5 || p[8]) return; var q = lx < 0 ? -1 : 1; p[2] = Math.atan2(q * s, q * c); p[8] = -.27; p[3] *= 1.08; });
        var H = [9.2, 11.6, 7.2][k] * p[3], L = Math.sin(-(p[8] || 0)) * H + [.8, .3, 1.3][k] * p[3]; tall.push([p[0], p[1], H * Math.cos(p[8] || 0), 3 * p[3], p[0] + Math.cos(p[2]) * L, p[1] - Math.sin(p[2]) * L]); }); });
      palms.forEach(function (l, i) { field(l, [[GEO['p' + i], 26], [GEO['f' + i], 1e9]], { name: 'nyPalm', cast: true }); });
      GEO.bay = keep(treeGeo(false)); GEO.bayF = keep(treeGeo(true)); field(bays, [[GEO.bay, 24], [GEO.bayF, 1e9]], { name: 'nyBay', cast: true });
      GEO.plant = keep(plantGeo()); field(rocks, [[GEO.plant, 1e9]], { name: 'nyAgave' });
      // flowers: hibiscus on a stem; the Warthog still flattens them
      var F = new Geo(); F.add(new T.CylinderGeometry(.02, .025, .42, 4), mat(0, .21, 0), [.05, .14, .05]); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283; F.add(new T.SphereGeometry(.12, 6, 4), mat(Math.cos(a) * .11, .46, Math.sin(a) * .11, -a, 1, .4, .8), [1, 1, 1]); } F.add(new T.SphereGeometry(.05, 5, 4), mat(0, .50, 0), [1.2, .9, .2]);
      var TINT = [0xffc93c, 0xff4f8b, 0xffe9e0, 0x9b6bff, 0xff6a3d], fl = ctx.props.filter(function (p) { return p.kind === 'flower' && p.group; }).map(function (p, i) { hide(p.group); var q = [p.x, p.z, p.group.rotation.y, 1.05, 0, TINT[i % 5], 0, 1]; q.p = p; return q; });
      flowers = field(fl, [[keep(F.geometry()), 46], [GEO.none = keep(new T.BufferGeometry()), 1e9]], { name: 'nyFlower' }); flowers.cuts[1].m.name = 'nothing'; GEO.none.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)); GEO.none.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0], 3)); GEO.none.setAttribute('color', new T.Float32BufferAttribute([0, 0, 0], 3)); GEO.none.setAttribute('uv', new T.Float32BufferAttribute([0, 0], 2));
      // the bushes at the doors keep their mesh (it is theirs to smash) and change what it is made of
      GEO.door = keep(new Geo().geometry()); var B = new Geo(); B.add(bushGeo(150, 1.35), mat(0, -.35, 0, 0, .66, .8, .66), [1, 1, 1]); B.add(GEO.plant, mat(0, .1, 0, 1, .8), [1, 1, 1]); B.add(new T.CylinderGeometry(.52, .40, .5, 14), mat(0, -.36, 0), hex(0x6f5f62)); GEO.door = keep(B.geometry());
      ctx.places.forEach(function (p) { (p.bushes || []).forEach(function (m) { var a = m.geometry, b = m.material; undo.push(function () { m.geometry = a; m.material = b; }); m.geometry = GEO.door; m.material = mLeaf; }); });
    }
    var BULB = null;
