// The final pictures of the dressed town and a film of the fireworks. .dev/with-chrome.sh node .dev/newyear/test/town-film.mjs stills|film   (QUEST_GPU=1; then town-film.sh for the film)
// The film is played in slow motion and sorted by the fireworks' own clock, so a busy machine still gives even frames. Reviewers near the lens are moved away, except in the picture of one.
import { open, R, OUT } from './lib.mjs'; import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
const mode = process.argv[2] || 'stills', O = R + '.dev/newyear/shots/town/', D = OUT + 'town-film/'; mkdirSync(O, { recursive: true });
const V = { start: [0, 7.6, 0, .27, 14, 'opening', 3000], street: [-30, -10, -1.5708, .16, 9, 'pairs', 2600], lake: [0, 27, 3.1416, .2, 12, 'lake', 3200], skyline: [11, 14, .55, .06, 10, 'volley', 3000], sunset: [0, -6.4, 3.1416, .1, 12, 'volley', 3000], reviewer: [], night: [0, 7.6, 0, .3, 14, 'quiet', 3000], finale: [0, 7.6, 0, .27, 14, 'finale', 7000] };
const b = await open({ width: 1280, height: 900 }), FW = '__q.ny._().P.up.fireworks._';
b.patch['assets/js/quest.js'] = s => s.replace('clock.getDelta()) * PARAMS.timescale', 'clock.getDelta()) * (window.__slow || 1)');
b.patch['assets/js/newyear.js'] = s => s.replace('t: performance.now() / 1000, dt', 't: (window.__T ? __T() : performance.now() / 1000), dt');
try {
  if (mode === 'stills') { await b.page('newyear=1'); await b.sleep(4000); await b.clip(O + 'title.png'); }
  await b.page('newyear=1&nystage=town&nyquality=2'); await b.waitFor('__q.ny && __q.ny._().P.ready', 60000, 100); await b.startGame(); await b.sleep(500);
  const calm = keep => b.ev(`__q.B.forEach(function(x){x.cool=1e3;x.flee=0;x.chase=false;if(!${keep}&&Math.hypot(x.mesh.position.x-__q.player.position.x,x.mesh.position.z-__q.player.position.z)<15)x.mesh.position.set(__q.player.position.x>0?-42:42,0,-2)});var d=document.querySelector('#quest .q-dialog');if(d&&!d.hidden)d.click();document.querySelector('#quest .q-toast').hidden=true;1`);
  const at = v => b.ev(`__q.api.teleport(${v[0]},${v[1]});__q.yaw=${v[2]};__q.pitch=${v[3]};__q.dist=${v[4]};1`).then(() => b.keyDown('KeyW')).then(() => b.sleep(140)).then(() => b.keyUp('KeyW'));
  if (mode === 'stills') for (const n of (process.argv[3] || Object.keys(V).join()).split(',')) { const v = V[n], man = n === 'reviewer';
    await b.ev(`__q.dread(${n === 'night' ? .6 : 0});1`); if (n === 'night') await b.sleep(1500);
    if (man) await b.sleep(400), await b.ev(`(function(){var m=__q.B[0].mesh;__q.api.teleport(0,14);m.position.set(3.6,0,11);__q.yaw=0.1;__q.pitch=.12;__q.dist=7;})();1`); else await at(v);
    await calm(man); await b.ev(`${FW}.go('${man ? 'pairs' : v[5]}');1`); await b.sleep(man ? 1300 : v[6]); await calm(man); if (man) await b.ev(`__q.B.forEach(function(x,i){if(i)x.mesh.position.set(-42,0,-2);else x.mesh.position.set(2.9,0,14.1)});1`); await b.sleep(man ? 200 : 150); await b.clip(O + n + '.png'); console.log(n, await b.ev('JSON.stringify(__q.renderer.info.render)')); }
  else { rmSync(D, { recursive: true, force: true }); mkdirSync(D, { recursive: true }); await at(V.start); await calm(false); await b.ev(`${FW}.go('finale');1`); const T = () => b.ev(`${FW}.stats().clock`), t0 = await T(), F = [];
    const box = JSON.parse(await b.ev(`(function(){var r=document.querySelector('#quest').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:.75})})()`)); let n = 0; const T0 = Date.now();
    for (;;) { const t = await b.ev(`(function(){var t=${FW}.stats().clock-${t0};__q.yaw=-.16+.026*t;return t;})()`); if (F.length && t > F[0][1] + 6.1 || Date.now() - T0 > 120000) break; if (n % 10 === 0) await calm(false); if (t < 4.2) { await b.sleep(60); continue; } if (!n) await b.ev('var a=performance.now()/1000;window.__T=function(){return a+(performance.now()/1000-a)*.08};window.__slow=.08;1');
      const s = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: box }), t2 = await T() - t0; writeFileSync(D + String(n).padStart(4, '0') + '.jpg', Buffer.from(s.data, 'base64')); F.push([n++, (t + t2) / 2]); }
    writeFileSync(D + 'frames.json', JSON.stringify(F)); console.log(n, 'frames of', (F[n - 1][1] - F[0][1]).toFixed(2), 's of game time'); }
  console.log('errors', JSON.stringify(b.real().slice(0, 4)));
} catch (e) { console.log('ERR', e.stack, b.errors.slice(0, 3)); } finally { await b.done(); }
