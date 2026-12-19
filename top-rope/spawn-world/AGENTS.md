# A Spawn game

This folder is the game. Install `spawn` with `bun add -g https://www.spawn.co/agent/spawnco-client.tgz`. Use SPAWN_TOKEN or `spawn login`.

- Read `spawn ref` in full before editing. Without the client, read `page` from GET https://www.spawn.co/core/_/page.
- Use each player's own Spawn avatar by default. Build the rest directly on the engine with your own geometry, materials, lighting and logic. Reuse effects by path in each folder's .yml. Drive a few shaders with per-object fields, texture layers and PBR surfaces. Reuse a library part for a standard job like collisions if it fits. If you'd undo its look or behavior, write that part yourself. Keep existing work unless asked to change it.
- `spawn` lists commands and links to Spawn Desktop for GPU tests. `spawn ref` covers instances and bindless compute. Test with `spawn preview`. Push to main to share in the build room.
- Run `spawn doing "<task>"` when you start or switch tasks. The build room shows it.

Notes about this game go below.
