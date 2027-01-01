/* Gate: counts, sources, camera math, cage law. Muse Fringe. */
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..');
const base=JSON.parse(fs.readFileSync(path.join(R,'controls_2k26_base.json')));
const owner=JSON.parse(fs.readFileSync(path.join(R,'owner_layer.json')));
const hud=JSON.parse(fs.readFileSync(path.join(R,'hud_layouts_pack.json')));
const cam=require(path.join(R,'camera_module.js'));
let pass=0,fail=0; const t=(name,ok)=>{ok?pass++:fail++;console.log((ok?'PASS':'FAIL')+' '+name);};
t('base rows >=120',base.rows.length>=120);
t('base every row sourced',base.rows.every(r=>r.source&&r.xbox&&r.ps5&&r.keyboard&&r.touch));
t('base systems >=15',new Set(base.rows.map(r=>r.system)).size>=15);
for(const s of ['strikes','grapples','defense','carry_drag','weapons','tag_ai','manager','referee','pin','submission'])
  t('system '+s,base.rows.some(r=>r.system===s));
t('owner rows >=20',owner.rows.length>=20);
t('owner proposals labeled',owner.rows.filter(r=>/jog|misdirection|dynamic/i.test(r.name)).every(r=>/PROPOSAL/.test(r.status+r.binding)));
t('hud 106 layouts',hud.layouts.length===106&&hud.counts.total===106);
t('hud pixel unknown named',hud.layouts.every(x=>/UNKNOWN/.test(x.pixel_positions)));
const two=cam.hardCam({fighters:[{pos:[-1,0]},{pos:[1,0]}],aspect:16/9});
t('hard cam eye +Z looking at ring',two.eye[2]>6&&Math.abs(two.look[0])<1.5&&two.fov===50);
const eight=cam.hardCam({fighters:Array.from({length:8},(_,i)=>({pos:[i-3.5,(i%3)-1]})),aspect:9/16});
t('portrait 8-fighter fits farther',eight.eye[2]>=two.eye[2]);
const tp=cam.thirdPersonCam({fighters:[{pos:[0,0]}],yaw:0.5});
t('third person RS modifier required',tp.rsModifierRequired===true&&cam.rsActionNeedsModifier(true)===true&&cam.rsActionNeedsModifier(false)===false);
const cage=cam.cageFade([0,3,5.2],3.4);
t('cage walls stay, nearest fades',cage.removed.length===0&&cage.nearest==='south'&&cage.panels.south>0&&cage.panels.north===0);
const ring=cam.directorShot({fighters:[{pos:[0,4]}],zone:'floor',aspect:16/9});
t('director floor=ringside',ring.shot==='ringside');
console.log(`GATE ${pass}/${pass+fail}`); process.exit(fail?1:0);
