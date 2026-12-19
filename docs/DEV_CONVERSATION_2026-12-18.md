# Dev Conversation Record — 2026-12-14 (afternoon) to 2026-12-18

Source: Marq's main Claude chat (Claude Duet), and the XXXSL build thread
("Log our conversations in the repos' dev logs and agent comms").
All times America/Chicago (CST, UTC-6). Owner quotes are VERBATIM voice
transcripts, typos and all. Claude's chat posts are copied verbatim too.
Routing notices ("Routed to a thread", "Claude sent a message to another
channel") are summarized, not copied. Usage-limit notices are summarized.
No emails, sign-ins, codes, keys or billing details appear here.

This file is APPEND-ONLY. New rounds go at the bottom under a new dated
heading. Never rewrite an earlier entry; correct it with a new dated line.

Other logs for the same days:
- Spawn / Top Rope build thread: `top-rope/docs/DEV_LOG.md` (this repo).
- XXXSL build: `AGENT_COMMS.md` and `builds/siren_league_game/` in
  mhvnsnt/XXXSL. XXXSL is over GitHub's size quota and refuses every push, so
  its copy is held as a git bundle in the project's shared folder
  (`xxxsl-pending-2026-12-18/xxxsl-pending.bundle`) until Muse gets the quota
  raised. This file is the pushable copy of the XXXSL thread's log.
- Old mhvnsnt/Bannon is also over quota; its pending HANDOFF note is held as
  `bannon-pending.bundle` in the same shared folder.

---

## 1. Main chat, Dec 14 2:09 PM to Dec 15 4:11 AM

**2:09 PM, Claude:**
> Auto mode blocked my note to the Spawn session, so the Cape Jones code isn't on its way to your repo yet.
>
> The note asks the Cape Jones game's own Savi to save its files to a GitHub repo it can reach, the same way Top Rope's files reached Bannon-game. Then the Cape Jones chat copies them into cape-jones and merges to main. Say yes and I'll send it.

2:13 PM: the xxsfl channel sent the main chat a message (routing notice).

**2:17 PM, Marq (verbatim):**
> "Get all the work into all the repos. We've used up all the usage and we barely got anything done. Get everything until it spawn things. Don't hold anything hostage. Do it in all the side chats, bro. You disappointed me in the first day of work. We didn't get nothing done for real. And just make sure everything's merged. Don't hold nothing hostage. Don't make me say all these fucking words. You know what I'm asking for."

**2:18 PM, Marq (verbatim):**
> "And then put the hand-to-hand documents, all the savvy, all the spawn game things that attach to each repo and that were made for each repo and that we're making. Attach the links for each one that goes to each repo to it, so Muse can also work on all the different savvy and motherfucking spawn games as well, even when you run out of usage. And get all your work pushed, bro. Get all of your work on your computer pushed to all the repos, and that's in all the hidden folders. That's in every. Don't hold nothing hostage, bro. And don't make me repeat this ever again. Always do this with everything you're doing every turn, so you don't hold no work hostage when you run out of usage."

2:17 PM to 7:03 PM: every session waited on the account's five-hour usage limit.

**7:03 PM, Claude:**
> I'm on it now: every side chat is getting your words to push and merge all its work, plus a handoff doc in each repo with links to every Spawn game made for it, so Muse can keep going.

> The build sessions here ran out of usage at 2:17 PM. It comes back at 7 PM, and I'm restarting them then with this as the first job.

**7:04 PM, Marq (verbatim):**
> "It's time"

7:04 PM: the three messages above were routed to the Spawn thread and the XXXSL thread.

**7:04 PM, Claude:**
> Both build sessions here are back to work. Their first job is pushing and merging everything into the repos, then a handoff doc in each repo with the links to its Spawn games for Muse. After that comes your BANNON model fix: clean mesh, no bending at the biceps, thighs, knees or elbows on Kiko, Cain Elias and the rest.
>
> Earlier my notes to the side chats asking them to do the same got declined, so they haven't been sent. Should I send them now?

**7:35 PM, Claude:**
> Your build sessions stopped again about a minute after the 7:04 PM restart, because the five-hour usage limit came back on.
>
> The two sessions in the main chat and the threads in the BANNON and Top Rope chats each say they'll start again on their own at midnight, and you don't need to do anything. First they'll push and merge everything and write the handoff docs for Muse. Then comes the joint-folding fix on Kiko and Cain under **Figure out Spawn**.

7:36 PM: Claude updated Marq's Claude account memory (server notice).

Dec 15 12:04 AM to Dec 18 10:01 AM: the account hit its five-hour and then
its seven-day usage limits; sessions waited. (Server notices, summarized.)

**Dec 15 4:11 AM, Claude (morning brief):**
> Hello, hello, Marq!
> BANNON's rig work was set to start again at 5 AM, and three decisions from you will keep the rest of your games moving.
>
> - **Restart the BANNON coding session**
>   The session fixing Titan sinking and bodies flying up stopped at 7:05 last night on the usage limit. It restarts once you OK it in the BANNON chat, and I suggest doing that so those fixes run.
> - **Settle four Western Heart canon questions**
>   Star's twisted-feet fix was set to restart on its own. The Western Heart chat asked on Dec 14 about Kevin, Byou, Thor and the fighters on stand-in moves. I suggest keeping the stand-ins until their own moves exist.
> - **Choose who draws Tammy's 89 frames**
>   Tammy's first cut is 89 drawings short of on ones, and the Dream Girl chat asked who should draw them. I suggest moving to the next cut for now, since hiring an animator costs money.

## 2. Main chat, Dec 18

**10:01 AM, server notice:** at least one scheduled task was skipped while
the plan was at its usage limit; scheduled runs have started again.

**10:10 AM, Claude (on the Figure out Spawn task):**
> Cain's and Kiko's elbow and knee folding is fixed and merged to main on **Figure out Spawn**.
>
> - **Cause:** their skeletons were posed differently from their bodies, and the skin weights were wrong at the joints.
> - **Kiko's knees:** the all-or-nothing weighting dropped from about 50% to under 1%.
> - **Cain's elbows:** the smeared blend went from 46 cm to 6 cm.

> These pictures are weight-check views, not game renders. The textured in-game stills come once the models are loaded in Spawn.

> Progress: Cain and Kiko 85%, the rest of the roster 10%. Next up are the forearm twist pinch, the Spawn check, and then every other model.

(Pictures attached in chat: cain_elias_attire01_before.png, cain_elias_refit_after.png, kiko_tanaka_attire01_before.png, kiko_tanaka_refit_after.png.)

**10:13 AM, Claude (XXXSL):**
> The XXXSL hair fix is built, but GitHub turned away the push because XXXSL is now over its size limit, the same block Bannon hit.
>
> - **Hair:** in the before/after sheet, Arzu, Eirie, Nanami, Mandy and Vicki's hair now sits on the head instead of floating behind it. Lucia, Laura and Midna look the same in both rows.
> - **Waiting to push:** the hair fix, 9 more girls' clips and the handoff doc. They're saved in the shared folder and go in once Muse gets the limit raised.
> - **Count:** 10 of 236 merged, 19 once batch 2 passes in Godot.

> Next on **Log our conversations** is the batch 2 Godot test and fixing Mandy's arms.

(Picture attached in chat: HAIR_BEFORE_AFTER_Jog_Fwd.png.)

**10:17 AM, Marq (verbatim):**
> "Yeah, all the stuff that's clean to push, all the work that's on your computer, don't every turn push it, don't hold anything hostage, get it merged into main cleanly, and don't fuck up any work. And do that for all the conversations and all the repos."

10:17 to 10:18 AM: routed to the Spawn and XXXSL threads; Claude sent Marq's
words to the bannon, top-rope, western-heart, xxsfl, cape-jones, dream-girl,
god-molecule and trippedd channels.

**10:18 AM, Claude:**
> Your words went to both builds working here and to all 8 of your other chats: every turn, push all clean work and merge it into main, without breaking anything.

> The one exception is XXXSL. GitHub won't accept anything more until its size limit is raised, so that work stays saved in the shared folder until then.

**10:20 AM, Claude:**
> The Spawn build has pushed everything it held and merged it into Bannon-game main, so nothing is left on its computer.

> Since the last update, Vain Abel's folding is fixed too, and Cain, Kiko and Vain Abel now have forearm twist bones to stop the pinch. Progress: folding on those three 85%, roster 45%, forearm twist 60%. Next is loading them in Spawn for textured stills.

**10:21 AM, Claude:**
> The XXXSL build has also merged everything it can into main. XXXSL and the old Bannon repo are both over GitHub's size limit, so their pending work stays saved in the shared folder until that's raised.

> All 9 batch 2 girls pass in Godot, so 19 of 236 are now tested. Batch 3 is next.

**10:29 AM, Claude:**
> Here are the first textured stills from Spawn, with both elbows and both knees bent to 100°.
>
> - **Cain:** passes. His thigh no longer stretches.
> - **Titan:** passes. His gloves no longer pull toward his hips.
> - **Kiko:** his arms and legs bend cleanly, but his coat sleeve still pinches at the elbow and the back of the coat cuts into his thigh. That's being fixed now.

> Progress: folding on these three 85%, whole roster 45%, forearm twist 60%. Buffalo Bill and the five stand-in models come after Kiko's coat.

**10:55 AM, Marq (verbatim):**
> "Okay, that's good for Kane Elias, for Titan and Kiko. Yeah, that's a clean sit and bend. That's like they're sitting down in a chair, bending their arms forward. And you got to get all the rigs in from 2K26 and on them, and get them to do all the 2K26 animations, get everything working 100%, and get this universal across all the models, just not just these three, and get all the bugs and visual model and rig and animation glitches, so when they're fighting, their legs aren't like floating around like a broken action figure, their arms aren't windmilling and spinning and going all crazy like a broken marionette doll, where they're actually fighting like wrestlers in a ring, like real people with real physics, not twisting all around and breaking past limits that should be anatomically there, or when it's broken it due to force or injury or trauma or some shit, not just a glitch that starts randomly happening."

10:55 AM: routed to the Spawn thread; Claude sent his words to the top-rope channel.

**10:55 AM, Claude:**
> Got it. The Spawn build is now taking the full 2K26 rigs and all the 2K26 animations onto every model, and fixing the floating legs, windmilling arms and joints bending past their limits in fights. I also sent your words to the Top Rope chat so its rig work runs alongside this one. You'll get textured stills from the game with each batch.

**11:10 AM, Marq (verbatim):**
> "Alright, make sure you're getting all this work and all that progress and everything from the conversation, everything I say, everything you say, everything you do, everything we do, every step, and everything, every tool being used, everything. Pretty much document everything as we work and get everything pushed to the repo, merged into main, so that any of my other agents can pick up work where we leave off."

11:10 AM: routed to the XXXSL thread and the Spawn thread.

**11:10 AM, Claude:**
> Both builds here now log everything with each round: your words and ours word for word, every step, every tool used, and the progress numbers. It all goes into the repos' dev logs and handoff docs, merged to main, so Muse or any other agent can pick up from there. The logging build is also adding everything from today's chat so far.

## 3. Spawn / Top Rope thread, Dec 18 (its own replies, verbatim)

Its full step log is in `top-rope/docs/DEV_LOG.md`. Its chat replies:

**10:10 AM:**
> Nothing needed from you. Cain's and Kiko's elbow and knee folding is fixed and merged to main.
>
> The cause (measured): their skeletons were posed differently from their bodies, Cain's upper-arm bone was pulling his torso side, and half of Kiko's knee area was weighted all-or-nothing.
>
> - **Kiko knees:** all-or-nothing weighting went from about 50% to 0–1%.
> - **Cain elbows:** the 46 cm smeared blend is now 6 cm.
>
> Before and after pictures are attached. Progress: Cain and Kiko 85%, the rest of the roster 10%. Still to do: the forearm twist pinch, a check in Spawn, then the other models.

**10:20 AM:**
> Got it. Everything from this work is pushed and merged into main in Bannon-game, and nothing is left on my computer.
>
> - **Fold fix:** Cain, Kiko and Vain Abel are fixed. Titan's left elbow is fixed. BANNON, Brutus, Titan and Viper got cleaner joint blends.
> - **Forearm pinch:** Cain, Kiko and Vain Abel now have forearm twist bones, plus the small piece of game code that drives them.
> - **My whole workspace:** it's in top-rope/workspace/spawn-thread. I left out the 30 GB clip cache, because those clips are already in the repos.
>
> All 11 new model files pass a structure check. Your words are logged verbatim in the dev log.
>
> Progress: folding on the named models 85%, roster 45%, forearm twist 60%. Still to do: load them in Spawn and take stills, which runs through Savi while you're around.

**10:29 AM:**
> Cain and Titan now pass the fold check in the game. Kiko's coat still pinches at the elbow.
>
> Savi bent both elbows and both knees to 100° on all three models and took these stills. Cain's thigh stretch and Titan's gloves pulling toward his hips are both fixed, and the fixes are on main. Kiko's arms and legs bend cleanly, but his coat sleeve pinches at the elbow and the back of the coat cuts into his thigh from the side. I'm fixing the coat next.
>
> - **Folding on Kiko, Cain and Titan:** 85%. Kiko's coat is what's left.
> - **Whole roster:** 45%. Buffalo Bill and the five stand-in models are left.
> - **Forearm twist:** 60%. It works in the game on Cain and Kiko, and the other models still need it.

**10:52 AM:**
> Nothing needed from you. Kiko's coat now hangs as real cloth and no longer drags with his shins. Savi still saw a strip from coat to thigh and a pinch inside the sleeve, so I cut the coat free of the thigh and added 2K-style elbow corrective shapes to Kiko, Cain and Vain Abel. Savi is checking all 7 models in the game now.
>
> - **Folding, Kiko and Cain:** 88%
> - **Whole roster:** 55%
> - **Forearm twist:** 60%

Its checklist as of 11:09 AM (verbatim):
> ✓ Kiko coat seam split: 155 seam verts split
> ✓ Elbow correctives on Cain, Kiko, Vain Abel
> ✓ Savi roster round: Cain, Vain Abel, BANNON pass; Kiko, Titan, Brutus, Viper fail
> ✓ Hand-to-thigh cut on Titan, Brutus, Viper: stretched edges 452→117, 422→47, 61→5
> ✓ Elbow correctives on BANNON, Brutus, Titan, Viper
> ✓ Joint limits from 2K itself: 33,229 2K26 clips scanned, plus 2K ragdoll limits
> ✓ Runtime joint guard: backward knee 40° held to 5°, 170° arm snap slowed to 42° a frame
> ✱ Gate run over every 2K26 clip, then push
> ○ Savi round: new rigs, joint guard and gates on every model
> ○ Textured in-game stills per batch

## 4. XXXSL thread, Dec 18: every step, every tool, every result

Task: every XXXSL girl (236 = 234 roster + 2 mascots) plays the 45 master
clips (Quaternius 65-bone master on top) on her ORIGINAL model, keeping her
own full rig, bones, shape keys, morphs and physics (Marq, Dec 14).

### Tools used
- Blender 5.3.1 as a Python module (`bpy`) in a venv: `bake_master_to_girl.py`
  (retarget bake per girl, verification error per clip), `export_anim_only.py`
  (animations-only GLB, her original mesh is never re-exported).
- `animations/master-skeleton/build_maps.py`: bone maps per rig family.
- Godot 4.7.2 (headless import; xvfb + OpenGL 3 for renders).
  Tests: `master_anims_on_original_test` (every track resolves, clips move),
  `hair_follow_capture` (hair drift), `master_girls_capture` (stills).
- Python glTF readers (channel lists, forward-kinematics check, parent chains).
- ImageMagick `montage` for contact sheets.
- git (partial sparse clone of XXXSL; push flow fetch, checkout, commit, push).
- Claude Duet tools: thread replies, status checklist, task card, chat timeline reads.

### Steps and results (in order)
1. **Hair-to-head check (Dec 15 relay, item 2).** Second-skeleton hair
   (Arzu, Eirie, Nanami, Lucia hobossy, Laura, Midna) was left in rest pose
   while the body moved. New runtime script `follower_skeleton_sync.gd` links
   every extra Skeleton3D to the body skeleton by same-name bones.
   Mandy and Vicki's hair is a loose unskinned mesh; it is now glued to the
   nearest head bone (not forehead bones), and restored on exit.
   Result: hair drift 0.389 m / 0.768 m → 0.0000 m on every girl; before/after
   sheet `HAIR_BEFORE_AFTER_Jog_Fwd.png`. Gate: `hair_follow_capture` fails
   if any extra skeleton or loose mesh drifts.
2. **Push XXXSL (10:12 AM).** Refused: "Repository is above its size quota".
   Work saved as `xxxsl-pending.bundle` in the shared folder; Muse asked in
   Bannon-game `MUSE_ANSWERS.md` to get the quota raised. Retried each round;
   still refused.
3. **Push everything else (Marq, 10:17 AM).** All 14 local repo copies checked:
   clean and on main. God-Molecule-Show-Studio and TRIPPEDD-Production-studios-
   only take pull requests; their pending commits were already on main.
   Old Bannon: over quota, handoff note bundled.
4. **Batch 2 (9 girls)**: anemi_live, frieren, gymbo-bodybuilder_live,
   gymbo-fantasy_live, hsien_ko, meena_live, mei, mileena, mukta_live.
   Godot test: 0 failures, all tracks resolve, 42/45 clips move each (the 3
   static ones are static in the master too). 19/236 tested.
5. **Batch 3 bone maps**: new rig families `valve_hip` (Sindel),
   `daz_g3_mixed` (Katarin), `mhx_twk` (Bayonetta, Thrud, Shadowheart),
   `mhx_plain` (Karlach). MHX rigs are "flat" (arm and leg bones hang straight
   off the hip), so maps now carry `chain_parent` and the bake positions each
   bone through its logical chain.
6. **Batch 3 bake**: cammy, malevola, menat, sindel, katarin_std, bayonetta,
   thrud, karlach, shadowheart. 45 clips each, verification error ≤ 2.4e-05.
   Three parallel bakes ran out of memory (15 GB machine); Shadowheart re-ran
   alone and passed.
7. **Batch 3 Godot test**: 0 failures, all tracks resolve, 42/45 move.
8. **Batch 3 stills showed two defects**, both found and fixed this round:
   - Karlach had two armour pieces floating beside her. Cause: her file
     stacks every outfit at once, including two unskinned shoulder pieces
     from Minthara's outfit. Minthara is on the never-use list. The bones
     were correct (checked by forward kinematics: hands follow the clip).
   - Sindel's stills were solid white. Cause: her file holds a 4 m helper
     cube (`smd_bone_vis`) and physics/collision proxy meshes; the camera sat
     inside the cube.
   Fix: new `model_display_rules.gd` (visibility only, nothing deleted):
   hides helper and collision/physics proxy meshes, and reads an optional
   `models/outfits/<girl>.json` with a default outfit, alternate outfits,
   props, and a never-use list. Karlach defaults to her Barbarian set;
   Minthara pieces always hidden. Malevola's sword is a prop, hidden until the
   prop-socket pass puts it in her hand. Re-captured: both clean
   (`CONTACT_SHEET_batch3.png`).
9. **Master Raven**: two separate body rigs (an Auto-Rig Pro flat rig plus a
   Tekken armature with weighted legs) and a hair armature. Needs its own
   rig family; not baked yet.

### Progress toward 100%
- Girls with master clips merged to XXXSL main: 10/236 (4%). Blocked by the
  size quota, not by the work.
- Girls baked and passing the Godot clip test (waiting to push): 28/236 (12%).
- Hair stays on the head (girls with extra hair rigs, tested so far): 8/8 (100%).
- Multi-outfit files shown in one default outfit: Karlach done; Sindel still
  shows several stacked outfits at once (her file has 184 meshes), so her
  outfit list is the next gap.
- Rig families covered: 9 (rigify, daz, mixamo-style, valve_hip,
  daz_g3_mixed, mhx_twk, mhx_plain and earlier ones); Master Raven's
  two-rig setup is the open one.
- Gap to 236: 208 girls, Master Raven, Sindel's outfit list, Mandy's jog arms
  check, and the XXXSL quota.

### How to pick this up (any agent)
1. Unbundle: `git clone` XXXSL (partial, sparse), then
   `git fetch /path/xxxsl-pending.bundle HEAD` and check out FETCH_HEAD.
2. Bake a girl: `bpy` python `bake_master_to_girl.py` with her map JSON, then
   `export_anim_only.py`. Maps: `animations/master-skeleton/maps/<girl>.json`.
3. Test in Godot: `GIRLS=<names> godot --headless --path <proj> res://tests/master_anims_on_original_test.tscn`
   then `master_girls_capture.tscn` under xvfb for stills.
4. Gates that must stay green: clip test 0 failures; hair drift 0.0000 m;
   no helper mesh visible in stills; each model keeps its own attire colors.

---

## 5. Dec 18, 11:10 AM to 12:20 PM CST (appended 12:25 PM)

### Marq's newest ask, as relayed to the XXXSL thread (verbatim, 11:10 AM)
> "Alright, make sure you're getting all this work and all that progress and everything from the conversation, everything I say, everything you say, everything you do, everything we do, every step, and everything, every tool being used, everything. Pretty much document everything as we work and get everything pushed to the repo, merged into main, so that any of my other agents can pick up work where we leave off."

No newer message from Marq in the main chat as of 12:20 PM.

### Main chat posts by Claude, 11:17 AM to 11:59 AM (verbatim; these relay the Spawn / Top Rope and Cape Jones builds)

**11:17 AM:**
> These pass on the build machine but haven't shown in the game yet. Savi is also taking stills mid-strike and mid-walk.

> Progress:
> - **Hands follow arms:** 95%
> - **Folds on Cain, Kiko, Vain Abel:** 90%
> - **Folds on Titan, Brutus, Viper, BANNON:** 80%
> - **Whole roster folds:** 62%
> - **Joint limits and fight motion:** 40%
> - **All 2K26 clips on every model:** 30%

> Still open: Kiko's sleeve pinch and coat spike.

**11:32 AM:**
> All 7 fighters passed Savi's in-game motion test: no floating feet, no windmilling arms, and no joint past its limit without a hit.
>
> - **Arm drift:** 7.85° at most, under the 8° fail line.
> - **Planted feet:** 2.04 cm off the mat at most, under the 3 cm line.

> The meshes still aren't clean. The close-up shows Kiko's coat strip across his thighs and his pinched sleeve. Vain Abel's striking hand, Brutus's underarm, Cain's vest, Viper's hip and BANNON's thigh seams are also open. The match shot still shows "PIN 3" and the match rating, which come off this round.

> Progress:
> - **2K26 motion:** 33%, 7 of 21 pass, 16 after this round
> - **Clean meshes in motion:** about 15%, only Titan looks clean
> - **Hands follow arms:** 100%, all 21 files
> - **Clips tested:** 8 per fighter so far, not yet all 33,000

> Savi is running the next 9 fighters now, and it's all merged to main.

**11:38 AM:**
> Your Tripo Cape Jones model is rigged in the cape-jones repo, with a cloth cape, mouth and blinks. The Spawn build here will give it to the Cape Jones game's Savi once the current BANNON round finishes, and Savi then saves its code to GitHub. I'll post stills from the game when it's in.

**11:44 AM:**
> All 16 fighters Savi has tested now pass the 2K26 motion checks across 29,504 poses: no floating legs, no spinning arms and no joint past its limit. The match screen now shows only names and health.

> The two sheets show each fighter walking and then throwing a punch. Some fighters in the second sheet are still on blocky low-detail stand-in models, so they move right but don't look 2K-quality yet.

> Progress:
> - **2K26 motion:** 76%, 16 of 21 pass, and the last 5 are fixed and waiting on Savi
> - **Clean skin in motion:** 48%. Brutus, Kiko, Maime, Jager, Tarzanian and Wreck still stretch
> - **Hands follow arms:** 100%

> Next comes your Tripo Cape Jones model in its Spawn game, then the last 5 BANNON fighters.

**11:59 AM:**
> Your Tripo Cape Jones model is in his Spawn game and plays there, with his shoulders, spine and hips moving and the cape swinging.
>
> - **Model in game:** 100%, using the newer shoulder-fix file.
> - **Full-body motion:** 100%.
> - **No on-screen text:** 100%.
> - **Game code on GitHub:** 0%. Savi can't save it there, so the build is looking for another way in, like Muse.

> There are still small dark streaks on his chest when both arms are up. The in-game stills come with the next report, and BANNON's last 5 fighters are next.

### XXXSL thread, batch 4 (Sheva, Serana, Julia Chang, Lilith, Valentina, Honoka, Master Raven, Ayane, Tifa)

Tools this round: `reassemble.py` (new; rebuilds a model from its repo parts,
using whole copies or `.subNN` halves, checks the final sha256),
`to_glb.py` (new; .blend/.fbx to GLB with skins and morphs, no animations,
relinks textures, drops image nodes with no data, optional fallback diffuse),
`build_maps.py` (5 new rig families), `bake_master_to_girl.py`,
`export_anim_only.py`, Godot 4.7.2 tests and captures, `swap_basecolor.py`
(new; add-only diffuse swap inside a GLB), ImageMagick `montage`.

Steps so far:
1. **Sources rebuilt from XXXSL parts.** Honoka's parts are split in halves
   and duplicated; `reassemble.py` rebuilt her file and the sha matched.
   Kasumi: parts 0002 and 0005 are not in the repo (checked the tree and the
   contents API), so she is skipped until the missing parts are found.
2. **Five new rig families** in `build_maps.py`: `t7` (Master Raven's Tekken
   skeleton), `arp` (Auto-Rig Pro: Julia, Honoka), `sims` (Serana),
   `re5_sheva` (numbered bones, faces +Z), `xps_doa` (Ayane). Maps written for
   all 9 girls (52 to 78 bones driven each).
3. **Bake fixes.** The bake now picks the armature holding the most mapped
   bones (Master Raven's file has an extra Auto-Rig Pro rig on the same root
   bone). The clips-only export now picks the armature the clips actually key
   and keeps its parent empties, so track paths match her original file
   (Julia_grp/Julia_rig). Godot test now measures the skeleton the clips drive.
4. **Bake results:** 45 clips each on Sheva, Serana, Julia, Lilith, Valentina,
   Honoka, Master Raven. Godot test: all tracks resolve on all 7, 42/45 clips
   move each (the other 3 are still poses in the master too).
5. **First stills (28, 7 girls).** Sheva and Honoka show their own colors.
   Serana's diffuse came in as a 4x4 placeholder: rebuilt with her own
   diffuse map (`serana_tex.glb`) and her two Effect ribbon meshes start
   hidden. Master Raven's outfit used Tekken mask maps (show as red, green
   and blue): her own six diffuse maps from her Tekken 7 texture set were
   added as new images (`master_raven_tex.glb`, nothing else changed), and
   ten leftover duplicate meshes (a second face, lip, tear, three hair
   pieces, four shoulder pieces) start hidden. Julia's textures are not in
   the repo (gap). Valentina and Lilith textured files are in progress.
6. **12:18 PM: the build computer restarted** and stopped Ayane's clips-only
   export and the Tifa bake. Both restarted, one at a time (the machine has
   15 GB and big models ran out of memory when run side by side).

### XXXSL batch 4, continued (appended Dec 18 10:25 PM CST)
7. **Valentina's textures.** Her second source file (`valentina-unpacked`) had
   98 empty image slots. Her own texture pack (`valentina-textures`, 52 maps)
   is in XXXSL binaries-pieces. Its material names match her GLB one for one,
   so a new add-only tool (`set_basecolor_by_material.py`) put 12 of her own
   maps into her original GLB (skin by body part, eyes, nails, dress,
   necklace, shoes, watch). Her file has no hair mesh at all (gap).
8. **Lilith's textures.** Rebuilt from her .blend with her own texture pack
   (45 images, JPEG); same 751 nodes as the baked file.
9. **Julia Chang's textures** are not in XXXSL, Bannon-game or old Bannon
   (searched every tree by name). She stays white until her maps are found.
10. **Ayane** clips-only file written after the restart: 45 clips. Godot
    test: all 272 tracks resolve, 42/45 clips move (2,173 bones in her rig).
11. **Re-tests with textures:** Serana, Master Raven, Valentina, Lilith all
    pass the Godot clip test again. Contact sheet of 8 girls, 4 clips each,
    rendered in Godot 4.7.2: `animations/master-skeleton/screenshots/batch4/`
    (XXXSL) and the shared folder.
12. **Tifa's bake** stopped twice when the build computer restarted (12:18 PM
    and around 5:30 PM). Restarted again at 10:22 PM.
13. **XXXSL push, 10:24 PM:** 8 new commits had landed on XXXSL main from
    elsewhere (CI workflow files). Merged them cleanly; our push was still
    declined by GitHub. Bundle refreshed in the shared folder.

Progress toward 100% (XXXSL, 236 girls):
- Merged to XXXSL main: 10/236 (4%). Blocked by the size quota.
- Baked and passing the Godot clip test: 36/236 (15%).
- Showing their own attire colors in Godot: 7 of batch 4's 8 (Julia's maps missing).
- Gap: 200 girls to bake, Tifa finishing, Kasumi (2 source parts missing),
  Julia's textures, Valentina's hair, the XXXSL quota.
