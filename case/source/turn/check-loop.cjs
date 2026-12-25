const {execFileSync}=require('child_process'),fs=require('fs'),sharp=require('sharp')
const probes=[0,80,81,85,90,96,100,104,107,108,109,112,117,120,125,130,134,135,136,145,170,190,206,223,248,275,310]
const read=i=>fs.readFileSync('shot-'+i+'.rgb')
;(async()=>{
 const stack=[]
 for(const i of probes){
  const j=i?660-i:659
  execFileSync('./turn',[String(i),String(j)])
  const a=read(i),b=read(j)
  let err=0;for(let k=0;k<a.length;k++)if(a[k]!==b[k])err=Math.max(err,Math.abs(a[k]-b[k]))
  console.log(i,j,'max pixel difference',err)
  if(err>1)throw Error('Asymmetry')
  if(i>=190){
    const rgb=sharp(a,{raw:{width:3840,height:2160,channels:3}})
    const top=stack.length/2*100
    stack.push({input:await rgb.clone().extract({left:420,top:237,width:240,height:96}).png().toBuffer(),top,left:0})
    stack.push({input:await rgb.clone().extract({left:3150,top:237,width:270,height:96}).png().toBuffer(),top,left:244})
  }
  for(const k of [i,j])fs.unlinkSync('shot-'+k+'.rgb')
 }
 await sharp({create:{width:514,height:600,channels:3,background:'#101318'}}).composite(stack).png().toFile('/private/tmp/header-match.png')
})()
