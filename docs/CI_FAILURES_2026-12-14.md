# Failing checks, read Dec 14 2026 (1:55 PM CST)

Read from the failed GitHub Actions runs of mhvnsnt/Bannon, Bannon-game, XXXSL and western-heart (last 40 failures each).

## mhvnsnt/Bannon: two causes, both outside what a push can fix
1. **The Oracle VM runner ("oracle-bannon") is out of disk.** Every job sent there stops in "Set up job" with `No space left on device` (the runner reported 6 MB free on Dec 13). Workflows hit: BANNON Integrity, Autonomous Build & Verify Loop, Shipping gate, Deploy playable build to the Oracle VM, instruction-gate, pr-clean-merge, BANNON Integration Gate, EAS Mobile App Store Deployment, census. Fix: run `tools/ci/oracle_runner_free_disk.sh` (this repo) on the VM. Asked of Muse in HANDOFF.md.
2. **Bannon is over GitHub's 100 GB size limit**, so no workflow fix can be pushed there at all (see the Muse note on the size limit).

Also in Bannon, each needing a push once pushes work again:
- `pac-decode.yml` and `extract-retail.yml` start with 0 jobs (the files don't parse as workflows; they fail at once on every push).
- "Keepalive — ping bannon-daemon on Render" fails because its URL comes out empty (no daemon URL set), then the ping fails.

## mhvnsnt/Bannon-game: no failed runs in the last 40.

## mhvnsnt/XXXSL: `export-girl` (manual runs on main)
The gate is doing its job: the Khronos glTF validator finds 2 errors in the girl being exported, so the run stops loudly. Not a CI fault.

## mhvnsnt/western-heart: open PR branches of other sessions
`instruction-gate` (PR body missing the owner-approval link and ticked self-check), `right-first-time` (39 proof files with no checksum record), `rig-guard` game unit tests, `t7-roster-check` (king output list differs). These belong to those PRs' own sessions; main is not failing.
