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
#   I combo (Bionic Elbow 2, motion 50769), U chokeslam,
#   O finisher (Discus Clothesline Combo, motion 50487, momentum >= 30),
#   L pin when opponent down, R rematch at prompt. On screen
#   (owner Dec 20/21 restore original layout): LEFT virtual stick
#   (touch/mouse drag; full tilt = run) + RIGHT labeled round
#   button cluster (Strike/Grapple/Combo/Chokeslam/Finisher/Pin/
#   Run-hold/Rematch/Prematch), unified with WASD/arrows+Shift+
#   J/K/I/U/O/L/R/P through _update_free and _player_action ->
#   _do_action. HUD names/HP/momentum bars + referee count stay;
#   caption text dump (sub_label) hidden. Grapple/throw
#   reversal success plays the exact Kick Reversal - Holding Foot
#   pair (motion 825), replacing the old escape-to-faceoff.
#   Stick knob + cluster buttons mirror live input (keyboard and
#   demo virtual input included) so proof video shows them working.
# Demo:      -- --demo --telemetry=<path>  (deterministic virtual
#   inputs through the same state machine; used for proof capture)
#
# Flow: ENTRANCE Bannon (aisle walk motion50 + pose motion17 +
# held bannon_theme) -> ENTRANCE Viper (held theme_2k26_02) ->
# BELL (held bell_1) -> FREE -> STRIKE REVERSED (exact Reversal -
# Venom Strike pair motion 41) -> FREE -> STRIKE (Iron Knuckle,
# untouched) -> FREE -> GRAPPLE (collar-and-elbow motion 101) -> FREE ->
# CHOKESLAM 6 (Bannon, untouched) -> DOWN -> GETUP (exact motion 70
# 894EAF0D) -> FREE -> COMBO (Bionic Elbow 2 motion 50769) -> FREE -> GRAPPLE REVERSED (exact Kick Reversal -
# Holding Foot motion 825, replaces escape) -> FREE -> CHOKESLAM
# (VIPER attacker variant: same exact pair, roles swapped) -> DOWN
# -> GETUP -> FREE -> FINISHER (Discus Clothesline Combo motion 50487, A/D corrected) -> DOWN ->
# PIN (exact plain cover motion 153) -> REFEREE COUNT 1-2-3 (slap
# 80269446) -> WIN -> REMATCH -> BELL. Crowd/referee/arena visuals.
# Simple AI: Viper approaches, circles, strikes/grapples/combos/
# chokeslams/finishers (momentum-gated)
# as attacker on cooldown in free play, pins a down low-HP Bannon,
# gets up after down time, kicks out of an early pin if HP is high.
#
# Integrate lane A (2026-12-20): M-Endorphin physics modules be1f1f4
# (src/modules/BANNON_MENDO_*.js, ported in mendo_physics.gd) wired
# INTO this playable match, plus visuals 1504690 crowd 64 / referee /
# single-owner lighting via main.gd _load_referee_and_crowd +
# _environment. Physics decides, source clips stay exact: velocity
# variant scales momentum, reversal windows are attempted before
# contact (demo: first punch reversed by exact pair clip, later draws
# fail, collar-elbow/punch/chokeslam segments untouched),
# ground branch + tired sell + surface slide/earned yaw decide the
# down sell and duration. Physics roles follow the attacker/defender
# pair (Viper-attacker chokeslam included). Created branches and
# estimates labelled as such.

const Mendo := preload("res://mendo_physics.gd")
const DEMO_MAX_T := 130.0  # entrances+prematch + full move route
const PIN_HP_MAX := 30.0
const WALK_SPEED := 1.55
const RUN_SPEED := 3.6
const STRAFE_SPEED := 1.15

var demo := false
var demo_from := ""
var demo_until := ""
var demo_until_hit := false
var state := "prematch"
var announcer_pos := Vector3(0, 0, 1.05)
var ref_override_pose := {}
var ref_blend := 1.0
var ref_yaw := 45.0
var announcer_yaw := 0.0
var ref_lift := 0.0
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
var blend_lift := [0.0, 0.0]  # Lane D: lift retired, always 0 (collision only, no pose lift)
var blend_from_pelvis := [Vector3.ZERO, Vector3.ZERO]
var blend_dur := [0.35, 0.35]
var blend_capture_next := [true, true]  # state-entry blends only; locomotion clip changes never chain blend_alpha
var last_pose := [{}, {}]
var down_count := 0
var pin_count := 0
var down_total := 0
var pin_count_max := 0
var count_t := 0.0
var ai_cooldown := 2.5
var demo_step := 0
var demo_step_t := 0.0
var demo_pending := ""  # scripted action waiting for range (in-place faceoff distances vary)
var states_seen: Array = []
var hp_log: Array = []
var physics_events: Array = []
var physics_self_test: Dictionary = {}
var approach_speed := 1.55
var approach_speeds := [1.55, 1.55]
var last_impulse_scale := 1.0
var move_count := 0
var down_dur := 1.6
var down_slide_m := 0.0
var down_slide_dir := 1.0
var down_yaw_deg := 0.0
var down_from_pos := Vector3.ZERO
var down_from_yaw := 0.0
var defender_tired := false
var attacker := 0  # 0 Bannon, 1 Viper (paired/down/pin roles)
var pair_sgn := 1.0  # paired-clip orientation by current sides
var down_clip := "throw_d"  # defender end-pose clip held in down
var down_pelvis := Vector3(0.75, 0, 1.15)  # world down-body pelvis
# Defender clip root end (local x,z) for down pelvis placement:
# throw_d 91AE3AAD root end (1.146,-0.011), finisher_d EAC96CD4
# root end (0.087,-0.247); world x = node_x - sgn*local_z,
# world z = node_z + local_x at paired yaw -90*sgn.
const DOWN_ROOT_END := {"throw_d": Vector2(1.146, -0.011),
	"finisher_d": Vector2(0.087, -0.247)}
var down_who := 1
var ref_pos := Vector3(-1.55, 0, -1.55)
var ref_last_t := 0.0
var ai_act_idx := 0
const NAMES := ["Bannon", "Viper"]
var hud_hp: Array = []
var hud_mom: Array = []
var big_label: Label
var sub_label: Label
var stick_base: Panel
var stick_knob: Panel
var stick_center := Vector2(104, 448)
var stick_radius := 54.0
var stick_vector := Vector2.ZERO  # screen space, x right y down, |v|<=1
var stick_active_id := -999  # touch index, -1 mouse, -999 none
var run_held := false  # right-cluster Run button held (touch/mouse)
var cluster_btns := {}
var btn_flash := {}
var input_events: Array = []
var input_source := "demo-virtual"
var stick_max_mag := 0.0
var stick_run_frames := 0
var stick_move_frames := 0
var demo_stick_input := Vector2.ZERO  # raw demo virtual-stick push
var plate_bg: ColorRect
var plate_name: Label
var plate_sub: Label
var tron_label: Label3D
var audio_players := {}
var audio_events: Array = []
var crowd_clock := 0.0
var entrance_who := 0
var last_node_yaw := [0.0, 0.0]
var last_node_yaw_init := [false, false]
const ENTRANCE_DUR := 7.4  # phase3 aisle->bell 5.14m at walk speed (was 1.0s = 5.1m/s glide)
const AISLE_START := Vector3(2.5, -1.067, -7.6)
const AISLE_RINGSIDE := Vector3(2.5, -1.067, -3.4)
const AISLE_WAIT := Vector3(3.6, -1.067, -7.6)

# Demo virtual-input script for FREE phases: [duration, move, run, action]
# move is in ring space (x toward Viper side, z toward camera).
const DEMO_FREE_1 := [
	[1.1, Vector2(1, 0), false, ""],
	[0.8, Vector2(0, 0), false, ""],  # hold, face opponent (no orbit strafe)
	[0.5, Vector2(1, 0), true, "strike"],
]
const DEMO_FREE_2 := [
	[1.5, Vector2(1, 0), false, "strike"],
]
const DEMO_FREE_3 := [
	[0.7, Vector2(1, 0), false, "grapple"],
]
const DEMO_FREE_4 := [
	[0.8, Vector2(1, 0), false, "throw"],
]
const DEMO_FREE_5 := [
	[0.8, Vector2(1, 0), false, "combo"],
]
# 6th free phase: grapple attempt, Viper reverses it (exact pair).
const DEMO_FREE_6 := [
	[1.6, Vector2(1, 0), false, "grapple"],
]
# 7th free phase: Bannon holds, Viper AI attacks (attacker variant).
const DEMO_FREE_7 := [
	[6.0, Vector2(0, 0), false, ""],
]
const DEMO_FREE_8 := [
	[0.8, Vector2(1, 0), false, "finisher"],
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
		if arg == "--orbit-light":
			orbit_light = true
	duration = DEMO_MAX_T
	_environment()
	_load_match_clips()
	if not orbit_light:
		_load_arena_and_ring()
	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb", "BANNON"))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb", "VIPER"))
	_bind_lengths()
	# Visuals 1504690 into the playable: real referee_00_2019 +
	# crowd 64 (textured audience), posed every frame below.
	# Lighting is main.gd _environment() single-owner rig, above.
	if not orbit_light:
		_load_referee_and_crowd()
	physics_self_test = Mendo.self_test()
	print("mendo physics self_test pass=", physics_self_test["pass"],
		" fresh=", physics_self_test["fresh_branch"],
		" wrecked=", physics_self_test["wrecked_branch"])
	if not physics_self_test["pass"]:
		push_error("MATCH FAIL: mendo physics self-test")
		get_tree().quit(3)
	cam = Camera3D.new()
	cam.fov = 36.0
	cam.current = true
	add_child(cam)
	_hud()
	_load_audio()
	route = _expected_route()
	_enter_state("entrance0", 0)
	# Short proof capture segments (full render OOMs under shared VM
	# load; segments concatenate into the full proof video). Presets
	# carry the exact hp/states the full demo would have at that point.
	if demo_from == "pin":
		hp = [62.0, 6.0]
		down_total = 3
		states_seen = ["bell", "free", "punch", "reversal", "free", "punch",
			"free", "grapple", "free", "throw", "down", "getup", "free",
			"combo", "free", "grapple", "grapple_rev", "free", "throw",
			"down", "getup", "free", "finisher", "down"]
		down_clip = "finisher_d"
		down_pelvis = Vector3(0.99, 0, 0.09)
		_enter_state("pin", 0)
	if demo_from == "downpin":
		# Segment proof finisher -> down (pin-entry walk) -> pin
		# -> count -> win, full-demo hp/momentum/states at the
		# finisher point (pin-regrid Dec 21; full/moves render
		# OOMs under shared VM load).
		hp = [62.0, 36.0]
		momentum = [7.7, 59.2]
		down_total = 2
		states_seen = ["entrance0", "entrance1", "prematch", "bell",
			"free", "reversal", "free", "punch", "free", "grapple",
			"free", "throw", "down", "getup", "free", "combo",
			"free", "grapple", "grapple_rev", "free", "throw",
			"down", "getup", "free"]
		_enter_free_faceoff()  # idle faceoff capture, as full demo
		_apply_match_frame(0.0)  # capture idle pose/pelvis for blend
		_enter_state("finisher", 0)
	if demo_from == "moves":
		# Segment proof for combo -> grapple reversal -> Viper
		# chokeslam -> finisher -> pin (full render quota/time;
		# segments concatenate, entrances/punch/grapple proven).
		hp = [96.0, 50.0]
		momentum = [36.0, 16.0]  # full-demo values at combo point
		down_total = 1
		states_seen = ["entrance0", "entrance1", "bell", "free",
			"reversal", "free", "punch", "free", "grapple", "free",
			"throw", "down", "getup"]
		_enter_free_faceoff()
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
	if demo_from == "throw1":
		hp = [100.0, 80.0]
		states_seen = ["bell", "free", "punch", "reversal", "free", "punch", "free", "grapple", "free"]
		_enter_state("throw", 0)
	if demo_from == "getup1":
		hp = [100.0, 50.0]
		down_total = 1
		states_seen = ["bell", "free", "punch", "reversal", "free", "punch",
			"free", "grapple", "free", "throw", "down"]
		_enter_state("getup", 0)
	if demo_from == "getup2":
		hp = [70.0, 50.0]
		down_total = 2
		states_seen = ["bell", "free", "punch", "reversal", "free", "punch",
			"free", "grapple", "free", "throw", "down", "getup", "free",
			"throw", "down"]
		_enter_state("getup", 1)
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
	var names := ["entrance0", "entrance1", "prematch", "bell", "free", "reversal", "free", "punch",
		"free", "grapple", "free", "throw", "down", "getup", "free",
		"combo", "free", "grapple_rev", "free", "throw", "down",
		"getup", "free", "finisher", "down", "pin",
		"count", "win", "rematch", "bell"]
	var out := []
	for i in names.size():
		out.append({"name": names[i], "start": float(i), "end": float(i + 1),
			"clips": [], "caption": names[i]})
	return out

func _stamina(k: int) -> float:
	# Match stamina model (OURS, no retail values held): HP loss +
	# knockdown exertion. Feeds tired/branch/reversal selectors.
	return clampf(1.0 - (100.0 - hp[k]) / 120.0
		- 0.06 * float(down_total), 0.05, 1.0)

func _damage_frac(k: int) -> float:
	return clampf((100.0 - hp[k]) / 100.0, 0.0, 1.0)

func _physics_on_move(move: String, phase: float, demo_draw: float) -> bool:
	# Velocity variant + reversal attempt BEFORE contact. Returns
	# true only on a successful reversal. Punch success plays the
	# exact Reversal - Venom Strike pair (motion 41, A/D corrected);
	# grapple/throw/combo/finisher success plays the exact Kick
	# Reversal - Holding Foot pair (motion 825, recorded A/D stand
	# per mendo-pull-manifest) - escape-to-faceoff is gone.
	move_count += 1
	var atk := attacker
	var def := 1 - attacker
	approach_speed = approach_speeds[atk]
	var vel := Mendo.velocity_variant(approach_speed, 2.5)
	last_impulse_scale = float(vel["impulse_scale"])
	var draw := demo_draw if demo else Mendo._rng(
		int(match_t * 30.0) + move_count * 131)
	var rev := Mendo.reversal_attempt({"phase": phase, "draw": draw,
		"defender_stamina": _stamina(def), "defender_damage": _damage_frac(def),
		"timing_quality": 0.8})
	var atk_tired := Mendo.tired_select({"stamina": _stamina(atk),
		"damage": _damage_frac(atk), "prior_big_moves": down_total}, {})
	var def_tired := Mendo.tired_select({"stamina": _stamina(def),
		"damage": _damage_frac(def), "prior_big_moves": down_total}, {})
	defender_tired = def_tired["variant"] == "TIRED"
	var ev := {"type": "move", "move": move, "attacker": atk,
		"defender": def, "t": snappedf(match_t, 0.01),
		"approach_speed": snappedf(approach_speed, 0.01),
		"velocity": vel, "reversal": rev, "reversal_draw": snappedf(draw, 0.001),
		"attacker_tired": atk_tired, "defender_tired": def_tired,
		"surface": Mendo.zone_at(fpos[def].x, fpos[def].z, 0.0, ROPE_HALF)}
	physics_events.append(ev)
	print("physics ", move, " vel=", vel["label"], " imp=",
		vel["impulse_scale"], " reversal ", rev["window"],
		" p=", rev["probability"], " success=", rev["success"],
		" atk=", atk_tired["variant"], " def=", def_tired["variant"],
		" surface=", ev["surface"])
	if bool(rev["success"]):
		momentum[def] = minf(100.0, momentum[def] + 10.0)
		if move == "punch":
			_enter_state("reversal", def)
		else:
			_enter_state("grapple_rev", def)
		return true
	return false

func _refresh_defender_tired() -> void:
	var def := 1 - attacker
	var t := Mendo.tired_select({"stamina": _stamina(def),
		"damage": _damage_frac(def), "prior_big_moves": down_total}, {})
	defender_tired = t["variant"] == "TIRED"

func _physics_on_down() -> void:
	_refresh_defender_tired()
	var def := down_who
	# Ground-hit branch + surface slide/earned yaw for the down sell.
	# Source sell applies no slide/yaw (source exact); created
	# branches slide/yaw rigidly, poses never edited.
	var surface := Mendo.zone_at(fpos[def].x, fpos[def].z, 0.0, ROPE_HALF)
	var v_horiz := 1.0 + 0.9 * last_impulse_scale
	var branch := Mendo.branch_select({
		"stamina": _stamina(def), "damage": _damage_frac(def),
		"v_down": 4.5, "v_horiz": v_horiz, "impact_angle_deg": 12.0,
		"asym": 0.3 if down_total <= 1 else 0.45, "surface": surface,
		"dist_to_ropes_m": ROPE_HALF - maxf(absf(fpos[def].x), absf(fpos[def].z)),
		"prior_big_moves": down_total,
		"same_move_repeats": maxi(0, down_total - 1),
		"secs_since_knockdown": 30.0 if down_total <= 1 else 8.0},
		100 + down_total)
	var created: bool = branch["origin"] == "CREATED"
	down_slide_m = float(branch["slide_m"]) if created else 0.0
	down_yaw_deg = float(branch["yaw_deg_earned"]) if created else 0.0
	down_from_pos = fpos[def]
	down_from_yaw = fyaw[def]
	# Slide away from ring centre along the down body's side.
	down_slide_dir = 1.0 if attacker == 0 else -1.0
	# Match pacing: selector get_up_s (4.5-12 s) compressed, order
	# preserved - wrecked branch stays down measurably longer.
	down_dur = clampf(0.85 + 0.16 * float(branch["get_up_s"]), 1.25, 2.4)
	var slide_v := maxf(0.0, v_horiz - 0.4)
	var ev := {"type": "down", "attacker": attacker, "defender": def,
		"t": snappedf(match_t, 0.01),
		"down_number": down_total, "branch": branch,
		"surface": surface, "v_horiz": snappedf(v_horiz, 0.001),
		"slide_applied_m": down_slide_m, "yaw_applied_deg": down_yaw_deg,
		"down_dur_s": snappedf(down_dur, 0.01),
		"defender_tired": defender_tired,
		"slide_counterfactual_m": {
			"mat": snappedf(Mendo.slide_distance(slide_v, "mat"), 0.001),
			"apron": snappedf(Mendo.slide_distance(slide_v, "apron"), 0.001),
			"concrete": snappedf(Mendo.slide_distance(slide_v, "concrete"), 0.001)},
		"bounce_v": snappedf(Mendo.bounce_velocity(4.5, surface), 0.001),
		"impact": Mendo.impact_trigger(surface, 223.0)}
	physics_events.append(ev)
	print("physics down#", down_total, " branch=", branch["branch"],
		" origin=", branch["origin"], " get_up=", branch["get_up_s"],
		" down_dur=", snappedf(down_dur, 0.01), " slide=", down_slide_m,
		" yaw=", down_yaw_deg, " surface=", surface)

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
	sub_label.visible = false  # text dumps off; names/bars/buttons stay
	plate_bg = ColorRect.new()
	plate_bg.position = Vector2(24, 392)
	plate_bg.size = Vector2(430, 78)
	plate_bg.color = Color(0.04, 0.04, 0.07, 0.88)
	plate_bg.visible = false
	layer.add_child(plate_bg)
	plate_name = _label(layer, "", Vector2(44, 400), 40, Color(1, 1, 1))
	plate_sub = _label(layer, "", Vector2(46, 446), 16, Color(0.85, 0.85, 0.9))
	plate_name.visible = false
	plate_sub.visible = false
	tron_label = Label3D.new()
	tron_label.text = ""
	tron_label.font_size = 256
	tron_label.pixel_size = 0.0022
	tron_label.modulate = Color(1, 0.85, 0.3)
	tron_label.outline_size = 24
	tron_label.position = Vector3(0.6, 2.85, -8.4)
	tron_label.visible = false
	add_child(tron_label)
	_build_controls(layer)

func _round_style(bg: Color, border: Color, width := 2) -> StyleBoxFlat:
	var st := StyleBoxFlat.new()
	st.bg_color = bg
	st.border_color = border
	st.set_border_width_all(width)
	st.set_corner_radius_all(999)
	st.anti_aliasing = true
	return st

func _build_controls(layer: CanvasLayer) -> void:
	# LEFT virtual stick (original layout): drag base, knob follows,
	# full tilt runs. Semi-transparent so ring/fighters stay readable.
	stick_base = Panel.new()
	stick_base.position = stick_center - Vector2(stick_radius, stick_radius)
	stick_base.size = Vector2(stick_radius, stick_radius) * 2.0
	stick_base.add_theme_stylebox_override("panel",
		_round_style(Color(0.05, 0.05, 0.09, 0.45), Color(1, 1, 1, 0.55)))
	stick_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(stick_base)
	var stick_label := _label(layer, "MOVE", stick_center + Vector2(-24, stick_radius + 2), 15, Color(1, 1, 1, 0.9))
	stick_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for tick in [["W", Vector2(-5, -stick_radius + 4)], ["S", Vector2(-5, stick_radius - 20)],
			["A", Vector2(-stick_radius + 7, -9)], ["D", Vector2(stick_radius - 17, -9)]]:
		var tl := _label(layer, tick[0], stick_center + tick[1], 13, Color(1, 1, 1, 0.65))
		tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stick_knob = Panel.new()
	stick_knob.size = Vector2(52, 52)
	stick_knob.position = stick_center - Vector2(26, 26)
	stick_knob.add_theme_stylebox_override("panel",
		_round_style(Color(0.85, 0.2, 0.18, 0.75), Color(1, 1, 1, 0.9), 3))
	stick_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(stick_knob)
	# RIGHT labeled button cluster (original layout), diamond core +
	# Pin/Run below, Rematch/Prematch small above. Every button is a
	# real Godot Button: touch + mouse unified, same _player_action
	# path as the keyboard keys named on each button.
	var specs := [
		["Chokeslam\nU", "throw", Vector2(856, 300), 72],
		["Combo\nI", "combo", Vector2(778, 378), 72],
		["Strike\nJ", "strike", Vector2(856, 378), 80],
		["Grapple\nK", "grapple", Vector2(778, 456), 72],
		["Finisher\nO", "finisher", Vector2(856, 456), 72],
		["Pin\nL", "pin", Vector2(700, 456), 64],
		["RUN\nhold", "run", Vector2(700, 378), 64],
		["Rematch R", "rematch", Vector2(790, 238), 56],
		["Prematch P", "prematch", Vector2(862, 238), 56]]
	for spec in specs:
		var b := Button.new()
		b.text = spec[0]
		b.focus_mode = Control.FOCUS_NONE
		var d := float(spec[3])
		b.size = Vector2(d, d) if d >= 64.0 else Vector2(86, 34)
		b.position = spec[2] - b.size * 0.5
		b.add_theme_font_size_override("font_size", 14 if d >= 64.0 else 12)
		b.add_theme_color_override("font_color", Color(1, 1, 1))
		b.add_theme_stylebox_override("normal",
			_round_style(Color(0.05, 0.05, 0.09, 0.55), Color(1, 1, 1, 0.6)))
		b.add_theme_stylebox_override("hover",
			_round_style(Color(0.2, 0.2, 0.3, 0.7), Color(1, 1, 1, 0.9)))
		b.add_theme_stylebox_override("pressed",
			_round_style(Color(0.85, 0.2, 0.18, 0.85), Color(1, 1, 1, 1.0), 3))
		var act: String = spec[1]
		cluster_btns[act] = b
		if act == "run":
			b.button_down.connect(func() -> void:
				run_held = true
				input_source = "cluster-button"
				_record_input("run", true))
			b.button_up.connect(func() -> void: run_held = false)
		else:
			b.pressed.connect(func() -> void:
				input_source = "cluster-button"
				_player_action(act))
		layer.add_child(b)

func _record_input(act: String, accepted: bool) -> void:
	btn_flash[act] = 0.45
	if not accepted and not input_events.is_empty():
		var last: Dictionary = input_events[input_events.size() - 1]
		if last["action"] == act and last["source"] == input_source \
				and match_t - float(last["t"]) < 0.5:
			return  # held key polling: one attempt record, flash stays
	input_events.append({"t": snappedf(match_t, 0.01), "action": act,
		"source": input_source, "state": state, "accepted": accepted,
		"stick": [snappedf(stick_vector.x, 0.01),
			snappedf(stick_vector.y, 0.01)]})

func _input(event: InputEvent) -> void:
	# Unified stick drag: touch (multi-touch index) + mouse, claimed
	# only when the press starts on/near the left stick so right
	# cluster buttons keep their own touches.
	if demo:
		return
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed and stick_active_id == -999 and \
				t.position.distance_to(stick_center) <= stick_radius + 26.0:
			stick_active_id = t.index
			_set_stick_from(t.position)
		elif not t.pressed and t.index == stick_active_id:
			stick_active_id = -999
			stick_vector = Vector2.ZERO
	elif event is InputEventScreenDrag:
		var dr := event as InputEventScreenDrag
		if dr.index == stick_active_id:
			_set_stick_from(dr.position)
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed and stick_active_id == -999 and \
					mb.position.distance_to(stick_center) <= stick_radius + 26.0:
				stick_active_id = -1
				_set_stick_from(mb.position)
			elif not mb.pressed and stick_active_id == -1:
				stick_active_id = -999
				stick_vector = Vector2.ZERO
	elif event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if stick_active_id == -1:
			_set_stick_from(mm.position)

func _set_stick_from(pos: Vector2) -> void:
	var v := (pos - stick_center) / stick_radius
	if v.length() > 1.0:
		v = v.normalized()
	stick_vector = v if v.length() >= 0.18 else Vector2.ZERO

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
	# Locomotion clip changes blend short (0.15s): a 0.35s blend
	# while walking is 0.57m of pelvis travel in idle/walk pose
	# transition; state-entry blends keep their authored dur.
	if blend_t[k] >= blend_dur[k] and blend_capture_next[k]:
		blend_capture_next[k] = false
		if state in ["free", "entrance0", "entrance1", "down"] and \
				clip in ["walk", "run", "idle"]:
			blend_dur[k] = 0.15
		blend_from_pose[k] = last_pose[k]
		blend_from_pos[k] = fpos[k]
		blend_from_yaw[k] = fyaw[k]
		if k < last_pelvis.size():
			blend_from_pelvis[k] = last_pelvis[k]
		blend_t[k] = 0.0
	fclip[k] = clip
	fclip_t[k] = clip_t
	floop[k] = loop
	frate[k] = rate

func _pair_sgn(atk: int, def: int) -> float:
	# Paired-clip orientation follows current sides (attacker left
	# of defender -> +1), never identity mirroring that swaps sides
	# in the entry blend (orbit/crossing, pelvis sep 0.050 measured).
	pair_sgn = 1.0 if fpos[atk].x <= fpos[def].x else -1.0
	return pair_sgn

func _clip_dur(clip: String) -> float:
	return float(clips[clip]["frames"]) / float(clips[clip]["fps"])

func _load_audio() -> void:
	# Held audio only, copied/transcoded by run_match.sh:
	# Bannon theme = assets/audio/bannon_theme.m4a (derived ogg),
	# Viper theme = assets/audio/2k26/theme_2k26_02.ogg,
	# bell = assets/audio/2k26/bell_1.ogg, chant = chant_pop_1.ogg.
	for spec in [["theme_bannon", "res://assets/theme_bannon.ogg"],
			["theme_viper", "res://assets/theme_viper.ogg"],
			["bell", "res://assets/bell.ogg"],
			["chant", "res://assets/chant_pop.ogg"]]:
		var stream: AudioStream = load(spec[1])
		if stream == null:
			push_error("MATCH FAIL: held audio missing " + spec[1])
			get_tree().quit(3)
			return
		var player := AudioStreamPlayer.new()
		player.stream = stream
		player.volume_db = -6.0
		add_child(player)
		audio_players[spec[0]] = player

func _play_audio(name: String) -> void:
	for key in audio_players:
		if key != name and key.begins_with("theme"):
			(audio_players[key] as AudioStreamPlayer).stop()
	var player: AudioStreamPlayer = audio_players[name]
	player.play()
	audio_events.append({"t": snappedf(match_t, 0.01), "event": name,
		"state": state})
	print("audio ", name, " t=", snappedf(match_t, 0.01))

func _stop_themes() -> void:
	for key in audio_players:
		if key.begins_with("theme"):
			(audio_players[key] as AudioStreamPlayer).stop()

func _enter_state(s: String, who := -1) -> void:
	if who >= 0:
		attacker = who
		down_who = 1 - who
	var atk := attacker
	var def := 1 - attacker
	blend_lift = [0.0, 0.0]  # no pose lift (lane D)
	# Paired blend 0.8: 180deg node turn at 240deg/s cap needs
	# 0.75s; 0.55 ended mid-turn and pelvis jumped (chord dev
	# 0.78m). Route proof same fix, gate PASS.
	blend_dur = [0.65, 0.65] if s == "pin" else ([0.8, 0.8] if s == "win" else ([0.9, 0.9] if s in ["punch", "reversal", "grapple", "throw", "combo", "grapple_rev", "finisher"] else [0.35, 0.35]))
	if s in ["entrance0", "entrance1", "prematch", "bell", "punch", "reversal", "grapple", "throw", "down", "getup", "pin", "win", "combo", "grapple_rev", "finisher"]:
		# Fresh blend capture at state entry; a stale blend_from from
		# an earlier locomotion clip change snapped the entry pose.
		blend_t = [9.0, 9.0]
		blend_capture_next = [true, true]
	if s in ["free", "bell", "prematch", "win", "rematch", "count"]:
		blend_capture_next = [true, true]
	if s.begins_with("entrance"):
		blend_dur = [0.35, 0.35]
	state = s
	state_t = 0.0
	if states_seen.is_empty() or states_seen[-1] != s:
		states_seen.append(s)
	if demo and demo_until != "":
		var parts := demo_until.split(":")
		if s == parts[0] and states_seen.count(s) >= int(parts[1]):
			demo_until_hit = true
	print("match state ", s, " atk=", atk, " t=", snappedf(match_t, 0.01),
		" hp=", hp, " mom=", momentum)
	# Nameplate/tron are entrance-only. Hide in ONE place here for
	# every non-entrance state (prematch, bell, free, every move,
	# pin/count/win, and the pin/throw1/getup1/getup2 segment
	# presets, which enter those states directly). Previously only
	# prematch/bell (and the moves preset, plate only) hid them, so
	# the entrance plate stayed up through segment proofs. The
	# entrance branch below turns them back on.
	if not s.begins_with("entrance"):
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
		tron_label.visible = false
	match s:
		"prematch":
			# Sentinel prematch: announcer in ring playing prematch
			# body+companion rotation (main.gd), fighters faceoff idle,
			# crowd/referee sentinel layers live. Then bell.
			attacker = 0
			down_who = 1
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "idle", 0.37, true)
			fpos = [Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0)]
			fyaw = [90.0, -90.0]
			# announcer walks in (position lerp in _apply_referee);
			# setting announcer_pos here teleported him 3.75m.
			plate_bg.visible = false
			plate_name.visible = false
			plate_sub.visible = false
			tron_label.visible = false
			_stop_themes()
			sub_label.text = "PREMATCH - ring announcer"
			big_label.text = ""
		"entrance0", "entrance1":
			entrance_who = atk
			var other := 1 - atk
			fpos[atk] = AISLE_START if atk == 0 else AISLE_WAIT
			fyaw[atk] = 0.0
			_set_fighter(atk, "walk", 0.0, true, 0.85)
			if atk == 0:
				# Viper waits at the curtain, visible, idle.
				fpos[other] = AISLE_WAIT
				fyaw[other] = 0.0
				_set_fighter(other, "idle", 0.37, true)
			else:
				# Bannon waits in the ring at his bell spot.
				fpos[other] = Vector3(-1.35, 0, 0)
				fyaw[other] = 90.0
				_set_fighter(other, "idle", 0.0, true)
			plate_bg.visible = true
			plate_name.visible = true
			plate_sub.visible = true
			plate_name.text = NAMES[atk].to_upper()
			plate_name.add_theme_color_override("font_color",
				Color(1, 0.38, 0.32) if atk == 0 else Color(0.45, 0.68, 1))
			plate_sub.text = "ENTRANCE - walk motion50 / pose motion17"
			tron_label.text = NAMES[atk].to_upper()
			tron_label.visible = true
			sub_label.text = NAMES[atk] + " entrance"
			big_label.text = ""
			_play_audio("theme_bannon" if atk == 0 else "theme_viper")
		"bell":
			plate_bg.visible = false
			plate_name.visible = false
			plate_sub.visible = false
			tron_label.visible = false
			_stop_themes()
			if states_seen.count("bell") == 1:
				_play_audio("bell")
			attacker = 0
			down_who = 1
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "idle", 0.37, true)
			if states_seen.count("bell") <= 1:
				fpos = [Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0)]
				fyaw = [90.0, -90.0]
			elif last_pelvis.size() == 2:
				# Rematch bell in place (was 1.55 m glide to spots).
				for k in 2:
					fpos[k] = Vector3(clampf(last_pelvis[k].x, -2.15, 2.15),
						0, clampf(last_pelvis[k].z, -2.15, 2.15))
				for k in 2:
					var bd: Vector3 = fpos[1 - k] - fpos[k]
					fyaw[k] = rad_to_deg(atan2(bd.x, bd.z))
			sub_label.text = "BELL - Bannon vs Viper"
			big_label.text = ""
		"free":
			blend_lift = [0.0, 0.0]
			demo_step = 0
			demo_step_t = 0.0
			demo_pending = ""
			# Demo Viper-attacker phase (7th free): strike from range, not after
			# closing to chest-to-chest (pelvis separation gate).
			ai_cooldown = 1.4 if demo and states_seen.count("free") == 7 \
				else maxf(ai_cooldown, 1.2)
			_set_fighter(0, "idle", 0.0, true)
			_set_fighter(1, "idle", 0.37, true)
			sub_label.text = ""
		"punch":
			# Demo first punch is reversed (draw 0); landed punch after.
			if _physics_on_move("punch", 0.2,
					0.0 if states_seen.count("punch") == 1 else 0.97):
				return
			# Iron Knuckle Punch exact proof pair/placement, untouched.
			# Viper-attacker variant swaps roles on the same shared-
			# space pair (placement/yaw identical, models swap ends).
			_set_fighter(atk, "punch_a", 0.0, false)
			_set_fighter(def, "punch_d", 0.0, false)
			# Viper-attacker variant mirrors the shared-space pair
			# (node x/yaw flipped) so entry blend never crosses bodies;
			# +0.28 attacker offset compensates rig rest-hips delta.
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.5, 0, 0), Vector3(sgn * 0.5, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 12.0, atk, 8.0 * last_impulse_scale)
			sub_label.text = NAMES[atk] + " - Iron Knuckle Punch | physics: velocity impulse x" + str(snappedf(last_impulse_scale, 0.01)) + ", reversal failed"
		"reversal":
			# Exact pair: deliverer (original defender, now atk) plays
			# rev_punch_a 8FF43441, receiver rev_punch_d 451E424A,
			# roots preserved, same shared-space placement as punch.
			_set_fighter(atk, "rev_punch_a", 0.0, false)
			_set_fighter(def, "rev_punch_d", 0.0, false)
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.5, 0, 0), Vector3(sgn * 0.5, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 4.0, atk, 6.0)
			sub_label.text = "REVERSAL - " + NAMES[atk] + " reverses the punch (Reversal - Venom Strike motion41)"
		"grapple":
			# Demo: first collar-elbow lands (entry attempt fails);
			# second grapple attempt is reversed by the exact pair.
			if _physics_on_move("grapple", 0.45,
					0.0 if states_seen.count("grapple") >= 2 else 0.97):
				return
			# Collar-and-elbow tie-up, motion 101 exact pair
			# 00101a002/00101b002 (collar lane, same placement as proof).
			_set_fighter(atk, "tieup_a", 0.0, false)
			_set_fighter(def, "tieup_b", 0.0, false)
			# Viper-attacker variant mirrors the shared-space pair
			# (node x/yaw flipped) so entry blend never crosses bodies;
			# +0.28 attacker offset compensates rig rest-hips delta.
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.53, 0, 0), Vector3(sgn * 0.53, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 8.0, atk, 6.0 * last_impulse_scale)
			sub_label.text = NAMES[atk] + " - Collar-and-Elbow Tie-Up | physics: entry reversal window failed"
		"combo":
			if _physics_on_move("combo", 0.35, 0.97):
				return
			# Bionic Elbow 2, motion 50769 exact pair
			# A726CBDB/5BE437E4, roots preserved. Attacker root
			# z 1.144 at f0 -> node 0.57, sep0 1.144 registry.
			_set_fighter(atk, "combo_a", 0.0, false)
			_set_fighter(def, "combo_d", 0.0, false)
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.57, 0, 0), Vector3(sgn * 0.57, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 14.0, atk, 12.0 * last_impulse_scale)
			sub_label.text = NAMES[atk] + " - Bionic Elbow 2 Combo | physics: reversal failed"
		"grapple_rev":
			# Exact grapple/throw reversal pair: deliverer (original
			# defender, now atk) Kick Reversal - Holding Foot
			# motion 825 FFD2E47A, receiver 07367460, roots preserved.
			# Attacker root z 1.175 at f0 -> node 0.59 centres pair.
			_set_fighter(atk, "rev_grap_a", 0.0, false)
			_set_fighter(def, "rev_grap_d", 0.0, false)
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.59, 0, 0), Vector3(sgn * 0.59, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 4.0, atk, 8.0)
			sub_label.text = "REVERSAL - " + NAMES[atk] + " (Kick Reversal - Holding Foot motion825)"
		"finisher":
			# Committed window, p=0: no reversal on the finisher.
			if _physics_on_move("finisher", 0.85, 0.0):
				return
			# Discus Clothesline Combo finisher, motion 50487
			# exact pair, A/D corrected (207588BB delivers,
			# EAC96CD4 receives), roots preserved, node 0.74
			# (attacker root z 1.483); defender ends down at
			# pelvis (0.99,0.09) (DOWN_ROOT_END). Measured clean
			# on collision gate; suplex/powerbomb finishers failed.
			down_clip = "finisher_d"
			_set_fighter(atk, "finisher_a", 0.0, false)
			_set_fighter(def, "finisher_d", 0.0, false)
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.74, 0, 0), Vector3(sgn * 0.74, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 30.0, atk, 20.0 * last_impulse_scale)
			_refresh_defender_tired()
			sub_label.text = NAMES[atk] + " - Discus Clothesline Combo FINISHER | physics: committed - no reversal" + (" | " + NAMES[def] + " TIRED sell" if defender_tired else "")
		"throw":
			# 1st/2nd chokeslam (Bannon, then Viper attacker):
			# lift window attempt fails in demo; final chokeslam
			# committed, p=0, no reversal.
			if _physics_on_move("throw",
					0.85 if down_count >= 2 else 0.65,
					0.0 if down_count >= 2 else 0.97):
				return
			# Chokeslam 6 exact proof pair/placement, untouched.
			down_clip = "throw_d"
			_set_fighter(atk, "throw_a", 0.0, false)
			_set_fighter(def, "throw_d", 0.0, false)
			# Viper-attacker variant mirrors the shared-space pair
			# (node x/yaw flipped) so entry blend never crosses bodies;
			# +0.28 attacker offset compensates rig rest-hips delta.
			var sgn := _pair_sgn(atk, def)
			fpos = [Vector3(sgn * 0.74, 0, 0), Vector3(sgn * 0.74, 0, 0)]
			if atk == 1:
				fpos[atk].x -= sgn * 0.28
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			_damage(def, 30.0, atk, 15.0 * last_impulse_scale)
			_refresh_defender_tired()
			sub_label.text = NAMES[atk] + " - Chokeslam | physics: " + ("committed - no reversal" if down_count >= 2 else "lift reversal failed") + (" | " + NAMES[def] + " TIRED sell" if defender_tired else " | " + NAMES[def] + " fresh sell")
		"down":
			blend_dur = [0.35, 0.35]  # pose blend only; walk-clear locomotion after
			down_count += 1
			down_total += 1
			_physics_on_down()
			_set_fighter(atk, "idle", 0.0, true)
			var sgn := pair_sgn
			# Defender holds the source end pose (chokeslam or
			# finisher down), node unchanged from the paired clip.
			var re: Vector2 = DOWN_ROOT_END[down_clip]
			down_pelvis = Vector3(fpos[def].x - sgn * re.y, 0,
				fpos[def].z + re.x)
			# Attacker holds stance at his paired-end pelvis
			# (orbit rerun: teleporting to a stand-clear spot
			# blend-glided 0.67-1.76 m, facing dot -0.97).
			# Collision solver keeps bodies clean in place.
			if last_pelvis.size() == 2:
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -2.15, 2.15),
					0, clampf(last_pelvis[atk].z, -2.15, 2.15))
			var dd: Vector3 = down_pelvis - fpos[atk]
			fyaw[atk] = rad_to_deg(atan2(dd.x, dd.z))
			_set_fighter(def, down_clip, _clip_dur(down_clip), false)
			var bev: Dictionary = physics_events[-1]["branch"]
			sub_label.text = NAMES[def] + " down - " + String(bev["label"]) + " (" + String(bev["origin"]) + ")" + \
				(" - L to pin" if def == 1 and hp[1] <= PIN_HP_MAX else "")
		"getup":
			# Exact source getup, motion 70 894EAF0D (202f): hips
			# 0.167 -> 0.906, root travel 0.17 m preserved. Node at
			# the down body's pelvis (throw end root 1.146 m along
			# local +X at yaw -90 lands near z +1.15), same yaw.
			_set_fighter(def, "getup", 0.0, false)
			_set_fighter(atk, "idle", 0.0, true)
			# Clip hips start +0.92 z from node; node z 0.15 puts the
			# pelvis on the down spot (z ~1.07), blend carries the rest.
			var sgn := pair_sgn
			# Throw down pelvis (0.75,1.15) -> node (0.74,0.15),
			# the established placement; Pedigree down pelvis
			# shifts the same offset onto its own down spot.
			# Place getup nominal pelvis ON the actual down
			# pelvis, measured: apply getup t0 at the down
			# pelvis, shift node by the nominal error. (Fixed
			# offsets travelled 1.28-2.14m across variants.)
			fpos[def] = Vector3(last_pelvis[def].x, 0, last_pelvis[def].z) \
				if last_pelvis.size() == 2 else down_pelvis
			var gf: Dictionary = fighters[def]
			var gpose := _sample_pose("getup", 0.0, false)
			_apply_blended(gf, gpose, gpose, 1.0)
			var gnode: Node3D = gf["node"]
			gnode.position = Vector3(fpos[def].x,
				float(gf["ground_y"]), fpos[def].z)
			gnode.rotation.y = deg_to_rad(-90.0 * sgn)
			var gnom := _pelvis_world(def)
			fpos[def].x += last_pelvis[def].x - gnom.x
			fpos[def].z += last_pelvis[def].z - gnom.z
			fyaw[def] = -90.0 * sgn
			# Attacker in place (was teleport glide to (0.1,0.55)).
			if last_pelvis.size() == 2:
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -2.15, 2.15),
					0, clampf(last_pelvis[atk].z, -2.15, 2.15))
			var gd: Vector3 = down_pelvis - fpos[atk]
			fyaw[atk] = rad_to_deg(atan2(gd.x, gd.z))
			blend_dur[def] = 0.05  # down pose -> getup start; source pelvis travel after is getup, not blend glide
			if defender_tired:
				blend_dur[def] = 0.1  # tired getup, slower blend
			sub_label.text = NAMES[def] + " gets up" + (" (tired)" if defender_tired else "")
		"pin":
			# Exact plain pin cover, motion 153: cover_b 80268E46
			# (lying_idle role, Lane B pair) + cover_a 80269246
			# (pin_cover role). Lane B cover_a 803B1346 measured toe
			# y -0.518 in this rig (shin through mat, gate FAIL), so
			# the same-motion clean cover (toe -0.035, stretch 0.978) is wired and
			# the defect is named in the report. Roots preserved,
			# centred on the down pelvis, same yaw as throw pair.
			_set_fighter(atk, "cover_a", 0.0, false)  # 79f, end pose held (loop wrap snaps)
			_set_fighter(def, "cover_b", 0.0, true)
			var sgn := pair_sgn
			# Cover centred on the down pelvis: throw down
			# (0.75,1.15) -> node (0.74,1.05) established; finisher
			# down (0.99,0.09) -> node (0.98,-0.01).
			var pin_node := Vector3(down_pelvis.x - 0.01 * sgn, 0,
				down_pelvis.z - 0.10)
			fpos = [pin_node, pin_node]
			fpos[atk].x -= sgn * 0.12  # pelvis separation in cover
			# Lane D measured placement (telemetry grid search,
			# count frames): dx -0.37 total, dz -0.30, dy +0.22
			# takes thigh-vs-chest penetration 176mm -> 0 with
			# wrist contact 0.21. Cover lies ON defender.
			fpos[atk].x -= sgn * 0.45  # total dx -0.57 with -0.12 above, measured pin+count grid
			fpos[atk].z -= 0.30
			fpos[atk].y += 0.17
			fyaw = [-90.0 * sgn, -90.0 * sgn]
			sub_label.text = NAMES[atk] + " - Pin cover"
		"count":
			pin_count = 0
			count_t = 0.0
			sub_label.text = "Referee count"
		"win":
			_play_audio("chant")
			big_label.text = ""
			sub_label.text = NAMES[atk].to_upper() + " WINS by pinfall"
			_set_fighter(atk, "idle", 0.0, true)
			_set_fighter(def, "cover_b", 0.0, true)
			# Winner rises in place at the cover pelvis (was
			# teleport glide, orbit 179 deg/s measured).
			if last_pelvis.size() == 2:
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -2.15, 2.15),
					0, clampf(last_pelvis[atk].z, -2.15, 2.15))
			fyaw[atk] = 90.0 * pair_sgn
		"rematch":
			sub_label.text = "R - Rematch"

func _update_entrance(_dt: float) -> void:
	# Phase hooks only (moves lane owns move logic): aisle walk ->
	# ringside arm-raise pose -> walk to bell spot -> next entrance
	# or bell. Positions are node placement; clips are exact source
	# walk motion50 (root stripped, engine owns travel) and pose17.
	var atk := entrance_who
	var bell_pos := Vector3(-1.35, 0, 0) if atk == 0 else Vector3(1.35, 0, 0)
	if state_t < 2.6:
		var a := clampf(state_t / 2.6, 0.0, 1.0)
		var start := AISLE_START if atk == 0 else AISLE_WAIT
		fpos[atk] = start.lerp(AISLE_RINGSIDE, a)
		# Facing == velocity heading (was fixed 0: dot -0.75 run 56f).
		fyaw[atk] = rad_to_deg(atan2(AISLE_RINGSIDE.x - start.x,
			AISLE_RINGSIDE.z - start.z))
		if fclip[atk] != "walk":
			_set_fighter(atk, "walk", 0.0, true, 0.85)
	elif state_t < 4.1:
		fpos[atk] = AISLE_RINGSIDE
		# pose17 arm-raise facing ring, then turn on own axis
		# toward bell-spot heading before walking (facing==vel).
		if state_t > 3.6:
			_face_dir(atk, Vector2(bell_pos.x - AISLE_RINGSIDE.x,
				bell_pos.z - AISLE_RINGSIDE.z), _dt)
		else:
			fyaw[atk] = 0.0
		if fclip[atk] != "pose17":
			_set_fighter(atk, "pose17", 0.0, true, 1.0)
	elif state_t < ENTRANCE_DUR:
		var a := clampf((state_t - 4.1) / (ENTRANCE_DUR - 4.1), 0.0, 1.0)  # 3.3s walk
		fpos[atk] = AISLE_RINGSIDE.lerp(bell_pos, a)
		# Facing == velocity while walking to the bell spot; the
		# prematch/bell blend turns him to faceoff on his own axis.
		# (Yaw lerp 0->90 against travel heading was facing wrong.)
		fyaw[atk] = rad_to_deg(atan2(bell_pos.x - AISLE_RINGSIDE.x,
			bell_pos.z - AISLE_RINGSIDE.z))
		if fclip[atk] != "walk":
			_set_fighter(atk, "walk", 0.0, true, 0.85)
	else:
		if atk == 0:
			_enter_state("entrance1", 1)
		else:
			# Keep-both: entrances (lane C) then prematch announcer
			# (sentinel lane) then bell.
			_enter_state("prematch")

func _enter_free_faceoff(custom_pos: Array = [], down_who_faceoff := 1,
		faceoff_blend := 0.15) -> void:
	blend_t = [9.0, 9.0]
	_set_fighter(0, "idle", 0.0, true)
	_set_fighter(1, "idle", 0.37, true)
	# Orbit rerun Dec 21: faceoff IN PLACE at the paired-end
	# pelvises, facing the opponent. Teleporting fpos to +-0.75
	# and blend-gliding there measured 0.5-1.27 m idle glide,
	# orbit up to 123 deg/s, facing dot -1.0 (60 Hz gate, 92
	# fails). Repositioning is locomotion (free walk/AI approach
	# facing velocity), never a glide. custom_pos kept for call
	# compatibility; sides are preserved naturally in place.
	if last_pelvis.size() == 2:
		fpos = [Vector3(clampf(last_pelvis[0].x, -2.15, 2.15), 0,
				clampf(last_pelvis[0].z, -2.15, 2.15)),
			Vector3(clampf(last_pelvis[1].x, -2.15, 2.15), 0,
				clampf(last_pelvis[1].z, -2.15, 2.15))]
	else:
		fpos = [Vector3(-0.75, 0, 0), Vector3(0.75, 0, 0)]
	for k in 2:
		var d: Vector3 = fpos[1 - k] - fpos[k]
		fyaw[k] = rad_to_deg(atan2(d.x, d.z)) if Vector2(d.x, d.z).length() > 0.05 \
			else (90.0 if k == 0 else -90.0)
	_enter_state("free")
	blend_t = [0.0, 0.0]
	blend_lift = [0.0, 0.0]  # no pose lift (lane D)
	blend_dur = [faceoff_blend, faceoff_blend]

func _damage(defender: int, dmg: float, attacker: int, mom: float) -> void:
	hp[defender] = maxf(0.0, hp[defender] - dmg)
	# Momentum economy (OURS): landed-move gains scaled so a
	# finisher (30) is earnable across a match; decay 0.25/s.
	momentum[attacker] = minf(100.0, momentum[attacker] + mom * 2.5)
	hp_log.append({"t": snappedf(match_t, 0.01), "state": state,
		"hp": hp.duplicate(), "momentum": momentum.duplicate()})

func _dist() -> float:
	return Vector2(fpos[0].x - fpos[1].x, fpos[0].z - fpos[1].z).length()

func _player_action(act: String) -> void:
	if demo:
		return
	_do_action(act)

func _do_action(act: String) -> void:
	var state_before := state
	match act:
		"strike":
			if state == "free" and _dist() < 1.9:
				_enter_state("punch", 0)
		"grapple":
			if state == "free" and _dist() < 1.7:
				_enter_state("grapple", 0)
		"combo":
			if state == "free" and _dist() < 1.9:
				_enter_state("combo", 0)
		"throw":
			if state == "free" and _dist() < 1.7:
				_enter_state("throw", 0)
		"finisher":
			if state == "free" and _dist() < 1.7 and momentum[0] >= 30.0:
				momentum[0] -= 30.0
				_enter_state("finisher", 0)
		"pin":
			if state == "down" and down_who == 1:
				_enter_state("pin", 0)
		"rematch":
			if state == "rematch" or state == "win":
				_reset_match()
		"prematch":
			if state == "prematch":
				_enter_state("bell")
			elif state in ["bell", "free"]:
				_enter_state("prematch")
	_record_input(act, state != state_before)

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
	fyaw[k] = wrapf(cur + clampf(diff, -240.0 * dt, 240.0 * dt), -180.0, 180.0)

func _face_dir(k: int, dir: Vector2, dt: float) -> void:
	# Turn on own axis toward dir (yaw 90 faces +X, -90 faces -X).
	if dir.length() < 0.05:
		return
	var want := rad_to_deg(atan2(dir.x, dir.y))
	var diff := wrapf(want - fyaw[k], -180.0, 180.0)
	fyaw[k] = wrapf(fyaw[k] + clampf(diff, -240.0 * dt, 240.0 * dt), -180.0, 180.0)  # 240 cap = _face/_cap_yaw standard

func _move_fighter(k: int, move: Vector2, run: bool, dt: float) -> void:
	# Lane D facing law (owner: orbiting spin around invisible
	# opponent circle is a glitch, not industry): while moving,
	# facing == velocity direction, turn on own axis; face the
	# opponent only when standing in stance. 2K26/M-Endorphin
	# source standard (GTA held = saves/schema only, UFC none
	# held, honest state; no values invented from either).
	var other := 1 - k
	if move.length() < 0.05:
		_face(k, fpos[other], dt)
	else:
		_face_dir(k, move.normalized(), dt)
	if move.length() < 0.05:
		if run:
			approach_speeds[k] = RUN_SPEED  # run-in delivery speed
		if fclip[k] != "idle":
			_set_fighter(k, "idle", 0.0 if k == 0 else 0.37, true)
		return
	var to_other := Vector2(fpos[other].x - fpos[k].x,
		fpos[other].z - fpos[k].z).normalized()
	var fwd_amt := move.normalized().dot(to_other)
	var speed := RUN_SPEED if run else WALK_SPEED
	approach_speeds[k] = speed
	if k == 0:
		approach_speed = speed
	if absf(fwd_amt) < 0.45 and not run:
		speed = STRAFE_SPEED
	# Align on ACTUAL node yaw (capped turn lag), not fyaw target:
	# travelling at full speed while node still turning from
	# paired yaw was facing!=velocity run 29f.
	var node_yaw_deg: float = rad_to_deg(last_node_yaw[k]) \
		if last_node_yaw_init[k] else fyaw[k]
	var facing_dir := Vector2(sin(deg_to_rad(node_yaw_deg)),
		cos(deg_to_rad(node_yaw_deg)))
	var align := clampf(facing_dir.dot(move.normalized()), 0.0, 1.0)
	speed *= clampf((align - 0.8) / 0.2, 0.0, 1.0)  # turn on own axis first; travel only once facing velocity (dot>0.85 gate)
	fpos[k] += Vector3(move.normalized().x, 0, move.normalized().y) * speed * dt
	fpos[k].x = clampf(fpos[k].x, -2.15, 2.15)
	fpos[k].z = clampf(fpos[k].z, -2.15, 2.15)
	# Keep bodies from passing through each other in free play.
	if _dist() < 0.55:
		var push := Vector2(fpos[k].x - fpos[other].x,
			fpos[k].z - fpos[other].z).normalized() * (0.55 - _dist())
		fpos[k] += Vector3(push.x, 0, push.y)
	var want_clip := "run" if run else "walk"
	# Tired locomotion: same source cycle, rate scaled by stamina.
	var want_rate := (0.85 if run else 0.55) * (0.75 + 0.25 * _stamina(k))
	if fclip[k] != want_clip:
		_set_fighter(k, want_clip, 0.0, true, want_rate)
	else:
		frate[k] = want_rate

func _demo_script() -> Array:
	# Free-phase scripts: 1 strike (reversed), 2 strike, 3 grapple,
	# 4 Bannon chokeslam, 5 combo, 6 grapple (reversed, exact pair),
	# 7 hold for Viper chokeslam, 8 Pedigree finisher.
	match states_seen.count("free"):
		1: return DEMO_FREE_1
		2: return DEMO_FREE_2
		3: return DEMO_FREE_3
		4: return DEMO_FREE_4
		5: return DEMO_FREE_5
		6: return DEMO_FREE_6
		7: return DEMO_FREE_7
		_: return DEMO_FREE_8

func _update_free(dt: float) -> void:
	var move := Vector2.ZERO
	var run := false
	# Hold locomotion during the faceoff entry blend: chained
	# faceoff+walk blends travelled 0.7-0.9m in blend pose.
	if blend_t[0] < blend_dur[0] or blend_t[1] < blend_dur[1]:
		_move_fighter(0, Vector2.ZERO, false, dt)
		_move_fighter(1, Vector2.ZERO, false, dt)
		return
	if demo:
		var script := _demo_script()
		if demo_step < script.size():
			var step: Array = script[demo_step]
			# Demo move is opponent-relative: x toward Viper, y strafe.
			var to_opp := Vector2(fpos[1].x - fpos[0].x,
				fpos[1].z - fpos[0].z).normalized()
			var side := Vector2(-to_opp.y, to_opp.x)
			move = to_opp * float(step[1].x) + side * float(step[1].y)
			demo_stick_input = move  # raw virtual-stick push, pre range-clamp
			if _dist() < 0.95 and float(step[1].x) > 0.0:
				move = side * float(step[1].y)
			run = step[2]
			demo_step_t += dt
			if demo_step_t >= float(step[0]):
				demo_step += 1
				demo_step_t = 0.0
				if step[3] != "":
					demo_pending = step[3]
		else:
			# Script exhausted: walk in facing velocity, fire the
			# pending scripted action once in range (never stall).
			move = Vector2(fpos[1].x - fpos[0].x, fpos[1].z - fpos[0].z)
			demo_stick_input = move.normalized() if move.length() > 0.05 else Vector2.ZERO
			if demo_pending != "" and _dist() < 1.65:
				var act := demo_pending
				demo_pending = ""
				_move_fighter(0, move, run, dt)
				_do_action(act)
				return
	else:
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.y -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.y += 1.0
		run = Input.is_key_pressed(KEY_SHIFT) or run_held
		if stick_active_id != -999 and stick_vector.length() > 0.0:
			# Left stick drives the same move vector as WASD; screen
			# right = ring +x, screen down = ring +z (toward camera).
			move = stick_vector
			run = run or stick_vector.length() > 0.82
		elif move.length() > 0.0:
			# Keyboard mirrored on the stick knob (proof + feedback).
			stick_vector = move.normalized() * (1.0 if run else 0.62)
		else:
			stick_vector = Vector2.ZERO
	if demo:
		# Demo virtual input mirrored on stick/cluster so the proof
		# video shows the restored controls working, not just bodies.
		# Stick shows the raw push (full tilt on the DEMO_FREE_1 run
		# step) even when locomotion is range-clamped at close range,
		# exactly like a player holding the stick into the opponent.
		if demo_stick_input.length() > 0.05:
			stick_vector = demo_stick_input.normalized() * (1.0 if run else 0.62)
		else:
			stick_vector = Vector2.ZERO
		input_source = "demo-virtual"
	stick_max_mag = maxf(stick_max_mag, stick_vector.length())
	if stick_vector.length() > 0.05:
		stick_move_frames += 1
		if run:
			stick_run_frames += 1
	_move_fighter(0, move, run, dt)
	_update_ai(dt)
	if _dist() < 0.65:
		var apart := Vector2(fpos[0].x - fpos[1].x,
			fpos[0].z - fpos[1].z)
		if apart.length() < 0.01:
			apart = Vector2(-1, 0)
		# Separation moves the approaching fighter only; pushing
		# Viper backwards while he faces Bannon was facing!=velocity
		# run 36 (measured grapple_rev faceoff).
		apart = apart.normalized() * (0.65 - _dist())
		fpos[0] += Vector3(apart.x, 0, apart.y)

func _update_ai(dt: float) -> void:
	# Viper AI: approach when far, circle at mid range, and attack as
	# the paired-clip attacker in range (strike/grapple/chokeslam
	# cycle). Demo: offence only in the 5th free phase (deterministic
	# Viper-attacker chokeslam), approach/hold otherwise.
	if blend_t[1] < blend_dur[1]:
		_move_fighter(1, Vector2.ZERO, false, dt)
		return
	var d := _dist()
	var to_player := Vector2(fpos[0].x - fpos[1].x, fpos[0].z - fpos[1].z)
	var offence := (not demo) or states_seen.count("free") == 7
	if d > 1.25:
		_move_fighter(1, to_player, false, dt)
	elif offence and d < 1.7:
		_move_fighter(1, Vector2.ZERO, false, dt)
		ai_cooldown -= dt
		if ai_cooldown <= 0.0:
			ai_cooldown = 2.8
			if demo:
				_enter_state("throw", 1)
			else:
				var acts := ["punch", "grapple", "combo", "throw"]
				if momentum[1] >= 30.0 and hp[0] <= 45.0:
					momentum[1] -= 30.0
					_enter_state("finisher", 1)
				else:
					_enter_state(acts[ai_act_idx % 4], 1)
				ai_act_idx += 1
	elif d > 0.85:
		# No circling/orbiting the opponent (Lane D): close
		# straight in facing velocity, or hold stance facing him.
		_move_fighter(1, to_player, false, dt)
	else:
		_move_fighter(1, Vector2.ZERO, false, dt)

func _update(dt: float) -> void:
	state_t += dt
	match_t += dt
	for k in 2:
		momentum[k] = maxf(0.0, momentum[k] - 0.25 * dt)
	# Crowd excitement clock: entrances/pin/count/win run hotter.
	var excitement := 1.35 if state.begins_with("entrance") or state in ["prematch", "pin", "count", "win"] else 1.0
	crowd_clock += dt * excitement
	match state:
		"prematch":
			if state_t >= 3.2:
				_enter_state("bell")
		"entrance0", "entrance1":
			_update_entrance(dt)
		"bell":
			if state_t >= 0.8:
				_enter_state("free")
		"free":
			_update_free(dt)
		"punch":
			if state_t >= _clip_dur("punch_a") + 0.55:
				_enter_free_faceoff()
		"reversal":
			if state_t >= _clip_dur("rev_punch_a") + 0.55:
				# Reversal end pelvis is ~1.7 m from faceoff node;
				# longer blend keeps joint jump under gate.
				_enter_free_faceoff([], 1 - attacker, 0.15)
		"grapple":
			if state_t >= _clip_dur("tieup_a") + 0.55:
				_enter_free_faceoff()
		"combo":
			if state_t >= _clip_dur("combo_a") + 0.55:
				_enter_free_faceoff([], 1 - attacker, 0.15)
		"grapple_rev":
			if state_t >= _clip_dur("rev_grap_a") + 0.55:
				# End pelvises deliverer (pair_sgn*-0.47,0.50),
				# receiver (pair_sgn*0.84,0.64): faceoff on the
				# same sides, generic +-0.75 crossed the bodies.
				var pos := [Vector3.ZERO, Vector3.ZERO]
				pos[attacker] = Vector3(pair_sgn * -0.75, 0, 0.35)
				pos[1 - attacker] = Vector3(pair_sgn * 0.75, 0, 0.35)
				_enter_free_faceoff(pos, 1 - attacker, 0.15)
		"finisher":
			if state_t >= _clip_dur("finisher_a") + 0.55:
				_enter_state("down")
		"throw":
			if state_t >= _clip_dur("throw_a") + 0.55:
				_enter_state("down")
		"down":
			# Attacker walk-clears to the pin-entry spot facing
			# velocity (locomotion, never teleport glide).
			# Pin-regrid Dec 21: the old away-from-body spot sat
			# on the head side (finisher end), so the pin entry
			# blend crossed the defender's thigh (shin vs thigh
			# 126.7mm at alpha 0.6, collision gate). Cover
			# placement itself is grid-proven in count (pen 0),
			# so the entry side is re-gridded instead: walk to
			# 0.85m out on the cover side of the exact cover
			# spot (same pin_node/offset formula as "pin"
			# below, 0.20m further along the cover axis), then
			# the blend drops him onto the cover without
			# crossing the legs. Translation grid on recorded
			# telemetry put the pen floor at -19mm for entry
			# nodes on this side vs 126.7mm from (1.42,-0.94);
			# throw downs already end beside this spot.
			var pin_node := Vector3(down_pelvis.x - 0.01 * pair_sgn,
				0, down_pelvis.z - 0.10)
			var clear := Vector3(
				clampf(pin_node.x - pair_sgn * 0.77, -1.9, 1.9), 0,
				clampf(pin_node.z - 0.30 - 0.85, -1.9, 1.9))
			var to_clear := Vector2(clear.x - fpos[attacker].x,
				clear.z - fpos[attacker].z)
			if to_clear.length() > 0.08 and blend_t[attacker] >= blend_dur[attacker]:
				_move_fighter(attacker, to_clear, false, dt)
			else:
				_move_fighter(attacker, Vector2.ZERO, false, dt)
				# At the entry spot, turn on own axis to the
				# cover yaw (pin fyaw -90*sgn): facing the down
				# body side-on swung the idle shin across his
				# thigh in the entry blend (85mm measured);
				# cover-aligned stance drops beside him.
				_face_dir(attacker, Vector2(-pair_sgn, 0), dt)
			if demo:
				if hp[down_who] <= PIN_HP_MAX and state_t >= maxf(1.1, down_dur * 0.75):
					if attacker == 0:
						_do_action("pin")  # demo virtual Pin button (L)
					else:
						_enter_state("pin", attacker)
				elif state_t >= maxf(1.6, down_dur):
					_enter_state("getup", attacker)
			elif attacker == 1 and hp[0] <= PIN_HP_MAX and state_t >= 1.2:
				_enter_state("pin", 1)
			elif state_t >= maxf(3.5, down_dur):
				_enter_state("getup", attacker)
		"getup":
			if state_t >= _clip_dur("getup") + 0.4:
				_enter_free_faceoff()
		"pin":
			if state_t >= 1.7:
				if hp[down_who] > PIN_HP_MAX:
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
		input_source = "keyboard"
		if Input.is_key_pressed(KEY_J):
			_do_action("strike")
		elif Input.is_key_pressed(KEY_K):
			_do_action("grapple")
		elif Input.is_key_pressed(KEY_I):
			_do_action("combo")
		elif Input.is_key_pressed(KEY_U):
			_do_action("throw")
		elif Input.is_key_pressed(KEY_O):
			_do_action("finisher")
		elif Input.is_key_pressed(KEY_L):
			_do_action("pin")
		elif Input.is_key_pressed(KEY_R):
			_do_action("rematch")
		elif Input.is_key_pressed(KEY_P):
			_do_action("prematch")

func _apply_match_frame(_t: float) -> void:
	if state == "down" and (down_slide_m > 0.0 or down_yaw_deg != 0.0):
		# Created-branch rigid slide/earned yaw on the surface,
		# eased over the down duration; pose itself untouched.
		var prog := _smooth(clampf(state_t / maxf(0.01, down_dur), 0.0, 1.0))
		fpos[down_who] = down_from_pos + Vector3(
			down_slide_dir * down_slide_m * prog, 0, 0)
		fyaw[down_who] = down_from_yaw + down_slide_dir * down_yaw_deg * prog
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		var pose: Dictionary = _sample_pose(fclip[k], fclip_t[k], floop[k])
		# last_pose = actual blended pose (entry capture mid-blend
		# snapped toe 103deg when target pose was captured instead)
		if blend_t[k] < blend_dur[k] and not blend_from_pose[k].is_empty():
			var alpha0 := _smooth(blend_t[k] / blend_dur[k])
			var blended := {}
			for bn in pose:
				var qa: Quaternion = blend_from_pose[k][bn]["q"] \
					if blend_from_pose[k].has(bn) else pose[bn]["q"]
				var qb: Quaternion = pose[bn]["q"]
				if qa.dot(qb) < 0.0:
					qb = -qb
				var ta: Vector3 = blend_from_pose[k][bn]["t"] \
					if blend_from_pose[k].has(bn) else pose[bn]["t"]
				blended[bn] = {"q": qa.slerp(qb, alpha0).normalized(),
					"t": ta.lerp(pose[bn]["t"], alpha0)}
			last_pose[k] = blended
		else:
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
			var capped_yaw := _cap_yaw(k, yaw)
			node.rotation.y = capped_yaw
			# no pose lift (lane D); _cap_yaw lane C kept
			node.position = Vector3(pos.x,
				pos.y + float(f["ground_y"]), pos.z)
			# Pelvis anchor ONLY for exact paired entry blends,
			# to the FIXED blend-end nominal pelvis (straight
			# line by construction; anchoring to current nominal
			# curved with the root arc, chord dev 0.586 m). All
			# other blends (free/down/getup/win/entrance/bell)
			# place the node exactly at fpos in place: anchor
			# lag there was the idle glide/orbit defect.
			if true:  # every state-entry/locomotion blend anchors start->fixed end
				if blend_end_pelvis.size() < 2:
					blend_end_pelvis = [Vector3.ZERO, Vector3.ZERO]
				if blend_t[k] <= 1.0 / FPS:
					# Paired/getup clip time is FROZEN during
					# entry blend (_process), so blend-end
					# nominal is the clip pose at fclip_t.
					var end_pose := _sample_pose(fclip[k],
						fclip_t[k], floop[k])
					_apply_blended(f, end_pose, end_pose, 1.0)
					node.position = Vector3(fpos[k].x,
						fpos[k].y + float(f["ground_y"]), fpos[k].z)
					node.rotation.y = deg_to_rad(fyaw[k])
					blend_end_pelvis[k] = _pelvis_world(k)
					_apply_blended(f, from_pose, pose, alpha)
					node.rotation.y = capped_yaw
					node.position = Vector3(pos.x,
						pos.y + float(f["ground_y"]), pos.z)
				var nominal := _pelvis_world(k)
				if blend_from_pelvis[k] != Vector3.ZERO and \
						blend_end_pelvis[k] != Vector3.ZERO:
					var desired: Vector3 = blend_from_pelvis[k].lerp(
						blend_end_pelvis[k], alpha)
					desired.y = nominal.y
					node.position += desired - nominal
		else:
			_apply_blended(f, pose, pose, 1.0)
			node.rotation.y = _cap_yaw(k, deg_to_rad(fyaw[k]))
			node.position = Vector3(fpos[k].x,
				fpos[k].y + float(f["ground_y"]), fpos[k].z)
	frame_blend = [1.0 if blend_t[0] >= blend_dur[0] else blend_t[0] / blend_dur[0],
		1.0 if blend_t[1] >= blend_dur[1] else blend_t[1] / blend_dur[1]]
	# Exact paired clips: source contact rules (limb push broke
	# contact/twist/jump on combo/finisher/reversal, measured
	# contact 0.26-0.28, twist 165deg); self-collision still solved.
	_solve_collision(state in ["bell", "free", "down", "getup", "pin",
		"count", "win", "rematch"], state in ["down", "pin", "count"],
		state not in ["combo"])
	last_pelvis = [_pelvis_world(0), _pelvis_world(1)]
	# Lane B referee: steps to pin side, count candidate clip
	# kneeling through pin/count; crowd posed inside.
	_apply_referee()
	_place_cam(match_t)
	_update_hud()
	_record_telemetry(match_t, state)

func _cap_yaw(k: int, want: float) -> float:
	# Node yaw never flips in one frame (pelvis offset orbits the
	# node origin; a 180 deg snap was a 2 m joint jump). 240 deg/s
	# cap matches _face turn rate.
	if not last_node_yaw_init[k]:
		last_node_yaw[k] = want
		last_node_yaw_init[k] = true
		return want
	var diff := wrapf(want - last_node_yaw[k], -PI, PI)
	var capped: float = last_node_yaw[k] + clampf(diff,
		-deg_to_rad(240.0) / FPS, deg_to_rad(240.0) / FPS)
	last_node_yaw[k] = wrapf(capped, -PI, PI)  # unbounded yaw flipped paired placement (combo contact 0.259)
	return last_node_yaw[k]

func _place_cam(time: float) -> void:
	# Broadcast angle from proof, closer/lower when bodies are down so
	# pin/count bodies stay large in frame.
	var mid: Vector3 = (_pelvis_world(0) + _pelvis_world(1)) * 0.5
	var down_state := state in ["down", "pin", "count", "win"]
	if state.begins_with("entrance"):
		var emid: Vector3 = (_pelvis_world(0) + _pelvis_world(1)) * 0.5
		var etarget := Vector3(clampf(emid.x, -0.5, 2.2),
			clampf(emid.y, 0.2, 1.0), clampf(emid.z, -4.5, -0.5))
		if not cam_target_init:
			cam_target = etarget
			cam_target_init = true
		else:
			cam_target = cam_target.lerp(etarget, 1.0 - pow(0.91, 30.0 / FPS))
		cam.position = Vector3(cam_target.x + 5.6, 3.1,
			cam_target.z + 7.4)
		cam.look_at(cam_target, Vector3.UP)
		return
	var desired := Vector3(clampf(mid.x, -1.2, 1.2),
		clampf(0.35 + mid.y * 0.45, 0.55, 1.22) if down_state
		else clampf(0.68 + mid.y * 0.38, 0.88, 1.22),
		clampf(mid.z * 0.55, -0.55, 0.55))
	if not cam_target_init:
		cam_target = desired
		cam_target_init = true
	else:
		cam_target = cam_target.lerp(desired, 1.0 - pow(0.91, 30.0 / FPS))
	# Orbit gate: camera pans, never orbits (swing was 11.8 deg, cap 6).
	var ang: float = deg_to_rad(-2.5 + 5.0 * clampf(time / duration, 0.0, 1.0))
	var dist := 4.8 if down_state else 5.0
	cam.position = Vector3(cam_target.x + sin(ang) * dist,
		1.7 if down_state else 2.2,
		cam_target.z + cos(ang) * dist)
	cam.look_at(cam_target, Vector3.UP)

func _apply_referee() -> void:
	# Crowd + referee idle from the visuals lane; referee steps to the
	# pin side during down/pin and plays the count candidate clip
	# (803B1646, motion 153) kneeling through pin/count.
	_pose_referee_and_crowd(crowd_clock)
	# Announcer: in ring for prematch, walks ringside after bell
	# (position lerp, prematch sentinel pose keeps playing).
	if not announcer.is_empty():
		var atarget := Vector3(0, 0, 1.05) if state == "prematch" \
			else Vector3(2.9, MAT_TOP_Y, 2.9)
		var adt := clampf(match_t - ref_last_t, 0.0, 0.05)
		var ato := atarget - announcer_pos
		if ato.length() > 0.02:
			announcer_pos += ato.normalized() * minf(ato.length(),
				1.7 * adt)
		var anode: Node3D = announcer["node"]
		anode.position = Vector3(announcer_pos.x,
			announcer_pos.y + float(announcer["ground_y"]),
			announcer_pos.z)
		var ayaw_t := 0.0 if state == "prematch" else -45.0
		announcer_yaw += clampf(wrapf(ayaw_t - announcer_yaw, -180.0, 180.0),
			-180.0 * adt, 180.0 * adt)
		anode.rotation_degrees.y = announcer_yaw
	if proof_referee.is_empty():
		return
	var dt := clampf(match_t - ref_last_t, 0.0, 0.05)
	ref_last_t = match_t
	var near_pin := state in ["down", "pin", "count", "win"]
	var ref_yaw_target := 45.0
	var sgn := pair_sgn
	# Beside the down pelvis (throw: (1.78,0.28) established;
	# finisher pin at (0.98,-0.01): referee kneels beside, clamped in ring).
	var target := Vector3(clampf(down_pelvis.x + sgn * 1.03, -1.9, 1.9), 0,
		clampf(down_pelvis.z - 0.87, -1.9, 1.9)) if near_pin \
		else Vector3(-1.55, 0, -1.55)
	var to_t := target - ref_pos
	to_t.y = 0.0
	if to_t.length() > 0.02:
		ref_pos += to_t.normalized() * minf(to_t.length(), 2.3 * dt)
	var node: Node3D = proof_referee["node"]
	node.position = Vector3(ref_pos.x, float(proof_referee["ground_y"]), ref_pos.z)
	if state in ["pin", "count"]:
		# Kneeling hold through pin; on each count number the exact
		# motion-153 slap segment (80269446, 26f) plays once, timed
		# to the HUD number, then back to the hold.
		var pose: Dictionary
		var slap_t := count_t - float(maxi(pin_count, 1) - 1) * 0.75
		if state == "count" and pin_count >= 1 and slap_t >= 0.0 \
				and slap_t < _clip_dur("ref_slap"):
			pose = _sample_pose("ref_slap", slap_t, false)
		else:
			var ct := state_t if state == "pin" else 1.7 + count_t * 2.02
			pose = _sample_pose("ref_count", ct, true)
		# Crossfade sentinel referee rotation -> exact count pose
		# (no joint jump), and back out after the count.
		var from_pose: Dictionary = proof_referee.get("s_last", {})
		var alpha := _smooth(clampf(state_t / 0.4, 0.0, 1.0)) \
			if state == "pin" else 1.0
		_apply_blended(proof_referee,
			from_pose if not from_pose.is_empty() else pose, pose, alpha)
		ref_override_pose = pose
		ref_blend = 0.0
		ref_yaw_target = -54.0 * sgn
	elif ref_blend < 1.0 and not ref_override_pose.is_empty():
		ref_blend = minf(1.0, ref_blend + dt / 0.4)
		_apply_blended(proof_referee, ref_override_pose,
			proof_referee.get("s_last", {}), _smooth(ref_blend))
		ref_yaw_target = -54.0 * sgn if near_pin else 45.0
	elif near_pin:
		ref_yaw_target = -54.0 * sgn
	else:
		ref_yaw_target = 45.0
	# Yaw turns at bounded rate (was an instant 45 -> -54 snap at
	# down entry, 1.08 m wrist jump in sentinel gate telemetry).
	ref_yaw += clampf(wrapf(ref_yaw_target - ref_yaw, -180.0, 180.0),
		-240.0 * dt, 240.0 * dt)
	node.rotation_degrees.y = ref_yaw
	# Ground clamp (sentinel referee clips incl. kneel/prone hips
	# drops): lift placement so toe never penetrates mat, pose exact.
	# Pin/count exact pose untouched (its shin dip is pre-existing).
	if state in ["pin", "count"]:
		ref_lift = 0.0
	else:
		var rskel: Skeleton3D = proof_referee["skel"]
		rskel.force_update_all_bone_transforms()
		var toe_min := 9.0
		for tn in ["J_Toe_L", "J_Toe_R"]:
			var tw: Vector3 = rskel.global_transform * \
				rskel.get_bone_global_pose(proof_referee["idx"][tn]).origin
			toe_min = minf(toe_min, tw.y)
		var lift_t := clampf(-0.02 - toe_min, 0.0, 0.5)
		ref_lift = lift_t if lift_t > ref_lift else maxf(
			lift_t, ref_lift - 1.5 * dt)
		node.position.y = float(proof_referee["ground_y"]) + ref_lift

func _update_hud() -> void:
	if stick_knob != null:
		stick_knob.position = stick_center \
			+ stick_vector * (stick_radius - 24.0) - Vector2(26, 26)
	for act in btn_flash.keys():
		btn_flash[act] = maxf(0.0, float(btn_flash[act]) - 1.0 / FPS)
		if cluster_btns.has(act):
			var b: Button = cluster_btns[act]
			b.modulate = Color(1.6, 0.75, 0.7) if btn_flash[act] > 0.0 \
				else Color(1, 1, 1)
	if cluster_btns.has("run"):
		(cluster_btns["run"] as Button).modulate = \
			Color(1.6, 0.75, 0.7) if run_held or stick_vector.length() > 0.82 \
			else Color(1, 1, 1)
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
		"controls": {
			"layout": "left virtual stick (touch/mouse drag, full tilt=run) + right labeled round cluster Strike J/Grapple K/Combo I/Chokeslam U/Finisher O/Pin L/Run hold/Rematch R/Prematch P; WASD/arrows+Shift+keys unified via _update_free/_player_action->_do_action; HUD names/HP/momentum stay; caption text dump hidden",
			"stick_center": [stick_center.x, stick_center.y],
			"stick_radius": stick_radius,
			"cluster_buttons": cluster_btns.keys(),
			"input_events": input_events,
			"stick_max_mag": snappedf(stick_max_mag, 0.001),
			"stick_move_frames": stick_move_frames,
			"stick_run_frames": stick_run_frames},
		"physics_events": physics_events,
		"physics_self_test": physics_self_test,
		"stamina_final": [_stamina(0), _stamina(1)],
		"attacker_final": attacker,
		"audio_events": audio_events,
		"entrance": {"dur_s": ENTRANCE_DUR, "walk_clip": "walk 5650ECD5 motion50",
			"pose_clip": "pose17 44364113 motion17 arm-raise FK-measured",
			"themes": ["bannon_theme.m4a", "theme_2k26_02.ogg"],
			"bell": "bell_1.ogg", "nameplate": true, "titantron_label": true},
		"collision": {"max_pen_before_mm": snappedf(float(collision_stats["max_pen_before"]) * 1000.0, 0.1),
			"max_pen_after_mm": snappedf(float(collision_stats["max_pen_after"]) * 1000.0, 0.1),
			"corrections": collision_stats["corrections"],
			"frames": collision_stats["frames"]},
		"gaps": [
			"referee slap 80269446 motion153 candidate, eye-verified in proof; kneeling hold 803B1646 between slaps",
			"reversal pairs exact: punch Venom Strike motion41, grapple/throw/combo Kick Reversal - Holding Foot motion825 (escape removed); combo Bionic Elbow 2 motion50769; finisher Discus Clothesline Combo motion50487 A/D-corrected (Pedigree/Tombstone/Powerbomb7/VSP measured cuff/self-collision, reselected)",
			"arena shell textured bf01 parts, flat 0 (gate); derived copies cap images at 1024",
			"sentinel 943/943 in rotation: crowd 586 body+105 companion, referee 106 body, prematch 56 body+90 companion; companion hash prop/camera tracks sampled as track transforms, never renamed onto body bones"],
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
			if not (state in ["punch", "reversal", "grapple", "throw", "pin", "getup", "combo", "grapple_rev", "finisher"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)
		frame_index += 1
		var done := demo_until_hit or ((states_seen.size() >= 32
			or "rematch" in states_seen)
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
			if not (state in ["punch", "reversal", "grapple", "throw", "pin", "getup", "combo", "grapple_rev", "finisher"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)
