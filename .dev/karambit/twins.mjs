// Do two keys look the same? Every trick is drawn small on nothing (knife, props, hand and light but not the sleeve, which is always there; 48 x 30, twenty times a second), and every pair is compared, whatever their pace
// (dynamic time warping). 0: the same picture all the way, 100: nothing in common. The same trick played a second time, two frames later, is the control: it must stay well under every pair.
//   QUEST_GPU=1 .dev/with-chrome.sh node .dev/karambit/twins.mjs [how many pairs to print]      KB_OLD=<dir with all.js and karambit.js>: another version
import { open } from './lib.mjs';
const N = +(process.argv[2] || 14), old = process.env.KB_OLD, b = await open({ width: 960, height: 640, files: old ? { '/assets/js/karambit-tricks.js': old + '/all.js', '/assets/js/karambit.js': old + '/karambit.js' } : null });
try {
  await b.fight('clears=5');
  const r = await b.ev(`(function(){var K=__q.knife,R=__q.renderer,W=48,H=30,rt=new THREE.WebGLRenderTarget(W,H),sc=new THREE.Scene(),cam=__q.camera.clone().clear(),px=new Uint8Array(W*H*4),st=K.stage;cam.aspect=1.6;cam.updateProjectionMatrix();cam.position.set(0,0,0);cam.quaternion.identity();sc.add(new THREE.AmbientLight(0xffffff,1.6));sc.add(cam);
    function shot(){var par=st.parent,arm=st.children[4],old=R.getRenderTarget(),a=R.getClearAlpha(),c=R.getClearColor(new THREE.Color());arm.visible=false;cam.add(st);R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();R.render(sc,cam);R.readRenderTargetPixels(rt,0,0,W,H,px);R.setRenderTarget(old);R.setClearColor(c,a);par.add(st);arm.visible=true;
      // blurred a little, so that a knife one pixel further on is still the same knife
      var o=new Float32Array(W*H*3/4),i,j,k;for(j=0;j<H;j+=2)for(i=0;i<W;i+=2)for(k=0;k<3;k++)o[(j/2*W/2+i/2)*3+k]=(px[(j*W+i)*4+k]+px[(j*W+i+1)*4+k]+px[((j+1)*W+i)*4+k]+px[((j+1)*W+i+1)*4+k])/4;return o}
    function film(id,d,lag){var i,L=[];for(i=0;i<60;i++)__q.knifeOnly(1/60);K.play(id);for(i=0;i<lag;i++)__q.knifeOnly(1/60);for(i=0;i<d*60;i++){__q.knifeOnly(1/60);if(i%3===2)L.push(shot())}return L}
    function dist(a,b){var s=0,q=1,n=a.length,i;for(i=0;i<n;i++){s+=Math.abs(a[i]-b[i]);q+=a[i]+b[i]}return 100*s/q}
    function dtw(A,B){var n=A.length,m=B.length,D=[],i,j;for(i=0;i<=n;i++){D.push(new Float32Array(m+1).fill(1e9))}D[0][0]=0;for(i=1;i<=n;i++)for(j=1;j<=m;j++)D[i][j]=dist(A[i-1],B[j-1])+Math.min(D[i-1][j-1],D[i-1][j],D[i][j-1]);return D[n][m]/Math.max(n,m)}
    for(var i=0;i<90;i++)__q.knifeOnly(1/60);var T=K.names().filter(function(t){return !t.flick&&!t.hidden}),F=T.map(function(t){return film(t.id,t.dur,0)}),again=T.filter(function(t,i){return i%6===0}).map(function(t){return +dtw(F[T.indexOf(t)],film(t.id,t.dur,2)).toFixed(2)}),P=[];
    for(i=0;i<T.length;i++)for(var j=i+1;j<T.length;j++)P.push([+dtw(F[i],F[j]).toFixed(2),T[i].name+' ('+T[i].key[0]+')',T[j].name+' ('+T[j].key[0]+')']);P.sort(function(a,b){return a[0]-b[0]});
    return {again:again,pairs:P.slice(0,${N}),median:P[P.length>>1][0],n:P.length}})()`);
  console.log(`the same trick again: ${Math.min(...r.again)} to ${Math.max(...r.again)};  ${r.n} pairs, the middle one ${r.median}\nnearest:`); r.pairs.forEach(p => console.log(String(p[0]).padStart(6) + '  ' + p[1] + '  |  ' + p[2]));
  if (b.errors.length) console.log(b.errors);
} finally { await b.done(); }
