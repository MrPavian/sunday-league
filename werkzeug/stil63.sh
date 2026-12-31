#!/bin/bash
# ROADMAP 63 messen: jede neue Spielweise gegen die sieben alten. stil63.sh <Repo-Kopie> <Ausgabe> <Startwerte>
D=$1; A=$2; R=${3:-30}; W=$(dirname "$0"); mkdir -p $A
{ for r in $(seq 0 $((R - 1))); do for s in gegenpressing zielspieler positionsspiel; do f=$A/${s}_$r.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/stil63.mjs $D $s $((31000 + r)) 1"; done; done; } |
  xargs -0 -r -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
