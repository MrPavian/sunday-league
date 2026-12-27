#!/bin/bash
# runde3.sh: Q1 = Zustellen je Spielweise abgestuft (168 Spiele), Q2 = Pressing noch enger (72 Spiele nur Pressing)
N=/tmp/claude-0/s/856900208832/scratchpad; M='sim/manmark.js#MAN_MARK'; A="$M.on=true;$M.box.on=false"; S='"offensiv":6,"kurzpass":5,"ausgewogen":4,"fluegel":4,"konter":2,"mauern":1'
Q1="$A;$M.press.n={\"pressing\":8,$S}"; Q2="$A;$M.press.n={\"pressing\":10,$S};$M.press.spare=1;$M.press.reach=22"; cd $N/mp
SET="$Q1" ./spur.sh $N/mp/b Q1 28; SET="$Q2" ./spur.sh $N/mp/b Q2 28; (cd $N/sk; python3 zust.py "Q1=$N/mp/g/g_Q1_*.json" "Q2=$N/mp/g/g_Q2_*.json"); date +%T; cd $N/pr
SET="$Q1" ./spiel.sh $N/mp/b Q1 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" 0; date +%T
python3 $N/w/pressing/stil.py ECZ Q1 | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py ECZ Q1 | grep -v "^$"
SET="$Q2" ./spiel.sh $N/mp/b Q2 pressing "0 24 48"; date +%T; python3 $N/w/pressing/stil.py ECZ Q2 | grep -A4 "^alle"
