const sharp=require('sharp'),fs=require('fs')
;(async()=>{
 const artwork=await sharp('full.png').removeAlpha().raw().toBuffer()
 const background=Buffer.alloc(3840*1300*3,Buffer.from([16,19,24]))
 for(let y=810;y<1300;y++)artwork.copy(background,y*3840*3,y*5865*3,(y*5865+3840)*3)
 fs.writeFileSync('base.rgb',background)
 const row=await sharp('row.png').removeAlpha().raw().toBuffer(), track=Buffer.alloc(5875*637*3,255)
 for(const [left,w,h] of [[0,560,637],[2084,250,540],[3247,410,460],[4713,249,540]]){
  for(let y=0;y<h;y++)row.copy(track,(y*5875+left)*3,(y*5828+left)*3,(y*5828+left+w)*3)
 }
 fs.writeFileSync('static.rgb',track)
})()
