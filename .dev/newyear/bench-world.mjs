// node bench-world.mjs <query> ...   real (rAF) fps with a control: empty scene / full scene / full at scale 0.8, interleaved three times in one session. Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const b = await launch({ port: 9791, profile: 'newyear-world', width: 1280, height: 720 });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (const q of process.argv.slice(2)) {
    await b.goto('file://' + new URL('./test-world.html', import.meta.url).pathname + '?' + q, 300); await b.waitFor('!!window.NYREADY', 90000, 200); await b.sleep(2500);
    for (let r = 0; r < 3; r++) for (const m of ['empty', 'full', 's0.8']) {
      await b.ev(`W.scene.visible=${m !== 'empty'};W.setScale(${m === 's0.8' ? .8 : 1});window.__n=0;if(!window.__r){__r=1;(function f(){__n++;requestAnimationFrame(f)})()}`); await b.sleep(400); await b.ev('W.times();W.prof=1;__n=0'); const t = Date.now(); await b.sleep(2600);
      const n = await b.ev('__n'), f = n / ((Date.now() - t) / 1000); await b.ev('W.prof=0'); await b.sleep(120); console.log(q, m, f.toFixed(1), 'fps', await b.ev(`(function(){var o=W.times();return 'GPU '+(o.main+o.ao+o.bloom+(o.dof||0)+o.grade+(o.mirror+o.shadow)/2).toFixed(1)+' ms'})()`));
    } }
  console.log(b.errors);
} finally { await b.close(); }
