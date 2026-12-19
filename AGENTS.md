# AGENTS.md

# ANTI-CLOBBER LAWS (owner 2026-10-17 — the DXMMII 54k-file wipe)

On 2026-10-17, commit cd3bf38 ("DXMMII limb system", PR mhvnsnt/western-heart#221) deleted 54,456 files against 105 additions. The commit message said nothing about deletions. Nobody read the deletion list before merging. The repo was 99.996% gone. These laws exist so that never happens again. Every agent, every repo, every commit, every merge.

1. DELETION CHECK — before every commit, read `git status` and the diff stat. Every deleted file in the diff must be something your task intended to delete. A deleted file your task did not delete on purpose means STOP: do not commit, do not push, report what you found. The working tree is wrong, not the task.

2. OWN THE TREE — never `git add -A` or `git commit -a` in a working tree you did not fully populate yourself. Before committing, verify the tree is complete: file counts match the remote branch you branched from (your task's own additions and changes aside). A tree missing files you didn't delete is damaged — don't sweep it into history.

3. CIRCUIT BREAKER — if a commit would delete more than a handful of files outside your task's scope, STOP and report instead of committing. A big deletion count is a hard stop, not a warning to scroll past. Committing unexplained deletions "and letting someone else figure it out" is the failure.

4. SAY THE DELETIONS — the commit message names every deletion. One deleted file gets one line; many deleted files get a count plus what category went. A commit whose message and diff disagree is a hard failure — don't push it.

5. MERGE GATE — the merger reads the PR's deletion list against the task description before merging. Unexplained deletions block the merge. "CI is green" does not excuse a deletion list the task never asked for. A red, conflicting, or lossy PR stays open with a comment naming the blocker.

(Co-authored with Aider and Copilot per the ALL-AGENTS-WORKFLOW LAW. Cline's seat stays open — its free-tier API was down during drafting.)


Read by Codex-style and other coding agents automatically.

---

## Owner's Agent Working Standard (mandatory, all agents)

Full standard: https://github.com/mhvnsnt/money-machine-hq/blob/main/docs/AGENTS.md. Read it before working here. The short version:

1. Do exactly what was asked. Ask when it's ambiguous. Never quietly swap in a cheaper or placeholder approach; call it out.
2. No faked progress. No "done/PASS/verified" without proof (PR link, test output, frames/screenshots you actually viewed).
3. Feature branch + PR for everything. **Never push WIP to `main`.** Merge only if it merges cleanly, CI passes, and it deletes/breaks nothing on main; otherwise leave the PR open.
4. Run gitleaks before every push. No secrets or personal info.
5. Build on existing work; don't redo or overwrite it. Finish before going wide.
6. Report failures first and honestly.
7. Owner's interests first: his money, his time, no advertising of unfinished games.
8. No copyrighted/leaked game files or third-party logos in public repos or Pages.
9. **Edit in place:** a fix or edit means opening the SAME existing project/file and changing it, with a git commit per change. Never regenerate from scratch unless asked. Keep one canonical project per work item at a documented path, with editable sources (EDLs, timelines, scripts, asset lists) next to renders.
10. **Log your workflow** in `WORKLOG.md` or `docs/workflows/`: what you did, the tools and settings, and the file paths.
11. Media deliverables follow Producerbot's `media-proof-standard` skill (check frames actually viewed; UNKNOWN is never PASS).

Self-check before saying "done": asked-scope met · shortcuts disclosed · proof attached · on a branch/PR · CI green · gitleaks clean · nothing copyrighted made public.

## Muse training pack
Muse/Ashes and every agent: read the [Muse training pack](https://github.com/mhvnsnt/money-machine-hq/tree/main/docs/muse-training-pack) (instructions, pre-flight checklist, real before/after examples, right-way videos) before every job.


## Sale status (owner rule, Oct 14, 2026)

No game is on a commercial or sale track until the owner explicitly says "I'm going to sell this," even if earlier docs say it is being made to sell. Until then, agents must not withhold, water down, or refuse requested work because it might affect publishing or sale readiness. Sale-readiness rework (rescanning or replacing third-party-derived content) happens only after the owner declares a sale.

## No-data-loss rules (MANDATORY)
Read and follow [`docs/NO-DATA-LOSS-RULES.md`](docs/NO-DATA-LOSS-RULES.md) (canonical: mhvnsnt/agent-ops). No force-push, no rebase/amend of pushed work, no history rewrite, no branch/asset deletion without backup + owner approval, PRs only, empty D-filter + gitleaks + green CI before merge, push incrementally, keep WORKLOG, back up and sha256-verify before disk cleanup, never touch other agents' or Muse's work.


## MERGE-IT-YOURSELF LAW (owner 2026-10-15)
"Stop leaving things open for me to merge... I don't like to manually handle PRs."
When a PR satisfies ALL merge conditions (GitHub says MERGEABLE, CI green, no-deletion guard clean, gitleaks clean, build passes), MERGE IT — do not leave it open for the owner. He does not want to manually handle PRs.
The merge must be CLEAN and NON-DESTRUCTIVE: merge commits, never rebase/squash/force-push; resolve conflicts by keeping both sides' work — nothing lost, nothing clobbered, nothing destroyed on either side. Verify the merged result still builds and passes tests before calling it done.
A PR that is red, conflicting, or would lose work stays OPEN with a comment naming the blocker — but the default for a clean, green PR is MERGE, never "leave it for the owner."
Carve-outs (standing owner decisions, not overridden): never merge a DRAFT PR; never merge a PR the owner explicitly excluded.

## NO-SPARSE-COMMIT LAW (owner 2026-10-23 — the cape-jones #219 main wipe)
NEVER commit or push from a sparse or partial checkout. A sparse/partial working tree is missing files, and committing from it silently DELETES everything it cannot see — that is how cape-jones #219 wiped main.
1. Before ANY commit from a non-full clone, verify the working tree against the branch's real tree: diff the root listing, or compare tree SHAs. If the trees don't match, STOP.
2. Default recovery for a bad merge: revert the merge commit (`git revert -m 1 <sha>`) and re-add the branch's REAL payload — never "fix forward" on top of a wiped tree.
3. When in doubt, build the commit via the Git Data API from verified tree SHAs instead of trusting a local checkout.
4. GOTCHA: `gh api`'s `-f content=@file` does NOT expand `@file` for the blobs API — base64 the content explicitly and pass `"encoding": "base64"`.

## SELF-IMPROVE KIT — WIRED IN (2026-11-16, owner order WIRE-IT-EVERYWHERE)

The see-better / think-better / work-better kit's canonical home is mhvnsnt/physics-playground-pwa, `docs/build-a-bitch/tools/self-improve/` (visual QA, source verification, lane-ops guards, reference library). This repo uses the same methods and the same kit — appended additively 2026-11-16, nothing above was rewritten or deleted. Do not fork the kit into this repo; improvements land in the canonical home and this repo points at it.

## SELF-IMPROVE METHODS (2026-11-16 — method rules under the HIGHEST-STANDARD BAR order, not owner-word laws; the tools live in mhvnsnt/physics-playground-pwa, docs/build-a-bitch/tools/self-improve/ (canonical in-repo home; working mirror at ~/workspace/agent-ops/self-improve/))
These fix the exact failure modes the owner named on 2026-11-16 ("running me in circles"): search-only research, lanes re-briefed from the top, process reported instead of proof, lists instead of wired work. The scripts are the enforcement; the rules are the requirement.

### EVIDENCE-LABEL LAW
Every research source carries exactly one label, in those words:
- **FETCH-VERIFIED** — bytes were fetched in this run (or `git ls-remote` answered). Size + sha256 recorded in the verify log.
- **SEARCH-VERIFIED** — page text was seen, but no artifact bytes were pulled. Never ranked as pullable, never presented as "we have it."
- **UNVERIFIED** — fetch failed. The exact error is recorded. Never enters a ranked list.
- **BROWSER-GATED** — needs a live-browser check (login, JS, download button). Goes on BROWSER-QUEUE.md, never left "unverified" forever.
A source enters a ranked list ONLY as FETCH-VERIFIED with a licence verdict present. No verdict → NOT-RANKABLE. The tool is `research-verify/verify_sources.py` — a lane that ranks a source without running it (or without the verify log) has not verified it.

### VERIFY-LATER-QUEUE LAW
A 429, 5xx, timeout, or DNS failure is recorded as RETRY-LATER with the exact error and queued in `verify-queue.jsonl` — then re-run with `--retry-queue` after a pause. "Re-fetch later" written in a report with no queue file and no retry is not a plan, it is a dropped source. Search-verified is the ceiling for a queued source until the retry lands.

### BROWSER-QUEUE LAW
When a check needs the live browser (Mixamo downloads, login-gated pages, JS-only buttons), the lane writes the exact URL + what must be confirmed into the workdir's `BROWSER-QUEUE.md` and flags it to the parent in its report. The parent runs browser checks; the lane never claims the site is down from a fetch error alone, and never leaves the item UNVERIFIED forever.

### RESUME-BRIEF METHOD
A successor lane is briefed from the checkpoint, never from the top. The writer of a resume brief MUST: (1) quote the checkpoint's exact next step verbatim; (2) count the disk state themselves (file/frame/cache counts — never the dead lane's numbers); (3) list what is DONE and forbidden to redo. Template: `lane-ops/resume_brief.md`. If the checkpoint is missing or stale, the first step is re-establishing it from disk — not re-briefing the whole task.

### VISUAL-QA-BEFORE-CLAIM LAW
No visual claim ("matches source," "fixed," "identical," "changed") without a deterministic check run first:
- Pair claims (before/after, orig/served): `visual-qa/pair_compare.py` with `--expect same|different` — SSIM + pixel-diff + heatmap. The machine gathers the numbers; the agent's eyes judge the same frames. A lane's numbers alone never pass a visual gate (the identity audit proved "loaded OK" ships broken models).
- Frame-set claims (capture complete, film assembled): `visual-qa/frame_set_gate.py` — contiguity (a count alone is NOT proof; ffmpeg stops silently at the first gap), zero-byte/truncation + PIL decode, frozen sha-identity vs manifest, full-decode + frame count of the assembled mp4.
- Own-eyes still required on the checked frames. The scripts make the check cheap; they do not replace looking.

### NO-LISTS-WITHOUT-PULLS LAW
A research deliverable is pull attempts + artifacts (or honest failure records with exact errors), not a list of names. A source the lane never attempted to fetch is UNVERIFIED and unranked. A finding without a pull-in (or a recorded, retried failure) is incomplete work — the RESEARCH-TO-REPO LAW already says so; this is the method that enforces it.

### ADDENDA-MAILBOX RULE
A coordinator holds late owner addenda in a mailbox file in its workdir and folds them in at synthesis. Never send follow-up instructions to a lane that already completed — the send fails and the angle gets lost. If a completed lane's report lacks the new angle, spawn a follow-up lane for that angle only, or fold it into the synthesis with the gap named.

### PRE-DELIVERY CHECKLIST LAW (round 2, 2026-11-16)
Nothing reaches the owner without a delivery checklist. The tool is
`visual-qa/pre_delivery_checklist.py`: it hashes the deliverable, runs the
applicable kit checks (colour/light, pose, face, video probe, pair vs
source, reference compare), and REQUIRES `--seen "..."` — the agent's
own-eyes attestation of what they actually looked at and saw. No `--seen`
=> DELIVERY-READY NO, nothing is stamped. The checklist cannot verify the
agent's eyes — but it makes skipping the look a VISIBLE omission, and a
delivery without one is an incomplete delivery. Intentional frozen holds
in a film are attested with `--allow-frozen "reason"` (frozen-runs-only
→ WARN); black/blown frames can never be attested away.

### REFERENCE-METHOD LAW (owner 2026-11-16 ~09:45–09:47 EST)
The way to learn what's good is the top of the field, worked down the list
from the top. The library lives in mhvnsnt/physics-playground-pwa, `docs/build-a-bitch/tools/self-improve/reference/` (manifest.json:
title, source, licence, why it's the top of its field, sha256 — FETCH-VERIFIED
only; BROWSER-GATED items go on BROWSER-QUEUE.md, never faked). Every visual
deliverable is compared against the top reference for its field with
`visual-qa/reference_compare.py` — side-by-side sheet + BELOW / MEETS /
ABOVE bands. The reference is the FLOOR, not the ceiling: MEETS is industry
standard reached, ABOVE is better than the top, BELOW is fix-before-delivery.
The side-by-side sheet is shown to the owner every turn so he can approve —
TWO PAIRS OF EYES. A number alone is never the verdict.

### REPO-PREFLIGHT + RUN-GUARDED
Before any lane cuts a branch: `lane-ops/repo_preflight.sh` (clean tree, base branch present, fetch fresh). A dirty or stale clone is a hard stop — cut from a fresh clone or via the API instead. Long-lived runners (capture loops, watchers, servers) always launch under `lane-ops/run_guarded.sh` (flock) — a VM-restart relaunch can never start a second copy (the duplicate-runner race from Life Cut v2.2, twice).

## PRESENT-REFERENCES-EVERY-TURN RULE (owner 2026-11-16 ~09:47 EST)
Show him the best references when found — EVERY turn we work, no exceptions. Show the references + things found so HE CAN APPROVE them. Then compare them to our work — TWO PAIRS OF EYES. Side-by-side OR one individually then the next — either way works, as long as he sees both and judges. Presenting new information every turn is not optional and not something a lane does for me — it is my job in the reply itself.

- Owner-requested source integration (WWE 2K, Wrestling Empire, Neckbreaker, Ultra Violence): see `HANDOFF_OWNER_REQUESTED_SOURCE_INTEGRATION.md`.

## PRESENTATION STANDARD (owner 2026-11-19, binding for all agents)
"Real wrestling games don't pop up the name of the move across the full screen in an obstructing way... take that out in all the places... and never do again while working on this game."
Read and follow [`docs/presentation/BANNON_PRESENTATION_STANDARD.md`](docs/presentation/BANNON_PRESENTATION_STANDARD.md) before touching anything that draws on screen during a match. The short version:
- During play there is no full-screen or centre-screen text: no move-name banners, no giant BOTCH / REVERSAL / REF BUMP / FIGHT / COMBO / STRONGER callouts, no stacked popups, and no words over the wrestlers. A prompt over a body is a glyph only.
- A move name shows **at most once**, in **one small broadcast lower-third** (bottom centre, short fade), and only for **finishers, signatures and the match result**. Regular moves, botches, reversals, ref events and counts are told by the bodies, the camera and the commentary.
- Nothing announces during entrances.
- Every on-screen call goes through `announce()` → `BANNON_PRESENT` (both `BANNON_v150.html` and `.src.html`). Never add a new fixed-position text element over the play area. A PR that does breaks this standard.

## GATES-MEAN-SOMETHING LAW (2026-11-21 — the 2.5-month red shipping gate)
The shipping gate was red on main from ~2026-09-03 to 2026-11-21 because agents (earlier Claude sessions first) edited the BUILD OUTPUT `BANNON_v150.html` directly, and its error message told everyone to run the one command that would have deleted 2,540 lines of shipped work. A permanently red gate hides every new break. Evidence and procedure: `docs/MUSE_HANDOFF_COMMERCIAL_GRADE.md`.
1. **BUILD CONTRACT** — edit `BANNON_v150.src.html` / `src/modules/*.js`, then `node scripts/build_web.cjs`. If `--check` is red: `node scripts/reconcile_src_dist.cjs` (lossless three-way merge, or it refuses and says why). Never "just rebuild".
2. **FETCH MAIN EVERY TURN** — `git fetch origin main && git merge --no-edit origin/main`, re-run the gates, then commit and push. Never commit on a stale base; never overwrite another agent's work.
3. **NO MERGE OVER RED** — if a gate is wrong, fix the gate in the same PR with an adversarial test proving it still catches what it exists for.
4. **CODE-EVIDENCE** (extends the EVIDENCE-LABEL LAW to code) — an engine API call is committed only when FETCH-VERIFIED against the target engine's headers: `UE_ROOT=… bash scripts/verify_ue_api.sh` and `UE_ROOT=… node scripts/verify_ue_includes.cjs` (48 MB sparse-checkout recipe in the handoff §9). A SEARCH-VERIFIED API name is a lead, never code.
5. **BUILD-STATE LABELS** — say exactly one of `UNCOMPILED` · `HEADER-VERIFIED` · `COMPILED` · `IN-EDITOR` · `ON-DEVICE`. Never "verified" alone.
6. **TRANSFORM AUTHORITY** — a Character moves through CharacterMovement, never `SetActorLocation`. Exemptions only for actors with no movement component, annotated `// AUTHORITY-OK: <reason>` (`tools/audit_locomotion_authority.cjs`).
7. **A 2-SECOND FAILURE IS NOT YOUR CODE** — before diagnosing any CI failure, read GitHub's annotation: `gh api repos/mhvnsnt/Bannon/check-runs/<id>/annotations`. Since ~2026-10-23 every job has failed before its first step with "The job was not started because recent account payments have failed or your spending limit needs to be increased" (runner_id 0, empty logs). Nothing has deployed since 2026-10-14. Fixes and the self-hosted runner kit: `tools/ci/self-hosted-runner/README.md`; every workflow's `runs-on` reads `vars.BANNON_RUNNER` (APK: `vars.BANNON_RUNNER_X64`).
8. **RESEARCH, DON'T GUESS (owner order, 2026-11-21: "figure out by research and not guessing... by actual industry standard and commercial standards")** — infrastructure and engine claims come from the source: API responses, annotations, official docs, real headers — cited with links. Where sources conflict, say so and name the guaranteed path. An inference is labelled as one, and corrected in writing when evidence arrives.

## COMMUNITY-CRACKED RULE (owner 2026-11-20 ~22:13, extended 2026-11-21)

> "Fully already-decomped/recomped/decrypted/extracted community work FIRST, always — pull it in and wire it up 100% instead of decoding from scratch."

Before any decoding, decrypting, decompiling, or extracting from scratch, check what the community has already cracked — decompilations, recompilations, decrypted dumps, extracted files, fan tools and docs, modding-community releases. If the already-cracked version exists, pull it in and wire it up 100%. That is the work, not a shortcut.

Extension (owner 2026-11-21):

> "For ANY encrypted file, find where it is already decrypted and pull that in."

## LICENSE RULE (owner 2026-11-21 ~09:37)

> "I don't care about licenses, bro. Get it anyway. I don't care if it can be licensed or not."

Licensing status never blocks pulling something in — get it anyway. This supersedes the PR #217 note that Euphoria/Endorphin can't be licensed.

## PULL-IN-FIRST LAW (owner order, Nov 27 2026)
Never hand-tool or build from scratch anything that already exists. Before writing new code, assets, rigs, animations, tools or pipelines, search for and pull in complete existing work in full: commercial/industry-standard tools the owner owns (e.g. Toon Boom Harmony), open-source engines, templates, kits and add-ons, mocap/animation libraries, and already decoded or deciphered formats and data (the owner's reverse-engineering and teardown repos, Tekken 7 Steam files, community modding tools). Wire them in instead of rebuilding. Hand-building is allowed only for the parts nothing existing covers, and the PR must say what was searched. Licensing: decoded commercial game data stays in private repos for reference; anything shipped or sold must use owned, licensed or open-licensed pieces.

## OWNER FOCUS (Nov 27 2026): models, animations, promo clips from extracted game data

Main focus set by the owner 2026-11-27: perfect Bannon and Western Heart character models and animations from the already extracted commercial game data (WWE 2K26 and other wrestling games for Bannon; Tekken 7/3, DOA, VF5 and the rest for Western Heart), then capture in-game stills, clips and promo videos that show them working. MoneyManBusch (Grok Bot) owns the Western Heart model/anim/promo lane and coordinates the Bannon model/anim/promo push; Claude keeps the Bannon engine lane; Muse and the others continue their lanes. Private projects: commercial data is the base, nothing sold yet. Pull-in-first, never hand-build. Full section: `HANDOFF.md`.

## How we talk on these shows — PERMANENT (owner, 2026-11-29)

The owner is an artist and creative, not a developer. Talk to him the way the work is actually made:

- **Mix animation + director / production talk with wrestling + theater talk, actor talk.** Gimmick is the face, kayfabe is the story, moves + ring psychology + ring awareness are the identity, the story being told is the book being read. Wrestling is a beautiful science — like boxing but more poetic, like a screenplay / a play in a theater, but live like an action movie.
- **Code and file talk is the minority, and only in plain language.** Some of it is needed — what file, what repo, what got merged — but translate it: what he can see, what changed on screen, what to open, what happens next. Never lead with developer jargon, PR numbers, registry files, or branch names he cannot see. If a term needs explaining, explain WHY it matters in plain words and SHOW him the thing (render, video, playable link).
- **This rule lives everywhere the work lives.** Put it in AGENTS.md, in workflows, in handoff documents, and in every other doc/file that agents use to build these shows — so every lane, every agent, talks the same way, builds in the repos, and lands wired up into main cleanly and merged. Do not leave it only in this file.
- **Never ask him to reconfirm this.** It is settled. Record it and use it every time, without being told again.

---

## Standing rules from the owner (2026-11-23)
- **Everything merges cleanly into main. Always.** Main is the real game; a side branch is only a workbench. Never ask the owner whether something should go to main — it all goes to main. Merge little and often so branches never drift apart for weeks and pile up conflicts like PR #424 did.
- **Never ask the owner to decide things he cannot see or does not have words for.** Explain WHY a question matters in plain words, decide from his standing rules where possible (e.g. textured wins over grey, per his own bar), and SHOW him the thing (renders, video) instead of asking him to pick from a description.
- **Do not redo work from scratch.** Do not delete, revert, or rebuild when a small correction fixes it. Fix the parenting/pivots/what is actually broken, keep what is already right (e.g. already-fixed hands), prove small first, and never send a broken cut.
- **Do not ask the owner to reconfirm a decision he just stated.** Take it as given and record it.
- **Decisions about Bannon happen in the Bannon chat, not the main chat.** Main chat is only where GitHub approval cards show up.
- **Done means the owner can open the live game link and SEE it.** Never report workspace-only work as done. Never tell him about things that are not in the game yet as if they are. When something is done, it means he can open http://132.145.194.139/bannon/BANNON_v150.html and see it and play it. Show the work — renders, video, the playable link — don't describe files he can't see.
- **2K26 first, owner's mechanics on top.** Get the original 2K26 stuff working first, the industry-standard way 2K26 does it — the real 2K26 animation for every move (spine buster, chokeslam, powerbomb, all of it). Only then layer the owner's own physics/mechanics on top of it, hand in hand. Never replace the base 2K26 animation with a stand-in, never skip the base layer.
- **Stop wasting his time and tokens.** Do not redo work from scratch, do not remake a cut that only needs a small correction, do not send broken work to be corrected again. Fix what is actually broken, keep what is already right, prove small first. Every remake that repeats a known mistake is time and tokens he does not get back.

## What a good rig is — PERMANENT (owner, 2026-11-29)
The owner should never have to re-explain this. Every rig, every character, every time, without being told:
- **Trace the concept's real shapes, never construct them from code primitives.** No PIL rectangles/ellipses/polygons with outlines pasted on — that reads blocky, procedural, cheap. Part outlines must follow the concept art's own contours (bezier/vector tracing from the art as underlay). Silhouette alone, no colour, no lines, must read as the same character.
- **Outlines + inner lines, always.** Real outlines and inner line work: muscle lines, face lines, costume seams, hair strands. If a part loses the outline, the part is wrong.
- **Painted shading, not flat cel blocks.** Soft shading/highlights like the concept, not flat fills.
- **Anatomy measured from the concept, not guessed.** Head size, shoulder width, torso taper, arm/leg thickness and length — match the concept's real proportions.
- **Clean alpha, always.** Cut along the art's own edges, no rectangular/square-crop edges, no baked background in a cutout.
- **Movement is part of the rig, not separate.** Bones pivot at real anatomical joints, parts stay attached through the full range, swaps change the image on one plane in place (Gumball level, no jump/cut/pop), fingers/thumb/blink/face swaps kept. Never trade movement for likeness or likeness for movement — a good rig has both.
- **Prove it before showing it.** Side-by-side vs the concept (same pose, same framing) + movement test + scene test, own-eyes, every time. If it does not pass, fix the shapes — do not ship it and do not defend it.
- **Never ship a square-cropped concept cut as a rig part** (Rig Jones 3's failure) and **never ship blocky procedural parts as a likeness** (Rig Jones 2/4's failure). Both are the same mistake: the parts are not the character's real shapes.

## GO GET IT — NO EXCUSE LOOPS (owner, 2026-12-02)
The owner called this out directly: no making excuses, no hiding behind rules and laws, no loophole workaround of "we're using everything that's in hand" while the real stuff sits somewhere else unfetched, no lazy AI-slop loop of lane → report → excuse → new lane → report.
- **When real assets exist somewhere, GO GET THEM.** Hunt every already-done source first — community mods and extracted files, free asset libraries, other games' real geometry — and come back with FILES, not a report about why they can't be had.
- **Never explain a blocker without first hunting.** "Not in hand" is never the end of the sentence. The hunt comes first; the blocker is named only after the hunt fails, with the exact file, where it lives, what opens it, the exact unlock step.
- **Never build a stand-in as the look.** A placeholder is labelled a placeholder and never shown as finished. If the real thing isn't in hand, the job is to go get the real thing, not to hand-tool a cheap copy.
- **No lane writes a report about why something can't be done.** A lane comes back with the files, or with the one exact step that gets them. A report that only explains is slop.
- **The 2K26 bar is the floor, not the ceiling.** Use 2K26's stuff in that quality or better, or stuff from other places that is that quality or better. Never hand-tool ugly low-quality stuff and call it done.

## VERIFY BEFORE YOU CLAIM ABSENCE (owner, 2026-12-02)
Added because I told the owner real 2K26 assets "weren't in hand" without checking the disk — they were there the whole time (real ceiling light GLB, real 0005 table .mcd x29, extracted arena packs). The failure was trusting lane reports as proof.
- **A lane report is a lead, not proof.** "Not in hand / doesn't exist / missing / blocked" claims are claims about ABSENCE — the most dangerous kind. Never repeat one to the owner without running the disk search yourself first (`find`/`grep` on the workspace, and the VM record where it applies).
- **Check before you claim, every time.** If you didn't run the search, say "I haven't checked" — never "it isn't there."
- **Sweep the old claims.** Every standing "missing" claim in the project gets re-checked against the disk on a rolling basis, because the ceiling-light miss proves the hunts missed things. A claim that survives a real search stays; one that doesn't gets corrected to the owner in plain words.
- **Summaries are not evidence.** A summary, a report, or a handoff saying something doesn't exist is not the same as looking. When the answer decides the work, look.

## FEDERATED GEOMETRY + NO CAPS (added 2026-12-02, rules propagation — plain-words working rule)
- **Federated geometry.** The 2K26 creator way is the base: 2K26 creator parts are how things are built and put together. The geometry itself can come from anywhere — 2K26, other games, free libraries, anywhere — as long as what the owner sees on screen is 2K26 quality or better. It all gets federated into the 2K26 creator way of building, never bolted on as a foreign piece.
- **No caps, infinite slots.** Nothing in the game is capped by an arbitrary number — no slot limit on wrestlers, moves, attires, arenas, or created content. If the owner can imagine it, there is room for it. A limit that exists only because "that's how many slots there were" is a bug, not a design choice.

## LOOK-AT-THE-OTHER-END LAW (owner 2026-12-04 — the two-agent drift)

The owner called it: two agents worked the two ends of the web build at the same time without looking at each other's work — one editing the shipped `BANNON_v150.html` directly, the other growing `BANNON_v150.src.html` + `src/modules`. After the last in-sync commit (0ffa658797, 2026-11-21) both ends added ~76,000 lines each, the deploy gate caught the split weeks later, and putting it back together took a hand merge of 378 conflict blocks. The build contract (GATES-MEAN-SOMETHING LAW #1) already said how to edit; what was missing was agents being made to LOOK at each other, and a machine checking on every change instead of at deploy time. This law adds both.

1. **READ THE BOARD, READ THE OTHER END** — before touching `BANNON_v150.html`, `BANNON_v150.src.html`, or `src/modules/**`, read `WORK_BOARD.md` and the recent commits on BOTH paths (`git log --oneline -10` on each). Work you did not look at is work you are about to clobber.
2. **CLAIM YOUR AREA ON THE BOARD** — one row in `WORK_BOARD.md` before your first edit: date, agent, files/modules, one sentence on the job. Close the row when you stop and state the build state you left (`node scripts/build_web.cjs --check` green or red). No claim, no edit.
3. **THE SYNC CHECK RUNS ON EVERY CHANGE** — `.github/workflows/src-dist-sync.yml` builds from source and fails the moment the shipped file is not exactly what the source builds, on every push and PR touching these paths. A red sync check is a stop sign, not background noise: reconcile the same day (`node scripts/reconcile_src_dist.cjs`, lossless or it refuses), never let it sit red the way the shipping gate sat red 2026-09-03 → 2026-11-21.
4. **NO ONE-SIDED COMMITS** — a change is finished only when both ends carry it: edits land in the source, the build updates the shipped file, `--check` is green. An emergency direct edit to the shipped file is reconciled back into the source in the SAME commit. "I will sync it later" is how the 378 blocks happened; later is not a state this repo accepts.


## Chimera build and mod (owner direction, 2026-12-14)
BANNON and Top Rope are one WWE 2K26 + Wrestling Empire chimera build and mod, kept parallel. Read docs/CHIMERA_MOD_DIRECTION.md and top-rope/docs/OWNER_DIRECTION.md before any work.

---

## HOW EVERY AGENT WORKS IN BANNON-GAME (owner order, 2026-12-14 — mandatory)

Passed on from Marq's main chat, 2026-12-14. This is the working loop for every change in this repo:

1. **LOOK FIRST.** Before changing anything, run the game and see what is actually wrong: render it,
   measure it, screenshot it. Use the harnesses in `tools/harness/` (`roster_sweep.cjs`,
   `showcase_shots.cjs`, `phone_play.cjs`, `render_truth.cjs`). A bug you have not seen in the running
   game is a guess.
2. **VERIFY AFTER.** After the change, check it again in the rendered game and keep the evidence
   (screenshots + numbers) under `docs/evidence/<round>/`.
3. **SAY WHAT IS STILL BROKEN.** Every round ends with a plain list of what is still broken in the
   rendered game, with pictures — not only what got better. `docs/WIRING_ROUNDS.md` is where it goes.
4. **NEVER REPORT A FIX WITHOUT THAT PROOF.** No "fixed", "works" or "done" without the before/after
   evidence in the repo. UNKNOWN is never PASS.
5. **LAND IT.** Each round merges into `main` (merge commits only); the live build is made from main.
   `index.html` must be a byte copy of `BANNON_v150.html` (`node scripts/verify_parity.cjs`).

<!-- STANDING-RULES-2026-12-16 -->
## Standing rules (owner, 2026-12-16 — correct by default, never make him repeat these)

- 2D IS 2D, 3D IS 3D LAW (user, 2026-12-16): across all show/cartoon/anime repos, 2D and 3D versions stay separate unless he merges them. Some shows are 2D-only, some 3D-only, some (e.g. Cape Jones) have both. 2D means real 2D animation: drawings, Grease Pencil rigs, generated images/frames and video made the 2D way. 3D means real 3D models/rigs animated the 3D way. Never present 3D from a flat angle or 2.5D as the 2D version, and never present 2D/2.5D as the 3D version. Higgsfield/Kling 4.5/Wan/GPT-6.3 Astra (reel 2026-12-16) get researched, pulled in and wired into all show/cartoon/anime repos under this law: generated video is a 2D-route tool (panels/frames to shots, Grease Pencil cleanup/rigs) and, for 3D shows, previz/reference/inserts only; final 3D stays real 3D rigs in Godot/Blender.

- FINISH FIRST LAW (user, 2026-12-16, all games/shows/everything): agents keep building pipelines, tests, inventories and fixes around the work instead of finishing anything; an animator/studio would have finished Episode 1 by now, AI is supposed to help not hinder, and he has nothing finished to show. From now on every project drives ONE locked-scope finished thing first (rough cut episode, playable match/build) with draft-first proof he can watch/play, polish after. No new pipeline/inventory/perfection lane may jump ahead of the finishable deliverable; reports lead with the finished/watchable/playable thing or exactly what blocks it.

- READY BEFORE CREDITS (user, 2026-12-16): never spend generation credits/money until everything is ready first (script locked, model sheets, start/end frames, prompts, voice, edit timeline) and shown to him; jumping the gun and spending to do it wrong is the failure he keeps catching. Prefer free top-level routes that do as good or better (open weights, daily free tiers) before paid credits.

- ACCOUNTS/TOOLS WIRED INTO REPOS (user, 2026-12-16): everything that can go into show/game work (tools, accounts he authorises, credit routes, top industry-standard method) gets wired directly inside the repos as a non-secret registry/pipeline pack, so he never has to repeat "go get this, go use this, find the best way" to agents again. He has Google AI Pro Flow credits, including a second Google account Marquise Whitaker Gmail account with way more Flow/Veo credits; Higgsfield free account holds 10 welcome credits untouched. No passwords/credential values in repos, ever; saved logins stay in Secure Vault, agent clicks Google/account/Continue.

- CORRECT BY DEFAULT (user, 2026-12-16): work should be done so correct that all he has to do is come in with new ideas. He should not still be repeating something said three months ago a hundred times a day. Every standing rule is applied without being re-asked, checked against the repos/memory/registry before acting and before reporting; if he has to repeat a rule, that is an agent failure to record and fix permanently, not a new instruction.

Tools/accounts registry: docs/higgsfield-anime-pipeline/TOOLS_AND_ACCOUNTS.md in show repos (Flow Pro primary incl. Marquise Whitaker Gmail Pro pool, Higgsfield free 10cr held). Anti-slop: locked model sheets, storyboard start/end frames, Frames-to-Video + Ingredients, one action per short shot, draft-select-retake, Grease Pencil cleanup, edit/sound/captions; never one-prompt text-to-video as finished shot.
<!-- /STANDING-RULES-2026-12-16 -->


---

## PULL THE REAL FILES/CODE, NO HAND-TOOLING (owner order 2026-12-18 20:46 CST, emphatic, Bannon/Top Rope convergence + all games)

Show fixes/improvements on VIDEO and keep improving by pulling GTA VI, Lyra/Unreal, WWE 2K26 and every other named game's actual files/code — physics, boning, skinning, meshing, rigging, animation, cloth, collision, the industry-standard way each system is really done — instead of hand-tooling substitutes that keep producing defects/bugs. Research and audit first: the fixes already exist in the held material, agents have access to them, laziness/hand-tooling is why defects persist. This law goes in AGENTS.md, the repos, workflows, pipelines and handoff documents so every agent follows it without being told again.

### Top Rope converges into Bannon (owner order 2026-12-18 20:41 CST)

Top Rope (Spawn.co) converges into Bannon: mix both branches together, Top Rope material fixes/adds to Bannon and vice versa; it is not a standalone silo. Video proof per wave. Savi builds Top Rope; Muse is messenger only for Top Rope unless the owner lifts that. HUD and labeled buttons always stay (names, life bars, labeled controls; text dumps off never means HUD off). Referee-clean standard: every model, fighters included, as clean as the referee/source — no crush/twist/cross/fold; agents audit/watch proof themselves and name defects, never make the owner name them. Source-exact animations first (exactly like the source on both models), then real physics variation on top so moves are not canned and can land/hit differently each time. No procedural ring fallback: the high-quality 2K-parts ring/mat is default; procedural only when the player chooses it, and fallback must fail loud, never silently show.
