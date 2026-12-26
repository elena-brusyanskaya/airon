set -eo pipefail
enc=(-an -c:v libx264 -threads 6 -preset veryfast -crf 12 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -movflags +faststart)
"$FF" -loglevel error -y -i ../../v5/case/Behance/12-services.mp4 -framerate 30 -i source/service.png -filter_complex '[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];[0:v]crop=2562:1440:1278:144[fg];[bg][fg]overlay=1278:144:shortest=1:format=yuv420,setsar=1' "${enc[@]}" Behance/11b-services.mp4
echo comfort
node source/curves.cjs | "$FF" -loglevel error -y -f rawvideo -s 1920x2160 -framerate 60 -pix_fmt rgba -i - -framerate 60 -i source/brand.png -filter_complex '[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];[0:v]scale=out_color_matrix=bt709,format=yuv420p[fg];[fg][bg]hstack=inputs=2:shortest=1,setsar=1' "${enc[@]}" Behance/15-identity.mp4
echo identity