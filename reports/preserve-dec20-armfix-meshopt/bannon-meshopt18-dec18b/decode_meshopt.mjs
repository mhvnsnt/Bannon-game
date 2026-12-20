// Decode EXT_meshopt_compression GLB -> plain GLB (meshoptimizer decoder, top-level standard).
// Preserves JSON/accessors/materials/textures; only bufferViews/BIN rebuilt, extension dropped.
import fs from 'fs';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const [inp, outp] = process.argv.slice(2);
const buf = fs.readFileSync(inp);
if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not GLB');
const jlen = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + jlen).toString('utf8'));
let off = 20 + jlen, bin = Buffer.alloc(0);
if (off < buf.length) { const blen = buf.readUInt32LE(off); bin = buf.slice(off + 8, off + 8 + blen); }
// buffers: 0 = GLB BIN (compressed source), 1 = fallback (decoded layout) per EXT_meshopt_compression
const parts = []; const views = []; let cursor = 0;
function pushView(data, extra={}) {
  const pad = (4 - (data.length % 4)) % 4;
  parts.push(data); if (pad) parts.push(Buffer.alloc(pad));
  const v = { buffer: 0, byteOffset: cursor, byteLength: data.length, ...extra };
  cursor += data.length + pad; views.push(v); return v;
}
let decodedViews = 0, copiedViews = 0;
for (const bv of json.bufferViews) {
  const ext = bv.extensions?.EXT_meshopt_compression;
  const extra = {};
  if (bv.target !== undefined) extra.target = bv.target;
  if (bv.byteStride !== undefined) extra.byteStride = bv.byteStride;
  if (bv.name !== undefined) extra.name = bv.name;
  if (ext) {
    const src = bin.slice(ext.byteOffset || 0, (ext.byteOffset || 0) + ext.byteLength);
    const target = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(target, ext.count, ext.byteStride, new Uint8Array(src), ext.mode, ext.filter);
    if (target.length !== bv.byteLength) throw new Error(`view size mismatch ${target.length} vs ${bv.byteLength}`);
    pushView(Buffer.from(target), extra); decodedViews++;
  } else {
    if ((bv.buffer || 0) !== 0) throw new Error('non-meshopt view on buffer ' + bv.buffer);
    pushView(Buffer.from(bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)), extra); copiedViews++;
  }
}
json.bufferViews = views;
json.buffers = [{ byteLength: cursor }];
for (const k of ['extensionsUsed','extensionsRequired'])
  if (json[k]) { json[k] = json[k].filter(e => e !== 'EXT_meshopt_compression'); if (!json[k].length) delete json[k]; }
let jb = Buffer.from(JSON.stringify(json));
jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
const bb = Buffer.concat(parts);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67,0); head.writeUInt32LE(2,4);
head.writeUInt32LE(12 + 8 + jb.length + 8 + bb.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(jb.length,0); jh.writeUInt32LE(0x4e4f534a,4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bb.length,0); bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(outp, Buffer.concat([head, jh, jb, bh, bb]));
console.log(JSON.stringify({in:inp,out:outp,inBytes:buf.length,outBytes:12+8+jb.length+8+bb.length,decodedViews,copiedViews}));
