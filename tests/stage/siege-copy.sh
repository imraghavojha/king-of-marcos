#!/bin/sh
# sh tests/stage/siege-copy.sh   Freezes the last commit with the siege of mission 13 on top into /tmp/siege-copy, so that a run does
# not stop on somebody's half-saved file. In the copy, seed 1301 begins on the garage roof with the tower fourteen seconds away and
# plays the whole moment by itself: it rams, stands for a while and goes over.
set -e
root=$(pwd); copy=${SIEGE_COPY:-/tmp/siege-copy}
if [ ! -f $copy/.commit ] || [ "$(cat $copy/.commit)" != "$(git rev-parse HEAD)" ]; then mkdir -p $copy; git archive HEAD | tar -x -C $copy; git rev-parse HEAD > $copy/.commit; fi
for d in node_modules refs; do [ -e $copy/$d ] || ln -s $root/$d $copy/$d; done
mkdir -p $copy/assets; [ -e $copy/assets/built ] || ln -s $root/assets/built $copy/assets/built
for f in content/missions/13-bus-loop src/client/stage/siege src/client/stage/bowl src/client/render; do mkdir -p $copy/$f; cp -R $root/$f/. $copy/$f/; done
for f in src/client/stage/index.ts src/client/stage/missions/13.ts; do cp $root/$f $copy/$f; done
mkdir -p $copy/tests/stage; cp $root/tests/stage/siege-* $copy/tests/stage/
grep -q cacheDir $copy/vite.config.ts || sed -i '' "s|export default defineConfig({|export default defineConfig({ cacheDir: '$copy/.vite',|" $copy/vite.config.ts
grep -q 'seed === 1301' $copy/src/client/core/solo-worker.ts || sed -i '' "s|    postMessage({ type: 'ready' });|    if (data.config.seed === 1301) (await import('../../../tests/stage/siege-play.ts')).play(sim);\\
    postMessage({ type: 'ready' });|" $copy/src/client/core/solo-worker.ts
echo "$copy at $(cut -c1-8 $copy/.commit)"
