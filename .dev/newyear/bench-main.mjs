// node bench-main.mjs <box|real> [cam] [extra query]   GPU ms per pass, interleaved: everything / nobody / an empty scene (control: what the laptop can do at all just now), then parts switched off in turn (PARTS=1). Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const [people, cam = 'street', extra = ''] = process.argv.slice(2), R = +(process.env.ROUNDS || 2);
const b = await launch({ port: 9791, profile: 'newyear', width: 1280, height: 720 });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await b.goto('file://' + new URL('./index.html', import.meta.url).pathname + '?people=' + people + '&cam=' + cam + extra, 300);
  await b.waitFor('!!window.NYREADY', 90000, 200); await b.sleep(1500);
  await b.ev('window.__n=0;(function f(){__n++;requestAnimationFrame(f)})();NY.W.prof=1;window.__v=function(p,s,off,fx){NY.cast.forEach(function(o){o.group.visible=p});NY.feet_.visible=p;NY.W.scene.visible=s;NY.W.fx=fx||"";NY.W.scene.traverse(function(o){if(o.isMesh&&o.name&&!o.isSkinnedMesh&&o.name!=="palm")o.visible=o.name!==off});NY.W.hide=off;NY.W.times();__n=0;return 1};1');
  const L = [['all', true, true], ['nobody', false, true], ['empty', false, false]]; if (process.env.PARTS) for (const o of ['palm', 'wall', 'glass', 'ground', 'car', 'sea', 'sky', 'tower', 'small', 'bush', 'metal', 'trim', 'glow']) L.push(['no ' + o, false, true, o]);
  if (process.env.PARTS) L.push(['no ao', false, true, '', 'noao'], ['no bloom', false, true, '', 'nobloom'], ['flat', false, true, '', 'flat']);
  for (let r = 0; r < R; r++) for (const [n, p, s, o, fx] of L) {
    await b.ev(`__v(${p},${s},${JSON.stringify(o || '')},${JSON.stringify(fx || '')})`); const t = Date.now(); await b.sleep(process.env.PARTS ? 1500 : 3000); const f = (await b.ev('__n')) / ((Date.now() - t) / 1000);
    console.log(n.padEnd(9), 'fps', f.toFixed(1), await b.ev('JSON.stringify(NY.W.times())'), await b.ev('NYINFO().drawCalls+" calls "+NYINFO().triangles+" tris "+NYINFO().size+" cpu "+NYINFO().cpuMs'));
  }
  console.log('errors', b.errors);
} finally { await b.close(); }
