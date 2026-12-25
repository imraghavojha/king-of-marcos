#!/bin/zsh
# A private copy of the game in /tmp/king-of-marcos-plants (or $STAGE): links to the checkout, but its own vegetation code and plant files.
#   tools/models/vegetation/stage.sh            make it, or bring the links up to date
#   tools/models/vegetation/stage.sh publish    publish the plants, not the code
# Then: GAME_ROOT=/tmp/king-of-marcos-plants GAME_CACHE=/tmp/king-of-marcos-plants-cache node tools/bench/shot.mjs ...
set -e
root=${0:A:h:h:h:h}; stage=${STAGE:-/tmp/king-of-marcos-plants}
if [[ $1 == publish ]]; then
  # Shapes and pictures are copied. What stands where is not: others publish houses meanwhile, so the rule is applied to the list that is live now.
  rsync -a --delay-updates --include='plants.*' --include='foliage_*' --include=textures.json --exclude='*' $stage/assets/built/vegetation/ $root/assets/built/vegetation/
  node --no-warnings $root/tools/models/vegetation/planted.mjs; echo published; exit
fi
links() { mkdir -p $2; for f in $1/*(DN); do n=${f:t}; [[ " $3 " == *" $n "* || -e $2/$n ]] || ln -s $f $2/$n; done; }
links $root $stage "assets src .git dist"
links $root/assets $stage/assets built
links $root/assets/built $stage/assets/built "vegetation city"
# The city is a copy of its own (a clone, it takes no space). As a link it let a test write into the live game.
[[ -L $stage/assets/built/city ]] && rm $stage/assets/built/city
for part in buildings ground; do [[ -d $stage/assets/built/city/$part ]] || { mkdir -p $stage/assets/built/city; cp -Rc $root/assets/built/city/$part $stage/assets/built/city/; }; done
[[ -d $stage/assets/built/vegetation ]] || cp -Rc $root/assets/built/vegetation $stage/assets/built/
# Links to code keep their own address in the page, so every folder on the way to vegetation has to be a real one.
links $root/src $stage/src client
links $root/src/client $stage/src/client world
links $root/src/client/world $stage/src/client/world vegetation
[[ -d $stage/src/client/world/vegetation ]] || cp -Rc $root/src/client/world/vegetation $stage/src/client/world/
echo $stage
