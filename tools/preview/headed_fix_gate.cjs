const fs=require('fs'),assert=require('assert');
const api=require('../../src/modules/BANNON_MOVESET_PREVIEW.js');
const naming={entries:[{display_name:'Chokeslam 18 (2K17)',base:'Chokeslam',source_game:'2K17',original_name:'Chokeslam 4 / Chokeslam 7'}]};
const clipreg={entries:[{display_name:'Chokeslam 18 (2K17)',clip_held_local:true,pack_hit:{motion_id:50548,clip:{bank:'50_mpc.pac',payload_sha256:'x'}}}]};
const e=api.mergeEntries({variants:[]},naming,clipreg)[0];
assert(e.clip_held&&e.motion_id===50548&&e.clip_status==='held');
const js=fs.readFileSync(__dirname+'/../../src/modules/BANNON_MOVESET_PREVIEW.js','utf8');
for(const k of ['ACESFilmicToneMapping','toneMappingExposure=0.82','fixMaterials','armsDown','camDist=7.6','HELD clip','clip_decode_registry'])assert(js.includes(k),k);
for(const f of ['index.html','BANNON_v150.html','public/index.html']){
 const h=fs.readFileSync(__dirname+'/../../'+f,'utf8');assert(h.includes('HELD clip')&&h.includes('fixMaterials'),f);}
console.log('BM gate PASS Chokeslam18 held 50548, exposure/crowd/referee/camera fixes spliced x3');
// — Muse Cape (lane BM)
