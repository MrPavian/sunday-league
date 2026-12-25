#!/bin/bash
# spiel.sh <dir> <Name> "<Starts>" [n je Start]: 4 Prozesse, fertige Teile werden übersprungen
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; mkdir -p o
for f in $3; do for p in 0 1 2 3; do o=o/$2_${f}_$p.json; [ -s $o ] || printf '%s\0' "$1" "$W/$o" "$f" "${4:-48}" "$p"; done; done | xargs -0 -r -P4 -n5 node spiel.mjs
