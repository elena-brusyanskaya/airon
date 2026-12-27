const {ff,sharp}=require('../../../../4K/work/common.cjs')
const {execFileSync,spawnSync}=require('child_process')
process.chdir(__dirname)
function extract(file,filter){
 return execFileSync(ff,['-loglevel','error','-i',file,'-vf',filter+',format=gray','-f','rawvideo','-'],{maxBuffer:100*1024*1024})
}
;(async()=>{
for(const name of ['AIRON-Cabin.mp4','08-cabin.mp4']){
 const meta=spawnSync(ff,['-hide_banner','-i',name,'-c','copy','-f','null','-']).stderr.toString()
 const stream=meta.split('\n').find(s=>s.includes('Video: h264'))
 console.log(stream)
 if(!stream?.includes('60 fps')||!stream.includes(name.startsWith('08')?'3840x3592':'2652x1680'))throw Error('size')
}
const screen=extract('08-cabin.mp4','crop=2650:1680:1190:356,scale=530:336:flags=area'),sz=530*336
if(screen.length!==456*sz)throw Error('frames')
const diff=(i,j)=>{let s=0;for(let x=0;x<sz;x++)s+=Math.abs(screen[i*sz+x]-screen[j*sz+x]);return s/sz}
console.log('Seam',diff(0,455),'different states',diff(0,228))
if(diff(0,455)>0.45||diff(0,228)<10)throw Error('loop')
const data=extract('AIRON-Cabin.mp4','crop=640:280:990:700,scale=320:140:flags=area')
const w=320,h=140,n=w*h
if(data.length!==456*n)throw Error('frame count')
const times=[0,80,86,90,94,98,102,114,228,308,314,318,322,326,330,342]
const tiles=[]
for(const [i,t] of times.entries()){
 const buf=data.subarray(t*n,(t+1)*n)
 const input=await sharp(buf,{raw:{width:w,height:h,channels:1}}).png().toBuffer()
 tiles.push({input,left:(i%4)*(w+2),top:Math.floor(i/4)*(h+2)})
}
await sharp({create:{width:4*(w+2),height:4*(h+2),channels:3,background:'#dbe1e6'}}).composite(tiles).png().toFile('metrics.png')
for(let half of [0,228]){
 const rows=[]
 for(let i=0;i<228;i++){
 let sum=0
 for(let p=w*40;p<n;p++)if(data[(half+i)*n+p]<155)sum++
 rows.push(sum)
 }
 console.log('minimum ink during change',Math.min(...rows),'rest',rows[0])
 if(Math.min(...rows)<60)throw Error('empty frame')
}
})()
