#!/bin/bash
cd "$(dirname "$0")"; W=../../with-chrome.sh
X="2026,11,25,12"; H="2026,9,31,12"; O="2026,11,23,12"; N="2027,0,1,5,30"
$W node compare.mjs off-a:$O:1 off-b:$O:1 off-n:$O:0 xmas-a:$X:1 xmas-b:$X:1 xmas-n:$X:0
$W node compare.mjs ham-a:$H:1 ham-b:$H:1 ham-n:$H:0 nye-a:$N:1 nye-b:$N:1 nye-n:$N:0
node -e "
const f=n=>{try{return JSON.parse(require('fs').readFileSync('../../tmp/newyear/test/cmp-'+n+'.json'))}catch(e){return null}};
const lag=(x,y)=>Array.from({length:121},(_,i)=>i-60).map(d=>{let k=0,n=0;x.forEach((v,i)=>{if(y[i+d]!==undefined){n++;if(v===y[i+d])k++;}});return [n>10?k/n:0,k+'/'+n+(d?' (lag '+d+')':'')]}).sort((p,q)=>q[0]-p[0])[0][1];
for(const n of ['off','xmas','ham','nye']) for(const [x,y,t] of [['a','b','CONTROL old/old'],['n','b','working/old']]){const a=f(n+'-'+x),b=f(n+'-'+y); if(!a||!b) continue; let sm=0,sd=0; a.st.forEach((v,i)=>{if(v&&b.st[i]){v===b.st[i]?sm++:sd++;}}); console.log(n,t,'| objects',JSON.stringify(a.sig)===JSON.stringify(b.sig)?'same':'DIFFER','| still ones same',sm,'differ',sd,'of',a.st.length,'| sun',JSON.stringify(a.sun)===JSON.stringify(b.sun),'| text',a.hint===b.hint&&a.keys===b.keys,'| title',a.title.filter((v,i)=>v===b.title[i]).length+'/'+b.title.length,'| reviewers',lag(a.pos,b.pos),'| colours',lag(a.rows,b.rows),'| errors',a.err.length,'| newyear files',a.reqs.join(' ')||'none');}"
