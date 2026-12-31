#!/bin/bash
# ROADMAP 68, dritte Runde: nur Stürmer zustellen (sturm) oder Mittelfeldspieler erst nahe am eigenen Tor (nah). bewacher3.sh <Runden>
N=/tmp/claude-0/s/856900208832/scratchpad; D=$N/messen/p68c; A=$D/aus; R=${1:-10}
until [ -f $N/messen/p68b/aus/fertig_10 ]; do sleep 3; done
{ for r in $(seq 0 $((R - 1))); do for v in 'sturm {"pair":true,"fwdOnly":true}' 'nah {"pair":true,"midFrom":0.45}'; do for p in grossfeld sportplatz rasenplatz; do
  n=${v%% *}; f=$A/${p}_watch-star-${n}_$r.jsonl; [ -s $f ] || printf '%s\0%s\0%s\0' "$f" "${v#* }" "$D $p watch:star 10 $((20000 + r * 10))"; done; done; done; } |
  xargs -0 -r -P 3 -n 3 bash -c 'WATCH="$1" nice -n 5 node '$N'/w/aufgaben68.mjs $2 > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig_$R
