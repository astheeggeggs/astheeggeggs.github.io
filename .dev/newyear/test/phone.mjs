// an upright phone on the day: title, tap, the usual town with the line; and nothing of the level fetched
import { open, R, S } from './lib.mjs'; const b = await open({ width: 420, height: 900 });
try { await b.mobile(); await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
 await b.page('newyear=1'); await b.waitFor(`document.querySelector('.ny-title img.is-in')`, 10000, 100); await b.sleep(800); await b.clip(S + 'ph1.png'); console.log('phase', await b.ev('__q.ny.phase'), 'coarse', await b.ev(`matchMedia('(hover: none) and (pointer: coarse)').matches+' '+screen.width`));
 const r = JSON.parse(await b.ev(`(function(){var r=document.querySelector('.ny-press').getBoundingClientRect();return JSON.stringify([r.x+20,r.y+8])})()`)); await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] }); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
 await b.sleep(2500); await b.clip(S + 'ph2.png'); console.log(await b.ev(`JSON.stringify({ph:__q.ny.phase,why:__q.ny.why,run:__q.running,toast:(document.querySelector('#quest .q-toast')||{}).textContent})`)); console.log('asked for', b.reqs.filter(x => /newyear/.test(x)).join(' ')); console.log('errors', b.real());
} catch (e) { console.log('ERR', e.message); } finally { await b.done(); }
