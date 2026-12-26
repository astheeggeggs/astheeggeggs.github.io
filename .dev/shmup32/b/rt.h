// A small path tracer for the RENDERED skin of the shooter: primitives with rounded edges (sphere-traced inside their own oriented box, a BVH over the boxes),
// procedural materials, sun + rim + point lamps + sky, orthographic camera seen from above and a little from the south. No libraries but zlib (PNG).
// Axes: x right, y up the screen (north), z towards the viewer. One unit is one field unit of the game (two field pixels of the skin).
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <functional>
#include <thread>
#include <atomic>
#include <algorithm>
#include <map>
#include <zlib.h>
typedef float F; const F PI = 3.14159265f, INF = 1e30f;
struct V { F x, y, z; V() : x(0), y(0), z(0) {} V(F a) : x(a), y(a), z(a) {} V(F a, F b, F c) : x(a), y(b), z(c) {} F &operator[](int i) { return (&x)[i]; } F operator[](int i) const { return (&x)[i]; } };
inline V operator+(V a, V b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); } inline V operator-(V a, V b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); } inline V operator-(V a) { return V(-a.x, -a.y, -a.z); }
inline V operator*(V a, F s) { return V(a.x * s, a.y * s, a.z * s); } inline V operator*(F s, V a) { return a * s; } inline V operator*(V a, V b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); } inline V operator/(V a, F s) { return a * (1 / s); }
inline V &operator+=(V &a, V b) { a = a + b; return a; } inline V &operator*=(V &a, V b) { a = a * b; return a; } inline V &operator*=(V &a, F b) { a = a * b; return a; }
inline F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } inline V cross(V a, V b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
inline F len(V a) { return sqrtf(dot(a, a)); } inline V norm(V a) { F l = len(a); return l > 0 ? a / l : a; } inline V vabs(V a) { return V(fabsf(a.x), fabsf(a.y), fabsf(a.z)); }
inline F clampf(F x, F a, F b) { return x < a ? a : x > b ? b : x; } inline F mixf(F a, F b, F t) { return a + (b - a) * t; } inline V mix(V a, V b, F t) { return a + (b - a) * t; } inline F smooth(F a, F b, F x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
inline F fract(F x) { return x - floorf(x); } inline F lum(V c) { return c.x * .3f + c.y * .59f + c.z * .11f; } inline F maxc(V c) { return std::max(c.x, std::max(c.y, c.z)); }
inline V hex(unsigned h) { auto f = [](F s) { return powf(s / 255.f, 2.2f); }; return V(f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)); }
struct M3 { V a, b, c; M3() : a(1, 0, 0), b(0, 1, 0), c(0, 0, 1) {} M3(V x, V y, V z) : a(x), b(y), c(z) {} V operator*(V v) const { return V(dot(a, v), dot(b, v), dot(c, v)); } V t(V v) const { return a * v.x + b * v.y + c * v.z; } };   // rows; t: the transpose
inline M3 mul(const M3 &m, const M3 &n) { V c0 = m * V(n.a.x, n.b.x, n.c.x), c1 = m * V(n.a.y, n.b.y, n.c.y), c2 = m * V(n.a.z, n.b.z, n.c.z); return M3(V(c0.x, c1.x, c2.x), V(c0.y, c1.y, c2.y), V(c0.z, c1.z, c2.z)); }
inline M3 rotX(F t) { F c = cosf(t), s = sinf(t); return M3(V(1, 0, 0), V(0, c, -s), V(0, s, c)); } inline M3 rotY(F t) { F c = cosf(t), s = sinf(t); return M3(V(c, 0, s), V(0, 1, 0), V(-s, 0, c)); } inline M3 rotZ(F t) { F c = cosf(t), s = sinf(t); return M3(V(c, -s, 0), V(s, c, 0), V(0, 0, 1)); }
struct Rng { uint32_t s; Rng(uint32_t x = 1) : s(x * 2654435761u + 12345) { n(); n(); } uint32_t n() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; } F f() { return (n() >> 8) * (1.f / 16777216.f); } F r(F a, F b) { return a + (b - a) * f(); } int i(int k) { return (int)(f() * k) % k; } bool p(F q) { return f() < q; } };
inline F h1(uint32_t n) { n = (n ^ 61) ^ (n >> 16); n *= 9; n ^= n >> 4; n *= 0x27d4eb2d; n ^= n >> 15; return (n & 0xffffff) / 16777216.f; }
inline F h2(int x, int y, uint32_t s = 0) { return h1((uint32_t)x * 73856093u ^ (uint32_t)y * 19349663u ^ s * 83492791u); } inline F h3(int x, int y, int z, uint32_t s = 0) { return h1((uint32_t)x * 73856093u ^ (uint32_t)y * 19349663u ^ (uint32_t)z * 83492791u ^ s * 2654435761u); }
inline F noise(V p, uint32_t s = 0) { int x = (int)floorf(p.x), y = (int)floorf(p.y), z = (int)floorf(p.z); F fx = p.x - x, fy = p.y - y, fz = p.z - z; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  auto c = [&](int i, int j, int k) { return h3(x + i, y + j, z + k, s); }; return mixf(mixf(mixf(c(0, 0, 0), c(1, 0, 0), fx), mixf(c(0, 1, 0), c(1, 1, 0), fx), fy), mixf(mixf(c(0, 0, 1), c(1, 0, 1), fx), mixf(c(0, 1, 1), c(1, 1, 1), fx), fy), fz); }
inline F fbm(V p, int o = 4, uint32_t s = 0) { F a = .5f, r = 0, w = 0; for (int i = 0; i < o; i++) { r += a * noise(p, s + i); w += a; a *= .5f; p = p * 2.03f + V(1.7f, 9.2f, 3.1f); } return r / w; }

/* ---- materials */
enum Pat { P_NONE, P_PLATE, P_HAZARD, P_PAPER, P_WOOD, P_WINDOWS, P_BRUSH, P_RIB, P_INK, P_ROLL, P_KNURL, P_CARD, P_CLOTH, P_LAVA, P_STONE, P_DECAL, P_WEB, P_GRID };
struct Mat { V col = V(.5f); F metal = 0, rough = .5f, coat = 0; V emit = V(0.f); int pat = P_NONE; F s = 4; V c2 = V(0.f); F bump = 1, wear = 0, dirt = .25f; V c3 = V(0.f); F q = 0; std::function<void(V, V, struct Surf &, uint32_t)> fn; };
struct Surf { V n, alb, emit; F metal, rough, coat; };

/* ---- shapes */
enum { S_BOX, S_FBOX, S_CYL, S_ELL, S_TORUS, S_CAPS, S_GLYPH, S_GEAR, S_FN, S_PRISM };
struct Glyph { static const int N = 96; F d[N][N]; F at(F x, F y) const { x = clampf((x * .5f + .5f) * N - .5f, 0, N - 1.001f); y = clampf((y * .5f + .5f) * N - .5f, 0, N - 1.001f); int i = (int)x, j = (int)y; F fx = x - i, fy = y - j; return mixf(mixf(d[j][i], d[j][i + 1], fx), mixf(d[j + 1][i], d[j + 1][i + 1], fx), fy); } };   // -1..1, distances in the same units
struct Prim { int type; M3 R; V c, h, bh; F r = 0, p[4] = {0, 0, 0, 0}; int mat = 0; uint32_t seed = 0; const Glyph *g = 0; std::function<F(V)> fn; V lo, hi; F lip = 1; };
inline F sdBox(V p, V h, F r) { V q = vabs(p) - h + V(r); return len(V(std::max(q.x, 0.f), std::max(q.y, 0.f), std::max(q.z, 0.f))) + std::min(maxc(q), 0.f) - r; }
inline F sd2(F x, F y, F r) { return sqrtf(std::max(x + r, 0.f) * std::max(x + r, 0.f) + std::max(y + r, 0.f) * std::max(y + r, 0.f)) + std::min(std::max(x + r, y + r), 0.f) - r; }   // rounded corner of two half planes
inline F sdf(const Prim &o, V p) {
  switch (o.type) {
    case S_BOX: case S_FBOX: return sdBox(p, o.h, o.r);
    case S_CYL: { F rr = o.p[0] > 0 ? mixf(o.h.x, o.p[0], clampf(p.z / o.h.z * .5f + .5f, 0, 1)) : o.h.x, l = sqrtf(p.x * p.x + p.y * p.y), d = l - rr; if (o.p[1] > 0) d = fabsf(l - (rr + o.p[1]) * .5f) - (rr - o.p[1]) * .5f; if (o.p[2] > 0) d += o.p[2] * (.5f - .5f * cosf(atan2f(p.y, p.x) * o.p[3])); return sd2(d, fabsf(p.z) - o.h.z, o.r); }   // z axis; p0 top radius, p1 inner radius (a tube), p2, p3 flutes: depth, number
    case S_ELL: { V q(p.x / o.h.x, p.y / o.h.y, p.z / o.h.z); F k0 = len(q), k1 = len(V(q.x / o.h.x, q.y / o.h.y, q.z / o.h.z)); return k1 > 0 ? k0 * (k0 - 1) / k1 : -std::min(o.h.x, std::min(o.h.y, o.h.z)); }
    case S_TORUS: { F a = o.p[0], l; if (a > 0) { F an = clampf(atan2f(p.y, p.x), -a, a); return len(p - V(cosf(an) * o.h.x, sinf(an) * o.h.x, 0)) - o.p[1]; } l = sqrtf(p.x * p.x + p.y * p.y) - o.h.x; return sqrtf(l * l + p.z * p.z) - o.p[1]; }
    case S_CAPS: { V q = p; q.z -= clampf(q.z, -o.h.z + o.h.x, o.h.z - o.h.x); return len(q) - o.h.x; }
    case S_GLYPH: return sd2(o.g->at(p.x / o.h.x, p.y / o.h.y) * std::min(o.h.x, o.h.y), fabsf(p.z) - o.h.z, o.r) ;
    case S_GEAR: { F l = sqrtf(p.x * p.x + p.y * p.y), a = atan2f(p.y, p.x), n = o.p[0], t = o.p[1], w = fabsf(fract(a * n / (2 * PI)) - .5f) * 2, tooth = clampf((w - .5f) * 5 * o.h.x / n / t * 1.3f + .5f, 0, 1), d = (l - (o.h.x - t + t * tooth)) * .7f; if (o.p[2] > 0) d = std::max(d, o.p[2] - l); return sd2(d, fabsf(p.z) - o.h.z, o.r); }   // p0 teeth, p1 their depth, p2 hole
    case S_PRISM: { F d = -INF; int n = (int)o.p[0]; for (int k = 0; k < n; k++) { F a = 2 * PI * k / n + o.p[1]; d = std::max(d, p.x / o.h.x * cosf(a) + p.y / o.h.y * sinf(a)); } return sd2((d - 1) * std::min(o.h.x, o.h.y), fabsf(p.z) - o.h.z, o.r); }
    default: return o.fn(p);
  }
}
struct Ray { V o, d; }; struct Hit { F t = INF; const Prim *o = 0; V n, p, lp, ln; };
struct Node { V lo, hi; int a, b; };                                              // b > 0: leaf of b prims from a; else children a, a + 1
struct Light { V p, col; F r; };                                                  // a lamp: colour x strength, reach

struct Scene {
  std::vector<Prim> P; std::vector<Mat> M; std::vector<Node> B; std::vector<int> ix; std::vector<Light> L;
  M3 X; V O; F S = 1;                                                              // the current frame: rotate by X, scale by S, move to O
  struct Fr { M3 X; V O; F S; }; std::vector<Fr> st; void push() { st.push_back({X, O, S}); } void pop() { X = st.back().X; O = st.back().O; S = st.back().S; st.pop_back(); }
  void move(V v) { O += X * (v * S); } void rot(M3 m) { X = mul(X, m); } void scl(F k) { S *= k; } bool mirror = false;   // mirror: x -> -x applied last (left and right halves)
  int mat(const Mat &m) { M.push_back(m); return (int)M.size() - 1; }
  Prim &add(int type, V c, V h, F r, int mat, M3 R = M3()) {
    Prim o; o.type = type; o.h = h * S; o.r = r * S; o.mat = mat; o.c = O + X * (c * S); M3 W = mul(X, R); if (mirror) { o.c.x = -o.c.x; M3 F(V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1)); W = mul(F, W); } o.R = M3(V(W.a.x, W.b.x, W.c.x), V(W.a.y, W.b.y, W.c.y), V(W.a.z, W.b.z, W.c.z)); o.seed = (uint32_t)(h3((int)floorf(o.c.x * 16 + .5f), (int)floorf(o.c.y * 16 + .5f), (int)floorf(o.c.z * 16 + .5f)) * 16777216.f) + 13; P.push_back(o); return P.back(); }
  Prim &box(V c, V h, F r, int m, M3 R = M3()) { return add(S_BOX, c, h, r, m, R); } Prim &fbox(V c, V h, F r, int m, M3 R = M3()) { return add(S_FBOX, c, h, r, m, R); }
  Prim &cyl(V c, F rad, F hh, F r, int m, M3 R = M3(), F top = 0, F inner = 0) { Prim &o = add(S_CYL, c, V(rad, rad, hh), r, m, R); o.p[0] = top * S; o.p[1] = inner * S; return o; }
  Prim &rod(V a, V b, F rad, F r, int m) { V d = b - a, z = norm(d), x = norm(fabsf(z.z) < .9f ? cross(V(0, 0, 1), z) : cross(V(0, 1, 0), z)), y = cross(z, x); M3 R(V(x.x, y.x, z.x), V(x.y, y.y, z.y), V(x.z, y.z, z.z)); return cyl((a + b) * .5f, rad, len(d) * .5f, r, m, R); }
  Prim &ell(V c, V h, int m, M3 R = M3()) { return add(S_ELL, c, h, 0, m, R); } Prim &tor(V c, F rad, F tube, int m, M3 R = M3(), F arc = 0) { Prim &o = add(S_TORUS, c, V(rad, rad, tube), 0, m, R); o.p[0] = arc; o.p[1] = tube * S; return o; }
  Prim &caps(V c, F rad, F hh, int m, M3 R = M3()) { return add(S_CAPS, c, V(rad, rad, hh), 0, m, R); } Prim &gear(V c, F rad, F hh, int n, F t, F hole, int m, F r = .3f, M3 R = M3()) { Prim &o = add(S_GEAR, c, V(rad, rad, hh), r, m, R); o.p[0] = n; o.p[1] = t * S; o.p[2] = hole * S; return o; }
  Prim &glyph(const Glyph *g, V c, F w, F h, F d, F r, int m, M3 R = M3()) { Prim &o = add(S_GLYPH, c, V(w, h, d), r, m, R); o.g = g; return o; } Prim &prism(V c, V h, int n, F ph, F r, int m, M3 R = M3()) { Prim &o = add(S_PRISM, c, h, r, m, R); o.p[0] = n; o.p[1] = ph; return o; }
  Prim &shape(V c, V h, int m, std::function<F(V)> f, F lip = 1, M3 R = M3()) { F k = S; Prim &o = add(S_FN, c, h, 0, m, R); o.fn = [f, k](V p) { return f(p / k) * k; }; o.lip = lip; return o; }
  void lamp(V p, V col, F r = 40) { V q = O + X * (p * S); if (mirror) q.x = -q.x; L.push_back({q, col, r * S}); }

  F cell = 0; int gx = 0, gy = 0; V g0; std::vector<std::vector<int>> LG; bool dark = false;             // lampGrid: with hundreds of lamps, only those near a point are asked; dark: windows do not light what is near them (less noise)
  void lampGrid(F c) { cell = c; V lo(INF), hi(-INF); for (auto &l : L) for (int k = 0; k < 2; k++) { lo[k] = std::min(lo[k], l.p[k] - l.r); hi[k] = std::max(hi[k], l.p[k] + l.r); } g0 = lo; gx = (int)((hi.x - lo.x) / c) + 1; gy = (int)((hi.y - lo.y) / c) + 1; LG.assign((size_t)gx * gy, {}); for (size_t i = 0; i < L.size(); i++) { auto &l = L[i]; int a = (int)((l.p.x - l.r - lo.x) / c), b = (int)((l.p.x + l.r - lo.x) / c), d = (int)((l.p.y - l.r - lo.y) / c), e = (int)((l.p.y + l.r - lo.y) / c); for (int y = d; y <= e && y < gy; y++) for (int x = a; x <= b && x < gx; x++) LG[(size_t)y * gx + x].push_back((int)i); } }
  void build() {
    ix.resize(P.size()); for (size_t i = 0; i < P.size(); i++) { ix[i] = (int)i; Prim &o = P[i]; V e; o.bh = o.h; if (o.type == S_TORUS) o.bh = V(o.h.x + o.p[1], o.h.x + o.p[1], o.p[1]); if (o.type == S_CYL && o.p[0] > o.h.x) o.bh.x = o.bh.y = o.p[0]; for (int k = 0; k < 3; k++) e[k] = fabsf(o.R.a[k]) * o.bh.x + fabsf(o.R.b[k]) * o.bh.y + fabsf(o.R.c[k]) * o.bh.z; o.lo = o.c - e - V(.01f); o.hi = o.c + e + V(.01f); }
    B.clear(); B.reserve(P.size() * 2 + 2); B.push_back(Node()); if (!P.empty()) split(0, 0, (int)P.size());
  }
  void split(int n, int a, int b) {
    V lo(INF), hi(-INF), cl(INF), ch(-INF); for (int i = a; i < b; i++) { const Prim &o = P[ix[i]]; for (int k = 0; k < 3; k++) { lo[k] = std::min(lo[k], o.lo[k]); hi[k] = std::max(hi[k], o.hi[k]); F c = (o.lo[k] + o.hi[k]) * .5f; cl[k] = std::min(cl[k], c); ch[k] = std::max(ch[k], c); } }
    B[n].lo = lo; B[n].hi = hi; if (b - a <= 3) { B[n].a = a; B[n].b = b - a; return; }
    F best = INF, cut = 0; int ax = 0; auto area = [](V l, V h) { V d = h - l; return d.x * d.y + d.y * d.z + d.z * d.x; };
    for (int k = 0; k < 3; k++) { if (ch[k] - cl[k] < 1e-5f) continue; const int NB = 12; V l[NB], h[NB]; int c[NB] = {0}; for (int i = 0; i < NB; i++) { l[i] = V(INF); h[i] = V(-INF); }
      for (int i = a; i < b; i++) { const Prim &o = P[ix[i]]; int q = std::min(NB - 1, (int)(((o.lo[k] + o.hi[k]) * .5f - cl[k]) / (ch[k] - cl[k]) * NB)); c[q]++; for (int j = 0; j < 3; j++) { l[q][j] = std::min(l[q][j], o.lo[j]); h[q][j] = std::max(h[q][j], o.hi[j]); } }
      for (int s = 1; s < NB; s++) { V l0(INF), h0(-INF), l1(INF), h1_(-INF); int c0 = 0, c1 = 0; for (int i = 0; i < NB; i++) { if (!c[i]) continue; V &L_ = i < s ? l0 : l1, &H_ = i < s ? h0 : h1_; for (int j = 0; j < 3; j++) { L_[j] = std::min(L_[j], l[i][j]); H_[j] = std::max(H_[j], h[i][j]); } (i < s ? c0 : c1) += c[i]; } if (!c0 || !c1) continue; F co = c0 * area(l0, h0) + c1 * area(l1, h1_); if (co < best) { best = co; ax = k; cut = cl[k] + (ch[k] - cl[k]) * s / NB; } } }
    int m; if (best == INF) m = (a + b) / 2; else { m = (int)(std::partition(ix.begin() + a, ix.begin() + b, [&](int i) { return (P[i].lo[ax] + P[i].hi[ax]) * .5f < cut; }) - ix.begin()); if (m == a || m == b) m = (a + b) / 2; }
    int c = (int)B.size(); B.push_back(Node()); B.push_back(Node()); B[n].a = c; B[n].b = 0; split(c, a, m); split(c + 1, m, b);
  }
  static bool slab(V lo, V hi, V o, V id, F tm, F &t0) { F a = (lo.x - o.x) * id.x, b = (hi.x - o.x) * id.x, n = std::min(a, b), f = std::max(a, b); a = (lo.y - o.y) * id.y; b = (hi.y - o.y) * id.y; n = std::max(n, std::min(a, b)); f = std::min(f, std::max(a, b)); a = (lo.z - o.z) * id.z; b = (hi.z - o.z) * id.z; n = std::max(n, std::min(a, b)); f = std::min(f, std::max(a, b)); t0 = n; return f >= std::max(n, 0.f) && n < tm; }
  bool isect(const Prim &o, const Ray &r, F &tm, V *lp) const {
    V lo = o.R * (r.o - o.c), ld = o.R * r.d, h = o.bh, id(1 / (fabsf(ld.x) < 1e-9f ? 1e-9f : ld.x), 1 / (fabsf(ld.y) < 1e-9f ? 1e-9f : ld.y), 1 / (fabsf(ld.z) < 1e-9f ? 1e-9f : ld.z));
    F t, far; { F a = (-h.x - lo.x) * id.x, b = (h.x - lo.x) * id.x; t = std::min(a, b); far = std::max(a, b); a = (-h.y - lo.y) * id.y; b = (h.y - lo.y) * id.y; t = std::max(t, std::min(a, b)); far = std::min(far, std::max(a, b)); a = (-h.z - lo.z) * id.z; b = (h.z - lo.z) * id.z; t = std::max(t, std::min(a, b)); far = std::min(far, std::max(a, b)); }
    if (far < std::max(t, 0.f) || t >= tm) return false;
    if (o.type == S_FBOX) { if (t < 1e-4f) return false; tm = t; *lp = lo + ld * t; return true; }
    t = std::max(t, 0.f); F eps = 2e-3f; int n = o.type == S_FN || o.type == S_GLYPH || o.type == S_GEAR ? 90 : 48; if (sdf(o, lo + ld * t) < -.02f) return false;   // started inside
    for (int i = 0; i < n && t < far + eps; i++) { F d = sdf(o, lo + ld * t) * o.lip; if (d < eps) { if (t >= tm || t < 1e-4f) return false; tm = t; *lp = lo + ld * t; return true; } t += d; if (t >= tm) return false; }
    return false;
  }
  bool hit(const Ray &r, Hit &h, bool any = false, F tm = INF) const {
    if (P.empty()) return false; V id(1 / (fabsf(r.d.x) < 1e-9f ? 1e-9f : r.d.x), 1 / (fabsf(r.d.y) < 1e-9f ? 1e-9f : r.d.y), 1 / (fabsf(r.d.z) < 1e-9f ? 1e-9f : r.d.z)); int sk[64], sp = 0; F t0; h.t = tm; h.o = 0; V lp; if (!slab(B[0].lo, B[0].hi, r.o, id, tm, t0)) return false; sk[sp++] = 0;
    while (sp) { const Node &n = B[sk[--sp]]; if (n.b) { for (int i = 0; i < n.b; i++) { const Prim &o = P[ix[n.a + i]]; if (!slab(o.lo, o.hi, r.o, id, h.t, t0)) continue; if (any && maxc(M[o.mat].emit) > 3) continue; if (isect(o, r, h.t, &lp)) { h.o = &o; h.lp = lp; if (any) return true; } } }
      else { F ta, tb; bool a = slab(B[n.a].lo, B[n.a].hi, r.o, id, h.t, ta), b = slab(B[n.a + 1].lo, B[n.a + 1].hi, r.o, id, h.t, tb); if (a && b) { if (ta < tb) { sk[sp++] = n.a + 1; sk[sp++] = n.a; } else { sk[sp++] = n.a; sk[sp++] = n.a + 1; } } else if (a) sk[sp++] = n.a; else if (b) sk[sp++] = n.a + 1; } }
    if (!h.o) return false; h.p = r.o + r.d * h.t; const Prim &o = *h.o;
    if (o.type == S_FBOX) { V q = vabs(h.lp) / 1.f; int k = 0; F b = INF; for (int i = 0; i < 3; i++) { F d = o.h[i] - q[i]; if (d < b) { b = d; k = i; } } V ln; ln[k] = h.lp[k] > 0 ? 1 : -1; if (o.r > 0) for (int i = 0; i < 3; i++) if (i != k) { F d = o.h[i] - q[i]; if (d < o.r) { F w = 1 - d / o.r; ln[i] = (h.lp[i] > 0 ? 1 : -1) * w * w; } } h.ln = norm(ln); }
    else { F e = 4e-3f; V p = h.lp; F a = sdf(o, p + V(e, -e, -e)), b = sdf(o, p + V(-e, -e, e)), c = sdf(o, p + V(-e, e, -e)), d = sdf(o, p + V(e, e, e)); h.ln = norm(V(a - b - c + d, -a - b + c + d, -a + b - c + d)); }
    h.n = o.R.t(h.ln); return true;
  }

  /* ---- light */
  V keyD = norm(V(-.55f, .38f, .82f)), keyC = V(3.4f, 2.9f, 2.3f), rimD = norm(V(.8f, -.45f, .28f)), rimC = V(.55f, .75f, 1.7f); F keyR = .06f; std::function<V(V)> env = [](V d) { return mix(V(.12f, .16f, .34f), V(.5f, .6f, .95f), clampf(d.z * .5f + .5f, 0, 1)); };
  std::function<V(V, V, F)> fog; std::function<F(V)> fade;             // fade: how much of a place is there at all (the feet of deep walls dissolve)
  F patScale = 1;
  void surf(const Hit &h, Surf &s, F px) const {
    const Mat &m = M[h.o->mat]; const Prim &o = *h.o; s.n = h.ln; s.alb = m.col; s.emit = m.emit; s.metal = m.metal; s.rough = m.rough; s.coat = m.coat; V p = h.lp, a = vabs(h.ln); int k = a.x > a.y ? (a.x > a.z ? 0 : 2) : (a.y > a.z ? 1 : 2); F u = p[(k + 1) % 3], v = p[(k + 2) % 3]; if (k == 1) std::swap(u, v); V N = h.ln; int iu = k == 1 ? 0 : (k + 1) % 3, iv = k == 1 ? 2 : (k + 2) % 3; uint32_t sd = o.seed; bool round = o.type == S_CYL || o.type == S_CAPS;
    if (round && a.z < .7f) { u = atan2f(p.y, p.x) * o.h.x; v = p.z; }
    F dirt = m.dirt > 0 ? fbm(h.p * (.35f / patScale), 3, 5) : .5f; s.alb *= 1 - m.dirt * (1 - dirt) * .9f; s.rough = clampf(s.rough + (dirt - .5f) * .25f * m.dirt * 2, .04f, 1);
    F S_ = m.s; auto tilt = [&](F du, F dv) { V n = N; n[iu] += du * m.bump; n[iv] += dv * m.bump; s.n = norm(n); };
    switch (m.pat) {
      case P_PLATE: {                                                              // panels: a grid whose cells are halved, thirded or left whole, by chance
        F gu = floorf(u / S_), gv = floorf(v / (S_ * .8f)), fu = fract(u / S_), fv = fract(v / (S_ * .8f)), t = h2((int)gu, (int)gv, sd), w = S_, hh = S_ * .8f; int sub = 0; F q = t * 7.3f - floorf(t * 7.3f); if (t < .3f) { F c = .3f + .4f * q; if (fu < c) { fu /= c; w *= c; } else { fu = (fu - c) / (1 - c); w *= 1 - c; sub = 1; } } else if (t < .6f) { F c = .3f + .4f * q; if (fv < c) { fv /= c; hh *= c; } else { fv = (fv - c) / (1 - c); hh *= 1 - c; sub = 2; } } else if (t < .72f) { sub = 3 + (int)(fv * 3); fv = fract(fv * 3); hh /= 3; }
        F x = fu * w, y = fv * hh, e = std::max(.12f * patScale, S_ * .022f), d = std::min(std::min(x, w - x), std::min(y, hh - y)), t2 = h2((int)gu * 5 + sub, (int)gv, sd + 1); s.alb *= .82f + .32f * t2; s.rough = clampf(s.rough + (t2 - .5f) * .2f, .05f, 1);
        if (d < e) s.alb *= .4f; else if (d < e * 2.4f) { F g = .45f; if (d == x) tilt(-g, 0); else if (d == w - x) tilt(g, 0); else if (d == y) tilt(0, -g); else tilt(0, g); s.alb = mix(s.alb, m.col * 1.4f, .3f); }
        F rx = std::min(x, w - x) - S_ * .09f, ry = std::min(y, hh - y) - S_ * .09f, rr = sqrtf(rx * rx + ry * ry); if (t2 > .45f && rr < S_ * .035f) { s.alb = mix(m.col, V(1.f), .3f); tilt(rx * 12 / S_, ry * 12 / S_); } if (t2 > .84f && w > S_ * .4f && hh > S_ * .3f) { F vv = fract(y / S_ * 9); if (x > w * .25f && x < w * .75f && y > hh * .25f && y < hh * .75f) s.alb *= vv < .5f ? .3f : 1.1f; } break; }
      case P_HAZARD: { F q = fract((u + v) / S_); s.alb = q < .5f ? m.col : m.c2; s.alb *= 1 - .4f * m.dirt * (dirt > .55f); break; }
      case P_PAPER: { F ry = fract(v / S_), w = o.h[iu] * .8f, q = h2((int)floorf(v / S_), 1, sd); bool para = q > .82f; F l = -w, r = para ? -w + w * 2 * q * .6f : w; if (m.q > 0 && u > -m.q * .5f && u < m.q * .5f) r = -INF; if (ry > .3f && ry < .68f && u > l && u < r && fabsf(v) < o.h[iv] * .86f && h2((int)floorf(u / S_ * 1.3f), (int)floorf(v / S_), sd) > .13f) s.alb = mix(s.alb, m.c2, .8f); break; }
      case P_WOOD: { F q = fbm(V(u * .9f, v * .08f, sd % 97) * (4 / S_), 4, 3), g = fract(q * 6); s.alb *= .65f + .5f * g; break; }
      case P_WINDOWS: { if (k == 2) break; F cu = floorf(u / S_), cv = floorf(v / (S_ * 1.25f)), fu = fract(u / S_), fv = fract(v / (S_ * 1.25f)); if (fu > .28f && fu < .72f && fv > .25f && fv < .7f) { F t = h3((int)cu, (int)cv, k, sd); s.alb = V(.02f, .025f, .05f); s.rough = .15f; s.metal = 0; if (t < m.q) s.emit = mix(m.c2, m.c3, h3((int)cu, (int)cv, k + 5, sd)) * (.4f + .9f * h3((int)cu, (int)cv, k + 9, sd)); } else if (fv < .12f) s.alb *= .6f; break; }
      case P_BRUSH: { F q = noise(V(u * .35f, v * 7, sd % 31) * (4 / S_), 1); tilt(0, (q - .5f) * .35f); s.alb *= .88f + .24f * q; break; }
      case P_RIB: { F q = fract(v / S_); tilt(0, cosf(q * 2 * PI) * .8f); s.alb *= .55f + .45f * smooth(0, .35f, std::min(q, 1 - q) * 2); break; }
      case P_KNURL: { F q = fract((u + v) / S_), w = fract((u - v) / S_); tilt(cosf(q * 2 * PI) * .5f + cosf(w * 2 * PI) * .5f, cosf(q * 2 * PI) * .5f - cosf(w * 2 * PI) * .5f); break; }
      case P_ROLL: { F q = fbm(V(p.z * 6 / S_, sqrtf(p.x * p.x + p.y * p.y) * 9 / S_, 3), 3, 2); if (a.z > .7f && round) { F l = fract(sqrtf(p.x * p.x + p.y * p.y) / S_ * 4 + atan2f(p.y, p.x) / (2 * PI)); s.alb = mix(m.col, m.c2, l < .35f ? .55f : 0); } else s.alb *= .85f + .3f * q; break; }
      case P_CARD: { F q = noise(V(u * 2.5f, v * .3f, 2) * (4 / S_), 3); s.alb *= .85f + .25f * q; tilt((q - .5f) * .3f, 0); break; }
      case P_CLOTH: { F q = noise(V(u, v, p.z) * (6 / S_), 3); s.alb *= .82f + .32f * q; break; }
      case P_INK: { F q = fbm(V(h.p.x, h.p.y * .5f, 1) * (.5f / S_), 4, 9), e = .03f * S_, qx = fbm(V(h.p.x + e, h.p.y * .5f, 1) * (.5f / S_), 4, 9), qy = fbm(V(h.p.x, h.p.y * .5f + e, 1) * (.5f / S_), 4, 9); s.n = norm(N + V((q - qx) / e, (q - qy) / e, 0) * (m.bump * .9f * S_)); s.emit = m.emit * (.35f + 1.6f * q * q); break; }
      case P_LAVA: { F q = fbm(V(h.p.x * 1.5f, h.p.y * .3f, 1) * (1.6f / S_), 5, 9), q2 = fbm(V(h.p.x * 2.6f, h.p.y * .8f, 7) * (1.6f / S_), 4, 31), r = clampf(fabsf(q - .5f) * 2.6f + (q2 - .45f) * .9f, 0, 1); s.emit = mix(m.emit, m.c2, smooth(0, .7f, r)); s.alb = V(.03f); s.rough = .7f; break; }
      case P_STONE: { F q = fbm(h.p * (1 / S_), 4, 4); s.alb *= .6f + .8f * q; tilt((q - .5f), (noise(h.p * (3 / S_), 8) - .5f)); break; }
      case P_GRID: { F fu = fract(u / S_), fv = fract(v / S_); if (std::min(fu, 1 - fu) > .16f && std::min(fv, 1 - fv) > .16f) s.alb = m.c2; break; }
      default: break;
    }
    if (m.fn) m.fn(p, h.ln, s, sd);
    if (m.wear > 0 && (o.type == S_BOX || o.type == S_FBOX)) { F d1 = INF, d2 = INF; for (int i = 0; i < 3; i++) { F d = o.h[i] - fabsf(p[i]); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } F w = m.wear * patScale; if (d2 < w * (.4f + 1.4f * noise(h.p * (1.6f / patScale), 6))) { s.alb = mix(s.alb, m.metal > .5f ? m.col * 1.5f + V(.08f) : m.col * .5f + V(.35f), .65f); s.rough *= .8f; } }
    s.n = o.R.t(s.n);
  }
  static F ggx(F nh, F r) { F a = r * r, a2 = a * a, d = nh * nh * (a2 - 1) + 1; return a2 / (PI * d * d); }
  V direct(const Surf &s, V v, V l, V c) const { F nl = dot(s.n, l), nv = std::max(.05f, dot(s.n, v)); if (nl <= 0) return V(0.f); V h = norm(l + v); F nh = std::max(0.f, dot(s.n, h)), vh = std::max(0.f, dot(v, h)), r = std::max(.13f, s.rough), fr = powf(1 - vh, 5); V f0 = mix(V(.04f), s.alb, s.metal), f = f0 + (V(1.f) - f0) * fr; F k = (r + 1) * (r + 1) / 8, g = nl / (nl * (1 - k) + k) * nv / (nv * (1 - k) + k); V o = (V(1.f) - f) * s.alb * ((1 - s.metal) / PI * nl) + f * (ggx(nh, r) * g / (4 * nv)); if (s.coat > 0) { F fc = .04f + .96f * fr; o = o * (1 - s.coat * fc) + V(s.coat * fc * std::min(30.f, ggx(nh, .14f)) / (4 * nv) * .8f); } return o * c * PI; }
  static V hemi(V n, Rng &g) { F a = 2 * PI * g.f(), z = 1 - 2 * g.f(), r = sqrtf(std::max(0.f, 1 - z * z)); return norm(n + V(r * cosf(a), r * sinf(a), z) * .999f); }
  static V ball(Rng &g) { F a = 2 * PI * g.f(), z = 1 - 2 * g.f(), r = sqrtf(std::max(0.f, 1 - z * z)); return V(r * cosf(a), r * sinf(a), z) * cbrtf(g.f()); }
  V path(Ray r, Rng &g, int maxB, bool &miss, Hit &first, V &alb, V &em) const {
    V out, T(1.f); miss = false; em = V(0.f);
    for (int b = 0; b <= maxB; b++) {
      Hit h; if (!hit(r, h)) { if (!b) { miss = true; return V(0.f); } V e = env(r.d); out += T * e; break; }
      Surf s; surf(h, s, 0); V v = -r.d; if (dot(s.n, v) < 0) s.n = norm(s.n - v * (1.02f * dot(s.n, v))); if (!b) { first = h; alb = s.alb; em = s.emit; }
      out += T * (b && dark ? V(0.f) : b ? V(std::min(s.emit.x, 6.f), std::min(s.emit.y, 6.f), std::min(s.emit.z, 6.f)) : s.emit); V sum(0.f), q = h.p + h.n * .01f; Hit sh;
      { V l = norm(keyD + ball(g) * keyR); if (dot(s.n, l) > 0 && dot(h.n, l) > 0 && !hit({q, l}, sh, true)) sum += direct(s, v, l, keyC); }
      if (maxc(rimC) > 0) { V l = norm(rimD + ball(g) * .15f); if (dot(s.n, l) > 0 && dot(h.n, l) > 0 && !hit({q, l}, sh, true)) sum += direct(s, v, l, rimC); }
      if (!L.empty()) { F w[24], tot = 0; int id[24], n = 0; const std::vector<int> *near = 0; if (cell > 0) { int a = (int)floorf((h.p.x - g0.x) / cell), b2 = (int)floorf((h.p.y - g0.y) / cell); static const std::vector<int> none; near = a < 0 || b2 < 0 || a >= gx || b2 >= gy ? &none : &LG[(size_t)b2 * gx + a]; } for (size_t j = 0, nj = near ? near->size() : L.size(); j < nj; j++) { size_t i = near ? (*near)[j] : j; V d = L[i].p - h.p; F d2 = dot(d, d); if (d2 > L[i].r * L[i].r || dot(d, h.n) < 0) continue; F f = 1 - d2 / (L[i].r * L[i].r), z = lum(L[i].col) * f * f / (d2 + 1.f); if (n < 24) { w[n] = z; id[n++] = (int)i; tot += z; } } if (n) { F x = g.f() * tot; int k = 0; while (k < n - 1 && x > w[k]) x -= w[k++]; const Light &a = L[id[k]]; V d = a.p + ball(g) * (.012f * a.r) - h.p; F dl = len(d); V l = d / dl; if (dot(s.n, l) > 0 && !hit({q, l}, sh, true, dl - .3f)) { F f = 1 - dl * dl / (a.r * a.r); sum += direct(s, v, l, a.col * (f * f / (dl * dl + 1.f))) * (tot / w[k]); } } }
      { F m = maxc(sum), lim = b ? 4.f : 24.f; if (m > lim) sum *= lim / m; } out += T * sum; if (b == maxB) break;
      F nv = std::max(0.f, dot(s.n, v)), fr = powf(1 - nv, 5), sm = 1 - s.rough * s.rough * .8f; V f0 = mix(V(.04f), s.alb, s.metal), f = f0 + (V(1.f) - f0) * (fr * sm); F fc = s.coat * (.04f + .96f * fr), pc = clampf(fc, 0, .9f), ps = clampf(lum(f), s.metal > .5f ? .75f : .04f, .95f);
      if (s.metal > .95f) ps = 1; F x = g.f(); if (x < pc) { T *= fc / pc; r = {q, norm(r.d - s.n * (2 * dot(r.d, s.n)))}; if (dot(r.d, h.n) < 0) r.d = norm(r.d - h.n * (2 * dot(r.d, h.n))); }
      else { T *= (1 - fc) / (1 - pc); if (g.f() < ps) { T *= f / ps; V d = r.d - s.n * (2 * dot(r.d, s.n)); d = norm(d + ball(g) * (s.rough * s.rough * 1.1f)); if (dot(d, h.n) <= 0) d = norm(d - h.n * (2 * dot(d, h.n))); r = {q, d}; } else { T *= s.alb * (V(1.f) - f) * ((1 - s.metal) / (1 - ps)); r = {q, hemi(s.n, g)}; } }
      if (maxc(T) < .02f) break; { F m = maxc(T); if (m > 4) T *= 4 / m; }
    }
    return out;
  }
};

/* ---- pictures */
struct Img { int w, h; std::vector<F> a; Img(int W = 0, int H = 0) : w(W), h(H), a((size_t)W * H * 4, 0.f) {} F *at(int x, int y) { return &a[((size_t)y * w + x) * 4]; } };   // premultiplied, linear, rgba
inline void png(const std::string &fn, int w, int h, const std::vector<uint8_t> &px) {
  std::vector<uint8_t> raw; raw.reserve((size_t)(w * 4 + 1) * h); for (int y = 0; y < h; y++) { raw.push_back(0); raw.insert(raw.end(), px.begin() + (size_t)y * w * 4, px.begin() + (size_t)(y + 1) * w * 4); } uLongf n = compressBound(raw.size()); std::vector<uint8_t> z(n); compress2(z.data(), &n, raw.data(), raw.size(), 6);
  FILE *f = fopen(fn.c_str(), "wb"); if (!f) { perror(fn.c_str()); exit(1); } fwrite("\x89PNG\r\n\x1a\n", 1, 8, f); auto ch = [&](const char *t, const uint8_t *d, uint32_t l) { uint8_t b[4] = {(uint8_t)(l >> 24), (uint8_t)(l >> 16), (uint8_t)(l >> 8), (uint8_t)l}; fwrite(b, 1, 4, f); fwrite(t, 1, 4, f); if (l) fwrite(d, 1, l, f); uLong c = crc32(0, (const Bytef *)t, 4); if (l) c = crc32(c, d, l); uint8_t e[4] = {(uint8_t)(c >> 24), (uint8_t)(c >> 16), (uint8_t)(c >> 8), (uint8_t)c}; fwrite(e, 1, 4, f); };
  uint8_t ih[13] = {(uint8_t)(w >> 24), (uint8_t)(w >> 16), (uint8_t)(w >> 8), (uint8_t)w, (uint8_t)(h >> 24), (uint8_t)(h >> 16), (uint8_t)(h >> 8), (uint8_t)h, 8, 6, 0, 0, 0}; ch("IHDR", ih, 13); ch("IDAT", z.data(), (uint32_t)n); ch("IEND", 0, 0); fclose(f);
}
inline F tone(F x) { x = std::max(0.f, x); return clampf((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f), 0, 1); }
struct Look { F expo = .34f, sat = 1.18f, sharp = .55f, contrast = 1.06f, edge = .55f; V edgeC = V(.012f, .012f, .04f); };
inline V grade(V c, const Look &k) { c = c * k.expo; c = V(tone(c.x), tone(c.y), tone(c.z)); F l = lum(c); c = V(l) + (c - V(l)) * k.sat; auto g = [&](F x) { x = powf(clampf(x, 0, 1), 1 / 2.2f); return clampf((x - .5f) * k.contrast + .5f, 0, 1); }; return V(g(c.x), g(c.y), g(c.z)); }
/* linear premultiplied picture -> 8 bit straight alpha, graded, sharpened, with a dark contact edge one pixel wide */
inline std::vector<uint8_t> finish(Img &im, const Look &k = Look()) {
  int w = im.w, h = im.h; std::vector<V> c(w * h); std::vector<F> al(w * h); for (int i = 0; i < w * h; i++) { F *p = &im.a[(size_t)i * 4], a = p[3]; al[i] = clampf(a, 0, 1); c[i] = a > .002f ? grade(V(p[0], p[1], p[2]) / a, k) : V(0.f); }
  std::vector<uint8_t> o((size_t)w * h * 4); auto A = [&](int x, int y) { return x < 0 || y < 0 || x >= w || y >= h ? 0.f : al[y * w + x]; };
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = y * w + x; F a = al[i]; V v = c[i]; if (a > .002f) { V s; F n = 0; for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) if (dx || dy) { F q = A(x + dx, y + dy); if (q > .01f) { F t = q * (dx && dy ? .6f : 1); s += c[(y + dy) * w + x + dx] * t; n += t; } } if (n > 0) v = v + (v - s / n) * k.sharp; }
    F mx = 0, mn = 1; for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { F q = A(x + dx, y + dy) * (dx && dy ? .72f : 1); mx = std::max(mx, q); if (!(dx && dy)) mn = std::min(mn, A(x + dx, y + dy)); }
    if (k.edge > 0) { F in = (1 - mn) * k.edge * .55f; v = v * (1 - in) + k.edgeC * in; F e = std::max(0.f, mx - a) * k.edge; F na = a + e * (1 - a); if (na > 0) v = (v * a + k.edgeC * (e * (1 - a))) / na; a = na; }
    for (int j = 0; j < 3; j++) o[(size_t)i * 4 + j] = (uint8_t)(clampf(v[j], 0, 1) * 255 + .5f); o[(size_t)i * 4 + 3] = (uint8_t)(clampf(a, 0, 1) * 255 + .5f); }
  return o;
}
struct Cam { F tilt = .42f, k = 2, cx = 0, cy = 0; int w = 100, h = 100; };       // tilt from the vertical; k pixels a unit; cx, cy: the pixel where the origin falls
inline int nthreads() { const char *e = getenv("RT"); return e ? atoi(e) : 8; }
inline Img render(const Scene &s, const Cam &c, int spp, int maxB = 3, uint32_t seed = 1, Img *emis = 0) {
  Img im(c.w, c.h); if (emis) *emis = Img(c.w, c.h); std::atomic<int> row(0); F st = sinf(c.tilt), ct = cosf(c.tilt); V d(0, st, -ct), up(0, ct, st); int gs = std::max(1, (int)sqrtf((F)spp)); spp = gs * gs;   // looking north and down
  auto work = [&]() { int y; while ((y = row++) < c.h) for (int x = 0; x < c.w; x++) { Rng g(seed * 131 + y * 7919 + x * 104729); V sum, es; F a = 0; for (int k = 0; k < spp; k++) { F jx = (k % gs + g.f()) / gs, jy = (k / gs + g.f()) / gs; jx = .5f + (jx - .5f) * 1.25f; jy = .5f + (jy - .5f) * 1.25f; F u = (x + jx - c.cx) / c.k, v = -(y + jy - c.cy) / c.k; Ray r{V(u, 0, 0) + up * v - d * 700, d}; bool miss; Hit f; V al, em; V q = s.path(r, g, maxB, miss, f, al, em); if (miss) continue; if (s.fog) q = s.fog(q, f.p, 0); F z = s.fade ? s.fade(f.p) : 1; a += z; sum += q * z; es += em * z; } F *p = im.at(x, y); for (int j = 0; j < 3; j++) p[j] = sum[j] / spp; p[3] = a / spp; if (emis) { F *e = emis->at(x, y); for (int j = 0; j < 3; j++) e[j] = es[j] / spp; e[3] = 1; } } };
  std::vector<std::thread> t; for (int i = 0; i < nthreads(); i++) t.emplace_back(work); for (auto &q : t) q.join(); return im;
}
