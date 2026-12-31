#!/bin/bash
# Kunstrasen: Anteil der einzelnen Bodenwerte; Rasen-Vergleich steht in messen/kunst/aus.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w; D=$N/messen/kunst/repo; A=$N/messen/kunst/teil; mkdir -p $A
until [ -f $N/messen/kunst/aus/fertig ]; do sleep 5; done
{ for s in $(seq 1 12); do for l in 3 4 6; do for v in 'nurrollen|{"bounce":0.55,"bumpiness":0.07,"slideDamp":2.5}' 'ohnerollen|{"rollDecel":2.55}' 'rollenhalb|{"rollDecel":1.9}'; do
    IFS='|' read -r name over <<< "$v"; f=$A/${name}_${l}_$s.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/kunstteil.mjs $D $l $s 3 $name '$over'"
  done; done; done; } | xargs -0 -r -P 2 -n 2 bash -c 'nice -n 12 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig
