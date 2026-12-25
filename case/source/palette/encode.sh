#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
FF=${FF:-/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1}
args=(-an -c:v libx264 -preset fast -threads 6 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -g 315 -sc_threshold 0)
"$FF" -v error -stats -y -framerate 30 -i frames/%03d.png -filter_complex "[0:v]split=2[master][small];[master]scale=3840:2378:flags=accurate_rnd:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p[m];[small]scale=1920:1190:flags=lanczos+accurate_rnd:in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1,format=yuv420p[s]" -map '[m]' "${args[@]}" -crf 11 ../AIRON-Palette-4K.mp4 -map '[s]' "${args[@]}" -crf 12 ../AIRON-Palette-Web.mp4
