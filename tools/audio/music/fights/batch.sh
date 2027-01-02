#!/bin/sh
# Run from the checkout root. Only one heavy lane entry can be active at a time.
set -eu
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=tools/audio
root="$HOME/.t3/king-of-marcos-assets/sound/fights"
py="$HOME/.cache/kingofmarcos-audio/venv/bin/python"
mkdir -p "$root"
mkdir "$root/batch.lock" || { echo 'Check existing batch.lock/pid and running processes before retrying.' >&2; exit 1; }
echo $$ > "$root/batch.lock/pid"
trap 'rm -f "$root/batch.lock/pid"; rmdir "$root/batch.lock"' EXIT
exec >> "$root/render.log" 2>&1
part() {
    echo "$(date) queued $*"
    tools/heavy.sh gtimeout -k 10s 19m "$@"
    echo "$(date) done $*"
}
render() {
    pending=''
    for cue in "$@"; do
        if [ ! -s "$root/music/$cue/bank.json" ] || [ -L "$root/pack/medium-high/$cue.bin" ] || [ ! -s "$root/pack/low/$cue.bin" ]; then
            pending="$pending $cue"
        fi
    done
    if [ -n "$pending" ]; then
        # All cue names are fixed, single words below.
        part "$py" -m music.fights.render $pending
    fi
}
render combat approach champion
render chase herald archivist
render captains king stadium
part "$py" tools/audio/soundpack.py "$root/pack"
part "$py" -m music.fights.listen
