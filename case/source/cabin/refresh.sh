set -euo pipefail
cd "$(dirname "$0")/../.."
export NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
FF=/private/tmp/airon4k-python/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1

node source/build-media.cjs 08
node source/lite.cjs 08
node source/assemble.cjs
node source/overview.cjs --reuse-text >source/cabin/overview.log
shasum -c source/kept-08.sha1 >source/cabin/kept.log
node <<'NODE'
const fs=require('fs')
for(const f of ['AIRON.html','AIRON-Behance.html','AIRON-Preview.html']){
 const s=fs.readFileSync(f,'utf8')
 if(!s.includes(f==='AIRON-Preview.html'?fs.readFileSync('source/lite/08-cabin.mp4').toString('base64'):'Behance/08-cabin.mp4'))throw Error(f)
}
NODE
"$FF" -hide_banner -i Behance/08-cabin.mp4 2>&1 |grep -E 'Duration|Stream' || true
