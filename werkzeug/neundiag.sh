#!/bin/bash
cd /tmp/claude-0/s/856900208832/scratchpad/messen; printf '%s\n' "20 grossfeld - 8" "20 grossfeld shape:stuermer_fallen 8" "20 sportplatz - 12" "20 sportplatz shape:stuermer_fallen 12" "20 halle - 12" "20 halle shape:stuermer_fallen 12" | xargs -P 3 -L 1 bash -c 'node /tmp/claude-0/s/856900208832/scratchpad/w/neundiag.mjs /tmp/claude-0/s/856900208832/scratchpad/messen/probe$0 $1 $2 $3 40000 > /tmp/claude-0/s/856900208832/scratchpad/messen/nd_$1_${2/:/-}.txt 2>&1'
echo ok > /tmp/claude-0/s/856900208832/scratchpad/messen/nd_fertig
