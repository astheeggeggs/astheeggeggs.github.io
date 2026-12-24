#!/bin/bash
# One headless Chrome at a time on this laptop, whoever is asking: with-chrome.sh <command...> waits for the lock, runs, lets go.
# A lock whose owner has died is taken over. The command gets 170 s. A Chrome that it started and left behind, because it was cut off or fell over, is stopped too: only those
# seen among its own children, and still running with a profile in .dev/tmp.
D="$(cd "$(dirname "$0")" && pwd)/tmp"; L="$D/chrome.lock"
while ! mkdir "$L" 2>/dev/null; do
  P=$(cat "$L/pid" 2>/dev/null); if [ -n "$P" ] && ! kill -0 "$P" 2>/dev/null; then rm -f "$L/pid" "$L/kids"; rmdir "$L" 2>/dev/null; continue; fi; sleep 1
done
echo $$ > "$L/pid"
kids() { local k; for k in $(pgrep -P "$1" 2>/dev/null); do echo "$k"; kids "$k"; done; }
note() { local k; for k in $(kids "$C"); do ps -o command= -p "$k" 2>/dev/null | grep -q -- "--user-data-dir=$D/chrome-.*about:blank" && echo "$k" >> "$L/kids"; done; }
sweep() { local k; for k in $(sort -u "$L/kids" 2>/dev/null); do ps -o command= -p "$k" 2>/dev/null | grep -q -- "--user-data-dir=$D/chrome-" && { kill "$k" 2>/dev/null; echo "with-chrome.sh: stopped the Chrome that was left behind ($k)" >&2; }; done; }
trap 'rm -f "$L/pid" "$L/kids"; rmdir "$L" 2>/dev/null' EXIT
"$@" & C=$!
( for i in 1 2 3 4 5 6; do sleep .7; note; done; while kill -0 $C 2>/dev/null; do sleep 8; note; done ) >/dev/null 2>&1 & N=$!; disown $N
( sleep 170; note; kill $C 2>/dev/null; echo "with-chrome.sh: 170 s are up" >&2 ) & W=$!; disown $W
wait $C; R=$?; K="$(pgrep -P $W) $(pgrep -P $N)"; kill $W $N $K 2>/dev/null; sleep .3; sweep; exit $R
