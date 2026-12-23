# Attire order rule — Tripo first, then 2K26 / 2K mods, then lesser-quality stuff

> **Repo-relative path:** `assets/models/ATTIRE_ORDER_RULE.md`
> (Companion to `assets/models/CANON_MODELS.md`.)
>
> **Status:** owner-stated rule, 2026-11-23. This document records the rule; it does not
> assign any character's slots. Slot assignments live in the per-character slot table
> at the bottom of this file, filled in separately.

## The rule, in plain words

The owner's own Tripo 3D models go to the forefront of every model they go to.
Then all the 2K26 and 2K mod stuff and everything trails behind them.
Then all the lesser-quality stuff trails behind that, in the attire slots for
each character.

In short: **Tripo first, 2K26 / 2K mods second, lesser-quality stuff last — for
every character, in every attire slot list.**

## The three tiers

### Tier 1 — Tripo (owner's own models) — first / forefront

- The owner's own custom models, made in Tripo AI / Tripo3D Studio.
- 135 GLBs in `assets/models/` of this repo.
- Tier 1 is the **default / first attire** for any character that has one: it is
  what the player sees first, and it sits at the front of that character's
  attire list.
- Tripo models ship as statues — zero skinned bones — and are being upgraded to
  the 2K26 rig (named-part / rigready splits, see `CANON_MODELS.md`).
- **Original Tripo attires are never replaced, only upgraded.** A Tripo attire
  keeps its identity, its look, and its slot; the upgrade work (rigging,
  skinning, re-rig to the 2K26 rig) improves how it moves, it does not swap it
  out for a different model. If a Tripo attire needs work, fix the Tripo model —
  do not substitute a 2K26 or mod model into its slot.

### Tier 2 — 2K26 and 2K mod models — second

- Models pulled from WWE 2K26 and from 2K mods (2K19 / 2K22–2K26 mod work and
  community-extracted 2K models), wired in as attires.
- Tier 2 attires trail behind Tier 1: they fill the slots after every Tripo
  attire for that character.
- Within Tier 2, 2K26 models come before older-2K / mod models where both exist
  for the same character (newest game first), unless the slot table says
  otherwise for a specific character.

### Tier 3 — Lesser-quality stuff — last

- Everything below Tier 2: procedural models, lower-quality ports, placeholder
  or rough models, and anything else that is visibly lesser quality than the
  Tier 1 and Tier 2 models for that character.
- Tier 3 attires go in the last slots, behind every Tier 1 and Tier 2 attire
  for that character.
- Tier 3 is never allowed to jump ahead of a Tier 1 or Tier 2 attire. If a
  Tier 3 model is the only version of an attire, it still sits last; a better
  model arriving later moves in ahead of it.

## What happens when a character has no Tier 1 model

- If a character has **no Tripo model at all**, Tier 2 becomes first: the best
  2K26 / 2K mod model for that character is the default / first attire, and
  Tier 3 still trails behind Tier 2.
- The rule still applies — the order is just Tier 2, then Tier 3, instead of
  Tier 1, then Tier 2, then Tier 3.
- If a Tripo model for that character is made later, it goes to the forefront:
  it becomes the new first attire, and the existing Tier 2 / Tier 3 attires
  shift down one slot. Nothing is deleted to make room for it.

## Rules that always hold

1. **Tripo first, always, where a Tripo model exists.** No 2K26, mod, or
   lesser-quality model outranks a Tripo model for the same character.
2. **Original Tripo attires are never replaced, only upgraded.** Rigging,
   re-rigging, skinning, and decimation are upgrades, not replacements.
3. **The order is per character.** Every character's attire slots follow the
   same Tier 1 → Tier 2 → Tier 3 order, judged on that character's own models.
4. **A better model arriving later slots in ahead of worse ones**, in its tier's
   position — it never pushes a Tripo attire out of the front.
5. **No slot assignment in this document is final until it is in the table
   below.** This document states the rule; the table states the assignments.

## Per-character slot table

> **FILLED IN SYNTHESIS, 2026-11-23.** Assignments below are grounded in
> Lane A's verified file-existence check (`missing-list.md` §C) and the Tripo
> inventory grep (zero Tripo files for any of these 45 names). Every character
> here has NO Tripo model, so Tier 2 is first by the rule; Tier 3 is the
> procedural body, which trails behind. All 45 go live on PR #424 merge —
> until then the live game still shows the procedural body for them. Slot 1
> names the verified example file; where Lane A verified more than one file,
> the count is noted in Slot 2 and the rest are listed in `missing-list.md`
> §C. The 39 characters with no model anywhere (see `pull-in-manifest.md`)
> have no slots to assign — they need NEW models made, Tripo first.

| Character | Slot 1 (Tier 2 — first, no Tripo exists) | Slot 2 | Slot 3+ | Source game/repo for pulled models |
|---|---|---|---|---|
| AGENT_CANUCK | `assets/models/2k26/agent_canuck/agent_canuck_gedo.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K26 pull; live on #424 merge |
| AIR_JORDAN | `assets/models/2k26/air_jordan/air_jordan_americano_dark.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| AKON_WARRIOR | `assets/models/2k26/akon_warrior/akon_warrior_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| ASS_MAN_BILLY | `assets/models/2k26/ass_man_billy/billy_gunn.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| ASTRID | `assets/models/2k26/astrid/astrid_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| AUDITOR_PRIME | `assets/models/2k26/auditor_prime/auditor_prime_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| AUDITOR_SECOND | `assets/models/2k26/auditor_second/auditor_second_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| CAPTAIN_UNITY | `assets/models/2k26/captain_unity/captain_unity_fully_loaded.glb` | 2 more verified files on web branch (see §C) | — | Bannon web branch — 2K26 pull; live on #424 merge |
| CASSIAN_THORNE | `assets/models/2k26/cassian_thorne/cassian_thorne_danielson_2k22.glb` | — | — | Bannon web branch — 2K22 mod; live on #424 merge |
| CELTIC_FURY | `assets/models/2k26/celtic_fury/celtic_fury_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| CHIP | `assets/models/2k26/chip/chip_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| CLUB_GOD | `assets/models/2k26/keith_lee/keith_lee_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| COLD_FROST | `assets/models/2k26/cold_frost/cold_frost_hase_koc2.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| CRUX | `assets/models/2k26/crux/crux_christian_2k22.glb` | — | — | Bannon web branch — 2K22 mod; live on #424 merge |
| DICE | `assets/models/2k26/dice/dice_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| FINANCE_DEMON | `assets/models/2k26/finance_demon/finance_demon_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| GENERAL_VANCE | `assets/models/2k26/general_vance/general_vance_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| GHOST_OF_LAHORE | `assets/models/2k19/pylon/pylon_default.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K19 pull; live on #424 merge |
| GREAT_WHITE_NORTH | `assets/models/koc2/great_white_north/great_white_north_default.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| HAMMER | `assets/models/2k26/hammer/hammer_default.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K26 pull; live on #424 merge |
| HARDCORE_HARRY | `assets/models/koc2/hardcore_harry/hardcore_harry_default.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| HEATH_BROKER | `assets/models/vpw2/heath_broker/heath_broker_default.glb` | — | — | Bannon web branch — VPW2 pull; live on #424 merge |
| HIKARU_ARASHI | `assets/models/vpw2/hikaru_arashi/hikaru_arashi_default.glb` | — | — | Bannon web branch — VPW2 pull; live on #424 merge |
| IRON_TUSK | `assets/models/2k19/iron_tusk/iron_tusk_hawk_nwa.glb` | 2 more verified files on web branch (see §C) | — | Bannon web branch — 2K19 pull; live on #424 merge |
| JOHN_FORD | `assets/models/2k26/john_ford/john_ford_default.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K26 pull; live on #424 merge |
| KENJI_SAITO | `assets/models/vpw2/kenji_saito/kenji_saito_default.glb` | — | — | Bannon web branch — VPW2 pull; live on #424 merge |
| KID_GLIDE | `assets/models/2k26/kid_glide/kid_glide_neville_nxt.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| KRAY_Z | `assets/characters/kray_z/kray_z_default.glb` | — | — | Bannon web branch — character file; live on #424 merge |
| KRUSHA_P | `assets/models/2k26/chris_bey/chris_bey_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| LADY_RHIANNON | `assets/models/2k26/lady_rhiannon/lady_rhiannon_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| LION_OF_PUNJAB | `assets/models/2k26/lion_of_punjab/lion_of_punjab_default.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| MACHINE_TIGER | `assets/models/2k26/machine_tiger/machine_tiger_kawada.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| MASATO_IIDA | `assets/models/koc2/masato_iida_hashimoto.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| MELISSA_KENNEDY | `assets/models/2k26/melissa_kennedy/melissa_kennedy_blend.glb` | 2 more verified files on web branch (see §C) | — | Bannon web branch — 2K26 pull; live on #424 merge |
| PRINCE | `assets/models/2k26/carmelo_hayes/carmelo_hayes_mitb.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| RAJA_ASCENDANT | `assets/models/2k19/shinsuke_nakamura/shinsuke_nakamura_50602.glb` | 4 more verified files on web branch (see §C) | — | Bannon web branch — 2K19 pull; live on #424 merge |
| RED_CLOUD | `assets/models/2k26/red_cloud/red_cloud_tatanka_2k19.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K19 mod; live on #424 merge |
| RYUJI_TATSU | `assets/models/koc2/ryuji_tatsu_tenryu.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| SHAOLIN_SHADOW | `assets/models/2k19/shaolin_shadow/shaolin_shadow_default.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K19 pull; live on #424 merge |
| SLICK_WILLY | `assets/models/koc2/slick_willy_inoue.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |
| SLIME | `assets/models/2k26/trick_williams/trick_williams_rr26.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| THE_CUBIST | `assets/models/2k26/the_cubist/the_cubist_vader_raw_12.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| THE_VANDAL | `assets/models/2k26/the_vandal/the_vandal_hollywood_hogan_98.glb` | — | — | Bannon web branch — 2K26 pull; live on #424 merge |
| X_KID | `assets/models/2k26/x_kid/x_kid_syxx_2k25.glb` | 2nd verified file on web branch (see §C) | — | Bannon web branch — 2K25 mod; live on #424 merge |
| ZENITH | `assets/models/koc2/zenith/zenith_misawa_koc2.glb` | — | — | Bannon web branch — KoC2 pull; live on #424 merge |

> **No Tripo model exists for any of the 45 above** (verified against the
> Tripo inventory, 2026-11-23). If a Tripo model is made for any of them
> later, it goes to the forefront as the new Slot 1 and the Tier 2 model
> shifts down — nothing is deleted.
>
> **The 39 with no model anywhere** (34 roster procedural-only + 5 canon
> non-roster) have no slots to assign. They need NEW models made, Tripo
> first. Full list + the one open lead (D-Lo Brown / WMXIX slot map) in
> `~/workspace/bannon-attire-pull/pull-in-manifest.md`.
