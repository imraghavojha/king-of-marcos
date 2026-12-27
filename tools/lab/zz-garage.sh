#!/bin/sh
# Scratch: the garage judged by the seven kinds of player, three seeds, on this machine alone, and the ride with one and with four. zz-garage.sh <folder for the answers>
out=$1; mkdir -p "$out"; run="node --experimental-strip-types --no-warnings"
LAB_LANES=4 $run tools/lab/zz-garage.ts 1,2,3 > "$out/seen.txt" 2>&1
$run tools/lab/zz-ride.ts 1 1 2 3 > "$out/ride-1.txt" 2>&1 &
$run tools/lab/zz-ride.ts 4 1 > "$out/ride-4a.txt" 2>&1 &
$run tools/lab/zz-ride.ts 4 2 > "$out/ride-4b.txt" 2>&1 &
wait
