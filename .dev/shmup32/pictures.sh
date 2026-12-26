#!/bin/bash
# All scenes of both looks and one contact sheet each: .dev/shmup32/shots/<a|b>/final/NN-*.jpg, shots/<a|b>/sheet.png.   bash .dev/shmup32/pictures.sh [a|b]   (Chrome with the graphics card, 1-2 minutes a look; needs ImageMagick)
D="$(cd "$(dirname "$0")" && pwd)"; F=/System/Library/Fonts/Supplemental/Arial.ttf
for l in ${1:-a b}; do O="$D/shots/$l/final"; [ -n "$SHEET" ] || { rm -rf "$O"; QUEST_GPU=1 nice "$D/../with-chrome.sh" node "$D/pictures.mjs" $l "$O" || exit 1; }
  T="$D/../tmp/sheet-$l"; mkdir -p "$T"; cd "$O"; magick montage -font $F -pointsize 15 -fill '#dddddd' -background '#14141c' -label '%t' $(ls *.[pj]*g | grep -v phone) -tile 6x -geometry 560x316+5+4 "$T/1.png"; magick montage -font $F -pointsize 15 -fill '#dddddd' -background '#14141c' -label '%t' $(ls *phone*.[pj]*g) -tile 4x -geometry 390x844+5+4 "$T/2.png"
  magick "$T/1.png" "$T/2.png" -background '#14141c' -gravity West -append -colors 256 PNG8:"$D/shots/$l/sheet.png"; rm -r "$T"; magick mogrify -format jpg -quality 90 *.png; rm -f *.png; done
