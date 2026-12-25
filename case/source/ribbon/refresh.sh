set -euo pipefail
cd "$(dirname "$0")/../.."
source source/ribbon/paths.sh
"$FF" -v error -xerror -i source/ribbon/square-strip.mp4 -vf 'fps=1/4,scale=1024:-2,tile=1x4' -frames:v 1 -q:v 2 -y source/ribbon/check.jpg
node source/build-media.cjs 18
node source/lite.cjs 18
node source/assemble.cjs
node source/overview.cjs --reuse-text >source/ribbon/overview.log
shasum -c source/ribbon/kept.sha1 >source/ribbon/kept.log
node <<'NODE'
const fs=require('fs')
for(const f of ['AIRON.html','AIRON-Behance.html','AIRON-Preview.html']){
 const s=fs.readFileSync(f,'utf8')
 if(!s.includes(f==='AIRON-Preview.html'?fs.readFileSync('source/lite/18-ribbon.mp4').toString('base64'):'Behance/18-ribbon.mp4'))throw Error(f)
}
NODE
"$FF" -hide_banner -i Behance/18-ribbon.mp4 2>&1 |grep -E 'Duration|Stream' || true
