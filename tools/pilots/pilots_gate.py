#!/usr/bin/env python3
"""Gate for Bannon lane 1/4 PILOTS (Wrestling Empire + Gang Beasts, Dec 21).

Checks, all from files in this repo (zero downloads):
 1. WE census arithmetic: 19,453 objects = type sum = per-file sum, 52 files,
    AnimationClip 67 all sample_rate 30 / wrap_mode 0.
 2. WE audit correction: Assembly-CSharp 238 entries = 146 unique classes.
 3. Paired slots Execute/Receive indices [1..11,13], 12 absent both sides,
    Standard 0..13, Assist [11], Take 001 x22; logic_pilot.json matches a
    fresh recompute from main_census.json (no transcribed numbers).
 4. BANNON_WE_LOGIC_PILOT.js selfTest passes under node (if node present;
    absence is reported, not silently passed).
 5. Gang Beasts held_census.json: 0 paths in tree stated, ESTIMATE labels
    preserved, jelly-deformation ban stated; census_schema.json parses and
    requires provenance; extraction tool runs on a synthetic fixture and
    reports objects=null (unknown, not 0) in inventory mode.
 6. ESTIMATE labels still present in BANNON_MENDO_SURFACES.js (8 surfaces).
Exit 0 = PASS, 1 = FAIL with every failed check named.
"""
import hashlib, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
fails = []
def check(name, ok, detail=""):
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  {detail}" if detail else ""))
    if not ok:
        fails.append(name)

census_path = os.path.join(ROOT, "assets/data/wrestling-empire/main_census.json")
raw = open(census_path, "rb").read()
d = json.loads(raw)
check("WE census 19453 = types = per-file, 52 files",
      d["objects"] == 19453 == sum(d["object_types"].values())
      == sum(f["objects"] for f in d["per_file"]) and d["files"] == 52)
clips = d["animation_clips"]
check("WE AnimationClip 67 @30fps wrap0",
      len(clips) == 67 and all(c["sample_rate"] == 30.0 and c["wrap_mode"] == 0
                               for c in clips))
cls = d["monoscripts"]["assembly_csharp_classes"]
check("WE Assembly-CSharp 238 entries = 146 unique",
      len(cls) == 238 and len(set(cls)) == 146, f"entries={len(cls)} unique={len(set(cls))}")
names = [c["name"] for c in clips]
def idx(p):
    return sorted(int(m.group(1)) for n in names
                  for m in [re.fullmatch(p + r"(\d+)", n)] if m)
paired = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13]
check("WE paired Execute/Receive [1..11,13], 12 absent",
      idx("Execute") == paired and idx("Receive") == paired)
check("WE Standard 0..13, Assist [11], Take 001 x22",
      idx("Standard") == list(range(14)) and idx("Assist") == [11]
      and names.count("Take 001") == 22)

pilot = json.load(open(os.path.join(
    ROOT, "assets/data/wrestling-empire/logic_pilot.json")))
check("logic_pilot.json matches census recompute + sha",
      pilot["source_census_sha256"] == hashlib.sha256(raw).hexdigest()
      and pilot["file_proven_slots"]["paired_indices"] == paired
      and pilot["census_audit"]["assembly_csharp_unique_classes"] == 146)

mod = os.path.join(ROOT, "src/modules/BANNON_WE_LOGIC_PILOT.js")
try:
    out = subprocess.run(["node", "-e",
                          f"const m=require({json.dumps(mod)});"
                          "const r=m.selfTest();console.log(JSON.stringify(r));"
                          "process.exit(r.pass?0:1)"],
                         capture_output=True, text=True, timeout=60)
    check("BANNON_WE_LOGIC_PILOT selfTest (node)", out.returncode == 0,
          out.stdout.strip()[:200] or out.stderr.strip()[:200])
except FileNotFoundError:
    check("BANNON_WE_LOGIC_PILOT selfTest (node)", False, "node NOT FOUND")

held = json.load(open(os.path.join(ROOT, "assets/data/gang-beasts/held_census.json")))
check("GB held census: 0 in tree, ESTIMATE preserved, jelly ban",
      held["held_material_census"]["in_bannon_game_tree_at_c5c8640"]["gang_beasts_paths"] == 0
      and any(e["label"] == "ESTIMATE" for e in held["estimate_labels_preserved"])
      and any("Jelly" in r and "NEVER" in r for r in held["hard_rules"]))
schema = json.load(open(os.path.join(ROOT, "assets/data/gang-beasts/census_schema.json")))
check("GB census schema requires provenance + physics_components",
      "provenance" in schema["required"] and "physics_components" in schema["required"])

with tempfile.TemporaryDirectory() as td:
    os.makedirs(os.path.join(td, "Gang Beasts_Data"))
    open(os.path.join(td, "Gang Beasts_Data", "resources.assets"), "wb").write(b"fixture")
    open(os.path.join(td, "Gang Beasts_Data", "level0"), "wb").write(b"fixture2")
    outp = os.path.join(td, "census.json")
    r = subprocess.run([sys.executable,
                        os.path.join(ROOT, "tools/pilots/gang_beasts_census.py"),
                        td, "--out", outp], capture_output=True, text=True, timeout=60)
    got = json.load(open(outp)) if r.returncode == 0 else {}
    check("GB census tool fixture: inventory, objects=null unknown",
          r.returncode == 0 and got.get("files") == 2
          and len(got.get("unity_data_files", [])) == 2
          and got.get("objects") is None, r.stdout.strip()[:160])

surf = open(os.path.join(ROOT, "src/modules/BANNON_MENDO_SURFACES.js")).read()
check("ESTIMATE labels intact in BANNON_MENDO_SURFACES (8 surfaces)",
      surf.count("provenance:'ESTIMATE'") == 8,
      f"count={surf.count(chr(39)+'ESTIMATE'+chr(39))}")

mv = json.load(open(os.path.join(ROOT, "assets/data/we/moves.json")))
v180 = json.load(open(os.path.join(ROOT, "assets/data/godwithin/we-v180-moves.json")))
ids = [m["id"] for m in mv["moves"]]
check("WE held move table 387 unique ids 208..1366 defaultRange 8.0",
      len(ids) == 387 == mv["count"] == len(set(ids))
      and min(ids) == 208 and max(ids) == 1366 and mv["defaultRange"] == 8.0
      and sum(1 for m in mv["moves"] if "range" in m) == 40)
check("WE v1.8.0 extra 6 ids absent from moves.json, total known 393",
      [m["id"] for m in v180["moves"]] == [369, 370, 442, 669, 670, 671]
      and not any(i in set(ids) for i in (369, 370, 442, 669, 670, 671)))
cpu = json.load(open(os.path.join(ROOT, "assets/data/cpu_logic/balanced.json")))
check("cpu_logic is Fire Pro/Bannon, not WE (excluded)",
      "Fire Pro" in cpu["source"] and "Bannon" in cpu["source"])
try:
    out = subprocess.run(["node", "-e",
                          f"const m=require({json.dumps(mod)});"
                          "const mv=require(process.argv[1]);const v=require(process.argv[2]);"
                          "const r=m.validateMoveTable(mv,v);"
                          "const ok=r.ok&&r.total_known===393&&m.moveById(mv,v,671).ok"
                          "&&!m.moveById(mv,v,99999).ok;"
                          "console.log(JSON.stringify(r));process.exit(ok?0:1)",
                          os.path.join(ROOT, "assets/data/we/moves.json"),
                          os.path.join(ROOT, "assets/data/godwithin/we-v180-moves.json")],
                         capture_output=True, text=True, timeout=60)
    check("WE move-table wiring (node validateMoveTable/moveById)",
          out.returncode == 0, out.stdout.strip()[:160] or out.stderr.strip()[:160])
except FileNotFoundError:
    check("WE move-table wiring (node)", False, "node NOT FOUND")

print("PILOTS GATE:", "FAIL " + ", ".join(fails) if fails else "PASS")
sys.exit(1 if fails else 0)
