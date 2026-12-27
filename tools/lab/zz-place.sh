set -eu
target=content/missions/03-dine-in/places.ts
cp "$target" zz-original
for pair in '-2.44, -1.5' '-2.32, -1.16' '-4.5, -2' '-3.03, -2.17'; do
  echo "chair $pair"
  sed "s/-4.58, -1.2/$pair/" zz-original >"$target"
  node --experimental-strip-types --test --test-name-pattern 'the roof comes in|the pallet stops' tests/missions/dine-in{,-stock}.test.ts || true
done
