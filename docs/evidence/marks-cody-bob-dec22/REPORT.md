# Marks / Cody / Bob + fan invasion Dec 22

Owner canon correction: Michael Cole model reskinned as announcer Marks; Cody Callahan sober/coked suit attires interchangeable announcer; not Booker T/Corey Graves. Current M_00 guy stays extra announcer Bob. Crowd/announcer/guest invasion mechanic.

Exact repo evidence:
- roster `commentator_marks`: "Commentator Marks, play-by-play commentator", model `assets/models/2k26/marks/marks_cole.glb`, attire label Michael Cole '12, 175-joint. Bio said PROPOSAL not canon until Mars approves; owner approved Dec 22.
- Cody Callahan bio: "Book 2's voice at the announce desk." Attire02 Plaid Suit (Commentary) blob e569b0fd = CODY_sober_repaired; attire03 Maroon Suit (Commentary) blob 4d602674 = CODY_stressed_repaired (coked).
- Other announcer candidates in roster are proposals (Byron Saxton, Alicia Taylor, Mike Rome); no third original canon announcer found. Canon pair implemented Marks + Cody, Bob extra. Booker/Corey not used.

Implementation: Marks ring announcer prematch/exit, Bob extra at table, Cody sober/coked interchangeable at desk (seeded segment sober->coked->sober), guest fan invasion barricade->apron corner point->return, never inside ropes, free-state only, never pin/count.

Gates segment marks_cody 901f: invasion PASS, sentinel PASS 943/943 not_booker_corey true cody attires [coked,sober] invasion 478f free only, movement PASS, orbit PASS, collision PASS cuff [0,0]. Controls gate FAIL on segment by design (no stick input in desk segment; full demo controls PASS previously). Full demo telemetry run reached 6290f/rematch then OOM before file flush, not claimed.
