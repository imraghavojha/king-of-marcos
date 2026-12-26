# zz-three.sh whole|under: the finder's three games on the newest joined state, with the whole mission 6 patch or without it and without my two small ones
# Its own folder: two orders on one machine wrote into the same files of /tmp and mixed their answers.
TT=$(mktemp -d); export TT
[ "$1" = whole ] || git apply -R tools/lab/zz-mine-e3c1.patch || exit 9
echo "state $1, board.ts $(cksum < content/missions/06-home-court/board.ts)"
for x in "1 1" "2 1" "1 4"; do set -- $x; npm run -s lab -- contact 06 --seed $1 --crew $2 --minutes 25 > $TT/g$1$2 2>&1 & done; wait
for x in 11 21 14; do echo "=== seed ${x%?} crew ${x#?}"; cat $TT/g$x; done
