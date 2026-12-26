#!/bin/bash
cd "$(dirname "$0")"; for e in 1 0; do for p in 0 1 2 3; do printf '%s\0' $PWD/f2 $e sicher $p 48; done; done | xargs -0 -P4 -n5 node tests2.mjs; date +%T
