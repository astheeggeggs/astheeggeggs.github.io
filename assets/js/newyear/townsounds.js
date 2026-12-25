/* =============================================================================
   newyear/townsounds.js: what the usual town sounds like while it is dressed as Vice-Chancellor City. window.NYTownSounds = function (T, ctx) -> part.
   Contract: .dev/newyear/SOUND.md. Every sound is synthesised here on the shared engine (fpsfx.js: FPSFX.add, names nyt.*); there is no second engine.

     part = { steps: [fn, ..], update(st), off(),          as .dev/newyear/TOWN.md has it; st = { t, dt, camera, player, dread, endgame, running }
              cue(event, a, b) -> true if it is dealt with, so that the caller leaves out the blip it would have made
              log }                                        for the tests: set it to [] and every play is written down
     NYTownSounds.on       the part that is up (null before its last step, after off(), and for good once the endgame begins): what quest.js calls
     NYTownSounds.NAMES    every name it adds

   To load it (newyear.js, the town's Sunday best): PARTS.townsounds = 'NYTownSounds' as the last part, and a line for it in LINES. The steps only render
   buffers. They need no key press: before one they render for 48 kHz with an OfflineAudioContext, and FPSFX keeps buffers by sample rate for every context.
   From ctx it uses scene places, placeAt, mx, props, markers.. as the other parts do, and state(), which quest.js puts there:
     state() -> { p: pstate, driving, dive, boxed, snake }  the same object every time; without it there are no footsteps, and the rest works

   Events (quest.js -> cue)      what is heard
     arrive                      the signs strike and catch
     jump, land                  a rising pair of notes and some cloth; two feet on whatever is there
     open target, close target   a department: latch, hinge, shop bell, then the door to. A colleague: two notes up, then down. A reviewer's demand: nothing, 'caught' has it
     page                        the rest of the text is asked for
     fact n, of                  the reward: an arpeggio, higher from the fifth on, in the minor when the score is; the last one has something under it
     rebut b                     a manuscript slapped down and two notes up; then he goes off grumbling, from where he is
     caught b                    the rubber stamp, and two notes down
     toast                       a tick, only if nothing else has just played
     dive, splash, climb         up over the rim; bubbles after the engine's own 'splash'; out again, dripping, and wet shoes for a while
     hush, end                   the shooter or the cave is starting; the fight is starting (never comes back)
   By itself, from update(): footsteps by surface on his own walk cycle, the reviewers' shoes near him, one of them noticing him (not in Snake's town, which has '!'),
   the cardboard box, a bush brushed, a link followed, tubes that fail as dread rises, and the loops: neon, the Server Room, fountain, lake, palms, air, and what
   takes their place as dread rises.

   The music button: loops and footsteps follow ctx.musicWanted(), the rest answers something that happened and plays as the blips did.
   ============================================================================= */
(function () {
  'use strict';
  var F = window.FPSFX, L = F && F.lib, NAMES = [];
  /* ------------------------------------------------------------ the sounds. Notes are in the score's key, G */
  // the rendered peak of each, set so that its loudest 400 ms sits where the comment says (K-weighted, LUFS; the score runs at about -13.7): .dev/tmp/nysound/town/render.mjs
  var LEVEL = { 'nyt.step.pave': .3588, 'nyt.step.road': .2232, 'nyt.step.grass': .2417, 'nyt.step.board': .3587, 'nyt.squelch': .1455, 'nyt.heel': .3922, 'nyt.rustle': .1055, 'nyt.jump': .2861, 'nyt.land': .4344, 'nyt.box': .3027, 'nyt.door': .5023, 'nyt.shut': .3748, 'nyt.talk': .2932, 'nyt.bye': .2979, 'nyt.page': .2018, 'nyt.link': .2614, 'nyt.toast': .2633, 'nyt.fact': .3400, 'nyt.facts': .3510, 'nyt.rebut': .3883, 'nyt.off': .2346, 'nyt.ahem': .2681, 'nyt.caught': .4761, 'nyt.dive': .2517, 'nyt.glug': .1329, 'nyt.climb': .2017, 'nyt.arrive': .2680, 'nyt.zap': .2784, 'nyt.neon': .09, 'nyt.server': .0815, 'nyt.fountain': .0956, 'nyt.lake': .0942, 'nyt.palms': .0872, 'nyt.air': .0397, 'nyt.uneasy': .1077 };
  // d.half: made at double speed and played at half, for half the memory. What has notes and little above 6 kHz can have it
  var HALF = {};
  function def(name, d) {
    name = 'nyt.' + name; d.level = LEVEL[name] || 0.1; if (d.half) { HALF[name] = 1; var make = d.make; d.len *= 0.5; d.make = function (c) { c.sr *= 0.5; try { make(c); } finally { c.sr /= 0.5; } }; }
    if (F.add(name, d) || F.has(name)) NAMES.push(name);
  }
  function noise(c, len, type, f, q, e, t0, g) { var b = L.white(c, len); L.filt(c, b, type, f, q); L.amp(c, b, e); L.add(c, b, t0, g); }
  function thud(c, f0, f1, tau, t0, g) { var b = L.tone(c, tau * 5, 'sin', L.env([0, f0, tau * 1.5, f1], true)); L.amp(c, b, L.perc(0.002, tau)); L.add(c, b, t0, g); }
  // a wooden bar under a soft mallet: the note, its high partial for a moment, and the knock
  function bar(c, f, t0, g, tau) {
    var b = L.tone(c, tau * 5, 'sin', f); L.amp(c, b, L.perc(0.002, tau)); L.add(c, b, t0, g);
    var h = L.tone(c, tau * 1.2, 'sin', f * 3.94); L.amp(c, h, L.perc(0.001, tau * 0.18)); L.add(c, h, t0, g * 0.22);
    noise(c, 0.012, 'bp', 1400, 1, L.perc(0.0005, 0.003), t0, g * 0.25);
  }
  function chime(c, f, t0, g, tau) { L.add(c, L.modes(c, tau * 4, f, [1, 2.003, 2.76], [1, 0.3, 0.16], [tau, tau * 0.5, tau * 0.2]), t0, g); }
  function drop(c, f, t0, g) { var b = L.tone(c, 0.05, 'sin', L.env([0, f, 0.05, f * 1.9], true)); L.amp(c, b, L.perc(0.003, 0.012)); L.add(c, b, t0, g); }
  // a throat, no words: [t, length, f0 from, f0 to, vowels] ..
  function throat(c, list, scale) {
    list.forEach(function (n) {
      var v = L.voice(c, n[1], { f0: L.env([0, n[2], n[1], n[3]], true), vowel: vowels(n[4], n[1]), scale: scale, tilt: 1700, breath: 0.35, rattle: { r: 38, d: 0.35 }, amp: L.env([0, 0, 0.025, 1, n[1] * 0.6, 0.75, n[1], 0]) });
      L.lp1(c, v, 3800); L.add(c, v, n[0], n[5] || 1);
    });
  }
  // formant() asks for four frequencies at a time: a straight path between two of these mouths
  var MOUTH = { uh: [640, 1190, 2390, 3300], er: [490, 1350, 1690, 3300], u: [300, 870, 2240, 3300], m: [260, 900, 2100, 3000] };
  function vowels(pair, len) { var a = MOUTH[pair[0]], b = MOUTH[pair[1]], o = [0, 0, 0, 0]; return function (t) { var u = L.clamp(t / len, 0, 1); for (var i = 0; i < 4; i++) o[i] = a[i] + (b[i] - a[i]) * u; return o; }; }
  // the notes of a fact: 0 to 6, each a step of G A B D E higher than the one before; 7 to 9 the same in the minor
  var FACT = [[392, 494, 587, 784], [440, 587, 659, 880], [494, 659, 784, 988], [587, 784, 880, 1175], [659, 880, 988, 1319], [784, 988, 1175, 1568], [880, 1175, 1319, 1760], [392, 466, 587, 784], [466, 587, 698, 932], [587, 784, 932, 1175]];

  function sounds() {
    /* --- feet: the heel, the sole a moment later, and what is under them */
    def('step.pave', { use: 'his step on wet paving', len: 0.15, variants: 4, vary: 0.7, gate: 0, poly: 3, make: function (c) {
      var k = c.rs(0.88, 1.14); L.add(c, L.modes(c, 0.07, 236 * k, [1, 2.3, 3.9], [1, 0.45, 0.15], [0.014, 0.009, 0.005]), 0.003, 0.5);
      noise(c, 0.05, 'bp', 850 * k, 0.8, L.perc(0.0015, 0.011), 0, 0.6); noise(c, 0.1, 'bp', c.rs(900, 1300), 0.7, L.perc(0.012, 0.022), c.rs(0.034, 0.05), 0.3); thud(c, 95, 64, 0.018, 0.005, 0.3); L.lp1(c, c.out, 3000);
    } });
    def('step.road', { use: 'his step on the wet road', len: 0.17, variants: 4, vary: 0.7, gate: 0, poly: 3, make: function (c) {
      var k = c.rs(0.9, 1.12); noise(c, 0.05, 'bp', 760 * k, 0.8, L.perc(0.0015, 0.011), 0, 0.55); thud(c, 90, 60, 0.02, 0.005, 0.3);
      noise(c, 0.14, 'bp', L.env([0, 1000 * k, 0.12, 1500], true), 0.8, L.perc(0.018, 0.03), 0.012, 0.5); drop(c, c.rs(520, 800), c.rs(0.07, 0.12), 0.16); L.lp1(c, c.out, 3000);
    } });
    def('step.grass', { use: 'his step on the lawn', len: 0.17, variants: 4, vary: 0.8, gate: 0, poly: 3, make: function (c) {
      noise(c, 0.15, 'bp', L.env([0, c.rs(620, 800), 0.13, 1250], true), 0.7, L.perc(0.022, 0.03), 0, 0.8); thud(c, 82, 52, 0.022, 0.004, 0.55);
      var k = L.crinkle(c, 0.14, L.env([0, 320, 0.13, 60]), 0.0016); L.filt(c, k, 'bp', 1900, 0.8); L.amp(c, k, L.perc(0.02, 0.035)); L.add(c, k, 0.01, 0.35);
    } });
    def('step.board', { use: 'his step on the boards by the lake', len: 0.17, variants: 4, vary: 0.8, gate: 0, poly: 3, make: function (c) {
      var k = c.rs(0.86, 1.16); L.add(c, L.modes(c, 0.15, 148 * k, [1, 1.94, 3.1, 4.6], [1, 0.6, 0.3, 0.14], [0.036, 0.022, 0.013, 0.008]), 0.002, 0.7); noise(c, 0.03, 'bp', 1500, 0.7, L.perc(0.0008, 0.007), 0, 0.6); noise(c, 0.06, 'bp', 1800, 0.7, L.perc(0.008, 0.014), 0.04, 0.3);
      if (c.v === 2) { var q = L.tone(c, 0.09, 'saw', L.env([0, 250, 0.09, 310], true), { jit: 0.06, jr: 60 }); L.filt(c, q, 'bp', 880, 3); L.amp(c, q, L.env([0, 0, 0.03, 1, 0.09, 0])); L.add(c, q, 0.06, 0.12); }       // this one creaks
    } });
    def('squelch', { use: 'a shoe that has been in a fountain', len: 0.16, variants: 3, vary: 1.2, gate: 0.05, poly: 2, make: function (c) { L.squelch(c, 0, 0.13, c.rs(420, 560), c.rs(240, 330), 0.04, 1); drop(c, c.rs(330, 460), 0.07, 0.35); } });
    def('heel', { use: 'a reviewer\'s good shoes, near by', len: 0.1, variants: 3, vary: 1, gate: 0.05, poly: 3, make: function (c) {
      var k = c.rs(0.9, 1.14); L.add(c, L.modes(c, 0.08, 410 * k, [1, 2.1, 3.3], [1, 0.4, 0.12], [0.015, 0.009, 0.005]), 0.002, 0.55); noise(c, 0.04, 'bp', 1500 * k, 0.9, L.perc(0.001, 0.008), 0, 0.55); noise(c, 0.04, 'bp', 1300, 0.8, L.perc(0.005, 0.01), 0.045, 0.3); thud(c, 125, 90, 0.012, 0.004, 0.2);
    } });
    def('rustle', { use: 'a bush brushed in passing', len: 0.3, variants: 2, vary: 1.5, gate: 0.45, poly: 1, make: function (c) { var k = L.crinkle(c, 0.28, L.env([0, 200, 0.1, 700, 0.28, 120]), 0.0022); L.filt(c, k, 'bp', c.rs(1300, 1800), 0.7); L.amp(c, k, L.env([0, 0, 0.07, 1, 0.28, 0])); L.add(c, k, 0, 1); } });

    /* --- the man */
    def('jump', { use: 'he jumps: up', len: 0.34, variants: 3, vary: 0.3, gate: 0.1, poly: 1, half: 1, make: function (c) { noise(c, 0.2, 'bp', L.env([0, 480, 0.17, 1500], true), 1.1, L.env([0, 0, 0.05, 1, 0.2, 0]), 0, 0.3); bar(c, 587, 0, 0.7, 0.035); bar(c, [784, 698, 880][c.v], 0.055, 0.8, 0.05); } });
    def('land', { use: 'he lands: down (his step on what is there goes with it)', len: 0.24, variants: 2, vary: 0.6, gate: 0.1, poly: 1, make: function (c) { thud(c, 160, 72, 0.035, 0, 0.8); noise(c, 0.06, 'bp', 1100, 0.5, L.perc(0.002, 0.015), 0, 0.6); thud(c, 130, 62, 0.022, c.rs(0.028, 0.045), 0.5); noise(c, 0.14, 'bp', 760, 0.8, L.env([0, 0, 0.04, 1, 0.14, 0]), 0.03, 0.14); } });
    def('box', { use: 'the cardboard box comes down over him (0), goes up (1)', len: 0.26, variants: 2, vary: 0.5, gate: 0.2, poly: 1, make: function (c) {
      if (c.v) { noise(c, 0.2, 'bp', L.env([0, 420, 0.18, 1000], true), 1.2, L.env([0, 0, 0.09, 1, 0.2, 0]), 0, 0.8); L.add(c, L.modes(c, 0.08, 190, [1, 1.7], [1, 0.5], [0.02, 0.01]), 0.02, 0.4); return; }
      L.add(c, L.modes(c, 0.16, 118, [1, 1.62, 2.4, 3.7], [1, 0.7, 0.4, 0.2], [0.035, 0.024, 0.014, 0.008]), 0.01, 1); noise(c, 0.07, 'lp', 1200, 0.7, L.perc(0.001, 0.016), 0.01, 0.8); noise(c, 0.1, 'bp', 1100, 0.8, L.perc(0.01, 0.025), 0.07, 0.2);
    } });

    /* --- doors, colleagues, paper */
    def('door', { use: 'F at a department: latch, hinge, shop bell', len: 1.2, vary: 0.3, gate: 0.2, poly: 1, half: 1, make: function (c) {
      L.add(c, L.modes(c, 0.06, 640, [1, 1.7, 2.6], [1, 0.6, 0.25], [0.01, 0.007, 0.004]), 0, 0.4); L.add(c, L.modes(c, 0.06, 520, [1, 1.7], [1, 0.5], [0.012, 0.007]), 0.055, 0.45); noise(c, 0.02, 'bp', 1500, 1, L.perc(0.0005, 0.004), 0.055, 0.25);
      var q = L.tone(c, 0.18, 'saw', L.env([0, 128, 0.18, 190], true), { jit: 0.05, jr: 50 }); L.filt(c, q, 'bp', 700, 2.5); L.amp(c, q, L.env([0, 0, 0.06, 1, 0.18, 0])); L.add(c, q, 0.07, 0.16);
      [[0.19, 1], [0.28, 0.7], [0.35, 0.8]].forEach(function (k, i) { var b = L.modes(c, 1.2 - k[0], 1175 * (1 + 0.002 * i), [1, 2, 2.76, 5.4], [1, 0.5, 0.35, 0.15], [0.3, 0.18, 0.1, 0.04]); L.amp(c, b, L.env([0, 1, 0.7 - 0.1 * i, 0.7, 0.84, 0])); L.add(c, b, k[0], 0.18 * k[1]); });      // a real little bell: it swings, and rings on
    } });
    def('shut', { use: 'the department\'s door closes', len: 0.36, vary: 0.4, gate: 0.2, poly: 1, make: function (c) { thud(c, 128, 88, 0.04, 0.004, 0.4); L.add(c, L.modes(c, 0.16, 172, [1, 1.9, 3.1], [1, 0.6, 0.25], [0.034, 0.02, 0.011]), 0, 0.8); noise(c, 0.04, 'bp', 1200, 0.6, L.perc(0.001, 0.009), 0, 0.5); L.add(c, L.modes(c, 0.05, 820, [1, 1.7, 2.6], [1, 0.6, 0.3], [0.01, 0.006, 0.004]), 0.05, 0.4); } });
    def('talk', { use: 'a colleague is spoken to', len: 0.3, variants: 3, vary: 0, gate: 0.1, poly: 1, half: 1, make: function (c) { bar(c, [494, 494, 440][c.v], 0, 0.7, 0.032); bar(c, [587, 659, 587][c.v], 0.07, 0.8, 0.045); } });
    def('bye', { use: 'a dialogue closes', len: 0.32, variants: 3, vary: 0, gate: 0.1, poly: 1, half: 1, make: function (c) { bar(c, [392, 440, 392][c.v], 0, 0.7, 0.032); bar(c, [294, 294, 330][c.v], 0.07, 0.8, 0.05); } });
    def('page', { use: 'the rest of the text at once', len: 0.2, variants: 2, vary: 0.8, gate: 0.1, poly: 1, make: function (c) { var k = L.crinkle(c, 0.17, L.env([0, 1500, 0.06, 2600, 0.17, 300]), 0.0012); L.filt(c, k, 'bp', L.env([0, 1100, 0.15, 2100], true), 0.8); L.amp(c, k, L.env([0, 0, 0.05, 1, 0.17, 0])); L.add(c, k, 0, 1); } });
    def('link', { use: 'a link is followed', len: 0.3, variants: 2, vary: 0, gate: 0.1, poly: 1, half: 1, make: function (c) { noise(c, 0.015, 'bp', 1300, 1, L.perc(0.0005, 0.004), 0, 0.5); bar(c, [587, 659][c.v], 0.01, 0.6, 0.03); bar(c, [880, 988][c.v], 0.075, 0.7, 0.045); } });
    def('toast', { use: 'a line of text comes up, if nothing else has just been heard', len: 0.14, vary: 0.5, gate: 0.2, poly: 1, make: function (c) { bar(c, 784, 0, 0.6, 0.022); noise(c, 0.05, 'bp', 1200, 0.8, L.perc(0.004, 0.012), 0, 0.3); } });

    /* --- the reward */
    def('fact', { use: 'a fact found: 0 to 6 in the major, a step higher each time; 7 to 9 in the minor', len: 0.85, variants: 10, vary: 0, gate: 0.2, poly: 1, half: 1, make: function (c) {
      var n = FACT[c.v]; n.forEach(function (f, i) { bar(c, f, i * 0.075, 0.55 + i * 0.1, 0.06 + i * 0.012); chime(c, f, i * 0.075, 0.14 + i * 0.07, 0.08 + i * 0.03); }); chime(c, n[3], 0.32, 0.22, 0.125);
    } });
    def('facts', { use: 'the last fact', len: 1.8, vary: 0, gate: 1, poly: 1, half: 1, make: function (c) {
      [392, 494, 587, 784, 988, 1175].forEach(function (f, i) { bar(c, f, i * 0.07, 0.6, 0.07); chime(c, f, i * 0.07, 0.2 + i * 0.03, 0.12 + i * 0.03); }); chime(c, 784, 0.5, 0.3, 0.22);
      var a = L.tone(c, 1.2, 'sin', 98), b = L.tone(c, 1.2, 'sin', 103.8), h = L.tone(c, 1.2, 'tri', 196); L.mixIn(a, b, 0.8); L.mixIn(a, h, 0.25); L.amp(c, a, L.env([0, 0, 0.35, 1, 0.8, 0.7, 1.2, 0])); L.add(c, a, 0.6, 0.75);
    } });

    /* --- the reviewers */
    def('rebut', { use: 'a rebuttal lands: the manuscript, then two notes, a fifth up', len: 0.48, variants: 2, vary: 0.1, gate: 0.1, poly: 2, make: function (c) {
      noise(c, 0.06, 'bp', 1050, 0.6, L.perc(0.001, 0.013), 0, 0.6); thud(c, 190, 95, 0.022, 0, 0.45); var k = L.crinkle(c, 0.13, 1400, 0.0011); L.filt(c, k, 'bp', 1800, 0.8); L.amp(c, k, L.perc(0.01, 0.035)); L.add(c, k, 0.012, 0.25);
      bar(c, [784, 659][c.v], 0.03, 0.6, 0.045); bar(c, [1175, 988][c.v], 0.14, 0.7, 0.07);
    } });
    def('off', { use: 'and he goes off grumbling', len: 0.56, variants: 2, vary: 1.4, gate: 0.4, poly: 2, rate: 16000, make: function (c) {
      var p = [0.9, 1.1][c.v], s = [0.9, 1.02][c.v]; throat(c, [[[0, 0.12, 150 * p, 165 * p, ['m', 'uh']], [0.14, 0.42, 158 * p, 82 * p, ['uh', 'u']]], [[0, 0.09, 170 * p, 160 * p, ['uh', 'uh']], [0.12, 0.09, 150 * p, 140 * p, ['uh', 'uh'], 0.8], [0.24, 0.3, 135 * p, 84 * p, ['uh', 'm'], 0.8]]][c.v], s);
    } });
    def('ahem', { use: 'a reviewer has noticed him', len: 0.44, variants: 3, vary: 1, gate: 2.5, poly: 1, rate: 16000, make: function (c) {
      var p = [0.86, 1, 1.22][c.v], s = [0.9, 0.97, 1.08][c.v]; throat(c, [[[0, 0.1, 128 * p, 122 * p, ['uh', 'er'], 0.7], [0.15, 0.24, 132 * p, 168 * p, ['er', 'm']]], [[0, 0.32, 118 * p, 190 * p, ['m', 'uh']]], [[0, 0.09, 140 * p, 134 * p, ['er', 'er'], 0.6], [0.12, 0.09, 140 * p, 134 * p, ['er', 'er'], 0.7], [0.25, 0.15, 150 * p, 178 * p, ['er', 'm']]]][c.v], s);
    } });
    def('caught', { use: 'caught: REVISIONS REQUESTED goes on with a rubber stamp, and two notes down', len: 0.78, vary: 0.1, gate: 0.3, poly: 1, make: function (c) {
      thud(c, 190, 80, 0.045, 0, 0.42); noise(c, 0.06, 'lp', 1500, 0.7, L.perc(0.002, 0.016), 0, 0.42); L.add(c, L.modes(c, 0.09, 205, [1, 1.8, 2.9], [1, 0.6, 0.2], [0.02, 0.012, 0.006]), 0, 0.3); noise(c, 0.05, 'bp', 900, 1, L.perc(0.012, 0.012), 0.1, 0.16);
      [[0.13, 0.2, 147], [0.35, 0.4, 110]].forEach(function (n) {                                                       // a trombone with its mind made up, and a plunger over it
        var b = L.tone(c, n[1], 'saw', L.env([0, n[2] * 1.03, 0.05, n[2], n[1], n[2] * 0.965], true), { vib: { r: 5.5, d: L.env([0, 0, 0.12, 0, 0.25, 0.012]) } }); L.filt(c, b, 'bp', L.env([0, 380, n[1] * 0.35, 1050, n[1], 420], true), 1.3); L.amp(c, b, L.env([0, 0, 0.025, 1, n[1] * 0.7, 0.75, n[1], 0])); L.add(c, b, n[0], 0.85);
      });
    } });

    /* --- the fountain and what comes of it */
    def('dive', { use: 'he hops over the rim', len: 0.6, vary: 0, gate: 0.3, poly: 1, half: 1, make: function (c) { noise(c, 0.5, 'bp', L.env([0, 420, 0.3, 1500, 0.5, 900], true), 1.1, L.env([0, 0, 0.16, 1, 0.5, 0]), 0, 0.4); bar(c, 587, 0, 0.7, 0.035); bar(c, 784, 0.07, 0.75, 0.04); bar(c, 988, 0.14, 0.8, 0.055); } });
    def('glug', { use: 'and is under', len: 0.6, vary: 0.3, gate: 0.3, poly: 1, half: 1, make: function (c) { [0, 0.09, 0.16, 0.26, 0.33, 0.45].forEach(function (t, i) { var f = c.rs(210, 330) * (1 + i * 0.07), b = L.tone(c, 0.09, 'sin', L.env([0, f, 0.09, f * 2.1], true)); L.amp(c, b, L.env([0, 0, 0.02, 1, 0.09, 0])); L.add(c, b, t, 0.9 - i * 0.1); }); noise(c, 0.5, 'lp', 420, 0.7, L.env([0, 0, 0.05, 1, 0.5, 0]), 0, 0.35); } });
    def('climb', { use: 'he climbs out again', len: 0.95, vary: 0, gate: 0.3, poly: 1, half: 1, make: function (c) { noise(c, 0.5, 'bp', L.env([0, 500, 0.2, 1300, 0.5, 700], true), 0.8, L.env([0, 0, 0.09, 1, 0.2, 0.5, 0.5, 0]), 0, 0.8); [0.3, 0.42, 0.5, 0.63, 0.78, 0.9].forEach(function (t, i) { drop(c, c.rs(480, 900), t, 0.5 - i * 0.05); }); } });

    /* --- the signs */
    def('arrive', { use: 'the town begins: the signs strike and catch', len: 0.95, vary: 0, gate: 1, poly: 1, half: 1, make: function (c) {
      var on = L.env([0, 0, 0.02, 0.8, 0.07, 0.7, 0.075, 0, 0.17, 0, 0.18, 1, 0.24, 0.8, 0.245, 0.1, 0.33, 0.1, 0.35, 0.9, 0.55, 0.45, 0.95, 0]), b = L.tone(c, 0.95, 'saw', 98); L.filt(c, b, 'bp', 780, 0.8); L.lp1(c, b, 2200); L.amp(c, b, on); L.add(c, b, 0, 0.4);
      [0.01, 0.175, 0.335].forEach(function (t) { L.add(c, L.modes(c, 0.05, 470, [1, 1.8], [1, 0.5], [0.009, 0.006]), t, 0.3); }); chime(c, 392, 0.35, 0.5, 0.13); chime(c, 587, 0.43, 0.5, 0.125);
    } });
    def('zap', { use: 'a tube fails (dread)', len: 0.4, variants: 2, vary: 1.2, gate: 1, poly: 1, make: function (c) { var g = L.smooth(c, 0.4, 26), b = L.tone(c, 0.38, 'saw', 98); L.filt(c, b, 'bp', 1000, 0.8); L.lp1(c, b, 2400); L.amp(c, b, function (t) { return g(t) > c.v * 0.2 - 0.1 ? 1 - t / 0.38 : 0; }); L.lp1(c, b, 3000); L.add(c, b, 0, 1); } });

    /* --- the loops. Those marked half are written an octave up and played at half speed: half the memory, half the work */
    def('neon', { use: 'near a lit sign', loop: true, len: 0.6, xf: 0.1, xlin: true, poly: 1, rate: 12000, make: function (c) {      // 98 Hz: 49 whole turns to the loop
      var b = L.tone(c, 0.6, 'saw', 98, { ph: 0.4 }); L.filt(c, b, 'bp', 1450, 0.8); L.lp1(c, b, 2600); L.add(c, b, 0, 1); L.add(c, L.tone(c, 0.6, 'sin', 98), 0, 0.3); L.add(c, L.tone(c, 0.6, 'sin', 196), 0, 0.25);
    } });
    def('server', { use: 'near the Server Room, which hums', loop: true, len: 120 / 98 + 0.1, xf: 0.1, poly: 1, rate: 12000, make: function (c) {      // 98 Hz fits it 120 times
      var n = L.white(c, 1.32); L.filt(c, n, 'bp', 480, 0.8); L.add(c, n, 0, 0.8); L.add(c, L.tone(c, 1.34, 'sin', 196), 0, 0.3); L.add(c, L.tone(c, 1.34, 'tri', 294), 0, 0.14); var p = L.pops(c, 1.2, 8, { f0: 500, f1: 900, tau0: 0.002, tau1: 0.004, a0: 0.3, a1: 0.8 }); L.add(c, p, 0.02, 0.35);
    } });
    def('fountain', { use: 'near the fountain', loop: true, len: 2.1, xf: 0.3, poly: 1, rate: 12000, make: function (c) {
      var n = L.white(c, 2.1), m = L.smooth(c, 2.1, 9); L.filt(c, n, 'bp', 1000, 0.45); L.lp1(c, n, 2600); L.amp(c, n, function (t) { return 0.8 + 0.2 * m(t); }); L.add(c, n, 0, 0.7);
      L.add(c, L.pops(c, 2.1, 46, { f0: 420, f1: 1500, tau0: 0.003, tau1: 0.009, a0: 0.1, a1: 0.8 }), 0, 0.6);
    } });
    def('lake', { use: 'near the lake (half)', loop: true, len: 2.5, xf: 0.35, poly: 1, rate: 12000, make: function (c) {
      var n = L.white(c, 2.5); L.filt(c, n, 'bp', function (t) { return 760 + 330 * Math.sin(L.TAU * t / 1.075); }, 0.6); L.amp(c, n, function (t) { var u = 0.5 + 0.5 * Math.sin(L.TAU * t / 1.075); return 0.12 + 0.88 * u * u * u; }); L.add(c, n, 0, 1);
      L.add(c, L.pops(c, 2.5, 9, { f0: 500, f1: 1100, tau0: 0.008, tau1: 0.016, a0: 0.2, a1: 0.6 }), 0, 0.3);
    } });
    def('palms', { use: 'near a palm (half)', loop: true, len: 1.8, xf: 0.3, poly: 1, rate: 16000, make: function (c) {
      var g = L.smooth(c, 1.8, 2.2), k = L.crinkle(c, 1.8, function (t) { return 700 + 600 * g(t); }, 0.0014); L.filt(c, k, 'bp', 3000, 0.6); L.lp1(c, k, 4200); L.amp(c, k, function (t) { return 0.6 + 0.4 * g(t); }); L.add(c, k, 0, 1);
    } });
    def('air', { use: 'the evening (half)', loop: true, len: 2.0, xf: 0.4, poly: 1, rate: 8000, make: function (c) {
      var n = L.white(c, 2), m = L.smooth(c, 2, 1.6); L.filt(c, n, 'bp', function (t) { return 620 + 160 * m(t); }, 0.45); L.amp(c, n, function (t) { return 0.75 + 0.25 * m(t); }); L.add(c, n, 0, 1);
    } });
    def('uneasy', { use: 'what is left as dread rises (half): wind across something hollow, on G and the note above it', loop: true, len: 2.4, xf: 0.45, poly: 1, rate: 8000, make: function (c) {
      [[392, 1], [415.3, 0.9], [587, 0.35], [196, 0.5]].forEach(function (f) { var n = L.white(c, 2.4), m = L.smooth(c, 2.4, 1.3); L.filt(c, n, 'bp', f[0], 26); L.amp(c, n, function (t) { return 0.6 + 0.4 * m(t); }); L.add(c, n, 0, f[1]); }); var w = L.white(c, 2.4); L.filt(c, w, 'bp', function (t) { return 1500 + 500 * Math.sin(L.TAU * t / 1.95); }, 0.9); L.add(c, w, 0, 0.45);
    } });
  }
  if (L && F.add) try { sounds(); } catch (e) { NAMES.length = 0; if (window.console && console.warn) console.warn('townsounds.js', e); }

  /* ============================================================ the part */
  var PI = Math.PI, GROUP = 'nyt', RATE = 48000;
  window.NYTownSounds = function (T, ctx) {
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    if (!NAMES.length) return { steps: [], update: function () {}, off: function () {} };
    var self, gone = false, kit = null, ear = { x: 0, y: 1.6, z: 0, yaw: 0 }, clock = 0, lastCue = -9, toastAt = -9, dread = 0, warmed = 0, MQ = !!(ctx.mx && ctx.mx(1) < 0), dlg = null;
    try { dlg = ctx.root.querySelector('.q-dialog'); } catch (e) {}

    /* ------------------------------------------------------------ playing */
    function engine() { if (!kit) { kit = F.kit(ctx.audio()); warm(NAMES); } return kit; }              // at the first sound that is wanted, so after a key or a click
    // only if the rate guessed behind the title was not the one: again, then, but a name at a time while he looks round, so that no frame notices. What is wanted sooner renders itself
    function warm(list) { var r = kit.ac && kit.ac.sampleRate, i = 0; if (!r || r === warmed) return; warmed = r; (function next() { if (gone || i >= list.length) return; kit.warm(list[i++], function () { setTimeout(next, 90); }); })(); }
    function play(name, o, why) {
      if (gone) return null; o = o || {}; o.group = GROUP; if (HALF['nyt.' + name]) o.rate = 0.5 * (o.rate || 1); if (o.pos) o.listener = ear;
      var h = engine().play('nyt.' + name, o); if (self.log) self.log.push({ t: +clock.toFixed(3), name: name, why: why || '', ok: h.ok, gain: o.gain == null ? 1 : +o.gain.toFixed(3), v: o.variant, pos: o.pos ? [+o.pos.x.toFixed(1), +o.pos.z.toFixed(1)] : null, ear: [+ear.x.toFixed(1), +ear.z.toFixed(1), +ear.yaw.toFixed(2)], ref: o.ref, at: kit.ac.currentTime, rate: o.rate, pitch: o.pitch });
      return h.ok ? h : null;
    }
    function shot(name, o, why) { lastCue = clock; play(name, o, why); return true; }
    function minor() { return MQ || dread >= 0.5; }                         // riff.js darkens the tune at these
    function wanted() { try { return !ctx.musicWanted || !!ctx.musicWanted(); } catch (e) { return false; } }
    function reading() { return !!(dlg && !dlg.hidden); }
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

    /* ------------------------------------------------------------ what is underfoot: dress.js lays the ground out like this. Symmetrical in x, but for the houses */
    function under(x, z) {
      var ax = Math.abs(x), az = Math.abs(z), new_ = !!(ctx.parts && ctx.parts.dress), r = Math.hypot(x, z - 40), i, p, s, c, dx, dz, lx, lz;
      if (ax < 45 && Math.abs(az - 10) < 2 || Math.abs(ax - 40) < 2 && az < 8) return new_ ? 'road' : 'pave';
      if (!new_) return 'grass';
      if (ax < 2 && z > 14.9 && z < 27.4 || r > 10.8 && r < 13.4) return 'board';
      if (ax < 45 && (az > 5.4 && az < 7.9 || az > 12 && az < 14.9) || ax < 9 && az < 7.8 || ax > 35.9 && ax < 44.1 && az < 5.5) return 'pave';
      for (i = 0; i < ctx.places.length; i++) {
        p = ctx.places[i]; s = Math.sin(p.yaw); c = Math.cos(p.yaw); dx = x - p.x; dz = z - p.z; lx = Math.abs(dx * c - dz * s); lz = dx * s + dz * c;
        if (lx < 2.1 && lz > 0 && lz < 14 && az > 14.8 || lx < p.w / 2 + 1 && Math.abs(lz) < p.d / 2 + 1) return 'pave';
      }
      return 'grass';
    }

    /* ------------------------------------------------------------ feet. In both walks (quest.js) the body comes down each time the phase passes a multiple of pi */
    var foot = null, landed = -9, wet = 0, men = [], bush = null, box = false;
    function feet(st, s) {
      var p = s && s.p; if (!p) return;
      var on = p.speed > 0.5 && !p.air && !s.driving && !s.dive, k = Math.floor((p.walkT + (on ? st.dt * p.speed * 1.5 : 0)) / PI);      // where update(), which runs after this and before the picture, will have him
      if (foot === null) foot = Math.floor(p.walkT / PI);
      var down = k > foot; if (down) foot = k;                         // only ever forward: the guess can fall back when he stops short, and a step is not heard twice
      if (down && on && clock - landed > 0.13 && wanted()) {
        var g = under(ear.x, ear.z), v = (0.62 + 0.38 * p.speed / 9) * (s.snake ? 0.55 : 1);      // Snake treads softly; the box is off as soon as he moves
        play('step.' + g, { gain: v, gate: 0, pan: k & 1 ? 0.07 : -0.07 }, 'step ' + k);
        if (wet > 0) { wet--; play('squelch', { gain: 0.35 + 0.65 * wet / 26 }, 'wet shoes'); }
        if (g === 'grass' && ctx.props) for (var i = 0, b, near = null; i < ctx.props.length; i++) { b = ctx.props[i]; if (b.kind === 'bush' && Math.abs(b.x - ear.x) < 1.2 && Math.abs(b.z - ear.z) < 1.2) { near = b; break; } }
        if (g === 'grass') { if (near && near !== bush) play('rustle', { gain: v }, 'bush'); bush = near || null; }
      }
      if (!!s.boxed !== box) { box = !!s.boxed; shot('box', { variant: box ? 0 : 1 }, box ? 'box down' : 'box up'); }
    }
    // the reviewers near him: their shoes, and the one who has just seen him
    function others(st, s) {
      var B = ctx.baddies || [], i, b, m, p, d, k, W = wanted(), best = null, bd = 10, second = null, read = reading();
      for (i = 0; i < B.length; i++) {
        b = B[i]; m = men[i] || (men[i] = { k: null, was: false, cool: 0 }); p = b.mesh && b.mesh.position; if (!p) continue; if (m.cool > 0) m.cool -= st.dt;
        d = Math.hypot(p.x - ear.x, p.z - ear.z); k = Math.floor(b.walkT / PI); m.hit = m.k !== null && k !== m.k && b.mesh.visible && !(b.ko > 0); m.k = k; m.d = d;
        if (d < bd) { second = best; best = m; m.p = p; bd = d; } else if (d < 10 && (!second || d < second.d)) { second = m; m.p = p; }
        if (!read) {                                                 // closing a dialogue sends them all after him again: that is not noticing
          if (b.chase && !m.was && m.cool <= 0 && !(b.flee > 0) && !(s && s.snake) && d < 26) { if (play('ahem', { pos: { x: p.x, y: 2, z: p.z }, ref: 7, floor: 0, variant: i % 3 }, 'reviewer ' + (i + 1) + ' notices')) lastCue = clock; m.cool = 16; }
          m.was = !!b.chase;
        }
      }
      if (W) [best, second].forEach(function (m) { if (m && m.hit) play(under(m.p.x, m.p.z) === 'grass' ? 'step.grass' : 'heel', { pos: { x: m.p.x, y: 0, z: m.p.z }, ref: 2.2, floor: 0, gain: 0.95 * clamp((10 - m.d) / 4, 0, 1), pitch: -1, gate: 0 }, 'reviewer walks'); });
    }

    /* ------------------------------------------------------------ the loops: each has a level to go to, and a place. They live by ttl, so when the frames stop so do they */
    var LOW = 0.05, loops = {}, spots = null;
    ['neon', 'server', 'fountain', 'lake', 'palms', 'air', 'uneasy'].forEach(function (n) { loops[n] = { n: n, h: null, at: 0, to: 0, said: 0, pos: null, ref: 3 }; });
    function run(dt, quick) {
      for (var n in loops) {
        var o = loops[n], d = o.to - o.at, m = dt * (quick ? 4 : 0.7); o.at += d > m ? m : d < -m ? -m : d;
        if (o.at < 0.004 && o.to <= 0) { if (o.h) { o.h.stop(0.15); o.h = null; } o.at = 0; continue; }
        if (o.at < 0.004) continue;
        if (!o.h || !o.h.playing()) { o.h = play(n, { gain: LOW, ttl: 0.6, attack: 0.3, pos: o.pos, ref: o.ref, floor: 0, rate: /lake|palms|air|uneasy/.test(n) ? 0.5 : 1 }, 'loop'); o.said = 1; o.t = 0; if (!o.h) continue; }
        o.h.feed(); o.t -= dt;
        if (o.t <= 0) { o.t = 0.12; var w = o.at / LOW; if (Math.abs(w - o.said) > 0.02 * o.said) { o.said = w; o.h.fade(w, 0.24); } if (o.pos) o.h.place(o.pos, ear); }
      }
    }
    function place() {                                               // where things stand, once
      spots = { signs: [], palms: [], server: null };
      ctx.places.forEach(function (p) { var a = ctx.placeAt(p, 0, p.d / 2 + 0.9); spots.signs.push({ x: a.x, y: 3, z: a.z }); if (p.id === 'server') spots.server = { x: a.x, y: 1.6, z: a.z }; });
      var D = ctx.parts && ctx.parts.dress, l = D && D.palms; if (l) l.forEach(function (q) { spots.palms.push({ x: q[0], y: 4, z: q[1] }); });
      spots.fountain = { x: 0, y: 1, z: 0 }; spots.lake = { x: 0, y: 0, z: 40 };
    }
    // the nearest of a list, but the one that has it keeps it until another is clearly nearer
    function nearest(list, o) { var b = null, bd = 1e9, i, d; for (i = 0; i < list.length; i++) { d = Math.hypot(list[i].x - ear.x, list[i].z - ear.z) + (list[i] === o.pos ? -1.5 : 0); if (d < bd) { bd = d; b = list[i]; } } if (b) o.pos = b; return bd; }
    function fall(d, r) { return clamp((r - d) / (r * 0.45), 0, 1); }      // on top of 1 / distance: nothing at r
    function beds(st) {
      if (!spots) place();
      var on = wanted() ? (reading() ? 0.55 : 1) : 0, ill = clamp((dread - 0.22) / 0.5, 0, 1), thin = on * (1 - 0.72 * ill), o = loops, d;
      o.air.to = thin; o.uneasy.to = on * ill;
      d = nearest(spots.signs, o.neon); o.neon.to = thin * fall(d, 13); o.neon.ref = 3;
      if (spots.server) { o.server.pos = spots.server; o.server.to = on * (1 - 0.4 * ill) * fall(Math.hypot(ear.x - spots.server.x, ear.z - spots.server.z), 12); }
      o.fountain.pos = spots.fountain; o.fountain.ref = 5; o.fountain.to = ctx.fountain && ctx.fountain.group && !ctx.fountain.group.parent ? 0 : thin * fall(Math.hypot(ear.x, ear.z), 24);
      d = Math.hypot(ear.x, ear.z - 40); if (!o.lake.pos) o.lake.pos = { x: 0, y: 0, z: 40 }; var u = d > 9 ? 9 / d : 1; o.lake.pos.x = ear.x * u; o.lake.pos.z = 40 + (ear.z - 40) * u; o.lake.ref = 4; o.lake.to = on * (1 - 0.5 * ill) * fall(Math.max(0, d - 9), 15);      // its nearest shore
      if (spots.palms.length) { d = nearest(spots.palms, o.palms); o.palms.to = thin * fall(d, 11); }
      run(st.dt, !on);
      if (ill > 0.15 && !ctx.reduced && on === 1) { zapT -= st.dt; if (zapT <= 0) { zapT = 7 + Math.random() * 11 - 4 * ill; if (o.neon.to > 0.01) { play('zap', { pos: o.neon.pos, ref: 4, floor: 0 }, 'a tube fails'); } } }
    }
    var zapT = 4;

    /* ------------------------------------------------------------ events */
    function cue(ev, a, b) {
      if (gone) return false;
      switch (ev) {
        case 'arrive': return shot('arrive', null, ev);
        case 'jump': return shot('jump', null, ev);
        case 'land': landed = clock; play('land', null, ev); play('step.' + under(ear.x, ear.z), { gain: 1.25, pitch: -2, gate: 0 }, ev); if (wet > 0) play('squelch', null, ev); return true;
        case 'open': if (a && a.kind === 'baddie') return true; return shot(a && a.kind === 'place' ? 'door' : 'talk', null, ev);
        case 'close': return shot(a && a.door ? 'shut' : 'bye', null, ev);
        case 'page': return shot('page', null, ev);
        case 'fact': return a >= b ? shot('facts', { delay: 0.2 }, 'fact ' + a) : shot('fact', { delay: 0.2, variant: minor() ? 7 + clamp(Math.floor((a - 1) / 2), 0, 2) : clamp(a - 1, 0, 6) }, 'fact ' + a);
        case 'rebut': shot('rebut', null, ev); if (a && a.mesh) { play('off', { delay: 0.22, pos: { x: a.mesh.position.x, y: 2, z: a.mesh.position.z }, ref: 7 }, ev); var i = (ctx.baddies || []).indexOf(a); if (men[i]) men[i].cool = 14; } return true;
        case 'caught': return shot('caught', null, ev);
        case 'toast': toastAt = clock; return true;
        case 'dive': return shot('dive', null, ev);
        case 'splash': wet = 26; return shot('glug', { delay: 0.12 }, ev);
        case 'climb': shot('climb', null, ev); if (a) play('fact', { delay: 0.5, variant: minor() ? 8 : 3 }, 'prize'); return true;
        case 'hush': hush(0.12); return true;
        case 'end': end(); return true;
      }
      return false;
    }
    function hush(f) { for (var n in loops) { loops[n].h = null; loops[n].at = loops[n].to = 0; } toastAt = -9; foot = null; if (kit) kit.stopAll(f, GROUP); }
    function end() { if (gone) return; hush(0.2); gone = true; if (window.NYTownSounds.on === self) window.NYTownSounds.on = null; try { dlg.removeEventListener('click', link); } catch (e) {} }
    function link(e) { if (e.target && e.target.tagName === 'A') shot('link', null, 'link'); }

    var quiet = true;
    function update(st) {
      if (gone) return; if (st.endgame) { end(); return; }
      if (!st.running) { if (!quiet) { hush(0.12); quiet = true; } return; }
      quiet = false; clock += st.dt; dread = st.dread; var e = st.camera.matrixWorld.elements, s = null; ear.x = st.player.position.x; ear.z = st.player.position.z; ear.yaw = Math.atan2(-e[2], e[0]);
      try { s = ctx.state ? ctx.state() : null; } catch (err) { s = null; }
      feet(st, s); others(st, s); beds(st);
      if (toastAt > -9 && clock - toastAt > 0.05) { if (Math.abs(lastCue - toastAt) > 0.2) play('toast', null, 'toast'); toastAt = -9; }
    }

    // behind the title: every buffer, a few names a step. FPSFX.warm() gives the page back after 12 ms
    var steps = [], G = [];
    for (var i = 0; i < NAMES.length; i += 5) G.push(NAMES.slice(i, i + 5));
    function rendered(list) {
      return new Promise(function (ok) {
        var k = null; try { var u = navigator.userActivation, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, r = u && u.hasBeenActive ? ctx.audio().sampleRate : RATE; if (O) { k = rendered.k && rendered.r === r ? rendered.k : F.kit(new O(1, 1, r)); rendered.k = k; rendered.r = warmed = r; } } catch (e) { k = null; }
        if (k) k.warm(list, ok); else ok();
      });
    }
    G.forEach(function (l) { steps.push(function () { return rendered(l); }); });
    steps.push(function () { rendered.k = null; if (gone) return; window.NYTownSounds.on = self; if (dlg) dlg.addEventListener('click', link); });
    self = { steps: steps, update: update, cue: cue, off: end, log: null, under: under, loops: loops };
    return self;
  };
  window.NYTownSounds.on = null; window.NYTownSounds.NAMES = NAMES; window.NYTownSounds.HALF = HALF;
})();
