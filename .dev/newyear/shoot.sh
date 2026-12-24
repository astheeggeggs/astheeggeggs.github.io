#!/bin/bash
# start a run and wait up to 112 s for it
rm -f /tmp/ny.log; (cd "$(dirname "$0")"; ./run.sh "$@" >/dev/null 2>&1 &); for i in $(seq 1 112); do grep -q ^done /tmp/ny.log 2>/dev/null && break; sleep 1; done; grep -v Termin /tmp/ny.log
