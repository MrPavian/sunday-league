#!/bin/bash
# Wie stilwerte.sh, Plan aus <Ausgabe>/plan.txt. stilwerte2.sh <Repo-Kopie> <Ausgabe> <Warten auf Datei>
D=$1; A=$2; W=$(dirname "$0"); while [ ! -f "$3" ]; do sleep 20; done
for r in $(seq 0 8); do while read -r p s k v; do f="$A/${p}_${s}_${k}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0%s\0%s\0%s\0' "$p" "$s" "$v" "$((7000 + r * 4))" "$f"; done < "$A/plan.txt"; done |
  xargs -0 -P 3 -n 5 bash -c 'nice -n 19 node "$0/stilwert.mjs" "$1" "$2" "$3" "$4" 4 "$5" > "$6.tmp" 2> "$6.err" && mv "$6.tmp" "$6" && rm -f "$6.err"' "$W" "$D"
echo fertig > "$A/fertig"
