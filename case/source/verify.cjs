const {launch,url,fs,sharp}=require('../../../4K/work/common.cjs')
const panels=require('./panels.json')
;(async()=>{
 const browser=await launch()
 try{
 for(const [f,w,h] of [['AIRON.html',1920,1080],['AIRON-Behance.html',1720,930],['AIRON-Preview.html',390,844]]){
 const p=await browser.newPage({viewport:{width:w,height:h}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.substring(0,150)))
 await p.goto(url(f),{waitUntil:'domcontentloaded'})
 await p.evaluate(()=>document.fonts.ready)
 const metrics=await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('main').offsetWidth,document.querySelector('main').offsetHeight,document.querySelectorAll('video').length,Array.from(document.querySelectorAll('figure.words')).map(e=>[e.offsetHeight,e.scrollHeight,e.lastElementChild.offsetHeight]),document.querySelectorAll('#grid button').length])
 console.log(f,metrics,errors)
 if(w===1920)await p.locator('#s02').screenshot({path:'source/textproof.png'})
 if(w!==1920)await p.screenshot({path:'source/window-'+w+'.jpg'})
 for(let [n,title,ht,id] of panels){
 if(!id||id==='still')continue
 if(w===1720&&n!=='03-home')continue
 const v=p.locator('#s'+n.split('-')[0]+' video')
 await v.evaluate(el=>el.scrollIntoView({block:'center'}))
 const ok=await v.evaluate(async el=>{
 for(let j=0;j<65;j++){
   if(el.currentTime>0.09&&!el.paused)return [el.videoWidth,el.videoHeight]
   if(el.error)return el.error.message
   await new Promise(r=>setTimeout(r,80))
 }
 return ['timeout',el.readyState,el.paused,el.currentTime,el.parentNode.className]
 })
 console.log(f,n,ok);if(typeof ok[0]!=='number')throw Error('playback '+n)
 if(n==='03-home'){
 await v.click()
 if(!(await v.evaluate(v=>v.paused)))throw Error('pause')
 await v.click()
 }
 }
 if(w!==1920){
 await p.locator('button[data-index]:visible').first().click()
 await p.locator('#overview input').fill('geography')
 await p.locator('#grid button:visible').first().click({timeout:2500})
 console.log('Jump',await p.locator('#s17').evaluate(e=>e.getBoundingClientRect().top),errors)
 }
 console.log('page errors',errors)
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
