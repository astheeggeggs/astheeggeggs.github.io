// the drive and the jump on film, played by the scripted player with real keys: frames to .dev/tmp/newyear/test/film/, joined by film.sh
import { open, R, OUT } from './lib.mjs'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const D = OUT + 'film/', b = await open({ width: 1280, height: 720 }), F = []; mkdirSync(D, { recursive: true });
try { await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await b.page('newyear=1&nystage=c'); await b.waitFor(`__q.ny.phase==='play'`, 40000, 100); await b.ev(readFileSync(R + '.dev/newyear/test/bot.js', 'utf8') + ';window.G=__q.ny._().L.S;BOT.sink=[];1');
  const box = JSON.parse(await b.ev(`(function(){var r=document.querySelector('#quest').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:.5})})()`)), t0 = Date.now(); let busy = 0, n = 0;
  const snap = async tag => { if (busy) return; busy = 1; const t = Date.now() - t0; try { const s = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: box }); F.push([n, t, tag]); writeFileSync(D + String(n++).padStart(4, '0') + '.jpg', Buffer.from(s.data, 'base64')); } catch (e) {} busy = 0; };
  while (Date.now() - t0 < 130000) { const k = JSON.parse(await b.ev(`JSON.stringify([G.debug.mode,G.debug.D.lap,G.debug.D.s,G.debug.modeT,G.debug.CO.foot,G.debug.gag])`)), film = k[0] === 'drive' && (k[1] === 0 && k[2] < 90 || k[1] === 2 && k[2] > k[4] - 45) || k[0] === 'jump' || k[0] === 'end';
    if (film) snap(k[0] + k[1] + (k[5] ? 'gag' : '')); if (k[0] === 'end' && k[3] > 4.5) break; const r = await b.ev('BOT.think(G,{fire:6})'); if (k[0] !== 'end') await Promise.all(r.k.map(([c, on]) => on === 2 ? b.tap(c, 30) : on ? b.keyDown(c) : b.keyUp(c))); await b.sleep(45); }
  writeFileSync(D + 'frames.json', JSON.stringify(F)); console.log(n, 'frames in', ((F[n - 1][1] - F[0][1]) / 1000).toFixed(1), 's', JSON.stringify(await b.ev('JSON.stringify(G.debug.st)')), b.real());
} catch (e) { console.log(e.message); } finally { await b.done(); }
