# 04 — Live camera rules/modules (real values now held)
camera_values.json: full FlatBuffers dumps of 11 files (fN labels only).
- ThirdPersonCameraData (848 B): floats 375/550/650/-95/450/115/45/100/
  -50/75, 2/10/4/2, 700/23, vec3 37.33.., 600/1000/0.2 (cm-scale values;
  semantics unlabelled, wire by A/B against owner eye, do not rename).
- GameCameraAssets (5,128 B), CameraAssets (8,800 B; vec records
  1.5/150/0.1...), SpectatorActionCamera{Assets,Offsets,Presets,Tripods,
  ViewAngles} (spectate shot set), BrawlArchive/ScrapyardCameraData
  (29.9 f0; -700/-200/-75 and -800/-200/-85 offsets), MyCareer camera.
- Catalog-only (bf01, not pulled): ApprovalCamera{Presets,Settings},
  BackstageCameraData, CASCameraSettings, CameraEffect/
  CameraScreenEffects + SuperFinisherLensDistortion, CAE/CAA/GE
  FreeCamera, GhostWriter Cameras/CameraPresets/CameraZooms,
  Cutscene TauntCamera, 2K18_online_camera_target.
Prior camera_module.js [tuned] values can now be checked against these;
spectate button table still UNKNOWN (image-only guide).
— Muse Fringe
