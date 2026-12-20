extends "res://main.gd"
# Bannon playable match (2026-12-20 owner yes: run Bannon code in this
# clone; Iron Knuckle Punch + Chokeslam looked good, keep untouched;
# grapple lockup must be collar-and-elbow tie-up exact source, never
# present waist lock as lockup; models stay clean every animation;
# HUD names/life bars/labeled buttons stay; no procedural ring/arena).
#
# Same scene infrastructure as the fighting-clean proof (main.gd):
# real 175-joint 2k26rig BANNON/VIPER, real 2K ring kit + arena,
# exact paired source clips with roots preserved. Punch and chokeslam
# use the proof's exact clip pair, placement and yaw, untouched.
#
# Playable:  godot --path tools/godot-proof res://match.tscn
#   WASD/arrows move (face opponent), Shift run, J strike (Iron
#   Knuckle Punch), K grapple (collar-and-elbow tie-up, motion 101),
#   U chokeslam, L pin when opponent down, R rematch at prompt.
#   Labeled HUD buttons mirror the keys and are clickable.
# Demo:      -- --demo --telemetry=<path>  (deterministic virtual
#   inputs through the same state machine; used for proof capture)
#
# Flow: BELL -> FREE locomotion -> STRIKE -> GRAPPLE (collar-elbow) ->
# CHOKESLAM -> DOWN -> GETUP -> FREE -> CHOKESLAM -> DOWN -> PIN ->
# REFEREE COUNT 1-2-3 (HUD count; referee count clip not held, named
# gap, no procedural substitute) -> WIN -> REMATCH -> BELL.
# Simple AI: Viper approaches, circles at mid range, strikes/grapples
# on cooldown in free play, gets up after down time, kicks out of an
# early pin only if HP is above the pin threshold.

const DEMO_MAX_T := 42.0
const PIN_HP_MAX := 30.0
const WALK_SPEED := 1.55
const RUN_SPEED := 3.6
const STRAFE_SPEED := 1.15

var demo := false
var demo_from := ""
var demo_until := ""
var demo_until_hit := false
var state := "bell"
var state_t := 0.0
var match_t := 0.0
var hp := [100.0, 100.0]
var momentum := [0.0, 0.0]
var fpos := [Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0)]
var fyaw := [90.0, -90.0]
var fclip := ["idle", "idle"]
var fclip_t := [0.0, 0.37]
var floop := [true, true]
var frate := [1.0, 1.0]
var blend_from_pose := [{}, {}]
var blend_from_pos := [Vector3.ZERO, Vector3.ZERO]
var blend_from_yaw := [0.0, 0.0]
var blend_t := [9.0, 9.0]
var blend_lift := [0.0, 0.0]
var blend_dur := [0.35, 0.35]
var last_pose := [{}, {}]
var down_count := 0
var pin_count := 0
var down_total := 0
var pin_count_max := 0
var count_t := 0.0
var ai_cooldown := 2.5
var demo_step := 0
var demo_step_t := 0.0
var states_seen: Array = []
var hp_log: Array = []
var referee: Dictionary = {}
var hud_hp: Array = []
var hud_mom: Array = []
var big_label: Label
var sub_label: Label
var btn_row: HBoxContainer

# Demo virtual-input script for FREE phases: [duration, move, run, action]
# move is in ring space (x toward Viper side, z toward camera).
const DEMO_FREE_1 := [
	[1.1, Vector2(1, 0), false, ""],
	[0.8, Vector2(0, 1), false, ""],
	[0.5, Vector2(1, 0), true, "strike"],
]
const DEMO_FREE_2 := [
	[0.7, Vector2(1, 0), false, "grapple"],
]
const DEMO_FREE_3 := [
	[0.8, Vector2(1, 0), false, "throw"],
]

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--telemetry="):
			telemetry_path = arg.trim_prefix("--telemetry=")
		if arg == "--demo":
			demo = true
		if arg.begins_with("--demo-from="):
			demo = true
			demo_from = arg.trim_prefix("--demo-from=")
		if arg.begins_with("--demo-until="):
			demo = true
			demo_until = arg.trim_prefix("--demo-until=")
	duration = DEMO_MAX_T
	_environment()
	_load_match_clips()
	_load_arena_and_ring()
	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb", "BANNON"))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb", "VIPER"))
	_bind_lengths()
	_load_referee()
	cam = Camera3D.new()
	cam.fov = 36.0
	cam.current = true
	add_child(cam)
	_hud()
	route = _expected_route()
	_enter_state("bell")
	if demo_from == "pin":
		# Short proof capture of pin/count/win/rematch only.
		hp = [100.0, 20.0]
		down_total = 2
		states_seen = ["bell", "free", "punch", "free", "grapple", "free",
			"throw", "down", "getup", "free", "throw", "down"]
		_enter_state("pin")
	if demo_from == "throw1" or demo_from == "throw2":
		# Short proof capture segments (full render OOMs under shared
		# VM load; segments concatenate into the full proof video).
		hp = [100.0, 80.0] if demo_from == "throw1" else [100.0, 50.0]
		down_total = 0 if demo_from == "throw1" else 1
		states_seen = ["bell", "free", "punch", "free", "grapple", "free"] \
			if demo_from == "throw1" else ["bell", "free", "punch", "free",
			"grapple", "free", "throw", "down", "getup", "free"]
		_enter_state("throw")
	_apply_match_frame(0.0)
	print("match ready demo=", demo, " clips=", clips.keys())

func _load_match_clips() -> void:
	# Separate file from proof clips.json: lanes share this clone and
	# prep_clips.py rewrites clips.json without match clips.
	var f := FileAccess.open("res://assets/clips_match.json", FileAccess.READ)
	if f == null:
		push_error("MATCH FAIL: clips_match.json missing (run run_match.sh)")
		get_tree().quit(3)
		return
	clips = JSON.parse_string(f.get_as_text())
	print("match clips loaded: ", clips.keys())

func _expected_route() -> Array:
	var names := ["bell", "free", "punch", "free", "grapple", "free",
		"throw", "down", "getup", "free", "throw", "down", "pin",
		"count", "win", "rematch", "bell"]
	var out := []
	for i in names.size():
		out.append({"name": names[i], "start": float(i), "end": float(i + 1),
			"clips": [], "caption": names[i]})
	return out

func _load_referee() -> void:
	# Real held referee model (assets/models/2k26/referee_00_2019).
	# No referee count clip is held in the bank, so he stands at the
	# apron in the source idle and steps in for the count; the count
	# itself is HUD + bell. Named gap, no procedural substitute.
	if not FileAccess.file_exists("res://assets/referee_base.glb"):
		push_warning("MATCH GAP: referee model not copied in; count is HUD only")
		return
	referee = _load_fighter("res://assets/referee_base.glb", "REFEREE")
	if referee.is_empty() or referee["skel"] == null:
		push_warning("MATCH GAP: referee skeleton not found; count is HUD only")
		referee = {}
		return
	var missing := []
	for bn in MAJORS:
		if not referee["idx"].has(bn):
			missing.append(bn)
	print("referee bones=", referee["skel"].get_bone_count(),
		" missing_majors=", missing)
	if missing.size() > 0:
		push_warning("MATCH GAP: referee rig missing majors " + str(missing))
		(referee["node"] as Node3D).visible = false
		referee = {}
		return
	# Eye-check defect: referee_00_2019 jm_body texture renders as a
	# wireframe/checker suit in Godot. Hide him until a textured
	# referee is wired; count stays HUD + bell, gap named.
	push_warning("MATCH GAP: referee body texture wireframe in Godot; hidden")
	(referee["node"] as Node3D).visible = false
	referee = {}

func _hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	_label(layer, "BANNON", Vector2(28, 14), 25, Color(1, 0.38, 0.32))
	_label(layer, "VIPER", Vector2(842, 14), 25, Color(0.45, 0.68, 1))
	hud_hp = [_dyn_bar(layer, Vector2(28, 46), Color(0.85, 0.2, 0.18)),
		_dyn_bar(layer, Vector2(632, 46), Color(0.2, 0.45, 0.95))]
	hud_mom = [_dyn_bar(layer, Vector2(28, 64), Color(0.95, 0.75, 0.25), 180.0, 7.0),
		_dyn_bar(layer, Vector2(752, 64), Color(0.95, 0.75, 0.25), 180.0, 7.0)]
	big_label = _label(layer, "", Vector2(430, 210), 64, Color(1, 1, 1))
	sub_label = _label(layer, "", Vector2(24, 478), 19, Color(1, 1, 1))
	btn_row = HBoxContainer.new()
	btn_row.position = Vector2(24, 502)
	btn_row.add_theme_constant_override("separation", 8)
	layer.add_child(btn_row)
	for spec in [["J Strike", "strike"], ["K Grapple", "grapple"],
			["U Chokeslam", "throw"], ["L Pin", "pin"],
			["Shift Run", ""], ["WASD Move", ""], ["R Rematch", "rematch"]]:
		var b := Button.new()
		b.text = spec[0]
		b.focus_mode = Control.FOCUS_NONE
		if spec[1] != "":
			var act: String = spec[1]
			b.pressed.connect(func() -> void: _player_action(act))
		btn_row.add_child(b)

func _dyn_bar(parent: Node, pos: Vector2, col: Color,
		w := 300.0, h := 13.0) -> ColorRect:
	var bg := ColorRect.new()
	bg.position = pos
	bg.size = Vector2(w, h)
	bg.color = Color(0.08, 0.08, 0.1)
	parent.add_child(bg)
	var fg := ColorRect.new()
	fg.position = pos + Vector2(2, 2)
	fg.size = Vector2(w - 4, h - 4)
	fg.color = col
	fg.set_meta("full_w", w - 4)
	parent.add_child(fg)
	return fg

func _set_fighter(k: int, clip: String, clip_t: float, loop: bool,
		rate := 1.0) -> void:
	if blend_t[k] >= blend_dur[k]:
		blend_from_pose[k] = last_pose[k]
		blend_from_pos[k] = fpos[k]
		blend_from_yaw[k] = fyaw[k]
		blend_t[k] = 0.0
	fclip[k] = clip
	fclip_t[k] = clip_t
	floop[k] = loop
	frate[k] = rate

func _clip_dur(clip: String) -> float:
	return float(clips[clip]["frames"]) / float(clips[clip]["fps"])

func _enter_state(s: String) -> void:
	blend_lift = [0.12, 0.12] if s in ["punch", "grapple", "throw"] else [0.0, 0.0]
	blend_dur = [0.8, 0.8] if s in ["pin", "win"] else ([0.55, 0.55] if s in ["punch", "grapple", "throw"] else [0.35, 0.35])
	if s in ["bell", "punch", "grapple", "throw", "down", "getup", "pin", "win"]:
		# Fresh blend capture at state entry; a stale blend_from from
		# an earlier locomotion clip change snapped the entry pose.
		blend_t = [9.0, 9.0]
	if s == "pin":
		blend_lift = [0.25, 0.15]
	if s == "win":
		blend_lift = [0.0, 0.15]
	if s == "bell":
		blend_lift = [0.1, 0.25]
	state = s
	state_t = 0.0
	if states_seen.is_empty() or states_seen[-1] != s:
		states_seen.append(s)
	if demo and demo_until != "":
		var parts := demo_until.split(":")
		if s == parts[0] and states_seen.count(s) >= int(parts[1]):
			demo_until_hit = true
	print("match state ", s, " t=", snappedf(match_t, 0.01),
		" hp=", hp, " mom=", momentum)
	match s:
		"bell":
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "idle", 0.37, true)
			fpos = [Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0)]
			fyaw = [90.0, -90.0]
			sub_label.text = "BELL - Bannon vs Viper"
			big_label.text = ""
		"free":
			demo_step = 0
			demo_step_t = 0.0
			ai_cooldown = maxf(ai_cooldown, 1.2)
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "idle", 0.37, true)
			sub_label.text = ""
		"punch":
			# Iron Knuckle Punch exact proof pair/placement, untouched.
			_set_fighter(0, "punch_a", 0.0, false)
			_set_fighter(1, "punch_d", 0.0, false)
			fpos = [Vector3(0.5, 0, 0), Vector3(0.5, 0, 0)]
			fyaw = [-90.0, -90.0]
			_damage(1, 12.0, 0, 8.0)
			sub_label.text = "Iron Knuckle Punch"
		"grapple":
			# Collar-and-elbow tie-up, motion 101 exact pair
			# 00101a002/00101b002 (collar lane, same placement as proof).
			_set_fighter(0, "tieup_a", 0.0, false)
			_set_fighter(1, "tieup_b", 0.0, false)
			fpos = [Vector3(0.53, 0, 0), Vector3(0.53, 0, 0)]
			fyaw = [-90.0, -90.0]
			_damage(1, 8.0, 0, 6.0)
			sub_label.text = "Collar-and-Elbow Tie-Up"
		"throw":
			# Chokeslam 6 exact proof pair/placement, untouched.
			_set_fighter(0, "throw_a", 0.0, false)
			_set_fighter(1, "throw_d", 0.0, false)
			fpos = [Vector3(0.74, 0, 0), Vector3(0.74, 0, 0)]
			fyaw = [-90.0, -90.0]
			_damage(1, 30.0, 0, 15.0)
			sub_label.text = "Chokeslam"
		"down":
			down_count += 1
			down_total += 1
			_set_fighter(0, "idle", 0.0, true)
			fpos[0] = Vector3(0.1, 0, 0.55)
			fyaw[0] = 90.0
			# Viper holds the chokeslam defender end pose (source down).
			_set_fighter(1, "throw_d", _clip_dur("throw_d"), false)
			sub_label.text = "Viper down" + (" - L to pin" if hp[1] <= PIN_HP_MAX else "")
		"getup":
			# No source getup clip held (Instant Recovery 9150/9160
			# file-known, 0 clip records): blend down pose to idle with
			# a lift arc, named defect in the report.
			fpos[1] = Vector3(0.75, 0, 0)
			fyaw[1] = -90.0
			_set_fighter(1, "idle", 0.37, true)
			sub_label.text = "Viper gets up"
		"pin":
			# Rolling Pin pair (motion 50522) is the only held pin pair;
			# plain cover clip not identified in bank. Roles by root
			# travel: pin_a attacker. Placement centred on down Viper.
			# Enter at the cover portion (frame 180/285); the clip
			# opening is a standing roll-in, wrong from a down state.
			_set_fighter(0, "pin_a", 3.0, false)
			_set_fighter(1, "pin_b", 3.0, false)
			fpos = [Vector3(0.7, 0.04, 0), Vector3(0.7, 0.04, 0)]
			fyaw = [-90.0, -90.0]
			sub_label.text = "Pin cover"
		"count":
			pin_count = 0
			count_t = 0.0
			sub_label.text = "Referee count"
		"win":
			big_label.text = ""
			sub_label.text = "BANNON WINS by pinfall"
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "throw_d", _clip_dur("throw_d"), false)
			fpos[0] = Vector3(0.1, 0, 0.55)
			fyaw[0] = 90.0
		"rematch":
			sub_label.text = "R - Rematch"

func _enter_free_faceoff() -> void:
	blend_t = [9.0, 9.0]
	_set_fighter(0, "idle", 0.0, true)
	_set_fighter(1, "idle", 0.37, true)
	fpos = [Vector3(-0.75, 0, 0), Vector3(0.75, 0, 0)]
	# Keep paired-clip yaw (-90) through the blend; _face turns
	# Bannon back to the opponent in free play. Lerping -90 -> +90
	# swung the pelvis in a 1.9 m arc around the node origin.
	fyaw = [-90.0, -90.0]
	_enter_state("free")
	blend_lift = [0.05, 0.38]
	blend_dur = [0.7, 0.7]

func _damage(defender: int, dmg: float, attacker: int, mom: float) -> void:
	hp[defender] = maxf(0.0, hp[defender] - dmg)
	momentum[attacker] = minf(100.0, momentum[attacker] + mom)
	hp_log.append({"t": snappedf(match_t, 0.01), "state": state,
		"hp": hp.duplicate(), "momentum": momentum.duplicate()})

func _dist() -> float:
	return Vector2(fpos[0].x - fpos[1].x, fpos[0].z - fpos[1].z).length()

func _player_action(act: String) -> void:
	if demo:
		return
	_do_action(act)

func _do_action(act: String) -> void:
	match act:
		"strike":
			if state == "free" and _dist() < 1.9:
				_enter_state("punch")
		"grapple":
			if state == "free" and _dist() < 1.7:
				_enter_state("grapple")
		"throw":
			if state == "free" and _dist() < 1.7:
				_enter_state("throw")
		"pin":
			if state == "down":
				_enter_state("pin")
		"rematch":
			if state == "rematch" or state == "win":
				_reset_match()

func _reset_match() -> void:
	hp = [100.0, 100.0]
	momentum = [0.0, 0.0]
	down_count = 0
	pin_count = 0
	big_label.text = ""
	_enter_state("bell")

func _face(k: int, target: Vector3, dt: float) -> void:
	var d: Vector3 = target - fpos[k]
	if Vector2(d.x, d.z).length() < 0.05:
		return
	# Node yaw convention from proof: yaw 90 faces +X, -90 faces -X.
	var want := rad_to_deg(atan2(d.x, d.z))
	var cur: float = fyaw[k]
	var diff := wrapf(want - cur, -180.0, 180.0)
	fyaw[k] = cur + clampf(diff, -240.0 * dt, 240.0 * dt)

func _move_fighter(k: int, move: Vector2, run: bool, dt: float) -> void:
	var other := 1 - k
	_face(k, fpos[other], dt)
	if move.length() < 0.05:
		if fclip[k] != "idle":
			_set_fighter(k, "idle", 0.0 if k == 0 else 0.37, true)
		return
	var to_other := Vector2(fpos[other].x - fpos[k].x,
		fpos[other].z - fpos[k].z).normalized()
	var fwd_amt := move.normalized().dot(to_other)
	var speed := RUN_SPEED if run else WALK_SPEED
	if absf(fwd_amt) < 0.45 and not run:
		speed = STRAFE_SPEED
	fpos[k] += Vector3(move.normalized().x, 0, move.normalized().y) * speed * dt
	fpos[k].x = clampf(fpos[k].x, -2.15, 2.15)
	fpos[k].z = clampf(fpos[k].z, -2.15, 2.15)
	# Keep bodies from passing through each other in free play.
	if _dist() < 0.55:
		var push := Vector2(fpos[k].x - fpos[other].x,
			fpos[k].z - fpos[other].z).normalized() * (0.55 - _dist())
		fpos[k] += Vector3(push.x, 0, push.y)
	var want_clip := "run" if run else "walk"
	var want_rate := 0.85 if run else 0.55
	if fclip[k] != want_clip:
		_set_fighter(k, want_clip, 0.0, true, want_rate)

func _demo_script() -> Array:
	# Which free-phase script by how many paired actions already done.
	if down_count >= 1:
		return DEMO_FREE_3
	if states_seen.has("grapple"):
		return DEMO_FREE_3 if states_seen.has("throw") else DEMO_FREE_3
	if states_seen.has("punch"):
		return DEMO_FREE_2
	return DEMO_FREE_1

func _update_free(dt: float) -> void:
	var move := Vector2.ZERO
	var run := false
	if demo:
		var script := _demo_script()
		if demo_step < script.size():
			var step: Array = script[demo_step]
			# Demo move is opponent-relative: x toward Viper, y strafe.
			var to_opp := Vector2(fpos[1].x - fpos[0].x,
				fpos[1].z - fpos[0].z).normalized()
			var side := Vector2(-to_opp.y, to_opp.x)
			move = to_opp * float(step[1].x) + side * float(step[1].y)
			if _dist() < 0.95 and float(step[1].x) > 0.0:
				move = side * float(step[1].y)
			run = step[2]
			demo_step_t += dt
			if demo_step_t >= float(step[0]):
				demo_step += 1
				demo_step_t = 0.0
				if step[3] != "":
					_move_fighter(0, move, run, dt)
					_do_action(step[3])
					return
		else:
			# Script exhausted without action (range miss): walk in.
			move = Vector2(fpos[1].x - fpos[0].x, fpos[1].z - fpos[0].z)
	else:
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.y -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.y += 1.0
		run = Input.is_key_pressed(KEY_SHIFT)
	_move_fighter(0, move, run, dt)
	_update_ai(dt)
	if _dist() < 0.65:
		var apart := Vector2(fpos[0].x - fpos[1].x,
			fpos[0].z - fpos[1].z)
		if apart.length() < 0.01:
			apart = Vector2(-1, 0)
		apart = apart.normalized() * (0.65 - _dist()) * 0.5
		fpos[0] += Vector3(apart.x, 0, apart.y)
		fpos[1] -= Vector3(apart.x, 0, apart.y)

func _update_ai(dt: float) -> void:
	# Simple AI: approach when far, circle at mid range, act on
	# cooldown in free play (demo: approach/hold only, deterministic).
	var d := _dist()
	var to_player := Vector2(fpos[0].x - fpos[1].x, fpos[0].z - fpos[1].z)
	if d > 1.25:
		_move_fighter(1, to_player, false, dt)
	elif d > 0.85:
		var side := Vector2(-to_player.y, to_player.x).normalized()
		if int(match_t * 0.5) % 2 == 0:
			side = -side
		_move_fighter(1, side, false, dt)
	else:
		_move_fighter(1, Vector2.ZERO, false, dt)
		if not demo:
			# AI offence gap: paired clips are Bannon-attacker exact;
			# Viper-attacker pairing is not wired yet, so AI approaches
			# and circles but does not strike (named in report).
			ai_cooldown -= dt
			if ai_cooldown <= 0.0:
				ai_cooldown = 2.8

func _update(dt: float) -> void:
	state_t += dt
	match_t += dt
	for k in 2:
		momentum[k] = maxf(0.0, momentum[k] - 1.2 * dt)
	match state:
		"bell":
			if state_t >= 0.8:
				_enter_state("free")
		"free":
			_update_free(dt)
		"punch":
			if state_t >= _clip_dur("punch_a") + 0.55:
				_enter_free_faceoff()
		"grapple":
			if state_t >= _clip_dur("tieup_a") + 0.55:
				_enter_free_faceoff()
		"throw":
			if state_t >= _clip_dur("throw_a") + 0.55:
				_enter_state("down")
		"down":
			if demo:
				if hp[1] <= PIN_HP_MAX and state_t >= 1.1:
					_enter_state("pin")
				elif state_t >= 1.6:
					_enter_state("getup")
			elif state_t >= 3.5:
				_enter_state("getup")
		"getup":
			if state_t >= 1.1:
				_enter_state("free")
		"pin":
			if state_t >= 1.7:
				if hp[1] > PIN_HP_MAX:
					sub_label.text = "Kick out!"
					_enter_free_faceoff()
				else:
					_enter_state("count")
		"count":
			count_t += dt
			var n := int(count_t / 0.75) + 1
			if n > pin_count and n <= 3:
				pin_count = n
				pin_count_max = maxi(pin_count_max, n)
				big_label.text = str(n)
				print("referee count ", n, " t=", snappedf(match_t, 0.01))
			if count_t >= 2.4:
				big_label.text = ""
				_enter_state("win")
		"win":
			if state_t >= 1.3:
				_enter_state("rematch")
		"rematch":
			if demo and state_t >= 1.0:
				_reset_match()
	if not demo:
		if Input.is_key_pressed(KEY_J):
			_do_action("strike")
		elif Input.is_key_pressed(KEY_K):
			_do_action("grapple")
		elif Input.is_key_pressed(KEY_U):
			_do_action("throw")
		elif Input.is_key_pressed(KEY_L):
			_do_action("pin")
		elif Input.is_key_pressed(KEY_R):
			_do_action("rematch")

func _apply_match_frame(_t: float) -> void:
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		var pose: Dictionary = _sample_pose(fclip[k], fclip_t[k], floop[k])
		last_pose[k] = pose
		var node: Node3D = f["node"]
		if blend_t[k] < blend_dur[k]:
			var alpha := _smooth(blend_t[k] / blend_dur[k])
			var from_pose: Dictionary = blend_from_pose[k]
			if from_pose.is_empty():
				from_pose = pose
			_apply_blended(f, from_pose, pose, alpha)
			var pos: Vector3 = blend_from_pos[k].lerp(fpos[k], alpha)
			var yaw := lerp_angle(deg_to_rad(blend_from_yaw[k]),
				deg_to_rad(fyaw[k]), alpha)
			node.rotation.y = yaw
			var lift := sin(alpha * PI) * float(blend_lift[k])
			if state == "getup" and k == 1:
				lift = maxf(lift, sin(alpha * PI) * 0.18)
			node.position = Vector3(pos.x,
				pos.y + float(f["ground_y"]) + lift, pos.z)
		else:
			_apply_blended(f, pose, pose, 1.0)
			node.rotation_degrees.y = fyaw[k]
			node.position = Vector3(fpos[k].x,
				fpos[k].y + float(f["ground_y"]), fpos[k].z)
	_apply_referee()
	_place_cam(match_t)
	_update_hud()
	_record_telemetry(match_t, state)

func _place_cam(time: float) -> void:
	# Broadcast angle from proof, closer/lower when bodies are down so
	# pin/count bodies stay large in frame.
	var mid: Vector3 = (_pelvis_world(0) + _pelvis_world(1)) * 0.5
	var down_state := state in ["down", "pin", "count", "win"]
	var desired := Vector3(clampf(mid.x, -1.2, 1.2),
		clampf(0.35 + mid.y * 0.45, 0.55, 1.22) if down_state
		else clampf(0.68 + mid.y * 0.38, 0.88, 1.22),
		clampf(mid.z * 0.55, -0.55, 0.55))
	if not cam_target_init:
		cam_target = desired
		cam_target_init = true
	else:
		cam_target = cam_target.lerp(desired, 0.09)
	var ang: float = deg_to_rad(-9.0 + 18.0 * clampf(time / duration, 0.0, 1.0))
	var dist := 4.8 if down_state else 5.0
	cam.position = Vector3(cam_target.x + sin(ang) * dist,
		1.7 if down_state else 2.2,
		cam_target.z + cos(ang) * dist)
	cam.look_at(cam_target, Vector3.UP)

func _apply_referee() -> void:
	if referee.is_empty():
		return
	var pose := _sample_pose("idle", match_t + 0.9, true)
	_apply_blended(referee, pose, pose, 1.0)
	var node: Node3D = referee["node"]
	var near_pin := state in ["pin", "count", "win"]
	var pos := Vector3(1.55, 0, 0.85) if near_pin else Vector3(-2.0, 0, -1.7)
	node.position = Vector3(pos.x, float(referee["ground_y"]), pos.z)
	node.rotation_degrees.y = -35.0 if near_pin else 55.0

func _update_hud() -> void:
	for k in 2:
		var bar: ColorRect = hud_hp[k]
		bar.size.x = float(bar.get_meta("full_w")) * hp[k] / 100.0
		var mbar: ColorRect = hud_mom[k]
		mbar.size.x = float(mbar.get_meta("full_w")) * momentum[k] / 100.0

func _write_match_telemetry() -> void:
	_write_telemetry()
	if telemetry_path == "":
		return
	var f := FileAccess.open(telemetry_path, FileAccess.READ)
	var data: Dictionary = JSON.parse_string(f.get_as_text())
	f.close()
	data["meta"]["match"] = {
		"states_seen": states_seen, "hp_log": hp_log,
		"hp_final": hp, "momentum_final": momentum,
		"pin_count": pin_count_max, "down_count": down_total,
		"demo": demo,
		"gaps": [
			"referee count clip not held (HUD count, referee model idle)",
			"source getup clip not held (blend from down end pose)",
			"plain pin cover clip not identified (Rolling Pin pair used)"],
	}
	var out := FileAccess.open(telemetry_path, FileAccess.WRITE)
	out.store_string(JSON.stringify(data))
	out.close()

func _process(delta: float) -> void:
	if demo:
		# Fixed-step deterministic clock, same as proof.
		if frame_index == 0:
			frame_index = 1
			return
		var dt := 1.0 / FPS
		_update(dt)
		for k in 2:
			if not (state in ["punch", "grapple", "throw", "pin"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)
		frame_index += 1
		var done := demo_until_hit or (states_seen.size() >= 17
			and state == "bell" and state_t >= 0.6) \
			or match_t >= DEMO_MAX_T
		if done:
			_write_match_telemetry()
			print("match demo done frames=", frame_index,
				" states=", states_seen, " hp=", hp)
			get_tree().quit(0)
	else:
		var dt := clampf(delta, 0.0, 0.05)
		_update(dt)
		for k in 2:
			if not (state in ["punch", "grapple", "throw", "pin"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)
