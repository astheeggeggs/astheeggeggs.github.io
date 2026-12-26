/* A tiny skin for ?shmup32=a|b, to show the interface of HOOK.md at work (shots.mjs example, hook-test.mjs). Not a look: discs and lines. ES5. */
(function () {
  'use strict';
  window.Shmup32 = function (v) {
    var S = 2, COL = ['#ff7ab8', '#7ac0ff'], PN = 200, p = [], pi = 0, i;                 // S: field pixels a game unit; p: sparks of its own, a fixed pool
    for (i = 0; i < PN; i++) p.push({ life: 0, x: 0, y: 0, vx: 0, vy: 0 });
    function disc(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
    function burst(x, y, n, sp) { for (var k = 0, a, o; k < n; k++) { a = v.rnd(0, 6.2832); o = p[pi]; pi = (pi + 1) % PN; o.life = v.rnd(0.3, 0.7); o.x = x; o.y = y; o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp; } }
    return {
      scale: S,                                                                          // the field canvas is 720 x 960
      tick: function (v) {                                                               // once a paint, before the layers: events, own particles
        var k, e, o;
        for (k = 0; k < v.nEvents; k++) { e = v.events[k]; if (v.t - e.t > 0.5) continue; if (e.type === 'boom') burst(e.x, e.y, 6 + e.a * 8, 40 + e.a * 40); else if (e.type === 'hit') burst(e.x, e.y, 2, 60); }
        for (k = 0; k < PN; k++) { o = p[k]; if (o.life > 0) { o.life -= v.dt; o.x += o.vx * v.dt; o.y += o.vy * v.dt; } }
      },
      world: function (c, v) {                                                           // the field: every pixel of it, every frame
        var k, e, b = v.bullets, m = v.medals, s = v.shots, P = v.P, y;
        if (v.G.stage > 1) return false;                                                 // beyond stage 1: today's drawing
        c.scale(S, S); c.fillStyle = '#16323a'; c.fillRect(0, 0, v.W, v.H);
        c.fillStyle = '#1d4049'; for (y = (v.G.scroll * 4) % 48 - 48; y < v.H; y += 48) c.fillRect(0, y, v.W, 24);
        for (k = 0; k < v.enemies.length; k++) { e = v.enemies[k]; if (!e.on) continue; c.fillStyle = e.flash > 0 ? '#ffffff' : e.boss ? '#8a93a8' : '#d8b25a'; c.fillRect(e.x - e.hw, e.y - e.hh, e.hw * 2, e.hh * 2); }
        for (k = 0; k < v.pickups.length; k++) if (v.pickups[k].on) disc(c, v.pickups[k].x, v.pickups[k].y, 9, '#ffffff');
        for (k = 0; k < m.n; k++) if (m.on[k]) disc(c, m.x[k], m.y[k], 3, '#fcd34d');
        for (k = 0; k < s.n; k++) if (s.on[k]) { c.fillStyle = v.weapons[s.kind[k]].col; c.fillRect(s.x[k] - 1, s.y[k] - 6, 2, 12); }
        if (P.dead <= 0) {
          if (P.laser) { c.fillStyle = v.weapons[v.G.weapon].col; y = Math.max(0, P.top); if (v.G.weapon !== 1) c.fillRect(P.x - 4, y, 8, P.y - 12 - y); else for (k = 0; k < v.locks.n; k++) { e = v.enemies[v.locks.i[k]]; c.strokeStyle = '#7ac0ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(P.x, P.y - 12); c.lineTo(e.x, e.y); c.stroke(); } }
          c.fillStyle = P.inv > 0 ? '#9aa3b8' : '#ffffff'; c.beginPath(); c.moveTo(P.x, P.y - 14); c.lineTo(P.x + 9 - P.bank * 3, P.y + 12); c.lineTo(P.x - 9 - P.bank * 3, P.y + 12); c.fill();
        }
        for (k = 0; k < PN; k++) if (p[k].life > 0) { c.fillStyle = '#fb923c'; c.fillRect(p[k].x - 1, p[k].y - 1, 2, 2); }
        if (P.bombT > 0) { c.globalAlpha = Math.min(1, P.bombT) * 0.6; disc(c, v.W / 2, v.H * 0.42, 150 * Math.min(1, (1.9 - P.bombT) * 2), '#fb923c'); c.globalAlpha = 1; }
        for (k = 0; k < b.n; k++) if (b.on[k]) { y = b.type[k]; disc(c, b.x[k], b.y[k], y === 2 || y === 3 ? 7 : 4, '#1a0a22'); disc(c, b.x[k], b.y[k], y === 2 || y === 3 ? 6 : 3, COL[y % 2]); disc(c, b.x[k], b.y[k], 1.5, '#ffffff'); }
      }
      /* over, panels, narrow, flash are absent: drawn as today */
    };
  };
})();
