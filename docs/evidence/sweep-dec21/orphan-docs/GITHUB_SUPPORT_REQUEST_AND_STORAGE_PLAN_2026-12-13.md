# Bannon unblock — both tracks (2026-12-13)

## Track 1: GitHub Support request (owner sends, paste-ready)
Send at https://support.github.com/contact while signed in as mhvnsnt (account owner).

Subject: Repository mhvnsnt/Bannon over 100 GB quota — all pushes rejected, temporary quota raise requested

Body:
Hello GitHub Support,

Our private repository mhvnsnt/Bannon has exceeded the 100 GB repository size quota (currently about 101.7 GB) and every push is rejected with: "Repository is above its size quota. Contact GitHub Support for further assistance."

Bannon is an active game project with several developers, and no fixes can reach our playable build while pushes are blocked. Please temporarily raise the quota for mhvnsnt/Bannon so we can push again.

Please also tell us which branches or objects account for the size, so we can move large binaries to Git LFS / separate storage repositories and bring the repo back under quota permanently. We already have a repo-family plan (docs/repo-registry.md in the repo) where each big raw pack gets its own repository under 100 GB, and we will not add large binaries to Bannon going forward.

Thank you.

## Track 2: Move big files to storage repos (no deletions)
Facts checked 2026-12-13:
- Bannon ~101.7 GB (issue #718); registry (docs/repo-registry.md, approved 2026-12-06) already rules: Bannon = game code + converted/wired data; every new big raw pack gets its own repo, none over 100 GB; registry is the connection.
- WWE-2k-repo (~73.5 GiB on 2026-12-06) already mirrors much of Bannon's 2K reference data under the same paths (assets/reference/wwe2k26/).
- WWE-2k26-bf100-wave2 exists, empty, planned ~63 GB — fits under the line.
- Biggest known Bannon trees: bf100 wave 1 (18,876 files, 11.5 GB), bf01/bf03 remainder, bf52, bf56/bf57/bf90 videos, 1,027 move previews, 4,394 converted motions, staging, MDickie teardown incl. APK sources.

Honest catch: copying files to storage repos does NOT by itself shrink Bannon — git history still holds them, so pushes stay rejected. Copying + verifying is the safe first half; actually getting under quota then needs ONE of:
(a) GitHub raises the quota (Track 1), or
(b) an owner-approved history rewrite that drops the moved big trees from Bannon's history (backup bundle first, verify storage copies hash-exact, then rewrite), or
(c) a fresh slim Bannon repo for code + converted data, old repo kept read-only as archive.
No branch deletion or history rewrite without the owner's explicit OK.

Plan steps:
1. Inventory Bannon's biggest trees/objects by size (read-only), ranked.
2. For each big raw tree: confirm/create its pack repo per registry naming (WWE-2k26-<pack>[-<wave>]), private, README pointing back to registry.
3. Copy files over, verify blob hashes match Bannon exactly (WWE-2k-repo mirror already covers the reference tree — verify, don't re-copy blindly).
4. Update docs/repo-registry.md entries (purpose, contents, size, Bannon paths) — land via small docs PR if web merges still work, else queue with the six pending commits in mhvnsnt/agent-memory branch claude/bannon-pending-2026-12.
5. Stop at the decision point: quota raise vs approved history rewrite vs fresh slim repo. Nothing deleted before that call.
6. Once pushes work: land the six backed-up finished commits first, verify build, then resume normal landing. No large binaries into Bannon ever again; new packs go to pack repos.

## Decision 2026-12-13 21:03-21:34 CST (owner)
Owner declined the GitHub Support route. Approved instead: fix it through GitHub/browser + storage (Drive/Terabox backup; Torbox not for long-term storage), set up a slim working game repo, land the six backed-up fixes there, old Bannon untouched as archive, nothing deleted. Log all of this into the repo. Owner also: keep finding faster/better ways, quality and speed must improve.
