// The usual town on New Year's Day, from fixed places. .dev/with-chrome.sh node .dev/newyear/test/town.mjs OUTDIR [view,view|all] [extra query] [dpr]
// a view+cue (start+finale, lake+lake ..) starts that passage of the fireworks first. Nobody interrupts: the reviewers are kept off.
// views: start street brava lake skyline reviewer night(dread .6) . Prints parts up / failed, page errors and draw calls. QUEST_GPU=1 for the real GPU.
import { open } from './lib.mjs'; import { mkdirSync } from 'node:fs';
const [out = '.dev/tmp/newyear/town/shots', which = 'start', extra = '', dpr = '1'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const V = { // man x,z ; yaw (camera stands at +yaw) ; pitch ; dist
  start: [0, 7, 0, .27, 14], street: [-30, -10, -1.5708, .16, 9], east: [30, 10, 1.5708, .16, 9], brava: [-20, 9, 2.6, .24, 12], lake: [0, 27, 3.1416, .2, 12], skyline: [0, 24, 0, .1, 13], south: [0, -7, 3.1416, .25, 14], reviewer: null, night: [0, 7, 0, .3, 14] };
const b = await open({ width: 1280, height: 900 });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: +dpr, mobile: false });
  await b.page('newyear=1&nystage=town' + (extra ? '&' + extra : '')); const t = Date.now();
  await b.waitFor('__q.ny && __q.ny._().P.ready', 60000, 100); console.log('ready after', Date.now() - t, 'ms; up', await b.ev(`Object.keys(__q.ny._().P.up).join(' ')`), '; failed', await b.ev(`JSON.stringify(__q.ny._().P.why)`));
  await b.startGame(); await b.sleep(500);
  const calm = () => b.ev(`__q.B.forEach(function(x){x.cool=1e3;x.flee=0;x.chase=false});var d=document.querySelector('#quest .q-dialog');if(d&&!d.hidden)d.click();1`); await calm(); await b.ev(`document.querySelector('#quest .q-toast').hidden=true;1`);
  for (const n0 of which === 'all' ? Object.keys(V) : which.split(',')) { const [n, cue] = n0.split('+');
    await b.ev(n === 'night' ? '__q.dread(0.6);1' : '__q.dread(0);1');
    if (n === 'reviewer') await b.ev(`(function(){var m=__q.B[0].mesh;__q.api.teleport(m.position.x+2.2,m.position.z+1.2);__q.yaw=0.1;__q.pitch=.10;__q.dist=7.5;})();1`);
    else { const v = V[n]; await b.ev(`__q.api.teleport(${v[0]},${v[1]});__q.yaw=${v[2]};__q.pitch=${v[3]};__q.dist=${v[4]};1`); }
    await calm(); if (cue) { await b.ev(`__q.ny._().P.up.fireworks._.go('${cue}');1`); await b.sleep(cue === 'finale' ? 6000 : 2500); }
    await b.sleep(n === 'night' ? 1500 : 2600); await calm(); await b.sleep(250); await b.clip(`${out}/${n0}.png`);
    console.log(n, await b.ev(`JSON.stringify(__q.renderer.info.render)`));
  }
  console.log('errors', JSON.stringify(b.real().slice(0, 5)));
} catch (e) { console.log('ERR', e.stack, b.errors.slice(0, 3)); } finally { await b.done(); }
