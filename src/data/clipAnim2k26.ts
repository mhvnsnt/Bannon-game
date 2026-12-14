// src/data/clipAnim2k26.ts
// Playable WWE 2K26 animation clips, decoded with AnimIT's K26 decoder.
//
// Plain language: the move->clip linkage (moveClipLink2k26.ts) says WHICH
// clip file plays a move. This module reads the decoded clips themselves:
// the actual bone movement, frame by frame, as JSON files in
// assets/moves/2k26/clips-animit/.
//
// A decoded clip is one JSON file per clip, named by its clip hash
// (e.g. 0E6B46B708ADA910.json). Each file holds, per joint track, the
// translation (t) and rotation (q) at every frame, at 60 fps.
//
// Conventions (AnimIT's k26.py, verified on the real files):
// - Axes: +X left, -Y up, -Z forward. Units: centimetres.
// - Rotations are ABSOLUTE local quaternions [w, x, y, z] (unit norm).
// - Translations are OFFSETS from the joint's rest local translation —
//   add the rest-pose translation from the 2K26 skeleton to get the local
//   translation. (The rest skeleton is AnimIT's skeleton_ref_26.json,
//   166 joints; it is NOT vendored in this repo.)
// - A track's `hash` is the FNV-1a-64 of the joint name, as 16 hex digits.
//   The 22-joint body core (J_Hips ... J_Toe_L/R) is in every move clip;
//   64-track clips add the finger chains; 73-track clips add 9 more.
// - One unnamed track hash (4914E7A0F409752C or 9A7CE19BAA54C278) appears
//   in most clips and is not a skeleton joint — probably a prop/IK
//   target. It is kept in the data; consumers should ignore unknown
//   track hashes.
// - Landed clips are rounded (t: 4 decimals, q: 6) — quaternion-norm
//   drift is <= ~1e-6; normalize quaternions on load anyway.
//
// What this module does NOT do: retarget the clips onto Bannon's rig.
// That is the animation pipeline's job — these clips are in 2K26's
// skeleton space. See docs/2K26-CLIPS-ANIMIT.md.

/** One joint track: translation offsets + absolute local quaternions, per frame. */
export interface ClipAnimTrack {
    /** FNV-1a-64 of the joint name, 16 uppercase hex digits. */
    hash: string;
    /** Translation offset [x, y, z] in cm, one entry per frame. */
    t: ReadonlyArray<readonly [number, number, number]>;
    /** Absolute local quaternion [w, x, y, z], one entry per frame. */
    q: ReadonlyArray<readonly [number, number, number, number]>;
}

/** One decoded 2K26 clip. */
export interface ClipAnim {
    ok: boolean;
    /** 16 uppercase hex digits, also the file's stem. */
    clip_hash: string;
    /** Move ID == motion ID. 65535 = entrance/system clip (no move). */
    motion_id: number;
    /** Human name of the move (from the 2K26 move library), where known. */
    move_name: string;
    frames: number;
    fps: number;
    duration_s: number;
    tracks: number;
    /** True when any group uses the key-reduced representation. */
    reduced: boolean;
    used_bits: number;
    /** True when every sample is finite (checked at decode time). */
    finite: boolean;
    source_file: string;
    source_archive: string;
    bones: ReadonlyArray<ClipAnimTrack>;
}

/** One entry of clips-manifest.json. */
export interface ClipAnimManifestEntry {
    clip_hash: string;
    motion_id: number;
    move_name: string;
    frames: number;
    fps: number;
    duration_s: number;
    tracks: number;
    reduced: boolean;
    finite: boolean;
    source_file: string;
    source_archive: string;
    file: string;
    bytes: number;
}

export interface ClipAnimManifest {
    format: string;
    decoder: string;
    game: string;
    conventions: string;
    clips: number;
    total_bytes: number;
    entries: ReadonlyArray<ClipAnimManifestEntry>;
}

/** Base path of the landed clips, relative to the repo root. */
export const CLIP_ANIM_DIR = 'assets/moves/2k26/clips-animit';

/** The file name of a clip, from its hash. */
export function clipAnimFileName(clipHash: string): string {
    return `${clipHash.toUpperCase()}.json`;
}

/** Load one decoded clip by hash. `fetchJson` is injected so tests and the game can supply their own loader. */
export async function loadClipAnim(
    clipHash: string,
    fetchJson: (path: string) => Promise<unknown>,
): Promise<ClipAnim> {
    const doc = (await fetchJson(`${CLIP_ANIM_DIR}/${clipAnimFileName(clipHash)}`)) as ClipAnim;
    if (!doc || doc.ok !== true || !Array.isArray(doc.bones)) {
        throw new Error(`clip ${clipHash}: not a decoded 2K26 clip JSON`);
    }
    return doc;
}

/** Load the manifest (the index of all landed clips). */
export async function loadClipAnimManifest(
    fetchJson: (path: string) => Promise<unknown>,
): Promise<ClipAnimManifest> {
    return (await fetchJson(`${CLIP_ANIM_DIR}/clips-manifest.json`)) as ClipAnimManifest;
}

/** The tracks of a clip, keyed by joint-name hash. */
export function clipAnimTracksByHash(clip: ClipAnim): Map<string, ClipAnimTrack> {
    const out = new Map<string, ClipAnimTrack>();
    for (const track of clip.bones) out.set(track.hash, track);
    return out;
}

/** Sample one track at a (possibly fractional) frame, lerping translations and slerping rotations. */
export function sampleClipAnimTrack(
    track: ClipAnimTrack,
    frame: number,
): { t: [number, number, number]; q: [number, number, number, number] } {
    const n = track.t.length;
    if (n === 0) throw new Error('clip track has no frames');
    const clamped = Math.max(0, Math.min(frame, n - 1));
    const i0 = Math.floor(clamped);
    const i1 = Math.min(i0 + 1, n - 1);
    const f = clamped - i0;
    const a = track.t[i0];
    const b = track.t[i1];
    const t: [number, number, number] = [
        a[0] + (b[0] - a[0]) * f,
        a[1] + (b[1] - a[1]) * f,
        a[2] + (b[2] - a[2]) * f,
    ];
    const q = slerp(track.q[i0], track.q[i1], f);
    return { t, q };
}

/** Normalized spherical interpolation between two unit quaternions. */
export function slerp(
    a: readonly [number, number, number, number],
    b: readonly [number, number, number, number],
    f: number,
): [number, number, number, number] {
    let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bw = b[0];
    let bx = b[1];
    let by = b[2];
    let bz = b[3];
    if (dot < 0) {
        // Take the short path around the sphere.
        dot = -dot;
        bw = -bw;
        bx = -bx;
        by = -by;
        bz = -bz;
    }
    if (dot > 0.9995) {
        // Nearly the same orientation: plain lerp + normalize is fine.
        const out: [number, number, number, number] = [
            a[0] + (bw - a[0]) * f,
            a[1] + (bx - a[1]) * f,
            a[2] + (by - a[2]) * f,
            a[3] + (bz - a[3]) * f,
        ];
        const len = Math.hypot(out[0], out[1], out[2], out[3]) || 1;
        return [out[0] / len, out[1] / len, out[2] / len, out[3] / len];
    }
    const theta = Math.acos(Math.min(1, dot));
    const sin = Math.sin(theta);
    const wa = Math.sin((1 - f) * theta) / sin;
    const wb = Math.sin(f * theta) / sin;
    return [
        a[0] * wa + bw * wb,
        a[1] * wa + bx * wb,
        a[2] * wa + by * wb,
        a[3] * wa + bz * wb,
    ];
}
