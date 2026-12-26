// Look at tricks. One trick: a strip of its frames. Many: one picture each, all from one Chrome.
//   QUEST_GPU=1 .dev/with-chrome.sh node .dev/karambit/strip.mjs KeyR                      by key or by id; writes .dev/tmp/karambit/strips/<id>.jpg
//   ... strip.mjs KeyR peel letter            several     ... strip.mjs letters | row | mods | top | pad | flicks | all      a part of the keyboard, or all of it
//   --n 12 frames (default 12)   --cols 4   --w 400 width of a frame in pixels   --full the whole picture, not just the left and middle of it   --from 0.4 --to 0.9 part of the trick, closer
//   Beside each file: how much of the picture hand, knife and props cover, and the crosshair (the contract: about 15 %, about 0.3 s)
//   --q "clears=12&loop=2" another skin or boss     --bfg with the big gun     --phone     --sheet one contact sheet of all (small) besides
import { open, R, TMP } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); if (i < 0) return d; const v = a[i + 1]; a.splice(i, d === true || d === false ? 1 : 2); return d === false ? true : v; };
const n = +opt('n', '12'), cols = +opt('cols', '4'), W = +opt('w', '400'), full = opt('full', false), from = +opt('from', '0'), to = +opt('to', '0'), q = opt('q', 'clears=5'), bfg = opt('bfg', false), phone = opt('phone', false), sheet = opt('sheet', false), yaw = +opt('yaw', '2.6'), dir = opt('out', TMP + 'strips/'); mkdirSync(dir, { recursive: true });
const b = await open({ width: 1280, height: 900, phone: phone ? [390, 844] : null });
try {
  await b.fight(q);
  if (await b.ev('__q.knife.dead')) throw new Error('the knife is away: ' + await b.ev('__q.knife.fault || __q.knife.info().fault'));
  const names = await b.ev('__q.knife.names()'), of = { letters: t => !t.flick && /^Key/.test(t.key[0]), row: t => /^(Digit|Back|Minus|Equal|Tab|Caps|Bracket|Semi|Quote|Comma|Period|Slash|Intl)/.test(t.key[0]), mods: t => /^(Shift|Control|Alt|Meta)/.test(t.key[0]), top: t => /^(F\d|Esc|Ins|Del|Home|End|Page|Print|Scroll|Pause|Context)/.test(t.key[0]), pad: t => /^Num/.test(t.key[0]), flicks: t => t.flick };
  let want = []; for (const x of a) { if (x === 'all') want.push(...names); else if (of[x]) want.push(...names.filter(of[x])); else { const t = names.find(t => t.id === x || t.key.includes(x)); if (!t) { console.log('no such trick: ' + x); continue; } want.push(t); } }
  await b.ev(`(function(){ __q.keys.up=false; window.__small=[]; if(${!!bfg}) __q.api.setWeapon({kind:'bfg'}); for(var i=0;i<150;i++) __q.one(1/60); __q.yaw+=${yaw}; __q.pitch=0.05; __q.one(1/60);
    window.__strip=function(id,n,cols,W,full,from,to,name){
      var K=__q.knife,cv=__q.renderer.domElement,sw=cv.width,sh=cv.height,cx=0,cy=full?0:sh*0.08,cw=full?sw:sw*0.72,ch=full?sh:sh*0.92,H=Math.round(W*ch/cw),rows=Math.ceil(n/cols),c=document.createElement('canvas'),g,i,t=0;
      c.width=cols*W;c.height=rows*H+22;g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);
      for(i=0;i<40;i++)__q.knifeOnly(1/60);
      var CR=cover();K.play(id);var D=K.names().filter(function(x){return x.id===id})[0].dur,end=to||D+0.06,k=0,most=0,big=0,cr=0,crMax=0,sum=0,fr=0;
      for(var f=0;(k<n||t<end)&&f<900;f++){__q.knifeOnly(1/60);t+=1/60;if(f%2===0){var v=cover();sum+=v[0];fr++;most=Math.max(most,v[0]);if(v[0]>15)big+=1/30;if(v[1]){cr+=1/30;crMax=Math.max(crMax,cr)}else cr=0;}if(k<n&&t>=from+(end-from)*(k+0.5)/n){__q.draw();var x=k%cols*W,y=Math.floor(k/cols)*H+22;g.drawImage(cv,cx,cy,cw,ch,x,y,W,H);g.fillStyle='#fff';g.font='11px monospace';g.fillText(t.toFixed(2),x+5,y+13);g.strokeStyle='#000';g.strokeRect(x,y,W,H);k++;}}
      g.fillStyle='#fde725';g.font='bold 14px monospace';g.fillText(name,6,16);
      var s=document.createElement('canvas'),z=Math.min(1,640/c.width);s.width=c.width*z;s.height=c.height*z;s.getContext('2d').drawImage(c,0,0,s.width,s.height);window.__small.push(s);
      for(i=0;i<20;i++)__q.knifeOnly(1/60);return [c.toDataURL('image/jpeg',0.9),(sum/fr).toFixed(1),most.toFixed(1),big.toFixed(2),crMax.toFixed(2),CR[0].toFixed(1)];};
    // how much of the picture the hand, the knife and the props cover, and whether they cover the crosshair: only the stage, on nothing, small. Light (streaks) does not count
    var R=__q.renderer,rt=new THREE.WebGLRenderTarget(192,108),sc=new THREE.Scene(),cam=__q.camera.clone().clear(),px=new Uint8Array(192*108*4),st=__q.knife.stage;cam.position.set(0,0,0);cam.quaternion.identity();sc.add(new THREE.AmbientLight(0xffffff,9));sc.add(cam);
    window.cover=function(){var par=st.parent,old=R.getRenderTarget(),a=R.getClearAlpha(),c=R.getClearColor(new THREE.Color()),n=0,x=0,i,hid=[];st.traverse(function(o){if(o.material&&o.material.transparent&&o.visible){o.visible=false;hid.push(o)}});cam.add(st);R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(sc,cam);R.readRenderTargetPixels(rt,0,0,192,108,px);R.setRenderTarget(old);R.setClearColor(c,a);par.add(st);hid.forEach(function(o){o.visible=true});
      for(i=0;i<192*108;i++)if(px[i*4+3]>0)n++;[[95,53],[96,53],[95,54],[96,54]].forEach(function(p){if(px[(p[1]*192+p[0])*4+3]>0)x=1});return [n/192/1.08,x]}; return 1; })()`);
  for (const t of want) {
    const d = await b.ev(`__strip(${JSON.stringify(t.id)},${n},${cols},${W},${full},${from},${to},${JSON.stringify([].concat(t.key).join(' ') + '   ' + t.id + '   ' + (t.name || '(no name)') + '   ' + t.dur + ' s')})`);
    writeFileSync(dir + t.id + '.jpg', Buffer.from(d[0].split(',')[1], 'base64')); const i = await b.ev('__q.knife.info()'); console.log(dir + t.id + '.jpg'.padEnd(18 - Math.min(14, t.id.length)) + ` covers ${d[1]} % (most ${d[2]}, over 15 for ${d[3]} s; at rest ${d[5]}), the crosshair for ${d[4]} s at a time` + (+d[3] > 0.3 || +d[1] > 15 ? '  TOO BIG' : '') + (+d[4] > 0.3 ? '  CROSSHAIR' : '') + (i.dead ? '  FAULT ' + i.fault : '')); if (i.dead) break;
  }
  if (sheet) { const d = await b.ev(`(function(){var L=window.__small,C=3,W=640,y=[0,0,0],i,k,H=0,p=[];for(i=0;i<L.length;i++){k=y.indexOf(Math.min.apply(null,y));p.push([k*W,y[k]]);y[k]+=L[i].height+6;}var c=document.createElement('canvas');c.width=C*W;c.height=Math.max.apply(null,y);var g=c.getContext('2d');for(i=0;i<L.length;i++)g.drawImage(L[i],p[i][0],p[i][1]);return c.toDataURL('image/jpeg',0.85)})()`); writeFileSync(dir + '_sheet-' + a.join('-').slice(0, 24) + '.jpg', Buffer.from(d.split(',')[1], 'base64')); console.log(dir + '_sheet-' + a.join('-').slice(0, 24) + '.jpg'); }
  if (b.errors.length) console.log('errors', b.errors.slice(0, 5));
  const w = b.logs.filter(l => /karambit/.test(l)); if (w.length) console.log(w);
} finally { await b.done(); }
