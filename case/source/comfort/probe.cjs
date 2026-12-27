const {ff,sharp}=require('../../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
;(async()=>{
for(const f of process.argv.slice(2)){
 const width=3840,height=1726
 const source=f.endsWith('.png')?await sharp(f).removeAlpha().raw().toBuffer():execFileSync(ff,['-v','error','-ss','4.65','-i',f,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:32e6})
 console.log(f,source.length)
 for(const y of [141,142,143,144,145,1578,1580,1581,1582,1583,1584,1585,1586,1587,1588,1589,1590]){
 const pix=(x)=>source[(width*y+x)*3+1]
 const pts=[1275,1276,1277,1278,1279,1280,1500,2000,2500,3100,3700].map(pix)
 console.log(y,pts.join(' '))
 }
}
})()
