// Whole pictures from real fights: QUEST_GPU=1 .dev/with-chrome.sh node .dev/karambit/stills.mjs <dir>/ "name|query|key|seconds into the trick|seconds of fight before[|w x h|phone]" ...
// The loop is stepped by hand; he looks at the boss where that is possible (Editor, Reviewer 2)
import { open } from './lib.mjs'; import { mkdirSync } from 'node:fs';
const [dir, ...list] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const D = list.map(s => s.split('|')), size = (D[0][5] || '1280x800').split('x').map(Number), opt = { width: size[0], height: size[1], patch: { '/assets/js/boss.js': s => s.replace('hitTest: hitTest };', 'hitTest: hitTest };self.__g=function(){return boss&&boss.g};') } }; if (D[0][6]) opt.phone = size;
const b = await open(opt);
try {
  let was = null;
  for (const [name, q, key, at, before] of D) {
    if (q !== was) { await b.fight(q); was = q; for (let i = 0; i < 28; i++) { await b.ev('for(var i=0;i<20;i++)__q.one(1/60);1'); await b.sleep(330); } }      // his opening speech is typed by the wall clock: let it pass
    await b.ev(`window.AIM=function(k){var g=__q.boss.__g&&__q.boss.__g();if(!g)return;var c=__q.camera.position,dx=g.position.x-c.x,dz=g.position.z-c.z,y=Math.atan2(-dx,-dz)-__q.yaw;y-=Math.round(y/6.2832)*6.2832;__q.yaw+=y*k;__q.pitch+=(Math.max(-0.4,Math.min(0.5,Math.atan2(g.position.y+3.2-c.y,Math.hypot(dx,dz))))-__q.pitch)*k};
      window.K=function(c){['keydown','keyup'].forEach(function(t){window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true,cancelable:true}))})};for(var i=0;i<${Math.round(before * 60)};i++){__q.one(1/60);AIM(0.2)}${key ? `K('${key}');` : ''}for(i=0;i<${Math.round(at * 60)};i++){__q.one(1/60);AIM(0.1);if(i%25===0&&!${/phone/.test(D[0][6] || '')})K('KeyF')}1`);
    await b.sleep(350); await (opt.phone ? b.shot(dir + name + '.png') : b.clip(dir + name + '.png')); console.log(name, await b.ev("JSON.stringify([__q.knife.info().trick,__q.knife.info().tag,[].map.call(document.querySelectorAll('.qb-cap,.qm-cap,.qs-cap'),function(e){return e.textContent}).join('/')])"), b.errors.slice(0, 2).join(' '));
  }
} finally { await b.done(); }
