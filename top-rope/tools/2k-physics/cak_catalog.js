// List a WWE 2K CAK archive's catalog (names, sizes, type, flags) using the
// cak-foundry reader that ships in mhvnsnt/wwe-2k-repo (branch muse/2k26-raw,
// 2k26-raw/tools/cak-src/cak-foundry/cak-foundry/electron/cak-reader.js).
// That reader handles FDIR 9.9 (2K26) archives, which cak20-reader.js cannot.
// It only reads the catalog; it does not decrypt or decompress payloads.
//
// usage: node cak_catalog.js <path/to/electron/cak-reader.js> <archive.cak> <out.json>
'use strict';
const fs = require('fs');
const [readerPath, archive, out] = process.argv.slice(2);
if (!readerPath || !archive || !out) { console.error('usage: node cak_catalog.js <cak-reader.js> <archive.cak> <out.json>'); process.exit(2); }
const reader = require(require('path').resolve(readerPath));
(async () => {
  const a = await reader.openArchive(archive);
  const files = a.files.map(f => ({ name: f.name, type: f.type, storedSize: f.storedSize, expandedSize: f.expandedSize,
    compressed: f.compressed, protected: f.protected, hash: f.hash }));
  const summary = reader.publicSummary(a);
  fs.writeFileSync(out, JSON.stringify({ archive: summary.archiveName, archiveSize: summary.archiveSize,
    fdir: (() => { const b = Buffer.alloc(6); const fd = fs.openSync(archive, 'r'); fs.readSync(fd, b, 0, 6, 0); fs.closeSync(fd); return b[4] + '.' + b[5]; })(), fileCount: summary.fileCount, folderCount: summary.folderCount,
    resolvedNames: summary.resolvedNames, totalExpanded: summary.totalExpanded, files }, null, 1));
  console.log(`${summary.archiveName}: ${summary.fileCount} files, ${summary.resolvedNames} names resolved`);
})().catch(e => { console.error(e.message); process.exit(1); });
