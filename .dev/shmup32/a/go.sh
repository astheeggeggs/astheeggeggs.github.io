#!/bin/bash
# go.sh name1,name2 [cab]: rebuild quickly, play, say what broke
cd "$(dirname "$0")"; node build.mjs quick | tail -2; node play.mjs only=$1 $2 $3 2>&1 | cut -c1-500 | tail -6
