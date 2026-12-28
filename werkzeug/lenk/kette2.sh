cd /tmp/claude-0/s/856900208832/scratchpad/w/lenk
while pgrep -f "[l]enk.mjs /tmp" >/dev/null; do sleep 1; done
V="ohne=- zentrumC=guard:zentrum;centre:1 zentrum8=guard:zentrum;centre:0.8 aI=guard:aussen;inside:0 aT=guard:aussen;tight:1 aL=guard:aussen;inside:0;tight:1 aIn=guard:aussen;loose:1;tight:1"
for t in 4 8; do for p in sportplatz hinterhof halle rasenplatz; do ./lauf.sh /tmp/claude-0/s/856900208832/scratchpad/regie/b2 $p $t 4 $V; done; done
