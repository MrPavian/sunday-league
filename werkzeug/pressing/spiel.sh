#!/bin/bash
# spiel.sh <dir> <Name> "<Stile>" "<Starts>": 4 Prozesse, je Start 24 Spiele, Ausgabe s/<Name>-<Stil>_<Start>_<Teil>.json
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; mkdir -p s
for f in $4; do for s in $3; do for p in 0 1 2 3; do o=s/$2-${s}_${f}_$p.json; [ -s $o ] || printf '%s\0' "$1" "$W/$o" "$s" "$f" 24 "$p"; done; done; done | xargs -0 -r -P4 -n6 node spiel.mjs
