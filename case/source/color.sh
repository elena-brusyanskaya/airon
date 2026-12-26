set -eo pipefail
"$FF" -v error -y -i ../../Mockups/AIRON-Specifications/Stagger/AIRON-Specifications-Stagger-4K.mp4 -c copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1 -color_primaries bt709 -color_trc 13 -colorspace bt709 -movflags +faststart Behance/06-specifications.mp4
