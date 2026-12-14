# How Spawn builds games that work from the start (first write-up)

Dec 14, 2026. Marq: "look at the code changes, look at his work. Pretty much reverse engineering its work over into my repos and into my agents' workflows ... so the agents can build more properly on my games ... like how Spawn does, because it pretty much is like it's doing it well from the start."

Sources so far: Spawn's own build guide (spawn.co/llms.txt), Spawn's "What Spawn is for" page, and what Savi said and did in rounds 1 to 6 of Top Rope. Savi's actual code is not in here yet (see "Getting the code" at the end). Round 7 asks Savi for build notes per change; those get added here.

## 1. The shape of a Spawn game

- **The repo is the game.** No build step, no deploy step. A push to main is live in seconds. There is nothing between "merged" and "playing", so nothing sits half-done on a branch.
- **One small file per object.** Every object in the world is one YAML row: shape, material, physics body. A broken row is refused at push time with the row, line and field named.
- **Behavior lives on the thing that behaves.** Each moving object has its own script with `update(ctx, dt)`. Rules that cover everyone (score, win, match state) live once in `sim.js` `tick(ctx)`. Input arrives in one place, `onInput(ctx, input)`. The HUD is plain HTML in one file, `scripts/ui.js`.
- **Only three kinds of physics body.** character (walks), static (stands), dynamic (falls). Fewer choices, fewer ways to break.
- **Shared, seeded state.** Match state lives in `ctx.world.state`, per-object state in `ctx.self.state`. Randomness only from `ctx.random()`, time only from `ctx.now()`. Every machine computes the same result, so multiplayer can't drift.
- **Rigged models are checked at the door.** A character .glb without a skeleton is rejected (`body_no_rig`) instead of loading and then looking wrong.

## 2. How Savi works, round by round (observed)

1. **Says the plan back in one line first** ("i'll start with titan carrying viper, then reverse them"). The plan names the test, not just the feature.
2. **Builds in the order asked, one system at a time,** and reports progress as each lands ("grab, then use the right stick ... i'm working on stun and footwork next").
3. **Keeps everything that worked.** Every report opens with what stayed ("all six wrestlers, the arena and the hardcore rules stayed").
4. **Tests every change in a real match against the CPU,** including the hard case (the weak wrestler lifting the heavy one, phone landscape touch, the CPU using the new move).
5. **Reports numbers, not adjectives.** "Rocked window 1.68 seconds", "dropped him with 64 health left", "Viper 84 kg, Titan 149 kg".
6. **Shows proof.** Pictures from its own test at the moment that shows each change.
7. **Tells the player how to use it** in one line at the end ("try grab, then drag the right stick up").
8. **Leaves the next step named** ("i'm checking the phone release").
9. **Stays inside the engine's limits** and imitates what the engine can't do (no ragdolls, so falls and spine bend are animated and scripted forces).

## 3. Lessons for Marq's agents (Muse and the others)

These are the habits that make Spawn's work "work from the start". Each one maps to a failure listed in OWNER_COMPLAINTS.md, BANNON_GAMEPLAY_FAILURE_MATRIX.md and the handoffs in the Bannon repo.

1. **Main is the live game.** Every change lands on main and is playable the same turn. No work left on a branch, in a PR, or on an agent's disk. If a check fails only on known infra problems, merge anyway; if the change breaks the game, fix it before anything else.
2. **One system per change.** Build, test and land one system, then the next. Don't stack five systems into one push.
3. **Keep a "still works" list and check it every time.** Before landing, play the things that already worked (move, strike, grapple, pin, every wrestler loads) and say they still work.
4. **Test in a real match, with the hard case.** Not a unit test alone: run the actual game, both sides of the move, the heaviest and lightest wrestler, touch controls on a phone-sized screen, and the CPU using it.
5. **Report with numbers and pictures.** Every report gives measured values and a screenshot or clip from the running game at the moment that shows the change.
6. **Refuse bad inputs at the door.** Check each asset when it comes in (has a skeleton, right scale, clips play) and reject it there, not at runtime.
7. **Shared state in one place, randomness seeded.** One match-state object; one input entry point; one HUD file. No hidden globals spread through a 10 MB HTML file.
8. **Small files, one per thing.** Split BANNON_v150.src.html into one file per system (input, crane, exertion, impact, footwork, pins...) so an agent can change one without breaking the others.
9. **Say the plan in one line, then do it; say what's next.**
10. **Stay inside the engine.** Imitate what the engine can't do instead of fighting it.

Next draft adds: Savi's own build notes for round 7 (files touched, how state and animation connect, how it tested), and, once the code is pulled, side-by-side examples from Top Rope's actual files.

## 4. Getting the code, and Spawn's rules on it

- Spawn's own page "What Spawn is for", under "You can", says: "Projects are git repos and an outside agent like Claude Code or Codex can pull them." So pulling Top Rope's code out is allowed.
- The same page, under "You can't", says: "Use Savi to build for other engines or platforms." "No porting to Roblox, Steam, Unity, etc." "And please don't prototype here just to ship the version that works somewhere else." It also says "We look at usage, and accounts that mostly use Spawn this way get banned."
- So: copying Top Rope's code into Marq's repos as his own record, and teaching his agents its methods, is fine. Shipping that code as the build of another game outside Spawn is what Spawn bars.
- Pulling needs a Spawn token, which only Marq can make (Menu > Agents > Tokens). The clone command is `git clone https://git.spawn.co/@mhvnsnt/top-rope-broken-architect.git` with the token kept in an environment variable, never in a commit.

## 4. More of how Savi builds (seen 2026-12-14, rounds 26 to 29)
- **One round, one theme.** Each round opens with a plan line, then short progress lines as she plays the game herself ("i'm playing your game"), then a "round N · programmer notes" block with counts, what passed, what is partial and one specific question. Copy this for Marq's agents: every round ends with counts, tests run, what is still partial, and one question.
- **She tests in the running game, not in theory.** Example: "both climbs passed. zone faces in, mod + zone puts your back to the ring. zone again reaches the top." Each claim names the input and the result.
- **She checks data before wiring it.** All 6,003 takes went through a packed-data check before mapping; she matched 1,442 records by motion id and 11 by name, and left the rest to a manual picker instead of guessing.
- **She fixes what the camera shows.** "the hard cam caught a lighting truss across both wrestlers. i'll move it inside the rig and retake the arena photo." Screenshots are evidence, retaken when they show a flaw.
- **She keeps the UI fast with big data.** "i'll split up the new reel list so opening the wardrobe doesn't sort thousands of clips at once."
- **She builds controls beside the ring** so each change is visible at once (camera angles and arena controls placed next to the ring).
- **Messages typed while she works are queued** and read before her next step. Uploaded files land as /cdn/source-upload-*.zip in the project.
- **She won't export source herself.** Asked for a source zip, she said: "i can't send a source zip. i'm here to build in spawn, and outside work would end that for everyone." She then posts a key card for an outside agent ("Paste this into Claude Code or Codex").

## 5. Getting the code out, and GitHub
- Spawn has no GitHub connection in its settings, and Savi does not connect to outside services.
- The way out is the other direction: Menu > Agents ("Claude Code, Codex or Cursor can build here with you") with Tokens and "Invite an agent". The key card Savi posts is the same thing.
- Marq copies that key into one of his own coding agents (Claude Code or Codex). That agent clones git.spawn.co/@mhvnsnt/top-rope-broken-architect.git, copies the code into Bannon-game top-rope/ and his other repos, and pushes to main. The key stays in an environment variable, never in a commit or a chat log.
