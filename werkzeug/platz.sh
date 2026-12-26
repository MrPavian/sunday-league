#!/bin/bash
# platz.sh <dir> <Name> <Platz> "<Starts>": 3 Prozesse, je Start 48 Spiele, Ausgabe o/<Name>-<Platz>_<Start>_<Teil>.json
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; export PLATZ=$3
for f in $4; do for p in 0 1 2 3; do o=o/$2-$3_${f}_$p.json; [ -s $o ] || printf '%s\0' "$1" "$W/$o" "$f" 48 "$p"; done; done | xargs -0 -r -P4 -n5 node platz.mjs
