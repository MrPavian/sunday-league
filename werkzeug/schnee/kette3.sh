cd /tmp/claude-0/s/856900208832/scratchpad/w/schnee
while pgrep -f "[k]ette2.sh" >/dev/null; do sleep 3; done
for p in rasenplatz ascheplatz; do ./lauf.sh /tmp/claude-0/s/856900208832/scratchpad/regie/v175a $p 5 4 roll1.9+auf0.6+holp1.4+kraft1.15+dosis0.3 ohne roll1.9+auf0.6+holp1.4+kraft1.15; done
bash /tmp/claude-0/s/856900208832/scratchpad/w/lenk/kette.sh
