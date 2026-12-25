/* Page side of the New Year sound tests (sound.mjs, record.mjs). Two halves:
   __SL    in the running game: writes down every sound with its time: kit plays and what is done to their handles, the car's engine, fireworks, voices, blips, which tune plays
   __replay(key, log, secs, sel)   plays such a log on an OfflineAudioContext through the real kit, bus, engine and fireworks chain, so that no loaded laptop can drop a block. */
(function () {
  'use strict';
  /* ---- recorder. log entries: [seconds, what, ...] */
  var t0 = performance.now(), ID = 0, SL = window.__SL = { log: [], dead: {}, late: [] }, seen = {};
  function T() { return +((performance.now() - t0) / 1000).toFixed(3); }
  function L() { SL.log.push([T()].concat([].slice.call(arguments))); }
  function r3(x) { return typeof x === 'number' ? +x.toFixed(3) : x; }
  function P(p) { return p ? [r3(p.x), r3(p.y || 0), r3(p.z)] : null; }
  function ear(l) { if (!l) return null; if (l.matrixWorld) { var e = l.matrixWorld.elements; return [e[12], e[13], e[14], Math.atan2(-e[2], e[0])].map(r3); } var q = l.position || l; return [q.x, q.y || 0, q.z, l.yaw != null ? l.yaw : l.rotation ? l.rotation.y : 0].map(r3); }
  function thin(k, gap) { var t = T(); if (seen[k] !== undefined && t - seen[k] < gap) return false; seen[k] = t; return true; }
  SL.now = T;
  SL.wrapKit = function (F) {
    var k0 = F.kit; F.kit = function (ac) {
      var k = k0(ac); if (!k || !k.ac || k.__h || typeof ac.startRendering === 'function') return k; k.__h = 1; var p = k.play, s = k.stopAll;
      k.stopAll = function (f, g) { L('S', f, g); s(f, g); };
      k.play = function (n, o) {
        var r = F.stats().renders, z = performance.now(), h = p(n, o), id, c = {}, x; if (F.stats().renders > r) SL.late.push([n, +(performance.now() - z).toFixed(1)]); if (!h.ok) { SL.dead[n] = (SL.dead[n] || 0) + 1; return h; } id = ++ID; for (x in o || {}) if (x !== 'listener' && x !== 'pos') c[x] = r3(o[x]); L('p', id, n, c, P(o && o.pos), ear(o && o.listener));
        var st = h.stop, fa = h.fade, fe = h.feed, pl = h.place, pi = h.pitch;
        h.stop = function (f) { L('s', id, f); st(f); }; h.fade = function (a, b) { if (a <= 0 || thin('f' + id, 0.06)) L('f', id, r3(a), b); fa(a, b); }; h.feed = function () { if (thin('e' + id, 0.1)) L('e', id); fe(); };
        h.place = function (a, b) { if (thin('l' + id, 0.08)) L('l', id, P(a), ear(b)); pl(a, b); }; h.pitch = function (a, b) { if (thin('i' + id, 0.06)) L('i', id, r3(a), b); pi(a, b); }; return h;
      }; return k;
    };
  };
  SL.wrapE = function (E) { return { on: function (a) { L('E+', a); E.on(a); }, off: function () { L('E-'); E.off(); }, set: function (dt, v, thr, slow, loud) { if (E.up) L('E', r3(dt), r3(v), r3(thr), r3(slow), r3(loud)); return E.set(dt, v, thr, slow, loud); }, get rpm() { return E.rpm; }, get gear() { return E.gear; }, get up() { return E.up; } }; };
  SL.w = function (n, g, r, f, p, d) { L('w', n, r3(g), r3(r), Math.round(f), r3(p), r3(d)); };
  SL.v = function (w, f, v) { L('v', w, Math.round(f), v ? 1 : 0); }; SL.b = function (f, d) { L('b', f, d); }; SL.sting = function (n) { L('g', n); };
  SL.watch = function () { var was = '', m0 = '', at = -1; (function f() { requestAnimationFrame(f); try { var R = window.Riff, m = R && R.playing ? R.style : '-', q = window.__q, y = q && q.ny, d = y && y._ && y._().L && y._().L.S && y._().L.S.debug, md = !y ? '' : y.phase !== 'town' && d && y.phase === 'play' ? d.mode + (d.stage ? ':' + d.stage : '') : y.phase || 'town'; if (m !== was) { was = m; L('m', m); } if (md !== m0) { m0 = md; L('M', md); } if (q && T() - at > 1) { at = T(); L('d', r3(q.dread())); } } catch (e) {} })(); };

  /* ---- player */
  var store = {}, RATE = 44100;
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function lis(a) { return a ? { x: a[0], y: a[1], z: a[2], yaw: a[3] } : undefined; } function pos(a) { return a ? { x: a[0], y: a[1], z: a[2] } : undefined; }
  function keep(buf, key) { store[key] = [buf.getChannelData(0), buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0)]; return { n: buf.length, sr: buf.sampleRate }; }
  window.__get = function (key, c, s, n) { var a = store[key][c].slice(s, s + n), u = new Uint8Array(a.buffer), o = '', j; for (j = 0; j < u.length; j += 32768) o += String.fromCharCode.apply(null, u.subarray(j, j + 32768)); return btoa(o); };
  window.__chan = function (key) { return store[key]; };
  window.__drop = function (key) { delete store[key]; return 1; };
  window.__music = async function (key, style, secs, dread) { var f = Array.isArray(dread) ? function (t) { var i = Math.min(dread.length - 1, Math.floor(t)); return dread[i]; } : dread; return keep(await window.Riff.render(style, secs, { dread: f || 0 }), key); };
  // sel: { yes: 'regexp of names', no: 'regexp', engine, fw, voice: booleans, gain: x }
  window.__replay = async function (key, log, secs, sel) {
    var rnd = Math.random, off = new OfflineAudioContext(2, Math.ceil(secs * RATE), RATE), F = window.FPSFX, k = F.kit(off), H = {}, E = null, FB = null, BUF = {}, yes = sel.yes === undefined ? null : new RegExp(sel.yes), no = sel.no ? new RegExp(sel.no) : null, out = { plays: 0, lost: 0 }, G = sel.gain || 1, dest = off.destination;
    var mine = rng(sel.seed || 7), R0 = window.FPSFX.stats().renders; if (G !== 1) k.volume(G);
    if (sel.engine && window.NYSounds) E = window.NYSounds.__mk({ ac: off, bus: k.bus });
    function act(e) {
      var h; switch (e[1]) {
        case 'p': if (yes && !yes.test(e[3]) || no && no.test(e[3])) return; var o = Object.assign({}, e[4]); o.gate = 0; if (e[5]) { o.pos = pos(e[5]); o.listener = lis(e[6]); } h = k.play(e[3], o); if (h.ok) { out.plays++; H[e[2]] = h; } else out.lost++; return;
        case 's': if ((h = H[e[2]])) h.stop(e[3]); return; case 'f': if ((h = H[e[2]])) h.fade(e[3], e[4]); return; case 'e': if ((h = H[e[2]])) h.feed(); return;
        case 'l': if ((h = H[e[2]])) h.place(pos(e[3]), lis(e[4])); return; case 'i': if ((h = H[e[2]])) h.pitch(e[3], e[4]); return; case 'S': k.stopAll(e[2], e[3] === null ? undefined : e[3]); return;
        case 'E+': if (E) E.on(e[2]); return; case 'E-': if (E) E.off(); return; case 'E': if (E) E.set(e[2], e[3], e[4], e[5], e[6]); return;
        case 'w': if (!sel.fw) return; var N = window.__FWN, c, s, f, g, p; if (!FB) { FB = off.createGain(); c = off.createDynamicsCompressor(); c.threshold.value = -24; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.3; FB.connect(c); c.connect(dest); }
          if (!BUF[e[2]]) { BUF[e[2]] = off.createBuffer(1, N[e[2]].length, 32000); BUF[e[2]].copyToChannel(N[e[2]], 0); }
          s = off.createBufferSource(); f = off.createBiquadFilter(); g = off.createGain(); p = off.createStereoPanner(); s.buffer = BUF[e[2]]; s.playbackRate.value = e[4]; f.type = 'lowpass'; f.frequency.value = e[5]; g.gain.value = e[3] * (sel.fwGain || 1); p.pan.value = e[6]; s.connect(f); f.connect(g); g.connect(p); p.connect(FB); s.start(off.currentTime + e[7]); return;
        case 'v': if (!sel.voice) return; var t = off.currentTime, q = off.createOscillator(), a = off.createGain(), l = off.createBiquadFilter(); q.type = e[2]; q.frequency.setValueAtTime(e[3], t); q.frequency.exponentialRampToValueAtTime(e[3] * (e[4] ? 0.8 : 1.15), t + 0.07); l.type = 'lowpass'; l.frequency.value = 2200;
          a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(e[4] ? 0.38 : 0.22, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.11); q.connect(l); l.connect(a); a.connect(dest); q.start(); q.stop(t + 0.13); return;
      }
    }
    var Q = {}, ks, i, n; for (i = 0; i < log.length; i++) { if (!/^(p|s|f|e|l|i|S|E|E\+|E-|w|v)$/.test(log[i][1])) continue; n = Math.floor(Math.max(0, log[i][0]) * RATE / 1024); (Q[n] = Q[n] || []).push(log[i]); }
    ks = Object.keys(Q).map(Number).sort(function (a, b) { return a - b; }).filter(function (q) { return q * 1024 / RATE < secs - 0.05; });
    function step(j) { Math.random = mine; try { Q[ks[j]].forEach(act); } finally { Math.random = rnd; } if (j + 1 < ks.length) arm(j + 1); }
    function arm(j) { off.suspend(ks[j] * 1024 / RATE).then(function () { step(j); off.resume(); }); }
    if (ks.length) { if (ks[0] === 0) step(0); else arm(0); }
    var r = keep(await off.startRendering(), key); r.plays = out.plays; r.lost = out.lost; r.renders = window.FPSFX.stats().renders - R0; return r;
  };
})();
