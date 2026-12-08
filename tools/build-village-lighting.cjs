/* Local, deterministic alternative lighting scenes derived from approved artwork.
 * Standalone SVGs embed their source so browser image mode requires no external request.
 * This is a graded/composited variant, not an independently drawn night illustration. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2]||'frame-preview-output/assets';
const variants=[
 {name:'home',source:'frame1421-konoha.webp',w:2172,h:724},
 {name:'valley',source:'frame1414-valley.webp',w:1672,h:941}
];
for(const v of variants){
 const raw=fs.readFileSync(path.join('assets',v.source)).toString('base64');
 for(const mode of ['dusk','night']){
 const night=mode==='night',w=v.w,h=v.h,home=v.name==='home';
 const matrix=night?'0.37 0.035 0.02 0 0.015 0.025 0.43 0.07 0 0.025 0.04 0.06 0.55 0 0.055 0 0 0 1 0':'0.84 0.13 0.02 0 0.06 0.025 0.65 0.035 0 0.015 0.03 0.045 0.56 0 0.025 0 0 0 1 0';
 const sky=night?'#385da9':'#f59457';
 const details=home&&night?'<g fill="#ffdc91" opacity=".8"><rect x="0.35" y="0.50" width=".0028" height=".006"/><rect x=".374" y=".526" width=".003" height=".006"/><rect x=".437" y=".533" width=".003" height=".008"/><rect x=".49" y=".56" width=".003" height=".008"/><rect x=".625" y=".56" width=".003" height=".007"/><rect x=".65" y=".575" width=".0025" height=".006"/></g>':'';
 const stars=home&&night?[[.472,.045],[.51,.081],[.57,.043],[.601,.072],[.622,.031],[.641,.095],[.66,.05],[.715,.065]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i%2?.0006:.00085)+'" fill="#e9f1ff" opacity=".8"/>').join(''):'';
 const extra=home?'<ellipse cx=".216" cy=".25" rx=".09" ry=".28" fill="url(#lamp)"/>'+details+stars:'';
 const image='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'" viewBox="0 0 1 1" preserveAspectRatio="none"><defs><filter id="grade" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="'+matrix+'"/></filter><radialGradient id="sky"><stop stop-color="'+sky+'" stop-opacity="'+(night?.21:.24)+'"/><stop offset="1" stop-color="'+sky+'" stop-opacity="0"/></radialGradient><radialGradient id="lamp"><stop stop-color="#ffcd80" stop-opacity="'+(night?.48:.20)+'"/><stop offset="1" stop-color="#ffac54" stop-opacity="0"/></radialGradient></defs><image x="0" y="0" width="1" height="1" preserveAspectRatio="none" xlink:href="data:image/webp;base64,'+raw+'" filter="url(#grade)"/><ellipse cx=".61" cy=".05" rx=".65" ry=".51" fill="url(#sky)"/>'+extra+'</svg>';
 fs.writeFileSync(path.join(out,'frame144-'+v.name+'-'+mode+'.svg'),image);
 console.log('FRAME 144 lighting',v.name,mode,image.length,'bytes');
 }
}
