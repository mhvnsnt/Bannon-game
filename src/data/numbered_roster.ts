// src/data/numbered_roster.ts
//
// The four NEW game-only characters — the Numbered group (also called On-Engine).
// Plain-language notes throughout.
//
// Who they are:
// These four are NOT in the Off the Top Rope books — they only exist in the game.
// They are the NEW game-only group. Unlike the OLD game-only group (Onyx +
// CIPHER/ECHO/HOLLOW/STATIC, who run off the numerology engine), these four DO
// run on the numerology engine, because each one is based on a real person and
// their numbers were worked out from that real person's real birth data.
// Source of truth: canon/godwithin/numbered_roster.md (Mars-approved 2026-11-18).
//
// Their models:
// Each one has a No Mercy model (a .glb file) that still needs to be copied in
// from the wrestling-game repo and run through the auto-rig step before it can
// move in the ring. See docs/NUMBERED_WIRING.md for the copy step and the
// rigging step. The `modelPath` below is where the finished, rigged model
// will live; `dropinPath` is where the raw copy lands first; `sourceModel`
// is where the file comes from.
//
// Their movesets:
// Each signature and finisher is mapped to a WWE 2K moveset slot — the
// situation the move is used in (for example "front grapple heavy" means a big
// grab move done face-to-face while both wrestlers are standing). Slot names
// follow the 2K teardown (research_notes/wwe2k-moveset-ui-teardown-2026-11-18,
// section 1). Each move also carries `slotId`, the matching id from the
// moveset system (src/data/moveset2k.ts MOVESET_SLOTS), reconciled by the
// coordinator — the plain `slot` words stay as the human-readable label.
//
// Their AI:
// `aiDna` is the 7-trait AI DNA panel from the creation suite — how the
// computer plays this character, each trait 0 to 1. `traits` is the same
// seven values in the "name:value" string form the character system already
// uses (see src/types/character.ts, createDefaultProfile).

// One big move: a signature (bread-and-butter big move) or a finisher
// (the match-ender). `slot` is the 2K moveset slot it goes in.
export interface NumberedMove {
  name: string;
  // Plain-language description of what the move looks like.
  description: string;
  // The 2K moveset slot, in plain words (e.g. "Front grapple heavy").
  slot: string;
  // The same slot's id in the moveset system (src/data/moveset2k.ts,
  // MOVESET_SLOTS) — this is what the editor and the match engine read.
  slotId: string;
}

// A booked bout (a match) against someone already on the roster.
export interface NumberedBout {
  opponent: string;
  // Plain-language hook — why this match matters.
  hook: string;
}

// What the character does in God Within mode (the roaming story mode).
export interface GodWithinRole {
  // Which part of the mode they show up in (e.g. "Act 2").
  act: string;
  // What kind of role it is (e.g. "Gatekeeper / trial boss").
  roleType: string;
  // Plain-language description of what they do in the mode.
  description: string;
}

// The 7-trait AI DNA panel — how the computer plays this character.
// Every value is 0 to 1. Higher means more of that trait.
export interface AiDna {
  aggression: number; // How much they attack vs hold back.
  defense: number; // How much they block, dodge, and counter.
  range: number; // How much they fight from a distance (kicks, dives).
  grapple: number; // How much they grab and throw vs strike.
  risk: number; // How often they go for dangerous high-flying moves.
  patience: number; // How much they wait for the right opening.
  showmanship: number; // How much they play to the crowd.
}

export interface NumberedCharacter {
  // Matches the id in src/data/roster.json.
  id: string;
  name: string;
  // The nickname the crowd knows them by ("The Olympian").
  moniker: string;
  // Fighting style, in plain words.
  style: string;
  // Who they are modeled on, in plain words (e.g. "The Olympian / Kurt Angle Archetype").
  archetype: string;
  // Real numerology numbers, worked out from the real person's birth data.
  // These are REAL — not 0,0,0. (The first draft wrongly had 0,0,0.)
  numerology: {
    lifePath: number;
    expression: number;
    soulUrge: number;
  };
  // What the numbers mean, in one plain sentence.
  numerologyMeaning: string;
  // Their big moves (not finishers).
  signatures: NumberedMove[];
  // Their match-enders.
  finishers: NumberedMove[];
  catchphrase: string;
  // Who they are outside the ring (Off the Top Rope persona).
  otrPersona: {
    name: string;
    description: string;
    // "Contrasting" = opposite of their ring self; "Aligned" = the same person.
    fit: 'Contrasting' | 'Aligned';
  };
  // Always "Numbered" for these four — matches the faction string in the
  // Unreal roster manifest (BannonFullRosterManifest.cpp).
  faction: 'Numbered';
  // Always true for these four — they are game-only, not in the books.
  gameOnly: true;
  // Their booked matches, against names already on the roster.
  bouts: NumberedBout[];
  // What they do in God Within mode.
  godWithin: GodWithinRole;
  // Where the finished, rigged model will live in the Bannon repo.
  // Follows the repo's naming rule: UPPERCASE, underscores, _rigged suffix
  // (see assets/models/CANON_MODELS.md and docs/CREATION_SUITE.md).
  modelPath: string;
  // Where the raw, unrigged copy lands first (the drop-in folder).
  dropinPath: string;
  // Where the model file comes from (wrestling-game repo, No Mercy GLBs).
  sourceModel: string;
  // How the computer plays this character (7 traits, 0 to 1).
  aiDna: AiDna;
  // The same seven AI traits in the "name:value" string form the
  // character system already uses.
  traits: string[];
}

export const NUMBERED_ROSTER: NumberedCharacter[] = [
  {
    id: 'perk_spangled',
    name: 'Perk Spangled',
    moniker: 'The Olympian',
    style: 'Olympic Technical / Suplex Machine / Mat Wrestling',
    archetype: 'The Olympian / Kurt Angle Archetype',
    numerology: { lifePath: 9, expression: 5, soulUrge: 1 },
    numerologyMeaning:
      'Life Path 9, The Finisher — the man who finishes what others start. Expression 5, The Change Agent — mastered two worlds, amateur and pro. Soul Urge 1, The Leader — deepest desire is to stand alone at the top.',
    signatures: [
      {
        name: 'The Trilogy',
        description: 'Three rolling German suplexes in a row, one after another, without letting go.',
        slot: 'Back grapple heavy',
        slotId: 'grapple_back_heavy',
      },
      {
        name: 'The Gold Medal Moonsault',
        description: 'A moonsault off the top rope, landed clean — the gold medalist showing off.',
        slot: 'Top-rope dive (vs grounded opponent)',
        slotId: 'dive_top_grounded',
      },
      {
        name: 'The Spangled Suplex',
        description: 'An overhead belly-to-belly throw — picks the opponent up and hurls them over.',
        slot: 'Front grapple heavy',
        slotId: 'grapple_front_heavy',
      },
    ],
    finishers: [
      {
        name: 'The Star-Spangled Slam',
        description: 'The Olympic Slam — a full-lift slam that ends arguments.',
        slot: 'Front grapple heavy (finisher)',
        slotId: 'grapple_front_heavy',
      },
      {
        name: 'The Liberty Lock',
        description: 'An ankle lock, grapevined tight, held until the tap or the snap. Targets the leg.',
        slot: 'Ground submission (leg)',
        slotId: 'hold_limb_leg',
      },
    ],
    catchphrase: "Gold doesn't lie.",
    otrPersona: {
      name: 'The Youth Coach',
      description:
        "Outside the ring he coaches kids' wrestling and never brags once — the arrogance only exists between the ropes.",
      fit: 'Contrasting',
    },
    faction: 'Numbered',
    gameOnly: true,
    bouts: [
      {
        opponent: 'Kenji "The Masterpiece" Saito',
        hook: 'The Battle of the Perfect — the technical critic who grades everyone against the one man whose form cannot be graded.',
      },
      {
        opponent: 'Atlas Vance',
        hook: 'Strong base against Olympic base — the immovable object meets the irresistible technician.',
      },
      {
        opponent: 'Marquis/Bannon',
        hook: "The technician's trial — the match that exposes whether your technique is real or just numbers.",
      },
      {
        opponent: 'Cold Frost',
        hook: 'The warm-up — the objective technician against the perfect one.',
      },
    ],
    godWithin: {
      act: 'Act 2',
      roleType: 'Gatekeeper / technical trial boss',
      description:
        'The gatekeeper of the Act 2 technical trial — and the proof the engine reads real life. His numbers are real: a real birth date, a real name, a real gold medal. He tests Marquis\'s technique, not his heart: beat him clean with pure wrestling (Purity path) or break him down by any means (Corruption path).',
    },
    modelPath: 'assets/models/PERK_SPANGLED_rigged.glb',
    dropinPath: 'assets/models/dropins/PERK_SPANGLED.glb',
    sourceModel: 'models/wwf-no-mercy/kurt_angle/kurt_angle_1.glb',
    aiDna: {
      aggression: 0.65,
      defense: 0.75,
      range: 0.4,
      grapple: 0.95,
      risk: 0.35,
      patience: 0.85,
      showmanship: 0.7,
    },
    traits: [
      'aggression:0.65',
      'defense:0.75',
      'range:0.40',
      'grapple:0.95',
      'risk:0.35',
      'patience:0.85',
      'showmanship:0.70',
    ],
  },
  {
    id: 'stone_core',
    name: 'Stone Core',
    moniker: 'The Rebel',
    style: 'Anti-Authority Brawler / Striker / Hardcore',
    archetype: 'The Rebel / Stone Cold Archetype',
    numerology: { lifePath: 5, expression: 7, soulUrge: 1 },
    numerologyMeaning:
      'Life Path 5, The Freedom Seeker — change, freedom, refusing to be fenced in. Expression 7, The Seeker — the mind behind the brawler, reads the room and the crowd better than anyone. Soul Urge 1, The Leader — deepest desire is to be THE guy, alone at the top.',
    signatures: [
      {
        name: 'The Rebellion Press',
        description: 'A Lou Thesz press — leaps onto the opponent and rains down punches from the mount.',
        slot: 'Running strike',
        slotId: 'run_strike',
      },
      {
        name: 'The Mudhole Stomp',
        description: 'Corner stomping — traps the opponent in the corner and stomps them, then walks it dry.',
        slot: 'Corner strikes',
        slotId: 'corner_strike',
      },
      {
        name: 'The Defiant Elbow',
        description: 'An elbow drop onto a downed opponent, after a taunt aimed at the owner\'s box.',
        slot: 'Ground strike (face-up)',
        slotId: 'ground_up_strike',
      },
    ],
    finishers: [
      {
        name: 'The Core Stunner',
        description: 'The Stunner — a jawbreaker that drops anyone, boss or wrestler.',
        slot: 'Front grapple (finisher)',
        slotId: 'grapple_front_heavy',
      },
      {
        name: 'The Shutdown',
        description: 'A cobra clutch sleeper, applied when the front office\'s man won\'t stay down.',
        slot: 'Standing submission (rear)',
        slotId: 'hold_stand_sub_1',
      },
    ],
    catchphrase: "And that's the core of it — 'cause Stone Core said so.",
    otrPersona: {
      name: 'The Quiet Mechanic',
      description:
        'Outside the ring he fixes trucks in a one-bay garage, barely talks, drinks coffee, and charges people fairly — the loudest rebel in the building is the quietest man outside it.',
      fit: 'Contrasting',
    },
    faction: 'Numbered',
    gameOnly: true,
    bouts: [
      {
        opponent: 'Triple X',
        hook: "The corporate Cerebral Assassin, the system's brain, against the man who hates the system.",
      },
      {
        opponent: 'Cain Elias',
        hook: "The Executioner, Kennedy's weapon, against the rebel the weapon was built to break.",
      },
      {
        opponent: '"Big Dawg" Titus',
        hook: "The Corporate Guard, the system's muscle, in a straight fight.",
      },
      {
        opponent: 'Edwin J. Kennedy',
        hook: 'The dream bout — the boss himself, corporate finisher against the Stunner.',
      },
      {
        opponent: 'The Yorkshire Grit',
        hook: 'A respect match between the two men who distrust all structure, fought on principle, not hate.',
      },
    ],
    godWithin: {
      act: 'Mid-mode (Act 2/3 turning point)',
      roleType: 'Turning-point boss / recruitable ally',
      description:
        'The mid-mode turning point — and the living proof that the engine\'s freedom number is real. He IS Life Path 5: a real man who was fired, counted out, came back and took over. A boss fight that becomes a recruitment — beat him and he doesn\'t join you, he walks beside you, because nobody recruits Stone Core. He guards the "break the system" path.',
    },
    modelPath: 'assets/models/STONE_CORE_rigged.glb',
    dropinPath: 'assets/models/dropins/STONE_CORE.glb',
    sourceModel: 'models/wwf-no-mercy/steve_austin/steve_austin_1.glb',
    aiDna: {
      aggression: 0.95,
      defense: 0.6,
      range: 0.55,
      grapple: 0.6,
      risk: 0.7,
      patience: 0.3,
      showmanship: 0.85,
    },
    traits: [
      'aggression:0.95',
      'defense:0.60',
      'range:0.55',
      'grapple:0.60',
      'risk:0.70',
      'patience:0.30',
      'showmanship:0.85',
    ],
  },
  {
    id: 'o_godd_damme',
    name: 'O. Godd Damme',
    moniker: 'The Whole Show',
    style: 'High-Flyer / Daredevil / Showmanship',
    archetype: 'The Whole Show / RVD Archetype',
    numerology: { lifePath: 2, expression: 7, soulUrge: 9 },
    numerologyMeaning:
      'Life Path 2, The Peacemaker — harmony, patience, the diplomat, the guy everyone gets along with. Expression 7, The Seeker — the thinker who sees moves nobody else sees. Soul Urge 9, The Old Soul — freedom and the big picture, letting go of the small stuff.',
    signatures: [
      {
        name: 'The Rolling Thunder',
        description: 'A somersault senton — runs across the ring, flips, and lands on the opponent.',
        slot: 'Running strike',
        slotId: 'run_strike',
      },
      {
        name: 'The Damme Kick',
        description: 'A spinning heel kick out of nowhere.',
        slot: 'Standing heavy strike',
        slotId: 'stand_heavy_neutral',
      },
      {
        name: 'The Split-Leg Moonsault',
        description: 'A split-legged moonsault from the top rope.',
        slot: 'Top-rope dive (vs grounded opponent)',
        slotId: 'dive_top_grounded',
      },
    ],
    finishers: [
      {
        name: 'The Five-Star Damme',
        description: 'The Five-Star Frog Splash — the highest, longest, most beautiful frog splash in the game.',
        slot: 'Top-rope dive (vs grounded opponent, finisher)',
        slotId: 'dive_top_grounded',
      },
      {
        name: 'The Damme-nator',
        description: 'A chair-assisted dropkick — the hardcore variant for when the laid-back act runs out. Needs a chair in hand.',
        slot: 'Running strike (finisher, needs a chair)',
        slotId: 'run_strike',
      },
    ],
    catchphrase: 'GODD DAMME!',
    otrPersona: {
      name: 'The Mellow Gardener',
      description:
        'Outside the ring he grows his own food, meditates, and is never in a hurry about anything — he is exactly the same man in and out of the ring; there is no act.',
      fit: 'Aligned',
    },
    faction: 'Numbered',
    gameOnly: true,
    bouts: [
      {
        opponent: 'Rey "La Pluma" Fuego',
        hook: 'The air war — lucha high-flyer against the daredevil.',
      },
      {
        opponent: 'Hikaru "The Storm" Arashi',
        hook: 'Speed against flight — the fastest man in JPCW against the highest.',
      },
      {
        opponent: 'Jett Gnarly',
        hook: 'The daredevil duel — who flies higher and who lands harder.',
      },
      {
        opponent: 'Captain Unity',
        hook: "The Battle of the Frog Splash — Unity's Maple Leaf Missile against Damme's Five-Star Damme, the corporate face's finisher against the real thing.",
      },
    ],
    godWithin: {
      act: 'Roaming (all acts)',
      roleType: 'Roaming encounter / side-bout giver',
      description:
        "The roaming encounter — the one the engine can't schedule. He appears where he isn't supposed to be, offers side bouts the mode never scheduled, and drifts on. His Life Path 2 makes him the mode's peacemaker — the only boss who doesn't want the fight — and his Soul Urge 9 makes him the old soul who shows Marquis what freedom actually looks like. He teaches the aerial/momentum side of the physics engine, and his matches carry a \"catch him\" hook, because the man who won't land is the hardest man to hold.",
    },
    modelPath: 'assets/models/O_GODD_DAMME_rigged.glb',
    dropinPath: 'assets/models/dropins/O_GODD_DAMME.glb',
    sourceModel: 'models/wwf-no-mercy/rob_van_dam/rob_van_dam_1.glb',
    aiDna: {
      aggression: 0.55,
      defense: 0.5,
      range: 0.75,
      grapple: 0.4,
      risk: 0.95,
      patience: 0.7,
      showmanship: 0.95,
    },
    traits: [
      'aggression:0.55',
      'defense:0.50',
      'range:0.75',
      'grapple:0.40',
      'risk:0.95',
      'patience:0.70',
      'showmanship:0.95',
    ],
  },
  {
    id: 'wildebeest',
    name: 'Wildebeest',
    moniker: 'The Stampede',
    style: 'Powerhouse / Impact / Charge',
    archetype: 'The Stampede / Rhino Archetype',
    numerology: { lifePath: 3, expression: 22, soulUrge: 7 },
    numerologyMeaning:
      'Life Path 3, The Performer — the same Life Path as Marquis/Bannon himself, which makes their meeting a mirror match. Expression 22, The Master Builder — the master number of building big things that last. Soul Urge 7, The Seeker — the quiet thinker underneath the charge.',
    signatures: [
      {
        name: 'The Trample',
        description: 'A corner avalanche splash — charges into the corner and crushes the opponent with his full weight.',
        slot: 'Running attack into the corner',
        slotId: 'corner_running',
      },
      {
        name: 'The Horn Charge',
        description: 'A running shoulder tackle that can drive the opponent clean through the ropes.',
        slot: 'Running strike',
        slotId: 'run_strike',
      },
      {
        name: 'The Spinebuster',
        description: 'A released spinebuster — no cover after, he wants the damage, not the pin.',
        slot: 'Front grapple heavy',
        slotId: 'grapple_front_heavy',
      },
    ],
    finishers: [
      {
        name: 'The Stampede',
        description: 'The running spear — the Gore-style charge that ends matches and sometimes careers.',
        slot: 'Running strike (finisher)',
        slotId: 'run_strike',
      },
      {
        name: 'The Tusk Driver',
        description: 'A sit-out powerbomb — held high, dropped hard.',
        slot: 'Powerbomb carry slam (finisher)',
        slotId: 'carry_slam',
      },
    ],
    catchphrase: 'STAMPEDE!',
    otrPersona: {
      name: 'The Sanctuary Volunteer',
      description:
        'Outside the ring he works at an animal sanctuary, speaks softly, and nurses injured animals back to health — the gentlest hands outside the ring belong to the hardest hitter inside it.',
      fit: 'Contrasting',
    },
    faction: 'Numbered',
    gameOnly: true,
    bouts: [
      {
        opponent: 'El Toro de Oro',
        hook: 'The beast war — the Golden Bull against the Wildebeest, spear against spear, horn against horn.',
      },
      {
        opponent: 'Ryuji "The Dragon" Tatsu',
        hook: 'The Physical Wall against the charge — the one man who might not move.',
      },
      {
        opponent: '"Big Dawg" Titus',
        hook: 'Powerhouse against powerhouse — the Corporate Guard against the wild.',
      },
      {
        opponent: 'Vain Abel',
        hook: 'The monster bout — the Demon Brother against the beast.',
      },
      {
        opponent: 'Gorgon',
        hook: 'The monster clash — two mountains deciding which one falls.',
      },
    ],
    godWithin: {
      act: 'Act 2/3',
      roleType: 'Wall boss / survival bout',
      description:
        'The force of nature — and the mirror. The Act 2/3 wall: a "survive the stampede" bout where the objective is to last, not to win by pin. Life Path 3, the same as Marquis — the beast and the hero walk the same path, and the difference is what each of them did with it. Beating him — or surviving him — proves Marquis can stand in front of a force the real world already proved unstoppable.',
    },
    modelPath: 'assets/models/WILDEBEEST_rigged.glb',
    dropinPath: 'assets/models/dropins/WILDEBEEST.glb',
    sourceModel: 'models/wwf-no-mercy/rhino/rhyno_1.glb',
    aiDna: {
      aggression: 0.95,
      defense: 0.7,
      range: 0.35,
      grapple: 0.75,
      risk: 0.6,
      patience: 0.25,
      showmanship: 0.4,
    },
    traits: [
      'aggression:0.95',
      'defense:0.70',
      'range:0.35',
      'grapple:0.75',
      'risk:0.60',
      'patience:0.25',
      'showmanship:0.40',
    ],
  },
];

// Quick lookup by id (same ids as src/data/roster.json).
export function getNumberedCharacter(id: string): NumberedCharacter | undefined {
  return NUMBERED_ROSTER.find((c) => c.id === id);
}
