#!/bin/bash
# after film.mjs: a moving picture (10 frames a second) and a contact sheet into .dev/newyear/shots/play/. Needs ImageMagick
cd "$(dirname "$0")/../../tmp/newyear/test/film"; O=../../../../newyear/shots/play
magick -delay 10 -loop 0 [0-9]*.jpg -resize 560x -quality 60 $O/14-drive-and-jump.webp
read -r a b < <(node -p "const F=JSON.parse(require('fs').readFileSync('frames.json')),g=F.find(f=>f[2]!=='drive0')[0];g+' '+F.length")
L=(); for i in 0 1 2 3 4 5 6 7; do L+=($(printf %04d $((a * i / 8 + 1))).jpg); done; for i in $(seq 0 15); do L+=($(printf %04d $((a + 12 + (b - a - 14) * i / 15))).jpg); done
magick montage "${L[@]}" -tile 4x -geometry 480x+3+3 -background '#0c0610' -quality 88 $O/14-drive-and-jump.jpg
