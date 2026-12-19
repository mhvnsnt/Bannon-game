// front.js: THE FRONT DOOR: the one that looks on the lake, at the head of the path from the jetty, by the great window. Whoever comes home first knocks there. The door under the porch is the back one, to the garden, its arch and the lane.
// AT: the middle of its sill (east, south). OUT: the way it looks.
export const AT = [-6.66, -3.2], OUT = [-0.4903, -0.8716];
// before(d, s): the place d metres out before it (under 0: within) and s metres to the right of one who comes up to it
export const before = (d, s = 0) => [AT[0] + OUT[0] * d + OUT[1] * s, AT[1] + OUT[1] * d - OUT[0] * s];
// within(p): metres past its sill a place is, into the house
export const within = (p) => -((p.x - AT[0]) * OUT[0] + (p.z - AT[1]) * OUT[1]);
// HOUSE: its middle, which one who comes home looks at
export const HOUSE = [-3.5, 0.6];
// LOOKS: the turn of one who looks out of it. isFront(d): a door is this one
export const LOOKS = Math.atan2(-OUT[0], -OUT[1]), isFront = (d) => Math.hypot(d.at.x - AT[0], d.at.z - AT[1]) < 1.5;
