#!/usr/bin/env python3
"""Inspect PWM entrance-port zips without running any installer/executable.
Streams each inner file for sha256; never extracts executables to run."""
import zipfile, hashlib, json, os, collections, re, sys

BASE = os.path.dirname(os.path.abspath(__file__))
PACKS = [
    ("finn-balor-2k19-2k20-to-2k26", "downloads/FinnBalorEntrancePort.zip"),
    ("enzo-cass-2k18-to-2k26", "downloads/EnzoAndCassPorts.zip"),
]

def categorize(path):
    p = path.lower()
    if p.endswith((".exe", ".asi", ".dll")): return "executable_plugin_DO_NOT_RUN_BLIND"
    if "/animation/" in p or p.endswith((".clips", ".adefs")): return "motion_camera_clips_adefs"
    if "/cutscene/" in p: return "cutscene_assembly_events"
    if "/lightshow/" in p: return "lighting_chases_postprocess"
    if "/particle/" in p: return "smoke_particles"
    if "/characters/" in p or "/character" in p: return "character_model_cloth"
    if "/gfx" in p or "movie" in p or "tron" in p: return "gfx"
    if p.endswith((".wem", ".bnk", ".pck")): return "audio_wem"
    if "/plugins/" in p: return "plugin_config"
    if p.endswith((".txt", ".md", ".ini", ".json")): return "readme_config"
    return "other"

out = {}
for slug, rel in PACKS:
    path = os.path.join(BASE, rel)
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    z = zipfile.ZipFile(path)
    entries, cats, exts = [], collections.Counter(), collections.Counter()
    total_uncomp = 0
    for info in z.infolist():
        if info.is_dir():
            entries.append({"path": info.filename, "dir": True, "size": 0})
            continue
        ih = hashlib.sha256()
        with z.open(info) as fh:
            for b in iter(lambda: fh.read(1 << 20), b""): ih.update(b)
        cat = categorize(info.filename)
        cats[cat] += 1
        exts[os.path.splitext(info.filename)[1].lower() or "(none)"] += 1
        total_uncomp += info.file_size
        entries.append({
            "path": info.filename, "size": info.file_size,
            "compressed_size": info.compress_size, "crc32": format(info.CRC, "08x"),
            "sha256": ih.hexdigest(), "category": cat,
            "zip_date": "%04d-%02d-%02d %02d:%02d:%02d" % info.date_time,
        })
    # text + small jsfb strings evidence
    evidence = {}
    for info in z.infolist():
        n = info.filename
        if n.lower().endswith((".txt", ".ini")) and info.file_size < 20000:
            evidence[n] = z.read(n).decode("utf-8", "replace")
        if n.lower().endswith(".jsfb") and info.file_size < 20000:
            strs = [s.decode() for s in re.findall(rb"[ -~]{6,}", z.read(n))]
            keep = [s for s in strs if any(k in s for k in
                    (".animdef", ".xcdef", "Intro", "Stage", "Ramp", "Ring", "ENT_", "Cutscene/", "Animation/"))]
            if keep: evidence[n + " ::strings"] = keep[:40]
    out[slug] = {
        "zip": rel, "zip_size": os.path.getsize(path), "zip_sha256": h.hexdigest(),
        "entries_total_incl_dirs": len(z.infolist()),
        "files": sum(1 for e in entries if not e.get("dir")),
        "uncompressed_total": total_uncomp,
        "testzip_first_bad": z.testzip(),
        "categories": dict(sorted(cats.items())),
        "extensions": dict(sorted(exts.items())),
        "executables_not_run": [e["path"] for e in entries
                                 if e.get("category", "").startswith("executable")],
        "evidence_text_and_jsfb_strings": evidence,
        "entries": entries,
    }
    print(slug, out[slug]["zip_size"], out[slug]["zip_sha256"],
          out[slug]["files"], "files", dict(cats))

with open(os.path.join(BASE, "payload-manifest.json"), "w") as f:
    json.dump(out, f, indent=1)
with open(os.path.join(BASE, "SHA256SUMS"), "w") as f:
    for slug, d in out.items():
        f.write(f"{d['zip_sha256']}  {d['zip']}\n")
        for e in d["entries"]:
            if not e.get("dir"):
                f.write(f"{e['sha256']}  {slug}::{e['path']}\n")
print("wrote payload-manifest.json + SHA256SUMS")
