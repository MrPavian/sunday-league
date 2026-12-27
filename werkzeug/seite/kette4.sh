#!/bin/bash
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/seit; S='sim/sidefocus.js#SIDE'; export SCHWACH=0.25
./b.sh $N/seit/t 192 0 "sB|grossfeld|-|" "sA|grossfeld|side:left|" "sV1|grossfeld|side:left|$S.late=0;$S.carryTo=0.667" "sW2|grossfeld|side:left|$S.late=0;$S.carry=0" "sV1|grossfeld|side:right|$S.late=0;$S.carryTo=0.667"
python3 b.py grossfeld sB/- sA/side.left sV1/side.left sW2/side.left sV1/side.right; date +%T
