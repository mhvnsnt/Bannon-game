extends RefCounted
# M-Endorphin physics modules (be1f1f4 src/modules/BANNON_MENDO_*.js)
# ported to GDScript for the Godot playable match (integrate lane A,
# 2026-12-20). Formulas/thresholds copied from the JS modules, not
# reinvented: SURFACES mu/restitution are labelled ESTIMATES (no 2K26
# friction table held), created branches labelled CREATED, source core
# intact to contact, kip-up resilient/no-sell ONLY never automatic,
# yaw earned from asymmetry/impulse never random, tired branch plays
# WITHOUT pin unless a proven tired-pin branch exists (census 0).

const G := 9.81
const SURFACES := {
	"mat": {"mu_s": 0.70, "mu_k": 0.55, "e": 0.10,
		"label": "RING MAT (canvas over padding)",
		"impact": "canvas thump + fabric rustle",
		"provenance": "ESTIMATE"},
	"apron": {"mu_s": 0.62, "mu_k": 0.48, "e": 0.14,
		"label": "APRON (canvas over wood)",
		"impact": "hollow wood-backed thud", "provenance": "ESTIMATE"},
	"floor": {"mu_s": 0.75, "mu_k": 0.60, "e": 0.16,
		"label": "RINGSIDE FLOOR", "impact": "hard floor slap",
		"provenance": "ESTIMATE"},
	"concrete": {"mu_s": 0.80, "mu_k": 0.65, "e": 0.20,
		"label": "CONCRETE", "impact": "concrete slap + grit scrape",
		"provenance": "ESTIMATE"},
	"post": {"mu_s": 0.40, "mu_k": 0.30, "e": 0.35,
		"label": "RING POST (steel, vertical)",
		"impact": "metal clang/ring", "provenance": "ESTIMATE"},
	"ropes": {"mu_s": 0.50, "mu_k": 0.40, "e": 0.55,
		"label": "ROPES (elastic)", "impact": "rope twang + rebound",
		"provenance": "ESTIMATE"},
	"table": {"mu_s": 0.50, "mu_k": 0.38, "e": 0.28,
		"label": "ANNOUNCE TABLE (wood)",
		"impact": "hollow wood knock / break crack",
		"provenance": "ESTIMATE"},
	"steps": {"mu_s": 0.55, "mu_k": 0.45, "e": 0.30,
		"label": "STEEL STEPS", "impact": "steel steps clank",
		"provenance": "ESTIMATE"},
}
const BRANCHES := {
	"source_sell": ["SOURCE SELL", "SOURCE"],
	"flat_sprawl": ["FLAT SPRAWL", "CREATED"],
	"roll_through": ["ROLL-THROUGH", "CREATED"],
	"bounce_sit_up": ["BOUNCE-SIT-UP", "CREATED"],
	"ragdoll_loose": ["RAGDOLL LOOSE", "CREATED"],
	"side_sprawl": ["SIDE SPRAWL CLUTCH", "CREATED"],
	"seated_clutch": ["SEATED CLUTCH", "CREATED"],
	"prone_crawl": ["PRONE CRAWL TO ROPES", "CREATED"],
	"roll_to_apron": ["ROLL TO APRON", "CREATED"],
	"kip_up": ["KIP-UP GET-UP", "CREATED"],
}
const REASONS := {
	"source_sell": "near-neutral: move own source sell (source first)",
	"flat_sprawl": "wrecked + low restitution: stays flat",
	"roll_through": "horizontal momentum + fresh tone",
	"bounce_sit_up": "hard flat mat hit: restitution to seated",
	"ragdoll_loose": "no tone + shoulder-first torque",
	"side_sprawl": "asymmetric landing + damage: side clutch",
	"seated_clutch": "damage high, tone left: seated clutch",
	"prone_crawl": "near ropes + wrecked: crawl",
	"roll_to_apron": "near ropes + momentum: roll to apron",
	"kip_up": "RESILIENT NO-SELL explicit trigger only",
}
const WINDOWS := {"approach": [0.0, 0.35], "entry": [0.35, 0.55],
	"lift": [0.55, 0.75], "committed": [0.75, 1.0]}

# --- BANNON_MENDO_SURFACES.js ---
static func slide_distance(v: float, surface: String) -> float:
	return v * v / (2.0 * float(SURFACES[surface]["mu_k"]) * G)

static func bounce_velocity(v_down: float, surface: String) -> float:
	return absf(v_down) * float(SURFACES[surface]["e"])

static func zone_at(x: float, z: float, y: float,
		ring_half := 2.496, apron := 0.65) -> String:
	# ring_half here is the measured rope half (main.gd ROPE_HALF);
	# JS default 3.05 is the full mat half incl. under-rope margin.
	var ax := absf(x)
	var az := absf(z)
	var m := maxf(ax, az)
	if y > 0.25 and m > ring_half and m < ring_half + 0.25:
		return "ropes"
	if ax > ring_half - 0.18 and az > ring_half - 0.18 \
			and m < ring_half + 0.3:
		return "post"
	if m <= ring_half:
		return "mat"
	if m <= ring_half + apron:
		return "apron"
	return "floor"

static func impact_trigger(surface: String, j_n: float) -> Dictionary:
	var s: Dictionary = SURFACES[surface]
	return {"surface": surface, "sound": s["impact"],
		"j_n": snappedf(j_n, 0.1),
		"intensity_rtpc": snappedf(minf(1.0, j_n / 900.0), 0.001),
		"trigger": "j_n>=120 Ns contact threshold" if j_n >= 120.0
			else "below threshold: no impact voice",
		"provenance": "SYNTHESIS trigger, no Wwise/FMOD bank held"}

# --- BANNON_MENDO_TIRED.js ---
static func tired_select(state: Dictionary, entry: Dictionary) -> Dictionary:
	var stamina := float(state.get("stamina", 0.6))
	var damage := float(state.get("damage", 0.3))
	var prior := float(state.get("prior_big_moves", 0))
	var score := (1.0 - stamina) * 0.65 + damage * 0.35 + 0.06 * prior
	var tired := score >= 0.55
	var has_source := entry.has("tired_frames") \
		or bool(entry.get("has_tired_branch", false))
	var tired_pin := bool(entry.get("tired_pin_proven", false))
	return {"variant": "TIRED" if tired else "FRESH",
		"tired_score": snappedf(score, 0.001),
		"branch_source": ("SOURCE tired branch" if has_source
			else "CREATED tired sell (labelled)") if tired
			else "SOURCE fresh branch",
		"pin_available": tired_pin if tired else true,
		"pin_rule": ("tired-pin branch proven: pin allowed" if tired_pin
			else "tired WITHOUT pin (no proven tired-pin branch; census 0 proven)")
			if tired else "fresh: pin per move rules",
		"attacker_get_up_s": snappedf(3.5 + 4.0 * (1.0 - stamina)
			+ 2.0 * damage, 0.1) if tired else 1.2,
		"defender_down_s": snappedf(6.0 + 6.0 * damage, 0.1) if tired else 4.5,
		"provenance": "trigger OURS, no retail stamina values held"}

# --- BANNON_MENDO_REVERSALS.js ---
static func window_at(phase: float) -> String:
	for k in WINDOWS:
		var w: Array = WINDOWS[k]
		if phase >= float(w[0]) and phase < float(w[1]):
			return k
	return "committed"

static func reversal_attempt(state: Dictionary) -> Dictionary:
	var phase := float(state.get("phase", 0.0))
	var win := window_at(phase)
	var base := float({"approach": 0.55, "entry": 0.45,
		"lift": 0.30, "committed": 0.0}[win])
	var p := base * (0.6 + 0.8 * float(state.get("defender_stamina", 0.6))) \
		* (1.0 - 0.6 * float(state.get("defender_damage", 0.0))) \
		* float(state.get("timing_quality", 1.0))
	p = clampf(p, 0.0, 0.9)
	var has_draw := state.has("draw")
	var success := win != "committed" and has_draw \
		and float(state["draw"]) < p
	return {"window": win, "phase": phase,
		"probability": snappedf(p, 0.001), "success": success,
		"roles": {"deliverer": "defender", "receiver": "attacker"}
			if success else {"deliverer": "attacker", "receiver": "defender"},
		"role_rule": "roles derived from outcome, not recorded a/d labels",
		"blend": {"type": "crossfade+rigid-align", "crossfade_s": 0.12,
			"poses_edited": false} if success else {},
		"provenance": "window/probability OURS; reversal clips source-exact"}

# --- BANNON_MENDO_VARIANTS.js ---
static func _rng(seed_value: int) -> float:
	# JS rng(seed) first draw (xorshift32), seed only breaks near-ties.
	var x := (seed_value * 2654435761) & 0xffffffff
	if x == 0:
		x = 1
	x ^= (x << 13) & 0xffffffff
	x &= 0xffffffff
	x ^= x >> 17
	x ^= (x << 5) & 0xffffffff
	x &= 0xffffffff
	return float(x) / 4294967296.0

static func velocity_variant(v_approach: float, v_source: float) -> Dictionary:
	var r := clampf(v_approach / maxf(0.1, v_source), 0.7, 1.45)
	return {"time_scale": snappedf(r, 0.001),
		"impulse_scale": snappedf(r * r, 0.001),
		"label": "FAST/HARD delivery" if r > 1.08 else
			("SLOW/WEAK delivery" if r < 0.92 else "SOURCE delivery"),
		"provenance": "CREATED scaling on source clip"}

static func _scores(s: Dictionary) -> Dictionary:
	var rest := float({"mat": 0.42, "apron": 0.30, "floor": 0.18,
		"steps": 0.12, "table": 0.08, "barricade": 0.15}.get(
		String(s["surface"]), 0.3))
	var stamina := float(s["stamina"])
	var damage := float(s["damage"])
	var fresh := stamina * (1.0 - damage)
	var wrecked := (1.0 - stamina) * 0.6 + damage * 0.7 \
		+ 0.08 * float(s["prior_big_moves"])
	var near := maxf(0.0, 1.0 - float(s["dist_to_ropes_m"]) / 1.6)
	var repeat_p := minf(0.5, 0.18 * float(s["same_move_repeats"]))
	var extreme := absf(stamina - 0.55) + absf(damage - 0.35) + repeat_p
	var sc := {}
	sc["source_sell"] = 2.2 - 2.4 * extreme \
		+ 0.10 * float(s["source_def_down_branches"])
	sc["flat_sprawl"] = 0.4 + 1.5 * wrecked - 1.2 * fresh + 0.3 * (1.0 - rest)
	sc["roll_through"] = -0.6 + 0.85 * float(s["v_horiz"]) + 1.6 * fresh \
		+ 0.7 * maxf(0.0, float(s["momentum"])) - 1.4 * wrecked
	sc["bounce_sit_up"] = -1.6 + 0.42 * float(s["v_down"]) + 2.2 * rest \
		+ 0.7 * fresh + 0.03 * float(s["impact_angle_deg"]) - 1.6 * damage
	sc["ragdoll_loose"] = -0.8 + 2.6 * wrecked + 1.8 * float(s["asym"]) \
		+ 0.25 * float(s["v_down"]) - 2.0 * fresh
	sc["side_sprawl"] = 0.1 + 1.6 * float(s["asym"]) + 1.1 * damage \
		+ 0.5 * (1.0 - stamina)
	sc["seated_clutch"] = -0.2 + 1.2 * damage + 0.8 * stamina \
		+ 0.25 * float(s["v_down"]) - 0.8 * float(s["asym"])
	sc["prone_crawl"] = -1.1 + 3.6 * near + 1.2 * wrecked + 0.6 * damage
	sc["roll_to_apron"] = -1.6 + 2.8 * near + 0.9 * float(s["v_horiz"]) \
		+ (0.8 if bool(s["near_apron"]) else 0.0)
	if float(s["dist_to_ropes_m"]) > 1.6:
		sc["prone_crawl"] = -99.0
		sc["roll_to_apron"] = -99.0
	if stamina > 0.28:
		sc["ragdoll_loose"] = -99.0
	if float(s["v_horiz"]) < 0.9:
		sc["roll_through"] = -99.0
	if float(s["v_horiz"]) < 0.8:
		sc["roll_to_apron"] = -99.0
	if float(s["asym"]) < 0.3 and stamina > 0.2:
		sc["ragdoll_loose"] = -99.0
	if rest < 0.25 or float(s["v_down"]) < 3.2:
		sc["bounce_sit_up"] = -99.0
	var poor := 1.0 + 0.35 * maxf(0.0, 5.0 - float(s["source_def_down_branches"]))
	var boost := 1.0 + (poor - 1.0) * minf(1.0, extreme * 1.7)
	for k in sc:
		if BRANCHES[k][1] == "CREATED" and float(sc[k]) > -90.0:
			sc[k] = float(sc[k]) * boost
	return sc

static func _get_up(s: Dictionary, branch: String) -> float:
	var base := float({"kip_up": 0.0, "roll_through": 1.2,
		"bounce_sit_up": 2.5, "seated_clutch": 4.0, "side_sprawl": 5.0,
		"flat_sprawl": 6.0, "source_sell": 4.5, "prone_crawl": 5.5,
		"roll_to_apron": 4.0, "ragdoll_loose": 8.0}[branch])
	var scale := 0.55 + 1.5 * float(s["damage"]) \
		+ 0.9 * (1.0 - float(s["stamina"])) \
		+ 0.12 * float(s["prior_big_moves"])
	if float(s["secs_since_knockdown"]) < 6.0:
		scale *= 1.25
	return minf(12.0, snappedf(base * scale, 0.1))

static func branch_select(state: Dictionary, seed_value := 0) -> Dictionary:
	var s := {"stamina": 0.6, "damage": 0.3, "v_down": 4.0,
		"v_horiz": 0.5, "impact_angle_deg": 10.0, "asym": 0.2,
		"surface": "mat", "dist_to_ropes_m": 2.5, "near_apron": false,
		"momentum": 0.0, "prior_big_moves": 0, "same_move_repeats": 0,
		"secs_since_knockdown": 30.0, "source_def_down_branches": 1,
		"resilient_flag": false, "resilience": 0.0,
		"no_sell_input": false, "comeback_state": false,
		"resilient_trait": false}
	for k in state:
		s[k] = state[k]
	# Kip-up: resilient/no-sell explicit trigger only, never in the
	# automatic pool below (gate cb2389d).
	if bool(s["resilient_flag"]) and (bool(s["no_sell_input"])
			or bool(s["comeback_state"]) or bool(s["resilient_trait"])) \
			and String(s["surface"]) == "mat" \
			and float(s["stamina"]) >= 0.45 and float(s["damage"]) <= 0.55:
		var p := clampf(0.15 + 0.55 * float(s["resilience"])
			+ (0.2 if bool(s["comeback_state"]) else 0.0)
			+ (0.15 if bool(s["no_sell_input"]) else 0.0)
			+ (0.1 if bool(s["resilient_trait"]) else 0.0)
			- 0.45 * float(s["damage"]), 0.05, 0.95)
		if _rng(seed_value * 7919 + 104729) < p:
			return {"branch": "kip_up", "label": BRANCHES["kip_up"][0],
				"origin": "CREATED", "branch_class": "RESILIENT_NO_SELL",
				"reason": REASONS["kip_up"], "get_up_s": 0.0,
				"yaw_deg_earned": 0.0, "slide_m": 0.0}
	var sc := _scores(s)
	var top := -1e9
	for k in sc:
		top = maxf(top, float(sc[k]))
	var contenders: Array = []
	for k in sc:
		if float(sc[k]) >= top - 0.35:
			contenders.append(k)
	var weights: Array = []
	var total_w := 0.0
	for k in contenders:
		var w := exp(float(sc[k]) - top)
		weights.append(w)
		total_w += w
	var draw := _rng(seed_value + 1) * total_w
	var branch: String = contenders[-1]
	for i in contenders.size():
		draw -= float(weights[i])
		if draw <= 0.0:
			branch = contenders[i]
			break
	var yaw := 38.0 * float(s["asym"]) * (1.0 - float(s["stamina"])) \
		if branch in ["ragdoll_loose", "side_sprawl"] else 0.0
	var surf := String(s["surface"])
	var slide := slide_distance(maxf(0.0, float(s["v_horiz"]) - 0.4),
		"floor" if surf == "barricade" else surf)
	var rounded := {}
	for k in sc:
		rounded[k] = snappedf(float(sc[k]), 0.001)
	return {"branch": branch, "label": BRANCHES[branch][0],
		"origin": BRANCHES[branch][1],
		"branch_class": "AUTOMATIC_KNOCKDOWN",
		"reason": REASONS[branch], "get_up_s": _get_up(s, branch),
		"contenders": contenders, "scores": rounded,
		"yaw_deg_earned": snappedf(yaw, 0.1),
		"slide_m": snappedf(slide, 0.001),
		"velocity": velocity_variant(float(s["v_horiz"]) + 2.0, 2.5)}

static func self_test() -> Dictionary:
	var checks := []
	var fresh := branch_select({"stamina": 0.9, "damage": 0.05,
		"v_horiz": 0.3, "v_down": 4.0, "asym": 0.1}, 1)
	var wrecked := branch_select({"stamina": 0.08, "damage": 0.9,
		"v_horiz": 0.3, "v_down": 5.0, "asym": 0.85,
		"prior_big_moves": 3}, 1)
	checks.append(["fresh vs wrecked same move land different",
		fresh["branch"] != wrecked["branch"]])
	checks.append(["near-neutral lands source sell (source first)",
		branch_select({"stamina": 0.55, "damage": 0.35, "v_horiz": 0.3,
			"v_down": 4.0, "asym": 0.1}, 1)["branch"] == "source_sell"])
	checks.append(["kip never automatic",
		branch_select({"stamina": 0.95, "damage": 0.0}, 7)["branch"] != "kip_up"])
	checks.append(["velocity scales impulse",
		float(velocity_variant(4.0, 2.5)["impulse_scale"])
		> float(velocity_variant(1.5, 2.5)["impulse_scale"])])
	checks.append(["mat slide > concrete slide at same v",
		slide_distance(2.0, "mat") > slide_distance(2.0, "concrete")])
	checks.append(["zoning mat/apron/floor",
		zone_at(0, 0, 0) == "mat" and zone_at(2.9, 0, 0) == "apron"
		and zone_at(6, 0, 0) == "floor"])
	checks.append(["committed cannot reverse",
		not bool(reversal_attempt({"phase": 0.9, "draw": 0.0})["success"])])
	checks.append(["tired without pin, fresh pin legal",
		not bool(tired_select({"stamina": 0.1, "damage": 0.85,
			"prior_big_moves": 3}, {})["pin_available"])
		and bool(tired_select({"stamina": 0.95, "damage": 0.05},
			{})["pin_available"])])
	var pass_all := true
	for c in checks:
		pass_all = pass_all and bool(c[1])
	return {"pass": pass_all, "checks": checks,
		"fresh_branch": fresh["branch"], "wrecked_branch": wrecked["branch"],
		"source": "be1f1f4 src/modules/BANNON_MENDO_*.js port"}
