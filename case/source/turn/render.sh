#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export CLANG_MODULE_CACHE_PATH=/private/tmp/airon-turn-module-cache
FF=${FF:-/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1}
node hangar.cjs
clang++ -std=c++17 -O3 -ffast-math -fblocks turn.cpp -o turn
if [[ ${1:-} == test ]]; then node test.cjs; exit; fi
./turn | "$FF" -y -hide_banner -loglevel error -stats -f rawvideo -s 3840x2160 -framerate 60 -pix_fmt rgb24 -i - -vf "scale=3840:2160:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p" -an -c:v libx264 -threads 6 -preset fast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1 -movflags +faststart -g 240 -sc_threshold 0 -x264-params "aq-mode=3:aq-strength=0.7:deblock=-1,-1" -crf 13 screen-turn.mp4 2>encode.log
