const {ff,sharp}=require('../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
async function inspect(file,w,h,x,y){
const img=file.endsWith('png')?await sharp(file).greyscale().raw().toBuffer():execFileSync(ff,['-loglevel','error','-ss','4.45','-i',file,'-frames:v','1','-vf','extractplanes=y','-f','rawvideo','-'],{maxBuffer:30e6})
const W=w-2*x,H=h-2*y
console.log(file,img.length,img[0])
for(const [side,l,fn] of [['left',H,(s,i)=>(i+y)*w+x+s],['right',H,(s,i)=>(i+y)*w+w-x-s-1],['top',W,(s,i)=>(s+y)*w+x+i],['bottom',W,(s,i)=>(h-1-y-s)*w+x+i]]){
const from=x?-5:0
let cols=[]
for(let s=from;s<10;s++){
 let d=0;for(let i=0;i<l;i++) d+=img[fn(s,i)]
 cols.push(Math.round(d/l*10)/10)
}
console.log(side,cols.join(' '), '\n       ',cols.map((v,i)=>img[fn(from+i,Math.floor(l*.4))]).join(' '))
}
}
;(async()=>{
await inspect('source/hero/home.mp4',3840,2160,480,270)
await inspect('source/base03.png',3840,2160,480,270)
await inspect('Behance/03-home.mp4',3840,2160,480,270)
await inspect('source/lite/03-home.mp4',1440,810,180,101)
})()
