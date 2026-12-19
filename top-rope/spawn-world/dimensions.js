// Right-side rest chains in metres, shoulder to wrist / hip to ankle. Roster order.
export const dimensions=[
 {
  "arm": 0.46805,
  "leg": 0.96071,
  "height": 1.88,
  "body": 0.30984
 },
 {
  "arm": 0.46837,
  "leg": 0.96136,
  "height": 1.8,
  "body": 0.31005
 },
 {
  "arm": 0.46854,
  "leg": 0.96172,
  "height": 1.88,
  "body": 0.31016
 },
 {
  "arm": 0.46822,
  "leg": 0.96106,
  "height": 2,
  "body": 0.30995
 },
 {
  "arm": 0.55643,
  "leg": 1.02381,
  "height": 2.03,
  "body": 0.39261
 },
 {
  "arm": 0.52641,
  "leg": 0.94504,
  "height": 1.88,
  "body": 0.3608
 }
]
export const execution={"source": "bone_length", "note": "measured from the bound GLB skeleton: shoulder->hand for arms, hip->foot for legs, plus the torso lean the spine chain can contribute. No per-move authored range.", "limbs": {"arm": {"chain": ["shoulder", "elbow", "hand"], "strikeKinds": ["jab", "cross", "elbow", "chop", "clothesline", "lariat"]}, "leg": {"chain": ["hip", "knee", "foot"], "strikeKinds": ["kick", "knee", "stomp"]}, "body": {"chain": ["pelvis", "chest"], "strikeKinds": ["shoulder", "headbutt", "tackle"]}}, "grappleClosure": 0.62, "clean": 0.82, "lean": 1, "max": 1.14}
