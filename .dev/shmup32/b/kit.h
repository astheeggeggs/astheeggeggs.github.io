// What the models share: the metals and enamels, the studio they are lit in, letters of our own, and the list of sprites.
#pragma once
#include "rt.h"
inline Mat metal(V c, F rough, int pat = P_NONE, F s = 4, F wear = 0) { Mat m; m.col = c; m.metal = 1; m.rough = rough; m.pat = pat; m.s = s; m.wear = wear; m.dirt = .3f; return m; }
inline Mat paint(V c, F rough = .45f, F coat = 0, int pat = P_NONE, F s = 4, F wear = 0) { Mat m; m.col = c; m.rough = rough; m.coat = coat; m.pat = pat; m.s = s; m.wear = wear; m.dirt = .22f; return m; }
inline Mat glow(V c, F k) { Mat m; m.col = V(.02f); m.emit = c * k; m.rough = .2f; m.coat = 1; m.dirt = 0; return m; }
inline Mat glass(V c, F k = 0) { Mat m; m.col = c; m.rough = .05f; m.coat = 1; m.emit = c * k; m.dirt = 0; return m; }
struct Mats { int gold, goldD, chrome, steel, gun, dark, white, red, blue, green, amber, black, paper, copper, brass, rubber, skin, hair, suit, shirt, glassC, glassD, glowB, glowR, glowO, glowG, glowW, navy, hazard, wood, card, cream; };
inline Mats mats(Scene &s) {
  Mats m; m.gold = s.mat(metal(V(1.f, .62f, .2f), .2f)); m.goldD = s.mat(metal(V(.8f, .44f, .14f), .34f, P_NONE, 4, .25f)); m.chrome = s.mat(metal(V(.86f, .9f, .96f), .13f)); m.steel = s.mat(metal(V(.5f, .56f, .66f), .3f, P_PLATE, 9, .3f)); m.gun = s.mat(metal(V(.2f, .23f, .3f), .36f, P_PLATE, 11, .3f)); m.dark = s.mat(metal(V(.08f, .09f, .13f), .42f, P_NONE, 4, .25f));
  m.white = s.mat(paint(V(.8f, .82f, .86f), .35f, .8f, P_PLATE, 11)); m.red = s.mat(paint(V(.78f, .035f, .03f), .3f, 1)); m.blue = s.mat(paint(V(.03f, .12f, .55f), .3f, 1)); m.green = s.mat(paint(V(.01f, .4f, .2f), .3f, 1)); m.amber = s.mat(paint(V(.95f, .5f, .03f), .35f, 1)); m.black = s.mat(paint(V(.015f, .016f, .025f), .3f, 1));
  Mat pp = paint(V(.86f, .82f, .7f), .8f, 0, P_PAPER, 2.1f); pp.c2 = V(.16f, .15f, .2f); pp.dirt = .12f; m.paper = s.mat(pp); m.copper = s.mat(metal(V(.9f, .36f, .17f), .3f, P_NONE, 4, .2f)); m.brass = s.mat(metal(V(.72f, .5f, .2f), .3f, P_BRUSH, 4, .2f)); m.rubber = s.mat(paint(V(.03f), .7f));
  m.skin = s.mat(paint(V(.86f, .5f, .3f), .6f)); m.hair = s.mat(paint(V(.95f, .62f, .14f), .5f, .3f, P_CLOTH, 2.2f)); m.suit = s.mat(paint(V(.17f, .19f, .25f), .7f, 0, P_CLOTH, 2)); m.shirt = s.mat(paint(V(.8f), .6f));
  m.glassC = s.mat(glass(V(.02f, .1f, .18f), 1)); m.glassD = s.mat(glass(V(.015f, .02f, .04f))); m.glowB = s.mat(glow(V(.25f, .75f, 2.f), 3)); m.glowR = s.mat(glow(V(2.f, .16f, .1f), 3)); m.glowO = s.mat(glow(V(2.f, .7f, .12f), 3)); m.glowG = s.mat(glow(V(.15f, 1.8f, .6f), 3)); m.glowW = s.mat(glow(V(1.6f, 1.5f, 1.3f), 3));
  m.navy = s.mat(paint(V(.035f, .06f, .2f), .35f, .8f, P_PLATE, 11)); Mat hz = paint(V(.9f, .5f, .03f), .5f, .3f, P_HAZARD, 3); hz.c2 = V(.03f); m.hazard = s.mat(hz); m.wood = s.mat(paint(V(.36f, .16f, .06f), .45f, .5f, P_WOOD, 5)); m.card = s.mat(paint(V(.55f, .34f, .16f), .8f, 0, P_CARD, 3, .2f)); m.cream = s.mat(paint(V(.84f, .74f, .5f), .35f, .8f)); return m;
}
/* the studio: a cold sky, a warm window high on the left, a thin cold strip on the right, a violet floor */
inline V studio(V d) {
  F t = d.z * .5f + .5f; V c = mix(V(.1f, .06f, .2f), V(.16f, .26f, .62f), smooth(.25f, .75f, t)); c += V(.5f, .5f, .7f) * smooth(.55f, 1, t) * .7f; c += V(.9f, .42f, .2f) * expf(-20 * d.z * d.z) * smooth(-.2f, .9f, -d.x) * .8f;
  V w = norm(V(-.55f, .5f, .7f)); F k = dot(d, w); c += V(3.2f, 2.7f, 2.f) * smooth(.86f, .93f, k); V q = norm(V(.75f, .1f, .55f)); F e = fabsf(dot(d, norm(cross(q, V(0, 1, .15f))))); c += V(.7f, 1.1f, 2.2f) * (dot(d, q) > .5f ? smooth(.16f, .08f, e) : 0); return c;
}
/* letters of our own: slab-serifed, from bars and rings on a -1..1 field. b: x0 y0 x1 y1 width; a: cx cy r from to width (degrees) */
struct Stroke { char k; F a, b, c, d, e, f; };
inline Glyph draw(const std::vector<Stroke> &v) {
  Glyph g; for (int j = 0; j < Glyph::N; j++) for (int i = 0; i < Glyph::N; i++) { F x = (i + .5f) / Glyph::N * 2 - 1, y = (j + .5f) / Glyph::N * 2 - 1, d = 9;
    for (const Stroke &s : v) { F q; if (s.k == 'b') { F bx = s.c - s.a, by = s.d - s.b, L = sqrtf(bx * bx + by * by), ux = bx / L, uy = by / L, px = x - (s.a + s.c) / 2, py = y - (s.b + s.d) / 2, u = fabsf(px * ux + py * uy) - L / 2, w = fabsf(-px * uy + py * ux) - s.e / 2; q = std::min(std::max(u, w), 0.f) + sqrtf(std::max(u, 0.f) * std::max(u, 0.f) + std::max(w, 0.f) * std::max(w, 0.f)); }
      else { F px = x - s.a, py = y - s.b, an = atan2f(py, px) * 180 / PI, lo = s.d, hi = s.e; while (an < lo) an += 360; if (an > hi) { F c = (lo + hi) / 2 + 180; an = an > c ? lo : hi; } an *= PI / 180; F qx = cosf(an) * s.c, qy = sinf(an) * s.c; q = sqrtf((px - qx) * (px - qx) + (py - qy) * (py - qy)) - s.f / 2; }
      d = std::min(d, q); } g.d[j][i] = d; } return g; }
inline const Glyph *letter(char c) {
  static std::map<char, Glyph> C; auto it = C.find(c); if (it != C.end()) return &it->second; std::vector<Stroke> v; auto b = [&](F x0, F y0, F x1, F y1, F w = .3f) { v.push_back({'b', x0, y0, x1, y1, w, 0}); }; auto a = [&](F x, F y, F r, F f, F t, F w = .3f) { v.push_back({'a', x, y, r, f, t, w}); }; const F s = .15f, T = .82f;
  switch (c) {
    case 'A': b(-.5f, -T, 0, T, .2f); b(.5f, -T, 0, T, .34f); b(-.34f, -.25f, .34f, -.25f, s); b(-.75f, -T, -.25f, -T, s); b(.2f, -T, .8f, -T, s); break;
    case 'B': b(-.4f, -T, -.4f, T); b(-.7f, T, .2f, T, s); b(-.7f, -T, .25f, -T, s); b(-.4f, .04f, .2f, .04f, s); a(.18f, .43f, .39f, -90, 90, .26f); a(.22f, -.39f, .43f, -90, 90, .28f); break;
    case 'E': b(-.4f, -T, -.4f, T); b(-.7f, T, .6f, T, s); b(-.7f, -T, .65f, -T, s); b(-.4f, .03f, .3f, .03f, s); b(.55f, T, .55f, .4f, s); b(.6f, -T, .6f, -.38f, s); b(.3f, .25f, .3f, -.2f, .13f); break;
    case 'H': b(-.45f, -T, -.45f, T); b(.45f, -T, .45f, T); b(-.45f, 0, .45f, 0, s); b(-.75f, T, -.15f, T, s); b(-.75f, -T, -.15f, -T, s); b(.15f, T, .75f, T, s); b(.15f, -T, .75f, -T, s); break;
    case 'K': b(-.45f, -T, -.45f, T); b(-.4f, -.1f, .5f, T, .18f); b(-.1f, .15f, .5f, -T, .32f); b(-.75f, T, -.15f, T, s); b(-.75f, -T, -.15f, -T, s); b(.25f, T, .75f, T, s); b(.2f, -T, .8f, -T, s); break;
    case 'M': b(-.62f, -T, -.62f, T, .2f); b(.62f, -T, .62f, T, .32f); b(-.6f, T, 0, -.5f, .3f); b(.6f, T, 0, -.5f, .16f); b(-.85f, T, -.4f, T, s); b(.4f, T, .88f, T, s); b(-.85f, -T, -.4f, -T, s); b(.35f, -T, .9f, -T, s); break;
    case 'N': b(-.5f, -T, -.5f, T, .2f); b(.5f, -T, .5f, T, .2f); b(-.5f, T, .5f, -T, .32f); b(-.8f, T, -.35f, T, s); b(-.8f, -T, -.2f, -T, s); b(.2f, T, .8f, T, s); break;
    case 'O': a(0, 0, .62f, 0, 359.9f, .34f); break; case 'S': a(0, .38f, .42f, 20, 270, .27f); a(0, -.4f, .43f, -160, 90, .27f); b(.5f, .75f, .5f, .3f, s); b(-.5f, -.78f, -.5f, -.32f, s); break;
    case 'R': b(-.42f, -T, -.42f, T); b(-.7f, T, .15f, T, s); b(-.72f, -T, -.12f, -T, s); b(-.4f, .02f, .15f, .02f, s); a(.13f, .42f, .4f, -90, 90, .28f); b(.05f, 0, .55f, -T, .3f); b(.35f, -T, .8f, -T, s); break;
    case 'T': b(0, -T, 0, T, .32f); b(-.65f, T, .65f, T, s); b(-.62f, T, -.62f, .42f, s); b(.62f, T, .62f, .42f, s); b(-.32f, -T, .32f, -T, s); break;
    case 'g': a(-.02f, .35f, .34f, 0, 359.9f, .24f); a(0, -.45f, .4f, 0, 359.9f, .2f); b(-.2f, 0, -.25f, -.15f, .2f); b(.3f, .6f, .6f, .72f, .18f); break;
    case 'e': a(0, 0, .55f, 0, 320, .28f); b(-.5f, .04f, .6f, .04f, .16f); break; case 'a': a(-.05f, -.3f, .36f, 0, 359.9f, .24f); b(.36f, -.75f, .36f, .3f, .28f); a(0, .3f, .36f, 0, 160, .24f); b(.3f, -.72f, .65f, -.72f, s); break;
    case '&': a(-.05f, .45f, .3f, -40, 220, .22f); a(-.12f, -.38f, .42f, 90, 330, .28f); b(-.32f, .3f, .65f, -T, .27f); b(.55f, .1f, .2f, -.5f, .17f); b(.3f, .12f, .75f, .12f, s); break;
    case '?': a(0, .36f, .42f, -60, 175, .3f); b(.16f, .02f, 0, -.28f, .28f); break;
    case '!': b(0, T, 0, -.3f, .32f); a(0, -.7f, .06f, 0, 359, .28f); break; case '.': a(0, 0, .15f, 0, 359.9f, .5f); break;
    case 'P': b(-.38f, -T, -.38f, T); b(-.7f, T, .2f, T, s); b(-.7f, -T, -.05f, -T, s); b(-.38f, -.08f, .2f, -.08f, s); a(.18f, .37f, .44f, -90, 90, .28f); break;   
    case 'q': b(.2f, T, .2f, -T, .2f); b(.52f, T, .52f, -T, .2f); a(-.08f, .36f, .3f, 90, 270, .45f); b(-.1f, .74f, .75f, .74f, s); break;                                      // a pilcrow
    case '/': a(0, .36f, .42f, -60, 175, .11f); b(.16f, .02f, 0, -.24f, .1f); break;                                                                                            // the tube inside the question mark
    case 'G': a(0, 0, .6f, 45, 330, .32f); b(.52f, -.05f, .52f, -.62f, .28f); b(.2f, -.05f, .75f, -.05f, s); b(.5f, .75f, .5f, .32f, s); break; case 'U': b(-.5f, T, -.5f, -.2f); b(.5f, T, .5f, -.2f, .2f); a(0, -.25f, .5f, 180, 360, .28f); b(-.8f, T, -.2f, T, s); b(.25f, T, .75f, T, s); break;
    case '1': b(.05f, T, .05f, -T, .34f); b(-.3f, .5f, .05f, T, .2f); b(-.35f, -T, .45f, -T, s); break; case '"': for (int k = 0; k < 2; k++) { F x = k ? .38f : -.38f; a(x, .12f, .1f, 0, 359, .34f); b(x + .14f, .1f, x - .12f, -.5f, .16f); } break; case 'C': a(0, 0, .6f, 45, 315, .32f); b(.5f, .75f, .5f, .32f, s); break;
    default: b(-.3f, -.8f, -.3f, .8f); b(.3f, -.8f, .3f, .8f); }
  C[c] = draw(v); return &C[c];
}
struct Sprite { std::string name; int frames, w, h; F ax, ay, tilt; int spp; std::function<void(Scene &, Mats &, int)> f; F k = 2; Look look; std::function<void(Scene &)> lit; };
extern std::vector<Sprite> SPRITES;
struct Reg { Reg(Sprite s) { SPRITES.push_back(s); } };
