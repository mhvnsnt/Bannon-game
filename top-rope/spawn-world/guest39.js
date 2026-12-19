// Registered GLBs: keep source intact. Unregistered files can audition bone/clip coverage before registration.
import {stored} from 'lib/motion/stored'
import {model} from './source8.js'
import {model as check} from './probe40.js'
export const guests=[model,check],parts39=['source8','probe40','upload40']
export function guestRig(path){return stored(path,{legs:[],arms:[],chains:[],holds:[]},true)}
export function map39(r){if(!r?.bones)return {};if(r.links39)return r.links39
const map={};for(const bone of Object.keys(r.bones)){
 let s=bone.toLowerCase().replace(/^.*mixamorig\d*/,'').replace(/[^a-z0-9]/g,'');let k=({pelvis:'Hips',hips:'Hips',spine:'Spine',spine01:'Spine',spine1:'Spine1',spine02:'Spine1',spine2:'Spine2',spine03:'Spine2',neck01:'Neck',neck:'Neck',head:'Head'})[s];for(const side of ['Left','Right'])for(const [name,alias] of Object.entries({Shoulder:'clavicle',Arm:'upperarm',ForeArm:'lowerarm',Hand:'hand',UpLeg:'thigh',Leg:'calf',Foot:'foot',ToeBase:'ball'}))if(s===(side+name).toLowerCase()||s===alias+side[0].toLowerCase())k=side+name;if(k)map[k]=bone
}return r.links39=map}
export function slot41(path){return 'cast'+path.split('.')[1]}
function shelf(c){return c.shelf41?c.shelf41.split('|').filter(p=>/^cdn\/value\.[a-f0-9]{64}\.glb$/.test(p)):[]}
export function remember41(c,path){if(!shelf(c).includes(path))c.shelf41=[...shelf(c),path].join('|')}
async function install(c,path){if(!/^cdn\/value\.[a-f0-9]{64}\.glb$/.test(path)){status='GLB REQUIRED';return}
 let name=slot41(path)+'.js',text='export const schema="bool",bounds=5,model='+JSON.stringify(path)+'\n';pending=name;try{if(!shelf(c).includes(path))await files.save([{path:name,text,was:null}],'Register Rig Room wrestler');remember41(c,path);status='REGISTERED  /  ADD MORE'}catch(err){if(err.moved?.[name]===text){remember41(c,path);status='REGISTERED'}else status='SESSION FIT ONLY'}finally{pending=''}}
let status='BUILDER  /  GLB',pending=''
export function fitting(c,button){if(button(1,0,1,status,true)&&!pending){status='SELECT MODEL';files.upload('model').then(path=>{if(path&&path.startsWith('cdn/')){c.guest39=0;c.path39=path;c.clip40=c.shape40=0;status='REGISTERING';install(c,path)}else status='NO MODEL  /  TRY AGAIN'}).catch(()=>status='UPLOAD FAILED')}
const path=c.path39||guests[0],r=path.startsWith('cdn/')&&path.endsWith('.glb')?guestRig(path):null
const list=shelf(c),idx=list.indexOf(path);if(button(2,0,1,list.length?'CAST  '+(idx+1)+' / '+list.length+'   ›':c.path39?'UPLOADED MODEL':'TEST FIT  /  SOURCE 08')&&list.length){c.guest39=0;c.path39=list[(idx+1)%list.length];c.shape40=c.clip40=0}if(button(3,0,1,r?.fault?'RIG UNAVAILABLE':(r?.count||0)+' BONES   /   '+Object.keys(map39(r)).length+' MATCHED'))c.shape40=(c.shape40+1)%((r?.morphs?.length||0)+1);if(button(4,0,1,(r?.morphs?.length||0)+' MORPHS   /   '+(r?.clips?.length||0)+' CLIPS   /   '+c.shape40+' : '+c.clip40))c.clip40=(c.clip40+1)%((r?.clips?.length||0)+1);let i=guests.indexOf(path);if(i<0&&r?.bones&&Object.keys(map39(r)).length>=8&&/^cdn\/value\.[a-f0-9]+\.glb$/.test(path))i=idx>=0?3:2;if(button(5,0,1,i<0?'CHECKING CAST':c.guest39?'RESTORE ROSTER LOOK':'WEAR IN MATCH',i>=0)&&i>=0)c.guest39=c.guest39?0:i+1
if(button(6,0,1,c.path39?'SOURCE 08':'TEST CLIP + MORPH')){c.guest39=0;c.path39=c.path39?'':check;c.clip40=c.shape40=c.path39?1:0};if(button(7,0,1,'PLAY'))c.panel=0}
