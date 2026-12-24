// node shots-main.mjs <box|real> <name=cam[+hud][@px,py,pz/tx,ty,tz/fov]> ...   one page load, many cameras of index.html -> shots/<name>.png. Env: W H SETTLE Q (extra query). Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const [people, ...L] = process.argv.slice(2), w = +(process.env.W || 1280), h = +(process.env.H || 720), settle = +(process.env.SETTLE || 2.5);
const b = await launch({ port: 9791, profile: 'newyear', width: w, height: h });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await b.goto('file://' + new URL('./index.html', import.meta.url).pathname + '?people=' + people + (process.env.Q || ''), 300);
  console.log('ready', await b.waitFor('!!window.NYREADY', 90000, 200)); await b.sleep(1200);
  await b.ev('window.__n=0;(function f(){__n++;requestAnimationFrame(f)})();1');
  for (const a of L) {
    const [name, spec] = a.split('='), [c, o] = spec.split('@'), [cam, hud] = c.split('+');
    await b.ev(`NY.set('${cam}',${hud ? 1 : 0});1`); if (o) { const [p, t, f] = o.split('/'); await b.ev(`NY.frame([${p}],[${t}],${f});1`); }
    await b.ev('__n=0'); const t = Date.now(); await b.sleep(settle * 1000);
    console.log(name, 'fps', ((await b.ev('__n')) / ((Date.now() - t) / 1000)).toFixed(1), await b.ev('JSON.stringify(NYINFO())')); await b.shot('shots/' + name + '.png');
  }
  console.log('errors', b.errors);
} finally { await b.close(); }
