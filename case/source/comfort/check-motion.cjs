const {ff}=require('../../../../4K/work/common.cjs'),{execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
for(const file of process.argv.slice(2)){
 const isLite=file.includes('lite')
 const area=isLite?'crop=960:540:480:54':'crop=2562:1440:1278:144'
 const get=args=>execFileSync(ff,['-v','error','-i',file,...args],{maxBuffer:48e6})
 const w=448,h=252,size=w*h
 const data=get(['-vf',area+',scale='+w+':'+h+':flags=area,format=gray','-f','rawvideo','-'])
 const n=data.length/size
 assert(n>=313 && n<=314)
 function delta(a,b){
   let total=0
   for(let j=0;j<size;j++)total+=Math.abs(data[size*a+j]-data[size*b+j])
   return total/size
 }
 const loop=delta(0,n-1)
 // Find the seam between the two photographs independently at each time.
 function seam(f){
   let best=0,at=0
   for(let y=20;y<h-10;y++){
     let sum=0
     for(let x=8;x<w-8;x++){
       const i=f*size+y*w+x
       sum+=Math.abs(data[i]-data[i-w])
     }
     if(sum>best){best=sum;at=y}
   }
   return at
 }
 const start=(a,b)=>{for(let i=a;i<=b;i++)if(delta(i-1,i)>2)return i;throw Error('no movement')}
 const dining=start(14,27),transfer=start(259,269)
 const edges=f=>Array.from({length:10},(_,j)=>seam(f+j))
 const a=edges(dining),b=edges(transfer)
 console.log(file,n,'loop mean error',loop,'Dining',dining,a,'Transfer',transfer,b)
 assert(loop<1.5)
 assert(a.filter((y,i)=>Math.abs(y-b[i])<=2).length>=8,'mask timing')
}
