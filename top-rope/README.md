# Top Rope: Broken Architect

**Read first:** [docs/OWNER_DIRECTION.md](docs/OWNER_DIRECTION.md), Marq's standing direction for this game.


An original 3D pro wrestling game built on Spawn (spawn.co) in Marq's account (@mhvnsnt), drawing on the BANNON north star and the Off The Top Rope (OTTR) universe.

- Play (private, link only): https://www.spawn.co/@mhvnsnt/top-rope-broken-architect
- Spawn keeps the live source in its own git repo (git.spawn.co). This folder is the home for the game's design, dev log and, once pulled, its source, so it can move to GitHub one day.

## Files
- `docs/DEV_LOG.md`: every request from Marq in his own words, and what was built each round. Read this first so nobody has to repeat a request.
- `docs/REFERENCE_AUDIT.md`: what was taken from BANNON, WWE 2K, Neckbreaker and Ultra-Violence for this game.
- `docs/ROSTER.md`: the BANNON characters being brought over and how they should look.
- `src/`: empty until the Spawn source is pulled (see DEV_LOG, "Getting the source out").

## Rules for anyone working on this
- Keep all names, characters and looks original to Marq's universe. No real wrestlers, no names or likenesses from other games or companies. Reference games inform mechanics only.
- Touch controls on phones are primary. Keyboard is a fallback.
- Build on top of what exists. Don't restart or change the arena, crowd or ring look unless Marq asks.
- Spawn's own rules: Savi is only run while Marq is around; the game stays unpublished until Marq says otherwise.


---

## PULL THE REAL FILES/CODE, NO HAND-TOOLING (owner order 2026-12-18 20:46 CST, emphatic, Bannon/Top Rope convergence + all games)

Show fixes/improvements on VIDEO and keep improving by pulling GTA VI, Lyra/Unreal, WWE 2K26 and every other named game's actual files/code — physics, boning, skinning, meshing, rigging, animation, cloth, collision, the industry-standard way each system is really done — instead of hand-tooling substitutes that keep producing defects/bugs. Research and audit first: the fixes already exist in the held material, agents have access to them, laziness/hand-tooling is why defects persist. This law goes in AGENTS.md, the repos, workflows, pipelines and handoff documents so every agent follows it without being told again.

### Top Rope converges into Bannon (owner order 2026-12-18 20:41 CST)

Top Rope (Spawn.co) converges into Bannon: mix both branches together, Top Rope material fixes/adds to Bannon and vice versa; it is not a standalone silo. Video proof per wave. Savi builds Top Rope; Muse is messenger only for Top Rope unless the owner lifts that. HUD and labeled buttons always stay (names, life bars, labeled controls; text dumps off never means HUD off). Referee-clean standard: every model, fighters included, as clean as the referee/source — no crush/twist/cross/fold; agents audit/watch proof themselves and name defects, never make the owner name them. Source-exact animations first (exactly like the source on both models), then real physics variation on top so moves are not canned and can land/hit differently each time. No procedural ring fallback: the high-quality 2K-parts ring/mat is default; procedural only when the player chooses it, and fallback must fail loud, never silently show.
