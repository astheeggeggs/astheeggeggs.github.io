/* =============================================================================
   SANTA.JS - "Palmer's Progress", the festive boss (festive.js says when: Christmas Eve to New Year's Day).
   SANTA CLAUS, GUEST EDITOR of the Christmas special issue: he flies round the snowed-in town by moonlight behind nine
   reindeer. The sleigh is armoured; the reindeer are not. Take out all nine and it drops out of the sky and explodes, the
   presents go up like fireworks, and then the usual rocket (boss.js, start({ launch: true })) leaves for the shooter.
   Defines window.QuestSanta(api) only, with the boss interface of .dev/endgame-contract.md: start / stop / update /
   hitTest / active / cinematic / ended. Two extras the host reads:
     self.flies  true: shots are stopped by the height of a thing, not by its footprint (api.solid in quest.js), because
                 the town is still standing and the target is above it
     self.night  true while it is his night (festive.js cools the snow)
   The team: the eight of the 1823 poem in four pairs, and GERALD in front with a headlamp. Gerald is corresponding author:
   nothing touches him until the others are gone. Everyone flies along the trail the leader leaves, so the team bends
   through its turns. Everything is box art and synthesised sound. ES5, never throws into the host.
   ============================================================================= */
(function () {
  'use strict';

  window.QuestSanta = function (api) {
    var THREE = api.THREE, scene = api.scene, camera = api.camera;
    var self = { active: false, cinematic: false, ended: false, flies: true, night: false, start: start, stop: stop, update: update, hitTest: hitTest };
    var MQ = !!(api.params && api.params.loop === 2);

    /* ------------------------------------------------------------ constants */
    var FONT = '"Press Start 2P", monospace', NAME = 'SANTA CLAUS, GUEST EDITOR', VOICE = { base: 92, wave: 'sawtooth', spread: 0.22 };
    var RS = 1.6, SS = 1.5;                    // reindeer and sleigh scale
    var DEER_R = 2.1, SLEIGH_R = 3.4;           // what a shot has to touch
    var PAIR0 = 4.4, PAIR = 4.0, SLEIGH_D = 23.5; // how far behind Gerald's nose each pair, and the sleigh, fly
    var ALT = 15.5, RAD = 22;
    var VANTAGE = { x: 2.2, z: 11 };
    var NAMES = ['GERALD', 'DASHER', 'DANCER', 'PRANCER', 'VIXEN', 'COMET', 'CUPID', 'DONNER', 'BLITZEN'];
    // idle: seconds between attacks; v: cruising speed; the rest are how many of what he throws, and how fast
    var PH = [null,
      { v: 12.0, idle: 2.3, gifts: 5, coal: 4, coalV: 17, dive: 19, lamp: 5.4 },
      { v: 14.0, idle: 1.6, gifts: 7, coal: 6, coalV: 18.5, dive: 21, lamp: 5.9 },
      { v: 16.0, idle: 1.1, gifts: 9, coal: 8, coalV: 20, dive: 23, lamp: 6.4 }];
    if (MQ) PH.forEach(function (p) { if (p) { p.v *= 1.12; p.idle *= 0.75; p.gifts += 2; p.coal += 2; p.coalV *= 1.1; p.lamp *= 1.12; } });   // the second loop: he is in more of a hurry
    var CAPS = {
      gifts: ['SPECIAL DELIVERY', 'do not open'],
      coal: ['A LUMP OF COAL FOR THE AUTHORS', 'keep moving'],
      dive: ['LOW PASS', 'get out of the lane'],
      lamp: ['GERALD HAS SEEN YOU', 'get out of the light']
    };

    /* ------------------------------------------------------------ utils */
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function lerp(a, b, k) { return a + (b - a) * k; }
    function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function turn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
    function guard(fn) { try { return fn(); } catch (e) { if (window.console) console.error(e); } }
    function say(fn, arg) { try { return api[fn](arg); } catch (e) {} }
    function speech(text) { guard(function () { api.notice({ title: NAME, text: text, voice: VOICE }); }); }
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    var V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), C1 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);

    /* ------------------------------------------------------------ sound: the shared kit (fpsfx.js), tagged 'boss', and two
       noises of our own on the kit's bus: harness bells and a laugh */
    var K = null, gates = {}, bellBuf = null, bellT = 0;
    function kit() { if (!K && window.FPSFX) { try { K = window.FPSFX.kit(api.audio()); } catch (e) { K = null; } } return K; }
    function play(name, o) { var k = kit(); if (!k) return null; o = o || {}; o.group = 'boss'; try { return k.play(name, o); } catch (e) { return null; } }
    function gate(n, s) { var t = Date.now(); if (gates[n] && t - gates[n] < s * 1000) return false; gates[n] = t; return true; }
    function at(p, ref, o) { o = o || {}; o.pos = { x: p.x, y: p.y, z: p.z }; o.listener = camera; o.ref = ref; o.floor = 0.3; return o; }
    function warm() {
      var k = kit(); if (!k || !k.warm) return;
      try { k.warm(['ui.type', 'ui.confirm', 'hit.weak', 'hit.crit', 'hit.armour', 'hit.block', 'enemy.pain', 'fireball.launch', 'fireball.burst', 'whoosh', 'ui.tick', 'thud', 'slam', 'dash', { name: 'windup', dur: 1.4 }, 'plasma', 'explosion', 'gib', 'quake', { name: 'whistle', dur: 2 }, 'dispel']); } catch (e) {}
    }
    function out() { var k = kit(); return k && k.bus ? k.bus : api.audio().destination; }
    function bells(p, vol) {
      guard(function () {
        var ac = api.audio(), g, s, i, j, d;
        if (!bellBuf) {                                                       // 0.3 s: a handful of small bells shaken together, inharmonic, all above 3 kHz
          var n = ac.sampleRate * 0.3 | 0, F = [3140, 3890, 4710, 5230, 6070, 7450]; bellBuf = ac.createBuffer(1, n, ac.sampleRate); d = bellBuf.getChannelData(0);
          for (i = 0; i < n; i++) { var t = i / ac.sampleRate, v = 0; for (j = 0; j < F.length; j++) { var t0 = j * 0.004; if (t > t0) v += Math.sin(6.2832 * F[j] * (t - t0)) * Math.exp(-(t - t0) * (17 + j * 3)); } d[i] = v / F.length; }
        }
        var dist = camera.position.distanceTo(p), lv = vol * clamp(26 / Math.max(8, dist), 0.12, 1.4);
        s = ac.createBufferSource(); g = ac.createGain(); s.buffer = bellBuf; s.playbackRate.value = rand(0.95, 1.06); g.gain.value = 0.075 * lv; s.connect(g); g.connect(out()); s.start();
      });
    }
    // HO: a big chest and an open mouth. A breath of noise for the h, then two buzzing cords a few cents apart through the
    // resonances of a long "oh" (400, 760, 2350 Hz) over a sine for the belly, each one swelling and falling in pitch.
    // o: { pitch, gap, vol, fall: seconds } - with fall it is one long HO going all the way down with him
    var breath = null;
    function ho(ac, dest, t0, f, d, vol, fall) {
      var g = ac.createGain(), mix = ac.createGain(), end = t0 + d, i, o;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.045); g.gain.setValueAtTime(vol, t0 + d * (fall ? 0.7 : 0.45)); g.gain.exponentialRampToValueAtTime(0.0001, end); g.connect(dest); mix.gain.value = 0.5;
      [[420, 4, 2.3], [790, 5, 2.1], [2350, 7, 0.7]].forEach(function (F) { var b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.frequency.setValueAtTime(F[0] * 1.12, t0); b.frequency.linearRampToValueAtTime(F[0] * (fall ? 0.8 : 0.95), end); b.Q.value = F[1]; k.gain.value = F[2]; mix.connect(b); b.connect(k); k.connect(g); });
      for (i = 0; i < 3; i++) {
        o = ac.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.detune.value = [-8, 9, 0][i]; o.frequency.setValueAtTime(f * 0.94, t0); o.frequency.exponentialRampToValueAtTime(f * 1.14, t0 + 0.06); o.frequency.exponentialRampToValueAtTime(f * (fall ? 0.36 : 0.76), end);
        if (i < 2) o.connect(mix); else { var bg = ac.createGain(); bg.gain.value = 0.1; o.connect(bg); bg.connect(g); } o.start(t0); o.stop(end + 0.03);
      }
      if (!breath || breath.sampleRate !== ac.sampleRate) { var n = ac.sampleRate * 0.2 | 0, D = (breath = ac.createBuffer(1, n, ac.sampleRate)).getChannelData(0); for (i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; }
      var s = ac.createBufferSource(), hb = ac.createBiquadFilter(), hg = ac.createGain(); s.buffer = breath; hb.type = 'bandpass'; hb.frequency.value = 950; hb.Q.value = 0.9; hg.gain.setValueAtTime(0.0001, t0 - 0.05); hg.gain.exponentialRampToValueAtTime(vol * 0.55, t0 - 0.01); hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09); s.connect(hb); hb.connect(hg); hg.connect(dest); s.start(t0 - 0.05); s.stop(t0 + 0.12);
    }
    function laughTo(ac, dest, t, n, o) {
      o = o || {}; var f = o.pitch || 112, gap = o.gap || 0.33, v = o.vol || 1;
      if (o.fall) { ho(ac, dest, t, f * 1.25, o.fall, v, true); return; }
      for (var i = 0; i < n; i++) ho(ac, dest, t + i * gap, f * (1 - i * 0.045), i === n - 1 ? 0.36 : 0.27, v * (1 - i * 0.06), false);
    }
    self.laughTo = laughTo;                                                   // so the voice can be rendered to a file (test hook)
    function laugh(n, o) {
      guard(function () { var ac = api.audio(), b = ac.createGain(), d = sleigh ? camera.position.distanceTo(sleigh.g.position) : 20; b.gain.value = 0.5 * clamp(34 / Math.max(10, d), 0.6, 1.25); b.connect(out()); laughTo(ac, b, ac.currentTime + 0.07, n, o); });
    }
    // what he shouts: over the sleigh in the pixel font, laughed (n) or gabbled in the town's own voice a letter at a time
    var barks = [];
    function shout(text, n, o) {
      if (!sleigh) return; rm('shout'); dom.shout = el('div', 'qs-shout', esc(text)); dom.shoutT = 1.7; barks.length = 0;
      if (n) laugh(n, o); else barks = text.toLowerCase().replace(/[^a-z]/g, '').split('');
    }
    function shoutStep(h) {
      if (barks.length && (barks.t = (barks.t || 0) - h) <= 0) { barks.t = 0.07; var ch = barks.shift(); guard(function () { api.speak(VOICE, ch); }); }
      var e = dom.shout; if (!e) return; dom.shoutT -= h; if (dom.shoutT <= 0 || !sleigh) { rm('shout'); return; }
      V1.set(sleigh.g.position.x, sleigh.g.position.y + 5.6, sleigh.g.position.z).project(camera); if (V1.z > 1) { e.style.opacity = '0'; return; }
      e.style.opacity = '1'; e.style.left = clamp(50 + V1.x * 50, 16, 84).toFixed(1) + '%'; e.style.top = clamp(50 - V1.y * 50, api.view.clientWidth < 700 ? 34 : 20, 70).toFixed(1) + '%'; e.style.transform = 'translate(-50%,-50%) scale(' + (1 + 0.35 * Math.max(0, dom.shoutT - 1.5) / 0.2).toFixed(2) + ')';
    }
    var NAUGHTY = ['NAUGHTY!', 'COAL FOR YOU!', 'WELCOME TO PEER REVIEW, PAL!', 'MAJOR REVISIONS!'], LOST = ['NOT %!', 'OH, %!', '%! NO!'], LAUGHS = [['HO HO HO!', 3], ['HO HO HO!', 3], [api.newYear ? 'HAPPY NEW YEAR!' : 'MERRY CHRISTMAS!', 0], ['YIPPEE-KI-YAY!', 0], ['HO HO HO!', 3], ['HO HO HO HO!', 4]];

    /* ------------------------------------------------------------ DOM */
    var dom = {};
    var CSS = [
      '.qs-card{position:absolute;inset:0;z-index:8;background:#060a1c;cursor:pointer;overflow:hidden;transition:opacity .3s}.qs-card.is-off{opacity:0}',
      '.qs-card canvas{width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges}',
      '.qs-hp{position:absolute;left:50%;bottom:1.1rem;transform:translateX(-50%);width:min(72%,760px);z-index:5;pointer-events:none;font-family:' + FONT + ';color:#f7f7f2;opacity:0;transition:opacity .9s,bottom .25s}',
      '.qs-hp.is-on{opacity:1}.qs-hp.is-up{bottom:9.2rem}',
      '.qs-hp__row{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;font-size:.62rem;letter-spacing:.06em;text-shadow:2px 2px 0 #000;margin-bottom:.45rem}',
      '.qs-hp__h{font-size:.5rem;color:#ffd84a;white-space:nowrap}',
      '.qs-hp__bar{display:flex;gap:3px;height:12px}.qs-hp__bar i{flex:1;position:relative;background:rgba(6,10,28,.85);border:2px solid #f7f7f2;box-shadow:2px 2px 0 #000}.qs-hp__bar i:first-child{flex:2;border-color:#8fe0ff}',
      '.qs-hp__bar b{position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(#e03a44,#8f1420)}.qs-hp__bar i.is-dead{opacity:.3}.qs-hp__bar i.is-shut b{background:#4a86a8}.qs-hp__bar i.is-hit b{background:#fff}',
      '.qs-banner{position:absolute;left:0;right:0;top:40%;transform:translateY(-50%);z-index:5;pointer-events:none;text-align:center;padding:1.4rem 0 1.2rem;font-family:' + FONT + ';font-size:clamp(.8rem,3.4vw,2.3rem);letter-spacing:.12em;color:#ffd84a;text-shadow:3px 3px 0 #000;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(6,10,28,.8) 16%,rgba(6,10,28,.8) 84%,rgba(0,0,0,0));opacity:0}',
      '.qs-banner small{display:block;margin-top:1rem;font-size:.32em;line-height:1.7;color:#f7f7f2;letter-spacing:.16em;text-shadow:2px 2px 0 #000}',
      '.qs-cap{position:absolute;left:0;right:0;bottom:4.4rem;z-index:7;text-align:center;pointer-events:none;font-family:' + FONT + ';font-size:clamp(.45rem,1.3vw,.7rem);letter-spacing:.1em;color:#fff;text-shadow:2px 2px 0 #000}',
      '.qs-cap.is-up{bottom:12.6rem}',
      '.qs-cap small{display:block;margin-top:.55rem;font-size:.8em;opacity:.75}',
      '.qs-shout{position:absolute;z-index:6;pointer-events:none;white-space:nowrap;padding:.55rem .7rem .45rem;background:#f7f7f2;border:3px solid #000;box-shadow:4px 4px 0 rgba(0,0,0,.55);font-family:' + FONT + ';font-size:clamp(.5rem,1.5vw,.95rem);color:#c8101c}',
      '.qs-flash{position:absolute;inset:0;z-index:12;background:#fff;opacity:0;pointer-events:none}',
      '.qs-ind{position:absolute;z-index:6;transform:translate(-50%,-50%);pointer-events:none;padding:.3rem .42rem;background:rgba(6,10,28,.82);border:2px solid #ffd84a;box-shadow:3px 3px 0 #000;font-family:' + FONT + ';font-size:.44rem;letter-spacing:.12em;color:#ffd84a;display:flex;align-items:center;gap:.4rem;white-space:nowrap}',
      '.qs-ind i{display:block;width:0;height:0;border-left:.36rem solid transparent;border-right:.36rem solid transparent;border-bottom:.56rem solid #ffd84a}',
      '.qb-cine .qs-ind,.qb-on.is-over .qs-ind,.qb-on.is-over .qs-shout,.qb-on.is-over .qs-cap{display:none!important}.qb-cine .q-pad,.qb-cine .q-act{display:none!important}',
      // a phone's view is ~260 px tall with the pad in it: the bar goes up under the HUD, the captions under the bar
      '@media (hover:none),(max-width:700px){.qs-hp,.qs-hp.is-up{bottom:auto;top:4.25rem;width:92%}.qs-hp__row{font-size:.42rem;gap:.5rem;margin-bottom:.15rem}.qs-hp__h{font-size:.36rem}.qs-hp__bar{height:7px;gap:2px}.qs-hp__bar i{border-width:1px}',
      '.qs-cap,.qs-cap.is-up{top:5.8rem;bottom:auto;padding:0 .5rem;font-size:.4rem;line-height:1.2}.qs-cap small{display:none}.qs-ind{font-size:.34rem;padding:.12rem .26rem;border-width:1px}',
      '.qb-on .q-toast{top:6.6rem;left:auto;right:.6rem;transform:none;max-width:52%;font-size:.42rem;line-height:1.6;padding:.35rem .5rem}.qb-cine .qs-cap{top:auto;bottom:2.4rem;font-size:.5rem}.qb-cine .qs-cap small{display:block}}'
    ].join('\n');
    function rootClass(n, on) { guard(function () { api.root.classList.toggle(n, !!on); }); }
    function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; api.view.appendChild(e); return e; }
    function rm(n) { var e = dom[n]; if (e && e.parentNode) e.parentNode.removeChild(e); dom[n] = null; }
    function ensureStyle() { if (dom.style) return; dom.style = document.createElement('style'); dom.style.textContent = CSS; document.head.appendChild(dom.style); }
    function showHp() {
      rm('hp');
      dom.hp = el('div', 'qs-hp', '<div class="qs-hp__row"><span>' + NAME + '</span><span class="qs-hp__h">REINDEER <b></b></span></div><div class="qs-hp__bar">' + team.map(function () { return '<i><b></b></i>'; }).join('') + '</div>');
      dom.cells = dom.hp.querySelectorAll('.qs-hp__bar i'); dom.count = dom.hp.querySelector('.qs-hp__h b'); drawHp();
      var h = dom.hp; setTimeout(function () { h.classList.add('is-on'); }, 30);
    }
    function drawHp() {
      if (!dom.hp) return;
      dom.count.textContent = alive() + '/' + team.length;
      team.forEach(function (d, i) { var c = dom.cells[i]; c.firstChild.style.width = 100 * d.hp / d.max + '%'; c.className = d.hp <= 0 ? 'is-dead' : i === 0 && alive() > 1 ? 'is-shut' : d.flash > 0 ? 'is-hit' : ''; });
    }
    function showCap(a, b, secs) { if (!dom.cap) dom.cap = el('div', 'qs-cap', ''); dom.cap.innerHTML = esc(a) + (b ? '<small>' + esc(b) + '</small>' : ''); dom.cap.style.opacity = '1'; dom.capT = secs || 2.4; }
    function capStep(h) { if (!dom.cap) return; dom.capT -= h; if (dom.capT <= 0) rm('cap'); else if (dom.capT < 0.5) dom.cap.style.opacity = String(dom.capT / 0.5); }
    function setFlash(k) { if (k <= 0.001) { rm('flash'); return; } if (!dom.flash) dom.flash = el('div', 'qs-flash', ''); dom.flash.style.opacity = String(clamp(k, 0, 1)); }

    /* ------------------------------------------------------------ the card: this year's list, and what to shoot */
    var CARD_LEN = 7.0, LIST = [['REVIEWER 1', 'NICE'], ['REVIEWER 2', 'NICE (?)'], ['THE EDITOR', 'NICE'], ['RESEARCH FINANCE', 'NICE'], ['D. PALMER', 'NAUGHTY']];
    var DEER_PX = ['g..g........', '.gg.........', '..bb........', '.bbb........', '..bbbbbbbb..', '...bbbbbbbw.', '...bbbbbbb..', '...b.b.b.b..', '..b..b.b..b.'];
    var SLEIGH_PX = ['.......rr...........', '......rrrw..........', '......wwww....kkk...', '......ssss...kkkkk..', '.....wwwwww..kkkkk..', 'y....rrrrrr.kkkkkkk.', 'yR...rrrrrrRRRRRRRRR', '.RR.RRRRRRRRRRRRRRRR', '..RRRRRRRRRRRRRRRRR.', '...RRRRRRRRRRRRRRRR.', '....y....y....y.....', 'y..................y', 'yyyyyyyyyyyyyyyyyyy.'];
    var PXC = { b: '#a8703c', g: '#e0c890', w: '#f7f7f2', r: '#d8202a', R: '#a81824', k: '#8a6236', s: '#f6d3b0', y: '#ffd84a' };
    function px(x, rows, ox, oy, s, blank) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var c = rows[j].charAt(i); if (c !== '.') { x.fillStyle = blank || PXC[c]; x.fillRect(Math.round(ox + i * s), Math.round(oy + j * s), Math.ceil(s), Math.ceil(s)); } } }
    function openCard() {
      var r = api.view.getBoundingClientRect(), W = r.width < 560 ? 480 : 640, H = clamp(Math.round(W * (r.height || 9) / (r.width || 16)), 270, 480);
      dom.card = el('div', 'qs-card'); dom.cv = document.createElement('canvas'); dom.cv.width = W; dom.cv.height = H; dom.card.appendChild(dom.cv); dom.typed = 0;
    }
    function drawCard(T) {
      var cv = dom.cv; if (!cv) return;
      var x = cv.getContext('2d'), W = cv.width, H = cv.height, wide = W >= 600, i, y;
      x.fillStyle = '#060a1c'; x.fillRect(0, 0, W, H);
      for (i = 0; i < 70; i++) { x.fillStyle = i % 5 ? '#5a6aa0' : '#e8f0ff'; x.fillRect((i * 97.3 + Math.sin(T * 0.8 + i) * 5) % W, (i * 53.7 + T * (14 + i % 9 * 3)) % H, i % 4 ? 2 : 3, i % 4 ? 2 : 3); }   // it is snowing in here too
      // the list, unrolling
      var lx = Math.round(W * 0.05), lw = Math.round(W * 0.44), full = H - 60, lh = Math.round(full * smooth(T / 0.9)), ly = 26;
      x.fillStyle = '#d8c49a'; x.fillRect(lx + 5, ly + 5, lw, lh); x.fillStyle = '#f7ecd0'; x.fillRect(lx, ly, lw, lh);
      x.fillStyle = '#b8202a'; x.fillRect(lx - 6, ly - 8, lw + 12, 12); x.fillRect(lx - 6, ly + lh - 4, lw + 12, 12); x.fillStyle = '#ffd84a'; [[lx - 12, ly - 8], [lx + lw + 6, ly - 8], [lx - 12, ly + lh - 4], [lx + lw + 6, ly + lh - 4]].forEach(function (k) { x.fillRect(k[0], k[1], 6, 12); });
      x.save(); x.beginPath(); x.rect(lx, ly + 4, lw, Math.max(0, lh - 8)); x.clip();
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#7a1420'; x.font = '16px ' + FONT; x.fillText('THE LIST', lx + lw / 2, ly + 28); x.font = '8px ' + FONT; x.fillStyle = '#8a7850'; x.fillText('SPECIAL ISSUE, VOL. 12, NO. 25', lx + lw / 2, ly + 48);
      var n = 0;
      LIST.forEach(function (e, k) {
        var t = T - 1.0 - k * 0.42; if (t < 0) return; n = k + 1; y = ly + 78 + k * Math.min(26, (full - 130) / 5);
        x.textAlign = 'left'; x.fillStyle = '#3a3020'; x.font = '8px ' + FONT; x.fillText(e[0], lx + 14, y);
        x.textAlign = 'right'; x.fillStyle = k === 4 ? '#c8101c' : '#2f7a3a'; if (t > 0.2) x.fillText(e[1], lx + lw - 14, y); x.fillStyle = '#cdb988'; x.fillRect(lx + 14, y + 9, lw - 28, 1);
      });
      if (n !== dom.typed) { dom.typed = n; play('ui.type'); }
      if (T > 3.3) {                                                          // the stamp
        var s = 1 + 1.6 * Math.pow(1 - clamp((T - 3.3) / 0.18, 0, 1), 2); x.save(); x.translate(lx + lw / 2, ly + full - 34); x.rotate(-0.1); x.scale(s, s); x.strokeStyle = x.fillStyle = '#c8101c'; x.lineWidth = 3; x.strokeRect(-lw * 0.4, -15, lw * 0.8, 30); x.textAlign = 'center'; x.font = '16px ' + FONT; x.fillText(wide ? 'DESK REJECT' : 'REJECT', 0, 2); x.restore();
        if (!dom.stamped) { dom.stamped = true; play('slam', { gain: 0.6 }); }
      }
      x.restore();
      // the team
      var rx = Math.round(W * 0.54), rw = W - rx - 16, cx = rx + rw / 2; x.textAlign = 'center'; x.fillStyle = '#ffd84a'; x.font = (wide ? 16 : 8) + 'px ' + FONT;
      if (T > 0.5) x.fillText('SANTA CLAUS', cx, 44); if (T > 0.9) { x.fillStyle = '#b8c8ff'; x.font = '8px ' + FONT; x.fillText('GUEST EDITOR', cx, 64); }
      var u = wide ? 2 : 1.5, by = H * 0.34 + Math.sin(T * 2.2) * 4, slide = (1 - smooth((T - 1.2) / 1.0)) * W * 0.6;
      px(x, SLEIGH_PX, rx + rw - 22 * u * 1.6 + slide, by + 34 * u - 13 * u * 1.6, u * 1.6);
      x.strokeStyle = '#8a6236'; x.lineWidth = 1; x.beginPath(); x.moveTo(rx + 8 + slide, by + 14 * u); x.lineTo(rx + rw - 22 * u * 1.6 + slide, by + 22 * u); x.stroke();
      for (i = 0; i < 5; i++) {
        var gx = rx + i * (rw - 40 * u) / 4.6 + slide, gy = by + 8 * u + i * 2 * u + Math.sin(T * 5 + i) * 2;
        if (i) px(x, DEER_PX, gx + 4 * u, gy - 5 * u, u, '#5a3c20');          // the far one of each pair
        px(x, DEER_PX, gx, gy, u); if (!i) { x.fillStyle = '#bff0ff'; x.fillRect(gx + u, gy + u, 2 * u, 2 * u); if (Math.floor(T * 3) % 2) { x.globalAlpha = 0.25; x.beginPath(); x.moveTo(gx + u, gy + 2 * u); x.lineTo(gx - 16 * u, gy - 3 * u); x.lineTo(gx - 16 * u, gy + 9 * u); x.fill(); x.globalAlpha = 1; } }
        if (T > 3.0 && Math.floor(T * 5) % 2 === 0) { x.strokeStyle = '#ff3a3a'; x.lineWidth = 2; x.strokeRect(gx - 3, gy - 3, 12 * u + 4, 9 * u + 6); }
      }
      if (T > 2.6) { x.fillStyle = '#ff6a6a'; x.font = (wide ? 16 : 8) + 'px ' + FONT; x.fillText('SHOOT THE', cx, H * 0.66); x.fillText('REINDEER', cx, H * 0.66 + (wide ? 24 : 14)); }
      if (T > 3.4) { x.fillStyle = '#b8c8ff'; x.font = '8px ' + FONT; x.fillText(wide ? 'THE SLEIGH IS ARMOURED.' : 'NOT THE SLEIGH.', cx, H * 0.66 + (wide ? 50 : 32)); if (wide) x.fillText('GERALD (WITH THE LAMP) GOES LAST.', cx, H * 0.66 + 64); }
      if (T > 1 && Math.floor(T * 2) % 2 === 0) { x.fillStyle = '#7a8ac0'; x.font = '8px ' + FONT; x.fillText(wide ? 'F / TAP: SKIP' : 'TAP: SKIP', cx, H - 16); }
    }
    function closeCard() { var c = dom.card; if (!c) return; dom.card = null; dom.cv = null; c.classList.add('is-off'); dom.dying = c; dom.cardTimer = setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); dom.dying = null; }, 320); }
    function killCard() { rm('card'); dom.cv = null; if (dom.cardTimer) clearTimeout(dom.cardTimer); dom.cardTimer = null; rm('dying'); }

    /* ------------------------------------------------------------ particles: one instanced mesh, coloured per instance */
    var FX = null, FXN = 1500;
    function fxInit() {
      var m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), FXN); m.frustumCulled = false; m.count = 0;
      m.setColorAt(0, C1.setHex(0xffffff)); scene.add(m); FX = { m: m, live: [] };
    }
    function fx(hex, x, y, z, vx, vy, vz, o) { if (!FX) return; if (FX.live.length >= FXN) FX.live.shift(); FX.live.push({ c: hex, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, t: 0, life: o.life || 1, s0: o.s0 || 0.3, s1: o.s1 === undefined ? 0.05 : o.s1, g: o.g || 0, drag: o.drag || 0, r: rand(0, 3) }); }
    function burst(hex, x, y, z, n, o) {
      for (var i = 0; i < n; i++) { var a = rand(0, 6.283), s = rand(o.spd * 0.35, o.spd), c = typeof hex === 'number' ? hex : hex[i % hex.length]; fx(c, x + rand(-1, 1) * (o.jit || 0), y + rand(-0.5, 0.5) * (o.jit || 0), z + rand(-1, 1) * (o.jit || 0), Math.cos(a) * s, rand(o.up * 0.3, o.up), Math.sin(a) * s, o); }
    }
    function shell(hex, x, y, z, n, spd, o) { for (var i = 0; i < n; i++) { var u = rand(-1, 1), a = rand(0, 6.283), r = Math.sqrt(1 - u * u), s = spd * rand(0.8, 1.05); fx(i % 5 ? hex : 0xffffff, x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, o); } }   // a firework
    function fxStep(h) {
      if (!FX) return; var L = FX.live, i, p, k, s, d, n = 0;
      for (i = L.length - 1; i >= 0; i--) {
        p = L[i]; p.t += h; if (p.t >= p.life) { L.splice(i, 1); continue; }
        d = Math.max(0, 1 - p.drag * h); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.drag ? d : 1) - p.g * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (p.y < 0.06 && p.g > 0) { p.y = 0.06; p.vy = Math.abs(p.vy) * 0.3; }
      }
      for (i = 0; i < L.length; i++) { p = L[i]; k = p.t / p.life; s = lerp(p.s0, p.s1, k); E1.set(p.r + p.t * 3, p.r * 2 + p.t * 2, 0); M1.compose(V1.set(p.x, p.y, p.z), Q1.setFromEuler(E1), V2.set(s, s, s)); FX.m.setMatrixAt(n, M1); FX.m.setColorAt(n, C1.setHex(p.c)); n++; }
      FX.m.count = n; FX.m.instanceMatrix.needsUpdate = true; if (FX.m.instanceColor) FX.m.instanceColor.needsUpdate = true;
    }
    function fxKill() { if (!FX) return; scene.remove(FX.m); FX.m.geometry.dispose(); FX.m.material.dispose(); if (FX.m.dispose) FX.m.dispose(); FX = null; }

    /* ------------------------------------------------------------ models. +z is forward for everything */
    var res = [], MATS = {}, GEOS = {};
    function own(x) { res.push(x); return x; }
    function lam(c, e) { var k = c + '_' + (e || 0); return MATS[k] || (MATS[k] = own(new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(e === undefined ? 0.16 : e) }))); }   // a little of their own light: it is night
    function lit(c) { var k = 'b' + c; return MATS[k] || (MATS[k] = own(new THREE.MeshBasicMaterial({ color: c, fog: false }))); }
    function box(w, h, d, m, x, y, z, p, sh) { var k = w + '_' + h + '_' + d, g = GEOS[k] || (GEOS[k] = own(new THREE.BoxGeometry(w, h, d))), b = new THREE.Mesh(g, m); b.position.set(x, y, z); if (sh) b.castShadow = true; p.add(b); return b; }
    function pivot(p, x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
    function add(c, o) { return own(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); }

    var team = [], sleigh = null, H = null, trail = [], reins = null, moon = null, stars = null, STEP = 0.5;
    function buildDeer(i, hp) {
      var g = new THREE.Group(), rig = pivot(g, 0, 0, 0), lead = i === 0, tone = [0xa8703c, 0x9a6334, 0x8a5a30, 0xb07a48][i % 4];
      var hide = own(new THREE.MeshLambertMaterial({ color: tone, emissive: new THREE.Color(tone).multiplyScalar(0.18) })), dark = lam(0x4a2f1a), cream = lam(0xe8d8b8), horn = lam(0xd8c08a), red = lam(0xc8202a), gold = lam(0xffd84a, 0.4), green = lam(0x2f8f3e);
      box(0.72, 0.74, 1.6, hide, 0, 0, 0, rig, true); box(0.5, 0.16, 1.3, cream, 0, -0.36, 0, rig); box(0.3, 0.3, 0.2, cream, 0, 0.22, -0.86, rig);
      box(0.78, 0.8, 0.16, i % 2 ? red : green, 0, 0, 0.36, rig); box(0.78, 0.8, 0.12, i % 2 ? red : green, 0, 0, -0.3, rig); box(0.2, 0.2, 0.1, gold, 0, -0.34, 0.82, rig);
      var neck = pivot(rig, 0, 0.26, 0.74); neck.rotation.x = -0.5; box(0.4, 0.72, 0.4, hide, 0, 0.28, 0, neck); box(0.44, 0.13, 0.44, gold, 0, 0.12, 0, neck);
      var head = pivot(rig, 0, 0.84, 1.06); box(0.44, 0.44, 0.56, hide, 0, 0, 0.06, head, true); box(0.32, 0.28, 0.32, cream, 0, -0.08, 0.44, head); box(0.18, 0.14, 0.08, lam(0x1a1210), 0, -0.02, 0.62, head);
      [-1, 1].forEach(function (s) {
        box(0.08, 0.12, 0.08, lam(0x120c08), s * 0.22, 0.06, 0.2, head); var e = box(0.24, 0.1, 0.14, hide, s * 0.32, 0.14, -0.1, head); e.rotation.z = s * 0.4;
        var a = pivot(head, s * 0.14, 0.2, -0.06); a.rotation.z = -s * 0.5; a.rotation.x = -0.35; box(0.08, 0.7, 0.08, horn, 0, 0.34, 0, a); var t1 = box(0.07, 0.36, 0.07, horn, 0, 0.44, 0.16, a), t2 = box(0.07, 0.34, 0.07, horn, s * 0.14, 0.66, 0, a); t1.rotation.x = 0.8; t2.rotation.z = -s * 0.8;
      });
      var legs = [[-0.24, 0.55], [0.24, 0.55], [-0.24, -0.55], [0.24, -0.55]].map(function (p) { var l = pivot(rig, p[0], -0.3, p[1]); box(0.18, 0.5, 0.2, hide, 0, -0.24, 0, l); var k = pivot(l, 0, -0.46, 0); box(0.14, 0.44, 0.15, dark, 0, -0.2, 0, k); return { l: l, k: k }; });
      var halo = null, gleam = null;
      if (lead) {                                                             // a miner's headlamp on a strap, and the bubble that keeps shots off him
        box(0.5, 0.1, 0.62, lam(0x24282f), 0, 0.2, 0.06, head); box(0.26, 0.24, 0.12, lam(0x3a4048), 0, 0.26, 0.38, head); box(0.2, 0.18, 0.06, lit(0xe8fbff), 0, 0.26, 0.46, head);
        gleam = new THREE.Mesh(own(new THREE.CircleGeometry(0.8, 14)), add(0x9fe8ff, 0.5)); gleam.position.set(0, 0.26, 0.55); head.add(gleam);
        halo = new THREE.Mesh(own(new THREE.IcosahedronGeometry(1.45, 1)), add(0x5ac8ff, 0.13)); halo.position.set(0, 0.15, 0.2); rig.add(halo);
      }
      g.scale.setScalar(RS); scene.add(g);
      return { i: i, name: NAMES[i], g: g, rig: rig, head: head, legs: legs, hide: hide, glow0: hide.emissive.clone(), halo: halo, gleam: gleam, hp: hp, max: hp, flash: 0, dead: false, d: i ? PAIR0 + Math.floor((i - 1) / 2) * PAIR : 0, side: i ? (i % 2 ? -1 : 1) * 1.4 : 0, ph: i * 1.7 };
    }
    function buildSleigh() {
      var g = new THREE.Group(), rig = pivot(g, 0, 0, 0), red = lam(0xb8202a), deep = lam(0x7a121c), gold = lam(0xf2c230, 0.35), white = lam(0xf7f7f2), dark = lam(0x20222a), sack = lam(0x8a6236), k;
      box(2.4, 0.3, 4.4, deep, 0, 0, -0.1, rig, true); [-1, 1].forEach(function (s) {
        box(0.2, 0.95, 4.2, red, s * 1.2, 0.52, -0.2, rig, true); box(0.26, 0.12, 4.3, gold, s * 1.2, 1.02, -0.2, rig); box(0.2, 0.7, 1.0, red, s * 1.2, 1.2, -1.7, rig); box(0.26, 0.12, 1.1, gold, s * 1.2, 1.58, -1.7, rig);
        box(0.16, 0.16, 5.2, gold, s * 0.95, -0.72, 0.1, rig); var c = box(0.16, 0.16, 0.9, gold, s * 0.95, -0.46, 2.92, rig); c.rotation.x = -0.75; [-1.4, 0, 1.4].forEach(function (z) { box(0.12, 0.6, 0.12, gold, s * 0.95, -0.42, z, rig); });
        box(0.24, 0.34, 0.24, gold, s * 1.15, 1.3, 1.7, rig); box(0.16, 0.22, 0.28, lit(0xffe9a0), s * 1.15, 1.3, 1.7, rig);                                                      // carriage lamps
        for (k = 0; k < 5; k++) box(0.06, 0.16, 0.16, k % 2 ? gold : white, s * 1.32, 0.55, -1.7 + k * 0.8, rig);
      });
      var f = box(2.4, 1.1, 0.2, red, 0, 0.5, 2.0, rig); f.rotation.x = 0.35; var cu = box(2.4, 0.5, 0.2, red, 0, 1.2, 2.36, rig); cu.rotation.x = 0.8; box(2.44, 0.14, 0.24, gold, 0, 1.42, 2.6, rig); box(2.4, 1.7, 0.2, red, 0, 0.9, -2.25, rig, true); box(2.2, 0.2, 0.9, dark, 0, 0.7, 0.2, rig);
      box(1.9, 1.5, 1.5, sack, 0, 1.1, -1.4, rig, true); box(1.5, 0.5, 1.2, sack, 0, 2.0, -1.4, rig); [[-0.5, 2.4, -1.2, 0x2f9a48], [0.4, 2.45, -1.5, 0x3a6ad8], [0, 2.6, -1.0, 0xc8202a], [0.55, 2.3, -0.9, 0xf7f7f2]].forEach(function (p, i) { var b = box(0.6, 0.55, 0.55, lam(p[3]), p[0], p[1], p[2], rig); b.rotation.set(0.2 * i, 0.5 * i, 0.2); box(0.62, 0.12, 0.57, gold, 0, 0, 0, b); });
      // the guest editor
      var man = null; guard(function () { man = api.boxMan({ suit: 0xc8202a, hair: 0xf7f7f2, glasses: false, tie: 0xc8202a }); });
      if (man) {
        man.traverse(function (m) { if (m.material && m.material.emissive) m.material.emissive.copy(m.material.color).multiplyScalar(0.16); });
        box(1.24, 0.86, 0.9, red, 0, 1.18, 0.06, man); box(1.28, 0.16, 0.94, dark, 0, 1.06, 0.06, man); box(0.3, 0.24, 0.06, gold, 0, 1.06, 0.55, man); box(0.24, 0.9, 0.06, white, 0, 1.3, 0.53, man);
        box(0.86, 0.5, 0.16, white, 0, 2.06, 0.44, man); box(0.62, 0.34, 0.14, white, 0, 1.74, 0.48, man); box(0.56, 0.12, 0.1, white, 0, 2.28, 0.48, man); box(0.18, 0.15, 0.12, lam(0xe88a7a), 0, 2.36, 0.46, man); [-1, 1].forEach(function (s) { box(0.11, 0.12, 0.05, dark, s * 0.18, 2.48, 0.42, man); box(0.24, 0.07, 0.07, white, s * 0.18, 2.6, 0.43, man); });
        var hat = pivot(man, 0, 2.8, 0); box(1.0, 0.2, 1.0, white, 0, 0.04, 0, hat); box(0.84, 0.26, 0.84, red, 0, 0.26, 0, hat); var h2 = pivot(hat, 0, 0.36, -0.1); h2.rotation.x = -0.5; box(0.56, 0.36, 0.56, red, 0, 0.14, 0, h2); var h3 = pivot(h2, 0, 0.3, -0.06); h3.rotation.x = -0.8; box(0.32, 0.38, 0.32, red, 0, 0.14, 0, h3); box(0.3, 0.3, 0.3, white, 0, 0.44, 0, h3);
        var u = man.userData; [u.la, u.ra].forEach(function (a) { box(0.32, 0.14, 0.32, white, 0, -0.78, 0, a); box(0.3, 0.2, 0.3, dark, 0, -0.94, 0, a); a.rotation.x = -1.2; }); [u.ll, u.rl].forEach(function (l) { l.rotation.x = -1.45; });
        man.scale.setScalar(1.05); man.position.set(0, 0.05, 0.35); rig.add(man);
      }
      g.scale.setScalar(SS); scene.add(g);
      return { g: g, rig: rig, man: man, hat: hat || null, x: 0, y: 0, z: 0, sag: 0, puff: 0 };
    }
    function buildTeam() {
      var hp = Math.max(1, Math.round(maxHp * 0.08 * (MQ ? 1.25 : 1)));       // ?bosshp=100: eight apiece, sixteen for Gerald, eighty in all
      team = NAMES.map(function (n, i) { return buildDeer(i, i ? hp : hp * 2); }); sleigh = buildSleigh();
      var g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 6), 3)); reins = new THREE.LineSegments(g, own(new THREE.LineBasicMaterial({ color: 0xd8a860, fog: false }))); reins.frustumCulled = false; scene.add(reins);
    }
    function buildSky() {
      moon = new THREE.Group(); moon.add(new THREE.Mesh(own(new THREE.CircleGeometry(24, 28)), lit(0xf4f0dc))); [[-8, 7, 5], [9, -3, 3.6], [-3, -11, 3], [11, 10, 2]].forEach(function (c) { var m = new THREE.Mesh(own(new THREE.CircleGeometry(c[2], 14)), lit(0xdcd6bc)); m.position.set(c[0], c[1], 0.2); moon.add(m); });
      var h = new THREE.Mesh(own(new THREE.CircleGeometry(40, 28)), add(0xbfd4ff, 0.16)); h.position.z = -0.5; moon.add(h); moon.position.set(0, 72, -215); moon.lookAt(0, 2, 11); scene.add(moon);
      var n = 260, p = new Float32Array(n * 3), i; for (i = 0; i < n; i++) { var a = i * 2.39996, e = 0.12 + (i % 53) / 53 * 1.35, R = 260; p[i * 3] = Math.cos(a) * Math.cos(e) * R; p[i * 3 + 1] = Math.sin(e) * R; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R; }
      var g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); stars = new THREE.Points(g, own(new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false, fog: false }))); scene.add(stars);
    }
    function clearModels() {
      team.forEach(function (d) { if (d.g.parent) d.g.parent.remove(d.g); }); team = [];
      if (sleigh) { scene.remove(sleigh.g); if (sleigh.man) sleigh.man.traverse(function (m) { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); sleigh = null; }
      [reins, moon, stars].forEach(function (o) { if (o) scene.remove(o); }); reins = moon = stars = null;
      res.forEach(function (r) { guard(function () { r.dispose(); }); }); res = []; MATS = {}; GEOS = {};
    }

    /* ------------------------------------------------------------ flight: the leader steers, everybody else follows his trail */
    function setHead(x, y, z, yaw) { H = { x: x, y: y, z: z, yaw: yaw, vy: 0 }; trail = []; for (var i = 0; i < 60; i++) trail.push({ x: x - Math.sin(yaw) * i * STEP, y: y, z: z - Math.cos(yaw) * i * STEP }); }
    function sample(d, o) {                                                   // the point d behind Gerald, and which way the trail runs there
      var ex = Math.hypot(H.x - trail[0].x, H.y - trail[0].y, H.z - trail[0].z), a, b, k;
      if (d <= ex) { k = ex > 1e-5 ? d / ex : 0; a = H; b = trail[0]; } else { var i = (d - ex) / STEP, n = Math.min(trail.length - 2, Math.floor(i)); k = Math.min(1, i - n); a = trail[n]; b = trail[n + 1]; }
      o.x = lerp(a.x, b.x, k); o.y = lerp(a.y, b.y, k); o.z = lerp(a.z, b.z, k); var j = Math.min(trail.length - 2, Math.floor(d / STEP)); a = trail[j]; b = trail[Math.min(trail.length - 1, j + 2)];
      o.yaw = Math.atan2(a.x - b.x, a.z - b.z); o.pitch = Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z) || 1e-4); return o;
    }
    function fly(h, yaw, rate, v, alt) {
      var left = h, s; while (left > 1e-4) {
        s = Math.min(left, 0.02); left -= s; H.yaw += clamp(turn(yaw, H.yaw), -rate * s, rate * s);
        H.vy += (clamp((alt - H.y) * 2.4, -v * 0.85, v * 0.7) - H.vy) * Math.min(1, s * 7); H.x += Math.sin(H.yaw) * v * s; H.z += Math.cos(H.yaw) * v * s; H.y += H.vy * s;
        while (Math.hypot(H.x - trail[0].x, H.y - trail[0].y, H.z - trail[0].z) >= STEP) { var t = trail[0], L = Math.hypot(H.x - t.x, H.y - t.y, H.z - t.z), q = trail.pop(); q.x = t.x + (H.x - t.x) * STEP / L; q.y = t.y + (H.y - t.y) * STEP / L; q.z = t.z + (H.z - t.z) * STEP / L; trail.unshift(q); }
      }
    }
    var SP = {};
    function placeTeam(h) {
      var sad = 1 - alive() / team.length, pos = reins ? reins.geometry.attributes.position.array : null, n = 0, i;
      team.forEach(function (d) {
        if (d.flash > 0) { d.flash -= h; if (d.flash <= 0) { d.hide.emissive.copy(d.glow0); drawHp(); } }
        if (d.dead) return;
        sample(d.d, SP); var bob = Math.sin(total * 6 + d.ph) * 0.14, c = Math.cos(SP.yaw), s = Math.sin(SP.yaw); d.g.position.set(SP.x + c * d.side, SP.y + bob, SP.z - s * d.side); d.g.rotation.set(-SP.pitch, SP.yaw, 0, 'YXZ');
        d.legs.forEach(function (l, k) { var a = total * 11 + d.ph + (k > 1 ? 2.4 : 0) + (k % 2) * 0.5; l.l.rotation.x = Math.sin(a) * 0.8; l.k.rotation.x = 0.5 + Math.cos(a) * 0.5; }); d.head.rotation.x = Math.sin(total * 11 + d.ph) * 0.08;
        if (d.halo) { d.halo.visible = alive() > 1; d.halo.rotation.y += h; d.halo.material.opacity = 0.1 + 0.05 * Math.sin(total * 5) + d.flash * 2; d.gleam.scale.setScalar(1 + 0.15 * Math.sin(total * 9)); }
      });
      sample(SLEIGH_D, SP); sleigh.sag += (sad * 1.5 - sleigh.sag) * Math.min(1, h * 2);
      sleigh.x = SP.x; sleigh.y = SP.y - 0.6 - sleigh.sag; sleigh.z = SP.z; sleigh.g.position.set(sleigh.x, sleigh.y, sleigh.z); sleigh.g.rotation.set(-SP.pitch * 0.8, SP.yaw, Math.sin(total * (1.5 + sad * 3)) * (0.05 + sad * 0.22), 'YXZ');
      if (sleigh.man) { sleigh.man.userData.la.rotation.x = -1.2 + Math.sin(total * 6) * 0.12; sleigh.man.userData.ra.rotation.x = throwT > 0 ? -2.8 + throwT * 4 : -1.2 + Math.cos(total * 6) * 0.12; }
      if (throwT > 0) throwT -= h;
      if (pos) {                                                              // the traces: pair to pair, up both sides, and in to Gerald
        sleigh.g.updateMatrixWorld(true);
        [-1, 1].forEach(function (sd) {
          var prev = V1.set(sd * 0.7, 0.5, 2.3).applyMatrix4(sleigh.g.matrixWorld), px0 = prev.x, py0 = prev.y, pz0 = prev.z;
          for (i = 4; i >= 0; i--) { var d = team[i ? i * 2 - (sd < 0 ? 1 : 0) : 0]; if (!d || d.dead) continue; pos[n++] = px0; pos[n++] = py0; pos[n++] = pz0; px0 = d.g.position.x; py0 = d.g.position.y; pz0 = d.g.position.z; pos[n++] = px0; pos[n++] = py0; pos[n++] = pz0; }
        });
        reins.geometry.setDrawRange(0, n / 3); reins.geometry.attributes.position.needsUpdate = true;
      }
      sleigh.puff += h; while (sleigh.puff > 0.05) { sleigh.puff -= 0.05; fx(Math.random() < 0.6 ? 0xffe28a : 0xffffff, sleigh.x + rand(-1.2, 1.2), sleigh.y - 0.6, sleigh.z + rand(-1.2, 1.2), rand(-1, 1), rand(-2.5, 0), rand(-1, 1), { life: 1.1, s0: 0.2, s1: 0.02 }); if (sad > 0.6) fx(0x55505c, sleigh.x, sleigh.y, sleigh.z, rand(-1, 1), rand(1, 3), rand(-1, 1), { life: 1.2, s0: 0.5, s1: 1.4 }); }
      bellT -= h; if (bellT <= 0) { bellT = alive() < 4 ? 0.13 : 0.19; bells(sleigh.g.position, alive() / team.length * (Math.floor(total / 0.19) % 2 ? 0.7 : 1)); }
    }
    function alive() { var n = 0; for (var i = 0; i < team.length; i++) if (team[i].hp > 0) n++; return n; }

    /* ------------------------------------------------------------ what he drops: presents, coal, the lamp, himself */
    var S = null, throwT = 0;                                                 // S: everything in the air or painted on the ground
    var GCOL = [0xc8202a, 0x2f9a48, 0x3a6ad8, 0x8a4ac8, 0xf7f7f2];
    function stuffInit() {
      S = { gifts: [], coal: [], marks: [], falls: [], sched: [], lamp: null, lane: null,
        markG: new THREE.RingGeometry(1.7, 2.2, 22), markM: new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }),
        coalG: new THREE.DodecahedronGeometry(0.42, 0), coalM: new THREE.MeshBasicMaterial({ color: 0x140f14, fog: false }), glowG: new THREE.DodecahedronGeometry(0.72, 0), glowM: new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.BackSide }),
        giftG: new THREE.BoxGeometry(1.0, 0.9, 1.0), ribG: new THREE.BoxGeometry(1.04, 0.94, 0.26), giftM: GCOL.map(function (c) { return new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.35) }); }), ribM: new THREE.MeshBasicMaterial({ color: 0xffd84a, fog: false }) };
    }
    function giftMesh(i) { var g = new THREE.Group(); g.add(new THREE.Mesh(S.giftG, S.giftM[i % GCOL.length])); var a = new THREE.Mesh(S.ribG, S.ribM), b = new THREE.Mesh(S.ribG, S.ribM); b.rotation.y = Math.PI / 2; g.add(a); g.add(b); scene.add(g); return g; }
    function addMark(x, z, dur, hex) { var m = new THREE.Mesh(S.markG, S.markM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z); scene.add(m); var k = { m: m, t: 0, dur: dur }; S.marks.push(k); return k; }
    function stuffClear() {
      if (!S) return; S.gifts.concat(S.coal).forEach(function (p) { scene.remove(p.g); }); S.marks.forEach(function (k) { scene.remove(k.m); }); S.falls.forEach(function (d) { d.g.visible = false; });
      S.gifts.length = S.coal.length = S.marks.length = S.sched.length = S.falls.length = 0; lampOff(); laneOff();
    }
    function stuffKill() { if (!S) return; stuffClear(); ['markG', 'markM', 'coalG', 'coalM', 'glowG', 'glowM', 'giftG', 'ribG', 'ribM'].forEach(function (k) { S[k].dispose(); }); S.giftM.forEach(function (m) { m.dispose(); }); S = null; }
    function hurtAt(x, y, z, r, ry) { var p = api.player.position; if (Math.hypot(x - p.x, z - p.z) < r && Math.abs(y - (p.y + 1.3)) < ry) { if (guard(function () { return api.hurt(1); }) && gate('naughty', 5)) shout(NAUGHTY[Math.floor(Math.random() * NAUGHTY.length)]); return true; } return false; }
    function boom(x, y, z, s) { burst([0xffe27a, 0xff8a2a, 0xffffff], x, y, z, Math.round(14 * s), { spd: 9 * s, up: 8 * s, life: 0.6, s0: 0.5 * s, s1: 0.06, g: 14 }); burst(0xeaf2ff, x, y, z, Math.round(10 * s), { spd: 6 * s, up: 7 * s, life: 0.9, s0: 0.3, s1: 0.1, g: 15 }); }
    function throwGift(tx, tz, i) {
      var y0 = sleigh.y + 1.6, g = 15, t = rand(1.35, 1.55); throwT = 0.3; addMark(tx, tz, t);
      var m = giftMesh(i); m.position.set(sleigh.x, y0, sleigh.z); S.gifts.push({ g: m, vx: (tx - sleigh.x) / t, vz: (tz - sleigh.z) / t, vy: (0.4 - y0 + 0.5 * g * t * t) / t, a: g, t: t, c: GCOL[i % GCOL.length], r: rand(2, 5) });
      if (gate('launch', 0.09)) play('fireball.launch', at(sleigh, 22, { gain: 0.7, pitch: 4 })); play('ui.tick', at({ x: tx, y: 0, z: tz }, 40, { pitch: -7, gain: 0.7, gate: 0.1 }));
    }
    function throwCoal(spread) {
      var p = api.player.position, v = P().coalV, sx = sleigh.x, sy = sleigh.y + 1.6, sz = sleigh.z, d = Math.hypot(p.x - sx, p.z - sz, sy - 1.3), t = d / v * 0.75, tx = p.x + F.pvx * t, tz = p.z + F.pvz * t, dx = tx - sx, dz = tz - sz, dy = p.y + 1.3 - sy, c = Math.cos(spread), s = Math.sin(spread), L = Math.hypot(dx, dy, dz) || 1;
      var g = new THREE.Group(); g.add(new THREE.Mesh(S.coalG, S.coalM)); g.add(new THREE.Mesh(S.glowG, S.glowM)); g.position.set(sx, sy, sz); scene.add(g); S.coal.push({ g: g, vx: (dx * c - dz * s) / L * v, vy: dy / L * v, vz: (dx * s + dz * c) / L * v, t: 0 });
      throwT = 0.3; if (gate('launch', 0.09)) play('fireball.launch', at(sleigh, 22));
    }
    function solid(x, y, z) { return api.solid ? api.solid(x, y, z) : api.collide(x, z, 0.05); }
    function stuffStep(dt, live) {
      if (!S) return; var i, p, n = Math.max(1, Math.ceil(dt / 0.025)), h = dt / n, j, q;
      for (j = 0; j < n; j++) {
        for (i = S.gifts.length - 1; i >= 0; i--) {
          p = S.gifts[i]; q = p.g.position; p.t -= h; p.vy -= p.a * h; q.x += p.vx * h; q.y += p.vy * h; q.z += p.vz * h; p.g.rotation.x += p.r * h; p.g.rotation.z += p.r * 0.7 * h;
          if (q.y < 0.5) { boom(q.x, 0.6, q.z, 1.1); burst(p.c, q.x, 0.8, q.z, 8, { spd: 7, up: 9, life: 0.8, s0: 0.35, s1: 0.1, g: 16 }); if (gate('gboom', 0.05)) play('fireball.burst', at(q, 14)); if (live) hurtAt(q.x, 1.0, q.z, 2.35, 1.4); scene.remove(p.g); S.gifts.splice(i, 1); }
        }
        for (i = S.coal.length - 1; i >= 0; i--) {
          p = S.coal[i]; q = p.g.position; p.t += h; q.x += p.vx * h; q.y += p.vy * h; q.z += p.vz * h; p.g.rotation.x += 7 * h; p.g.rotation.y += 5 * h; var hit = live && hurtAt(q.x, q.y, q.z, 0.95, 1.35);
          if (hit || q.y < 0.3 || p.t > 5 || solid(q.x, q.y, q.z)) { burst([0x2a262c, 0xff8a2a], q.x, Math.max(0.3, q.y), q.z, 7, { spd: 5, up: 5, life: 0.5, s0: 0.28, s1: 0.05, g: 14 }); if (gate('cboom', 0.08)) play('thud', at(q, 12)); scene.remove(p.g); S.coal.splice(i, 1); }
        }
        for (i = S.falls.length - 1; i >= 0; i--) {                           // a reindeer that has withdrawn, on his way down
          p = S.falls[i]; q = p.g.position; p.t += h; if (p.down) { if (p.t > 2.2) { p.g.scale.setScalar(RS * Math.max(0.01, 1 - (p.t - 2.2) / 0.4)); if (p.t > 2.6) { p.g.visible = false; burst(0xffffff, q.x, 0.8, q.z, 8, { spd: 2.5, up: 3, life: 0.7, s0: 0.4, s1: 0.8, drag: 2 }); S.falls.splice(i, 1); } } continue; }
          p.vy -= 17 * h; q.x += p.vx * h; q.y += p.vy * h; q.z += p.vz * h; p.g.rotation.x += p.sx * h; p.g.rotation.z += p.sz * h; if (Math.random() < h * 26) fx(0x8a8f9c, q.x, q.y, q.z, rand(-1, 1), rand(0, 2), rand(-1, 1), { life: 0.9, s0: 0.4, s1: 1.1 });
          if (q.y < 0.65) { q.y = 0.65; p.down = true; p.t = 0; p.g.rotation.set(0, p.g.rotation.y, Math.PI * 0.92); burst(0xf2f7ff, q.x, 0.4, q.z, 26, { spd: 9, up: 9, life: 1.0, s0: 0.5, s1: 0.12, g: 15 }); play('slam', at(q, 16)); play('thud', at(q, 16)); guard(function () { api.shake(0.35, 0.25); }); }
        }
      }
      for (i = S.marks.length - 1; i >= 0; i--) { p = S.marks[i]; p.t += dt; if (p.t >= p.dur) { scene.remove(p.m); S.marks.splice(i, 1); } else p.m.scale.setScalar(lerp(1.5, 0.85, p.t / p.dur)); }
      S.markM.opacity = 0.55 + 0.35 * Math.abs(Math.sin(total * 11));
    }
    function lampOff() { if (S && S.lamp) { scene.remove(S.lamp.spot); scene.remove(S.lamp.cone); S.lamp.gs.forEach(function (g) { g.dispose(); }); S.lamp = null; } }
    function lampOn() {
      lampOff(); var gs = [new THREE.CircleGeometry(2.3, 24), new THREE.CylinderGeometry(0.15, 2.3, 1, 16, 1, true)], ms = [0.34, 0.12].map(function (o) { return new THREE.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }); }), p = api.player.position, a = rand(0, 6.283);
      var spot = new THREE.Mesh(gs[0], ms[0]), cone = new THREE.Mesh(gs[1], ms[1]); spot.rotation.x = -Math.PI / 2; scene.add(spot); scene.add(cone); S.lamp = { spot: spot, cone: cone, gs: gs.concat(ms), x: p.x + Math.cos(a) * 9, z: p.z + Math.sin(a) * 9, ms: ms, t: 0, fired: false };
    }
    function lampStep(h, live) {                                              // it hunts him slower than he runs, stops, and half a second later everything under it cooks. -> true when finished
      var L = S.lamp, p = api.player.position, g = team[0].g.position; if (!L) return true; L.t += h;
      if (L.t < 2.7) { var dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz), s = Math.min(d, P().lamp * h); if (d > 0.01) { L.x += dx / d * s; L.z += dz / d * s; } }
      var lock = L.t >= 2.7, fire = L.t >= 3.2; if (lock && !L.locked) { L.locked = true; play('ui.tick', { pitch: 5 }); }
      if (fire && !L.fired) { L.fired = true; boom(L.x, 0.5, L.z, 1.2); play('plasma', at({ x: L.x, y: 1, z: L.z }, 20)); play('fireball.burst', at({ x: L.x, y: 1, z: L.z }, 16)); if (live) hurtAt(L.x, 1.2, L.z, 2.3, 3); }
      L.spot.position.set(L.x, 0.13, L.z); var red = lock && Math.floor(L.t * 14) % 2; L.ms.forEach(function (m, i) { m.color.setHex(fire ? 0xffffff : red ? 0xff4a4a : 0xbff0ff); m.opacity = (i ? 0.12 : 0.34) * (fire ? 4 * Math.max(0, 1 - (L.t - 3.2) / 0.35) : 1); });
      V1.set(g.x, g.y + 1.4, g.z); V2.set(L.x, 0, L.z).sub(V1); var len = V2.length() || 1; L.cone.position.copy(V1).addScaledVector(V2, 0.5); L.cone.scale.set(1, len, 1); L.cone.quaternion.setFromUnitVectors(UP, V2.multiplyScalar(-1 / len));
      if (L.t > 3.55) { lampOff(); return true; } return false;
    }
    function laneOff() { if (S && S.lane) { scene.remove(S.lane.m); S.lane.m.geometry.dispose(); S.lane.m.material.dispose(); S.lane = null; } }
    function laneAlt(d) { return 1.9 + Math.max(0, d - 5) * 0.62; }           // how high Gerald is, d units short of the man he is aimed at
    function laneClear(px, pz, dx, dz, far) {                                 // the roofs under a low pass, coming in and going out again
      return !(api.places || []).some(function (b) { var rx = b.x - px, rz = b.z - pz, s = rx * dx + rz * dz, o = Math.abs(rx * dz - rz * dx); return s > -far - 4 && s < 34 && o < Math.max(b.w, b.d) * 0.62 + 2.2 && laneAlt(Math.max(0, Math.abs(s) - Math.max(b.w, b.d) * 0.6)) < b.h * 1.45 + 2.2; });
    }

    /* ------------------------------------------------------------ the fight */
    var phase = '', pT = 0, total = 0, maxHp = 100, F = null, env = null, D = null, ship = null, fired = false, musicOn = false;
    function P() { return PH[F ? F.phase : 1]; }
    function carol() { var n = MQ ? 'carol2' : 'carol'; try { if (window.Riff && Riff.has && Riff.has(n)) return n; } catch (e) {} return MQ ? 'magician' : 'boss'; }    // carol.js, or the year-round track without it
    function music(n) { musicOn = n !== 'silence'; say('music', n); }
    function fightInit() { var p = api.player.position; F = { mode: 'idle', t: 0, phase: 1, last: '', dir: Math.random() < 0.5 ? 1 : -1, px: p.x, pz: p.z, pvx: 0, pvz: 0, body: 0, shut: 0, taught: 0, diveCool: 0 }; }
    function circle(h, v) {
      var p = api.player.position, cx = clamp(p.x * 0.6, -20, 20), cz = clamp(p.z * 0.6, -20, 20), rx = H.x - cx, rz = H.z - cz, r = Math.hypot(rx, rz) || 1, nx = rx / r, nz = rz / r, k = clamp((r - RAD) / 9, -1.4, 1.4);
      fly(h, Math.atan2(nz * F.dir - nx * k, -nx * F.dir - nz * k), 1.25, v, ALT + Math.sin(total * 0.55) * 1.6);
    }
    function choose() {
      var bag = ['gifts', 'coal', 'dive', 'gifts', 'coal']; if (F.phase > 1) bag.push('lamp', 'dive'); if (alive() === 1) bag = ['lamp', 'dive', 'coal', 'lamp', 'gifts'];
      var a = bag[Math.floor(Math.random() * bag.length)]; if (a === F.last) a = bag[Math.floor(Math.random() * bag.length)];
      if (a === 'dive') { var p = api.player.position, dx = p.x - H.x, dz = p.z - H.z, L = Math.hypot(dx, dz) || 1; if (L < 13 || F.diveCool > 0 || !laneClear(p.x, p.z, dx / L, dz / L, L)) a = Math.random() < 0.5 ? 'gifts' : 'coal'; }
      return a;
    }
    function attack(a) {
      var i, n, p = api.player.position; F.mode = a; F.last = a; F.t = 0; S.sched.length = 0; showCap(CAPS[a][0], CAPS[a][1]);
      if (a !== 'dive' && gate('ho', 5)) { n = LAUGHS[Math.floor(Math.random() * LAUGHS.length)]; shout(n[0], n[1]); }
      if (a === 'gifts') { n = P().gifts; for (i = 0; i < n; i++) S.sched.push({ t: 0.5 + i * 0.24, k: 'gift', i: i }); F.dur = 0.5 + n * 0.24 + 0.6; }
      else if (a === 'coal') { n = P().coal; play('windup', at(sleigh, 30, { dur: 0.7 })); for (i = 0; i < n; i++) S.sched.push({ t: 0.75 + Math.floor(i / 2) * 0.32, k: 'coal', a: (i % 2 ? 1 : -1) * (i < 2 ? 0.03 : rand(0.06, 0.2)) }); F.dur = 0.75 + n * 0.16 + 0.6; }
      else if (a === 'dive') {
        play('windup', at(H, 30, { dur: 1.4 })); var m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 46), new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.position.y = 0.14; scene.add(m);
        S.lane = { m: m, x: p.x, z: p.z, dx: 0, dz: 1, lock: false, gone: 0 }; F.dur = 9;
      } else { lampOn(); F.dur = 9; play('windup', at(H, 30, { dur: 1.4, gain: 0.6 })); }
    }
    function diveStep(h) {                                                    // -> true when he is on his way up again
      var L = S.lane, p = api.player.position, dx, dz, l, s; if (!L) return true;
      if (F.t < 1.4) {
        if (F.t < 1.0) circle(h, P().v); else { s = (H.x - L.x) * L.dx + (H.z - L.z) * L.dz; fly(h, Math.atan2(L.x + L.dx * (s + 5) - H.x, L.z + L.dz * (s + 5) - H.z), 3.6, P().v * 0.7, ALT); }   // on to the line he has painted
        if (F.t < 1.0) { dx = p.x - H.x; dz = p.z - H.z; l = Math.hypot(dx, dz) || 1; L.x = p.x; L.z = p.z; L.dx = dx / l; L.dz = dz / l; }
        L.m.position.set(L.x, 0.14, L.z); L.m.rotation.y = Math.atan2(L.dx, L.dz); L.m.material.opacity = 0.16 + 0.22 * Math.abs(Math.sin(total * (F.t < 1.0 ? 8 : 24))); return false;
      }
      if (!L.lock) { L.lock = true; play('dash', at(H, 30)); shout('HO!', 1, { pitch: 135 }); }
      s = (H.x - L.x) * L.dx + (H.z - L.z) * L.dz; var ax = L.x + L.dx * (s + 5), az = L.z + L.dz * (s + 5); fly(h, Math.atan2(ax - H.x, az - H.z), 3.6, P().dive, s < 0 ? laneAlt(-s - 3) : laneAlt(s + 1));
      if (s > 6) { L.gone += h; L.m.material.opacity = Math.max(0, 0.3 - L.gone); }
      return s > 21;
    }
    function ramming() {                                                      // antlers, hooves, runners
      var i, d, g; for (i = 0; i < team.length; i++) { d = team[i]; if (d.dead) continue; g = d.g.position; if (g.y < 5 && hurtAt(g.x, g.y, g.z, 1.45, 1.75)) return; }
      if (sleigh.y < 5.5) hurtAt(sleigh.x, sleigh.y, sleigh.z, 2.2, 2.2);
    }
    function fightStep(h) {
      var p = api.player.position, k = Math.min(1, h * 5), i, s, n = alive(), ph = n >= 7 ? 1 : n >= 4 ? 2 : 3;
      if (h > 5e-4) { F.pvx += (clamp((p.x - F.px) / h, -10, 10) - F.pvx) * k; F.pvz += (clamp((p.z - F.pz) / h, -10, 10) - F.pvz) * k; } F.px = p.x; F.pz = p.z;
      if (ph > F.phase) { F.phase = ph; if (ph === 2) speech('"Those reindeer were on fixed-term contracts! I am too old for this submission system."'); }
      if (n === 1 && !F.alone) { F.alone = true; speech('"Gerald! You are corresponding author now. Correspond!"'); say('showToast', 'GERALD IS OPEN TO CORRESPONDENCE. SHOOT GERALD.'); play('shatter', at(H, 30, { gain: 0.7 })); drawHp(); }
      if (F.diveCool > 0) F.diveCool -= h; F.t += h;
      while (S.sched.length && S.sched[0].t <= F.t) {
        s = S.sched.shift(); if (s.k === 'coal') { throwCoal(s.a); continue; }
        var x = p.x, z = p.z, a = rand(0, 6.283), r = s.i ? rand(1.5, 3 + s.i * 0.9) : 0; for (i = 0; i < 6; i++) { x = p.x + F.pvx * 0.7 + Math.cos(a) * r; z = p.z + F.pvz * 0.7 + Math.sin(a) * r; if (!api.collide(x, z, 0.6)) break; a += 1.1; } throwGift(x, z, s.i);
      }
      if (F.mode === 'dive') { if (diveStep(h)) { laneOff(); F.mode = 'idle'; F.t = 0; F.diveCool = 7; F.dir = (H.x - p.x * 0.6) * Math.cos(H.yaw) - (H.z - p.z * 0.6) * Math.sin(H.yaw) > 0 ? -1 : 1; } }
      else { circle(h, P().v * (F.mode === 'lamp' ? 0.75 : 1)); if (F.mode === 'lamp' && lampStep(h, true) || F.mode !== 'idle' && F.mode !== 'lamp' && F.t > F.dur) { F.mode = 'idle'; F.t = 0; } else if (F.mode === 'idle' && F.t > P().idle) attack(choose()); }
      placeTeam(h); ramming();
    }

    /* ------------------------------------------------------------ taking fire */
    function seg(a, b, c, r) { var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz, t = L > 1e-9 ? clamp(((c.x - a.x) * dx + (c.y - a.y) * dy + (c.z - a.z) * dz) / L, 0, 1) : 0; return Math.hypot(a.x + dx * t - c.x, a.y + dy * t - c.y, a.z + dz * t - c.z) < r ? t : -1; }
    function hitTest(pos, prev, kind) {
      if (!self.active || (phase !== 'fight' && phase !== 'arrive') || !sleigh || !pos) return null;
      var chain = !!(kind && typeof kind === 'object' && kind.kind === 'chain'), a = prev || pos, i, d, t, best = null, bt = 2;
      for (i = 0; i < team.length; i++) { d = team[i]; if (d.dead) continue; V1.set(d.g.position.x, d.g.position.y + 0.25, d.g.position.z); t = seg(a, pos, V1, DEER_R); if (t >= 0 && t < bt) { bt = t; best = d; } }
      if (!best) {
        V1.set(sleigh.x, sleigh.y + 1.2, sleigh.z); t = seg(a, pos, V1, SLEIGH_R); if (t < 0) return null; var x = lerp(a.x, pos.x, t), y = lerp(a.y, pos.y, t), z = lerp(a.z, pos.z, t);
        if (gate('clank', 0.07)) play('hit.armour', at({ x: x, y: y, z: z }, 40, { gain: 0.7 })); burst(0xfff2b0, x, y, z, 3, { spd: 7, up: 5, life: 0.3, s0: 0.2, s1: 0.03, g: 18 }); if (F && (++F.body === 4 || F.body === 40)) say('showToast', 'THE SLEIGH IS ARMOURED. SHOOT THE REINDEER.'); return chain ? 'chain' : 'body';
      }
      var hx = lerp(a.x, pos.x, bt), hy = lerp(a.y, pos.y, bt), hz = lerp(a.z, pos.z, bt);
      if (best.i === 0 && alive() > 1) { best.flash = 0.1; if (gate('block', 0.07)) play('hit.block', at({ x: hx, y: hy, z: hz }, 40)); burst(0x8fe0ff, hx, hy, hz, 4, { spd: 6, up: 4, life: 0.3, s0: 0.2, s1: 0.03, g: 8 }); if (F && (++F.shut === 3 || F.shut === 30)) say('showToast', 'GERALD IS CORRESPONDING AUTHOR. HE GOES LAST.'); return chain ? 'chain' : 'body'; }
      best.hp = Math.max(0, best.hp - (kind === 'bfg' ? 5 : 1)); best.flash = 0.09; best.hide.emissive.setHex(0xffffff);
      var hp = 0, mx = 0; team.forEach(function (q) { hp += q.hp; mx += q.max; });
      burst(0xf4f8ff, hx, hy, hz, 7, { spd: 6, up: 5, life: 0.5, s0: 0.26, s1: 0.05, g: 14 });                // it is a snowball, after all
      if (best.hp > 0) { if (chain) { if (gate('tick', 0.07)) play('hit.armour', at(best.g.position, 40, { gain: 0.45, pitch: 3 })); } else play('hit.weak', at(best.g.position, 40, { k: 1 - hp / mx })); } else down(best, hp, mx);
      drawHp(); return chain ? 'chain' : 'weak';
    }
    function down(d, hp, mx) {
      d.dead = true; var g = d.g.position, n = alive(); play('hit.crit', at(g, 40, { k: 1 - hp / mx })); play('enemy.pain', at(g, 34, { pitch: 5 })); burst([0xffd84a, 0xffffff, 0xc8202a], g.x, g.y, g.z, 22, { spd: 9, up: 8, life: 0.9, s0: 0.35, s1: 0.05, g: 13 });
      if (d.halo) d.halo.visible = false; d.g.rotation.order = 'XYZ'; S.falls.push({ g: d.g, vx: Math.sin(H.yaw) * 7 + rand(-3, 3), vy: 5, vz: Math.cos(H.yaw) * 7 + rand(-3, 3), sx: rand(4, 8), sz: rand(-6, 6), t: 0, down: false });
      if (n) showCap(d.name + ' HAS WITHDRAWN', n + (n === 1 ? ' REINDEER TO GO' : ' REINDEER TO GO'), 2.0); else setPhase('fall');
      if (n && gate('lost', 4)) shout(LOST[Math.floor(Math.random() * LOST.length)].replace('%', d.name));
    }

    /* ------------------------------------------------------------ the end of him: a pause, the drop, the bang, the presents */
    var T_DROP = 1.7, T_HIT = 3.7, T_UP = 4.8, T_BANNER = 7.2, T_END = 11.6, GN = 84;
    function fallInit() {
      self.ended = true; self.cinematic = true; stuffClear(); rootClass('qb-cine', true); music('silence'); rm('cap'); rm('ind'); rm('hp'); rm('shout'); barks.length = 0; say('setHud', false); team.forEach(function (d) { d.g.visible = false; }); if (reins) reins.visible = false;
      // where it comes down: on a road, with a clear view of it along the road, and not on him
      var p = api.player.position, best = null, bc = 1e9;
      [-10, 10].forEach(function (z) { [-26, -16, -8, 8, 16, 26].forEach(function (x) { [-1, 1].forEach(function (sd) { var cx = x + sd * 17, c = Math.hypot(x - sleigh.x, z - sleigh.z) * 0.4; if (Math.abs(cx) > 43) return; if (Math.hypot(x - p.x, z - p.z) < 8) c += 60; if (Math.hypot(cx - p.x, z - p.z) < 3) c += 20; if (api.collide(cx, z, 0.8)) c += 80; if (c < bc) { bc = c; best = { x: x, z: z, sd: sd }; } }); }); });
      D = { x0: sleigh.x, y0: sleigh.y, z0: sleigh.z, yaw: sleigh.g.rotation.y, x: best.x, z: best.z, cx: best.x + best.sd * 17, cz: best.z, step: 0, parts: [], shake: 0, gifts: null, hat: null, up: 0, skipped: false };
      play('shatter', at(sleigh, 30)); play('enemy.pain', at(sleigh, 30, { pitch: -4 })); drawFall(0, 0);
    }
    function drawFall(h, T) {
      var s = sleigh, u, k; if (!s) return;
      if (T < T_DROP) {                                                       // nothing is holding it up, and for a moment and a half nobody mentions it
        u = smooth(T / 0.8); s.x = D.x0 + Math.sin(D.yaw) * 4 * u; s.z = D.z0 + Math.cos(D.yaw) * 4 * u; s.y = lerp(D.y0, Math.max(21, D.y0 + 2), u) + Math.sin(T * 3) * 0.15; s.g.position.set(s.x, s.y, s.z); s.g.rotation.set(0, D.yaw, Math.sin(T * 5) * 0.06, 'YXZ');
        if (s.man) { s.man.userData.la.rotation.x = s.man.userData.ra.rotation.x = T < 0.9 ? -1.2 : lerp(-1.2, -2.9, smooth((T - 0.9) / 0.3)); s.man.rotation.x = T > 0.7 ? 0.25 * smooth((T - 0.7) / 0.2) : 0; }
        var a = D.yaw + 0.75; camera.position.set(s.x + Math.sin(a) * 10, s.y + 2.2, s.z + Math.cos(a) * 10); camera.up.set(0, 1, 0); camera.lookAt(s.x, s.y + 1.4, s.z);
      } else {
        if (D.step < 2) { D.step = 2; D.sx = s.x; D.sy = s.y; D.sz = s.z; rm('cap'); play('whistle', { dur: 2, gain: 0.6 }); laugh(1, { fall: 1.9, vol: 1.1 }); }
        k = clamp((T - T_DROP) / (T_HIT - T_DROP), 0, 1); u = k * k; s.x = lerp(D.sx, D.x, lerp(k, u, 0.5)); s.z = lerp(D.sz, D.z, lerp(k, u, 0.5)); s.y = lerp(D.sy, 0.8, u); s.g.position.set(s.x, s.y, s.z); s.g.rotation.set(0.9 * smooth(k * 2) + k * 1.5, D.yaw + k * 5, k * k * 9, 'YXZ');
        if (h > 0) for (var i = 0; i < Math.ceil(h * 60); i++) { fx(Math.random() < 0.5 ? 0xff8a2a : 0x4a4650, s.x + rand(-1, 1), s.y + rand(0, 2), s.z + rand(-1, 1), rand(-2, 2), rand(2, 7), rand(-2, 2), { life: rand(0.6, 1.4), s0: 0.6, s1: 1.8 }); if (Math.random() < 0.3) fx(GCOL[i % 5], s.x, s.y + 1.5, s.z, rand(-5, 5), rand(2, 8), rand(-5, 5), { life: 1.6, s0: 0.5, s1: 0.4, g: 12 }); }
        groundCam(s.y + 0.5, 0);
      }
    }
    function groundCam(y, back) { var sd = D.cx > D.x ? 1 : -1; camera.position.set(D.cx + sd * back + rand(-1, 1) * D.shake, 3.6 + back * 0.25 + rand(-1, 1) * D.shake, D.cz + rand(-1, 1) * D.shake); camera.up.set(0, 1, 0); camera.lookAt(D.x, y, D.z); }
    function crash() {
      var s = sleigh, i; D.step = 3; D.shake = 1.0; setFlash(0.85); say('stinger', 'impact'); play('quake'); play('explosion', at({ x: D.x, y: 2, z: D.z }, 40)); play('explosion', at({ x: D.x, y: 2, z: D.z }, 40, { delay: 0.22, pitch: -4, gate: 0 })); play('gib', { delay: 0.05 });
      if (s.hat) { s.hat.updateMatrixWorld(true); scene.attach(s.hat); D.hat = { g: s.hat, t: 0 }; s.hat.visible = false; }
      s.g.updateMatrixWorld(true); var L = []; s.rig.traverse(function (m) { if (m.isMesh) L.push(m); });
      L.forEach(function (m) { scene.attach(m); var a = rand(0, 6.283), v = rand(4, 15); m.position.set(D.x + Math.cos(a) * 0.6, rand(0.6, 2.4), D.z + Math.sin(a) * 0.6); D.parts.push({ m: m, vx: Math.cos(a) * v, vy: rand(9, 24), vz: Math.sin(a) * v, sx: rand(-9, 9), sz: rand(-9, 9), rest: 0 }); }); s.g.visible = false;
      D.crater = new THREE.Group(); var dark = own(new THREE.MeshBasicMaterial({ color: 0x14101a, fog: true })), c = new THREE.Mesh(own(new THREE.CircleGeometry(5.2, 20)), dark); c.rotation.x = -Math.PI / 2; c.position.y = 0.16; D.crater.add(c); for (i = 0; i < 10; i++) { var a2 = i / 10 * 6.283, w = box(rand(0.8, 1.6), rand(0.4, 1.0), rand(0.8, 1.5), lam(0xdfe8f6), Math.cos(a2) * 5.2, 0.2, Math.sin(a2) * 5.2, D.crater); w.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(-0.4, 0.4)); } D.crater.position.set(D.x, 0, D.z); scene.add(D.crater);
      burst([0xffe27a, 0xff8a2a, 0xffffff], D.x, 1.5, D.z, 130, { spd: 22, up: 26, life: 1.3, s0: 1.3, s1: 0.1, g: 18, jit: 1.5 }); burst([0x3a3640, 0x5a5560], D.x, 2, D.z, 46, { spd: 13, up: 17, life: 1.7, s0: 1.3, s1: 2.2, drag: 0.9, jit: 2 }); burst(0xf2f7ff, D.x, 0.5, D.z, 90, { spd: 24, up: 15, life: 1.4, s0: 0.6, s1: 0.15, g: 18 });
    }
    function eruptInit() {                                                    // every present in the sack, straight up, each one a firework at the top
      D.step = 4; var b = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1, 1, 1)), own(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 })), GN), r = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1.04, 1.04, 0.28)), own(new THREE.MeshBasicMaterial({ color: 0xffd84a, fog: false })), GN * 2), i; b.frustumCulled = r.frustumCulled = false; D.gifts = { b: b, r: r, list: [] };
      for (i = 0; i < GN; i++) { var a = rand(0, 6.283), v = rand(0.5, 7.5); D.gifts.list.push({ t0: i < 14 ? rand(0, 0.1) : (i - 14) * 0.052, x: D.x, y: 0.5, z: D.z, vx: Math.cos(a) * v, vy: rand(17, 31), vz: Math.sin(a) * v, r: rand(0, 6), s: rand(0.7, 1.25), c: GCOL[i % 5], on: false, gone: false }); b.setColorAt(i, C1.setHex(GCOL[i % 5])); }
      scene.add(b); scene.add(r); play('explosion', at({ x: D.x, y: 2, z: D.z }, 40, { pitch: 5, gate: 0 })); play('dispel', { gain: 0.8, pitch: 5 }); D.shake = 0.5;
      if (D.hat) { D.hat.g.visible = true; D.hat.g.position.set(D.x + (D.cx > D.x ? 5 : -5), 17, D.z + 1.5); D.hat.g.scale.setScalar(1.5); }
    }
    var FWC = [0xff5a5a, 0x5aff8a, 0x6ab8ff, 0xd08aff, 0xffd84a];
    function eruptStep(h, T) {
      var G = D.gifts, t = T - T_UP, i, p; if (!G) return;
      for (i = 0; i < G.list.length; i++) {
        p = G.list[i]; if (!p.on && t >= p.t0) { p.on = true; burst([0xffe27a, 0xffffff], D.x, 0.8, D.z, 3, { spd: 5, up: 12, life: 0.5, s0: 0.4, s1: 0.05, g: 10 }); if (gate('pop', 0.12)) play('fireball.launch', { gain: 0.6, pitch: rand(2, 9) }); }
        if (p.on && !p.gone) { p.vy -= 17 * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.r += h * 6; fx(p.c === 0xf7f7f2 ? 0xffd84a : p.c, p.x, p.y, p.z, 0, -1, 0, { life: 0.4, s0: 0.25, s1: 0.02 }); if (p.vy < 1.5) { p.gone = true; shell(FWC[i % 5], p.x, p.y, p.z, 15, rand(6, 11), { life: rand(0.9, 1.5), s0: 0.42, s1: 0.06, g: 5, drag: 0.9 }); if (gate('fw', 0.09)) play('fireball.burst', { gain: 0.75, pitch: rand(0, 8), pan: clamp((p.z - D.z) / 12, -0.7, 0.7) }); } }
        var s = p.on && !p.gone ? p.s : 0.0001; E1.set(p.r, p.r * 0.7, 0); Q1.setFromEuler(E1); M1.compose(V1.set(p.x, p.y, p.z), Q1, V2.set(s, s, s)); G.b.setMatrixAt(i, M1); G.r.setMatrixAt(i * 2, M1); E1.set(p.r, p.r * 0.7, 0); Q1.setFromEuler(E1).multiply(QY); M1.compose(V1, Q1, V2); G.r.setMatrixAt(i * 2 + 1, M1);
      }
      if (t > 3 && T < T_END - 0.6 && (D.up -= h) <= 0) {                     // and a few more, high up, for as long as the banner is there
        D.up = rand(0.16, 0.4); i = Math.floor(rand(0, 5)); shell(FWC[i], D.x + rand(-9, 9), rand(17, 27), D.z + rand(-15, 15), 24, rand(8, 13), { life: rand(1.1, 1.7), s0: 0.5, s1: 0.06, g: 4, drag: 0.8 }); if (gate('fw', 0.09)) play('fireball.burst', { gain: 0.6, pitch: rand(0, 8), pan: rand(-0.6, 0.6) });
      }
      G.b.instanceMatrix.needsUpdate = G.r.instanceMatrix.needsUpdate = true; if (G.b.instanceColor) G.b.instanceColor.needsUpdate = true;
      if (D.hat) { var H2 = D.hat; H2.t += h; if (H2.g.position.y > 0.4) { H2.g.position.y = Math.max(0.35, H2.g.position.y - h * 2.7); H2.g.rotation.set(Math.sin(H2.t * 1.6) * 0.3, H2.t * 0.6, Math.sin(H2.t * 2.1) * 0.5); H2.g.position.x += Math.cos(H2.t * 2.1) * h * 1.4; } else H2.g.rotation.set(0, H2.g.rotation.y, 0); }   // his hat, some time after the rest of him
    }
    var QY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    function partsStep(h) { D.parts.forEach(function (p) { if (p.rest) return; p.vy -= 24 * h; p.m.position.x += p.vx * h; p.m.position.y += p.vy * h; p.m.position.z += p.vz * h; p.m.rotation.x += p.sx * h; p.m.rotation.z += p.sz * h; if (p.m.position.y < 0.15 && p.vy < 0) { p.m.position.y = 0.15; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; p.sx *= 0.4; p.sz *= 0.4; if (Math.abs(p.vy) < 1.5) p.rest = 1; } }); }
    function fallStep(h, T) {
      if (T < T_HIT) { drawFall(h, T); if (T > 0.8 && !D.said) { D.said = true; showCap('"AH."', NAME, 1.2); guard(function () { api.speak(VOICE, 'a'); }); } return; }
      if (D.step < 3) { drawFall(0, T_HIT); crash(); }
      var t = T - T_HIT; D.shake *= Math.exp(-2.6 * h); setFlash(0.85 * (1 - t / 0.45)); partsStep(h);
      if (T >= T_UP && D.step < 4) eruptInit(); eruptStep(h, T);
      if (T >= T_BANNER && !D.banner) { D.banner = true; dom.banner = el('div', 'qs-banner', 'MANUSCRIPT ACCEPTED<small>THE SPECIAL ISSUE IS NOW CLOSED. ' + (api.newYear ? 'HAPPY NEW YEAR' : 'MERRY CHRISTMAS') + '.</small>'); say('stinger', 'victory'); }
      if (dom.banner) dom.banner.style.opacity = String(clamp((T - T_BANNER) / 0.7, 0, 1) * clamp((T_END - T) / 0.5, 0, 1));
      var k = smooth((T - T_UP) / 1.6); groundCam(lerp(1.6, 14, k), k * 5); if (T >= T_END) setPhase('launch');
    }

    /* ------------------------------------------------------------ and away: the editor's own rocket, from open ground with room round it */
    function launch() {
      rm('banner'); rm('cap'); setFlash(0); self.cinematic = true;
      if (D && D.gifts) { scene.remove(D.gifts.b); scene.remove(D.gifts.r); }
      if (D) { D.parts.forEach(function (p) { if (!p.rest) { p.m.position.y = 0.15; p.rest = 1; } }); if (D.hat) { D.hat.g.position.y = 0.35; D.hat.g.rotation.set(0, D.hat.g.rotation.y, 0); } }   // skipped: what was in the air has landed
      var best = null, bc = 1e9;                                              // the rocket's camera orbits at 11 units, opening out: score each pad by what it would be inside
      [[0, -10], [0, 10], [-20, -10], [20, -10], [-20, 10], [20, 10], [-40, 0], [40, 0], [-30, -10], [30, -10], [-30, 10], [30, 10]].forEach(function (q) { var c = 0, i; if (D && Math.hypot(q[0] - D.x, q[1] - D.z) < 7) c += 3; for (i = 0; i < 12; i++) { var s = i * 0.5, tau = Math.max(0, s - 3.2), a = 0.7 + s * 0.26, d = lerp(11, 32, clamp(tau / 5, 0, 1)); if (api.collide(q[0] + Math.sin(a) * d, q[1] + Math.cos(a) * d, 1.6)) c += 4 - tau; if (api.collide(q[0] + Math.sin(a) * d * 0.5, q[1] + Math.cos(a) * d * 0.5, 0.6)) c += 1.5; } if (c < bc) { bc = c; best = q; } });
      guard(function () { api.teleport(best[0], best[1]); });
      try { ship = window.QuestBoss ? window.QuestBoss(api) : null; if (ship) ship.start({ launch: true }); } catch (e) { ship = null; }
      if (!ship || !ship.active) { ship = null; done(); }
    }
    function done() { if (fired) return; fired = true; self.cinematic = false; guard(function () { api.onBossDefeated(); }); if (self.active) guard(stop); }

    /* ------------------------------------------------------------ night */
    var NIGHT = { sky: new THREE.Color(0x101c44), hemi: new THREE.Color(0xa8bcff), ground: new THREE.Color(0x5a6aa0), sun: new THREE.Color(0xcfdcff) };
    function saveEnv() {
      if (env) return; var h = null, s = null; scene.children.forEach(function (o) { if (o.isHemisphereLight && !h) h = o; if (o.isDirectionalLight && !s) s = o; });
      env = { h: h, s: s, bg: scene.background.clone(), fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, hc: h.color.clone(), hg: h.groundColor.clone(), hi: h.intensity, sc: s.color.clone(), si: s.intensity, k: 0 };
    }
    function nightStep(h) {
      if (!env || env.k >= 1) return; env.k = Math.min(1, env.k + h / 1.6); var k = smooth(env.k); scene.background.copy(env.bg).lerp(NIGHT.sky, k); scene.fog.color.copy(scene.background); scene.fog.near = lerp(env.near, 60, k); scene.fog.far = lerp(env.far, 290, k);
      env.h.color.copy(env.hc).lerp(NIGHT.hemi, k); env.h.groundColor.copy(env.hg).lerp(NIGHT.ground, k); env.h.intensity = lerp(env.hi, 0.72, k); env.s.color.copy(env.sc).lerp(NIGHT.sun, k); env.s.intensity = lerp(env.si, 0.85, k);
    }
    function restoreEnv() { if (!env) return; scene.background.copy(env.bg); scene.fog.color.copy(env.fog); scene.fog.near = env.near; scene.fog.far = env.far; env.h.color.copy(env.hc); env.h.groundColor.copy(env.hg); env.h.intensity = env.hi; env.s.color.copy(env.sc); env.s.intensity = env.si; env = null; }

    /* ------------------------------------------------------------ the sequence: card, moon, arrival, fight, fall, launch */
    function setPhase(n) { phase = n; pT = 0; guard(function () { enter(n); }); }
    function enter(n) {
      if (n === 'card') { self.cinematic = true; openCard(); return; }
      if (n === 'omen') { self.cinematic = false; music('silence'); setHead(-66, 31, -92, Math.PI / 2); showCap('IS THAT...', 'look up', 3.4); laugh(3, { vol: 0.8 }); return; }
      if (n === 'arrive') {
        if (!F) fightInit(); music(carol()); showHp(); shout('HO HO HO!', 3); speech(F.retry ? '"You resubmitted during the holidays? Good heavens. No."' : '"Ho ho ho. I am guest-editing the Christmas issue. Your manuscript lacks festive spirit."'); return;
      }
      if (n === 'fight') { F.t = 0; F.mode = 'idle'; showCap('SHOOT THE REINDEER', 'all nine of them', 3); return; }
      if (n === 'fall') { fallInit(); return; }
      if (n === 'launch') launch();
    }
    function canSkip() { return self.active && ((phase === 'card' && pT >= 1) || (phase === 'fall' && pT > T_UP + 1)); }
    function onSkip(e) {
      if (!canSkip()) return; if (e && e.preventDefault) e.preventDefault(); play('ui.confirm');
      if (phase === 'card') { closeCard(); setPhase('omen'); } else setPhase('launch');
    }
    function onKey(e) { if (!e || e.repeat || (e.code !== 'KeyF' && e.code !== 'Space' && e.code !== 'Enter') || !canSkip()) return; e.stopPropagation(); onSkip(e); }
    function indStep() {                                                      // which way he went
      if (phase !== 'fight' && phase !== 'arrive') { if (dom.ind) rm('ind'); return; }
      sample(PAIR0 + PAIR, SP); V1.set(SP.x, SP.y, SP.z).project(camera); var beh = V1.z > 1, x = beh ? -V1.x : V1.x, y = beh ? -V1.y : V1.y;
      if (!beh && Math.abs(x) < 0.95 && Math.abs(y) < 0.95) { if (dom.ind) rm('ind'); return; }
      if (!dom.ind) dom.ind = el('div', 'qs-ind', '<i></i><span>SLEIGH</span>');
      var dx = x, dy = -y, m = Math.max(Math.abs(dx) / 0.42, Math.abs(dy) / (dy > 0 ? 0.24 : 0.3)) || 1; dom.ind.style.left = (50 + dx / m * 100).toFixed(1) + '%'; dom.ind.style.top = (50 + dy / m * 100).toFixed(1) + '%'; dom.ind.firstChild.style.transform = 'rotate(' + Math.round(Math.atan2(dx, -dy) * 180 / Math.PI) + 'deg)';
    }

    function start(o) {
      o = o || {}; if (self.active) guard(stop);
      guard(function () {
        maxHp = clamp(parseInt(o.hp, 10) || 100, 1, 9999); total = 0; pT = 0; F = null; D = null; ship = null; fired = false; throwT = 0;
        self.active = true; self.cinematic = false; self.ended = false; self.night = true;
        ensureStyle(); rootClass('qb-on', true); rootClass('qb-cine', false); dom.dlg = api.root.querySelector('.q-dialog'); dom.stamped = false;
        saveEnv(); say('lockEnvironment', true); fxInit(); stuffInit(); buildSky(); buildTeam(); warm();
        window.addEventListener('keydown', onKey, true); api.view.addEventListener('pointerdown', onSkip);
        if (o.retry) { nightStep(9); fightInit(); F.retry = true; setHead(-30, 24, -52, 0.5); placeTeam(0); setPhase('arrive'); guard(function () { api.lookAt(H.x, H.y, H.z); }); return; }
        api.teleport(VANTAGE.x, VANTAGE.z); setHead(-66, 31, -92, Math.PI / 2); placeTeam(0);
        setPhase(o.skipIntro ? 'omen' : 'card');
      });
    }
    function stop() {
      guard(function () { window.removeEventListener('keydown', onKey, true); api.view.removeEventListener('pointerdown', onSkip); });
      if (ship) { var s = ship; ship = null; guard(function () { if (s.active) s.stop(); }); }
      guard(killCard); guard(function () { ['hp', 'banner', 'cap', 'flash', 'ind', 'shout'].forEach(rm); barks.length = 0; dom.capT = 0; });
      guard(function () { if (dom.style && dom.style.parentNode) dom.style.parentNode.removeChild(dom.style); dom.style = null; });
      guard(stuffKill);
      guard(function () { if (D) { D.parts.forEach(function (p) { scene.remove(p.m); }); if (D.crater) scene.remove(D.crater); if (D.hat) scene.remove(D.hat.g); if (D.gifts) { scene.remove(D.gifts.b); scene.remove(D.gifts.r); } D = null; } });
      guard(clearModels); guard(fxKill); guard(function () { if (K) K.stopAll(0.1, 'boss'); }); guard(restoreEnv);
      guard(function () { camera.rotation.z = 0; camera.up.set(0, 1, 0); });
      rootClass('qb-on', false); rootClass('qb-cine', false); if (musicOn) music('silence');
      say('setHud', true); say('lockEnvironment', false);
      self.active = false; self.cinematic = false; self.ended = false; self.night = false; phase = ''; F = null;
    }
    function update(dt, t) {
      if (!self.active) return;
      var h = clamp(+dt || 0, 0, 0.5); total += h; pT += h;
      guard(function () {
        if (ship) { ship.update(dt, t); if (ship) self.cinematic = !!ship.cinematic; if (ship && !ship.active) done(); fxStep(h); return; }
        nightStep(h); capStep(h); if (dom.hp && dom.dlg) dom.hp.classList.toggle('is-up', !dom.dlg.hidden); if (dom.cap && dom.dlg) dom.cap.classList.toggle('is-up', !dom.dlg.hidden);
        if (phase === 'card') { drawCard(pT); if (pT >= CARD_LEN) { closeCard(); setPhase('omen'); } }
        else if (phase === 'omen') { fly(h, Math.PI / 2 + pT * 0.02, 1, 25, 33); placeTeam(h); guard(function () { api.lookAt(clamp(H.x * 0.12, -5, 5), 44, -118); }); if (pT >= 4.6) setPhase('arrive'); }
        else if (phase === 'arrive') { fly(h, Math.atan2(-H.x * 0.8 + 8, -H.z), 1.5, 25, ALT + 3); placeTeam(h); stuffStep(h, false); if (Math.hypot(H.x, H.z) < 26 || pT > 7) setPhase('fight'); }
        else if (phase === 'fight') { fightStep(h); stuffStep(h, phase === 'fight'); }
        else if (phase === 'fall') fallStep(h, pT);
        if (self.active && !ship) { indStep(); shoutStep(h); fxStep(h); }
      });
    }
    return self;
  };
})();
