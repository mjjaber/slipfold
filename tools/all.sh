#!/bin/bash
# Every test of the simulation, side by side. Takes about ten seconds.
cd "$(dirname "$0")/.."; O=$(mktemp -d); for t in shapes feel clear course full casual cost "fuzz 5 8" "fuzz 91 8"; do set -- $t; (node tools/$1.mjs ${@:2} > "$O/$1$2" 2>&1; echo "$? $t" >> $O/codes) & [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait; sort $O/codes; grep -hE "FAIL|NaN|not done|broken" $O/*
