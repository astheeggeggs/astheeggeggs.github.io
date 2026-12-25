#!/bin/bash
# film.sh DIR OUT.webp [width] [quality] : after boss.mjs film out=DIR. 12 frames a second by the fight's own clock, cut after cut. Needs ImageMagick and img2webp
D=$1 O=$2; cd "$D" || exit 1; rm -rf w; mkdir w; A=()
while read -r f d; do [ -f w/$f.png ] || magick $f.jpg -resize ${3:-720}x w/$f.png; A+=(-d $d -lossy -q ${4:-60} -m 4 w/$f.png); done < <(node -p "
const F=JSON.parse(require('fs').readFileSync('frames.json')),o=[];for(const c of new Set(F.map(f=>f[2]))){const G=F.filter(f=>f[2]===c),a=G[0][1],e=G[G.length-1][1];let l=-1;for(let t=a;t<=e+.001;t+=1/12){const f=G.reduce((p,q)=>Math.abs(q[1]-t)<Math.abs(p[1]-t)?q:p);if(f[0]===l)o[o.length-1][1]+=83;else o.push([String(l=f[0]).padStart(4,'0'),83]);}}o.map(x=>x.join(' ')).join('\\n')")
img2webp -loop 0 -kmin 0 -kmax 1 "${A[@]}" -o "$O"; ls -l "$O"; webpinfo "$O" 2>/dev/null | awk '/Duration/{s+=$2}END{print s/1000 " s"}'
