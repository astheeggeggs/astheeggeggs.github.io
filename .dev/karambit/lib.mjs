// The test bench of the karambit: a small server of the working copies (any free port; 4321 and 4322 are left alone), one headless Chrome, and a page stopped at the fight
// whose frames are stepped by hand. Nothing of this is in the site. try.js, if it is there, is loaded after karambit-tricks.js: that is the hook for trying new tricks.
//   import { open } from './lib.mjs'; const b = await open({ width: 1280, height: 900 }); await b.fight('clears=5'); ... await b.done();
import http from 'node:http'; import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'; import path from 'node:path';
import { launch } from '../newyear/test/cdp.mjs';
export const R = '/Users/dpalmer/Repositories/astheeggeggs.github.io/', TMP = R + '.dev/tmp/karambit/'; mkdirSync(TMP, { recursive: true });
const TYPES = { '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.html': 'text/html' };
const HOOK = `  window.__q = { scene: scene, camera: camera, renderer: renderer, player: player, pstate: pstate, weapon: weapon, api: api, get boss() { return boss; }, get knife() { return knife; }, get shmup() { return shmup; }, get endgame() { return endgame; }, get fp() { return fp; }, get blend() { return fpBlend; }, get running() { return running; }, get shots() { return shots.length; }, get hits() { return hits; }, get over() { return over; }, get overT() { return overT; }, get W() { return W; }, get driving() { return driving; }, keys: keys, colliders: colliders,
    get yaw() { return camYaw; }, set yaw(v) { camYaw = v; }, get pitch() { return fpPitch; }, set pitch(v) { fpPitch = v; }, end: function () { startEndgame(); }, launch: function () { launchShmup(); }, car: function () { carKey(); }, reject: function () { hits = MAX_HITS; drawHearts(); rejected(); }, retry: function () { retryBoss(); },
    one: function (dt) { window.__dt = dt; window.__t = (window.__t || 0) + dt; loop(); window.__dt = 0; }, go: function () { loop(); }, draw: function () { if (!(ny && ny.draw(scene, camera))) renderer.render(scene, camera); }, knifeOnly: function (dt) { knifeFrame(dt, false); } };\n`;
export function serve(o) {
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); const send = (b, t, c = 200) => { r.writeHead(c, { 'Content-Type': t, 'Cache-Control': 'no-store' }); r.end(b); };
    try {
      if (p === '/') {                                                    // the page of the last build with the script tags of today's layout
        let h = readFileSync(R + '.dev/tmp/commit-check/site/index.html', 'utf8'); const L = readFileSync(o.layout || R + '_layouts/default.html', 'utf8').match(/<script src="[^"]*three\.min\.js"><\/script>[\s\S]*?quest\.js[^\n]*\n/)[0].replace(/\{\{ '([^']+)' \| relative_url \}\}/g, '$1');
        let S = L.replace(/https:\/\/[^"]*three\.min\.js/, '/__three.js');
        if (o.extra !== false && existsSync(R + '.dev/karambit/try.js')) S = S.replace(/(  <script src="[^"]*karambit\.js")/, `  <script src="/__try.js" defer></script>\n$1`);
        h = h.replace(/<script src="[^"]*three\.min\.js"><\/script>[\s\S]*?quest\.js"[^\n]*\n/, () => S);
        if (o.nofonts !== false) h = h.replace(/<link[^>]*fonts\.g[^>]*>/g, '').replace('</head>', existsSync(TMP + 'ps2p.ttf') ? '<style>@font-face{font-family:"Press Start 2P";src:url(/__font.ttf)}</style></head>' : '</head>');
        return send(h, 'text/html');
      }
      if (p === '/__three.js') return send(readFileSync(R + '.dev/newyear/three.min.js'), TYPES['.js']);
      if (p === '/__font.ttf') return send(readFileSync(TMP + 'ps2p.ttf'), 'font/ttf');
      if (p === '/__try.js') return send(readFileSync(R + '.dev/karambit/try.js'), TYPES['.js']);
      if (!/^\/assets\//.test(p) || p.includes('..')) return send('no', 'text/plain', 404);
      let f = (o.files && o.files[p]) || R + p.slice(1), s = readFileSync(f);
      if (/js\/quest\.js$/.test(p)) {
        s = String(s); const cut = "  try { shmup = window.QuestShmup ?"; if (!s.includes(cut)) throw new Error('hook: quest.js has changed'); let H = HOOK; if (!s.includes('var knife = null')) H = H.replace('get knife() { return knife; }', 'knife: null').replace('knifeFrame(dt, false);', '');
        s = s.replace(cut, () => H + cut);
        // the loop can be held: then only one(dt) moves it, by exactly dt
        s = s.replace('    requestAnimationFrame(loop);\n', '    if (window.__held) { if (!window.__dt) return; } else if (window.__hold) { window.__held = true; return; } else requestAnimationFrame(loop);\n').replace('Math.min(0.05, clock.getDelta())', '(window.__dt || Math.min(0.05, clock.getDelta()))');
        s = s.replace(/clock\.elapsedTime/g, '(window.__held ? window.__t || 0 : clock.elapsedTime)');
        s = Buffer.from(s);
      }
      if (o.patch && o.patch[p]) s = Buffer.from(o.patch[p](String(s)));
      send(s, TYPES[path.extname(p)] || 'application/octet-stream');
    } catch (e) { send(String(e), 'text/plain', 404); }
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res({ port: srv.address().port, close: () => srv.close() })));
}
// o: width, height, extra: false (without try.js), files: {'/assets/js/quest.js': path} (other versions), patch, phone: [w, h]
export async function open(o = {}) {
  const s = await serve(o), b = await launch({ port: 9841, profile: 'karambit', width: o.width || 1280, height: o.height || 900 });
  b.url = `http://127.0.0.1:${s.port}/`; b.opts = o; await b.send('Network.enable'); await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (o.phone) await b.mobile(...o.phone);
  b.page = async (q, seed) => {
    b.errors.length = 0; b.logs.length = 0; await b.send('Storage.clearDataForOrigin', { origin: b.url.slice(0, -1), storageTypes: 'local_storage' });
    if (b.sid) await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: b.sid }); b.sid = null;
    if (seed != null) b.sid = (await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){window.__hold=true;var a=${seed};window.__seed=function(v){a=v;window.__calls=0;};window.__calls=0;window.__kcalls=0;Error.stackTraceLimit=40;var own=1;Math.random=function(){var st=new Error().stack;if(/\\/(karambit|hats|fpsfx)[\\w-]*\\.js/.test(st)){if(/karambit/.test(st))window.__kcalls++;own=(own*16807)%2147483647;return own/2147483647}window.__calls++;a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})()` })).identifier;
    await b.goto(b.url + '?' + q, 100); if (!await b.waitFor("document.readyState==='complete' && !!window.__q", 40000, 100)) throw new Error('the page did not start: ' + b.errors.join(' | '));
    await b.ev(`document.documentElement.style.scrollBehavior='auto';document.getElementById('quest').scrollIntoView({block:'start'});1`);
  };
  // (newyear, festive, halloween are off unless q says otherwise) to the fight, with the loop stopped by the time he stands there. q: 'clears=5', 'clears=5&loop=2' ...
  b.fight = async (q, x = {}) => {
    await b.page('newyear=0 festive=0 halloween=0 endgame=1 skipintro=1 god=1'.split(' ').filter(d => !new RegExp('(^|&)' + d.split('=')[0] + '=').test(q)).concat(q).join('&'), x.seed); await b.startGame();
    if (!await b.waitFor('__q.fp && __q.blend >= 1 && (!__q.knife || __q.knife.info().visible || __q.knife.dead)', x.wait || 60000, 60)) throw new Error('no fight: ' + JSON.stringify(await b.ev('({fp:__q.fp,b:__q.blend,k:__q.knife&&__q.knife.info()})')) + b.errors.join(' | '));
    if (x.hold !== false) await b.hold();
  };
  b.hold = async () => { await b.ev('window.__hold=true'); if (!await b.waitFor('window.__held===true', 5000, 20)) throw new Error('the loop would not stop'); };
  b.run = async () => { await b.ev('window.__hold=false;window.__held=false;window.__dt=0;__q.go();1'); };
  b.key = (code, up = true) => b.ev(`(function(){var e=function(t){return new KeyboardEvent(t,{code:${JSON.stringify(code)},key:${JSON.stringify(code)},bubbles:true,cancelable:true})};window.dispatchEvent(e('keydown'));${up ? "window.dispatchEvent(e('keyup'));" : ''}return 1})()`);
  b.clip = async (file) => { const r = JSON.parse(await b.ev(`(function(){var r=document.querySelector('#quest').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1})})()`)); const q = await b.send('Page.captureScreenshot', { format: 'png', clip: r }); writeFileSync(file, Buffer.from(q.data, 'base64')); return file; };
  b.done = async () => { s.close(); await b.close(); };
  return b;
}
