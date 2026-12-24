// W held through the opening with auto-repeat, the town after the level, and the touch pad on a tablet one way up per run (arg: up | flat; Chrome's touch emulation does not survive a second two-finger touch)
import { open, OUT } from './lib.mjs'; 
const t0 = Date.now(), log = (...a) => console.log(((Date.now()-t0)/1000).toFixed(1), ...a), D = OUT;
const b = await open({ width: 1280, height: 800 });
const walk = async tag => { const p = () => b.ev('[__q.player.position.x,__q.player.position.z,!document.querySelector("#quest .q-dialog").hidden,__q.running].join()'); const a = await p(); await b.keyDown('KeyW'); await b.sleep(700); await b.keyUp('KeyW'); log(tag, a, '->', await p()); };
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  // real key events, W held through the opening (auto-repeat as a keyboard sends it), in the real page
  await b.page('newyear=1'); await b.waitFor(`__q.ny.phase==='title'`, 8000, 100); await b.sleep(300); await b.tap('Enter'); await b.waitFor(`__q.ny.phase==='play'`, 40000, 50); await b.ev(`window.G=__q.ny._().L.S;1`); await b.sleep(1500);
  const rep = () => b.send('Input.dispatchKeyEvent', { type: 'keyDown', autoRepeat: true, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
  await b.keyDown('KeyW'); for (let i = 0; i < 25; i++) { await rep(); await b.sleep(80); } log('W held from the opening, 2 s on:', await b.ev(`G.debug.mode+' x '+G.debug.P.x.toFixed(2)`)); await b.keyUp('KeyW'); await b.keyDown('KeyW'); await b.sleep(1000); await b.keyUp('KeyW'); log('pressed again 1 s:', await b.ev(`G.debug.mode+' x '+G.debug.P.x.toFixed(2)`));
  await b.tap('Escape'); await b.sleep(400); await walk('town after the level');
  await b.page('newyear=0&festive=0'); await b.startGame(); await walk('CONTROL town');
  // tablet: touch pad, upright and flat
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const [w, h] of [process.argv[2] === 'up' ? [820, 1180] : [1180, 820]]) { await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true, screenWidth: w, screenHeight: h }); await b.page('newyear=1&nystage=b'); const ok = await b.waitFor(`__q.ny.phase==='play'||!__q.ny.active`, 40000, 100); await b.ev(`window.G=__q.ny._().L&&__q.ny._().L.S;1`); await b.sleep(700);
    const pr = JSON.parse(await b.ev(`JSON.stringify((function(){var r=document.querySelector('.nys-pad').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.height]})())`)); const x0 = await b.ev('G.debug.P.x'); await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pr[0], y: pr[1], id: 1 }] }); await b.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pr[0], y: pr[1] - pr[2] * .45, id: 1 }] }); await b.sleep(900);
    const jb = JSON.parse(await b.ev(`JSON.stringify((function(){var r=document.querySelector('.nys-b2').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})())`)); const j0 = await b.ev('G.debug.st.jumps'); await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pr[0], y: pr[1] - pr[2] * .45, id: 1 }, { x: jb[0], y: jb[1], id: 2 }] }); await b.sleep(150); await b.shot(D + `tab${w}.png`); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await b.sleep(500); const x1 = await b.ev('G.debug.P.x'); await b.sleep(500); log('tablet', w, h, ok, 'x', x0, '->', x1, 'still after letting go', Math.abs(await b.ev('G.debug.P.x') - x1).toFixed(2), 'jumps', await b.ev('G.debug.st.jumps') - j0); }
  log('errors', b.real().slice(0, 3));
} catch (e) { log('ERR', e.stack, b.errors.slice(0,3)); } finally { await b.done(); }
