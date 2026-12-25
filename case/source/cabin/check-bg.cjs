const {ff,sharp}=require('../../../4K/work/common.cjs')
const assert=require('node:assert/strict'), {execFileSync}=require('node:child_process')
async function check(file,scale,times){
 for(const sec of times){
 const samples=[600,2112,2848].map(x=>{
 const left=2*Math.floor(x*scale/2),top=2*Math.floor(790*scale/2)
 const buf=execFileSync(ff,['-v','error','-ss',String(sec),'-i',file,'-vf','crop=2:2:'+left+':'+top,'-frames:v','1','-f','rawvideo','-'])
 return [buf[0],buf[4],buf[5]]
 })
 console.log(file,sec,samples)
 for(let color of samples)assert.deepEqual(color,[228,130,127])
 }}
;(async()=>{
const file=process.argv[2]||'Behance/08-cabin.mp4'
await check(file,1,[0,1.75,3.8,5.6,7.56])
if(!process.argv[2])await check('source/lite/08-cabin.mp4',.375,[0,3.8,7.56])
})()
