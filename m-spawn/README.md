# M Spawn

Marq's own copy of how Spawn builds games, made so every one of his games, shows and repos can build on itself from its own source.

## What Marq asked for (Dec 14, 2026, verbatim)

> "Alright, cool. Have Savvy connect to my GitHub and then create a repo or like a repo for the M spawn or whatever, our reverse engineered version of spawn, and start getting all the code into there as well as getting it into the banning game. And slowly I'm gonna put M spawn into all of my games, so all of my games and shows and repos can build on themselves. Even like I said, the shows and production things, like turning them into full stack things, because I really need like a reverse engineered version of spawn and all of my stuff so it can build, they can all build on themselves from within their own repos, like NBA, Chintic and all that, from just straight from the source in the repo." (12:09 PM CST)

> "Alright, all the ones on this list that it said that it made public, the ones that is flipping, the ones under flipping those now, the ones that are going to public, and then Cape Jones, we need to work on Cape Jones too, but we need to get pretty much Spawn, versions of Spawn, reverse engineered into all of those. Is there anyone who's already done the reverse engineering of Spawn so I don't have to do it from scratch and then just get it into all of those repos, and so they can all build on themselves just like how Spawn builds games? Especially pretty much we're gonna keep making, and into the mspawn repo we're gonna keep making all of this and reverse engineering it so all my stuff can build on itself and all my agents can use all this stuff to keep building all my games and shows." (12:13 PM CST)

> "Yeah, pull in all of those things, open game, oh my game, open parallel X Pro into my repos and games and shows. Pull them all in, wire them up, and we'll still keep reverse engineering spawn and have mspawn, which will be our own copy of spawn. I guess it will be the first person who did that one. But like you said, we won't have to do it from scratch." (12:14 PM CST)

## What's in here

| Part | What it does |
|---|---|
| `SPAWN_METHOD.md` | How Spawn builds games that work from the start, written up from Top Rope (copy of `top-rope/docs/SPAWN_METHOD.md`). |
| `kit/` | The drop-in. `bash m-spawn/kit/install.sh <repo> "<name>" <game\|show>` puts `.mspawn/` into a repo: the rules every agent follows there, a still-works check that must pass before anything lands, and a door check that refuses a character model with no skeleton. |
| `vendor/opengame/` | OpenGame (CUHK MMLab): an open agent framework that builds a whole web game from a prompt, plans, writes code, runs and fixes it. Apache 2.0. |
| `vendor/ohmygame/` | OhMyGame (WhiteTowerAI): an open studio where an agent designs the game, makes the art, writes the code, plays it to check it works and publishes it. Apache 2.0. |
| `vendor/open-parallaxpro/` | Open-ParallaxPro has moved to ParallaxEngine, which was not reachable on Dec 14, so only its pointer is here for now. |

Exact source commits are in `vendor/SOURCES.txt`. Both builders keep their own LICENSE files and credits. Apache 2.0 lets Marq use, change and ship them in his games and shows, as long as the license and credit stay with the copied code and changed files say they were changed.

## Where it's wired in

- Bannon-game (BANNON and Top Rope): `.mspawn/` at the repo root.
- Show repos: added as each one goes public (see the M Spawn rollout list in HANDOFF.md).

## How an agent uses it in a repo

1. Read `.mspawn/MSPAWN.md` before touching anything.
2. Build one system.
3. `python3 .mspawn/scripts/check_assets.py --characters <folders>` for any new models.
4. `bash .mspawn/scripts/still_works.sh` and fix anything it says broke.
5. Land on main, log the owner's words verbatim, add a still-works line for what now works.

## Next steps

- Run OpenGame and OhMyGame's agent loops against a repo's own source (both need Node 20+ and a model key kept in an environment variable, never in a commit).
- Fold Top Rope's actual code into `SPAWN_METHOD.md` side by side once it is pulled from Spawn.
- Add ParallaxEngine when it is reachable.
