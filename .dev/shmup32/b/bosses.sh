#!/bin/bash
# the two last bosses: bosses.sh build | try <folder> <spp scale> <zoom> <names[@frame]>.. (and a sheet _a.png) | bake [quality, 2.5] [names] | pack
# bake and pack make bossif.webp and bosspr.webp in .dev/tmp/shmup32/b-bosses/out/ and write the frame table into bosses.part.js
cd "$(dirname "$0")"; T=../../tmp/shmup32/b-bosses; mkdir -p $T/raw $T/out
[ $T/bosses -nt bosses.cpp -a $T/bosses -nt bosses.h -a $T/bosses -nt kit.h -a $T/bosses -nt rt.h ] || { clang++ -std=c++17 -O3 -ffast-math -march=native -Wno-everything bosses.cpp -lz -o $T/bosses.new && mv $T/bosses.new $T/bosses || exit 1; }
case $1 in
  try) D=$T/$2; Q=$3; Z=$4; mkdir -p $D; shift 4; for n in "$@"; do nice $T/bosses $D $Q "$n" $Z; done; magick montage $(ls $D/*-*.png | sort -V) -background '#223a5a' -geometry '1x1+6+6<' -tile ${TILE:-6}x $D/_a.png; magick identify $D/_a.png;;
  bake) nice $T/bosses $T/raw ${2:-2.5} "${3:-all}";;
  pack) node bosses.pack.mjs;;
esac
