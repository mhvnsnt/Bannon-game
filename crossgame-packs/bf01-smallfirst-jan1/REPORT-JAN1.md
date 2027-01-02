# Oracle bf01 small-first extraction — Jan 1 2027 — Muse Fringe

## Exact state (checked Jan 1 2027 ~20:07 CST)
- Runners OFFLINE: oracle-ppp (mhvnsnt/physics-playground-pwa), oracle-bannon (mhvnsnt/Bannon). Bannon-game has no self-hosted runner.
- Proven workflow oracle-bf01-true588-extract.yml ACTIVE in physics-playground-pwa (Wine + AuroraCakHelper + oo2core_9_win64.dll + unarc fg-01.bin 61.9GB on Oracle /data/2k, /dev/shm Wine Temp, disk guard >=8GB, cak-verify + size/motion gates, CAK deleted, release-asset upload skip-if-identical).
- Prior dispatches: run 50662174720 failure (Dec 20), run 52029099223 cancelled after 24h queued (Dec 26-27). No true588 release assets exist yet.
- DISPATCHED Jan 1: run 53233695998, release_tag oracle-bf01-true588-2027-01-01, force_unarc=false — QUEUED behind offline oracle-ppp. Covers MotionArea_37600_37700.clips (155,536 B, motions 37600,37601,37602,37603,37606,37607) among its 96 banks. Queued runs cancel after ~24h if runner stays offline (Dec 26 precedent) — re-dispatch then.
- SSH revival route: ubuntu@132.145.194.139 from this VM = connection closed by egress proxy (exit 255). No OCI CLI, no ~/.oci credentials on this VM. OCI console reboot needs browser sign-in (tenancy/Default domain + MFA Allow; Dec 20 lesson: do not resend pushes) — parent/browser lane, not available to this subagent.
- Root disk was 100% full (290G) Dec 20-24; runner services active+enabled on boot then. Freeing root disk / starting runner service on VM comes before extraction can pass the >=8GB guard (unless CAK/output shortcut verifies).

## Small-first selection (this pack, catalog-exact)
11 files, 29,378,194 expanded B — see targets.tsv (relpath, expanded, stored, catalog hash, catalog id from held bf01 catalog, 41,298 entries):
MajorReversalLv.jsfb 100 B; MirrorMoves.jsfb 1,356 B; OunceInputData.jsfb 388 B; MoveSetComboLinkersTable.jsfb 5,304 B; BranchMotionGroup.jsfb 46,728 B; AttackData.jsfb 473,392 B; wwe.adefs 13,871,381 B; CharAI_TopNode.jsfb 7,656,016 B; MotionArea_37600_37700.clips 155,536 B; MusicList.jsfb 64,392 B; ENG.sdb 7,103,601 B.
- oracle-bf01-smallfirst-extract.yml = true588 proven pattern retargeted to these 11 (planner totalFiles=11, cak-verify ok: 11, catalog-size verify, release oracle-bf01-smallfirst-2027-01-01). YAML parses; NOT yet run — first run is its proof.
- Install gate: local GitHub token scopes gist/read:org/repo, NO workflow scope (Dec 26 PUT retest 404). A workflow-scope holder / browser lane must place the file at physics-playground-pwa .github/workflows/oracle-bf01-smallfirst-extract.yml, then dispatch. Or dispatch after runner returns.
- 6 missing HUD fonts/atlases: exact names NOT found in held memory/repos/catalog docs — not guessed, not in selection. hud-font-atlas-candidates.tsv lists all 21 catalog Slug/Font* + *atlas* entries for the owner/parent to name the exact 6; add them to targets/selection and bump count/bytes gates before dispatch.

## Attach-ready
bf01-smallfirst-jan1-pack.zip in this folder = report + targets + selection + workflow + candidates + manifest, for Savi/parent attach. Extracted payloads land as release assets (manifest-smallfirst.tsv with sha256) once a runner executes; then pull + wire, zero deletions.

## Gate, plain
Extraction itself: 0/11 new files extracted Jan 1. Single gate = Oracle runner online (OCI console reboot + free root disk + runner service start, browser lane) AND workflow-scope install of the smallfirst yml. Everything else (targets, sizes, hashes, workflow, dispatch of true588) is done and landed.
— Muse Fringe
