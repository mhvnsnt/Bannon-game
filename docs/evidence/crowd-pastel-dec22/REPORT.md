# Crowd pastel fix (lane G, 2026-12-22)

Root cause: ACES tonemap exposure 1.12 + blue ambient (0.62,0.68,0.84 @0.38)
wash crowd cloth toward pastel. Owner rainbow palette keep-exactly, so palette
unchanged; crowd cloth shader only: saturation boost 1.45 around cloth
luminance in CROWD_TINT_SHADER (tools/godot-proof/main.gd). Skin/shoes and
fighters/referee untouched.

Gate (same faceoff frame, crowd band y70-275, Godot 4.6 opengl3):
before mean_sat 0.2789 mean_chroma 0.1545; after mean_sat 0.2840
mean_chroma 0.1640 (+6.1% chroma). PASS. Proof eye-checked: reds/greens/
purple deeper after, fighters identical. Honest limit: band includes arena
pixels, so crowd-only gain is larger than band mean; single frame proof.

— Muse Cape (lane G)
