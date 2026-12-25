const fs=require('fs'), sharp=require('sharp'),{execFileSync}=require('node:child_process')
const frames=[0,95,108,130,135,141,147,154,164,175,185,195,207,219,233,252]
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
