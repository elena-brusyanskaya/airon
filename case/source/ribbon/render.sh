set -eo pipefail
cd "$(dirname "$0")"
source paths.sh
work=${WORKDIR:-$(mktemp -d /private/tmp/airon-ribbon.XXXXXX)}
echo "$work"
src=$PWD
cp *.cpp *.inc *.png *.cjs "$work/"
export MEDIA="$PWD/$MEDIA"
sed -e '/^source paths.sh/d' -e "s|../../../../4K/|$PWD/../../../../4K/|g" decode.sh > "$work/decode.sh"
cd "$work"
export CLANG_MODULE_CACHE_PATH="$work/cache"
clang++ -std=c++17 -O3 -ffast-math -fblocks ribbon.cpp -o ribbon
clang++ -std=c++17 -O3 color.cpp -o color
bash decode.sh
node prepare.cjs
node contact.cjs
./color
./ribbon | "$FF" -y -v error -f rawvideo -s 3840x732 -framerate 60 -pix_fmt rgb24 -i - -vf "scale=3840:732:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p" -an -c:v libx264 -threads 6 -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -g 240 -sc_threshold 0 -x264-params "aq-mode=3:aq-strength=0.7:deblock=-1,-1" -crf 13 "$src/square-strip.mp4"
