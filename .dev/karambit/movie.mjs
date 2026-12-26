// Fifteen seconds of a fight with many tricks, as an animated webp: QUEST_GPU=1 .dev/with-chrome.sh node .dev/karambit/movie.mjs [out.webp]     needs img2webp
// The loop is stepped by hand (three steps of 1/60 s a picture, 20 pictures a second), so the pace is right however long a picture takes. KB_STILLS=dir keeps the pictures
import { open, R, TMP } from './lib.mjs'; import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const out = process.argv[2] || R + '.dev/karambit/shots/tricks.webp', dir = (process.env.KB_STILLS || TMP + 'movie') + '/'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const b = await open({ width: 1120, height: 760, patch: { '/assets/js/boss.js': s => { const a = 'hitTest: hitTest };'; if (!s.includes(a)) throw new Error('boss.js has changed'); return s.replace(a, a + 'self.__g=function(){return boss&&boss.g};'); } } });
//        second, key      (a = walks, f = fires meanwhile)
const S = [[1.35, 'KeyR'], [2.7, 'KeyT'], [3.95, 'KeyX'], [6.2, 'KeyL'], [8.1, 'Digit5'], [9.95, 'Home'], [12.5, 'NumpadMultiply'], [13.7, 'KeyK'], [14.0, 'Digit2'], [14.35, 'KeyG'], [14.65, 'KeyB'], [14.95, 'ShiftRight'], [15.2, 'KeyO'], [15.5, 'KeyR']], FIRE = [[2.4, 3.9], [6.0, 6.5], [7.4, 8.8], [10.9, 12.4], [13.6, 16]], LEFT = [[1.6, 3.4], [8.2, 9.4], [12.6, 13.6]], RIGHT = [[4.8, 6.0], [10.6, 11.9], [14.4, 16]], END = 16.3;
const inside = (L, t) => L.some(d => t >= d[0] && t < d[1]);
try {
  await b.fight('clears=5&bosshp=400'); await b.ev(`window.AIM=function(k){var g=__q.boss.__g&&__q.boss.__g();if(!g)return;var c=__q.camera.position,dx=g.position.x-c.x,dz=g.position.z-c.z,y=Math.atan2(-dx,-dz)-__q.yaw;y-=Math.round(y/6.2832)*6.2832;__q.yaw+=y*k;__q.pitch+=(Math.max(-0.4,Math.min(0.5,Math.atan2(g.position.y+3.2-c.y,Math.hypot(dx,dz))))-__q.pitch)*k};
    window.K=function(c){['keydown','keyup'].forEach(function(t){window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true,cancelable:true}))})};for(var i=0;i<840;i++){__q.one(1/60);AIM(0.2)}__q.knife.draw(false);1`);
  const r = JSON.parse(await b.ev(`(function(){var r=document.querySelector('#quest').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height})})()`)), scale = 720 / r.width; let f = 0, n = 0; const files = [];
  for (let t = 0; t < END; t += 0.05, f++) {
    const keys = []; while (n < S.length && S[n][0] <= t) keys.push(S[n++][1]);
    await b.ev(`(function(){${keys.map(k => `K('${k}');`).join('')}__q.keys.left=${inside(LEFT, t)};__q.keys.right=${inside(RIGHT, t)};if(${inside(FIRE, t)}&&${f}%6===0)K('KeyF');for(var i=0;i<3;i++){__q.one(1/60);AIM(0.12)}return 1})()`);
    const q = await b.send('Page.captureScreenshot', { format: 'png', clip: { ...r, scale } }), p = dir + String(f).padStart(4, '0') + '.png'; writeFileSync(p, Buffer.from(q.data, 'base64')); files.push(p);
  }
  if (b.errors.length) console.log('errors', b.errors.slice(0, 5)); console.log(files.length + ' pictures; knife dead: ' + await b.ev('__q.knife.info().dead'));
  execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '62', '-m', '4', '-d', '50', ...files, '-o', out]); console.log(out, (statSync(out).size / 1e6).toFixed(1) + ' MB');
} finally { await b.done(); }
