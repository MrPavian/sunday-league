#!/bin/bash
# Bestimmte Befehle mit neuen Startwerten. nachmessen.sh <Repo> <Ausgabe> <Startwert> <Runden> <Prozesse> <platz:befehl …>
D=$1; A=$2; S=$3; R=$4; P=$5; shift 5; W=$(dirname "$0"); mkdir -p "$A"
{ for r in $(seq 0 $((R - 1))); do for x in "$@"; do p=${x%%=*}; o=${x#*=}; f="$A/${p}_${o/:/-}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0' "$f" "node $W/befehlplatz.mjs $D $p $o 10 $((S + r * 10))"; done; done; } |
  xargs -0 -P "$P" -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
