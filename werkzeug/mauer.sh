#!/bin/bash
# mauer.sh <dir> <Platz> <Stil> "<Starts>" "<Varianten>": 4 Prozesse, Ausgabe m/<Platz>-<Stil>-<Variante>_<Start>_<Teil>.json
W=$(cd "$(dirname "$0")" && pwd); cd "$W"; mkdir -p m; export PLATZ=$2 STYLE=$3
ct() { case $1 in aus) echo '{"on":false}';; an) echo '{"on":true}';; ohneroom) echo '{"on":true,"room":false}';; ohnejockey) echo '{"on":true,"jockey":false}';; ohnebump) echo '{"on":true,"bump":false}';; *) echo "$1";; esac; }
for v in $5; do for f in $4; do for p in 0 1 2 3; do o=m/$2-$3-${v}_${f}_$p.json; [ -s $o ] || printf '%s\0' "$(ct $v)" "$1" "$W/$o" "$f" 48 "$p"; done; done; done | xargs -0 -r -P4 -n6 sh -c 'CT="$0" node mauer.mjs "$@"'
