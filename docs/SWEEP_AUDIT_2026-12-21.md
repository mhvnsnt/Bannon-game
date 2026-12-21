# Sweep audit 2026-12-21 (owner order: everything into repos, nothing hostage)

Disk: 65% 97G/150G 53G free at start -> 63% 94G/150G 56G free after sweep.

## Swept verified copies only (~3.1GB total)
- Loose packs 1,841,320,938 B: anim26_26-55 zips (268,144,891 B, sha/size matched manifests + Bannon-game main top-rope/assets/bundles/anim26/, landed 0e4a9a9e..e21cb0f5), anim26_56 (6,021,295 B, landed caf8c0eb), bf03 clips-flat 290 .clips (1,567,154,752 B, 290/290 hash matched, release oracle-bf03-clips-2026-12-19 live 297 assets).
- 13 clean/shell clones (~1.35GB): bannon-inventory-land 17b449d, bannon-sweep-dec21-land b340672, wh100-arena/wrestling/chaindefault/chainland 1bbcf16, bannon-owned-audit-land-dec21 e015e19, god-molecule-gamefile-pull-dec20 53736a9, m-endorphin-modtools-dec20 63ce3fe, chimera-save-garage-repo f6fb2d9, shells bannon-2k22-dec21/bannon-owned-audit-dec21 c5c8640, xxxsl-keeper 288a385. Re-verified clean (only staged deletions in shells) before delete.

## Home outside workspace
~2.11GB, mostly system agents 1.52GB + caches. No verified sweep. Hostage: workspace/browser_downloads Lucia_V1.1.rar 538,981,993 B sha256 a3169825... not proven in repo, owning lane must land chunks+manifest then sweep. alive2work 2.93MB partially unique not repo-proven. /tmp all active Dec21 (whcap/wh-arena 46M each, scene.fla 22.9M) - lane must land before end.

## Exact remaining hostages (33 top-level git clones audited; 20 remain)
Unpushed (8): wh100-proof ahead15 live merge; bannon-integrate-dec20a ahead1 f872616; bannon-orbit-dec20b ahead1+dirty; cape-jones-audio-hunt ahead1/behind1 unpushed commit only in .git; bannon-playable-dec20 ahead1; chimera-windows-probe ahead1/behind14; bannon-nameplate-dec20 1 unpushed other branch+225 untracked 691MB; wh100-match ahead1.
Untracked (6): bannon-bound-bf01-dec20 573 untracked 275MB; bannon-crowd-dec20b 220/359MB; bannon-moves-dec20b 225+stash/506MB; bannon-integrate-final-dec20 21/692MB; bannon-pilots-dec21 48/30MB; chimera-female-models-local 2/139MB.
Small dirty (4): bannon-archive-dec20b 2 modified; bannon-deepaudit-dec19 5; bannon-visuals-dec20 4; bannon-controls-dec21 1.
Broken (2): bannon-handcuff-arm-dec18 worktree pointer missing; bannon-limb-ik-dec18b empty repo.
Kept loose: top-rope-oracle-clips remainder 40MB active harness; crowd-ref-prematch indexes 702KB not in Bannon-game only copy; oracle probe/true588 plans; proactivity 179MB active/verdict-pending; Dec14-15 top-rope dirs ~95MB follow-up audit.
Big non-git lane dirs (xxxsl-cloth-realism ~28G, xxxsl-game ~20G etc) are active/unverified owner lanes - land main first, then sweep. Never swept unverified/active/secrets/Wish.
