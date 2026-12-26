// THE IMPACT FACTOR and PEER REVIEW, modelled. Built by bosses.sh (bosses.cpp), packed by bosses.pack.mjs, drawn by bosses.part.js.
// Origin: the boss's e.x, e.y. x right, y up the screen, z to the viewer; one unit is one field unit. Everything here is in namespace bo: nothing of models.h is needed.
#pragma once
#include "kit.h"
namespace bo {
struct P2 { F x, y; };
inline F sdPoly(const std::vector<P2> &v, F x, F y) { F d = 1e9f; int s = 1, n = (int)v.size(); for (int i = 0, j = n - 1; i < n; j = i++) { F ex = v[j].x - v[i].x, ey = v[j].y - v[i].y, wx = x - v[i].x, wy = y - v[i].y, t = clampf((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = std::min(d, bx * bx + by * by); bool a = y >= v[i].y, b = y < v[j].y, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * sqrtf(d); }
inline Prim &plate(Scene &S, std::vector<P2> v, F z, F hh, F r, int m, M3 R = M3()) { F x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (P2 q : v) { x0 = std::min(x0, q.x); x1 = std::max(x1, q.x); y0 = std::min(y0, q.y); y1 = std::max(y1, q.y); } F cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (P2 &q : v) { q.x -= cx; q.y -= cy; } return S.shape(V(cx, cy, z), V((x1 - x0) / 2, (y1 - y0) / 2, hh), m, [v, hh, r](V p) { return sd2(sdPoly(v, p.x, p.y), fabsf(p.z) - hh, r); }, 1, R); }
inline void both(Scene &S, std::function<void()> f) { S.mirror = false; f(); S.mirror = true; f(); S.mirror = false; }
inline F smin(F a, F b, F k) { F h = std::max(k - fabsf(a - b), 0.f) / k; return std::min(a, b) - h * h * k * .25f; } inline F smax(F a, F b, F k) { return -smin(-a, -b, k); }
inline F ell(V p, V c, V r) { p = p - c; V q(p.x / r.x, p.y / r.y, p.z / r.z), w(q.x / r.x, q.y / r.y, q.z / r.z); F k0 = len(q), k1 = len(w); return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -std::min(r.x, std::min(r.y, r.z)); }
inline F rag(F a, F r0, F sd) { F c = cosf(a), n = sinf(a); return r0 * (.42f + .85f * noise(V(c * 1.5f + sd * 3.7f, n * 1.5f, sd), 5) + .5f * noise(V(c * 5 + sd, n * 5, sd * 2.3f), 9)); }
const M3 AY = rotX(-PI / 2), AX = rotY(PI / 2);
inline int lavaMat(Scene &S, F k = 1, F s = 5) { Mat lv = paint(V(.03f), .7f, 0, P_LAVA, s); lv.emit = V(4.8f, 1.3f, .12f) * k; lv.c2 = V(.2f, .016f, .004f) * k; return S.mat(lv); }
/* letters and figures kit.h has not */
inline const Glyph *let(char c) {
  static std::map<char, Glyph> C; auto it = C.find(c); if (it != C.end()) return &it->second; std::vector<Stroke> v; auto b = [&](F x0, F y0, F x1, F y1, F w = .3f) { v.push_back({'b', x0, y0, x1, y1, w, 0}); }; auto a = [&](F x, F y, F r, F f, F t, F w = .3f) { v.push_back({'a', x, y, r, f, t, w}); }; const F s = .15f, T = .82f;
  switch (c) {
    case 'I': b(0, -T, 0, T, .36f); b(-.42f, T, .42f, T, s); b(-.42f, -T, .42f, -T, s); break;
    case 'F': b(-.36f, -T, -.36f, T, .34f); b(-.68f, T, .6f, T, s); b(-.7f, -T, 0, -T, s); b(-.36f, .02f, .32f, .02f, s); b(.56f, T, .56f, .36f, s); b(.32f, .25f, .32f, -.2f, .13f); break;
    case '0': a(0, 0, .6f, 0, 359.9f, .32f); break;
    case '2': a(0, .36f, .42f, -25, 175, .27f); b(.38f, .18f, -.46f, -.7f, .24f); b(-.52f, -.74f, .55f, -.74f, .2f); b(.5f, -.74f, .5f, -.42f, s); break;
    case '3': a(-.02f, .4f, .37f, -90, 160, .26f); a(-.02f, -.38f, .43f, -165, 90, .28f); b(-.2f, .02f, .05f, .02f, .2f); break;
    case '4': b(.22f, T, .22f, -T, .28f); b(.2f, T, -.6f, -.28f, .18f); b(-.62f, -.3f, .6f, -.3f, .18f); break;
    case '5': b(-.4f, .74f, .48f, .74f, .2f); b(-.4f, .74f, -.42f, .1f, .2f); a(-.04f, -.3f, .46f, -155, 125, .28f); break;
    case '6': a(0, -.32f, .45f, 0, 359.9f, .28f); b(-.44f, -.25f, -.2f, .45f, .28f); b(-.2f, .45f, .34f, .78f, .2f); break;
    case '7': b(-.5f, .74f, .52f, .74f, .22f); b(.46f, .7f, -.12f, -T, .3f); b(-.5f, .74f, -.5f, .45f, s); break;
    case '8': a(0, .4f, .35f, 0, 359.9f, .26f); a(0, -.38f, .43f, 0, 359.9f, .28f); break;
    case '9': a(0, .32f, .45f, 0, 359.9f, .28f); b(.44f, .25f, .2f, -.45f, .28f); b(.2f, -.45f, -.34f, -.78f, .2f); break;
    default: return letter(c); }
  C[c] = draw(v); return &C[c];
}

/* ================================================================ THE IMPACT FACTOR: a gilded gear in a laurel wreath, a counter for a heart */
/* the wheel: turns. state 0 steel, 1 furious red, teeth missing, burning from inside. th: how far it has turned */
inline void ifGear(Scene &S, Mats &m, F th, int st) {
  S.rot(rotZ(th)); int ring = m.navy, cap = m.gold, lava = lavaMat(S, 1, 4); Mat q = metal(V(.62f, .66f, .74f), .22f, P_NONE, 4, .35f); if (st) { q = paint(V(.8f, .022f, .012f), .3f, .9f); q.wear = .4f; q.emit = V(.2f, .004f, 0); } int body = S.mat(q); q = paint(V(.012f, .024f, .09f), .25f, 1); if (st) q.col = V(.05f, .008f, .014f); ring = S.mat(q); if (st) cap = m.goldD;
  const int N = 12; auto lost = [&](int i) { return st && (i == 2 || i == 7 || i == 8); };
  S.cyl(V(0, 0, 0), 49, 5, 1.6f, body, M3(), 48, 35); S.cyl(V(0, 0, 4.8f), 46.4f, 1, .4f, ring, M3(), 0, 38.4f); S.cyl(V(0, 0, 5.4f), 48.4f, 1.8f, .8f, cap, M3(), 0, 46); S.cyl(V(0, 0, 5.4f), 39, 1.8f, .8f, cap, M3(), 0, 36.4f);
  for (int i = 0; i < N; i++) { F a = 2 * PI * i / N; S.push(); S.rot(rotZ(a));
    if (lost(i)) { S.box(V(49.6f, 0, 0), V(2.2f, 5.6f, 3.4f), .4f, lava, rotZ(.12f)); plate(S, {{47, -7}, {51, -6}, {53.5f, -3}, {50.6f, -1}, {52.6f, 2}, {51, 5}, {47, 7}}, .6f, 4.4f, .3f, m.dark); }
    else { plate(S, {{46, -9.4f}, {51, -8.4f}, {59.4f, -5.4f}, {60.6f, -4}, {60.6f, 4}, {59.4f, 5.4f}, {51, 8.4f}, {46, 9.4f}}, 0, 5.4f, 1.7f, body); S.box(V(58.6f, 0, 0), V(2.1f, 5.3f, 6.2f), .9f, cap); S.cyl(V(53, 0, 5.2f), 2.6f, .8f, .4f, m.dark); S.cyl(V(53, 0, 6), 1.6f, .7f, .4f, cap); }
    S.rot(rotZ(PI / N)); if (st && i % 3 == 1) S.box(V(42.4f, 0, 5.6f), V(2.8f, 7, .8f), .5f, lava); else { S.cyl(V(42.4f, 0, 6), 3.2f, 1, .5f, cap); S.ell(V(42.4f, 0, 6.8f), V(2.2f, 2.2f, 1.6f), st ? m.glowO : m.red); }
    S.pop(); }
  if (st) { static const F H[4][3] = {{.9f, 42, 8}, {2.5f, 44, 6.5f}, {3.95f, 42, 9}, {5.5f, 43, 7}}; int soot = S.mat(paint(V(.008f, .006f, .01f), .95f)); for (int i = 0; i < 4; i++) { F r = H[i][2], sd = i * 1.7f + .6f; for (int k = 0; k < 2; k++) S.shape(V(cosf(H[i][0]) * H[i][1], sinf(H[i][0]) * H[i][1], 6.6f + k * .5f), V(r * 1.6f, r * 1.6f, 1.4f), k ? lava : soot, [=](V p) { return std::max(sqrtf(p.x * p.x + p.y * p.y * 1.4f) - rag(atan2f(p.y, p.x), r * (k ? .7f : 1.15f), sd), fabsf(p.z) - 1.2f) * .55f; }, .8f); } }
}
/* behind it, fixed: armour, stacks, a wreath of gold laurel, two guns below. st 0 whole, 1 singed, 2 a crown of fire */
inline void ifBack(Scene &S, Mats &m, int st) {
  Rng g(5); { Mat q = S.M[m.navy]; q.s = 22; q.col = V(.016f, .028f, .1f); if (st > 1) q.col = V(.03f, .012f, .02f); m.navy = S.mat(q); q = S.M[m.gun]; q.s = 18; m.gun = S.mat(q); } int lava = lavaMat(S), leaf = m.gold, burnt = S.mat(metal(V(.12f, .07f, .05f), .5f)), hot = S.mat(metal(V(1.f, .4f, .1f), .3f));
  S.prism(V(0, 0, -9), V(56, 56, 4), 8, .393f, 1.6f, m.gun); S.prism(V(0, 0, -5.5f), V(51, 51, 1.6f), 8, .393f, .8f, m.navy); S.cyl(V(0, 0, -6), 36, 5, 1, m.black);
  both(S, [&] {
    for (int i = 0; i < 2; i++) { F x = 22 + i * 15, y = 57 - i * 8; if (st > 1 && i == 1 && S.mirror) { S.cyl(V(x, y - 3, -4), 5.2f, 4, 1, m.black, rotX(-.5f), 0, 3); S.cyl(V(x, y - 2, -2), 3.4f, 1.5f, .2f, lava); continue; } S.cyl(V(x, y, -3), 5, 9, 1, m.copper, rotX(-.55f), 6, 4); S.cyl(V(x, y + 4.4f, 4.2f), 4.4f, .8f, .3f, m.glowO, rotX(-.55f)); S.tor(V(x, y + 2, 0), 6.2f, 1, m.gold, rotX(-.55f)); }
    S.box(V(49, 0, -7), V(16, 9, 4), 1.6f, m.gun); S.box(V(62, 0, -5), V(4, 11, 5), 1.4f, m.goldD); S.box(V(66.4f, 0, -4), V(1.2f, 7, 3), .5f, st > 1 ? lava : m.glowO);
    // guns
    S.push(); S.move(V(13, -56, -2)); if (!(st > 1 && S.mirror)) { S.box(V(0, 0, 0), V(7.4f, 9, 6), 2, m.red); S.box(V(0, 1, 6), V(4.6f, 5, .8f), .5f, m.gold); for (int s = -1; s <= 1; s += 2) { S.rod(V(s * 3, -8, 1), V(s * 3, -18, 1), 2.1f, .4f, m.chrome); S.rod(V(s * 3, -16, 1), V(s * 3, -19.4f, 1), 2.8f, .5f, m.gold); } } else { S.box(V(0, 2, 0), V(7, 7, 5), 1, m.dark, rotZ(.2f)); S.box(V(1, -4, 2), V(5, 2, 3), .6f, lava, rotZ(.3f)); } S.pop();
    // laurel: from the foot, up and round
    const int n = 13; for (int i = 0; i < n; i++) { F u = i / (n - 1.f), a = -PI / 2 + .34f + u * 2.42f, R = 68 + 2 * sinf(u * PI); V c(cosf(a) * R, sinf(a) * R, -2); if (i < n - 1) { F b = a + 2.42f / (n - 1); S.rod(c, V(cosf(b) * R, sinf(b) * R, -2), 1.3f, .4f, st > 1 ? burnt : m.goldD); }
      for (int s = -1; s <= 1; s++) { if ((st > 1 && g.p(.52f)) || (st == 1 && S.mirror && i > 7 && g.p(.7f))) continue; F q = a + PI / 2 + s * .68f, L = (s ? 7.6f : 8.4f) * (1 - .25f * u); V d(cosf(q), sinf(q), .1f); int mt = st > 1 ? (g.p(.3f) ? hot : burnt) : st == 1 && S.mirror && i > 5 ? burnt : leaf; S.ell(c + d * (L * .95f) + V(0, 0, s ? 1.5f : 3), V(L, 3.1f, 1.5f), mt, mul(rotZ(q), rotX(s * .5f))); S.rod(c, c + d * (L * 1.6f) + V(0, 0, s ? 2.6f : 4.1f), .5f, .1f, m.goldD); } if (i % 3 == 1 && st < 2) S.ell(c + V(0, 0, 3), V(2.4f), m.red); } });
  S.box(V(0, -65, 0), V(9, 6, 4), 1.4f, m.gold); S.box(V(0, -65, 4), V(6.4f, 3.6f, .8f), .5f, m.navy); S.glyph(letter('&'), V(0, -65, 5), 3, 3, .5f, .1f, m.gold);
  if (st) { both(S, [&] { S.lamp(V(48, 34, 14), V(600, 150, 20), 45); }); S.lamp(V(0, -44, 14), V(500, 120, 16), 40); } else both(S, [&] { S.lamp(V(26, 66, 14), V(260, 100, 20), 30); });
}
/* the heart: a dial with IF, the figures in a window, a bar like a fraction's, and what is under the bar. st 0 shut, 1 cracked, 2 open: the denominator */
inline void ifCore(Scene &S, Mats &m, int st) {
  S.scl(1.15f); Mat gl = S.M[m.gold]; gl.emit = V(.55f, .3f, .07f); int lit = S.mat(gl);
  int lava = lavaMat(S, 1, 4), dial = S.mat(paint(st > 1 ? V(.1f, .008f, .014f) : V(.012f, .02f, .08f), .3f, 1)); int ivory = S.mat(paint(V(.7f, .62f, .44f), .4f, .6f));
  S.cyl(V(0, 0, 4), 33, 6, 1.4f, m.gun); S.cyl(V(0, 0, 9.4f), 32.6f, 2.6f, 1.2f, st > 1 ? m.goldD : m.gold, M3(), 0, 28); S.cyl(V(0, 0, 9), 28.6f, 1, .2f, dial);
  for (int i = 0; i < 60; i++) { F a = 2 * PI * i / 60; bool big = i % 5 == 0; F y = sinf(a) * 25.8f; if (fabsf(y) < 9.4f || (y > 0 && fabsf(cosf(a) * 25.8f) < 15)) continue; S.box(V(cosf(a) * (big ? 25.2f : 26.2f), y, 10.2f), V(big ? 1.8f : 1, big ? .6f : .3f, .4f), .1f, big ? m.gold : m.cream, rotZ(a)); }
  for (int i = 0; i < 12; i++) { F a = 2 * PI * (i + .5f) / 12; S.cyl(V(cosf(a) * 30.3f, sinf(a) * 30.3f, 12), 1.2f, .6f, .3f, i % 2 ? m.red : m.chrome); }
  // IF
  S.glyph(let('I'), V(-7, 17.6f, 11.2f), 7, 8.2f, 1.8f, .4f, lit); S.glyph(let('F'), V(6, 17.6f, 11.2f), 7.6f, 8.2f, 1.8f, .4f, lit);
  // the window: a brass frame, dark within; the figures are drawn by the skin
  S.box(V(0, 0, 9), V(28.4f, 8.8f, 4), 1.2f, m.black); for (int s = -1; s <= 1; s += 2) { S.box(V(0, s * 8.6f, 12), V(30, 1.5f, 2.6f), .7f, m.gold); S.box(V(s * 29.4f, 0, 12), V(2, 9.8f, 2.8f), .8f, m.gold); S.cyl(V(s * 29.4f, 8, 14.6f), 1.2f, .5f, .3f, m.dark); S.cyl(V(s * 29.4f, -8, 14.6f), 1.2f, .5f, .3f, m.dark); }
  // under the bar
  if (st < 2) { for (int i = 0; i < 4; i++) { F y = -13.6f - i * 3.3f, w = sqrtf(std::max(0.f, 24.f * 24 - y * y)) - 2; S.box(V(0, y, 10.6f), V(w, 1.9f, .8f), .4f, st && i == 2 ? m.dark : m.steel, mul(rotX(.5f), rotZ(st && i == 2 ? .16f : 0))); } S.ell(V(0, -19, 12), V(2.6f), st ? m.glowR : m.glowO); S.tor(V(0, -19, 12), 3.3f, .8f, m.gold); }
  else { S.shape(V(0, -17.6f, 9.6f), V(24, 11, 3), lava, [](V p) { return std::max(std::max(sqrtf(p.x * p.x + p.y * p.y * 3.2f) - 19, p.y - 7.4f), fabsf(p.z) - 1.2f) * .5f; }, .8f); for (int i = -3; i <= 3; i++) { plate(S, {{i * 5.4f - 2.5f, -9.6f}, {i * 5.4f + 2.5f, -9.6f}, {i * 5.4f + .3f, -16.4f}, {i * 5.4f - .3f, -16.4f}}, 12.4f, 1.3f, .5f, ivory); if (abs(i) < 3) plate(S, {{i * 5.4f + .3f, -27.4f + fabsf(i + .5f) * .9f}, {i * 5.4f + 5, -27.4f + fabsf(i + .5f) * .9f}, {i * 5.4f + 2.9f, -20.6f}, {i * 5.4f + 2.4f, -20.6f}}, 12.4f, 1.3f, .5f, ivory); } S.lamp(V(0, -18, 20), V(700, 160, 20), 34); }
  if (st) { static const std::vector<P2> C1 = {{-29, 12}, {-20, 14}, {-14, 10.6f}, {-9, 15}, {-2, 11}, {-8, 13}, {-13, 9.4f}, {-20, 12.6f}}; plate(S, C1, 10.4f, .6f, .1f, lava); plate(S, {{29, 14}, {18, 21}, {14, 27}, {16, 20}, {20, 17}}, 10.4f, .6f, .1f, st > 1 ? lava : m.black); plate(S, {{-24, -14}, {-15, -11}, {-12, -20}, {-17, -14}}, 11.6f, .6f, .1f, st > 1 ? lava : m.black); }
  S.lamp(V(0, 5, 26), st > 1 ? V(420, 60, 30) : V(300, 170, 60), 34);
}
/* the figures 0 1 2 .. 9 0 on one cream strip, 20 field pixels wide and 28 high each; the skin shows a slice of it */
inline void ifDrum(Scene &S, Mats &m, bool red) { int cream = S.mat(paint(red ? V(.9f, .5f, .3f) : V(.86f, .78f, .58f), .5f, .3f)), ink = S.mat(paint(red ? V(.55f, .0f, .01f) : V(.02f, .02f, .05f), .4f, .5f)); for (int i = 0; i < 11; i++) { V c(0, -i * 16.f, 0); S.box(c, V(5.5f, 7.95f, 2), .5f, cream); S.glyph(let('0' + i % 10), c + V(0, 0, 2.2f), 5.4f, 6.8f, .5f, .1f, ink); } }
/* a journal that has come to defend it: a bound volume with an initial on it */
inline void ifCover(Scene &S, Mats &m, int k, F yaw) {
  static const V C[6] = {V(.42f, .003f, .006f), V(.003f, .03f, .32f), V(.0f, .14f, .045f), V(.09f, .004f, .2f), V(.66f, .13f, .0f), V(.0f, .13f, .17f)}; static const char L[] = "ABCPRT"; int c = S.mat(paint(C[k], .5f, .16f)), pg = S.mat(paint(V(.8f, .74f, .58f), .7f, 0, P_RIB, .9f));
  S.rot(mul(rotX(-.24f), rotY(yaw))); S.box(V(.6f, 0, 0), V(9.6f, 13, 2.6f), .3f, pg); for (int s = -1; s <= 1; s += 2) S.box(V(0, 0, s * 3), V(10.8f, 14, .7f), .5f, c); S.box(V(-10.4f, 0, 0), V(1.3f, 14, 3.6f), 1, c); for (int i = -1; i <= 1; i++) S.box(V(-10.5f, i * 7.f, 0), V(1.7f, 1, 4.1f), .5f, m.gold);
  for (int s = -1; s <= 1; s += 2) for (int j = -1; j <= 1; j += 2) { plate(S, {{s * 11.4f, j * 14.6f}, {s * 5.6f, j * 14.6f}, {s * 11.4f, j * 8.8f}}, 3.4f, .7f, .3f, m.gold); } S.box(V(.4f, 9.4f, 3.8f), V(7.4f, 1.7f, .5f), .2f, m.cream); S.box(V(.4f, 9.4f, 4.4f), V(5.6f, .5f, .15f), .05f, m.black);
  S.cyl(V(.4f, -1.6f, 3.6f), 7.6f, .8f, .4f, m.gold, M3(), 0, 6.4f); S.cyl(V(.4f, -1.6f, 3.4f), 6.6f, .5f, .2f, m.black); S.glyph(letter(L[k]), V(.4f, -1.6f, 4.2f), 4.8f, 4.8f, .8f, .2f, m.gold); S.box(V(.4f, -11.4f, 3.8f), V(3.6f, .5f, .3f), .1f, m.gold);
}

/* ================================================================ PEER REVIEW: a porcelain mask with its eyes bound, under a judge's wig of rolled manuscripts. Reviewer 2 in the middle */
inline F headX(V p) {                                                              // the whole head, solid
  F ax = fabsf(p.x); V q(ax, p.y, p.z); F d = smin(ell(p, V(0, 16, -4), V(43, 50, 37)), ell(p, V(0, -20, 0), V(31, 33, 33)), 14);
  d = smin(d, ell(q, V(25, -5, 20), V(12, 9, 11)), 9);                             // cheekbones
  d = smin(d, sdBox(rotZ(.2f) * (q - V(17, 22.5f, 31)), V(14, 2.6f, 4), 2.4f), 7); // brow, frowning
  d = smax(d, -ell(q, V(17.5f, 12, 39), V(12.5f, 8, 12)), 5);                      // sockets
  d = smin(d, ell(p, V(0, 9, 32), V(4.6f, 16, 8)), 5); d = smin(d, ell(p, V(0, -4.4f, 38), V(5.6f, 5, 6)), 4); d = smin(d, ell(q, V(5.4f, -5.6f, 34), V(3.4f, 3, 4.4f)), 2.5f);   // nose
  d = smax(d, -ell(q, V(20, -24, 36), V(8, 13, 9)), 8);                            // hollow of the cheeks
  d = smin(d, ell(q, V(5, -15.6f, 34), V(9, 2.8f, 4.6f)), 2.6f); d = smin(d, ell(p, V(0, -24.4f, 33.4f), V(10, 3.2f, 4.8f)), 2.6f);                                                  // lips
  d = smin(d, ell(p, V(0, -42, 21), V(12, 8, 9)), 8); return d; }
/* the same, quickly: far from the skin a table answers, near it the thing itself */
struct Grid { std::vector<F> d; int nx = 117, ny = 149, nz = 81; F c = 1; V o = V(-58, -72, -34); Grid() { d.resize((size_t)nx * ny * nz); for (int k = 0; k < nz; k++) for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) d[((size_t)k * ny + j) * nx + i] = headX(o + V(i, j, k) * c); } };
inline F headD(V p, F a = -5.4f, F b = 1.8f) { static const Grid G; V q = p - G.o; int i = (int)(q.x + .5f), j = (int)(q.y + .5f), k = (int)(q.z + .5f); if (q.x < 0 || q.y < 0 || q.z < 0 || i >= G.nx || j >= G.ny || k >= G.nz) return headX(p); F v = G.d[((size_t)k * G.ny + j) * G.nx + i]; return v > b ? v - .9f : v < a ? v + .9f : headX(p); }
const F LIP = -20, JW = 16.5f;                                                     // the mouth's line, half the width of the jaw
inline F hole2(V p, V c, F r, F sd) { F x = p.x - c.x, y = p.y - c.y; return sqrtf(x * x + y * y) - rag(atan2f(y, x), r, sd); }
struct Hole { F x, y, r, sd; };
inline const std::vector<Hole> &wounds(int st) { static const std::vector<Hole> W[4] = {{}, {{28, -8, 15, 1.3f}, {34, 14, 9, 4.4f}}, {{28, -8, 17, 1.3f}, {34, 16, 13, 4.4f}, {-24, 44, 13, 2.2f}, {-34, -12, 8, 6.1f}}, {{26, -8, 24, 1.3f}, {28, 20, 22, 4.4f}, {20, 44, 19, 3.3f}, {-24, 46, 15, 2.2f}, {-34, -12, 11, 6.1f}, {-20, -36, 8, 5.2f}}}; return W[st]; }
inline F woundX(V p, int st) { F d = 1e9f; for (const Hole &h : wounds(st)) d = std::min(d, hole2(p, V(h.x, h.y, 0), h.r, h.sd)); return d; }
struct Wgrid { std::vector<F> d; Wgrid(int st) { d.resize(440 * 560); for (int j = 0; j < 560; j++) for (int i = 0; i < 440; i++) d[j * 440 + i] = woundX(V(-55 + i * .25f, -68 + j * .25f, 0), st); } F at(F x, F y) const { x = clampf((x + 55) * 4, 0, 438.9f); y = clampf((y + 68) * 4, 0, 558.9f); int i = (int)x, j = (int)y; F u = x - i, v = y - j; const F *q = &d[j * 440 + i]; return mixf(mixf(q[0], q[1], u), mixf(q[440], q[441], u), v); } };
inline F woundD(V p, int st) { static const Wgrid W[4] = {Wgrid(0), Wgrid(1), Wgrid(2), Wgrid(3)}; return W[st].at(p.x, p.y); }
inline int porcelain(Scene &S, int st) {                                           // white glaze; the cracks mended with gold run out from the wounds
  Mat q = paint(V(.5f, .485f, .46f), .24f, .9f); q.dirt = .1f + .1f * st; q.fn = [st](V p, V n, Surf &s, uint32_t) {
    F best = 1e9f, sec = 1e9f; V c = p * (1 / 13.f); int X = (int)floorf(c.x), Y = (int)floorf(c.y); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { F a = X + i + h2(X + i, Y + j, 3), b = Y + j + h2(X + i, Y + j, 4), d = sqrtf((c.x - a) * (c.x - a) + (c.y - b) * (c.y - b)); if (d < best) { sec = best; best = d; } else sec = std::min(sec, d); }
    F e = (sec - best) * 13, w = st ? woundD(p, st) : 1e9f, reach = st > 2 ? 26 : 17; if (st && e < .95f && w < reach * (.5f + noise(p * .11f, 3))) { s.alb = V(1.f, .6f, .2f); s.metal = 1; s.rough = .25f; s.coat = 0; }
    if (st && w < 5) { F k = smooth(5, 0, w); s.alb = mix(s.alb, V(.03f, .025f, .03f), k * .8f * (.5f + noise(p * .5f, 8))); } }; return S.mat(q); }
/* a closed eye stitched on the band */
inline void lid(Scene &S, F x, F y, F z, F k, int mt, F tilt) { S.push(); S.move(V(x, y, z)); S.rot(mul(rotY(x * .017f), rotZ(tilt))); for (int i = 0; i < 9; i++) { F u = -1 + i / 4.f, a = -PI / 2 + u * .92f; V p(sinf(u * .95f) * 11 * k, (-cosf(u * .95f) + .55f) * 8.4f * k, 0); F v2 = -1 + (i + 1) / 4.f; if (i < 8) S.rod(p, V(sinf(v2 * .95f) * 11 * k, (-cosf(v2 * .95f) + .55f) * 8.4f * k, 0), .95f * k, .3f, mt); if (i % 2 == 0) S.rod(p, p + V(cosf(a) * 4.4f * k, sinf(a) * 4.4f * k, -.4f), .62f * k, .2f, mt); } S.pop(); }
/* the machine behind the mask: gears, cables, a furnace; three lenses in each socket. lit: they are open */
inline void prInside(Scene &S, Mats &m, int st) {
  int lava = lavaMat(S), gm = m.gun; { Mat q = S.M[m.gun]; q.s = 9; q.col = V(.07f, .06f, .08f); gm = S.mat(q); }
  S.ell(V(0, 14, -6), V(36, 42, 26), gm); S.ell(V(0, -18, -6), V(25, 28, 25), gm); S.ell(V(24, 4, 10), V(9, 14, 8), lava); S.ell(V(-10, 40, 8), V(10, 7, 6), lava);
  if (!st) return;
  S.gear(V(27, -9, 21), 10.5f, 1.6f, 14, 2, 4, m.brass, .5f, mul(rotY(.5f), rotZ(.1f))); S.cyl(V(27, -9, 22), 3.6f, 2, .6f, m.gold, rotY(.5f)); S.gear(V(35, 7, 13), 7.6f, 1.5f, 11, 1.8f, 3, m.copper, .4f, mul(rotY(.75f), rotZ(.2f)));
  if (st > 2) S.gear(V(22, 44, 17), 11, 1.6f, 15, 2, 5, m.brass, .5f, mul(rotY(.35f), rotX(-.4f))); if (st > 1) { S.gear(V(-24, 44, 15), 9.4f, 1.6f, 13, 2, 4, m.goldD, .5f, mul(rotY(-.4f), rotX(-.4f))); S.gear(V(-33, -11, 13), 7, 1.4f, 11, 1.8f, 2.6f, m.brass, .4f, rotY(-.8f)); }
  for (int i = 0; i < 6; i++) { F y = -20 + i * 8.f; if (st < 3 && i > 3) break; S.rod(V(17 + 2 * (i % 2), y, 21), V(34 - i * .5f, y + 6, 8), 1.3f, .3f, i % 3 == 0 ? m.red : i % 3 == 1 ? m.copper : m.black); } if (st > 2) { S.box(V(20, 30, 23), V(9, 3.4f, 3), .8f, m.steel, mul(rotY(.4f), rotZ(-.3f))); S.box(V(12, 52, 14), V(8, 2, 3), .6f, m.steel, rotX(-.6f)); for (int i = 0; i < 5; i++) S.tor(V(0, -14 - i * 6.f, -4), 25.5f - i * 1.2f, 1.2f, i % 2 ? m.goldD : m.steel, rotX(PI / 2), 0); for (int i = 0; i < 4; i++) S.rod(V(6 + i * 3.f, -4 - i * 3.f, 26), V(26 - i, -26 - i * 2.f, 16), 1.1f, .3f, i == 1 ? m.red : i == 2 ? m.copper : m.black); }
  if (st > 1) both(S, [&] { static const F E[3][3] = {{17.5f, 14.4f, 5.4f}, {11.4f, 7.6f, 3.5f}, {24, 8, 3.7f}}; int red = S.mat(glow(V(1.5f, .07f, .03f), 1.7f)); S.ell(V(17.5f, 11.5f, 22), V(13, 9, 7), m.black); if (st > 2 && !S.mirror) { S.cyl(V(19, 13, 27), 12.4f, 3, 1, m.goldD, mul(rotY(.2f), rotZ(.3f)), 11.6f, 9.4f); for (int i = 0; i < 8; i++) S.cyl(V(19 + cosf(i * .785f) * 11.4f, 13 + sinf(i * .785f) * 11.4f, 30), 1.2f, .7f, .3f, i % 2 ? m.chrome : m.red); S.ell(V(19, 13, 27), V(9.4f, 9.4f, 6), red); S.cyl(V(19.6f, 13, 32), 5.6f, .8f, .3f, m.black, rotY(.1f), 0, 4); S.ell(V(16, 16.4f, 32), V(1.9f, 1.5f, .8f), m.glowW); return; } for (int i = 0; i < 3; i++) { F r = E[i][2]; V c(E[i][0], E[i][1], 28.6f); S.cyl(c, r + 1.2f, 2.4f, .6f, m.gold, M3(), 0, r); S.ell(c, V(r, r, r * .8f), red); S.ell(c + V(-r * .3f, r * .3f, r * .6f), V(r * .24f), m.glowW); } });
  S.lamp(V(30, -4, 30), V(900, 200, 26), 40); if (st > 1) { S.lamp(V(-22, 46, 28), V(500, 110, 16), 34); both(S, [&] { S.lamp(V(17, 12, 40), V(300, 20, 12), 22); }); } if (st > 2) { S.lamp(V(24, 34, 32), V(1100, 260, 34), 50); }
}
/* the face without its jaw, state 0..3 */
inline void prMask(Scene &S, Mats &m, int st) {
  int por = porcelain(S, st), silk = S.mat(paint(V(.012f, .01f, .022f), .34f, .5f, P_CLOTH, 2.6f)), hem = m.gold; prInside(S, m, st);
  S.shape(V(0, 10, 17), V(46, 62, 28), por, [st](V p) { p = p + V(0, 10, 17); F d = headD(p); d = std::max(d, -(d + 4.2f)); d = std::max(d, -std::max(fabsf(p.x) - (JW + .7f), p.y - (LIP + .5f))); if (st) d = std::max(d, -woundD(p, st) * .5f); return d; }, .62f);
  if (st > 1) both(S, [&] { if (st > 2 && !S.mirror) return; S.shape(V(17.5f, 12, 24), V(14, 10, 12), m.dark, [](V p) { V q = p + V(17.5f, 12, 24); return std::max(fabsf(ell(q, V(17.5f, 12, 26), V(12.4f, 8, 10))) - .6f, 27.f - q.z) ; }, .6f); });
  // the sockets are open to what is behind
  F top = 44.4f; S.push(); S.move(V(0, 42, 28.6f)); S.rot(rotX(-.6f)); S.cyl(V(0, 0, 0), 11, 2.4f, .8f, m.gold, M3(), 0, 9.2f); S.cyl(V(0, 0, 0), 9.6f, 1.6f, .3f, st > 2 ? m.black : m.red); S.glyph(let('2'), V(0, 0, 2), 6, 7, 1.2f, .4f, m.gold); for (int i = 0; i < 8; i++) S.ell(V(cosf(i * PI / 4) * 12.4f, sinf(i * PI / 4) * 12.4f, 0), V(1.7f), i % 2 ? m.gold : m.red); S.pop();
  if (st < 2) {                                                                    // the band over the eyes
    auto band = [st](F lo, F hi, F t) { return [=](V p) { p = p + V(0, 12, 17); F w = .9f * sinf(p.x * .16f + 1) + .5f * sinf(p.x * .37f), c = 12.4f + .0035f * p.x * p.x + w; V q = p; q.y = 12 + (p.y - 12) * .25f; F d = headD(q, -2.6f, 6) - t - .5f * sinf(p.y * 1.3f + p.x * .09f) * smooth(4, 30, fabsf(p.x)), f = std::max(d, -d - 2.6f), e = std::max(p.y - c - hi, c + lo - p.y); F r = std::max(f, e); if (st) r = std::max(r, -hole2(p, V(34, 14, 0), 9, 4.4f) * .5f); return r; }; };
    S.shape(V(0, 12, 17), V(48, 18, 32), silk, band(-10, 10, 2.4f), .5f); S.shape(V(0, 12, 17), V(48, 18, 32), hem, band(8.4f, 10.4f, 3), .5f); S.shape(V(0, 12, 17), V(48, 18, 32), hem, band(-10.4f, -8.4f, 3), .5f);
    both(S, [&] { if (st && !S.mirror) { lid(S, 17, 13.4f, 36.5f, 1, m.gold, .1f); return; } lid(S, 17, 13.4f, 36.5f, 1, m.gold, .1f); }); }
  if (st == 2) { S.box(V(-38, 14, 16), V(1.6f, 8, 5), .5f, silk, rotZ(.2f)); S.box(V(-36, 6, 21), V(4, 1.6f, 3), .5f, silk, rotZ(-.4f)); }
}
/* the jaw. It slides down when the mouth opens */
inline void prJaw(Scene &S, Mats &m, int st) {
  int por = porcelain(S, st ? 2 : 0); S.shape(V(0, -38, 17), V(JW + 1, 21, 26), por, [](V p) { p = p + V(0, -38, 17); F d = headD(p); d = std::max(d, -(d + 5)); return std::max(d, sd2(fabsf(p.x) - (JW - .4f), p.y - (LIP - .6f), .9f)); }, .62f);
  for (int i = -3; i <= 3; i++) S.box(V(i * 3.9f, LIP - .4f, 30.6f - fabsf(i) * .8f), V(1.75f, 2.6f, 1.2f), .7f, i == 2 ? m.gold : m.cream); both(S, [&] { S.box(V(JW - .6f, -33, 20), V(.9f, 11, 5), .4f, m.goldD); }); S.cyl(V(0, -41, 28.6f), 2.6f, 1, .5f, m.gold);
}
/* what one sees when it opens: a furnace of a throat, upper teeth */
inline void prCav(Scene &S, Mats &m) { int lava = lavaMat(S, 1.1f, 3); S.box(V(0, -30, 8), V(JW - .5f, 18, 4), 1, m.black); S.shape(V(0, -29, 13), V(13, 13, 2), lava, [](V p) { return (sqrtf(p.x * p.x + p.y * p.y * 1.2f) - 10.5f) * .7f; }, .8f); both(S, [&] { S.box(V(JW - 1.6f, -30, 14), V(1.6f, 17, 6), .5f, m.gun); for (int i = 0; i < 4; i++) S.box(V(JW - 3.4f, -20 - i * 5.f, 17), V(1.4f, 1, 2), .3f, m.goldD); }); for (int i = -3; i <= 3; i++) S.box(V(i * 4.1f, -20.6f, 29 - fabsf(i) * .7f), V(1.85f, 2.8f, 1.3f), .7f, m.cream); S.lamp(V(0, -30, 26), V(900, 220, 40), 34); }
/* round the face, a ruff of manuscripts, row upon row; robe and bands of a judge. st 1: the right half burns */
inline void prWig(Scene &S, Mats &m, int st) {
  Rng g(23); auto type = [](V p, V n, Surf &s, uint32_t sd) {                      // a page: a title, lines, a figure now and then
    if (fabsf(n.z) < .8f) return; F q = p.y / 2.1f, ry = q - floorf(q); int row = (int)floorf(q); F w = 7.6f; bool fig = sd % 3 == 0; if (fig && p.y > -8.4f && p.y < -1) { if (fabsf(p.x) < 6.4f && (fabsf(p.x) > 5.9f || p.y > -1.5f || p.y < -7.9f || fabsf(p.y + 7 - (p.x + 6) * .38f - 1.2f * sinf(p.x * 1.7f + sd % 7)) < .5f)) s.alb *= .25f; return; }
    F r = h2(row, 7, sd) > .8f ? w * (2 * h2(row, 9, sd) - 1) : w; if (p.y > 9.6f) { if (p.y < 12 && fabsf(p.x) < 5) s.alb *= .2f; return; } if (ry > .34f && ry < .72f && p.x > -w && p.x < r && p.y > -13 && h2((int)floorf(p.x * .8f + 90), row, sd) > .14f) s.alb *= .34f; };
  Mat pg = paint(V(.66f, .62f, .53f), .75f); pg.dirt = .22f; pg.fn = type; int page = S.mat(pg); pg.col = V(.5f, .42f, .3f); int old = S.mat(pg); Mat ch = paint(V(.05f, .035f, .03f), .85f); ch.dirt = .7f; int coal = S.mat(ch); int lava = lavaMat(S, .9f, 6), stamp = S.mat(paint(V(.75f, .02f, .03f), .5f, .3f)), robe = S.mat(paint(V(.26f, .008f, .016f), .5f, .35f)), back = S.mat(paint(V(.03f, .02f, .03f), .8f));
  S.ell(V(0, 14, -16), V(54, 58, 12), back); static const F RX[3] = {61, 53, 45}, RY[3] = {63, 56, 48}, Z[3] = {-9, -3, 4}; static const int NN[3] = {22, 19, 16};
  for (int q = 0; q < 3; q++) for (int i = 0; i < NN[q]; i++) {
    F a = -.86f + (PI + 1.72f) * (i + (q == 1 ? .5f : 0)) / (NN[q] - (q == 1 ? 0 : 1)); if (a > PI + .9f) continue; V c(cosf(a) * RX[q], 12 + sinf(a) * RY[q], Z[q] + g.r(-.8f, .8f)); bool right = c.x > -6 + 10 * h1(i * 7 + q), burnt = st && right && g.p(.66f), gone = st && right && g.p(.2f); F tw = g.r(-.13f, .13f), bend = g.r(.2f, .42f); int mt = g.p(.25f) ? old : page; bool st_ = g.p(.2f); if (gone) continue;
    S.push(); S.move(c); S.rot(mul(rotZ(a - PI / 2 + tw), mul(rotX(-bend), rotY(g.r(-.16f, .16f))))); F L = burnt ? g.r(8, 13) : 14.5f;
    if (burnt) { S.box(V(0, L - 14.5f, 0), V(10.4f, L, .3f), .2f, coal); S.box(V(g.r(-3, 3), 2 * L - 14.7f, -.1f), V(g.r(5, 9.4f), 1.1f, .4f), .3f, lava, rotZ(g.r(-.3f, .3f))); S.box(V(10, L - 13, -.1f), V(.6f, L * .8f, .35f), .2f, lava); }
    else { S.box(V(0, 0, 0), V(10.6f, 14.5f, .3f), .2f, mt); if (st_) { S.tor(V(2, 3, .4f), 5, .7f, stamp); S.box(V(2, 3, .5f), V(6.6f, 1.5f, .3f), .2f, stamp, rotZ(.35f)); } }
    S.pop(); }
  both(S, [&] { plate(S, {{8, -42}, {44, -40}, {72, -47}, {76, -53}, {66, -59}, {36, -65}, {0, -67}, {0, -44}}, -10, 6, 3, robe); plate(S, {{40, -39}, {70, -45}, {71, -48}, {40, -43}}, -4.4f, 1.4f, .6f, m.gold); S.rod(V(4, -66, -5), V(38, -63.6f, -5), 1.3f, .4f, m.gold); S.rod(V(38, -63.6f, -5), V(68, -57.4f, -5), 1.3f, .4f, m.gold);
    S.cyl(V(66, -48, -4), 9, 4, 1.4f, m.gun); S.cyl(V(66, -48, 1), 7.4f, 1.4f, .6f, m.gold); S.ell(V(66, -48, 2.4f), V(4.4f, 4.4f, 2.8f), m.red); for (int i = 0; i < 6; i++) S.ell(V(66 + cosf(i * PI / 3) * 7.6f, -48 + sinf(i * PI / 3) * 7.6f, 2.6f), V(1.1f), m.chrome);
    plate(S, {{0, -46}, {11, -46}, {14, -67}, {8, -72}, {1.4f, -69}}, 0, 1.2f, .5f, page); });
  if (st) { S.lamp(V(60, 24, 26), V(1000, 230, 28), 52); S.lamp(V(36, 66, 24), V(700, 160, 22), 42); }
}
/* behind all: a wheel of pen nibs, sixteen of them */
inline void prHalo(Scene &S, Mats &m) {
  const int N = 16; S.cyl(V(0, 0, 0), 66, 3, 1.2f, m.gun, M3(), 0, 56); S.cyl(V(0, 0, 3), 66.6f, 1.6f, .7f, m.gold, M3(), 0, 64); S.cyl(V(0, 0, 3), 58, 1.4f, .6f, m.gold, M3(), 0, 56);
  for (int i = 0; i < N; i++) { S.push(); S.rot(rotZ(2 * PI * i / N)); bool big = i % 2 == 0; F L = big ? 34 : 24, w = big ? 7.4f : 5.6f; int mt = big ? m.gold : m.chrome;
    S.shape(V(66 + L / 2, 0, 1), V(L / 2 + 1, w + 1, 4), mt, [=](V p) { F u = (p.x + L / 2) / L, h = w * (u < .32f ? .62f + .38f * smooth(0, .32f, u) : powf(std::max(0.f, 1 - (u - .32f) / .68f), .82f)); F y = fabsf(p.y), d = std::max(y - h, fabsf(p.x) - L / 2), c = 2.6f - y * y / (w * w) * 2.4f; F t = fabsf(p.z - c + 1.4f) - 1; F r = std::max(d * .8f, t); if (p.x > -L * .12f) r = std::max(r, .32f - y); r = std::max(r, 1.5f - sqrtf((p.x + L * .12f) * (p.x + L * .12f) + p.y * p.y)); return r; }, .6f);
    S.box(V(65, 0, 2), V(5, w * .72f, 3), 1, big ? m.red : m.black); S.rot(rotZ(PI / N)); S.cyl(V(61, 0, 4), 2.6f, 1, .5f, m.gold); S.ell(V(61, 0, 5), V(1.6f), m.glowO); S.pop(); }
}
/* reviewers 1 and 3: small, blank, each with a slit to see through */
inline void prMini(Scene &S, Mats &m, char n) {
  int por = porcelain(S, 0); S.tor(V(0, 0, -5), 20, 1.6f, m.gold); S.cyl(V(0, 0, -7), 20, 2, .6f, m.gun); S.scl(.4f); S.shape(V(0, 4, 17), V(46, 62, 30), por, [](V p) { p = p + V(0, 4, 17); F ax = fabsf(p.x); V q(ax, p.y, p.z); F d = smin(ell(p, V(0, 10, -4), V(40, 48, 38)), ell(p, V(0, -18, 0), V(29, 34, 34)), 14); d = smin(d, ell(p, V(0, 2, 33), V(4.6f, 15, 7)), 6); return std::max(d, -std::max(std::max(ax - 27, fabsf(p.y - 12 - ax * .1f) - 2.6f), 6 - p.z)); }, .62f);
  S.box(V(0, 12, 20), V(26, 4, 4), 1, m.black); both(S, [&] { S.ell(V(12, 13, 30), V(3.4f, 3, 3), m.glowR); }); S.box(V(0, -26, 33), V(8, 1.2f, 3), .6f, m.black); S.glyph(let(n), V(0, 38, 27), 8, 11, 3, .5f, m.gold, rotX(-.5f)); S.rod(V(-30, 46, -6), V(30, 46, -6), 3, 1, m.goldD); }
/* a hand, palm to you, fingers up; the gem in the palm is the muzzle. right: the one right of the face. fist: closed round a red pen */
inline void prHand(Scene &S, Mats &m, bool right, bool fist) {
  int por = porcelain(S, 0), red = S.mat(glow(V(1.6f, .09f, .04f), 1.3f)); S.mirror = right;
  auto seg = [&](V a, V b, F r) { S.caps((a + b) * .5f, r, len(b - a) * .5f + r * .7f, por, [&] { V z = norm(b - a), x = norm(cross(V(0, 1, .01f), z)), y = cross(z, x); return M3(V(x.x, y.x, z.x), V(x.y, y.y, z.y), V(x.z, y.z, z.z)); }()); };
  S.box(V(0, -1, -3), V(12, 13, 4.6f), 4, por); S.ell(V(-8.6f, -6, 0), V(6, 9, 5), por, rotZ(-.4f)); S.box(V(0, -15, -3), V(8.4f, 4, 4), 1.6f, m.gun);
  // cuff: gold, then a frill of paper, then the sleeve
  S.cyl(V(0, -19, -3), 9.6f, 2, .8f, m.gold, AY, 9.2f); for (int i = 0; i < 9; i++) { F a = -1.35f + i * .3375f; S.box(V(sinf(a) * 9.6f, -23.4f, -3 + cosf(a) * 8), V(2.3f, 3.4f, .35f), .2f, m.paper, mul(rotY(a + (i % 2 ? .5f : -.5f)), rotX(-.35f))); } S.cyl(V(0, -28.4f, -3), 9, 4, 1.4f, S.mat(paint(V(.3f, .012f, .02f), .5f, .5f)), AY, 8.4f); S.cyl(V(0, -32.6f, -3), 7, 1, .5f, m.gold, AY);
  static const F X[4] = {-9.4f, -3.2f, 3.2f, 9.2f}, LN[4] = {8.4f, 9.6f, 9, 7.2f}; if (!fist) for (int i = 0; i < 4; i++) { F sp = X[i] * .026f, r = 2.9f; V a(X[i], 11.6f, -2), d1 = norm(V(sp, 1, .12f)), d2 = norm(V(sp * 1.2f, 1, .42f)), d3 = norm(V(sp * 1.2f, .9f, .85f)); V b = a + d1 * LN[i], c = b + d2 * (LN[i] * .8f), e = c + d3 * (LN[i] * .6f); S.ell(a, V(3.3f), m.gold); seg(a + d1 * 2, b - d1 * 1.6f, r); S.ell(b, V(2.8f), m.gold); seg(b + d2 * 1.8f, c - d2 * 1.5f, r * .92f); S.ell(c, V(2.5f), m.gold); seg(c + d3 * 1.6f, e, r * .82f); }
  else { for (int i = 0; i < 4; i++) { F y = 9.4f - i * 6.f; S.ell(V(12, y, 0), V(3.2f), m.gold); seg(V(11.4f, y, 3), V(4.6f, y, 8.4f), 3); S.ell(V(3.6f, y, 8.6f), V(2.6f), m.gold); seg(V(2, y, 8.2f), V(-4, y, 5), 2.7f); } int pen = m.red; S.rod(V(-8, -16, 9), V(-8, 23, 9), 3.2f, 1, pen); S.rod(V(-8, 22, 9), V(-8, 27, 9), 3.4f, .6f, m.gold); S.rod(V(-8, -15, 9), V(-8, -19, 9), 2.4f, .5f, m.gold); S.rod(V(-8, -18, 9), V(-8, -24, 9), 1.2f, .3f, m.chrome); S.box(V(-8, 14, 12.6f), V(.8f, 8, .7f), .3f, m.gold); }
  if (!fist) { V a(-12, -7, 1), b(-19, 1, 4), c(-20.4f, 9, 7); S.ell(a, V(3.6f), m.gold); seg(a + V(-1.4f, 1.6f, .4f), b, 3.1f); S.ell(b, V(3), m.gold); seg(b + V(-.4f, 2, .6f), c, 2.8f); } else { V a(-11, -9, 3), b(-11, -2, 11), c(-3, 0, 12.6f); S.ell(a, V(3.6f), m.gold); seg(a, b, 3.1f); S.ell(b, V(3), m.gold); seg(b, c, 2.8f); }
  if (!fist) { S.cyl(V(0, 0, 1.6f), 6.4f, 1.2f, .6f, m.gold, M3(), 0, 4.4f); S.ell(V(0, 0, 1.6f), V(4.6f, 4.6f, 3), red); } else { S.cyl(V(4, 0, 11.6f), 5.4f, 1.2f, .6f, m.gold, M3(), 0, 3.8f); S.ell(V(4, 0, 11.6f), V(4, 4, 2.6f), red); } S.lamp(V(0, 0, 14), V(200, 20, 10), 18); S.mirror = false;
}
inline void prLink(Scene &S, Mats &m) { S.ell(V(0), V(4.4f), porcelain(S, 0)); S.tor(V(0), 5, 1.1f, m.gold, rotX(.9f)); S.ell(V(0, 0, 4), V(1.4f), m.red); }
/* the black box. yaw: it turns in quarters; open 0..1: the lid's four leaves fold out and show what decides */
inline void prBox(Scene &S, Mats &m, F yaw, F open) {
  const F H = 39; int blk = S.mat(paint(V(.012f, .012f, .02f), .16f, 1)), pan = S.mat(paint(V(.03f, .022f, .05f), .22f, 1, P_PLATE, 18)), in = S.mat(metal(V(.9f, .5f, .14f), .3f)); int por = porcelain(S, 0); S.rot(mul(rotX(.6f), rotY(yaw)));
  if (open <= 0) S.box(V(0), V(H, H, H), 2, blk); else { for (int s = -1; s <= 1; s += 2) { S.box(V(s * (H - 2), 0, 0), V(2, H, H), .8f, blk); S.box(V(0, s * (H - 2), 0), V(H, 2, H), .8f, blk); S.box(V(s * (H - 4.6f), 0, 0), V(.8f, H - 4, H - 3), .3f, in); S.box(V(0, s * (H - 4.6f), 0), V(H - 4, .8f, H - 3), .3f, in); } S.box(V(0, 0, -H + 2), V(H, H, 2), .8f, blk); S.box(V(0, 0, -H + 4.6f), V(H - 4, H - 4, .8f), .3f, in); }
  // edges and corners of gold
  for (int a = -1; a <= 1; a += 2) for (int b = -1; b <= 1; b += 2) { S.box(V(a * H, 0, b * H), V(2.2f, H, 2.2f), 1, m.gold); S.box(V(0, a * H, b * H), V(H, 2.2f, 2.2f), 1, m.gold); S.box(V(a * H, b * H, 0), V(2.2f, 2.2f, H), 1, m.gold); for (int c = -1; c <= 1; c += 2) { S.box(V(a * (H - 2), b * (H - 2), c * (H - 2)), V(6, 6, 6), 2, m.gold); S.ell(V(a * (H - 2), b * (H - 2), c * (H + 3.8f)), V(1.8f, 1.8f, 1.2f), m.red); } }
  // the top: a ring to lift it by
  S.box(V(0, H + .8f, 0), V(H - 9, 1.2f, H - 9), .5f, pan); S.cyl(V(0, H + 2, 0), 9, 1.4f, .6f, m.gold, AY); S.tor(V(0, H + 8, 0), 6.5f, 1.5f, m.gold);
  for (int f = 0; f < 4; f++) { S.push(); S.rot(rotY(f * PI / 2));
    if (open > 0 && f == 0) {                                                      // the four leaves, hinged on the edges
      F a = open * 2.3f; for (int k = 0; k < 4; k++) { S.push(); S.rot(rotZ(k * PI / 2)); S.move(V(0, -H + 3, H)); S.rot(rotX(a)); plate(S, {{-H + 5, 0}, {H - 5, 0}, {1.4f, H - 5}, {-1.4f, H - 5}}, 0, 1.6f, .5f, blk); plate(S, {{-H + 14, 3.4f}, {H - 14, 3.4f}, {1.4f, H - 13}, {-1.4f, H - 13}}, 1.4f, 1, .4f, pan); plate(S, {{-H + 12, 3}, {H - 12, 3}, {1.4f, H - 11}, {-1.4f, H - 11}}, -1.2f, 1, .4f, in); S.rod(V(-H + 6, .6f, 1.4f), V(-1, H - 5, 1.4f), 1, .3f, m.gold); S.rod(V(H - 6, .6f, 1.4f), V(1, H - 5, 1.4f), 1, .3f, m.gold); S.rod(V(-H + 5, 0, 0), V(H - 5, 0, 0), 2.2f, .5f, m.gold); S.pop(); } }
    else { S.box(V(0, 0, H + .6f), V(H - 8, H - 8, 1.4f), .8f, pan); for (int s = -1; s <= 1; s += 2) { S.rod(V(-H + 7, s * (H - 7), H + 1.6f), V(H - 7, s * (H - 7), H + 1.6f), 1, .3f, m.gold); S.rod(V(s * (H - 7), -H + 7, H + 1.6f), V(s * (H - 7), H - 7, H + 1.6f), 1, .3f, m.gold); S.rod(V(-s * 2, -2, H + 1.6f), V(-s * (H - 8), -(H - 8), H + 1.6f), .7f, .2f, m.goldD); S.rod(V(s * 2, 2, H + 1.6f), V(s * (H - 8), (H - 8), H + 1.6f), .7f, .2f, m.goldD); }
      S.push(); S.move(V(0, -2, H - 8)); S.scl(.5f); S.shape(V(0, 10, 23), V(46, 62, 24), por, [](V p) { p = p + V(0, 10, 23); return headD(p); }, .62f); S.box(V(0, 12, 27), V(47, 9.6f, 17), 4, m.black); S.box(V(0, 21, 27), V(47.6f, 1.2f, 17.6f), .6f, m.gold); S.box(V(0, 3, 27), V(47.6f, 1.2f, 17.6f), .6f, m.gold); both(S, [&] { }); for (int s = -1; s <= 1; s += 2) lid(S, s * 19.f, 14, 45, 1.1f, m.gold, s * .1f); S.box(V(0, -21, 34), V(40, 4.6f, 8), 2, m.gold); S.cyl(V(0, -21, 42), 7, 2, .8f, m.gold); S.box(V(0, -22, 44), V(1, 3, .6f), .2f, m.black); S.cyl(V(0, -20, 44), 1.8f, .6f, .2f, m.black); S.pop(); }
    S.pop(); }
  if (open > 0) { S.lamp(V(0, 0, 0), V(5200, 3300, 1300) * open, 90); S.lamp(V(0, 0, H - 8), V(1400, 900, 360) * open, 60); } S.lamp(V(0, 20, H + 34), V(500, 380, 260), 60);
}
/* what is in the box. It rolls */
inline void prDie(Scene &S, Mats &m, int k) {
  F t = k * PI / 2 / 8; S.rot(mul(rotX(.95f), rotY(t + .6f))); Mat w = paint(V(1.f, .95f, .82f), .3f, 1); w.emit = V(1.5f, 1.2f, .7f); int wh = S.mat(w), bl = S.mat(paint(V(.02f, .01f, .02f), .3f, 1)); const F H = 11; S.box(V(0), V(H), 2.8f, wh); static const int NP_[4] = {2, 2, 2, 2}; (void)NP_;
  for (int f = 0; f < 4; f++) { S.push(); S.rot(rotY(f * PI / 2)); for (int s = -1; s <= 1; s += 2) S.ell(V(s * 4.6f, s * 4.6f, H), V(2.4f, 2.4f, .7f), bl); S.pop(); } S.push(); S.rot(rotX(-PI / 2)); S.ell(V(0, 0, H), V(3.2f, 3.2f, .8f), m.red); S.pop();
}
inline void prShard(Scene &S, Mats &m, int k) {
  int por = porcelain(S, 0); static const std::vector<P2> Q[5] = {{{-11, -7}, {-3, -11}, {8, -8}, {12, 2}, {4, 10}, {-8, 7}}, {{-8, -9}, {6, -10}, {9, 0}, {2, 9}, {-7, 4}}, {{-6, -5}, {5, -7}, {7, 3}, {-1, 7}}, {{-12, -2}, {-2, -8}, {12, -4}, {9, 5}, {-4, 6}}, {{-5, -6}, {4, -4}, {5, 4}, {-4, 6}}}; S.rot(mul(rotX(.5f * sinf(k * 2.1f + 1)), rotY(.6f * cosf(k * 1.7f)))); std::vector<P2> v = Q[k];
  S.shape(V(0), V(13, 12, 4), por, [v](V p) { F z = p.z - 2 + (p.x * p.x + p.y * p.y) * .012f; return std::max(sdPoly(v, p.x, p.y), fabsf(z) - 1.6f) ; }, .7f); S.shape(V(0, 0, -.7f), V(14, 13, 4), m.goldD, [v](V p) { F z = p.z - 2 + (p.x * p.x + p.y * p.y) * .012f; return std::max(sdPoly(v, p.x, p.y) - .5f, fabsf(z) - .7f); }, .7f);
}
inline void sprites() {
  auto A = [](Sprite s) { SPRITES.push_back(s); }; const F T = .3f;
  A({"ifgear", 2, 252, 244, 126, 122, T, 64, [](Scene &S, Mats &m, int k) { ifGear(S, m, k * PI / 12, 0); }});
  A({"ifred", 6, 252, 244, 126, 122, T, 64, [](Scene &S, Mats &m, int k) { ifGear(S, m, k * PI / 3, 1); }});
  A({"ifback", 3, 330, 316, 165, 158, T, 64, [](Scene &S, Mats &m, int k) { ifBack(S, m, k); }});
  A({"ifcore", 3, 164, 164, 82, 86, T, 100, [](Scene &S, Mats &m, int k) { ifCore(S, m, k); }});
  A({"ifdrum", 2, 22, 352, 11, 16, 0, 100, [](Scene &S, Mats &m, int k) { ifDrum(S, m, k); }, 2, Look{.34f, 1.18f, .55f, 1.06f, 0}});
  static const char *CN[6] = {"ifcovA", "ifcovB", "ifcovC", "ifcovP", "ifcovR", "ifcovT"}; for (int q = 0; q < 6; q++) A({CN[q], 5, 76, 84, 38, 42, T, 81, [q](Scene &S, Mats &m, int k) { ifCover(S, m, q, (k - 2) * .3f); }});
  A({"prhalo", 1, 424, 412, 212, 206, T, 49, [](Scene &S, Mats &m, int k) { prHalo(S, m); }});
  A({"prwig", 2, 340, 340, 170, 190, T, 49, [](Scene &S, Mats &m, int k) { prWig(S, m, k); }});
  A({"prmask", 4, 208, 262, 104, 158, T, 81, [](Scene &S, Mats &m, int k) { prMask(S, m, k); }});
  A({"prjaw", 2, 90, 150, 45, 14, T, 81, [](Scene &S, Mats &m, int k) { prJaw(S, m, k); }});
  A({"prcav", 1, 90, 114, 45, 14, T, 81, [](Scene &S, Mats &m, int k) { prCav(S, m); }});
  A({"prmini", 2, 96, 108, 48, 56, T, 81, [](Scene &S, Mats &m, int k) { prMini(S, m, k ? '3' : '1'); }});
  A({"prhandL", 2, 108, 160, 54, 88, T, 81, [](Scene &S, Mats &m, int k) { prHand(S, m, false, k); }}); A({"prhandR", 2, 108, 160, 54, 88, T, 81, [](Scene &S, Mats &m, int k) { prHand(S, m, true, k); }});
  A({"prlink", 1, 32, 32, 16, 16, T, 100, [](Scene &S, Mats &m, int k) { prLink(S, m); }});
  A({"prbox", 8, 250, 250, 125, 128, T, 64, [](Scene &S, Mats &m, int k) { prBox(S, m, k * PI / 16, 0); }});
  A({"propen", 5, 300, 312, 150, 152, T, 64, [](Scene &S, Mats &m, int k) { static const F O[5] = {.12f, .34f, .6f, .85f, 1}; prBox(S, m, 0, O[k]); }});
  A({"prdie", 8, 76, 76, 38, 38, T, 64, [](Scene &S, Mats &m, int k) { prDie(S, m, k); }});
  A({"prshard", 5, 60, 56, 30, 28, T, 81, [](Scene &S, Mats &m, int k) { prShard(S, m, k); }});
}
}
