const fs=require('fs'),path=require('path');const P=path.join(__dirname,'..');
const hud=JSON.parse(fs.readFileSync(P+'/hud_bindings.json'));
const tree=JSON.parse(fs.readFileSync(P+'/screen_tree.json'));
const cam=JSON.parse(fs.readFileSync(P+'/camera_values.json'));
let fail=0;const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)fail++};
ok(hud.layouts_held_raw===102&&hud.layouts.length===102,'HUD 102 layouts held raw');
ok(hud.catalog_total===106&&hud.missing_raw_6.length===6,'106 catalog, 6 missing named');
ok(hud.layouts.every(l=>/^[0-9a-f]{64}$/.test(l.sha256)&&l.elements.length>0),'every layout sha256+elements');
ok(tree.files.length===39,'39 screen files');
ok(tree.files.some(f=>f.screen_ids.includes('MainMenu')),'MainMenu screen id present');
ok(Object.keys(cam.files).length===11,'11 camera files');
ok(JSON.stringify(cam.files['ThirdPersonCameraData.jsfb']).includes('375'),'ThirdPerson 375 value present');
for(const f of ['README.md','01_FOUND_VS_ZERO.md','02_SCREEN_TREE_NAV.md','03_HUD_106.md','04_CAMERA.md','05_TYPE_ATLAS_TRANSITION_SOUND.md','06_OLDER_AND_OTHER.md','catalog_summary.json','tools/extract_jsfb_index.py'])
 ok(fs.existsSync(P+'/'+f),'exists '+f);
process.exit(fail?1:0);
