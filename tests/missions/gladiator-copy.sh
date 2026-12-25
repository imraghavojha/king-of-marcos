#!/bin/sh
# sh tests/missions/gladiator-copy.sh   Freezes the last commit with Gladiator's own files on top into /tmp/gladiator-copy, so that
# other people's half-saved files cannot stop a run. GLADIATOR_COPY=/tmp/other puts it elsewhere while a film is running. Run the tools from inside it. Large folders are links to the shared ones.
set -e
root=$(pwd); copy=${GLADIATOR_COPY:-/tmp/gladiator-copy}
if [ ! -f $copy/.commit ] || [ "$(cat $copy/.commit)" != "$(git rev-parse HEAD)" ]; then
  mkdir -p $copy; git archive HEAD | tar -x -C $copy; git rev-parse HEAD > $copy/.commit
fi
for d in node_modules refs; do [ -e $copy/$d ] || ln -s $root/$d $copy/$d; done
mkdir -p $copy/assets; [ -e $copy/assets/built ] || ln -s $root/assets/built $copy/assets/built
mkdir -p $copy/tests/missions/b-footage
# What is mine.
for f in content/missions/04-new-year src/client/stage/bowl src/client/stage/siege tools/city/heroes/stadium; do mkdir -p $copy/$f; cp -R $root/$f/. $copy/$f/; done
for f in src/client/stage/stand.ts src/client/stage/arena.ts src/client/stage/missions/04.ts src/client/stage/missions/04-life.ts src/client/stage/missions/04-road.ts src/client/stage/film/banners.ts src/client/core/camera.ts src/client/ui/index.ts src/sim/duo.ts; do cp $root/$f $copy/$f; done
cp $root/tests/missions/gladiator* $copy/tests/missions/
grep -q cacheDir $copy/vite.config.ts || sed -i '' "s|export default defineConfig({|export default defineConfig({ cacheDir: '$copy/.vite',|" $copy/vite.config.ts
# Seed 777 begins at the tower, in the copy only.
grep -q 'seed === 777' $copy/src/client/core/solo-worker.ts || sed -i '' "s|    postMessage({ type: 'ready' });|    if (data.config.seed === 777) { const { startAt } = await import('../../lab/adapter.ts'); startAt(sim, 'The tower'); const { bowl } = await import('../../../content/missions/04-new-year/places.ts'); sim.s.players.forEach((p, i) => { p.position = bowl(-6 + i, 36, 0.3); }); }\\n    postMessage({ type: 'ready' });|" $copy/src/client/core/solo-worker.ts
echo "$copy at $(cut -c1-8 $copy/.commit)"
