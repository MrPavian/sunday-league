#!/bin/bash
# tests.sh: wartet auf die Endmessung, dann die drei knappen Tests mit 48 (frei: 24) Spielen, Ecke aus und an
cd "$(dirname "$0")"; while pgrep -f "[e]ndlauf.sh" >/dev/null; do sleep 5; done
for a in "sicher 48" "tief 48" "frei 24"; do for e in 1 0; do for p in 0 1 2 3; do set -- $a; printf '%s\0' $PWD/f2 $e $1 $p $2; done; done; done | xargs -0 -P4 -n5 node tests.mjs; date +%T
