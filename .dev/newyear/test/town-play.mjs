// The dressed town, played with keys from the browser's own input queue.
// QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/town-play.mjs MODE [OUTDIR] [extra query, e.g. nyparts=shirts] [dpr]
// MODE walk: walks, talks at a door and to a townsman, rebuts, is caught, jumps, and takes the clothes off again | car: the Chief drives and runs a reviewer over
//      hats: an earned hat keeps the author's own clothes, and the Snake skin | lost: people.js missing | build: how long each step holds the page, and a picture at quality 0 | end: ?endgame=1 | loop2: MASTER QUEST | time: frame times, each with an empty control beside it
// Each check prints ok or FAIL. One mode a run: with-chrome.sh allows 170 s.
import { open } from './lib.mjs'; import { mkdirSync } from 'node:fs';
const [mode = 'walk', out = '.dev/tmp/newyear/town/play', extra = '', dpr = '1'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await open({ width: 1280, height: 720 }); let bad = 0;
const ok = (n, v, d = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, d); return v; };
const J = async e => JSON.parse(await b.ev(`JSON.stringify(${e})`)), pic = n => b.clip(`${out}/${mode}-${n}.png`);
const cast = () => J(`(__q.ny._().P.up.shirts?__q.ny._().P.up.shirts.state():[])`), pos = () => J(`[__q.player.position.x,__q.player.position.y,__q.player.position.z]`);
const quiet = () => b.ev(`__q.B.forEach(function(b){b.cool=60;b.flee=0;b.chase=false});1`);        // nobody interrupts
const dialog = () => b.ev(`!!document.querySelector('#quest .q-dialog')&&!document.querySelector('#quest .q-dialog').hidden`);
const shut = async () => { for (let i = 0; i < 6 && await dialog(); i++) { await b.tap('KeyF', 50); await b.sleep(250); } return !(await dialog()); };
async function enter(q, start = true) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: +dpr, mobile: false });
  await b.page('newyear=1&nystage=town&' + q + (extra ? '&' + extra : '')); const up = await b.waitFor('__q.ny&&__q.ny._().P.ready', 60000, 100);
  ok('parts', up, await b.ev(`Object.keys(__q.ny._().P.up).join(' ')+' '+JSON.stringify(__q.ny._().P.why)`)); if (start) { await b.startGame(); await b.sleep(400); }
}
try {
  if (mode === 'walk') {
    await enter(''); await quiet(); let c = await cast(); ok('dressed: hero, 2 townspeople, 6 reviewers', c.length === 9 && c.filter(a => a.kind === 'reviewer').length === 6, c.map(a => a.name).join(', '));
    await b.ev(`__q.api.teleport(-12,11);__q.yaw=-1.57;__q.pitch=.2;__q.dist=7;1`); await b.sleep(300); let p = await pos(); await b.keyDown('KeyW'); await b.sleep(900); await pic('running'); c = await cast(); await b.keyUp('KeyW'); let q = await pos();
    ok('W walks', Math.hypot(q[0] - p[0], q[2] - p[2]) > 3, (q[0] - p[0]).toFixed(1) + ', ' + (q[2] - p[2]).toFixed(1)); ok('his legs know it', c[c.length - 1].kind === 'hero' && c[c.length - 1].v > 3, c[c.length - 1].v.toFixed(1));
    await b.sleep(400); await b.keyDown('Space'); await b.sleep(170); p = await pos(); c = await cast(); await pic('jumping'); await b.keyUp('Space'); await b.sleep(900); q = await pos(); ok('Space jumps', p[1] > .5 && q[1] < .1, p[1].toFixed(2)); ok('  arms up', c[c.length - 1].act === 'jump');
    await quiet(); await b.ev(`(function(){var d=__q.P[0].door;__q.api.teleport(d.x,d.z);})();1`); await b.sleep(400); await b.tap('KeyF'); await b.sleep(400); ok('F at a door talks', await dialog(), await b.ev(`document.querySelector('#quest .q-dialog').textContent.slice(0,60)`)); await pic('door'); ok('and closes', await shut());
    await quiet(); await b.ev(`(function(){var n=__q.N[1];__q.api.teleport(n.x+1.5,n.z+1.5);__q.yaw=.4;__q.pitch=.12;__q.dist=5;})();1`); await b.sleep(900); await pic('finance'); await b.tap('KeyF'); await b.sleep(300); ok('F at Research Finance', await dialog()); await shut();
    await quiet(); await b.ev(`(function(){__q.api.teleport(-12,11);__q.yaw=1.2;__q.pitch=.15;__q.dist=7;var b=__q.B[1];b.mesh.position.set(-14.4,0,11);b.cool=60;b.flee=0;})();1`); await b.sleep(250); await b.tap('KeyF', 40); await b.sleep(120); c = await cast(); await pic('rebut');
    ok('F rebuts', await b.ev(`__q.B[1].flee>5`)); ok('  and he flinches', c.find(a => a.kind === 'reviewer' && a.i === 1).act === 'flinch'); await b.sleep(900); await pic('fleeing'); await shut();
    await b.ev(`(function(){var b=__q.B[0],p=__q.player.position;b.cool=0;b.flee=0;b.mesh.position.set(p.x+5,0,p.z);})();1`); const caught = await b.waitFor(`__q.B[0].cool>3`, 15000, 60); c = await cast(); ok('he chases and catches', caught); await b.sleep(150); await pic('caught'); await shut();
    await b.ev(`__q.ny._().P.up.shirts.off();1`); await b.sleep(300); ok('off() gives them their old clothes back', await b.ev(`__q.B.every(function(b){return b.mesh.children[0].visible&&!b.mesh.children.some(function(k){return k.userData.nyPerson||k.name==='the emeritus'})})&&__q.player.children[0].visible`)); await pic('off');
  }
  if (mode === 'hats') { await enter('clears=3'); await quiet(); const c = await cast(); ok('a man with hats keeps his own clothes', !c.some(a => a.kind === 'hero') && c.length === 8 && await b.ev(`__q.player.children[0].visible`)); await b.ev(`__q.api.teleport(-12,11);__q.yaw=.4;__q.dist=6;1`); await b.sleep(700); await pic('three'); }
  if (mode === 'hats') { await enter('clears=10&mgsintro=0'); await b.sleep(1500); const c = await cast(); ok('Snake keeps his suit', !c.some(a => a.kind === 'hero') && c.length === 8); await pic('snake'); }
  if (mode === 'lost') { b.mode.people = '404'; await enter(''); ok('without people.js the part is off and the usual people are there', await b.ev(`!__q.ny._().P.up.shirts&&!!__q.ny._().P.why.shirts&&__q.B.every(function(b){return b.mesh.children[0].visible})&&__q.player.children[0].visible`)); await b.ev(`__q.api.teleport(0,7);1`); await b.sleep(400); await pic('usual'); }
  if (mode === 'build') {
    b.patch['assets/js/newyear/shirts.js'] = s => s + `;(function(){var N=window.NYShirts;window.STEP=[];window.NYShirts=function(T,c){var s=N(T,c);s.steps=s.steps.map(function(f,i){return function(){var t=performance.now(),r=f();STEP.push([i,Math.round(performance.now()-t),r&&r.then?'promise':'']);return r&&r.then?r.then(function(v){STEP[STEP.length-1].push(Math.round(performance.now()-t));return v}):r}});return s}})()`;
    await enter('', false); await b.startGame(); await quiet(); await b.ev(`__q.ny._().P.up.shirts.quality(0);(function(){__q.api.teleport(-12,11);__q.yaw=1.2;__q.pitch=.15;__q.dist=7;__q.B[1].mesh.position.set(-14.4,0,11);__q.B[3].mesh.position.set(-15,0,13)})();1`); await b.sleep(400); await pic('quality-0'); console.log('step, ms it holds the page, ms until its promise is kept:', JSON.stringify(await J('STEP'))); }
  if (mode === 'car') {
    await enter('clears=20'); await quiet(); ok('the Chief has his Warthog', await b.ev(`!!__q.W`)); const c = await cast(); ok('and his own armour', !c.some(a => a.kind === 'hero'));
    await b.ev(`(function(){var w=__q.W.pos;__q.api.teleport(w.x+2.6,w.z);})();1`); await b.sleep(400); await b.tap('KeyE'); await b.sleep(900); let p = await J(`[__q.W.pos.x,__q.W.pos.z]`); ok('E gets in', await b.ev(`Math.hypot(__q.player.position.x-__q.W.pos.x,__q.player.position.z-__q.W.pos.z)<1.6`)); await pic('seated');
    await b.keyDown('KeyW'); await b.sleep(1300); let q = await J(`[__q.W.pos.x,__q.W.pos.z]`); ok('W drives', Math.hypot(q[0] - p[0], q[1] - p[1]) > 3, Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(1));
    await b.ev(`(function(){var w=__q.W,b=__q.B[2],dx=w.pos.x-${p[0]},dz=w.pos.z-${p[1]},l=Math.hypot(dx,dz)||1;b.mesh.position.set(w.pos.x+dx/l*4,0,w.pos.z+dz/l*4);b.cool=60;b.flee=0;window.__K=b;})();1`); const hit = await b.waitFor(`__K.ko>0`, 6000, 30); await b.sleep(260); await pic('launched'); await b.keyUp('KeyW'); ok('and over a reviewer', hit);
    await b.keyDown('Space'); await b.sleep(1300); await b.keyUp('Space'); ok('  who lies flat', await b.ev(`Math.abs(Math.abs(__K.mesh.rotation.x)-Math.PI/2)<.05`)); await b.ev(`(function(){var o=__K.mesh.position;__q.yaw=Math.atan2(__q.W.pos.x-o.x,__q.W.pos.z-o.z);__q.pitch=.4;})();1`); await b.sleep(300); await pic('flat');
    await b.waitFor(`!(__K.ko>0)`, 9000, 100); await b.sleep(400); ok('  and gets up', await b.ev(`Math.abs(__K.mesh.rotation.x)<.01&&__K.mesh.visible`)); await b.tap('KeyE'); await b.sleep(500); ok('E gets out', await b.ev(`Math.hypot(__q.player.position.x-__q.W.pos.x,__q.player.position.z-__q.W.pos.z)>1.6`)); await pic('on-foot');
  }
  if (mode === 'end') {
    await enter('endgame=1&skipintro=1&god=1&maxhits=99'); await b.sleep(4000); await b.waitFor(`__q.endgame&&__q.boss&&!__q.boss.cinematic&&!__q.player.visible`, 30000, 200); ok('first person, the man himself out of the way', await b.ev(`__q.endgame&&!__q.player.visible`)); await pic('fight'); let p = await pos(); await b.keyDown('KeyD'); await b.sleep(900); await b.keyUp('KeyD'); let q = await pos();
    ok('D strafes', Math.hypot(q[0] - p[0], q[2] - p[2]) > 1.5); await b.tap('KeyF'); await b.sleep(200); await pic('fire');
  }
  if (mode === 'loop2') {
    await enter('loop=2'); await quiet(); const c = await cast(); ok('nine reviewers, all different', new Set(c.filter(a => a.kind === 'reviewer').map(a => a.name)).size === 9, c.length); await b.ev(`__q.api.teleport(12,11);__q.yaw=2.6;__q.pitch=.15;__q.dist=6;1`); await b.sleep(700); await pic('cap');
    await b.ev(`__q.yaw=.4;__q.B.forEach(function(b,i){b.cool=60;b.mesh.position.set(8+(i%5)*1.9,0,7-(i/5|0)*2);});1`); await b.sleep(250); await pic('nine'); let p = await pos(); await b.keyDown('KeyS'); await b.sleep(700); await b.keyUp('KeyS'); let q = await pos(); ok('S walks', Math.hypot(q[0] - p[0], q[2] - p[2]) > 2);
  }
  if (mode === 'time') {                                           // the page's own loop, in turns: everything / the usual people in the same picture / nothing drawn. Trust it only where the empty one is near 60
    await enter(''); console.log(await b.ev(`(function(){var gl=__q.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(x.UNMASKED_RENDERER_WEBGL)+' canvas '+gl.canvas.width+'x'+gl.canvas.height})()`));
    await b.ev(`(function(){var ny=__q.ny,d=ny.draw,r=__q.renderer,rr=r.render;window.MODE='full';window.T=[];
      ny.draw=function(s,c){if(MODE==='empty')return true;return d(s,c)};
      window.SWAP=function(old){__q.B.map(function(b){return b.mesh}).concat(__q.N.map(function(n){return n.mesh}),[__q.player]).forEach(function(m){var g=m.children.filter(function(k){return k.isGroup&&k.children.some(function(q){return q.userData.nyPerson})})[0];if(!g)return;g.visible=!old;var n=m.children.indexOf(m.userData.rl);m.children.forEach(function(k,i){if(k.isMesh&&i<=n)k.visible=!!old})})};
      var last=performance.now();(function f(){requestAnimationFrame(f);var n=performance.now();T.push(n-last);last=n;
        if(window.CROWD){var p=__q.player.position;__q.B.forEach(function(b,i){b.cool=60;b.flee=0;b.mesh.position.set(p.x-5+i*2,0,p.z-3.2)})}})();})();1`);
    const run = async m => { await b.ev(`MODE='${m === 'empty' ? 'empty' : 'full'}';SWAP(${m === 'usual people'});1`); await b.sleep(500); await b.ev('T.length=0;1'); await b.sleep(3000); const [md, p95, n, calls] = await J(`(function(){var a=T.slice().sort(function(x,y){return x-y}),s=a.reduce(function(x,y){return x+y},0);return [s/a.length,a[Math.floor(a.length*.95)],a.length,__q.renderer.info.render.calls]})()`); return `${m}: ${(1000 / md).toFixed(1)} fps (p95 ${p95.toFixed(1)} ms)`; };
    for (const [n, x, z, y, crowd] of [['square', 0, 7, 0, 0], ['east road', 30, 10, 1.5708, 0], ['all six in his face', -12, 11, 0, 1]]) {
      await b.ev(`window.CROWD=${crowd};__q.dread(0);__q.B.forEach(function(b){b.cool=60});__q.api.teleport(${x},${z});__q.yaw=${y};__q.pitch=.25;__q.dist=${crowd ? 8 : 14};1`); const r = []; for (const m of ['empty', 'full', 'usual people', 'full', 'empty']) r.push(await run(m)); console.log(n, '|', r.join(' | ')); if (crowd) { await b.ev(`MODE='full';SWAP(false);1`); await b.sleep(300); await pic('crowd'); }
    }
    // and what one frame costs: move and draw, then a one-pixel read makes the page wait for the card
    await b.ev(`window.CROWD=1;window.COST=function(n){var gl=__q.renderer.getContext(),px=new Uint8Array(4),a=[],i,t;for(i=0;i<n;i++){t=performance.now();if(!__q.ny.draw(__q.scene,__q.camera))__q.renderer.render(__q.scene,__q.camera);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t)}a.sort(function(x,y){return x-y});return a[n>>1].toFixed(1)};1`); await b.sleep(400);
    const c = []; for (const m of ['empty', 'full', 'usual people', 'full', 'usual people']) { await b.ev(`MODE='${m === 'empty' ? 'empty' : 'full'}';SWAP(${m === 'usual people'});COST(6);1`); c.push(m + ' ' + await b.ev('COST(40)') + ' ms, ' + await b.ev('__q.renderer.info.render.calls') + ' calls'); } console.log('one frame with all six in his face |', c.join(' | '));
  }
  ok('no page errors', !b.real().length, JSON.stringify(b.real().slice(0, 4)));
} catch (e) { bad++; console.log('ERR', e.stack, b.errors.slice(0, 3)); } finally { await b.done(); }
console.log(bad ? bad + ' FAILED' : 'all good'); process.exitCode = bad ? 1 : 0;
