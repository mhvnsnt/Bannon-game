# Mishima Dojo / playable match switch

Audit: scripts/lib/data/manifest.json lists one GLB plus SOURCE.md in tekken_01_mishima-dojo.zip. The installed dojo GLB contains zero images. No corresponding dojo texture set located. No cup identified in the held show archives or ringside kit: the Can is a rubbish bin. No invented drinking prop. Previous verification of the four archives not repeated. No change to CAM assignments, pose data, clothing, T7 format assumptions or receiver logic. No assets removed.

- booth.js: pre-bell Production → Motion Lab → DOJO MATCH ON. First seat selects the standard ring venue and base stage kit. Toggle off for the default; alternate kit/site overrides dojo. MISHIMA DOJO still opens the solo clips.
- show100.js: reuses the corrected local dojo model (assigned colors), 1.55× for space 1; floor lowered to clear the existing 28 m rubber platform. Static local accent lamps. Space 2 unchanged scale. The model isn't a collider. No new rules or physics bounds.
- arena.js, venue.js, arenaGlow.js: collapse legacy backdrop vertices when a visible local hall occupies space 1. fleet99.js and player76.js: suppress default arena and seats only for the first seat's dojo choice, leaving officials and the ring in service.
- show100.js: project ringside chair (props 10), not T7, scaled low behind sit_idle and placed aside for sit_stand. Not a claim of synchronized contact: installed 150-key hips heights range 0.38378–1.09950 m on sit_idle and 0.93978–1.08369 m on sit_stand; the latter turns upright, not a rise from seated. No prop socket. drink still empty handed. Need original Mishima Dojo texture maps and a drinking cup model; a chair-matched seated-to-standing clip would be required for actual seated rise without reauthoring the supplied movement.

Verification scope: desktop preview, arena switch, clean solo samples, return to play / movement with referee, not a full match, online, contact or frame-by-frame inspection.
