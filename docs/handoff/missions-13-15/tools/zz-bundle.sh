#!/bin/bash
# tools/zz-bundle.sh "<command>" "<command>" ...: three at a time, answers in order. First the checksum of the buildings on this machine (plaza of 13: 6c0f61d8).
echo "buildings $( (sha256sum assets/built/city/buildings/index.json 2>/dev/null || shasum -a 256 assets/built/city/buildings/index.json) | cut -c1-8), $(getconf _NPROCESSORS_ONLN) processors"
echo "plaza $( (sha256sum assets/built/city/buildings/heroes/west-elliott-b.mesh 2>/dev/null || shasum -a 256 assets/built/city/buildings/heroes/west-elliott-b.mesh) | cut -c1-8) (new: 4c9429b5), $(cat "$(readlink -f assets/built 2>/dev/null)/../../tools/cloud/inputs.json" 2>/dev/null | grep -A4 '"core"' | grep -o "cloud-inputs-[0-9-]*")"
export N="node --experimental-strip-types --no-warnings"; d=$(mktemp -d); i=100
for c in "$@"; do
  while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 1; done
  i=$((i + 1)); ( echo "== $c"; eval "$c"; echo "== code $?" ) > "$d/$i" 2>&1 &
done
wait; cat "$d"/*
if grep -q '^== code [^0]' "$d"/*; then exit 1; fi
