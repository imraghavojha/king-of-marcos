#!/bin/sh
set -eu
# Compile map files away from the live scene. Do not rebake unchanged scans.
export GROUND_OUT="${GROUND_OUT:-refs/shots/terrain/v4/built}"
export GROUND_MAP_ONLY=1
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
exec tools/heavy.sh tools/geo/.venv/bin/python -u tools/city/ground/build.py
