// Does the drawing hook of assets/js/shmup.js leave the game alone?   node .dev/shmup32/hook-test.mjs            (no browser, some 10 minutes; one part: same | skin | looks | fail; every frame of long runs of every section)
//                                                                      .dev/with-chrome.sh node .dev/shmup32/hook-test.mjs pixels | site      (the same claim in real pictures; the real page)
//  same    ?shmup32=0: every drawing command of every frame (method, arguments, canvas, colours) and the whole state = commit 3f1dd40's.
//          controls: one pixel one shade off, one extra pixel, one stray Math.random(): each must be seen
//  skin    with example.js, and with a skin that writes into everything it is given: state and count of Math.random calls = without. Also through __qs.sim.
//          controls: the skin really draws; with the compensation for today's drawing switched off (drawRandoms → 0) the state must differ
//  looks   the same with the two real ones, shmup32a.js and shmup32b.js, whole runs. from=DIR: not the working copies, but DIR/shmup32a.js, .. and DIR/assets-shmup32/a/..   only=a|b
//  fail    missing, broken, throwing, never ready, too slow: today's drawing, command for command, from the first frame or from that one on, and the frame it throws in is drawn whole
//  pixels  in Chrome: sampled pictures of the whole cabinet, and a skin that throws half way
//  site    the look asked for is on in the real page (needs the site on port 4321; shmup.js and example.js are put in on the way)
// How a look is picked, fetched and waited for: pick-test.mjs. SHMUP=path tries another shmup.js. run=2,5: only those runs
import { readFileSync } from 'node:fs'; import { resolve } from 'node:path';
import { serve, page, launch, skinUp, pretend, R, SRC } from './lib.mjs';
const EX = R + '.dev/shmup32/example.js', EXS = readFileSync(EX, 'utf8'), want = process.argv.slice(2).filter(x => !x.includes('=')), ARG = Object.fromEntries(process.argv.slice(2).filter(x => x.includes('=')).map(x => x.split('='))), on = p => want.length ? want.includes(p) : ['same', 'skin', 'looks', 'fail'].includes(p);
const EVIL = `window.Shmup32 = function (v) { function f(o, d) { for (var k in o) { try { if (o[k] && o[k].set) { for (var i = 0; i < o[k].length; i++) o[k][i] = Math.random() * 200; } else if (typeof o[k] === 'number' && k !== 'scale') o[k] = Math.random() * 300; else if (typeof o[k] === 'boolean') o[k] = !o[k]; else if (typeof o[k] === 'string') o[k] = 'x'; else if (o[k] && typeof o[k] === 'object' && d < 4) f(o[k], d + 1); } catch (e) {} } }
  return { scale: 1, world: function (c, v) { f(v, 0); c.fillRect(Math.random() * 300, 9, 9, 9); }, over: function (c, v) { f(v, 0); return false; }, panels: function (c, v) { f(v, 0); return false; }, narrow: function (c, v) { f(v, 0); return false; } }; };`;
const sub = (s, a, c) => { if (s.split(a).length !== 2) throw new Error('not once in the source: ' + a); return s.replace(a, () => c); };
const TICK = 'var k, e, o;', thrower = (layer, n) => layer === 'tick' ? sub(EXS, TICK, `if (v.n >= ${n}) throw new Error('on purpose'); ` + TICK) : layer === 'world' ? sub(EXS, 'if (v.G.stage > 1) return false;', `if (v.n >= ${n}) { c.save(); c.scale(3, 3); throw new Error('on purpose'); }`) : sub(EXS, 'scale: S,', `scale: S, ${layer}: function (c) { if (v.n >= ${n}) { c.save(); c.globalAlpha = 0.1; c.fillRect(0, 0, 9, 9); throw new Error('on purpose'); } return false; },`);
let bad = 0; const ok = (c, s) => { if (!c) bad++; console.log((c ? 'ok      ' : 'FAILED  ') + s); };

/* the same hands every time: bursts and lasers, all three colours, bombs, level ups. H is either the browser's window helpers or the pretended one */
const HANDS = `function drive(k, key, qs) { if (k === 0) qs.bot(true); var c = k % 420; if (c === 0) key('KeyZ', true); if (c === 200) key('KeyZ', false); if (c > 200 && c < 380 && c % 8 === 0) key('KeyZ', true); if (c > 200 && c < 380 && c % 8 === 4) key('KeyZ', false); if (c === 384) key('KeyZ', false);
  if (k % 700 === 350) qs.give('W', (k / 700 | 0) % 3); if (k % 1500 === 900) key('KeyX', true); if (k % 1500 === 903) key('KeyX', false); if (k % 900 === 500) qs.give('P'); }`;
const LIFE = `function drive(k, key, qs, X) { if (k === 200 || k === 420 || k === 640 || k === 860) X.kill(); if (k === 1000 || k === 1290 || k === 2090) key('KeyZ', true); if (k === 1010 || k === 1300 || k === 2100) key('KeyZ', false); if (k === 1100 || k === 1500) { X.G().lives = 0; X.kill(); } if (k === 1550) X.G().contT = 0.4; if (k === 2400) key('KeyP', true); if (k === 2420) key('KeyP', false); }`;
const RUNS = [                                                              // name, query, loop, frames, hands, [size]
  ['stage 1, mortal', 'shmupdbg=1', 1, 5400, HANDS], ['stage 1, loop 2', 'shmupdbg=1&shmupgod=1', 2, 4800, HANDS],
  ['midboss, god', 'shmupdbg=1&shmupgod=1&shmupstage=mid', 1, 3600, HANDS], ['stage 2', 'shmupdbg=1&shmupgod=1&shmupstage=2', 1, 4600, HANDS],
  ['THE IMPACT FACTOR', 'shmupdbg=1&shmupgod=1&shmupstage=boss', 1, 5400, HANDS], ['PEER REVIEW, loop 2', 'shmupdbg=1&shmupgod=1&shmupstage=tlb', 2, 7200, HANDS],
  ['ending', 'shmupdbg=1&shmupstage=ending', 1, 600, HANDS], ['deaths, continue, game over, pause', 'shmupdbg=1', 1, 2450, LIFE],
  ['phone, midboss', 'shmupdbg=1&shmupgod=1&shmupstage=mid', 1, 1500, HANDS, [390, 844, 2]], ['retina, stage 1', 'shmupdbg=1&shmupgod=1', 1, 1200, HANDS, [1178, 663, 2]],
];
const SOME = ARG.run ? RUNS.filter((r, i) => ARG.run.split(',').includes(String(i))) : RUNS;
/* one of them, with its first frame drawn: from there on two games go in step, however long the look took to come. slip: ms the clock is put on while it waits */
function game(r, o = {}) { const g = pretend({ seed: 11, loop: r[2], size: r[5], window: r[5] ? r[5][0] < 700 ? r[5][0] : 1280 : 1280, ...o, q: r[1] + (o.skin !== undefined ? '&shmup32=' + (o.look || 'a') + (o.patient === false ? '' : '&shmup32slow=1') : '') }); const drive = new Function('return ' + r[4])(); g.k = 0; g.step = () => { drive(g.k++, g.key, g.qs, g.X); g.go(1); }; if (o.slip) { g.up(1); g.wait(o.slip); } g.up(); g.first = g.draw(); return g; }
/* two games side by side: in how many frames do the drawing and the count of random numbers differ, in how many of the states read (every tenth frame: a difference stays)? */
function versus(a, c, n, from = 0, each) { const o = { draw: 0, state: 0, rnd: 0, first: -1, n: 0, looks: 0, shots: new Set() }; for (let k = 0; k < n; k++) { a.step(); c.step(); if (each) each(k); const d = a.draw(), e = c.draw(), look = k % 10 === 9 || k === n - 1, s = look && a.X.state(), t = look && c.X.state(); o.shots.add(d); if (k < from) continue; o.n++; if (look) o.looks++; const x = [d !== e, s !== t, a.rnds() !== c.rnds()]; if (x[0]) o.draw++; if (x[1]) o.state++; if (x[2]) o.rnd++; if (o.first < 0 && (x[0] || x[1])) o.first = k; } return o; }
const err = g => g.cons.filter(x => /^error/.test(x)).join(' | ').slice(0, 300);

if (on('same')) {
  let all = 0;
  for (const r of SOME) { const a = game(r, { old: true }), c = game(r), v = versus(a, c, r[3]); all += v.n; ok(a.first === c.first && !v.draw && !v.state && !v.rnd && !err(a) && !err(c) && c.scripts.length === 0, `as before, ${r[0]}: ${v.n} frames, drawing differs in ${v.draw}, state in ${v.state} of ${v.looks}; ${v.shots.size} different pictures, ${a.rnds()} random numbers, files fetched ${c.scripts.length} ${err(a)}${err(c)}`); }
  console.log(`        ${all} frames in all, and the first one of each run`);
  const r = RUNS[2], P = 'if (skOn && skinPaint())';
  let v = versus(game(r, { old: true }), game(r, { patch: s => sub(s, "sx.fillStyle = '#1b2238';\n      sx.fillRect(pfX - b, pfY - b", "sx.fillStyle = G.t > 20 && G.t < 20.01 ? '#1b2239' : '#1b2238';\n      sx.fillRect(pfX - b, pfY - b") }), 1500); ok(v.draw === 1 && !v.state, `CONTROL one shade off in one frame: seen in ${v.draw} frame, number ${v.first}`);
  v = versus(game(r, { old: true }), game(r, { patch: s => sub(s, '      composeBand();\n      composeWipe();\n    }', "      composeBand();\n      composeWipe(); if (G.t > 20) sx.fillRect(500, 300, 1, 1);\n    }") }), 1500); ok(v.draw > 200 && !v.state, `CONTROL one extra pixel after 20 s: seen in ${v.draw} frames, first ${v.first}`);
  v = versus(game(r, { old: true }), game(r, { patch: s => sub(s, 'G.t += dt; updateFx(dt); hush();', 'G.t += dt; updateFx(dt); hush(); if (G.t > 20 && G.t - dt <= 20) Math.random();') }), 1500); ok(v.state > 0 && v.rnd > 0, `CONTROL one stray random number at 20 s: state differs in ${v.state} frames, first ${v.first}`);
}
if (on('skin')) {
  for (const [nm, src] of [['example skin', EXS], ['a skin that scribbles over all it is given', EVIL]]) for (const r of SOME) { const N = src === EVIL ? Math.min(900, r[3]) : r[3], a = game(r), c = game(r, { skin: src }), v = versus(a, c, N), s = c.qs.skin(); ok(!v.state && !v.rnd && s.on && s.paints > N * 0.9 && v.draw > v.n * 0.9 && !err(c), `${nm}, ${r[0]}: ${v.n} frames, state differs in ${v.state}, random count in ${v.rnd}; drawing in ${v.draw}; on ${s.on}, events lost ${s.dropped} ${s.why}${err(c)}`); }
  let r = RUNS[2], v = versus(game(r), game(r, { skin: EXS, patch: s => sub(s, 'function drawRandoms() {', 'function drawRandoms() { return 0;') }), 1500); ok(v.state > 0, `CONTROL without the compensation: state differs in ${v.state} of ${v.n} frames, first ${v.first}`);
  for (const q of [RUNS[0], RUNS[4], RUNS[5]]) { const l = [undefined, EXS].map(skin => { const g = game(q, skin ? { skin } : {}), o = []; g.go(1); g.qs.bot(true); g.key('KeyZ', true); for (let i = 0; i < 14; i++) { g.qs.sim([0.5, 3, 7][i % 3]); if (i === 4) g.qs.give('W', 1); if (i === 8) g.qs.give('W', 2); o.push(JSON.stringify(g.qs.info()) + g.X.state() + ' ' + g.rnds()); } return { o, t: g.qs.info().t, s: g.qs.skin() }; }); ok(l[0].o.join() === l[1].o.join() && l[1].s.on, `__qs.sim, ${q[0]}: 14 calls to ${l[0].t} s, read-out, state and random count the same; skin on ${l[1].s.on}, events lost to the ring in those jumps ${l[1].s.dropped}`); }
  { const g = game(RUNS[0], { skin: EXS }), h = game(RUNS[0], { skin: EXS }); for (let i = 0; i < 300; i++) { g.step(); h.step(); } g.S.stop(); g.go(3); g.S.start({ loop: 1 }); g.go(120); ok(g.qs.skin().on && !err(g) && g.scripts.length === 1, `stop and start again: skin on ${g.qs.skin().on}, fetched ${g.scripts.length} time`); }
}
if (on('looks')) {
  const D = ARG.from ? resolve(ARG.from) + '/' : '', js = k => readFileSync(D ? `${D}shmup32${k}.js` : `${R}assets/js/shmup32${k}.js`, 'utf8'), pics = f => { const t = f.replace(/^.*shmup32\//, ''); return D ? D + 'assets-shmup32/' + t : R + 'assets/shmup32/' + t; };
  for (const k of ['a', 'b']) if (!ARG.only || ARG.only === k) for (const r of SOME) { const a = game(r), c = game(r, { skin: js(k), look: k, pics }), v = versus(a, c, r[3]), s = c.qs.skin(), d = c.scripts.length; ok(!v.state && !v.rnd && s.on && s.look === k && s.paints > r[3] * 0.95 && v.draw > v.n * 0.9 && !err(c) && d === 1, `look ${k}, ${r[0]}: ${v.n} frames, state differs in ${v.state} of ${v.looks}, random count in ${v.rnd}; drawing in ${v.draw}; on ${s.on}, ${s.avgMs} ms a frame here, events lost ${s.dropped} ${s.why} ${c.cons.slice(0, 2).join(' | ').slice(0, 300)}`); }
}
if (on('fail')) {
  const r = RUNS[2], N = 900;
  for (const [nm, skin, from, o] of [['missing (404)', null, 0], ['a file without Shmup32', 'var other = 1;', 0], ['a syntax error', 'window.Shmup32 = function ( {', 0], ['throws when called', "window.Shmup32 = function () { throw new Error('on purpose'); };", 0], ['returns nothing', 'window.Shmup32 = function () {};', 0],
    ['ready() throws', "window.Shmup32 = function () { return { ready: function () { throw new Error('no atlas'); } }; };", 0], ['never ready, 5 s of frames', 'window.Shmup32 = function () { return { ready: function () { return false; } }; };', 0, { slip: 5000 }],
    ['tick throws in frame 300', thrower('tick', 300), 301], ['world throws in frame 300', thrower('world', 300), 301], ['over throws', thrower('over', 300), 301], ['panels throw', thrower('panels', 300), 301], ['flash throws at the bomb of frame 900', thrower('flash', 300), 901, { n: 1000 }],
    ['far too slow, 36 ms a frame', sub(EXS, TICK, 'for (var t = performance.now(); performance.now() - t < 36;); ' + TICK), 92, { patient: false }]]) {
    const a = game(r), c = game(r, { skin, patient: !o || o.patient !== false, slip: o && o.slip }), v = versus(a, c, o && o.n || N, from), s = c.qs.skin();
    ok(!v.draw && !v.state && !v.rnd && s.dead && !s.on && !err(c), `${nm}: from frame ${from} on, drawing differs from today's in ${v.draw} of ${v.n} frames, state in ${v.state}; "${s.why.split('\n')[0]}" after ${s.paints} paints ${err(c)}`);
  }
}
if (on('pixels') || on('site')) {
  const b = await launch({ port: 9871, profile: 'shmup32hook', width: 1280, height: 900 }), srv = await serve({ skins: { a: EX } }), size = v => b.send('Emulation.setDeviceMetricsOverride', { width: v[0], height: v[1], deviceScaleFactor: v[2], mobile: v[0] < 700 });
  const film = async (r, n, ev, o = {}) => { await size(r[5] && r[5][0] < 700 ? [390, 844, 2] : [1280, 900, 1]); await page(b, srv, { seed: 11, loop: r[2], q: r[1] + (o.q || ''), old: o.old, read: 1 }); await b.ev('__up()'); if (o.q) for (let i = 0; i < 200 && await b.ev('__qs.skin().waiting'); i++) { await b.sleep(30); await b.ev('__up()'); }
    return JSON.parse(await b.ev(`(function(){${r[4]};var o=[];for(var k=0;k<${n};k++){drive(k,__key,__qs,X);__go(1);if(k%${ev}===${ev - 1})o.push([k,X.pix(),X.state()])}return JSON.stringify(o)})()`)); };
  const cmp = (a, c, from = 0) => a.filter((x, i) => x[0] >= from && x[1] !== c[i][1]).length;
  try {
    if (on('pixels')) {   // needs QUEST_GPU=1: the software renderer reads back nothing but blank here (then every picture is the same one, and this fails)
      const t = Date.now(), r = RUNS[2], a = await film(r, 600, 20, { old: true }), took = () => ((Date.now() - t) / 1000).toFixed(0) + ' s', G5 = '      composeBand();\n      composeWipe();\n    }';
      let c = await film(r, 600, 20); ok(!cmp(a, c) && new Set(a.map(x => x[1])).size > 1, `pictures as before, ${r[0]}: ${a.length} of 600 frames read back, ${cmp(a, c)} differ, ${new Set(a.map(x => x[1])).size} different ones (${took()})`);
      srv.patch = s => sub(s, G5, "      composeBand();\n      composeWipe(); if (G.t > 5) { var im = sx.getImageData(500, 300, 1, 1); im.data[0] ^= 1; sx.putImageData(im, 500, 300); }\n    }"); c = await film(r, 600, 20); srv.patch = null; ok(cmp(a, c) === 15, `CONTROL one pixel one shade off after 5 s: ${cmp(a, c)} of ${a.length} pictures differ, first at frame ${(a.find((x, i) => x[1] !== c[i][1]) || [])[0]}`);
      srv.skins.a = thrower('world', 300); c = await film(r, 600, 20, { q: '&shmup32=a&shmup32slow=1' }); srv.skins.a = EX; ok(cmp(a, c) >= 14 && !cmp(a, c, 301), `the example skin, whose world throws in frame 300: ${cmp(a, c) - cmp(a, c, 301)} pictures differ before (it draws), ${cmp(a, c, 301)} after (today's look again)`);
      for (const [i, n, ev] of [[8, 200, 20], [7, 1200, 60], [0, 900, 60], [3, 600, 60], [4, 600, 60], [5, 700, 50], [6, 100, 20]]) { if (Date.now() - t > 125000) { console.log('out of time, not done: ' + RUNS[i][0]); continue; } const r = RUNS[i], a = await film(r, n, ev, { old: true }), c = await film(r, n, ev); ok(!cmp(a, c) && new Set(a.map(x => x[1])).size > 1, `pictures as before, ${r[0]}: ${a.length} of ${n} frames read back, ${cmp(a, c)} differ, ${new Set(a.map(x => x[1])).size} different ones (${took()})`); }
    }
    if (on('site')) {
      const JS = 'application/javascript', reqs = [], src = readFileSync(SRC), l = await (await fetch('http://127.0.0.1:9871/json')).json(), ws = new WebSocket(l.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 1e6; const s2 = (method, params) => ws.send(JSON.stringify({ id: ++id, method, params }));
      ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return; const p = new URL(m.params.request.url).pathname, x = m.params.requestId; reqs.push(p); const body = /js\/shmup\.js$/.test(p) ? src : /shmup32a\.js$/.test(p) ? EXS : null; if (body) s2('Fetch.fulfillRequest', { requestId: x, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: JS }], body: Buffer.from(body).toString('base64') }); else s2('Fetch.continueRequest', { requestId: x }); };
      s2('Fetch.enable', { patterns: [{ urlPattern: '*127.0.0.1:4321/*' }] }); await size([1280, 900, 1]);
      for (const q of ['&shmup32=0', '&shmup32=a&shmup32slow=1']) {
        reqs.length = 0; b.errors.length = 0; await b.goto('http://127.0.0.1:4321/?newyear=0&festive=0&halloween=0&shmup=1&shmupdbg=1&shmupgod=1' + q, 1500); const early = reqs.filter(p => /shmup32/.test(p)).length; await b.startGame(); await b.waitFor('!!window.__qs', 15000); await b.sleep(2500);
        const s = await b.ev('__qs.skin()'), rc = await b.ev("(function(){var r=document.querySelector('.qs-ov canvas').getBoundingClientRect();return [r.width,r.height,innerWidth,innerHeight]})()");
        ok((/=a/.test(q) ? s.on && s.look === 'a' : s.look === '0' && !reqs.some(p => /shmup32/.test(p))) && !b.errors.length, `the real page ${q}: skin files fetched before the shooter starts ${early}, after it [${reqs.filter(p => /shmup32/.test(p))}]; ${JSON.stringify(s)}; cabinet ${rc}; errors [${b.errors}]`);
        await b.shot(R + '.dev/tmp/shmup32/hook/site' + (/=a/.test(q) ? '-example' : '') + '.png');
      }
      ws.close();
    }
  } catch (e) { bad++; console.log('ERR', e.stack); } finally { await b.close(); srv.close(); }
}
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
