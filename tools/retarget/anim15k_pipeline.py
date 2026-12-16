#!/usr/bin/env python3
"""Bannon all-15k animation applicability pipeline (standalone, stdlib only).

Stages: decode -> bake -> pair -> wire -> verify.
Rules baked in (owner laws, Dec 15-16):
- File contents only: names/roles/branches are never invented. Unknown stays
  unknown (role=None, branch=None) until a file or a measured gate proves it.
- Plain named move first: TBD/empty CAM names never rank ahead of named ones;
  names carrying branch words (reversal/miss/etc.) are flagged, not renamed,
  and rank after plain names at equal signature/wrestler counts.
- Pairing only from evidence: equal frame count + measured hips trajectory
  (attacker ends standing; receiver lifted and ends lying) + staging from
  the attacker J_Opponent track when present, else root-carried zero staging.
- Append-only wiring: manifest/index updates refuse to drop existing entries
  (deletion circuit breaker). Counts always carry denominators.
- No stage claims playability: file-present != wired-and-proven. Video proof
  is a separate, required gate before any board percentage moves.

This tool does not import or execute game/repo code. It reads JSON data files
(move-bank-index / linkage / clips-manifest shapes documented in
docs/MOVE_BANK_INDEX_2026-12-15.md) and writes plan/verify reports.
"""
import argparse, gzip, hashlib, json, math, sys
from collections import Counter, defaultdict

RECORDS_TOTAL = 14999
MOTIONS_TOTAL = 8168
BRANCH_WORDS = ("reversal", "miss", "counter", "escape", "block", "dodge",
                "ground", "downed", "apron", "corner", "ladder", "table")

def is_plain_name(name):
    if not name or name.strip() in ("", "TBD"):
        return False
    low = name.lower()
    return not any(w in low for w in BRANCH_WORDS)

def branch_flag(name):
    if not name or name.strip() in ("", "TBD"):
        return "unknown"          # never invented
    low = name.lower()
    hits = [w for w in BRANCH_WORDS if w in low]
    return hits[0] if hits else None   # None = no branch word in file name

def rank_candidates(motions, batch_size):
    """motions: iterable of dicts with keys motion_id, cam_name, sig_slots,
    wrestlers, clip_hashes (known), hashes_in_game, hashes_decoded_old.
    Candidate = named, every known clip decoded in old archive, none in game.
    Rank: plain name first, then sig slots, wrestlers, motion id."""
    cands = []
    for m in motions:
        known = m.get("clip_hashes") or []
        if not known:
            continue
        if set(known) & set(m.get("hashes_in_game") or []):
            continue
        if not set(known) <= set(m.get("hashes_decoded_old") or []):
            continue
        if not m.get("cam_name") or m["cam_name"].strip() in ("", "TBD"):
            continue
        cands.append(m)
    cands.sort(key=lambda m: (0 if is_plain_name(m["cam_name"]) else 1,
                              -m.get("sig_slots", 0), -m.get("wrestlers", 0),
                              m["motion_id"]))
    return cands[:batch_size], cands

def verify_clip(clip, expect):
    """clip: parsed AnimIT JSON dict. expect: {clip_hash, motion_id, frames}.
    Returns list of failures (empty = exact). move_name reported, not judged:
    a file name differing from CAM name is recorded as-is, binding follows
    motion_id (batch-4 Chokeslam 16 precedent)."""
    fails = []
    if clip.get("clip_hash") != expect["clip_hash"]:
        fails.append(f"clip_hash {clip.get('clip_hash')} != {expect['clip_hash']}")
    if clip.get("motion_id") != expect["motion_id"]:
        fails.append(f"motion_id {clip.get('motion_id')} != {expect['motion_id']}")
    if clip.get("frames") != expect["frames"]:
        fails.append(f"frames {clip.get('frames')} != {expect['frames']}")
    if clip.get("ok") is not True:
        fails.append("ok != true in file")
    return fails

def gunzip_sha256(path):
    with gzip.open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()

def hips_stats(ys):
    return {"start": round(ys[0], 4), "end": round(ys[-1], 4),
            "min": round(min(ys), 4), "max": round(max(ys), 4)}

def pair_gate(att_ys, rec_ys, att_frames, rec_frames):
    """Measured role gate. Returns (ok, reasons). Roles are only assigned
    when this passes; otherwise both stay unknown and no pair is built."""
    reasons = []
    if att_frames != rec_frames:
        reasons.append(f"frame mismatch {att_frames} != {rec_frames}")
    a, r = hips_stats(att_ys), hips_stats(rec_ys)
    if a["end"] <= -0.35:
        reasons.append(f"attacker ends down {a} - role/branch wrong")
    if not (r["end"] < -0.8 and r["max"] > 0.35):
        reasons.append(f"receiver not lifted+lying {r}")
    if a["start"] < -0.35 or r["start"] < -0.35:
        reasons.append(f"starts lying a={a} r={r} - ground branch, not plain")
    return (not reasons), reasons

def qrot(q, v):
    x, y, z, w = q
    cx = y*v[2]-z*v[1]+w*v[0]; cy = z*v[0]-x*v[2]+w*v[1]; cz = x*v[1]-y*v[0]+w*v[2]
    return [v[0]+2*(y*cz-z*cy), v[1]+2*(z*cx-x*cz), v[2]+2*(x*cy-y*cx)]

def staging(att_root_p, att_root_q, j_opponent_p):
    """Recovered formula: Fz(root.p + root.q * J_Opponent.p), y=0.
    No J_Opponent -> root-carried placement, receiver at origin."""
    if j_opponent_p is None:
        return [0.0, 0.0, 0.0], "root-carried (no J_Opponent)"
    rot = qrot(att_root_q, j_opponent_p)
    return [round(att_root_p[0]+rot[0], 4), 0.0,
            round(-(att_root_p[2]+rot[2]), 4)], "J_Opponent Fz formula"

def frame_groups(clips):
    """clips: [{clip_hash, frames}] -> {frames: [hashes]} pairing evidence."""
    g = defaultdict(list)
    for c in clips:
        g[c["frames"]].append(c["clip_hash"])
    return dict(g)

def append_only_merge(old_entries, new_entries, key="clip_hash"):
    """Wire stage guard: refuse any merge that drops an existing entry."""
    old_keys = {e[key] for e in old_entries}
    merged = {e[key]: e for e in old_entries}
    for e in new_entries:
        merged[e[key]] = e
    dropped = old_keys - set(merged)
    if dropped:
        raise SystemExit(f"STOP: merge would drop {len(dropped)} entries: "
                         f"{sorted(dropped)[:5]}")
    return [merged[k] for k in sorted(merged)]

def counts(bound_records, bound_motions, paired_motions):
    return {
        "bound_records": f"{bound_records}/{RECORDS_TOTAL}",
        "bound_records_pct": round(100*bound_records/RECORDS_TOTAL, 2),
        "bound_motions": f"{bound_motions}/{MOTIONS_TOTAL}",
        "bound_motions_pct": round(100*bound_motions/MOTIONS_TOTAL, 2),
        "paired_motions": paired_motions,
        "paired_pct_of_motions": round(100*paired_motions/MOTIONS_TOTAL, 2),
        "records_remaining": RECORDS_TOTAL - bound_records,
        "motions_remaining": MOTIONS_TOTAL - bound_motions,
        "note": "file-present counts only; board % moves only on video/play proof",
    }

def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("counts"); c.add_argument("--bound-records", type=int, required=True)
    c.add_argument("--bound-motions", type=int, required=True)
    c.add_argument("--paired", type=int, required=True)
    p = sub.add_parser("plan"); p.add_argument("--motions-json", required=True)
    p.add_argument("--batch", type=int, default=20)
    a = ap.parse_args(argv)
    if a.cmd == "counts":
        print(json.dumps(counts(a.bound_records, a.bound_motions, a.paired), indent=1))
    elif a.cmd == "plan":
        motions = json.load(open(a.motions_json))
        batch, all_cands = rank_candidates(motions, a.batch)
        print(json.dumps({
            "candidates_total": len(all_cands),
            "candidate_clips_total": sum(len(m["clip_hashes"]) for m in all_cands),
            "batch": [{"motion_id": m["motion_id"], "cam_name": m["cam_name"],
                       "branch_flag": branch_flag(m["cam_name"]),
                       "clips": len(m["clip_hashes"]),
                       "frame_groups": {str(k): len(v) for k, v in
                                        frame_groups(m.get("clips", [])).items()},
                       "role": None} for m in batch],
        }, indent=1))
    return 0

if __name__ == "__main__":
    sys.exit(main())
