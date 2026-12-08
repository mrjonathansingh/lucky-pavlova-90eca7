#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
npm install --prefix "$work" sharp@0.34.5 --no-audit --no-fund --silent
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://panelsaga.com/media/wallpapers/Naruto_Sunrise_Over_Konoha_Wallpaper_4K.png' -o "$work/home"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images.hdqwalls.com/download/kurama-vs-susanoo-naruto-j1-3840x2160.jpg' -o "$work/schedule"
node - "$work" <<'JS'
const work=process.argv[2],sharp=require(work+'/node_modules/sharp');
(async()=>{for(const id of ['home','schedule']){
 const input=work+'/'+id,m=await sharp(input).metadata();
 if(m.width<1200||m.height<700)throw Error('Insufficient Hidden Village source resolution: '+id);
 const result=await sharp(input).resize({width:2560,withoutEnlargement:true,kernel:"lanczos3"}).modulate({saturation:1.05}).sharpen({sigma:0.85,m1:0.6,m2:1.1}).webp({quality:94,method:6}).toFile('frame-preview-output/assets/frame141-leaf-'+id+'.webp');
 console.log('Hidden Village scene',id,result.width+'x'+result.height,result.size+' bytes');
}
 const fs=require('node:fs'),crypto=require('node:crypto');
 for(const [section,art,hash] of [["discover","valley","beb1c323f00756201d28b3300a1752d5f52298789b6650417a9cc24f0073f9aa"],["settings","team7","75747f8fe8a3b76a5dd5d8b24c3d26e1088b0457cfa2454473f33f9fa0832cd2"]]){
  const bytes=fs.readFileSync('assets/frame1414-'+art+'.webp');
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Approved '+art+' artwork mismatch');
  fs.writeFileSync('frame-preview-output/assets/frame141-leaf-'+section+'.webp',bytes);
  console.log('Hidden Village scene',section,'approved local 1672x941',bytes.length,'bytes');
 }
 const approved=fs.readFileSync('assets/frame1412-akatsuki.webp');
 if(crypto.createHash('sha256').update(approved).digest('hex')!=='7cfc5f6f335f36346814ccd292a07894e03020c2ea892d0317cc0214ed39b42f')throw Error('Approved Akatsuki artwork mismatch');
 fs.writeFileSync('frame-preview-output/assets/frame141-leaf-library.webp',approved);
 console.log('Hidden Village scene library: approved local 1672x941',approved.length,'bytes');
})().catch(e=>{console.error(e);process.exit(1)});
JS
