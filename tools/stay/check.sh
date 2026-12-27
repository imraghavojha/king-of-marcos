#!/bin/bash
set -eu
# Each JSON is an independent result including failures. Count 16 full games first.
seq 16 | xargs -P 3 -I% node --experimental-strip-types --no-warnings tools/stay/turn.mjs % 120 || status=$?
node --input-type=module -e '
import {readFileSync,readdirSync} from "node:fs";
const dir=process.env.OUT_DIR;
const rows=readdirSync(dir).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(readFileSync(dir+"/"+f)).summary);
if(rows.length!==16||rows.some(r=>r.turns!==40||r.t!==3600))throw Error("INCOMPLETE "+rows.length);
console.log("all 640 cycles complete");'
exit "${status:-0}"
