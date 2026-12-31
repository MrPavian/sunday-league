#!/bin/bash
# Fortsetzbar: stilplatz.sh <Repo-Kopie> <Ausgabe> <Spuren> <Runden zu 4> <Plätze…>
D=$1; A=$2; P=$3; R=$4; shift 4; W=$(dirname "$0"); mkdir -p "$A"
for r in $(seq 0 $((R-1))); do for p in "$@"; do f="$A/${p}_$r.jsonl"; [ -s "$f" ] || echo "$p $((7000+r*4)) $f"; done; done |
  xargs -P "$P" -L 1 bash -c 'nice -n 19 node "$0/stilplatz.mjs" "$1" "$2" 4 "$3" > "$4.tmp" 2> "$4.err" && mv "$4.tmp" "$4" && rm -f "$4.err"' "$W" "$D"
echo fertig > "$A/fertig"
