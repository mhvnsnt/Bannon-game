#!/usr/bin/env python3
"""Transcode WebP textures inside a GLB to PNG so Godot's glTF importer
accepts it (Godot 4.7 glTF: EXT_texture_webp images fail import with
"Couldn't load image ... image/webp"). Mesh/skin/nodes untouched; only
image mimeType/bufferView and texture source are rewritten, PNG bytes
appended to the binary buffer. Usage:
  transcode_glb_webp.py in.glb out.glb [--max-image 1024]
--max-image caps derived-copy image dimensions (barricade/chair normal
maps) so Godot import peak memory stays bounded; repo source untouched.
"""
import io, json, struct, sys
from PIL import Image

def main(src, dst, max_image=0):
    data = open(src, "rb").read()
    assert data[:4] == b"glTF", "not a GLB"
    jlen = struct.unpack("<I", data[12:16])[0]
    gltf = json.loads(data[20:20 + jlen])
    off = 20 + jlen
    blen, btype = struct.unpack("<I4s", data[off:off + 8])
    assert btype == b"BIN\x00", "no BIN chunk"
    binbuf = bytearray(data[off + 8:off + 8 + blen])
    changed = 0
    for img in gltf.get("images", []):
        bv = gltf["bufferViews"][img["bufferView"]]
        start = bv.get("byteOffset", 0)
        raw = bytes(binbuf[start:start + bv["byteLength"]])
        try:
            probe = Image.open(io.BytesIO(raw))
            oversized = max_image and max(probe.size) > max_image
        except Exception:
            oversized = False
        if img.get("mimeType") != "image/webp" and not oversized:
            continue
        im = Image.open(io.BytesIO(raw)).convert("RGBA")
        if oversized:
            im.thumbnail((max_image, max_image), Image.LANCZOS)
        out = io.BytesIO()
        im.save(out, "PNG")
        png = out.getvalue()
        while len(binbuf) % 4:
            binbuf.append(0)
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binbuf),
                                    "byteLength": len(png)})
        img["bufferView"] = len(gltf["bufferViews"]) - 1
        img["mimeType"] = "image/png"
        binbuf.extend(png)
        changed += 1
        print(f"{src}: image {img.get('name')} webp {len(raw)}B -> png {len(png)}B {im.size}")
    for tex in gltf.get("textures", []):
        ext = tex.get("extensions", {}).pop("EXT_texture_webp", None)
        if ext is not None:
            tex["source"] = ext["source"]
            if not tex["extensions"]:
                del tex["extensions"]
    if gltf.get("extensionsUsed") and "EXT_texture_webp" in gltf["extensionsUsed"]:
        gltf["extensionsUsed"].remove("EXT_texture_webp")
    gltf["buffers"][0]["byteLength"] = len(binbuf)
    js = json.dumps(gltf, separators=(",", ":")).encode()
    while len(js) % 4:
        js += b" "
    while len(binbuf) % 4:
        binbuf.append(0)
    total = 12 + 8 + len(js) + 8 + len(binbuf)
    with open(dst, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total))
        f.write(struct.pack("<I4s", len(js), b"JSON"))
        f.write(js)
        f.write(struct.pack("<I4s", len(binbuf), b"BIN\x00"))
        f.write(binbuf)
    print(f"{dst}: {changed} image(s) transcoded, {total} bytes")

if __name__ == "__main__":
    cap = 0
    if "--max-image" in sys.argv:
        cap = int(sys.argv[sys.argv.index("--max-image") + 1])
    main(sys.argv[1], sys.argv[2], cap)
