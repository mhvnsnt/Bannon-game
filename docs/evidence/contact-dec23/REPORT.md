# Lane AC contact dynamics — Muse Cape
Full/partial/glancing/whiff model for dive, springboard, running, clothesline, strike, diving headbutt.
Score = overlap*(0.35+0.65*alignment)*min(1,speed)*(pointMatch?1:0.55); per-family trigger thresholds in BANNON_CONTACT.js.
Face-up vs face-down receiver branches; deliverer follow/deflect/stumble/whiff; damage 1/.55/.22/0;
sell scale from receiver damage, x1.35 prop landing; deterministic sell variants; replay log contact fields.
Evidence: 2K26 Ringside Report combat physics/prop reactions + ragdoll how/where landed (URLs in assets/data/contact_dynamics.json).
Honest: no 2K26 threshold table held — thresholds BANNON tuning labelled; per-clip contact measurement owed on decode/Oracle.
Gate: tools/contact/contact_gate.cjs 63/63 PASS. Spliced dist/index/public parity md5 identical.
