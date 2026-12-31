#!/bin/bash
# karriere.sh: longrun in mehreren Spielarten nacheinander (ein Kern), beide Stände; fertige Läufe werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); K=$N/w/mastertest/karriere
while read -r v s name args; do f=$K/$v-$s-$name.log; [ -s $f ] && continue; (cd $N/regie/v$v && node scripts/longrun.mjs 10 $s $args) > $f.tmp 2>&1; echo "ENDE $?" >> $f.tmp; mv $f.tmp $f; done <<L
174 4242 bot --bot
174 77 markt --bot --transfers --fest
174 77 trainer --bot --coachonly
174 77 praesident --bot --president
174 5 bot --bot
174 4242 passiv
173 77 bot --bot
173 4242 bot --bot
L
grep -H "errors\|^ENDE\|duplicate within" $K/*.log | sed 's,.*/,,'
