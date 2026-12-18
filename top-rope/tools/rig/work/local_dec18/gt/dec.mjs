import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
for (const [i,o] of [[process.argv[2],process.argv[3]]]) {
  const doc = await io.read(i);
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName==='EXT_meshopt_compression') e.dispose();
  await io.write(o, doc);
}
