# Bannon Godot match playtest

Launch (from repo root, asset root = a full/sibling clone
holding the arena GLBs if this checkout is sparse):

    BANNON_ASSET_ROOT=$HOME/workspace/bannon-moves-dec20b \
      bash tools/godot-proof/run_match.sh --play

Controls: left virtual stick (touch/mouse drag, full
tilt = run) or WASD/arrows + Shift; right labeled cluster
Strike J / Grapple K / Combo I / Chokeslam U / Finisher O
/ Pin L / Run hold / Rematch R / Prematch P. HUD names,
life bars and momentum stay on screen.

Demo/proof render (deterministic, telemetry + gates):

    BANNON_ASSET_ROOT=$HOME/workspace/bannon-moves-dec20b \
      bash tools/godot-proof/run_match.sh --route-check /abs/telemetry.json
    BANNON_ASSET_ROOT=$HOME/workspace/bannon-moves-dec20b \
      TELEMETRY=/abs/movie-telemetry.json \
      bash tools/godot-proof/run_match.sh /abs/full-match.avi 60

Note: telemetry paths must be absolute (Godot resolves
relative paths under the project folder).
