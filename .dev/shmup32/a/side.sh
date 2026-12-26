#!/bin/bash
# side.sh out scale name...: play pictures side by side, enlarged without blur
D=/Users/dpalmer/Repositories/astheeggeggs.github.io/.dev/tmp/shmup32/a/play; O=$1; S=$2; shift 2; L=(); for n in "$@"; do L+=("$D/$n.png"); done
magick "${L[@]}" -background '#222' -gravity center +smush 6 -filter point -resize $((S*100))% "$D/../$O.png"; echo "$D/../$O.png"
