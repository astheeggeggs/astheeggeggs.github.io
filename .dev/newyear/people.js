/* people.js: the cast of GRANT THEFT AUTHOR (New Year's Day prototype), in two styles that share one realistic world.
 *
 *   var P = NYPeople(THREE, { style: 'box' | 'real', env: pmremTexture, detail: 1 });
 *   P.palmer(), P.reviewer(i) (i 0..8), P.npc(i) (0 postdoc, 1 research finance)
 *     -> { group (feet at y = 0, faces +z, about 1.8 tall), pose({ walk, speed, t, look }), info: { name, tris } }
 *   walk: the stride phase in radians (as in the game); speed: 0 stands, 1 or more walks; t: seconds (breathing, swaying);
 *   look: nothing, a yaw in radians, { yaw, pitch }, or a world point { x, y, z } to look at.
 *
 * Everything is made here, in code: no files, no likeness of anybody.
 *   CORE  : seeded noise, distance-field primitives, a sparse surface-nets mesher (fine where the face is, coarse elsewhere),
 *           ambient occlusion read straight from the distance field, painted canvas textures and normal maps.
 *   REAL  : one skeleton per person; head, hands, garments and shoes are distance fields turned into meshes in the pose they
 *           stand in, then skinned; hair is a few hundred combed ribbons. One mesh per material per person.
 *   BOX   : the game's boxMan(), same numbers, with bevels, weave, stitching, glass and leather.
 * Skin wraps the light round with a red shift (a cheap stand-in for light scattering under the skin): see skinMat().
 */
(function () {
'use strict';
window.NYPeople = function (THREE, opts) {
  opts = opts || {};
  var STYLE = opts.style || 'real', ENV = opts.env || null, Q = opts.detail || 1;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max;

  /* ================================================================ CORE: numbers */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function rngOf(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var HT = new Float32Array(4096); (function () { var r = rngOf(77); for (var i = 0; i < 4096; i++) HT[i] = r() * 2 - 1; })();
  function hsh(i, j, k) { return HT[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 5 & 4095]; }
  function noise(x, y, z) {                                        // value noise, -1..1
    var i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k;
    x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
    var a = lerp(lerp(hsh(i, j, k), hsh(i + 1, j, k), x), lerp(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), x), y);
    var b = lerp(lerp(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), x), lerp(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), x), y);
    return lerp(a, b, z);
  }
  function lut(ys, vs, n) {                                        // a smooth curve through points, sampled: f(y)
    n = n || 160; var a = ys[0], b = ys[ys.length - 1], T = new Float32Array(n + 1), i, k;
    for (i = 0; i <= n; i++) {
      var y = a + (b - a) * i / n; k = 0; while (k < ys.length - 2 && y > ys[k + 1]) k++;
      var h = ys[k + 1] - ys[k], t = (y - ys[k]) / h, m0 = k ? (vs[k + 1] - vs[k - 1]) / (ys[k + 1] - ys[k - 1]) : (vs[1] - vs[0]) / h, m1 = k < ys.length - 2 ? (vs[k + 2] - vs[k]) / (ys[k + 2] - ys[k]) : (vs[k + 1] - vs[k]) / h;
      var t2 = t * t, t3 = t2 * t; T[i] = (2 * t3 - 3 * t2 + 1) * vs[k] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * vs[k + 1] + (t3 - t2) * h * m1;
    }
    var s = n / (b - a);
    return function (y) { y = (y - a) * s; if (y <= 0) return T[0]; if (y >= n) return T[n]; var i = y | 0; y -= i; return T[i] + (T[i + 1] - T[i]) * y; };
  }

  /* ================================================================ CORE: distance fields */
  function smin(a, b, k) { var h = k - abs(a - b); if (h <= 0) return a < b ? a : b; return (a < b ? a : b) - h * h / (4 * k); }
  function smax(a, b, k) { var h = k - abs(a - b); if (h <= 0) return a > b ? a : b; return (a > b ? a : b) + h * h / (4 * k); }
  function ell(x, y, z, a, b, c) { var k0 = sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)); if (k0 < 1e-6) return -min(a, b, c); var k1 = sqrt(x * x / (a * a * a * a) + y * y / (b * b * b * b) + z * z / (c * c * c * c)); return k0 * (k0 - 1) / k1; }
  var capT = 0;
  function cap(x, y, z, ax, ay, az, bx, by, bz, r1, r2) {
    bx -= ax; by -= ay; bz -= az; x -= ax; y -= ay; z -= az;
    var t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1); capT = t;
    x -= bx * t; y -= by * t; z -= bz * t; return sqrt(x * x + y * y + z * z) - (r1 + (r2 - r1) * t);
  }
  function rbox(x, y, z, a, b, c, r) { x = abs(x) - a + r; y = abs(y) - b + r; z = abs(z) - c + r; var X = max(x, 0), Y = max(y, 0), Z = max(z, 0); return sqrt(X * X + Y * Y + Z * Z) + min(max(x, y, z), 0) - r; }

  /* ================================================================ CORE: the mesher
   * Surface nets on a rectilinear grid (each axis may be fine here and coarse there), evaluated only in blocks near the
   * surface, then every vertex is pushed onto the true surface along the gradient. A piece is plain arrays:
   * { pos, nor, uv, col, idx, si, sw } (si, sw: four bones and weights per vertex). */
  function axis(l) { var o = [l[0]], i, k; for (i = 1; i < l.length; i += 2) { var a = l[i - 1], b = l[i + 1], n = max(1, Math.round((b - a) / (l[i] / Q))); for (k = 1; k <= n; k++) o.push(a + (b - a) * k / n); } return new Float32Array(o); }
  function net(f, X, Y, Z, o) {
    o = o || {}; var nx = X.length, ny = Y.length, nz = Z.length, V = new Float32Array(nx * ny * nz).fill(NaN), I = new Int32Array(nx * ny * nz).fill(-1), B = 5, i, j, k, a, b, c;
    var pos = [], idx = [], cells = [], sxy = nx * ny, v = new Float32Array(8);
    function at(i, j, k) { var q = i + j * nx + k * sxy, d = V[q]; if (d !== d) V[q] = d = f(X[i], Y[j], Z[k]); return d; }
    for (c = 0; c < nz - 1; c += B) for (b = 0; b < ny - 1; b += B) for (a = 0; a < nx - 1; a += B) {
      var a1 = min(a + B, nx - 1), b1 = min(b + B, ny - 1), c1 = min(c + B, nz - 1), hx = (X[a1] - X[a]) / 2, hy = (Y[b1] - Y[b]) / 2, hz = (Z[c1] - Z[c]) / 2;
      if (abs(f(X[a] + hx, Y[b] + hy, Z[c] + hz)) > sqrt(hx * hx + hy * hy + hz * hz) * 1.8 + 0.004) continue;
      for (k = c; k < c1; k++) for (j = b; j < b1; j++) for (i = a; i < a1; i++) {
        var m = 0, n = 0, px = 0, py = 0, pz = 0, e;
        for (e = 0; e < 8; e++) { v[e] = at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2)); if (v[e] < 0) m |= 1 << e; }
        if (!m || m === 255) continue;
        for (e = 0; e < 8; e++) for (var ax = 1; ax < 8; ax <<= 1) if (!(e & ax) && (v[e] < 0) !== (v[e | ax] < 0)) {
          var t = v[e] / (v[e] - v[e | ax]); n++; px += (e & 1) + (ax === 1 ? t : 0); py += (e >> 1 & 1) + (ax === 2 ? t : 0); pz += (e >> 2) + (ax === 4 ? t : 0);
        }
        I[i + j * nx + k * sxy] = pos.length / 3; cells.push(i, j, k, m);
        pos.push(lerp(X[i], X[i + 1], px / n), lerp(Y[j], Y[j + 1], py / n), lerp(Z[k], Z[k + 1], pz / n));
      }
    }
    for (c = 0; c < cells.length; c += 4) {
      i = cells[c]; j = cells[c + 1]; k = cells[c + 2]; m = cells[c + 3]; var q = i + j * nx + k * sxy, s = m & 1;
      quad(s !== (m >> 1 & 1), j && k, q, q - nx, q - nx - sxy, q - sxy, s); quad(s !== (m >> 2 & 1), i && k, q, q - sxy, q - 1 - sxy, q - 1, s); quad(s !== (m >> 4 & 1), i && j, q, q - 1, q - 1 - nx, q - nx, s);
    }
    function quad(on, ok, p, q, r, s, inside) { if (!on || !ok) return; p = I[p]; q = I[q]; r = I[r]; s = I[s]; if (q < 0 || r < 0 || s < 0) return; if (!inside) idx.push(p, s, r, p, r, q); else idx.push(p, q, r, p, r, s); }
    var P = new Float32Array(pos), N = new Float32Array(pos.length), g = [0, 0, 0], eps = o.eps || 0.0012;
    for (i = 0; i < P.length; i += 3) {
      for (k = 0; k < 2; k++) { var d = grad(f, P[i], P[i + 1], P[i + 2], eps, g), L = clamp(d / max(0.35, g[3]), -0.006, 0.006); P[i] -= g[0] * L; P[i + 1] -= g[1] * L; P[i + 2] -= g[2] * L; }
      grad(f, P[i], P[i + 1], P[i + 2], o.neps || eps, g); N[i] = g[0]; N[i + 1] = g[1]; N[i + 2] = g[2];
    }
    return { pos: P, nor: N, idx: idx };
  }
  function grad(f, x, y, z, e, g) { e *= 0.7; var p = f(x + e, y - e, z - e), q = f(x - e, y - e, z + e), r = f(x - e, y + e, z - e), s = f(x + e, y + e, z + e), a = p - q - r + s, b = r + s - p - q, c = q + s - p - r, l = sqrt(a * a + b * b + c * c) || 1e-9; g[0] = a / l; g[1] = b / l; g[2] = c / l; g[3] = l / (4 * e); return (p + q + r + s) / 4; }
  /* occlusion: how much of the way out along the normal is taken up by something else */
  function occlude(p, f, hs, k) {
    var n = p.pos.length / 3, o = p.ao = p.ao || new Float32Array(n).fill(1);
    for (var i = 0; i < n; i++) { var j = i * 3, a = 0, w = 0; for (var h = 0; h < hs.length; h++) { var H = hs[h], d = f(p.pos[j] + p.nor[j] * H, p.pos[j + 1] + p.nor[j + 1] * H, p.pos[j + 2] + p.nor[j + 2] * H); a += clamp((H - d) / H, 0, 1.4) / (h + 1); w += 1 / (h + 1); } o[i] *= clamp(1 - k * a / w, 0.12, 1); }
    return p;
  }
  /* fills in what a piece lacks: colour (times occlusion), uv by a function (with the seam split), one bone or a function */
  function dress(p, o) {
    var n = p.pos.length / 3, i, t = [0, 0, 0, 0, 0, 0, 0, 0]; o = o || {};
    if (o.uv) { unwrap(p, o.uv); n = p.pos.length / 3; }
    if (!p.uv) p.uv = new Float32Array(n * 2);
    if (!p.col) { p.col = new Float32Array(n * 3); var c = o.color ? new THREE.Color(o.color) : null, r = c ? c.r : 1, g = c ? c.g : 1, b = c ? c.b : 1; for (i = 0; i < n; i++) { p.col[i * 3] = r; p.col[i * 3 + 1] = g; p.col[i * 3 + 2] = b; } }
    if (o.paint) for (i = 0; i < n; i++) { t[0] = p.col[i * 3]; t[1] = p.col[i * 3 + 1]; t[2] = p.col[i * 3 + 2]; o.paint(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], t); p.col[i * 3] = t[0]; p.col[i * 3 + 1] = t[1]; p.col[i * 3 + 2] = t[2]; }
    if (p.ao) for (i = 0; i < n; i++) { var a = p.ao[i], w = o.warm || 0; p.col[i * 3] *= Math.pow(a, 1 - w * 0.55); p.col[i * 3 + 1] *= a; p.col[i * 3 + 2] *= Math.pow(a, 1 + w * 0.15); }
    p.si = new Uint8Array(n * 4); p.sw = new Float32Array(n * 4);
    for (i = 0; i < n; i++) if (o.weigh) { o.weigh(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], t); for (var k = 0; k < 4; k++) { p.si[i * 4 + k] = t[k * 2]; p.sw[i * 4 + k] = t[k * 2 + 1]; } } else { p.si[i * 4] = o.bone || 0; p.sw[i * 4] = 1; }
    return p;
  }
  /* uv(x, y, z, t, part) writes u, v, part id, period of u: triangles that cross a part or a seam get their own vertices, as cloth does */
  function unwrap(p, f) {
    var n = p.pos.length / 3, uv = [], part = new Int8Array(n), id = p.idx, map = {}, ex = [], exuv = [], i, k, t = [0, 0, 0, 0], U = [0, 0, 0], V = [0, 0, 0];
    for (i = 0; i < n; i++) { f(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], t, -1); uv.push(t[0], t[1]); part[i] = t[2] || 0; }
    for (i = 0; i < id.length; i += 3) {
      var a = part[id[i]], b = part[id[i + 1]], c = part[id[i + 2]], q = b === c ? b : a, W = 0;
      for (k = 0; k < 3; k++) { var v = id[i + k]; if (part[v] === q) { U[k] = uv[v * 2]; V[k] = uv[v * 2 + 1]; if (!W) { f(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], t, q); W = t[3]; } } else { f(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], t, q); U[k] = t[0]; V[k] = t[1]; W = t[3]; } }
      var hi = max(U[0], U[1], U[2]), wrap = W && hi - min(U[0], U[1], U[2]) > W / 2;
      for (k = 0; k < 3; k++) { v = id[i + k]; var sh = wrap && hi - U[k] > W / 2 ? 1 : 0; if (part[v] === q && !sh) continue; var key = v * 16 + (q + 4) * 2 + sh; if (map[key] === undefined) { map[key] = n + ex.length; ex.push(v); exuv.push(U[k] + sh * W, V[k]); } id[i + k] = map[key]; }
    }
    function grow(a, s) { if (!a) return a; var b = new Float32Array(a.length + ex.length * s); b.set(a); for (var i = 0; i < ex.length; i++) for (var k = 0; k < s; k++) b[a.length + i * s + k] = a[ex[i] * s + k]; return b; }
    p.uv = new Float32Array(uv.concat(exuv)); if (ex.length) { p.pos = grow(p.pos, 3); p.nor = grow(p.nor, 3); p.ao = grow(p.ao, 1); p.col = grow(p.col, 3); if (p.keep) { p.keep = grow8(p.keep); } } function grow8(a) { var b = new Uint8Array(a.length + ex.length); b.set(a); for (var i = 0; i < ex.length; i++) b[a.length + i] = a[ex[i]]; return b; }
  }
  function cull(p, f, dep) {                                       // drops triangles buried deeper than dep inside another field, then unused vertices
    var n = p.pos.length / 3, h = new Uint8Array(n), id = p.idx, o = [], i, k, m = new Int32Array(n).fill(-1), keep = [];
    for (i = 0; i < n; i++) h[i] = f(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]) < -dep ? 1 : 0;
    for (i = 0; i < id.length; i += 3) if (!(h[id[i]] && h[id[i + 1]] && h[id[i + 2]])) for (k = 0; k < 3; k++) { var v = id[i + k]; if (m[v] < 0) { m[v] = keep.length; keep.push(v); } o.push(m[v]); }
    function pick(a, s) { if (!a) return a; var b = new Float32Array(keep.length * s); for (var i = 0; i < keep.length; i++) for (var k = 0; k < s; k++) b[i * s + k] = a[keep[i] * s + k]; return b; }
    p.pos = pick(p.pos, 3); p.nor = pick(p.nor, 3); p.ao = pick(p.ao, 1); p.col = pick(p.col, 3); p.uv = pick(p.uv, 2); p.idx = o; return p;
  }
  function fromGeo(g, m) {                                         // a three.js geometry (moved by m) as a piece
    if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); var n = g.attributes.position.count, id = [], i;
    if (g.index) id = Array.prototype.slice.call(g.index.array); else for (i = 0; i < n; i++) id.push(i);
    if (m && m.determinant() < 0) for (i = 0; i < id.length; i += 3) { var t = id[i]; id[i] = id[i + 1]; id[i + 1] = t; }
    return { pos: new Float32Array(g.attributes.position.array), nor: new Float32Array(g.attributes.normal.array), uv: g.attributes.uv ? new Float32Array(g.attributes.uv.array) : null, idx: id };
  }
  function movePiece(p, m) {                                       // a moved copy (mirrored if m mirrors)
    var q = { pos: new Float32Array(p.pos), nor: new Float32Array(p.nor), uv: p.uv && new Float32Array(p.uv), col: p.col && new Float32Array(p.col), ao: p.ao && new Float32Array(p.ao), idx: p.idx.slice() }, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), i;
    for (i = 0; i < q.pos.length; i += 3) { v.fromArray(q.pos, i).applyMatrix4(m).toArray(q.pos, i); v.fromArray(q.nor, i).applyMatrix3(nm).normalize().toArray(q.nor, i); }
    if (m.determinant() < 0) for (i = 0; i < q.idx.length; i += 3) { var t = q.idx[i]; q.idx[i] = q.idx[i + 1]; q.idx[i + 1] = t; }
    return q;
  }
  function gridPiece(nu, nv, f, o) {                               // f(u, v, out) -> a point; normals from neighbours
    var pos = [], uv = [], idx = [], t = [0, 0, 0], i, j;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { f(i / nu, j / nv, t); pos.push(t[0], t[1], t[2]); uv.push(i / nu, j / nv); }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = i + j * (nu + 1), b = a + 1, c = a + nu + 1, d = c + 1; if (o && o.flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    var su = 0, sv = 0, q = 3, mr = (nv >> 1) * (nu + 1), mc = nu >> 1; function D(a, b) { a *= 3; b *= 3; return sqrt((pos[a] - pos[b]) * (pos[a] - pos[b]) + (pos[a + 1] - pos[b + 1]) * (pos[a + 1] - pos[b + 1]) + (pos[a + 2] - pos[b + 2]) * (pos[a + 2] - pos[b + 2])); }
    for (i = 0; i < nu; i++) su += D(mr + i, mr + i + 1); for (j = 0; j < nv; j++) sv += D(mc + j * (nu + 1), mc + (j + 1) * (nu + 1)); for (i = 0; i < uv.length; i += 2) { uv[i] *= su; uv[i + 1] *= sv; }      // cloth is measured in metres
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return fromGeo(g);
  }
  /* levels of detail are extra index lists over the same vertices: vertices that share a cell (and a side) stand in for one another */
  function cluster(p, cell) {
    var n = p.pos.length / 3, map = new Map(), rep = new Int32Array(n), o = [], id = p.idx, i, P = p.pos, N = p.nor;
    for (i = 0; i < n; i++) { var a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2], s = abs(a) > abs(b) && abs(a) > abs(c) ? (a > 0 ? 0 : 1) : abs(b) > abs(c) ? (b > 0 ? 2 : 3) : (c > 0 ? 4 : 5), k = (((Math.floor(P[i * 3] / cell) + 200) * 400 + Math.floor(P[i * 3 + 1] / cell) + 100) * 500 + Math.floor(P[i * 3 + 2] / cell) + 200) * 48 + s * 8 + (Math.floor(p.uv[i * 2] / 0.4) & 7); if (p.keep && p.keep[i]) { var ce = cell * 0.7; k = -1 - ((((Math.floor(P[i * 3] / ce) + 200) * 400 + Math.floor(P[i * 3 + 1] / ce) + 100) * 500 + Math.floor(P[i * 3 + 2] / ce) + 200) * 48 + s * 8); } var r = map.get(k); if (r === undefined) { map.set(k, i); r = i; } rep[i] = r; }
    for (i = 0; i < id.length; i += 3) { a = rep[id[i]]; b = rep[id[i + 1]]; c = rep[id[i + 2]]; if (a !== b && b !== c && a !== c) o.push(a, b, c); } return o;
  }
  var CELL = { face: [0.0075, 0.017], skin: [0.014, 0.036], 'c:': [0.022, 0.044], plain: [0.009, 0.03], leather: [0.013, 0.034], eye: [0.004, 0.009], gloss: [0.0045, 0.012], metal: [0.004, 0.014] };
  if (STYLE === 'box') CELL = { skin: [0.075, 0.2], 'c:': [0.075, 0.2], leather: [0.05, 0.12], boxhair: [0.034, 0.12], gloss: [0.03, 0.09], plain: [0.03, 0.12], glass: [0.06, 0.12], shades: [0.06, 0.12], straw: [0.1, 0.25] };
  function joinPieces(l, skinned, key) {
    var n = 0, m = 0; l.forEach(function (p) { n += p.pos.length / 3; m += p.idx.length; });
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), S = new Uint8Array(n * 4), W = new Float32Array(n * 4), D = new Uint32Array(m), o = 0, k = 0;
    l.forEach(function (p) { P.set(p.pos, o * 3); N.set(p.nor, o * 3); if (p.uv) U.set(p.uv, o * 2); C.set(p.col, o * 3); if (skinned) { S.set(p.si, o * 4); W.set(p.sw, o * 4); } for (var i = 0; i < p.idx.length; i++) D[k++] = p.idx[i] + o; o += p.pos.length / 3; });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    if (skinned) { g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
    if (key) {
      var cl = CELL[key.slice(0, 4) === 'face' ? 'face' : key.slice(0, 2) === 'c:' ? 'c:' : key.slice(0, 3) === 'eye' ? 'eye' : key], L = [D.length], all = [D];
      [0, 1].forEach(function (q) { var out = [], off = 0; l.forEach(function (p) { var id = p.lod ? p.lod[q] : cl && p.idx.length > 240 ? cluster(p, cl[q]) : p.idx; for (var i = 0; i < id.length; i++) out.push(id[i] + off); off += p.pos.length / 3; }); L.push(out.length); all.push(out); });
      D = new Uint32Array(L[0] + L[1] + L[2]); D.set(all[0], 0); D.set(all[1], L[0]); D.set(all[2], L[0] + L[1]); g.userData.lod = [[0, L[0]], [L[0], L[1]], [L[0] + L[1], L[2]]];
    }
    g.setIndex(new THREE.BufferAttribute(D, 1)); if (key) g.setDrawRange(0, L[0]); return g;
  }

  /* ================================================================ CORE: canvas textures */
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function texOf(c, srgb, rep) { var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t; }
  function tileNoise(S, cells, seed) {                             // tileable value noise as an array, -1..1
    var r = rngOf(seed), G = new Float32Array(cells * cells), o = new Float32Array(S * S), i; for (i = 0; i < G.length; i++) G[i] = r() * 2 - 1;
    for (var y = 0; y < S; y++) { var fy = y / S * cells, j = fy | 0; fy -= j; fy = fy * fy * (3 - 2 * fy); var j1 = (j + 1) % cells; for (var x = 0; x < S; x++) { var fx = x / S * cells, k = fx | 0; fx -= k; fx = fx * fx * (3 - 2 * fx); var k1 = (k + 1) % cells; o[x + y * S] = lerp(lerp(G[k + j * cells], G[k1 + j * cells], fx), lerp(G[k + j1 * cells], G[k1 + j1 * cells], fx), fy); } }
    return o;
  }
  function normalTex(H, S, k, rep) {                               // height (array S x S) to a tangent-space normal map
    var c = canvas(S), x = c.getContext('2d'), d = x.createImageData(S, S), D = d.data;
    for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) {
      var a = (H[(i + 1) % S + j * S] - H[(i + S - 1) % S + j * S]) * k, b = (H[i + (j + S - 1) % S * S] - H[i + (j + 1) % S * S]) * k, l = 1 / sqrt(a * a + b * b + 1), q = (i + j * S) * 4;
      D[q] = (-a * l * 0.5 + 0.5) * 255; D[q + 1] = (-b * l * 0.5 + 0.5) * 255; D[q + 2] = (l * 0.5 + 0.5) * 255; D[q + 3] = 255;
    }
    x.putImageData(d, 0, 0); return texOf(c, false, rep);
  }
  var memo = {}; function once(k, f) { return memo[k] || (memo[k] = f()); }
  function css(c) { return '#' + ('00000' + (c >>> 0).toString(16)).slice(-6); }
  function rgba(c, a) { return 'rgba(' + (c >> 16 & 255) + ',' + (c >> 8 & 255) + ',' + (c & 255) + ',' + a + ')'; }

  /* ================================================================ CORE: skin that lets light in */
  var CH = THREE.ShaderChunk.lights_physical_pars_fragment;
  var SKINCH = CH.replace('vec3 irradiance = dotNL * directLight.color;', 'float ndl = dot( geometryNormal, directLight.direction ); vec3 wrapW = vec3( 0.19, 0.08, 0.05 ); vec3 irradiance = dotNL * directLight.color; vec3 softIrradiance = directLight.color * pow( clamp( ( ndl + wrapW ) / ( 1.0 + wrapW ), 0.0, 1.0 ), vec3( 1.0, 1.12, 1.18 ) );').replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += softIrradiance *');
  /* The sun is behind most of these people. A photographer would let it catch their edges and bounce a little light back from the front;
     so: a rim where cloth turns away from the eye towards the sun, and a weak fill from above the camera. */
  function lit(m, key, rim, fill, more) {
    m.onBeforeCompile = function (s) { if (more) more(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 vv_ = normalize( vViewPosition ); float nv_ = saturate( dot( normal, vv_ ) ); vec3 tint_ = mix( vec3( 0.35 ), diffuseColor.rgb, 0.6 );\n#if NUM_DIR_LIGHTS > 0\noutgoingLight += directionalLights[ 0 ].color * tint_ * ' + rim.toFixed(3) + ' * pow( 1.0 - nv_, 3.0 ) * saturate( dot( normal, directionalLights[ 0 ].direction ) + 0.45 );\n#endif\noutgoingLight += diffuseColor.rgb * vec3( 0.40, 0.33, 0.32 ) * ' + fill.toFixed(3) + ' * saturate( dot( normal, normalize( vec3( -0.5, 0.5, 0.85 ) ) ) ); }\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = function () { return 'nylit' + key; }; return m;
  }
  function skinMat(map, o) {
    var m = new THREE.MeshStandardMaterial({ map: map, vertexColors: true, roughness: (o && o.rough) || 0.52, metalness: 0, envMapIntensity: 1.12, normalMap: once('pores', pores), normalScale: new THREE.Vector2(0.24, 0.24) });
    if (o && o.roughMap) { m.roughness = 1; m.roughnessMap = o.roughMap; }
    return lit(m, 'skin' + (o && o.roughMap ? 'r' : ''), 0.17, 1.0, function (s) { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', STYLE === 'box' ? SKINCH.replace('vec3( 0.19, 0.08, 0.05 )', 'vec3( 0.10, 0.05, 0.03 )') : SKINCH); });
  }
  /* hair: lit from both sides alike (a ribbon has no back), and a little light comes through it;
   but the inside of the far side of a head of hair is in the dark, not in the sun that falls on its outside */
  function hairMat(o) {
    return lit(new THREE.MeshStandardMaterial(o), 'hair', 0.05, 0.9, function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <lights_physical_pars_fragment>', SKINCH.replace('vec3( 0.19, 0.08, 0.05 )', 'vec3( 0.45, 0.38, 0.30 )')).replace('#include <opaque_fragment>', 'outgoingLight *= mix( 0.5, 1.0, smoothstep( -0.45, 0.0, dot( normalize( vNormal ), normalize( vViewPosition ) ) ) );\n#include <opaque_fragment>'); });
  }
  function pores() {
    var S = 256, H = new Float32Array(S * S), a = tileNoise(S, 64, 5), b = tileNoise(S, 128, 6), c = tileNoise(S, 24, 7); for (var i = 0; i < H.length; i++) H[i] = -Math.pow(max(0, a[i]), 2) * 0.9 + b[i] * 0.22 + c[i] * 0.35;
    return normalTex(H, S, 1.6, 9);
  }

  /* ================================================================ REAL: the head
   * Head space: metres, eyes at y = 0, crown +0.122, chin -0.118, face towards +z, x mirrored with a slight asymmetry.
   * F: one face. wid, jaw, chin, brow, nose [length, width, bridge], lip, cheek, sag (age), neck, fem, lid (openness), frown. */
  var EX = 0.0318, EY = 0, EZ = 0.0728, ER = 0.0122;
  function headField(F) {
    var N = F.nose || [1, 1, 1], nl = N[0], nw = N[1], nb = N[2], fem = F.fem || 0, jw = (F.jaw || 1), ch = F.chin || 1, br = (F.brow === undefined ? 1 : F.brow), lp = F.lip || 1, ck = F.cheek || 1, sag = F.sag || 0, nk = F.neck || 1, fr = F.frown || 0, lid = F.lid === undefined ? 1 : F.lid, wid = F.wid || 1, fat = F.fat || 0;
    var ty = -0.041 * nl, tz = 0.1105 + 0.004 * (nl - 1) + (F.noseZ || 0);
    return function (x, y, z) {
      x = x / wid + 0.0011 * sin(y * 22 + 1.3) * (z > 0 ? 1 : 0); var ax = abs(x), d, e, t;
      // skull, face, jaw
      d = smin(ell(x, y - 0.029, z + 0.0125, 0.0745, 0.0885, 0.0965), ell(ax - 0.014, y - 0.044, z + 0.024, 0.0605, 0.072, 0.077), 0.03);
      d = smin(d, ell(x, y + 0.022, z - 0.024, 0.0605 + fat * 0.006, 0.083, 0.0625), 0.03);
      d = smin(d, cap(ax, y, z, 0.0475 * jw + fat * 0.006, -0.063, 0.004, 0.012 * jw, -0.1035, 0.066, 0.0155 + fat * 0.006, 0.0135), 0.034);
      d = smin(d, ell(ax - 0.034, y + 0.047, z - 0.054, 0.0215 + fat * 0.006, 0.03, 0.0245), 0.026);
      d = smin(d, ell(x, y + 0.1025, z - 0.0765, 0.0215 * ch * jw, 0.0155, 0.0155 * ch), 0.02);
      d = smin(d, ell(ax - 0.0465, y + 0.0245, z - 0.0555, 0.0185, 0.0135, 0.0205 * ck), 0.022);
      // neck
      e = cap(x, y, z, 0, -0.075, -0.024, 0, -0.2, -0.036, 0.0475 * nk, 0.054 * nk);
      e = smin(e, cap(ax, y, z, 0.052 * nk, -0.05, -0.03, 0.014, -0.195, 0.012, 0.007, 0.0065), 0.022);
      if (!fem) e = smin(e, ell(x, y + 0.146, z - 0.0195, 0.008, 0.013, 0.0085), 0.02);
      e = smin(e, cap(ax, y, z, 0.02, -0.175, -0.045, 0.13, -0.265, -0.035, 0.04 * nk, 0.034), 0.05);
      e = smin(e, ell(x, y + 0.345, z + 0.012, 0.15, 0.125, 0.098), 0.05);
      d = smin(d, e, 0.018);
      if (z > 0.028 && y > -0.13 && y < 0.07) {
        // brow ridge, temples, sockets
        d = smin(d, cap(ax, y, z, 0.011, 0.0165, 0.0855, 0.043, 0.0205, 0.0665, 0.0068, 0.0055), 0.012 + 0.006 * br) ;
        d = smax(d, -ell(ax - 0.0315, y + 0.0005, z - 0.1005, 0.0205, 0.0128, 0.0175 + 0.0022 * br), 0.013);
        // nose
        e = cap(x, y, z, 0, 0.0085, 0.0845 + 0.002 * nb, 0, ty + 0.008, tz - 0.004, 0.0058 * nw, 0.0072 * nw);
        d = smin(d, e, 0.011);
        d = smin(d, cap(x, y, z, 0, 0.004, 0.0775, 0, ty + 0.005, tz - 0.0165, 0.0085 * nw, 0.0125 * nw), 0.012);
        d = smin(d, ell(x, y - ty, z - tz + 0.003, 0.0098 * nw, 0.0088, 0.0098), 0.008);
        d = smin(d, ell(ax - 0.0118 * nw, y - ty + 0.0045, z - tz + 0.0135, 0.0068 * nw, 0.0072, 0.0098), 0.0055);
        d = smax(d, -ell(ax - 0.0064 * nw, y - ty + 0.0112, z - tz + 0.0085, 0.0034 * nw, 0.0042, 0.0056), 0.003);
        d = smax(d, -cap(ax, y, z, 0.0168 * nw, ty + 0.0015, tz - 0.016, 0.0178 * nw, ty - 0.006, tz - 0.019, 0.0012, 0.0012), 0.0045);
        // mouth: mound, lips, the line between them, philtrum, the hollow under the lower lip
        var my = -0.0715 - 0.003 * (nl - 1), c = ax / 0.0255; c = c > 1 ? 1 : c; var cy = my - 0.0026 * c * c * (0.35 + 1.9 * fr) + 0.0007 * (1 - c), cz = 0.0965 - 0.0135 * c * c + (F.mouthZ || 0);
        d = smin(d, ell(x, y - my, z - 0.0755, 0.031, 0.0225, 0.0185), 0.016);
        t = 1 - c * c; e = ax > 0.026 ? 0.02 : 0;
        var ul = sqrt((y - cy - 0.0033 * lp + 0.0011 * Math.exp(-ax * ax / 1.1e-5)) * (y - cy - 0.0033 * lp + 0.0011 * Math.exp(-ax * ax / 1.1e-5)) * 1.1 + (z - cz + 0.0012) * (z - cz + 0.0012) + e * e) - (0.0012 + 0.0032 * lp * t);
        var ll = sqrt((y - cy + 0.0042 * lp) * (y - cy + 0.0042 * lp) + (z - cz + 0.0016) * (z - cz + 0.0016) + e * e) - (0.0012 + 0.0042 * lp * t);
        d = smin(d, ul, 0.0042); d = smin(d, ll, 0.0045);
        e = sqrt((y - cy) * (y - cy) + (z - cz - 0.0018) * (z - cz - 0.0018) + (ax > 0.0265 ? (ax - 0.0265) * (ax - 0.0265) : 0)) - 0.0012; d = smax(d, -e, 0.0026);
        d = smax(d, -cap(x, y, z, 0, ty - 0.013, 0.1025, 0, my + 0.0095, 0.1035, 0.0022, 0.003), 0.0055);
        d = smax(d, -cap(ax, y, z, 0, my - 0.0165, 0.1015, 0.011, my - 0.0155, 0.0975, 0.003, 0.002), 0.01);
        // the fold from nose to mouth, and what age does
        d = smax(d, -cap(ax, y, z, 0.0185, ty + 0.001, 0.0945, 0.0318, my - 0.004, 0.0825, 0.0009 + 0.0014 * sag, 0.0002 + 0.0014 * sag), 0.0095);
        if (sag) { d = smax(d, -cap(ax, y, z, 0.021, -0.0135, 0.0915, 0.04, -0.0165, 0.0805, 0.0008 + 0.001 * sag, 0.0008), 0.006); d = smax(d, -cap(ax, y, z, 0.031, my - 0.007, 0.0845, 0.033, my - 0.025, 0.0775, 0.0007 + 0.001 * sag, 0.0007), 0.007); }
        // lids: a shell over the eyeball, cut by the almond
        var ex = ax - EX, ey = y - EY - ex * 0.07, u = ex / 0.0148, q = 1 - u * u, ez = z - EZ, rs;
        rs = sqrt(ex * ex + (y - EY) * (y - EY) + ez * ez);
        d = smin(d, rs - 0.0141, 0.0042);
        var up = (0.0049 * lid) * q * (1 - 0.18 * u) , lo = -0.0045 * (0.6 + 0.4 * lid) * q * (1 + 0.15 * u);
        // the crease above the lid
        e = abs(ey - up - 0.0036 + 0.0008 * u) ; t = sqrt(e * e + (rs - 0.0146) * (rs - 0.0146)) - 0.0005 + 0.012 * max(0, abs(u) - 0.55); d = smax(d, -t, 0.0022);
        t = max(ey - up, lo - ey, abs(u) - 1); d = smax(d, -max(t * 0.9, rs - 0.0172), 0.0011);
      }
      // ears
      if (ax > 0.05 && y < 0.04 && y > -0.06 && z > -0.05 && z < 0.03) {
        var a = ax - 0.0775, b = y + 0.0125, g = z + 0.0095; a -= 0.001; t = a * 0.95 + g * 0.312; g = g * 0.95 - a * 0.312; a = t; t = b * 0.985 + g * 0.17; g = g * 0.985 - b * 0.17; b = t; g -= b * 0.12;
        e = ell(a, b, g, 0.0062, 0.0315, 0.0188 - 0.1 * max(0, -b));
        e = smax(e, -ell(a - 0.0062, b - 0.004, g - 0.0005, 0.0055, 0.0232, 0.0125), 0.0028);
        e = smin(e, cap(a, b, g, 0.0012, 0.0125, -0.0065, 0.0005, -0.0085, -0.0078, 0.0024, 0.0026), 0.003);
        e = smax(e, -ell(a - 0.003, b + 0.0035, g - 0.003, 0.007, 0.0085, 0.0062), 0.003);
        e = smin(e, ell(a - 0.0015, b + 0.003, g - 0.0125, 0.003, 0.005, 0.0028), 0.003);
        d = smin(d, e, 0.0045);
      }
      return d * 0.94;
    };
  }
  var HV0 = -0.36, HVH = 0.5;                                       // the painted map: a turn round the head by half a metre up
  function headUV(x, y, z, t) { t[0] = Math.atan2(x, z + 0.01) / TAU + 0.5; t[1] = (y - HV0) / HVH; t[2] = 0; t[3] = 1; }
  var HL = { full: [0.083, 0.086, 0.062, 0.036, -0.004, -0.016, 0.014, 0.0, -0.05, -0.078], recede: [0.098, 0.112, 0.086, 0.05, 0.0, -0.014, 0.014, 0.0, -0.05, -0.078], ring: [0.3, 0.3, 0.3, 0.2, 0.026, 0.0, 0.016, 0.0, -0.05, -0.078], low: [0.074, 0.076, 0.062, 0.04, -0.008, -0.02, 0.012, -0.004, -0.055, -0.085] };
  function hairline(kind) { return lut([0, 0.42, 0.8, 1.05, 1.27, 1.42, 1.6, 1.95, 2.3, PI], HL[kind || 'full']); }
  function hairMask(L, x, y, z, soft) { var a = abs(Math.atan2(x, z + 0.01)); return ss(-(soft || 0.004), (soft || 0.004), y - L(a)); }

  function facePaint(F, C, seed) {                                  // C: { skin, lip, hair, stubble, brows, scalp }
    var W = C.size || 512, H = W, c = canvas(W, H), x = c.getContext('2d'), r = rngOf(seed), i, dk = C.dark || 0;
    function U(X, Y, Z) { return (Math.atan2(X, Z + 0.01) / TAU + 0.5) * W; } function V(Y) { return (1 - (Y - HV0) / HVH) * H; }
    var ph = W / TAU / 0.1, pv = H / HVH;                           // pixels per metre across the face, and up it
    x.fillStyle = css(C.skin); x.fillRect(0, 0, W, H);
    function blob(X, Y, Z, rx, ry, col, a) { [1, -1].forEach(function (s) { if (!X && s < 0) return; x.save(); x.translate(U(X * s, Y, Z), V(Y)); x.scale(rx * ph, ry * pv); var g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.55)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }); }
    var red = dk > 0.5 ? 0x7a2f1c : 0xc8452f, sh = dk > 0.5 ? 0x2a1208 : 0x8a4a3a;
    blob(0, 0.055, 0.08, 0.075, 0.045, dk > 0.5 ? 0xb07a4a : 0xf2cf9a, 0.22); blob(0.044, -0.034, 0.066, 0.036, 0.028, red, 0.26); blob(0, -0.041, 0.11, 0.02, 0.018, red, 0.3); blob(0, -0.103, 0.09, 0.03, 0.018, red, 0.12); blob(0.0775, -0.012, -0.008, 0.03, 0.045, red, 0.34);
    blob(EX, 0.0085, 0.08, 0.024, 0.008, sh, 0.26); blob(EX, -0.0095, 0.082, 0.021, 0.0075, dk > 0.5 ? 0x2a1410 : 0x86607a, 0.2 + (F.sag || 0) * 0.14); blob(EX - 0.0155, -0.002, 0.082, 0.006, 0.006, red, 0.3); blob(0, 0.018, 0.09, 0.012, 0.01, sh, 0.1);
    blob(0, -0.2, 0.05, 0.14, 0.09, red, 0.1);
    // mottling, pore by pore
    var d = x.getImageData(0, 0, W, H), D = d.data, n1 = tileNoise(W, 16, seed + 1), n2 = tileNoise(W, W / 8, seed + 2), n3 = tileNoise(W, W / 2, seed + 3);
    for (i = 0; i < W * H; i++) { var a = n1[i] * 4 + n2[i] * 3 + n3[i] * 3, b = n2[i] * 3 + n1[i] * 3; D[i * 4] += a; D[i * 4 + 1] += a - b; D[i * 4 + 2] += a - b * 0.7; } x.putImageData(d, 0, 0);
    if (C.freckles) for (i = 0; i < 260; i++) { var fx = (r() - 0.5) * 0.12, fy = -0.05 + r() * 0.12; x.fillStyle = rgba(dk > 0.5 ? 0x2a1208 : 0x9a5a34, 0.10 + r() * 0.2); x.beginPath(); x.ellipse(U(fx, fy, 0.075), V(fy), (0.0005 + r() * 0.0009) * ph, (0.0005 + r() * 0.0009) * pv, 0, 0, TAU); x.fill(); }
    // lines of thought
    if (F.sag) { x.lineCap = 'round'; for (i = 0; i < 4; i++) { var ly = 0.036 + i * 0.0095; x.strokeStyle = rgba(sh, 0.16 * F.sag); x.lineWidth = 0.0013 * pv; x.beginPath(); for (var lx = -0.04; lx <= 0.0401; lx += 0.005) x.lineTo(U(lx, 0, 0.08), V(ly - lx * lx * 2.2 + sin(lx * 210 + i * 2) * 0.0007)); x.stroke(); }
      [1, -1].forEach(function (s) { for (i = 0; i < 4; i++) { x.strokeStyle = rgba(sh, 0.2 * F.sag); x.lineWidth = 0.0009 * pv; x.beginPath(); x.moveTo(U(s * 0.049, 0, 0.068), V(-0.001 + (i - 1.5) * 0.002)); x.lineTo(U(s * 0.058, 0, 0.058), V(-0.001 + (i - 1.5) * 0.006)); x.stroke(); } x.strokeStyle = rgba(sh, 0.22 * F.sag); x.beginPath(); x.moveTo(U(s * 0.0055, 0, 0.09), V(0.014)); x.lineTo(U(s * 0.007, 0, 0.09), V(0.029)); x.stroke(); }); }
    // lips
    var N = F.nose || [1, 1, 1], my = -0.0715 - 0.003 * (N[0] - 1), lp = F.lip || 1, fr = F.frown || 0;
    function my2(X) { var c = min(1, abs(X) / 0.0255); return my - 0.0026 * c * c * (0.35 + 1.9 * fr) + 0.0007 * (1 - c); }
    for (var g = 0; g < 5; g++) { var gr = 1.18 - g * 0.07; x.fillStyle = rgba(C.lip, C.lipA || 0.22); x.beginPath(); for (i = -20; i <= 20; i++) { var X = i / 20 * 0.0262, q = 1 - X * X / 0.0262 / 0.0262; x.lineTo(U(X, 0, 0.095 - 14 * X * X), V(my2(X) + (0.0066 * lp * Math.pow(q, 0.8) - 0.0013 * Math.exp(-X * X / 1.2e-5)) * gr)); } for (i = 20; i >= -20; i--) { X = i / 20 * 0.0262; q = 1 - X * X / 0.0262 / 0.0262; x.lineTo(U(X, 0, 0.095 - 14 * X * X), V(my2(X) - 0.0088 * lp * Math.pow(q, 0.75) * gr)); } x.fill(); }
    x.strokeStyle = rgba(dk > 0.5 ? 0x1c0806 : 0x5a1c18, 0.6); x.lineWidth = 0.0013 * pv; x.beginPath(); for (i = -20; i <= 20; i++) { X = i / 20 * 0.027; x.lineTo(U(X, 0, 0.095 - 14 * X * X), V(my2(X))); } x.stroke();
    // stubble
    if (C.stubble) { blob(0, -0.095, 0.08, 0.085, 0.05, C.stubCol || C.hair, C.stubble * 0.3); blob(0.052, -0.07, 0.03, 0.045, 0.045, C.stubCol || C.hair, C.stubble * 0.26); blob(0, -0.0595, 0.1, 0.032, 0.0085, C.stubCol || C.hair, C.stubble * 0.34);
      for (i = 0; i < 9000 * (W / 512); i++) { var th = (r() - 0.5) * 2.9, sy = -0.145 + r() * 0.1, s2 = sin(th), lim = -0.05 - 0.018 * (1 - ss(0.55, 0.95, abs(th))) + 0.045 * ss(0.95, 1.35, abs(th)), mo = abs(th) < 0.3 && sy > -0.066 && sy < -0.052; if (r() > ss(-0.146, -0.108, sy) || (!mo && r() > ss(0.004, -0.012, sy - lim)) || (abs(th) < 0.27 && sy < -0.066 && sy > -0.085)) continue; x.fillStyle = rgba(C.stubCol || C.hair, (0.16 + r() * 0.34) * C.stubble); var px = (th / TAU + 0.5) * W; x.fillRect(px, V(sy), 1, 1 + r()); } }
    if (C.tache) { blob(0, -0.0585, 0.1, 0.036, 0.0095, C.tache, 0.62); blob(0.019, -0.0605, 0.09, 0.014, 0.008, C.tache, 0.4); }
    // eyebrows (under the real hairs) and the scalp under the hair
    [1, -1].forEach(function (s) { for (i = 0; i < 260; i++) { var t = r(), p = browAt(F, t), o = (r() - 0.5) * 0.0062 * (1 - t * 0.55); x.strokeStyle = rgba(C.brows, 0.085); x.lineWidth = 1; var bx = U(s * p[0], 0, p[2]), by = V(p[1] + o); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * (0.002 + r() * 0.003) * ph, by - (0.0025 * (1 - t) - 0.001) * pv); x.stroke(); } });
    if (C.scalp !== null) { var L = hairline(C.line); d = x.getImageData(0, 0, W, H); D = d.data; var hc = C.scalp || C.hair; for (i = 0; i < W * H * 0.5; i++) { var hy = HV0 + HVH * (1 - (i / W | 0) / H), ha = abs(((i % W) / W - 0.5) * TAU), hm = C.shave ? ss(-0.014, 0.034, hy - L(ha) - n1[i] * 0.012 - n2[i] * 0.004) : ss(-0.001, 0.02, hy - L(ha) - n2[i] * 0.004); if (ha > 1.3 && ha < 2.05 && hy < 0.026) hm = 0; hm *= C.shave || 0.72; D[i * 4] = lerp(D[i * 4], hc >> 16 & 255, hm); D[i * 4 + 1] = lerp(D[i * 4 + 1], hc >> 8 & 255, hm); D[i * 4 + 2] = lerp(D[i * 4 + 2], hc & 255, hm); } x.putImageData(d, 0, 0); for (i = 0; i < 16000 * W / 512; i++) { var u = r(), v = 0.01 + r() * 0.44, yy = HV0 + HVH * (1 - v), an = abs((u - 0.5) * TAU), m = ss(-0.004, 0.012, yy - L(an)); if (an > 1.3 && an < 2.05 && yy < 0.026) m = 0; if (r() > m) continue; x.strokeStyle = rgba(C.scalp || C.hair, C.shave ? 0.16 : 0.5); x.lineWidth = 1.5 * W / 512; x.beginPath(); x.moveTo(u * W, v * H); x.lineTo(u * W + (r() - 0.5) * 4, v * H + 5 * W / 512); x.stroke(); } }
    var t = texOf(c, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  function faceRough() { var S = 128, c = canvas(S), x = c.getContext('2d'); x.fillStyle = 'rgb(0,156,0)'; x.fillRect(0, 0, S, S); function V(y) { return (1 - (y - HV0) / HVH) * S; } [[0.5, 0.055, 0.12, 0.05, 104], [0.5, -0.03, 0.022, 0.035, 86], [0.5, -0.078, 0.05, 0.014, 92], [0.5, -0.105, 0.04, 0.016, 118], [0.4, -0.018, 0.03, 0.012, 118], [0.6, -0.018, 0.03, 0.012, 118]].forEach(function (b) { x.save(); x.translate(b[0] * S, V(b[1])); x.scale(b[2] * S, b[3] / HVH * S); var g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(0,' + b[4] + ',0,1)'); g.addColorStop(1, 'rgba(0,' + b[4] + ',0,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }); var t = texOf(c, false); t.wrapT = THREE.ClampToEdgeWrapping; return t; }
  function browAt(F, t) { var st = F.stern || 0, b = F.browY || 0; return [0.0125 + 0.0365 * t, 0.0175 + b + 0.0055 * sin(min(1, t * 1.25) * PI * 0.62) - 0.0065 * t * t - st * 0.0075 * (1 - t) * (1 - t) + st * 0.0022 * t, 0.0945 - 0.004 * t - 0.021 * t * t]; }

  /* ---------------------------------------------------------------- hair: combed ribbons grown over the skull */
  var HK = 1;                                                       // hair economy for the crowd: fewer, broader ribbons
  function shade(c, k) { var o = new THREE.Color(c); return [o.r * k, o.g * k, o.b * k]; }
  function hairPiece(f, o) {
    var L1 = [], L2 = [], rk = 0; if (HK < 1) { var oo = o; o = {}; for (var kk in oo) o[kk] = oo[kk]; o.n = o.n * HK; o.w = o.w / Math.pow(HK, 0.7); }                                        // o: n, len, seg, w, root(r) -> [x,y,z]|null, dir(x,y,z,r,t) -> [dx,dy,dz], lift [min,max], rise, cols, wild
    var r = rngOf(o.seed || 1), P = [], N = [], Uv = [], C = [], D = [], g = [0, 0, 0, 0], S = o.seg || 6, cols = o.cols.map(function (c) { return shade(c, 1); }), n = 0, tries = 0, thin = o.w < 0.0042, oq = [0, 0, 0, 0, 0, 0];
    while (n < o.n && tries++ < o.n * 12) {
      var p = o.root(r); if (!p) continue; var x = p[0], y = p[1], z = p[2], k, i; for (k = 0; k < 3; k++) { var d = grad(f, x, y, z, 0.002, g); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
      n++; var len = o.len * (1 - (o.vary === undefined ? 0.4 : o.vary) * r()), st = len / S, h = lerp(o.lift[0], o.lift[1], r() * r()), w = o.w * (0.55 + r() * 0.75), cc = cols[Math.floor(r() * cols.length)], sh = 0.86 + r() * 0.24, u0 = r(), base = P.length / 3, vx = 0, vy = 0, vz = 0, rx = r() - 0.5, ry = r() - 0.5, rz = r() - 0.5, tw = (r() - 0.5) * (o.flat ? 0.35 : 0.9), ph = r() * TAU, wl = o.wild || 0;
      for (i = 0; i <= S; i++) {
        var t = i / S, q = o.dir(x, y, z, r, t); d = grad(f, x, y, z, 0.002, g);
        var cu = o.curl ? o.curl : 0, ox = q[0] + rx * wl + cu * sin(ph + i * 1.7), oy = q[1] + ry * wl + cu * cos(ph + i * 1.7), oz = q[2] + rz * wl + cu * sin(ph * 2 + i * 1.3);
        var ho = (o.shape ? o.shape(t, x, y, z) : Math.sqrt(min(1, t * 3))) * h + (i ? 0.0012 : -0.002), dn = ox * g[0] + oy * g[1] + oz * g[2]; if (dn < 0 && d < ho + 0.01 || !o.free) { ox -= dn * g[0]; oy -= dn * g[1]; oz -= dn * g[2]; }
        var l = sqrt(ox * ox + oy * oy + oz * oz) || 1; ox /= l; oy /= l; oz /= l; if (i) { ox = vx * 0.45 + ox * 0.55; oy = vy * 0.45 + oy * 0.55; oz = vz * 0.45 + oz * 0.55; } vx = ox; vy = oy; vz = oz;
        var sx = oy * g[2] - oz * g[1], sy = oz * g[0] - ox * g[2], sz = ox * g[1] - oy * g[0]; l = sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= l; sy /= l; sz /= l; sx += g[0] * tw * 0.5; sy += g[1] * tw * 0.5; sz += g[2] * tw * 0.5;
        var push = o.free ? (d < ho ? ho - d : 0) : ho - d, wx = x + g[0] * push, wy = y + g[1] * push, wz = z + g[2] * push, ww = w * (t < 0.2 ? 0.2 + t * 4 : 1 - Math.pow(t, 2.2) * 0.86) / 2, nn = o.flat || 0.55;
        P.push(wx - sx * ww, wy - sy * ww, wz - sz * ww, wx + sx * ww, wy + sy * ww, wz + sz * ww);
        N.push(g[0] - sx * nn, g[1] - sy * nn, g[2] - sz * nn, g[0] + sx * nn, g[1] + sy * nn, g[2] + sz * nn); Uv.push(u0, t * len * 14, u0 + w * 26, t * len * 14);
        var a = sh * (0.5 + 0.5 * min(1, t * 2.2)) * (0.62 + 0.38 * clamp((ho - o.lift[0]) / max(1e-4, o.lift[1] - o.lift[0]) * 1.6 + 0.2, 0, 1)); C.push(cc[0] * a, cc[1] * a, cc[2] * a, cc[0] * a, cc[1] * a, cc[2] * a);
        if (i) { var b = base + i * 2; D.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); }
        if (thin) { /* see below */ } else if (i && !(i & 1)) { b = base + i * 2; if (n % 4) L1.push(b - 4, b - 3, b + 1, b - 4, b + 1, b); if (!(n & 1) && !(i & 3)) L2.push(b - 8, b - 7, b + 1, b - 8, b + 1, b); } else if (i === S && S > 1) { b = base + i * 2; L1.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); }
        x = wx + ox * st; y = wy + oy * st; z = wz + oz * st; if (o.grav) y -= o.grav * st * t;
      }
      if (thin && n % 3 === 0) { var B0 = P.length / 3, steps = 0; for (i = 0; i <= S; i += i + 2 > S && i < S ? S - i : 2) { b = (base + i * 2) * 3; for (k = 0; k < 3; k++) { var m0 = (P[b + k] + P[b + 3 + k]) / 2, hw = (P[b + 3 + k] - P[b + k]) / 2 * 2.7; oq[k] = m0 - hw; oq[3 + k] = m0 + hw; } P.push(oq[0], oq[1], oq[2], oq[3], oq[4], oq[5]); for (k = 0; k < 6; k++) { N.push(N[b + k]); C.push(C[b + k]); } b = (base + i * 2) * 2; Uv.push(Uv[b], Uv[b + 1], Uv[b] + 0.12, Uv[b + 3]); if (steps++) { b = P.length / 3 - 2; L1.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); if (n % 6 === 0) L2.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); } } }
    }
    for (i = 0; i < N.length; i += 3) { l = sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    return { pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(Uv), col: new Float32Array(C), idx: D, lod: [L1, S < 4 ? L1 : L2] };
  }
  function strandTex() {                                            // fine strands across a ribbon: albedo streaks and a matching normal map
    var S = 256, H = new Float32Array(S * S), r = rngOf(9), c = canvas(S), x = c.getContext('2d'), i, j, col = new Float32Array(S), w = tileNoise(S, 6, 3);
    for (i = 0; i < S; i++) col[i] = r() * 0.6 + 0.4 * sin(i * 0.9 + r());
    var d = x.createImageData(S, S); for (j = 0; j < S; j++) for (i = 0; i < S; i++) { var u = (i + w[i + j * S] * 2.2 + S) % S, a = u | 0, v = lerp(col[a], col[(a + 1) % S], u - a); H[i + j * S] = v; var q = (i + j * S) * 4, b = Math.min(255, 214 + v * 48); d.data[q] = b; d.data[q + 1] = b; d.data[q + 2] = b; d.data[q + 3] = 255; }
    x.putImageData(d, 0, 0); return { map: texOf(c, true), nor: normalTex(H, S, 0.55) };
  }
  function scalpRoot(L, o) {                                        // a random root inside a hairline
    o = o || {}; return function (r) {
      var u = r() * 2 - 1, a = r() * TAU, s = sqrt(1 - u * u), x = s * sin(a) * 0.075, y = 0.031 + u * 0.092, z = -0.0125 + s * cos(a) * 0.098; if (y < -0.085) return null;
      var an = abs(Math.atan2(x, z + 0.01)); if (y < L(an) + (o.in || 0) + (r() - 0.6) * 0.007) return null; if (an > 1.35 && an < 1.95 && y < 0.014) return null; if (o.only && !o.only(x, y, z, r)) return null; return [x, y, z];
    };
  }

  /* ---------------------------------------------------------------- eyes */
  function eyeTex(col) {
    var W = 256, H = 512, c = canvas(W, H), x = c.getContext('2d'), r = rngOf(col & 1023), i, g = x.createLinearGradient(0, 0, 0, H); function row(a) { return a / PI * H; }
    g.addColorStop(0, '#dcd4cd'); g.addColorStop(0.24, '#d6cac2'); g.addColorStop(0.36, '#c9a598'); g.addColorStop(1, '#b06a5a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (i = 0; i < 26; i++) { x.strokeStyle = 'rgba(170,50,40,' + (0.06 + r() * 0.14) + ')'; x.lineWidth = 0.7; var X = r() * W, Y = row(1.25); x.beginPath(); x.moveTo(X, Y); while (Y > row(0.62 + r() * 0.2)) { X += (r() - 0.5) * 9; Y -= 6; x.lineTo(X, Y); } x.stroke(); }
    var o = new THREE.Color(col), R = row(0.5); g = x.createLinearGradient(0, 0, 0, R * 1.08); var lt = '#' + o.clone().multiplyScalar(1.7).getHexString(), md = '#' + o.getHexString(), dk = '#' + o.clone().multiplyScalar(0.22).getHexString();
    g.addColorStop(0, lt); g.addColorStop(0.45, lt); g.addColorStop(0.75, md); g.addColorStop(0.92, dk); g.addColorStop(1, 'rgba(60,50,50,0)'); x.fillStyle = g; x.fillRect(0, 0, W, R * 1.08);
    for (i = 0; i < 240; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(255,240,210,.16)' : 'rgba(10,10,20,.2)'; X = r() * W; x.beginPath(); x.moveTo(X, R * 0.35); x.lineTo(X + (r() - 0.5) * 5, R * (0.6 + r() * 0.32)); x.stroke(); }
    x.fillStyle = '#050508'; x.fillRect(0, 0, W, row(0.19)); g = x.createLinearGradient(0, row(0.19), 0, row(0.23)); g.addColorStop(0, '#050508'); g.addColorStop(1, 'rgba(5,5,8,0)'); x.fillStyle = g; x.fillRect(0, row(0.19), W, row(0.05)); return texOf(c, true);
  }
  function eyePiece(s, lk, wid) {
    var g = new THREE.SphereGeometry(ER, 22, 20), P = g.attributes.position, v = new THREE.Vector3(), i, a;
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); a = Math.acos(clamp(v.y / ER, -1, 1)); if (a < 0.52) v.multiplyScalar(1 + 0.075 * (1 - a * a / 0.27)); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
    var m = new THREE.Matrix4().makeRotationX(PI / 2); m.premultiply(new THREE.Matrix4().makeRotationY(s * 0.03 + (lk || 0))); m.setPosition(s * EX * (wid || 1), EY, EZ); var p = fromGeo(g, m);
    p.ao = new Float32Array(p.pos.length / 3); for (i = 0; i < p.ao.length; i++) p.ao[i] = 1 - 0.72 * ss(-0.001, 0.0052, p.pos[i * 3 + 1]) - 0.2 * ss(0.007, 0.013, abs(p.pos[i * 3] - s * EX * (wid || 1))); return p;
  }
  function lashes(F, s, col) {
    var lid = F.lid === undefined ? 1 : F.lid, wid = F.wid || 1, k = F.fem ? 1.4 : 0.5; return dress(gridPiece(12, 2, function (u, v, o) { var e = (u * 2 - 1) * 0.98, q = 1 - e * e, y = 0.0049 * lid * q * (1 - 0.18 * e) + e * 0.0148 * 0.07, x = e * 0.0148, z = sqrt(max(0, 0.0147 * 0.0147 - x * x - y * y)); o[0] = s * (EX + x + v * e * 0.002) * wid; o[1] = EY + y - 0.0006 + v * 0.0011 * k * (0.4 + q); o[2] = EZ + z + v * 0.0028 * k * (0.35 + q); }), { color: col, bone: 4 });
  }
  /* ================================================================ REAL: the body
   * Rest pose = the way the person stands (arms placed per person), so nothing is stretched when they stand still.
   * Bones: 0 hips 1 spine 2 chest 3 neck 4 head; s = +1 side: 5 upper arm 6 forearm 7 hand; s = -1: 8 9 10;
   * legs s = +1: 11 thigh 12 shin 13 foot; s = -1: 14 15 16. Bone axes stay parallel to the world's. */
  var HO = [0, 1.677, 0.012], HS = 1.055;                           // where the head sits, and its size
  var PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
  var ARMS = {                                                      // upper-arm and forearm directions for s = +1, palm normal, finger curl
    hang: { u: [0.17, -1, -0.05], f: [0.06, -1, 0.24], p: [-1, 0, -0.25], c: 'relax' },
    clip: { u: [0.15, -1, 0.1], f: [-0.62, 0.12, 0.9], p: [0.1, 1, 0.1], c: 'flat', prop: 1 },
    pen: { u: [0.24, -1, 0.12], f: [-0.02, 0.72, 0.72], p: [-0.75, -0.25, 0.5], c: 'pinch', prop: 1 },
    hip: { u: [0.78, -0.86, -0.3], f: [-0.86, -0.42, 0.42], p: [-0.5, 0, -0.8], c: 'flat', prop: 1 },
    pocket: { u: [0.3, -1, -0.12], f: [-0.2, -1, 0.3], p: [-1, 0, -0.2], c: 'relax', prop: 1 },
    strap: { u: [0.2, -1, 0.12], f: [-0.38, 0.92, 0.42], p: [-0.6, 0.1, -0.9], c: 'grip', prop: 1 }
  };
  function norm3(v, k) { var l = (k || 1) / sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] * l, v[1] * l, v[2] * l]; }

  function bodyOf(D) {
    var fem = D.fem || 0, b = D.build || {}, sw = (b.sh || 1) * (fem ? 0.157 : 0.181), wa = b.waist || 1, hp = b.hip || 1, be = b.belly || 0, lm = b.limb || 1, B = {};
    var Y = [0.70, 0.80, 0.90, 0.98, 1.08, 1.18, 1.30, 1.38, 1.45, 1.52];
    var RX = fem ? [0.16, 0.176, 0.178, 0.161, 0.131 * wa, 0.136 * wa, 0.147, 0.145, 0.12, 0.06] : [0.155, 0.165, 0.168, 0.158, 0.147 * wa, 0.153 * wa, 0.172, 0.17, 0.14, 0.066];
    var RZ = fem ? [0.10, 0.116, 0.118, 0.102, 0.09, 0.094, 0.104, 0.102, 0.082, 0.055] : [0.10, 0.112, 0.113, 0.103, 0.098, 0.106, 0.119, 0.114, 0.09, 0.058];
    for (var i = 0; i < 4; i++) { RX[i] *= hp; RZ[i] *= (1 + hp) / 2; } var bz = be * 0.05; RZ[3] += bz * 0.8; RZ[4] += bz; RZ[5] += bz * 0.8; RX[4] += be * 0.02; RX[3] += be * 0.012;
    B.rx = lut(Y, RX); B.rz = lut(Y, RZ); B.cz = lut(Y, [-0.018, -0.02, -0.02, -0.008 + bz * 0.6, 0.0 + bz, 0 + bz * 0.8, -0.002, -0.008, -0.018, -0.022]);
    B.fem = fem; B.lm = lm; B.bust = fem ? (b.bust || 1) : 0;
    var J = B.J = []; J[0] = [0, 0.95, 0]; J[1] = [0, 1.06, 0]; J[2] = [0, 1.24, -0.01]; J[3] = [0, 1.50, -0.025]; J[4] = [0, 1.60, -0.012];
    [1, -1].forEach(function (s, k) {
      var A = ARMS[(k ? D.armR : D.armL) || 'hang'], o = 5 + k * 3, u = norm3(A.u, 0.283), f = norm3(A.f, 0.25), l = 11 + k * 3;
      J[o] = [s * sw, 1.412, -0.016]; J[o + 1] = [J[o][0] + s * u[0], J[o][1] + u[1], J[o][2] + u[2]]; J[o + 2] = [J[o + 1][0] + s * f[0], J[o + 1][1] + f[1], J[o + 1][2] + f[2]];
      J[l] = [s * 0.088, 0.915, -0.004]; J[l + 1] = [s * (fem ? 0.084 : 0.096), 0.50, 0.006]; J[l + 2] = [s * (fem ? 0.088 : 0.105), 0.088, -0.026];
    });
    B.sw = sw; B.arm = [ARMS[D.armL || 'hang'], ARMS[D.armR || 'hang']];
    /* the torso with ease e all round */
    B.torso = function (x, y, z, e) {
      var a = B.rx(y) + e, c = B.rz(y) + e, X = x / a, Z = (z - B.cz(y)) / c; X *= X; Z *= Z; var q = sqrt(sqrt(X * X + Z * Z + 1.25 * X * Z)), d = (q - 1) * (X > Z ? a : c) * 0.92; d = smax(d, y - 1.515 - e * 0.6, 0.035);
      var ax = abs(x); if (y > 1.25) d = smin(d, cap(ax, y, z, 0.04, 1.468, -0.036, sw - 0.014, 1.414, -0.018, 0.04 + e, 0.044 * (0.6 + 0.4 * lm) + e), 0.045);
      if (fem && y > 1.1) d = smin(d, ell(ax - 0.062, y - 1.262, z - 0.072, 0.058 + e, 0.06 + e, 0.05 * B.bust + e), 0.045);
      if (!fem && y > 1.1) d = smin(d, ell(ax - 0.07, y - 1.32, z - 0.068, 0.075 + e * 0.6, 0.055 + e * 0.6, 0.032 + e * 0.6), 0.05);
      return d;
    };
    /* one arm: writes armT (0 shoulder, 1 elbow, 2 wrist) */
    B.armF = function (k, x, y, z, e0, e1, e2) {
      var o = 5 + k * 3, a = J[o], b = J[o + 1], c = J[o + 2], d1 = cap(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], 0.0475 * lm + e0, 0.039 * lm + e1), t1 = capT, d2 = cap(x, y, z, b[0], b[1], b[2], c[0], c[1], c[2], 0.0395 * lm + e1, 0.0265 * (0.5 + 0.5 * lm) + e2), t2 = capT;
      B.t = t1 >= 0.999 || d2 < d1 ? 1 + t2 : t1; return smin(d1, d2, 0.018);
    };
    B.skinArm = function (k, x, y, z) { var d = B.armF(k, x, y, z, 0, 0, 0), o = 5 + k * 3, b = J[o + 1], c = J[o + 2]; d = smin(d, cap(x, y, z, lerp(b[0], c[0], 0.12), lerp(b[1], c[1], 0.12), lerp(b[2], c[2], 0.12) + 0.006, lerp(b[0], c[0], 0.42), lerp(b[1], c[1], 0.42), lerp(b[2], c[2], 0.42), 0.0375 * lm, 0.03 * lm), 0.02); return d; };
    B.legF = function (k, x, y, z, e0, e1, e2) {
      var o = 11 + k * 3, a = J[o], b = J[o + 1], c = J[o + 2], s = k ? -1 : 1, d = cap(x, y, z, a[0], a[1] - 0.02, a[2], b[0], b[1], b[2], 0.082 * (0.5 + 0.5 * hp) + e0, 0.056 * lm + e1), t = capT;
      var d2 = cap(x, y, z, b[0], b[1], b[2], c[0], c[1], c[2], 0.054 * lm + e1, 0.037 + e2); B.t = d2 < d ? 1 + capT : t; d = smin(d, d2, 0.02);
      d = smin(d, ell(x - s * 0.098, y - 0.36, z + 0.022, 0.046 * lm + e1, 0.105, 0.048 * lm + e1), 0.03); return d;
    };
    B.pelvis = function (x, y, z, e) { var d = B.torso(x, y, z, e); d = smax(d, 0.80 - y, 0.05); return smin(d, ell(abs(x) - 0.062, y - 0.885, z + 0.062, 0.076 * hp + e, 0.082 + e, 0.064 + e), 0.04); };
    B.solid = function (x, y, z) {                                  // everything, roughly: for occlusion
      var d = 9; if (y > 0.94) d = B.torso(x, y, z, 0.015); if (y > 0.6) d = min(d, B.armF(0, x, y, z, 0.012, 0.01, 0.006), B.armF(1, x, y, z, 0.012, 0.01, 0.006)); if (y < 1) d = min(d, B.legF(0, x, y, z, 0.012, 0.016, 0.022), B.legF(1, x, y, z, 0.012, 0.016, 0.022));
      if (y > 1.4) d = min(d, ell(x, y - 1.7, z - 0.01, 0.074, 0.11, 0.095), cap(x, y, z, 0, 1.5, -0.02, 0, 1.6, -0.01, 0.054, 0.05)); return min(d, y + 0.0);
    };
    /* bone weights at a point; part: 0 torso, 1 / 2 arms, 3 legs */
    B.weigh = function (x, y, z, t, mode) {
      var i; for (i = 0; i < 8; i++) t[i] = 0;
      var kN = x > 0 ? 0 : 1, dN; if (mode === 'leg' || (mode === 'top' && y < 0.98 && ((dN = B.armF(kN, x, y, z, 0.01, 0.01, 0.01)) > 0.035 || dN > B.torso(x, max(y, 0.8), z, 0.02)))) {
        var L = mode === 'top' ? ss(-0.12, 0.12, x) : ss(-0.03, 0.03, x), h = 1 - ss(0.86, 1.0, y); if (mode === 'top') h *= 0.8; var k = 1 - ss(0.43, 0.57, y), f = 1 - ss(0.06, 0.12, y), o = L > 0.5 ? 11 : 14;
        if (y > 0.6) { t[0] = 0; t[1] = 1 - h; t[2] = 11; t[3] = h * L; t[4] = 14; t[5] = h * (1 - L); } else { t[0] = o; t[1] = 1 - k; t[2] = o + 1; t[3] = k * (1 - f); t[4] = o + 2; t[5] = k * f; } return;
      }
      var dT = B.torso(x, y, z, 0.01), kA = x > 0 ? 0 : 1, dA = B.armF(kA, x, y, z, 0.01, 0.01, 0.01), T = B.t, w = mode === 'arm' ? 1 : ss(-0.016, 0.022, dT - dA); if (T < 0.3) w *= ss(-0.06, 0.1, abs(x) - sw + 0.03 + (1.45 - y) * 0.4);
      var bo = 5 + kA * 3;
      if (w > 0.02) { var e = ss(0.86, 1.16, T), hnd = ss(1.93, 2, T); t[0] = 2; t[1] = 1 - w; t[2] = bo; t[3] = w * (1 - e); t[4] = bo + 1; t[5] = w * e * (1 - hnd); t[6] = bo + 2; t[7] = w * e * hnd; }
      else { var a = ss(0.98, 1.12, y), c = ss(1.12, 1.27, y); t[0] = 0; t[1] = 1 - a; t[2] = 1; t[3] = a - c; t[4] = 2; t[5] = c; }
    };
    return B;
  }

  /* ---------------------------------------------------------------- garments. G: ease, hem, sleeve (0..2, 0 none), sease, flare, sflare, open(y) half-width or 0, vee (depth of a V), fold (m), seed */
  var gT = 0, gA = 0, gB = 0, tA = 0, tB = 0;
  function topField(B, G) {
    var J = B.J, e = G.ease, F = G.fold || 0, sd = G.seed || 0, se = G.sease === undefined ? e : G.sease, fl = G.flare || 0, sf = G.sflare || 0, SL = G.sleeve, sb = G.seam || 0.04;
    var cut = [0, 1].map(function (k) { var o = 5 + k * 3, i = SL > 1 ? 1 : 0, a = J[o + i], b = J[o + i + 1], t = SL - i, d = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), d[0], d[1], d[2]]; });
    function arm(k, x, y, z) {
      var d = B.armF(k, x, y, z, se * 0.7, se + sf * 0.5, se + sf), t = B.t, c = cut[k]; if (SL <= 1 && t > 1) t = 1;
      if (F && d < 0.05) { var o = 5 + k * 3, el = Math.exp(-(t - 1) * (t - 1) / 0.09), an = Math.atan2(z - J[o][2] - (y - J[o][1]) * 0.1, x - J[o][0]); d += F * ss(-0.05, 0.4, t) * (0.7 * noise(t * 4 + sd, an * 1.1, k * 9.1) + (0.25 + 1.1 * el) * (abs(noise(t * 10 + an * 1.5, an * 1.3 - t * 3, sd + k * 5)) * 2 - 0.7)); }
      d = smax(d, (x - c[0]) * c[3] + (y - c[1]) * c[4] + (z - c[2]) * c[5], 0.004); return SL <= 1 ? (t < 0.02 ? d : d) : d;
    }
    var F0 = function (x, y, z) {
      var ld = G.over && y < 1.07 && y > G.hem - 0.05 ? G.over(x, y, z) - 0.0095 - 0.05 * max(0, 1.0 - y) : 9, h = max(0, 1.12 - y), d = B.torso(x, max(y, 0.72), z, e + fl * h), k;
      if (F && d < 0.06) { var an = Math.atan2(x, z), lo = ss(1.35, 0.9, y); d += F * (1.1 * noise(an * 2.4 + y * 2.5 + sd, y * 4.2, sd) * (0.5 + lo) + (0.5 + 0.6 * lo) * (abs(noise(an * 3.6 - y * 6.5 * (x > 0 ? 1 : -1), y * 6 + an * 0.8, sd + 7)) * 2 - 0.7)); if (fl > 0.05) d += h * 0.035 * sin(an * 13 + noise(an * 2, y * 2, sd) * 2.4); }
      if (ld < 0.1) d = smin(d, ld, 0.03); gT = d; gA = SL ? arm(0, x, y, z) : 9; tA = B.t; gB = SL ? arm(1, x, y, z) : 9; tB = B.t;
      if (SL) { k = 0.003 + sb * (1 - ss(0.02, 0.32, tA)); d = smin(d, gA, k); k = 0.003 + sb * (1 - ss(0.02, 0.32, tB)); d = smin(d, gB, k); }
      d = smax(d, y - (G.top || 1.508) + 0.6 * max(0, z + 0.03), 0.006); d = smax(d, G.hem - y, 0.003);
      if (G.open) { var o = G.open(y); if (o > 0) d = smax(d, -max(abs(x - (G.skew || 0) * (1.4 - y)) - o, 0.03 - z), 0.0045); }
      if (G.neck) d = smax(d, -ell(x, y - G.neck[0], z - G.neck[1], G.neck[2], G.neck[3], G.neck[4]), 0.004);
      return d;
    };
    F0.cut = cut; return F0;
  }
  function topUV(B, f) {
    return function (x, y, z, t, q) {
      f(x, y, z); var zc = z - B.cz(y) + 0.01; if (q < 0) q = gA < gT && gA < gB ? 1 : gB < gT ? 2 : zc < 0 ? 3 : 0; t[2] = q;
      if (!q || q === 3) { t[0] = (x + (x > 0 ? 1 : -1) * max(0, B.rz(y) - abs(zc)) * 0.8) * (q ? -1 : 1) + q * 0.17; t[1] = y - (q ? -1 : 1) * 0.8 * zc; t[3] = 0; return; }
      var o = 2 + q * 3, a = B.J[o], b = B.J[o + 1], s = q === 1 ? 1 : -1, T = q === 1 ? tA : tB; if (T > 1) { a = b; b = B.J[o + 2]; }
      var ab = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), al = (x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2], u = clamp(T > 1 ? T - 1 : T, 0, 1), px = x - lerp(a[0], b[0], u), pz = z - lerp(a[2], b[2], u), py = y - lerp(a[1], b[1], u); if (abs(b[1] - a[1]) < 0.12) px = py;
      t[0] = Math.atan2(px * s, pz) * 0.06 + 0.31 * q; t[1] = 1.44 - al - (T > 1 ? 0.283 : 0); t[3] = TAU * 0.06;
    };
  }
  /* trousers. L: ease [thigh, knee, hem], hem (y of the hem), fold, waist */
  function legField(B, L) {
    var e = L.ease, F = L.fold || 0, sd = L.seed || 0;
    return function (x, y, z) {
      var d = B.pelvis(x, y, z, L.we || 0.003), a, b;
      a = B.legF(0, x, y, z, e[0], e[1], e[2]); b = B.legF(1, x, y, z, e[0], e[1], e[2]); var g = min(a, b);
      if (F && min(d, g) < 0.05) { var k = x > 0 ? 0 : 1, c = B.J[12 + k * 3], an = Math.atan2(x - c[0], z - lerp(-0.02, 0.0, y / 0.5)), kn = Math.exp(-(y - 0.49) * (y - 0.49) / 0.012), st = L.hem < 0.2 ? ss(0.24, 0.07, y) : 0, cr = Math.exp(-(y - 0.84) * (y - 0.84) / 0.006);
        g += F * (0.22 * noise(an * 1.5 + sd, y * 1.6, k * 7) + (0.02 + 0.6 * kn + 1.3 * st + 0.8 * cr) * (abs(noise(y * (13 + 18 * st) + an * 1.6 * (k ? 1 : -1), an * 1.3 - y * 5, sd + k * 3)) * 2 - 0.7)); }
      gT = 9; gA = a; gB = b; d = smin(d, smin(a, b, 0.012), 0.03); if (g !== min(a, b)) d += g - min(a, b);
      d = smax(d, L.hem - y, 0.003); return smax(d, y - (L.waist || 1.03), 0.004);
    };
  }
  function legUV(B) { return function (x, y, z, t, q) { if (q < 0) q = x > 0 ? 1 : 2; t[2] = q; var c = B.J[12 + (q - 1) * 3]; t[0] = Math.atan2(x - c[0], z + 0.01) * 0.08 + (q - 1) * 0.17; t[1] = y + (q - 1) * 0.21; t[3] = TAU * 0.08; }; }

  /* ---------------------------------------------------------------- hands. Canonical: wrist at 0, fingers to -y, palm to -x, thumb to +z */
  var CURL = { relax: [0.28, 0.42, 0.3, 0.1], grip: [1.05, 1.15, 0.7, 0.5], pinch: [0.95, 0.85, 0.5, 0.7], flat: [0.08, 0.12, 0.08, -0.05] };
  function handPiece(kind, fem, lo) {
    var hq = lo ? 1.5 : 1; return once('hand' + kind + fem + hq, function () {
      var c = CURL[kind], Fz = [0.0295, 0.0098, -0.0098, -0.0275], Ln = [0.07, 0.078, 0.073, 0.057], seg = [], i, k, s = fem ? 0.9 : 1, th = fem ? 0.88 : 1;
      for (i = 0; i < 4; i++) { var x = 0, y = -0.086 + (i === 3 ? 0.008 : i === 0 ? 0.002 : 0), z = Fz[i], a = 0, l = [], tw = i * 0.05; for (k = 0; k < 3; k++) { a += c[k] * (1 + tw * 1.5) - (k ? 0 : 0.05); var L = Ln[i] * [0.45, 0.3, 0.25][k], nx = x - sin(a) * L, ny = y - cos(a) * L; l.push([x, y, z, nx, ny, z - (i - 1.4) * 0.0014, 0.0086 - k * 0.0008, 0.0081 - k * 0.0009]); x = nx; y = ny; } seg.push(l); }
      var o = c[3], T = [[-0.003, -0.02, 0.026, -0.012 - o * 0.012, -0.052, 0.05 - o * 0.012, 0.0145, 0.0112], [-0.012 - o * 0.012, -0.052, 0.05 - o * 0.012, -0.02 - o * 0.028, -0.084, 0.055 - o * 0.028, 0.0104, 0.0082]];
      function f(x, y, z) {
        x /= s; y /= s; z /= s; var d = cap(x, y, z * 0.8, 0, 0.03, 0, 0, 0.0, 0, 0.0235 * th, 0.0225 * th), e, i, k;
        d = smin(d, rbox(x + 0.001, y + 0.05, z - 0.001, 0.0128 * th, 0.041, 0.0375 * (1 + (y + 0.05) * -1.2), 0.0125 * th), 0.02); d = smin(d, ell(x + 0.007, y + 0.04, z - 0.022, 0.0115, 0.027, 0.015), 0.012);
        for (i = 0; i < 4; i++) { var g = 9; for (k = 0; k < 3; k++) { e = seg[i][k]; g = smin(g, cap(x, y, z, e[0], e[1], e[2], e[3], e[4], e[5], e[6] * th, e[7] * th), 0.0025); } d = smin(d, g, y > -0.094 ? 0.0065 : 0.0016); }
        e = min(cap(x, y, z, T[0][0], T[0][1], T[0][2], T[0][3], T[0][4], T[0][5], T[0][6] * th, T[0][7] * th), 9); d = smin(d, e, 0.013); e = T[1]; d = smin(d, cap(x, y, z, e[0], e[1], e[2], e[3], e[4], e[5], e[6] * th, e[7] * th), 0.004);
        return smax(d * s, y - 0.025, 0.003);
      }
      var p = net(f, axis([-0.1, .0042 * hq * Q, 0.03]), axis([-0.175, .0044 * hq * Q, 0.035]), axis([-0.05, .0038 * hq * Q, 0.075]), { eps: 0.0008 }); occlude(p, f, [0.004, 0.01, 0.022], 0.7); return p;
    });
  }
  function handMatrix(B, k) {
    var o = 5 + k * 3, s = k ? -1 : 1, A = B.arm[k], a = B.J[o + 1], b = B.J[o + 2], d = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), Y = new THREE.Vector3(-d[0], -d[1], -d[2]), X = new THREE.Vector3(-s * s * A.p[0], -s * A.p[1], -s * A.p[2]); if (A.c === 'relax') Y.set(-d[0] * 0.8, -d[1], -d[2] * 0.45).normalize();
    X.addScaledVector(Y, -X.dot(Y)).normalize(); var Z = new THREE.Vector3().crossVectors(X, Y), m = new THREE.Matrix4().makeBasis(X, Y, Z); m.setPosition(b[0], b[1], b[2]); return m.multiply(new THREE.Matrix4().makeScale(s, 1, 1));
  }

  /* ---------------------------------------------------------------- shoes: ankle joint above 0, toe to +z */
  function shoePiece(kind) {
    return once('shoe' + kind, function () {
      var tr = kind === 'trainer', w = tr ? 1.06 : 0.98;
      function f(x, y, z) {
        var cx = 0.006 * sin(clamp((z + 0.07) / 0.27, 0, 1) * PI) , X = (x - cx) / w, d = cap(X, y * 1.0, z, 0, 0.052, -0.03, 0, 0.043, 0.115, 0.036, 0.04); d = smin(d, ell(X, y - 0.036, z - 0.135, 0.046, 0.034, 0.066), 0.03); d = smin(d, ell(X, y - 0.06, z + 0.034, 0.0345, 0.055, 0.041), 0.02); d = smin(d, cap(X, y, z, 0, 0.1, -0.022, 0, 0.066, 0.05, 0.034, 0.03), 0.025);
        d = smax(d, y - (tr ? 0.108 : 0.092) + (z > 0 ? 0 : 0), 0.004); d = smax(d, 0.014 - y, 0.004);
        var sx = abs(X) - lerp(0.037, 0.0465, ss(-0.06, 0.13, z)) - (tr ? 0.004 : 0.002), L = z > 0.12 ? sqrt(max(0, sx + 0.046) * max(0, sx + 0.046) + (z - 0.12) * (z - 0.12) * 0.62) - 0.046 : z < -0.03 ? sqrt(max(0, sx + 0.037) * max(0, sx + 0.037) + (z + 0.03) * (z + 0.03) * 0.72) - 0.037 : sx;
        var so = smax(L, abs(y - (tr ? 0.0135 : 0.0085)) - (tr ? 0.0135 : 0.0085), 0.005); if (!tr && z > 0.0 && z < 0.05) so = max(so, 0.004 - y); return min(d, so);
      }
      var p = net(f, axis([-0.062, .0068 * Q, 0.068]), axis([-0.004, .0048 * Q, 0.045, .0085 * Q, 0.125]), axis([-0.095, .0085 * Q, 0.21]), {}); occlude(p, f, [0.006, 0.02], 0.7); return p;
    });
  }
  function shoes(B, bag, kind, col, sole) {
    var c = new THREE.Color(col), so = new THREE.Color(sole), h = kind === 'trainer' ? 0.027 : 0.017;
    [1, -1].forEach(function (s, k) {
      var J = B.J[13 + k * 3], m = new THREE.Matrix4().makeRotationY(s * 0.17); m.setPosition(J[0], 0, J[2]); m.multiply(new THREE.Matrix4().makeScale(s * (B.fem ? 0.9 : 1), 1, B.fem ? 0.9 : 1)); var src = shoePiece(kind), p = movePiece(src, m), i, o = { bone: 13 + k * 3 };
      p.col = new Float32Array(p.pos.length); for (i = 0; i < p.pos.length; i += 3) { var q = src.pos[i + 1] < h ? so : c; p.col[i] = q.r; p.col[i + 1] = q.g; p.col[i + 2] = q.b; } bag.add(kind === 'trainer' ? 'plain' : 'leather', dress(p, o));
      for (i = 0; i < (kind === 'trainer' ? 5 : 3); i++) { var z = 0.028 + i * 0.0155, g = new THREE.TorusGeometry(0.021, 0.0024, 5, 10, PI * 0.9); g.rotateZ(PI * 0.05); g.rotateX(0.5); g.scale(1, 0.55, 1); g.translate(0.004, 0.0925 - i * 0.0064, z + 0.014); bag.add('plain', dress(fromGeo(g, m.clone()), { color: kind === 'trainer' ? 0xf4f1ea : 0x1c1512, bone: 13 + k * 3 })); }
    });
  }
  /* ================================================================ CLOTH: fabrics and the shared materials (both styles)
   * Neutral fabrics take their colour from the vertices, so people share them; prints carry their own colours. */
  function weaveH(S, kind) {                                        // the height of the threads
    var H = new Float32Array(S * S), i, j, r = rngOf(4), sl = tileNoise(S, 32, 8), hf = tileNoise(S, S / 4, 9);
    for (j = 0; j < S; j++) for (i = 0; i < S; i++) {
      var v, P = kind === 'knit' ? 16 : kind === 'tweed' ? 8 : kind === 'twill' ? 8 : 4;
      if (kind === 'twill') v = sin((i + j) / P * TAU) * 0.6 + 0.25 * sin((i - j) / P * TAU * 2);
      else if (kind === 'knit') { var u = (i % P) / P, w = ((j + (u < 0.5 ? u : 1 - u) * P * 0.9) % P) / P; v = sin(w * PI) * 0.8 + abs(sin(u * TAU)) * 0.7 - 0.6; }
      else { var a = sin(i / P * TAU), b = sin(j / P * TAU), c = ((i / P * 2 | 0) + (j / P * 2 | 0)) & 1; v = c ? abs(a) : abs(b); if (kind === 'tweed') v += hf[i + j * S] * 0.6; }
      H[i + j * S] = v + sl[i + j * S] * (kind === 'linen' ? 0.9 : 0.3);
    } return H;
  }
  function wrinkleH(S, seed) {                                      // soft creases: ridges of warped noise, sampled smoothly so that no contour lines appear
    var a = tileNoise(S, 4, seed), b = tileNoise(S, 7, seed + 1), w = tileNoise(S, 3, seed + 2), v = tileNoise(S, 5, seed + 3), H = new Float32Array(S * S);
    function at(T, x, y) { x = (x % S + S) % S; y = (y % S + S) % S; var i = x | 0, j = y | 0, i1 = (i + 1) % S, j1 = (j + 1) % S; x -= i; y -= j; return lerp(lerp(T[i + j * S], T[i1 + j * S], x), lerp(T[i + j1 * S], T[i1 + j1 * S], x), y); }
    for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) { var q = i + j * S, X = i + w[q] * S * 0.09, Y = j + v[q] * S * 0.09, r = 1 - abs(at(a, X, Y)), s = 1 - abs(at(b, Y + 40, X)); H[q] = Math.pow(r, 4) * 5.4 * (0.45 + 0.55 * v[q]) + Math.pow(s, 4) * 2.6 * (0.45 + 0.55 * w[q]); } return H;
  }
  function neutral(S, kind) {                                       // the pale thread colour of a neutral fabric
    var c = canvas(S), x = c.getContext('2d'), d = x.createImageData(S, S), H = weaveH(S, kind), n = tileNoise(S, 16, 31), h = tileNoise(S, S / 2, 32), r = rngOf(12), k = kind === 'tweed' ? 52 : kind === 'linen' ? 26 : 16;
    var row = [], col = []; for (var i = 0; i < S; i++) { row.push(r() - 0.5); col.push(r() - 0.5); }
    for (i = 0; i < S * S; i++) { var s = kind === 'linen' ? (row[i / S | 0] + col[i % S]) * 34 : 0, v = clamp(226 + H[i] * k * 0.5 + n[i] * 7 + h[i] * k * 0.6 + s, 0, 255); d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }
  /* a holiday shirt for a statistician: fronds, hibiscus, and the odd bell curve */
  function printTex(S, o) {
    var c = canvas(S), x = c.getContext('2d'), r = rngOf(o.seed), i, k; x.fillStyle = css(o.bg); x.fillRect(0, 0, S, S); x.lineCap = 'round';
    function tiled(X, Y, R, f) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var cx = X + a * S, cy = Y + b * S; if (cx < -R || cy < -R || cx > S + R || cy > S + R) continue; x.save(); x.translate(cx, cy); f(); x.restore(); } }
    function frond(R, ang, col) { x.rotate(ang); x.strokeStyle = css(col); for (var q = 0; q <= 1; q += 0.055) { var px = q * R, py = -sin(q * 1.6) * R * 0.22, ln = R * 0.42 * sin(min(1, q + 0.18) * PI) + R * 0.05; [1, -1].forEach(function (s) { x.lineWidth = R * 0.034; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + ln * 0.35, py + s * ln * 0.5, px + ln * 0.8, py + s * ln * 0.85); x.stroke(); }); } x.lineWidth = R * 0.03; x.beginPath(); x.moveTo(0, 0); for (q = 0; q <= 1; q += 0.1) x.lineTo(q * R, -sin(q * 1.6) * R * 0.22); x.stroke(); }
    function flower(R, ang, col, eye) { x.rotate(ang); for (var p = 0; p < 5; p++) { x.save(); x.rotate(p * TAU / 5); var g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, css(eye)); g.addColorStop(0.35, css(col)); g.addColorStop(1, css(col)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(R * 0.15, -R * 0.75, R * 0.95, -R * 0.75, R, -R * 0.08); x.bezierCurveTo(R * 1.02, R * 0.42, R * 0.42, R * 0.42, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = R * 0.02; for (var l = -2; l < 3; l++) { x.beginPath(); x.moveTo(R * 0.2, -R * 0.03); x.lineTo(R * 0.85, l * R * 0.13 - R * 0.1); x.stroke(); } x.restore(); } x.strokeStyle = css(o.pistil || 0xffe08a); x.lineWidth = R * 0.06; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(R * 0.3, -R * 0.3, R * 0.62, -R * 0.36); x.stroke(); }
    function bell(R, ang, col) { x.rotate(ang); x.strokeStyle = css(col); x.lineWidth = R * 0.05; x.beginPath(); for (var q = -1; q <= 1.001; q += 0.05) x.lineTo(q * R, -Math.exp(-q * q * 6) * R * 0.95); x.stroke(); x.beginPath(); x.moveTo(-R * 1.05, R * 0.05); x.lineTo(R * 1.05, R * 0.05); x.stroke(); x.fillStyle = rgba(col, 0.35); x.beginPath(); x.moveTo(R * 0.55, R * 0.02); for (q = 0.55; q <= 1; q += 0.05) x.lineTo(q * R, -Math.exp(-q * q * 6) * R * 0.95); x.lineTo(R, R * 0.02); x.fill(); }
    function put(n, md, R0, R1, f) { var pts = [], t = 0; while (pts.length < n && t++ < n * 60) { var X = r() * S, Y = r() * S; if (pts.some(function (p) { var a = abs(p[0] - X), b = abs(p[1] - Y); a = min(a, S - a); b = min(b, S - b); return a * a + b * b < md * md * S * S; })) continue; pts.push([X, Y]); var R = lerp(R0, R1, r()) * S, an = r() * TAU, w = r(); tiled(X, Y, R * 1.6, function () { f(R, an, w); }); } }
    put(o.nf || 15, 0.13, 0.15, 0.24, function (R, a, w) { frond(R, a, o.leaf[Math.floor(w * o.leaf.length)]); }); put(o.nh || 8, 0.23, 0.062, 0.088, function (R, a, w) { flower(R, a, o.flower[Math.floor(w * o.flower.length)], o.eye || 0x8a1f3a); }); if (o.bell) put(8, 0.24, 0.05, 0.062, function (R, a) { bell(R, (a / TAU - 0.5) * 0.9, o.bell); });
    var d = x.getImageData(0, 0, S, S), D = d.data, h = tileNoise(S, S / 2, 5), n = tileNoise(S, 12, 6); for (i = 0; i < S * S; i++) { k = h[i] * 9 + n[i] * 5; D[i * 4] += k; D[i * 4 + 1] += k; D[i * 4 + 2] += k; } x.putImageData(d, 0, 0); return c;
  }
  function stripeTex(S, bg, cols, wd) { var c = canvas(S), x = c.getContext('2d'), i; x.fillStyle = css(bg); x.fillRect(0, 0, S, S); for (i = 0; i < wd; i++) { x.fillStyle = css(cols[i % cols.length]); x.fillRect(i * S / wd, 0, S / wd * 0.42, S); } return c; }
  function checkTex(S, bg, cols) { var c = canvas(S), x = c.getContext('2d'), i, n = 8; x.fillStyle = css(bg); x.fillRect(0, 0, S, S); for (i = 0; i < n; i++) { x.fillStyle = rgba(cols[i % cols.length], 0.45); x.fillRect(i * S / n, 0, S / n * 0.45, S); x.fillRect(0, i * S / n, S, S / n * 0.45); } return c; }
  var PRINTS = {
    palmer: { seed: 21, bg: 0x1f6f78, leaf: [0x2f9486, 0x0f4a58, 0x57b39a], flower: [0xff7f6a, 0xffb28a, 0xf7ead2], eye: 0xa8283e, bell: 0xf7ead2, S: 1024 },
    sunset: { seed: 5, bg: 0xe8764e, leaf: [0xb8443e, 0xf6a45c], flower: [0xfbe3b8, 0xf4c04e], eye: 0xa82a3a }, navy: { seed: 8, bg: 0x1c2747, leaf: [0x35538a, 0x24606a], flower: [0xf0e6d6, 0xe25a6a], eye: 0xd0a030 },
    pink: { seed: 11, bg: 0xf2b8bf, leaf: [0x6aa58c, 0x3f8276], flower: [0xffffff, 0xd9486a], eye: 0xd9486a }, lemon: { seed: 14, bg: 0xf2dfa0, leaf: [0x5f9a68, 0x8fbf7a], flower: [0xe86a4a, 0xf4a03e], eye: 0x7a1f2a }
  };
  function cloth(kind) {                                            // the material for a fabric; prints: 'p:name'
    return once('mat:' + kind, function () {
      var m = { side: THREE.DoubleSide, vertexColors: true, metalness: 0, roughness: 0.86 }, S = 512, real = STYLE === 'real', n, rep = real ? 1 / 0.36 : 1;
      if (kind[0] === 'p') { var o = PRINTS[kind.slice(2)]; m.map = texOf(printTex(o.S || 512, o), true, real ? 1 / 0.44 : 1.15); m.roughness = 0.74; }
      else if (kind === 'stripe') m.map = texOf(stripeTex(256, 0xf4f1ea, [0x3a5a8a, 0x3a5a8a], 16), true, real ? 1 / 0.2 : 1.6); else if (kind === 'check') m.map = texOf(checkTex(256, 0xf0e6d2, [0x3a6a7a, 0xc05a4a]), true, real ? 1 / 0.12 : 2);
      else m.map = once('neu' + kind, function () { return texOf(neutral(256, kind), true, real ? 1 / 0.11 : 7); });
      if (real) {
        var tk = kind === 'tweed' || kind === 'knit' || kind === 'linen' || kind === 'twill' ? kind : 'cotton';
        m.normalMap = once('nw' + tk, function () { var H = wrinkleH(512, 40), W = weaveH(512, tk), k = tk === 'knit' ? 1.1 : tk === 'tweed' ? 0.7 : tk === 'linen' ? 0.55 : 0.3; for (var i = 0; i < H.length; i++) H[i] = H[i] * (tk === 'tweed' ? 1.4 : 2.6) + W[i] * k; return normalTex(H, 512, 0.6, 1 / 0.4); }); m.normalScale = new THREE.Vector2(0.85, 0.85);
      } else { var bk = kind === 'tweed' || kind === 'knit' || kind === 'twill' || kind === 'linen' ? kind : 'cotton'; m.normalMap = once('bw' + bk, function () { return normalTex(weaveH(256, bk), 256, 0.9, 7); }); m.normalScale = new THREE.Vector2(0.5, 0.5); }
      if (kind === 'satin') { m.roughness = 0.38; } m = new THREE.MeshStandardMaterial(m); m.shadowSide = THREE.DoubleSide; return lit(m, 'cloth', STYLE === 'box' ? 0.16 : 0.12, 1.0);
    });
  }
  function label(x, s, X, Y, px, col, al, fam) { x.fillStyle = col; x.textAlign = al || 'left'; x.font = 'bold ' + px + 'px ' + (fam || 'Georgia, serif'); x.fillText(s, X, Y); }
  var SHEET = { rev: [0, 0, 0.5, 0.62], rev2: [0.5, 0, 0.5, 0.62] };
  function paperTex() {                                             // one sheet of everything printed: two review forms, eleven name badges
    var c = canvas(1024), x = c.getContext('2d'), r = rngOf(6), i, k; x.fillStyle = '#efeadd'; x.fillRect(0, 0, 1024, 1024);
    for (k = 0; k < 2; k++) { var X = k * 512; label(x, k ? 'REFEREE REPORT' : 'REVIEWER COMMENTS', X + 40, 64, 34, '#1b1b22'); label(x, k ? 'Recommendation: REJECT' : 'Major revision (again)', X + 40, 104, 24, '#a3202c'); for (i = 0; i < 22; i++) { var y = 140 + i * 21, w = 300 + r() * 130; if (i % 6 === 5) w *= 0.45; x.fillStyle = 'rgba(30,30,40,.62)'; for (var p = 0; p < w;) { var q = 14 + r() * 40; x.fillRect(X + 40 + p, y, q, 7); p += q + 8; } if (r() < 0.32) { x.strokeStyle = '#c41e2c'; x.lineWidth = 5; x.beginPath(); x.moveTo(X + 36, y + 3); for (p = 0; p <= w; p += 20) x.lineTo(X + 40 + p, y + 3 + (r() - 0.5) * 6); x.stroke(); } } x.strokeStyle = '#c41e2c'; x.lineWidth = 7; x.beginPath(); x.ellipse(X + 300, 330, 110, 50, -0.1, 0, TAU); x.stroke(); label(x, k ? 'n = ?' : 'WHY?', X + 330, 440, 62, '#c41e2c', 'left', '"Comic Sans MS", cursive'); }
    for (i = 0; i < 12; i++) { var bx = (i % 4) * 256, by = 640 + (i / 4 | 0) * 128; x.fillStyle = '#f8f6f0'; x.fillRect(bx, by, 256, 128); x.fillStyle = i < 9 ? '#a3202c' : i < 10 ? '#1f6f78' : i < 11 ? '#2f5a34' : '#6b4fa0'; x.fillRect(bx, by, 256, 38); label(x, 'VICE-CHANCELLOR CITY', bx + 128, by + 26, 18, '#fff', 'center', 'Helvetica, Arial'); if (i < 9) { label(x, 'REVIEWER', bx + 100, by + 94, 34, '#1b1b22', 'center', 'Helvetica, Arial'); label(x, String(i + 1), bx + 218, by + 112, 78, '#1b1b22', 'center', 'Helvetica, Arial'); } else label(x, i === 9 ? 'POSTDOC' : i === 10 ? 'FINANCE' : 'AUTHOR', bx + 128, by + 88, 36, '#1b1b22', 'center', 'Helvetica, Arial'); }
    var t = texOf(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  function uvRect(p, r) { for (var i = 0; i < p.uv.length; i += 2) { p.uv[i] = r[0] + p.uv[i] * r[2]; p.uv[i + 1] = 1 - r[1] - r[3] + p.uv[i + 1] * r[3]; } return p; }
  function badgeRect(n) { return [(n % 4) / 4, 0.625 + (n / 4 | 0) / 8, 0.25, 0.125]; }
  function mats(key) {
    if (key.slice(0, 2) === 'c:') return cloth(key.slice(2));
    return once('mat' + key, function () {
      var M = THREE.MeshStandardMaterial, D = THREE.DoubleSide;
      if (key === 'plain') return lit(new M({ vertexColors: true, roughness: 0.62, side: D }), 'cloth', 0.12, 1.0); if (key === 'mid') return lit(new M({ vertexColors: true, roughness: 0.74, side: D }), 'cloth', 0.12, 1.0); if (key === 'proxy') return new THREE.MeshLambertMaterial({ vertexColors: true, side: D }); if (key === 'leather') return new M({ vertexColors: true, roughness: 0.34, normalMap: once('pores', pores), normalScale: new THREE.Vector2(0.4, 0.4) });
      if (key === 'gloss') return new M({ vertexColors: true, roughness: 0.16, side: D, envMapIntensity: 1.3 }); if (key === 'metal') return new M({ vertexColors: true, roughness: 0.22, metalness: 1 });
      if (key === 'shades') return new M({ vertexColors: true, roughness: 0.045, metalness: 0.35, side: D, envMapIntensity: 1.7 }); if (key === 'lens') return new M({ vertexColors: true, color: 0x000000, roughness: 0.02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 2.4, side: THREE.FrontSide });
      if (key === 'stamp') { var sc = canvas(512, 640), sx = sc.getContext('2d'); [['REJECT', '#f3ecdc', '#b3141f'], ['MAJOR', '#f3ecdc', '#8a4a10']].forEach(function (l, i) { sx.fillStyle = l[1]; sx.fillRect(0, i * 320, 512, 320); sx.strokeStyle = l[2]; sx.lineWidth = 14; sx.strokeRect(26, i * 320 + 26, 460, 268); label(sx, l[0], 256, i * 320 + (i ? 150 : 205), i ? 100 : 122, l[2], 'center', '"Avenir Next Condensed", "Arial Narrow", Helvetica, sans-serif'); if (i) label(sx, 'REVISION', 256, i * 320 + 250, 100, l[2], 'center', '"Avenir Next Condensed", "Arial Narrow", Helvetica, sans-serif'); }); var st = texOf(sc, true); st.wrapS = st.wrapT = THREE.ClampToEdgeWrapping; return new M({ map: st, vertexColors: true, roughness: 0.8, side: D }); }
      if (key === 'paper') return new M({ map: paperTex(), vertexColors: true, roughness: 0.8, side: D }); if (key === 'straw') return new M({ vertexColors: true, map: once('neulinen', function () { return texOf(neutral(256, 'linen'), true, 3.4); }), normalMap: once('strawn', function () { return normalTex(weaveH(256, 'tweed'), 256, 1.1, 4); }), roughness: 0.8, side: D });
      if (key === 'hair') { var s = strandTex(), h = hairMat({ vertexColors: true, map: s.map, normalMap: s.nor, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.5, side: D }); return h; }
      if (key === 'skin') { var c = canvas(256), x = c.getContext('2d'), d = x.createImageData(256, 256), a = tileNoise(256, 12, 3), b = tileNoise(256, 48, 4), e = tileNoise(256, 128, 5); for (var i = 0; i < 65536; i++) { var v = 243 + a[i] * 6 + e[i] * 5; d.data[i * 4] = v + 4; d.data[i * 4 + 1] = v - b[i] * 5; d.data[i * 4 + 2] = v - b[i] * 5; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return skinMat(texOf(c, true, 4)); }
      if (key.slice(0, 3) === 'eye') return new M({ map: eyeTex(+key.slice(3)), vertexColors: true, roughness: 0.07, envMapIntensity: 1.1 });
      throw new Error('no material ' + key);
    });
  }

  /* ================================================================ REAL: collars, straps, hats, spectacles */
  function onto(surf, x, y, off) { var z = 0.36; for (var i = 0; i < 26; i++) { var d = surf(x, y, z) - off; if (abs(d) < 0.0004) break; z -= d * 0.95; if (z < -0.1) break; } return z; }
  function strip(surf, path, off, nu, nv) { return gridPiece(nv || 2, nu, function (v, u, o) { var p = path(u), w = p[2] * (v - 0.5) * 2; o[0] = p[0] + p[3] * w; o[1] = p[1] + p[4] * w; o[2] = onto(surf, o[0], o[1], off); }); }
  function collar(surf, o) {                                        // stands up from the neckline, folds and falls onto the garment
    var g = [0, 0, 0, 0]; return gridPiece(44, 9, function (u, v, t) {
      var a = lerp(o.a0, TAU - o.a0, u), c = cos(a), fr = Math.pow((1 + c) / 2, 1.4), yb = lerp(o.back, o.front, fr), rx = o.rx || 0.064, rz = o.rz || 0.062, k = 1 + fr * (o.spread || 0.25), x = sin(a) * rx * k, z = -0.026 + c * rz * (1 + fr * (o.fwd || 0.35)), st = (o.stand || 0.026) * (1 - 0.92 * ss(0.45, 0.85, fr) * (o.a0 > 0.4 ? 1 : 0)), w = lerp(o.w || 0.045, o.wf || 0.075, fr * fr), L = sqrt(x * x + (z + 0.026) * (z + 0.026)), nx = x / L, nz = (z + 0.026) / L;
      if (v < 0.3) { t[0] = x + nx * v * 0.01; t[1] = yb + v / 0.3 * st; t[2] = z + nz * v * 0.01; } else {
        var q = (v - 0.3) / 0.7; t[0] = x + nx * (0.006 + q * w * 0.55) + (o.pt || 0) * q * fr * (a < PI ? 1 : -1) * 0.02; t[1] = yb + st + 0.004 * sin(q * PI) - q * (w * 0.9 + st * 0.4); t[2] = z + nz * (0.006 + q * w * 0.55); }
      for (var i = 0; i < 7; i++) { var d = grad(surf, t[0], t[1], t[2], 0.009, g) - (o.off || 0.004) * (v < 0.3 ? 0.45 + 1.6 * v : 1); if (d < 0 || v > 0.9 && d > 0.004) { d *= d < 0 ? 0.9 : 0.35; t[0] -= g[0] * d; t[1] -= g[1] * d; t[2] -= g[2] * d; } }
    });
  }
  function band(B, y0, y1, e, bone, col) { var B0 = B; return gridPiece(48, 2, function (u, v, t) { var a = u * TAU, y = lerp(y0, y1, v), rx = B0.rx(y) + e, rz = B0.rz(y) + e, s = sin(a), c = cos(a), k = Math.pow(Math.pow(abs(s), 2.6) + Math.pow(abs(c), 2.6), -1 / 2.6); t[0] = s * rx * k; t[1] = y; t[2] = c * rz * k + B0.cz(y); }); }
  function lathe(pts, seg, sx, sz, wob) { var g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 40), P = g.attributes.position; for (var i = 0; i < P.count; i++) { var x = P.getX(i), z = P.getZ(i), y = P.getY(i), r = sqrt(x * x + z * z); if (wob) y += wob(x, z, r); P.setXYZ(i, x * (sx || 1), y, z * (sz || 1)); } g.computeVertexNormals(); return fromGeo(g); }
  function mx4(px, py, pz, rx, ry, rz) { var m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)); m.setPosition(px, py, pz); return m; }
  function sweep(pts, r, seg, closed, flat) { var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }), !!closed, 'catmullrom', 0.5), g = new THREE.TubeGeometry(c, seg || pts.length * 3, r, 7, !!closed); if (flat) g.scale(1, 1, flat); return g; }
  function specs(add, o, wid) {                                     // o: w, h, p (squareness), col, dark, r, lens tint
    var W = o.w / 2, Hh = o.h / 2, cx = (o.cx || 0.0335) * wid, y0 = o.y || -0.003, zf = function (x, y) { return 0.1035 - x * x * 3.4 - (y - y0) * (y0 - y) * -1.2 + (y - y0) * 0.09; };
    [1, -1].forEach(function (s) {
      var P = [], i, a, n = 26; function rim(a, k) { var c = cos(a), q = sin(a), e = 2 / o.p, x = Math.pow(abs(c), e) * (c < 0 ? -1 : 1) * W * k, y = Math.pow(abs(q), e) * (q < 0 ? -1 : 1) * Hh * k; if (o.drop) { x *= 1 - 0.18 * (y < 0 ? -y / Hh : 0); if (c < 0) y -= 0.0; } if (o.cat && y > 0 && c > 0) y += c * c * 0.006; return [s * (cx + x), y0 + y]; }
      for (i = 0; i < n; i++) { var q = rim(i / n * TAU, 1); P.push([q[0], q[1], zf(q[0], q[1])]); } add(o.metal ? 'metal' : 'gloss', dress(fromGeo(sweep(P, o.r || 0.0021, 64, true)), { color: o.col, bone: 4 }));
      add(o.dark ? 'shades' : 'lens', dress(gridPiece(18, 7, function (u, v, t) { var q = rim(u * TAU, max(0.001, v) * 0.985); t[0] = q[0]; t[1] = q[1]; var bx = (q[0] - s * cx) / W, by = (q[1] - y0) / Hh; t[2] = zf(q[0], q[1]) + 0.0016 * (1 - (bx * bx + by * by) * 0.5) - 0.0008; }, { flip: s < 0 }), { color: o.dark || 0xffffff, bone: 4 }));
      var hx = s * (cx + W), hy = y0 + Hh * 0.55, hz = zf(hx, hy); add(o.metal ? 'metal' : 'gloss', dress(fromGeo(sweep([[hx - s * 0.001, hy, hz], [hx + s * 0.0045, hy + 0.0005, hz - 0.004], [s * 0.0765 * wid, hy + 0.001, hz - 0.03], [s * 0.0795 * wid, hy, 0.0], [s * 0.0795 * wid, hy - 0.004, -0.016], [s * 0.077 * wid, hy - 0.022, -0.032]], o.metal ? 0.0012 : 0.0021, 26)), { color: o.col, bone: 4 }));
    });
    var by = y0 + Hh * 0.42, bx = cx - W + 0.001; add(o.metal ? 'metal' : 'gloss', dress(fromGeo(sweep([[-bx, by, zf(bx, by)], [-bx * 0.4, by + 0.003, zf(0, by) + 0.0015], [bx * 0.4, by + 0.003, zf(0, by) + 0.0015], [bx, by, zf(bx, by)]], o.r || 0.0022, 10)), { color: o.col, bone: 4 }));
  }
  function hatPieces(add, H, wid) {
    var m, sx = 0.93 * wid, sz = 1.16, T = function (p, mat, col, extra) { return add(mat, dress(movePiece(p, m), { color: col, bone: 4 })); };
    if (H.kind === 'panama' || H.kind === 'sun') { var br = H.kind === 'sun' ? 0.215 : 0.142, w = H.kind === 'sun' ? 0.016 : 0.005; m = mx4(0, 0.071, -0.012, H.tilt || -0.1, 0, H.roll || 0.03);
      T(lathe([[0.0005, 0.076], [0.028, 0.078], [0.055, 0.082], [0.067, 0.075], [0.074, 0.055], [0.079, 0.026], [0.082, 0.002], [0.088, -0.004], [lerp(0.088, br, 0.3), -0.007], [lerp(0.088, br, 0.65), -0.009], [br, H.kind === 'sun' ? -0.024 : 0.002], [br + 0.001, -0.004 + (H.kind === 'sun' ? -0.023 : 0.003)], [lerp(0.088, br, 0.6), -0.013], [0.083, -0.008]], 56, sx, sz, function (x, z, r) { var k = max(0, r - 0.085) / (br - 0.085); return r < 0.06 ? -0.014 * Math.exp(-x * x / 0.0004) * (1 - r / 0.075) : k * k * (w * sin(Math.atan2(x, z) * 3 + 1) + (H.kind === 'sun' ? 0 : -0.016 * cos(Math.atan2(x, z)))); }), 'straw', H.col || 0xead9b0);
      T(lathe([[0.0835, 0.001], [0.0828, 0.012], [0.0812, 0.026], [0.0795, 0.029]], 48, sx, sz), 'c:satin', H.band || 0x1c1c26); }
    if (H.kind === 'bucket') { m = mx4(0, 0.052, -0.012, -0.06, 0, 0.02); T(lathe([[0.0005, 0.1], [0.05, 0.099], [0.068, 0.094], [0.074, 0.084], [0.082, 0.03], [0.085, 0.008], [0.106, -0.018], [0.122, -0.036], [0.121, -0.038], [0.1, -0.018], [0.083, 0.004]], 44, sx, sz, function (x, z, r) { return r > 0.09 ? 0.004 * sin(Math.atan2(x, z) * 4) : 0; }), 'c:twill', H.col); }
    if (H.kind === 'cap') { m = mx4(0, 0.05, -0.012, -0.05, 0, 0); T(lathe([[0.0005, 0.084], [0.04, 0.078], [0.066, 0.058], [0.08, 0.028], [0.084, 0.0], [0.082, -0.002]], 40, sx, sz), 'c:twill', H.col); T(gridPiece(16, 6, function (u, v, t) { var a = lerp(-0.95, 0.95, u); t[0] = sin(a) * (0.079 + 0.0) * sx * 1.02; t[2] = cos(a) * 0.082 * sz + v * 0.075 * cos(a * 1.15); t[1] = 0.004 - v * 0.012 - a * a * 0.018; }), 'c:twill', H.col2 || H.col); }
    if (H.kind === 'mortar') { m = mx4(0, 0.05, -0.014, -0.13, 0.12, 0.05); T(lathe([[0.0005, 0.08], [0.05, 0.079], [0.071, 0.07], [0.081, 0.03], [0.0845, -0.004], [0.083, -0.004]], 40, sx, sz), 'c:twill', 0x16161c); var b = new THREE.BoxGeometry(0.236, 0.0055, 0.236, 6, 1, 6); b.rotateY(PI / 4); b.translate(0, 0.084, 0.0); T(fromGeo(b), 'c:twill', 0x18181f); var k = new THREE.SphereGeometry(0.007, 10, 6); k.scale(1, 0.6, 1); k.translate(0, 0.088, 0); T(fromGeo(k), 'c:satin', H.tas || 0xc9a24a);
      T(fromGeo(sweep([[0, 0.089, 0], [0.05, 0.0885, 0.05], [0.084, 0.0885, 0.082], [0.092, 0.074, 0.089], [0.093, 0.035, 0.09]], 0.0016, 24)), 'c:satin', H.tas || 0xc9a24a); for (k = 0; k < 14; k++) { var a = k / 14 * TAU; T(fromGeo(sweep([[0.093, 0.037, 0.09], [0.093 + sin(a) * 0.006, 0.015, 0.09 + cos(a) * 0.006], [0.093 + sin(a) * 0.0075, -0.024, 0.09 + cos(a) * 0.0075]], 0.0013, 4)), 'c:satin', H.tas || 0xc9a24a); } }
  }
  function clipboard(add, m, bone, v) {
    function T(g, mat, col, rect) { var p = fromGeo(g, m.clone()); if (rect) uvRect(p, rect); add(mat, dress(p, { color: col, bone: bone })); }
    var g = new THREE.BoxGeometry(0.225, 0.004, 0.315); T(g, 'gloss', 0x94643c); g = new THREE.PlaneGeometry(0.205, 0.28); g.rotateX(-PI / 2); g.translate(0, 0.0032, 0.008); T(g, 'paper', 0xffffff, v ? SHEET.rev2 : SHEET.rev); g = new THREE.PlaneGeometry(0.205, 0.28); g.rotateX(-PI / 2); g.rotateY(0.03); g.translate(0.002, 0.0025, 0.009); T(g, 'paper', 0xe8e4da, SHEET.rev);
    g = new THREE.BoxGeometry(0.105, 0.009, 0.022); g.translate(0, 0.007, -0.142); T(g, 'metal', 0xd8d8dc); g = new THREE.CylinderGeometry(0.0055, 0.0055, 0.09, 10); g.rotateZ(PI / 2); g.translate(0, 0.012, -0.152); T(g, 'metal', 0xd8d8dc);
  }
  /* ================================================================ REAL: hair styles */
  function hairdo(add, f, h, hat) {
    var L = hairline(h.line), c = h.cols, W = function (o) { add('hair', dress(hairPiece(f, o), { bone: 4 })); }, p0 = h.part === undefined ? 0.026 : h.part, k = h.k || 1;
    function comb(x, y, z, r, t) { var top = ss(0.045, 0.088, y), s = clamp((x - p0) / 0.003, -1, 1); return [s * top * 0.85, -(1 - top) * 1.0, top * (0.35 - 0.5 * ss(0.02, 0.08, z)) - (1 - top) * 0.42]; }
    var top = scalpRoot(L, { only: function (x, y) { return y > 0.05; } }), side = scalpRoot(L, { only: function (x, y) { return y <= 0.066; } }), all = scalpRoot(L, { only: function (x, y) { return !hat || y < 0.058; } }); if (hat && h.style === 'short') h.style = 'crop';
    if (h.style === 'short' && h.fine) {                             // the hero: many thin ribbons, brushed across from a side parting, short at the nape
      top = scalpRoot(L, { in: h.low || 0, only: function (x, y) { return y > 0.05; } }); side = scalpRoot(L, { in: h.low || 0, only: function (x, y) { return y <= 0.066; } }); all = scalpRoot(L, { in: h.low || 0 });
      W({ n: 700, len: 0.03, w: 0.0075, seg: 4, seed: 3, root: all, dir: comb, lift: [0.001, 0.004], cols: c, wild: 0.12 }); W({ n: 1500, len: 0.03, w: 0.0043, seg: 4, seed: 4, root: side, dir: comb, lift: [0.002, 0.0065], cols: c, wild: 0.05, flat: 0.22 });
      W({ n: 1500, len: 0.066, w: 0.0052, seg: 6, seed: 5, root: top, dir: comb, lift: [0.006, 0.021], cols: c, wild: 0.07, flat: 0.22, shape: function (t) { return sin(min(1, t * 1.5 + 0.12) * PI * 0.5) * (1 - 0.35 * t); } }); W({ n: 46, len: 0.05, w: 0.0016, seg: 5, seed: 6, root: top, dir: comb, lift: [0.014, 0.023], cols: c, wild: 0.3 });
    } else if (h.style === 'short') {
      W({ n: 520 * k, len: 0.03, w: 0.0075, seg: 4, seed: 3, root: all, dir: comb, lift: [0.001, 0.005], cols: c, wild: 0.2 }); W({ n: 620 * k, len: 0.03, w: 0.0038, seg: 4, seed: 4, root: side, dir: comb, lift: [0.003, 0.0095], cols: c, wild: 0.28 });
      W({ n: 900 * k, len: h.len || 0.062, w: 0.0046, seg: 7, seed: 5, root: top, dir: comb, lift: [0.006, h.lift || 0.021], cols: c, wild: 0.42, shape: function (t) { return sin(min(1, t * 1.5 + 0.12) * PI * 0.5) * (1 - 0.35 * t); } }); W({ n: 60 * k, len: 0.05, w: 0.0012, seg: 5, seed: 6, root: top, dir: comb, lift: [0.014, (h.lift || 0.026) + 0.002], cols: c, wild: 0.7 });
    }
    if (h.style === 'crop' || h.style === 'ring') { var dn = function (x, y, z) { var t = ss(0.05, 0.09, y); return [x * 3, -(1 - t), t * 0.9 - (1 - t) * 0.35]; }; W({ n: 620 * k, len: 0.022, w: 0.007, seg: 3, seed: 3, root: all, dir: dn, lift: [0.001, 0.004], cols: c, wild: 0.3 }); W({ n: 800 * k, len: h.len || 0.021, w: 0.0036, seg: 4, seed: 7, root: all, dir: dn, lift: [0.003, h.lift || 0.009], cols: c, wild: 0.5 }); }
    if (h.style === 'curly') { W({ n: 500, len: 0.03, w: 0.011, seg: 4, seed: 3, root: all, dir: comb, lift: [0.001, 0.012], cols: c, wild: 0.6 }); W({ n: 1000 * k, len: h.len || 0.07, w: 0.0058, seg: 9, seed: 8, root: all, dir: comb, lift: [0.01, h.lift || 0.045], cols: c, wild: 1.1, curl: 2.4, shape: function (t) { return 0.35 + 0.65 * sin(min(1, t * 1.3) * PI * 0.6); } }); }
    if (h.style === 'bob' || h.style === 'long') { var ln = h.style === 'long' ? 0.36 : 0.215, fall = function (x, y, z) { var t = ss(0.055, 0.1, y), s = x > p0 ? 1 : -1; return [s * t * 1.1 + (y < -0.02 ? -s * (h.style === 'bob' ? 0.16 * ss(-0.03, -0.09, y) : 0.02) : s * 0.04), -(1 - t * 0.8), -0.10 * (1 - t) - 0.34 * ss(0.045, 0.08, z) * (1 - ss(-0.08, 0.02, -y))]; };
      W({ n: 520, len: 0.06, w: 0.011, seg: 5, seed: 3, root: all, dir: fall, lift: [0.001, 0.006], cols: c, wild: 0.12 }); W({ n: 950 * k, len: ln, w: 0.0068, seg: 11, seed: 9, root: scalpRoot(L, { only: function (x, y) { return y > (hat ? -0.02 : 0.0) && (!hat || y < 0.05); } }), dir: fall, free: 1, lift: [0.006, h.lift || 0.024], cols: c, wild: 0.13, vary: 0.22, shape: function (t) { return min(1, 0.3 + t * 2); } }); }
    if (h.style === 'bun') { var bp = [0, h.by || 0.062, h.bz || -0.112], pull = function (x, y, z) { return [bp[0] - x, bp[1] - y + 0.02, bp[2] - z]; }; W({ n: 760 * k, len: 0.09, w: 0.0075, seg: 7, seed: 3, root: all, dir: pull, lift: [0.001, 0.008], cols: c, wild: 0.03, vary: 0.3 }); W({ n: 500 * k, len: 0.1, w: 0.0036, seg: 8, seed: 5, root: all, dir: pull, lift: [0.005, 0.012], cols: c, wild: 0.04 });
      var R = h.br || 0.034, sph = function (x, y, z) { return sqrt((x - bp[0]) * (x - bp[0]) + (y - bp[1]) * (y - bp[1]) + (z - bp[2]) * (z - bp[2])) - R; }; W({ n: 260, len: 0.09, w: 0.0075, seg: 8, seed: 6, cols: c, wild: 0.1, lift: [0.0, 0.006], root: function (r) { var u = r() * 2 - 1, a = r() * TAU, s = sqrt(1 - u * u); return [bp[0] + s * cos(a) * R, bp[1] + s * sin(a) * R, bp[2] + u * R]; }, dir: function (x, y, z) { return [-(y - bp[1]), x - bp[0], 0.25 * (z - bp[2])]; } }); f = sph; }
    if (h.style === 'braids') { W({ n: 900, len: 0.1, w: 0.0062, seg: 9, seed: 3, root: all, dir: function (x, y, z) { return [x * 1.2, 0.028 - y * 0.6, -1]; }, lift: [0.002, 0.0085], cols: c, wild: 0.0, vary: 0.25 }); W({ n: 120, len: 0.42, w: 0.013, seg: 16, seed: 5, free: 1, root: scalpRoot(L, { only: function (x, y, z) { return z < 0.0 && y < 0.09; } }), dir: function (x, y, z, r, t) { return [x > 0 ? 0.1 : -0.1, -1, t < 0.3 ? -0.55 : 0.02]; }, lift: [0.008, 0.026], cols: c, wild: 0.1, vary: 0.2 }); }
  }
  function beardRoot(o) { return function (r) { var a = (r() - 0.5) * 2.75, t = abs(a), y = -0.124 + r() * 0.129, up = t < 0.3 ? -0.0855 : t < 0.95 ? lerp(-0.07, -0.05, (t - 0.3) / 0.65) : lerp(-0.05, 0.004, (t - 0.95) / 0.43), mo = t < 0.33 && y < -0.0535 && y > -0.0665; if (o === 'tache') { if (!mo && !(t < 0.36 && t > 0.24 && y < -0.055 && y > -0.069)) return null; } else if (y > up && !mo) return null; return [sin(a) * 0.082, y, cos(a) * 0.09]; }; }
  function beard(add, f, b) {
    var dir = function (x, y, z) { return y > -0.0675 && abs(x) < 0.034 ? [x > 0 ? 1 : -1, -0.75, 0] : [x * 1.5, -1, 0.12]; };
    if (b.kind !== 'tache') { add('hair', dress(hairPiece(f, { n: 700, len: b.len || 0.02, w: 0.0052, seg: 4, seed: 12, root: beardRoot(), dir: dir, lift: [0.001, 0.005], cols: b.cols, wild: 0.35 }), { bone: 4 })); add('hair', dress(hairPiece(f, { n: 900, len: (b.len || 0.02) * 1.15, w: 0.0022, seg: 5, seed: 13, root: beardRoot(), dir: dir, lift: [0.003, b.lift || 0.01], cols: b.cols, wild: 0.6 }), { bone: 4 })); }
    add('hair', dress(hairPiece(f, { n: b.kind === 'tache' ? 1150 : 200, len: b.kind === 'tache' ? 0.0145 : 0.0125, w: b.kind === 'tache' ? 0.0013 : 0.002, seg: 4, seed: 14, root: beardRoot('tache'), dir: dir, lift: b.kind === 'tache' ? [0.0012, 0.0075] : [0.002, 0.0065], cols: b.cols, wild: b.kind === 'tache' ? 0.34 : 0.3 }), { bone: 4 }));
  }
  function brows(add, f, F, cols) {
    [1, -1].forEach(function (s, k) { add('hair', dress(hairPiece(f, { n: F.fem ? 90 : 150, len: F.fem ? 0.0085 : 0.0105, w: 0.0011, seg: 3, seed: 20 + k, vary: 0.3, lift: [0.0006, 0.0022], cols: cols, wild: 0.3, root: function (r) { var t = r(), p = browAt(F, t), o = (r() - 0.5) * (F.fem ? 0.0036 : 0.0052) * (1 - 0.6 * t) * (F.bushy || 1); return [s * p[0] * (F.wid || 1), p[1] + o, p[2] + 0.004]; }, dir: function (x, y, z) { var t = clamp((abs(x) - 0.012) / 0.036, 0, 1); return [s, 1.1 - 1.7 * t, -0.2]; } }), { bone: 4 })); });
  }

  /* ================================================================ REAL: putting a person together. D: see CAST below */
  function person(D) {
    var B = bodyOf(D), F = D.face, bag = { m: {}, add: function (k, p) { (bag.m[k] || (bag.m[k] = [])).push(p); } }, hero = D.hero, Q0 = Q, J = B.J, seed = D.seed || 1, tone = D.skin, i; F.fem = B.fem;
    var hf = headField(F), up = mx4(HO[0], HO[1], HO[2]).multiply(new THREE.Matrix4().makeScale(HS, HS, HS)), cov = function (x, y, z) { return covered(x * HS + HO[0], y * HS + HO[1], z * HS + HO[2]); }; Q = Q0 * (hero ? 1 : D.star ? 0.92 : 0.76); HK = hero || D.star ? 1 : 0.6;
    function H(k, p) { p = movePieceSkinned(p, up); bag.add(k, p); } function movePieceSkinned(p, m) { var q = movePiece(p, m); q.si = p.si; q.sw = p.sw; q.lod = p.lod; return q; }

    // clothes first: their fields also hide the skin beneath and shade the neck
    var outer = null, layers = [], UPW = function (x, y, z, t) { B.weigh(x, y, z, t, 'top'); }, LGW = function (x, y, z, t) { B.weigh(x, y, z, t, 'leg'); };
    var gx = axis([-0.56, .0125, -0.2, .0105, 0.2, .0125, 0.56]), gz = axis([-0.24, .0115, 0.5]), sideAO = [0.02, 0.055, 0.13];
    D.tops.forEach(function (G) { G.f = topField(B, G); G.surf = function (x, y, z) { G.f(x, y, z); return gT; }; layers.push(G); });
    var LF = D.legs ? legField(B, D.legs) : null; if (LF && layers[0].hem < 0.96) { layers[0].over = LF; layers[0].f = topField(B, layers[0]); }
    function piece(f, y0, y1, fab, col, weigh, uv, hide, dep, G) { var st = 0.0112 / Q, Y = [], yy = y0 + 0.03 - 2.5 * st; while (yy < y1) { Y.push(yy); yy += st; } var p = net(f, gx, new Float32Array(Y), gz, { neps: 0.003 }); if (hide) cull(p, hide, dep || 0.011); p.keep = new Uint8Array(p.pos.length / 3); if (G) trimEdges(p, G); occlude(p, B.solid, sideAO, 0.75); if (hide) occlude(p, hide, [0.015, 0.04], 0.55); bag.add('c:' + fab, dress(p, { color: col, weigh: weigh, uv: uv })); return p; }
    layers.forEach(function (G, n) { var nx = layers[n + 1]; piece(G.f, G.hem - 0.03, 1.56, G.fab, G.col === undefined ? 0xffffff : G.col, UPW, topUV(B, G.f), nx && nx.f, 0.011, G); });
    /* hems and front edges are cut straight: vertices close to a cut are moved onto it */
    function flat(N, i, a, b, c) { var d = N[i] * a + N[i + 1] * b + N[i + 2] * c, x = N[i] - a * d, y = N[i + 1] - b * d, z = N[i + 2] - c * d, l = sqrt(x * x + y * y + z * z); if (l > 0.2) { N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; } }      // an edge is shaded as the outside of the cloth, not as its underside
    function trimEdges(p, G) { var P = p.pos, N = p.nor, K = p.keep, tol = 0.0068 / Q, tof = 0.0092 / Q; for (var i = 0; i < P.length; i += 3) { if (P[i + 1] - G.hem < 0.0064 / Q) { P[i + 1] = G.hem; K[i / 3] = 1; flat(N, i, 0, 1, 0); } if (G.open && P[i + 2] > 0.035) { var o = G.open(P[i + 1]), sk = (G.skew || 0) * (1.4 - P[i + 1]), x = P[i] - sk; if (o > 0 && abs(abs(x) - o) < tof) { P[i] = sk + (x > 0 ? o : -o); K[i / 3] = 1; } }
      if (G.sleeve) { G.f(P[i], P[i + 1], P[i + 2]); var k = gA < gT && gA < gB ? 0 : gB < gT ? 1 : -1; if (k >= 0) { var c = G.f.cut[k], q = (P[i] - c[0]) * c[3] + (P[i + 1] - c[1]) * c[4] + (P[i + 2] - c[2]) * c[5]; if (q > -tol * 1.35 && q < tol) { P[i] -= c[3] * q; P[i + 1] -= c[4] * q; P[i + 2] -= c[5] * q; K[i / 3] = 1; flat(N, i, c[3], c[4], c[5]); } } } } }
    outer = layers[layers.length - 1]; function covered(x, y, z) { var d = 9; for (var i = 0; i < layers.length; i++) d = min(d, layers[i].f(x, y, z)); return d; }
    if (LF) { piece(LF, D.legs.hem - 0.03, 1.06, D.legs.fab, D.legs.col, LGW, legUV(B), layers[0].f, 0.012, { hem: D.legs.hem }); }

    // head and neck
    var fq = hero || D.star ? 1 : 1.18, fine = axis([-0.2, .014, -0.1, .0062, -0.055, .003 * fq, -0.047, .002 * fq, -0.017, .0026 * fq, .017, .002 * fq, .047, .003 * fq, .055, .0062, .1, .014, .2]), ay = axis([-.3, .014, -.13, .0045, -.088, .0021 * fq, -.052, .0032 * fq, -.012, .0015 * fq, .0125, .0034 * fq, .03, .0075, .13]), az = axis([-.13, .0075, -.036, .0036, .02, .0052, .06, .0024 * fq, .122]);
    var hp = net(hf, fine, ay, az, {}); occlude(hp, hf, [0.005, 0.013, 0.03], 0.6); cull(hp, function (x, y, z) { return y > -0.09 ? 1 : cov(x, y, z); }, 0.006);
    for (i = 0; i < hp.ao.length; i++) if (hp.pos[i * 3 + 1] < -0.07) { var o = 0; [0.012, 0.035].forEach(function (h) { o += clamp((h - cov(hp.pos[i * 3] + hp.nor[i * 3] * h, hp.pos[i * 3 + 1] + hp.nor[i * 3 + 1] * h, hp.pos[i * 3 + 2] + hp.nor[i * 3 + 2] * h)) / h, 0, 1); }); hp.ao[i] *= 1 - 0.38 * o; }
    dress(hp, { uv: headUV, warm: 1, weigh: function (x, y, z, t) { var a = ss(-0.15, -0.09, y + z * 0.45), b = ss(-0.235, -0.165, y); for (var k = 0; k < 8; k++) t[k] = 0; t[0] = 4; t[1] = a * b; t[2] = 3; t[3] = (1 - a) * b; t[4] = 2; t[5] = 1 - b; } });
    var C = D.C; C.skin = tone; C.size = hero || D.star ? 1024 : 512; if (D.hair) C.line = D.hair.line; var faceKey = 'face' + D.id; memo['mat' + faceKey] = skinMat(facePaint(F, C, seed), { roughMap: once('faceRough', faceRough) }); H(faceKey, hp);
    if (!D.noEyes) { H('eye' + D.eye, dress(eyePiece(1, 0, F.wid), { bone: 4 })); H('eye' + D.eye, dress(eyePiece(-1, 0, F.wid), { bone: 4 })); H('plain', lashes(F, 1, 0x1a100c)); H('plain', lashes(F, -1, 0x1a100c)); }
    if (D.hair && D.hair.cols) hairdo(H, hf, D.hair, D.hat); if (D.beard) beard(H, hf, D.beard); brows(H, hf, F, D.brow || (D.hair && D.hair.cols));
    if (D.specs) specs(H, D.specs, F.wid || 1); if (D.hat) hatPieces(H, D.hat, F.wid || 1);

    // arms, hands, legs
    var bare = min.apply(null, layers.map(function (G) { return G.sleeve; }).concat([9])), mxs = max.apply(null, layers.map(function (G) { return G.sleeve; }));
    function sk(p, w, bone) { bag.add('skin', dress(p, { color: tone, warm: 1, weigh: w, bone: bone })); }
    if (mxs < 1.9) { var af = function (x, y, z) { return x > 0 ? B.skinArm(0, x, y, z) : B.skinArm(1, x, y, z); }, ap = net(af, axis([-0.56, .0095, 0.56]), axis([0.8, .0095, 1.5]), axis([-0.15, .0095, 0.45]), {}); cull(ap, covered, 0.004); occlude(ap, function (x, y, z) { return min(covered(x, y, z), B.torso(x, y, z, 0.02)); }, [0.015, 0.05], 0.6); unwrap(ap, function (x, y, z, t) { t[0] = x + z; t[1] = y; t[2] = 0; t[3] = 0; }); sk(ap, function (x, y, z, t) { B.weigh(x, y, z, t, 'arm'); }); }
    [0, 1].forEach(function (k) { var h = movePiece(handPiece(B.arm[k].c, B.fem ? 1 : 0, !hero), handMatrix(B, k)); h.uv = new Float32Array(h.pos.length / 3 * 2); for (var i = 0; i < h.uv.length / 2; i++) { h.uv[i * 2] = h.pos[i * 3] + h.pos[i * 3 + 2]; h.uv[i * 2 + 1] = h.pos[i * 3 + 1]; } occlude(h, covered, [0.02, 0.05], 0.4); sk(h, null, 7 + k * 3); });
    if (!D.legs || D.legs.hem > 0.2) { var lf = function (x, y, z) { return x > 0 ? B.legF(0, x, y, z, 0, 0, 0) : B.legF(1, x, y, z, 0, 0, 0); }, lp = net(lf, axis([-0.24, .0105, 0.24]), axis([0.05, .0125, 0.95]), axis([-0.14, .0105, 0.12]), {}); if (LF) cull(lp, LF, 0.004); if (D.sock) cull(lp, function (x, y, z) { return y < D.sock.h - 0.03 ? -1 : 1; }, 0); occlude(lp, function (x, y, z) { return min(LF ? LF(x, y, z) : 9, B.legF(x > 0 ? 1 : 0, x, y, z, 0, 0, 0), y); }, [0.02, 0.06], 0.6); lp.uv = new Float32Array(lp.pos.length / 3 * 2); for (i = 0; i < lp.uv.length / 2; i++) { lp.uv[i * 2] = lp.pos[i * 3] + lp.pos[i * 3 + 2]; lp.uv[i * 2 + 1] = lp.pos[i * 3 + 1]; } sk(lp, LGW);
      if (D.sock) { var top = D.sock.h, sf = function (x, y, z) { return smax(smax((x > 0 ? B.legF(0, x, y, z, 0.0035, 0.0035, 0.0035) : B.legF(1, x, y, z, 0.0035, 0.0035, 0.0035)) - (y > top - 0.025 ? 0.002 : 0), y - top, 0.003), 0.03 - y, 0.003); }, sp = net(sf, axis([-0.24, .0105, 0.24]), axis([0.02, .0105, top + 0.03]), axis([-0.14, .0105, 0.12]), {}); occlude(sp, B.solid, [0.02, 0.05], 0.5); bag.add('c:knit', dress(sp, { color: D.sock.col, weigh: LGW, uv: legUV(B) })); } }
    shoes(B, bag, D.shoe.kind, D.shoe.col, D.shoe.sole || 0x1a1512);
    if (D.trim) D.trim({ neck: 0.6 + 0.4 * (F.neck || 1), B: B, bag: bag, layers: layers, outer: outer, H: H, UPW: UPW, J: J, top: function (s, p, k, col) { bag.add(k, dress(p, { color: col, weigh: UPW })); } });
    Q = Q0; HK = 1; return assemble(D, B, bag);
  }

  /* which level to draw: by how tall the person is on the screen; shadows always take the lightest */
  var LV = new THREE.Vector3(); function level(g, i) { var l = g.userData.lod[i]; if (g.drawRange.start !== l[0]) g.setDrawRange(l[0], l[1]); else g.drawRange.count = l[1]; }
  function lodView(r, s, cam, g) { LV.setFromMatrixPosition(this.matrixWorld).setY(LV.y + 1).applyMatrix4(cam.matrixWorldInverse); var k = cam.projectionMatrix.elements[5] / max(0.3, LV.length()); if (this.parent.userData.blurred) k = min(k, 0.16); var rt = r.getRenderTarget(); level(g, rt && rt.height < 420 ? 2 : k > (/^(face|eye|gloss|lens)/.test(this.name) ? 0.46 : this.name === 'hair' ? 0.72 : opts.lod0 || 0.58) ? 0 : k > (/^face/.test(this.name) ? 0.18 : opts.lod1 || 0.23) ? 1 : 2); }      // a small target is a mirror
  function mean(k, face) { if (k.slice(0, 4) === 'c:p:') { var c = new THREE.Color(PRINTS[k.slice(4)].bg), f = new THREE.Color(PRINTS[k.slice(4)].flower[0]); c.lerp(f, 0.25); return [c.r, c.g, c.b]; } if (k === 'c:stripe') return [0.6, 0.63, 0.7]; if (k.slice(0, 4) === 'face') { c = new THREE.Color(face); return [c.r, c.g, c.b]; } return k.slice(0, 2) === 'c:' ? [0.74, 0.74, 0.74] : k === 'glass' || k === 'shades' ? [0.4, 0.4, 0.5] : [0.88, 0.88, 0.88]; }
  /* one skinned mesh out of several, at one level, their maps replaced by their average colour */
  function melt(list, lod, face) {
    var P = [], N = [], C = [], S = [], W = [], D = []; list.forEach(function (e) { var g = e.g, a = g.attributes, r = g.userData.lod ? g.userData.lod[lod] : [0, g.index.count], id = g.index.array, map = {}, t = e.tint || mean(e.k, face); for (var i = r[0]; i < r[0] + r[1]; i++) { var v = id[i], m = map[v]; if (m === undefined) { m = map[v] = P.length / 3; P.push(a.position.array[v * 3], a.position.array[v * 3 + 1], a.position.array[v * 3 + 2]); N.push(a.normal.array[v * 3], a.normal.array[v * 3 + 1], a.normal.array[v * 3 + 2]); C.push(a.color.array[v * 3] * t[0], a.color.array[v * 3 + 1] * t[1], a.color.array[v * 3 + 2] * t[2]); for (var q = 0; q < 4; q++) { S.push(a.skinIndex.array[v * 4 + q]); W.push(a.skinWeight.array[v * 4 + q]); } } D.push(m); } });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(D); return g;
  }
  function plainKey(k) { return k === 'skin' || k === 'plain' || k === 'leather' || k === 'gloss' || k === 'metal' || k === 'straw' || (k.slice(0, 2) === 'c:' && k.slice(0, 4) !== 'c:p:' && k !== 'c:stripe'); }
  /* detailed meshes go on layer 1 (camera only), the light one on layer 2 (mirror and shadow only) */
  function levels(rig, skel, ball, list, proxyFrom, lod2, face) {
    function sk(g, key, layer) { var m = new THREE.SkinnedMesh(g, mats(key)); m.boundingSphere = ball.clone(); g.boundingSphere = ball.clone(); m.name = key; m.layers.set(layer); rig.add(m); m.bind(skel, new THREE.Matrix4()); return m; }
    var plain = list.filter(function (e) { return plainKey(e.k); }), mid = sk(melt(plain, 1, face), 'mid', 1), far = sk(melt(plain, 2, face), 'mid', 1), px = sk(melt(proxyFrom, lod2, face), 'proxy', 2); mid.receiveShadow = far.receiveShadow = true; mid.visible = far.visible = false; px.castShadow = true; px.receiveShadow = true;
    return function (cam, blurred) { LV.setFromMatrixPosition(rig.matrixWorld).setY(LV.y + 1).applyMatrix4(cam.matrixWorldInverse); var k = cam.projectionMatrix.elements[5] / max(0.3, LV.length()), near = k > (opts.near || 0.3) && !blurred; rig.userData.blurred = blurred; if (blurred) k = min(k, 0.2); mid.visible = !near && k > 0.21; far.visible = !near && k <= 0.21; plain.forEach(function (e) { e.m.visible = near; }); list.forEach(function (e) { if (e.k === 'lens' || e.k.slice(0, 3) === 'eye' || e.k === 'plain') e.m.visible = e.k === 'plain' ? near : k > 0.1; }); };
  }
  function assemble(D, B, bag) {
    var g = new THREE.Group(), rig = new THREE.Group(), bones = [], i, tris = 0, J = B.J, k; g.add(rig); var sc = D.h || 1; rig.scale.set(sc, sc, sc);
    for (i = 0; i < 17; i++) { var b = new THREE.Bone(), p = PARENT[i]; b.position.set(J[i][0] - (p < 0 ? 0 : J[p][0]), J[i][1] - (p < 0 ? 0 : J[p][1]), J[i][2] - (p < 0 ? 0 : J[p][2])); bones.push(b); if (p < 0) rig.add(b); else bones[p].add(b); }
    g.updateMatrixWorld(true); var inv = J.map(function (j) { return new THREE.Matrix4().makeTranslation(-j[0], -j[1], -j[2]); }), skel = new THREE.Skeleton(bones, inv), ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0.05), 1.25), list = [];
    for (k in bag.m) { var geo = joinPieces(bag.m[k], true, k), m = new THREE.SkinnedMesh(geo, mats(k)); m.bindMode = 'attached'; m.boundingSphere = ball.clone(); geo.boundingSphere = ball.clone(); m.castShadow = false; m.layers.set(1); m.receiveShadow = k !== 'lens'; if (k === 'lens') m.renderOrder = 5; m.name = k; m.onBeforeRender = lodView; list.push({ k: k, g: geo, m: m }); rig.add(m); m.bind(skel, new THREE.Matrix4()); tris += geo.index.count / 3; }
    var lod = levels(rig, skel, ball, list, list.filter(function (e) { return e.k !== 'lens' && e.k.slice(0, 3) !== 'eye'; }), 2, D.skin);
    var P = B.arm, st = D.stance || 0, hy = J[0][1], Lt = J[11][1] - J[12][1], Ls = J[12][1] - J[13][1], ph = (D.seed || 1) * 1.7, v = new THREE.Vector3(), Y = 0, X = 0, wk = 0;
    function pose(o) {
      o = o || {}; var t = o.t || 0, w = o.walk || 0, sp = clamp(o.speed || 0, 0, 1.6), run = max(0, sp - 1); wk = min(1, sp * 1.4); var R = function (i, x, y, z) { bones[i].rotation.set(x || 0, y || 0, z || 0); }, id = 1 - wk, s = sin(w), c = cos(w), br = sin(t * 1.5 + ph), sway = sin(t * 0.43 + ph), sd = st >= 0 ? 1 : -1, cp = abs(st) * id;
      // legs: the weight on one hip when standing, a heel-to-toe stride when walking
      var shift = sd * 0.022 * cp + sway * 0.004 * id, tilt = sd * 0.045 * cp, ext = 0, a = [0, 1].map(function (k) { var q = k ? -1 : 1, S = s * q, C = c * q, free = (q !== sd ? cp : 0); return { th: -(0.44 + run * 0.25) * S * wk - (0.09 * wk) - 0.2 * free, sh: (0.13 + (0.85 + run * 0.4) * Math.pow(max(0, C), 1.4) + 0.12 * max(0, S)) * wk + 0.34 * free, S: S, free: free }; });
      a.forEach(function (l) { ext = max(ext, Lt * cos(l.th) + Ls * cos(l.th + l.sh)); }); bones[0].position.set(shift, hy + ext - Lt - Ls, 0); R(0, 0.03 * wk, -0.09 * s * wk, tilt + 0.03 * c * wk);
      a.forEach(function (l, k) { var o = 11 + k * 3, q = k ? -1 : 1; R(o, l.th - 0.03 * wk, (l.free ? -0.0 : 0) + 0.09 * s * wk, -tilt - shift / 0.86 - 0.03 * c * wk + q * 0.02 * l.free); R(o + 1, l.sh); R(o + 2, wk ? clamp(-(l.th + l.sh) + 0.45 * max(0, -l.S) * wk * 0 - 0.28 * max(0, l.S) * wk + 0.3 * max(0, -l.S) * wk, -0.5, 0.5) : -(l.th + l.sh)); });
      R(1, 0.02 * wk + 0.05 * run, 0.07 * s * wk, -tilt * 0.9 - 0.02 * c * wk); R(2, -0.012 * br * id + (D.slouch || 0), 0.13 * s * wk + sway * 0.015 * id, -tilt * 0.4); bones[2].scale.setScalar(1 + 0.004 * br);
      [0, 1].forEach(function (k) { var o = 5 + k * 3, q = k ? -1 : 1, S = s * q, m = P[k].prop ? 0.18 : 1; R(o, 0.42 * S * wk * m + 0.012 * br * id, 0, q * (0.012 * br * id - 0.02 * wk)); R(o + 1, -(0.12 + 0.3 * max(0, -S) + run * 0.8) * wk * m, 0, 0); R(o + 2, 0, 0, 0); });
      // the head: counters the shoulders, and looks where it is told
      Y = D.yaw || 0; X = D.pitch || 0; var L = o.look; if (typeof L === 'number') Y = L; else if (L && L.x !== undefined) { v.set(L.x, L.y === undefined ? 1.68 * sc : L.y, L.z); g.worldToLocal(v); Y = Math.atan2(v.x, v.z); X = -Math.atan2(v.y - 1.68 * sc, sqrt(v.x * v.x + v.z * v.z)); if (abs(Y) > 1.9) Y = 0; } else if (L) { Y = L.yaw || 0; X = L.pitch || 0; }
      Y = clamp(Y, -1.15, 1.15) + sin(t * 0.31 + ph * 2) * 0.05 * id; X = clamp(X, -0.5, 0.5) + sin(t * 0.47 + ph) * 0.015; R(3, X * 0.4 - (D.slouch || 0) * 0.4, Y * 0.4 - 0.1 * s * wk, 0); R(4, X * 0.6 - (D.slouch || 0) * 0.5, Y * 0.6 - 0.06 * s * wk, (D.tilt || 0) * id + 0.012 * sway);
    }
    pose({}); return { group: g, head: bones[4], pose: pose, lod: lod, info: { name: D.name, tris: Math.round(tris), meshes: Object.keys(bag.m).length } };
  }

  /* ---------------------------------------------------------------- trimmings, in the order a tailor would do them */
  function campCollar(c, G, fab, col, a0) { c.top(0, collar(G.surf, { a0: a0 || 0.62, back: 1.504, front: 1.418, w: 0.05, wf: 0.085, stand: 0.018, spread: 0.42, fwd: 0.62, pt: 1, off: 0.0075 }), 'c:' + fab, col); }
  function shirtCollar(c, G, fab, col) { c.top(0, collar(G.surf, { a0: 0.2, back: 1.512, front: 1.462, w: 0.042, wf: 0.062, stand: 0.026, spread: 0.02, fwd: 0.18, pt: 1, off: 0.005 }), 'c:' + fab, col); }
  function ribNeck(c, G, col, dr) { var P = [], nk = c.neck; for (var i = 0; i < 32; i++) { var a = i / 32 * TAU, x = sin(a) * (0.066 * nk + 0.004), z = -0.022 + cos(a) * (0.066 * nk + 0.004); P.push([x, (G.top || 1.508) - 0.6 * max(0, z + 0.03) - (dr || 0) * max(0, cos(a)) + 0.001, z]); } var q = fromGeo(sweep(P, 0.0062, 72, true)); c.top(0, q, 'c:knit', col); }
  function placket(c, G, fab, col, y0, y1, but) { c.top(0, strip(G.surf, function (u) { return [0, lerp(y0, y1, u), 0.0155, 1, 0]; }, 0.0022, 26, 3), 'c:' + fab, col); for (var y = y0 - 0.025; y > y1 + 0.03; y -= 0.078) button(c, G, 0, y, but || 0xf4efe2); }
  function button(c, G, x, y, col, r) { var z = onto(G.surf, x, y, 0.004), g = new THREE.CylinderGeometry(r || 0.0052, r || 0.0052, 0.0022, 12); g.rotateX(PI / 2); g.translate(x, y, z); c.top(0, fromGeo(g), 'gloss', col); }
  function pocket(c, G, fab, col, x, y, w, h) { c.top(0, gridPiece(8, 8, function (u, v, t) { t[0] = x + (u - 0.5) * w; t[1] = y - v * h - (v > 0.99 ? 0.008 * (1 - abs(u * 2 - 1)) : 0); t[2] = onto(G.surf, t[0], t[1], 0.0026); }, { flip: 1 }), 'c:' + fab, col); }
  function lapels(c, G, fab, col, o) {                              // o: top y, button y, width, edge(y)
    var tc = new THREE.Color(col), up = tc.clone().multiplyScalar(1.26).getHex(), dk = tc.clone().multiplyScalar(0.62).getHex(), wd = function (u) { return o.w * (u < 0.3 ? 0.72 + 0.28 * u / 0.3 + (u > 0.2 && u < 0.3 ? 0.10 : 0) - (u > 0.13 && u < 0.2 ? 0.26 : 0) : Math.pow(1 - (u - 0.3) / 0.7, 0.8)); }, sl = function (u) { return 0.12 * (u < 0.3 ? -1 : 0.2); };
    [1, -1].forEach(function (s) {
      c.top(0, gridPiece(6, 40, function (v, u, t) { var y = lerp(o.y1 || 1.482, o.y0, u), w = wd(u), e = o.edge(y) - 0.002; t[0] = s * (e + v * w); t[1] = y - v * w * sl(u); t[2] = onto(G.surf, t[0], t[1], 0.0055 + 0.0055 * sin(min(1, v * 1.06) * PI)); }), 'c:' + fab, up);
      c.top(0, gridPiece(2, 40, function (v, u, t) { var y = lerp(o.y1 || 1.482, o.y0, u), w = wd(u) + (v - 0.55) * 0.007, e = o.edge(y) - 0.002; t[0] = s * (e + w); t[1] = y - w * sl(u) - 0.002; t[2] = onto(G.surf, t[0], t[1], 0.0016); }), 'c:' + fab, dk);      // the shadow a lapel throws
      c.top(0, strip(G.surf, function (u) { return [s * (0.158 + 0.012 * sin(u * PI)), lerp(1.462, 1.33, u), 0.0013, 1, 0.1]; }, 0.0013, 14, 1), 'c:' + fab, dk);                                              // the seam at the sleeve head
    });
    c.top(0, collar(G.surf, { a0: 0.92, back: 1.512, front: 1.45, w: 0.046, wf: 0.055, stand: 0.02, spread: 0.32, fwd: 0.35, off: 0.0105 }), 'c:' + fab, o.ccol || col);
  }
  function lanyard(c, G, n, col, len) {
    var y0 = 1.485, y1 = len || 1.19; [1, -1].forEach(function (s) { c.top(0, strip(G.surf, function (u) { var x = s * lerp(0.068, 0.003, Math.pow(u, 0.9)), dx = -s * 0.065, dy = y1 - y0, l = sqrt(dx * dx + dy * dy); return [x, lerp(y0, y1, u), 0.0095, -dy / l, dx / l]; }, 0.0055, 22, 2), 'c:satin', col); });
    var z = onto(G.surf, 0, y1 - 0.05, 0.012), m = mx4(0, y1 - 0.055, z, -0.04, 0.05, 0.02), g = new THREE.BoxGeometry(0.112, 0.074, 0.003); c.top(0, fromGeo(g, m), 'gloss', 0xf2f0ea); g = new THREE.PlaneGeometry(0.106, 0.066); g.translate(0, 0, 0.0021); c.top(0, uvRect(fromGeo(g, m), badgeRect(n)), 'paper', 0xffffff); g = new THREE.CylinderGeometry(0.004, 0.004, 0.022, 8); g.translate(0, 0.045, 0.001); c.top(0, fromGeo(g, m), 'metal', 0xd8d8dc);
  }
  function tag(c, G, n, x, y) { var z = onto(G.surf, x, y, 0.006), m = mx4(x, y, z, -0.1, x * 2.2, 0.03), g = new THREE.BoxGeometry(0.082, 0.043, 0.0025); c.top(0, fromGeo(g, m), 'gloss', 0xf2f0ea); g = new THREE.PlaneGeometry(0.078, 0.039); g.translate(0, 0, 0.0017); c.top(0, uvRect(fromGeo(g, m), badgeRect(n)), 'paper', 0xffffff); }
  function necktie(c, G, col, y1, fab) { var P = function (u) { return [0.004 * sin(u * 5), lerp(1.445, y1, u), u > 0.94 ? 0.037 * (1 - (u - 0.94) / 0.062) : lerp(0.017, 0.039, u), 1, 0]; }; c.top(0, strip(G.surf, P, 0.007, 30, 4), 'c:' + (fab || 'satin'), col); var g = new THREE.CylinderGeometry(0.021, 0.0145, 0.036, 12); g.scale(1, 1, 0.62); c.top(0, fromGeo(g, mx4(0, 1.449, onto(G.surf, 0, 1.449, 0.004), -0.35, 0, 0)), 'c:' + (fab || 'satin'), col); }
  function pen(c, k, col) { var J = c.J, o = 5 + k * 3, m = handMatrix(c.B, k), g = new THREE.CylinderGeometry(0.0046, 0.0046, 0.115, 10), T = function (g, mat, cl) { g.rotateX(0.35); g.rotateZ(0.7); g.translate(-0.04, -0.096, 0.034); c.bag.add(mat, dress(fromGeo(g, m.clone()), { color: cl, bone: o + 2 })); }; T(g, 'gloss', col); g = new THREE.CylinderGeometry(0.0052, 0.0052, 0.045, 10); g.translate(0, 0.045, 0); T(g, 'gloss', col); g = new THREE.CylinderGeometry(0.0046, 0.001, 0.014, 10); g.translate(0, -0.064, 0); T(g, 'metal', 0xe0e0e0); }
  function board(c, k, v) { var o = 5 + k * 3, a = c.J[o + 1], b = c.J[o + 2], s = k ? -1 : 1, m = mx4(b[0] - s * 0.045, b[1] + 0.062, b[2] + 0.05, 0.42, s * 0.3, s * 0.04); clipboard(c.bag.add, m, o + 1, v); }
  function openTo(a, b, y0, y1) { return function (y) { return lerp(b, a, ss(y0, y1, y)); }; }      // half-width a at the chest, b at the hem
  function vee(w, y0, y1) { return function (y) { return y < y0 ? 0 : w * (y - y0) / (y1 - y0) + 0.002; }; }
  var CH_ = { ease: [0.012, 0.012, 0.021], hem: 0.036, fold: 0.0042, fab: 'twill', seed: 4 }, SHORTS = { ease: [0.022, 0.034, 0.03], hem: 0.545, fold: 0.0045, fab: 'twill', seed: 6 };
  function mk(o, p) { var q = {}, k; for (k in o) q[k] = o[k]; for (k in p) q[k] = p[k]; return q; }
  function TEE(p) { return mk({ ease: 0.011, flare: 0.05, hem: 0.855, sleeve: 0.35, fold: 0.0016, fab: 'cotton', col: 0xf3f1ec, seed: 2 }, p); }
  function SHIRT(p) { return mk({ ease: 0.02, hem: 0.81, sleeve: 0.78, sease: 0.016, sflare: 0.01, flare: 0.05, fold: 0.004, fab: 'cotton', seed: 5 }, p); }
  function BLAZER(p) { return mk({ ease: 0.03, hem: 0.765, sleeve: 1.93, sease: 0.02, sflare: 0.004, flare: 0.09, fold: 0.0034, fab: 'twill', seam: 0.022, seed: 7, open: function (y) { return y > 1.13 ? 0.012 + (y - 1.13) * 0.2 : 0.012 + (1.13 - y) * (1.13 - y) * 0.5; } }, p); }
  function GOWN(p) { return mk({ ease: 0.036, hem: 0.36, sleeve: 1.6, sease: 0.03, sflare: 0.055, flare: 0.17, fold: 0.006, fab: 'cotton', seed: 9, open: openTo(0.06, 0.13, 0.7, 1.45) }, p); }
  function tailor(c, G, fab, col, o) { o = o || {}; lapels(c, G, fab, col, mk({ y0: 1.14, w: 0.075, edge: G.open }, o)); button(c, G, G.open(1.12) + 0.014, 1.115, o.btn || 0x2a2018, 0.009); pocket(c, G, fab, col, 0.112, 0.965, 0.13, 0.05); pocket(c, G, fab, col, -0.112, 0.965, 0.13, 0.05); if (o.sq) pocket(c, G, 'satin', o.sq, 0.1, 1.355, 0.07, 0.026); }
  function robe(c, G, col, trim) { [1, -1].forEach(function (s) { c.top(0, strip(G.surf, function (u) { var y = lerp(1.47, G.hem + 0.012, u); return [s * (G.open(y) + 0.028), y, 0.029, 1, 0]; }, 0.004, 40, 3), 'c:satin', trim); }); c.top(0, collar(G.surf, { a0: 0.75, back: 1.515, front: 1.44, w: 0.07, wf: 0.06, stand: 0.012, spread: 0.4, fwd: 0.5 }), 'c:satin', trim); }

  function PALMER() {
var tee = TEE({ ease: 0.013, hem: 0.875, fold: 0.0022 }), jk = BLAZER({ col: 0x8f9bb4, fab: 'linen', ease: 0.027, hem: 0.785, sleeve: 1.5, sease: 0.019, sflare: 0.008, fold: 0.0046, open: openTo(0.064, 0.10, 0.85, 1.40) });
    return person({ id: 'palmer', name: 'Palmer', hero: 1, seed: 3, h: 1.0, stance: 1, skin: 0xe6b391, eye: 0x5f7f92, build: { belly: 0.12 },
      face: { neck: 1.07, nose: [1.02, 1.0, 1], brow: 0.9, lip: 0.95, lid: 0.9, sag: 0.25, stern: 0.1, frown: -0.5 }, C: { lip: 0xb0564c, hair: 0xa9874f, scalp: 0xa07c48, brows: 0x8a6a40, stubble: 0.42, stubCol: 0x8a6640 }, hair: { style: 'short', line: 'full', low: -0.006, fine: 1, cols: [0xd9b574, 0xc49a58, 0xe4c78f, 0xa9824a, 0xd0ab66] }, brow: [0x9a7848, 0x846238],
      specs: { w: 0.049, h: 0.0365, p: 3.2, col: 0x17120f, r: 0.0026 }, tops: [tee, jk], legs: mk(CH_, { col: 0xcbb994 }), shoe: { kind: 'trainer', col: 0xd6d0c4, sole: 0xf2efe8 },
      trim: function (c) { ribNeck(c, tee, 0xf3f1ec); lapels(c, jk, 'linen', 0x8f9bb4, { y0: 1.03, w: 0.058, edge: jk.open }); pocket(c, jk, 'linen', 0x929eb7, 0.158, 0.985, 0.10, 0.045); pocket(c, jk, 'linen', 0x929eb7, -0.158, 0.985, 0.10, 0.045);
        var bell = function (x) { return 1.262 + 0.074 * Math.exp(-x * x * 1500); }; c.top(0, strip(tee.surf, function (u) { var x = lerp(-0.057, 0.057, u), d = -2 * 1500 * x * 0.074 * Math.exp(-x * x * 1500), l = sqrt(1 + d * d); return [x, bell(x), 0.0019, -d / l, 1 / l]; }, 0.0016, 44, 1), 'plain', 0x6b4fa0); c.top(0, strip(tee.surf, function (u) { return [lerp(-0.061, 0.061, u), 1.258, 0.0013, 0, 1]; }, 0.0016, 20, 1), 'plain', 0x6b4fa0);
        [-1, 1].forEach(function (q) { c.top(0, gridPiece(10, 3, function (u, v, t) { t[0] = q * lerp(0.036, 0.057, u); t[1] = lerp(1.2585, bell(t[0]), v); t[2] = onto(tee.surf, t[0], t[1], 0.0013); }, { flip: q < 0 }), 'plain', 0xe0603a); });                      // the tails are rejected
        tag(c, jk, 11, -0.135, 1.285); } });
  }
  var REV = [
    // 1: the emeritus: white beard, panama, navy blazer over a holiday shirt, shorts, long socks, clipboard
    function () { var s = SHIRT({ ease: 0.014, hem: 0.86, fab: 'p:sunset', open: vee(0.05, 1.33, 1.46), fold: 0.002, sleeve: 0.22, sease: 0.004 }), b = BLAZER({ col: 0x1d2a4a }); return { name: 'the emeritus', h: 0.99, stance: -1, skin: 0xe2a98a, eye: 0x6a8494, armL: 'clip', build: { belly: 0.75, waist: 1.12, hip: 1.03 }, face: { sag: 1, nose: [1.12, 1.18, 1], fat: 0.5, brow: 1.3, stern: 0.8, frown: 0.6, lid: 0.72, bushy: 1.5 }, C: { lip: 0xa85a50, brows: 0xb8b4ac, hair: 0xc8c4bc, scalp: 0xc0b8ac, stubble: 1.2, stubCol: 0xd8d4cc }, hair: { style: 'crop', line: 'recede', cols: [0xe8e4dc, 0xd0ccc4, 0xf4f0ea], len: 0.03 }, beard: { cols: [0xf0ece4, 0xd8d4cc, 0xc4beb4], len: 0.03, lift: 0.016 }, brow: [0xe0dcd4, 0xc4c0b8], hat: { kind: 'panama', band: 0x1d2a4a }, specs: { w: 0.044, h: 0.034, p: 2.4, col: 0xc9a24a, metal: 1, r: 0.0013, y: -0.006 }, tops: [s, b], legs: mk(SHORTS, { col: 0xcdb891 }), sock: { h: 0.43, col: 0xe8e2d2 }, shoe: { kind: 'loafer', col: 0x5a2f1a },
      trim: function (c) { campCollar(c, s, 'p:sunset'); tailor(c, b, 'twill', 0x1d2a4a, { btn: 0xc9a24a, sq: 0xe8764e }); board(c, 0, 0); lanyard(c, b, 0, 0xa3202c, 1.24); } }; },
    // 2: Reviewer 2: shaved head, moustache, burgundy blazer, black tie, red pen raised
    function () { var s = SHIRT({ ease: 0.012, hem: 1.0, sleeve: 1.97, sease: 0.008, sflare: 0.003, col: 0xf0ede6, fold: 0.0015 }), b = BLAZER({ col: 0x9c2433, fab: 'twill' }); return { name: 'Reviewer 2', h: 1.03, stance: 1, skin: 0xd9a07c, eye: 0x4a3a2a, armR: 'pen', build: { sh: 1.06, limb: 1.05 }, star: 1, face: { sag: 0.8, brow: 1.35, jaw: 1.06, chin: 1.08, stern: 0.95, frown: 0.9, lid: 0.72, nose: [1.06, 1.05, 1.2] }, C: { lip: 0x9a4a42, brows: 0x4a3426, hair: 0x5a4a40, stubble: 0.5, stubCol: 0x4a382c, scalp: 0x8a6a54, shave: 0.34, tache: 0x5a3a28, line: 'full' }, beard: { kind: 'tache', cols: [0x5a3e2a, 0x6e4e36, 0x46301f, 0x84644a] }, brow: [0x4e3828, 0x64493a], hat: null, tops: [s, b], legs: mk(CH_, { col: 0x3a3a48 }), shoe: { kind: 'loafer', col: 0x2a201a },
      trim: function (c) { shirtCollar(c, s, 'cotton', 0xf4f1ea); necktie(c, s, 0x14141a, 1.0); tailor(c, b, 'twill', 0x9c2433, { btn: 0x1a1210, sq: 0xf4f1ea }); pen(c, 1, 0xc41420); lanyard(c, b, 1, 0x17171c, 1.17); } }; },
    // 3: the methodologist: grey bun, cat-eye spectacles, floral blouse, open cardigan, clipboard
    function () { var s = SHIRT({ ease: 0.014, hem: 0.84, fab: 'p:pink', sleeve: 0.22, sease: 0.004, open: vee(0.045, 1.37, 1.46), fold: 0.0025 }), k = BLAZER({ ease: 0.026, hem: 0.70, fab: 'knit', col: 0x5f7a72, sleeve: 1.9, fold: 0.005, open: openTo(0.055, 0.075, 0.8, 1.4) }); return { name: 'the methodologist', fem: 1, h: 0.935, stance: 1, skin: 0xe8b99c, eye: 0x6f8a7a, armR: 'clip', build: { waist: 1.12, hip: 1.05 }, face: { sag: 0.8, jaw: 0.9, chin: 0.88, brow: 0.35, stern: 0.9, frown: 0.7, lid: 0.8, lip: 0.95, nose: [0.96, 0.88, 0.9], neck: 0.86, wid: 0.95 }, C: { lip: 0xa8404a, lipA: 0.3, brows: 0x8a8078, hair: 0xa8a29a, scalp: 0xa8a29a }, hair: { style: 'bun', line: 'full', cols: [0xc4c0ba, 0xb4b0aa, 0xd4d0ca, 0xa8a49e] }, brow: [0x9a928a, 0x847c74], specs: { w: 0.049, h: 0.034, p: 2.7, col: 0x7a1f3a, r: 0.0024, cat: 1 }, tops: [s, k], legs: mk(CH_, { col: 0xe6dfd0, fab: 'linen', ease: [0.014, 0.022, 0.034] }), shoe: { kind: 'loafer', col: 0xa8683a },
      trim: function (c) { campCollar(c, s, 'p:pink'); [1, -1].forEach(function (q) { c.top(0, strip(k.surf, function (u) { var y = lerp(1.47, 0.715, u); return [q * (k.open(y) + 0.013), y, 0.0145, 1, 0]; }, 0.003, 34, 2), 'c:knit', 0x54706a); }); lanyard(c, s, 2, 0x1f6f78, 1.16); board(c, 1, 1); } }; },
    // 4: the statistical editor: mortarboard, dark beard, gown open over a T-shirt and swimming shorts
    function () { var t = TEE({ col: 0xe8a23a, hem: 0.84 }), g = GOWN({ col: 0x2a2a38 }); return { name: 'the statistical editor', h: 1.0, stance: -1, skin: 0x7a4a30, eye: 0x2e1c12, armL: 'hip', build: { sh: 1.05, limb: 1.04 }, face: { jaw: 1.04, brow: 1.1, nose: [0.95, 1.28, 0.85], lip: 1.35, stern: 1, frown: 0.6, lid: 0.82 }, C: { dark: 0.8, lip: 0x6e3a34, brows: 0x120c0a, hair: 0x1a1210, scalp: 0x1a1210, stubble: 1.6, stubCol: 0x120c0a }, hair: { style: 'crop', line: 'low', cols: [0x1c1512, 0x2a201a, 0x120d0b], len: 0.012, lift: 0.006 }, beard: { cols: [0x1c1512, 0x2c221c, 0x100c0a], len: 0.016, lift: 0.009 }, brow: [0x14100e], hat: { kind: 'mortar' }, tops: [t, g], legs: mk(SHORTS, { col: 0xffffff, fab: 'p:palmer' }), shoe: { kind: 'trainer', col: 0x2a2f3a, sole: 0xe8e6e0 },
      trim: function (c) { ribNeck(c, t, 0xe8a23a); robe(c, g, 0x2a2a38, 0xa02438); } }; },
    // 5: the generalist: bucket hat, sunglasses, a stomach, a polo shirt, white socks
    function () { var p = SHIRT({ ease: 0.018, hem: 0.835, fab: 'cotton', col: 0x8fc4b8, sleeve: 0.7, open: vee(0.028, 1.36, 1.46), fold: 0.0045 }); return { name: 'the generalist', h: 0.97, stance: 1, skin: 0xe49a7c, eye: 0x5a7a8a, noEyes: 1, armL: 'hip', armR: 'hip', build: { belly: 1.5, waist: 1.24, hip: 1.12, sh: 1.04, limb: 1.12 }, face: { fat: 1.5, neck: 1.2, jaw: 1.1, sag: 0.5, nose: [1, 1.2, 0.9], frown: 1, stern: 0.6 }, C: { lip: 0xb05a50, brows: 0x6a4a30, hair: 0x7a5a3a, stubble: 0.7, stubCol: 0x6a4a34 }, hair: { style: 'crop', line: 'full', cols: [0x7a5a3a, 0x8a6844, 0x604428], len: 0.02 }, brow: [0x6a4a30], hat: { kind: 'bucket', col: 0xe2d2ac }, specs: { w: 0.054, h: 0.041, p: 2.9, col: 0x15110f, dark: 0x241a26, r: 0.003 }, tops: [p], legs: mk(SHORTS, { col: 0x3d4a66 }), sock: { h: 0.26, col: 0xf2f0ea }, shoe: { kind: 'trainer', col: 0xd8d4ca, sole: 0xf4f2ec },
      trim: function (c) { shirtCollar(c, p, 'knit', 0x7ab4a8); lanyard(c, p, 4, 0xa3202c, 1.2); } }; },
    // 6: the associate editor: braids, sunglasses, a cream blazer over a dark top, red pen
    function () { var t = TEE({ col: 0x1f5a5a, hem: 0.86, ease: 0.008 }), b = BLAZER({ col: 0xe8dcc4, fab: 'linen', ease: 0.024, open: openTo(0.045, 0.06, 0.85, 1.35) }); return { name: 'the associate editor', fem: 1, h: 0.97, stance: -1, skin: 0x5e3622, eye: 0x24140c, noEyes: 1, armR: 'pen', face: { jaw: 0.92, chin: 0.92, brow: 0.3, nose: [0.93, 1.12, 0.8], lip: 1.45, frown: 0.5, neck: 0.84, wid: 0.95, cheek: 1.15 }, C: { dark: 1, lip: 0x8a2a3a, lipA: 0.2, brows: 0x0e0a08, hair: 0x140e0c, scalp: 0x140e0c }, hair: { style: 'braids', line: 'full', cols: [0x1c1411, 0x2a1e18, 0x100b09] }, brow: [0x100c0a], specs: { w: 0.056, h: 0.05, p: 2.3, col: 0x3a2014, dark: 0x2a1420, r: 0.0028 }, tops: [t, b], legs: mk(CH_, { col: 0xe8dcc4, fab: 'linen', ease: [0.012, 0.02, 0.03] }), shoe: { kind: 'loafer', col: 0xb8502e },
      trim: function (c) { ribNeck(c, t, 0x1f5a5a, 0.004); lapels(c, b, 'linen', 0xefe4ce, { y0: 1.02, w: 0.07, edge: b.open }); pocket(c, b, 'linen', 0xe8dcc4, 0.125, 0.95, 0.1, 0.05); pocket(c, b, 'linen', 0xe8dcc4, -0.125, 0.95, 0.1, 0.05); lanyard(c, t, 5, 0xc9a24a, 1.12); pen(c, 1, 0xc41420); } }; },
    // 7: the theorist: tall and thin, tweed jacket, bow tie, shorts, socks pulled up
    function () { var s = SHIRT({ ease: 0.01, hem: 0.99, fab: 'stripe', sleeve: 1.97, sease: 0.007, fold: 0.0015 }), b = BLAZER({ fab: 'tweed', col: 0xa08458, ease: 0.026 }); return { name: 'the theorist', h: 1.07, stance: 1, skin: 0xe8c0a4, eye: 0x7a8a6a, armL: 'clip', armR: 'pen', build: { sh: 0.94, waist: 0.9, hip: 0.92, limb: 0.86 }, face: { wid: 0.93, jaw: 0.94, fat: -0.4, nose: [1.2, 0.9, 1.4], noseZ: 0.003, sag: 0.7, brow: 1.2, stern: 1.1, frown: 0.7, lid: 0.8, neck: 0.9 }, C: { lip: 0xa8645a, brows: 0x6a3a20, hair: 0x8a4a28, scalp: 0x8a4a28, freckles: 1, stubble: 0.2 }, hair: { style: 'curly', line: 'recede', cols: [0xb0602e, 0x8e4a24, 0xc8763a], lift: 0.03, len: 0.05 }, brow: [0x8a4a26, 0x6a3a20], specs: { w: 0.044, h: 0.042, p: 2, col: 0x3a2414, r: 0.0022 }, tops: [s, b], legs: mk(SHORTS, { col: 0x7a6a4a, fab: 'twill' }), sock: { h: 0.45, col: 0x8a2a2a }, shoe: { kind: 'loafer', col: 0x3a2012 },
      trim: function (c) { shirtCollar(c, s, 'stripe'); bow(c, s, 0x2a5a4a); tailor(c, b, 'tweed', 0xa08458, { btn: 0x4a2e18, sq: 0xc41e2c }); board(c, 0, 1); pen(c, 1, 0xc41420); } }; },
    // 8: the ethics chair: broad sun hat, very large sunglasses, gown over a summer blouse
    function () { var s = SHIRT({ ease: 0.012, hem: 0.85, fab: 'p:lemon', sleeve: 0.22, sease: 0.004, open: vee(0.05, 1.36, 1.46), fold: 0.0025 }), g = GOWN({ col: 0x5a1626, hem: 0.40, ease: 0.03 }); return { name: 'the ethics chair', fem: 1, h: 0.955, stance: -1, skin: 0xe0a884, eye: 0x5a4a3a, noEyes: 1, armR: 'clip', build: { hip: 1.02 }, face: { jaw: 0.92, chin: 0.92, brow: 0.3, sag: 0.4, nose: [1.02, 0.86, 1], lip: 1.2, frown: 0.9, neck: 0.85, wid: 0.95 }, C: { lip: 0xb01e30, lipA: 0.2, brows: 0x4a2c1c, hair: 0x5a3220, scalp: 0x5a3220 }, hair: { style: 'bob', line: 'full', cols: [0x7a4228, 0x5e3220, 0x8e5030, 0x4a2618] }, brow: [0x4a2c1c], hat: { kind: 'sun', band: 0x1f6f78, tilt: -0.06, roll: -0.05 }, specs: { w: 0.06, h: 0.055, p: 2.5, col: 0x120e10, dark: 0x1c1822, r: 0.0032 }, tops: [s, g], legs: mk(CH_, { col: 0xf0e8d8, fab: 'linen', ease: [0.012, 0.022, 0.036] }), shoe: { kind: 'loafer', col: 0xd0a878 },
      trim: function (c) { campCollar(c, s, 'p:lemon'); robe(c, g, 0x5a1626, 0xc9a24a); lanyard(c, s, 7, 0x1f6f78, 1.15); board(c, 1, 0); } }; },
    // 9: the early-career reviewer: visor cap, blazer over a T-shirt, more certain than anyone
    function () { var t = TEE({ col: 0xf0ece4 }), b = BLAZER({ col: 0x3a7a80, fab: 'linen', open: openTo(0.05, 0.075, 0.85, 1.35), sleeve: 1.62 }); return { name: 'the early-career reviewer', h: 1.0, stance: 1, skin: 0xd8a578, eye: 0x33231a, armL: 'hip', build: { sh: 0.98, waist: 0.96 }, face: { jaw: 0.98, brow: 0.6, nose: [0.94, 1.02, 0.6], lip: 1.05, stern: 0.9, frown: 0.6, lid: 0.72, cheek: 1.1 }, C: { lip: 0xa85a50, brows: 0x14100e, hair: 0x181210, scalp: 0x181210 }, hair: { style: 'short', line: 'low', cols: [0x1e1815, 0x2a221e, 0x14100e], part: -0.03, k: 0.8, lift: 0.024 }, brow: [0x181210], specs: { w: 0.048, h: 0.041, p: 2.6, col: 0xb8b8c0, metal: 1, r: 0.0013 }, tops: [t, b], legs: mk(CH_, { col: 0x2c3040 }), shoe: { kind: 'trainer', col: 0xf0eee8, sole: 0xf6f4ee },
      trim: function (c) { ribNeck(c, t, 0xf0ece4); lapels(c, b, 'linen', 0x3a7a80, { y0: 1.05, w: 0.062, edge: b.open }); lanyard(c, t, 8, 0xe8764e, 1.14); pocket(c, b, 'linen', 0x3a7a80, 0.135, 0.95, 0.1, 0.05); pocket(c, b, 'linen', 0x3a7a80, -0.135, 0.95, 0.1, 0.05); } }; }
  ];
  function bow(c, G, col) { var z = onto(G.surf, 0, 1.452, 0.006); [1, -1].forEach(function (s) { c.top(0, gridPiece(8, 6, function (u, v, t) { t[0] = s * u * 0.056; t[1] = 1.452 + (v - 0.5) * (0.018 + 0.036 * sin(u * 2.2)); t[2] = z + 0.007 * sin(u * PI) - u * u * 0.012 + 0.003 * sin(v * PI * 3) * u; }), 'c:satin', col); }); var g = new THREE.SphereGeometry(0.0115, 10, 8); g.scale(0.8, 1, 0.8); g.translate(0, 1.452, z + 0.003); c.top(0, fromGeo(g), 'c:satin', col); }
  var NPCS = [
    // the postdoc: backpack straps, a T-shirt, three contracts in four years
    function () { var t = TEE({ col: 0x6a86a8, ease: 0.016, sleeve: 0.62, hem: 0.83, fold: 0.0036, sflare: 0.012 }); return { name: 'the postdoc', fem: 1, h: 0.94, stance: 1, skin: 0xe6b496, eye: 0x4a5a3a, armL: 'strap', slouch: 0.05, build: {}, face: { jaw: 0.94, chin: 0.92, brow: 0.3, nose: [0.93, 0.92, 0.85], lip: 1.1, neck: 0.85, wid: 0.95, sag: 0.35, lid: 0.86 }, C: { lip: 0xb0605a, brows: 0x4a2e1e, hair: 0x5a3a26, scalp: 0x5a3a26, freckles: 1 }, hair: { style: 'bun', line: 'full', cols: [0x7a4e30, 0x5e3a24, 0x946240], by: 0.118, bz: -0.075, br: 0.036 }, brow: [0x4e3220], specs: { w: 0.048, h: 0.044, p: 2.1, col: 0xc9a24a, metal: 1, r: 0.0012 }, tops: [t], legs: mk(CH_, { col: 0x3c4a68, ease: [0.01, 0.012, 0.02] }), shoe: { kind: 'trainer', col: 0xb8443e, sole: 0xf4f2ec },
      trim: function (c) { ribNeck(c, t, 0x6a86a8); pack(c, t, 0x2f3a34); lanyard(c, t, 9, 0x1f6f78, 1.14); } }; },
    // research finance: shirt sleeves, a tie, trousers with a crease
    function () { var s = SHIRT({ ease: 0.015, hem: 1.0, flare: 0, col: 0xdfe6ee, sleeve: 1.35, sease: 0.013, fold: 0.0034, fab: 'cotton' }); return { name: 'research finance', h: 1.0, stance: -1, skin: 0xc48a62, eye: 0x33221a, armR: 'clip', build: { belly: 0.5, waist: 1.06 }, face: { sag: 0.6, jaw: 1.0, nose: [1.05, 1.05, 1.1], stern: 0.5, frown: 0.4, lid: 0.8, fat: 0.3 }, C: { lip: 0x9a5248, brows: 0x1e1612, hair: 0x2a201a, scalp: 0x2a201a, stubble: 0.5, stubCol: 0x2a201a }, hair: { style: 'short', line: 'recede', cols: [0x2e241e, 0x3e322a, 0x4e443c], part: 0.03, k: 0.75, lift: 0.013, len: 0.05 }, brow: [0x1e1612], specs: { w: 0.05, h: 0.031, p: 3.2, col: 0x2a2a30, r: 0.0022 }, tops: [s], legs: mk(CH_, { col: 0x3a3c44, waist: 1.045, we: 0.0245, ease: [0.014, 0.012, 0.02] }), shoe: { kind: 'loafer', col: 0x1c1410 },
      trim: function (c) { shirtCollar(c, s, 'cotton', 0xf0f2f4); placket(c, s, 'cotton', 0xdfe6ee, 1.42, 1.04); necktie(c, s, 0x2f6a4a, 1.03); pocket(c, s, 'cotton', 0xdfe6ee, 0.09, 1.32, 0.085, 0.1); c.bag.add('leather', dress(band(c.B, 1.008, 1.05, 0.031), { color: 0x2a1a10, bone: 0 })); lanyard(c, s, 10, 0x2f5a34, 1.17); board(c, 1, 0); } }; }
  ];
  function pack(c, G, col) {
    [1, -1].forEach(function (s) { c.top(0, strip(G.surf, function (u) { return [s * (0.088 + 0.045 * u * u), lerp(1.462, 1.13, u), 0.0175, 1, 0]; }, 0.006, 22, 2), 'c:twill', col); });
    var f = function (x, y, z) { return smin(rbox(x, y - 1.22, z + 0.215, 0.145, 0.215, 0.075, 0.06), rbox(x, y - 1.13, z + 0.3, 0.11, 0.1, 0.035, 0.03), 0.02) + 0.002 * noise(x * 14, y * 14, z * 14); }, p = net(f, axis([-0.2, .016, 0.2]), axis([0.95, .016, 1.48]), axis([-0.36, .014, -0.1]), { neps: 0.004 }); occlude(p, c.B.solid, [0.02, 0.06], 0.6); p.uv = new Float32Array(p.pos.length / 3 * 2); for (var i = 0; i < p.uv.length / 2; i++) { p.uv[i * 2] = p.pos[i * 3] + p.pos[i * 3 + 2]; p.uv[i * 2 + 1] = p.pos[i * 3 + 1]; } c.bag.add('c:twill', dress(p, { color: col, bone: 2 }));
  }
  function numbered(D, i, base) { D.id = base + i; D.seed = i * 7 + (base === 'rev' ? 11 : 91); return person(D); }
  /* ================================================================ BOX: the game's boxMan(), same numbers, made by a toymaker
   * quest.js measures: body .9 x 1.1 x .5 at 1.35, head .8 cube at 2.35, arms .26 x 1 x .26 at +-.6, legs .34 x .9 x .34 at +-.22, hair to 2.84.
   * Everything is built in those units and scaled by BS so that the top of the hair is 1.8. */
  var BS = 1.8 / 2.84;
  function soft(w, h, d, r, o) {                                    // a box with rounded edges; uv in world units (so the weave is the same size everywhere); o.f moves points
    o = o || {}; var n = o.n || (max(w, h, d) < 0.27 ? 1 : 2), P = [], N = [], U = [], D = [], e = [w / 2, h / 2, d / 2];
    r = min(r, e[0] * 0.98, e[1] * 0.98, e[2] * 0.98); var F = [[2, 0, 1], [0, 2, 1], [1, 0, 2]];      // [normal axis, u axis, v axis]
    F.forEach(function (a) { [1, -1].forEach(function (s) {
      var gu = [], gv = [], i, j, mu = o.mu || 1, mv = o.mv || 1; function ticks(E, m) { var t = []; for (var i = 0; i <= n; i++) t.push(-E + r - r * cos(i / n * PI / 2) * 1); for (i = 1; i < m; i++) t.push(lerp(-E + r, E - r, i / m)); for (i = 0; i <= n; i++) t.push(E - r + r * sin(i / n * PI / 2)); return t; }
      gu = ticks(e[a[1]], mu); gv = ticks(e[a[2]], mv); var b = P.length / 3;
      for (j = 0; j < gv.length; j++) for (i = 0; i < gu.length; i++) { var p = [0, 0, 0], q = [0, 0, 0], k; p[a[0]] = s * e[a[0]]; p[a[1]] = gu[i]; p[a[2]] = gv[j]; for (k = 0; k < 3; k++) q[k] = clamp(p[k], -e[k] + r, e[k] - r); var v = norm3([p[0] - q[0], p[1] - q[1], p[2] - q[2]]); for (k = 0; k < 3; k++) p[k] = q[k] + v[k] * r; P.push(p[0], p[1], p[2]); N.push(v[0], v[1], v[2]); U.push(gu[i] + (a[0] === 0 ? 0.37 : 0), gv[j]); }
      var nu = gu.length; for (j = 0; j < gv.length - 1; j++) for (i = 0; i < nu - 1; i++) { var A = b + i + j * nu, B = A + 1, C = A + nu, E = C + 1; D.push(A, B, C, B, E, C); }
    }); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(D);
    if (o.f) { for (var i = 0; i < P.length; i += 3) { var t = o.f(P[i], P[i + 1], P[i + 2]); P[i] = t[0]; P[i + 1] = t[1]; P[i + 2] = t[2]; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); }
    // faces are wound to agree with their normals
    var id = D, p0 = P, m = new THREE.Vector3(), q0 = new THREE.Vector3(), q1 = new THREE.Vector3(); for (i = 0; i < id.length; i += 3) { var a = id[i] * 3, b2 = id[i + 1] * 3, c = id[i + 2] * 3; q0.set(p0[b2] - p0[a], p0[b2 + 1] - p0[a + 1], p0[b2 + 2] - p0[a + 2]); q1.set(p0[c] - p0[a], p0[c + 1] - p0[a + 1], p0[c + 2] - p0[a + 2]); m.crossVectors(q0, q1); if (m.x * (N[a] + N[c]) + m.y * (N[a + 1] + N[c + 1]) + m.z * (N[a + 2] + N[c + 2]) < 0) { var t2 = id[i + 1]; id[i + 1] = id[i + 2]; id[i + 2] = t2; } } g.setIndex(id); if (o.f) g.computeVertexNormals(); g.userData.whd = [w, h, d];
    return g;
  }
  function boxPerson(D) {
    var limbs = ['core', 'head', 'la', 'ra', 'll', 'rl'], bag = {}, G = { la: [-0.6, 1.85, 0], ra: [0.6, 1.85, 0], ll: [-0.22, 0.85, 0], rl: [0.22, 0.85, 0], head: [0, 1.93, 0], core: [0, 0, 0] };
    function add(l, mat, g, col, x, y, z, rx, ry, rz) { var p = g.pos ? g : fromGeo(g), o = G[l]; if (x !== undefined) p = movePieceKeep(p, mx4(x - o[0], y - o[1], z - o[2], rx, ry, rz)); boxAO(p, l, o); if (/^(glass|shades|gloss)$/.test(mat)) p.lod = [p.idx, p.idx]; if (!p.col) dress(p, { color: col, warm: mat === 'skin' ? 0.3 : 0 }); rest(p, l); put(mat, p); if (g.userData && g.userData.whd && cast.indexOf(mat.slice(0, 2)) >= 0) { var w = g.userData.whd, k = min(0.012, w[0] / 5, w[1] / 5, w[2] / 5), q = fromGeo(new THREE.BoxGeometry(w[0] - k * 2, w[1] - k * 2, w[2] - k * 2)); if (x !== undefined) q = movePiece(q, mx4(x - o[0], y - o[1], z - o[2], rx, ry, rz)); var tn = mean(mat), cc = new THREE.Color(col === undefined ? 0xffffff : col); dress(q); for (var j = 0; j < q.col.length; j += 3) { q.col[j] = cc.r * tn[0]; q.col[j + 1] = cc.g * tn[1]; q.col[j + 2] = cc.b * tn[2]; } rest(q, l); put('caster', q); } return p; }
    var cast = ['c:', 'sk', 'bo', 'gl', 'st', 'sh', 'le']; function put(k, p) { (bag[k] || (bag[k] = [])).push(p); }
    function rest(p, l) { var o = G[l], b = limbs.indexOf(l), i; for (i = 0; i < p.pos.length; i += 3) { p.pos[i] += o[0]; p.pos[i + 1] += o[1]; p.pos[i + 2] += o[2]; } p.si = new Uint8Array(p.pos.length / 3 * 4); p.sw = new Float32Array(p.pos.length / 3 * 4); for (i = 0; i < p.si.length; i += 4) { p.si[i] = b; p.sw[i] = 1; } }
    function movePieceKeep(p, m) { var q = movePiece(p, m); return q; }
    /* what stands next to what: soft contact shade under the chin, between the legs, inside the arms, at the ankles */
    function boxAO(p, l, o) { var n = p.pos.length / 3, a = p.ao = new Float32Array(n).fill(1); for (var i = 0; i < n; i++) { var x = p.pos[i * 3] + o[0], y = p.pos[i * 3 + 1] + o[1], z = p.pos[i * 3 + 2] + o[2], nx = p.nor[i * 3], ny = p.nor[i * 3 + 1], v = 1; if (l === 'core') { v *= 1 - 0.5 * ss(1.72, 1.92, y) * ss(-0.3, 0.9, ny + 0.4) * (y > 1.7 ? 1 : 0); if (abs(nx) > 0.6) v *= 0.5 + 0.5 * ss(1.1, 0.75, y); if (ny < -0.5) v *= 0.45; } else if (l === 'head') { if (ny < -0.5) v *= 0.62; v *= 1 - 0.14 * ss(2.08, 1.94, y); } else if (l === 'la' || l === 'ra') { if (x * nx < 0) v *= 0.52; } else { if (x * nx < 0) v *= 0.45; v *= 0.62 + 0.38 * ss(0.92, 0.7, y); } a[i] = v; } }
    function stitch(l, col, pts, w) {                               // along a path of points with normals [x, y, z, nx, ny, nz]: a fine running stitch on the hero, a pressed seam on everybody else
      for (var k = 0; k < pts.length - 1; k++) { var a = pts[k], b = pts[k + 1], L = sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])), n = D.stitched ? Math.round(L / 0.021) : 1; for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, X = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), N = new THREE.Vector3(a[3], a[4], a[5]), Z = new THREE.Vector3().crossVectors(X, N), m = new THREE.Matrix4().makeBasis(X, N, Z); m.setPosition(lerp(a[0], b[0], t) - G[l][0], lerp(a[1], b[1], t) - G[l][1], lerp(a[2], b[2], t) - G[l][2]); var g; if (D.stitched) { g = new THREE.CylinderGeometry(0.7, 0.7, 2, 4, 1, true); g.rotateZ(PI / 2); g.scale(0.0068, 0.0026, 0.0028); } else g = new THREE.BoxGeometry(L, 0.0022, 0.0065); g = dress(fromGeo(g, m), { color: D.stitched ? col : new THREE.Color(col).multiplyScalar(0.3).getHex() }); g.lod = D.stitched ? [[], []] : [g.idx, []]; rest(g, l); put('plain', g); } }
    }
    function seamBox(l, col, x, y, z, w, h, d, sides) { var i = 0.05, X = w / 2 - i, Y = h / 2 - i, e = 0.002; if (/f/.test(sides)) stitch(l, col, [[x - X, y - Y, z + d / 2 + e, 0, 0, 1], [x - X, y + Y, z + d / 2 + e, 0, 0, 1]].concat([[x + X, y + Y, z + d / 2 + e, 0, 0, 1], [x + X, y - Y, z + d / 2 + e, 0, 0, 1]])); if (/h/.test(sides)) [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (s) { var W = s[0] ? d : w, a = W / 2 - 0.035, px = s[0] * (w / 2 + e), pz = s[1] * (d / 2 + e); stitch(l, col, s[0] ? [[x + px, y - h / 2 + 0.06, z - a, s[0], 0, 0], [x + px, y - h / 2 + 0.06, z + a, s[0], 0, 0]] : [[x - a, y - h / 2 + 0.06, z + pz, 0, 0, s[1]], [x + a, y - h / 2 + 0.06, z + pz, 0, 0, s[1]]]); }); }

    var sf = 'c:' + (D.fab || 'tweed'), sc = D.suit, th = D.thread || new THREE.Color(sc).lerp(new THREE.Color(0xffffff), 0.32).getHex(), sag = function (a, y0) { return function (x, y, z) { var k = noise(x * 3.1 + 7 + y0, y * 4.2, z * 3.3) * a; return [x + k * (abs(x) > 0.05 ? 1 : 0.3), y, z + k]; }; };
    // the trunk
    add('core', sf, soft(0.9, 1.1, 0.5, 0.045, { mu: 6, mv: 8, f: sag(0.008, 1) }), sc, 0, 1.35, 0); seamBox('core', th, 0, 1.35, 0, 0.9, 1.1, 0.5, 'h');
    add('core', 'c:' + (D.shirtFab || 'cotton'), soft(0.32, 1.0, 0.08, 0.018, { mv: 6, f: sag(0.004, 3) }), D.shirt === undefined ? 0xf4f1ea : D.shirt, 0, 1.38, 0.27);
    if (D.tie !== null) { add('core', 'c:satin', soft(0.12, 0.7, 0.05, 0.016, { mv: 8, f: function (x, y, z) { return [x * (1 + 0.28 * (0.35 - y) / 0.7 - 0.1), y + (y < -0.33 ? -0.035 * (1 - abs(x) / 0.07) : 0), z + 0.006 * sin(y * 9)]; } }), D.tie || 0xc9a1c9, 0, 1.35, 0.33); add('core', 'c:satin', soft(0.13, 0.1, 0.07, 0.022), D.tie || 0xc9a1c9, 0, 1.735, 0.335); }
    else for (var b = 0; b < 4; b++) { var bt = new THREE.CylinderGeometry(0.021, 0.021, 0.012, 14); bt.rotateX(PI / 2); add('core', 'gloss', bt, 0xf2ead8, 0, 1.76 - b * 0.22, 0.316); }
    [-1, 1].forEach(function (s) {                                  // lapels lie on the front, a breast pocket, two buttons
      if (D.lapel !== false) { add('core', sf, soft(0.13, 0.62, 0.035, 0.014, { mv: 6, f: function (x, y, z) { var k = clamp((y + 0.31) / 0.62, 0, 1); return [x * (0.35 + 0.65 * k) + (y > 0.12 && y < 0.17 ? -0.02 * (x > 0 === s > 0 ? s : 0) : 0), y, z]; } }), D.lapelCol || sc, s * 0.222, 1.55, 0.262, 0, 0, s * 0.06); stitch('core', th, [[s * 0.268, 1.83, 0.283, 0, 0, 1], [s * 0.212, 1.27, 0.283, 0, 0, 1]]); }
      add('core', sf, soft(0.2, 0.055, 0.03, 0.011), sc, s * 0.3, 1.06, 0.256); stitch('core', th, [[s * 0.3 - 0.085, 1.045, 0.273, 0, 0, 1], [s * 0.3 + 0.085, 1.045, 0.273, 0, 0, 1]]);
    });
    if (D.lapel !== false) [1.18, 0.98].forEach(function (y) { var g = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 16); g.rotateX(PI / 2); add('core', 'gloss', g, D.button || 0x2a1a12, 0.2, y, 0.262); });
    if (D.square) add('core', 'c:satin', soft(0.12, 0.05, 0.02, 0.008), D.square, 0.33, 1.585, 0.262); add('core', 'c:' + (D.shirtFab || 'cotton'), soft(0.46, 0.09, 0.4, 0.03), D.shirt === undefined ? 0xf4f1ea : D.shirt, 0, 1.925, 0.02);
    // arms, cuffs, hands (inside the game's own block: the last part of it is hand)
    ['la', 'ra'].forEach(function (l, k) { var s = k ? 1 : -1, sl = D.sleeve || 0.82, y0 = 1.9 - sl; add(l, sf, soft(0.26, sl, 0.26, 0.036, { mv: 7, f: sag(0.007, 5 + k * 3) }), sc, s * 0.6, 1.9 - sl / 2, 0); seamBox(l, th, s * 0.6, 1.9 - sl / 2, 0, 0.26, sl, 0.26, 'h'); if (sl > 0.7) add(l, 'c:' + (D.shirtFab || 'cotton'), soft(0.232, 0.05, 0.232, 0.018), D.shirt === undefined ? 0xf4f1ea : D.shirt, s * 0.6, y0 - 0.012, 0); if (sl > 0.7) for (var i = 0; i < 3; i++) { var g = new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10); g.rotateZ(PI / 2); add(l, 'gloss', g, D.button || 0x2a1a12, s * 0.733, y0 + 0.08 + i * 0.045, -0.05); }
      add(l, 'skin', soft(0.205, 1.0 - sl + 0.02, 0.2, 0.045, { mv: 3 }), D.skin, s * 0.6, 0.9 + (1.0 - sl) / 2 - 0.005, 0); add(l, 'skin', soft(0.06, 0.1, 0.07, 0.026), D.skin, s * 0.6 - s * 0.04, 0.985, 0.115); for (i = -1; i < 2; i++) add(l, 'plain', soft(0.21, 0.09, 0.007, 0.003), new THREE.Color(D.skin).multiplyScalar(0.5).getHex(), s * 0.6, 0.945, i * 0.05); });
    // legs and shoes (the bottom of the same block)
    ['ll', 'rl'].forEach(function (l, k) { var s = k ? 1 : -1, x = s * 0.22, sh = D.shorts, y0 = sh ? 0.5 : 0.13; add(l, 'c:' + (D.legFab || 'twill'), soft(0.34, 0.9 - y0, 0.34, 0.034, { mv: 7, f: sag(0.007, 11 + k * 3) }), D.legs || 0x2b303c, x, (0.9 + y0) / 2, 0); seamBox(l, D.legThread || 0x596178, x, (0.9 + y0) / 2, 0, 0.34, 0.9 - y0, 0.34, 'h'); if (sh) { add(l, 'skin', soft(0.25, 0.3, 0.25, 0.05, { mv: 2 }), D.skin, x, 0.4, 0); add(l, 'c:knit', soft(0.262, 0.22, 0.262, 0.045, { mv: 2 }), D.sock || 0xf0ece2, x, 0.2, 0); }
      var c = D.shoe || 0x2a1710; add(l, 'leather', soft(0.33, 0.13, 0.43, 0.05, { mu: 4, mv: 3, f: function (x, y, z) { return [x * (z > 0.1 ? 1 - (z - 0.1) * 0.5 : 1), y * (z > 0 ? 1 - z * 0.7 : 1) - (z > 0 ? z * 0.04 : 0), z]; } }), c, x, 0.095, 0.045); add(l, 'plain', soft(0.336, 0.04, 0.44, 0.014), D.sole || 0x15100d, x, 0.018, 0.045); for (var i = 0; i < 3; i++) add(l, 'plain', soft(0.12, 0.014, 0.018, 0.006), D.lace || 0x120c0a, x, 0.152 - i * 0.009, 0.11 + i * 0.045, 0.25); stitch(l, new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35).getHex(), [[x - 0.12, 0.04, 0.262, 0, 0, 1], [x + 0.12, 0.04, 0.262, 0, 0, 1]], 0.005); });

    // the head: a warm cube with the blush of the game's big plain face
    var blush = function (p, l) { for (var i = 0; i < p.pos.length; i += 3) { var x = p.pos[i], y = p.pos[i + 1], z = p.pos[i + 2]; if (z > 0.2) { var k = 0.3 * Math.exp(-((abs(x) - 0.25) * (abs(x) - 0.25) + (y - 2.17) * (y - 2.17)) / 0.012) + 0.12 * Math.exp(-(x * x + (y - 2.22) * (y - 2.22)) / 0.006); p.col[i + 1] *= 1 - k * 0.55; p.col[i + 2] *= 1 - k * 0.6; } } return p; };
    blush(add('head', 'skin', soft(0.8, 0.8, 0.8, 0.075, { n: 4, mu: 10, mv: 10 }), D.skin, 0, 2.35, 0), 'head'); [-1, 1].forEach(function (s) { add('head', 'skin', soft(0.05, 0.16, 0.11, 0.022), D.skin, s * 0.415, 2.31, -0.02); }); if (D.nose !== false) add('head', 'skin', soft(0.1, 0.11, 0.07, 0.03), D.skin, 0, 2.24, 0.415);
    // hair: carved from one block, the grain cut in with a gouge
    var carve = function (dir, k) { return function (x, y, z) { var a = dir === 'z' ? x : dir === 'y' ? x + z : z, w = a * 62 + noise(x * 5, y * 5, z * 5) * 3.2, g = (abs(sin(w)) - 0.6) * 0.0016 * (k || 1) + noise(a * 9, y * 2, 3) * 0.010; return [x * (1 + g * 1.4), y + g * (y > 0 ? 1 : 0.2), z * (1 + g * 1.4)]; }; };
    if (D.hair !== null) { var hc = D.hair || 0xf2d16b; [[0.88, 0.32, 0.88, 0, 2.68, 0, 'z'], [0.88, 0.5, 0.25, 0, 2.45, -0.34, 'y']].forEach(function (h) { var p = add('head', 'boxhair', soft(h[0], h[1], h[2], 0.055, { n: 2, mu: 32, mv: 4, f: carve(h[6]) }), hc, h[3], h[4], h[5]); for (var i = 0; i < p.col.length; i += 3) { var k = 0.86 + 0.2 * noise(p.pos[i] * 24, p.pos[i + 1] * 2, p.pos[i + 2] * (h[6] === 'z' ? 2 : 24)); p.col[i] *= k; p.col[i + 1] *= k; p.col[i + 2] *= k; } }); if (D.fringe !== false) for (var i = 0; i < 7; i++) add('head', 'boxhair', soft(0.118, 0.1 + (i * 37 % 5) * 0.016, 0.055, 0.02, { mu: 6, mv: 3, f: carve('y') }), hc, -0.36 + i * 0.12, 2.545 - (i * 37 % 5) * 0.006, 0.425, 0.08, 0, (i - 3) * 0.02); }
    if (D.specs !== false) {
      var fc = D.frame || 0x17120f, ly = 2.36; [-0.19, 0.19].forEach(function (x) { var w = D.big ? 0.31 : 0.26, h = D.big ? 0.25 : 0.2, t = 0.03; add('head', D.dark ? 'shades' : 'glass', soft(w - 0.02, h - 0.02, 0.022, 0.009, { mu: 6, mv: 6, f: function (x, y, z) { return [x, y, z + 0.02 * (1 - (x * x + y * y) / 0.03)]; } }), D.dark || 0x5a6478, x, ly, 0.428); [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [-w / 2, 0, t, h], [w / 2, 0, t, h]].forEach(function (r) { add('head', 'gloss', soft(r[2], r[3], 0.055, 0.0125), fc, x + r[0], ly + r[1], 0.43); }); });
      add('head', 'gloss', soft(0.14, 0.036, 0.05, 0.014), fc, 0, ly + 0.03, 0.432); [-1, 1].forEach(function (s) { add('head', 'gloss', soft(0.1, 0.045, 0.035, 0.012), fc, s * 0.383, ly + 0.05, 0.436); add('head', 'gloss', soft(0.03, 0.045, 0.52, 0.012), fc, s * 0.417, ly + 0.05, 0.2); var g = new THREE.SphereGeometry(0.01, 8, 6); add('head', 'metal', g, 0xd8c08a, s * 0.335, ly + 0.06, 0.458); });
    } else [-0.19, 0.19].forEach(function (x) { var g = new THREE.SphereGeometry(0.042, 18, 14); g.scale(1, 1.15, 0.55); add('head', 'shades', g, 0x0c0a0c, x, 2.36, 0.4); });
    if (D.angry) [-0.19, 0.19].forEach(function (x, i) { add('head', 'boxhair', soft(0.3, 0.07, 0.06, 0.02, { mu: 16, mv: 3, f: carve('y', 0.8) }), D.browCol || 0x4a3224, x, D.big ? 2.535 : 2.512, 0.468, 0, 0, i ? 0.35 : -0.35); });
    if (D.back) {                                                   // what a jacket has behind: yoke, centre seam, vent, half belt, collar
      var d2 = new THREE.Color(sc).multiplyScalar(0.36).getHex(), l2 = new THREE.Color(sc).multiplyScalar(1.12).getHex(); add('core', 'plain', soft(0.011, 0.92, 0.006, 0.002, { mv: 6 }), d2, 0, 1.37, -0.254); add('core', sf, soft(0.86, 0.26, 0.03, 0.012, { mu: 6, f: function (x, y, z) { return [x, y - (y < 0 ? 0.035 * (1 - x * x / 0.18) : 0), z]; } }), l2, 0, 1.765, -0.25); add('core', sf, soft(0.56, 0.12, 0.07, 0.028, { mu: 5 }), l2, 0, 1.875, -0.235);
      add('core', sf, soft(0.4, 0.075, 0.03, 0.012), l2, 0, 1.2, -0.262); [-0.15, 0.15].forEach(function (x) { var g = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 16); g.rotateX(PI / 2); add('core', 'gloss', g, 0x2a1a12, x, 1.2, -0.282); }); [-1, 1].forEach(function (q) { stitch('core', th, [[q * 0.41, 1.63 + 0.0, -0.268, 0, 0, -1], [q * 0.02, 1.605, -0.268, 0, 0, -1]]); }); add('core', sf, soft(0.24, 0.3, 0.022, 0.008), sc, 0.115, 0.945, -0.262, 0.05, 0, 0); stitch('core', th, [[0.012, 1.08, -0.276, 0, 0, -1], [0.012, 0.83, -0.279, 0, 0, -1]]);
    }
    if (D.extra) D.extra({ add: add, stitch: stitch, soft: soft, sc: sc, sf: sf });

    var g = new THREE.Group(), rig = new THREE.Group(), u = {}, tris = 0, calls = 0; g.add(rig); var S = BS * (D.h || 1); rig.scale.set(S, S, S); var list = [];
    var bones = limbs.map(function (l) { var b = new THREE.Bone(); b.position.set(G[l][0], G[l][1], G[l][2]); rig.add(b); u[l] = b; return b; }); g.updateMatrixWorld(true);
    var skel = new THREE.Skeleton(bones, limbs.map(function (l) { return new THREE.Matrix4().makeTranslation(-G[l][0], -G[l][1], -G[l][2]); })), ball = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 2.1);
    for (var k in bag) { if (k === 'caster') continue; var geo = joinPieces(bag[k], true, k), m = new THREE.SkinnedMesh(geo, boxMat(k)); m.boundingSphere = ball.clone(); geo.boundingSphere = ball.clone(); m.castShadow = false; m.layers.set(1); m.receiveShadow = true; m.name = k; m.onBeforeRender = lodView; list.push({ k: k, g: geo, m: m }); rig.add(m); m.bind(skel, new THREE.Matrix4()); tris += geo.userData.lod[0][1] / 3; calls++; }
    var lod = levels(rig, skel, ball, list, [{ k: 'caster', g: joinPieces(bag.caster, true), tint: [1, 1, 1] }], 0, D.skin);
    var ph = (D.seed || 0) * 1.7, v = new THREE.Vector3();
    function pose(o) {                                              // the game's own swing: arms and legs as rigid blocks, 0.9 rad at a run
      o = o || {}; var sp = o.speed || 0, sw = sp > 0.05 ? sin(o.walk || 0) * 0.9 * min(1, sp * (sp > 1.2 ? 1.5 : 0.75)) : 0, t = o.t || 0, id = sp > 0.05 ? 0 : 1, A = D.pose || {}; u.la.rotation.set(A.la ? A.la[0] - sw * 0.15 : -sw, 0, A.la ? A.la[1] : -0.02 * id); u.ra.rotation.set(A.ra ? A.ra[0] + sw * 0.15 : sw, 0, A.ra ? A.ra[1] : 0.02 * id); u.ll.rotation.x = sw; u.rl.rotation.x = -sw; rig.position.y = abs(sin((o.walk || 0))) * 0.03 * (1 - id) * 0; u.core.scale.set(1, 1, 1 + 0.008 * sin(t * 1.5 + ph) * id);
      var Y = 0, X = 0, L = o.look; if (typeof L === 'number') Y = L; else if (L && L.x !== undefined) { v.set(L.x, L.y === undefined ? 1.5 : L.y, L.z); g.worldToLocal(v); Y = Math.atan2(v.x, v.z); X = -Math.atan2(v.y - 1.5, sqrt(v.x * v.x + v.z * v.z)); if (abs(Y) > 1.9) Y = 0; } else if (L) { Y = L.yaw || 0; X = L.pitch || 0; }
      u.head.rotation.set(clamp(X, -0.3, 0.3), clamp(Y, -0.9, 0.9) + 0.04 * sin(t * 0.31 + ph * 2) * id, 0);
    }
    pose({}); g.userData = u; return { group: g, head: u.head, pose: pose, lod: lod, info: { name: D.name, tris: Math.round(tris), meshes: calls } };
  }
  function boxMat(k) {
    if (k === 'boxhair') return once('boxhair', function () { var s = strandTex(); s.map.repeat.set(6, 1); s.nor.repeat.set(6, 1); return hairMat({ vertexColors: true, map: s.map, normalMap: s.nor, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.48 }); });
    if (k === 'glass') return once('glass', function () { var c = canvas(128), x = c.getContext('2d'), g = x.createLinearGradient(10, 0, 118, 128); g.addColorStop(0, '#000'); g.addColorStop(0.24, '#0c0610'); g.addColorStop(0.27, '#b4604a'); g.addColorStop(0.40, '#7a3560'); g.addColorStop(0.42, '#07040a'); g.addColorStop(0.50, '#07040a'); g.addColorStop(0.52, '#48305c'); g.addColorStop(0.56, '#2a2446'); g.addColorStop(0.58, '#000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); var t = texOf(c, true); t.repeat.set(4, 5); t.offset.set(0.5, 0.5);      // a streak of evening across the lens
      return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.03, metalness: 0.6, envMapIntensity: 1.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 }); });
    return mats(k);
  }
  /* ================================================================ BOX: the cast. The game's colours, with the outfits of the REAL cast cut down to blocks. */
  function bxBadge(c, n, y, strap) { [-1, 1].forEach(function (s) { c.add('core', 'c:satin', c.soft(0.03, (1.885 - y - 0.06) / 0.964, 0.012, 0.005, { mv: 5 }), strap, s * (0.02 + 0.5 * (1.885 - y) * 0.27), (y + 0.06 + 1.885) / 2, 0.372, 0, 0, s * -0.27); }); var g = c.soft(0.32, 0.2, 0.018, 0.008); c.add('core', 'gloss', g, 0xf2f0ea, 0, y, 0.384); g = new THREE.PlaneGeometry(0.3, 0.175); c.add('core', 'paper', uvRect(fromGeo(g), badgeRect(n)), 0xffffff, 0, y - 0.002, 0.3945); }
  function bxBoard(c, l, v) { var x = l === 'la' ? -0.6 : 0.6, rx = 0.5, m = function (dx, dy, dz) { var q = new THREE.Vector3(dx, dy, dz).applyEuler(new THREE.Euler(rx, 0, 0)); return [x + (l === 'la' ? 0.12 : -0.12) + q.x, 0.86 + q.y, 0.2 + q.z, rx, 0, 0]; }, put = function (mat, g, col, p) { c.add(l, mat, g, col, p[0], p[1], p[2], p[3], 0, 0); }; put('gloss', c.soft(0.46, 0.022, 0.62, 0.009), 0x9a6a40, m(0, 0, 0)); var g = new THREE.PlaneGeometry(0.42, 0.55); g.rotateX(-PI / 2); put('paper', uvRect(fromGeo(g), v ? SHEET.rev2 : SHEET.rev), 0xffffff, m(0, 0.0135, 0.015)); put('metal', c.soft(0.2, 0.03, 0.05, 0.01), 0xd8d8dc, m(0, 0.024, -0.28)); g = new THREE.PlaneGeometry(0.40, 0.25); g.rotateX(PI / 2); g.rotateY(v ? 0.05 : -0.06); put('stamp', uvRect(fromGeo(g), [0, v ? 0.5 : 0, 1, 0.5]), 0xffffff, m(0, -0.0135, 0.0)); }
  function bxPen(c, l) { var x = l === 'la' ? -0.6 : 0.6; c.add(l, 'gloss', c.soft(0.042, 0.42, 0.042, 0.014), 0xc41420, x, 0.86, 0.15, 0.95, 0, 0.2); c.add(l, 'metal', c.soft(0.02, 0.06, 0.02, 0.008), 0xe0e0e0, x + 0.047, 0.72, -0.04, 0.95, 0, 0.2); }
  function bxHat(c, kind, col, band) {
    if (kind === 'mortar') { c.add('head', 'c:twill', c.soft(0.92, 0.2, 0.92, 0.04, { mu: 4 }), 0x17171d, 0, 2.8, 0); c.add('head', 'c:twill', c.soft(1.36, 0.045, 1.36, 0.016, { mu: 6, mv: 6 }), 0x19191f, 0, 2.92, 0, -0.05, 0.2, 0.03); c.add('head', 'c:satin', c.soft(0.07, 0.03, 0.07, 0.012), 0xc9a24a, 0, 2.955, 0); c.add('head', 'c:satin', c.soft(0.022, 0.022, 0.62, 0.008), 0xc9a24a, 0.27, 2.955, 0.22, 0.05, 0.95, 0); c.add('head', 'c:satin', c.soft(0.024, 0.2, 0.024, 0.008), 0xc9a24a, 0.53, 2.84, 0.4); c.add('head', 'c:satin', c.soft(0.075, 0.2, 0.075, 0.018), 0xc9a24a, 0.53, 2.68, 0.4); return; }
    var br = kind === 'sun' ? 1.75 : kind === 'bucket' ? 1.16 : 1.42; c.add('head', kind === 'bucket' ? 'c:twill' : 'straw', c.soft(kind === 'bucket' ? 0.9 : 0.86, 0.34, kind === 'bucket' ? 0.9 : 0.86, 0.06, { mu: 6, mv: 4, f: function (x, y, z) { return [x * (1 - y * 0.12), y + (kind === 'panama' && y > 0.1 ? -0.05 * Math.exp(-x * x / 0.012) : 0), z * (1 - y * 0.12)]; } }), col, 0, 2.94, 0); c.add('head', kind === 'bucket' ? 'c:twill' : 'straw', c.soft(br, 0.045, br, 0.018, { mu: 8, mv: 8, f: function (x, y, z) { var r = max(abs(x), abs(z)) - 0.42; return [x, y - (kind === 'bucket' ? 0.55 : kind === 'sun' ? 0.16 : -0.06) * max(0, r), z]; } }), col, 0, 2.79, 0); c.add('head', kind === 'bucket' ? 'c:twill' : 'c:satin', c.soft(kind === 'bucket' ? 0.92 : 0.895, 0.085, kind === 'bucket' ? 0.92 : 0.895, 0.02), band, 0, 2.85, 0);
  }
  function bxBeard(c, col, kind) { var f = function (x, y, z) { var g = (abs(sin(x * 70 + noise(x * 6, y * 6, 2) * 3)) - 0.5) * 0.012; return [x * (1 + g), y + (y < 0 ? 0.03 * noise(x * 14, 1, z * 9) : 0), z + g]; }; if (kind !== 'tache') { c.add('head', 'boxhair', c.soft(0.84, 0.25, 0.2, 0.045, { mu: 34, mv: 6, f: f }), col, 0, 2.03, 0.34); [-1, 1].forEach(function (s) { c.add('head', 'boxhair', c.soft(0.07, 0.42, 0.24, 0.025, { mu: 8, mv: 6, f: f }), col, s * 0.4, 2.2, 0.16); }); } if (kind !== 'tache') c.add('head', 'boxhair', c.soft(0.38, 0.085, 0.075, 0.03, { mu: 24, mv: 3, f: f }), col, 0, 2.165, 0.43); else { [-1, 1].forEach(function (s) { c.add('head', 'boxhair', c.soft(0.2, 0.095, 0.075, 0.03, { mu: 10, mv: 4, f: function (x, y, z) { var k = clamp((s * x + 0.1) / 0.2, 0, 1); return [x, y * (1 - 0.62 * k * k), z * (1 - 0.3 * k)]; } }), col, s * 0.098, 2.168, 0.425, 0, 0, s * -0.24); }); c.add('head', 'plain', c.soft(0.17, 0.018, 0.012, 0.005), 0x6a2c24, 0, 2.085, 0.402, 0, 0, 0); } }
  function bxGown(c, col, trim) { [-1, 1].forEach(function (s) { c.add('core', 'c:cotton', c.soft(0.2, 1.5, 0.045, 0.018, { mv: 10, mu: 2, f: function (x, y, z) { return [x * (1.1 - y * 0.35) + s * (0.75 - y) * 0.04, y, z + (0.75 - y) * 0.05 + 0.014 * sin(x * 20 + y * 5)]; } }), col, s * 0.36, 1.17, 0.285); c.add('core', 'c:satin', c.soft(0.085, 1.5, 0.05, 0.016, { mv: 10, f: function (x, y, z) { return [x + s * (0.75 - y) * 0.02, y, z + (0.75 - y) * 0.05]; } }), trim, s * 0.235, 1.17, 0.296); });
    c.add('core', 'c:cotton', c.soft(1.0, 1.5, 0.06, 0.02, { mu: 16, mv: 10, f: function (x, y, z) { return [x * (1.12 - y * 0.16), y, z - (0.75 - y) * 0.13 + 0.02 * sin(x * 26 + y * 2)]; } }), col, 0, 1.17, -0.285); ['la', 'ra'].forEach(function (l, k) { var x = k ? 0.6 : -0.6; c.add(l, 'c:cotton', c.soft(0.36, 0.72, 0.4, 0.04, { mu: 4, mv: 7, f: function (x, y, z) { return [x * (1 - y * 0.35), y, z * (1.05 - y * 0.6)]; } }), col, x, 1.52, 0); c.add(l, 'c:satin', c.soft(0.415, 0.05, 0.5, 0.018), trim, x, 1.175, 0); }); }
  function bxConfetti(c, seed) { var r = rngOf(seed), cols = [0xff5aa0, 0xffc83a, 0x3ad0e0, 0xf4f4f4, 0x9a6aff]; for (var i = 0; i < 14; i++) { var h = i > 8, g = new THREE.PlaneGeometry(0.036, 0.036); g.rotateX(-PI / 2); c.add(h ? 'head' : 'core', 'plain', g, cols[i % 5], (r() - 0.5) * 0.78, h ? 2.856 : 1.904, (r() - 0.5) * (h ? 0.7 : 0.4), 0, r() * 3, 0); } }
  var SK = 0xf2c9a4, HOLD = [-1.12, 0.16], HOLDR = [-1.12, -0.16];
  var BPALMER = { name: 'Palmer', suit: 0x7d879c, tie: 0xc9a1c9, hair: 0xf8d988, skin: SK, legs: 0x4a5368, fab: 'tweed', stitched: 1, back: 1, extra: function (c) { bxConfetti(c, 5); } };
  function bx(o) { o.angry = true; o.fringe = false; o.legs = o.legs || 0x454d62; o.tie = o.tie === undefined ? 0x14141a : o.tie; o.hair = o.hair === undefined ? 0x6a4230 : o.hair; o.skin = o.skin || SK; return o; }
  var BREV = [
    bx({ name: 'the emeritus', suit: 0x8e1620, fab: 'tweed', hair: 0xe4e0d8, browCol: 0xd8d4cc, tie: null, shirtFab: 'p:sunset', shirt: 0xffffff, shorts: 1, legs: 0xcdb891, legThread: 0x8a7a58, sock: 0xece6d6, frame: 0xc9a24a, pose: { la: HOLD }, extra: function (c) { bxHat(c, 'panama', 0xead9b0, 0x1d2a4a); bxBeard(c, 0xf0ece4); bxBoard(c, 'la', 0); bxBadge(c, 0, 1.3, 0x1d2a4a); } }),
    bx({ name: 'Reviewer 2', suit: 0xb91c1c, fab: 'twill', square: 0xf4f1ea, pose: { ra: [-1.5, -0.1] }, extra: function (c) { bxBeard(c, 0x5a3e2c, 'tache'); bxPen(c, 'ra'); bxBadge(c, 1, 1.24, 0x17171c); } }),
    bx({ name: 'the methodologist', suit: 0xa82a34, fab: 'knit', hair: 0xb8b4ae, browCol: 0x8a847c, tie: null, shirtFab: 'p:pink', shirt: 0xffffff, frame: 0x7a1f3a, legs: 0xd8d0c0, legThread: 0xf4f0e6, shoe: 0xa8683a, lapel: false, pose: { ra: HOLDR }, extra: function (c) { c.add('head', 'boxhair', c.soft(0.34, 0.28, 0.34, 0.08, { mu: 14, mv: 5 }), 0xb8b4ae, 0, 2.95, -0.16); bxBoard(c, 'ra', 1); bxBadge(c, 2, 1.3, 0x1f6f78); } }),
    bx({ name: 'the statistical editor', suit: 0x2c2c3a, fab: 'cotton', hair: 0x38291f, browCol: 0x241a14, skin: 0x7a4a30, tie: null, shirt: 0xe8a23a, shorts: 1, legs: 0xffffff, legFab: 'p:palmer', sock: 0x7a4a30, shoe: 0x2a2f3a, sole: 0xe8e6e0, lapel: false, extra: function (c) { bxGown(c, 0x2c2c3a, 0x9a1a24); bxHat(c, 'mortar'); bxBeard(c, 0x38291f); bxBadge(c, 3, 1.32, 0xc9a24a); } }),
    bx({ name: 'the generalist', suit: 0xc8453e, fab: 'knit', hair: 0x7a5a3a, skin: 0xeab08e, tie: null, shirt: 0xf0e8d8, sleeve: 0.5, lapel: false, shorts: 1, legs: 0x3d4a66, shoe: 0xe4e0d6, sole: 0xf4f2ec, dark: 0x241a26, extra: function (c) { bxHat(c, 'bucket', 0xe2d2ac, 0xcbb88e); bxBadge(c, 4, 1.26, 0x1f6f78); } }),
    bx({ name: 'the associate editor', suit: 0xb0282e, fab: 'linen', hair: 0x38291f, browCol: 0x241a14, skin: 0x5e3622, tie: null, shirt: 0x1f5a5a, dark: 0x2a1420, frame: 0x3a2014, big: 1, legs: 0xe8dcc4, legFab: 'linen', legThread: 0xb8a884, shoe: 0xb8502e, pose: { ra: [-1.5, -0.1] }, extra: function (c) { [-1, 1].forEach(function (s) { c.add('head', 'boxhair', c.soft(0.12, 0.95, 0.42, 0.04, { mu: 10, mv: 10 }), 0x38291f, s * 0.45, 2.2, -0.16); }); c.add('head', 'boxhair', c.soft(0.86, 0.95, 0.12, 0.04, { mu: 40, mv: 10 }), 0x38291f, 0, 2.2, -0.44); bxPen(c, 'ra'); bxBadge(c, 5, 1.28, 0xc9a24a); } }),
    bx({ name: 'the theorist', suit: 0x9a3a2a, fab: 'tweed', hair: 0xb0602e, tie: null, shirtFab: 'stripe', shirt: 0xffffff, shorts: 1, legs: 0x7a6a4a, legThread: 0xb0a07a, sock: 0x8a2a2a, h: 1.05, pose: { la: HOLD }, square: 0xe8d8b0, extra: function (c) { [-1, 1].forEach(function (s) { c.add('core', 'c:satin', c.soft(0.17, 0.13, 0.05, 0.02, { f: function (x, y, z) { return [x, y * (0.55 + abs(x + s * 0.085) * 3.6), z]; } }), 0x2a5a4a, s * 0.1, 1.76, 0.34); }); c.add('core', 'c:satin', c.soft(0.06, 0.07, 0.07, 0.02), 0x2a5a4a, 0, 1.76, 0.345); bxBoard(c, 'la', 1); bxBadge(c, 6, 1.26, 0x17171c); } }),
    bx({ name: 'the ethics chair', suit: 0x5a1626, fab: 'cotton', hair: 0x7a4228, browCol: 0x4a2c1c, tie: null, shirtFab: 'p:lemon', shirt: 0xffffff, dark: 0x1c1822, big: 1, lapel: false, legs: 0xf0e8d8, legFab: 'linen', legThread: 0xc8bea4, shoe: 0xd0a878, pose: { ra: HOLDR }, extra: function (c) { bxGown(c, 0x5a1626, 0xc9a24a); bxHat(c, 'sun', 0xead9b0, 0x1f6f78); [-1, 1].forEach(function (s) { c.add('head', 'boxhair', c.soft(0.11, 0.62, 0.7, 0.04, { mu: 10, mv: 14 }), 0x7a4228, s * 0.45, 2.32, -0.06); }); bxBoard(c, 'ra', 0); bxBadge(c, 7, 1.3, 0x1f6f78); } }),
    bx({ name: 'the early-career reviewer', suit: 0xd8383a, fab: 'linen', hair: 0x3a2e26, browCol: 0x241a14, skin: 0xe0b084, tie: null, shirt: 0xf4f1ea, frame: 0xb8b8c0, shoe: 0xe4e0d6, sole: 0xf6f4ee, lace: 0xf6f4ee, extra: function (c) { bxBadge(c, 8, 1.26, 0xe8a23a); } })
  ];
  var BNPC = [
    { name: 'the postdoc', suit: 0x1f6f78, fab: 'knit', hair: 0x5e3a24, skin: SK, specs: false, tie: 0xf4f1ea, h: 0.95, lapel: false, extra: function (c) { [-1, 1].forEach(function (s) { c.add('core', 'c:twill', c.soft(0.1, 1.0, 0.05, 0.018, { mv: 6 }), 0x2f3a34, s * 0.33, 1.4, 0.262); }); c.add('core', 'c:twill', c.soft(0.72, 0.95, 0.32, 0.09, { mu: 5, mv: 6 }), 0x2f3a34, 0, 1.42, -0.42); c.add('core', 'c:twill', c.soft(0.52, 0.4, 0.12, 0.05), 0x3a4840, 0, 1.22, -0.62); bxBadge(c, 9, 1.2, 0xe8a23a); } },
    { name: 'research finance', suit: 0x2f5a34, fab: 'twill', hair: 0x2b2420, skin: 0xd8a578, specs: false, tie: 0xc9a24a, pose: { ra: HOLDR }, extra: function (c) { bxBoard(c, 'ra', 0); bxBadge(c, 10, 1.26, 0x17171c); } }
  ];
  var api = STYLE === 'real' ? { palmer: PALMER, reviewer: function (i) { return numbered(REV[i % 9](), i % 9, 'rev'); }, npc: function (i) { return numbered(NPCS[i % 2](), i % 2, 'npc'); } }
    : { palmer: function () { return boxPerson(BPALMER); }, reviewer: function (i) { var D = BREV[i % 9]; D.seed = i + 1; return boxPerson(D); }, npc: function (i) { var D = BNPC[i % 2]; D.seed = i + 11; return boxPerson(D); } };
  return api;
};
})();
