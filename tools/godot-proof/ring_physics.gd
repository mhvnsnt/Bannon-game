extends RefCounted
## BANNON ring/rope/apron/weapon physics layer (2026-12-22, lane G).
## Geometry is repo-proven, not invented: main.gd ring kit constants
## MAT_TOP_Y=-1.067 (kit origin offset; mat surface y=0), ROPE_Y=
## [0.46,0.91,1.37], ROPE_HALF=2.496, rope diameter 0.032 m.
## Weapon mass/reach come from assets/data/weapons-2k26.json entries
## (e.g. K2K_STEEL_CHAIR 3.5 kg, reach 0.75 m, GLB proven in repo).
## Deterministic fixed-step; no engine physics bodies, so gates replay
## bit-identically at 60 Hz. Animation clips drive the body root; this
## layer owns zones, support, rope state and weapon state.
## — Muse Cape (lane G)

const MAT_Y := 0.0
const FLOOR_Y := -1.067
const ROPE_Y := [0.46, 0.91, 1.37]
const ROPE_HALF := 2.496
const APRON_OUTER := 3.10 # rope line + ~0.6 m apron to platform edge
const ROPE_RADIUS := 0.016
const GRAVITY := 9.81
const SEG := 16 # nodes per rope side = SEG+1

# Rope spring tuning (engine values, labelled as such; deflection and
# launch are gated, never presented as 2K26 numbers).
const ROPE_K := 1600.0 # N/m per node toward rest
const ROPE_TENSION := 500.0 # N/m neighbour coupling
const ROPE_DAMP := 6.0
const NODE_MASS := 0.35

var ropes := {} # "side:level" -> {pos:[Vector3], vel:[Vector3], rest:[Vector3]}

func _init() -> void:
	for side in 4:
		for level in 3:
			var rest: Array = []
			for i in SEG + 1:
				rest.append(_rope_rest(side, level, float(i) / SEG))
			ropes["%d:%d" % [side, level]] = {
				"pos": rest.duplicate(), "vel": _zeros(), "rest": rest}

func _zeros() -> Array:
	var a: Array = []
	for i in SEG + 1:
		a.append(Vector3.ZERO)
	return a

# side 0:+Z 1:-Z 2:+X 3:-X ; t along the side, corners at t=0/1 (posts)
func _rope_rest(side: int, level: int, t: float) -> Vector3:
	var u := lerpf(-ROPE_HALF, ROPE_HALF, t)
	match side:
		0: return Vector3(u, ROPE_Y[level], ROPE_HALF)
		1: return Vector3(-u, ROPE_Y[level], -ROPE_HALF)
		2: return Vector3(ROPE_HALF, ROPE_Y[level], -u)
		_: return Vector3(-ROPE_HALF, ROPE_Y[level], u)

func zone_at(p: Vector3) -> String:
	var m := maxf(absf(p.x), absf(p.z))
	if _near_corner(p) and p.y > 0.25:
		return "turnbuckle"
	if m <= ROPE_HALF:
		return "ring"
	if m <= APRON_OUTER:
		return "apron"
	return "floor"

func _near_corner(p: Vector3) -> bool:
	return absf(absf(p.x) - ROPE_HALF) < 0.45 and \
		absf(absf(p.z) - ROPE_HALF) < 0.45

## Support height under a point: mat/apron platform, turnbuckle levels
## snap to rope heights, floor outside the platform.
func support_y(p: Vector3) -> float:
	match zone_at(p):
		"ring", "apron":
			return MAT_Y
		"turnbuckle":
			var best: float = ROPE_Y[0]
			for y in ROPE_Y:
				if absf(p.y - y) < absf(p.y - best):
					best = y
			return best
		_:
			return FLOOR_Y

## One fixed step. grabs: [{side,level,t,target:Vector3,strength}]
## A grab is a hand/foot pinned to the rope: node is pulled to target,
## neighbours follow through tension. Returns max deflection (m).
func step_ropes(dt: float, grabs: Array) -> float:
	var m := 0.0
	for sub in 4: # substep: stiff springs stable at 240 Hz
		m = maxf(m, _step_ropes_once(dt / 4.0, grabs))
	return m

func _step_ropes_once(dt: float, grabs: Array) -> float:
	var max_defl := 0.0
	for key in ropes:
		var r: Dictionary = ropes[key]
		var pos: Array = r["pos"]
		var vel: Array = r["vel"]
		var rest: Array = r["rest"]
		for i in range(1, SEG): # corner nodes pinned at posts
			var f: Vector3 = (rest[i] - pos[i]) * ROPE_K
			f += (pos[i - 1] + pos[i + 1] - pos[i] * 2.0) * ROPE_TENSION
			f -= vel[i] * ROPE_DAMP
			vel[i] += f / NODE_MASS * dt
			pos[i] += vel[i] * dt
		max_defl = maxf(max_defl, deflection(key))
	for g in grabs:
		var r: Dictionary = ropes["%d:%d" % [g["side"], g["level"]]]
		var idx := clampi(roundi(float(g["t"]) * SEG), 1, SEG - 1)
		var pos: Array = r["pos"]
		var vel: Array = r["vel"]
		# Hand/foot pin: grabbed node tracks target (strength = grip
		# stiffness blend); neighbours follow through tension.
		var blend := clampf(float(g["strength"]) * dt / 2.0, 0.0, 1.0)
		pos[idx] = pos[idx].lerp(g["target"], blend)
		vel[idx] = Vector3.ZERO
		max_defl = maxf(max_defl, deflection("%d:%d" % [g["side"], g["level"]]))
	return max_defl

func deflection(key: String) -> float:
	var r: Dictionary = ropes[key]
	var d := 0.0
	for i in SEG + 1:
		d = maxf(d, (r["pos"][i] as Vector3).distance_to(r["rest"][i]))
	return d

func rope_node(side: int, level: int, i: int) -> Vector3:
	return ropes["%d:%d" % [side, level]]["pos"][i]

## Springboard launch: stored rope deflection at release converts to
## body velocity. dir is the intended launch direction (unit).
## Returns launch velocity; caller integrates ballistic + zone landing.
func springboard_velocity(side: int, level: int, t: float,
		dir: Vector3, body_mass: float) -> Vector3:
	var idx := clampi(roundi(t * SEG), 1, SEG - 1)
	var r: Dictionary = ropes["%d:%d" % [side, level]]
	var disp: Vector3 = r["rest"][idx] - r["pos"][idx]
	var energy := 0.5 * ROPE_K * disp.length_squared() * 3.0 # 3-node share
	var speed := sqrt(maxf(0.0, 2.0 * energy / body_mass))
	return dir.normalized() * minf(speed, 7.4)

## Turnbuckle climb: level -1 = mat/apron, 0/1/2 = rope levels.
## Returns next level given climb intent; gated on corner proximity.
func climb_level(p: Vector3, current: int, intent: int) -> int:
	if not _near_corner(p):
		return current
	return clampi(current + intent, -1, 2)

## Weapon state machine: grounded -> held (pickup radius) -> swinging
## (angular sweep, tip speed from reach) -> dropped (ballistic+bounce).
class Weapon:
	var pos := Vector3.ZERO
	var vel := Vector3.ZERO
	var mass := 3.5 # K2K_STEEL_CHAIR, weapons-2k26.json
	var reach := 0.75
	var held := false
	var swing_t := -1.0 # <0 idle, 0..1 swing progress
	var tip_speed := 0.0
	var bounces := 0

	func try_pickup(hand: Vector3) -> bool:
		if not held and pos.distance_to(hand) <= 0.85:
			held = true
			vel = Vector3.ZERO
			return true
		return false

	func start_swing() -> void:
		if held:
			swing_t = 0.0

	## Advance swing; returns impact impulse (kg m/s) at contact frame.
	func step(dt: float, hand: Vector3, facing: Vector3) -> float:
		var impulse := 0.0
		if held:
			pos = hand
			if swing_t >= 0.0:
				var prev := swing_t
				swing_t += dt / 0.42 # 0.42 s swing arc
				var ang := lerpf(-2.2, 1.1, minf(swing_t, 1.0))
				var omega := 3.3 / 0.42
				tip_speed = omega * reach * sin(minf(swing_t, 1.0) * PI)
				if prev < 0.62 and swing_t >= 0.62: # contact frame
					impulse = mass * tip_speed
				if swing_t >= 1.0:
					swing_t = -1.0
					tip_speed = 0.0
		else:
			vel.y -= 9.81 * dt
			pos += vel * dt
			var floor_y := 0.0 if maxf(absf(pos.x), absf(pos.z)) <= 3.10 else -1.067
			if pos.y < floor_y + 0.05:
				pos.y = floor_y + 0.05
				if absf(vel.y) > 0.8:
					bounces += 1
				vel.y = -vel.y * 0.35
				vel.x *= 0.6
				vel.z *= 0.6
		return impulse

	func drop(throw_vel: Vector3) -> void:
		held = false
		swing_t = -1.0
		vel = throw_vel
