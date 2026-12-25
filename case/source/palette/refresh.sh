set -euo pipefail
cd "$(dirname "$0")/../.."
export NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
FF=/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1

node source/build-media.cjs 14
node source/lite.cjs 14
node source/assemble.cjs
node source/overview.cjs --reuse-text >source/palette/overview.log
shasum -c source/kept-14.sha1 >source/palette/kept.log
node <<'NODE'
const fs=require('fs')
for(const f of ['AIRON.html','AIRON-Behance.html','AIRON-Preview.html']){
 const s=fs.readFileSync(f,'utf8')
 if(!s.includes(f==='AIRON-Preview.html'?fs.readFileSync('source/lite/14-palette.mp4').toString('base64'):'Behance/14-palette.mp4'))throw Error(f)
}
NODE
"$FF" -hide_banner -i Behance/14-palette.mp4 2>&1 |grep -E 'Duration|Stream' || true
