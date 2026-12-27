#!/bin/bash
# gross.sh: 576 Spiele ohne und mit Streifen, gleiche Startwerte; fertige Teile werden übersprungen
cd "$(dirname "$0")"; mkdir -p g; true
(for i in $(seq 16 31); do echo "c $i {\"p\":0.35,\"turn\":15}"; echo "aus $i {\"on\":false}"; done) | xargs -P 4 -d '\n' -I{} bash -c 'read -r v i j <<< "$1"; [ -s g/${v}_$i.json ] || { node mess.mjs $PWD/src1/src g/${v}_$i.tmp grossfeld $i 36 "$j" && mv g/${v}_$i.tmp g/${v}_$i.json; }' _ {}
python3 mess.py g/aus g/c
