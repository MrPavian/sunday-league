#!/bin/bash
# Karrieretests mit eingeschalteten Lebenswegen, ein Durchlauf auf der Kopie (platz und headers bleiben GitHub)
cd /tmp/claude-0/s/856900208832/scratchpad/messen/leb1 && F=$(grep -l "createCareer\|career/" tests/*.test.js | grep -v "platz.test\|headers.test") && npx vitest run $F --reporter=verbose > /tmp/claude-0/s/856900208832/scratchpad/messen/leb1_tests.txt 2>&1
echo fertig >> /tmp/claude-0/s/856900208832/scratchpad/messen/leb1_tests.txt
