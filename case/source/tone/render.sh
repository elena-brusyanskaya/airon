#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")/../.."
export FF=${FF:-/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1}
export CLANG_MODULE_CACHE_PATH=/private/tmp/airon-turn-module-cache
out=$PWD/source/tone
work=$(mktemp -d /private/tmp/airon-grade.XXXXXX)
echo "$work"
CXX=(clang++ -fblocks -std=c++17 -O3 -ffast-math -I"$out" -include grade.h)
args=(-an -c:v libx264 -threads 6 -pix_fmt yuv420p -preset fast -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -movflags +faststart)
rgb='scale=iw:ih:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p'
raw=(-v error -f rawvideo -pix_fmt rgb24)
case "$1" in
06)
 cd source/turn
 node hangar.cjs
 "${CXX[@]}" turn.cpp -o "$work/turn"
 "$work/turn" | "$FF" -y "${raw[@]}" -s 3840x2160 -framerate 60 -i - -vf "$rgb" "${args[@]}" -crf 13 -g 240 -sc_threshold 0 -x264-params 'aq-mode=3:aq-strength=0.7:deblock=-1,-1' -stats "$out/06.mp4" 2>"$out/06.log"
 ;;
05)
 "${CXX[@]}" "$out/stream.cpp" -o "$work/filter"
 "$FF" -v error -i source/turn/AIRON-PC24-Light-4K.png -pix_fmt rgb24 -f rawvideo - | "$work/filter" 6 3840 2160 > "$work/studio.rgb"
 cd ../../Mockups/AIRON-Orbit/source
 sed -e "s|steady/studio.rgb|$work/studio.rgb|" -e '/const float knots/,/^ mt19937/{ /mt19937/!d; }' -e 's/float f=value\*(1.19f-.00115f\*value)\*col\[c\];/float f=mixf(value*(1.19f-.00115f*value)*col[c],value*.985f-black[c],lit);/' relaxed.cpp > "$work/orbit.cpp"
 "${CXX[@]}" -I. "$work/orbit.cpp" -o "$work/orbit"
 "$FF" -v error -i ../../../4K/Masters/06-flight.mp4 -vf 'scale=1920:1080:flags=lanczos+accurate_rnd' -f rawvideo -pix_fmt rgb24 - | "$work/orbit" | "$FF" -y "${raw[@]}" -s 3840x2160 -framerate 30 -i - -vf "$rgb" "${args[@]}" -crf 11 -g 480 -sc_threshold 0 -x264-params 'aq-mode=3:aq-strength=0.82:no-dct-decimate=1:mbtree=0:qcomp=0.8:zones=0,0,q=11/455,455,q=11' -force_key_frames 'expr:eq(n,455)' -stats "$out/05.mp4" 2>"$out/05.log"
 bash relaxed-loop.sh "$out/05.mp4"
 ;;
01)
 cd ../../Mockups/Cover-Penumbra/slower
 sed -e 's/memcpy(frame,base,sizeof(frame));/if(n<117 || n>=238){static const Airon::Profile grade(1);float a=n<117?1-ease(n,95,117):ease(n,238,246);for(int j=0;j<2100*1281;j++)grade.pixel((B*)ui+3*j,j,a);}memcpy(frame,base,sizeof(frame));/' hover.cpp > "$work/cover.cpp"
 "${CXX[@]}" -I. "$work/cover.cpp" -o "$work/cover"
 "$FF" -v error -framerate 30 -start_number 0 -i shots/%03d.jpg -f rawvideo -pix_fmt rgb24 - | "$work/cover" | "$FF" -y "${raw[@]}" -s 4096x3072 -framerate 30 -i - -vf "$rgb" "${args[@]}" -crf 15 -maxrate 63M -bufsize 52M -g 300 -keyint_min 300 -sc_threshold 0 -x264-params 'aq-mode=3:aq-strength=0.84:deblock=-1,-1:mbtree=0' -stats "$out/01.mp4" 2>"$out/01.log"
 ;;
03)
 "${CXX[@]}" "$out/stream.cpp" -o "$work/filter"
 if [[ ${REUSE_INTRO:-0} != 1 ]];then node source/hero/intro.cjs;fi
 "$FF" -v error -i '../../../AIRON Hero Neutral/AIRON-Hero-Neutral.mp4' -vf 'scale=in_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=rgb24' -f rawvideo - | "$work/filter" 3 1920 1080 | "$FF" -y "${raw[@]}" -s 1920x1080 -framerate 30 -i - -framerate 30 -i '/private/tmp/airon-open/%d.png' -filter_complex '
 [0:v]fps=270/13:round=near,settb=1/30,setpts=N,crop=1904:1071:8:4:exact=1,scale=3840:2160:out_color_matrix=bt709:flags=lanczos+accurate_rnd,setsar=1,format=yuv420p,fps=30,tpad=start_mode=clone:start=80:stop_mode=clone:stop=2[film];
 [1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[ui];
 [film][ui]overlay=0:0:format=yuv420:repeatlast=1,scale=3000:1688:flags=lanczos+accurate_rnd,pad=3840:2160:420:236:color=0xE8EDF3,setsar=1' -frames:v 350 "${args[@]}" -crf 13 -stats -r 30 "$out/03.mp4" 2>"$out/03.log"
 ;;
04)
 "${CXX[@]}" "$out/stream.cpp" -o "$work/filter"
 "$FF" -v error -i ../../v4/source/04-navigation.png -pix_fmt rgb24 -f rawvideo - | "$work/filter" 41 3840 2160 > "$work/bag.rgb"
 "$FF" -v error -i ../../4K/Menu-Neutral/AIRON-Menu-Neutral-4K.mp4 -frames:v 120 -vf 'scale=1920:2160:in_color_matrix=bt709:flags=lanczos+accurate_rnd,format=rgb24' -f rawvideo - | "$work/filter" 4 1920 2160 | "$FF" -y "${raw[@]}" -s 1920x2160 -framerate 30 -i - -f rawvideo -pix_fmt rgb24 -s 3840x2160 -framerate 30 -i "$work/bag.rgb" -filter_complex '[1:v]crop=1920:2160:0:0,tpad=stop_mode=clone:stop=-1[left];[left][0:v]hstack=shortest=1,scale=iw:ih:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p' -frames:v 120 "${args[@]}" -crf 13 -stats "$out/04.mp4" 2>"$out/04.log"
 ;;
15|16)
 "${CXX[@]}" "$out/stream.cpp" -o "$work/filter"
 "$FF" -v error -i "source/fig/$(($1-4)).png" -vf 'crop=3840:2160:0:0,format=rgb24' -f rawvideo - | "$work/filter" "$1" 3840 2160 | "$FF" -y "${raw[@]}" -s 3840x2160 -i - -frames:v 1 "$out/$1.png"
 ;;
18)
 cd source/ribbon
 source paths.sh
 export MEDIA="$PWD/$MEDIA"
 sed -e '/^source paths.sh/d' -e "s|../../../../4K/|$PWD/../../../../4K/|g" decode.sh > "$work/decode.sh"
 cp *.inc *.png *.cjs *.cpp "$work/"
 cd "$work"
 "${CXX[@]}" color.cpp -o color
 "${CXX[@]}" "$out/stream.cpp" -o filter
 if [ -n "${RIBBON_CACHE:-}" ]; then
   for file in menu.bin hero.bin orbit.bin contacts.bin services.rgb light.bin; do ln -s "$RIBBON_CACHE/$file" "$file";done
 else
   bash decode.sh
   node contact.cjs
   ./color
 fi
 node prepare.cjs
 ./filter 3 1131 636 <hero.bin >plane.rgb
 ./filter 4 250 540 <menu.bin >graded-menu.bin
 sed -i '' 's/menu("menu.bin"/menu("graded-menu.bin"/; /Clip contacts/i\
 Airon::Profile cards(16);for(int i=0;i<637;i++)for(int j=0;j<560;j++)cards.pixel(track[i]+3*(4+j),i*560+j);
 ' ribbon.cpp
 "${CXX[@]}" ribbon.cpp -o ribbon
 ./ribbon | "$FF" -y "${raw[@]}" -s 3840x732 -framerate 60 -i - -vf "$rgb" "${args[@]}" -crf 13 -g 240 -sc_threshold 0 -x264-params 'aq-mode=3:aq-strength=0.7:deblock=-1,-1' -stats "$out/18.mp4" 2>"$out/18.log"
 ;;
esac
