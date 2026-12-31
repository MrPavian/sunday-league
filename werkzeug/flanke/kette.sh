#!/bin/bash
# kette.sh <dir> <Name> [Start] [n]: 4 Prozesse
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; for p in 0 1 2 3; do node kette.mjs "$1" "$W/k_$2_$p.json" "${3:-9000}" "${4:-160}" $p & done; wait
