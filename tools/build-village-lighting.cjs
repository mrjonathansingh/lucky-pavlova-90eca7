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

// FRAME 145: animate the approved image pixels in image-coordinate masks.
// No drawn strokes, independent clouds, or screen-coordinate overlays.
const regions={
 valley:[
  {id:'water-main',kind:'flow',polys:[[[715,488],[746,487],[753,548],[751,620],[762,700],[762,797],[743,827],[719,816],[707,746],[713,669],[711,597]],[[778,497],[800,495],[796,575],[793,672],[805,748],[801,814],[778,823],[770,779],[774,697]],[[897,491],[972,485],[974,542],[959,611],[955,693],[958,793],[935,837],[883,824],[873,783],[879,707],[886,633]],[[625,616],[646,619],[645,680],[651,775],[641,813],[625,800],[620,750]],[[1053,648],[1064,641],[1059,715],[1057,765],[1045,782],[1041,748]]]},
  {id:'clouds',kind:'drift',polys:[[[653,297],[713,274],[764,283],[797,265],[841,268],[863,240],[895,221],[904,172],[957,155],[1011,163],[1057,195],[1068,246],[1048,288],[1006,326],[936,341],[863,337],[780,352],[708,343],[654,327]]]},
  {id:'trees',kind:'sway',polys:[[[94,2],[239,2],[266,24],[217,48],[163,44],[123,65],[100,36]],[[1420,548],[1500,518],[1600,492],[1655,470],[1655,551],[1605,574],[1510,571],[1440,588]],[[1433,712],[1520,684],[1626,663],[1655,690],[1642,742],[1554,737],[1462,746]]]},
  {id:'river',kind:'ripple',polys:[[[440,888],[595,872],[768,877],[1000,873],[1220,880],[1275,925],[443,925]]]}
 ],
 home:[
  {id:'clouds',kind:'drift',polys:[[[1033,91],[1051,53],[1106,30],[1164,31],[1192,65],[1191,105],[1217,125],[1185,142],[1131,136],[1083,130],[1043,122]],[[1368,182],[1402,157],[1430,150],[1466,167],[1478,192],[1527,188],[1536,209],[1494,219],[1444,213],[1397,209]]]},
  {id:'trees',kind:'sway',polys:[[[1298,4],[1395,4],[1457,12],[1508,4],[1609,4],[1668,12],[1651,51],[1601,67],[1553,87],[1519,123],[1479,139],[1442,99],[1398,70],[1341,53],[1300,40]],[[1363,526],[1400,494],[1447,487],[1483,517],[1520,522],[1536,551],[1504,568],[1442,568],[1394,554]]]}
 ]
};
const svgNS='http://www.w3.org/2000/svg';
const xlinkNS='http://www.w3.org/1999/xlink';
function motionArtwork(v,raw,mode,staticSVG){
 const w=v.w,h=v.h;
 const defs=[],layers=[];
 for(const r of regions[v.name]){
  const mask='f145-'+r.id;
  const polys=r.polys.map(poly=>'<polygon fill="white" points="'+poly.map(([x,y])=>[x/w,y/h].map(n=>n.toFixed(6)).join(',')).join(' ')+'"/>').join('');
  // Feather the edges in original-image coordinates, leaving surrounding rock/sky intact.
  defs.push('<mask id="'+mask+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="1" height="1"><g filter="url(#f145-feather)">'+polys+'</g></mask>');
  const layer=(motion,opacity,dur,begin='0s')=>'<g><use xlink:href="#f145-source"><animateTransform attributeName="transform" type="translate" values="'+motion+'" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/><animate attributeName="opacity" values="'+opacity+'" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/></use></g>';
  let content='';
  if(r.kind==='flow'){
   // Keep the approved waterfall pixels fixed. Animate diffuse, irregular
   // highlights at different speeds, restricted to the painted water.
   // A short bright cycle starts above the lip and fades below the base.
   const shimmer=(id,dur,begin,alpha,x,y,width,height)=>{
    defs.push('<radialGradient id="'+id+'" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"><stop stop-color="#e7f8ff" stop-opacity="'+alpha+'"/><stop offset=".42" stop-color="#c5eaff" stop-opacity="'+(alpha*.65).toFixed(3)+'"/><stop offset="1" stop-color="#c5eaff" stop-opacity="0"/></radialGradient>');
    return '<g transform="translate('+(x/w).toFixed(6)+' '+(y/h).toFixed(6)+')"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 '+(345/h).toFixed(6)+'" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.13;.82;1" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/><ellipse rx="'+(width/w).toFixed(6)+'" ry="'+(height/h).toFixed(6)+'" fill="url(#'+id+')"/></g></g>';
   };
   content=shimmer('f145-water-glint-a','2.5s','0s',.46,731,490,29,76)+
    shimmer('f145-water-glint-b','3.1s','-1.5s',.42,921,493,42,89)+
    shimmer('f145-water-glint-c','2.8s','-1.4s',.38,785,490,19,63)+
    shimmer('f145-water-glint-d','3.8s','-2.6s',.32,949,482,20,56)+
    shimmer('f145-water-glint-e','2.7s','-.8s',.38,633,580,14,67)+
    shimmer('f145-water-glint-f','3.3s','-1.6s',.35,1053,615,11,54);
  }else if(r.kind==='drift'){
   // One direction only; the tiny translated patch fades out before resetting.
   const dx=(12/w).toFixed(6);
   content=layer('0 0;'+dx+' 0','0;.28;.28;0',v.name==='home'?'35s':'29s');
  }else if(r.kind==='sway'){
   // Keep foliage fixed rather than introduce a visible wobble.
   content='';
  }else{
   // The painted river stays fixed. No repeated sliding image.
   content='';
  }
  if(content)layers.push('<g mask="url(#'+mask+')">'+content+'</g>');
 }
 if(v.name==='valley'){
  // Mist is anchored at the existing painted spray near the base, not over the sky.
  defs.push('<radialGradient id="f145-base-mist"><stop stop-color="#d9edfa" stop-opacity=".46"/><stop offset=".58" stop-color="#d9edfa" stop-opacity=".20"/><stop offset="1" stop-color="#d9edfa" stop-opacity="0"/></radialGradient>');
  for(const [x,y,rx,ry,dur,begin] of [[733,835,95,26,'6.1s','0s'],[914,842,102,30,'7.4s','-3s']]){
   layers.push('<ellipse class="f145-base-mist" cx="'+(x/w).toFixed(6)+'" cy="'+(y/h).toFixed(6)+'" rx="'+(rx/w).toFixed(6)+'" ry="'+(ry/h).toFixed(6)+'" fill="url(#f145-base-mist)"><animate attributeName="opacity" values=".30;.82;.30" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;0 '+(-4/h).toFixed(6)+';0 0" dur="'+dur+'" begin="'+begin+'" repeatCount="indefinite"/></ellipse>');
  }
 }
 const source='<image id="f145-source" x="0" y="0" width="1" height="1" preserveAspectRatio="none" xlink:href="data:image/webp;base64,'+raw+'"/>';
 const masks='<defs>'+source+'<filter id="f145-feather" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="'+(5/w).toFixed(6)+' '+(5/h).toFixed(6)+'"/></filter>'+defs.join('')+'</defs>';
 const scene=masks+'<g'+(mode==='day'?'':' filter="url(#grade)"')+'><use xlink:href="#f145-source"/>'+layers.join('')+'</g>';
 if(mode==='day')return '<svg xmlns="'+svgNS+'" xmlns:xlink="'+xlinkNS+'" width="'+w+'" height="'+h+'" viewBox="0 0 1 1" preserveAspectRatio="none">'+scene+'</svg>';
 // Reuse exactly the static variant's grade, sky and lamp treatment.
 const originalImage=/<image x="0" y="0" width="1" height="1"[^>]*\/>/;
 if(!originalImage.test(staticSVG))throw Error('Static grade source image missing');
 return staticSVG.replace(originalImage,()=>scene);
}
for(const v of variants){
 const raw=fs.readFileSync(path.join('assets',v.source)).toString('base64');
 for(const mode of ['day','dusk','night']){
  const staticSVG=mode==='day'?'':fs.readFileSync(path.join(out,'frame144-'+v.name+'-'+mode+'.svg'),'utf8');
  const svg=motionArtwork(v,raw,mode,staticSVG);
  fs.writeFileSync(path.join(out,'frame1452-'+v.name+'-'+mode+'.svg'),svg);
  console.log('FRAME 145.2 visible water motion',v.name,mode,svg.length,'bytes');
 }
}
