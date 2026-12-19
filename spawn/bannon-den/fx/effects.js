// fx/effects.js: THE EMBERS of the hearth (its flames: flame.js) and THE SMOKE of the chimney; the bits a wisp burns off; what burns, and is put out (fire.js).
export const effects = {
  // The embers a hearth throws up (its flames: flame.js).
  fireside: `
    pieces embers 30
      rate = 4 * on * power
      birth
        p = disc(1) * vec3f(0.25, 1, 0.1) + vec3f(0, -0.3, 0)
        v = cone(2, vec3f(0, 1, 0), 20) * (0.5 + 0.6 * rnd(3))
        life = 0.7 + 0.9 * rnd(4)
      step
        v += (vec3f(0, 1.0, 0) + curl(p * 3 + vec3f(0, -1.2 * t, 0)) * 1.1 - v * 0.8) * dt
      look
        rgb = blackbody(1.7 - 1.0 * f) * 2.5
        size = 0.005
        streak = 0.03
  `,
  // What the fire sends up: soft smoke at the chimney's mouth, that rises, turns and thins.
  chimney: `
    pieces smoke 26
      rate = 3 * on * power
      birth
        p = disc(1) * vec3f(0.18, 1, 0.18)
        v = vec3f(0, 0.7 + 0.3 * rnd(2), 0)
        life = 5 + 3 * rnd(4)
      step
        v += (vec3f(0.35, 0.55, 0.15) + curl(p * 0.8 + vec3f(0, -0.4 * t, 0)) * 0.5 - v) * dt * 0.6
      look
        rgb = vec3f(0.0)
        body = vec3f(0.5, 0.46, 0.52)
        opaque = 0.2 * ramp(0, 0.15, f) * ramp(1, 0.35, f)
        size = 0.22 + 1.1 * f
      pixel
        shade = sat(shade * 3.2 - 0.9 - 0.9 * noise(vec3f(uv * 2, seed * 40)))
  `,
  // What burns sends up dark smoke, that rolls under the roof.
  smoulder: `
    pieces smoke 60
      rate = 16 * on * power
      birth
        p = vec3f((rnd(1) - 0.5) * 2.2, 0.0, (rnd(2) - 0.5) * 0.7)
        v = vec3f(0, 0.9 + 0.5 * rnd(3), 0)
        life = 2.4 + 1.4 * rnd(4)
      step
        v += (vec3f(0, 1.0, 0) + curl(p * 0.9 + vec3f(0, -0.5 * t, 0)) * 0.9 - v) * dt * 0.8
      look
        rgb = vec3f(0.0)
        body = vec3f(0.07, 0.06, 0.06)
        opaque = 0.34 * ramp(0, 0.2, f) * ramp(1, 0.5, f)
        size = 0.2 + 0.8 * f
      pixel
        shade = sat(shade * 3.2 - 0.9 - 0.9 * noise(vec3f(uv * 2, seed * 40)))
  `,
  // A fire put out at once: white steam, all of it in a moment.
  doused: `
    pieces steam 90
      burst = 80 * power
      birth
        p = vec3f((rnd(1) - 0.5) * 3.6, (rnd(2) - 0.5) * 0.7, (rnd(3) - 0.5) * 1.2)
        v = cone(5, vec3f(0, 1, 0), 60) * (0.5 + 1.1 * rnd(6))
        life = 1.4 + 1.6 * rnd(4)
      step
        v += (vec3f(0, 0.4, 0) + curl(p * 0.9 + vec3f(0, -0.4 * t, 0)) * 0.6 - v * 1.2) * dt
      look
        rgb = vec3f(0.0)
        body = vec3f(0.92, 0.94, 1.0)
        opaque = 0.5 * ramp(0, 0.08, f) * ramp(1, 0.35, f)
        size = 0.18 + 0.7 * f
      pixel
        shade = sat(shade * 3.2 - 0.9 - 0.9 * noise(vec3f(uv * 2, seed * 40)))
  `,
  // What has burned, still hot: a thin grey smoke, and a spark now and then.
  embered: `
    pieces smoke 26
      rate = 9 * on * power
      birth
        p = vec3f((rnd(1) - 0.5) * 1.9, 0.0, (rnd(2) - 0.5) * 0.7)
        v = vec3f(0, 0.4 + 0.3 * rnd(3), 0)
        life = 1.6 + 1.2 * rnd(4)
      step
        v += (vec3f(0, 0.7, 0) + curl(p * 1.2 + vec3f(0, -0.4 * t, 0)) * 0.5 - v) * dt * 0.8
      look
        rgb = vec3f(0.0)
        body = vec3f(0.6, 0.58, 0.58)
        opaque = 0.24 * ramp(0, 0.2, f) * ramp(1, 0.4, f)
        size = 0.07 + 0.4 * f
      pixel
        shade = sat(shade * 3.2 - 0.9 - 0.9 * noise(vec3f(uv * 2, seed * 40)))
  `,
  // What she sweeps up: its dust drawn up in a turn, with sparks of hers in it.
  swept: `
    pieces dust 30
      burst = 24 * power
      birth
        p = vec3f((rnd(1) - 0.5) * 0.9, 0.05 * rnd(5), (rnd(2) - 0.5) * 0.8)
        v = vec3f(0, 0.9 + 1.1 * rnd(3), 0)
        life = 0.6 + 0.5 * rnd(4)
      step
        v += (vec3f(0, 0.5, 0) + curl(p * 1.7 + vec3f(0, -0.5 * t, 0)) * 1.1 - v * 1.6) * dt
      look
        rgb = vec3f(0.0)
        body = vec3f(0.55, 0.53, 0.53)
        opaque = 0.4 * ramp(0, 0.1, f) * ramp(1, 0.3, f)
        size = 0.12 + 0.14 * f
      pixel
        shade = sat(shade * 3.2 - 0.9 - 0.9 * noise(vec3f(uv * 2, seed * 40)))
    pieces sparks 60
      burst = 44 * power
      birth
        p = vec3f((rnd(1) - 0.5) * 0.9, 0.05 * rnd(5), (rnd(2) - 0.5) * 0.8)
        v = vec3f(0, 1.1 + 1.6 * rnd(3), 0)
        life = 0.8 + 0.8 * rnd(4)
      step
        v += (vec3f(0, 0.4, 0) + curl(p * 2.3 + vec3f(0, -0.5 * t, 0)) * 1.8 - v * 1.2) * dt
      look
        rgb = mix(vec3f(1.0, 0.8, 0.4), vec3f(0.75, 0.5, 1.0), f) * 2.6 * ramp(1, 0.5, f)
        size = 0.013
  `,
  // What rises in the arch while it waits for a game: slow sparks, that one sees through.
  archsparks: `
    pieces sparks 70
      rate = 12 * on * power
      birth
        p = vec3f((rnd(1) - 0.5) * 2.2, -1.4 + 2.2 * rnd(2), (rnd(3) - 0.5) * 0.5)
        v = vec3f(0, 0.15 + 0.2 * rnd(4), 0)
        life = 2.6 + 2.2 * rnd(5)
      step
        v += (curl(p * 1.3 + vec3f(0, -0.25 * t, 0)) * 0.4 + vec3f(0, 0.12, 0) - v * 0.7) * dt
      look
        rgb = mix(vec3f(1.0, 0.7, 0.3), vec3f(0.75, 0.5, 1.0), f) * 2.2 * ramp(0, 0.15, f) * ramp(1, 0.5, f)
        size = 0.014
  `,
  // A WISP burns upward in small squares of its own color
  wispfire: `
    pieces bits 26
      rate = 14 * on * power
      birth
        p = disc(1) * 0.16 + vec3f(0, 0.12 + 0.2 * rnd(1), 0)
        v = vec3f(0, 0.5 + 0.5 * rnd(2), 0)
        life = 0.4 + 0.5 * rnd(4)
      step
        v += (vec3f(0, 0.5, 0) + curl(p * 2.4 + vec3f(0, -1.1 * t, 0)) * 0.7) * dt
      look
        rgb = mix(tint * 2.2, tint * 1.1, f)
        opaque = 1
        body = vec3f(0.0)
        size = 0.034 * (1 - 0.7 * f)
      pixel
        shade = ramp(1, 0.85, max(abs(uv.x), abs(uv.y)))
  `,
};
