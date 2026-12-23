#!/bin/bash
# One headless Chrome at a time on this laptop, whoever is asking: with-chrome.sh <command...> waits for the lock, runs, lets go.
# A lock whose owner has died is taken over. The command gets 170 s.
L="$(cd "$(dirname "$0")" && pwd)/tmp/chrome.lock"
while ! mkdir "$L" 2>/dev/null; do
  P=$(cat "$L/pid" 2>/dev/null); if [ -n "$P" ] && ! kill -0 "$P" 2>/dev/null; then rm -f "$L/pid"; rmdir "$L" 2>/dev/null; continue; fi; sleep 1
done
echo $$ > "$L/pid"; trap 'rm -f "$L/pid"; rmdir "$L" 2>/dev/null' EXIT
"$@" & C=$!; ( sleep 170; kill $C 2>/dev/null ) & W=$!; wait $C; R=$?; pkill -P $W 2>/dev/null; kill $W 2>/dev/null; exit $R
