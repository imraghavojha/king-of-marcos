#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PYTHONNOUSERSITE=1
export PIP_DISABLE_PIP_VERSION_CHECK=1
export PIP_USER_AGENT_USER_DATA='{}'
if [ ! -x .venv/bin/python ]; then python3 -I -m venv .venv; fi
if ! cmp -s requirements.txt .venv/requirements.snapshot; then
  .venv/bin/python -I -m pip install -r requirements.txt
  cp requirements.txt .venv/requirements.snapshot
fi
for script in fetch city surveys terrain buildings transport scene overlay verify; do
  echo "Running $script"
  .venv/bin/python -I -u "$script.py"
done
