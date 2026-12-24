#!/bin/bash
rm -f /tmp/ny.log; (cd "$(dirname "$0")"; (../with-chrome.sh node prof-world.mjs "$@" > /tmp/ny.log 2>&1; echo done >> /tmp/ny.log) >/dev/null 2>&1 &); for i in $(seq 1 112); do grep -q ^done /tmp/ny.log 2>/dev/null && break; sleep 1; done; grep -v Termin /tmp/ny.log
