#!/bin/bash
# renders the pictures again: bakeall.sh [quality 0.2 .. 1] [what: craft fire light world night]   (test quality .3, final 1; the world at 1 takes the longest)
cd "$(dirname "$0")"; ./mk.sh || exit 1; H=$PWD; T=../../tmp/shmup32/b; Q=${1:-1}; shift; W="${*:-craft fire light world night}"; cd $T; mkdir -p raw out
for w in $W; do case $w in
  craft) ./bake raw $Q all || exit 1;; fire) ./fire raw all $(awk "BEGIN{print ($Q<0.6)?0.7:1}") || exit 1;; light) ./gfx raw || exit 1;;
  world) S=$(awk "BEGIN{s=int(25*$Q); print (s<4)?4:s}"); ./world raw/pit.png 16 0 1280 1 pit > /dev/null || exit 1; rm -f raw/notes*.txt
    while read n p a b; do ./world raw/strip-$n.png $S $a $b 2 $p > raw/notes-$n.txt || exit 1; done <<< "gate gate 0 1000
city city 860 2060
canals canals 1960 2980
web web 2880 4000
shaft0 shaft 3900 4800
shaft1 shaft 4800 5700
shaft2 shaft 5700 6560"
    cat raw/notes-*.txt | grep -v '^$' | sort -u > raw/notes.txt; node $H/join.mjs raw out/strip.png || exit 1; magick raw/pit.png -filter Mitchell -resize 200% -depth 8 PNG32:out/pit.png || exit 1;;
 night) S=$(awk "BEGIN{s=int(25*$Q); print (s<4)?4:s}"); rm -f raw/night-*.txt
    while read n p a b; do ./night raw/strip-$n.png $S $a $b 2 $p > raw/night-$n.txt || exit 1; done <<< "weir weir 0 560
harbour harbour 500 1800
mint mint 1740 3080
embargo embargo 2960 4360
calc0 calc 4260 5400
calc1 calc 5400 6520"
    ./night raw/round.png $S 0 330 ${HK:-1.7} hall > /dev/null || exit 1; cp raw/round.png out/hall.png; cat raw/night-*.txt | grep -v '^$' | sort -u > raw/night.txt; node $H/join.mjs raw out/strip2.png night || exit 1;;
esac; done
