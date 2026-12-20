extends Node3D
# Bannon Godot in-engine proof (2026-12-19 owner: engine render, clean
# like the source, every animation/movement, nothing break/deform).
# Real 175-joint 2k26rig fighters + real 2K26 arena GLB (LOD) + ring GLB,
# decoded WWE 2K26 source clips sampled with the game's ANIMFIX
# convention: q (x,-y,-z,w), t cm offset (x,-y,-z)/100 on TNORM rest.
# Deterministic --write-movie fixed-fps, no browser. Loco route:
# idle -> walk -> strafe -> jog -> run -> stance -> idle.
# Grapple/pin NOT in this scene yet (named, not hidden).
# Assets copied in by run_movie.sh (not duplicated in git).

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
const ROUTE := [
	[0.0, 2.0, "idle", "IDLE - 2K26 source clip FE499E69", 0.0],
	[2.0, 5.0, "walk", "WALK - distance-matched steps 9DCFBEA9", 0.55],
	[5.0, 7.0, "strafe", "STRAFE - opponent-facing circle AB0BA9D7", 0.35],
	[7.0, 8.5, "jog", "JOG - 2K26 source clip 5650ECD5", 0.8],
	[8.5, 10.0, "run", "RUN - real run clip 5650EBD5", 1.1],
	[10.0, 12.0, "idle", "IDLE SETTLE - clean, no reset", 0.0],
]
const DUR := 12.0

var cam: Camera3D
var caption: Label
var clips := {}
var fighters: Array = []
var t := 0.0
var last_caption := ""

func _ready() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.04, 0.05, 0.08)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.8, 0.83, 0.9)
	env.ambient_light_energy = 0.55
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50.0, -35.0, 0.0)
	sun.light_energy = 1.25
	add_child(sun)
	var fill := DirectionalLight3D.new()
	fill.rotation_degrees = Vector3(-30.0, 140.0, 0.0)
	fill.light_energy = 0.8
	add_child(fill)
	_load_clips()
	_load_static("res://assets/arena2k26_lod.glb", Vector3(0, -0.85, 0), 0.32)
	_load_static("res://assets/bannon_ring.glb", Vector3(0, 0, 0), 1.0)
	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb",
		Vector3(-1.15, 0.02, 0.0), 90.0, 0.0))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb",
		Vector3(1.15, 0.02, 0.0), -90.0, 0.37))
	cam = Camera3D.new()
	cam.fov = 40.0
	add_child(cam)
	_place_cam(0.0)
	_hud()

func _load_clips() -> void:
	var f := FileAccess.open("res://assets/clips.json", FileAccess.READ)
	if f == null:
		push_error("GODOT PROOF FAIL: clips.json missing (run run_movie.sh)")
		get_tree().quit(3)
		return
	clips = JSON.parse_string(f.get_as_text())
	print("clips loaded: ", clips.keys())

func _load_static(path: String, pos: Vector3, scl: float) -> void:
	var packed: PackedScene = load(path)
	if packed == null:
		push_error("GODOT PROOF FAIL: cannot load " + path)
		get_tree().quit(3)
		return
	var inst: Node3D = packed.instantiate()
	inst.position = pos
	inst.scale = Vector3.ONE * scl
	add_child(inst)
	if path.contains("arena"):
		var grey := StandardMaterial3D.new()
		grey.albedo_color = Color(0.32, 0.36, 0.44)
		grey.roughness = 0.95
		_tint(inst, grey)
	print("loaded ", path, " scale=", scl)

func _tint(n: Node, mat: Material) -> void:
	if n is MeshInstance3D:
		(n as MeshInstance3D).material_override = mat
	for c in n.get_children():
		_tint(c, mat)

func _find_skel(n: Node) -> Skeleton3D:
	if n is Skeleton3D:
		return n
	for c in n.get_children():
		var r := _find_skel(c)
		if r:
			return r
	return null

func _load_fighter(path: String, pos: Vector3, yaw_deg: float,
		phase: float) -> Dictionary:
	var packed: PackedScene = load(path)
	if packed == null:
		push_error("GODOT PROOF FAIL: cannot load " + path)
		get_tree().quit(3)
		return {}
	var inst: Node3D = packed.instantiate()
	inst.position = pos
	inst.rotation_degrees.y = yaw_deg
	add_child(inst)
	var skel := _find_skel(inst)
	var rest := {}
	var idx := {}
	if skel:
		for i in skel.get_bone_count():
			var bn := skel.get_bone_name(i)
			idx[bn] = i
			var rp: Vector3 = skel.get_bone_rest(i).origin
			if REF_T.has(bn) and rp.length() > 0.000001:
				rp = REF_T[bn].normalized() * rp.length()
			rest[bn] = rp
	print("fighter ", path, " bones=", skel.get_bone_count() if skel else 0)
	return {"node": inst, "skel": skel, "rest": rest, "idx": idx,
		"phase": phase, "home": pos, "yaw": yaw_deg}

func _apply_clip(f: Dictionary, clip_name: String, clip_t: float) -> void:
	var clip: Dictionary = clips[clip_name]
	var frames: int = clip["frames"]
	var fps: float = clip["fps"]
	var fr := fmod(clip_t * fps, float(frames))
	var i0 := int(floor(fr)) % frames
	var i1 := (i0 + 1) % frames
	var a: float = fr - floor(fr)
	var skel: Skeleton3D = f["skel"]
	var tracks: Dictionary = clip["tracks"]
	for bn in tracks:
		if not f["idx"].has(bn):
			continue
		var bi: int = f["idx"][bn]
		var tr: Dictionary = tracks[bn]
		var qa: Array = tr["q"][i0]
		var qb: Array = tr["q"][i1]
		var q0 := Quaternion(qa[0], qa[1], qa[2], qa[3])
		var q1 := Quaternion(qb[0], qb[1], qb[2], qb[3])
		if q0.dot(q1) < 0.0:
			q1 = -q1
		skel.set_bone_pose_rotation(bi, q0.slerp(q1, a).normalized())
		var ta: Array = tr["t"][i0]
		var tb: Array = tr["t"][i1]
		var off := Vector3(ta[0], ta[1], ta[2]).lerp(
			Vector3(tb[0], tb[1], tb[2]), a)
		skel.set_bone_pose_position(bi, f["rest"][bn] + off)

func _segment(time: float) -> Array:
	for s in ROUTE:
		if time >= s[0] and time < s[1]:
			return s
	return ROUTE[ROUTE.size() - 1]

func _process(delta: float) -> void:
	t += delta
	var seg := _segment(min(t, DUR - 0.001))
	var clip_name: String = seg[2]
	var seg_t: float = t - seg[0]
	if seg[3] != last_caption:
		last_caption = seg[3]
		if caption:
			caption.text = seg[3]
		print("segment ", seg[3], " t=", t)
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		_apply_clip(f, clip_name, seg_t + f["phase"])
		var node: Node3D = f["node"]
		var home: Vector3 = f["home"]
		var dir: float = -sign(home.x)
		var adv: float = 0.0
		if clip_name == "walk":
			adv = min(seg_t * seg[4], 0.55)
		elif clip_name == "jog" or clip_name == "run":
			adv = 0.55 + min(seg_t * seg[4], 0.35)
		elif clip_name == "strafe" or clip_name == "stance" or t >= 10.0:
			adv = 0.9
		var side: float = 0.0
		if clip_name == "strafe":
			side = sin(seg_t / 2.0 * PI) * 0.45 * (1.0 if k == 0 else -1.0)
		node.position = Vector3(home.x + dir * adv, home.y, home.z + side)
	_place_cam(t)
	if t >= DUR:
		print("godot proof done t=", t)
		get_tree().quit(0)

func _place_cam(time: float) -> void:
	var ang := deg_to_rad(-14.0 + 28.0 * clamp(time / DUR, 0.0, 1.0))
	var dist := 6.9
	cam.position = Vector3(sin(ang) * dist, 2.75, cos(ang) * dist)
	cam.look_at(Vector3(0.0, 0.95, 0.0), Vector3.UP)

func _hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	_label(layer, "BANNON", Vector2(28, 16), 26, Color(1, 0.35, 0.3))
	_label(layer, "VIPER", Vector2(830, 16), 26, Color(0.4, 0.65, 1))
	_bar(layer, Vector2(28, 50), Color(0.85, 0.2, 0.18))
	_bar(layer, Vector2(632, 50), Color(0.2, 0.45, 0.95))
	caption = _label(layer, "", Vector2(200, 498), 20, Color(1, 1, 1))

func _label(parent: Node, text: String, pos: Vector2, size: int,
		col: Color) -> Label:
	var l := Label.new()
	l.text = text
	l.position = pos
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0))
	l.add_theme_constant_override("shadow_offset_x", 2)
	l.add_theme_constant_override("shadow_offset_y", 2)
	parent.add_child(l)
	return l

func _bar(parent: Node, pos: Vector2, col: Color) -> void:
	var bg := ColorRect.new()
	bg.position = pos
	bg.size = Vector2(300, 14)
	bg.color = Color(0.08, 0.08, 0.1)
	parent.add_child(bg)
	var fg := ColorRect.new()
	fg.position = pos + Vector2(2, 2)
	fg.size = Vector2(296, 10)
	fg.color = col
	parent.add_child(fg)
