# Overgrowth open-source code used by Top Rope (animation, IK, ragdoll)

- Source: https://github.com/WolfireGames/overgrowth commit 245fe4828631c84c0023d29d1525f5716ccb6106 (fetched Dec 15 2026)
- License: Apache License 2.0 (LICENSE in this zip). Copyright Wolfire Games LLC. Keep this notice and LICENSE in the game's credits.
- Code only. No Overgrowth art, animations, levels or packed game data (those are not open source).
- What is here: skeleton and bone transforms (Source/Graphics/skeleton, bonetransform), animation reading, blending and events (animationclient, animationreader, animationeffectsystem), rigged and movement objects (Source/Objects/riggedobject, movementobject: IK, ragdoll blend, active ragdoll), and the character scripts (Data/Scripts/aschar.as: locomotion, combat reactions, ragdoll get-up; ledgegrab, aircontrols, situationawareness, playercontrol, enemycontrol).
- Top Rope use: active-ragdoll sells and get-up blending on top of the 2K26 clips, foot and hand IK, procedural hit reactions.
