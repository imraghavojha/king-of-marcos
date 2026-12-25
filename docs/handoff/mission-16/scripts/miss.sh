# miss.sh <seed> <habit...>: one game of the moments test, and the drawing and recording of what was missed come back in $OUT_DIR
s=$1; shift; mkdir -p "$OUT_DIR/r"; LAB_REPORTS="$OUT_DIR/r" npm run -s lab -- moments 16 --draw --seed $s --habit "$*"; du -sh "$OUT_DIR/r" >&2; find "$OUT_DIR/r" -type f | head -20
