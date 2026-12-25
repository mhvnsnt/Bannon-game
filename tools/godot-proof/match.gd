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
const Cage := preload("res://cage_physics.gd")
const Recovery := preload("res://recovery_physics.gd")
const DEMO_MAX_T := 130.0  # entrances+prematch + full move route
const PIN_HP_MAX := 30.0
const WALK_SPEED := 1.55
const RUN_SPEED := 3.6
const STRAFE_SPEED := 1.15
# Movement fix Dec 22 (owner: zipping/zooming, facing through
# ropes, shooting outside->inside, floating, spinning in place).
# Source root speeds measured from held 2K26 clips: walk motion50
# 5650ECD5 root travel 2.796 m / 0.983 s, run 5650EBD5 2.766 m /
# 0.633 s, step 5650EED5 0.477 m / 0.583 s.  Locomotion clip rate
# is ALWAYS travel speed / source clip speed (was decoupled by
# tired/strafe/align/entrance factors = feet cycling at the wrong
# speed, floating/slide).  Root velocity is a smoothed state
# (accel/decel), never instant; facing == velocity while moving.
const WALK_CLIP_SPEED := 2.844
const RUN_CLIP_SPEED := 4.367
const STEP_CLIP_SPEED := 0.818
const ACCEL := 5.5
const DECEL := 7.0
const RING_CENTRE_MAX := 2.18  # node centre bound; ropes at 2.496, body radius inside
const PAIR_PELVIS_MAX := 2.18  # paired start/end pelvis bound inside ropes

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
var announcer_exit_stage := 0  # monotonic exit waypoints, never regress
var ref_lift := 0.0
# OWNER FEATURE Dec22: funny referee fall KEPT as bounded
# ref-bump (see main.gd referee_bump_clips). Free-state only,
# fighters clear of his corner, 60s cooldown, never
# pin/count/contact; telemetry-flagged, sentinel-gated.
var ref_bump_t := -1.0
var ref_bump_next_t := -1.0  # random schedule, set on first apply
var ref_bump_rng := RandomNumberGenerator.new()
var ref_bump_kick := false  # random variant: prone kicking-air middle
var ref_bump_from_pose := {}
# Canon desk + bounded guest-fan invasion (owner Dec22 Marks/Cody,
# Bob extra, NOT Booker/Corey). Fan runs barricade -> apron corner,
# points, returns; NEVER inside ropes (|x|,|z| >= 2.82 at closest),
# so never pin/count/contact-critical. Starts free-state only;
# play mode random rare, desk segment seeded/reproducible, full
# demo never fires (gates/proof unchanged).
var desk_demo := false
var desk_step := 0
var invasion_t := -1.0
var invasion_next_t := -1.0
var invasion_rng := RandomNumberGenerator.new()
var guest_pos := Vector3(-4.5, -1.067, -8.9)
var guest_yaw := 0.0
var guest_stage := 0
var guest_dir := 1
var guest_hold := 0.0
var guest_walk_t := 0.0
var guest_mode := "sentinel"
var guest_blend_from := {}
var guest_blend_t := 9.0
var guest_last_pose := {}
const GUEST_ROUTE := [Vector3(-4.5, -1.067, -8.9),
	Vector3(-3.6, -1.067, -6.6), Vector3(-3.25, -1.067, -3.4),
	Vector3(-2.82, 0.0, -2.82)]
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
var fvel := [Vector2.ZERO, Vector2.ZERO]  # smoothed root velocity, ring XZ
var blend_from_clip := ["idle", "idle"]
var clip_ground := [{}, {}]  # per-fighter locomotion toe-grounding correction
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
var pair_yaw_deg := -90.0  # pair yaw aligned to current attacker->defender axis
var pair_delta_deg := 0.0  # rotation from base pair yaw -90*sgn
var down_clip := "throw_d"  # defender end-pose clip held in down
var down_pelvis := Vector3(0.75, 0, 1.15)  # world down-body pelvis
# Defender clip root end (local x,z) for down pelvis placement:
# throw_d 91AE3AAD root end (1.146,-0.011), finisher_d EAC96CD4
# root end (0.087,-0.247); world x = node_x - sgn*local_z,
# world z = node_z + local_x at paired yaw -90*sgn.
const DOWN_ROOT_END := {"throw_d": Vector2(1.146, -0.011),
	"finisher_d": Vector2(0.087, -0.247)}
var down_who := 1
# Knockdown/getup/stun/stamina/limb/zoning (owner Dec 25, WWE
# 2K way; recovery_physics.gd): no auto-getup, no float back
# into the ring. Options: --no-stun / --no-stamina (F1/F2 in
# play) turn each meter system off, like 2K match options.
var stun_enabled := true
var stamina_enabled := true
var stun_meter := [0.0, 0.0]
var stun_last_hit_t := [-9.0, -9.0]
var stunned_who := -1
var stun_dur := 0.0
var pending_stun := -1
var stamina_meter := [100.0, 100.0]
var winded := [false, false]
var limb_damage := [{"head": 0.0, "torso": 0.0, "arms": 0.0, "legs": 0.0},
	{"head": 0.0, "torso": 0.0, "arms": 0.0, "legs": 0.0}]
var last_hurt_part := ["", ""]
var fzone := ["ring", "ring"]
var getup_meter := 0.0  # 0..1 fills over down_dur (+mash/quick)
var down_severity := 0.0
var recovery_events: Array = []
var recovery_self_test: Dictionary = {}
var zone_who := -1
var zone_path: Array = []
var zone_idx := 0
var zone_from := ""
var zone_to := ""
var zone_after := "free"  # free | cage_press | carry_next
var zone_seg_start := Vector3.ZERO
var zone_seg_len := 0.0
var zone_seg_idx := -1
var zone_seg_t := 0.0
var zone_style := "step"
var apron_demo_queue: Array = []
var hud_stamina: Array = []
var hud_stun: Array = []
var hud_limb: Array = []
var hud_getup: ColorRect
var hud_getup_label: Label
var hud_options_label: Label
# Steel cage / Hell-in-a-Cell destruction (owner Dec 24-25, WWE
# 2K way, simulation): real 2K26 chain-link panels, cumulative
# impact-energy damage, breakaway panel + hole + ejection only
# when physics earns it. NO charge throw: owner Dec 25 00:40
# rejected the 8.4 m/s Hulk throw and the release before the
# animation threw him. Gorilla Press Slam 2 motion 50880 exact
# pair, measured source frames (467f): overhead plateau, squat
# f280-295, press peak f307, throw f310-345, land f345. Lift ->
# hold/walk at plateau -> press A/grapple resumes the exact
# completion (slam forward); strike resumes and physics takes
# the body ONLY at release frame f310 with simulation velocity
# from strength/mass/height/momentum (cage_physics.gd).
# FIGHTER_STATS are engine tuning values, labelled as such.
const PRESS_CARRY_T := 204.0 / 60.0   # overhead plateau hold
const PRESS_SQUAT_F := 280
const PRESS_RELEASE_F := 310
const PRESS_RELEASE_T := 310.0 / 60.0
const PRESS_LAND_F := 345
const FIGHTER_STATS := [
	{"strength": 90.0, "mass_kg": 118.0, "height_m": 1.93},
	{"strength": 78.0, "mass_kg": 102.0, "height_m": 1.85}]
var cage_on := false
var cage = null
var cage_nodes: Array = []
var cage_self_test: Dictionary = {}
var cage_phase := "lift"  # lift -> hold -> resume_slam/resume_toss
var cage_hold_t := 0.0
var cage_demo_cycle := 0
var cage_level := 1
var cage_body: Dictionary = {}
var cage_events: Array = []
var cage_tumble := 0.0
var cage_land_pos := Vector3.ZERO
var cage_throw_dir := Vector3(1, 0, 0)
# Carry system (owner Dec 24, WWE 2K way): hold RB (joypad right
# shoulder) / G / APEX LIFT near opponent + direction picks the
# carry position; walk while holding; release = slam branch,
# strike = toss branch, combo = signature branch, finisher =
# finisher branch. Every position is an exact source pair;
# J_Opponent positions place defender at attacker J_Opponent
# frame-0 (converted (x,-y,z) cm->m, contact-measured), as_is positions use the
# shared-space _place_pair. carry_t = defender root-height
# plateau frame/60 measured from the source clip.
const CARRY := {
	"overhead": {"label": "Gorilla Press (overhead carry)",
		"clip_a": "press_a", "clip_d": "press_d", "mode": "jopp",
		"jopp": Vector3(-0.154, 0, -1.271), "carry_t": 3.4, "release_t": 310.0 / 60.0,
		"slot": "grapple hold RB + up / signature / finisher"},
	"fireman": {"label": "Fireman's Carry",
		"clip_a": "fire_a", "clip_d": "fire_d", "mode": "jopp",
		"jopp": Vector3(-0.03, 0, -0.86), "carry_t": 1.2,
		"slot": "grapple hold RB + left"},
	"powerbomb": {"label": "Powerbomb carry",
		"clip_a": "pb_a", "clip_d": "pb_d", "mode": "asis",
		"jopp": Vector3.ZERO, "carry_t": 2.7,
		"slot": "grapple hold RB + right / finisher"},
	"shoulder": {"label": "Shoulder carry (Samoan Drop 5)",
		"clip_a": "samoa_a", "clip_d": "samoa_d", "mode": "asis",
		"jopp": Vector3.ZERO, "carry_t": 2.7,
		"slot": "grapple hold RB (no direction)"},
	"tombstone": {"label": "Tombstone carry",
		"clip_a": "tomb_a", "clip_d": "tomb_d", "mode": "jopp",
		"jopp": Vector3(-0.05, 0, -1.03), "carry_t": 1.1,
		"slot": "grapple hold RB + down / signature"},
	"marching": {"label": "Marching Suplex carry walk",
		"clip_a": "march_a", "clip_d": "march_d", "mode": "jopp",
		"jopp": Vector3(-0.21, 0, -1.06), "carry_t": 3.6,
		"slot": "grapple hold RB + run"},
	"cradle": {"label": "Cradle carry (Fallaway Slam 3)",
		"clip_a": "cradle_a", "clip_d": "cradle_d", "mode": "jopp",
		"jopp": Vector3(0.001, 0, -1.483), "carry_t": 2.4,
		"slot": "grapple hold RB + down (WWE cradle)"},
}
var carry_pos := "overhead"
var carry_branch := "slam"
var carry_walk_t := 0.0
var carry_walking := false
var carry_events: Array = []
var carry_demo_queue: Array = []
var charge_bar: ColorRect
var charge_label: Label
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
var entrance_wp := 0
var entrance_pose_t := -1.0
var last_node_yaw := [0.0, 0.0]
var last_node_yaw_init := [false, false]
const ENTRANCE_DUR := 9.5  # max; actual legs timed by distance/speed in _update_entrance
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
		if arg == "--cage":
			cage_on = true
		if arg in ["--no-stun", "--stun-off"]:
			stun_enabled = false
		if arg in ["--no-stamina", "--stamina-off"]:
			stamina_enabled = false
	duration = DEMO_MAX_T
	_environment()
	_load_match_clips()
	if not orbit_light:
		_load_arena_and_ring()
	fighters.append(_load_fighter("res://assets/bannon_2k26rig.glb", "BANNON"))
	fighters.append(_load_fighter("res://assets/viper_2k26rig.glb", "VIPER"))
	_bind_lengths()
	_measure_clip_ground()
	# Visuals 1504690 into the playable: real referee_00_2019 +
	# crowd 64 (textured audience), posed every frame below.
	# Lighting is main.gd _environment() single-owner rig, above.
	if not orbit_light:
		_load_referee_and_crowd()
	if demo_from in ["cage", "recovery"]:
		cage_on = true
	if cage_on and not orbit_light:
		_build_cage()
	cage_self_test = Cage.self_test()
	print("cage physics self_test pass=", cage_self_test["pass"],
		" checks=", cage_self_test["checks"])
	if not cage_self_test["pass"]:
		push_error("MATCH FAIL: cage physics self-test")
		get_tree().quit(3)
	recovery_self_test = Recovery.self_test()
	print("recovery self_test pass=", recovery_self_test["pass"],
		" checks=", recovery_self_test["checks"],
		" stun=", stun_enabled, " stamina=", stamina_enabled)
	if not recovery_self_test["pass"]:
		push_error("MATCH FAIL: recovery self-test")
		get_tree().quit(3)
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
	if demo_from != "":
		# Segment presets start mid-match: ring announcer has
		# already introduced (prematch pointing) and exited.
		# He must not be standing in-ring during combo/throw
		# segments (combo-video crowd-member-in-ring); full
		# route keeps prematch in-ring pointing + corner exit.
		announcer_pos = Vector3(2.9, MAT_TOP_Y, 2.9)
	# Short proof capture segments (full render OOMs under shared VM
	# load; segments concatenate into the full proof video). Presets
	# carry the exact hp/states the full demo would have at that point.
	if demo_from == "marks_cody":
		# Seeded canon segment: Marks prematch in ring, Bob at
		# table, Cody sober->coked->sober at desk, guest fan
		# bounded apron invasion. Fighters hold faceoff.
		desk_demo = true
		announcer_pos = Vector3(0, 0, 1.05)
		fpos = [Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0)]
		fyaw = [90.0, -90.0]
		set_cody_attire("sober")
		_enter_state("prematch", 0)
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
	if demo_from == "cage":
		# Segment proof, simulation: lift -> hold/walk -> strike
		# resumes exact clip, release at f310, normal-strength
		# toss bends east panel, body stops inside. Second press
		# toss into the weakened panel detaches it, hole +
		# ejection + panel falls. Deterministic.
		hp = [100.0, 100.0]
		states_seen = ["bell", "free"]
		fpos = [Vector3(-0.4, 0, 0), Vector3(0.9, 0, 0)]
		fyaw = [90.0, -90.0]
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
		_enter_state("free")
		_apply_match_frame(0.0)
		_enter_state("cage_press", 0)
	if demo_from == "recovery":
		# Segment proof: ejected down OUTSIDE cage -> getup meter
		# -> get up in place outside -> hole/apron/ropes zoning
		# back in. Normal speed only (owner: no slow motion
		# unless asked).
		hp = [100.0, 68.0]
		stun_meter = [0.0, 45.2]
		limb_damage[1]["torso"] = 17.6
		last_hurt_part[1] = "torso"
		recovery_events.append({"t": 0.0, "event": "damage",
			"who": 1, "part": "torso", "limb_stage": "yellow",
			"stun": 45.2, "stamina_atk": 88.0})
		states_seen = ["bell", "free", "cage_press", "cage_fly"]
		fpos = [Vector3(0.4, 0, -0.4), Vector3(5.79, -1.067, -0.84)]
		fyaw = [90.0, -90.0]
		cage_body = {"pos": fpos[1], "vel": Vector3.ZERO,
			"ejected": true, "stopped": true}
		cage_land_pos = fpos[1]
		if cage != null:
			cage.panels[10]["damage"] = 1.478
			cage.panels[10]["state"] = "falling"
			cage.panels[10]["pos"] = Vector3(5.1, -1.0, -1.02)
			cage.panels[10]["rot"] = Vector3(82.0, 90.0, 0.0)
			cage.panels[10]["vel"] = Vector3.ZERO
			cage.panels[10]["ang_vel"] = Vector3.ZERO
			_sync_cage_nodes()
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
		_enter_state("cage_down", 0)
	if demo_from == "apron":
		# Segment proof, every entry variant normal speed:
		# ringside -> climb apron -> step through ropes -> ring;
		# ring -> step out -> apron -> down -> ringside;
		# slide-in (716); slide-out (717); corner in (167).
		hp = [100.0, 100.0]
		states_seen = ["bell", "free"]
		fpos = [Vector3(-0.4, 0, -0.4), Vector3(3.9, -1.067, 0.4)]
		fyaw = [90.0, -90.0]
		fzone = ["ring", "ringside"]
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
		apron_demo_queue = [["ring", "step"], ["ringside", "step"],
			["ring", "slide"], ["ringside", "slide"],
			["ring", "corner"]]
		_enter_state("free")
		_apply_match_frame(0.0)
		_next_apron_demo()
	if demo_from.begins_with("carry"):
		# Segment proof: every carry position lift -> hold ->
		# walk -> slam branch, exact source pairs, labelled.
		hp = [100.0, 100.0]
		states_seen = ["bell", "free"]
		carry_demo_queue = ["cradle", "fireman", "powerbomb", "shoulder",
			"tombstone", "marching", "overhead"]
		if demo_from.contains(":"):
			carry_demo_queue = demo_from.split(":")[1].split(",")
		fpos = [Vector3(-0.4, 0, 0), Vector3(0.9, 0, 0)]
		fyaw = [90.0, -90.0]
		plate_bg.visible = false
		plate_name.visible = false
		plate_sub.visible = false
		tron_label.visible = false
		_enter_state("free")
		_apply_match_frame(0.0)
		carry_pos = carry_demo_queue.pop_front()
		_enter_state("carry_lift", 0)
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
	# 2K26 stamina meter (tuning OURS): drains on offence/run/
	# reversals/carry, regens resting/down, empty = winded.
	# Option off = always fresh, meter hidden from gameplay.
	if not stamina_enabled:
		return 1.0
	return clampf(stamina_meter[k] / 100.0, 0.0, 1.0)

func _worst_limb(k: int) -> float:
	var w := 0.0
	for part in Recovery.LIMBS:
		w = maxf(w, float(limb_damage[k][part]))
	return w

func _can_reverse(k: int) -> Dictionary:
	# 2K: stunned cannot reverse; empty stamina cannot reverse.
	if stun_enabled and (stunned_who == k or pending_stun == k):
		return {"ok": false, "reason": "stunned"}
	if stamina_enabled and stamina_meter[k] <= 0.5:
		return {"ok": false, "reason": "winded_no_stamina"}
	return {"ok": true, "reason": ""}

func _begin_knockdown(def: int, severity: float, source: String,
		branch_get_up_s := 0.0) -> void:
	# Getup timing the 2K way: down time from move severity +
	# stun + stamina + HP + worst limb; getup meter fills over
	# it (mash/quick-getup can shorten, never instant-auto).
	down_severity = severity
	down_dur = Recovery.getup_duration(severity,
		stun_meter[def] if stun_enabled else 0.0,
		_stamina(def), hp[def] / 100.0, _worst_limb(def),
		branch_get_up_s)
	getup_meter = 0.0
	fzone[def] = Recovery.zone_at(fpos[def]) \
		if not (cage_on and cage_body.get("ejected", false)) \
		else "outside_cage"
	recovery_events.append({"t": snappedf(match_t, 0.01),
		"event": "knockdown", "who": def, "source": source,
		"severity": severity, "down_dur_s": snappedf(down_dur, 0.01),
		"zone": fzone[def], "stun": snappedf(stun_meter[def], 0.1),
		"stamina": snappedf(stamina_meter[def], 0.1),
		"hurt_part": last_hurt_part[def],
		"limbs": limb_damage[def].duplicate()})
	print("knockdown ", NAMES[def], " src=", source, " dur=",
		snappedf(down_dur, 0.01), " zone=", fzone[def],
		" stun=", snappedf(stun_meter[def], 0.1),
		" stamina=", snappedf(stamina_meter[def], 0.1))

func _tick_recovery(dt: float) -> void:
	for k in 2:
		if stun_enabled and stunned_who != k \
				and match_t - stun_last_hit_t[k] > 2.0:
			stun_meter[k] = maxf(0.0, stun_meter[k] - 7.0 * dt)
		if stamina_enabled:
			var regen := 0.0
			if state in ["down", "cage_down", "carry_down"]:
				regen = 11.0 if k == down_who else 6.0
			elif state == "free" and fvel[k].length() < 0.25:
				regen = 8.0
			elif state == "free":
				regen = 2.5
			if float(limb_damage[k]["torso"]) >= 70.0:
				regen *= 0.5  # red torso: slower recovery
			stamina_meter[k] = clampf(
				stamina_meter[k] + regen * dt, 0.0, 100.0)
			if winded[k] and stamina_meter[k] > 35.0:
				winded[k] = false
				recovery_events.append({"t": snappedf(match_t, 0.01),
					"event": "winded_end", "who": k})
	# Getup meter fills only while actually down.
	if state in ["down", "cage_down", "carry_down"]:
		var rate := 1.0 / maxf(0.1, down_dur)
		# AI mashes at its recovery rate; player mashes with
		# strike/grapple inputs (_do_action adds meter).
		if down_who == 1:
			rate *= 1.12
		getup_meter = clampf(getup_meter + rate * dt, 0.0, 1.0)

func _next_apron_demo() -> void:
	if apron_demo_queue.is_empty():
		_enter_free_faceoff()
		return
	var nxt: Array = apron_demo_queue.pop_front()
	if not _start_zone_move(1, nxt[0], "apron_next", nxt[1]):
		_next_apron_demo()

func _start_zone_move(k: int, to_zone: String,
		after := "free", style := "step") -> bool:
	var from_zone: String = fzone[k]
	var hole_dir := Vector3.ZERO
	if from_zone == "outside_cage":
		hole_dir = Recovery.side_dir(fpos[k])
	zone_style = style
	zone_path = Recovery.zone_path(fpos[k], from_zone, to_zone,
		hole_dir, style)
	if zone_path.is_empty():
		return false
	zone_who = k
	zone_idx = 0
	zone_seg_idx = -1
	zone_from = from_zone
	zone_to = to_zone
	zone_after = after
	recovery_events.append({"t": snappedf(match_t, 0.01),
		"event": "zone_move_start", "who": k, "from": from_zone,
		"to": to_zone,
		"style": style,
		"kinds": zone_path.map(func(p): return p["kind"]),
		"clips": zone_path.map(func(p): return Recovery.ZONE_CLIPS.get(p["kind"], "walk"))})
	var bt := blend_t.duplicate()
	var bd := blend_dur.duplicate()
	_enter_state("zone_move", attacker)
	# Chained zone moves (apron demo queue, cage re-entry) must
	# not reset an in-flight leg-end blend: alpha snapped to 1
	# for one frame, pelvis jump 0.25m measured.
	if bt[0] < 9.0:
		blend_t = bt
		blend_dur = bd
	return true

func _update_zone_move(dt: float) -> void:
	var k := zone_who
	var other := 1 - k
	_set_fighter(other, "idle", 0.37 if other == 1 else 0.0, true)
	if zone_idx >= zone_path.size():
		fzone[k] = zone_to
		recovery_events.append({"t": snappedf(match_t, 0.01),
			"event": "zone_move_done", "who": k, "zone": zone_to,
			"pos": [snappedf(fpos[k].x, 0.01),
				snappedf(fpos[k].y, 0.01),
				snappedf(fpos[k].z, 0.01)]})
		var after := zone_after
		zone_who = -1
		if after == "cage_press":
			_enter_state("cage_press", 0)
		elif after == "apron_next":
			_next_apron_demo()
		elif after == "carry_next":
			carry_pos = carry_demo_queue.pop_front()
			_enter_state("carry_lift", 0)
		else:
			if demo and demo_from == "cage" and cage_demo_cycle == 0:
				cage_demo_cycle = 1  # re-entered; walk to 2nd press
			_enter_free_faceoff()
		return
	var wp: Dictionary = zone_path[zone_idx]
	var target: Vector3 = wp["pos"]
	var kind: String = wp["kind"]
	if zone_seg_idx != zone_idx:
		zone_seg_idx = zone_idx
		zone_seg_t = 0.0
		zone_seg_start = fpos[k]
		zone_seg_len = maxf(0.01, Vector2(target.x - fpos[k].x,
			target.z - fpos[k].z).length())
		# Actual 2K26 entry animation for this leg (owner Dec 25):
		# climb onto apron, step through ropes, slide in/out,
		# corner reposition. Walk only on ringside/hole legs.
		var zclip: String = Recovery.ZONE_CLIPS.get(kind, "walk")
		if zclip != "walk" and clips.has(zclip):
			blend_capture_next[k] = true
			blend_t[k] = 9.0
			blend_dur[k] = 0.6
			var rev := kind == "ropes_out"
			_set_fighter(k, zclip,
				_clip_dur(zclip) if rev else 0.0, false,
				-1.0 if rev else 1.0)
			recovery_events.append({"t": snappedf(match_t, 0.01),
				"event": "zone_clip", "who": k, "kind": kind,
				"clip": zclip, "reversed": rev})
		else:
			_set_fighter(k, "walk", 0.0, true,
				float(wp["speed"]) / WALK_CLIP_SPEED)
	zone_seg_t += dt
	var speed := float(wp["speed"])
	if float(limb_damage[k]["legs"]) >= 70.0:
		speed *= 0.75
	var zclip2: String = Recovery.ZONE_CLIPS.get(kind, "walk")
	var dur: float
	if zclip2 != "walk" and clips.has(zclip2):
		# Segment lasts the exact clip; position follows clip
		# progress start->target (root stripped at bake, pose
		# exact). Long climb/corner clips play at source rate.
		dur = _clip_dur(zclip2)
	else:
		dur = zone_seg_len / maxf(0.1, speed)
	var prog := clampf(zone_seg_t / maxf(0.01, dur), 0.0, 1.0)
	var eased := prog * prog * (3.0 - 2.0 * prog)
	fpos[k] = zone_seg_start.lerp(target, eased)
	# Folded-root clips (slide in/out, apron down) carry the
	# height change in hips net; fpos.y stays at segment start
	# or height double-counts (pelvis 1.72m measured). Flat-root
	# clips (step-thru, corner, climb) take eased fpos.y.
	if zclip2 in ["slide_in", "slide_out", "apron_down", "roll_out"]:
		fpos[k].y = zone_seg_start.y
	var dir2 := Vector2(target.x - zone_seg_start.x,
		target.z - zone_seg_start.z)
	if dir2.length() > 0.01:
		_face_dir(k, dir2, dt, 180.0)
	if prog >= 1.0:
		fpos[k] = target
		zone_idx += 1
		# Switch pose the same frame fpos.y snaps to target:
		# folded-root clip net already at target height, one
		# more frame of it at target fpos.y double-counts
		# +1.07m (pelvis jump measured). Idle blend carries
		# net hips to standing at the new zone height.
		blend_capture_next[k] = true
		blend_t[k] = 9.0
		blend_dur[k] = 0.6
		_set_fighter(k, "idle", 0.0, true)
		# Blend-from pose was at segment-start height; offset
		# its hips by the height delta so pelvis is continuous
		# across the fpos.y snap (1.07m jump measured).
		if zclip2 in ["slide_in", "slide_out", "apron_down",
				"roll_out"] and blend_from_pose[k].has("J_Hips"):
			var hp: Dictionary = blend_from_pose[k]["J_Hips"]
			hp["t"] = hp["t"] + Vector3(0,
				zone_seg_start.y - target.y, 0)
			blend_from_pose[k]["J_Hips"] = hp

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
	var can_rev := _can_reverse(def)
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
	if bool(rev["success"]) and not bool(can_rev["ok"]):
		rev["success"] = false
		rev["blocked_reason"] = can_rev["reason"]
		recovery_events.append({"t": snappedf(match_t, 0.01),
			"event": "reversal_blocked", "who": def,
			"reason": can_rev["reason"], "move": move})
	if bool(rev["success"]):
		if stamina_enabled:
			stamina_meter[def] = maxf(0.0,
				stamina_meter[def] - 9.0)  # 2K26 reversal drain
			if stamina_meter[def] <= 0.5:
				winded[def] = true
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
	# Getup timing 2K way (recovery_physics): severity + stun +
	# stamina + HP + limb + branch selector. No compressed
	# auto-getup; wrecked stays down measurably longer.
	_begin_knockdown(def, 22.0, "throw_finisher",
		float(branch["get_up_s"]))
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
	# Stamina (yellow, purple when winded) + stun (orange) +
	# limb damage H/T/A/L coloured yellow/orange/red, per 2K HUD.
	hud_stamina = [_dyn_bar(layer, Vector2(28, 78), Color(0.95, 0.85, 0.25), 180.0, 7.0),
		_dyn_bar(layer, Vector2(752, 78), Color(0.95, 0.85, 0.25), 180.0, 7.0)]
	hud_stun = [_dyn_bar(layer, Vector2(28, 92), Color(0.98, 0.55, 0.10), 180.0, 7.0),
		_dyn_bar(layer, Vector2(752, 92), Color(0.98, 0.55, 0.10), 180.0, 7.0)]
	_label(layer, "STAMINA", Vector2(214, 74), 11, Color(0.95, 0.85, 0.25))
	_label(layer, "STUN", Vector2(214, 88), 11, Color(0.98, 0.55, 0.10))
	hud_limb = [[], []]
	for k in 2:
		for i in Recovery.LIMBS.size():
			var lx := 28 + i * 46 if k == 0 else 752 + i * 46
			hud_limb[k].append(_label(layer,
				Recovery.LIMBS[i].substr(0, 1).to_upper(),
				Vector2(lx, 104), 13, Color(0.75, 0.78, 0.82)))
	hud_options_label = _label(layer, "", Vector2(400, 14), 12,
		Color(0.85, 0.88, 0.92))
	hud_getup_label = _label(layer, "", Vector2(420, 452), 15,
		Color(1, 1, 1))
	hud_getup = _dyn_bar(layer, Vector2(380, 474),
		Color(0.35, 0.95, 0.45), 200.0, 10.0)
	big_label = _label(layer, "", Vector2(430, 210), 64, Color(1, 1, 1))
	sub_label = _label(layer, "", Vector2(24, 478), 19, Color(1, 1, 1))
	sub_label.visible = false  # text dumps off; names/bars/buttons stay
	plate_bg = ColorRect.new()
	plate_bg.position = Vector2(176, 452)
	plate_bg.size = Vector2(300, 62)
	plate_bg.color = Color(0.04, 0.04, 0.07, 0.88)
	plate_bg.visible = false
	layer.add_child(plate_bg)
	plate_name = _label(layer, "", Vector2(192, 456), 30, Color(1, 1, 1))
	plate_sub = _label(layer, "", Vector2(194, 490), 13, Color(0.85, 0.85, 0.9))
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
	# APEX charge pips: small bar under APEX LIFT, only while
	# charging (presentation standard: no centre-screen text).
	charge_label = _label(layer, "CHARGE", Vector2(778, 330), 12,
		Color(1.0, 0.71, 0.0, 0.95))
	charge_label.visible = false
	charge_bar = _dyn_bar(layer, Vector2(762, 348),
		Color(1.0, 0.71, 0.0), 100.0, 9.0)
	charge_bar.visible = false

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
	# OWNER CONTROLS LAW 2026-12-22 (lane K): RIGHT side is EXACTLY the
	# web live-preview buttons - 3x2 round grid, same symbols/labels/colors:
	# DODGE/REV LIGHT ATK HEAVY ATK / FINISHER STRIKE+ GRAB, APEX LIFT
	# joystick above the grid, RB/RUN/MOD pills above the MOVE stick.
	# The old Chokeslam/Combo/Strike/Grapple cluster is retired - owner
	# verdict: those are NOT the BANNON buttons. -- Muse Cape
	var apex_center := Vector2(812, 252)
	var apex_base := Panel.new()
	apex_base.position = apex_center - Vector2(53, 53)
	apex_base.size = Vector2(106, 106)
	apex_base.add_theme_stylebox_override("panel",
		_round_style(Color(0.05, 0.05, 0.09, 0.45), Color(1.0, 0.71, 0.0, 0.85)))
	apex_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(apex_base)
	var apex_knob := Panel.new()
	apex_knob.size = Vector2(46, 46)
	apex_knob.position = apex_center - Vector2(23, 23)
	apex_knob.add_theme_stylebox_override("panel",
		_round_style(Color(1.0, 0.71, 0.0, 0.9), Color(1, 1, 1, 0.9), 3))
	apex_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(apex_knob)
	var apex_label := _label(layer, "APEX LIFT", apex_center + Vector2(-34, 56), 14, Color(1.0, 0.71, 0.0, 0.95))
	apex_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cluster_btns["apex_lift"] = apex_base
	cluster_btns["move_stick"] = stick_base
	# RB / RUN / MOD pills above MOVE stick (web pillBtns parity)
	var pills := [["RB", "zone"], ["RUN", "run"], ["MOD", "mod"]]
	for i in pills.size():
		var pb := Button.new()
		pb.text = pills[i][0]
		pb.focus_mode = Control.FOCUS_NONE
		pb.size = Vector2(56, 34)
		pb.position = Vector2(20, 300 + i * 41)
		pb.add_theme_font_size_override("font_size", 14)
		pb.add_theme_color_override("font_color", Color(1, 1, 1))
		pb.add_theme_stylebox_override("normal",
			_round_style(Color(0.05, 0.05, 0.09, 0.6), Color(1, 1, 1, 0.7)))
		pb.add_theme_stylebox_override("pressed",
			_round_style(Color(0.85, 0.2, 0.18, 0.85), Color(1, 1, 1, 1.0), 3))
		var pact: String = pills[i][1]
		cluster_btns[pact] = pb
		if pact == "run":
			pb.button_down.connect(func() -> void:
				run_held = true
				input_source = "cluster-button"
				_record_input("run", true))
			pb.button_up.connect(func() -> void: run_held = false)
		else:
			pb.pressed.connect(func() -> void:
				input_source = "cluster-button"
				_player_action(pact))
		layer.add_child(pb)
	# label, action, center, diameter, border color (web hex parity)
	var specs := [
		["\u25c7\nDODGE/REV", "block", Vector2(700, 392), 72, Color("aaccff")],
		["\u25a1\nLIGHT ATK", "strike", Vector2(778, 392), 72, Color("00a8e8")],
		["\u2715\nHEAVY ATK", "combo", Vector2(856, 392), 72, Color("00cc66")],
		["\u2605\nFINISHER", "finisher", Vector2(700, 470), 72, Color("ffd700")],
		["\u25b3\nSTRIKE+", "throw", Vector2(778, 470), 72, Color("ff2244")],
		["\u25cb\nGRAB", "grapple", Vector2(856, 470), 72, Color("aa55ff")],
		["Rematch R", "rematch", Vector2(790, 150), 56, Color(1, 1, 1, 0.6)],
		["Prematch P", "prematch", Vector2(862, 150), 56, Color(1, 1, 1, 0.6)]]
	for spec in specs:
		var b := Button.new()
		b.text = spec[0]
		b.focus_mode = Control.FOCUS_NONE
		var d := float(spec[3])
		b.size = Vector2(d, d) if d >= 64.0 else Vector2(86, 34)
		b.position = spec[2] - b.size * 0.5
		b.add_theme_font_size_override("font_size", 13 if d >= 64.0 else 12)
		b.add_theme_color_override("font_color", Color(1, 1, 1))
		b.add_theme_stylebox_override("normal",
			_round_style(Color(0.05, 0.05, 0.09, 0.72), spec[4], 3))
		b.add_theme_stylebox_override("hover",
			_round_style(Color(0.2, 0.2, 0.3, 0.8), spec[4], 3))
		b.add_theme_stylebox_override("pressed",
			_round_style(Color(0.85, 0.2, 0.18, 0.85), Color(1, 1, 1, 1.0), 3))
		var act: String = spec[1]
		cluster_btns[act] = b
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
	# APEX LIFT hold = Gorilla Press carry (owner controls layout:
	# apex joystick above the grid). Press lifts, hold walks,
	# release RB slams, strike tosses at animation release f310.
	if not demo and cage_on:
		var apex_c := Vector2(812, 252)
		if event is InputEventScreenTouch:
			var tt := event as InputEventScreenTouch
			if tt.position.distance_to(apex_c) <= 70.0:
				set_meta("apex_held", tt.pressed)
				if tt.pressed:
					input_source = "apex-lift"
					_player_action("apex_lift")
		elif event is InputEventMouseButton:
			var mb2 := event as InputEventMouseButton
			if mb2.button_index == MOUSE_BUTTON_LEFT \
					and mb2.position.distance_to(apex_c) <= 70.0:
				set_meta("apex_held", mb2.pressed)
				if mb2.pressed:
					input_source = "apex-lift"
					_player_action("apex_lift")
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
	# Locomotion clip changes always capture a short pose blend
	# (was capture-once: later walk<->idle changes snapped pose).
	var loco_change: bool = state in ["free", "entrance0",
		"entrance1", "down"] and clip in ["walk", "run", "idle",
		"step", "pose17"] and fclip[k] != clip
	# Loco clip change ALWAYS recaptures from last_pose (actual
	# blended pose): gating on blend_t>=blend_dur meant a second
	# change inside 0.15s (entrance step->walk at corner ropes)
	# swapped the blend target with no capture and Viper wrist
	# teleported 0.28m / 91deg in one frame (f902).
	if loco_change or (blend_t[k] >= blend_dur[k]
			and blend_capture_next[k]):
		blend_capture_next[k] = false
		if state in ["free", "entrance0", "entrance1", "down"] and \
				clip in ["walk", "run", "idle", "step", "pose17"]:
			blend_dur[k] = 1.00 if clip == "pose17" else 0.15
		blend_from_clip[k] = fclip[k]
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

func _measure_clip_ground() -> void:
	# Pelvis grounding (owner Dec 22 floating): bind-pose ground_y
	# left Bannon toe-min median +14 mm and Viper -7 mm in idle,
	# and walk-cycle toes higher.  Measure each strip-root
	# locomotion/idle clip's lowest toe over its cycle on each rig
	# and store the node-y correction that puts that toe at
	# +5 mm.  Paired exact clips get no correction (roots exact).
	for k in fighters.size():
		var f: Dictionary = fighters[k]
		var node: Node3D = f["node"]
		for clip in ["idle", "walk", "run", "step", "pose17"]:
			if not clips.has(clip):
				continue
			var frames: int = int(clips[clip]["frames"])
			var toe_lo := 9.0
			for fi in range(0, frames, 2):
				var pose := _sample_pose(clip,
					float(fi) / float(clips[clip]["fps"]), true)
				_apply_blended(f, pose, pose, 1.0, false) # measurement probe
				node.position = Vector3(0, float(f["ground_y"]), 0)
				node.rotation.y = deg_to_rad(90.0)
				var skel: Skeleton3D = f["skel"]
				skel.force_update_all_bone_transforms()
				for tn in ["J_Toe_L", "J_Toe_R"]:
					toe_lo = minf(toe_lo, _joint_world(f, tn).y)
			clip_ground[k][clip] = clampf(0.005 - toe_lo, -0.06, 0.06)
		print("clip ground fighter", k, " ", clip_ground[k])

func _ground_corr(k: int, clip: String) -> float:
	return float(clip_ground[k].get(clip, 0.0))

func _rot_xz(v: Vector3, deg: float) -> Vector3:
	# Godot Y rotation: x' = x cos + z sin, z' = -x sin + z cos.
	var r := deg_to_rad(deg)
	return Vector3(v.x * cos(r) + v.z * sin(r), v.y,
		-v.x * sin(r) + v.z * cos(r))

func _place_pair(atk: int, def: int, clip_a: String, clip_d: String,
		sgn: float) -> void:
	# Try both mirror variants of the exact pair and keep the
	# placement with least blend travel/yaw turn where they stand
	# (x-side sign alone picked the variant whose chokeslam
	# upper-arm/thigh penetration measured 46.4 mm; the other
	# mirror is the baseline-clean geometry).
	var fyaw0 := fyaw.duplicate()
	var best_state: Array = []
	var best_score := 1e18
	for cand_sgn in [sgn, -sgn]:
		fyaw = fyaw0.duplicate()
		var sc := _place_pair_sgn(atk, def, clip_a, clip_d, cand_sgn)
		if sc < best_score:
			best_score = sc
			best_state = [fpos.duplicate(), fyaw.duplicate(),
				pair_sgn, pair_yaw_deg, pair_delta_deg]
	fpos = best_state[0]
	fyaw = best_state[1]
	pair_sgn = best_state[2]
	pair_yaw_deg = best_state[3]
	pair_delta_deg = best_state[4]
	fvel = [Vector2.ZERO, Vector2.ZERO]

func _place_pair_sgn(atk: int, def: int, clip_a: String,
		clip_d: String, sgn: float) -> float:
	pair_sgn = sgn
	# Paired placement IN PLACE, axis-aligned (owner Dec 22
	# zipping/spinning): clips and relative placement are the
	# exact source pair, untouched; the shared origin translates
	# to where the fighters stand and the pair yaw rotates so
	# the pair axis matches the current attacker->defender axis
	# (was fixed ring-centre nodes at fixed +-90 yaw: triggering
	# near the ropes or on a diagonal blend-glided/spun both
	# bodies to the centre).  Origin clamped so pair start
	# pelvises stay inside 2.18 and end pelvises inside 2.35
	# (ropes at 2.496, never through them).
	var base_yaw := -90.0 * sgn
	# Viper-attacker +0.28 offset compensates rig rest-hips
	# delta (original placement; applying it to Bannon broke
	# punch contact 0.19 -> 0.44 measured).
	var node_off := {atk: Vector3(-sgn * 0.28, 0, 0) if atk == 1 \
		else Vector3.ZERO, def: Vector3.ZERO}
	var eff := []  # [offset, bound] start+end pelvis offsets
	var eff_t0 := {}
	for spec in [[atk, clip_a], [def, clip_d]]:
		var k: int = spec[0]
		var clip: String = spec[1]
		var f: Dictionary = fighters[k]
		var node: Node3D = f["node"]
		for ti in 9:
			var t := _clip_dur(clip) * float(ti) / 8.0
			if ti == 8:
				t = maxf(0.0, _clip_dur(clip) - 1.0 / FPS)
			var pose := _sample_pose(clip, t, false)
			_apply_blended(f, pose, pose, 1.0, false) # measurement probe
			node.position = Vector3(0, float(f["ground_y"]), 0)
			node.rotation.y = deg_to_rad(base_yaw)
			var off := _pelvis_world(k)
			off.y = 0.0
			off += node_off[k]
			eff.append([off, PAIR_PELVIS_MAX if ti == 0 else 2.30])
			if ti == 0:
				eff_t0[k] = off
	# Align pair axis to current attacker->defender axis.
	var axis0: Vector3 = eff_t0[def] - eff_t0[atk]
	var desired := axis0
	if last_pelvis.size() == 2:
		desired = last_pelvis[def] - last_pelvis[atk]
		desired.y = 0.0
		if desired.length() < 0.10:
			desired = axis0
	var mid := Vector3.ZERO
	if last_pelvis.size() == 2:
		mid = (last_pelvis[0] + last_pelvis[1]) * 0.5
	else:
		mid = (fpos[0] + fpos[1]) * 0.5
	mid.y = 0.0
	# Ring-aware axis: search rotations around the current
	# attacker->defender axis for the orientation whose start
	# pelvises land closest to where both stand with the end
	# pelvises inside the ropes (2K26 targeting turns the pair
	# along/in from the ropes instead of gliding to centre).
	var base_delta := rad_to_deg(wrapf(
		atan2(desired.x, desired.z) - atan2(axis0.x, axis0.z),
		-PI, PI))
	var best := [1e9, base_delta, Vector3.ZERO]
	for cand_i in range(-30, 31):
		var cand := base_delta + float(cand_i) * 3.0
		var t0 := {}
		for k in eff_t0:
			t0[k] = _rot_xz(eff_t0[k], cand)
		var org: Vector3 = mid - (t0[atk] + t0[def]) * 0.5
		var org_raw := org
		for e in eff:
			var off := _rot_xz(e[0], cand)
			var bound: float = e[1]
			org.x = clampf(org.x, -bound - off.x, bound - off.x)
			org.z = clampf(org.z, -bound - off.z, bound - off.z)
		var score := 0.5 * org.distance_to(org_raw)
		if last_pelvis.size() == 2:
			var trav_a: float = (org + t0[atk]).distance_to(last_pelvis[atk])
			var trav_d: float = (org + t0[def]).distance_to(last_pelvis[def])
			# Blend travel is the owner-visible glide: weight it
			# hard and penalize the worse body (throw setup sep
			# 1.72 m vs standing 0.52 m glided 0.81 m at 1.5x).
			score += 4.0 * (trav_a + trav_d) + 4.0 * maxf(trav_a, trav_d)
			# Never flip a body around to save centimetres: yaw
			# turn from current facing is owner-visible spin.
			var yaw_cand := base_yaw + cand
			score += 0.015 * (absf(wrapf(yaw_cand - fyaw[atk], -180.0, 180.0))
				+ absf(wrapf(yaw_cand - fyaw[def], -180.0, 180.0)))
		if score < best[0]:
			best = [score, cand, org]
	pair_delta_deg = best[1]
	pair_yaw_deg = base_yaw + pair_delta_deg
	for e in eff:
		e[0] = _rot_xz(e[0], pair_delta_deg)
	for k in eff_t0:
		eff_t0[k] = _rot_xz(eff_t0[k], pair_delta_deg)
	node_off[atk] = _rot_xz(node_off[atk], pair_delta_deg)
	var origin: Vector3 = best[2]
	fpos[atk] = origin + node_off[atk]
	fpos[def] = origin
	if clip_a == "combo_a":
		# Bionic Elbow targeting warp (2K26 targeting closes to
		# strike range): authored pair on Bannon/Viper rigs
		# measured wrist->head 0.274 / wrist->wrist 0.259, no
		# joint contact (gate bar 0.23). Defender node closes
		# 0.07 m along the pair axis; clips/poses exact.
		var axis: Vector3 = eff_t0[atk] - eff_t0[def]
		axis.y = 0.0
		if axis.length() > 0.01:
			fpos[def] += axis.normalized() * 0.07
	fyaw = [pair_yaw_deg, pair_yaw_deg]
	fvel = [Vector2.ZERO, Vector2.ZERO]
	return best[0]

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
			["chant", "res://assets/chant_pop.ogg"],
			["cage_smash", "res://assets/cage_smash.ogg"]]:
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
	blend_dur = [0.65, 0.65] if s == "pin" else ([0.8, 0.8] if s == "win" else ([1.05, 1.05] if s in ["punch", "reversal", "grapple", "throw", "combo", "grapple_rev", "finisher", "cage_press", "carry_lift", "carry_slam"] else [0.35, 0.35]))
	if s in ["entrance0", "entrance1", "prematch", "bell", "punch", "reversal", "grapple", "throw", "down", "getup", "pin", "win", "combo", "grapple_rev", "finisher", "cage_press", "carry_lift", "stunned", "zone_move"]:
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
	if s not in ["free"]:
		fvel = [Vector2.ZERO, Vector2.ZERO]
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
			# Keep entrance-end positions (snap to +-1.35 zipped);
			# only place fighters who are not in the ring yet.
			for k in 2:
				if maxf(absf(fpos[k].x), absf(fpos[k].z)) > 2.3 or fpos[k].y < -0.5:
					fpos[k] = Vector3(-1.35 if k == 0 else 1.35, 0, 0)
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
			entrance_wp = 0
			entrance_pose_t = -1.0
			var other := 1 - atk
			fpos[atk] = AISLE_START if atk == 0 else AISLE_WAIT
			fyaw[atk] = 0.0
			_set_fighter(atk, "walk", 0.0, true, 1.65 / WALK_CLIP_SPEED)
			if atk == 0:
				# Viper waits at the curtain, visible, idle.
				fpos[other] = AISLE_WAIT
				fyaw[other] = 0.0
				_set_fighter(other, "idle", 0.37, true)
			else:
				# Bannon waits in the ring where his entrance
				# ended (snapping to the bell spot was a zip).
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
				fyaw = [90.0, -90.0]  # positions kept from prematch
			elif last_pelvis.size() == 2:
				# Rematch bell in place (was 1.55 m glide to spots).
				for k in 2:
					fpos[k] = Vector3(clampf(last_pelvis[k].x, -RING_CENTRE_MAX, RING_CENTRE_MAX),
						0, clampf(last_pelvis[k].z, -RING_CENTRE_MAX, RING_CENTRE_MAX))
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
			var sgn := _pair_sgn(atk, def)
			_place_pair(atk, def, "punch_a", "punch_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
			_damage(def, 12.0, atk, 8.0 * last_impulse_scale)
			sub_label.text = NAMES[atk] + " - Iron Knuckle Punch | physics: velocity impulse x" + str(snappedf(last_impulse_scale, 0.01)) + ", reversal failed"
		"reversal":
			# Exact pair: deliverer (original defender, now atk) plays
			# rev_punch_a 8FF43441, receiver rev_punch_d 451E424A,
			# roots preserved, same shared-space placement as punch.
			_set_fighter(atk, "rev_punch_a", 0.0, false)
			_set_fighter(def, "rev_punch_d", 0.0, false)
			var sgn := _pair_sgn(atk, def)
			_place_pair(atk, def, "rev_punch_a", "rev_punch_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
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
			var sgn := _pair_sgn(atk, def)
			_place_pair(atk, def, "tieup_a", "tieup_b", sgn)  # in place where they stand; exact pair/clips/yaw untouched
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
			_place_pair(atk, def, "combo_a", "combo_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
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
			_place_pair(atk, def, "rev_grap_a", "rev_grap_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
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
			_place_pair(atk, def, "finisher_a", "finisher_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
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
			var sgn := _pair_sgn(atk, def)
			_place_pair(atk, def, "throw_a", "throw_d", sgn)  # in place where they stand; exact pair/clips/yaw untouched
			_damage(def, 30.0, atk, 15.0 * last_impulse_scale)
			_refresh_defender_tired()
			sub_label.text = NAMES[atk] + " - Chokeslam | physics: " + ("committed - no reversal" if down_count >= 2 else "lift reversal failed") + (" | " + NAMES[def] + " TIRED sell" if defender_tired else " | " + NAMES[def] + " fresh sell")
		"cage_press":
			for k in 2:
				(fighters[k]["node"] as Node3D).rotation.x = 0.0
			# Gorilla Press Slam 2 exact pair motion 50880,
			# J_Opponent placement, A/D measured (press_a attacker
			# 425D2887 grounded, press_d defender F8CD1490 overhead).
			if cage == null:
				_build_cage()
			_set_fighter(atk, "press_a", 0.0, false)
			_set_fighter(def, "press_d", 0.0, false)
			_place_press_pair(atk, def)
			cage_phase = "lift"
			cage_hold_t = 0.0
			carry_pos = "overhead"
			cage_level = cage.strength_tier(
				FIGHTER_STATS[atk]["strength"])
			sub_label.text = NAMES[atk] + " - Gorilla Press lift (hold, walk, A slam / strike toss)"
		"cage_fly":
			# Defender ballistic (physics decides landing/ejection),
			# attacker finishes the press clip then idles.
			_set_fighter(def, "press_d", fclip_t[def], false)
			sub_label.text = NAMES[def] + " thrown forward - simulation physics"
		"carry_lift":
			for k in 2:
				(fighters[k]["node"] as Node3D).rotation.x = 0.0
			var c: Dictionary = CARRY[carry_pos]
			_set_fighter(atk, c["clip_a"], 0.0, false)
			_set_fighter(def, c["clip_d"], 0.0, false)
			if c["mode"] == "jopp":
				_place_jopp_pair(atk, def, c["jopp"],
					cage.nearest_side_dir((fpos[atk] + fpos[def]) * 0.5)
					if cage_on and cage != null else _carry_dir(atk, def))
			else:
				var sgn2 := _pair_sgn(atk, def)
				_place_pair(atk, def, c["clip_a"], c["clip_d"], sgn2)
			carry_events.append({"t": snappedf(match_t, 0.01),
				"event": "lift", "position": carry_pos,
				"label": c["label"], "slot": c["slot"]})
			sub_label.text = NAMES[atk] + " - " + c["label"] + " (hold RB, walk, release slam / strike toss)"
		"carry_hold":
			carry_walk_t = 0.0
			carry_events.append({"t": snappedf(match_t, 0.01),
				"event": "hold", "position": carry_pos})
			sub_label.text = NAMES[atk] + " carrying - " + CARRY[carry_pos]["label"]
		"carry_slam":
			carry_events.append({"t": snappedf(match_t, 0.01),
				"event": "branch", "position": carry_pos,
				"branch": carry_branch})
			_damage(def, 26.0 if carry_branch == "finisher" else (20.0 if carry_branch == "signature" else 16.0), atk, 14.0)
			sub_label.text = NAMES[atk] + " - " + CARRY[carry_pos]["label"] + " " + carry_branch.to_upper()
		"carry_down":
			_set_fighter(def, CARRY[carry_pos]["clip_d"],
				_clip_dur(CARRY[carry_pos]["clip_d"]), false)
			_set_fighter(atk, "idle", 0.0, true)
			down_who = def
			_begin_knockdown(def, 16.0, "carry_" + carry_branch)
			sub_label.text = NAMES[def] + " down - " + CARRY[carry_pos]["label"]
		"cage_down":
			_set_fighter(def, "throw_d", _clip_dur("throw_d"), false)
			_set_fighter(atk, "idle", 0.0, true)
			down_who = def
			_begin_knockdown(def, 18.0, "cage_throw")
			sub_label.text = NAMES[def] + " down" + (" outside the cage" if cage_body.get("ejected", false) else " inside the cage")
		"down":

			blend_dur = [0.60, 0.60]  # pose blend only; walk-clear locomotion after
			down_count += 1
			down_total += 1
			_physics_on_down()
			_set_fighter(atk, "idle", 0.0, true)
			blend_dur[atk] = 0.60  # paired-end -> stance, not loco snap
			var sgn := pair_sgn
			# Defender holds the source end pose (chokeslam or
			# finisher down), node unchanged from the paired clip.
			var re: Vector2 = DOWN_ROOT_END[down_clip]
			down_pelvis = fpos[def] + _rot_xz(
				Vector3(re.x, 0, re.y), pair_yaw_deg)
			down_pelvis.y = 0.0
			# Surface slide never carries the down body through
			# the ropes (measured pelvis 2.45 at ROPE_HALF 2.496).
			if down_slide_dir > 0.0:
				down_slide_m = minf(down_slide_m,
					maxf(0.0, 2.30 - down_pelvis.x))
			else:
				down_slide_m = minf(down_slide_m,
					maxf(0.0, 2.30 + down_pelvis.x))
			# Attacker holds stance at his paired-end pelvis
			# (orbit rerun: teleporting to a stand-clear spot
			# blend-glided 0.67-1.76 m, facing dot -0.97).
			# Collision solver keeps bodies clean in place.
			if last_pelvis.size() == 2:
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -RING_CENTRE_MAX, RING_CENTRE_MAX),
					0, clampf(last_pelvis[atk].z, -RING_CENTRE_MAX, RING_CENTRE_MAX))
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
			# Get up WHERE HE LANDED (owner Dec 25): zone and
			# floor height preserved, never clamped/floated
			# back inside the ropes.
			var down_y: float = fpos[def].y
			fpos[def] = Vector3(last_pelvis[def].x, down_y, last_pelvis[def].z) \
				if last_pelvis.size() == 2 else down_pelvis
			fpos[def].y = down_y
			var gf: Dictionary = fighters[def]
			var gpose := _sample_pose("getup", 0.0, false)
			_apply_blended(gf, gpose, gpose, 1.0, false) # probe
			var gnode: Node3D = gf["node"]
			gnode.position = Vector3(fpos[def].x,
				float(gf["ground_y"]), fpos[def].z)
			gnode.rotation.y = deg_to_rad(pair_yaw_deg)
			var gnom := _pelvis_world(def)
			fpos[def].x += last_pelvis[def].x - gnom.x
			fpos[def].z += last_pelvis[def].z - gnom.z
			# Only an in-ring getup is kept inside the ropes;
			# apron/ringside/outside-cage getups stay there.
			if fzone[def] == "ring":
				fpos[def].x += clampf(last_pelvis[def].x, -2.22, 2.22) \
					- last_pelvis[def].x
				fpos[def].z += clampf(last_pelvis[def].z, -2.22, 2.22) \
					- last_pelvis[def].z
			fyaw[def] = pair_yaw_deg
			# Attacker in place (was teleport glide to (0.1,0.55)).
			if last_pelvis.size() == 2 and fzone[atk] == "ring":
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -RING_CENTRE_MAX, RING_CENTRE_MAX),
					fpos[atk].y, clampf(last_pelvis[atk].z, -RING_CENTRE_MAX, RING_CENTRE_MAX))
			var gd: Vector3 = fpos[def] - fpos[atk]
			fyaw[atk] = rad_to_deg(atan2(gd.x, gd.z))
			blend_dur[def] = 0.35  # down pose -> getup start
			if defender_tired:
				blend_dur[def] = 0.45  # tired getup, slower blend
			# Hurt reaction: getup speed from stamina + worst
			# limb (red legs/torso rise slower), exact clip.
			frate[def] = clampf(0.72 + 0.38 * _stamina(def)
				- _worst_limb(def) * 0.0015, 0.65, 1.1)
			recovery_events.append({"t": snappedf(match_t, 0.01),
				"event": "getup_start", "who": def,
				"zone": fzone[def], "rate": snappedf(frate[def], 0.01),
				"pos": [snappedf(fpos[def].x, 0.01),
					snappedf(fpos[def].y, 0.01),
					snappedf(fpos[def].z, 0.01)]})
			sub_label.text = NAMES[def] + " gets up" + (" (tired)" if defender_tired else "")
		"stunned":
			# Stun meter full: standing stunned, cannot move or
			# reverse (2K). Exact idle clip slowed = dazed sell;
			# root sway in _apply_match_frame.
			stunned_who = def
			pending_stun = -1
			stun_dur = Recovery.stun_duration(stun_meter[def],
				_stamina(def), float(limb_damage[def]["head"]))
			_set_fighter(def, "idle", 0.0, true, 0.35)
			_set_fighter(atk, "idle", 0.0, true)
			recovery_events.append({"t": snappedf(match_t, 0.01),
				"event": "stunned", "who": def,
				"dur_s": snappedf(stun_dur, 0.01),
				"stun": snappedf(stun_meter[def], 0.1)})
			sub_label.text = NAMES[def] + " STUNNED"
		"zone_move":
			blend_dur = [0.25, 0.25]
			sub_label.text = NAMES[zone_who] + " " + zone_from \
				+ " -> " + zone_to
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
			var pin_node: Vector3 = down_pelvis + _rot_xz(
				Vector3(-0.01 * sgn, 0, -0.10), pair_delta_deg)
			fpos = [pin_node, pin_node]
			# Lane D measured placement (telemetry grid search,
			# count frames): dx -0.37 total, dz -0.30, dy +0.22
			# takes thigh-vs-chest penetration 176mm -> 0 with
			# wrist contact 0.21. Cover lies ON defender.
			fpos[atk] += _rot_xz(Vector3(-0.57 * sgn, 0, -0.30),
				pair_delta_deg)  # measured pin+count grid offset, pair-axis rotated
			fpos[atk].y += 0.17
			fyaw = [pair_yaw_deg, pair_yaw_deg]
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
				fpos[atk] = Vector3(clampf(last_pelvis[atk].x, -RING_CENTRE_MAX, RING_CENTRE_MAX),
					0, clampf(last_pelvis[atk].z, -RING_CENTRE_MAX, RING_CENTRE_MAX))
			fyaw[atk] = wrapf(pair_yaw_deg + 180.0, -180.0, 180.0)
		"rematch":
			sub_label.text = "R - Rematch"

func _update_entrance(_dt: float) -> void:
	# Entrance fix Dec 22 (owner: shooting outside->inside,
	# floating, facing through ropes): waypoint follower with
	# smoothed root velocity (accel/decel, rounded corners, no
	# instant velocity at leg changes), facing == velocity,
	# walk rate == speed/source speed.  Aisle -> ringside pose
	# -> stairs up to the apron corner (height gained on the
	# stairs leg, outside the ropes) -> slow step-through at
	# the corner -> bell spot on the mat.  Was one diagonal
	# lerp from arena-floor height straight through the ropes.
	var atk := entrance_who
	var bell_pos := Vector3(-1.35, 0, 0) if atk == 0 else Vector3(1.35, 0, 0)
	var apron := Vector3(2.82, 0, -2.82)   # apron corner, mat height
	var inside := Vector3(1.98, 0, -1.98)  # just inside corner ropes
	var wps := [AISLE_RINGSIDE, apron, inside, bell_pos]
	var speeds := [1.65, 1.05, 0.85, 1.65]
	var clips := ["walk", "walk", "step", "walk"]
	if entrance_pose_t >= 0.0:
		# Ringside arm-raise pose, facing the ring, then turn
		# on own axis toward the stairs heading.
		entrance_pose_t += _dt
		fvel[atk] = Vector2.ZERO
		if entrance_pose_t > 0.7:
			_face_dir(atk, Vector2(apron.x - AISLE_RINGSIDE.x,
				apron.z - AISLE_RINGSIDE.z), _dt, 120.0)
		# else keep arrival heading (snapping fyaw to 0 was an
		# instant turn measured 402 deg/s in hips facing)
		if fclip[atk] != "pose17":
			_set_fighter(atk, "pose17", 0.0, true, 1.0)
		if entrance_pose_t >= 1.2:
			entrance_pose_t = -1.0
			entrance_wp = 1
		return
	if entrance_wp >= wps.size():
		if atk == 0:
			_enter_state("entrance1", 1)
		else:
			_enter_state("prematch")
		return
	var target: Vector3 = wps[entrance_wp]
	var to := Vector2(target.x - fpos[atk].x, target.z - fpos[atk].z)
	var dist := to.length()
	var leg_speed: float = speeds[entrance_wp]
	# Decelerate into the ringside pose stop and the bell spot;
	# roll through apron/inside corners at leg speed.
	var want := leg_speed
	if entrance_wp in [0, 3]:
		want = leg_speed * clampf(dist / 0.55, 0.18, 1.0)
	# Corner pursuit: blend toward the next waypoint inside
	# 0.55 m so velocity direction rounds the corner instead
	# of flipping at the waypoint (heading-rate defect).
	var dir := to.normalized() if dist > 0.01 else Vector2.ZERO
	if entrance_wp + 1 < wps.size() and dist < 0.55:
		var nxt: Vector3 = wps[entrance_wp + 1]
		var to_nxt := Vector2(nxt.x - fpos[atk].x,
			nxt.z - fpos[atk].z)
		if to_nxt.length() > 0.01:
			dir = dir.lerp(to_nxt.normalized(),
				1.0 - dist / 0.55).normalized()
	var desired := dir * want
	fvel[atk] = fvel[atk].move_toward(desired, ACCEL * _dt)
	fpos[atk] += Vector3(fvel[atk].x, 0, fvel[atk].y) * _dt
	# Height follows the leg target (stairs rise outside ropes).
	fpos[atk].y += clampf(target.y - fpos[atk].y,
		-1.8 * _dt, 1.8 * _dt)
	var spd: float = fvel[atk].length()
	if spd > 0.20:
		_face_dir(atk, fvel[atk].normalized(), _dt, 150.0)
	var clip: String = clips[entrance_wp]
	if spd < 0.22 and entrance_wp != 0:
		clip = "idle"
	var rate := spd / (STEP_CLIP_SPEED if clip == "step"
		else WALK_CLIP_SPEED) if clip != "idle" else 1.0
	if fclip[atk] != clip:
		_set_fighter(atk, clip, 0.0, true, rate)
	else:
		frate[atk] = rate
	# Waypoint reached (close, or passed it): advance without
	# snapping position; velocity carries through the corner.
	var passed: bool = dist > 0.01 and fvel[atk].length() > 0.05 and \
		to.normalized().dot(fvel[atk].normalized()) < 0.0
	if dist < 0.09 or passed:
		if entrance_wp == 0:
			entrance_pose_t = 0.0
			# No position snap to the pose spot (0.09 m in one
			# frame = 5.4 m/s zip); pose where he stopped.
		else:
			entrance_wp += 1

func _enter_free_faceoff(custom_pos: Array = [], down_who_faceoff := 1,
		faceoff_blend := 0.35) -> void:
	blend_t = [9.0, 9.0]
	# Capture the actual paired end pose/pelvis for the faceoff
	# blend (was stale paired-entry capture: pelvis offset delta
	# up to 1.9 m teleported in one frame, 113 m/s measured).
	blend_capture_next = [true, true]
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
		# In place, zone/height preserved: an outside fighter
		# is never clamped/floated back into the ring here.
		for k in 2:
			if fzone[k] == "ring":
				fpos[k] = Vector3(clampf(last_pelvis[k].x, -RING_CENTRE_MAX, RING_CENTRE_MAX), 0,
					clampf(last_pelvis[k].z, -RING_CENTRE_MAX, RING_CENTRE_MAX))
			else:
				fpos[k] = Vector3(last_pelvis[k].x, fpos[k].y,
					last_pelvis[k].z)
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
	# Limb damage + stun buildup + stamina cost (2K way).
	var tgt := Recovery.move_target(state, dmg)
	var part: String = tgt["part"]
	last_hurt_part[defender] = part
	limb_damage[defender][part] = minf(100.0,
		float(limb_damage[defender][part]) + dmg * 0.55)
	for other_part in Recovery.LIMBS:
		if other_part != part:
			limb_damage[defender][other_part] = minf(100.0,
				float(limb_damage[defender][other_part]) + dmg * 0.08)
	if stun_enabled:
		var gain := float(tgt["stun"])
		if float(limb_damage[defender]["head"]) >= 70.0:
			gain *= 1.5  # red head stuns faster
		stun_meter[defender] = minf(130.0,
			stun_meter[defender] + gain)
		stun_last_hit_t[defender] = match_t
		if stun_meter[defender] >= 100.0 and pending_stun < 0 \
				and stunned_who != defender:
			pending_stun = defender
	if stamina_enabled:
		stamina_meter[attacker] = maxf(0.0, stamina_meter[attacker]
			- Recovery.stamina_cost(state))
		stamina_meter[defender] = maxf(0.0,
			stamina_meter[defender] - dmg * 0.12)
		for k in 2:
			if stamina_meter[k] <= 0.5 and not winded[k]:
				winded[k] = true
				recovery_events.append({"t": snappedf(match_t, 0.01),
					"event": "winded", "who": k})
	recovery_events.append({"t": snappedf(match_t, 0.01),
		"event": "damage", "who": defender, "part": part,
		"limb_stage": Recovery.limb_stage(
			float(limb_damage[defender][part])),
		"stun": snappedf(stun_meter[defender], 0.1),
		"stamina_atk": snappedf(stamina_meter[attacker], 0.1)})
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
	if act in ["strike", "grapple"] and state in ["down",
			"cage_down", "carry_down"] and down_who == 0:
		getup_meter = clampf(getup_meter + 0.06, 0.0, 1.0)
		_record_input(act, true)
		return
	match act:
		"strike":
			if state == "cage_press" and cage_phase == "hold":
				_resume_press("toss")
			elif state == "carry_hold":
				_do_action("carry_toss")
			elif state == "free" and _dist() < 1.9:
				_enter_state("punch", 0)
		"grapple":
			if state == "cage_press" and cage_phase == "hold":
				_resume_press("slam")
			elif state == "carry_hold":
				_do_action("carry_slam")
			elif state == "free" and _dist() < 1.7:
				_enter_state("grapple", 0)
		"combo":
			if state == "cage_press" and cage_phase == "hold":
				_resume_press("slam")
			elif state == "carry_hold":
				_do_action("carry_signature")
			elif state == "free" and _dist() < 1.9:
				_enter_state("combo", 0)
		"throw":
			if state == "free" and _dist() < 1.7:
				_enter_state("throw", 0)
		"finisher":
			if state == "cage_press" and cage_phase == "hold":
				_resume_press("slam")
			elif state == "carry_hold":
				_do_action("carry_finisher")
			elif state == "free" and _dist() < 1.7 and momentum[0] >= 30.0:
				momentum[0] -= 30.0
				_enter_state("finisher", 0)
		"pin":
			if state == "down" and down_who == 1:
				_enter_state("pin", 0)
		"zone":  # RB: 2K context - pin / instant recovery /
			# exit to apron / enter ring / climb apron
			if state in ["down", "cage_down", "carry_down"] \
					and down_who == 0:
				# Instant Recovery (RB): spend momentum, only
				# once the getup meter is part-filled.
				if getup_meter >= 0.35 and momentum[0] >= 15.0:
					momentum[0] -= 15.0
					getup_meter = 1.0
					recovery_events.append({
						"t": snappedf(match_t, 0.01),
						"event": "quick_getup", "who": 0})
			elif state == "down" and down_who == 1:
				_enter_state("pin", 0)
			elif state == "free":
				# 2K entry variants: running = slide in/out,
				# near a corner = corner reposition, else climb
				# apron + step through ropes.
				var zstyle := "step"
				if fvel[0].length() > 2.2:
					zstyle = "slide"
				elif absf(fpos[0].x) > 2.0 and absf(fpos[0].z) > 2.0:
					zstyle = "corner"
				if fzone[0] == "ring" and maxf(absf(fpos[0].x),
						absf(fpos[0].z)) > 1.85:
					_start_zone_move(0, "ringside" if zstyle == "slide" else "apron", "free", zstyle)
				elif fzone[0] == "apron":
					_start_zone_move(0, "ring", "free", zstyle)
				elif fzone[0] in ["ringside", "outside_cage"]:
					_start_zone_move(0, "ring", "free", zstyle)
		"block":  # DODGE/REV: reversal window = strike counter state
			if state == "free":
				_enter_state("reversal", 0)
		"mod":  # MOD pill / F: Irish whip into the cage (2K way)
			if cage_on and state == "free" and _dist() < 1.9:
				_start_cage_whip(0)
		"apex_lift":
			if stamina_enabled and stamina_meter[0] <= 0.5:
				pass  # winded: cannot carry (2K stamina gate)
			elif state == "free" and _dist() < 1.9:
				carry_pos = _carry_position_from_input()
				if cage_on and carry_pos == "overhead":
					_enter_state("cage_press", 0)
				else:
					_enter_state("carry_lift", 0)
		"carry_toss":
			if state == "carry_hold":
				carry_branch = "toss"
				_release_carry_toss()
		"carry_slam":
			if state == "carry_hold":
				carry_branch = "slam"
				_enter_state("carry_slam", attacker)
		"carry_signature":
			if state == "carry_hold":
				carry_branch = "signature"
				frate = [1.25, 1.25]
				_enter_state("carry_slam", attacker)
		"carry_finisher":
			if state == "carry_hold" and momentum[0] >= 30.0:
				momentum[0] -= 30.0
				carry_branch = "finisher"
				frate = [1.15, 1.15]
				_enter_state("carry_slam", attacker)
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
	if cage_on:
		_build_cage()  # fresh panels every match, like 2K reset
	hp = [100.0, 100.0]
	momentum = [0.0, 0.0]
	stun_meter = [0.0, 0.0]
	stamina_meter = [100.0, 100.0]
	winded = [false, false]
	stunned_who = -1
	pending_stun = -1
	limb_damage = [{"head": 0.0, "torso": 0.0, "arms": 0.0, "legs": 0.0},
		{"head": 0.0, "torso": 0.0, "arms": 0.0, "legs": 0.0}]
	fzone = ["ring", "ring"]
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

func _face_dir(k: int, dir: Vector2, dt: float, rate := 240.0) -> void:
	# Turn on own axis toward dir (yaw 90 faces +X, -90 faces -X).
	if dir.length() < 0.05:
		return
	var want := rad_to_deg(atan2(dir.x, dir.y))
	var diff := wrapf(want - fyaw[k], -180.0, 180.0)
	fyaw[k] = wrapf(fyaw[k] + clampf(diff, -rate * dt, rate * dt), -180.0, 180.0)  # 240 cap = _face/_cap_yaw standard; entrance turns slower

func _move_fighter(k: int, move: Vector2, run: bool, dt: float) -> void:
	# Movement fix Dec 22: smoothed root velocity state, analog
	# magnitude honoured (slight stick tilt was full speed),
	# clip rate == actual travel speed / source clip speed
	# (tired slows travel AND rate together; strafe/align no
	# longer decouple feet from travel), facing == velocity
	# while moving, idle (never a walk cycle) while turning in
	# place, ring-centre bound with outward velocity killed at
	# the ropes (no facing/sliding through them).
	var other := 1 - k
	var mag := clampf(move.length(), 0.0, 1.0)
	var dir := move.normalized() if mag > 0.05 else Vector2.ZERO
	var target_speed := 0.0
	if mag > 0.05:
		target_speed = RUN_SPEED * clampf(mag, 0.55, 1.0) if run \
			else WALK_SPEED * mag
		var to_other := Vector2(fpos[other].x - fpos[k].x,
			fpos[other].z - fpos[k].z).normalized()
		if absf(dir.dot(to_other)) < 0.45 and not run:
			target_speed = minf(target_speed, STRAFE_SPEED)
		target_speed *= 0.75 + 0.25 * _stamina(k)  # tired: slower travel, rate follows below
		if float(limb_damage[k]["legs"]) >= 70.0:
			target_speed *= 0.75  # red legs reaction
		if run and stamina_enabled and stamina_meter[k] <= 0.5:
			target_speed = minf(target_speed, WALK_SPEED)  # winded: no run
		# Turn in place first (2K26): travel ramps only as actual
		# facing aligns with input dir; clip rate follows actual
		# speed below, so feet never cycle faster than travel
		# (the old align gate decoupled rate = floating/spin).
		var node_yaw_deg: float = rad_to_deg(last_node_yaw[k]) \
			if last_node_yaw_init[k] else fyaw[k]
		var facing_dir := Vector2(sin(deg_to_rad(node_yaw_deg)),
			cos(deg_to_rad(node_yaw_deg)))
		var align := facing_dir.dot(dir)
		target_speed *= clampf((align - 0.80) / 0.20, 0.0, 1.0)
		approach_speeds[k] = target_speed
		if k == 0:
			approach_speed = target_speed
	elif run:
		approach_speeds[k] = RUN_SPEED  # run-in delivery speed
	var target_vel := dir * target_speed
	# Velocity direction turns at the facing cap (240 deg/s):
	# instant direction flips left facing lagging velocity
	# for 11-15 frames (orbit gate facing!=velocity).
	if fvel[k].length() > 0.20 and target_speed > 0.0:
		var cur_ang := atan2(fvel[k].x, fvel[k].y)
		var want_ang := atan2(dir.x, dir.y)
		var turn := clampf(wrapf(want_ang - cur_ang, -PI, PI),
			-deg_to_rad(240.0) * dt, deg_to_rad(240.0) * dt)
		var na := cur_ang + turn
		fvel[k] = Vector2(sin(na), cos(na)) * fvel[k].length()
	var accel := ACCEL if target_speed > fvel[k].length() else DECEL
	fvel[k] = fvel[k].move_toward(target_vel, accel * dt)
	var spd: float = fvel[k].length()
	if spd > 0.20:
		_face_dir(k, fvel[k].normalized(), dt)
	elif mag > 0.05:
		_face_dir(k, dir, dt)  # turn toward input while starting, idle feet
	else:
		_face(k, fpos[other], dt)
	fpos[k] += Vector3(fvel[k].x, 0, fvel[k].y) * dt
	if run and fvel[k].length() > 2.0 and stamina_enabled:
		stamina_meter[k] = maxf(0.0, stamina_meter[k] - 6.0 * dt)
	# Zone bounds (2K zoning): ring centre stops at ropes,
	# apron is its strip, ringside stays outside the ring
	# footprint. Crossing zones is zone_move only, never walk-
	# through-ropes/float.
	if fzone[k] == "apron":
		var dir_a := Recovery.side_dir(fpos[k])
		if dir_a.x != 0.0:
			fpos[k].x = clampf(fpos[k].x, 2.55, 3.02) \
				if dir_a.x > 0.0 else clampf(fpos[k].x, -3.02, -2.55)
			fpos[k].z = clampf(fpos[k].z, -3.02, 3.02)
		else:
			fpos[k].z = clampf(fpos[k].z, 2.55, 3.02) \
				if dir_a.z > 0.0 else clampf(fpos[k].z, -3.02, -2.55)
			fpos[k].x = clampf(fpos[k].x, -3.02, 3.02)
		fpos[k].y = 0.0
		var vel_a: Vector2 = fvel[k]
		fvel[k] = vel_a
	elif fzone[k] in ["ringside", "outside_cage"]:
		fpos[k].x = clampf(fpos[k].x, -5.4, 5.4)
		fpos[k].z = clampf(fpos[k].z, -5.4, 5.4)
		if maxf(absf(fpos[k].x), absf(fpos[k].z)) < 3.20:
			var dir_r := Recovery.side_dir(fpos[k])
			if dir_r.x != 0.0:
				fpos[k].x = dir_r.x * 3.20
			else:
				fpos[k].z = dir_r.z * 3.20
		fpos[k].y = Recovery.FLOOR_Y
	# Ring bounds / rope collision: centre stops inside the
	# ropes and outward velocity dies there (2K26 rope stop;
	# no rope-lean clip held, never through the ropes).
	# fvel is Vector2(x, z): z velocity is .y (writing .z was a
	# script error aborting _move_fighter at the ropes, 298x).
	var vel: Vector2 = fvel[k]
	if fzone[k] != "ring":
		pass
	elif fpos[k].x > RING_CENTRE_MAX:
		fpos[k].x = RING_CENTRE_MAX
		vel.x = minf(vel.x, 0.0)
	elif fpos[k].x < -RING_CENTRE_MAX:
		fpos[k].x = -RING_CENTRE_MAX
		vel.x = maxf(vel.x, 0.0)
	if fpos[k].z > RING_CENTRE_MAX:
		fpos[k].z = RING_CENTRE_MAX
		vel.y = minf(vel.y, 0.0)
	elif fpos[k].z < -RING_CENTRE_MAX:
		fpos[k].z = -RING_CENTRE_MAX
		vel.y = maxf(vel.y, 0.0)
	fvel[k] = vel
	# Body collision (2K26): closing velocity dies at body
	# range, never a positional shove backwards through the
	# facing (separation push measured facing dot -1.0 run 4f).
	if _dist() < 0.70:
		var away := Vector2(fpos[k].x - fpos[other].x,
			fpos[k].z - fpos[other].z)
		if away.length() > 0.01:
			var closing: float = fvel[k].dot(away.normalized())
			if closing < 0.0:
				fvel[k] -= away.normalized() * closing
	# Clip by actual speed; rate locked to travel (no slide).
	var want_clip := "idle"
	var want_rate := 1.0
	if spd >= 2.05:
		want_clip = "run"
		want_rate = spd / RUN_CLIP_SPEED
	elif spd >= 0.22 or (fclip[k] == "walk" and spd >= 0.12):
		want_clip = "walk"
		want_rate = spd / WALK_CLIP_SPEED
	if fclip[k] != want_clip:
		_set_fighter(k, want_clip,
			0.0 if want_clip != "idle" or k == 0 else 0.37,
			true, want_rate)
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
	if desk_demo:
		_move_fighter(0, Vector2.ZERO, false, dt)
		_move_fighter(1, Vector2.ZERO, false, dt)
		return
	var move := Vector2.ZERO
	var run := false
	# Hold locomotion during the faceoff entry blend only
	# (from a paired end pose): chained faceoff+walk blends
	# travelled 0.7-0.9m in blend pose.  Locomotion clip-change
	# blends never hold movement (that froze the demo script
	# in a blend/decay oscillation, free phase 13.8 s).
	var faceoff_blend: bool = (blend_t[0] < blend_dur[0] and
		blend_from_clip[0] not in ["idle", "walk", "run", "step",
		"pose17"]) or (blend_t[1] < blend_dur[1] and
		blend_from_clip[1] not in ["idle", "walk", "run", "step",
		"pose17"])
	if faceoff_blend:
		_move_fighter(0, Vector2.ZERO, false, dt)
		_move_fighter(1, Vector2.ZERO, false, dt)
		return
	if demo and demo_from == "cage" and cage_demo_cycle == 1 \
			and states_seen.count("cage_press") == 1:
		# Walk into range aligned on the weakened panel
		# (east panel centre z=-1.02; throw line z~-0.65 hits
		# the same panel, cumulative damage detaches it).
		var aim0 := Vector2(0.1, -0.65)
		var aim1 := Vector2(1.35, -0.65)
		var to0 := aim0 - Vector2(fpos[0].x, fpos[0].z)
		var to1 := aim1 - Vector2(fpos[1].x, fpos[1].z)
		_move_fighter(0, to0.normalized() if to0.length() > 0.12 \
			else Vector2.ZERO, false, dt)
		_move_fighter(1, to1.normalized() if to1.length() > 0.12 \
			else Vector2.ZERO, false, dt)
		if to0.length() < 0.30 and to1.length() < 0.30:
			_enter_state("cage_press", 0)
		return
	if demo and demo_from.begins_with("carry") \
			and not carry_demo_queue.is_empty() \
			and states_seen.count("carry_down") >= 1:
		var to_v2 := Vector2(fpos[1].x - fpos[0].x,
			fpos[1].z - fpos[0].z)
		_move_fighter(0, to_v2.normalized(), false, dt)
		_move_fighter(1, Vector2.ZERO, false, dt)
		if to_v2.length() < 1.35:
			carry_pos = carry_demo_queue.pop_front()
			_enter_state("carry_lift", 0)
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
			# No pending action (Viper-attacker phase): hold stance;
			# walking in closed sep to 0.3 m in the corner and the
			# throw setup then glided 1.05 m.
			move = Vector2(fpos[1].x - fpos[0].x, fpos[1].z - fpos[0].z).normalized() if demo_pending != "" else Vector2.ZERO
			demo_stick_input = move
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

func _update_ai(dt: float) -> void:
	# Viper AI: approach when far, circle at mid range, and attack as
	# the paired-clip attacker in range (strike/grapple/chokeslam
	# cycle). Demo: offence only in the 5th free phase (deterministic
	# Viper-attacker chokeslam), approach/hold otherwise.
	# Hold only for paired entry blend; loco clip-change blends
	# holding AI caused centre-walk creep oscillation (32 s stall).
	if blend_t[1] < blend_dur[1] and blend_from_clip[1] not in ["idle", "walk", "run", "step", "pose17"]:
		_move_fighter(1, Vector2.ZERO, false, dt)
		return
	var d := _dist()
	var to_player := Vector2(fpos[0].x - fpos[1].x, fpos[0].z - fpos[1].z)
	var offence := (not demo) or states_seen.count("free") == 7
	var midp: Vector3 = (fpos[0] + fpos[1]) * 0.5
	if offence and maxf(absf(midp.x), absf(midp.z)) > 1.85 and d > 1.25:
		_move_fighter(1, Vector2(-midp.x, -midp.z).normalized(), false, dt)  # centre before corner throw
	elif d > 1.25:
		_move_fighter(1, to_player.normalized(), false, dt)
	elif offence and d < 1.7:
		_move_fighter(1, Vector2.ZERO, false, dt)
		ai_cooldown -= dt
		if ai_cooldown <= 0.0:
			ai_cooldown = 2.8
			if demo:
				_enter_state("throw", 1)
			else:
				var acts := ["punch", "grapple", "combo", "throw"]
				if cage_on:
					acts = ["punch", "grapple", "cage_whip",
						"carry", "throw", "carry"]
				if momentum[1] >= 30.0 and hp[0] <= 45.0:
					momentum[1] -= 30.0
					_enter_state("finisher", 1)
				elif acts[ai_act_idx % acts.size()] == "cage_whip":
					_start_cage_whip(1)
				elif acts[ai_act_idx % acts.size()] == "carry":
					var poss := ["cradle", "overhead", "fireman",
						"powerbomb", "shoulder", "tombstone"]
					carry_pos = poss[ai_act_idx % poss.size()]
					_enter_state("carry_lift", 1)
				else:
					_enter_state(acts[ai_act_idx % acts.size()], 1)
				ai_act_idx += 1
	elif d > 0.85:
		# No circling/orbiting the opponent (Lane D): close
		# straight in facing velocity, or hold stance facing him.
		_move_fighter(1, to_player.normalized(), false, dt)
	else:
		_move_fighter(1, Vector2.ZERO, false, dt)

func _update(dt: float) -> void:
	state_t += dt
	match_t += dt
	_tick_recovery(dt)
	# Pending stun lands when standing free (never mid-pair).
	if pending_stun >= 0 and state == "free" and stun_enabled:
		var sw := pending_stun
		_enter_state("stunned", 1 - sw)
		return
	for k in 2:
		momentum[k] = maxf(0.0, momentum[k] - 0.25 * dt)
	# Crowd excitement clock: entrances/pin/count/win run hotter.
	var excitement := 1.35 if state.begins_with("entrance") or state in ["prematch", "pin", "count", "win"] else 1.0
	crowd_clock += dt * excitement
	if desk_demo:
		if desk_step == 0 and match_t >= 2.0:
			desk_step = 1
			set_cody_attire("coked")
		elif desk_step == 1 and match_t >= 4.6 and state == "free":
			desk_step = 2
			_start_invasion()
		elif desk_step == 2 and match_t >= 12.0:
			desk_step = 3
			set_cody_attire("sober")
	elif not demo:
		if invasion_next_t < 0.0:
			invasion_rng.randomize()
			invasion_next_t = match_t + invasion_rng.randf_range(25.0, 50.0)
		if invasion_t < 0.0 and state == "free" and match_t >= invasion_next_t:
			_start_invasion()
			invasion_next_t = match_t + invasion_rng.randf_range(90.0, 150.0)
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
		"stunned":
			_move_fighter(attacker, Vector2.ZERO, false, dt)
			if state_t >= stun_dur:
				stun_meter[stunned_who] = 35.0
				stunned_who = -1
				_enter_free_faceoff()
		"zone_move":
			_update_zone_move(dt)
		"punch":
			if state_t >= _clip_dur("punch_a") + blend_dur[0] + 0.20:
				_enter_free_faceoff()
		"reversal":
			if state_t >= _clip_dur("rev_punch_a") + blend_dur[0] + 0.20:
				# Reversal end pelvis is ~1.7 m from faceoff node;
				# longer blend keeps joint jump under gate.
				_enter_free_faceoff([], 1 - attacker, 0.35)
		"grapple":
			if state_t >= _clip_dur("tieup_a") + blend_dur[0] + 0.20:
				_enter_free_faceoff()
		"combo":
			if state_t >= _clip_dur("combo_a") + blend_dur[0] + 0.20:
				_enter_free_faceoff([], 1 - attacker, 0.35)
		"grapple_rev":
			if state_t >= _clip_dur("rev_grap_a") + blend_dur[0] + 0.20:
				# End pelvises deliverer (pair_sgn*-0.47,0.50),
				# receiver (pair_sgn*0.84,0.64): faceoff on the
				# same sides, generic +-0.75 crossed the bodies.
				var pos := [Vector3.ZERO, Vector3.ZERO]
				pos[attacker] = Vector3(pair_sgn * -0.75, 0, 0.35)
				pos[1 - attacker] = Vector3(pair_sgn * 0.75, 0, 0.35)
				_enter_free_faceoff(pos, 1 - attacker, 0.35)
		"finisher":
			if state_t >= _clip_dur("finisher_a") + blend_dur[0] + 0.20:
				_enter_state("down")
		"throw":
			if state_t >= _clip_dur("throw_a") + blend_dur[0] + 0.20:
				_enter_state("down")
		"cage_press":
			_update_cage_press(dt)
		"carry_lift":
			if fclip_t[attacker] >= float(CARRY[carry_pos]["carry_t"]):
				_enter_state("carry_hold", attacker)
		"carry_hold":
			_update_carry_hold(dt)
		"carry_slam":
			if fclip_t[attacker] >= _clip_dur(CARRY[carry_pos]["clip_a"]) - 0.05:
				_enter_state("carry_down", attacker)
		"carry_down":
			# Down until getup meter full, then exact getup in
			# place. Demo queue continues only after he is up
			# and walked back into range (no teleport reset).
			if getup_meter >= 1.0:
				_enter_state("getup", attacker)
		"cage_fly":
			_update_cage_fly(dt)
		"cage_down":
			if cage != null:
				cage.step(dt)
				_sync_cage_nodes()
			# Down until getup meter full, sells where landed.
			if getup_meter >= 1.0:
				_enter_state("getup", attacker)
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
			var pin_node: Vector3 = down_pelvis + _rot_xz(
				Vector3(-0.01 * pair_sgn, 0, -0.10), pair_delta_deg)
			# Entry spot 0.35 m out from the exact cover node on
			# the same cover side (was 0.85 m: pin blend travel
			# measured 1.26 m, a glide onto the cover).
			var clear: Vector3 = pin_node + _rot_xz(
				Vector3(-pair_sgn * 0.92, 0, -0.65), pair_delta_deg)
			clear.x = clampf(clear.x, -1.9, 1.9)
			clear.z = clampf(clear.z, -1.9, 1.9)
			clear.y = 0.0
			var to_clear := Vector2(clear.x - fpos[attacker].x,
				clear.z - fpos[attacker].z)
			var entry_blend: bool = blend_t[attacker] < blend_dur[attacker] and blend_from_clip[attacker] not in ["idle", "walk", "run", "step", "pose17"]
			if to_clear.length() > 0.08 and not entry_blend:  # hold only paired entry blend (anchored pelvis + moving fpos snapped 4.2 m/s); loco blends never hold (deadlock oscillation)
				_move_fighter(attacker, to_clear, false, dt)
			else:
				_move_fighter(attacker, Vector2.ZERO, false, dt)
				# At the entry spot, turn on own axis to the
				# cover yaw (pin fyaw -90*sgn): facing the down
				# body side-on swung the idle shin across his
				# thigh in the entry blend (85mm measured);
				# cover-aligned stance drops beside him.
				_face_dir(attacker, Vector2(sin(deg_to_rad(pair_yaw_deg)), cos(deg_to_rad(pair_yaw_deg))), dt)  # cover yaw facing
			if demo:
				if hp[down_who] <= PIN_HP_MAX and state_t >= maxf(1.1, down_dur * 0.75) and (to_clear.length() < 0.35 or state_t >= 3.0):
					if attacker == 0:
						_do_action("pin")  # demo virtual Pin button (L)
					else:
						_enter_state("pin", attacker)
				elif getup_meter >= 1.0 and \
						hp[down_who] > PIN_HP_MAX:
					_enter_state("getup", attacker)
			elif attacker == 1 and hp[0] <= PIN_HP_MAX and state_t >= 1.2:
				_enter_state("pin", 1)
			elif getup_meter >= 1.0:
				_enter_state("getup", attacker)
		"getup":
			if state_t >= (_clip_dur("getup") + 0.4) \
					/ maxf(0.5, frate[down_who]):
				recovery_events.append({"t": snappedf(match_t, 0.01),
					"event": "getup_done", "who": down_who,
					"zone": fzone[down_who]})
				if fzone[down_who] != "ring":
					# Walk/climb back the 2K way: hole/apron/
					# ropes zoning, never float into the ring.
					if not _start_zone_move(down_who, "ring"):
						_enter_free_faceoff()
				elif demo and demo_from == "cage" \
						and cage_demo_cycle == 0:
					# Second press: walk back into range first.
					cage_demo_cycle = 1
					_enter_free_faceoff()
				elif demo and demo_from.begins_with("carry") \
						and not carry_demo_queue.is_empty():
					_enter_free_faceoff()
				else:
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
		elif Input.is_key_pressed(KEY_G) or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER):
			_do_action("apex_lift")
		elif Input.is_key_pressed(KEY_F):
			_do_action("mod")
		elif Input.is_key_pressed(KEY_E):
			_do_action("zone")
		elif Input.is_key_pressed(KEY_F1):
			if match_t - float(get_meta("stun_t", -9.0)) > 0.4:
				set_meta("stun_t", match_t)
				stun_enabled = not stun_enabled
				print("stun option ", stun_enabled)
		elif Input.is_key_pressed(KEY_F2):
			if match_t - float(get_meta("stam_t", -9.0)) > 0.4:
				set_meta("stam_t", match_t)
				stamina_enabled = not stamina_enabled
				print("stamina option ", stamina_enabled)
		elif Input.is_key_pressed(KEY_C):
			if match_t - float(get_meta("cage_t", -9.0)) > 0.4:
				set_meta("cage_t", match_t)
				cage_on = not cage_on
				if cage_on:
					_build_cage()
				elif cage != null:
					for n in cage_nodes:
						(n as Node3D).visible = false
				print("cage ", "on" if cage_on else "off")
		elif Input.is_key_pressed(KEY_T):
			if match_t - float(get_meta("cody_t", -9.0)) > 0.4:
				set_meta("cody_t", match_t)
				toggle_cody_attire()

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
		if (state == "carry_hold" or (state == "cage_press" and cage_phase == "hold")) and carry_walking and k == attacker:
			# Upper/lower body mask: carry pose holds the opponent
			# (hips/upper exact source), legs from the exact walk
			# clip so the carry walk steps instead of sliding.
			var walk_pose: Dictionary = _sample_pose("walk",
				carry_walk_t, true)
			for bn in walk_pose:
				if bn.contains("Leg") or bn.contains("Knee") \
						or bn.contains("Foot") or bn.contains("Toe"):
					pose[bn] = walk_pose[bn]
		# last_pose = actual blended pose (entry capture mid-blend
		# snapped toe 103deg when target pose was captured instead)
		if blend_t[k] < blend_dur[k] and not blend_from_pose[k].is_empty():
			var alpha0 := _smooth(blend_t[k] / blend_dur[k])
			var blended := {}
			for bn in pose:
				var qa: Quaternion = blend_from_pose[k][bn]["q"] \
					if blend_from_pose[k].has(bn) else pose[bn]["q"]
				var qb: Quaternion = pose[bn]["q"]
				var ta: Vector3 = blend_from_pose[k][bn]["t"] \
					if blend_from_pose[k].has(bn) else pose[bn]["t"]
				blended[bn] = {"q": _slerp_continuous(fighters[k], bn, qa, qb, alpha0, false),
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
			# Anchor/pos-lerp ONLY for exact paired + pin entry
			# blends.  Entrance/free/locomotion blends are pose
			# only at the current fpos: anchoring against a
			# moving fpos spiked entrance pelvis speed to
			# 13.45 m/s (owner Dec 22 zipping), and pos-lerp lag
			# then catch-up read as shooting/floating.
			# Anchor when fpos is static during the blend
			# (paired/pin/down/getup/win/bell/prematch and the
			# faceoff entry from a paired end pose: pose pelvis
			# offset changes by up to ~1.9 m there, unanchored
			# that is a 0.15 s pelvis teleport).  No anchor while
			# locomoting (entrance legs, free walk/idle clip
			# changes: offset delta is centimetres, and anchoring
			# against a moving fpos was the 13.45 m/s spike).
			var anchored: bool = state in ["punch", "reversal",
				"grapple", "throw", "combo", "grapple_rev",
				"finisher", "pin", "getup", "win", "cage_press", "carry_lift", "carry_hold", "carry_slam",
				"bell", "prematch", "count", "rematch"] or \
				(state == "down" and blend_from_clip[k] not in
				["idle", "walk", "run", "step", "pose17"]) or \
				(state == "free" and blend_from_clip[k] not in
				["idle", "walk", "run", "step", "pose17"])
			var pos: Vector3 = blend_from_pos[k].lerp(fpos[k], alpha) \
				if anchored else fpos[k]
			var yaw := lerp_angle(deg_to_rad(blend_from_yaw[k]),
				deg_to_rad(fyaw[k]), alpha)
			var capped_yaw := _cap_yaw(k, yaw)
			node.rotation.y = capped_yaw
			# no pose lift (lane D); _cap_yaw lane C kept
			node.position = Vector3(pos.x,
				pos.y + float(f["ground_y"]) + lerpf(
					_ground_corr(k, blend_from_clip[k]),
					_ground_corr(k, fclip[k]), alpha), pos.z)
			# Pelvis anchor ONLY for exact paired entry blends,
			# to the FIXED blend-end nominal pelvis (straight
			# line by construction; anchoring to current nominal
			# curved with the root arc, chord dev 0.586 m). All
			# other blends (free/down/getup/win/entrance/bell)
			# place the node exactly at fpos in place: anchor
			# lag there was the idle glide/orbit defect.
			if anchored:  # paired/pin entry blends anchor start->fixed end
				if blend_end_pelvis.size() < 2:
					blend_end_pelvis = [Vector3.ZERO, Vector3.ZERO]
				if blend_t[k] <= 1.0 / FPS:
					# Paired/getup clip time is FROZEN during
					# entry blend (_process), so blend-end
					# nominal is the clip pose at fclip_t.
					var end_pose := _sample_pose(fclip[k],
						fclip_t[k], floop[k])
					_apply_blended(f, end_pose, end_pose, 1.0, false) # probe: no blend-state seed
					node.position = Vector3(fpos[k].x,
						fpos[k].y + float(f["ground_y"])
						+ _ground_corr(k, fclip[k]), fpos[k].z)
					node.rotation.y = deg_to_rad(fyaw[k])
					blend_end_pelvis[k] = _pelvis_world(k)
					_apply_blended(f, from_pose, pose, alpha)
					node.rotation.y = capped_yaw
					node.position = Vector3(pos.x,
						pos.y + float(f["ground_y"]) + lerpf(
							_ground_corr(k, blend_from_clip[k]),
							_ground_corr(k, fclip[k]), alpha), pos.z)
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
				fpos[k].y + float(f["ground_y"])
				+ _ground_corr(k, fclip[k]), fpos[k].z)
	frame_blend = [1.0 if blend_t[0] >= blend_dur[0] else blend_t[0] / blend_dur[0],
		1.0 if blend_t[1] >= blend_dur[1] else blend_t[1] / blend_dur[1]]
	# Exact paired clips: source contact rules (limb push broke
	# contact/twist/jump on combo/finisher/reversal, measured
	# contact 0.26-0.28, twist 165deg); self-collision still solved.
	_solve_collision(state in ["bell", "free", "down", "getup", "pin",
		"count", "win", "rematch"], state in ["down", "pin", "count"],
		state not in ["combo", "cage_press", "cage_fly", "cage_down", "carry_lift", "carry_hold", "carry_slam"],
		state != "zone_move")
	if state == "cage_fly":
		# Ragdoll-lite tumble on the ballistic body (source sell
		# pose + physics rotation, models stay clean, no joint
		# ragdoll tearing the 175-joint rig apart).
		var dnode: Node3D = fighters[down_who]["node"]
		dnode.rotation.x = deg_to_rad(cage_tumble)
	if state == "stunned" and stunned_who >= 0:
		var snode: Node3D = fighters[stunned_who]["node"]
		snode.rotation.z = deg_to_rad(sin(match_t * 3.2) * 4.0)
	last_pelvis = [_pelvis_world(0), _pelvis_world(1)]
	# Lane B referee: steps to pin side, count candidate clip
	# kneeling through pin/count; crowd posed inside.
	_apply_referee()
	_place_cam(match_t)
	_update_hud()
	_record_telemetry(match_t, state)
	if telemetry_path != "" and not telemetry.is_empty():
		telemetry[-1]["fclip"] = fclip.duplicate()
		telemetry[-1]["blend_from_clip"] = blend_from_clip.duplicate()
		telemetry[-1]["fvel"] = [[snappedf(fvel[0].x, 0.001),
			snappedf(fvel[0].y, 0.001)],
			[snappedf(fvel[1].x, 0.001), snappedf(fvel[1].y, 0.001)]]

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
	if desk_demo:
		# Wide canon shot: Marks in ring + desk (Bob/Cody) far
		# side + guest route, all in frame for eye-check.
		cam.position = Vector3(4.6, 3.4, 6.8)
		cam.look_at(Vector3(-0.4, 0.1, -2.6), Vector3.UP)
		cam_target = Vector3(-0.4, 0.1, -2.6)
		cam_target_init = true
		return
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
	if state in ["cage_press", "cage_fly", "cage_down", "carry_lift", "carry_hold", "carry_slam", "zone_move", "getup", "stunned"]:
		# Down/getup/zone: frame the recovering body where he
		# landed (outside cage included), not ring centre.
		var focus := _pelvis_world(down_who) if state in [
			"cage_down", "getup", "zone_move"] else mid
		var ctarget := Vector3(clampf(focus.x, -4.6, 4.6),
			clampf(0.55 + focus.y * 0.35, 0.2, 1.5),
			clampf(focus.z, -2.2, 2.2))
		if not cam_target_init:
			cam_target = ctarget
			cam_target_init = true
		else:
			cam_target = cam_target.lerp(ctarget,
				1.0 - pow(0.91, 30.0 / FPS))
		cam.position = Vector3(cam_target.x + 2.2, 2.6,
			cam_target.z + 5.6)
		cam.look_at(cam_target, Vector3.UP)
		return
	var desired := Vector3(clampf(mid.x, -1.90, 1.90),
		clampf(0.35 + mid.y * 0.45, 0.55, 1.22) if down_state
		else clampf(0.68 + mid.y * 0.38, 0.88, 1.22),
		clampf(mid.z * 0.75, -1.35, 1.35))
	if not cam_target_init:
		cam_target = desired
		cam_target_init = true
	else:
		cam_target = cam_target.lerp(desired, 1.0 - pow(0.91, 30.0 / FPS))
	# Orbit gate: camera pans, never orbits (swing was 11.8 deg, cap 6).
	var ang: float = deg_to_rad(-2.5 + 5.0 * clampf(time / duration, 0.0, 1.0))
	var dist := 4.7 if maxf(absf(mid.x), absf(mid.z)) > 1.6 else (4.1 if down_state else 4.3)  # closer proof Dec22
	cam.position = Vector3(cam_target.x + sin(ang) * dist,
		1.7 if down_state else 2.2,
		cam_target.z + cos(ang) * dist)
	cam.look_at(cam_target, Vector3.UP)

func _apply_referee() -> void:
	# Crowd + referee idle from the visuals lane; referee steps to the
	# pin side during down/pin and plays the count candidate clip
	# (803B1646, motion 153) kneeling through pin/count.
	_pose_referee_and_crowd(crowd_clock)
	# Bounded ref-bump feature (owner Dec22, keep the funny
	# fall): exact fall+getup sequence, flagged in telemetry.
	if not proof_referee.is_empty():
		var bdt := clampf(match_t - ref_last_t, 0.0, 0.05)
		if ref_bump_next_t < 0.0:
			# Random funny timing; demo seeded for reproducible
			# proof/gates, play mode truly random per match.
			if demo:
				ref_bump_rng.seed = 20261222
			else:
				ref_bump_rng.randomize()
			ref_bump_next_t = match_t + ref_bump_rng.randf_range(12.0, 32.0)
		if ref_bump_t < 0.0 and state == "free" \
				and match_t >= ref_bump_next_t \
				and ref_pos.distance_to(Vector3(-1.55, 0, -1.55)) < 0.35 \
				and Vector2(fpos[0].x - ref_pos.x,
					fpos[0].z - ref_pos.z).length() > 2.0 \
				and Vector2(fpos[1].x - ref_pos.x,
					fpos[1].z - ref_pos.z).length() > 2.0:
			ref_bump_t = 0.0
			ref_bump_next_t = match_t + ref_bump_rng.randf_range(45.0, 75.0)  # random cooldown
			ref_bump_kick = ref_bump_rng.randi_range(0, 1) == 1
			ref_bump_from_pose = proof_referee.get("s_last", {})
			print("ref-bump feature start t=", snappedf(match_t, 0.01))
		if ref_bump_t >= 0.0:
			if state in ["down", "pin", "count", "win", "rematch"]:
				# Pin/count always wins: jump to blend-out tail
				# (flagged) instead of snapping to ambient.
				ref_bump_t = maxf(ref_bump_t, (6.32 if ref_bump_kick else 4.30) - 0.35)
			if true:
				ref_bump_t += bdt
				var seq: Array = sentinel.get("referee_bump_clips", [])
				var fall: Dictionary = {}
				var kick: Dictionary = {}
				var getup: Dictionary = {}
				for c in seq:
					if c["id"] == "16949F86984E9B42":
						fall = c
					elif c["id"] == "3EFC56B9D9FC64AB":
						kick = c
					elif c["id"] == "0DC68F39700A9338":
						getup = c
				var kick_dur := float(kick.get("dur", 0.0)) if ref_bump_kick else 0.0
				var total := float(fall.get("dur", 0.0)) + kick_dur \
					+ float(getup.get("dur", 0.0))
				if fall.is_empty() or getup.is_empty() \
						or (ref_bump_kick and kick.is_empty()) \
						or ref_bump_t >= total:
					ref_bump_t = -1.0
				else:
					var clip: Dictionary = fall
					var ct := ref_bump_t
					if ref_bump_t >= float(fall["dur"]) + kick_dur:
						clip = getup
						ct = ref_bump_t - float(fall["dur"]) - kick_dur
					elif ref_bump_t >= float(fall["dur"]):
						clip = kick
						ct = ref_bump_t - float(fall["dur"])
					var bpose := _sentinel_clip_pose(clip, ct)
					if clip != fall and ct < 0.35:
						# Splice crossfade (toe jump 1.51m at raw
						# fall->getup splice, measured).
						var prev_clip: Dictionary = kick \
							if clip == getup and ref_bump_kick else fall
						_apply_blended(proof_referee,
							_sentinel_clip_pose(prev_clip,
								float(prev_clip["dur"])),
							bpose, _smooth(ct / 0.35))
					elif ref_bump_t < 0.35 and not ref_bump_from_pose.is_empty():
						_apply_blended(proof_referee,
							ref_bump_from_pose, bpose,
							_smooth(ref_bump_t / 0.35))
					elif total - ref_bump_t < 0.35:
						_apply_blended(proof_referee, bpose,
							proof_referee.get("s_last", {}),
							_smooth((total - ref_bump_t) / 0.35))
					else:
						_apply_blended(proof_referee, bpose, bpose, 1.0)
					proof_referee["bump_clip"] = clip["id"]
		proof_referee["bump_active"] = ref_bump_t >= 0.0
		if ref_bump_t < 0.0:
			proof_referee["bump_clip"] = ""
		sentinel_active["ref_bump_active"] = ref_bump_t >= 0.0
		sentinel_active["ref_bump_clip"] = proof_referee.get("bump_clip", "")
	# Announcer pointing (owner Dec22): that "crowd member in
	# the ring pointing" is the ring announcer - audience-
	# variant body M_00_textured playing prematch sentinel
	# bank (56 ring_announcer.clips body + 90 prematch.clips
	# companion, seed 3, main.gd _load_referee_and_crowd).
	# Intentional introduction gestures in prematch, then
	# corner-apron exit at bell; never in-ring for contact,
	# pin or count (sentinel gate bounds in-ring states).
	# Announcer: in ring for prematch, walks ringside after bell
	# (position lerp, prematch sentinel pose keeps playing).
	if not announcer.is_empty():
		# Exit via the corner apron, never diagonal through the
		# ropes at floor height (owner Dec 22 outside->inside).
		var adt := clampf(match_t - ref_last_t, 0.0, 0.05)
		var atarget := Vector3(0, 0, 1.05)
		if state == "prematch":
			announcer_exit_stage = 0
		else:
			# Monotonic waypoint stages (Dec22 fix: zone test
			# re-targeted inside corner forever, then proximity
			# test oscillated at the boundary - announcer stood
			# in-ring pointing whole match, combo video).
			var waypoints := [Vector3(1.98, 0, 1.98),
				Vector3(2.82, 0, 2.82), Vector3(2.9, MAT_TOP_Y, 2.9)]
			while announcer_exit_stage < 2 and announcer_pos.distance_to(
					waypoints[announcer_exit_stage]) < 0.12:
				announcer_exit_stage += 1
			atarget = waypoints[announcer_exit_stage]
		var ato := atarget - announcer_pos
		if ato.length() > 0.02:
			announcer_pos += ato.normalized() * minf(ato.length(),
				1.55 * adt)
		var anode: Node3D = announcer["node"]
		anode.position = Vector3(announcer_pos.x,
			announcer_pos.y + float(announcer["ground_y"]),
			announcer_pos.z)
		var ayaw_t := 0.0 if state == "prematch" else (
			rad_to_deg(atan2(ato.x, ato.z)) if ato.length() > 0.05
			else -45.0)  # facing == velocity while exiting
		announcer_yaw += clampf(wrapf(ayaw_t - announcer_yaw, -180.0, 180.0),
			-180.0 * adt, 180.0 * adt)
		anode.rotation_degrees.y = announcer_yaw
		sentinel_active["announcer_pos"] = [
			snappedf(anode.position.x, 0.001),
			snappedf(anode.position.y, 0.001),
			snappedf(anode.position.z, 0.001)]
	_update_invasion(clampf(match_t - ref_last_t, 0.0, 0.05))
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
		ref_pos += to_t.normalized() * minf(to_t.length(), 1.55 * dt)
		if state not in ["pin", "count"]:
			ref_yaw_target = rad_to_deg(atan2(to_t.x, to_t.z))  # facing == velocity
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
		ref_yaw_target = -54.0 * sgn + pair_delta_deg
	elif ref_blend < 1.0 and not ref_override_pose.is_empty():
		ref_blend = minf(1.0, ref_blend + dt / 0.4)
		_apply_blended(proof_referee, ref_override_pose,
			proof_referee.get("s_last", {}), _smooth(ref_blend))
		ref_yaw_target = -54.0 * sgn + pair_delta_deg if near_pin else 45.0
	elif near_pin:
		ref_yaw_target = -54.0 * sgn + pair_delta_deg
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

func _start_invasion() -> void:
	if invasion_t >= 0.0 or guest_fan.is_empty():
		return
	invasion_t = 0.0
	guest_stage = 1
	guest_dir = 1
	guest_hold = 0.0
	guest_pos = GUEST_ROUTE[0]
	if guest_label != null:
		guest_label.visible = true
	print("guest fan invasion start t=", snappedf(match_t, 0.01),
		" state=", state)

func _update_invasion(dt: float) -> void:
	# Bounded route out-and-back; apron corner (-2.82,0,-2.82)
	# is the closest point, outside ropes, so contact/pin/count
	# are never affected even if state changes mid-return.
	if guest_fan.is_empty():
		return
	var phase := "idle"
	guest_mode = "sentinel"
	if invasion_t >= 0.0:
		invasion_t += dt
		if guest_hold > 0.0:
			phase = "pointing_apron"
			guest_hold -= dt
			guest_yaw += clampf(wrapf(135.0 - guest_yaw, -180.0, 180.0),
				-240.0 * dt, 240.0 * dt)  # face ring centre
			if guest_hold <= 0.0:
				guest_dir = -1
				guest_stage = GUEST_ROUTE.size() - 2
		else:
			var target: Vector3 = GUEST_ROUTE[guest_stage]
			var to := target - guest_pos
			if to.length() < 0.08:
				guest_mode = "walk"  # arrival frame: no sentinel snap
				guest_pos = target
				if guest_dir > 0 and guest_stage == GUEST_ROUTE.size() - 1:
					guest_hold = 2.2
					phase = "pointing_apron"
				elif guest_dir < 0 and guest_stage == 0:
					invasion_t = -1.0
					phase = "idle"
					if guest_label != null:
						guest_label.visible = false
					print("guest fan invasion done t=",
						snappedf(match_t, 0.01))
				else:
					guest_stage += guest_dir
					phase = "running_in" if guest_dir > 0 else "returning"
			else:
				phase = "running_in" if guest_dir > 0 else "returning"
				guest_pos += to.normalized() * minf(to.length(), 2.4 * dt)
				var want_yaw := rad_to_deg(atan2(to.x, to.z))
				guest_yaw += clampf(wrapf(want_yaw - guest_yaw, -180.0, 180.0),
					-240.0 * dt, 240.0 * dt)  # facing == velocity
				guest_walk_t += dt * 2.4 / WALK_CLIP_SPEED
				guest_mode = "walk"
	# Pose source crossfade (walk <-> sentinel pointing): raw
	# switch snapped toe 1.02 m/frame (measured); blend 0.35 s
	# from the actual last pose, same as fighter entry blends.
	var want_pose: Dictionary = _sample_pose("walk", guest_walk_t, true) \
		if guest_mode == "walk" and clips.has("walk") \
		else guest_fan.get("s_last", {})
	if guest_mode != str(get_meta("guest_mode_prev", "sentinel")):
		guest_blend_from = guest_last_pose
		guest_blend_t = 0.0
	set_meta("guest_mode_prev", guest_mode)
	if not want_pose.is_empty():
		if guest_blend_t < 0.35 and not guest_blend_from.is_empty():
			guest_blend_t += dt
			_apply_blended(guest_fan, guest_blend_from, want_pose,
				_smooth(clampf(guest_blend_t / 0.35, 0.0, 1.0)))
		else:
			_apply_blended(guest_fan, want_pose, want_pose, 1.0)
		guest_last_pose = want_pose
	var gnode: Node3D = guest_fan["node"]
	gnode.position = Vector3(guest_pos.x,
		guest_pos.y + float(guest_fan["ground_y"]), guest_pos.z)
	gnode.rotation_degrees.y = guest_yaw
	if guest_label != null and guest_label.visible:
		guest_label.position = gnode.position + Vector3(0, 2.05, 0)
	sentinel_active["invasion_active"] = invasion_t >= 0.0
	sentinel_active["invasion_phase"] = phase
	sentinel_active["guest_pos"] = [snappedf(gnode.position.x, 0.001),
		snappedf(gnode.position.y, 0.001), snappedf(gnode.position.z, 0.001)]
	sentinel_active["cody_attire"] = cody_attire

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
	if charge_bar != null:
		var charging: bool = state == "cage_press" \
			and cage_phase == "hold"
		charge_bar.visible = charging
		charge_label.visible = charging
		if charging:
			charge_bar.size.x = float(charge_bar.get_meta("full_w"))
			charge_bar.color = Color(1.0, 0.71, 0.0)
			charge_label.text = "PRESS HOLD" 
	for k in 2:
		var bar: ColorRect = hud_hp[k]
		bar.size.x = float(bar.get_meta("full_w")) * hp[k] / 100.0
		var mbar: ColorRect = hud_mom[k]
		mbar.size.x = float(mbar.get_meta("full_w")) * momentum[k] / 100.0
		var sbar: ColorRect = hud_stamina[k]
		sbar.visible = stamina_enabled
		sbar.size.x = float(sbar.get_meta("full_w")) \
			* stamina_meter[k] / 100.0
		sbar.color = Color(0.65, 0.3, 0.95) if winded[k] \
			else Color(0.95, 0.85, 0.25)
		var stbar: ColorRect = hud_stun[k]
		stbar.visible = stun_enabled
		stbar.size.x = float(stbar.get_meta("full_w")) \
			* clampf(stun_meter[k], 0.0, 100.0) / 100.0
		stbar.color = Color(0.95, 0.15, 0.12) \
			if stunned_who == k else Color(0.98, 0.55, 0.10)
		for i in Recovery.LIMBS.size():
			(hud_limb[k][i] as Label).add_theme_color_override(
				"font_color", Recovery.limb_color(
					float(limb_damage[k][Recovery.LIMBS[i]])))
	if hud_options_label != null:
		hud_options_label.text = "STUN " \
			+ ("ON" if stun_enabled else "OFF") + "  STAMINA " \
			+ ("ON" if stamina_enabled else "OFF")
	var down_now: bool = state in ["down", "cage_down", "carry_down"]
	hud_getup.visible = down_now
	hud_getup_label.visible = down_now
	if down_now:
		hud_getup.size.x = float(hud_getup.get_meta("full_w")) \
			* getup_meter
		hud_getup_label.text = NAMES[down_who] + " GET UP " \
			+ fzone[down_who].replace("_", " ") \
			+ ("  hurt: " + last_hurt_part[down_who] \
			if last_hurt_part[down_who] != "" else "")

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
		"canon_announce": visuals.get("canon_announce", {}),
		"cody_attire_final": cody_attire,
		"desk_demo": desk_demo,
		"physics_events": physics_events,
		"cage": {"on": cage_on, "self_test": cage_self_test,
			"level_final": cage_level, "events": cage_events,
			"body": {"ejected": cage_body.get("ejected", false),
				"stopped": cage_body.get("stopped", false),
				"land_pos": [snappedf(cage_land_pos.x, 0.001),
					snappedf(cage_land_pos.y, 0.001),
					snappedf(cage_land_pos.z, 0.001)]},
			"summary": cage.summary() if cage != null else {}},
		"carry": {"events": carry_events, "positions": CARRY.keys()},
		"physics_self_test": physics_self_test,
		"stamina_final": [_stamina(0), _stamina(1)],
		"recovery": {"self_test": recovery_self_test,
			"options": {"stun_enabled": stun_enabled,
				"stamina_enabled": stamina_enabled},
			"events": recovery_events,
			"stun_final": stun_meter, "stamina_meter_final": stamina_meter,
			"winded_final": winded, "limb_final": limb_damage,
			"zones_final": fzone},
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
		# Fixed-step deterministic 60 Hz sim, substepped to the
		# render/movie frame rate. Was: one 1/60 step per rendered
		# frame regardless of --fixed-fps, so a 15 fps movie played
		# 4x slow motion (capture bug, not intentional, not lag).
		# Now delta (1/movie-fps) drives round(delta*60) substeps:
		# normal speed at any movie fps, telemetry stays 60 Hz.
		if frame_index == 0:
			frame_index = 1
			return
		var steps := clampi(int(round(delta * FPS)), 1, 8)
		for _s in steps:
			_step_demo_frame()
		var done2: bool = (demo_from == "apron" and state == "free" and apron_demo_queue.is_empty() and match_t > 5.0) or (demo_from == "recovery" and state == "free" and fzone[1] == "ring" and state_t >= 0.5) or (demo_from == "cage" and ((state == "free" and cage_demo_cycle == 1 and states_seen.count("zone_move") >= 2 and fzone[1] == "ring" and state_t >= 0.5) or match_t >= 90.0)) or (demo_from.begins_with("carry") and state == "free" and carry_demo_queue.is_empty() and match_t > 5.0) or (desk_demo and match_t >= 15.0) or demo_until_hit or ((states_seen.size() >= 32
			or "rematch" in states_seen)
			and state == "bell" and state_t >= 0.6) \
			or match_t >= DEMO_MAX_T
		if done2:
			_write_match_telemetry()
			print("match demo done frames=", frame_index,
				" states=", states_seen, " hp=", hp)
			get_tree().quit(0)
	else:
		var dt := clampf(delta, 0.0, 0.05)
		_update(dt)
		for k in 2:
			if not (state in ["punch", "reversal", "grapple", "throw", "pin", "getup", "combo", "grapple_rev", "finisher", "cage_press", "carry_lift", "carry_hold", "carry_slam"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)

func _step_demo_frame() -> void:
	if true:
		var dt := 1.0 / FPS
		_update(dt)
		for k in 2:
			if not (state in ["punch", "reversal", "grapple", "throw", "pin", "getup", "combo", "grapple_rev", "finisher", "cage_press", "carry_lift", "carry_hold", "carry_slam"]
					and blend_t[k] < blend_dur[k]):
				fclip_t[k] += dt * frate[k]
			blend_t[k] += dt
		_apply_match_frame(match_t)
		frame_index += 1

# --- Steel cage destruction (owner Dec 24) ---

func _build_cage() -> void:
	for n in cage_nodes:
		(n as Node).queue_free()
	cage_nodes = []
	cage = Cage.new()
	cage_events = []
	var packed: PackedScene = load("res://assets/9383_chain_link_fence.glb")
	if packed == null:
		push_error("MATCH FAIL: cage panel GLB missing (run run_match.sh)")
		get_tree().quit(3)
		return
	for p in cage.panels:
		var inst: Node3D = packed.instantiate()
		inst.position = Vector3(p["centre"].x, FLOOR_Y_CAGE, p["centre"].z)
		inst.rotation_degrees.y = float(p["yaw"])
		add_child(inst)
		_cage_alpha_scissor(inst)
		cage_nodes.append(inst)
	visuals["cage"] = {"panels": cage_nodes.size(),
		"asset": "9383_chain_link_fence.glb WWE 2K26 chain-link",
		"half": Cage.HALF}
	print("cage built panels=", cage_nodes.size(), " half=", Cage.HALF)

const FLOOR_Y_CAGE := -1.067

func _cage_alpha_scissor(n: Node) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if mi.mesh:
			for si in mi.mesh.get_surface_count():
				var mat := mi.mesh.surface_get_material(si)
				if mat is BaseMaterial3D:
					var m := (mat as BaseMaterial3D).duplicate() as BaseMaterial3D
					m.cull_mode = BaseMaterial3D.CULL_DISABLED
					if m.albedo_texture:
						# Chain-link holes are real alpha in the
						# source texture; scissor so the broadcast
						# camera sees through the cage like 2K.
						m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
						m.alpha_scissor_threshold = 0.35
					mi.set_surface_override_material(si, m)
	for c in n.get_children():
		_cage_alpha_scissor(c)

func _sync_cage_nodes() -> void:
	if cage == null or cage_nodes.is_empty():
		return
	for i in cage.panels.size():
		var p: Dictionary = cage.panels[i]
		var node: Node3D = cage_nodes[i]
		if p["state"] == "attached":
			var n := Vector3(sin(deg_to_rad(float(p["yaw"]))), 0,
				cos(deg_to_rad(float(p["yaw"]))))
			# Flex outward + permanent bend lean from damage.
			node.position = Vector3(p["centre"].x, FLOOR_Y_CAGE,
				p["centre"].z) + n * clampf(float(p["flex"]) * 0.05,
				-0.12, 0.22)
			node.rotation_degrees = Vector3(
				-float(p["damage"]) * 4.0, float(p["yaw"]), 0)
		else:
			node.position = Vector3(p["pos"].x,
				float(p["pos"].y), p["pos"].z)
			node.rotation_degrees = p["rot"]

func _carry_dir(atk: int, def: int) -> Vector3:
	var d: Vector3 = fpos[def] - fpos[atk]
	d.y = 0.0
	return d.normalized() if d.length() > 0.05 else Vector3(1, 0, 0)

func _carry_position_from_input() -> String:
	# WWE 2K carry selection: RB/G + direction.
	if Input.is_key_pressed(KEY_SHIFT):
		return "marching"
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		return "overhead"
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		return "fireman"
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		return "powerbomb"
	if Input.is_key_pressed(KEY_Q):
		return "tombstone"
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		return "cradle"
	return "shoulder"

func _place_jopp_pair(atk: int, def: int, jopp: Vector3,
		dir: Vector3) -> void:
	# Exact J_Opponent placement, industry paired-animation dock:
	# defender node at attacker J_Opponent frame-0 offset
	# (converted (x,-y,-z) cm->m), BOTH nodes share pair yaw.
	# The clips carry facing in their root quaternions (attacker
	# root yaw 180, defender identity), exactly like every
	# shared-space pair in _place_pair (fyaw both pair_yaw).
	# Bug fixed Dec 24 (owner: Bannon turning away, opponent
	# floating, no contact): cage press set defender yaw =
	# attacker yaw + 180 (double flip) and attacker node yaw
	# toward the wall, so the attacker body faced AWAY from the
	# defender and root motion carried him away from the
	# floating receiver. Paired-animation dock/yaw inversion.
	# Attacker body faces -node-dir (root yaw 180), so pair yaw
	# = throw-dir yaw - 180 puts his body facing dir, defender
	# docked on the far side facing him.
	var mid: Vector3 = (fpos[atk] + fpos[def]) * 0.5
	mid.y = 0.0
	var yaw := wrapf(rad_to_deg(atan2(dir.x, dir.z)) - 180.0,
		-180.0, 180.0)
	var off := _rot_xz(jopp, yaw)
	fpos[atk] = mid - off * 0.5
	fpos[def] = mid + off * 0.5
	fyaw[atk] = yaw
	fyaw[def] = yaw
	pair_yaw_deg = yaw
	pair_sgn = 1.0 if dir.x >= 0.0 else -1.0
	cage_throw_dir = dir
	fvel = [Vector2.ZERO, Vector2.ZERO]

func _place_press_pair(atk: int, def: int) -> void:
	var mid: Vector3 = (fpos[atk] + fpos[def]) * 0.5
	mid.y = 0.0
	var dir: Vector3 = cage.nearest_side_dir(mid) if cage != null \
		else Vector3(1, 0, 0)
	_place_jopp_pair(atk, def, CARRY["overhead"]["jopp"], dir)

func _update_carry_hold(dt: float) -> void:
	if stamina_enabled:
		stamina_meter[attacker] = maxf(0.0,
			stamina_meter[attacker] - 5.0 * dt)
	# Hold RB/G and walk: both nodes translate together (dock
	# rigid), attacker legs layered from the walk clip in
	# _apply_match_frame (upper/lower body mask, WWE way).
	var move := Vector2.ZERO
	if attacker == 1 and not demo:
		move = Vector2(0.8, 0.0) if state_t < 1.2 else Vector2.ZERO
	elif demo:
		move = Vector2(0.8, 0.0) if state_t < 1.2 else Vector2.ZERO
	else:
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.y -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.y += 1.0
		if stick_active_id != -999 and stick_vector.length() > 0.0:
			move = stick_vector
	var held: bool = demo or attacker == 1 \
		or Input.is_key_pressed(KEY_G) \
		or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER) \
		or bool(get_meta("apex_held", false))
	carry_walking = move.length() > 0.05
	if carry_walking:
		var step: Vector3 = Vector3(move.x, 0, move.y).normalized() \
			* 0.85 * dt
		for k in 2:
			fpos[k] += step
			fpos[k].x = clampf(fpos[k].x, -2.2, 2.2)
			fpos[k].z = clampf(fpos[k].z, -2.2, 2.2)
		carry_walk_t += dt * 0.85 / WALK_CLIP_SPEED
		cage_throw_dir = Vector3(move.x, 0, move.y).normalized()
	if demo:
		if state_t >= 1.6:
			carry_branch = "slam"
			_enter_state("carry_slam", attacker)
	elif attacker == 1 and state_t >= 1.6:
		# AI carry branch: toss at cage when cage on, else slam.
		if cage_on and cage != null:
			carry_branch = "toss"
			_release_carry_toss()
		else:
			carry_branch = "slam"
			_enter_state("carry_slam", attacker)
	elif not held and state_t > 0.3:
		# Release RB = slam branch (WWE carry release).
		carry_branch = "slam"
		_enter_state("carry_slam", attacker)

func _release_carry_toss() -> void:
	# Toss goes WITH the animation (owner Dec 25): overhead
	# resumes the exact press clip and physics takes the body
	# only at release frame f310 (_update_cage_press). Other
	# carry positions have no measured environmental release
	# frame yet, so their toss branch plays the exact source
	# completion instead of a ballistic launch.
	if carry_pos != "overhead":
		carry_branch = "slam"
		_enter_state("carry_slam", attacker)
		return
	carry_branch = "toss"
	if cage == null:
		cage = Cage.new()  # physics only, no nodes (cage off)
	cage_phase = "resume_toss"
	frate = [1.0, 1.0]
	state = "cage_press"
	state_t = 0.0
	states_seen.append("cage_press")
	sub_label.text = NAMES[attacker] + " - Gorilla Press toss (animation release)"

func _resume_press(branch: String) -> void:
	# A/grapple = exact Gorilla Press Slam completion forward.
	# Strike = same animation, physics release at f310 only.
	carry_branch = branch
	cage_phase = "resume_" + branch
	frate = [1.0, 1.0]
	sub_label.text = NAMES[attacker] + " - Gorilla Press " + \
		("Slam" if branch == "slam" else "toss (animation release)")
	cage_events.append({"t": snappedf(match_t, 0.01),
		"event": "resume", "branch": branch,
		"clip_frame": int(round(fclip_t[attacker] * 60.0))})

func _update_cage_press(dt: float) -> void:
	if cage != null:
		cage.step(dt)
		_sync_cage_nodes()
	match cage_phase:
		"lift":
			if fclip_t[attacker] >= PRESS_CARRY_T:
				cage_phase = "hold"
				cage_hold_t = 0.0
				frate = [0.0, 0.0]  # freeze at overhead plateau
				cage_events.append({"t": snappedf(match_t, 0.01),
					"event": "hold",
					"clip_frame": int(round(fclip_t[attacker] * 60.0))})
				sub_label.text = NAMES[attacker] + \
					" holding Gorilla Press - walk, A slam / strike toss"
		"hold":
			cage_hold_t += dt
			_update_press_hold_walk(dt)
			if demo:
				if cage_hold_t >= 1.2:
					_resume_press("toss")
			elif attacker == 1:
				if cage_hold_t >= 1.2:
					_resume_press("toss" if cage_on else "slam")
			else:
				var held: bool = Input.is_key_pressed(KEY_G) \
					or Input.is_joy_button_pressed(0,
						JOY_BUTTON_RIGHT_SHOULDER) \
					or bool(get_meta("apex_held", false))
				if not held and cage_hold_t > 0.3:
					_resume_press("slam")  # release RB = slam (WWE)
		"resume_slam":
			# Exact source completion: squat f280, press f307,
			# throw f310-345, defender lands via the clip itself.
			if fclip_t[attacker] >= _clip_dur("press_a") - 0.05:
				_damage(1 - attacker, 18.0, attacker, 10.0)
				_enter_state("carry_down", attacker)
		"resume_toss":
			# Go with the animation: no physics until the exact
			# release frame f310, after squat + press.
			if fclip_t[attacker] >= PRESS_RELEASE_T:
				_release_cage_throw()

func _update_press_hold_walk(dt: float) -> void:
	var move := Vector2.ZERO
	if demo or attacker == 1:
		move = Vector2(0.8, 0.0) if cage_hold_t < 1.2 else Vector2.ZERO
	else:
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.y -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.y += 1.0
		if stick_active_id != -999 and stick_vector.length() > 0.0:
			move = stick_vector
	carry_walking = move.length() > 0.05
	if carry_walking:
		var step: Vector3 = Vector3(move.x, 0, move.y).normalized() \
			* 0.85 * dt
		for k in 2:
			fpos[k] += step
			fpos[k].x = clampf(fpos[k].x, -2.2, 2.2)
			fpos[k].z = clampf(fpos[k].z, -2.2, 2.2)
		carry_walk_t += dt * 0.85 / WALK_CLIP_SPEED
		cage_throw_dir = Vector3(move.x, 0, move.y).normalized()

func _release_cage_throw() -> void:
	# Called ONLY at source release frame f310. Velocity is
	# simulation: strength/mass/height/momentum, not charge.
	var atk := attacker
	var def := 1 - attacker
	var dir := cage_throw_dir
	var start: Vector3 = last_pelvis[def] if last_pelvis.size() == 2 \
		else fpos[def] + Vector3(0, 2.5, 0)
	var stats_a: Dictionary = FIGHTER_STATS[atk]
	var stats_d: Dictionary = FIGHTER_STATS[def]
	var vel: Vector3 = cage.throw_velocity_sim(
		float(stats_a["strength"]), float(stats_a["mass_kg"]),
		float(stats_d["mass_kg"]), start.y,
		momentum[atk] / 100.0, dir)
	var branch := "cage" if cage_on else "ropes"
	if cage_on and cage.arc_clears_cage(start.y, vel,
			cage.HALF - maxf(absf(start.x), absf(start.z))):
		branch = "over_cage"
	cage_body = {"pos": start, "vel": vel, "level": cage_level,
		"def_mass": float(stats_d["mass_kg"]),
		"ejected": false, "stopped": false}
	cage_tumble = 0.0
	down_who = def
	_damage(def, 16.0, atk, 10.0)
	cage_events.append({"t": snappedf(match_t, 0.01),
		"event": "release", "branch": branch,
		"clip_frame": int(round(fclip_t[atk] * 60.0)),
		"speed": snappedf(vel.length(), 0.01),
		"strength": float(stats_a["strength"]),
		"from": [snappedf(start.x, 0.01), snappedf(start.y, 0.01),
			snappedf(start.z, 0.01)]})
	print("press release f", int(round(fclip_t[atk] * 60.0)),
		" speed=", snappedf(vel.length(), 0.01), " branch=", branch)
	_enter_state("cage_fly", atk)

func _start_cage_whip(atk: int) -> void:
	# Irish whip into the cage: defender runs the wall, panel
	# takes impact-energy damage (weakens it for the breakaway).
	var def := 1 - atk
	attacker = atk
	down_who = def
	cage_level = 2
	var dir: Vector3 = cage.nearest_side_dir(fpos[def])
	fyaw[def] = rad_to_deg(atan2(dir.x, dir.z))
	cage_body = {"pos": fpos[def] + Vector3(0, 1.0, 0),
		"vel": dir * 4.2 + Vector3(0, 0.6, 0),
		"level": 2, "def_mass": float(FIGHTER_STATS[def]["mass_kg"]),
		"ejected": false, "stopped": false}
	cage_tumble = 0.0
	_set_fighter(def, "run", 0.0, true, 1.2)
	_damage(def, 8.0, atk, 6.0)
	cage_events.append({"t": snappedf(match_t, 0.01),
		"event": "whip", "level": 2})
	_enter_state("cage_fly", atk)

func _update_cage_fly(dt: float) -> void:
	var def := down_who
	var ev: Dictionary = cage.step_body(cage_body, dt)
	cage.step(dt)
	_sync_cage_nodes()
	if not ev.is_empty():
		ev["t"] = snappedf(match_t, 0.01)
		cage_events.append(ev)
		print("cage impact ", ev)
		_play_audio("cage_smash")
		if ev["result"] == "detach":
			_play_audio("chant")
	fpos[def] = cage_body["pos"]
	cage_tumble = clampf(cage_tumble - 95.0 * dt, -78.0, 0.0)
	# Blend sell pose toward down pose in flight.
	if state_t > 0.35 and fclip[def] != "throw_d":
		_set_fighter(def, "throw_d", _clip_dur("throw_d") - 0.4, false)
	var ground := 0.0
	if maxf(absf(fpos[def].x), absf(fpos[def].z)) > 3.10:
		ground = FLOOR_Y_CAGE
	if fpos[def].y <= ground + 0.18 and cage_body["vel"].y < 0.0:
		fpos[def].y = ground
		cage_land_pos = fpos[def]
		cage_events.append({"t": snappedf(match_t, 0.01),
			"event": "land", "ejected": cage_body.get("ejected", false),
			"pos": [snappedf(fpos[def].x, 0.01),
				snappedf(fpos[def].y, 0.01),
				snappedf(fpos[def].z, 0.01)]})
		print("cage land ejected=", cage_body.get("ejected", false),
			" pos=", fpos[def])
		_enter_state("cage_down", attacker)
