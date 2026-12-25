extends Node3D
# Bannon Godot fighting-clean proof (2026-12-19 owner: looking real clean;
# keep that clean with every animation/movement, fighting stay clean,
# nothing break/deform unless the clean 2K26 way, every model/all games).
#
# Real 175-joint 2k26rig BANNON/VIPER, real 2K26 ring kit (textured mat,
# LED aprons/posts, turnbuckles, 0.032 m source-red ropes at 0.46/0.91/1.37),
# textured floor/titantron, textured announcer table,
# real referee_00_2019 in the corner and textured 2K26 audience models
# in ringside rows behind the barricade (barricade bounds x +-6.22,
# z -8.56..8.8 measured from barricade_modern_led.glb; no source seat
# transforms are held, so rows are labelled placement, models/textures
# are source). Arena shell = the five textured bf01 part GLBs held on
# Bannon main (FleetCenter_New/Header/Curtain/Wall_L/Wall_R, extracted
# Nov 2026, sha-verified Dec 20): 94 visible meshes, 0 flat, gated.
# The flat arena2k26_lod shell + category dressing are retired.
# Exact paired
# source clips, root tracks preserved so shared-space placement/contact
# stays source-true:
#   idle -> collar-and-elbow tie-up (motion 101) -> reset -> Iron Knuckle Punch
#        -> reset -> Chokeslam 6 -> hold
# Deterministic fixed-step 60 fps (owner Dec 20 14:44: 60 Hz frame-by-frame audit). Every rendered frame exports telemetry
# (major-joint world pose + screen framing) for route_gate.py.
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
const MAJORS := ["J_Hips", "J_Spine1", "J_Spine2", "J_Chest", "J_Neck", "J_Head",
	"J_Clavicle_L", "J_Clavicle_R",
	"J_Shoulder_L", "J_Elbow_L", "J_Wrist_L", "J_Shoulder_R", "J_Elbow_R",
	"J_Wrist_R", "J_Leg_L", "J_Knee_L", "J_Foot_L", "J_Toe_L",
	"J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]
const FPS := 60.0
# Orbit rerun Dec 21: 0.55 blend (match.gd paired precedent) +
# 240 deg/s node-yaw cap + pelvis anchor to FIXED blend-end pelvis.
# Before (60 Hz gate): yaw spin 770 deg/s, reset glide 1.203 m,
# orbit 313 deg/s, chord dev 0.524 m, camera swing 18 deg.
const BLEND := 0.8  # >= 180deg turn at 240deg/s cap (0.75s); shorter blend ended mid-turn and pelvis jumped
const MAT_TOP_Y := -1.067
const ROPE_Y := [0.46, 0.91, 1.37]
const ROPE_HALF := 2.496

var cam: Camera3D
var caption: Label
var clips := {}
var fighters: Array = []
var route: Array = []
var duration := 0.0
var frame_index := 0
var total_frames := 0
var last_caption := ""
var cam_target := Vector3(0.0, 1.02, 0.0)
var cam_target_init := false
var telemetry_path := ""
# Orbit rerun Dec 21: --orbit-light skips arena/crowd/referee load+pose
# for NO_RENDER fighter telemetry under shared VM load. Fighter, blend,
# collision, camera and HUD math are identical; proof video renders
# full (rainbow crowd exact). Telemetry meta records orbit_light.
var orbit_light := false
var telemetry: Array = []
var bind_lengths := {}
# Lane D (2026-12-20 owner: no self-collision, arms handcuff/twist/
# fold into torso, orbiting spin, holes/crushed arms): capsule
# collision every frame + pelvis-anchored blend. Helper-bone
# counter-rotation drive was measured OFFLINE and REJECTED:
# arm cross-section vs bind worsened (tieup shoulder 0.911->0.831,
# throw elbow 0.834->0.792; collision_gate --arm-volume). 2K26
# helper drive values are not held; helpers follow parents at
# rest local (weight share 6.7% Bannon / 9.7% Viper), LBS elbow
# crush min 0.813 in throw is a named honest defect.
# Radii calibrated to source idle capsule-axis distances (bell
# frames: ua-chest 0.148, ua-torso 0.166, fa-torso 0.236) so source
# contact touches, only true penetration is pushed out. Collision
# only: rotate the limb joint along the push-out normal, never lift
# or re-pose the body. REF_T/TNORM rest directions are the source
# convention (verified: true-rest FK destroys tie-up contact
# 0.437->0.747 and widens shoulders 0.306->0.395), kept exact.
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
var collision_stats := {"max_pen_before": 0.0, "max_pen_after": 0.0,
	"corrections": 0, "frames": 0}
var frame_collision := {}
# Temporal correction smoothing (warm start): per fighter,
# joint -> world-space correction quaternion applied last frame.
# The throw lift puts Viper's forearm axis almost coincident
# with Bannon's thigh capsule (pen-before 127mm of 130mm radii
# sum); solving fresh from the clip pose each frame flipped the
# exit side in one frame (wrist 87.6deg/frame, throw f4545).
# Re-applying 85% of last frame's correction before solving
# keeps the limb on last frame's exit side and the iterative
# pushes only top up the remainder, so penetration is still
# cleared every frame (unlike budget caps / anticipatory
# margins tried Dec22, which starved separation: pen 47-124mm).
# When contact ends the retained correction decays 0.85^n,
# easing the limb back to the clip pose over ~20 frames.
# Retain swept 0.5-0.9 Dec22 (moves segment, throw f1241 =
# full-demo f4545): no fold guard 0.8 folded the elbow
# 161.7deg, 0.5 released with a 61.7deg wrist step, 0.7 +
# guard put the wrist 0.136m from the torso axis (gate 0.14).
# 0.85 + fold guard at 146deg: segment max rotation 41.8deg
# (combo, baseline), elbow fold 150.6deg, self pen 11.8mm,
# body pen 6.5mm, wrist-torso min 0.151m.
const WARM_RETAIN := 0.85
var warm_corr := [{}, {}]
var frame_corr := [{}, {}]
var frame_blend := [1.0, 1.0]
var last_pelvis: Array = []
var blend_start_pelvis: Array = []
var blend_end_pelvis: Array = []
var route_last_yaw := [0.0, 0.0]
var route_yaw_init := [false, false]
var last_seg_index := -1
var proof_referee := {}  # not 'referee': match.gd subclass declares its own
var crowd: Array = []
var visuals := {"arena_meshes": 0, "arena_flat": 0, "arena_hidden": 0,
	"arena_flat_groups": {"shell": 0, "hdr": 0, "curt": 0, "wall": 0},
	"crowd_count": 0, "crowd_variants": [], "referee": "",
	"barricade_meshes": 0, "seats": {}, "announcer": {},
	"crowd_tints": [], "lights": []}
var seat_transforms: Array = []
# Sentinel crowd/referee/prematch (owner Dec 20 10:17: all 943 wired
# PLAYING). Pack baked by prep_sentinel_clips.py from anim26 bundles
# 42/43/54/55; registry sentinel_registry.json. Body + companion
# layers rotate through every clip; sentinel motion 65535 is never
# CAM-bound and no name/role is guessed (provenance = bank only).
var sentinel := {}
var sentinel_body := {}
var sentinel_comp := {}
var announcer := {}
# Canon announce desk (owner Dec22: Marks + Cody, NOT Booker/Corey;
# current M_00 kept as extra announcer Bob; guest fan invasion).
var bob_announcer := {}
var cody_sober := {}
var cody_coked := {}
var cody_attire := "sober"
var cody_label: Label3D = null
var guest_fan := {}
var guest_label: Label3D = null
var sentinel_time := -1.0
var sentinel_active := {}
var sentinel_data := PackedFloat32Array()
var crowd_shader_mats := {}
# 15 held textured variants (32 in repo incl. children/hair swaps;
# children not ringside). Derived GLB copies cap barricade/chair
# normal maps at 1024 so import peak memory stays bounded.
const CROWD_VARIANTS := ["M_00_textured", "M_01_textured",
	"M_02_textured", "M_03_textured", "M_04_textured", "M_05_textured",
	"M_06_textured", "F_00_textured", "F_01_textured", "F_02_textured",
	"F_03_textured", "M_00_h2_textured", "M_02_h1_textured",
	"F_00_h1_textured", "F_02_h1_textured"]

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--telemetry="):
			telemetry_path = arg.trim_prefix("--telemetry=")
		if arg == "--orbit-light":
			orbit_light = true
	_build_route()
	_environment()
	_load_clips()
	if not orbit_light:
		_load_arena_and_ring()
	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb", "BANNON"))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb", "VIPER"))
	if not orbit_light:
		_load_referee_and_crowd()
	_bind_lengths()
	cam = Camera3D.new()
	cam.fov = 36.0
	cam.current = true
	add_child(cam)
	_hud()
	_apply_frame(0.0)

func _build_route() -> void:
	# pos/yaw are node placement; paired clip root tracks carry the rest.
	# Grapple: collar-and-elbow tie-up, motion 101 exact pair
	# 00101a002 (BANNON) / 00101b002 (VIPER), shared-space root tracks,
	# pair yaw -90 (BANNON left facing +X, VIPER right facing -X, as
	# punch/throw), origin offset centres frame-0 pelvis midpoint.
	# Replaces rear Waist Lock Grab & Lockup motion 100 (same-facing,
	# locker behind at the waist) -- wrong move for a lockup.
	# Punch/throw: BANNON attacker left facing +X, VIPER right facing -X,
	# pair yaw -90, origin offset centres frame-0 pelvis midpoint.
	route = [
		{"name": "idle", "dur": 0.8, "clips": ["idle", "idle"],
			"phase": [0.0, 0.37], "loop": [true, true],
			"pos": [Vector3(-0.75, 0, 0), Vector3(0.75, 0, 0)],
			"yaw": [90.0, -90.0],
			"caption": "FACEOFF - 2K26 idle FE499E69"},
		{"name": "grapple", "dur": 98.0 / 60.0,
			"clips": ["tieup_a", "tieup_b"],
			"phase": [0.0, 0.0], "loop": [false, false],
			"pos": [Vector3(0.53, 0, 0), Vector3(0.53, 0, 0)],
			"yaw": [-90.0, -90.0],
			"caption": "GRAPPLE - Collar-and-Elbow Tie-Up motion101 00101a002/00101b002"},
		# Reset holds stance AT the tie-up end pelvis (measured
		# 60 Hz telemetry: f0 (0.017,0.938), f1 (0.906,0.482)),
		# facing the opponent. Gliding back to faceoff was the
		# orbit/slide defect (1.203 m blend, 313 deg/s around
		# opponent); repositioning is the next paired entry blend
		# or locomotion, never an idle glide.
		{"name": "reset1", "dur": 0.9, "clips": ["idle", "idle"],
			"phase": [0.8, 1.17], "loop": [true, true],
			"pos": [Vector3(0.017, 0, 0.938), Vector3(0.906, 0, 0.482)],
			"yaw": [117.0, -63.0],
			"caption": "RESET - stance at tie-up end, no glide"},
		{"name": "punch", "dur": 227.0 / 60.0,
			"clips": ["punch_a", "punch_d"],
			"phase": [0.0, 0.0], "loop": [false, false],
			"pos": [Vector3(0.5, 0, 0), Vector3(0.5, 0, 0)],
			"yaw": [-90.0, -90.0],
			"caption": "PUNCH - Iron Knuckle Punch 272E6877/C6C1DC71"},
		# Punch end pelvis measured: f0 (-1.43,-0.093),
		# f1 (0.732,-0.173); hold stance there, facing opponent.
		{"name": "reset2", "dur": 0.9, "clips": ["idle", "idle"],
			"phase": [1.4, 1.77], "loop": [true, true],
			"pos": [Vector3(-1.43, 0, -0.093), Vector3(0.732, 0, -0.173)],
			"yaw": [92.0, -88.0],
			"caption": "RESET - stance at punch end, no glide"},
		{"name": "throw", "dur": 461.0 / 60.0,
			"clips": ["throw_a", "throw_d"],
			"phase": [0.0, 0.0], "loop": [false, false],
			"pos": [Vector3(0.74, 0, 0), Vector3(0.74, 0, 0)],
			"yaw": [-90.0, -90.0],
			"caption": "THROW - Chokeslam 6 DB3E4EA4/91AE3AAD"},
		{"name": "hold", "dur": 0.5,
			"clips": ["throw_a", "throw_d"],
			"phase": [461.0 / 60.0, 461.0 / 60.0], "loop": [false, false],
			"pos": [Vector3(0.74, 0, 0), Vector3(0.74, 0, 0)],
			"yaw": [-90.0, -90.0],
			"caption": "DOWN - Chokeslam 6 end pose held"},
	]
	var start := 0.0
	for seg in route:
		seg["start"] = start
		start += seg["dur"]
		seg["end"] = start
	duration = start
	total_frames = int(ceil(duration * FPS))
	print("route duration=", duration, " frames=", total_frames)

func _environment() -> void:
	# SINGLE-OWNER broadcast lighting rig (visuals lane Dec 20): this
	# function is the only place lights/ambient/tonemap are set, values
	# constant for every frame/segment (no tint step at cuts), exported
	# in telemetry meta.visuals.lights and gated constant by route_gate.
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.008, 0.010, 0.020)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.62, 0.68, 0.84)
	env.ambient_light_energy = 0.38
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_strength = 0.7
	we.environment = env
	add_child(we)
	visuals["lights"] = [
		{"name": "ambient", "energy": 0.38},
		{"name": "key", "energy": 1.65},
		{"name": "fill", "energy": 0.42},
		{"name": "rim", "energy": 0.95},
		{"name": "tonemap", "energy": 1.12}]
	var sun := DirectionalLight3D.new()
	sun.name = "key"
	sun.rotation_degrees = Vector3(-52.0, -32.0, 0.0)
	sun.light_energy = 1.65
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 18.0
	add_child(sun)
	var fill := DirectionalLight3D.new()
	fill.name = "fill"
	fill.rotation_degrees = Vector3(-28.0, 145.0, 0.0)
	fill.light_energy = 0.42
	fill.shadow_enabled = false
	add_child(fill)
	var rim := OmniLight3D.new()
	rim.name = "rim"
	rim.position = Vector3(0.0, 4.2, -3.5)
	rim.light_color = Color(0.55, 0.68, 1.0)
	rim.light_energy = 0.95
	rim.omni_range = 9.0
	add_child(rim)

func _load_clips() -> void:
	var f := FileAccess.open("res://assets/clips.json", FileAccess.READ)
	if f == null:
		push_error("GODOT PROOF FAIL: clips.json missing (run run_movie.sh)")
		get_tree().quit(3)
		return
	clips = JSON.parse_string(f.get_as_text())
	print("clips loaded: ", clips.keys())

func _load_arena_and_ring() -> void:
	# Textured bf01 shell parts at source origin (identity transforms,
	# arena space). Excluded GI/scroll/back meshes hidden in dressing;
	# textured kit floor/titantron below stay the floor/tron originals.
	for part in ["fleetcenter_new__bakedfile01", "header__bakedfile01",
			"curtain__bakedfile01", "wall_l__bakedfile01",
			"wall_r__bakedfile01"]:
		_load_static("res://assets/" + part + ".glb",
			Vector3(0, MAT_TOP_Y, 0), 0.0, "shell_textured")
	_load_static("res://assets/floor.glb", Vector3(0, MAT_TOP_Y, 0), 0.0, "kit_no_cast")
	_load_static("res://assets/floor_mattress.glb", Vector3(0, MAT_TOP_Y, 0), 0.0, "kit_no_cast")
	_load_static("res://assets/titantron.glb", Vector3(0, MAT_TOP_Y, 0), 0.0, "kit_no_cast")
	_load_static("res://assets/ring_mat.glb", Vector3(0, MAT_TOP_Y, 0), 0.0, "kit_no_cast")
	for yaw in [0.0, 180.0, 90.0, -90.0]:
		_load_static("res://assets/led_apron.glb",
			Vector3(0, MAT_TOP_Y, 0), yaw, "kit")
	_load_static("res://assets/led_corner_post.glb",
		Vector3(0, MAT_TOP_Y, 0), 0.0, "kit")
	for y in ROPE_Y:
		for k in 4:
			_load_static("res://assets/turnbuckle.glb",
				Vector3(0, y, 0), 90.0 * k, "kit")
			_load_static("res://assets/turnbuckle_cover.glb",
				Vector3(0, y, 0), 90.0 * k, "kit")
		_load_static("res://assets/rope.glb",
			Vector3(0, y, ROPE_HALF), 0.0, "kit")
		_load_static("res://assets/rope.glb",
			Vector3(0, y, -ROPE_HALF), 0.0, "kit")
		_load_static("res://assets/rope.glb",
			Vector3(ROPE_HALF, y, 0), 90.0, "kit")
		_load_static("res://assets/rope.glb",
			Vector3(-ROPE_HALF, y, 0), 90.0, "kit")
	_load_static("res://assets/stairs.glb",
		Vector3(3.044, MAT_TOP_Y, 3.044), 45.0, "kit")
	_load_static("res://assets/stairs.glb",
		Vector3(3.044, MAT_TOP_Y, -3.044), 135.0, "kit")
	# Real textured barricade at source origin (bounds x +-6.219,
	# z -8.559..8.802, height 1.101); crowd rows sit behind it.
	_load_static("res://assets/barricade_modern_led.glb",
		Vector3(0, MAT_TOP_Y, 0), 0.0, "barricade")
	# Real textured announcer set far side, inside the barricade.
	# Table textures are source-dark; dressing is cover/monitors/chairs,
	# never brightening the source.
	_load_static("res://assets/0006_announcer_table.glb",
		Vector3(0, MAT_TOP_Y, -6.9), 0.0, "announcer_table")
	_load_static("res://assets/4408_at_cover_22.glb",
		Vector3(0, MAT_TOP_Y, -6.9), 0.0, "announcer_cover")
	for mx in [-0.7, 0.0, 0.7]:
		_load_static("res://assets/4409_at_monitor_22.glb",
			Vector3(mx, MAT_TOP_Y + 0.778, -6.75), 0.0,
			"announcer_monitor")
	for cx in [-0.55, 0.55]:
		_load_static("res://assets/0012_commentators_chair.glb",
			Vector3(cx, MAT_TOP_Y, -7.75), 0.0, "announcer_chair")

func _load_static(path: String, pos: Vector3, yaw_deg: float, kind: String) -> void:
	var packed: PackedScene = load(path)
	if packed == null:
		push_error("GODOT PROOF FAIL: cannot load " + path)
		get_tree().quit(3)
		return
	var inst: Node3D = packed.instantiate()
	inst.position = pos
	inst.rotation_degrees.y = yaw_deg
	add_child(inst)
	if kind == "barricade":
		visuals["barricade"] = path
	elif kind.begins_with("announcer_"):
		visuals["announcer"][kind] = int(
			visuals["announcer"].get(kind, 0)) + 1
	_dress_static(inst, kind)
	print("loaded ", path, " yaw=", yaw_deg, " kind=", kind)

func _dress_static(n: Node, kind: String) -> void:
	var lname := n.name.to_lower()
	if kind == "shell_textured" and (lname.contains("gi_blocker")
			or lname.contains("_caa_scroll")
			or lname == "curtain_back"):
		if n is Node3D:
			(n as Node3D).visible = false
			visuals["arena_hidden"] += 1
		return
	if lname.contains("gi_") or lname.contains("_gi_") or lname.contains("_caa_scroll") \
			or lname == "_movie_811" or lname == "_movie_818" or lname == "_rope_low":
		if n is Node3D:
			(n as Node3D).visible = false
		return
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		if kind in ["shell_textured", "kit_no_cast", "barricade"]:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if kind == "barricade":
			visuals["barricade_meshes"] += 1
		if kind == "shell_textured":
			# Real census: a mesh is flat only if no surface material
			# carries an albedo texture. No category dressing, ever.
			visuals["arena_meshes"] += 1
			var textured := false
			if mi.mesh:
				for si in mi.mesh.get_surface_count():
					var mat := mi.mesh.surface_get_material(si)
					if mat is BaseMaterial3D and \
							(mat as BaseMaterial3D).albedo_texture:
						textured = true
			if not textured:
				visuals["arena_flat"] += 1
			_cull_disabled(mi)
		else:
			_cull_disabled(mi)
	for c in n.get_children():
		_dress_static(c, kind)

func _cull_disabled(mi: MeshInstance3D) -> void:
	if mi.mesh == null:
		return
	for s in mi.mesh.get_surface_count():
		var mat := mi.mesh.surface_get_material(s)
		if mat is BaseMaterial3D:
			(mat as BaseMaterial3D).cull_mode = BaseMaterial3D.CULL_DISABLED

var _arena_mats := {}
func _arena_material(lname: String) -> StandardMaterial3D:
	var key := "shell"
	if lname.contains("movie") or lname.contains("screen") or lname.contains("led") \
			or lname.contains("score") or lname.contains("display"):
		key = "screen"
	elif lname.contains("truss") or lname.contains("speaker") or lname.contains("pipe") \
			or lname.contains("tube") or lname.contains("frame") or lname.contains("rig") \
			or lname.contains("railing") or lname.contains("fence"):
		key = "truss"
	elif lname.contains("seat") or lname.contains("chair") or lname.contains("sitting"):
		key = "seat"
	elif lname.contains("curtain"):
		key = "curtain"
	elif lname.contains("glass"):
		key = "glass"
	elif lname.contains("exit_sign"):
		key = "exit"
	if _arena_mats.has(key):
		return _arena_mats[key]
	var m := StandardMaterial3D.new()
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	match key:
		"screen":
			m.albedo_color = Color(0.03, 0.04, 0.08)
			m.emission_enabled = true
			m.emission = Color(0.10, 0.22, 0.55)
			m.emission_energy_multiplier = 0.55
			m.roughness = 0.6
		"truss":
			m.albedo_color = Color(0.07, 0.075, 0.09)
			m.metallic = 0.7
			m.roughness = 0.5
		"seat":
			m.albedo_color = Color(0.16, 0.035, 0.05)
			m.roughness = 0.95
		"curtain":
			m.albedo_color = Color(0.05, 0.035, 0.07)
			m.roughness = 1.0
		"glass":
			m.albedo_color = Color(0.10, 0.16, 0.22)
			m.metallic = 0.4
			m.roughness = 0.35
		"exit":
			m.albedo_color = Color(0.05, 0.20, 0.08)
			m.emission_enabled = true
			m.emission = Color(0.05, 0.55, 0.18)
			m.emission_energy_multiplier = 0.8
		_:
			m.albedo_color = Color(0.085, 0.08, 0.105)
			m.metallic = 0.1
			m.roughness = 0.88
	_arena_mats[key] = m
	return m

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
		push_error("GODOT PROOF FAIL: cannot load " + path)
		get_tree().quit(3)
		return {}
	var inst: Node3D = packed.instantiate()
	add_child(inst)
	inst.force_update_transform()
	var skel := _find_skel(inst)
	if skel:
		skel.force_update_transform()
	var rest_pos := {}
	var rest_q := {}
	var idx := {}
	var toe_min := 0.0
	if skel:
		for i in skel.get_bone_count():
			var bn := skel.get_bone_name(i)
			idx[bn] = i
			var rp: Vector3 = skel.get_bone_rest(i).origin
			if REF_T.has(bn) and rp.length() > 0.000001:
				rp = REF_T[bn].normalized() * rp.length()
			rest_pos[bn] = rp
			rest_q[bn] = skel.get_bone_rest(i).basis.get_rotation_quaternion()
		for tn in ["J_Toe_L", "J_Toe_R", "mixamorig_LeftToeBase",
				"mixamorig_RightToeBase"]:  # Cody Mixamo rig toes
			if idx.has(tn):
				var toe_world: Vector3 = skel.global_transform * \
					skel.get_bone_global_rest(idx[tn]).origin
				toe_min = minf(toe_min, toe_world.y)
	# Toe joint sits above the sole; source clips dip it ~0.02-0.05 m
	# below bind. Ground offset keeps the sole on the mat, not the joint.
	var ground_y: float = maxf(0.03, -toe_min + 0.02)
	print("fighter ", label, " bones=", skel.get_bone_count() if skel else 0,
		" bind_toe_y=", toe_min, " ground_y=", ground_y)
	var parent_name := {}
	if skel:
		for bn in idx:
			var pi: int = skel.get_bone_parent(idx[bn])
			parent_name[bn] = skel.get_bone_name(pi) if pi >= 0 else ""
	return {"node": inst, "skel": skel, "rest_pos": rest_pos,
		"rest_q": rest_q, "idx": idx, "label": label, "ground_y": ground_y,
		"parent": parent_name}

func _load_sentinel() -> void:
	if not sentinel.is_empty():
		return
	var f := FileAccess.open("res://assets/sentinel_clips.json",
		FileAccess.READ)
	if f == null:
		push_error("GODOT PROOF FAIL: sentinel_clips.json missing " +
			"(run run_match.sh / run_movie.sh, prep_sentinel_clips.py)")
		get_tree().quit(3)
		return
	sentinel = JSON.parse_string(f.get_as_text())
	var bf := FileAccess.open("res://assets/sentinel_clips.bin",
		FileAccess.READ)
	if bf == null:
		push_error("GODOT PROOF FAIL: sentinel_clips.bin missing")
		get_tree().quit(3)
		return
	sentinel_data = bf.get_buffer(bf.get_length()).to_float32_array()
	for bank in ["crowd", "referee", "prematch"]:
		sentinel_body[bank] = sentinel["banks"][bank].filter(
			func(c): return c["layer"] == "body")
		sentinel_comp[bank] = sentinel["banks"][bank].filter(
			func(c): return c["layer"] == "companion")
	# Referee ambient rotation: ring-safe upright subset only
	# (Dec22 flip fix). Blind rotation through all 106 referee
	# sentinel clips played kneel/ref-bump/prone/get-up clips as
	# ambient standing motion - referee fell/flipped in ring.
	# All 106 stay packed/registered; fall/kneel reserved for
	# source context. Classifier: hips-y drop in pack space
	# (standing ~-0.02, prone ~-0.96); baked ring_safe flag from
	# prep_sentinel_clips.py, measured here for older packs.
	var ref_all: Array = sentinel_body["referee"]
	var ref_safe: Array = []
	for c in ref_all:
		var safe: bool
		if c.has("ring_safe"):
			safe = bool(c["ring_safe"])
		else:
			var voff: int = int(c["hips"][1][0])
			var vlen: int = int(c["hips"][1][1])
			var ymin := 9.0
			var ymax := -9.0
			var i := voff + 1
			while i < voff + vlen:
				ymin = minf(ymin, sentinel_data[i])
				ymax = maxf(ymax, sentinel_data[i])
				i += 3
			safe = ymin >= -0.35 and ymax - ymin <= 0.40
			# Root rotation carries the flip (hips stay high while
			# root turns 90-180deg in fall/bump clips): ambient
			# clips must keep root within 30deg of first key.
			if safe and c.has("root"):
				var roff: int = int(c["root"][1][0])
				var rlen: int = int(c["root"][1][1])
				var q0 := Quaternion(sentinel_data[roff],
					sentinel_data[roff + 1], sentinel_data[roff + 2],
					sentinel_data[roff + 3])
				var j := roff
				while j < roff + rlen:
					var q := Quaternion(sentinel_data[j],
						sentinel_data[j + 1], sentinel_data[j + 2],
						sentinel_data[j + 3])
					if rad_to_deg(q0.angle_to(q)) > 30.0:
						safe = false
						break
					j += 4
		if safe:
			ref_safe.append(c)
	if ref_safe.is_empty():
		push_error("GODOT PROOF FAIL: referee ring-safe subset empty")
		get_tree().quit(3)
		return
	sentinel_body["referee"] = ref_safe
	# OWNER FEATURE Dec22: the weird/funny referee fall in the
	# combo video is KEPT, as a bounded intentional ref-bump
	# mechanic (match.gd _apply_referee), not blind ambient
	# rotation. Exact sequence from this referee bank:
	# fall 16949F86984E9B42 (2.40s, hips -0.02 -> -0.75),
	# optional prone kicking-air 3EFC56B9D9FC64AB (2.02s,
	# hips -0.69 const, J_Leg_R rotation travel 3027deg),
	# then getup 0DC68F39700A9338 (1.90s, -0.69 -> -0.01).
	# Acting referee is primary (ambient ring-safe + pin/
	# count exact); funny fall is random, bounded (match.gd).
	# Ambient rotation stays the 29 ring-safe weird bends;
	# the fall only fires flagged, free-state, fighters clear
	# of his corner, never pin/count/contact (sentinel gate).
	sentinel["referee_bump_clips"] = ref_all.filter(
		func(c): return c["id"] in ["16949F86984E9B42",
			"3EFC56B9D9FC64AB", "0DC68F39700A9338"])
	sentinel["referee_ring_safe"] = ref_safe.size()
	sentinel["referee_bank"] = ref_all.size()
	print("referee ring-safe ambient=", ref_safe.size(),
		"/", ref_all.size())
	print("sentinel pack total=", sentinel["total"],
		" crowd=", sentinel_body["crowd"].size(), "+",
		 sentinel_comp["crowd"].size(),
		" referee=", sentinel_body["referee"].size(), "+",
		 sentinel_comp["referee"].size(),
		" prematch=", sentinel_body["prematch"].size(), "+",
		 sentinel_comp["prematch"].size())
	if int(sentinel["total"]) != 943:
		push_error("GODOT PROOF FAIL: sentinel total != 943")
		get_tree().quit(3)

func _sentinel_init(person: Dictionary, bank: String, seed_i: int) -> void:
	var nb: int = sentinel_body[bank].size()
	var nc: int = sentinel_comp[bank].size()
	person["s_bank"] = bank
	person["s_body"] = (seed_i * 37) % nb if nb else -1
	person["s_comp"] = (seed_i * 17) % nc if nc else -1
	person["s_t"] = fmod(float(seed_i) * 0.61, 2.7)
	person["s_ct"] = fmod(float(seed_i) * 0.43, 2.3)
	person["s_prev"] = {}
	person["s_blend"] = 1.0
	person["s_last"] = {}

func _load_referee_and_crowd() -> void:
	_load_sentinel()
	# Referee: real referee_00_2019 base (textured body/head/eye),
	# same 175-joint family, posed with the held 2K26 idle clip.
	# Corner placement facing centre, clear of the route centre.
	proof_referee = _load_fighter("res://assets/referee_00_2019.glb", "REFEREE")
	if proof_referee.is_empty() or proof_referee["skel"] == null:
		push_error("GODOT PROOF FAIL: referee missing/unrigged")
		get_tree().quit(3)
		return
	visuals["referee"] = "referee_00_2019/base.glb"
	var rnode: Node3D = proof_referee["node"]
	rnode.position = Vector3(-1.55, float(proof_referee["ground_y"]), -1.55)
	rnode.rotation_degrees.y = 45.0
	# Crowd: textured audience variants only (lod1 GLBs are untextured,
	# never shown). Ringside rows behind the far/side barricade bounds,
	# tier rise per row, facing the ring; idle clip phase per person.
	var rows := [
		{"z": -9.15, "y": 0.0, "x0": -6.0, "x1": 6.0, "step": 0.8},
		{"z": -10.0, "y": 0.42, "x0": -6.4, "x1": 6.4, "step": 0.8},
		{"z": -10.85, "y": 0.84, "x0": -6.8, "x1": 6.8, "step": 0.85},
	]
	var vi := 0
	for row in rows:
		var x: float = row["x0"]
		while x <= float(row["x1"]) + 0.001:
			_add_crowd_person(vi, Vector3(x, MAT_TOP_Y + float(row["y"]),
				float(row["z"])), 0.0)
			vi += 1
			x += float(row["step"])
	for side in [-1.0, 1.0]:
		for k in 7:
			_add_crowd_person(vi, Vector3(side * 7.4,
				MAT_TOP_Y + 0.42 * float(k % 2), -5.4 + 1.5 * float(k)),
				-90.0 * side)
			vi += 1
	_load_seats()
	# Canon ring announcer Marks (owner Dec22, NOT Booker/Corey):
	# specific model marks_cole.glb (Michael Cole '12 stand-in,
	# 175-joint J_ rig, blob 38b3ad2b, manifest sync_from_source),
	# replacing the M_00 announcer body in-ring. Prematch sentinel
	# bank (56 ring_announcer + 90 companion) plays on Marks
	# throughout; match.gd walks him corner-apron out after bell.
	announcer = _load_fighter("res://assets/marks_cole.glb",
		"MARKS_RING_ANNOUNCER")
	if announcer.is_empty() or announcer["skel"] == null:
		push_error("GODOT PROOF FAIL: Marks announcer missing")
		get_tree().quit(3)
		return
	var anode: Node3D = announcer["node"]
	anode.position = Vector3(1.6, MAT_TOP_Y + float(announcer["ground_y"]),
		-7.55)
	anode.rotation_degrees.y = 0.0
	announcer["base_pos"] = anode.position
	visuals["prematch_announcer"] = "marks_cole.glb"
	# Extra announcer Bob: the previous M_00 body, kept at the
	# announcer table/ringside (never in-ring), crowd sentinel bank.
	bob_announcer = _load_fighter("res://assets/M_00_textured.glb",
		"BOB_EXTRA_ANNOUNCER")
	if bob_announcer.is_empty() or bob_announcer["skel"] == null:
		push_error("GODOT PROOF FAIL: Bob extra announcer missing")
		get_tree().quit(3)
		return
	var bnode: Node3D = bob_announcer["node"]
	bnode.position = Vector3(-1.6, MAT_TOP_Y + float(bob_announcer["ground_y"]),
		-7.55)
	bnode.rotation_degrees.y = 0.0
	bob_announcer["base_pos"] = bnode.position
	# Cody Callahan at the announce desk, both suit attires loaded
	# and interchangeable (attire02 Plaid/sober blob e569b0fd,
	# attire03 Maroon/coked blob 4d602674). Cody is a 58-joint
	# Mixamo rig (measured: no J_ bones, rest arms-down, facing
	# +X, toe y -0.929) - sentinel J_ quaternions do NOT map onto
	# it, so he gets an honest desk pose (rest + measured sway,
	# _cody_pose), never a forced/broken sentinel pose. Yaw -90
	# turns his +X facing to the ring (+Z).
	cody_sober = _load_fighter("res://assets/cody_sober.glb",
		"CODY_SOBER_PLAID")
	cody_coked = _load_fighter("res://assets/cody_coked.glb",
		"CODY_COKED_MAROON")
	if cody_sober.is_empty() or cody_coked.is_empty() \
			or cody_sober["skel"] == null or cody_coked["skel"] == null:
		push_error("GODOT PROOF FAIL: Cody attire missing/unrigged")
		get_tree().quit(3)
		return
	for cody in [cody_sober, cody_coked]:
		var cnode: Node3D = cody["node"]
		cnode.position = Vector3(0.55, MAT_TOP_Y + float(cody["ground_y"]),
			-7.95)
		cnode.rotation_degrees.y = -90.0
		cody["base_pos"] = cnode.position
	cody_label = _desk_label(Vector3(0.55, 1.05, -7.95),
		"CODY CALLAHAN - Plaid Suit (sober)")
	_desk_label(Vector3(-1.6, 0.95, -7.55), "BOB - extra announcer")
	# Guest fan (invasion moment, match.gd bounded): extra
	# audience body at the far barricade, prematch sentinel
	# pointing pose at the apron, walk clip while moving.
	guest_fan = _load_fighter("res://assets/M_02_textured.glb",
		"GUEST_FAN")
	if guest_fan.is_empty() or guest_fan["skel"] == null:
		push_error("GODOT PROOF FAIL: guest fan missing")
		get_tree().quit(3)
		return
	var gnode: Node3D = guest_fan["node"]
	gnode.position = Vector3(-4.5, MAT_TOP_Y + float(guest_fan["ground_y"]),
		-8.9)
	gnode.rotation_degrees.y = 0.0
	guest_fan["base_pos"] = gnode.position
	_tint_crowd(gnode, Color(1.0, 0.55, 0.15), "M_02_textured")
	guest_label = _desk_label(Vector3(-4.5, 0.95, -8.9), "GUEST FAN")
	guest_label.visible = false
	visuals["canon_announce"] = {
		"marks": "marks_cole.glb 175-joint blob 38b3ad2b ring announcer",
		"bob": "M_00_textured.glb extra announcer at table/ringside",
		"cody_sober": "cody_sober.glb attire02 Plaid Suit blob e569b0fd",
		"cody_coked": "cody_coked.glb attire03 Maroon Suit blob 4d602674",
		"cody_rig": "58-joint Mixamo, desk pose rest+sway, sentinel J_ not forced",
		"guest_fan": "M_02_textured.glb bounded apron invasion, never inside ropes",
		"not_booker_corey": true}
	set_cody_attire("sober")
	_sentinel_init(proof_referee, "referee", 0)
	_sentinel_init(announcer, "prematch", 3)
	_sentinel_init(bob_announcer, "crowd", 7)
	_sentinel_init(guest_fan, "prematch", 11)
	for i in crowd.size():
		_sentinel_init(crowd[i], "crowd", i)
	visuals["sentinel"] = {"total": int(sentinel["total"]),
		"playing": int(sentinel["total"]),
		"crowd": sentinel["banks"]["crowd"].size(),
		"referee": sentinel["banks"]["referee"].size(),
		"referee_ring_safe": int(sentinel.get("referee_ring_safe", 0)),
		"prematch": sentinel["banks"]["prematch"].size(),
		"stats": sentinel["stats"]}
	visuals["crowd_count"] = crowd.size()
	var clip_counts := {}
	for person in crowd:
		var cn: String = person.get("clip", "idle")
		if not clips.has(cn):
			cn = "idle"
		clip_counts[cn] = int(clip_counts.get(cn, 0)) + 1
	visuals["crowd_clips"] = clip_counts
	visuals["crowd_method"] = "exact held 2K26 standing source clips FK-measured (idle m52 FE499E69, crowd166 m166 0142B860, crowd151 m151 D82A77B2, pose17 m17 44364113); no decoded rigged crowd-bank clip held, no invented name"
	visuals["crowd_variants"] = CROWD_VARIANTS.duplicate()
	visuals["crowd_far_max_z"] = -9.15
	visuals["crowd_side_min_abs_x"] = 7.4
	print("visuals: referee=", visuals["referee"], " crowd=", crowd.size(),
		" variants=", CROWD_VARIANTS.size(), " arena_flat=",
		visuals["arena_flat"], "/", visuals["arena_meshes"],
		" hidden_dup=", visuals["arena_hidden"])
	if crowd.size() < 40:
		push_error("GODOT PROOF FAIL: crowd count " + str(crowd.size()))
		get_tree().quit(3)

func _desk_label(pos: Vector3, text: String) -> Label3D:
	var l := Label3D.new()
	l.text = text
	l.font_size = 64
	l.pixel_size = 0.0016
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.modulate = Color(1, 0.92, 0.75)
	l.outline_size = 12
	l.position = pos
	add_child(l)
	return l

func set_cody_attire(attire: String) -> void:
	# Both Cody attires stay loaded; swap is visibility + label
	# only (same desk spot/pose, no snap, no reload).
	cody_attire = attire
	if not cody_sober.is_empty():
		(cody_sober["node"] as Node3D).visible = attire == "sober"
	if not cody_coked.is_empty():
		(cody_coked["node"] as Node3D).visible = attire == "coked"
	if cody_label != null:
		cody_label.text = "CODY CALLAHAN - Plaid Suit (sober)" \
			if attire == "sober" else \
			"CODY CALLAHAN - Maroon Suit (coked)"
	visuals["cody_attire"] = attire
	print("cody attire ", attire)

func toggle_cody_attire() -> void:
	set_cody_attire("coked" if cody_attire == "sober" else "sober")

func _cody_pose(time: float) -> void:
	# Honest Mixamo desk pose: exact rest (arms down, measured)
	# plus small world-axis sway/head-turn/forearm bend. Segment
	# lengths stay rest-exact; no sentinel J_ forcing.
	for cody in [cody_sober, cody_coked]:
		if cody.is_empty():
			continue
		var skel: Skeleton3D = cody["skel"]
		for bn in cody["idx"]:
			var bi: int = cody["idx"][bn]
			skel.set_bone_pose_rotation(bi, cody["rest_q"][bn])
			skel.set_bone_pose_position(bi, cody["rest_pos"][bn])
		_rotate_bone_world(cody, "mixamorig_Spine2", Vector3.FORWARD,
			0.035 * sin(time * 0.9))
		_rotate_bone_world(cody, "mixamorig_Head", Vector3.UP,
			0.16 * sin(time * 0.55 + 1.0))
		_rotate_bone_world(cody, "mixamorig_LeftForeArm", Vector3.RIGHT,
			-0.55 + 0.08 * sin(time * 1.3))
		_rotate_bone_world(cody, "mixamorig_RightForeArm", Vector3.RIGHT,
			-0.55 + 0.08 * cos(time * 1.1))

func _add_crowd_person(vi: int, pos: Vector3, yaw_deg: float) -> void:
	var variant: String = CROWD_VARIANTS[vi % CROWD_VARIANTS.size()]
	var person := _load_fighter("res://assets/" + variant + ".glb", variant)
	if person.is_empty() or person["skel"] == null:
		push_error("GODOT PROOF FAIL: audience " + variant)
		get_tree().quit(3)
		return
	var node: Node3D = person["node"]
	# Deterministic per-person variation (no exact grid/yaw/scale repeat).
	var h1 := fmod(float(vi) * 0.6180339887, 1.0)
	var h2 := fmod(float(vi) * 0.3819660113 + 0.17, 1.0)
	var yaw := yaw_deg + (h1 - 0.5) * 14.0
	var scale := 0.94 + h2 * 0.09
	var jpos := pos + Vector3((h1 - 0.5) * 0.18, 0, (h2 - 0.5) * 0.12)
	# Owner Dec 20 09:20: crowd rainbow LIKED, keep exactly until he
	# says otherwise (white red blue skin blue green black purple
	# pink). Do not desaturate/change this palette.
	var tints := [Color(0.05, 0.08, 0.28), Color(0.38, 0.04, 0.08),
		Color(0.03, 0.03, 0.04), Color(0.92, 0.90, 0.86),
		Color(0.10, 0.20, 0.42), Color(0.04, 0.24, 0.12),
		Color(0.78, 0.52, 0.06), Color(0.30, 0.08, 0.42),
		Color(0.02, 0.36, 0.38), Color(0.16, 0.16, 0.18),
		Color(0.62, 0.08, 0.10), Color(0.08, 0.34, 0.10),
		Color(0.85, 0.30, 0.08), Color(0.12, 0.12, 0.50),
		Color(0.48, 0.10, 0.30), Color(0.55, 0.42, 0.28)]
	var tint: Color = tints[(vi * 7 + 3) % tints.size()]
	visuals["crowd_tints"].append("#" + tint.to_html(false))
	_tint_crowd(node, tint, variant)
	node.position = Vector3(jpos.x, jpos.y + float(person["ground_y"]),
		jpos.z)
	node.rotation_degrees.y = yaw
	node.scale = Vector3.ONE * scale
	person["phase"] = fmod(float(vi) * 0.37, 2.9)
	# Crowd animation (Dec 20 lane C): exact held 2K26 source clips,
	# phase/rate decorrelated per person. No rigged crowd-bank clip
	# is held decoded (691 sentinel crowd clips in bundles 41-55 are
	# unlinked/universal-format, audience GLBs carry no animations,
	# Crowd Approval motions have no decoded clip in the bank map),
	# so these are FK-measured standing source clips, honestly
	# labelled by motion/hash, no invented crowd name:
	#   idle     FE499E69 motion 52 (arms down)
	#   crowd166 0142B860 motion 166, 486f, hips 1.03-1.08,
	#            wrists to 1.38, wrist sep 0.03-0.59 (arm sway/clap-like)
	#   crowd151 D82A77B2 motion 151, 301f, hips 1.06-1.11,
	#            wrists to 1.19 (standing sway/turn)
	#   pose17   44364113 motion 17, 150f, wristL to 1.81
	#            (arm-raise cheer/pose)
	# Proof route (clips.json) lacks the match clips and falls back
	# to idle in _pose_referee_and_crowd; match route plays all four.
	var crowd_pattern := ["idle", "crowd166", "idle", "crowd151",
		"crowd166", "pose17", "idle", "crowd166"]
	person["clip"] = crowd_pattern[vi % crowd_pattern.size()]
	person["rate"] = 0.85 + h2 * 0.30
	person["no_helpers"] = true
	person["base_pos"] = node.position
	crowd.append(person)
	# One real arena chair per person, centre behind them. Fans stand
	# at their seats in this proof (no seated source clip held).
	var fwd := Vector3(sin(deg_to_rad(yaw)), 0, cos(deg_to_rad(yaw)))
	var seat_pos := Vector3(jpos.x, jpos.y, jpos.z) - fwd * 0.38
	seat_transforms.append(Transform3D(
		Basis(Vector3.UP, deg_to_rad(yaw)), seat_pos))

const CROWD_TINT_SHADER := """
shader_type spatial;
render_mode diffuse_lambert, specular_disabled, cull_disabled;
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap,
	repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap,
	repeat_enable;
uniform float has_normal = 0.0;
instance uniform vec4 tint : source_color = vec4(1.0);
void fragment() {
	vec4 src = texture(albedo_tex, UV);
	float mx = max(max(src.r, src.g), src.b);
	float mn = min(min(src.r, src.g), src.b);
	float chroma = mx - mn;
	float lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
	// Source b0 atlas: neutral grey cloth (low chroma) beside real
	// skin/shoes (higher chroma or dark). Tint cloth only; skin and
	// shoes render source-identical. COLOR_0 region tint was stripped
	// in conversion, so this mask is the labelled replacement.
	float mask = (1.0 - smoothstep(0.055, 0.11, chroma))
		* smoothstep(0.20, 0.32, lum)
		* (1.0 - smoothstep(0.88, 0.97, lum));
	vec3 cloth = tint.rgb * clamp(lum / 0.72, 0.0, 1.30);
	// Lane G Dec22 crowd pastel fix: ACES tonemap (exposure 1.12) +
	// blue ambient wash cloth toward pastel. Counter in crowd cloth
	// only: saturation boost around cloth luminance, hue/palette
	// unchanged (owner rainbow keep-exactly), skin/shoes untouched.
	float cloth_lum = dot(cloth, vec3(0.299, 0.587, 0.114));
	cloth = clamp(mix(vec3(cloth_lum), cloth, 1.45), 0.0, 1.0);
	ALBEDO = mix(src.rgb, cloth, mask);
	ROUGHNESS = 0.92;
	if (has_normal > 0.5) {
		NORMAL_MAP = texture(normal_tex, UV).rgb;
		NORMAL_MAP_DEPTH = 1.0;
	}
}
"""

func _tint_crowd(n: Node, tint: Color, variant: String) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		for si in mi.get_surface_override_material_count():
			var mat := mi.get_active_material(si)
			if mat is BaseMaterial3D and \
					mat.resource_name.contains("_b0"):
				var key := variant + ":" + mat.resource_name
				if not crowd_shader_mats.has(key):
					var base := mat as BaseMaterial3D
					var sh := Shader.new()
					sh.code = CROWD_TINT_SHADER
					var sm := ShaderMaterial.new()
					sm.shader = sh
					sm.set_shader_parameter("albedo_tex",
						base.albedo_texture)
					if base.normal_texture:
						sm.set_shader_parameter("normal_tex",
							base.normal_texture)
						sm.set_shader_parameter("has_normal", 1.0)
					crowd_shader_mats[key] = sm
				mi.set_surface_override_material(
					si, crowd_shader_mats[key])
				mi.set_instance_shader_parameter("tint", tint)
	for c in n.get_children():
		_tint_crowd(c, tint, variant)

func _find_mesh_named(n: Node, needle: String) -> MeshInstance3D:
	if n is MeshInstance3D and n.name.to_lower().contains(needle):
		return n as MeshInstance3D
	for c in n.get_children():
		var r := _find_mesh_named(c, needle)
		if r:
			return r
	return null

func _load_seats() -> void:
	# arena_chair.glb carries 4 LODs all at origin; keep exactly the
	# high LOD mesh, instance it once per crowd person (1 draw call).
	var packed: PackedScene = load("res://assets/arena_chair.glb")
	if packed == null:
		push_error("GODOT PROOF FAIL: arena_chair.glb missing")
		get_tree().quit(3)
		return
	var inst: Node3D = packed.instantiate()
	var high := _find_mesh_named(inst, "arena_chair_high")
	if high == null or high.mesh == null:
		push_error("GODOT PROOF FAIL: _arena_chair_high mesh missing")
		get_tree().quit(3)
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = high.mesh
	mm.instance_count = seat_transforms.size()
	for i in seat_transforms.size():
		mm.set_instance_transform(i, seat_transforms[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)
	visuals["seats"] = {"count": seat_transforms.size(),
		"mesh": high.name, "draw_calls": 1,
		"lod_meshes_kept": 1}
	print("seats: ", seat_transforms.size(), " x ", high.name)

func _sentinel_sample_q(t_ref: Array, q_ref: Array,
		frame: float) -> Quaternion:
	var toff := int(t_ref[0]); var n := int(t_ref[1])
	var qoff := int(q_ref[0])
	if n == 0:
		return Quaternion.IDENTITY
	if frame <= sentinel_data[toff] or n == 1:
		return Quaternion(sentinel_data[qoff], sentinel_data[qoff + 1],
			sentinel_data[qoff + 2], sentinel_data[qoff + 3])
	if frame >= sentinel_data[toff + n - 1]:
		var o := qoff + (n - 1) * 4
		return Quaternion(sentinel_data[o], sentinel_data[o + 1],
			sentinel_data[o + 2], sentinel_data[o + 3])
	var lo := 0
	var hi := n - 1
	while hi - lo > 1:
		var mid := (lo + hi) / 2
		if sentinel_data[toff + mid] <= frame:
			lo = mid
		else:
			hi = mid
	var span := sentinel_data[toff + hi] - sentinel_data[toff + lo]
	var a := (frame - sentinel_data[toff + lo]) / span if span > 0.0 else 0.0
	var o0 := qoff + lo * 4
	var o1 := qoff + hi * 4
	var q0 := Quaternion(sentinel_data[o0], sentinel_data[o0 + 1],
		sentinel_data[o0 + 2], sentinel_data[o0 + 3])
	var q1 := Quaternion(sentinel_data[o1], sentinel_data[o1 + 1],
		sentinel_data[o1 + 2], sentinel_data[o1 + 3])
	if q0.dot(q1) < 0.0:
		q1 = -q1
	return q0.slerp(q1, a).normalized()

func _sentinel_sample_p(t_ref: Array, p_ref: Array,
		frame: float) -> Vector3:
	var toff := int(t_ref[0]); var n := int(t_ref[1])
	var poff := int(p_ref[0])
	if n == 0:
		return Vector3.ZERO
	if frame <= sentinel_data[toff] or n == 1:
		return Vector3(sentinel_data[poff], sentinel_data[poff + 1],
			sentinel_data[poff + 2])
	if frame >= sentinel_data[toff + n - 1]:
		var o := poff + (n - 1) * 3
		return Vector3(sentinel_data[o], sentinel_data[o + 1],
			sentinel_data[o + 2])
	var lo := 0
	var hi := n - 1
	while hi - lo > 1:
		var mid := (lo + hi) / 2
		if sentinel_data[toff + mid] <= frame:
			lo = mid
		else:
			hi = mid
	var span := sentinel_data[toff + hi] - sentinel_data[toff + lo]
	var a := (frame - sentinel_data[toff + lo]) / span if span > 0.0 else 0.0
	var o0 := poff + lo * 3
	var o1 := poff + hi * 3
	return Vector3(sentinel_data[o0], sentinel_data[o0 + 1],
		sentinel_data[o0 + 2]).lerp(Vector3(sentinel_data[o1],
		sentinel_data[o1 + 1], sentinel_data[o1 + 2]), a)

func _sentinel_clip_pose(clip: Dictionary, clip_t: float) -> Dictionary:
	var frame := clip_t * float(clip["fps"])
	var pose := {}
	for tr in clip["tracks"]:
		pose[tr[0]] = {"q": _sentinel_sample_q(tr[1], tr[2], frame),
			"t": Vector3.ZERO}
	if clip.has("root"):
		pose["J_Root"] = {"q": _sentinel_sample_q(
			clip["root"][0], clip["root"][1], frame), "t": Vector3.ZERO}
	if clip.has("hips") and pose.has("J_Hips"):
		pose["J_Hips"]["t"] = _sentinel_sample_p(
			clip["hips"][0], clip["hips"][1], frame)
	return pose

func _sentinel_advance(person: Dictionary, dt: float) -> Dictionary:
	# Advance body + companion layers through the full bank rotation;
	# 0.35s crossfade on body clip switch (no pose jump/snap).
	var bank: String = person["s_bank"]
	var bodies: Array = sentinel_body[bank]
	var comps: Array = sentinel_comp[bank]
	person["s_t"] = float(person["s_t"]) + dt
	person["s_ct"] = float(person["s_ct"]) + dt
	person["s_blend"] = minf(1.0, float(person["s_blend"]) + dt / 0.35)
	if bodies.size():
		var cur: Dictionary = bodies[int(person["s_body"])]
		if float(person["s_t"]) >= float(cur["dur"]):
			person["s_prev"] = person["s_last"]
			person["s_blend"] = 0.0
			person["s_body"] = (int(person["s_body"]) + 1) % bodies.size()
			person["s_t"] = 0.0
	if comps.size():
		var ccur: Dictionary = comps[int(person["s_comp"])]
		if float(person["s_ct"]) >= float(ccur["dur"]):
			person["s_comp"] = (int(person["s_comp"]) + 1) % comps.size()
			person["s_ct"] = 0.0
	var pose := {}
	if bodies.size():
		pose = _sentinel_clip_pose(bodies[int(person["s_body"])],
			float(person["s_t"]))
		person["s_body_id"] = bodies[int(person["s_body"])]["id"]
	if comps.size():
		var cclip: Dictionary = comps[int(person["s_comp"])]
		var cpose := _sentinel_clip_pose(cclip, float(person["s_ct"]))
		for bn in cpose:
			if person["idx"].has(bn):
				pose[bn] = cpose[bn]
		person["s_comp_id"] = cclip["id"]
		if cclip.has("prop"):
			var fr := float(person["s_ct"]) * float(cclip["fps"])
			person["s_prop"] = {"hash": cclip["prop"]["hash"],
				"p": _sentinel_sample_p(cclip["prop"]["t"],
					cclip["prop"]["p"], fr)}
	person["s_last"] = pose
	return pose

func _pose_referee_and_crowd(time: float) -> void:
	if orbit_light:
		return
	# Fighters/telemetry run 60 Hz (owner Dec 20 14:44 audit);
	# crowd/referee/announcer sentinel posing stays at the base
	# 30 Hz cadence it had before, dt accumulated, so the 60 Hz
	# fighter audit does not double crowd cost or change crowd
	# motion.  Rainbow crowd unchanged.
	if sentinel_time >= 0.0 and time - sentinel_time < 1.0 / 30.0 - 0.0001:
		return
	var dt := 0.0
	if sentinel_time >= 0.0:
		dt = clampf(time - sentinel_time, 0.0, 0.1)
	sentinel_time = time
	if not proof_referee.is_empty():
		var rp := _sentinel_advance(proof_referee, dt)
		_apply_blended(proof_referee,
			proof_referee["s_prev"] if not proof_referee["s_prev"].is_empty() else rp,
			rp, _smooth(float(proof_referee["s_blend"])))
	for person in crowd:
		var pose := _sentinel_advance(person, dt)
		_apply_blended(person,
			person["s_prev"] if not person["s_prev"].is_empty() else pose,
			pose, _smooth(float(person["s_blend"])))
	if not announcer.is_empty():
		var ap := _sentinel_advance(announcer, dt)
		_apply_blended(announcer,
			announcer["s_prev"] if not announcer["s_prev"].is_empty() else ap,
			ap, _smooth(float(announcer["s_blend"])))
	if not bob_announcer.is_empty():
		var bp := _sentinel_advance(bob_announcer, dt)
		_apply_blended(bob_announcer,
			bob_announcer["s_prev"] if not bob_announcer["s_prev"].is_empty() else bp,
			bp, _smooth(float(bob_announcer["s_blend"])))
	if not guest_fan.is_empty():
		var gp := _sentinel_advance(guest_fan, dt)
		_apply_blended(guest_fan,
			guest_fan["s_prev"] if not guest_fan["s_prev"].is_empty() else gp,
			gp, _smooth(float(guest_fan["s_blend"])))
	_cody_pose(time)
	sentinel_active = {
		"referee": proof_referee.get("s_body_id", ""),
		"prematch_body": announcer.get("s_body_id", ""),
		"prematch_companion": announcer.get("s_comp_id", ""),
		"crowd_body_active": crowd.size(),
		"crowd_companion_active": crowd.size(),
		"ref_bump_active": bool(proof_referee.get("bump_active", false)),
		"ref_bump_clip": proof_referee.get("bump_clip", ""),
		"announcer_pos": [snappedf(announcer["node"].position.x, 0.001),
			snappedf(announcer["node"].position.y, 0.001),
			snappedf(announcer["node"].position.z, 0.001)]
			if not announcer.is_empty() else [],
		"bob_pos": [snappedf(bob_announcer["node"].position.x, 0.001),
			snappedf(bob_announcer["node"].position.y, 0.001),
			snappedf(bob_announcer["node"].position.z, 0.001)]
			if not bob_announcer.is_empty() else [],
		"cody_attire": cody_attire,
		"guest_pos": [snappedf(guest_fan["node"].position.x, 0.001),
			snappedf(guest_fan["node"].position.y, 0.001),
			snappedf(guest_fan["node"].position.z, 0.001)]
			if not guest_fan.is_empty() else [],
		"invasion_active": false,
		"invasion_phase": "idle",
		"crowd0_body": crowd[0].get("s_body_id", "") if crowd.size() else "",
		"crowd0_companion": crowd[0].get("s_comp_id", "") if crowd.size() else "",
	}

func _bind_lengths() -> void:
	# Segment bind lengths from fighter 0 global rest (route gate baseline).
	var f: Dictionary = fighters[0]
	var skel: Skeleton3D = f["skel"]
	var segs := [["J_Hips", "J_Spine1"], ["J_Spine1", "J_Chest"],
		["J_Chest", "J_Neck"], ["J_Neck", "J_Head"],
		["J_Shoulder_L", "J_Elbow_L"], ["J_Elbow_L", "J_Wrist_L"],
		["J_Shoulder_R", "J_Elbow_R"], ["J_Elbow_R", "J_Wrist_R"],
		["J_Leg_L", "J_Knee_L"], ["J_Knee_L", "J_Foot_L"],
		["J_Leg_R", "J_Knee_R"], ["J_Knee_R", "J_Foot_R"]]
	for s in segs:
		var a: Vector3 = skel.get_bone_global_rest(f["idx"][s[0]]).origin
		var b: Vector3 = skel.get_bone_global_rest(f["idx"][s[1]]).origin
		bind_lengths[s[0] + "->" + s[1]] = a.distance_to(b)

func _sample_pose(clip_name: String, clip_t: float, loop: bool) -> Dictionary:
	var clip: Dictionary = clips[clip_name]
	var frames: int = int(clip["frames"])
	var fps: float = float(clip["fps"])
	var fr: float = clip_t * fps
	if loop:
		fr = fmod(fr, float(frames))
		if fr < 0.0:
			fr += float(frames)
	else:
		fr = clampf(fr, 0.0, float(frames - 1))
	var pose := _pose_at_frame(clip, fr, loop)
	# Loop-wrap crossfade (9f): non-loopable clips played looped
	# (entrance step 35f, wrap wrist 41deg/knee 85deg local)
	# snapped Viper wrist 91deg/frame at wrap f902. Blend the
	# tail into the head pose instead of teleporting.
	if loop and frames > 18 and fr > float(frames - 9):
		var alpha := _smooth((fr - float(frames - 9)) / 9.0)
		# head = frame 0 (non-loop clamp); loop sampling fr-frames
		# is the same pose as fr, crossfade to itself (measured no-op)
		var head := _pose_at_frame(clip, fr - float(frames), false)
		for bn in pose:
			if head.has(bn):
				var qa: Quaternion = pose[bn]["q"]
				var qb: Quaternion = head[bn]["q"]
				if qa.dot(qb) < 0.0:
					qb = -qb
				pose[bn] = {"q": qa.slerp(qb, alpha).normalized(),
					"t": (pose[bn]["t"] as Vector3).lerp(head[bn]["t"], alpha)}
	return pose

func _pose_at_frame(clip: Dictionary, fr_in: float, loop: bool) -> Dictionary:
	var frames: int = int(clip["frames"])
	var fr := fr_in
	if loop:
		fr = fmod(fr, float(frames))
		if fr < 0.0:
			fr += float(frames)
	else:
		fr = clampf(fr, 0.0, float(frames - 1))
	var i0 := int(floor(fr))
	var i1 := i0
	var a := 0.0
	if loop:
		i0 = i0 % frames
		i1 = (i0 + 1) % frames
		a = fr - floor(fr)
	elif i0 < frames - 1:
		i1 = i0 + 1
		a = fr - floor(fr)
	var pose := {}
	var tracks: Dictionary = clip["tracks"]
	for bn in tracks:
		var tr: Dictionary = tracks[bn]
		var qa: Array = tr["q"][i0]
		var qb: Array = tr["q"][i1]
		var q0 := Quaternion(qa[0], qa[1], qa[2], qa[3])
		var q1 := Quaternion(qb[0], qb[1], qb[2], qb[3])
		if q0.dot(q1) < 0.0:
			q1 = -q1
		var ta: Array = tr["t"][i0]
		var tb: Array = tr["t"][i1]
		pose[bn] = {
			"q": q0.slerp(q1, a).normalized(),
			"t": Vector3(ta[0], ta[1], ta[2]).lerp(
				Vector3(tb[0], tb[1], tb[2]), a),
		}
	return pose

func _segment_at(time: float) -> int:
	for i in route.size():
		if time >= route[i]["start"] and time < route[i]["end"]:
			return i
	return route.size() - 1

func _segment_pose(seg: Dictionary, local_t: float, fighter_i: int) -> Dictionary:
	return _sample_pose(seg["clips"][fighter_i],
		local_t + float(seg["phase"][fighter_i]), bool(seg["loop"][fighter_i]))

func _slerp_continuous(f: Dictionary, bn: String, qa: Quaternion,
		qb: Quaternion, alpha: float, commit: bool) -> Quaternion:
	# Hemisphere continuity (lane B Dec 22): attacker paired clips
	# carry J_Root at 180 deg yaw, q ~= (0,1,0,+-eps), blended from
	# idle identity. Deciding the sign flip from qa.dot(qb) alone
	# re-decides it every frame from that eps: when the clip root w
	# crossed zero (route f69 grapple, f221 punch) qb stopped being
	# flipped, the slerp reversed direction mid-blend, and the whole
	# body snapped 143 deg in one frame (wrist jump 1.007 m).
	# Freeze the qb sign decision at blend start (alpha reset) and
	# keep it for the whole blend, so the turn direction chosen
	# then is the direction travelled. (Aligning to last frame's
	# output instead flips again when the output passes ~90 deg
	# from both endpoints -- measured route f231.) Probes
	# (blend-end nominal, measurements) pass commit=false so they
	# never seed or advance the decision.
	var state: Dictionary = f.get("_blend_sign", {})
	var sign := 1.0
	var fresh := true
	if state.has(bn):
		var prev: Dictionary = state[bn]
		if alpha > 0.0 and alpha >= float(prev["alpha"]) - 0.001:
			sign = float(prev["sign"])
			fresh = false
	if fresh and qa.dot(qb) < 0.0:
		sign = -1.0
	qb = qb * sign
	# Manual slerp: Quaternion.slerp flips qb internally when
	# qa.dot(qb) < 0, which undoes the frozen sign exactly in the
	# near-180-deg root case (measured: signed qb y=-1, slerp
	# output y=+0.59). Interpolate the signed pair as given.
	var dot := clampf(qa.dot(qb), -1.0, 1.0)
	var out: Quaternion
	if dot > 0.9995:
		out = (qa + (qb - qa) * alpha).normalized()
	else:
		var theta := acos(dot)
		var s := sin(theta)
		out = (qa * (sin((1.0 - alpha) * theta) / s)
			+ qb * (sin(alpha * theta) / s)).normalized()
	if commit:
		state[bn] = {"sign": sign, "alpha": alpha}
		f["_blend_sign"] = state
	return out

func _apply_blended(f: Dictionary, pose_a: Dictionary, pose_b: Dictionary,
		alpha: float, commit: bool = true) -> void:
	var skel: Skeleton3D = f["skel"]
	# Reset every bone to rest first: untracked helper bones must never
	# keep a stale pose from the previous clip (cleanliness law).
	for bn in f["idx"]:
		var bi: int = f["idx"][bn]
		skel.set_bone_pose_rotation(bi, f["rest_q"][bn])
		skel.set_bone_pose_position(bi, f["rest_pos"][bn])
	var bones := {}
	for bn in pose_a:
		bones[bn] = true
	for bn in pose_b:
		bones[bn] = true
	for bn in bones:
		if not f["idx"].has(bn):
			continue
		var bi: int = f["idx"][bn]
		var qa: Quaternion = pose_a[bn]["q"] if pose_a.has(bn) else f["rest_q"][bn]
		var qb: Quaternion = pose_b[bn]["q"] if pose_b.has(bn) else f["rest_q"][bn]
		skel.set_bone_pose_rotation(bi,
			_slerp_continuous(f, bn, qa, qb, alpha, commit))
		var ta: Vector3 = pose_a[bn]["t"] if pose_a.has(bn) else Vector3.ZERO
		var tb: Vector3 = pose_b[bn]["t"] if pose_b.has(bn) else Vector3.ZERO
		skel.set_bone_pose_position(bi,
			f["rest_pos"][bn] + ta.lerp(tb, alpha))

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
		angle: float, k: int = -1) -> void:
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
	if k >= 0:
		frame_corr[k][bn] = (delta * frame_corr[k].get(bn,
			Quaternion.IDENTITY)).normalized()

func _push_limb(f: Dictionary, limb: String, limb_pt: Vector3,
		other_pt: Vector3, pen: float, k: int = -1) -> bool:
	var joint: String = LIMB_JOINT[limb]
	var jpos := _joint_world(f, joint)
	var lever := limb_pt - jpos
	if limb in ["faL", "faR"]:
		# Fold guard: warm-started correction holding the forearm
		# on one exit side while the clip rotates away folds the
		# elbow double (161.7deg measured, gate 160, source max
		# ~149). Past 146deg fold, push from the shoulder
		# instead: rotating the shoulder moves upper+fore arm
		# together, clearing penetration without changing the
		# elbow angle.
		var side: String = limb.substr(2)
		var ua_dir: Vector3 = (_joint_world(f, "J_Shoulder_" + side)
			- jpos).normalized()
		var fa_dir: Vector3 = (_joint_world(f, "J_Wrist_" + side)
			- jpos).normalized()
		var fold := 180.0 - rad_to_deg(acos(clampf(
			ua_dir.dot(fa_dir), -1.0, 1.0)))
		if fold > 146.0:
			joint = "J_Shoulder_" + side
			jpos = _joint_world(f, joint)
			lever = limb_pt - jpos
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
	_rotate_bone_world(f, joint, axis.normalized(), angle, k)
	return true

func _budget_key(limb: String) -> String:
	# Upper+fore limb share one correction budget: their pushes
	# compound at the wrist/ankle world rotation.
	return {"uaL": "armL", "faL": "armL", "uaR": "armR",
		"faR": "armR", "thL": "legL", "shL": "legL",
		"thR": "legR", "shR": "legR"}.get(limb, limb)

func _solve_collision(allow_torso_push: bool, lying: bool = false,
		allow_body_push: bool = true,
		mat_collision: bool = true) -> void:
	# NOTE: anticipatory margin tried Dec22 (8/15mm): wrist
	# snap fell to 48-72deg but body pen exploded 61-124mm;
	# reverted. Throw f4545 solver snap 87.6deg is addressed by
	# the warm-start correction smoothing below, not by caps.
	# Per-frame budget 0.9 shared per limb chain (ua+fa same
	# side: separate budgets stacked shoulder+elbow pushes and
	# snapped Viper wrist 87.6deg/frame throw f4545; 0.30
	# starved chokeslam separation, body pen 84mm).
	# Every frame, both fighters: self-collision (limb vs own
	# torso/chest/head/thigh, thigh vs thigh) and body-body
	# (limb vs opponent capsules; torso vs torso node push only
	# outside exact paired clips, where source contact rules).
	if fighters.size() < 2:
		return
	# Warm start: re-apply last frame's correction (decayed)
	# parent joints first, before measuring/solving this frame.
	# max_pen_before below is therefore post-warm-start.
	frame_corr = [{}, {}]
	for k in 2:
		var joints: Array = warm_corr[k].keys()
		joints.sort_custom(func(a: String, b: String) -> bool:
			return _bone_depth(fighters[k], a) < _bone_depth(fighters[k], b))
		for bn in joints:
			var q: Quaternion = warm_corr[k][bn]
			if q.w < 0.0:
				q = -q
			var decayed: Quaternion = Quaternion.IDENTITY.slerp(q,
				WARM_RETAIN).normalized()
			var ang := decayed.get_angle()
			if ang > 0.001:
				_rotate_bone_world(fighters[k], bn,
					decayed.get_axis(), ang, k)
	var max_before := 0.0
	var max_after := 0.0
	var corrections := 0
	var bone_budget := {}
	for iteration in 10:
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
				if pen > 0.002 and not applied.has("s" + str(k) + pair[0]) and float(bone_budget.get(str(k) + _budget_key(pair[0]), 0.0)) < 0.9:
					applied["s" + str(k) + pair[0]] = true
					var limb: String = pair[0]
					bone_budget[str(k) + _budget_key(limb)] = float(bone_budget.get(str(k) + _budget_key(limb), 0.0)) + 0.12
					if _push_limb(fighters[k], limb, close[0], close[1], pen, k):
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
					if allow_body_push and pen > 0.002 and not applied.has("b" + str(k) + limb) and float(bone_budget.get(str(k) + _budget_key(limb), 0.0)) < 0.9:
						applied["b" + str(k) + limb] = true
						bone_budget[str(k) + _budget_key(limb)] = float(bone_budget.get(str(k) + _budget_key(limb), 0.0)) + 0.12
						if _push_limb(fighters[k], limb, close[0],
								close[1], pen, k):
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
		# Apron climb (match zone_move) passes mat_collision
		# false: body height is the climb itself, mat lift
		# snapped him +0.55 m in one frame at the apron edge.
		if mat_collision and hips_y > 0.20 and (fighters[k]["node"] as Node3D).position.y > -0.5:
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
	warm_corr = frame_corr

func _bone_depth(f: Dictionary, bn: String) -> int:
	var depth := 0
	var cur: String = f["parent"].get(bn, "")
	while cur != "":
		depth += 1
		cur = f["parent"].get(cur, "")
	return depth

func _smooth(x: float) -> float:
	x = clampf(x, 0.0, 1.0)
	return x * x * (3.0 - 2.0 * x)

func _apply_frame(time: float) -> void:
	var si: int = _segment_at(minf(time, duration - 0.001))
	var seg: Dictionary = route[si]
	var local_t: float = time - float(seg["start"])
	if seg["caption"] != last_caption:
		last_caption = seg["caption"]
		if caption:
			caption.text = seg["caption"]
		print("segment ", seg["name"], " t=", time, " ", seg["caption"])
	if si != last_seg_index:
		blend_start_pelvis = last_pelvis.duplicate()
		last_seg_index = si
		# Fixed blend-end pelvis: nominal pelvis of this segment
		# at t=BLEND under its target placement. Anchoring to the
		# CURRENT nominal let the paired root arc curve the blend
		# path (chord dev 0.524 m measured); anchoring start->fixed
		# end is a straight line by construction.
		blend_end_pelvis = []
		if si > 0:
			for k in fighters.size():
				var f: Dictionary = fighters[k]
				var end_pose := _segment_pose(seg, BLEND, k)
				_apply_blended(f, end_pose, end_pose, 1.0, false) # probe: no blend-state seed
				var node: Node3D = f["node"]
				var ep: Vector3 = seg["pos"][k]
				node.position = Vector3(ep.x,
					ep.y + float(f["ground_y"]), ep.z)
				node.rotation.y = deg_to_rad(float(seg["yaw"][k]))
				blend_end_pelvis.append(_pelvis_world(k))
	var blending: bool = si > 0 and local_t < BLEND
	frame_blend = [clampf(local_t / BLEND, 0.0, 1.0) if blending else 1.0,
		clampf(local_t / BLEND, 0.0, 1.0) if blending else 1.0]
	var alpha: float = _smooth(local_t / BLEND) if blending else 1.0
	var prev: Dictionary = route[si - 1] if si > 0 else seg
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		var pose_cur := _segment_pose(seg, local_t, k)
		if blending:
			var pose_prev := _segment_pose(prev, float(prev["dur"]), k)
			_apply_blended(f, pose_prev, pose_cur, alpha)
		else:
			_apply_blended(f, pose_cur, pose_cur, 1.0)
		var node: Node3D = f["node"]
		var pos: Vector3 = seg["pos"][k]
		var yaw: float = float(seg["yaw"][k])
		var want_yaw: float
		if blending:
			pos = (prev["pos"][k] as Vector3).lerp(pos, alpha)
			want_yaw = lerp_angle(deg_to_rad(float(prev["yaw"][k])),
				deg_to_rad(yaw), alpha)
		else:
			want_yaw = deg_to_rad(yaw)
		# Node yaw turns on its own axis at <=240 deg/s (match.gd
		# _cap_yaw standard). The uncapped 180 deg smoothstep over
		# the blend measured 770 deg/s: the orbiting spin.
		if not route_yaw_init[k]:
			route_last_yaw[k] = want_yaw
			route_yaw_init[k] = true
		var ydiff := wrapf(want_yaw - route_last_yaw[k], -PI, PI)
		route_last_yaw[k] = wrapf(route_last_yaw[k] + clampf(ydiff,
			-deg_to_rad(240.0) / FPS, deg_to_rad(240.0) / FPS), -PI, PI)
		node.rotation.y = route_last_yaw[k]
		# No pose lift (owner: collision only, no lift). Blend is
		# pelvis-anchored: pelvis travels the straight line from
		# segment-start pelvis to nominal pelvis, turning on its
		# own axis, never orbiting the opponent in a yaw arc.
		node.position = Vector3(pos.x, pos.y + float(f["ground_y"]), pos.z)
		if blending and k < blend_start_pelvis.size() \
				and k < blend_end_pelvis.size():
			var nominal := _pelvis_world(k)
			var desired: Vector3 = (blend_start_pelvis[k] as Vector3).lerp(
				blend_end_pelvis[k], alpha)
			desired.y = nominal.y  # XZ anchor only; height is source pose
			node.position += desired - nominal
	_pose_referee_and_crowd(time)
	_solve_collision(seg["name"] in ["idle", "reset1", "reset2", "hold"])
	last_pelvis = [_pelvis_world(0), _pelvis_world(1)]
	_place_cam(time)
	_record_telemetry(time, seg["name"])

func _pelvis_world(k: int) -> Vector3:
	var f: Dictionary = fighters[k]
	var skel: Skeleton3D = f["skel"]
	skel.force_update_all_bone_transforms()
	var pose: Transform3D = skel.get_bone_global_pose(f["idx"]["J_Hips"])
	return skel.global_transform * pose.origin

func _place_cam(time: float) -> void:
	var mid: Vector3 = (_pelvis_world(0) + _pelvis_world(1)) * 0.5
	var desired := Vector3(clampf(mid.x, -1.0, 1.0),
		clampf(0.68 + mid.y * 0.38, 0.88, 1.22),
		clampf(mid.z * 0.55, -0.55, 0.55))
	if not cam_target_init:
		cam_target = desired
		cam_target_init = true
	else:
		cam_target = cam_target.lerp(desired, 1.0 - pow(0.91, 30.0 / FPS))
	# Orbit gate: camera pans, never orbits (swing was 18 deg, cap 6).
	var ang: float = deg_to_rad(-2.5 + 5.0 * clampf(time / duration, 0.0, 1.0))
	var dist := 5.0
	cam.position = Vector3(cam_target.x + sin(ang) * dist, 2.2,
		cam_target.z + cos(ang) * dist)
	cam.look_at(cam_target, Vector3.UP)

func _record_telemetry(time: float, seg_name: String) -> void:
	if telemetry_path == "":
		return
	var frame: Dictionary = {"frame": frame_index, "t": snappedf(time, 0.0001),
		"segment": seg_name, "fighters": []}
	var vp: Vector2 = get_viewport().get_visible_rect().size
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		var skel: Skeleton3D = f["skel"]
		skel.force_update_all_bone_transforms()
		var joints := {}
		var screen := {}
		for bn in MAJORS:
			var pose: Transform3D = skel.get_bone_global_pose(f["idx"][bn])
			var world: Vector3 = skel.global_transform * pose.origin
			var wq: Quaternion = (skel.global_transform.basis * pose.basis) \
				.get_rotation_quaternion()
			joints[bn] = [snappedf(world.x, 0.0001), snappedf(world.y, 0.0001),
				snappedf(world.z, 0.0001),
				snappedf(wq.x, 0.0001), snappedf(wq.y, 0.0001),
				snappedf(wq.z, 0.0001), snappedf(wq.w, 0.0001)]
			var sp: Vector2 = cam.unproject_position(world)
			screen[bn] = [snappedf(sp.x / vp.x, 0.0001),
				snappedf(sp.y / vp.y, 0.0001)]
		frame["fighters"].append({"label": f["label"], "joints": joints,
			"screen": screen})
	if not proof_referee.is_empty():
		var rskel: Skeleton3D = proof_referee["skel"]
		rskel.force_update_all_bone_transforms()
		var rhead: Vector3 = rskel.global_transform * \
			rskel.get_bone_global_pose(proof_referee["idx"]["J_Head"]).origin
		var rsp: Vector2 = cam.unproject_position(rhead)
		frame["referee_screen"] = [snappedf(rsp.x / vp.x, 0.0001),
			snappedf(rsp.y / vp.y, 0.0001)]
		var rjoints := {}
		for bn in MAJORS:
			var rpose: Transform3D = rskel.get_bone_global_pose(
				proof_referee["idx"][bn])
			var rworld: Vector3 = rskel.global_transform * rpose.origin
			rjoints[bn] = [snappedf(rworld.x, 0.0001),
				snappedf(rworld.y, 0.0001), snappedf(rworld.z, 0.0001)]
		frame["referee_joints"] = rjoints
	var crowd_in := 0
	for person in crowd:
		var hp: Vector3 = person["base_pos"] + Vector3(0, 1.72, 0)
		var sp2: Vector2 = cam.unproject_position(hp)
		if sp2.x >= 0.0 and sp2.x <= vp.x and sp2.y >= 0.0 and sp2.y <= vp.y:
			crowd_in += 1
	frame["crowd_in_frame"] = crowd_in
	frame["sentinel"] = sentinel_active
	for tag in ["crowd0", "announcer", "bob", "guest"]:
		var person: Dictionary = (crowd[0] if crowd.size() else {}) if tag == "crowd0" else announcer if tag == "announcer" else bob_announcer if tag == "bob" else guest_fan
		if not person.is_empty() and person["skel"] != null:
			var pskel: Skeleton3D = person["skel"]
			pskel.force_update_all_bone_transforms()
			var pj := {}
			for bn in MAJORS:
				if person["idx"].has(bn):
					var pw: Vector3 = pskel.global_transform * \
						pskel.get_bone_global_pose(person["idx"][bn]).origin
					pj[bn] = [snappedf(pw.x, 0.0001),
						snappedf(pw.y, 0.0001), snappedf(pw.z, 0.0001)]
			frame[tag + "_joints"] = pj
	# Cody mapped joints (Mixamo names -> gate majors).
	var cody_now: Dictionary = cody_sober if cody_attire == "sober" else cody_coked
	if not cody_now.is_empty() and cody_now["skel"] != null:
		var cskel: Skeleton3D = cody_now["skel"]
		cskel.force_update_all_bone_transforms()
		var cmap := {"J_Hips": "mixamorig_Hips", "J_Spine1": "mixamorig_Spine1",
			"J_Chest": "mixamorig_Spine2", "J_Neck": "mixamorig_Neck",
			"J_Head": "mixamorig_Head", "J_Shoulder_L": "mixamorig_LeftArm",
			"J_Elbow_L": "mixamorig_LeftForeArm", "J_Wrist_L": "mixamorig_LeftHand",
			"J_Shoulder_R": "mixamorig_RightArm", "J_Elbow_R": "mixamorig_RightForeArm",
			"J_Wrist_R": "mixamorig_RightHand", "J_Leg_L": "mixamorig_LeftUpLeg",
			"J_Knee_L": "mixamorig_LeftLeg", "J_Foot_L": "mixamorig_LeftFoot",
			"J_Leg_R": "mixamorig_RightUpLeg", "J_Knee_R": "mixamorig_RightLeg",
			"J_Foot_R": "mixamorig_RightFoot", "J_Toe_L": "mixamorig_LeftToeBase",
			"J_Toe_R": "mixamorig_RightToeBase"}
		var cj := {}
		for bn in cmap:
			if cody_now["idx"].has(cmap[bn]):
				var cw: Vector3 = cskel.global_transform * \
					cskel.get_bone_global_pose(cody_now["idx"][cmap[bn]]).origin
				cj[bn] = [snappedf(cw.x, 0.0001), snappedf(cw.y, 0.0001),
					snappedf(cw.z, 0.0001)]
		frame["cody_joints"] = cj
	# Crowd motion proof: wrist/head heights for every 4th person.
	var wrist_sum := 0.0
	var wrist_max := -9.0
	var wrist_torso_min := 9.0
	var arms_up := 0
	var sampled := 0
	for pi in range(0, crowd.size(), 4):
		var person: Dictionary = crowd[pi]
		var pskel: Skeleton3D = person["skel"]
		pskel.force_update_all_bone_transforms()
		var head_y: float = (pskel.global_transform * pskel.get_bone_global_pose(
			person["idx"]["J_Head"]).origin).y
		var hips_p: Vector3 = pskel.global_transform * pskel.get_bone_global_pose(
			person["idx"]["J_Hips"]).origin
		var chest_p: Vector3 = pskel.global_transform * pskel.get_bone_global_pose(
			person["idx"]["J_Chest"]).origin
		for wn in ["J_Wrist_L", "J_Wrist_R"]:
			var wp: Vector3 = pskel.global_transform * pskel.get_bone_global_pose(
				person["idx"][wn]).origin
			var wy: float = wp.y
			wrist_sum += wy
			wrist_max = maxf(wrist_max, wy)
			var ab := chest_p - hips_p
			var tt := clampf((wp - hips_p).dot(ab) / maxf(0.0001, ab.length_squared()), 0.0, 1.0)
			wrist_torso_min = minf(wrist_torso_min,
				wp.distance_to(hips_p + ab * tt))
			if wy > head_y:
				arms_up += 1
		sampled += 1
	frame["crowd_motion"] = {
		"wrist_y_mean": snappedf(wrist_sum / maxf(1.0, float(sampled * 2)), 0.0001),
		"wrist_y_max": snappedf(wrist_max, 0.0001),
		"arms_up": arms_up, "sampled": sampled,
		"wrist_torso_min": snappedf(wrist_torso_min, 0.0001)}
	frame["collision"] = frame_collision
	frame["blend_alpha"] = frame_blend
	frame["node_yaw"] = [snappedf((fighters[0]["node"] as Node3D).rotation_degrees.y, 0.01),
		snappedf((fighters[1]["node"] as Node3D).rotation_degrees.y, 0.01)]
	frame["node_pos"] = [[snappedf((fighters[0]["node"] as Node3D).position.x, 0.0001),
		snappedf((fighters[0]["node"] as Node3D).position.z, 0.0001)],
		[snappedf((fighters[1]["node"] as Node3D).position.x, 0.0001),
		snappedf((fighters[1]["node"] as Node3D).position.z, 0.0001)]]
	frame["camera"] = {
		"pos": [snappedf(cam.position.x, 0.0001),
			snappedf(cam.position.y, 0.0001), snappedf(cam.position.z, 0.0001)],
		"target": [snappedf(cam_target.x, 0.0001),
			snappedf(cam_target.y, 0.0001), snappedf(cam_target.z, 0.0001)],
		"fov": cam.fov,
	}
	telemetry.append(frame)

func _write_telemetry() -> void:
	if telemetry_path == "":
		return
	var out: Dictionary = {
		"meta": {"fps": FPS, "duration": duration, "frames": telemetry.size(),
			"orbit_light": orbit_light,
			"route": route.map(func(s): return {
				"name": s["name"], "start": s["start"], "end": s["end"],
				"clips": s["clips"], "caption": s["caption"]}),
			"bind_lengths": bind_lengths,
			"visuals": visuals,
			"clips": clips.keys().map(func(n): return {
				"name": n, "hash": clips[n]["hash"],
				"label": clips[n]["label"], "frames": clips[n]["frames"],
				"root_mode": clips[n]["root_mode"]})},
		"frames": telemetry,
	}
	var f := FileAccess.open(telemetry_path, FileAccess.WRITE)
	if f == null:
		push_error("GODOT PROOF FAIL: cannot write telemetry " + telemetry_path)
		return
	f.store_string(JSON.stringify(out))
	f.close()
	print("telemetry written ", telemetry_path, " frames=", telemetry.size())

func _process(_delta: float) -> void:
	# Fixed-step proof clock: frame count owns time, never wall delta.
	if frame_index == 0:
		frame_index = 1
		return
	var time: float = float(frame_index) / FPS
	if time >= duration:
		_write_telemetry()
		print("godot fighting-clean proof done frames=", frame_index)
		get_tree().quit(0)
		return
	_apply_frame(time)
	frame_index += 1
	if float(frame_index) / FPS >= duration:
		_write_telemetry()
		print("godot fighting-clean proof done frames=", frame_index)
		get_tree().quit(0)

func _hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	_label(layer, "BANNON", Vector2(28, 14), 25, Color(1, 0.38, 0.32))
	_label(layer, "VIPER", Vector2(842, 14), 25, Color(0.45, 0.68, 1))
	_bar(layer, Vector2(28, 46), Color(0.85, 0.2, 0.18))
	_bar(layer, Vector2(632, 46), Color(0.2, 0.45, 0.95))
	caption = _label(layer, "", Vector2(24, 502), 19, Color(1, 1, 1))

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
	bg.size = Vector2(300, 13)
	bg.color = Color(0.08, 0.08, 0.1)
	parent.add_child(bg)
	var fg := ColorRect.new()
	fg.position = pos + Vector2(2, 2)
	fg.size = Vector2(296, 9)
	fg.color = col
	parent.add_child(fg)
