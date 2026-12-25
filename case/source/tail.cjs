const {fs,launch}=require('../../../4K/work/common.cjs')
// Figma 1620:7075. Render the live variable type at 2x for the video master.
;(async()=>{
 const browser=await launch()
 try {
  const page=await browser.newPage({viewport:{width:1920,height:650},deviceScaleFactor:2})
  const font=fs.readFileSync('source/Manrope.ttf').toString('base64')
  await page.setContent(`<!doctype html><style>
   @font-face {font-family:Manrope;src:url(data:font/ttf;base64,${font}) format("truetype");font-weight:200 800}
   body {margin:0;background:#101318}
   p {position:absolute;top:475px;left:calc(50% + .5px);transform:translateX(-50%);
      font:600 100px/90px Manrope;letter-spacing:-.05em;color:#f4f7fa;
      font-synthesis:none;font-variation-settings:"wght" 600;
      margin:0;text-align:center;white-space:nowrap}
  </style><p>Thanks for watching</p>`)
  console.log(await page.evaluate(async()=>{
    const fonts=await document.fonts.load('600 100px Manrope','Thanks for watching')
    const p=document.querySelector('p'),style=getComputedStyle(p)
    if(!fonts.length || style.fontWeight!=='600') throw Error('Manrope SemiBold unavailable')
    return [style.fontFamily,style.fontVariationSettings,style.letterSpacing,p.getBoundingClientRect().toJSON()]
  }))
  await page.screenshot({path:'source/closing.png'})
 }finally{await browser.close()}
})()
