#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
npm install --prefix "$work" sharp@0.34.5 --no-audit --no-fund --silent
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images5.alphacoders.com/140/1407542.png' -o "$work/discover"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://img.qoo-img.com/file/2024/11/6/817fac90247d48dab23e74d439621570.png' -o "$work/library"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://static.wikia.nocookie.net/jujutsu-kaisen/images/d/d9/Tokyo_Metropolitan_Jujutsu_Technical_School_%28Anime%29.png/revision/latest/scale-to-width-down/1200?cb=20201010033541' -o "$work/settings"
node - "$work" <<'JS'
const work=process.argv[2],sharp=require(work+'/node_modules/sharp');
(async()=>{for(const id of ['discover','library','settings']){
 const input=work+'/'+id;const m=await sharp(input).metadata();
 if(m.width<1100||m.height<600)throw Error('Insufficient source resolution: '+id);
 const result=await sharp(input).resize({width:1920,withoutEnlargement:true}).webp({quality:88,method:6}).toFile('frame-preview-output/assets/frame140-curse-'+id+'.webp');
 console.log('Cursed scene',id,m.width+'x'+m.height,'->',result.width+'x'+result.height,result.size+' bytes');
}
// Join the already-approved Yuta/Rika and Hollow Purple assets at native-scale
// with a 240px feathered overlap. Never overwrite either original.
const out='frame-preview-output/assets/';
const w=1080,h=864,overlap=240;
const left=await sharp(out+'frame140-curse-discover.webp').resize(w,h,{fit:'cover',position:'centre',withoutEnlargement:true}).removeAlpha().toBuffer();
const right=await sharp(out+'frame1403-hollow-purple.webp').resize(w,h,{fit:'cover',position:'centre',withoutEnlargement:true}).removeAlpha().toBuffer();
const rgba=await sharp(right).ensureAlpha().raw().toBuffer();
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=Math.min(1,x/overlap);rgba[(y*w+x)*4+3]=Math.round(255*t*t*(3-2*t));}
const feather=await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png().toBuffer();
const result=await sharp({create:{width:1920,height:h,channels:3,background:'#100a1b'}}).composite([{input:left,top:0,left:0},{input:feather,top:0,left:w-overlap}]).webp({quality:88,method:6}).toFile(out+'frame1404-curse-dual.webp');
console.log('Dual cursed scene',result.width+'x'+result.height,result.size+' bytes');
})().catch(e=>{console.error(e);process.exit(1)});
JS

# Local generated originals are copied by build-frame-preview.sh; assert exact approved bytes.
node <<'JS'
const fs=require('node:fs'),crypto=require('node:crypto');
for(const [id,expected] of Object.entries({home:'e13f335adbab8979d514cf3a3f815af15a1a5f555e49478623b63aff1b67b2bb',schedule:'9c6d708428f42f5973326a68c10c17eb7ad5ea47ab919a1f0622dd58e8e0135f'})){
 const b=fs.readFileSync('frame-preview-output/assets/frame140-curse-'+id+'.webp');
 if(crypto.createHash('sha256').update(b).digest('hex')!==expected)throw Error('Generated Cursed artwork changed: '+id);
 console.log('Verified local Cursed scene',id,b.length,'bytes');
}
JS
