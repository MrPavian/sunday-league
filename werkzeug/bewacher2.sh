#!/bin/bash
# ROADMAP 68: zweite Hälfte der Startwerte für die beiden besseren Fassungen des Sonderbewachers.
N=/tmp/claude-0/s/856900208832/scratchpad; D=$N/messen/p68b; A=$D/aus
until [ -f $A/fertig_6 ]; do sleep 5; done
{ for r in 6 7 8 9; do for v in 'haelfte {"from":0}' 'beides {"pair":true,"from":0}'; do for p in grossfeld sportplatz rasenplatz; do
  n=${v%% *}; f=$A/${p}_watch-star-${n}_$r.jsonl; [ -s $f ] || printf '%s\0%s\0%s\0' "$f" "${v#* }" "$D $p watch:star 10 $((20000 + r * 10))"; done; done; done; } |
  xargs -0 -r -P 2 -n 3 bash -c 'WATCH="$1" nice -n 10 node '$N'/w/aufgaben68.mjs $2 > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig_10
