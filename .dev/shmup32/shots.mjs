// The painters' harness: a skin through named moments, always the same seed and the same hands, so that two pictures of one moment can be laid side by side.
//   [QUEST_GPU=1] .dev/with-chrome.sh node .dev/shmup32/shots.mjs <a|b|example|today|path/to/skin.js> [only=pen,mid1,laser] [set=stage,fight,weapons,mid,ends,phone] [out=dir] [dpr=1|2] [calm] [speed] [more] [list] [dry]
//   today    no skin: the present look, for comparison          example  .dev/shmup32/example.js
//   a, b     the working copies assets/js/shmup32a.js, b.js with their files in assets/shmup32/
//   only=    these moments (a prefix is enough) · set= these groups · speed  the measurement only (needs QUEST_GPU=1 to mean anything) · list  the names, no browser · dry  play all scenes without a browser: does every moment come?
//   calm     with prefers-reduced-motion          more  only what is not in the out folder yet: with-chrome.sh gives a run 170 s, so this stops after 120 s and says what is left
// Writes to out (default .dev/tmp/shmup32/shots/<skin>/): <moment>.png the game as a visitor sees it (1280 x 900 window), field-<moment>.png the field at its own resolution,
// phone-*.png a 390 x 844 screen, sheet-<set>-<n>.png the fields side by side with their names, report.json. The run ends with script time a frame and frame rate, today's beside the skin's.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'; import { resolve } from 'node:path';
import { serve, page, launch, skinUp, pretend, R } from './lib.mjs';
const A = process.argv.slice(2), who = A.find(a => !/=/.test(a) && !['calm', 'speed', 'list', 'more', 'dry'].includes(a)) || 'today', arg = (n, d) => { const a = A.find(x => x.startsWith(n + '=')); return a ? a.slice(n.length + 1) : d; };
const SK = who === 'a' || who === 'b' ? who : who === 'today' ? '' : 'a', only = arg('only', '').split(',').filter(Boolean), sets = arg('set', '').split(',').filter(Boolean), dpr = +arg('dpr', 1), calm = A.includes('calm');
const skins = who === 'a' || who === 'b' || who === 'today' ? {} : { a: who === 'example' ? R + '.dev/shmup32/example.js' : resolve(who) }, name = who.split('/').pop().replace(/\.js$/, ''), OUT = resolve(arg('out', R + '.dev/tmp/shmup32/shots/' + name)) + '/';
if (SK && !skins.a && !existsSync(R + `assets/js/shmup32${SK}.js`) && !A.includes('list') && !A.includes('dry')) { console.log(`there is no assets/js/shmup32${SK}.js yet`); process.exit(1); }

/* A scene: a fresh page, then steps. Numbers: so many frames. 'name': a picture. [test, most]: frames until the test (in the page) holds. {do: script}. E(type): that enemy, on screen */
const HANDS = `window.E = function (t, y) { for (var i = 0, n = 0, r = null; i < X.EN.length; i++) { var e = X.EN[i]; if (e.on && e.type === t && e.y > (y || 40)) { n++; r = r || e; } } E.n = n; return r; };
window.fire = 0; window.k = 0; window.hands = function () { var f = window.fire; k++; if (f === 'tap') __key('KeyZ', k % 6 < 3); else if (f === 'hold') { __key('KeyZ', true); } else if (hands.h) __key('KeyZ', false); hands.h = !!f; };
window.steps = function (n, t) { for (var i = 0; i < n; i++) { hands(); __go(1); if (t && t()) return i; } return t ? -1 : n; };`;
const TAP = { do: "fire='tap'" }, HOLD = { do: "fire='hold'" }, OFF = { do: "fire=0" }, BOT = { do: '__qs.bot(true)' }, STILL = { do: '__qs.bot(false)' }, at = (x, y) => ({ do: `__qs.pos(${x},${y})` });
const SCENES = [
  ['stage', '', [BOT, 40, 'flyin', [`X.G().st>1.6`, 400], 'card', [`E('pen')&&E.n>2`, 900], 'pen', [`E('staple')&&E.n>2&&X.G().st>8.8`, 600], 'staple', [`E('box',90)`, 400], 'box', [`E('query',85)&&E.n>1`, 400], 20, 'query', [`X.G().sayT>0&&X.G().sayN>30`, 300], 'message',
    [`E('bracket',75)&&E.n>1`, 900], 30, 'bracket', [`E('bubble',95)`, 900], 130, 'bubble', [`X.G().st>39&&X.bLive()>95`, 2400], 'dense-stage', [`X.G().st>49`, 2400], 'late', [`X.G().st>56`, 1200], 'end-of-stage']],
  ['stage', '', [STILL, { do: "__key('ArrowLeft',true)" }, 100, 'bank-left', { do: "__key('ArrowLeft',false);__key('ArrowRight',true)" }, 22, 'bank-right', { do: "__key('ArrowRight',false);__key('ShiftLeft',true)" }, 20, 'focus']],
  ['fight', '', [BOT, TAP, { do: "X.level(0,3)" }, [`X.G().kills>3`, 1500], 'kill-small', [`X.G().st>11`, 600], OFF, STILL, at(180, 420), [`E('box',60)`, 400], TAP, [`!E('box',1)`, 300], OFF, 20, { do: `var p=X.PK.filter(function(o){return o.on})[0];__qs.pos(p.x+30,p.y+40)` }, BOT, 6, 'pickup-W', 60, { do: "for(var i=0;i<4;i++)__qs.give('PSB1'.charAt(i))" }, 8, 'pickup-taken', BOT, OFF, [`E('bubble',98)`, 1500], { do: "var u=E('bubble');u.hp=1;__qs.pos(u.x,300)" }, STILL, TAP, [`!E('bubble')`, 200], 3, 'boom-big-03', 6, 'boom-big-09', 10, 'boom-big-19', 20, 'boom-big-39', 40, 'boom-big-79']],
  ['fight', '', [BOT, [`E('bubble',95)`, 2400], 200, OFF, { do: '__key("KeyX",true);__key("KeyX",false)' }, 4, 'bomb-04', 14, 'bomb-18', 32, 'bomb-50', 40, 'bomb-90', 30, 'bomb-120']],
  ['fight', '', [BOT, { do: 'X.god(false)' }, [`X.G().st>9`, 900], { do: 'X.kill()' }, 4, 'dead-04', 16, 'dead-20', 90, 'respawn']],
  ...[0, 1, 2].map(w => ['weapons', '&shmupstage=mid', [STILL, at(180, 400), 330, ...[1, 2, 3, 4].flatMap(l => [{ do: `X.level(${w},${l});X.hp(1500);__qs.pos(${w === 1 ? 110 : 180},400)` }, TAP, 40, `shot-${'RBG'[w]}${l}`, HOLD, 45, `laser-${'RBG'[w]}${l}`, OFF, 20])]]),
  ['mid', '&shmupstage=mid', [BOT, 60, 'mid-arrives', [`X.G().boss&&X.G().boss.a>1.2`, 600], 'mid-fans', [`X.G().boss.a%6.6>5.4`, 600], 'mid-carriage', { do: "X.hp(1);__qs.pos(180,400)" }, STILL, TAP, [`X.G().boss.phase===1`, 300], 3, 'mid-break-03', 14, 'mid-break-17', 40, 'mid-break-57', OFF, BOT, 700, 'mid-curtain', 600, 'mid-dense', { do: 'X.hp(150)' }, 200, 'mid-nearly', { do: "X.hp(1);__qs.pos(180,400)" }, STILL, TAP, [`X.G().boss.dying>0`, 300], OFF, 12, 'mid-dying-12', 50, 'mid-dying-62', 70, 'mid-dying-132', [`!X.G().boss`, 200], 3, 'mid-dead-03', 12, 'mid-dead-15', 40, 'mid-dead-55', 60, 'clear-card']],
  ['mid', '&shmupstage=mid', [BOT, 330, HOLD, { do: 'for(var K=0;K<150;K++){X.stress(K);steps(1)}' }, 'full-screen']],
  ['ends', '', [BOT, [`X.G().st>28.5`, 2400], { do: "__key('KeyP',true)" }, 2, 'paused']],
  ['ends', '', [BOT, { do: 'X.god(false);X.G().lives=0' }, [`X.G().st>9`, 900], { do: 'X.kill()' }, 60, 'continue', { do: 'X.G().contT=.1' }, 40, 'game-over']],
  ['ends', '&shmupstage=2', [BOT, [`X.G().st>23.5`, 1800], 'stage2']], ['ends', '&shmupstage=boss', [BOT, 90, 'warning', 700, 'impact']],
  ['phone', '', [BOT, [`X.G().st>2`, 400], 'phone-card', [`X.G().st>17`, 1500], 'phone-message', [`E('bubble',95)`, 900], 160, 'phone-bubble'], 1],
  ['phone', '&shmupstage=mid', [STILL, at(180, 400), HOLD, 420, 'phone-mid-laser', OFF, BOT, { do: '__qs.phase(1)' }, 700, 'phone-mid-curtain', { do: '__key("KeyX",true);__key("KeyX",false)' }, 30, 'phone-bomb'], 1],
];
const asked = n => !only.length || only.some(o => n.startsWith(o)), hit = n => asked(n) && !(A.includes('more') && existsSync(OUT + 'field-' + n + '.png')), todo = SCENES.filter(s => (!sets.length || sets.includes(s[0])) && s[2].some(x => typeof x === 'string' && hit(x)));
if (A.includes('list')) { for (const g of new Set(SCENES.map(s => s[0]))) console.log(g + ': ' + SCENES.filter(s => s[0] === g).flatMap(s => s[2].filter(x => typeof x === 'string')).join(' ')); process.exit(0); }

if (A.includes('dry')) {
  let bad = 0; for (const [set, qs, steps, phone] of SCENES) {
    const g = pretend({ seed: 7, q: 'shmupdbg=1&shmupgod=1' + qs, size: phone ? [390, 844, 2] : undefined, window: phone ? 390 : 1280 }), run = c => (0, eval)(c), out = []; Object.assign(globalThis, { window: globalThis, X: g.X, __qs: g.qs, __key: g.key, __go: g.go }); run(HANDS);
    for (const s of steps) { if (typeof s === 'number') run(`steps(${s})`); else if (Array.isArray(s)) { if (run(`steps(${s[1]}, function(){return ${s[0]}})`) < 0) { bad++; out.push('NEVER ' + s[0]); } } else if (typeof s === 'object') { try { run(s.do); } catch (e) { bad++; out.push(s.do + ' ' + e.message); } } else { const i = g.qs.info(); out.push(`${s} (${i.st} s, ${i.bLive} bullets${i.boss ? ', phase ' + i.phase + ' hp ' + i.hp : ''})`); } }
    console.log(set + ': ' + out.join(' · ') + (g.cons.length ? ' CONSOLE ' + g.cons : ''));
  }
  console.log(bad ? bad + ' did not come' : 'every moment comes'); process.exit(bad ? 1 : 0);
}
mkdirSync(OUT, { recursive: true });
const b = await launch({ port: 9873, profile: 'shmup32shots', width: 1280, height: 900 }), srv = await serve({ skins }), rep = { skin: who, dpr, moments: {}, warnings: [], speed: {} }, T0 = Date.now(), left = []; let shot = 0;
const size = (w, h, d) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: d, mobile: w < 700 }), q = s => 'shmupdbg=1&shmupgod=1' + (SK ? `&shmup32=${SK}&shmup32slow=1` : '') + s;
const png = d => Buffer.from(d.split(',')[1], 'base64');
let failed = 0;
try {
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: calm ? 'reduce' : 'no-preference' }] });
  if (!A.includes('speed')) for (const [set, qs, steps, phone] of todo) {
    if (Date.now() - T0 > 120000) { left.push(...steps.filter(x => typeof x === 'string' && hit(x))); continue; }
    if (phone) await size(390, 844, 2); else await size(1280, 900, dpr);
    await page(b, srv, { seed: 7, q: q(qs) }); await b.ev(HANDS + '1');
    if (SK) { const s = await skinUp(b); if (!s.on) { failed++; console.log('THE SKIN IS NOT ON:', JSON.stringify(s), await b.ev('__err')); rep.warnings.push(s); break; } }
    const last = steps.map(x => typeof x === 'string' && hit(x)).lastIndexOf(true);
    for (const s of steps.slice(0, last + 1)) {
      if (typeof s === 'number') await b.ev(`steps(${s})`);
      else if (Array.isArray(s)) { const n = await b.ev(`steps(${s[1]}, function(){return ${s[0]}})`); if (n < 0) { const w = `${set}: never came: ${s[0]}`; rep.warnings.push(w); console.log(w); } }
      else if (typeof s === 'object') await b.ev(s.do + ';1');
      else if (hit(s)) {
        const f = await b.ev('X.field()'), i = await b.ev('(function(){var i=__qs.info();return [i.st,i.bLive,i.enemies,i.boss,i.phase]})()'); writeFileSync(OUT + 'field-' + s + '.png', png(f)); shot++;
        if (phone) await b.shot(OUT + s + '.png'); else { const c = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 50, y: 72, width: 1180, height: 665, scale: 1 } }); writeFileSync(OUT + s + '.png', Buffer.from(c.data, 'base64')); }
        rep.moments[s] = { st: i[0], bullets: i[1], enemies: i[2], boss: i[3], phase: i[4] };
      }
    }
    const e = await b.ev('__err'), k = await b.ev('__qs.skin()'); if (SK && (k.dead || k.dropped)) { failed++; rep.warnings.push(k); console.log('THE SKIN:', JSON.stringify(k)); } if (e.length) { rep.warnings.push(...e); console.log(set, 'console:', e.join(' | ').slice(0, 600)); }
  }
  const sheet = shot ? SCENES.filter(x => !sets.length || sets.includes(x[0])).flatMap(x => x[2].filter(n => typeof n === 'string' && asked(n) && existsSync(OUT + 'field-' + n + '.png'))).map(n => [n, 'data:image/png;base64,' + readFileSync(OUT + 'field-' + n + '.png').toString('base64')]) : [];
  if (sheet.length) {                                                      // contact sheets: 10 fields a sheet, 360 x 480 each, names under them
    await size(1880, 1040, 1); await b.goto('about:blank', 200);
    for (let n = 0; n * 10 < sheet.length; n++) {
      await b.ev(`document.body.style.cssText='margin:10px;background:#222;color:#ddd;font:14px monospace;display:grid;grid-template-columns:repeat(5,360px);gap:12px';document.body.innerHTML='';1`);
      for (const [s, f] of sheet.slice(n * 10, n * 10 + 10)) await b.ev(`(function(){var d=document.createElement('div'),i=new Image();i.src=${JSON.stringify(f)};i.style.cssText='width:360px;display:block;image-rendering:${/a$|today/.test(who) ? 'pixelated' : 'auto'}';d.appendChild(i);d.appendChild(document.createTextNode(${JSON.stringify(s)}));document.body.appendChild(d);return i.decode().then(function(){return 1})})()`);
      await b.shot(OUT + `sheet-${sets.concat(only).join('+') || 'all'}-${n + 1}.png`);
    }
  }
  /* speed: real frames for 6 s each. midboss: the fight as it is; full: the boss, 250 bullets kept up, a size-3 explosion every 0.3 s, laser held */
  if (A.includes('speed') || (!only.length && !sets.length && !left.length && Date.now() - T0 < 90000)) for (const [nm, qs, tick] of [['midboss', '&shmupstage=mid', 0], ['full screen', '&shmupstage=mid', 1]]) for (const sk of SK ? ['today', who] : ['today']) {
    await size(1280, 900, dpr); await page(b, srv, { seed: 7, live: 1, q: 'shmupdbg=1&shmupgod=1' + (sk !== 'today' ? `&shmup32=${SK}&shmup32slow=1` : '') + qs });
    if (sk !== 'today') await b.waitFor('__qs.skin().on||__qs.skin().dead', 8000, 100);
    await b.ev(`__qs.bot(true);__qs.give('W',0);__key('KeyZ',true);${tick ? 'var K=0,ff=requestAnimationFrame;(function t(){__raf(t);if(X.G()&&!X.G().paused)X.stress(K++)})();' : ''}1`); await b.sleep(4500); await b.ev('__cb.length=0;1'); await b.sleep(6000);
    const r = JSON.parse(await b.ev(`(function(){var c=__cb.slice(),d=[],s=[];for(var i=0;i<c.length;i++){s.push(c[i][1]);if(i)d.push(c[i][0]-c[i-1][0]);}d.sort(function(a,b){return a-b});s.sort(function(a,b){return a-b});var p=function(a,q){return +a[Math.min(a.length-1,a.length*q|0)].toFixed(2)};return JSON.stringify({frames:c.length,fps:+(1000*d.length/d.reduce(function(a,b){return a+b},0)).toFixed(1),gapMs95:p(d,.95),gapMsMax:p(d,1),scriptMs50:p(s,.5),scriptMs95:p(s,.95),scriptMsMax:p(s,1),bullets:X.bLive(),skin:__qs.skin()})})()`));
    rep.speed[nm + ', ' + sk] = r; console.log(`${nm}, ${sk}: ${r.fps} frames/s (95% of gaps under ${r.gapMs95} ms, longest ${r.gapMsMax}), script a frame ${r.scriptMs50} ms in the middle, 95% under ${r.scriptMs95}, worst ${r.scriptMsMax}; ${r.bullets} bullets` + (sk !== 'today' ? `; of it the skin ${r.skin.avgMs} ms, on ${r.skin.on}` : '') + (process.env.QUEST_GPU ? '' : '  [software rendering: set QUEST_GPU=1]'));
  }
} catch (e) { failed++; console.log('ERR', e.stack); } finally {
  writeFileSync(OUT + 'report.json', JSON.stringify(rep, null, 1)); if (left.length) console.log('NOT DONE, out of time; add the word more to the same command:', left.join(' ')); console.log(`${shot} new moments in ${OUT} (${((Date.now() - T0) / 1000).toFixed(0)} s)` + (failed ? ', FAILED' : ''));
  await b.close(); srv.close(); process.exit(failed ? 1 : 0);
}
