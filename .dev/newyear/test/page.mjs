// keys while the game is scrolled out of sight, Enter on a link, Esc from below, the sound of a hidden tab; the usual town is the control
import { open, OUT } from './lib.mjs'; import { writeFileSync, readFileSync } from 'node:fs';
const t0 = Date.now(), log = (...a) => console.log(((Date.now()-t0)/1000).toFixed(1), ...a);
const b = await open({ width: 1280, height: 800 }), D = OUT;
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){window.__acs=[];var O=window.AudioContext;window.AudioContext=function(){var a=new O();var an=a.createAnalyser();an.fftSize=8192;a.__an=an;__acs.push(a);return a;};window.AudioContext.prototype=O.prototype;var c=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d){var r=c.apply(this,arguments);if(d&&d===this.context.destination&&this.context.__an&&this!==this.context.__an)c.call(this,this.context.__an);return r;};window.__rms=function(){return __acs.map(function(a){var f=new Float32Array(8192);a.__an.getFloatTimeDomainData(f);var s=0;f.forEach(function(v){s+=v*v});return a.state+' t'+a.currentTime.toFixed(2)+' rms '+Math.sqrt(s/8192).toFixed(4)}).join(' | ')};})()` });
const keyProbe = async tag => {   // page behaviour for keys while the game is scrolled out of sight
  await b.ev(`window.scrollTo(0, document.documentElement.scrollHeight); 1`); await b.sleep(500);
  const o = { tag, gameOnScreen: await b.ev(`(function(){var r=document.getElementById('quest').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})()`) };
  await b.ev(`document.activeElement&&document.activeElement.blur();window.__cl=0;(function(){var a=[].slice.call(document.querySelectorAll('a[href]')).filter(function(x){var r=x.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight&&r.width})[0];window.__a=a;a.addEventListener('click',function(e){__cl++;e.preventDefault()});})();1`);
  for (const k of ['ArrowUp','Space']) { await b.ev(`window.scrollTo(0, ${k==='Space'?'document.documentElement.scrollHeight-innerHeight*2.2':'document.documentElement.scrollHeight'});1`); await b.sleep(200);
    const y = await b.ev('scrollY'), vis=await b.ev(`(function(){var r=document.getElementById('quest').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})()`); 
    await b.send('Input.dispatchKeyEvent',{type:'keyDown',code:k,key:k==='Space'?' ':k,windowsVirtualKeyCode:k==='Space'?32:38,text:k==='Space'?' ':undefined}); await b.sleep(80); await b.keyUp(k); await b.sleep(500); o[k] = `scrolled ${(await b.ev('scrollY')) - y} px (game visible ${vis})`; }
  await b.ev(`window.scrollTo(0, document.documentElement.scrollHeight); __a.focus({preventScroll:true}); 1`); await b.sleep(200);
  await b.send('Input.dispatchKeyEvent',{type:'keyDown',code:'Enter',key:'Enter',windowsVirtualKeyCode:13,text:'\r'}); await b.keyUp('Enter'); await b.sleep(200); o.enterOnLink = (await b.ev('__cl')) + ' clicks'; o.link=await b.ev('document.activeElement.textContent.slice(0,30)'); return o; };
try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await b.page('newyear=0&festive=0'); await b.startGame(); await b.sleep(800); log('CONTROL usual town running', await b.ev('__q.running')); log(JSON.stringify(await keyProbe('usual town')));
  await b.page('newyear=1&nystage=c'); const ok = await b.waitFor(`__q.ny.phase==='play'`, 40000, 100); log('play', ok);

  await b.sleep(600); log(JSON.stringify(await keyProbe('level')));
  await b.ev('window.G=__q.ny._().L.S;1'); log('keys held inside level', await b.ev('JSON.stringify(G.debug.keys())'));
  await b.tap('Escape'); await b.sleep(900); log('Esc with the game scrolled away: phase', await b.ev('__q.ny.phase'), 'game on screen now', await b.ev(`(function(){var r=document.getElementById('quest').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})()`), 'running', await b.ev('__q.running'));
  // hidden tab in the drive
  await b.page('newyear=1&nystage=c'); await b.waitFor(`__q.ny.phase==='play'`, 40000, 100); await b.ev(`window.G=__q.ny._().L.S;1`); await b.sleep(400); await b.ev('document.querySelector("[data-music]").click();1'); await b.ev('(function(){var P=G.debug.P,D=G.debug.D;P.x=D.x;P.z=D.z+2.2;return 1})()'); await b.sleep(300); await b.tap('KeyF'); await b.sleep(400); await b.keyDown('KeyW'); await b.sleep(2500);
  log('driving', await b.ev(`G.debug.mode+' v '+G.debug.D.vF.toFixed(1)+' riff '+Riff.playing+' '+__rms()`));
  // headless Chrome never hides a tab, so the page is told it is hidden
  const hide = v => b.ev(`Object.defineProperty(document,'hidden',{configurable:true,get:function(){return ${v}}});document.dispatchEvent(new Event('visibilitychange'));1`);
  const look = async n => { const a = await b.ev('__acs[0].currentTime'); await b.sleep(1000); log(n, 'sound clock ran', ((await b.ev('__acs[0].currentTime')) - a).toFixed(2), 's in 1 s;', await b.ev(`'W held '+!!G.debug.keys().up+', '+G.debug.mode+' v '+G.debug.D.vF.toFixed(1)`)); };
  await look('in front:'); await hide(true); await look('hidden:'); await hide(false); await look('back:');
  log('errors', JSON.stringify(b.real().slice(0,4)));
} catch (e) { log('ERR', e.stack, b.errors.slice(0,3)); } finally { await b.done(); }
