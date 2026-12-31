#!/bin/bash
# Zweite Fassung von Mann gegen Mann und Bande. befehlplatz2.sh <Repo-Kopie> <Ausgabe> <Warten auf Datei>
D=$1; A=$2; W=$(dirname "$0"); while [ ! -f "$3" ]; do sleep 20; done
for r in $(seq 0 4); do for k in "hinterhof guard:mann" "hinterhof route:bande" "halle guard:mann" "ascheplatz guard:mann" "parkplatz -" "parkplatz route:bande" "parkplatz guard:mann"; do set -- $k; f="$A/$1_${2/:/-}_$r.jsonl"; [ -s "$f" ] || echo "$1 $2 $((9000 + r * 20)) $f"; done; done |
  xargs -P 3 -L 1 bash -c 'nice -n 19 node "$0/befehlplatz.mjs" "$1" "$2" "$3" 20 "$4" > "$5.tmp" 2> "$5.err" && mv "$5.tmp" "$5" && rm -f "$5.err"' "$W" "$D"
echo fertig > "$A/fertig"
