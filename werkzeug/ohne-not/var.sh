#!/bin/bash
# var.sh <dir> <Name> <Start> <n>: 4 Prozesse, schreibt b/<Name>_<Teil>.json (überspringt Fertiges); SET = Schalter
cd "$(dirname "$0")"; mkdir -p b; for k in 0 1 2 3; do [ -f b/$2_$3_$k.json ] || (node bahn.mjs $1 b/$2_$3_$k.tmp $3 $4 $k && mv b/$2_$3_$k.tmp b/$2_$3_$k.json) & done; wait
