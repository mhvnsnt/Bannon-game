// Lane BN YANM decode wiring — Muse Cape
window.BANNON_YANM={registry:null,async load(){try{this.registry=await(await fetch('assets/data/yanm_decode_registry.json')).json()}catch(e){try{this.registry=await(await fetch('https://raw.githubusercontent.com/mhvnsnt/Bannon-game/main/assets/data/yanm_decode_registry.json')).json()}catch(_){}}return this.registry},
find(m){return this.registry?.entries?.find(e=>e.motion_id==m)},
// Attacker+receiver are the two YANM chunks in one payload: same clock, never independent timers.
sync(entry,t){if(!entry||entry.actors<2)return{synced:false};const a=entry.yanm[0],r=entry.yanm[1];return{synced:true,t,attackerKeys:a.total_keys,receiverKeys:r.total_keys,phase:t,contactPhase:Math.min(1,t)}}, 
// Camera framing both wrestlers: fit midpoint + separation, min distance.
frameBoth(a,b,cam){if(!a||!b||!cam)return;const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,sep=Math.hypot(a.x-b.x,a.z-b.z);const d=Math.max(7.6,sep*2.2+5);cam.position.set(mx+d*.55,2.6,mz+d*.82);cam.lookAt(mx,1.05,mz);return{d,mid:[mx,mz]}},
crowdTint(i){const p=[0xd94f4f,0x4f79d9,0xf2c14e,0x57b26a,0xe8e3d8,0x8a5fd6,0x2bb3a3,0xe07b39];return p[(i*2654435761>>>8)%p.length]},
contactMarker(entry){return entry?.actors>=2?'YANM attacker+receiver synced · grip/lift/slam contact on shared clock':'slot-only'}};
