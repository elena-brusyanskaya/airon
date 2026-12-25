const fs=require('fs'), sharp=require('sharp'),{execFileSync}=require('node:child_process')
const frames=[0,6,12,18,24,35,55,90,150,220,320,370,400,430,460,479]
execFileSync('./turn',frames.map(String))
;(async()=>{
const overlays=[]
for (const [i,f] of frames.entries()){
const name='shot-'+f+'.rgb', input=await sharp(fs.readFileSync(name),{raw:{width:3840,height:2160,channels:3}}).resize(368).png().toBuffer()
overlays.push({input,left:(i%4)*374,top:Math.floor(i/4)*213})
fs.unlinkSync(name)
}
await sharp({create:{width:1490,height:846,channels:3,background:'#555'}}).composite(overlays).jpeg({quality:93}).toFile('review.jpg')
})()
