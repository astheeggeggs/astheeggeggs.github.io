// Is it the town or the machine? Plain town (newyear=0) and dressed town in turn, same place, same minutes. QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/town-load.mjs
// An empty page stays at 60 on a busy machine and so says nothing about the processor; the plain town does.
import { open } from './lib.mjs'; import { loadavg } from 'node:os';
const b = await open({ width: 1280, height: 900 });
try { for (const q of ['newyear=0', 'newyear=1&nystage=town&nyquality=2', 'newyear=0', 'newyear=1&nystage=town&nyquality=2']) {
  await b.page(q); if (/=1/.test(q)) await b.waitFor('__q.ny && __q.ny._().P.ready', 60000, 100); else await b.sleep(3000); await b.startGame(); await b.sleep(2500);
  const r = await b.ev(`new Promise(function(ok){var a=[],l=performance.now(),e=l+9000;(function f(){requestAnimationFrame(function(){var n=performance.now();a.push(n-l);l=n;if(n<e)f();else{var s=a.slice().sort(function(x,y){return x-y});ok((a.length/9).toFixed(1)+' fps, middle '+s[a.length>>1].toFixed(1)+' p95 '+s[a.length*.95|0].toFixed(1)+' ms')}})})()})`);
  console.log(q.slice(0, 9), r, 'load', loadavg()[0].toFixed(0)); }
} catch (e) { console.log('ERR', e.stack); } finally { await b.done(); }
