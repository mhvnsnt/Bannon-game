extends Node3D
## Lane G proof: rope grab/pull, apron edge, springboard launch,
## turnbuckle climb, ring->apron->floor zones, weapon pickup/swing/drop.
## Real kit GLBs (ring_mat/led_apron/corner post/turnbuckles) + real
## BANNON rig + real 2K26 steel-chair GLB; ropes are physics tubes at
## proven 0.032 m diameter so deflection is visible. Deterministic
## 60 Hz; telemetry JSON gated by ring_physics_gate.py.
## Run: run_ring_physics.sh  — Muse Cape (lane G)

const Phys := preload("res://ring_physics.gd")
const DT := 1.0 / 60.0
const FRAMES := 780

var phys = Phys.new()
var body: Node3D
var chair: Node3D
var rope_meshes := {} # key -> [MeshInstance3D per segment]
var caption: Label
var frame := 0
var pos := Vector3(0, 0, 0.6)
var vel := Vector3.ZERO
var airborne := false
var weapon = Phys.Weapon.new()
var telemetry: Array = []
var events := {}
var climb := -1
var frozen := false

func _ready() -> void:
	Engine.physics_ticks_per_second = 60
	var cam := Camera3D.new()
	cam.position = Vector3(5.6, 3.4, 6.8)
	cam.fov = 42.0
	add_child(cam)
	cam.look_at(Vector3(0, 0.7, 0.6))
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -35, 0)
	sun.shadow_enabled = false
	add_child(sun)
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.05, 0.05, 0.09)
	e.ambient_light_energy = 0.7
	env.environment = e
	add_child(env)
	weapon.pos = Vector3(3.9, -1.02, 1.2)
	var shot := OS.get_environment("RING_PHYS_SHOT")
	if shot != "":
		var target := int(shot)
		body = Node3D.new(); chair = Node3D.new(); caption = Label.new()
		for i in target:
			_physics_process(DT)
		frozen = true
		_load_kit(); _build_ropes()
		body = _load_glb("res://assets/bannon_2k26rig.glb")
		chair = _load_glb("res://assets/chair_2k26.glb")
		body.position = pos
		body.rotation_degrees.y = 180.0 if target < 660 else 90.0
		chair.position = weapon.pos
		_draw_ropes()
		caption.text = _script(target)["label"]
		await get_tree().process_frame
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(
			OS.get_environment("RING_PHYS_SHOT_PATH"))
		print("SHOT_SAVED ", target)
		get_tree().quit()
		return
	if OS.get_environment("RING_PHYS_FAST") == "1":
		body = Node3D.new(); chair = Node3D.new()
		caption = Label.new()
		for i in FRAMES + 1:
			_physics_process(DT)
		return
	_load_kit()
	_build_ropes()
	body = _load_glb("res://assets/bannon_2k26rig.glb")
	chair = _load_glb("res://assets/chair_2k26.glb")
	weapon.pos = Vector3(3.9, -1.02, 1.2)
	var layer := CanvasLayer.new()
	caption = Label.new()
	caption.position = Vector2(16, 12)
	caption.add_theme_font_size_override("font_size", 26)
	layer.add_child(caption)
	add_child(layer)

func _load_glb(path: String) -> Node3D:
	if not ResourceLoader.exists(path):
		push_error("missing " + path)
		return Node3D.new()
	var scene := load(path) as PackedScene
	if scene == null:
		push_error("unimported " + path)
		return Node3D.new()
	var n: Node3D = scene.instantiate()
	add_child(n)
	return n

func _load_kit() -> void:
	var mat := _load_glb("res://assets/ring_mat.glb")
	mat.position = Vector3(0, -1.067, 0)
	for yaw in [0.0, 180.0, 90.0, -90.0]:
		var ap := _load_glb("res://assets/led_apron.glb")
		ap.position = Vector3(0, -1.067, 0)
		ap.rotation_degrees.y = yaw
	var post := _load_glb("res://assets/led_corner_post.glb")
	post.position = Vector3(0, -1.067, 0)
	for y in Phys.ROPE_Y:
		for k in 4:
			var tb := _load_glb("res://assets/turnbuckle_cover.glb")
			tb.position = Vector3(0, y, 0)
			tb.rotation_degrees.y = 90.0 * k
	var fl := _load_glb("res://assets/floor.glb")
	fl.position = Vector3(0, -1.067, 0)

func _build_ropes() -> void:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.72, 0.05, 0.06) # source-red ropes
	for side in 4:
		for level in 3:
			var segs: Array = []
			for i in Phys.SEG:
				var mi := MeshInstance3D.new()
				var cyl := CylinderMesh.new()
				cyl.top_radius = Phys.ROPE_RADIUS
				cyl.bottom_radius = Phys.ROPE_RADIUS
				cyl.height = 1.0
				cyl.radial_segments = 8
				mi.mesh = cyl
				mi.material_override = m
				add_child(mi)
				segs.append(mi)
			rope_meshes["%d:%d" % [side, level]] = segs

func _draw_ropes() -> void:
	for key in rope_meshes:
		var parts: PackedStringArray = key.split(":")
		var side := int(parts[0])
		var level := int(parts[1])
		var segs: Array = rope_meshes[key]
		for i in Phys.SEG:
			var a := phys.rope_node(side, level, i)
			var b := phys.rope_node(side, level, i + 1)
			var mi: MeshInstance3D = segs[i]
			mi.position = (a + b) * 0.5
			var d := b - a
			mi.scale = Vector3(1, d.length(), 1)
			mi.quaternion = Quaternion(Vector3.UP, d.normalized())

# Scripted root path (clip root would drive this in game); physics
# layer owns rope/weapon/zone/support response around it.
func _script(f: int) -> Dictionary:
	# returns {target, grab, label}
	if f < 90: # ring -> south ropes
		return {"target": Vector3(0, 0, lerpf(0.6, 2.25, f / 90.0)),
			"label": "RING: approach ropes"}
	if f < 210: # grab top rope, pull out+down
		var k := sin((f - 90) / 120.0 * PI)
		return {"target": Vector3(0, 0, 2.25),
			"grab": {"side": 0, "level": 2, "t": 0.5,
				"target": Vector3(0, 1.37 - 0.34 * k, 2.496 + 0.42 * k),
				"strength": 260.0},
			"label": "ROPE GRAB/PULL: top rope deflection"}
	if f < 300: # through ropes to apron edge
		return {"target": Vector3(0, 0, lerpf(2.25, 2.92, (f - 210) / 90.0)),
			"label": "RING -> APRON edge"}
	if f < 390: # apron springboard: grab top rope, compress
		var k := (f - 300) / 90.0
		return {"target": Vector3(0, 0.25 * k, 2.92),
			"grab": {"side": 0, "level": 2, "t": 0.5,
				"target": Vector3(0, 1.37 - 0.38 * k, 2.496 + 0.10 * k),
				"strength": 320.0},
			"label": "APRON SPRINGBOARD: rope compress"}
	if f == 390:
		vel = phys.springboard_velocity(0, 2, 0.5,
			Vector3(0, 0.85, -1).normalized(), 95.0)
		airborne = true
		events["launch_velocity"] = vel.length()
		events["launch_from"] = "apron_top_rope"
	if f < 480:
		return {"label": "SPRINGBOARD LAUNCH -> ring landing"}
	if f < 570: # corner climb middle->top turnbuckle
		var k := (f - 480) / 90.0
		climb = phys.climb_level(Vector3(2.496, 1.0, 2.496), climb,
			1 if f in [495, 520, 545] else 0)
		return {"target": Vector3(lerpf(0.4, 2.42, minf(k * 1.6, 1.0)),
			lerpf(0.0, 1.37, clampf((k - 0.35) / 0.65, 0.0, 1.0)),
			lerpf(0.4, 2.42, minf(k * 1.6, 1.0))),
			"label": "TURNBUCKLE CLIMB: middle -> top rope"}
	if f == 570:
		vel = Vector3(-2.6, 2.4, -2.6)
		airborne = true
		events["dive_from_level"] = climb
	if f < 660:
		return {"label": "TOP-ROPE DIVE -> ring"}
	if f < 720: # ring -> apron -> floor to chair
		var k := (f - 660) / 60.0
		return {"target": Vector3(lerpf(0.2, 3.55, k),
			lerpf(0.0, -1.067, clampf((k - 0.55) / 0.45, 0.0, 1.0)), 1.2),
			"label": "RING -> APRON -> FLOOR"}
	return {"target": Vector3(3.55, -1.067, 1.2),
		"label": "WEAPON: chair pickup + swing + drop"}

func _physics_process(_d: float) -> void:
	if frozen:
		return
	if frame >= FRAMES:
		_finish()
		return
	var s := _script(frame)
	var grabs: Array = []
	if s.has("grab"):
		grabs.append(s["grab"])
	var max_defl := phys.step_ropes(DT, grabs)
	if airborne:
		vel.y -= Phys.GRAVITY * DT
		pos += vel * DT
		var sup := phys.support_y(pos)
		if pos.y <= sup and vel.y < 0.0:
			pos.y = sup
			airborne = false
			events["landing_zone_%d" % frame] = phys.zone_at(pos)
			vel = Vector3.ZERO
	elif s.has("target"):
		pos = pos.lerp(s["target"], minf(1.0, DT * 7.0))
		if frame >= 720:
			pos = s["target"]
	# weapon sequence on floor
	var hand := pos + Vector3(0.35, 0.72, 0)
	var impulse := 0.0
	if frame == 722 and weapon.try_pickup(hand):
		events["pickup_frame"] = frame
	if frame == 735:
		weapon.start_swing()
	impulse = weapon.step(DT, hand, Vector3(1, 0, 0))
	if impulse > 0.0:
		events["swing_impulse"] = impulse
		events["swing_tip_speed"] = weapon.tip_speed
	if frame == 754:
		weapon.drop(Vector3(1.6, -0.5, 0.4))
	body.position = pos
	body.rotation_degrees.y = 180.0 if frame < 660 else 90.0
	chair.position = weapon.pos
	chair.rotation_degrees = Vector3(0, frame * 2.0 if weapon.swing_t >= 0.0 else 20.0, 0)
	if not rope_meshes.is_empty():
		_draw_ropes()
	caption.text = s["label"]
	telemetry.append({"f": frame, "pos": [pos.x, pos.y, pos.z],
		"zone": phys.zone_at(pos), "support": phys.support_y(pos),
		"max_deflection": max_defl, "airborne": airborne,
		"climb_level": climb, "weapon_held": weapon.held,
		"weapon_pos": [weapon.pos.x, weapon.pos.y, weapon.pos.z]})
	frame += 1

func _finish() -> void:
	events["weapon_bounces"] = weapon.bounces
	var out := {"frames": telemetry, "events": events,
		"constants": {"rope_y": Phys.ROPE_Y, "rope_half": Phys.ROPE_HALF,
			"apron_outer": Phys.APRON_OUTER, "floor_y": Phys.FLOOR_Y}}
	var path := OS.get_environment("RING_PHYS_TELEMETRY")
	if path == "":
		path = "res://ring_physics_telemetry.json"
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify(out))
	print("RING_PHYSICS_DONE frames=", telemetry.size(), " events=", events)
	get_tree().quit()
