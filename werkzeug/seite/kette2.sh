#!/bin/bash
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/seit; S='sim/sidefocus.js#SIDE'
while pgrep -f "[k]ette.sh" >/dev/null; do sleep 2; done
for b in - side:left; do for p in 0 1 2 3; do echo "$b $p"; done; done | xargs -P4 -L1 bash -c 'node wohin.mjs '$N'/seit/r w/A${0/:/.}_$1.json $0 $1 96 0'
python3 wohin.py A- Aside.left
./b.sh $N/seit/t 96 0 "V1|grossfeld|side:left|$S.late=0;$S.carryTo=0.667" "V2|grossfeld|side:left|$S.late=0" "V3|grossfeld|side:left|$S.carryTo=0.667" "V4|grossfeld|side:left|$S.fwd=0.2;$S.far=0"
python3 b.py grossfeld A/- A/side.left V1/side.left V2/side.left V3/side.left V4/side.left; date +%T
