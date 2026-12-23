#!/bin/zsh
# Downloads the CC0 bark and leaf scans. fetch.sh RAW_DIR
# Bark: polyhaven.com. Leaves: ambientcg.com. Both CC0.
set -e
raw=${1:A}; mkdir -p $raw
get() { [[ -s $2 ]] || curl -fsSL --max-time 120 -o $2 "$1"; }
for b in bark_willow_02 chinese_cedar_bark metasequoia_bark tree_bark_03 bark_brown_02 japanese_zelkova_bark palm_bark; do
  for m in Diffuse Displacement AO nor_gl; do
    case $m in Diffuse) f=diff;; Displacement) f=disp;; AO) f=ao;; nor_gl) f=nor_gl;; esac
    get "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/$b/${b}_${f}_1k.jpg" $raw/${b}_$m.jpg
  done
done
for s in 001 008 013 022 030; do
  get "https://ambientcg.com/get?file=LeafSet${s}_1K-JPG.zip" $raw/ls$s.zip
  [[ -d $raw/ls$s ]] || unzip -qo $raw/ls$s.zip '*.jpg' -d $raw/ls$s
done
