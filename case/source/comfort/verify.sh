set -euo pipefail
cd "$(dirname "$0")/../.."
FF=/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1
"$FF" -v error -i source/comfort/final.mp4 -vf "fps=1,scale=520:-2:flags=lanczos+accurate_rnd+full_chroma_int,format=rgb24,tile=2x5:padding=3" -frames:v 1 -y source/comfort/verified.png
node source/comfort/check.cjs source/comfort/final.mp4
info=$("$FF" -hide_banner -i source/comfort/final.mp4 -frames:v 1 -f null - 2>&1)
echo "$info" |grep -E 'Duration|Stream'
grep -q '3840x1726.*30 fps' <<< "$info"
