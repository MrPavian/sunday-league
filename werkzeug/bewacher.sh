#!/bin/bash
# ROADMAP 68: Fassungen des Sonderbewachers, dieselben Startwerte wie p68/aus. bewacher.sh <Runden>
N=/tmp/claude-0/s/856900208832/scratchpad; D=$N/messen/p68b; A=$D/aus; R=${1:-6}
{ for r in $(seq 0 $((R - 1))); do for v in 'paar {"pair":true}' 'haelfte {"from":0}' 'beides {"pair":true,"from":0}'; do for p in grossfeld sportplatz rasenplatz; do
  n=${v%% *}; f=$A/${p}_watch-star-${n}_$r.jsonl; [ -s $f ] || printf '%s\0%s\0%s\0' "$f" "${v#* }" "$D $p watch:star 10 $((20000 + r * 10))"; done; done; done; } |
  xargs -0 -r -P 2 -n 3 bash -c 'WATCH="$1" nice -n 10 node '$N'/w/aufgaben68.mjs $2 > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig_$R
