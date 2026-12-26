#!/bin/bash
# cropg.sh out v0 v1 ..: 480-high pieces of the ground from v0 up, side by side at 2x
P=/Users/dpalmer/Repositories/astheeggeggs.github.io/.dev/tmp/shmup32/a; O=$1; shift; L=(); for v in "$@"; do magick $P/ground.png -crop 360x480+0+$((3420-v-480)) +repage $P/g$v.png; L+=("$P/g$v.png"); done; magick "${L[@]}" -background '#222' +smush 6 -filter point -resize 200% $P/$O.png
