cd /tmp/claude-0/s/856900208832/scratchpad/w/lenk
while pgrep -f "bash [k]ette3.sh" >/dev/null; do sleep 3; done
for p in sportplatz hinterhof halle rasenplatz; do ./lauf.sh /tmp/claude-0/s/856900208832/scratchpad/regie/b2 $p 8 4 "ohne=-" "zentrum8=guard:zentrum;centre:0.8"; cp erg/b2/$p/ohne-*.json erg/b3/$p/; done
echo fertig > kette4.fertig
