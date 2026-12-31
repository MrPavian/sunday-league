cd /tmp/claude-0/s/856900208832/scratchpad/w/lenk
while pgrep -f "[k]ette2.sh" >/dev/null; do sleep 3; done
V="ohne=- aussen=guard:aussen aussenF=guard:aussen;lf:1 aussen2=guard:aussen;loose:2 aussen1=guard:aussen;loose:1 zentrum=guard:zentrum zentrumB=guard:zentrum;dw:0.78 zentrumC=guard:zentrum;centre:1"
for t in 4 8; do for p in sportplatz hinterhof halle rasenplatz; do ./lauf.sh /tmp/claude-0/s/856900208832/scratchpad/regie/b2 $p $t 4 $V; done; done
