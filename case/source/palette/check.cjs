const sharp=require('sharp'),assert=require('node:assert')
;(async()=>{
const inputs=[], masks=[], widths=[]
for(const [j,i] of [0,66,106,161,283,314].entries()){
 const src=sharp('frames/'+String(i).padStart(3,'0')+'.png')
 const pixels=await src.clone().extract({left:54,top:2032,width:925,height:218}).greyscale().raw().toBuffer()
 const dark=pixels[0]<128
 const mask=pixels.map(v=>Number(dark?v>128:v<105))
 masks.push(mask)
 const sample=await src.clone().extract({left:2670,top:1490,width:1160,height:820}).greyscale().raw().toBuffer()
 widths.push(sample.reduce((s,v)=>s+Number((v>128)===dark),0))
 inputs.push({input:await src.resize(520).png().toBuffer(),left:(j%2)*524,top:Math.floor(j/2)*326})
}
await sharp({create:{width:1044,height:974,channels:3,background:'#888'}}).composite(inputs).jpeg({quality:96}).toFile('verify.jpg')
console.log('Aa coverage',widths)
const bounds=masks.map(mask=>{
 let l=925,r=0,t=218,b=0
 mask.forEach((v,i)=>{if(v){const x=i%925,y=Math.floor(i/925);l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y)}})
 return [l,t,r,b]
})
console.log('Manrope bounding boxes',bounds)
assert(widths[1]<widths[2] && widths[2]<widths[0] && widths[0]<widths[3])
assert(bounds.every(box=>box.every((x,k)=>Math.abs(x-bounds[0][k])<=1)))
})()
