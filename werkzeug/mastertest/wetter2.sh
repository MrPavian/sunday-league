#!/bin/bash
# wetter2.sh [parallel]: Gegenprobe Schnee/Frost mit 180 Spielen (die ersten 60 wie in wetter/); wartet auf befehl2.sh.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; export N M; mkdir -p $M/wetter2; cd $N/regie/v174
while pgrep -f "[b]efehl2.sh" > /dev/null; do sleep 10; done
for w in ohne schnee frost; do for p in grossfeld rasenplatz ascheplatz; do echo "$p $w"; done; done | xargs -P ${1:-3} -L1 bash -c 'f=$M/wetter2/$0-$1.txt; [ -s $f ] || { node scripts/weather-audit.mjs 180 $0 $1 > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }'
echo "fertig $(ls $M/wetter2/*.txt | wc -l) von 9"
