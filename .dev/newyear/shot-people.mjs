// node shot-people.mjs [--size WxH] "<query>" out.png ["<query>" out.png ...]   as shot.mjs, for test-people.html; several shots in one Chrome.
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
let a = process.argv.slice(2), w = 1280, h = 720; if (a[0] === '--size') { [w, h] = a[1].split('x').map(Number); a = a.slice(2); }
const b = await launch({ port: 9792, profile: 'newyear', width: w, height: h });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < a.length; i += 2) {
    await b.goto('file://' + new URL('./test-people.html', import.meta.url).pathname + '?' + a[i], 300);
    const ready = await b.waitFor('!!window.NYREADY', 45000, 200);
    await b.ev('window.__n=0;(function f(){__n++;requestAnimationFrame(f)})();1'); const t = Date.now(); await b.sleep(1500);
    console.log(a[i], '| ready', ready, 'fps', ((await b.ev('__n')) / ((Date.now() - t) / 1000)).toFixed(1), 'info', await b.ev('JSON.stringify(window.NYINFO?window.NYINFO():{})'));
    await b.shot(a[i + 1]); if (b.errors.length) console.log('errors', b.errors.splice(0));
  }
} finally { await b.close(); }
