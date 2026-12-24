
    /* ------------------------------------------------------------ canvases, fonts, geometry collectors (as in world.js) */
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    var probe = canvas(8, 8).getContext('2d'); function has(f) { return ['monospace', 'serif'].every(function (b) { probe.font = '40px ' + b; var w = probe.measureText('Rejected & Significant 0123').width; probe.font = '40px "' + f + '",' + b; return Math.abs(probe.measureText('Rejected & Significant 0123').width - w) > .5; }); }
    function first(l) { for (var i = 0; i < l.length; i++) if (has(l[i])) return l[i]; return null; }
    var fD = first(['Futura', 'Century Gothic', 'Avenir Next', 'URW Gothic', 'Montserrat', 'Trebuchet MS', 'Ubuntu', 'Verdana']), fS = first(['Snell Roundhand', 'Savoye LET', 'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', 'Dancing Script', 'Z003', 'URW Chancery L']), fC = first(['Avenir Next Condensed', 'Arial Narrow', 'Bahnschrift Condensed', 'Roboto Condensed', 'Liberation Sans Narrow', 'Ubuntu Condensed']), fT = first(['Didot', 'Bodoni 72', 'Bodoni MT', 'Constantia', 'Georgia', 'Times New Roman']);
    var CX = fC ? 1 : .80, DECO = (fD ? '"' + fD + '",' : '') + 'sans-serif', SCRIPT = fS ? '"' + fS + '"' : (fT ? '"' + fT + '",' : '') + 'serif', COND = (fC ? '"' + fC + '",' : '') + 'Arial,Helvetica,sans-serif', DIDOT = (fT ? '"' + fT + '",' : '') + 'serif', SCW = fS ? '400' : 'italic 400';
    function Atlas(W, H) { this.c = canvas(W, H); this.g = this.c.getContext('2d'); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, W, H); this.W = W; this.H = H; this.x = this.y = this.h = 0; this.tx = 0; }
    Atlas.prototype.cell = function (w, h, fn, tall) {                       // tall ones share the first shelf
      if (tall) { var ox = this.x, oy = this.y, oh = this.h; this.x = this.tx; this.y = 0; this.h = 0; var r = this.cell(w, h, fn); this.tx = this.x; this.x = ox; this.y = oy; this.h = oh; return r; }
      if (this.x + w > this.W) { this.x = 0; this.y += this.h + 4; this.h = 0; } if (this.y + h > this.H) console.error('atlas full');
      var g = this.g, x = this.x, y = this.y; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); this.x += w + 4; this.h = Math.max(this.h, h);
      return { u0: x / this.W, v0: 1 - (y + h) / this.H, u1: (x + w) / this.W, v1: 1 - y / this.H, a: w / h };
    };
    function bent(g, P, px, col, lw) { // one glass tube: wide glow, coloured gas, white-hot middle
      g.save(); g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.shadowColor = col; [[.55, 1.1], [.22, .5]].forEach(function (k) { g.globalAlpha = .55; g.shadowBlur = px * k[0]; g.lineWidth = lw * k[1]; g.stroke(P); }); g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = lw; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = lw * .62; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.80)'; g.lineWidth = lw * .34; g.stroke(P); g.restore();
    }
    function glyph(P, ch, x, y, px) { var p = new Path2D(); GL[ch][1](p); P.addPath(p, new DOMMatrix([px, 0, 0, px, x, y])); }
    function neonV(s, font, col, px) { px *= .66; return atlas.cell(Math.ceil(px * 1.55), Math.ceil(px * 1.40 * s.length + px * .55), function (g, W) {  var P = new Path2D(); for (var i = 0; i < s.length; i++) glyph(P, s[i], W / 2 - GL[s[i]][0] * px / 2, px * (.47 + i * 1.40), px); bent(g, P, px, col, px * .105); }); }
    function neonH(s, col, px, gap) { var w = 0; s.split('').forEach(function (c) { w += GL[c][0] + gap; }); w = (w - gap) * px; return atlas.cell(Math.ceil(w + px * 1.1), Math.ceil(px * 2), function (g) { var P = new Path2D(), x = px * .55; s.split('').forEach(function (c) { glyph(P, c, x, px * .5, px); x += (GL[c][0] + gap) * px; }); bent(g, P, px, col, px * .12); }); }
    function Geo() { this.p = []; this.n = []; this.c = []; this.u = []; this.d = []; this.x = []; }
    Geo.prototype.vert = function (p, n, c, u, d) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.u.push(u[0], u[1]); if (d) this.d.push(d[0], d[1], d[2], d[3]); return this.p.length / 3 - 1; };
    Geo.prototype.quad = function (a, b, c, d, n, col, uv, ex, col2) { // a b (bottom) c d (top), ccw from outside; n one normal or [na, nb]
      var na = n[0].length ? n[0] : n, nb = n[0].length ? n[1] : n, t = col2 || col, i = this.vert(a, na, col, uv[0], ex); this.vert(b, nb, col, uv[1], ex); this.vert(c, nb, t, uv[2], ex); this.vert(d, na, t, uv[3], ex); this.x.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    Geo.prototype.add = function (g, m, col) {
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, v = new T.Vector3(), b = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m), i;
      for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (K) this.c.push(K.getX(i) * col[0], K.getY(i) * col[1], K.getZ(i) * col[2]); else this.c.push(col[0], col[1], col[2]); }
      if (g.index) for (i = 0; i < g.index.count; i++) this.x.push(b + g.index.getX(i)); else for (i = 0; i < P.count; i++) this.x.push(b + i);
    };
    Geo.prototype.geometry = function () { var g = new T.BufferGeometry(), f = T.Float32BufferAttribute; g.setAttribute('position', new f(this.p, 3)); g.setAttribute('normal', new f(this.n, 3)); g.setAttribute('color', new f(this.c, 3)); g.setAttribute('uv', new f(this.u, 2)); if (this.d.length) g.setAttribute('aRoom', new f(this.d, 4)); g.setIndex(this.x); return g; };
    Geo.prototype.box = function (x, y, z, w, h, d, col, yaw, tint) { // y = bottom; uv in metres
      var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), self = this; w /= 2; d /= 2;
      function P(a, b, e) { return [x + a * c + e * s, y + b, z - a * s + e * c]; } function N(a, b, e) { return [a * c + e * s, b, -a * s + e * c]; }
      function f(A, B, D, E, n, W, H) { self.quad(A, B, D, E, n, col, [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], undefined, tint); }
      f(P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d), N(0, 0, 1), 2 * w, h); f(P(w, 0, -d), P(-w, 0, -d), P(-w, h, -d), P(w, h, -d), N(0, 0, -1), 2 * w, h);
      f(P(w, 0, d), P(w, 0, -d), P(w, h, -d), P(w, h, d), N(1, 0, 0), 2 * d, h); f(P(-w, 0, -d), P(-w, 0, d), P(-w, h, d), P(-w, h, -d), N(-1, 0, 0), 2 * d, h);
      f(P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d), N(0, 1, 0), 2 * w, 2 * d); f(P(-w, 0, -d), P(w, 0, -d), P(w, 0, d), P(-w, 0, d), N(0, -1, 0), 2 * w, 2 * d);
    };
    var M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E4 = new T.Euler(), V3 = new T.Vector3(), S3 = new T.Vector3();
    var NEON; var wall = new Geo(), metal = new Geo(), trimG = new Geo(), glass = new Geo(), glow = new Geo(), tubes = new Geo(), letters = new Geo(), signG = new Geo(), boards = new Geo();
    function mat(x, y, z, ry, sx, sy, sz, rx, rz) { return new T.Matrix4().compose(V3.set(x, y, z), Q4.setFromEuler(E4.set(rx || 0, ry || 0, rz || 0, 'YXZ')), S3.set(sx || 1, sy || sx || 1, sz || sx || 1)); }
    function panel(G, cell, cx, cy, cz, yaw, h, k) { // a flat quad carrying an atlas cell, h metres tall
      var w = h * cell.a / 2, c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c]; function P(a, b) { return [cx + a * c, cy + b, cz - a * s]; }
      G.quad(P(-w, -h / 2), P(w, -h / 2), P(w, h / 2), P(-w, h / 2), n, [k, k, k], [[cell.u0, cell.v0], [cell.u1, cell.v0], [cell.u1, cell.v1], [cell.u0, cell.v1]]); return w * 2;
    }
    function halo(cx, cy, cz, yaw, w, h, col, k) { // soft pool of coloured light on the wall behind a sign
      var c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c], N = 8; function P(a, b) { return [cx + a * w * c, cy + b * h, cz - a * w * s]; }
      function L(a, b) { var r = Math.min(1, Math.hypot(a, b) * 2), e = (1 - r) * (1 - r) * (1 + 2 * r) * k; return [col[0] * e, col[1] * e, col[2] * e]; }
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { var a0 = i / N - .5, a1 = a0 + 1 / N, b0 = j / N - .5, b1 = b0 + 1 / N, o = glow.p.length / 3; [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].forEach(function (q) { glow.vert(P(q[0], q[1]), n, L(q[0], q[1]), [0, 0]); }); glow.x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }

    function nrgb(n) { return hex(NEON[n] || n); }
    function Path(cx, front, yaw, w, d, r, dir) {
      var segs = [], S = 0, hw = w / 2, rf = r[0], rg = r[1], rb = 0.3;
      function line(x0, z0, x1, z1, tag) { var L = Math.hypot(x1 - x0, z1 - z0); segs.push({ s: S, L: L, tag: tag, at: function (t) { var k = t / L; return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, -(z1 - z0) / L, (x1 - x0) / L]; } }); S += L; }
      function arc(x, z, R, a0, a1, tag) { var L = R * Math.abs(a1 - a0); segs.push({ s: S, L: L, arc: true, R: R, tag: tag, at: function (t) { var a = a0 + (a1 - a0) * t / L; return [x + R * Math.cos(a), z + R * Math.sin(a), Math.cos(a), Math.sin(a)]; } }); S += L; }
      // local frame: x right, z toward the street, front at z = 0; walked left side -> front -> right side -> back. angles in the x-z plane
      line(-hw, -d + rb, -hw, -rf, 'left'); arc(-hw + rf, -rf, rf, PI, PI / 2, 'cl'); line(-hw + rf, 0, hw - rg, 0, 'front'); arc(hw - rg, -rg, rg, PI / 2, 0, 'cr'); line(hw, -rg, hw, -d + rb, 'right'); arc(hw - rb, -d + rb, rb, 0, -PI / 2, 'br'); line(hw - rb, -d, -hw + rb, -d, 'back'); arc(-hw + rb, -d + rb, rb, -PI / 2, -PI, 'bl');
      this.segs = segs; this.S = S; this.cx = cx; this.front = front; this.dir = dir; this.w = w; this.d = d;
    }
    Path.prototype.world = function (x, z, nx, nz) { var k = this.dir; return [this.cx + x * k, this.front + z * k, nx * k, nz * k]; };
    Path.prototype.at = function (s) { var g = this.segs, i = 0; while (i < g.length - 1 && s > g[i].s + g[i].L + 1e-6) i++; var a = g[i].at(Math.max(0, s - g[i].s)); return this.world(a[0], a[1], a[2], a[3]); };
    Path.prototype.stops = function (s0, s1) { var o = [s0]; this.segs.forEach(function (g) { var e = g.s + g.L; if (g.s > s0 + 1e-4 && g.s < s1 - 1e-4) o.push(g.s); if (g.arc) { var n = Math.max(2, Math.ceil(g.L / g.R / 0.2)); for (var i = 1; i < n; i++) { var s = g.s + g.L * i / n; if (s > s0 + 1e-4 && s < s1 - 1e-4) o.push(s); } } if (e > s0 + 1e-4 && e < s1 - 1e-4 && o[o.length - 1] < e - 1e-4) o.push(e); }); o.push(s1); return o; };
    Path.prototype.seg = function (tag) { return this.segs.filter(function (g) { return g.tag === tag; })[0]; };
    // a bent slab from s0..s1, y0..y1, o0..o1 (offset outward). f: which faces ('f' front, 't' top, 'b' bottom, 'e' ends, 'i' inside)
    Path.prototype.slab = function (G, s0, s1, y0, y1, o0, o1, col, f, under) {
      f = f || 'ftbe'; var st = this.stops(s0, s1), i, a, b, self = this; function P(q, o, y) { return [q[0] + q[2] * o, y, q[1] + q[3] * o]; }
      var dk = under || [col[0] * 0.62, col[1] * 0.62, col[2] * 0.62];
      for (i = 0; i < st.length - 1; i++) {
        a = self.at(st[i] + 1e-5); b = self.at(st[i + 1] - 1e-5); var u0 = st[i], u1 = st[i + 1], na = [a[2], 0, a[3]], nb = [b[2], 0, b[3]];
        if (f.indexOf('f') >= 0) G.quad(P(a, o1, y0), P(b, o1, y0), P(b, o1, y1), P(a, o1, y1), [na, nb], col, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
        if (f.indexOf('i') >= 0) G.quad(P(b, o0, y0), P(a, o0, y0), P(a, o0, y1), P(b, o0, y1), [[-nb[0], 0, -nb[2]], [-na[0], 0, -na[2]]], col, [[u1, y0], [u0, y0], [u0, y1], [u1, y1]]);
        if (f.indexOf('t') >= 0) G.quad(P(a, o1, y1), P(b, o1, y1), P(b, o0, y1), P(a, o0, y1), [0, 1, 0], col, [[u0, o1], [u1, o1], [u1, o0], [u0, o0]]);
        if (f.indexOf('b') >= 0) G.quad(P(a, o0, y0), P(b, o0, y0), P(b, o1, y0), P(a, o1, y0), [0, -1, 0], dk, [[u0, o0], [u1, o0], [u1, o1], [u0, o1]]);
      }
      if (f.indexOf('e') >= 0) { a = this.at(s0 + 1e-5); b = this.at(s1 - 1e-5); var ta = [-a[3], 0, a[2]], tb = [b[3], 0, -b[2]];
        G.quad(P(a, o0, y0), P(a, o1, y0), P(a, o1, y1), P(a, o0, y1), ta, col, [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]); G.quad(P(b, o1, y0), P(b, o0, y0), P(b, o0, y1), P(b, o1, y1), tb, col, [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]); }
    };
    // neon tube along the path, with its glow on the wall above and below
    Path.prototype.neon = function (s0, s1, y, o, name, k, wallO, reach) {
      var c = nrgb(name), hot = [c[0] * k * .72 + .2, c[1] * k * .72 + .2, c[2] * k * .72 + .2]; this.slab(tubes, s0, s1, y - .025, y + .025, o - .02, o + .03, hot, 'ftb', hot);
      reach = reach || 1.1; wallO = wallO === undefined ? .012 : wallO; var z = [0, 0, 0], g = [c[0] * .30, c[1] * .30, c[2] * .30], m = [c[0] * .10, c[1] * .10, c[2] * .10], self = this;
      var st = this.stops(s0, s1), te = Math.min(1.1, (s1 - s0) / 3); [s0 + te, s0 + te * .45, s1 - te * .45, s1 - te].forEach(function (x) { if (st.every(function (y) { return Math.abs(y - x) > .02; })) st.push(x); }); st.sort(function (a, b) { return a - b; });
      function fade(s) { var k = Math.max(0, Math.min(1, (s - s0) / te, (s1 - s) / te)); return k * k * (3 - 2 * k); }
      [[y, y + reach * .35, g, m], [y + reach * .35, y + reach, m, z], [y - reach * .35, y, m, g], [y - reach, y - reach * .35, z, m]].forEach(function (b) { for (var i = 0; i < st.length - 1; i++) { var o0 = glow.p.length / 3; [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].forEach(function (q) { var e = self.at(st[q[0]] + (q[0] === i ? 1e-5 : -1e-5)), f = fade(st[q[0]]), c = b[2 + q[1]]; glow.vert([e[0] + e[2] * wallO, b[q[1]], e[1] + e[3] * wallO], [e[2], 0, e[3]], [c[0] * f, c[1] * f, c[2] * f], [0, 0]); }); glow.x.push(o0, o0 + 1, o0 + 2, o0, o0 + 2, o0 + 3); } });
      for (var s = s0 + 1; s < s1; s += 2.5) { var p = this.at(s); light(p[0] + p[2] * (o + .4), y, p[1] + p[3] * (o + .4), c, k * .16); }
    };
    Path.prototype.window = function (s0, s1, y0, y1, type, frame, mull) {
      var st = this.stops(s0, s1), W = s1 - s0, H = y1 - y0, seed = rnd(), i; type = type || 0;
      for (i = 0; i < st.length - 1; i++) { var a = this.at(st[i] + 1e-5), b = this.at(st[i + 1] - 1e-5), o = -.27, u0 = st[i] - s0, u1 = st[i + 1] - s0; glass.quad([a[0] + a[2] * o, y0, a[1] + a[3] * o], [b[0] + b[2] * o, y0, b[1] + b[3] * o], [b[0] + b[2] * o, y1, b[1] + b[3] * o], [a[0] + a[2] * o, y1, a[1] + a[3] * o], [[a[2], 0, a[3]], [b[2], 0, b[3]]], [1, 1, 1], [[u0, 0], [u1, 0], [u1, H], [u0, H]], [W, H, seed, type]); }
      var f = .055, z0 = -.27, z1 = -.19; this.slab(trimG, s0, s0 + f, y0, y1, z0, z1, frame, 'fe'); this.slab(trimG, s1 - f, s1, y0, y1, z0, z1, frame, 'fe'); this.slab(trimG, s0, s1, y1 - f, y1, z0, z1, frame, 'fb'); this.slab(trimG, s0, s1, y0, y0 + f, z0, z1, frame, 'ft');
      for (i = 1; i < mull; i++) { var m = s0 + W * i / mull; this.slab(trimG, m - .022, m + .022, y0, y1, z0, z1 - .02, frame, 'fe'); } if (!type) this.slab(trimG, s0, s1, y0 + H * .68, y0 + H * .68 + .04, z0, z1 - .02, frame, 'ftb');
    };
    var places = [];
    var bushG = {}; function bushGeo(leaves, big) {
      leaves = leaves || 200; big = big || 1; if (bushG[leaves]) return bushG[leaves]; var G = new Geo(); for (var i = 0; i < leaves; i++) { var th = rnd() * 2 * PI, y = Math.pow(rnd(), .7), r = Math.sqrt(1 - y * y * .8) * rr(.6, 1), x = Math.cos(th) * r, z = Math.sin(th) * r, n = new T.Vector3(x, y * .9 + .25, z).normalize(), t = new T.Vector3(rr(-1, 1), rr(-.2, 1), rr(-1, 1)).cross(n).normalize(), b = new T.Vector3().crossVectors(n, t), l = rr(.12, .24) * big, w = l * .46, d = (.35 + .65 * r) * rr(.7, 1.15), c = rnd() < .07 && r > .85 ? [.75, .06, .22] : [.045 * d, .105 * d, .03 * d], P = [x, y * .95, z], N = [n.x, n.y, n.z];
        function q(a, e, k) { return [P[0] + t.x * a + b.x * e + n.x * k, P[1] + t.y * a + b.y * e + n.y * k, P[2] + t.z * a + b.z * e + n.z * k]; } G.quad(q(0, -l, 0), q(w, 0, .02), q(0, l, .03), q(-w, 0, .02), N, c, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      return (bushG[leaves] = G.geometry());
    }
    function palmGeo(o) {
      var G = new Geo(), H = o.h, N = o.far ? 3 : 12, R = o.far ? 5 : 9, i, j, ring = [], lean = o.lean, cx = function (t) { return lean * (t * t * .8 + .2 * Math.sin(t * 2.5)); };
      for (i = 0; i <= N * 3; i++) { var t = i / (N * 3), r = o.r * (1.05 - .42 * t + .7 * Math.exp(-t * 16)) * (1 + (i % 2 ? .05 : -.04)), k = .72 + .28 * (i % 2); for (j = 0; j <= R; j++) { var a = j / R * 2 * PI; ring.push(G.vert([cx(t) + r * Math.cos(a), t * H, r * Math.sin(a)], [Math.cos(a), .1, Math.sin(a)], [.215 * k, .18 * k, .15 * k], [j / R, -t])); } }
      for (i = 0; i < N * 3; i++) for (j = 0; j < R; j++) { var b = i * (R + 1) + j; G.x.push(b, b + R + 1, b + R + 2, b, b + R + 2, b + 1); }
      var top = new T.Vector3(lean, H, 0), F = o.fronds, UP = new T.Vector3(0, 1, 0);
      if (o.shaft) { G.add(new T.CylinderGeometry(o.r * .5, o.r * .78, 1.3, 9), mat(lean * .97, H + .1, 0), [.13, .22, .07]); top.y += .7; }
      for (i = 0; i < (o.bare ? 0 : 7); i++) G.add(new T.SphereGeometry(.13, 7, 5), mat(top.x + .3 * Math.cos(i * 2.3), top.y - .28 - .1 * (i % 3), .3 * Math.sin(i * 2.3)), [.20, .15, .05]);
      for (i = 0; i < F; i++) {
        var fr = (i + .5) / F, az = i * 2.39996 + rr(-.2, .2), el = (1.32 - 1.75 * Math.pow(fr, .85)) + rr(-.08, .08), L = o.len * (.8 + .3 * Math.sin(fr * PI)) * rr(.92, 1.06), old = fr > .94, dir = new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), p = top.clone().addScaledVector(dir, .12), M = o.leaf, prev = null, twist = rr(-.5, .5);
        for (j = 0; j <= M; j++) {
          t = j / M; var side = new T.Vector3().crossVectors(dir, UP); if (side.lengthSq() < .001) side.set(1, 0, 0); side.normalize().applyAxisAngle(dir, twist * t); var nup = new T.Vector3().crossVectors(side, dir).normalize(), rw = .035 * (1 - t) + .006, g = old ? [.12, .09, .045] : [.10 + .05 * t, .16 + .03 * t, .045];
          var A = p.clone().addScaledVector(side, -rw), B = p.clone().addScaledVector(side, rw), Nn = [nup.x, nup.y, nup.z]; if (prev) G.quad(prev[0].toArray(), prev[1].toArray(), B.toArray(), A.toArray(), Nn, g, [[t, 0], [t, 0], [t, 0], [t, 0]]); prev = [A, B];
          if (j > M * .13) { var ll = o.ll * Math.pow(Math.sin(PI * (.12 + .86 * t)), .7) * (t > .97 ? .6 : 1), w = o.lw || .047; [-1, 1].forEach(function (s) {
            var d = side.clone().multiplyScalar(s).addScaledVector(dir, .55 + .8 * t).addScaledVector(nup, .30 + rr(-.12, .12)).normalize(), droop = .42 + .25 * rnd(), l = ll * rr(.86, 1.06), b0 = p.clone(), m = b0.clone().addScaledVector(d, l * .55), e = m.clone().addScaledVector(d, l * .45); m.y -= droop * l * .14; e.y -= droop * l * .62;
            var wd = dir.clone().multiplyScalar(w), ln = new T.Vector3().crossVectors(d, dir).multiplyScalar(-s).normalize().lerp(new T.Vector3(Math.cos(az) * .4, .8, Math.sin(az) * .4), .35).normalize(), v = rr(.75, 1.2), c = old ? [.10 * v, .078 * v, .042 * v] : [.05 * v, .10 * v, .026 * v], c2 = old ? c : [.10 * v, .135 * v, .032 * v], LN = [ln.x, ln.y, ln.z], o0 = G.vert(b0.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(b0.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(e.toArray(), LN, c2, [t, 1]); G.x.push(o0, o0 + 1, o0 + 3, o0, o0 + 3, o0 + 2, o0 + 2, o0 + 3, o0 + 4); }); }
          p.addScaledVector(dir, L / M); dir.y -= (o.grav * (1.1 - .35 * el) + t * .035) * (24 / M); dir.normalize();
        }
      }
      return G.geometry();
    }

