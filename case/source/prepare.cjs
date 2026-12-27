const fs=require('fs'), sharp=require('sharp')
const prev='../../v5/case/',old=require('../'+prev+'source/panels.json'),o=i=>old[i-1]
const list=[o(1),[...o(2).slice(0,2),687],o(3),o(4),['05-orbit','Pilatus PC-24 · 3D',1080,'AIRON-Orbit/AIRON-Orbit-Slider-4K.mp4',.4],
['06-specifications','PC-24 · Specifications',1080,'AIRON-Specifications/Stagger/AIRON-Specifications-Stagger-4K.mp4',1.38],
['07-passengers','Passenger capacity and baggage',1410,'still'],['08-cabin','Cabin length and width',1796,'cabin',.15],o(9),o(10),
['11a-comfort','Comfort & amenities',606,'still'],['11b-services','Transfer · Dining · Pets',863,'services',.17],['11c-comfort-mobile','Mobile · On board',2429,'still'],
['12-grid','Website · 12-column grid',1080,'AIRON-Grid-Sequence/Cascade/AIRON-Grid-Cascade-4K.mp4',2.78],
['13-booking',...o(16).slice(1)],o(14),['15-identity','AIRON · Logo construction and campaign',1080,'identity',7.36],['16-tail',...o(15).slice(1)],o(17),o(18)]
list.push(o(19))
const copy=fs.copyFileSync, save=(f,data)=>fs.writeFileSync('source/'+f+'.json',JSON.stringify(data,null,2))
const captions={'08':require('../'+prev+'source/copy.json')[2][5],'11b':'The view from the back seat puts you in the car before you’ve even landed.','11c':'On mobile, the portrait fades to black so the white text stays easy to read.'}
save('captions',captions)
fs.writeFileSync('AIRON-Captions.txt',Object.entries(captions).map(([i,t])=>i+' / '+list.find(row=>row[0].startsWith(i))[1]+'\n'+t).join('\n\n')+'\n')
for(const row of list){
 let [n,title,h,code]=row, id=n.split('-')[0]
 if(['01','03','04','10','13','14','16','17','18'].includes(id)){
 const src=o(id==='13'?16:id==='16'?15:Number(id))[0]
 const kind=code==='still'?'.jpg':'.mp4'
 for(let [dir,ext] of [['Behance/',kind],['source/lite/','.jpg'],...(kind==='.mp4'?[['Posters/','.jpg'],['source/lite/',kind]]:[])]) copy(prev+dir+src+ext,dir+n+ext)
 if(kind==='.mp4')row[3]=prev+'Behance/'+src+kind
 if(id==='17'){
   const geo='../../Mockups/Geography-Terminal/source/uniform-rule/'
   row[3]=geo+'fixed.mp4'
   copy(row[3],'Behance/'+n+'.mp4')
   copy(geo+'lite.mp4','source/lite/'+n+'.mp4')
 }
 }else if(['05','06','12'].includes(id)){row[3]='../../Mockups/'+code;copy(row[3],'Behance/'+n+'.mp4')}
}
save('panels',list)
console.log('height',list.reduce((a,b)=>a+b[2],0))
;(async()=>{
const fig=i=>sharp('source/fig/'+i+'.png').flatten({background:'#fff'})
const saveStill=(img,name)=>img.jpeg({quality:98,chromaSubsampling:'4:4:4'}).toFile('Behance/'+name+'.jpg')
await saveStill(fig(7),'07-passengers')
await saveStill(fig(9),'09-cabin-mobile')
const segment=(top,height)=>fig(11).extract({top,height,left:0,width:1920})
await saveStill(segment(0,606),'11a-comfort')
await saveStill(segment(1469,2429),'11c-comfort-mobile')
// Keep the editorial column only. Scaling the entire still would sample
// the photo into the white margin below the live video.
await fig(11).extract({left:0,top:606,width:637,height:863})
 .resize(1274).extend({right:2566,background:'#fff'}).png().toFile('source/service.png')
await fig(15).extract({left:960,top:0,width:960,height:1080}).resize(1920).png().toFile('source/brand.png')
const base='../../Mockups/AIRON-Curves-Square/source/'
copy(base+'AIRON-Curves.svg','source/AIRON-Curves.svg')
const motion=fs.readFileSync(base+'motion.cjs','utf8').replace("'AIRON-Curves.svg'","'source/AIRON-Curves.svg'").replace('378:4096','378:1920').replace('createCanvas(W,W)','createCanvas(W,2160)').replace('g.fillRect(0,0,W,W)','g.fillRect(0,0,W,2160)').replace('const H2=W/2','const H2=1080').replace('13.35,pull)+21.0*wide','13.35,pull)+23.1*wide').replace('14,wide','14.25,wide').replace(/   for\(const \[j,key\] of \['LOGO GRID'[\s\S]*?   \}\n/,'').replace(/  if\(k===.*\n/g,'')
fs.writeFileSync('source/curves.cjs',motion)
})()
