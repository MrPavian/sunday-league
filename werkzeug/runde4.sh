#!/bin/bash
# Endfassung Mann gegen Mann auf vier Plätzen (Hinterhof, Parkplatz, dazu Halle und Asche mit neuen Startwerten) und die drei Ausreißer mit neuen Startwerten. runde4.sh <Repo-Kopie> <Ausgabe>
D=$1; A=$2; W=$(dirname "$0")
job() { [ -s "$1" ] || printf '%s\0%s\0' "$1" "$2"; }
{ for r in $(seq 0 4); do
    for p in hinterhof parkplatz; do job "$A/${p}_mann-end_$r.jsonl" "node $W/befehlplatz.mjs $D $p guard:mann 20 $((9000 + r * 20))"; done
    for p in halle ascheplatz; do for o in - guard:mann; do job "$A/neu${p}_${o/:/-}_$r.jsonl" "node $W/befehlplatz.mjs $D $p $o 20 $((9500 + r * 20))"; done; done
  done
  for r in $(seq 0 8); do for v in "rasenplatz kurzpass" "sportplatz mauern" "sportplatz offensiv"; do job "$A/stil_${v/ /-}_$r.jsonl" "node $W/stilwert.mjs $D $v '{}' 4 $((8000 + r * 4))"; done; done; } |
  xargs -0 -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
