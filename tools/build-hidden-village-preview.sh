#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
npm install --prefix "$work" sharp@0.34.5 --no-audit --no-fund --silent
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://panelsaga.com/media/wallpapers/Naruto_Sunrise_Over_Konoha_Wallpaper_4K.png' -o "$work/home"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images.steamusercontent.com/ugc/19810316423015983/692311F0E97290C1D8CB542F2404D361EF8D6CF6/' -o "$work/discover"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images.hdqwalls.com/download/kurama-vs-susanoo-naruto-j1-3840x2160.jpg' -o "$work/schedule"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://images.wallpapersden.com/image/download/itachi-uchiha-4k-naruto-red-night_bmZsaWWUmZqaraWkpJRobWllrWdpZWU.jpg' -o "$work/library"
curl --fail --location --retry 2 --max-time 35 --silent --show-error -A 'Mozilla/5.0' 'https://wallpaperbat.com/img/8610801-hidden-leaf-rainy-day-ramen-shop-print.png' -o "$work/settings"
node - "$work" <<'JS'
const work=process.argv[2],sharp=require(work+'/node_modules/sharp');
(async()=>{for(const id of ['home','discover','schedule','library','settings']){
 const input=work+'/'+id,m=await sharp(input).metadata();
 if(m.width<1200||m.height<700)throw Error('Insufficient Hidden Village source resolution: '+id);
 const result=await sharp(input).resize({width:1920,withoutEnlargement:true}).modulate({saturation:1.12}).sharpen({sigma:0.6}).webp({quality:88,method:6}).toFile('frame-preview-output/assets/frame141-leaf-'+id+'.webp');
 console.log('Hidden Village scene',id,result.width+'x'+result.height,result.size+' bytes');
}})().catch(e=>{console.error(e);process.exit(1)});
JS
