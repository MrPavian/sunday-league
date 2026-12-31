#!/bin/bash
# gross.sh: 576 Spiele ohne und mit Streifen, gleiche Startwerte; fertige Teile werden übersprungen
cd "$(dirname "$0")"; mkdir -p g; for i in 0 1 2 3 4 5 6 7; do [ -s g/aus_$i.json ] || cp ist_$i.json g/aus_$i.json; done
(for i in $(seq 0 15); do echo "c $i {\"p\":0.35,\"turn\":15}"; echo "aus $i {\"on\":false}"; done) | xargs -P 4 -d '\n' -I{} bash -c 'read -r v i j <<< "$1"; [ -s g/${v}_$i.json ] || { node mess.mjs $PWD/src1/src g/${v}_$i.tmp grossfeld $i 36 "$j" && mv g/${v}_$i.tmp g/${v}_$i.json; }' _ {}
python3 mess.py g/aus g/c
