#!/bin/bash
# befehl2.sh [parallel]: wartet auf folge.sh, dann Gegenprobe „Nach außen lenken“ / „Zentrum zumachen“, 4 × 40 Spiele je Platz.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; export N M; mkdir -p $M/befehl2
while pgrep -f "[f]olge.sh" > /dev/null; do sleep 10; done
for t in 0 1 2 3; do for p in hinterhof halle rasenplatz sportplatz grossfeld; do echo "$p $t"; done; done | xargs -P ${1:-3} -L1 bash -c 'eins() { f=$M/befehl2/$1-$2.json; [ -s $f ] || { node $M/befehl2.mjs $N/regie/v174 $1 $2 guard:aussen,guard:zentrum > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; eins $0 $1'
echo "fertig $(ls $M/befehl2/*.json | wc -l) von 20"
