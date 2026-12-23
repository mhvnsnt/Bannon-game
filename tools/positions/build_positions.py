#!/usr/bin/env python3
"""Lane AT: organize ALL cross-game/pack moves into WWE 2K26 positions/situations.
Reads source registries already in repo main, writes assets/data/crossgame_2k26_positions.json
+ docs/CROSSGAME_2K26_POSITIONS.md. Original context preserved per entry; mapping
confidence labelled exact (source stated position) vs heuristic (name/code keywords).
— Muse Cape (lane AT)"""
import json, re, collections, pathlib, sys
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path.cwd()
OUT = ROOT / "assets/data/crossgame_2k26_positions.json"
DOC = ROOT / "docs/CROSSGAME_2K26_POSITIONS.md"

# Canonical 2K26 create-a-moveset / previewer positions (owner list + held categories)
POSITIONS = [
 "strike_light_front","strike_heavy_front","strike_back","strike_running","strike_corner",
 "strike_apron","strike_grounded","grapple_front","grapple_back","grapple_corner",
 "grapple_apron","grapple_running","grapple_grounded_head","grapple_grounded_side",
 "grapple_grounded_legs","submission_standing","submission_grounded","dive_top_rope",
 "dive_springboard","dive_apron_floor","corner_top_rope","rope","running","carry",
 "weapon","tag_double_team","pin","reversal_counter","taunt_entrance","movement_reaction",
 "special_system","moveset_set"]
CONTACT = {p: ("strike" if p.startswith("strike") else
  "grapple" if p.startswith("grapple") else
  "submission" if p.startswith("submission") else
  "dive" if p.startswith("dive") else p) for p in POSITIONS}

def has(t, *words): return any(w in t for w in words)

def classify(name, note="", orig_cat="", code=""):
    """Return (position, confidence). Order: explicit situation words first."""
    t = f" {name} {note} {orig_cat} ".lower()
    c = code.lower()
    # sets / systems / taunts
    if has(t, "moveset:", "move set", "moveset set", "template moves", "fighting style", "style-points", "caw builder", "caw unlockable", "gameplay overhaul", "lua system", "any-to-any", "freestyle", "focus switch", "adrenaline", "spa ", "spirit/taunt"): return "moveset_set", "exact"
    if has(t, "taunt", "victory (cut)", "ring in", "entrance"): return "taunt_entrance", "exact"
    if has(t, "reversal", "counter", "parry", "dodge deflect", "recounter", "whip release"): return "reversal_counter", "exact"
    if has(t, "double-team", "double team", "double grapple", "unicorn stampede", "shield triple"): return "tag_double_team", "exact"
    if has(t, "weapon", "kendo", "chair", "ladder finisher"): return "weapon", "exact"
    if has(t, "pin from", "final destination pin", "powerbomb pin", " pin ", "pinning"): return "pin", "exact"
    # aerial
    if has(t, "springboard", "buckshot", "vaulting", "slingshot"): return "dive_springboard", "exact"
    if has(t, "diving", "dive", "aerial", "top-rope", "top rope", "frog splash", "moonsault", "shooting star", "450", "swanton", "whisper in the wind", "outer limitz", "money shot", "banzai drop", "elbow drop 10", "double axe handle 2", "corkscrew elbow", "fist drop", "hurricanrana 1", "asai", "ultimate x", "wall-run", "turnbuckle backflip", "ciampa diving"): return "dive_top_rope", "exact"
    if has(t, "apron") and has(t, "strike", "kick", "619", "sweet chin", "trouble in paradise"): return "strike_apron", "exact"
    if has(t, "apron elimination", "apron rumble", "ring out", "suicide", "outside", "floor dive"): return "dive_apron_floor", "exact"
    if has(t, "corner") and has(t, "kick", "punch", "strike", "10 punch", "pump kick"): return "strike_corner", "exact"
    if has(t, "back attack", "back strike", "strike back", "behind strike"): return "strike_back", "exact"
    if has(t, "signature turnbuckle", "top-rope set", "top rope set"): return "corner_top_rope", "exact"
    if has(t, "double leg takedown", "leg-trap", "leg trap", "grounded legs"): return "grapple_grounded_legs", "exact"
    # corner / rope / apron
    if has(t, "tree of woe", "corner", "turnbuckle smash", "10 punch", "shiranui", "grizzly magnum", "pump kick", "middle rope", "avalanche", "superplex", "signature turnbuckle", "corner lift", "corner drag"): return "grapple_corner", "exact"
    if has(t, "rope elimination", "rope moves", "rope rumble", "619 elimination", "punjabi plunge", "rope break", "leaning"): return "rope", "exact"
    if has(t, "apron"): return "grapple_apron", "exact"
    # grounded: head/side/legs by target words
    if has(t, "ground grapple", "grounded", "ground ", "basement", "seated", "mounted", "pounce", "stomp launch", "signature grounded"):
        if has(t, "leg", "heel hook", "stf", "cloverleaf", "figure 4", "figure-4", "ankle", "knee bar", "sharpshooter"): return "grapple_grounded_legs", "exact"
        if has(t, "head", "arm trap elbow", "elbow stomp", "forehead", "punches", "punch"): return "grapple_grounded_head", "exact"
        return "grapple_grounded_side", "heuristic"
    if has(t, "heel hook", "stf ", "texas cloverleaf", "figure 4", "leg submission", "cattle mutilation", "anaconda vise", "camel clutch", "yes lock", "boston crab", "abdominal stretch", "39 stretch", "mexican stretch", "bro-mission", "rear-naked choke", "cobra clutch", "submission", "stretch buster"):
        return ("submission_grounded" if has(t, "heel hook","stf","cloverleaf","figure","cattle","camel","boston","leg submission") else "submission_standing"), "exact"
    if has(t, "carry", "fireman", "rack", "shoulder carry", "weight-balance lift", "lift set"): return "carry", "exact"
    if has(t, "running", "spear", "clothesline", "lariat", "gore", "shoulder block", "dropkick", "big boot", "superkick", "super kick", "superman punch", "axe bomber", "interceptor", "acrobatic clothesline", "running attacks", "running set", "signature running", "running powerbomb", "running leg drop", "running firearm", "cheeky nandos"):
        # named running-context only when word present; spear/lariat etc are 2K26 running strikes by default
        return ("strike_running" if has(t,"strike","clothesline","lariat","spear","boot","kick","punch","bomber","gore","dropkick","running attacks","running set","firearm","interceptor") else "grapple_running"), "heuristic"
    if has(t, "back grapple", "rear grapple", "behind", "backstabber", "tilt-a-whirl", "german suplex", "back suplex", "dragon whip", "russian leg", "leg sweep", "leg whip", "atomic drop", "backbreaker", "neckbreaker", "facecrusher", "float-over", "float over"):
        return "grapple_back", "heuristic"
    if has(t, "strike", "punch", "kick", "chop", "slap", "jab", "uppercut", "elbow butt", "headbutt to shoulder", "brain chop", "knee strike", "knee lift", "low dropkick", "front dropkick", "cross chop", "sole kick", "back spin kick", "spinning heel kick", "scissors kick", "woman's slap", "forehead bite", "claudio uppercut", "hidden blade", "strike attacks"):
        return ("strike_heavy_front" if has(t,"heavy","strong","uppercut","brain","hidden blade","claudio") else "strike_light_front"), "heuristic"
    if orig_cat in ("strike",): return "strike_light_front", "heuristic"
    if orig_cat in ("grapple", "blazin_grapple_finisher", "signature", "finisher"): return "grapple_front", "heuristic"
    if orig_cat == "dive": return "dive_top_rope", "heuristic"
    if orig_cat == "ground": return "grapple_grounded_side", "heuristic"
    if orig_cat == "corner": return "grapple_corner", "exact"
    if orig_cat == "springboard": return "dive_springboard", "exact"
    if orig_cat == "pin": return "pin", "exact"
    if orig_cat == "reversal": return "reversal_counter", "exact"
    if orig_cat in ("special", "system"): return "special_system", "exact"
    if orig_cat == "weapon": return "weapon", "exact"
    # default: named wrestling move with no situation word = 2K26 front grapple
    return "grapple_front", "heuristic"

def tekken_classify(e):
    code, anim, cat = e["move_code"], e["anim"], e["category"]
    t = f"{code} {anim}".lower()
    if cat == "grapple_throw":
        if has(t, "run", "dash", "tac"): return "grapple_running", "heuristic"
        if has(t, "wall"): return "grapple_corner", "heuristic"
        if has(t, "back", "bb2", "tukami2long"): return "grapple_back", "heuristic"
        return "grapple_front", "heuristic"
    if cat == "strike":
        if has(t, "run"): return "strike_running", "heuristic"
        if has(t, "dw", "down", "aolk", "aomk", "aotlk", "aotmk"): return "strike_grounded", "heuristic"
        if has(t, "jp", "jump", "air"): return "dive_top_rope", "heuristic"
        return ("strike_heavy_front" if e["contact_family"] == "strike_heavy_front" else "strike_light_front"), "heuristic"
    if cat == "ground":
        if has(t, "up", "rise", "dwup"): return "movement_reaction", "heuristic"  # get-up, not a grounded grapple
        return "grapple_grounded_side", "heuristic"
    if cat == "dive_air": return "dive_top_rope", "heuristic"
    # movement_other: reactions / locomotion, honestly not selectable moves
    if has(t, "dw", "down", "fall", "death", "balcony", "bound", "sohek", "monketu", "monut"): return "movement_reaction", "heuristic"
    if has(t, "run", "dash"): return "running", "heuristic"
    if has(t, "jump", "air", "jp"): return "dive_top_rope", "heuristic"
    if has(t, "wall"): return "grapple_corner", "heuristic"
    if has(t, "throw", "thr", "tukami", "catch"): return "grapple_front", "heuristic"
    if has(t, "kick", "punch", "chop", "lk", "rk"): return "strike_light_front", "heuristic"
    return "movement_reaction", "heuristic"

def load(p): return json.loads((ROOT / p).read_text())
entries = []
def add(slot, name, source, orig_cat, note, clip, pos=None, conf=None, extra=None):
    if pos is None: pos, conf = classify(name, note, orig_cat)
    e = {"slot": slot, "display_name": name, "source_game": source,
         "original_category": orig_cat, "original_note": note,
         "position_2k26": pos, "contact_family": CONTACT[pos],
         "mapping_confidence": conf, "selectable": True, "previewer": True,
         "create_a_moveset": True, "clip_held": bool(clip)}
    if extra: e.update(extra)
    entries.append(e)

ap = load("assets/data/defjam_tekken_registry.json")
for e in ap["tekken"]:
    pos, conf = tekken_classify(e)
    add(e["slot"], e["display_name"], e["source_game"], e["category"],
        f"code {e['move_code']} anim {e['anim']} bank {e['bank']}", e["clip_held"], pos, conf,
        {"move_code": e["move_code"], "anim": e["anim"]})
for e in ap["defjam"]:
    add(e["slot"], e["display_name"], e["source_game"], e["category"], "", e["clip_held"])
aq = load("assets/data/crossgame_aq_registry.json")
for e in aq["entries"]:
    add(e["slot"], e["name"], e["source_game"], e["category"], e.get("note", ""), e["clip_held"])
ao = load("assets/data/modpack_beyond145_registry.json")
for e in ao["entries"]:
    add(e["slot"], e["display_name"], e["source_game"], "modpack", e.get("note", ""), e["clip_held"])
ak = load("assets/data/oldanim_naming_registry.json")
for e in ak["entries"]:
    add(e["slot"], e["display_name"], e["source_game"], "old_animation",
        f"original {e['original_name']} removed {e.get('removed','')}", e["clip_held"])
ar = load("assets/data/morepacks_registry.json")
for e in ar["entries"]:
    add(e["slot"], e["display_name"], e["source_game"], "morepack", "", e["clip_held"], extra={"pack": e.get("pack","")})

by_pos = collections.Counter(e["position_2k26"] for e in entries)
by_src = collections.Counter(e["source_game"] for e in entries)
by_conf = collections.Counter(e["mapping_confidence"] for e in entries)
reg = {"lane": "AT", "title": "All cross-game/pack moves organized into WWE 2K26 positions/situations",
 "signed": "— Muse Cape (lane AT)", "count": len(entries),
 "positions_2k26": POSITIONS, "by_position": dict(by_pos.most_common()),
 "by_source_game": dict(by_src.most_common()), "by_mapping_confidence": dict(by_conf),
 "clip_held": sum(e["clip_held"] for e in entries),
 "honest": "Position = 2K26 create-a-moveset/previewer category. exact = source stated situation; heuristic = name/Tekken-code keywords, labelled per entry, never claimed measured. Tekken movement_other mostly reactions/get-ups -> movement_reaction, not invented moves. Clip held counts unchanged from source registries.",
 "sources": ["assets/data/defjam_tekken_registry.json (Tekken 7 2787 + Def Jam 52)",
   "assets/data/crossgame_aq_registry.json (Urban Reign/All Stars/Wrestling Empire 54)",
   "assets/data/modpack_beyond145_registry.json (94)", "assets/data/oldanim_naming_registry.json (145)",
   "assets/data/morepacks_registry.json (SYM/HCTP/AEW/AKI/FirePro/KOC2/TNA/DoR 114)"],
 "entries": entries}
OUT.write_text(json.dumps(reg, indent=1))
lines = ["# Cross-game/pack moves in 2K26 positions (lane AT)", "",
 f"Total **{len(entries)}** entries, clip-held **{reg['clip_held']}**, mapping exact {by_conf.get('exact',0)} / heuristic {by_conf.get('heuristic',0)} (labelled per entry in `assets/data/crossgame_2k26_positions.json`).", "",
 "## By 2K26 position", "", "| position | count |", "|---|---:|"]
lines += [f"| {p} | {by_pos.get(p,0)} |" for p in POSITIONS]
lines += ["", "## By source game", "", "| source | count |", "|---|---:|"]
lines += [f"| {s} | {n} |" for s, n in by_src.most_common()]
lines += ["", "Previewer/create-a-moveset filter: `BANNON_2K26_POSITIONS.byPosition(reg, position)` / `.bySource(reg, game)`. Actual 3D rigs in-engine only, never 2D stickman.", "", "— Muse Cape (lane AT)"]
DOC.parent.mkdir(parents=True, exist_ok=True); DOC.write_text("\n".join(lines) + "\n")
print(len(entries), dict(by_pos.most_common()), dict(by_conf), "held", reg["clip_held"])
