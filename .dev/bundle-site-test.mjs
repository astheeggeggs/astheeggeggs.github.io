// Serves .dev/tmp/artifact-site under claude.ai's kind of rules and tries it. .dev/with-chrome.sh node .dev/bundle-site-test.mjs
import http from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { launch } from './cdp-lib.mjs';
const D = new URL('./tmp/artifact-site/', import.meta.url).pathname, O = new URL('./tmp/artifact-test/', import.meta.url).pathname, PORT = 4391;
const CSP = "sandbox allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock; default-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src blob:";
const T = { html: 'text/html', js: 'application/javascript', css: 'text/css', jpg: 'image/jpeg', webp: 'image/webp' }, miss = [];
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = D + p.slice(1); if (p.includes('..') || !existsSync(f) || !statSync(f).isFile()) { miss.push(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[p.split('.').pop()] || 'text/plain', 'Content-Security-Policy': CSP }); r.end(readFileSync(f)); }).listen(PORT, '127.0.0.1');
const b = await launch({ port: 9831, profile: 'artifact', width: 1280, height: 900 }), U = `http://127.0.0.1:${PORT}/`;
const st = () => b.ev(`JSON.stringify({season:window.__season,qs:window.__qs,page:(document.querySelector('[data-page]:not([hidden])')||{}).dataset.page,ny:!!document.querySelector('.ny-title'),level:!!document.querySelector('.ny-level'),started:document.querySelector('.q-start').hidden,y:Math.round(scrollY),overflow:document.documentElement.scrollWidth-innerWidth})`);
try {
  if (process.argv[2] === 'town') { // THE USUAL TOWN on the title: the dressed town, its fireworks, and the parts that came up
    await b.goto(U, 2500); await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(800);
    const t = Date.now(); console.log('button', await b.ev(`(function(){var x=[].slice.call(document.querySelectorAll('.ny-title button')).filter(function(e){return /USUAL TOWN/i.test(e.textContent)})[0];if(!x)return 'none';x.click();return x.textContent})()`));
    console.log('in the town', await b.waitFor(`!document.querySelector('.ny-title')&&document.querySelector('.q-start').hidden`, 30000, 100), Date.now() - t, 'ms', await st());
    console.log('files', await b.ev(`performance.getEntriesByType('resource').filter(function(r){return /newyear/.test(r.name)}).map(function(r){return r.name.split('/').pop()+':'+r.responseStatus}).join(' ')`));
    for (let i = 0; i < 6; i++) { await b.sleep(i ? 2500 : 1500); await b.shot(O + 'town-' + i + '.png'); }
    await b.keyDown('KeyW'); await b.sleep(2500); await b.keyUp('KeyW'); await b.shot(O + 'town-walk.png');
    throw { stack: 'none: the town test ends here' };
  }
  await b.goto(U, 2500); console.log('first', await st()); await b.shot(O + '1-first.png');
  await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(1200); await b.shot(O + '2-title.png');
  await b.tap('Enter'); let t = Date.now(); const ok = await b.waitFor(`!!document.querySelector('.quest.is-ny')`, 45000, 200); console.log('level opened', ok, Date.now() - t, 'ms', await st()); await b.sleep(7000); await b.shot(O + '3-level.png');
  await b.tap('Escape'); await b.sleep(2500); console.log('after Esc', await st()); await b.shot(O + '4-town.png');
  for (const p of ['research', 'publications', 'code']) { await b.ev(`window.scrollTo(0,0);document.querySelector('.site-nav a[href="#${p}"]').click();1`); await b.sleep(900); console.log(p, await st(), await b.ev(`document.querySelector('.site-nav .is-active').textContent`)); await b.shot(O + '5-' + p + '.png'); }
  await b.ev(`location.hash='publications';1`); await b.sleep(400); console.log('filter', await b.ev(`(function(){var bs=document.querySelectorAll('.filters button'),n=function(){return [].slice.call(document.querySelectorAll('[data-page=publications] .pub')).filter(function(p){return !p.hidden}).length},a=n();bs[1].click();return a+' -> '+n()+'; home list '+document.querySelectorAll('[data-page=home] .pub:not([hidden])').length})()`));
  await b.ev(`document.querySelector('.site-nav a[href="#home"]').click();1`); await b.sleep(600); console.log('home', await st());
  for (const s of ['christmas', 'halloween', 'ordinary']) { await b.ev(`document.querySelector('[data-season=${s}]').click();1`); await b.sleep(4500); console.log(s, await st()); await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(400); await b.shot(O + '6-' + s + '.png'); }
  await b.goto(U + '#new-years-day', 1500); console.log('by link', await st());
  await b.mobile(390, 800); await b.goto(U + '?m#christmas', 2500); console.log('phone', await st()); await b.shot(O + '7-phone.png');
} catch (e) { console.log('ERR', e.stack); } finally { console.log('missing', miss, 'errors', JSON.stringify(b.errors.slice(0, 12))); await b.close(); srv.close(); }
