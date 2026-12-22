#!/usr/bin/env python3
"""Gate: VPW2/AKI/NM bonemap clips stay quarantined, Tekken Kg kept.

Owner verdict Dec 22, 2026: converted VPW2/AKI/NM moves broken / bad
targeting vs WWE 2K26; Tekken Kg_Knuckle good, keep. A quarantined clip
may only leave quarantine with proven source placement + contact +
collision-clean proof recorded in the registry (retarget_proven=true
and status changed by a reviewed lane). This gate fails if any
quarantined clip is match_wired or counts drift from the audited 919.
"""
import json
import pathlib
import sys

REG = pathlib.Path(__file__).resolve().parents[2] / (
    "docs/evidence/bonemap-quarantine-dec22/quarantine-registry.json"
)


def main() -> int:
    reg = json.loads(REG.read_text())
    q = reg["quarantined_clips"]
    kept = reg["kept_clips"]
    errors = []
    if len(q) != 919:
        errors.append(f"quarantined count {len(q)} != 919")
    banks = {}
    for name, clip in q.items():
        banks[clip["bank"]] = banks.get(clip["bank"], 0) + 1
        if clip["status"] != "QUARANTINE":
            errors.append(f"{name} status {clip['status']}")
        if clip["match_wired"]:
            errors.append(f"{name} match_wired while quarantined")
        if clip["keep"]:
            errors.append(f"{name} keep=true while quarantined")
    if banks != {"VPW2": 352, "AKI": 68, "NM": 499}:
        errors.append(f"bank counts {banks}")
    gate_pass = sum(1 for c in q.values() if c["metrics"].get("playable"))
    if gate_pass != 734:
        errors.append(f"gate-pass quarantined {gate_pass} != 734")
    tekken = [n for n, c in kept.items() if c["bank"] == "TEKKEN" and c["keep"]]
    if len(tekken) != 2:
        errors.append(f"Tekken Kg kept {tekken} != 2 clips")
    if errors:
        print("QUARANTINE GATE FAIL")
        for e in errors[:50]:
            print(" -", e)
        return 1
    print(
        "QUARANTINE GATE PASS: 919 quarantined "
        "(VPW2 352, AKI 68, NM 499; 734 gate-pass, 185 gate-fail), "
        "0 match-wired, Tekken Kg_Knuckle 2 kept"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
