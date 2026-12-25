const {fs,sharp,ff}=require('../../../../4K/work/common.cjs')
const {execFileSync}=require('child_process')
const assert = require('assert')
const run=args=>execFileSync(ff,['-loglevel','error',...args])
const preview=fs.readFileSync('AIRON-Preview.html','utf8')
;(async()=>{
for(const [name,title,h,id,seek] of require('../panels.json')){
 const i=name.slice(0,2)
 if(!['01','03','04','05','06','15','16','18'].includes(i))continue
 const filename=name+(id==='still'?'.jpg':'.mp4')
 const media='Behance/'+filename
 const size=fs.statSync(media).size
 assert(size<100e6)
 assert(preview.includes(fs.readFileSync('source/lite/'+filename).toString('base64')))
 console.log(filename, size,'embedded preview OK')
 if(id==='still')continue
 const count=run(['-i',media,'-c:v','copy','-f','framehash','-']).toString().split('\n').filter(x=>x.startsWith('0,')).length
 const a=run(['-ss',String(seek),'-i',media,'-frames:v','1','-vf','scale=320:180:in_color_matrix=bt709:flags=area,format=rgb24','-f','rawvideo','-'])
 const b=await sharp('Posters/'+name+'.jpg').resize(320,180,{fit:'fill'}).removeAlpha().raw().toBuffer()
 assert.equal(a.length,b.length)
 const bias=[0,0,0]
 let err=0
 for(let j=0;j<a.length;j++){let diff=a[j]-b[j];err+=Math.abs(diff);bias[j%3]+=diff}
 console.log('frames',count,'poster MAE', (err/a.length).toFixed(2),'bias',bias.map(v=>(3*v/a.length).toFixed(2)))
}
})()
