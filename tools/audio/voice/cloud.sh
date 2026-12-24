#!/bin/sh
# The calm voices on a machine without a graphics chip, from what GitHub and PyPI have. Needs uv and Python 3.12 (misaki does not know 3.13 yet), 2 GB of disk.
# tools/audio/voice/cloud.sh DIR IDS    DIR for programs, models and takes; IDS a file with one line name per row, from voice/script.py. Then voice/cloud.py bundle.
set -e; D=$1; IDS=$2; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$D/kokoro" "$D/whisper" "$D/takes"
[ -x "$D/venv/bin/python" ] || { uv venv -q -p 3.12 "$D/venv"; uv pip install -q -p "$D/venv/bin/python" onnxruntime misaki==0.9.4 spacy num2words phonemizer-fork espeakng-loader librosa soundfile scipy sherpa-onnx https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl; uv pip install -q -p "$D/venv/bin/python" --no-deps kokoro-onnx; }
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "$D/kokoro/$f" ] || { curl -fsSL -o "$D/kokoro/$f.part" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"; mv "$D/kokoro/$f.part" "$D/kokoro/$f"; }; done
W=sherpa-onnx-whisper-small.en; [ -d "$D/whisper/$W" ] || { curl -fsSL -o "$D/whisper/w.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$W.tar.bz2"; mkdir -p "$D/whisper/part"; tar xjf "$D/whisper/w.tar.bz2" -C "$D/whisper/part"; mv "$D/whisper/part/$W" "$D/whisper/$W"; }
export KOM_KOKORO="$D/kokoro" KOM_WHISPER="$D/whisper/$W" KOM_AUDIO_CACHE="$D/takes" OMP_NUM_THREADS=1; N=$(nproc)
i=0; while [ $i -lt "$N" ]; do "$D/venv/bin/python" -W ignore "$HERE/plain.py" "$IDS" --part $i/$N & i=$((i + 1)); done; wait
i=0; while [ $i -lt "$N" ]; do "$D/venv/bin/python" -W ignore "$HERE/hear.py" --part $i/$N & i=$((i + 1)); done; wait
"$D/venv/bin/python" -W ignore "$HERE/hear.py" sum
