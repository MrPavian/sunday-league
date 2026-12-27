#!/bin/bash
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/seit; S='sim/sidefocus.js#SIDE'
while pgrep -f "[k]ette2.sh" >/dev/null; do sleep 2; done
for s in 192 288; do ./b.sh $N/seit/t 96 $s "A|grossfeld|-|"; for r in left right; do ./b.sh $N/seit/t 96 $s "A|grossfeld|side:$r|" "oTragen|grossfeld|side:$r|$S.carry=0" "V1|grossfeld|side:$r|$S.late=0;$S.carryTo=0.667" "W2|grossfeld|side:$r|$S.late=0;$S.carry=0"; done; VON=192 python3 b2.py grossfeld A A oTragen V1 W2; date +%T; done
