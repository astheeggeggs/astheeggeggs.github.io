import { launch } from './cdp.mjs';
import { readFileSync, existsSync } from 'node:fs'; import { execSync } from 'node:child_process';
export const R = '/Users/dpalmer/Repositories/astheeggeggs.github.io/', OUT = R + '.dev/tmp/newyear/test/', S = OUT;
const GIT = {}; export const old = f => GIT[f] || (GIT[f] = execSync(`git -C ${R} show 52d27f5:${f}`, { maxBuffer: 1e8 }));
// b.mode: { world|people|street|tune|newyear|three|title: 'stub' | 'real' | '404' | 'throw' | 'ctor' | 'hang' | 'late' (12 s) }; b.head: serve commit 52d27f5 instead
export async function open(o = {}) {
  const port = 9811, b = await launch({ port, profile: 'nytest', width: 1280, height: 900, ...o });
  const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(), ws = new WebSocket(l.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 1e6; const send2 = (method, params) => ws.send(JSON.stringify({ id: ++id, method, params }));
  b.mode = {}; b.reqs = []; b.head = false; b.patch = {};
  const reply = (rid, body, type, code = 200) => send2('Fetch.fulfillRequest', { requestId: rid, responseCode: code, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(body).toString('base64') });
  ws.onmessage = async ev => {
    const m = JSON.parse(ev.data); if (m.method !== 'Fetch.requestPaused') return;
    const rid = m.params.requestId, u = new URL(m.params.request.url), p = u.pathname; b.reqs.push(u.host.replace('127.0.0.1:4321', '') + p);
    if (u.host !== '127.0.0.1:4321') { if (/three/.test(p) && m.params.resourceType !== 'Script' && b.mode.three) { if (b.mode.three === 'hang') return; return reply(rid, 'throw new Error("three is broken")', 'application/javascript', b.mode.three === '404' ? 404 : 200); } if (/three/.test(p) && b.mode.threeAll && b.reqs.filter(x => /three/.test(x)).length > 1) return reply(rid, '', 'application/javascript', 404); return send2('Fetch.continueRequest', { requestId: rid }); }
    if (p === '/') { let h = await (await fetch('http://127.0.0.1:4321/')).text(); if (!b.head && !/newyear\.js/.test(h)) h = h.replace('  <script src="/assets/js/quest.js" defer>', '  <script src="/assets/js/newyear.js" defer></script>\n  <script src="/assets/js/quest.js" defer>'); return reply(rid, h, 'text/html'); }
    const f = p.slice(1), n = (p.match(/newyear\/(\w+)\.(js|webp)$/) || p.match(/js\/(newyear)\.js$/) || [])[1], md = n && b.mode[n];
    if (md === '404') return reply(rid, 'no', 'text/plain', 404); if (md === 'hang') return; if (md === 'late') await new Promise(r => setTimeout(r, 12000)); if (md === 'throw') return reply(rid, 'throw new Error("' + n + ' is broken")', 'application/javascript');
    if (md === 'ctor') return reply(rid, `window.${{ world: 'NYWorld', people: 'NYPeople', street: 'NYStreet', newyear: 'QuestNewYear' }[n]} = function () { throw new Error("${n} constructor") }`, 'application/javascript');
    if (md === 'stub') return reply(rid, readFileSync(R + '.dev/newyear/test/stub/' + n + '.js'), 'application/javascript');
    if (!/^assets\//.test(f)) return send2('Fetch.continueRequest', { requestId: rid });
    let s; try { s = b.head ? old(f) : readFileSync(R + f); } catch (e) { return reply(rid, 'no', 'text/plain', 404); }
    if (/quest\.js$/.test(f)) s = Buffer.from(String(s).replace('  try { shmup = window.QuestShmup ?', "  window.__q = { scene: scene, camera: camera, renderer: renderer, player: player, pstate: pstate, api: api, B: BADDIES, N: NPCS, P: PLACES, col: colliders, routes: SN_ROUTES, get ny() { return typeof ny === 'undefined' ? null : ny; }, get boss() { return boss; }, get intro() { return intro; }, get fest() { return fest; }, get hween() { return hween; }, get shmup() { return shmup; }, get cave() { return cave; }, set yaw(v) { camYaw = v; }, get yaw() { return camYaw; }, set pitch(v) { camPitch = v; }, set dist(v) { camDist = v; }, get endgame() { return endgame; }, get running() { return running; }, dread: function (v) { if (v !== undefined) dread = v; return dread; }, get W() { return W; }, end: function () { startEndgame(); }, collide: collide, nav: function () { navBuild(); return Array.from(navCell).reduce(function (a, v) { return a + (v ? 1 : 0); }, 0); } };\n  try { shmup = window.QuestShmup ?"));
    if (/js\/newyear\.js$/.test(f)) s = Buffer.from(String(s).replace('function say(text, k) {', 'function say(text, k) { (window.__say = window.__say || []).push([Math.round(performance.now()), text]);'));
    if (b.patch[f]) s = Buffer.from(b.patch[f](String(s)));
    reply(rid, s, /webp$/.test(f) ? 'image/webp' : /css$/.test(f) ? 'text/css' : /jpg$/.test(f) ? 'image/jpeg' : 'application/javascript');
  };
  send2('Fetch.enable', { patterns: [{ urlPattern: 'http://127.0.0.1:4321/*', requestStage: 'Request' }, { urlPattern: '*three.min.js*', requestStage: 'Request' }] });
  await b.send('Storage.clearDataForOrigin', { origin: 'http://127.0.0.1:4321', storageTypes: 'local_storage' });      // facts and season left by the last run
  await b.send('Network.enable'); await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  let ds = null;
  b.date = async s => { if (ds) await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: ds }); ds = null; if (s) ds = (await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){var O=Date,d=new O(${s}).getTime()-O.now();function D(a,b,c,e,f,g,h){if(!(this instanceof D))return O();var n=arguments.length;return n===0?new O(O.now()+d):n===1?new O(a):new O(a,b,c||1,e||0,f||0,g||0,h||0);}D.prototype=O.prototype;D.now=function(){return O.now()+d;};D.UTC=O.UTC;D.parse=O.parse;window.Date=D;})()` })).identifier; };
  b.page = async (q, wait = 20000) => { b.reqs.length = 0; b.errors.length = 0; b.logs.length = 0; await b.goto('http://127.0.0.1:4321/?' + q + '&r=' + Math.floor(performance.now()), 100); const ok = await b.waitFor("document.readyState==='complete' && !!window.__q", wait, 100); await b.ev(`document.documentElement.style.scrollBehavior='auto';document.getElementById('quest').scrollIntoView({block:'start'});1`); return ok; };
  b.real = () => b.errors.filter(e => !/404|Failed to load/.test(e));
  b.clip = async (path, sel = '#quest') => { const r = JSON.parse(await b.ev(`(function(){var r=document.querySelector('${sel}').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1})})()`)); const s = await b.send('Page.captureScreenshot', { format: 'png', clip: r }); (await import('node:fs')).writeFileSync(path, Buffer.from(s.data, 'base64')); };
  b.done = async () => { try { ws.close(); } catch (e) {} await b.close(); };
  return b;
}
