# Arena default fix — 2026-12-15

Law (owner, repeated long-standing, restated 2026-12-15): Bannon shows/arenas
built from WWE 2K parts (Level 99, Bannon, all 18 presets) are the DEFAULT
arena. The old procedural Three.js arena must never show by default, only
when the player chooses it.

Root cause: code (BANNON_ARENA_2K26) defaults all 18 presets to the real
WWE 2K26 arena GLB; desktop loads assets/models/2k26/arena/arena2k26.glb,
phone loads arena2k26_lod.glb. Only the _lod file was in Bannon-game;
arena2k26.glb (14,067,680 bytes) existed in old mhvnsnt/Bannon but was never
copied/synced, so desktop 404'd and silently fell back to procedural.
Both Dec 14 proof boot logs show "404 2k26/arena/arena2k26.glb" plus
audience 404s glb/audience/M_*.glb.

Fix landed this commit (byte-exact from old Bannon, blob SHAs identical):
- assets/models/2k26/arena/arena2k26.glb — 14,067,680 bytes,
  blob c7261fded28329616281133665ccef222cbaa601,
  sha256 f0d05308ffe4f1fd1f6cd245341e40ac7d0ba28f27e0df85465b3fe281c83857
- assets/reference/wwe2k26/glb/audience/M_00..M_05 (+h1/h2) _lod1.glb —
  18 files, 53,320–55,744 bytes each, blob SHAs identical to old Bannon.

Still owed at landing time: boot/video proof that arena2k26.glb returns 200
with zero arena/audience 404s and the 2K arena shows as default; loud
console/status failure if arena load ever fails again (procedural must
never silently become default). Owner lifted the Bannon pause Dec 15, 2026
09:19 CST: keep working toward 100% complete, everything from commercial /
industry-standard retail games wired in. Arena fix first, then full wiring
backlog (audio, retargeted-2k26rig, 2k19-packs, mocap gaps, boot 404s to
zero, full tree audit).
