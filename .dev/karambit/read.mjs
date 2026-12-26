// Where the things that must be read are on the picture, trick by trick: his bar is at 3 to 8 % of the height, his warning at 11 to 17 % in the middle.
//   QUEST_GPU=1 .dev/with-chrome.sh node .dev/karambit/read.mjs [ids]      LOW: lettering that stands still below 18 %, or a prop that stands still in front of the warning (x 36 to 64 %)
// READ is also what test.mjs read uses. held: a mesh that moved less than 0.4 % of the height in this frame and the five before
import { open } from './lib.mjs';
export const READ = `window.READ=function(id){var K=__q.knife,st=K.stage,cam=__q.camera,v=new THREE.Vector3(),old=new Map(),r={id:id,text:99,card:99,top:0,at:0,secs:0},hand=[2,3,4].map(function(i){return st.children[i]}),n=Math.round(K.names().filter(function(t){return t.id===id})[0].dur*60),box=new THREE.Box3();
  for(var i=0;i<40;i++)__q.knifeOnly(1/60);K.play(id);
  function px(p,m){v.copy(p).applyMatrix4(m).project(cam);return [50+50*v.x,50+50*v.y]}
  for(var f=0;f<n-6;f++){__q.knifeOnly(1/60);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();var low=0;
    st.traverse(function(m){if(!m.isMesh||m.material.transparent)return;for(var p=m,ok=true,mine=false;p&&p!==st;p=p.parent){if(!p.visible)ok=false;if(hand[1]===p||hand[2]===p||(hand[0]===p&&m===hand[0].children[0]))mine=true}if(!ok||mine){old.delete(m);return}
      if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();var b=m.geometry.boundingBox,x0=999,x1=-999,y0=999,y1=-999,c;for(c=0;c<8;c++){var q=px(new THREE.Vector3(c&1?b.max.x:b.min.x,c&2?b.max.y:b.min.y,c&4?b.max.z:b.min.z),m.matrixWorld);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
      var o=old.get(m),s=o&&Math.abs(o[0]-y0)<0.4&&Math.abs(o[1]-x0)<0.6?o[2]+1:0;old.set(m,[y0,x0,s]);if(s<5)return;r.top=Math.max(r.top,x1>47&&x0<53?y1:0);
      if(x0<64&&x1>36&&y0<17.4&&y1>10)low=1;if(x0<64&&x1>36)r.card=Math.min(r.card,y0);
      (m.userData.words||[]).forEach(function(w){var l=999,k;for(k=0;k<w.length;k+=3)l=Math.min(l,px(new THREE.Vector3(w[k],w[k+1],w[k+2]),m.matrixWorld)[1]);if(l<r.text){r.text=l;r.at=f/60}})});
    if(low)r.secs+=1/60}
  r.text=+r.text.toFixed(1);r.card=+r.card.toFixed(1);r.top=+r.top.toFixed(1);r.at=+r.at.toFixed(2);r.secs=+r.secs.toFixed(2);return r};1`;
if (process.argv[1].endsWith('read.mjs')) {
  const b = await open({ width: +(process.env.KB_W || 1280), height: +(process.env.KB_H || 900) });
  try {
    await b.fight('clears=5'); await b.ev(READ); await b.ev("document.querySelector('.q-dialog').hidden=true;for(var i=0;i<60;i++)__q.knifeOnly(1/60);1");
    const want = process.argv.slice(2), names = (await b.ev('__q.knife.names()')).filter(t => !t.flick && (!want.length || want.includes(t.id)));
    for (const t of names) { const r = await b.ev(`READ('${t.id}')`); if (r.text < 99 || r.card < 99) console.log(t.id.padEnd(16), 'text', String(r.text).padStart(5), 'at', r.at, ' prop in the middle', String(r.card).padStart(6), ' top', r.top, ' in the warning for', r.secs, r.text < 18 || r.secs > 0.25 ? 'LOW' : ''); }
  } finally { await b.done(); }
}
