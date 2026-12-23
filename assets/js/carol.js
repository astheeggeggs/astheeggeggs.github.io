/* carol.js - Santa's music (santa.js): "Shchedryk", the Ukrainian New Year song in Mykola Leontovych's setting (first sung in
   1916; he died in 1921, so the tune is in the public domain), as speed metal in three-four. Plugs into riff.js through
   Riff.addStyle / Riff.kit, like riff2.js, and touches nothing in either; without them this file does nothing.
     Riff.play('carol')    G minor, 186 crotchets a minute: the first loop
     Riff.play('carol2')   A minor, 204, double kicks: the second
   What is Leontovych's: the four-note bell figure (B flat, A, B flat, G) that never stops, its answer a third higher, the
   bass walking down G F E flat D under it, and the scale climbing out of the low D. The guitars, drums, choir chords and the
   counter-tune (TOP) are ours. The 1936 English words are still in copyright and nothing of them is here, or needed.
   Composed once from the tables below, 60 bars: 4 of bells alone, then a 56-bar loop. A track played again on the same page
   (a retry) skips the bells and comes back at the next section after the one it was stopped in. */
(function () {
  'use strict';
  var R = window.Riff;
  if (!R || typeof R.addStyle !== 'function' || typeof R.kit !== 'function') return;

  /* ---------------------------------------------------------------- the piece. A bar is twelve semiquavers */
  var BAR = 12;
  var FIG = [[0, 70, 4], [4, 69, 2], [6, 70, 2], [8, 67, 4]];                 // the figure: step, note, length
  var ANS = [[0, 74, 4], [4, 72, 2], [6, 74, 2], [8, 70, 4]];                 // the same a third up
  var RUN = [[0, 62, 2], [2, 64, 2], [4, 66, 2], [6, 67, 2], [8, 69, 2], [10, 70, 2]], RUN2 = [[0, 72, 2], [2, 70, 2], [4, 69, 2], [6, 67, 2], [8, 66, 2], [10, 69, 2]];   // out of the low D, and round
  var DOWN = [43, 41, 39, 38], DOWN8 = [43, 43, 41, 41, 39, 39, 38, 38], TURN = [43, 41, 39, 38, 36, 39, 38, 38];
  var CH = { 43: [55, 58, 62], 41: [53, 57, 60], 39: [55, 58, 63], 38: [54, 57, 62], 36: [55, 60, 63] };   // Gm F E flat D Cm, close in the middle
  var TOP = [[0, 0, 79, 12], [1, 0, 77, 8], [1, 8, 75, 4], [2, 0, 74, 12], [3, 0, 74, 4], [3, 4, 75, 4], [3, 8, 74, 4], [4, 0, 79, 12], [5, 0, 82, 8], [5, 8, 81, 4], [6, 0, 79, 8], [6, 8, 78, 4], [7, 0, 74, 12]];   // ours: bar, step, note, length
  // bars; root: the bass, a bar each (repeats); fig: which figures ring; dr: drums; gt: guitars; the rest are switches
  var FORM = [
    { bars: 4, root: [0], fig: 'F', dr: '', bells: 1 },
    { bars: 8, root: DOWN, fig: 'F', dr: 'march', gt: 'long', bells: 1, crash: 1 },
    { bars: 8, root: DOWN, fig: 'F', dr: 'gallop', gt: 'chug', saw: 1, crash: 1 },
    { bars: 8, root: DOWN8, fig: 'A', dr: 'gallop', gt: 'chug', saw: 1, choir: 1, crash: 1 },
    { bars: 8, root: TURN, fig: 'FR', dr: 'gallop', gt: 'chug', saw: 1, crash: 1 },
    { bars: 8, root: DOWN8, fig: 'F', dr: 'hush', choir: 1, toll: 1, soft: 1, rise: 1 },
    { bars: 8, root: DOWN, fig: 'F', dr: 'blast', gt: 'chug', saw: 1, top: 1, choir: 1, crash: 1, toll: 1 },
    { bars: 8, root: TURN, fig: 'AR', dr: 'blast', gt: 'chug', saw: 1, top: 1, choir: 1, crash: 1, last: 1 }
  ];
  function compose(shift, hard) {
    var steps = [], entries = [], intro = FORM[0].bars * BAR;
    FORM.forEach(function (F, si) {
      if (F.crash) entries.push(steps.length - intro);
      for (var b = 0; b < F.bars; b++) for (var i = 0; i < BAR; i++) {
        var s = {}, root = F.root[b % F.root.length], fill = b === F.bars - 1 && F.dr && si > 0, run = F.fig.length > 1 && b % 8 > 5, line = run ? (b % 2 ? RUN2 : RUN) : F.fig.charAt(0) === 'A' && b % 8 < 4 ? ANS : FIG;
        line.forEach(function (n) { if (n[0] === i) s.fig = { n: n[1] + shift, len: n[2], acc: i === 0 }; });
        s.soft = !!F.soft; s.saw = !!F.saw; if (F.bells || F.dr === 'march' || F.dr === 'hush') s.jing = i % 4 === 0 ? 0.9 : i % 2 === 0 ? 0.55 : 0; else if (i % 4 === 0) s.jing = 0.7;
        if (root) {
          if (i === 0) s.bass = { n: root + shift, len: F.dr === 'hush' || F.gt === 'long' ? 12 : 3 }; else if (F.gt === 'chug' && (i === 4 || i === 6 || i === 8 || i === 10)) s.bass = { n: root + shift, len: 2 };
          if (F.gt === 'long' && i === 0) s.gt = { n: root + shift, open: 11 };
          if (F.gt === 'chug') { if (i === 0) s.gt = { n: root + shift, open: 3 }; else if (i === 4 || i === 6 || i === 7 || i === 8 || i === 10 || i === 11 || (hard && i === 3)) s.gt = { n: root + shift }; }
          if (F.choir && i === 0 && (b % 2 === 0 || F.root !== DOWN8)) s.choir = { notes: (root === 38 && !run ? [55, 58, 62] : CH[root]).map(function (n) { return n + shift; }), len: F.root === DOWN8 ? 24 : 12, v: F.soft ? 1 : 0.8 };
          if (F.toll && i === 0 && b % 2 === 0) s.toll = root + shift + (F.soft ? 24 : 12);
        } else if (i === 0 && b % 2 === 0) s.toll = 67 + shift;
        if (F.top) TOP.forEach(function (n) { if (n[0] === b % 8 && n[1] === i) s.top = { n: (n[2] === 78 && root === 39 ? 75 : n[2]) + shift, len: n[3] }; });
        if (F.crash && b === 0 && i === 0) s.crash = 1; if (F.rise && b === 4 && i === 0) s.rise = 4 * BAR;
        if (F.dr === 'march') { if (i === 0) s.kk = 1; if (i === 4 || i === 8) s.sn = 0.55; if (i === 10 && b % 2) s.sn = 0.4; }
        else if (F.dr === 'gallop') { if (i === 0 || i === 6 || i === 7 || (hard && i % 2 === 0)) s.kk = i ? 0.75 : 1; if (i === 4 || i === 8) s.sn = i === 8 ? 0.95 : 0.75; if (i % 2 === 0) s.ht = i % 4 === 0 ? 0.6 : 0.38; }
        else if (F.dr === 'blast') { s.kk = i === 0 ? 1 : i % 2 === 0 || hard ? 0.62 : 0; if (i === 4 || i === 10) s.sn = 0.95; if (i % 2 === 0) s.ht = 0.5; }
        else if (F.dr === 'hush') { if (i === 0) s.tp = root + shift + 12; if (b > 5 && i % 2 === 0) s.sn = 0.25 + (b - 6) * 0.3 + i * 0.02; }
        if (fill && F.dr !== 'hush' && i >= 4) { s.sn = i % 2 === 0 || i > 8 ? 0.6 + i * 0.03 : 0; s.kk = i === 4 ? 1 : 0; s.ht = 0; }
        steps.push(s);
      }
    });
    return { steps: steps, intro: intro, loop: steps.length - intro, entries: entries };
  }

  /* ---------------------------------------------------------------- our own voices: the bells that carry the tune, the saw that doubles them, a bass, jingles */
  var K = null, AC = null, OUT = new WeakMap(), D = null;
  // levels, set from solo renders against the whole (see .dev/HANDOVER.md, 23 Dec): the figure has to win
  var MIX = { bus: 1, ring: 2, saw: 2.3, top: 2.1, bass: 0.55, jing: 1, gt: 1, choir: 1, drums: 1, toll: 1 };
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function enter() {
    K = R.kit(); AC = K.AC; D = OUT.get(AC);
    if (!D) { D = AC.createGain(); D.gain.value = MIX.bus; D.connect(K.master); var e = AC.createDelay(1), fb = AC.createGain(), w = AC.createGain(); e.delayTime.value = 0.242; fb.gain.value = 0.3; w.gain.value = 0.22; D.wet = AC.createGain(); D.wet.connect(e); e.connect(fb); fb.connect(e); e.connect(w); w.connect(D); OUT.set(AC, D); }
  }
  function osc(type, fr, t, end, det) { var o = AC.createOscillator(); o.type = type; o.frequency.value = fr; o.detune.value = det || 0; o.start(t); o.stop(end); return o; }
  function ring(n, t, dur, v) {                                               // a struck bell, FM at 1 : 3.5, with the note itself an octave up under it so the pitch is plain
    var g = AC.createGain(), m = AC.createGain(), len = Math.max(0.5, dur * 1.6), c = osc('sine', f(n + 12), t, t + len), md = osc('sine', f(n + 12) * 3.5, t, t + len), tr = osc('triangle', f(n), t, t + len), tg = AC.createGain();
    m.gain.setValueAtTime(f(n + 12) * 2.2, t); m.gain.exponentialRampToValueAtTime(f(n) * 0.05, t + 0.22); md.connect(m); m.connect(c.frequency); tg.gain.value = 0.8; tr.connect(tg); tg.connect(g); c.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.17 * v * MIX.ring, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0006, t + len - 0.02); g.connect(D); g.connect(D.wet);
  }
  function saw(n, t, dur, v, slow) {                                          // the lead guitars: three saws through a filter that bites, held
    var g = AC.createGain(), lp = AC.createBiquadFilter(), end = t + dur + 0.08; lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(2400, t + Math.max(0.08, dur));
    var vib = osc('sine', 5.6, t, end), vg = AC.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(slow ? 14 : 0, t + 0.35); vib.connect(vg);
    [-9, 0, 10].forEach(function (d, i) { var o = osc(i === 1 ? 'square' : 'sawtooth', f(n), t, end, d); vg.connect(o.detune); o.connect(lp); }); lp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * v, t + 0.008); g.gain.setValueAtTime(0.05 * v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0005, end); g.connect(D); if (slow) g.connect(D.wet);
  }
  function low(n, t, dur) { var g = AC.createGain(), lp = AC.createBiquadFilter(), end = t + dur + 0.05; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + Math.min(0.3, dur)); osc('sawtooth', f(n), t, end).connect(lp); osc('sine', f(n), t, end).connect(lp); lp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * MIX.bass, t + 0.006); g.gain.setValueAtTime(0.2 * MIX.bass, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0008, end); g.connect(D); }
  function jingle(t, v) { var s = AC.createBufferSource(), hp = AC.createBiquadFilter(), bp = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = K.noise(); hp.type = 'highpass'; hp.frequency.value = 6500; bp.type = 'peaking'; bp.frequency.value = 8200; bp.Q.value = 6; bp.gain.value = 14; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * v * MIX.jing, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.13); s.connect(hp); hp.connect(bp); bp.connect(g); g.connect(D); s.start(t); s.stop(t + 0.16); }

  var ONLY = null;                                                            // test hook: Riff.carolSolo('ring') renders one part
  function on(p) { return !ONLY || ONLY === p || (ONLY === 'rest' && p !== 'ring' && p !== 'saw' && p !== 'top'); }
  function play(s, t, q) {
    if (s.fig && on('ring')) ring(s.fig.n, t, s.fig.len * q, s.fig.acc ? 1 : 0.86);
    if (s.fig && s.saw && on('saw')) saw(s.fig.n, t, s.fig.len * q * 0.9, MIX.saw);
    if (s.top && on('top')) saw(s.top.n, t, s.top.len * q * 0.96, MIX.top, true);
    if (s.bass && on('bass')) low(s.bass.n - 12 < 24 ? s.bass.n : s.bass.n - 12, t, s.bass.len * q * 0.95);
    if (s.gt && on('gt')) K.chug(s.gt.n, t, s.gt.open ? s.gt.open * q : q * 0.9, !s.gt.open, true);
    if (s.choir && on('choir')) s.choir.notes.forEach(function (n, k) { K.choir([n], t + k * 0.015, s.choir.len * q, s.choir.v * MIX.choir); });   // a singer at a time: riff.js staggers a chord's envelopes but not its oscillators, which pops
    if (s.toll && on('toll')) K.tubular(s.toll, t, 0.55 * MIX.toll);
    if (s.jing && on('jing')) jingle(t, s.jing);
    if (!on('drums')) return;
    var v = MIX.drums; if (s.kk) K.kick(t, s.kk * v); if (s.sn) K.snare(t, s.sn * v); if (s.ht) K.hat(t, false, s.ht * v); if (s.crash) K.crash(t, v); if (s.tp) K.timp(s.tp, t, 0.8 * v, false); if (s.rise) K.riser(t, s.rise * q, 0.7);
  }

  /* ---------------------------------------------------------------- scheduling: riff.js calls this every 100 ms (see "plug-ins" there) */
  var LAST = {};
  function drive(name, tr, bpm, S) {
    var q = 60 / bpm / 4, k, p;
    if (S.step === 0 && !S.offline && LAST[name] !== undefined) { p = LAST[name] < tr.intro ? -1 : (LAST[name] - tr.intro) % tr.loop; for (k = 0; k < tr.entries.length && tr.entries[k] <= p; k++) { } S.step = tr.intro + tr.entries[k < tr.entries.length ? k : 0]; }
    while (S.nextT < S.now - 0.05) { S.nextT += q; S.step++; }
    while (S.nextT < S.now + 0.3) { play(tr.steps[S.step < tr.intro ? S.step : tr.intro + (S.step - tr.intro) % tr.loop], S.nextT, q); S.nextT += q; S.step++; }
    if (!S.offline && S.step > 0) LAST[name] = S.step;
  }
  [['carol', 186, 0, false], ['carol2', 204, 2, true]].forEach(function (c) {
    var tr = null; function track() { return tr || (tr = compose(c[2], c[3])); }
    R.addStyle(c[0], { dreadful: false, schedule: function (S) { enter(); drive(c[0], track(), c[1], S); }, info: function () { var x = track(); return { bars: x.steps.length / BAR, bpm: c[1], loopBars: x.loop / BAR, loopSeconds: +(x.loop * 60 / c[1] / 4).toFixed(2), notes: x.steps.filter(function (s) { return s.fig; }).length }; } });
  });
  R.carolSolo = function (p) { ONLY = p || null; };
})();
