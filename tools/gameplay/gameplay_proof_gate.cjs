'use strict';
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..');
const mod=fs.readFileSync(path.join(root,'src/modules/BANNON_MOVESET_PREVIEW.js'),'utf8');
let pass=0,fail=0;
function check(name,cond){if(cond){pass++;console.log('PASS',name);}else{fail++;console.log('FAIL',name);}}
check('in-engine moveset=1',/moveset=1/.test(mod));
check('full arena apron/barricade/ramp/tron',/apron/.test(mod)&&/barricade|bar=/.test(mod)&&/ramp/.test(mod)&&/tron/.test(mod));
check('rainbow crowd tiers',/rainbow crowd/.test(mod)&&/setHSL/.test(mod));
check('referee model load',/referee_00_2019/.test(mod)&&/refereeLoaded/.test(mod));
check('quat conversion k26->three',/vals\.push\(q\[1\],-q\[2\],-q\[3\],q\[0\]\)/.test(mod));
check('hips translation track',/J_Hips/.test(mod)&&/VectorKeyframeTrack/.test(mod));
check('mount without DOMContentLoaded',/tryMount/.test(mod));
check('CDN data fallback',/raw\.githubusercontent\.com\/mhvnsnt\/Bannon-game/.test(mod));
check('no stickman',!/stickman/i.test(mod.replace(/NEVER 2D stickman[^\n]*/g,'')));
check('envelope labelled',/ENVELOPE/.test(mod));
const api=require(path.join(root,'src/modules/BANNON_MOVESET_PREVIEW.js'));
check('api exports',typeof api.mergeEntries==='function'&&typeof api.search==='function');
console.log(`gate ${pass}/${pass+fail}`);
process.exit(fail?1:0);
// — Muse Cape (lane BA)
