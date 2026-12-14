/* ============================================================================
   BANNON_TEAMS — teams + factions system (WWE 2K26-style)
   ----------------------------------------------------------------------------
   What this brick does
   --------------------
   * Book teams/factions as first-class entities (26 teams from the Off the
     Top Rope books; data embedded below — generated from
     assets/data/bannon_teams.json, which is the canonical record).
   * The four Book-3 factions (The Alliance, Corporate Structure,
     Agents of Chaos & Temptation, Independent Variables) take their
     membership LIVE from the engine's per-character faction field
     (CHAR_META + _addChar), with the engine's split spellings normalized
     ('Alliance'/'The Alliance', 'Independent Variable'(s),
     'Agents of Chaos'/'Agents of Temptation' -> one faction each).
   * The 2K26 40-team table loads OPPORTUNISTICALLY from the hidden wire-up
     lane's data file (assets/data/wwe2k26-teams.json + the charId map at
     assets/data/wwe2k26-charid-map.json). If those files are not there yet,
     book teams still work fully; 2K26 teams simply do not appear.
   * Roster menu: a SINGLES | TEAMS toggle above the select grid. Teams view
     shows team cards; a team card opens the detail (members, flags,
     pick-as-team).
   * Match setup: PICK TEAM fills the match slots with the team's members
     (p1, p2, then p3/p4 for multi-man) by driving the select screen's own
     plate + card clicks — the same path a player's taps take. HONEST SCOPE:
     true 2v2 tag rules (tags, double-teams) are engine work owned by the
     working-game program; this fills the slots through the existing
     multi-man machinery.
   * Universe mode: a TEAMS tab in the Universe panel with a team editor
     (add/remove members, create custom teams, reset to book defaults).
     Edits persist in localStorage (bannon_teams_overrides_v1) on the device.
   * Entrances: BANNON_TEAMS.entranceGroup(names) groups entrants by team
     for the entrance system, and playTeamEntrance(names) plays the members'
     entrances in sequence through the existing BANNON_ENTRANCE.play().
     The entrance system itself (one-at-a-time walks, team walks) is owned
     by the working-game program; this brick supplies the grouping + helper.

   How it hooks in (no engine edits beyond the <script> tag)
   ---------------------------------------------------------
   The select screen (renderRoster/assign/sel) lives inside an IIFE and is
   NOT on window, so this brick drives it through the DOM only: roster cards
   carry data-porname="KEY" and plates #csPlateP1/#csPlateP2 (+ #csPlate_p3 /
   #csPlate_p4 for multi-man) switch the active side. .click() on a hidden
   element still fires its handler, so team picks work while the Teams view
   hides the singles grid. The Universe panel's tab buttons are static HTML
   with per-button listeners, so this brick injects its own TEAMS button with
   its own listener and renders into #uniBody directly.

   Everything is defensive: every init step is guarded + try/catch, so a
   missing element or a failed fetch degrades to "no teams UI" instead of
   breaking the page. The public API is on window.BANNON_TEAMS immediately;
   the DOM hooks install once the engine (ROSTER_ALL) is up.
   ========================================================================== */
(function () {
  'use strict';

  /* ---- embedded data (generated from assets/data/bannon_teams.json) ---- */
  var BOOK_TEAMS = [{"aliases": ["Anti-Hero Alliance", "Forces of Freedom"], "book": "Book 3", "id": "THE_ALLIANCE", "leader": "BANNON", "members": ["BANNON", "QUEEN_TYNESHIA", "ATLAS_VANCE", "CAIN_ELIAS", "STICK_UP", "FINXSSE", "AGENT_CANUCK", "CELTIC_FURY", "CHIEF_RED_CLOUD", "EL_TORO_DE_ORO", "LADY_RHIANNON", "LION_OF_PUNJAB", "REY_FUEGO", "SOLARIS_JUSTICE", "GENERAL_VANCE"], "members_derived_live": true, "name": "The Alliance", "notes": "Book core six: Bannon, Tyneshia, Atlas Vance, Cain Elias, Stick-Up, Finxsse. The engine's later-book Alliance members are kept (Agent Canuck, Celtic Fury, Chief Red Cloud, El Toro de Oro, Lady Rhiannon, Lion of Punjab, Rey Fuego, Solaris Justice, General Vance). Bannon's engine faction string says 'Independent Variable' (his archetype) \u2014 team membership is the book fact; he is the free agent who leads the Alliance. Cain Elias is faction-fluid (engine says Corporate Structure).", "source": "Book 3 line 29; Book 6 (Bannon leads the Resistance wing)", "type": "faction"}, {"aliases": ["Tyranny of LP 33/6"], "book": "Book 3", "id": "CORPORATE_STRUCTURE", "leader": "EDWIN_KENNEDY", "members": [], "members_derived_live": true, "members_snapshot": ["ASS_MAN_BILLY", "ASTRID", "AUDITOR_PRIME", "AUDITOR_SECOND", "BRUTUS", "CAIN_ELIAS", "CAPTAIN_UNITY", "CASSIAN_THORNE", "CHAINMAIL", "CHIP", "CODY_CALLAHAN", "COLD_FROST", "DICE", "DRAKE_VANE", "EDWIN_KENNEDY", "FINANCE_DEMON", "FINN_MAC", "GHOST_OF_LAHORE", "GRIXF", "HEATH_BROKER", "HIKARU_ARASHI", "JOHN_FORD", "KENJI_SAITO", "KIKO_TANAKA", "KRAY_Z", "KRUSHA_P", "MACHINE_TIGER", "MASATO_IIDA", "MELISSA_KENNEDY", "RONALD_SLUMP", "RONALD_SLUMP_JR", "RYUJI_TATSU", "SHAOLIN_SHADOW", "STAN_COMBS", "THE_DOGG", "THE_REPETITION", "THE_THINKER", "TITAN", "TRIPLE_XXX", "VAIN_ABEL", "X_KID", "ZENITH"], "name": "Corporate Structure", "notes": "Membership is the engine's per-character faction field, read live. Snapshot is the record as of 2026-11-22 (42). Heath / Captain Unity / Great White North are faction-fluid per the books (Corporate vs Independent Variable) \u2014 writer to decide; the engine currently has Heath + Captain Unity here and Great White North as Free Agent.", "source": "Book 3; 00 doc (led by Kennedy & Combs)", "type": "faction"}, {"aliases": ["Agents of Chaos", "Agents of Temptation"], "book": "Book 3", "id": "AGENTS_OF_CHAOS_TEMPTATION", "leader": null, "members": [], "members_derived_live": true, "members_snapshot": ["BUFFALO_BILL", "CAIN_ELIAS", "CIPHER", "CLUB_GOD", "CRUX", "ECHO", "GRAVE", "HOLLOW", "IRON_TUSK", "JAGER", "JETT_GNARLY", "KAGE", "LUNA_GNARLY", "MAIME", "MOKK_GNARLY", "MORTUS", "MR_ZERO_POINT", "ONYX", "PRINCE", "RAZOR_GNARLY", "SLIME", "SLIME_AND_PRINCE", "SOMBRA_NEGRA", "STATIC", "TARZANIAN_DEVIL", "THE_BAD_GAL", "THE_COVEN_OF_GNARLY", "THE_CUBIST", "THE_ONYX_STABLE", "TIGHTROPE", "VIPER", "ZEPHYR"], "name": "Agents of Chaos & Temptation", "notes": "Book name is one faction; the engine carries 'Agents of Chaos' and 'Agents of Temptation' as two strings \u2014 the brick normalizes both to this name. Snapshot as of 2026-11-22 (32, incl. the CHAR_META pseudo-character entries THE_COVEN_OF_GNARLY / THE_ONYX_STABLE / SLIME_AND_PRINCE, which have no movesets and are not pickable).", "source": "Book 3 (one faction; the engine splits it into two strings, normalized here)", "type": "faction"}, {"aliases": [], "book": "Book 3", "id": "INDEPENDENT_VARIABLES", "leader": null, "members": [], "members_derived_live": true, "members_snapshot": ["AARON_REINER", "AIR_JORDAN", "BANNON", "BIG_CASH", "GOLEM", "HAMMER", "HARDCORE_HARRY", "JUDAS_MESSIAH", "KARMA", "KOBRA", "LOCOMOTIVE", "LUCHADOR_RELAMPAGO", "LUCHADOR_TRUENO", "MASTER_SENSEI", "MDICKIE", "PABLO", "PRETTY_FLACKO", "RED_CLOUD", "RONIN", "SPIKE", "STICK_UP", "TANK_SHACKLE", "THE_BASH_BROTHERS", "THE_BOULDER", "THE_LUCHADOR_TWINS", "THE_MATADOR", "THE_NWC", "THE_PHOENIX", "THE_SAINT", "THE_SHACKLES", "THE_STRAIGHT_SHOOTERS", "THE_VANDAL", "TOXIN", "VATO", "WRECK_PATTERSON"], "name": "Independent Variables", "notes": "Book name is plural; the engine also uses the singular 'Independent Variable' for the original cast \u2014 normalized here. Snapshot as of 2026-11-22 (35, incl. the CHAR_META pseudo-character entries THE_BASH_BROTHERS / THE_LUCHADOR_TWINS / THE_NWC / THE_SHACKLES / THE_STRAIGHT_SHOOTERS, which have no movesets and are not pickable).", "source": "Book 3 (the free agents / independents)", "type": "faction"}, {"aliases": [], "book": "Book 6", "id": "THE_OUTSIDERS", "leader": null, "members": ["RAZOR", "VATO"], "name": "The Outsiders", "notes": "The book name IS 'The Outsiders' \u2014 no rename needed. Razor is the Edge-based Brood/Gothic Vampire archetype; Vato is Scott Hall. The 2K26 40-team table has no Outsiders team, so there is no 2K26 name to reconcile.", "source": "Book 6 line 100 (tag team at the Temple)", "type": "tag"}, {"aliases": ["D-Generation X"], "book": "Book 6", "flags": ["X_PAC has no engine key yet \u2014 no X-Pac/Syxx character exists in the game; the Kid's slot shows as 'not yet in game' until one is built or assigned."], "id": "D_GENERATION_SEX", "leader": "HALL_NIGHTER", "members": ["HALL_NIGHTER", "THE_DOGG", "CHYNA", "X_PAC"], "name": "D-Generation Sex", "notes": "RENAMED from D-Generation X to the book name. Led by The Showstopper (Hall Nighter \u2014 Shawn Michaels/Triple H hybrid; book_persons notes 2 Book 6 passages read like a separate hybrid, flagged). Members: The Outlaw (Road Dogg type = The Dogg), The Enforcer (Chyna type = Chyna, her own character), The Kid (X-Pac type). The 2K26 table's D-GENERATION X / D-GENERATION X (CLASSIC) teams keep their 2K26 names in the hidden lane's source data; the brick shows them with the book-name subtitle.", "source": "Book 6 line 63 (DX's book name); based at the Viper Room in LA; later declared 'terrorists' by the Slump administration", "type": "stable"}, {"aliases": [], "book": "Book 6", "flags": ["The Tycoon: Book 6 lists him as 'The Tycoon (Secretary of Defense)' \u2014 identified here as the Secretary of Defense per that parenthetical (Hawk, Bradshaw archetype). Whether The Tycoon is the Secretary or Ronald Slump himself is unresolved in the text \u2014 Mars to confirm."], "id": "THE_CABINET", "leader": "SECRETARY_OF_DEFENSE", "members": ["SECRETARY_OF_DEFENSE", "TRIPLE_XXX", "MACHINE_TIGER"], "name": "The Cabinet", "notes": "Slump is the authority above the Cabinet, not a member. Triple X is Lars Van Horn (Triple H). Machine Tiger is the third enforcer.", "source": "Book 6 line 97 (Slump's enforcers)", "type": "faction"}, {"aliases": [], "book": "Book 4", "id": "THE_DYNASTY", "leader": "KRAY_Z", "members": ["KRAY_Z", "RONYE", "STAN_COMBS", "EDWIN_KENNEDY", "KRUSHA_P"], "name": "The Dynasty", "notes": "Kray-Z, Ronye, Stan 'Honey' Combs, Edwin John Kennedy; enforcer Krusha P (Chris Bey IS Krusha P, Mars 2026-11-22 ~20:45).", "source": "Book 4 line 50", "type": "faction"}, {"aliases": [], "book": "Book 4", "flags": ["JEAN (The Radiant Child / Basquiat), VINCENT (The Starry Knight / Van Gogh) and SURREALIST (The Surrealist / Dali) have no engine keys yet \u2014 only Pablo resolves today."], "id": "THE_MASTERPIECE", "leader": "PABLO", "members": ["PABLO", "JEAN", "VINCENT", "SURREALIST"], "name": "The Masterpiece", "notes": "The Minotaur (Pablo), The Radiant Child (Jean/Basquiat), The Starry Knight (Vincent/Van Gogh), The Surrealist (Dali). A legacy CHAR_META pseudo-character entry named THE_MASTERPIECE exists in the engine (no moveset, not pickable) \u2014 this team entity supersedes it for display.", "source": "Book 4 line 51", "type": "faction"}, {"aliases": [], "book": "Book 4", "flags": ["SILAS (Captain Silas 'The System') has no engine key yet."], "id": "THE_DYNASTY_AUTHORITY", "leader": "SILAS", "members": ["SILAS", "BIG_DAWG_TITUS", "GREAT_WHITE_NORTH", "FINN_MAC", "KIKO_TANAKA", "ASTRID"], "name": "The Dynasty Authority", "notes": "Captain Silas 'The System', Big Dawg Titus, Great White North, Finn Mac, Kiko Tanaka, Astrid 'The Ice Maiden'.", "source": "Book 4 line 54 (police faction)", "type": "faction"}, {"aliases": [], "book": "Book 4", "id": "THE_BASH_BROTHERS", "leader": null, "members": ["SPIKE", "HAMMER"], "name": "The Bash Brothers", "notes": "Spike and Hammer. A legacy CHAR_META pseudo-character entry named THE_BASH_BROTHERS exists in the engine (no moveset, not pickable) \u2014 this team entity supersedes it for display.", "source": "Book 4 line 44 (unfactioned biker brawlers)", "type": "tag"}, {"aliases": ["Core Unlocked"], "book": "Book 5 / Book 6", "id": "THE_RESISTANCE", "leader": "MAIME", "members": ["MAIME", "QUEEN_TYNESHIA", "MASATO_IIDA", "JAGER", "IRON_TUSK", "JOHN_FORD", "BANNON"], "name": "The Resistance", "notes": "Maime leads; Karma/Tyneshia, Masato Iida (The Shogun), Jager; Iron Tusk (Subterranean League) allied. Book 6: Bannon leads; John Ford joins.", "source": "Book 5 line 5; Book 6 (Bannon leads; John Ford joins)", "type": "faction"}, {"aliases": [], "book": "Book 5", "id": "THE_ADMINISTRATION", "leader": "RONALD_SLUMP", "members": ["RONALD_SLUMP", "EDWIN_KENNEDY", "SAM_KENNEDY", "MELISSA_KENNEDY", "RONALD_SLUMP_JR", "TRIPLE_XXX"], "name": "The Administration", "notes": "Slump, Kennedy, Sam (Shane McMahon), Melissa (Stephanie/Chyna blend), Donny Jr. (Ric Flair), son-in-law Triple X.", "source": "Book 5 end", "type": "faction"}, {"aliases": ["The Authority"], "book": "Book 5", "flags": ["Only Kennedy is named as a Directorate member in the books \u2014 the rest of its roster is unspecified."], "id": "THE_IRON_DIRECTORATE", "leader": "EDWIN_KENNEDY", "members": ["EDWIN_KENNEDY"], "name": "The Iron Directorate", "notes": "Kennedy's territory faction; later called The Authority, then folds into The Administration.", "source": "Book 5 line 48 (Territories / Warlord Era; later 'The Authority', then folds into The Administration)", "type": "faction"}, {"aliases": [], "book": "Book 5", "flags": ["JEAN has no engine key yet \u2014 only Pablo resolves today."], "id": "THE_GALLERY", "leader": "JEAN", "members": ["JEAN", "PABLO"], "name": "The Gallery", "notes": "Jean/Pablo territory. The Slaughterhouse cult later becomes The Gallery.", "source": "Book 5 line 48 (Territories / Warlord Era; Jean/Pablo)", "type": "faction"}, {"aliases": [], "book": "Book 5", "flags": ["Only Jager is named as a Noise member in the books."], "id": "THE_NOISE", "leader": "JAGER", "members": ["JAGER"], "name": "The Noise", "notes": "Jager's territory faction.", "source": "Book 5 line 48 (Territories / Warlord Era; Jager)", "type": "territory"}, {"aliases": [], "book": "Book 5", "flags": ["Only Jack Slade is named as a Pit member in the books."], "id": "THE_PIT", "leader": "JACK_SLADE", "members": ["JACK_SLADE"], "name": "The Pit", "notes": "Jack Slade's territory faction.", "source": "Book 5 line 48 (Territories / Warlord Era; Jack Slade)", "type": "territory"}, {"aliases": [], "book": "Book 5", "id": "THE_TEMPLE", "leader": "MASATO_IIDA", "members": ["MASATO_IIDA", "RYUJI_TATSU"], "name": "The Temple", "notes": "Iida/Tatsu territory. The Outsiders wrestle as a tag team at the Temple (Book 6).", "source": "Book 5 line 48 (Territories / Warlord Era; Iida/Tatsu)", "type": "faction"}, {"aliases": [], "book": "Book 5", "flags": ["The League's army members are unnamed in the books \u2014 only Iron Tusk is named."], "id": "THE_SUBTERRANEAN_LEAGUE", "leader": "IRON_TUSK", "members": ["IRON_TUSK"], "name": "The Subterranean League", "notes": "Iron Tusk's army of rejected/outcast wrestlers; allied with the Resistance.", "source": "Book 5 (Iron Tusk's army of rejected/outcast wrestlers)", "type": "faction"}, {"aliases": ["The Algorithm"], "book": "Book 6", "flags": ["MR_ZERO_POINT (in the engine, Agents of Chaos) may be related to the Algorithm unit \u2014 unresolved; not listed as a member until confirmed."], "id": "THE_NEW_BREED", "leader": "GENERAL_VANCE", "members": ["GENERAL_VANCE", "THE_ALGORITHM"], "name": "The New Breed", "notes": "General Vance's synthetic wrestlers. Only one unit deployed so far (The Algorithm \u2014 Logan Paul/Austin Theory archetype); the broader army is unspent.", "source": "Book 6 line 135 (General Vance's synthetic wrestlers; only ONE unit deployed)", "type": "faction"}, {"aliases": [], "book": "Book 6", "flags": ["EL_JEFE and THE_SACRIFICE have no engine keys yet. The Sacrifice is a PERSON (Matanza archetype, El Jefe's monster), not a faction."], "id": "THE_TEMPLE_FACTION", "leader": "EL_JEFE", "members": ["EL_JEFE", "THE_SACRIFICE", "THE_MATADOR", "THE_PHOENIX"], "name": "The Temple Faction", "notes": "Planned faction, not yet on-page in the books: El Jefe, The Sacrifice, The Matador (Pentagon Jr.), The Phoenix.", "source": "Book 6 line 81 (PLANNED, not on-page)", "status": "planned", "type": "faction"}, {"aliases": [], "book": "Book 4", "id": "THE_GAMER_REGIME", "leader": "TRAP_SHINOBI", "members": ["TRAP_SHINOBI", "JAGER"], "name": "The Gamer Regime", "notes": "Shinobi & Jager's takeover regime.", "source": "Book 4 end (Shinobi & Jager's takeover regime)", "type": "faction"}, {"aliases": ["Onyx's Gang", "The Onyx Stable"], "book": "\u2014", "id": "THE_WIZARD_GANG", "leader": "ONYX", "members": ["ONYX", "HOLLOW", "STATIC", "CIPHER", "ECHO", "SOMBRA_NEGRA"], "name": "The Wizard Gang", "notes": "Onyx's gang: Hollow (Super Dragon), Static (Enzo Amore), Cypher (Lio Rush \u2014 engine key CIPHER), Echo (Shotzi), Sombra Negra (Damian Priest). Member models/attires are owned by the wizard-gang lane (~/workspace/bannon-wizard-gang/); this entry is the roster-system side. A legacy CHAR_META pseudo-character entry named THE_ONYX_STABLE exists in the engine (no moveset, not pickable).", "source": "Mars 2026-11-22 ~20:51 (Wizard gang / Onyx's gang program)", "type": "gang"}, {"aliases": [], "book": "Book 1", "flags": ["THE_GUARDIAN has no engine key \u2014 and may be conflated with Cody Callahan in the books (flagged in the book count). Mars to rule."], "id": "MARQUIS_AND_THE_GUARDIAN", "leader": null, "members": ["MARQUIS", "THE_GUARDIAN"], "name": "Marquis & The Guardian", "notes": "Marquis + The Guardian were Tag Team Champions (Book 1).", "source": "Book 1 (Tag Team Champions)", "type": "tag"}, {"aliases": [], "book": "Book 6", "flags": ["The Coven is referenced in Book 6 but NO members are named anywhere in the books \u2014 Mars to staff it. NOT the same as THE_COVEN_OF_GNARLY (a Gnarly-family entry in the engine's CHAR_META)."], "id": "THE_COVEN", "leader": null, "members": [], "name": "The Coven", "notes": "Recorded here as a known-but-unstaffed faction so it is not lost; the editor shows it as 'members unknown'.", "source": "Book 6 line 100 (referenced, not detailed)", "status": "flagged", "type": "faction"}, {"aliases": [], "book": "Book 3 / Book 5", "colors": {"primary": "#000000", "secondary": "#ffffff"}, "id": "NWC", "leader": "THE_VANDAL", "members": ["THE_VANDAL", "CASSIAN_THORNE", "HALL_NIGHTER"], "name": "NWC", "notes": "Led by The Vandal + Cassian Thorne; Combs/Kennedy imprisoned. Hall Nighter fights for the Island (engine tags him NWC). Look is BLACK-AND-WHITE nWo-style \u2014 street rap, urban, Mad Max energy but NOT apocalyptic (Mars 2026-11-22 ~21:33).", "source": "Book 3 line 31 (led by The Vandal + Cassian Thorne); Book 5 (street-level mercenary faction)", "type": "faction"}];
  var FACTION_NORM = {"Agents of Chaos": "Agents of Chaos & Temptation", "Agents of Temptation": "Agents of Chaos & Temptation", "Alliance": "The Alliance", "Free Agent": "Free Agent", "Independent Variable": "Independent Variables", "Independent Variables": "Independent Variables", "The Alliance": "The Alliance"};
  var K26_OVERRIDES = {"D-GENERATION X": "D-Generation Sex", "D-GENERATION X (CLASSIC)": "D-Generation Sex"};
  var K26_PATHS = {"data": "assets/data/wwe2k26-teams.json", "map": "assets/data/wwe2k26-charid-map.json"};

  var LS_KEY = 'bannon_teams_overrides_v1';
  var _overrides = loadOverrides();
  var _k26Teams = [];       /* [{id,name,members:[charIds],sub_teams:[...]}] */
  var _k26Map = {};         /* charId (string) -> engine key */
  var _k26Loaded = false;
  var _rosterCache = null;  /* {at, byKey, list} */
  var _teamsView = false;   /* singles vs teams on the select screen */
  var _initDone = false;

  /* ------------------------------------------------------------------ */
  /* small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function normKey(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_'); }
  function prettyKey(k) { return String(k || '').replace(/_/g, ' '); }
  function $(id) { return document.getElementById(id); }
  function log() { try { console.log.apply(console, ['[BANNON_TEAMS]'].concat([].slice.call(arguments))); } catch (e) {} }

  function loadOverrides() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(LS_KEY);
      if (!raw) return { teams: {}, custom: [] };
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return { teams: {}, custom: [] };
      o.teams = o.teams || {}; o.custom = Array.isArray(o.custom) ? o.custom : [];
      return o;
    } catch (e) { return { teams: {}, custom: [] }; }
  }
  function saveOverrides() {
    try { if (window.localStorage) window.localStorage.setItem(LS_KEY, JSON.stringify(_overrides)); } catch (e) {}
  }

  /* Roster snapshot, cached 2s (ROSTER_ALL() rebuilds a 600+ entry array). */
  function roster() {
    var now = Date.now();
    if (_rosterCache && (now - _rosterCache.at) < 2000) return _rosterCache;
    var list = [];
    try { list = (window.ROSTER_ALL ? window.ROSTER_ALL() : []) || []; } catch (e) { list = []; }
    var byKey = {};
    list.forEach(function (c) { byKey[normKey(c.name)] = c; });
    _rosterCache = { at: now, list: list, byKey: byKey };
    return _rosterCache;
  }
  function resolveMember(key) {
    var k = normKey(key);
    var c = roster().byKey[k];
    if (c) return { key: k, name: c.name, label: c.label || prettyKey(k), inGame: true, faction: c.faction || '' };
    return { key: k, name: key, label: prettyKey(k), inGame: false, faction: '' };
  }
  function normFaction(f) {
    var s = String(f || 'Free Agent').trim();
    return FACTION_NORM[s] || s;
  }

  /* ------------------------------------------------------------------ */
  /* core API: teams                                                     */
  /* ------------------------------------------------------------------ */
  function bookTeams() {
    var out = [];
    BOOK_TEAMS.forEach(function (t) {
      var ov = _overrides.teams[t.id];
      if (ov && ov.deleted) return;
      var copy = {};
      for (var k in t) copy[k] = t[k];
      copy.members = (ov && Array.isArray(ov.members)) ? ov.members.slice() : (t.members || []).slice();
      if (ov && ov.name) copy.name = ov.name;
      copy.source = 'book';
      copy.edited = !!(ov && (ov.members || ov.name));
      out.push(copy);
    });
    _overrides.custom.forEach(function (t) {
      var copy = {};
      for (var k in t) copy[k] = t[k];
      copy.source = 'custom';
      out.push(copy);
    });
    return out;
  }
  function k26Teams() {
    return _k26Teams.map(function (t) {
      var members = (t.members || []).map(function (cid) {
        var k = _k26Map[String(cid)];
        return k ? resolveMember(k) : { key: '2K26_' + cid, name: '2K26 #' + cid, label: '2K26 #' + cid, inGame: false, charId: cid };
      });
      return {
        id: 'K26_' + normKey(t.name), name: t.name, type: 'tag',
        book: 'WWE 2K26', source: '2k26',
        bookName: K26_OVERRIDES[t.name] || null,
        members: members.map(function (m) { return m.key; }),
        _resolved: members,
        subTeams: t.sub_teams || [],
        notes: t.sub_teams && t.sub_teams.length ? 'Has ' + t.sub_teams.length + ' sub-team(s).' : ''
      };
    });
  }
  function allTeams() { return bookTeams().concat(k26Teams()); }
  function getTeam(id) {
    var list = allTeams();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function membersOf(id) {
    var t = getTeam(id);
    if (!t) return [];
    if (t._resolved) return t._resolved;
    if (t.members_derived_live) {
      /* the four Book-3 factions: membership is the live faction field */
      var want = normFaction(t.name);
      return roster().list.filter(function (c) { return normFaction(c.faction) === want; })
        .map(function (c) { return resolveMember(c.name); });
    }
    return (t.members || []).map(resolveMember);
  }
  function teamsFor(name) {
    var k = normKey(name);
    return allTeams().filter(function (t) {
      if (t._resolved) return t._resolved.some(function (m) { return m.key === k; });
      if (t.members_derived_live) {
        var c = roster().byKey[k];
        return c && normFaction(c.faction) === normFaction(t.name);
      }
      return (t.members || []).some(function (m) { return normKey(m) === k; });
    });
  }
  /* Factions as first-class entities, derived live from the roster. */
  function factions() {
    var byName = {};
    roster().list.forEach(function (c) {
      var f = normFaction(c.faction);
      if (!byName[f]) byName[f] = { name: f, members: [] };
      byName[f].members.push(c.name);
    });
    return Object.keys(byName).sort().map(function (n) { return byName[n]; });
  }

  /* ------------------------------------------------------------------ */
  /* match setup: pick a team into the slots                             */
  /* ------------------------------------------------------------------ */
  function clickPlate(side) {
    var el = (side === 'p1') ? $('csPlateP1') : (side === 'p2') ? $('csPlateP2') : $('csPlate_' + side);
    if (el) { try { el.click(); } catch (e) {} return true; }
    return false;
  }
  function clickCard(key) {
    var grid = $('csRoster');
    if (!grid) return false;
    var el = grid.querySelector('[data-porname="' + key + '"]');
    if (!el) {
      /* fall back: case-insensitive scan (data-porname is the raw c.name) */
      var kids = grid.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].dataset && normKey(kids[i].dataset.porname) === normKey(key)) { el = kids[i]; break; }
      }
    }
    if (!el) return false;
    try { el.click(); } catch (e) { return false; }
    return true;
  }
  /* Fill p1, p2, then p3/p4 (if the multi-man plates exist) with the team's
     first resolved members, in order. Returns a report of what landed. */
  function pickTeam(id, side) {
    var t = getTeam(id);
    if (!t) return { ok: false, reason: 'no such team: ' + id };
    var members = membersOf(id).filter(function (m) { return m.inGame; });
    if (!members.length) return { ok: false, reason: 'no in-game members yet' };
    var slots = (side === 'p2') ? ['p2', 'p1', 'p4', 'p3'] : ['p1', 'p2', 'p3', 'p4'];
    var picked = [], skipped = [];
    var i = 0;
    function step() {
      if (i >= members.length || i >= slots.length) {
        try { if (window.BANNON_UI && BANNON_UI.showToast) BANNON_UI.showToast(t.name + ' picked (' + picked.length + ')'); } catch (e) {}
        return;
      }
      var slot = slots[i];
      var m = members[i];
      i++;
      if (!clickPlate(slot)) { skipped.push(m.key + ' (no ' + slot + ' plate)'); step(); return; }
      setTimeout(function () {
        if (clickCard(m.key)) picked.push(m.key); else skipped.push(m.key + ' (no card)');
        step();
      }, 60);
    }
    step();
    return { ok: true, team: t.name, members: members.map(function (m) { return m.key; }), note: 'picks land on a short stagger; check the plates' };
  }

  /* ------------------------------------------------------------------ */
  /* entrances: grouping for the entrance system                         */
  /* ------------------------------------------------------------------ */
  /* Group entrant names by shared team (first shared team wins); singles
     come back ungrouped. The entrance system decides how a group walks. */
  function entranceGroup(names) {
    var groups = [], singles = [], used = {};
    (names || []).forEach(function (n) {
      if (used[normKey(n)]) return;
      var ts = teamsFor(n);
      /* most specific team first: a 2-man tag team beats a 35-man faction,
         or every grouping collapses into the big factions */
      ts.sort(function (a, b) { return membersOf(a.id).length - membersOf(b.id).length; });
      var placed = false;
      for (var i = 0; i < ts.length; i++) {
        var mates = membersOf(ts[i].id).filter(function (m) { return m.inGame; }).map(function (m) { return m.key; });
        var mine = (names || []).filter(function (x) { return !used[normKey(x)] && mates.indexOf(normKey(x)) >= 0; });
        if (mine.length > 1) {
          mine.forEach(function (x) { used[normKey(x)] = true; });
          groups.push({ team: ts[i].name, teamId: ts[i].id, members: mine });
          placed = true;
          break;
        }
      }
      if (!placed) { used[normKey(n)] = true; singles.push(n); }
    });
    return { groups: groups, singles: singles };
  }
  /* Best-effort team entrance: play each member's entrance in sequence
     through the existing per-fighter entrance call. The entrance system's
     own sequencing owns the real behavior; this is the grouping helper. */
  function playTeamEntrance(names) {
    if (!window.BANNON_ENTRANCE || typeof window.BANNON_ENTRANCE.play !== 'function') {
      return { ok: false, reason: 'BANNON_ENTRANCE.play not available' };
    }
    var g = entranceGroup(names);
    var queue = [];
    g.groups.forEach(function (gr) { gr.members.forEach(function (m) { queue.push(m); }); });
    g.singles.forEach(function (s) { queue.push(s); });
    queue.forEach(function (name, i) {
      setTimeout(function () {
        try { window.BANNON_ENTRANCE.play(name); } catch (e) {}
      }, i * 1200);
    });
    return { ok: true, groups: g.groups, singles: g.singles };
  }

  /* ------------------------------------------------------------------ */
  /* 2K26 data (opportunistic — the hidden wire-up lane owns the files)  */
  /* ------------------------------------------------------------------ */
  function loadK26() {
    if (_k26Loaded || typeof fetch !== 'function') return;
    _k26Loaded = true;
    fetch(K26_PATHS.data).then(function (r) { if (!r.ok) throw new Error('no 2k26 teams file'); return r.json(); })
      .then(function (j) {
        _k26Teams = Array.isArray(j) ? j : (j.teams || []);
        return fetch(K26_PATHS.map).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
      })
      .then(function (m) {
        _k26Map = m || {};
        log('2K26 teams loaded:', _k26Teams.length);
        if (_teamsView) renderTeamCards();
      })
      .catch(function () { _k26Teams = []; /* absent is fine — book teams stand alone */ });
  }

  /* ------------------------------------------------------------------ */
  /* roster menu: SINGLES | TEAMS toggle + team cards                    */
  /* ------------------------------------------------------------------ */
  var _teamGrid = null, _toggleBar = null;
  function tintFor(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    var hues = [18, 38, 130, 200, 265, 330];
    return 'hsl(' + hues[h % hues.length] + ',55%,32%)';
  }
  function injectRosterToggle() {
    var grid = $('csRoster');
    if (!grid || _toggleBar) return;
    _toggleBar = document.createElement('div');
    _toggleBar.id = 'btToggle';
    _toggleBar.style.cssText = 'display:flex;gap:6px;justify-content:center;margin:6px 0;';
    _toggleBar.innerHTML =
      '<button data-v="singles" style="flex:1;max-width:150px;padding:7px 0;border-radius:7px;border:1px solid #ff7a1a55;background:#ff7a1a;color:#120a04;font:700 11px var(--f-ui);cursor:pointer;letter-spacing:1px">SINGLES</button>' +
      '<button data-v="teams" style="flex:1;max-width:150px;padding:7px 0;border-radius:7px;border:1px solid #ff7a1a55;background:#141a26;color:#ffd9a8;font:700 11px var(--f-ui);cursor:pointer;letter-spacing:1px">TEAMS</button>';
    grid.parentNode.insertBefore(_toggleBar, grid);
    _toggleBar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-v]') : null;
      if (!b) return;
      setTeamsView(b.getAttribute('data-v') === 'teams');
    });
    _teamGrid = document.createElement('div');
    _teamGrid.id = 'btTeamGrid';
    _teamGrid.style.cssText = 'display:none;flex-wrap:wrap;gap:8px;justify-content:center;padding:4px;overflow-y:auto;';
    grid.parentNode.insertBefore(_teamGrid, grid.nextSibling);
  }
  function setTeamsView(on) {
    _teamsView = on;
    var grid = $('csRoster');
    if (!_toggleBar || !grid || !_teamGrid) return;
    var btns = _toggleBar.querySelectorAll('button[data-v]');
    btns.forEach(function (b) {
      var active = (b.getAttribute('data-v') === 'teams') === on;
      b.style.background = active ? '#ff7a1a' : '#141a26';
      b.style.color = active ? '#120a04' : '#ffd9a8';
    });
    grid.style.display = on ? 'none' : '';
    _teamGrid.style.display = on ? 'flex' : 'none';
    if (on) renderTeamCards();
  }
  function renderTeamCards() {
    if (!_teamGrid) return;
    var teams = allTeams();
    var h = '';
    teams.forEach(function (t) {
      var ms = membersOf(t.id);
      var inGame = ms.filter(function (m) { return m.inGame; }).length;
      var col = (t.colors && t.colors.primary) || tintFor(t.id);
      h += '<div data-team="' + esc(t.id) + '" style="width:150px;border:1px solid #ff7a1a44;border-radius:9px;overflow:hidden;cursor:pointer;background:#0b0e16">' +
        '<div style="height:44px;background:linear-gradient(135deg,' + esc(col) + ',#0b0e16);display:flex;align-items:flex-end;padding:5px 7px">' +
        '<div style="font:700 12px var(--f-ui);color:#ffd9a8;line-height:1.15">' + esc(t.name) + '</div></div>' +
        '<div style="padding:6px 7px;font:600 10px var(--f-ui);color:#9fb0c3">' +
        esc((t.type || 'team').toUpperCase()) + (t.book ? ' · ' + esc(t.book) : '') + '<br>' +
        '<span style="color:' + (inGame ? '#7CFC00' : '#c0653a') + '">' + inGame + '/' + ms.length + ' in game</span>' +
        (t.bookName ? '<br><span style="color:#ffd24a">book name: ' + esc(t.bookName) + '</span>' : '') +
        (t.flags && t.flags.length ? '<br><span style="color:#ff9a3a">⚠ ' + t.flags.length + ' flag(s)</span>' : '') +
        '</div></div>';
    });
    _teamGrid.innerHTML = h || '<div style="padding:20px;color:#7d8895">no teams yet</div>';
    _teamGrid.querySelectorAll('[data-team]').forEach(function (el) {
      el.addEventListener('click', function () { showTeamDetail(el.getAttribute('data-team')); });
    });
  }
  function showTeamDetail(id) {
    var t = getTeam(id);
    if (!t || !_teamGrid) return;
    var ms = membersOf(id);
    var h = '<div style="width:100%;max-width:520px;background:#0b0e16;border:1px solid #ff7a1a66;border-radius:10px;padding:12px">' +
      '<div style="display:flex;align-items:center;gap:8px"><button data-a="back" style="background:#141a26;border:1px solid #ff7a1a55;color:#ffd9a8;border-radius:6px;padding:5px 10px;cursor:pointer;font:700 11px var(--f-ui)">← TEAMS</button>' +
      '<div style="font:700 15px var(--f-ui);color:#ffd9a8">' + esc(t.name) + '</div></div>' +
      '<div style="font:600 11px var(--f-ui);color:#9fb0c3;margin:6px 0">' + esc((t.type || 'team').toUpperCase()) +
      (t.book ? ' · ' + esc(t.book) : '') + (t.source === '2k26' ? ' · WWE 2K26' : t.source === 'custom' ? ' · CUSTOM' : ' · BOOK') +
      (t.bookName ? ' · <span style="color:#ffd24a">book name: ' + esc(t.bookName) + '</span>' : '') + '</div>' +
      (t.notes ? '<div style="font:400 11px var(--f-ui);color:#c8d2e0;line-height:1.5;margin-bottom:8px">' + esc(t.notes) + '</div>' : '') +
      (t.flags && t.flags.length ? '<div style="font:400 11px var(--f-ui);color:#ff9a3a;line-height:1.5;margin-bottom:8px">' + t.flags.map(function (f) { return '⚠ ' + esc(f); }).join('<br>') + '</div>' : '');
    if (!ms.length) {
      h += '<div style="font:400 12px var(--f-ui);color:#c0653a;padding:10px 0">No members yet — this team is recorded but unstaffed (see the flag above).</div>';
    } else {
      h += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px">';
      ms.forEach(function (m) {
        h += '<button data-member="' + esc(m.key) + '" ' + (m.inGame ? '' : 'disabled') + ' style="padding:6px 10px;border-radius:16px;border:1px solid ' + (m.inGame ? '#7CFC0055' : '#c0653a55') + ';background:' + (m.inGame ? '#14301a' : '#1a1210') + ';color:' + (m.inGame ? '#cfe8ff' : '#8a6a5a') + ';font:700 11px var(--f-ui);cursor:' + (m.inGame ? 'pointer' : 'default') + '">' +
          esc(m.label) + (m.inGame ? '' : ' (not in game)') + '</button>';
      });
      h += '</div>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button data-a="pick1" style="flex:1;padding:8px;border-radius:7px;border:none;background:#ff7a1a;color:#120a04;font:700 11px var(--f-ui);cursor:pointer">PICK AS P1 SIDE</button>' +
        '<button data-a="pick2" style="flex:1;padding:8px;border-radius:7px;border:none;background:#141a26;border:1px solid #ff7a1a55;color:#ffd9a8;font:700 11px var(--f-ui);cursor:pointer">PICK AS P2 SIDE</button></div>' +
        '<div style="font:400 10px var(--f-ui);color:#7d8895;margin-top:7px">Tap a member to assign them to the selected side (tap a fighter plate to switch sides). PICK fills the match slots with the team in order — tag rules themselves are still engine work.</div>';
    }
    h += '</div>';
    _teamGrid.innerHTML = h;
    var back = _teamGrid.querySelector('[data-a="back"]');
    if (back) back.addEventListener('click', renderTeamCards);
    var p1 = _teamGrid.querySelector('[data-a="pick1"]');
    if (p1) p1.addEventListener('click', function () { pickTeam(id, 'p1'); });
    var p2 = _teamGrid.querySelector('[data-a="pick2"]');
    if (p2) p2.addEventListener('click', function () { pickTeam(id, 'p2'); });
    _teamGrid.querySelectorAll('[data-member]').forEach(function (el) {
      el.addEventListener('click', function () { clickCard(el.getAttribute('data-member')); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Universe mode: TEAMS tab + editor (edits persist in localStorage)   */
  /* ------------------------------------------------------------------ */
  var _uniBtn = null;
  function injectUniverseTab() {
    var tabs = $('uniTabs');
    if (!tabs || _uniBtn) return;
    _uniBtn = document.createElement('button');
    _uniBtn.className = 'uni-tab';
    _uniBtn.setAttribute('data-tab', 'teams');
    _uniBtn.textContent = 'TEAMS';
    tabs.appendChild(_uniBtn);
    _uniBtn.addEventListener('click', function () {
      clearUniActive();
      _uniBtn.style.background = '#ff7a1a';
      _uniBtn.style.color = '#120a04';
      renderEditor();
    });
    /* when any other tab is clicked, clear our active style */
    tabs.querySelectorAll('.uni-tab').forEach(function (b) {
      if (b === _uniBtn) return;
      b.addEventListener('click', function () { clearUniActive(); });
    });
  }
  function clearUniActive() {
    if (_uniBtn) { _uniBtn.style.background = ''; _uniBtn.style.color = ''; }
  }
  function renderEditor() {
    var body = $('uniBody');
    if (!body) return;
    var teams = allTeams();
    var h = '<div style="font:700 13px var(--f-ui);color:#ffd9a8;margin-bottom:4px">TEAMS &amp; FACTIONS</div>' +
      '<div style="color:#9fb0c3;margin-bottom:10px">Edit any team: add or remove members, or build a custom team. Book teams reset from the books; your edits save on this device.</div>';
    teams.forEach(function (t) {
      var ms = membersOf(t.id);
      var inGame = ms.filter(function (m) { return m.inGame; }).length;
      h += '<div data-edteam="' + esc(t.id) + '" style="border:1px solid #ff7a1a33;border-radius:8px;padding:8px 10px;margin-bottom:8px;background:#0b0e16">' +
        '<div style="display:flex;align-items:center;gap:8px"><span style="font:700 12px var(--f-ui);color:#ffd9a8">' + esc(t.name) + '</span>' +
        '<span style="font:600 10px var(--f-ui);color:#9fb0c3">' + esc((t.type || 'team').toUpperCase()) + ' · ' + inGame + '/' + ms.length + ' in game' +
        (t.edited ? ' · <span style="color:#4ac8ff">EDITED</span>' : '') + '</span>' +
        '<span style="flex:1"></span>' +
        (t.source !== '2k26' ? '<button data-ed="reset" data-id="' + esc(t.id) + '" style="background:#141a26;border:1px solid #ff7a1a55;color:#ffd9a8;border-radius:6px;padding:3px 8px;cursor:pointer;font:700 10px var(--f-ui)">RESET</button>' : '') +
        (t.source === 'custom' ? '<button data-ed="del" data-id="' + esc(t.id) + '" style="background:#2a1a1a;border:1px solid #a55;color:#faa;border-radius:6px;padding:3px 8px;cursor:pointer;font:700 10px var(--f-ui)">DELETE</button>' : '') +
        '</div>';
      if (t.members_derived_live) {
        h += '<div style="font:400 11px var(--f-ui);color:#7d8895;margin-top:4px">Membership comes from the engine\'s faction field, live — edit a character\'s faction in the creator to move them.</div>';
      } else if (ms.length) {
        h += '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">';
        ms.forEach(function (m) {
          h += '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border-radius:12px;background:' + (m.inGame ? '#14301a' : '#1a1210') + ';border:1px solid ' + (m.inGame ? '#7CFC0055' : '#c0653a55') + ';font:700 10px var(--f-ui);color:' + (m.inGame ? '#cfe8ff' : '#8a6a5a') + '">' + esc(m.label) +
            (t.source !== '2k26' ? ' <button data-ed="rm" data-id="' + esc(t.id) + '" data-m="' + esc(m.key) + '" style="background:none;border:none;color:#faa;cursor:pointer;font:700 11px;padding:0 2px">✕</button>' : '') + '</span>';
        });
        h += '</div>';
      } else {
        h += '<div style="font:400 11px var(--f-ui);color:#c0653a;margin-top:4px">No members yet.</div>';
      }
      if (t.source !== '2k26' && !t.members_derived_live) {
        h += '<div style="display:flex;gap:6px;margin-top:7px"><select data-ed="addsel" data-id="' + esc(t.id) + '" style="flex:1;background:#11151d;color:#ffd9a8;border:1px solid #26303f;border-radius:6px;padding:5px;font:11px var(--f-mono)">' +
          '<option value="">+ add a member…</option>' +
          roster().list.map(function (c) { return '<option value="' + esc(normKey(c.name)) + '">' + esc(c.label || prettyKey(c.name)) + '</option>'; }).join('') +
          '</select><button data-ed="add" data-id="' + esc(t.id) + '" style="background:#ff7a1a;border:none;color:#120a04;border-radius:6px;padding:5px 10px;cursor:pointer;font:700 10px var(--f-ui)">ADD</button></div>';
      }
      if (t.flags && t.flags.length) {
        h += '<div style="font:400 10px var(--f-ui);color:#ff9a3a;margin-top:5px">' + t.flags.map(function (f) { return '⚠ ' + esc(f); }).join('<br>') + '</div>';
      }
      h += '</div>';
    });
    h += '<div style="border:1px dashed #ff7a1a55;border-radius:8px;padding:10px;margin-top:4px">' +
      '<div style="font:700 12px var(--f-ui);color:#ffd9a8;margin-bottom:6px">NEW CUSTOM TEAM</div>' +
      '<div style="display:flex;gap:6px"><input id="btNewName" placeholder="Team name" style="flex:1;background:#11151d;color:#ffd9a8;border:1px solid #26303f;border-radius:6px;padding:6px;font:11px var(--f-ui)">' +
      '<select id="btNewType" style="background:#11151d;color:#ffd9a8;border:1px solid #26303f;border-radius:6px;padding:6px;font:11px var(--f-ui)"><option value="tag">Tag team</option><option value="stable">Stable</option><option value="faction">Faction</option><option value="gang">Gang</option></select>' +
      '<button data-ed="create" style="background:#ff7a1a;border:none;color:#120a04;border-radius:6px;padding:6px 12px;cursor:pointer;font:700 11px var(--f-ui)">CREATE</button></div></div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-ed]').forEach(function (el) {
      el.addEventListener('click', function () { editorAction(el); });
    });
  }
  function editorAction(el) {
    var act = el.getAttribute('data-ed');
    var id = el.getAttribute('data-id');
    try {
      if (act === 'rm') {
        var m = el.getAttribute('data-m');
        var t = getTeam(id);
        if (!t) return;
        var members = (t.members || []).filter(function (x) { return normKey(x) !== normKey(m); });
        setTeamOverride(id, members);
      } else if (act === 'add') {
        var sel = document.querySelector('select[data-ed="addsel"][data-id="' + id + '"]');
        var val = sel && sel.value;
        if (!val) return;
        var t2 = getTeam(id);
        var members2 = (t2.members || []).slice();
        if (members2.some(function (x) { return normKey(x) === normKey(val); })) return;
        members2.push(val);
        setTeamOverride(id, members2);
      } else if (act === 'reset') {
        delete _overrides.teams[id];
        saveOverrides();
      } else if (act === 'del') {
        _overrides.custom = _overrides.custom.filter(function (x) { return x.id !== id; });
        saveOverrides();
      } else if (act === 'create') {
        var name = ($('btNewName') && $('btNewName').value || '').trim();
        if (!name) return;
        var type = ($('btNewType') && $('btNewType').value) || 'tag';
        var nid = 'CUSTOM_' + normKey(name);
        if (getTeam(nid)) return;
        _overrides.custom.push({ id: nid, name: name, type: type, book: '', members: [], notes: 'Created in Universe mode.' });
        saveOverrides();
      }
    } catch (e) { log('editor action failed:', e && e.message); }
    renderEditor();
  }
  function setTeamOverride(id, members) {
    var t = getTeam(id);
    if (!t) return;
    if (t.source === 'custom') {
      _overrides.custom.forEach(function (x) { if (x.id === id) x.members = members; });
    } else {
      _overrides.teams[id] = _overrides.teams[id] || {};
      _overrides.teams[id].members = members;
    }
    saveOverrides();
  }

  /* ------------------------------------------------------------------ */
  /* init: deferred — this script loads before the engine's inline code  */
  /* ------------------------------------------------------------------ */
  function tryInit() {
    if (_initDone) return;
    if (!window.ROSTER_ALL) return; /* engine not up yet — the poll retries */
    try { injectRosterToggle(); } catch (e) { log('roster toggle failed:', e && e.message); }
    try { injectUniverseTab(); } catch (e) { log('universe tab failed:', e && e.message); }
    try { loadK26(); } catch (e) {}
    _initDone = true;
    log('ready —', bookTeams().length, 'book/custom teams');
  }
  function init() {
    tryInit();
    if (_initDone) return;
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      tryInit();
      if (_initDone || tries > 60) clearInterval(timer); /* ~30s max */
    }, 500);
    /* the select screen + universe panel are built lazily; re-try the
       injections whenever the DOM changes under us (cheap, idempotent) */
    try {
      var obs = new MutationObserver(function () { if (window.ROSTER_ALL) { tryInit(); } });
      obs.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { try { obs.disconnect(); } catch (e) {} }, 120000);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* public API                                                          */
  /* ------------------------------------------------------------------ */
  window.BANNON_TEAMS = {
    version: 1,
    listTeams: allTeams,
    getTeam: getTeam,
    teamsFor: teamsFor,
    membersOf: membersOf,
    factions: factions,
    pickTeam: pickTeam,
    entranceGroup: entranceGroup,
    playTeamEntrance: playTeamEntrance,
    setTeamsView: setTeamsView,
    openEditor: renderEditor,
    resetOverrides: function () { _overrides = { teams: {}, custom: [] }; saveOverrides(); },
    k26Loaded: function () { return _k26Teams.length; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
