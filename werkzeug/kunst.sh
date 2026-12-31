#!/bin/bash
# Kunstrasen gegen Rasen je Platzgröße (Liga 3, 4, 6), wiederaufnehmbar.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w; D=$N/messen/kunst/repo; A=$N/messen/kunst/aus
{ for s in $(seq 1 12); do for l in 3 4 6; do f=$A/${l}_$s.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node $W/kunst.mjs $D $l $s 3"; done; done; } | xargs -0 -r -P 2 -n 2 bash -c 'nice -n 12 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > $A/fertig
