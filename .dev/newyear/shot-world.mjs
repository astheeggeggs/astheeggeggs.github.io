// node shot.mjs <query> <out.png> [width height settleSeconds]   screenshots test-world.html (via file://) on the real GPU and prints errors + fps. Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const [q = '', out, w = '1280', h = '720', settle = '3'] = process.argv.slice(2);
const b = await launch({ port: 9791, profile: "newyear-world", width: +w, height: +h });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
  await b.goto('file://' + new URL('./test-world.html', import.meta.url).pathname + '?' + q, 300);
  const ready = await b.waitFor('!!window.NYREADY', 60000, 200);
  await b.ev('window.__n=0;(function f(){__n++;requestAnimationFrame(f)})();1'); const t = Date.now(); await b.sleep(+settle * 1000);
  console.log('ready', ready, 'fps', ((await b.ev('__n')) / ((Date.now() - t) / 1000)).toFixed(1), 'info', await b.ev('JSON.stringify(window.NYINFO?window.NYINFO():{})'));
  if (out) await b.shot(out); console.log('errors', b.errors);
} finally { await b.close(); }
