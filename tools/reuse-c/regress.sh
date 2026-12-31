#!/bin/bash
set -eu
mkdir -p reports/reuse-c
status=0
for hand in ours area raw-ray-state ray state tree ray-state; do
  KOM_HAND=$hand sh tools/reuse-c/check.sh tests/sim/offers.test.ts >"reports/reuse-c/$hand-offers.log" 2>&1 || status=1
done
for lens in ours controls player arm phantom hybrid; do
  KOM_LENS=$lens sh tools/reuse-c/check.sh tests/core/sight.test.ts >"reports/reuse-c/$lens-sight.log" 2>&1 || status=1
done
exit "$status"
