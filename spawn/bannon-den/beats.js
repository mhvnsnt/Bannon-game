// beats.js: HOW FAR THE NIGHT HAS COME, told to Spawn as it comes, each once, by the one whose den it is. Savi's first lines are said at some of them.
// A beat is a milestone, which only the room's own device makes: this device says which and whose (tells.js), and that file's rule makes it.
// `beat(name)`: one of NAMES. first.js keeps which were told, so a second visit tells none again.
const NAMES = ["knock", "door", "home", "floor", "arch", "game", "lane", "square", "plays", "who", "fire", "into", "ash"];
export function beat(name) {
  if (!me || !me.builds) return;
  const bit = 1 << NAMES.indexOf(name);
  for (const f of having("first")) { if (Math.floor(f.first.told / bit) % 2 === 1) return; f.first.told += bit; spawn({ tells: { name, of: me }, ends: time.now + 60 }); }
}
// (whether a beat was told)
export function told(name) { for (const f of having("first")) return Math.floor(f.first.told / (1 << NAMES.indexOf(name))) % 2 === 1; return false; }
// theirs(): the night is over: they have been somewhere by one of its two portals, or have come back on a later day
let later = false;
export const theirs = () => later || told("into") || told("square");
// (one who comes back on a later day)
export function back() { later = true; if (!me || !me.builds) return; spawn({ tells: { name: "back", of: me }, ends: time.now + 60 }); }
