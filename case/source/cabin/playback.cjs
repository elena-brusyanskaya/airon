const {launch,url}=require('../../../../4K/work/common.cjs')
;(async()=>{
const b=await launch()
try{
for (const [file,w,sel] of [['AIRON-Behance.html',1730,'#s08 video'],['AIRON-Preview.html',390,'#s08 video'],['source/cabin/AIRON-Cabin.html',1326,'video']]){
 const p=await b.newPage({viewport:{width:w,height:w===1730?980:840}})
 await p.goto(url(file),{waitUntil:'domcontentloaded'})
 await p.locator(sel).evaluate(v=>v.scrollIntoView({block:'center'}))
 await p.waitForFunction(s=>{const v=document.querySelector(s);return v&&!v.paused&&v.currentTime>1.89},sel,{timeout:12000})
 const info=await p.locator(sel).evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.currentTime,v.loop,v.error?.message])
 console.log(file,info)
 if(Math.abs(info[2]-7.60)>.04||!info[4]||info[5])throw Error('playback')
 await p.close()
}
}finally{await b.close()}
})()
