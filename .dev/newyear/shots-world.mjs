// node shots-world.mjs <query> name=cam|"p;t;fov" ...   one page load, many cameras -> shots/<name>.png; then ms per frame, full and empty. Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const [q, ...L] = process.argv.slice(2), b = await launch({ port: 9791, profile: 'newyear-world', width: 1280, height: 720 });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await b.goto('file://' + new URL('./test-world.html', import.meta.url).pathname + '?' + q, 300);
  console.log('ready', await b.waitFor('!!window.NYREADY', 90000, 200), await b.ev('JSON.stringify(NYINFO())'));
  for (const s of L) { if (s[0] === '@') { await b.goto('file://' + new URL('./test-world.html', import.meta.url).pathname + '?' + s.slice(1), 300); console.log(s, await b.waitFor('!!window.NYREADY', 90000, 200)); continue; } const i = s.indexOf('='), n = s.slice(0, i), c = s.slice(i + 1);
    await b.ev(`(function(){var c=${JSON.stringify(c)},k=W.cams[c],a=c.split(';');if(!k)k={p:a[0].split(',').map(Number),t:a[1].split(',').map(Number),fov:+a[2]};W.camera.fov=k.fov;W.camera.position.set(k.p[0],k.p[1],k.p[2]);W.camera.lookAt(k.t[0],k.t[1],k.t[2]);W.camera.updateProjectionMatrix();})()`); await b.sleep(700); await b.shot('shots/' + n + '.png');
    await b.ev('W.times();W.prof=1;1'); await b.sleep(900); await b.ev('W.prof=0;1'); await b.sleep(150); console.log('gpu', await b.ev('JSON.stringify(W.times())')); console.log(n, await b.ev(`(function(){var g=W.renderer.getContext(),p=new Uint8Array(4),o=[];function T(){W.render();g.readPixels(0,0,1,1,6408,5121,p);var t=performance.now();for(var i=0;i<9;i++){W.render();g.readPixels(0,0,1,1,6408,5121,p);}return ((performance.now()-t)/9).toFixed(1);}o.push('full '+T());W.fx='nomir_nodof_noao_nobloom_noshadow';W.scene.visible=false;o.push('empty '+T());W.scene.visible=true;W.fx='';return o.join(' ms, ')+' ms';})()`)); }
  console.log('errors', b.errors);
} finally { await b.close(); }
