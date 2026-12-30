#!/bin/bash
# Ergebnisverteilung mit/ohne Aufstellen in Stücken (wiederaufsetzbar): vertkette.sh <Teil 0..2> von 3
N=/tmp/claude-0/s/856900208832/scratchpad; i=0
for b in $(seq 0 39); do for v in grossfeld sportplatz park; do for sw in aus an; do
  i=$((i+1)); [ $(( (i/2) % 3 )) = "$1" ] || continue
  a=$((1000 + b*10)); f=$N/vert/${v}_${sw}_$a.txt; [ -s "$f" ] && continue
  node $N/w/verteilung.mjs $N/messen/lu_an2 $v $a $((a+10)) $sw > "$f.tmp" 2>> $N/vert/fehler.log && mv "$f.tmp" "$f"
done; done; done
