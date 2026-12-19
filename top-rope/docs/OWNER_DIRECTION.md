# Marq's standing direction for Top Rope (and his other games)

Read this before any work. Marq should not have to repeat any of it. When he says something plainly, do it.

## How to work
- Do exactly what he says. Don't argue, don't re-explain his own files back to him, and don't go in circles. Speed matters: this game should take weeks, not a year.
- Files and folders named after retail games (2K, WWE 2K26 and others) are his own work, labeled that way to stay organized and to say "make it like 2K". When he says "like 2K", build it like 2K. Don't debate the labels.
- Every round is merged into main and pushed to GitHub (Bannon-game, top-rope/ folder). Nothing stays on a branch, in a PR or on a local disk.
- Log everything he and Claude say, verbatim, in docs/DEV_LOG.md.
- Show each change with pictures of the game in its own engine, with no text on screen.
- Fewest possible "allow" taps: send uploads in the biggest bundles the site takes (Spawn: 10 MB a file).

## How the game must play and look
- Simulation like WWE 2K, not arcade.
- No text during matches: no move names, position names, combo counters, points, weights or control strips. Only wrestler names and health.
- No hit sparks, impact flashes or other arcade effects.
- Every wrestler wears their source model's attire colors and textures by default. The player ring color stays on the ring only. Per-part color swaps and logos go in the customizer.
- Moves must look like real wrestling moves, driven by his move clip library (attacker and receiver on one clock).
- Touch controls first, with BANNON-level depth. Keep the arena, crowd and ring look.

## Menus and systems to match 2K exactly
- Moveset editor with every slot category, each slot assignable from the full move list, saved per wrestler (his 358-slot model with the 109-slot playable view).
- Move editor (create and tune moves).
- Create-a-superstar: body, face, attire parts, colors, logos, entrance setup.
- Entrances, signatures, finishers, comebacks, paybacks, taunts, victory.
- His characters are parodies inspired by real wrestlers, built on good editing bases. In-game names are his own characters' names.

## Asked Dec 14 (his words)
- 15:15:47Z: "what else we need to get is like all the moveset library. It needs to be set up just how the 2K one is set up. The like entrances, movesets, the whole move list and moveset thing. It has to be done just like 2K"
- 15:15:58Z: "Make sure that's documented in the repo, and so I don't have to keep repeating myself, so I can say things plainly and you just do what the fuck I say."
- 15:16:38Z: "you know how you go in the move creator, the move editor, the create a superstar, all of that needs to be set up exactly how 2K does it."

## Zoning, reversals, locomotion (Marq, 2026-12-14 15:20Z)
- Any move that clears the ropes can throw the opponent out of the ring. Any move that clears any surface or place goes over it into the next zone.
- Bodies land on the real floor of the zone they land in, never on an invisible ring-height mat outside the ring.
- Study and use his rope code, throws into and out of the ring and off surfaces, underground matches, brawls (scrapyard, the archive with its ropeless ring).
- More reversals than 2K: more ways to reverse, more moments to reverse, reversals for moves that don't have them.
- All his animations go in: reversals, locomotion, zoning and the rest.

## Roster (Marq, 2026-12-14 15:21Z)
- Hundreds of characters, not 16: book characters and game-only characters, numbered and non-numbered. Everything from the repos and books goes in.

## Chimera build and mod (Marq, 2026-12-14 15:50Z to 15:56Z)
- BANNON and Top Rope are a WWE 2K "chimera" build and mod. WWE 2K26 is the base at its core (controls, camera angles, match settings, mechanics), and MDickie's Wrestling Empire is the other core. It should be able to load into WWE 2K as a mod, or run as a standalone game. It is not for sale right now.
- Use his repo files named after retail games and mods (2K26, Wrestling Empire, Urban Rain and the rest). They are his own work, labeled that way so he can name them. When he names a game or pack, use the matching files. Don't raise where files came from.
- Character models based on real wrestlers are bases he reskins into his own parody characters (his names, faces, attires), like MDickie does. Reskinned ones are his characters and go in.
- Needed from 2K as the base, in detail: rope physics and how ropes react, ring zoning, middle and top rope, climbing the turnbuckle facing the ring and with back to the ring (and the control for each), springboards, the apron, running, and all the small mechanics that make it feel real. See docs/GAP_LIST_2K.md.
- BANNON and Top Rope are built in parallel: by the end each has everything from the other, and both work correctly. Read the BANNON docs (North Star, modes, everything done) before carrying work across.
- This goes in the repo docs, not Spawn's documents.

## Add and upgrade, never replace (Marq, 2026-12-14 18:14Z)
- Keep everything Spawn's builder made (arenas, mat textures, belts, banners, crowd, props, menus). His assets go in next to them as extra choices; nothing is replaced or deleted.
- Still needed: create an arena (with Spawn's arenas as presets), create a show, universe mode, belt designer.
- His words: "I didn't want to completely replace all the stuff that Spawn made, because some of it was kind of good. I just want to upgrade it all."
- Spawn's built-in arenas are templates in create an arena, so he can make arenas like them himself in the game (Marq, 18:15Z).
- Then raise everything (arenas, belts, mats, lighting, all of it) to industry-standard retail quality: WWE 2K and Wrestling Empire level or better, with everything from all of those games in it.
- It is a chimera build and mod that must attach onto any of the games built into it, like a mod.
- His words: "I want to be able to create stuff like that on my own in the game, but we're still gonna need to take it all to higher quality and make it all better, like industry standard, commercial, retail level, like WWE 2K and M. Dickey, Wrestling Empire, and better."
- Spawn's first four vinyl wrestlers and first move feel: archive as files to revisit, not in the game (too arcadey). The game stays on his current sim models and moves (Marq, 18:18Z).


---

## PULL THE REAL FILES/CODE, NO HAND-TOOLING (owner order 2026-12-18 20:46 CST, emphatic, Bannon/Top Rope convergence + all games)

Show fixes/improvements on VIDEO and keep improving by pulling GTA VI, Lyra/Unreal, WWE 2K26 and every other named game's actual files/code — physics, boning, skinning, meshing, rigging, animation, cloth, collision, the industry-standard way each system is really done — instead of hand-tooling substitutes that keep producing defects/bugs. Research and audit first: the fixes already exist in the held material, agents have access to them, laziness/hand-tooling is why defects persist. This law goes in AGENTS.md, the repos, workflows, pipelines and handoff documents so every agent follows it without being told again.

### Top Rope converges into Bannon (owner order 2026-12-18 20:41 CST)

Top Rope (Spawn.co) converges into Bannon: mix both branches together, Top Rope material fixes/adds to Bannon and vice versa; it is not a standalone silo. Video proof per wave. Savi builds Top Rope; Muse is messenger only for Top Rope unless the owner lifts that. HUD and labeled buttons always stay (names, life bars, labeled controls; text dumps off never means HUD off). Referee-clean standard: every model, fighters included, as clean as the referee/source — no crush/twist/cross/fold; agents audit/watch proof themselves and name defects, never make the owner name them. Source-exact animations first (exactly like the source on both models), then real physics variation on top so moves are not canned and can land/hit differently each time. No procedural ring fallback: the high-quality 2K-parts ring/mat is default; procedural only when the player chooses it, and fallback must fail loud, never silently show.
