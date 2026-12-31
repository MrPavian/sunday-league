#!/bin/bash
# Wirkung jedes Trainerbefehls je Platz (ROADMAP 75 a). alleBefehle.sh <Repo-Kopie> <Ausgabe> <Runden>
D=$1; A=$2; W=$(dirname "$0"); mkdir -p "$A"
O=$(node --input-type=module -e "const { ORDERS } = await import('$D/src/sim/commands.js'); console.log(Object.keys(ORDERS).join(' '))")
{ for r in $(seq 0 $(($3 - 1))); do for p in hinterhof halle ascheplatz rasenplatz sportplatz; do for o in - $O; do
    case "$o" in route:bande|route:distanz|guard:mann|shape:torwart|guard:aussen) continue;; esac
    f="$A/${p}_${o/:/-}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0' "$f" "node $W/befehlplatz.mjs $D $p $o 20 $((9000 + r * 20))"
  done; done; done; } |
  xargs -0 -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
