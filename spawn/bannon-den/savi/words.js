// words.js: THE LOOK OF SAVI'S WORDS over her own head, lib/savi's in this den. ON THE FIRST NIGHT SHE WEARS NO SIGN: what is next is said once, by her or by next.js, and "your turn" beside it is one thing more. From the night's end on (beats.js theirs) the sign is the library's.
import { theirs } from "../beats.js";
const LOOK = "font-family:cdn/value.04f9cf917a824370c77fecbd743c99d0b3dfd2c6c906de959996ac6f7fb343b3.woff2,sans-serif;color:#fff;background:#0b0d12cc;border-left:0.4em solid #c084fc;padding:0.3em 0.7em;white-space:nowrap";
// (a style as it is asked for: the sign is made as her turn comes to them)
export const WORDS = { toString: () => (theirs() ? LOOK : "display:none") };
// (of her height: an eighth over her head, a letter a tenth; no letter under 12 px)
export const OVER = 1.125, LETTER = 0.1, SMALL = 12;
