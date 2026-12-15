# MDickie Wrestling Empire layer for Top Rope (from Marq's own repos)

- moves_catalog.json: 191 Wrestling Empire animation sequences (id, name, frame range, length, group) parsed from Moves.bb by mhvnsnt/Bannon tools/bbparse.
- Anims.ast.json, Moves.ast.json, Attacks.ast.json: the parsed Blitz Basic sources from the same tool (mhvnsnt/Bannon tools/bbparse/out).
- mdickie_moves.json, mdickie_ground_moves.json, mdickie_buckle_moves.json, mdickie_weapons.json: BANNON's move vocabulary and weapon table built from them (Bannon-game assets/moves).
- These are timing, names and move logic only: no MDickie pose data. In Top Rope each move plays on a 2K26 clip on the 2K26 rig; use the move's group and frame length to pick and time the clip.
