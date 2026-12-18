# Rig lane working files (top-rope channel), pushed Dec 18 so nothing local is lost

Everything the rig lane held on its machine as of Dec 18 ~16:20Z: conversion runners and logs, id lists, measurement and refit scripts (`rig/`), the glTF tools (`gt/`, run `npm install` there), working JSON (bone maps, coverage, rest positions).

`maime_trial/` holds joint-only refits of Maime made while diagnosing his wrist folding. They do NOT fix it (the cause is skin weights: hand and forearm vertices weighted to hips and thighs; see CHARACTER_RIGS.json, Maime, `wrist_arm_diagnosis_dec18`). Don't load them in the game.
