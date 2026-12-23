# BANNON lane Q1 — weapon_strike + apron/floor clips (2026-12-23)

Base: main c426cfb. Lane L2 (PR #33) left wiring/playback 14/15 dedicated,
`weapon_strike` missing; lane O (PR #30) extracted the weapon banks
refs-only. This lane decodes from the held banks with the landed
`tools/zoning/k26_decode.py` port and lands decoded `.json.jgz` clips —
the same pattern lane L2 landed (416 clips), no new raw-track format.

## Decoded + landed (staged)
165 clips, 11,936,744 B, 0 decode fails, manifest 6,216 → 6,381:
- Weapon refs, all variants: 15030 Chair Strike vs Standing (34),
  15038 Running Chair Strike (34), 15042 Chair Strike vs Downed (38),
  15085 Kendo Yes Lock OMG (18; prop/26-track variants, labelled in
  lane O wiring). Banks MotionArea_15001_15032 + 15037_15340 held
  locally (lanes L2/O copies, sha256 in lane O wiring).
- Apron motions held in local banks but never landed (18 motions,
  36 clips): 4729/4820/4821/4850 reach-from-apron set, 37773 Vikingo
  Ring-Out-To-Apron, 53001/53002/53017/53026, 57001/57002/57005/
  57008/57010/57012/57020/57032/57046 apron suplex/slap/destroyer set.
- Ring-outs in held bank 37700_37750 (5 clips): 37702 Slingshot,
  37704 Rolling, 37709 Sliding Ring Out.

## Wiring (15/15 dedicated-held)
`zoning_anim_wiring.json` regenerated via `anim_wire_audit.py` with new
per-edge OVERRIDE table (audit output verified byte-equal to staged
wiring). Before, richest-variant auto-pick shared motion 56921
(Apron Powerbomb) across floor_to_apron AND apron_to_ring. Now distinct
per edge, no shared clip:
- weapon_strike: 15030 Chair Strike vs Standing, primary
  FDC40D01801F8F7A (411f/73trk — exactly lane O's primary pick),
  34 variants held.
- apron_to_floor: 57004 Apron Guillotine Drop (305f/73trk, h 1.25 m).
- floor_to_apron: 53007 2K26 Apron DDT 1 (494f/73trk, travel 2.78 m).
- apron_to_ring: 4820 Reach - Forearm from Apron -> Ring (111f/73trk,
  travel 0.26 m). 4821 Step-Thru from Apron -> Ring is landed too but
  root-static (travel 0.0 m, in-place reach variant), so it is not the
  gate primary — named honestly, not hidden.
- ring_to_apron unchanged: 37703 Female Ring Out 1.

## Denominators
- Zoning edges dedicated-held: 14/15 → **15/15**; weapon_strike refs
  held 0/4 → **4/4**.
- Apron named rows (audit, current move-map): 16/121 → **33/121**;
  motions 12/66 → **29/66**. (Task brief said 9/121 per lane I/M;
  lane L2 had already raised it to 16/121.)
- Ring-out/exit rows: 9/12 → **12/12**.
- Apron edge refs held: apron_to_floor 2/6, floor_to_apron 5/6,
  apron_to_ring 5/6, ring_to_apron 6/6.

## Playback gate
`anim_playback_gate.py --strict`: **15/15 PASS, exit 0**,
held_playback_pass=true, wiring_complete=true, missing=[].
weapon_strike played variant FDB30E0180111DFA (238f/64trk, travel
4.67 m — gate plays the max height+travel variant, as for every edge;
wiring primary remains lane O's 411f pick). Proof tile eye-checked:
15 green edge bars, weapon/apron travel curves readable.

## Honest missing (not fabricated)
- apron_to_floor refs 43102/43103/43100 (bank 43100_43150) and 45692
  (45690_45700): banks not held locally — extraction owed, listed in
  wiring `extraction_owed_banks`.
- floor/apron 53050 Apron Backbreaker (bank 53050_53100): not held.
- Apron rows still unheld 88/121: most are sentinel motion 65535
  (unlinked) or in banks not held on this VM.
- Weapon motions beyond the 4 zoning refs (lane O: 158 motions /
  3,486 entries refs-only) are NOT decoded here; only ref motions
  landed, same selection rule as lane L2.

— Muse Cape (lane Q1)
