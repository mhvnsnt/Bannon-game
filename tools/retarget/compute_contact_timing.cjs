/* compute_contact_timing.cjs — clip-authored attack timing for Bannon.
 *
 * The engine's strike hit window used to be a hardcoded 0.42-0.58 phase and
 * the grapple release a hardcoded 0.5. This tool computes both from the
 * animation data itself, so hits land when the clip says they land:
 *
 *   STRIKES: contactPhase = (contact - window[0]) / (window[1] - window[0]),
 *   from the human-measured contact frames in k26-clip-roles.json (the
 *   baked manifest carries the same phases — the two are cross-checked
 *   here). Only 5 strike clips have measured contacts; the rest keep the
 *   engine fallback.
 *   GRAPPLES: releasePhase = (releaseFrame - f0) / (f1 - f0) for each
 *   DELIVER track, from k26-opponent-tracks.json. releaseFrame is the
 *   LATER of the impact frame (steepest downward VIC hips velocity after
 *   the apex) and the land frame (hips first at mat height): at the
 *   impact frame the victim's hips are still ~0.87 m up and falling, so
 *   releasing there fires the damage 0.17 s before the body arrives. The
 *   track drives the victim all the way to the mat exactly as captured;
 *   the release fires the moment they arrive, and the ragdoll takes over
 *   for the bounce/slide/settle. Measured 0.099-0.423 across the 11
 *   deliver tracks — the engine's 0.5 holds the victim in the air 2-6x
 *   too long past the mat.
 *
 * The J_Opponent-marker method (limb-to-marker minimum distance) was tried
 * and REJECTED for general use: it reproduces the known contact only for
 * the sliding clothesline (+2 frames, where the marker is a chest-height
 * aim point the arm sweeps within 0.15-0.30 m of). For the chop it errs by
 * +17 frames and for the back elbow by +6 (the marker there is the
 * opponent's ground-projected root, 0.8-1.2 m from the limb throughout),
 * and the two punch-reversal clips have no marker at all. The two other
 * clothesline variants (11706, 18152) carry ground-level markers 2.2-3.2 m
 * away (min limb distance 0.7-1.0 m) — also unusable. Only the roles
 * contacts and the hips-impact releases ship in v1.
 *
 * Usage (from the repo root):
 *   node tools/retarget/compute_contact_timing.cjs \
 *     [--out assets/moves/2k26/k26-contact-timing.json]
 */
'use strict';

const fs = require('fs');
const path = require('path');

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([a-z-]+)(?:=(.*))?$/);
    if (!m) continue;
    if (m[2] !== undefined) a[m[1]] = m[2];
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) a[m[1]] = argv[++i];
    else a[m[1]] = true;
  }
  return a;
}
function roundN(v, n) { const p = Math.pow(10, n); return Math.round(v * p) / p; }

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = args['repo-root'] ? path.resolve(args['repo-root']) : path.resolve(__dirname, '..', '..');
  const outPath = path.resolve(args.out || path.join(repoRoot, 'assets/moves/2k26/k26-contact-timing.json'));

  const manifest = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-baked-manifest.json'));
  const roles = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-clip-roles.json')).clips;
  const tracks = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-opponent-tracks.json')).tracks;

  const strikes = {};
  let nStrike = 0;
  manifest.clips.forEach(function (c) {
    if (c.contactPhase == null) return;
    // cross-check against the roles contact frame for the same clip hash
    const role = roles[c.clipHash];
    let contactFrame = null, frameRange = c.frameRange;
    if (role && role.contact != null && role.window) {
      contactFrame = role.contact;
      frameRange = role.window;
      const phaseFromRoles = (role.contact - role.window[0]) / (role.window[1] - role.window[0]);
      const diff = Math.abs(phaseFromRoles - c.contactPhase);
      if (diff > 0.001) {
        console.error('MISMATCH ' + c.name + ': manifest ' + c.contactPhase + ' vs roles ' + phaseFromRoles.toFixed(4));
        process.exitCode = 1;
      }
    }
    strikes[c.name] = {
      strike: c.strike || c.moveName || null,
      motionId: c.motionId,
      contactFrame: contactFrame,
      frameRange: frameRange,
      contactPhase: roundN(c.contactPhase, 4),
      method: 'roles'
    };
    nStrike++;
    console.log('strike ' + c.name + ' phase=' + c.contactPhase + ' frame=' + contactFrame + ' [' + frameRange + ']');
  });

  const grapples = {};
  let nGrapple = 0;
  Object.keys(tracks).forEach(function (name) {
    const t = tracks[name];
    if (t.kind !== 'deliver' || (t.impactFrame == null && t.landFrame == null)) return;
    const f0 = t.frameRange[0], f1 = t.frameRange[1];
    // release when the victim ARRIVES at the mat: the later of the impact
    // (max fall speed) and land (hips at mat height) frames.
    const releaseFrame = Math.max(t.impactFrame || 0, t.landFrame || 0);
    const releasePhase = (releaseFrame - f0) / (f1 - f0);
    if (!(releasePhase > 0 && releasePhase < 1)) {
      console.error('BAD RELEASE PHASE ' + name + ': ' + releasePhase);
      process.exitCode = 1;
      return;
    }
    grapples[name] = {
      moveName: t.moveName || null,
      motionId: t.motionId,
      releasePhase: roundN(releasePhase, 4),
      releaseFrame: releaseFrame,
      impactFrame: t.impactFrame,
      landFrame: t.landFrame,
      frameRange: [f0, f1],
      method: 'hips-impact'
    };
    nGrapple++;
    console.log('grapple ' + name + ' releasePhase=' + releasePhase.toFixed(3) + ' releaseFrame=' + releaseFrame + ' impact=' + t.impactFrame + ' land=' + t.landFrame);
  });

  const out = {
    format: 'k26-contact-timing/1',
    generated: new Date().toISOString(),
    source: 'k26-clip-roles.json contact frames (strikes) + k26-opponent-tracks.json hips-impact frames (grapples)',
    tool: 'tools/retarget/compute_contact_timing.cjs',
    conventions: 'strikes: contactPhase is the phase WITHIN the baked (windowed) clip at which the hit registers — the engine writes it into __authoredHits for the resolved clip. grapples: releasePhase is the phase WITHIN the DELIVER segment at which the victim is released into the ragdoll (the clip impact moment); the engine defaults to 0.5 when no entry exists. Clips not listed keep the engine fallback.',
    strikes: strikes,
    grapples: grapples
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
  console.log('wrote ' + outPath + ' (' + nStrike + ' strikes, ' + nGrapple + ' grapples, ' +
    fs.statSync(outPath).size + ' bytes)');
}

main();
