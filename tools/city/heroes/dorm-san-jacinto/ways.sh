#!/bin/sh
# Which named places have only one way in? ways.sh dorm-san-jacinto x,y,z(local start) [--without set]
cd "$(dirname "$0")/../../../.." || exit 1
slug=$1; from=$2; shift 2
set -- $(python3 - "$slug" "$from" <<'P'
import sys, json
sys.path.insert(0, "tools/city/heroes/science-kit"); from views import world
slug, p = sys.argv[1], [float(v) for v in sys.argv[2].split(",")]
info = json.load(open(f"tools/city/heroes/{slug}/hero.json")); c = [world(slug, (x, y, 0)) for ring in info["footprints"] for x, y in ring]
print(",".join(str(round(v)) for v in (min(q[0] for q in c) - 14, min(q[2] for q in c) - 14, max(q[0] for q in c) + 14, max(q[2] for q in c) + 14)), ",".join(map(str, world(slug, p))))
P
) "$@"
GAME_ROOT=${GAME_ROOT:-/tmp/king-of-marcos-science} exec tools/heavy.sh node --experimental-strip-types --no-warnings tools/city/heroes/dorm-san-jacinto/ways.ts "/tmp/$slug-places.json" "$@"
