#!/bin/bash
# runde4.sh: D1 = beide Teile zusammen, Abstand je Spielweise wie C1, Pressing mit Absicherer am Mann
N=/tmp/claude-0/s/856900208832/scratchpad; M='sim/manmark.js#MAN_MARK'
export SET="$M.on=true;$M.box.lead=0.4;$M.press.n={\"pressing\":9,\"offensiv\":6,\"kurzpass\":6,\"ausgewogen\":6,\"fluegel\":6,\"konter\":3,\"mauern\":2};$M.press.reach=18;$M.press.gap={\"pressing\":1.5,\"offensiv\":4,\"sonst\":5}"
$N/mp/geo.sh $N/mp/d D1 "$SET"; date +%T; cd $N/pr; ./spiel.sh $N/mp/d D1 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" 0; date +%T
python3 $N/w/pressing/stil.py ECZ D1 | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py ECZ Q1 D1 | grep -v "^$"
