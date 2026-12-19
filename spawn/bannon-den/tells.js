// tells.js: A PROPERTY: a beat of the first night on its way to Spawn. beats.js makes one on the owner's device: which beat (`name`), and whose night it is (`of`).
// A milestone is the room's own thing to make, and a player's device makes none: this step is a rule, so the room's own device makes the beat for that player, once, and stores that it did.
export const schema = { name: ["none", "knock", "door", "home", "floor", "arch", "game", "lane", "square", "plays", "who", "fire", "into", "ash", "back"], of: "player", sent: "bool" };
export function step(t) {
  if (t.tells.sent || !t.tells.of || t.tells.name === "none") return;
  spawn({ beat: { name: t.tells.name }, player: t.tells.of, ends: time.now + 60 });
  t.tells.sent = true;
}
