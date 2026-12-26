#!/bin/bash
# One sheet with a strip for every key: .dev/karambit/sheet.sh [out.png]      needs ImageMagick (montage)
cd "$(dirname "$0")/../.."; O=${1:-.dev/karambit/shots/sheet.png}; D=.dev/tmp/karambit/sheet; rm -rf $D; mkdir -p $D; export QUEST_GPU=1
.dev/with-chrome.sh node .dev/karambit/strip.mjs draw redraw row letters mods top pad flicks --n 7 --cols 7 --w 176 --out $D/ | tee $D/log.txt || exit 1
magick montage $(grep -o "$D/[^ ]*\.jpg" $D/log.txt | awk '!s[$0]++') -tile 3x -geometry +5+4 -background '#222' "$O"; ls -la "$O"
