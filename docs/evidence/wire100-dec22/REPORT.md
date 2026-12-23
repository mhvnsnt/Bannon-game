# BANNON lane N wire-to-100 audit (base ac0b81b)

Hidden audit: 21196 repo files, 114 hidden paths (.github/workflows-disabled 26, .mspawn, .gitignore excludes only build stamp + pycache), top-rope/ 1428, m-spawn/ 3487, assets/ 15655. Workspace bannon hidden ex-.git: 28 (gitignore/godot/clip-root/manifests). Held workspace: tex 9, clips banks 7 (lane L2 active), cak 0, hkt 0, glb 192, dds 10.

## Wire map (system -> place in game)
| system | place | status | proof |
|---|---|---|---|
| zoning graph 9z/23e | zones ring/apron/floor/corner/turnbuckle/middle/top + springboard variants | wired-spliced PR22; playback 11/15 edges | docs/evidence/zoning-splice-dec22/REPORT.md |
| ring/rope/apron/weapon physics | physics: rope spring, apron launch, turnbuckle climb, chair | wired Godot gate PASS PR21 | docs/evidence/ring-physics-dec22/proof_tile.png |
| arena shell textured | arena place: bowl/truss/wall parts | wired flat0 PR10 | docs/evidence/arena-shell-web-dec22/REPORT.md |
| weapons pickup/swing/throw/break | inputs+physics weapon position | wired; weapon-strike clips 2/212 held | docs/evidence/ring-physics-dec22/proof_tile.png |
| bone-map retarget | anim playback all positions | playable strike+throw PASS PR18 | docs/evidence/bonemap-floorclamp-dec22/metrics.json |
| animit clips playback | anim playback grapple/strike/running/etc | held 5800 files/1104 motions; 720/8321 rows | assets/data/2k26_everything_registry.json |
| movement/ragdoll/cloth/hair physics | physics body | wired modules in manifest | src/modules/manifest.json |
| audio 2k26 | match audio place | wired module; 624 audio held | assets/audio/2k26/clips-manifest.json |
| menu/customize | UI place (buttons lane K owner image) | partial: correct buttons/joysticks lane K in flight, joystick/apex 0 files in tree | docs/evidence/lane-j-web-tex-dec22/web-in-game-live-preview.png |
| TEX->DDS textures | arena/weapon/character materials | converter PASS; 5/2456 held | docs/evidence/caketools-tex-format/gate.json |
| Havok physics docs | ring/prop physics data refs | catalogued; ring.hkt extraction owed | top-rope/docs/decoded/2k-physics/2K26_SOURCE_MAP.md |

## Position denominators held/named
| position | held |
|---|---|
| ring_center | 2/85 |
| apron | 9/121 |
| floor_outside | 3/32 |
| corner | 6/207 |
| middle_rope | 1/98 |
| top_rope | 0/59 |
| rope_grab_lean | 2/20 |
| springboard | 0/161 |
| running | 25/301 |
| weapon | 2/212 |
| punch_strike | 50/639 |
| grapple | 102/647 |
| ground | 18/52 |
| carry | 7/85 |
| whip | 10/66 |
| dive | 5/200 |
| taunt | 0/3 |
| entrance | 0/0 |
| referee | 0/1 |
| submission | 20/273 |

Gate: {"pass": true, "systems": 11, "files_present": 22, "checks": {"all_wire_files_in_tree": true, "all_proofs_in_tree": true, "hidden_counted": true, "not_claiming_100": true, "denominators_present": true}}
wiring_complete: false — NOT 100%. Extraction exact in assets/data/wire100_audit.json + registry PR26: springboard MotionArea banks, weapon-strike banks, bakedfile01.cak Oracle re-extract (ring.hkt/AttackData/skeletons), TEX 2451, rig GLB. Buttons/joysticks lane K, springboard lane L2 in flight at audit.

— Muse Cape (lane N)
