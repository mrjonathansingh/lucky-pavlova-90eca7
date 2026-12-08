#!/usr/bin/env bash
set -euo pipefail
# All five Hidden Village build assets are local. Earlier Home/Schedule art is
# temporary recovery while the 141.4 deployed source bytes are unavailable.
node <<'JS'
const fs=require('node:fs'),crypto=require('node:crypto');
for(const [section,source,hash] of [
 ['home','frame139-leaf-home.webp','413b5dabe602fadff1137b2c8802b2ce53c9a6cbaf69f8cf458a54991544aa13'],
 ['schedule','frame139-leaf-schedule.webp','ee1452ea95b6b12fbd631a0f1d10d6a199169a6e42c6d9984e65821549f79471'],
 ["discover","frame1414-valley.webp","beb1c323f00756201d28b3300a1752d5f52298789b6650417a9cc24f0073f9aa"],
 ["settings","frame1414-team7.webp","75747f8fe8a3b76a5dd5d8b24c3d26e1088b0457cfa2454473f33f9fa0832cd2"],
 ['library','frame1412-akatsuki.webp','7cfc5f6f335f36346814ccd292a07894e03020c2ea892d0317cc0214ed39b42f']
]){
 const bytes=fs.readFileSync('assets/'+source);
 if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Hidden Village '+section+' artwork mismatch');
 fs.writeFileSync('frame-preview-output/assets/frame141-leaf-'+section+'.webp',bytes);
 console.log('Hidden Village scene',section,'verified local',bytes.length,'bytes',source);
}
JS
