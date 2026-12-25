set -euo pipefail
source paths.sh
function prepare_video(){
 echo "$1"
 "$FF" -v error -y -i "$2" -an -vf "scale=$3:$4:flags=lanczos+accurate_rnd,format=rgb24" -fps_mode passthrough -f rawvideo "$1.bin"
}
prepare_video hero "$MEDIA/hero.mp4" 1131 636
prepare_video orbit "../../../../4K/work/raw/orbit.mp4" 818 460
prepare_video comfort "../../../../4K/work/raw/comfort.mp4" 961 540
prepare_video light "../../../../4K/Chiaroscuro/AIRON-Chiaroscuro-Dolly-128-4K.mp4" 818 460
ls -l *.bin
prepare_video menu "../../../../4K/Menu-Open/AIRON-Menu-Open-Mobile.mp4" 250 540
