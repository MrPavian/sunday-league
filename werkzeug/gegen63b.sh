#!/bin/bash
# ROADMAP 63: Bestätigung der zwei besten Gegenpressing-Fassungen mit neuen Startwerten (31010…31029); Vergleich: aus/gegenpressing_10…29.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w; D=$N/messen/p63/repo; A=$N/messen/p63/gegenb; mkdir -p $A
{ for r in $(seq 10 29); do for v in 'beides|{"hunt":{"n":3,"behind":4}}|{"tire":1.05}' 'tiefer|{"hunt":{"n":3,"behind":4}}|{"tire":1.05,"line":0,"push":0.24}'; do
    IFS='|' read -r name tune over <<< "$v"; f=$A/gegenpressing-${name}_$r.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/stil63.mjs $D gegenpressing $((31000 + r)) 1 '$tune' '$over'"
  done; done; } | xargs -0 -r -P 2 -n 2 bash -c 'nice -n 14 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig
