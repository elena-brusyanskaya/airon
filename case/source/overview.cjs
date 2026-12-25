const {launch,url,fs,sharp}=require('../../../4K/work/common.cjs')
const lines=require('./panels.json')
;(async()=>{
sharp.cache(false);sharp.concurrency(3)
if(!process.argv.includes('--reuse-text')){
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1920,height:1040},deviceScaleFactor:2,reducedMotion:'reduce'})
 await p.goto(url('AIRON.html'),{waitUntil:'domcontentloaded'})
 await p.evaluate(()=>document.fonts.ready)
 for(const k of ['02','19'])await p.locator('#s'+k).screenshot({path:'source/text'+k+'.png',animations:'disabled'})
}finally{await b.close()}
}
await sharp('Posters/01-cover.jpg').resize(3840,3004,{fit:'cover'}).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile('Cover.jpg')
const stack=[];let top=0
for(let [name,title,h,id] of lines){
 const file=id?(id==='still'?'Behance/':'Posters/')+name+'.jpg':'source/text'+name.slice(0,2)+'.png'
 const m=await sharp(file).metadata()
 console.log(file,m.width,m.height)
 let input=m.width!==3840||m.height!==h*2?await sharp(file).resize(3840,h*2,{fit:'fill'}).png().toBuffer():file
 stack.push({input,top,left:0})
 top+=h*2
}
await sharp({create:{width:3840,height:top,channels:3,background:'#ffffff'}}).composite(stack).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile('AIRON-v5.jpg')
await sharp('AIRON-v5.jpg',{limitInputPixels:false}).resize(232).toFile('source/long.jpg')
})()
