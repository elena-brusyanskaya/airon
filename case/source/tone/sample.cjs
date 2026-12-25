const sharp=require('sharp'),fs=require('fs')
;(async()=>{
const src=process.argv[2]||'before'
const ids=['ref','01-1','03-0.5','03-3','03-6','03-9','03-11.5','04-0','04-2.5','05-7.6','06-3','06-6','15-0','16-2','18-0']
for(let n of ids){
const file='/private/tmp/'+(n==='ref'?'airon-ref1638':'tone-'+src+'-'+n)+'.png'
if(!fs.existsSync(file))continue
const {data,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true})
const bins=Array.from({length:27},()=>[0,0,0,0])
let [x0,y0,x1,y1]=({'01':[340,185,620,303],'03':[107,62,850,478],'04':[623,65,811,478],'05':[320,188,600,404],'06':[500,60,840,465],'16':[485,1,955,538],'18':[245,20,505,168]})[n.slice(0,2)]||[0,0,960,540]
let points=[]
for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
 const off=(y*960+x)*3,r=data[off],g=data[off+1],b=data[off+2],lum=Math.round(.2126*r+.7152*g+.0722*b)
 if(y===y0+22&&(x-x0)%Math.floor((x1-x0)/8)===10)points.push(data.subarray(off,off+3).toString('hex'))
 const v=bins[Math.round(lum/10)];v[0]+=g-r;v[1]+=b-g;v[2]++;v[3]+=lum
}
console.log(n,points.join(' '));console.log(bins.map(([gr,bg,num,l],i)=>num>1500&&i>=6?Math.round(l/num)+':'+(gr/num).toFixed(1)+'/'+(bg/num).toFixed(1):'').filter(Boolean).join(' '))
}
})()
