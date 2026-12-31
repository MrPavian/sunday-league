#!/bin/bash
# neu8.sh: 240 weitere Paarungen (Starts 72–144), für die R2 schon vorliegt
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/pr; export SET='sim/cornerset.js#CORNER_SET.on=true'
./spiel.sh $N/ek/f EC8 "offensiv konter mauern" "72 96"; date +%T; ./spiel.sh $N/ek/f EC8 "konter mauern" "120 144"; date +%T
python3 $N/w/pressing/stil.py R2 EC8; python3 $N/w/pressing/verteilung.py R2 EC8
