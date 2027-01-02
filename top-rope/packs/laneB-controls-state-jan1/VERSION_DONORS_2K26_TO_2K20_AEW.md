# Version donors controls/state/CPU/breakers — recent-first — Muse Fringe
Donor = labelled version, never passed as 2K26 file data. Guide/official sources, Jan1 2027 search.

## WWE 2K26 (base)
Same core as 2K25: Grab Circle/B enters grapple state, Light Square/X, Heavy Cross/A, Irish Whip Circle/B in grab, Finisher R2+Cross/RT+A, Signature R2+Square/RT+X, Submission R2+Circle/RT+B, Payback R2+Triangle/RT+Y, Reversal/Dodge Triangle/Y, Block hold Triangle/Y, Breaker = press same attack type during combo/grab, Climb R1/RB+direction, Pin R-down, Drag L1/LB in grab, Carry R1/RB in grab, Change Target R3, Change Stance L3. 30 combos per superstar, combo ender can be grapple. Stamina affects reversal ability (2K26). Start-of-match actions + trading blows/chain wrestling options. Sources: thesmackdownhotel.com/news/wwe2k26/wwe-2k26-controls-scheme-full-guide-for-ps5-xbox-series ; spottis.com/games/wwe-2k26-controls/ ; local.defkey.com/wwe-2k26-shortcuts (keyboard).

## WWE 2K25 (donor, closest)
Controls identical core to 2K26 incl. Breaker Square/X/O. NEW systems that matter for CPU/state: AI Settings per move — Priority (Very Low/Low/Average/Preferred/Favorite), Repetition (Default/Allow Repeats/Allow Flurry/Prefer Flurry), Timing (Any/Avoid Early/Prefer Early/Early Only/Late etc.); AI tendency sliders (Combo, Combo Selection Towards/Neutral/Away, Light/Heavy Grapple, Environmental Grapple, Dodging, Instant Recovery, Ring Escape, Pin Combo); Chain Wrestling buff at match start, switch/wrench/drive-to-ropes + hotspot; Reversal Practice per move in Create-A-Moveset; third-person camera right-stick actions need RT hold. Official: 2k.com/games/wwe-2k/wwe-2k25/ringside-report/gameplay/ ; gamerant AI tendency + moveset guides. Steam AI moveset guide: combo ender types (Stun/Knockdown/KO/Technical Takedown/Light Grapple/Heavy Grapple/Submission finish), carry priority LOW to stop CPU spam, light grapples early heavy late. steamcommunity.com/sharedfiles/filedetails/?id=3472834342

## WWE 2K24 (donor)
Same grab/combo/breaker core, no reversal stock limit, block/dodge. AI slider names prove CPU table fields exist: AI Standing Strike/Grapple Reversal Rate, Ground Strike/Grapple Reversal, Finisher Reversal, Foreign Object Reversal, Grab Breaker Rate, Combo Breaker Rate, Combo Rate, Submission Rate, Grapple Rate; reversal window sliders: Basic, Ground Attack, Signature/Finisher, Weapon. thesmackdownhotel 2K24 controls; progameguides realistic settings (slider names).

## WWE 2K23 (donor)
Same as 2K22 core + new pin/kick-out minigame. Breaker, block, dodge present. thesmackdownhotel 2K23 controls.

## WWE 2K22 (donor, scheme origin)
New scheme introduced: Grab state, Light/Heavy strike+grapple, 30 combos, combo ender grapple, reversal stock REMOVED, block hold Triangle, breaker same-type. CakeTools extracts 2K22-23 bakedfiles; charactermapping.jsfb in bakedfile00.cak Characters folder (SmackTalks tutorial) — same jsfb/cak family as 2K26, so 2K22-25 jsfb tables are format donors. thesmackdownhotel 2K22 controls; smacktalks.org/forums/topic/77748

## WWE 2K20 (donor, Yuke's-exit / VC sole, different scheme)
Tap/hold scheme: Strike Square tap / Strong hold, Medium Grapple Cross tap / Strong hold, Reversal Triangle/Y with LIMITED reversal stock recharging, Minor reversal 1 stock, Major reversal mid-move 2 stocks + opponent debuff/no-reversal window — this explains 2K26 MajorReversalList/Lv files surviving in catalog. Signature/Finisher Strike+Grapple together, Payback hold R2+Triangle, manual targeting default, chain wrestling both grapple / hold R2+Square, front facelock working holds + limb target. Modding: WrestleMINUS read-only 2K20 bakedfiles, DDS/baseline extraction; Data Editor POFO/MOVESET. thesmackdownhotel 2K20 controls + manual PDF.

## WWE 2K19 (donor, Yuke's-era most decoded)
PAC/HSPC/SHDC/YOBJ/YANM, POFO/MOVESET/TEAM_INFO/ATTIRE_NAMES decoded editors: Data Editor 2019 (Caveman), Custom Character Tools, WrestleMINUS github.com/pozzum/WrestleMINUS (MIT, BPE/ZLIB/OODL, YANMPack animations), Genesis github.com/2KLive/Genesis (Pofo/Moveset 18 categories, JSON export). Moveset category structure is the donor for eligibility slots; reversal stock/Major system same family as 2K20. No state-graph decomp found.

## AEW Fight Forever (other, Yuke's Unreal 4.27)
Split reversals: Reverse Grapple L1/LB, Reverse Strike R1/RB, tap = reversal just before hit, hold = guard; small window, no prompt; evade double-tap direction; Grab X/A hold strong, grapple state then face buttons + direction; momentum meter to Signature (taunt d-pad up-down) then Special/Finisher R-stick; weak/strong tap/hold arm/foot/grapple (AKI/No Mercy lineage); Easy Countering option. Modding pre-done: FModel UE4.27 + pakchunk0-10, GameData folder is main data, UModel materials build, Custom UProject from UE4SS header dump with DataTables/DataAssets/enums/structs (Nexus mods/29, sprite.pw AEW UProject 2026) — header/data-table donor route is MORE decoded than 2K jsfb for state/CPU enums. thesmackdownhotel AEW controls; modding.wiki/en/aewff/developers/fmodel (AES key on wiki, not copied here).

## What to wire first from donors
1. 2K26 base map (already landed) + breaker same-type rule + block/dodge.
2. 2K25 AI Priority/Repetition/Timing + tendency sliders as CPU table schema until CharAI_TopNode decoded.
3. 2K24 AI reversal/breaker/combo rate + window sliders as tuning schema.
4. 2K20 Minor/Major reversal stock as optional owner layer; MajorReversalList extraction decides if 2K26 still uses it.
5. AEW split strike/grapple guard as alternate defensive layer candidate, labelled AEW donor.
6. 2K19 moveset 18-category slot structure for eligibility until AttackData decoded.

Sign: Muse Fringe
