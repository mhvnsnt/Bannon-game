// meshoptimizer simplifyWithAttributes bridge: raw bin in/out
import fs from 'fs';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const [idxP, posP, attrP, outP, targetS, errorS, weightsS] = process.argv.slice(2);
const idxBuf = fs.readFileSync(idxP);
const indices = new Uint32Array(idxBuf.buffer, idxBuf.byteOffset, idxBuf.length / 4);
const posBuf = fs.readFileSync(posP);
const positions = new Float32Array(posBuf.buffer, posBuf.byteOffset, posBuf.length / 4);
const attrBuf = fs.readFileSync(attrP);
const attrs = new Float32Array(attrBuf.buffer, attrBuf.byteOffset, attrBuf.length / 4);
const weights = JSON.parse(weightsS);
const attrStride = weights.length;
const [out, error] = MeshoptSimplifier.simplifyWithAttributes(
  indices, positions, 3, attrs, attrStride, weights, null,
  parseInt(targetS), parseFloat(errorS), process.env.FLAGS ? process.env.FLAGS.split(',') : []);
fs.writeFileSync(outP, Buffer.from(out.buffer, out.byteOffset, out.byteLength));
console.log(JSON.stringify({inIndices: indices.length, outIndices: out.length, error}));
