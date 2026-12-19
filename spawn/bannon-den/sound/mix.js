// sound/mix.js: WHAT THE DEN SOUNDS OF (lib/sound), and how loud: a gain is how loud a sound is a meter off, beside the library's own level for its kind. The fire is the house's own
// voice and the lake is the evening's; a step is heard under both; the radio is a set's: it fills the room it stands in, and what of it goes out by an archway is heard in the next room from
// that archway (radio/carries.js), from the porch through the wall.
import { receiver } from "../radio/tuner.js";
// (a program that plays music is of the music group: it carries, comes at its own pitch to whoever walks, and gives way to a voice)
const music = (f) => Object.assign(f, { group: "music" });
export const groups = { sfx: { gain: 1 }, voice: { gain: 1.2 }, music: { gain: 0.9, near: 4, duck: { voice: 0.5 } } };
export const place = { reverb: 0.12 };
export const sounds = {
  radio: music((c) => receiver(c, "radio", "cabinet")),
  radioArch: music((c) => receiver(c, "radioArch", "cabinet")),
  radioNook: music((c) => receiver(c, "radioNook", "cabinet")),
  fire: { file: "cdn/value.85ff6d3316c4fafc30850d95d172fae7613843b69355f520cd214c9879e24ea5.mp3" },
  ember: { file: "cdn/value.bf13c4836f2ff2632c2ebf6a55fcadd5ccad8c5a516cbd975e0887b8452d54e1.mp3" },
  clock: { file: "cdn/value.3bd5d1bd1e2ecdade51a30fdc24c802c2a30194d4b444a3609b3774ba66ecb98.mp3" },
  lap: { file: "cdn/value.439d032021b76a253cb19a6d1892969606205ed086f33070ce01e965411a2d61.mp3" },
  jetty: { file: "cdn/value.cc6c75b2d265a614820be4df034a0765a9f1d94872c08f9eda171e5bae187d05.mp3" },
  boat: { file: "cdn/value.69e311454ec2e7414a7a06df28ed4b37250466a22f11a1486a8d65b75bbc13ad.mp3" },
  rope: { file: "cdn/value.8bc844b96ffb8790f00811557e09738ea5a565deb70f6a30171972c70d6e2bb4.mp3" },
  crickets: { file: "cdn/value.6f730defd3185388f58a357a369b9a3f946b1dbd5f2954c4824652c6b8f6671f.mp3" },
  evening: { file: "cdn/value.b06f68263280b1b20f3dead37e326f04bce373e24121adf40fdd5de66c343409.mp3" },
  frogs: { file: "cdn/value.1583ae62ee11cab4e6498aa483de8484cb153d2391f9ac32f9defb018d4ff693.mp3" },
  leaves: { file: "cdn/value.74d1a63226557b50dac342173b8e0e3f6299d85fee14f0d55d30e08611a26878.mp3" },
  loon: { file: "cdn/value.004b2512196b0d420f9e76b5a50cfce90ed175640a54c4665df7bf8ce9cfc83b.mp3" },
  bell: { file: "cdn/value.aaa51cee9386111c56f0bb07a0a9f7eb3034260893607049ebfe401bee7b75f2.mp3" },
  owl: { file: "cdn/value.c516341911029e0ab208b835a1aa0293ada5de3503c43c869f85be49acce53ed.mp3" },
  fish: { file: "cdn/value.2361c72db8d3055bdf6b96c73d5b1d05c25dac179e411add5fe99c2e020ae17b.mp3" },
  doorOpens: { file: "cdn/value.565e72fca9055bd51638ddec5a91549b7e91d9ecdde327b658a22b02e556f177.mp3" },
  doorShuts: { file: "cdn/value.ce0add111b6203df89dacb40faf8bdf0d961cd27dad229b33c2e0e1842bc2d9d.mp3" },
  stepBoard: { file: "cdn/value.401b584bc37d10d0192192078398ceaf6a674c612be98d26025243fd407a05a4.mp3", gain: 0.085 },
  stepRug: { file: "cdn/value.b6dbbd7acb0e29eb2ffe99b849718c1da9478b3a47cac8c681cb2646c64f0f43.mp3", gain: 0.05 },
  stepPorch: { file: "cdn/value.a965f57c7754791575503cb3f72f39540eedb1cc25cf9c26f1bfa02f31a96c49.mp3", gain: 0.08 },
  stepJetty: { file: "cdn/value.e0f991c42e69d21de85103243915d22707011131a5786d6b46647f96e6060c93.mp3", gain: 0.09 },
  stepStone: { file: "cdn/value.c9b1cddf8b18c2136decfdefd36b71b598f42117ef99025c029b2b77cf2c9140.mp3", gain: 0.07 },
  stepEarth: { file: "cdn/value.366656811ea8da2fcb3352ee9c34701d16db1f2d52000b7b43185701871e4a08.mp3", gain: 0.06 },
  stepPebbles: { file: "cdn/value.de9dc531ab96ef122e8577bb35409f4efdc242217096262b9a5f7b1d25f190c0.mp3", gain: 0.06 },
  stepGrass: { file: "cdn/value.735d08aae0ed81eaf946e886929f6d2785bc29e6dd0a1993aecd1f926b169e79.mp3", gain: 0.055 },
  stepWater: { file: "cdn/sfx-single-footstep-splashing-in-shallow-water.mp3", gain: 0.06 },
};
