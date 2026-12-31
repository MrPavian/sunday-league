#!/bin/bash
for v in "24 p75B halle ascheplatz rasenplatz sportplatz grossfeld" "25 p75C halle ascheplatz rasenplatz sportplatz grossfeld" "26 p75D sportplatz grossfeld"; do set -- $v; r=$1; a=$2; shift 2; L=""; for p in "$@"; do L="$L $p=shape:stuermer_fallen"; done
  /tmp/claude-0/s/856900208832/scratchpad/w/nachmessen.sh /tmp/claude-0/s/856900208832/scratchpad/messen/probe$r /tmp/claude-0/s/856900208832/scratchpad/messen/$a 30000 6 4 $L; done
