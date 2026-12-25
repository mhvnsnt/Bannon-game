extends RefCounted
## BANNON steel-cage / Hell-in-a-Cell destruction physics
## (owner Dec 24: cage destruction + grappling physics the WWE 2K
## way; charge is throw strength only, not a copied charge game).
##
## Real asset: WWE 2K26 chain-link fence panel
## assets/reference/wwe2k26/glb/arena/9383_chain_link_fence.glb
## measured bounds x +-1.019 (W 2.037 m), y 0..2.794 m, materials
## cage_CAmi / CFlame_01 / cage_Truss, chain-link texture alpha
## 0..255 (alpha-scissor in scene). Four panels per side, no
## non-uniform scale: cage half-extent 4.074 m, ringside apron
## (3.10 m) inside the cage like Hell in a Cell.
##
## WWE 2K destruction model, simulation tuning (owner Dec 25
## 00:40 CST: the 8.4 m/s max-charge Hulk throw was unrealistic;
## only super-maxed strength stats throw a man like that). A panel
## is not one-hit scenery. Throw speed comes from attacker
## strength stat, attacker/defender mass, release height and
## momentum; panel damage is impact kinetic energy of the normal
## velocity component. A normal-strength press toss bends a fresh
## panel and the body stops/slides down inside; a second impact
## on the weakened panel detaches it, leaves a hole, and the body
## is ejected. Fresh-panel detach needs near-max strength
## throwing a heavy defender square-on. Over the cage top needs
## an arc that actually clears 2.794 m (exceptional strength +
## tall release); otherwise he hits the cage. Detached panels
## are ballistic
## rigid bodies that fall, bounce once and settle flat.
## Deterministic fixed-step, no engine physics bodies, so gates
## replay bit-identically at 60 Hz (same rule as ring_physics.gd).
## Tuning values are engine values, labelled as such; panel size,
## clips and placement are file-measured, never invented.
## — Muse Fringe

const PANEL_W := 2.037
const PANEL_H := 2.794
const PANELS_PER_SIDE := 4
const HALF := PANEL_W * PANELS_PER_SIDE * 0.5  # 4.074
const FLOOR_Y := -1.067  # arena floor, ring_physics.gd MAT/FLOOR
const GRAVITY := 9.81
const BODY_MASS := 95.0
# Simulation throw model (engine tuning values, labelled as
# such; stats live in match.gd FIGHTER_STATS). Horizontal release
# speed = 2.6 + 2.4*(strength/100)*sqrt(atk_mass/def_mass)
# + 0.4*momentum01. Normal strong man (str 90, 118 kg) tossing
# 102 kg: ~4.9 m/s. Super-maxed (str 99+, momentum full) heavy
# defender: ~5.4 m/s but far more impact energy. No 8.4 m/s.
# Panel damage = 0.5*def_mass*v_normal^2 / DETACH_ENERGY_J.
const DETACH_ENERGY_J := 1700.0
const DETACH_DAMAGE := 1.0

var panels: Array = []  # dicts, see _init
var events: Array = []

func _init() -> void:
	# side 0:+Z (camera) 1:-Z 2:+X 3:-X, same convention as ropes.
	for side in 4:
		for i in PANELS_PER_SIDE:
			var u := -HALF + PANEL_W * (float(i) + 0.5)
			var centre := Vector3.ZERO
			var yaw := 0.0
			match side:
				0:
					centre = Vector3(u, 0.0, HALF)
				1:
					centre = Vector3(-u, 0.0, -HALF)
					yaw = 180.0
				2:
					centre = Vector3(HALF, 0.0, -u)
					yaw = 90.0
				_:
					centre = Vector3(-HALF, 0.0, u)
					yaw = -90.0
			panels.append({
				"id": side * PANELS_PER_SIDE + i, "side": side,
				"index": i, "centre": centre, "yaw": yaw,
				"damage": 0.0, "state": "attached",
				"pos": centre, "vel": Vector3.ZERO,
				"rot": Vector3(0.0, yaw, 0.0),
				"ang_vel": Vector3.ZERO, "flex": 0.0,
				"flex_vel": 0.0, "bounces": 0})

func strength_tier(strength: float) -> int:
	# Label tier only (HUD/telemetry), never a speed table.
	if strength < 70.0:
		return 1
	if strength < 95.0:
		return 2
	return 3

func throw_velocity_sim(strength: float, atk_mass: float,
		def_mass: float, release_h: float, momentum01: float,
		dir: Vector3) -> Vector3:
	# Simulation release velocity, called ONLY at the source
	# animation release frame (match.gd press f310), never at
	# input/charge time. Vertical arc grows with strength and
	# release height; clearing the 2.794 m cage top from a
	# normal press (release ~2.5 m, vy ~1.3) is impossible:
	# apex ~2.59 m. Exceptional strength + tall release only.
	var d := dir
	d.y = 0.0
	d = d.normalized()
	var speed := 2.6 + 2.4 * clampf(strength, 0.0, 110.0) / 100.0 \
		* sqrt(maxf(atk_mass, 1.0) / maxf(def_mass, 1.0)) \
		+ 0.4 * clampf(momentum01, 0.0, 1.0)
	var vy := 0.8 + 0.6 * clampf(strength, 0.0, 110.0) / 100.0
	if strength >= 97.0 and release_h >= 2.65:
		vy = 2.3  # super-maxed strength, tall release: over-cage arc
	return d * speed + Vector3(0, vy, 0)

func arc_clears_cage(release_h: float, vel: Vector3,
		dist_to_wall: float) -> bool:
	# True only if the ballistic arc is above the panel top when
	# it reaches the cage plane. Normal press: false.
	var vh := Vector2(vel.x, vel.z).length()
	if vh < 0.1:
		return false
	var t := dist_to_wall / vh
	var y := release_h + vel.y * t - 0.5 * GRAVITY * t * t
	return y > PANEL_H

func panel_at(pos: Vector3) -> Dictionary:
	# Attached panel whose rectangle contains pos (body centre).
	for p in panels:
		if p["state"] != "attached":
			continue
		if pos.y < -0.2 or pos.y > PANEL_H:  # centre above top = over the cage
			continue
		var c: Vector3 = p["centre"]
		var along := 0.0
		var out := 0.0
		match int(p["side"]):
			0:
				along = pos.x - c.x
				out = pos.z - HALF
			1:
				along = c.x - pos.x
				out = -HALF - pos.z
			2:
				along = c.z - pos.z
				out = pos.x - HALF
			_:
				along = pos.z - c.z
				out = -HALF - pos.x
		if absf(along) <= PANEL_W * 0.5 and absf(out) <= 0.45:
			return p
	return {}

func nearest_side_dir(pos: Vector3) -> Vector3:
	# Throw direction: toward the closest cage wall from pos.
	var dx := HALF - absf(pos.x)
	var dz := HALF - absf(pos.z)
	if dx < dz:
		return Vector3(signf(pos.x) if pos.x != 0.0 else 1.0, 0, 0)
	return Vector3(0, 0, signf(pos.z) if pos.z != 0.0 else 1.0)

## Body impact on a panel. Returns {result, panel_id, damage}:
## "dent" (light, body stops), "bend" (medium, body stops, panel
## flexes), "detach" (panel breaks away, hole opens, body keeps
## 55% velocity and is ejected), "none" (no panel there / hole).
func impact(pos: Vector3, vel: Vector3, level: int,
		def_mass: float = BODY_MASS) -> Dictionary:
	var p := panel_at(pos)
	if p.is_empty():
		return {"result": "none", "panel_id": -1, "damage": 0.0}
	# Simulation damage: kinetic energy of the velocity
	# component normal to the panel. Glancing hits hurt less.
	var n := _outward(int(p["side"]))
	var v_normal := absf(vel.dot(n))
	var dmg := 0.5 * def_mass * v_normal * v_normal / DETACH_ENERGY_J
	p["damage"] = float(p["damage"]) + dmg
	p["flex_vel"] = float(p["flex_vel"]) + vel.length() * 0.55
	var result := "dent"
	if float(p["damage"]) >= DETACH_DAMAGE:
		result = "detach"
		p["state"] = "falling"
		p["vel"] = n * (vel.length() * 0.62) + Vector3(0, 1.1, 0)
		# Top tips outward, panel rotates about its long axis and
		# yaws a little: breakaway, not a sliding door.
		p["ang_vel"] = Vector3(2.4, 0.35 * signf(vel.x + vel.z), 0.0) \
			.rotated(Vector3.UP, deg_to_rad(float(p["yaw"])))
	elif float(p["damage"]) >= 0.45:
		result = "bend"
	var ev := {"result": result, "panel_id": int(p["id"]),
		"side": int(p["side"]), "damage": snappedf(float(p["damage"]), 0.001),
		"level": level, "speed": snappedf(vel.length(), 0.01),
		"impact_damage": snappedf(dmg, 0.001)}
	events.append(ev)
	return ev

func _outward(side: int) -> Vector3:
	match side:
		0:
			return Vector3(0, 0, 1)
		1:
			return Vector3(0, 0, -1)
		2:
			return Vector3(1, 0, 0)
		_:
			return Vector3(-1, 0, 0)

func hole_open(side: int, index: int) -> bool:
	for p in panels:
		if int(p["side"]) == side and int(p["index"]) == index:
			return p["state"] != "attached"
	return false

func detached_count() -> int:
	var n := 0
	for p in panels:
		if p["state"] != "attached":
			n += 1
	return n

## One fixed step: panel flex springs back, detached panels fall.
func step(dt: float) -> void:
	for p in panels:
		if p["state"] == "attached":
			# Chain-link flex: damped spring, dent stays as damage.
			var flex: float = p["flex"]
			var fv: float = p["flex_vel"]
			fv += (-flex * 90.0 - fv * 7.0) * dt
			flex += fv * dt
			p["flex"] = flex
			p["flex_vel"] = fv
		elif p["state"] == "falling":
			var vel: Vector3 = p["vel"]
			vel.y -= GRAVITY * dt
			var pos: Vector3 = p["pos"] + vel * dt
			var rot: Vector3 = p["rot"] + (p["ang_vel"] as Vector3) * dt
			# Panel centre rest height: flat on the arena floor.
			var rest_y := FLOOR_Y + 0.06
			if pos.y <= rest_y and vel.y < 0.0:
				pos.y = rest_y
				if absf(vel.y) > 1.6 and int(p["bounces"]) < 1:
					vel.y = -vel.y * 0.22
					vel.x *= 0.55
					vel.z *= 0.55
					p["bounces"] = int(p["bounces"]) + 1
					p["ang_vel"] = (p["ang_vel"] as Vector3) * 0.35
				else:
					vel = Vector3.ZERO
					p["state"] = "resting"
					# Settle flat: long axis horizontal, face up.
					rot.x = -90.0
					rot.z = 0.0
					p["ang_vel"] = Vector3.ZERO
			p["pos"] = pos
			p["vel"] = vel
			p["rot"] = rot

## Ballistic thrown body with cage collision. state is a dict the
## caller owns: {pos, vel, level, ejected, stopped}. Returns the
## impact event dict when a panel is hit this step, else {}.
func step_body(body: Dictionary, dt: float) -> Dictionary:
	var vel: Vector3 = body["vel"]
	var pos: Vector3 = body["pos"]
	vel.y -= GRAVITY * dt
	var next := pos + vel * dt
	var ev := {}
	# Crossing a cage plane this step?
	var was_inside := maxf(absf(pos.x), absf(pos.z)) < HALF
	var now_out := maxf(absf(next.x), absf(next.z)) >= HALF
	if was_inside and now_out and not body.get("ejected", false):
		ev = impact(next, vel, int(body.get("level", 1)),
			float(body.get("def_mass", BODY_MASS)))
		if ev["result"] == "detach":
			body["ejected"] = true
			vel *= 0.55  # panel takes its share of the energy
			next = pos + vel * dt
		elif ev["result"] in ["dent", "bend"]:
			# Body stops on the chain-link and slides down it.
			var n := _outward(int(ev["side"]))
			next -= n * (maxf(absf(next.x), absf(next.z)) - HALF + 0.22)
			vel -= n * vel.dot(n)
			vel *= 0.35
			body["stopped"] = true
		else:
			body["ejected"] = true  # through an existing hole
	body["pos"] = next
	body["vel"] = vel
	return ev

func summary() -> Dictionary:
	var dmg := []
	for p in panels:
		if float(p["damage"]) > 0.0 or p["state"] != "attached":
			dmg.append({"id": int(p["id"]), "side": int(p["side"]),
				"index": int(p["index"]),
				"damage": snappedf(float(p["damage"]), 0.001),
				"state": p["state"]})
	return {"panels": panels.size(), "half": HALF,
		"panel_w": PANEL_W, "panel_h": PANEL_H,
		"detached": detached_count(), "damaged": dmg,
		"events": events}

## Deterministic self-test, simulation model: normal-strength
## press toss bends a fresh panel (no detach, body stopped
## inside), second toss on the weakened panel detaches + ejects,
## fresh detach only near-max strength vs heavy defender, normal
## arc cannot clear the cage top, super-maxed tall arc can,
## detached panel falls and rests. No rendering needed.
static func self_test() -> Dictionary:
	var checks := {}
	var at := Vector3(0.4, 1.9, HALF - 0.1)
	# Normal: Bannon str 90 / 118 kg tossing Viper 102 kg.
	var cage = load("res://cage_physics.gd").new()
	var v_norm: Vector3 = cage.throw_velocity_sim(90.0, 118.0, 102.0,
		2.5, 0.0, Vector3(0, 0, 1))
	checks["normal_speed_realistic"] = v_norm.length() < 5.4
	var first: Dictionary = cage.impact(at, v_norm, 2, 102.0)
	checks["normal_fresh_bends_no_detach"] = first["result"] == "bend" \
		and cage.detached_count() == 0
	var second: Dictionary = cage.impact(at, v_norm, 2, 102.0)
	checks["second_impact_detaches_weakened"] = \
		second["result"] == "detach" and cage.detached_count() == 1
	# Fresh detach: near-max strength, heavy defender, full momentum.
	var cage_max = load("res://cage_physics.gd").new()
	var v_max: Vector3 = cage_max.throw_velocity_sim(99.0, 130.0,
		130.0, 2.5, 1.0, Vector3(0, 0, 1))
	var fresh: Dictionary = cage_max.impact(at, v_max, 3, 130.0)
	checks["max_strength_heavy_fresh_detach"] = \
		fresh["result"] == "detach"
	# Normal arc cannot go over the cage; super-maxed tall can.
	checks["normal_cannot_clear_cage"] = not cage.arc_clears_cage(
		2.5, v_norm, 1.9)
	var v_over: Vector3 = cage.throw_velocity_sim(99.0, 130.0, 80.0,
		2.75, 1.0, Vector3(0, 0, 1))
	checks["max_tall_can_clear_cage"] = cage.arc_clears_cage(
		2.75, v_over, 1.2)
	# Body flight: first normal toss stopped inside, no hole.
	var cage3 = load("res://cage_physics.gd").new()
	var body3 := {"pos": Vector3(0.4, 2.5, 2.1), "vel": v_norm,
		"level": 2, "def_mass": 102.0, "ejected": false,
		"stopped": false}
	for i in 240:
		cage3.step_body(body3, 1.0 / 60.0)
		cage3.step(1.0 / 60.0)
		if body3["pos"].y < 0.0:
			break
	checks["normal_body_stopped_inside"] = bool(body3["stopped"]) \
		and not bool(body3["ejected"]) and body3["pos"].z < HALF
	# Second toss through the weakened panel: detach + ejection.
	var body4 := {"pos": Vector3(0.4, 2.5, 2.1), "vel": v_norm,
		"level": 2, "def_mass": 102.0, "ejected": false,
		"stopped": false}
	var saw_detach := false
	for i in 240:
		var ev: Dictionary = cage3.step_body(body4, 1.0 / 60.0)
		if ev.get("result", "") == "detach":
			saw_detach = true
		cage3.step(1.0 / 60.0)
		if body4["pos"].y < FLOOR_Y:
			break
	checks["weakened_detach_ejects"] = saw_detach \
		and bool(body4["ejected"]) and body4["pos"].z > HALF
	var resting := false
	for i in 600:
		cage3.step(1.0 / 60.0)
	for p in cage3.panels:
		if p["state"] == "resting":
			resting = true
	checks["panel_falls_and_rests"] = resting
	var pass_all := true
	for k in checks:
		pass_all = pass_all and bool(checks[k])
	return {"pass": pass_all, "checks": checks}
