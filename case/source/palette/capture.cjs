const {fs,url,launch,sharp}=require('../../../4K/work/common.cjs')
const test=process.argv.includes('test')
;(async()=>{const br=await launch();try{
const p=await br.newPage({viewport:{width:1920,height:1189}})
p.on('pageerror',console.error)
await p.goto(url('../AIRON-Palette.html')+'?render')
await p.waitForFunction(()=>window.ready,null,{timeout:6000})
const steps=test?[0,57,95,116,128,161,226,251,290]:Array.from({length:315},(_,i)=>i)
const previews=[]
for(let i of steps){
 const f=await p.evaluate(i=>{window.draw(i/30);return document.querySelector('canvas').toDataURL().split(',')[1]},i)
 const b=Buffer.from(f,'base64')
 if(test){
 if(!i)await sharp(b).resize(950).toFile('start.png')
 previews.push({input:await sharp(b).resize(380,235).png().toBuffer(),left:(previews.length%3)*384,top:Math.floor(previews.length/3)*239})
 }else fs.writeFileSync('frames/'+('00'+i).slice(-3)+'.png',b)
 if(i%30===0)console.log(i)
}
if(test)await sharp({create:{width:1148,height:713,channels:3,background:'#828282'}}).composite(previews).png().toFile('sample.png')
}finally{await br.close()}})()
