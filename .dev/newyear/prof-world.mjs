// node prof-world.mjs [query]   GPU ms per frame for world.js with parts switched off in turn (finish-synced), and triangles per mesh. Run through ../with-chrome.sh
process.env.QUEST_GPU = '1';
const { launch } = await import('../cdp-lib.mjs');
const b = await launch({ port: 9791, profile: 'newyear-world', width: 1280, height: 720 });
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await b.goto('file://' + new URL('./test-world.html', import.meta.url).pathname + '?' + (process.argv[2] || 'cam=street'), 300);
  await b.waitFor('!!window.NYREADY', 90000, 200);
  console.log(await b.ev(`(function(){var L=[];W.scene.traverse(function(o){if(o.isMesh){var g=o.geometry,t=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);L.push([o.name||o.material.type,Math.round(t),o.layers.mask]);}});L.sort(function(a,b){return b[1]-a[1]});return L.slice(0,22).join(' | ')+'\\n'+JSON.stringify(NYINFO());})()`));
  const N = (process.argv[3] || ',nopalm,nobush,nocar,nosmall,nometal,nowall,noglass,noground,nosky,nosea,notower,noglow,').split(',');   // GPU timer queries, averaged over real frames
  for (const f of N) { await b.ev(`(function(){W.fx=${JSON.stringify(f)};W.scene.traverse(function(o){if(o.isMesh&&o.name)o.visible=${JSON.stringify(f)}.indexOf('no'+o.name)<0;});W.times();W.prof=1;})()`); await b.sleep(700); await b.ev('W.prof=0'); await b.sleep(120); console.log((f || 'full').padEnd(12), await b.ev('JSON.stringify(W.times())')); }
  console.log(b.errors);
} finally { await b.close(); }
