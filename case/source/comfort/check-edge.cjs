const ff=process.env.FF
const run=require('child_process').execFileSync
for(let file of process.argv.slice(2)){
const small=file.includes('lite'),w=small?960:2562,x=small?480:1278,y=small?594:1584
const data=run(ff,['-v','error','-i',file,'-vf','crop='+[w,8,x,y].join(':')+',extractplanes=y','-f','rawvideo','-'],{maxBuffer:12000000})
const n=data.length/(w*8)
let avg=Infinity,minimum=255,peak=0
for(let f=0;f<n;f++){
 const row=data.subarray(f*w*8,f*w*8+w)
 let m=row.reduce((a,b)=>a+b,0)/w
 avg=Math.min(avg,m);minimum=Math.min(minimum,...row)
 peak=Math.max(peak,row.filter(v=>v<221).length)
}
console.log(file,n,'min avg Y (white = 235)',avg.toFixed(2),'min Y',minimum,'dark pixel count',peak)
if(!file.includes('previous')&&(n!==315||avg<232||peak>0))throw Error('edge test failed')
}
