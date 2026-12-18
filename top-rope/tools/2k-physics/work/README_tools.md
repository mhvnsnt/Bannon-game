# 2K26 JSFB decoders (data-code lane, 2026-11-22)

Recursive FlatBuffers walkers for WWE 2K26's `.jsfb` data tables. No schema
ships with the game — these decoders infer field types from the vtable and
the data itself, the same approach as the proven moveset-lane
`jsfb_walk.py` and the CAW-lane `decode_jtables.py`.

## jsfb_dump.py

Recursive dumper. Emits one JSON per input file: `{"file", "records": [...]}`.
Records are `{"_index": n, "f0": <scalar|table|vec|str>, ...}` where scalars
are `{"i": int, "f": float}` (both readings — the caller decides which is
real), tables are `{"table": {...}}`, vectors are `{"vec": [...]}` or
`{"vec_scalars": {"count": n, "u32": [...]}}`, strings are `{"str": ...}`.

```
python3 jsfb_dump.py dump <file.jsfb> [out.json]   # one file
python3 jsfb_dump.py dumpdir <dir> <outdir>        # whole directory
```

WARNING: naive full recursion explodes on group files with shared subtrees
(GameplayGroup root dump hit 1.6 GB RSS). For group files use
`params_probe.py` or dump with `--root` on a single section.

## params_probe.py

Memoized, depth-capped structural probe for group files (GameplayGroup,
MotionParameterGroup, SuperstarDataTable, MovieDataTable). Collapses shared
subtrees by offset and summarizes vectors (count + first 8 values) instead
of expanding them.

```
python3 params_probe.py <file.jsfb> [out.json]
```

## The hash join

Table references to CAK content are u64 **FNV-1a 64 of the lowercased
catalog path**. Join any u64 field against the 7 catalogs in
`assets/reference/wwe2k26/bakedfile*-catalog.json.gz` to resolve it to a
file path. See `docs/2K26-CAK-CATALOG.md` and
`docs/2K26-CHARACTER-ASSEMBLY.md`.
