#!/bin/bash
# ROADMAP 68 messen: jede Vorgabe gegen dieselben Startwerte ohne Vorgabe. aufgaben68.sh <Repo-Kopie> <Ausgabe> <Runden>
D=$1; A=$2; R=${3:-8}; W=$(dirname "$0")
job() { [ -s "$1" ] || printf '%s\0%s\0' "$1" "$2"; }
{ for r in $(seq 0 $((R - 1))); do for p in rasenplatz sportplatz grossfeld; do for o in - watch:star corner:near corner:far corner:short takers; do
    job "$A/${p}_${o/:/-}_$r.jsonl" "node $W/aufgaben68.mjs $D $p $o 10 $((20000 + r * 10))"; done; done; done; } |
  xargs -0 -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
