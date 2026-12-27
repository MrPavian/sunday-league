#!/bin/bash
# spur.sh <dir> <Name> <n> [Start]: 4 Prozesse
cd "$(dirname "$0")"; for p in 0 1 2 3; do node spur.mjs $1 $PWD/g/g_$2_$p.json $p $3 ${4:-0} & done; wait
