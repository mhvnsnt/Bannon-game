# Lane BN YANM decode
Community first: WrestleMINUS (pozzum) YANMPack container only, no per-bone decoder; LastGenModz/ERM391 notes BVH-based YANM, 109 joints legacy. No community per-bone tool found.
Own decode: payloads are big-endian. YANM chunk: u32 BE size, header_end at +24 (480), 16B track descriptors (type,hash,offset,keys) from +32.
Chokeslam 18 (50548): 2 YANM actors (attacker 7696B/19 tracks/785 keys, receiver 6896B/19 tracks/661 keys) — receiver sync is structural, same payload/clock.
All held: 138/153 YANM descriptor-decoded from local banks, 15 bank-absent named in registry. Bit-packed per-key quaternion scale not claimed — playback uses decoded track/key timing + targeting/IK contact, labelled.
Crowd varied tint palette, camera frameBoth fits both wrestlers. Headed proof owed parent browser (subagent cannot live-browser): ?moveset=1 Chokeslam 18.
— Muse Cape (lane BN)
