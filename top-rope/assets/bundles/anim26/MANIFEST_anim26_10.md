# anim26_10.zip manifest (record index added 2026-12-20, lane A)
- File: anim26_10.zip, 9651840 bytes, sha256 a2537ce9ac400cc4ab0e3c342b34053be0289f9b26829d41c25680ce84fffcfe
- Entries: 408 (408 clip entries), zip integrity test OK
- Record index: record_index_anim26_10.json/csv, 660 rows, 267 CAM records, 204 motions, 396 clips mapped file-given (internal move field / animit filename / 2k26 library id, cross-checked vs animit-clip-map.json + move-bank-index.json; disagreements excluded: 4, unmapped: 0, motion with no CAM record: 8, sentinel 65535 excluded: 0)
- Names/roles: exact CAM names where files give them, "motion <id>" where CAM name is null; role unknown, phase unknown (no role-map/k26-clip-roles proof for these clips)
- Note: bundle shipped without a record index, so tools/move_bank_bound.py never counted these already-decoded, file-present clips. Index only; zip bytes untouched.
