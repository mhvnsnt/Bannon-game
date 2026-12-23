# Lane AH — mod-pack acquisition for 145 old animations

Routes (details/blockers in assets/data/oldanim_modpack_registry.json):
- PACK_2K19_COMPLETE (106/145): squaredcirclefan Smacktalks 70104, Mega complete pack, non-replacing, createmode_p30 + *_mpc/*_param + motion_param_pcdb + sound_p30.
- PACK_2K18_PORTED (32/145): BlindedByTheGrace Smacktalks 68759, single Mega zip.
- ROUTE_OWNED_GAMES (7/145 + fallback all): extract mot/NN_mpc/NN_param/createmode from owned 2K15-2K20 with X-Packer/Pac Editor (tutorial 69614). Preferred legal route.
- PACK_2K20_INTO_2K19: thread 72037, needs 2K19 v1.04.
- 2K22+: no equivalent numbered ported-moves pack found; CakeTools/CAK from owned game, prowrestlingmods.io partly Patreon-gated.

Decode/targeting: createmode.pac name->hex ID+category; NN_mpc attacker+defender pair (50=front grapple C350-C737, 37 taunts, 42 running strikes, 51 rear, 33 ground); NN_param timing/damage/sync/sound-by-ID; finger/taunt in motion_param_pcdb. Then bone-map 2K26 rig -> IK -> contact -> gate -> replay.

Blockers honest: Mega links 2018-19, live status unverified; packs contain 2K/Yuke's assets, binaries NOT landed in public repo (registry/links only); clips held 0/145, slots wired 145/145 new-variation.
Docs: docs/OLDANIM_145_LIST.md all 145 named; docs/EVIDENCE_INDEX.md 138 evidence folders indexed for all agents.

— Muse Cape (lane AH)
