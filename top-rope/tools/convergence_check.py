#!/usr/bin/env python3
"""Read-only Top Rope -> Bannon convergence wiring check.

Verifies, without modifying anything, that the material the convergence
plan depends on is actually present in a Bannon-game checkout (or in a
git ref, for sparse/partial clones):

  python3 top-rope/tools/convergence_check.py [--root .] [--git-ref origin/main]

Exit 0 = every required path present; exit 1 = something missing (named).
Counts are reported, never asserted against stale numbers: denominators
in top-rope/docs/CONVERGENCE-NEXT-WAVE.md must be re-measured with this.
"""
import argparse, json, os, subprocess, sys

REQUIRED = [
    # convergence canon
    "top-rope/docs/CONVERGENCE-NEXT-WAVE.md",
    "top-rope/docs/OWNER_DIRECTION.md",
    "top-rope/docs/LANES.md",
    "top-rope/docs/DEV_LOG.md",
    "top-rope/spawn-world/SPAWN_PULL.md",
    "top-rope/spawn-world/SPAWN_PULL_MANIFEST.json",
    "docs/evidence/convergence-wave1-2026-12-18/REPORT.md",
    # real 2K26 arena/ring default (procedural only if player chooses)
    "assets/models/2k26/arena/arena2k26.glb",
    "assets/models/2k26/arena/arena2k26_lod.glb",
    "assets/reference/wwe2k26/glb/arena/ring_mat.glb",
    "assets/reference/wwe2k26/glb/arena/corner_post.glb",
    "assets/reference/wwe2k26/glb/arena/rope.glb",
    "assets/reference/wwe2k26/glb/arena/turnbuckle.glb",
    "assets/data/wwe2k26-arena-definitions.json",
    "docs/evidence/no-procedural-2026-12-18/REPORT.md",
    "docs/evidence/no-procedural-2026-12-18/gate.json",
    # M-Endorphin source-exact bank wiring
    "assets/moves/2k26/source-exact-registry.json",
    "tools/endorphin/build_source_exact_registry.cjs",
    "tools/endorphin/source_exact_gate.cjs",
    "tools/endorphin/physics_variance.cjs",
    "docs/ENDORPHIN_PULL_OVER_2026-12-18.md",
    # roster / referee-clean + gates + HUD proof harness
    "docs/evidence/referee-clean-2026-12-18/ROSTER_175_REGISTRY.md",
    "tools/harness/self_audit_gate.cjs",
    "tools/harness/selfaudit_proof.cjs",
    "tools/harness/model_cleanliness_gate.cjs",
    "assets/modes/wwe2k26-hud-variants.json",
]

COUNT_PREFIXES = {
    "top_rope_files": "top-rope/",
    "spawn_world_files": "top-rope/spawn-world/",
    "clips_animit_files": "assets/moves/2k26/clips-animit/",
    "arena_reference_glbs": "assets/reference/wwe2k26/glb/arena/",
    "top_rope_model_glbs": "top-rope/assets/models/",
}


def tree_paths(root, git_ref):
    if git_ref:
        out = subprocess.check_output(
            ["git", "-C", root, "ls-tree", "-r", "--name-only", git_ref],
            text=True)
        return set(out.splitlines())
    paths = set()
    for dirpath, dirnames, filenames in os.walk(root):
        if ".git" in dirnames:
            dirnames.remove(".git")
        for name in filenames:
            paths.add(os.path.relpath(os.path.join(dirpath, name), root))
    return paths


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", default=".")
    ap.add_argument("--git-ref", default=None,
                    help="check this ref's tree instead of the working tree")
    args = ap.parse_args()

    paths = tree_paths(args.root, args.git_ref)
    missing = [p for p in REQUIRED if p not in paths]
    counts = {k: sum(1 for p in paths if p.startswith(prefix))
              for k, prefix in COUNT_PREFIXES.items()}
    # spawn-world source files = landed tree minus the two pull records
    counts["spawn_world_source_files"] = counts["spawn_world_files"] - 2

    result = {
        "root": os.path.abspath(args.root),
        "git_ref": args.git_ref,
        "required": len(REQUIRED),
        "present": len(REQUIRED) - len(missing),
        "missing": missing,
        "counts": counts,
        "pass": not missing,
    }
    print(json.dumps(result, indent=2))
    return 0 if not missing else 1


if __name__ == "__main__":
    sys.exit(main())
