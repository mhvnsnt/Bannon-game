// geometry/scatter.js: WHAT GROWS, AND WHERE (lib/geometry): the woods behind the house, a few set trees by it, beds under its walls, the
// meadow down to the water, reeds and lilies in it. What they are: plants.js. A layer is a net of places `spacing` metres apart over the whole
// land; `where` says what share of the places there hold one, and which and how large.
import { noise2 } from "lib/noise";
import { meshes as p, LARGE } from "./plants.js";
import { height, houseD, wayOf } from "../land/ground.js";
function roll(x, z) { const xi = Math.floor(x * 16) | 0, zi = Math.floor(z * 16) | 0; let h = Math.imul(xi, 0x27d4eb2d) ^ Math.imul(zi, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 12)) >>> 8) / 16777216; }
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// (more: a place's second dice. yardOf, openOf: metres from the edge of the clearing beside the house, and from the middle of the meadow before the house)
const moreOf = (x, z) => roll(x + 31.7, z + 11.3), yardOf = (x, z) => Math.hypot(x - 21, z - 8) - 9, openOf = (x, z) => Math.hypot(x + 4, z + 12);
// (the set trees: each stands at the net's own place nearest it)
const near = (x, z, a, b) => Math.abs(x - a) < 3.2 && Math.abs(z - b) < 3.2;
// (the land is tinted by what stands on it, asked at whole metres: by the grass it is, and by no clump of flowers, which is mostly air)
const tints = (x, z) => Number.isInteger(x) && Number.isInteger(z);
// THE TREES
function woods(x, y, z) {
  if (near(x, z, 15, -9)) return { mesh: p.oak, size: 1.15 };
  if (near(x, z, -20, -7)) return { mesh: p.lime, size: 0.9 };
  if (near(x, z, -2, 21)) return { mesh: p.oak, size: 1.1 };
  if (near(x, z, -27, -19) || near(x, z, 22, -15)) return { mesh: p.birch, size: 0.9 };
  const open = openOf(x, z);
  if (y < 1.8 || houseD(x, z) < 13 || yardOf(x, z) < 3 || wayOf(x, z) < 3 || (open < 46 && z < 8 && Math.abs(x) < 46)) return 0;
  if (Math.abs(height(x + 1.5, z) - y) + Math.abs(height(x, z + 1.5) - y) > 3.4) return 0;
  // (no wood stands behind the hills, where no eye comes. What stands first in a wood hides what stands behind it: the farther in, the plainer a tree is, and behind the house, where a wood is only its crowns over one another, the fewer)
  if (z > 460 || z < -1250 || Math.abs(x) > 1250 || (Math.abs(x) > 640 && z > -560)) return 0;
  if (roll(x - 17.3, z + 5.1) > (z < -300 ? 0.85 : open > 190 ? 0.5 : z > 0 && open > 76 ? 0.55 : 1)) return 0;
  const dice = roll(x, z), more = moreOf(x, z), wood = 0.45 + noise2(x / 60 + 40.5, z / 60) * 1.4 + ease(30, 90, open) * 0.7; if (wood < 0.25 + 0.75 * dice) return 0;
  const kind = more + 0.5 * noise2(x / 45 + 8, z / 45);
  if (open > 115) return { mesh: kind > 0.42 ? p.farPine : kind > 0.22 ? p.farOak : p.farLime, size: 0.8 + 0.4 * more, hue: 0.05 * (dice - 0.5) };
  return { mesh: kind > 0.42 ? (open > 66 ? p.woodPine : p.pine) : kind > 0.22 ? p.woodOak : kind > 0.05 ? p.woodLime : p.woodBirch, size: 0.75 + 0.4 * more, hue: 0.05 * (dice - 0.5) };
}
// WHAT GROWS UNDER THEM, BY THE WALLS AND IN THE WATER (a lily's pads lie a metre over its foot: on water so deep as it is large)
function under(x, y, z) {
  const dice = roll(x, z), more = moreOf(x, z);
  if (y < -0.75 && y > -1.5 && dice > 0.86) return { mesh: p.lily, size: -y / LARGE };
  if (y < -0.05 && y > -0.7 && noise2(x / 13 + 5, z / 13) > 0.15 && dice < 0.6) return { mesh: p.reed, size: 0.7 + 0.4 * more };
  const house = houseD(x, z), open = openOf(x, z);
  if (house < 1.0 || wayOf(x, z) < 1.7) return 0;
  if (house < 2.0) return dice < 0.62 ? { mesh: more > 0.45 ? p.bloom : p.bush, size: 0.55 + 0.35 * more } : 0;
  if (y < 1.1 && y > -0.4 && dice > 0.93) return { mesh: p.rocks, size: 0.25 + 0.7 * more * more };
  if (dice > 0.992 && y > 1) return { mesh: p.rocks, size: 0.4 + 0.7 * more };
  // (what grows under the trees is seen as far in as a wood is: past that it is leaf on leaf)
  if (open > 46 && open < 96 && y > 2 && dice < 0.4) return { mesh: p.fern, size: (0.8 + 0.5 * more) / LARGE };
  if (open > 44 && open < 130 && y > 2 && dice < 0.47) return { mesh: p.bush, size: 0.8 + 0.5 * more };
  if (y > 1.3 && open < 34 && dice < 0.5 && !tints(x, z) && noise2(x / 11 + 70, z / 11) > 0.2) return { mesh: p.lupin, size: (0.8 + 0.4 * more) / LARGE };
  return 0;
}
// THE FLOWERS AND THE GRASS (plants.js LARGE: they are made that many times as large)
function ground(x, y, z) {
  const house = houseD(x, z), open = openOf(x, z), way = wayOf(x, z); if (y < 1.15 || house < 0.6 || open > 170 || way < 0.95) return 0;
  if (Math.abs(height(x + 1.5, z) - y) + Math.abs(height(x, z + 1.5) - y) > 2.4) return 0;
  // (a lawn about the house, long grass in drifts toward the water and the wood)
  const grown = noise2(x / 12 + 3, z / 12) + ease(8, 24, house) - 0.7, grass = grown > 0.25 ? p.meadow : p.tuft, share = 0.3 + 0.45 * grown; if (tints(x, z)) return { density: share, mesh: grass, size: 0.78 / LARGE };
  const dice = roll(x, z); if (way < 1.6 && dice > 0.35) return 0;
  // (flowers by the bed, along the path and before the house, and none flung about)
  const bed = Math.max(ease(6, 1.2, way), ease(9, 3, house)); if (bed > 0.1 && dice < 0.5 * bed && noise2(x / 9 + 11, z / 9) > 0.12) return { mesh: noise2(x / 17 + 31, z / 17 + 5) > 0 ? p.daisy : p.bells, size: (0.8 + 0.4 * moreOf(x, z)) / LARGE };
  return dice < share ? { mesh: grass, size: (0.6 + 0.35 * moreOf(x, z)) / LARGE } : 0;
}
// THE LAYERS. A plant is made by the dice of its name, and a layer's places are thrown by the dice of its own: the numbers in them are the
// throws by which all stands where they always have (another name there is another wood)
const { oak, lime, birch, pine, woodOak, woodLime, woodBirch, woodPine, farOak, farLime, farPine, bush, bloom, fern, rocks, reed, lupin, lily, tuft, meadow, daisy, bells } = p;
const named = (meshes) => Object.fromEntries(Object.entries(meshes).map(([name, mesh]) => [name, { mesh, spacing: 0 }]));
export const scatter = {
  ...named({ oak, lime, birch, pine, woodOak, woodLime, woodBirch, woodPine, farOak, farLime, farPine, bush, bloom, fern, rocks, reed, lupin, lily, tuft, meadow, daisy, bells }),
  "forest 29000843": { mesh: [oak, lime, birch, pine, woodOak, woodLime, woodBirch, woodPine, farOak, farLime, farPine], spacing: 6.4, where: woods },
  "undergrowth 997385059": { mesh: [bush, bloom, fern, rocks, reed, lupin, lily], spacing: 2.1, where: under },
  "meadow 1413220513": { mesh: [tuft, meadow, daisy, bells], spacing: 0.62, where: ground },
};
