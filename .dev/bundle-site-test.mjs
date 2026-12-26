// Serves .dev/tmp/artifact-site under claude.ai's kind of rules and tries it. QUEST_GPU=1 .dev/with-chrome.sh node .dev/bundle-site-test.mjs [town | boss | shooter] [bundle=DIR] [out=DIR]
//   nothing: the title, the level, the pages, the seasons, a phone. town: THE USUAL TOWN on the title, then, on a fresh page, on into the Vice-Chancellor's fight. boss: only that
//   shooter: each of its three looks comes up in the bundle, with its files, and one that is picked at random
// The bundle has no query string: its head writes window.__qs, and to get to the fight this test adds &nystage=town&endgame=1&god=1 to what is written there. Exit 1 if one of the "ok" lines fails
import http from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { launch } from './cdp-lib.mjs';
import { resolve } from 'node:path'; const A = Object.fromEntries(process.argv.slice(2).filter(a => a.includes('=')).map(a => a.split('='))), mode = process.argv.slice(2).find(a => !a.includes('=')) || '';
const D = A.bundle ? resolve(A.bundle) + '/' : new URL('./tmp/artifact-site/', import.meta.url).pathname, O = A.out ? resolve(A.out) + '/' : new URL('./tmp/artifact-test/', import.meta.url).pathname, PORT = 4391; mkdirSync(O, { recursive: true });
let bad = 0; const ok = (n, v, d = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, d); return v; };
const CSP = "sandbox allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock; default-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src blob:";
const T = { html: 'text/html', js: 'application/javascript', css: 'text/css', jpg: 'image/jpeg', webp: 'image/webp' }, miss = [];
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = D + p.slice(1); if (p.includes('..') || !existsSync(f) || !statSync(f).isFile()) { if (p !== '/favicon.ico') miss.push(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[p.split('.').pop()] || 'text/plain', 'Content-Security-Policy': CSP }); r.end(readFileSync(f)); }).listen(PORT, '127.0.0.1');
const b = await launch({ port: 9831, profile: 'artifact', width: 1280, height: 900 }), U = `http://127.0.0.1:${PORT}/`; await b.send('Storage.clearDataForOrigin', { origin: U.slice(0, -1), storageTypes: 'local_storage' });
const files = () => b.ev(`performance.getEntriesByType('resource').filter(function(r){return /newyear/.test(r.name)}).map(function(r){return r.name.split('/').pop()+':'+r.responseStatus}).join(' ')`), usual = () => b.ev(`(function(){var x=[].slice.call(document.querySelectorAll('.ny-title button')).filter(function(e){return /USUAL TOWN/i.test(e.textContent)})[0];if(!x)return 'none';x.click();return x.textContent})()`);
const st = () => b.ev(`JSON.stringify({season:window.__season,qs:window.__qs,page:(document.querySelector('[data-page]:not([hidden])')||{}).dataset.page,ny:!!document.querySelector('.ny-title'),level:!!document.querySelector('.ny-level'),started:document.querySelector('.q-start').hidden,y:Math.round(scrollY),overflow:document.documentElement.scrollWidth-innerWidth})`);
try {
  if (mode === 'town') { // THE USUAL TOWN on the title: the dressed town, its fireworks, and the parts that came up
    await b.goto(U, 2500); await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(800);
    const t = Date.now(); console.log('button', await usual());
    ok('in the town', await b.waitFor(`!document.querySelector('.ny-title')&&document.querySelector('.q-start').hidden`, 30000, 100), Date.now() - t + ' ms ' + await st());
    { const f = await files(); ok('every part of the town came', ['picture', 'dress', 'night', 'fireworks', 'shirts', 'townsounds'].every(n => f.includes(n + '.js:200')), f); }
    for (let i = 0; i < 6; i++) { await b.sleep(i ? 2500 : 1500); await b.shot(O + 'town-' + i + '.png'); }
    await b.keyDown('KeyW'); await b.sleep(2500); await b.keyUp('KeyW'); await b.shot(O + 'town-walk.png');
  }
  if (mode === 'town' || mode === 'boss') { // his fight: the card, the first part, a shot, the music
    const id = (await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){var v;Object.defineProperty(window,'__qs',{configurable:true,get:function(){return v},set:function(x){v=typeof x==='string'?x+'&nystage=town&endgame=1&god=1':x}})})()` })).identifier;
    await b.goto(U + '?b', 2500); await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); console.log('query', await b.ev('window.__qs')); await b.startGame();
    ok('his card is up', await b.waitFor(`!!document.querySelector('#quest .nyb-card')`, 45000, 50), await b.ev(`(document.querySelector('.nyb-tab h4')||{}).textContent||''`)); const f = await files(); ok('night, boss and bosstune were fetched', ['night', 'boss', 'bosstune'].every(n => f.includes(n + '.js:200')), f); await b.sleep(5500); await b.shot(O + 'boss-card.png');
    await b.tap('KeyF'); ok('the fight is on', await b.waitFor(`!!document.querySelector('#quest .nyb-hp.is-on')&&!document.querySelector('#quest .nyb.is-wide')`, 20000, 50), await b.ev(`document.querySelector('.nyb-hp').innerText.replace(/\\s+/g,' ')`)); await b.sleep(2500); await b.keyDown('KeyF'); await b.sleep(1500); await b.shot(O + 'boss-fight.png'); await b.sleep(5000); await b.shot(O + 'boss-fight-2.png'); await b.keyUp('KeyF');
    const m = await b.ev(`JSON.stringify([window.Riff&&Riff.playing,window.Riff&&Riff.style,window.Riff&&Riff.nybossBeat&&Riff.nybossBeat()])`); ok('to his own music', /nyboss/.test(m), m); await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id }); ok('nothing missing, no errors', !miss.length && !b.errors.length, miss.join(' ')); throw 0;
  }
  if (mode === 'shooter') {
    const seen = () => b.ev(`JSON.stringify({look:(document.querySelector('.qs-ov')||{getAttribute:function(){return 'no shooter'}}).getAttribute('data-skin')||'0',files:performance.getEntriesByType('resource').filter(function(r){return /shmup32/.test(r.name)}).map(function(r){return r.name.replace(/^.*assets\\//,'').replace(/\\?.*/,'')+':'+r.responseStatus})})`).then(JSON.parse);
    for (const k of ['0', 'a', 'b', '']) {
      const id = (await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){var v;Object.defineProperty(window,'__qs',{configurable:true,get:function(){return v},set:function(x){v=typeof x==='string'?x+'&shmup=1&shmupgod=1${k && '&shmup32slow=1&shmup32=' + k}':x}})})()` })).identifier, n = miss.length + b.errors.length;
      await b.goto(U + '?s' + k, 2500); await b.startGame(); await b.waitFor(`!!document.querySelector('.qs-ov')`, 15000, 50); if (k !== '0') await b.waitFor(`!!document.querySelector('.qs-ov[data-skin]')`, 4500, 50); await b.sleep(6000);
      const s = await seen(), own = s.files.length > 1 && s.files.every(f => new RegExp('shmup32' + (s.look === '0' ? '[ab]' : s.look + '\\.js|shmup32/' + s.look + '/')).test(f) && /:200$/.test(f)); await b.shot(O + 'shooter-' + (k || 'picked') + '.png');
      ok(k ? 'look ' + k + ' is on' : 'and one is picked', (k ? s.look === k : /^[0ab]$/.test(s.look)) && (s.look === '0' ? !s.files.length : own), s.look + ': ' + (s.files.join(' ') || 'nothing fetched') + (k ? '' : '; remembered ' + await b.ev(`localStorage.getItem('quest.shmup.looks')`))); ok('  nothing missing, no errors', miss.length + b.errors.length === n);
      await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
    }
    throw 0;
  }
  await b.goto(U, 2500); console.log('first', await st()); await b.shot(O + '1-first.png');
  await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(1200); await b.shot(O + '2-title.png');
  await b.tap('Enter'); let t = Date.now(); const up = await b.waitFor(`!!document.querySelector('.quest.is-ny')`, 45000, 200); ok('level opened', up, Date.now() - t + ' ms ' + await st()); await b.sleep(7000); await b.shot(O + '3-level.png');
  await b.tap('Escape'); await b.sleep(2500); console.log('after Esc', await st()); await b.shot(O + '4-town.png');
  for (const p of ['research', 'publications', 'code']) { await b.ev(`window.scrollTo(0,0);document.querySelector('.site-nav a[href="#${p}"]').click();1`); await b.sleep(900); console.log(p, await st(), await b.ev(`document.querySelector('.site-nav .is-active').textContent`)); await b.shot(O + '5-' + p + '.png'); }
  await b.ev(`location.hash='publications';1`); await b.sleep(400); console.log('filter', await b.ev(`(function(){var bs=document.querySelectorAll('.filters button'),n=function(){return [].slice.call(document.querySelectorAll('[data-page=publications] .pub')).filter(function(p){return !p.hidden}).length},a=n();bs[1].click();return a+' -> '+n()+'; home list '+document.querySelectorAll('[data-page=home] .pub:not([hidden])').length})()`));
  await b.ev(`document.querySelector('.site-nav a[href="#home"]').click();1`); await b.sleep(600); console.log('home', await st());
  for (const s of ['christmas', 'halloween', 'ordinary']) { await b.ev(`document.querySelector('[data-season=${s}]').click();1`); await b.sleep(4500); console.log(s, await st()); await b.ev(`document.getElementById('quest').scrollIntoView({block:'center',behavior:'instant'});1`); await b.sleep(400); await b.shot(O + '6-' + s + '.png'); }
  await b.goto(U + '#new-years-day', 1500); console.log('by link', await st());
  await b.mobile(390, 800); await b.goto(U + '?m#christmas', 2500); console.log('phone', await st()); await b.shot(O + '7-phone.png'); ok('nothing missing, no errors', !miss.length && !b.errors.length);
} catch (e) { if (e !== 0) { bad++; console.log('ERR', e.stack); } } finally { console.log('missing', miss, 'errors', JSON.stringify(b.errors.slice(0, 12))); await b.close(); srv.close(); } console.log(bad ? bad + ' FAILED' : 'all ok'); process.exitCode = bad ? 1 : 0;
