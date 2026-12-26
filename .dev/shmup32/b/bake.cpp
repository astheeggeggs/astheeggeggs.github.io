// bake <out folder> <spp scale> <name,name|all> : renders the sprites of the models to <name>-<frame>.png and a list <name>.txt (frames w h ax ay)
#include "kit.h"
#include <chrono>
std::vector<Sprite> SPRITES;
#include "models.h"
#include "night.h"
int main(int c, char **v) {
  std::string out = c > 1 ? v[1] : ".", which = c > 3 ? v[3] : "all"; int only = -1; { size_t at = which.find('@'); if (at != std::string::npos) { only = atoi(which.c_str() + at + 1); which = which.substr(0, at); } } F q = c > 2 ? atof(v[2]) : 1; F zoom = c > 4 ? atof(v[4]) : 1; models(); nightCast();
  for (Sprite &s : SPRITES) {
    if (which != "all") { bool ok = false; size_t a = 0; while (a <= which.size()) { size_t b = which.find(',', a); if (b == std::string::npos) b = which.size(); std::string w = which.substr(a, b - a); if (w == s.name || (w.size() && w.back() == '*' && s.name.compare(0, w.size() - 1, w, 0, w.size() - 1) == 0)) ok = true; a = b + 1; } if (!ok) continue; }
    auto t0 = std::chrono::steady_clock::now(); FILE *f = fopen((out + "/" + s.name + ".txt").c_str(), "w"); fprintf(f, "%d %d %d %g %g\n", s.frames, s.w, s.h, s.ax, s.ay); fclose(f);
    for (int k = 0; k < s.frames; k++) { if (only >= 0 && k != only) continue; Scene S; S.env = studio; Mats m = mats(S); S.keyC = V(3.6f, 3.1f, 2.5f); if (s.lit) s.lit(S); s.f(S, m, k); S.build(); Cam cam; cam.tilt = s.tilt; cam.k = s.k * zoom; cam.w = (int)(s.w * zoom); cam.h = (int)(s.h * zoom); cam.cx = s.ax * zoom; cam.cy = s.ay * zoom;
      Img im = render(S, cam, std::max(1, (int)(s.spp * q)), 3, 1 + k); png(out + "/" + s.name + "-" + std::to_string(k) + ".png", cam.w, cam.h, finish(im, s.look)); }
    printf("%s: %d frames of %d x %d, %.1f s\n", s.name.c_str(), s.frames, s.w, s.h, std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count()); fflush(stdout);
  }
}
