'use strict';
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..');
const mod=fs.readFileSync(path.join(root,'src/modules/BANNON_MOVESET_PREVIEW.js'),'utf8');
let pass=0,fail=0;
function check(n,c){if(c){pass++;console.log('PASS',n);}else{fail++;console.log('FAIL',n);}}
check('no procedural geometry',!/BoxGeometry|CylinderGeometry|SphereGeometry|PlaneGeometry/.test(mod));
check('real arena GLB loaded',/loadAsset\('arena',ARENA\.arena/.test(mod)&&/arena2k26_lod\.glb/.test(mod));
check('real ring kit GLBs',/ring_mat\.glb/.test(mod)&&/led_apron\.glb/.test(mod)&&/corner_post\.glb/.test(mod)&&/rope\.glb/.test(mod));
check('real barricade/floor/tron',/barricade_modern_led_lod2/.test(mod)&&/floor\.glb/.test(mod)&&/titantron\.glb/.test(mod));
check('real audience bodies',/audience\/M_00_textured/.test(mod)&&/F_00_textured/.test(mod));
check('referee GLB',/referee_00_2019/.test(mod));
check('mat top/floor drop constants',/MAT_TOP=1\.067/.test(mod)&&/FLOOR_DROP=0\.85/.test(mod));
check('fail loud no substitute',/no procedural substitute/.test(mod)&&/assetFailures/.test(mod));
check('assets api exposed',/api\.assets/.test(mod));
for(const f of ['BANNON_v150.html','index.html']){
 const s=fs.readFileSync(path.join(root,f),'utf8');
 check(f+' spliced real assets',/REAL_RING_KIT/.test(s)&&!/rainbow crowd/.test(s));}
console.log(`gate ${pass}/${pass+fail}`);
process.exit(fail?1:0);
// — Muse Cape (lane BD)
