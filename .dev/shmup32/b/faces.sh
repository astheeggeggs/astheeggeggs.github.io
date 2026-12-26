#!/bin/bash
# the two last talkers' portraits for the cabinet, put together from b-bosses' pictures: raw/who-0.png THE IMPACT FACTOR, who-1.png PEER REVIEW (160 x 160, like `face`)
cd "$(dirname "$0")/../../tmp/shmup32"; I=b-bosses/raw; O=b/raw; J=${JAW:-20}
at() { echo "$I/$1.png -geometry +$2+$3 -composite"; }
magick -size 420x420 xc:none $(at ifback-0 45 52) $(at ifgear-0 84 88) $(at ifcore-0 138 136) -crop 330x330+45+45 +repage -filter Lanczos -resize 160x160 -depth 8 PNG32:$O/who-0.png || exit 1
magick -size 440x440 xc:none $(at prwig-0 50 32) $(at prcav-0 178 $((200+J))) $(at prmask-0 116 52) $(at prjaw-0 178 $((200+J))) -crop 300x300+70+40 +repage -filter Lanczos -resize 160x160 -depth 8 PNG32:$O/who-1.png || exit 1
echo "2 160 160 80 80" > $O/who.txt
