// making.js: WHO THE PLAYER AT THE PLATE "WHO ARE YOU?" IS SO FAR, as Spawn says it; null where no plate stands and none comes, and nothing until Spawn knows whether one does. A game that asks to hear it is a place where players are made, and Spawn asks
// whoever has made none, so this is asked for only once somebody is to say it (stage.js).
export let now;
on("making", (word) => { now = word; });
