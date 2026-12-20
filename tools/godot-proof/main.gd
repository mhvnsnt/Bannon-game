extends Node3D
# Bannon Godot --write-movie ROUTE PROOF (2026-12-19).
# Real 175-joint 2k26rig GLB models, in-engine deterministic fixed-fps
# movie capture, no browser/SwiftShader page lifecycle.
# NOT gameplay, NOT animation proof: models hold bind/idle pose on a
# turntable camera move so the route itself is what is being proven.
# Run: tools/godot-proof/run_movie.sh [out.avi] [frames]
# Assets are copied in by run_movie.sh from assets/characters (not
# duplicated in git).

var cam: Camera3D
var t := 0.0
var fighters: Array[Node3D] = []

func _ready() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.05, 0.06, 0.09)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.75, 0.78, 0.85)
	env.ambient_light_energy = 0.9
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50.0, -35.0, 0.0)
	sun.light_energy = 1.6
	add_child(sun)
	var fill := DirectionalLight3D.new()
	fill.rotation_degrees = Vector3(-30.0, 140.0, 0.0)
	fill.light_energy = 0.7
	add_child(fill)

	# Ring platform (route-proof staging only, not the 2K arena).
	var platform := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(6.0, 0.25, 6.0)
	platform.mesh = box
	platform.position = Vector3(0.0, -0.125, 0.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.16, 0.17, 0.22)
	platform.material_override = mat
	add_child(platform)

	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb", Vector3(-0.85, 0.0, 0.0), 65.0))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb", Vector3(0.85, 0.0, 0.0), -65.0))

	cam = Camera3D.new()
	cam.fov = 42.0
	add_child(cam)
	_place_cam(0.0)

	_hud()

func _load_fighter(path: String, pos: Vector3, yaw_deg: float) -> Node3D:
	var packed: PackedScene = load(path)
	if packed == null:
		push_error("ROUTE PROOF FAIL: cannot load " + path + " (run run_movie.sh to copy assets)")
		get_tree().quit(3)
		return Node3D.new()
	var inst: Node3D = packed.instantiate()
	inst.position = pos
	inst.rotation_degrees.y = yaw_deg
	add_child(inst)
	print("loaded ", path, " children=", inst.get_child_count())
	return inst

func _hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	_label(layer, "BANNON", Vector2(28, 18), 26, Color(1, 0.35, 0.3))
	_label(layer, "VIPER", Vector2(830, 18), 26, Color(0.4, 0.65, 1))
	_bar(layer, Vector2(28, 52), Color(0.85, 0.2, 0.18))
	_bar(layer, Vector2(632, 52), Color(0.2, 0.45, 0.95))
	_label(layer, "GODOT WRITE-MOVIE ROUTE PROOF - real 2k26rig models - not gameplay",
		Vector2(180, 500), 20, Color(1, 1, 1))

func _label(parent: Node, text: String, pos: Vector2, size: int, col: Color) -> void:
	var l := Label.new()
	l.text = text
	l.position = pos
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0))
	l.add_theme_constant_override("shadow_offset_x", 2)
	l.add_theme_constant_override("shadow_offset_y", 2)
	parent.add_child(l)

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

func _place_cam(time: float) -> void:
	# Slow orbit, models stay large in frame.
	var ang := deg_to_rad(-18.0 + 36.0 * clamp(time / 6.0, 0.0, 1.0))
	var dist := 4.6
	cam.position = Vector3(sin(ang) * dist, 1.75, cos(ang) * dist)
	cam.look_at(Vector3(0.0, 0.95, 0.0), Vector3.UP)

func _process(delta: float) -> void:
	t += delta
	_place_cam(t)
	if t >= 6.0:
		print("route proof done t=", t)
		get_tree().quit(0)
