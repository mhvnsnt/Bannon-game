/**
 * bannon-retarget-bridge.ts — TypeScript/ESM retarget bridge (pull lane F).
 *
 * This is the TS/ESM build path's front door to the pulled-in retargeting
 * parts. It is NOT used by the live Bannon HTML (Three.js 0.128 global
 * script) — that build uses the dependency-free brick
 * (tools/bricks-2k26/BANNON_RETARGET.html, inlined from
 * tools/retarget/retarget-core.js), which re-implements the same math.
 *
 * Parts wired here:
 *   - three.ws @three-ws/retarget 0.1.2 (Apache-2.0, vendored in
 *     ./vendor/three-ws-retarget.mjs; peer three >= 0.150.0):
 *     retargetClipToObject — one clip library plays on any skeleton.
 *   - Brutal-Fist canonical engine/ (mhvnsnt/Brutal-Fist @ main):
 *     BindRelativeMotion.makeClipBindRelative,
 *     ClipRetarget.retargetClipByRestPose, neutralizeRootMotion sanitizers.
 *   - applyBindRelativeQuaternionTracks — re-implemented here from the
 *     Brutal-Fist locked contract (q(t) = q_bind.q_src(0)^-1.q_src(t)),
 *     because the v10 file that carries it depends on the 6.1 MB generated
 *     motion bank that was deliberately NOT pulled.
 *
 * Contract: nothing here throws on bad input — every function returns
 * { ok: true, ... } or { ok: false, reason }. Kill switch: set
 * (globalThis as any).BANNON_RETARGET_TS_ENABLED = false and every
 * function returns { ok: false, reason: 'disabled' }.
 */
import * as THREE from 'three';
import {
  retargetClipToObject,
  canonicalizeBoneName,
  parseClipJSON,
  CANONICAL_BONES,
  type RetargetClipOptions,
} from './vendor/three-ws-retarget.mjs';
import { makeClipBindRelative, collectRestMap } from './engine/BindRelativeMotion';
import { retargetClipByRestPose, validateRetargetedClip } from './engine/ClipRetarget';
import { sanitizeMotionClip } from './engine/neutralizeRootMotion';

export const BRIDGE_VERSION = '1.0.0';

export type BridgeResult<T> = { ok: true } & T | { ok: false; reason: string };

function enabled(): boolean {
  return (globalThis as unknown as { BANNON_RETARGET_TS_ENABLED?: unknown })
    .BANNON_RETARGET_TS_ENABLED !== false;
}

export function bridgeStatus(): {
  version: string;
  enabled: boolean;
  canonicalBones: number;
  threeWs: string;
} {
  return {
    version: BRIDGE_VERSION,
    enabled: enabled(),
    canonicalBones: CANONICAL_BONES.length,
    threeWs: '@three-ws/retarget 0.1.2 (vendored)',
  };
}

export function disableBridge(): { ok: true; enabled: false } {
  (globalThis as unknown as { BANNON_RETARGET_TS_ENABLED?: unknown })
    .BANNON_RETARGET_TS_ENABLED = false;
  return { ok: true, enabled: false };
}

export function enableBridge(): { ok: true; enabled: true } {
  (globalThis as unknown as { BANNON_RETARGET_TS_ENABLED?: unknown })
    .BANNON_RETARGET_TS_ENABLED = true;
  return { ok: true, enabled: true };
}

/**
 * Retarget a THREE.AnimationClip onto a target rig (three.ws).
 * One clip library plays on any skeleton: Mixamo/VRoid/Daz/Blender/Unreal
 * bone names canonicalize onto the 52-bone canonical skeleton, rest-pose
 * + hip-height correction is applied, and the result is a clip whose
 * tracks target the given root's bones. Returns null clip (ok: false)
 * when bone coverage falls below minCoverage (default 0.5).
 */
export function retargetClipToTarget(
  clip: THREE.AnimationClip,
  targetRoot: THREE.Object3D,
  opts: RetargetClipOptions = {},
): BridgeResult<{
  clip: THREE.AnimationClip;
  matched: number;
  total: number;
  coverage: number;
  dropped: string[];
  hipScale: number;
}> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    if (!clip || !clip.tracks || !clip.tracks.length) {
      return { ok: false, reason: 'bad-clip' };
    }
    if (!targetRoot) return { ok: false, reason: 'no-target-root' };
    const res = retargetClipToObject(clip, targetRoot, opts);
    if (!res.clip) {
      return {
        ok: false,
        reason: `low-coverage:${res.coverage.toFixed(2)} (${res.matched}/${res.total} bones)`,
      };
    }
    return {
      ok: true,
      clip: res.clip,
      matched: res.matched,
      total: res.total,
      coverage: res.coverage,
      dropped: res.dropped,
      hipScale: res.hipScale,
    };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/**
 * Make a clip bind-relative to a rig's rest pose (Brutal-Fist
 * BindRelativeMotion): each quaternion track is re-based so frame 0 equals
 * the rig's bind pose. Use when a clip's rest is unknown and its frame 0
 * stands in for rest.
 */
export function makeBindRelative(
  clip: THREE.AnimationClip,
  root: THREE.Object3D,
): BridgeResult<{ clip: THREE.AnimationClip }> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    if (!clip || !root) return { ok: false, reason: 'bad-input' };
    const restMap = collectRestMap(root);
    const out = makeClipBindRelative(clip, restMap);
    if (!out) return { ok: false, reason: 'no-quaternion-tracks-bound' };
    return { ok: true, clip: out };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/**
 * Re-implementation of Brutal-Fist's applyBindRelativeQuaternionTracks
 * (the locked contract): q(t) = q_bind . q_src(0)^-1 . q_src(t) per
 * quaternion track, where q_bind comes from the provided bind-pose map.
 *
 * LOCAL-delta form: it preserves each bone's local rotation relative to
 * its frame 0. That is correct when the source and target rests share bone
 * frames; when the rests differ by large frame rotations (2K26 frame-0
 * locals sit ~180 deg from identity, Mixamo thigh rests are 180 deg),
 * the local form misplaces limbs — use retargetClipToTarget (world-delta,
 * three.ws) or the brick's world re-base instead. Kept here because
 * downstream Brutal-Fist code depends on this exact contract.
 */
export function applyBindRelativeQuaternionTracks(
  clip: THREE.AnimationClip,
  bindPose: Map<string, THREE.Quaternion>,
): BridgeResult<{ clip: THREE.AnimationClip; tracksRebased: number }> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    if (!clip || !clip.tracks) return { ok: false, reason: 'bad-clip' };
    if (!bindPose || bindPose.size === 0) return { ok: false, reason: 'no-bind-pose' };
    const q0 = new THREE.Quaternion();
    const q0inv = new THREE.Quaternion();
    const q = new THREE.Quaternion();
    const out = new THREE.Quaternion();
    let rebased = 0;
    const tracks: THREE.KeyframeTrack[] = clip.tracks.map((track) => {
      if (!track.name.endsWith('.quaternion')) return track;
      const bone = track.name.slice(0, track.name.length - '.quaternion'.length);
      const bind =
        bindPose.get(bone) ??
        bindPose.get(bone.replace(/:/g, '')) ??
        (() => {
          const stripped = bone.replace(/:/g, '');
          for (const [name, qb] of bindPose) {
            if (name.replace(/:/g, '') === stripped) return qb;
          }
          return undefined;
        })();
      if (!bind) return track;
      const values = track.values;
      if (values.length < 4) return track;
      q0.set(values[0], values[1], values[2], values[3]).normalize();
      if (q0.lengthSq() < 1e-8) return track;
      q0inv.copy(q0).invert();
      const rebasedValues = new Float32Array(values.length);
      for (let i = 0; i + 3 < values.length; i += 4) {
        q.set(values[i], values[i + 1], values[i + 2], values[i + 3]).normalize();
        out.copy(bind).multiply(q0inv).multiply(q).normalize();
        rebasedValues[i] = out.x;
        rebasedValues[i + 1] = out.y;
        rebasedValues[i + 2] = out.z;
        rebasedValues[i + 3] = out.w;
      }
      rebased++;
      return new THREE.QuaternionKeyframeTrack(track.name, track.times, rebasedValues);
    });
    const outClip = new THREE.AnimationClip(clip.name, clip.duration, tracks);
    return { ok: true, clip: outClip, tracksRebased: rebased };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/**
 * Rest-pose retarget (Brutal-Fist ClipRetarget): correction =
 * dstRest . srcRest^-1 per bone, q' = correction . q. Needs explicit
 * rest maps for both rigs; prefer retargetClipToTarget when the target
 * root is available (it measures the rests itself).
 */
export function retargetByRestPose(
  clip: THREE.AnimationClip,
  options: {
    sourceRoot: THREE.Object3D;
    destinationRoot: THREE.Object3D;
    sourceRest: Map<string, { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: THREE.Vector3 }>;
    destinationRest: Map<string, { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: THREE.Vector3 }>;
  },
): BridgeResult<{ clip: THREE.AnimationClip; valid: boolean }> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    if (!clip || !options?.sourceRoot || !options?.destinationRoot) {
      return { ok: false, reason: 'bad-input' };
    }
    const out = retargetClipByRestPose(clip, options);
    const valid = validateRetargetedClip(out);
    return { ok: true, clip: out, valid: !!valid };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/** Root-motion sanitizer (Brutal-Fist neutralizeRootMotion): strips root
 * position tracks, neutralizes hip yaw, relativizes root height. */
export function sanitizeClip(
  clip: THREE.AnimationClip,
): BridgeResult<{ clip: THREE.AnimationClip }> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    if (!clip) return { ok: false, reason: 'bad-clip' };
    return { ok: true, clip: sanitizeMotionClip(clip) };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/** Parse a THREE.AnimationClip from its JSON form (three.ws). */
export function parseClip(
  json: unknown,
  name?: string,
): BridgeResult<{ clip: THREE.AnimationClip }> {
  try {
    if (!enabled()) return { ok: false, reason: 'disabled' };
    const clip = parseClipJSON(json, name);
    if (!clip) return { ok: false, reason: 'parse-failed' };
    return { ok: true, clip };
  } catch (e) {
    return { ok: false, reason: 'exception:' + (e as Error)?.message };
  }
}

/** Canonicalize a bone name onto the three.ws 52-bone canonical skeleton
 * (Mixamo/VRoid/Daz/Blender/Unreal families). Returns null when unknown. */
export function canonicalBoneName(name: string): string | null {
  try {
    if (!enabled()) return null;
    return canonicalizeBoneName(name);
  } catch {
    return null;
  }
}
