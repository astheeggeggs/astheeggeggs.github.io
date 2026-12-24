
    /* ------------------------------------------------------------ the ground: lawn, asphalt with its paint, paving */
    var RK = 44, paintT = null;                                                          // road paint: pixels a metre; r white, g yellow, b oil and skids. Rows: north road, south road, west and east cross streets
    function drawPaint() {
      var c = canvas(90 * RK, 3 * 4 * RK), g = c.getContext('2d'), K = RK; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
      function X(x) { return (x + 45) * K; }
      function rect(row, x0, z0, x1, z1, col) { g.fillStyle = col || '#f00'; g.fillRect(X(x0), (row * 4 + z0 + 2) * K, (x1 - x0) * K, (z1 - z0) * K); }
      function word(row, s, x, turn, sz) { g.save(); g.translate(X(x), (row * 4 + 2) * K); g.rotate(turn); g.fillStyle = '#f00'; g.font = '700 ' + sz * K + 'px ' + COND; g.textAlign = 'center'; g.textBaseline = 'middle'; var m = g.measureText(s).width / K; g.scale(3.3 / m, 1.9); g.fillText(s, 0, 0); g.restore(); }
      var gapsN = [], q = PI / 2;
      // [row, word, x, reads toward +x (1) or -x (-1)]. The words are never mirrored, only the places they stand in
      [[0, 'PEER', -21, 1], [0, 'REVIEW', -18.2, 1], [0, 'SLOW', 27, -1], [1, 'MIND', 16.4, -1], [1, 'THE GAP', 13.6, -1], [1, 'IN THE', 10.8, -1], [1, 'LITERATURE', 8.0, -1], [1, 'REVISE', -24, 1], [1, 'RESUBMIT', -21, 1]].forEach(function (w) { var x = mx(w[2]), t = w[3] * (MQ ? -1 : 1); word(w[0], w[1], x, t > 0 ? q : -q, .92); gapsN.push([w[0], x]); });
      for (var row = 0; row < 2; row++) {
        for (var x = -45; x < 45; x += .25) { var a = Math.min(Math.abs(x + .125), Math.abs(Math.abs(x + .125) - 40)); if (a > 3.2) { rect(row, x, -1.84, x + .25, -1.76); rect(row, x, 1.76, x + .25, 1.84); } if (a > 6.6 && !gapsN.some(function (w) { return w[0] === row && Math.abs(x - w[1]) < 1.6; })) { rect(row, x, -.13, x + .25, -.05, '#0f0'); rect(row, x, .05, x + .25, .13, '#0f0'); } }
        [-4.6, 4.6, -35.4, 35.4].forEach(function (x) { for (var i = 0; i < 5; i++) rect(row, x - 1.1, -1.72 + i * .76, x + 1.1, -1.32 + i * .76); [-1.55, 1.55].forEach(function (s) { rect(row, x + s - .08, -1.8, x + s + .08, 1.8); }); });
      }
      [-40, 40].forEach(function (x, i) { for (var z = -7; z < 7; z += 1.6) rect(2, -44 + i * 20 + z + 8, -.06, -44 + i * 20 + z + 8.9, .06, '#0f0'); });      // cross streets lie along x in the sheet: x = z - 36 (west), z - 16 (east)
      g.font = '700 ' + .42 * K + 'px ' + COND; g.fillStyle = '#c00'; g.textAlign = 'center'; [[0, -4.6], [1, 4.6]].forEach(function (w) { g.save(); g.translate(X(mx(w[1]) + (mx(w[1]) < 0 ? -2.1 : 2.1)), (w[0] * 4 + 2) * K); g.rotate(mx(w[1]) < 0 ? q : -q); g.fillText('LOOK AT BOTH TAILS', 0, 0); g.restore(); });
      for (var i = 0; i < 60; i++) { var r = rr(.2, 1.1), px = rnd() * c.width, py = rnd() * c.height, gr = g.createRadialGradient(px, py, 0, px, py, r * K); gr.addColorStop(0, 'rgba(0,0,' + Math.round(rr(60, 170)) + ',.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - 60, py - 60, 120, 120); }
      var t = keep(new T.CanvasTexture(c)); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.flipY = false; paintT = t;
    }
    // confetti trodden into whatever it fell on: hashed cells, turned squares, fading out before they shimmer
    var CONFETTI = 'vec3 nyConf(vec3 c,vec2 p,float dens){for(int k=0;k<2;k++){vec2 q=p*(k==0?4.3:6.1)+float(k)*17.3,id=floor(q),f=fract(q)-.5;float h=h12(id);vec2 o=(h22(id+7.)-.5)*.55;float a=h*43.;vec2 r=f-o;r=vec2(r.x*cos(a)-r.y*sin(a),r.x*sin(a)+r.y*cos(a));float s=step(1.-dens,fract(h*7.31))*step(abs(r.x),.17)*step(abs(r.y),.09+.07*fract(h*91.));float fw=length(fwidth(q));vec3 col=.5+.5*cos(6.2832*(fract(h*53.)+vec3(0.,.33,.67)));c=mix(c,col*col*.62,s*smoothstep(.9,.25,fw));}return c;}\n';
    var SHEEN = 'if(nySheen>0.){vec3 v_=normalize(vNy-cameraPosition);vec4 n_=texture2D(nyNoise,vNy.xz*.11);vec3 r_=reflect(v_,normalize(vec3((n_.r-.5)*.10,1.,(n_.g-.5)*.10)));float F_=.03+.6*pow(1.-max(-v_.y,0.),4.);outgoingLight+=texture2D(nySky,nySkyUv(vec3(r_.x,max(r_.y,.02),r_.z))).rgb*F_*nySheen*.6*wet_*(1.-.85*uDread);}';
    var mGrass, mRoad, mPave;
    function plate(G, x0, z0, x1, z1, y, kind, yaw, cx, cz) { // flat, facing up; uv in metres; turned by yaw about (cx, cz) when asked
      function W(x, z) { if (cx === undefined) return [x, y, z]; var c = Math.cos(yaw), s = Math.sin(yaw); return [cx + x * c + z * s, y, cz - x * s + z * c]; }
      G.quad(W(x0, z1), W(x1, z1), W(x1, z0), W(x0, z0), [0, 1, 0], kind, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
    }
    function groundUp() {
      mGrass = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.043),b_=texture2D(nyNoise,vNy.xz*.31),e_=texture2D(nyNoise,vNy.xz*vec2(1.9,2.3));diffuseColor.rgb=mix(vec3(.052,.185,.085),vec3(.120,.265,.075),smoothstep(.32,.68,a_.r))*(.55+.55*b_.r+.35*e_.g)*(.86+.14*step(.5,fract(vNy.x*.21+vNy.z*.21)));diffuseColor.rgb*=color_k(diffuse);' +
        'diffuseColor.rgb=nyConf(diffuseColor.rgb,vNy.xz*.8,.020*smoothstep(50.,14.,length(vNy.xz)));');
      wrap(mGrass, CONFETTI + 'vec3 color_k(vec3 d){return d;}\n');
      mRoad = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.09),b_=texture2D(nyNoise,vNy.xz*.9),m_=texture2D(nyPaint,vNyUv);float w_=texture2D(nyNoise,vNy.xz*.35+.3).g;vec3 as_=vec3(.034,.033,.042)*(.72+.5*a_.r+.4*b_.b*b_.g);as_*=mix(.55,1.,smoothstep(0.,.35,texture2D(nyNoise,vNy.xz*.055).a));as_*=1.-.55*m_.b;' +
        'float wr_=smoothstep(.30,.52,w_)*.30+.62;as_=mix(as_,vec3(.70,.68,.66)*wr_,m_.r*wr_);as_=mix(as_,vec3(.78,.42,.05)*wr_,m_.g*wr_);diffuseColor.rgb=nyConf(as_,vNy.xz,.10)*diffuse;float wet_=.55+.45*smoothstep(.62,.40,a_.g);', '', SHEEN);
      wrap(mRoad, CONFETTI + 'uniform sampler2D nyPaint;\n', function (s) { s.uniforms.nyPaint = { value: paintT }; });
      // kinds (vColor.r): 0 slabs, .25 the square (rings and diamonds), .5 forecourt terrazzo in the colours of its house, .75 promenade boards
      mPave = lit({ color: 0xffffff }, 'float k_=vColor.r;vec4 a_=texture2D(nyNoise,vNy.xz*.13),b_=texture2D(nyNoise,vNy.xz*.8);vec2 p_=vNy.xz;vec3 c_;float j_;' +
        'if(k_<.1){vec2 q=p_/vec2(1.2,.9);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);j_=smoothstep(.5,.47,max(f.x,f.y));c_=mix(vec3(.30,.235,.25),vec3(.40,.30,.30),h12(floor(q)));}' +
        'else if(k_<.4){float r=length(p_);vec2 q=vec2(p_.x+p_.y,p_.x-p_.y)*.62;vec2 f=abs(fract(q)-.5);j_=smoothstep(.5,.475,max(f.x,f.y));float s=mod(floor(q.x)+floor(q.y),2.);c_=mix(vec3(.50,.36,.31),vec3(.42,.13,.13),s);float a=atan(p_.y,p_.x),wv=r+.28*sin(a*12.);if(r<6.1){float t=wv-3.2,w=fwidth(wv)*.8+.002;c_=mix(vec3(.07,.27,.29),vec3(.60,.47,.36),smoothstep(.75-w,.75+w,t));c_=mix(c_,vec3(.44,.13,.18),smoothstep(1.05-w,1.05+w,t));c_=mix(c_,vec3(.60,.47,.36),smoothstep(1.75-w,1.75+w,t));c_=mix(c_,vec3(.08,.30,.31),smoothstep(2.-w,2.+w,t));j_=smoothstep(.0,.03,abs(fract(t*4.)-.5))*.12+.88;}if(abs(r-6.2)<.12){c_=vec3(.55,.38,.16);j_=1.;}}' +
        'else if(k_<.6){vec2 q=vNyUv;float ch=fract((abs(q.x)+q.y)*.55);c_=mix(vec3(.46,.37,.33),vColor.ggg*vec3(.9,.35,.45)+vColor.bbb*vec3(.1,.45,.5),step(.5,ch));j_=smoothstep(0.,.03,abs(ch-.5))*.3+.7;c_=mix(c_,vec3(.5,.36,.2),step(1.92,abs(q.x)));}' +
        'else{float t=(k_>.9?atan(p_.y-40.,p_.x)*12.:p_.y)*3.2;j_=smoothstep(.5,.44,abs(fract(t)-.5));c_=mix(vec3(.26,.16,.12),vec3(.36,.23,.16),h12(vec2(floor(t),3.)));}' +
        'c_*=mix(.45,1.,j_)*(.72+.42*a_.r+.18*b_.b);c_*=1.-.25*smoothstep(.55,.8,b_.g);diffuseColor.rgb=nyConf(c_,vNy.xz,.075)*diffuse;float wet_=.35+.3*smoothstep(.6,.42,a_.g);', '', SHEEN);
      wrap(mPave, CONFETTI);
      var g = scene.children.filter(function (m) { return m.isMesh && m.material === ctx.ground; })[0];
      if (g) { undo.push((function (m, was) { return function () { m.material = was; delete m.userData.nyWet; delete m.userData.nyGloss; }; })(g, g.material)); g.material = mGrass; g.userData.nyWet = 0; g.userData.nyGloss = .12; }
      // asphalt: two streets through, two cross streets between them
      var R = new Geo(), W1 = [1, 1, 1]; function strip(p, u) { R.quad(p[0], p[1], p[2], p[3], [0, 1, 0], W1, u); }
      [-10, 10].forEach(function (z, i) { var v0 = i / 3, v1 = (i + 1) / 3; strip([[-45, .034, z + 2], [45, .034, z + 2], [45, .034, z - 2], [-45, .034, z - 2]], [[0, v1], [1, v1], [1, v0], [0, v0]]); });
      [-40, 40].forEach(function (x, i) { var u0 = (1 + i * 20) / 90, u1 = (17 + i * 20) / 90; strip([[x - 2, .034, 8], [x + 2, .034, 8], [x + 2, .034, -8], [x - 2, .034, -8]], [[u1, 2 / 3], [u1, 1], [u0, 1], [u0, 2 / 3]]); });
      mesh(R, mRoad, { name: 'nyRoad', recv: 1, wet: 1 });
      var V = new Geo(), k0 = [0, 0, 0], sq = [.25, 0, 0], br = [.75, 0, 0]; [-1, 1].forEach(function (s) {
        function strips(x0, x1) { plate(V, x0, s > 0 ? 5.4 : -7.8, x1, s > 0 ? 7.8 : -5.4, .03, k0); } strips(-45, -42); strips(-38, -9); strips(9, 38); strips(42, 45); plate(V, -45, s > 0 ? 12.2 : -14.9, 45, s > 0 ? 14.9 : -12.2, .03, k0);
        [-40, 40].forEach(function (x) { plate(V, x + (s > 0 ? 2 : -4), -5.4, x + (s > 0 ? 4 : -2), 5.4, .03, k0); }); });
      plate(V, -9, -7.8, 9, 7.8, .03, sq);
      ctx.places.forEach(function (p) { // from each door to the pavement, and a skirt round the house
        var t = p.d / 2, c = new T.Color((LOOK[p.id] || LOOK.warwick).wall), z1 = t; while (z1 < 40 && Math.abs(ctx.placeAt(p, 0, z1).z) > 13.6) z1 += .25; plate(V, -2.1, t - .2, 2.1, z1, .026, [.5, clamp(c.r, .1, .9), clamp(c.b, .1, .9)], p.yaw, p.x, p.z); plate(V, -p.w / 2 - 1, -p.d / 2 - 1, p.w / 2 + 1, p.d / 2 + 1, .022, k0, p.yaw, p.x, p.z); });
      plate(V, -2, 14.9, 2, 27.4, .026, br); var N = 56, o0 = V.p.length / 3; for (var i = 0; i <= N; i++) { var a = i / N * 2 * PI; [13.4, 10.9].forEach(function (r) { V.vert([Math.cos(a) * r, .028, 40 + Math.sin(a) * r], [0, 1, 0], [.95, 0, 0], [0, 0]); }); } for (i = 0; i < N; i++) { var b = o0 + i * 2; V.x.push(b, b + 1, b + 3, b, b + 3, b + 2); }
      mesh(V, mPave, { name: 'nyPave', recv: 1, wet: .6 });
      // what it replaces: the sand roads, the green blobs, the kerbs
      scene.children.forEach(function (m) { if (!m.isMesh || m === g) return; var q = m.geometry.parameters || {}, t = m.geometry.type; if (t === 'PlaneGeometry' && Math.abs(m.position.y - .02) < 1e-6 || t === 'CircleGeometry' && q.segments === 7 || t === 'BoxGeometry' && Math.abs(q.height - .12) < 1e-6 && Math.abs(m.position.y - .06) < 1e-6) hide(m); });
      var kc = hex(0xb9a79f), kt = hex(0xc76a5f); [-12.2, -7.8, 7.8, 12.2].forEach(function (z) { var inner = Math.abs(z) < 8, cuts = inner ? [[-45, -42.1], [-37.9, -5.8], [5.8, 37.9], [42.1, 45]] : [[-45, -5.8], [5.8, 45]]; cuts.forEach(function (c) { var L = c[1] - c[0]; if (Math.abs(c[0]) > 40 && L < 4) stone.box((c[0] + c[1]) / 2, 0, z, L, .10, .3, kc); else for (var x = c[0]; x < c[1] - .05; x += 2.4) { var e = Math.min(x + 2.4, c[1]); stone.box((x + e) / 2, 0, z, e - x - .03, .10, .3, Math.round((x - c[0]) / 2.4) % 5 ? kc : kt); } }); });
      [-42.1, -37.9, 37.9, 42.1].forEach(function (x) { stone.box(x, 0, 0, .3, .10, 15.3, kc); });
    }
    function wrap(m, decl, more) { var f = m.onBeforeCompile; m.onBeforeCompile = function (s) { f(s); s.fragmentShader = s.fragmentShader.replace('void main() {', decl + 'void main() {'); if (more) more(s); }; }
    function mesh(geo, m, o) { o = o || {}; var k = new T.Mesh(keep(geo.geometry ? geo.geometry() : geo), m); k.name = o.name || ''; k.receiveShadow = !!o.recv; k.castShadow = !!o.cast; if (o.wet !== undefined) k.userData.nyWet = o.wet; if (o.glow) k.userData.nyGlow = true; (o.to || root).add(k); return k; }
    var stone = new Geo(), bulbsG = new Geo();                                           // merged: kerbs, planters, basin, poles; and every small lamp that nobody can smash
