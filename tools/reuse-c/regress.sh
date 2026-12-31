#!/bin/bash
set -eu
mkdir -p reports/reuse-c
for hand in ray-state area state; do
  KOM_HAND=$hand sh tools/reuse-c/check.sh tests/sim/offers.test.ts >"reports/reuse-c/$hand-offers.log" 2>&1 || true
done
for lens in ours controls player arm phantom; do
  KOM_LENS=$lens sh tools/reuse-c/check.sh tests/core/sight.test.ts >"reports/reuse-c/$lens-sight.log" 2>&1 || true
done
