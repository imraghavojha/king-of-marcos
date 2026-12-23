#!/bin/sh
# Build a batch in one low-priority slot. Optionally refresh the shared city.
set -eu
if [ "${1:-}" != "--in-slot" ]; then
    exec tools/heavy.sh sh "$0" --in-slot "$@"
fi
shift
city=false
if [ "${1:-}" = --city ]; then city=true; shift; fi
if [ "$#" -eq 0 ]; then
    set -- strip-tapo strip-burger strip-drive strip-chicken strip-coffee strip-stripes strip-exxen \
        strip-quinta strip-quality strip-university lake-hall lake-landing lake-ticket river-center river-hire
fi
mkdir -p refs/shots/strip
node --experimental-strip-types tools/city/heroes/strip-kit/forecourts.mjs
for name in "$@"; do
    case "$name" in
        strip-*|lake-*|river-*) ;;
        *) echo "Unknown district $name" >&2; exit 1;;
    esac
    log="refs/shots/strip/$name.log"
    /Applications/Blender.app/Contents/MacOS/Blender -b -t 3 --python-exit-code 1 \
      --python "tools/city/heroes/$name/model.py" > "$log" 2>&1 || { tail -20 "$log"; exit 1; }
done
node --experimental-strip-types tools/city/buildings/hero.ts build "$@"
if $city; then
    node --experimental-strip-types tools/city/heroes/strip-kit/bake.mjs
    node --experimental-strip-types tools/city/buildings/compile.ts
    node --experimental-strip-types tools/city/heroes/strip-kit/routes.mjs
fi
