#!/bin/bash
# lauf.sh: Stand einfrieren und auf drei Plätzen messen
cd "$(dirname "$0")"; rm -rf "${PWD:?}/src1/src"; cp -r /home/user/sunday-league/src src1/
for j in "grossfeld 0 2" "grossfeld 2 2" "grossfeld 4 2" "rasenplatz 0 3" "rasenplatz 3 3" "park 0 4" "park 4 4"; do echo $j; done | xargs -P 4 -L1 node bildmass.mjs $PWD/src1/src 2>&1 | python3 bildmass.py
