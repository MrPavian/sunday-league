#!/bin/bash
# schuss.sh <dir> <Name> <KEEP-JSON> [Start] [n]: 4 Prozesse
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; export KEEP="$3"
for p in 0 1 2 3; do node schuss.mjs "$1" "$W/$2_$p.json" "${4:-0}" "${5:-48}" $p & done; wait
