#!/bin/bash
# run.sh "<query>" name=cam ...   shots-world.mjs through the Chrome lock, log in $NYLOG (default /tmp/ny.log)
cd "$(dirname "$0")"; L=${NYLOG:-/tmp/ny.log}; ../with-chrome.sh node shots-world.mjs "$@" > $L 2>&1; echo "done" >> $L
