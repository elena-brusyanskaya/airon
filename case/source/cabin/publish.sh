#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")/../.."
node source/cabin/check.cjs
cp source/cabin/08-cabin.mp4 Behance/08-cabin.mp4
node source/lite.cjs 08
node source/assemble.cjs
node source/overview.cjs --reuse-text > source/cabin/overview.log
zip -q -0 ../AIRON-v6-Behance.zip Behance/08-cabin.mp4 Posters/08-cabin.jpg AIRON-Preview.html AIRON-v6.jpg
unzip -tq ../AIRON-v6-Behance.zip
node <<'NODE'
const fs=require('fs'),home='source/cabin/'
const video=fs.readFileSync(home+'AIRON-Cabin.mp4').toString('base64')
fs.writeFileSync(home+'AIRON-Cabin.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AIRON · Cabin dimensions</title>
<style>body{margin:0;background:#e8edf3;display:grid;place-items:center;height:100dvh}video{width:100vw;max-width:157.857dvh;cursor:pointer;display:block}</style>
<video autoplay loop muted playsinline tabindex="0" aria-label="Параметры салона AIRON. Нажмите для паузы и воспроизведения" src="data:video/mp4;base64,${video}"></video>
<script>const v=document.querySelector("video");v.onclick=()=>v.paused?v.play():v.pause();document.onkeydown=e=>{if(e.code==="Space"||e.code==="Enter"){e.preventDefault();v.click()}if(e.code==="ArrowLeft"||e.code==="ArrowRight"){e.preventDefault();v.pause();v.currentTime+=e.code==="ArrowLeft"?-1/60:1/60}}</script></html>`)
NODE
