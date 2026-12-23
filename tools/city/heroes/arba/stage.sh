#!/bin/sh
# Builds all five models and puts them in a private copy of the game, leaving the shared city alone.
cd "$(dirname "$0")/../../../.." || exit 1
tools/city/heroes/arba/make.sh "$@" 2>&1 | grep -v path-grid
GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/quad-kit/stage.ts "$@" 2>&1 | grep -v Warn | cut -c1-160 | grep "check\|rror"
