cd /tmp/claude-0/s/856900208832/scratchpad/w/lenk
while pgrep -f "[l]enk/kette2.sh|bash [k]ette2.sh" >/dev/null; do sleep 3; done
for p in sportplatz hinterhof halle rasenplatz; do mkdir -p erg/b3/$p; cp erg/b2/$p/ohne-*.json erg/b3/$p/; done
V="r06=guard:aussen;run:0.6;loose:1;tight:1;inside:0 r10=guard:aussen;run:1;loose:1;tight:1;inside:0 r15=guard:aussen;run:1.5;loose:1;tight:1;inside:0 r10L=guard:aussen;run:1;loose:2;tight:1;inside:0;lf:1"
for t in 4 8; do for p in sportplatz hinterhof halle rasenplatz; do ./lauf.sh /tmp/claude-0/s/856900208832/scratchpad/regie/b3 $p $t 4 $V; done; done
