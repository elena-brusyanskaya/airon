const {fs,sharp,launch}=require('../../4K/work/common.cjs')
const copy=require('./copy.json')
;(async()=>{
const b=await launch()
try{
const p=await b.newPage({viewport:{width:520,height:400},deviceScaleFactor:2})
await p.setContent('<style>@font-face{font-family:Manrope;src:url(data:font/ttf;base64,'+fs.readFileSync('source/Manrope.ttf').toString('base64')+');font-weight:200 800}body{margin:0}div{white-space:pre-line;text-transform:uppercase;text-wrap:pretty;font:600 13px/1.5 Manrope;color:#313944;background:#e8edf3}div.comfort{font-size:14px;line-height:1.4;background:white}</style><div></div>')
await p.evaluate(()=>document.fonts.load('600 13px Manrope'))
for(const n of [6,9]){
 const patches=[]
 for(const [f,x,y,w,h,t] of copy.filter(a=>a[0]===n)){
 const a=p.locator('div')
 await a.evaluate((d,[w,t,n,x])=>{d.style.width=w+'px';d.style.textAlign=x===369?'right':'left';d.className=n===9?'comfort':'';d.textContent=t},[w,t,n,x])
 const rect=await a.boundingBox()
 console.log(n,x,y,rect)
 if(rect.height>h)throw Error('overflow')
 const input=await p.screenshot({clip:{x:0,y:0,width:w,height:h}})
 const background=n===6?'#e8edf3':'#fff'
 const layer=await sharp(input).extract({left:0,top:0,width:w*2,height:Math.ceil(rect.height*2)}).extend({top:6,bottom:h*2-Math.ceil(rect.height*2),left:6,right:6,background}).png().toBuffer()
 patches.push({input:layer,left:x*2-6,top:y*2-6})
 }
 await sharp('source/fig/'+n+'.png').composite(patches).png().toFile('source/edited'+n+'.png')
}
fs.writeFileSync('AIRON-Captions.txt',copy.map(([n,x,y,w,h,t],i)=>['07 / Passenger capacity','07 / Mobile layout','08 / Cabin dimensions','12 / Transfer','13 / Comfort on mobile'][i]+'\n'+t).join('\n\n')+'\n')
}finally{await b.close()}
})()
