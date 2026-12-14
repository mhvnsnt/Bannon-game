# Bringing Savi's Top Rope code into Marq's repos

Marq, Dec 14 18:58Z (verbatim): "Yeah, and then when we bring everything over, all the files and code and everything that Savvy made into the Bannon build, the Bannon Slim build, and the Bannon Spawn build repos, and get it all wired up and working, then we'll be able to just make it use the damn the files and stuff that it said it won't be able to use on their website. We'll just make it use it within our repos once we get all of the files and code from their website pulled over. You see what I'm saying? Instead of making their website use the shit it's denying."

## Which repo is which
- BANNON build (full library): `mhvnsnt/Bannon`. The 150 GB archive with BANNON_v150.html.
- BANNON slim build: `mhvnsnt/Bannon-game`. Its README calls it "the slimmed BANNON rebuild".
- BANNON Spawn build: `mhvnsnt/Bannon-game`, folder `top-rope/`. Top Rope already lives here. Put Savi's pulled code at `top-rope/spawn-world/`.
- `mhvnsnt/Bannon-play` also exists (public, pushed today). It has an empty README, and this session can't open it. Marq can say if it should get a copy too.

## How to get the code out of Spawn
- Spawn has no download or export button. The This game, Settings and Mods menus were checked on Dec 14.
- Each Spawn world is a git repo: `https://git.spawn.co/@mhvnsnt/top-rope-broken-architect.git`.
- Cloning it needs a Spawn token, and only Marq can make one (Menu > Agents > Tokens, or spawn.co/settings/tokens).
- This cloud workspace also can't reach git.spawn.co: its network blocks that host.
- So the pull has to run in Marq's own Claude Code or Codex session on his computer.
- Round 35 asks Savi to list every code, data and asset file in `handoff35.md`, as a checklist for the pull.

## Steps for Marq's own coding agent
1. Make a token in Spawn (Menu > Agents > Tokens) and set it as an environment variable on your computer. Never put it in a commit or a chat.
2. `git clone https://git.spawn.co/@mhvnsnt/top-rope-broken-architect.git`
3. Copy the clone (everything except `.git`) into `Bannon-game/top-rope/spawn-world/`, then commit and push to main.
4. Copy the same code into `mhvnsnt/Bannon` under `top-rope/spawn-world/`, then push to main.
5. Pull again after each Savi round so the repos stay current.

## Spawn's own rules on this (from SPAWN_METHOD.md, verbatim)
"Use Savi to build for other engines or platforms." (listed under "You can't")
"No porting to Roblox, Steam, Unity, etc."
"And please don't prototype here just to ship the version that works somewhere else."
"We look at usage, and accounts that mostly use Spawn this way get banned."

The code runs on Spawn's own engine (yaml plus ctx scripts). That it won't run as-is outside Spawn is inferred, not tested.

## Round 35 update
Savi reports `handoff35.md` in the Spawn world lists 250 world files and 219 literal asset references. New files this round: match.js (rope wear, contact, finishes), booth.js (ring presets, cpu sequences), zones.js (footing over wreckage), bin35.js, ember35.js. Round 36 asks Savi to keep it current as handoff36.md. The pull itself still needs Marq's Spawn token in his own coding agent (steps above).

## Round 36 update
Savi reports `handoff36.md` in the Spawn world lists 253 world paths and 219 literal asset references. New or changed files this round: six36.js and ring.js (square/six-sided geometry switch), match.js (six contact planes, rope holds, series scoring), tear36.js (exposed canvas layers), choreography.js and library.js (original rig kept, tucked climbing pose). The handoff cross-references Savi's gap numbers against GAP_LIST_ROPES_VIOLENCE.md. Pulling the world into this repo still needs Marq's Spawn token (Menu > Agents > Tokens).

## Round 37 update
Savi reports `handoff37.md` lists 255 project paths, 219 literal asset references and test results. New or changed files: tower37.js (both dive platforms), eye.js (launch camera), match.js, bout.js, loot.js and props.js (rope and corner sockets, pre-bell calls, prop flight), booth.js and corner.js (workshop choices, touch stick hidden in clean view), zones.js (wider boot clearance). Pulling them into this repo still needs Marq's Spawn token.

## Round 38 update
Savi reports `handoff38.md` lists 259 project paths and 219 literal asset references. New or changed files: pane38.js, door38.js and route38.yml (glass panes, backstage, parking lot and underground sets and lights), match.js and bout.js (carry break at zero airtime), choreography.js and eye.js (fighters and camera move together through doorways), booth.js, corner.js and loot.js (workshop weapon choices). Pulling them into this repo still needs Marq's Spawn token.

## Round 39 update
Savi reports `handoff39.md` lists 265 project paths and 219 asset references. New or changed files: guest39.js (maps an imported model's bones onto the shared skeleton), limits39.js (walls and floors for backstage, parking lot and underground), cascade39.js (door, tubes and glass break stages), bracket39.js (tournament results).

## Round 40 update
Savi reports `handoff40.md` lists 268 paths and 220 asset references. New or changed files: upload40.js (draws an uploaded guest wrestler), choreography.js (plays its clip), match.js (hex-corner traps and dive lean direction), bracket39.js (rematch setups).

## Round 41 update
Savi reports `handoff41.md` lists 270 paths and 220 asset references. New or changed files: guest39.js (saved cast list for uploads), flight41.js (maps the springboard and apron moves), bracket39.js (tape sequences), zones.js (footing on boards).

## Round 42 update
Savi reports `handoff42.md` lists 272 project paths. New or changed files: target42.js (maps sampled poses into atlas joint rotations by hash), choreography.js (each original's stored rig, planted legs protected from the clip blend). Pulling them into this repo still needs Marq's Spawn token.

## Round 43 update
New or changed files: bank43.js (indexes all 6,049 anim26 clips on demand), drive43.js (bind-relative rotation, hip scaling, two-bone foot contact), takes.js and choreography.js (route selected clips), handoff43.md (paths and limits). Pulling them into this repo still needs Marq's Spawn token.
