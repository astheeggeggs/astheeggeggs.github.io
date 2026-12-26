// The cast of stage 2: a processing charge, a paywall, an embargo satellite, a galley proof; what is left of them; and the small moving things of its places. After models.h.
// Craft of theirs point down. Origin: where the game says the thing is. Hit boxes (half): fee 6 x 6, paywall 20 x 10, sat 17 x 8, proof 12 x 15.
inline const Glyph *fig(char c) {                                                    // the figures, and the sign for pounds (written $ here only)
  static std::map<char, Glyph> C; auto it = C.find(c); if (it != C.end()) return &it->second; std::vector<Stroke> v; auto b = [&](F x0, F y0, F x1, F y1, F w = .3f) { v.push_back({'b', x0, y0, x1, y1, w, 0}); }; auto a = [&](F x, F y, F r, F f, F t, F w = .3f) { v.push_back({'a', x, y, r, f, t, w}); }; const F T = .82f, s = .17f;
  switch (c) {
    case '0': a(0, .28f, .42f, 0, 180, .3f); a(0, -.28f, .42f, 180, 360, .3f); b(-.42f, .3f, -.42f, -.3f); b(.42f, .3f, .42f, -.3f); break;
    case '2': a(0, .36f, .4f, -40, 170, .3f); b(.28f, .08f, -.42f, -.7f, .28f); b(-.5f, -.72f, .5f, -.72f, .24f); b(.5f, -.72f, .5f, -.45f, s); break; case '3': a(-.05f, .4f, .36f, -90, 150, .27f); a(-.05f, -.36f, .42f, -150, 90, .29f); b(-.12f, .03f, .05f, .03f, s); break;
    case '4': b(.2f, T, .2f, -T, .32f); b(.12f, T, -.5f, -.25f, .2f); b(-.55f, -.3f, .6f, -.3f, .2f); b(-.08f, -T, .48f, -T, s); break; case '5': b(-.3f, .7f, .45f, .7f, .24f); b(-.34f, .7f, -.34f, .08f, .22f); a(-.02f, -.28f, .44f, -150, 110, .3f); break;
    case '6': a(0, -.32f, .42f, 0, 359.9f, .28f); a(.18f, -.1f, .62f, 100, 185, .26f); b(-.43f, -.3f, -.42f, .05f, .26f); break; case '7': b(-.5f, .7f, .5f, .7f, .24f); b(.4f, .66f, -.12f, -T, .3f); b(-.48f, .7f, -.48f, .4f, s); break;
    case '8': a(0, .4f, .34f, 0, 359.9f, .26f); a(0, -.36f, .42f, 0, 359.9f, .28f); break; case '9': a(0, .32f, .42f, 0, 359.9f, .28f); a(-.18f, .1f, .62f, -80, 5, .26f); b(.43f, .3f, .42f, -.05f, .26f); break;
    case '$': a(.08f, .36f, .36f, 10, 190, .24f); b(-.28f, .38f, -.2f, -.62f, .26f); b(-.5f, -.72f, .5f, -.72f, .22f); b(.5f, -.72f, .5f, -.42f, s); b(-.5f, -.02f, .24f, -.02f, .17f); break;
    default: return letter(c); }
  C[c] = draw(v); return &C[c];
}
/* the charge: a coin with a saw round it. The saw turns, the sum stands still */
inline void fee(Scene &S, Mats &m, int k) {
  Mat r = paint(V(.62f, .02f, .02f), .28f, 1); int red = S.mat(r); Mat g = metal(V(1.f, .6f, .16f), .24f); g.emit = V(.05f, .02f, 0); int gold = S.mat(g); int ink = S.mat(paint(V(.12f, .03f, .01f), .5f)); S.rot(rotX(-.12f));
  S.gear(V(0, 0, -1.6f), 13, 1, 14, 3, 0, m.chrome, .3f, rotZ(-2 * PI / 14 * k / 6)); S.cyl(V(0, 0, -1), 10.4f, 1.8f, .6f, red); for (int i = 0; i < 7; i++) { F u = i * 2 * PI / 7 - 2 * PI / 14 * k / 6 * 1; S.ell(V(cosf(u) * 9.5f, sinf(u) * 9.5f, 1), V(.7f), m.gold); }
  S.cyl(V(0, 0, 1.4f), 8.4f, 2, .7f, gold); S.cyl(V(0, 0, 3.4f), 8.3f, .6f, .3f, m.gold, M3(), 0, 7); S.glyph(fig('$'), V(0, .1f, 3.4f), 5.4f, 5.8f, .8f, .25f, ink);
  S.cyl(V(0, 12.4f, -1.6f), 3, 1.8f, .4f, m.copper, AY, 2.2f); S.cyl(V(0, 14, -1.6f), 2.2f, .6f, .1f, m.glowO, AY); both(S, [&] { plate(S, {{6, 7}, {13.4f, 13.6f}, {13, 8}, {9.6f, 3.6f}}, 1.6f, .6f, .3f, red); });
}
/* bricks as they are laid: rows along x; skip: the ones that are gone */
inline void bricks(Scene &S, F x0, F x1, F y0, int rows, F z, int a, int b, int mortar, uint32_t seed, F gone) {
  const F bh = 4.5f, bw = 9.4f; S.box(V((x0 + x1) / 2, y0 + rows * bh / 2, z - 1), V((x1 - x0) / 2 - .4f, rows * bh / 2 - .3f, 3.6f), .8f, mortar);
  for (int j = 0; j < rows; j++) for (int i = -1; i < 9; i++) { F l = std::max(x0, x0 + i * bw + (j % 2) * bw / 2), r = std::min(x1, x0 + (i + 1) * bw + (j % 2) * bw / 2); if (r - l < 1.6f) continue; F t = h2(i, j, seed); if (t < gone) continue; S.box(V((l + r) / 2, y0 + (j + .5f) * bh, z + t * .7f), V((r - l) / 2 - .32f, bh / 2 - .3f, 3.8f), .6f, t > .62f ? a : b, rotZ((t - .5f) * .03f)); }
}
inline void padlock(Scene &S, Mats &m) { S.tor(V(0, 5.4f, 1), 4.8f, 1.35f, m.chrome); S.box(V(0, 0, 0), V(8, 6.2f, 3.4f), 1.6f, m.gold); S.box(V(0, 0, 3), V(6.6f, 4.9f, .8f), .5f, m.goldD); S.cyl(V(0, 1.1f, 3.9f), 1.9f, .6f, .2f, m.dark); S.box(V(0, -1.7f, 3.9f), V(.9f, 2.4f, .6f), .2f, m.dark); both(S, [&] { S.cyl(V(6.2f, -4.4f, 3.6f), .7f, .5f, .2f, m.chrome); S.box(V(3.4f, 3.7f, 3.8f), V(1.7f, .5f, .4f), .2f, m.red, rotZ(-.35f)); }); }
struct BrickM { int a, b, mo; }; inline BrickM brickM(Scene &S) { Mat a = paint(V(.62f, .13f, .08f), .6f, .15f, P_STONE, 3, .5f), b = paint(V(.42f, .075f, .06f), .65f, .1f, P_STONE, 3, .5f); return {S.mat(a), S.mat(b), S.mat(paint(V(.17f, .14f, .16f), .85f))}; }
inline void paywall(Scene &S, Mats &m, int k) {
  BrickM q = brickM(S); bricks(S, -23.5f, 23.5f, -7.6f, 4, 0, q.a, q.b, q.mo, 5, 0); for (int i = -2; i <= 2; i++) { S.box(V(i * 9.6f, 13, 0), V(3, 3, 3.6f), .7f, i % 2 ? q.a : q.b); S.box(V(i * 9.6f, 15.8f, .2f), V(3.4f, .7f, 3.9f), .4f, m.goldD); }
  S.box(V(0, -8.2f, 1), V(25, 1.3f, 4.6f), .6f, m.gun); S.box(V(0, -8.4f, 5), V(24.4f, .6f, .5f), .2f, m.gold); both(S, [&] { S.box(V(15.4f, 1.6f, 3.6f), V(1.5f, 9.6f, 1), .4f, m.gun); for (int i = -1; i <= 1; i++) S.ell(V(15.4f, 1.6f + i * 6.6f, 4.8f), V(.8f), m.chrome); });
  for (int i = -2; i <= 2; i++) { S.cyl(V(i * 9.f, -10.6f, 1.6f), 2.4f, 2, .4f, m.gun, AY); S.cyl(V(i * 9.f, -12.6f, 1.6f), 2.6f, .8f, .3f, m.gold, AY, 0, 1.5f); S.cyl(V(i * 9.f, -12, 1.6f), 1.5f, .8f, .1f, m.glowR, AY); }
  S.push(); S.move(V(0, 1.4f, 5.4f)); S.scl(1.05f); padlock(S, m); S.pop();
  both(S, [&] { S.box(V(26, 3, -1), V(4, 2, 1.6f), .6f, m.gun); S.push(); S.move(V(33.4f, 3, 0)); S.cyl(V(0, 0, 0), 8.6f, 2, .8f, m.red, M3(), 0, 7.2f); S.cyl(V(0, 0, 1.9f), 8.7f, .5f, .2f, m.gold, M3(), 0, 7.4f); S.cyl(V(0, 0, 1), 2, 1.8f, .5f, m.gold); for (int i = 0; i < 4; i++) { F a = i * PI / 2 + k * PI / 8; S.box(V(cosf(a) * 4.4f, sinf(a) * 4.4f, .6f), V(3.2f, 1.3f, .2f), .1f, m.chrome, mul(rotZ(a), rotX(.45f))); } S.pop(); }); S.lamp(V(0, -16, 6), V(40, 5, 3), 16);
}
inline void ember(Scene &S, V c, F r, F sd) { static int dummy = 0; (void)dummy; Mat e = paint(V(.02f), .8f, 0, P_LAVA, 3); e.emit = V(4.2f, 1.1f, .1f); e.c2 = V(.7f, .07f, .01f); int hot = S.mat(e), soot = S.mat(paint(V(.012f, .01f, .012f), .95f)); V b(r * 1.8f, r * 1.6f, 1.4f); S.shape(c, b, soot, [=](V p) { return hole(p, r * 1.25f, sd); }, .8f); S.shape(c + V(0, 0, .4f), b, hot, [=](V p) { return hole(p, r * .8f, sd + .3f); }, .8f); }
/* the satellite. It says nothing until the date */
inline void sat(Scene &S, Mats &m, int k) {
  Mat f = metal(V(1.f, .7f, .28f), .24f, P_STONE, 3, .3f); f.bump = 2.2f; int foil = S.mat(f); Mat c = paint(V(.02f, .07f, .36f), .12f, 1); c.emit = V(0, .006f, .03f); int cell = S.mat(c); Mat hz = paint(V(.95f, .55f, .02f), .4f, .4f, P_HAZARD, 3.4f); hz.c2 = V(.02f); int tape = S.mat(hz);
  both(S, [&] { S.box(V(12, 1, 0), V(5, 1.1f, 1.1f), .3f, m.chrome); S.rod(V(7, 9, 1), V(15, 8, 1), .8f, .2f, m.gold); S.rod(V(7, -8, 1), V(15, -6, 1), .8f, .2f, m.gold); S.push(); S.move(V(23, 1, 0)); S.rot(rotY(S.mirror ? .16f : .16f)); S.box(V(0, 0, -.4f), V(9.6f, 9.4f, .7f), .4f, m.steel); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) S.box(V(i * 6.1f, j * 6, .5f), V(2.75f, 2.7f, .4f), .25f, cell); S.box(V(0, 0, 1.2f), V(11.4f, 1.5f, .3f), .15f, tape, rotZ(S.mirror ? .7f : -.7f)); S.ell(V(9, 9, .8f), V(1), S.mirror ? m.glowR : m.glowG); S.pop(); });
  S.push(); S.scl(1.32f); S.box(V(0, 2, 0), V(6.4f, 7.4f, 5), 1.6f, foil); S.box(V(0, 9.4f, 0), V(4.4f, 1.4f, 3.6f), .6f, m.gun); S.cyl(V(0, 11.4f, 0), 2.4f, 1.2f, .3f, m.copper, AY, 3); S.cyl(V(0, 12.2f, 0), 2.2f, .6f, .1f, m.glowO, AY); for (int q = -1; q <= 1; q += 2) S.box(V(q * 4.6f, 2, 5), V(.5f, 6.6f, .5f), .2f, m.gold);
  // the ring that turns, four muzzles on it; its angle is the one the bullets leave at
  S.push(); S.move(V(0, -4, 3.4f)); S.rot(rotZ(-PI / 2 * k / 6)); S.cyl(V(0), 7, 1.8f, .6f, m.gun, M3(), 0, 4.4f); S.cyl(V(0, 0, 1.8f), 7, .5f, .2f, m.gold, M3(), 0, 6); for (int i = 0; i < 4; i++) { S.push(); S.rot(rotZ(i * PI / 2)); S.rod(V(5.6f, 0, 0), V(10, 0, 0), 1.5f, .3f, m.chrome); S.rod(V(9, 0, 0), V(10.8f, 0, 0), 2, .4f, m.red); S.pop(); } S.pop();
  // the seal
  Mat w = paint(V(.6f, .02f, .03f), .3f, .9f); int wax = S.mat(w); S.shape(V(0, -4, 6), V(5.4f, 5.4f, 1.4f), wax, [](V p) { F a = atan2f(p.y, p.x), r = 4.4f + .35f * sinf(a * 5 + 1) + .2f * sinf(a * 9); return sd2(sqrtf(p.x * p.x + p.y * p.y) - r, fabsf(p.z) - 1.1f, .7f); }, .8f); S.glyph(letter('E'), V(0, -4, 7.4f), 2.5f, 2.8f, .4f, .15f, m.gold);
  S.push(); S.move(V(3.4f, 6.6f, 6)); S.rot(mul(rotZ(.5f), rotX(-.5f))); S.cyl(V(0, 0, 1), 2.4f, 1.1f, .3f, m.white, M3(), 4.2f); S.rod(V(0, 0, 1), V(0, 0, 4.6f), .35f, .1f, m.chrome); S.ell(V(0, 0, 4.8f), V(.8f), m.glowR); S.pop(); S.rod(V(-4, 8, 4), V(-7, 14.6f, 8), .35f, .1f, m.chrome); S.ell(V(-7, 14.6f, 8), V(.7f), m.glowW); S.pop();
}
/* the galley proof: a galley. The proof is its sail; it has been read */
inline void hull(Scene &S, Mats &m, int wood, int deck, F y0, F y1) {               // y0 .. y1: the part of it that is there (the wreck comes in two)
  std::vector<P2> h = {{0, -25}, {5.4f, -15}, {8.6f, -4}, {8.8f, 8}, {7, 17}, {4, 21}, {-4, 21}, {-7, 17}, {-8.8f, 8}, {-8.6f, -4}, {-5.4f, -15}}; auto cut = [&](F s) { std::vector<P2> v = h; for (P2 &q : v) { q.x *= s; q.y = -2 + (q.y + 2) * (s + (1 - s) * .5f); } return v; };
  auto part = [&](std::vector<P2> v, F z, F hh, F r, int mt) { S.shape(V(0, -2, z), V(9, 23.4f, hh), mt, [v, hh, r, y0, y1](V p) { F y = p.y - 2, d = sdPoly(v, p.x, y); d = std::max(d, std::max(y0 + 1.6f * sinf(p.x * 1.3f) - y, y - y1 - 1.6f * sinf(p.x * 1.1f + 1))); return sd2(d, fabsf(p.z) - hh, r); }, .75f); };
  part(h, -2, 4, 1.6f, wood); part(cut(1), 2.2f, .9f, .4f, m.gold); part(cut(.84f), 2.9f, .8f, .3f, deck);
}
inline void page(Scene &S, Mats &m, V c, F hw, F hh, M3 R, bool torn) {
  Mat p = paint(V(.86f, .84f, .76f), .75f, 0, P_PAPER, 2.5f); p.c2 = V(.08f, .08f, .13f); p.dirt = .05f; int pg = S.mat(p); Mat r = paint(V(.85f, .02f, .03f), .5f); r.emit = V(.12f, 0, 0); int red = S.mat(r); S.push(); S.move(c); S.rot(R); if (torn) S.shape(V(0), V(hw, hh, .4f), pg, [hw, hh](V p) { F e = p.y + p.x * .5f - 1.5f - 2 * noise(V(p.x * .5f, 0, 0), 4) + .8f * sinf(p.x * 2); return std::max(std::max(std::max(fabsf(p.x) - hw, fabsf(p.y) - hh), fabsf(p.z) - .3f), e); }, .6f); else { S.box(V(0), V(hw, hh, .35f), .2f, pg);
    S.box(V(hw * .1f, hh * .62f, .5f), V(hw * .62f, .55f, .2f), .1f, red); S.tor(V(-hw * .3f, -hh * .05f, .4f), 3.6f, .42f, red); S.box(V(hw * .45f, -hh * .2f, .5f), V(hw * .34f, .5f, .2f), .1f, red, rotZ(.8f)); S.box(V(hw * .45f, -hh * .2f, .5f), V(hw * .34f, .5f, .2f), .1f, red, rotZ(-.8f)); S.box(V(0, -hh * .74f, .5f), V(hw * .4f, .5f, .2f), .1f, red, rotZ(.12f)); } S.pop();
}
inline void proof(Scene &S, Mats &m, int k) {
  int wood = S.mat(paint(V(.3f, .1f, .05f), .35f, .7f, P_WOOD, 5)), deck = S.mat(paint(V(.55f, .34f, .16f), .55f, .2f, P_WOOD, 3)); hull(S, m, wood, deck, -40, 40); F ph = k * 2 * PI / 6;
  both(S, [&] { for (int i = 0; i < 6; i++) { F y = -11 + i * 4.8f, a = .34f * sinf(ph - i * .45f), up = 3 * cosf(ph - i * .45f); V p(7.6f, y, 2.4f), q(23.4f, y + 16 * sinf(a) + 1.6f, up); S.rod(p, q, .62f, .2f, m.wood); V d = norm(q - p); S.box(q, V(3, 1.25f, .4f), .35f, i % 2 ? m.red : m.cream, rotZ(atan2f(d.y, d.x))); } S.box(V(7.6f, 1.6f, 1.4f), V(.7f, 13.6f, 1.3f), .4f, m.red);
    S.rod(V(3.4f, -8.4f, 4.6f), V(4, -15.6f, 4.4f), 1.35f, .3f, m.brass); S.rod(V(4, -14.6f, 4.4f), V(4.1f, -16.4f, 4.4f), 1.8f, .3f, m.gold); });
  // the ram is a nib; the castle has a lantern and somebody at home
  S.shape(V(0, -28, 0), V(3, 5.4f, 2), m.gold, [](V p) { F t = clampf((5 - p.y) / 10, 0, 1), w = 2.8f * powf(1 - t, .75f) + .2f, h = 1.8f * powf(1 - t, .7f) + .2f; F d = (sqrtf(p.x * p.x / (w * w) + p.z * p.z / (h * h)) - 1) * std::min(w, h); d = std::max(d, fabsf(p.y) - 5); if (p.z > 0) d = std::max(d, .22f - fabsf(p.x)); return d; }, .55f);
  S.box(V(0, 16.6f, 4.6f), V(5.8f, 3.6f, 2.6f), .7f, wood); S.box(V(0, 16.8f, 7.6f), V(6.6f, 4.3f, .8f), .5f, m.red); S.box(V(0, 12.7f, 5), V(3.6f, .3f, 1), .1f, m.glowO); S.cyl(V(0, 22, 5), .7f, 3, .2f, m.gold); S.ell(V(0, 22, 9), V(1.7f, 1.7f, 2), m.glowO); S.tor(V(0, 22, 9), 1.9f, .35f, m.gold);
  S.cyl(V(0, 2, 7), .9f, 6, .2f, m.wood); page(S, m, V(0, 0, 14), 12.6f, 10.4f, rotX(.16f), false); for (int q = -1; q <= 1; q += 2) { S.rod(V(-14.6f, q * 10.4f, 14 + q * 1.6f), V(14.6f, q * 10.4f, 14 + q * 1.6f), .85f, .3f, m.wood); for (int s = -1; s <= 1; s += 2) S.ell(V(s * 14.8f, q * 10.4f, 14 + q * 1.6f), V(1.2f), m.gold); }
  S.lamp(V(0, 24, 12), V(90, 40, 10), 20); S.lamp(V(0, -18, 8), V(20, 12, 4), 14);
}
inline void crack(Scene &S, Mats &m, int k) { if (!k) { ember(S, V(-11, 3, 5), 4.2f, 1.1f); ember(S, V(12, -1.6f, 5), 5, 2.7f); ember(S, V(20, 6, 5), 2.6f, 4); } else { ember(S, V(-5, 4, 15), 3.6f, .4f); ember(S, V(6.4f, -4, 14.6f), 4.6f, 3.3f); ember(S, V(1, -13, 4), 2.8f, 5); } }
/* what comes down */
inline void wreck(Scene &S, Mats &m, int k) {
  if (k < 3) for (int *q : {&m.gun, &m.steel, &m.red}) { Mat z = S.M[*q]; z.col = z.col * .6f; z.dirt = .9f; *q = S.mat(z); }
  int wood = S.mat(paint(V(.2f, .07f, .04f), .45f, .4f, P_WOOD, 5)), deck = S.mat(paint(V(.3f, .18f, .09f), .6f, .2f, P_WOOD, 3)); switch (k) {
    case 0: case 1: { BrickM q = brickM(S); F s = k ? 1 : -1; bricks(S, -11, 11, -9, 4, 0, q.a, q.b, q.mo, 11 + k, .24f); S.box(V(s * 3, -9.6f, 1), V(9, 1.2f, 3.6f), .5f, m.gun, rotZ(.08f * s)); S.box(V(s * 14, 0, -1), V(4, 1.6f, 1.4f), .4f, m.gun); S.cyl(V(s * 20, 1, 0), 7, 1.8f, .7f, m.red, rotY(.3f * s), 0, 5.8f); ember(S, V(-s * 9, 1, 4.4f), 3, k * 2 + 1); break; }
    case 2: S.rot(rotZ(.3f)); padlock(S, m); break;
    case 3: { Mat c = paint(V(.015f, .05f, .22f), .2f, 1); int cell = S.mat(c); S.box(V(0), V(9.6f, 9.4f, .7f), .4f, m.steel); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) if ((i + j * 2) != 1) S.box(V(i * 6.1f, j * 6, .8f), V(2.75f, 2.7f, .4f), .25f, cell, rotZ(i * j * .2f)); S.box(V(-12, 0, 0), V(3.4f, .8f, .8f), .3f, m.chrome, rotZ(.3f)); break; }
    case 4: { Mat f = metal(V(.5f, .26f, .08f), .4f, P_STONE, 3, .3f); int foil = S.mat(f); S.box(V(0, 2, 0), V(6.4f, 7.4f, 5), 1.6f, foil, rotZ(.1f)); S.cyl(V(0, -5, 2), 7, 1.8f, .6f, m.dark, rotX(.3f), 0, 4.4f); ember(S, V(1, 2, 5.4f), 3.4f, 1.9f); break; }
    case 5: S.move(V(0, 11, 0)); hull(S, m, wood, deck, -40, -3); S.rod(V(-5, -6, 3), V(-14, -2, 5), .7f, .2f, m.wood); S.rod(V(5, -8, 3), V(13, -13, 4), .7f, .2f, m.wood); ember(S, V(0, -5, 4), 3, 2.2f); break;
    case 6: S.move(V(0, -11, 0)); hull(S, m, wood, deck, 1, 40); S.box(V(0, 16.6f, 4.6f), V(5.8f, 3.6f, 2.6f), .7f, wood); S.box(V(1, 17, 7.6f), V(6.2f, 4, .8f), .5f, m.red, rotZ(.15f)); S.rod(V(6, 8, 3), V(15, 12, 4), .7f, .2f, m.wood); S.rod(V(0, 6, 3), V(-9, -2, 9), .8f, .2f, m.wood); ember(S, V(0, 5, 4), 3, 4.2f); break;
    case 7: page(S, m, V(0), 12.4f, 10.4f, mul(rotX(.4f), rotY(.3f)), true); break;
    default: { Mat g = metal(V(1.f, .6f, .16f), .24f); int gold = S.mat(g); S.rot(rotY(.5f)); S.shape(V(0), V(8.6f, 8.6f, 1.8f), gold, [](V p) { return std::max(sd2(sqrtf(p.x * p.x + p.y * p.y) - 8.4f, fabsf(p.z) - 1.6f, .5f), p.x * .8f + p.y * .5f + sinf(p.y * 1.7f) * .8f); }, .7f); } }
}
/* a figure on its drum, as it stands in the window of a register: 0 .. 9; the skin rolls from one to the next */
inline void drumArt(Scene &S, Mats &m, int k) { int en = S.mat(paint(V(.02f, .02f, .03f), .35f, .6f)), iv = S.mat(paint(V(.5f, .43f, .31f), .5f, .2f)); S.cyl(V(0, 0, -11), 18.4f, 11.4f, .5f, en, rotY(PI / 2)); for (int s = -1; s <= 1; s += 2) S.cyl(V(s * 11, 0, -11), 18.8f, .5f, .2f, m.brass, rotY(PI / 2)); F u = k > 9 ? .33f : 0; for (int q = -1; q <= 1; q++) { int d = ((k > 9 ? k - 6 : k) + q + 10) % 10; F a = -(q * .66f) + (k > 9 ? .33f : 0); V n(0, sinf(-a + 0), cosf(a)); S.glyph(fig('0' + d), V(0, 18.4f * sinf(-a), -11 + 18.4f * cosf(a)), 7, 7.6f, .5f, .1f, iv, rotX(a)); } (void)u; }
/* hands of the clock that says when the embargo ends; seen as the ground is */
inline void handArt(Scene &S, Mats &m, int k) { int iv = S.mat(paint(V(.62f, .56f, .44f), .4f, .5f)); F L = k ? 46 : 32, w = k ? 2.2f : 3.4f; plate(S, {{-w * .7f, -10}, {w * .7f, -10}, {w, L * .55f}, {0, L}, {-w, L * .55f}}, 0, .9f, .5f, iv); S.cyl(V(0), 4.6f, 1.6f, .6f, m.gold); if (!k) S.tor(V(0, L * .66f, 0), 4, .9f, m.gold); }
/* a skiff with a lantern, going about its business */
inline void skiff(Scene &S, Mats &m, int k) { int wood = S.mat(paint(V(.12f, .07f, .045f), .6f, .1f, P_WOOD, 4)); plate(S, {{0, 11}, {3, 4}, {3.2f, -5}, {1.8f, -9}, {-1.8f, -9}, {-3.2f, -5}, {-3, 4}}, 0, 1.6f, .7f, wood); S.box(V(0, -1, 2.4f), V(1.7f, 1.4f, 1.8f), .4f, m.navy); S.box(V(0, -1, 5), V(1.3f, 1.3f, 1.2f), .3f, m.skin); S.ell(V(0, 7.4f, 3.4f), V(1), m.glowO); S.box(V(0, 3, 2.2f), V(1.5f, 2, .3f), .1f, m.paper); both(S, [&] { S.rod(V(2.4f, 0, 2.6f), V(8.6f, -3 + 5 * sinf(k * PI / 2), .6f), .4f, .1f, m.wood); }); S.lamp(V(0, 9, 6), V(40, 18, 5), 14); }
inline void nightCast() {
  auto A = [](Sprite s) { SPRITES.push_back(s); }; Look dim{.2f, 1.02f, .45f, 1.03f, .3f};
  A({"fee", 6, 60, 68, 30, 36, .3f, 81, [](Scene &S, Mats &m, int k) { fee(S, m, k); }}); A({"paywall", 4, 172, 76, 86, 40, .42f, 64, [](Scene &S, Mats &m, int k) { paywall(S, m, k); }}); A({"sat", 6, 148, 92, 74, 52, .42f, 64, [](Scene &S, Mats &m, int k) { sat(S, m, k); }}); A({"proof", 6, 124, 128, 62, 62, .42f, 64, [](Scene &S, Mats &m, int k) { proof(S, m, k); }});
  A({"crack", 2, 112, 76, 56, 40, .42f, 49, [](Scene &S, Mats &m, int k) { crack(S, m, k); }, 2, Look{.34f, 1.18f, .3f, 1.06f, 0}}); A({"wreck", 9, 116, 76, 58, 38, .42f, 49, [](Scene &S, Mats &m, int k) { wreck(S, m, k); }});
  A({"drum", 10, 52, 72, 26, 36, .55f, 64, [](Scene &S, Mats &m, int k) { S.scl(1.02f); drumArt(S, m, k); }, 2, dim}); A({"hand", 2, 40, 130, 20, 96, 0, 64, [](Scene &S, Mats &m, int k) { handArt(S, m, k); }, 2, dim}); A({"skiff", 4, 44, 48, 22, 24, .55f, 49, [](Scene &S, Mats &m, int k) { skiff(S, m, k); }, 2, dim});
}
