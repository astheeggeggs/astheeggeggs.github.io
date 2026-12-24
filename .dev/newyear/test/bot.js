// scripted players: real KeyboardEvents on window, deterministic time. BOT.play({skill}) runs G.update in a loop.
window.BOT = (function () {
  var down = {};
  function key(code, on) { if (!!down[code] === on) return; down[code] = on; if (window.BOT && BOT.sink) return BOT.sink.push([code, on ? 1 : 0]); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: code, key: code, bubbles: true, cancelable: true })); }
  function tap(code) { if (window.BOT && BOT.sink) return BOT.sink.push([code, 2]); window.dispatchEvent(new KeyboardEvent('keydown', { code: code, bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: code, bubbles: true, cancelable: true })); down[code] = false; }
  function none() { Object.keys(down).forEach(function (k) { key(k, false); }); }
  function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function foot(G, o, st) {
    var d = G.debug, P = d.P, t = null, best = 1e9; if (o.stand) { var hx = -6 - P.x, hz = -9.2 - P.z, far = Math.hypot(hx, hz), n = null, nb = 99; d.RV.forEach(function (r) { var q = Math.hypot(r.x - P.x, r.z - P.z); if (r.mode === 'chase' && q < nb) { nb = q; n = r; } });
      if (o.fire && P.cool <= 0 && nb < o.fire) tap('KeyF');
      var w = turn(Math.atan2(hx, hz), d.CS.yaw + Math.PI), go = far > 2.2; key('KeyW', go && Math.abs(w) < 1.2); key('KeyS', go && Math.abs(w) > 1.95); key('KeyA', go && w > .4 && w < 2.7); key('KeyD', go && w < -.4 && w > -2.7);
      if (!o.fire && !go) { var j = Math.floor(d.T * 2) % 8; key('KeyA', j === 0); key('KeyD', j === 4); } var e = n && !go ? turn(Math.atan2(n.x - P.x, n.z - P.z), d.CS.yaw + Math.PI) : 0; key('KeyQ', e > .25); key('KeyE', e < -.25); return; } key('KeyQ', false); key('KeyE', false); if (d.stage === 'c') t = d.D; else d.reports.forEach(function (r, i) { if (r.got || (d.stage === 'a' && i > 1)) return; var q = Math.hypot(r.x - P.x, r.z - P.z) + (i === 4 && d.got < 4 ? 60 : 0); if (q < best) { best = q; t = r; } });
    if (!t) return none(); var want = Math.atan2(t.x - P.x, t.z - P.z), dist = Math.hypot(t.x - P.x, t.z - P.z);
    if (st.det > 0) { st.det--; want = st.deta; } else { st.px = st.px === undefined ? P.x : st.px * .97 + P.x * .03; st.pz = st.pz === undefined ? P.z : st.pz * .97 + P.z * .03; st.n = (st.n || 0) + 1; if (dist > 3.5 && st.n > 90 && Math.hypot(P.x - st.px, P.z - st.pz) < .5) { st.det = 28; st.deta = want + (st.flip = -(st.flip || 1)) * 1.6; st.n = 30; } }
    // whichever of the eight directions is nearest what he wants and clear
    var fwd = d.CS.yaw + Math.PI, bk = null, bs = 1e9; for (var i = 0; i < 8; i++) { var a = fwd - i * Math.PI / 4, c = Math.abs(turn(a, want)); for (var q = .6; q < 2; q += .6) if (q < dist && d.blocked(P.x + Math.sin(a) * q, P.z + Math.cos(a) * q, .4)) c += 3; if (c < bs) { bs = c; bk = i; } }
    if (o.clumsy && Math.random() < .02) st.daze = 20; if (st.daze > 0) { st.daze--; bk = Math.floor(st.daze / 7) * 3 % 8; }
    var stop = (d.stage === 'c' && dist < 2.7) || dist < .5; key('KeyW', !stop && (bk === 0 || bk === 1 || bk === 7)); key('KeyD', !stop && bk >= 1 && bk <= 3); key('KeyS', !stop && bk >= 3 && bk <= 5); key('KeyA', !stop && bk >= 5 && bk <= 7);
    if (d.stage === 'c' && dist < 3) tap('KeyF'); if (t.d && t.d.high && dist < 1.1 && !P.air && Math.random() < .1) tap('Space');
    if (o.fire) { var near = d.RV.some(function (r) { return r.mode === 'chase' && Math.hypot(r.x - P.x, r.z - P.z) < (o.fire); }); if (near && P.cool <= 0 && Math.random() < (o.clumsy ? .05 : .3)) tap('KeyF'); }
  }
  function drive(G, o) {
    var d = G.debug, D = d.D; if (o.wonly) { key('KeyA', false); key('KeyD', false); key('KeyS', false); key('KeyW', true); return; } var p = d.line(D.s + 5 + Math.max(0, D.vF) * .5), e = turn(Math.atan2(p.x - D.x, p.z - D.z), D.yaw), lim = o.clumsy ? .3 : .08; key('KeyW', !(D.vF > 13 && Math.abs(e) > .5)); key('KeyS', D.vF > 13 && Math.abs(e) > .5); key('KeyA', e > lim); key('KeyD', e < -lim);
  }
  var S = {}; function think(G, o) { var d = G.debug; if (d.mode === 'play') foot(G, o, S); else if (d.mode === 'drive') drive(G, o); else { none(); if (d.mode === 'dead' && d.modeT > 2.5 || d.mode === 'end' && d.modeT > 6) tap('KeyG'); } var s = BOT.sink; BOT.sink = []; return { k: s, m: d.mode + ':' + d.stage + ':' + d.got + ':' + d.D.lap, h: d.P.hearts, done: !!window.DONE }; }
  function play(G, o) {
    o = o || {}; var d = G.debug, t = 0, dt = o.dt || 1 / 30, st = {}, log = [], last = '', every = Math.max(1, Math.round((o.react || .1) / dt)), n = 0; while (t < (o.max || 400) && G.active) { var s = d.mode + ':' + d.stage + ':' + d.got; if (s !== last) { log.push(t.toFixed(1) + ' ' + s + ' h' + d.P.hearts); last = s; } if (o.until && o.until(d, t)) break; if (n++ % every === 0) { if (d.mode === 'intro' && o.skipIntro) tap('KeyG'); else if (d.mode === 'play') foot(G, o, st); else if (d.mode === 'drive') drive(G, o); else if (d.mode === 'dead' || d.mode === 'end') { none(); if (d.modeT > 2.5) tap('KeyG'); } else none(); } G.update(dt); t += dt; if (o.see) o.see(d, t); }
    none(); return { t: +t.toFixed(1), log: log, mode: d.mode, stage: d.stage, st: JSON.parse(JSON.stringify(d.st)), hearts: d.P.hearts };
  }
  return { think: think, play: play, key: key, tap: tap, none: none };
})();
