#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
FF=${FF:-/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1}
src="../../AIRON Hero Neutral"
# Trim the graded footage before compositing the original UI at its exact size.
"$FF" -hide_banner -v error -y -i "$src/AIRON-Hero-Neutral.mp4" -i "$src/work/ui.png" -filter_complex '
[0:v]fps=270/13:round=near,settb=1/30,setpts=N,crop=1904:1071:8:4:exact=1,scale=3840:2160:in_color_matrix=bt709:out_color_matrix=bt709:flags=lanczos+accurate_rnd,setsar=1,format=yuv420p[film];
[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[ui];
[film][ui]overlay=0:0:format=yuv420:repeatlast=1,scale=2880:1620:flags=lanczos+accurate_rnd,pad=3840:2160:480:270:color=0xEDF0F3,setsar=1' \
-frames:v 270 -an -c:v libx264 -preset fast -crf 13 -threads 6 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1 -movflags +faststart -r 30 source/hero/home.mp4
