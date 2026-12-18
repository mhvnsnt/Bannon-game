// Dump a CAK's full file catalog to JSON.
// usage: node dump-cak-catalog.js <cak-path> <out-json>
// Tries the cak20 (2K26 v9.9) reader first, falls back to cak (v9.3) —
// mirroring cak-list.js. Output is the arc.files array, matching the
// existing *-catalog.json.gz format (id, name, nativeName, storedSize,
// expandedSize, offset, type, hash, extractable, ...).
// Run on the Oracle VM: node /data/2k/tools/dump-cak-catalog.js <cak> <out>
const fs = require("fs");
const path = require("path");
const E = "/data/2k/tools/cak-src/cak-foundry/cak-foundry/electron";
async function main() {
  const [cak, out] = process.argv.slice(2);
  if (!cak || !out) {
    console.error("usage: node dump-cak-catalog.js <cak-path> <out-json>");
    process.exit(2);
  }
  let arc = null;
  let which = "";
  for (const r of ["cak20-reader.js", "cak-reader.js"]) {
    try {
      const mod = require(path.join(E, r));
      arc = await mod.openArchive(cak);
      which = r;
      break;
    } catch (e) {
      console.log("reader", r, "failed:", (e && e.message) || e);
    }
  }
  if (!arc) {
    console.error("ERROR: no reader could open", cak);
    process.exit(1);
  }
  const files = arc.files || [];
  console.log(
    "reader:", which,
    "| archive:", arc.archiveName,
    "| keyRecovered:", arc.keyRecovered,
    "| files:", files.length
  );
  fs.writeFileSync(out, JSON.stringify(files));
  console.log("wrote", out, fs.statSync(out).size, "bytes");
}
main().catch((e) => {
  console.error("ERROR:", (e && e.stack) || e);
  process.exit(1);
});
