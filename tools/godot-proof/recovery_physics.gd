extends RefCounted
# Knockdown / getup / stun / stamina / limb-damage / ring-zoning
# system (owner Dec 25: opponent must not auto-get-up and float
# back into the ring). WWE 2K way, from held/public 2K26 rules:
# stun meter fills from attacks, full = stunned + cannot reverse;
# stamina drains on offence/run/reversals/carry, empty = winded
# (purple) + cannot reverse/run/carry; limb damage yellow ->
# orange -> red per body part; getup is timed by damage/stun/
# stamina/limb state with a getup meter + quick-getup spend;
# ring/apron/ringside are separate zones joined only by explicit
# step-through-ropes / climb transitions (RB + direction in 2K).
# Numeric tuning values are OURS, labelled as such; no retail
# values are held. Signed: Muse Fringe

const ROPE_HALF := 2.496
const APRON_OUT := 3.10
const FLOOR_Y := -1.067
const LIMBS := ["head", "torso", "arms", "legs"]

static func zone_at(p: Vector3) -> String:
	var m := maxf(absf(p.x), absf(p.z))
	if p.y < -0.5:
		return "ringside"
	if m <= ROPE_HALF:
		return "ring"
	if m <= APRON_OUT:
		return "apron"
	return "ringside"

static func limb_stage(v: float) -> String:
	# 2K limb damage colours: yellow -> orange -> red.
	if v >= 70.0:
		return "red"
	if v >= 40.0:
		return "orange"
	if v >= 15.0:
		return "yellow"
	return "none"

static func limb_color(v: float) -> Color:
	match limb_stage(v):
		"red":
			return Color(0.95, 0.15, 0.12)
		"orange":
			return Color(0.98, 0.55, 0.10)
		"yellow":
			return Color(0.98, 0.85, 0.20)
	return Color(0.75, 0.78, 0.82)

static func getup_duration(severity: float, stun: float,
		stamina_frac: float, hp_frac: float, worst_limb: float,
		branch_get_up_s: float) -> float:
	# Seconds down before the getup animation may start. Bigger
	# move, more stun, less stamina/HP, worse limb = longer down.
	# branch_get_up_s is the M-Endorphin ground-branch selector
	# value (4.5-12) when held, else 0.
	var d := 1.6 + severity * 0.085 + stun * 0.028 \
		+ (1.0 - clampf(stamina_frac, 0.0, 1.0)) * 2.2 \
		+ (1.0 - clampf(hp_frac, 0.0, 1.0)) * 2.6 \
		+ worst_limb * 0.012
	if branch_get_up_s > 0.0:
		d += clampf(branch_get_up_s - 4.5, 0.0, 7.5) * 0.22
	return clampf(d, 2.0, 9.5)

static func stun_duration(stun: float, stamina_frac: float,
		head_damage: float) -> float:
	return clampf(1.8 + maxf(0.0, stun - 100.0) * 0.02
		+ (1.0 - clampf(stamina_frac, 0.0, 1.0)) * 1.6
		+ head_damage * 0.012, 1.8, 6.0)

static func move_target(state: String, dmg: float) -> Dictionary:
	# Primary hurt location per wired move (damage reaction +
	# limb meter). Labelled tuning, from the move itself: punch/
	# combo/finisher land head, chokeslam/cage land torso/back,
	# grapple works arms/torso, carry slam lands torso/legs.
	match state:
		"punch", "reversal":
			return {"part": "head", "stun": 26.0 + dmg * 0.7}
		"combo":
			return {"part": "head", "stun": 30.0 + dmg * 0.7}
		"finisher":
			return {"part": "head", "stun": 55.0 + dmg * 0.8}
		"grapple", "grapple_rev":
			return {"part": "arms", "stun": 14.0 + dmg * 0.5}
		"throw":
			return {"part": "torso", "stun": 38.0 + dmg * 0.7}
		"cage_fly", "cage_press":
			return {"part": "torso", "stun": 34.0 + dmg * 0.7}
		"carry_slam":
			return {"part": "legs", "stun": 26.0 + dmg * 0.6}
	return {"part": "torso", "stun": 16.0 + dmg * 0.6}

static func stamina_cost(state: String) -> float:
	match state:
		"punch", "reversal":
			return 4.0
		"grapple", "grapple_rev", "combo":
			return 7.0
		"throw", "carry_slam":
			return 11.0
		"finisher":
			return 16.0
		"cage_press", "cage_fly":
			return 12.0
	return 5.0

static func side_dir(p: Vector3) -> Vector3:
	# Nearest ring side (dominant axis), for apron/ropes zoning.
	if absf(p.x) >= absf(p.z):
		return Vector3(signf(p.x) if p.x != 0.0 else 1.0, 0, 0)
	return Vector3(0, 0, signf(p.z) if p.z != 0.0 else 1.0)

# Exact 2K26 entry-animation clip per zone-transition kind
# (owner Dec 25). Kinds without a clip walk (ringside/hole).
const ZONE_CLIPS := {
	"climb_apron": "apron_climb",   # motion 156 candidate
	"ropes": "step_thru",           # 4821 Reach Step-Thru
	"ropes_out": "step_thru",       # 4821 reversed (ring->apron)
	"slide_in": "slide_in",         # 716 Ring-In: Sliding
	"slide_out": "slide_out",       # 717 Running Ring Out
	"corner_in": "corner_in",       # 167 Corner Out -> In
	"climb_down": "apron_down",     # motion 168 candidate
	"rope_climb": "rope_climb",     # 154 Quick Rear Rope Climb
	"roll_out": "roll_out",         # motion 692 candidate
}

static func zone_path(from_pos: Vector3, from_zone: String,
		to_zone: String, cage_hole_dir := Vector3.ZERO,
		style := "step") -> Array:
	# style: step (climb apron + step through ropes, 2K default),
	# slide (716 sliding ring-in / 717 slide out, running/hurt),
	# corner (167 corner out->in reposition).
	# Ordered waypoints [{pos, kind, speed}] joining zones the
	# 2K way: step through ropes ring<->apron (slow), climb
	# apron<->ringside (slow, height changes on the climb leg),
	# walk ringside. Cage ejection re-entry goes through the
	# broken panel hole, across the apron, then through ropes.
	# Never a straight float from outside to ring centre.
	var pts: Array = []
	if from_zone == to_zone:
		return pts
	var dir := cage_hole_dir if cage_hole_dir != Vector3.ZERO \
		else side_dir(from_pos)
	var along := from_pos.z if dir.x != 0.0 else from_pos.x
	along = clampf(along, -2.2, 2.2)
	var at := func(dist: float, y: float) -> Vector3:
		return Vector3(dir.x * dist, y, along) if dir.x != 0.0 \
			else Vector3(along, y, dir.z * dist)
	if from_zone == "outside_cage" and to_zone == "ring":
		pts.append({"pos": at.call(4.55, FLOOR_Y), "kind": "walk",
			"speed": 1.05})
		pts.append({"pos": at.call(4.074, FLOOR_Y), "kind": "hole",
			"speed": 0.55})
		pts.append({"pos": at.call(3.45, FLOOR_Y), "kind": "walk",
			"speed": 0.95})
		pts.append({"pos": at.call(2.80, 0.0), "kind": "climb_apron",
			"speed": 0.45})
		pts.append({"pos": at.call(2.15, 0.0), "kind": "ropes",
			"speed": 0.55})
		return pts
	if style == "slide" and from_zone == "ringside" \
			and to_zone == "ring":
		pts.append({"pos": at.call(3.60, FLOOR_Y), "kind": "walk",
			"speed": 1.35})
		pts.append({"pos": at.call(1.85, 0.0), "kind": "slide_in",
			"speed": 0.9})
		return pts
	if style == "slide" and from_zone == "ring" \
			and to_zone == "ringside":
		pts.append({"pos": at.call(2.30, 0.0), "kind": "walk",
			"speed": 1.35})
		pts.append({"pos": at.call(3.70, FLOOR_Y),
			"kind": "slide_out", "speed": 0.9})
		return pts
	if style == "corner" and to_zone == "ring" \
			and from_zone in ["ringside", "apron"]:
		var cdir := Vector3(signf(dir.x) if dir.x != 0.0 else 1.0,
			0, signf(along) if along != 0.0 else 1.0)
		pts.append({"pos": Vector3(cdir.x * 3.45, FLOOR_Y,
			cdir.z * 3.45), "kind": "walk", "speed": 1.05})
		pts.append({"pos": Vector3(cdir.x * 2.05, 0.0,
			cdir.z * 2.05), "kind": "corner_in", "speed": 0.6})
		return pts
	if from_zone == "ring" and to_zone == "apron":
		pts.append({"pos": at.call(2.30, 0.0), "kind": "walk",
			"speed": 1.0})
		pts.append({"pos": at.call(2.80, 0.0), "kind": "ropes_out",
			"speed": 0.55})
	elif from_zone == "apron" and to_zone == "ring":
		pts.append({"pos": at.call(2.15, 0.0), "kind": "ropes",
			"speed": 0.55})
	elif from_zone == "apron" and to_zone == "ringside":
		pts.append({"pos": at.call(3.05, 0.0), "kind": "walk",
			"speed": 0.9})
		pts.append({"pos": at.call(3.60, FLOOR_Y),
			"kind": "climb_down", "speed": 0.45})
	elif from_zone == "ringside" and to_zone == "apron":
		pts.append({"pos": at.call(3.60, FLOOR_Y), "kind": "walk",
			"speed": 1.05})
		pts.append({"pos": at.call(2.80, 0.0), "kind": "climb_apron",
			"speed": 0.45})
	elif from_zone == "ringside" and to_zone == "ring":
		pts.append({"pos": at.call(3.60, FLOOR_Y), "kind": "walk",
			"speed": 1.05})
		pts.append({"pos": at.call(2.80, 0.0), "kind": "climb_apron",
			"speed": 0.45})
		pts.append({"pos": at.call(2.15, 0.0), "kind": "ropes",
			"speed": 0.55})
	elif from_zone == "ring" and to_zone == "ringside":
		pts.append({"pos": at.call(2.30, 0.0), "kind": "walk",
			"speed": 1.0})
		pts.append({"pos": at.call(2.80, 0.0), "kind": "ropes_out",
			"speed": 0.55})
		pts.append({"pos": at.call(3.05, 0.0), "kind": "walk",
			"speed": 0.9})
		pts.append({"pos": at.call(3.60, FLOOR_Y),
			"kind": "climb_down", "speed": 0.45})
	return pts

static func self_test() -> Dictionary:
	var checks := {}
	checks["zone_ring"] = zone_at(Vector3(1, 0, 1)) == "ring"
	checks["zone_apron"] = zone_at(Vector3(2.8, 0, 0)) == "apron"
	checks["zone_ringside"] = zone_at(Vector3(4, FLOOR_Y, 0)) \
		== "ringside"
	checks["limb_stages"] = limb_stage(10) == "none" \
		and limb_stage(20) == "yellow" \
		and limb_stage(50) == "orange" \
		and limb_stage(80) == "red"
	var fresh := getup_duration(12, 20, 1.0, 1.0, 0, 0)
	var wrecked := getup_duration(30, 100, 0.1, 0.2, 80, 12)
	checks["getup_wrecked_longer"] = wrecked > fresh + 2.0
	checks["getup_bounded"] = fresh >= 2.0 and wrecked <= 9.5
	checks["stun_longer_tired"] = stun_duration(110, 0.1, 60) \
		> stun_duration(100, 1.0, 0)
	var path := zone_path(Vector3(5.65, FLOOR_Y, 0),
		"outside_cage", "ring", Vector3(1, 0, 0))
	var kinds: Array = []
	for p in path:
		kinds.append(p["kind"])
	checks["cage_reentry_path"] = kinds == ["walk", "hole", "walk",
		"climb_apron", "ropes"]
	var rp := zone_path(Vector3(3.8, FLOOR_Y, 0.5),
		"ringside", "ring")
	checks["ringside_path_via_apron_ropes"] = rp.size() == 3 \
		and rp[1]["kind"] == "climb_apron" \
		and rp[2]["kind"] == "ropes"
	var sp := zone_path(Vector3(3.8, FLOOR_Y, 0.5),
		"ringside", "ring", Vector3.ZERO, "slide")
	checks["slide_in_path"] = sp.size() == 2 \
		and sp[1]["kind"] == "slide_in"
	var cp := zone_path(Vector3(3.8, FLOOR_Y, 0.5),
		"ringside", "ring", Vector3.ZERO, "corner")
	checks["corner_in_path"] = cp.size() == 2 \
		and cp[1]["kind"] == "corner_in"
	checks["zone_clips_mapped"] = ZONE_CLIPS.size() == 9 \
		and ZONE_CLIPS["ropes"] == "step_thru" \
		and ZONE_CLIPS["slide_in"] == "slide_in"
	checks["head_moves_stun_more"] = \
		float(move_target("finisher", 30)["stun"]) \
		> float(move_target("grapple", 8)["stun"])
	var ok := true
	for k in checks:
		ok = ok and bool(checks[k])
	return {"pass": ok, "checks": checks,
		"fresh_getup_s": snappedf(fresh, 0.01),
		"wrecked_getup_s": snappedf(wrecked, 0.01)}
