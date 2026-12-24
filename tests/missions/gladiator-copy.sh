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
for f in content/missions/04-new-year content/missions/03-dine-in src/client/stage/bowl tools/city/heroes/stadium; do mkdir -p $copy/$f; cp -R $root/$f/. $copy/$f/; done
for f in src/client/stage/stand.ts src/client/stage/arena.ts src/client/stage/missions/04.ts; do cp $root/$f $copy/$f; done
cp $root/tests/missions/gladiator* $root/tests/missions/caught.test.ts $copy/tests/missions/
grep -q cacheDir $copy/vite.config.ts || sed -i '' "s|export default defineConfig({|export default defineConfig({ cacheDir: '$copy/.vite',|" $copy/vite.config.ts
echo "$copy at $(cut -c1-8 $copy/.commit)"
