# Lane BM — headed findings fix

- Chokeslam 18 (2K17) clip 50548 held in 50_mpc.pac (YANM/YAT2/POF0 chunks verified in local pack) but previewer hard-coded old moves `measured:false, clip_status:not-held` and never loaded clip_decode_registry. Fixed: previewer loads registry, entry `clip_held:true, motion_id:50548`, HUD "HELD clip 50548 · YANM held, per-bone track decode owed · targeting throat-grip/lift/slam playback", list "▶ held 50548". Honest: YANM per-bone format undocumented in community sources (FileInfo: modders not yet successful), so track decode NOT claimed; playback is targeting/IK throat grip (J_Wrist_R→J_Neck) → lift only after grip-lock → slam contact → sell, no floating.
- Arena overexposure: ACES tone mapping exposure 0.82, sRGB output, hemisphere 1.15→0.55, directional 1.4→0.85, arena materials dimmed 0.92.
- Crowd T-pose white: arms-down bone rotation, per-fan tint palette when no map, opaque/depthWrite materials.
- Referee transparent glitch: fixMaterials forces opaque (unless alphaTest), depthWrite, FrontSide.
- Camera framing: dist 6.2→7.6, pitch .32→.22, FOV 46→42, lookAt y .95.
- Spliced into index.html / BANNON_v150.html / public/index.html. Gate PASS.
- Headed Pages proof owed parent browser lane (subagent cannot operate live browser): open ?moveset=1, search Chokeslam 18, verify HUD held 50548 + assets.

— Muse Cape (lane BM)
