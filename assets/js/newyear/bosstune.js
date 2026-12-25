/* bosstune.js - the music of the fight with the Vice-Chancellor (newyear/boss.js). Ours, synthesised, in the language of tune.js: the same singer,
   brass, glass and gated drums, with a dirtier bass. Plugs into riff.js through Riff.addStyle / addStinger / kit; without riff.js it does nothing.
     Riff.play('nyboss')            E minor, then F sharp minor, then G minor; 138, 146, 154. A loop of 40 bars for each of three phases
     Riff.play('nyboss2')           MASTER QUEST: the same, 150, 158, 166, and busier feet
     Riff.nybossPhase(n, secs)      rise, and land phase n on the bar line nearest to secs from now (none: after two bars; 0: the next bar line).
                                    Returns the seconds until it lands. Before play() it says where play() comes in. A repeat changes nothing
     Riff.nybossBreak(true)         the quiet music for cinematics, from the next bar line, until nybossPhase. Before play(): the opening. Returns seconds
     Riff.nybossBeat()              { bpm, beat, next, phase, mode } for lights, or null
     Riff.nybossMuffle(0..1)        as if under water; 0 clears it
     Riff.stinger('nybphase' | 'nybrejected' | 'nybvictory')   2.6 s; 3 s; 7 s, its last chord 4.1 s in
   How it is made. HIS is the level's THEME (tune.js) turned to the minor and stood up straight: the same two notes, the same fall, and then it goes where he
   likes. STRUT is the motorcade, SWEEP the searchlight. In the third phase THEME itself comes through in the major over his harmony, and the victory puts it
   together with the last line of "Auld Lang Syne" (public domain), which it was written to fit. G minor to G major, and G is next door to the shooter's E minor.
   All notes below are in E minor; the phases are 0, 2 and 3 semitones up. */
(function () {
  'use strict';
  var R = window.Riff;
  if (!R || typeof R.addStyle !== 'function' || typeof R.addStinger !== 'function' || typeof R.kit !== 'function') return;

  /* ---------------------------------------------------------------- the notes: "step.note.length" in semiquavers, a string a bar */
  var HIS = ['0.79.6 6.83.10', '0.81.4 4.84.2 6.81.4 10.78.2 12.75.4', '0.76.6 6.79.6 12.84.4', '0.84.6 6.81.2 8.77.8', '0.79.6 6.83.6 12.88.4', '0.86.6 6.84.6 12.81.4', '0.83.6 6.81.2 8.79.4 12.78.4', '0.76.10'];
  var STRUT = ['0.72.3 3.74.3 6.76.8', '0.74.3 3.76.3 6.78.8', '0.76.3 3.78.3 6.79.6 12.83.4', '0.86.6 6.83.2 8.79.6', '0.72.3 3.76.3 6.81.8', '0.72.3 3.77.3 6.81.8', '0.83.6 6.81.6 12.78.4', '0.75.12'];
  var SWEEP = ['0.83.10 10.84.2 12.83.4', '0.81.10 10.83.2 12.81.4', '0.78.6 6.81.6 12.84.4', '0.83.6 6.79.2 8.76.8', '0.79.10 10.81.2 12.79.4', '0.84.10 10.86.2 12.84.4', '0.83.6 6.79.2 8.81.4 12.78.4', '0.75.6 6.78.2 8.81.6'];
  var WIDE = ['0.79.12 12.83.4', '0.81.12 12.78.4', '0.76.12 12.79.4', '0.83.14', '0.84.12 12.83.4', '0.81.12 12.86.4', '0.84.8 8.81.8', '0.83.8 8.78.4 12.75.4'];                             // HIS first bars, four times as broad
  var THEME = ['0.83.6 6.86.10', '0.84.6 6.81.6 12.78.4', '0.79.6 6.83.6 12.86.4', '0.88.6 6.86.2 8.84.4 12.83.4', '0.83.6 6.79.6 12.83.4', '0.84.6 6.83.2 8.81.4 12.86.4', '0.83.6 6.79.2 8.84.4 12.81.4', '0.83.6 6.79.8'];   // the level's own, in G
  var FROST = ['0.79.6 6.83.10', '0.81.6 6.78.6 12.75.4', '0.76.6 6.79.6 12.83.4', '0.84.6 6.83.2 8.81.4 12.79.4', '0.79.6 6.76.6 12.79.4', '0.81.6 6.79.2 8.78.4 12.83.4', '0.79.6 6.76.2 8.81.4 12.78.4', '0.76.14'];     // and in the minor, note for note
  var INNER = ['0.76.16', '0.75.16', '0.76.8 8.79.8', '0.77.16', '0.79.8 8.76.8', '0.76.16', '0.79.8 8.75.8', '0.76.10'];                                                                      // a line that creeps under HIS

  // chords: bass note, and four notes in the middle that move as little as they can
  var CH = { Em: [28, 55, 59, 64, 67], 'Em/G': [31, 55, 59, 64, 67], C: [36, 55, 60, 64, 67], Cj: [36, 55, 59, 64, 67], D: [38, 57, 62, 66, 69], 'D/F#': [30, 57, 62, 66, 69], G: [31, 55, 59, 62, 67], 'G/B': [35, 55, 59, 62, 67], Am: [33, 57, 60, 64, 67], F: [29, 57, 60, 65, 69],
    'F#o': [30, 57, 60, 64, 66], B7: [35, 57, 59, 63, 66], 'B7/D#': [27, 57, 59, 63, 66], Bs: [35, 57, 59, 64, 66], 'F/E': [28, 57, 60, 65, 69], 'Do/E': [28, 57, 60, 63, 66] };
  var HH = ['Em', 'B7/D#', 'C', 'F', 'Em/G', 'Am', 'Cj.B7', 'Em'], HS = ['C', 'D', 'Em', 'G', 'Am', 'F', 'B7', 'B7'], HW = ['Em', 'F/E', 'Do/E', 'Em', 'C', 'Am', 'Bs.B7', 'B7'], HT = ['G', 'D/F#', 'Em', 'C', 'G/B', 'D', 'Em.D', 'C'], HF = ['Em', 'B7/D#', 'Cj', 'Am', 'Em/G', 'F#o.B7', 'Em.B7', 'Em'];
  // ld lead, dc glass, bl bell, br brass (bo shift, bv level); ba bass; dr drums; pd pad; st brass stabs; sq the sequencer (rot: it goes round, as blades do)
  var FORM = {
    open: [{ n: 'opening', ch: HF, bl: FROST, ba: 'long', dr: 'heart', pd: 1.5, sq: 0.3, crash: 0.5 }],
    lull: [{ n: 'break', ch: ['Em', 'Cj', 'F', 'B7', 'Em', 'Am', 'F#o', 'Bs.B7'], bl: ['0.79.6 6.83.10', '', '0.81.6 6.77.10', '', '0.79.6 6.83.6 12.88.4', '0.84.14', '0.81.6 6.79.2 8.78.8', ''], ba: 'long', dr: 'heart', pd: 1.4, sq: 0.45, crash: 0.7 }],
    rise1: [{ n: 'rise 1', ch: ['F#o', 'B7'], br: ['0.78.6 6.81.10', '0.83.6 6.84.2 8.87.4'], ba: 'pedal', dr: 'roll', pd: 1.1, sq: 0.6, rise: 2 }],
    rise2: [{ n: 'rise 2', ch: ['F#o', 'B7'], ld: ['0.78.10 10.81.2 12.78.4', '0.83.10 10.84.2'], lv: 1, ba: 'pedal', dr: 'chop', pd: 1.1, sq: 1, rot: 1, rise: 2 }],
    rise3: [{ n: 'rise 3', ch: ['Cj', 'D'], br: ['0.79.6 6.83.10', '0.81.6 6.86.6'], ld: ['0.79.6 6.83.10', '0.81.6 6.86.6'], lv: 0.9, ba: 'pedal', dr: 'roll', pd: 1.4, sq: 0.8, rise: 2, crash: 0.8 }],
    one: [
      { n: 'his', ch: HH, ld: HIS, lv: 1.1, up: 1, ba: 'motor', dr: 'drive', pd: 0.9, crash: 1, sq: 0.4, st: 'end', pick: ['br', '12.67.2 14.71.2'] },
      { n: 'strut', ch: HS, br: STRUT, bv: 1.15, ba: 'sync', dr: 'march', pd: 1, crash: 0.9, st: 'push', sq: 0.7 },
      { n: 'his again', ch: HH, ld: HIS, lv: 1.15, up: 1, harm: 1, ba: 'motor', dr: 'drive', pd: 0.9, crash: 1, sq: 0.6, st: 'end' },
      { n: 'wide', ch: ['C', 'D', 'Em', 'Em', 'C', 'D', 'F', 'B7'], dc: WIDE, dv: 1.3, ba: 'long', dr: 'half', pd: 1.3, crash: 0.8, sq: 0.8, rise: 4 },
      { n: 'strut up', ch: HS, ld: STRUT, lv: 1.2, up: 1, br: STRUT, bo: -12, bv: 0.6, ba: 'motor', dr: 'drive', pd: 1, crash: 1, st: 'push', sq: 0.6 }],
    two: [
      { n: 'sweep', ch: HW, ld: SWEEP, lv: 1.1, up: 1, ba: 'chop', dr: 'rotor', pd: 0.9, crash: 1, sq: 0.8, rot: 1 },
      { n: 'low his', ch: HH, br: HIS, bo: -12, bv: 1.3, dc: INNER, dv: 0.55, ba: 'chop', dr: 'rotor', pd: 0.9, crash: 1, sq: 0.8, rot: 1, st: 'end' },
      { n: 'sweep again', ch: HW, ld: SWEEP, lv: 1.15, up: 1, harm: 1, ba: 'motor', dr: 'rotor', pd: 1, crash: 1, sq: 0.8, rot: 1 },
      { n: 'under the light', ch: ['Em', 'C', 'F', 'B7', 'Em', 'Am', 'F#o', 'B7'], bl: ['0.79.6 6.83.10', '', '0.81.6 6.77.10', '', '0.79.6 6.83.6 12.88.4', '0.84.14', '0.81.6 6.79.2 8.78.8', '0.75.6 6.78.2 8.83.8'], ba: 'chop', dr: 'half', pd: 1.3, crash: 0.8, sq: 1, rot: 1, rise: 4 },
      { n: 'strut above', ch: HS, ld: STRUT, lv: 1.25, up: 1, br: STRUT, bo: -12, bv: 0.6, ba: 'motor', dr: 'rotor', pd: 1, crash: 1, st: 'push', sq: 0.7, rot: 1 }],
    three: [
      { n: 'his, all of it', ch: HH, ld: HIS, lv: 1.25, up: 1, br: INNER, bo: -12, bv: 0.65, ba: 'motor', dr: 'storm', pd: 1.1, crash: 1, sq: 0.7, st: 'end' },
      { n: 'gold', ch: HT, ld: THEME, lo: -12, lv: 1.3, up: 1, dc: THEME, dv: 0.6, br: THEME, bo: -24, bv: 0.5, ba: 'pump', dr: 'drive', pd: 1.3, crash: 1, sq: 0.7 },
      { n: 'sweep down', ch: HW, ld: SWEEP, lv: 1.2, up: 1, harm: 1, ba: 'chop', dr: 'storm', pd: 1, crash: 1, sq: 0.7, st: 'push' },
      { n: 'his, pressed', ch: HH, ld: HIS, lv: 1.25, up: 1, harm: 1, br: HIS, bo: -12, bv: 0.6, ba: 'motor', dr: 'storm', pd: 1.1, crash: 1, sq: 0.7, st: 'end' },
      { n: 'last clause', ch: HS, ld: STRUT, lv: 1.3, up: 1, harm: 1, br: STRUT, bo: -12, bv: 0.7, ba: 'motor', dr: 'storm', pd: 1.1, crash: 1, sq: 0.8, st: 'push' }]
  };
  var PH = ['', 'one', 'two', 'three'], KEY = [0, 0, 2, 3], TEMPO = { nyboss: [138, 138, 146, 154], nyboss2: [150, 150, 158, 166] };
  var TOMS = { 10: 185, 11: 185, 12: 139, 14: 104, 15: 92 }, MOTOR = { 0: 0, 2: 0, 3: 0, 4: 12, 6: 0, 7: 0, 8: 0, 10: 0, 11: 0, 12: 12, 14: 0, 15: 7 }, CHOP = { 0: 0, 2: 0, 3: 12, 5: 0, 6: 0, 8: 12, 10: 0, 11: 0, 13: 12, 14: 0 };

  var MADE = {};
  function compose(name) {
    if (MADE[name]) return MADE[name];
    var steps = [], entries = [], names = [], last = null;                    // last: the lead's previous note, for the glide
    FORM[name].forEach(function (F) {
      var bars = F.ch.length; names.push({ name: F.n, bar: steps.length / 16 }); if (F.crash >= 0.8) entries.push(steps.length);
      for (var b = 0; b < bars; b++) {
        var base = steps.length, row = [], i, cs = F.ch[b].split('.'), end = b === bars - 1, odd = b % 2;
        for (i = 0; i < 16; i++) row.push({});
        function put(key, str, tr, vel, extra) {
          (str || '').split(' ').forEach(function (tok) { if (!tok) return; var p = tok.split('.'), e = { n: +p[1] + tr, len: +p[2], vel: vel * (p[0] % 8 === 0 ? 1 : 0.9) }; for (var k in extra) e[k] = extra[k]; (row[p[0]][key] = row[p[0]][key] || []).push(e); });
        }
        if (F.ld) put('ld', F.ld[b], F.lo || 0, F.lv, { up: F.up }); if (F.dc) put('dc', F.dc[b], 0, F.dv || 0.8); if (F.bl) put('bl', F.bl[b], 0, 1); if (F.br) put('br', F.br[b], F.bo || 0, F.bv || 1);
        if (end && F.pick) put(F.pick[0], F.pick[1], 0, 0.9);
        cs.forEach(function (name, k) {
          var c = CH[name], len = 16 / cs.length, off = k * 8, mid = c.slice(1), root = c[0];
          row[off].pd = { n: mid, len: len, vel: F.pd };
          for (i = off; i < off + len; i++) {
            var s = row[i], u = null;
            if (F.sq && (F.rot || i % 4 !== 0)) s.sq = { n: mid[F.rot ? [0, 1, 3, 2, 1, 3, 0, 2, 3, 1, 0, 3, 2, 3, 1, 2][i] : [0, 3, 1, 2, 3, 1, 2, 0, 1, 3, 2, 0, 3, 2, 1, 3][i]] + 12, rot: F.rot, vel: F.sq * (i % 3 === 0 ? 1 : 0.62) * (F.rise === bars ? 0.5 + (b * 16 + i) / bars / 26 : 1) };
            if (F.ba === 'motor') u = MOTOR[i]; else if (F.ba === 'chop') u = CHOP[i];
            else if (F.ba === 'sync') u = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 0, 14: 12 }[i]; else if (F.ba === 'pump') u = i % 2 ? (i % 8 === 7 ? 0 : null) : i % 4 ? 12 : 0; else if (F.ba === 'pedal') u = i % 2 ? null : 0;
            if (u === 7 && !mid.some(function (n) { return (n - root) % 12 === 7; })) u = 0;                                    // the fifth, where the chord has it
            if (u !== null && u !== undefined && F.ba !== 'long') s.ba = { n: root + u, len: F.ba === 'sync' ? 2 : i % 4 === 0 || F.ba === 'pump' ? 1.5 : 0.9, vel: F.ba === 'pedal' ? 0.6 + 0.35 * (b * 16 + i) / (bars * 16) : u === 12 ? 0.95 : i % 4 === 0 ? 1 : 0.78 };
            if (F.ba === 'long' && i === off) s.ba = { n: root, len: len - 1, vel: 0.9, slow: 1 };
          }
          if (F.st === 'push') (len === 16 ? [3, 6] : [3]).forEach(function (p) { if (!odd || len === 8) row[off + p].st = { n: mid, len: 1.6, vel: 0.8 }; });
          if (F.st === 'end' && (b === 3 || b === 7)) (len === 16 ? [10, 12, 14] : [3]).forEach(function (p) { if (b === 3 || p < 12) row[off + p].st = { n: mid, len: 1.5, vel: 0.85 }; });
        });
        for (i = 0; i < 16; i++) {                                            // the kit, and the gated toms that end a section
          var d = row[i], D4 = i % 4 === 0, two = i === 4 || i === 12, dr = F.dr, x = (b * 16 + i) / (bars * 16);
          if (i === 0 && b === 0 && F.crash) d.cr = F.crash; if (F.rise && b === bars - F.rise && i === 0) d.ri = F.rise * 16;
          if (dr === 'drive') { if (D4) { d.kk = 1; d.pump = 1; } else if (i === 11 && odd) d.kk = 0.7; if (two) d.sn = 1; if (i === 15 && odd) d.sn = 0.35; if (i % 4 === 2) d.op = 0.75; else d.hh = i % 2 ? 0.4 : 0.55; }
          else if (dr === 'march') { if (D4) { d.kk = i % 8 ? 0.85 : 1; d.pump = 1; } if (two) d.sn = 0.95; if (i === 7 || i === 14 || i === 15) d.sn = 0.32; d.hh = D4 ? 0.7 : i % 2 ? 0.3 : 0.5; }
          else if (dr === 'rotor') { if (i === 0 || i === 6 || i === 10 || (i === 3 && odd)) { d.kk = i ? 0.9 : 1; d.pump = 1; } if (two) d.sn = 1; if (i === 9 && odd) d.sn = 0.3; d.hh = i % 3 === 0 ? 0.8 : 0.4; if (i === 14) d.op = 0.7; }
          else if (dr === 'storm') { if (i % 2 === 0) d.kk = D4 ? 1 : 0.7; if (D4) d.pump = 1; if ((i === 3 || i === 11 || i === 15) && odd) d.kk = 0.62; if (two) d.sn = 1.05; if (i === 7 || i === 15) d.sn = 0.3; if (i % 4 === 2) d.op = 0.85; else d.hh = i % 2 ? 0.35 : 0.6; }
          else if (dr === 'half') { if (i === 0 || i === 10 || (i === 3 && odd)) { d.kk = 0.95; d.pump = 1; } if (i === 8) d.sn = 1; d.hh = D4 ? 0.7 : i % 2 ? 0.3 : 0.5; if (b === 7) d.sn = i >= 8 ? 0.4 + (i - 8) * 0.07 : 0; }
          else if (dr === 'heart') { if (i === 0 || i === 3) d.kk = i ? 0.4 : 0.6; if (i % 4 === 2 && b > 3) d.hh = 0.35; }
          else if (dr === 'roll' || dr === 'chop') { if (D4) { d.kk = 0.95; d.pump = 1; } if (dr === 'roll' ? i % 2 === 0 || x > 0.5 : i % 3 === 0 || x > 0.6) d.sn = 0.25 + 0.6 * x; if (dr === 'chop') d.hh = 0.7; if (end && i >= 12) { d.kk = d.sn = d.hh = 0; d.sq = null; d.ba = null; if (i > 12) d.tm = [0, 185, 139, 92][i - 12]; } }
          if (end && bars > 4 && i >= 10 && dr !== 'half' && dr !== 'heart') { d.sn = i === 12 ? 0.85 : 0; d.op = d.hh = 0; if (i > 12) d.kk = 0; if (TOMS[i]) d.tm = TOMS[i]; }
          if (d.ld) d.ld.forEach(function (m) { if (last && last.end === base + i && last.n !== m.n && Math.abs(last.n - m.n) < 6) m.from = last.n; last = { n: m.n, end: base + i + m.len }; });
          if (d.ld && F.harm) d.ld.slice().forEach(function (m) { var c = CH[cs[i >= 8 && cs[1] ? 1 : 0]].slice(1).map(function (n) { return n % 12; }), n = m.n - 3; while (c.indexOf(n % 12) < 0) n--; (d.dc = d.dc || []).push({ n: n, len: m.len, vel: 0.62 }); });
          steps.push(d);
        }
      }
    });
    return MADE[name] = { steps: steps, entries: entries, names: names };
  }

  /* ---------------------------------------------------------------- the desk: one room, and a set of buses for each phase (its echo keeps its tempo) */
  // set from solo renders against the whole and against the drive (tune.js): the lead has to win, the engine comes next
  var MIX = { bus: [1, 0.92, 0.91, 0.86], sting: 1, lead: 2.7, glass: 1.35, bell: 1.9, brass: 1.6, stab: 2.1, bass: 0.8, sub: 0.7, pad: 3.7, seq: 13, kick: 1.3, snare: 2, tom: 1.8, hat: 2.3, crash: 1.6, rise: 1.6 };
  var K = null, AC = null, D = null, X = 0, DESKS = new WeakMap();            // X: semitones up, as we are playing now
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function impulse(secs, gated) {                                             // a room: seeded noise that darkens as it dies; or the gated plate, which holds and is cut off
    var sr = AC.sampleRate, n = Math.round(sr * secs), b = AC.createBuffer(2, n, sr);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), r = K.mulberry32(41 + c), y = 0; for (var i = 0; i < n; i++) { var x = i / n, a = gated ? 0.6 : 0.75 * Math.pow(1 - x, 0.6) + 0.06; y += a * (r() * 2 - 1 - y); d[i] = y * (gated ? (1 - 0.45 * x) * Math.min(1, i / (sr * 0.004)) * Math.min(1, (n - i) / (sr * 0.012)) : Math.exp(-5.2 * x) * Math.min(1, i / (sr * 0.012)) * Math.min(1, (n - i) / (sr * 0.05))); } }
    return b;
  }
  function enter(id, bpm, level) {
    K = R.kit(); AC = K.AC; var all = DESKS.get(AC); if (!all) { all = { gate: impulse(0.26, true), room: impulse(1.6, false) }; DESKS.set(AC, all); }
    D = all[id]; if (D) return D;
    var to = id === 'sting' ? 'st' : 'mu', o = all[to], dl = AC.createDelay(1), fb = gain(0.32), lp = low(2600), sh = AC.createWaveShaper(), cv = new Float32Array(1025), i;
    if (!o) { o = all[to] = { mute: low(20000), hall: AC.createGain() }; var hc = AC.createConvolver(), hp = AC.createBiquadFilter(); hc.buffer = all.room; hp.type = 'highpass'; hp.frequency.value = 220; o.mute.connect(to === 'st' ? K.sting : K.master); o.hall.connect(hp); hp.connect(hc); hc.connect(o.mute); }
    D = all[id] = { dry: gain(level), pump: AC.createGain(), echo: AC.createGain(), hall: gain(level), dirt: AC.createGain(), gate: all.gate };
    D.dry.connect(o.mute); D.pump.connect(D.dry); D.hall.connect(o.hall); for (i = 0; i < 1025; i++) cv[i] = K.tanh((i / 512 - 1) * 3.4) * 0.42; sh.curve = cv; D.dirt.connect(sh); sh.connect(D.dry);     // dirt: the bass, pushed until it growls
    dl.delayTime.value = 45 / bpm; D.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(D.dry);
    return D;
  }
  function osc(type, fr, t, end, det) { var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); if (det) o.detune.value = det; o.start(t); o.stop(end); return o; }
  function gain(v) { var g = AC.createGain(); g.gain.value = v; return g; }
  function low(fr, q) { var l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = fr; l.Q.value = q || 0.5; try { l.frequency.automationRate = l.detune.automationRate = 'k-rate'; } catch (e) {} return l; }   // k-rate: inaudible, and a good part of the processor time
  // voice output: dry, echo, room. When `src`, the voice's last source, ends, the branch is unplugged: a finished voice left connected is pulled through every block until the garbage collector comes by
  function send(src, g, dest, echo, hall) {
    var all = [g], e, h; g.connect(dest); if (echo) { e = gain(echo); g.connect(e); e.connect(D.echo); all.push(e); } if (hall) { h = gain(hall); g.connect(h); h.connect(D.hall); all.push(h); }
    src.onended = function () { all.forEach(function (n) { try { n.disconnect(); } catch (x) {} }); };
  }
  // attack, decay to sus, hold, release, and all the way down to nothing: returns when it is safe to stop
  function env(g, t, a, pk, d, sus, hold, rel) {
    hold = Math.max(hold, a + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(pk * sus, t + a + d); g.gain.setValueAtTime(pk * sus, t + hold);
    g.gain.exponentialRampToValueAtTime(pk * 0.002, t + hold + rel); g.gain.linearRampToValueAtTime(0, t + hold + rel + 0.01); return t + hold + rel + 0.015;
  }

  /* ---------------------------------------------------------------- the voices (tune.js has their cousins) */
  function lead(m, t, dur) {                                                  // the singer: two saws and a square an octave under, a filter that opens as it leans in, late vibrato, a short glide
    var g = AC.createGain(), lp = low(1500, 1.6), end = env(g, t, 0.012, 0.125 * m.vel * MIX.lead, 0.16, 0.8, dur * 0.92, 0.08), n = m.n + X, fr = f(n), vg = null, o;
    lp.frequency.setValueAtTime(1500, t); lp.frequency.linearRampToValueAtTime(Math.min(6000, 3200 + fr * 2), t + 0.04); lp.frequency.exponentialRampToValueAtTime(2400 + fr, t + Math.max(0.12, dur));
    if (dur > 0.35) { vg = AC.createGain(); vg.gain.setValueAtTime(0, t + 0.18); vg.gain.linearRampToValueAtTime(15, t + 0.5); osc('sine', 5.6, t, end).connect(vg); }
    [['sawtooth', 1, -8, 0.55], ['sawtooth', 1, 8, 0.55], ['square', 0.5, 0, 0.26]].concat(m.up ? [['triangle', 2, 3, 0.45]] : []).forEach(function (p) {
      o = osc(p[0], fr * p[1], t, end, p[2]); var og = gain(p[3]); if (m.from) { o.frequency.setValueAtTime(f(m.from + X) * p[1], t); o.frequency.exponentialRampToValueAtTime(fr * p[1], t + 0.04); } if (vg) vg.connect(o.detune); o.connect(og); og.connect(lp); });
    lp.connect(g); send(o, g, D.dry, 0.2, 0.26);
  }
  function bell(n, t, dur, v, soft) {                                         // glass: FM at 1 : 3.5 over the plain note. soft: bowed rather than struck
    var g = AC.createGain(), fr = f(n + X), end = env(g, t, soft ? 0.03 : 0.004, 0.1 * v * (soft ? MIX.glass : MIX.bell), soft ? 0.2 : 0.7, soft ? 0.75 : 0.35, dur * 0.9, soft ? 0.18 : 0.6), c = osc('sine', fr, t, end), m = osc('sine', fr * 3.5, t, end), mg = AC.createGain(), o = osc('triangle', fr, t, end, 4), og = gain(0.8);
    mg.gain.setValueAtTime(fr * (soft ? 0.9 : 2.4), t); mg.gain.exponentialRampToValueAtTime(fr * 0.15, t + 0.35); m.connect(mg); mg.connect(c.frequency); c.connect(g); o.connect(og); og.connect(g); send(c, g, D.dry, 0.3, 0.45);
  }
  function brass(notes, t, dur, v, stab) {                                    // brass: saws behind a filter that blats open
    var g = AC.createGain(), lp = low(500, 1.8), pk = (stab ? 0.05 * MIX.stab : 0.12 * MIX.brass) * v, end = env(g, t, 0.018, pk, 0.12, 0.72, dur * 0.92, 0.1), top = stab ? 3400 : 2900, o;
    lp.frequency.setValueAtTime(420, t); lp.frequency.exponentialRampToValueAtTime(top, t + 0.045); lp.frequency.exponentialRampToValueAtTime(top * 0.4, t + Math.max(0.12, dur));
    notes.forEach(function (n) { [-8, 7].forEach(function (d) { o = osc('sawtooth', f(n + X), t, end, d); o.connect(lp); }); }); lp.connect(g); send(o, g, D.dry, stab ? 0.1 : 0.1, 0.32);
  }
  function bass(n, t, dur, v, slow) {                                         // the engine: two saws and a filter that snaps, through the dirt; a clean sine to stand on
    var g = AC.createGain(), sg = AC.createGain(), lp = low(300, 4), fr = f(n + X), end = env(g, t, 0.004, 0.42 * v * MIX.bass, slow ? 0.6 : 0.1, slow ? 0.6 : 0.6, dur, 0.04), e2 = env(sg, t, 0.006, 0.17 * v * MIX.sub, 0.1, 0.8, dur, 0.04), o;
    lp.frequency.setValueAtTime(slow ? 700 : 2500 * v + 300, t); lp.frequency.exponentialRampToValueAtTime(slow ? 260 : 420, t + (slow ? 1.2 : 0.13));
    osc('sawtooth', fr, t, end, -7).connect(lp); o = osc('sawtooth', fr, t, end, 7); o.connect(lp); lp.connect(g); send(o, g, D.dirt); o = osc('sine', fr < 50 ? fr * 2 : fr, t, e2); o.connect(sg); send(o, sg, D.dry);
  }
  function pad(notes, t, dur, v) {                                            // four pairs of saws a hair apart, spread left and right, behind a slow swell of the filter
    [-1, 1].forEach(function (side) {
      var g = AC.createGain(), lp = low(700, 0.8), end = env(g, t, 0.1, 0.022 * v * MIX.pad, 0.3, 0.9, dur, 0.3), p = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(), o; if (p.pan) p.pan.value = side * 0.65;
      lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1800, t + dur * 0.6); lp.frequency.linearRampToValueAtTime(850, t + dur + 0.3);
      notes.forEach(function (n, k) { o = osc('sawtooth', f(n + X), t, end, side * (6 + k)); o.connect(lp); }); lp.connect(g); g.connect(p); send(o, p, D.pump, 0, 0.32);
    });
  }
  function seq(m, t, dur, i) {                                                // the sequencer: one short square a semiquaver, answering itself across the stereo, or going round like a rotor
    var g = AC.createGain(), lp = low(2600, 2), end = env(g, t, 0.003, 0.034 * m.vel * MIX.seq, 0.07, 0.25, dur * 0.7, 0.05), p = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(), o = osc('square', f(m.n + X), t, end);
    if (p.pan) p.pan.value = m.rot ? 0.8 * Math.sin(i * Math.PI / 6) : i % 2 ? 0.45 : -0.45; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(800, t + 0.11); o.connect(lp); lp.connect(g); g.connect(p); send(o, p, D.pump, 0.22, 0);
  }
  function burst(t, dur, pk, type, fr, q) { var s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = K.noise(); fl.type = type; fl.frequency.value = fr; fl.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.001); g.gain.exponentialRampToValueAtTime(pk * 0.002, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.005); s.connect(fl); fl.connect(g); send(s, g, D.dry); s.start(t, Math.random() * 0.1); s.stop(t + dur + 0.01); }
  function thud(t, f0, f1, fall, dur, pk, type) { var g = AC.createGain(), o = osc(type, f0, t, t + dur + 0.02); o.frequency.exponentialRampToValueAtTime(f1, t + fall); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.002); g.gain.exponentialRampToValueAtTime(pk * 0.002, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.01); o.connect(g); send(o, g, D.dry); }
  function plate(t, fr, q, pk) { var s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = gain(pk); s.buffer = D.gate; bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; s.connect(bp); bp.connect(g); send(s, g, D.dry); s.start(t + 0.012); }
  function kick(t, v) { v *= MIX.kick; thud(t, 165, 46, 0.065, 0.2, 0.52 * v, 'sine'); burst(t, 0.018, 0.2 * v, 'highpass', 1900, 0.7); }
  function snare(t, v) { v *= MIX.snare; burst(t, 0.12, 0.26 * v, 'bandpass', 2100, 0.5); if (v < 0.9) return; thud(t, 230, 165, 0.04, 0.12, 0.24 * v, 'triangle'); plate(t, 1600, 0.5, 0.15 * v); }
  function tom(t, fr, v) { v *= MIX.tom; thud(t, fr * 1.7, fr, 0.08, 0.26, 0.34 * v, 'sine'); burst(t, 0.03, 0.1 * v, 'bandpass', 900, 0.7); plate(t, fr * 3, 0.8, 0.17 * v); }
  function hat(t, v, open) { burst(t, open ? 0.15 : 0.04, 0.075 * v * MIX.hat, 'highpass', open ? 6800 : 8000, 0.7); }
  function crash(t, v) { var s = K.loopNoise(), hp = AC.createBiquadFilter(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 4800; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13 * v * MIX.crash, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0003, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 1.72); s.connect(hp); hp.connect(g); send(s, g, D.dry, 0, 0.2); s.start(t, Math.random() * 2); s.stop(t + 1.75); }
  function rise(t, dur) { var s = K.loopNoise(), bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(6500, t + dur); g.gain.setValueAtTime(0.0003, t); g.gain.exponentialRampToValueAtTime(0.12 * MIX.rise, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur + 0.03); s.connect(bp); bp.connect(g); send(s, g, D.dry, 0, 0.2); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05); }

  var ONLY = null;                                                            // test hook: Riff.nybossSolo('lead') renders one part ('drums', 'back' = all but the tunes, 'calm' = all but the drums)
  function on(p) { return !ONLY || ONLY === p || (ONLY === 'calm' && p !== 'drums') || (ONLY === 'back' && p !== 'lead' && p !== 'bell' && p !== 'glass' && p !== 'brass'); }
  function play(s, t, q, i, hard) {
    if (s.ld && on('lead')) s.ld.forEach(function (m) { lead(m, t, m.len * q); });
    if (s.dc && on('glass')) s.dc.forEach(function (m) { bell(m.n, t, m.len * q, m.vel, true); });
    if (s.bl && on('bell')) s.bl.forEach(function (m) { bell(m.n, t, m.len * q, m.vel); });
    if (s.br && on('brass')) s.br.forEach(function (m) { brass([m.n, m.n - 12], t, m.len * q, m.vel); });
    if (s.st && on('stab')) brass(s.st.n, t, s.st.len * q, s.st.vel, true);
    if (s.ba && on('bass')) bass(s.ba.n, t, s.ba.len * q, s.ba.vel, s.ba.slow);
    if (s.pd && on('pad')) pad(s.pd.n, t, s.pd.len * q, s.pd.vel);
    if (s.sq && on('seq')) seq(s.sq, t, q, i);
    if (s.pump) { D.pump.gain.setTargetAtTime(0.4, t, 0.01); D.pump.gain.setTargetAtTime(1, t + 0.07, 0.08); }
    if (!on('drums')) return;
    if (s.kk) kick(t, s.kk); else if (hard && s.hh && i % 4 === 3) kick(t, 0.55);
    if (s.sn) snare(t, s.sn); if (s.tm) tom(t, s.tm, 0.95); if (s.op) hat(t, s.op, true); else if (s.hh) hat(t, s.hh, false); if (s.cr) crash(t, s.cr); if (s.ri) rise(t, s.ri * q);
  }

  /* ---------------------------------------------------------------- what is playing. A place: mode, piece, step k in it, phase, seconds a step. Changes happen on bar lines only */
  var STATE = new WeakMap(), LIVE = null, PHASE = 1, BREAK = false, ASKED = null, TURN = 0;
  function clock() { return (window.performance || Date).now() / 1000; }
  function step(st, i) { return 15 / (st.b0 + (st.b1 - st.b0) * i / st.len); }                         // a rise pulls the tempo up as it goes
  function riseLen(st, n, bars) { var a = st.bpm, b = st.tempo[n], s = 0, i; for (i = 0; i < bars * 16; i++) s += 15 / (a + (b - a) * i / (bars * 16)); return s; }
  function choose(st, w, t) {                                                 // what to do about a wanted phase at the bar line t: bars of rise (0: land), or -1: not yet
    var d = w.at - t, one = riseLen(st, w.n, 1), two = riseLen(st, w.n, 2); return d < one / 2 ? 0 : d < (one + two) / 2 ? 1 : d < two + 120 / st.bpm ? 2 : -1;
  }
  function go(st, mode, name, k) { st.mode = mode; st.piece = compose(name).steps; st.k = k; }
  function land(st, n, t) { st.landed = t; st.ph = n; st.bpm = st.tempo[n]; st.key = KEY[n]; var e = compose(PH[n]).entries; go(st, 'play', PH[n], st.first ? e[(TURN * 2) % e.length] : 0); st.first = false; st.to = 0; }
  function barline(st, t) {
    var w = st.want, r; if (st.mode === 'rise' && st.k >= st.len) land(st, st.to, t);
    if (w && w.brk) { st.want = null; if (st.mode === 'rise') st.key = KEY[st.ph]; go(st, 'break', st.fresh ? 'open' : 'lull', 0); }
    else if (w && (r = choose(st, w, t)) >= 0) {
      st.want = null; if (!r) land(st, w.n, t); else { go(st, 'rise', 'rise' + w.n, 32 - r * 16); st.from = st.k; st.piece = st.piece.slice(st.k); st.k = 0; st.len = r * 16; st.to = w.n; st.key = KEY[w.n]; st.b0 = st.bpm; st.b1 = st.tempo[w.n]; st.land = t + riseLen(st, w.n, r); if (r === 1) st.one = true; }
    }
    else if (st.mode === 'none') go(st, 'break', 'open', 0);                  // asked to come in later than a rise is long: the opening until then
    if (st.mode !== 'break') st.fresh = false;
    st.bars.push({ t: t, bpm: st.mode === 'rise' ? st.b0 + (st.b1 - st.b0) * st.k / st.len : st.bpm, ph: st.to || st.ph, mode: st.mode }); if (st.bars.length > 4) st.bars.shift();
  }
  function begin(name, S) {
    var T = TEMPO[name], st = { tempo: T, ph: PHASE, bpm: T[PHASE], key: KEY[PHASE], want: null, bars: [], first: true, fresh: true, to: 0, k: 0, len: 32, mode: 'none', piece: [], b0: T[PHASE], b1: T[PHASE], od: 0 };
    if (!S.offline) { LIVE = st; muffle(0); quiet(0); if (BREAK) st.want = { brk: true }; else { st.want = { n: PHASE, at: ASKED && ASKED.secs !== null ? S.nextT + ASKED.secs - (clock() - ASKED.t) : S.nextT + riseLen(st, PHASE, 2) }; } ASKED = null; }
    STATE.set(AC, st); return st;
  }
  function later(st) { return st.t + (16 - st.k % 16) % 16 * (st.mode === 'rise' ? step(st, st.k) : 15 / st.bpm); }      // the next bar line that is still ours to decide
  function ask(st, n, secs) {                                                 // -> the audio time at which phase n lands
    var t = later(st), r;
    if (!st.want && st.mode === 'rise' && st.to === n) return st.land;
    if (!st.want && st.mode === 'play' && st.ph === n) return st.landed;
    if (!st.want || st.want.n !== n) st.want = { n: n, at: secs === null ? t + riseLen(st, n, 2) : AC.currentTime + secs };
    for (r = 0; r < 4000 && choose(st, st.want, t) < 0; r++) t += 240 / st.bpm; r = choose(st, st.want, t); return t + (r > 0 ? riseLen(st, n, r) : 0);
  }
  function run(name, S) {
    var st, s, q, od, hard = name === 'nyboss2';
    K = R.kit(); AC = K.AC; st = STATE.get(AC); if (S.step === 0 || !st) st = begin(name, S); st.t = S.nextT;
    if (S.offline && (od = Math.round(S.dread * 10)) !== st.od) { st.od = od; if (od === 7) st.want = { brk: true }; else if (od) { st.want = null; st.want = { n: (od - 1) % 3 + 1, at: od < 4 ? later(st) + riseLen(st, od, 2) : 0 }; if (st.mode === 'none') { st.ph = (od - 1) % 3 + 1; st.bpm = st.tempo[st.ph]; st.want.at = od < 4 ? st.t + riseLen(st, od, 2) : 0; } } }   // tests drive an offline render by its dread: 0.1-0.3 rise to a phase, 0.4-0.6 land on it, 0.7 the break
    if (S.offline && SCRIPT) while (SCRIPT.length && SCRIPT[0][0] <= S.now) { od = SCRIPT.shift(); st.want = od[1] === 'break' ? (st.mode === 'break' ? null : { brk: true }) : { n: od[1], at: od[2] === null ? later(st) + riseLen(st, od[1], 2) : od[0] + od[2] }; }      // or by the calls of a real fight, written down
    while (S.nextT < S.now + 0.3) {
      if (st.k % 16 === 0) { if (st.mode !== 'rise' && st.k >= st.piece.length) st.k = 0; barline(st, S.nextT); }
      q = st.mode === 'rise' ? step(st, st.k) : 15 / st.bpm;
      if (S.nextT >= S.now - 0.05) { enter(st.mode === 'rise' ? st.to : st.ph, st.tempo[st.to || st.ph], MIX.bus[st.to || st.ph]); X = st.key; s = st.piece[st.k]; if (st.one && st.k === 0) { rise(S.nextT, 16 * q); st.one = false; } play(s, S.nextT, q, st.k, hard && st.mode === 'play'); }   // a stalled tab: what is already late is dropped
      S.nextT += q; S.step++; st.k++;
    }
    st.t = S.nextT; if (!S.offline) { PHASE = st.to || st.ph; BREAK = st.mode === 'break' && !(st.want && st.want.n); }
  }
  function mine() { return R.playing && TEMPO[R.style] && LIVE && LIVE.t && AC ? LIVE : null; }
  function muffle(v) { var d = AC && DESKS.get(AC); if (d && d.mu) { d.mu.mute.frequency.cancelScheduledValues(AC.currentTime); d.mu.mute.frequency.setTargetAtTime(20000 * Math.pow(0.018, Math.max(0, Math.min(1, +v || 0))), AC.currentTime, 0.08); } }
  Object.keys(TEMPO).forEach(function (name) {
    R.addStyle(name, { dreadful: false, schedule: function (S) { run(name, S); }, info: function () {
      return { bpm: TEMPO[name].slice(1), phases: [1, 2, 3].map(function (n) { var c = compose(PH[n]), q = 240 / TEMPO[name][n]; return { bars: c.steps.length / 16, loopSeconds: +(c.steps.length / 16 * q).toFixed(2), sections: c.names.map(function (s) { return { name: s.name, bar: s.bar, seconds: +(s.bar * q).toFixed(1) }; }) }; }) }; } });
  });
  R.nybossPhase = function (n, secs) {
    n = Math.max(1, Math.min(3, Math.round(+n) || 1)); secs = typeof secs === 'number' && isFinite(secs) ? Math.max(0, secs) : null; var st = mine(), t = clock();
    if (st) { t = ask(st, n, secs); PHASE = n; BREAK = false; return Math.max(0, t - AC.currentTime); }
    if (!ASKED || BREAK || PHASE !== n) { ASKED = { t: t, secs: secs }; if (n === 1) TURN += LIVE ? 1 : 0; } PHASE = n; BREAK = false;
    return Math.max(0, (ASKED.secs === null ? 480 / TEMPO.nyboss[n] : ASKED.secs) - (t - ASKED.t));
  };
  R.nybossBreak = function (go) {
    if (go === false) return R.nybossPhase(PHASE); var st = mine(); BREAK = true; ASKED = null; if (!st) return 0;
    if (st.mode === 'break') { st.want = null; return 0; } st.want = { brk: true }; return Math.max(0, later(st) - AC.currentTime);
  };
  R.nybossBeat = function () {
    var st = mine(), now, i, b, n; if (!st) return null; now = AC.currentTime; for (i = st.bars.length - 1; i > 0 && st.bars[i].t > now; i--) { } b = st.bars[i]; if (!b) return null;
    n = st.bars[i + 1] ? st.bars[i + 1].t : b.t + 240 / b.bpm; return { bpm: b.bpm, beat: Math.max(0, Math.min(3.999, 4 * (now - b.t) / (n - b.t))), next: Math.max(0, n - now), phase: b.ph, mode: b.mode };
  };
  R.nybossMuffle = function (v) { try { muffle(v); } catch (e) {} };
  var SCRIPT = null; R.nybossScript = function (l) { SCRIPT = l ? l.slice() : null; };      // test hook: [[seconds, 1 | 2 | 3 | 'break', secs | null], ..] for the next offline render
  R.nybossSolo = function (p) { ONLY = p || null; };

  /* ---------------------------------------------------------------- the stingers, on riff.js's stinger bus: they sound with the music off too */
  function quiet(v) { var d = AC && DESKS.get(AC); d = d && d.sting; if (d) [d.dry, d.hall].forEach(function (g) { g.gain.cancelScheduledValues(AC.currentTime); g.gain.setTargetAtTime(v, AC.currentTime, v ? 0.001 : 0.08); }); }       // a quick retry: the track does not come in over what is left of REJECTED!
  function sting(key) { enter('sting', 138, MIX.sting); X = key; quiet(MIX.sting); }
  R.addStinger('nybphase', function (t) {                                     // a phase won: up the chord at a run, on to a chord that has not finished with you, and something large rolling to a halt
    sting(KEY[PHASE]); K.duckFor(0, 2.1, 0.9); var q = 0.085, h = t + 6 * q;
    [[71, 0, 2], [76, 2, 2], [79, 4, 2], [83, 6, 16]].forEach(function (n) { lead({ n: n[0], vel: 1.15, up: 1 }, t + n[1] * q, n[2] * q); brass([n[0] - 12, n[0]], t + n[1] * q, n[2] * q, 0.8); });
    brass([55, 59, 64, 67], t, 5 * q, 1.1, true); bass(28, t, 5 * q, 1); kick(t, 1); snare(t + 4 * q, 0.9); brass([55, 59, 64, 67], h, 1.3, 1.2, true); pad([55, 59, 64, 71], h, 1.4, 1.5); bass(24, h, 1.2, 1); kick(h, 1.15); snare(h, 1.05); crash(h, 1.2);
    [[0.42, 185], [0.62, 139], [0.88, 104], [1.22, 78]].forEach(function (x) { tom(h + x[0], x[1], 1 - x[0] * 0.35); }); thud(h, 90, 30, 0.9, 1.5, 0.4, 'sine');
  });
  R.addStinger('nybrejected', function (t) {                                  // REJECTED!: the stamp, on the worst interval there is; his tune, gloating; and down it goes
    sting(KEY[PHASE]); K.duckFor(0, 2.7, 0.8); var q = 0.115, a = t + 0.52, e = a + 10 * q, stop = e + 1.15, g = AC.createGain(), lp = low(3000, 1.5), o;
    thud(t, 190, 48, 0.06, 0.3, 0.7, 'sine'); burst(t, 0.07, 0.45, 'lowpass', 1500, 0.7); brass([40, 46, 52, 58], t, 0.34, 1.7, true); snare(t, 1); thud(t + 0.17, 150, 45, 0.05, 0.2, 0.4, 'sine');
    [[81, 0, 3], [84, 3, 1], [81, 4, 3], [78, 7, 3]].forEach(function (n) { lead({ n: n[0] - 12, vel: 1.1 }, a + n[1] * q, n[2] * q); }); bell(63, a + 7 * q, 0.5, 0.7);
    lp.frequency.setValueAtTime(3000, e); lp.frequency.exponentialRampToValueAtTime(170, stop); g.gain.setValueAtTime(0, e); g.gain.linearRampToValueAtTime(0.1, e + 0.012); g.gain.setValueAtTime(0.1, stop - 0.2); g.gain.linearRampToValueAtTime(0, stop); lp.connect(g);
    [75, 66, 57, 47].forEach(function (n, k) { var fr = f(n + X); o = osc('sawtooth', fr, e, stop + 0.01, k * 5 - 7); o.frequency.setValueAtTime(fr, e + 0.12); o.frequency.exponentialRampToValueAtTime(fr * 0.11, stop); o.connect(lp); }); send(o, g, D.dry, 0, 0.25); thud(e + 0.02, 120, 34, 0.9, 1.1, 0.35, 'sine');
  });
  R.addStinger('nybvictory', function (t) {                                   // G major at last: the level's THEME over the last line of the tune it was made for, home, and the glass going up like everything else over the city
    sting(0); K.duckFor(0, 6.6, 1); var q = 4.08 / 48, h = t + 48 * q, i;
    [THEME[0], THEME[1], THEME[6]].forEach(function (s, b) { s.split(' ').forEach(function (tok) { var p = tok.split('.').map(Number); lead({ n: p[1], vel: 0.62 + b * 0.08, up: 1 }, t + (b * 16 + p[0]) * q, p[2] * q); }); });      // it grows, so that home is the loudest place in it
    [[62, 0, 6], [67, 6, 10], [66, 16, 12], [62, 28, 4], [67, 32, 6], [64, 38, 2], [64, 40, 4], [62, 44, 4], [67, 48, 26]].forEach(function (n) { brass([n[0], n[0] - 12], t + n[1] * q, n[2] * (n[1] === 48 ? 0.75 : 1) * q, n[1] === 48 ? 1.05 : 0.5 + n[1] * 0.006); });
    [[[55, 59, 62, 67], 31, 0, 15], [[57, 62, 66, 69], 30, 16, 15], [[55, 59, 64, 67], 28, 32, 7], [[57, 60, 62, 66], 38, 40, 7]].forEach(function (c) { brass(c[0], t + c[2] * q, c[3] * q, 0.5, true); pad(c[0], t + c[2] * q, c[3] * q, 0.8); bass(c[1], t + c[2] * q, c[3] * q, 0.55); kick(t + c[2] * q, 0.65); });
    [8, 24, 40].forEach(function (k) { snare(t + k * q, 0.55); }); [[44, 185], [45, 185], [46, 139], [47, 92]].forEach(function (x) { tom(t + x[0] * q, x[1], 0.75); });
    lead({ n: 83, vel: 1.1, up: 1 }, h, 1.5); lead({ n: 79, vel: 0.8 }, h, 0.9); brass([55, 59, 62, 67, 71], h, 0.8, 1.4, true); pad([55, 59, 62, 64, 71], h, 1.6, 2.6); pad([55, 59, 62, 64, 71], h + 1.7, 0.7, 1.3); bass(31, h, 1.1, 1); bass(31, h + 1.15, 1, 0.4, 1); kick(h, 1.2); snare(h, 1.1); crash(h, 1.3); thud(h, 98, 49, 0.3, 1.2, 0.35, 'sine');
    [79, 83, 86, 88, 91, 95].forEach(function (n, k) { bell(n, h + 0.2 + k * 0.12, 0.35, 0.7 - k * 0.06); }); for (i = 1; i < 9; i++) thud(h + i * 0.09, 100, 98, 0.05, 0.2, 0.26 * (1 - i / 10), 'sine');
  });
})();
