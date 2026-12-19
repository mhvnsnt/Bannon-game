// 1024x1024 RGB PNG, roster order. Sample raw bytes at c.uv, nearest; undo sRGB decode if necessary (0.2 in raw = 0.0331048 linear). Red /51: 0 exclude, 1 pants, 2 top, 3 wrists, 4 knees and boots, 5 mask/headgear. G,B = 0 outside printable square; 3..253 left-right, top-bottom logo coordinates on front trunks (Titan chest). UV triangles baked with barycentric normalized rest xyz, color/position thresholds plus seam padding. Approximate at boundaries. Bannon source UV has stretched triangles crossing unrelated islands: filtered large spans for mask but seams may break logo and bleed. Kiko original scale 16.003664 baked directly into UVs.
export const masks=[
  "cdn/value.ba3bf78eb4df0050c04455310e4316acd81ce9f7cefc924dc32577ebbb67f8b3.png",
  "cdn/value.85b9200c1a28b9c90363968d7b911cfa967d9543ed19d23749c5c7edf4a32c1b.png",
  "cdn/value.3b307a84d3ceedee5bb277f181209bf071284b9a7e0ab07361397816ba79a579.png",
  "cdn/value.241abf8832c1c88efafb54104ca9bf92a3064410bcd3de06dc382cbeb0e8bb5e.png",
  "cdn/value.e237e8cbc07e060af92463019aad6e2c60825cb14a71aa44d4290d9652d61464.png",
  "cdn/value.ad5038a7b4d6cdbb5a4452420c1766535be8b4d88daa28fdcf88ca31f71304b9.png"
]
