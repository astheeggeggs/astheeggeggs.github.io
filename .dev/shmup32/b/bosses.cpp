// bosses <out folder> <spp scale> <name,name*|all>[@frame] [zoom]: renders the two last bosses (bosses.h). Three threads unless RT says otherwise
#include "bosses.h"
#include <chrono>
std::vector<Sprite> SPRITES;
int main(int c, char **v) {
  setenv("RT", "3", 0); std::string out = c > 1 ? v[1] : ".", which = c > 3 ? v[3] : "all"; int only = -1; size_t at = which.find('@'); if (at != std::string::npos) { only = atoi(which.c_str() + at + 1); which = which.substr(0, at); } F q = c > 2 ? atof(v[2]) : 1, zoom = c > 4 ? atof(v[4]) : 1; bo::sprites();
  for (Sprite &s : SPRITES) {
    bool ok = which == "all"; size_t a = 0; while (a <= which.size()) { size_t b = which.find(',', a); if (b == std::string::npos) b = which.size(); std::string w = which.substr(a, b - a); if (w == s.name || (w.size() && w.back() == '*' && !s.name.compare(0, w.size() - 1, w, 0, w.size() - 1))) ok = true; a = b + 1; } if (!ok) continue;
    auto t0 = std::chrono::steady_clock::now(); FILE *f = fopen((out + "/" + s.name + ".txt").c_str(), "w"); if (!f) { perror(out.c_str()); return 1; } fprintf(f, "%d %d %d %g %g\n", s.frames, s.w, s.h, s.ax, s.ay); fclose(f);
    for (int k = 0; k < s.frames; k++) { if (only >= 0 && k != only) continue; Scene S; S.env = studio; Mats m = mats(S); S.keyC = V(3.6f, 3.1f, 2.5f); if (s.lit) s.lit(S); s.f(S, m, k); S.build(); Cam cam; cam.tilt = s.tilt; cam.k = s.k * zoom; cam.w = (int)(s.w * zoom); cam.h = (int)(s.h * zoom); cam.cx = s.ax * zoom; cam.cy = s.ay * zoom;
      Img im = render(S, cam, std::max(1, (int)(s.spp * q)), 3, 1 + k); png(out + "/" + s.name + "-" + std::to_string(k) + ".png", cam.w, cam.h, finish(im, s.look)); }
    printf("%s: %d x %d x %d, %.1f s\n", s.name.c_str(), only >= 0 ? 1 : s.frames, s.w, s.h, std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count()); fflush(stdout);
  }
}
