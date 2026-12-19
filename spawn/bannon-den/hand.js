// hand.js: A PLAYER'S HAND ON THE GAME: the stick walks, the look turns the view, a button each to run, to jump and to use what is near.
export const schema = { move: "stick", look: "aim", run: "button", jump: "button", use: "button" };
export const starts = { move: ["KeyA", "KeyD", "KeyS", "KeyW"], run: ["ShiftLeft", "ShiftRight", "PadRT"], jump: ["Space", "PadA"], use: ["KeyE", "PadX"] };
