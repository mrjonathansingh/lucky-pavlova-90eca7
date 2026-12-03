#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
npm install --prefix "$work" sharp@0.34.5 --no-audit --no-fund --silent
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images.hdqwalls.com/download/satoru-gojo-the-limitless-sorcerer-re-5120x2880.jpg' -o "$work/home"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://staticg.sportskeeda.com/editor/2023/09/dff48-16950406372284-1920.jpg' -o "$work/discover"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://wallpaperbat.com/img/108780598-sukuna-red-shrine-live-wallpaper.jpg' -o "$work/schedule"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://wallpaper.forfun.com/fetch/dc/dc4100cb85b05afb28e483a479436ef5.jpeg' -o "$work/library"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://static.wikia.nocookie.net/jujutsu-kaisen/images/d/d9/Tokyo_Metropolitan_Jujutsu_Technical_School_%28Anime%29.png/revision/latest/scale-to-width-down/1200?cb=20201010033541' -o "$work/settings"
node - "$work" <<'JS'
const work=process.argv[2],sharp=require(work+'/node_modules/sharp');
(async()=>{for(const id of ['home','discover','schedule','library','settings']){
 const input=work+'/'+id;const m=await sharp(input).metadata();
 if(m.width<1100||m.height<600)throw Error('Insufficient source resolution: '+id);
 const result=await sharp(input).resize({width:1920,withoutEnlargement:true}).webp({quality:88,method:6}).toFile('frame-preview-output/assets/frame140-curse-'+id+'.webp');
 console.log('Cursed scene',id,m.width+'x'+m.height,'->',result.width+'x'+result.height,result.size+' bytes');
}})().catch(e=>{console.error(e);process.exit(1)});
JS
