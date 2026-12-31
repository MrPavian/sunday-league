#!/bin/bash
# Kunstrasen, Rollwiderstand 2,1 (zwischen halb und Rasen): dieselben Spiele wie zuvor und neue Startwerte 13–24 samt Rasen-Vergleich.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w; D=$N/messen/kunst/repo; A=$N/messen/kunst/teil; B=$N/messen/kunst/aus
until [ -f $A/fertig ]; do sleep 5; done
{ for s in $(seq 1 24); do for l in 3 4 6; do
    f=$A/rollen21_${l}_$s.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/kunstteil.mjs $D $l $s 3 rollen21 '{\"rollDecel\":2.1}'"
    if [ $s -gt 12 ]; then f=$A/grass_${l}_$s.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/kunstrasen0.mjs $D $l $s 3"; fi
  done; done; } | xargs -0 -r -P 2 -n 2 bash -c 'nice -n 12 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig21
