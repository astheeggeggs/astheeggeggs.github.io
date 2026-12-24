#!/bin/bash
# after town-film.mjs film: 15 frames a second, picked by the fireworks' own clock, into .dev/newyear/shots/town/fireworks.webp. Needs ImageMagick and img2webp
cd "$(dirname "$0")/../../tmp/newyear/test/town-film" || exit 1; O=../../../../newyear/shots/town/fireworks.webp; rm -rf w; mkdir w
A=(); while read -r f d; do [ -f w/$f.png ] || magick $f.jpg -resize ${1:-800}x w/$f.png; A+=(-d $d -lossy -q ${2:-68} w/$f.png); done < <(node -p "
const F=JSON.parse(require('fs').readFileSync('frames.json')),a=F[0][1],e=F[F.length-1][1],o=[];let l=-1;for(let t=a;t<=e;t+=1/15){const f=F.reduce((p,q)=>Math.abs(q[1]-t)<Math.abs(p[1]-t)?q:p);if(f[0]===l)o[o.length-1][1]+=67;else o.push([String(l=f[0]).padStart(4,'0'),67]);}o.map(x=>x.join(' ')).join('\\n')")
img2webp -loop 0 -kmin 0 -kmax 1 "${A[@]}" -o $O; ls -l $O; webpinfo -summary $O 2>/dev/null | tail -12
