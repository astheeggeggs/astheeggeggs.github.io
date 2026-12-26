#!/bin/bash
# everything from nothing: build the renderer, render, pack. Some 25 minutes; needs clang++, magick, cwebp, node. build.sh 0.3 is a quick rough one
cd "$(dirname "$0")"; ./bakeall.sh ${1:-2.5} && ./bosses.sh bake ${1:-2.5} && ./bosses.sh pack && ./faces.sh && node pack.mjs
