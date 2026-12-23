#!/bin/sh
set -eu
for a in "$@"; do
    case "$a" in
        strip) sky='weather=rain&hour=21.4&wetness=1';;
        lake) sky='weather=fog&hour=7.48';;
        sewell) sky='weather=storm&hour=15.5&wetness=1';;
    esac
    out="refs/shots/$a/${BENCH_OUT:-bench}"
    mkdir -p "$out"
    node --input-type=module - "$a" "$out" <<'JS'
import {writeFileSync} from 'node:fs'
const views={
strip:[[[2647,-30.6,-345],[2657,-29.5,-336]],[[2656,-30.6,-336],[2662,-31,-332]],[[2660,-30.6,-332],[2666,-31,-326]]],
lake:[[[827,-37.2,-493],[846,-31,-543]],[[842,-37.2,-504],[846,-31,-543]],[[863,-37.2,-509],[853,-31,-541]]],
sewell:[[[441.59,-39.1,121.62],[454,-39.87,142]],[[450.4,-37.9,132.88],[457,-40,148]],[[458,-39.1,148],[451,-40,165]]]
}
writeFileSync(process.argv[3]+'/flight.json',JSON.stringify(views[process.argv[2]].map(([at,to])=>({at,to}))))
JS
    npm run bench -- --query "only=render,terrain,buildings,vegetation&$sky" --frames 90 --tiers "${TIERS:-low,high}" --path "$out/flight.json" --out "$out" > "$out/run.log" 2>&1 || { tail -22 "$out/run.log"; exit 1; }
    grep -E 'webgpu|all passes|budget|ERROR' "$out/run.log" || true
done
