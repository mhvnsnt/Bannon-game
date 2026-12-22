extends Node3D
# Bone-map proof scene (Dec 22): converted VPW2/AKI/Tekken proof pairs on the
# real 175-joint 2k26rig fighters, prep_clips track convention (q replaces
# rest local rotation, t offsets REF_T-adjusted rest_pos, helpers at rest).
# Rainbow crowd / punch / chokeslam / collar-elbow route is untouched; this
# is a separate additive proof scene. Telemetry exports major-joint world
# positions every frame for collision_gate.py + FK comparison vs python.
const REF_T := {
	"J_Spine1": Vector3(1, 0, 0), "J_Spine2": Vector3(1, 0, 0),
	"J_Chest": Vector3(1, 0, 0), "J_Neck": Vector3(1, 0, 0),
	"J_Head": Vector3(1, 0, 0),
	"J_Clavicle_L": Vector3(0.1621, 0.0231, -0.0809),
	"J_Shoulder_L": Vector3(1, 0, 0), "J_Elbow_L": Vector3(1, 0, 0),
	"J_Wrist_L": Vector3(1, 0, 0),
	"J_Clavicle_R": Vector3(0.1621, -0.0231, -0.0809),
	"J_Shoulder_R": Vector3(1, 0, 0), "J_Elbow_R": Vector3(1, 0, 0),
	"J_Wrist_R": Vector3(1, 0, 0),
	"J_Leg_L": Vector3(-0.0709, 0.1069, 0.0007),
	"J_Knee_L": Vector3(1, 0, 0), "J_Foot_L": Vector3(1, 0, 0),
	"J_Toe_L": Vector3(1, 0, 0),
	"J_Leg_R": Vector3(-0.0709, -0.1069, 0.0007),
	"J_Knee_R": Vector3(1, 0, 0), "J_Foot_R": Vector3(1, 0, 0),
	"J_Toe_R": Vector3(1, 0, 0),
}
const MAJORS := ["J_Hips", "J_Spine1", "J_Spine2", "J_Chest", "J_Neck",
	"J_Head", "J_Clavicle_L", "J_Shoulder_L", "J_Elbow_L", "J_Wrist_L",
	"J_Clavicle_R", "J_Shoulder_R", "J_Elbow_R", "J_Wrist_R",
	"J_Leg_L", "J_Knee_L", "J_Foot_L", "J_Toe_L",
	"J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]
const SEGMENTS := [
	["VPW2 ACE CRUSHER P1/P2", "vpw2_ace_a", "vpw2_ace_b"],
	["AKI ANGLE SLAM P1/RECV", "aki_angle_a", "aki_angle_b"],
	["AKI GERMAN SUPLEX PIN P1/RECV", "aki_german_a", "aki_german_b"],
	["NM 3/4 TURN NECKBREAKER P1/RECV", "nm_neckbreaker_a", "nm_neckbreaker_b"],
	["TEKKEN KG_KNUCKLE rotsm_656/657", "tekken_knuckle_a", "tekken_knuckle_b"],
]
const HOLD := 15

var clips := {}
var fighters: Array = []
var caption: Label
var frame_index := 0
var total_frames := 0
var telemetry: Array = []
var telemetry_path := ""
var bind_lengths := {}
var frame_collision := {}
var collision_stats := {"max_pen_before": 0.0, "max_pen_after": 0.0, "corrections": 0, "frames": 0}
const CAPSULES := [
	["torso", "J_Hips", "J_Spine1", 0.115],
	["chest", "J_Spine1", "J_Chest", 0.105],
	["neck", "J_Chest", "J_Neck", 0.095],
	["head", "J_Neck", "J_Head", 0.095],
	["uaL", "J_Shoulder_L", "J_Elbow_L", 0.055],
	["faL", "J_Elbow_L", "J_Wrist_L", 0.048],
	["uaR", "J_Shoulder_R", "J_Elbow_R", 0.055],
	["faR", "J_Elbow_R", "J_Wrist_R", 0.048],
	["thL", "J_Leg_L", "J_Knee_L", 0.082],
	["shL", "J_Knee_L", "J_Foot_L", 0.062],
	["thR", "J_Leg_R", "J_Knee_R", 0.082],
	["shR", "J_Knee_R", "J_Foot_R", 0.062]]
const SELF_PAIRS := [["uaL", "torso"], ["uaR", "torso"], ["uaL", "chest"],
	["uaR", "chest"], ["faL", "torso"], ["faR", "torso"], ["faL", "chest"],
	["faR", "chest"], ["uaL", "head"], ["uaR", "head"], ["faL", "head"],
	["faR", "head"], ["faL", "thL"], ["faR", "thR"], ["faL", "thR"],
	["faR", "thL"], ["uaL", "thL"], ["uaR", "thR"], ["thL", "thR"],
	["shL", "shR"], ["faL", "uaR"], ["faR", "uaL"]]
const LIMB_JOINT := {"uaL": "J_Shoulder_L", "faL": "J_Elbow_L",
	"uaR": "J_Shoulder_R", "faR": "J_Elbow_R", "thL": "J_Leg_L",
	"shL": "J_Knee_L", "thR": "J_Leg_R", "shR": "J_Knee_R"}



func _find_skel(n: Node) -> Skeleton3D:
	if n is Skeleton3D:
		return n
	for c in n.get_children():
		var r := _find_skel(c)
		if r:
			return r
	return null


func _load_fighter(path: String, label: String) -> Dictionary:
	var packed: PackedScene = load(path)
	if packed == null:
		push_error("BONEMAP PROOF FAIL: cannot load " + path)
		get_tree().quit(3)
		return {}
	var inst: Node3D = packed.instantiate()
	add_child(inst)
	inst.force_update_transform()
	var skel := _find_skel(inst)
	var rest_pos := {}
	var rest_q := {}
	var idx := {}
	for i in skel.get_bone_count():
		var bn := skel.get_bone_name(i)
		idx[bn] = i
		var rp: Vector3 = skel.get_bone_rest(i).origin
		if REF_T.has(bn) and rp.length() > 0.000001:
			rp = REF_T[bn].normalized() * rp.length()
		rest_pos[bn] = rp
		rest_q[bn] = skel.get_bone_rest(i).basis.get_rotation_quaternion()
	var parent_name := {}
	for bn in idx:
		var pi: int = skel.get_bone_parent(idx[bn])
		parent_name[bn] = skel.get_bone_name(pi) if pi >= 0 else ""
	print("fighter ", label, " bones=", skel.get_bone_count())
	return {"node": inst, "skel": skel, "rest_pos": rest_pos,
		"rest_q": rest_q, "idx": idx, "label": label, "parent": parent_name}


func _apply(f: Dictionary, clip: Dictionary, fr: int) -> void:
	var skel: Skeleton3D = f["skel"]
	for bn in f["idx"]:
		var bi: int = f["idx"][bn]
		skel.set_bone_pose_rotation(bi, f["rest_q"][bn])
		skel.set_bone_pose_position(bi, f["rest_pos"][bn])
	var tracks: Dictionary = clip["tracks"]
	var i: int = clampi(fr, 0, int(clip["frames"]) - 1)
	for bn in tracks:
		if not f["idx"].has(bn):
			continue
		var bi: int = f["idx"][bn]
		var qa: Array = tracks[bn]["q"][i]
		var ta: Array = tracks[bn]["t"][i]
		skel.set_bone_pose_rotation(bi,
			Quaternion(qa[0], qa[1], qa[2], qa[3]).normalized())
		skel.set_bone_pose_position(bi,
			f["rest_pos"][bn] + Vector3(ta[0], ta[1], ta[2]))


func _joint_world(f: Dictionary, bn: String) -> Vector3:
	var skel: Skeleton3D = f["skel"]
	return skel.global_transform * skel.get_bone_global_pose(f["idx"][bn]).origin

func _capsule_points(f: Dictionary) -> Dictionary:
	var skel: Skeleton3D = f["skel"]
	skel.force_update_all_bone_transforms()
	var pts := {}
	for cap in CAPSULES:
		pts[cap[0]] = [_joint_world(f, cap[1]), _joint_world(f, cap[2]),
			float(cap[3])]
	return pts

func _refresh_limb(f: Dictionary, pts: Dictionary, limb: String) -> void:
	# Recompute only the moved limb + its child capsule (perf:
	# full capsule refresh per correction was the solver hot spot).
	var skel: Skeleton3D = f["skel"]
	skel.force_update_all_bone_transforms()
	var chain := {"uaL": ["uaL", "faL"], "uaR": ["uaR", "faR"],
		"thL": ["thL", "shL"], "thR": ["thR", "shR"]}
	for name in chain.get(limb, [limb]):
		for cap in CAPSULES:
			if cap[0] == name:
				pts[name] = [_joint_world(f, cap[1]),
					_joint_world(f, cap[2]), float(cap[3])]

func _seg_closest(p1: Vector3, p2: Vector3, p3: Vector3,
		p4: Vector3) -> Array:
	var d1 := p2 - p1
	var d2 := p4 - p3
	var r := p1 - p3
	var a := d1.dot(d1)
	var e := d2.dot(d2)
	var f := d2.dot(r)
	var s := 0.0
	var t := 0.0
	if a > 0.0000001 and e > 0.0000001:
		var c := d1.dot(r)
		var b := d1.dot(d2)
		var den := a * e - b * b
		s = clampf((b * f - c * e) / den, 0.0, 1.0) if den > 0.0000001 else 0.0
		t = (b * s + f) / e
		if t < 0.0:
			t = 0.0
			s = clampf(-c / a, 0.0, 1.0)
		elif t > 1.0:
			t = 1.0
			s = clampf((b - c) / a, 0.0, 1.0)
	elif e > 0.0000001:
		t = clampf(f / e, 0.0, 1.0)
	elif a > 0.0000001:
		s = clampf(-d1.dot(r) / a, 0.0, 1.0)
	return [p1 + d1 * s, p3 + d2 * t]

func _rotate_bone_world(f: Dictionary, bn: String, axis: Vector3,
		angle: float) -> void:
	# Apply a world-space rotation delta to one bone (collision
	# push-out only). Parent world orientation from skeleton pose.
	var skel: Skeleton3D = f["skel"]
	var bi: int = f["idx"][bn]
	var parent: String = f["parent"].get(bn, "")
	var node_q: Quaternion = skel.global_transform.basis.get_rotation_quaternion()
	var parent_world_q := node_q
	if parent != "" and f["idx"].has(parent):
		var pp: Transform3D = skel.get_bone_global_pose(f["idx"][parent])
		parent_world_q = (skel.global_transform.basis * pp.basis).get_rotation_quaternion()
	var cur_world_q: Quaternion = (skel.global_transform.basis *
		skel.get_bone_global_pose(bi).basis).get_rotation_quaternion()
	var delta := Quaternion(axis.normalized(), angle)
	var new_local: Quaternion = (parent_world_q.inverse() * delta *
		cur_world_q).normalized()
	skel.set_bone_pose_rotation(bi, new_local)
	skel.force_update_all_bone_transforms()

func _push_limb(f: Dictionary, limb: String, limb_pt: Vector3,
		other_pt: Vector3, pen: float) -> bool:
	var joint: String = LIMB_JOINT[limb]
	var jpos := _joint_world(f, joint)
	var lever := limb_pt - jpos
	if lever.length() < 0.06:
		# Penetration at the joint origin itself (e.g. shoulder
		# capsule end inside opponent thigh, throw f1106 pen
		# 47mm): rotating that joint cannot move its own origin.
		# Rotate the parent joint instead (clavicle/shoulder/
		# hips/leg), lever from parent origin to contact point.
		var parent_joint := {"uaL": "J_Clavicle_L", "uaR": "J_Clavicle_R",
			"faL": "J_Shoulder_L", "faR": "J_Shoulder_R",
			"thL": "J_Hips", "thR": "J_Hips",
			"shL": "J_Leg_L", "shR": "J_Leg_R"}
		joint = parent_joint[limb]
		jpos = _joint_world(f, joint)
		lever = limb_pt - jpos
	if lever.length() < 0.03:
		return false
	var normal := limb_pt - other_pt
	if normal.length() < 0.001:
		normal = lever.cross(Vector3.UP)
	if normal.length() < 0.001:
		return false
	normal = normal.normalized()
	var axis := lever.cross(normal)
	if axis.length() < 0.001:
		return false
	var angle := clampf(pen / maxf(lever.length(), 0.18), 0.0, 0.16)
	if angle < 0.0005:
		return false
	_rotate_bone_world(f, joint, axis.normalized(), angle)
	return true

func _solve_collision(allow_torso_push: bool, lying: bool = false,
		allow_body_push: bool = true) -> void:
	# Every frame, both fighters: self-collision (limb vs own
	# torso/chest/head/thigh, thigh vs thigh) and body-body
	# (limb vs opponent capsules; torso vs torso node push only
	# outside exact paired clips, where source contact rules).
	if fighters.size() < 2:
		return
	var max_before := 0.0
	var max_after := 0.0
	var corrections := 0
	var bone_budget := {}
	for iteration in 20:
		var applied := {}
		var all_pts := [_capsule_points(fighters[0]),
			_capsule_points(fighters[1])]
		var moved := false
		for k in 2:
			var pts: Dictionary = all_pts[k]
			for pair in SELF_PAIRS:
				var ca: Array = pts[pair[0]]
				var cb: Array = pts[pair[1]]
				var close := _seg_closest(ca[0], ca[1], cb[0], cb[1])
				var dist: float = (close[0] as Vector3).distance_to(close[1])
				var pen: float = float(ca[2]) + float(cb[2]) - dist
				if iteration == 0:
					max_before = maxf(max_before, pen)
				if lying and pair[0] in ["thL", "thR", "shL", "shR"]:
					continue  # lying legs crossed in source cover/down; arms still solved off thighs
				if pen > 0.002 and not applied.has("s" + str(k) + pair[0]) and float(bone_budget.get(str(k) + pair[0], 0.0)) < 0.9:
					applied["s" + str(k) + pair[0]] = true
					var limb: String = pair[0]
					bone_budget[str(k) + limb] = float(bone_budget.get(str(k) + limb, 0.0)) + 0.12
					if _push_limb(fighters[k], limb, close[0], close[1], pen):
						corrections += 1
						moved = true
						_refresh_limb(fighters[k], pts, limb)
		for k in 2:
			var other := 1 - k
			var pts: Dictionary = all_pts[k]
			var opts: Dictionary = all_pts[other]
			for limb in LIMB_JOINT:
				var ca: Array = pts[limb]
				for ocap in ["torso", "chest", "neck", "head", "thL", "thR"]:
					var cb: Array = opts[ocap]
					var close := _seg_closest(ca[0], ca[1], cb[0], cb[1])
					var dist: float = (close[0] as Vector3).distance_to(close[1])
					var pen: float = float(ca[2]) + float(cb[2]) - dist
					if iteration == 0:
						max_before = maxf(max_before, pen)
					if lying and limb in ["thL", "thR", "shL", "shR"]:
						continue
					if allow_body_push and pen > 0.002 and not applied.has("b" + str(k) + limb) and float(bone_budget.get(str(k) + limb, 0.0)) < 0.9:
						applied["b" + str(k) + limb] = true
						bone_budget[str(k) + limb] = float(bone_budget.get(str(k) + limb, 0.0)) + 0.12
						if _push_limb(fighters[k], limb, close[0],
								close[1], pen):
							corrections += 1
							moved = true
							_refresh_limb(fighters[k], pts, limb)
							ca = pts[limb]
			if allow_torso_push:
				for tcap in ["torso", "chest"]:
					var ca2: Array = pts[tcap]
					var cb2: Array = opts[tcap]
					var close2 := _seg_closest(ca2[0], ca2[1], cb2[0], cb2[1])
					var dist2: float = (close2[0] as Vector3).distance_to(close2[1])
					var pen2: float = float(ca2[2]) + float(cb2[2]) - dist2
					if iteration == 0:
						max_before = maxf(max_before, pen2)
					if pen2 > 0.004:
						var n: Vector3 = (close2[0] as Vector3) - close2[1]
						if n.length() > 0.001:
							n = n.normalized()
							var shift := n * minf(pen2 * 0.5, 0.03)
							(fighters[k]["node"] as Node3D).position += shift
							(fighters[other]["node"] as Node3D).position -= shift
							corrections += 1
							moved = true
							all_pts = [_capsule_points(fighters[0]),
								_capsule_points(fighters[1])]
							pts = all_pts[k]
							opts = all_pts[other]
		if not moved:
			break
	# Mat collision: toe through floor pushes the whole body up
	# along the floor normal (collision, not pose lift). Standing
	# bodies only; lying cover/down toes are source pose.
	for k in 2:
		var hips_y := _joint_world(fighters[k], "J_Hips").y
		# Ring mat only: entrance aisle floor is y=-1.067, pushing
		# there launched the entrant (merged f285 jump 0.80m).
		if hips_y > 0.20 and (fighters[k]["node"] as Node3D).position.y > -0.5:
			var toe_y := minf(_joint_world(fighters[k], "J_Toe_L").y,
				_joint_world(fighters[k], "J_Toe_R").y)
			if toe_y < -0.02:
				(fighters[k]["node"] as Node3D).position.y += minf(-toe_y - 0.02, 0.65)
				corrections += 1
	# Residual measurement after solving (gate input).
	var final_pts := [_capsule_points(fighters[0]),
		_capsule_points(fighters[1])]
	for k in 2:
		var pts: Dictionary = final_pts[k]
		for pair in SELF_PAIRS:
			var ca: Array = pts[pair[0]]
			var cb: Array = pts[pair[1]]
			var close := _seg_closest(ca[0], ca[1], cb[0], cb[1])
			max_after = maxf(max_after, float(ca[2]) + float(cb[2]) -
				(close[0] as Vector3).distance_to(close[1]))
		var opts: Dictionary = final_pts[1 - k]
		for limb in LIMB_JOINT:
			var ca: Array = pts[limb]
			for ocap in ["torso", "chest", "neck", "head", "thL", "thR"]:
				var cb: Array = opts[ocap]
				var close := _seg_closest(ca[0], ca[1], cb[0], cb[1])
				max_after = maxf(max_after, float(ca[2]) + float(cb[2]) -
					(close[0] as Vector3).distance_to(close[1]))
	frame_collision = {"max_pen_before_mm": snappedf(max_before * 1000.0, 0.1),
		"max_pen_after_mm": snappedf(max_after * 1000.0, 0.1),
		"corrections": corrections}
	collision_stats["max_pen_before"] = maxf(
		float(collision_stats["max_pen_before"]), max_before)
	collision_stats["max_pen_after"] = maxf(
		float(collision_stats["max_pen_after"]), max_after)
	collision_stats["corrections"] = int(collision_stats["corrections"]) + corrections
	collision_stats["frames"] = int(collision_stats["frames"]) + 1


func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--telemetry="):
			telemetry_path = arg.trim_prefix("--telemetry=")
	var f := FileAccess.open("res://assets/bonemap_clips.json", FileAccess.READ)
	if f == null:
		push_error("BONEMAP PROOF FAIL: assets/bonemap_clips.json missing")
		get_tree().quit(3)
		return
	clips = JSON.parse_string(f.get_as_text())
	# environment: mat, lights, camera (proof only, arena route untouched)
	var mat := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(7, 0.1, 7)
	mat.mesh = box
	mat.position = Vector3(0.3, -0.05, 0)
	var mm := StandardMaterial3D.new()
	mm.albedo_color = Color(0.16, 0.17, 0.22)
	mat.material_override = mm
	add_child(mat)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -30, 0)
	sun.light_energy = 1.2
	add_child(sun)
	var fill := OmniLight3D.new()
	fill.position = Vector3(0.3, 2.6, 3.2)
	fill.light_energy = 0.7
	add_child(fill)
	var cam := Camera3D.new()
	cam.position = Vector3(-0.1, 1.45, 4.4)
	cam.fov = 42
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.9, 0), Vector3.UP)
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.05, 0.05, 0.08)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.55, 0.58, 0.65)
	env.ambient_light_energy = 0.8
	we.environment = env
	add_child(we)
	caption = Label.new()
	caption.position = Vector2(24, 18)
	caption.add_theme_font_size_override("font_size", 30)
	caption.add_theme_color_override("font_color", Color.WHITE)
	caption.add_theme_color_override("font_shadow_color", Color.BLACK)
	add_child(caption)
	var names := Label.new()
	names.text = "BANNON          VIPER"
	names.position = Vector2(24, 492)
	names.add_theme_font_size_override("font_size", 24)
	names.add_theme_color_override("font_color", Color(1, 0.85, 0.3))
	add_child(names)
	fighters = [
		_load_fighter("res://assets/bannon_2k26rig.glb", "Bannon"),
		_load_fighter("res://assets/viper_2k26rig.glb", "Viper"),
	]
	# bind lengths from rest FK (major segments)
	_apply(fighters[0], clips[SEGMENTS[0][1]], 0)
	for bn in MAJORS:
		var skel: Skeleton3D = fighters[0]["skel"]
		var pi: int = skel.get_bone_parent(fighters[0]["idx"][bn])
		if pi >= 0:
			var pn := skel.get_bone_name(pi)
			if pn in MAJORS:
				var a: Vector3 = skel.get_bone_global_rest(
					fighters[0]["idx"][bn]).origin
				var b: Vector3 = skel.get_bone_global_rest(pi).origin
				bind_lengths[pn + "->" + bn] = a.distance_to(b)
	for seg in SEGMENTS:
		total_frames += HOLD + int(clips[seg[1]]["frames"]) + HOLD
	print("bonemap proof total_frames=", total_frames)


func _process(_delta: float) -> void:
	if frame_index >= total_frames:
		if telemetry_path != "":
			var out := FileAccess.open(telemetry_path, FileAccess.WRITE)
			out.store_string(JSON.stringify({
				"meta": {"fps": 60, "bind_lengths": bind_lengths},
				"frames": telemetry}))
			out.close()
			print("telemetry written ", telemetry_path, " frames=",
				telemetry.size())
		get_tree().quit(0)
		return
	var t := frame_index
	var seg_name := ""
	for seg in SEGMENTS:
		var n: int = int(clips[seg[1]]["frames"])
		if t < HOLD + n + HOLD:
			seg_name = seg[0]
			var local: int = clampi(t - HOLD, 0, n - 1)
			(fighters[0]["node"] as Node3D).position = Vector3.ZERO
			(fighters[1]["node"] as Node3D).position = Vector3.ZERO
			_apply(fighters[0], clips[seg[1]], local)
			_apply(fighters[1], clips[seg[2]], local)
			# Lane D capsule push-out solver (main.gd, same radii/budget);
			# lying legs crossed in source down poses are exempt in solver,
			# gate residual is measured on this telemetry either way.
			var hips_y: float = _joint_world(fighters[0], "J_Hips").y
			_solve_collision(false, false, true)
			break
		t -= HOLD + n + HOLD
	caption.text = seg_name
	var fr := {"frame": frame_index, "segment": "throw", "fighters": []}
	for f in fighters:
		var skel: Skeleton3D = f["skel"]
		skel.force_update_all_bone_transforms()
		var joints := {}
		for bn in MAJORS:
			var gp: Transform3D = skel.get_bone_global_pose(f["idx"][bn])
			var wp: Vector3 = skel.global_transform * gp.origin
			var wq: Quaternion = (skel.global_transform.basis *
				gp.basis).get_rotation_quaternion()
			joints[bn] = [wp.x, wp.y, wp.z, wq.x, wq.y, wq.z, wq.w]
		fr["fighters"].append({"label": f["label"], "joints": joints})
	telemetry.append(fr)
	frame_index += 1
