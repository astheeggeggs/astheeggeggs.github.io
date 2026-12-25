/* newyear.js - New Year's Day: GRANT THEFT AUTHOR, Vice-Chancellor City. Defines window.QuestNewYear(api) only. This file is the
   shell: when, the title, the loader, the way out, and the usual town at dusk. The city, its people, the game and its tune are
   js/newyear/{world,people,street,tune,sounds}.js, and nothing here or there is asked for unless it is the day.

   When: 1 January from 06:00 to midnight by the visitor's clock (festive.js has 24 December until then). ?newyear=1 forces it, over
   Christmas and Halloween; ?newyear=0 forces it off. Otherwise a forced ?festive / ?halloween wins.
   Test hooks with it: &nystage=title|town|a|b|c|jump|end  &nygod=1  &nyquality=0..2  &nyslow=0 (never give up for slowness, nor for a
   software renderer).

   var ny = window.QuestNewYear({ THREE, root, renderer, audio, kit, music, musicWanted, musicBtn, hearts, skin });    // functions, but for the first three and musicBtn
   ny.on                         false: nothing else on the object is there
   ny.dusk({ scene, places, colliders, collide, mx, npcs, lake, fading, clouds, ground, hemi, sun, day, sunAt })      dresses the usual town: once, before it is first drawn
   ny.npc(mesh, i)               a holiday shirt
   ny.sky(camera, player, dread, endgame)      per frame, whenever the town is drawn
   ny.wants(params, warp)        should the day open with the level at all (not for the test hooks into later levels, nor a level-select warp)
   ny.start({ host, onTown(line, how, then), onTitle(select) })   the title, drawn inside host. It ends in exactly one of these: onTown: begin the
                                 usual game now, with a line for a toast or null, and one to follow it (how: 'town' he asked for it, 'played' the level, 'sorry' this machine was
                                 refused the level, or ''); onTitle: put the usual title sequence up (select: at its level select)
   ny.active, ny.click(), ny.stop()     as intro.js has them
   ny.frame(visible)             per frame: true if it has the screen, and the town should neither move nor draw
   ny.draw(scene, camera)        draws the town if the picture part is up (true), else the caller does; ny.lift(pitch)    metres the view looks higher, for the fireworks

   THE USUAL TOWN on the title goes straight into the town, dressed by five more files (see THE TOWN'S SUNDAY BEST below). They are built behind the title, stand
   still while the level loads and plays, and go on behind its closing card. Whoever is quicker than they are waits up to WAIT seconds, and they join him if that is not enough.

   Everything that can go wrong - a file missing, throwing or never arriving, no WebGL2, a lost context, a machine it is too much for -
   ends in onTown. The level has its own renderer, canvas and copy of three.js, because world.js rewrites three's shader chunks; the
   copy never touches window.THREE. Leaving gives all of it back. It reads and writes no quest.* storage. Plain ES5. */
(function () {
  'use strict';
  var BASE = ''; try { BASE = document.currentScript.src.replace(/newyear\.js.*$/, ''); } catch (e) { BASE = ''; }
  if (!BASE) BASE = '/assets/js/';
  var QUIET = 24;                                               // seconds without progress before the loader gives up
  var STALL = 8;                                                // seconds a part of the town may stand still, a file or a step, before it is left out
  var WAIT = 12;                                                // and how long anybody waits for the town to be dressed
  var SORRY = 'YOUR DEVICE IS FINE. OUR CITY IS OVER BUDGET.';
  function query(k) { try { var m = String(window.location.search || '').match(new RegExp('[?&]' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function gate() {
    var q = query('newyear'), f = query('festive');
    if (q === '1') return true;
    if (q === '0' || f === '1' || f === 'nye' || query('halloween') === '1') return false;
    var d = new Date();
    return d.getMonth() === 0 && d.getDate() === 1 && d.getHours() >= 6;
  }

  window.QuestNewYear = function (api) {
    var on = false; try { on = gate(); } catch (e) { on = false; }
    if (!on) return { on: false };
    var T = api.THREE, root = api.root, self = { on: true, active: false, phase: 'off' };
    var STAGE = query('nystage') || '', PATIENT = query('nyslow') === '0', FORCEQ = query('nyquality'), REDUCED = false, TOUCH = false;
    try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; TOUCH = window.matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) {}
    function el(tag, cls, parent, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.appendChild(n); return n; }

    /* ================================================================ the title */
    var CSS = '.ny-title{position:absolute;inset:0;overflow:hidden;text-align:left;text-shadow:none;background:linear-gradient(#54406f,#a8607e 45%,#f0a878 72%,#3a2438);color:#fbf1e4;cursor:pointer;' +
        'font-family:"Avenir Next Condensed","Roboto Condensed","Arial Narrow","Gill Sans","Trebuchet MS",sans-serif;-webkit-tap-highlight-color:transparent}' +
      '.ny-title img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:56% 50%;transform-origin:54% 78%;opacity:0;transition:opacity .5s}' +
      '.ny-title img.is-in{opacity:1}.ny-title.is-slow img{animation:nyPush 60s cubic-bezier(.2,.4,.6,1) forwards}@keyframes nyPush{to{transform:scale(1.16)}}' +
      '.ny-title canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
      '.ny-low{position:absolute;left:0;right:0;bottom:0;padding:3.2em 5.5% 1.15em;display:flex;align-items:flex-end;justify-content:space-between;gap:1em;font-size:clamp(12px,1.9vw,21px);line-height:1.25;background:linear-gradient(rgba(16,6,22,0),rgba(16,6,22,.78))}' +
      '.ny-press{font-size:1.18em;letter-spacing:.03em;text-shadow:0 1px 8px rgba(16,6,22,.9);min-width:11em}.ny-press span{animation:nyBreathe 2.4s ease-in-out infinite}@keyframes nyBreathe{50%{opacity:.7}}' +
      '.ny-press i{display:none;height:2px;margin-top:.5em;background:rgba(251,241,228,.3)}.ny-press b{display:block;height:2px;width:100%;background:#f0403c;transform:scaleX(0);transform-origin:0 0;transition:transform .3s}' +
      '.ny-title.is-loading .ny-press span{animation:none}.ny-title.is-loading .ny-press i{display:block}' +
      '.ny-right{text-align:right;flex:0 1 auto}.ny-foot{margin:.55em 0 0;font-size:max(9px,.62em);opacity:.82;letter-spacing:.02em}' +
      '.ny-town{font:inherit;font-size:.86em;letter-spacing:.14em;color:#fbf1e4;background:rgba(16,6,22,.35);border:1px solid rgba(251,241,228,.6);padding:.42em .8em;cursor:pointer}.ny-town:hover,.ny-town:focus-visible{background:#fbf1e4;color:#3a1440;outline:none}' +
      '.ny-sorry{position:absolute;left:0;right:0;bottom:0;padding:1.5em 7% 1.6em;text-align:center;text-wrap:balance;font-size:clamp(17px,2.6vw,30px);line-height:1.3;letter-spacing:.06em;background:rgba(16,6,22,.92);border-top:2px solid #f0403c}.ny-title.is-sorry .ny-low{visibility:hidden}' +
      '@media (max-width:700px){.ny-low{flex-direction:column;align-items:stretch;gap:.45em;padding-top:.55em;padding-bottom:.7em;background:rgba(16,6,22,.9)}.ny-press span{animation:none}.ny-right{display:flex;justify-content:space-between;align-items:center;gap:1em;text-align:left}.ny-foot{margin:0;order:0}.ny-town{white-space:nowrap;order:1;min-height:32px}}' +
      '.ny-level{position:absolute;inset:0;z-index:4;background:#120a18;overflow:hidden}.ny-level>canvas:first-child{display:block;width:100%;height:100%;outline:none;touch-action:none}.quest.is-ny .ny-level{z-index:8}' +
      '@media (prefers-reduced-motion:reduce){.ny-title img{animation:none!important;transition:none}.ny-press span{animation:none}}';

    // LETTERS, drawn from strokes rather than a font, so the sign is the same everywhere: unit height, y down; [advance, path]. Stems run
    // 0 to 1 and are cut square; bars and curves are inset by half a stroke, so everything ends on the same two lines
    var PI = Math.PI, INK = '#fbf1e4', B = .62, e = .075, f = 1 - e, LET = {
      G: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, B - .06); g.lineTo(.24, B - .06); }],
      R: [.54, function (g, a) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(.20, e); a(.20, e + .27, .27, -PI / 2, PI / 2); g.lineTo(0, B - .005); g.moveTo(.21, B); g.lineTo(.47, 1); }],
      A: [.56, function (g, a) { g.moveTo(0, 1); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, 1); g.moveTo(0, B); g.lineTo(.50, B); }],
      N: [.56, function (g) { g.moveTo(0, 1); g.lineTo(0, e); g.lineTo(.50, f); g.lineTo(.50, 0); }],
      T: [.52, function (g) { g.moveTo(-.02, e); g.lineTo(.48, e); g.moveTo(.23, e); g.lineTo(.23, 1); }],
      H: [.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.50, 0); g.lineTo(.50, 1); g.moveTo(0, B); g.lineTo(.50, B); }],
      E: [.48, function (g) { g.moveTo(.42, e); g.lineTo(0, e); g.lineTo(0, f); g.lineTo(.42, f); g.moveTo(0, B); g.lineTo(.34, B); }],
      F: [.46, function (g) { g.moveTo(.42, e); g.lineTo(0, e); g.lineTo(0, 1); g.moveTo(0, B); g.lineTo(.34, B); }],
      U: [.56, function (g, a) { g.moveTo(0, 0); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); g.lineTo(.50, 0); }],
      O: [.56, function (g, a) { g.moveTo(0, .5); g.lineTo(0, .325); a(.25, .325, .25, PI, 0); g.lineTo(.50, .675); a(.25, .675, .25, 0, PI); g.closePath(); }],
      C: [.56, function (g, a) { g.moveTo(.50, .325); a(.25, .325, .25, 0, PI, 1); g.lineTo(0, .675); a(.25, .675, .25, PI, 0, 1); }],
      V: [.56, function (g) { g.moveTo(0, 0); g.lineTo(.25, 1); g.lineTo(.50, 0); }],
      Y: [.56, function (g) { g.moveTo(0, 0); g.lineTo(.25, B); g.lineTo(.50, 0); g.moveTo(.25, B); g.lineTo(.25, 1); }],
      L: [.46, function (g) { g.moveTo(0, 0); g.lineTo(0, f); g.lineTo(.42, f); }],
      I: [.06, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); }],
      '-': [.32, function (g) { g.moveTo(.02, .5); g.lineTo(.26, .5); }]
    };
    function line(s, gap, spc) {                                   // -> { path, width } at unit height
      var P = new Path2D(), x = 0;
      s.split('').forEach(function (ch) {
        if (ch === ' ') { x += spc; return; }
        var L = LET[ch], p = new Path2D(); L[1](p, function (ax, ay, r, a, b, cc) { p.arc(ax, ay, r, a, b, !!cc); });
        P.addPath(p, new DOMMatrix([1, 0, 0, 1, x, 0])); x += L[0] + gap;
      });
      return { path: P, width: x - gap };
    }
    // the three parallel lines of a 1930s hotel sign: the word stroked wide, hollowed, then stroked thin
    function sign(g2, L, cx, y, H, dpr) {
      var pad = H * .5, wd = L.width * H, c = document.createElement('canvas'), k = document.createElement('canvas');
      c.width = k.width = Math.ceil((wd + pad * 2) * dpr); c.height = k.height = Math.ceil((H + pad * 2) * dpr);
      [c, k].forEach(function (n) { var g = n.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, pad); g.scale(H, H); g.lineJoin = 'miter'; g.miterLimit = 2; g.lineCap = 'butt'; });
      var g = c.getContext('2d'), b = k.getContext('2d'); b.strokeStyle = 'rgba(44,12,48,.82)'; b.lineWidth = .185; b.stroke(L.path);
      [[.150, INK], [.102, 0], [.052, INK]].forEach(function (l) { g.globalCompositeOperation = l[1] ? 'source-over' : 'destination-out'; g.strokeStyle = l[1] || '#000'; g.lineWidth = l[0]; g.stroke(L.path); });
      var x0 = cx - wd / 2 - pad, y0 = y - pad, w = c.width / dpr, h = c.height / dpr;
      g2.save(); g2.shadowColor = 'rgba(40,6,40,.55)'; g2.shadowBlur = H * .26 * dpr; g2.drawImage(k, x0, y0, w, h); g2.shadowColor = 'rgba(255,120,96,.9)'; g2.shadowBlur = H * .12 * dpr; g2.drawImage(c, x0, y0, w, h); g2.restore();
      return wd;
    }
    function lettering(cv) {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      var dpr = Math.min(3, window.devicePixelRatio || 1), g = cv.getContext('2d'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var sh = g.createLinearGradient(0, 0, 0, h * .6); sh.addColorStop(0, 'rgba(30,14,52,.46)'); sh.addColorStop(.6, 'rgba(40,14,52,.24)'); sh.addColorStop(1, 'rgba(58,14,62,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h * .6);
      var rows = w / h > 1.5 && w > 520 ? ['GRANT THEFT AUTHOR'] : ['GRANT THEFT', 'AUTHOR'], L = rows.map(function (s) { return line(s, .15, .40); }), cx = w / 2, wide = 0;
      var H = Math.min(w * .86 / L[0].width, h * (rows.length > 1 ? .142 : .19)), y = h * (rows.length > 1 ? .05 : .085);
      L.forEach(function (l, i) { wide = Math.max(wide, sign(g, l, cx, y + i * H * 1.16, H, dpr)); });
      var sub = line('VICE-CHANCELLOR CITY', .34, .62), sH = clamp(h * .034, 9, 30), ys = y + (rows.length - 1) * H * 1.16 + H + h * .05; if (sub.width * sH > w * .7) sH = w * .7 / sub.width;
      var half = sub.width * sH / 2;
      g.save(); g.shadowColor = 'rgba(40,6,40,.95)'; g.shadowBlur = 10 * dpr; g.strokeStyle = INK;
      g.save(); g.translate(cx - half, ys); g.scale(sH, sH); g.lineWidth = .15; g.lineJoin = 'miter'; g.miterLimit = 2; g.stroke(sub.path); g.restore();
      g.lineWidth = Math.max(1, sH * .055); [-1, 1].forEach(function (d) { for (var i = -1; i < 2; i++) { g.beginPath(); g.moveTo(cx + d * (half + sH * 1.1), ys + sH / 2 + i * sH * .2); g.lineTo(cx + d * wide / 2, ys + sH / 2 + i * sH * .2); g.stroke(); } }); g.restore();
    }

    var opts = null, host = null, ui = null, style = null, watch = null, KON = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'], ki = 0;
    function css() { if (!style) { style = el('style', '', document.head); style.textContent = CSS; } }
    function start(o) {
      stop(); opts = o; host = o.host; css();
      ui = { box: el('div', 'ny-title' + (REDUCED ? '' : ' is-slow')) };
      ui.img = el('img', '', ui.box); ui.img.alt = ''; ui.img.decoding = 'async'; ui.img.draggable = false;
      ui.img.onload = function () { if (ui) ui.img.className = 'is-in'; }; ui.img.onerror = function () { if (ui) ui.img.style.display = 'none'; }; ui.img.src = BASE + '../newyear/title.webp';
      ui.sign = el('canvas', '', ui.box);
      var low = el('div', 'ny-low', ui.box), p = el('div', 'ny-press', low), r = el('div', 'ny-right', low);
      ui.say = el('span', '', p, TOUCH ? 'Tap to resubmit' : 'Press any key to resubmit'); ui.bar = el('b', '', el('i', '', p));
      ui.town = el('button', 'ny-town', r, 'THE USUAL TOWN'); ui.town.type = 'button';
      el('p', 'ny-foot', r, 'Not actual gameplay. Actual gameplay is available from the corresponding author on reasonable request.');
      ui.town.addEventListener('click', function (ev) { ev.stopPropagation(); ev.preventDefault(); open('town'); });
      ui.town.addEventListener('keydown', function (ev) { if (ev.code === 'Enter' || ev.code === 'Space') ev.stopPropagation(); });       // the overlay's own handler would start the level
      host.appendChild(ui.box); lettering(ui.sign);
      self.active = true; self.phase = 'title'; ki = 0;
      window.addEventListener('keydown', onKey, true); window.addEventListener('resize', onResize);
      if (window.ResizeObserver) { watch = new ResizeObserver(onResize); watch.observe(root); }
      if (o.again) return;
      if (!refuse()) { script('tune').then(null, function () {}); script('sounds').then(early, function () {}); }     // small, and they have to be there when the key goes down
      if (/^(a|b|c|jump|end)$/.test(STAGE)) setTimeout(press, 0); else setTimeout(function () { if (!P.hold) townUp(); }, 600);
    }
    // THE SOUNDS of the title and the loading (newyear/sounds.js; the level looks after its own). Without that file, or fpsfx.js, there are none, and nobody waits for it
    function hear(n, o) { try { var k = window.NYSounds && api.kit(); if (k && k.has('ny.' + n)) { o = o || {}; o.rate = window.NYSounds.rate('ny.' + n); k.play('ny.' + n, o); } } catch (e) {} }
    // the first of them are made before there is anything to play them on: fpsfx.js keeps what it has made by sample rate, whoever asked
    function early() { try { var O = window.OfflineAudioContext; if (O) [44100, 48000].forEach(function (r) { window.FPSFX.kit(new O(1, 1, r)).warm(['ny.press', 'ny.line']); }); } catch (e) {} }
    function onScreen() { var r = root.getBoundingClientRect(), H = window.innerHeight || 800; return Math.min(r.bottom, H) - Math.max(r.top, 0) > Math.min(r.height, H) * 0.5; }
    function onKey(ev) {
      if (!ui || ev.ctrlKey || ev.metaKey || ev.altKey || !onScreen()) return;
      var t = ev.target, c = ev.code || '';
      if (t && t !== document.body && !root.contains(t) && /^(A|BUTTON|INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')) return;
      function mine() { ev.preventDefault(); ev.stopPropagation(); }
      if (c === 'Escape') { mine(); usual(false); return; }
      if (self.phase === 'sorry' && !ev.repeat && (c === 'Space' || c === 'Enter')) { mine(); sorry(); return; }
      if (self.phase !== 'title' || ev.repeat) return;
      ki = c === KON[ki] ? ki + 1 : c === KON[0] ? (ki === 2 ? 2 : 1) : 0;                              // the usual title's own code, honoured here
      if (ki === KON.length) { mine(); usual(true); return; }
      if (ki > 1) { if (host.contains(document.activeElement) || !/Up|Down/.test(c)) mine(); return; }    // UP and DOWN stay the page's own unless the game has the focus
      if (t === ui.town || !(/^(Key|Digit|Numpad)/.test(c) || c === 'Space' || c === 'Enter')) return;  // the page keeps its scrolling keys, Tab and the rest
      mine(); press();
    }
    function onResize() { if (ui) lettering(ui.sign); if (L) fit(); }
    function click() { if (!self.active) return false; if (self.phase === 'title') press(); else if (self.phase === 'sorry') sorry(); return true; }
    function shut() {                                                 // the title and everything it listens to
      window.removeEventListener('keydown', onKey, true);
      if (ui) { ui.img.onload = ui.img.onerror = null; if (ui.box.parentNode) ui.box.parentNode.removeChild(ui.box); ui = null; }
    }
    function stop() {
      gen++; release(); shut(); unload(); window.removeEventListener('resize', onResize); if (watch) { watch.disconnect(); watch = null; }
      try { root.classList.remove('is-ny', 'is-space'); } catch (e) {} self.active = false; self.phase = 'off';
    }
    // into the town: at once if it is dressed, else with the loader's own bar on the title until it is, but never longer than WAIT
    function open(how, msg) {
      if (how === 'town' ? self.phase !== 'title' && self.phase !== 'loading' : !self.active) return;
      if (self.phase === 'loading') { api.music('silence'); gen++; unload(); }                // he has changed his mind about the level
      release(); try { var A = api.audio(); if (A.state === 'suspended') A.resume(); } catch (e) {}
      if (dressed() || self.phase === 'play' && P.ready && filmed()) { enter(); return; }          // from the level straight in: no flash of the title
      if (!ui) { var o = opts; o.again = true; start(o); o.again = false; host.hidden = false; } self.phase = 'opening'; ui.box.classList.remove('is-sorry'); ui.box.classList.add('is-loading'); ui.town.style.visibility = 'hidden';
      var g = ++gen, t = Date.now(); townUp();
      (function look() { if (g !== gen || self.phase !== 'opening') return; if (dressed() || Date.now() - t > WAIT * 1000) { enter(); return; } say(P.line, P.n ? Math.min(.97, P.k / P.n) : 0.03); setTimeout(look, 70); })();
      function enter() { town(msg || (how === 'town' ? 'THE USUAL TOWN. UNUSUALLY WELL LIT.' : null), how, P.up.fireworks ? 'FIREWORKS FUNDED FROM YOUR OVERHEADS.' : null); }
    }
    function usual(select) { var o = opts; if (self.phase === 'loading') api.music('silence'); stop(); o.onTitle(!!select); }
    function town(msg, how, then) { if (!self.active) return; var o = opts; stop(); release(); o.onTown(msg || null, how || '', then || null); }
    // no level for this machine: say so on the title, where there is room, and then open the town. A second press does not wait
    function sorry() {
      if (self.phase === 'sorry') { if (Date.now() - self.said > 400) open('sorry'); return; }
      self.phase = 'sorry'; self.said = Date.now(); hear('sorry'); ui.box.classList.add('is-sorry'); el('div', 'ny-sorry', ui.box, SORRY); var g = gen; setTimeout(function () { if (g === gen && self.phase === 'sorry') open('sorry'); }, 3200);
    }
    function fail(why) { if (!self.active) return; self.why = String(why && (window.__nyStack && why.stack || why.message) || why); town(null); }      // self.why: for the tests

    /* ================================================================ who gets the level at all */
    function refuse() {
      try {
        var s = Math.min(window.screen.width, window.screen.height), gl = api.renderer.getContext(), x, name = '';
        if (TOUCH && s < 700) return 'phone';
        if (navigator.deviceMemory && navigator.deviceMemory < 4) return 'memory';
        if (!api.renderer.capabilities.isWebGL2 || !window.Promise || !window.Path2D) return 'webgl2';
        if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return 'float targets';
        x = gl.getExtension('WEBGL_debug_renderer_info'); if (x) name = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL));
        if (!PATIENT && /swiftshader|llvmpipe|software|basic render/i.test(name)) return 'software renderer';
      } catch (e) { return 'unknown'; }
      return '';
    }
    function press() {
      if (self.phase !== 'title') return;
      var no = refuse(); if (no) { self.why = no; sorry(); return; }
      self.phase = 'loading'; P.hold = true; ui.box.classList.add('is-loading'); try { var A = api.audio(); if (A.state === 'suspended') A.resume(); } catch (e) {}
      hear('press'); say('Checking the formatting guidelines', 0.02); play('newyear'); load();
      var g = gen; script('sounds').then(function () { window.NYSounds.warm(api.kit(), function () { return g === gen && (self.phase === 'loading' || self.phase === 'play'); }); }).then(null, function () {});       // the level's, while the city is built, and the rest of them as he plays
    }
    function has(n) { try { return !!(window.Riff && window.Riff.has && window.Riff.has(n)); } catch (e) { return false; } }
    function play(name) { api.music(name === 'newyear' && !has('newyear') ? 'title' : name); }

    /* ================================================================ the loader. Every step checks that nobody has left meanwhile */
    var gen = 0, L = null, NY3 = null, files = {}, moved = 0, ticks = 0, dog = 0;
    var GLOBAL = { world: 'NYWorld', people: 'NYPeople', street: 'NYStreet', sounds: 'NYSounds' };
    function script(name) {
      if (files[name]) return files[name];
      return (files[name] = new Promise(function (ok, no) {
        if (GLOBAL[name] && window[GLOBAL[name]]) { ok(); return; }
        var s = document.createElement('script'); s.async = true;
        s.onload = function () { if (GLOBAL[name] && !window[GLOBAL[name]]) { files[name] = null; no(new Error(name + ' did not define itself')); } else ok(); };
        s.onerror = function () { files[name] = null; no(new Error(name + ' did not load')); };
        s.src = BASE + 'newyear/' + name + '.js'; document.head.appendChild(s);
      }));
    }
    // three.js once more, for us alone. Its wrapper hands everything to `exports` if there is one, so run as a function it never sees
    // window.THREE; from a cache that will not let us read it, the script tag, with window.THREE put back
    function three() {
      if (NY3) return NY3;
      var tag = document.querySelector('script[src*="three"]'), src = tag ? tag.src : '';
      NY3 = fetch(src).then(function (r) { if (!r.ok) throw new Error('three ' + r.status); return r.text(); }).then(function (code) {
        var ex = {}, hush = true, was = window.__THREE__, con = Object.create(console);
        ['log', 'info', 'error', 'warn'].forEach(function (k) { con[k] = function () { if (!hush && console[k]) console[k].apply(console, arguments); }; });
        window.__THREE__ = undefined; try { new Function('exports', 'module', 'console', code)(ex, { exports: ex }, con); } finally { window.__THREE__ = was; hush = false; }
        if (!ex.WebGLRenderer) throw new Error('three did not define itself'); return ex;
      }).then(null, function () {
        return new Promise(function (ok, no) {
          var s = document.createElement('script'), mine = window.THREE, was = window.__THREE__; window.__THREE__ = undefined;
          s.onload = function () { var ex = window.THREE; window.THREE = mine; window.__THREE__ = was; if (ex && ex !== mine) ok(ex); else no(new Error('three did not load')); };
          s.onerror = function () { window.THREE = mine; window.__THREE__ = was; no(new Error('three did not load')); };
          s.src = src; document.head.appendChild(s);
        });
      });
      NY3.then(null, function () { NY3 = null; });
      return NY3;
    }
    function say(text, k) { moved = Date.now(); ticks = 0; if (ui) { if (self.phase === 'loading' && ui.say.textContent !== text) { if (k > 0.95) hear('stamp', { gain: 0.4 }); else if (k > 0.02) hear('line'); } ui.say.textContent = text; ui.bar.style.transform = 'scaleX(' + clamp(k, 0, 1).toFixed(3) + ')'; } }
    function load() {
      var g = ++gen; clearInterval(dog); moved = Date.now(); ticks = 0;
      // no progress for QUIET seconds of a page that is alive to notice (ticks: a long build step is not a hang)
      dog = setInterval(function () { if (g !== gen) { clearInterval(dog); return; } if (document.hidden) { moved = Date.now(); return; } if (++ticks > QUIET / 2 && Date.now() - moved > QUIET * 1000) fail('nothing happened for ' + QUIET + ' s at: ' + (ui ? ui.say.textContent : '')); }, 1000);
      function live(v) { if (g !== gen) throw LEFT; return v; }
      function step(text, k, fn) { return function (v) { live(); say(text, k); return pause().then(live).then(function () { return fn(v); }); }; }
      Promise.all([three(), script('world'), script('people'), script('street')]).then(live).then(function (got) {
        var X = got[0], cv, w, h, p;
        L = { T: X, box: el('div', 'ny-level'), dirty: true }; cv = L.cv = el('canvas', '', L.box); cv.tabIndex = 0; cv.setAttribute('aria-label', 'Vice-Chancellor City');
        root.appendChild(L.box); w = L.w = L.box.clientWidth || 1280; h = L.h = L.box.clientHeight || 720;
        L.r = new X.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); L.r.setPixelRatio(1); L.r.setSize(w, h, false);
        L.lost = function (ev) { ev.preventDefault(); fail('context lost'); }; cv.addEventListener('webglcontextlost', L.lost);
        L.q = FORCEQ !== null && FORCEQ !== '' ? clamp(FORCEQ | 0, 0, 2) : 2;
        var wo = { q: function (k, d) { return d; }, fast: true, quality: L.q };
        p = step('Zoning a city', .08, function () { return window.NYWorld.build ? window.NYWorld.build(X, L.r, wo, function (t, k) { if (g === gen) say(t || 'Zoning a city', .08 + .5 * clamp(+k || 0, 0, 1)); }) : window.NYWorld(X, L.r, wo); })()
          .then(function (W) { if (g !== gen) { try { if (W && W.dispose) W.dispose(); } catch (e) {} throw LEFT; } L.W = W; W.resize(w, h); if (W.setQuality) W.setQuality(L.q); });
        // the street makes the people, one a step (its own list of [line, function]); start() would run whatever is left of it
        return p.then(step('Choosing the reviewers', .58, function () { L.P = window.NYPeople(X, { style: 'box', env: L.W.env, lod0: .5, lod1: .16, near: .345 }); return painted(); })).then(step('Choosing the reviewers', .64, street)).then(function () {
          var S = L.S.steps || [], p = Promise.resolve(); S.forEach(function (s, i) { p = p.then(step(s[0], .66 + .24 * i / S.length, s[1])); }); return p;
        }).then(step('Formatting the references', .91, function () { L.S.start(); if (L.S.resize) L.S.resize(L.w, L.h); })).then(step('Formatting the references', .93, compiled)).then(step('Desk rejecting', .96, warm)).then(step('Desk rejecting', .99, warm)).then(live).then(reveal);
      }).then(null, function (err) { if (err !== LEFT && g === gen) fail(err); });
    }
    var LEFT = {};
    // let the page breathe (and the bar move) between steps: a frame if there are frames, a timer if there are none
    function pause() { return new Promise(function (ok) { var t = setTimeout(ok, 60); window.requestAnimationFrame(function () { setTimeout(function () { clearTimeout(t); ok(); }, 0); }); }); }
    function street() {
      var g = gen, kit = null, leave = function () { if (g === gen) after(); }, stage = /^(a|b|c|jump|end)$/.test(STAGE) ? STAGE : '', god = query('nygod') === '1'; try { kit = api.kit(); } catch (e) {}
      L.S = window.NYStreet({
        THREE: L.T, renderer: L.r, host: L.box, world: L.W, people: L.P, audio: api.audio, music: play, sfx: kit, musicOn: api.musicWanted, touch: TOUCH, skin: api.skin(), hearts: Math.max(5, api.hearts()),
        reduced: REDUCED, stage: stage, god: god, onDone: leave, onSkip: leave, test: STAGE ? { stage: stage, god: god } : null
      });
    }
    // the people's paint, a little at a time, if it can be had like that
    function painted() { return L && L.P.warm && L.P.warm() ? pause().then(painted) : null; }
    // the graphics card builds its programs on its own threads while the page goes on; the first picture then finds them ready. Asked for
    // with a render target of the city's kind in place, because that is part of what makes a program the right one
    function compiled() {
      var X = L.T, r = L.r, rt, p; if (!r.compileAsync) return null;
      try { rt = new X.WebGLRenderTarget(4, 4, { type: X.HalfFloatType }); r.setRenderTarget(rt); p = r.compileAsync(L.W.scene, L.W.camera); } catch (e) { p = null; }
      r.setRenderTarget(null); if (rt) rt.dispose(); return p && Promise.race([p.then(null, function () {}), new Promise(function (ok) { setTimeout(ok, 6000); })]);
    }
    function after() { setTimeout(function () { open('played'); }, 0); }        // it calls from inside its own update: let that finish first
    function warm() { L.S.update(0); L.S.render(); }                          // the first pictures compile the shaders: behind the artwork
    function reveal() {
      clearInterval(dog); shut(); host.hidden = true; root.classList.add('is-ny', 'is-space'); self.phase = 'play'; fit(); hint(true); document.addEventListener('visibilitychange', away);
      L.last = 0; L.t = 0; L.n = 0; L.span = 0; L.low = 0; L.fps = 0; try { L.cv.focus({ preventScroll: true }); } catch (e) {}
    }
    // the browser draws no frames for a hidden tab, so frame() cannot be the one to stop the engine note
    function away() { if (L && document.hidden) hush(L, true); }
    // the line of controls under the game is the town's: the level has its own while it is up
    var HINT = [['.q-kbd', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to run and drive \u00b7 <kbd>Space</kbd> to jump, or handbrake \u00b7 <kbd>F</kbd> or click to rebut \u00b7 drag or <kbd>Q</kbd>/<kbd>E</kbd> to look round \u00b7 <kbd>Esc</kbd> to skip'], ['.q-touch', 'Stick to run and drive \u00b7 REBUT and JUMP \u00b7 drag to look round']], hinted = null;
    function hint(on) {
      if (on === !!hinted) return; if (!on) { hinted.forEach(function (h) { h[0].innerHTML = h[1]; }); hinted = null; return; }
      hinted = []; HINT.forEach(function (h) { var e = document.querySelector('.q-caption ' + h[0]); if (e) { hinted.push([e, e.innerHTML]); e.innerHTML = h[1]; } });
    }
    function fit() {
      if (!L || !L.r) return; var w = L.box.clientWidth, h = L.box.clientHeight; if (!w || !h || (w === L.w && h === L.h)) return;
      L.w = w; L.h = h; try { L.r.setSize(w, h, false); if (L.S && L.S.active && L.S.resize) L.S.resize(w, h); else if (L.W) L.W.resize(w, h); } catch (e) { fail(e); }
    }
    function unload() {
      clearInterval(dog); document.removeEventListener('visibilitychange', away); hint(false); var l = L; L = null; if (!l) return; NY3 = null;      // the copy of three.js goes too: world.js's patches in it hold on to the whole city
      function quiet(fn) { try { fn(); } catch (e) {} }
      quiet(function () { l.cv.removeEventListener('webglcontextlost', l.lost); });
      quiet(function () { if (l.S) l.S.stop(); }); quiet(function () { if (l.P && l.P.dispose) l.P.dispose(); }); quiet(function () { if (l.W && l.W.dispose) l.W.dispose(); });
      quiet(function () { l.r.dispose(); l.r.forceContextLoss(); }); quiet(function () { l.box.parentNode.removeChild(l.box); });
      hush(l, false);
    }
    // out of sight (scrolled off, another tab): the level stands still and its engine note stops. Riff looks after the tune itself
    function hush(l, on) {
      if (!!l.hushed === on) return; l.hushed = on;
      try { var A = api.audio(); if (on) A.suspend(); else A.resume(); } catch (e) {}
    }

    var seen = 0, shown = true;
    function frame(visible) {
      if (!self.active) return false;
      if (self.phase !== 'play') { if (P.seen < 4 && !P.hold && P.ready && filmed()) { P.seen++; return false; } return seen++ > 1; }      // the town draws itself twice under the title, and again when it is dressed, so its shaders are ready for when he gets there
      var now = performance.now(), dt = L.last ? (now - L.last) / 1000 : 0; L.last = now;
      shown = visible; if (!visible || document.hidden) { L.last = 0; L.span = L.n = 0; hush(L, true); return true; }
      hush(L, false);
      try { L.S.update(Math.min(0.1, dt)); if (L && self.phase === 'play') L.S.render(); } catch (e) { fail(e); return true; }
      if (P.hold && L && L.S && L.S.ending) { release(); townUp(); }                          // the closing card is up: dress the town behind it
      if (L && self.phase === 'play' && dt) pace(dt);
      return true;
    }
    // too slow: first a plainer picture, step by step, then the usual town. The first seconds do not count
    function pace(dt) {
      L.t += dt; if (L.t < 4 || dt > 1.5) return; L.span += dt; L.n++; if (L.span < 2.5) return;
      var fps = L.fps = L.n / L.span; L.span = L.n = 0;
      if (FORCEQ === null && L.q > 0 && fps < 24) { L.q--; if (L.W.setQuality) try { L.W.setQuality(L.q); } catch (e) {} L.t = 2; L.low = 0; return; }
      L.low = L.q === 0 && fps < 14 ? L.low + 1 : 0;
      if (L.low >= 3 && !PATIENT) { self.why = 'slow: ' + fps.toFixed(1); open('slow', SORRY); }
    }
    window.addEventListener('keydown', function (ev) { if (self.phase === 'play' && shown && ev.code === 'KeyM' && !ev.repeat && !ev.ctrlKey && !ev.metaKey && api.musicBtn) api.musicBtn.click(); });   // the music pill is covered by the level

    /* ================================================================ the usual town, at dusk */
    var D = null;
    // one geometry out of many boxes, [w, h, d, colour, matrix], coloured per vertex: a palm is one draw call however many leaves
    function merge(list) {
      var P = [], N = [], K = [], I = [], c = new T.Color(), v = new T.Vector3(), nm = new T.Matrix3();
      list.forEach(function (b) {
        var g = new T.BoxGeometry(b[0], b[1], b[2]), p = g.attributes.position, n = g.attributes.normal, base = P.length / 3, i; c.setHex(b[3]); nm.getNormalMatrix(b[4]);
        for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(b[4]); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); }
        for (i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); g.dispose();
      });
      var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(K, 3)); G.setIndex(I); return G;
    }
    function palmGeo() {
      var L = [], o = new T.Object3D(), k, j, a, y = 0, x = 0;
      function put(par, w, h, d, c, px, py, pz, rx, ry, rz) { o.position.set(px, py, pz); o.rotation.set(rx || 0, ry || 0, rz || 0, 'YXZ'); o.updateMatrix(); L.push([w, h, d, c, par ? par.clone().multiply(o.matrix) : o.matrix.clone()]); }
      for (k = 0; k < 8; k++) { x = 0.012 * k * k; put(null, 0.52 - k * 0.025, 0.92, 0.52 - k * 0.025, k % 2 ? 0x8a6242 : 0x9c7350, x, 0.44 + k * 0.86, 0, 0, k * 0.2, -0.02 * k); }
      y = 0.44 + 7.45 * 0.86; x = 0.7;
      for (k = 0; k < 3; k++) put(null, 0.3, 0.3, 0.3, 0x5a3a22, x + Math.cos(k * 2.1) * 0.3, y - 0.2, Math.sin(k * 2.1) * 0.3);
      for (k = 0; k < 9; k++) {                                              // a leaf: four boxes, each hung off the end of the last
        a = k / 9 * 6.2832 + (k % 2) * 0.2; var m = new T.Matrix4().makeTranslation(x, y + 0.12, 0).multiply(new T.Matrix4().makeRotationY(a)), droop = k % 2 ? 0.34 : 0.12;
        for (j = 0; j < 4; j++) {
          m.multiply(new T.Matrix4().makeRotationX(j ? 0.36 : -0.42 + droop));
          put(m, [0.34, 0.62, 0.5, 0.24][j], 0.09, 0.95, [0x3f8a46, 0x4fa052, 0x468f4a, 0x5cae58][(j + k) % 4], 0, 0, 0.42);
          m.multiply(new T.Matrix4().makeTranslation(0, 0, 0.86));
        }
      }
      return merge(L);
    }
    function bannerTex() {
      var c = document.createElement('canvas'), tx; c.width = 1024; c.height = 148;
      function draw() {
        var g = c.getContext('2d'); g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 1024, 148); g.fillStyle = '#d8235a'; g.fillRect(0, 0, 1024, 8); g.fillRect(0, 140, 1024, 8);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '58px "Press Start 2P", monospace'; g.fillText('HAPPY NEW YEAR*', 512, 62);
        g.fillStyle = '#3a2440'; g.font = '16px "Press Start 2P", monospace'; g.fillText('* NOT SIGNIFICANT AFTER CORRECTION FOR MULTIPLE YEARS', 512, 118);
      }
      draw(); tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
      try { document.fonts.load('58px "Press Start 2P"').then(function () { draw(); tx.needsUpdate = true; }, function () {}); } catch (e) {}
      return tx;
    }
    // [x, z, turn, size]. In the street: clear of doors, lamps, benches, the reviewers' beats and the Warthog's bay (checked by .dev/tmp/newyear/shell/dusk.mjs).
    // By the lake: on the sand, inside the ring nobody can walk on anyway. The first two hold the banner up
    var PALMS = [[-7.2, -14.2, 0.4, 1], [7.2, -14.2, 2.7, 1], [-18.2, -14.3, 1.2, 0.92], [18.2, -14.3, 4.0, 0.95], [27, 14.6, 0.9, 0.9], [30, -14.4, 2.0, 0.88], [-23.6, 14.7, 0.2, 0.9], [44.5, -14.5, 5.1, 1], [-44.5, -14.5, 0.7, 1], [44.6, 13.6, 3.6, 0.95]];
    var SHORE = [[1.0, 1.05], [2.2, 0.95], [3.35, 1.1], [4.5, 0.9], [5.7, 1.0]];
    function dusk(o) {
      try {
        var sc = o.scene, mx = o.mx, i, g = new T.Group(), spots = [], col = [], gone = [];
        // colours: the town's own, moved to the end of the day. dread darkens them from here exactly as it did
        o.day.sky.setHex(0xf2ab90); o.day.hemiSky.setHex(0xf6cfdc).multiplyScalar(1.45); o.day.hemiGround.setHex(0x86745c).multiplyScalar(1.4); o.day.sun.setHex(0xffb878).multiplyScalar(2.1);   // over 1: a low sun lights the ground at a slant, and the town has to stay readable
        sc.background.copy(o.day.sky); sc.fog.color.copy(o.day.sky); o.hemi.color.copy(o.day.hemiSky); o.hemi.groundColor.copy(o.day.hemiGround); o.sun.color.copy(o.day.sun);
        o.fading.forEach(function (n) { var h = n.mat === o.lake ? 0xe58f8c : n.mat === o.clouds ? 0xffc9b8 : n.mat === o.ground ? 0xffeccd : 0; if (h) { n.from.setHex(h); n.mat.color.setHex(h); } });
        o.sunAt[0] = mx(-44); o.sunAt[1] = 36; o.sunAt[2] = 34; o.sun.shadow.camera.near = 1; o.sun.shadow.camera.updateProjectionMatrix();
        // the sky: one shell round the camera, gone by the time the town turns nasty
        var sg = new T.SphereGeometry(240, 40, 28), sp = sg.attributes.position, sk = [], c = new T.Color(), c2 = new T.Color(), v = new T.Vector3(), sd = new T.Vector3(o.sunAt[0], 0, o.sunAt[2]).normalize();
        var ST = [[-1, 0xf2ab90], [0.02, 0xf2ab90], [0.13, 0xf08a92], [0.3, 0xbf6f9e], [0.55, 0x7d5aa0], [1, 0x4c4388]];
        for (i = 0; i < sp.count; i++) {
          v.fromBufferAttribute(sp, i).normalize(); for (var k = 1; k < ST.length - 1 && v.y > ST[k][0]; k++) {} c.setHex(ST[k - 1][1]).lerp(c2.setHex(ST[k][1]), clamp((v.y - ST[k - 1][0]) / (ST[k][0] - ST[k - 1][0]), 0, 1));
          c.lerp(c2.setHex(0xffd48a), 0.85 * Math.pow(Math.max(0, v.x * sd.x + v.z * sd.z), 5) * clamp(1 - Math.abs(v.y - 0.1) * 2.6, 0, 1) * clamp((v.y - 0.01) * 14, 0, 1)); sk.push(c.r, c.g, c.b);
        }
        sg.setAttribute('color', new T.Float32BufferAttribute(sk, 3));
        var skyM = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, transparent: true }), sky = new T.Mesh(sg, skyM); sky.renderOrder = -10; sky.frustumCulled = false;
        var discM = new T.MeshBasicMaterial({ color: 0xfff0b8, fog: false, depthWrite: false, transparent: true }), disc = new T.Mesh(new T.CircleGeometry(15, 28), discM); disc.position.copy(sd).multiplyScalar(232); disc.position.y = 38; disc.lookAt(0, 0, 0); disc.renderOrder = -9; sky.add(disc); sc.add(sky);
        // palms
        PALMS.forEach(function (p) { var x = mx(p[0]); if (!o.collide(x, p[1], 0.9)) { spots.push([x, p[1], p[2], p[3]]); col.push({ x: x, z: p[1], r: 0.35 }); } });
        SHORE.forEach(function (p) { spots.push([mx(Math.cos(p[0]) * 10.1), 40 + Math.sin(p[0]) * 10.1, p[0] * 2.3, p[1]]); });
        var pm = new T.MeshLambertMaterial({ vertexColors: true }), palms = new T.InstancedMesh(palmGeo(), pm, spots.length), d = new T.Object3D(); palms.castShadow = true; palms.frustumCulled = false;
        spots.forEach(function (p, n) { d.position.set(p[0], 0, p[1]); d.rotation.set(0, p[2], 0); d.scale.setScalar(p[3]); d.updateMatrix(); palms.setMatrixAt(n, d.matrix); }); g.add(palms);
        o.fading.push({ mat: pm, from: new T.Color(0xffffff), to: new T.Color(0x5a3a30) }); col.forEach(function (n) { o.colliders.push(n); });
        // a fir stood in front of the banner. It has the day off, and is back for the endgame
        sc.children.forEach(function (n) { if (n.isGroup && n.position.x > -6.6 && n.position.x < 6.6 && n.position.z > -14.2 && n.position.z < -5 && n.children[1] && n.children[1].geometry && n.children[1].geometry.type === 'ConeGeometry') o.colliders.forEach(function (c) { if (c.r && c.x === n.position.x && c.z === n.position.z) gone.push([n, c]); }); });
        gone.forEach(function (n) { n[0].visible = false; o.colliders.splice(o.colliders.indexOf(n[1]), 1); });
        // the banner, readable from both sides, with a sag in it
        var bg = new T.PlaneGeometry(11.7, 1.69, 16, 1), bp = bg.attributes.position; for (i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - 0.42 * (1 - Math.pow(bp.getX(i) / 5.85, 2))); bg.computeVertexNormals();
        var bm = new T.MeshBasicMaterial({ map: bannerTex(), transparent: true, fog: false }); [0, PI].forEach(function (r) { var m = new T.Mesh(bg, bm); m.position.set(0, 5.95, -14.2 + (r ? -0.02 : 0.02)); m.rotation.y = r; g.add(m); });
        sc.add(g); D = { o: o, g: g, sky: sky, skyM: skyM, discM: discM, bm: bm, col: col, gone: gone, sun: o.sunAt.slice(), end: 0 };
      } catch (e) { if (window.console && console.warn) console.warn('QuestNewYear.dusk', e); }
    }
    function sky(cam, player, dread, endgame, dt, running) {
      if (!D) return;
      var fight = !!(endgame && self.fight && P.up.night); if (fight) { try { dread = P.up.night.fall(dread, dt || 0); } catch (e) { drop('night', e); self.fight = fight = false; } endgame = !fight; }      // the fight in the city of the night: for all the other parts the town simply goes on
      pace2(!!running && !endgame);
      tell('update', { t: performance.now() / 1000, dt: dt || 0, camera: cam, player: player, dread: dread, endgame: !!endgame, fight: fight, running: !!running, quality: P.q });
      var k = clamp(1 - dread * 1.25, 0, 1), i; D.sky.visible = k > 0; D.skyM.opacity = D.discM.opacity = k; D.sky.position.copy(cam.position);
      // between the camera and the man: let him be seen through it
      var a = cam.position.z + 14.2, b = player.position.z + 14.2, want = 1, u; if (a * b < 0) { u = a / (a - b); if (Math.abs(cam.position.x + (player.position.x - cam.position.x) * u) < 7.4 && Math.abs(cam.position.y + (1.6 - cam.position.y) * u - 6) < 1.8 || Math.abs(a) < 8 && Math.abs(cam.position.x) < 9) want = 0; }
      D.bm.opacity += (want - D.bm.opacity) * 0.15; D.bm.visible = D.bm.opacity > 0.02; D.bm.depthWrite = D.bm.opacity > 0.9; D.bm.color.setRGB(1, 1, 1).multiplyScalar(1 - 0.55 * dread); if (P.ready && P.up.picture) { D.bm.color.r *= 1.34; D.bm.color.g *= 1.16; D.bm.color.b *= 1.06; }
      if (signs) signs.forEach(function (n) { var p = n.p, x, z, c, s;
        if (p) { x = cam.position.x - p.x; z = cam.position.z - p.z; c = Math.cos(p.yaw); s = Math.sin(p.yaw); n.sp.material.opacity = 1 - clamp((x * s + z * c - p.d / 2) / 3, 0, 1) * clamp((29 - Math.hypot(x, z)) / 4, 0, 1); if (fight) n.sp.material.opacity *= 1 - P.up.night.k; n.sp.visible = n.sp.material.opacity > 0.02; }        // before the house the neon says it; from behind and from afar, this
        if (n.man) n.sp.material.opacity = clamp((cam.position.distanceTo(n.man.position) - 4.5) / 2.5, 0.08, 1); }), (D.o.markers || []).forEach(function (m) { m.scale.setScalar(clamp((cam.position.distanceTo(m.position) - 6.5) / 3.5, 0.01, 1)); });        // a badge or a diamond right in front of the lens hides the town
      if (endgame && !D.end) {                                               // the fight is held in the town it always was
        D.end = 1; plates(false); D.g.visible = false; D.col.forEach(function (c) { var j = D.o.colliders.indexOf(c); if (j >= 0) D.o.colliders.splice(j, 1); }); D.gone.forEach(function (n) { n[0].visible = true; D.o.colliders.push(n[1]); });
      }
      if (D.end && !fight) for (i = 0; i < 3; i++) D.o.sunAt[i] += ([40, 60, 20][i] - D.o.sunAt[i]) * 0.03;
    }
    function shirtMat(base, a, b) {
      var c = document.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 32, 32);
      [[4, 5, a], [18, 3, b], [11, 14, a], [25, 13, a], [3, 21, b], [17, 24, a], [27, 25, b]].forEach(function (f) { g.fillStyle = f[2]; g.fillRect(f[0] - 1, f[1], 5, 3); g.fillRect(f[0], f[1] - 1, 3, 5); g.fillStyle = '#ffe9a0'; g.fillRect(f[0] + 1, f[1] + 1, 1, 1); });
      var tx = new T.CanvasTexture(c); tx.magFilter = T.NearestFilter; tx.colorSpace = T.SRGBColorSpace; return new T.MeshLambertMaterial({ map: tx });
    }
    function npc(m, i) {                                                     // boxMan's order: body, shirt, tie, then the rest; arms in userData
      try { var s = shirtMat(i ? '#2a5a78' : '#17a08a', i ? '#f4a63a' : '#ff5a7a', i ? '#e8f0f4' : '#ffd24a'), u = m.userData; m.children[0].material = s; u.la.material = u.ra.material = s; m.children[1].visible = !!i; m.children[2].visible = !!i;
        [-0.19, 0.19].forEach(function (x) { var l = new T.Mesh(new T.BoxGeometry(0.3, 0.2, 0.06), new T.MeshLambertMaterial({ color: 0x15171f })); l.position.set(x, 2.38, 0.43); m.add(l); }); } catch (e) {}      // Research Finance keeps the tie on
    }

    /* ================================================================ the town's Sunday best: five more files, each a part that can be missing.
       newyear/picture.js  NYPicture    the level's kind of picture over the town's own scene      .draw(scene, camera) -> true if it drew it
       newyear/dress.js    NYDress      the buildings, streets, palms and sky, over dusk() above, which is what is there without it
       newyear/fireworks.js NYFireworks the fireworks and their noise                              .light: { color, k }, .lift(pitch)
       newyear/shirts.js   NYShirts     what the reviewers, the two townspeople and the man wear
       newyear/townsounds.js NYTownSounds what it sounds like; quest.js tells it what happened
       newyear/night.js    NYNight      the same town at night, for the fight: what the boss gets as `city`     .fall(dread, dt), .city
       newyear/boss.js     NYBoss       the boss himself (api, city), fetched when the town is up. Without night, dress or him the year-round boss fights in the plain town, as on other days
       Each is a function (T, ctx) -> { steps: [fn, ..] built one a tick, update(st) per frame, quality(0..2), off() }, all optional. ctx is what quest.js gave
       dusk(), and more (see townUp). A part that throws is switched off and the others go on. ?nyparts=picture,dress asks for those only. */
    var PARTS = { picture: 'NYPicture', dress: 'NYDress', night: 'NYNight', fireworks: 'NYFireworks', shirts: 'NYShirts', townsounds: 'NYTownSounds' }, P = { up: {}, q: 2, top: 2, ready: false, men: [], why: {}, hold: false, wake: null, still: { file: 0, step: 0 }, seen: 0, k: 0, n: 0, line: 'Waiting for dusk' };
    var LINES = { picture: 'Waiting for dusk', dress: 'Repainting the departments', night: 'Booking the moon', fireworks: 'Risk assessing the fireworks', shirts: 'Ironing the reviewers', townsounds: 'Tuning the fountain' };
    function drop(n, e) { var p = P.up[n]; delete P.up[n]; P.why[n] = String(e && e.message || e); if (window.console && console.warn) console.warn('New Year town: ' + n, e); if (p && p.off) try { p.off(); } catch (e2) {} if (n === 'dress') plates(false); }
    function tell(what, arg) { if (!P.ready) return; for (var n in P.up) if (P.up[n][what]) try { P.up[n][what](arg); } catch (e) { drop(n, e); } }
    function draw(sc, cam) { var p = P.ready && P.up.picture; if (!p) return false; try { return !!p.draw(sc, cam); } catch (e) { try { api.renderer.setRenderTarget(null); } catch (e2) {} drop('picture', e); return false; } }
    function lift(pitch) { var f = P.up.fireworks; try { return P.ready && f && f.lift && +f.lift(pitch) || 0; } catch (e) { return 0; } }
    // what this machine is asked to do: null nothing but dusk(), else the quality to begin at, and without a picture on phones and wherever the level is refused
    function means() {
      var no = refuse(), q = FORCEQ !== null && FORCEQ !== '' ? clamp(FORCEQ | 0, 0, 2) : -1;
      if (no === 'webgl2' || no === 'software renderer' || no === 'unknown') return null;
      return { q: q >= 0 ? q : no ? 0 : TOUCH ? 1 : 2, picture: !no };
    }
    function filmed() { var p = P.up.picture; return !p || !p.ready || p.ready(); }                       // its shaders are made
    function dressed() { return P.none || (P.ready && filmed() && (P.seen > 2 || !P.up.picture || document.hidden)); }
    function release() { P.hold = false; var w = P.wake; P.wake = null; if (w) w(); }
    function held() { return P.hold ? new Promise(function (ok) { P.wake = ok; }) : null; }
    // wait for something, but not for ever: STALL seconds without anything of its kind getting anywhere, not counting the time the level is on, and the part is given up. A file that comes
    // late after all finds nobody waiting. So P.ready always comes, and with it whatever is whole; the dress shows itself only then, so nothing is ever left half changed
    // (secs: another limit. The sounds are only sounds, and the night is only for the fight: a whole picture does not wait long for them)
    function within(pr, kind, secs) {
      return new Promise(function (ok, no) {
        var was = performance.now(), iv = setInterval(function () { var now = performance.now(); if (!P.hold) P.still[kind] += Math.min(500, now - was); was = now; if (P.still[kind] > (secs || STALL) * 1000) { clearInterval(iv); no(new Error('timed out')); } }, 200);
        pr.then(function (v) { clearInterval(iv); ok(v); }, function (e) { clearInterval(iv); no(e); });
      });
    }
    function townUp() {                                               // -> a promise that never fails: whatever could be had is up
      if (P.promise) return P.promise; var can = D && means(); if (!can) { P.none = true; return (P.promise = Promise.resolve()); }
      var want = Object.keys(PARTS), only = query('nyparts'), ctx = Object.assign({}, D.o, { renderer: api.renderer, audio: api.audio, musicWanted: api.musicWanted, root: root, reduced: REDUCED, touch: TOUCH, men: P.men, base: D, parts: P.up, shown: function () { return P.ready; } });
      P.ctx = ctx; api.renderer.domElement.addEventListener('webglcontextrestored', restored); P.q = P.top = can.q; if (!can.picture) want.shift();
      if (only !== null) want = want.filter(function (n) { return only.split(',').indexOf(n) >= 0; });
      Object.keys(PARTS).forEach(function (n) { GLOBAL[n] = PARTS[n]; }); GLOBAL.boss = 'NYBoss'; P.n = want.length * 11 + 6;
      (D.o.markers || []).forEach(function (m) { m.traverse(function (o) { o.userData.nyGlow = true; }); });      // the diamonds over the doors keep their gold
      P.promise = want.reduce(function (pr, n, i) {                   // files together, then built one after another in this order
        var got = script(n).then(function () { P.still.file = 0; return true; }, function (e) { P.still.file = 0; P.why[n] = String(e.message); return false; });
        return pr.then(function () { P.line = LINES[n]; P.k = i * 11; return within(got, 'file', n === 'townsounds' ? 2 : n === 'night' ? 3 : 0).then(null, function (e) { drop(n, e); return false; }); }).then(function (there) {
          return Promise.resolve(held()).then(function () { return there; }).then(function (ok) {
            if (!ok) return; var p, l; try { p = P.up[n] = window[PARTS[n]](T, ctx); if (p.quality) p.quality(P.q); } catch (e) { drop(n, e); return; } l = p.steps || [];
            return l.reduce(function (a, fn, j) { return a.then(pause).then(held).then(function () { P.k = i * 11 + 11 * (j + 1) / l.length; P.still.step = 0; if (P.up[n] === p) try { var r = fn(); return r && r.then ? within(r, 'step') : r; } catch (e) { drop(n, e); } }); }, Promise.resolve()).then(null, function (e) { drop(n, e); });
          });
        });
      }, Promise.resolve()).then(held).then(function () { P.line = LINES.picture; P.k = want.length * 11 + 3; P.ready = true; if (P.up.dress) { try { if (P.up.dress.show && !D.end) P.up.dress.show(); } catch (e) { drop('dress', e); } if (P.up.dress) plates(true); } });
      P.promise.then(function () { if (P.up.night && P.up.dress) { script('bosstune').then(null, function () {}); return script('boss'); } }).then(function () { P.here = true; }, function (e) { P.here = true; P.why.boss = String(e && e.message || e); });
      return P.promise;
    }
    // the town's own signs and the reviewers' badges, in the same words and letters, painted for a dark evening: cream on plum, with a rim of the neon next door
    var RIM = { warwick: '#ff5aa0', stats: '#ffb04a', boston: '#4fe0ff', bdi: '#ff5aa0', brava: '#c48aff', library: '#ffb04a', server: '#5affb0', post: '#4fe0ff' }, signs = null;
    function plates(yes) {
      if (!yes) { if (signs) signs.forEach(function (n) { n.sp.material.map = n.was; n.sp.scale.copy(n.size); n.sp.position.y = n.y; n.sp.visible = true; n.sp.material.opacity = 1; }), (D.o.markers || []).forEach(function (m) { m.scale.setScalar(1); }); signs = null; return; } if (signs || (D && D.end)) return; signs = [];
      function hang(sp, text, bg, fg, rim, k, p) {
        var c = document.createElement('canvas'), tx, g = c.getContext('2d'); c.width = 1024; c.height = 192; tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
        function paint() { g.fillStyle = rim; g.fillRect(0, 0, 1024, 192); g.fillStyle = bg; g.fillRect(12, 12, 1000, 168); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '88px "Press Start 2P", monospace'; var w = g.measureText(text).width; if (w > 940) g.font = Math.floor(88 * 940 / w) + 'px "Press Start 2P", monospace'; g.fillText(text, 512, 102); tx.needsUpdate = true; }
        paint(); try { document.fonts.load('88px "Press Start 2P"').then(paint, function () {}); } catch (e) {}
        signs.push({ sp: sp, was: sp.material.map, size: sp.scale.clone(), y: sp.position.y, p: p, man: k > 1 ? sp.parent : null }); sp.material.map = tx; sp.scale.multiplyScalar(k);
        if (p) sp.position.y = Math.max(sp.position.y, (P.up.dress.crown ? P.up.dress.crown(p.id) : 0) + 0.5 + sp.scale.y / 2);      // clear of the new roof and of the name in neon
      }
      try {
        (D.o.places || []).forEach(function (p) { if (p.sign) hang(p.sign, p.short, '#1c0f2a', '#fff0dc', RIM[p.id] || '#ff5aa0', 0.84, p); });
        P.men.forEach(function (n) { if (n.kind === 'reviewer') n.mesh.children.forEach(function (k) { if (k.isSprite && k.scale.x > 2 && k.position.y > 3) hang(k, 'REVIEWER ' + (n.i + 1), '#c8102a', '#ffffff', '#3a0610', 1.16); }); });
      } catch (e) { if (window.console && console.warn) console.warn('New Year town: signs', e); }
    }
    // too slow in the town: a plainer picture step by step, then none; the game goes on as it is. If the plainest is no quicker than the best was, it is not the picture's
    // doing (a browser held to 30 frames, a slow processor), and it gets everything back
    var G = { t: 0, n: 0, span: 0, last: 0, slow: 0, fine: 0, wait: 8, first: 0, held: false };
    function pace2(run) {
      var now = performance.now(), d = (now - G.last) / 1000; G.last = now; if (G.held || FORCEQ !== null || !run || !P.ready || !P.up.picture || !filmed() || document.hidden || d > 0.5) { if (!run || d > 0.5) G.t = G.n = G.span = 0; return; }
      G.t += d; if (G.t < 3) return; G.span += d; G.n++; if (G.span < 2.5) return; var fps = P.fps = G.n / G.span; G.span = G.n = 0; if (fps > 45) { G.slow = 0; if (fps > 56 && P.q < P.top && ++G.fine >= G.wait) { G.fine = 0; G.wait *= 3; P.q++; tell('quality', P.q); } return; } G.fine = 0; if (++G.slow < 2) return;       // it was something else on the machine, perhaps: after twenty good seconds a step back up, then only after a minute
      G.slow = 0; G.t = 1.5; G.first = G.first || fps;
      if (P.q > 0) { P.q--; tell('quality', P.q); return; }
      if (fps < G.first * 1.1 && G.first > 24) { G.held = true; P.q = P.top; tell('quality', P.q); return; }
      if (fps < 33) drop('picture', 'slow: ' + fps.toFixed(1) + ' frames a second');
    }
    // the graphics card forgot everything: picture and dress bake their own again, the people's cloth is woven anew (until then they wear the old town's grey)
    function restored() {
      var p = P.up.shirts; if (!p || !P.ready || (D && D.end)) return; delete P.up.shirts; try { p.off(); p = window.NYShirts(T, P.ctx); if (p.quality) p.quality(P.q); } catch (e) { P.why.shirts = String(e && e.message || e); return; }
      (p.steps || []).reduce(function (a, fn) { return a.then(pause).then(fn); }, Promise.resolve()).then(function () { P.up.shirts = p; }, function (e) { P.why.shirts = String(e && e.message || e); try { p.off(); } catch (e2) {} });
    }
    function reviewer(m, i) { P.men.push({ mesh: m, i: i, kind: 'reviewer' }); }

    // the boss of the day: quest.js asks once, as the endgame starts. null: the usual one, in the usual town
    var boss = null; function theBoss(a) {
      if (boss) return boss; if (!P.ready || !P.up.night || !P.up.dress || !window.NYBoss || !D || D.end) return null;
      try { boss = window.NYBoss(P.up.night.city.host(a), P.up.night.city) || null; } catch (e) { boss = null; if (window.console && console.warn) console.warn('New Year boss', e); } self.fight = !!boss; return boss;
    }
    // he starts at the door (?endgame=1, the level select): quest.js waits while this says so
    function coming() { return !P.none && !!D && (!P.promise || !P.ready || !P.here) && performance.now() - (P.asked = P.asked || performance.now()) < (WAIT + 8) * 1000; }

    // he could not be built after all (boss.js says so, quest.js asks): the night goes, and the year-round boss fights in the plain town
    function unfit() { self.fight = false; if (P.up.night) drop('night', 'no boss for it'); }

    self.fight = false; self.unfit = unfit; self.boss = theBoss; self.coming = coming; self.draw = draw; self.lift = lift; self.reviewer = reviewer;
    self.dusk = dusk; self.npc = function (m, i) { npc(m, i); P.men.push({ mesh: m, i: i, kind: 'npc' }); }; self.sky = sky; self.start = start; self.stop = stop; self.click = click; self.frame = frame;
    self.wants = function (p, warp) { var yes = STAGE !== 'town' && !warp && !p.endgame && !p.shmup && !p.cave; if (!yes) setTimeout(townUp, 0); return yes; };
    self._ = function () { return { L: L, D: D, files: files, P: P, townUp: townUp, three: NY3, refuse: refuse, lettering: lettering, town: town }; };       // for the tests
    return self;
  };
})();
