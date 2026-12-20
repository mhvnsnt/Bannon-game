# anim26_12.zip manifest (record index added 2026-12-20, lane A)
- File: anim26_12.zip, 9646009 bytes, sha256 066d9d4bba6c8c520b6f7cbee07beb6ba04a0fa3302ba985d688890157742b5c
- Entries: 432 (432 clip entries), zip integrity test OK
- Record index: record_index_anim26_12.json/csv, 936 rows, 310 CAM records, 204 motions, 420 clips mapped file-given (internal move field / animit filename / 2k26 library id, cross-checked vs animit-clip-map.json + move-bank-index.json; disagreements excluded: 2, unmapped: 0, motion with no CAM record: 10, sentinel 65535 excluded: 0)
- Names/roles: exact CAM names where files give them, "motion <id>" where CAM name is null; role unknown, phase unknown (no role-map/k26-clip-roles proof for these clips)
- Note: bundle shipped without a record index, so tools/move_bank_bound.py never counted these already-decoded, file-present clips. Index only; zip bytes untouched.
