const {fs,sharp,ff}=require('../../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
const a=process.argv[2]||'before', frames={'01':[1,4],'03':[.5,3,6,9,11.5],'04':[0,2.5,3.9],'05':[1,7.6],'06':[.2,3,6],'07':[0],'08':[0],'09':[0],'10':[5],'11':[0],'12':[2],'13':[0],'14':[0],'15':[0],'16':[2],'18':[0,5]}
const input=process.argv[3]||'Behance'
;(async()=>{
const shots=[]
for(const [i,times] of Object.entries(frames).sort()){
 const name=fs.readdirSync(input).find(k=>k.startsWith(i))
 if(!name)continue
 for(const time of times){
 let file=input+'/'+name
 let data=name.endsWith('.jpg')?file:execFileSync(ff,['-loglevel','error','-ss',String(time),'-i',file,'-frames:v','1','-vf','scale=960:-2:in_color_matrix=bt709:flags=area,format=rgb24','-c:v','png','-f','image2pipe','-'],{maxBuffer:6e6})
 const p='/private/tmp/tone-'+a+'-'+i+'-'+time+'.png'
 await sharp(data).resize(960).png().toFile(p)
 const thumb=await sharp(p).resize(366,206,{fit:'contain',background:'#444'}).png().toBuffer()
 shots.push({input:thumb,left:shots.length%4*370,top:Math.floor(shots.length/4)*210})
 }}
 await sharp({create:{width:1480,height:Math.ceil(shots.length/4)*210,channels:3,background:'#444'}}).composite(shots).png().toFile('/private/tmp/tone-'+a+'.png')
})()
