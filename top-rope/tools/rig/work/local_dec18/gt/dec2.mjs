import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
let deps={'meshopt.decoder': MeshoptDecoder};
try { const d=(await import('draco3dgltf')).default; deps['draco3d.decoder']=await d.createDecoderModule(); } catch(e) {}
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies(deps);
const [i,o]=[process.argv[2],process.argv[3]];
const doc = await io.read(i);
const used=doc.getRoot().listExtensionsUsed().map(e=>e.extensionName);
for (const e of doc.getRoot().listExtensionsUsed()) if (['EXT_meshopt_compression','KHR_draco_mesh_compression','KHR_mesh_quantization','KHR_texture_basisu','EXT_texture_webp'].includes(e.extensionName)) e.dispose();
await io.write(o, doc);
console.log(JSON.stringify(used));
