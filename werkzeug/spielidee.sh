#!/bin/bash
# Wirkung einer ungewohnten Spielweise (ROADMAP 66). spielidee.sh <Repo-Kopie> <Ausgabe>
D=$1; A=$2; W=$(dirname "$0"); mkdir -p "$A"
{ for r in $(seq 0 4); do for p in park rasenplatz grossfeld; do for s in pressing kurzpass; do for k in - 0.3; do
    f="$A/${p}_${s}_${k}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0' "$f" "node $W/spielidee.mjs $D $p $s $k 20 $((9000 + r * 20))"
  done; done; done; done; } | xargs -0 -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
