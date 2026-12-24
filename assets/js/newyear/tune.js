/* tune.js - the New Year's Day level's music (newyear.js, street.js): a sunset synthwave score, ours, that turns out to have been the
   counter-tune to "Auld Lang Syne" all along (traditional Scots tune, public domain; only the tune is used). Plugs into riff.js
   through Riff.addStyle / addStinger / kit, as carol.js does, and touches nothing there; without riff.js this file does nothing.
     Riff.play('newyear')          F major, 102: the street. 72 bars; the last 60 loop. The whole tune arrives at 1:53
     Riff.play('newyear2')         G major, 120: the drive, the whole tune from the second bar. Started just after 'newyear' it keeps its beat
     Riff.newyearDrive(true)       better still: changes up from 'newyear' on the next bar line with nothing cut off. Returns false if
                                   'newyear' is not playing (then use Riff.play('newyear2'), if the player wants music). false changes down
     Riff.newyearMuffle(0..1)      as if heard under water, for slow motion or a pause; 0 clears it (so does starting a track)
     Riff.stinger('nyaccepted' | 'nyrejected')   the paper is taken (3.3 s); the paper is not (2.6 s). Both work with the music off
   How it is made. THEME is ours, written over the harmony of the tune's verse so that the two fit. The order: the harmony alone; THEME
   over it; the tune glimpsed on a bell; the tune in the minor, disguised; THEME, answered by the tune in the brass; the build; then the
   lead sings the whole tune, verse and chorus, and THEME turns up above it as the descant. All notes below are in F; the drive is a tone up,
   which leaves us in G, where the town's own theme begins. */
(function () {
  'use strict';
  var R = window.Riff;
  if (!R || typeof R.addStyle !== 'function' || typeof R.addStinger !== 'function' || typeof R.kit !== 'function') return;

  /* ---------------------------------------------------------------- the notes: "step.note.length" in semiquavers, a string a bar */
  // Auld Lang Syne: verse and chorus. The pickup (the last crotchet of the bar before) belongs to the section before
  var VERSE = ['0.65.6 6.65.2 8.65.4 12.69.4', '0.67.6 6.65.2 8.67.4 12.69.4', '0.65.6 6.65.2 8.69.4 12.72.4', '0.74.12 12.74.4', '0.72.6 6.69.2 8.69.4 12.65.4', '0.67.6 6.65.2 8.67.4 12.69.4', '0.65.6 6.62.2 8.62.4 12.60.4', '0.65.12 12.74.4'];
  var CHORUS = ['0.72.6 6.69.2 8.69.4 12.65.4', '0.67.6 6.65.2 8.67.4 12.74.4', '0.72.6 6.69.2 8.69.4 12.72.4', '0.74.12 12.74.4', '0.72.6 6.69.2 8.69.4 12.65.4', '0.67.6 6.65.2 8.67.4 12.69.4', '0.65.6 6.62.2 8.62.4 12.60.4', '0.65.12'];
  var THEME = ['0.81.6 6.84.10', '0.82.6 6.79.6 12.76.4', '0.77.6 6.81.6 12.84.4', '0.86.6 6.84.2 8.82.4 12.81.4', '0.81.6 6.77.6 12.81.4', '0.82.6 6.81.2 8.79.4 12.84.4', '0.81.6 6.77.2 8.82.4 12.79.4', '0.81.6 6.84.2 8.89.6'];
  var DESCANT = ['0.81.6 6.84.10', '0.82.6 6.79.10', '0.77.6 6.81.6 12.84.4', '0.86.6 6.84.2 8.82.4 12.81.4', '0.81.6 6.77.6 12.81.4', '0.82.6 6.81.2 8.79.4 12.84.4', '0.81.6 6.77.2 8.82.4 12.79.4', '0.81.6 6.84.2 8.89.6'];   // THEME, bent where the chorus needs it
  var MINOR = ['0.62.6 6.62.2 8.62.4 12.65.4', '0.64.6 6.62.2 8.64.4 12.65.4', '0.62.6 6.62.2 8.65.4 12.69.4', '0.70.12 12.72.4', '0.70.6 6.67.2 8.67.4 12.70.4', '0.69.6 6.65.2 8.65.4 12.69.4', '0.67.6 6.64.2 8.67.4 12.70.4', '0.72.14'];   // the verse in D minor, then its falling thirds in sequence
  var ROAD = ['0.81.6 6.77.2 8.77.4 12.81.4', '0.82.6 6.77.2 8.82.4 12.84.4', '0.84.6 6.81.2 8.81.4 12.84.4', '0.79.12 12.77.2 14.79.2', '0.81.6 6.77.2 8.77.4 12.81.4', '0.82.6 6.81.2 8.82.4 12.86.4', '0.86.6 6.84.2 8.82.4 12.81.4', '0.79.12'];   // the drive's middle: ours again, on the tune's dotted figure
  function only(m) { var o = ['', '', '', '', '', '', '', '']; Object.keys(m).forEach(function (k) { o[k] = m[k]; }); return o; }
  var PICK = '12.60.4', GLIMPSE = only({ 0: VERSE[0], 1: '0.67.12', 3: '0.74.12', 4: '', 6: '8.62.4 12.60.4', 7: '0.65.8' }), ANSWER = only({ 1: '8.67.4 12.69.4', 3: '0.74.12', 5: '0.67.6 6.65.2 8.67.4 12.69.4', 6: VERSE[6], 7: '0.65.8' });

  // chords: bass note, and four notes in the middle that move as little as they can
  var CH = { Fj: [29, 57, 60, 64, 67], F: [29, 57, 60, 65, 67], 'F/A': [33, 57, 60, 65, 67], Eb: [29, 55, 58, 63, 65], Bb: [34, 58, 60, 62, 65], Bbj: [34, 57, 60, 62, 65], Bbm: [34, 55, 58, 61, 65], Cs: [36, 58, 62, 65, 67], C: [36, 55, 60, 64, 67], C7: [36, 58, 60, 64, 67], 'C/E': [28, 55, 60, 64, 67],
    Dm: [38, 57, 60, 62, 65], 'Dm/F': [29, 57, 60, 62, 65], Gm: [31, 58, 62, 65, 67], As: [33, 57, 62, 64, 67], A7: [33, 57, 61, 64, 67] };
  var HV = ['F', 'Cs.C', 'F/A', 'Bb', 'F', 'Cs.C', 'Dm.Cs', 'F'], HA = ['Fj', 'Cs.C7', 'F/A', 'Bbj', 'Fj', 'Cs.C7', 'Dm.Cs', 'Fj'], HQ = ['Fj', 'Cs.C', 'F/A', 'Bb', 'F', 'Cs.C', 'Dm.Cs', 'F'], HC = ['F', 'C/E', 'Dm', 'Bb', 'F/A', 'Gm', 'Bb.Cs', 'F'];
  // ld lead, dc descant (glass), bl bell, br brass tune; ep electric piano: block | arp; ba bass; dr drums; pd pad; st brass stabs; sq the sixteenth-note sequencer
  var STREET = [
    { n: 'dusk', ch: ['Fj', 'Eb', 'Bbj', 'Bbm.Cs'], ep: 'block', ba: 'eight', dr: 'soft', pd: 1, crash: 0.6 },
    { n: 'harmony', ch: HA, ep: 'arp', ba: 'eight', dr: 'beat', pd: 1, crash: 0.8, st: 'end' },
    { n: 'theme', ch: HQ, ld: THEME, lv: 1.1, ep: 'arp', ba: 'eight', dr: 'beat', pd: 0.8, crash: 1, st: 'end', pick: ['bl', PICK] },
    { n: 'glimpse', ch: HC, bl: GLIMPSE, ep: 'block', ba: 'sync', dr: 'beat', pd: 1.1, crash: 0.8, sq: 0.6, pick: ['ld', '12.57.4'] },
    { n: 'minor', ch: ['Dm', 'As.A7', 'Dm/F', 'Bb', 'Gm', 'Dm/F', 'Cs', 'C7'], ld: MINOR, lv: 0.95, ep: 'arp', ba: 'long', dr: 'half', pd: 1.2, crash: 0.7, rise: 4 },
    { n: 'answer', ch: HQ, ld: THEME, lv: 1.1, br: ANSWER, ep: 'arp', ba: 'eight', dr: 'beat', pd: 0.8, crash: 1, sq: 0.55 },
    { n: 'build', ch: ['Bbj', 'Bbm', 'Cs', 'C7'], br: ['0.74.12', '0.73.12', '0.72.6 6.72.2 8.72.4 12.74.4', '0.72.8'], ep: 'block', ba: 'pedal', dr: 'build', pd: 1.2, crash: 0.8, sq: 0.7, rise: 4, pick: ['ld', PICK] },
    { n: 'verse', ch: HV, ld: VERSE, lv: 1.08, up: 1, ep: 'arp', ba: 'eight', dr: 'beat', pd: 0.9, crash: 1, st: 'end' },
    { n: 'chorus', ch: HC, ld: CHORUS, lv: 1.12, up: 1, dc: DESCANT, ep: 'block', ba: 'sync', dr: 'beat', pd: 1.1, crash: 1, st: 'push', sq: 0.6 },
    { n: 'after', ch: ['Fj', 'Eb', 'Bbj', 'Bbm', 'Fj', 'Eb', 'Bbj', 'Cs.C7'], bl: only({ 0: '0.72.6 6.69.2 8.69.4 12.65.4', 2: '0.65.6 6.62.2 8.62.4 12.60.4', 3: '0.65.12' }), ep: 'block', ba: 'long', dr: 'late', pd: 1.2, crash: 0.6, rise: 4 }
  ];
  var DRIVE = [
    { n: 'change', ch: ['Cs', 'C7'], ep: 'block', ba: 'pedal', dr: 'build', pd: 1, crash: 0.9, sq: 0.7, rise: 1, st: 'push', pick: ['ld', PICK] },
    { n: 'verse', ch: HV, ld: VERSE, lv: 1.05, up: 1, ep: 'block', ba: 'pump', dr: 'drive', pd: 0.9, crash: 1, sq: 0.6, st: 'end' },
    { n: 'chorus', ch: HC, ld: CHORUS, lv: 1.1, up: 1, dc: DESCANT, ep: 'block', ba: 'pump', dr: 'drive', pd: 1, crash: 1, sq: 0.6, st: 'push' },
    { n: 'road', ch: ['Dm', 'Bb', 'F/A', 'Cs.C', 'Dm', 'Gm', 'Bb', 'Cs.C'], ld: ROAD, lv: 1.2, ep: 'arp', ba: 'gallop', dr: 'drive', pd: 0.9, crash: 1, sq: 0.75, st: 'push', pick: ['ld', '12.72.4'] },
    { n: 'verse up', ch: HV, ld: VERSE, lv: 1.25, oct: 1, harm: 1, ep: 'block', ba: 'pump', dr: 'drive', pd: 1, crash: 1, sq: 0.6, st: 'end' },
    { n: 'chorus up', ch: HC, ld: CHORUS, lv: 1.35, oct: 1, harm: 1, br: DESCANT, bo: -12, bv: 0.45, ep: 'block', ba: 'pump', dr: 'drive', pd: 1.1, crash: 1, sq: 0.7, st: 'push' },
    { n: 'breath', ch: ['Bb', 'Bbm', 'F/A', 'Dm', 'Gm', 'Cs', 'Cs', 'C7'], bl: ['0.81.6 6.84.10', '0.85.6 6.82.10', '0.84.6 6.81.6 12.84.4', '0.81.12', '0.82.6 6.81.2 8.79.4 12.82.4', '0.81.6 6.79.10', '', ''], ep: 'arp', ba: 'long', dr: 'late', pd: 1.2, crash: 0.8, rise: 4, pick: ['ld', PICK] }
  ];
  var TOMS = { 10: 196, 11: 196, 12: 147, 14: 110, 15: 98 };

  function compose(form, shift, introBars) {
    var steps = [], entries = [], names = [], last = null;                    // last: the lead's previous note, for the glide
    form.forEach(function (F, si) {
      var bars = F.ch.length; names.push({ name: F.n, bar: steps.length / 16 }); if (F.crash >= 0.8 && steps.length >= introBars * 16) entries.push(steps.length);
      for (var b = 0; b < bars; b++) {
        var base = steps.length, row = [], i, cs = F.ch[b].split('.'), end = b === bars - 1, build = F.dr === 'build', late = F.dr === 'late' && b < 4;
        for (i = 0; i < 16; i++) row.push({ v: F.pd });
        function put(key, str, tr, vel, extra) {
          (str || '').split(' ').forEach(function (tok) { if (!tok) return; var p = tok.split('.'), e = { n: +p[1] + tr + shift, len: +p[2], vel: vel * (p[0] % 8 === 0 ? 1 : 0.88) }; for (var k in extra) e[k] = extra[k];
            (row[p[0]][key] = row[p[0]][key] || []).push(e); });
        }
        if (F.ld) put('ld', F.ld[b], F.oct ? 12 : 0, F.lv, { up: F.up });
        if (F.dc) put('dc', F.dc[b], 0, 0.8); if (F.bl) put('bl', F.bl[b], 0, 1); if (F.br) put('br', F.br[b], F.bo || 0, F.bv || 1);
        if (end && F.pick) put(F.pick[0], F.pick[1], 0, 1, { up: F.pick[0] === 'ld' && si > 4 });
        cs.forEach(function (name, k) {
          var c = CH[name], off = k * 8, len = 16 / cs.length, mid = c.slice(1).map(function (n) { return n + shift; }), root = c[0] + shift;
          row[off].pd = { n: mid, len: len, vel: F.pd };
          if (F.ep === 'block') (len === 16 ? [0, 6, 12] : [0]).forEach(function (p, j) { row[off + p].ep = { n: j === 1 ? mid.slice(1) : mid, len: j === 2 ? 4 : 6, vel: (j ? 0.62 : 0.85) }; });
          for (i = off; i < off + len; i++) {
            var s = row[i], up = i % 4 === 2;
            if (F.ep === 'arp' && i % 2 === 0) s.ep = { n: [i === 14 && b % 2 ? mid[0] + 24 : mid[[0, 2, 1, 3, 2, 3, 1, 2][i / 2]] + (i % 8 === 6 ? 12 : 0)], len: 3, vel: i % 8 === 0 ? 0.95 : 0.72 };
            if (F.sq && (i % 4 !== 0 || F.dr !== 'drive')) s.sq = { n: mid[[0, 3, 1, 2, 3, 1, 2, 0, 1, 3, 2, 0, 3, 2, 1, 3][i]] + 12, vel: F.sq * (build ? 0.5 + (b * 16 + i) / bars / 26 : 1) * (i % 4 === 2 ? 1 : 0.7) };
            if (F.ba === 'eight') { if (i % 2 === 0) s.ba = { n: root + (i === 14 && b % 2 ? 12 : i === 6 ? 12 : 0), len: 1.7, vel: i % 4 === 0 ? 1 : 0.8 }; }
            else if (F.ba === 'sync') { if (i % 16 === 0 || i === 3 || i === 6 || i === 8 || i === 11 || i === 14) s.ba = { n: root + (i === 6 || i === 14 ? 12 : 0), len: i === 0 || i === 8 ? 2.6 : 1.8, vel: i % 8 === 0 ? 1 : 0.8 }; }
            else if (F.ba === 'pump') { if (i % 2 === 0) s.ba = { n: root + (up ? 12 : 0), len: 1.5, vel: up ? 0.95 : 0.85 }; else if (i % 8 === 7) s.ba = { n: root, len: 0.8, vel: 0.6 }; }
            else if (F.ba === 'gallop') { if (i % 4 !== 1) s.ba = { n: root + (i % 8 === 6 ? 12 : 0), len: i % 4 === 0 ? 1.6 : 0.85, vel: i % 4 === 0 ? 1 : 0.75 }; }
            else if (F.ba === 'pedal') { if (i % 2 === 0) s.ba = { n: root, len: 1.5, vel: 0.65 + 0.3 * (b * 16 + i) / (bars * 16) }; }
            else if (i === off) s.ba = { n: root, len: len - 1, vel: 0.9, slow: 1 };
          }
          if (F.st === 'push') (len === 16 ? [3, 6] : [3]).forEach(function (p) { if (b % 2 === 0 || len === 8) row[off + p].st = { n: mid, len: 1.6, vel: 0.8 }; });
          if (F.st === 'end' && (b === 3 || b === 7)) (len === 16 ? [6, 8, 11] : [3]).forEach(function (p) { row[off + p].st = { n: mid, len: p === 11 ? 3 : 1.6, vel: 0.85 }; });
        });
        for (i = 0; i < 16; i++) {                                            // the kit, and the gated toms that end a section
          var d = row[i], fill = end && !build && F.dr !== 'half' && i >= 10 && bars > 4, k16 = b * 16 + i, odd = b % 2;
          if (i === 0 && b === 0) { d.cr = F.crash; } if (F.rise && b === bars - F.rise && i === 0) d.ri = F.rise * 16;
          if (F.dr === 'soft') { if (i === 0 || i === 8 || (i === 10 && odd)) d.kk = 0.85; if (i === 4 || i === 12) d.sn = 0.7; if (i % 2 === 0) d.hh = i % 4 ? 0.8 : 0.5; if (end && TOMS[i]) { d.tm = TOMS[i]; d.sn = 0; } }
          else if (F.dr === 'beat') { if (i === 0 || i === 8 || (i === 10 && odd) || (i === 7 && !odd)) d.kk = i === 7 ? 0.7 : 1; if (i === 4 || i === 12) d.sn = 1; if (i % 2 === 0) d.hh = i % 4 ? 0.9 : 0.6; if (i === 14 && odd) d.op = 0.8; }
          else if (F.dr === 'half') { if (i === 0 || i === 10) d.kk = 0.95; if (i === 8) d.sn = 1; d.hh = i % 4 === 0 ? 0.7 : i % 2 ? 0.3 : 0.5; if (b === 7 && i >= 12) d.sn = 0.45 + (i - 12) * 0.14; }
          else if (F.dr === 'drive') { if (i % 4 === 0) { d.kk = 1; d.pump = 1; } if (i === 4 || i === 12) d.sn = 1; if (i % 4 === 2) d.op = 0.75; else d.hh = i % 2 ? 0.45 : 0.55; if (i === 15 && b % 4 === 1) d.sn = 0.35; }
          else if (build) { if (i % 4 === 0) { d.kk = 0.95; d.pump = 1; } var x = k16 / (bars * 16); if (x < 0.5 ? i % 8 === 4 : x < 0.75 ? i % 2 === 0 : i < 12 || !end) d.sn = 0.35 + 0.6 * x; if (end && i >= 12) { d.kk = 0; if (i > 12) d.tm = [0, 196, 147, 98][i - 12]; } }
          else if (F.dr === 'late') { if (late) { if (i % 4 === 2) d.hh = 0.4; if (i === 0) d.kk = 0.6; } else { if (i % 4 === 0) { d.kk = 0.9; d.pump = 1; } if (b === bars - 1 ? i < 12 : i % 8 === 4) d.sn = 0.4 + 0.03 * i; if (i % 2 === 0) d.hh = 0.7; } }
          if (fill) { d.sn = i === 12 ? 0.8 : 0; d.op = 0; d.hh = 0; if (TOMS[i]) d.tm = TOMS[i]; }
          if (d.ld) d.ld.forEach(function (m) { if (last && last.end === base + i && last.n !== m.n && Math.abs(last.n - m.n) < 6) m.from = last.n; last = { n: m.n, end: base + i + m.len }; });
          if (d.ld && F.harm) d.ld.slice().forEach(function (m) { var c = CH[cs[i >= 8 && cs[1] ? 1 : 0]].slice(1).map(function (n) { return (n + shift) % 12; }), n = m.n - 3; while (c.indexOf(((n % 12) + 12) % 12) < 0) n--; (d.dc = d.dc || []).push({ n: n, len: m.len, vel: 0.62 }); });
          steps.push(d);
        }
      }
    });
    return { steps: steps, intro: introBars * 16, loop: steps.length - introBars * 16, entries: entries, names: names };
  }

  /* ---------------------------------------------------------------- the desk, one set of buses per AudioContext and track */
  // set from solo renders against the whole: the lead has to win. `bus` sets the level against the other tracks
  var MIX = { bus: 1.29, busDrive: 1.08, busSting: 1, lead: 2.5, glass: 1.35, bell: 1.7, brass: 1.5, stab: 2, ep: 2, bass: 1, pad: 2.8, seq: 6, kick: 1.15, snare: 1.8, tom: 1.5, hat: 2, crash: 1.5, rise: 1.5 };
  var K = null, AC = null, D = null, DESKS = new WeakMap(), BPM = 102, BPM2 = 120;
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function impulse(secs, gated) {                                             // a room: seeded noise that darkens as it dies; or the gated plate, which holds and is cut off
    var sr = AC.sampleRate, n = Math.round(sr * secs), b = AC.createBuffer(2, n, sr);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), r = K.mulberry32(41 + c), y = 0; for (var i = 0; i < n; i++) { var x = i / n, a = gated ? 0.6 : 0.75 * Math.pow(1 - x, 0.6) + 0.06; y += a * (r() * 2 - 1 - y); d[i] = y * (gated ? (1 - 0.45 * x) * Math.min(1, i / (sr * 0.004)) * Math.min(1, (n - i) / (sr * 0.012)) : Math.exp(-5.2 * x) * Math.min(1, i / (sr * 0.012)) * Math.min(1, (n - i) / (sr * 0.05))); } }
    return b;
  }
  function enter(name) {
    K = R.kit(); AC = K.AC; var all = DESKS.get(AC); if (!all) { all = {}; DESKS.set(AC, all); }
    D = all[name]; if (D) return D;
    var sting = name === 'sting', to = sting ? 'st' : 'ny', o = all[to], dl = AC.createDelay(1), fb = AC.createGain(), lp = AC.createBiquadFilter();
    if (!all.gate) { all.gate = impulse(0.26, true); all.room = impulse(1.6, false); }
    if (!o) {                                                                 // one room for both tracks; its input goes quite silent when the music stops, so it costs nothing then
      o = all[to] = { mute: AC.createBiquadFilter(), hall: AC.createGain() }; var hc = AC.createConvolver(), hp = AC.createBiquadFilter(); hc.buffer = all.room; hp.type = 'highpass'; hp.frequency.value = 220;
      o.mute.type = 'lowpass'; o.mute.frequency.value = 20000; o.mute.Q.value = 0.5; krate(o.mute); o.mute.connect(sting ? K.sting : K.master); o.hall.connect(hp); hp.connect(hc); hc.connect(o.mute);
    }
    D = all[name] = { dry: AC.createGain(), pump: AC.createGain(), echo: AC.createGain(), hall: AC.createGain(), gate: all.gate };
    D.dry.gain.value = sting ? MIX.busSting : name === 'newyear2' ? MIX.busDrive : MIX.bus; D.dry.connect(o.mute); D.pump.connect(D.dry); D.hall.gain.value = D.dry.gain.value; D.hall.connect(o.hall);
    dl.delayTime.value = 60 / (name === 'newyear' ? BPM : BPM2) / 4 * 3; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 2600; D.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(D.dry);
    return D;
  }
  function osc(type, fr, t, end, det) { var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); if (det) o.detune.value = det; o.start(t); o.stop(end); return o; }
  function gain(v) { var g = AC.createGain(); g.gain.value = v; return g; }
  function low(fr, q) { var l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = fr; l.Q.value = q || 0.5; krate(l); return l; }
  function krate(b) { try { b.frequency.automationRate = b.detune.automationRate = 'k-rate'; } catch (e) {} }      // sweep the filters 375 times a second, not 48,000: inaudible, and a good part of the processor time
  // voice output: dry, echo, room. When `src`, the voice's last source, ends, the whole branch is unplugged: a finished voice left connected is still pulled
  // through every block until the garbage collector comes by, which was most of what this file cost
  function send(src, g, dest, echo, hall) {
    var all = [g], e, h; g.connect(dest); if (echo) { e = gain(echo); g.connect(e); e.connect(D.echo); all.push(e); } if (hall) { h = gain(hall); g.connect(h); h.connect(D.hall); all.push(h); }
    src.onended = function () { all.forEach(function (n) { try { n.disconnect(); } catch (x) {} }); };
  }
  // attack, decay to sus, hold, release, and all the way down to nothing: returns when it is safe to stop
  function env(g, t, a, pk, d, sus, hold, rel) {
    hold = Math.max(hold, a + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(pk * sus, t + a + d); g.gain.setValueAtTime(pk * sus, t + hold);
    g.gain.exponentialRampToValueAtTime(pk * 0.002, t + hold + rel); g.gain.linearRampToValueAtTime(0, t + hold + rel + 0.01); return t + hold + rel + 0.015;
  }

  /* ---------------------------------------------------------------- the voices */
  function lead(m, t, dur) {                                                  // the singer: two saws and a square an octave under, a filter that opens as it leans in, late vibrato, a short glide
    var g = AC.createGain(), lp = low(1500, 1.3), v = m.vel, end = env(g, t, 0.018, 0.125 * v * MIX.lead, 0.16, 0.8, dur * 0.93, 0.09), fr = f(m.n), vg = null;
    lp.frequency.setValueAtTime(1300, t); lp.frequency.linearRampToValueAtTime(Math.min(5200, 2600 + fr * 2), t + 0.05); lp.frequency.exponentialRampToValueAtTime(2300 + fr, t + Math.max(0.12, dur));
    if (dur > 0.35) { vg = AC.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.setValueAtTime(0, t + 0.2); vg.gain.linearRampToValueAtTime(13, t + 0.6); osc('sine', 5.3, t, end).connect(vg); }
    var o; [['sawtooth', 1, -7, 0.55], ['sawtooth', 1, 7, 0.55], ['square', 0.5, 0, 0.22]].concat(m.up ? [['triangle', 2, 3, 0.5]] : []).forEach(function (p) {
      o = osc(p[0], fr * p[1], t, end, p[2]); var og = gain(p[3]); if (m.from) { o.frequency.setValueAtTime(f(m.from) * p[1], t); o.frequency.exponentialRampToValueAtTime(fr * p[1], t + 0.045); } if (vg) vg.connect(o.detune); o.connect(og); og.connect(lp); });
    lp.connect(g); send(o, g, D.dry, 0.22, 0.3);
  }
  function ep(notes, t, dur, v) {                                             // the glassy electric piano: a soft FM body and a tine that is gone in a moment, each note a hair after the last
    var bus = AC.createGain(), c;
    notes.forEach(function (n, k) {
      var g = AC.createGain(), fr = f(n), at = t + k * 0.006, end = env(g, at, 0.003, 0.085 * v * MIX.ep, 0.5, 0.3, dur, 0.35), m = osc('sine', fr * 1.002, at, end), mg = AC.createGain(), x = osc('sine', fr * 14, at, at + 0.16), xg = AC.createGain();
      mg.gain.setValueAtTime(fr * 1.7 * v, at); mg.gain.exponentialRampToValueAtTime(fr * 0.3, at + 0.5); c = osc('sine', fr, at, end); m.connect(mg); mg.connect(c.frequency); xg.gain.setValueAtTime(fr * 2.2 * v, at); xg.gain.exponentialRampToValueAtTime(fr * 0.01, at + 0.14); x.connect(xg); xg.connect(c.frequency); c.connect(g); g.connect(bus);
    });
    send(c, bus, D.dry, 0.16, 0.3);
  }
  function bell(n, t, dur, v, soft) {                                         // glass: FM at 1 : 3.5 over the plain note. soft: the descant, bowed rather than struck
    var g = AC.createGain(), fr = f(n), end = env(g, t, soft ? 0.03 : 0.004, 0.1 * v * (soft ? MIX.glass : MIX.bell), soft ? 0.2 : 0.7, soft ? 0.75 : 0.35, dur * 0.9, soft ? 0.18 : 0.6), c = osc('sine', fr, t, end), m = osc('sine', fr * 3.5, t, end), mg = AC.createGain(), o = osc('triangle', fr, t, end, 4), og = gain(0.8);
    mg.gain.setValueAtTime(fr * (soft ? 0.9 : 2.4), t); mg.gain.exponentialRampToValueAtTime(fr * 0.15, t + 0.35); m.connect(mg); mg.connect(c.frequency); c.connect(g); o.connect(og); og.connect(g); send(c, g, D.dry, 0.3, 0.45);
  }
  function brass(notes, t, dur, v, stab) {                                    // brass: saws behind a filter that blats open
    var g = AC.createGain(), lp = low(500, 1.6), pk = (stab ? 0.05 * MIX.stab : 0.12 * MIX.brass) * v, end = env(g, t, 0.022, pk, 0.12, 0.72, dur * 0.92, 0.12), top = stab ? 3600 : 3000;
    lp.frequency.setValueAtTime(420, t); lp.frequency.exponentialRampToValueAtTime(top, t + 0.05); lp.frequency.exponentialRampToValueAtTime(top * 0.4, t + Math.max(0.12, dur));
    var o; notes.forEach(function (n) { [-8, 7].forEach(function (d) { o = osc('sawtooth', f(n), t, end, d); o.connect(lp); }); }); lp.connect(g); send(o, g, D.dry, stab ? 0.12 : 0.1, 0.35);
  }
  function bass(n, t, dur, v, slow) {                                         // the analogue bass: a saw and a square, a filter that snaps, a sine to stand on
    var g = AC.createGain(), lp = low(300, 3), fr = f(n), end = env(g, t, 0.005, 0.2 * v * MIX.bass, slow ? 0.6 : 0.12, slow ? 0.6 : 0.65, dur, 0.05), q = gain(0.4), s = gain(0.7);
    lp.frequency.setValueAtTime(slow ? 900 : 1500 * v + 200, t); lp.frequency.exponentialRampToValueAtTime(slow ? 320 : 280, t + (slow ? 1.2 : 0.16));
    osc('sawtooth', fr, t, end, -4).connect(lp); osc('square', fr, t, end, 5).connect(q); q.connect(lp); var o = osc('sine', fr, t, end); o.connect(s); s.connect(g); lp.connect(g); send(o, g, D.dry);
  }
  function pad(notes, t, dur, v) {                                            // four pairs of saws a hair apart, spread left and right, behind a slow swell of the filter
    [-1, 1].forEach(function (side) {
      var g = AC.createGain(), lp = low(700, 0.8), end = env(g, t, 0.12, 0.022 * v * MIX.pad, 0.3, 0.9, dur, 0.35), p = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); if (p.pan) p.pan.value = side * 0.65;
      lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1900, t + dur * 0.6); lp.frequency.linearRampToValueAtTime(900, t + dur + 0.3);
      var o; notes.forEach(function (n, k) { o = osc('sawtooth', f(n), t, end, side * (6 + k)); o.connect(lp); }); lp.connect(g); g.connect(p); send(o, p, D.pump, 0, 0.35);
    });
  }
  function seq(n, t, dur, v, i) {                                             // the sequencer: one short square a semiquaver, answering itself across the stereo
    var g = AC.createGain(), lp = low(2600, 2), end = env(g, t, 0.003, 0.034 * v * MIX.seq, 0.08, 0.25, dur * 0.7, 0.05), p = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); if (p.pan) p.pan.value = i % 2 ? 0.45 : -0.45;
    lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.12); var o = osc('square', f(n), t, end); o.connect(lp); lp.connect(g); g.connect(p); send(o, p, D.pump, 0.3, 0);
  }
  function burst(t, dur, pk, type, fr, q) { var s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = K.noise(); fl.type = type; fl.frequency.value = fr; fl.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.001); g.gain.exponentialRampToValueAtTime(pk * 0.002, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.005); s.connect(fl); fl.connect(g); send(s, g, D.dry); s.start(t, Math.random() * 0.1); s.stop(t + dur + 0.01); }
  function thud(t, f0, f1, fall, dur, pk, type) { var g = AC.createGain(), o = osc(type, f0, t, t + dur + 0.02); o.frequency.exponentialRampToValueAtTime(f1, t + fall); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.002); g.gain.exponentialRampToValueAtTime(pk * 0.002, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.01); o.connect(g); send(o, g, D.dry); }
  function kick(t, v) { v *= MIX.kick; thud(t, 150, 47, 0.07, 0.24, 0.5 * v, 'sine'); burst(t, 0.02, 0.16 * v, 'highpass', 1800, 0.7); }
  function plate(t, fr, q, pk) { var s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = gain(pk); s.buffer = D.gate; bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; s.connect(bp); bp.connect(g); send(s, g, D.dry); s.start(t + 0.012); }   // the 1980s: a reverb that holds, and is cut off
  function snare(t, v) { v *= MIX.snare; burst(t, 0.13, 0.26 * v, 'bandpass', 2000, 0.5); thud(t, 240, 170, 0.04, 0.12, 0.24 * v, 'triangle'); plate(t, 1700, 0.5, 0.14 * v); }
  function tom(t, fr, v) { v *= MIX.tom; thud(t, fr * 1.7, fr, 0.08, 0.26, 0.34 * v, 'sine'); burst(t, 0.03, 0.1 * v, 'bandpass', 900, 0.7); plate(t, fr * 3, 0.8, 0.17 * v); }
  function hat(t, v, open) { burst(t, open ? 0.17 : 0.045, 0.075 * v * MIX.hat, 'highpass', open ? 6800 : 8000, 0.7); }
  function crash(t, v) { var s = K.loopNoise(), hp = AC.createBiquadFilter(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 4800; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13 * v * MIX.crash, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0003, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 1.72); s.connect(hp); hp.connect(g); send(s, g, D.dry, 0, 0.2); s.start(t, Math.random() * 2); s.stop(t + 1.75); }
  function rise(t, dur) { var s = K.loopNoise(), bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(6500, t + dur); g.gain.setValueAtTime(0.0003, t); g.gain.exponentialRampToValueAtTime(0.12 * MIX.rise, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur + 0.03); s.connect(bp); bp.connect(g); send(s, g, D.dry, 0, 0.2); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05); }

  var ONLY = null;                                                            // test hook: Riff.newyearSolo('lead') renders one part ('drums', 'back' = all but the tunes)
  function on(p) { return !ONLY || ONLY === p || (ONLY === 'back' && p !== 'lead' && p !== 'bell' && p !== 'glass' && p !== 'brass'); }
  function play(s, t, q, i) {
    if (s.ld && on('lead')) s.ld.forEach(function (m) { lead(m, t, m.len * q); });
    if (s.dc && on('glass')) s.dc.forEach(function (m) { bell(m.n, t, m.len * q, m.vel, true); });
    if (s.bl && on('bell')) s.bl.forEach(function (m) { bell(m.n + (m.n < 76 ? 12 : 0), t, m.len * q, m.vel); });
    if (s.br && on('brass')) s.br.forEach(function (m) { brass([m.n, m.n - 12], t, m.len * q, m.vel); });
    if (s.st && on('stab')) brass(s.st.n, t, s.st.len * q, s.st.vel, true);
    if (s.ep && on('ep')) ep(s.ep.n, t, s.ep.len * q, s.ep.vel * (s.ep.n.length > 1 ? 0.7 : 1.15));
    if (s.ba && on('bass')) bass(s.ba.n, t, s.ba.len * q, s.ba.vel, s.ba.slow);
    if (s.pd && on('pad')) pad(s.pd.n, t, s.pd.len * q, s.pd.vel);
    if (s.sq && on('seq')) seq(s.sq.n, t, q, s.sq.vel, i);
    if (s.pump) { D.pump.gain.setTargetAtTime(0.4, t, 0.01); D.pump.gain.setTargetAtTime(1, t + 0.07, 0.09); }
    if (!on('drums')) return;
    if (s.kk) kick(t, s.kk); if (s.sn) snare(t, s.sn); if (s.tm) tom(t, s.tm, 0.95); if (s.op) hat(t, s.op, true); else if (s.hh) hat(t, s.hh, false); if (s.cr) crash(t, s.cr); if (s.ri) rise(t, s.ri * q);
  }

  /* ---------------------------------------------------------------- scheduling: riff.js calls this every 100 ms. The step it keeps for us is the place in the
     street's piece, or TOP plus the place in the drive's, so one style can move from the first to the second */
  var TOP = 1e6, TR = null, LAST = -1, TURN = 0, GRID = null, WANT = 0;
  function tracks() { return TR || (TR = [compose(STREET, 0, 12), compose(DRIVE, 2, 2)]); }
  function wrap(tr, k) { return k < tr.intro ? k : tr.intro + (k - tr.intro) % tr.loop; }
  function after(tr, k) { var p = wrap(tr, k), j; for (j = 0; j < tr.entries.length; j++) if (tr.entries[j] > p) return tr.entries[j]; return tr.entries[0]; }
  function speed(k) { return k < TOP ? BPM : BPM + (BPM2 - BPM) * Math.max(0, Math.min(1, (k - TOP - 16) / 16)); }   // the change-up is a bar long, and so is the pull
  function start(name, S, tr) {                                               // the first call after Riff.play: where to come in
    if (!S.offline) { WANT = 0; muffle(0); if (name === 'newyear') enter('newyear2'); }                 // the drive's buses now, so that changing up later costs nothing
    if (name === 'newyear') { if (!S.offline && LAST > 0) S.step = after(tr[0], LAST); return; }
    S.step = TOP + 16; if (S.offline) return;
    if (GRID && GRID.ac === AC && S.now - GRID.at < 1.5) {                    // the street stopped a moment ago: pick up its beat, and the change-up lasts until a bar line at least half a bar away
      var q = 60 / BPM / 4, t = GRID.t, i = GRID.i; while (t < S.nextT - 0.001) { t += q; i++; } while (t - q >= S.nextT) { t -= q; i--; }
      i = ((i % 16) + 16) % 16; S.nextT = t; S.step = TOP + (i <= 8 ? 16 + i : i);
    } else if (TURN) { S.step = TOP + tr[1].entries[(TURN++ * 3) % 6 % tr[1].entries.length]; }     // a retry: straight in on a verse
    TURN = TURN || 1;
  }
  function run(name, S) {
    var tr = tracks(), q, two, k, s;
    AC = R.kit().AC;
    if (S.step === 0) start(name, S, tr); else if (name === 'newyear2' && S.step < TOP) S.step += TOP;
    while (S.nextT < S.now - 0.05) { S.nextT += 60 / speed(S.step) / 4; S.step++; }                 // the tab stalled: drop what is already late
    while (S.nextT < S.now + 0.3) {
      two = S.step >= TOP; k = two ? S.step - TOP : S.step;
      if (name === 'newyear' && k % 16 === 0) {
        if (!two && (S.offline ? S.boost : WANT > 0)) { S.step = TOP + 16; two = true; k = 16; }
        else if (two && !S.offline && WANT < 0) { S.step = k = after(tr[0], 16 * 12); two = false; WANT = 0; }
      }
      q = 60 / speed(S.step) / 4; enter(two ? 'newyear2' : 'newyear'); s = tr[two ? 1 : 0].steps[wrap(tr[two ? 1 : 0], k)];
      play(s, S.nextT, q, k); S.nextT += q; S.step++;
    }
    if (!S.offline && S.step < TOP) { LAST = S.step; GRID = { ac: AC, t: S.nextT, i: S.step % 16, at: S.now }; }
  }
  function muffle(v) { var d = AC && DESKS.get(AC); if (d && d.ny) { d.ny.mute.frequency.cancelScheduledValues(AC.currentTime); d.ny.mute.frequency.setTargetAtTime(20000 * Math.pow(0.018, Math.max(0, Math.min(1, +v || 0))), AC.currentTime, 0.08); } }
  ['newyear', 'newyear2'].forEach(function (name, j) {
    R.addStyle(name, { dreadful: false, schedule: function (S) { run(name, S); }, info: function () {
      var x = tracks()[j], b = j ? BPM2 : BPM; return { bars: x.steps.length / 16, bpm: b, loopBars: x.loop / 16, loopSeconds: +(x.loop * 15 / b).toFixed(2), notes: x.steps.filter(function (s) { return s.ld; }).length, sections: x.names.map(function (s) { return { name: s.name, bar: s.bar, seconds: +(s.bar * 240 / b).toFixed(1) }; }) }; } });
  });
  R.newyearDrive = function (go) { if (!R.playing || R.style !== 'newyear') return false; WANT = go ? 1 : -1; if (R.cue) R.cue(go ? 'newyear2' : 'newyear'); return true; };
  R.newyearMuffle = function (v) { try { if (AC) muffle(v); } catch (e) {} };
  R.newyearSolo = function (p) { ONLY = p || null; };

  /* ---------------------------------------------------------------- the two verdicts, in G */
  R.addStinger('nyaccepted', function (t) {                                   // the tune's last five notes at a run, home on a big chord, glass falling upwards, and the rubber stamp
    enter('sting'); K.duckFor(0, 3.1, 0.8); var q = 0.088, h = t + 16 * q;
    [[67, 0, 6], [64, 6, 2], [64, 8, 4], [62, 12, 4], [67, 16, 20]].forEach(function (n) { lead({ n: n[1] === 16 ? n[0] + 12 : n[0], vel: 1.1, up: 1 }, t + n[1] * q, n[2] * q); brass([n[0], n[0] - 12], t + n[1] * q, n[2] * q, 0.8); });
    [[[59, 62, 64, 67], 40, 0, 7], [[60, 62, 64, 67], 36, 8, 3], [[57, 60, 62, 66], 38, 12, 4], [[59, 62, 67, 69, 74], 31, 16, 18]].forEach(function (c) { brass(c[0], t + c[2] * q, c[3] * q, 1.1, true); bass(c[1], t + c[2] * q, c[3] * q, 1); });
    kick(t, 1); snare(t + 8 * q, 0.9); [[12, 196], [13, 147], [14, 147], [15, 98]].forEach(function (x) { tom(t + x[0] * q, x[1], 1); }); kick(h, 1.1); snare(h, 1); crash(h, 1.2); pad([55, 59, 62, 69], h, 1.6, 1.4);
    [79, 81, 83, 86, 91, 95].forEach(function (n, k) { bell(n, h + 0.18 + k * 0.088, 0.3, 0.6 - k * 0.05); });
    thud(h + 1.75, 190, 60, 0.05, 0.12, 0.5, 'sine'); burst(h + 1.75, 0.05, 0.3, 'lowpass', 1400, 0.7);
  });
  R.addStinger('nyrejected', function (t) {                                   // the tune sets off, and someone pulls the plug; a pause; two notes of regret and the stamp
    enter('sting'); K.duckFor(0, 2.5, 0.8); var e = t + 0.86, stop = e + 0.95;
    [[62, 0, 0.2], [67, 0.22, 0.3], [67, 0.54, 0.09], [67, 0.65, 0.2]].forEach(function (n) { lead({ n: n[0], vel: 1.05, up: 1 }, t + n[1], n[2]); });
    ep([59, 62, 66], t + 0.22, 0.6, 0.8); bass(31, t + 0.22, 0.6, 1); kick(t + 0.22, 1);
    var g = AC.createGain(), lp = low(3000, 1.5); lp.frequency.setValueAtTime(3000, e); lp.frequency.exponentialRampToValueAtTime(180, stop); g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(0.09, e + 0.015); g.gain.setValueAtTime(0.09, stop - 0.15); g.gain.linearRampToValueAtTime(0, stop); lp.connect(g); var o;
    [71, 62, 55, 43].forEach(function (n, k) { o = osc('sawtooth', f(n), e, stop + 0.01, k * 5 - 7); o.frequency.setValueAtTime(f(n), e + 0.08); o.frequency.exponentialRampToValueAtTime(f(n) * 0.12, stop); o.connect(lp); }); send(o, g, D.dry, 0, 0.2);
    brass([50, 38], t + 2.05, 0.13, 0.9); brass([49, 37], t + 2.27, 0.24, 0.9); thud(t + 2.27, 170, 55, 0.05, 0.13, 0.5, 'sine'); burst(t + 2.27, 0.05, 0.3, 'lowpass', 1300, 0.7);
  });
})();
