const {ff}=require('../../../../4K/work/common.cjs'), {execFileSync}=require('child_process'),assert=require('node:assert/strict')
for (const file of process.argv.slice(2)) {
 const s=file.includes('lite')?.375:1
 for (const [name,t,x] of [['Dining',3.5,1490],['Transition',4.6,1550],['Pets',6.5,3620]]){
 const at=2*Math.floor(x*s/2),y=2*Math.floor(350*s)
 const sample=execFileSync(ff,['-loglevel','error','-ss',String(t),'-i',file,'-vf','crop=2:2:'+at+':'+y,'-frames:v','1','-f','rawvideo','-'])
 const values=[sample[0],sample[4],sample[5]]
 console.log(file,name,values)
 assert.deepEqual(values,[228,130,127])
 }
}
