#!/bin/bash
# lauf.sh <dir> <Name> <Start> <n>: Eckenkette in 4 Prozessen, SET = Schalter; Ausgabe k_<Name>_<Teil>.json
cd "$(dirname "$0")"; for p in 0 1 2 3; do [ -s k_$2_$p.json ] || node kette.mjs $1 $PWD/k_$2_$p.json $3 $4 $p & done; wait
