#!/bin/bash
while [ ! -f /tmp/claude-0/s/856900208832/scratchpad/messen/p75n/fertig ]; do sleep 15; done
/tmp/claude-0/s/856900208832/scratchpad/w/nachmessen.sh /tmp/claude-0/s/856900208832/scratchpad/messen/probe24 /tmp/claude-0/s/856900208832/scratchpad/messen/p75g60 60000 6 4 "grossfeld=-"
/tmp/claude-0/s/856900208832/scratchpad/w/nachmessen.sh /tmp/claude-0/s/856900208832/scratchpad/messen/probe24 /tmp/claude-0/s/856900208832/scratchpad/messen/p75g30 30000 6 4 "grossfeld=-"
