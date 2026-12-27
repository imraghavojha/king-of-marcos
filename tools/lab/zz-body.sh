set -eu
m=$1
if [ "$m" = 03 ];then
 node --test --experimental-strip-types tests/missions/dine-in*.test.ts
fi
node --experimental-strip-types tools/lab/zz-m3.mjs "$m" 1
cp tools/lab/zz-start/0.mjs content/missions/01-quiet-hours/index.ts
rm -f content/missions/02-toll-road/fittings.ts
cp tools/lab/zz-start/2.mjs content/missions/02-toll-road/index.ts
rm -f content/missions/03-dine-in/fittings.ts
cp tools/lab/zz-start/4.mjs content/missions/03-dine-in/index.ts
cp tools/lab/zz-start/5.mjs content/missions/03-dine-in/places.ts
rm -f content/missions/04-new-year/fittings.ts
cp tools/lab/zz-start/7.mjs content/missions/04-new-year/index.ts
rm -f content/missions/06-home-court/fittings.ts
cp tools/lab/zz-start/9.mjs content/missions/06-home-court/index.ts
rm -f content/missions/07-high-water/fittings.ts
cp tools/lab/zz-start/11.mjs content/missions/07-high-water/index.ts
rm -f content/missions/08-command-performance/fittings.ts
cp tools/lab/zz-start/13.mjs content/missions/08-command-performance/index.ts
cp tools/lab/zz-start/14.mjs content/missions/10-epiphany/index.ts
cp tools/lab/zz-start/15.mjs content/missions/12-quiet-floor/index.ts
cp tools/lab/zz-start/16.mjs content/missions/14-office-hours/index.ts
cp tools/lab/zz-start/17.mjs content/missions/16-first-day/index.ts
cp tools/lab/zz-start/18.mjs src/client/core/game.ts
cp tools/lab/zz-start/19.mjs src/client/stage/missions/02.ts
cp tools/lab/zz-start/20.mjs src/client/stage/missions/03.ts
cp tools/lab/zz-start/21.mjs src/client/stage/missions/04.ts
cp tools/lab/zz-start/22.mjs src/client/stage/missions/06.ts
cp tools/lab/zz-start/23.mjs src/client/stage/missions/07.ts
cp tools/lab/zz-start/24.mjs src/client/stage/missions/08.ts
cp tools/lab/zz-start/25.mjs src/shared/city-load.ts
rm -f src/shared/fitting-sizes.ts
rm -f src/shared/fittings.ts
rm -f src/shared/landmark-fittings.ts
rm -f src/shared/landmark-sizes.ts
cp tools/lab/zz-start/30.mjs src/sim/index.ts
cp tools/lab/zz-start/31.mjs src/sim/mission.ts
cp tools/lab/zz-start/32.mjs src/sim/structures.ts
cp tools/lab/zz-start/33.mjs src/sim/world.ts
node --experimental-strip-types tools/lab/zz-m3.mjs "$m" 0
